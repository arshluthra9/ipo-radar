import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { getDocumentProxy } from "npm:unpdf@2.2.3";

const headers = {
  "Access-Control-Allow-Origin": "https://ipo-radar-two.vercel.app",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

const ALLOWED_SEBI_HOSTS = new Set(["www.sebi.gov.in", "sebi.gov.in"]);

async function fetchSeBiResource(
  inputUrl: string,
  init: RequestInit,
  pdfOnly = false,
): Promise<Response> {
  let current = new URL(inputUrl);
  for (let hop = 0; hop <= 3; hop += 1) {
    if (current.protocol !== "https:" || !ALLOWED_SEBI_HOSTS.has(current.hostname)) {
      throw new Error("redirect_host_not_allowed");
    }
    if (pdfOnly && !current.pathname.toLowerCase().endsWith(".pdf")) {
      throw new Error("redirect_pdf_path_not_allowed");
    }
    const response = await fetch(current.toString(), { ...init, redirect: "manual" });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    const location = response.headers.get("location");
    if (!location || hop === 3) throw new Error("redirect_limit_exceeded");
    current = new URL(location, current);
  }
  throw new Error("redirect_limit_exceeded");
}

function findPdfUrl(html: string, pageUrl: string): string | null {
  const candidates: string[] = [];
  const patterns = [
    /(?:href|src|data)=["']([^"']+\.pdf(?:\?[^"']*)?)["']/gi,
    /(?:window\.open|window\.location(?:\.href)?)\s*\(?\s*["']([^"']+\.pdf[^"']*)["']/gi,
    /["'](https?:\\?\/\\?\/[^"' ]+\.pdf[^"' ]*)["']/gi,
  ];
  for (const pattern of patterns) {
    for (const match of html.matchAll(pattern)) candidates.push(match[1].replace(/\\\//g, "/").replace(/&amp;/g, "&"));
  }
  for (const candidate of candidates) {
    try {
      const url = new URL(candidate, pageUrl);
      if (url.protocol !== "https:" || (url.hostname !== "www.sebi.gov.in" && url.hostname !== "sebi.gov.in")) continue;
      // SEBI sometimes wraps the actual PDF in /web/?file=<direct PDF URL>.
      const nestedFile = url.searchParams.get("file");
      if (nestedFile) {
        const direct = new URL(nestedFile, url.origin);
        if (direct.protocol === "https:" && (direct.hostname === "www.sebi.gov.in" || direct.hostname === "sebi.gov.in") && direct.pathname.toLowerCase().endsWith(".pdf")) return direct.toString();
      }
      if (url.pathname.toLowerCase().endsWith(".pdf")) return url.toString();
    } catch { /* ignore malformed links */ }
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const auth = req.headers.get("Authorization");
  if (!auth?.startsWith("Bearer ")) return reply({ error: "unauthorized" }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !key) return reply({ error: "server_configuration_missing" }, 500);
  const db = createClient(url, key, { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: authData } = await db.auth.getUser();
  if (!authData.user) return reply({ error: "unauthorized" }, 401);
  const { data: admin } = await db.from("admin_users").select("user_id").eq("user_id", authData.user.id).maybeSingle();
  if (!admin) return reply({ error: "admin_only" }, 403);

  let body: { action?: string; document_id?: string; start_page?: number; end_page?: number };
  try { body = await req.json(); } catch { return reply({ error: "invalid_json" }, 400); }
  const action = body.action || "inspect";
  if (!["inspect", "extract"].includes(action)) return reply({ error: "invalid_action" }, 400);
  if (!body.document_id) return reply({ error: "document_id_required" }, 400);

  try {
    const { data: doc, error: docError } = await db.from("ipo_financial_documents")
      .select("id,issuer_name,source_url,pdf_url,pdf_page_count,extraction_status")
      .eq("id", body.document_id).maybeSingle();
    if (docError) throw docError;
    if (!doc) return reply({ error: "document_not_found" }, 404);
    const filingUrl = new URL(doc.source_url);
    if (filingUrl.protocol !== "https:" || !["www.sebi.gov.in", "sebi.gov.in"].includes(filingUrl.hostname)) {
      return reply({ error: "source_host_not_allowed" }, 400);
    }

    let pdfUrl = doc.pdf_url as string | null;
    if (!pdfUrl) {
      const pageRes = await fetchSeBiResource(filingUrl.toString(), { headers: { "User-Agent": "Mozilla/5.0 IPO-RADAR official filing reader", Accept: "text/html" }, signal: AbortSignal.timeout(20000) });
      if (!pageRes.ok) return reply({ error: "filing_page_fetch_failed", status: pageRes.status }, 502);
      const html = await pageRes.text();
      pdfUrl = findPdfUrl(html, filingUrl.toString());
      if (!pdfUrl) return reply({ error: "pdf_link_not_found", message: "The SEBI filing page did not expose a direct PDF link in the supported page elements. No data was changed." }, 422);
      await db.from("ipo_financial_documents").update({ pdf_url: pdfUrl, extraction_status: "pdf_found", extraction_error: null }).eq("id", doc.id);
    }

    // Normalize previously saved SEBI wrapper URLs as well as newly discovered links.
    const savedPdfUrl = new URL(pdfUrl);
    const wrappedFile = savedPdfUrl.searchParams.get("file");
    if (wrappedFile) {
      const direct = new URL(wrappedFile, savedPdfUrl.origin);
      if (direct.protocol !== "https:" || !["www.sebi.gov.in", "sebi.gov.in"].includes(direct.hostname) || !direct.pathname.toLowerCase().endsWith(".pdf")) {
        return reply({ error: "pdf_host_not_allowed" }, 400);
      }
      pdfUrl = direct.toString();
      await db.from("ipo_financial_documents").update({ pdf_url: pdfUrl }).eq("id", doc.id);
    }
    const pdfHost = new URL(pdfUrl);
    if (pdfHost.protocol !== "https:" || !["www.sebi.gov.in", "sebi.gov.in"].includes(pdfHost.hostname)) {
      return reply({ error: "pdf_host_not_allowed" }, 400);
    }
    if (!pdfHost.pathname.toLowerCase().endsWith(".pdf")) {
      return reply({ error: "pdf_extension_not_allowed" }, 400);
    }
    const pdfRes = await fetchSeBiResource(pdfUrl, { headers: { "User-Agent": "Mozilla/5.0 IPO-RADAR official filing reader", Accept: "application/pdf,application/octet-stream" }, signal: AbortSignal.timeout(30000) });
    if (!pdfRes.ok) return reply({ error: "pdf_fetch_failed", status: pdfRes.status }, 502);
    const contentType = (pdfRes.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    const allowedPdfTypes = ["application/pdf", "application/octet-stream", "binary/octet-stream", "application/x-pdf"];
    if (contentType && !allowedPdfTypes.includes(contentType)) {
      return reply({ error: "response_not_pdf", content_type: contentType }, 415);
    }
    const maxPdfBytes = 15 * 1024 * 1024;
    const declaredLength = Number(pdfRes.headers.get("content-length") || 0);
    if (Number.isFinite(declaredLength) && declaredLength > maxPdfBytes) {
      return reply({ error: "pdf_size_out_of_range", size_bytes: declaredLength, limit_bytes: maxPdfBytes }, 413);
    }
    const reader = pdfRes.body?.getReader();
    if (!reader) return reply({ error: "pdf_response_body_missing" }, 502);
    const chunks: Uint8Array[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      totalBytes += value.byteLength;
      if (totalBytes > maxPdfBytes) {
        await reader.cancel();
        return reply({ error: "pdf_size_out_of_range", size_bytes: totalBytes, limit_bytes: maxPdfBytes }, 413);
      }
      chunks.push(value);
    }
    if (totalBytes < 100) {
      return reply({ error: "pdf_size_out_of_range", size_bytes: totalBytes, limit_bytes: maxPdfBytes }, 413);
    }
    const bytes = new Uint8Array(totalBytes);
    let byteOffset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, byteOffset);
      byteOffset += chunk.byteLength;
    }
    if (bytes[0] !== 0x25 || bytes[1] !== 0x50 || bytes[2] !== 0x44 || bytes[3] !== 0x46) {
      return reply({ error: "response_not_pdf", content_type: contentType, message: "SEBI did not return a PDF file." }, 415);
    }

    const pdf = await getDocumentProxy(bytes);
    const totalPages = pdf.numPages;
    const { error: metaError } = await db.from("ipo_financial_documents")
      .update({ pdf_url: pdfUrl, pdf_page_count: totalPages, pdf_size_bytes: bytes.length, extraction_status: "pdf_found", extraction_error: null })
      .eq("id", doc.id);
    if (metaError) throw metaError;

    if (action === "inspect") {
      const sampleEnd = Math.min(totalPages, 12);
      const pages: Array<{ page: number; text: string }> = [];
      for (let pageNo = 1; pageNo <= sampleEnd; pageNo++) {
        const page = await pdf.getPage(pageNo);
        const content = await page.getTextContent();
        const text = content.items.map((item: any) => typeof item.str === "string" ? item.str : "").join(" ").replace(/\s+/g, " ").trim();
        pages.push({ page: pageNo, text: text.slice(0, 5000) });
      }
      const hasText = pages.some(p => p.text.length > 40);
      const { error: saveError } = await db.from("ipo_financial_documents")
        .update({
          extraction_status: hasText ? "text_extracted" : "scanned_or_empty",
          extracted_pages: pages.map(p => p.page),
          extraction_payload: { sample_pages: pages, extraction_method: "unpdf/pdfjs", sample_only: true, extracted_at: new Date().toISOString() },
          extraction_error: hasText ? null : "No selectable text found in the first 12 pages; this may be a scanned PDF."
        }).eq("id", doc.id);
      if (saveError) throw saveError;
      await pdf.destroy?.();
      return reply({ action: "inspect_complete", document_id: doc.id, issuer_name: doc.issuer_name, pdf_url: pdfUrl, pdf_page_count: totalPages, pdf_size_bytes: bytes.length, pages_sampled: pages.length, text_found: hasText, pages, note: "Only the first 12 pages were sampled. No financial figures were extracted or imported." });
    }

    const start = body.start_page === undefined ? 1 : Number(body.start_page);
    const end = body.end_page === undefined ? start : Number(body.end_page);
    if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start < 1 || end < start || end > totalPages || end - start > 19) {
      return reply({ error: "page_range_invalid", message: "Choose a valid range of at most 20 consecutive pages.", total_pages: totalPages }, 400);
    }
    const pages: Array<{ page: number; text: string }> = [];
    for (let pageNo = start; pageNo <= end; pageNo++) {
      const page = await pdf.getPage(pageNo);
      const content = await page.getTextContent();
      const text = content.items.map((item: any) => typeof item.str === "string" ? item.str : "").join(" ").replace(/\s+/g, " ").trim();
      pages.push({ page: pageNo, text: text.slice(0, 12000) });
    }
    const combined = pages.map(p => p.text).join(" ");
    const terms = ["statement of profit", "profit and loss", "revenue from operations", "total assets", "total liabilities", "net worth", "balance sheet", "restated"];
    const keywordHits = terms.filter(term => combined.toLowerCase().includes(term));
    const { error: saveError } = await db.from("ipo_financial_documents")
      .update({
        extraction_status: combined.length > 100 ? "text_extracted" : "scanned_or_empty",
        extracted_pages: pages.map(p => p.page),
        extraction_payload: { extracted_pages: pages, extraction_method: "unpdf/pdfjs", keyword_hits: keywordHits, extracted_at: new Date().toISOString(), figures_imported: false },
        extraction_error: combined.length > 100 ? null : "No meaningful selectable text found in requested pages."
      }).eq("id", doc.id);
    if (saveError) throw saveError;
    await pdf.destroy?.();
    return reply({ action: "extract_complete", document_id: doc.id, issuer_name: doc.issuer_name, pdf_page_count: totalPages, pages_extracted: pages.length, page_range: [start, end], text_characters: combined.length, keyword_hits: keywordHits, pages, note: "Text only. Figures are not automatically imported or verified." });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return reply({ error: "pdf_extraction_failed", message }, 502);
  }
});
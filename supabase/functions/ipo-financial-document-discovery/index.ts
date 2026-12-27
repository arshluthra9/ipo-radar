import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "https://ipo-radar-two.vercel.app",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-ipo-cron-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

const reply = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

const clean = (s: string) => s
  .toLowerCase()
  .replace(/&amp;/g, "&")
  .replace(/&nbsp;/g, " ")
  .replace(/[^a-z0-9]+/g, " ")
  .replace(/\b(limited|ltd|india|private|pvt|company|co)\b/g, " ")
  .replace(/\s+/g, " ")
  .trim();

function filingType(title: string): string {
  const t = title.toLowerCase();
  if (/draft red herring|draft offer document|\bdrhp\b|\budrhp\b/.test(t)) return "DRHP";
  if (/prospectus/.test(t) && !/draft|red herring/.test(t)) return "Prospectus";
  if (/red herring|\brhp\b/.test(t) && !/draft|addendum|corrigendum/.test(t)) return "RHP";
  return "Other";
}

function extractRows(html: string, base: string) {
  const rows: Array<{ title: string; url: string; filing_date: string | null; document_type: string }> = [];
  const anchor = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchor.exec(html)) !== null) {
    const title = match[2].replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
    if (!title || !/(red herring|\bRHP\b|prospectus|\bDRHP\b|\bUDRHP\b|draft offer document)/i.test(title)) continue;
    if (/abridged|addendum|corrigendum|clarification/i.test(title)) continue;
    const href = match[1].replace(/&amp;/g, "&");
    const url = new URL(href, base).toString();
    if (!url.startsWith("https://www.sebi.gov.in/")) continue;
    const context = html.slice(Math.max(0, match.index - 500), match.index);
    const dateMatches = [...context.matchAll(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},?\s+\d{4}/gi)];
    let filing_date: string | null = null;
    if (dateMatches.length) {
      const d = new Date(dateMatches[dateMatches.length - 1][0]);
      if (!Number.isNaN(d.getTime())) filing_date = d.toISOString().slice(0, 10);
    }
    rows.push({ title, url, filing_date, document_type: filingType(title) });
  }
  return rows;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const auth = req.headers.get("Authorization");
  const cronToken = req.headers.get("x-ipo-cron-token");
  const url = Deno.env.get("SUPABASE_URL");
  const key = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !key) return reply({ error: "server_configuration_missing" }, 500);
  let db: any;
  if (cronToken) {
    const serviceRoleKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if(!serviceRoleKey) return reply({error:"service_role_configuration_missing"},500);
    const privilegedDb=createClient(url,serviceRoleKey,{auth:{persistSession:false}});
    const {data:validToken,error:tokenError}=await privilegedDb.rpc("validate_ipo_radar_cron_token",{p_token:cronToken});
    if(tokenError||validToken!==true) return reply({error:"unauthorized_cron_request"},401);
    db=createClient(url,serviceRoleKey,{auth:{persistSession:false}});
  } else {
    if (!auth?.startsWith("Bearer ")) return reply({ error: "unauthorized" }, 401);
    db=createClient(url,key,{global:{headers:{Authorization:auth}},auth:{persistSession:false}});
    const {data:user}=await db.auth.getUser();
    if(!user.user) return reply({error:"unauthorized"},401);
    const {data:admin}=await db.from("admin_users").select("user_id").eq("user_id",user.user.id).maybeSingle();
    if(!admin) return reply({error:"admin_only"},403);
  }

  let body: { action?: string; pages?: number; search?: string };
  try { body = await req.json(); } catch { return reply({ error: "invalid_json" }, 400); }
  const action = body.action || "preview";
  const pages = Math.min(Math.max(Number(body.pages) || 2, 1), 10);
  const search = clean(String(body.search || ""));
  if (!["preview", "import"].includes(action)) return reply({ error: "invalid_action" }, 400);

  try {
    const requestHeaders = { "User-Agent": "Mozilla/5.0 IPO-RADAR filing index", Accept: "text/html" };
    const base = "https://www.sebi.gov.in/sebiweb/home/HomeAction.do?doListing=yes&sid=3&smid=0&ssid=15";
    const draftBase = "https://www.sebi.gov.in/sebiweb/home/HomeAction.do?doListing=yes&sid=3&smid=10&ssid=15";
    const first = await fetch(base, { headers: requestHeaders });
    if (!first.ok) return reply({ error: "sebi_http_error", status: first.status }, 502);
    const html = await first.text();
    const discovered = extractRows(html, base);
    const pageLinks = [...html.matchAll(/href=["']([^"']*(?:doListing|page)[^"']*)["'][^>]*>\\s*(?:Next|\\d+)/gi)]
      .map(m => new URL(m[1].replace(/&amp;/g, "&"), base).toString());
    for (let p = 1; p < pages && pageLinks[p - 1]; p++) {
      const page = await fetch(pageLinks[p - 1], { headers: requestHeaders });
      if (!page.ok) continue;
      discovered.push(...extractRows(await page.text(), pageLinks[p - 1]));
    }
    const draftFirst = await fetch(draftBase, { headers: requestHeaders });
    if (draftFirst.ok) {
      const draftHtml = await draftFirst.text();
      discovered.push(...extractRows(draftHtml, draftBase));
      const draftPageLinks = [...draftHtml.matchAll(/href=["']([^"']*(?:doListing|page)[^"']*)["'][^>]*>\\s*(?:Next|\\d+)/gi)]
        .map(m => new URL(m[1].replace(/&amp;/g, "&"), draftBase).toString());
      for (let p = 1; p < pages && draftPageLinks[p - 1]; p++) {
        const page = await fetch(draftPageLinks[p - 1], { headers: requestHeaders });
        if (!page.ok) continue;
        discovered.push(...extractRows(await page.text(), draftPageLinks[p - 1]));
      }
    }
    const allBase = "https://www.sebi.gov.in/sebiweb/home/HomeAction.do?doListingAll=yes&sid=3";
    const allFirst = await fetch(allBase, { headers: requestHeaders });
    if (allFirst.ok) discovered.push(...extractRows(await allFirst.text(), allBase));
    const deduped = [...new Map(discovered.map(x => [x.url, x])).values()];
    const candidates = deduped.filter(x => !search || clean(x.title).includes(search));
    const ipos: Array<{id:string;company_name:string;symbol:string|null;slug:string|null;status:string|null;open_date:string|null;close_date:string|null;listing_date:string|null}> = [];
    const today = new Date().toISOString().slice(0,10);
    const recentCutoff = new Date(Date.now()-30*86400000).toISOString().slice(0,10);
    const inScope = (ipo: typeof ipos[number]) =>
      ["upcoming","open","ongoing"].includes(String(ipo.status||"").toLowerCase()) ||
      (String(ipo.status||"").toLowerCase()==="unknown" && !!ipo.open_date && ipo.open_date>=today) ||
      (String(ipo.status||"").toLowerCase()==="closed" && !!ipo.close_date && ipo.close_date>=recentCutoff) ||
      (String(ipo.status||"").toLowerCase()==="listed" && !!ipo.listing_date && ipo.listing_date>=recentCutoff);
    for (let offset = 0; offset < 10000; offset += 500) {
      const { data: batch, error: ipoError } = await db.from("ipos")
        .select("id,company_name,symbol,slug,status,open_date,close_date,listing_date")
        .not("is_duplicate","is",true)
        .order("company_name", { ascending: true })
        .range(offset, offset + 499);
      if (ipoError) throw ipoError;
      ipos.push(...(batch || []));
      if (!batch || batch.length < 500) break;
    }

    const prepared = candidates.map(doc => {
      const issuer = doc.title.replace(/\s*[-–—:]\s*(draft red herring prospectus|red herring prospectus|draft offer document|UDRHP(?:[-\s]?[IVX0-9]+)?|DRHP|RHP|prospectus).*$/i, "")
        .replace(/\s+(draft red herring prospectus|red herring prospectus|draft offer document|UDRHP(?:[-\s]?[IVX0-9]+)?|DRHP|RHP|prospectus).*$/i, "").trim();
      const exact = ipos.filter(ipo => inScope(ipo) && clean(ipo.company_name) === clean(issuer));
      const best = exact.length === 1 ? exact[0] : null;
      return {
        issuer_name: issuer || doc.title,
        symbol: best?.symbol ?? null,
        ipo_id: best?.id ?? null,
        matched_company: best?.company_name ?? null,
        match_confidence: best ? 100 : null,
        source_name: "SEBI Public Issues",
        source_url: doc.url,
        filing_date: doc.filing_date,
        document_type: doc.document_type,
        title: doc.title,
        document_status: best ? "matched" : "discovered",
        review_notes: exact.length > 1 ? "Ambiguous normalized issuer match; automatic linking was withheld." : null,
      };
    });

    if (action === "import") {
      const matched = prepared.filter(x => x.ipo_id);
      const payload = matched.map(({ title, matched_company, ...row }) => row);
      const { data, error } = payload.length
        ? await db.from("ipo_financial_documents").upsert(payload, { onConflict: "source_url", ignoreDuplicates: true }).select("id")
        : { data: [], error: null };
      if (error) throw error;
      return reply({
        action: "import_complete",
        pages_requested: pages,
        filings_found: prepared.length,
        matched_filings: matched.length,
        inserted: data?.length ?? 0,
        unmatched: prepared.length - matched.length,
        unmatched_ignored_out_of_scope: prepared.length - matched.length,
        note: "Only unique exact matches to upcoming, open, or recent IPOs are imported. Unmatched and out-of-scope historical filings are ignored. Official SEBI links only; discovery does not extract or verify financial figures."
      });
    }

    return reply({
      action: "preview",
      pages_requested: pages,
      filings_found: prepared.length,
      matched_to_ipo_master: prepared.filter(x => x.ipo_id).length,
      unmatched: prepared.filter(x => !x.ipo_id).length,
      records: prepared.slice(0, 100),
      note: "Preview only. Official SEBI DRHP, RHP and final Prospectus filings are considered; addenda, corrigenda and abridged documents are excluded. No database writes.",
    });
  } catch (e) {
    return reply({ error: "discovery_failed", message: e instanceof Error ? e.message : String(e) }, 502);
  }
});
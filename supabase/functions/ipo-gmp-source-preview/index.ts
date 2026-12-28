import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

function safePublicHttpsUrl(input: string | URL): URL {
  const url = new URL(input);
  const hostname = url.hostname.toLowerCase().replace(/\.$/, "");
  const blockedSuffixes = [".localhost", ".local", ".internal", ".home.arpa", ".lan", ".test", ".invalid", ".example"];
  if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443") ||
      !hostname.includes(".") || hostname === "localhost" || hostname.includes(":") ||
      /^[0-9.]+$/.test(hostname) || blockedSuffixes.some((suffix) => hostname.endsWith(suffix))) {
    throw new Error("Only public HTTPS websites on standard ports are supported.");
  }
  return url;
}

function cleanText(value: string): string {
  return value
    .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ")
    .trim();
}

function normalize(value: string): string {
  return value.toLowerCase()
    .replace(/\bipo\b/g, " ")
    .replace(/\b(upcoming|open|ongoing|closed|listed|allotted|mainboard|main|sme|nse|bse|invit|view|history)\b/g, " ")
    .replace(/\b(limited|ltd|private|pvt|incorporated|corporation|company|co)\b/g, " ")
    .replace(/[^a-z0-9]/g, "");
}

function parseGMP(value: string): number | null {
  const text = value.replace(/,/g, "").replace(/−/g, "-").trim();
  const rupeeMatch = text.match(/([+-])?\s*₹\s*([+-])?\s*(\d+(?:\.\d+)?)/);
  const match = rupeeMatch || (/%/.test(text) ? null : text.match(/([+-])?\s*(\d+(?:\.\d+)?)/));
  if (!match) return null;
  const sign = rupeeMatch ? (rupeeMatch[1] || rupeeMatch[2]) : match[1];
  const amount = Number(rupeeMatch ? rupeeMatch[3] : match[2]);
  if (!Number.isFinite(amount)) return null;
  return sign === "-" ? -amount : amount;
}

function extractRows(html: string) {
  const output: string[][] = [];
  const tableMatches = html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi);
  for (const table of tableMatches) {
    const rows = [...table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
    let companyIndex = -1;
    let gmpIndex = -1;
    for (const row of rows) {
      const cells = [...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => cleanText(cell[1]));
      if (!cells.length) continue;
      if (companyIndex < 0 || gmpIndex < 0) {
        const headers = cells.map((cell) => cell.toLowerCase());
        const companyCandidate = headers.findIndex((cell) => /ipo|company|issue name|name/.test(cell));
        const gmpCandidate = headers.findIndex((cell) => /gmp|grey|gray|premium/.test(cell));
        if (companyCandidate >= 0 && gmpCandidate >= 0) {
          companyIndex = companyCandidate;
          gmpIndex = gmpCandidate;
          continue;
        }
      }
      if (companyIndex >= 0 && gmpIndex >= 0 && cells.length > Math.max(companyIndex, gmpIndex)) {
        output.push([cells[companyIndex], cells[gmpIndex], cells.join(" | ")]);
      } else if (cells.length >= 2) {
        output.push([cells[0], cells[cells.length - 1], cells.join(" | ")]);
      }
    }
  }
  return output;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "method_not_allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return respond({ error: "unauthorized" }, 401);

  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !anonKey) return respond({ error: "server_configuration_missing" }, 500);

  const supabase = createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return respond({ error: "unauthorized" }, 401);

  const { data: admin, error: adminError } = await supabase
    .from("admin_users").select("user_id").eq("user_id", userData.user.id).maybeSingle();
  if (adminError || !admin) return respond({ error: "admin_only" }, 403);

  let body: { source_id?: string };
  try { body = await req.json(); } catch { return respond({ error: "invalid_json" }, 400); }

  let query = supabase.from("ipo_gmp_sources")
    .select("id, source_name, source_url, enabled, collection_method")
    .eq("enabled", true)
    .eq("collection_method", "html")
    .order("source_name", { ascending: true });
  if (body.source_id) query = query.eq("id", body.source_id) as typeof query;
  const { data: sources, error: sourceError } = await query;
  if (sourceError) return respond({ error: "source_directory_unavailable", message: sourceError.message }, 500);
  if (!sources?.length) return respond({ error: "no_enabled_sources", message: "There are no enabled GMP sources to scan." }, 400);

  const { data: ipos, error: ipoError } = await supabase
    .from("ipos").select("id, company_name, slug, status, open_date, close_date, listing_date, ipo_type")
    .eq("is_duplicate", false).neq("ipo_type", "ncd")
    .in("status", ["open", "upcoming", "closed"]).limit(1000);
  if (ipoError) return respond({ error: "ipo_directory_unavailable", message: ipoError.message }, 500);

  const checkedAt = new Date().toISOString();
  const results = await Promise.all(sources.map(async (source) => {
    try {
      let currentUrl = safePublicHttpsUrl(source.source_url);
      let response: Response | null = null;
      let html = "";
      for (let hop = 0; hop < 4; hop++) {
        currentUrl = safePublicHttpsUrl(currentUrl);
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 12000);
        try {
          response = await fetch(currentUrl.toString(), {
            headers: { Accept: "text/html,application/xhtml+xml", "User-Agent": "IPO-RADAR/1.0 (+GMP source preview)" },
            redirect: "manual",
            signal: controller.signal,
          });
        } finally { clearTimeout(timeout); }
        if ([301, 302, 303, 307, 308].includes(response.status)) {
          const location = response.headers.get("location");
          if (!location) throw new Error("Website redirect did not include a location.");
          currentUrl = safePublicHttpsUrl(new URL(location, currentUrl));
          continue;
        }
        break;
      }
      if (!response || [301, 302, 303, 307, 308].includes(response.status)) throw new Error("Too many website redirects.");
      if (!response.ok) throw new Error(`Website returned HTTP ${response.status}`);
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("text/html") && !contentType.includes("xhtml")) throw new Error("Website did not return an HTML page.");
      html = (await response.text()).slice(0, 2_000_000);

      let tableRows = extractRows(html);
      if (source.source_name.toLowerCase() === "investorgain") {
        const parts = new Intl.DateTimeFormat("en-CA", {
          timeZone: "Asia/Kolkata",
          year: "numeric",
          month: "2-digit",
        }).formatToParts(new Date());
        const dateParts = Object.fromEntries(parts.map((part) => [part.type, part.value]));
        const year = Number(dateParts.year);
        const month = Number(dateParts.month);
        const fyStart = month >= 4 ? year : year - 1;
        const fiscalYear = `${fyStart}-${String((fyStart + 1) % 100).padStart(2, "0")}`;
        const apiUrl = `https://webnodejs.investorgain.com/cloud/v2/report/data-read/331/1/${month}/${year}/${fiscalYear}/0/all?search=`;
        const apiResponse = await fetch(apiUrl, {
          headers: {
            Accept: "application/json",
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124.0 Safari/537.36",
            Referer: "https://www.investorgain.com/",
          },
          signal: AbortSignal.timeout(12000),
        });
        if (!apiResponse.ok) throw new Error(`InvestorGain API returned HTTP ${apiResponse.status}`);
        const apiData = await apiResponse.json();
        const reportRows = Array.isArray(apiData?.reportTableData) ? apiData.reportTableData : [];
        if (!reportRows.length) throw new Error("InvestorGain API returned no report rows");
        tableRows = reportRows.map((row: Record<string, unknown>) => {
          const name = cleanText(String(row["~ipo_name"] ?? row.Name ?? row.name ?? ""));
          const gmp = cleanText(String(row["~max_gmp1"] ?? row.GMP ?? row.gmp ?? ""));
          return [name, gmp, JSON.stringify(row).slice(0, 300)];
        }).filter((row: string[]) => row[0] && row[1]);
      }
      const candidates = new Map<string, { ipo_id: string; company_name: string; gmp_value: number; source: string; source_url: string; recorded_at: string; excerpt: string }>();
      for (const row of tableRows) {
        const name = row[0];
        const value = parseGMP(row[1]);
        if (!name || value === null || Math.abs(value) > 10000) continue;
        const normalizedName = normalize(name.replace(/^[A-Z]{2}\s+(?=[A-Z])/i, ""));
        if (normalizedName.length < 4) continue;
        const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
        const possibleMatches = (ipos || []).filter((ipo) => {
          const company = normalize(ipo.company_name || "");
          const slug = normalize(ipo.slug || "");
          const notYetListed = !ipo.listing_date || ipo.listing_date > today;
          const exact = company === normalizedName || slug === normalizedName;
          const safePrefix = normalizedName.length >= 10 &&
            (company.startsWith(normalizedName) || normalizedName.startsWith(company) ||
             slug.startsWith(normalizedName) || normalizedName.startsWith(slug));
          return ipo.status?.toLowerCase() !== "listed" && notYetListed && (exact || safePrefix);
        }).sort((a, b) => {
          const aHasSchedule = Number(!!(a.open_date || a.close_date || a.listing_date));
          const bHasSchedule = Number(!!(b.open_date || b.close_date || b.listing_date));
          if (aHasSchedule !== bHasSchedule) return bHasSchedule - aHasSchedule;
          const aExact = Number(normalize(a.company_name || "") === normalizedName || normalize(a.slug || "") === normalizedName);
          const bExact = Number(normalize(b.company_name || "") === normalizedName || normalize(b.slug || "") === normalizedName);
          return bExact - aExact;
        });
        const match = possibleMatches[0];
        if (!match) continue;
        candidates.set(match.id, {
          ipo_id: match.id,
          company_name: match.company_name,
          gmp_value: value,
          source: source.source_name,
          source_url: source.source_url,
          recorded_at: checkedAt,
          excerpt: row[2].slice(0, 300),
        });
      }

      return {
        source_id: source.id,
        source_name: source.source_name,
        source_url: source.source_url,
        status: "fetched",
        checked_at: checkedAt,
        rows_detected: tableRows.length,
        candidates: [...candidates.values()],
        note: "Automated table scan preview only. Review every match before adding it to the GMP tracker.",
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown fetch error";
      return {
        source_id: source.id,
        source_name: source.source_name,
        source_url: source.source_url,
        status: "failed",
        checked_at: checkedAt,
        rows_detected: 0,
        candidates: [],
        error: message,
      };
    }
  }));

  return respond({
    mode: "preview_only",
    checked_at: checkedAt,
    sources_checked: results.length,
    candidate_count: results.reduce((total, item) => total + item.candidates.length, 0),
    results,
    warning: "Scanned rows are candidates only. Website layouts vary, so verify IPO matches and GMP values before importing. No GMP observations were inserted.",
  });
});

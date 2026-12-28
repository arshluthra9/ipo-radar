import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-cron-secret",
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
    .replace(/&#8377;|&#x20b9;/gi, "₹")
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


function parseSourceTimestamp(value: string): Date | null {
  const match = value.match(/\b(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4}),?\s+(\d{1,2}):(\d{2})\s*(am|pm)\s*IST\b/i);
  if (!match) return null;
  const months: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  };
  const day = Number(match[1]);
  const month = months[match[2].toLowerCase()];
  const year = Number(match[3]);
  let hour = Number(match[4]) % 12;
  if (match[6].toLowerCase() === "pm") hour += 12;
  const minute = Number(match[5]);
  const localAsUtc = Date.UTC(year, month, day, hour, minute);
  const check = new Date(localAsUtc);
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month || check.getUTCDate() !== day) return null;
  // Source timestamps in this format explicitly use India Standard Time (UTC+05:30).
  return new Date(localAsUtc - 330 * 60 * 1000);
}

function sourceTimestampStatus(excerpt: string, checkedAt: string): "unofficial" | "stale" | null {
  const sourceTime = parseSourceTimestamp(excerpt);
  if (!sourceTime) return null;
  const ageMs = new Date(checkedAt).getTime() - sourceTime.getTime();
  return ageMs < 0 || ageMs > 24 * 60 * 60 * 1000 ? "stale" : "unofficial";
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
        const companyCandidate = headers.findIndex((cell) => /ipo|company|issue|name/.test(cell));
        const gmpCandidate = headers.findIndex((cell) => /gmp|grey|gray|premium/.test(cell));
        if (companyCandidate >= 0 && gmpCandidate >= 0) {
          companyIndex = companyCandidate;
          gmpIndex = gmpCandidate;
          continue;
        }
      }
      if (companyIndex >= 0 && gmpIndex >= 0 && cells.length > Math.max(companyIndex, gmpIndex)) {
        output.push([cells[companyIndex], cells[gmpIndex], cells.join(" | ")]);
      }
    }
  }
  return output;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "method_not_allowed" }, 405);

  const url = Deno.env.get("SUPABASE_URL");
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !serviceKey) return respond({ error: "server_configuration_missing" }, 500);
  const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const suppliedSecret = req.headers.get("x-cron-secret") || "";
  if (suppliedSecret.length < 32) return respond({ error: "unauthorized" }, 401);
  const { data: config, error: configError } = await supabase.from("ipo_gmp_cron_config").select("secret_hash").eq("id", 1).maybeSingle();
  if (configError || !config?.secret_hash) return respond({ error: "cron_not_configured" }, 503);
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(suppliedSecret));
  const suppliedHash = Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
  const expectedHash = String(config.secret_hash).toLowerCase();
  if (!/^[a-f0-9]{64}$/.test(expectedHash)) return respond({ error: "cron_not_configured" }, 503);
  let hashMismatch = 0;
  for (let i = 0; i < 64; i += 1) {
    hashMismatch |= suppliedHash.charCodeAt(i) ^ expectedHash.charCodeAt(i);
  }
  if (hashMismatch !== 0) return respond({ error: "unauthorized" }, 401);

  const body: { source_id?: string } = {};

  let query = supabase.from("ipo_gmp_sources")
    .select("id, source_name, source_url, enabled, collection_method")
    .eq("enabled", true)
    .eq("collection_method", "html")
    .order("source_name", { ascending: true });
  if (body.source_id) query = query.eq("id", body.source_id) as typeof query;
  const { data: sources, error: sourceError } = await query;
  if (sourceError) return respond({ error: "source_directory_unavailable", message: sourceError.message }, 500);
  if (!sources?.length) return respond({ error: "no_enabled_sources", message: "There are no enabled GMP sources to scan." }, 400);

  const checkedAt = new Date().toISOString();
  const indiaDateParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const indiaDate = Object.fromEntries(indiaDateParts.map((part) => [part.type, part.value]));
  const today = `${indiaDate.year}-${indiaDate.month}-${indiaDate.day}`;

  // Keep IPO lifecycle labels aligned with their dates during every scheduled GMP run.
  const notYetListed = `listing_date.is.null,listing_date.gt.${today}`;
  const statusSyncResults = await Promise.all([
    supabase.from("ipos").update({ status: "unknown", updated_at: checkedAt })
      .eq("is_duplicate", false).eq("status", "upcoming")
      .is("open_date", null).is("close_date", null).is("listing_date", null),
    supabase.from("ipos").update({ status: "listed", updated_at: checkedAt })
      .eq("is_duplicate", false).in("status", ["unknown", "open", "upcoming", "closed"])
      .not("listing_date", "is", null).lte("listing_date", today),
    supabase.from("ipos").update({ status: "closed", updated_at: checkedAt })
      .eq("is_duplicate", false).in("status", ["unknown", "open", "upcoming"])
      .or(notYetListed).lt("close_date", today),
    supabase.from("ipos").update({ status: "upcoming", updated_at: checkedAt })
      .eq("is_duplicate", false).in("status", ["unknown", "open", "closed"])
      .or(notYetListed).gt("open_date", today),
    supabase.from("ipos").update({ status: "open", updated_at: checkedAt })
      .eq("is_duplicate", false).in("status", ["unknown", "upcoming", "closed"])
      .or(notYetListed).lte("open_date", today)
      .or(`close_date.gte.${today},close_date.is.null`),
  ]);
  const statusSyncErrors = statusSyncResults
    .filter((result) => result.error)
    .map((result) => result.error?.message);

  const { data: ipos, error: ipoError } = await supabase
    .from("ipos")
    .select("id, company_name, slug, status, open_date, close_date, listing_date, ipo_type")
    .eq("is_duplicate", false)
    .neq("ipo_type", "ncd")
    .in("status", ["open", "upcoming", "closed"])
    .limit(1000);
  if (ipoError) return respond({ error: "ipo_directory_unavailable", message: ipoError.message }, 500);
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
            headers: { Accept: "text/html,application/xhtml+xml", "User-Agent": "IPO-RADAR/1.0 (+GMP scheduled refresh)" },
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
        const [year, month] = today.split("-").map(Number);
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
      const candidates = new Map<string, { ipo_id: string; company_name: string; gmp_value: number; source: string; source_url: string; recorded_at: string; excerpt: string; data_status: "unofficial" | "stale" | null }>();
      const unmatchedRows: { name: string; gmp_value: number; excerpt: string }[] = [];
      for (const row of tableRows) {
        const name = row[0];
        const value = parseGMP(row[1]);
        if (!name || value === null || Math.abs(value) > 10000) continue;
        const normalizedName = normalize(name.replace(/^[A-Z]{2}\s+(?=[A-Z])/i, ""));
        const normalizedRow = normalize(row[2] || name);
        if (normalizedName.length < 4) continue;
        const possibleMatches = (ipos || []).filter((ipo) => {
          const company = normalize(ipo.company_name || "");
          const slug = normalize(ipo.slug || "");
          const notYetListed = !ipo.listing_date || ipo.listing_date > today;
          const exact = company === normalizedName || slug === normalizedName;
          const safePrefix = normalizedName.length >= 10 &&
            (company.startsWith(normalizedName) || normalizedName.startsWith(company) ||
             slug.startsWith(normalizedName) || normalizedName.startsWith(slug));
          // Some providers place company, issue type and dates in one table cell.
          // Match the canonical full company name within the complete row as a fallback.
          const rowContainsCompany = company.length >= 8 && normalizedRow.includes(company);
          const rowContainsSlug = slug.length >= 8 && normalizedRow.includes(slug);
          return ipo.status?.toLowerCase() !== "listed" && notYetListed &&
            (exact || safePrefix || rowContainsCompany || rowContainsSlug);
        }).sort((a, b) => {
          const aHasSchedule = Number(!!(a.open_date || a.close_date || a.listing_date));
          const bHasSchedule = Number(!!(b.open_date || b.close_date || b.listing_date));
          if (aHasSchedule !== bHasSchedule) return bHasSchedule - aHasSchedule;
          const aExact = Number(normalize(a.company_name || "") === normalizedName || normalize(a.slug || "") === normalizedName);
          const bExact = Number(normalize(b.company_name || "") === normalizedName || normalize(b.slug || "") === normalizedName);
          return bExact - aExact;
        });
        const match = possibleMatches[0];
        if (!match) {
          if (unmatchedRows.length < 10) unmatchedRows.push({ name, gmp_value: value, excerpt: row[2].slice(0, 220) });
          continue;
        }
        candidates.set(match.id, {
          ipo_id: match.id,
          company_name: match.company_name,
          gmp_value: value,
          source: source.source_name,
          source_url: source.source_url,
          recorded_at: checkedAt,
          excerpt: row[2].slice(0, 300),
          data_status: sourceTimestampStatus(row[2], checkedAt),
        });
      }

      let inserted = 0;
      let unchanged = 0;
      let staleTimestampCount = 0;
      for (const candidate of candidates.values()) {
        const { data: recent } = await supabase.from("ipo_gmp").select("id, gmp_value, data_status")
          .eq("ipo_id", candidate.ipo_id).eq("source", candidate.source)
          .order("recorded_at", { ascending: false }).limit(1).maybeSingle();
        if (candidate.data_status === "stale") staleTimestampCount++;
        if (recent && Number(recent.gmp_value) === candidate.gmp_value) {
          const updates: Record<string, string> = { last_seen_at: checkedAt };
          if (candidate.data_status === "stale" && recent.data_status !== "disputed") updates.data_status = "stale";
          else if (candidate.data_status === "unofficial" && recent.data_status === "stale") updates.data_status = "unofficial";
          const { error: touchError } = await supabase.from("ipo_gmp")
            .update(updates)
            .eq("id", recent.id);
          if (touchError) throw new Error(`Could not update last-seen timestamp: ${touchError.message}`);
          unchanged++;
          continue;
        }
        const { error: insertError } = await supabase.from("ipo_gmp").insert({
          ipo_id: candidate.ipo_id, gmp_value: candidate.gmp_value, source: source.source_name,
          source_url: source.source_url, recorded_at: checkedAt, last_seen_at: checkedAt,
          data_status: candidate.data_status || "unofficial", verified_at: null,
        });
        if (insertError) throw new Error(`Could not save GMP observation: ${insertError.message}`);
        inserted++;
      }
      const { error: sourceStatusError } = await supabase.from("ipo_gmp_sources").update({
        last_checked_at: checkedAt,
        last_check_status: `Fetched; ${tableRows.length} rows; ${candidates.size} matches; ${inserted} new; ${unchanged} unchanged; ${staleTimestampCount} stale by source timestamp`,
        updated_at: checkedAt,
      }).eq("id", source.id);
      if (sourceStatusError) throw new Error(`Could not update source health: ${sourceStatusError.message}`);

      console.info(JSON.stringify({
        level: "info",
        event: "gmp_source_refresh_complete",
        source_name: source.source_name,
        rows_detected: tableRows.length,
        matches: candidates.size,
        inserted,
        unchanged,
        checked_at: checkedAt,
      }));

      return {
        source_id: source.id,
        source_name: source.source_name,
        source_url: source.source_url,
        status: "fetched",
        checked_at: checkedAt,
        rows_detected: tableRows.length,
        candidates: [...candidates.values()],
        unmatched_count: Math.max(0, tableRows.filter((row) => row[0] && parseGMP(row[1]) !== null).length - candidates.size),
        unmatched_sample: unmatchedRows,
        inserted,
        unchanged,
        stale_timestamp_count: staleTimestampCount,
        note: "Scheduled scan. Explicit IST quote timestamps are parsed when a source provides them; timestamps older than 24 hours are marked stale. Rows without an explicit quote timestamp retain their unofficial status. Unchanged observations update scanner last-seen time without adding duplicate history rows.",
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown fetch error";
      console.error(JSON.stringify({
        level: "error",
        event: "gmp_source_refresh_failed",
        source_name: source.source_name,
        checked_at: checkedAt,
        message,
      }));
      await supabase.from("ipo_gmp_sources").update({
        last_checked_at: checkedAt,
        last_check_status: `Failed: ${message.slice(0, 140)}`,
        updated_at: checkedAt,
      }).eq("id", source.id);
      return {
        source_id: source.id,
        source_name: source.source_name,
        source_url: source.source_url,
        status: "failed",
        checked_at: checkedAt,
        rows_detected: 0,
        candidates: [],
        stale_timestamp_count: 0,
        error: message,
      };
    }
  }));

  console.info(JSON.stringify({
    level: "info",
    event: "gmp_scheduled_refresh_complete",
    sources_checked: results.length,
    failed_sources: results.filter((item) => item.status === "failed").length,
    candidates: results.reduce((total, item) => total + item.candidates.length, 0),
    inserted: results.reduce((total, item) => total + item.inserted, 0),
    stale_timestamp_count: results.reduce((total, item) => total + item.stale_timestamp_count, 0),
    checked_at: checkedAt,
  }));

  return respond({
    mode: "scheduled_refresh",
    checked_at: checkedAt,
    sources_checked: results.length,
    candidate_count: results.reduce((total, item) => total + item.candidates.length, 0),
    results,
    status_sync_errors: statusSyncErrors,
    warning: statusSyncErrors.length
      ? "Some IPO lifecycle status updates failed. Review status_sync_errors and retry after resolving the database issue."
      : "Automatic extraction is conservative and may miss websites with JavaScript-rendered or non-table layouts. Review source statuses in the admin panel.",
  });
});

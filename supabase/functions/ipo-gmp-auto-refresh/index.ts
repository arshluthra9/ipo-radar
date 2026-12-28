import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-ipo-cron-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

function cleanText(value: string): string {
  return value.replace(/<script\b[\s\S]*?<\/script>/gi, " ")
    .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/\s+/g, " ").trim();
}
function normalize(value: string): string {
  return value.toLowerCase().replace(/\bipo\b/g, " ").replace(/\b(limited|ltd|private|pvt|incorporated|inc)\b/g, " ")
    .replace(/[^a-z0-9]/g, "");
}
function parseGMP(value: string): number | null {
  const cleaned = value.replace(/,/g, "").replace(/−/g, "-").trim();
  if (/^(?:-|—|n\/a|na|not available|nil)$/i.test(cleaned)) return null;
  const match = cleaned.match(/([+-])?\s*₹?\s*(\d+(?:\.\d+)?)/);
  if (!match) return null;
  const amount = Number(match[2]);
  if (!Number.isFinite(amount) || amount > 100000) return null;
  return match[1] === "-" ? -amount : amount;
}
function extractGmpRows(html: string): Array<{name:string;value:number;excerpt:string}> {
  const found: Array<{name:string;value:number;excerpt:string}> = [];
  for (const table of html.matchAll(/<table\b[^>]*>([\s\S]*?)<\/table>/gi)) {
    let companyIndex = -1;
    let gmpIndex = -1;
    for (const row of table[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells = [...row[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(cell => cleanText(cell[1]));
      if (!cells.length) continue;
      if (companyIndex < 0 || gmpIndex < 0) {
        const headers = cells.map(cell => cell.toLowerCase());
        const c = headers.findIndex(cell => /^(ipo|company|company name|issue name|ipo name|name)$/.test(cell));
        const g = headers.findIndex(cell => /^(gmp|gmp price|grey market premium|gray market premium|premium)$/.test(cell));
        if (c >= 0 && g >= 0) { companyIndex = c; gmpIndex = g; continue; }
        continue;
      }
      if (cells.length <= Math.max(companyIndex, gmpIndex)) continue;
      const name = cells[companyIndex];
      const value = parseGMP(cells[gmpIndex]);
      if (name && value !== null) found.push({ name, value, excerpt: cells.join(" | ").slice(0, 300) });
    }
  }
  return found;
}
function escapeRegex(value: string): string {
  return value;
}
function extractTextGmpRows(html: string, sourceKey: string, companies: Array<{id:string;company_name:string}>): Array<{name:string;value:number;excerpt:string}> {
  const text = cleanText(html).replace(/&middot;|&#183;/gi, " ").replace(/&bull;|&#8226;/gi, " ")
    .replace(/&ndash;|&#8211;/gi, "–").replace(/&mdash;|&#8212;/gi, "—")
    .replace(/&rsquo;|&#8217;/gi, "'").replace(/&amp;/gi, "&");
  const startMarkers: Record<string,string> = {
    dematopen: "Grey market premium by issue",
    investorgain: "LIVE MARKET DATA",
    ipomarket: "Mainboard IPOs",
    ipowatch: "IPO GMP Dashboard",
  };
  const marker = startMarkers[sourceKey];
  const start = marker ? Math.max(0, text.toLowerCase().indexOf(marker.toLowerCase())) : 0;
  const matches: Array<{id:string;name:string;index:number;end:number}> = [];
  for (const company of companies) {
    const base = company.company_name.replace(/\b(limited|ltd\.?|private|pvt\.?|incorporated|inc\.?)\b/gi, " ").trim();
    const tokens = base.split(/[^a-z0-9]+/i).filter(Boolean);
    if (!tokens.length) continue;
    const pattern = new RegExp(tokens.map(escapeRegex).join("[^a-z0-9]{0,8}"), "i");
    const found = pattern.exec(text.slice(start));
    if (found) matches.push({ id: company.id, name: company.company_name, index: start + found.index, end: start + found.index + found[0].length });
  }
  matches.sort((a,b)=>a.index-b.index);
  const output: Array<{name:string;value:number;excerpt:string}> = [];
  const seen = new Set<string>();
  for (let i=0;i<matches.length;i++) {
    const item = matches[i];
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    const segment = text.slice(item.end, Math.min(matches[i+1]?.index ?? item.end + 650, item.end + 650));
    let valueText: string | null = null;
    if (["dematopen","investorgain","ipowatch"].includes(sourceKey)) {
      const stage = /\b(open now|upcoming|finished|closed|allotment pending|listed|open)\b/i.exec(segment);
      const afterStage = stage ? segment.slice(stage.index + stage[0].length).trimStart() : segment.trimStart();
      if (!/^(?:nil|—|–|-|n\/a|na\b)/i.test(afterStage)) {
        const amount = /₹\s*([+-]?\d[\d,]*(?:\.\d+)?)/.exec(afterStage);
        const prefixBeforeAmount = amount ? afterStage.slice(0, amount.index) : "";
        if (amount && !/[-–—]|\b(?:nil|n\/a|na)\b/i.test(prefixBeforeAmount)) valueText = amount[1];
      }
    } else if (sourceKey === "ipomarket") {
      const amounts = [...segment.matchAll(/₹\s*([+-]?\d[\d,]*(?:\.\d+)?)/g)];
      if (amounts.length >= 3) {
        const betweenBandAndGmp = segment.slice(amounts[0].index! + amounts[0][0].length, amounts[1].index!);
        const betweenGmpAndListing = segment.slice(amounts[1].index! + amounts[1][0].length, amounts[2].index!);
        if (/[-–—]/.test(betweenBandAndGmp) && !/[-–—]|\b(?:nil|n\/a|na)\b/i.test(betweenGmpAndListing)) valueText = amounts[2][1];
      } else if (amounts.length === 2) {
        const between = segment.slice(amounts[0].index! + amounts[0][0].length, amounts[1].index!);
        if (!/[-–—]/.test(between)) valueText = amounts[1][1];
      } else if (amounts.length === 1) valueText = amounts[0][1];
    }
    const value = valueText === null ? null : parseGMP(valueText);
    if (value !== null) output.push({ name: item.name, value, excerpt: segment.slice(0,240) });
  }
  return output;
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

function staleSourceNotice(html: string, nowMs: number): string | null {
  const text = cleanText(html);
  const match = /DATA AS OF\s+(20\d{2}-\d{2}-\d{2})\s+(\d{1,2}:\d{2}(?::\d{2})?)/i.exec(text);
  if (!match) return null;
  const timestamp = Date.parse(`${match[1]}T${match[2]}+05:30`);
  if (!Number.isFinite(timestamp)) return null;
  const ageHours = (nowMs - timestamp) / 3600000;
  if (ageHours > 24) return `Source page data is ${Math.floor(ageHours)} hours old (as of ${match[1]} ${match[2]} IST); skipped automatic import.`;
  return null;
}

function parseInvestorGainDate(value: unknown): number | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const raw = cleanText(value).trim();
  const isoLike = raw.match(/^(20\d{2}-\d{2}-\d{2})[ T](\d{1,2}:\d{2}(?::\d{2})?)/);
  const timestamp = isoLike
    ? Date.parse(isoLike[1] + "T" + isoLike[2] + "+05:30")
    : Date.parse(raw);
  return Number.isFinite(timestamp) ? timestamp : null;
}
async function fetchInvestorGainRows(): Promise<{rows:Array<{name:string;value:number;excerpt:string}>;staleCount:number}> {
  const now = new Date();
  const month = now.getUTCMonth() + 1;
  const year = now.getUTCFullYear();
  const fyStart = month >= 4 ? year : year - 1;
  const fy = fyStart + "-" + String(fyStart + 1).slice(-2);
  const apiUrl = "https://webnodejs.investorgain.com/cloud/v2/report/data-read/331/1/" + month + "/" + year + "/" + fy + "/0/all?search=";
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  let response: Response;
  try {
    response = await fetch(apiUrl, {
      headers: {
        Accept: "application/json",
        "User-Agent": "Mozilla/5.0 (compatible; IPO-RADAR/1.0)",
        Referer: "https://www.investorgain.com/report/live-ipo-gmp/331/ipo/",
        Origin: "https://www.investorgain.com",
      },
      signal: controller.signal,
    });
  } finally { clearTimeout(timeout); }
  if (!response.ok) throw new Error("InvestorGain API returned HTTP " + response.status);
  const payload = await response.json();
  const sourceRows = Array.isArray(payload?.reportTableData) ? payload.reportTableData : [];
  if (!sourceRows.length) throw new Error("InvestorGain API returned no report rows or an unexpected response format.");
  const rows: Array<{name:string;value:number;excerpt:string}> = [];
  let staleCount = 0;
  for (const item of sourceRows) {
    const rawName = String(item?.Name || "");
    const nameMatch = />([^<]+)<\/a>/i.exec(rawName);
    const name = nameMatch ? cleanText(nameMatch[1]) : cleanText(rawName);
    const rawGmp = String(item?.GMP || "");
    const valueMatch = /<b>\s*([^<]+)\s*<\/b>/i.exec(rawGmp);
    const plainGmp = valueMatch ? valueMatch[1] : cleanText(rawGmp);
    const value = parseGMP(plainGmp);
    if (!name || value === null) continue;
    const updatedAt = parseInvestorGainDate(item?.["Updated-On"]);
    if (updatedAt !== null && Date.now() - updatedAt > 24 * 3600000) {
      staleCount++;
      continue;
    }
    rows.push({ name, value, excerpt: name + " · GMP " + value + " · Updated " + String(item?.["Updated-On"] || "time not supplied") });
  }
  return { rows, staleCount };
}

async function fetchHtml(startUrl: string): Promise<string> {
  let current = safePublicHttpsUrl(startUrl);
  for (let hop = 0; hop < 4; hop++) {
    current = safePublicHttpsUrl(current);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 12000);
    let response: Response;
    try {
      response = await fetch(current.toString(), {
        redirect: "manual",
        headers: { Accept: "text/html,application/xhtml+xml", "User-Agent": "IPO-RADAR/1.0 (+GMP refresh)" },
        signal: controller.signal,
      });
    } finally { clearTimeout(timeout); }
    if ([301,302,303,307,308].includes(response.status)) {
      const location = response.headers.get("location");
      if (!location) throw new Error("Website redirect did not include a location.");
      current = new URL(location, current);
      continue;
    }
    if (!response.ok) throw new Error(`Website returned HTTP ${response.status}`);
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("text/html") && !contentType.includes("xhtml")) throw new Error("Website did not return HTML.");
    const html = await response.text();
    if (html.length > 2_000_000) return html.slice(0, 2_000_000);
    return html;
  }
  throw new Error("Too many website redirects.");
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const cronToken = req.headers.get("x-ipo-cron-token");
  const url = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !anonKey || !serviceRoleKey) return reply({ error: "server_configuration_missing" }, 500);
  if (!cronToken) return reply({ error: "cron_token_required" }, 401);
  const privilegedDb = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  const { data: validToken, error: tokenError } = await privilegedDb.rpc("validate_ipo_radar_cron_token", { p_token: cronToken });
  if (tokenError || validToken !== true) return reply({ error: "unauthorized_cron_request" }, 401);

  const db = createClient(url, serviceRoleKey, { auth: { persistSession: false } });
  let body: { source_id?: string } = {};
  try { body = await req.json(); } catch { /* scheduled calls may send an empty body */ }

  let sourceQuery = db.from("ipo_gmp_sources").select("id,source_key,source_name,source_url,enabled,collection_method")
    .eq("enabled", true).order("source_name", { ascending: true });
  if (body.source_id) sourceQuery = sourceQuery.eq("id", body.source_id);
  else sourceQuery = sourceQuery.in("collection_method", ["html", "api"]);
  const { data: sources, error: sourceError } = await sourceQuery;
  if (sourceError) return reply({ error: "source_directory_read_failed", message: sourceError.message }, 500);
  if (!sources?.length) return reply({ action: "no_enabled_sources", sources_checked: 0 });

  const { data: ipos, error: ipoError } = await db.from("ipos")
    .select("id,company_name,slug,status,close_date,listing_date").or("is_duplicate.is.null,is_duplicate.eq.false").limit(1500);
  if (ipoError) return reply({ error: "ipo_directory_read_failed", message: ipoError.message }, 500);
  const ipoByName = new Map<string, {id:string;company_name:string}>();
  const nowMs = Date.now();
  for (const ipo of ipos || []) {
    const status = String(ipo.status || "").toLowerCase();
    const closeMs = ipo.close_date ? new Date(ipo.close_date).getTime() : NaN;
    const listingMs = ipo.listing_date ? new Date(ipo.listing_date).getTime() : NaN;
    const activeIssue = ["upcoming", "open", "ongoing"].includes(status);
    const recentlyClosed = status === "closed" && Number.isFinite(closeMs) && nowMs - closeMs <= 14 * 86400000;
    const recentlyListed = status === "listed" && Number.isFinite(listingMs) && nowMs - listingMs <= 7 * 86400000;
    if (!activeIssue && !recentlyClosed && !recentlyListed) continue;
    for (const candidate of [ipo.company_name, ipo.slug].filter(Boolean)) {
      const key = normalize(candidate);
      if (key.length >= 4 && !ipoByName.has(key)) ipoByName.set(key, { id: ipo.id, company_name: ipo.company_name });
    }
  }

  const runAt = new Date().toISOString();
  const results = await Promise.all((sources || []).map(async (source) => {
    try {
      let rows: Array<{name:string;value:number;excerpt:string}> = [];
      let diagnosticText = "";
      let staleCount = 0;
      if (source.source_key === "investorgain") {
        const result = await fetchInvestorGainRows();
        rows = result.rows;
        staleCount = result.staleCount;
        if (!rows.length && staleCount > 0) {
          const staleMessage = "Skipped " + staleCount + " InvestorGain rows with timestamps older than 24 hours.";
          await db.from("ipo_gmp_sources").update({
            last_checked_at: runAt, last_check_status: staleMessage, updated_at: runAt,
          }).eq("id", source.id);
          return { source_name: source.source_name, status: "stale", error: staleMessage, rows_detected: 0, exact_matches: 0, inserted: 0, unchanged: 0 };
        }
      } else {
        const html = await fetchHtml(source.source_url);
        const staleNotice = staleSourceNotice(html, Date.now());
        if (staleNotice) {
          await db.from("ipo_gmp_sources").update({
            last_checked_at: runAt, last_check_status: `Skipped stale data: ${staleNotice.slice(0, 120)}`, updated_at: runAt,
          }).eq("id", source.id);
          return { source_name: source.source_name, status: "stale", error: staleNotice, rows_detected: 0, exact_matches: 0, inserted: 0, unchanged: 0 };
        }
        const tableRows = extractGmpRows(html);
        const eligibleCompanies = [...new Map([...ipoByName.values()].map(item => [item.id, item])).values()];
        rows = tableRows.length ? tableRows : extractTextGmpRows(html, source.source_key, eligibleCompanies);
        diagnosticText = rows.length === 0 ? cleanText(html).slice(0, 1800) : "";
      }
      const candidates = new Map<string, {ipo_id:string;company_name:string;gmp_value:number;excerpt:string}>();
      for (const row of rows) {
        const normalizedRow = normalize(row.name);
        const possible = [...ipoByName.entries()]
          .filter(([key]) => key.length >= 7 && (normalizedRow === key || normalizedRow.includes(key) || key.includes(normalizedRow)))
          .sort((a, b) => b[0].length - a[0].length);
        const match = possible.length && (possible.length === 1 || possible[0][0].length > possible[1][0].length) ? possible[0][1] : null;
        if (match) candidates.set(match.id, { ipo_id: match.id, company_name: match.company_name, gmp_value: row.value, excerpt: row.excerpt });
      }
      const candidateList = [...candidates.values()];
      const { data: previous, error: previousError } = await db.from("ipo_gmp")
        .select("id,ipo_id,gmp_value,recorded_at")
        .eq("source", source.source_name)
        .in("ipo_id", candidateList.map(x => x.ipo_id).length ? candidateList.map(x => x.ipo_id) : ["00000000-0000-0000-0000-000000000000"])
        .order("recorded_at", { ascending: false }).limit(2000);
      if (previousError) throw new Error("Could not compare previous values: " + previousError.message);
      const latest = new Map<string, { value: number; id: string }>();
      for (const item of previous || []) if (item.ipo_id && !latest.has(item.ipo_id)) latest.set(item.ipo_id, { value: Number(item.gmp_value), id: item.id });
      const changed = candidateList.filter(item => !latest.has(item.ipo_id) || latest.get(item.ipo_id)!.value !== item.gmp_value);
      const unchanged = candidateList.filter(item => latest.has(item.ipo_id) && latest.get(item.ipo_id)!.value === item.gmp_value);
      let inserted = 0;
      if (changed.length) {
        const payload = changed.map(item => ({
          ipo_id: item.ipo_id, gmp_value: item.gmp_value, source: source.source_name,
          source_url: source.source_url, recorded_at: runAt, verified_at: null, data_status: "unverified",
        }));
        const { data: saved, error: insertError } = await db.from("ipo_gmp").insert(payload).select("id");
        if (insertError) throw new Error("GMP insert failed: " + insertError.message);
        inserted = saved?.length || payload.length;
      }
      for (const item of unchanged) {
        const previousRecord = latest.get(item.ipo_id);
        if (previousRecord) {
          const { error: touchError } = await db.from("ipo_gmp")
            .update({ recorded_at: runAt })
            .eq("id", previousRecord.id);
          if (touchError) throw new Error("Could not refresh unchanged quote timestamp: " + touchError.message);
        }
      }
      const status = `Fetched; ${rows.length} rows parsed; ${staleCount} stale skipped; ${candidateList.length} exact matches; ${inserted} new/changed values`;
      await db.from("ipo_gmp_sources").update({
        last_checked_at: runAt, last_check_status: status, updated_at: runAt,
      }).eq("id", source.id);
      return { source_name: source.source_name, status: "success", rows_detected: rows.length, exact_matches: candidateList.length, inserted, unchanged: unchanged.length, sample_rows: rows.slice(0, 8).map(row => ({ name: row.name, gmp_value: row.value })), diagnostic_text: diagnosticText };
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unknown collection error";
      await db.from("ipo_gmp_sources").update({
        last_checked_at: runAt, last_check_status: `Failed: ${message.slice(0, 140)}`, updated_at: runAt,
      }).eq("id", source.id);
      return { source_name: source.source_name, status: "failed", error: message, inserted: 0 };
    }
  }));

  return reply({
    action: "scheduled_gmp_refresh",
    checked_at: runAt,
    sources_checked: results.length,
    total_inserted: results.reduce((sum, item) => sum + item.inserted, 0),
    results,
    note: "Only exact IPO-name/slug matches from recognized source layouts are saved. Values are stored as unverified. Unchanged source values are not duplicated.",
  });
});

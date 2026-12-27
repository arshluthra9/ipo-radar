import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://ipo-radar-two.vercel.app",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};

function respond(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: corsHeaders });
}

type Row = Record<string, unknown>;

function asRecord(value: unknown): Row {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
}

function extractRecords(payload: unknown, source: string): unknown[] {
  if (Array.isArray(payload)) return payload;
  const obj = asRecord(payload);
  if (source === "subscriptions" && obj.symbol) return [obj];
  for (const key of ["issues", "data", "items", "results"]) {
    if (Array.isArray(obj[key])) return obj[key] as unknown[];
  }
  if (obj.data && typeof obj.data === "object") return [obj.data];
  return [];
}

function getIssueYear(row: Row): number | null {
  const directYear = Number(row.year);
  if (Number.isFinite(directYear) && directYear >= 1990 && directYear <= 2100) return directYear;
  const dates = asRecord(row.dates);
  const candidate = row.open ?? row.open_date ?? row.openDate ?? dates.open ?? row.listing ?? row.listing_date;
  if (typeof candidate === "string") {
    const match = candidate.match(/^(\d{4})/);
    if (match) return Number(match[1]);
  }
  return null;
}

function normalizeStage(value: unknown): string {
  const stage = String(value ?? "").trim().toLowerCase().replace(/[ -]+/g, "_");
  if (["listed", "post_listing", "postlist", "trading"].includes(stage)) return "post_listing";
  return stage;
}

function validDate(value: unknown): string | null {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(value + "T00:00:00Z");
  return Number.isNaN(date.getTime()) ? null : value;
}

function finiteNumber(value: unknown): number | null {
  const number = Number(value);
  return value === null || value === undefined || value === "" || !Number.isFinite(number) ? null : number;
}

function normalizeSubscription(row: Row) {
  const categories = asRecord(row.categories);
  const normalized: Array<{
    category: string;
    times: number;
    bid_count: number | null;
    offered_count: number | null;
    application_count: number | null;
  }> = [];

  const totalTimes = finiteNumber(row.total_times);
  if (totalTimes !== null) {
    normalized.push({
      category: "Total",
      times: totalTimes,
      bid_count: finiteNumber(row.total_bid),
      offered_count: finiteNumber(row.total_offered),
      application_count: null,
    });
  }

  for (const sourceCategory of ["QIB", "NII", "RII"]) {
    const value = asRecord(categories[sourceCategory]);
    const times = finiteNumber(value.times);
    if (times === null) continue;
    normalized.push({
      category: sourceCategory,
      times,
      bid_count: finiteNumber(value.bid),
      offered_count: finiteNumber(value.offered),
      application_count: finiteNumber(value.applications),
    });
  }
  return normalized;
}

function issueUrl(slug: string | null, symbol: string) {
  return `https://ipos.markets/api/v1/subscription/${encodeURIComponent(symbol)}.json`;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return respond({ error: "method_not_allowed" }, 405);

  const authHeader = req.headers.get("Authorization");
  if (!authHeader?.startsWith("Bearer ")) return respond({ error: "unauthorized" }, 401);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) return respond({ error: "server_configuration_missing" }, 500);

  const supabase = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return respond({ error: "unauthorized" }, 401);

  const { data: admin, error: adminError } = await supabase
    .from("admin_users").select("user_id").eq("user_id", userData.user.id).maybeSingle();
  if (adminError || !admin) return respond({ error: "admin_only" }, 403);

  let body: {
    action?: string;
    source?: string;
    limit?: number;
    year?: number | null;
    stage?: string;
    search?: string;
  };
  try {
    body = await req.json();
  } catch {
    return respond({ error: "invalid_json" }, 400);
  }

  const action = body.action || "preview";
  if (!["preview", "import"].includes(action)) return respond({ error: "invalid_action" }, 400);
  const source = body.source || "issues";
  const limit = Math.min(Math.max(Number(body.limit) || 50, 1), 100);
  const year = body.year == null ? null : Number(body.year);
  const stage = String(body.stage || "any").toLowerCase();
  const search = String(body.search || "").trim().slice(0, 100);
  const normalizedSearch = search.toLowerCase();

  if (year !== null && (!Number.isInteger(year) || year < 1990 || year > 2100)) {
    return respond({ error: "invalid_year" }, 400);
  }
  if (!["any", "upcoming", "open", "closed", "post_listing"].includes(stage)) {
    return respond({ error: "invalid_stage" }, 400);
  }
  if (action === "import" && source !== "subscriptions") {
    return respond({ error: "import_not_supported", message: "Only subscription snapshots can be imported from this screen." }, 400);
  }
  if (action === "import" && (!search || !/^[a-z0-9-]+$/i.test(search))) {
    return respond({ error: "symbol_required", message: "Search for one IPO symbol before importing." }, 400);
  }

  const sourceKey = source === "issues" ? "ipos_markets_index"
    : source === "subscriptions" ? "ipos_markets_subscription_api" : null;
  if (!sourceKey) return respond({ error: "unsupported_source" }, 400);

  const fetchedAt = new Date().toISOString();
  const fetchJson = async (url: string): Promise<{ response: Response; payload: unknown }> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "IPO-RADAR/1.0 (source importer)" },
        signal: controller.signal,
      });
      const payload = response.ok ? await response.json() : null;
      return { response, payload };
    } finally {
      clearTimeout(timeout);
    }
  };

  try {
    let upstream: Response;
    let payload: unknown = null;
    let fetchedMode = "directory";

    if (source === "subscriptions" && search && /^[a-z0-9-]+$/i.test(search)) {
      const candidates = [
        `https://ipos.markets/api/v1/subscription?symbol=${encodeURIComponent(search)}`,
        `https://ipos.markets/api/v1/subscription/${encodeURIComponent(search)}.json`,
      ];
      for (const candidateUrl of candidates) {
        const candidate = await fetchJson(candidateUrl);
        if (!candidate.response.ok) {
          if (candidate.response.status === 404) continue;
          return respond({ error: "upstream_http_error", upstream_status: candidate.response.status, attempted_url: candidateUrl }, 502);
        }
        const candidateRows = extractRecords(candidate.payload, "subscriptions").map(asRecord);
        const wanted = search.toLowerCase();
        const found = candidateRows.find((row) => {
          const exchange = asRecord(row.exchange);
          return [
            row.symbol, row.ticker, row.slug, row.name, row.company_name,
            exchange.nse, exchange.bse,
          ].some((value) => String(value ?? "").toLowerCase() === wanted);
        });
        if (found) {
          upstream = candidate.response;
          payload = found;
          fetchedMode = "single_issue";
          break;
        }
      }
    }

    if (payload === null) {
      const directory = await fetchJson(source === "issues"
        ? "https://ipos.markets/data/issues_index.json"
        : "https://ipos.markets/api/v1/subscription");
      upstream = directory.response;
      payload = directory.payload;
      if (!upstream.ok) return respond({ error: "upstream_http_error", upstream_status: upstream.status }, 502);
    }

    const records = extractRecords(payload, source);
    const needsIndex = source === "subscriptions" && fetchedMode === "single_issue";
    let issueIndex: Row[] = [];
    if (needsIndex) {
      const indexResult = await fetchJson("https://ipos.markets/data/issues_index.json");
      if (indexResult.response.ok) issueIndex = extractRecords(indexResult.payload, "issues").map(asRecord);
    }

    const findIndexRecord = (row: Row) => issueIndex.find((candidate) => {
      const rowSymbol = String(row.symbol ?? row.ticker ?? "").toLowerCase();
      const refSymbol = String(candidate.symbol ?? candidate.ticker ?? "").toLowerCase();
      const rowSlug = String(row.slug ?? "").toLowerCase();
      const refSlug = String(candidate.slug ?? "").toLowerCase();
      return (rowSymbol && rowSymbol === refSymbol) || (rowSlug && rowSlug === refSlug);
    });

    const matches = records.filter((item) => {
      const row = asRecord(item);
      if (!Object.keys(row).length) return false;
      const index = findIndexRecord(row);
      const effectiveYear = getIssueYear(row) ?? (index ? getIssueYear(index) : null);
      if (year !== null && effectiveYear !== year) return false;
      const effectiveStage = normalizeStage(row.stage ?? row.status ?? index?.stage ?? index?.status);
      if (stage !== "any" && effectiveStage !== stage) return false;
      if (normalizedSearch) {
        const exchange = Object.values(asRecord(row.exchange)).join(" ");
        const haystack = [row.symbol, row.ticker, row.name, row.company_name, row.company, row.slug, exchange]
          .map((value) => String(value ?? "").toLowerCase()).join(" ");
        if (!haystack.includes(normalizedSearch)) return false;
      }
      return true;
    });

    const prepared = [];
    for (const item of matches.slice(0, limit)) {
      const row = asRecord(item);
      const index = findIndexRecord(row);
      const symbol = String(row.symbol ?? row.ticker ?? "").trim().toUpperCase();
      const slug = String(row.slug ?? index?.slug ?? "").trim();
      const companyName = String(row.name ?? row.company_name ?? row.company ?? index?.name ?? "").trim();
      const normalized = source === "subscriptions" ? normalizeSubscription(row) : [];
      let existingIpo: Row | null = null;
      if (symbol) {
        const bySymbol = await supabase.from("ipos").select("id,company_name,slug,symbol").eq("symbol", symbol).maybeSingle();
        if (!bySymbol.error && bySymbol.data) existingIpo = bySymbol.data as Row;
      }
      if (!existingIpo && slug) {
        const bySlug = await supabase.from("ipos").select("id,company_name,slug,symbol").eq("slug", slug).maybeSingle();
        if (!bySlug.error && bySlug.data) existingIpo = bySlug.data as Row;
      }
      prepared.push({
        symbol, slug, company_name: companyName,
        year: getIssueYear(row) ?? (index ? getIssueYear(index) : null),
        stage: row.stage ?? row.status ?? index?.stage ?? index?.status ?? null,
        price_band: index?.band ?? index?.price_band ?? row.band ?? null,
        open_date: validDate(index?.open ?? index?.open_date),
        close_date: validDate(index?.close ?? index?.close_date),
        listing_date: validDate(index?.listing ?? index?.listing_date),
        board: row.board ?? index?.board ?? null,
        exchange: Object.keys(asRecord(row.exchange)).length
          ? Object.entries(asRecord(row.exchange)).map(([key, value]) => `${key.toUpperCase()}: ${value}`).join(" / ")
          : null,
        ipo_match: existingIpo ? { status: "matched", ...existingIpo } : { status: "will_create_unverified_master" },
        subscription: {
          as_of: typeof row.as_of === "string" ? row.as_of : null,
          venue: typeof row.venue === "string" ? row.venue : null,
          final: row.final === true,
          basis: typeof row.basis === "string" ? row.basis : null,
          total_bid: finiteNumber(row.total_bid),
          total_offered: finiteNumber(row.total_offered),
          categories: normalized,
        },
        raw: row,
      });
    }

    if (action === "import") {
      if (prepared.length !== 1) return respond({ error: "single_record_required", message: "Import exactly one matching IPO symbol at a time." }, 400);
      const record = prepared[0];
      const raw = asRecord(record.raw);
      if (!record.symbol || !record.slug || !record.company_name) {
        return respond({ error: "incomplete_master_record", message: "The source record is missing a symbol, slug, or company name." }, 422);
      }
      if (raw.final !== true || !["exact", "lower_bound"].includes(String(raw.basis))) {
        return respond({ error: "subscription_not_final", message: "Only final subscription snapshots with exact or lower-bound basis can be imported." }, 422);
      }
      if (!record.subscription.categories.length) {
        return respond({ error: "no_subscription_values", message: "The source contains no numeric subscription multiples." }, 422);
      }

      let ipoId = record.ipo_match.status === "matched" ? String(record.ipo_match.id) : "";
      if (!ipoId) {
        const master = {
          company_name: record.company_name,
          slug: record.slug,
          symbol: record.symbol,
          market: "India",
          exchange: record.exchange,
          ipo_type: record.board,
          status: String(record.stage || "closed").toLowerCase(),
          price_band: record.price_band,
          open_date: record.open_date,
          close_date: record.close_date,
          listing_date: record.listing_date,
          source_name: "ipos.markets issue index (secondary)",
          source_url: "https://ipos.markets/data/issues_index.json",
          verified_at: null,
          data_status: "unverified",
        };
        const inserted = await supabase.from("ipos").insert(master).select("id").single();
        if (inserted.error || !inserted.data) {
          return respond({ error: "ipo_master_insert_failed", message: inserted.error?.message || "Could not create IPO master record." }, 500);
        }
        ipoId = inserted.data.id;
      }

      const sourceName = "ipos.markets (NSE subscription data mirror)";
      const sourceUrl = issueUrl(record.slug, record.symbol);
      const sourceAsOf = typeof raw.as_of === "string" ? raw.as_of : null;
      if (!sourceAsOf || Number.isNaN(new Date(sourceAsOf).getTime())) {
        return respond({ error: "missing_source_timestamp", message: "A valid source timestamp is required for an auditable import." }, 422);
      }

      const rows = record.subscription.categories.map((category) => ({
        ipo_id: ipoId,
        category: category.category,
        subscription_times: category.times,
        recorded_at: sourceAsOf,
        source_name: sourceName,
        source_url: sourceUrl,
        verified_at: null,
        data_status: "unverified",
        bid_count: category.bid_count,
        offered_count: category.offered_count,
        application_count: category.application_count,
        basis: String(raw.basis),
        is_final: raw.final === true,
        venue: typeof raw.venue === "string" ? raw.venue : null,
        source_as_of: sourceAsOf,
      }));

      const saved = await supabase.from("ipo_subscriptions")
        .upsert(rows, { onConflict: "ipo_id,category,source_name,source_as_of" })
        .select("id,category,subscription_times");
      if (saved.error) {
        return respond({ error: "subscription_import_failed", message: saved.error.message, ipo_id: ipoId }, 500);
      }

      return respond({
        mode: "import_complete",
        imported: saved.data?.length ?? rows.length,
        company_name: record.company_name,
        symbol: record.symbol,
        ipo_id: ipoId,
        rows: saved.data ?? [],
        data_status: "unverified",
        source_name: sourceName,
        source_url: sourceUrl,
        source_as_of: sourceAsOf,
        note: "Imported as unverified secondary-feed data. No GMP or listing-gain values were created.",
      });
    }

    return respond({
      mode: "preview_only",
      action: "preview",
      source,
      source_key: sourceKey,
      fetched_mode: fetchedMode,
      fetched_at: new Date().toISOString(),
      upstream_status: upstream!.status,
      total_records_detected: records.length,
      matching_records: matches.length,
      records_returned: prepared.length,
      filters: { year, stage, search },
      records: prepared,
      import_available: source === "subscriptions" && prepared.length === 1,
      warning: "Preview only. No database records were changed. ipos.markets is a secondary convenience feed. Imports are marked unverified and must not be presented as official verified data.",
    });
  } catch (error) {
    return respond({
      error: "source_operation_failed",
      message: error instanceof Error ? error.message : "Unknown error",
      source,
    }, 502);
  }
});
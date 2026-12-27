import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "https://ipo-radar-two.vercel.app",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-ipo-cron-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
function reply(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers });
}
type Row = Record<string, unknown>;
function obj(v: unknown): Row {
  return v && typeof v === "object" && !Array.isArray(v) ? v as Row : {};
}
function dateOnly(v: unknown): string | null {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const d = new Date(v + "T00:00:00Z");
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? null : v;
}
function numberOrNull(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim()) {
    const parsed = Number(v.replace(/,/g, ""));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}
function normalizeStatus(v: unknown): string {
  const s = String(v ?? "").trim().toLowerCase().replace(/[ -]+/g, "_");
  if (["listed", "post_listing", "postlist", "trading"].includes(s)) return "listed";
  if (["upcoming", "open", "closed"].includes(s)) return s;
  if (["drhp_filed", "rhp_filed", "announced", "ipo_announced", "issue_announced", "pre_issue", "filed"].includes(s)) return "unknown";
  return "unknown";
}
function normalizeRows(payload: unknown): Row[] {
  const root = obj(payload);
  const raw = Array.isArray(payload) ? payload :
    Array.isArray(root.issues) ? root.issues :
    Array.isArray(root.data) ? root.data :
    Array.isArray(root.items) ? root.items : [];
  const seen = new Set<string>();
  const out: Row[] = [];
  for (const item of raw) {
    const r = obj(item);
    const offerType = String(r.offer_type ?? "ipo").toLowerCase();
    const board = String(r.board ?? "").toLowerCase();
    const slug = String(r.slug ?? "").trim();
    const name = String(r.name ?? r.company_name ?? "").trim();
    if (offerType !== "ipo" || !["mainboard", "sme"].includes(board) || !slug || !name) continue;
    if (seen.has(slug)) continue;
    seen.add(slug);
    const exchangeObj = obj(r.exchange);
    const exchangeText = Object.entries(exchangeObj)
      .filter(([, value]) => value !== null && value !== undefined && String(value).trim())
      .map(([key, value]) => key.toUpperCase() + ": " + String(value)).join(" / ");
    const stage = r.stage ?? null;
    let openDate = dateOnly(r.open ?? r.open_date);
    let closeDate = dateOnly(r.close ?? r.close_date);
    let listingDate = dateOnly(r.listing ?? r.listing_date);
    const statusValue = normalizeStatus(stage ?? r.status);
    const flags: string[] = [];
    if (!(typeof r.symbol === "string" && r.symbol.trim())) flags.push("missing_symbol");
    const normalizedStage = String(stage ?? "").trim().toLowerCase().replace(/[ -]+/g, "_");
    const isPreIssuePipeline = ["drhp_filed", "rhp_filed", "announced", "ipo_announced", "issue_announced", "pre_issue", "filed"].includes(normalizedStage);
    if (isPreIssuePipeline) flags.push("pre_issue_pipeline");
    else if (statusValue === "unknown") flags.push("unknown_status");

    // A listed IPO cannot have a new issue opening after its own historical listing.
    // Keep the listing date and discard contradictory issue dates from the secondary feed.
    if (statusValue === "listed" && listingDate && openDate && listingDate < openDate) {
      openDate = null;
      closeDate = null;
      flags.push("issue_dates_after_listing_date");
    } else if (listingDate && openDate && listingDate < openDate) {
      listingDate = null;
      flags.push("listing_date_before_open_date");
    }
    if (openDate && closeDate && closeDate < openDate) {
      closeDate = null;
      flags.push("close_date_before_open_date");
    }
    if (listingDate && closeDate && listingDate < closeDate) {
      listingDate = null;
      flags.push("listing_date_before_close_date");
    }
    const band = typeof r.band === "string" && r.band.trim() ? r.band.trim() : null;
    if (band && !/^(?:(?:₹|rs\.?)\s*)?[0-9,.]+(?:\s*\/-)?(?:\s*(?:-|–|—|to)\s*(?:(?:₹|rs\.?)\s*)?[0-9,.]+(?:\s*\/-)?)?$/i.test(band)) flags.push("nonstandard_price_band_format");
    const issueSize = numberOrNull(r.size);
    const hasScheduledIssueWindow = ["upcoming", "open", "closed"].includes(statusValue) && Boolean(openDate || closeDate);
    if (hasScheduledIssueWindow && !band) flags.push("missing_price_band");
    if (hasScheduledIssueWindow && issueSize === null) flags.push("missing_issue_size");
    out.push({
      company_name: name,
      slug,
      symbol: typeof r.symbol === "string" && r.symbol.trim() ? r.symbol.trim() : null,
      market: "India",
      exchange: exchangeText || (typeof r.exchange === "string" ? r.exchange : null),
      ipo_type: board,
      status: statusValue,
      source_stage: typeof stage === "string" ? stage : null,
      data_quality_flags: flags,
      price_band: band,
      issue_size: issueSize,
      issue_price: numberOrNull(r.price),
      listing_gain_percent: numberOrNull(r.gain),
      current_price: numberOrNull(r.cmp),
      current_gain_percent: numberOrNull(r.cmp_gain),
      sector: typeof r.sector === "string" && r.sector.trim() ? r.sector.trim() : null,
      open_date: openDate,
      close_date: closeDate,
      listing_date: listingDate,
      source_name: "ipos.markets issue index (secondary)",
      source_url: "https://ipos.markets/data/issues_index.json",
      verified_at: null,
      data_status: "unverified",
    });
  }
  return out.sort((a, b) => String(a.slug).localeCompare(String(b.slug)));
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const auth = req.headers.get("Authorization");
  const cronToken = req.headers.get("x-ipo-cron-token");
  const url = Deno.env.get("SUPABASE_URL");
  const anon = Deno.env.get("SUPABASE_ANON_KEY");
  if (!url || !anon) return reply({ error: "server_configuration_missing" }, 500);
  let supabase: any;
  if (cronToken) {
    const serviceRoleKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if(!serviceRoleKey) return reply({error:"service_role_configuration_missing"},500);
    const privilegedDb=createClient(url,serviceRoleKey,{auth:{persistSession:false}});
    const {data:validToken,error:tokenError}=await privilegedDb.rpc("validate_ipo_radar_cron_token",{p_token:cronToken});
    if(tokenError||validToken!==true) return reply({error:"unauthorized_cron_request"},401);
    supabase=createClient(url,serviceRoleKey,{auth:{persistSession:false}});
  } else {
    if (!auth?.startsWith("Bearer ")) return reply({ error: "unauthorized" }, 401);
    supabase=createClient(url,anon,{global:{headers:{Authorization:auth}},auth:{persistSession:false,autoRefreshToken:false}});
    const {data:userData,error:userError}=await supabase.auth.getUser();
    if(userError||!userData.user) return reply({error:"unauthorized"},401);
    const {data:admin,error:adminError}=await supabase.from("admin_users").select("user_id").eq("user_id",userData.user.id).maybeSingle();
    if(adminError||!admin) return reply({error:"admin_only"},403);
  }

  let body: { action?: string; offset?: number; batch_size?: number; expected_total?: number };
  try { body = await req.json(); } catch { return reply({ error: "invalid_json" }, 400); }
  const action = body.action ?? "preview";
  if (!["preview", "import", "import_all"].includes(action)) return reply({ error: "invalid_action" }, 400);
  const offset = Math.max(0, Math.floor(Number(body.offset) || 0));
  const batchSize = Math.min(100, Math.max(1, Math.floor(Number(body.batch_size) || 100)));

  try {
    const response = await fetch("https://ipos.markets/data/issues_index.json", {
      headers: { Accept: "application/json", "User-Agent": "IPO-RADAR/1.0 (bulk master importer)" },
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) return reply({ error: "upstream_http_error", upstream_status: response.status }, 502);
    const payload = await response.json();
    const eligible = normalizeRows(payload);
    const detectedRoot = obj(payload);
    const rawRecords = Array.isArray(payload) ? payload :
      Array.isArray(detectedRoot.issues) ? detectedRoot.issues :
      Array.isArray(detectedRoot.data) ? detectedRoot.data :
      Array.isArray(detectedRoot.items) ? detectedRoot.items : [];
    if (!eligible.length) return reply({ error: "empty_or_unrecognized_source", message: "The source format did not contain eligible mainboard/SME IPO records." }, 502);

    if (action === "import_all") {
      let inserted = 0;
      let skipped = 0;
      const batchSize = 250;
      let updated = 0;
      let protectedExisting = 0;
      for (let start = 0; start < eligible.length; start += batchSize) {
        const batch = eligible.slice(start, start + batchSize);
        const slugs = batch.map(row => String(row.slug));
        const { data: existing, error: lookupError } = await supabase.from("ipos")
          .select("slug,source_name,data_status,verified_at")
          .in("slug", slugs);
        if (lookupError) return reply({ error: "existing_record_lookup_failed", message: lookupError.message, offset: start }, 500);
        const existingBySlug = new Map((existing || []).map((row:any) => [row.slug,row]));
        const safeUpdates = batch.filter(row => {
          const prior:any = existingBySlug.get(String(row.slug));
          return !!prior && prior.source_name === "ipos.markets issue index (secondary)" &&
            prior.data_status === "unverified" && prior.verified_at == null;
        });
        const inserts = batch.filter(row => !existingBySlug.has(String(row.slug)));
        const protectedRows = batch.length - safeUpdates.length - inserts.length;
        let insertedThisBatch = 0;
        if (inserts.length) {
          const { data, error } = await supabase.from("ipos")
            .upsert(inserts, { onConflict: "slug", ignoreDuplicates: true })
            .select("id");
          if (error) return reply({ error: "database_insert_failed", message: error.message, offset: start, inserted_before_error: inserted }, 500);
          insertedThisBatch = data?.length ?? 0;
          inserted += insertedThisBatch;
        }
        if (safeUpdates.length) {
          const { data, error } = await supabase.from("ipos")
            .upsert(safeUpdates, { onConflict: "slug" })
            .select("id");
          if (error) return reply({ error: "database_refresh_failed", message: error.message, offset: start, updated_before_error: updated }, 500);
          updated += data?.length ?? 0;
        }
        skipped += protectedRows + inserts.length - insertedThisBatch;
        protectedExisting += protectedRows;
      }
      return reply({
        mode: "scheduled_incremental_import",
        source: "ipos.markets issue index (secondary)",
        source_records_detected: rawRecords.length,
        eligible_equity_ipos: eligible.length,
        batches_processed: Math.ceil(eligible.length / batchSize),
        inserted,
        updated_secondary_unverified: updated,
        protected_existing: protectedExisting,
        existing_records_preserved: true,
        data_status: "unverified",
        note: "Adds missing IPO master records and refreshes only existing rows still marked unverified from this same secondary feed. Original seed records and verified records are protected."
      });
    }

    if (action === "preview") {
      return reply({
        mode: "preview_only",
        source: "ipos.markets issue index",
        source_url: "https://ipos.markets/data/issues_index.json",
        fetched_at: new Date().toISOString(),
        source_records_detected: rawRecords.length,
        eligible_equity_ipos: eligible.length,
        excluded_non_equity_or_incomplete: Math.max(0, rawRecords.length - eligible.length),
        batch_size: 100,
        estimated_batches: Math.ceil(eligible.length / 100),
        existing_records_will_be_preserved: true,
        warning: "Preview only. Import adds missing mainboard/SME IPO records and refreshes only existing rows still unverified from this secondary source. Issue size, issue price, listing gain, current price and sector are imported where supplied; lot size is not available in this index. All imported source fields remain unverified.",
      });
    }

    if (!Number.isInteger(body.expected_total) || body.expected_total !== eligible.length) {
      return reply({ error: "source_changed", message: "The source record count changed since preview. Run preview again before importing.", current_total: eligible.length }, 409);
    }
    if (offset >= eligible.length) {
      return reply({ mode: "import_batch", processed: 0, inserted: 0, next_offset: offset, total: eligible.length, done: true });
    }
    const batch = eligible.slice(offset, offset + batchSize);
    const { data, error } = await supabase.from("ipos")
      .upsert(batch, { onConflict: "slug", ignoreDuplicates: true })
      .select("id");
    if (error) return reply({ error: "database_insert_failed", message: error.message, offset }, 500);
    const nextOffset = offset + batch.length;
    return reply({
      mode: "import_batch",
      processed: batch.length,
      inserted: data?.length ?? 0,
      skipped_existing: batch.length - (data?.length ?? 0),
      next_offset: nextOffset,
      total: eligible.length,
      done: nextOffset >= eligible.length,
    });
  } catch (error) {
    return reply({ error: "bulk_import_failed", message: error instanceof Error ? error.message : "Unknown error" }, 502);
  }
});
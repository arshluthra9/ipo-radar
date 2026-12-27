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
function obj(value: unknown): Row {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
}
function num(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}
function records(payload: unknown): Row[] {
  const root = obj(payload);
  const values = Array.isArray(payload) ? payload
    : Array.isArray(root.issues) ? root.issues
    : Array.isArray(root.data) ? root.data
    : Array.isArray(root.items) ? root.items : [];
  return values.map(obj);
}
function detailUrl(path: unknown): string | null {
  if (typeof path !== "string" || !path.trim()) return null;
  try {
    const url = new URL(path, "https://ipos.markets");
    if (url.origin !== "https://ipos.markets") return null;
    return url.toString();
  } catch {
    return null;
  }
}
function snapshotRows(detail: Row, ipoId: string, sourceUrl: string) {
  const asOf = typeof detail.as_of === "string" ? detail.as_of : "";
  if (!asOf || Number.isNaN(new Date(asOf).getTime())) return [];
  if (detail.final !== true) return [];
  const basis = String(detail.basis ?? "");
  if (!["exact", "lower_bound"].includes(basis)) return [];
  const categories = obj(detail.categories);
  const output: Row[] = [];
  const total = basis === "exact" ? num(detail.total_times) : num(detail.lower_bound_times);
  if (total !== null) {
    output.push({
      ipo_id: ipoId, category: "Total", subscription_times: total,
      recorded_at: asOf, source_name: "ipos.markets (NSE/BSE subscription mirror)",
      source_url: sourceUrl, verified_at: null, data_status: "unverified",
      bid_count: num(detail.total_bid), offered_count: num(detail.total_offered),
      application_count: null, basis, is_final: true,
      venue: typeof detail.venue === "string" ? detail.venue : null, source_as_of: asOf,
    });
  }
  for (const key of ["QIB", "NII", "RII", "EMP", "PH", "SH"]) {
    const category = obj(categories[key]);
    const times = num(category.times);
    if (times === null) continue;
    output.push({
      ipo_id: ipoId, category: key, subscription_times: times,
      recorded_at: asOf, source_name: "ipos.markets (NSE/BSE subscription mirror)",
      source_url: sourceUrl, verified_at: null, data_status: "unverified",
      bid_count: num(category.bid), offered_count: num(category.offered),
      application_count: num(category.applications), basis, is_final: true,
      venue: typeof detail.venue === "string" ? detail.venue : null, source_as_of: asOf,
    });
  }
  return output;
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const authorization = req.headers.get("Authorization");
  const cronToken = req.headers.get("x-ipo-cron-token");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
  if (!supabaseUrl || !anonKey) return reply({ error: "server_configuration_missing" }, 500);
  let supabase: any;
  if (cronToken) {
    const serviceRoleKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if(!serviceRoleKey) return reply({error:"service_role_configuration_missing"},500);
    const privilegedDb=createClient(supabaseUrl,serviceRoleKey,{auth:{persistSession:false}});
    const {data:validToken,error:tokenError}=await privilegedDb.rpc("validate_ipo_radar_cron_token",{p_token:cronToken});
    if(tokenError||validToken!==true) return reply({error:"unauthorized_cron_request"},401);
    supabase=createClient(supabaseUrl,serviceRoleKey,{auth:{persistSession:false}});
  } else {
    if (!authorization?.startsWith("Bearer ")) return reply({ error: "unauthorized" }, 401);
    supabase=createClient(supabaseUrl,anonKey,{global:{headers:{Authorization:authorization}},auth:{persistSession:false,autoRefreshToken:false}});
    const {data:userData,error:userError}=await supabase.auth.getUser();
    if(userError||!userData.user) return reply({error:"unauthorized"},401);
    const {data:admin,error:adminError}=await supabase.from("admin_users").select("user_id").eq("user_id",userData.user.id).maybeSingle();
    if(adminError||!admin) return reply({error:"admin_only"},403);
  }

  let body: { action?: string; offset?: number; batch_size?: number; expected_total?: number };
  try { body = await req.json(); } catch { return reply({ error: "invalid_json" }, 400); }
  const action = body.action ?? "preview";
  if (!["preview", "import", "status", "scheduled_refresh"].includes(action)) return reply({ error: "invalid_action" }, 400);

  if (action === "status") {
    const snapshots = new Set<string>();
    let rowsSaved = 0;
    const pageSize = 500;
    for (let from = 0; ; from += pageSize) {
      const { data, error } = await supabase.from("ipo_subscriptions")
        .select("ipo_id")
        .eq("source_name", "ipos.markets (NSE/BSE subscription mirror)")
        .order("ipo_id", { ascending: true })
        .range(from, from + pageSize - 1);
      if (error) return reply({ error: "status_query_failed", message: error.message }, 500);
      const page = data ?? [];
      rowsSaved += page.length;
      for (const row of page) snapshots.add(String(row.ipo_id));
      if (page.length < pageSize) break;
    }
    return reply({
      mode: "status",
      ipo_snapshots_saved: snapshots.size,
      rows_saved: rowsSaved,
      data_status: "unverified",
    });
  }

  try {
    if(action==="scheduled_refresh"){
      const today=new Date().toISOString().slice(0,10);
      const {data:state,error:stateError}=await supabase.from("ipo_subscription_refresh_state")
        .select("run_date,next_offset,expected_total,completed_at").eq("id",true).maybeSingle();
      if(stateError) return reply({error:"refresh_state_read_failed",message:stateError.message},500);
      if(state?.run_date===today && state.completed_at){
        return reply({mode:"scheduled_refresh",processed:0,rows_saved:0,next_offset:state.next_offset,total:state.expected_total,done:true,message:"Today's subscription snapshot refresh is already complete; waiting for tomorrow's cycle."});
      }
      if((!state || state.run_date!==today) && new Date().getUTCHours()<3){
        return reply({mode:"scheduled_refresh_waiting",processed:0,next_offset:0,done:false,message:"Waiting for the daily SEBI discovery and IPO master refresh jobs before starting subscription refresh."});
      }
    }
    const manifestResponse = await fetch("https://ipos.markets/api/v1/subscription/index.json", {
      headers: { Accept: "application/json", "User-Agent": "IPO-RADAR/1.0 (subscription backfill)" },
      signal: AbortSignal.timeout(15000),
    });
    if (!manifestResponse.ok) return reply({ error: "upstream_http_error", upstream_status: manifestResponse.status }, 502);
    const manifest = await manifestResponse.json();
    const root = obj(manifest);
    const all = records(manifest);
    const sourceRows = all.length ? all : records(root.issues);
    const eligible = sourceRows.filter((r) =>
      ["mainboard", "sme"].includes(String(r.board ?? "").toLowerCase()) &&
      ["exact", "lower_bound"].includes(String(r.basis ?? "")) &&
      typeof r.as_of === "string" &&
      !!detailUrl(r.path)
    );

    if (action === "preview") {
      return reply({
        mode: "preview_only",
        source: "ipos.markets subscription manifest",
        source_url: "https://ipos.markets/api/v1/subscription/index.json",
        fetched_at: new Date().toISOString(),
        source_records_detected: sourceRows.length,
        eligible_final_equity_snapshots: eligible.length,
        excluded_records: Math.max(0, sourceRows.length - eligible.length),
        batch_size: 8,
        estimated_batches: Math.ceil(eligible.length / 8),
        warning: "This backfills each IPO's latest available FINAL snapshot only. It does not recreate day-by-day historical bidding. All imported rows remain unverified secondary-source data; no IPO master records, GMP, or listing gains are created.",
      });
    }

    let offset = Math.max(0, Math.floor(Number(body.offset) || 0));
    let batchSize = Math.min(8, Math.max(1, Math.floor(Number(body.batch_size) || 8)));
    let retryCount = 0;
    if (action === "scheduled_refresh") {
      batchSize = 8;
      const runDate = new Date().toISOString().slice(0,10);
      const {data:state,error:stateError}=await supabase.from("ipo_subscription_refresh_state")
        .select("run_date,next_offset,expected_total,completed_at,retry_count").eq("id",true).maybeSingle();
      if(stateError) return reply({error:"refresh_state_read_failed",message:stateError.message},500);
      if((!state || state.run_date!==runDate) && new Date().getUTCHours()<3){
        return reply({mode:"scheduled_refresh_waiting",processed:0,next_offset:0,total:eligible.length,done:false,message:"Waiting for the daily SEBI discovery and IPO master refresh jobs to finish before starting subscription refresh."});
      }
      if(!state || state.run_date!==runDate || state.expected_total!==eligible.length){
        const {error:resetError}=await supabase.from("ipo_subscription_refresh_state").upsert({
          id:true,run_date:runDate,next_offset:0,expected_total:eligible.length,retry_count:0,completed_at:null,last_error:null,updated_at:new Date().toISOString()
        },{onConflict:"id"});
        if(resetError) return reply({error:"refresh_state_reset_failed",message:resetError.message},500);
        offset=0;
      } else {
        offset=Number(state.next_offset)||0;
        retryCount=Number(state.retry_count)||0;
        if(state.completed_at || offset>=eligible.length){
          return reply({mode:"scheduled_refresh",processed:0,rows_saved:0,next_offset:offset,total:eligible.length,done:true,message:"Today's subscription snapshot refresh is already complete."});
        }
      }
    } else {
      if (!Number.isInteger(body.expected_total) || body.expected_total !== eligible.length) {
        return reply({ error: "source_changed", message: "The manifest count changed since preview. Run preview again.", current_total: eligible.length }, 409);
      }
    }
    if (offset >= eligible.length) {
      return reply({ mode: action==="scheduled_refresh"?"scheduled_refresh":"import_batch", processed: 0, inserted: 0, skipped: 0, next_offset: offset, total: eligible.length, done: true });
    }

    const batch = eligible.slice(offset, offset + batchSize);
    const results = await Promise.all(batch.map(async (summary) => {
      const url = detailUrl(summary.path);
      if (!url) return { rows: [], skipped: 1, reason: "invalid_path" };
      const response = await fetch(url, {
        headers: { Accept: "application/json", "User-Agent": "IPO-RADAR/1.0 (subscription backfill)" },
        signal: AbortSignal.timeout(12000),
      });
      if (!response.ok) return { rows: [], skipped: 1, reason: "detail_fetch_failed" };
      const detail = obj(await response.json());
      if (detail.final !== true || !["exact", "lower_bound"].includes(String(detail.basis ?? ""))) {
        return { rows: [], skipped: 1, reason: "not_final_or_unsupported_basis" };
      }

      const symbol = String(detail.symbol ?? summary.symbol ?? detail.ticker ?? "").trim().toUpperCase();
      const slug = String(detail.slug ?? summary.slug ?? "").trim();
      let ipo: Row | null = null;
      if (symbol) {
        const found = await supabase.from("ipos").select("id").eq("symbol", symbol).limit(1).maybeSingle();
        if (!found.error && found.data) ipo = found.data as Row;
      }
      if (!ipo && slug) {
        const found = await supabase.from("ipos").select("id").eq("slug", slug).limit(1).maybeSingle();
        if (!found.error && found.data) ipo = found.data as Row;
      }
      if (!ipo?.id) return { rows: [], skipped: 1, reason: "ipo_master_not_matched" };
      const rows = snapshotRows(detail, String(ipo.id), url);
      return rows.length ? { rows, skipped: 0, reason: "ready" } : { rows: [], skipped: 1, reason: "no_numeric_values" };
    }));

    const rows = results.flatMap((item) => item.rows);
    if (rows.length) {
      const saved = await supabase.from("ipo_subscriptions")
        .upsert(rows, { onConflict: "ipo_id,category,source_name,source_as_of" })
        .select("id");
      if (saved.error) return reply({ error: "database_upsert_failed", message: saved.error.message, offset }, 500);
    }

    const skipped = results.filter((item) => item.skipped > 0).length;
    const transientFailures = results.filter((item) => item.reason === "detail_fetch_failed").length;
    if(action==="scheduled_refresh" && transientFailures>0 && retryCount<2){
      const {error:retryError}=await supabase.from("ipo_subscription_refresh_state").update({
        retry_count:retryCount+1,last_error:transientFailures+" detail fetches failed; retrying the same batch.",updated_at:new Date().toISOString()
      }).eq("id",true);
      if(retryError) return reply({error:"refresh_retry_checkpoint_failed",message:retryError.message},500);
      return reply({mode:"scheduled_refresh_retry",processed:batch.length,rows_saved:rows.length,skipped,next_offset:offset,total:eligible.length,retry_count:retryCount+1,done:false,message:"Transient detail fetch failures; this batch will be retried without advancing the cursor."});
    }
    const nextOffset = offset + batch.length;
    const done = nextOffset >= eligible.length;
    if(action==="scheduled_refresh"){
      const {error:checkpointError}=await supabase.from("ipo_subscription_refresh_state").update({
        next_offset:nextOffset,retry_count:0,completed_at:done?new Date().toISOString():null,last_error:transientFailures>0?"Some detail records remained unavailable after retries.":null,updated_at:new Date().toISOString()
      }).eq("id",true);
      if(checkpointError) return reply({error:"refresh_checkpoint_failed",message:checkpointError.message,next_offset:offset},500);
    }
    return reply({
      mode: action==="scheduled_refresh"?"scheduled_refresh":"import_batch",
      processed: batch.length,
      ipo_snapshots_saved: results.length - skipped,
      rows_saved: rows.length,
      skipped,
      skip_reasons: results.reduce((acc, item) => {
        if (item.reason !== "ready") acc[item.reason] = (acc[item.reason] ?? 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      next_offset: nextOffset,
      total: eligible.length,
      done,
    });
  } catch (error) {
    return reply({ error: "subscription_backfill_failed", message: error instanceof Error ? error.message : "Unknown error" }, 502);
  }
});
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const headers = {
  "Access-Control-Allow-Origin": "https://ipo-radar-two.vercel.app",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-ipo-cron-token",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Content-Type": "application/json",
};
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });

function extractNumbers(text: string, label: RegExp, skipNoteNumber = false): number[] | null {
  const match = label.exec(text);
  if (!match) return null;
  const tokens = text.slice(match.index + match[0].length).match(/\(?-?\d[\d,]*(?:\.\d+)?\)?|(?<![\w])[-–—](?![\w])/g) || [];
  const values: number[] = [];
  let startAt = 0;
  if (skipNoteNumber && tokens.length >= 2 && /^\d{1,2}$/.test(tokens[0]) && tokens[1].includes(".")) startAt = 1;
  for (const token of tokens.slice(startAt)) {
    if (/^[-–—]$/.test(token)) { values.push(0); continue; }
    const negative = token.startsWith("(") && token.endsWith(")");
    const value = Number(token.replace(/[(),]/g, ""));
    if (Number.isFinite(value)) values.push(negative ? -value : value);
    if (values.length === 5) break;
  }
  return values.length >= 3 ? values : null;
}

function extractHeaderColumns(text: string, rowLabel: RegExp, count: number): Array<{year:number;month:string}> {
  const match = rowLabel.exec(text);
  if (!match) return [];
  const before = text.slice(Math.max(0, match.index - 5000), match.index);
  const datePattern = /\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+(\d{1,2})(?:st|nd|rd|th)?[,]?\s+(20\d{2})\b|\b(\d{1,2})(?:st|nd|rd|th)?\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(20\d{2})\b/gi;
  const dates = [...before.matchAll(datePattern)].map(m => ({
    month: (m[1] || m[5] || "").toLowerCase(),
    year: Number(m[3] || m[6])
  })).filter(x => x.year >= 1990 && x.year <= 2100);
  const selected = dates.slice(-count);
  if (selected.length === count) return selected;
  const fyMatches = [...before.matchAll(/\bFY\s*(20\d{2})\b/gi)].map(m => ({year:Number(m[1]),month:"march"})).slice(-count);
  return fyMatches.length === count ? fyMatches : [];
}

function parseRows(pages: Array<{ page: number; text: string }>) {
  const ordered = [...pages].sort((a,b) => a.page-b.page);
  const normalized = ordered.map(p => p.text).join(" ").replace(/\s+/g, " ");
  const revenueLabel = /Revenue\s+from\s+operations?\s+/i;
  const assetsLabel = /(?:TOTAL|Total)\s+assets\s+/i;
  const equityLabel = /Total\s+Equity\s+/i;
  const patLabels = [
    /Restated\s+profit\s+after\s+tax\s*\(PAT\)\s*(?:\(III-IV\))?\s+/i,
    /Restated\s+profit\s+for\s+the\s+year\s*(?:\([A-Z]\))?\s+/i,
    /Restated\s+profit\s*\/\s*\(loss\)\s+for\s+the\s+period\s*\/\s*year\s+/i,
    /Profit\s*\/\s*\(Loss\)\s+for\s+the\s+year\s+/i,
    /Profit\s+for\s+the\s+(?:year\s*\/\s*period|period\s*\/\s*year|year)\s+/i
  ];
  const revenue = extractNumbers(normalized,revenueLabel,true);
  const assets = extractNumbers(normalized,assetsLabel);
  const equity = extractNumbers(normalized,equityLabel);
  let pat: number[] | null = null;
  let patLabel: RegExp | null = null;
  for (const label of patLabels) { const values=extractNumbers(normalized,label); if(values){pat=values;patLabel=label;break;} }
  const revenueYears = revenue ? extractHeaderColumns(normalized,revenueLabel,revenue.length) : [];
  const assetYears = assets ? extractHeaderColumns(normalized,assetsLabel,assets.length) : [];
  const equityYears = equity ? extractHeaderColumns(normalized,equityLabel,equity.length) : [];
  const patYears = pat && patLabel ? extractHeaderColumns(normalized,patLabel,pat.length) : [];
  const unitMillion = /(?:All amounts are in|₹ in)\s*₹?\s*(?:in\s*)?million/i.test(normalized) || /\(₹\s*in\s*Millions?\)/i.test(normalized);
  const unitCrore = /(?:All amounts are in|₹ in)\s*₹?\s*(?:in\s*)?crores?/i.test(normalized) || /\(₹\s*in\s*Crores?\)/i.test(normalized);
  const unitLakh = /(?:Rs\.?|INR|₹)\s*(?:in\s*)?lakhs?/i.test(normalized) || /amounts?\s+in\s+lakhs?/i.test(normalized);
  const divisor = unitMillion ? 10 : unitCrore ? 1 : unitLakh ? 100 : null;
  const scopeMatch = normalized.match(/(?:restated\s+)?(consolidated|standalone)\s+(?:financial information|financial statements)/i);
  const financialScope = scopeMatch?.[1]?.toLowerCase() ?? null;
  const statementStatus = /restated/i.test(normalized) ? "restated" : "unknown";
  const count = Math.min(revenue?.length ?? 0,pat?.length ?? 0,assets?.length ?? 0,equity?.length ?? 0);
  const annualColumns = revenueYears.length===count
    ? revenueYears.map((x,i)=>({ ...x,index:i })).filter(x=>x.month==="march")
    : [];
  const candidates = annualColumns.slice(-3).map(column => {
    const idx=column.index;
    const rowYearsOk = [assetYears,equityYears,patYears].every(arr=>arr.length===count && arr[idx]?.year===column.year);
    const vals=[revenue?.[idx],pat?.[idx],assets?.[idx],equity?.[idx]];
    const complete=!!divisor && !!financialScope && statementStatus==="restated" && rowYearsOk && vals.every(v=>typeof v==="number");
    const rv=vals[0],pv=vals[1],av=vals[2],ev=vals[3];
    return {
      financial_year:"FY "+column.year,
      revenue:complete?Number((rv!/divisor!).toFixed(4)):null,
      profit:complete?Number((pv!/divisor!).toFixed(4)):null,
      assets:complete?Number((av!/divisor!).toFixed(4)):null,
      net_worth:complete?Number((ev!/divisor!).toFixed(4)):null,
      liabilities:complete?Number(((av!-ev!)/divisor!).toFixed(4)):null,
      financial_scope:financialScope ?? "unknown",
      statement_status:statementStatus,
      source_unit:unitMillion?"INR million":unitCrore?"INR crore":unitLakh?"INR lakhs":"unknown",
      output_unit:"INR crore",
      source_page_numbers:ordered.map(p=>p.page),
      source_period_column:column.month+" "+column.year,
      status:complete?"candidate_complete":"review_required"
    };
  });
  return {
    candidates,
    checks:{
      revenue_row_found:!!revenue,profit_after_tax_row_found:!!pat,total_assets_row_found:!!assets,total_equity_row_found:!!equity,
      unit_detected:!!divisor,financial_scope_found:!!financialScope,statement_status:statementStatus,statement_column_count:count,header_years_found:revenueYears.length===count,
      annual_columns_found:annualColumns.length,annual_values_found:candidates.filter(c=>c.status==="candidate_complete").length
    },
    parser_version:"1.5.0",
    requires_human_review:true
  };
}
Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers });
  if (req.method !== "POST") return reply({ error: "method_not_allowed" }, 405);
  const authorization = req.headers.get("Authorization");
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
    if (!authorization?.startsWith("Bearer ")) return reply({ error: "unauthorized" }, 401);
    db=createClient(url,key,{global:{headers:{Authorization:authorization}},auth:{persistSession:false}});
    const {data:authData}=await db.auth.getUser();
    if(!authData.user) return reply({error:"unauthorized"},401);
    const {data:admin}=await db.from("admin_users").select("user_id").eq("user_id",authData.user.id).maybeSingle();
    if(!admin) return reply({error:"admin_only"},403);
  }

  let body: { document_id?: string; action?: string };
  try { body = await req.json(); } catch { return reply({ error: "invalid_json" }, 400); }
  let documentId = body.document_id;
  if (body.action === "process_queue") {
    const today = new Date().toISOString().slice(0,10);
    const recentCutoff = new Date(Date.now()-30*86400000).toISOString().slice(0,10);
    const {data:eligibleIpos,error:ipoListError}=await db.from("ipos").select("id")
      .or("status.in.(upcoming,open,ongoing),and(status.eq.unknown,open_date.gte."+today+"),and(status.eq.closed,close_date.gte."+recentCutoff+"),and(status.eq.listed,listing_date.gte."+recentCutoff+")")
      .not("is_duplicate","is",true).limit(1000);
    if(ipoListError) return reply({error:"current_ipo_scope_read_failed",message:ipoListError.message},500);
    const eligibleIds=(eligibleIpos||[]).map((x:any)=>x.id);
    if(!eligibleIds.length) return reply({action:"parser_queue_empty",processed:0,done:true});
    const {data:queue,error:queueError}=await db.from("ipo_financial_documents")
      .select("id,ipo_id,extraction_payload")
      .in("ipo_id",eligibleIds)
      .eq("extraction_status","text_extracted")
      .order("filing_date",{ascending:false})
      .limit(50);
    if(queueError) return reply({error:"parser_queue_read_failed",message:queueError.message},500);
    const queued=(queue||[]).find((item:any)=>{
      if(item.extraction_payload?.parsed_at) return false;
      const parsed=item.extraction_payload?.parsed_financial_candidates;
      const rows=parsed?.candidates ?? parsed?.financial_years;
      return !(Array.isArray(rows) && rows.length>0);
    });
    if(!queued) return reply({action:"parser_queue_empty",processed:0,done:true});
    documentId=queued.id;
  }
  if (!documentId) return reply({ error: "document_id_required" }, 400);

  const { data: doc, error } = await db.from("ipo_financial_documents")
    .select("id,issuer_name,symbol,ipo_id,document_type,source_url,extraction_status,extraction_payload")
    .eq("id", documentId).maybeSingle();
  if (error) return reply({ error: "document_lookup_failed", message: error.message }, 500);
  if (!doc) return reply({ error: "document_not_found" }, 404);
  const storedPages = doc.extraction_payload?.extracted_pages;
  if (!Array.isArray(storedPages) || storedPages.length === 0) {
    return reply({ error: "pages_not_extracted", message: "Extract the financial statement pages first. No data was changed." }, 409);
  }
  const existingCandidates = doc.extraction_payload?.parsed_financial_candidates;
  const existingRows = existingCandidates?.candidates ?? existingCandidates?.financial_years;
  if (Array.isArray(existingRows) && existingRows.length > 0) {
    return reply({
      action: "parse_skipped_existing_candidates",
      document_id: doc.id,
      issuer_name: doc.issuer_name,
      preserved_candidate_count: existingRows.length,
      note: "Existing manually saved or previously parsed candidates were preserved; automatic parsing did not overwrite them."
    });
  }
  const parsed = parseRows(storedPages);
  const payload = { ...(doc.extraction_payload || {}), parsed_financial_candidates: parsed, parsed_at: new Date().toISOString() };
  const { error: saveError } = await db.from("ipo_financial_documents")
    .update({ extraction_payload: payload, document_status: parsed.checks.annual_values_found === 3 ? "review_required" : "extraction_pending", review_notes: "Machine-parsed candidates saved for human review. No ipo_financials rows were created." })
    .eq("id", doc.id);
  if (saveError) return reply({ error: "candidate_save_failed", message: saveError.message }, 500);
  let importedFinancialRows = 0;
  const completeCandidates = parsed.candidates.filter((candidate:any) =>
    candidate.status === "candidate_complete" &&
    [candidate.revenue,candidate.profit,candidate.assets,candidate.net_worth,candidate.liabilities].every((value:any)=>typeof value === "number" && Number.isFinite(value))
  );
  if (doc.ipo_id && completeCandidates.length) {
    const financialRows = completeCandidates.map((candidate:any) => {
      const yearMatch = String(candidate.financial_year||"").match(/20\d{2}/);
      const year = yearMatch ? Number(yearMatch[0]) : null;
      return {
        ipo_id: doc.ipo_id,
        financial_year: String(candidate.financial_year||"").replace(/^FY\s*/i,"FY "),
        revenue: candidate.revenue,
        profit: candidate.profit,
        assets: candidate.assets,
        liabilities: candidate.liabilities,
        net_worth: candidate.net_worth,
        source_name: "SEBI official filing (automated extraction)",
        source_url: doc.source_url,
        verified_at: null,
        data_status: "unverified",
        financial_scope: candidate.financial_scope || parsed.financialScope || null,
        period_end: year ? String(year)+"-03-31" : null,
        period_type: "annual",
        statement_status: candidate.statement_status || parsed.statementStatus || null,
        document_type: doc.document_type,
        document_page: Array.isArray(candidate.source_page_numbers) ? candidate.source_page_numbers.join(", ") : null,
        currency: "INR",
        unit: "INR crore",
        notes: "Automatically extracted from the linked official filing. Machine candidate; not independently verified. Parser "+String(parsed.parser_version||"unknown")+"."
      };
    }).filter((row:any)=>/^FY 20\d{2}$/.test(row.financial_year));
    if (financialRows.length) {
      const {data:inserted,error:insertError}=await db.from("ipo_financials")
        .upsert(financialRows,{onConflict:"ipo_id,financial_year",ignoreDuplicates:true})
        .select("id");
      if(insertError) return reply({error:"financial_candidate_import_failed",message:insertError.message,document_id:doc.id,candidates_saved:true},500);
      importedFinancialRows=inserted?.length??0;
    }
  }
  return reply({
    action: "parse_complete",
    document_id: doc.id,
    issuer_name: doc.issuer_name,
    ipo_id: doc.ipo_id,
    document_type: doc.document_type,
    source_url: doc.source_url,
    ...parsed,
    financial_rows_imported: importedFinancialRows,
    note: "Complete machine-extracted candidates were added to ipo_financials as unverified records only. Existing rows were preserved; no records were marked verified."
  });
});

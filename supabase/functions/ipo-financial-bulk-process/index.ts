import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { getDocumentProxy } from "npm:unpdf@2.2.3";
const headers = { "Access-Control-Allow-Origin": "https://ipo-radar-two.vercel.app", "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info, x-ipo-cron-token", "Access-Control-Allow-Methods": "POST, OPTIONS", "Content-Type": "application/json" };
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers });
function directPdf(html: string, pageUrl: string): string | null {
  const candidates = [...html.matchAll(/(?:href|src|data)=[\"']([^\"']+)[\"']/gi)].map(m => m[1].replace(/&amp;/g, "&"));
  for (const value of candidates) try {
    const u = new URL(value, pageUrl);
    if (u.protocol !== "https:" || !["www.sebi.gov.in","sebi.gov.in"].includes(u.hostname)) continue;
    const nested = u.searchParams.get("file");
    if (nested) { const f = new URL(nested, u.origin); if (f.protocol === "https:" && ["www.sebi.gov.in","sebi.gov.in"].includes(f.hostname) && f.pathname.toLowerCase().endsWith(".pdf")) return f.toString(); }
    if (u.pathname.toLowerCase().endsWith(".pdf")) return u.toString();
  } catch { /* ignore */ }
  return null;
}
function scorePage(s: string): number {
  const t=s.toLowerCase(); const terms:Array<[RegExp,number]>=[
    [/statement of profit and loss|statement of profit or loss|profit and loss account/,8],
    [/statement of assets and liabilities|balance sheet/,8],[/revenue from operations/,5],
    [/total assets/,4],[/total equity|net worth/,4],[/restated financial information|financial information/,3],
    [/cash flows from operating activities/,2],[/profit.*loss.*period|profit after tax/,2]];
  return terms.reduce((n,[re,w])=>n+(re.test(t)?w:0),0);
}
Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS") return new Response("ok",{headers});
  if(req.method!=="POST") return reply({error:"method_not_allowed"},405);
  const authorization=req.headers.get("Authorization");
  const cronToken=req.headers.get("x-ipo-cron-token");
  const url=Deno.env.get("SUPABASE_URL"), key=Deno.env.get("SUPABASE_ANON_KEY");
  if(!url||!key) return reply({error:"server_configuration_missing"},500);
  let db:any;
  if(cronToken){
    const serviceRoleKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if(!serviceRoleKey) return reply({error:"service_role_configuration_missing"},500);
    const privilegedDb=createClient(url,serviceRoleKey,{auth:{persistSession:false}});
    const {data:validToken,error:tokenError}=await privilegedDb.rpc("validate_ipo_radar_cron_token",{p_token:cronToken});
    if(tokenError||validToken!==true) return reply({error:"unauthorized_cron_request"},401);
    db=createClient(url,serviceRoleKey,{auth:{persistSession:false}});
  }else{
    if(!authorization?.startsWith("Bearer ")) return reply({error:"unauthorized"},401);
    db=createClient(url,key,{global:{headers:{Authorization:authorization}},auth:{persistSession:false}});
    const {data:authData}=await db.auth.getUser();
    if(!authData.user) return reply({error:"unauthorized"},401);
    const {data:admin}=await db.from("admin_users").select("user_id").eq("user_id",authData.user.id).maybeSingle();
    if(!admin) return reply({error:"admin_only"},403);
  }
  let body:any; try{body=await req.json()}catch{return reply({error:"invalid_json"},400)} if(body.action!=="process") return reply({error:"invalid_action"},400);
  const today = new Date().toISOString().slice(0,10);
  const recentCutoff = new Date(Date.now()-30*86400000).toISOString().slice(0,10);
  const {data:eligibleIpos,error:ipoListError}=await db.from("ipos").select("id").or("status.in.(upcoming,open,ongoing),and(status.eq.unknown,open_date.gte."+today+"),and(status.eq.closed,close_date.gte."+recentCutoff+"),and(status.eq.listed,listing_date.gte."+recentCutoff+")").not("is_duplicate","is",true).limit(1000);
  if(ipoListError) return reply({error:"current_ipo_scope_read_failed",message:ipoListError.message},500);
  const eligibleIds=(eligibleIpos||[]).map((x:any)=>x.id);
  if(!eligibleIds.length) return reply({action:"queue_complete",processed:0,done:true,message:"No current or recent IPOs are eligible for document processing."});
  const {data:docs,error:listError}=await db.from("ipo_financial_documents").select("id,issuer_name,source_url,pdf_url,extraction_payload,extraction_status,extraction_error").in("ipo_id",eligibleIds).in("document_status",["matched","extraction_pending","review_required"]).in("extraction_status",["pending","pdf_found","failed"]).order("filing_date",{ascending:false}).limit(30);
  if(listError) return reply({error:"queue_read_failed",message:listError.message},500);
  const doc=(docs||[]).find((item:any)=>item.extraction_status!=="failed" || (/timeout|failed to fetch|network|temporar|connection reset|connection closed|unexpected eof|socket|HTTP (?:429|5\\d\\d)|PDF exceeds the current 15 MB|PDF size outside 100B–15MB/i.test(String(item.extraction_error||"")) && (Number(item.extraction_payload?.bulk_scan?.retry_count)||0)<6));
  if(!doc) return reply({action:"queue_complete",processed:0,done:true,message:"No eligible current IPO documents remain in the processing queue."}); const previous=(doc.extraction_payload?.bulk_scan||{}) as any;
  let pdf:any=null; let pdfUrl=doc.pdf_url as string|null;
  try{
    const allowedHosts=new Set(["www.sebi.gov.in","sebi.gov.in","blspolymers.com","www.blspolymers.com","www.nuvama.com","nuvama.com","liqvd.asia","www.liqvd.asia","www.hgsindia.com","hgsindia.com","sfcenvironment.com","www.sfcenvironment.com"]);
    const filing=new URL(doc.source_url);
    if(filing.protocol!=="https:"||!allowedHosts.has(filing.hostname)) throw new Error("Source host not allowlisted");
    if(pdfUrl){const saved=new URL(pdfUrl);const nested=saved.searchParams.get("file");if(nested)pdfUrl=new URL(nested,saved.origin).toString();}
    else {if(!["www.sebi.gov.in","sebi.gov.in"].includes(filing.hostname))throw new Error("Direct PDF URL required for this issuer source");const page=await fetch(filing.toString(),{headers:{"User-Agent":"Mozilla/5.0 IPO-RADAR filing reader",Accept:"text/html"},signal:AbortSignal.timeout(12000)});if(!page.ok)throw new Error("SEBI filing page HTTP "+page.status);pdfUrl=directPdf(await page.text(),filing.toString());}
    if(!pdfUrl)throw new Error("PDF link not found on filing page");
    const pu=new URL(pdfUrl);if(pu.protocol!=="https:"||!allowedHosts.has(pu.hostname)||!pu.pathname.toLowerCase().endsWith(".pdf"))throw new Error("PDF host or URL not allowlisted");
    let bytes:Uint8Array|null=null;
    let downloadError="unknown download error";
    for(let attempt=1;attempt<=3&&!bytes;attempt++){
      try{
        const response=await fetch(pdfUrl,{headers:{"User-Agent":"Mozilla/5.0 IPO-RADAR filing reader",Accept:"application/pdf,*/*","Cache-Control":"no-cache"},signal:AbortSignal.timeout(15000)});
        if(!response.ok){
          downloadError="PDF HTTP "+response.status;
          if(response.status<500&&response.status!==429)break;
          throw new Error(downloadError);
        }
        bytes=new Uint8Array(await response.arrayBuffer());
      }catch(downloadFailure){
        downloadError=downloadFailure instanceof Error?downloadFailure.message:String(downloadFailure);
        if(attempt<3)await new Promise(resolve=>setTimeout(resolve,700*attempt));
      }
    }
    if(!bytes)throw new Error("PDF download failed after 3 attempts: "+downloadError);
    if(bytes.length<100||bytes.length>30*1024*1024)throw new Error("PDF size outside 100B–30MB limit");
    if(bytes[0]!==0x25||bytes[1]!==0x50||bytes[2]!==0x44||bytes[3]!==0x46)throw new Error("SEBI response was not a PDF");
    pdf=await getDocumentProxy(bytes);
    const pageCount=pdf.numPages;const startPage=Math.max(1,Number(previous.next_page)||1);const chunkSize=Math.min(10,Math.max(5,Number(body.chunk_size)||5));const endPage=Math.min(pageCount,startPage+chunkSize-1);
    const candidates:Array<{page:number;score:number;text:string}>=Array.isArray(previous.candidates)?previous.candidates:[];
    for(let pageNo=startPage;pageNo<=endPage;pageNo++){
      const pageObj=await pdf.getPage(pageNo);const content=await pageObj.getTextContent();
      const text=content.items.map((item:any)=>typeof item.str==="string"?item.str:"").join(" ").replace(/\s+/g," ").trim();
      const score=scorePage(text);if(score>0)candidates.push({page:pageNo,score,text:text.slice(0,12000)});
    }
    const nextPage=endPage+1;const done=nextPage>pageCount;const ranked=[...candidates].sort((a,b)=>b.score-a.score);
    const priorPayload=(doc.extraction_payload||{}) as Record<string,unknown>; const payload=done?{...priorPayload,bulk_scan:{...(priorPayload.bulk_scan as Record<string,unknown>||{}),next_page:null,page_count:pageCount,completed:true,pdf_size_bytes:bytes.length,pdf_url:pdfUrl,retry_count:0,last_error:null},extracted_pages:ranked.slice(0,20).map(x=>({page:x.page,text:x.text})),extraction_method:"bulk-unpdf-resumable-chunks",page_scan_count:pageCount,financial_page_candidates:ranked.slice(0,30).map(x=>({page:x.page,score:x.score})),extracted_at:new Date().toISOString(),figures_imported:false}:{...priorPayload,bulk_scan:{...(priorPayload.bulk_scan as Record<string,unknown>||{}),next_page:nextPage,page_count:pageCount,candidates,pdf_size_bytes:bytes.length,pdf_url:pdfUrl,retry_count:0}};
    const {error:saveError}=await db.from("ipo_financial_documents").update({pdf_url:pdfUrl,pdf_page_count:pageCount,pdf_size_bytes:bytes.length,extraction_status:done?(candidates.length?"text_extracted":"scanned_or_empty"):"pending",extracted_pages:done?ranked.slice(0,20).map(x=>x.page):[],extraction_payload:payload,extraction_error:done&&!candidates.length?"No selectable financial statement text detected; possible scanned PDF.":null}).eq("id",doc.id);
    if(saveError)throw saveError;
    let parserResult:any=null;
    let parserError:string|null=null;
    if(done&&candidates.length){
      try{
        const parserHeaders:Record<string,string>={"Content-Type":"application/json","apikey":key};
        if(cronToken)parserHeaders["x-ipo-cron-token"]=cronToken;
        else if(authorization)parserHeaders["Authorization"]=authorization;
        const parsedResponse=await fetch(url+"/functions/v1/ipo-financial-table-parse",{method:"POST",headers:parserHeaders,body:JSON.stringify({document_id:doc.id}),signal:AbortSignal.timeout(25000)});
        parserResult=await parsedResponse.json();
        if(!parsedResponse.ok||parserResult?.error)parserError=parserResult?.message||parserResult?.error||("Parser HTTP "+parsedResponse.status);
      }catch(parseError){parserError=parseError instanceof Error?parseError.message:String(parseError);}
    }
    return reply({action:"chunk_complete",processed:1,done,document_id:doc.id,issuer_name:doc.issuer_name,status:done?(candidates.length?"text_extracted":"scanned_or_empty"):"scanning",page_count:pageCount,pages_processed:endPage-startPage+1,pages_scanned:endPage,financial_pages_found:candidates.length,next_page:done?null:nextPage,parser:parserResult,parser_error:parserError,message:done?(parserError?"PDF scan complete; automatic parsing needs retry.":candidates.length?"PDF scan and candidate parsing complete; human review still required.":"PDF scan complete; no selectable financial text found."):"Progress saved; next chunk can resume."});
  }catch(e){
    const message=e instanceof Error?e.message:String(e);
    const retryable=/timeout|failed to fetch|network|HTTP (?:429|5\\d\\d)|temporar|connection reset|error reading a body from connection|incomplete chunked encoding|connection closed|unexpected eof|socket/i.test(message);
    const retryCount=Number(previous.retry_count)||0;
    const willRetry=retryable&&retryCount<6;
    const nextRetryCount=willRetry?retryCount+1:retryCount;
    const priorPayload=(doc.extraction_payload||{}) as Record<string,unknown>;
    const retryPayload={...priorPayload,bulk_scan:{...(priorPayload.bulk_scan as Record<string,unknown>||{}),retry_count:nextRetryCount,last_error:message}};
    await db.from("ipo_financial_documents").update({
      extraction_status:willRetry?"pending":"failed",
      extraction_error:message,
      extraction_payload:retryPayload,
      pdf_url:pdfUrl||doc.pdf_url
    }).eq("id",doc.id);
    return reply({error:"document_processing_interrupted",message,document_id:doc.id,issuer_name:doc.issuer_name,retryable,will_retry:willRetry,retry_count:nextRetryCount,next_page:previous.next_page||1},200);
  }finally{try{await pdf?.destroy?.()}catch{/* ignore */}}
});
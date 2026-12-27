import "jsr:@supabase/functions-js/edge-runtime.d.ts";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, x-client-info, apikey, content-type","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(body:unknown,status=200)=>new Response(JSON.stringify(body),{status,headers:{...cors,"Content-Type":"application/json"}});
function norm(v:unknown){return String(v??"").toLowerCase().replace(/&/g," and ").replace(/\b(limited|ltd)\b/g,"").replace(/[^a-z0-9]/g,"");}
function clean(v:unknown){return typeof v==="string"?v.trim():"";}
function validDate(v:unknown){const s=clean(v);return /^\d{4}-\d{2}-\d{2}$/.test(s)?s:null;}
function num(v:unknown){return typeof v==="number"&&Number.isFinite(v)?v:null;}
function stage(v:unknown){const s=clean(v).toLowerCase();return ["coming_soon","upcoming","open","closed","listed"].includes(s)?(s==="coming_soon"?"upcoming":s):null;}
Deno.serve(async(req:Request)=>{
 if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 const url=Deno.env.get("SUPABASE_URL"),serviceKey=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 const token=(req.headers.get("Authorization")??"").replace(/^Bearer\s+/i,"");
 if(!url||!serviceKey||!token)return json({error:"missing_configuration_or_session"},401);
 const headers={apikey:serviceKey,Authorization:"Bearer "+serviceKey,"Content-Type":"application/json"};
 const userRes=await fetch(url+"/auth/v1/user",{headers:{apikey:serviceKey,Authorization:"Bearer "+token}});
 if(!userRes.ok)return json({error:"invalid_session"},401);
 const user=await userRes.json();
 const adminRes=await fetch(url+"/rest/v1/admin_users?user_id=eq."+encodeURIComponent(user.id)+"&select=user_id&limit=1",{headers});
 if(!adminRes.ok||!(await adminRes.json()).length)return json({error:"admin_only"},403);
 let body:{action?:string;offset?:number;batch_size?:number}={};try{body=await req.json();}catch{return json({error:"invalid_json"},400);}
 const action=body.action==="import"?"import":body.action==="preview"?"preview":"";if(!action)return json({error:"invalid_action"},400);
 const sourceRes=await fetch("https://theipolist.in/data/ipos.json",{headers:{"User-Agent":"IPO-RADAR/1.0 (data attribution: The IPO List)"}});
 if(!sourceRes.ok)return json({error:"source_unavailable",status:sourceRes.status},502);
 const raw=await sourceRes.json(),sourceRows=Array.isArray(raw)?raw:Array.isArray(raw?.ipos)?raw.ipos:Array.isArray(raw?.data)?raw.data:[];
 if(!sourceRows.length)return json({error:"unexpected_source_format"},502);
 const dbRows:any[]=[];
 for(let start=0;start<5000;start+=1000){
  const res=await fetch(url+"/rest/v1/ipos?select=id,company_name,slug,symbol,ipo_type,status,open_date,close_date,allotment_date,listing_date,price_band,lot_size,listing_gain_percent,source_name,source_url,data_status&market=eq.India&limit=1000",{headers:{...headers,"Range-Unit":"items","Range":start+"-"+(start+999)}});
  if(!res.ok)return json({error:"database_read_failed",detail:await res.text()},502);
  const rows=await res.json();dbRows.push(...rows);if(rows.length<1000)break;
 }
 const bySymbol=new Map<string,any[]>(),bySlug=new Map<string,any[]>(),byName=new Map<string,any[]>();
 for(const row of dbRows){
  if(row.symbol){const k=String(row.symbol).toLowerCase();bySymbol.set(k,[...(bySymbol.get(k)??[]),row]);}
  if(row.slug){const k=norm(row.slug);bySlug.set(k,[...(bySlug.get(k)??[]),row]);}
  if(row.company_name){const k=norm(row.company_name);byName.set(k,[...(byName.get(k)??[]),row]);}
 }
 const matched:Array<{source:any;target:any}>=[],ambiguous:Array<{name:string;matches:number}>=[],unmatched:string[]=[];
 for(const s of sourceRows){
  const symbol=clean(s.symbol).toLowerCase(),slug=norm(s.slug),name=norm(s.name??s.company_name);
  let candidates:any[]=[];
  const symbolRows=symbol?(bySymbol.get(symbol)??[]):[];
  if(symbolRows.length)candidates=symbolRows.filter((row)=>norm(row.company_name)===name);
  if(!candidates.length){
   const slugRows=slug?(bySlug.get(slug)??[]):[];
   if(slugRows.length)candidates=slugRows.filter((row)=>norm(row.company_name)===name);
   if(!candidates.length)candidates=slugRows;
  }
  if(!candidates.length)candidates=name?(byName.get(name)??[]):[];
  if(candidates.length===1)matched.push({source:s,target:candidates[0]});
  else if(candidates.length>1)ambiguous.push({name:clean(s.name??s.company_name),matches:candidates.length});
  else unmatched.push(clean(s.name??s.company_name));
 }
 const offset=Math.max(0,Number(body.offset)||0),batchSize=Math.min(100,Math.max(1,Number(body.batch_size)||50));
 if(action==="preview"){
  const fillable=matched.filter(({source:s,target:t})=>(!t.lot_size&&num(s.lot_size_shares)!==null)||(!t.symbol&&clean(s.symbol))||(!t.open_date&&validDate(s.open_date))||(!t.close_date&&validDate(s.close_date))||(!t.allotment_date&&validDate(s.allotment_date))||(!t.listing_date&&validDate(s.listing_date))||(!t.price_band&&(num(s.price_band_min_inr)!==null||num(s.price_band_max_inr)!==null))||(t.listing_gain_percent==null&&num(s.listing_gain_percent)!==null)||(!t.ipo_type&&["mainboard","sme"].includes(clean(s.board).toLowerCase()))||(!t.status&&stage(s.status))||(!t.source_name||!t.source_url));
  return json({source_records:sourceRows.length,database_records:dbRows.length,exact_matches:matched.length,records_with_fillable_fields:fillable.length,ambiguous_matches:ambiguous.length,unmatched_records:unmatched.length,sample_matches:fillable.slice(0,12).map(({source:s,target:t})=>({source_name:s.name,database_name:t.company_name,missing_lot_size:!t.lot_size&&!!s.lot_size_shares})),ambiguous_sample:ambiguous.slice(0,10),warning:"Preview only. Import fills NULL fields only; it never overwrites existing values or marks records verified."});
 }
 const batch=matched.slice(offset,offset+batchSize);let updated=0,skipped=0;const errors:string[]=[];
 for(const {source:s,target:t} of batch){
  const patch:Record<string,unknown>={},put=(field:string,value:unknown)=>{if(t[field]==null&&value!=null&&value!=="")patch[field]=value;};
  put("symbol",clean(s.symbol)||null);put("lot_size",num(s.lot_size_shares));put("open_date",validDate(s.open_date));put("close_date",validDate(s.close_date));put("allotment_date",validDate(s.allotment_date));put("listing_date",validDate(s.listing_date));put("listing_gain_percent",num(s.listing_gain_percent));put("status",stage(s.status));
  const low=num(s.price_band_min_inr),high=num(s.price_band_max_inr);
  if(!t.price_band&&(low!==null||high!==null))patch.price_band=low!==null&&high!==null?(low===high?String(low):String(low)+"-"+String(high)):String(low??high);
  const board=clean(s.board).toLowerCase();put("ipo_type",board==="mainboard"?"mainboard":board==="sme"?"sme":null);
  put("source_name","The IPO List (theipolist.in)");put("source_url",clean(s.url)||"https://theipolist.in/ipo-data");put("data_status","unverified");
  if(!Object.keys(patch).length){skipped++;continue;}
  const updateRes=await fetch(url+"/rest/v1/ipos?id=eq."+t.id,{method:"PATCH",headers:{...headers,Prefer:"return=minimal"},body:JSON.stringify(patch)});
  if(updateRes.ok)updated++;else errors.push(clean(s.name)+": "+updateRes.status);
 }
 return json({processed:batch.length,updated,skipped,errors:errors.slice(0,10),next_offset:offset+batch.length,total_matches:matched.length,done:offset+batch.length>=matched.length,note:"Only NULL fields were filled. No values were marked verified."});
});
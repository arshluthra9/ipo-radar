import { createClient } from '@supabase/supabase-js';
import SubscriptionClientPage from './client';
export const revalidate = 300;
type SubscriptionRow = {
 id:string; ipo_id:string|null; category:string; subscription_times:number|null; recorded_at:string|null;
 source_as_of:string|null; source_name:string|null; source_url:string|null; data_status:string|null;
 basis:string|null; is_final:boolean|null; company_name?:string; slug?:string|null; symbol?:string|null;
};
export default async function SubscriptionPage() {
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL; const key=process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if(!url||!key) return <SubscriptionClientPage initialRecords={[]} initialDuplicateCopies={0} initialError="Subscription records are temporarily unavailable."/>;
 const supabase=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const allRows:Omit<SubscriptionRow,'company_name'|'slug'|'symbol'>[]=[];
 for(let from=0;;from+=1000){
  const {data,error}=await supabase.from('ipo_subscriptions')
   .select('id, ipo_id, category, subscription_times, recorded_at, source_as_of, source_name, source_url, data_status, basis, is_final')
   .order('source_as_of',{ascending:false,nullsFirst:false}).range(from,from+999);
  if(error) return <SubscriptionClientPage initialRecords={[]} initialDuplicateCopies={0} initialError="Subscription records could not be loaded. Please refresh."/>;
  allRows.push(...(data||[])); if(!data||data.length<1000)break;
 }
 const ids=Array.from(new Set(allRows.map(row=>row.ipo_id).filter((id):id is string=>!!id)));
 const companies:{id:string;company_name:string;slug:string|null;symbol:string|null}[]=[];
 for(let start=0;start<ids.length;start+=400){
  const {data,error}=await supabase.from('ipos').select('id, company_name, slug, symbol')
   .in('id',ids.slice(start,start+400)).eq('is_duplicate',false);
  if(error) return <SubscriptionClientPage initialRecords={[]} initialDuplicateCopies={0} initialError="Subscription data loaded, but IPO names could not be matched."/>;
  companies.push(...(data||[]));
 }
 const uniqueRows=new Map<string,typeof allRows[number]>();
 for(const row of allRows){
  const key=[row.ipo_id||'',row.category,row.source_as_of||row.recorded_at||'',row.subscription_times??'null',row.basis||'',row.is_final===null?'unknown':String(row.is_final)].join('|');
  const existing=uniqueRows.get(key);
  const preferredSource=(row.source_name||'').includes('NSE/BSE subscription mirror');
  if(!existing||preferredSource)uniqueRows.set(key,row);
 }
 const deduplicatedRows=Array.from(uniqueRows.values());
 const byId=new Map(companies.map(ipo=>[ipo.id,ipo]));
 const initialRecords=deduplicatedRows.map(row=>({...row,...(row.ipo_id&&byId.has(row.ipo_id)?byId.get(row.ipo_id):{})})) as SubscriptionRow[];
 return <SubscriptionClientPage initialRecords={initialRecords} initialDuplicateCopies={allRows.length-deduplicatedRows.length}/>;
}

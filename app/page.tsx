import HomeClient from './home-client';
import { getCachedHomeIPOs } from '@/lib/public-ipo-cache';
export const revalidate = 300;
function indiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
export default async function HomePage() {
  try { const ipos = await getCachedHomeIPOs(indiaToday()); return <HomeClient initialIpos={ipos} initialTotal={ipos.length} />; }
  catch { return <HomeClient initialIpos={[]} initialTotal={0} initialError="IPO records are temporarily unavailable." />; }
}

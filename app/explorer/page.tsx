import ExplorerClientPage from './client';
import { getCachedExplorerIPOs } from '@/lib/public-ipo-cache';
export const revalidate = 300;
function indiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
export default async function ExplorerPage() {
  try { const rows = await getCachedExplorerIPOs(indiaToday()); return <ExplorerClientPage initialIpos={rows.slice(0,25)} initialHasMore={rows.length>25} />; }
  catch { return <ExplorerClientPage initialIpos={[]} initialHasMore={false} initialError="IPO records could not be loaded right now. Please try again shortly." />; }
}

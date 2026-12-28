import CalendarClientPage from './client';
import { getCachedCalendarIPOs } from '@/lib/public-ipo-cache';
export const revalidate = 300;
function indiaToday() {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
export default async function CalendarPage() {
  try { const rows = await getCachedCalendarIPOs(indiaToday()); return <CalendarClientPage initialIpos={rows.slice(0,25)} initialHasMore={rows.length>25} />; }
  catch { return <CalendarClientPage initialIpos={[]} initialHasMore={false} initialError="Could not load IPO calendar. Please try again." />; }
}

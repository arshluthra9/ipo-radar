import type { Metadata } from 'next';
import { createClient } from '@supabase/supabase-js';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

type IPOSeoRecord = {
  id: string;
  company_name: string;
  slug: string | null;
  description: string | null;
  price_band: string | null;
  status: string | null;
  source_stage: string | null;
  open_date: string | null;
  close_date: string | null;
  listing_date: string | null;
  updated_at: string | null;
  duplicate_of: string | null;
};

async function getIPO(slug: string): Promise<IPOSeoRecord | null> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  const supabase = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase
    .from('ipos')
    .select('id, company_name, slug, description, price_band, status, source_stage, open_date, close_date, listing_date, updated_at, duplicate_of')
    .eq('slug', slug)
    .eq('market', 'India')
    .maybeSingle();

  if (error || !data) return null;
  let ipo = data as IPOSeoRecord;

  if (ipo.duplicate_of) {
    const { data: canonical, error: canonicalError } = await supabase
      .from('ipos')
      .select('id, company_name, slug, description, price_band, status, source_stage, open_date, close_date, listing_date, updated_at, duplicate_of')
      .eq('id', ipo.duplicate_of)
      .eq('market', 'India')
      .maybeSingle();
    if (!canonicalError && canonical) ipo = canonical as IPOSeoRecord;
  }

  return ipo;
}

function cleanDescription(value: string | null, fallback: string): string {
  const cleaned = (value || '').replace(/\s+/g, ' ').trim();
  const source = cleaned || fallback;
  if (source.length <= 155) return source;
  const shortened = source.slice(0, 152);
  const boundary = shortened.lastIndexOf(' ');
  return `${shortened.slice(0, boundary > 100 ? boundary : 152).trimEnd()}…`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const ipo = await getIPO(slug);

  if (!ipo) {
    return {
      title: 'IPO details',
      description: 'Explore Indian IPO issue details, dates and available research information on IPO RADAR.',
      robots: { index: false, follow: true },
    };
  }

  const title = `${ipo.company_name} IPO: Dates, Price Band & Details`;
  const description = cleanDescription(
    ipo.description,
    `Track ${ipo.company_name} IPO on IPO RADAR. ${ipo.price_band ? `Price band ${ipo.price_band}. ` : ''}Review issue dates, status and available source details.`,
  );
  const canonicalSlug = ipo.slug || slug;
  const canonicalUrl = `${siteUrl}/ipo/${encodeURIComponent(canonicalSlug)}`;
  const recentCutoff = new Date();
  recentCutoff.setUTCDate(recentCutoff.getUTCDate() - 365);
  const recentUpdateCutoff = new Date();
  recentUpdateCutoff.setUTCDate(recentUpdateCutoff.getUTCDate() - 90);
  const isRecentIssue = !!ipo.open_date && ipo.open_date >= recentCutoff.toISOString().slice(0, 10);
  const isUpcomingStage = ['upcoming', 'open', 'ongoing'].includes(ipo.status || '');
  const isRecentFiling = ipo.status === 'unknown'
    && !!ipo.updated_at
    && new Date(ipo.updated_at) >= recentUpdateCutoff
    && ['drhp_filed', 'announced', 'sebi_observations', 'rhp_filed'].includes(String(ipo.source_stage || ''));
  const shouldIndex = isRecentIssue || isUpcomingStage || isRecentFiling;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      type: 'article',
      url: canonicalUrl,
      title,
      description,
      siteName: 'IPO RADAR',
      locale: 'en_IN',
    },
    twitter: { card: 'summary', title, description },
    robots: { index: shouldIndex, follow: true },
  };
}

export default async function IPOLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ slug: string }> }>) {
  const { slug } = await params;
  const ipo = await getIPO(slug);
  const structuredData = ipo
    ? {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: `${ipo.company_name} IPO: Dates, Price Band & Details`,
        description: cleanDescription(ipo.description, `Follow ${ipo.company_name} IPO on IPO RADAR and review available issue information and dates.`),
        url: `${siteUrl}/ipo/${encodeURIComponent(ipo.slug || slug)}`,
        dateModified: ipo.updated_at || undefined,
        isPartOf: { '@type': 'WebSite', name: 'IPO RADAR', url: siteUrl },
      }
    : null;

  return (
    <>
      {structuredData ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\\\u003c') }}
        />
      ) : null}
      {children}
    </>
  );
}

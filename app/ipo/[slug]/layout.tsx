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
    .select('id, company_name, slug, description, price_band, status, open_date, close_date, listing_date, updated_at, duplicate_of')
    .eq('slug', slug)
    .eq('market', 'India')
    .maybeSingle();

  if (error || !data) return null;
  let ipo = data as IPOSeoRecord;

  if (ipo.duplicate_of) {
    const { data: canonical, error: canonicalError } = await supabase
      .from('ipos')
      .select('id, company_name, slug, description, price_band, status, open_date, close_date, listing_date, updated_at, duplicate_of')
      .eq('id', ipo.duplicate_of)
      .eq('market', 'India')
      .maybeSingle();
    if (!canonicalError && canonical) ipo = canonical as IPOSeoRecord;
  }

  return ipo;
}

function cleanDescription(value: string | null, fallback: string): string {
  const cleaned = (value || '').replace(/\\s+/g, ' ').trim();
  return (cleaned || fallback).slice(0, 155);
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const ipo = await getIPO(params.slug);

  if (!ipo) {
    return {
      title: 'IPO details',
      description: 'Explore Indian IPO issue details, dates and available research information on IPO RADAR.',
      robots: { index: false, follow: true },
    };
  }

  const title = `${ipo.company_name} IPO: Dates, Price Band & Details`;
  const details = [
    ipo.price_band ? `Price band: ${ipo.price_band}.` : '',
    ipo.status ? `Status: ${ipo.status}.` : '',
    ipo.open_date ? `Opens: ${ipo.open_date}.` : '',
    ipo.close_date ? `Closes: ${ipo.close_date}.` : '',
    ipo.listing_date ? `Listing date: ${ipo.listing_date}.` : '',
  ].filter(Boolean).join(' ');
  const description = cleanDescription(
    ipo.description,
    `Follow ${ipo.company_name} IPO on IPO RADAR. ${details} Review issue information, important dates and available source data.`,
  );
  const canonicalSlug = ipo.slug || params.slug;
  const canonicalUrl = `${siteUrl}/ipo/${encodeURIComponent(canonicalSlug)}`;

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
    robots: { index: true, follow: true },
  };
}

export default async function IPOLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: { slug: string } }>) {
  const ipo = await getIPO(params.slug);
  const structuredData = ipo
    ? {
        '@context': 'https://schema.org',
        '@type': 'WebPage',
        name: `${ipo.company_name} IPO: Dates, Price Band & Details`,
        description: cleanDescription(ipo.description, `Follow ${ipo.company_name} IPO on IPO RADAR and review available issue information and dates.`),
        url: `${siteUrl}/ipo/${encodeURIComponent(ipo.slug || params.slug)}`,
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

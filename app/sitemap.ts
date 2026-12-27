import type { MetadataRoute } from 'next';
import { createClient } from '@supabase/supabase-js';

export const revalidate = 1800;

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

type SitemapIPO = {
  slug: string;
  updated_at: string | null;
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    console.error('Sitemap could not load: Supabase public environment variables are missing.');
    return [{ url: siteUrl, changeFrequency: 'daily', priority: 1 }];
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const records: SitemapIPO[] = [];
  const oneYearAgo = new Date();
  oneYearAgo.setUTCDate(oneYearAgo.getUTCDate() - 365);
  const cutoffDate = oneYearAgo.toISOString().slice(0, 10);
  const recentlyUpdated = new Date();
  recentlyUpdated.setUTCDate(recentlyUpdated.getUTCDate() - 90);
  const updatedCutoffDate = recentlyUpdated.toISOString().slice(0, 10);
  const pageSize = 1000;

  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await supabase
      .from('ipos')
      .select('slug, updated_at')
      .eq('market', 'India')
      .eq('is_duplicate', false)
      .not('slug', 'is', null)
      .or(`open_date.gte.${cutoffDate},status.in.(upcoming,open,ongoing),and(status.eq.unknown,updated_at.gte.${updatedCutoffDate},source_stage.in.(drhp_filed,announced,sebi_observations,rhp_filed))`)
      .order('updated_at', { ascending: false, nullsFirst: false })
      .range(offset, offset + pageSize - 1);

    if (error) {
      console.error('Sitemap IPO query failed:', error.message);
      break;
    }

    const page = (data || []) as SitemapIPO[];
    records.push(...page);
    if (page.length < pageSize) break;
  }

  const ipoEntries: MetadataRoute.Sitemap = records
    .filter((ipo) => typeof ipo.slug === 'string' && ipo.slug.trim().length > 0)
    .map((ipo) => ({
      url: `${siteUrl}/ipo/${encodeURIComponent(ipo.slug)}`,
      lastModified: ipo.updated_at ? new Date(ipo.updated_at) : undefined,
      changeFrequency: 'weekly',
      priority: 0.7,
    }));

  const staticRoutes = [
    '/about',
    '/allotment',
    '/analyzer',
    '/calendar',
    '/compare',
    '/contact',
    '/data-sources',
    '/disclaimer',
    '/explorer',
    '/gmp',
    '/how-it-works',
    '/learn',
    '/news',
    '/privacy',
    '/subscription',
    '/terms',
  ];

  return [
    {
      url: siteUrl,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
    },
    ...staticRoutes.map((route) => ({
      url: `${siteUrl}${route}`,
      changeFrequency: 'monthly' as const,
      priority: 0.5,
    })),
    ...ipoEntries,
  ];
}

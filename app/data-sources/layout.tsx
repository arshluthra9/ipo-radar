import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "IPO RADAR Data Sources",
  description: "Understand where IPO RADAR's Indian IPO, subscription and unofficial GMP observations come from, including source timestamps and data limitations.",
  openGraph: {
    type: 'website',
    siteName: 'IPO RADAR',
    title: "IPO RADAR Data Sources | IPO RADAR",
    description: "Understand where IPO RADAR's Indian IPO, subscription and unofficial GMP observations come from, including source timestamps and data limitations.",
    url: `${siteUrl}/data-sources`,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary',
    title: "IPO RADAR Data Sources | IPO RADAR",
    description: "Understand where IPO RADAR's Indian IPO, subscription and unofficial GMP observations come from, including source timestamps and data limitations.",
  },
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "IPO RADAR Data Sources | IPO RADAR", description: "Understand where IPO RADAR's Indian IPO, subscription and unofficial GMP observations come from, including source timestamps and data limitations.", url: `${siteUrl}/data-sources`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "IPO RADAR Data Sources | IPO RADAR", description: "Understand where IPO RADAR's Indian IPO, subscription and unofficial GMP observations come from, including source timestamps and data limitations." },
  alternates: { canonical: `${siteUrl}/data-sources` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

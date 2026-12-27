import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "How IPO RADAR Works",
  description: "Learn how IPO RADAR collects, labels and presents Indian IPO information, subscription activity and unofficial GMP observations.",
  openGraph: {
    type: 'website',
    siteName: 'IPO RADAR',
    title: "How IPO RADAR Works | IPO RADAR",
    description: "Learn how IPO RADAR collects, labels and presents Indian IPO information, subscription activity and unofficial GMP observations.",
    url: `${siteUrl}/how-it-works`,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary',
    title: "How IPO RADAR Works | IPO RADAR",
    description: "Learn how IPO RADAR collects, labels and presents Indian IPO information, subscription activity and unofficial GMP observations.",
  },
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "How IPO RADAR Works | IPO RADAR", description: "Learn how IPO RADAR collects, labels and presents Indian IPO information, subscription activity and unofficial GMP observations.", url: `${siteUrl}/how-it-works`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "How IPO RADAR Works | IPO RADAR", description: "Learn how IPO RADAR collects, labels and presents Indian IPO information, subscription activity and unofficial GMP observations." },
  alternates: { canonical: `${siteUrl}/how-it-works` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

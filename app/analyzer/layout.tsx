import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "IPO Listing Scenario Analyzer",
  description: "Explore illustrative IPO listing scenarios using issue price and unofficial grey market premium estimates. GMP is speculative, not a prediction.",
  openGraph: {
    type: 'website',
    siteName: 'IPO RADAR',
    title: "IPO Listing Scenario Analyzer | IPO RADAR",
    description: "Explore illustrative IPO listing scenarios using issue price and unofficial grey market premium estimates. GMP is speculative, not a prediction.",
    url: `${siteUrl}/analyzer`,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary',
    title: "IPO Listing Scenario Analyzer | IPO RADAR",
    description: "Explore illustrative IPO listing scenarios using issue price and unofficial grey market premium estimates. GMP is speculative, not a prediction.",
  },
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "IPO Listing Scenario Analyzer | IPO RADAR", description: "Explore illustrative IPO listing scenarios using issue price and unofficial grey market premium estimates. GMP is speculative, not a prediction.", url: `${siteUrl}/analyzer`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "IPO Listing Scenario Analyzer | IPO RADAR", description: "Explore illustrative IPO listing scenarios using issue price and unofficial grey market premium estimates. GMP is speculative, not a prediction." },
  alternates: { canonical: `${siteUrl}/analyzer` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

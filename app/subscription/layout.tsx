import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "IPO Subscription Tracker",
  description: "Review available Indian IPO subscription snapshots by investor category, with recorded timestamps and source-status labels.",
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "IPO Subscription Tracker | IPO RADAR", description: "Review available Indian IPO subscription snapshots by investor category, with recorded timestamps and source-status labels.", url: `${siteUrl}/subscription`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "IPO Subscription Tracker | IPO RADAR", description: "Review available Indian IPO subscription snapshots by investor category, with recorded timestamps and source-status labels." },
  alternates: { canonical: `${siteUrl}/subscription` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

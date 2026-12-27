import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "About IPO RADAR",
  description: "Learn about IPO RADAR, an India-focused platform for tracking IPO activity, understanding market signals and reviewing company issue information.",
  openGraph: {
    type: 'website',
    siteName: 'IPO RADAR',
    title: "About | IPO RADAR",
    description: "Learn about IPO RADAR, an India-focused platform for tracking IPO activity, understanding market signals and reviewing company issue information.",
    url: `${siteUrl}/about`,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary',
    title: "About | IPO RADAR",
    description: "Learn about IPO RADAR, an India-focused platform for tracking IPO activity, understanding market signals and reviewing company issue information.",
  },
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "About | IPO RADAR", description: "Learn about IPO RADAR, an India-focused platform for tracking IPO activity, understanding market signals and reviewing company issue information.", url: `${siteUrl}/about`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "About | IPO RADAR", description: "Learn about IPO RADAR, an India-focused platform for tracking IPO activity, understanding market signals and reviewing company issue information." },
  alternates: { canonical: `${siteUrl}/about` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

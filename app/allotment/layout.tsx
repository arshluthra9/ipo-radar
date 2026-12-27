import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "IPO Allotment Status",
  description: "Understand IPO allotment updates, important dates and where to verify allotment information with official registrars and exchanges.",
  openGraph: {
    type: 'website',
    siteName: 'IPO RADAR',
    title: "IPO Allotment Status | IPO RADAR",
    description: "Understand IPO allotment updates, important dates and where to verify allotment information with official registrars and exchanges.",
    url: `${siteUrl}/allotment`,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary',
    title: "IPO Allotment Status | IPO RADAR",
    description: "Understand IPO allotment updates, important dates and where to verify allotment information with official registrars and exchanges.",
  },
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "IPO Allotment Status | IPO RADAR", description: "Understand IPO allotment updates, important dates and where to verify allotment information with official registrars and exchanges.", url: `${siteUrl}/allotment`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "IPO Allotment Status | IPO RADAR", description: "Understand IPO allotment updates, important dates and where to verify allotment information with official registrars and exchanges." },
  alternates: { canonical: `${siteUrl}/allotment` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

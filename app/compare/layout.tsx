import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "Compare Indian IPOs",
  description: "Compare Indian IPO issue details, price bands, issue sizes, dates and available company information side by side.",
  openGraph: {
    type: 'website',
    siteName: 'IPO RADAR',
    title: "Compare Indian IPOs | IPO RADAR",
    description: "Compare Indian IPO issue details, price bands, issue sizes, dates and available company information side by side.",
    url: `${siteUrl}/compare`,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary',
    title: "Compare Indian IPOs | IPO RADAR",
    description: "Compare Indian IPO issue details, price bands, issue sizes, dates and available company information side by side.",
  },
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "Compare Indian IPOs | IPO RADAR", description: "Compare Indian IPO issue details, price bands, issue sizes, dates and available company information side by side.", url: `${siteUrl}/compare`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "Compare Indian IPOs | IPO RADAR", description: "Compare Indian IPO issue details, price bands, issue sizes, dates and available company information side by side." },
  alternates: { canonical: `${siteUrl}/compare` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

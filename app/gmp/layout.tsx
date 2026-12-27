import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "IPO GMP Tracker",
  description: "Track unofficial grey market premium observations for Indian IPOs, compare source quotes and review timestamps. GMP is not an exchange price.",
  openGraph: {
    type: 'website',
    siteName: 'IPO RADAR',
    title: "IPO GMP Tracker | IPO RADAR",
    description: "Track unofficial grey market premium observations for Indian IPOs, compare source quotes and review timestamps. GMP is not an exchange price.",
    url: `${siteUrl}/gmp`,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary',
    title: "IPO GMP Tracker | IPO RADAR",
    description: "Track unofficial grey market premium observations for Indian IPOs, compare source quotes and review timestamps. GMP is not an exchange price.",
  },
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "IPO GMP Tracker | IPO RADAR", description: "Track unofficial grey market premium observations for Indian IPOs, compare source quotes and review timestamps. GMP is not an exchange price.", url: `${siteUrl}/gmp`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "IPO GMP Tracker | IPO RADAR", description: "Track unofficial grey market premium observations for Indian IPOs, compare source quotes and review timestamps. GMP is not an exchange price." },
  alternates: { canonical: `${siteUrl}/gmp` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

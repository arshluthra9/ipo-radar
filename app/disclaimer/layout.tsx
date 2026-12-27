import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "Financial Information Disclaimer",
  description: "Read IPO RADAR's information, accuracy, risk and investment-advice disclaimers before using market data or research tools.",
  openGraph: {
    type: 'website',
    siteName: 'IPO RADAR',
    title: "Financial Information Disclaimer | IPO RADAR",
    description: "Read IPO RADAR's information, accuracy, risk and investment-advice disclaimers before using market data or research tools.",
    url: `${siteUrl}/disclaimer`,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary',
    title: "Financial Information Disclaimer | IPO RADAR",
    description: "Read IPO RADAR's information, accuracy, risk and investment-advice disclaimers before using market data or research tools.",
  },
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "Financial Information Disclaimer | IPO RADAR", description: "Read IPO RADAR's information, accuracy, risk and investment-advice disclaimers before using market data or research tools.", url: `${siteUrl}/disclaimer`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "Financial Information Disclaimer | IPO RADAR", description: "Read IPO RADAR's information, accuracy, risk and investment-advice disclaimers before using market data or research tools." },
  alternates: { canonical: `${siteUrl}/disclaimer` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

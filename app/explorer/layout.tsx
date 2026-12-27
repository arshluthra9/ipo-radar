import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "Explore Indian IPOs",
  description: "Discover Indian IPOs and review available company details, issue dates, price bands, issue sizes and research information.",
  openGraph: {
    type: 'website',
    siteName: 'IPO RADAR',
    title: "Explore Indian IPOs | IPO RADAR",
    description: "Discover Indian IPOs and review available company details, issue dates, price bands, issue sizes and research information.",
    url: `${siteUrl}/explorer`,
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary',
    title: "Explore Indian IPOs | IPO RADAR",
    description: "Discover Indian IPOs and review available company details, issue dates, price bands, issue sizes and research information.",
  },
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "Explore Indian IPOs | IPO RADAR", description: "Discover Indian IPOs and review available company details, issue dates, price bands, issue sizes and research information.", url: `${siteUrl}/explorer`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "Explore Indian IPOs | IPO RADAR", description: "Discover Indian IPOs and review available company details, issue dates, price bands, issue sizes and research information." },
  alternates: { canonical: `${siteUrl}/explorer` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

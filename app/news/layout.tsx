import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "Indian IPO News and Updates",
  description: "Follow IPO-related market updates and available coverage for India's primary market, with links to source information where provided.",
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "Indian IPO News and Updates | IPO RADAR", description: "Follow IPO-related market updates and available coverage for India's primary market, with links to source information where provided.", url: `${siteUrl}/news`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "Indian IPO News and Updates | IPO RADAR", description: "Follow IPO-related market updates and available coverage for India's primary market, with links to source information where provided." },
  alternates: { canonical: `${siteUrl}/news` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

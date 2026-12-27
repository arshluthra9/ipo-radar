import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Read how IPO RADAR handles account information, personal watchlists and data used to provide its Indian IPO research tools.",
  openGraph: { type: 'website', siteName: 'IPO RADAR', title: "Privacy Policy | IPO RADAR", description: "Read how IPO RADAR handles account information, personal watchlists and data used to provide its Indian IPO research tools.", url: `${siteUrl}/privacy`, locale: 'en_IN' },
  twitter: { card: 'summary', title: "Privacy Policy | IPO RADAR", description: "Read how IPO RADAR handles account information, personal watchlists and data used to provide its Indian IPO research tools." },
  alternates: { canonical: `${siteUrl}/privacy` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

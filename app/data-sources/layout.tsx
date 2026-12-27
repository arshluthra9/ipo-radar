import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "IPO RADAR Data Sources",
  description: "Understand where IPO RADAR's Indian IPO, subscription and unofficial GMP observations come from, including source timestamps and data limitations.",
  alternates: { canonical: `${siteUrl}/data-sources` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

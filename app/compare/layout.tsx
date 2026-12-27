import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "Compare Indian IPOs",
  description: "Compare Indian IPO issue details, price bands, issue sizes, dates and available company information side by side.",
  alternates: { canonical: `${siteUrl}/compare` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "IPO Learning Centre",
  description: "Learn IPO basics, application processes, subscription categories, allotment, listing and the risks of interpreting grey market premium.",
  alternates: { canonical: `${siteUrl}/learn` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

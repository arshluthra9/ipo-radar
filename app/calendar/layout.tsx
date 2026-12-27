import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

export const metadata: Metadata = {
  title: "Indian IPO Calendar",
  description: "Track upcoming, open and recently listed Indian IPOs, including available issue dates, price bands and listing schedules.",
  alternates: { canonical: `${siteUrl}/calendar` },
};

export default function PageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

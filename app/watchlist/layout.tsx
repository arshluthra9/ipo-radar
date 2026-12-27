import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Watchlist",
  robots: { index: false, follow: false, noarchive: true },
};

export default function PrivatePageLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}

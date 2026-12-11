
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import './globals.css';

export const metadata: Metadata = {
  title: 'IPO RADAR | IPO Research & Market Intelligence',
  description:
    'Explore IPOs, track market activity, research companies and understand investment risks across Indian and global markets.',
  applicationName: 'IPO RADAR',
  keywords: ['IPO', 'IPO Calendar', 'IPO GMP', 'IPO Research', 'Stock Market'],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}


import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import '@fontsource-variable/inter';
import './globals.css';
import './landing.css';

export const metadata: Metadata = {
  title: 'IPO RADAR | IPO Research & Market Intelligence',
  description:
    'Explore Indian IPOs, track primary-market activity, research companies and understand investment risks with clearly labelled source data.',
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

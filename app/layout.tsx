
import type { Metadata } from 'next';
import Navbar from '@/components/Navbar';
import InteractionSounds from '@/components/InteractionSounds';
import Footer from '@/components/Footer';
import '@fontsource-variable/inter';
import './globals.css';
import './landing.css';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ipo-radar-two.vercel.app';

// Per-request CSP nonces require request-time rendering; static HTML cannot safely reuse a nonce.
export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'IPO RADAR | Indian IPO Research & Market Intelligence',
    template: '%s | IPO RADAR',
  },
  description:
    'Explore Indian IPOs, track primary-market activity, research companies and understand investment risks with clearly labelled source data.',
  applicationName: 'IPO RADAR',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    siteName: 'IPO RADAR',
    title: 'IPO RADAR | Indian IPO Research & Market Intelligence',
    description: 'Track Indian IPOs, compare unofficial GMP observations, follow subscription activity and research public issue details.',
    locale: 'en_IN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'IPO RADAR | Indian IPO Research & Market Intelligence',
    description: 'Track Indian IPOs, compare unofficial GMP observations and research public issue details.',
  },
  robots: { index: true, follow: true },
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
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify([
              { '@context': 'https://schema.org', '@type': 'Organization', name: 'IPO RADAR', url: siteUrl, description: 'Indian IPO research and market information platform.' },
              { '@context': 'https://schema.org', '@type': 'WebSite', name: 'IPO RADAR', url: siteUrl, inLanguage: 'en-IN' },
            ]).replace(/</g, '\\u003c'),
          }}
        />
        <InteractionSounds />
        <Navbar />
        {children}
        <Footer />
      </body>
    </html>
  );
}

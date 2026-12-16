import type { Metadata } from 'next';
import { Inter, EB_Garamond, DM_Mono } from 'next/font/google';
import '@/styles/globals.css';
import '@/styles/projects.css';
import '@/styles/contact.css';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { CustomCursor } from '@/components/ui/CustomCursor';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { getSiteSettings, getVisualizationSettings } from '@/lib/data/site';

const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-sans',
  display: 'swap',
});

const ebGaramond = EB_Garamond({
  subsets: ['latin'],
  weight: ['400', '500'],
  style: ['normal', 'italic'],
  variable: '--font-serif',
  display: 'swap',
});

const dmMono = DM_Mono({
  subsets: ['latin'],
  weight: ['300', '400', '500'],
  variable: '--font-mono',
  display: 'swap',
});

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  const title = settings.seoDefaultTitle || `${settings.practiceName} — Himalayan Practice`;
  const description = settings.seoDefaultDescription || settings.leadStatement;
  const keywords = settings.seoKeywords
    ? settings.seoKeywords.split(',').map((k) => k.trim()).filter(Boolean)
    : ['Himalayan Architecture', 'Ar. Karan Sharma', 'Architectural Conservation'];

  return {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3123'),
    title,
    description,
    keywords,
    authors: [{ name: 'Ar. Karan Sharma' }],
    openGraph: {
      title,
      description,
      images: [settings.logoUrl || '/logo.png'],
    },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [settings, viz] = await Promise.all([
    getSiteSettings(),
    getVisualizationSettings(),
  ]);

  const themeVars = {
    '--bg': viz.bgColor || '#faf9f5',
    '--ink': viz.accentColor || '#111111',
  } as React.CSSProperties;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ArchitectureFirm',
    name: settings.practiceName,
    description: settings.seoDefaultDescription || settings.leadStatement,
    email: settings.primaryEmail,
    telephone: settings.primaryPhone,
    address: {
      '@type': 'PostalAddress',
      streetAddress: settings.mainStudioAddress,
      addressCountry: 'IN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: settings.coordinates.lat,
      longitude: settings.coordinates.lng,
    },
  };

  return (
    <html lang="en" className={`${inter.variable} ${ebGaramond.variable} ${dmMono.variable}`}>
      <body style={themeVars}>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
        <CustomCursor />
        <ToastProvider />
        <div id="app">
          <main className="site-shell">
            <Header settings={settings} />
            {children}
            <Footer settings={settings} />
          </main>
        </div>
      </body>
    </html>
  );
}

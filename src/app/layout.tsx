import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from '@/components/Providers';
import { SITE_URL } from '@/constants/env';
import {
  BRAND_FULL_NAME,
  BRAND_NAME,
  CORE_KEYWORDS,
  DEFAULT_DESCRIPTION,
  getOrganizationJsonLd,
  getSoftwareApplicationJsonLd,
  getWebSiteJsonLd,
} from '@/lib/seo';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#4F46E5',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: BRAND_FULL_NAME,
    template: `%s | ${BRAND_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  applicationName: BRAND_NAME,
  keywords: CORE_KEYWORDS,
  authors: [{ name: 'UWO — Unified Web Options', url: SITE_URL }],
  creator: 'AISA™',
  publisher: 'AISA™ (aisa24.com)',
  alternates: {
    canonical: SITE_URL,
  },
  icons: {
    icon: '/favicon.png',
    apple: '/icon.png',
  },
  openGraph: {
    type: 'website',
    url: SITE_URL,
    siteName: BRAND_NAME,
    title: BRAND_FULL_NAME,
    description: DEFAULT_DESCRIPTION,
    locale: 'en_IN',
    images: [
      {
        url: `${SITE_URL}/images/aisa-logo.png`,
        width: 1200,
        height: 630,
        alt: 'AISA™ — Unified AI Assistant & AI Mall Marketplace',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: BRAND_FULL_NAME,
    description: DEFAULT_DESCRIPTION,
    images: [`${SITE_URL}/images/aisa-logo.png`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const orgJsonLd = getOrganizationJsonLd();
  const webSiteJsonLd = getWebSiteJsonLd();
  const appJsonLd = getSoftwareApplicationJsonLd();

  return (
    <html lang="en" className={inter.variable} data-theme="Light" suppressHydrationWarning>
      <body className="min-h-screen antialiased" suppressHydrationWarning>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(appJsonLd) }}
        />
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}


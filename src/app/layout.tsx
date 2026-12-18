import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import Script from 'next/script';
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
        {/* Meta Pixel & GTM noscript fallbacks */}
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            src="https://www.facebook.com/tr?id=27467501576233506&ev=PageView&noscript=1"
            alt=""
          />
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-T53GMWGC"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
            title="gtm"
          />
        </noscript>

        {/* Smart App Router for Mobile Referral Links */}
        <Script id="aisa-mobile-referral-router" strategy="beforeInteractive">
          {`(function(){try{var p=new URLSearchParams(window.location.search);var ref=p.get('ref')||p.get('slug');var utmSource=p.get('utm_source');var utmCampaign=p.get('utm_campaign');var utmContent=p.get('utm_content');if(ref||utmSource||utmCampaign){var ua=(navigator.userAgent||navigator.vendor||window.opera||'').toLowerCase();var isAndroid=/android/i.test(ua);var isIOS=/iphone|ipad|ipod/i.test(ua);if(isAndroid){var playUrl='https://play.google.com/store/apps/details?id=com.uwo.aisa';var slug=ref||'';var source=utmSource||'referral';var referrer='utm_source='+encodeURIComponent(source)+(utmCampaign?'&utm_campaign='+encodeURIComponent(utmCampaign):'')+(utmContent?'&utm_content='+encodeURIComponent(utmContent):'')+(slug?'&slug='+encodeURIComponent(slug)+'&ref='+encodeURIComponent(slug):'');playUrl+='&referrer='+encodeURIComponent(referrer);window.location.replace(playUrl);}else if(isIOS){window.location.replace('https://apps.apple.com/app/id6779135418');}}}catch(e){}})();`}
        </Script>

        {/* Unified Analytics Platform Auto-Tracker */}
        <Script
          id="uwo-web-stats-tracker"
          src="https://uwo24.com/api/web-stats/tracker.js"
          data-site="aisa"
          data-endpoint="https://uwo24.com/api/web-stats/collect"
          strategy="afterInteractive"
        />

        {/* UWO Affiliate Tracking System */}
        <Script
          id="uwo-affiliate-tracker"
          src="https://uwo24.com/affiliate-tracker.js"
          strategy="afterInteractive"
        />
        <Script
          id="aisa-affiliate-tracker"
          src="/affiliate-tracker.js"
          strategy="afterInteractive"
        />

        {/* Google Ads Tag (AW-18111623156) */}
        <Script
          id="google-ads-tag-src"
          src="https://www.googletagmanager.com/gtag/js?id=AW-18111623156"
          strategy="afterInteractive"
        />
        <Script id="google-ads-tag-init" strategy="afterInteractive">
          {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','AW-18111623156');`}
        </Script>

        {/* Google Tag Manager (GTM-T53GMWGC) */}
        <Script id="gtm-init" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-T53GMWGC');`}
        </Script>

        {/* Microsoft Clarity (xn9ubf9ejf) */}
        <Script id="ms-clarity-init" strategy="afterInteractive">
          {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","xn9ubf9ejf");`}
        </Script>

        {/* Meta Pixel (27467501576233506) */}
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');fbq('init','27467501576233506');fbq('track','PageView');`}
        </Script>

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


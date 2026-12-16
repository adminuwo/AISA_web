import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';
import { MarketplaceClient } from '@/components/MarketplaceClient';
import { SITE_URL } from '@/constants/env';
import { buildPageMetadata } from '@/lib/seo';
import { fetchServerMarketplaceAgents } from '@/lib/serverAgents';

export const revalidate = 300;

export const metadata: Metadata = buildPageMetadata({
  title: 'AI Mall Marketplace — Specialized AI Agents by AISA™',
  description:
    'Explore the AISA™ AI Mall Marketplace featuring AISA™ Assistant, AI Legal, UWO Connect, AI Education, Business OS, Sales & Marketing, HR & Finance, and Creative AI agents.',
  path: '/marketplace',
  keywords: [
    'AI Mall',
    'AISA Marketplace',
    'AI Agents Directory',
    'AI Legal',
    'AI Education',
    'UWO Connect',
    'Business AI Agents',
  ],
});

export default async function MarketplacePage() {
  const initialAgents = await fetchServerMarketplaceAgents();

  const collectionJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'AISA™ AI Mall Marketplace',
    url: `${SITE_URL}/marketplace`,
    description:
      'Directory of specialized AI agents and productivity tools available on AISA™.',
    numberOfItems: initialAgents.length,
  };

  return (
    <AppShell showSidebarByDefault={false}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-8">
        <Suspense fallback={<div className="py-10 text-sm">Loading AI Mall...</div>}>
          <MarketplaceClient initialAgents={initialAgents} showHeader={true} />
        </Suspense>
      </div>
    </AppShell>
  );
}


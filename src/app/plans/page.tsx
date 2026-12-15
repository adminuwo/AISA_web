import React from 'react';
import type { Metadata } from 'next';
import { BackButton } from '@/components/BackButton';
import { WebsiteShell } from '@/components/WebsiteShell';
import { PlansPanel } from '@/components/WorkspacePanels';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'AISA™ Plans & Pricing — Free, Plus (₹99) & Pro (₹299)',
  description:
    'Compare AISA™ plans: Start free with 10 daily AI chats, upgrade to AISA™ Plus (₹99/mo) for Unlimited* chats, 15 mins neural voice & 25 Saved Memories, or go Pro (₹299/mo) for 90 mins voice, 100 uploads & all 145 AI-MALL agents.',
  path: '/plans',
  keywords: ['AISA Plans', 'AISA Pricing', 'AISA Plus', 'AISA Pro', 'AI Mall Subscription'],
});

export default function PlansPage() {
  return (
    <WebsiteShell>
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6">
          <BackButton fallbackHref="/" />
        </div>
        <PlansPanel />
      </div>
    </WebsiteShell>
  );
}

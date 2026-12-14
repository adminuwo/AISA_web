import React from 'react';
import type { Metadata } from 'next';
import { BackButton } from '@/components/BackButton';
import { WebsiteShell } from '@/components/WebsiteShell';
import { HelpClient } from '@/components/HelpClient';
import { DEFAULT_HELP_FAQS } from '@/constants/helpFaqs';
import { buildPageMetadata } from '@/lib/seo';

export const metadata: Metadata = buildPageMetadata({
  title: 'AISA™ Help Center, FAQ & Support Desk',
  description:
    'Find answers about AISA™ (aisa24.com), AI Mall Marketplace agents, subscriptions, account security, and submit support tickets directly to the AISA™ team.',
  path: '/help',
  keywords: ['AISA Help', 'AISA FAQ', 'AISA Support', 'AI Mall Support'],
});

export default function HelpPage() {
  const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: DEFAULT_HELP_FAQS.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <WebsiteShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="mb-6">
          <BackButton fallbackHref="/" />
        </div>

        <HelpClient faqs={DEFAULT_HELP_FAQS} showPageHeader={true} />
      </div>
    </WebsiteShell>
  );
}


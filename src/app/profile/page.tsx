'use client';

import React from 'react';
import { AppShell } from '@/components/AppShell';
import { BackButton } from '@/components/BackButton';
import { SettingsPanel } from '@/components/WorkspacePanels';
import { AiProfileSettingsCard } from '@/components/AiProfileSettingsCard';
import { useLanguage } from '@/context/LanguageContext';

export default function ProfilePage() {
  const { t } = useLanguage();

  return (
    <AppShell showSidebarByDefault={true}>
      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        <BackButton fallbackHref="/chat" />
        <h1 className="text-2xl font-extrabold sm:text-3xl" style={{ color: 'var(--text-dark)' }}>
          {t('profileSettings') || 'Profile & Settings'}
        </h1>

        <section className="aisa-card rounded-3xl p-5 sm:p-6">
          <SettingsPanel />
        </section>

        <AiProfileSettingsCard />
      </div>
    </AppShell>
  );
}

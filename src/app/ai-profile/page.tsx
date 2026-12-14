'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AppShell } from '@/components/AppShell';
import { BackButton } from '@/components/BackButton';
import { AiProfileSettingsCard } from '@/components/AiProfileSettingsCard';
import { useAuth } from '@/context/AuthContext';

export default function AiProfilePage() {
  const router = useRouter();
  const { isAuthenticated, isBootstrapping } = useAuth();

  useEffect(() => {
    if (!isBootstrapping && !isAuthenticated) {
      router.replace('/login');
    }
  }, [isAuthenticated, isBootstrapping, router]);

  if (isBootstrapping || !isAuthenticated) return null;

  return (
    <AppShell showSidebarByDefault={true}>
      <div className="mx-auto max-w-3xl space-y-5 px-4 py-8 sm:px-6">
        <BackButton fallbackHref="/profile" />
        <AiProfileSettingsCard defaultExpanded={true} />
      </div>
    </AppShell>
  );
}


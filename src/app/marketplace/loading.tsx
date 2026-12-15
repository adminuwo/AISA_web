'use client';

import React from 'react';
import { Loader2 } from 'lucide-react';
import { AppShell } from '@/components/AppShell';

export default function MarketplaceLoading() {
  return (
    <AppShell showSidebarByDefault={false}>
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2.5">
        <Loader2 className="h-8 w-8 animate-spin" style={{ color: 'var(--primary)' }} />
        <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          Loading...
        </span>
      </div>
    </AppShell>
  );
}


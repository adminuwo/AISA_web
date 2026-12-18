'use client';

import React, { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { CookieConsentModal } from '@/components/CookieConsentModal';
import { OnboardingModal } from '@/components/OnboardingModal';
import { AuthProvider, useAuth } from '@/context/AuthContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { PopupProvider } from '@/context/PopupContext';
import { ThemeProvider } from '@/context/ThemeContext';
import { syncWebTelemetryUser, trackWebEvent } from '@/lib/firebaseTelemetry';

function WebTelemetryBridge() {
  const pathname = usePathname();
  const { user, isAuthenticated, isBootstrapping } = useAuth();

  useEffect(() => {
    trackWebEvent('page_view', { page_path: pathname || '/' });
  }, [pathname]);

  useEffect(() => {
    if (isBootstrapping) return;
    void syncWebTelemetryUser(isAuthenticated ? user : null);
  }, [isAuthenticated, isBootstrapping, user]);

  return null;
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ThemeProvider>
        <LanguageProvider>
          <PopupProvider>
            <WebTelemetryBridge />
            {children}
            <CookieConsentModal />
            <OnboardingModal />
          </PopupProvider>
        </LanguageProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}


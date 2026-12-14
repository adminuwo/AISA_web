'use client';

import React from 'react';
import { CookieConsentModal } from '@/components/CookieConsentModal';
import { OnboardingModal } from '@/components/OnboardingModal';
import { AuthProvider } from '@/context/AuthContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { PopupProvider } from '@/context/PopupContext';
import { ThemeProvider } from '@/context/ThemeContext';

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <ThemeProvider>
        <LanguageProvider>
          <PopupProvider>
            {children}
            <CookieConsentModal />
            <OnboardingModal />
          </PopupProvider>
        </LanguageProvider>
      </ThemeProvider>
    </AuthProvider>
  );
}


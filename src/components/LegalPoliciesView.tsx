'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, ShieldCheck, X } from 'lucide-react';
import { ToggleSwitch } from '@/components/ToggleSwitch';
import { useLanguage } from '@/context/LanguageContext';
import {
  getStoredCookieConsent,
  setStoredCookieConsent,
} from '@/services/webStorage';

export type LegalTab = 'privacy' | 'terms' | 'cookies';

interface LegalPoliciesViewProps {
  initialTab?: LegalTab;
  activeTab?: LegalTab;
  onTabChange?: (tab: LegalTab) => void;
  showTabs?: boolean;
  showPageTitle?: boolean;
}

export function LegalPoliciesView({
  initialTab = 'privacy',
  activeTab,
  onTabChange,
  showTabs = true,
  showPageTitle = false,
}: LegalPoliciesViewProps) {
  const { t } = useLanguage();
  const [internalTab, setInternalTab] = useState<LegalTab>(initialTab);
  const [allowOptionalCookies, setAllowOptionalCookies] = useState<boolean>(true);

  useEffect(() => {
    const stored = getStoredCookieConsent();
    setAllowOptionalCookies(stored !== 'essential');
  }, []);

  useEffect(() => {
    setInternalTab(initialTab);
  }, [initialTab]);

  const legalTab = activeTab ?? internalTab;
  const handleSelectTab = (tab: LegalTab) => {
    setInternalTab(tab);
    onTabChange?.(tab);
  };

  const privacySections = [
    { title: t('legalPrivacy1Title'), body: t('legalPrivacy1Body') },
    { title: t('legalPrivacy2Title'), body: t('legalPrivacy2Body') },
    { title: t('legalPrivacy3Title'), body: t('legalPrivacy3Body') },
    { title: t('legalPrivacy4Title'), body: t('legalPrivacy4Body') },
    { title: t('legalPrivacy5Title'), body: t('legalPrivacy5Body') },
  ];

  const termsSections = [
    { title: t('legalTerms1Title'), body: t('legalTerms1Body') },
    { title: t('legalTerms2Title'), body: t('legalTerms2Body') },
    { title: t('legalTerms3Title'), body: t('legalTerms3Body') },
    { title: t('legalTerms4Title'), body: t('legalTerms4Body') },
    { title: t('legalTerms5Title'), body: t('legalTerms5Body') },
    { title: t('legalTerms6Title'), body: t('legalTerms6Body') },
    {
      title: '7. Subscriptions, Cancellations & Refunds',
      body: 'AISA™ Plus and Pro are prepaid 30-day or 365-day passes with no automatic recurring debit, and Voice Top-Ups are one-time non-expiring credits processed securely via Razorpay. Because digital AI quota activates immediately upon payment, passes are non-refundable once consumed; however, duplicate charges or failed activations are fully refunded within 5–7 business days to your original payment method upon contacting AISA™ Support.',
    },
  ];

  const cookieSections = [
    { title: t('legalCookie1Title'), body: t('legalCookie1Body') },
    { title: t('legalCookie2Title'), body: t('legalCookie2Body') },
    { title: t('legalCookie3Title'), body: t('legalCookie3Body') },
    { title: t('legalCookie4Title'), body: t('legalCookie4Body') },
  ];

  const activeSections =
    legalTab === 'privacy'
      ? privacySections
      : legalTab === 'terms'
        ? termsSections
        : cookieSections;

  return (
    <div className="space-y-4">
      {showPageTitle && (
        <h1 className="text-3xl font-extrabold" style={{ color: 'var(--text-dark)' }}>
          {legalTab === 'privacy'
            ? t('legalTitle') || 'Privacy & Terms'
            : legalTab === 'terms'
              ? t('legalTabTerms') || 'Terms of Service'
              : t('legalTabCookies') || 'Cookie Policy'}
        </h1>
      )}
      {showTabs && (
        <div
          className="grid grid-cols-3 gap-1.5 rounded-2xl border p-1"
          style={{
            background: 'var(--card-bg)',
            borderColor: 'var(--card-border)',
          }}
        >
          {(
            [
              { id: 'privacy', label: t('legalTabPrivacy') || 'Privacy Policy' },
              { id: 'terms', label: t('legalTabTerms') || 'Terms of Service' },
              { id: 'cookies', label: t('legalTabCookies') || 'Cookies' },
            ] as const
          ).map((item) => {
            const isSelected = legalTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectTab(item.id)}
                className="rounded-xl px-3 py-2 text-center text-xs font-bold transition sm:text-[13px]"
                style={{
                  background: isSelected ? 'var(--primary)' : 'transparent',
                  color: isSelected ? '#FFFFFF' : 'var(--text-muted)',
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      )}

      <div
        className="rounded-3xl border p-5 sm:p-6"
        style={{
          background: 'var(--surface-bg)',
          borderColor: 'var(--border-light)',
        }}
      >
        {legalTab === 'terms' && (
          <p
            className="mb-3 text-xs font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            {t('legalTermsMeta')}
          </p>
        )}

        <div>
          {activeSections.map((section, idx) => (
            <React.Fragment key={section.title || idx}>
              {idx > 0 && (
                <div
                  className="my-3.5 h-px w-full"
                  style={{ background: 'var(--border-light)' }}
                />
              )}
              <div className="space-y-1.5 py-1">
                <h2
                  className="text-sm font-extrabold sm:text-[15px]"
                  style={{ color: 'var(--primary-text)' }}
                >
                  {section.title}
                </h2>
                <p
                  className="whitespace-pre-line text-[13.5px] leading-[1.6]"
                  style={{ color: 'var(--text-dark)' }}
                >
                  {section.body}
                </p>
              </div>
            </React.Fragment>
          ))}
        </div>

        {legalTab === 'cookies' && (
          <div
            className="mt-4 space-y-3 border-t pt-4"
            style={{ borderColor: 'var(--border-light)' }}
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {t('cookieEssentialLabel') || 'Essential:'}{' '}
                  <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {t('activeBadge') || 'Active'}
                  </span>
                </div>
                <p className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                  {t('cookieEssentialDesc') || 'Authentication tokens, security & session integrity.'}
                </p>
              </div>
              <ToggleSwitch
                checked={true}
                onChange={() => undefined}
                disabled={true}
                ariaLabel="Essential cookies always active"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {t('cookieNonEssentialLabel') || 'Non-Essential:'}
                </div>
                <p className="text-[11.5px]" style={{ color: 'var(--text-muted)' }}>
                  {t('cookieNonEssentialDesc') || 'Theme memory, personalization & diagnostics.'}
                </p>
              </div>
              <ToggleSwitch
                checked={allowOptionalCookies}
                onChange={(next) => {
                  setAllowOptionalCookies(next);
                  setStoredCookieConsent(next ? 'all' : 'essential');
                }}
                ariaLabel="Toggle non-essential cookies"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface LegalPoliciesModalProps {
  open: boolean;
  initialTab?: LegalTab;
  onClose: () => void;
}

export function LegalPoliciesModal({
  open,
  initialTab = 'privacy',
  onClose,
}: LegalPoliciesModalProps) {
  const { t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="aisa-card flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex shrink-0 items-center justify-between border-b px-5 py-4"
          style={{ borderColor: 'var(--border-light)' }}
        >
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 transition hover:bg-black/5"
              style={{ color: 'var(--text-dark)' }}
              aria-label="Close Privacy and Terms"
              title="Back"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
            <span
              className="flex h-8 w-8 items-center justify-center rounded-xl"
              style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
            >
              <ShieldCheck className="h-4 w-4" />
            </span>
            <h3 className="text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
              {t('legalTitle') || 'Privacy & Terms'}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-1.5 transition hover:bg-black/5"
            aria-label="Close card"
          >
            <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
          <LegalPoliciesView initialTab={initialTab} />
        </div>
      </div>
    </div>,
    document.body
  );
}


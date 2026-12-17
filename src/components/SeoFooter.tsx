'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  ArrowLeft,
  Facebook,
  HelpCircle,
  Info,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  X,
  Youtube,
} from 'lucide-react';
import { AboutUs } from '@/components/AboutUs';
import { DEFAULT_HELP_FAQS, HelpClient } from '@/components/HelpClient';
import { LegalPoliciesView, type LegalTab } from '@/components/LegalPoliciesView';
import { useLanguage } from '@/context/LanguageContext';

// NOTE: Update these if AISA™ has its own dedicated social accounts.
const SOCIAL_LINKS = {
  linkedin: 'https://www.linkedin.com/in/aimall-global',
  x: 'https://x.com/aimallglobal',
  threads: 'https://www.threads.com/@aimall.global',
  youtube: 'https://www.youtube.com/@aimallglobal',
  facebook: 'https://www.facebook.com/aimallglobal/',
  instagram: 'https://www.instagram.com/aimall.global/',
  whatsapp: 'https://api.whatsapp.com/send/?phone=918358990909&text&type=phone_number&app_absent=0',
};

const headingClass = 'mb-6 text-sm font-bold uppercase tracking-[0.25em]';
const linkClass = 'text-base font-semibold transition hover:translate-x-0.5 hover:underline';
const socialClass =
  'inline-flex h-9 w-9 shrink-0 items-center justify-center bg-transparent transition hover:-translate-y-0.5 hover:opacity-80';

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}

type FooterModalKind = LegalTab | 'help' | 'about';

const LEGAL_PATHS: Record<FooterModalKind, string> = {
  privacy: '/privacy',
  terms: '/terms',
  cookies: '/cookies',
  help: '/help',
  about: '/about',
};

const LEGAL_TITLES: Record<FooterModalKind, string> = {
  privacy: 'Privacy Policy',
  terms: 'Terms of Service',
  cookies: 'Cookie Policy',
  help: 'Help Center',
  about: 'About AISA™',
};

const isLegalTab = (kind: FooterModalKind): kind is LegalTab =>
  kind === 'privacy' || kind === 'terms' || kind === 'cookies';

function ThreadsIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12.186 24h-.007c-3.581-.024-6.334-1.205-8.184-3.509C2.35 18.44 1.5 15.586 1.472 12.01v-.017c.03-3.579.879-6.43 2.525-8.482C5.845 1.205 8.6.024 12.18 0h.014c2.746.02 5.043.725 6.826 2.098 1.677 1.29 2.858 3.13 3.509 5.467l-2.04.569c-1.104-3.96-3.898-5.984-8.304-6.015-2.91.022-5.11.936-6.54 2.717C4.307 6.504 3.616 8.914 3.589 12c.027 3.086.718 5.496 2.057 7.164 1.43 1.783 3.631 2.698 6.54 2.717 2.623-.02 4.358-.631 5.8-2.045 1.647-1.613 1.618-3.593 1.09-4.798-.31-.71-.873-1.3-1.634-1.75-.192 1.352-.622 2.446-1.284 3.272-.886 1.102-2.14 1.704-3.73 1.79-1.202.065-2.361-.218-3.259-.801-1.063-.689-1.685-1.74-1.752-2.964-.065-1.19.408-2.285 1.33-3.082.88-.76 2.119-1.207 3.583-1.291a13.853 13.853 0 0 1 3.02.142c-.126-.742-.375-1.332-.75-1.757-.513-.586-1.308-.883-2.359-.89h-.029c-.844 0-1.992.232-2.721 1.32L7.734 7.847c.98-1.454 2.568-2.256 4.478-2.256h.044c3.194.02 5.097 1.975 5.287 5.388.108.046.216.094.321.142 1.49.7 2.58 1.761 3.154 3.07.797 1.82.871 4.79-1.548 7.158-1.85 1.81-4.094 2.628-7.277 2.65Zm1.003-11.69c-.242 0-.487.007-.739.021-1.836.103-2.98.946-2.916 2.143.067 1.256 1.452 1.839 2.784 1.767 1.224-.065 2.818-.543 3.086-3.71a10.5 10.5 0 0 0-2.215-.221z" />
    </svg>
  );
}

function WhatsAppIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" />
    </svg>
  );
}

export function SeoFooter() {
  const { t } = useLanguage();
  const [legalOpen, setLegalOpen] = useState(false);
  const [legalTab, setLegalTab] = useState<FooterModalKind>('privacy');
  const prevUrlRef = useRef<string>('/');
  const prevTitleRef = useRef<string>('');
  const openedViaPushRef = useRef(false);

  const applyTitle = (tab: FooterModalKind) => {
    document.title = `${LEGAL_TITLES[tab]} — AISA™`;
  };

  const openLegal = (tab: FooterModalKind) => {
    if (!legalOpen) {
      prevUrlRef.current = window.location.pathname + window.location.search;
      prevTitleRef.current = document.title;
      window.history.pushState({ aisaLegal: true }, '', LEGAL_PATHS[tab]);
      openedViaPushRef.current = true;
    } else {
      window.history.replaceState({ aisaLegal: true }, '', LEGAL_PATHS[tab]);
    }
    applyTitle(tab);
    setLegalTab(tab);
    setLegalOpen(true);
  };

  const closeLegal = useCallback(() => {
    setLegalOpen(false);
    if (prevTitleRef.current) document.title = prevTitleRef.current;
    if (openedViaPushRef.current && window.history.state?.aisaLegal) {
      openedViaPushRef.current = false;
      window.history.back();
    } else {
      window.history.replaceState(null, '', prevUrlRef.current);
    }
  }, []);

  useEffect(() => {
    if (!legalOpen) return;
    const onPop = () => {
      openedViaPushRef.current = false;
      setLegalOpen(false);
      if (prevTitleRef.current) document.title = prevTitleRef.current;
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeLegal();
    };
    window.addEventListener('popstate', onPop);
    window.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [legalOpen, closeLegal]);

  const legalLink = (tab: FooterModalKind) => ({
    href: LEGAL_PATHS[tab],
    onClick: (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
      e.preventDefault();
      openLegal(tab);
    },
  });

  return (
    <div style={{ background: 'var(--pill-bg)' }}>
      <footer
        className="mt-10 rounded-t-[40px] px-4 pb-8 pt-14 shadow-[0_-20px_60px_-15px_rgba(91,82,236,0.12)] sm:px-6 md:rounded-t-[72px] lg:px-10 md:pt-16"
        style={{ background: 'var(--card-bg)', color: 'var(--text-muted)' }}
      >
        <div className="mx-auto grid max-w-[1400px] gap-10 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1.2fr_1fr] lg:gap-10">
          {/* Brand */}
          <div className="space-y-4">
            <Link href="/" className="inline-block" aria-label="AISA™ Home">
              <img
                src="/images/aisa-mark.png"
                alt="AISA™ Logo"
                className="h-16 w-16 object-contain"
              />
            </Link>
            <div className="!-mt-3 pl-2 text-2xl font-extrabold tracking-tight">
              <span className="bg-gradient-to-r from-[#8B5CF6] to-[#5B52EC] bg-clip-text text-transparent">
                AISA
              </span>
              <sup className="ml-0.5 text-lg text-[#6D4AE8]">™</sup>
            </div>
            <p className="max-w-sm text-base leading-relaxed">
              We are defining the next generation of human-AI collaboration through immersive,
              frontier conversational intelligence.
            </p>
            <div className="flex flex-nowrap items-center gap-1 pt-1 -ml-1.5">
              <a href={SOCIAL_LINKS.linkedin} target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className={socialClass} style={{ color: '#0A66C2' }}>
                <Linkedin className="h-[22px] w-[22px]" />
              </a>
              <a href={SOCIAL_LINKS.x} target="_blank" rel="noopener noreferrer" aria-label="X" className={socialClass} style={{ color: 'var(--text-dark)' }}>
                <XIcon className="h-5 w-5" />
              </a>
              <a href={SOCIAL_LINKS.threads} target="_blank" rel="noopener noreferrer" aria-label="Threads" className={socialClass} style={{ color: 'var(--text-dark)' }}>
                <ThreadsIcon className="h-[22px] w-[22px]" />
              </a>
              <a href={SOCIAL_LINKS.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className={socialClass} style={{ color: '#FF0000' }}>
                <Youtube className="h-[22px] w-[22px]" />
              </a>
              <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className={socialClass} style={{ color: '#1877F2' }}>
                <Facebook className="h-[22px] w-[22px]" />
              </a>
              <a href={SOCIAL_LINKS.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram" className={socialClass} style={{ color: '#E1306C' }}>
                <Instagram className="h-[22px] w-[22px]" />
              </a>
              <a href={SOCIAL_LINKS.whatsapp} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" className={socialClass} style={{ color: '#25D366' }}>
                <WhatsAppIcon className="h-[22px] w-[22px]" />
              </a>
            </div>
          </div>

          {/* Knowledge Hub */}
          <div>
            <h3 className={headingClass} style={{ color: 'var(--primary)' }}>Knowledge Hub</h3>
            <ul className="space-y-4">
              <li>
                <a {...legalLink('help')} className={linkClass} style={{ color: 'var(--text-dark)' }}>
                  Help Center
                </a>
              </li>
              <li>
                <a {...legalLink('about')} className={linkClass} style={{ color: 'var(--text-dark)' }}>
                  About AISA™
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className={headingClass} style={{ color: 'var(--primary)' }}>Contact</h3>
            <ul className="space-y-5 text-base">
              <li className="flex items-center gap-3">
                <MapPin className="h-5 w-5 shrink-0" style={{ color: 'var(--primary)' }} />
                <a
                  href="https://www.google.com/maps/place/Jabalpur,+Madhya+Pradesh/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:underline"
                >
                  Jabalpur, Madhya Pradesh
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Mail className="h-5 w-5 shrink-0" style={{ color: 'var(--primary)' }} />
                <a href="mailto:admin@uwo24.com" className="hover:underline">
                  admin@uwo24.com
                </a>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-5 w-5 shrink-0" style={{ color: 'var(--primary)' }} />
                <a href="tel:+918358990909" className="hover:underline">
                  +91 83589 90909
                </a>
              </li>
            </ul>
          </div>

          {/* Governance */}
          <div>
            <h3 className={headingClass} style={{ color: 'var(--primary)' }}>Governance</h3>
            <ul className="space-y-4">
              <li>
                <a {...legalLink('privacy')} className={linkClass} style={{ color: 'var(--text-dark)' }}>
                  Privacy Policy
                </a>
              </li>
              <li>
                <a {...legalLink('terms')} className={linkClass} style={{ color: 'var(--text-dark)' }}>
                  Terms of Service
                </a>
              </li>
              <li>
                <a {...legalLink('cookies')} className={linkClass} style={{ color: 'var(--text-dark)' }}>
                  Cookie Policy
                </a>
              </li>
            </ul>
          </div>
        </div>

        <p
          className="mx-auto mt-14 max-w-[1400px] text-center text-xs font-semibold uppercase tracking-[0.25em]"
          style={{ color: 'var(--primary)' }}
        >
          © {new Date().getFullYear()} AISA™ Corp. All rights reserved.
        </p>
      </footer>
      {legalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-6"
            onClick={closeLegal}
            role="dialog"
            aria-modal="true"
            aria-label={LEGAL_TITLES[legalTab]}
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
                    onClick={closeLegal}
                    className="rounded-xl p-1.5 transition hover:bg-black/5"
                    style={{ color: 'var(--text-dark)' }}
                    aria-label="Back"
                    title="Back"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-xl"
                    style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
                  >
                    {legalTab === 'help' ? (
                      <HelpCircle className="h-4 w-4" />
                    ) : legalTab === 'about' ? (
                      <Info className="h-4 w-4" />
                    ) : (
                      <ShieldCheck className="h-4 w-4" />
                    )}
                  </span>
                  <h3 className="text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                    {legalTab === 'help'
                      ? t('helpSupport') || 'Help & Support'
                      : legalTab === 'about'
                        ? t('aboutTitle') || 'About AISA™'
                        : legalTab === 'terms'
                          ? t('legalTabTerms') || 'Terms of Service'
                          : legalTab === 'cookies'
                            ? t('legalTabCookies') || 'Cookie Policy'
                            : t('legalTabPrivacy') || 'Privacy Policy'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={closeLegal}
                  className="rounded-full p-1.5 transition hover:bg-black/5"
                  aria-label="Close card"
                >
                  <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
                </button>
              </div>
              <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
                {isLegalTab(legalTab) && (
                  <LegalPoliciesView
                    initialTab={legalTab}
                    activeTab={legalTab}
                    showTabs={false}
                  />
                )}
                {legalTab === 'help' && <HelpClient faqs={DEFAULT_HELP_FAQS} />}
                {legalTab === 'about' && <AboutUs embedded />}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}

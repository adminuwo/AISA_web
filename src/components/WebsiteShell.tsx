'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { SeoFooter } from '@/components/SeoFooter';
import { LanguageCode } from '@/constants/i18n';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';

const NAV_COPY: Record<
  LanguageCode,
  { home: string; features: string; about: string; contact: string; signUp: string }
> = {
  en: { home: 'Home', features: 'Features', about: 'About Us', contact: 'Contact Us', signUp: 'Sign Up' },
  hi: { home: 'होम', features: 'फ़ीचर्स', about: 'हमारे बारे में', contact: 'संपर्क करें', signUp: 'साइन अप' },
  mr: { home: 'होम', features: 'वैशिष्ट्ये', about: 'आमच्याबद्दल', contact: 'संपर्क', signUp: 'साइन अप' },
  bn: { home: 'হোম', features: 'ফিচারসমূহ', about: 'আমাদের সম্পর্কে', contact: 'যোগাযোগ', signUp: 'সাইন আপ' },
  ta: { home: 'முகப்பு', features: 'அம்சங்கள்', about: 'எங்களைப் பற்றி', contact: 'தொடர்பு', signUp: 'பதிவு செய்க' },
  te: { home: 'హోమ్', features: 'ఫీచర్లు', about: 'మా గురించి', contact: 'సంప్రదించండి', signUp: 'సైన్ అప్' },
  gu: { home: 'હોમ', features: 'સુવિધાઓ', about: 'અમારા વિશે', contact: 'સંપर्क કરો', signUp: 'સાઇન અપ' },
  pa: { home: 'ਹੋਮ', features: 'ਵਿਸ਼ੇਸ਼ਤਾਵਾਂ', about: 'ਸਾਡੇ ਬਾਰੇ', contact: 'ਸੰਪਰਕ ਕਰੋ', signUp: 'ਸਾਈਨ ਅੱਪ' },
  kn: { home: 'ಮುಖಪುಟ', features: 'ವೈಶಿಷ್ಟ್ಯಗಳು', about: 'ನಮ್ಮ ಬಗ್ಗೆ', contact: 'ಸಂಪರ್ಕಿಸಿ', signUp: 'ಸೈನ್ ಅಪ್' },
  ml: { home: 'ഹോം', features: 'സവിശേഷതകൾ', about: 'ഞങ്ങളെക്കുറിച്ച്', contact: 'ബന്ധപ്പെടുക', signUp: 'സൈൻ അപ്പ്' },
  sa: { home: 'मुख्यपृष्ठम्', features: 'विशेषताः', about: 'अस्माकं विषये', contact: 'सम्पर्कः', signUp: 'पञ्जीकरणम्' },
  ar: { home: 'الرئيسية', features: 'المميزات', about: 'من نحن', contact: 'اتصل بنا', signUp: 'إنشاء حساب' },
  es: { home: 'Inicio', features: 'Funciones', about: 'Nosotros', contact: 'Contacto', signUp: 'Registrarse' },
  fr: { home: 'Accueil', features: 'Fonctionnalités', about: 'À propos', contact: 'Contact', signUp: 'S’inscrire' },
  de: { home: 'Start', features: 'Funktionen', about: 'Über uns', contact: 'Kontakt', signUp: 'Registrieren' },
  ru: { home: 'Главная', features: 'Функции', about: 'О нас', contact: 'Контакты', signUp: 'Регистрация' },
  zh: { home: '首页', features: '功能', about: '关于我们', contact: '联系我们', signUp: '注册' },
  ja: { home: 'ホーム', features: '機能', about: '概要', contact: 'お問い合わせ', signUp: '新規登録' },
  pt: { home: 'Início', features: 'Recursos', about: 'Sobre nós', contact: 'Contato', signUp: 'Cadastrar' },
};

function LandingHeader() {
  const { themeName, setThemeName } = useTheme();
  const isDark = themeName === 'Dark';

  return (
    <header className="absolute inset-x-0 top-0 z-20 mx-auto flex w-full max-w-[1400px] items-center justify-between px-4 py-5 sm:px-8">
      <Link href="/" aria-label="AISA™ Home" className="inline-flex flex-col items-center">
        <img src="/images/aisa-mark.png" alt="AISA™ Logo" className="h-14 w-14 object-contain sm:h-16 sm:w-16" />
        <span
          className="-mt-2.5 pl-2 text-[13px] font-bold uppercase tracking-[0.4em] sm:-mt-3 sm:pl-2.5 sm:text-sm"
          style={{ color: '#6D4AE8' }}
        >
          AISA<sup className="ml-0.5 text-base font-extrabold tracking-normal sm:text-lg">™</sup>
        </span>
      </Link>
      <div className="flex items-center gap-3 sm:gap-4">
        <button
          type="button"
          role="switch"
          aria-checked={isDark}
          aria-label="Toggle theme"
          onClick={() => setThemeName(isDark ? 'Light' : 'Dark')}
          className="relative inline-flex h-8 w-14 items-center rounded-full border transition"
          style={{
            background: isDark ? 'rgba(139, 92, 246, 0.35)' : 'rgba(96, 165, 250, 0.35)',
            borderColor: 'var(--card-border)',
          }}
        >
          <span
            className="absolute top-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-white shadow transition-all"
            style={{ left: isDark ? '1.65rem' : '0.15rem', color: isDark ? '#7C3AED' : '#F59E0B' }}
          >
            {isDark ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
          </span>
        </button>
        <Link
          href="/login"
          className="rounded-2xl border px-5 py-2.5 text-sm font-bold shadow-xs transition hover:opacity-90"
          style={{
            background: 'var(--pill-bg)',
            borderColor: 'var(--suggestion-border)',
            color: 'var(--text-dark)',
          }}
        >
          Get Started
        </Link>
      </div>
    </header>
  );
}

export function WebsiteShell({
  children,
  variant = 'default',
}: {
  children: React.ReactNode;
  variant?: 'default' | 'landing';
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { languageCode, t } = useLanguage();
  const nav = NAV_COPY[languageCode] || NAV_COPY.en;

  const websiteLinks = [
    { href: '/', label: nav.home },
    { href: '/features', label: nav.features },
    { href: '/about', label: nav.about },
    { href: '/contact', label: nav.contact },
    { href: '/plans', label: languageCode === 'en' ? 'Plans' : t('planBtnLabel') || 'Plans' },
  ];

  if (variant === 'landing') {
    return (
      <div
        className="aisa-landing aisa-gradient-bg flex min-h-screen flex-col"
        style={{ color: 'var(--text-dark)' }}
      >
        <div className="relative flex flex-1 flex-col">
          <LandingHeader />
          <main className="flex flex-1 flex-col">{children}</main>
        </div>
        <SeoFooter />
      </div>
    );
  }

  return (
    <div
      className="aisa-gradient-bg flex min-h-screen flex-col"
      style={{ color: 'var(--text-dark)' }}
    >
      {/* Top Website Navbar */}
      <header
        className="sticky top-0 z-40 border-b"
        style={{
          background: 'var(--surface-bg)',
          borderColor: 'var(--border-light)',
        }}
      >
        <div className="relative mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/images/aisa-mark.png"
              alt="AISA™ Logo"
              className="h-9 w-9 rounded-xl object-contain"
            />
            <div>
              <span
                className="text-lg font-extrabold tracking-tight"
                style={{ color: 'var(--text-dark)' }}
              >
                AISA™
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 lg:absolute lg:left-1/2 lg:flex lg:-translate-x-1/2">
            {websiteLinks.map((item) => {
              const active =
                item.href === '/'
                  ? pathname === '/'
                  : pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-xl px-3.5 py-2 text-sm font-semibold transition"
                  style={{
                    background: active ? 'var(--pill-bg)' : 'transparent',
                    color: active ? 'var(--primary-text)' : 'var(--text-muted)',
                  }}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden items-center gap-2.5 lg:flex">
            <Link
              href="/login"
              className="rounded-xl border px-4 py-2 text-xs font-bold transition hover:opacity-90"
              style={{
                background: 'var(--card-bg)',
                borderColor: 'var(--card-border)',
                color: 'var(--primary-text)',
              }}
            >
              {t('signIn') || 'Sign In'}
            </Link>
            <Link
              href="/signup"
              className="rounded-xl border px-4 py-2 text-xs font-bold transition hover:opacity-90"
              style={{
                background: 'var(--pill-bg)',
                borderColor: 'var(--suggestion-border)',
                color: 'var(--primary-text)',
              }}
            >
              {nav.signUp}
            </Link>
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="rounded-xl border p-2"
              style={{
                background: 'var(--card-bg)',
                borderColor: 'var(--card-border)',
                color: 'var(--text-dark)',
              }}
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Nav Dropdown */}
        {mobileOpen && (
          <div
            className="border-t px-4 py-4 lg:hidden"
            style={{
              background: 'var(--surface-bg)',
              borderColor: 'var(--border-light)',
            }}
          >
            <nav className="flex flex-col gap-1.5">
              {websiteLinks.map((item) => {
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3.5 py-2.5 text-sm font-semibold"
                    style={{
                      background: active ? 'var(--pill-bg)' : 'transparent',
                      color: active ? 'var(--primary-text)' : 'var(--text-muted)',
                    }}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div
                className="mt-2 flex gap-2 border-t pt-3"
                style={{ borderColor: 'var(--border-light)' }}
              >
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl border py-2 text-center text-xs font-bold"
                  style={{
                    background: 'var(--card-bg)',
                    borderColor: 'var(--card-border)',
                    color: 'var(--primary-text)',
                  }}
                >
                  {t('signIn') || 'Sign In'}
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 rounded-xl border py-2 text-center text-xs font-bold"
                  style={{
                    background: 'var(--pill-bg)',
                    borderColor: 'var(--suggestion-border)',
                    color: 'var(--primary-text)',
                  }}
                >
                  {nav.signUp}
                </Link>
              </div>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <SeoFooter />
    </div>
  );
}


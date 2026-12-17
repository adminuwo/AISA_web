'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Eye, EyeOff, KeyRound, Mail } from 'lucide-react';
import { preloadAppleIdentityScript, useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePopup } from '@/context/PopupContext';
import { AppleLogo } from '@/components/AppleLogo';
import { getStoredPendingShareId } from '@/services/webStorage';

const REMEMBER_EMAIL_KEY = 'aisa_web_remembered_email';

export default function LoginPage() {
  const router = useRouter();
  const { login, signInWithGoogle, googleLoading, signInWithApple, appleLoading } = useAuth();
  const { showPopup } = usePopup();
  const { t } = useLanguage();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isAppleDevice, setIsAppleDevice] = useState(false);

  useEffect(() => {
    try {
      const ua = navigator.userAgent || '';
      const isAndroid = /Android/i.test(ua);
      const isApple =
        !isAndroid &&
        (/iPhone|iPad|iPod|Macintosh|Mac OS X/i.test(ua) ||
          (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
      setIsAppleDevice(isApple);
      if (isApple) {
        preloadAppleIdentityScript();
      }
    } catch {
      setIsAppleDevice(false);
    }
    try {
      const saved = window.localStorage.getItem(REMEMBER_EMAIL_KEY);
      if (saved) {
        setEmail(saved);
        setRememberMe(true);
      }
    } catch {
      // Ignore storage error
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(cleanEmail, password);
      try {
        if (rememberMe) {
          window.localStorage.setItem(REMEMBER_EMAIL_KEY, cleanEmail);
        } else {
          window.localStorage.removeItem(REMEMBER_EMAIL_KEY);
        }
      } catch {
        // Ignore
      }
      const pendingShare = getStoredPendingShareId();
      showPopup({
        type: 'success',
        title: t('successTitle') || 'Signed In',
        message: `${t('welcome') || 'Welcome'} — AISA™!`,
      });
      router.replace(
        pendingShare ? `/chat?shareId=${encodeURIComponent(pendingShare)}` : '/chat'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    try {
      await signInWithGoogle();
      const pendingShare = getStoredPendingShareId();
      showPopup({
        type: 'success',
        title: t('successTitle') || 'Signed In',
        message: `${t('welcome') || 'Welcome'} — AISA™!`,
      });
      router.replace(
        pendingShare ? `/chat?shareId=${encodeURIComponent(pendingShare)}` : '/chat'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    }
  };

  const handleApple = async () => {
    setError(null);
    try {
      await signInWithApple();
      const pendingShare = getStoredPendingShareId();
      showPopup({
        type: 'success',
        title: t('successTitle') || 'Signed In',
        message: `${t('welcome') || 'Welcome'} — AISA™!`,
      });
      router.replace(
        pendingShare ? `/chat?shareId=${encodeURIComponent(pendingShare)}` : '/chat'
      );
    } catch (err) {
      if (err instanceof Error && err.message === 'APPLE_CANCELLED') return;
      setError(err instanceof Error ? err.message : 'Apple Sign-In failed.');
    }
  };

  return (
    <div className="aisa-gradient-bg flex min-h-screen flex-col items-center justify-center px-4 py-3">
      {/* Mobile-App Card */}
      <div
        className="w-full max-w-md rounded-3xl border p-5 shadow-xl sm:p-6"
        style={{
          background: 'var(--modal-gradient)',
          borderColor: 'var(--card-border)',
        }}
      >
        <div className="mb-4 flex flex-col items-center text-center">
          <img
            src="/images/aisa-logo.png"
            alt="AISA™"
            className="mb-1.5 h-10 w-auto object-contain"
          />
          <h1
            className="text-lg font-extrabold tracking-widest"
            style={{ color: 'var(--text-dark)' }}
          >
            {t('welcome') || 'WELCOME'}
          </h1>
          <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {t('signInSubtitle') || 'Sign in to your account'}
          </p>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label
              className="mb-1 block text-[11px] font-bold uppercase tracking-wide"
              style={{ color: 'var(--text-dark)' }}
            >
              {t('emailAddress') || 'Email Address'}
            </label>
            <div
              className="flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 shadow-xs"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--card-border)' }}
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
              >
                <Mail className="h-3.5 w-3.5" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('enterYourEmail') || 'name@example.com'}
                className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                style={{ color: 'var(--text-dark)' }}
              />
            </div>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                className="text-[11px] font-bold uppercase tracking-wide"
                style={{ color: 'var(--text-dark)' }}
              >
                {t('password') || 'Password'}
              </label>
              <Link
                href="/reset-password"
                className="text-xs font-semibold hover:underline"
                style={{ color: 'var(--primary-text)' }}
              >
                {t('forgotPasswordQ') || 'Forgot Password?'}
              </Link>
            </div>
            <div
              className="flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 shadow-xs"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--card-border)' }}
            >
              <span
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
              >
                <KeyRound className="h-3.5 w-3.5" />
              </span>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('securePasswordPlaceholder') || 'Enter your password'}
                className="w-full bg-transparent text-sm outline-none placeholder:text-slate-400"
                style={{ color: 'var(--text-dark)' }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="rounded-lg p-1 transition hover:opacity-80"
                style={{ color: 'var(--text-muted)' }}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Remember Me */}
          <button
            type="button"
            onClick={() => setRememberMe((v) => !v)}
            className="flex items-center gap-2 text-xs font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            <span
              className="flex h-4 w-4 items-center justify-center rounded border transition"
              style={{
                background: rememberMe ? 'var(--primary)' : 'var(--input-bg)',
                borderColor: rememberMe ? 'var(--primary)' : 'var(--card-border)',
              }}
            >
              {rememberMe && <Check className="h-3 w-3 text-white" />}
            </span>
            <span>{t('rememberMe') || 'Remember Me'}</span>
          </button>

          {/* Gradient Login Button matching Mobile App */}
          <button
            type="submit"
            disabled={loading || googleLoading}
            className="flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-bold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60"
            style={{
              background: 'linear-gradient(90deg, #7C3AED 0%, #5B46F6 100%)',
            }}
          >
            <span>{loading ? t('checkingBtn') || 'Signing in...' : t('signInBtn') || 'Log In'}</span>
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
              <ArrowRight className="h-3 w-3 text-white" />
            </span>
          </button>
        </form>

        {/* Divider */}
        <div
          className="my-3.5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--text-subtle)' }}
        >
          <div className="h-px flex-1" style={{ background: 'var(--border-light)' }} />
          <span>{t('orContinueWith') || 'Or continue with'}</span>
          <div className="h-px flex-1" style={{ background: 'var(--border-light)' }} />
        </div>

        {/* Google SSO Button */}
        <button
          type="button"
          onClick={() => void handleGoogle()}
          disabled={googleLoading || loading}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold shadow-xs transition hover:opacity-95 disabled:opacity-60"
          style={{
            background: 'var(--input-bg)',
            borderColor: 'var(--card-border)',
            color: 'var(--text-dark)',
          }}
        >
          <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
            />
          </svg>
          <span>
            {googleLoading
              ? t('checkingBtn') || 'Connecting Google...'
              : t('continueWithGoogle') || 'Continue with Google'}
          </span>
        </button>

        {/* Apple Sign-In (Shown ONLY on Apple devices — hidden on Android/Windows browsers) */}
        {isAppleDevice && (
          <button
            type="button"
            onClick={() => void handleApple()}
            disabled={appleLoading || googleLoading || loading}
            className="mt-2.5 flex w-full items-center justify-center gap-2.5 rounded-2xl border py-2.5 text-sm font-bold shadow-xs transition hover:opacity-90 disabled:opacity-60"
            style={{
              background: '#000000',
              borderColor: '#000000',
              color: '#FFFFFF',
            }}
          >
            <AppleLogo size={18} />
            <span>{appleLoading ? 'Connecting Apple...' : 'Continue with Apple'}</span>
          </button>
        )}

        {/* Signup Link */}
        <p className="mt-3.5 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
          {t('dontHaveAccount') || "Don't have an account?"}{' '}
          <Link
            href="/signup"
            className="font-bold hover:underline"
            style={{ color: 'var(--primary-text)' }}
          >
            {t('createAccountBtn') || 'Create Account'}
          </Link>
        </p>
      </div>

      {/* Back to Chat Pill */}
      <Link
        href="/chat"
        className="mt-3 inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-bold shadow-sm transition hover:opacity-90"
        style={{
          background: 'var(--card-bg)',
          borderColor: 'var(--card-border)',
          color: 'var(--primary-text)',
        }}
      >
        <span
          className="flex h-4 w-4 items-center justify-center rounded-full"
          style={{ background: 'var(--pill-bg)' }}
        >
          <ArrowLeft className="h-3 w-3" style={{ color: 'var(--primary)' }} />
        </span>
        <span>{t('backToDashboard') || 'Back'}</span>
      </Link>
    </div>
  );
}

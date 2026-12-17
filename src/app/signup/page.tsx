'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  ShieldCheck,
  User,
} from 'lucide-react';
import { LegalPoliciesModal, LegalTab } from '@/components/LegalPoliciesView';
import { TranslationStrings } from '@/constants/i18n';
import { preloadAppleIdentityScript, useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePopup } from '@/context/PopupContext';
import { AppleLogo } from '@/components/AppleLogo';
import { getStoredPendingShareId } from '@/services/webStorage';

type GenderOption = 'Male' | 'Female' | 'Other';

const ROLE_OPTIONS: ReadonlyArray<{
  value: string;
  labelKey: keyof TranslationStrings;
}> = [
  { value: 'Student', labelKey: 'roleStudent' },
  { value: 'Developer / Engineer', labelKey: 'roleDeveloper' },
  { value: 'Founder / Entrepreneur', labelKey: 'roleFounder' },
  { value: 'Designer / Creative', labelKey: 'roleDesigner' },
  { value: 'Sales & Marketing', labelKey: 'roleSales' },
  { value: 'Business & Finance', labelKey: 'roleFinance' },
  { value: 'Researcher', labelKey: 'roleResearcher' },
  { value: 'Other', labelKey: 'roleOther' },
];

const GENDER_KEY_MAP: Record<GenderOption, keyof TranslationStrings> = {
  Male: 'male',
  Female: 'female',
  Other: 'other',
};

export default function SignupPage() {
  const router = useRouter();
  const {
    signup,
    verifyEmailOtp,
    resendEmailOtp,
    signInWithGoogle,
    googleLoading,
    signInWithApple,
    appleLoading,
  } = useAuth();
  const { t } = useLanguage();
  const { showPopup } = usePopup();

  const [step, setStep] = useState<'form' | 'verify'>('form');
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
  }, []);
  const [fullName, setFullName] = useState('');
  const [gender, setGender] = useState<GenderOption>('Male');
  const [role, setRole] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [legalModalTab, setLegalModalTab] = useState<LegalTab | null>(null);

  const [info, setInfo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    if (!fullName.trim() || !email.trim() || password.length < 6) {
      setError('Please enter your full name, valid email, and a password (6+ characters).');
      return;
    }
    if (!agreed) {
      setError('Please agree to the Terms of Service, Privacy Policy & Cookie Policy.');
      return;
    }
    setLoading(true);
    try {
      const res = await signup({
        name: fullName.trim(),
        email: email.trim(),
        password,
        gender,
        role: role || undefined,
      });
      if (res.requiresVerification) {
        setStep('verify');
        const sentMsg = res.message || `Verification code sent to ${email.trim()}`;
        setInfo(sentMsg);
        showPopup({
          type: 'info',
          title: t('verifyEmail') || 'Verification Code Sent',
          message: sentMsg,
        });
      } else {
        const pendingShare = getStoredPendingShareId();
        showPopup({
          type: 'success',
          title: t('successTitle') || 'Account Created',
          message: `${t('welcome') || 'Welcome'} — AISA™!`,
        });
        router.replace(
          pendingShare ? `/chat?shareId=${encodeURIComponent(pendingShare)}` : '/chat'
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!otpCode.trim()) {
      setError('Please enter the verification code from your email.');
      return;
    }
    setLoading(true);
    try {
      await verifyEmailOtp(email.trim(), otpCode.trim());
      const pendingShare = getStoredPendingShareId();
      showPopup({
        type: 'success',
        title: t('successTitle') || 'Account Verified',
        message: `${t('welcome') || 'Welcome'} — AISA™!`,
      });
      router.replace(
        pendingShare ? `/chat?shareId=${encodeURIComponent(pendingShare)}` : '/chat'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError(null);
    try {
      const msg = await resendEmailOtp(email.trim());
      setInfo(msg);
      showPopup({
        type: 'success',
        title: t('otpResentTitle') || 'OTP Resent',
        message: msg,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to resend code.');
    }
  };

  return (
    <div className="aisa-gradient-bg flex min-h-screen flex-col items-center justify-center px-4 py-3">
      <div
        className="w-full max-w-md rounded-3xl border p-5 shadow-xl sm:px-7 sm:py-5"
        style={{
          background: 'var(--modal-gradient)',
          borderColor: 'var(--card-border)',
        }}
      >
        <div className="mb-3 flex flex-col items-center text-center">
          <img
            src="/images/aisa-logo.png"
            alt="AISA™"
            className="mb-1.5 h-10 w-auto object-contain"
          />
          <h1
            className="text-lg font-extrabold tracking-widest"
            style={{ color: 'var(--text-dark)' }}
          >
            {step === 'form'
              ? t('createAccount') || 'CREATE ACCOUNT'
              : t('verifyEmail') || 'VERIFY EMAIL'}
          </h1>
          <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
            {step === 'form'
              ? t('joinCommunity') || 'Join the AISA™ community'
              : `${t('enterCodeSentTo') || 'Enter verification code sent to'} ${email.trim()}`}
          </p>
        </div>

        {error && (
          <div className="mb-3 rounded-xl border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs text-rose-700">
            {error}
          </div>
        )}

        {step === 'verify' ? (
          <form onSubmit={handleVerifyOtp} className="space-y-3.5">
            <div>
              <label
                className="mb-1 block text-xs font-bold"
                style={{ color: 'var(--text-dark)' }}
              >
                {t('verificationCodeLabel') || 'Verification Code'}
              </label>
              <div
                className="flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 shadow-xs"
                style={{ background: 'var(--input-bg)', borderColor: 'var(--card-border)' }}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
                >
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  placeholder={t('enter6DigitCode') || 'Enter 6-digit code'}
                  className="w-full bg-transparent text-sm tracking-widest outline-none"
                  style={{ color: 'var(--text-dark)' }}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl py-2.5 text-sm font-bold text-white shadow-lg transition hover:opacity-95"
              style={{
                background: 'linear-gradient(90deg, #7C3AED 0%, #5B46F6 100%)',
              }}
            >
              {loading
                ? t('checkingBtn') || 'Verifying...'
                : t('verifyAndContinue') || 'Verify & Continue'}
            </button>

            <div className="flex items-center justify-center gap-3 text-xs font-semibold text-[#5B46F6]">
              <button type="button" onClick={() => void handleResend()} className="hover:underline">
                {t('resendCode') || 'Resend Code'}
              </button>
              <span className="text-slate-400">•</span>
              <button
                type="button"
                onClick={() => setStep('form')}
                className="text-slate-500 hover:underline"
              >
                {t('editDetails') || 'Edit Details'}
              </button>
            </div>
          </form>
        ) : (
          <>
            <form onSubmit={handleSignup} className="space-y-2.5">
              <div className="w-full">
                {/* Full Name */}
                <div>
                  <label
                    className="mb-1 block text-[11px] font-bold uppercase tracking-wide"
                    style={{ color: 'var(--text-dark)' }}
                  >
                    {t('fullName') || 'Full Name'}
                  </label>
                  <div
                    className="flex items-center gap-2 rounded-2xl border px-2.5 py-1.5 shadow-xs"
                    style={{ background: 'var(--input-bg)', borderColor: 'var(--card-border)' }}
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
                      style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
                    >
                      <User className="h-3.5 w-3.5" />
                    </span>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={t('fullNamePlaceholder') || 'Enter your full name'}
                      className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400 sm:text-sm"
                      style={{ color: 'var(--text-dark)' }}
                    />
                  </div>
                </div>
              </div>

              {/* Gender */}
              <div>
                <label
                  className="mb-1 block text-[11px] font-bold uppercase tracking-wide"
                  style={{ color: 'var(--text-dark)' }}
                >
                  {t('gender') || 'Gender'}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['Male', 'Female', 'Other'] as GenderOption[]).map((opt) => {
                    const active = gender === opt;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setGender(opt)}
                        className="rounded-xl border py-1.5 text-xs font-bold transition"
                        style={{
                          background: active ? 'var(--primary)' : 'var(--input-bg)',
                          borderColor: active ? 'var(--primary)' : 'var(--card-border)',
                          color: active ? '#FFFFFF' : 'var(--text-muted)',
                        }}
                      >
                        {t(GENDER_KEY_MAP[opt]) || opt}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="w-full">
                {/* Email */}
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
                      className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400 sm:text-sm"
                      style={{ color: 'var(--text-dark)' }}
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label
                    className="mb-1 block text-[11px] font-bold uppercase tracking-wide"
                    style={{ color: 'var(--text-dark)' }}
                  >
                    {t('password') || 'Password'}
                  </label>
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
                      placeholder={
                        t('min6CharsPlaceholder') ||
                        t('securePasswordPlaceholder') ||
                        'Min 6 chars'
                      }
                      className="w-full bg-transparent text-xs outline-none placeholder:text-slate-400 sm:text-sm"
                      style={{ color: 'var(--text-dark)' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="rounded-lg p-1 transition hover:opacity-80"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </div>
              </div>

              {/* Terms Agreement */}
              <div className="flex items-center gap-2 pt-0.5">
                <button
                  type="button"
                  onClick={() => setAgreed((v) => !v)}
                  className="flex h-4 w-4 shrink-0 items-center justify-center rounded border transition"
                  style={{
                    background: agreed ? 'var(--primary)' : 'var(--input-bg)',
                    borderColor: agreed ? 'var(--primary)' : 'var(--card-border)',
                  }}
                >
                  {agreed && <Check className="h-3 w-3 text-white" />}
                </button>
                <span className="text-[11px] leading-tight" style={{ color: 'var(--text-muted)' }}>
                  {t('iAgreeTo') || 'I agree to the'}{' '}
                  <a
                    href="/terms"
                    onClick={(e) => {
                      e.preventDefault();
                      setLegalModalTab('terms');
                    }}
                    className="font-semibold underline"
                    style={{ color: 'var(--primary-text)' }}
                  >
                    {t('termsOfService') || 'Terms of Service'}
                  </a>
                  ,{' '}
                  <a
                    href="/privacy"
                    onClick={(e) => {
                      e.preventDefault();
                      setLegalModalTab('privacy');
                    }}
                    className="font-semibold underline"
                    style={{ color: 'var(--primary-text)' }}
                  >
                    {t('privacyPolicy') || 'Privacy Policy'}
                  </a>
                  , &amp;{' '}
                  <a
                    href="/cookies"
                    onClick={(e) => {
                      e.preventDefault();
                      setLegalModalTab('cookies');
                    }}
                    className="font-semibold underline"
                    style={{ color: 'var(--primary-text)' }}
                  >
                    {t('cookiePolicy') || 'Cookie Policy'}
                  </a>
                  .
                </span>
              </div>

              <button
                type="submit"
                disabled={loading || googleLoading}
                className="flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-sm font-bold text-white shadow-lg transition hover:opacity-95 disabled:opacity-60"
                style={{
                  background: 'linear-gradient(90deg, #7C3AED 0%, #5B46F6 100%)',
                }}
              >
                <span>
                  {loading
                    ? t('checkingBtn') || 'Creating account...'
                    : t('createAccountBtn') || 'Create Account'}
                </span>
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20">
                  <ArrowRight className="h-3 w-3 text-white" />
                </span>
              </button>
            </form>

            <div
              className="my-2.5 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: 'var(--text-subtle)' }}
            >
              <div className="h-px flex-1" style={{ background: 'var(--border-light)' }} />
              <span>{t('orContinueWith') || 'Or continue with'}</span>
              <div className="h-px flex-1" style={{ background: 'var(--border-light)' }} />
            </div>

            <button
              type="button"
              onClick={async () => {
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
                    pendingShare
                      ? `/chat?shareId=${encodeURIComponent(pendingShare)}`
                      : '/chat'
                  );
                } catch (err) {
                  setError(err instanceof Error ? err.message : 'Google Sign-In failed.');
                }
              }}
              disabled={googleLoading || loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl border px-4 py-2 text-xs font-bold shadow-xs transition hover:opacity-95"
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

            {isAppleDevice && (
              <button
                type="button"
                onClick={async () => {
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
                      pendingShare
                        ? `/chat?shareId=${encodeURIComponent(pendingShare)}`
                        : '/chat'
                    );
                  } catch (err) {
                    if (err instanceof Error && err.message === 'APPLE_CANCELLED') return;
                    setError(err instanceof Error ? err.message : 'Apple Sign-In failed.');
                  }
                }}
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
          </>
        )}

        <p className="mt-3 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
          {t('alreadyHaveAccount') || 'Already have an account?'}{' '}
          <Link
            href="/login"
            className="font-bold hover:underline"
            style={{ color: 'var(--primary-text)' }}
          >
            {t('signIn') || 'Sign In'}
          </Link>
        </p>
      </div>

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

      <LegalPoliciesModal
        open={legalModalTab !== null}
        initialTab={legalModalTab ?? 'privacy'}
        onClose={() => setLegalModalTab(null)}
      />
    </div>
  );
}

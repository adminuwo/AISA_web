'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Eye, EyeOff, KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePopup } from '@/context/PopupContext';

export default function ResetPasswordPage() {
  const router = useRouter();
  const { forgotPassword, resetPasswordWithOtp } = useAuth();
  const { t } = useLanguage();
  const { showPopup } = usePopup();

  const [step, setStep] = useState<'request' | 'verify'>('request');
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);
    try {
      const msg = await forgotPassword(email);
      setInfo(msg);
      setStep('verify');
      showPopup({
        type: 'success',
        title: t('otpResentTitle') || 'OTP Sent',
        message: msg,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send reset code.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const msg = await resetPasswordWithOtp({ email, otp, newPassword });
      setInfo(msg);
      showPopup({
        type: 'success',
        title: t('successTitle') || 'Password Reset Successful',
        message: msg || 'Your password has been updated. Please sign in.',
      });
      router.replace('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="aisa-gradient-bg flex min-h-screen flex-col items-center justify-center px-4 py-10">
      <div
        className="w-full max-w-md rounded-3xl border p-6 shadow-xl sm:p-8"
        style={{
          background: 'var(--modal-gradient)',
          borderColor: 'var(--card-border)',
        }}
      >
        <div className="mb-5 text-center">
          <img
            src="/images/aisa-logo.png"
            alt="AISA™"
            className="mx-auto mb-3 h-12 w-auto object-contain"
          />
          <h1
            className="text-xl font-extrabold tracking-wide uppercase"
            style={{ color: 'var(--text-dark)' }}
          >
            {t('resetPassword') || 'RESET PASSWORD'}
          </h1>
          <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
            {step === 'request'
              ? t('resetPasswordPrompt') || 'Enter your account email to receive a reset OTP.'
              : `${t('resetOtpSentPrefix') || 'We sent a 6-digit code to'} ${email}. ${
                  t('resetOtpSentInstruction') || ''
                }`}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequestOtp} className="space-y-4">
            <div
              className="flex items-center gap-2 rounded-2xl border px-2.5 py-2 shadow-xs"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--card-border)' }}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
              >
                <Mail className="h-4 w-4" />
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('enterYourEmail') || 'name@example.com'}
                className="w-full bg-transparent text-sm outline-none"
                style={{ color: 'var(--text-dark)' }}
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl py-3 text-sm font-bold text-white shadow-lg"
              style={{
                background: 'linear-gradient(90deg, #7C3AED 0%, #5B46F6 100%)',
              }}
            >
              {loading ? t('checkingBtn') || 'Sending OTP...' : t('sendOtpCode') || 'Send OTP Code'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div
              className="flex items-center gap-2 rounded-2xl border px-2.5 py-2 shadow-xs"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--card-border)' }}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
              >
                <ShieldCheck className="h-4 w-4" />
              </span>
              <input
                type="text"
                required
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder={t('enterVerificationCode') || 'Enter Verification Code'}
                className="w-full bg-transparent text-sm outline-none"
                style={{ color: 'var(--text-dark)' }}
              />
            </div>
            <div
              className="flex items-center gap-2 rounded-2xl border px-2.5 py-2 shadow-xs"
              style={{ background: 'var(--input-bg)', borderColor: 'var(--card-border)' }}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
              >
                <KeyRound className="h-4 w-4" />
              </span>
              <input
                type={showNewPassword ? 'text' : 'password'}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t('enterNewPasswordPlaceholder') || 'New password (min 6 chars)'}
                className="w-full bg-transparent text-sm outline-none"
                style={{ color: 'var(--text-dark)' }}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((v) => !v)}
                className="p-1 transition hover:opacity-80"
                style={{ color: 'var(--text-muted)' }}
                aria-label={showNewPassword ? 'Hide password' : 'Show password'}
              >
                {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl py-3 text-sm font-bold text-white shadow-lg"
              style={{
                background: 'linear-gradient(90deg, #7C3AED 0%, #5B46F6 100%)',
              }}
            >
              {loading
                ? t('checkingBtn') || 'Updating...'
                : t('updatePasswordBtn') || 'Update Password'}
            </button>
          </form>
        )}
      </div>

      <Link
        href="/chat"
        className="mt-6 inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold shadow-sm transition hover:opacity-90"
        style={{
          background: 'var(--card-bg)',
          borderColor: 'var(--card-border)',
          color: 'var(--primary-text)',
        }}
      >
        <span
          className="flex h-5 w-5 items-center justify-center rounded-full"
          style={{ background: 'var(--pill-bg)' }}
        >
          <ArrowLeft className="h-3 w-3" style={{ color: 'var(--primary)' }} />
        </span>
        <span>{t('backToDashboard') || 'Back'}</span>
      </Link>
    </div>
  );
}

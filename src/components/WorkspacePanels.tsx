'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { trackWebConversion, trackWebEvent, useWebPaidPageVisit } from '@/lib/firebaseTelemetry';
import {
  Activity,
  ArrowLeft,
  Brain,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Crown,
  Diamond,
  Eye,
  EyeOff,
  Globe,
  HelpCircle,
  Info,
  KeyRound,
  Languages,
  Laptop,
  Layers,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Palette,
  Play,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { AboutAisaView } from '@/components/AboutAisaView';
import { DEFAULT_HELP_FAQS, HelpClient } from '@/components/HelpClient';
import { LegalPoliciesView } from '@/components/LegalPoliciesView';
import { ToggleSwitch } from '@/components/ToggleSwitch';
import { UserAvatar } from '@/components/UserAvatar';
import { COUNTRY_REGIONS } from '@/constants/i18n';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { AiProfileSettingsCard } from '@/components/AiProfileSettingsCard';
import { usePopup } from '@/context/PopupContext';
import { AppThemeName, useTheme } from '@/context/ThemeContext';
import { voiceApi } from '@/services/aiMallApi';
import {
  BillingCycle,
  BillingPlansResponse,
  PaymentHistoryItem,
  PlanCatalogItem,
  createRazorpayOrder,
  getBillingHistory,
  getBillingPlans,
  loadRazorpayCheckoutScript,
  verifyRazorpayPayment,
} from '@/services/billingApi';
import {
  ActiveDeviceSession,
  UserMemoryItem,
  addUserMemory,
  changeMyPassword,
  clearUserMemories,
  deleteMyAccount,
  deleteUserMemory,
  getActiveSessions,
  getUserMemories,
  getUserProfile,
  revokeDeviceSession,
  updatePersonalizations,
  updateUserProfile,
  uploadUserAvatar,
} from '@/services/userWorkspaceApi';
import {
  AISA_NEURAL_VOICES,
  VOICE_PITCH_OPTIONS,
  VOICE_PRESETS,
  VOICE_SPEED_OPTIONS,
  getNeuralVoiceById,
  getSamplePhraseForLanguage,
} from '@/utils/voiceSettings';
import { pickFileWithSafeStartDir } from '@/utils/webFilePicker';

export const AISA_PLANS = [
  {
    id: 'free',
    name: 'AISA™ Free',
    price: '₹0 / month',
    desc: 'Daily discovery & habit building with AISA™ multilingual AI.',
    icon: Sparkles,
    highlight: false,
    features: [
      '10 AI chats every day (resets daily)',
      '2 PDF / document / image uploads per month',
      '2 mins Live Voice & neural audio per month (Ananya voice)',
      '5 cross-chat Saved Memories',
      'Access to free AI-MALL Marketplace agents',
    ],
    ctaLabel: 'Start Using Free',
    ctaHref: '/chat',
  },
  {
    id: 'plus',
    name: 'AISA™ Plus',
    price: '₹99 / month',
    desc: 'Students, creators & everyday users who want unlimited* chats and neural voice.',
    icon: Crown,
    highlight: true,
    features: [
      'Unlimited* AI text chats in 19+ languages',
      '20 PDF / document / image uploads per month',
      '15 mins Voice Pool / month (Live Voice + Speaker + Mic)',
      'All 10 Hindi, Hinglish & Indian/Global neural voices',
      '25 Saved Memories + 50-Chat Past History recall',
    ],
    ctaLabel: 'Upgrade to Plus — ₹99/mo',
    ctaHref: '/plans',
  },
  {
    id: 'pro',
    name: 'AISA™ Pro',
    price: '₹299 / month',
    desc: 'Power users, developers & founders needing heavy uploads, 90m voice & all agents.',
    icon: Diamond,
    highlight: false,
    features: [
      'Unlimited* Priority AI chats in 19+ languages',
      '100 PDF / document / image uploads per month (5× Plus)',
      '90 mins Voice Pool / month (6× Plus)',
      'All 10 Hindi, Hinglish & Indian/Global neural voices',
      '50 Saved Memories + full access to all 145 AI-MALL agents',
    ],
    ctaLabel: 'Go Pro — ₹299/mo',
    ctaHref: '/plans',
  },
];

const FALLBACK_CATALOG: PlanCatalogItem[] = [
  {
    id: 'free',
    name: 'AISA™ Free',
    badge: '',
    tagline: 'Daily discovery & habit building',
    monthlyPriceInr: 0,
    yearlyPriceInr: 0,
    originalMonthlyPriceInr: 0,
    limits: {
      dailyChats: 10,
      unlimitedLabel: false,
      monthlyUploads: 2,
      monthlyVoiceMinutes: 2,
      maxMemories: 5,
      pastChatsEnabled: false,
      voiceCount: 1,
      premiumAgents: false,
    },
    features: AISA_PLANS[0].features,
  },
  {
    id: 'plus',
    name: 'AISA™ Plus',
    badge: 'Most Popular',
    tagline: 'Students, creators & everyday users',
    monthlyPriceInr: 99,
    yearlyPriceInr: 999,
    originalMonthlyPriceInr: 199,
    limits: {
      dailyChats: 100,
      unlimitedLabel: true,
      monthlyUploads: 20,
      monthlyVoiceMinutes: 15,
      maxMemories: 25,
      pastChatsEnabled: true,
      voiceCount: 10,
      premiumAgents: false,
    },
    features: AISA_PLANS[1].features,
  },
  {
    id: 'pro',
    name: 'AISA™ Pro',
    badge: 'Best Value',
    tagline: 'Power users, developers & founders',
    monthlyPriceInr: 299,
    yearlyPriceInr: 2999,
    originalMonthlyPriceInr: 499,
    limits: {
      dailyChats: 300,
      unlimitedLabel: true,
      monthlyUploads: 100,
      monthlyVoiceMinutes: 90,
      maxMemories: 50,
      pastChatsEnabled: true,
      voiceCount: 10,
      premiumAgents: true,
    },
    features: AISA_PLANS[2].features,
  },
];

function formatVoiceMins(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) return `${safe}s`;
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return rem > 0 ? `${mins}m ${rem}s` : `${mins}m`;
}

function formatInr(amount: number): string {
  const safe = Math.max(0, Number(amount) || 0);
  return Number.isInteger(safe)
    ? safe.toLocaleString('en-IN')
    : safe.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function withGstTotal(baseInr: number, providedTotal?: number): number {
  if (typeof providedTotal === 'number' && providedTotal > 0) return providedTotal;
  return Number((Math.round(baseInr * 118) / 100).toFixed(2));
}

export function PlansPanel({ onClose }: { onClose?: () => void }) {
  const router = useRouter();
  const { t } = useLanguage();
  const { user, isAuthenticated, updateLocalUser } = useAuth();
  const { showPopup } = usePopup();

  const [billingCycle, setBillingCycle] = useState<BillingCycle>('monthly');
  const [billingData, setBillingData] = useState<BillingPlansResponse | null>(null);
  const [history, setHistory] = useState<PaymentHistoryItem[]>([]);
  const [payingItemId, setPayingItemId] = useState<string | null>(null);

  const telemetryUser = user as { id?: string; _id?: string; email?: string } | null;
  useWebPaidPageVisit(
    true,
    { page_path: '/plans' },
    telemetryUser?.id || telemetryUser?._id || telemetryUser?.email
  );

  const loadBilling = useCallback(async () => {
    try {
      const [data, payments] = await Promise.all([
        getBillingPlans(),
        isAuthenticated ? getBillingHistory().catch(() => []) : Promise.resolve([]),
      ]);
      setBillingData(data);
      setHistory(payments);
      if (data.current?.planId && data.current.planId !== (user?.plan || 'free').toLowerCase()) {
        updateLocalUser({ plan: data.current.planId });
      }
    } catch {
      // Fall back to static catalog seamlessly
    }
  }, [isAuthenticated, updateLocalUser, user?.plan]);

  useEffect(() => {
    void loadBilling();
  }, [loadBilling, isAuthenticated]);

  const plans = billingData?.plans?.length ? billingData.plans : FALLBACK_CATALOG;
  const usage = billingData?.current || null;
  const rawPlan = (usage?.planId || user?.plan || 'free').toLowerCase();
  const activePlanId: 'free' | 'plus' | 'pro' =
    rawPlan === 'plus' || rawPlan === 'starter'
      ? 'plus'
      : rawPlan === 'pro' || rawPlan === 'quantum' || rawPlan === 'team'
        ? 'pro'
        : 'free';

  const handleCheckout = async (itemId: 'plus' | 'pro' | 'voice_topup_30') => {
    if (!isAuthenticated) {
      showPopup({
        type: 'info',
        title: 'Sign in to Upgrade',
        message: 'Please sign in to your AISA™ account to upgrade or buy a Voice Top-Up.',
      });
      onClose?.();
      router.push('/login');
      return;
    }

    setPayingItemId(itemId);
    trackWebEvent('begin_checkout', {
      currency: 'INR',
      plan_id: itemId,
      billing_cycle: billingCycle,
      payment_provider: 'razorpay',
    });
    try {
      const order = await createRazorpayOrder(itemId, billingCycle);
      const loaded = await loadRazorpayCheckoutScript();
      if (!loaded || !window.Razorpay) {
        throw new Error('Could not load Razorpay checkout. Please check your internet connection.');
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: order.name,
        description: order.description,
        ...(order.logoUrl ? { image: order.logoUrl } : {}),
        order_id: order.orderId,
        prefill: order.prefill,
        theme: { color: '#5555FF' },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          try {
            const verified = await verifyRazorpayPayment({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            updateLocalUser({ plan: verified.plan });
            await loadBilling();
            trackWebEvent('purchase', {
              transaction_id: response.razorpay_payment_id || order.orderId,
              currency: 'INR',
              value: order.amountInr ?? 0,
              plan_id: itemId,
              billing_cycle: billingCycle,
              payment_provider: 'razorpay',
            });
            trackWebConversion({
              eventType: 'purchase',
              amount: order.amountInr ?? 0,
              currency: order.currency || 'INR',
              orderId: response.razorpay_payment_id || order.orderId,
              email: user?.email,
              name: user?.name,
              planId: itemId,
              billingCycle,
            });
            showPopup({
              type: 'success',
              title: itemId === 'voice_topup_30' ? 'Voice Top-Up Added!' : 'Plan Upgraded!',
              message:
                itemId === 'voice_topup_30'
                  ? '30 extra voice minutes have been credited to your account (never expires).'
                  : `Welcome to ${verified.usageSummary.planName}! Your upgraded limits are active right now.`,
            });
          } catch (verifyErr) {
            showPopup({
              type: 'error',
              title: 'Verification Pending',
              message:
                verifyErr instanceof Error
                  ? verifyErr.message
                  : 'Payment received — refreshing your account status shortly.',
            });
          } finally {
            setPayingItemId(null);
          }
        },
        modal: {
          ondismiss: () => {
            setPayingItemId(null);
          },
        },
      });
      rzp.open();
    } catch (err) {
      setPayingItemId(null);
      showPopup({
        type: 'error',
        title: 'Checkout Unavailable',
        message:
          err instanceof Error
            ? err.message
            : 'Unable to start Razorpay checkout right now. Please try again.',
      });
    }
  };

  const iconMap = {
    free: Sparkles,
    plus: Crown,
    pro: Diamond,
  } as const;

  const voiceTotalBudget = usage
    ? usage.monthlyVoiceSecondsLimit + usage.bonusVoiceSeconds
    : 120;
  const chatPct = usage
    ? Math.min(100, Math.round((usage.dailyChatCount / Math.max(1, usage.dailyChatLimit)) * 100))
    : 0;
  const uploadPct = usage
    ? Math.min(
        100,
        Math.round((usage.monthlyUploadCount / Math.max(1, usage.monthlyUploadLimit)) * 100)
      )
    : 0;
  const voiceUsedPct = usage
    ? Math.min(
        100,
        Math.round((usage.monthlyVoiceSecondsUsed / Math.max(1, voiceTotalBudget)) * 100)
      )
    : 0;

  return (
    <div className="space-y-5">
      <div className="relative flex items-center justify-center">
        {/* Monthly / Yearly Toggle */}
        <div
          className="mt-4 inline-flex items-center rounded-full p-1"
          style={{
            background: 'var(--pill-bg)',
            border: '1px solid var(--border-light)',
          }}
        >
          <button
            type="button"
            onClick={() => setBillingCycle('monthly')}
            className="rounded-full px-4 py-1.5 text-xs font-bold transition"
            style={
              billingCycle === 'monthly'
                ? { background: 'var(--primary)', color: '#FFFFFF' }
                : { color: 'var(--text-dark)' }
            }
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle('yearly')}
            className="flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition"
            style={
              billingCycle === 'yearly'
                ? { background: 'var(--primary)', color: '#FFFFFF' }
                : { color: 'var(--text-dark)' }
            }
          >
            <span>Yearly</span>
            <span
              className="rounded-full px-1.5 py-0.5 text-[10px] font-extrabold"
              style={
                billingCycle === 'yearly'
                  ? { background: 'rgba(255,255,255,0.22)', color: '#FFFFFF' }
                  : { background: 'var(--primary)', color: '#FFFFFF' }
              }
            >
              Save 16%
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            document.getElementById('payment-history-section')?.scrollIntoView({ behavior: 'smooth' });
          }}
          title="Payment History"
          aria-label="Payment History"
          className="absolute right-0 top-1/2 -translate-y-1/2 rounded-full border px-2.5 py-1.5 text-[11px] font-bold transition hover:opacity-80"
          style={{
            background: 'var(--card-bg)',
            borderColor: 'var(--border-light)',
            color: 'var(--primary-text)',
          }}
        >
          History
        </button>
      </div>

      {/* Live Usage Meters for Signed-In Users */}
      {isAuthenticated && usage ? (
        <div
          id="payment-history-section"
          className="aisa-card rounded-3xl p-4 sm:p-5"
          style={{ borderColor: 'var(--border-light)' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: 'var(--primary-text)' }}>
                Your Current Plan · {usage.planName}
              </p>
              {usage.expiresAt && activePlanId !== 'free' ? (
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Active until{' '}
                  {new Date(usage.expiresAt).toLocaleDateString('en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })}
                </p>
              ) : (
                <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Daily chat allowance resets every midnight (IST)
                </p>
              )}
            </div>
            {usage.bonusVoiceSeconds > 0 ? (
              <span
                className="rounded-full px-3 py-1 text-[11px] font-bold"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
              >
                +{formatVoiceMins(usage.bonusVoiceSeconds)} Bonus Voice
              </span>
            ) : null}
          </div>

          <div className="mt-3.5 grid gap-3 sm:grid-cols-3">
            <div>
              <div className="flex justify-between text-[11px] font-semibold" style={{ color: 'var(--text-dark)' }}>
                <span>Daily Chats</span>
                <span>
                  {activePlanId === 'free'
                    ? `${usage.dailyChatCount} / ${usage.dailyChatLimit}`
                    : `${usage.dailyChatCount} used (Unlimited*)`}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full" style={{ background: 'var(--pill-bg)' }}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${chatPct}%`, background: 'var(--primary)' }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-semibold" style={{ color: 'var(--text-dark)' }}>
                <span>Monthly Uploads</span>
                <span>
                  {usage.monthlyUploadCount} / {usage.monthlyUploadLimit}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full" style={{ background: 'var(--pill-bg)' }}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${uploadPct}%`, background: 'var(--primary)' }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] font-semibold" style={{ color: 'var(--text-dark)' }}>
                <span>Voice Pool Left</span>
                <span>
                  {formatVoiceMins(usage.voiceSecondsRemaining)} / {formatVoiceMins(voiceTotalBudget)}
                </span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full" style={{ background: 'var(--pill-bg)' }}>
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${100 - voiceUsedPct}%`, background: '#10B981' }}
                />
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* 3 Plan Cards: Free, Plus (₹99), Pro (₹299) */}
      <div className="grid gap-4 md:grid-cols-3">
        {plans.map((plan) => {
          const Icon = iconMap[plan.id] || Sparkles;
          const isCurrent = activePlanId === plan.id;
          const isHighlighted = plan.id === 'plus';
          const priceAmount =
            billingCycle === 'yearly' ? plan.yearlyPriceInr : plan.monthlyPriceInr;
          const totalPayable =
            plan.id === 'free'
              ? 0
              : withGstTotal(
                  priceAmount,
                  billingCycle === 'yearly' ? plan.yearlyTotalInr : plan.monthlyTotalInr
                );
          const isBusy = payingItemId === plan.id;

          return (
            <article
              key={plan.id}
              className="aisa-card flex flex-col justify-between rounded-3xl p-5"
              style={
                isHighlighted || isCurrent
                  ? {
                      borderColor: 'var(--primary)',
                      borderWidth: isHighlighted ? '2px' : '1.5px',
                    }
                  : undefined
              }
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-2xl"
                    style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="flex items-center gap-1.5">
                    {plan.badge ? (
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                        style={{
                          background: isHighlighted ? 'var(--primary)' : 'var(--pill-bg)',
                          color: isHighlighted ? '#FFFFFF' : 'var(--primary-text)',
                        }}
                      >
                        {plan.badge}
                      </span>
                    ) : null}
                    {isCurrent ? (
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                        style={{ background: '#10B981', color: '#FFFFFF' }}
                      >
                        {t('activePlanBadge') || 'ACTIVE'}
                      </span>
                    ) : null}
                  </div>
                </div>

                <h3 className="mt-3.5 text-lg font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {plan.name}
                </h3>

                <div className="mt-1 flex items-baseline gap-2">
                  {plan.id !== 'free' && billingCycle === 'monthly' && plan.originalMonthlyPriceInr > 0 ? (
                    <span
                      className="text-xs font-semibold line-through"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      ₹{plan.originalMonthlyPriceInr}
                    </span>
                  ) : null}
                  <span className="text-2xl font-black" style={{ color: 'var(--primary-text)' }}>
                    ₹{priceAmount.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {plan.id === 'free'
                      ? '/ forever'
                      : billingCycle === 'yearly'
                        ? '/ year'
                        : '/ month'}
                  </span>
                </div>

                {plan.id !== 'free' ? (
                  <p className="mt-1 text-[11px] font-semibold" style={{ color: '#10B981' }}>
                    + 18% GST · Total Payable: ₹{formatInr(totalPayable)}
                  </p>
                ) : null}

                {plan.id !== 'free' && billingCycle === 'yearly' ? (
                  <p className="mt-0.5 text-[11px] font-semibold" style={{ color: 'var(--primary-text)' }}>
                    Just ₹{Math.round(plan.yearlyPriceInr / 12)}/mo base · 2 months free
                  </p>
                ) : null}

                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {plan.tagline}
                </p>

                <ul
                  className="mt-4 space-y-2 border-t pt-4"
                  style={{ borderColor: 'var(--border-light)' }}
                >
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2 text-xs"
                      style={{ color: 'var(--text-dark)' }}
                    >
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--primary)' }}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {plan.id === 'free' ? (
                <button
                  type="button"
                  onClick={() => {
                    if (onClose) onClose();
                    else router.push('/chat');
                  }}
                  className="mt-5 block w-full rounded-2xl py-2.5 text-center text-xs font-bold transition hover:opacity-95"
                  style={
                    isCurrent
                      ? { background: 'var(--pill-bg)', color: 'var(--primary-text)' }
                      : { background: 'var(--primary)', color: '#FFFFFF' }
                  }
                >
                  {isCurrent ? t('currentPlanBadge') || 'CURRENT PLAN' : 'Continue with Free'}
                </button>
              ) : (
                <button
                  type="button"
                  disabled={Boolean(payingItemId)}
                  onClick={() => void handleCheckout(plan.id as 'plus' | 'pro')}
                  className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl py-2.5 text-center text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
                  style={{ background: 'var(--primary)' }}
                >
                  {isBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  <span>
                    {isBusy
                      ? 'Opening Razorpay...'
                      : isCurrent
                        ? `Extend ${plan.name} — ₹${formatInr(totalPayable)}`
                        : `Upgrade to ${plan.name.replace('AISA™ ', '')} — ₹${formatInr(totalPayable)}`}
                  </span>
                </button>
              )}
            </article>
          );
        })}
      </div>

      {/* Optional Voice Top-Up Add-On Card (₹49 for +30 mins, never expires) */}
      <div
        className="aisa-card flex flex-col items-start justify-between gap-4 rounded-3xl p-5 sm:flex-row sm:items-center"
        style={{ borderColor: 'var(--border-light)' }}
      >
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
          >
            <Volume2 className="h-5 w-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-extrabold" style={{ color: 'var(--text-dark)' }}>
                {billingData?.voiceTopup?.name || 'Voice Top-Up (+30 Mins)'}
              </h3>
              <span
                className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
              >
                Never Expires
              </span>
            </div>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              {billingData?.voiceTopup?.description ||
                'Need extra Live Voice, Speaker TTS or Mic minutes? Add 30 extra minutes anytime for ₹49 + 18% GST.'}
            </p>
            <p className="mt-1 text-[11px] font-semibold" style={{ color: '#10B981' }}>
              ₹{billingData?.voiceTopup?.priceInr || 49} + 18% GST · Total Payable: ₹
              {formatInr(
                withGstTotal(
                  billingData?.voiceTopup?.priceInr || 49,
                  billingData?.voiceTopup?.totalInr
                )
              )}
            </p>
          </div>
        </div>
        <button
          type="button"
          disabled={Boolean(payingItemId)}
          onClick={() => void handleCheckout('voice_topup_30')}
          className="flex w-full shrink-0 items-center justify-center gap-2 rounded-2xl px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60 sm:w-auto"
          style={{ background: 'var(--primary)' }}
        >
          {payingItemId === 'voice_topup_30' ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : null}
          <span>
            {payingItemId === 'voice_topup_30'
              ? 'Opening Razorpay...'
              : `Buy +30 Mins — ₹${formatInr(
                  withGstTotal(
                    billingData?.voiceTopup?.priceInr || 49,
                    billingData?.voiceTopup?.totalInr
                  )
                )}`}
          </span>
        </button>
      </div>

      {/* Payment History & Receipts */}
      {isAuthenticated && history.length > 0 ? (
        <div
          id="payment-history-section"
          className="aisa-card rounded-3xl p-4 sm:p-5"
          style={{ borderColor: 'var(--border-light)' }}
        >
          <h3 className="text-sm font-extrabold" style={{ color: 'var(--text-dark)' }}>
            Payment History &amp; Receipts
          </h3>
          <div className="mt-3 divide-y" style={{ borderColor: 'var(--border-light)' }}>
            {history.slice(0, 6).map((item) => {
              const statusColor =
                item.status === 'paid'
                  ? '#10B981'
                  : item.status === 'refunded'
                    ? '#D97706'
                    : item.status === 'failed'
                      ? '#EF4444'
                      : 'var(--text-muted)';
              const statusLabel =
                item.status === 'paid'
                  ? 'Paid'
                  : item.status === 'refunded'
                    ? 'Refunded'
                    : item.status === 'failed'
                      ? 'Failed'
                      : 'Pending';
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-bold" style={{ color: 'var(--text-dark)' }}>
                      {item.itemName || `AISA™ ${item.planId.toUpperCase()}`}
                    </p>
                    <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {item.invoiceNumber ? `${item.invoiceNumber} · ` : ''}
                      {new Date(item.paidAt || item.createdAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-extrabold" style={{ color: 'var(--text-dark)' }}>
                      ₹{item.amountInr.toLocaleString('en-IN')}
                    </span>
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase"
                      style={{
                        background: 'var(--pill-bg)',
                        color: statusColor,
                      }}
                    >
                      {statusLabel}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      <p className="text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
        *Base prices exclude 18% GST (total payable shown above). Unlimited text chats include Fair Usage protection (Plus: 100/day, Pro: 300/day). UPI, Cards &amp; NetBanking secured by Razorpay.
      </p>
    </div>
  );
}

/**
 * Full Mobile-Style Profile & Settings workspace (Hero Profile + Account Security
 * + Country/Language/Voice + Preferences). Used inside the enlarged Settings Modal
 * and on the /profile route.
 */
export function SettingsPanel({
  onClose,
  onSubModalChange,
}: {
  onClose?: () => void;
  onSubModalChange?: (open: boolean) => void;
}) {
  const router = useRouter();
  const { user, isAuthenticated, isBootstrapping, logout, updateLocalUser, forgotPassword, resetPasswordWithOtp } = useAuth();
  const [resetStep, setResetStep] = useState<'email' | 'otp'>('email');
  const [resetEmailVal, setResetEmailVal] = useState('');
  const { themeName, setThemeName } = useTheme();
  const { showPopup } = usePopup();
  const {
    country,
    language,
    regionalLanguages,
    allLanguages,
    voicePref,
    setVoicePref,
    setCountryByCode,
    setLanguageByCode,
    t,
  } = useLanguage();

  const [name, setName] = useState(user?.name || '');
  const [sessions, setSessions] = useState<ActiveDeviceSession[]>([]);
  const [saveHistory, setSaveHistory] = useState(
    user?.personalizations?.saveHistory !== false
  );
  const [memoryEnabled, setMemoryEnabled] = useState(
    user?.personalizations?.memoryEnabled !== false
  );
  const [referenceChatHistory, setReferenceChatHistory] = useState(
    user?.personalizations?.referenceChatHistory !== false
  );
  const [memories, setMemories] = useState<UserMemoryItem[]>([]);
  const [newMemoryText, setNewMemoryText] = useState('');
  const [memoryLoading, setMemoryLoading] = useState(false);
  const [memorySaving, setMemorySaving] = useState(false);

  // Accordion panels matching mobile app's expandable/modal rows
  const [openSection, setOpenSection] = useState<
    'password' | 'reset-password' | 'devices' | 'country' | 'language' | 'voice' | 'theme' | 'memories' | null
  >(null);
  const [countrySearch, setCountrySearch] = useState('');
  const [showAllLangs, setShowAllLangs] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [infoModal, setInfoModal] = useState<'privacy' | 'help' | 'about' | null>(null);
  const [privacyTab, setPrivacyTab] = useState<'privacy' | 'terms' | 'cookies'>('privacy');
  const hydratedRef = useRef(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onSubModalChange?.(Boolean(infoModal));
    return () => {
      onSubModalChange?.(false);
    };
  }, [infoModal, onSubModalChange]);

  useEffect(() => {
    if (!infoModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation();
        setInfoModal(null);
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [infoModal]);

  const hydrate = useCallback(async () => {
    if (!isAuthenticated || hydratedRef.current) return;
    hydratedRef.current = true;
    try {
      const [profile, deviceList, memoryRes] = await Promise.all([
        getUserProfile(),
        getActiveSessions(),
        getUserMemories().catch(() => null),
      ]);
      if (profile.name) setName(profile.name);
      if (profile.personalizations) {
        setSaveHistory(profile.personalizations.saveHistory !== false);
        setMemoryEnabled(profile.personalizations.memoryEnabled !== false);
        setReferenceChatHistory(profile.personalizations.referenceChatHistory !== false);
        if (typeof profile.personalizations.voiceId === 'string' && profile.personalizations.voiceId.trim()) {
          setVoicePref({ voiceIdentifier: profile.personalizations.voiceId.trim().toLowerCase() });
        }
      }
      if (memoryRes) {
        setMemories(memoryRes.memories);
        setMemoryEnabled(memoryRes.memoryEnabled);
      }
      updateLocalUser({
        name: profile.name,
        avatar: profile.avatar,
        personalizations: profile.personalizations,
      });
      setSessions(deviceList);
    } catch {
      hydratedRef.current = false;
    }
  }, [isAuthenticated, updateLocalUser]);

  const refreshMemories = useCallback(async () => {
    if (!isAuthenticated) return;
    setMemoryLoading(true);
    try {
      const res = await getUserMemories();
      setMemories(res.memories);
      setMemoryEnabled(res.memoryEnabled);
    } catch {
      // Ignore transient errors
    } finally {
      setMemoryLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    setSaveHistory(user?.personalizations?.saveHistory !== false);
    setMemoryEnabled(user?.personalizations?.memoryEnabled !== false);
    setReferenceChatHistory(user?.personalizations?.referenceChatHistory !== false);
  }, [
    user?.personalizations?.saveHistory,
    user?.personalizations?.memoryEnabled,
    user?.personalizations?.referenceChatHistory,
  ]);

  const toggleSection = (key: typeof openSection) => {
    setOpenSection((prev) => {
      const next = prev === key ? null : key;
      if (next === 'memories' && isAuthenticated) {
        void refreshMemories();
      }
      return next;
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await updateUserProfile({ name: name.trim() });
      updateLocalUser({ name: name.trim() });
      const msg = t('displayNameSavedMsg') || 'Your display name has been updated.';
      setStatusMsg(msg);
      showPopup({
        type: 'success',
        title: t('savedTitle') || 'Saved',
        message: msg,
      });
    } catch (err) {
      const failMsg = err instanceof Error ? err.message : 'Failed to update profile.';
      setErrorMsg(failMsg);
      showPopup({
        type: 'error',
        title: 'Update Failed',
        message: failMsg,
      });
    } finally {
      setSaving(false);
    }
  };

  const processAvatarFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = String(reader.result || '');
        const url = await uploadUserAvatar(base64);
        updateLocalUser({ avatar: url });
        setStatusMsg('Profile photo updated.');
        showPopup({
          type: 'success',
          title: 'Profile Photo Updated',
          message: 'Your profile picture has been updated successfully.',
        });
      } catch (err) {
        const failMsg = err instanceof Error ? err.message : 'Avatar upload failed.';
        setErrorMsg(failMsg);
        showPopup({
          type: 'error',
          title: 'Upload Failed',
          message: failMsg,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    processAvatarFile(file);
  };

  const handleAvatarButtonClick = async () => {
    const picked = await pickFileWithSafeStartDir('image');
    if (picked === 'fallback') {
      avatarInputRef.current?.click();
    } else if (picked) {
      processAvatarFile(picked);
    }
  };

  const handleThemeSelect = async (next: AppThemeName) => {
    setThemeName(next);
    if (isAuthenticated) {
      const nextP = { ...(user?.personalizations || {}), theme: next };
      updateLocalUser({ personalizations: nextP });
      try {
        await updatePersonalizations(nextP);
      } catch {
        // Ignore
      }
    }
  };

  const handleToggleHistory = async () => {
    const nextVal = !saveHistory;
    setSaveHistory(nextVal);
    if (!isAuthenticated) return;
    const nextP = { ...(user?.personalizations || {}), saveHistory: nextVal };
    updateLocalUser({ personalizations: nextP });
    try {
      await updatePersonalizations(nextP);
    } catch {
      // Ignore
    }
  };

  const handleToggleMemoryEnabled = async () => {
    const nextVal = !memoryEnabled;
    setMemoryEnabled(nextVal);
    if (!isAuthenticated) return;
    const nextP = { ...(user?.personalizations || {}), memoryEnabled: nextVal };
    updateLocalUser({ personalizations: nextP });
    try {
      await updatePersonalizations(nextP);
    } catch {
      // Ignore
    }
  };

  const handleToggleReferenceChatHistory = async () => {
    const nextVal = !referenceChatHistory;
    setReferenceChatHistory(nextVal);
    if (!isAuthenticated) return;
    const nextP = { ...(user?.personalizations || {}), referenceChatHistory: nextVal };
    updateLocalUser({ personalizations: nextP });
    try {
      await updatePersonalizations(nextP);
    } catch {
      // Ignore
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newMemoryText.trim();
    if (!cleaned || !isAuthenticated || memorySaving) return;
    setMemorySaving(true);
    try {
      const updated = await addUserMemory(cleaned);
      setMemories(updated);
      setNewMemoryText('');
    } catch (err) {
      showPopup({
        type: 'error',
        title: 'Could Not Save Memory',
        message: err instanceof Error ? err.message : 'Failed to save memory.',
      });
    } finally {
      setMemorySaving(false);
    }
  };

  const handleDeleteMemory = async (memoryId: string) => {
    if (!isAuthenticated) return;
    try {
      const updated = await deleteUserMemory(memoryId);
      setMemories(updated);
    } catch (err) {
      showPopup({
        type: 'error',
        title: 'Delete Failed',
        message: err instanceof Error ? err.message : 'Failed to delete memory.',
      });
    }
  };

  const handleClearMemories = () => {
    if (!isAuthenticated || memories.length === 0) return;
    showPopup({
      type: 'confirm',
      title: 'Clear All Memories?',
      message: 'This will permanently delete all facts AISA™ remembered across your chats.',
      buttons: [
        { text: t('cancel') || 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              const updated = await clearUserMemories();
              setMemories(updated);
            } catch (err) {
              showPopup({
                type: 'error',
                title: 'Clear Failed',
                message: err instanceof Error ? err.message : 'Failed to clear memories.',
              });
            }
          },
        },
      ],
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const msg = await changeMyPassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setOpenSection(null);
      setStatusMsg(msg);
      showPopup({
        type: 'success',
        title: t('successTitle') || 'Password Updated',
        message: msg || 'Your password has been updated successfully.',
      });
    } catch (err) {
      const failMsg = err instanceof Error ? err.message : 'Password change failed.';
      setErrorMsg(failMsg);
      showPopup({
        type: 'error',
        title: 'Password Error',
        message: failMsg,
      });
    }
  };

  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);
  const [loadingPreviewVoiceId, setLoadingPreviewVoiceId] = useState<string | null>(null);
  const testAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewSeqRef = useRef(0);

  const selectedNeuralVoice = getNeuralVoiceById(
    voicePref.voiceIdentifier || String(user?.personalizations?.voiceId || '')
  );

  const stopPreviewVoice = useCallback(() => {
    previewSeqRef.current += 1;
    setPreviewingVoiceId(null);
    setLoadingPreviewVoiceId(null);
    if (testAudioRef.current) {
      testAudioRef.current.pause();
      testAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const handleSelectNeuralVoice = async (voiceId: string) => {
    setVoicePref({ voiceIdentifier: voiceId });
    if (!isAuthenticated) return;
    const nextP = { ...(user?.personalizations || {}), voiceId };
    updateLocalUser({ personalizations: nextP });
    try {
      await updatePersonalizations(nextP);
    } catch {
      // Ignore
    }
  };

  const handlePreviewNeuralVoice = async (voiceId: string) => {
    if (previewingVoiceId === voiceId || loadingPreviewVoiceId === voiceId) {
      stopPreviewVoice();
      return;
    }
    stopPreviewVoice();
    const seq = previewSeqRef.current;
    const voice = getNeuralVoiceById(voiceId);
    const sample =
      language.code === 'en'
        ? `Hi, I am ${voice.name}, your AISA voice assistant. How can I help you today?`
        : getSamplePhraseForLanguage(language.code);

    setLoadingPreviewVoiceId(voiceId);
    try {
      const dataUri = await voiceApi.synthesizeSpeechDataUri(sample, language.ttsLocale || 'en-IN', {
        voiceId: voice.id,
        rate: voicePref.rate || 1,
        pitch: voicePref.pitch || 1,
        preview: true,
      });
      if (previewSeqRef.current !== seq) return;
      setLoadingPreviewVoiceId(null);
      setPreviewingVoiceId(voiceId);
      const audio = new Audio(dataUri);
      testAudioRef.current = audio;
      audio.onended = () => {
        if (previewSeqRef.current === seq) setPreviewingVoiceId(null);
      };
      audio.onerror = () => {
        if (previewSeqRef.current === seq) setPreviewingVoiceId(null);
      };
      await audio.play();
      return;
    } catch {
      if (previewSeqRef.current !== seq) return;
      setLoadingPreviewVoiceId(null);
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    setPreviewingVoiceId(voiceId);
    const utter = new SpeechSynthesisUtterance(sample);
    utter.lang = language.ttsLocale || 'en-IN';
    utter.rate = voicePref.rate || 1;
    utter.pitch = voicePref.pitch || 1;
    utter.onend = () => setPreviewingVoiceId(null);
    utter.onerror = () => setPreviewingVoiceId(null);
    window.speechSynthesis.speak(utter);
  };

  const handleTestVoice = async () => {
    await handlePreviewNeuralVoice(selectedNeuralVoice.id);
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toLowerCase() !== 'delete' || deleting) return;
    setDeleting(true);
    try {
      await deleteMyAccount();
      setConfirmDeleteOpen(false);
      setDeleteConfirmText('');
      onClose?.();
      logout();
      showPopup({
        type: 'success',
        title: 'Account Deleted',
        message: 'Your AISA™ account and saved chat history have been permanently deleted.',
      });
      router.replace('/');
    } catch (err) {
      const failMsg = err instanceof Error ? err.message : 'Could not delete account.';
      setErrorMsg(failMsg);
      setConfirmDeleteOpen(false);
      showPopup({
        type: 'error',
        title: 'Delete Failed',
        message: failMsg,
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleSignOutClick = () => {
    showPopup({
      type: 'confirm',
      title: t('signOutConfirmTitle') || 'Sign Out',
      message:
        t('signOutConfirmMsg') || 'Are you sure you want to sign out of your AISA™ account?',
      buttons: [
        { text: t('cancel') || 'Cancel', style: 'cancel' },
        {
          text: t('logOut') || 'Sign Out',
          style: 'destructive',
          onPress: () => {
            onClose?.();
            logout();
            setTimeout(() => {
              showPopup({
                type: 'success',
                title: t('successTitle') || 'Signed Out',
                message: t('logOut') || 'Signed Out',
              });
            }, 60);
            router.push('/login');
          },
        },
      ],
    });
  };

  const filteredCountries = COUNTRY_REGIONS.filter(
    (c) =>
      c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
      c.code.toLowerCase().includes(countrySearch.toLowerCase())
  );
  const displayedLanguages = showAllLangs ? allLanguages : regionalLanguages;

  return (
    <div className="space-y-5">
      {errorMsg && (
        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/90 px-4 py-2.5 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Hero Profile Card */}
      {isAuthenticated ? (
        <div
          className="rounded-3xl border p-4 sm:p-5"
          style={{ background: 'var(--surface-bg)', borderColor: 'var(--border-light)' }}
        >
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <UserAvatar
                src={user?.avatar}
                name={user?.name}
                fallbackText={(user?.name || 'U').slice(0, 2).toUpperCase()}
                sizeClassName="h-16 w-16"
                textClassName="text-lg"
                className="shadow-xs"
              />
              <button
                type="button"
                onClick={() => void handleAvatarButtonClick()}
                className="absolute -right-1 -bottom-1 cursor-pointer rounded-full p-1.5 text-white shadow-sm transition hover:scale-105"
                style={{ background: 'var(--primary)' }}
                title="Upload Avatar"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {user?.name}
                </h3>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
                >
                  {user?.plan || 'Free'}
                </span>
              </div>
              <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                {user?.email}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('displayNamePlaceholder') || 'Display Name'}
              className="w-full min-w-0 rounded-2xl border px-3.5 py-2 text-sm outline-none sm:flex-1"
              style={{
                background: 'var(--input-bg)',
                borderColor: 'var(--border-light)',
                color: 'var(--text-dark)',
              }}
            />
            <button
              type="submit"
              disabled={saving}
              className="rounded-2xl px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
              style={{ background: 'var(--primary)' }}
            >
              {saving ? t('checkingBtn') || 'Saving...' : t('save') || 'Save'}
            </button>
          </form>
        </div>
      ) : !isBootstrapping ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border p-4"
          style={{ background: 'var(--surface-bg)', borderColor: 'var(--border-light)' }}
        >
          <div>
            <div className="text-sm font-extrabold" style={{ color: 'var(--text-dark)' }}>
              {t('guest') || 'Guest'}
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t('guestModeSessions') ||
                'Sign in to sync chat history, theme, devices, and security settings.'}
            </p>
          </div>
          <Link
            href="/login"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold text-white"
            style={{ background: 'var(--primary)' }}
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>{t('signIn') || 'Sign In'}</span>
          </Link>
        </div>
      ) : null}

      {/* Account Security (3 cards in single row without sub-descriptions) */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 px-1">
          <Shield className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
          <span className="text-xs font-extrabold tracking-wide uppercase" style={{ color: 'var(--text-dark)' }}>
            {t('accountSecurity') || 'Account Security'}
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => toggleSection('password')}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
              >
                <Lock className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('changePassword') || 'Change Password'}
              </span>
            </span>
            {openSection === 'password' ? (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setResetStep('email');
              setResetEmailVal(user?.email || '');
              setOpenSection((prev) => (prev === 'reset-password' ? null : 'reset-password'));
            }}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
              >
                <KeyRound className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('resetPassword') || 'Reset Password'}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
          </button>

          <button
            type="button"
            onClick={() => toggleSection('devices')}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: '#059669' }}
              >
                <Activity className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('activeSessions') || 'Active Sessions'}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" title="Active" />
              {openSection === 'devices' ? (
                <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
              )}
            </span>
          </button>
        </div>

        {openSection === 'password' && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setOpenSection(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-3.5 rounded-3xl border p-5 shadow-2xl"
              style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {t('changePassword') || 'Change Password'}
                </h3>
                <button
                  type="button"
                  onClick={() => setOpenSection(null)}
                  className="rounded-full p-1.5 transition hover:opacity-80"
                  style={{ background: 'var(--surface-bg)', color: 'var(--text-muted)' }}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            {isAuthenticated ? (
              <form onSubmit={handleChangePassword} className="grid gap-3">
                <div className="relative flex items-center">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={t('currentPasswordPlaceholder') || 'Current password'}
                    className="w-full rounded-xl border py-2 pr-9 pl-3 text-xs outline-none"
                    style={{
                      background: 'var(--input-bg)',
                      borderColor: 'var(--border-light)',
                      color: 'var(--text-dark)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((v) => !v)}
                    className="absolute right-2.5 p-1"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                  >
                    {showCurrentPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <div className="relative flex items-center">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('enterNewPasswordPlaceholder') || 'New password'}
                    className="w-full rounded-xl border py-2 pr-9 pl-3 text-xs outline-none"
                    style={{
                      background: 'var(--input-bg)',
                      borderColor: 'var(--border-light)',
                      color: 'var(--text-dark)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    className="absolute right-2.5 p-1"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  >
                    {showNewPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl py-2 text-xs font-bold text-white"
                  style={{ background: 'var(--primary)' }}
                >
                  {t('updatePasswordBtn') || 'Update Password'}
                </button>
              </form>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t('loginRequiredChangePw') || 'Please sign in to change your password.'}
              </p>
            )}
            </div>
          </div>
        )}

        {openSection === 'reset-password' && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setOpenSection(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-3.5 rounded-3xl border p-5 shadow-2xl"
              style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {t('resetPassword') || 'Reset Password'}
                </h3>
                <button
                  type="button"
                  onClick={() => setOpenSection(null)}
                  className="rounded-full p-1.5 transition hover:opacity-80"
                  style={{ background: 'var(--surface-bg)', color: 'var(--text-muted)' }}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              {resetStep === 'email' ? (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Enter your registered email address to receive a 6-digit OTP code.
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const emailInput = (form.elements.namedItem('resetEmail') as HTMLInputElement)?.value?.trim();
                    if (!emailInput) return;
                    try {
                      const msg = await forgotPassword(emailInput);
                      setResetEmailVal(emailInput);
                      setResetStep('otp');
                      void showPopup({ title: 'OTP Sent', message: msg || 'Check your email for the 6-digit OTP code.' });
                    } catch (err) {
                      void showPopup({
                        title: 'Error',
                        message: err instanceof Error ? err.message : 'Unable to send OTP right now.',
                      });
                    }
                  }}
                  className="grid gap-3"
                >
                  <input
                    name="resetEmail"
                    type="email"
                    required
                    defaultValue={resetEmailVal || user?.email || ''}
                    placeholder="Enter your email"
                    className="w-full rounded-xl border px-3 py-2.5 text-xs outline-none"
                    style={{
                      background: 'var(--input-bg)',
                      borderColor: 'var(--border-light)',
                      color: 'var(--text-dark)',
                    }}
                  />
                  <button
                    type="submit"
                    className="rounded-xl py-2.5 text-xs font-extrabold text-white transition hover:opacity-95"
                    style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
                  >
                    SEND OTP CODE
                  </button>
                </form>
              </div>
              ) : (
              <div className="space-y-3">
                <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Enter the 6-digit OTP sent to <strong>{resetEmailVal}</strong> and your new password.
                </p>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const otpVal = (form.elements.namedItem('resetOtp') as HTMLInputElement)?.value?.trim();
                    const newPwVal = (form.elements.namedItem('resetNewPw') as HTMLInputElement)?.value;
                    if (!otpVal || !newPwVal) return;
                    try {
                      const msg = await resetPasswordWithOtp({ email: resetEmailVal, otp: otpVal, newPassword: newPwVal });
                      void showPopup({ title: 'Password Reset', message: msg || 'Your password has been reset successfully.' });
                      setResetStep('email');
                      setOpenSection(null);
                    } catch (err) {
                      void showPopup({
                        title: 'Error',
                        message: err instanceof Error ? err.message : 'Unable to reset password.',
                      });
                    }
                  }}
                  className="grid gap-3"
                >
                  <input
                    key="reset-otp-input"
                    name="resetOtp"
                    type="text"
                    required
                    maxLength={6}
                    autoComplete="one-time-code"
                    placeholder="Enter 6-digit OTP"
                    className="w-full rounded-xl border px-3 py-2.5 text-xs outline-none"
                    style={{
                      background: 'var(--input-bg)',
                      borderColor: 'var(--border-light)',
                      color: 'var(--text-dark)',
                    }}
                  />
                  <div className="relative flex items-center">
                    <input
                      key="reset-new-pw-input"
                      name="resetNewPw"
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      placeholder="Enter new password (min. 6 chars)"
                      className="w-full rounded-xl border py-2.5 pr-9 pl-3 text-xs outline-none"
                      style={{
                        background: 'var(--input-bg)',
                        borderColor: 'var(--border-light)',
                        color: 'var(--text-dark)',
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPassword((v) => !v)}
                      className="absolute right-2.5 p-1"
                      style={{ color: 'var(--text-muted)' }}
                      aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                    >
                      {showNewPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                  <button
                    type="submit"
                    className="rounded-xl py-2.5 text-xs font-extrabold text-white transition hover:opacity-95"
                    style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
                  >
                    RESET PASSWORD
                  </button>
                </form>
              </div>
              )}
            </div>
          </div>
        )}

        {openSection === 'devices' && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setOpenSection(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-3 rounded-3xl border p-5 shadow-2xl"
              style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {t('activeSessions') || 'Active Sessions'}
                </h3>
                <button
                  type="button"
                  onClick={() => setOpenSection(null)}
                  className="rounded-full p-1.5 transition hover:opacity-80"
                  style={{ background: 'var(--surface-bg)', color: 'var(--text-muted)' }}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="max-h-[60vh] space-y-2 overflow-y-auto">
            {sessions.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isAuthenticated
                  ? t('loadingDevices') || 'No active device details loaded.'
                  : t('guestModeSessions') || 'Sign in to view device sessions.'}
              </p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.fingerprint}
                  className="flex items-center justify-between gap-2 rounded-xl border p-2.5"
                  style={{ borderColor: 'var(--border-light)', background: 'var(--input-bg)' }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Laptop className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                        {s.label} {s.isCurrent ? `(${t('thisDevice') || 'This Device'})` : ''}
                      </div>
                      {s.lastSeen && (
                        <div className="text-[10px]" style={{ color: 'var(--text-subtle)' }}>
                          {new Date(s.lastSeen).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                  {!s.isCurrent && (
                    <button
                      type="button"
                      onClick={async () => {
                        const updated = await revokeDeviceSession(s.fingerprint);
                        setSessions(updated);
                        showPopup({
                          type: 'success',
                          title: t('logOutDeviceTitle') || 'Device Signed Out',
                          message: `${s.label || ''} — ${t('logOut') || 'Signed Out'}`,
                        });
                      }}
                      className="rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10"
                    >
                      {t('logOut') || 'Revoke'}
                    </button>
                  )}
                </div>
              ))
            )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Region, Language & Voice (3 cards in single row without sub-descriptions) */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 px-1">
          <Globe className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
          <span className="text-xs font-extrabold tracking-wide uppercase" style={{ color: 'var(--text-dark)' }}>
            {t('regionLanguageSection') || 'Region, Language & Voice'}
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => toggleSection('country')}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg"
                style={{ background: 'var(--pill-bg)' }}
              >
                {country.flag}
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('countryRegion') || 'Country / Region'}
              </span>
            </span>
            {openSection === 'country' ? (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleSection('language')}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
              >
                <Languages className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('appLanguage') || 'App Language'}
              </span>
            </span>
            {openSection === 'language' ? (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleSection('voice')}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
              >
                <Volume2 className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('voiceSpeechTitle') || 'Voice & Speech'}
              </span>
            </span>
            {openSection === 'voice' ? (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            )}
          </button>
        </div>

        {openSection === 'country' && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setOpenSection(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-3 rounded-3xl border p-5 shadow-2xl"
              style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {t('countryRegion') || 'Country / Region'}
                </h3>
                <button
                  type="button"
                  onClick={() => setOpenSection(null)}
                  className="rounded-full p-1.5 transition hover:opacity-80"
                  style={{ background: 'var(--surface-bg)', color: 'var(--text-muted)' }}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            <div className="relative flex items-center">
              <Search className="absolute left-2.5 h-3.5 w-3.5" style={{ color: 'var(--text-subtle)' }} />
              <input
                type="text"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder={t('searchCountryPlaceholder') || 'Search country...'}
                className="w-full rounded-xl border py-1.5 pr-3 pl-8 text-xs outline-none"
                style={{
                  background: 'var(--input-bg)',
                  borderColor: 'var(--border-light)',
                  color: 'var(--text-dark)',
                }}
              />
            </div>
            <div className="grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">
              {filteredCountries.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    setCountryByCode(c.code);
                    setOpenSection(null);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition hover:bg-black/5"
                  style={{
                    background: country.code === c.code ? 'var(--pill-bg)' : 'transparent',
                    color: 'var(--text-dark)',
                  }}
                >
                  <span className="truncate">{c.flag} {c.name}</span>
                  {country.code === c.code && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />}
                </button>
              ))}
            </div>
            </div>
          </div>
        )}

        {openSection === 'language' && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setOpenSection(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-3 rounded-3xl border p-5 shadow-2xl"
              style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {t('appLanguage') || 'App Language'}
                </h3>
                <button
                  type="button"
                  onClick={() => setOpenSection(null)}
                  className="rounded-full p-1.5 transition hover:opacity-80"
                  style={{ background: 'var(--surface-bg)', color: 'var(--text-muted)' }}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            <div className="grid max-h-64 gap-1 overflow-y-auto sm:grid-cols-2">
              {displayedLanguages.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLanguageByCode(l.code);
                    setOpenSection(null);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition hover:bg-black/5"
                  style={{
                    background: language.code === l.code ? 'var(--pill-bg)' : 'transparent',
                    color: 'var(--text-dark)',
                  }}
                >
                  <span className="truncate">{l.nativeLabel}</span>
                  {language.code === l.code && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />}
                </button>
              ))}
            </div>
            <div
              className="flex items-center justify-between border-t pt-2"
              style={{ borderColor: 'var(--border-light)' }}
            >
              <span className="text-[11px] font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('showAllLanguages') || 'Show all 19+ languages'}
              </span>
              <ToggleSwitch
                checked={showAllLangs}
                onChange={(next) => setShowAllLangs(next)}
                ariaLabel={t('showAllLanguages') || 'Show all 19+ languages'}
              />
            </div>
            </div>
          </div>
        )}

        {openSection === 'voice' && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
            onClick={() => setOpenSection(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg space-y-3 rounded-3xl border p-5 shadow-2xl"
              style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  Voice &amp; Speech
                </h3>
                <button
                  type="button"
                  onClick={() => setOpenSection(null)}
                  className="rounded-full p-1.5 transition hover:opacity-80"
                  style={{ background: 'var(--surface-bg)', color: 'var(--text-muted)' }}
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold" style={{ color: 'var(--text-dark)' }}>
                  Choose AISA™ Agent Voice
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
                >
                  {selectedNeuralVoice.name} • {selectedNeuralVoice.accent}
                </span>
              </div>
              <div className="grid max-h-60 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-2">
                {AISA_NEURAL_VOICES.map((v) => {
                  const isSelected = selectedNeuralVoice.id === v.id;
                  const isLoading = loadingPreviewVoiceId === v.id;
                  const isPlaying = previewingVoiceId === v.id;
                  return (
                    <div
                      key={v.id}
                      onClick={() => void handleSelectNeuralVoice(v.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          void handleSelectNeuralVoice(v.id);
                        }
                      }}
                      className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-2.5 transition hover:opacity-95"
                      style={{
                        background: isSelected ? 'var(--pill-bg)' : 'var(--input-bg)',
                        borderColor: isSelected ? 'var(--primary)' : 'var(--border-light)',
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="truncate text-xs font-extrabold"
                            style={{ color: 'var(--text-dark)' }}
                          >
                            {v.name}
                          </span>
                          {isSelected && (
                            <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />
                          )}
                        </div>
                        <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {v.tagline} • {v.accent} {v.gender === 'MALE' ? 'Male' : 'Female'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handlePreviewNeuralVoice(v.id);
                        }}
                        aria-label={`Preview ${v.name}`}
                        title={`Preview ${v.name}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition hover:opacity-90"
                        style={{
                          background: isPlaying ? 'var(--primary)' : 'var(--surface-bg)',
                          borderColor: isPlaying ? 'var(--primary)' : 'var(--border-light)',
                          color: isPlaying ? '#FFFFFF' : 'var(--primary-text)',
                        }}
                      >
                        {isLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : isPlaying ? (
                          <Square className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {t('voicePresetLabel') || 'Tone'}
                </label>
                <select
                  value={voicePref.presetId}
                  onChange={(e) => {
                    const preset = VOICE_PRESETS.find((p) => p.id === e.target.value);
                    if (preset) {
                      setVoicePref({
                        presetId: preset.id,
                        rate: preset.rate,
                        pitch: preset.pitch,
                      });
                    }
                  }}
                  className="w-full rounded-xl border px-2 py-1.5 text-xs outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--border-light)',
                    color: 'var(--text-dark)',
                  }}
                >
                  {VOICE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {t('voiceSpeedLabel') || 'Speed'}
                </label>
                <select
                  value={voicePref.rate}
                  onChange={(e) => setVoicePref({ rate: Number(e.target.value) })}
                  className="w-full rounded-xl border px-2 py-1.5 text-xs outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--border-light)',
                    color: 'var(--text-dark)',
                  }}
                >
                  {VOICE_SPEED_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {t('voicePitchLabel') || 'Pitch'}
                </label>
                <select
                  value={voicePref.pitch}
                  onChange={(e) => setVoicePref({ pitch: Number(e.target.value) })}
                  className="w-full rounded-xl border px-2 py-1.5 text-xs outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--border-light)',
                    color: 'var(--text-dark)',
                  }}
                >
                  {VOICE_PITCH_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={handleTestVoice}
              className="w-full rounded-xl border py-1.5 text-xs font-semibold transition hover:bg-black/5"
              style={{ borderColor: 'var(--border-light)', color: 'var(--primary-text)' }}
            >
              {t('voiceTestBtn') || 'Test Voice'}
            </button>
            </div>
          </div>
        )}
      </div>

      {/* Preferences Card matching Mobile App */}
      <div className="aisa-card divide-y rounded-3xl px-4 py-1" style={{ borderColor: 'var(--card-border)' }}>
        <div className="flex items-center justify-between py-3" style={{ borderColor: 'var(--border-light)' }}>
          <span className="text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
            {t('chatHistoryPref') || 'Chat Conversation History'}
          </span>
          <ToggleSwitch
            checked={saveHistory}
            onChange={() => void handleToggleHistory()}
            ariaLabel={t('chatHistoryPref') || 'Chat Conversation History'}
          />
        </div>

        <div className="py-3" style={{ borderColor: 'var(--border-light)' }}>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {language?.name === 'Hindi' ? 'दीर्घकालिक मेमोरी (क्रॉस-चैट)' : 'Long-Term Memory (Cross-Chat)'}
              </div>
              <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {language?.name === 'Hindi'
                  ? 'विभिन्न चैट में साझा किए गए मुख्य तथ्य याद रखें'
                  : 'Remember key facts you share across different chats'}
              </p>
            </div>
            <ToggleSwitch
              checked={memoryEnabled}
              onChange={() => void handleToggleMemoryEnabled()}
              ariaLabel="Long-Term Memory (Cross-Chat)"
            />
          </div>

          <div
            className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2.5"
            style={{ borderColor: 'var(--border-light)' }}
          >
            <div className="min-w-0">
              <div className="text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {language?.name === 'Hindi' ? 'पिछली चैट का संदर्भ लें' : 'Reference Past Chats'}
              </div>
              <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {language?.name === 'Hindi'
                  ? 'अपनी अनलॉक की गई पिछली चैट के विवरण याद रखें'
                  : 'Recall earlier details across your unlocked past chats'}
              </p>
            </div>
            <ToggleSwitch
              checked={memoryEnabled && referenceChatHistory}
              onChange={() => void handleToggleReferenceChatHistory()}
              ariaLabel="Reference Past Chats"
            />
          </div>

          <button
            type="button"
            onClick={() => toggleSection('memories')}
            className="mt-2.5 flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-semibold transition hover:bg-black/5"
            style={{
              borderColor: 'var(--border-light)',
              background: 'var(--surface-bg)',
              color: 'var(--text-dark)',
            }}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Brain className="h-4 w-4 shrink-0" style={{ color: 'var(--primary-text)' }} />
              <span className="truncate">
                {language?.name === 'Hindi' ? 'सहेजी गई मेमोरी प्रबंधित करें' : 'Manage Saved Memories'}
              </span>
              {isAuthenticated && (
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
                >
                  {memories.length}
                </span>
              )}
            </span>
            {openSection === 'memories' ? (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            )}
          </button>

          {openSection === 'memories' && (
            <div
              className="mt-2.5 space-y-2.5 rounded-2xl border p-3"
              style={{ background: 'var(--surface-bg)', borderColor: 'var(--border-light)' }}
            >
              {!isAuthenticated ? (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Sign in to view and manage your saved cross-chat memories.
                </p>
              ) : (
                <>
                  <form onSubmit={handleAddMemory} className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={newMemoryText}
                      onChange={(e) => setNewMemoryText(e.target.value)}
                      maxLength={300}
                      placeholder="Add a fact to remember (e.g., My project is Apollo)"
                      className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs outline-none"
                      style={{
                        background: 'var(--input-bg)',
                        borderColor: 'var(--border-light)',
                        color: 'var(--text-dark)',
                      }}
                    />
                    <button
                      type="submit"
                      disabled={!newMemoryText.trim() || memorySaving}
                      className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
                      style={{ background: 'var(--primary)' }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{memorySaving ? 'Saving...' : 'Add'}</span>
                    </button>
                  </form>

                  {memoryLoading ? (
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Loading saved memories...
                    </p>
                  ) : memories.length === 0 ? (
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      No memories saved yet. Tell AISA™ something like &ldquo;Remember my project code is APOLLO-99&rdquo; in any chat, or add one above.
                    </p>
                  ) : (
                    <>
                      <div className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
                        {memories.map((mem) => (
                          <div
                            key={mem.id}
                            className="flex items-start justify-between gap-2 rounded-xl border p-2.5"
                            style={{
                              borderColor: 'var(--border-light)',
                              background: 'var(--input-bg)',
                            }}
                          >
                            <div className="min-w-0 flex-1">
                              <p
                                className="break-words text-xs leading-relaxed"
                                style={{ color: 'var(--text-dark)' }}
                              >
                                {mem.content}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span
                                  className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                                  style={{
                                    background: 'var(--pill-bg)',
                                    color: 'var(--primary-text)',
                                  }}
                                >
                                  {mem.source === 'manual' ? 'Manual' : 'Auto'}
                                </span>
                                {mem.category && mem.category !== 'general' && (
                                  <span
                                    className="text-[10px] capitalize"
                                    style={{ color: 'var(--text-subtle)' }}
                                  >
                                    {mem.category}
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteMemory(mem.id)}
                              aria-label="Delete memory"
                              className="shrink-0 rounded-lg p-1.5 text-rose-500 transition hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={handleClearMemories}
                          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold text-rose-500 transition hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Clear All Memories</span>
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <AiProfileSettingsCard />

        <div className="border-t-0 py-3" style={{ borderColor: 'var(--border-light)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-dark)' }}>
              <Palette className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
              <span>{t('appTheme') || 'App Theme'}</span>
            </span>
            <div className="flex gap-1.5">
              {(['Light', 'Dark'] as AppThemeName[]).map((th) => (
                <button
                  key={th}
                  type="button"
                  onClick={() => void handleThemeSelect(th)}
                  className="rounded-xl px-2.5 py-1 text-[11px] font-bold transition"
                  style={{
                    background: themeName === th ? 'var(--primary)' : 'var(--pill-bg)',
                    color: themeName === th ? '#FFFFFF' : 'var(--primary-text)',
                  }}
                >
                  {th === 'Light' ? t('themeLight') || 'Light' : t('themeDark') || 'Dark'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setPrivacyTab('privacy');
            setInfoModal('privacy');
          }}
          className="flex w-full items-center justify-between py-3 text-left text-xs font-semibold transition hover:opacity-80"
          style={{ borderColor: 'var(--border-light)', color: 'var(--text-dark)' }}
        >
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
            <span>{t('privacySecurity') || 'Privacy & Security'}</span>
          </span>
          <ChevronRight className="h-4 w-4" style={{ color: 'var(--text-subtle)' }} />
        </button>

        <button
          type="button"
          onClick={() => setInfoModal('help')}
          className="flex w-full items-center justify-between py-3 text-left text-xs font-semibold transition hover:opacity-80"
          style={{ borderColor: 'var(--border-light)', color: 'var(--text-dark)' }}
        >
          <span className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
            <span>{t('helpSupport') || 'Help & Support'}</span>
          </span>
          <ChevronRight className="h-4 w-4" style={{ color: 'var(--text-subtle)' }} />
        </button>

        <button
          type="button"
          onClick={() => setInfoModal('about')}
          className="flex w-full items-center justify-between py-3 text-left text-xs font-semibold transition hover:opacity-80"
          style={{ borderColor: 'var(--border-light)', color: 'var(--text-dark)' }}
        >
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
            <span>{t('aboutTitle') || t('aboutApp') || 'About AISA™'}</span>
          </span>
          <ChevronRight className="h-4 w-4" style={{ color: 'var(--text-subtle)' }} />
        </button>
      </div>

      {/* Footer Logout / Delete Account */}
      {isAuthenticated && (
          <div
            className="flex flex-wrap items-center justify-end gap-3 border-t pt-4"
            style={{ borderColor: 'var(--border-light)' }}
          >
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleSignOutClick}
                className="inline-flex items-center gap-1.5 rounded-2xl border px-4 py-2 text-xs font-bold transition hover:bg-black/5"
                style={{ borderColor: 'var(--card-border)', color: 'var(--text-dark)' }}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t('logOut') || 'Logout'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmText('');
                  setConfirmDeleteOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t('deleteAccount') || 'Delete Account'}</span>
              </button>
            </div>
          </div>
      )}

      {/* Delete Account — type DELETE to confirm */}
      {confirmDeleteOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[130] flex items-center justify-center bg-black/45 px-4 backdrop-blur-xs"
            onClick={() => !deleting && setConfirmDeleteOpen(false)}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="aisa-delete-title"
          >
            <div
              className="aisa-card w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                <Trash2 className="h-6 w-6" />
              </span>
              <h3
                id="aisa-delete-title"
                className="text-base font-extrabold"
                style={{ color: 'var(--text-dark)' }}
              >
                {t('deleteAccount') || 'Delete Account'}
              </h3>
              <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('deleteAccountConfirmDesc') ||
                  'This will permanently delete your AISA™ account and all saved chats. This cannot be undone.'}
              </p>
              <p className="mt-3 text-xs font-semibold" style={{ color: 'var(--text-dark)' }}>
                Type <span className="font-extrabold text-rose-600">DELETE</span> to confirm
              </p>
              <input
                autoFocus
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleDeleteAccount();
                }}
                placeholder="DELETE"
                disabled={deleting}
                className="mt-2 w-full rounded-2xl border px-3.5 py-2.5 text-center text-sm font-semibold tracking-widest outline-none"
                style={{
                  borderColor: 'var(--card-border)',
                  background: 'var(--card-bg)',
                  color: 'var(--text-dark)',
                }}
              />
              <div className="mt-5 flex flex-row gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="flex-1 rounded-2xl border px-4 py-2.5 text-xs font-bold transition hover:bg-black/5"
                  style={{ borderColor: 'var(--card-border)', color: 'var(--text-dark)' }}
                >
                  {t('cancel') || 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={deleteConfirmText.trim().toLowerCase() !== 'delete' || deleting}
                  onClick={() => void handleDeleteAccount()}
                  className="flex-1 rounded-2xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {deleting ? '...' : t('deleteForeverBtn') || 'Delete Forever'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Full-Viewport Portal Modal for Privacy & Security, Help & Support, and About AISA™ */}
      {infoModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-6"
            onClick={() => setInfoModal(null)}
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
                  onClick={() => setInfoModal(null)}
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
                  {infoModal === 'privacy' ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : infoModal === 'help' ? (
                    <HelpCircle className="h-4 w-4" />
                  ) : (
                    <Info className="h-4 w-4" />
                  )}
                </span>
                <h3 className="text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {infoModal === 'privacy'
                    ? t('legalTitle') || 'Privacy & Terms'
                    : infoModal === 'help'
                      ? t('helpSupport') || 'Help & Support'
                      : t('aboutTitle') || 'About AISA™'}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="rounded-full p-1.5 transition hover:bg-black/5"
                aria-label="Close card"
              >
                <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
              {infoModal === 'privacy' && (
                <LegalPoliciesView
                  initialTab={privacyTab}
                  activeTab={privacyTab}
                  onTabChange={setPrivacyTab}
                />
              )}

              {infoModal === 'help' && (
                <div className="space-y-4">
                  <HelpClient faqs={DEFAULT_HELP_FAQS} />
                </div>
              )}

              {infoModal === 'about' && (
                <AboutAisaView onClose={() => setInfoModal(null)} />
              )}
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}

/**
 * Clean Account Profile Card matching Mobile Drawer quick account card with
 * one-click jump into Settings & Security.
 */
export function ProfilePanel({
  onClose,
  onOpenSettings,
}: {
  onClose?: () => void;
  onOpenSettings?: () => void;
}) {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const { t } = useLanguage();
  const { showPopup } = usePopup();

  const displayName = user?.name || t('guest') || 'Guest';
  const avatarLetter = displayName.charAt(0).toUpperCase();

  return (
    <div className="space-y-4 py-2 text-center">
      <div
        className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 shadow-sm"
        style={{ borderColor: 'var(--primary)' }}
      >
        <UserAvatar
          src={user?.avatar}
          name={displayName}
          fallbackText={avatarLetter}
          sizeClassName="h-full w-full"
          textClassName="text-2xl"
          bordered={false}
        />
      </div>

      <div>
        <div className="truncate text-lg font-extrabold" style={{ color: 'var(--text-dark)' }}>
          {displayName}
        </div>
        <div className="mt-0.5 truncate text-xs" style={{ color: 'var(--text-muted)' }}>
          {user?.email || t('guest') || 'Guest'}
        </div>
        <span
          className="mt-2 inline-block rounded-full px-3 py-0.5 text-[11px] font-bold uppercase"
          style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
        >
          {user?.plan || t('freePlanTitle') || 'Free Plan'}
        </span>
      </div>

      <div className="space-y-2.5 pt-2">
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full rounded-2xl border py-2.5 text-xs font-bold transition hover:opacity-90"
            style={{
              borderColor: 'var(--card-border)',
              color: 'var(--text-dark)',
              background: 'var(--surface-bg)',
            }}
          >
            {t('profileSettings') || 'Profile & Settings'}
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              onClose?.();
              router.push('/login');
              return;
            }
            showPopup({
              type: 'confirm',
              title: t('signOutConfirmTitle') || 'Sign Out',
              message:
                t('signOutConfirmMsg') ||
                'Are you sure you want to sign out of your AISA™ account?',
              buttons: [
                { text: t('cancel') || 'Cancel', style: 'cancel' },
                {
                  text: t('logOut') || 'Sign Out',
                  style: 'destructive',
                  onPress: () => {
                    onClose?.();
                    logout();
                    setTimeout(() => {
                      showPopup({
                        type: 'success',
                        title: t('successTitle') || 'Signed Out',
                        message: t('logOut') || 'Signed Out',
                      });
                    }, 60);
                    router.push('/login');
                  },
                },
              ],
            });
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-extrabold text-rose-600 transition hover:bg-rose-100"
        >
          {isAuthenticated ? <LogOut className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
          <span>
            {isAuthenticated
              ? (t('logOut') || 'Log Out').toUpperCase()
              : (t('signIn') || 'Sign In').toUpperCase()}
          </span>
        </button>
      </div>
    </div>
  );
}

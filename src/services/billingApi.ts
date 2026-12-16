import { apiClient } from './apiClient';

export type PlanId = 'free' | 'plus' | 'pro';
export type BillingCycle = 'monthly' | 'yearly';

export interface PlanCatalogItem {
  id: PlanId;
  name: string;
  badge: string;
  tagline: string;
  monthlyPriceInr: number;
  yearlyPriceInr: number;
  originalMonthlyPriceInr: number;
  gstPercent?: number;
  monthlyGstInr?: number;
  monthlyTotalInr?: number;
  yearlyGstInr?: number;
  yearlyTotalInr?: number;
  limits: {
    dailyChats: number;
    unlimitedLabel: boolean;
    monthlyUploads: number;
    monthlyVoiceMinutes: number;
    maxMemories: number;
    pastChatsEnabled: boolean;
    voiceCount: number;
    premiumAgents: boolean;
  };
  features: string[];
}

export interface VoiceTopupAddon {
  id: 'voice_topup_30';
  name: string;
  priceInr: number;
  gstInr?: number;
  totalInr?: number;
  bonusSeconds: number;
  description: string;
}

export interface UsageSummary {
  planId: PlanId;
  planName: string;
  subscriptionStatus: string;
  billingCycle: string | null;
  expiresAt: string | null;
  dailyChatCount: number;
  dailyChatLimit: number;
  monthlyUploadCount: number;
  monthlyUploadLimit: number;
  monthlyVoiceSecondsUsed: number;
  monthlyVoiceSecondsLimit: number;
  bonusVoiceSeconds: number;
  voiceSecondsRemaining: number;
  maxMemories: number;
  pastChatsEnabled: boolean;
  allowedVoiceIds: string[];
}

export interface BillingPlansResponse {
  currency: string;
  razorpayConfigured: boolean;
  razorpayKeyId: string;
  plans: PlanCatalogItem[];
  voiceTopup: VoiceTopupAddon;
  current: UsageSummary | null;
}

export interface CreateOrderResponse {
  keyId: string;
  orderId: string;
  amount: number;
  baseAmountInr?: number;
  gstInr?: number;
  gstPercent?: number;
  amountInr: number;
  currency: string;
  planId: string;
  itemType: 'plan' | 'voice_topup';
  billingCycle: 'monthly' | 'yearly' | 'one_time';
  name: string;
  description: string;
  logoUrl?: string;
  prefill: { name: string; email: string };
  checkoutUrl: string;
}

export interface VerifyPaymentResponse {
  success: boolean;
  alreadyPaid?: boolean;
  plan: PlanId;
  usageSummary: UsageSummary;
  paymentId: string;
  orderId: string;
}

export interface RazorpaySuccessPayload {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

export interface PaymentHistoryItem {
  id: string;
  invoiceNumber?: string;
  itemName?: string;
  planId: string;
  itemType: 'plan' | 'voice_topup' | string;
  billingCycle: 'monthly' | 'yearly' | 'one_time' | string;
  amountInr: number;
  currency: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  status: 'created' | 'paid' | 'failed' | 'refunded' | string;
  paidAt?: string | null;
  expiresAt?: string | null;
  refundedAt?: string | null;
  createdAt: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export async function getBillingPlans(): Promise<BillingPlansResponse> {
  const { data } = await apiClient.get<BillingPlansResponse>('/billing/plans');
  return data;
}

export async function getBillingUsage(): Promise<UsageSummary> {
  const { data } = await apiClient.get<UsageSummary>('/billing/usage');
  return data;
}

export async function getBillingHistory(): Promise<PaymentHistoryItem[]> {
  const { data } = await apiClient.get<{ payments?: PaymentHistoryItem[] }>('/billing/history');
  return Array.isArray(data?.payments) ? data.payments : [];
}

export async function createRazorpayOrder(
  planId: 'plus' | 'pro' | 'voice_topup_30',
  billingCycle: BillingCycle = 'monthly'
): Promise<CreateOrderResponse> {
  const { data } = await apiClient.post<CreateOrderResponse>('/billing/create-order', {
    planId,
    billingCycle,
  });
  return data;
}

export async function verifyRazorpayPayment(
  payload: RazorpaySuccessPayload
): Promise<VerifyPaymentResponse> {
  const { data } = await apiClient.post<VerifyPaymentResponse>('/billing/verify', payload);
  return data;
}

let razorpayLoaderPromise: Promise<boolean> | null = null;

export function loadRazorpayCheckoutScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  if (razorpayLoaderPromise) return razorpayLoaderPromise;

  razorpayLoaderPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://checkout.razorpay.com/v1/checkout.js"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(Boolean(window.Razorpay)), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => {
      razorpayLoaderPromise = null;
      resolve(false);
    };
    document.body.appendChild(script);
  });

  return razorpayLoaderPromise;
}

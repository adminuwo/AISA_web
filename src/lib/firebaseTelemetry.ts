'use client';

import { useEffect, useRef } from 'react';
import { Analytics, getAnalytics, isSupported, logEvent, setUserId, setUserProperties } from 'firebase/analytics';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';

const UNIFIED_TELEMETRY_ENDPOINT = 'https://uwo24.com/api/telemetry/event';
const UNIFIED_APP_CODE = 'aisa';

const firebaseWebConfig = {
  apiKey: (process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '').trim(),
  authDomain: (process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || '').trim(),
  projectId: (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'ai-mall-484810').trim(),
  storageBucket: (process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '').trim(),
  messagingSenderId: (process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '').trim(),
  appId: (process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '').trim(),
  measurementId: (process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || '').trim(),
};

let analyticsPromise: Promise<Analytics | null> | null = null;

export function isFirebaseWebConfigured(): boolean {
  return Boolean(firebaseWebConfig.apiKey && firebaseWebConfig.appId && firebaseWebConfig.projectId);
}

async function resolveRuntimeFirebaseConfig() {
  if (isFirebaseWebConfigured()) return firebaseWebConfig;
  try {
    const res = await fetch('/api/firebase-config');
    if (!res.ok) return null;
    const data = (await res.json()) as {
      configured?: boolean;
      config?: typeof firebaseWebConfig;
    };
    if (data?.configured && data.config?.apiKey && data.config?.appId) {
      return data.config;
    }
  } catch {
    // ignore
  }
  return null;
}

async function getWebAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined') return null;
  if (!analyticsPromise) {
    analyticsPromise = (async () => {
      try {
        const cfg = await resolveRuntimeFirebaseConfig();
        if (!cfg) return null;
        const supported = await isSupported();
        if (!supported) return null;
        const app: FirebaseApp = getApps().length
          ? getApps()[0]
          : initializeApp(cfg);
        return getAnalytics(app);
      } catch {
        return null;
      }
    })();
  }
  return analyticsPromise;
}

export async function syncWebTelemetryUser(
  user: { id?: string; _id?: string; plan?: string } | null
): Promise<void> {
  const analytics = await getWebAnalytics();
  if (!analytics) return;
  try {
    const uid = String(user?.id || user?._id || '').trim() || null;
    const plan = String(user?.plan || (uid ? 'free' : 'guest')).toLowerCase();
    const userType = uid ? (plan !== 'free' && plan !== 'guest' ? 'paid' : 'free') : 'guest';
    setUserId(analytics, uid);
    setUserProperties(analytics, {
      plan,
      subscription_plan: plan,
      user_type: userType,
      platform: 'web',
    });
  } catch {
    // ignore
  }
}

export function trackWebEvent(
  name: string,
  params: Record<string, string | number | boolean | undefined> = {}
): void {
  void getWebAnalytics().then((analytics) => {
    if (!analytics) return;
    try {
      logEvent(analytics, name, { ...params, platform: 'web' });
    } catch {
      // ignore
    }
  });
}

export function trackUnifiedWebEvent({
  eventName,
  userId,
  sessionId = '',
  metadata = {},
}: {
  eventName: string;
  userId?: string | number | null;
  sessionId?: string;
  metadata?: Record<string, unknown>;
}): void {
  if (typeof window === 'undefined' || !eventName) return;
  const resolvedUserId =
    userId !== undefined && userId !== null && String(userId).trim()
      ? String(userId).trim()
      : 'guest';

  void fetch(UNIFIED_TELEMETRY_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    keepalive: true,
    body: JSON.stringify({
      app_code: UNIFIED_APP_CODE,
      event_name: eventName,
      user_id: resolvedUserId,
      platform: 'web',
      session_id: sessionId,
      metadata,
      timestamp: new Date().toISOString(),
    }),
  }).catch(() => {});
}

interface UwoTrackerWindow extends Window {
  UWO?: {
    trackConversion?: (details: Record<string, unknown>) => Promise<unknown>;
  };
  fbq?: (command: string, eventName: string, params?: Record<string, unknown>) => void;
  gtag?: (command: string, target: string, params?: Record<string, unknown>) => void;
}

/**
 * Forwards conversion events (signup / purchase) to UWO Affiliate Tracker, Meta Pixel, and Google tag if present.
 */
export function trackWebConversion({
  eventType,
  amount = 0,
  currency = 'INR',
  orderId,
  email,
  name,
  planId,
  billingCycle,
}: {
  eventType: 'signup' | 'purchase';
  amount?: number;
  currency?: string;
  orderId?: string;
  email?: string;
  name?: string;
  planId?: string;
  billingCycle?: string;
}): void {
  if (typeof window === 'undefined') return;
  const w = window as UwoTrackerWindow;

  try {
    void w.UWO?.trackConversion?.({
      eventType,
      amount,
      currency,
      orderId,
      email,
      name,
      product: 'aisa',
      paymentGateway: 'Razorpay',
      metadata: { planId, billingCycle },
    })?.catch?.(() => {});
  } catch {
    // non-blocking
  }

  try {
    if (eventType === 'purchase') {
      w.fbq?.('track', 'Purchase', { value: amount, currency, content_name: planId || 'aisa_plan' });
      w.gtag?.('event', 'purchase', {
        transaction_id: orderId,
        value: amount,
        currency,
      });
    } else if (eventType === 'signup') {
      w.fbq?.('track', 'CompleteRegistration', { status: true });
      w.gtag?.('event', 'sign_up', { method: 'email' });
    }
  } catch {
    // non-blocking
  }
}

export function useWebPaidPageVisit(
  isOpen: boolean,
  metadata: Record<string, unknown> = {},
  userId?: string | number | null
): void {
  const wasOpenRef = useRef(false);
  const latestRef = useRef({ metadata, userId });

  useEffect(() => {
    latestRef.current = { metadata, userId };
  }, [metadata, userId]);

  useEffect(() => {
    const active = Boolean(isOpen);
    if (active && !wasOpenRef.current) {
      wasOpenRef.current = true;
      trackUnifiedWebEvent({
        eventName: 'paid_page_visit',
        userId: latestRef.current.userId,
        metadata: latestRef.current.metadata,
      });
    } else if (!active) {
      wasOpenRef.current = false;
    }
  }, [isOpen]);
}

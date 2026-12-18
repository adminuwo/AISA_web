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

async function getWebAnalytics(): Promise<Analytics | null> {
  if (typeof window === 'undefined' || !isFirebaseWebConfigured()) return null;
  if (!analyticsPromise) {
    analyticsPromise = (async () => {
      try {
        const supported = await isSupported();
        if (!supported) return null;
        const app: FirebaseApp = getApps().length
          ? getApps()[0]
          : initializeApp(firebaseWebConfig);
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

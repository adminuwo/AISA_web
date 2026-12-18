'use client';

import { Analytics, getAnalytics, isSupported, logEvent, setUserId, setUserProperties } from 'firebase/analytics';
import { FirebaseApp, getApps, initializeApp } from 'firebase/app';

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
    setUserId(analytics, uid);
    setUserProperties(analytics, {
      plan: String(user?.plan || (uid ? 'free' : 'guest')).toLowerCase(),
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

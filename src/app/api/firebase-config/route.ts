import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Exposes non-secret public Firebase Web SDK client configuration at runtime
 * so Azure Container App environment variables work without requiring Docker build args.
 */
export function GET() {
  const apiKey = (process.env.NEXT_PUBLIC_FIREBASE_API_KEY || '').trim();
  const appId = (process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '').trim();
  const projectId = (process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'ai-mall-484810').trim();

  if (!apiKey || !appId || !projectId) {
    return NextResponse.json({ configured: false }, { status: 200 });
  }

  return NextResponse.json(
    {
      configured: true,
      config: {
        apiKey,
        authDomain: (
          process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'ai-mall-484810.firebaseapp.com'
        ).trim(),
        projectId,
        storageBucket: (process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || '').trim(),
        messagingSenderId: (
          process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '743928421487'
        ).trim(),
        appId,
        measurementId: (process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID || '').trim(),
      },
    },
    {
      headers: {
        'Cache-Control': 'public, max-age=300',
      },
    }
  );
}

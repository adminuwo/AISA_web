'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, Smartphone, Sparkles } from 'lucide-react';
import { LoginRequiredModal } from '@/components/LoginRequiredModal';
import { useAuth } from '@/context/AuthContext';

export function AgentDetailActions({
  agentName,
  webUrl,
  playStoreUrl,
  appStoreUrl,
}: {
  agentName: string;
  webUrl?: string;
  playStoreUrl?: string;
  appStoreUrl?: string;
}) {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [loginPromptAction, setLoginPromptAction] = useState<string | null>(null);

  const requireLogin = (actionLabel: string): boolean => {
    if (isAuthenticated) return true;
    setLoginPromptAction(actionLabel);
    return false;
  };

  const handleOpenExternal = (url: string, actionLabel: string) => {
    if (!requireLogin(actionLabel)) return;
    const safeUrl = String(url || '').trim();
    if (!/^https?:\/\//i.test(safeUrl)) return;
    window.open(safeUrl, '_blank', 'noopener,noreferrer');
  };

  const handleTryChat = () => {
    if (!requireLogin('deploy or use marketplace agents')) return;
    router.push(
      `/chat?initialPrompt=${encodeURIComponent(
        `Act as ${agentName} and help me get started.`
      )}`
    );
  };

  return (
    <>
      <div className="mt-8 flex flex-wrap gap-3">
        {webUrl && (
          <button
            type="button"
            onClick={() => handleOpenExternal(webUrl, 'deploy or use marketplace agents')}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95"
            style={{ background: 'var(--primary)' }}
          >
            <span>Launch {agentName}</span>
            <ExternalLink className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={handleTryChat}
          className="inline-flex items-center gap-2 rounded-xl border px-5 py-2.5 text-sm font-bold transition hover:opacity-90"
          style={{
            background: 'var(--pill-bg)',
            borderColor: 'var(--card-border)',
            color: 'var(--primary-text)',
          }}
        >
          <Sparkles className="h-4 w-4" />
          <span>Try in AISA™ Chat</span>
        </button>

        {playStoreUrl && (
          <button
            type="button"
            onClick={() =>
              handleOpenExternal(playStoreUrl, 'open or install marketplace agents')
            }
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:opacity-90"
            style={{
              background: 'var(--input-bg)',
              borderColor: 'var(--card-border)',
              color: 'var(--text-dark)',
            }}
          >
            <Smartphone className="h-4 w-4" />
            <span>Google Play</span>
          </button>
        )}

        {appStoreUrl && (
          <button
            type="button"
            onClick={() =>
              handleOpenExternal(appStoreUrl, 'open or install marketplace agents')
            }
            className="inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition hover:opacity-90"
            style={{
              background: 'var(--input-bg)',
              borderColor: 'var(--card-border)',
              color: 'var(--text-dark)',
            }}
          >
            <Smartphone className="h-4 w-4" />
            <span>App Store</span>
          </button>
        )}
      </div>

      <LoginRequiredModal
        visible={Boolean(loginPromptAction)}
        actionLabel={loginPromptAction || 'continue'}
        onClose={() => setLoginPromptAction(null)}
      />
    </>
  );
}


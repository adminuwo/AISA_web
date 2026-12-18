'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BackButton } from '@/components/BackButton';
import { MarkdownMessage } from '@/components/MarkdownMessage';
import { useAuth } from '@/context/AuthContext';
import { parseClarifyingMessage } from '@/utils/clarifyingQuestions';
import {
  ChatMessageRecord,
  continueSharedChatSession,
  getSharedChatPublic,
} from '@/services/aiMallApi';
import { setStoredPendingShareId } from '@/services/webStorage';

export default function SharedChatPage() {
  const params = useParams<{ shareId: string }>();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const shareId = params?.shareId || '';

  const [title, setTitle] = useState('Shared AISA™ Chat');
  const [messages, setMessages] = useState<ChatMessageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [continuing, setContinuing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!shareId) return;
    (async () => {
      try {
        const res = await getSharedChatPublic(shareId);
        if (res.title) setTitle(res.title);
        setMessages(res.messages);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Shared chat not found.');
      } finally {
        setLoading(false);
      }
    })();
  }, [shareId]);

  const handleContinue = async () => {
    if (!isAuthenticated) {
      if (shareId) setStoredPendingShareId(shareId);
      router.push('/chat');
      return;
    }
    setContinuing(true);
    try {
      const forked = await continueSharedChatSession(shareId);
      router.push(`/chat?sessionId=${encodeURIComponent(forked.sessionId)}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to continue chat.');
      setContinuing(false);
    }
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="mb-4">
          <BackButton fallbackHref="/chat" />
        </div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold"
              style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Shared AISA™ Conversation
            </span>
            <h1 className="mt-2 text-2xl font-extrabold" style={{ color: 'var(--text-dark)' }}>
              {title}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => void handleContinue()}
            disabled={continuing || loading || Boolean(error)}
            className="inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-50"
            style={{ background: 'var(--primary)' }}
          >
            <span>{continuing ? 'Opening...' : 'Continue in AISA™'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {loading ? (
          <div className="aisa-card rounded-2xl p-8 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
            Loading shared conversation...
          </div>
        ) : error ? (
          <div className="aisa-card rounded-2xl p-8 text-center">
            <p className="text-sm text-rose-500">{error}</p>
            <Link
              href="/"
              className="mt-4 inline-block text-xs font-bold underline"
              style={{ color: 'var(--primary-text)' }}
            >
              Go to AISA™ Home
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((m, idx) => {
              const isUser = String(m.role) !== 'assistant' && String(m.role) !== 'model';
              const text = m.content || m.text || m.message || '';
              return (
                <div key={m._id || m.id || idx} className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 ${isUser ? 'text-white' : 'aisa-card'}`}
                    style={isUser ? { background: 'var(--primary)' } : { color: 'var(--text-dark)' }}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap text-sm">{text}</p>
                    ) : (
                      <MarkdownMessage content={parseClarifyingMessage(text).copyText} />
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AppShell>
  );
}


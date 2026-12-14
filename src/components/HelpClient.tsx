'use client';

import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Send } from 'lucide-react';
import { TranslationStrings } from '@/constants/i18n';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePopup } from '@/context/PopupContext';
import { supportApi } from '@/services/userWorkspaceApi';
import { DEFAULT_HELP_FAQS, type HelpFaqItem } from '@/constants/helpFaqs';

export { DEFAULT_HELP_FAQS, type HelpFaqItem };

const ISSUE_OPTIONS: ReadonlyArray<{
  value: string;
  labelKey: keyof TranslationStrings;
}> = [
  { value: 'General Inquiry', labelKey: 'helpIssueGeneral' },
  { value: 'Technical Support', labelKey: 'helpIssueTech' },
  { value: 'Account Access', labelKey: 'helpIssueAccount' },
  { value: 'Payment Issue', labelKey: 'helpIssuePayment' },
  { value: 'Refund Request', labelKey: 'helpIssueRefund' },
  { value: 'Other', labelKey: 'helpIssueOther' },
];

export function HelpClient({
  faqs,
  showPageHeader = false,
}: {
  faqs: HelpFaqItem[];
  showPageHeader?: boolean;
}) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const { showPopup } = usePopup();

  const isDefaultFaqs =
    faqs === DEFAULT_HELP_FAQS ||
    (faqs.length === DEFAULT_HELP_FAQS.length &&
      faqs[0]?.id === DEFAULT_HELP_FAQS[0]?.id);

  const resolvedFaqs: HelpFaqItem[] =
    isDefaultFaqs
      ? [
          {
            id: 'what-is-aisa',
            question: t('helpFaq1Q') || DEFAULT_HELP_FAQS[0].question,
            answer: t('helpFaq1A') || DEFAULT_HELP_FAQS[0].answer,
          },
          {
            id: 'sync-mobile-web',
            question: t('helpFaq2Q') || DEFAULT_HELP_FAQS[1].question,
            answer: t('helpFaq2A') || DEFAULT_HELP_FAQS[1].answer,
          },
          {
            id: 'ai-mall-agents',
            question: t('helpFaq3Q') || DEFAULT_HELP_FAQS[2].question,
            answer: t('helpFaq3A') || DEFAULT_HELP_FAQS[2].answer,
          },
          {
            id: 'privacy-security',
            question: t('helpFaq4Q') || DEFAULT_HELP_FAQS[3].question,
            answer: t('helpFaq4A') || DEFAULT_HELP_FAQS[3].answer,
          },
          {
            id: 'upgrade-plans',
            question: t('helpFaq5Q') || DEFAULT_HELP_FAQS[4].question,
            answer: t('helpFaq5A') || DEFAULT_HELP_FAQS[4].answer,
          },
        ]
      : faqs;

  const [tab, setTab] = useState<'knowledge' | 'support'>('knowledge');
  const [expandedId, setExpandedId] = useState<string | null>(resolvedFaqs[0]?.id || null);
  const [issueType, setIssueType] = useState<string>('General Inquiry');
  const [email, setEmail] = useState(user?.email || '');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user?.email) setEmail((prev) => prev || user.email);
  }, [user?.email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    if (!message.trim()) {
      const missingText = t('helpMissingMsg') || 'Please describe your issue or question.';
      setErrorMsg(missingText);
      showPopup({
        type: 'error',
        title: t('helpMissingTitle') || 'Missing Details',
        message: missingText,
      });
      return;
    }
    setSubmitting(true);
    try {
      await supportApi.submitTicket({
        email: email.trim() || user?.email || 'guest@aisa24.com',
        senderName: user?.name || 'AISA Web User',
        issueType,
        subject: issueType,
        message: message.trim(),
        userId: user?.id || user?._id || null,
      });
      setMessage('');
      const doneText =
        t('helpSubmittedMsg') ||
        'Thank you! Our AISA™ support team has received your ticket and will respond shortly.';
      setStatusMsg(doneText);
      showPopup({
        type: 'success',
        title: t('helpSubmittedTitle') || 'Ticket Submitted',
        message: doneText,
      });
    } catch (err) {
      const failText =
        err instanceof Error ? err.message : 'Unable to submit ticket right now.';
      setErrorMsg(failText);
      showPopup({
        type: 'error',
        title: t('helpSupportNotice') || 'Support Notice',
        message: failText,
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {showPageHeader && (
        <header className="mb-2 space-y-2">
          <span
            className="inline-block rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider"
            style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
          >
            {t('knowledgeBase') || 'Support & Knowledge Base'}
          </span>
          <h1
            className="text-3xl font-extrabold tracking-tight sm:text-4xl"
            style={{ color: 'var(--text-dark)' }}
          >
            {t('helpSupport') || 'Help & Support'}
          </h1>
        </header>
      )}

      <div
        className="inline-flex rounded-2xl border p-1"
        style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
      >
        <button
          type="button"
          onClick={() => setTab('knowledge')}
          className="rounded-xl px-5 py-2 text-xs font-bold transition"
          style={{
            background: tab === 'knowledge' ? 'var(--primary)' : 'transparent',
            color: tab === 'knowledge' ? '#FFFFFF' : 'var(--text-muted)',
          }}
        >
          {t('knowledgeBase') || 'Knowledge Base & FAQ'}
        </button>
        <button
          type="button"
          onClick={() => setTab('support')}
          className="rounded-xl px-5 py-2 text-xs font-bold transition"
          style={{
            background: tab === 'support' ? 'var(--primary)' : 'transparent',
            color: tab === 'support' ? '#FFFFFF' : 'var(--text-muted)',
          }}
        >
          {t('supportDesk') || 'Support Desk'}
        </button>
      </div>

      {tab === 'knowledge' ? (
        <div className="space-y-3">
          {resolvedFaqs.map((faq) => {
            const open = expandedId === faq.id;
            return (
              <div key={faq.id} className="aisa-card rounded-2xl p-4 sm:p-5">
                <button
                  type="button"
                  onClick={() => setExpandedId(open ? null : faq.id)}
                  className="flex w-full items-center justify-between gap-3 text-left"
                  aria-expanded={open}
                >
                  <h2 className="text-sm font-bold sm:text-base" style={{ color: 'var(--text-dark)' }}>
                    {faq.question}
                  </h2>
                  {open ? (
                    <ChevronUp className="h-4 w-4 shrink-0" />
                  ) : (
                    <ChevronDown className="h-4 w-4 shrink-0" />
                  )}
                </button>
                {open && (
                  <p className="mt-3 text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                    {faq.answer}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="aisa-card space-y-4 rounded-3xl p-6">
          <h2 className="text-lg font-extrabold" style={{ color: 'var(--text-dark)' }}>
            {t('supportDesk') || 'Support Desk'}
          </h2>

          {errorMsg && (
            <div className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-dark)' }}>
                {t('issueType') || 'Issue Type'}
              </label>
              <select
                value={issueType}
                onChange={(e) => setIssueType(e.target.value)}
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{
                  background: 'var(--input-bg)',
                  borderColor: 'var(--border-light)',
                  color: 'var(--text-dark)',
                }}
              >
                {ISSUE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {t(opt.labelKey) || opt.value}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-dark)' }}>
                {t('emailAddress') || 'Email Address'}
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('enterYourEmail') || 'you@example.com'}
                className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none"
                style={{
                  background: 'var(--input-bg)',
                  borderColor: 'var(--border-light)',
                  color: 'var(--text-dark)',
                }}
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold" style={{ color: 'var(--text-dark)' }}>
              {t('describeIssue') || 'Describe your issue'}
            </label>
            <textarea
              rows={5}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                t('describeIssuePlaceholder') ||
                'Describe your issue, feedback, or plan upgrade inquiry...'
              }
              className="w-full rounded-xl border p-3 text-sm outline-none"
              style={{
                background: 'var(--input-bg)',
                borderColor: 'var(--border-light)',
                color: 'var(--text-dark)',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-xs font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60"
            style={{ background: 'var(--primary)' }}
          >
            <Send className="h-4 w-4" />
            <span>
              {submitting
                ? t('checkingBtn') || 'Submitting...'
                : t('submitTicket') || 'Submit Ticket'}
            </span>
          </button>
        </form>
      )}
    </div>
  );
}


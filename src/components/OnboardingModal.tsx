'use client';

import React, { useState } from 'react';
import { usePathname } from 'next/navigation';
import { Check, Sparkles } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { updateAiProfile } from '@/services/userWorkspaceApi';

const ROLE_OPTIONS = [
  'Student',
  'Working Professional',
  'Software Developer / IT Professional',
  'Business Owner / Entrepreneur',
  'Freelancer / Consultant',
  'Teacher / Educator',
  'Researcher / Academic',
  'Job Seeker',
  'Content Creator',
  'Designer / Creative Professional',
  'Government Employee',
  'Homemaker',
  'Other',
];

const USE_CASE_OPTIONS = [
  'Learning & Education',
  'Coding & Software Development',
  'Work & Productivity',
  'Business & Entrepreneurship',
  'Research & Analysis',
  'Writing & Content Creation',
  'Career & Job Preparation',
  'Marketing & Social Media',
  'Data Analysis',
  'Creative Ideas & Brainstorming',
  'Personal Assistance & Daily Tasks',
  'Other',
];

export function OnboardingModal() {
  const pathname = usePathname();
  const { user, isAuthenticated, updateLocalUser } = useAuth();
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [roles, setRoles] = useState<string[]>([]);
  const [customRole, setCustomRole] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [customInterests, setCustomInterests] = useState('');
  const [aboutUser, setAboutUser] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const isChatScreen = pathname === '/chat' || pathname?.startsWith('/chat/');
  const shouldShow =
    isChatScreen &&
    isAuthenticated &&
    Boolean(user) &&
    user?.personalizations?.onboardingCompleted !== true &&
    (!user?.personalizations?.onboardingSnoozed ||
      Number(user?.personalizations?.chatsSinceOnboardingSkip || 0) >= 3);

  if (!shouldShow) return null;

  const toggleItem = (list: string[], setList: (v: string[]) => void, item: string) => {
    setError('');
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleNext = () => {
    setError('');
    if (step === 1) {
      if (!roles.length) {
        setError('Please select at least one option that describes you.');
        return;
      }
      if (roles.includes('Other') && !customRole.trim()) {
        setError('Please tell us what you do.');
        return;
      }
      setStep(2);
      return;
    }
    if (step === 2) {
      if (!interests.length) {
        setError('Please select at least one way you plan to use AISA.');
        return;
      }
      if (interests.includes('Other') && !customInterests.trim()) {
        setError('Please specify your custom use case.');
        return;
      }
      setStep(3);
    }
  };

  const handleSave = async (skipped = false) => {
    setSaving(true);
    setError('');
    const payload = skipped
      ? {
          onboardingCompleted: false,
          onboardingSnoozed: true,
          chatsSinceOnboardingSkip: 0,
        }
      : {
          roles,
          customRole: roles.includes('Other') ? customRole.trim() : '',
          interests,
          customInterests: interests.includes('Other') ? customInterests.trim() : '',
          aboutUser: aboutUser.trim(),
          onboardingCompleted: true,
          onboardingSnoozed: false,
          chatsSinceOnboardingSkip: 0,
        };

    try {
      const res = await updateAiProfile(payload);
      updateLocalUser({
        personalizations: res.personalizations || {
          ...(user?.personalizations || {}),
          onboardingCompleted: Boolean(payload.onboardingCompleted),
          onboardingSnoozed: Boolean(payload.onboardingSnoozed),
          chatsSinceOnboardingSkip: Number(payload.chatsSinceOnboardingSkip || 0),
        },
      });
    } catch {
      updateLocalUser({
        personalizations: {
          ...(user?.personalizations || {}),
          onboardingCompleted: Boolean(payload.onboardingCompleted),
          onboardingSnoozed: Boolean(payload.onboardingSnoozed),
          chatsSinceOnboardingSkip: Number(payload.chatsSinceOnboardingSkip || 0),
        },
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-3 backdrop-blur-sm sm:p-6">
      <div
        className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border shadow-2xl"
        style={{
          background: 'var(--card-bg)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-dark)',
        }}
      >
        {/* Header */}
        <div
          className="border-b px-5 py-4 sm:px-7"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-white shadow-md"
              style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)' }}
            >
              <Sparkles className="h-5 w-5" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-extrabold tracking-tight sm:text-xl">
                Let&apos;s personalize your AISA experience
              </h2>
              <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                Tell us a little about yourself so AISA can provide more relevant answers and assistance.
              </p>
            </div>
          </div>

          {/* Progress indicator */}
          <div className="mt-4 flex items-center gap-2">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className="h-1.5 flex-1 rounded-full transition-all"
                style={{
                  background:
                    s <= step
                      ? 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)'
                      : 'var(--border-subtle)',
                }}
              />
            ))}
            <span className="ml-2 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
              Step {step} of 3
            </span>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-7">
          {step === 1 && (
            <div>
              <p className="text-sm font-bold sm:text-base">
                Which best describes you?{' '}
                <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                  (Select all that apply)
                </span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {ROLE_OPTIONS.map((opt) => {
                  const active = roles.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleItem(roles, setRoles, opt)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                        active ? 'border-indigo-500 text-white shadow-sm' : 'hover:border-indigo-400'
                      }`}
                      style={
                        active
                          ? { background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }
                          : {
                              background: 'var(--input-bg, transparent)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-dark)',
                            }
                      }
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      {opt}
                    </button>
                  );
                })}
              </div>
              {roles.includes('Other') && (
                <div className="mt-4">
                  <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Tell us what you do.
                  </label>
                  <input
                    type="text"
                    value={customRole}
                    onChange={(e) => {
                      setError('');
                      setCustomRole(e.target.value);
                    }}
                    placeholder="Example: Digital Marketer, Doctor, Lawyer, Farmer, CA, etc."
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    style={{
                      background: 'var(--input-bg, transparent)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-dark)',
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div>
              <p className="text-sm font-bold sm:text-base">
                What do you mainly use AISA for?{' '}
                <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                  (Select all that apply)
                </span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                {USE_CASE_OPTIONS.map((opt) => {
                  const active = interests.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => toggleItem(interests, setInterests, opt)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                        active ? 'border-indigo-500 text-white shadow-sm' : 'hover:border-indigo-400'
                      }`}
                      style={
                        active
                          ? { background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }
                          : {
                              background: 'var(--input-bg, transparent)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-dark)',
                            }
                      }
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      {opt}
                    </button>
                  );
                })}
              </div>
              {interests.includes('Other') && (
                <div className="mt-4">
                  <label className="mb-1.5 block text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Tell us what else you use AISA for.
                  </label>
                  <input
                    type="text"
                    value={customInterests}
                    onChange={(e) => {
                      setError('');
                      setCustomInterests(e.target.value);
                    }}
                    placeholder="Describe your custom use case..."
                    className="w-full rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                    style={{
                      background: 'var(--input-bg, transparent)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-dark)',
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div>
              <p className="text-sm font-bold sm:text-base">
                Tell us a little more about yourself.{' '}
                <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                  (Optional)
                </span>
              </p>
              <textarea
                rows={4}
                value={aboutUser}
                onChange={(e) => setAboutUser(e.target.value)}
                placeholder="Tell AISA about yourself, your work, interests, current projects, or anything that helps it understand you better."
                className="mt-3 w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
                style={{
                  background: 'var(--input-bg, transparent)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-dark)',
                }}
              />
              <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
                Example: &ldquo;I&apos;m a computer science student learning web development and preparing for technical interviews.&rdquo;
              </p>
            </div>
          )}

          {error && <p className="mt-3 text-xs font-semibold text-red-500">{error}</p>}
        </div>

        {/* Footer */}
        <div
          className="flex flex-wrap items-center justify-between gap-2.5 border-t px-5 py-4 sm:px-7"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="flex items-center gap-2">
            {step > 1 && (
              <button
                type="button"
                disabled={saving}
                onClick={() => {
                  setError('');
                  setStep((s) => (s === 3 ? 2 : 1));
                }}
                className="rounded-xl border px-4 py-2 text-sm font-semibold transition hover:opacity-80"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-dark)' }}
              >
                Back
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(true)}
              className="rounded-xl px-3 py-2 text-sm font-semibold transition hover:opacity-80 disabled:opacity-50"
              style={{ color: 'var(--text-muted)' }}
            >
              Skip
            </button>
          </div>

          {step < 3 ? (
            <button
              type="button"
              onClick={handleNext}
              className="rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-md transition hover:opacity-95"
              style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleSave(false)}
              className="rounded-xl px-6 py-2.5 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
              style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
            >
              {saving ? 'Saving...' : 'Finish & Continue'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

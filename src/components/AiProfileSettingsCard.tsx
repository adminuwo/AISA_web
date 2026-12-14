'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, UserCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getAiProfile, updateAiProfile } from '@/services/userWorkspaceApi';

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

export function AiProfileSettingsCard({ defaultExpanded = false }: { defaultExpanded?: boolean }) {
  const router = useRouter();
  const { user, isAuthenticated, updateLocalUser } = useAuth();
  const [roles, setRoles] = useState<string[]>([]);
  const [customRole, setCustomRole] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [customInterests, setCustomInterests] = useState('');
  const [aboutUser, setAboutUser] = useState('');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState('');

  useEffect(() => {
    if (!isAuthenticated) return;
    let mounted = true;
    getAiProfile()
      .then((p) => {
        if (!mounted) return;
        setRoles(p.roles || []);
        setCustomRole(p.customRole || '');
        setInterests(p.interests || []);
        setCustomInterests(p.customInterests || '');
        setAboutUser(p.aboutUser || '');
        setUpdatedAt(p.profileUpdatedAt || null);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, [isAuthenticated]);

  if (!isAuthenticated || !user) return null;

  const toggle = (list: string[], setList: (v: string[]) => void, item: string) => {
    setSavedMsg('');
    setList(list.includes(item) ? list.filter((x) => x !== item) : [...list, item]);
  };

  const handleSave = async () => {
    setSaving(true);
    setSavedMsg('');
    try {
      const res = await updateAiProfile({
        roles,
        customRole: roles.includes('Other') ? customRole.trim() : '',
        interests,
        customInterests: interests.includes('Other') ? customInterests.trim() : '',
        aboutUser: aboutUser.trim(),
        onboardingCompleted: true,
        onboardingSnoozed: false,
        chatsSinceOnboardingSkip: 0,
      });
      if (res.personalizations) {
        updateLocalUser({ personalizations: res.personalizations });
      }
      setUpdatedAt(res.userProfile?.profileUpdatedAt || new Date().toISOString());
      setSavedMsg('AI profile saved.');
      if (defaultExpanded) {
        router.back();
      } else {
        setExpanded(false);
      }
    } catch {
      setSavedMsg('Failed to save AI profile.');
    } finally {
      setSaving(false);
    }
  };

  if (!defaultExpanded) {
    return (
      <button
        type="button"
        onClick={() => window.location.assign('/ai-profile')}
        className="flex w-full items-center justify-between py-3 text-left transition hover:opacity-80"
        style={{ borderColor: 'var(--border-light)' }}
      >
        <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-dark)' }}>
          <UserCheck className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
          <span>AI Personal Context</span>
        </span>
        <span
          className="rounded-xl px-4 py-1.5 text-xs font-bold text-white shadow-sm"
          style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
        >
          Edit
        </span>
      </button>
    );
  }

  return (
    <section className="aisa-card rounded-3xl p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-xl text-white"
            style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)' }}
          >
            <UserCheck className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold sm:text-lg" style={{ color: 'var(--text-dark)' }}>
              AI Personal Context
            </h2>
          </div>
        </div>
        {!defaultExpanded && (
          <button
            type="button"
            onClick={() => router.push('/ai-profile')}
            className="rounded-xl px-4 py-2 text-xs font-bold text-white shadow-sm transition hover:opacity-95 sm:text-sm"
            style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
          >
            Edit
          </button>
        )}
      </div>

      {savedMsg && !expanded && (
        <p className="mt-3 text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
          {savedMsg}
        </p>
      )}

      {expanded && (
      <div className="mt-5 space-y-5">
        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
            Roles
          </p>
          <div className="flex flex-wrap gap-2">
            {ROLE_OPTIONS.map((opt) => {
              const active = roles.includes(opt);
              if (!defaultExpanded) {
    return (
      <button
        type="button"
        onClick={() => window.location.assign('/ai-profile')}
        className="flex w-full items-center justify-between py-3 text-left transition hover:opacity-80"
        style={{ borderColor: 'var(--border-light)' }}
      >
        <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-dark)' }}>
          <UserCheck className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
          <span>AI Personal Context</span>
        </span>
        <span
          className="rounded-xl px-4 py-1.5 text-xs font-bold text-white shadow-sm"
          style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
        >
          Edit
        </span>
      </button>
    );
  }

  return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggle(roles, setRoles, opt)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    active ? 'border-indigo-500 text-white' : ''
                  }`}
                  style={
                    active
                      ? { background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }
                      : { borderColor: 'var(--border-subtle)', color: 'var(--text-dark)' }
                  }
                >
                  {active && <Check className="h-3 w-3" />}
                  {opt}
                </button>
              );
            })}
          </div>
          {roles.includes('Other') && (
            <input
              type="text"
              value={customRole}
              onChange={(e) => setCustomRole(e.target.value)}
              placeholder="Tell us what you do..."
              className="mt-3 w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
              style={{
                background: 'var(--input-bg, transparent)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-dark)',
              }}
            />
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
            Mainly Use AISA For / Interests
          </p>
          <div className="flex flex-wrap gap-2">
            {USE_CASE_OPTIONS.map((opt) => {
              const active = interests.includes(opt);
              if (!defaultExpanded) {
    return (
      <button
        type="button"
        onClick={() => window.location.assign('/ai-profile')}
        className="flex w-full items-center justify-between py-3 text-left transition hover:opacity-80"
        style={{ borderColor: 'var(--border-light)' }}
      >
        <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-dark)' }}>
          <UserCheck className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
          <span>AI Personal Context</span>
        </span>
        <span
          className="rounded-xl px-4 py-1.5 text-xs font-bold text-white shadow-sm"
          style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
        >
          Edit
        </span>
      </button>
    );
  }

  return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggle(interests, setInterests, opt)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                    active ? 'border-indigo-500 text-white' : ''
                  }`}
                  style={
                    active
                      ? { background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }
                      : { borderColor: 'var(--border-subtle)', color: 'var(--text-dark)' }
                  }
                >
                  {active && <Check className="h-3 w-3" />}
                  {opt}
                </button>
              );
            })}
          </div>
          {interests.includes('Other') && (
            <input
              type="text"
              value={customInterests}
              onChange={(e) => setCustomInterests(e.target.value)}
              placeholder="Custom use case..."
              className="mt-3 w-full rounded-xl border px-3.5 py-2 text-sm outline-none focus:border-indigo-500"
              style={{
                background: 'var(--input-bg, transparent)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-dark)',
              }}
            />
          )}
        </div>

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wide" style={{ color: 'var(--text-muted)' }}>
            About Me
          </p>
          <textarea
            rows={3}
            value={aboutUser}
            onChange={(e) => setAboutUser(e.target.value)}
            placeholder="Tell AISA about yourself, your work, interests, or current projects..."
            className="w-full resize-none rounded-xl border px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500"
            style={{
              background: 'var(--input-bg, transparent)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-dark)',
            }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
            {savedMsg}
          </span>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="rounded-xl px-5 py-2.5 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
            style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
          >
            {saving ? 'Saving...' : 'Save AI Profile'}
          </button>
        </div>
      </div>
      )}
    </section>
  );
}


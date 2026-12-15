'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, UserCheck } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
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

const LABEL_HI: Record<string, string> = {
  Student: 'छात्र / छात्रा',
  'Working Professional': 'कार्यरत पेशेवर',
  'Software Developer / IT Professional': 'सॉफ्टवेयर डेवलपर / आईटी पेशेवर',
  'Business Owner / Entrepreneur': 'व्यवसाय मालिक / उद्यमी',
  'Freelancer / Consultant': 'फ्रीलांसर / सलाहकार',
  'Teacher / Educator': 'शिक्षक / प्रशिक्षक',
  'Researcher / Academic': 'शोधकर्ता / शिक्षाविद',
  'Job Seeker': 'नौकरी की तलाश में',
  'Content Creator': 'कंटेंट क्रिएटर',
  'Designer / Creative Professional': 'डिज़ाइनर / क्रिएटिव पेशेवर',
  'Government Employee': 'सरकारी कर्मचारी',
  Homemaker: 'गृहिणी',
  'Learning & Education': 'सीखना और शिक्षा',
  'Coding & Software Development': 'कोडिंग और सॉफ्टवेयर डेवलपमेंट',
  'Work & Productivity': 'काम और उत्पादकता',
  'Business & Entrepreneurship': 'व्यवसाय और उद्यमिता',
  'Research & Analysis': 'शोध और विश्लेषण',
  'Writing & Content Creation': 'लेखन और कंटेंट निर्माण',
  'Career & Job Preparation': 'करियर और नौकरी की तैयारी',
  'Marketing & Social Media': 'मार्केटिंग और सोशल मीडिया',
  'Data Analysis': 'डेटा विश्लेषण',
  'Creative Ideas & Brainstorming': 'रचनात्मक विचार और मंथन',
  'Personal Assistance & Daily Tasks': 'व्यक्तिगत सहायता और दैनिक कार्य',
  Other: 'अन्य',
};

export function AiProfileSettingsCard({ defaultExpanded = false }: { defaultExpanded?: boolean }) {
  const router = useRouter();
  const { user, isAuthenticated, updateLocalUser } = useAuth();
  const { language } = useLanguage();
  const isHindi = language?.name === 'Hindi';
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
          <span>{isHindi ? 'एआई व्यक्तिगत संदर्भ' : 'AI Personal Context'}</span>
        </span>
        <span
          className="rounded-xl px-4 py-1.5 text-xs font-bold text-white shadow-sm"
          style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
        >
          {isHindi ? 'संपादित करें' : 'Edit'}
        </span>
      </button>
    );
  }

  return (
    <section className="space-y-5">
      <h1 className="text-center text-xl font-extrabold sm:text-2xl" style={{ color: 'var(--text-dark)' }}>
        {isHindi ? 'एआई व्यक्तिगत संदर्भ' : 'AI Personal Context'}
      </h1>

      <div className="space-y-5">
        <div>
          <p className="mb-2.5 text-base font-extrabold uppercase tracking-wide" style={{ color: 'var(--primary)' }}>
            {isHindi ? 'भूमिकाएँ' : 'Roles'}
          </p>
          <div className="flex flex-wrap gap-2">
            {ROLE_OPTIONS.map((opt) => {
              const active = roles.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggle(roles, setRoles, opt)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    active ? 'border-indigo-500 text-white' : ''
                  }`}
                  style={
                    active
                      ? { background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }
                      : { borderColor: 'var(--border-subtle)', color: 'var(--text-dark)' }
                  }
                >
                  {active && <Check className="h-3 w-3" />}
                  {isHindi ? LABEL_HI[opt] || opt : opt}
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
          <p className="mb-2.5 text-base font-extrabold uppercase tracking-wide" style={{ color: 'var(--primary)' }}>
            {isHindi ? 'मुख्य उपयोग / रुचियाँ' : 'Mainly Use AISA For / Interests'}
          </p>
          <div className="flex flex-wrap gap-2">
            {USE_CASE_OPTIONS.map((opt) => {
              const active = interests.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggle(interests, setInterests, opt)}
                  className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                    active ? 'border-indigo-500 text-white' : ''
                  }`}
                  style={
                    active
                      ? { background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }
                      : { borderColor: 'var(--border-subtle)', color: 'var(--text-dark)' }
                  }
                >
                  {active && <Check className="h-3 w-3" />}
                  {isHindi ? LABEL_HI[opt] || opt : opt}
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
          <p className="mb-2.5 text-base font-extrabold uppercase tracking-wide" style={{ color: 'var(--primary)' }}>
            {isHindi ? 'मेरे बारे में' : 'About Me'}
          </p>
          <textarea
            rows={3}
            value={aboutUser}
            onChange={(e) => setAboutUser(e.target.value)}
            placeholder={
              isHindi
                ? 'AISA को अपने, अपने काम, रुचियों या वर्तमान प्रोजेक्ट्स के बारे में बताएं...'
                : 'Tell AISA about yourself, your work, interests, or current projects...'
            }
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
            {saving ? (isHindi ? 'सहेजा जा रहा है...' : 'Saving...') : isHindi ? 'एआई प्रोफ़ाइल सहेजें' : 'Save AI Profile'}
          </button>
        </div>
      </div>
    </section>
  );
}


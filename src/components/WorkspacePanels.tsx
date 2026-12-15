'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  Brain,
  Camera,
  Check,
  ChevronDown,
  ChevronRight,
  Crown,
  Diamond,
  Eye,
  EyeOff,
  Globe,
  HelpCircle,
  Info,
  KeyRound,
  Languages,
  Laptop,
  Layers,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Palette,
  Play,
  Plus,
  Search,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Square,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { AboutAisaView } from '@/components/AboutAisaView';
import { DEFAULT_HELP_FAQS, HelpClient } from '@/components/HelpClient';
import { LegalPoliciesView } from '@/components/LegalPoliciesView';
import { ToggleSwitch } from '@/components/ToggleSwitch';
import { UserAvatar } from '@/components/UserAvatar';
import { COUNTRY_REGIONS } from '@/constants/i18n';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { AiProfileSettingsCard } from '@/components/AiProfileSettingsCard';
import { usePopup } from '@/context/PopupContext';
import { AppThemeName, useTheme } from '@/context/ThemeContext';
import { voiceApi } from '@/services/aiMallApi';
import {
  ActiveDeviceSession,
  UserMemoryItem,
  addUserMemory,
  changeMyPassword,
  clearUserMemories,
  deleteMyAccount,
  deleteUserMemory,
  getActiveSessions,
  getUserMemories,
  getUserProfile,
  revokeDeviceSession,
  updatePersonalizations,
  updateUserProfile,
  uploadUserAvatar,
} from '@/services/userWorkspaceApi';
import {
  AISA_NEURAL_VOICES,
  VOICE_PITCH_OPTIONS,
  VOICE_PRESETS,
  VOICE_SPEED_OPTIONS,
  getNeuralVoiceById,
  getSamplePhraseForLanguage,
} from '@/utils/voiceSettings';
import { pickFileWithSafeStartDir } from '@/utils/webFilePicker';

export const AISA_PLANS = [
  {
    id: 'free',
    name: 'AISA™ Free',
    price: '₹0 / month',
    desc: 'Everything you need to chat with AISA™ and explore essential AI Mall agents.',
    icon: Sparkles,
    highlight: false,
    features: [
      'Multilingual AI Chat in 19+ languages',
      'Voice input & speech synthesis',
      'Access to free AI Mall Marketplace agents',
      'Synced across Web, Android, and iOS',
    ],
    ctaLabel: 'Start Using Free',
    ctaHref: '/chat',
  },
  {
    id: 'pro',
    name: 'AISA™ Pro',
    price: 'Pro Tier',
    desc: 'Priority speed, higher usage limits, and full access to premium AI Mall tools.',
    icon: Diamond,
    highlight: true,
    features: [
      'Everything in Free + Priority AI throughput',
      'Full access to premium specialized AI agents',
      'Extended document & image analysis',
      'Priority customer support',
    ],
    ctaLabel: 'Upgrade via Support',
    ctaHref: '/help',
  },
  {
    id: 'team',
    name: 'AISA™ Team',
    price: 'Enterprise / Team',
    desc: 'Built for organizations deploying UWO Connect, AI Legal, and custom AI workflows.',
    icon: Crown,
    highlight: false,
    features: [
      'Team workspace & shared AI capabilities',
      'Dedicated onboarding & enterprise SLA',
      'Multi-agent automation support',
      'Custom billing & security controls',
    ],
    ctaLabel: 'Contact Sales / Support',
    ctaHref: '/help',
  },
];

export function PlansPanel({ onClose }: { onClose?: () => void }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const activePlanKey = (user?.plan || 'free').toLowerCase();

  const stripBullet = (s: string) => s.replace(/^[•·\-]\s*/, '');

  const localizedPlans = [
    {
      id: 'free',
      name: t('freePlanTitle') || 'Free Plan',
      price: t('freePlanPrice') || 'Free',
      desc:
        t('freePlanDesc') ||
        'Essential AISA™ workspace for daily questions, voice chat, and exploration.',
      icon: Sparkles,
      highlight: false,
      isCurrent: activePlanKey.includes('free') || !user?.plan,
      features: [
        stripBullet(t('planFeatureChat')),
        stripBullet(t('planFeatureVoice')),
        stripBullet(t('planFeatureAgents')),
      ],
      ctaLabel: t('currentPlanBadge') || 'CURRENT PLAN',
      ctaHref: '/chat',
    },
    {
      id: 'pro',
      name: t('proPlanTitle') || 'Pro Plan',
      price: t('proPlanPrice') || '₹499 / month',
      desc:
        t('proPlanDesc') ||
        'Faster priority AI responses, deeper context, and premium Marketplace agents.',
      icon: Diamond,
      highlight: true,
      isCurrent: activePlanKey.includes('pro'),
      features: [
        stripBullet(t('planFeatureChat')),
        stripBullet(t('planFeatureProAgents')),
        stripBullet(t('planFeaturePriority')),
      ],
      ctaLabel: t('upgradeViaSupportBtn') || 'Request Upgrade via Support',
      ctaHref: '/help',
    },
    {
      id: 'team',
      name: t('teamPlanTitle') || 'Business / Team',
      price: t('teamPlanPrice') || 'Custom',
      desc:
        t('teamPlanDesc') ||
        'Dedicated UWO™ ecosystem workflows, custom agents, and team support.',
      icon: Crown,
      highlight: false,
      isCurrent: activePlanKey.includes('team') || activePlanKey.includes('business'),
      features: [
        stripBullet(t('planFeatureProAgents')),
        stripBullet(t('planFeaturePriority')),
        stripBullet(t('planFeatureTeam')),
      ],
      ctaLabel: t('upgradeViaSupportBtn') || 'Request Upgrade via Support',
      ctaHref: '/help',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="text-center">
        <span
          className="inline-block rounded-full px-3.5 py-1 text-[11px] font-bold uppercase tracking-wider"
          style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
        >
          {t('planBtnLabel') || 'Plan'}
        </span>
        <h2
          className="mt-2.5 text-xl font-extrabold tracking-tight sm:text-2xl"
          style={{ color: 'var(--text-dark)' }}
        >
          {t('plansScreenTitle') || 'AISA™ Plans'}
        </h2>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {localizedPlans.map((plan) => {
          const Icon = plan.icon;
          return (
            <article
              key={plan.id}
              className="aisa-card flex flex-col justify-between rounded-3xl p-5"
              style={
                plan.highlight
                  ? { borderColor: 'var(--primary)', borderWidth: '1.5px' }
                  : undefined
              }
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="flex h-10 w-10 items-center justify-center rounded-2xl"
                    style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  {(plan.isCurrent || plan.highlight) && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase"
                      style={{ background: 'var(--primary)', color: '#FFFFFF' }}
                    >
                      {plan.isCurrent
                        ? t('activePlanBadge') || 'ACTIVE'
                        : t('proPlanTitle') || 'PRO'}
                    </span>
                  )}
                </div>
                <h3 className="mt-3.5 text-lg font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {plan.name}
                </h3>
                <div className="mt-0.5 text-sm font-bold" style={{ color: 'var(--primary-text)' }}>
                  {plan.price}
                </div>
                <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {plan.desc}
                </p>

                <ul
                  className="mt-4 space-y-2 border-t pt-4"
                  style={{ borderColor: 'var(--border-light)' }}
                >
                  {plan.features.map((feat) => (
                    <li
                      key={feat}
                      className="flex items-start gap-2 text-xs"
                      style={{ color: 'var(--text-dark)' }}
                    >
                      <Check
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--primary)' }}
                      />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {plan.id === 'free' && onClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-5 block w-full rounded-2xl py-2.5 text-center text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                  style={{ background: 'var(--primary)' }}
                >
                  {plan.isCurrent ? t('currentPlanBadge') || 'CURRENT PLAN' : plan.ctaLabel}
                </button>
              ) : (
                <Link
                  href={plan.ctaHref}
                  onClick={onClose}
                  className="mt-5 block w-full rounded-2xl py-2.5 text-center text-xs font-bold text-white shadow-sm transition hover:opacity-95"
                  style={{ background: 'var(--primary)' }}
                >
                  {plan.ctaLabel}
                </Link>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Full Mobile-Style Profile & Settings workspace (Hero Profile + Account Security
 * + Country/Language/Voice + Preferences). Used inside the enlarged Settings Modal
 * and on the /profile route.
 */
export function SettingsPanel({
  onClose,
  onSubModalChange,
}: {
  onClose?: () => void;
  onSubModalChange?: (open: boolean) => void;
}) {
  const router = useRouter();
  const { user, isAuthenticated, isBootstrapping, logout, updateLocalUser } = useAuth();
  const { themeName, setThemeName } = useTheme();
  const { showPopup } = usePopup();
  const {
    country,
    language,
    regionalLanguages,
    allLanguages,
    voicePref,
    setVoicePref,
    setCountryByCode,
    setLanguageByCode,
    t,
  } = useLanguage();

  const [name, setName] = useState(user?.name || '');
  const [sessions, setSessions] = useState<ActiveDeviceSession[]>([]);
  const [saveHistory, setSaveHistory] = useState(
    user?.personalizations?.saveHistory !== false
  );
  const [memoryEnabled, setMemoryEnabled] = useState(
    user?.personalizations?.memoryEnabled !== false
  );
  const [referenceChatHistory, setReferenceChatHistory] = useState(
    user?.personalizations?.referenceChatHistory !== false
  );
  const [memories, setMemories] = useState<UserMemoryItem[]>([]);
  const [newMemoryText, setNewMemoryText] = useState('');
  const [memoryLoading, setMemoryLoading] = useState(false);
  const [memorySaving, setMemorySaving] = useState(false);

  // Accordion panels matching mobile app's expandable/modal rows
  const [openSection, setOpenSection] = useState<
    'password' | 'devices' | 'country' | 'language' | 'voice' | 'theme' | 'memories' | null
  >(null);
  const [countrySearch, setCountrySearch] = useState('');
  const [showAllLangs, setShowAllLangs] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [infoModal, setInfoModal] = useState<'privacy' | 'help' | 'about' | null>(null);
  const [privacyTab, setPrivacyTab] = useState<'privacy' | 'terms' | 'cookies'>('privacy');
  const hydratedRef = useRef(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onSubModalChange?.(Boolean(infoModal));
    return () => {
      onSubModalChange?.(false);
    };
  }, [infoModal, onSubModalChange]);

  useEffect(() => {
    if (!infoModal) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopImmediatePropagation();
        setInfoModal(null);
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [infoModal]);

  const hydrate = useCallback(async () => {
    if (!isAuthenticated || hydratedRef.current) return;
    hydratedRef.current = true;
    try {
      const [profile, deviceList, memoryRes] = await Promise.all([
        getUserProfile(),
        getActiveSessions(),
        getUserMemories().catch(() => null),
      ]);
      if (profile.name) setName(profile.name);
      if (profile.personalizations) {
        setSaveHistory(profile.personalizations.saveHistory !== false);
        setMemoryEnabled(profile.personalizations.memoryEnabled !== false);
        setReferenceChatHistory(profile.personalizations.referenceChatHistory !== false);
        if (typeof profile.personalizations.voiceId === 'string' && profile.personalizations.voiceId.trim()) {
          setVoicePref({ voiceIdentifier: profile.personalizations.voiceId.trim().toLowerCase() });
        }
      }
      if (memoryRes) {
        setMemories(memoryRes.memories);
        setMemoryEnabled(memoryRes.memoryEnabled);
      }
      updateLocalUser({
        name: profile.name,
        avatar: profile.avatar,
        personalizations: profile.personalizations,
      });
      setSessions(deviceList);
    } catch {
      hydratedRef.current = false;
    }
  }, [isAuthenticated, updateLocalUser]);

  const refreshMemories = useCallback(async () => {
    if (!isAuthenticated) return;
    setMemoryLoading(true);
    try {
      const res = await getUserMemories();
      setMemories(res.memories);
      setMemoryEnabled(res.memoryEnabled);
    } catch {
      // Ignore transient errors
    } finally {
      setMemoryLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void hydrate();
  }, [hydrate]);

  useEffect(() => {
    setSaveHistory(user?.personalizations?.saveHistory !== false);
    setMemoryEnabled(user?.personalizations?.memoryEnabled !== false);
    setReferenceChatHistory(user?.personalizations?.referenceChatHistory !== false);
  }, [
    user?.personalizations?.saveHistory,
    user?.personalizations?.memoryEnabled,
    user?.personalizations?.referenceChatHistory,
  ]);

  const toggleSection = (key: typeof openSection) => {
    setOpenSection((prev) => {
      const next = prev === key ? null : key;
      if (next === 'memories' && isAuthenticated) {
        void refreshMemories();
      }
      return next;
    });
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      await updateUserProfile({ name: name.trim() });
      updateLocalUser({ name: name.trim() });
      const msg = t('displayNameSavedMsg') || 'Your display name has been updated.';
      setStatusMsg(msg);
      showPopup({
        type: 'success',
        title: t('savedTitle') || 'Saved',
        message: msg,
      });
    } catch (err) {
      const failMsg = err instanceof Error ? err.message : 'Failed to update profile.';
      setErrorMsg(failMsg);
      showPopup({
        type: 'error',
        title: 'Update Failed',
        message: failMsg,
      });
    } finally {
      setSaving(false);
    }
  };

  const processAvatarFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = String(reader.result || '');
        const url = await uploadUserAvatar(base64);
        updateLocalUser({ avatar: url });
        setStatusMsg('Profile photo updated.');
        showPopup({
          type: 'success',
          title: 'Profile Photo Updated',
          message: 'Your profile picture has been updated successfully.',
        });
      } catch (err) {
        const failMsg = err instanceof Error ? err.message : 'Avatar upload failed.';
        setErrorMsg(failMsg);
        showPopup({
          type: 'error',
          title: 'Upload Failed',
          message: failMsg,
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    processAvatarFile(file);
  };

  const handleAvatarButtonClick = async () => {
    const picked = await pickFileWithSafeStartDir('image');
    if (picked === 'fallback') {
      avatarInputRef.current?.click();
    } else if (picked) {
      processAvatarFile(picked);
    }
  };

  const handleThemeSelect = async (next: AppThemeName) => {
    setThemeName(next);
    if (isAuthenticated) {
      const nextP = { ...(user?.personalizations || {}), theme: next };
      updateLocalUser({ personalizations: nextP });
      try {
        await updatePersonalizations(nextP);
      } catch {
        // Ignore
      }
    }
  };

  const handleToggleHistory = async () => {
    const nextVal = !saveHistory;
    setSaveHistory(nextVal);
    if (!isAuthenticated) return;
    const nextP = { ...(user?.personalizations || {}), saveHistory: nextVal };
    updateLocalUser({ personalizations: nextP });
    try {
      await updatePersonalizations(nextP);
    } catch {
      // Ignore
    }
  };

  const handleToggleMemoryEnabled = async () => {
    const nextVal = !memoryEnabled;
    setMemoryEnabled(nextVal);
    if (!isAuthenticated) return;
    const nextP = { ...(user?.personalizations || {}), memoryEnabled: nextVal };
    updateLocalUser({ personalizations: nextP });
    try {
      await updatePersonalizations(nextP);
    } catch {
      // Ignore
    }
  };

  const handleToggleReferenceChatHistory = async () => {
    const nextVal = !referenceChatHistory;
    setReferenceChatHistory(nextVal);
    if (!isAuthenticated) return;
    const nextP = { ...(user?.personalizations || {}), referenceChatHistory: nextVal };
    updateLocalUser({ personalizations: nextP });
    try {
      await updatePersonalizations(nextP);
    } catch {
      // Ignore
    }
  };

  const handleAddMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newMemoryText.trim();
    if (!cleaned || !isAuthenticated || memorySaving) return;
    setMemorySaving(true);
    try {
      const updated = await addUserMemory(cleaned);
      setMemories(updated);
      setNewMemoryText('');
    } catch (err) {
      showPopup({
        type: 'error',
        title: 'Could Not Save Memory',
        message: err instanceof Error ? err.message : 'Failed to save memory.',
      });
    } finally {
      setMemorySaving(false);
    }
  };

  const handleDeleteMemory = async (memoryId: string) => {
    if (!isAuthenticated) return;
    try {
      const updated = await deleteUserMemory(memoryId);
      setMemories(updated);
    } catch (err) {
      showPopup({
        type: 'error',
        title: 'Delete Failed',
        message: err instanceof Error ? err.message : 'Failed to delete memory.',
      });
    }
  };

  const handleClearMemories = () => {
    if (!isAuthenticated || memories.length === 0) return;
    showPopup({
      type: 'confirm',
      title: 'Clear All Memories?',
      message: 'This will permanently delete all facts AISA™ remembered across your chats.',
      buttons: [
        { text: t('cancel') || 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            try {
              const updated = await clearUserMemories();
              setMemories(updated);
            } catch (err) {
              showPopup({
                type: 'error',
                title: 'Clear Failed',
                message: err instanceof Error ? err.message : 'Failed to clear memories.',
              });
            }
          },
        },
      ],
    });
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setErrorMsg(null);
    try {
      const msg = await changeMyPassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setOpenSection(null);
      setStatusMsg(msg);
      showPopup({
        type: 'success',
        title: t('successTitle') || 'Password Updated',
        message: msg || 'Your password has been updated successfully.',
      });
    } catch (err) {
      const failMsg = err instanceof Error ? err.message : 'Password change failed.';
      setErrorMsg(failMsg);
      showPopup({
        type: 'error',
        title: 'Password Error',
        message: failMsg,
      });
    }
  };

  const [previewingVoiceId, setPreviewingVoiceId] = useState<string | null>(null);
  const [loadingPreviewVoiceId, setLoadingPreviewVoiceId] = useState<string | null>(null);
  const testAudioRef = useRef<HTMLAudioElement | null>(null);
  const previewSeqRef = useRef(0);

  const selectedNeuralVoice = getNeuralVoiceById(
    voicePref.voiceIdentifier || String(user?.personalizations?.voiceId || '')
  );

  const stopPreviewVoice = useCallback(() => {
    previewSeqRef.current += 1;
    setPreviewingVoiceId(null);
    setLoadingPreviewVoiceId(null);
    if (testAudioRef.current) {
      testAudioRef.current.pause();
      testAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const handleSelectNeuralVoice = async (voiceId: string) => {
    setVoicePref({ voiceIdentifier: voiceId });
    if (!isAuthenticated) return;
    const nextP = { ...(user?.personalizations || {}), voiceId };
    updateLocalUser({ personalizations: nextP });
    try {
      await updatePersonalizations(nextP);
    } catch {
      // Ignore
    }
  };

  const handlePreviewNeuralVoice = async (voiceId: string) => {
    if (previewingVoiceId === voiceId || loadingPreviewVoiceId === voiceId) {
      stopPreviewVoice();
      return;
    }
    stopPreviewVoice();
    const seq = previewSeqRef.current;
    const voice = getNeuralVoiceById(voiceId);
    const sample =
      language.code === 'en'
        ? `Hi, I am ${voice.name}, your AISA voice assistant. How can I help you today?`
        : getSamplePhraseForLanguage(language.code);

    setLoadingPreviewVoiceId(voiceId);
    try {
      const dataUri = await voiceApi.synthesizeSpeechDataUri(sample, language.ttsLocale || 'en-IN', {
        voiceId: voice.id,
        rate: voicePref.rate || 1,
        pitch: voicePref.pitch || 1,
      });
      if (previewSeqRef.current !== seq) return;
      setLoadingPreviewVoiceId(null);
      setPreviewingVoiceId(voiceId);
      const audio = new Audio(dataUri);
      testAudioRef.current = audio;
      audio.onended = () => {
        if (previewSeqRef.current === seq) setPreviewingVoiceId(null);
      };
      audio.onerror = () => {
        if (previewSeqRef.current === seq) setPreviewingVoiceId(null);
      };
      await audio.play();
      return;
    } catch {
      if (previewSeqRef.current !== seq) return;
      setLoadingPreviewVoiceId(null);
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    setPreviewingVoiceId(voiceId);
    const utter = new SpeechSynthesisUtterance(sample);
    utter.lang = language.ttsLocale || 'en-IN';
    utter.rate = voicePref.rate || 1;
    utter.pitch = voicePref.pitch || 1;
    utter.onend = () => setPreviewingVoiceId(null);
    utter.onerror = () => setPreviewingVoiceId(null);
    window.speechSynthesis.speak(utter);
  };

  const handleTestVoice = async () => {
    await handlePreviewNeuralVoice(selectedNeuralVoice.id);
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText.trim().toLowerCase() !== 'delete' || deleting) return;
    setDeleting(true);
    try {
      await deleteMyAccount();
      setConfirmDeleteOpen(false);
      setDeleteConfirmText('');
      onClose?.();
      logout();
      showPopup({
        type: 'success',
        title: 'Account Deleted',
        message: 'Your AISA™ account and saved chat history have been permanently deleted.',
      });
      router.replace('/');
    } catch (err) {
      const failMsg = err instanceof Error ? err.message : 'Could not delete account.';
      setErrorMsg(failMsg);
      setConfirmDeleteOpen(false);
      showPopup({
        type: 'error',
        title: 'Delete Failed',
        message: failMsg,
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleSignOutClick = () => {
    showPopup({
      type: 'confirm',
      title: t('signOutConfirmTitle') || 'Sign Out',
      message:
        t('signOutConfirmMsg') || 'Are you sure you want to sign out of your AISA™ account?',
      buttons: [
        { text: t('cancel') || 'Cancel', style: 'cancel' },
        {
          text: t('logOut') || 'Sign Out',
          style: 'destructive',
          onPress: () => {
            onClose?.();
            logout();
            setTimeout(() => {
              showPopup({
                type: 'success',
                title: t('successTitle') || 'Signed Out',
                message: t('logOut') || 'Signed Out',
              });
            }, 60);
            router.push('/login');
          },
        },
      ],
    });
  };

  const filteredCountries = COUNTRY_REGIONS.filter(
    (c) =>
      c.name.toLowerCase().includes(countrySearch.toLowerCase()) ||
      c.code.toLowerCase().includes(countrySearch.toLowerCase())
  );
  const displayedLanguages = showAllLangs ? allLanguages : regionalLanguages;

  return (
    <div className="space-y-5">
      {errorMsg && (
        <div className="rounded-2xl border border-rose-200/80 bg-rose-50/90 px-4 py-2.5 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Hero Profile Card */}
      {isAuthenticated ? (
        <div
          className="rounded-3xl border p-4 sm:p-5"
          style={{ background: 'var(--surface-bg)', borderColor: 'var(--border-light)' }}
        >
          <div className="flex flex-wrap items-center gap-4">
            <div className="relative">
              <UserAvatar
                src={user?.avatar}
                name={user?.name}
                fallbackText={(user?.name || 'U').slice(0, 2).toUpperCase()}
                sizeClassName="h-16 w-16"
                textClassName="text-lg"
                className="shadow-xs"
              />
              <button
                type="button"
                onClick={() => void handleAvatarButtonClick()}
                className="absolute -right-1 -bottom-1 cursor-pointer rounded-full p-1.5 text-white shadow-sm transition hover:scale-105"
                style={{ background: 'var(--primary)' }}
                title="Upload Avatar"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/*"
                onChange={handleAvatarUpload}
                className="hidden"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {user?.name}
                </h3>
                <span
                  className="rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
                >
                  {user?.plan || 'Free'}
                </span>
              </div>
              <p className="truncate text-xs" style={{ color: 'var(--text-muted)' }}>
                {user?.email}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="mt-4 flex flex-col gap-2.5 sm:flex-row">
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('displayNamePlaceholder') || 'Display Name'}
              className="w-full min-w-0 rounded-2xl border px-3.5 py-2 text-sm outline-none sm:flex-1"
              style={{
                background: 'var(--input-bg)',
                borderColor: 'var(--border-light)',
                color: 'var(--text-dark)',
              }}
            />
            <button
              type="submit"
              disabled={saving}
              className="rounded-2xl px-5 py-2 text-xs font-bold text-white shadow-xs transition hover:opacity-95"
              style={{ background: 'var(--primary)' }}
            >
              {saving ? t('checkingBtn') || 'Saving...' : t('save') || 'Save'}
            </button>
          </form>
        </div>
      ) : !isBootstrapping ? (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border p-4"
          style={{ background: 'var(--surface-bg)', borderColor: 'var(--border-light)' }}
        >
          <div>
            <div className="text-sm font-extrabold" style={{ color: 'var(--text-dark)' }}>
              {t('guest') || 'Guest'}
            </div>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              {t('guestModeSessions') ||
                'Sign in to sync chat history, theme, devices, and security settings.'}
            </p>
          </div>
          <Link
            href="/login"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-2xl px-4 py-2 text-xs font-bold text-white"
            style={{ background: 'var(--primary)' }}
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>{t('signIn') || 'Sign In'}</span>
          </Link>
        </div>
      ) : null}

      {/* Account Security (3 cards in single row without sub-descriptions) */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 px-1">
          <Shield className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
          <span className="text-xs font-extrabold tracking-wide uppercase" style={{ color: 'var(--text-dark)' }}>
            {t('accountSecurity') || 'Account Security'}
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => toggleSection('password')}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
              >
                <Lock className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('changePassword') || 'Change Password'}
              </span>
            </span>
            {openSection === 'password' ? (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            )}
          </button>

          <Link
            href="/reset-password"
            onClick={onClose}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
              >
                <KeyRound className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('resetPassword') || 'Reset Password'}
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
          </Link>

          <button
            type="button"
            onClick={() => toggleSection('devices')}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: '#059669' }}
              >
                <Activity className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('activeSessions') || 'Active Sessions'}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-500" title="Active" />
              {openSection === 'devices' ? (
                <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
              ) : (
                <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
              )}
            </span>
          </button>
        </div>

        {openSection === 'password' && (
          <div
            className="space-y-2.5 rounded-2xl border p-3.5"
            style={{ background: 'var(--surface-bg)', borderColor: 'var(--border-light)' }}
          >
            {isAuthenticated ? (
              <form onSubmit={handleChangePassword} className="grid gap-2.5 sm:grid-cols-3">
                <div className="relative flex items-center">
                  <input
                    type={showCurrentPassword ? 'text' : 'password'}
                    required
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder={t('currentPasswordPlaceholder') || 'Current password'}
                    className="w-full rounded-xl border py-2 pr-9 pl-3 text-xs outline-none"
                    style={{
                      background: 'var(--input-bg)',
                      borderColor: 'var(--border-light)',
                      color: 'var(--text-dark)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPassword((v) => !v)}
                    className="absolute right-2.5 p-1"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label={showCurrentPassword ? 'Hide current password' : 'Show current password'}
                  >
                    {showCurrentPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <div className="relative flex items-center">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    required
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder={t('enterNewPasswordPlaceholder') || 'New password'}
                    className="w-full rounded-xl border py-2 pr-9 pl-3 text-xs outline-none"
                    style={{
                      background: 'var(--input-bg)',
                      borderColor: 'var(--border-light)',
                      color: 'var(--text-dark)',
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword((v) => !v)}
                    className="absolute right-2.5 p-1"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                  >
                    {showNewPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                </div>
                <button
                  type="submit"
                  className="w-full rounded-xl py-2 text-xs font-bold text-white"
                  style={{ background: 'var(--primary)' }}
                >
                  {t('updatePasswordBtn') || 'Update Password'}
                </button>
              </form>
            ) : (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {t('loginRequiredChangePw') || 'Please sign in to change your password.'}
              </p>
            )}
          </div>
        )}

        {openSection === 'devices' && (
          <div
            className="space-y-2 rounded-2xl border p-3"
            style={{ background: 'var(--surface-bg)', borderColor: 'var(--border-light)' }}
          >
            {sessions.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                {isAuthenticated
                  ? t('loadingDevices') || 'No active device details loaded.'
                  : t('guestModeSessions') || 'Sign in to view device sessions.'}
              </p>
            ) : (
              sessions.map((s) => (
                <div
                  key={s.fingerprint}
                  className="flex items-center justify-between gap-2 rounded-xl border p-2.5"
                  style={{ borderColor: 'var(--border-light)', background: 'var(--input-bg)' }}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <Laptop className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                        {s.label} {s.isCurrent ? `(${t('thisDevice') || 'This Device'})` : ''}
                      </div>
                      {s.lastSeen && (
                        <div className="text-[10px]" style={{ color: 'var(--text-subtle)' }}>
                          {new Date(s.lastSeen).toLocaleString()}
                        </div>
                      )}
                    </div>
                  </div>
                  {!s.isCurrent && (
                    <button
                      type="button"
                      onClick={async () => {
                        const updated = await revokeDeviceSession(s.fingerprint);
                        setSessions(updated);
                        showPopup({
                          type: 'success',
                          title: t('logOutDeviceTitle') || 'Device Signed Out',
                          message: `${s.label || ''} — ${t('logOut') || 'Signed Out'}`,
                        });
                      }}
                      className="rounded-lg px-2 py-1 text-[11px] font-semibold text-rose-500 hover:bg-rose-500/10"
                    >
                      {t('logOut') || 'Revoke'}
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Region, Language & Voice (3 cards in single row without sub-descriptions) */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 px-1">
          <Globe className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
          <span className="text-xs font-extrabold tracking-wide uppercase" style={{ color: 'var(--text-dark)' }}>
            {t('regionLanguageSection') || 'Region, Language & Voice'}
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <button
            type="button"
            onClick={() => toggleSection('country')}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg"
                style={{ background: 'var(--pill-bg)' }}
              >
                {country.flag}
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('countryRegion') || 'Country / Region'}
              </span>
            </span>
            {openSection === 'country' ? (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleSection('language')}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
              >
                <Languages className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('appLanguage') || 'App Language'}
              </span>
            </span>
            {openSection === 'language' ? (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            )}
          </button>

          <button
            type="button"
            onClick={() => toggleSection('voice')}
            className="aisa-card flex w-full items-center justify-between gap-2.5 rounded-2xl p-3.5 text-left transition hover:opacity-95"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
              >
                <Volume2 className="h-4 w-4" />
              </span>
              <span className="truncate text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('voiceSpeechTitle') || 'Voice & Speech'}
              </span>
            </span>
            {openSection === 'voice' ? (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            )}
          </button>
        </div>

        {openSection === 'country' && (
          <div
            className="space-y-2 rounded-2xl border p-3"
            style={{ background: 'var(--surface-bg)', borderColor: 'var(--border-light)' }}
          >
            <div className="relative flex items-center">
              <Search className="absolute left-2.5 h-3.5 w-3.5" style={{ color: 'var(--text-subtle)' }} />
              <input
                type="text"
                value={countrySearch}
                onChange={(e) => setCountrySearch(e.target.value)}
                placeholder={t('searchCountryPlaceholder') || 'Search country...'}
                className="w-full rounded-xl border py-1.5 pr-3 pl-8 text-xs outline-none"
                style={{
                  background: 'var(--input-bg)',
                  borderColor: 'var(--border-light)',
                  color: 'var(--text-dark)',
                }}
              />
            </div>
            <div className="grid max-h-40 gap-1 overflow-y-auto sm:grid-cols-2">
              {filteredCountries.map((c) => (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => {
                    setCountryByCode(c.code);
                    setOpenSection(null);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition hover:bg-black/5"
                  style={{
                    background: country.code === c.code ? 'var(--pill-bg)' : 'transparent',
                    color: 'var(--text-dark)',
                  }}
                >
                  <span className="truncate">{c.flag} {c.name}</span>
                  {country.code === c.code && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />}
                </button>
              ))}
            </div>
          </div>
        )}

        {openSection === 'language' && (
          <div
            className="space-y-2 rounded-2xl border p-3"
            style={{ background: 'var(--surface-bg)', borderColor: 'var(--border-light)' }}
          >
            <div className="grid max-h-40 gap-1 overflow-y-auto sm:grid-cols-2">
              {displayedLanguages.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => {
                    setLanguageByCode(l.code);
                    setOpenSection(null);
                  }}
                  className="flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-xs font-medium transition hover:bg-black/5"
                  style={{
                    background: language.code === l.code ? 'var(--pill-bg)' : 'transparent',
                    color: 'var(--text-dark)',
                  }}
                >
                  <span className="truncate">{l.nativeLabel}</span>
                  {language.code === l.code && <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />}
                </button>
              ))}
            </div>
            <div
              className="flex items-center justify-between border-t pt-2"
              style={{ borderColor: 'var(--border-light)' }}
            >
              <span className="text-[11px] font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('showAllLanguages') || 'Show all 19+ languages'}
              </span>
              <ToggleSwitch
                checked={showAllLangs}
                onChange={(next) => setShowAllLangs(next)}
                ariaLabel={t('showAllLanguages') || 'Show all 19+ languages'}
              />
            </div>
          </div>
        )}

        {openSection === 'voice' && (
          <div
            className="space-y-3 rounded-2xl border p-3.5"
            style={{ background: 'var(--surface-bg)', borderColor: 'var(--border-light)' }}
          >
            <div>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold" style={{ color: 'var(--text-dark)' }}>
                  Choose AISA™ Agent Voice
                </span>
                <span
                  className="rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
                >
                  {selectedNeuralVoice.name} • {selectedNeuralVoice.accent}
                </span>
              </div>
              <div className="grid max-h-60 gap-2 overflow-y-auto pr-0.5 sm:grid-cols-2">
                {AISA_NEURAL_VOICES.map((v) => {
                  const isSelected = selectedNeuralVoice.id === v.id;
                  const isLoading = loadingPreviewVoiceId === v.id;
                  const isPlaying = previewingVoiceId === v.id;
                  return (
                    <div
                      key={v.id}
                      onClick={() => void handleSelectNeuralVoice(v.id)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          void handleSelectNeuralVoice(v.id);
                        }
                      }}
                      className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-2.5 transition hover:opacity-95"
                      style={{
                        background: isSelected ? 'var(--pill-bg)' : 'var(--input-bg)',
                        borderColor: isSelected ? 'var(--primary)' : 'var(--border-light)',
                      }}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="truncate text-xs font-extrabold"
                            style={{ color: 'var(--text-dark)' }}
                          >
                            {v.name}
                          </span>
                          {isSelected && (
                            <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />
                          )}
                        </div>
                        <div className="truncate text-[10px]" style={{ color: 'var(--text-muted)' }}>
                          {v.tagline} • {v.accent} {v.gender === 'MALE' ? 'Male' : 'Female'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          void handlePreviewNeuralVoice(v.id);
                        }}
                        aria-label={`Preview ${v.name}`}
                        title={`Preview ${v.name}`}
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition hover:opacity-90"
                        style={{
                          background: isPlaying ? 'var(--primary)' : 'var(--surface-bg)',
                          borderColor: isPlaying ? 'var(--primary)' : 'var(--border-light)',
                          color: isPlaying ? '#FFFFFF' : 'var(--primary-text)',
                        }}
                      >
                        {isLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : isPlaying ? (
                          <Square className="h-3 w-3" />
                        ) : (
                          <Play className="h-3 w-3" />
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="mb-1 block text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {t('voicePresetLabel') || 'Tone'}
                </label>
                <select
                  value={voicePref.presetId}
                  onChange={(e) => {
                    const preset = VOICE_PRESETS.find((p) => p.id === e.target.value);
                    if (preset) {
                      setVoicePref({
                        presetId: preset.id,
                        rate: preset.rate,
                        pitch: preset.pitch,
                      });
                    }
                  }}
                  className="w-full rounded-xl border px-2 py-1.5 text-xs outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--border-light)',
                    color: 'var(--text-dark)',
                  }}
                >
                  {VOICE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {t('voiceSpeedLabel') || 'Speed'}
                </label>
                <select
                  value={voicePref.rate}
                  onChange={(e) => setVoicePref({ rate: Number(e.target.value) })}
                  className="w-full rounded-xl border px-2 py-1.5 text-xs outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--border-light)',
                    color: 'var(--text-dark)',
                  }}
                >
                  {VOICE_SPEED_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>
                  {t('voicePitchLabel') || 'Pitch'}
                </label>
                <select
                  value={voicePref.pitch}
                  onChange={(e) => setVoicePref({ pitch: Number(e.target.value) })}
                  className="w-full rounded-xl border px-2 py-1.5 text-xs outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--border-light)',
                    color: 'var(--text-dark)',
                  }}
                >
                  {VOICE_PITCH_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="button"
              onClick={handleTestVoice}
              className="w-full rounded-xl border py-1.5 text-xs font-semibold transition hover:bg-black/5"
              style={{ borderColor: 'var(--border-light)', color: 'var(--primary-text)' }}
            >
              {t('voiceTestBtn') || 'Test Voice'}
            </button>
          </div>
        )}
      </div>

      {/* Preferences Card matching Mobile App */}
      <div className="aisa-card divide-y rounded-3xl px-4 py-1" style={{ borderColor: 'var(--card-border)' }}>
        <div className="flex items-center justify-between py-3" style={{ borderColor: 'var(--border-light)' }}>
          <span className="text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
            {t('chatHistoryPref') || 'Chat Conversation History'}
          </span>
          <ToggleSwitch
            checked={saveHistory}
            onChange={() => void handleToggleHistory()}
            ariaLabel={t('chatHistoryPref') || 'Chat Conversation History'}
          />
        </div>

        <div className="py-3" style={{ borderColor: 'var(--border-light)' }}>
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {language?.name === 'Hindi' ? 'दीर्घकालिक मेमोरी (क्रॉस-चैट)' : 'Long-Term Memory (Cross-Chat)'}
              </div>
              <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {language?.name === 'Hindi'
                  ? 'विभिन्न चैट में साझा किए गए मुख्य तथ्य याद रखें'
                  : 'Remember key facts you share across different chats'}
              </p>
            </div>
            <ToggleSwitch
              checked={memoryEnabled}
              onChange={() => void handleToggleMemoryEnabled()}
              ariaLabel="Long-Term Memory (Cross-Chat)"
            />
          </div>

          <div
            className="mt-2.5 flex items-center justify-between gap-2 border-t pt-2.5"
            style={{ borderColor: 'var(--border-light)' }}
          >
            <div className="min-w-0">
              <div className="text-xs font-bold" style={{ color: 'var(--text-dark)' }}>
                {language?.name === 'Hindi' ? 'पिछली चैट का संदर्भ लें' : 'Reference Past Chats'}
              </div>
              <p className="mt-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                {language?.name === 'Hindi'
                  ? 'अपनी अनलॉक की गई पिछली चैट के विवरण याद रखें'
                  : 'Recall earlier details across your unlocked past chats'}
              </p>
            </div>
            <ToggleSwitch
              checked={memoryEnabled && referenceChatHistory}
              onChange={() => void handleToggleReferenceChatHistory()}
              ariaLabel="Reference Past Chats"
            />
          </div>

          <button
            type="button"
            onClick={() => toggleSection('memories')}
            className="mt-2.5 flex w-full items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-semibold transition hover:bg-black/5"
            style={{
              borderColor: 'var(--border-light)',
              background: 'var(--surface-bg)',
              color: 'var(--text-dark)',
            }}
          >
            <span className="flex min-w-0 items-center gap-2">
              <Brain className="h-4 w-4 shrink-0" style={{ color: 'var(--primary-text)' }} />
              <span className="truncate">
                {language?.name === 'Hindi' ? 'सहेजी गई मेमोरी प्रबंधित करें' : 'Manage Saved Memories'}
              </span>
              {isAuthenticated && (
                <span
                  className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
                >
                  {memories.length}
                </span>
              )}
            </span>
            {openSection === 'memories' ? (
              <ChevronDown className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            ) : (
              <ChevronRight className="h-4 w-4 shrink-0" style={{ color: 'var(--text-subtle)' }} />
            )}
          </button>

          {openSection === 'memories' && (
            <div
              className="mt-2.5 space-y-2.5 rounded-2xl border p-3"
              style={{ background: 'var(--surface-bg)', borderColor: 'var(--border-light)' }}
            >
              {!isAuthenticated ? (
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Sign in to view and manage your saved cross-chat memories.
                </p>
              ) : (
                <>
                  <form onSubmit={handleAddMemory} className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={newMemoryText}
                      onChange={(e) => setNewMemoryText(e.target.value)}
                      maxLength={300}
                      placeholder="Add a fact to remember (e.g., My project is Apollo)"
                      className="min-w-0 flex-1 rounded-xl border px-3 py-2 text-xs outline-none"
                      style={{
                        background: 'var(--input-bg)',
                        borderColor: 'var(--border-light)',
                        color: 'var(--text-dark)',
                      }}
                    />
                    <button
                      type="submit"
                      disabled={!newMemoryText.trim() || memorySaving}
                      className="inline-flex shrink-0 items-center justify-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold text-white transition disabled:cursor-not-allowed disabled:opacity-50"
                      style={{ background: 'var(--primary)' }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{memorySaving ? 'Saving...' : 'Add'}</span>
                    </button>
                  </form>

                  {memoryLoading ? (
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      Loading saved memories...
                    </p>
                  ) : memories.length === 0 ? (
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      No memories saved yet. Tell AISA™ something like &ldquo;Remember my project code is APOLLO-99&rdquo; in any chat, or add one above.
                    </p>
                  ) : (
                    <>
                      <div className="max-h-56 space-y-1.5 overflow-y-auto pr-0.5">
                        {memories.map((mem) => (
                          <div
                            key={mem.id}
                            className="flex items-start justify-between gap-2 rounded-xl border p-2.5"
                            style={{
                              borderColor: 'var(--border-light)',
                              background: 'var(--input-bg)',
                            }}
                          >
                            <div className="min-w-0 flex-1">
                              <p
                                className="break-words text-xs leading-relaxed"
                                style={{ color: 'var(--text-dark)' }}
                              >
                                {mem.content}
                              </p>
                              <div className="mt-1 flex flex-wrap items-center gap-1.5">
                                <span
                                  className="rounded-md px-1.5 py-0.5 text-[10px] font-semibold uppercase"
                                  style={{
                                    background: 'var(--pill-bg)',
                                    color: 'var(--primary-text)',
                                  }}
                                >
                                  {mem.source === 'manual' ? 'Manual' : 'Auto'}
                                </span>
                                {mem.category && mem.category !== 'general' && (
                                  <span
                                    className="text-[10px] capitalize"
                                    style={{ color: 'var(--text-subtle)' }}
                                  >
                                    {mem.category}
                                  </span>
                                )}
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteMemory(mem.id)}
                              aria-label="Delete memory"
                              className="shrink-0 rounded-lg p-1.5 text-rose-500 transition hover:bg-rose-500/10"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          onClick={handleClearMemories}
                          className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-[11px] font-bold text-rose-500 transition hover:bg-rose-500/10"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Clear All Memories</span>
                        </button>
                      </div>
                    </>
                  )}
                </>
              )}
            </div>
          )}
        </div>

        <AiProfileSettingsCard />

        <div className="border-t-0 py-3" style={{ borderColor: 'var(--border-light)' }}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--text-dark)' }}>
              <Palette className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
              <span>{t('appTheme') || 'App Theme'}</span>
            </span>
            <div className="flex gap-1.5">
              {(['Light', 'Dark'] as AppThemeName[]).map((th) => (
                <button
                  key={th}
                  type="button"
                  onClick={() => void handleThemeSelect(th)}
                  className="rounded-xl px-2.5 py-1 text-[11px] font-bold transition"
                  style={{
                    background: themeName === th ? 'var(--primary)' : 'var(--pill-bg)',
                    color: themeName === th ? '#FFFFFF' : 'var(--primary-text)',
                  }}
                >
                  {th === 'Light' ? t('themeLight') || 'Light' : t('themeDark') || 'Dark'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setPrivacyTab('privacy');
            setInfoModal('privacy');
          }}
          className="flex w-full items-center justify-between py-3 text-left text-xs font-semibold transition hover:opacity-80"
          style={{ borderColor: 'var(--border-light)', color: 'var(--text-dark)' }}
        >
          <span className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
            <span>{t('privacySecurity') || 'Privacy & Security'}</span>
          </span>
          <ChevronRight className="h-4 w-4" style={{ color: 'var(--text-subtle)' }} />
        </button>

        <button
          type="button"
          onClick={() => setInfoModal('help')}
          className="flex w-full items-center justify-between py-3 text-left text-xs font-semibold transition hover:opacity-80"
          style={{ borderColor: 'var(--border-light)', color: 'var(--text-dark)' }}
        >
          <span className="flex items-center gap-2">
            <HelpCircle className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
            <span>{t('helpSupport') || 'Help & Support'}</span>
          </span>
          <ChevronRight className="h-4 w-4" style={{ color: 'var(--text-subtle)' }} />
        </button>

        <button
          type="button"
          onClick={() => setInfoModal('about')}
          className="flex w-full items-center justify-between py-3 text-left text-xs font-semibold transition hover:opacity-80"
          style={{ borderColor: 'var(--border-light)', color: 'var(--text-dark)' }}
        >
          <span className="flex items-center gap-2">
            <Info className="h-4 w-4" style={{ color: 'var(--primary-text)' }} />
            <span>{t('aboutTitle') || t('aboutApp') || 'About AISA™'}</span>
          </span>
          <ChevronRight className="h-4 w-4" style={{ color: 'var(--text-subtle)' }} />
        </button>
      </div>

      {/* Footer Logout / Delete Account */}
      {isAuthenticated && (
          <div
            className="flex flex-wrap items-center justify-end gap-3 border-t pt-4"
            style={{ borderColor: 'var(--border-light)' }}
          >
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={handleSignOutClick}
                className="inline-flex items-center gap-1.5 rounded-2xl border px-4 py-2 text-xs font-bold transition hover:bg-black/5"
                style={{ borderColor: 'var(--card-border)', color: 'var(--text-dark)' }}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>{t('logOut') || 'Logout'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmText('');
                  setConfirmDeleteOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-2xl bg-rose-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-rose-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{t('deleteAccount') || 'Delete Account'}</span>
              </button>
            </div>
          </div>
      )}

      {/* Delete Account — type DELETE to confirm */}
      {confirmDeleteOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[130] flex items-center justify-center bg-black/45 px-4 backdrop-blur-xs"
            onClick={() => !deleting && setConfirmDeleteOpen(false)}
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="aisa-delete-title"
          >
            <div
              className="aisa-card w-full max-w-sm rounded-3xl p-6 text-center shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
                <Trash2 className="h-6 w-6" />
              </span>
              <h3
                id="aisa-delete-title"
                className="text-base font-extrabold"
                style={{ color: 'var(--text-dark)' }}
              >
                {t('deleteAccount') || 'Delete Account'}
              </h3>
              <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('deleteAccountConfirmDesc') ||
                  'This will permanently delete your AISA™ account and all saved chats. This cannot be undone.'}
              </p>
              <p className="mt-3 text-xs font-semibold" style={{ color: 'var(--text-dark)' }}>
                Type <span className="font-extrabold text-rose-600">DELETE</span> to confirm
              </p>
              <input
                autoFocus
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void handleDeleteAccount();
                }}
                placeholder="DELETE"
                disabled={deleting}
                className="mt-2 w-full rounded-2xl border px-3.5 py-2.5 text-center text-sm font-semibold tracking-widest outline-none"
                style={{
                  borderColor: 'var(--card-border)',
                  background: 'var(--card-bg)',
                  color: 'var(--text-dark)',
                }}
              />
              <div className="mt-5 flex flex-row gap-2.5">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => setConfirmDeleteOpen(false)}
                  className="flex-1 rounded-2xl border px-4 py-2.5 text-xs font-bold transition hover:bg-black/5"
                  style={{ borderColor: 'var(--card-border)', color: 'var(--text-dark)' }}
                >
                  {t('cancel') || 'Cancel'}
                </button>
                <button
                  type="button"
                  disabled={deleteConfirmText.trim().toLowerCase() !== 'delete' || deleting}
                  onClick={() => void handleDeleteAccount()}
                  className="flex-1 rounded-2xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  {deleting ? '...' : t('deleteForeverBtn') || 'Delete Forever'}
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}

      {/* Full-Viewport Portal Modal for Privacy & Security, Help & Support, and About AISA™ */}
      {infoModal &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-6"
            onClick={() => setInfoModal(null)}
          >
          <div
            className="aisa-card flex max-h-[86vh] w-full max-w-3xl flex-col overflow-hidden rounded-[28px] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex shrink-0 items-center justify-between border-b px-5 py-4"
              style={{ borderColor: 'var(--border-light)' }}
            >
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setInfoModal(null)}
                  className="rounded-xl p-1.5 transition hover:bg-black/5"
                  style={{ color: 'var(--text-dark)' }}
                  aria-label="Back"
                  title="Back"
                >
                  <ArrowLeft className="h-4 w-4" />
                </button>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-xl"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
                >
                  {infoModal === 'privacy' ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : infoModal === 'help' ? (
                    <HelpCircle className="h-4 w-4" />
                  ) : (
                    <Info className="h-4 w-4" />
                  )}
                </span>
                <h3 className="text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {infoModal === 'privacy'
                    ? t('legalTitle') || 'Privacy & Terms'
                    : infoModal === 'help'
                      ? t('helpSupport') || 'Help & Support'
                      : t('aboutTitle') || 'About AISA™'}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="rounded-full p-1.5 transition hover:bg-black/5"
                aria-label="Close card"
              >
                <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
              {infoModal === 'privacy' && (
                <LegalPoliciesView
                  initialTab={privacyTab}
                  activeTab={privacyTab}
                  onTabChange={setPrivacyTab}
                />
              )}

              {infoModal === 'help' && (
                <div className="space-y-4">
                  <HelpClient faqs={DEFAULT_HELP_FAQS} />
                </div>
              )}

              {infoModal === 'about' && (
                <AboutAisaView onClose={() => setInfoModal(null)} />
              )}
            </div>
          </div>
        </div>,
          document.body
        )}
    </div>
  );
}

/**
 * Clean Account Profile Card matching Mobile Drawer quick account card with
 * one-click jump into Settings & Security.
 */
export function ProfilePanel({
  onClose,
  onOpenSettings,
}: {
  onClose?: () => void;
  onOpenSettings?: () => void;
}) {
  const router = useRouter();
  const { user, isAuthenticated, logout } = useAuth();
  const { t } = useLanguage();
  const { showPopup } = usePopup();

  const displayName = user?.name || t('guest') || 'Guest';
  const avatarLetter = displayName.charAt(0).toUpperCase();

  return (
    <div className="space-y-4 py-2 text-center">
      <div
        className="mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-2 shadow-sm"
        style={{ borderColor: 'var(--primary)' }}
      >
        <UserAvatar
          src={user?.avatar}
          name={displayName}
          fallbackText={avatarLetter}
          sizeClassName="h-full w-full"
          textClassName="text-2xl"
          bordered={false}
        />
      </div>

      <div>
        <div className="truncate text-lg font-extrabold" style={{ color: 'var(--text-dark)' }}>
          {displayName}
        </div>
        <div className="mt-0.5 truncate text-xs" style={{ color: 'var(--text-muted)' }}>
          {user?.email || t('guest') || 'Guest'}
        </div>
        <span
          className="mt-2 inline-block rounded-full px-3 py-0.5 text-[11px] font-bold uppercase"
          style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
        >
          {user?.plan || t('freePlanTitle') || 'Free Plan'}
        </span>
      </div>

      <div className="space-y-2.5 pt-2">
        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full rounded-2xl border py-2.5 text-xs font-bold transition hover:opacity-90"
            style={{
              borderColor: 'var(--card-border)',
              color: 'var(--text-dark)',
              background: 'var(--surface-bg)',
            }}
          >
            {t('profileSettings') || 'Profile & Settings'}
          </button>
        )}

        <button
          type="button"
          onClick={() => {
            if (!isAuthenticated) {
              onClose?.();
              router.push('/login');
              return;
            }
            showPopup({
              type: 'confirm',
              title: t('signOutConfirmTitle') || 'Sign Out',
              message:
                t('signOutConfirmMsg') ||
                'Are you sure you want to sign out of your AISA™ account?',
              buttons: [
                { text: t('cancel') || 'Cancel', style: 'cancel' },
                {
                  text: t('logOut') || 'Sign Out',
                  style: 'destructive',
                  onPress: () => {
                    onClose?.();
                    logout();
                    setTimeout(() => {
                      showPopup({
                        type: 'success',
                        title: t('successTitle') || 'Signed Out',
                        message: t('logOut') || 'Signed Out',
                      });
                    }, 60);
                    router.push('/login');
                  },
                },
              ],
            });
          }}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-extrabold text-rose-600 transition hover:bg-rose-100"
        >
          {isAuthenticated ? <LogOut className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
          <span>
            {isAuthenticated
              ? (t('logOut') || 'Log Out').toUpperCase()
              : (t('signIn') || 'Sign In').toUpperCase()}
          </span>
        </button>
      </div>
    </div>
  );
}

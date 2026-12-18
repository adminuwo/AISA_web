'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Archive,
  ArrowLeft,
  ArrowUp,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Folder,
  History,
  Image as ImageIcon,
  Loader2,
  Lock,
  MessageSquare,
  Mic,
  MicOff,
  MoreHorizontal,
  Pin,
  Plus,
  RefreshCw,
  Share2,
  Sparkles,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Unlock,
  Volume2,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { ClarifyingQuestionsCard } from '@/components/ClarifyingQuestionsCard';
import { LoginRequiredModal } from '@/components/LoginRequiredModal';
import { MarkdownMessage } from '@/components/MarkdownMessage';
import { MarketplaceClient } from '@/components/MarketplaceClient';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { usePopup } from '@/context/PopupContext';
import { parseClarifyingMessage, buildClarifyingSystemInstruction, parseFollowUpSuggestions } from '@/utils/clarifyingQuestions';
import { getNeuralVoiceById } from '@/utils/voiceSettings';
import { pickFileWithSafeStartDir } from '@/utils/webFilePicker';
import { LanguageCode } from '@/constants/i18n';
import { ApiError } from '@/services/apiClient';
import {
  ChatMessageRecord,
  ChatSession,
  continueSharedChatSession,
  deleteChatSession,
  getChatLockPinStatus,
  getChatSessionMessages,
  getChatSessions,
  renameChatSession,
  sendChatMessage,
  setupChatLockPin,
  shareChatSession,
  submitMessageFeedback,
  updateChatSessionMeta,
  verifyChatLockPin,
  voiceApi,
} from '@/services/aiMallApi';
import {
  getStoredPendingShareId,
  setStoredPendingShareId,
} from '@/services/webStorage';

interface ChatBranchVersion {
  id: string;
  branchMessages: ChatMessage[];
  createdAt: number;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  attachment?: {
    kind: 'image' | 'document';
    name: string;
    previewUrl?: string;
  };
  versions?: ChatBranchVersion[];
}

interface AttachedItem {
  kind: 'image' | 'document';
  name: string;
  mimeType: string;
  base64Data: string;
  previewUrl?: string;
}

interface WebSpeechRecognitionEvent {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface WebSpeechRecognitionErrorEvent {
  error?: string;
  message?: string;
}

interface WebSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: WebSpeechRecognitionEvent) => void) | null;
  onerror: ((e: WebSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

const CHAT_WELCOME_COPY: Record<LanguageCode, { heading: string; subheading: string }> = {
  en: {
    heading: 'Tell me how I can assist you?',
    subheading: 'A smarter way to get things done.',
  },
  hi: {
    heading: 'बताइए मैं आपकी कैसे सहायता कर सकता हूँ?',
    subheading: 'हर काम को स्मार्ट तरीके से पूरा करें।',
  },
  mr: {
    heading: 'सांगा, मी तुम्हाला कशी मदत करू शकतो?',
    subheading: 'कामे स्मार्ट पद्धतीने पूर्ण करण्याचा नवा मार्ग.',
  },
  bn: {
    heading: 'বলুন আমি কীভাবে আপনাকে সাহায্য করতে পারি?',
    subheading: 'কাজগুলো আরও স্মার্ট উপায়ে সম্পন্ন করুন।',
  },
  ta: {
    heading: 'நான் உங்களுக்கு எவ்வாறு உதவ முடியும் என்று சொல்லுங்கள்?',
    subheading: 'பணிகளைச் சிறப்பாகச் செய்து முடிக்கும் புதிய வழி.',
  },
  te: {
    heading: 'నేను మీకు ఎలా సహాయం చేయగలనో చెప్పండి?',
    subheading: 'పనులను మరింత స్మార్ట్‌గా పూర్తి చేసే మార్గం.',
  },
  gu: {
    heading: 'કહો, હું તમારી કેવી રીતે મદદ કરી શકું?',
    subheading: 'કામોને વધુ સ્માર્ટ રીતે પૂર્ણ કરવાનો રસ્તો.',
  },
  pa: {
    heading: 'ਦੱਸੋ ਮੈਂ ਤੁਹਾਡੀ ਕਿਵੇਂ ਮਦਦ ਕਰ ਸਕਦਾ ਹਾਂ?',
    subheading: 'ਕੰਮਾਂ ਨੂੰ ਸਮਾਰਟ ਤਰੀਕੇ ਨਾਲ ਪੂਰਾ ਕਰਨ ਦਾ ਰਾਹ।',
  },
  kn: {
    heading: 'ನಾನು ನಿಮಗೆ ಹೇಗೆ ಸಹಾಯ ಮಾಡಬಹುದು ಎಂದು ಹೇಳಿ?',
    subheading: 'ಕೆಲಸಗಳನ್ನು ಸ್ಮಾರ್ಟ್ ಆಗಿ ಪೂರ್ಣಗೊಳಿಸುವ ಮಾರ್ಗ.',
  },
  ml: {
    heading: 'എനിക്ക് നിങ്ങളെ എങ്ങനെ സഹായിക്കാനാകുമെന്ന് പറയൂ?',
    subheading: 'കാര്യങ്ങൾ കൂടുതൽ സ്മാർട്ടായി ചെയ്യാനുള്ള വഴി.',
  },
  sa: {
    heading: 'कथं भवतः साहाय्यं करवाणि इति वदतु?',
    subheading: 'कार्याणि कुशलतया सम्पादयितुं श्रेष्ठः मार्गः।',
  },
  ar: {
    heading: 'أخبرني كيف يمكنني مساعدتك؟',
    subheading: 'طريقة أذكى لإنجاز مهامك.',
  },
  es: {
    heading: '¿Dime cómo puedo ayudarte?',
    subheading: 'Una forma más inteligente de hacer las cosas.',
  },
  fr: {
    heading: 'Dites-moi comment je peux vous aider ?',
    subheading: 'Une façon plus intelligente d’accomplir vos tâches.',
  },
  de: {
    heading: 'Sagen Sie mir, wie ich Ihnen helfen kann?',
    subheading: 'Ein intelligenterer Weg, Dinge zu erledigen.',
  },
  ru: {
    heading: 'Скажите, чем я могу вам помочь?',
    subheading: 'Более умный способ решать повседневные задачи.',
  },
  zh: {
    heading: '告诉我我该如何为您提供帮助？',
    subheading: '更智能地完成每一件事。',
  },
  ja: {
    heading: 'どのようにお手伝いできますか？',
    subheading: '物事をよりスマートに進める新しい方法。',
  },
  pt: {
    heading: 'Diga-me como posso ajudar você?',
    subheading: 'Uma maneira mais inteligente de realizar suas tarefas.',
  },
};

const PENDING_CHAT_JOB_KEY = 'aisa_pending_chat_job';
const PENDING_JOB_MAX_AGE_MS = 5 * 60 * 1000;

interface PendingChatJob {
  sessionId: string;
  userMessageId: string;
  assistantMessageId: string;
  startedAt: number;
}

function readPendingChatJob(): PendingChatJob | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PENDING_CHAT_JOB_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingChatJob>;
    if (!parsed?.sessionId || !parsed?.startedAt) {
      window.localStorage.removeItem(PENDING_CHAT_JOB_KEY);
      return null;
    }
    if (Date.now() - Number(parsed.startedAt) > PENDING_JOB_MAX_AGE_MS) {
      window.localStorage.removeItem(PENDING_CHAT_JOB_KEY);
      return null;
    }
    return {
      sessionId: String(parsed.sessionId),
      userMessageId: String(parsed.userMessageId || ''),
      assistantMessageId: String(parsed.assistantMessageId || ''),
      startedAt: Number(parsed.startedAt),
    };
  } catch {
    return null;
  }
}

function writePendingChatJob(job: PendingChatJob): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PENDING_CHAT_JOB_KEY, JSON.stringify(job));
  } catch {
    // Ignore storage quota errors
  }
}

function clearPendingChatJob(expectedSessionId?: string): void {
  if (typeof window === 'undefined') return;
  try {
    if (expectedSessionId) {
      const current = readPendingChatJob();
      if (current && current.sessionId !== expectedSessionId) return;
    }
    window.localStorage.removeItem(PENDING_CHAT_JOB_KEY);
  } catch {
    // Ignore storage errors
  }
}

function mapBackendMessages(records: ChatMessageRecord[]): ChatMessage[] {
  return records.map((m, idx) => {
    const firstAtt = Array.isArray(m.attachments) ? m.attachments[0] : undefined;
    const isImage =
      firstAtt?.type === 'image' ||
      Boolean(firstAtt?.mimeType && firstAtt.mimeType.startsWith('image/'));
    return {
      id: m.id || m._id || `m_${idx}_${Date.now()}`,
      role: String(m.role) === 'assistant' || String(m.role) === 'model' ? 'assistant' : 'user',
      text: m.content || m.text || m.message || '',
      ...(firstAtt
        ? {
            attachment: {
              kind: isImage ? 'image' : 'document',
              name: firstAtt.name || (isImage ? 'Image' : 'Document'),
              previewUrl: firstAtt.url || undefined,
            },
          }
        : {}),
    };
  });
}

export function ChatWorkspace({
  belowFoldSeoContent,
}: {
  belowFoldSeoContent?: React.ReactNode;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, isAuthenticated, isBootstrapping, updateLocalUser } = useAuth();
  const { language, languageCode, voicePref, t } = useLanguage();
  const { showPopup } = usePopup();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [visibleRecentCount, setVisibleRecentCount] = useState(15);
  const [showArchived, setShowArchived] = useState(false);
  const [lockedExpanded, setLockedExpanded] = useState(true);
  const [expandedProjects, setExpandedProjects] = useState<Record<string, boolean>>({});
  const [menuSession, setMenuSession] = useState<ChatSession | null>(null);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [attachment, setAttachment] = useState<AttachedItem | null>(null);
  const [sending, setSending] = useState(false);
  const [loadingSession, setLoadingSession] = useState(false);
  const pollTokenRef = useRef(0);
  const visibilityWakeRef = useRef<(() => void) | null>(null);
  const restoredPendingRef = useRef(false);

  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [feedbackMap, setFeedbackMap] = useState<Record<string, 'thumbs_up' | 'thumbs_down'>>({});
  const [shareModalUrl, setShareModalUrl] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [synthesizingId, setSynthesizingId] = useState<string | null>(null);
  const ttsSeqRef = useRef(0);

  const [pinModal, setPinModal] = useState<{
    mode: 'setup' | 'unlock';
    sessionId: string;
    targetLocked?: boolean;
    intent?: 'open' | 'unlock';
  } | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [pinConfirmInput, setPinConfirmInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [showConfirmPin, setShowConfirmPin] = useState(false);
  const [pinError, setPinError] = useState<string | null>(null);

  const [renameTarget, setRenameTarget] = useState<ChatSession | null>(null);
  const [renameText, setRenameText] = useState('');
  const [projectTarget, setProjectTarget] = useState<ChatSession | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<ChatSession | null>(null);
  const [versionsModalState, setVersionsModalState] = useState<{
    versions: ChatBranchVersion[];
    prefixMessages: ChatMessage[];
    selectedIndex: number;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [rightView, setRightView] = useState<'chat' | 'marketplace'>('chat');
  const [pendingAgentPrompt, setPendingAgentPrompt] = useState<string | null>(null);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [loginPromptAction, setLoginPromptAction] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const attachMenuRef = useRef<HTMLDivElement>(null);
  const cameraVideoRef = useRef<HTMLVideoElement>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);
  const headerMenuRef = useRef<HTMLDivElement>(null);
  const pinnedSectionRef = useRef<HTMLDivElement>(null);
  const lockedSectionRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<WebSpeechRecognition | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const voicePrefixRef = useRef('');
  const preferRecorderFallbackRef = useRef(false);
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const initializedPromptRef = useRef(false);
  const lastNewChatRef = useRef<string | null>(null);
  const lastLoadedSessionRef = useRef<string | null>(null);
  const handleSendRef = useRef<(overrideText?: string) => Promise<void>>(async () => {});

  const refreshSessions = useCallback(async () => {
    if (!isAuthenticated) {
      setSessions([]);
      return;
    }
    setLoadingSessions(true);
    try {
      const list = await getChatSessions();
      const sorted = [...list].sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) {
          return a.isPinned ? -1 : 1;
        }
        return (
          new Date(b.updatedAt || b.createdAt || 0).getTime() -
          new Date(a.updatedAt || a.createdAt || 0).getTime()
        );
      });
      setSessions(sorted);
    } catch {
      // Ignore transient history errors
    } finally {
      setLoadingSessions(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void refreshSessions();
    if (isAuthenticated && typeof window !== 'undefined') {
      const pendingGuestSid = sessionStorage.getItem('aisa_pending_guest_session');
      if (pendingGuestSid) {
        sessionStorage.removeItem('aisa_pending_guest_session');
        setActiveSessionId(pendingGuestSid);
        getChatSessionMessages(pendingGuestSid)
          .then((data) => {
            setMessages(mapBackendMessages(data.messages));
          })
          .catch(() => {});
      }
    }
  }, [refreshSessions]);

  const stopSpeaking = useCallback(() => {
    ttsSeqRef.current += 1;
    setSpeakingId(null);
    setSynthesizingId(null);
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  const speakText = useCallback(
    async (msgId: string, text: string) => {
      if (speakingId === msgId || synthesizingId === msgId) {
        stopSpeaking();
        return;
      }
      stopSpeaking();
      const seq = ttsSeqRef.current;
      setSynthesizingId(msgId);
      const parsedForSpeech = parseClarifyingMessage(text, languageCode);
      const clean = parsedForSpeech.spokenText.slice(0, 2400).trim();
      try {
        const selectedVoice = getNeuralVoiceById(
          voicePref.voiceIdentifier || String(user?.personalizations?.voiceId || '')
        );
        const dataUri = await voiceApi.synthesizeSpeechDataUri(clean, language.ttsLocale, {
          voiceId: selectedVoice.id,
          rate: voicePref.rate || 1.0,
          pitch: voicePref.pitch || 1.0,
        });
        if (ttsSeqRef.current !== seq) return;
        setSynthesizingId(null);
        setSpeakingId(msgId);
        const audio = new Audio(dataUri);
        audioElRef.current = audio;
        audio.onended = () => {
          if (ttsSeqRef.current === seq) setSpeakingId(null);
        };
        audio.onerror = () => {
          if (ttsSeqRef.current === seq) setSpeakingId(null);
        };
        await audio.play();
      } catch {
        if (ttsSeqRef.current !== seq) return;
        setSynthesizingId(null);
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          setSpeakingId(msgId);
          const fallbackText = clean.replace(/[#*`>_]/g, '');
          const utter = new SpeechSynthesisUtterance(fallbackText);
          utter.lang = language.ttsLocale;
          utter.rate = voicePref.rate || 1;
          utter.pitch = voicePref.pitch || 1;
          const voices = window.speechSynthesis.getVoices();
          const preferredVoice =
            (voicePref.voiceIdentifier &&
              voices.find(
                (v) =>
                  v.voiceURI === voicePref.voiceIdentifier ||
                  v.name === voicePref.voiceIdentifier
              )) ||
            voices.find((v) => v.lang.toLowerCase() === language.ttsLocale.toLowerCase()) ||
            voices.find((v) =>
              v.lang.toLowerCase().startsWith(language.ttsLocale.split('-')[0].toLowerCase())
            );
          if (preferredVoice) {
            utter.voice = preferredVoice;
          }
          utter.onend = () => setSpeakingId(null);
          utter.onerror = () => setSpeakingId(null);
          window.speechSynthesis.speak(utter);
        } else {
          setSpeakingId(null);
        }
      }
    },
    [
      language.ttsLocale,
      languageCode,
      speakingId,
      stopSpeaking,
      synthesizingId,
      user?.personalizations?.voiceId,
      voicePref.pitch,
      voicePref.rate,
      voicePref.voiceIdentifier,
    ]
  );

  const requireLoginPrompt = useCallback(
    (actionLabel: string): boolean => {
      if (isAuthenticated) return true;
      setLoginPromptAction(actionLabel);
      return false;
    },
    [isAuthenticated]
  );

  useEffect(() => {
    if (typeof document === 'undefined') return;
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        visibilityWakeRef.current?.();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, []);

  const pollPendingSession = useCallback(
    async (
      sessionId: string,
      expectedAssistantId: string,
      expectedUserMsgId: string
    ): Promise<'completed' | 'failed' | 'cancelled'> => {
      const myToken = ++pollTokenRef.current;
      let missCount = 0;

      const waitForNextTick = (ms: number) =>
        new Promise<void>((resolve) => {
          let settled = false;
          const finish = () => {
            if (settled) return;
            settled = true;
            visibilityWakeRef.current = null;
            clearTimeout(timer);
            resolve();
          };
          const timer = setTimeout(finish, ms);
          visibilityWakeRef.current = finish;
        });

      try {
        for (let attempt = 0; attempt < 45; attempt++) {
          if (pollTokenRef.current !== myToken) return 'cancelled';

          try {
            const data = await getChatSessionMessages(sessionId);
            if (pollTokenRef.current !== myToken) return 'cancelled';
            missCount = 0;

            if (data.messages.length > 0) {
              setActiveSessionId(data.sessionId || sessionId);
              setMessages(mapBackendMessages(data.messages));
            }

            const hasExpectedAssistant = expectedAssistantId
              ? data.messages.some((m) => (m.id || m._id) === expectedAssistantId)
              : false;
            const userIdx = expectedUserMsgId
              ? data.messages.findIndex((m) => (m.id || m._id) === expectedUserMsgId)
              : -1;
            const hasAssistantAfterUser =
              userIdx >= 0 &&
              data.messages
                .slice(userIdx + 1)
                .some(
                  (m) =>
                    String(m.role) === 'assistant' || String(m.role) === 'model'
                );
            const lastMsg = data.messages[data.messages.length - 1];
            const lastIsAssistantAndIdle =
              data.pendingStatus === 'idle' &&
              Boolean(lastMsg) &&
              (String(lastMsg?.role) === 'assistant' ||
                String(lastMsg?.role) === 'model');

            if (hasExpectedAssistant || hasAssistantAfterUser || lastIsAssistantAndIdle) {
              clearPendingChatJob(sessionId);
              setSending(false);
              void refreshSessions();
              return 'completed';
            }

            if (data.pendingStatus === 'failed') {
              clearPendingChatJob(sessionId);
              setSending(false);
              return 'failed';
            }
          } catch (pollErr) {
            if (pollTokenRef.current !== myToken) return 'cancelled';
            missCount += 1;
            const status = pollErr instanceof ApiError ? pollErr.status : undefined;
            if (status === 401 || status === 403 || (status === 404 && missCount >= 3)) {
              clearPendingChatJob(sessionId);
              setSending(false);
              return 'failed';
            }
          }

          await waitForNextTick(2000);
        }

        if (pollTokenRef.current !== myToken) return 'cancelled';
        clearPendingChatJob(sessionId);
        setSending(false);
        return 'failed';
      } finally {
        visibilityWakeRef.current = null;
      }
    },
    [refreshSessions]
  );

  const handleSend = useCallback(
    async (overrideText?: string) => {
      // Guests are allowed up to 4 free chats (enforced by backend)
      const promptText = (overrideText ?? inputText).trim();
      if ((!promptText && !attachment) || sending) return;

      const effectiveText =
        promptText ||
        (attachment?.kind === 'image'
          ? 'Please analyze this image.'
          : `Please analyze ${attachment?.name || 'this document'}.`);

      const currentAttachment = attachment;
      const sid =
        activeSessionId ||
        `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const userMsgId = `u_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const assistantMsgId = `a_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

      pollTokenRef.current += 1;
      stopSpeaking();
      setInputText('');
      setAttachment(null);
      setSending(true);
      setStatusBanner(null);
      setActiveSessionId(sid);
      writePendingChatJob({
        sessionId: sid,
        userMessageId: userMsgId,
        assistantMessageId: assistantMsgId,
        startedAt: Date.now(),
      });

      const editIdx =
        !overrideText && editingMsgId
          ? messages.findIndex((m) => m.id === editingMsgId)
          : -1;

      const userMsg: ChatMessage = {
        id: userMsgId,
        role: 'user',
        text: effectiveText,
        attachment: currentAttachment
          ? {
              kind: currentAttachment.kind,
              name: currentAttachment.name,
              previewUrl: currentAttachment.previewUrl,
            }
          : undefined,
      };

      if (editIdx >= 0) {
        const replacedBranch = messages.slice(editIdx);
        const editedSource = replacedBranch[0];
        const priorVersions = editedSource?.versions ?? [];
        const snapshot: ChatBranchVersion = {
          id: editedSource?.id || `ver-${Date.now()}`,
          branchMessages: replacedBranch.map((m, idx) =>
            idx === 0 ? { ...m, versions: undefined } : m
          ),
          createdAt: Date.now(),
        };
        userMsg.versions = [...priorVersions, snapshot];
      }

      const baseMessages = editIdx >= 0 ? messages.slice(0, editIdx) : messages;
      if (editingMsgId) {
        setEditingMsgId(null);
      }

      const nextMessages = [...baseMessages, userMsg];
      setMessages(nextMessages);

      try {
        const history = baseMessages.slice(-24).map((m) => ({
          role: m.role,
          content: m.text,
        }));

        const res = await sendChatMessage({
          content: effectiveText,
          displayContent: effectiveText,
          sessionId: sid,
          userMessageId: userMsgId,
          assistantMessageId: assistantMsgId,
          attachmentsMeta: currentAttachment
            ? [
                {
                  type: currentAttachment.kind,
                  name: currentAttachment.name,
                  mimeType: currentAttachment.mimeType,
                },
              ]
            : undefined,
          history,
          language: language.name,
          systemInstruction: buildClarifyingSystemInstruction(
            language,
            Boolean(currentAttachment)
          ),
          image:
            currentAttachment?.kind === 'image'
              ? [
                  {
                    mimeType: currentAttachment.mimeType,
                    base64Data: currentAttachment.base64Data,
                  },
                ]
              : undefined,
          document:
            currentAttachment?.kind === 'document'
              ? [
                  {
                    name: currentAttachment.name,
                    mimeType: currentAttachment.mimeType,
                    base64Data: currentAttachment.base64Data,
                  },
                ]
              : undefined,
        });

        clearPendingChatJob(sid);
        const aiMsg: ChatMessage = {
          id: res.messageId || assistantMsgId,
          role: 'assistant',
          text: res.reply,
        };
        setMessages((prev) => [...prev, aiMsg]);
        setActiveSessionId(res.sessionId);
        setSending(false);
        void refreshSessions();
        if (
          isAuthenticated &&
          user?.personalizations?.onboardingCompleted !== true &&
          user?.personalizations?.onboardingSnoozed
        ) {
          const nextCount = Number(user.personalizations.chatsSinceOnboardingSkip || 0) + 1;
          updateLocalUser({
            personalizations: {
              ...user.personalizations,
              chatsSinceOnboardingSkip: nextCount,
            },
          });
        }
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Unable to reach AISA right now.';
        if (!isAuthenticated && /guest|4 free|log in/i.test(msg)) {
          clearPendingChatJob(sid);
          setSending(false);
          if (typeof window !== 'undefined') {
            sessionStorage.setItem('aisa_pending_guest_session', sid);
          }
          requireLoginPrompt('continue chatting with AISA™');
          return;
        }
        if (
          /FREE_CHAT_LIMIT_REACHED|DAILY_FUP_LIMIT_REACHED|FREE_MEDIA_LIMIT_REACHED|MONTHLY_UPLOAD_LIMIT_REACHED|VOICE_QUOTA_EXCEEDED|upgrade your plan|Upgrade to AISA/i.test(
            msg
          )
        ) {
          clearPendingChatJob(sid);
          setSending(false);
          showPopup({
            type: 'info',
            title: 'Plan Limit Reached',
            message: msg,
          });
          router.push('/plans');
          return;
        }

        const isRecoverableDisconnect =
          !(err instanceof ApiError) ||
          err.status === 408 ||
          err.status === 502 ||
          err.status === 503 ||
          err.status === 504;

        if (isRecoverableDisconnect) {
          const outcome = await pollPendingSession(sid, assistantMsgId, userMsgId);
          if (outcome === 'completed' || outcome === 'cancelled') {
            return;
          }
        }

        clearPendingChatJob(sid);
        setSending(false);
        setMessages((prev) => [
          ...prev,
          {
            id: `err_${Date.now()}`,
            role: 'assistant',
            text: 'Something went wrong while generating a response. Please try again in a moment.',
          },
        ]);
      }
    },
    [
      activeSessionId,
      attachment,
      editingMsgId,
      inputText,
      isAuthenticated,
      language,
      messages,
      pollPendingSession,
      refreshSessions,
      requireLoginPrompt,
      router,
      sending,
      showPopup,
      stopSpeaking,
      updateLocalUser,
      user?.personalizations,
    ]
  );

  const loadSession = useCallback(
    async (session: ChatSession) => {
      const sid = session.sessionId || session._id || session.id;
      if (!sid) return;
      setRightView('chat');
      if (session.isLocked) {
        setPinInput('');
        setPinError(null);
        setPinModal({ mode: 'unlock', sessionId: sid, intent: 'open' });
        return;
      }
      pollTokenRef.current += 1;
      setSending(false);
      setLoadingSession(true);
      try {
        const data = await getChatSessionMessages(sid);
        setActiveSessionId(data.sessionId);
        setMessages(mapBackendMessages(data.messages));
        if (data.pendingStatus === 'processing') {
          setSending(true);
          void pollPendingSession(
            data.sessionId || sid,
            data.pendingMessageId || '',
            ''
          ).then((outcome) => {
            if (outcome === 'failed') {
              setMessages((prev) => [
                ...prev,
                {
                  id: `err_${Date.now()}`,
                  role: 'assistant',
                  text: 'Something went wrong while generating a response. Please try again in a moment.',
                },
              ]);
            }
          });
        }
      } catch (err) {
        setStatusBanner(err instanceof Error ? err.message : 'Could not load chat.');
      } finally {
        setLoadingSession(false);
      }
    },
    [pollPendingSession]
  );

  useEffect(() => {
    handleSendRef.current = handleSend;
  }, [handleSend]);

  useEffect(() => {
    const newChatParam = searchParams.get('newChat');
    const promptParam = searchParams.get('initialPrompt');
    const sessionParam = searchParams.get('sessionId');
    const shareParam = searchParams.get('shareId') || (isAuthenticated ? getStoredPendingShareId() : null);

    if (shareParam) {
      if (!isAuthenticated) {
        setStoredPendingShareId(shareParam);
        requireLoginPrompt('continue this shared conversation');
        return;
      }
      setStoredPendingShareId(null);
      setLoadingSession(true);
      void continueSharedChatSession(shareParam)
        .then((forked) => {
          setActiveSessionId(forked.sessionId);
          setMessages(mapBackendMessages(forked.messages));
          void refreshSessions();
          router.replace('/chat');
        })
        .catch(() => {})
        .finally(() => setLoadingSession(false));
      return;
    }

    if (newChatParam && newChatParam !== lastNewChatRef.current) {
      lastNewChatRef.current = newChatParam;
      lastLoadedSessionRef.current = null;
      pollTokenRef.current += 1;
      clearPendingChatJob();
      setSending(false);
      setActiveSessionId(null);
      setMessages([]);
      setInputText('');
      setAttachment(null);
      router.replace('/chat');
      return;
    }

    if (sessionParam && sessionParam !== lastLoadedSessionRef.current) {
      lastLoadedSessionRef.current = sessionParam;
      void loadSession({ sessionId: sessionParam });
      return;
    }

    if (promptParam && !initializedPromptRef.current) {
      initializedPromptRef.current = true;
      void handleSendRef.current(promptParam);
      router.replace('/chat');
      return;
    }

    if (!isBootstrapping && !restoredPendingRef.current) {
      restoredPendingRef.current = true;
      const pendingJob = readPendingChatJob();
      if (pendingJob) {
        setLoadingSession(true);
        void getChatSessionMessages(pendingJob.sessionId)
          .then((data) => {
            if (data.messages.length > 0) {
              setActiveSessionId(data.sessionId || pendingJob.sessionId);
              setMessages(mapBackendMessages(data.messages));
            }
            const hasExpectedAssistant = pendingJob.assistantMessageId
              ? data.messages.some(
                  (m) => (m.id || m._id) === pendingJob.assistantMessageId
                )
              : false;
            const userIdx = pendingJob.userMessageId
              ? data.messages.findIndex(
                  (m) => (m.id || m._id) === pendingJob.userMessageId
                )
              : -1;
            const hasAssistantAfterUser =
              userIdx >= 0 &&
              data.messages
                .slice(userIdx + 1)
                .some(
                  (m) =>
                    String(m.role) === 'assistant' || String(m.role) === 'model'
                );
            const lastMsg = data.messages[data.messages.length - 1];
            const lastIsAssistantAndIdle =
              data.pendingStatus === 'idle' &&
              Boolean(lastMsg) &&
              (String(lastMsg?.role) === 'assistant' ||
                String(lastMsg?.role) === 'model');

            if (hasExpectedAssistant || hasAssistantAfterUser || lastIsAssistantAndIdle) {
              clearPendingChatJob(pendingJob.sessionId);
              void refreshSessions();
              return;
            }

            if (data.pendingStatus === 'processing') {
              setSending(true);
              void pollPendingSession(
                pendingJob.sessionId,
                pendingJob.assistantMessageId,
                pendingJob.userMessageId
              ).then((outcome) => {
                if (outcome === 'failed') {
                  setMessages((prev) => [
                    ...prev,
                    {
                      id: `err_${Date.now()}`,
                      role: 'assistant',
                      text: 'Something went wrong while generating a response. Please try again in a moment.',
                    },
                  ]);
                }
              });
              return;
            }

            clearPendingChatJob(pendingJob.sessionId);
          })
          .catch(() => {
            clearPendingChatJob(pendingJob.sessionId);
          })
          .finally(() => {
            setLoadingSession(false);
          });
      }
    }
  }, [
    isAuthenticated,
    isBootstrapping,
    loadSession,
    pollPendingSession,
    refreshSessions,
    requireLoginPrompt,
    router,
    searchParams,
  ]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    if (!pendingAgentPrompt || rightView !== 'chat' || activeSessionId !== null || messages.length > 0) {
      return;
    }
    const promptToSend = pendingAgentPrompt;
    setPendingAgentPrompt(null);
    void handleSendRef.current(promptToSend);
  }, [activeSessionId, messages.length, pendingAgentPrompt, rightView]);

  const handleNewChat = () => {
    pollTokenRef.current += 1;
    clearPendingChatJob();
    setSending(false);
    stopSpeaking();
    setHeaderMenuOpen(false);
    setRightView('chat');
    setActiveSessionId(null);
    setMessages([]);
    setInputText('');
    setAttachment(null);
    setEditingMsgId(null);
  };

  useEffect(() => {
    if (!headerMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (headerMenuRef.current && !headerMenuRef.current.contains(event.target as Node)) {
        setHeaderMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHeaderMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [headerMenuOpen]);

  const attachSelectedFile = useCallback(
    (file: File) => {
      if (file.size > 10 * 1024 * 1024) {
        setStatusBanner(t('fileTooLargeMsg') || 'Please choose a file under 10 MB.');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        const isImage =
          file.type.startsWith('image/') ||
          /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);
        setAttachment({
          kind: isImage ? 'image' : 'document',
          name: file.name || (isImage ? 'photo.png' : 'document.pdf'),
          mimeType: file.type || (isImage ? 'image/png' : 'application/pdf'),
          base64Data: base64,
          previewUrl: isImage ? result : undefined,
        });
        setStatusBanner(null);
      };
      reader.readAsDataURL(file);
    },
    [t]
  );

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    attachSelectedFile(file);
  };

  const stopCameraModal = useCallback(() => {
    cameraStreamRef.current?.getTracks().forEach((tr) => tr.stop());
    cameraStreamRef.current = null;
    setCameraModalOpen(false);
  }, []);

  const handleOpenPhotoPicker = async () => {
    setAttachMenuOpen(false);
    if (!requireLoginPrompt('upload files for analysis')) return;
    const picked = await pickFileWithSafeStartDir('image');
    if (picked === 'fallback') {
      photoInputRef.current?.click();
    } else if (picked) {
      attachSelectedFile(picked);
    }
  };

  const handleOpenDocumentPicker = async () => {
    setAttachMenuOpen(false);
    if (!requireLoginPrompt('upload files for analysis')) return;
    const picked = await pickFileWithSafeStartDir('document');
    if (picked === 'fallback') {
      docInputRef.current?.click();
    } else if (picked) {
      attachSelectedFile(picked);
    }
  };

  const handleOpenCameraCapture = async () => {
    setAttachMenuOpen(false);
    if (!requireLoginPrompt('upload files for analysis')) return;
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      cameraInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      cameraStreamRef.current = stream;
      setCameraModalOpen(true);
      setTimeout(() => {
        if (cameraVideoRef.current) {
          cameraVideoRef.current.srcObject = stream;
          void cameraVideoRef.current.play().catch(() => {});
        }
      }, 40);
    } catch {
      cameraInputRef.current?.click();
    }
  };

  const handleCaptureCameraFrame = () => {
    const videoEl = cameraVideoRef.current;
    if (!videoEl) return;
    const width = videoEl.videoWidth || 1280;
    const height = videoEl.videoHeight || 720;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(videoEl, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    setAttachment({
      kind: 'image',
      name: `camera_${Date.now()}.jpg`,
      mimeType: 'image/jpeg',
      base64Data: base64,
      previewUrl: dataUrl,
    });
    stopCameraModal();
  };

  useEffect(() => {
    if (!attachMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (attachMenuRef.current && !attachMenuRef.current.contains(event.target as Node)) {
        setAttachMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setAttachMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [attachMenuOpen]);

  useEffect(() => {
    return () => {
      cameraStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      cameraStreamRef.current = null;
    };
  }, []);

  const startMediaRecorderVoice = async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setStatusBanner(
        'Voice recording is unavailable here. Please use HTTPS or localhost and allow microphone access.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/mp4',
        'audio/ogg;codecs=opus',
      ];
      const supportedMime =
        typeof MediaRecorder !== 'undefined' && typeof MediaRecorder.isTypeSupported === 'function'
          ? preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) || ''
          : '';

      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      const resolvedMime = recorder.mimeType || supportedMime || 'audio/webm';
      const fileExt = resolvedMime.includes('mp4')
        ? 'mp4'
        : resolvedMime.includes('ogg')
          ? 'ogg'
          : 'webm';

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };
      recorder.onerror = () => {
        stream.getTracks().forEach((tr) => tr.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsRecording(false);
        setStatusBanner('Audio recording failed. Please check your microphone and try again.');
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((tr) => tr.stop());
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsRecording(false);

        const blob = new Blob(audioChunksRef.current, { type: resolvedMime });
        audioChunksRef.current = [];
        if (blob.size === 0) {
          setStatusBanner('No audio was captured. Please speak and try again.');
          return;
        }

        setTranscribing(true);
        try {
          const dataUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => resolve(String(reader.result || ''));
            reader.onerror = () => reject(new Error('Failed to encode audio recording.'));
            reader.readAsDataURL(blob);
          });
          const text = await voiceApi.transcribeAudioBase64(
            dataUrl,
            resolvedMime.split(';')[0] || 'audio/webm',
            `voice_${Date.now()}.${fileExt}`,
            language.whisperCode
          );
          if (text) {
            const prefix = voicePrefixRef.current;
            setInputText(prefix ? `${prefix} ${text}` : text);
            setStatusBanner(null);
          } else {
            setStatusBanner('No speech detected. Please speak clearly and try again.');
          }
        } catch (err) {
          setStatusBanner(err instanceof Error ? err.message : 'Voice transcription failed.');
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      setStatusBanner(null);
      setIsRecording(true);
      recorder.start(250);
    } catch (err) {
      const message =
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone permission denied. Please allow microphone access in your browser.'
          : 'Microphone access denied or unavailable in this browser.';
      setStatusBanner(message);
      setIsRecording(false);
    }
  };

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort?.();
        recognitionRef.current?.stop();
      } catch {
        // Ignore cleanup errors
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        try {
          mediaRecorderRef.current.stop();
        } catch {
          // Ignore cleanup errors
        }
      }
      mediaStreamRef.current?.getTracks().forEach((tr) => tr.stop());
      mediaStreamRef.current = null;
    };
  }, []);

  const toggleVoiceInput = async () => {
    if (!requireLoginPrompt('use voice input')) return;
    if (transcribing) return;

    if (isRecording) {
      setIsRecording(false);
      if (recognitionRef.current) {
        const rec = recognitionRef.current;
        recognitionRef.current = null;
        try {
          rec.stop();
        } catch {
          // Ignore
        }
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      return;
    }

    voicePrefixRef.current = inputText.trim();
    setStatusBanner(null);

    const win = window as unknown as {
      SpeechRecognition?: new () => WebSpeechRecognition;
      webkitSpeechRecognition?: new () => WebSpeechRecognition;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (SpeechRec && !preferRecorderFallbackRef.current) {
      try {
        const rec = new SpeechRec();
        rec.lang = language.sttLocale || 'en-IN';
        rec.continuous = false;
        rec.interimResults = true;
        rec.onresult = (event) => {
          const parts: string[] = [];
          for (let i = 0; i < event.results.length; i++) {
            const part = event.results[i]?.[0]?.transcript?.trim();
            if (part) parts.push(part);
          }
          const transcript = parts.join(' ').trim();
          const prefix = voicePrefixRef.current;
          setInputText(prefix && transcript ? `${prefix} ${transcript}` : transcript || prefix);
        };
        rec.onerror = (event) => {
          const errCode = event?.error || '';
          recognitionRef.current = null;
          setIsRecording(false);

          if (errCode === 'not-allowed' || errCode === 'permission-denied') {
            setStatusBanner(
              'Microphone access denied. Please allow microphone permission in your browser.'
            );
            return;
          }

          if (
            errCode === 'network' ||
            errCode === 'service-not-allowed' ||
            errCode === 'language-not-supported' ||
            errCode === 'audio-capture'
          ) {
            // Browser speech service unavailable (common on Linux/Chromium) -> fall back to backend Whisper STT
            preferRecorderFallbackRef.current = true;
            void startMediaRecorderVoice();
            return;
          }

          if (errCode === 'no-speech') {
            setStatusBanner('No speech detected. Please speak clearly and try again.');
            return;
          }

          if (errCode && errCode !== 'aborted') {
            setStatusBanner(`Voice input error (${errCode}). Switching to audio recorder...`);
            preferRecorderFallbackRef.current = true;
            void startMediaRecorderVoice();
          }
        };
        rec.onend = () => {
          recognitionRef.current = null;
          setIsRecording(false);
        };
        recognitionRef.current = rec;
        setIsRecording(true);
        rec.start();
        return;
      } catch {
        recognitionRef.current = null;
        setIsRecording(false);
        preferRecorderFallbackRef.current = true;
      }
    }

    await startMediaRecorderVoice();
  };

  const handleOpenVersionsModal = (msg: ChatMessage) => {
    const versions = msg.versions;
    if (!versions || versions.length === 0) return;
    const msgIdx = messages.findIndex((m) => m.id === msg.id);
    const currentBranch = msgIdx >= 0 ? messages.slice(msgIdx) : [msg];
    const allVersions: ChatBranchVersion[] = [
      ...versions,
      {
        id: msg.id,
        branchMessages: currentBranch.map((m, idx) =>
          idx === 0 ? { ...m, versions: undefined } : m
        ),
        createdAt: Date.now(),
      },
    ];
    setVersionsModalState({
      versions: allVersions,
      prefixMessages: msgIdx > 0 ? messages.slice(0, msgIdx) : [],
      selectedIndex: 0,
    });
  };

  const handleBranchInNewChat = () => {
    if (!versionsModalState) return;
    const selected = versionsModalState.versions[versionsModalState.selectedIndex];
    if (!selected) return;
    const cleanBranch = selected.branchMessages.map((m) => ({
      ...m,
      versions: undefined,
    }));
    const cleanPrefix = versionsModalState.prefixMessages.map((m) => ({
      ...m,
      versions: undefined,
    }));
    stopSpeaking();
    setHeaderMenuOpen(false);
    setActiveSessionId(null);
    setEditingMsgId(null);
    setInputText('');
    setAttachment(null);
    setMessages([...cleanPrefix, ...cleanBranch]);
    setVersionsModalState(null);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API unavailable');
      }
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      try {
        const el = document.createElement('textarea');
        el.value = text;
        el.setAttribute('readonly', '');
        el.style.position = 'fixed';
        el.style.opacity = '0';
        document.body.appendChild(el);
        el.select();
        document.execCommand('copy');
        document.body.removeChild(el);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 1500);
      } catch {
        setStatusBanner('Copy failed. Please copy the text manually.');
      }
    }
  };

  const handleFeedback = async (msg: ChatMessage, type: 'thumbs_up' | 'thumbs_down') => {
    setFeedbackMap((prev) => ({ ...prev, [msg.id]: type }));
    try {
      await submitMessageFeedback({
        sessionId: activeSessionId || 'guest',
        messageId: msg.id,
        type,
        responseText: msg.text,
        userName: user?.name,
        userEmail: user?.email,
      });
    } catch {
      // Best effort
    }
  };

  const handleShareChat = async () => {
    if (!requireLoginPrompt('share conversations')) return;
    if (!messages.length) return;
    const sid = activeSessionId || `sess_${Date.now()}`;
    try {
      const { shareUrl } = await shareChatSession(
        sid,
        messages.map((m) => ({ role: m.role, content: m.text })),
        messages[0]?.text.slice(0, 42) || 'AISA™ Chat'
      );
      setShareModalUrl(shareUrl);
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Could not share chat.');
    }
  };

  const patchLocalSession = useCallback(
    (sid: string, patch: Partial<ChatSession>, fallback?: ChatSession) => {
      setSessions((prev) => {
        const idx = prev.findIndex((s) => (s.sessionId || s._id || s.id) === sid);
        if (idx >= 0) {
          return prev.map((s, i) => (i === idx ? { ...s, ...patch } : s));
        }
        if (fallback) {
          return [{ ...fallback, ...patch }, ...prev];
        }
        return prev;
      });
    },
    []
  );

  const handleShareSession = async (session: ChatSession) => {
    if (!requireLoginPrompt('share conversations')) return;
    const sid = session.sessionId || session._id || session.id || activeSessionId;
    if (!sid || actionBusy) return;
    setActionBusy(true);
    try {
      let shareMessages: Array<{ role: 'user' | 'assistant'; content: string }> = [];
      if (sid === activeSessionId && messages.length > 0) {
        shareMessages = messages.map((m) => ({ role: m.role, content: m.text }));
      } else {
        const data = await getChatSessionMessages(sid);
        shareMessages = data.messages.map((m) => ({
          role: String(m.role) === 'assistant' ? 'assistant' : 'user',
          content: m.content || m.text || m.message || '',
        }));
      }
      if (!shareMessages.length) {
        setStatusBanner('This conversation has no messages to share yet.');
        return;
      }
      const fallbackTitle =
        session.title?.trim() || shareMessages[0]?.content.slice(0, 42) || 'AISA™ Chat';
      const { shareUrl } = await shareChatSession(sid, shareMessages, fallbackTitle);
      setShareModalUrl(shareUrl);
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Could not share chat.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleTogglePin = async (session: ChatSession) => {
    const sid = session.sessionId || session._id || session.id;
    if (!sid || actionBusy) return;
    const nextPinned = !session.isPinned;
    setActionBusy(true);
    try {
      await updateChatSessionMeta(sid, { isPinned: nextPinned });
      patchLocalSession(sid, { isPinned: nextPinned }, session);
      void refreshSessions();
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Unable to update pin status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleLock = async (session: ChatSession) => {
    const sid = session.sessionId || session._id || session.id;
    if (!sid || actionBusy) return;
    setActionBusy(true);
    try {
      if (session.isLocked) {
        setPinInput('');
        setPinError(null);
        setPinModal({ mode: 'unlock', sessionId: sid, intent: 'unlock' });
        return;
      }
      const { hasPin } = await getChatLockPinStatus();
      if (!hasPin) {
        setPinInput('');
        setPinConfirmInput('');
        setPinError(null);
        setPinModal({ mode: 'setup', sessionId: sid, targetLocked: true });
        return;
      }
      await updateChatSessionMeta(sid, { isLocked: true });
      patchLocalSession(sid, { isLocked: true }, session);
      setLockedExpanded(true);
      void refreshSessions();
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Failed to update lock status.');
    } finally {
      setActionBusy(false);
    }
  };

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinModal || actionBusy) return;
    setPinError(null);
    if (!/^\d{4}$/.test(pinInput)) {
      setPinError('Please enter a 4-digit numeric PIN.');
      return;
    }
    setActionBusy(true);
    try {
      if (pinModal.mode === 'setup') {
        if (pinInput !== pinConfirmInput) {
          setPinError('PINs do not match.');
          return;
        }
        await setupChatLockPin(pinInput, pinConfirmInput);
        const targetLocked = pinModal.targetLocked ?? true;
        await updateChatSessionMeta(pinModal.sessionId, {
          isLocked: targetLocked,
        });
        patchLocalSession(pinModal.sessionId, { isLocked: targetLocked });
        setPinModal(null);
        setLockedExpanded(true);
        void refreshSessions();
      } else {
        const ok = await verifyChatLockPin(pinInput);
        if (!ok) {
          setPinError('Incorrect PIN.');
          return;
        }
        const intent = pinModal.intent || 'open';
        const targetSid = pinModal.sessionId;
        setPinModal(null);
        if (intent === 'unlock') {
          await updateChatSessionMeta(targetSid, { isLocked: false, pin: pinInput.trim() });
          patchLocalSession(targetSid, { isLocked: false });
          void refreshSessions();
          return;
        }
        setLoadingSession(true);
        setRightView('chat');
        const data = await getChatSessionMessages(targetSid);
        setActiveSessionId(data.sessionId);
        setMessages(
          data.messages.map((m, idx) => ({
            id: m.id || m._id || `m_${idx}_${Date.now()}`,
            role: String(m.role) === 'assistant' ? 'assistant' : 'user',
            text: m.content || m.text || m.message || '',
          }))
        );
        setLoadingSession(false);
      }
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'PIN verification failed.');
      setLoadingSession(false);
    } finally {
      setActionBusy(false);
    }
  };

  const handleAssignProject = async (session: ChatSession, projectName: string) => {
    const sid = session.sessionId || session._id || session.id;
    if (!sid || actionBusy) return;
    const cleanName = projectName.trim();
    setActionBusy(true);
    try {
      await updateChatSessionMeta(sid, { projectName: cleanName });
      patchLocalSession(sid, { projectName: cleanName }, session);
      if (cleanName) {
        setExpandedProjects((prev) => ({ ...prev, [cleanName]: true }));
      }
      setProjectTarget(null);
      setNewProjectName('');
      void refreshSessions();
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Unable to move chat to project.');
    } finally {
      setActionBusy(false);
    }
  };

  const requestDeleteSession = (session: ChatSession) => {
    if (session.isLocked) {
      setStatusBanner('Please unlock this chat before deleting it.');
      return;
    }
    setDeleteTarget(session);
  };

  const confirmDeleteSession = async () => {
    if (!deleteTarget || actionBusy) return;
    const sid = deleteTarget.sessionId || deleteTarget._id || deleteTarget.id;
    setDeleteTarget(null);
    if (!sid) return;
    setActionBusy(true);
    try {
      await deleteChatSession(sid);
      setSessions((prev) => prev.filter((s) => (s.sessionId || s._id || s.id) !== sid));
      if (activeSessionId === sid) {
        handleNewChat();
      }
      void refreshSessions();
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Unable to delete chat.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleRenameSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || actionBusy) return;
    const sid = renameTarget.sessionId || renameTarget._id || renameTarget.id;
    const trimmedTitle = renameText.trim();
    if (!sid || !trimmedTitle) return;
    setActionBusy(true);
    try {
      await renameChatSession(sid, trimmedTitle);
      patchLocalSession(sid, { title: trimmedTitle }, renameTarget);
      setRenameTarget(null);
      void refreshSessions();
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Unable to rename chat.');
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleArchive = async (session: ChatSession) => {
    const sid = session.sessionId || session._id || session.id;
    if (!sid || actionBusy) return;
    const nextArchived = !session.isArchived;
    setActionBusy(true);
    try {
      await updateChatSessionMeta(sid, { isArchived: nextArchived });
      patchLocalSession(sid, { isArchived: nextArchived }, session);
      void refreshSessions();
    } catch (err) {
      setStatusBanner(err instanceof Error ? err.message : 'Unable to archive chat.');
    } finally {
      setActionBusy(false);
    }
  };

  const {
    archivedSessions,
    lockedSessions,
    projectGroups,
    pinnedSessions,
    recentSessions,
  } = useMemo(() => {
    const archived: ChatSession[] = [];
    const locked: ChatSession[] = [];
    const pinned: ChatSession[] = [];
    const recent: ChatSession[] = [];
    const projectMap = new Map<string, ChatSession[]>();

    for (const s of sessions) {
      if (s.isArchived) {
        archived.push(s);
        continue;
      }
      if (s.isLocked) {
        locked.push(s);
        continue;
      }
      if (s.projectName && s.projectName.trim()) {
        const key = s.projectName.trim();
        const list = projectMap.get(key) || [];
        list.push(s);
        projectMap.set(key, list);
        continue;
      }
      if (s.isPinned) {
        pinned.push(s);
      } else {
        recent.push(s);
      }
    }

    return {
      archivedSessions: archived,
      lockedSessions: locked,
      projectGroups: Array.from(projectMap.entries()).map(([name, items]) => ({
        name,
        items,
      })),
      pinnedSessions: pinned,
      recentSessions: recent,
    };
  }, [sessions]);

  const renderSessionRow = (
    session: ChatSession,
    idx: number,
    options?: { prefix?: string; indented?: boolean; isArchivedRow?: boolean }
  ) => {
    const sid = session.sessionId || session._id || session.id || `${options?.prefix || 's'}-${idx}`;
    const isActive = Boolean(activeSessionId) && sid === activeSessionId;
    return (
      <div
        key={sid}
        className={`flex items-center justify-between gap-1.5 rounded-xl border px-2.5 py-2 text-xs transition ${
          options?.indented ? 'ml-3' : ''
        }`}
        style={{
          background: isActive ? 'var(--pill-bg)' : 'var(--card-bg)',
          borderColor: isActive ? 'var(--suggestion-border)' : 'var(--card-border)',
          color: 'var(--text-dark)',
        }}
      >
        <button
          type="button"
          onClick={() => {
            if (typeof window !== 'undefined') {
              window.dispatchEvent(new Event('aisa:close-mobile-sidebar'));
              requestAnimationFrame(() => void loadSession(session));
            } else {
              void loadSession(session);
            }
          }}
          className="flex min-w-0 flex-1 items-center gap-2 text-left font-medium"
        >
          {session.isLocked ? (
            <Lock className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary-text)' }} />
          ) : options?.isArchivedRow ? (
            <Archive className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary-text)' }} />
          ) : (
            <MessageSquare className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary-text)' }} />
          )}
          <span className="truncate">{session.title || t('newChat') || 'New Chat'}</span>
        </button>
        {session.isPinned && (
          <Pin className="h-3 w-3 shrink-0" style={{ color: 'var(--primary-text)' }} />
        )}
        <button
          type="button"
          onClick={() => setMenuSession(session)}
          className="rounded-md p-1 transition hover:bg-black/10"
          aria-label={`Chat options for ${session.title || t('newChat') || 'New Chat'}`}
        >
          <MoreHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--text-muted)' }} />
        </button>
      </div>
    );
  };

  const sidebarExtra = (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between px-1">
        <span
          className="text-[11px] font-extrabold tracking-wider uppercase"
          style={{ color: 'var(--text-muted)' }}
        >
          {showArchived
            ? t('archivedChats') || 'ARCHIVED CHATS'
            : t('chatHistory') || 'CHAT HISTORY'}
        </span>
        {isAuthenticated && (
          <div className="flex items-center gap-1">
            {(archivedSessions.length > 0 || showArchived) && (
              <button
                type="button"
                onClick={() => setShowArchived((v) => !v)}
                className="rounded-lg p-1 transition"
                style={{
                  background: showArchived ? 'var(--pill-bg)' : 'transparent',
                  color: showArchived ? 'var(--primary)' : 'var(--text-muted)',
                }}
                title={showArchived ? 'Show active chats' : 'Show archived chats'}
              >
                <Archive className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => void refreshSessions()}
              className="rounded-lg p-1 transition hover:bg-black/5"
              style={{ color: 'var(--primary-text)' }}
              title="Refresh chat history"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      {isBootstrapping || loadingSessions ? (
        <div className="space-y-2 py-2" aria-label="Loading chat history">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={`skel-${i}`}
              className="flex items-center gap-2.5 rounded-xl px-2.5 py-2.5 animate-pulse"
              style={{ background: 'var(--card-bg)' }}
            >
              <div className="h-3.5 w-3.5 shrink-0 rounded-full" style={{ background: 'var(--border-light)' }} />
              <div
                className="h-3 rounded-md"
                style={{
                  width: `${62 + ((i * 13) % 28)}%`,
                  background: 'var(--border-light)',
                }}
              />
            </div>
          ))}
        </div>
      ) : !isAuthenticated ? (
        <p className="px-1 py-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          {t('signInToViewChats') || 'Sign in to save and view your chats.'}
        </p>
      ) : showArchived ? (
        archivedSessions.length === 0 ? (
          <p className="px-1 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
            {t('noArchivedChats') || 'No archived chats.'}
          </p>
        ) : (
          <div className="space-y-1.5">
            {archivedSessions.map((item, idx) =>
              renderSessionRow(item, idx, { prefix: 'arch', isArchivedRow: true })
            )}
          </div>
        )
      ) : sessions.filter((s) => !s.isArchived).length === 0 ? (
        <p className="px-1 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
          {t('noSavedChats') || 'No saved chats yet.'}
        </p>
      ) : (
        <div className="space-y-3">
          {lockedSessions.length > 0 && (
            <div ref={lockedSectionRef} className="space-y-1.5">
              <button
                type="button"
                onClick={() => setLockedExpanded((v) => !v)}
                className="flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-bold"
                style={{
                  background: 'var(--pill-bg)',
                  borderColor: 'var(--suggestion-border)',
                  color: 'var(--primary-text)',
                }}
              >
                <Lock className="h-3.5 w-3.5" />
                <span className="flex-1 truncate text-left">
                  {t('lockChat') || 'Locked Chats'}
                </span>
                <span>{lockedSessions.length}</span>
                {lockedExpanded ? (
                  <ChevronDown className="h-3.5 w-3.5" />
                ) : (
                  <ChevronRight className="h-3.5 w-3.5" />
                )}
              </button>
              {lockedExpanded &&
                lockedSessions.map((item, idx) =>
                  renderSessionRow(item, idx, { prefix: 'lock', indented: true })
                )}
            </div>
          )}

          {projectGroups.length > 0 && (
            <div className="space-y-1.5">
              <div
                className="px-1 text-[10px] font-bold tracking-wider uppercase"
                style={{ color: 'var(--text-subtle)' }}
              >
                {t('projects') || 'PROJECTS'}
              </div>
              {projectGroups.map((group) => {
                const expanded = expandedProjects[group.name] ?? true;
                return (
                  <div key={group.name} className="space-y-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedProjects((prev) => ({
                          ...prev,
                          [group.name]: !expanded,
                        }))
                      }
                      className="flex w-full items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold"
                      style={{
                        background: 'var(--card-bg)',
                        borderColor: 'var(--card-border)',
                        color: 'var(--text-dark)',
                      }}
                    >
                      <Folder className="h-3.5 w-3.5" style={{ color: 'var(--primary-text)' }} />
                      <span className="flex-1 truncate text-left">{group.name}</span>
                      <span style={{ color: 'var(--text-subtle)' }}>{group.items.length}</span>
                      {expanded ? (
                        <ChevronDown className="h-3.5 w-3.5" style={{ color: 'var(--text-subtle)' }} />
                      ) : (
                        <ChevronRight className="h-3.5 w-3.5" style={{ color: 'var(--text-subtle)' }} />
                      )}
                    </button>
                    {expanded &&
                      group.items.map((item, idx) =>
                        renderSessionRow(item, idx, {
                          prefix: `proj-${group.name}`,
                          indented: true,
                        })
                      )}
                  </div>
                );
              })}
            </div>
          )}

          {pinnedSessions.length > 0 && (
            <div ref={pinnedSectionRef} className="space-y-1.5">
              <div
                className="px-1 text-[10px] font-bold tracking-wider uppercase"
                style={{ color: 'var(--text-subtle)' }}
              >
                {t('pinned') || 'PINNED'}
              </div>
              {pinnedSessions.map((item, idx) =>
                renderSessionRow(item, idx, { prefix: 'pin' })
              )}
            </div>
          )}

          {recentSessions.length > 0 && (
            <div className="space-y-1.5">
              {(pinnedSessions.length > 0 || projectGroups.length > 0) && (
                <div
                  className="px-1 text-[10px] font-bold tracking-wider uppercase"
                  style={{ color: 'var(--text-subtle)' }}
                >
                  {t('recents') || 'RECENTS'}
                </div>
              )}
              {recentSessions.slice(0, visibleRecentCount).map((item, idx) =>
                renderSessionRow(item, idx, { prefix: 'sess' })
              )}
              {recentSessions.length > visibleRecentCount && (
                <div
                  ref={(el) => {
                    if (!el || typeof IntersectionObserver === 'undefined') return;
                    const obs = new IntersectionObserver(
                      (entries) => {
                        if (entries[0]?.isIntersecting) {
                          setVisibleRecentCount((c) => c + 15);
                          obs.disconnect();
                        }
                      },
                      { threshold: 0.1 }
                    );
                    obs.observe(el);
                  }}
                  className="py-2 text-center text-[11px] font-medium"
                  style={{ color: 'var(--text-muted)' }}
                >
                  Loading more...
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );

  const activeSession = useMemo<ChatSession | null>(() => {
    if (!activeSessionId) return null;
    const match = sessions.find(
      (s) =>
        s.sessionId === activeSessionId ||
        s._id === activeSessionId ||
        s.id === activeSessionId
    );
    if (match) return match;
    return {
      sessionId: activeSessionId,
      id: activeSessionId,
      title: messages.find((m) => m.role === 'user')?.text.slice(0, 48) || 'New Chat',
    };
  }, [activeSessionId, messages, sessions]);

  const activeSessionTitle = useMemo(() => {
    if (!activeSession) {
      return messages.find((m) => m.role === 'user')?.text.slice(0, 48) || 'AISA™';
    }
    return (
      activeSession.title?.trim() ||
      messages.find((m) => m.role === 'user')?.text.slice(0, 48) ||
      'New Chat'
    );
  }, [activeSession, messages]);

  const renderChatActionItems = (target: ChatSession, closeMenu: () => void) => (
    <>
      <button
        type="button"
        onClick={() => {
          closeMenu();
          void handleTogglePin(target);
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition hover:bg-black/5"
        style={{ color: 'var(--text-dark)' }}
      >
        <Pin className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />
        <span>{target.isPinned ? t('unpin') || 'Unpin Chat' : t('pin') || 'Pin Chat'}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          closeMenu();
          setRenameTarget(target);
          setRenameText(target.title || '');
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition hover:bg-black/5"
        style={{ color: 'var(--text-dark)' }}
      >
        <Edit3 className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />
        <span>{t('renameChatTitle') || t('rename') || 'Rename Chat'}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          closeMenu();
          void handleShareSession(target);
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition hover:bg-black/5"
        style={{ color: 'var(--text-dark)' }}
      >
        <Share2 className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />
        <span>{t('share') || 'Share Chat'}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          closeMenu();
          void handleToggleLock(target);
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition hover:bg-black/5"
        style={{ color: 'var(--text-dark)' }}
      >
        {target.isLocked ? (
          <Unlock className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />
        ) : (
          <Lock className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />
        )}
        <span>{target.isLocked ? t('unlock') || 'Unlock Chat' : t('lockChat') || 'Lock Chat'}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          closeMenu();
          setProjectTarget(target);
          setNewProjectName('');
        }}
        className="flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs font-semibold transition hover:bg-black/5"
        style={{ color: 'var(--text-dark)' }}
      >
        <span className="flex items-center gap-2.5">
          <Folder className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />
          <span>{t('moveToProject') || 'Move to Project'}</span>
        </span>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--text-subtle)' }} />
      </button>

      <button
        type="button"
        onClick={() => {
          closeMenu();
          void handleToggleArchive(target);
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold transition hover:bg-black/5"
        style={{ color: 'var(--text-dark)' }}
      >
        <Archive className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />
        <span>{target.isArchived ? t('unarchive') || 'Unarchive Chat' : t('archive') || 'Archive Chat'}</span>
      </button>

      <div className="my-1 border-t" style={{ borderColor: 'var(--border-light)' }} />

      <button
        type="button"
        onClick={() => {
          closeMenu();
          requestDeleteSession(target);
        }}
        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-semibold text-rose-600 transition hover:bg-rose-50"
      >
        <Trash2 className="h-4 w-4 shrink-0" />
        <span>{t('deleteChatTitle') || t('deleteLabel') || 'Delete Chat'}</span>
      </button>
    </>
  );

  const composerBox = (
    <div className="mx-auto w-full max-w-3xl">
      {editingMsgId && (
        <div className="mb-2 flex items-center justify-between rounded-2xl bg-indigo-50 px-3.5 py-1.5 text-xs text-indigo-800">
          <span>Editing message — send to update branch</span>
          <button
            type="button"
            onClick={() => {
              setEditingMsgId(null);
              setInputText('');
            }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {attachment && (
        <div
          className="mb-2 flex items-center justify-between rounded-2xl border px-3.5 py-2"
          style={{
            background: 'var(--card-bg)',
            borderColor: 'var(--card-border)',
          }}
        >
          <div className="flex items-center gap-2.5 text-xs">
            {attachment.kind === 'image' ? (
              <ImageIcon className="h-4 w-4" style={{ color: 'var(--primary)' }} />
            ) : (
              <FileText className="h-4 w-4" style={{ color: 'var(--primary)' }} />
            )}
            <span className="font-medium" style={{ color: 'var(--text-dark)' }}>
              {attachment.name}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setAttachment(null)}
            className="rounded-lg p-1 hover:bg-black/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void handleSend();
        }}
        onDragOver={(e) => {
          e.preventDefault();
        }}
        onDrop={(e) => {
          e.preventDefault();
          const dropped = e.dataTransfer?.files?.[0];
          if (!dropped) return;
          if (!requireLoginPrompt('upload files for analysis')) return;
          attachSelectedFile(dropped);
        }}
        className="relative flex items-end gap-2 rounded-[28px] border px-3.5 py-2 shadow-[0_10px_28px_-10px_rgba(91,82,236,0.16)] transition focus-within:shadow-[0_12px_34px_-8px_rgba(91,82,236,0.24)]"
        style={{
          background: 'var(--input-bg)',
          borderColor: 'var(--border-light)',
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,.pdf,.doc,.docx,.txt,.csv,.json"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={photoInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={docInputRef}
          type="file"
          accept=".pdf,.doc,.docx,.txt,.csv,.json,application/pdf,text/plain"
          onChange={handleFileChange}
          className="hidden"
        />
        <input
          ref={cameraInputRef}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={handleFileChange}
          className="hidden"
        />

        <div ref={attachMenuRef} className="relative shrink-0">
          {attachMenuOpen && (
            <div
              role="menu"
              className="aisa-card absolute bottom-12 left-0 z-50 w-56 space-y-1 rounded-2xl p-2 shadow-2xl"
              style={{
                background: 'var(--card-bg)',
                borderColor: 'var(--card-border)',
              }}
            >
              <div
                className="px-2.5 pt-1 pb-1 text-[10px] font-extrabold tracking-wider uppercase"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('uploadToAnalyze') || 'Upload to Analyze'}
              </div>

              <button
                type="button"
                onClick={() => void handleOpenCameraCapture()}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition hover:bg-black/5"
                style={{ color: 'var(--text-dark)' }}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
                >
                  <Camera className="h-3.5 w-3.5" />
                </span>
                <span>{t('takePhoto') || 'Take Photo'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleOpenPhotoPicker()}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition hover:bg-black/5"
                style={{ color: 'var(--text-dark)' }}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                </span>
                <span>{t('choosePhoto') || 'Choose Photo'}</span>
              </button>

              <button
                type="button"
                onClick={() => void handleOpenDocumentPicker()}
                className="flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs font-semibold transition hover:bg-black/5"
                style={{ color: 'var(--text-dark)' }}
              >
                <span
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
                >
                  <FileText className="h-3.5 w-3.5" />
                </span>
                <span>{t('uploadDocument') || 'Upload Document'}</span>
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => {
              if (!requireLoginPrompt('upload files for analysis')) return;
              setAttachMenuOpen((prev) => !prev);
            }}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition hover:bg-black/5"
            title={t('uploadToAnalyze') || 'Upload to Analyze'}
            style={{
              color: attachMenuOpen ? 'var(--primary)' : 'var(--text-dark)',
              background: attachMenuOpen ? 'var(--pill-bg)' : undefined,
            }}
            aria-expanded={attachMenuOpen}
            aria-haspopup="menu"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        <textarea
          rows={1}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onPaste={(e) => {
            const pastedFile = Array.from(e.clipboardData?.files || [])[0];
            if (pastedFile) {
              if (!requireLoginPrompt('upload files for analysis')) return;
              e.preventDefault();
              attachSelectedFile(pastedFile);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              void handleSend();
            }
          }}
          placeholder={
            isRecording
              ? t('speakNowPlaceholder') || 'Listening... Speak now (click mic to stop)'
              : transcribing
                ? t('finalizingVoicePlaceholder') || 'Transcribing voice...'
                : isAuthenticated
                  ? t('askPlaceholder') || 'Ask AISA™'
                  : t('signInToChatPlaceholder') || 'Sign in to chat with AISA'
          }
          className="max-h-40 min-h-[38px] flex-1 resize-none bg-transparent px-1 py-2 text-sm outline-none"
          style={{ color: 'var(--text-dark)' }}
        />

        <button
          type="button"
          disabled={transcribing}
          onClick={() => void toggleVoiceInput()}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition disabled:opacity-45 ${
            isRecording ? 'animate-pulse bg-rose-500 text-white' : 'hover:bg-black/5'
          }`}
          style={!isRecording ? { color: 'var(--text-muted)' } : undefined}
          title={
            transcribing
              ? t('finalizingVoicePlaceholder') || 'Transcribing voice...'
              : isRecording
                ? t('stopAudio') || 'Stop voice input'
                : t('voiceInputTitle') || 'Voice input'
          }
          aria-label={isRecording ? 'Stop voice input' : 'Start voice input'}
        >
          {isRecording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <button
          type="submit"
          disabled={sending || (!inputText.trim() && !attachment)}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white shadow-xs transition hover:opacity-90 disabled:opacity-35"
          style={{ background: 'var(--primary)' }}
          aria-label="Send message"
        >
          <ArrowUp className="h-4 w-4" />
        </button>
      </form>
    </div>
  );

  return (
    <AppShell
      sidebarExtra={sidebarExtra}
      onNewChat={handleNewChat}
      onMarketplace={() => {
        stopSpeaking();
        setHeaderMenuOpen(false);
        setRightView('marketplace');
      }}
      marketplaceActive={rightView === 'marketplace'}
      showSidebarByDefault={true}
      onOpenPinned={() => {
        setShowArchived(false);
        setTimeout(() => {
          pinnedSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 80);
      }}
      onOpenLocked={() => {
        setShowArchived(false);
        setLockedExpanded(true);
        setTimeout(() => {
          lockedSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 80);
      }}
    >
      {rightView === 'marketplace' ? (
        <div className="h-full overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setRightView('chat')}
                className="aisa-card inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-xs font-bold transition hover:opacity-90"
                style={{ color: 'var(--text-dark)' }}
              >
                <ArrowLeft className="h-3.5 w-3.5" style={{ color: 'var(--primary)' }} />
                <span>{t('chat') || 'Back to Chat'}</span>
              </button>
            </div>

            <header className="space-y-2">
              <h1
                className="text-2xl font-extrabold tracking-tight sm:text-3xl"
                style={{ color: 'var(--text-dark)' }}
              >
                {t('marketplaceTitle') || 'AI Agents Marketplace'}
              </h1>
              <p className="max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                {t('marketplaceHeroDesc') ||
                  'Discover, subscribe, and launch specialized AI agents across Business OS, Legal, Education, Data Intelligence, Marketing, HR & Finance, and Creative workflows.'}
              </p>
            </header>

            <MarketplaceClient
              onStartAgentChat={(prompt) => {
                handleNewChat();
                setPendingAgentPrompt(prompt);
              }}
            />
          </div>
        </div>
      ) : (
        <div className="flex h-full min-h-0 flex-col overflow-hidden">
        {/* Chat Name + Dropdown Menu Bar when conversation has messages */}
        {messages.length > 0 && (
          <div className="mx-auto flex w-full max-w-5xl shrink-0 items-center justify-between gap-3 px-4 pt-3 pb-1 sm:px-6">
            <div ref={headerMenuRef} className="relative min-w-0">
              <button
                type="button"
                onClick={() => {
                  if (!activeSession) {
                    if (!requireLoginPrompt('manage chat options')) return;
                    return;
                  }
                  setHeaderMenuOpen((prev) => !prev);
                }}
                className="inline-flex max-w-full items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-sm font-semibold transition hover:bg-black/5"
                style={{ color: 'var(--text-dark)' }}
                aria-expanded={headerMenuOpen}
                aria-haspopup="menu"
                title="Chat actions"
              >
                <span className="truncate">{activeSessionTitle}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 transition-transform ${
                    headerMenuOpen ? 'rotate-180' : ''
                  }`}
                  style={{ color: 'var(--text-muted)' }}
                />
              </button>

              {headerMenuOpen && activeSession && (
                <div
                  role="menu"
                  className="aisa-card absolute top-full left-0 z-40 mt-1.5 w-60 space-y-1 rounded-2xl border p-2 shadow-2xl"
                  style={{ borderColor: 'var(--card-border)' }}
                >
                  {renderChatActionItems(activeSession, () => setHeaderMenuOpen(false))}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={handleShareChat}
              title="Share conversation"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-medium transition hover:bg-black/5"
              style={{ color: 'var(--text-dark)' }}
            >
              <Share2 className="h-4 w-4" />
              <span className="hidden sm:inline">{t('share') || 'Share'}</span>
            </button>
          </div>
        )}

        {statusBanner && (
          <div className="mx-auto mt-2 flex w-full max-w-3xl items-center justify-between rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            <span>{statusBanner}</span>
            <button type="button" onClick={() => setStatusBanner(null)}>
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {loadingSession ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
              Loading conversation...
            </div>
          </div>
        ) : messages.length === 0 ? (
          /* Clean Mobile-Style Welcome Above Bottom Input Box */
          <section className="mx-auto flex min-h-0 w-full max-w-2xl flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-6 text-center">
            <img
              src="/images/aisa-logo.png"
              alt="AISA™ AI Assistant"
              className="mb-4 h-20 w-20 object-contain sm:h-24 sm:w-24"
            />
            <h1
              className="text-2xl font-extrabold tracking-tight sm:text-3xl"
              style={{ color: 'var(--text-dark)' }}
            >
              {(CHAT_WELCOME_COPY[languageCode] || CHAT_WELCOME_COPY.en).heading}
            </h1>
            <p
              className="mt-2 max-w-md text-sm leading-relaxed sm:text-base"
              style={{ color: 'var(--text-muted)' }}
            >
              {(CHAT_WELCOME_COPY[languageCode] || CHAT_WELCOME_COPY.en).subheading}
            </p>
          </section>
        ) : (
          /* Mobile-App Messages + Clean Open Assistant Replies */
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-4 sm:px-6">
            <div className="mx-auto max-w-3xl space-y-5 pb-6">
              {messages.map((msg, msgIdx) => {
                const isUser = msg.role === 'user';
                const feedback = feedbackMap[msg.id];
                if (isUser) {
                  return (
                    <div key={msg.id} className="group flex flex-col items-end">
                      <div
                        className="max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-3 text-white shadow-xs sm:max-w-[74%]"
                        style={{ background: 'var(--primary)' }}
                      >
                        {msg.attachment && (
                          <div className="mb-2 overflow-hidden rounded-xl border border-white/20 bg-black/15 p-2">
                            {msg.attachment.kind === 'image' && msg.attachment.previewUrl ? (
                              <img
                                src={msg.attachment.previewUrl}
                                alt={msg.attachment.name}
                                className="max-h-52 rounded-lg object-contain"
                              />
                            ) : (
                              <div className="flex items-center gap-2 text-xs text-white">
                                <FileText className="h-4 w-4" />
                                <span>{msg.attachment.name}</span>
                              </div>
                            )}
                          </div>
                        )}
                        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
                          {msg.text}
                        </p>
                      </div>

                      <div
                        className="mt-1 flex items-center gap-1"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        <button
                          type="button"
                          onClick={() => void handleCopy(msg.id, msg.text)}
                          className="rounded-lg p-1.5 hover:bg-black/5"
                          title={t('copy') || 'Copy'}
                        >
                          {copiedId === msg.id ? (
                            <Check className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                        {msg.versions && msg.versions.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleOpenVersionsModal(msg)}
                            className="rounded-lg p-1.5 hover:bg-black/5"
                            title={t('versionsTitle') || 'Versions'}
                            aria-label={t('versionsTitle') || 'Versions'}
                          >
                            <History className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (!requireLoginPrompt('edit your message')) return;
                            setEditingMsgId(msg.id);
                            setInputText(msg.text);
                          }}
                          className="rounded-lg p-1.5 hover:bg-black/5"
                          style={editingMsgId === msg.id ? { color: 'var(--primary)' } : undefined}
                          title="Edit & resend"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                }

                const parsedAssistant = parseClarifyingMessage(msg.text, languageCode);
                const isLatestAssistant = msgIdx === messages.length - 1;

                return (
                  <div key={msg.id} className="w-full space-y-1.5">
                    <div style={{ color: 'var(--text-dark)' }}>
                      {(() => {
                        const { cleanText, suggestions } = parseFollowUpSuggestions(
                          parsedAssistant.cleanText
                        );
                        return (
                          <>
                            <MarkdownMessage content={cleanText} />
                            {suggestions.length > 0 && msg.id === messages[messages.length - 1]?.id && !sending && (
                              <div className="mt-3 flex flex-wrap gap-2">
                                {suggestions.map((sug) => (
                                  <button
                                    key={sug}
                                    type="button"
                                    onClick={() => void handleSend(sug)}
                                    className="rounded-xl border px-3 py-1.5 text-left text-xs font-medium transition hover:border-indigo-400 hover:bg-indigo-50/50"
                                    style={{
                                      borderColor: 'var(--card-border)',
                                      color: 'var(--primary-text)',
                                      background: 'var(--card-bg)',
                                    }}
                                  >
                                    {sug}
                                  </button>
                                ))}
                              </div>
                            )}
                          </>
                        );
                      })()}
                    </div>
                    {parsedAssistant.questions.length > 0 && (
                      <ClarifyingQuestionsCard
                        questions={parsedAssistant.questions}
                        languageCode={languageCode}
                        isActive={isLatestAssistant}
                        disabled={sending}
                        onSubmitAnswers={(reply) => void handleSend(reply)}
                        onSkip={(skipPrompt) => void handleSend(skipPrompt)}
                      />
                    )}
                    <div
                      className="flex items-center gap-1 pt-0.5 text-xs"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      <button
                        type="button"
                        onClick={() => void handleCopy(msg.id, parsedAssistant.copyText)}
                        className="rounded-lg p-1.5 transition hover:bg-black/5"
                        title={t('copy') || 'Copy'}
                      >
                        {copiedId === msg.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void speakText(msg.id, msg.text)}
                        className="rounded-lg p-1.5 transition hover:bg-black/5"
                        title={
                          synthesizingId === msg.id
                            ? 'Preparing voice...'
                            : speakingId === msg.id
                              ? t('stopAudio') || 'Stop speaking'
                              : t('listen') || 'Read aloud'
                        }
                      >
                        {synthesizingId === msg.id ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" style={{ color: 'var(--primary)' }} />
                        ) : speakingId === msg.id ? (
                          <Square className="h-3.5 w-3.5 text-rose-500" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={handleShareChat}
                        className="rounded-lg p-1.5 transition hover:bg-black/5"
                        title={t('share') || 'Share'}
                      >
                        <Share2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleFeedback(msg, 'thumbs_up')}
                        className={`rounded-lg p-1.5 transition hover:bg-black/5 ${
                          feedback === 'thumbs_up' ? 'text-emerald-600' : ''
                        }`}
                        title="Helpful"
                      >
                        <ThumbsUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleFeedback(msg, 'thumbs_down')}
                        className={`rounded-lg p-1.5 transition hover:bg-black/5 ${
                          feedback === 'thumbs_down' ? 'text-rose-600' : ''
                        }`}
                        title="Not helpful"
                      >
                        <ThumbsDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}

              {sending && (
                <div className="flex items-center gap-2 text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  <Sparkles className="h-3.5 w-3.5 animate-pulse" style={{ color: 'var(--primary)' }} />
                  <span>AISA™ is thinking...</span>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          </div>
        )}

        {/* Always-at-Bottom Floating Input Box */}
        <div className="z-20 shrink-0 px-3 pt-2 pb-3 sm:px-6">
          {composerBox}
        </div>

        {/* Below-the-fold SEO Section */}
        {belowFoldSeoContent}
      </div>
      )}

      {/* Share Modal */}
      {shareModalUrl && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setShareModalUrl(null)}
        >
          <div
            className="aisa-card w-full max-w-md rounded-2xl p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('share') || 'Share'} — AISA™
              </h3>
              <button
                type="button"
                onClick={() => setShareModalUrl(null)}
                aria-label={t('close') || 'Close'}
              >
                <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>
            <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
              {t('sharedChatGateMsg') ||
                'Anyone with this link can view this conversation and continue it in AISA™.'}
            </p>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                readOnly
                value={shareModalUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 rounded-xl border px-3 py-2 text-xs"
                style={{
                  background: 'var(--input-bg)',
                  borderColor: 'var(--border-light)',
                  color: 'var(--text-dark)',
                }}
              />
              <button
                type="button"
                onClick={() => void handleCopy('share-url', shareModalUrl)}
                className="rounded-xl px-3 py-2 text-xs font-semibold text-white"
                style={{ background: 'var(--primary)' }}
              >
                {copiedId === 'share-url' ? '✓' : t('copy') || 'Copy'}
              </button>
            </div>
            <div className="mt-5 grid grid-cols-5 gap-2 text-center">
              <a
                href={`https://wa.me/?text=${encodeURIComponent(`Check out this AISA™ chat: ${shareModalUrl}`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1.5 transition hover:opacity-80"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: '#25D3661A', color: '#16A34A' }}>
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M12.04 2a9.93 9.93 0 0 0-8.46 15.16L2 22l4.98-1.54A9.94 9.94 0 1 0 12.04 2Zm5.8 14.12c-.25.7-1.44 1.34-2 1.42-.52.08-1.18.11-1.9-.12-.44-.14-1-.33-1.72-.64-3.03-1.31-5-4.37-5.15-4.57-.15-.2-1.23-1.64-1.23-3.13 0-1.49.78-2.22 1.06-2.52.28-.3.6-.38.8-.38h.58c.19 0 .44-.07.68.52.25.61.85 2.09.92 2.24.08.15.13.33.03.53-.1.2-.15.33-.3.5-.15.18-.31.4-.45.53-.15.15-.3.31-.13.61.18.3.78 1.29 1.68 2.09 1.15 1.03 2.13 1.35 2.43 1.5.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.4-.25.68-.15.28.1 1.76.83 2.06.98.3.15.5.23.58.35.07.13.07.73-.18 1.43Z"/></svg>
                </span>
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>WhatsApp</span>
              </a>
              <a
                href={`https://t.me/share/url?url=${encodeURIComponent(shareModalUrl)}&text=${encodeURIComponent('Check out this AISA™ chat')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1.5 transition hover:opacity-80"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: '#0088CC1A', color: '#0284C7' }}>
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M9.78 18.65l.28-4.23 7.68-6.92c.34-.31-.07-.46-.52-.19L7.74 13.3 3.64 12c-.88-.25-.89-.86.2-1.3l15.97-6.16c.73-.33 1.43.18 1.15 1.3l-2.72 12.81c-.19.91-.74 1.13-1.5.71L12.6 16.3l-1.99 1.93c-.23.23-.42.42-.83.42Z"/></svg>
                </span>
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Telegram</span>
              </a>
              <a
                href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareModalUrl)}&text=${encodeURIComponent('Check out this AISA™ chat')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1.5 transition hover:opacity-80"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full border" style={{ background: 'var(--input-bg)', borderColor: 'var(--border-light)', color: 'var(--text-dark)' }}>
                  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
                </span>
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>X</span>
              </a>
              <a
                href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareModalUrl)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col items-center gap-1.5 transition hover:opacity-80"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full" style={{ background: '#0A66C21A', color: '#0A66C2' }}>
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z"/></svg>
                </span>
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>LinkedIn</span>
              </a>
              <a
                href={`mailto:?subject=${encodeURIComponent('Shared AISA™ Chat')}&body=${encodeURIComponent(shareModalUrl)}`}
                className="flex flex-col items-center gap-1.5 transition hover:opacity-80"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full border" style={{ background: 'var(--input-bg)', borderColor: 'var(--border-light)', color: 'var(--text-dark)' }}>
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-none stroke-current" strokeWidth="2"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                </span>
                <span className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>Email</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Rename Modal */}
      {renameTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setRenameTarget(null)}
        >
          <form
            onSubmit={handleRenameSubmit}
            className="aisa-card w-full max-w-sm rounded-2xl p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('renameChatTitle') || 'Rename Chat'}
              </h3>
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                aria-label={t('close') || 'Close'}
              >
                <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>
            <input
              type="text"
              value={renameText}
              onChange={(e) => setRenameText(e.target.value)}
              placeholder={t('enterChatTitlePlaceholder') || 'Enter chat title'}
              className="mt-3 w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={{
                background: 'var(--input-bg)',
                borderColor: 'var(--border-light)',
                color: 'var(--text-dark)',
              }}
              autoFocus
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="rounded-xl px-3 py-2 text-xs font-semibold"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('cancel') || 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={!renameText.trim() || actionBusy}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-45"
                style={{ background: 'var(--primary)' }}
              >
                {actionBusy ? t('checkingBtn') || 'Saving...' : t('save') || 'Save'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Chat Lock PIN Modal */}
      {pinModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setPinModal(null)}
        >
          <form
            onSubmit={handlePinSubmit}
            className="aisa-card w-full max-w-sm rounded-2xl p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold" style={{ color: 'var(--text-dark)' }}>
                {pinModal.mode === 'setup'
                  ? t('createPinTitle') || 'Create 4-Digit PIN'
                  : t('enterPinTitle') || 'Enter 4-Digit PIN'}
              </h3>
              <button
                type="button"
                onClick={() => setPinModal(null)}
                aria-label={t('close') || 'Close'}
              >
                <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              {pinModal.mode === 'setup'
                ? t('createPinDesc') || 'Create a 4-digit PIN to lock private conversations.'
                : pinModal.intent === 'unlock'
                  ? t('enterPinUnlockPrefix') || 'Enter your 4-digit PIN to unlock'
                  : t('enterPinOpenPrefix') || 'Enter your 4-digit PIN to open'}
            </p>
            <div className="relative mt-3 flex items-center">
              <input
                type={showPin ? 'text' : 'password'}
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                placeholder={t('enterPinPlaceholder') || 'Enter 4-digit PIN'}
                className="w-full rounded-xl border py-2 pr-10 pl-3 text-sm tracking-widest outline-none"
                style={{
                  background: 'var(--input-bg)',
                  borderColor: 'var(--border-light)',
                  color: 'var(--text-dark)',
                }}
                autoFocus
              />
              <button
                type="button"
                onClick={() => setShowPin((v) => !v)}
                className="absolute right-2.5 p-1 transition hover:opacity-80"
                style={{ color: 'var(--text-muted)' }}
                aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
              >
                {showPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {pinModal.mode === 'setup' && (
              <div className="relative mt-2.5 flex items-center">
                <input
                  type={showConfirmPin ? 'text' : 'password'}
                  inputMode="numeric"
                  maxLength={4}
                  value={pinConfirmInput}
                  onChange={(e) => setPinConfirmInput(e.target.value.replace(/\D/g, ''))}
                  placeholder={t('confirmPinPlaceholder') || 'Confirm 4-digit PIN'}
                  className="w-full rounded-xl border py-2 pr-10 pl-3 text-sm tracking-widest outline-none"
                  style={{
                    background: 'var(--input-bg)',
                    borderColor: 'var(--border-light)',
                    color: 'var(--text-dark)',
                  }}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPin((v) => !v)}
                  className="absolute right-2.5 p-1 transition hover:opacity-80"
                  style={{ color: 'var(--text-muted)' }}
                  aria-label={showConfirmPin ? 'Hide confirm PIN' : 'Show confirm PIN'}
                >
                  {showConfirmPin ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            )}
            {pinError && <p className="mt-2 text-xs text-rose-500">{pinError}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPinModal(null)}
                className="rounded-xl px-3 py-2 text-xs font-semibold"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('cancel') || 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={actionBusy}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-45"
                style={{ background: 'var(--primary)' }}
              >
                {actionBusy
                  ? t('checkingBtn') || 'Checking...'
                  : pinModal.mode === 'setup'
                    ? t('saveAndLockBtn') || 'Save & Lock'
                    : pinModal.intent === 'unlock'
                      ? t('unlockBtn') || 'Unlock'
                      : t('openChatBtn') || 'Open Chat'}
              </button>
            </div>
          </form>
        </div>
      )}

      <LoginRequiredModal
        visible={Boolean(loginPromptAction)}
        actionLabel={loginPromptAction || 'continue'}
        onClose={() => setLoginPromptAction(null)}
      />

      {/* Live Camera Capture Modal for "Take Photo" */}
      {cameraModalOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={stopCameraModal}
        >
          <div
            className="aisa-card w-full max-w-md space-y-3 rounded-3xl p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-extrabold" style={{ color: 'var(--text-dark)' }}>
                {t('takePhoto') || 'Take Photo'}
              </h3>
              <button
                type="button"
                onClick={stopCameraModal}
                aria-label={t('close') || 'Close'}
              >
                <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl bg-black">
              <video
                ref={cameraVideoRef}
                autoPlay
                playsInline
                muted
                className="aspect-video w-full object-cover"
              />
            </div>

            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={stopCameraModal}
                className="rounded-xl border px-3.5 py-2 text-xs font-bold"
                style={{
                  background: 'var(--surface-bg)',
                  borderColor: 'var(--card-border)',
                  color: 'var(--text-muted)',
                }}
              >
                {t('cancel') || 'Cancel'}
              </button>
              <button
                type="button"
                onClick={handleCaptureCameraFrame}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white"
                style={{ background: 'var(--primary)' }}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{t('takePhoto') || 'Take Photo'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 3-Dots Chat Action Menu Modal matching Mobile Drawer */}
      {menuSession && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/45 px-4 backdrop-blur-xs"
          onClick={() => setMenuSession(null)}
        >
          <div
            className="aisa-card w-full max-w-xs space-y-1 rounded-3xl p-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-2 flex items-center justify-between px-1">
              <span className="truncate text-xs font-extrabold" style={{ color: 'var(--text-dark)' }}>
                {menuSession.title || 'Chat Options'}
              </span>
              <button type="button" onClick={() => setMenuSession(null)} aria-label="Close">
                <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            {renderChatActionItems(menuSession, () => setMenuSession(null))}
          </div>
        </div>
      )}

      {/* Move to Project Modal */}
      {projectTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setProjectTarget(null)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newProjectName.trim() || actionBusy) return;
              void handleAssignProject(projectTarget, newProjectName);
            }}
            className="aisa-card w-full max-w-sm rounded-2xl p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('moveToProjectTitle') || 'Move to Project'}
              </h3>
              <button
                type="button"
                onClick={() => setProjectTarget(null)}
                aria-label={t('close') || 'Close'}
              >
                <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            {projectGroups.length > 0 && (
              <div className="mt-3 max-h-40 space-y-1.5 overflow-y-auto">
                {projectGroups.map((group) => {
                  const isCurrentProject = projectTarget.projectName?.trim() === group.name;
                  return (
                    <button
                      key={group.name}
                      type="button"
                      disabled={actionBusy}
                      onClick={() => void handleAssignProject(projectTarget, group.name)}
                      className="flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition hover:bg-black/5 disabled:opacity-50"
                      style={{
                        background: isCurrentProject ? 'var(--pill-bg)' : 'var(--surface-bg)',
                        borderColor: isCurrentProject
                          ? 'var(--suggestion-border)'
                          : 'var(--border-light)',
                        color: 'var(--text-dark)',
                      }}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Folder className="h-4 w-4 shrink-0" style={{ color: 'var(--primary)' }} />
                        <span className="truncate">{group.name}</span>
                      </span>
                      {isCurrentProject && (
                        <Check className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary)' }} />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {projectTarget.projectName && (
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void handleAssignProject(projectTarget, '')}
                className="mt-2.5 flex w-full items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-semibold transition hover:bg-black/5 disabled:opacity-50"
                style={{
                  background: 'var(--surface-bg)',
                  borderColor: 'var(--border-light)',
                  color: 'var(--text-muted)',
                }}
              >
                <X className="h-4 w-4 shrink-0" />
                <span>
                  {t('removeFromProject') || 'Remove from project'} ({projectTarget.projectName})
                </span>
              </button>
            )}

            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder={t('newProjectPlaceholder') || 'Or create a new project name'}
              className="mt-3 w-full rounded-xl border px-3 py-2 text-sm outline-none"
              style={{
                background: 'var(--input-bg)',
                borderColor: 'var(--border-light)',
                color: 'var(--text-dark)',
              }}
              autoFocus
            />

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setProjectTarget(null)}
                className="rounded-xl px-3 py-2 text-xs font-semibold"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('cancel') || 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={!newProjectName.trim() || actionBusy}
                className="rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-45"
                style={{ background: 'var(--primary)' }}
              >
                {actionBusy ? t('checkingBtn') || 'Moving...' : t('moveBtn') || 'Move'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Chat Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            className="aisa-card w-full max-w-sm rounded-2xl p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-bold" style={{ color: 'var(--text-dark)' }}>
              {t('deleteChatTitle') || 'Delete Chat'}
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
              {t('deleteChatMsg') || 'Remove this chat from history?'}
              {deleteTarget.title ? ` (${deleteTarget.title})` : ''}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-xl px-3 py-2 text-xs font-semibold"
                style={{ color: 'var(--text-muted)' }}
              >
                {t('cancel') || 'Cancel'}
              </button>
              <button
                type="button"
                disabled={actionBusy}
                onClick={() => void confirmDeleteSession()}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-45"
              >
                {actionBusy ? t('checkingBtn') || 'Deleting...' : t('deleteLabel') || 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Prompt & Output Versions Modal matching Mobile App */}
      {versionsModalState && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setVersionsModalState(null)}
        >
          <div
            className="aisa-card flex max-h-[82vh] w-full max-w-lg flex-col overflow-hidden rounded-3xl shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex items-center justify-between border-b px-5 py-3.5"
              style={{ borderColor: 'var(--border-light)' }}
            >
              <h3 className="text-base font-bold" style={{ color: 'var(--text-dark)' }}>
                {t('versionsTitle') || 'Versions'}
              </h3>
              <button
                type="button"
                onClick={() => setVersionsModalState(null)}
                aria-label="Close versions"
              >
                <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {(
                versionsModalState.versions[versionsModalState.selectedIndex]?.branchMessages ||
                []
              ).map((verMsg) => {
                const isVerUser = verMsg.role === 'user';
                if (isVerUser) {
                  return (
                    <div key={verMsg.id} className="flex justify-end">
                      <div
                        className="max-w-[85%] rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm text-white shadow-xs"
                        style={{ background: 'var(--primary)' }}
                      >
                        <p className="whitespace-pre-wrap break-words leading-relaxed">
                          {verMsg.text}
                        </p>
                      </div>
                    </div>
                  );
                }
                return (
                  <div key={verMsg.id} style={{ color: 'var(--text-dark)' }}>
                    <MarkdownMessage
                      content={parseClarifyingMessage(verMsg.text, languageCode).cleanText}
                    />
                  </div>
                );
              })}
            </div>

            <div
              className="space-y-3 border-t px-5 py-3.5"
              style={{ borderColor: 'var(--border-light)' }}
            >
              <div className="flex items-center justify-center gap-4">
                <button
                  type="button"
                  disabled={versionsModalState.selectedIndex <= 0}
                  onClick={() =>
                    setVersionsModalState((prev) =>
                      prev && prev.selectedIndex > 0
                        ? { ...prev, selectedIndex: prev.selectedIndex - 1 }
                        : prev
                    )
                  }
                  className="rounded-lg p-1.5 transition hover:bg-black/5 disabled:opacity-35"
                  style={{ color: 'var(--text-dark)' }}
                  aria-label="Previous version"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setVersionsModalState((prev) =>
                      prev && prev.versions.length > 1
                        ? {
                            ...prev,
                            selectedIndex: (prev.selectedIndex + 1) % prev.versions.length,
                          }
                        : prev
                    )
                  }
                  className="text-xs font-semibold"
                  style={{ color: 'var(--text-dark)' }}
                  aria-label="Switch version"
                >
                  Version {versionsModalState.selectedIndex + 1}
                  {versionsModalState.versions.length > 1
                    ? ` / ${versionsModalState.versions.length}`
                    : ''}
                </button>

                <button
                  type="button"
                  disabled={
                    versionsModalState.selectedIndex >= versionsModalState.versions.length - 1
                  }
                  onClick={() =>
                    setVersionsModalState((prev) =>
                      prev && prev.selectedIndex < prev.versions.length - 1
                        ? { ...prev, selectedIndex: prev.selectedIndex + 1 }
                        : prev
                    )
                  }
                  className="rounded-lg p-1.5 transition hover:bg-black/5 disabled:opacity-35"
                  style={{ color: 'var(--text-dark)' }}
                  aria-label="Next version"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setVersionsModalState(null)}
                  className="flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition hover:bg-black/5"
                  style={{
                    background: 'var(--surface-bg)',
                    borderColor: 'var(--border-light)',
                    color: 'var(--text-dark)',
                  }}
                >
                  Return to current version
                </button>
                <button
                  type="button"
                  onClick={handleBranchInNewChat}
                  className="flex-1 rounded-xl px-3 py-2 text-xs font-semibold text-white transition hover:opacity-90"
                  style={{ background: 'var(--primary)' }}
                >
                  Branch in new chat
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}

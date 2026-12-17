import { API_BASE_URL } from '@/constants/env';
import { apiClient, getAuthToken, resolveAssetUrl } from './apiClient';
import { getStoredUser } from './webStorage';

export interface ApiAgent {
  _id: string;
  id?: string;
  slug?: string;
  agentName: string;
  description?: string;
  category?: string;
  platform?: string;
  avatar?: string;
  avatarMeta?: {
    url?: string;
  };
  url?: string;
  playStoreUrl?: string;
  appStoreUrl?: string;
  androidUrl?: string;
  iosUrl?: string;
  apkUrl?: string;
  downloadUrl?: string;
  status?: string;
  visibility?: string;
  pricing?: {
    type?: string;
    plans?: unknown[];
  };
  access?: {
    redirectUrl?: string;
  };
}

export interface BuyAgentPayload {
  plan?: string;
}

export interface ApiResponse<T = unknown> {
  success?: boolean;
  message?: string;
  data?: T;
}

export interface ChatSession {
  _id?: string;
  id?: string;
  sessionId?: string;
  title?: string;
  isPinned?: boolean;
  pinnedAt?: string | null;
  isLocked?: boolean;
  isArchived?: boolean;
  projectName?: string;
  shareId?: string;
  isShared?: boolean;
  updatedAt?: string;
  createdAt?: string;
}

export interface ChatMessageAttachmentRecord {
  type?: string;
  url?: string;
  name?: string;
  mimeType?: string;
}

export interface ChatMessageRecord {
  _id?: string;
  id?: string;
  role: 'user' | 'assistant' | 'model';
  content?: string;
  text?: string;
  message?: string;
  attachments?: ChatMessageAttachmentRecord[];
  createdAt?: string;
}

export function normalizeAgent(
  raw: ApiAgent
): ApiAgent & { resolvedAvatar: string | null } {
  const avatarSource = raw.avatar || raw.avatarMeta?.url || null;
  return {
    ...raw,
    id: raw.id || raw._id,
    resolvedAvatar: resolveAssetUrl(avatarSource),
  };
}

export type NormalizedAgent = ReturnType<typeof normalizeAgent>;

function extractAgentList(
  data: ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }
): NormalizedAgent[] {
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.agents)
      ? data.agents
      : Array.isArray(data?.data)
        ? data.data
        : [];
  return list.map(normalizeAgent);
}

let cachedAgents: NormalizedAgent[] | null = null;

export async function getMarketplaceAgents(
  forceRefresh = false
): Promise<NormalizedAgent[]> {
  if (!forceRefresh && cachedAgents && cachedAgents.length > 0) {
    return cachedAgents;
  }
  try {
    const { data } = await apiClient.get<
      ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }
    >('/agents');
    cachedAgents = extractAgentList(data);
    return cachedAgents;
  } catch {
    const { data } = await apiClient.get<
      ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }
    >('/agents/marketplace?limit=200');
    cachedAgents = extractAgentList(data);
    return cachedAgents;
  }
}

export async function getAgentDetails(
  id: string,
  authenticated = false
): Promise<NormalizedAgent> {
  const endpoint = authenticated ? `/agents/${id}/details` : `/agents/${id}`;
  const { data } = await apiClient.get<
    ApiAgent | { agent?: ApiAgent; data?: ApiAgent }
  >(endpoint);
  const raw =
    typeof data === 'object' && data !== null && 'agent' in data && data.agent
      ? data.agent
      : typeof data === 'object' && data !== null && 'data' in data && data.data
        ? data.data
        : (data as ApiAgent);
  return normalizeAgent(raw);
}

export async function buyAgent(
  agentId: string,
  payload?: BuyAgentPayload
): Promise<ApiResponse> {
  const { data } = await apiClient.post<ApiResponse>(
    `/agents/buy/${encodeURIComponent(agentId)}`,
    payload ?? {}
  );
  return data;
}

export async function getMyAgents(): Promise<NormalizedAgent[]> {
  try {
    const { data } = await apiClient.get<
      ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }
    >('/agents/me');
    return extractAgentList(data);
  } catch {
    const { data } = await apiClient.post<
      ApiAgent[] | { agents?: ApiAgent[]; data?: ApiAgent[] }
    >('/agents/get_my_agents', {});
    return extractAgentList(data);
  }
}

export async function getChatSessions(): Promise<ChatSession[]> {
  const { data } = await apiClient.get<
    ChatSession[] | { sessions?: ChatSession[]; chats?: ChatSession[]; data?: ChatSession[] }
  >('/chat');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.sessions)) return data.sessions;
  if (Array.isArray(data?.chats)) return data.chats;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function getChatSessionMessages(sessionId: string): Promise<{
  sessionId: string;
  title?: string;
  pendingStatus?: 'idle' | 'processing' | 'failed';
  pendingMessageId?: string;
  pendingStartedAt?: number;
  messages: ChatMessageRecord[];
}> {
  const { data } = await apiClient.get<{
    _id?: string;
    id?: string;
    sessionId?: string;
    title?: string;
    pendingStatus?: 'idle' | 'processing' | 'failed';
    pendingMessageId?: string;
    pendingStartedAt?: number;
    messages?: ChatMessageRecord[];
    data?: {
      _id?: string;
      id?: string;
      sessionId?: string;
      pendingStatus?: 'idle' | 'processing' | 'failed';
      pendingMessageId?: string;
      pendingStartedAt?: number;
      messages?: ChatMessageRecord[];
      title?: string;
    };
  }>(`/chat/${encodeURIComponent(sessionId)}`);

  const msgs = Array.isArray(data?.messages)
    ? data.messages
    : Array.isArray(data?.data?.messages)
      ? data.data.messages
      : [];

  return {
    sessionId: data?.sessionId || data?.data?.sessionId || sessionId || data?._id || data?.id || '',
    title: data?.title || data?.data?.title,
    pendingStatus: data?.pendingStatus || data?.data?.pendingStatus || 'idle',
    pendingMessageId: data?.pendingMessageId || data?.data?.pendingMessageId || '',
    pendingStartedAt: data?.pendingStartedAt ?? data?.data?.pendingStartedAt ?? 0,
    messages: msgs,
  };
}

export interface ChatApiPayload {
  content: string;
  displayContent?: string;
  message?: string;
  sessionId?: string | null;
  userMessageId?: string;
  assistantMessageId?: string;
  attachmentsMeta?: Array<{ type: 'image' | 'document'; name: string; mimeType?: string }>;
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  agentId?: string;
  language?: string;
  systemInstruction?: string;
  image?: Array<{ mimeType: string; base64Data: string }>;
  document?: Array<{ name?: string; mimeType: string; base64Data: string }>;
}

export interface ChatApiResponse {
  reply?: string;
  response?: string;
  message?: string;
  content?: string;
  answer?: string;
  text?: string;
  sessionId?: string;
  _id?: string;
  id?: string;
  messageId?: string;
  userMessageId?: string;
  persisted?: boolean;
}

export async function sendChatMessage(
  payload: ChatApiPayload
): Promise<{
  reply: string;
  sessionId: string;
  messageId: string;
  userMessageId: string;
}> {
  const sid =
    payload.sessionId ||
    `sess_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const cleanUserText = (payload.displayContent ?? payload.content).trim();
  const userMsgId = payload.userMessageId || `user_${Date.now()}`;
  const requestedAssistantId = payload.assistantMessageId || `ai_${Date.now()}`;
  const storedUser = getStoredUser<{
    personalizations?: { saveHistory?: boolean };
  }>();
  const shouldSaveHistory = storedUser?.personalizations?.saveHistory !== false;

  const explicitLang = payload.language?.trim();
  const shouldInjectLangHint =
    Boolean(explicitLang) &&
    explicitLang!.toLowerCase() !== 'english' &&
    !payload.content.toLowerCase().includes(`reply in ${explicitLang!.toLowerCase()}`);
  const effectivePrompt = shouldInjectLangHint
    ? `${payload.content}\n\n(Please reply in ${explicitLang})`
    : payload.content;

  const { data } = await apiClient.post<ChatApiResponse | string>('/chat', {
    content: effectivePrompt,
    displayContent: cleanUserText,
    message: effectivePrompt,
    history: payload.history ?? [],
    sessionId: sid,
    userMessageId: userMsgId,
    assistantMessageId: requestedAssistantId,
    saveHistory: shouldSaveHistory,
    ...(payload.attachmentsMeta?.length ? { attachmentsMeta: payload.attachmentsMeta } : {}),
    ...(payload.agentId ? { agentId: payload.agentId } : {}),
    ...(payload.language ? { language: payload.language } : {}),
    ...(payload.systemInstruction ? { systemInstruction: payload.systemInstruction } : {}),
    ...(payload.image?.length ? { image: payload.image } : {}),
    ...(payload.document?.length ? { document: payload.document } : {}),
  });

  const reply =
    typeof data === 'string'
      ? data
      : data.reply ||
        data.response ||
        data.answer ||
        data.content ||
        data.message ||
        data.text ||
        'Response received.';

  const assistantMsgId =
    typeof data !== 'string' && data.messageId
      ? data.messageId
      : requestedAssistantId;
  const resolvedUserMsgId =
    typeof data !== 'string' && data.userMessageId ? data.userMessageId : userMsgId;
  const serverPersisted =
    typeof data === 'object' && data !== null && data.persisted === true;
  const sessionTitle = cleanUserText.slice(0, 42) || 'New Chat';

  if (!serverPersisted && shouldSaveHistory) {
    try {
      await apiClient.post(`/chat/${encodeURIComponent(sid)}/message`, {
        title: sessionTitle,
        message: {
          id: resolvedUserMsgId,
          role: 'user',
          content: cleanUserText,
          timestamp: Date.now(),
        },
      });
      await apiClient.post(`/chat/${encodeURIComponent(sid)}/message`, {
        title: sessionTitle,
        message: {
          id: assistantMsgId,
          role: 'assistant',
          content: reply,
          timestamp: Date.now(),
        },
      });
    } catch (saveErr) {
      console.warn('[Chat] Failed to persist chat history:', saveErr);
    }
  }

  return {
    reply,
    sessionId: sid,
    messageId: assistantMsgId,
    userMessageId: resolvedUserMsgId,
  };
}

export async function submitMessageFeedback(payload: {
  sessionId: string;
  messageId: string;
  type: 'thumbs_up' | 'thumbs_down';
  prompt?: string;
  responseText?: string;
  userName?: string;
  userEmail?: string;
  details?: string;
}): Promise<ApiResponse> {
  const { data } = await apiClient.post<ApiResponse>('/feedback', payload);
  return data;
}

export async function shareChatSession(
  sessionId: string,
  messages?: Array<{ role: 'user' | 'assistant'; content: string }>,
  title?: string
): Promise<{ shareId: string; shareUrl: string }> {
  const { data } = await apiClient.post<{
    shareId?: string;
    shareUrl?: string;
  }>(`/chat/${encodeURIComponent(sessionId)}/share`, {
    ...(messages?.length ? { messages } : {}),
    ...(title ? { title } : {}),
  });
  const shareId = data.shareId || sessionId;
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://aisa24.com';
  const shareUrl = `${origin}/shared/${encodeURIComponent(shareId)}`;
  return { shareId, shareUrl };
}

export async function getSharedChatPublic(shareId: string): Promise<{
  sessionId?: string;
  title?: string;
  messages: ChatMessageRecord[];
}> {
  const encodedShareId = encodeURIComponent(shareId);
  const { data } = await apiClient.get<{
    sessionId?: string;
    title?: string;
    messages?: ChatMessageRecord[];
  }>(`/chat/shared/${encodedShareId}?format=json`);
  return {
    sessionId: data?.sessionId,
    title: data?.title || 'Shared AISA™ Chat',
    messages: Array.isArray(data?.messages) ? data.messages : [],
  };
}

export async function continueSharedChatSession(shareId: string): Promise<{
  sessionId: string;
  title?: string;
  messages: ChatMessageRecord[];
}> {
  const encodedShareId = encodeURIComponent(shareId);
  try {
    const { data } = await apiClient.post<{
      sessionId?: string;
      title?: string;
      messages?: ChatMessageRecord[];
    }>(`/chat/shared/${encodedShareId}/continue`, {});

    if (data?.sessionId) {
      return {
        sessionId: data.sessionId,
        title: data.title,
        messages: Array.isArray(data.messages) ? data.messages : [],
      };
    }
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const isRouteMissing =
      msg.includes('404') || msg.toLowerCase().includes('cannot post');
    if (!isRouteMissing) {
      throw err;
    }
  }

  const sharedData = await getSharedChatPublic(shareId);
  const newSessionId = `sess_shared_${Date.now()}_${Math.random()
    .toString(36)
    .slice(2, 8)}`;

  for (let idx = 0; idx < sharedData.messages.length; idx++) {
    const m = sharedData.messages[idx];
    const content = (m.content || m.text || m.message || '').trim();
    if (!content) continue;
    await apiClient.post(`/chat/${encodeURIComponent(newSessionId)}/message`, {
      title: sharedData.title || 'Shared AISA™ Chat',
      message: {
        id: m.id || m._id || `shared_msg_${Date.now()}_${idx}`,
        role:
          String(m.role) === 'assistant' || String(m.role) === 'model'
            ? 'assistant'
            : 'user',
        content,
        timestamp: Date.now(),
      },
    });
  }

  return {
    sessionId: newSessionId,
    title: sharedData.title,
    messages: sharedData.messages,
  };
}

export async function getChatLockPinStatus(): Promise<{ hasPin: boolean }> {
  const { data } = await apiClient.get<{ hasPin?: boolean }>('/chat/lock-pin/status');
  return { hasPin: Boolean(data?.hasPin) };
}

export async function setupChatLockPin(
  pin: string,
  confirmPin: string
): Promise<{ hasPin: boolean }> {
  const { data } = await apiClient.post<{ hasPin?: boolean }>('/chat/lock-pin/setup', {
    pin,
    confirmPin,
  });
  return { hasPin: Boolean(data?.hasPin) };
}

export async function verifyChatLockPin(pin: string): Promise<boolean> {
  const { data } = await apiClient.post<{ verified?: boolean }>('/chat/lock-pin/verify', {
    pin,
  });
  return Boolean(data?.verified);
}

export async function updateChatSessionMeta(
  sessionId: string,
  updates: {
    isPinned?: boolean;
    isLocked?: boolean;
    isArchived?: boolean;
    projectName?: string;
    pin?: string;
  }
): Promise<ChatSession> {
  const { data } = await apiClient.patch<{ session?: ChatSession }>(
    `/chat/${encodeURIComponent(sessionId)}/meta`,
    updates
  );
  return data.session || {};
}

export async function renameChatSession(
  sessionId: string,
  title: string
): Promise<ApiResponse> {
  const { data } = await apiClient.patch<ApiResponse>(
    `/chat/${encodeURIComponent(sessionId)}/title`,
    { title }
  );
  return data;
}

export async function deleteChatSession(sessionId: string): Promise<ApiResponse> {
  const { data } = await apiClient.delete<ApiResponse>(
    `/chat/${encodeURIComponent(sessionId)}`
  );
  return data;
}

export async function deleteChatMessage(
  sessionId: string,
  messageId: string
): Promise<ApiResponse> {
  const { data } = await apiClient.delete<ApiResponse>(
    `/chat/${encodeURIComponent(sessionId)}/message/${encodeURIComponent(messageId)}`
  );
  return data;
}

const webTtsCache = new Map<string, string>();
const MAX_WEB_TTS_CACHE = 30;

export const voiceApi = {
  async transcribeAudioBase64(
    audioBase64: string,
    mimeType = 'audio/webm',
    fileName = `voice_${Date.now()}.webm`,
    language?: string
  ): Promise<string> {
    const { data } = await apiClient.post<{ text?: string }>('/voice/transcribe', {
      audioBase64,
      mimeType,
      fileName,
      ...(language ? { language } : {}),
    });
    return (data.text || '').trim();
  },
  async synthesizeSpeechDataUri(
    text: string,
    languageCode = 'en-IN',
    options?: {
      voiceId?: string;
      rate?: number;
      pitch?: number;
      gender?: 'FEMALE' | 'MALE';
      preview?: boolean;
    }
  ): Promise<string> {
    const trimmed = text.slice(0, 2500).trim();
    const voiceId = (options?.voiceId || '').trim().toLowerCase();
    const rate = options?.rate ?? 1.0;
    const pitch = options?.pitch ?? 1.0;
    const gender = options?.gender ?? 'FEMALE';
    const preview = Boolean(options?.preview);
    const cacheKey = `${trimmed}|${languageCode}|${voiceId}|${rate}|${pitch}|${gender}`;
    const cached = webTtsCache.get(cacheKey);
    if (cached) return cached;

    const base = API_BASE_URL.replace(/\/+$/, '');
    const token = getAuthToken();
    const res = await fetch(`${base}/voice/synthesize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({
        text: trimmed,
        languageCode,
        ...(voiceId ? { voiceId } : {}),
        ...(preview ? { preview: true } : {}),
        gender,
        rate,
        pitch,
      }),
    });

    if (!res.ok) {
      let errMsg = `TTS failed (HTTP ${res.status})`;
      try {
        const errJson = (await res.json()) as { error?: string; message?: string };
        if (errJson?.error || errJson?.message) {
          errMsg = errJson.error || errJson.message || errMsg;
        }
      } catch {
        // Ignore non-JSON response
      }
      throw new Error(errMsg);
    }

    const blob = await res.blob();
    const dataUri = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          resolve(reader.result);
        } else {
          reject(new Error('Failed to decode synthesized speech.'));
        }
      };
      reader.onerror = () => reject(new Error('Failed to read synthesized speech.'));
      reader.readAsDataURL(blob);
    });

    webTtsCache.set(cacheKey, dataUri);
    if (webTtsCache.size > MAX_WEB_TTS_CACHE) {
      const oldest = webTtsCache.keys().next().value;
      if (oldest) webTtsCache.delete(oldest);
    }
    return dataUri;
  },
};


import { API_BASE_URL } from '@/constants/env';
import { apiClient, resolveUserAvatarUrl } from './apiClient';
import { getCurrentDeviceLabel, getOrCreateDeviceFingerprint } from './webStorage';

export interface ActiveDeviceSession {
  fingerprint: string;
  label: string;
  ip?: string;
  firstSeen?: string;
  lastSeen?: string;
  isActive?: boolean;
  isCurrent?: boolean;
}

export interface UserProfileData {
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
  avatar?: string;
  role?: string;
  plan?: string;
  knownDevices?: ActiveDeviceSession[];
  personalizations?: {
    saveHistory?: boolean;
    memoryEnabled?: boolean;
    referenceChatHistory?: boolean;
    voiceId?: string;
    tone?: string;
    language?: string;
    languageCode?: string;
    region?: string;
    countryCode?: string;
    theme?: string;
    [key: string]: unknown;
  };
  profile?: {
    settings?: {
      country?: string;
      [key: string]: unknown;
    };
  };
}

export async function getUserProfile(): Promise<UserProfileData> {
  const { data } = await apiClient.get<
    UserProfileData | { user?: UserProfileData; data?: UserProfileData }
  >('/user/profile');
  const raw =
    typeof data === 'object' && data !== null && 'user' in data && data.user
      ? data.user
      : typeof data === 'object' && data !== null && 'data' in data && data.data
        ? data.data
        : (data as UserProfileData);
  return {
    ...raw,
    avatar: resolveUserAvatarUrl(raw.avatar) ?? undefined,
  };
}

export async function updateUserProfile(payload: {
  name?: string;
  email?: string;
  avatar?: string;
  settings?: Record<string, unknown>;
  [key: string]: unknown;
}): Promise<UserProfileData> {
  const { data } = await apiClient.put<
    UserProfileData | { user?: UserProfileData }
  >('/user/profile', payload);
  return typeof data === 'object' && data !== null && 'user' in data && data.user
    ? data.user
    : (data as UserProfileData);
}

export async function uploadUserAvatar(imageBase64: string): Promise<string> {
  const { data } = await apiClient.post<{ avatar?: string; user?: UserProfileData }>(
    '/user/avatar',
    { imageBase64 }
  );
  const rawAvatar = data.avatar || data.user?.avatar || '';
  return resolveUserAvatarUrl(rawAvatar) || rawAvatar;
}

export async function deleteMyAccount(): Promise<void> {
  await apiClient.delete('/user/me');
}

export interface UserMemoryItem {
  id: string;
  content: string;
  category?: string;
  source?: 'auto' | 'manual';
  createdAt?: string;
  updatedAt?: string;
}

export async function getUserMemories(): Promise<{
  memories: UserMemoryItem[];
  memoryEnabled: boolean;
}> {
  const { data } = await apiClient.get<{
    memories?: UserMemoryItem[];
    memoryEnabled?: boolean;
  }>('/user/memories');
  return {
    memories: Array.isArray(data?.memories) ? data.memories : [],
    memoryEnabled: data?.memoryEnabled !== false,
  };
}

export async function addUserMemory(
  content: string,
  category = 'general'
): Promise<UserMemoryItem[]> {
  const { data } = await apiClient.post<{
    memories?: UserMemoryItem[];
  }>('/user/memories', { content, category });
  return Array.isArray(data?.memories) ? data.memories : [];
}

export async function deleteUserMemory(memoryId: string): Promise<UserMemoryItem[]> {
  const { data } = await apiClient.delete<{
    memories?: UserMemoryItem[];
  }>(`/user/memories/${encodeURIComponent(memoryId)}`);
  return Array.isArray(data?.memories) ? data.memories : [];
}

export async function clearUserMemories(): Promise<UserMemoryItem[]> {
  const { data } = await apiClient.delete<{
    memories?: UserMemoryItem[];
  }>('/user/memories');
  return Array.isArray(data?.memories) ? data.memories : [];
}

function normalizeDeviceSessions(
  devices: ActiveDeviceSession[],
  currentFingerprint: string
): ActiveDeviceSession[] {
  return devices
    .filter((d) => d && d.fingerprint && d.isActive !== false)
    .map((d) => ({
      fingerprint: d.fingerprint,
      label: d.label || 'Unknown Device',
      ip: d.ip || '',
      firstSeen: d.firstSeen,
      lastSeen: d.lastSeen,
      isActive: true,
      isCurrent:
        Boolean(d.isCurrent) ||
        (Boolean(currentFingerprint) && d.fingerprint === currentFingerprint),
    }))
    .sort((a, b) => {
      if (Boolean(a.isCurrent) !== Boolean(b.isCurrent)) {
        return a.isCurrent ? -1 : 1;
      }
      return new Date(b.lastSeen || 0).getTime() - new Date(a.lastSeen || 0).getTime();
    });
}

export async function getActiveSessions(): Promise<ActiveDeviceSession[]> {
  const currentFingerprint = getOrCreateDeviceFingerprint();

  try {
    const { data } = await apiClient.get<{
      sessions?: ActiveDeviceSession[];
      currentFingerprint?: string;
    }>('/auth/sessions');
    const fp = data?.currentFingerprint || currentFingerprint;
    if (Array.isArray(data?.sessions)) {
      return normalizeDeviceSessions(data.sessions, fp);
    }
  } catch {
    // Fallback to /user/profile.knownDevices
  }

  const profile = await getUserProfile();
  const known = Array.isArray(profile.knownDevices) ? profile.knownDevices : [];
  const normalized = normalizeDeviceSessions(known, currentFingerprint);
  if (normalized.length > 0) {
    return normalized;
  }

  return [
    {
      fingerprint: currentFingerprint,
      label: getCurrentDeviceLabel(),
      lastSeen: new Date().toISOString(),
      isActive: true,
      isCurrent: true,
    },
  ];
}

export async function revokeDeviceSession(
  fingerprint: string
): Promise<ActiveDeviceSession[]> {
  const currentFingerprint = getOrCreateDeviceFingerprint();
  const { data } = await apiClient.delete<{
    sessions?: ActiveDeviceSession[];
    currentFingerprint?: string;
  }>(`/auth/sessions/${encodeURIComponent(fingerprint)}`);
  const fp = data?.currentFingerprint || currentFingerprint;
  return Array.isArray(data?.sessions)
    ? normalizeDeviceSessions(data.sessions, fp)
    : [];
}

export async function logoutCurrentDeviceSession(
  explicitToken?: string | null
): Promise<void> {
  try {
    const fingerprint = getOrCreateDeviceFingerprint();
    if (explicitToken) {
      const base = API_BASE_URL.replace(/\/+$/, '');
      await fetch(`${base}/auth/logout`, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${explicitToken}`,
          'X-Device-Fingerprint': fingerprint,
          'X-Device-Label': getCurrentDeviceLabel(),
        },
        body: JSON.stringify({ fingerprint }),
      });
      return;
    }
    await apiClient.post('/auth/logout', { fingerprint });
  } catch {
    // Best-effort cleanup
  }
}

export async function changeMyPassword(payload: {
  currentPassword: string;
  newPassword: string;
}): Promise<string> {
  const { data } = await apiClient.post<{ message?: string }>(
    '/auth/change-password',
    payload
  );
  return data?.message || 'Password updated successfully.';
}

export interface AiProfileData {
  userId?: string;
  fullName?: string;
  email?: string;
  roles: string[];
  customRole: string;
  interests: string[];
  customInterests: string;
  primaryGoals?: string[];
  aboutUser: string;
  onboardingCompleted: boolean;
  onboardingSnoozed?: boolean;
  chatsSinceOnboardingSkip?: number;
  profileUpdatedAt?: string | null;
}

export async function getAiProfile(): Promise<AiProfileData> {
  const { data } = await apiClient.get<AiProfileData>('/user/ai-profile');
  return data;
}

export async function updateAiProfile(
  payload: Partial<AiProfileData>
): Promise<{ success?: boolean; userProfile?: AiProfileData; personalizations?: Record<string, unknown> }> {
  const { data } = await apiClient.put<{
    success?: boolean;
    userProfile?: AiProfileData;
    personalizations?: Record<string, unknown>;
  }>('/user/ai-profile', payload);
  return data;
}

export async function updatePersonalizations(
  settings: Record<string, unknown>
): Promise<unknown> {
  const { data } = await apiClient.put('/user/personalizations', {
    personalizations: settings,
  });
  return data;
}

export async function resetPersonalizations(): Promise<unknown> {
  const { data } = await apiClient.post('/user/personalizations/reset', {});
  return data;
}

export interface BackendNotification {
  _id?: string;
  id?: string;
  title?: string;
  message?: string;
  body?: string;
  category?: string;
  type?: string;
  read?: boolean;
  isRead?: boolean;
  createdAt?: string;
}

export async function getNotifications(): Promise<BackendNotification[]> {
  const { data } = await apiClient.get<
    | BackendNotification[]
    | { notifications?: BackendNotification[]; data?: BackendNotification[] }
  >('/notifications');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.notifications)) return data.notifications;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function markNotificationRead(id: string): Promise<unknown> {
  const { data } = await apiClient.put(
    `/notifications/${encodeURIComponent(id)}/read`,
    {}
  );
  return data;
}

export async function deleteNotification(id: string): Promise<unknown> {
  const { data } = await apiClient.delete(`/notifications/${encodeURIComponent(id)}`);
  return data;
}

export async function deleteAllNotifications(): Promise<unknown> {
  const { data } = await apiClient.delete('/user/notifications');
  return data;
}

export interface ReminderItem {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  dueDate?: string;
  remindAt?: string;
  completed?: boolean;
  isCompleted?: boolean;
}

export async function getReminders(): Promise<ReminderItem[]> {
  const { data } = await apiClient.get<
    ReminderItem[] | { reminders?: ReminderItem[]; data?: ReminderItem[] }
  >('/reminders');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.reminders)) return data.reminders;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function createReminder(payload: {
  title: string;
  description?: string;
  remindAt?: string;
}): Promise<ReminderItem> {
  const { data } = await apiClient.post<
    ReminderItem | { reminder?: ReminderItem; data?: ReminderItem }
  >('/reminders', payload);
  return typeof data === 'object' && data !== null && 'reminder' in data && data.reminder
    ? data.reminder
    : typeof data === 'object' && data !== null && 'data' in data && data.data
      ? data.data
      : (data as ReminderItem);
}

export async function completeReminder(id: string): Promise<unknown> {
  const { data } = await apiClient.patch(
    `/reminders/${encodeURIComponent(id)}/complete`,
    {}
  );
  return data;
}

export async function deleteReminder(id: string): Promise<unknown> {
  const { data } = await apiClient.delete(`/reminders/${encodeURIComponent(id)}`);
  return data;
}

export interface PersonalTaskItem {
  _id?: string;
  id?: string;
  title: string;
  description?: string;
  status?: string;
  priority?: string;
  completed?: boolean;
}

export async function getPersonalTasks(): Promise<PersonalTaskItem[]> {
  const { data } = await apiClient.get<
    PersonalTaskItem[] | { tasks?: PersonalTaskItem[]; data?: PersonalTaskItem[] }
  >('/personal-assistant');
  if (Array.isArray(data)) return data;
  if (Array.isArray(data?.tasks)) return data.tasks;
  if (Array.isArray(data?.data)) return data.data;
  return [];
}

export async function createPersonalTask(payload: {
  title: string;
  description?: string;
  priority?: string;
}): Promise<PersonalTaskItem> {
  const { data } = await apiClient.post<
    PersonalTaskItem | { task?: PersonalTaskItem; data?: PersonalTaskItem }
  >('/personal-assistant', payload);
  return typeof data === 'object' && data !== null && 'task' in data && data.task
    ? data.task
    : typeof data === 'object' && data !== null && 'data' in data && data.data
      ? data.data
      : (data as PersonalTaskItem);
}

export async function updatePersonalTask(
  id: string,
  payload: Partial<PersonalTaskItem>
): Promise<PersonalTaskItem> {
  const { data } = await apiClient.put<PersonalTaskItem>(
    `/personal-assistant/${encodeURIComponent(id)}`,
    payload
  );
  return data;
}

export async function deletePersonalTask(id: string): Promise<unknown> {
  const { data } = await apiClient.delete(
    `/personal-assistant/${encodeURIComponent(id)}`
  );
  return data;
}

export const supportApi = {
  async submitTicket(payload: {
    email: string;
    senderName?: string;
    issueType: string;
    subject?: string;
    message: string;
    userId?: string | null;
  }): Promise<unknown> {
    const { data } = await apiClient.post('/support', payload);
    return data;
  },
  async submitFeedback(payload: {
    rating?: number;
    comment: string;
  }): Promise<unknown> {
    const { data } = await apiClient.post('/feedback', payload);
    return data;
  },
};


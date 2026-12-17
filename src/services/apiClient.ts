import { API_BASE_URL, ASSET_BASE_URL } from '@/constants/env';
import {
  clearStoredAuthToken,
  getCurrentDeviceLabel,
  getOrCreateDeviceFingerprint,
  getStoredAuthToken,
  setStoredAuthToken,
  setStoredUser,
} from './webStorage';

export class ApiError extends Error {
  status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

let authToken: string | null = null;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  authToken = token;
  if (token) {
    setStoredAuthToken(token);
  } else {
    clearStoredAuthToken();
  }
}

export function getAuthToken(): string | null {
  if (!authToken && typeof window !== 'undefined') {
    authToken = getStoredAuthToken();
  }
  return authToken;
}

export function clearAuthToken(): void {
  authToken = null;
  clearStoredAuthToken();
  setStoredUser(null);
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function resolveAssetUrl(path?: string | null): string | null {
  if (!path) return null;
  const trimmed = path.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const normalizedBase = ASSET_BASE_URL.replace(/\/+$/, '');
  const normalizedPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${normalizedBase}${normalizedPath}`;
}

export function resolveUserAvatarUrl(avatar?: string | null): string | null {
  if (!avatar) return null;
  const trimmed = avatar.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  if (lower === '/user.jpeg' || lower === 'user.jpeg' || lower.endsWith('/user.jpeg')) {
    return null;
  }
  return resolveAssetUrl(trimmed);
}

async function parseResponse<T>(
  method: string,
  url: string,
  response: Response
): Promise<{ data: T }> {
  const text = await response.text();
  let parsed: unknown = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = text;
    }
  }

  if (response.status === 401) {
    clearAuthToken();
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
  }

  if (!response.ok) {
    const errObj =
      typeof parsed === 'object' && parsed !== null
        ? (parsed as { error?: unknown; message?: unknown; msg?: unknown })
        : null;
    const errMsg =
      errObj && typeof errObj.error === 'string'
        ? errObj.error
        : errObj && typeof errObj.message === 'string'
          ? errObj.message
          : errObj && typeof errObj.msg === 'string'
            ? errObj.msg
            : `HTTP ${response.status}`;

    console.warn(`[API Error] ${method} ${url} -> ${response.status}: ${errMsg}`);
    throw new ApiError(errMsg, response.status);
  }

  return { data: parsed as T };
}

function buildHeaders(isFormData = false): Record<string, string> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Device-Fingerprint': getOrCreateDeviceFingerprint(),
    'X-Device-Label': getCurrentDeviceLabel(),
  };
  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

function buildUrl(path: string): string {
  const cleanBase = API_BASE_URL.replace(/\/+$/, '');
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return `${cleanBase}${cleanPath}`;
}

export const apiClient = {
  async get<T = unknown>(path: string): Promise<{ data: T }> {
    const url = buildUrl(path);
    const response = await fetch(url, {
      method: 'GET',
      headers: buildHeaders(),
    });
    return parseResponse<T>('GET', url, response);
  },

  async post<T = unknown>(path: string, body?: unknown): Promise<{ data: T }> {
    const url = buildUrl(path);
    const response = await fetch(url, {
      method: 'POST',
      headers: buildHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return parseResponse<T>('POST', url, response);
  },

  async put<T = unknown>(path: string, body?: unknown): Promise<{ data: T }> {
    const url = buildUrl(path);
    const response = await fetch(url, {
      method: 'PUT',
      headers: buildHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return parseResponse<T>('PUT', url, response);
  },

  async patch<T = unknown>(path: string, body?: unknown): Promise<{ data: T }> {
    const url = buildUrl(path);
    const response = await fetch(url, {
      method: 'PATCH',
      headers: buildHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return parseResponse<T>('PATCH', url, response);
  },

  async delete<T = unknown>(path: string, body?: unknown): Promise<{ data: T }> {
    const url = buildUrl(path);
    const response = await fetch(url, {
      method: 'DELETE',
      headers: buildHeaders(),
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    return parseResponse<T>('DELETE', url, response);
  },

  async postFormData<T = unknown>(
    path: string,
    formData: FormData
  ): Promise<{ data: T }> {
    const url = buildUrl(path);
    const response = await fetch(url, {
      method: 'POST',
      headers: buildHeaders(true),
      body: formData,
    });
    return parseResponse<T>('POST', url, response);
  },
};

export async function checkBackendHealth(): Promise<boolean> {
  try {
    const rootUrl = API_BASE_URL.replace(/\/api\/?$/, '');
    const res = await fetch(`${rootUrl}/ping-top`, { method: 'GET' });
    return res.ok;
  } catch {
    return false;
  }
}


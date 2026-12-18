'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { APPLE_WEB_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from '@/constants/env';
import {
  apiClient,
  checkBackendHealth,
  clearAuthToken,
  getAuthToken,
  resolveUserAvatarUrl,
  setAuthToken,
  setUnauthorizedHandler,
} from '@/services/apiClient';
import { logoutCurrentDeviceSession } from '@/services/userWorkspaceApi';
import { trackWebConversion, trackWebEvent } from '@/lib/firebaseTelemetry';
import {
  getStoredAuthToken,
  getStoredUser,
  setStoredUser,
} from '@/services/webStorage';

export interface AuthUser {
  id?: string;
  _id?: string;
  name: string;
  email: string;
  role?: string;
  plan?: string;
  avatar?: string;
  personalizations?: {
    saveHistory?: boolean;
    theme?: string;
    language?: string;
    languageCode?: string;
    region?: string;
    countryCode?: string;
    [key: string]: unknown;
  };
}

interface AuthResponse {
  id?: string;
  _id?: string;
  name?: string;
  email?: string;
  role?: string;
  plan?: string;
  avatar?: string;
  personalizations?: AuthUser['personalizations'];
  token?: string;
  accessToken?: string;
  access_token?: string;
  resetToken?: string;
  user?: AuthUser;
  data?: {
    id?: string;
    _id?: string;
    name?: string;
    email?: string;
    role?: string;
    plan?: string;
    avatar?: string;
    personalizations?: AuthUser['personalizations'];
    token?: string;
    resetToken?: string;
    user?: AuthUser;
  };
  message?: string;
  msg?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (payload: {
    name: string;
    email: string;
    password: string;
    gender?: string;
    role?: string;
  }) => Promise<{ requiresVerification: boolean; message?: string }>;
  verifyEmailOtp: (email: string, code: string) => Promise<void>;
  resendEmailOtp: (email: string) => Promise<string>;
  forgotPassword: (email: string) => Promise<string>;
  resetPasswordWithOtp: (payload: {
    email: string;
    otp: string;
    newPassword: string;
  }) => Promise<string>;
  googleLogin: (
    token: string,
    profileHint?: {
      name?: string;
      email?: string;
      avatar?: string;
      idToken?: string;
    }
  ) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  googleLoading: boolean;
  signInWithApple: () => Promise<void>;
  appleLoading: boolean;
  logout: () => void;
  updateLocalUser: (patch: Partial<AuthUser>) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function extractAuthResult(res: AuthResponse, fallbackEmail?: string) {
  const token =
    res.token ||
    res.accessToken ||
    res.access_token ||
    res.data?.token ||
    null;
  const nestedUser = res.user || res.data?.user;
  const topLevelSource =
    res.name || res.email || res.id || res._id
      ? res
      : res.data &&
          (res.data.name || res.data.email || res.data.id || res.data._id)
        ? res.data
        : null;
  const rawUser = nestedUser || topLevelSource;
  const resolvedName =
    typeof rawUser?.name === 'string' && rawUser.name.trim()
      ? rawUser.name.trim()
      : fallbackEmail?.split('@')[0] || 'User';
  const user: AuthUser | null = rawUser
    ? {
        id: rawUser.id || rawUser._id,
        _id: rawUser._id,
        name: resolvedName,
        email: rawUser.email || fallbackEmail || '',
        role: rawUser.role,
        plan: rawUser.plan,
        avatar: resolveUserAvatarUrl(rawUser.avatar) ?? undefined,
        personalizations: rawUser.personalizations,
      }
    : fallbackEmail
      ? {
          name: fallbackEmail.split('@')[0],
          email: fallbackEmail,
        }
      : null;
  return { token, user };
}

interface GoogleOauth2Window extends Window {
  google?: {
    accounts?: {
      oauth2?: {
        initTokenClient: (config: {
          client_id: string;
          scope: string;
          callback: (resp: {
            access_token?: string;
            error?: string;
            error_description?: string;
          }) => void;
        }) => {
          requestAccessToken: (opts?: { prompt?: string }) => void;
        };
      };
    };
  };
}

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Google Sign-In requires a browser.'));
  }
  const win = window as GoogleOauth2Window;
  if (win.google?.accounts?.oauth2) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Google Sign-In script.')),
        { once: true }
      );
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Google Sign-In script.'));
    document.head.appendChild(script);
  });
}

interface AppleAuthWindow extends Window {
  AppleID?: {
    auth?: {
      init: (config: {
        clientId: string;
        scope: string;
        redirectURI: string;
        state: string;
        usePopup: boolean;
      }) => void;
      signIn: () => Promise<{
        authorization?: {
          id_token?: string;
          code?: string;
          state?: string;
        };
        user?: {
          email?: string;
          name?: {
            firstName?: string;
            lastName?: string;
          };
        };
      }>;
    };
  };
}

const APPLE_JS_SDK_URL =
  'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js';

function loadAppleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Sign in with Apple requires a browser.'));
  }
  const win = window as AppleAuthWindow;
  if (win.AppleID?.auth) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${APPLE_JS_SDK_URL}"]`
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(), { once: true });
      existing.addEventListener(
        'error',
        () => reject(new Error('Failed to load Apple Sign-In script.')),
        { once: true }
      );
      return;
    }
    const script = document.createElement('script');
    script.src = APPLE_JS_SDK_URL;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Apple Sign-In script.'));
    document.head.appendChild(script);
  });
}

export function preloadAppleIdentityScript(): void {
  void loadAppleIdentityScript().catch(() => {});
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isBootstrapping, setIsBootstrapping] = useState(true);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  const wasAuthenticatedRef = useRef(false);

  useEffect(() => {
    wasAuthenticatedRef.current = isAuthenticated;
  }, [isAuthenticated]);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      const shouldRedirect = wasAuthenticatedRef.current;
      setUser(null);
      setIsAuthenticated(false);
      if (shouldRedirect) {
        router.replace('/login');
      }
    });

    (async () => {
      try {
        const storedToken = getStoredAuthToken();
        const storedUser = getStoredUser<AuthUser>();

        if (storedToken) {
          setAuthToken(storedToken);
          if (storedUser) {
            setUser(storedUser);
            setIsAuthenticated(true);
          }
          try {
            const { data } = await apiClient.get<AuthUser | { user?: AuthUser }>(
              '/auth/me'
            );
            const me =
              typeof data === 'object' && data !== null && 'user' in data && data.user
                ? data.user
                : (data as AuthUser);
            if (me && (me.email || me.name || me.id || me._id)) {
              const normalizedMe: AuthUser = {
                ...me,
                id: me.id || me._id,
                name: me.name || me.email?.split('@')[0] || 'User',
                email: me.email || '',
                avatar: resolveUserAvatarUrl(me.avatar) ?? undefined,
              };
              setUser(normalizedMe);
              setStoredUser(normalizedMe);
              setIsAuthenticated(true);
            }
          } catch {
            // Token invalid or expired
          }
        }

        void checkBackendHealth();
      } finally {
        setIsBootstrapping(false);
      }
    })();

    const onFocus = () => {
      if (!wasAuthenticatedRef.current) return;
      apiClient
        .get<AuthUser | { user?: AuthUser }>('/auth/me')
        .then(({ data }) => {
          const me =
            typeof data === 'object' && data !== null && 'user' in data && data.user
              ? data.user
              : (data as AuthUser);
          if (me && (me.email || me.name || me.id || me._id)) {
            const normalizedMe: AuthUser = {
              ...me,
              id: me.id || me._id,
              name: me.name || me.email?.split('@')[0] || 'User',
              email: me.email || '',
            };
            setUser(normalizedMe);
            setStoredUser(normalizedMe);
          }
        })
        .catch(() => {});
    };
    window.addEventListener('focus', onFocus);

    return () => {
      window.removeEventListener('focus', onFocus);
      setUnauthorizedHandler(null);
    };
  }, [router]);

  const login = async (email: string, password: string) => {
    clearAuthToken();
    setUser(null);
    setIsAuthenticated(false);
    const cleanEmail = email.trim().toLowerCase();
    const { data } = await apiClient.post<AuthResponse>('/auth/login', {
      email: cleanEmail,
      password,
    });
    const result = extractAuthResult(data, cleanEmail);
    if (result.token) {
      setAuthToken(result.token);
    }
    const nextUser: AuthUser = result.user || {
      name: cleanEmail.split('@')[0] || 'User',
      email: cleanEmail,
    };
    setUser(nextUser);
    setStoredUser(nextUser);
    setIsAuthenticated(true);
    trackWebEvent('login', { method: 'email' });
  };

  const signup = async (payload: {
    name: string;
    email: string;
    password: string;
    gender?: string;
    role?: string;
  }) => {
    clearAuthToken();
    setUser(null);
    setIsAuthenticated(false);
    const cleanEmail = payload.email.trim().toLowerCase();
    const { data } = await apiClient.post<AuthResponse>('/auth/signup', {
      ...payload,
      email: cleanEmail,
    });
    const result = extractAuthResult(data, cleanEmail);

    if (result.token) {
      setAuthToken(result.token);
      const nextUser: AuthUser = {
        ...(result.user || {}),
        name: payload.name,
        email: cleanEmail,
      };
      setUser(nextUser);
      setStoredUser(nextUser);
      setIsAuthenticated(true);
      trackWebEvent('sign_up', { method: 'email' });
      trackWebConversion({
        eventType: 'signup',
        email: cleanEmail,
        name: payload.name,
      });
      return { requiresVerification: false, message: data?.message };
    }

    return {
      requiresVerification: true,
      message:
        data?.message ||
        data?.msg ||
        `Verification code sent to ${cleanEmail}.`,
    };
  };

  const verifyEmailOtp = async (email: string, code: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const { data } = await apiClient.post<AuthResponse>('/email_varification', {
      email: cleanEmail,
      code: code.trim(),
    });
    const result = extractAuthResult(data, cleanEmail);
    if (result.token) {
      setAuthToken(result.token);
    }
    const nextUser: AuthUser = result.user || {
      name: cleanEmail.split('@')[0] || 'User',
      email: cleanEmail,
    };
    setUser(nextUser);
    setStoredUser(nextUser);
    setIsAuthenticated(true);
    trackWebEvent('login', { method: 'email' });
  };

  const resendEmailOtp = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const { data } = await apiClient.post<{ message?: string; msg?: string }>(
      '/email_varification/resend',
      { email: cleanEmail }
    );
    return data?.message || data?.msg || `Verification code resent to ${cleanEmail}.`;
  };

  const forgotPassword = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    const { data } = await apiClient.post<{ message?: string }>(
      '/auth/forgot-password',
      { email: cleanEmail }
    );
    return (
      data?.message || `Password reset instructions / OTP sent to ${cleanEmail}.`
    );
  };

  const resetPasswordWithOtp = async (payload: {
    email: string;
    otp: string;
    newPassword: string;
  }) => {
    const cleanEmail = payload.email.trim().toLowerCase();
    const res = await apiClient.post<AuthResponse>('/auth/verify-reset-otp', {
      email: cleanEmail,
      otp: payload.otp.trim(),
      newPassword: payload.newPassword,
    });
    const verifyData = res.data;

    const resetToken =
      verifyData?.resetToken ||
      verifyData?.token ||
      verifyData?.data?.resetToken ||
      verifyData?.data?.token;

    if (resetToken) {
      const { data: resetData } = await apiClient.post<{ message?: string }>(
        `/auth/reset-password/${encodeURIComponent(resetToken)}`,
        {
          newPassword: payload.newPassword,
          password: payload.newPassword,
          confirmPassword: payload.newPassword,
        }
      );
      return resetData?.message || 'Password updated successfully.';
    }

    return verifyData?.message || 'Password updated successfully.';
  };

  const googleLogin = async (
    token: string,
    profileHint?: {
      name?: string;
      email?: string;
      avatar?: string;
      idToken?: string;
    }
  ) => {
    clearAuthToken();
    setUser(null);
    setIsAuthenticated(false);
    let data: AuthResponse;
    if (profileHint?.idToken) {
      try {
        const res = await apiClient.post<AuthResponse>('/auth/google', {
          token: profileHint.idToken,
          id_token: profileHint.idToken,
          idToken: profileHint.idToken,
          ...(token && token !== profileHint.idToken ? { access_token: token } : {}),
        });
        data = res.data;
      } catch (idTokenErr) {
        if (token && token !== profileHint.idToken) {
          const fallbackRes = await apiClient.post<AuthResponse>('/auth/google', {
            access_token: token,
          });
          data = fallbackRes.data;
        } else {
          throw idTokenErr;
        }
      }
    } else {
      const res = await apiClient.post<AuthResponse>('/auth/google', {
        access_token: token,
      });
      data = res.data;
    }

    const result = extractAuthResult(data, profileHint?.email);
    if (result.token) {
      setAuthToken(result.token);
    }
    const resolvedUser: AuthUser | null = result.user
      ? {
          ...result.user,
          name: result.user.name || profileHint?.name || 'User',
          email: result.user.email || profileHint?.email || '',
          avatar: result.user.avatar || profileHint?.avatar,
        }
      : profileHint?.name || profileHint?.email
        ? {
            name: profileHint.name || profileHint.email?.split('@')[0] || 'User',
            email: profileHint.email || '',
            avatar: profileHint.avatar,
          }
        : null;

    if (resolvedUser) {
      setUser(resolvedUser);
      setStoredUser(resolvedUser);
    }
    setIsAuthenticated(true);
    trackWebEvent('login', { method: 'google' });
  };

  const signInWithGoogle = async () => {
    setGoogleLoading(true);
    try {
      await loadGoogleIdentityScript();
      const win = window as GoogleOauth2Window;
      const oauth2 = win.google?.accounts?.oauth2;
      if (!oauth2) {
        throw new Error('Google Sign-In is unavailable in this browser.');
      }

      const accessToken = await new Promise<string>((resolve, reject) => {
        const client = oauth2.initTokenClient({
          client_id: GOOGLE_WEB_CLIENT_ID,
          scope: 'openid profile email',
          callback: (resp) => {
            if (resp.error) {
              reject(new Error(resp.error_description || resp.error));
              return;
            }
            if (!resp.access_token) {
              reject(new Error('No Google access token returned.'));
              return;
            }
            resolve(resp.access_token);
          },
        });
        client.requestAccessToken({ prompt: 'select_account' });
      });

      let profileHint: { name?: string; email?: string; avatar?: string } | undefined;
      try {
        const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${accessToken}` },
        });
        if (profileRes.ok) {
          const info = (await profileRes.json()) as {
            name?: string;
            email?: string;
            picture?: string;
          };
          profileHint = {
            name: info.name,
            email: info.email,
            avatar: info.picture,
          };
        }
      } catch {
        // Backend can also resolve user profile from access_token
      }

      await googleLogin(accessToken, profileHint);
    } finally {
      setGoogleLoading(false);
    }
  };

  const signInWithApple = async () => {
    setAppleLoading(true);
    try {
      const win = window as AppleAuthWindow;
      if (!win.AppleID?.auth) {
        await loadAppleIdentityScript();
      }
      const appleAuth = win.AppleID?.auth;
      if (!appleAuth) {
        throw new Error('Sign in with Apple is unavailable in this browser.');
      }

      const state =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `aisa_${Date.now()}`;
      const redirectURI = `${window.location.origin}/login`;

      appleAuth.init({
        clientId: APPLE_WEB_CLIENT_ID,
        scope: 'name email',
        redirectURI,
        state,
        usePopup: true,
      });

      const response = await appleAuth.signIn();
      const identityToken = response?.authorization?.id_token;
      if (!identityToken) {
        throw new Error('Apple Sign-In did not return an identity token.');
      }

      clearAuthToken();
      setUser(null);
      setIsAuthenticated(false);

      const { data } = await apiClient.post<AuthResponse>('/auth/apple', {
        identityToken,
        email: response?.user?.email || undefined,
        fullName: response?.user?.name
          ? {
              givenName: response.user.name.firstName || '',
              familyName: response.user.name.lastName || '',
            }
          : undefined,
      });

      const result = extractAuthResult(data, response?.user?.email);
      if (result.token) {
        setAuthToken(result.token);
      }
      if (result.user) {
        setUser(result.user);
        setStoredUser(result.user);
      }
      setIsAuthenticated(true);
      trackWebEvent('login', { method: 'apple' });
    } catch (err: unknown) {
      const code = String(
        (err as { error?: string; code?: string })?.error ||
          (err as { code?: string })?.code ||
          ''
      );
      if (code === 'popup_closed_by_user' || code === 'user_cancelled_authorize') {
        throw new Error('APPLE_CANCELLED');
      }
      throw err instanceof Error
        ? err
        : new Error('Apple Sign-In failed. Please try again.');
    } finally {
      setAppleLoading(false);
    }
  };

  const logout = useCallback(() => {
    trackWebEvent('logout', {});
    const activeToken = getAuthToken();
    void logoutCurrentDeviceSession(activeToken);
    clearAuthToken();
    setStoredUser(null);
    setUser(null);
    setIsAuthenticated(false);
  }, []);

  const updateLocalUser = useCallback((patch: Partial<AuthUser>) => {
    setUser((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, ...patch };
      setStoredUser(updated);
      return updated;
    });
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isBootstrapping,
        login,
        signup,
        verifyEmailOtp,
        resendEmailOtp,
        forgotPassword,
        resetPasswordWithOtp,
        googleLogin,
        signInWithGoogle,
        googleLoading,
        signInWithApple,
        appleLoading,
        logout,
        updateLocalUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}


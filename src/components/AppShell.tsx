'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Diamond,
  Loader2,
  Lock,
  Menu,
  MessageSquare,
  MessageSquarePlus,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  RefreshCw,
  Settings,
  X,
} from 'lucide-react';
import { BackButton } from '@/components/BackButton';
import { UserAvatar } from '@/components/UserAvatar';
import { PlansPanel, ProfilePanel, SettingsPanel } from '@/components/WorkspacePanels';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/context/ThemeContext';
import { ChatSession, getChatSessions } from '@/services/aiMallApi';

interface AppShellProps {
  children: React.ReactNode;
  sidebarExtra?: React.ReactNode;
  onNewChat?: () => void;
  onMarketplace?: () => void;
  marketplaceActive?: boolean;
  showSidebarByDefault?: boolean;
  onOpenPinned?: () => void;
  onOpenLocked?: () => void;
}

export function AppShell({
  children,
  sidebarExtra,
  onNewChat,
  onMarketplace,
  marketplaceActive,
  showSidebarByDefault = false,
  onOpenPinned,
  onOpenLocked,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated, isBootstrapping } = useAuth();
  const { themeName } = useTheme();
  const { t } = useLanguage();

  const [sidebarOpen, setSidebarOpen] = useState(showSidebarByDefault);

  useEffect(() => {
    const onCloseMobile = () => {
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('aisa:close-mobile-sidebar', onCloseMobile);
    return () => window.removeEventListener('aisa:close-mobile-sidebar', onCloseMobile);
  }, []);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeModal, setActiveModal] = useState<'settings' | 'plan' | 'profile' | null>(null);
  const [subModalOpen, setSubModalOpen] = useState(false);
  const [fallbackSessions, setFallbackSessions] = useState<ChatSession[]>([]);
  const [loadingFallbackSessions, setLoadingFallbackSessions] = useState(false);
  const hasCustomSidebar = Boolean(sidebarExtra);

  useEffect(() => {
    if (!activeModal) {
      setSubModalOpen(false);
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveModal(null);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeModal]);

  useEffect(() => {
    if (!isAuthenticated || hasCustomSidebar) {
      setFallbackSessions((prev) => (prev.length === 0 ? prev : []));
      return;
    }
    let mounted = true;
    setLoadingFallbackSessions(true);
    (async () => {
      try {
        const list = await getChatSessions();
        if (mounted) {
          setFallbackSessions(list.filter((s) => !s.isArchived).slice(0, 20));
        }
      } catch {
        // Ignore
      } finally {
        if (mounted) setLoadingFallbackSessions(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [hasCustomSidebar, isAuthenticated, pathname]);

  const handleNewChatClick = () => {
    setMobileMenuOpen(false);
    if (onNewChat) {
      onNewChat();
    } else {
      router.push('/chat?newChat=' + Date.now());
    }
  };

  const drawerBackground =
    themeName === 'Dark'
      ? 'linear-gradient(180deg, #0F1322 0%, #14192C 55%, #181E35 100%)'
      : 'linear-gradient(180deg, #FFFFFF 0%, #F8FAFC 55%, #F1F5F9 100%)';

  const displayName = user?.name || t('guest') || 'Guest';
  const avatarLetter = displayName.charAt(0).toUpperCase();
  const isMarketplaceActive =
    typeof marketplaceActive === 'boolean'
      ? marketplaceActive
      : pathname.startsWith('/marketplace');
  const isChatActive =
    typeof marketplaceActive === 'boolean'
      ? !marketplaceActive && pathname === '/chat'
      : pathname === '/chat';

  const handleMarketplaceClick = () => {
    setMobileMenuOpen(false);
    setSidebarOpen(false);
    router.push('/marketplace');
  };

  const sidebarContent = (
    <div
      className="flex h-full flex-col justify-between border-r px-3.5 pt-4 pb-3.5"
      style={{
        background: drawerBackground,
        borderColor: 'var(--border-light)',
      }}
    >
      {/* Top Brand */}
      <div className="flex min-h-0 flex-1 flex-col">
        <div className="mb-4 flex items-center justify-between px-1">
          <Link
            href="/"
            className="flex items-center gap-2.5"
            onClick={() => setMobileMenuOpen(false)}
          >
            <img
              src="/images/aisa-logo.png"
              alt="AISA logo"
              className="h-9 w-9 object-contain"
            />
            <div className="flex items-start">
              <span
                className="text-lg font-extrabold tracking-tight"
                style={{ color: 'var(--text-dark)' }}
              >
                AISA
              </span>
              <span
                className="ml-0.5 text-[9px] font-bold"
                style={{ color: 'var(--text-dark)' }}
              >
                TM
              </span>
            </div>
          </Link>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="hidden rounded-lg p-1.5 transition hover:bg-black/5 lg:inline-flex"
              title="Close sidebar"
              aria-label="Close sidebar"
            >
              <PanelLeftClose className="h-4 w-4" style={{ color: 'var(--text-dark)' }} />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              className="rounded-lg p-1.5 transition hover:bg-black/5 lg:hidden"
              aria-label="Close sidebar"
            >
              <X className="h-4 w-4" style={{ color: 'var(--text-dark)' }} />
            </button>
          </div>
        </div>

        {/* Main Navigation Cards: NEW CHAT & MARKETPLACE */}
        <div className="mb-4 space-y-2">
          <button
            type="button"
            onClick={handleNewChatClick}
            className="flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition"
            style={{
              background: isChatActive ? 'var(--pill-bg)' : 'var(--card-bg)',
              borderColor: isChatActive ? 'var(--suggestion-border)' : 'var(--card-border)',
            }}
          >
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-white"
              style={{ background: 'var(--primary)' }}
            >
              <MessageSquarePlus className="h-4 w-4" />
            </span>
            <span
              className="text-xs font-extrabold tracking-wider uppercase"
              style={{
                color: isChatActive ? 'var(--primary-text)' : 'var(--text-muted)',
              }}
            >
              {(t('newChat') || 'New Chat').toUpperCase()}
            </span>
          </button>

          <button
            type="button"
            onClick={handleMarketplaceClick}
            className="flex w-full items-center gap-3 rounded-2xl border px-3 py-2.5 text-left transition"
            style={{
              background: isMarketplaceActive ? 'var(--pill-bg)' : 'var(--card-bg)',
              borderColor: isMarketplaceActive
                ? 'var(--suggestion-border)'
                : 'var(--card-border)',
            }}
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-2xs">
              <img
                src="/images/aimall-logo.png"
                alt="AI Mall"
                className="h-6 w-6 object-contain"
              />
            </span>
            <span
              className="text-xs font-extrabold tracking-wider uppercase"
              style={{
                color: isMarketplaceActive ? 'var(--primary-text)' : 'var(--text-muted)',
              }}
            >
              {(t('marketplace') || 'Marketplace').toUpperCase()}
            </span>
          </button>
        </div>

        {/* Scrollable Chat History Section */}
        <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
          {sidebarExtra ? (
            sidebarExtra
          ) : (
            <div className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between px-1">
                <span
                  className="text-[11px] font-extrabold tracking-wider uppercase"
                  style={{ color: 'var(--text-muted)' }}
                >
                  {t('chatHistory') || 'CHAT HISTORY'}
                </span>
                {isAuthenticated && (
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        const list = await getChatSessions();
                        setFallbackSessions(list.filter((s) => !s.isArchived).slice(0, 20));
                      } catch {
                        // Ignore
                      }
                    }}
                    className="rounded-lg p-1 transition hover:bg-black/5"
                    style={{ color: 'var(--primary-text)' }}
                    title="Refresh chat history"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {isBootstrapping || loadingFallbackSessions ? (
                <div className="flex flex-col items-center justify-center gap-2 py-6">
                  <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--primary)' }} />
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Loading...
                  </span>
                </div>
              ) : !isAuthenticated ? (
                <p className="px-1 py-2 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  {t('signInToViewChats') || 'Sign in to save and view your chats.'}
                </p>
              ) : loadingFallbackSessions ? (
                <div className="flex flex-col items-center justify-center gap-2 py-6">
                  <Loader2 className="h-5 w-5 animate-spin" style={{ color: 'var(--primary)' }} />
                  <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                    Loading...
                  </span>
                </div>
              ) : fallbackSessions.length === 0 ? (
                <p className="px-1 py-3 text-xs" style={{ color: 'var(--text-muted)' }}>
                  {t('noSavedChats') || 'No saved chats yet.'}
                </p>
              ) : (
                <div className="space-y-1.5">
                  {fallbackSessions.map((session, idx) => {
                    const sid = session.sessionId || session._id || session.id || `s-${idx}`;
                    return (
                      <Link
                        key={sid}
                        href={`/chat?sessionId=${encodeURIComponent(sid)}`}
                        onClick={() => setMobileMenuOpen(false)}
                        className="flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-medium transition hover:opacity-90"
                        style={{
                          background: 'var(--card-bg)',
                          borderColor: 'var(--card-border)',
                          color: 'var(--text-dark)',
                        }}
                      >
                        {session.isLocked ? (
                          <Lock className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary-text)' }} />
                        ) : (
                          <MessageSquare className="h-3.5 w-3.5 shrink-0" style={{ color: 'var(--primary-text)' }} />
                        )}
                        <span className="min-w-0 flex-1 truncate">{session.title || t('newChat') || 'New Chat'}</span>
                        {session.isPinned && (
                          <Pin className="h-3 w-3 shrink-0" style={{ color: 'var(--primary-text)' }} />
                        )}
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Horizontal Icon Bar: Settings, Plan, Profile */}
      <div
        className="mt-3 grid grid-cols-3 gap-2 border-t pt-3"
        style={{ borderColor: 'var(--border-light)' }}
      >
        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setActiveModal('settings');
          }}
          className="flex flex-col items-center gap-1"
        >
          <span
            className="flex h-12 w-full items-center justify-center rounded-2xl border transition hover:opacity-90"
            style={{
              background: 'var(--pill-bg)',
              borderColor: 'var(--suggestion-border)',
              color: 'var(--primary-text)',
            }}
          >
            <Settings className="h-5 w-5" />
          </span>
          <span
            className="truncate text-[11px] font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            {t('settingsBtnLabel') || 'Settings'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setActiveModal('plan');
          }}
          className="flex flex-col items-center gap-1"
        >
          <span
            className="flex h-12 w-full items-center justify-center rounded-2xl border transition hover:opacity-90"
            style={{
              background: 'var(--pill-bg)',
              borderColor: 'var(--suggestion-border)',
              color: 'var(--primary-text)',
            }}
          >
            <Diamond className="h-5 w-5" />
          </span>
          <span
            className="truncate text-[11px] font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            {t('planBtnLabel') || 'Plan'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => {
            setMobileMenuOpen(false);
            setActiveModal('profile');
          }}
          className="flex flex-col items-center gap-1"
        >
          <span
            className="flex h-12 w-full items-center justify-center rounded-2xl border transition hover:opacity-90"
            style={{
              background: 'var(--pill-bg)',
              borderColor: 'var(--suggestion-border)',
            }}
          >
            <UserAvatar
              src={user?.avatar}
              name={displayName}
              fallbackText={avatarLetter}
              sizeClassName="h-7 w-7"
              textClassName="text-xs"
            />
          </span>
          <span
            className="truncate text-[11px] font-semibold"
            style={{ color: 'var(--text-muted)' }}
          >
            {t('profileWordLabel') || 'Profile'}
          </span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="aisa-gradient-bg flex h-dvh flex-col overflow-hidden">
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {/* Desktop Sidebar or Collapsed Vertical Icon Rail */}
        {sidebarOpen ? (
          <aside className="hidden h-full w-72 shrink-0 overflow-hidden lg:block">
            <div className="h-full overflow-hidden">{sidebarContent}</div>
          </aside>
        ) : (
          <aside
            className="hidden h-full w-[70px] shrink-0 overflow-hidden border-r shadow-[2px_0_20px_rgba(91,82,236,0.06)] lg:flex lg:flex-col lg:items-center lg:justify-between lg:px-2 lg:py-4"
            style={{
              background: drawerBackground,
              borderColor: 'var(--border-light)',
            }}
            aria-label="Collapsed navigation rail"
          >
            {/* Vertical Action Icons */}
            <div className="flex w-full flex-col items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border shadow-2xs transition hover:scale-105 hover:opacity-90"
                style={{
                  background: 'var(--card-bg)',
                  borderColor: 'var(--card-border)',
                  color: 'var(--text-dark)',
                }}
                title="Open sidebar"
                aria-label="Open sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>

              <div className="h-px w-8" style={{ background: 'var(--border-light)' }} />

              <button
                type="button"
                onClick={handleNewChatClick}
                className="flex h-10 w-10 items-center justify-center rounded-2xl border shadow-2xs transition hover:scale-105"
                style={{
                  background: isChatActive ? 'var(--pill-bg)' : 'var(--card-bg)',
                  borderColor: isChatActive
                    ? 'var(--suggestion-border)'
                    : 'var(--card-border)',
                }}
                title={t('newChat') || 'New Chat'}
                aria-label={t('newChat') || 'New Chat'}
              >
                <span
                  className="flex h-7 w-7 items-center justify-center rounded-xl text-white"
                  style={{ background: 'var(--primary)' }}
                >
                  <MessageSquarePlus className="h-4 w-4" />
                </span>
              </button>

              <button
                type="button"
                onClick={handleMarketplaceClick}
                className="flex h-10 w-10 items-center justify-center rounded-2xl border shadow-2xs transition hover:scale-105"
                style={{
                  background: isMarketplaceActive ? 'var(--pill-bg)' : 'var(--card-bg)',
                  borderColor: isMarketplaceActive
                    ? 'var(--suggestion-border)'
                    : 'var(--card-border)',
                }}
                title={t('marketplace') || 'Marketplace'}
                aria-label={t('marketplace') || 'Marketplace'}
              >
                <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-white p-0.5 shadow-2xs">
                  <img
                    src="/images/aimall-logo.png"
                    alt="AI Mall"
                    className="h-5 w-5 object-contain"
                  />
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(true);
                  onOpenPinned?.();
                }}
                className="flex h-10 w-10 items-center justify-center rounded-2xl border shadow-2xs transition hover:scale-105"
                style={{
                  background: 'var(--card-bg)',
                  borderColor: 'var(--card-border)',
                  color: 'var(--primary-text)',
                }}
                title={t('pinned') || 'Pinned Chats'}
                aria-label={t('pinned') || 'Pinned Chats'}
              >
                <Pin className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(true);
                  onOpenLocked?.();
                }}
                className="flex h-10 w-10 items-center justify-center rounded-2xl border shadow-2xs transition hover:scale-105"
                style={{
                  background: 'var(--card-bg)',
                  borderColor: 'var(--card-border)',
                  color: 'var(--primary-text)',
                }}
                title={t('lockChat') || 'Locked Chats'}
                aria-label={t('lockChat') || 'Locked Chats'}
              >
                <Lock className="h-4 w-4" />
              </button>
            </div>

            {/* Bottom Profile Avatar */}
            <div
              className="flex w-full justify-center border-t pt-3"
              style={{ borderColor: 'var(--border-light)' }}
            >
              <button
                type="button"
                onClick={() => setActiveModal('profile')}
                className="flex h-10 w-10 items-center justify-center rounded-2xl border p-1 shadow-2xs transition hover:scale-105"
                style={{
                  background: 'var(--pill-bg)',
                  borderColor: 'var(--suggestion-border)',
                }}
                title={`${t('profileWordLabel') || 'Profile'} (${displayName})`}
                aria-label={`${t('profileWordLabel') || 'Profile'} (${displayName})`}
              >
                <UserAvatar
                  src={user?.avatar}
                  name={displayName}
                  fallbackText={avatarLetter}
                  sizeClassName="h-7 w-7"
                  textClassName="text-xs"
                />
              </button>
            </div>
          </aside>
        )}

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex lg:hidden">
            <div
              className="fixed inset-0 bg-black/40 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <div className="relative z-10 h-full w-72 max-w-[85vw]">{sidebarContent}</div>
          </div>
        )}

        {/* Main Column */}
        <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
          {/* Compact Mobile-Only Drawer Header */}
          <header
            className="z-30 shrink-0 border-b lg:hidden"
            style={{
              background: 'var(--card-bg)',
              borderColor: 'var(--border-light)',
            }}
          >
            <div className="flex h-14 items-center justify-between gap-3 px-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  className="rounded-xl p-2 transition hover:bg-black/5"
                  aria-label="Open navigation sidebar"
                >
                  <Menu className="h-5 w-5" style={{ color: 'var(--text-dark)' }} />
                </button>

              </div>

              <Link href="/" className="flex items-center gap-2">
                <img
                  src={pathname?.startsWith('/marketplace') ? '/images/aimall-logo.png' : '/images/aisa-mark.png'}
                  alt={pathname?.startsWith('/marketplace') ? 'AI MALL Logo' : 'AISA™ Logo'}
                  className="h-7 w-7 rounded-lg object-contain"
                />
                <span
                  className="translate-y-0.5 whitespace-nowrap text-base font-extrabold leading-none tracking-tight"
                  style={{ color: 'var(--text-dark)' }}
                >
                  {pathname?.startsWith('/marketplace') ? 'AI MALL MARKETPLACE' : 'AISA™'}
                </span>
              </Link>

              <div className="w-16" />
            </div>
          </header>

          <main className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden">{children}</main>
        </div>
      </div>

      {/* Solid Card Modals for Settings, Plan, and Profile */}
      {activeModal && (
        <div
          className={`fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-6 ${
            subModalOpen ? 'invisible pointer-events-none' : ''
          }`}
          onClick={() => setActiveModal(null)}
        >
          <div
            className={`aisa-card flex max-h-[90vh] w-full flex-col overflow-hidden rounded-[28px] shadow-2xl ${
              activeModal === 'plan'
                ? 'max-w-4xl'
                : activeModal === 'settings'
                  ? 'max-w-3xl'
                  : 'max-w-sm'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="flex shrink-0 items-center justify-between border-b px-6 py-4"
              style={{ borderColor: 'var(--border-light)' }}
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="flex h-9 w-9 items-center justify-center rounded-2xl"
                  style={{ background: 'var(--pill-bg)', color: 'var(--primary-text)' }}
                >
                  {activeModal === 'settings' ? (
                    <Settings className="h-4 w-4" />
                  ) : activeModal === 'plan' ? (
                    <Diamond className="h-4 w-4" />
                  ) : (
                    <UserAvatar
                      src={user?.avatar}
                      name={displayName}
                      fallbackText={avatarLetter}
                      sizeClassName="h-6 w-6"
                      textClassName="text-[11px]"
                      bordered={false}
                    />
                  )}
                </span>
                <h2 className="text-base font-extrabold" style={{ color: 'var(--text-dark)' }}>
                  {activeModal === 'settings'
                    ? t('profileSettings') || 'Profile & Settings'
                    : activeModal === 'plan'
                      ? t('plansScreenTitle') || 'AISA™ Plans'
                      : t('profileWordLabel') || 'Profile'}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="rounded-full p-1.5 transition hover:bg-black/5"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" style={{ color: 'var(--text-muted)' }} />
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-6">
              {activeModal === 'settings' && (
                <SettingsPanel
                  onClose={() => setActiveModal(null)}
                  onSubModalChange={setSubModalOpen}
                />
              )}
              {activeModal === 'plan' && (
                <PlansPanel onClose={() => setActiveModal(null)} />
              )}
              {activeModal === 'profile' && (
                <ProfilePanel
                  onClose={() => setActiveModal(null)}
                  onOpenSettings={() => setActiveModal('settings')}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

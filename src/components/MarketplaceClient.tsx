'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  Loader2,
  Play,
  Search,
  X,
} from 'lucide-react';
import { LoginRequiredModal } from '@/components/LoginRequiredModal';
import { ToggleSwitch } from '@/components/ToggleSwitch';
import { TranslationStrings } from '@/constants/i18n';
import { MARKETPLACE_CATEGORIES, MarketplaceCategory } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import {
  getAgentDetails,
  getMarketplaceAgents,
  getMyAgents,
  NormalizedAgent,
} from '@/services/aiMallApi';
import {
  getAgentAppLinks,
  getFlagshipAgentLocalLogo,
  sortAllCategoryAgents,
} from '@/utils/marketplaceAgents';

const API_CATEGORY_MAP: Record<string, Exclude<MarketplaceCategory, 'ALL CATEGORY'>> = {
  business: 'BUSINESS OS',
  'business os': 'BUSINESS OS',
  'data & intelligence': 'DATA & INTELLIGENCE',
  'sales & marketing': 'SALES & MARKETING',
  'hr & finance': 'HR & FINANCE',
  'design & creative': 'DESIGN & CREATIVE',
  medical: 'MEDICAL & HEALTH AI',
  'medical & health ai': 'MEDICAL & HEALTH AI',
  upcoming: 'SOON',
  soon: 'SOON',
};

const CATEGORY_I18N_KEY: Record<MarketplaceCategory, keyof TranslationStrings> = {
  'ALL CATEGORY': 'catAll',
  'BUSINESS OS': 'catBusiness',
  'DATA & INTELLIGENCE': 'catData',
  'SALES & MARKETING': 'catSales',
  'HR & FINANCE': 'catHr',
  'DESIGN & CREATIVE': 'catDesign',
  'MEDICAL & HEALTH AI': 'catMedical',
  SOON: 'catSoon',
};

function mapCategoryLabel(rawCategory?: string): Exclude<MarketplaceCategory, 'ALL CATEGORY'> {
  if (!rawCategory) return 'BUSINESS OS';
  const normalized = rawCategory.trim().toLowerCase();
  return API_CATEGORY_MAP[normalized] || 'BUSINESS OS';
}

function AgentLogo({
  agent,
  size = 'md',
}: {
  agent: NormalizedAgent;
  size?: 'sm' | 'md' | 'lg';
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [agent.resolvedAvatar]);

  const localLogo = getFlagshipAgentLocalLogo(agent.agentName, agent.resolvedAvatar);
  const rawAvatar = (agent.avatar || agent.avatarMeta?.url || '').trim().toLowerCase();
  const isUploadedRemoteAvatar =
    rawAvatar.startsWith('http://') || rawAvatar.startsWith('https://');
  const hasRemoteAvatar =
    !failed &&
    Boolean(agent.resolvedAvatar) &&
    !agent.resolvedAvatar!.toLowerCase().includes('aisalogo.svg');
  // Prefer uploaded remote logos (e.g. Cloudinary updates) over local fallback;
  // use local assets for relative /logo/ paths when available.
  const src = isUploadedRemoteAvatar
    ? hasRemoteAvatar
      ? agent.resolvedAvatar
      : localLogo
    : localLogo || (hasRemoteAvatar ? agent.resolvedAvatar : null);

  const boxDims =
    size === 'lg'
      ? 'h-16 w-16 rounded-full'
      : size === 'sm'
        ? 'h-10 w-10 rounded-full'
        : 'h-13 w-13 rounded-2xl';
  const imgDims =
    size === 'lg' ? 'h-16 w-16' : size === 'sm' ? 'h-9 w-9' : 'h-14 w-14';

  if (src) {
    return (
      <img
        src={src}
        alt={`${agent.agentName} logo`}
        onError={() => setFailed(true)}
        onLoad={(e) => {
          if (e.currentTarget.naturalWidth === 0) setFailed(true);
        }}
        className={`shrink-0 rounded-2xl object-contain ${imgDims}`}
      />
    );
  }

  const initials =
    agent.agentName
      .replace(/[^a-zA-Z0-9 ]/g, '')
      .trim()
      .slice(0, 2)
      .toUpperCase() || 'AI';

  return (
    <div
      className={`flex shrink-0 items-center justify-center font-extrabold text-white shadow-xs ${boxDims} ${size === 'lg' ? 'text-xl' : size === 'sm' ? 'text-xs' : 'text-sm'
        }`}
      style={{ background: 'var(--primary)' }}
    >
      {initials}
    </div>
  );
}

export function MarketplaceClient({
  initialAgents = [],
  onStartAgentChat,
  showHeader = false,
}: {
  initialAgents?: NormalizedAgent[];
  onStartAgentChat?: (prompt: string) => void;
  showHeader?: boolean;
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  const getCategoryDisplay = (cat: MarketplaceCategory) =>
    t(CATEGORY_I18N_KEY[cat]) || cat;

  const [agents, setAgents] = useState<NormalizedAgent[]>(() =>
    sortAllCategoryAgents(initialAgents)
  );
  const [loadingAgents, setLoadingAgents] = useState(initialAgents.length === 0);
  const [ownedIds, setOwnedIds] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') || '');
  const [selectedCategory, setSelectedCategory] = useState<MarketplaceCategory>('ALL CATEGORY');
  const [onlyMyAgents, setOnlyMyAgents] = useState(false);
  const [loginPromptAction, setLoginPromptAction] = useState<string | null>(null);
  const [selectedAgentForInfo, setSelectedAgentForInfo] = useState<NormalizedAgent | null>(null);

  const requireLoginPrompt = (actionLabel: string): boolean => {
    if (isAuthenticated) return true;
    setLoginPromptAction(actionLabel);
    return false;
  };

  useEffect(() => {
    if (isAuthenticated) {
      document.body.style.overflow = '';
      return;
    }
    document.body.style.overflow = 'hidden';
    const triggerScrollPrompt = (e?: Event) => {
      if (e && e.cancelable) e.preventDefault();
      setLoginPromptAction((prev) => prev || 'explore and scroll marketplace agents');
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Space', ' '].includes(e.key)) {
        triggerScrollPrompt(e);
      }
    };
    window.addEventListener('wheel', triggerScrollPrompt, { passive: false });
    window.addEventListener('touchmove', triggerScrollPrompt, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('wheel', triggerScrollPrompt);
      window.removeEventListener('touchmove', triggerScrollPrompt);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isAuthenticated]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const fresh = await getMarketplaceAgents(true);
        if (mounted && fresh.length > 0) {
          setAgents(sortAllCategoryAgents(fresh));
        }
      } catch {
        // Keep SSR initialAgents
      } finally {
        if (mounted) setLoadingAgents(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setOwnedIds(new Set());
      return;
    }
    let mounted = true;
    (async () => {
      try {
        const mine = await getMyAgents();
        if (mounted) {
          setOwnedIds(new Set(mine.map((a) => String(a._id || a.id))));
        }
      } catch {
        // Ignore
      }
    })();
    return () => {
      mounted = false;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    if (!selectedAgentForInfo) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSelectedAgentForInfo(null);
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [selectedAgentForInfo]);

  const filteredAgents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const matched = agents.filter((agent) => {
      const id = String(agent._id || agent.id);
      if (onlyMyAgents && !ownedIds.has(id)) return false;
      const cat = mapCategoryLabel(agent.category);
      if (selectedCategory !== 'ALL CATEGORY' && cat !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      return (
        agent.agentName.toLowerCase().includes(q) ||
        (agent.description || '').toLowerCase().includes(q) ||
        cat.toLowerCase().includes(q)
      );
    });
    return selectedCategory === 'ALL CATEGORY'
      ? sortAllCategoryAgents(matched)
      : matched;
  }, [agents, onlyMyAgents, ownedIds, searchQuery, selectedCategory]);

  const relatedAgents = useMemo(() => {
    if (!selectedAgentForInfo) return [];
    const currentId = String(selectedAgentForInfo._id || selectedAgentForInfo.id);
    const currentCategory = mapCategoryLabel(selectedAgentForInfo.category);
    return agents
      .filter(
        (item) =>
          String(item._id || item.id) !== currentId &&
          mapCategoryLabel(item.category) === currentCategory
      )
      .slice(0, 4);
  }, [agents, selectedAgentForInfo]);

  const handlePreview = async (agent: NormalizedAgent) => {
    if (!requireLoginPrompt('view marketplace agent details')) return;
    setSelectedAgentForInfo(agent);
    try {
      const detail = await getAgentDetails(String(agent.id || agent._id), isAuthenticated);
      setSelectedAgentForInfo(detail);
    } catch {
      // Keep card summary if detail call fails
    }
  };

  const handleDeploy = (agent: NormalizedAgent) => {
    if (!requireLoginPrompt('deploy or use marketplace agents')) return;
    const targetUrl = agent.access?.redirectUrl || agent.url;
    if (targetUrl && targetUrl.startsWith('http')) {
      window.open(targetUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    const prompt = `Act as ${agent.agentName}: ${agent.description || ''}`.trim();
    if (onStartAgentChat) {
      onStartAgentChat(prompt);
      return;
    }
    router.push(`/chat?initialPrompt=${encodeURIComponent(prompt)}`);
  };

  return (
    <div className="space-y-6">
      {showHeader && (
        <header
          className="rounded-3xl p-6 text-white shadow-lg sm:p-8"
          style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)' }}
        >
          <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
            {t('exploreAiAgents') || 'Explore AI Agents'}
          </h1>
          <p className="mt-1 text-[11px] font-bold uppercase tracking-widest text-indigo-100">
            {t('builtForEveryWorkflow') || 'BUILT FOR EVERY WORKFLOW'}
          </p>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-indigo-100">
            {t('marketplaceHeroDesc') ||
              'Find specialized AI tools to streamline tasks, boost productivity, and simplify your daily work.'}
          </p>
        </header>
      )}

      {/* Sticky Search + Category Pills */}
      <div
        className="sticky top-0 z-20 -mx-2 space-y-3 rounded-b-2xl px-2 py-2.5 backdrop-blur-md"
        style={{ background: 'var(--surface-glass, rgba(248, 250, 252, 0.88))' }}
      >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-3 sm:flex-row sm:items-center">
        <div className="group relative flex-1 rounded-2xl p-[1.5px] transition-all duration-300 focus-within:shadow-[0_0_24px_-4px_rgba(124,58,237,0.45)] hover:shadow-[0_0_18px_-6px_rgba(124,58,237,0.3)]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-2xl opacity-40 transition-opacity duration-300 group-hover:opacity-80 group-focus-within:opacity-100"
            style={{
              background: 'linear-gradient(90deg, #7C3AED, #4F46E5, #38BDF8, #7C3AED)',
              backgroundSize: '200% 100%',
            }}
          />
          <div className="relative flex items-center rounded-[14.5px]" style={{ background: 'var(--card-bg)' }}>
            <Search
              className="pointer-events-none absolute left-3.5 h-4 w-4 transition-colors duration-200 group-focus-within:text-violet-500"
              style={{ color: 'var(--text-subtle)' }}
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                if (!requireLoginPrompt('search marketplace agents')) return;
                setSearchQuery(e.target.value);
              }}
              placeholder={
                t('searchAgentsPlaceholder') ||
                'Search AISA™, AI Legal, UWO Connect, AI Education, or any AI agent...'
              }
              className="w-full rounded-[14.5px] bg-transparent py-2.5 pr-4 pl-10 text-sm outline-none"
              style={{
                color: 'var(--text-dark)',
              }}
            />
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1 lg:justify-center">
        {MARKETPLACE_CATEGORIES.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-bold transition"
              style={{
                background: active ? 'var(--primary)' : 'var(--card-bg)',
                color: active ? '#FFFFFF' : 'var(--text-muted)',
                border: '1px solid var(--card-border)',
              }}
            >
              {getCategoryDisplay(cat)}
            </button>
          );
        })}
      </div>
      </div>

      {/* Mobile-App-Matched Centered Agent Cards */}
      {loadingAgents && filteredAgents.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2.5 py-16">
          <Loader2 className="h-8 w-8 animate-spin" style={{ color: 'var(--primary)' }} />
          <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Loading...
          </span>
        </div>
      ) : filteredAgents.length === 0 ? (
        <div
          className="aisa-card rounded-3xl p-10 text-center text-sm"
          style={{ color: 'var(--text-muted)' }}
        >
          {t('noMatchingAgents') || 'No AI agents matched your filter.'}
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredAgents.map((agent) => {
            const id = String(agent._id || agent.id);
            const category = mapCategoryLabel(agent.category);
            const isOwned = ownedIds.has(id);

            return (
              <article
                key={id}
                className="aisa-card relative flex flex-col items-center justify-between rounded-3xl p-5 text-center transition hover:-translate-y-0.5 hover:shadow-md"
              >
                {isOwned && (
                  <span className="absolute top-3.5 right-3.5 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3 w-3" />
                    {t('activeBadge') || 'Active'}
                  </span>
                )}

                <div className="flex w-full flex-col items-center">
                  <div className="mb-3">
                    <AgentLogo agent={agent} size="lg" />
                  </div>

                  <h3
                    className="w-full truncate text-sm font-extrabold"
                    style={{ color: 'var(--text-dark)' }}
                  >
                    {agent.agentName}
                  </h3>

                  <p
                    className="mt-1.5 line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {agent.description || t('agentFallbackDesc') || 'Intelligent AI agent for your workflow.'}
                  </p>

                  <span
                    className="mt-2.5 inline-block rounded-full px-3 py-1 text-[10px] font-bold tracking-wide uppercase"
                    style={{
                      background: 'var(--pill-bg)',
                      color: 'var(--primary-text)',
                    }}
                  >
                    {getCategoryDisplay(category)}
                  </span>
                </div>

                {/* Clean Web Card Action Bar: [Eye] [Play + Use] */}
                <div className="mt-4 flex w-full items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handlePreview(agent)}
                    className="flex h-8.5 w-8.5 shrink-0 items-center justify-center rounded-full transition hover:opacity-85"
                    style={{
                      background: 'var(--pill-bg)',
                      color: 'var(--primary-text)',
                    }}
                    title={`${t('infoBtn') || 'Info'} — ${agent.agentName}`}
                    aria-label={`${t('infoBtn') || 'Info'} — ${agent.agentName}`}
                  >
                    <Eye className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeploy(agent)}
                    className="flex h-8.5 flex-1 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-bold text-white transition hover:opacity-95"
                    style={{ background: 'var(--primary)' }}
                    aria-label={`${t('useBtn') || 'Use'} ${agent.agentName}`}
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>{t('useBtn') || 'Use'}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Mobile-Matched Agent Info Preview Modal */}
      {selectedAgentForInfo &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-3 backdrop-blur-sm sm:p-6"
            onClick={() => setSelectedAgentForInfo(null)}
          >
            <div
              className="aisa-card flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-[28px] shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="min-h-0 flex-1 overflow-y-auto">
                {/* Top Tinted Header */}
                <div
                  className="relative border-b p-5 sm:p-6"
                  style={{
                    background: 'var(--surface-bg)',
                    borderColor: 'var(--border-light)',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setSelectedAgentForInfo(null)}
                    className="absolute top-4 right-4 rounded-full p-1.5 transition hover:bg-black/5"
                    style={{ background: 'var(--card-bg)', color: 'var(--text-muted)' }}
                    aria-label="Close agent details"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  <div className="flex items-start gap-4 pr-8">
                    <AgentLogo agent={selectedAgentForInfo} size="lg" />
                    <div className="min-w-0 flex-1">
                      <h2
                        className="text-lg font-extrabold"
                        style={{ color: 'var(--text-dark)' }}
                      >
                        {selectedAgentForInfo.agentName}
                      </h2>
                      <span
                        className="mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase"
                        style={{
                          background: 'var(--pill-bg)',
                          color: 'var(--primary-text)',
                        }}
                      >
                        {getCategoryDisplay(mapCategoryLabel(selectedAgentForInfo.category))}
                      </span>
                      <p
                        className="mt-2.5 text-xs leading-relaxed"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        {selectedAgentForInfo.description ||
                          t('agentFallbackDesc') ||
                          'Specialized AI agent inside AISA™ AI Mall.'}
                      </p>
                    </div>
                  </div>

                  {/* Mobile App Style Store Badges (Google Play & App Store) + Primary Use */}
                  {(() => {
                    const links = getAgentAppLinks(selectedAgentForInfo);
                    return (
                      <div
                        className="mt-4 space-y-3 border-t pt-4"
                        style={{ borderColor: 'var(--border-light)' }}
                      >
                        {(links.playStore || links.appStore) && (
                          <div className="space-y-2.5">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className="text-[10px] font-extrabold tracking-wider uppercase"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                {t('agentAvailableOn') || 'AVAILABLE ON MOBILE & WEB'}
                              </span>
                              <span
                                className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                                style={{
                                  background: 'var(--pill-bg)',
                                  color: 'var(--primary-text)',
                                }}
                              >
                                {t('agentOfficialApps') || 'Official Apps'}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                              {links.playStore && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!requireLoginPrompt('open or install marketplace agents')) return;
                                    window.open(links.playStore, '_blank', 'noopener,noreferrer');
                                  }}
                                  className="flex items-center justify-between gap-2.5 rounded-2xl bg-black px-3.5 py-2.5 text-left text-white shadow-sm transition hover:bg-neutral-900"
                                >
                                  <span className="flex min-w-0 items-center gap-2.5">
                                    <svg
                                      width="20"
                                      height="20"
                                      viewBox="0 0 24 24"
                                      fill="none"
                                      className="shrink-0"
                                      aria-hidden="true"
                                    >
                                      <path
                                        d="M3.609 1.814L13.792 12 3.61 22.186a2.023 2.023 0 0 1-.61-1.465V3.279c0-.57.228-1.096.609-1.465z"
                                        fill="#00C1FF"
                                      />
                                      <path
                                        d="M17.24 8.552l-3.448 3.448 3.448 3.448 3.905-2.231a1.442 1.442 0 0 0 0-2.434l-3.905-2.231z"
                                        fill="#FFC800"
                                      />
                                      <path
                                        d="M3.609 1.814l10.183 10.186 3.448-3.448L5.59 1.258a1.996 1.996 0 0 0-1.981.556z"
                                        fill="#00F076"
                                      />
                                      <path
                                        d="M13.792 12L3.61 22.186c.557.557 1.425.688 1.98.372l11.65-6.656-3.448-3.902z"
                                        fill="#FF3A44"
                                      />
                                    </svg>
                                    <span className="min-w-0">
                                      <span className="block text-[9px] font-semibold tracking-wider text-neutral-400 uppercase">
                                        {t('agentGetItOn') || 'GET IT ON'}
                                      </span>
                                      <span className="block truncate text-xs font-bold text-white">
                                        Google Play
                                      </span>
                                    </span>
                                  </span>
                                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                                </button>
                              )}

                              {links.appStore && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (!requireLoginPrompt('open or install marketplace agents')) return;
                                    window.open(links.appStore, '_blank', 'noopener,noreferrer');
                                  }}
                                  className="flex items-center justify-between gap-2.5 rounded-2xl bg-black px-3.5 py-2.5 text-left text-white shadow-sm transition hover:bg-neutral-900"
                                >
                                  <span className="flex min-w-0 items-center gap-2.5">
                                    <svg
                                      width="20"
                                      height="20"
                                      viewBox="0 0 24 24"
                                      fill="currentColor"
                                      className="shrink-0 text-white"
                                      aria-hidden="true"
                                    >
                                      <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.08-.52 2.72-1.3" />
                                    </svg>
                                    <span className="min-w-0">
                                      <span className="block text-[9px] font-semibold tracking-wider text-neutral-400 uppercase">
                                        {t('agentDownloadOn') || 'DOWNLOAD ON THE'}
                                      </span>
                                      <span className="block truncate text-xs font-bold text-white">
                                        App Store
                                      </span>
                                    </span>
                                  </span>
                                  <ExternalLink className="h-3.5 w-3.5 shrink-0 text-neutral-400" />
                                </button>
                              )}
                            </div>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            const target = selectedAgentForInfo;
                            setSelectedAgentForInfo(null);
                            handleDeploy(target);
                          }}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-bold text-white transition hover:opacity-95"
                          style={{ background: 'var(--primary)' }}
                        >
                          <Play className="h-3 w-3 fill-current" />
                          <span>
                            {t('useBtn') || 'Use'} {selectedAgentForInfo.agentName}
                          </span>
                        </button>
                      </div>
                    );
                  })()}
                </div>

                {/* Related Agents Section */}
                <div className="space-y-3 p-5">
                  <div
                    className="text-[11px] font-extrabold tracking-wider uppercase"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {t('agentMoreIn') || 'MORE IN'}{' '}
                    {getCategoryDisplay(mapCategoryLabel(selectedAgentForInfo.category))}
                  </div>
                  {relatedAgents.length === 0 ? (
                    <p className="text-xs" style={{ color: 'var(--text-subtle)' }}>
                      {t('agentNoOtherApps') || 'No other apps in this category yet.'}
                    </p>
                  ) : (
                    <div className="grid grid-cols-2 gap-2.5">
                      {relatedAgents.map((rel) => (
                        <button
                          key={String(rel._id || rel.id)}
                          type="button"
                          onClick={() => void handlePreview(rel)}
                          className="flex items-center gap-2.5 rounded-2xl border p-2.5 text-left transition hover:opacity-90"
                          style={{
                            background: 'var(--surface-bg)',
                            borderColor: 'var(--border-light)',
                          }}
                        >
                          <AgentLogo agent={rel} size="sm" />
                          <span
                            className="truncate text-xs font-bold"
                            style={{ color: 'var(--text-dark)' }}
                          >
                            {rel.agentName}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => setSelectedAgentForInfo(null)}
                    className="mt-2 w-full rounded-2xl border py-2.5 text-xs font-extrabold uppercase transition hover:bg-black/5"
                    style={{
                      background: 'var(--surface-bg)',
                      borderColor: 'var(--border-light)',
                      color: 'var(--text-dark)',
                    }}
                  >
                    {t('agentCancelUpper') || 'CANCEL'}
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}

      <LoginRequiredModal
        visible={Boolean(loginPromptAction)}
        actionLabel={loginPromptAction || 'continue'}
        onClose={() => setLoginPromptAction(null)}
      />
    </div>
  );
}

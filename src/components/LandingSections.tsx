import React from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  FileSearch,
  KeyRound,
  History,
  Lock,
  MessageSquareText,
  Mic,
  Monitor,
  Smartphone,
  Sparkles as SparklesIcon,
  ChevronRight,
  Upload,
  User,
  MonitorSmartphone,
  Trash2,
} from 'lucide-react';
import { Reveal } from '@/components/Reveal';

const GOOGLE_PLAY = 'https://play.google.com/store/apps/details?id=com.uwo.aisa';
const APP_STORE = 'https://apps.apple.com/in/app/aisa/id6779135418';

export const LANDING_FAQS = [
  {
    q: 'What is AISA™?',
    a: 'AISA™ is an AI assistant made by Unified Web Options & Services Private Limited (UWO™). You can chat, speak, or attach a file or image, and it answers in the language you use.',
  },
  {
    q: 'Is AISA™ free to use?',
    a: 'Yes. You can start on the free plan at no cost. Paid plans are available for higher usage and priority speed.',
  },
  {
    q: 'Which languages does AISA™ support?',
    a: 'AISA™ works in 19 languages, including English, Hindi, Marathi, Bengali, Tamil, Telugu, Gujarati, Punjabi, Kannada, Malayalam and Sanskrit, plus Arabic, Spanish, French, German, Russian, Chinese, Japanese and Portuguese.',
  },
  {
    q: 'Will my chats stay private?',
    a: 'You decide. You can lock any chat behind a 4-digit PIN, turn chat history off, see every device signed in to your account and sign it out, or delete your account and chats permanently.',
  },
  {
    q: 'Can I use the same account on my phone and laptop?',
    a: 'Yes. AISA™ uses one account across the website, Android and iOS, so your chats and settings follow you.',
  },
];

const FEATURES = [
  {
    icon: MessageSquareText,
    title: 'Answers in your language',
    body: 'Write in English, Hindi, Hinglish or any supported language. AISA™ replies the same way, and asks a quick follow-up when your question is too vague.',
  },
  {
    icon: Mic,
    title: 'Speak instead of typing',
    body: 'Dictate your prompt with the mic, then play any reply aloud when you want to. Nothing plays on its own.',
  },
  {
    icon: FileSearch,
    title: 'Ask about your files',
    body: 'Attach a screenshot, photo, PDF or Word file and ask what it says, what it means, or for a short summary.',
  },
  {
    icon: Lock,
    title: 'Lock private chats',
    body: 'Put any conversation behind a 4-digit PIN. Pin, rename, archive or share chats from the sidebar.',
  },
];

const PRIVACY = [
  { icon: KeyRound, lead: 'Chat Lock with a', accent: '4-digit PIN' },
  { icon: MonitorSmartphone, lead: 'See and sign out on any', accent: 'signed-in device' },
  { icon: History, lead: 'Switch chat history', accent: 'on or off' },
  { icon: Trash2, lead: 'Delete your account and chats', accent: 'for good' },
];
type BandTone = 'plain' | 'tint' | 'brand' | 'soft' | 'blue' | 'violet' | 'mint';
type EdgeTone = BandTone | 'hero' | 'footer';

const BAND_BG: Record<BandTone, string> = {
  blue: 'var(--blue-band)',
  violet: 'var(--violet-band)',
  mint: 'var(--mint-band)',
  tint: 'var(--pill-bg)',
  brand: 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)',
  soft: 'linear-gradient(180deg, transparent 0%, var(--pill-bg) 100%)',
  plain: 'transparent',
};

// Colour exactly on the seam between two sections: the average of both.
const seam = (a: EdgeTone, b: EdgeTone) =>
  `color-mix(in srgb, var(--sec-${a}) 50%, var(--sec-${b}) 50%)`;

function Band({
  tone,
  prev,
  next,
  width = 'max-w-7xl',
  children,
}: {
  tone: BandTone;
  prev: EdgeTone;
  next: EdgeTone;
  width?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      style={{ background: BAND_BG[tone], color: tone === 'brand' ? '#fff' : undefined }}
      className="aisa-snap relative flex min-h-[100vh] min-h-[100svh] items-center"
    >
      {/* Soft colour merge with the section above and below */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 h-40"
        style={{ background: `linear-gradient(180deg, ${seam(prev, tone)} 0%, transparent 100%)` }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-40"
        style={{ background: `linear-gradient(0deg, ${seam(tone, next)} 0%, transparent 100%)` }}
      />
      <div className={`relative z-10 mx-auto w-full ${width} px-4 py-16 sm:px-6 sm:py-20`}>
        {children}
      </div>
    </section>
  );
}

/* ---------- "How it works" illustrations (pure CSS / JSX) ---------- */
function LaptopFrame({ children, tone = 'purple' }: { children?: React.ReactNode; tone?: 'purple' | 'blue' }) {
  const screen =
    tone === 'blue'
      ? 'linear-gradient(135deg, #BFD3FF 0%, #E3ECFF 100%)'
      : 'linear-gradient(135deg, #FFFFFF 0%, #F3EEFF 100%)';
  return (
    <div className="relative mx-auto w-[210px]">
      <div
        className="relative h-[124px] overflow-hidden rounded-xl border-[5px] border-[#2B2F45] shadow-lg"
        style={{ background: screen }}
      >
        {children}
      </div>
      <div className="mx-auto h-2.5 w-[232px] -translate-x-[11px] rounded-b-xl bg-[#C9CEE0]" />
    </div>
  );
}

function IllustrationSignIn() {
  return (
    <div className="relative h-[190px]">
      <div
        className="absolute inset-x-6 bottom-3 top-6 rounded-[60%] blur-sm"
        style={{ background: 'rgba(167, 139, 250, 0.22)' }}
      />
      <div className="relative pt-6">
        <LaptopFrame>
          <div className="flex h-full flex-col items-center justify-center gap-1.5 px-6">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#7C3AED] text-white">
              <User className="h-4 w-4" />
            </span>
            <span className="h-2.5 w-full rounded bg-[#E6E1F7]" />
            <span className="h-2.5 w-full rounded bg-[#E6E1F7]" />
            <span className="flex h-4 w-full items-center justify-center rounded bg-[#8B5CF6] text-[8px] font-bold text-white">
              Sign In
            </span>
          </div>
        </LaptopFrame>
      </div>
      <span className="aisa-bob absolute right-3 top-8 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-xl font-extrabold shadow-lg">
        <span
          className="bg-clip-text text-transparent"
          style={{ backgroundImage: 'linear-gradient(135deg, #4285F4 0%, #EA4335 35%, #FBBC05 65%, #34A853 100%)' }}
        >
          G
        </span>
      </span>
    </div>
  );
}

function IllustrationChat() {
  return (
    <div className="relative h-[190px]">
      <div
        className="absolute inset-x-4 bottom-3 top-6 rounded-[60%] blur-sm"
        style={{ background: 'rgba(129, 140, 248, 0.22)' }}
      />
      <div
        className="absolute left-6 top-12 flex h-[72px] w-[110px] items-center justify-center gap-2 rounded-2xl rounded-bl-md shadow-lg"
        style={{ background: 'linear-gradient(135deg, #8B8CF8 0%, #6D6AF0 100%)' }}
      >
        <span className="h-2.5 w-2.5 rounded-full bg-white" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/90" />
        <span className="h-2.5 w-2.5 rounded-full bg-white/80" />
      </div>
      <div className="absolute left-[88px] top-[108px] w-[118px] space-y-2 rounded-2xl bg-white p-3.5 shadow-lg">
        <span className="block h-2 w-full rounded bg-[#DCE3FA]" />
        <span className="block h-2 w-4/5 rounded bg-[#DCE3FA]" />
        <span className="block h-2 w-3/5 rounded bg-[#DCE3FA]" />
      </div>
      <span className="aisa-bob absolute right-8 top-6 flex h-11 w-11 items-center justify-center rounded-xl bg-white text-[#6D6AF0] shadow-lg">
        <Upload className="h-5 w-5" />
      </span>
      <span
        className="aisa-bob absolute bottom-6 right-5 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#4F6BED] shadow-lg"
        style={{ animationDelay: '0.8s' }}
      >
        <Mic className="h-5 w-5" />
      </span>
    </div>
  );
}

function IllustrationDevices() {
  return (
    <div className="relative h-[190px]">
      <div
        className="absolute inset-x-2 bottom-3 top-8 rounded-[60%] blur-sm"
        style={{ background: 'rgba(45, 212, 191, 0.2)' }}
      />
      <div className="absolute left-2 top-10 origin-top-left scale-[0.82]">
        <LaptopFrame tone="blue">
          <div className="absolute -bottom-6 -left-4 h-20 w-40 rounded-full bg-[#9DB8F5]/70" />
          <div className="absolute -bottom-8 left-14 h-20 w-44 rounded-full bg-[#7F9EF0]/60" />
        </LaptopFrame>
      </div>
      <div className="aisa-bob absolute right-[62px] top-[44px] flex h-[104px] w-[54px] flex-col items-center justify-center gap-1 rounded-2xl border-[4px] border-[#1F2937] bg-white shadow-lg">
        <span className="text-[9px] font-extrabold uppercase tracking-wide text-[#22A25A]">Android</span>
        <span className="h-4 w-4 rounded-full bg-[#34D399]" />
      </div>
      <div
        className="aisa-bob absolute right-2 top-[72px] flex h-[104px] w-[52px] flex-col items-center justify-center gap-1 rounded-2xl border-[4px] border-[#111827] bg-[#F9FAFB] shadow-lg"
        style={{ animationDelay: '0.9s' }}
      >
        <span className="text-[10px] font-extrabold text-[#111827]">iOS</span>
        <span className="h-4 w-4 rounded-full bg-[#111827]" />
      </div>
    </div>
  );
}

const MALL_AGENTS = [
  {
    name: 'AISA™',
    logo: '/images/aisa-mark.png',
    body: 'Your personal assistant',
    x: 24,
    y: 20,
  },
  {
    name: 'AI Legal™',
    logo: '/images/ai-legal-logo.png',
    body: 'Legal research and contracts',
    x: 76,
    y: 20,
  },
  {
    name: 'AIEducation™',
    logo: '/images/ai-education-logo.png',
    body: 'Study help and exam prep',
    x: 24,
    y: 80,
  },
  {
    name: 'UWO Connect™',
    logo: '/images/uwo-connect-logo.png',
    body: 'Business networking',
    x: 76,
    y: 80,
  },
];

const MALL_CATEGORIES = [
  'Business OS',
  'Data & Intelligence',
  'Sales & Marketing',
  'HR & Finance',
  'Design & Creative',
  'Medical & Health AI',
];

const HOW_STEPS = [
  {
    step: 'STEP 01',
    title: 'Sign in',
    body: 'Get started with Google or your email. Your preferences stay synced with your account.',
    accent: '#8B5CF6',
    Illustration: IllustrationSignIn,
  },
  {
    step: 'STEP 02',
    title: 'Ask anything',
    body: 'Type, speak, upload files and get intelligent answers in your preferred language.',
    accent: '#5B7CF0',
    Illustration: IllustrationChat,
  },
  {
    step: 'STEP 03',
    title: 'Continue anywhere',
    body: 'Switch between web, Android and iOS. Pick up right where you left off.',
    accent: '#14B8A6',
    Illustration: IllustrationDevices,
  },
];

function StepConnector() {
  return (
    <div className="hidden items-center lg:flex" aria-hidden="true">
      <span className="w-6 border-t-2 border-dashed" style={{ borderColor: 'var(--primary)', opacity: 0.35 }} />
      <span
        className="flex h-9 w-9 items-center justify-center rounded-full border shadow-sm"
        style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)', color: 'var(--primary)' }}
      >
        <ChevronRight className="h-4 w-4" />
      </span>
      <span className="w-6 border-t-2 border-dashed" style={{ borderColor: 'var(--primary)', opacity: 0.35 }} />
    </div>
  );
}

export function LandingSections() {
  return (
    <div>
      {/* Features */}
      <Band tone="blue" prev="hero" next="violet">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
        <div className="lg:col-span-5">
        <Reveal variant="left" className="lg:-ml-2 xl:-ml-6">
          <h2
            className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl"
            style={{ color: 'var(--text-dark)' }}
          >
            One assistant for everyday questions
          </h2>
          <p className="mt-4 max-w-md text-base leading-relaxed sm:text-lg" style={{ color: 'var(--text-muted)' }}>
            Research, writing, studying, reading a document. Start with a question and take it from
            there.
          </p>
        </Reveal>
        </div>
        <div className="relative mx-auto w-full max-w-[40rem] lg:col-span-7">
          {/* Centre spine */}
          <Reveal
            variant="grow"
            className="absolute bottom-0 left-5 top-0 w-0.5 -translate-x-1/2 rounded-full md:left-1/2"
            style={{
              background:
                'linear-gradient(180deg, transparent 0%, var(--primary) 12%, var(--primary) 88%, transparent 100%)',
              opacity: 0.45,
            }}
          >
            {null}
          </Reveal>
          {FEATURES.map((f, i) => {
            const Icon = f.icon;
            const left = i % 2 === 0;
            return (
              <div
                key={f.title}
                className={`relative mb-6 last:mb-0 md:mb-0 md:grid md:grid-cols-2 ${i > 0 ? 'md:-mt-10' : ''}`}
              >
                {/* Node on the spine */}
                <Reveal
                  variant="zoom"
                  delay={150}
                  className="absolute left-5 top-[28px] z-10 h-4 w-4 -translate-x-1/2 rounded-full border-4 md:left-1/2"
                  style={{ background: 'var(--card-bg)', borderColor: 'var(--primary)' }}
                >
                  {null}
                </Reveal>
                <Reveal
                  variant={left ? 'left' : 'right'}
                  delay={100 + i * 60}
                  className={`relative ml-12 md:ml-0 ${
                    left ? 'md:col-start-1 md:pr-10' : 'md:col-start-2 md:pl-10'
                  }`}
                >
                  {/* Connector between spine and card */}
                  <span
                    aria-hidden="true"
                    className="absolute -left-7 top-9 h-0.5 w-7 md:hidden"
                    style={{ background: 'var(--primary)', opacity: 0.45 }}
                  />
                  <span
                    aria-hidden="true"
                    className={`absolute top-9 hidden h-0.5 w-10 md:block ${
                      left ? 'right-0' : 'left-0'
                    }`}
                    style={{ background: 'var(--primary)', opacity: 0.45 }}
                  />
                  <article
                    className={`rounded-2xl border p-4 transition hover:-translate-y-1 hover:shadow-lg md:min-h-[10.5rem] md:max-w-[18rem] ${
                      left ? 'md:ml-auto' : ''
                    }`}
                    style={{ background: 'var(--card-bg)', borderColor: 'var(--card-border)' }}
                  >
                    <div className="flex items-center gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                        style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
                      >
                        <Icon className="h-[18px] w-[18px]" />
                      </span>
                      <h3
                        className="text-[15px] font-extrabold"
                        style={{ color: 'var(--text-dark)' }}
                      >
                        {f.title}
                      </h3>
                    </div>
                    <p
                      className="mt-2 text-xs leading-relaxed sm:text-[13px]"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {f.body}
                    </p>
                  </article>
                </Reveal>
              </div>
            );
          })}
        </div>
        </div>
      </Band>

      {/* How it works */}
      <Band tone="violet" prev="blue" next="blue">
        <Reveal className="mx-auto max-w-5xl text-center">
          <h2
            className="text-[1.55rem] font-extrabold tracking-tight sm:text-3xl md:whitespace-nowrap md:text-4xl"
            style={{ color: 'var(--text-dark)' }}
          >
            Your AI assistant, in{' '}
            <span
              className="bg-clip-text text-transparent"
              style={{ backgroundImage: 'linear-gradient(90deg, #7C3AED 0%, #A855F7 100%)' }}
            >
              three simple steps.
            </span>
          </h2>
          <p className="mt-4 text-base sm:text-lg" style={{ color: 'var(--text-muted)' }}>
            No complicated setup. Just sign in, start a conversation, and let AI do the rest.
          </p>
        </Reveal>

        <div className="mx-auto mt-12 grid max-w-5xl items-stretch gap-6 lg:grid-cols-[1fr_auto_1fr_auto_1fr] lg:gap-0">
          {HOW_STEPS.map((st, i) => {
            const Illustration = st.Illustration;
            return (
              <React.Fragment key={st.step}>
                <Reveal delay={i * 160} className="h-full">
                  <article
                    className="flex h-full flex-col rounded-3xl p-4 shadow-xl transition hover:-translate-y-1.5 sm:p-5"
                    style={{
                      background: 'var(--card-bg)',
                      boxShadow: '0 24px 48px -24px rgba(79, 70, 229, 0.25)',
                    }}
                  >
                    <span
                      className="text-[11px] font-extrabold uppercase tracking-[0.2em]"
                      style={{ color: st.accent }}
                    >
                      {st.step}
                    </span>
                    <div className="mt-1 h-[150px] overflow-hidden">
                      <div className="origin-top scale-[0.8]">
                        <Illustration />
                      </div>
                    </div>
                    <h3 className="mt-2 text-lg font-extrabold" style={{ color: 'var(--text-dark)' }}>
                      {st.title}
                    </h3>
                    <p
                      className="mt-1.5 text-[13px] leading-relaxed"
                      style={{ color: 'var(--text-muted)' }}
                    >
                      {st.body}
                    </p>
                  </article>
                </Reveal>
                {i < HOW_STEPS.length - 1 && <StepConnector />}
              </React.Fragment>
            );
          })}
        </div>
      </Band>

      {/* Privacy */}
      <Band tone="blue" prev="violet" next="violet">
        <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[1fr_1px_1fr] lg:gap-0">
          <Reveal variant="left" className="lg:max-w-md lg:justify-self-end lg:pr-24">
            <h2
              className="text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl"
              style={{ color: 'var(--text-dark)' }}
            >
              You decide what{' '}
              <span style={{ color: 'var(--primary)' }}>stays</span>
            </h2>
            <p
              className="mt-5 max-w-sm text-base leading-relaxed"
              style={{ color: 'var(--text-muted)' }}
            >
              Controls for your chats and your account sit in Settings, one tap away.
            </p>
          </Reveal>

          <span
            aria-hidden="true"
            className="hidden h-60 w-px self-center lg:block"
            style={{ background: 'var(--primary)', opacity: 0.35 }}
          />

          <div className="flex flex-col gap-6 lg:pl-16">
            {PRIVACY.map((p, i) => {
              const Icon = p.icon;
              return (
                <Reveal key={p.accent} variant="right" delay={i * 120}>
                  <div className="flex items-center gap-5">
                    <span
                      className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full"
                      style={{ background: 'var(--pill-bg)', color: 'var(--primary)' }}
                    >
                      <Icon className="h-7 w-7" strokeWidth={1.7} />
                    </span>
                    <p
                      className="text-lg font-bold leading-snug"
                      style={{ color: 'var(--text-dark)' }}
                    >
                      {p.lead}{' '}
                      <span style={{ color: 'var(--primary)' }}>{p.accent}</span>
                    </p>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </Band>

      {/* AI Mall */}
      <Band tone="violet" prev="blue" next="tint">
        <div className="mx-auto grid max-w-6xl items-center gap-12 lg:grid-cols-2 lg:gap-16">
          <Reveal variant="left">
            <div className="flex items-center gap-3.5 sm:gap-4">
              <img src="/images/aimall-logo.png" alt="AI Mall" className="h-12 w-12 shrink-0 object-contain sm:h-14 sm:w-14" />
              <h2
                className="text-3xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl"
                style={{ color: 'var(--text-dark)' }}
              >
                Meet{' '}
                <span
                  className="bg-clip-text text-transparent"
                  style={{ backgroundImage: 'linear-gradient(90deg, #6D28D9 0%, #8B5CF6 100%)' }}
                >
                  AI Mall
                </span>
              </h2>
            </div>
            <p
              className="mt-5 max-w-md text-base leading-relaxed sm:text-lg"
              style={{ color: 'var(--text-muted)' }}
            >
              A marketplace of specialised AI agents. Browse them, add the ones you need, and open
              them right from inside AISA™.
            </p>
            <p
              className="mt-5 max-w-md text-sm font-semibold leading-relaxed"
              style={{ color: 'var(--text-dark)' }}
            >
              {MALL_CATEGORIES.join('  ·  ')}
            </p>
            <Link
              href="/marketplace"
              className="mt-8 hidden items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:opacity-95 lg:inline-flex"
              style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
            >
              Explore AI Mall
              <ArrowRight className="aisa-nudge h-4 w-4" />
            </Link>
          </Reveal>

          <Reveal variant="right">
            <div className="relative mx-auto aspect-square w-full max-w-[360px] sm:max-w-[420px]">
              {/* Orbit ring and spokes */}
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                className="absolute inset-0 h-full w-full"
                style={{ color: 'var(--primary)' }}
              >
                {MALL_AGENTS.map((a) => (
                  <line
                    key={a.name}
                    x1="50"
                    y1="50"
                    x2={a.x}
                    y2={a.y}
                    stroke="currentColor"
                    strokeOpacity="0.35"
                    strokeWidth="0.35"
                    strokeDasharray="1.4 1.4"
                  />
                ))}
              </svg>
              <svg
                aria-hidden="true"
                viewBox="0 0 100 100"
                className="aisa-spin-slow absolute inset-0 h-full w-full"
                style={{ color: 'var(--primary)' }}
              >
                <circle
                  cx="50"
                  cy="50"
                  r="26"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.3"
                  strokeWidth="0.35"
                  strokeDasharray="0.8 2"
                />
                <circle
                  cx="50"
                  cy="50"
                  r="38"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.2"
                  strokeWidth="0.35"
                  strokeDasharray="0.8 2.4"
                />
              </svg>

              {/* Hub */}
              <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                <span
                  className="absolute inset-0 -m-4 animate-ping rounded-full opacity-20"
                  style={{ background: 'var(--primary)', animationDuration: '3s' }}
                />
                <span className="relative flex h-16 w-16 items-center justify-center sm:h-20 sm:w-20">
                  <img src="/images/aimall-logo.png" alt="AI Mall" className="h-14 w-14 object-contain drop-shadow-md sm:h-16 sm:w-16" />
                </span>
              </div>

              {/* Agents around the hub */}
              {MALL_AGENTS.map((a, i) => (
                <div
                  key={a.name}
                  className="absolute -translate-x-1/2 -translate-y-1/2"
                  style={{ left: `${a.x}%`, top: `${a.y}%` }}
                >
                  <Reveal variant="zoom" delay={200 + i * 150}>
                    <div
                      className={`aisa-bob flex w-[8.5rem] items-center gap-2 sm:w-40 ${
                        a.y < 50 ? 'flex-col' : 'flex-col-reverse'
                      }`}
                      style={{ animationDelay: `${i * 0.7}s` }}
                    >
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center sm:h-12 sm:w-12">
                        <img src={a.logo} alt={a.name} className="h-9 w-9 rounded-xl object-contain drop-shadow-sm sm:h-11 sm:w-11" />
                      </span>
                      <div className="text-center">
                        <p className="text-sm font-extrabold sm:text-base" style={{ color: 'var(--text-dark)' }}>
                          {a.name}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug sm:text-xs" style={{ color: 'var(--text-muted)' }}>
                          {a.body}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                </div>
              ))}
            </div>
          </Reveal>

          <div className="flex justify-center lg:hidden">
            <Link
              href="/marketplace"
              className="inline-flex items-center gap-2 rounded-2xl px-7 py-3.5 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:opacity-95"
              style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
            >
              Explore AI Mall
              <ArrowRight className="aisa-nudge h-4 w-4" />
            </Link>
          </div>
        </div>
      </Band>

      {/* FAQ */}
      <Band tone="tint" prev="violet" next="soft" width="max-w-3xl">
        <Reveal className="text-center">
          <h2
            className="text-3xl font-extrabold tracking-tight sm:text-4xl"
            style={{ color: 'var(--text-dark)' }}
          >
            Common questions
          </h2>
        </Reveal>
        <div className="mt-10 space-y-3">
          {LANDING_FAQS.map((item, i) => (
            <Reveal key={item.q} delay={i * 90}>
            <details
              className="group border-b py-4"
              style={{ borderColor: 'var(--card-border)' }}
            >
              <summary
                className="flex cursor-pointer items-center justify-between gap-4 text-base font-bold [&::-webkit-details-marker]:hidden"
                style={{ color: 'var(--text-dark)' }}
              >
                {item.q}
                <span
                  className="text-2xl font-light transition group-open:rotate-45"
                  style={{ color: 'var(--primary)' }}
                >
                  +
                </span>
              </summary>
              <p
                className="pt-3 text-sm leading-relaxed sm:text-base"
                style={{ color: 'var(--text-muted)' }}
              >
                {item.a}
              </p>
            </details>
            </Reveal>
          ))}
        </div>
      </Band>

      {/* Final CTA */}
      <Band tone="violet" prev="tint" next="footer" width="max-w-4xl">
        <Reveal className="text-center">
        <h2
          className="text-3xl font-extrabold tracking-tight sm:text-4xl"
          style={{ color: 'var(--text-dark)' }}
        >
          Ask your first question
        </h2>
        <p className="mt-3 text-base" style={{ color: 'var(--text-muted)' }}>
          It takes a minute to sign in, and it&apos;s free to start.
        </p>
        <Link
          href="/chat"
          className="mt-7 inline-flex items-center gap-2 rounded-2xl px-8 py-4 text-sm font-bold text-white shadow-lg transition hover:-translate-y-0.5 hover:opacity-95"
          style={{ background: 'linear-gradient(90deg, #4F46E5 0%, #7C3AED 100%)' }}
        >
          Explore AISA™
          <ArrowRight className="aisa-nudge h-4 w-4" />
        </Link>
        </Reveal>
      </Band>
    </div>
  );
}

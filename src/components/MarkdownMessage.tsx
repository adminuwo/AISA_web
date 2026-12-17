'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Check, Copy } from 'lucide-react';

function CodeBlock({
  className,
  children,
}: {
  className?: string;
  children?: React.ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const codeText = String(children ?? '').replace(/\n$/, '');
  const isBlock = Boolean(className?.includes('language-')) || codeText.includes('\n');

  if (!isBlock) {
    return <code>{children}</code>;
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="relative my-2.5 overflow-hidden rounded-xl border border-slate-700/60 bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-700/60 bg-slate-800/80 px-3 py-1.5 text-xs text-slate-300">
        <span className="font-mono uppercase tracking-wider">
          {className?.replace('language-', '') || 'code'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded px-2 py-0.5 text-slate-300 transition hover:bg-slate-700 hover:text-white"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre className="!m-0 overflow-x-auto p-3.5 text-xs leading-relaxed text-slate-100">
        <code className="!bg-transparent !p-0 !text-slate-100">{codeText}</code>
      </pre>
    </div>
  );
}

function sanitizeMarkdownHref(rawHref?: string): string | null {
  const trimmed = String(rawHref || '').trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/') || trimmed.startsWith('#')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (['https:', 'http:', 'mailto:'].includes(parsed.protocol)) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function MarkdownMessage({ content }: { content: string }) {
  return (
    <div className="aisa-markdown text-sm leading-relaxed break-words">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          code({ className, children }) {
            return <CodeBlock className={className}>{children}</CodeBlock>;
          },
          a({ href, children }) {
            const safeHref = sanitizeMarkdownHref(href);
            if (!safeHref) {
              return <span className="font-medium underline">{children}</span>;
            }
            const isInternal = safeHref.startsWith('/') || safeHref.startsWith('#');
            return (
              <a
                href={safeHref}
                target={isInternal ? undefined : '_blank'}
                rel={isInternal ? undefined : 'noopener noreferrer'}
                className="font-medium underline"
              >
                {children}
              </a>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}


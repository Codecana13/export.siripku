'use client';

import { useState } from 'react';
import { Check, Copy, MessageCircle, Send } from 'lucide-react';

interface ShareButtonsProps {
  url: string;
  title: string;
  compact?: boolean;
}

function FacebookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.84c0-2.52 1.49-3.91 3.78-3.91 1.1 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.77-1.63 1.57v1.89h2.77l-.44 2.91h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94Z" />
    </svg>
  );
}

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M18.9 2H22l-6.77 7.74L23.2 22h-6.24l-4.89-6.4L6.47 22H3.36l7.24-8.28L2.8 2h6.4l4.42 5.84L18.9 2Zm-1.1 18h1.73L8.27 3.9H6.41L17.8 20Z" />
    </svg>
  );
}

function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M6.94 8.5H3.56V19.5h3.38V8.5ZM5.25 3.5a1.96 1.96 0 1 0 0 3.92 1.96 1.96 0 0 0 0-3.92ZM20.44 13.02c0-3.17-1.7-4.65-3.96-4.65-1.83 0-2.64 1-3.1 1.71V8.5H10c.04.96 0 11 0 11h3.38v-6.14c0-.33.02-.66.12-.89.26-.66.86-1.35 1.87-1.35 1.32 0 1.85 1.01 1.85 2.48v5.9h3.38v-6.48Z" />
    </svg>
  );
}

export default function ShareButtons({ url, title, compact = false }: ShareButtonsProps) {
  const [copied, setCopied] = useState(false);

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);
  const waText = encodeURIComponent(`${title}\n${url}`);

  const links = [
    {
      name: 'WhatsApp',
      href: `https://wa.me/?text=${waText}`,
      icon: MessageCircle,
      accent: 'hover:border-emerald-400/50 hover:bg-emerald-500/15 hover:text-emerald-300',
    },
    {
      name: 'Facebook',
      href: `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`,
      icon: FacebookIcon,
      accent: 'hover:border-blue-400/50 hover:bg-blue-500/15 hover:text-blue-300',
    },
    {
      name: 'X',
      href: `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`,
      icon: XIcon,
      accent: 'hover:border-slate-300/50 hover:bg-white/10 hover:text-white',
    },
    {
      name: 'Telegram',
      href: `https://t.me/share/url?url=${encodedUrl}&text=${encodedTitle}`,
      icon: Send,
      accent: 'hover:border-sky-400/50 hover:bg-sky-500/15 hover:text-sky-300',
    },
    {
      name: 'LinkedIn',
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`,
      icon: LinkedInIcon,
      accent: 'hover:border-cyan-400/50 hover:bg-cyan-500/15 hover:text-cyan-300',
    },
  ];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for non-HTTPS local preview
      const input = document.createElement('input');
      input.value = url;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className={
        compact
          ? 'flex flex-wrap items-center gap-2'
          : 'rounded-2xl border border-cyan-500/20 bg-slate-900/60 p-6'
      }
    >
      {!compact && (
        <div className="mb-4 flex items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-white">Share this export guide</h3>
            <p className="text-xs text-slate-400">
              Send directly to wholesale buyers, store staff, or hobbyist groups.
            </p>
          </div>
        </div>
      )}
      {compact && <span className="mr-1 text-xs font-medium uppercase tracking-wider text-slate-400">Share:</span>}

      <div className="flex flex-wrap items-center gap-2">
        {links.map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.name}
              href={item.href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Share on ${item.name}`}
              className={`inline-flex items-center gap-1.5 rounded-xl border border-slate-700/70 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition-all ${item.accent}`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{item.name}</span>
            </a>
          );
        })}

        <button
          type="button"
          onClick={handleCopy}
          aria-label="Copy article link"
          className="inline-flex items-center gap-1.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-1.5 text-xs font-medium text-cyan-200 transition-all hover:bg-cyan-500/20"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Copied!' : 'Copy link'}</span>
        </button>
      </div>
    </div>
  );
}

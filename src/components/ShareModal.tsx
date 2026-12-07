import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Mail,
  MessageCircle,
  Send,
  Share2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { GuestCheckIn, PhotoItem, RepoConfig } from '../types/flipix';

interface ShareModalProps {
  isOpen: boolean;
  albumTitle: string;
  repoConfig: RepoConfig;
  currentLeaf: number;
  focusedPhoto: PhotoItem | null;
  viewerName: string;
  guestbook: GuestCheckIn[];
  onClose: () => void;
  onCheckIn: (name: string) => void;
  onRecordShare: (channel: string) => void;
}

export function ShareModal({
  isOpen,
  albumTitle,
  repoConfig,
  currentLeaf,
  focusedPhoto,
  viewerName,
  guestbook,
  onClose,
  onCheckIn,
  onRecordShare,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [guestName, setGuestName] = useState(viewerName);

  useEffect(() => {
    setGuestName(viewerName);
  }, [viewerName]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const buildShareUrl = () => {
    const url = new URL(window.location.href);
    url.search = '';
    if (repoConfig.owner && repoConfig.repo) {
      url.searchParams.set('owner', repoConfig.owner);
      url.searchParams.set('repo', repoConfig.repo);
      url.searchParams.set('branch', repoConfig.branch || 'main');
    }
    if (currentLeaf > 0) {
      url.searchParams.set('leaf', String(currentLeaf));
    }
    if (viewerName.trim()) {
      url.searchParams.set('sharedBy', viewerName.trim());
    }
    return url.toString();
  };

  const shareUrl = buildShareUrl();
  const shareText = focusedPhoto
    ? `View "${focusedPhoto.caption}" in ${albumTitle} on FlipiX (tag yourself & explore the 3D album):`
    : `Explore "${albumTitle}" — our 3D encrypted photo album on FlipiX:`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      onRecordShare('Copy Link');
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored gracefully
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: albumTitle,
          text: shareText,
          url: shareUrl,
        });
        onRecordShare('Native Share');
      } catch {
        // User cancelled share sheet
      }
    } else {
      await handleCopy();
    }
  };

  const handleSignGuestbook = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = guestName.trim();
    if (!cleaned) return;
    onCheckIn(cleaned);
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${shareText} ${shareUrl}`)}`;
  const telegramHref = `https://t.me/share/url?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(
    shareText
  )}`;
  const xHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    shareText
  )}&url=${encodeURIComponent(shareUrl)}`;
  const emailHref = `mailto:?subject=${encodeURIComponent(
    `FlipiX Album: ${albumTitle}`
  )}&body=${encodeURIComponent(`${shareText}\n\n${shareUrl}\n\nNote: Ask the album owner for the passcode to decrypt.`)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-modal-title"
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white dark:bg-[#131117] border border-[#E5DCD0] dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden animate-scale-in my-auto"
      >
        <div className="px-6 py-4 border-b border-[#ECE4D9] dark:border-zinc-800 flex items-center justify-between">
          <div>
            <h3
              id="share-modal-title"
              className="font-serif text-lg font-semibold text-[#1F1A18] dark:text-white"
            >
              Share & Collaborative Tracking
            </h3>
            <p className="text-xs text-[#736458] dark:text-zinc-400">
              Passcode is never placed in the URL — share it privately with guests
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#66594E] dark:text-zinc-400 hover:bg-[#F3ECE2] dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[78vh] overflow-y-auto">
          {/* Shareable Deep Link */}
          <div className="space-y-2.5">
            <label
              htmlFor="share-link-field"
              className="block text-xs font-semibold text-[#3B3029] dark:text-zinc-200"
            >
              Album Spread Deep Link
            </label>
            <div className="flex gap-2">
              <input
                id="share-link-field"
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 min-h-[44px] bg-[#FAF7F2] dark:bg-[#0B0A0E] border border-[#DDD3C6] dark:border-zinc-800 rounded-xl px-3 text-xs font-mono text-[#4B3F37] dark:text-zinc-300 outline-none"
              />
              <button
                type="button"
                onClick={handleCopy}
                className="min-h-[44px] px-4 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
              >
                {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* Social Share Actions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={handleNativeShare}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5DCD0] dark:border-zinc-800 hover:border-amber-600/50 text-xs font-medium text-[#2A221E] dark:text-zinc-200 transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
              <span>Share</span>
            </button>

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onRecordShare('WhatsApp')}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5DCD0] dark:border-zinc-800 hover:border-emerald-600/50 text-xs font-medium text-[#2A221E] dark:text-zinc-200 transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>WhatsApp</span>
            </a>

            <a
              href={telegramHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onRecordShare('Telegram')}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5DCD0] dark:border-zinc-800 hover:border-sky-600/50 text-xs font-medium text-[#2A221E] dark:text-zinc-200 transition-colors"
            >
              <Send className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Telegram</span>
            </a>

            <a
              href={emailHref}
              onClick={() => onRecordShare('Email')}
              className="min-h-[44px] flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5DCD0] dark:border-zinc-800 hover:border-rose-500/50 text-xs font-medium text-[#2A221E] dark:text-zinc-200 transition-colors"
            >
              <Mail className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
              <span>Email</span>
            </a>
          </div>

          <div className="text-right">
            <a
              href={xHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onRecordShare('X / Twitter')}
              className="text-xs text-[#75665A] dark:text-zinc-400 hover:text-amber-700 dark:hover:text-amber-300 underline underline-offset-2"
            >
              Post link to X
            </a>
          </div>

          {/* Collaborative Guestbook / Identity Check-In */}
          <div className="pt-4 border-t border-[#ECE4D9] dark:border-zinc-800 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#3B3029] dark:text-zinc-200 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                Collaborative Album Check-in
              </span>
              <span className="text-xs font-mono text-[#7D6E61] dark:text-zinc-500 tabular-nums">
                {guestbook.length} checked in
              </span>
            </div>

            <form onSubmit={handleSignGuestbook} className="flex gap-2">
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="Identify yourself in this album..."
                aria-label="Your name for collaborative check-in"
                className="flex-1 min-h-[44px] bg-[#FAF7F2] dark:bg-[#0B0A0E] border border-[#DDD3C6] dark:border-zinc-800 rounded-xl px-3.5 text-sm text-[#1F1A18] dark:text-white focus:border-amber-600 outline-none"
              />
              <button
                type="submit"
                className="min-h-[44px] px-4 rounded-xl bg-[#2A221E] hover:bg-[#1F1A18] dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-semibold text-white inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer"
              >
                <UserCheck className="w-4 h-4" />
                <span>Check In</span>
              </button>
            </form>

            {guestbook.length > 0 && (
              <ul className="divide-y divide-[#EFE8DE] dark:divide-zinc-800/80 max-h-40 overflow-y-auto">
                {guestbook.map((guest) => (
                  <li
                    key={guest.id}
                    className="py-2 flex items-center justify-between text-xs gap-2"
                  >
                    <span className="font-medium text-[#2A221E] dark:text-zinc-200 truncate">
                      {guest.name}
                    </span>
                    <span className="font-mono text-[11px] text-[#7D6E61] dark:text-zinc-400 shrink-0 tabular-nums">
                      {guest.pagesViewed} viewed · {guest.tagsAdded} tags
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  GitBranch,
  KeyRound,
  Moon,
  Shield,
  Sparkles,
  Sun,
} from 'lucide-react';
import type { RepoConfig } from '../types/flipix';
import { BotanicalCorner, BotanicalSprigDivider } from './BotanicalDecor';

interface LockScreenProps {
  repoConfig: RepoConfig;
  isDark: boolean;
  onToggleTheme: () => void;
  onSaveRepoConfig: (config: RepoConfig) => void;
  onUnlock: (passcode: string) => Promise<void>;
  onOpenAdmin: () => void;
  onOpenSampleAlbum: () => void;
  unlockError: string;
  isUnlocking: boolean;
  shakeKey: number;
}

export function LockScreen({
  repoConfig,
  isDark,
  onToggleTheme,
  onSaveRepoConfig,
  onUnlock,
  onOpenAdmin,
  onOpenSampleAlbum,
  unlockError,
  isUnlocking,
  shakeKey,
}: LockScreenProps) {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [showRepoDrawer, setShowRepoDrawer] = useState(false);

  const [ownerInput, setOwnerInput] = useState(repoConfig.owner);
  const [repoInput, setRepoInput] = useState(repoConfig.repo);
  const [branchInput, setBranchInput] = useState(repoConfig.branch || 'main');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || isUnlocking) return;
    await onUnlock(passcode.trim());
  };

  const handleApplyRepo = () => {
    onSaveRepoConfig({
      owner: ownerInput.trim(),
      repo: repoInput.trim(),
      branch: branchInput.trim() || 'main',
    });
  };

  const repoLabel =
    repoConfig.owner && repoConfig.repo
      ? `${repoConfig.owner}/${repoConfig.repo}`
      : 'Configure GitHub repository';

  return (
    <section
      aria-label="FlipiX Vault Passcode Gatekeeper"
      className="relative z-10 min-h-screen flex items-center justify-center p-4 sm:p-6"
    >
      <div
        key={shakeKey}
        className={`relative w-full max-w-md bg-white/90 dark:bg-[#131117]/92 backdrop-blur-xl border border-[#E6DDD1] dark:border-zinc-800/90 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-stone-900/10 dark:shadow-black/75 overflow-hidden animate-scale-in ${
          shakeKey > 0 ? 'animate-shake' : ''
        }`}
      >
        {/* Subtle pressed botanical corner filigree */}
        <BotanicalCorner className="pointer-events-none absolute -top-2 -left-2 w-20 h-20 text-amber-700/20 dark:text-amber-400/15" />
        <BotanicalCorner
          flipX
          flipY
          className="pointer-events-none absolute -bottom-2 -right-2 w-20 h-20 text-rose-700/20 dark:text-rose-400/15"
        />

        {/* Top Utility Row */}
        <div className="relative flex items-center justify-between gap-2 mb-6">
          <div className="min-w-0 flex items-center gap-1.5 text-xs font-mono text-[#6B5D52] dark:text-zinc-400 truncate">
            <GitBranch className="w-3.5 h-3.5 shrink-0 text-amber-700 dark:text-amber-400" />
            <span className="truncate">{repoLabel}</span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border border-[#E6DDD1] dark:border-zinc-800 bg-[#FAF6F0] dark:bg-zinc-900 text-[#4B3F37] dark:text-zinc-300 hover:border-amber-600/50 dark:hover:border-amber-500/40 transition-colors cursor-pointer"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={onOpenAdmin}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-700/25 dark:border-amber-500/25 bg-amber-50/80 dark:bg-amber-500/10 hover:bg-amber-100/80 dark:hover:bg-amber-500/20 text-xs font-semibold text-amber-900 dark:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Admin</span>
            </button>
          </div>
        </div>

        {/* Brand Identity */}
        <div className="relative flex flex-col items-center text-center mb-6">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-500/15 to-rose-500/15 border border-amber-600/30 dark:border-amber-400/30 flex items-center justify-center mb-4">
            <BookOpen className="w-6 h-6 text-amber-700 dark:text-amber-400" />
          </div>

          <h1 className="font-serif text-3xl font-semibold tracking-tight text-[#1F1A18] dark:text-white text-balance">
            FlipiX
          </h1>
          <p className="text-xs font-mono text-[#7C6D60] dark:text-zinc-400 mt-1">
            3D Encrypted Vault · GitHub Storage
          </p>

          <BotanicalSprigDivider className="w-36 h-5 text-amber-700/60 dark:text-amber-400/50 my-2.5" />

          <p className="text-sm text-[#574B42] dark:text-zinc-400 leading-relaxed max-w-xs">
            Enter the album passcode to decrypt your 3D botanical photo book directly from GitHub.
          </p>
        </div>

        {/* Visitor Passcode Form */}
        <form onSubmit={handleSubmit} className="relative space-y-4">
          <div>
            <label htmlFor="passcode-input" className="sr-only">
              Album Passcode
            </label>
            <div className="relative">
              <input
                id="passcode-input"
                type={showPasscode ? 'text' : 'password'}
                autoComplete="off"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter album passcode..."
                className="w-full min-h-[48px] bg-[#FAF7F2] dark:bg-[#0B0A0E] border border-[#DDD3C6] dark:border-zinc-800 focus:border-amber-600 dark:focus:border-amber-500 focus:ring-2 focus:ring-amber-500/20 rounded-xl px-4 pr-12 py-3 text-center text-base font-mono tracking-[0.2em] text-[#1F1A18] dark:text-white placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:text-[#9A8C7E] dark:placeholder:text-zinc-500 outline-none transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#7A6B5D] dark:text-zinc-400 hover:text-[#1F1A18] dark:hover:text-zinc-200 rounded-lg transition-colors cursor-pointer"
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <p
              role="alert"
              aria-live="assertive"
              className={`text-xs text-rose-700 dark:text-rose-400 text-center mt-2 min-h-[1.25rem] transition-opacity ${
                unlockError ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {unlockError || ' '}
            </p>
          </div>

          <button
            type="submit"
            disabled={isUnlocking}
            className="w-full min-h-[48px] bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 dark:from-amber-500 dark:to-amber-600 dark:hover:from-amber-400 dark:hover:to-amber-500 text-white dark:text-zinc-950 font-semibold py-3 px-4 rounded-xl transition-all shadow-lg shadow-amber-700/15 dark:shadow-amber-500/20 flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>{isUnlocking ? 'Decrypting Vault...' : 'Decrypt & Open Album'}</span>
          </button>
        </form>

        {/* Instant Interactive Sample Preview */}
        <div className="relative mt-4 text-center">
          <button
            type="button"
            onClick={onOpenSampleAlbum}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[#6B584A] dark:text-zinc-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Explore Interactive Botanical Sample Album</span>
          </button>
        </div>

        {/* Collapsible GitHub Repo Settings */}
        <div className="relative mt-5 pt-4 border-t border-[#ECE4D9] dark:border-zinc-800/80">
          <button
            type="button"
            onClick={() => setShowRepoDrawer((prev) => !prev)}
            aria-expanded={showRepoDrawer}
            className="w-full min-h-[40px] flex items-center justify-between text-xs text-[#6B5D52] dark:text-zinc-400 hover:text-[#1F1A18] dark:hover:text-zinc-200 transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5" />
              GitHub Repository Target
            </span>
            <span className="underline underline-offset-2 font-medium">
              {showRepoDrawer ? 'Hide' : 'Configure'}
            </span>
          </button>

          {showRepoDrawer && (
            <div className="mt-3 space-y-3 bg-[#FAF7F2] dark:bg-[#0B0A0E] p-3.5 rounded-2xl border border-[#E5DCD0] dark:border-zinc-800/90 animate-scale-in">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="repo-owner-input"
                    className="block text-[11px] font-medium text-[#6B5D52] dark:text-zinc-400 mb-1"
                  >
                    Owner / User
                  </label>
                  <input
                    id="repo-owner-input"
                    type="text"
                    value={ownerInput}
                    onChange={(e) => setOwnerInput(e.target.value)}
                    placeholder="username"
                    className="w-full min-h-[38px] bg-white dark:bg-[#131117] border border-[#DDD3C6] dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#1F1A18] dark:text-zinc-100 focus:border-amber-600 outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="repo-name-input"
                    className="block text-[11px] font-medium text-[#6B5D52] dark:text-zinc-400 mb-1"
                  >
                    Repo Name
                  </label>
                  <input
                    id="repo-name-input"
                    type="text"
                    value={repoInput}
                    onChange={(e) => setRepoInput(e.target.value)}
                    placeholder="flipix-album"
                    className="w-full min-h-[38px] bg-white dark:bg-[#131117] border border-[#DDD3C6] dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#1F1A18] dark:text-zinc-100 focus:border-amber-600 outline-none"
                  />
                </div>
              </div>

              <div className="flex items-end justify-between gap-2">
                <div className="w-28">
                  <label
                    htmlFor="repo-branch-input"
                    className="block text-[11px] font-medium text-[#6B5D52] dark:text-zinc-400 mb-1"
                  >
                    Branch
                  </label>
                  <input
                    id="repo-branch-input"
                    type="text"
                    value={branchInput}
                    onChange={(e) => setBranchInput(e.target.value)}
                    placeholder="main"
                    className="w-full min-h-[38px] bg-white dark:bg-[#131117] border border-[#DDD3C6] dark:border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#1F1A18] dark:text-zinc-100 focus:border-amber-600 outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyRepo}
                  className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#2B2420] hover:bg-[#1F1A18] dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  Apply Repo
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

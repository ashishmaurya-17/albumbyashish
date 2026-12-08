import React, { useState } from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  GitBranch,
  KeyRound,
  Shield,
  Sparkles,
} from 'lucide-react';
import type { RepoConfig } from '../types/flipix';
import {
  BotanicalCorner,
  BotanicalSprigDivider,
  FLORAL_GOLD_WREATH_SRC,
} from './BotanicalDecor';

interface LockScreenProps {
  repoConfig: RepoConfig;
  albumTitle: string;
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
  albumTitle,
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
      aria-label="FlipiX Royal Floral Passcode Gatekeeper"
      className="relative z-10 min-h-screen flex items-center justify-center p-4 sm:p-6"
    >
      <div
        key={shakeKey}
        className={`relative w-full max-w-md bg-white/88 backdrop-blur-xl border border-[#E9DFD3] rounded-3xl p-6 sm:p-8 shadow-[0_24px_64px_rgba(88,62,44,0.12)] overflow-hidden animate-scale-in ${
          shakeKey > 0 ? 'animate-shake' : ''
        }`}
      >
        {/* Delicate Gold Filigree Corners */}
        <BotanicalCorner className="pointer-events-none absolute top-1.5 left-1.5 w-20 h-20 text-[#B87D28]/35" />
        <BotanicalCorner
          flipX
          flipY
          className="pointer-events-none absolute bottom-1.5 right-1.5 w-20 h-20 text-[#C96D7E]/30"
        />

        {/* Top Utility Row */}
        <div className="relative flex items-center justify-between gap-2 mb-5">
          <div className="min-w-0 flex items-center gap-1.5 text-xs font-mono text-[#736156] truncate">
            <GitBranch className="w-3.5 h-3.5 shrink-0 text-[#B87D28]" />
            <span className="truncate">{repoLabel}</span>
          </div>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFCCA8] bg-[#FBF5EA] hover:bg-[#F6ECDB] text-xs font-semibold text-[#8A5A16] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
        </div>

        {/* Royal Floral Wreath Crest & Brand Identity */}
        <div className="relative flex flex-col items-center text-center mb-6">
          <div className="relative w-32 h-32 sm:w-36 sm:h-36 flex items-center justify-center mb-2">
            <img
              src={FLORAL_GOLD_WREATH_SRC}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain mix-blend-multiply select-none pointer-events-none"
            />
            <div className="relative w-12 h-12 rounded-2xl bg-[#FFFDF9]/90 border border-[#E6D4B8] flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5 text-[#B87D28]" />
            </div>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#231B18] text-balance">
            {albumTitle || 'FlipiX'}
          </h1>
          <p className="text-xs font-mono text-[#8A7566] mt-1">
            FlipiX · Heirloom 3D Photo Vault
          </p>

          <BotanicalSprigDivider className="w-40 h-5 text-[#B87D28]/65 my-2.5" />

          <p className="text-sm text-[#5E4E44] leading-relaxed max-w-xs">
            Enter your album passcode to unveil the ivory silk 3D memory book stored on GitHub.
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
                className="w-full min-h-[48px] bg-[#FCF9F4] border border-[#E4D8C9] focus:border-[#B87D28] focus:ring-2 focus:ring-[#B87D28]/20 rounded-xl px-4 pr-12 py-3 text-center text-base font-mono tracking-[0.2em] text-[#231B18] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:text-[#9E8D7F] outline-none transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[40px] min-w-[40px] flex items-center justify-center text-[#877466] hover:text-[#231B18] rounded-lg transition-colors cursor-pointer"
              >
                {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>

            <p
              role="alert"
              aria-live="assertive"
              className={`text-xs text-[#A8384F] text-center mt-2 min-h-[1.25rem] transition-opacity ${
                unlockError ? 'opacity-100' : 'opacity-0'
              }`}
            >
              {unlockError || ' '}
            </p>
          </div>

          <button
            type="submit"
            disabled={isUnlocking}
            className="w-full min-h-[48px] bg-gradient-to-r from-[#C08632] via-[#B47824] to-[#9E6518] hover:from-[#CC913B] hover:to-[#AC701F] text-white font-semibold py-3 px-4 rounded-xl transition-all shadow-lg shadow-[#B87D28]/25 flex items-center justify-center gap-2 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            <span>{isUnlocking ? 'Unveiling Album...' : 'Decrypt & Open Album'}</span>
          </button>
        </form>

        {/* Instant Interactive Sample Preview */}
        <div className="relative mt-4 text-center">
          <button
            type="button"
            onClick={onOpenSampleAlbum}
            className="min-h-[40px] inline-flex items-center gap-1.5 text-xs font-medium text-[#7A5960] hover:text-[#B87D28] transition-colors cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#C96D7E]" />
            <span>Explore Royal Floral Sample Album</span>
          </button>
        </div>

        {/* Collapsible GitHub Repo Settings */}
        <div className="relative mt-5 pt-4 border-t border-[#EFE6DA]">
          <button
            type="button"
            onClick={() => setShowRepoDrawer((prev) => !prev)}
            aria-expanded={showRepoDrawer}
            className="w-full min-h-[40px] flex items-center justify-between text-xs text-[#736156] hover:text-[#231B18] transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-[#B87D28]" />
              GitHub Repository Target
            </span>
            <span className="underline underline-offset-2 font-medium text-[#9E6518]">
              {showRepoDrawer ? 'Hide' : 'Configure'}
            </span>
          </button>

          {showRepoDrawer && (
            <div className="mt-3 space-y-3 bg-[#FCF9F4] p-3.5 rounded-2xl border border-[#EAE0D4] animate-scale-in">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label
                    htmlFor="repo-owner-input"
                    className="block text-[11px] font-medium text-[#6E5D53] mb-1"
                  >
                    Owner / User
                  </label>
                  <input
                    id="repo-owner-input"
                    type="text"
                    value={ownerInput}
                    onChange={(e) => setOwnerInput(e.target.value)}
                    placeholder="username"
                    className="w-full min-h-[38px] bg-white border border-[#E4D8C9] rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#231B18] focus:border-[#B87D28] outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="repo-name-input"
                    className="block text-[11px] font-medium text-[#6E5D53] mb-1"
                  >
                    Repo Name
                  </label>
                  <input
                    id="repo-name-input"
                    type="text"
                    value={repoInput}
                    onChange={(e) => setRepoInput(e.target.value)}
                    placeholder="albumbyashish"
                    className="w-full min-h-[38px] bg-white border border-[#E4D8C9] rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#231B18] focus:border-[#B87D28] outline-none"
                  />
                </div>
              </div>

              <div className="flex items-end justify-between gap-2">
                <div className="w-28">
                  <label
                    htmlFor="repo-branch-input"
                    className="block text-[11px] font-medium text-[#6E5D53] mb-1"
                  >
                    Branch
                  </label>
                  <input
                    id="repo-branch-input"
                    type="text"
                    value={branchInput}
                    onChange={(e) => setBranchInput(e.target.value)}
                    placeholder="main"
                    className="w-full min-h-[38px] bg-white border border-[#E4D8C9] rounded-lg px-2.5 py-1.5 text-xs font-mono text-[#231B18] focus:border-[#B87D28] outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyRepo}
                  className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#2B221E] hover:bg-[#1F1815] text-xs font-semibold text-white transition-colors cursor-pointer"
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

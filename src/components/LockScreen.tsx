import React, { useState } from 'react';
import {
  BookOpen,
  Eye,
  EyeOff,
  Flower2,
  Heart,
  KeyRound,
  Shield,
  Sparkles,
} from 'lucide-react';
import {
  BotanicalCorner,
  BotanicalGarland,
  BotanicalSprigDivider,
  FLORAL_GOLD_WREATH_SRC,
} from './BotanicalDecor';

interface LockScreenProps {
  albumTitle: string;
  petalsPaused: boolean;
  onTogglePetals: () => void;
  onUnlock: (passcode: string) => Promise<void>;
  onOpenAdmin: () => void;
  onOpenSampleAlbum: () => void;
  unlockError: string;
  isUnlocking: boolean;
  shakeKey: number;
}

export function LockScreen({
  albumTitle,
  petalsPaused,
  onTogglePetals,
  onUnlock,
  onOpenAdmin,
  onOpenSampleAlbum,
  unlockError,
  isUnlocking,
  shakeKey,
}: LockScreenProps) {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!passcode.trim() || isUnlocking) return;
    await onUnlock(passcode.trim());
  };

  return (
    <section
      aria-label="Family Album Password Gate"
      className="relative z-10 min-h-screen flex flex-col items-center justify-center p-4 sm:p-6"
    >
      {/* Top Floral Garland Crown above Lock Card */}
      <BotanicalGarland
        flipY
        className="w-72 sm:w-96 h-16 sm:h-20 -mb-4 opacity-90"
      />

      <div
        key={shakeKey}
        className={`relative w-full max-w-md bg-white/90 backdrop-blur-xl border border-[#E9DFD3] rounded-3xl p-6 sm:p-8 shadow-[0_24px_64px_rgba(88,62,44,0.13)] overflow-hidden animate-scale-in ${
          shakeKey > 0 ? 'animate-shake' : ''
        }`}
      >
        {/* Delicate Gold & Rose Filigree Corners */}
        <BotanicalCorner className="pointer-events-none absolute top-1.5 left-1.5 w-20 h-20 text-[#B87D28]/35" />
        <BotanicalCorner
          flipX
          className="pointer-events-none absolute top-1.5 right-1.5 w-16 h-16 text-[#C96D7E]/25"
        />
        <BotanicalCorner
          flipX
          flipY
          className="pointer-events-none absolute bottom-1.5 right-1.5 w-20 h-20 text-[#C96D7E]/35"
        />
        <BotanicalCorner
          flipY
          className="pointer-events-none absolute bottom-1.5 left-1.5 w-16 h-16 text-[#B87D28]/25"
        />

        {/* Top Utility Row: Petal Pause Icon + Admin Access (First Page Only) */}
        <div className="relative flex items-center justify-between gap-2 mb-4">
          <button
            type="button"
            onClick={onTogglePetals}
            aria-pressed={petalsPaused}
            aria-label={
              petalsPaused
                ? 'Resume falling petal animations'
                : 'Pause falling petal animations'
            }
            title={petalsPaused ? 'Resume falling petals' : 'Pause falling petals'}
            className={`min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
              petalsPaused
                ? 'border-[#E6DACB] bg-[#FAF5EE] text-[#9B8778]'
                : 'border-[#EBCAD1] bg-[#FDF2F4] text-[#C96D7E]'
            }`}
          >
            <Flower2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onOpenAdmin}
            className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFCCA8] bg-[#FBF5EA] hover:bg-[#F6ECDB] text-xs font-semibold text-[#8A5A16] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
        </div>

        {/* Royal Floral Wreath Crest & Warm Family Header */}
        <div className="relative flex flex-col items-center text-center mb-6">
          <div className="relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center mb-2">
            <img
              src={FLORAL_GOLD_WREATH_SRC}
              alt=""
              aria-hidden="true"
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="absolute inset-0 w-full h-full object-contain mix-blend-multiply select-none pointer-events-none"
            />
            <div className="relative w-12 h-12 rounded-2xl bg-[#FFFDF9]/92 border border-[#E6D4B8] flex items-center justify-center shadow-sm">
              <BookOpen className="w-5 h-5 text-[#B87D28]" />
            </div>
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#231B18] text-balance">
            {albumTitle || 'Family Memories'}
          </h1>
          <p className="text-xs font-medium text-[#9E6820] mt-1 flex items-center gap-1.5">
            <Heart className="w-3 h-3 text-[#C96D7E] fill-[#C96D7E]/30" />
            <span>Our Family Memory Book</span>
          </p>

          <BotanicalSprigDivider className="w-40 h-5 text-[#B87D28]/65 my-2.5" />

          <p className="text-sm text-[#5E4E44] leading-relaxed max-w-xs">
            Enter our family password to open the album and relive these cherished moments together.
          </p>
        </div>

        {/* Family Password Form */}
        <form onSubmit={handleSubmit} className="relative space-y-4">
          <div>
            <label htmlFor="passcode-input" className="sr-only">
              Family Album Password
            </label>
            <div className="relative">
              <input
                id="passcode-input"
                type={showPasscode ? 'text' : 'password'}
                autoComplete="off"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="Enter family password..."
                className="w-full min-h-[48px] bg-[#FCF9F4] border border-[#E4D8C9] focus:border-[#B87D28] focus:ring-2 focus:ring-[#B87D28]/20 rounded-xl px-4 pr-12 py-3 text-center text-base font-mono tracking-[0.2em] text-[#231B18] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:text-[#9E8D7F] outline-none transition-all"
                required
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={showPasscode ? 'Hide password' : 'Show password'}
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
            <span>{isUnlocking ? 'Opening Album...' : 'Open Family Album'}</span>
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
            <span>Preview Floral Sample Album</span>
          </button>
        </div>
      </div>

      {/* Bottom Floral Garland under Lock Card */}
      <BotanicalGarland className="w-72 sm:w-96 h-16 sm:h-20 -mt-3 opacity-90" />
    </section>
  );
}

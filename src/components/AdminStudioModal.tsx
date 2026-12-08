import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  CloudUpload,
  FolderGit2,
  GitBranch,
  Github,
  Images,
  Key,
  KeyRound,
  Lock,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { PhotoItem, PhotoTag, RepoConfig } from '../types/flipix';
import { compressImageToJpegBase64 } from '../utils/githubApi';

const ADMIN_ACCESS_PASSCODE = '659702';

interface AdminStudioModalProps {
  isOpen: boolean;
  repoConfig: RepoConfig;
  pat: string;
  albumTitle: string;
  passcode: string;
  photos: PhotoItem[];
  photoTags: Record<string, PhotoTag[]>;
  onClose: () => void;
  onSaveRepoConfig: (config: RepoConfig) => void;
  onLoadExistingVault: (
    config: RepoConfig,
    pat: string,
    passcode: string
  ) => Promise<{ albumTitle: string; photos: PhotoItem[] } | null>;
  onPublishVault: (params: {
    config: RepoConfig;
    pat: string;
    albumTitle: string;
    passcode: string;
    photos: PhotoItem[];
    onProgress: (pct: number, status: string) => void;
  }) => Promise<void>;
  onToast: (message: string, type?: 'info' | 'success' | 'warning' | 'error') => void;
}

export function AdminStudioModal({
  isOpen,
  repoConfig,
  pat,
  albumTitle,
  passcode,
  photos,
  photoTags,
  onClose,
  onSaveRepoConfig,
  onLoadExistingVault,
  onPublishVault,
  onToast,
}: AdminStudioModalProps) {
  // Admin Passcode Gate State (659702)
  const [isAdminVerified, setIsAdminVerified] = useState(false);
  const [adminPinInput, setAdminPinInput] = useState('');
  const [adminPinError, setAdminPinError] = useState('');
  const [pinShakeKey, setPinShakeKey] = useState(0);

  // Repo & Album Draft State
  const [owner, setOwner] = useState(repoConfig.owner);
  const [repo, setRepo] = useState(repoConfig.repo);
  const [branch, setBranch] = useState(repoConfig.branch || 'main');
  const [patInput, setPatInput] = useState(pat);
  const [titleInput, setTitleInput] = useState(albumTitle);
  const [passcodeInput, setPasscodeInput] = useState(passcode);
  const [draftPhotos, setDraftPhotos] = useState<PhotoItem[]>(photos);
  const [isDragging, setIsDragging] = useState(false);

  const [isPublishing, setIsPublishing] = useState(false);
  const [progressPct, setProgressPct] = useState(0);
  const [progressText, setProgressText] = useState('');
  const [publishError, setPublishError] = useState('');
  const [isLoadingVault, setIsLoadingVault] = useState(false);
  const [showRepoGuide, setShowRepoGuide] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setOwner(repoConfig.owner);
      setRepo(repoConfig.repo);
      setBranch(repoConfig.branch || 'main');
      setPatInput(pat);
      setTitleInput(albumTitle);
      setPasscodeInput(passcode);
      setDraftPhotos(photos);
      setPublishError('');
      setAdminPinInput('');
      setAdminPinError('');
    } else {
      // Require admin passcode again next time modal is reopened
      setIsAdminVerified(false);
    }
  }, [isOpen, repoConfig, pat, albumTitle, passcode, photos]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isPublishing) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, isPublishing, onClose]);

  if (!isOpen) return null;

  const handleVerifyAdminPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminPinInput.trim() === ADMIN_ACCESS_PASSCODE) {
      setIsAdminVerified(true);
      setAdminPinError('');
      onToast('Admin panel unlocked.', 'success');
    } else {
      setAdminPinError('Incorrect admin passcode. Please try again.');
      setPinShakeKey((k) => k + 1);
    }
  };

  // Step 0: Admin Passcode Gate before entering the Admin Panel
  if (!isAdminVerified) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-pin-title"
        className="fixed inset-0 z-[65] bg-[#231B18]/45 backdrop-blur-sm flex items-center justify-center p-4"
        onClick={onClose}
      >
        <div
          key={pinShakeKey}
          onClick={(e) => e.stopPropagation()}
          className={`w-full max-w-sm bg-white border border-[#EAE0D4] rounded-3xl p-6 shadow-[0_28px_72px_rgba(62,42,30,0.24)] animate-scale-in ${
            pinShakeKey > 0 ? 'animate-shake' : ''
          }`}
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FBF3E4] border border-[#E6D4B8] flex items-center justify-center text-[#9E6518]">
                <ShieldCheck className="w-4 h-4" />
              </div>
              <div>
                <h3
                  id="admin-pin-title"
                  className="font-serif text-lg font-semibold text-[#231B18]"
                >
                  Admin Access
                </h3>
                <p className="text-xs text-[#736156]">Enter admin passcode to continue</p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close admin passcode prompt"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#736156] hover:bg-[#F3E9DD] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleVerifyAdminPin} className="space-y-4">
            <div>
              <label htmlFor="admin-pin-input" className="sr-only">
                Admin Passcode
              </label>
              <input
                id="admin-pin-input"
                type="password"
                inputMode="numeric"
                autoFocus
                value={adminPinInput}
                onChange={(e) => {
                  setAdminPinInput(e.target.value);
                  if (adminPinError) setAdminPinError('');
                }}
                placeholder="Enter 6-digit admin passcode"
                className="w-full min-h-[48px] bg-[#FCF9F4] border border-[#E4D8C9] focus:border-[#B87D28] focus:ring-2 focus:ring-[#B87D28]/20 rounded-xl px-4 py-3 text-center text-lg font-mono tracking-[0.28em] text-[#231B18] placeholder:tracking-normal placeholder:font-sans placeholder:text-sm placeholder:text-[#9E8D7F] outline-none transition-all"
                required
              />
              <p
                role="alert"
                aria-live="assertive"
                className={`text-xs text-[#A8384F] text-center mt-2 min-h-[1rem] transition-opacity ${
                  adminPinError ? 'opacity-100' : 'opacity-0'
                }`}
              >
                {adminPinError || ' '}
              </p>
            </div>

            <button
              type="submit"
              className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C08632] to-[#A66E1E] hover:from-[#CC923D] hover:to-[#B57924] text-white text-sm font-semibold shadow-md shadow-[#B87D28]/20 transition-all cursor-pointer"
            >
              <KeyRound className="w-4 h-4" />
              <span>Unlock Admin Panel</span>
            </button>
          </form>
        </div>
      </div>
    );
  }

  const handleApplyRepoTarget = () => {
    if (!owner.trim() || !repo.trim()) {
      onToast('Enter both Owner / User and Repo Name.', 'warning');
      return;
    }
    onSaveRepoConfig({
      owner: owner.trim(),
      repo: repo.trim(),
      branch: branch.trim() || 'main',
    });
  };

  const handleFiles = async (fileList: FileList) => {
    const imageFiles = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (imageFiles.length === 0) {
      onToast('Please select valid image files.', 'warning');
      return;
    }

    onToast(`Optimizing ${imageFiles.length} photo(s) for GitHub...`, 'info');
    const additions: PhotoItem[] = [];
    for (const file of imageFiles) {
      const { dataUrl, base64 } = await compressImageToJpegBase64(file);
      const safeName =
        file.name.replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.[^.]+$/, '') + '.jpg';
      const repoPath = `photos/${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${safeName}`;

      additions.push({
        id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        path: repoPath,
        url: dataUrl,
        caption: file.name.replace(/\.[^.]+$/, ''),
        pendingBase64: base64,
        takenAt: new Date().toLocaleDateString(undefined, {
          month: 'short',
          year: 'numeric',
        }),
      });
    }
    setDraftPhotos((prev) => [...prev, ...additions]);
  };

  const handleLoadExisting = async () => {
    if (!passcodeInput.trim()) {
      onToast('Enter your Visitor Passcode in Step 2 first to load the existing album.', 'warning');
      return;
    }
    setIsLoadingVault(true);
    try {
      const loaded = await onLoadExistingVault(
        { owner: owner.trim(), repo: repo.trim(), branch: branch.trim() || 'main' },
        patInput.trim(),
        passcodeInput.trim()
      );
      if (loaded) {
        setTitleInput(loaded.albumTitle);
        setDraftPhotos(loaded.photos);
      }
    } finally {
      setIsLoadingVault(false);
    }
  };

  const handlePublish = async () => {
    if (!owner.trim() || !repo.trim()) {
      onToast('Enter your GitHub Username and Repository Name.', 'warning');
      return;
    }
    if (!patInput.trim()) {
      onToast('Enter your GitHub Fine-Grained Personal Access Token (PAT).', 'warning');
      return;
    }
    if (!passcodeInput.trim() || passcodeInput.trim().length < 3) {
      onToast('Set a Visitor Passcode (at least 3 characters).', 'warning');
      return;
    }

    setIsPublishing(true);
    setPublishError('');
    setProgressPct(5);
    setProgressText('Connecting to GitHub repository...');

    try {
      await onPublishVault({
        config: {
          owner: owner.trim(),
          repo: repo.trim(),
          branch: branch.trim() || 'main',
        },
        pat: patInput.trim(),
        albumTitle: titleInput.trim() || 'Rupa and Ravi',
        passcode: passcodeInput.trim(),
        photos: draftPhotos,
        onProgress: (pct, status) => {
          setProgressPct(pct);
          setProgressText(status);
        },
      });
    } catch (err: unknown) {
      const error = err as Error;
      const msg = error.message || 'Failed to publish album to GitHub.';
      setPublishError(msg);
      onToast(`Publish failed: ${msg}`, 'error');
    } finally {
      setIsPublishing(false);
      setTimeout(() => {
        setProgressPct(0);
        setProgressText('');
      }, 1200);
    }
  };

  const movePhoto = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= draftPhotos.length) return;
    setDraftPhotos((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const removePhoto = (index: number) => {
    setDraftPhotos((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateCaption = (index: number, value: string) => {
    setDraftPhotos((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, caption: value } : item))
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-studio-title"
      className="fixed inset-0 z-[65] bg-[#231B18]/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={() => !isPublishing && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white border border-[#EAE0D4] rounded-3xl shadow-[0_28px_72px_rgba(62,42,30,0.24)] overflow-hidden animate-scale-in my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#FCF8F2] border-b border-[#EFE6DA] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#FBF3E4] border border-[#E6D4B8] flex items-center justify-center text-[#9E6518] shrink-0">
              <Github className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="admin-studio-title"
                className="font-serif text-base sm:text-lg font-semibold text-[#231B18] truncate"
              >
                FlipiX Admin &amp; GitHub Storage
              </h3>
              <p className="text-xs text-[#736156] truncate">
                Manage repository target, upload photos &amp; publish encrypted{' '}
                <code className="font-mono text-[#9E6518]">vault.json</code>
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isPublishing}
            onClick={onClose}
            aria-label="Close Admin Panel"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#736156] hover:bg-[#F3E9DD] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Step 1: GitHub Repository Target & Token */}
          <div className="bg-[#FCF9F4] border border-[#EAE0D4] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#9E6518] flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5" />
                01. GitHub Repository Target &amp; Token
              </span>
              {patInput && (
                <span className="text-[11px] font-mono text-[#4C7A57]">
                  Token ready locally
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-[#6E5D53] mb-1">
                  Owner / User
                </label>
                <input
                  type="text"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="ashishmaurya-17"
                  className="w-full min-h-[40px] bg-white border border-[#E4D8C9] rounded-xl px-3 py-2 text-xs font-mono text-[#231B18] focus:border-[#B87D28] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#6E5D53] mb-1">
                  Repo Name
                </label>
                <input
                  type="text"
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  placeholder="albumbyashish"
                  className="w-full min-h-[40px] bg-white border border-[#E4D8C9] rounded-xl px-3 py-2 text-xs font-mono text-[#231B18] focus:border-[#B87D28] outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#6E5D53] mb-1">
                  Branch
                </label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="main"
                  className="w-full min-h-[40px] bg-white border border-[#E4D8C9] rounded-xl px-3 py-2 text-xs font-mono text-[#231B18] focus:border-[#B87D28] outline-none"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleApplyRepoTarget}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#F3EAE0] hover:bg-[#E7DACB] text-xs font-semibold text-[#2A211D] transition-colors cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 text-[#4C7A57]" />
                <span>Apply Repo</span>
              </button>
            </div>

            <div className="pt-2 border-t border-[#EFE6DA]">
              <label className="block text-[11px] text-[#6E5D53] mb-1 flex items-center gap-1">
                <Key className="w-3 h-3 text-[#B87D28]" />
                GitHub Fine-Grained Personal Access Token (Contents: Read &amp; Write)
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={patInput}
                  onChange={(e) => setPatInput(e.target.value)}
                  placeholder="github_pat_11A..."
                  className="flex-1 min-h-[42px] bg-white border border-[#E4D8C9] rounded-xl px-3 py-2 text-xs font-mono text-[#231B18] focus:border-[#B87D28] outline-none"
                />
                <button
                  type="button"
                  disabled={isLoadingVault}
                  onClick={handleLoadExisting}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#2B221E] hover:bg-[#1F1815] text-xs font-medium text-white transition-colors shrink-0 cursor-pointer"
                >
                  {isLoadingVault ? 'Loading...' : 'Load Existing'}
                </button>
              </div>
              <p className="text-[11px] text-[#806E61] mt-1">
                Stored only in your browser&apos;s localStorage. Never committed to GitHub.
              </p>
            </div>
          </div>

          {/* Step 2: Album Title & Passcode */}
          <div className="bg-[#FCF9F4] border border-[#EAE0D4] rounded-2xl p-4 space-y-3">
            <span className="text-xs font-semibold text-[#A84A5D] flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              02. Album Title &amp; Family Password
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#6E5D53] mb-1">
                  3D Flipbook Cover Title
                </label>
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Rupa and Ravi"
                  className="w-full min-h-[42px] bg-white border border-[#E4D8C9] rounded-xl px-3 py-2 text-sm text-[#231B18] focus:border-[#B87D28] outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#6E5D53] mb-1">
                  Family Access Password (Encrypts Vault)
                </label>
                <input
                  type="text"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Set password (e.g. 2026)"
                  className="w-full min-h-[42px] bg-white border border-[#E4D8C9] rounded-xl px-3 py-2 text-sm font-mono text-[#9E6518] focus:border-[#B87D28] outline-none"
                />
              </div>
            </div>
          </div>

          {/* Step 3: Photo Queue */}
          <div className="bg-[#FCF9F4] border border-[#EAE0D4] rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#4C7A57] flex items-center gap-1.5 tabular-nums">
                <Images className="w-3.5 h-3.5" />
                03. Album Pages ({draftPhotos.length})
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#EDF5EE] hover:bg-[#DFECE1] text-[#356341] border border-[#C6DFC9] text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Select Photos</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={(e) => {
                  if (e.target.files?.length) {
                    handleFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
                className="hidden"
              />
            </div>

            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                if (e.dataTransfer.files?.length) {
                  handleFiles(e.dataTransfer.files);
                }
              }}
              className={`border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
                isDragging
                  ? 'border-[#B87D28] bg-[#FBF4E7]'
                  : 'border-[#E2D6C8] hover:border-[#B87D28]/60 bg-white/70'
              }`}
            >
              <p className="text-xs font-medium text-[#3B2F29]">
                Drag &amp; drop photos here or click &quot;Select Photos&quot;
              </p>
              <p className="text-[11px] text-[#806E61] mt-1">
                Optimized up to 1600px JPEG and committed atomically to{' '}
                <code className="font-mono">photos/</code> in your GitHub repository.
              </p>
            </div>

            {draftPhotos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
                {draftPhotos.map((photo, idx) => {
                  const tagCount = (photoTags[photo.id] ?? photo.tags ?? []).length;
                  return (
                    <div
                      key={photo.id}
                      className="bg-white border border-[#EAE0D4] rounded-xl p-2 flex flex-col gap-2"
                    >
                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-[#F5EFE7]">
                        <img
                          src={photo.url}
                          alt={photo.caption}
                          className="w-full h-full object-cover"
                        />
                        {photo.pendingBase64 && (
                          <span className="absolute top-1.5 left-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#B87D28] text-white font-semibold">
                            New
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removePhoto(idx)}
                          aria-label={`Remove page ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-[#231B18]/75 hover:bg-[#A8384F] text-white transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>

                      <input
                        type="text"
                        value={photo.caption}
                        onChange={(e) => updateCaption(idx, e.target.value)}
                        placeholder="Caption..."
                        aria-label={`Caption for page ${idx + 1}`}
                        className="w-full bg-[#FCF9F4] border border-[#EAE0D4] rounded-lg px-2 py-1 text-[11px] text-[#231B18] outline-none focus:border-[#B87D28]"
                      />

                      <div className="flex items-center justify-between text-[10px] font-mono text-[#806E61] tabular-nums">
                        <span>
                          p.{idx + 1}
                          {tagCount > 0 ? ` · ${tagCount} tag${tagCount === 1 ? '' : 's'}` : ''}
                        </span>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => movePhoto(idx, -1)}
                            aria-label={`Move page ${idx + 1} earlier`}
                            className="px-1.5 py-0.5 rounded bg-[#F3EAE0] hover:bg-[#E7DACB] disabled:opacity-30 text-[#2A211D] cursor-pointer"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            disabled={idx === draftPhotos.length - 1}
                            onClick={() => movePhoto(idx, 1)}
                            aria-label={`Move page ${idx + 1} later`}
                            className="px-1.5 py-0.5 rounded bg-[#F3EAE0] hover:bg-[#E7DACB] disabled:opacity-30 text-[#2A211D] cursor-pointer"
                          >
                            →
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* GitHub Architecture Reference Toggle */}
          <div className="text-xs text-[#736156]">
            <button
              type="button"
              onClick={() => setShowRepoGuide((prev) => !prev)}
              className="inline-flex items-center gap-1.5 hover:text-[#9E6518] underline underline-offset-2 cursor-pointer"
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>{showRepoGuide ? 'Hide' : 'View'} GitHub Repository Drive Layout</span>
            </button>
            {showRepoGuide && (
              <pre className="mt-2.5 p-3 rounded-xl bg-[#FCF9F4] border border-[#EAE0D4] font-mono text-[11px] leading-relaxed overflow-x-auto text-[#4A3C34]">
{`your-github-repo/
├── vault.json               # AES-256-GCM encrypted album manifest & tags
├── photos/                  # Optimized high-res album images
├── sync/progress-vault.json # Encrypted reading progress & collaborative tags
└── backups/                 # Timestamped encrypted cloud snapshots`}
              </pre>
            )}
          </div>

          {/* Publish Error Banner */}
          {publishError && (
            <div
              role="alert"
              className="bg-[#FDF1F3] border border-[#E5AEBA] rounded-2xl p-3.5 text-xs text-[#8E2A40]"
            >
              <p className="font-semibold mb-0.5">GitHub Publish Error</p>
              <p>{publishError}</p>
            </div>
          )}

          {/* Publish Progress Bar */}
          {isPublishing && (
            <div className="bg-[#FCF9F4] border border-[#DFCCA8] rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#8A5A16] font-medium">{progressText}</span>
                <span className="font-mono text-[#736156] tabular-nums">{progressPct}%</span>
              </div>
              <div className="w-full h-2 bg-[#EFE6DA] rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#B87D28] to-[#C96D7E] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#FCF8F2] border-t border-[#EFE6DA] flex items-center justify-between gap-3">
          <p className="text-[11px] text-[#806E61] hidden sm:block">
            Hosted &amp; stored 100% on your GitHub repository.
          </p>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              disabled={isPublishing}
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#F3EAE0] hover:bg-[#E7DACB] text-xs sm:text-sm font-medium text-[#2A211D] transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isPublishing}
              onClick={handlePublish}
              className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#C08632] to-[#A66E1E] hover:from-[#CC923D] hover:to-[#B57924] text-white text-xs sm:text-sm font-semibold shadow-lg shadow-[#B87D28]/20 disabled:opacity-50 transition-all cursor-pointer"
            >
              <CloudUpload className="w-4 h-4" />
              <span>{isPublishing ? 'Publishing...' : 'Save & Publish to GitHub'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

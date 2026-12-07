import React, { useEffect, useRef, useState } from 'react';
import {
  CloudUpload,
  FolderGit2,
  Github,
  Images,
  Key,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import type { PhotoItem, PhotoTag, RepoConfig } from '../types/flipix';
import { compressImageToJpegBase64 } from '../utils/githubApi';

interface AdminStudioModalProps {
  isOpen: boolean;
  repoConfig: RepoConfig;
  pat: string;
  albumTitle: string;
  passcode: string;
  photos: PhotoItem[];
  photoTags: Record<string, PhotoTag[]>;
  onClose: () => void;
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
  onLoadExistingVault,
  onPublishVault,
  onToast,
}: AdminStudioModalProps) {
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
      onToast('Enter your Visitor Passcode in Step 2 first to decrypt the existing vault.', 'warning');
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
        albumTitle: titleInput.trim() || 'FlipiX Memory Book',
        passcode: passcodeInput.trim(),
        photos: draftPhotos,
        onProgress: (pct, status) => {
          setProgressPct(pct);
          setProgressText(status);
        },
      });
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
      className="fixed inset-0 z-[65] bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={() => !isPublishing && onClose()}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white dark:bg-[#131117] border border-[#E5DCD0] dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden animate-scale-in my-auto"
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#FAF6F0] dark:bg-[#0D0B11] border-b border-[#ECE4D9] dark:border-zinc-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-600/30 flex items-center justify-center text-amber-700 dark:text-amber-400 shrink-0">
              <Github className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3
                id="admin-studio-title"
                className="font-serif text-base sm:text-lg font-semibold text-[#1F1A18] dark:text-white truncate"
              >
                FlipiX Admin & GitHub Storage
              </h3>
              <p className="text-xs text-[#736458] dark:text-zinc-400 truncate">
                Upload photos & publish encrypted <code className="font-mono text-amber-700 dark:text-amber-300">vault.json</code> to your repo
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isPublishing}
            onClick={onClose}
            aria-label="Close Admin Studio"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#66594E] dark:text-zinc-400 hover:bg-[#EFE7DC] dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Step 1: GitHub Connection */}
          <div className="bg-[#FAF7F2] dark:bg-[#0D0B11] border border-[#E6DDD1] dark:border-zinc-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-amber-800 dark:text-amber-400 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5" />
                01. GitHub Repository & Token
              </span>
              {patInput && (
                <span className="text-[11px] font-mono text-emerald-700 dark:text-emerald-400">
                  Token ready locally
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[11px] text-[#6B5D52] dark:text-zinc-400 mb-1">
                  GitHub Username
                </label>
                <input
                  type="text"
                  value={owner}
                  onChange={(e) => setOwner(e.target.value)}
                  placeholder="e.g. johndoe"
                  className="w-full min-h-[40px] bg-white dark:bg-[#141219] border border-[#DDD3C6] dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-[#1F1A18] dark:text-white focus:border-amber-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#6B5D52] dark:text-zinc-400 mb-1">
                  Repository Name
                </label>
                <input
                  type="text"
                  value={repo}
                  onChange={(e) => setRepo(e.target.value)}
                  placeholder="e.g. flipix"
                  className="w-full min-h-[40px] bg-white dark:bg-[#141219] border border-[#DDD3C6] dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-[#1F1A18] dark:text-white focus:border-amber-600 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] text-[#6B5D52] dark:text-zinc-400 mb-1">
                  Branch
                </label>
                <input
                  type="text"
                  value={branch}
                  onChange={(e) => setBranch(e.target.value)}
                  placeholder="main"
                  className="w-full min-h-[40px] bg-white dark:bg-[#141219] border border-[#DDD3C6] dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-[#1F1A18] dark:text-white focus:border-amber-600 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] text-[#6B5D52] dark:text-zinc-400 mb-1">
                GitHub Fine-Grained Personal Access Token (Contents: Read & Write)
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={patInput}
                  onChange={(e) => setPatInput(e.target.value)}
                  placeholder="github_pat_11A..."
                  className="flex-1 min-h-[42px] bg-white dark:bg-[#141219] border border-[#DDD3C6] dark:border-zinc-800 rounded-xl px-3 py-2 text-xs font-mono text-[#1F1A18] dark:text-white focus:border-amber-600 outline-none"
                />
                <button
                  type="button"
                  disabled={isLoadingVault}
                  onClick={handleLoadExisting}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#2A221E] hover:bg-[#1F1A18] dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs font-medium text-white transition-colors shrink-0 cursor-pointer"
                >
                  {isLoadingVault ? 'Loading...' : 'Load Existing'}
                </button>
              </div>
              <p className="text-[11px] text-[#7D6E61] dark:text-zinc-500 mt-1">
                Stored only in your browser&apos;s localStorage. Never committed to GitHub.
              </p>
            </div>
          </div>

          {/* Step 2: Album Title & Passcode */}
          <div className="bg-[#FAF7F2] dark:bg-[#0D0B11] border border-[#E6DDD1] dark:border-zinc-800 rounded-2xl p-4 space-y-3">
            <span className="text-xs font-semibold text-rose-700 dark:text-rose-400 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              02. Album Title & Visitor Passcode
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#6B5D52] dark:text-zinc-400 mb-1">
                  3D Flipbook Cover Title
                </label>
                <input
                  type="text"
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="Summer Memories 2026"
                  className="w-full min-h-[42px] bg-white dark:bg-[#141219] border border-[#DDD3C6] dark:border-zinc-800 rounded-xl px-3 py-2 text-sm text-[#1F1A18] dark:text-white focus:border-amber-600 outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] text-[#6B5D52] dark:text-zinc-400 mb-1">
                  Visitor Access Passcode (Encrypts Vault)
                </label>
                <input
                  type="text"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Set passcode (e.g. 2026)"
                  className="w-full min-h-[42px] bg-white dark:bg-[#141219] border border-[#DDD3C6] dark:border-zinc-800 rounded-xl px-3 py-2 text-sm font-mono text-amber-800 dark:text-amber-300 focus:border-amber-600 outline-none"
                />
              </div>
            </div>
          </div>

          {/* Step 3: Photo Queue */}
          <div className="bg-[#FAF7F2] dark:bg-[#0D0B11] border border-[#E6DDD1] dark:border-zinc-800 rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5 tabular-nums">
                <Images className="w-3.5 h-3.5" />
                03. Album Pages ({draftPhotos.length})
              </span>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[38px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600/15 hover:bg-emerald-600/25 text-emerald-800 dark:text-emerald-300 border border-emerald-600/30 text-xs font-semibold transition-colors cursor-pointer"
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
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-[#DDD3C6] dark:border-zinc-800 hover:border-amber-500/60'
              }`}
            >
              <p className="text-xs font-medium text-[#3A3029] dark:text-zinc-200">
                Drag & drop photos here or click &quot;Select Photos&quot;
              </p>
              <p className="text-[11px] text-[#7D6E61] dark:text-zinc-500 mt-1">
                Optimized up to 1600px JPEG and committed to <code className="font-mono">photos/</code> in your GitHub repository.
              </p>
            </div>

            {draftPhotos.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
                {draftPhotos.map((photo, idx) => {
                  const tagCount = (photoTags[photo.id] ?? photo.tags ?? []).length;
                  return (
                    <div
                      key={photo.id}
                      className="bg-white dark:bg-[#141219] border border-[#E6DDD1] dark:border-zinc-800 rounded-xl p-2 flex flex-col gap-2"
                    >
                      <div className="relative aspect-[4/3] rounded-lg overflow-hidden bg-black">
                        <img
                          src={photo.url}
                          alt={photo.caption}
                          className="w-full h-full object-cover"
                        />
                        {photo.pendingBase64 && (
                          <span className="absolute top-1.5 left-1.5 text-[10px] font-mono px-1.5 py-0.5 rounded bg-amber-500 text-zinc-950 font-semibold">
                            New
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removePhoto(idx)}
                          aria-label={`Remove page ${idx + 1}`}
                          className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-black/75 hover:bg-rose-600 text-zinc-200 hover:text-white transition-colors cursor-pointer"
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
                        className="w-full bg-[#FAF7F2] dark:bg-[#0D0B11] border border-[#E5DCD0] dark:border-zinc-800 rounded-lg px-2 py-1 text-[11px] text-[#1F1A18] dark:text-zinc-200 outline-none focus:border-amber-500"
                      />

                      <div className="flex items-center justify-between text-[10px] font-mono text-[#7D6E61] dark:text-zinc-500 tabular-nums">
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
                            className="px-1.5 py-0.5 rounded bg-[#EFE7DC] dark:bg-zinc-800 hover:bg-[#E4D9CB] dark:hover:bg-zinc-700 disabled:opacity-30 text-[#2A221E] dark:text-zinc-300 cursor-pointer"
                          >
                            ←
                          </button>
                          <button
                            type="button"
                            disabled={idx === draftPhotos.length - 1}
                            onClick={() => movePhoto(idx, 1)}
                            aria-label={`Move page ${idx + 1} later`}
                            className="px-1.5 py-0.5 rounded bg-[#EFE7DC] dark:bg-zinc-800 hover:bg-[#E4D9CB] dark:hover:bg-zinc-700 disabled:opacity-30 text-[#2A221E] dark:text-zinc-300 cursor-pointer"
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
          <div className="text-xs text-[#736458] dark:text-zinc-400">
            <button
              type="button"
              onClick={() => setShowRepoGuide((prev) => !prev)}
              className="inline-flex items-center gap-1.5 hover:text-amber-700 dark:hover:text-amber-300 underline underline-offset-2 cursor-pointer"
            >
              <FolderGit2 className="w-3.5 h-3.5" />
              <span>{showRepoGuide ? 'Hide' : 'View'} GitHub Repository Drive Layout</span>
            </button>
            {showRepoGuide && (
              <pre className="mt-2.5 p-3 rounded-xl bg-[#FAF7F2] dark:bg-[#0B0A0E] border border-[#E5DCD0] dark:border-zinc-800 font-mono text-[11px] leading-relaxed overflow-x-auto text-[#4B3F37] dark:text-zinc-300">
{`your-github-repo/
├── vault.json               # AES-256-GCM encrypted album manifest & tags
├── photos/                  # Optimized high-res album images
├── sync/progress-vault.json # Encrypted reading progress & collaborative tags
└── backups/                 # Timestamped encrypted cloud snapshots`}
              </pre>
            )}
          </div>

          {/* Publish Progress Bar */}
          {isPublishing && (
            <div className="bg-[#FAF7F2] dark:bg-[#0B0A0E] border border-amber-500/40 rounded-2xl p-3.5 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="text-amber-800 dark:text-amber-300 font-medium">
                  {progressText}
                </span>
                <span className="font-mono text-[#736458] dark:text-zinc-400 tabular-nums">
                  {progressPct}%
                </span>
              </div>
              <div className="w-full h-2 bg-[#E9DFD3] dark:bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-amber-500 to-rose-500 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-[#FAF6F0] dark:bg-[#0D0B11] border-t border-[#ECE4D9] dark:border-zinc-800 flex items-center justify-between gap-3">
          <p className="text-[11px] text-[#7D6E61] dark:text-zinc-500 hidden sm:block">
            Hosted & stored 100% on your GitHub repository.
          </p>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              disabled={isPublishing}
              onClick={onClose}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#EFE7DC] hover:bg-[#E4D9CB] dark:bg-zinc-800 dark:hover:bg-zinc-700 text-xs sm:text-sm font-medium text-[#2A221E] dark:text-zinc-200 transition-colors cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isPublishing}
              onClick={handlePublish}
              className="min-h-[42px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 hover:from-amber-500 hover:to-amber-600 dark:from-amber-500 dark:to-amber-600 dark:hover:from-amber-400 dark:hover:to-amber-500 text-white dark:text-zinc-950 text-xs sm:text-sm font-semibold shadow-lg shadow-amber-700/15 dark:shadow-amber-500/20 disabled:opacity-50 transition-all cursor-pointer"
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

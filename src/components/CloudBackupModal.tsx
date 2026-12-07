import React, { useEffect, useRef, useState } from 'react';
import {
  Cloud,
  CloudDownload,
  CloudUpload,
  Download,
  FileKey2,
  GitBranch,
  History,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import type { RepoConfig } from '../types/flipix';

interface CloudBackupModalProps {
  isOpen: boolean;
  repoConfig: RepoConfig;
  hasPat: boolean;
  isSampleMode: boolean;
  lastSyncedAt: string | null;
  pendingChanges: number;
  isSyncing: boolean;
  onClose: () => void;
  onPushGitHubSync: (createSnapshot: boolean) => Promise<void>;
  onPullGitHubSync: () => Promise<void>;
  onExportEncryptedBackup: () => Promise<void>;
  onImportEncryptedBackup: (file: File) => Promise<void>;
  onOpenAdmin: () => void;
}

export function CloudBackupModal({
  isOpen,
  repoConfig,
  hasPat,
  isSampleMode,
  lastSyncedAt,
  pendingChanges,
  isSyncing,
  onClose,
  onPushGitHubSync,
  onPullGitHubSync,
  onExportEncryptedBackup,
  onImportEncryptedBackup,
  onOpenAdmin,
}: CloudBackupModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importBusy, setImportBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const canGitHubWrite = Boolean(repoConfig.owner && repoConfig.repo && hasPat && !isSampleMode);
  const canGitHubRead = Boolean(repoConfig.owner && repoConfig.repo && !isSampleMode);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportBusy(true);
    try {
      await onImportEncryptedBackup(file);
    } finally {
      setImportBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="cloud-backup-title"
      className="fixed inset-0 z-[60] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl bg-white dark:bg-[#131117] border border-[#E5DCD0] dark:border-zinc-800 rounded-3xl shadow-2xl overflow-hidden animate-scale-in my-auto"
      >
        <div className="px-6 py-4 border-b border-[#ECE4D9] dark:border-zinc-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Cloud className="w-5 h-5 text-amber-700 dark:text-amber-400" />
            <div>
              <h3
                id="cloud-backup-title"
                className="font-serif text-lg font-semibold text-[#1F1A18] dark:text-white"
              >
                Secure GitHub Cloud Backup
              </h3>
              <p className="text-xs text-[#736458] dark:text-zinc-400">
                AES-256-GCM encrypted progress, person tags & activity sync
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close cloud backup dialog"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#66594E] dark:text-zinc-400 hover:bg-[#F3ECE2] dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {/* Clean Unboxed Status Summary */}
          <div className="p-4 rounded-2xl bg-[#FAF7F2] dark:bg-[#0D0B11] border border-[#E6DDD1] dark:border-zinc-800 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6B5D52] dark:text-zinc-400 flex items-center gap-1.5">
                <GitBranch className="w-3.5 h-3.5 text-amber-700 dark:text-amber-400" />
                Storage Repository
              </span>
              <span className="font-mono text-[#1F1A18] dark:text-zinc-200">
                {repoConfig.owner && repoConfig.repo
                  ? `${repoConfig.owner}/${repoConfig.repo} (${repoConfig.branch})`
                  : 'Local Sample Mode'}
              </span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-[#6B5D52] dark:text-zinc-400 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Sync State
              </span>
              <span className="font-mono text-[#1F1A18] dark:text-zinc-200 tabular-nums">
                {pendingChanges > 0
                  ? `${pendingChanges} local update${pendingChanges === 1 ? '' : 's'} ready`
                  : 'Synchronized'}
                {lastSyncedAt ? ` · ${new Date(lastSyncedAt).toLocaleTimeString()}` : ''}
              </span>
            </div>
          </div>

          {/* GitHub Repository Cloud Sync Actions */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-[#3B3029] dark:text-zinc-200">
              GitHub Repository Sync (<code className="font-mono text-amber-700 dark:text-amber-300">sync/progress-vault.json</code>)
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={!canGitHubWrite || isSyncing}
                onClick={() => onPushGitHubSync(false)}
                className="min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 text-xs font-semibold disabled:opacity-40 transition-colors cursor-pointer"
              >
                <CloudUpload className="w-4 h-4" />
                <span>{isSyncing ? 'Syncing...' : 'Sync Progress to GitHub'}</span>
              </button>

              <button
                type="button"
                disabled={!canGitHubRead || isSyncing}
                onClick={onPullGitHubSync}
                className="min-h-[46px] flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-[#DDD3C6] dark:border-zinc-700 hover:bg-[#F3ECE2] dark:hover:bg-zinc-800 text-xs font-semibold text-[#2A221E] dark:text-zinc-200 disabled:opacity-40 transition-colors cursor-pointer"
              >
                <CloudDownload className="w-4 h-4" />
                <span>Restore from GitHub</span>
              </button>
            </div>

            <button
              type="button"
              disabled={!canGitHubWrite || isSyncing}
              onClick={() => onPushGitHubSync(true)}
              className="w-full min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-amber-700/30 dark:border-amber-500/30 bg-amber-50/60 dark:bg-amber-500/10 hover:bg-amber-100/70 dark:hover:bg-amber-500/15 text-xs font-medium text-amber-900 dark:text-amber-300 disabled:opacity-40 transition-colors cursor-pointer"
            >
              <History className="w-4 h-4" />
              <span>Save Timestamped Snapshot to backups/ Folder</span>
            </button>

            {!canGitHubWrite && (
              <p className="text-xs text-[#7A6B5E] dark:text-zinc-400">
                To push encrypted sync files to your GitHub repo, add your Fine-Grained Token in{' '}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenAdmin();
                  }}
                  className="text-amber-700 dark:text-amber-400 underline underline-offset-2 font-medium cursor-pointer"
                >
                  Admin Studio
                </button>
                .
              </p>
            )}
          </div>

          {/* Portable Encrypted File Backup (Works Even Without a Token) */}
          <div className="pt-4 border-t border-[#ECE4D9] dark:border-zinc-800 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#3B3029] dark:text-zinc-200">
              <FileKey2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
              <span>Portable Encrypted Backup File (.flipix.json)</span>
            </div>
            <p className="text-xs text-[#736458] dark:text-zinc-400 leading-relaxed">
              Export your reading progress, bookmarks, and tagged names as an AES-256 encrypted file to restore effortlessly on another phone or browser.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onExportEncryptedBackup}
                className="min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#DDD3C6] dark:border-zinc-700 hover:bg-[#F3ECE2] dark:hover:bg-zinc-800 text-xs font-medium text-[#2A221E] dark:text-zinc-200 transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Export Encrypted Backup</span>
              </button>

              <button
                type="button"
                disabled={importBusy}
                onClick={() => fileInputRef.current?.click()}
                className="min-h-[44px] flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-[#DDD3C6] dark:border-zinc-700 hover:bg-[#F3ECE2] dark:hover:bg-zinc-800 text-xs font-medium text-[#2A221E] dark:text-zinc-200 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>{importBusy ? 'Restoring...' : 'Import Backup File'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

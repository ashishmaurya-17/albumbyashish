import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  Info,
  Lock,
  Maximize,
  Minimize,
  Moon,
  Share2,
  Sun,
  UploadCloud,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { AdminStudioModal } from './components/AdminStudioModal';
import { AmbientBotanicalCanvas } from './components/BotanicalDecor';
import { CloudBackupModal } from './components/CloudBackupModal';
import { Flipbook3D } from './components/Flipbook3D';
import { InsightsDashboard } from './components/InsightsDashboard';
import { LockScreen } from './components/LockScreen';
import { PhotoTagDownloadModal } from './components/PhotoTagDownloadModal';
import { ShareModal } from './components/ShareModal';
import type {
  ActivityEvent,
  EncryptedVault,
  GuestCheckIn,
  PhotoItem,
  PhotoTag,
  RepoConfig,
  ToastItem,
  UserProgressSyncPayload,
  VaultPayload,
} from './types/flipix';
import { decryptPayload, encryptPayload } from './utils/crypto';
import {
  STORAGE_KEYS,
  buildRawPhotoUrl,
  detectGitHubRepo,
  fetchEncryptedJsonFromGitHub,
  uploadFileToGitHub,
  uploadJsonToGitHub,
} from './utils/githubApi';
import { createSampleBotanicalAlbum } from './utils/sampleAlbum';

const SYNC_FILE_PATH = 'sync/progress-vault.json';

export default function App() {
  // Theme State (Dark/Light)
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.THEME) !== 'light';
    } catch {
      return true;
    }
  });

  // Scroll position for botanical parallax & scroll progress ribbon
  const [scrollY, setScrollY] = useState(0);
  const [scrollProgress, setScrollProgress] = useState(0);

  // GitHub Repo & Auth State
  const [repoConfig, setRepoConfig] = useState<RepoConfig>(() => detectGitHubRepo());
  const [pat, setPat] = useState<string>(() => localStorage.getItem(STORAGE_KEYS.ADMIN_PAT) || '');
  const [passcode, setPasscode] = useState<string>('');
  const [isUnlocked, setIsUnlocked] = useState(false);
  const [isSampleMode, setIsSampleMode] = useState(false);

  // Lock Screen Feedback
  const [unlockError, setUnlockError] = useState('');
  const [isUnlocking, setIsUnlocking] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);

  // Album Content
  const [albumTitle, setAlbumTitle] = useState('FlipiX Memory Book');
  const [photos, setPhotos] = useState<PhotoItem[]>([]);
  const [currentLeaf, setCurrentLeaf] = useState(0);

  // User Identity, Tags, Progress & Real-Time Activity
  const [viewerName, setViewerName] = useState<string>(
    () => localStorage.getItem(STORAGE_KEYS.VIEWER_NAME) || ''
  );
  const [photoTags, setPhotoTags] = useState<Record<string, PhotoTag[]>>({});
  const [viewedPhotoIds, setViewedPhotoIds] = useState<string[]>([]);
  const [photoViewCounts, setPhotoViewCounts] = useState<Record<string, number>>({});
  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>([]);
  const [guestbook, setGuestbook] = useState<GuestCheckIn[]>([]);
  const [activityLog, setActivityLog] = useState<ActivityEvent[]>([]);
  const [highlightedPerson, setHighlightedPerson] = useState<string | null>(null);

  // Cloud Sync State
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [pendingChanges, setPendingChanges] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  // Modals & Fullscreen
  const [adminOpen, setAdminOpen] = useState(false);
  const [backupOpen, setBackupOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [sharePhoto, setSharePhoto] = useState<PhotoItem | null>(null);
  const [inspectTarget, setInspectTarget] = useState<{
    photo: PhotoItem;
    mode: 'tag' | 'download';
  } | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Toasts & Screen Reader Live Announcer
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [srAnnouncement, setSrAnnouncement] = useState('');

  const repoStorageKey = useMemo(() => {
    if (isSampleMode) return `${STORAGE_KEYS.PROGRESS_PREFIX}sample`;
    return `${STORAGE_KEYS.PROGRESS_PREFIX}${repoConfig.owner || 'local'}_${repoConfig.repo || 'vault'}`;
  }, [isSampleMode, repoConfig.owner, repoConfig.repo]);

  const showToast = useCallback(
    (message: string, type: ToastItem['type'] = 'info') => {
      const id = `t_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      setSrAnnouncement(message);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem(STORAGE_KEYS.THEME, 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem(STORAGE_KEYS.THEME, 'light');
    }
  }, [isDark]);

  // Passive scroll listener for parallax + progress ribbon
  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const y = window.scrollY;
        const maxScroll = Math.max(
          document.documentElement.scrollHeight - window.innerHeight,
          1
        );
        setScrollY(y);
        setScrollProgress(Math.min(100, Math.round((y / maxScroll) * 100)));
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Fullscreen change listener
  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  // Record collaborative activity helper
  const pushActivity = useCallback(
    (
      type: ActivityEvent['type'],
      detail: string,
      actorOverride?: string,
      photoId?: string
    ) => {
      const actor = (actorOverride || viewerName || 'Guest').trim();
      const evt: ActivityEvent = {
        id: `ev_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        type,
        actor,
        detail,
        photoId,
        timestamp: new Date().toISOString(),
      };
      setActivityLog((prev) => [evt, ...prev].slice(0, 40));
    },
    [viewerName]
  );

  // Persist user progress & tags locally on every change
  useEffect(() => {
    if (!isUnlocked) return;
    const payload: UserProgressSyncPayload = {
      version: 1,
      updatedAt: new Date().toISOString(),
      repoKey: repoStorageKey,
      viewerName,
      lastLeaf: currentLeaf,
      viewedPhotoIds,
      photoViewCounts,
      bookmarkedPhotoIds: bookmarkedIds,
      photoTags,
      guestbook,
      activityLog,
    };
    try {
      localStorage.setItem(repoStorageKey, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors cleanly
    }
  }, [
    isUnlocked,
    repoStorageKey,
    viewerName,
    currentLeaf,
    viewedPhotoIds,
    photoViewCounts,
    bookmarkedIds,
    photoTags,
    guestbook,
    activityLog,
  ]);

  // Apply hydrated progress payload safely (merging tags so nothing is lost)
  const hydrateProgress = useCallback(
    (saved: Partial<UserProgressSyncPayload>, basePhotos: PhotoItem[]) => {
      const mergedTags: Record<string, PhotoTag[]> = {};
      basePhotos.forEach((p) => {
        const vaultTags = p.tags || [];
        const savedTags = saved.photoTags?.[p.id] || [];
        const map = new Map<string, PhotoTag>();
        [...vaultTags, ...savedTags].forEach((t) => map.set(t.id, t));
        mergedTags[p.id] = Array.from(map.values());
      });

      setPhotoTags(mergedTags);
      if (saved.viewedPhotoIds) setViewedPhotoIds(saved.viewedPhotoIds);
      if (saved.photoViewCounts) setPhotoViewCounts(saved.photoViewCounts);
      if (saved.bookmarkedPhotoIds) setBookmarkedIds(saved.bookmarkedPhotoIds);
      if (saved.guestbook) setGuestbook(saved.guestbook);
      if (saved.activityLog) setActivityLog(saved.activityLog);
      if (saved.viewerName && !viewerName) setViewerName(saved.viewerName);
      if (typeof saved.lastLeaf === 'number') setCurrentLeaf(saved.lastLeaf);
    },
    [viewerName]
  );

  // Track which photos are visible on a given leaf spread & log views in real time
  const totalLeaves = useMemo(() => {
    if (photos.length === 0) return 1;
    let count = 1 + Math.ceil(Math.max(0, photos.length - 1) / 2);
    if (photos.length % 2 === 0) count += 1;
    return count;
  }, [photos.length]);

  const handleFlipToLeaf = useCallback(
    (targetLeaf: number) => {
      const clamped = Math.max(0, Math.min(targetLeaf, totalLeaves));
      setCurrentLeaf(clamped);

      // Determine visible photos on this spread
      const visibleIndices: number[] = [];
      if (clamped > 0 && photos.length > 0) {
        const leftIdx = (clamped - 1) * 2;
        const rightIdx = leftIdx + 1;
        if (leftIdx < photos.length) visibleIndices.push(leftIdx);
        if (rightIdx < photos.length) visibleIndices.push(rightIdx);
      }

      if (visibleIndices.length > 0) {
        const visiblePhotos = visibleIndices.map((i) => photos[i]);
        setViewedPhotoIds((prev) => {
          const next = new Set(prev);
          visiblePhotos.forEach((p) => next.add(p.id));
          return Array.from(next);
        });
        setPhotoViewCounts((prev) => {
          const copy = { ...prev };
          visiblePhotos.forEach((p) => {
            copy[p.id] = (copy[p.id] || 0) + 1;
          });
          return copy;
        });
        setPendingChanges((c) => c + 1);

        const captions = visiblePhotos.map((p) => p.caption).join(' and ');
        setSrAnnouncement(`Opened spread ${clamped}: ${captions}`);
      } else if (clamped === 0) {
        setSrAnnouncement(`Closed to front cover of ${albumTitle}`);
      } else {
        setSrAnnouncement(`Reached back cover of ${albumTitle}`);
      }
    },
    [totalLeaves, photos, albumTitle]
  );

  // Keyboard Navigation
  useEffect(() => {
    if (!isUnlocked || adminOpen || backupOpen || shareOpen || inspectTarget) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'ArrowRight') handleFlipToLeaf(currentLeaf + 1);
      else if (e.key === 'ArrowLeft') handleFlipToLeaf(currentLeaf - 1);
      else if (e.key === 'Home') handleFlipToLeaf(0);
      else if (e.key === 'End') handleFlipToLeaf(totalLeaves);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isUnlocked,
    adminOpen,
    backupOpen,
    shareOpen,
    inspectTarget,
    currentLeaf,
    totalLeaves,
    handleFlipToLeaf,
  ]);

  // Save Repo Config
  const handleSaveRepoConfig = (config: RepoConfig) => {
    setRepoConfig(config);
    localStorage.setItem(STORAGE_KEYS.REPO_OWNER, config.owner);
    localStorage.setItem(STORAGE_KEYS.REPO_NAME, config.repo);
    localStorage.setItem(STORAGE_KEYS.REPO_BRANCH, config.branch);
    showToast(`GitHub target set to ${config.owner}/${config.repo}`, 'success');
  };

  // Unlock Real GitHub Vault
  const handleUnlockVault = async (enteredPasscode: string) => {
    setUnlockError('');
    setIsUnlocking(true);
    try {
      const { vault } = await fetchEncryptedJsonFromGitHub(
        repoConfig,
        'vault.json',
        pat || undefined
      );
      const decrypted = await decryptPayload<VaultPayload>(vault, enteredPasscode);

      const loadedPhotos: PhotoItem[] = (decrypted.photos || []).map((p) => ({
        ...p,
        url: buildRawPhotoUrl(repoConfig, p.path),
      }));

      setPasscode(enteredPasscode);
      setIsSampleMode(false);
      setAlbumTitle(decrypted.albumTitle || 'FlipiX Memory Book');
      setPhotos(loadedPhotos);

      // Hydrate from localStorage first, then attempt silent GitHub progress sync pull
      const key = `${STORAGE_KEYS.PROGRESS_PREFIX}${repoConfig.owner}_${repoConfig.repo}`;
      let localSaved: Partial<UserProgressSyncPayload> = {};
      try {
        const raw = localStorage.getItem(key);
        if (raw) localSaved = JSON.parse(raw);
      } catch {
        // Ignore invalid local cache
      }

      if (decrypted.guestbook && (!localSaved.guestbook || localSaved.guestbook.length === 0)) {
        localSaved.guestbook = decrypted.guestbook;
      }

      hydrateProgress(localSaved, loadedPhotos);

      // Honor ?leaf= deep link if present
      const params = new URLSearchParams(window.location.search);
      const deepLeaf = parseInt(params.get('leaf') || '', 10);
      if (!Number.isNaN(deepLeaf) && deepLeaf >= 0) {
        setCurrentLeaf(deepLeaf);
      }

      setIsUnlocked(true);
      showToast('Album decrypted and unlocked from GitHub!', 'success');

      // Silently try to merge encrypted cloud progress if present in repo
      try {
        const { vault: syncVault } = await fetchEncryptedJsonFromGitHub(
          repoConfig,
          SYNC_FILE_PATH,
          pat || undefined
        );
        const cloudSync = await decryptPayload<UserProgressSyncPayload>(
          syncVault,
          enteredPasscode
        );
        hydrateProgress(cloudSync, loadedPhotos);
        setLastSyncedAt(cloudSync.updatedAt);
      } catch {
        // sync/progress-vault.json is optional until first cloud sync
      }
    } catch (err: unknown) {
      const error = err as Error;
      if (error.message === 'VAULT_NOT_FOUND') {
        setUnlockError(
          'No vault.json found in this repository yet. Open Admin above to publish your album.'
        );
      } else if (error.name === 'OperationError') {
        setUnlockError('Incorrect passcode. Decryption failed.');
      } else {
        setUnlockError(error.message || 'Unable to decrypt vault.');
      }
      setShakeKey((k) => k + 1);
    } finally {
      setIsUnlocking(false);
    }
  };

  // Open Interactive Botanical Sample Album
  const handleOpenSampleAlbum = () => {
    const sample = createSampleBotanicalAlbum();
    setIsSampleMode(true);
    setPasscode('sample-botanical-key');
    setAlbumTitle(sample.albumTitle);
    setPhotos(sample.photos);

    let localSaved: Partial<UserProgressSyncPayload> = {};
    try {
      const raw = localStorage.getItem(`${STORAGE_KEYS.PROGRESS_PREFIX}sample`);
      if (raw) localSaved = JSON.parse(raw);
    } catch {
      // ignore
    }

    if (!localSaved.photoViewCounts) {
      localSaved.photoViewCounts = {
        sample_1: 3,
        sample_2: 2,
        sample_3: 2,
        sample_4: 1,
      };
      localSaved.viewedPhotoIds = ['sample_1', 'sample_2'];
    }
    if (!localSaved.guestbook || localSaved.guestbook.length === 0) {
      localSaved.guestbook = [
        {
          id: 'g_maya',
          name: 'Maya',
          joinedAt: new Date(Date.now() - 86400_000).toISOString(),
          pagesViewed: 6,
          tagsAdded: 2,
        },
        {
          id: 'g_aarav',
          name: 'Aarav',
          joinedAt: new Date(Date.now() - 43200_000).toISOString(),
          pagesViewed: 4,
          tagsAdded: 2,
        },
      ];
    }
    if (!localSaved.activityLog || localSaved.activityLog.length === 0) {
      localSaved.activityLog = [
        {
          id: 'ev_init_1',
          type: 'tag',
          actor: 'Maya',
          detail: 'Tagged Maya & Liam in Morning Dew in the Rose Conservatory',
          timestamp: new Date(Date.now() - 7200_000).toISOString(),
        },
        {
          id: 'ev_init_2',
          type: 'sync',
          actor: 'Vault',
          detail: 'Encrypted botanical archive ready for GitHub sync',
          timestamp: new Date(Date.now() - 3600_000).toISOString(),
        },
      ];
    }

    hydrateProgress(localSaved, sample.photos);
    setCurrentLeaf(0);
    setIsUnlocked(true);
    showToast('Opened interactive Botanical Sample Album. Connect GitHub in Admin Studio anytime.', 'info');
  };

  const handleLockVault = () => {
    setIsUnlocked(false);
    setPasscode('');
    setHighlightedPerson(null);
    showToast('Album locked securely.', 'info');
  };

  // Person Identification & Tagging Handlers
  const handleSaveViewerName = (name: string) => {
    const cleaned = name.trim();
    if (!cleaned) return;
    setViewerName(cleaned);
    localStorage.setItem(STORAGE_KEYS.VIEWER_NAME, cleaned);

    setGuestbook((prev) => {
      const idx = prev.findIndex((g) => g.name.toLowerCase() === cleaned.toLowerCase());
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = {
          ...copy[idx],
          pagesViewed: Math.max(copy[idx].pagesViewed, viewedPhotoIds.length),
        };
        return copy;
      }
      return [
        {
          id: `g_${Date.now()}`,
          name: cleaned,
          joinedAt: new Date().toISOString(),
          pagesViewed: viewedPhotoIds.length,
          tagsAdded: 0,
        },
        ...prev,
      ];
    });
  };

  const handleAddTag = (
    photoId: string,
    tagData: Omit<PhotoTag, 'id' | 'taggedAt'>
  ) => {
    const newTag: PhotoTag = {
      ...tagData,
      id: `tag_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      taggedAt: new Date().toISOString(),
    };

    setPhotoTags((prev) => ({
      ...prev,
      [photoId]: [...(prev[photoId] || []), newTag],
    }));

    const photo = photos.find((p) => p.id === photoId);
    pushActivity(
      'tag',
      `Tagged ${newTag.name} in "${photo?.caption || 'photo'}"`,
      tagData.isSelf ? newTag.name : viewerName || 'Guest',
      photoId
    );

    // Increment guestbook tag count
    setGuestbook((prev) => {
      const actorName = (tagData.isSelf ? newTag.name : viewerName || newTag.name).trim();
      const idx = prev.findIndex((g) => g.name.toLowerCase() === actorName.toLowerCase());
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], tagsAdded: copy[idx].tagsAdded + 1 };
        return copy;
      }
      return [
        {
          id: `g_${Date.now()}`,
          name: actorName,
          joinedAt: new Date().toISOString(),
          pagesViewed: viewedPhotoIds.length,
          tagsAdded: 1,
        },
        ...prev,
      ];
    });

    setPendingChanges((c) => c + 1);
    showToast(`Tagged ${newTag.name} in "${photo?.caption || 'this memory'}"`, 'success');
  };

  const handleRemoveTag = (photoId: string, tagId: string) => {
    setPhotoTags((prev) => ({
      ...prev,
      [photoId]: (prev[photoId] || []).filter((t) => t.id !== tagId),
    }));
    setPendingChanges((c) => c + 1);
    showToast('Name tag removed.', 'info');
  };

  const handleToggleBookmark = (photoId: string) => {
    const photo = photos.find((p) => p.id === photoId);
    const exists = bookmarkedIds.includes(photoId);
    setBookmarkedIds((prev) =>
      exists ? prev.filter((id) => id !== photoId) : [...prev, photoId]
    );
    setPendingChanges((c) => c + 1);
    showToast(
      exists
        ? `Removed bookmark on "${photo?.caption || 'photo'}"`
        : `Bookmarked "${photo?.caption || 'photo'}"`,
      'info'
    );
  };

  const handleRecordDownload = (photo: PhotoItem, format: 'original' | 'keepsake') => {
    pushActivity(
      'download',
      `Downloaded ${format === 'keepsake' ? 'Botanical Card' : 'Original Photo'} of "${photo.caption}"`,
      viewerName || 'Guest',
      photo.id
    );
    setPendingChanges((c) => c + 1);
    showToast(
      `Downloaded ${format === 'keepsake' ? 'Botanical Keepsake Card' : 'original photo'}!`,
      'success'
    );
  };

  const handleCheckIn = (name: string) => {
    handleSaveViewerName(name);
    pushActivity('view', `Checked into "${albumTitle}"`, name);
    setPendingChanges((c) => c + 1);
    showToast(`Welcome to the album, ${name}!`, 'success');
  };

  const handleRecordShare = (channel: string) => {
    pushActivity('share', `Shared album via ${channel}`, viewerName || 'Guest');
    setPendingChanges((c) => c + 1);
    showToast(`Shared album link via ${channel}.`, 'success');
  };

  // Cloud Backup & GitHub Sync Handlers
  const buildCurrentSyncPayload = (): UserProgressSyncPayload => ({
    version: 1,
    updatedAt: new Date().toISOString(),
    repoKey: repoStorageKey,
    viewerName,
    lastLeaf: currentLeaf,
    viewedPhotoIds,
    photoViewCounts,
    bookmarkedPhotoIds: bookmarkedIds,
    photoTags,
    guestbook,
    activityLog,
  });

  const handlePushGitHubSync = async (createSnapshot: boolean) => {
    if (!repoConfig.owner || !repoConfig.repo || !pat) {
      showToast('Configure your GitHub repository & token in Admin Studio first.', 'warning');
      return;
    }
    if (!passcode) {
      showToast('Passcode required to encrypt cloud sync.', 'warning');
      return;
    }

    setIsSyncing(true);
    try {
      const payload = buildCurrentSyncPayload();
      const encrypted = await encryptPayload(payload, passcode);
      const targetPath = createSnapshot
        ? `backups/flipix-backup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`
        : SYNC_FILE_PATH;

      await uploadJsonToGitHub(
        repoConfig,
        pat,
        targetPath,
        encrypted,
        createSnapshot
          ? `FlipiX: Encrypted cloud backup snapshot`
          : `FlipiX: Sync encrypted progress & tags`
      );

      setLastSyncedAt(payload.updatedAt);
      setPendingChanges(0);
      pushActivity(
        'sync',
        createSnapshot
          ? 'Saved encrypted snapshot to GitHub backups/'
          : 'Synchronized progress & tags to GitHub repo'
      );
      showToast(
        createSnapshot
          ? 'Encrypted snapshot committed to GitHub backups/!'
          : 'Progress & name tags synced securely to GitHub!',
        'success'
      );
    } catch (err: unknown) {
      const error = err as Error;
      showToast(`Cloud sync failed: ${error.message}`, 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  const handlePullGitHubSync = async () => {
    if (!repoConfig.owner || !repoConfig.repo || !passcode) {
      showToast('Unlock a GitHub-backed album first to restore cloud sync.', 'warning');
      return;
    }
    setIsSyncing(true);
    try {
      const { vault } = await fetchEncryptedJsonFromGitHub(
        repoConfig,
        SYNC_FILE_PATH,
        pat || undefined
      );
      const restored = await decryptPayload<UserProgressSyncPayload>(vault, passcode);
      hydrateProgress(restored, photos);
      setLastSyncedAt(restored.updatedAt);
      setPendingChanges(0);
      showToast('Restored synchronized progress & person tags from GitHub!', 'success');
    } catch (err: unknown) {
      const error = err as Error;
      showToast(
        error.message === 'VAULT_NOT_FOUND'
          ? 'No cloud sync file exists in this repo yet—push your first sync!'
          : `Restore failed: ${error.message}`,
        'warning'
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportEncryptedBackup = async () => {
    const key = passcode || 'flipix-local-backup';
    const encrypted = await encryptPayload(buildCurrentSyncPayload(), key);
    const blob = new Blob([JSON.stringify(encrypted, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `flipix-backup-${new Date().toISOString().slice(0, 10)}.flipix.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    pushActivity('sync', 'Exported AES-256 encrypted backup file');
    showToast('Encrypted backup file downloaded!', 'success');
  };

  const handleImportEncryptedBackup = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as EncryptedVault;
      const key = passcode || 'flipix-local-backup';
      const restored = await decryptPayload<UserProgressSyncPayload>(parsed, key);
      hydrateProgress(restored, photos);
      setLastSyncedAt(restored.updatedAt);
      setPendingChanges(0);
      showToast('Progress & person tags restored from encrypted backup file!', 'success');
    } catch {
      showToast('Could not decrypt backup file. Ensure it matches this album passcode.', 'error');
    }
  };

  // Admin Studio: Load Existing Vault & Publish to GitHub
  const handleAdminLoadExisting = async (
    config: RepoConfig,
    token: string,
    enteredPasscode: string
  ) => {
    try {
      showToast('Fetching vault.json from GitHub...', 'info');
      const { vault } = await fetchEncryptedJsonFromGitHub(
        config,
        'vault.json',
        token || undefined
      );
      const decrypted = await decryptPayload<VaultPayload>(vault, enteredPasscode);
      const loadedPhotos: PhotoItem[] = (decrypted.photos || []).map((p) => ({
        ...p,
        url: buildRawPhotoUrl(config, p.path),
      }));

      setRepoConfig(config);
      if (token) setPat(token);
      setPasscode(enteredPasscode);
      setAlbumTitle(decrypted.albumTitle || 'FlipiX Memory Book');
      setPhotos(loadedPhotos);
      hydrateProgress({ guestbook: decrypted.guestbook }, loadedPhotos);
      showToast(`Loaded ${loadedPhotos.length} photos from GitHub!`, 'success');
      return { albumTitle: decrypted.albumTitle || 'FlipiX Memory Book', photos: loadedPhotos };
    } catch (err: unknown) {
      const error = err as Error;
      showToast(
        error.message === 'VAULT_NOT_FOUND'
          ? 'No existing vault.json found — ready to publish a new one!'
          : error.message,
        'warning'
      );
      return null;
    }
  };

  const handleAdminPublishVault = async ({
    config,
    pat: token,
    albumTitle: nextTitle,
    passcode: nextPasscode,
    photos: nextPhotos,
    onProgress,
  }: {
    config: RepoConfig;
    pat: string;
    albumTitle: string;
    passcode: string;
    photos: PhotoItem[];
    onProgress: (pct: number, status: string) => void;
  }) => {
    // Persist repo & PAT locally
    setRepoConfig(config);
    setPat(token);
    localStorage.setItem(STORAGE_KEYS.REPO_OWNER, config.owner);
    localStorage.setItem(STORAGE_KEYS.REPO_NAME, config.repo);
    localStorage.setItem(STORAGE_KEYS.REPO_BRANCH, config.branch);
    localStorage.setItem(STORAGE_KEYS.ADMIN_PAT, token);

    const pendingPhotos = nextPhotos.filter((p) => p.pendingBase64);
    const totalSteps = pendingPhotos.length + 1;
    let completed = 0;

    const committedPhotos: PhotoItem[] = [];
    for (const photo of nextPhotos) {
      if (photo.pendingBase64) {
        const pct = Math.round((completed / totalSteps) * 100);
        onProgress(pct, `Uploading ${photo.path}...`);
        await uploadFileToGitHub(
          config,
          token,
          photo.path,
          photo.pendingBase64,
          `FlipiX: Add photo ${photo.path}`
        );
        completed++;
        committedPhotos.push({
          ...photo,
          pendingBase64: undefined,
          url: buildRawPhotoUrl(config, photo.path),
        });
      } else {
        committedPhotos.push(photo);
      }
    }

    onProgress(90, 'Encrypting & committing vault.json...');

    const cleanManifest: VaultPayload = {
      albumTitle: nextTitle,
      photos: committedPhotos.map((p) => ({
        id: p.id,
        path: p.path,
        caption: p.caption,
        takenAt: p.takenAt,
        tags: photoTags[p.id] ?? p.tags ?? [],
      })),
      guestbook,
    };

    const encryptedVault = await encryptPayload(cleanManifest, nextPasscode);
    await uploadJsonToGitHub(
      config,
      token,
      'vault.json',
      encryptedVault,
      'FlipiX: Update encrypted photo vault'
    );

    onProgress(100, 'Published to GitHub!');

    setAlbumTitle(nextTitle);
    setPasscode(nextPasscode);
    setPhotos(committedPhotos);
    setIsSampleMode(false);
    setIsUnlocked(true);
    setAdminOpen(false);
    setLastSyncedAt(new Date().toISOString());
    setPendingChanges(0);
    showToast('Published to GitHub! Visitors can unlock with your passcode.', 'success');
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const jumpToPhotoIndex = (photoIndex: number) => {
    const targetLeaf = Math.floor((photoIndex + 2) / 2);
    handleFlipToLeaf(targetLeaf);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen flex flex-col">
      {/* Screen-Reader Skip Link & Live Announcer */}
      <a
        href="#flipbook-arena"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[90] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-amber-600 focus:text-white focus:text-sm focus:font-semibold"
      >
        Skip to 3D Photo Album
      </a>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {srAnnouncement}
      </div>

      {/* Scroll & Touch-Reactive Botanical Atmosphere */}
      <AmbientBotanicalCanvas scrollY={scrollY} />

      {/* Toast Notification Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[80] flex flex-col gap-2 pointer-events-none max-w-sm w-[calc(100%-2rem)] sm:w-full"
      >
        {toasts.map((toast) => {
          const Icon =
            toast.type === 'success'
              ? CheckCircle2
              : toast.type === 'warning'
              ? AlertCircle
              : toast.type === 'error'
              ? XCircle
              : Info;
          const borderTone =
            toast.type === 'success'
              ? 'border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
              : toast.type === 'warning'
              ? 'border-amber-500/40 text-amber-900 dark:text-amber-300'
              : toast.type === 'error'
              ? 'border-rose-500/40 text-rose-800 dark:text-rose-300'
              : 'border-[#DDD3C6] dark:border-zinc-700 text-[#1F1A18] dark:text-zinc-100';

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-white/95 dark:bg-[#17141D]/95 border shadow-xl backdrop-blur-md text-xs sm:text-sm animate-scale-in ${borderTone}`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="flex-1">{toast.message}</span>
            </div>
          );
        })}
      </div>

      {/* 1. LOCK SCREEN OR 2. MAIN FLIPBOOK WORKSPACE */}
      {!isUnlocked ? (
        <LockScreen
          repoConfig={repoConfig}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          onSaveRepoConfig={handleSaveRepoConfig}
          onUnlock={handleUnlockVault}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenSampleAlbum={handleOpenSampleAlbum}
          unlockError={unlockError}
          isUnlocking={isUnlocking}
          shakeKey={shakeKey}
        />
      ) : (
        <div className="relative z-10 flex flex-col min-h-screen">
          {/* Clean 3-Zone Top Bar Contract (Compact <= 56px for Mobile 15% Sticky Cap) */}
          <header className="sticky top-0 z-30 bg-[#FAF8F5]/88 dark:bg-[#0A090C]/88 backdrop-blur-md border-b border-[#E6DDD1] dark:border-zinc-800/80">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
              {/* Zone 1: Single-line Brand Wordmark */}
              <a
                href="#flipbook-arena"
                className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#1F1A18] dark:text-white whitespace-nowrap shrink-0"
              >
                FlipiX
              </a>

              {/* Zone 2: Clean Single-Line Text Nav Links */}
              <nav
                aria-label="Primary album navigation"
                className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5E5147] dark:text-zinc-400"
              >
                <a
                  href="#flipbook-arena"
                  className="hover:text-[#1F1A18] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Flipbook
                </a>
                <a
                  href="#album-insights"
                  className="hover:text-[#1F1A18] dark:hover:text-white transition-colors whitespace-nowrap shrink-0"
                >
                  Insights
                </a>
                <button
                  type="button"
                  onClick={() => setBackupOpen(true)}
                  className="hover:text-[#1F1A18] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cloud Sync
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSharePhoto(null);
                    setShareOpen(true);
                  }}
                  className="hover:text-[#1F1A18] dark:hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Share
                </button>
              </nav>

              {/* Zone 3: Single Primary Action */}
              <div className="flex items-center shrink-0">
                <button
                  type="button"
                  onClick={handleLockVault}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#1F1A18] hover:bg-[#352C28] dark:bg-zinc-100 dark:hover:bg-white text-white dark:text-zinc-950 text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Lock</span>
                </button>
              </div>
            </div>

            {/* Subtle Scroll-Reactive Botanical Progress Hairline */}
            <div
              aria-hidden="true"
              className="h-[2px] w-full bg-transparent overflow-hidden"
            >
              <div
                className="h-full bg-gradient-to-r from-amber-600 via-rose-500 to-amber-500 transition-transform duration-150 origin-left"
                style={{ transform: `scaleX(${scrollProgress / 100})` }}
              />
            </div>
          </header>

          {/* Workspace Studio Toolbar (Below Header — Houses Album Metadata & Secondary Actions) */}
          <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-4 pb-2 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-serif text-lg sm:text-xl font-semibold text-[#1F1A18] dark:text-white truncate">
                {albumTitle}
              </h1>
              <p className="text-xs text-[#736458] dark:text-zinc-400 flex flex-wrap items-center gap-1.5 tabular-nums">
                <span>{photos.length} Photos</span>
                <span aria-hidden="true">·</span>
                <span>
                  {isSampleMode
                    ? 'Botanical Sample Mode'
                    : `${repoConfig.owner}/${repoConfig.repo}`}
                </span>
                {viewerName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Viewing as {viewerName}</span>
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center flex-wrap gap-1.5 sm:gap-2">
              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
                title={isDark ? 'Light Mode' : 'Dark Mode'}
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border border-[#E5DCD0] dark:border-zinc-800 bg-white/85 dark:bg-[#141218] text-[#4B3F37] dark:text-zinc-300 hover:border-amber-600/50 transition-colors cursor-pointer"
              >
                {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setBackupOpen(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5DCD0] dark:border-zinc-800 bg-white/85 dark:bg-[#141218] hover:border-amber-600/50 text-xs font-medium text-[#2A221E] dark:text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Cloud className="w-4 h-4 text-amber-700 dark:text-amber-400" />
                <span className="hidden xs:inline sm:inline">Backup</span>
                {pendingChanges > 0 && (
                  <span className="font-mono text-[11px] text-amber-700 dark:text-amber-300 tabular-nums">
                    ({pendingChanges})
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setSharePhoto(null);
                  setShareOpen(true);
                }}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E5DCD0] dark:border-zinc-800 bg-white/85 dark:bg-[#141218] hover:border-amber-600/50 text-xs font-medium text-[#2A221E] dark:text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-rose-600 dark:text-rose-400" />
                <span className="hidden sm:inline">Share</span>
              </button>

              <button
                type="button"
                onClick={() => setAdminOpen(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-700/30 dark:border-amber-500/30 bg-amber-50/75 dark:bg-amber-500/10 hover:bg-amber-100/80 dark:hover:bg-amber-500/20 text-xs font-semibold text-amber-900 dark:text-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UploadCloud className="w-4 h-4" />
                <span>Admin Studio</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#E5DCD0] dark:border-zinc-800 bg-white/85 dark:bg-[#141218] text-[#4B3F37] dark:text-zinc-300 hover:border-amber-600/50 transition-colors cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize className="w-4 h-4" />
                ) : (
                  <Maximize className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Gentle Self-Identification Prompt Bar (if viewer hasn't identified themselves yet) */}
          {!viewerName && (
            <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-4 py-3 rounded-2xl bg-white/80 dark:bg-[#141219]/85 border border-[#E6DDD1] dark:border-zinc-800/90 text-xs">
                <div className="flex items-center gap-2 text-[#4B3F37] dark:text-zinc-300">
                  <UserCheck className="w-4 h-4 text-amber-700 dark:text-amber-400 shrink-0" />
                  <span>
                    Visiting this album? Identify yourself to tag photos with one tap and appear in collaborative tracking.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSharePhoto(null);
                    setShareOpen(true);
                  }}
                  className="self-start sm:self-auto min-h-[36px] px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 dark:bg-amber-500 dark:hover:bg-amber-400 text-white dark:text-zinc-950 font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  Identify Myself
                </button>
              </div>
            </div>
          )}

          {/* Main Interactive 3D Flipbook Arena */}
          <main
            id="flipbook-arena"
            className="flex-1 flex flex-col items-center px-3 sm:px-6 pt-4 pb-8"
          >
            <Flipbook3D
              albumTitle={albumTitle}
              photos={photos}
              currentLeaf={currentLeaf}
              photoTags={photoTags}
              bookmarkedIds={bookmarkedIds}
              highlightedPerson={highlightedPerson}
              onFlipToLeaf={handleFlipToLeaf}
              onInspectPhoto={(photo, mode) => setInspectTarget({ photo, mode })}
              onToggleBookmark={handleToggleBookmark}
              onSharePhoto={(photo) => {
                setSharePhoto(photo);
                setShareOpen(true);
              }}
            />

            {/* Real-Time Data Visualization & Collaborative Activity */}
            <InsightsDashboard
              photos={photos}
              photoTags={photoTags}
              viewedPhotoIds={viewedPhotoIds}
              photoViewCounts={photoViewCounts}
              bookmarkedIds={bookmarkedIds}
              activityLog={activityLog}
              highlightedPerson={highlightedPerson}
              onSelectPersonFilter={setHighlightedPerson}
              onJumpToPhotoIndex={jumpToPhotoIndex}
            />
          </main>

          {/* Quiet Editorial Footer */}
          <footer className="border-t border-[#E6DDD1] dark:border-zinc-800/80 py-6 px-4 text-center text-xs text-[#7C6D60] dark:text-zinc-500">
            <p>
              FlipiX 3D Photo Vault · Client-Side AES-256-GCM Encryption · Hosted &amp; Stored on GitHub
            </p>
          </footer>
        </div>
      )}

      {/* MODALS */}
      <PhotoTagDownloadModal
        photo={inspectTarget?.photo || null}
        initialMode={inspectTarget?.mode || 'tag'}
        albumTitle={albumTitle}
        tags={
          inspectTarget
            ? photoTags[inspectTarget.photo.id] ?? inspectTarget.photo.tags ?? []
            : []
        }
        viewerName={viewerName}
        onClose={() => setInspectTarget(null)}
        onSaveViewerName={handleSaveViewerName}
        onAddTag={handleAddTag}
        onRemoveTag={handleRemoveTag}
        onRecordDownload={handleRecordDownload}
      />

      <ShareModal
        isOpen={shareOpen}
        albumTitle={albumTitle}
        repoConfig={repoConfig}
        currentLeaf={currentLeaf}
        focusedPhoto={sharePhoto}
        viewerName={viewerName}
        guestbook={guestbook}
        onClose={() => setShareOpen(false)}
        onCheckIn={handleCheckIn}
        onRecordShare={handleRecordShare}
      />

      <CloudBackupModal
        isOpen={backupOpen}
        repoConfig={repoConfig}
        hasPat={Boolean(pat)}
        isSampleMode={isSampleMode}
        lastSyncedAt={lastSyncedAt}
        pendingChanges={pendingChanges}
        isSyncing={isSyncing}
        onClose={() => setBackupOpen(false)}
        onPushGitHubSync={handlePushGitHubSync}
        onPullGitHubSync={handlePullGitHubSync}
        onExportEncryptedBackup={handleExportEncryptedBackup}
        onImportEncryptedBackup={handleImportEncryptedBackup}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <AdminStudioModal
        isOpen={adminOpen}
        repoConfig={repoConfig}
        pat={pat}
        albumTitle={albumTitle}
        passcode={passcode}
        photos={photos}
        photoTags={photoTags}
        onClose={() => setAdminOpen(false)}
        onLoadExistingVault={handleAdminLoadExisting}
        onPublishVault={handleAdminPublishVault}
        onToast={showToast}
      />
    </div>
  );
}

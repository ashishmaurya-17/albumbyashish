import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Cloud,
  Flower2,
  Info,
  Lock,
  Maximize,
  Minimize,
  Share2,
  X,
  XCircle,
} from 'lucide-react';
import { AdminStudioModal } from './components/AdminStudioModal';
import { AmbientBotanicalCanvas, BotanicalGarland, BotanicalSprigDivider } from './components/BotanicalDecor';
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
import { bytesToBase64, decryptPayload, encryptPayload } from './utils/crypto';
import {
  STORAGE_KEYS,
  buildRawPhotoUrl,
  detectGitHubRepo,
  fetchEncryptedJsonFromGitHub,
  publishFilesBatchToGitHub,
  uploadJsonToGitHub,
} from './utils/githubApi';
import { createSampleBotanicalAlbum } from './utils/sampleAlbum';

const SYNC_FILE_PATH = 'sync/progress-vault.json';

export default function App() {
  // Zero-rerender scroll progress ribbon ref + petal animation pause toggle
  const scrollBarRef = useRef<HTMLDivElement>(null);
  const [petalsPaused, setPetalsPaused] = useState(false);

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
  const [albumTitle, setAlbumTitle] = useState('Rupa and Ravi');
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
  const [insightsOpen, setInsightsOpen] = useState(false);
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

  // Ensure light-only royal ivory theme (remove any leftover dark class)
  useEffect(() => {
    document.documentElement.classList.remove('dark');
  }, []);

  // Zero-rerender passive scroll listener updating only the 2px hairline DOM transform
  useEffect(() => {
    let rafId = 0;
    const onScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const el = scrollBarRef.current;
        if (!el) return;
        const maxScroll = Math.max(
          document.documentElement.scrollHeight - window.innerHeight,
          1
        );
        const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
        el.style.transform = `scaleX(${ratio})`;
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
    if (!isUnlocked || adminOpen || backupOpen || shareOpen || insightsOpen || inspectTarget) return;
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
    insightsOpen,
    inspectTarget,
    currentLeaf,
    totalLeaves,
    handleFlipToLeaf,
  ]);

  // Close Insights overlay on Escape
  useEffect(() => {
    if (!insightsOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setInsightsOpen(false);
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [insightsOpen]);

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
      setAlbumTitle(decrypted.albumTitle || 'Rupa and Ravi');
      setPhotos(loadedPhotos);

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

      const params = new URLSearchParams(window.location.search);
      const deepLeaf = parseInt(params.get('leaf') || '', 10);
      if (!Number.isNaN(deepLeaf) && deepLeaf >= 0) {
        setCurrentLeaf(deepLeaf);
      }

      setIsUnlocked(true);
      showToast('Album decrypted and unlocked from GitHub!', 'success');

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

  // Open Interactive Royal Floral Sample Album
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
          id: 'g_rupa',
          name: 'Rupa',
          joinedAt: new Date(Date.now() - 86400_000).toISOString(),
          pagesViewed: 6,
          tagsAdded: 3,
        },
        {
          id: 'g_ravi',
          name: 'Ravi',
          joinedAt: new Date(Date.now() - 43200_000).toISOString(),
          pagesViewed: 5,
          tagsAdded: 2,
        },
      ];
    }
    if (!localSaved.activityLog || localSaved.activityLog.length === 0) {
      localSaved.activityLog = [
        {
          id: 'ev_init_1',
          type: 'tag',
          actor: 'Rupa',
          detail: 'Tagged Rupa & Ravi in Morning Vows in the Rose Conservatory',
          timestamp: new Date(Date.now() - 7200_000).toISOString(),
        },
        {
          id: 'ev_init_2',
          type: 'sync',
          actor: 'Vault',
          detail: 'Royal floral keepsake archive ready for GitHub sync',
          timestamp: new Date(Date.now() - 3600_000).toISOString(),
        },
      ];
    }

    hydrateProgress(localSaved, sample.photos);
    setCurrentLeaf(0);
    setIsUnlocked(true);
    showToast('Opened Royal Floral Sample Album. Connect GitHub in Admin Studio anytime.', 'info');
  };

  const handleLockVault = () => {
    setIsUnlocked(false);
    setPasscode('');
    setHighlightedPerson(null);
    setInsightsOpen(false);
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
      `Downloaded ${format === 'keepsake' ? 'Royal Keepsake Card' : 'Original Photo'} of "${photo.caption}"`,
      viewerName || 'Guest',
      photo.id
    );
    setPendingChanges((c) => c + 1);
    showToast(
      `Downloaded ${format === 'keepsake' ? 'Royal Keepsake Card' : 'original photo'}!`,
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

  // Admin Studio: Load Existing Vault & Atomic Batch Publish to GitHub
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
      setAlbumTitle(decrypted.albumTitle || 'Rupa and Ravi');
      setPhotos(loadedPhotos);
      hydrateProgress({ guestbook: decrypted.guestbook }, loadedPhotos);
      showToast(`Loaded ${loadedPhotos.length} photos from GitHub!`, 'success');
      return { albumTitle: decrypted.albumTitle || 'Rupa and Ravi', photos: loadedPhotos };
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
    setRepoConfig(config);
    setPat(token);
    localStorage.setItem(STORAGE_KEYS.REPO_OWNER, config.owner);
    localStorage.setItem(STORAGE_KEYS.REPO_NAME, config.repo);
    localStorage.setItem(STORAGE_KEYS.REPO_BRANCH, config.branch);
    localStorage.setItem(STORAGE_KEYS.ADMIN_PAT, token);

    const committedPhotos: PhotoItem[] = nextPhotos.map((photo) =>
      photo.pendingBase64
        ? {
            ...photo,
            pendingBase64: undefined,
            url: buildRawPhotoUrl(config, photo.path),
          }
        : photo
    );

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
    const vaultBase64 = bytesToBase64(
      new TextEncoder().encode(JSON.stringify(encryptedVault, null, 2))
    );

    const batchFiles: Array<{ path: string; base64: string }> = [
      ...nextPhotos
        .filter((p) => Boolean(p.pendingBase64))
        .map((p) => ({ path: p.path, base64: p.pendingBase64 as string })),
      { path: 'vault.json', base64: vaultBase64 },
    ];

    const pendingCount = batchFiles.length - 1;
    await publishFilesBatchToGitHub(
      config,
      token,
      batchFiles,
      pendingCount > 0
        ? `FlipiX: Publish ${pendingCount} photo(s) and encrypted vault.json`
        : 'FlipiX: Update encrypted photo vault',
      onProgress
    );

    setAlbumTitle(nextTitle);
    setPasscode(nextPasscode);
    setPhotos(committedPhotos);
    setIsSampleMode(false);
    setIsUnlocked(true);
    setAdminOpen(false);
    setLastSyncedAt(new Date().toISOString());
    setPendingChanges(0);
    showToast(
      `Published ${committedPhotos.length} photo(s) to ${config.owner}/${config.repo}!`,
      'success'
    );
  };

  const handleTogglePetals = () => {
    setPetalsPaused((prev) => {
      const next = !prev;
      setSrAnnouncement(
        next ? 'Falling petal animations paused' : 'Falling petal animations resumed'
      );
      return next;
    });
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
    setInsightsOpen(false);
    handleFlipToLeaf(targetLeaf);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="relative min-h-screen flex flex-col bg-[#FDFBF7] text-[#231B18]">
      {/* Screen-Reader Skip Link & Live Announcer */}
      <a
        href="#flipbook-arena"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[90] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#B87D28] focus:text-white focus:text-sm focus:font-semibold"
      >
        Skip to 3D Photo Album
      </a>
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {srAnnouncement}
      </div>

      {/* Lush Watercolor Florals & Drifting Petals Atmosphere */}
      <AmbientBotanicalCanvas petalsPaused={petalsPaused} />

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
              ? 'border-[#B9D8BF] text-[#2E5E3A]'
              : toast.type === 'warning'
              ? 'border-[#E6CE9E] text-[#8A5A16]'
              : toast.type === 'error'
              ? 'border-[#E6AEBA] text-[#8E2A40]'
              : 'border-[#E6DACB] text-[#231B18]';

          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-2xl bg-white/95 border shadow-xl shadow-[#583E2C]/10 backdrop-blur-md text-xs sm:text-sm animate-scale-in ${borderTone}`}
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
          albumTitle={albumTitle}
          onUnlock={handleUnlockVault}
          onOpenAdmin={() => setAdminOpen(true)}
          onOpenSampleAlbum={handleOpenSampleAlbum}
          unlockError={unlockError}
          isUnlocking={isUnlocking}
          shakeKey={shakeKey}
          petalsPaused={petalsPaused}
          onTogglePetals={handleTogglePetals}
        />
      ) : (
        <div className="relative z-10 flex flex-col min-h-screen">
          {/* Clean 3-Zone Top Bar Contract (Pure Royal Ivory Frosted Header) */}
          <header className="sticky top-0 z-30 bg-[#FDFBF7]/90 backdrop-blur-md border-b border-[#EAE0D4]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4 sm:gap-8">
              {/* Zone 1: Single-line Brand Wordmark */}
              <a
                href="#flipbook-arena"
                className="font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#231B18] whitespace-nowrap shrink-0"
              >
                FlipiX
              </a>

              {/* Zone 2: Clean Single-Line Text Nav Links */}
              <nav
                aria-label="Primary album navigation"
                className="hidden md:flex items-center gap-7 text-sm font-medium text-[#6E5D53]"
              >
                <a
                  href="#flipbook-arena"
                  className="hover:text-[#B87D28] transition-colors whitespace-nowrap shrink-0"
                >
                  Flipbook
                </a>
                <button
                  type="button"
                  onClick={() => setInsightsOpen(true)}
                  className="hover:text-[#B87D28] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Insights
                </button>
                <button
                  type="button"
                  onClick={() => setBackupOpen(true)}
                  className="hover:text-[#B87D28] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cloud Sync
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSharePhoto(null);
                    setShareOpen(true);
                  }}
                  className="hover:text-[#B87D28] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Share
                </button>
              </nav>

              {/* Zone 3: Botanical Petal Toggle + Lock Action */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleTogglePetals}
                  aria-pressed={petalsPaused}
                  aria-label={
                    petalsPaused
                      ? 'Resume falling petal animations'
                      : 'Pause falling petal animations'
                  }
                  title={petalsPaused ? 'Resume falling petals' : 'Pause falling petals'}
                  className={`relative min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    petalsPaused
                      ? 'border-[#E6DACB] bg-[#F8F3EC] text-[#9A8577]'
                      : 'border-[#EBD6DA] bg-[#FFF8F9] text-[#C96D7E] hover:border-[#C96D7E]/70'
                  }`}
                >
                  <Flower2 className="w-4 h-4" />
                  {petalsPaused && (
                    <span
                      aria-hidden="true"
                      className="absolute w-5 h-[1.5px] bg-[#9A8577] rotate-45 rounded-full"
                    />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleLockVault}
                  className="min-h-[40px] inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#2B221E] hover:bg-[#1C1512] text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Lock</span>
                </button>
              </div>
            </div>

            {/* Subtle Scroll-Reactive Gold & Blush Progress Hairline */}
            <div aria-hidden="true" className="h-[2px] w-full bg-transparent overflow-hidden">
              <div
                ref={scrollBarRef}
                className="h-full bg-gradient-to-r from-[#B87D28] via-[#C96D7E] to-[#D9A14A] origin-left"
                style={{ transform: 'scaleX(0)' }}
              />
            </div>
          </header>

          {/* Workspace Studio Toolbar (Light & Clean — No Admin Studio here) */}
          <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 pt-5 pb-2 flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-serif text-xl sm:text-2xl font-semibold text-[#231B18] truncate">
                {albumTitle}
              </h1>
              <p className="text-xs text-[#736156] flex flex-wrap items-center gap-1.5 tabular-nums mt-0.5">
                <span>{photos.length} Memories</span>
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
                onClick={() => setInsightsOpen(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DFCCA8] bg-[#FBF5EA] hover:bg-[#F5EAD6] text-xs font-semibold text-[#8A5A16] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <BarChart3 className="w-4 h-4 text-[#B87D28]" />
                <span>Insights &amp; Search</span>
              </button>

              <button
                type="button"
                onClick={() => setBackupOpen(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6DACB] bg-white/90 hover:border-[#B87D28]/60 text-xs font-medium text-[#2A211D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Cloud className="w-4 h-4 text-[#B87D28]" />
                <span className="hidden xs:inline sm:inline">Backup</span>
                {pendingChanges > 0 && (
                  <span className="font-mono text-[11px] text-[#9E6518] tabular-nums">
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
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#E6DACB] bg-white/90 hover:border-[#C96D7E]/60 text-xs font-medium text-[#2A211D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-[#C96D7E]" />
                <span className="hidden sm:inline">Share</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                className="hidden sm:flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-[#E6DACB] bg-white/90 text-[#5E4E44] hover:border-[#B87D28]/60 transition-colors cursor-pointer"
              >
                {isFullscreen ? (
                  <Minimize className="w-4 h-4" />
                ) : (
                  <Maximize className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {/* Main Interactive Ivory Silk 3D Flipbook Arena (Lightweight — Insights loads only on click) */}
          <main
            id="flipbook-arena"
            className="flex-1 flex flex-col items-center px-3 sm:px-6 pt-3 pb-10"
          >
            <Flipbook3D
              albumTitle={albumTitle}
              photos={photos}
              currentLeaf={currentLeaf}
              photoTags={photoTags}
              bookmarkedIds={bookmarkedIds}
              highlightedPerson={highlightedPerson}
              viewerName={viewerName}
              onFlipToLeaf={handleFlipToLeaf}
              onInspectPhoto={(photo, mode) => setInspectTarget({ photo, mode })}
              onToggleBookmark={handleToggleBookmark}
              onSharePhoto={(photo) => {
                setSharePhoto(photo);
                setShareOpen(true);
              }}
              onIdentifyMyself={() => {
                setSharePhoto(null);
                setShareOpen(true);
              }}
            />

            {/* Soft Mirrored Floral Garland Beneath the Album */}
            <BotanicalGarland flipY className="w-full max-w-lg h-14 sm:h-20 mt-4 opacity-90" />
          </main>

          {/* Quiet Editorial Footer */}
          <footer className="border-t border-[#EAE0D4] bg-[#FAF5EC]/70 py-6 px-4 text-center text-xs text-[#7D6B5E] space-y-2">
            <BotanicalSprigDivider className="mx-auto w-32 h-4 text-[#B87D28]/45" />
            <p>
              {albumTitle} · Private Family Memory Book
            </p>
          </footer>
        </div>
      )}

      {/* ON-DEMAND INSIGHTS & LIVE ACTIVITY MODAL (Mounted ONLY when opened) */}
      {insightsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Album Insights and Live Activity"
          className="fixed inset-0 z-[55] bg-[#231B18]/45 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-5 overflow-y-auto"
          onClick={() => setInsightsOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-5xl max-h-[90vh] bg-[#FDFBF7] border border-[#EAE0D4] rounded-3xl shadow-[0_28px_80px_rgba(62,42,30,0.24)] overflow-hidden flex flex-col animate-scale-in my-auto"
          >
            <div className="px-5 sm:px-6 py-3.5 bg-[#FCF8F2] border-b border-[#EFE6DA] flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-[#B87D28]" />
                <span className="font-serif text-base sm:text-lg font-semibold text-[#231B18]">
                  Album Insights &amp; Search
                </span>
              </div>
              <button
                type="button"
                onClick={() => setInsightsOpen(false)}
                aria-label="Close album insights"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[#736156] hover:bg-[#F3E9DD] transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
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
            </div>
          </div>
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
        onSaveRepoConfig={handleSaveRepoConfig}
        onLoadExistingVault={handleAdminLoadExisting}
        onPublishVault={handleAdminPublishVault}
        onToast={showToast}
      />
    </div>
  );
}

export interface PhotoTag {
  id: string;
  name: string;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  note?: string;
  isSelf?: boolean;
  taggedAt: string;
}

export interface PhotoItem {
  id: string;
  path: string;
  url: string;
  caption: string;
  tags?: PhotoTag[];
  pendingBase64?: string;
  takenAt?: string;
}

export interface RepoConfig {
  owner: string;
  repo: string;
  branch: string;
}

export interface EncryptedVault {
  version: number;
  updatedAt: string;
  salt: string;
  iv: string;
  ciphertext: string;
}

export interface VaultPayload {
  albumTitle: string;
  photos: Array<{
    id: string;
    path: string;
    caption: string;
    tags?: PhotoTag[];
    takenAt?: string;
  }>;
  guestbook?: GuestCheckIn[];
}

export interface GuestCheckIn {
  id: string;
  name: string;
  joinedAt: string;
  pagesViewed: number;
  tagsAdded: number;
}

export interface ActivityEvent {
  id: string;
  type: 'view' | 'tag' | 'download' | 'share' | 'sync';
  actor: string;
  detail: string;
  photoId?: string;
  timestamp: string;
}

export interface UserProgressSyncPayload {
  version: number;
  updatedAt: string;
  repoKey: string;
  viewerName: string;
  lastLeaf: number;
  viewedPhotoIds: string[];
  photoViewCounts: Record<string, number>;
  bookmarkedPhotoIds: string[];
  photoTags: Record<string, PhotoTag[]>;
  guestbook: GuestCheckIn[];
  activityLog: ActivityEvent[];
}

export interface ToastItem {
  id: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
}

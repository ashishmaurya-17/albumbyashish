import type { EncryptedVault, RepoConfig } from '../types/flipix';
import { base64ToBytes, bytesToBase64 } from './crypto';

export const STORAGE_KEYS = {
  REPO_OWNER: 'flipix_gh_owner',
  REPO_NAME: 'flipix_gh_repo',
  REPO_BRANCH: 'flipix_gh_branch',
  ADMIN_PAT: 'flipix_gh_pat',
  VIEWER_NAME: 'flipix_viewer_name',
  THEME: 'flipix_theme',
  PROGRESS_PREFIX: 'flipix_progress_',
};

export function detectGitHubRepo(): RepoConfig {
  const params = new URLSearchParams(window.location.search);
  const urlOwner = params.get('owner')?.trim() || '';
  const urlRepo = params.get('repo')?.trim() || '';
  const urlBranch = params.get('branch')?.trim() || '';

  let detectedOwner = urlOwner || localStorage.getItem(STORAGE_KEYS.REPO_OWNER) || '';
  let detectedRepo = urlRepo || localStorage.getItem(STORAGE_KEYS.REPO_NAME) || '';
  const detectedBranch = urlBranch || localStorage.getItem(STORAGE_KEYS.REPO_BRANCH) || 'main';

  const host = window.location.hostname;
  const pathParts = window.location.pathname.split('/').filter(Boolean);

  if (!detectedOwner && host.endsWith('.github.io')) {
    detectedOwner = host.replace('.github.io', '');
    detectedRepo = pathParts.length > 0 ? pathParts[0] : `${detectedOwner}.github.io`;
  }

  return {
    owner: detectedOwner,
    repo: detectedRepo,
    branch: detectedBranch,
  };
}

export function buildRawPhotoUrl(config: RepoConfig, filePath: string): string {
  return `https://raw.githubusercontent.com/${config.owner}/${config.repo}/${config.branch}/${filePath}`;
}

export async function fetchEncryptedJsonFromGitHub(
  config: RepoConfig,
  filePath: string,
  pat?: string
): Promise<{ vault: EncryptedVault; sha: string }> {
  if (!config.owner || !config.repo) {
    throw new Error('GitHub repository owner and name are not configured.');
  }

  const apiUrl = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(
    config.repo
  )}/contents/${filePath}?ref=${encodeURIComponent(config.branch)}&t=${Date.now()}`;

  const headers: Record<string, string> = {
    Accept: 'application/vnd.github.v3+json',
  };
  if (pat) {
    headers.Authorization = `Bearer ${pat}`;
  }

  const res = await fetch(apiUrl, { headers, cache: 'no-store' });
  if (res.status === 404) {
    throw new Error('VAULT_NOT_FOUND');
  }
  if (!res.ok) {
    throw new Error(`GitHub API error (${res.status}). Verify repository visibility or token.`);
  }

  const data = await res.json();
  const cleanedBase64 = String(data.content || '').replace(/\s/g, '');
  const jsonStr = new TextDecoder().decode(base64ToBytes(cleanedBase64));
  return { vault: JSON.parse(jsonStr) as EncryptedVault, sha: data.sha };
}

export async function getGitHubFileSha(
  config: RepoConfig,
  filePath: string,
  pat: string
): Promise<string | null> {
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(
    config.repo
  )}/contents/${filePath}?ref=${encodeURIComponent(config.branch)}`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${pat}`,
      Accept: 'application/vnd.github.v3+json',
    },
    cache: 'no-store',
  });

  if (res.ok) {
    const data = await res.json();
    return data.sha || null;
  }
  return null;
}

export async function uploadFileToGitHub(
  config: RepoConfig,
  pat: string,
  filePath: string,
  base64Content: string,
  commitMessage: string
): Promise<unknown> {
  if (!config.owner || !config.repo || !pat) {
    throw new Error('Repository owner, name, and Personal Access Token are required.');
  }

  const existingSha = await getGitHubFileSha(config, filePath, pat);
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(
    config.repo
  )}/contents/${filePath}`;

  const body: Record<string, string> = {
    message: commitMessage,
    content: base64Content,
    branch: config.branch,
  };
  if (existingSha) {
    body.sha = existingSha;
  }

  const res = await fetch(url, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${pat}`,
      Accept: 'application/vnd.github.v3+json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to commit ${filePath} (${res.status})`);
  }
  return res.json();
}

export async function uploadJsonToGitHub(
  config: RepoConfig,
  pat: string,
  filePath: string,
  payload: unknown,
  commitMessage: string
): Promise<unknown> {
  const jsonString = JSON.stringify(payload, null, 2);
  const base64 = bytesToBase64(new TextEncoder().encode(jsonString));
  return uploadFileToGitHub(config, pat, filePath, base64, commitMessage);
}

export function compressImageToJpegBase64(
  file: File,
  maxDim = 1600,
  quality = 0.84
): Promise<{ dataUrl: string; base64: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ dataUrl, base64 });
      };
      img.onerror = reject;
      img.src = String(ev.target?.result || '');
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

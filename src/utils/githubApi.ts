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

export const DEFAULT_REPO_CONFIG: RepoConfig = {
  owner: 'ashishmaurya-17',
  repo: 'albumbyashish',
  branch: 'main',
};

export function detectGitHubRepo(): RepoConfig {
  const params = new URLSearchParams(window.location.search);
  const urlOwner = params.get('owner')?.trim() || '';
  const urlRepo = params.get('repo')?.trim() || '';
  const urlBranch = params.get('branch')?.trim() || '';

  let detectedOwner = urlOwner || localStorage.getItem(STORAGE_KEYS.REPO_OWNER) || '';
  let detectedRepo = urlRepo || localStorage.getItem(STORAGE_KEYS.REPO_NAME) || '';
  const detectedBranch =
    urlBranch || localStorage.getItem(STORAGE_KEYS.REPO_BRANCH) || DEFAULT_REPO_CONFIG.branch;

  const host = window.location.hostname;
  const pathParts = window.location.pathname.split('/').filter(Boolean);

  if (!detectedOwner && host.endsWith('.github.io')) {
    detectedOwner = host.replace('.github.io', '');
    detectedRepo = pathParts.length > 0 ? pathParts[0] : `${detectedOwner}.github.io`;
  }

  return {
    owner: detectedOwner || DEFAULT_REPO_CONFIG.owner,
    repo: detectedRepo || DEFAULT_REPO_CONFIG.repo,
    branch: detectedBranch || DEFAULT_REPO_CONFIG.branch,
  };
}

export function buildRawPhotoUrl(config: RepoConfig, filePath: string): string {
  return `https://raw.githubusercontent.com/${config.owner}/${config.repo}/${config.branch}/${filePath}`;
}

async function fetchWithRetry(
  url: string,
  init: RequestInit,
  retries = 3
): Promise<Response> {
  let lastError: Error | null = null;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, init);
      if (
        (res.status === 409 || res.status === 429 || res.status >= 500) &&
        attempt < retries
      ) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        continue;
      }
      return res;
    } catch (err) {
      lastError = err as Error;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
        continue;
      }
    }
  }
  throw lastError || new Error('Network error contacting GitHub API.');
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

  const res = await fetchWithRetry(apiUrl, { headers, cache: 'no-store' });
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

  const res = await fetchWithRetry(url, {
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

/**
 * Publishes multiple files (e.g. 35+ photos + vault.json) in a single atomic Git commit
 * using the GitHub Git Data API to avoid secondary rate limits and partial commits.
 * Automatically falls back to sequential Contents API if the repository has no initial commit.
 */
export async function publishFilesBatchToGitHub(
  config: RepoConfig,
  pat: string,
  files: Array<{ path: string; base64: string }>,
  commitMessage: string,
  onProgress?: (pct: number, status: string) => void
): Promise<void> {
  if (!config.owner || !config.repo || !pat) {
    throw new Error('Repository owner, name, and Personal Access Token are required.');
  }

  const baseApi = `https://api.github.com/repos/${encodeURIComponent(
    config.owner
  )}/${encodeURIComponent(config.repo)}`;
  const authHeaders = {
    Authorization: `Bearer ${pat}`,
    Accept: 'application/vnd.github.v3+json',
    'Content-Type': 'application/json',
  };

  // Step 1: Check branch head ref (409 or 404 means empty repo -> fallback to Contents API)
  onProgress?.(4, `Checking ${config.owner}/${config.repo} (${config.branch})...`);
  const refRes = await fetchWithRetry(
    `${baseApi}/git/ref/heads/${encodeURIComponent(config.branch)}?t=${Date.now()}`,
    { headers: authHeaders, cache: 'no-store' }
  );

  if (refRes.status === 401 || refRes.status === 403) {
    const errData = await refRes.json().catch(() => ({}));
    throw new Error(
      errData.message ||
        'GitHub token unauthorized. Ensure Fine-Grained PAT has Contents: Read & Write for this repository.'
    );
  }

  if (!refRes.ok) {
    // Fallback for brand-new empty repositories without an initial commit
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const pct = Math.round(((i + 1) / files.length) * 95);
      onProgress?.(pct, `Uploading ${f.path} (${i + 1}/${files.length})...`);
      await uploadFileToGitHub(config, pat, f.path, f.base64, `${commitMessage}: ${f.path}`);
      if (i < files.length - 1) {
        await new Promise((r) => setTimeout(r, 220));
      }
    }
    onProgress?.(100, 'Published to GitHub!');
    return;
  }

  const refData = await refRes.json();
  const headCommitSha: string = refData.object.sha;

  const commitRes = await fetchWithRetry(`${baseApi}/git/commits/${headCommitSha}`, {
    headers: authHeaders,
    cache: 'no-store',
  });
  if (!commitRes.ok) {
    throw new Error(`Could not read latest commit on branch "${config.branch}".`);
  }
  const commitData = await commitRes.json();
  const baseTreeSha: string = commitData.tree.sha;

  // Step 2: Upload all file blobs with paced concurrency (3 at a time)
  const treeEntries: Array<{
    path: string;
    mode: '100644';
    type: 'blob';
    sha: string;
  }> = [];

  let uploadedCount = 0;
  const concurrency = 3;
  let cursor = 0;

  async function worker() {
    while (cursor < files.length) {
      const idx = cursor++;
      const item = files[idx];
      const blobRes = await fetchWithRetry(`${baseApi}/git/blobs`, {
        method: 'POST',
        headers: authHeaders,
        body: JSON.stringify({
          content: item.base64,
          encoding: 'base64',
        }),
      });
      if (!blobRes.ok) {
        const errData = await blobRes.json().catch(() => ({}));
        throw new Error(errData.message || `Failed uploading ${item.path} (${blobRes.status})`);
      }
      const blobData = await blobRes.json();
      treeEntries.push({
        path: item.path,
        mode: '100644',
        type: 'blob',
        sha: blobData.sha,
      });

      uploadedCount++;
      const pct = Math.min(88, Math.round((uploadedCount / files.length) * 84) + 5);
      onProgress?.(pct, `Uploaded ${uploadedCount}/${files.length}: ${item.path}`);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(concurrency, files.length) }, () => worker())
  );

  // Step 3: Create tree, commit, and update branch ref atomically
  onProgress?.(92, 'Creating Git tree & commit...');
  const treeRes = await fetchWithRetry(`${baseApi}/git/trees`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      base_tree: baseTreeSha,
      tree: treeEntries,
    }),
  });
  if (!treeRes.ok) {
    const errData = await treeRes.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to create Git tree (${treeRes.status})`);
  }
  const treeData = await treeRes.json();

  const newCommitRes = await fetchWithRetry(`${baseApi}/git/commits`, {
    method: 'POST',
    headers: authHeaders,
    body: JSON.stringify({
      message: commitMessage,
      tree: treeData.sha,
      parents: [headCommitSha],
    }),
  });
  if (!newCommitRes.ok) {
    const errData = await newCommitRes.json().catch(() => ({}));
    throw new Error(errData.message || `Failed to create commit (${newCommitRes.status})`);
  }
  const newCommitData = await newCommitRes.json();

  onProgress?.(97, `Updating branch "${config.branch}"...`);
  const patchRefRes = await fetchWithRetry(
    `${baseApi}/git/refs/heads/${encodeURIComponent(config.branch)}`,
    {
      method: 'PATCH',
      headers: authHeaders,
      body: JSON.stringify({
        sha: newCommitData.sha,
      }),
    }
  );
  if (!patchRefRes.ok) {
    const errData = await patchRefRes.json().catch(() => ({}));
    throw new Error(errData.message || `Failed updating branch ref (${patchRefRes.status})`);
  }

  onProgress?.(100, 'Published to GitHub!');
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

import type { PhotoItem } from '../types/flipix';

function sanitizeFilename(name: string): string {
  return (name || 'flipix-memory')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

function triggerBrowserDownload(blobUrl: string, filename: string) {
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => {
    if (blobUrl.startsWith('blob:')) {
      URL.revokeObjectURL(blobUrl);
    }
  }, 1500);
}

export async function downloadOriginalPhoto(photo: PhotoItem): Promise<void> {
  const safeName = `${sanitizeFilename(photo.caption)}.jpg`;

  if (photo.url.startsWith('data:')) {
    triggerBrowserDownload(photo.url, safeName);
    return;
  }

  try {
    const response = await fetch(photo.url, { mode: 'cors' });
    if (!response.ok) throw new Error('Image fetch failed');
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);
    triggerBrowserDownload(blobUrl, safeName);
  } catch {
    // Fallback: draw onto canvas or direct download link
    triggerBrowserDownload(photo.url, safeName);
  }
}

export async function downloadBotanicalPostcard(
  photo: PhotoItem,
  albumTitle: string,
  taggedNames: string[]
): Promise<void> {
  const img = new Image();
  img.crossOrigin = 'anonymous';

  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Could not load photo for keepsake card'));
    img.src = photo.url;
  });

  const cardWidth = 1200;
  const cardHeight = 1480;
  const canvas = document.createElement('canvas');
  canvas.width = cardWidth;
  canvas.height = cardHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    await downloadOriginalPhoto(photo);
    return;
  }

  // Warm herbarium linen card background
  ctx.fillStyle = '#FAF6F0';
  ctx.fillRect(0, 0, cardWidth, cardHeight);

  // Outer botanical gold double hairline border
  ctx.strokeStyle = 'rgba(180, 115, 24, 0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(38, 38, cardWidth - 76, cardHeight - 76);
  ctx.strokeStyle = 'rgba(180, 115, 24, 0.16)';
  ctx.lineWidth = 1;
  ctx.strokeRect(50, 50, cardWidth - 100, cardHeight - 100);

  // Top album header
  ctx.fillStyle = '#8A6B4A';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(albumTitle.toUpperCase(), cardWidth / 2, 108);

  // Photo frame area
  const frameX = 88;
  const frameY = 148;
  const frameW = cardWidth - 176;
  const frameH = 980;

  ctx.fillStyle = '#181416';
  ctx.fillRect(frameX, frameY, frameW, frameH);

  // Contain image within frame cleanly
  const imgAspect = img.naturalWidth / img.naturalHeight;
  const frameAspect = frameW / frameH;
  let drawW = frameW;
  let drawH = frameH;
  let drawX = frameX;
  let drawY = frameY;

  if (imgAspect > frameAspect) {
    drawH = frameW / imgAspect;
    drawY = frameY + (frameH - drawH) / 2;
  } else {
    drawW = frameH * imgAspect;
    drawX = frameX + (frameW - drawW) / 2;
  }

  ctx.drawImage(img, drawX, drawY, drawW, drawH);

  // Caption & tagged names below frame
  ctx.fillStyle = '#1F1A18';
  ctx.font = 'italic 600 40px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(photo.caption || 'FlipiX Keepsake', cardWidth / 2, 1222, cardWidth - 180);

  // Divider sprig line
  ctx.strokeStyle = 'rgba(180, 115, 24, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardWidth / 2 - 90, 1258);
  ctx.lineTo(cardWidth / 2 + 90, 1258);
  ctx.stroke();

  if (taggedNames.length > 0) {
    ctx.fillStyle = '#6B5548';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`With: ${taggedNames.join('  ·  ')}`, cardWidth / 2, 1312, cardWidth - 180);
  }

  ctx.fillStyle = '#9B897B';
  ctx.font = '400 18px "JetBrains Mono", monospace';
  ctx.fillText(`FlipiX 3D Vault  ·  ${new Date().toLocaleDateString()}`, cardWidth / 2, 1388);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
  triggerBrowserDownload(dataUrl, `${sanitizeFilename(photo.caption)}-keepsake.jpg`);
}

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
  const cardHeight = 1500;
  const canvas = document.createElement('canvas');
  canvas.width = cardWidth;
  canvas.height = cardHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    await downloadOriginalPhoto(photo);
    return;
  }

  // Royal Ivory & Soft Blush Radial Card Backdrop
  const bg = ctx.createRadialGradient(600, 320, 80, 600, 750, 960);
  bg.addColorStop(0, '#FFFDF9');
  bg.addColorStop(0.65, '#FCF6EE');
  bg.addColorStop(1, '#F7E9EC');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, cardWidth, cardHeight);

  // Double Burnished Gold Embossed Border
  ctx.strokeStyle = 'rgba(184, 125, 40, 0.5)';
  ctx.lineWidth = 2.2;
  ctx.strokeRect(38, 38, cardWidth - 76, cardHeight - 76);
  ctx.strokeStyle = 'rgba(201, 109, 126, 0.28)';
  ctx.lineWidth = 1.1;
  ctx.strokeRect(52, 52, cardWidth - 104, cardHeight - 104);

  // Top Album Title Inscription
  ctx.fillStyle = '#9E6D2C';
  ctx.font = '500 20px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(albumTitle.toUpperCase(), cardWidth / 2, 110);

  // Museum Mat Outer Frame
  const matX = 76;
  const matY = 144;
  const matW = cardWidth - 152;
  const matH = 996;
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(matX, matY, matW, matH);
  ctx.strokeStyle = '#E5D8C8';
  ctx.lineWidth = 2;
  ctx.strokeRect(matX, matY, matW, matH);

  // Inner Photo Well
  const frameX = matX + 26;
  const frameY = matY + 26;
  const frameW = matW - 52;
  const frameH = matH - 52;

  ctx.fillStyle = '#F7F1E8';
  ctx.fillRect(frameX, frameY, frameW, frameH);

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

  // Caption & Blush-Gold Filigree Divider
  ctx.fillStyle = '#231B18';
  ctx.font = 'italic 600 40px "Playfair Display", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(photo.caption || 'FlipiX Keepsake', cardWidth / 2, 1230, cardWidth - 180);

  ctx.strokeStyle = 'rgba(184, 125, 40, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cardWidth / 2 - 110, 1266);
  ctx.lineTo(cardWidth / 2 + 110, 1266);
  ctx.stroke();

  // Small Blush Rose Diamond at Center of Divider
  ctx.fillStyle = '#C96D7E';
  ctx.beginPath();
  ctx.moveTo(cardWidth / 2, 1258);
  ctx.lineTo(cardWidth / 2 + 8, 1266);
  ctx.lineTo(cardWidth / 2, 1274);
  ctx.lineTo(cardWidth / 2 - 8, 1266);
  ctx.closePath();
  ctx.fill();

  if (taggedNames.length > 0) {
    ctx.fillStyle = '#6B5548';
    ctx.font = '500 22px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`With: ${taggedNames.join('  ·  ')}`, cardWidth / 2, 1322, cardWidth - 180);
  }

  ctx.fillStyle = '#9C8778';
  ctx.font = '400 18px "JetBrains Mono", monospace';
  ctx.fillText(`FlipiX Royal Floral Keepsake  ·  ${new Date().toLocaleDateString()}`, cardWidth / 2, 1404);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.93);
  triggerBrowserDownload(dataUrl, `${sanitizeFilename(photo.caption)}-keepsake.jpg`);
}

import type { PhotoItem } from '../types/flipix';

interface PlateSpec {
  id: string;
  caption: string;
  location: string;
  date: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  petalFill: string;
  petalStroke: string;
  stemColor: string;
  defaultTags: Array<{ name: string; x: number; y: number; note?: string }>;
}

const SAMPLE_SPECS: PlateSpec[] = [
  {
    id: 'sample_1',
    caption: 'Morning Vows in the Rose Conservatory',
    location: 'Botanical Pavilion',
    date: 'Spring 2026',
    bgStart: '#FFFDF9',
    bgEnd: '#F8ECEE',
    accent: '#B87D28',
    petalFill: '#F2C1CB',
    petalStroke: '#C96D7E',
    stemColor: '#7D967E',
    defaultTags: [
      { name: 'Rupa', x: 38, y: 46, note: 'Under the rose arch' },
      { name: 'Ravi', x: 64, y: 52, note: 'Holding the jasmine garland' },
    ],
  },
  {
    id: 'sample_2',
    caption: 'Golden Hour Beneath Blush Peonies',
    location: 'Royal Courtyard',
    date: 'April 2026',
    bgStart: '#FFFDF8',
    bgEnd: '#F8EFE2',
    accent: '#B87D28',
    petalFill: '#F4D5B8',
    petalStroke: '#C88953',
    stemColor: '#7E947A',
    defaultTags: [{ name: 'Aarav', x: 52, y: 58, note: 'Golden hour portrait' }],
  },
  {
    id: 'sample_3',
    caption: 'Sunlit Magnolia & Champagne Toast',
    location: 'Terrace Garden',
    date: 'May 2026',
    bgStart: '#FFFEFB',
    bgEnd: '#F6E8EB',
    accent: '#B07424',
    petalFill: '#F6D1D8',
    petalStroke: '#BA5E71',
    stemColor: '#768F79',
    defaultTags: [
      { name: 'Rupa', x: 44, y: 42 },
      { name: 'Maya', x: 66, y: 48 },
    ],
  },
  {
    id: 'sample_4',
    caption: 'Pressed Eucalyptus & Silk Keepsake',
    location: 'Glasshouse Salon',
    date: 'June 2026',
    bgStart: '#FDFCF9',
    bgEnd: '#EEF2EC',
    accent: '#9E7332',
    petalFill: '#DCE7DA',
    petalStroke: '#6D8D72',
    stemColor: '#69856E',
    defaultTags: [{ name: 'Ravi', x: 50, y: 50, note: 'Morning tea garden' }],
  },
  {
    id: 'sample_5',
    caption: 'Candlelit Camellia Evening Walk',
    location: 'Rose Promenade',
    date: 'Summer 2026',
    bgStart: '#FFFDF9',
    bgEnd: '#F7E7EB',
    accent: '#B87D28',
    petalFill: '#EFC2CE',
    petalStroke: '#BF6278',
    stemColor: '#7B927C',
    defaultTags: [
      { name: 'Rupa', x: 35, y: 54 },
      { name: 'Ravi', x: 62, y: 46 },
    ],
  },
  {
    id: 'sample_6',
    caption: 'Heirloom Ivory Blossom Finale',
    location: 'Hilltop Conservatory',
    date: 'October 2026',
    bgStart: '#FFFDF9',
    bgEnd: '#F6ECE1',
    accent: '#B27622',
    petalFill: '#F4DFC4',
    petalStroke: '#C18B4A',
    stemColor: '#7F9379',
    defaultTags: [{ name: 'Maya', x: 48, y: 44 }],
  },
];

function renderRoyalFloralPlate(spec: PlateSpec, index: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Sunlit Royal Ivory & Soft Blush Watercolor Wash
  const grad = ctx.createRadialGradient(480, 270, 40, 480, 360, 620);
  grad.addColorStop(0, spec.bgStart);
  grad.addColorStop(1, spec.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 720);

  // Soft watercolor bloom behind flower
  const glow = ctx.createRadialGradient(480, 290, 20, 480, 290, 280);
  glow.addColorStop(0, `${spec.petalFill}55`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 960, 720);

  // Double Burnished Gold Museum Borders
  ctx.strokeStyle = `${spec.accent}66`;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(36, 36, 888, 648);
  ctx.strokeStyle = `${spec.accent}33`;
  ctx.lineWidth = 1;
  ctx.strokeRect(48, 48, 864, 624);

  // Central Botanical Watercolor Blossom
  ctx.save();
  ctx.translate(480, 300);

  // Curved Eucalyptus Stem
  ctx.strokeStyle = spec.stemColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 180);
  ctx.bezierCurveTo(-18, 92, 18, 32, 0, -20);
  ctx.stroke();

  // Sage Leaves
  const leaves = [
    { x: -6, y: 122, angle: -0.78, scale: 1.05 },
    { x: 6, y: 82, angle: 0.75, scale: 0.96 },
    { x: -5, y: 44, angle: -0.65, scale: 0.82 },
    { x: 5, y: 20, angle: 0.62, scale: 0.72 },
  ];
  leaves.forEach((leaf) => {
    ctx.save();
    ctx.translate(leaf.x, leaf.y);
    ctx.rotate(leaf.angle);
    ctx.scale(leaf.scale, leaf.scale);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(36, -34, 88, -12);
    ctx.quadraticCurveTo(42, 26, 0, 0);
    ctx.fillStyle = `${spec.stemColor}38`;
    ctx.fill();
    ctx.strokeStyle = `${spec.stemColor}AA`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  });

  // Layered Blush Rose & Peony Petals
  const petalCount = 8 + (index % 3);
  for (let layer = 0; layer < 3; layer++) {
    const r = layer === 0 ? 124 : layer === 1 ? 86 : 52;
    const count = layer === 0 ? petalCount : layer === 1 ? petalCount - 1 : 6;
    for (let p = 0; p < count; p++) {
      const a = (p / count) * Math.PI * 2 + layer * 0.4 + index * 0.2;
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-r * 0.42, -r * 0.45, -r * 0.34, -r, 0, -r);
      ctx.bezierCurveTo(r * 0.34, -r, r * 0.42, -r * 0.45, 0, 0);
      ctx.fillStyle =
        layer === 0
          ? `${spec.petalFill}55`
          : layer === 1
          ? `${spec.petalFill}88`
          : `${spec.petalFill}BB`;
      ctx.fill();
      ctx.strokeStyle = `${spec.petalStroke}88`;
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Burnished Gold Stamen Center
  ctx.beginPath();
  ctx.arc(0, -34, 15, 0, Math.PI * 2);
  ctx.fillStyle = spec.accent;
  ctx.fill();

  for (let s = 0; s < 14; s++) {
    const a = (s / 14) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 26, -34 + Math.sin(a) * 26, 2.4, 0, Math.PI * 2);
    ctx.fillStyle = spec.accent;
    ctx.fill();
  }
  ctx.restore();

  // Editorial Inscription
  ctx.fillStyle = '#8C6B4B';
  ctx.font = '500 17px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(
    `PLATE 0${index + 1}  ·  ${spec.location.toUpperCase()}  ·  ${spec.date.toUpperCase()}`,
    480,
    584
  );

  ctx.fillStyle = '#231B18';
  ctx.font = 'italic 600 32px "Playfair Display", Georgia, serif';
  ctx.fillText(spec.caption, 480, 632);

  return canvas.toDataURL('image/jpeg', 0.92);
}

export function createSampleBotanicalAlbum(): { albumTitle: string; photos: PhotoItem[] } {
  const photos: PhotoItem[] = SAMPLE_SPECS.map((spec, idx) => ({
    id: spec.id,
    path: `photos/${spec.id}.jpg`,
    url: renderRoyalFloralPlate(spec, idx),
    caption: spec.caption,
    takenAt: spec.date,
    tags: spec.defaultTags.map((t, tIdx) => ({
      id: `${spec.id}_tag_${tIdx}`,
      name: t.name,
      x: t.x,
      y: t.y,
      note: t.note,
      taggedAt: new Date(Date.now() - (idx + 1) * 3600_000 * 6).toISOString(),
    })),
  }));

  return {
    albumTitle: 'Rupa and Ravi',
    photos,
  };
}

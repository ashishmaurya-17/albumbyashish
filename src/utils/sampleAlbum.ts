import type { PhotoItem } from '../types/flipix';

interface PlateSpec {
  id: string;
  caption: string;
  location: string;
  date: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  petalColor: string;
  defaultTags: Array<{ name: string; x: number; y: number; note?: string }>;
}

const SAMPLE_SPECS: PlateSpec[] = [
  {
    id: 'sample_1',
    caption: 'Morning Dew in the Rose Conservatory',
    location: 'Botanical Pavilion',
    date: 'Spring 2026',
    bgStart: '#2C1D24',
    bgEnd: '#141016',
    accent: '#E8A598',
    petalColor: '#F6D0C5',
    defaultTags: [
      { name: 'Maya', x: 38, y: 46, note: 'By the glass arch' },
      { name: 'Liam', x: 64, y: 52, note: 'Holding the film camera' },
    ],
  },
  {
    id: 'sample_2',
    caption: 'Golden Hour Under Wisteria Arches',
    location: 'Kyoto Promenade',
    date: 'April 2026',
    bgStart: '#231D2D',
    bgEnd: '#110F18',
    accent: '#C9A7EB',
    petalColor: '#E5D4F7',
    defaultTags: [{ name: 'Aarav', x: 52, y: 58, note: 'Golden hour portrait' }],
  },
  {
    id: 'sample_3',
    caption: 'Sunlit Magnolia Courtyard Picnic',
    location: 'Terrace Garden',
    date: 'May 2026',
    bgStart: '#282218',
    bgEnd: '#14120D',
    accent: '#E5B75C',
    petalColor: '#F7E1B5',
    defaultTags: [
      { name: 'Elena', x: 44, y: 42 },
      { name: 'Maya', x: 66, y: 48 },
    ],
  },
  {
    id: 'sample_4',
    caption: 'Pressed Eucalyptus & Tea Journal',
    location: 'Glasshouse Studio',
    date: 'June 2026',
    bgStart: '#182622',
    bgEnd: '#0E1513',
    accent: '#82BFA8',
    petalColor: '#BFE3D5',
    defaultTags: [{ name: 'Noah', x: 50, y: 50, note: 'Brewing jasmine tea' }],
  },
  {
    id: 'sample_5',
    caption: 'Twilight Camellia Lantern Walk',
    location: 'Moonlight Path',
    date: 'Summer 2026',
    bgStart: '#291A22',
    bgEnd: '#120D11',
    accent: '#E2859C',
    petalColor: '#F5C1CE',
    defaultTags: [
      { name: 'Aarav', x: 35, y: 54 },
      { name: 'Elena', x: 62, y: 46 },
    ],
  },
  {
    id: 'sample_6',
    caption: 'Autumn Chrysanthemum Keepsake',
    location: 'Hilltop Conservatory',
    date: 'October 2026',
    bgStart: '#2B1F16',
    bgEnd: '#140F0C',
    accent: '#DE9B57',
    petalColor: '#F4D0A8',
    defaultTags: [{ name: 'Liam', x: 48, y: 44 }],
  },
];

function renderBotanicalPlate(spec: PlateSpec, index: number): string {
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Rich moody gradient backdrop
  const grad = ctx.createRadialGradient(480, 290, 40, 480, 360, 620);
  grad.addColorStop(0, spec.bgStart);
  grad.addColorStop(1, spec.bgEnd);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 720);

  // Subtle atmospheric glow
  const glow = ctx.createRadialGradient(480, 320, 10, 480, 320, 310);
  glow.addColorStop(0, `${spec.accent}33`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 960, 720);

  // Delicate double museum hairline border
  ctx.strokeStyle = `${spec.accent}44`;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(36, 36, 888, 648);
  ctx.strokeStyle = `${spec.accent}22`;
  ctx.lineWidth = 1;
  ctx.strokeRect(48, 48, 864, 624);

  // Draw central botanical blossom illustration
  ctx.save();
  ctx.translate(480, 310);

  // Curved stems & leaves
  ctx.strokeStyle = `${spec.accent}99`;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 180);
  ctx.bezierCurveTo(-18, 90, 16, 30, 0, -20);
  ctx.stroke();

  // Leaves along stem
  const leaves = [
    { x: -6, y: 120, angle: -0.75, scale: 1.0 },
    { x: 6, y: 80, angle: 0.72, scale: 0.92 },
    { x: -4, y: 45, angle: -0.62, scale: 0.78 },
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
    ctx.fillStyle = `${spec.accent}26`;
    ctx.fill();
    ctx.strokeStyle = `${spec.accent}88`;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  });

  // Layered blossom petals
  const petalCount = 7 + (index % 3);
  for (let layer = 0; layer < 2; layer++) {
    const r = layer === 0 ? 115 : 74;
    const count = layer === 0 ? petalCount : petalCount - 1;
    for (let p = 0; p < count; p++) {
      const a = (p / count) * Math.PI * 2 + layer * 0.35 + index * 0.2;
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-r * 0.38, -r * 0.45, -r * 0.3, -r, 0, -r);
      ctx.bezierCurveTo(r * 0.3, -r, r * 0.38, -r * 0.45, 0, 0);
      ctx.fillStyle = layer === 0 ? `${spec.petalColor}24` : `${spec.petalColor}38`;
      ctx.fill();
      ctx.strokeStyle = `${spec.petalColor}AA`;
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Golden stamen center
  ctx.beginPath();
  ctx.arc(0, -34, 15, 0, Math.PI * 2);
  ctx.fillStyle = spec.accent;
  ctx.fill();

  for (let s = 0; s < 12; s++) {
    const a = (s / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 26, -34 + Math.sin(a) * 26, 2.5, 0, Math.PI * 2);
    ctx.fillStyle = spec.petalColor;
    ctx.fill();
  }
  ctx.restore();

  // Editorial footer inscription
  ctx.fillStyle = `${spec.petalColor}CC`;
  ctx.font = '500 18px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(`PLATE 0${index + 1}  ·  ${spec.location.toUpperCase()}  ·  ${spec.date.toUpperCase()}`, 480, 585);

  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'italic 600 32px "Playfair Display", Georgia, serif';
  ctx.fillText(spec.caption, 480, 632);

  return canvas.toDataURL('image/jpeg', 0.9);
}

export function createSampleBotanicalAlbum(): { albumTitle: string; photos: PhotoItem[] } {
  const photos: PhotoItem[] = SAMPLE_SPECS.map((spec, idx) => ({
    id: spec.id,
    path: `photos/${spec.id}.jpg`,
    url: renderBotanicalPlate(spec, idx),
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
    albumTitle: 'Botanical Keepsake Anthology',
    photos,
  };
}

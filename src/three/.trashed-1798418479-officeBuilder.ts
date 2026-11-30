import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { CommodityCode, ProductPerformance, SalesDashboardData } from '../types/sales';
import { formatIDR, formatSignedPct } from '../lib/sheetParser';

export type OfficeFocusId = 'ALL' | 'BB01' | 'BB02' | 'BB04' | 'BB05' | 'SMT';

export interface DivisionMeta {
  id: OfficeFocusId;
  agentName: string;
  title: string;
  subtitle: string;
  accentHex: string;
  anchor: THREE.Vector3;
  holoOrigin: THREE.Vector3;
  cameraOffset: THREE.Vector3;
  zoom: number;
}

export const DIVISION_CAMERA_PRESETS: Record<OfficeFocusId, DivisionMeta> = {
  ALL: {
    id: 'ALL',
    agentName: 'Semua Tim',
    title: 'Semua Divisi Kantor',
    subtitle: 'Dept Table & Cabinet · Tampilan Isometrik',
    accentHex: '#059669',
    anchor: new THREE.Vector3(0, 1.0, 0),
    holoOrigin: new THREE.Vector3(0, 2.0, 0),
    cameraOffset: new THREE.Vector3(18, 15.5, 18),
    zoom: 1.0,
  },
  BB01: {
    id: 'BB01',
    agentName: 'Killua',
    title: 'Divisi BB01 · TV & Media Storage',
    subtitle: 'Agent Killua · Zona Credenza & TV Stand',
    accentHex: '#4f46e5',
    anchor: new THREE.Vector3(-3.3, 1.85, -3.1),
    holoOrigin: new THREE.Vector3(-3.3, 0.95, -3.2),
    cameraOffset: new THREE.Vector3(12, 10.5, 12),
    zoom: 1.25,
  },
  BB02: {
    id: 'BB02',
    agentName: 'Gon',
    title: 'Divisi BB02 · Occasional Tables',
    subtitle: 'Agent Gon · Zona Coffee Table & Lounge',
    accentHex: '#d97706',
    anchor: new THREE.Vector3(3.3, 1.85, -3.1),
    holoOrigin: new THREE.Vector3(3.3, 0.95, -3.2),
    cameraOffset: new THREE.Vector3(12, 10.5, 12),
    zoom: 1.25,
  },
  BB04: {
    id: 'BB04',
    agentName: 'Kurapika',
    title: 'Divisi BB04 · Open Shelving',
    subtitle: 'Agent Kurapika · Zona Rak Terbuka',
    accentHex: '#059669',
    anchor: new THREE.Vector3(-3.3, 1.85, 2.9),
    holoOrigin: new THREE.Vector3(-3.3, 0.95, 3.0),
    cameraOffset: new THREE.Vector3(12, 10.5, 12),
    zoom: 1.25,
  },
  BB05: {
    id: 'BB05',
    agentName: 'Leorio',
    title: 'Divisi BB05 · Storage Cabinet',
    subtitle: 'Agent Leorio · Zona Kabinet & Finishing',
    accentHex: '#0d9488',
    anchor: new THREE.Vector3(3.3, 1.85, 2.9),
    holoOrigin: new THREE.Vector3(3.3, 0.95, 3.0),
    cameraOffset: new THREE.Vector3(12, 10.5, 12),
    zoom: 1.25,
  },
  SMT: {
    id: 'SMT',
    agentName: 'Tim SMT',
    title: 'Data Tim SMT & Sales Lead',
    subtitle: 'Evaluasi Star, Average & Poor',
    accentHex: '#0284c7',
    anchor: new THREE.Vector3(0, 1.85, 0.2),
    holoOrigin: new THREE.Vector3(0, 0.85, 0.2),
    cameraOffset: new THREE.Vector3(12, 10.5, 12),
    zoom: 1.25,
  },
};

export interface OfficeActor {
  id: string;
  name: string;
  role: string;
  division: OfficeFocusId;
  mode: 'walk' | 'desk';
  root: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
  waypoints: THREE.Vector3[];
  waypointIndex: number;
  pauseTimer: number;
  walkPhase: number;
  speed: number;
  yaw: number;
}

interface StationBadgeEntry {
  id: Exclude<OfficeFocusId, 'ALL'>;
  sprite: THREE.Sprite;
  canvas: HTMLCanvasElement;
  texture: THREE.CanvasTexture;
  baseY: number;
}

export interface OfficeSceneBundle {
  scene: THREE.Scene;
  isSoftwareGl: boolean;
  actors: OfficeActor[];
  clickables: THREE.Object3D[];
  holoClickables: THREE.Object3D[];
  selectionRing: THREE.Mesh;
  kpiBoardTexture: THREE.CanvasTexture;
  isHoloVisible: () => boolean;
  setHoloTarget: (focus: OfficeFocusId, data: SalesDashboardData | null, isDark: boolean) => void;
  stepHoloDisplay: (camera: THREE.Camera, dt: number, elapsed: number) => void;
  setTheme: (isDark: boolean, data: SalesDashboardData | null) => void;
  updateDataTextures: (data: SalesDashboardData | null, isDark: boolean) => void;
  dispose: () => void;
}

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let out = text;
  while (out.length > 3 && ctx.measureText(out + '...').width > maxWidth) {
    out = out.slice(0, -1);
  }
  return out + '...';
}

function createWoodFloorTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#e7dccb';
  ctx.fillRect(0, 0, 512, 512);

  const plankH = 64;
  const tones = ['#dfd2be', '#e5d9c7', '#eadfce', '#d8cab4'];
  for (let row = 0; row < 8; row++) {
    const y = row * plankH;
    const offset = (row % 2) * 128;
    for (let col = -1; col < 3; col++) {
      const x = col * 256 + offset;
      ctx.fillStyle = tones[(row + col + 4) % tones.length];
      ctx.fillRect(x, y, 254, plankH - 2);

      ctx.strokeStyle = 'rgba(130, 102, 72, 0.08)';
      ctx.lineWidth = 1;
      for (let g = 8; g < plankH - 6; g += 10) {
        ctx.beginPath();
        ctx.moveTo(x + 4, y + g);
        ctx.lineTo(x + 250, y + g + (row % 2 === 0 ? 1 : -1) * 2);
        ctx.stroke();
      }
    }
    ctx.fillStyle = 'rgba(120, 96, 70, 0.14)';
    ctx.fillRect(0, y + plankH - 2, 512, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3.5, 3.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function createMonitorChartTexture(accentHex: string, maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 256, 160);

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(12, 12, 232, 24);
  ctx.fillStyle = accentHex;
  ctx.fillRect(18, 18, 56, 12);

  const heights = [48, 72, 58, 92, 84, 104, 76];
  heights.forEach((h, idx) => {
    ctx.fillStyle = idx === 5 ? accentHex : '#334155';
    ctx.fillRect(20 + idx * 32, 142 - h, 20, h);
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

function paintKpiBoardCanvas(
  canvas: HTMLCanvasElement,
  data: SalesDashboardData | null,
  isDark: boolean
) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;

  ctx.fillStyle = isDark ? '#0f172a' : '#ffffff';
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = isDark ? '#334155' : '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, w - 6, h - 6);

  ctx.fillStyle = '#059669';
  ctx.fillRect(24, 24, 12, 44);

  ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
  ctx.font = 'bold 28px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('PAPAN KPI · TABLE & CABINET', 50, 48);

  ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
  ctx.font = '500 18px "DM Sans", sans-serif';
  ctx.fillText(data ? data.periodLabel : 'Memuat data live...', 50, 74);

  if (!data) return;

  ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
  ctx.font = '600 16px "DM Sans", sans-serif';
  ctx.fillText('PENCAPAIAN MTD', 28, 122);
  ctx.fillText('TARGET BULAN', 340, 122);

  ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
  ctx.font = 'bold 30px "JetBrains Mono", monospace';
  ctx.fillText(formatIDR(data.kpi.mtd, true), 28, 158);
  ctx.fillText(formatIDR(data.kpi.target, true), 340, 158);

  ctx.fillStyle = data.kpi.gapPct >= 0 ? '#059669' : '#e11d48';
  ctx.font = 'bold 22px "JetBrains Mono", monospace';
  ctx.fillText(`Ach ${data.kpi.pctMtd.toFixed(1)}% (${formatSignedPct(data.kpi.gapPct)})`, 28, 198);

  ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
  ctx.font = '600 18px "JetBrains Mono", monospace';
  ctx.fillText(
    `LY ${formatSignedPct(data.kpi.growthLyPct)}   LM ${formatSignedPct(data.kpi.growthLmPct)}`,
    340,
    198
  );

  const activeComs = data.commodities.filter((c) => c.code !== 'BB03' || c.currentValue > 0);
  const maxVal = Math.max(1, ...activeComs.map((c) => c.currentValue));
  activeComs.slice(0, 4).forEach((c, i) => {
    const y = 236 + i * 36;
    ctx.fillStyle = isDark ? '#cbd5e1' : '#334155';
    ctx.font = 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText(c.code, 28, y + 16);

    ctx.fillStyle = isDark ? '#1e293b' : '#f1f5f9';
    ctx.fillRect(92, y, 360, 20);

    const barW = Math.max(12, Math.round((c.currentValue / maxVal) * 360));
    ctx.fillStyle = c.growthLyPct >= 0 ? '#059669' : '#0284c7';
    ctx.fillRect(92, y, barW, 20);

    ctx.fillStyle = isDark ? '#e2e8f0' : '#0f172a';
    ctx.font = '600 15px "JetBrains Mono", monospace';
    ctx.fillText(`${formatIDR(c.currentValue, true)} (${c.currentQty} pcs)`, 468, y + 16);
  });
}

function paintStationBadgeCanvas(
  canvas: HTMLCanvasElement,
  id: Exclude<OfficeFocusId, 'ALL'>,
  data: SalesDashboardData | null,
  isDark: boolean
) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const meta = DIVISION_CAMERA_PRESETS[id];

  // Outer card with rounded corners + border
  drawRoundedRect(ctx, 6, 6, w - 12, h - 18, 22);
  ctx.fillStyle = isDark ? 'rgba(15, 23, 42, 0.94)' : 'rgba(255, 255, 255, 0.96)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = meta.accentHex;
  ctx.stroke();

  // Pointer triangle at bottom center
  ctx.beginPath();
  ctx.moveTo(w / 2 - 14, h - 14);
  ctx.lineTo(w / 2 + 14, h - 14);
  ctx.lineTo(w / 2, h - 2);
  ctx.closePath();
  ctx.fillStyle = meta.accentHex;
  ctx.fill();

  // Top accent pill bar
  drawRoundedRect(ctx, 20, 18, 128, 36, 10);
  ctx.fillStyle = meta.accentHex;
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(id === 'SMT' ? 'TIM SMT' : id, 34, 43);

  // Agent Name or SMT Count
  ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
  ctx.font = 'bold 26px "Plus Jakarta Sans", sans-serif';
  const headerRight =
    id === 'SMT' ? `${data?.smt.total ?? 32} Personel` : `Agent ${meta.agentName}`;
  ctx.fillText(headerRight, 162, 45);

  if (!data) {
    ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
    ctx.font = '500 18px "DM Sans", sans-serif';
    ctx.fillText('Memuat data...', 22, 92);
    return;
  }

  if (id === 'SMT') {
    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 21px "JetBrains Mono", monospace';
    ctx.fillText(`★ ${data.smt.star} Star`, 22, 86);

    ctx.fillStyle = '#f59e0b';
    ctx.fillText(`● ${data.smt.average} Avg`, 146, 86);

    ctx.fillStyle = '#f43f5e';
    ctx.fillText(`▼ ${data.smt.poor} Poor`, 268, 86);

    ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
    ctx.font = '600 16px "DM Sans", sans-serif';
    ctx.fillText('Klik untuk buka Layar Data 3D SMT', 22, 118);
  } else {
    const com = data.commodities.find((c) => c.code === id);
    const valStr = com ? formatIDR(com.currentValue, true) : '-';
    const qtyStr = com ? `${com.currentQty} pcs` : '-';
    const lyStr = com ? `LY ${formatSignedPct(com.growthLyPct)}` : '';

    ctx.fillStyle = isDark ? '#f1f5f9' : '#0f172a';
    ctx.font = 'bold 24px "JetBrains Mono", monospace';
    ctx.fillText(`${valStr}`, 22, 88);

    ctx.fillStyle = com && com.growthLyPct >= 0 ? '#10b981' : '#f43f5e';
    ctx.font = 'bold 20px "JetBrains Mono", monospace';
    ctx.fillText(lyStr, 232, 88);

    ctx.fillStyle = isDark ? '#94a3b8' : '#64748b';
    ctx.font = '500 16px "DM Sans", sans-serif';
    ctx.fillText(`${qtyStr} · Klik untuk Layar 3D`, 22, 118);
  }
}

function paintHoloScreenCanvas(
  canvas: HTMLCanvasElement,
  focus: OfficeFocusId,
  data: SalesDashboardData | null,
  isDark: boolean
) {
  const ctx = canvas.getContext('2d')!;
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  if (focus === 'ALL') return;

  const meta = DIVISION_CAMERA_PRESETS[focus];
  const accent = meta.accentHex;

  // Holographic Glass Panel Background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, h);
  if (isDark) {
    bgGrad.addColorStop(0, 'rgba(11, 18, 36, 0.94)');
    bgGrad.addColorStop(1, 'rgba(15, 23, 42, 0.92)');
  } else {
    bgGrad.addColorStop(0, 'rgba(15, 23, 42, 0.93)');
    bgGrad.addColorStop(1, 'rgba(30, 41, 59, 0.92)');
  }

  drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 26);
  ctx.fillStyle = bgGrad;
  ctx.fill();

  // Subtle holographic scanlines
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.05)';
  ctx.lineWidth = 1;
  for (let sy = 24; sy < h - 20; sy += 12) {
    ctx.beginPath();
    ctx.moveTo(18, sy);
    ctx.lineTo(w - 18, sy);
    ctx.stroke();
  }

  // Outer glowing border
  drawRoundedRect(ctx, 8, 8, w - 16, h - 16, 26);
  ctx.lineWidth = 4;
  ctx.strokeStyle = accent;
  ctx.stroke();

  // Header strip
  drawRoundedRect(ctx, 24, 24, w - 48, 82, 16);
  ctx.fillStyle = 'rgba(30, 41, 59, 0.85)';
  ctx.fill();

  // Left accent bar in header
  drawRoundedRect(ctx, 24, 24, 14, 82, 8);
  ctx.fillStyle = accent;
  ctx.fill();

  // Title & Subtitle
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 30px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(
    focus === 'SMT' ? 'DATA PENCAPAIAN TIM SMT' : `${focus} · ${meta.title.replace(`Divisi ${focus} · `, '')}`,
    54,
    60
  );

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 18px "DM Sans", sans-serif';
  const subHeader =
    focus === 'SMT'
      ? `Total ${data?.smt.total ?? 32} SMT · Periode ${data?.periodLabel ?? '-'}`
      : `Agent Penanggung Jawab: ${meta.agentName} · Periode ${data?.periodLabel ?? '-'}`;
  ctx.fillText(subHeader, 54, 89);

  // Top-right Agent / Total pill + Close [X] button painted inside screen
  if (focus !== 'SMT') {
    drawRoundedRect(ctx, w - 306, 39, 184, 48, 12);
    ctx.fillStyle = accent;
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 20px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`AGENT: ${meta.agentName.toUpperCase()}`, w - 290, 70);
  }

  // Close Button [X] at top right
  drawRoundedRect(ctx, w - 102, 39, 54, 48, 12);
  ctx.fillStyle = 'rgba(225, 29, 72, 0.85)';
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('✕', w - 85, 72);

  if (!data) {
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 24px "DM Sans", sans-serif';
    ctx.fillText('Memuat data spreadsheet live...', 40, 200);
    return;
  }

  if (focus === 'SMT') {
    // 3 Tier Cards: STAR, AVERAGE, POOR
    const tiers = [
      {
        label: 'STAR (≥100%)',
        count: data.smt.star,
        pct: data.smt.starPct,
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.14)',
      },
      {
        label: 'AVERAGE',
        count: data.smt.average,
        pct: data.smt.averagePct,
        color: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.14)',
      },
      {
        label: 'POOR',
        count: data.smt.poor,
        pct: data.smt.poorPct,
        color: '#f43f5e',
        bg: 'rgba(244, 63, 94, 0.14)',
      },
    ];

    const cardW = (w - 84) / 3;
    tiers.forEach((t, idx) => {
      const cx = 24 + idx * (cardW + 18);
      drawRoundedRect(ctx, cx, 124, cardW, 118, 16);
      ctx.fillStyle = t.bg;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = t.color;
      ctx.stroke();

      ctx.fillStyle = t.color;
      ctx.font = 'bold 17px "DM Sans", sans-serif';
      ctx.fillText(t.label, cx + 18, 155);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 40px "JetBrains Mono", monospace';
      ctx.fillText(`${t.count} Org`, cx + 18, 205);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = 'bold 20px "JetBrains Mono", monospace';
      ctx.fillText(`${t.pct.toFixed(1)}%`, cx + cardW - 92, 205);
    });

    // Proportional progress bar
    const barY = 258;
    const barW = w - 48;
    drawRoundedRect(ctx, 24, barY, barW, 18, 9);
    ctx.fillStyle = '#1e293b';
    ctx.fill();

    const starW = Math.round((data.smt.starPct / 100) * barW);
    const avgW = Math.round((data.smt.averagePct / 100) * barW);
    const poorW = Math.max(0, barW - starW - avgW);

    if (starW > 0) {
      ctx.fillStyle = '#10b981';
      ctx.fillRect(24, barY, starW, 18);
    }
    if (avgW > 0) {
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(24 + starW, barY, avgW, 18);
    }
    if (poorW > 0) {
      ctx.fillStyle = '#f43f5e';
      ctx.fillRect(24 + starW + avgW, barY, poorW, 18);
    }

    // Two Columns: Top 5 Star vs 5 Perlu Coaching (Poor/Lowest)
    const sortedTop = [...data.smt.members].sort((a, b) => b.achPct - a.achPct);
    const sortedLow = [...data.smt.members].sort((a, b) => a.achPct - b.achPct);

    const colW = (w - 66) / 2;
    const drawSmtList = (
      x: number,
      title: string,
      titleColor: string,
      rows: typeof sortedTop
    ) => {
      drawRoundedRect(ctx, x, 294, colW, 276, 16);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
      ctx.fill();

      ctx.fillStyle = titleColor;
      ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
      ctx.fillText(title, x + 18, 326);

      rows.slice(0, 5).forEach((m, rIdx) => {
        const ry = 358 + rIdx * 42;
        ctx.fillStyle = rIdx % 2 === 0 ? 'rgba(15, 23, 42, 0.55)' : 'rgba(15, 23, 42, 0.25)';
        drawRoundedRect(ctx, x + 12, ry - 24, colW - 24, 34, 8);
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '600 17px "DM Sans", sans-serif';
        ctx.fillText(truncateText(ctx, `${rIdx + 1}. ${m.name}`, colW - 190), x + 22, ry);

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '500 15px "JetBrains Mono", monospace';
        ctx.fillText(formatIDR(m.sales, true), x + colW - 165, ry);

        ctx.fillStyle =
          m.category === 'STAR' ? '#34d399' : m.category === 'AVERAGE' ? '#fbbf24' : '#fb7185';
        ctx.font = 'bold 16px "JetBrains Mono", monospace';
        ctx.fillText(`${m.achPct.toFixed(0)}%`, x + colW - 66, ry);
      });
    };

    drawSmtList(24, 'TOP 5 PERFORMER SMT', '#34d399', sortedTop);
    drawSmtList(24 + colW + 18, 'FOKUS COACHING (ACH TERENDAH)', '#fb7185', sortedLow);
  } else {
    // Commodity Hologram Data
    const com = data.commodities.find((c) => c.code === focus);
    const valStr = com ? formatIDR(com.currentValue) : 'Rp 0';
    const qtyStr = com ? `${com.currentQty} pcs` : '0 pcs';
    const shareStr = com ? `${com.sharePct.toFixed(1)}% Share` : '-';

    // 3 Metric Boxes
    const boxW = (w - 84) / 3;
    const cards = [
      {
        title: 'PENJUALAN MTD',
        main: formatIDR(com?.currentValue ?? 0, true),
        sub: `${qtyStr} · ${shareStr}`,
        color: '#38bdf8',
      },
      {
        title: `GROWTH vs LY (${data.lyPeriodLabel})`,
        main: formatSignedPct(com?.growthLyPct ?? 0),
        sub: formatIDR(com?.growthLyValue ?? 0, true),
        color: (com?.growthLyPct ?? 0) >= 0 ? '#34d399' : '#fb7185',
      },
      {
        title: `GROWTH vs LM (${data.lmPeriodLabel})`,
        main: formatSignedPct(com?.growthLmPct ?? 0),
        sub: formatIDR(com?.growthLmValue ?? 0, true),
        color: (com?.growthLmPct ?? 0) >= 0 ? '#34d399' : '#fb7185',
      },
    ];

    cards.forEach((c, idx) => {
      const cx = 24 + idx * (boxW + 18);
      drawRoundedRect(ctx, cx, 124, boxW, 118, 16);
      ctx.fillStyle = 'rgba(30, 41, 59, 0.78)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.stroke();

      ctx.fillStyle = '#94a3b8';
      ctx.font = 'bold 15px "DM Sans", sans-serif';
      ctx.fillText(truncateText(ctx, c.title, boxW - 28), cx + 18, 152);

      ctx.fillStyle = c.color;
      ctx.font = 'bold 34px "JetBrains Mono", monospace';
      ctx.fillText(c.main, cx + 18, 198);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 16px "JetBrains Mono", monospace';
      ctx.fillText(c.sub, cx + 18, 226);
    });

    // Bottom Split: Left CMH Segmentation | Right Top 4 Products in this Commodity
    const leftW = 390;
    const rightX = 24 + leftW + 18;
    const rightW = w - rightX - 24;

    // Left: CMH Breakdown for this Commodity
    drawRoundedRect(ctx, 24, 260, leftW, 310, 16);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`SEGMENTASI CMH · ${focus}`, 42, 294);

    const cmhTiers: Array<{ tier: 'CORE' | 'MEDIUM' | 'HIGH'; color: string }> = [
      { tier: 'CORE', color: '#38bdf8' },
      { tier: 'MEDIUM', color: '#f59e0b' },
      { tier: 'HIGH', color: '#a855f7' },
    ];
    const comTotal = Math.max(1, com?.currentValue ?? 1);

    cmhTiers.forEach((item, idx) => {
      const row = data.cmh.find((r) => r.tier === item.tier);
      const cell = row?.byCommodity[focus as CommodityCode] ?? { value: 0, qty: 0 };
      const pct = Math.min(100, (cell.value / comTotal) * 100);
      const ry = 326 + idx * 78;

      ctx.fillStyle = item.color;
      ctx.font = 'bold 17px "JetBrains Mono", monospace';
      ctx.fillText(item.tier, 42, ry);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 18px "JetBrains Mono", monospace';
      ctx.fillText(`${formatIDR(cell.value, true)} (${cell.qty} pcs)`, 142, ry);

      drawRoundedRect(ctx, 42, ry + 14, leftW - 36, 18, 9);
      ctx.fillStyle = '#0f172a';
      ctx.fill();

      const fillW = cell.value > 0 ? Math.max(12, Math.round((pct / 100) * (leftW - 36))) : 0;
      if (fillW > 0) {
        drawRoundedRect(ctx, 42, ry + 14, fillW, 18, 9);
        ctx.fillStyle = item.color;
        ctx.fill();
      }
    });

    // Exact full IDR line at bottom of CMH card
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 15px "JetBrains Mono", monospace';
    ctx.fillText(`Exact: ${valStr}`, 42, 552);

    // Right: Top 4 Products in this Commodity
    drawRoundedRect(ctx, rightX, 260, rightW, 310, 16);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`TOP PRODUK ${focus} (VALUE & QTY)`, rightX + 18, 294);

    const topSkus: ProductPerformance[] = [...data.products]
      .filter((p) => p.commodity === focus)
      .sort((a, b) => b.currentValue - a.currentValue)
      .slice(0, 4);

    if (topSkus.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 18px "DM Sans", sans-serif';
      ctx.fillText('Belum ada transaksi SKU pada periode ini.', rightX + 18, 350);
    } else {
      topSkus.forEach((sku, idx) => {
        const py = 338 + idx * 58;
        drawRoundedRect(ctx, rightX + 14, py - 26, rightW - 28, 48, 10);
        ctx.fillStyle = idx === 0 ? 'rgba(16, 185, 129, 0.14)' : 'rgba(15, 23, 42, 0.55)';
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.font = '600 16px "DM Sans", sans-serif';
        ctx.fillText(truncateText(ctx, `${idx + 1}. ${sku.name}`, rightW - 210), rightX + 26, py);

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 16px "JetBrains Mono", monospace';
        ctx.fillText(formatIDR(sku.currentValue, true), rightX + rightW - 175, py - 4);

        ctx.fillStyle = '#94a3b8';
        ctx.font = '500 13px "JetBrains Mono", monospace';
        ctx.fillText(`${sku.currentQty} pcs · ${sku.cmh}`, rightX + rightW - 175, py + 14);
      });
    }
  }

  // Footer navigation hint inside 3D hologram
  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 16px "DM Sans", sans-serif';
  ctx.fillText(
    '◀ Klik panah kiri/kanan di tepi layar 3D untuk ganti data · Klik ✕ untuk tutup ▶',
    190,
    h - 28
  );
}

function createArrowButtonTexture(direction: 'prev' | 'next'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 96, 96);

  ctx.beginPath();
  ctx.arc(48, 48, 42, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#38bdf8';
  ctx.stroke();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 42px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(direction === 'prev' ? '‹' : '›', 48, 49);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWorkstationDesk(
  accentHex: string,
  monitorTex: THREE.CanvasTexture,
  isSoftwareGl: boolean
): THREE.Group {
  const desk = new THREE.Group();

  const oakMat = new THREE.MeshStandardMaterial({ color: 0xd9c2a3, roughness: 0.65, metalness: 0.05 });
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.7 });
  const screenCaseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3, metalness: 0.6 });
  const screenFaceMat = new THREE.MeshStandardMaterial({
    map: monitorTex,
    emissive: 0xffffff,
    emissiveMap: monitorTex,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });

  const top = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.07, 0.85), oakMat);
  top.position.y = 0.74;
  top.castShadow = !isSoftwareGl;
  top.receiveShadow = true;
  desk.add(top);

  const legGeo = new THREE.BoxGeometry(0.06, 0.72, 0.06);
  [
    [-0.8, 0.36, -0.35],
    [0.8, 0.36, -0.35],
    [-0.8, 0.36, 0.35],
    [0.8, 0.36, 0.35],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(legGeo, frameMat);
    leg.position.set(lx, ly, lz);
    leg.castShadow = !isSoftwareGl;
    desk.add(leg);
  });

  const standNeck = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.22, 0.06), frameMat);
  standNeck.position.set(0, 0.88, -0.22);
  desk.add(standNeck);

  const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.18), frameMat);
  standBase.position.set(0, 0.785, -0.2);
  desk.add(standBase);

  const monitorCase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.44, 0.04), screenCaseMat);
  monitorCase.position.set(0, 1.08, -0.2);
  monitorCase.castShadow = !isSoftwareGl;
  desk.add(monitorCase);

  const monitorFace = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.38), screenFaceMat);
  monitorFace.position.set(0, 1.08, -0.178);
  desk.add(monitorFace);

  const kb = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.015, 0.13),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5 })
  );
  kb.position.set(-0.06, 0.785, 0.12);
  desk.add(kb);

  // Glowing Hologram Emitter Pad on corner of desk
  const emitterPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.15, 0.025, 20),
    new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.6,
    })
  );
  emitterPad.position.set(0.58, 0.788, 0.14);
  desk.add(emitterPad);

  // Ergonomic Chair
  const chairGroup = new THREE.Group();
  chairGroup.position.set(0, 0, 0.65);

  const wheelBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.05, 5), frameMat);
  wheelBase.position.y = 0.05;
  chairGroup.add(wheelBase);

  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.38, 10), frameMat);
  stem.position.y = 0.25;
  chairGroup.add(stem);

  const seatMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.75 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 0.44), seatMat);
  seat.position.y = 0.46;
  seat.castShadow = !isSoftwareGl;
  chairGroup.add(seat);

  const backRest = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.46, 0.06), seatMat);
  backRest.position.set(0, 0.72, 0.2);
  backRest.castShadow = !isSoftwareGl;
  chairGroup.add(backRest);

  desk.add(chairGroup);
  return desk;
}

function createPottedPlant(isSoftwareGl: boolean): THREE.Group {
  const plant = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc2785c, roughness: 0.75 });
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.95 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.2, 0.42, 14), potMat);
  pot.position.y = 0.21;
  pot.castShadow = !isSoftwareGl;
  plant.add(pot);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 14), soilMat);
  soil.position.y = 0.41;
  plant.add(soil);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 0.55, 8),
    new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.8 })
  );
  stem.position.y = 0.65;
  plant.add(stem);

  const leafOffsets: Array<[number, number, number, number, number]> = [
    [0, 1.02, 0, 0.3, 0],
    [0.2, 0.88, 0.12, 0.25, 0.4],
    [-0.2, 0.92, -0.1, 0.24, -0.45],
    [0.12, 0.78, -0.18, 0.22, 0.3],
    [-0.14, 0.8, 0.18, 0.22, -0.35],
  ];
  leafOffsets.forEach(([x, y, z, r, rot]) => {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), leafMat);
    leaf.scale.set(1.25, 0.38, 0.85);
    leaf.position.set(x, y, z);
    leaf.rotation.z = rot;
    leaf.castShadow = !isSoftwareGl;
    plant.add(leaf);
  });

  return plant;
}

function createFurnitureProps(isSoftwareGl: boolean) {
  const oakMat = new THREE.MeshStandardMaterial({ color: 0xb98b58, roughness: 0.6, metalness: 0.05 });
  const darkWalnutMat = new THREE.MeshStandardMaterial({ color: 0x4b3626, roughness: 0.55 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.3, metalness: 0.8 });
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.22, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.25, metalness: 0.85 });

  // BB01: TV Stand Credenza + Widescreen TV
  const bb01Prop = new THREE.Group();
  const credenzaBody = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.42, 0.52), darkWalnutMat);
  credenzaBody.position.y = 0.34;
  credenzaBody.castShadow = !isSoftwareGl;
  bb01Prop.add(credenzaBody);

  const credenzaTop = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.04, 0.56), oakMat);
  credenzaTop.position.y = 0.56;
  bb01Prop.add(credenzaTop);

  [-0.72, 0.72].forEach((lx) => {
    [-0.18, 0.18].forEach((lz) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.14, 8), brassMat);
      leg.position.set(lx, 0.07, lz);
      bb01Prop.add(leg);
    });
  });

  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(1.28, 0.72, 0.05), steelMat);
  tvFrame.position.set(0, 1.05, -0.05);
  tvFrame.castShadow = !isSoftwareGl;
  bb01Prop.add(tvFrame);

  const tvPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.2, 0.64),
    new THREE.MeshStandardMaterial({ color: 0x1e1b4b, emissive: 0x312e81, emissiveIntensity: 0.5, roughness: 0.2 })
  );
  tvPanel.position.set(0, 1.05, -0.022);
  bb01Prop.add(tvPanel);

  // BB02: Coffee Table + Nesting End Table
  const bb02Prop = new THREE.Group();
  const ctTop = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.05, 24), marbleMat);
  ctTop.position.y = 0.42;
  ctTop.castShadow = !isSoftwareGl;
  bb02Prop.add(ctTop);

  const ctRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.02, 8, 24), brassMat);
  ctRing.rotation.x = Math.PI / 2;
  ctRing.position.y = 0.06;
  bb02Prop.add(ctRing);

  [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3].forEach((ang) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.4, 8), brassMat);
    leg.position.set(Math.cos(ang) * 0.42, 0.21, Math.sin(ang) * 0.42);
    bb02Prop.add(leg);
  });

  const nestTop = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 20), oakMat);
  nestTop.position.set(0.75, 0.52, 0.15);
  nestTop.castShadow = !isSoftwareGl;
  bb02Prop.add(nestTop);

  const nestPost = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), steelMat);
  nestPost.position.set(0.75, 0.26, 0.15);
  bb02Prop.add(nestPost);

  // BB04: Open Shelving Unit
  const bb04Prop = new THREE.Group();
  [-0.58, 0.58].forEach((sx) => {
    [-0.2, 0.2].forEach((sz) => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.75, 0.04), steelMat);
      post.position.set(sx, 0.875, sz);
      post.castShadow = !isSoftwareGl;
      bb04Prop.add(post);
    });
  });
  [0.18, 0.65, 1.12, 1.6].forEach((sy, idx) => {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.44), oakMat);
    shelf.position.y = sy;
    shelf.castShadow = !isSoftwareGl;
    bb04Prop.add(shelf);
    const decor = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.2, 0.18),
      new THREE.MeshStandardMaterial({ color: idx % 2 === 0 ? 0x059669 : 0xf59e0b, roughness: 0.45 })
    );
    decor.position.set(idx % 2 === 0 ? -0.28 : 0.25, sy + 0.12, 0);
    bb04Prop.add(decor);
  });

  // BB05: Tall Storage Cabinet
  const bb05Prop = new THREE.Group();
  const cabBody = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.65, 0.52), oakMat);
  cabBody.position.y = 0.92;
  cabBody.castShadow = !isSoftwareGl;
  bb05Prop.add(cabBody);

  const cabPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.1, 0.46), steelMat);
  cabPlinth.position.y = 0.05;
  bb05Prop.add(cabPlinth);

  [-0.29, 0.29].forEach((dx) => {
    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 1.5, 0.03),
      new THREE.MeshStandardMaterial({ color: 0xcba678, roughness: 0.5 })
    );
    door.position.set(dx, 0.92, 0.27);
    bb05Prop.add(door);

    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.22, 0.03), brassMat);
    handle.position.set(dx + (dx < 0 ? 0.21 : -0.21), 0.95, 0.295);
    bb05Prop.add(handle);
  });

  return { bb01Prop, bb02Prop, bb04Prop, bb05Prop };
}

function createTeamPerson(
  shirtHex: string,
  pantsHex: number,
  hairHex: number,
  skinHex: number,
  isSoftwareGl: boolean,
  isSeated: boolean,
  hasGlasses = false
): {
  root: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  headGroup: THREE.Group;
} {
  const root = new THREE.Group();
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.65 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsHex, roughness: 0.78 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinHex, roughness: 0.6 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairHex, roughness: 0.7 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 });

  const makeLeg = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.56, 0);
    const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 0.15), pantsMat);
    legMesh.position.y = -0.24;
    legMesh.castShadow = !isSoftwareGl;
    pivot.add(legMesh);

    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.08, 0.22), shoeMat);
    shoe.position.set(0, -0.52, 0.03);
    pivot.add(shoe);
    return pivot;
  };

  const leftLegPivot = makeLeg(-0.1);
  const rightLegPivot = makeLeg(0.1);
  if (isSeated) {
    leftLegPivot.rotation.x = -Math.PI / 2.2;
    rightLegPivot.rotation.x = -Math.PI / 2.2;
  }
  root.add(leftLegPivot, rightLegPivot);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.52, 0.22), shirtMat);
  torso.position.y = 0.82;
  torso.castShadow = !isSoftwareGl;
  root.add(torso);

  const lanyard = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.14, 0.02),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4 })
  );
  lanyard.position.set(0.07, 0.86, 0.115);
  root.add(lanyard);

  const makeArm = (xOffset: number) => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 1.02, 0);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.42, 0.12), shirtMat);
    arm.position.y = -0.19;
    arm.castShadow = !isSoftwareGl;
    pivot.add(arm);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
    hand.position.y = -0.42;
    pivot.add(hand);
    return pivot;
  };

  const leftArmPivot = makeArm(-0.25);
  const rightArmPivot = makeArm(0.25);
  if (isSeated) {
    leftArmPivot.rotation.x = -Math.PI / 3.2;
    rightArmPivot.rotation.x = -Math.PI / 3.2;
  }
  root.add(leftArmPivot, rightArmPivot);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.12, 0);
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.27, 0.25), skinMat);
  head.position.y = 0.14;
  head.castShadow = !isSoftwareGl;
  headGroup.add(head);

  const hair = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.27), hairMat);
  hair.position.set(0, 0.27, -0.01);
  headGroup.add(hair);

  const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.14, 0.08), hairMat);
  hairBack.position.set(0, 0.18, -0.11);
  headGroup.add(hairBack);

  if (hasGlasses) {
    const glassesMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.2 });
    const leftLens = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.02), glassesMat);
    leftLens.position.set(-0.06, 0.15, 0.13);
    const rightLens = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.02), glassesMat);
    rightLens.position.set(0.06, 0.15, 0.13);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 0.02), glassesMat);
    bridge.position.set(0, 0.155, 0.13);
    headGroup.add(leftLens, rightLens, bridge);
  }

  root.add(headGroup);
  return { root, leftLegPivot, rightLegPivot, leftArmPivot, rightArmPivot, headGroup };
}

export function buildOfficeScene(
  renderer: THREE.WebGLRenderer,
  initialDark: boolean,
  data: SalesDashboardData | null
): OfficeSceneBundle {
  const isSoftwareGl = detectSoftwareWebGL();
  const scene = new THREE.Scene();

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const woodTex = createWoodFloorTexture(maxAniso);

  const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x94a3b8, 0.85);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xfff4e2, 1.45);
  keyLight.position.set(12, 18, 10);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 42;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xe0f2fe, 0.55);
  rimLight.position.set(-10, 8, -10);
  scene.add(rimLight);

  const plinthMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.7 });
  const floorMat = new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.55, metalness: 0.05 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.8 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.4, metalness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xcffafe,
    roughness: 0.1,
    metalness: 0.05,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });

  const basePlinth = new THREE.Mesh(new THREE.BoxGeometry(14.8, 0.45, 14.8), plinthMat);
  basePlinth.position.y = -0.245;
  basePlinth.receiveShadow = true;
  scene.add(basePlinth);

  const floorSlab = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.04, 14.2), floorMat);
  floorSlab.position.y = -0.02;
  floorSlab.receiveShadow = true;
  scene.add(floorSlab);

  const backWallNorth = new THREE.Mesh(new THREE.BoxGeometry(14.4, 3.6, 0.24), wallMat);
  backWallNorth.position.set(0, 1.78, -7.08);
  backWallNorth.receiveShadow = true;
  scene.add(backWallNorth);

  const backWallWest = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.6, 14.4), wallMat);
  backWallWest.position.set(-7.08, 1.78, 0);
  backWallWest.receiveShadow = true;
  scene.add(backWallWest);

  const winFrame = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.2, 5.4), trimMat);
  winFrame.position.set(-7.06, 1.85, 0);
  scene.add(winFrame);

  const winGlass = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.0, 5.1), glassMat);
  winGlass.position.set(-7.05, 1.85, 0);
  scene.add(winGlass);

  // Live Wall KPI Board on North wall
  const kpiCanvas = document.createElement('canvas');
  kpiCanvas.width = 768;
  kpiCanvas.height = 400;
  paintKpiBoardCanvas(kpiCanvas, data, initialDark);
  const kpiBoardTexture = new THREE.CanvasTexture(kpiCanvas);
  kpiBoardTexture.colorSpace = THREE.SRGBColorSpace;
  kpiBoardTexture.anisotropy = maxAniso;

  const kpiBoard = new THREE.Mesh(
    new THREE.BoxGeometry(4.8, 2.5, 0.08),
    [
      trimMat,
      trimMat,
      trimMat,
      trimMat,
      new THREE.MeshStandardMaterial({
        map: kpiBoardTexture,
        emissive: 0xffffff,
        emissiveMap: kpiBoardTexture,
        emissiveIntensity: 0.22,
        roughness: 0.35,
      }),
      trimMat,
    ]
  );
  kpiBoard.position.set(0, 1.9, -6.92);
  scene.add(kpiBoard);

  // Framed Wall Posters of Killua, Gon, Kurapika & Leorio on North & West Interior Walls
  const textureLoader = new THREE.TextureLoader();
  const posterTex1 = textureLoader.load('/assets/aistudio/images__8__b31cc981.jpeg');
  posterTex1.colorSpace = THREE.SRGBColorSpace;
  posterTex1.anisotropy = maxAniso;

  const posterTex2 = textureLoader.load('/assets/aistudio/images__11__8d552db9.jpeg');
  posterTex2.colorSpace = THREE.SRGBColorSpace;
  posterTex2.anisotropy = maxAniso;

  const createWallPoster = (
    tex: THREE.Texture,
    posterW: number,
    posterH: number,
    x: number,
    y: number,
    z: number,
    rotY: number
  ) => {
    const posterGroup = new THREE.Group();
    posterGroup.position.set(x, y, z);
    posterGroup.rotation.y = rotY;

    const outerFrame = new THREE.Mesh(
      new THREE.BoxGeometry(posterW + 0.24, posterH + 0.24, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.55 })
    );
    posterGroup.add(outerFrame);

    const matBoard = new THREE.Mesh(
      new THREE.BoxGeometry(posterW + 0.1, posterH + 0.1, 0.068),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
    );
    posterGroup.add(matBoard);

    const artPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(posterW, posterH),
      new THREE.MeshStandardMaterial({
        map: tex,
        emissive: 0xffffff,
        emissiveMap: tex,
        emissiveIntensity: 0.18,
        roughness: 0.35,
      })
    );
    artPlane.position.z = 0.038;
    posterGroup.add(artPlane);

    const lampBar = new THREE.Mesh(
      new THREE.BoxGeometry(posterW * 0.55, 0.04, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xd4a359, roughness: 0.25, metalness: 0.85 })
    );
    lampBar.position.set(0, posterH / 2 + 0.15, 0.06);
    posterGroup.add(lampBar);

    scene.add(posterGroup);
  };

  // North wall (flanking the central KPI Board)
  createWallPoster(posterTex1, 1.38, 2.45, -4.35, 1.9, -6.93, 0);
  createWallPoster(posterTex2, 1.27, 2.45, 4.35, 1.9, -6.93, 0);

  // West wall (flanking the office glass window)
  createWallPoster(posterTex2, 1.27, 2.45, -6.93, 1.9, -4.65, Math.PI / 2);
  createWallPoster(posterTex1, 1.38, 2.45, -6.93, 1.9, 4.65, Math.PI / 2);

  // Zone floor mats
  const createZoneMat = (x: number, z: number, colorHex: string, id: OfficeFocusId) => {
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(4.4, 0.02, 4.1),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.9, transparent: true, opacity: 0.22 })
    );
    matMesh.position.set(x, 0.01, z);
    matMesh.receiveShadow = true;
    matMesh.userData.divisionId = id;
    matMesh.layers.enable(1);
    return matMesh;
  };

  const clickables: THREE.Object3D[] = [];
  const addClickableZone = (
    id: OfficeFocusId,
    x: number,
    z: number,
    w = 4.4,
    d = 4.1,
    actorName?: string
  ) => {
    const proxy = new THREE.Mesh(
      new THREE.BoxGeometry(w, 2.0, d),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    proxy.position.set(x, 1.0, z);
    proxy.userData.divisionId = id;
    if (actorName) proxy.userData.actorName = actorName;
    proxy.layers.set(1);
    scene.add(proxy);
    clickables.push(proxy);
  };

  scene.add(createZoneMat(-3.8, -3.5, '#4f46e5', 'BB01'));
  scene.add(createZoneMat(3.6, -3.5, '#d97706', 'BB02'));
  scene.add(createZoneMat(-3.8, 3.3, '#059669', 'BB04'));
  scene.add(createZoneMat(3.6, 3.3, '#0d9488', 'BB05'));

  addClickableZone('BB01', -3.8, -3.5, 4.4, 4.1, 'Killua');
  addClickableZone('BB02', 3.6, -3.5, 4.4, 4.1, 'Gon');
  addClickableZone('BB04', -3.8, 3.3, 4.4, 4.1, 'Kurapika');
  addClickableZone('BB05', 3.6, 3.3, 4.4, 4.1, 'Leorio');
  addClickableZone('SMT', 0, 0.2, 3.4, 3.2, 'Tim SMT');

  // Furniture Props & Division Workstations
  const props = createFurnitureProps(isSoftwareGl);
  props.bb01Prop.position.set(-4.7, 0, -4.9);
  scene.add(props.bb01Prop);

  props.bb02Prop.position.set(4.1, 0, -4.6);
  scene.add(props.bb02Prop);

  props.bb04Prop.position.set(-5.2, 0, 4.4);
  scene.add(props.bb04Prop);

  props.bb05Prop.position.set(4.6, 0, 4.5);
  scene.add(props.bb05Prop);

  const monIndigo = createMonitorChartTexture('#6366f1', maxAniso);
  const monAmber = createMonitorChartTexture('#f59e0b', maxAniso);
  const monEmerald = createMonitorChartTexture('#10b981', maxAniso);
  const monTeal = createMonitorChartTexture('#14b8a6', maxAniso);

  const deskBB01 = createWorkstationDesk('#4f46e5', monIndigo, isSoftwareGl);
  deskBB01.position.set(-3.3, 0, -3.2);
  scene.add(deskBB01);

  const deskBB02 = createWorkstationDesk('#d97706', monAmber, isSoftwareGl);
  deskBB02.position.set(3.3, 0, -3.2);
  scene.add(deskBB02);

  const deskBB04 = createWorkstationDesk('#059669', monEmerald, isSoftwareGl);
  deskBB04.position.set(-3.3, 0, 3.0);
  deskBB04.rotation.y = Math.PI;
  scene.add(deskBB04);

  const deskBB05 = createWorkstationDesk('#0d9488', monTeal, isSoftwareGl);
  deskBB05.position.set(3.3, 0, 3.0);
  deskBB05.rotation.y = Math.PI;
  scene.add(deskBB05);

  // Center Manager / SMT Collaboration Table + Holo Emitter Core
  const centerHub = new THREE.Group();
  centerHub.position.set(0, 0, 0.2);
  const hubTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.06, 1.15),
    new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.85 })
  );
  hubTop.position.y = 0.76;
  hubTop.castShadow = !isSoftwareGl;
  centerHub.add(hubTop);

  [
    [-0.95, 0.37, -0.45],
    [0.95, 0.37, -0.45],
    [-0.95, 0.37, 0.45],
    [0.95, 0.37, 0.45],
  ].forEach(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.74, 8), trimMat);
    leg.position.set(lx, ly, lz);
    centerHub.add(leg);
  });

  const smtPad = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.32, 0.035, 24),
    new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x0284c7,
      emissiveIntensity: 0.9,
      roughness: 0.2,
      metalness: 0.7,
    })
  );
  smtPad.position.y = 0.805;
  centerHub.add(smtPad);
  scene.add(centerHub);

  // Indoor Plants
  const p1 = createPottedPlant(isSoftwareGl);
  p1.position.set(-6.1, 0, -6.1);
  scene.add(p1);

  const p2 = createPottedPlant(isSoftwareGl);
  p2.position.set(6.1, 0, -6.1);
  scene.add(p2);

  const p3 = createPottedPlant(isSoftwareGl);
  p3.position.set(-6.1, 0, 6.0);
  scene.add(p3);

  // Selection Floor Ring
  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(0.65, 0.82, 32),
    new THREE.MeshBasicMaterial({ color: 0x059669, side: THREE.DoubleSide, transparent: true, opacity: 0.9 })
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.03;
  selectionRing.visible = false;
  scene.add(selectionRing);

  // Always-visible 3D Floating Commodity & SMT Station Mini-Badges (clickable!)
  const stationBadgeConfigs: Array<{
    id: Exclude<OfficeFocusId, 'ALL'>;
    pos: THREE.Vector3;
    actorName: string;
  }> = [
    { id: 'BB01', pos: new THREE.Vector3(-3.3, 2.05, -2.85), actorName: 'Killua' },
    { id: 'BB02', pos: new THREE.Vector3(3.3, 2.05, -2.85), actorName: 'Gon' },
    { id: 'BB04', pos: new THREE.Vector3(-3.3, 2.05, 2.75), actorName: 'Kurapika' },
    { id: 'BB05', pos: new THREE.Vector3(3.3, 2.05, 2.75), actorName: 'Leorio' },
    { id: 'SMT', pos: new THREE.Vector3(0, 1.85, 0.2), actorName: 'Tim SMT' },
  ];

  const stationBadges: StationBadgeEntry[] = stationBadgeConfigs.map((cfg) => {
    const canvas = document.createElement('canvas');
    canvas.width = 420;
    canvas.height = 148;
    paintStationBadgeCanvas(canvas, cfg.id, data, initialDark);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = maxAniso;

    const spriteMat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(spriteMat);
    sprite.position.copy(cfg.pos);
    sprite.scale.set(2.35, 0.83, 1);
    sprite.userData.divisionId = cfg.id;
    sprite.userData.actorName = cfg.actorName;
    sprite.layers.enable(1);
    scene.add(sprite);
    clickables.push(sprite);

    return {
      id: cfg.id,
      sprite,
      canvas,
      texture,
      baseY: cfg.pos.y,
    };
  });

  // =========================================================================
  // 3D FLOATING HOLOGRAPHIC SCREEN ("Layar Data 3D Melayang")
  // =========================================================================
  const holoAnchorGroup = new THREE.Group();
  holoAnchorGroup.visible = false;
  scene.add(holoAnchorGroup);

  // Hologram Emitter Beam rising from desk/table
  const holoBeamMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.14,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const holoBeam = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 0.22, 1.4, 24, 1, true), holoBeamMat);
  holoBeam.position.y = 0.72;
  holoAnchorGroup.add(holoBeam);

  // Floating Screen Panel Group (orients gently toward camera)
  const holoPanelPivot = new THREE.Group();
  holoPanelPivot.position.y = 2.45;
  holoAnchorGroup.add(holoPanelPivot);

  const holoScreenCanvas = document.createElement('canvas');
  holoScreenCanvas.width = 1024;
  holoScreenCanvas.height = 620;
  const holoScreenTex = new THREE.CanvasTexture(holoScreenCanvas);
  holoScreenTex.colorSpace = THREE.SRGBColorSpace;
  holoScreenTex.anisotropy = maxAniso;

  const holoFrameMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.55,
    metalness: 0.85,
    roughness: 0.2,
  });

  const screenW = 4.0;
  const screenH = 2.42;

  // Metallic top & bottom frame bars
  const topRail = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.16, 0.07, 0.08), holoFrameMat);
  topRail.position.y = screenH / 2 + 0.04;
  holoPanelPivot.add(topRail);

  const bottomRail = new THREE.Mesh(new THREE.BoxGeometry(screenW + 0.16, 0.07, 0.08), holoFrameMat);
  bottomRail.position.y = -screenH / 2 - 0.04;
  holoPanelPivot.add(bottomRail);

  const leftRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, screenH + 0.08, 0.08), holoFrameMat);
  leftRail.position.x = -screenW / 2 - 0.05;
  holoPanelPivot.add(leftRail);

  const rightRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, screenH + 0.08, 0.08), holoFrameMat);
  rightRail.position.x = screenW / 2 + 0.05;
  holoPanelPivot.add(rightRail);

  // Translucent Glass Backing
  const holoGlassBack = new THREE.Mesh(
    new THREE.BoxGeometry(screenW, screenH, 0.03),
    new THREE.MeshPhysicalMaterial({
      color: 0x0f172a,
      roughness: 0.15,
      metalness: 0.1,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    })
  );
  holoPanelPivot.add(holoGlassBack);

  // Front & Back crisp holographic data screen planes
  const holoScreenMat = new THREE.MeshStandardMaterial({
    map: holoScreenTex,
    emissive: 0xffffff,
    emissiveMap: holoScreenTex,
    emissiveIntensity: 0.82,
    roughness: 0.2,
    transparent: true,
    opacity: 0.96,
  });
  const holoFrontPlane = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), holoScreenMat);
  holoFrontPlane.position.z = 0.022;
  holoPanelPivot.add(holoFrontPlane);

  const holoBackPlane = new THREE.Mesh(new THREE.PlaneGeometry(screenW, screenH), holoScreenMat);
  holoBackPlane.position.z = -0.022;
  holoBackPlane.rotation.y = Math.PI;
  holoPanelPivot.add(holoBackPlane);

  // Interactive 3D Buttons mounted on the floating hologram (Close [X], Prev [<], Next [>])
  const holoClickables: THREE.Object3D[] = [];

  const closeHitbox = new THREE.Mesh(
    new THREE.BoxGeometry(0.36, 0.34, 0.2),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  // Matches top-right [✕] button on the 1024x620 canvas
  closeHitbox.position.set(screenW / 2 - 0.3, screenH / 2 - 0.24, 0.04);
  closeHitbox.userData.holoAction = 'close';
  closeHitbox.layers.set(1);
  holoPanelPivot.add(closeHitbox);
  holoClickables.push(closeHitbox);

  const prevArrowTex = createArrowButtonTexture('prev');
  const nextArrowTex = createArrowButtonTexture('next');

  const createHoloNavButton = (
    tex: THREE.CanvasTexture,
    xPos: number,
    action: 'prev' | 'next'
  ) => {
    const btn = new THREE.Mesh(
      new THREE.PlaneGeometry(0.42, 0.42),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    btn.position.set(xPos, 0, 0.05);
    btn.userData.holoAction = action;
    btn.layers.enable(1);
    holoPanelPivot.add(btn);
    holoClickables.push(btn);
  };

  createHoloNavButton(prevArrowTex, -screenW / 2 - 0.34, 'prev');
  createHoloNavButton(nextArrowTex, screenW / 2 + 0.34, 'next');

  // Holo animation state
  let currentHoloFocus: OfficeFocusId = 'ALL';
  let holoScale = 0.001;
  let holoTargetScale = 0;
  let holoYaw = Math.PI / 4;
  const holoOriginTarget = new THREE.Vector3(0, 0.95, 0);

  // =========================================================================
  // TEAM ACTORS (4 Seated Agents: Killua, Gon, Kurapika, Leorio + 4 Walkers)
  // =========================================================================
  const actors: OfficeActor[] = [];

  const spawnActor = (cfg: {
    id: string;
    name: string;
    role: string;
    division: OfficeFocusId;
    mode: 'walk' | 'desk';
    shirtHex: string;
    pantsHex: number;
    hairHex: number;
    skinHex: number;
    pos: THREE.Vector3;
    rotY?: number;
    waypoints?: THREE.Vector3[];
    speed?: number;
    hasGlasses?: boolean;
  }) => {
    const rig = createTeamPerson(
      cfg.shirtHex,
      cfg.pantsHex,
      cfg.hairHex,
      cfg.skinHex,
      isSoftwareGl,
      cfg.mode === 'desk',
      Boolean(cfg.hasGlasses)
    );
    rig.root.position.copy(cfg.pos);
    if (cfg.rotY !== undefined) rig.root.rotation.y = cfg.rotY;
    scene.add(rig.root);

    const hit = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.45, 1.65, 8),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hit.position.y = 0.82;
    hit.userData.divisionId = cfg.division;
    hit.userData.actorName = cfg.name;
    hit.layers.set(1);
    rig.root.add(hit);
    clickables.push(hit);

    actors.push({
      id: cfg.id,
      name: cfg.name,
      role: cfg.role,
      division: cfg.division,
      mode: cfg.mode,
      ...rig,
      waypoints: cfg.waypoints || [],
      waypointIndex: 0,
      pauseTimer: 0,
      walkPhase: Math.random() * Math.PI * 2,
      speed: cfg.speed || 1.35,
      yaw: cfg.rotY || 0,
    });
  };

  // Seated Agents at their computers: Killua, Gon, Kurapika, Leorio
  spawnActor({
    id: 'agent-killua',
    name: 'Killua',
    role: 'Agent BB01 · TV & Media Storage',
    division: 'BB01',
    mode: 'desk',
    shirtHex: '#4f46e5',
    pantsHex: 0x1e293b,
    hairHex: 0xe2e8f0, // Silver hair
    skinHex: 0xf1d2be,
    pos: new THREE.Vector3(-3.3, -0.08, -2.55),
    rotY: Math.PI,
  });

  spawnActor({
    id: 'agent-gon',
    name: 'Gon',
    role: 'Agent BB02 · Occasional Tables',
    division: 'BB02',
    mode: 'desk',
    shirtHex: '#d97706',
    pantsHex: 0x14532d,
    hairHex: 0x064e3b, // Dark forest-black hair
    skinHex: 0xe6b89c,
    pos: new THREE.Vector3(3.3, -0.08, -2.55),
    rotY: Math.PI,
  });

  spawnActor({
    id: 'agent-kurapika',
    name: 'Kurapika',
    role: 'Agent BB04 · Open Shelving',
    division: 'BB04',
    mode: 'desk',
    shirtHex: '#059669',
    pantsHex: 0x1e3a8a,
    hairHex: 0xfacc15, // Golden blonde hair
    skinHex: 0xf3d5c0,
    pos: new THREE.Vector3(-3.3, -0.08, 2.35),
    rotY: 0,
  });

  spawnActor({
    id: 'agent-leorio',
    name: 'Leorio',
    role: 'Agent BB05 · Storage Cabinet',
    division: 'BB05',
    mode: 'desk',
    shirtHex: '#0d9488',
    pantsHex: 0x0f172a,
    hairHex: 0x1e293b,
    skinHex: 0xe2ae8c,
    pos: new THREE.Vector3(3.3, -0.08, 2.35),
    rotY: 0,
    hasGlasses: true,
  });

  // Walking Division & SMT Team Members patrolling the office
  spawnActor({
    id: 'walker-smt-1',
    name: 'Sales Lead · Tim SMT',
    role: 'Koordinasi Target & KPI Board',
    division: 'SMT',
    mode: 'walk',
    shirtHex: '#0f172a',
    pantsHex: 0x475569,
    hairHex: 0x1e1b18,
    skinHex: 0xe6b89c,
    pos: new THREE.Vector3(0, 0, -5.6),
    waypoints: [
      new THREE.Vector3(0, 0, -5.6),
      new THREE.Vector3(-2.1, 0, -1.6),
      new THREE.Vector3(0, 0, 1.5),
      new THREE.Vector3(2.2, 0, -1.5),
    ],
    speed: 1.25,
  });

  spawnActor({
    id: 'walker-bb01-bb02',
    name: 'Tim Merchandising BB01–BB02',
    role: 'Cek Display & Bundling CT',
    division: 'BB02',
    mode: 'walk',
    shirtHex: '#f59e0b',
    pantsHex: 0x1e293b,
    hairHex: 0x2c1e16,
    skinHex: 0xdca583,
    pos: new THREE.Vector3(2.1, 0, -4.6),
    waypoints: [
      new THREE.Vector3(2.1, 0, -4.6),
      new THREE.Vector3(-2.0, 0, -4.6),
      new THREE.Vector3(-1.4, 0, -1.0),
      new THREE.Vector3(1.5, 0, -1.0),
    ],
    speed: 1.15,
  });

  spawnActor({
    id: 'walker-bb04-bb05',
    name: 'Tim Promosi BB04–BB05',
    role: 'Update Promo Cabinet & Shelving',
    division: 'BB05',
    mode: 'walk',
    shirtHex: '#10b981',
    pantsHex: 0x334155,
    hairHex: 0x0f172a,
    skinHex: 0xe6b89c,
    pos: new THREE.Vector3(2.2, 0, 4.6),
    waypoints: [
      new THREE.Vector3(2.2, 0, 4.6),
      new THREE.Vector3(-2.1, 0, 4.6),
      new THREE.Vector3(-1.5, 0, 1.3),
      new THREE.Vector3(1.5, 0, 1.3),
    ],
    speed: 1.3,
  });

  spawnActor({
    id: 'walker-smt-2',
    name: 'Tim SMT · Floor Support',
    role: 'Pendampingan Customer & Closing',
    division: 'SMT',
    mode: 'walk',
    shirtHex: '#3b82f6',
    pantsHex: 0x1e293b,
    hairHex: 0x3b2314,
    skinHex: 0xdca583,
    pos: new THREE.Vector3(-5.6, 0, 0.2),
    waypoints: [
      new THREE.Vector3(-5.6, 0, 0.2),
      new THREE.Vector3(-1.6, 0, 0.2),
      new THREE.Vector3(0, 0, -2.0),
      new THREE.Vector3(5.4, 0, 0.2),
      new THREE.Vector3(0, 0, 2.2),
    ],
    speed: 1.4,
  });

  const updateDataTextures = (nextData: SalesDashboardData | null, isDark: boolean) => {
    paintKpiBoardCanvas(kpiCanvas, nextData, isDark);
    kpiBoardTexture.needsUpdate = true;

    stationBadges.forEach((b) => {
      paintStationBadgeCanvas(b.canvas, b.id, nextData, isDark);
      b.texture.needsUpdate = true;
    });

    if (currentHoloFocus !== 'ALL') {
      paintHoloScreenCanvas(holoScreenCanvas, currentHoloFocus, nextData, isDark);
      holoScreenTex.needsUpdate = true;
    }
  };

  const setTheme = (isDark: boolean, currentData: SalesDashboardData | null) => {
    const bgColor = isDark ? 0x0b1120 : 0xedf2f7;
    scene.background = new THREE.Color(bgColor);
    scene.fog = new THREE.FogExp2(bgColor, 0.011);
    wallMat.color.setHex(isDark ? 0x1e293b : 0xf8fafc);
    plinthMat.color.setHex(isDark ? 0x0f172a : 0xcbd5e1);
    updateDataTextures(currentData, isDark);
  };

  setTheme(initialDark, data);

  const setHoloTarget = (
    focus: OfficeFocusId,
    nextData: SalesDashboardData | null,
    isDark: boolean
  ) => {
    currentHoloFocus = focus;
    if (focus === 'ALL') {
      holoTargetScale = 0;
      stationBadges.forEach((b) => {
        b.sprite.visible = true;
      });
      return;
    }

    const meta = DIVISION_CAMERA_PRESETS[focus];
    holoOriginTarget.copy(meta.holoOrigin);
    if (holoTargetScale === 0) {
      holoAnchorGroup.position.copy(meta.holoOrigin);
      holoScale = 0.08;
    }
    holoTargetScale = 1;
    holoAnchorGroup.visible = true;

    // Update accent color on hologram frame & beam
    holoFrameMat.color.set(meta.accentHex);
    holoFrameMat.emissive.set(meta.accentHex);
    holoBeamMat.color.set(meta.accentHex);

    // Hide the overlapping mini-badge of the active station so the big 3D screen looks super clean
    stationBadges.forEach((b) => {
      b.sprite.visible = b.id !== focus;
    });

    paintHoloScreenCanvas(holoScreenCanvas, focus, nextData, isDark);
    holoScreenTex.needsUpdate = true;
  };

  const stepHoloDisplay = (camera: THREE.Camera, dt: number, elapsed: number) => {
    // Gentle hover bob on the 5 mini station badges
    for (let i = 0; i < stationBadges.length; i++) {
      const b = stationBadges[i];
      b.sprite.position.y = b.baseY + Math.sin(elapsed * 2.0 + i * 1.1) * 0.045;
    }

    if (!holoAnchorGroup.visible && holoTargetScale === 0) return;

    holoScale = THREE.MathUtils.damp(holoScale, holoTargetScale, 10, dt);
    if (holoTargetScale === 0 && holoScale < 0.03) {
      holoAnchorGroup.visible = false;
      return;
    }

    holoAnchorGroup.position.lerp(holoOriginTarget, 1 - Math.exp(-8 * dt));
    holoAnchorGroup.scale.set(holoScale, holoScale, holoScale);

    // Gentle levitation bob on the floating 3D screen
    holoPanelPivot.position.y = 2.42 + Math.sin(elapsed * 2.2) * 0.055;

    // Smoothly turn the floating screen horizontally to face the camera
    const targetYaw = Math.atan2(
      camera.position.x - holoAnchorGroup.position.x,
      camera.position.z - holoAnchorGroup.position.z
    );
    let diff = targetYaw - holoYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    holoYaw += diff * (1 - Math.exp(-7 * dt));
    holoPanelPivot.rotation.y = holoYaw;
  };

  const dispose = () => {
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else if (mesh.material) {
          mesh.material.dispose();
        }
      }
    });
    stationBadges.forEach((b) => {
      b.sprite.material.dispose();
      b.texture.dispose();
    });
    woodTex.dispose();
    monIndigo.dispose();
    monAmber.dispose();
    monEmerald.dispose();
    monTeal.dispose();
    kpiBoardTexture.dispose();
    holoScreenTex.dispose();
    prevArrowTex.dispose();
    nextArrowTex.dispose();
    posterTex1.dispose();
    posterTex2.dispose();
    if (scene.environment) scene.environment.dispose();
  };

  return {
    scene,
    isSoftwareGl,
    actors,
    clickables,
    holoClickables,
    selectionRing,
    kpiBoardTexture,
    isHoloVisible: () => holoAnchorGroup.visible && holoTargetScale > 0.5,
    setHoloTarget,
    stepHoloDisplay,
    setTheme,
    updateDataTextures,
    dispose,
  };
}

const _deltaVec = new THREE.Vector3();

export function stepOfficeActors(actors: OfficeActor[], dt: number, elapsed: number, speedScale: number) {
  const scaledDt = dt * speedScale;
  for (let i = 0; i < actors.length; i++) {
    const actor = actors[i];
    if (actor.mode === 'desk') {
      const t = elapsed * speedScale + i * 1.4;
      actor.leftArmPivot.rotation.x = -Math.PI / 3.2 + Math.sin(t * 7.5) * 0.1;
      actor.rightArmPivot.rotation.x = -Math.PI / 3.2 + Math.cos(t * 7.5) * 0.1;
      actor.headGroup.rotation.y = Math.sin(t * 0.9) * 0.18;
      continue;
    }

    if (actor.waypoints.length === 0) continue;
    if (actor.pauseTimer > 0) {
      actor.pauseTimer -= scaledDt;
      actor.leftLegPivot.rotation.x = THREE.MathUtils.damp(actor.leftLegPivot.rotation.x, 0, 8, scaledDt);
      actor.rightLegPivot.rotation.x = THREE.MathUtils.damp(actor.rightLegPivot.rotation.x, 0, 8, scaledDt);
      actor.leftArmPivot.rotation.x = THREE.MathUtils.damp(actor.leftArmPivot.rotation.x, 0, 8, scaledDt);
      actor.rightArmPivot.rotation.x = -0.35 + Math.sin(elapsed * 3.5 + i) * 0.18;
      actor.headGroup.rotation.y = Math.sin(elapsed * 1.5 + i) * 0.25;
      continue;
    }

    const target = actor.waypoints[actor.waypointIndex];
    _deltaVec.subVectors(target, actor.root.position);
    _deltaVec.y = 0;
    const dist = _deltaVec.length();

    if (dist < 0.12) {
      actor.waypointIndex = (actor.waypointIndex + 1) % actor.waypoints.length;
      actor.pauseTimer = 1.6 + (i % 3) * 0.6;
      continue;
    }

    _deltaVec.normalize();
    const stepDist = Math.min(dist, actor.speed * scaledDt);
    actor.root.position.x += _deltaVec.x * stepDist;
    actor.root.position.z += _deltaVec.z * stepDist;

    const targetYaw = Math.atan2(_deltaVec.x, _deltaVec.z);
    let diff = targetYaw - actor.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    actor.yaw += diff * (1 - Math.exp(-8 * scaledDt));
    actor.root.rotation.y = actor.yaw;

    actor.walkPhase += scaledDt * actor.speed * 5.8;
    const swing = Math.sin(actor.walkPhase) * 0.55;
    actor.leftLegPivot.rotation.x = swing;
    actor.rightLegPivot.rotation.x = -swing;
    actor.leftArmPivot.rotation.x = -swing * 0.7;
    actor.rightArmPivot.rotation.x = swing * 0.7;
    actor.root.position.y = Math.abs(Math.cos(actor.walkPhase)) * 0.03;
    actor.headGroup.rotation.y = THREE.MathUtils.damp(actor.headGroup.rotation.y, 0, 6, scaledDt);
  }
}

export function getCommodityForFocus(
  data: SalesDashboardData,
  focus: OfficeFocusId
): { label: string; value: string; sub: string } {
  if (focus === 'ALL') {
    return {
      label: `Total MTD · ${data.periodLabel}`,
      value: formatIDR(data.kpi.mtd),
      sub: `Ach ${data.kpi.pctMtd.toFixed(1)}% · LY ${formatSignedPct(data.kpi.growthLyPct)}`,
    };
  }
  if (focus === 'SMT') {
    return {
      label: `Data Tim SMT (${data.smt.total} orang)`,
      value: `${data.smt.star} Star · ${data.smt.average} Avg · ${data.smt.poor} Poor`,
      sub: `Productivity Rp ${Math.round(data.kpi.productivity).toLocaleString('id-ID')} / m²`,
    };
  }
  const meta = DIVISION_CAMERA_PRESETS[focus];
  const com = data.commodities.find((c) => c.code === (focus as CommodityCode));
  if (!com) {
    return { label: `${focus} · Agent ${meta.agentName}`, value: '-', sub: '' };
  }
  return {
    label: `${com.code} · ${com.name} (Agent ${meta.agentName})`,
    value: `${formatIDR(com.currentValue)} (${com.currentQty} pcs)`,
    sub: `LY ${formatSignedPct(com.growthLyPct)} · LM ${formatSignedPct(com.growthLmPct)} · Share ${com.sharePct.toFixed(1)}%`,
  };
}

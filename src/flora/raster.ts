import type { Model } from './geometry.ts';

/** Brightness ramp, dark → bright. Index 0 is "empty". */
export const RAMP = ' .,-~:;=!*#$@';
const LEVELS = RAMP.length;

export interface Frame {
  cols: number;
  rows: number;
  /** Ramp index per cell (0 = empty). */
  glyph: Uint8Array;
  /** Material slot per cell. */
  mat: Uint8Array;
  /** 1/z depth buffer. */
  depth: Float32Array;
}

export function createFrame(cols: number, rows: number): Frame {
  const n = Math.max(0, cols * rows);
  return { cols, rows, glyph: new Uint8Array(n), mat: new Uint8Array(n), depth: new Float32Array(n) };
}

export interface View {
  /** Rotation about the vertical axis (radians). */
  yaw: number;
  /** Tilt toward the viewer; negative looks down into the flower. */
  pitch: number;
  /** Cell width / cell height (monospace glyphs are ~0.5–0.6). */
  aspect: number;
  /** Seconds, for flicker. */
  time: number;
  flicker?: boolean;
  /** Camera distance in model radii. */
  camDist?: number;
  /** Fraction of the frame the model's bounding sphere may fill. */
  fill?: number;
}

// Light direction (toward the light), view space: upper-left, in front.
const LX = -0.45, LY = 0.75, LZ = -0.5;
const LL = Math.hypot(LX, LY, LZ);
const lx = LX / LL, ly = LY / LL, lz = LZ / LL;

/**
 * Rotate, project and z-buffer every model point into the frame,
 * shading by Lambert lighting (two-sided) — the donut.c technique.
 */
export function renderFrame(model: Model, f: Frame, view: View): void {
  const { cols, rows, glyph, mat, depth } = f;
  glyph.fill(0);
  depth.fill(0);
  if (cols <= 0 || rows <= 0) return;

  const cy = Math.cos(view.yaw), sy = Math.sin(view.yaw);
  const cp = Math.cos(view.pitch), sp = Math.sin(view.pitch);
  const D = view.camDist ?? 3.2;
  const aspect = view.aspect;
  const halfW = (cols * aspect) / 2;
  const halfH = rows / 2;
  // Unit sphere at nearest depth (D - 1) maps to the smaller half-extent.
  const K = Math.min(halfW, halfH) * (view.fill ?? 0.96) * (D - 1);
  const t = view.time;
  const flick = !!view.flicker;
  const { px, py, pz, nx, ny, nz } = model;
  const mats = model.mat;

  for (let i = 0; i < model.count; i++) {
    const x = px[i], y = py[i], z = pz[i];
    // yaw about Y
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    // pitch about X
    const y2 = y * cp - z1 * sp;
    const z2 = y * sp + z1 * cp;

    const ooz = 1 / (z2 + D);
    const col = (cols / 2 + (x1 * K * ooz) / aspect) | 0;
    const row = (rows / 2 - y2 * K * ooz) | 0;
    if (col < 0 || col >= cols || row < 0 || row >= rows) continue;
    const idx = row * cols + col;
    if (ooz <= depth[idx]) continue;

    // rotate normal identically
    const n0 = nx[i], n1 = ny[i], n2 = nz[i];
    let a = n0 * cy + n2 * sy;
    const bz = -n0 * sy + n2 * cy;
    let b = n1 * cp - bz * sp;
    let c = n1 * sp + bz * cp;
    // two-sided: make the normal face the camera (camera looks along +z)
    if (c > 0) { a = -a; b = -b; c = -c; }

    // Half-Lambert: wraps light around curled petal rims instead of crushing them to black.
    const hl = 0.5 + 0.5 * (a * lx + b * ly + c * lz);
    let lum = 0.06 + 0.94 * hl * hl;
    if (flick) lum *= 0.78 + 0.22 * Math.sin(t * 9 + y * 14 + i * 0.0007);

    depth[idx] = ooz;
    glyph[idx] = 1 + Math.min(LEVELS - 2, Math.floor(lum * (LEVELS - 1)));
    mat[idx] = mats[i];
  }
}

/** Plain-text dump of a frame (for terminals, tests, the fake shell). */
export function frameToString(f: Frame): string {
  const lines: string[] = [];
  for (let r = 0; r < f.rows; r++) {
    let line = '';
    for (let c = 0; c < f.cols; c++) line += RAMP[f.glyph[r * f.cols + c]];
    lines.push(line.replace(/\s+$/, ''));
  }
  return lines.join('\n');
}

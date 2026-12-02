/**
 * Parametric surfaces → sampled point cloud with normals.
 *
 * A flower is a list of surfaces f(u, v) with u, v ∈ [0, 1]. We sample each
 * one on a grid once, compute normals numerically, and normalise the whole
 * model into a unit sphere around the stem axis (x = z = 0). The renderer
 * then only rotates and projects these points every frame.
 */

export type Vec3 = [number, number, number];
export type SurfaceFn = (u: number, v: number) => Vec3;

/** Material slots — each species maps them to colours. */
export const MAT = { petal: 0, petalAlt: 1, center: 2, stem: 3, leaf: 4 } as const;
export type Material = (typeof MAT)[keyof typeof MAT];

export interface Surface {
  fn: SurfaceFn;
  nu: number;
  nv: number;
  mat: Material;
}

export interface Model {
  count: number;
  px: Float32Array;
  py: Float32Array;
  pz: Float32Array;
  nx: Float32Array;
  ny: Float32Array;
  nz: Float32Array;
  mat: Uint8Array;
}

const EPS = 1e-3;
const TAU = Math.PI * 2;

export function buildModel(surfaces: Surface[]): Model {
  let count = 0;
  for (const s of surfaces) count += (s.nu + 1) * (s.nv + 1);

  const m: Model = {
    count,
    px: new Float32Array(count),
    py: new Float32Array(count),
    pz: new Float32Array(count),
    nx: new Float32Array(count),
    ny: new Float32Array(count),
    nz: new Float32Array(count),
    mat: new Uint8Array(count),
  };

  let i = 0;
  for (const s of surfaces) {
    for (let a = 0; a <= s.nu; a++) {
      const u = a / s.nu;
      const u0 = Math.max(0, u - EPS);
      const u1 = Math.min(1, u + EPS);
      for (let b = 0; b <= s.nv; b++) {
        const v = b / s.nv;
        const v0 = Math.max(0, v - EPS);
        const v1 = Math.min(1, v + EPS);
        const p = s.fn(u, v);
        const pu1 = s.fn(u1, v);
        const pu0 = s.fn(u0, v);
        const pv1 = s.fn(u, v1);
        const pv0 = s.fn(u, v0);
        const du0 = pu1[0] - pu0[0], du1 = pu1[1] - pu0[1], du2 = pu1[2] - pu0[2];
        const dv0 = pv1[0] - pv0[0], dv1 = pv1[1] - pv0[1], dv2 = pv1[2] - pv0[2];
        let nx = du1 * dv2 - du2 * dv1;
        let ny = du2 * dv0 - du0 * dv2;
        let nz = du0 * dv1 - du1 * dv0;
        const len = Math.hypot(nx, ny, nz);
        if (len < 1e-12) {
          nx = 0; ny = 1; nz = 0;
        } else {
          nx /= len; ny /= len; nz /= len;
        }
        m.px[i] = p[0]; m.py[i] = p[1]; m.pz[i] = p[2];
        m.nx[i] = nx; m.ny[i] = ny; m.nz[i] = nz;
        m.mat[i] = s.mat;
        i++;
      }
    }
  }

  // Centre vertically, keep the stem axis at x = z = 0, scale to unit radius.
  let minY = Infinity, maxY = -Infinity;
  for (let k = 0; k < count; k++) {
    if (m.py[k] < minY) minY = m.py[k];
    if (m.py[k] > maxY) maxY = m.py[k];
  }
  const cy = (minY + maxY) / 2;
  let r2 = 0;
  for (let k = 0; k < count; k++) {
    m.py[k] -= cy;
    const d = m.px[k] ** 2 + m.py[k] ** 2 + m.pz[k] ** 2;
    if (d > r2) r2 = d;
  }
  const scale = 1 / Math.sqrt(r2 || 1);
  for (let k = 0; k < count; k++) {
    m.px[k] *= scale; m.py[k] *= scale; m.pz[k] *= scale;
  }
  return m;
}

/* ───────────────────────── surface primitives ───────────────────────── */

export interface PetalOpts {
  /** Azimuth around the stem axis (radians). */
  phi: number;
  length: number;
  width: number;
  /** Radial offset of the petal base from the axis. */
  base?: number;
  /** Height of the petal base. */
  y?: number;
  /** Elevation angle at the base and at the tip (0 = horizontal, π/2 = up, >π/2 curls inward). */
  lift0: number;
  lift1: number;
  /** Cross-section cupping; positive raises the edges. */
  cup: number;
  tip?: 'round' | 'point';
  /** Sideways sweep of the petal along its length (flame swirl). */
  twist?: number;
  /** Lateral waviness amplitude. */
  wave?: number;
}

/**
 * A petal is a ribbon whose centreline bends from `lift0` to `lift1`
 * (closed-form integral of a linearly changing angle), widened by a profile
 * and cupped along the centreline normal, then rotated to azimuth `phi`.
 */
export function petal(o: PetalOpts): SurfaceFn {
  const k = o.lift1 - o.lift0;
  const base = o.base ?? 0;
  const y0 = o.y ?? 0;
  const twist = o.twist ?? 0;
  const wave = o.wave ?? 0;
  const pointy = o.tip === 'point';
  return (u, v) => {
    const s = v * 2 - 1;
    const a = o.lift0 + k * u;
    let cr: number, cy: number;
    if (Math.abs(k) < 1e-6) {
      cr = u * Math.cos(a);
      cy = u * Math.sin(a);
    } else {
      cr = (Math.sin(a) - Math.sin(o.lift0)) / k;
      cy = (Math.cos(o.lift0) - Math.cos(a)) / k;
    }
    cr *= o.length;
    cy *= o.length;

    const prof = pointy
      ? Math.pow(Math.sin(Math.PI * u), 0.9) * Math.pow(1 - u, 0.35) * 1.3
      : Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 0.6);
    const w = o.width * prof;
    const off = o.cup * s * s * w;

    const r = base + cr - Math.sin(a) * off;
    const y = y0 + cy + Math.cos(a) * off;
    const lat = s * w + (wave ? Math.sin(u * 9) * wave * u : 0);
    const ph = o.phi + twist * u * u;
    const c = Math.cos(ph), sn = Math.sin(ph);
    return [r * c - lat * sn, y, r * sn + lat * c];
  };
}

/** Vertical stem hanging down from the flower head, with a gentle bend. */
export function stem(length: number, radius: number, bend = 0.12): SurfaceFn {
  return (u, v) => {
    const ang = v * TAU;
    const xo = bend * u * u;
    return [xo + radius * Math.cos(ang), -u * length, radius * Math.sin(ang)];
  };
}

/** Sphere (optionally squashed vertically) centred on the axis at height y. */
export function sphere(r: number, y: number, squash = 1): SurfaceFn {
  return (u, v) => {
    const th = u * Math.PI;
    const ph = v * TAU;
    return [r * Math.sin(th) * Math.cos(ph), y + r * squash * Math.cos(th), r * Math.sin(th) * Math.sin(ph)];
  };
}

/** Open cylinder around the axis from y0 to y1. */
export function cylinder(r: number, y0: number, y1: number): SurfaceFn {
  return (u, v) => {
    const ph = v * TAU;
    return [r * Math.cos(ph), y0 + (y1 - y0) * u, r * Math.sin(ph)];
  };
}

/** Flat disc at height y; `sweep` < 1 leaves a notch (lily pad). `dish` lifts the rim. */
export function disc(radius: number, y: number, sweep = 1, dish = 0): SurfaceFn {
  return (u, v) => {
    const ph = v * TAU * sweep + (1 - sweep) * Math.PI;
    const rr = u * radius;
    return [rr * Math.cos(ph), y + dish * rr * rr, rr * Math.sin(ph)];
  };
}

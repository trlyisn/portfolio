import {
  MAT,
  buildModel,
  cylinder,
  disc,
  petal,
  sphere,
  stem,
  type Model,
  type Surface,
} from './geometry.ts';

/** Colours indexed by material slot: petal, petalAlt, center, stem, leaf. */
export type Palette = [string, string, string, string, string];

export interface Species {
  id: SpeciesId;
  name: string;
  palette: Palette;
  /** Grayscale palette for the mono theme. */
  mono: Palette;
  /** Flame-like brightness flicker. */
  flicker?: boolean;
  build: (withStem: boolean) => Surface[];
}

export type SpeciesId = 'rose' | 'lotus' | 'tulip' | 'ember';

const TAU = Math.PI * 2;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const rose: Species = {
  id: 'rose',
  name: 'rose',
  palette: ['#ff3b6b', '#c41a4a', '#ffd23f', '#3f8f4a', '#5fbf5a'],
  mono: ['#f2f2f2', '#a6a6a6', '#ffffff', '#666666', '#8a8a8a'],
  build(withStem) {
    const s: Surface[] = [];
    const N = 18;
    for (let i = 0; i < N; i++) {
      const t = i / (N - 1);
      s.push({
        fn: petal({
          phi: i * GOLDEN,
          length: lerp(0.32, 0.95, t),
          width: lerp(0.28, 0.62, t),
          base: lerp(0, 0.06, t),
          y: lerp(0.08, 0, t),
          lift0: lerp(1.5, 0.75, t),
          lift1: lerp(2.1, 0.05, t),
          cup: lerp(0.9, 0.45, t),
          tip: 'round',
        }),
        nu: 46,
        nv: 26,
        mat: t < 0.45 ? MAT.petalAlt : MAT.petal,
      });
    }
    // sepals
    for (let i = 0; i < 5; i++) {
      s.push({
        fn: petal({ phi: (i / 5) * TAU + 0.3, length: 0.42, width: 0.11, y: -0.02, lift0: -0.25, lift1: -0.95, cup: 0.3, tip: 'point' }),
        nu: 20,
        nv: 8,
        mat: MAT.leaf,
      });
    }
    if (withStem) {
      s.push({ fn: stem(1.3, 0.035), nu: 60, nv: 10, mat: MAT.stem });
      s.push({
        fn: petal({ phi: 0.4, base: 0.06, y: -0.75, length: 0.55, width: 0.2, lift0: 0.55, lift1: 0.05, cup: 0.35, tip: 'point' }),
        nu: 30,
        nv: 14,
        mat: MAT.leaf,
      });
    }
    return s;
  },
};

const lotus: Species = {
  id: 'lotus',
  name: 'lotus',
  palette: ['#ff8fc8', '#ffd1ea', '#ffd23f', '#2f9e6e', '#2f9e6e'],
  mono: ['#ececec', '#ffffff', '#b8b8b8', '#5c5c5c', '#5c5c5c'],
  build(withStem) {
    const s: Surface[] = [];
    const ring = (n: number, off: number, o: { length: number; width: number; lift0: number; lift1: number; base: number; y: number }, mat: typeof MAT.petal | typeof MAT.petalAlt) => {
      for (let i = 0; i < n; i++) {
        s.push({
          fn: petal({ phi: (i / n) * TAU + off, cup: 0.55, tip: 'point', ...o }),
          nu: 40,
          nv: 20,
          mat,
        });
      }
    };
    ring(8, 0, { length: 0.95, width: 0.36, lift0: 0.22, lift1: 0.75, base: 0.12, y: 0 }, MAT.petal);
    ring(8, Math.PI / 8, { length: 0.85, width: 0.34, lift0: 0.7, lift1: 1.15, base: 0.1, y: 0.02 }, MAT.petal);
    ring(6, 0.2, { length: 0.6, width: 0.3, lift0: 1.15, lift1: 1.6, base: 0.08, y: 0.04 }, MAT.petalAlt);
    // seed pod
    s.push({ fn: cylinder(0.17, 0, 0.16), nu: 8, nv: 40, mat: MAT.center });
    s.push({ fn: disc(0.17, 0.16), nu: 8, nv: 40, mat: MAT.center });
    if (withStem) {
      s.push({ fn: disc(0.95, -0.06, 0.9, 0.06), nu: 40, nv: 120, mat: MAT.leaf });
    }
    return s;
  },
};

const tulip: Species = {
  id: 'tulip',
  name: 'tulip',
  palette: ['#b44cff', '#7e2fd0', '#ffd23f', '#3f8f4a', '#5fbf5a'],
  mono: ['#e8e8e8', '#9e9e9e', '#ffffff', '#666666', '#8a8a8a'],
  build(withStem) {
    const s: Surface[] = [];
    for (let i = 0; i < 3; i++) {
      s.push({
        fn: petal({ phi: (i / 3) * TAU, base: 0.03, length: 1.0, width: 0.62, lift0: 1.15, lift1: 1.75, cup: 1.1, tip: 'round' }),
        nu: 46,
        nv: 26,
        mat: MAT.petal,
      });
      s.push({
        fn: petal({ phi: (i / 3) * TAU + Math.PI / 3, base: 0.01, length: 0.95, width: 0.58, lift0: 1.25, lift1: 1.8, cup: 1.1, tip: 'round' }),
        nu: 46,
        nv: 26,
        mat: MAT.petalAlt,
      });
    }
    if (withStem) {
      s.push({ fn: stem(1.4, 0.04, 0.1), nu: 60, nv: 10, mat: MAT.stem });
      s.push({
        fn: petal({ phi: 0.3, base: 0.04, y: -1.0, length: 1.0, width: 0.22, lift0: 1.0, lift1: 1.45, cup: 0.5, tip: 'point' }),
        nu: 40,
        nv: 14,
        mat: MAT.leaf,
      });
      s.push({
        fn: petal({ phi: 3.4, base: 0.04, y: -1.15, length: 0.85, width: 0.2, lift0: 0.9, lift1: 1.4, cup: 0.5, tip: 'point' }),
        nu: 40,
        nv: 14,
        mat: MAT.leaf,
      });
    }
    return s;
  },
};

/** Ember — a fire-flower: swirling flame petals around a glowing core. */
const ember: Species = {
  id: 'ember',
  name: 'ember',
  palette: ['#ff5a1f', '#ffb000', '#fff1a8', '#6b3a1f', '#ff3b1f'],
  mono: ['#dedede', '#ffffff', '#ffffff', '#555555', '#999999'],
  flicker: true,
  build(withStem) {
    const s: Surface[] = [];
    for (let i = 0; i < 10; i++) {
      s.push({
        fn: petal({ phi: (i / 10) * TAU, base: 0.08, length: 1.0, width: 0.2, lift0: 0.15, lift1: 1.7, cup: 0.4, twist: 0.9, wave: 0.05, tip: 'point' }),
        nu: 50,
        nv: 14,
        mat: MAT.petal,
      });
    }
    for (let i = 0; i < 7; i++) {
      s.push({
        fn: petal({ phi: (i / 7) * TAU + 0.3, base: 0.05, length: 0.7, width: 0.16, lift0: 0.9, lift1: 1.9, cup: 0.4, twist: -0.7, tip: 'point' }),
        nu: 40,
        nv: 12,
        mat: MAT.petalAlt,
      });
    }
    s.push({ fn: sphere(0.16, 0.08), nu: 24, nv: 40, mat: MAT.center });
    if (withStem) {
      s.push({ fn: stem(1.2, 0.035, 0.08), nu: 60, nv: 10, mat: MAT.stem });
      s.push({
        fn: petal({ phi: 0.6, base: 0.05, y: -0.7, length: 0.55, width: 0.14, lift0: 0.3, lift1: 1.3, cup: 0.3, twist: 0.6, tip: 'point' }),
        nu: 30,
        nv: 10,
        mat: MAT.leaf,
      });
    }
    return s;
  },
};

export const SPECIES: Record<SpeciesId, Species> = { rose, lotus, tulip, ember };
export const SPECIES_IDS = Object.keys(SPECIES) as SpeciesId[];

const cache = new Map<string, Model>();

/** Build (once) and return the sampled model for a species. */
export function getModel(id: SpeciesId, withStem: boolean): Model {
  const key = `${id}:${withStem ? 1 : 0}`;
  let m = cache.get(key);
  if (!m) {
    m = buildModel(SPECIES[id].build(withStem));
    cache.set(key, m);
  }
  return m;
}

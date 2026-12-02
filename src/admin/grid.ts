import type { GridPos, Tile } from '../content/types.ts';

export const COLS = 12;
export const MIN_W = 2;
export const MIN_H = 3;

export function overlaps(a: GridPos, b: GridPos): boolean {
  return a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;
}

/** True if `pos` for tile `id` would overlap any other tile. */
export function collides(tiles: Tile[], id: string, pos: GridPos): boolean {
  return tiles.some((t) => t.id !== id && overlaps(t.layout, pos));
}

export function clampPos(p: GridPos): GridPos {
  const w = Math.max(MIN_W, Math.min(COLS, Math.round(p.w)));
  const h = Math.max(MIN_H, Math.round(p.h));
  const x = Math.max(0, Math.min(COLS - w, Math.round(p.x)));
  const y = Math.max(0, Math.round(p.y));
  return { x, y, w, h };
}

/** First row below every tile — where new tiles go. */
export function bottomRow(tiles: Tile[]): number {
  return tiles.reduce((m, t) => Math.max(m, t.layout.y + t.layout.h), 0);
}

/** Convert a pointer delta in px to whole grid steps. */
export function pxToCells(dxPx: number, dyPx: number, gridWidth: number, rowPx: number, gapPx: number) {
  const colPx = (gridWidth - gapPx * (COLS - 1)) / COLS;
  return { dx: Math.round(dxPx / (colPx + gapPx)), dy: Math.round(dyPx / (rowPx + gapPx)) };
}

const STEP: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** Keyboard layout: arrows move one cell, Shift+arrows resize. Null for keys that aren't arrows. */
export function nudge(p: GridPos, key: string, resize: boolean): GridPos | null {
  const d = STEP[key];
  if (!d) return null;
  const [dx, dy] = d;
  // Resizing keeps the top-left corner fixed, so width stops at the right edge.
  return clampPos(resize ? { ...p, w: Math.min(COLS - p.x, p.w + dx), h: p.h + dy } : { ...p, x: p.x + dx, y: p.y + dy });
}

export function describePos(p: GridPos): string {
  return `column ${p.x + 1}, row ${p.y + 1}, ${p.w} wide, ${p.h} tall`;
}

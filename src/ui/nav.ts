import type { Tile } from '../content/types.ts';

/** Tiles in mobile stacking order. */
export function mobileOrder(tiles: Tile[]): Map<string, number> {
  const sorted = [...tiles].sort((a, b) => {
    const ka = a.mobileOrder ?? 1000 + a.layout.y * 100 + a.layout.x;
    const kb = b.mobileOrder ?? 1000 + b.layout.y * 100 + b.layout.x;
    return ka - kb;
  });
  return new Map(sorted.map((t, i) => [t.id, i]));
}

/** Tiles you can navigate to (status bar windows, terminal `ls`/`open`), numbered by position. */
export function navTiles(tiles: Tile[], isAdmin: boolean): Tile[] {
  const visible = tiles.filter((t) => (isAdmin || t.visibility === 'public') && t.type !== 'flower');
  const order = mobileOrder(visible);
  return visible.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}

/** Scroll a tile into view and focus it. */
export function jumpToTile(id: string): void {
  const el = document.getElementById(`tile-${id}`);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  el.focus({ preventScroll: true });
}

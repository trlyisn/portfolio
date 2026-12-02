import { tileToRows, type ItemRow, type TileRow } from '../content/mapping.ts';
import type { Tile } from '../content/types.ts';

/** What has to be written to turn `prev` into `next` (either may be null for create/delete). */
export interface TileChanges {
  upsertTile?: TileRow;
  deleteTile?: string;
  upsertItems: ItemRow[];
  deleteItems: string[];
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function diffTile(prev: Tile | null, next: Tile | null): TileChanges {
  const p = prev ? tileToRows(prev) : null;
  const n = next ? tileToRows(next) : null;
  const out: TileChanges = { upsertItems: [], deleteItems: [] };

  if (!n) {
    // Deleting the tile cascades to its items in the database.
    if (p) out.deleteTile = p.tile.id;
    return out;
  }
  if (!p || !same(p.tile, n.tile)) out.upsertTile = n.tile;

  const before = new Map((p?.items ?? []).map((i) => [i.id, i]));
  for (const it of n.items) {
    const old = before.get(it.id);
    if (!old || !same(old, it)) out.upsertItems.push(it);
    before.delete(it.id);
  }
  out.deleteItems = [...before.keys()];
  return out;
}

export function isEmpty(c: TileChanges): boolean {
  return !c.upsertTile && !c.deleteTile && c.upsertItems.length === 0 && c.deleteItems.length === 0;
}

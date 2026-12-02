import type { GridPos, LinkGroup, SiteContent, Settings, Tile, TileType, Visibility } from './types.ts';

/**
 * Database rows <-> SiteContent.
 *
 * Tiles hold their own config in `data`. List entries (projects, notes, files,
 * socials, links) are separate `items` rows so row-level security can hide
 * private ones; they are folded back into tile data here.
 */

export interface SettingsRow {
  data: Omit<Settings, 'updatedAt'>;
  updated_at?: string;
}

export interface TileRow {
  id: string;
  type: TileType;
  title: string;
  visibility: Visibility;
  layout: GridPos;
  mobile_order: number | null;
  data: Record<string, unknown>;
  updated_at?: string;
}

export interface ItemRow {
  id: string;
  tile_id: string;
  position: number;
  visibility: Visibility;
  data: Record<string, unknown>;
  updated_at?: string;
}

export interface Rows {
  settings: SettingsRow;
  tiles: TileRow[];
  items: ItemRow[];
}

/** Which tile-data key holds the item list, per tile type. Links are special (grouped). */
const LIST_KEY: Partial<Record<TileType, string>> = {
  projects: 'items',
  notes: 'items',
  files: 'items',
  contact: 'socials',
};

type Loose = Record<string, unknown> & { id: string; visibility: Visibility };

function rowToItem(r: ItemRow): Loose {
  return { ...r.data, id: r.id, visibility: r.visibility };
}

function itemToRow(tileId: string, item: Loose, position: number, extra: Record<string, unknown> = {}): ItemRow {
  const { id, visibility, ...data } = item;
  return { id, tile_id: tileId, position, visibility, data: { ...data, ...extra } };
}

export function assemble(rows: Rows): SiteContent {
  const byTile = new Map<string, ItemRow[]>();
  for (const it of [...rows.items].sort((a, b) => a.position - b.position)) {
    const list = byTile.get(it.tile_id);
    if (list) list.push(it);
    else byTile.set(it.tile_id, [it]);
  }

  let updated = rows.settings.updated_at ?? '';
  const bump = (t?: string) => {
    if (t && t > updated) updated = t;
  };

  const tiles = [...rows.tiles]
    .sort((a, b) => a.layout.y - b.layout.y || a.layout.x - b.layout.x)
    .map((r): Tile => {
      bump(r.updated_at);
      const its = byTile.get(r.id) ?? [];
      its.forEach((i) => bump(i.updated_at));
      const data: Record<string, unknown> = { ...r.data };
      const key = LIST_KEY[r.type];
      if (key) data[key] = its.map(rowToItem);
      if (r.type === 'links') {
        const groups = (r.data.groups as { id: string; name: string }[] | undefined) ?? [];
        data.groups = groups.map(
          (g): LinkGroup => ({
            id: g.id,
            name: g.name,
            links: its
              .filter((i) => i.data.group === g.id)
              .map((i) => {
                const { group: _group, ...rest } = rowToItem(i);
                return rest as unknown as LinkGroup['links'][number];
              }),
          }),
        );
      }
      return {
        id: r.id,
        type: r.type,
        title: r.title,
        visibility: r.visibility,
        layout: r.layout,
        ...(r.mobile_order != null ? { mobileOrder: r.mobile_order } : {}),
        data,
      } as Tile;
    });

  return {
    settings: { ...rows.settings.data, updatedAt: updated || new Date(0).toISOString() },
    tiles,
  };
}

/** One tile → its tile row plus its item rows. */
export function tileToRows(t: Tile): { tile: TileRow; items: ItemRow[] } {
  const items: ItemRow[] = [];
  const data: Record<string, unknown> = { ...(t.data as unknown as Record<string, unknown>) };
  const key = LIST_KEY[t.type];
  if (key) {
    const list = (data[key] as Loose[] | undefined) ?? [];
    list.forEach((it, i) => items.push(itemToRow(t.id, it, i)));
    delete data[key];
  }
  if (t.type === 'links') {
    let pos = 0;
    data.groups = t.data.groups.map((g) => {
      for (const l of g.links) items.push(itemToRow(t.id, l as unknown as Loose, pos++, { group: g.id }));
      return { id: g.id, name: g.name };
    });
  }
  return {
    tile: {
      id: t.id,
      type: t.type,
      title: t.title,
      visibility: t.visibility,
      layout: t.layout,
      mobile_order: t.mobileOrder ?? null,
      data,
    },
    items,
  };
}

export function settingsToRow(s: Settings): SettingsRow {
  const { updatedAt: _u, ...data } = s;
  return { data };
}

export function disassemble(content: SiteContent): Rows {
  const tiles: TileRow[] = [];
  const items: ItemRow[] = [];
  for (const t of content.tiles) {
    const r = tileToRows(t);
    tiles.push(r.tile);
    items.push(...r.items);
  }
  return { settings: settingsToRow(content.settings), tiles, items };
}

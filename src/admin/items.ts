import type { FileItem, LinkItem, Note, Project, Social, Tile, Visibility } from '../content/types.ts';

/** Any list entry a tile can hold. */
export type AnyItem = Project | Note | FileItem | Social | LinkItem;
export type ItemKind = 'project' | 'note' | 'file' | 'social' | 'link';

export function itemKind(tile: Tile): ItemKind | null {
  switch (tile.type) {
    case 'projects': return 'project';
    case 'notes': return 'note';
    case 'files': return 'file';
    case 'contact': return 'social';
    case 'links': return 'link';
    default: return null;
  }
}

/**
 * Apply `fn` to every item list inside a tile (links have one list per group)
 * and return the new tile. All item operations are built on this.
 */
export function mapLists(tile: Tile, fn: (list: AnyItem[], groupId?: string) => AnyItem[]): Tile {
  switch (tile.type) {
    case 'projects':
    case 'notes':
    case 'files':
      return { ...tile, data: { ...tile.data, items: fn(tile.data.items) as never } } as Tile;
    case 'contact':
      return { ...tile, data: { ...tile.data, socials: fn(tile.data.socials) as Social[] } };
    case 'links':
      return {
        ...tile,
        data: { ...tile.data, groups: tile.data.groups.map((g) => ({ ...g, links: fn(g.links, g.id) as LinkItem[] })) },
      };
    default:
      return tile;
  }
}

export function findItem(tile: Tile, id: string): { item: AnyItem; groupId?: string } | null {
  let found: { item: AnyItem; groupId?: string } | null = null;
  mapLists(tile, (list, groupId) => {
    const it = list.find((i) => i.id === id);
    if (it) found = { item: it, groupId };
    return list;
  });
  return found;
}

export const replaceItem = (tile: Tile, item: AnyItem) => mapLists(tile, (l) => l.map((i) => (i.id === item.id ? item : i)));

export const removeItem = (tile: Tile, id: string) => mapLists(tile, (l) => l.filter((i) => i.id !== id));

export const setItemVisibility = (tile: Tile, id: string, visibility: Visibility) =>
  mapLists(tile, (l) => l.map((i) => (i.id === id ? { ...i, visibility } : i)));

export function moveItem(tile: Tile, id: string, dir: -1 | 1): Tile {
  return mapLists(tile, (l) => {
    const i = l.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= l.length) return l;
    const copy = [...l];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    return copy;
  });
}

/** Append to the tile's list (for links: to the given group, default first). */
export function addItem(tile: Tile, item: AnyItem, groupId?: string): Tile {
  if (tile.type === 'links') {
    const target = groupId ?? tile.data.groups[0]?.id;
    return mapLists(tile, (l, g) => (g === target ? [...l, item] : l));
  }
  return mapLists(tile, (l) => [...l, item]);
}

/** Move a link into another group (keeps it at the end of that group). */
export function moveLinkToGroup(tile: Tile, id: string, groupId: string): Tile {
  if (tile.type !== 'links') return tile;
  const found = findItem(tile, id);
  if (!found || found.groupId === groupId) return tile;
  return addItem(removeItem(tile, id), found.item, groupId);
}

export function newId(prefix: string): string {
  return `${prefix}_${crypto.randomUUID().slice(0, 8)}`;
}

export function blankItem(kind: ItemKind): AnyItem {
  const base = { visibility: 'public' as Visibility };
  switch (kind) {
    case 'project':
      return { ...base, id: newId('p'), title: 'New project', summary: '', tags: [], links: [], year: String(new Date().getFullYear()), status: 'active' };
    case 'note':
      return { ...base, id: newId('n'), title: 'New note', body: '', updatedAt: new Date().toISOString() };
    case 'file':
      return { ...base, id: newId('f'), name: '', size: 0 };
    case 'social':
      return { ...base, id: newId('s'), label: 'site', handle: '', url: 'https://' };
    case 'link':
      return { ...base, id: newId('l'), label: 'New link', url: 'https://', glyph: '◆' };
  }
}

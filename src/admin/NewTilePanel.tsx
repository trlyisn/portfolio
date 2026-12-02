import { useContent } from '../content/ContentContext.tsx';
import type { GridPos, Tile, TileType } from '../content/types.ts';
import { useEditor } from './EditorContext.tsx';
import { bottomRow } from './grid.ts';
import { newId } from './items.ts';

const KINDS: { type: TileType; label: string; desc: string; size: [number, number] }[] = [
  { type: 'projects', label: 'projects', desc: 'list of projects with tags and links', size: [6, 10] },
  { type: 'links', label: 'bookmarks', desc: 'grouped links', size: [3, 8] },
  { type: 'notes', label: 'notes', desc: 'markdown notes, collapsible', size: [6, 8] },
  { type: 'files', label: 'files', desc: 'uploads you can share or keep private', size: [3, 6] },
  { type: 'about', label: 'text', desc: 'one markdown block', size: [4, 8] },
  { type: 'contact', label: 'contact', desc: 'email + social links', size: [3, 8] },
  { type: 'identity', label: 'profile', desc: 'name, handle, tagline', size: [4, 7] },
  { type: 'status', label: 'status', desc: 'uptime, clock, custom lines', size: [3, 7] },
  { type: 'flower', label: 'flower', desc: 'a small rotating flower', size: [3, 6] },
  { type: 'hero', label: 'big flower', desc: 'large interactive flower', size: [6, 14] },
];

function blankData(type: TileType): Record<string, unknown> {
  switch (type) {
    case 'hero': return { species: 'rose', caption: '' };
    case 'flower': return { species: 'random' };
    case 'identity': return { name: 'NAME', handle: '', tagline: '', location: '', status: '' };
    case 'about': return { body: '' };
    case 'projects':
    case 'notes':
    case 'files': return { items: [] };
    case 'links': return { groups: [{ id: newId('g'), name: 'links', links: [] }] };
    case 'status': return { lines: [] };
    case 'contact': return { email: '', note: '', socials: [] };
  }
}

export function NewTilePanel() {
  const { content } = useContent();
  const { commitTile, openPanel } = useEditor();

  const create = async (k: (typeof KINDS)[number]) => {
    const layout: GridPos = { x: 0, y: bottomRow(content.tiles), w: k.size[0], h: k.size[1] };
    const tile = { id: newId('t'), type: k.type, title: k.label, visibility: 'public', layout, data: blankData(k.type) } as Tile;
    const ok = await commitTile(null, tile);
    if (ok) {
      openPanel({ kind: 'tile', tileId: tile.id });
      requestAnimationFrame(() => document.getElementById(`tile-${tile.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }));
    }
  };

  return (
    <ul className="kind-list">
      {KINDS.map((k) => (
        <li key={k.type}>
          <button type="button" className="btn kind" onClick={() => void create(k)}>
            <span>{k.label}</span>
            <span className="dim">{k.desc}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

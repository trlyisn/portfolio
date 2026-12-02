import type { ReactNode } from 'react';
import type { Tile, Visibility } from '../content/types.ts';
import { useEditor } from './EditorContext.tsx';
import { ConfirmButton } from './fields.tsx';
import { deleteObject } from './files.ts';
import { addItem, blankItem, findItem, itemKind, moveItem, removeItem, setItemVisibility } from './items.ts';

/**
 * Wraps one list entry. In edit mode it adds a small toolbar:
 * edit · ↑ · ↓ · public/private · delete. Private entries are marked for the admin.
 */
export function ItemShell({ tile, item, children, as: Tag = 'li' }: { tile: Tile; item: { id: string; visibility: Visibility }; children: ReactNode; as?: 'li' | 'div' }) {
  const { editing, openPanel, commitTile, savedTile, draft } = useEditor();
  const priv = item.visibility === 'private';
  const cls = `item-shell${priv ? ' is-private' : ''}${editing ? ' editing' : ''}`;

  if (!editing) {
    return (
      <Tag className={cls}>
        {children}
        {priv && <span className="badge">private</span>}
      </Tag>
    );
  }

  // Quick actions apply to the saved tile (not a draft of another item).
  const saved = savedTile(tile.id);
  const quick = (fn: (t: Tile) => Tile) => saved && !draft && void commitTile(saved, fn(saved));
  const isSaved = !!saved && !!findItem(saved, item.id);

  return (
    <Tag className={cls}>
      {children}
      <span className="item-tools" role="toolbar" aria-label="entry tools">
        <button type="button" className="btn ghost" onClick={() => openPanel({ kind: 'item', tileId: tile.id, itemId: item.id, isNew: false })}>
          edit
        </button>
        {isSaved && (
          <>
            <button type="button" className="btn ghost" aria-label="move up" onClick={() => quick((t) => moveItem(t, item.id, -1))}>
              ↑
            </button>
            <button type="button" className="btn ghost" aria-label="move down" onClick={() => quick((t) => moveItem(t, item.id, 1))}>
              ↓
            </button>
            <button
              type="button"
              className="btn ghost"
              aria-label={priv ? 'make public' : 'make private'}
              title="files must be re-saved from the edit form to move between public and private storage"
              disabled={tile.type === 'files'}
              onClick={() => quick((t) => setItemVisibility(t, item.id, priv ? 'public' : 'private'))}
            >
              {priv ? 'private' : 'public'}
            </button>
            <ConfirmButton
              className="ghost"
              label="delete entry"
              onConfirm={() => {
                const f = findItem(saved!, item.id)?.item;
                quick((t) => removeItem(t, item.id));
                if (tile.type === 'files' && f) void deleteObject(f as never);
              }}
            >
              ✕
            </ConfirmButton>
          </>
        )}
      </span>
    </Tag>
  );
}

/** "+ add" button at the end of a list (edit mode only). */
export function AddItem({ tile, groupId }: { tile: Tile; groupId?: string }) {
  const { editing, openPanel, setDraft, savedTile } = useEditor();
  const kind = itemKind(tile);
  if (!editing || !kind) return null;
  return (
    <button
      type="button"
      className="btn ghost add-item"
      onClick={() => {
        const saved = savedTile(tile.id);
        if (!saved) return;
        const item = blankItem(kind);
        openPanel({ kind: 'item', tileId: tile.id, itemId: item.id, isNew: true });
        setDraft(addItem(saved, item, groupId));
      }}
    >
      + add {kind}
    </button>
  );
}

import { useState, type CSSProperties, type ReactNode } from 'react';
import type { Tile as TileModel } from '../content/types.ts';
import { useEditor } from '../admin/EditorContext.tsx';
import { useTileDrag } from '../admin/useTileDrag.ts';

/** Bordered pane with its title set into the top border, tmux/TUI style. Gains move/resize/settings in edit mode. */
export function TileFrame({ tile, order, children, bare = false }: { tile: TileModel; order: number; children: ReactNode; bare?: boolean }) {
  const { editing, openPanel, commitTile, savedTile, panel } = useEditor();
  const drag = useTileDrag(tile);
  const [renaming, setRenaming] = useState(false);

  const { x, y, w, h } = drag.preview ?? tile.layout;
  const style = { '--x': x + 1, '--y': y + 1, '--w': w, '--h': h, '--mo': order } as CSSProperties;
  const active = panel && 'tileId' in panel && panel.tileId === tile.id;
  const cls = ['tile', `tile-${tile.type}`, editing && 'editing', drag.dragging && 'dragging', drag.invalid && 'invalid', active && 'active'].filter(Boolean).join(' ');

  const rename = (title: string) => {
    setRenaming(false);
    const saved = savedTile(tile.id);
    const t = title.trim();
    if (saved && t && t !== saved.title) void commitTile(saved, { ...saved, title: t });
  };

  return (
    <section id={`tile-${tile.id}`} className={cls} style={style} aria-labelledby={`tile-${tile.id}-title`} tabIndex={-1}>
      <header
        className="tile-title"
        {...(editing ? drag.moveHandlers : {})}
        onDoubleClick={() => editing && setRenaming(true)}
        title={editing ? 'drag to move · double-click title to rename' : undefined}
      >
        <span className="dim">┤</span>
        {editing && renaming ? (
          <input
            className="rename"
            defaultValue={tile.title}
            autoFocus
            aria-label="tile title"
            onPointerDown={(e) => e.stopPropagation()}
            onBlur={(e) => rename(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') rename(e.currentTarget.value);
              if (e.key === 'Escape') setRenaming(false);
            }}
          />
        ) : (
          <h2 id={`tile-${tile.id}-title`}>{tile.title}</h2>
        )}
        <span className="dim">├</span>
        {tile.visibility === 'private' && <span className="badge">private</span>}
      </header>

      {editing && (
        <div className="tile-tools" role="toolbar" aria-label={`${tile.title} tools`}>
          <button type="button" className="btn ghost" onClick={() => openPanel({ kind: 'tile', tileId: tile.id })}>
            ⚙ edit
          </button>
          <button type="button" className="btn ghost tile-layout" aria-describedby={`tile-${tile.id}-layout-help`} {...drag.keyHandlers}>
            layout
          </button>
          <button
            type="button"
            className="btn ghost"
            onClick={() => {
              const saved = savedTile(tile.id);
              if (saved) void commitTile(saved, { ...saved, visibility: saved.visibility === 'public' ? 'private' : 'public' });
            }}
          >
            {tile.visibility}
          </button>
        </div>
      )}

      <div className={bare ? 'tile-body bare' : 'tile-body'}>{children}</div>

      {editing && (
        <>
          <span id={`tile-${tile.id}-layout-help`} className="sr-only">
            arrow keys move, shift and arrow keys resize, enter saves, escape cancels
          </span>
          <span className="sr-only" role="status" aria-live="polite">
            {drag.announce}
          </span>
        </>
      )}
      {editing && <div className="resize-handle" aria-hidden="true" {...drag.resizeHandlers} title="drag to resize" />}
    </section>
  );
}

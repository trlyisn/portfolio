import { useEffect, type ReactNode } from 'react';
import { useEditor } from './EditorContext.tsx';
import { HistoryPanel } from './HistoryPanel.tsx';
import { ItemForm } from './ItemForm.tsx';
import { NewTilePanel } from './NewTilePanel.tsx';
import { SettingsPanel } from './SettingsPanel.tsx';
import { TileForm } from './TileForm.tsx';

/** Right-hand drawer hosting whichever editor is open. */
export function PanelHost() {
  const { panel, closePanel, base } = useEditor();

  useEffect(() => {
    if (!panel) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && closePanel();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [panel, closePanel]);

  if (!panel) return null;

  let title = '';
  let body: ReactNode = null;
  if (panel.kind === 'settings') {
    title = 'settings';
    body = <SettingsPanel />;
  } else if (panel.kind === 'history') {
    title = 'history';
    body = <HistoryPanel />;
  } else if (panel.kind === 'newTile') {
    title = 'new tile';
    body = <NewTilePanel />;
  } else {
    // Forms diff against the *saved* tile, never the draft.
    const original = base.tiles.find((t) => t.id === panel.tileId);
    if (!original) {
      body = <p className="dim">this tile no longer exists.</p>;
    } else if (panel.kind === 'tile') {
      title = `tile: ${original.title}`;
      body = <TileForm key={original.id} original={original} />;
    } else {
      title = panel.isNew ? 'new entry' : 'edit entry';
      body = <ItemForm key={panel.itemId} original={original} itemId={panel.itemId} isNew={panel.isNew} />;
    }
  }

  return (
    <aside className="panel" aria-label={title}>
      <header className="panel-head">
        <h2>{title}</h2>
        <button type="button" className="btn ghost" onClick={closePanel} aria-label="close panel">
          ✕
        </button>
      </header>
      <div className="panel-body">{body}</div>
    </aside>
  );
}

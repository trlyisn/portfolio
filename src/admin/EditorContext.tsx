import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { ContentOverride, useContent } from '../content/ContentContext.tsx';
import { settingsToRow } from '../content/mapping.ts';
import { supabase } from '../content/supabase.ts';
import type { Settings, SiteContent, Tile } from '../content/types.ts';
import { diffTile, isEmpty, type TileChanges } from './diff.ts';

export type Panel =
  | { kind: 'tile'; tileId: string }
  | { kind: 'item'; tileId: string; itemId: string; isNew: boolean }
  | { kind: 'settings' }
  | { kind: 'history' }
  | { kind: 'newTile' }
  | null;

export type SaveStatus = { kind: 'idle' | 'saving' | 'saved' } | { kind: 'error'; message: string };

interface EditorState {
  /** Admin is logged in and edit mode is on. */
  editing: boolean;
  setEditing: (on: boolean) => void;
  panel: Panel;
  openPanel: (p: Panel) => void;
  closePanel: () => void;
  /** Unsaved tile shown live on the page while a form is open. */
  draft: Tile | null;
  setDraft: (t: Tile | null) => void;
  draftSettings: Settings | null;
  setDraftSettings: (s: Settings | null) => void;
  /** Persist a tile change (prev null = create, next null = delete). Optimistic. */
  commitTile: (prev: Tile | null, next: Tile | null) => Promise<boolean>;
  commitSettings: (next: Settings) => Promise<boolean>;
  status: SaveStatus;
  /** Saved content, without drafts. Diff against this. */
  base: SiteContent;
  /** Saved version of a tile. */
  savedTile: (id: string) => Tile | null;
}

const Ctx = createContext<EditorState>({
  editing: false,
  setEditing: () => {},
  panel: null,
  openPanel: () => {},
  closePanel: () => {},
  draft: null,
  setDraft: () => {},
  draftSettings: null,
  setDraftSettings: () => {},
  commitTile: async () => false,
  commitSettings: async () => false,
  status: { kind: 'idle' },
  base: { settings: {} as Settings, tiles: [] },
  savedTile: () => null,
});

export const useEditor = () => useContext(Ctx);

async function persist(c: TileChanges): Promise<void> {
  const check = (r: { error: { message: string } | null }) => {
    if (r.error) throw new Error(r.error.message);
  };
  if (c.deleteTile) check(await supabase.from('tiles').delete().eq('id', c.deleteTile));
  if (c.upsertTile) check(await supabase.from('tiles').upsert(c.upsertTile));
  if (c.deleteItems.length) check(await supabase.from('items').delete().in('id', c.deleteItems));
  if (c.upsertItems.length) check(await supabase.from('items').upsert(c.upsertItems));
}

function applyTile(c: SiteContent, prev: Tile | null, next: Tile | null): SiteContent {
  const id = (next ?? prev)!.id;
  if (!next) return { ...c, tiles: c.tiles.filter((t) => t.id !== id) };
  const exists = c.tiles.some((t) => t.id === id);
  return { ...c, tiles: exists ? c.tiles.map((t) => (t.id === id ? next : t)) : [...c.tiles, next] };
}

export function EditorProvider({ children }: { children: ReactNode }) {
  const { content, isAdmin, mutate, reload } = useContent();
  const [editMode, setEditMode] = useState(false);
  const [panel, setPanel] = useState<Panel>(null);
  const [draft, setDraft] = useState<Tile | null>(null);
  const [draftSettings, setDraftSettings] = useState<Settings | null>(null);
  const [status, setStatus] = useState<SaveStatus>({ kind: 'idle' });
  // Writes run strictly in order.
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  const run = useCallback(
    (optimistic: () => void, write: () => Promise<void>): Promise<boolean> => {
      optimistic();
      setStatus({ kind: 'saving' });
      const p = queue.current.then(async () => {
        try {
          await write();
          setStatus({ kind: 'saved' });
          return true;
        } catch (e) {
          setStatus({ kind: 'error', message: (e as Error).message });
          await reload(); // roll back to what the database actually has
          return false;
        }
      });
      queue.current = p;
      return p;
    },
    [reload],
  );

  const commitTile = useCallback(
    (prev: Tile | null, next: Tile | null) => {
      const changes = diffTile(prev, next);
      if (isEmpty(changes)) return Promise.resolve(true);
      return run(
        () => mutate((c) => applyTile(c, prev, next)),
        () => persist(changes),
      );
    },
    [mutate, run],
  );

  const commitSettings = useCallback(
    (next: Settings) =>
      run(
        () => mutate((c) => ({ ...c, settings: { ...next, updatedAt: new Date().toISOString() } })),
        async () => {
          const { error } = await supabase.from('site_settings').upsert({ id: 1, ...settingsToRow(next) });
          if (error) throw new Error(error.message);
        },
      ),
    [mutate, run],
  );

  const openPanel = useCallback((p: Panel) => {
    setDraft(null);
    setDraftSettings(null);
    setPanel(p);
  }, []);
  const closePanel = useCallback(() => {
    setDraft(null);
    setDraftSettings(null);
    setPanel(null);
  }, []);

  const editing = isAdmin && editMode;

  // What the page renders: saved content with any open draft applied on top.
  const display = useMemo<SiteContent>(() => {
    let c = content;
    if (draft) c = applyTile(c, c.tiles.find((t) => t.id === draft.id) ?? null, draft);
    if (draftSettings) c = { ...c, settings: { ...draftSettings, updatedAt: c.settings.updatedAt } };
    return c;
  }, [content, draft, draftSettings]);

  const value: EditorState = {
    editing,
    setEditing: setEditMode,
    panel: isAdmin ? panel : null,
    openPanel,
    closePanel,
    draft,
    setDraft,
    draftSettings,
    setDraftSettings,
    commitTile,
    commitSettings,
    status,
    base: content,
    savedTile: (id) => content.tiles.find((t) => t.id === id) ?? null,
  };

  return (
    <Ctx.Provider value={value}>
      <ContentOverride content={display}>{children}</ContentOverride>
    </Ctx.Provider>
  );
}

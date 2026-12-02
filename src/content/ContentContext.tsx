import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import type { SiteContent, Tile, Visibility } from './types.ts';
import { seed } from './seed.ts';
import { assemble, type ItemRow, type SettingsRow, type TileRow } from './mapping.ts';
import { supabase } from './supabase.ts';

export type LoadState = 'loading' | 'ready' | 'error';

interface ContentState {
  content: SiteContent;
  state: LoadState;
  /** 'db' when loaded from Supabase; 'seed' when the dev fallback is in use. */
  source: 'db' | 'seed';
  error?: string;
  session: Session | null;
  /** True when the logged-in user is in public.admins. Private rows are only ever *sent* to admins (RLS). */
  isAdmin: boolean;
  reload: () => Promise<void>;
  /** Optimistic local update (admin editing). */
  mutate: (fn: (c: SiteContent) => SiteContent) => void;
}

const Ctx = createContext<ContentState | null>(null);

async function fetchContent(): Promise<SiteContent> {
  const [s, t, i] = await Promise.all([
    supabase.from('site_settings').select('data, updated_at').eq('id', 1).maybeSingle(),
    supabase.from('tiles').select('id, type, title, visibility, layout, mobile_order, data, updated_at'),
    supabase.from('items').select('id, tile_id, position, visibility, data, updated_at').order('position'),
  ]);
  const err = s.error ?? t.error ?? i.error;
  if (err) throw new Error(err.message);
  if (!s.data) throw new Error('site_settings is empty — run supabase/seed.sql');
  return assemble({ settings: s.data as SettingsRow, tiles: (t.data ?? []) as TileRow[], items: (i.data ?? []) as ItemRow[] });
}

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<SiteContent>(seed);
  const [state, setState] = useState<LoadState>('loading');
  const [source, setSource] = useState<'db' | 'seed'>('seed');
  const [error, setError] = useState<string>();
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);

  const reload = useCallback(async () => {
    try {
      setContent(await fetchContent());
      setSource('db');
      setState('ready');
      setError(undefined);
    } catch (e) {
      const msg = (e as Error).message;
      if (import.meta.env.DEV) {
        // Local development without a backend: show the placeholder content.
        console.info(`[content] backend unavailable (${msg}); using seed content`);
        setContent(seed);
        setSource('seed');
        setState('ready');
      } else {
        setError(msg);
        setState('error');
      }
    }
  }, []);

  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((_event, s) => {
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // Re-check admin + refetch (private rows appear/disappear) whenever the user changes.
  const userId = session?.user.id;
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let admin = false;
      if (userId) {
        const { data } = await supabase.rpc('is_admin');
        admin = data === true;
      }
      if (cancelled) return;
      setIsAdmin(admin);
      await reload();
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, reload]);

  const mutate = useCallback((fn: (c: SiteContent) => SiteContent) => setContent(fn), []);

  return <Ctx.Provider value={{ content, state, source, error, session, isAdmin, reload, mutate }}>{children}</Ctx.Provider>;
}

/** Re-provide content with drafts applied, so everything below renders unsaved edits live. */
export function ContentOverride({ content, children }: { content: SiteContent; children: ReactNode }) {
  const parent = useContent();
  return <Ctx.Provider value={{ ...parent, content }}>{children}</Ctx.Provider>;
}

export function useContent(): ContentState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useContent outside ContentProvider');
  return v;
}

/** Filter helper for item lists. RLS already removed private rows for visitors; this is a second guard. */
export function useVisible() {
  const { isAdmin } = useContent();
  return <T extends { visibility: Visibility }>(items: T[]) => (isAdmin ? items : items.filter((i) => i.visibility === 'public'));
}

/** Flowers follow the site theme: grayscale on mono, full colour otherwise. */
export function useFlowerTone(): 'mono' | 'color' {
  return useContent().content.settings.theme === 'mono' ? 'mono' : 'color';
}

/** Tiles in mobile stacking order. */
export function mobileOrder(tiles: Tile[]): Map<string, number> {
  const sorted = [...tiles].sort((a, b) => {
    const ka = a.mobileOrder ?? 1000 + a.layout.y * 100 + a.layout.x;
    const kb = b.mobileOrder ?? 1000 + b.layout.y * 100 + b.layout.x;
    return ka - kb;
  });
  return new Map(sorted.map((t, i) => [t.id, i]));
}

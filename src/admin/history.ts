import { supabase } from '../content/supabase.ts';

export interface Revision {
  id: number;
  at: string;
  table_name: 'site_settings' | 'tiles' | 'items';
  row_id: string;
  op: 'INSERT' | 'UPDATE' | 'DELETE';
  old_data: Record<string, unknown> | null;
  new_data: Record<string, unknown> | null;
}

/** Rows written in one database transaction share `at` (now() is the transaction start). */
export interface ChangeSet {
  at: string;
  revisions: Revision[];
}

const TABLES = new Set(['site_settings', 'tiles', 'items']);
// Parents before children when restoring; children before parents when deleting.
const RANK: Record<string, number> = { site_settings: 0, tiles: 1, items: 2 };

export async function loadHistory(limit = 300): Promise<ChangeSet[]> {
  const { data, error } = await supabase
    .from('revisions')
    .select('id, at, table_name, row_id, op, old_data, new_data')
    .order('id', { ascending: false })
    .limit(limit);
  if (error) throw new Error(error.message);
  const sets: ChangeSet[] = [];
  for (const r of (data ?? []) as Revision[]) {
    const last = sets.at(-1);
    if (last && last.at === r.at) last.revisions.push(r);
    else sets.push({ at: r.at, revisions: [r] });
  }
  return sets;
}

/** One-line human summary of a change set. */
export function describe(set: ChangeSet): string {
  const r = set.revisions;
  const label = (x: Revision) => {
    const d = (x.new_data ?? x.old_data ?? {}) as Record<string, unknown>;
    const data = (d.data ?? {}) as Record<string, unknown>;
    const name = (d.title as string) ?? (data.title as string) ?? (data.label as string) ?? (data.name as string) ?? x.row_id;
    return x.table_name === 'site_settings' ? 'settings' : `${x.table_name === 'tiles' ? 'tile' : 'entry'} "${name}"`;
  };
  const verb = { INSERT: 'added', UPDATE: 'changed', DELETE: 'deleted' } as const;
  if (r.length === 1) return `${verb[r[0].op]} ${label(r[0])}`;
  const tileDelete = r.find((x) => x.table_name === 'tiles' && x.op === 'DELETE');
  if (tileDelete) return `deleted ${label(tileDelete)} (+${r.length - 1} entries)`;
  return `${verb[r[0].op]} ${r.length} rows (${[...new Set(r.map(label))].slice(0, 3).join(', ')}${r.length > 3 ? '…' : ''})`;
}

/**
 * Undo a change set: delete what it inserted, put back what it changed or deleted.
 * The undo itself is logged too, so it can be undone again.
 */
export async function revert(set: ChangeSet): Promise<void> {
  const check = (r: { error: { message: string } | null }) => {
    if (r.error) throw new Error(r.error.message);
  };
  const revs = set.revisions.filter((r) => TABLES.has(r.table_name));

  const inserted = revs.filter((r) => r.op === 'INSERT').sort((a, b) => RANK[b.table_name] - RANK[a.table_name]);
  for (const r of inserted) check(await supabase.from(r.table_name).delete().eq('id', r.row_id));

  // Earliest old state per row wins (a row may change several times in one transaction).
  const firstOld = new Map<string, Revision>();
  for (const r of [...revs].sort((a, b) => a.id - b.id)) {
    if (r.op === 'INSERT' || !r.old_data) continue;
    const key = `${r.table_name}:${r.row_id}`;
    if (!firstOld.has(key)) firstOld.set(key, r);
  }
  const restores = [...firstOld.values()].sort((a, b) => RANK[a.table_name] - RANK[b.table_name]);
  for (const r of restores) check(await supabase.from(r.table_name).upsert(r.old_data!));
}

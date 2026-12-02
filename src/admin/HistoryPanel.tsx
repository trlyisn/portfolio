import { useCallback, useEffect, useState } from 'react';
import { useContent } from '../content/ContentContext.tsx';
import { describe, loadHistory, revert, type ChangeSet } from './history.ts';

function when(iso: string): string {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return today ? d.toLocaleTimeString('en-GB') : d.toLocaleString('en-GB', { dateStyle: 'short', timeStyle: 'short' });
}

export function HistoryPanel() {
  const { reload } = useContent();
  const [sets, setSets] = useState<ChangeSet[] | null>(null);
  const [err, setErr] = useState<string>();
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setSets(await loadHistory());
      setErr(undefined);
    } catch (e) {
      setErr((e as Error).message);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const undo = async (s: ChangeSet) => {
    setBusy(s.at);
    try {
      await revert(s);
      await reload();
      await load();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  if (err) return <p className="error" role="alert">error: {err}</p>;
  if (!sets) return <p className="dim">loading…</p>;
  if (!sets.length) return <p className="dim">no changes yet.</p>;

  return (
    <div>
      <p className="dim field-hint">newest first. "undo" restores the state before that change; undoing is itself recorded.</p>
      <ol className="history">
        {sets.map((s) => (
          <li key={s.at + s.revisions[0].id}>
            <span className="dim">{when(s.at)}</span>
            <span className="history-what">{describe(s)}</span>
            <button type="button" className="btn ghost" disabled={busy !== null} onClick={() => void undo(s)}>
              {busy === s.at ? '…' : 'undo'}
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

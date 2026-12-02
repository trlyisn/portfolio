import { useState } from 'react';
import { useContent } from '../content/ContentContext.tsx';
import { signOut } from './auth.ts';
import { useEditor } from './EditorContext.tsx';

/** Fixed control strip for a signed-in user. Visitors never see it. */
export function AdminBar() {
  const { session, isAdmin } = useContent();
  const { editing, setEditing, panel, openPanel, closePanel, status } = useEditor();
  const [copied, setCopied] = useState(false);

  if (!session) return null;

  if (!isAdmin) {
    // Signed in, but not in public.admins: show what's needed to finish setup.
    const uid = session.user.id;
    return (
      <div className="adminbar" role="region" aria-label="account">
        <span className="dim">signed in · not an admin · uid</span>
        <code>{uid}</code>
        <button
          type="button"
          className="btn ghost"
          onClick={() => {
            void navigator.clipboard.writeText(uid);
            setCopied(true);
          }}
        >
          {copied ? 'copied' : 'copy'}
        </button>
        <button type="button" className="btn ghost" onClick={() => void signOut()}>
          logout
        </button>
      </div>
    );
  }

  const toggle = (kind: 'settings' | 'history' | 'newTile') => (panel?.kind === kind ? closePanel() : openPanel({ kind }));

  return (
    <div className="adminbar" role="region" aria-label="admin">
      <span className="dim">root</span>
      <button type="button" className={`btn ${editing ? 'primary' : ''}`} aria-pressed={editing} onClick={() => setEditing(!editing)}>
        edit {editing ? 'on' : 'off'}
      </button>
      {editing && (
        <button type="button" className="btn" onClick={() => toggle('newTile')}>
          + tile
        </button>
      )}
      <button type="button" className="btn" aria-pressed={panel?.kind === 'settings'} onClick={() => toggle('settings')}>
        settings
      </button>
      <button type="button" className="btn" aria-pressed={panel?.kind === 'history'} onClick={() => toggle('history')}>
        history
      </button>
      <button type="button" className="btn ghost" onClick={() => void signOut()}>
        logout
      </button>
      <span className={`save-status ${status.kind}`} role="status" aria-live="polite">
        {status.kind === 'saving' && 'saving…'}
        {status.kind === 'saved' && 'saved'}
        {status.kind === 'error' && `error: ${status.message}`}
      </span>
    </div>
  );
}

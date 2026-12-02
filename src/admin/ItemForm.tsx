import { useRef, useState } from 'react';
import type { FileItem, LinkItem, Note, Project, Social, Tile } from '../content/types.ts';
import { formatBytes, safeIcon } from '../ui/util.ts';
import { fetchIcon } from './icon.ts';
import { useEditor } from './EditorContext.tsx';
import { deleteObject, syncBucket, uploadFile } from './files.ts';
import { AreaField, ConfirmButton, LinkRefsField, MarkdownField, SelectField, TagsField, TextField, VisibilityField } from './fields.tsx';
import { findItem, moveLinkToGroup, removeItem, replaceItem, type AnyItem } from './items.ts';

/**
 * Edit one list entry. The draft is the whole tile with this item changed,
 * so the tile on the page updates as you type.
 */
export function ItemForm({ original, itemId, isNew }: { original: Tile; itemId: string; isNew: boolean }) {
  const { draft, setDraft, commitTile, closePanel } = useEditor();
  const tile = draft ?? original;
  const found = findItem(tile, itemId);
  const uploaded = useRef<FileItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string>();

  if (!found) return <p className="dim">item not found.</p>;
  const item = found.item;
  const update = (patch: Partial<AnyItem>) => setDraft(replaceItem(tile, { ...item, ...patch } as AnyItem));

  const cancel = async () => {
    // Throw away a file uploaded in this session but never saved.
    if (uploaded.current) await deleteObject(uploaded.current);
    closePanel();
  };

  const save = async () => {
    setBusy(true);
    setErr(undefined);
    try {
      let next = tile;
      if (original.type === 'files') {
        const f = findItem(next, itemId)!.item as FileItem;
        if (!f.path && !f.url) throw new Error('choose a file to upload');
        const synced = await syncBucket(f);
        next = replaceItem(next, synced);
        // Replaced the upload? Remove the old object.
        const before = findItem(original, itemId)?.item as FileItem | undefined;
        if (before?.path && before.path !== synced.path) await deleteObject(before);
      }
      if (original.type === 'notes') next = replaceItem(next, { ...(findItem(next, itemId)!.item as Note), updatedAt: new Date().toISOString() });
      await commitTile(original, next);
      uploaded.current = null;
      closePanel();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const before = findItem(original, itemId)?.item;
    closePanel();
    if (!isNew) await commitTile(original, removeItem(original, itemId));
    if (original.type === 'files' && before) await deleteObject(before as FileItem);
    if (uploaded.current) await deleteObject(uploaded.current);
  };

  return (
    <form
      className="panel-form"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      {original.type === 'projects' && <ProjectFields p={item as Project} update={update} />}
      {original.type === 'notes' && <NoteFields n={item as Note} update={update} />}
      {original.type === 'contact' && <SocialFields s={item as Social} update={update} />}
      {original.type === 'links' && (
        <>
          <LinkFields l={item as LinkItem} update={update} />
          <SelectField
            label="group"
            value={found.groupId ?? ''}
            options={original.data.groups.map((g) => ({ value: g.id, label: g.name }))}
            onChange={(g) => setDraft(moveLinkToGroup(tile, itemId, g))}
          />
        </>
      )}
      {original.type === 'files' && (
        <FileFields
          f={item as FileItem}
          update={update}
          onUpload={async (file) => {
            setBusy(true);
            setErr(undefined);
            try {
              if (uploaded.current) await deleteObject(uploaded.current);
              const stored = await uploadFile(file, item.visibility);
              uploaded.current = { ...(item as FileItem), ...stored };
              update(stored);
            } catch (e) {
              setErr((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        />
      )}

      <VisibilityField value={item.visibility} onChange={(visibility) => update({ visibility })} what="item" />

      {err && (
        <p className="error" role="alert">
          error: {err}
        </p>
      )}
      <div className="panel-actions">
        <button type="submit" className="btn primary" disabled={busy}>
          {busy ? 'working…' : 'save'}
        </button>
        <button type="button" className="btn" onClick={() => void cancel()}>
          cancel
        </button>
        <ConfirmButton className="push-right" label="delete entry" onConfirm={() => void remove()}>
          delete
        </ConfirmButton>
      </div>
    </form>
  );
}

type Update = (patch: Partial<AnyItem>) => void;

function ProjectFields({ p, update }: { p: Project; update: Update }) {
  return (
    <>
      <TextField label="title" value={p.title} onChange={(title) => update({ title })} autoFocus />
      <AreaField label="summary" value={p.summary} onChange={(summary) => update({ summary })} rows={3} />
      <MarkdownField label="details (optional)" value={p.body ?? ''} onChange={(body) => update({ body: body || undefined })} rows={6} />
      <TagsField label="tags" value={p.tags} onChange={(tags) => update({ tags })} />
      <LinkRefsField label="links" value={p.links} onChange={(links) => update({ links })} />
      <div className="row">
        <TextField label="year" value={p.year ?? ''} onChange={(year) => update({ year: year || undefined })} />
        <SelectField label="status" value={p.status ?? 'active'} options={['active', 'shipped', 'archived'] as const} onChange={(status) => update({ status })} />
      </div>
    </>
  );
}

function NoteFields({ n, update }: { n: Note; update: Update }) {
  return (
    <>
      <TextField label="title" value={n.title} onChange={(title) => update({ title })} autoFocus />
      <MarkdownField label="body" value={n.body} onChange={(body) => update({ body })} rows={12} />
    </>
  );
}

function SocialFields({ s, update }: { s: Social; update: Update }) {
  return (
    <>
      <TextField label="label" value={s.label} onChange={(label) => update({ label })} placeholder="github" autoFocus />
      <TextField label="handle" value={s.handle} onChange={(handle) => update({ handle })} placeholder="@you" />
      <TextField label="url" value={s.url} onChange={(url) => update({ url })} placeholder="https://" />
    </>
  );
}

function LinkFields({ l, update }: { l: LinkItem; update: Update }) {
  return (
    <>
      <TextField label="label" value={l.label} onChange={(label) => update({ label })} autoFocus />
      <TextField label="url" value={l.url} onChange={(url) => update({ url })} placeholder="https://" />
      <TextField label="glyph" value={l.glyph ?? ''} onChange={(glyph) => update({ glyph: glyph || undefined })} hint='a few characters shown before the link, e.g. "[gh]" or "◆"' />
      <IconField l={l} update={update} />
    </>
  );
}

function IconField({ l, update }: { l: LinkItem; update: Update }) {
  const [state, setState] = useState<{ busy: boolean; msg?: string }>({ busy: false });
  const icon = safeIcon(l.icon);
  const run = async () => {
    setState({ busy: true });
    try {
      update({ icon: await fetchIcon(l.url) });
      setState({ busy: false });
    } catch (e) {
      setState({ busy: false, msg: (e as Error).message });
    }
  };
  return (
    <div className="field">
      <span className="field-label dim">icon</span>
      <div className="icon-row">
        {icon && <img className="link-icon" src={icon} alt="current icon" width={16} height={16} />}
        <button type="button" className="btn" disabled={state.busy || !/^https?:\/\//i.test(l.url)} onClick={() => void run()}>
          {state.busy ? 'fetching…' : icon ? 'refetch icon' : 'fetch icon'}
        </button>
        {icon && (
          <button type="button" className="btn ghost" onClick={() => update({ icon: undefined })}>
            remove
          </button>
        )}
      </div>
      <p className="field-hint dim" role="status">
        {state.msg ? `error: ${state.msg}` : 'saved inside the link, so visitors never contact that site. replaces the glyph.'}
      </p>
    </div>
  );
}

function FileFields({ f, update, onUpload }: { f: FileItem; update: Update; onUpload: (file: File) => void }) {
  return (
    <>
      <div className="field">
        <label htmlFor="file-input">{f.path || f.url ? 'replace file' : 'file'}</label>
        <input
          id="file-input"
          type="file"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onUpload(file);
          }}
        />
        {(f.path || f.url) && (
          <p className="field-hint dim">
            stored: {f.path ?? f.url} · {formatBytes(f.size)}
          </p>
        )}
      </div>
      <TextField label="display name" value={f.name} onChange={(name) => update({ name })} />
    </>
  );
}

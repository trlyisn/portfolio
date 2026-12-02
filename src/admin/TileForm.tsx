import type { Tile } from '../content/types.ts';
import { SPECIES_IDS } from '../flora/species.ts';
import { useEditor } from './EditorContext.tsx';
import { AreaField, ConfirmButton, MarkdownField, PairsField, SelectField, TextField, VisibilityField } from './fields.tsx';
import { newId } from './items.ts';

/** Per-type settings form for one tile. Edits a live draft; Save commits. */
export function TileForm({ original }: { original: Tile }) {
  const { draft, setDraft, commitTile, closePanel } = useEditor();
  const t = draft ?? original;
  const set = (patch: Partial<Tile>) => setDraft({ ...t, ...patch } as Tile);
  const setData = (patch: Record<string, unknown>) => setDraft({ ...t, data: { ...t.data, ...patch } } as Tile);

  const save = async () => {
    if (draft) await commitTile(original, draft);
    closePanel();
  };

  return (
    <form
      className="panel-form"
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <TextField label="title" value={t.title} onChange={(title) => set({ title })} autoFocus />
      <VisibilityField value={t.visibility} onChange={(visibility) => set({ visibility })} what="tile" />
      <TextField
        label="mobile order"
        type="number"
        value={t.mobileOrder == null ? '' : String(t.mobileOrder)}
        onChange={(v) => set({ mobileOrder: v === '' ? undefined : Number(v) })}
        hint="position when stacked on phones (0 = first). empty = follow the desktop layout"
      />

      {t.type === 'hero' && (
        <>
          <SelectField label="flower" value={t.data.species} options={SPECIES_IDS} onChange={(species) => setData({ species })} />
          <TextField label="caption" value={t.data.caption} onChange={(caption) => setData({ caption })} />
        </>
      )}
      {t.type === 'flower' && (
        <SelectField label="flower" value={t.data.species} options={['random', ...SPECIES_IDS] as const} onChange={(species) => setData({ species })} />
      )}
      {t.type === 'identity' && (
        <>
          <TextField label="name" value={t.data.name} onChange={(name) => setData({ name })} />
          <TextField label="handle" value={t.data.handle} onChange={(handle) => setData({ handle })} />
          <AreaField label="tagline" value={t.data.tagline} onChange={(tagline) => setData({ tagline })} rows={2} />
          <TextField label="location" value={t.data.location} onChange={(location) => setData({ location })} />
          <TextField label="status" value={t.data.status} onChange={(status) => setData({ status })} />
        </>
      )}
      {t.type === 'about' && <MarkdownField label="body" value={t.data.body} onChange={(body) => setData({ body })} rows={14} />}
      {t.type === 'contact' && (
        <>
          <TextField label="email" type="email" value={t.data.email} onChange={(email) => setData({ email })} />
          <TextField label="note" value={t.data.note} onChange={(note) => setData({ note })} />
          <p className="dim field-hint">social links: use the item controls on the tile.</p>
        </>
      )}
      {t.type === 'status' && (
        <PairsField
          label="extra lines"
          value={t.data.lines}
          keys={['label', 'value']}
          blank={{ label: 'label', value: 'value' }}
          addLabel="+ add line"
          onChange={(lines) => setData({ lines })}
        />
      )}
      {t.type === 'links' && (
        <fieldset className="field">
          <legend>groups</legend>
          {t.data.groups.map((g, i) => (
            <div className="row" key={g.id}>
              <input
                aria-label="group name"
                value={g.name}
                onChange={(e) => setData({ groups: t.data.groups.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })}
              />
              <button
                type="button"
                className="btn ghost"
                disabled={g.links.length > 0}
                title={g.links.length ? 'move or delete its links first' : 'remove group'}
                onClick={() => setData({ groups: t.data.groups.filter((x) => x.id !== g.id) })}
              >
                ✕
              </button>
            </div>
          ))}
          <button type="button" className="btn ghost" onClick={() => setData({ groups: [...t.data.groups, { id: newId('g'), name: 'group', links: [] }] })}>
            + add group
          </button>
        </fieldset>
      )}
      {(t.type === 'projects' || t.type === 'notes' || t.type === 'files') && (
        <p className="dim field-hint">entries: use the item controls on the tile (edit, reorder, hide, delete, + add).</p>
      )}

      <div className="panel-actions">
        <button type="submit" className="btn primary">
          save
        </button>
        <button type="button" className="btn" onClick={closePanel}>
          cancel
        </button>
        <ConfirmButton
          className="push-right"
          label="delete tile"
          onConfirm={async () => {
            closePanel();
            await commitTile(original, null);
          }}
        >
          delete tile
        </ConfirmButton>
      </div>
    </form>
  );
}

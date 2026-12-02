import type { Settings } from '../content/types.ts';
import { SPECIES_IDS } from '../flora/species.ts';
import { useEditor } from './EditorContext.tsx';
import { SelectField, TextField } from './fields.tsx';

export function SettingsPanel() {
  const { base, draftSettings, setDraftSettings, commitSettings, closePanel } = useEditor();
  const s = draftSettings ?? base.settings;
  const set = (patch: Partial<Settings>) => setDraftSettings({ ...s, ...patch });

  return (
    <form
      className="panel-form"
      onSubmit={async (e) => {
        e.preventDefault();
        if (draftSettings) await commitSettings(draftSettings);
        closePanel();
      }}
    >
      <TextField label="site title" value={s.siteTitle} onChange={(siteTitle) => set({ siteTitle })} autoFocus />
      <SelectField label="theme" value={s.theme} options={[{ value: 'mono', label: 'mono (grayscale)' }, { value: 'amber', label: 'amber' }] as const} onChange={(theme) => set({ theme })} />
      <SelectField
        label="crt effect"
        value={s.crt}
        options={[{ value: 'off', label: 'off' }, { value: 'subtle', label: 'subtle' }, { value: 'max', label: 'max' }] as const}
        onChange={(crt) => set({ crt })}
      />
      <SelectField label="default flower" value={s.defaultSpecies} options={SPECIES_IDS} onChange={(defaultSpecies) => set({ defaultSpecies })} hint="used by the terminal" />
      <TextField
        label="online since"
        type="date"
        value={s.launchedAt.slice(0, 10)}
        onChange={(d) => d && set({ launchedAt: new Date(`${d}T00:00:00Z`).toISOString() })}
        hint="drives the uptime readout"
      />
      <div className="panel-actions">
        <button type="submit" className="btn primary">
          save
        </button>
        <button type="button" className="btn" onClick={closePanel}>
          cancel
        </button>
      </div>
    </form>
  );
}

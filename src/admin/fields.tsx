import { useEffect, useId, useState, type ReactNode } from 'react';
import type { LinkRef, Visibility } from '../content/types.ts';
import { Markdown } from '../ui/Markdown.tsx';

function Field({ label, hint, children, id }: { label: string; hint?: string; children: ReactNode; id: string }) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && <p className="field-hint dim">{hint}</p>}
    </div>
  );
}

export function TextField(props: { label: string; value: string; onChange: (v: string) => void; placeholder?: string; hint?: string; type?: string; autoFocus?: boolean }) {
  const id = useId();
  return (
    <Field label={props.label} hint={props.hint} id={id}>
      <input
        id={id}
        type={props.type ?? 'text'}
        value={props.value}
        placeholder={props.placeholder}
        autoFocus={props.autoFocus}
        onChange={(e) => props.onChange(e.target.value)}
      />
    </Field>
  );
}

export function AreaField(props: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  const id = useId();
  return (
    <Field label={props.label} hint={props.hint} id={id}>
      <textarea id={id} rows={props.rows ?? 3} value={props.value} onChange={(e) => props.onChange(e.target.value)} />
    </Field>
  );
}

/** Markdown source with a rendered preview underneath (the page also updates live). */
export function MarkdownField(props: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  const id = useId();
  return (
    <Field label={props.label} hint="markdown: # heading, **bold**, *italic*, `code`, [text](url), - list" id={id}>
      <textarea id={id} className="md-src" rows={props.rows ?? 10} value={props.value} onChange={(e) => props.onChange(e.target.value)} />
      <div className="md-preview" aria-label="preview">
        {props.value.trim() ? <Markdown source={props.value} /> : <span className="dim">preview</span>}
      </div>
    </Field>
  );
}

export function SelectField<T extends string>(props: { label: string; value: T; options: readonly (T | { value: T; label: string })[]; onChange: (v: T) => void; hint?: string }) {
  const id = useId();
  return (
    <Field label={props.label} hint={props.hint} id={id}>
      <select id={id} value={props.value} onChange={(e) => props.onChange(e.target.value as T)}>
        {props.options.map((o) => {
          const v = typeof o === 'string' ? o : o.value;
          const l = typeof o === 'string' ? o : o.label;
          return (
            <option key={v} value={v}>
              {l}
            </option>
          );
        })}
      </select>
    </Field>
  );
}

export function TagsField(props: { label: string; value: string[]; onChange: (v: string[]) => void }) {
  const id = useId();
  return (
    <Field label={props.label} hint="comma separated" id={id}>
      <input
        id={id}
        defaultValue={props.value.join(', ')}
        onChange={(e) =>
          props.onChange(
            e.target.value
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          )
        }
      />
    </Field>
  );
}

export function VisibilityField(props: { value: Visibility; onChange: (v: Visibility) => void; what?: string }) {
  return (
    <fieldset className="field vis-field">
      <legend>visibility</legend>
      {(['public', 'private'] as const).map((v) => (
        <label key={v} className={props.value === v ? 'on' : ''}>
          <input type="radio" name={`vis-${props.what ?? ''}`} checked={props.value === v} onChange={() => props.onChange(v)} />
          {v === 'public' ? 'public (everyone)' : 'private (only you)'}
        </label>
      ))}
    </fieldset>
  );
}

/** Editable list of {label, url} pairs. */
export function LinkRefsField(props: { label: string; value: LinkRef[]; onChange: (v: LinkRef[]) => void }) {
  const set = (i: number, patch: Partial<LinkRef>) => props.onChange(props.value.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  return (
    <fieldset className="field">
      <legend>{props.label}</legend>
      {props.value.map((l, i) => (
        <div className="row" key={i}>
          <input aria-label="label" placeholder="label" value={l.label} onChange={(e) => set(i, { label: e.target.value })} />
          <input aria-label="url" placeholder="https://" value={l.url} onChange={(e) => set(i, { url: e.target.value })} />
          <button type="button" className="btn ghost" aria-label="remove link" onClick={() => props.onChange(props.value.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="btn ghost" onClick={() => props.onChange([...props.value, { label: 'link', url: 'https://' }])}>
        + add link
      </button>
    </fieldset>
  );
}

/** Generic editable rows of two strings. */
export function PairsField<T extends Record<string, string>>(props: { label: string; value: T[]; keys: [keyof T & string, keyof T & string]; blank: T; onChange: (v: T[]) => void; addLabel: string }) {
  const [a, b] = props.keys;
  const set = (i: number, k: keyof T, v: string) => props.onChange(props.value.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  return (
    <fieldset className="field">
      <legend>{props.label}</legend>
      {props.value.map((r, i) => (
        <div className="row" key={i}>
          <input aria-label={a} placeholder={a} value={r[a]} onChange={(e) => set(i, a, e.target.value)} />
          <input aria-label={b} placeholder={b} value={r[b]} onChange={(e) => set(i, b, e.target.value)} />
          <button type="button" className="btn ghost" aria-label="remove" onClick={() => props.onChange(props.value.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
      <button type="button" className="btn ghost" onClick={() => props.onChange([...props.value, { ...props.blank }])}>
        {props.addLabel}
      </button>
    </fieldset>
  );
}

/** A button that needs a second click to fire. */
export function ConfirmButton({ children, onConfirm, className, label }: { children: ReactNode; onConfirm: () => void; className?: string; label?: string }) {
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => setArmed(false), 2500);
    return () => clearTimeout(t);
  }, [armed]);
  return (
    <button
      type="button"
      aria-label={armed ? 'click again to confirm' : label}
      className={`btn danger ${className ?? ''}`}
      onClick={() => (armed ? onConfirm() : setArmed(true))}
    >
      {armed ? 'sure?' : children}
    </button>
  );
}

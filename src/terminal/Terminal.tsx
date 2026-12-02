import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useContent } from '../content/ContentContext.tsx';
import { useEditor } from '../admin/EditorContext.tsx';
import { signIn, signOut } from '../admin/auth.ts';
import { jumpToTile, navTiles } from '../ui/nav.ts';
import { complete, run, type Role, type TermContext } from './commands.ts';

interface Line {
  id: number;
  text: string;
  kind: 'in' | 'out';
}

let nextId = 0;
const line = (text: string, kind: Line['kind']): Line => ({ id: nextId++, text, kind });

/** Drop-down shell docked above the status bar. Opened with ` or the >_ button. */
export function Terminal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { content, session, isAdmin } = useContent();
  const { editing, setEditing } = useEditor();
  const [log, setLog] = useState<Line[]>(() => [line('type help for commands', 'out')]);
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [cursor, setCursor] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);

  const role: Role = isAdmin ? 'root' : session ? 'user' : 'guest';
  const prompt = `${role}@${content.settings.siteTitle}:~$`;
  const ctx: TermContext = {
    role,
    tiles: navTiles(content.tiles, isAdmin).map((t) => ({ id: t.id, title: t.title })),
    editing,
  };

  useEffect(() => {
    if (!open) return;
    returnFocus.current = document.activeElement as HTMLElement | null;
    inputRef.current?.focus();
    return () => returnFocus.current?.focus?.();
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [log, open]);

  if (!open) return null;

  const submit = () => {
    const cmd = input;
    setInput('');
    setCursor(null);
    if (cmd.trim()) setHistory((h) => (h[h.length - 1] === cmd ? h : [...h, cmd]));
    const res = run(cmd, ctx);
    const echoed = [line(`${prompt} ${cmd}`, 'in'), ...res.lines.map((t) => line(t, 'out'))];
    const e = res.effect;
    if (e?.kind === 'clear') return setLog([]);
    setLog((l) => [...l, ...echoed].slice(-300));
    switch (e?.kind) {
      case 'close':
        return onClose();
      case 'login':
        return void signIn().catch((err: Error) => setLog((l) => [...l, line(`sudo: ${err.message}`, 'out')]));
      case 'logout':
        setEditing(false);
        return void signOut();
      case 'edit':
        return setEditing(e.on);
      case 'jump':
        onClose();
        // Wait for focus to return before moving it to the tile.
        return void requestAnimationFrame(() => jumpToTile(e.id));
    }
  };

  const onKeyDown = (ev: KeyboardEvent<HTMLInputElement>) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      submit();
    } else if (ev.key === 'Escape') {
      ev.preventDefault();
      onClose();
    } else if (ev.key === 'Tab') {
      ev.preventDefault();
      setInput(complete(input, ctx));
    } else if (ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
      if (!history.length) return;
      ev.preventDefault();
      const up = ev.key === 'ArrowUp';
      const i = cursor === null ? (up ? history.length - 1 : null) : up ? Math.max(0, cursor - 1) : cursor + 1;
      if (i === null || i >= history.length) {
        setCursor(null);
        setInput('');
      } else {
        setCursor(i);
        setInput(history[i]);
      }
    } else if (ev.key === 'l' && ev.ctrlKey) {
      ev.preventDefault();
      setLog([]);
    } else if (ev.key === 'c' && ev.ctrlKey && !window.getSelection()?.toString()) {
      ev.preventDefault();
      setLog((l) => [...l, line(`${prompt} ${input}^C`, 'in')]);
      setInput('');
      setCursor(null);
    }
  };

  return (
    <section className="terminal" role="dialog" aria-label="terminal" onClick={() => window.getSelection()?.toString() || inputRef.current?.focus()}>
      <div className="term-log" ref={scrollRef} role="log" aria-live="polite">
        {log.map((l) => (
          <div key={l.id} className={l.kind === 'in' ? 'term-in' : 'term-out'}>
            {l.text || ' '}
          </div>
        ))}
        <div className="term-row">
          <label htmlFor="term-input" className="dim">
            {prompt}
          </label>
          <input
            id="term-input"
            ref={inputRef}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              setCursor(null);
            }}
            onKeyDown={onKeyDown}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
          />
        </div>
      </div>
    </section>
  );
}

/** Global ` toggle, ignored while typing in a field. */
export function useTerminalHotkey(toggle: () => void) {
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== '`' || e.ctrlKey || e.metaKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      const typing = t && t.id !== 'term-input' && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
      if (typing) return;
      e.preventDefault();
      toggle();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggle]);
}

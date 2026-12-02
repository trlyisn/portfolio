import { useContent } from '../content/ContentContext.tsx';
import { useNow } from './hooks.ts';
import { jumpToTile, navTiles } from './nav.ts';

/** tmux-style bottom bar: window list = tiles (jump links), terminal toggle and clock on the right. */
export function StatusBar({ terminalOpen, onTerminal }: { terminalOpen: boolean; onTerminal: () => void }) {
  const { content, isAdmin } = useContent();
  const now = useNow(15000);
  const tiles = navTiles(content.tiles, isAdmin);

  return (
    <nav className="statusbar" aria-label="Sections">
      <span className="sb-session">[{content.settings.siteTitle}]</span>
      <ol className="sb-windows">
        {tiles.map((t, i) => (
          <li key={t.id}>
            <button type="button" onClick={() => jumpToTile(t.id)}>
              {i}:{t.title}
            </button>
          </li>
        ))}
      </ol>
      <span className="sb-right">
        <button type="button" className="sb-term" aria-pressed={terminalOpen} aria-label="terminal" title="terminal (`)" onClick={onTerminal}>
          &gt;_
        </button>
        <span>{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
      </span>
    </nav>
  );
}

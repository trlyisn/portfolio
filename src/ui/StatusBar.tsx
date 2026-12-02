import { mobileOrder, useContent } from '../content/ContentContext.tsx';
import { useNow } from './hooks.ts';

/** tmux-style bottom bar: window list = tiles (jump links), clock and privacy readout on the right. */
export function StatusBar() {
  const { content, isAdmin } = useContent();
  const now = useNow(15000);
  const tiles = content.tiles.filter((t) => (isAdmin || t.visibility === 'public') && t.type !== 'flower');
  const order = mobileOrder(tiles);
  const sorted = [...tiles].sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));

  const jump = (id: string) => {
    const el = document.getElementById(`tile-${id}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    el.focus({ preventScroll: true });
  };

  return (
    <nav className="statusbar" aria-label="Sections">
      <span className="sb-session">[{content.settings.siteTitle}]</span>
      <ol className="sb-windows">
        {sorted.map((t, i) => (
          <li key={t.id}>
            <button type="button" onClick={() => jump(t.id)}>
              {i}:{t.title}
            </button>
          </li>
        ))}
      </ol>
      <span className="sb-right">
        <span>{now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</span>
      </span>
    </nav>
  );
}

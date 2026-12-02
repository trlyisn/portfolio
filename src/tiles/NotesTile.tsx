import type { NotesTile as T } from '../content/types.ts';
import { useVisible } from '../content/ContentContext.tsx';
import { AddItem, ItemShell } from '../admin/ItemShell.tsx';
import { Markdown } from '../ui/Markdown.tsx';
import { formatDate } from '../ui/util.ts';

export function NotesTile({ tile }: { tile: T }) {
  const visible = useVisible();
  return (
    <div className="notes">
      <ul>
        {visible(tile.data.items).map((n, i) => (
          <ItemShell key={n.id} tile={tile} item={n}>
            <details open={i === 0}>
              <summary>
                <span>{n.title}</span> <span className="dim">{formatDate(n.updatedAt)}</span>
              </summary>
              <Markdown source={n.body} />
            </details>
          </ItemShell>
        ))}
      </ul>
      <AddItem tile={tile} />
    </div>
  );
}

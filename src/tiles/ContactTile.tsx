import type { ContactTile as T } from '../content/types.ts';
import { useVisible } from '../content/ContentContext.tsx';
import { AddItem, ItemShell } from '../admin/ItemShell.tsx';
import { ExtLink } from '../ui/ExtLink.tsx';

export function ContactTile({ tile }: { tile: T }) {
  const visible = useVisible();
  const d = tile.data;
  return (
    <div className="contact">
      {d.email && (
        <p>
          <span className="dim">mail&gt; </span>
          <ExtLink href={`mailto:${d.email}`}>{d.email}</ExtLink>
        </p>
      )}
      <ul>
        {visible(d.socials).map((s) => (
          <ItemShell key={s.id} tile={tile} item={s}>
            <span className="dim">{s.label.padEnd(9, '.')}</span> <ExtLink href={s.url}>{s.handle}</ExtLink>
          </ItemShell>
        ))}
      </ul>
      <AddItem tile={tile} />
      {d.note && <p className="dim">// {d.note}</p>}
    </div>
  );
}

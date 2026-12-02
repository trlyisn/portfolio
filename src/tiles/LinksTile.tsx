import type { LinksTile as T } from '../content/types.ts';
import { useVisible } from '../content/ContentContext.tsx';
import { AddItem, ItemShell } from '../admin/ItemShell.tsx';
import { useEditor } from '../admin/EditorContext.tsx';
import { ExtLink } from '../ui/ExtLink.tsx';
import { safeIcon } from '../ui/util.ts';

export function LinksTile({ tile }: { tile: T }) {
  const visible = useVisible();
  const { editing } = useEditor();
  return (
    <div className="links">
      {tile.data.groups.map((g) => {
        const links = visible(g.links);
        if (!links.length && !editing) return null;
        return (
          <div key={g.id} className="link-group">
            <h3 className="dim">~/{g.name}</h3>
            <ul>
              {links.map((l) => {
                const icon = safeIcon(l.icon);
                return (
                  <ItemShell key={l.id} tile={tile} item={l}>
                    <ExtLink href={l.url}>
                      <span className="glyph">{icon ? <img className="link-icon" src={icon} alt="" width={16} height={16} /> : (l.glyph ?? '◆')}</span> {l.label}
                    </ExtLink>
                  </ItemShell>
                );
              })}
            </ul>
            <AddItem tile={tile} groupId={g.id} />
          </div>
        );
      })}
    </div>
  );
}

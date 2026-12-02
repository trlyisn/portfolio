import type { ProjectsTile as T } from '../content/types.ts';
import { useVisible } from '../content/ContentContext.tsx';
import { AddItem, ItemShell } from '../admin/ItemShell.tsx';
import { Markdown } from '../ui/Markdown.tsx';
import { ExtLink } from '../ui/ExtLink.tsx';

export function ProjectsTile({ tile }: { tile: T }) {
  const visible = useVisible();
  return (
    <>
      <ul className="projects">
        {visible(tile.data.items).map((p) => (
          <ItemShell key={p.id} tile={tile} item={p}>
            <div className="project">
              <div className="project-head">
                <h3>{p.title}</h3>
                <span className="dim">{[p.year, p.status && `[${p.status}]`].filter(Boolean).join(' ')}</span>
              </div>
              {p.summary && <p>{p.summary}</p>}
              {p.body && <Markdown source={p.body} />}
              <div className="project-meta">
                {p.tags.map((t) => (
                  <span key={t} className="tag">
                    #{t}
                  </span>
                ))}
                {p.links.map((l, i) => (
                  <ExtLink key={i} href={l.url}>
                    [{l.label}]
                  </ExtLink>
                ))}
              </div>
            </div>
          </ItemShell>
        ))}
      </ul>
      <AddItem tile={tile} />
    </>
  );
}

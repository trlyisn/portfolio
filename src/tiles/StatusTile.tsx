import type { ReactNode } from 'react';
import type { StatusTile as T } from '../content/types.ts';
import { useContent } from '../content/ContentContext.tsx';
import { useNow } from '../ui/hooks.ts';
import { formatDate, formatUptime } from '../ui/util.ts';

/** Site readout. Every line is true. */
export function StatusTile({ tile }: { tile: T }) {
  const { content } = useContent();
  const now = useNow(1000);

  const rows: [string, ReactNode][] = [
    ['status', 'online'],
    ['uptime', formatUptime(now.getTime() - Date.parse(content.settings.launchedAt))],
    ['local time', now.toLocaleTimeString('en-GB')],
    ['trackers', '0'],
    ['cookies', '0'],
    ['updated', formatDate(content.settings.updatedAt)],
    ...tile.data.lines.map((l): [string, ReactNode] => [l.label, l.value]),
  ];
  return (
    <dl className="readout">
      {rows.map(([k, v]) => (
        <div key={k}>
          <dt className="dim">{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

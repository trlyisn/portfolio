import type { IdentityTile as T } from '../content/types.ts';
import { Typed } from '../ui/Typed.tsx';

export function IdentityTile({ tile }: { tile: T }) {
  const d = tile.data;
  return (
    <div className="identity">
      <h1 className="display">
        <Typed text={d.name} speed={60} />
      </h1>
      <p className="dim">
        {d.handle} · {d.location}
      </p>
      <p>{d.tagline}</p>
      <p className="status-line">
        <span className="ok">●</span> {d.status}
      </p>
    </div>
  );
}

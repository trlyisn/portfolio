import { AsciiFlower } from '../flora/AsciiFlower.tsx';
import type { HeroTile as T } from '../content/types.ts';

export function HeroTile({ tile }: { tile: T }) {
  return (
    <div className="hero">
      <AsciiFlower species={tile.data.species} fontSize={7} />
      <p className="hero-caption dim">{tile.data.caption}</p>
    </div>
  );
}

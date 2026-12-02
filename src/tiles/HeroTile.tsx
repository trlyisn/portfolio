import { AsciiFlower } from '../flora/AsciiFlower.tsx';
import type { HeroTile as T } from '../content/types.ts';
import { useFlowerTone } from '../content/ContentContext.tsx';

export function HeroTile({ tile }: { tile: T }) {
  const tone = useFlowerTone();
  return (
    <div className="hero">
      <AsciiFlower species={tile.data.species} fontSize={7} tone={tone} />
      <p className="hero-caption dim">{tile.data.caption}</p>
    </div>
  );
}

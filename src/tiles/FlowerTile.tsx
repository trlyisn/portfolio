import { useState } from 'react';
import { AsciiFlower } from '../flora/AsciiFlower.tsx';
import { SPECIES_IDS } from '../flora/species.ts';
import type { FlowerTile as T } from '../content/types.ts';
import { useFlowerTone } from '../content/ContentContext.tsx';

export function FlowerTile({ tile }: { tile: T }) {
  const tone = useFlowerTone();
  const [random] = useState(() => SPECIES_IDS[Math.floor(Math.random() * SPECIES_IDS.length)]);
  const species = tile.data.species === 'random' ? random : tile.data.species;
  return <AsciiFlower species={species} withStem={false} fontSize={7} interactive={false} speed={0.3} tone={tone} />;
}

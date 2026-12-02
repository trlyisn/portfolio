import type { AboutTile as T } from '../content/types.ts';
import { Markdown } from '../ui/Markdown.tsx';

export function AboutTile({ tile }: { tile: T }) {
  return <Markdown source={tile.data.body} />;
}

import { useContent } from '../content/ContentContext.tsx';
import { mobileOrder } from './nav.ts';
import { BARE_TILES, TileBody } from '../tiles/registry.tsx';
import { TileFrame } from './Tile.tsx';

/** 12-column tiled dashboard; stacks to one column on narrow screens. */
export function Dashboard() {
  const { content, isAdmin } = useContent();
  const tiles = content.tiles.filter((t) => isAdmin || t.visibility === 'public');
  const order = mobileOrder(tiles);
  return (
    <div className="grid">
      {tiles.map((t) => (
        <TileFrame key={t.id} tile={t} order={order.get(t.id) ?? 0} bare={BARE_TILES.has(t.type)}>
          <TileBody tile={t} />
        </TileFrame>
      ))}
    </div>
  );
}

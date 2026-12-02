import type { Tile } from '../content/types.ts';
import { HeroTile } from './HeroTile.tsx';
import { FlowerTile } from './FlowerTile.tsx';
import { IdentityTile } from './IdentityTile.tsx';
import { AboutTile } from './AboutTile.tsx';
import { ProjectsTile } from './ProjectsTile.tsx';
import { LinksTile } from './LinksTile.tsx';
import { NotesTile } from './NotesTile.tsx';
import { FilesTile } from './FilesTile.tsx';
import { StatusTile } from './StatusTile.tsx';
import { ContactTile } from './ContactTile.tsx';

/** Renders a tile's body by type. */
export function TileBody({ tile }: { tile: Tile }) {
  switch (tile.type) {
    case 'hero': return <HeroTile tile={tile} />;
    case 'flower': return <FlowerTile tile={tile} />;
    case 'identity': return <IdentityTile tile={tile} />;
    case 'about': return <AboutTile tile={tile} />;
    case 'projects': return <ProjectsTile tile={tile} />;
    case 'links': return <LinksTile tile={tile} />;
    case 'notes': return <NotesTile tile={tile} />;
    case 'files': return <FilesTile tile={tile} />;
    case 'status': return <StatusTile tile={tile} />;
    case 'contact': return <ContactTile tile={tile} />;
  }
}

/** Tiles whose body is art, not text: no padding, no scroll. */
export const BARE_TILES = new Set<Tile['type']>(['hero', 'flower']);

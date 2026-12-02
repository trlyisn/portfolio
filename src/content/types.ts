import type { SpeciesId } from '../flora/species.ts';

/**
 * Site content model. In milestone 3 this maps onto Supabase tables
 * (settings + tiles, with items inside tile data as JSON).
 */

export type Visibility = 'public' | 'private';

/** Position on the 12-column desktop grid, in grid units. */
export interface GridPos {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface TileBase<T extends string, D> {
  id: string;
  type: T;
  title: string;
  visibility: Visibility;
  layout: GridPos;
  /** Explicit stacking order on mobile; defaults to reading order (y, then x). */
  mobileOrder?: number;
  data: D;
}

export interface LinkRef {
  label: string;
  url: string;
}

export interface Project {
  id: string;
  title: string;
  summary: string;
  /** Markdown */
  body?: string;
  tags: string[];
  links: LinkRef[];
  year?: string;
  status?: 'active' | 'shipped' | 'archived';
  visibility: Visibility;
}

export interface LinkItem {
  id: string;
  label: string;
  url: string;
  /** Short text glyph like "[gh]" or "◆". */
  glyph?: string;
  /** Inline PNG (data: URL) fetched once by the admin, so visitors never hit the other site. Wins over glyph. */
  icon?: string;
  visibility: Visibility;
}

export interface LinkGroup {
  id: string;
  name: string;
  links: LinkItem[];
}

export interface Note {
  id: string;
  title: string;
  /** Markdown */
  body: string;
  updatedAt: string;
  visibility: Visibility;
}

export interface FileItem {
  id: string;
  name: string;
  /** Static URL (e.g. files shipped in /public). Otherwise derived from bucket + path. */
  url?: string;
  bucket?: 'public-files' | 'private-files';
  /** Object path inside the bucket. */
  path?: string;
  /** Bytes */
  size: number;
  visibility: Visibility;
}

export interface Social {
  id: string;
  label: string;
  handle: string;
  url: string;
  visibility: Visibility;
}

export interface StatusLine {
  label: string;
  value: string;
}

export type HeroTile = TileBase<'hero', { species: SpeciesId; caption: string }>;
export type IdentityTile = TileBase<'identity', { name: string; handle: string; tagline: string; location: string; status: string }>;
export type AboutTile = TileBase<'about', { body: string }>;
export type ProjectsTile = TileBase<'projects', { items: Project[] }>;
export type LinksTile = TileBase<'links', { groups: LinkGroup[] }>;
export type NotesTile = TileBase<'notes', { items: Note[] }>;
export type FilesTile = TileBase<'files', { items: FileItem[] }>;
export type StatusTile = TileBase<'status', { lines: StatusLine[] }>;
export type ContactTile = TileBase<'contact', { email: string; note: string; socials: Social[] }>;
export type FlowerTile = TileBase<'flower', { species: SpeciesId | 'random' }>;

export type Tile =
  | HeroTile
  | IdentityTile
  | AboutTile
  | ProjectsTile
  | LinksTile
  | NotesTile
  | FilesTile
  | StatusTile
  | ContactTile
  | FlowerTile;

export type TileType = Tile['type'];

export type CrtLevel = 'off' | 'subtle' | 'max';
export type Theme = 'mono' | 'amber';

export interface Settings {
  siteTitle: string;
  /** mono = grayscale phosphor (default); amber kept as an alternate. */
  theme: Theme;
  defaultSpecies: SpeciesId;
  crt: CrtLevel;
  /** ISO date the node "came online" — drives the uptime readout. */
  launchedAt: string;
  /** ISO timestamp of the last content change. */
  updatedAt: string;
}

export interface SiteContent {
  settings: Settings;
  tiles: Tile[];
}

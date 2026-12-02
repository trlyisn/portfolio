import { useCallback, useRef, useState, type KeyboardEvent as RKeyboardEvent, type PointerEvent as RPointerEvent } from 'react';
import type { GridPos, Tile } from '../content/types.ts';
import { useContent } from '../content/ContentContext.tsx';
import { useEditor } from './EditorContext.tsx';
import { clampPos, collides, describePos, nudge, pxToCells } from './grid.ts';

/**
 * Move (drag the title bar) and resize (drag the corner) a tile on the grid.
 * The tile follows the pointer in whole grid steps; overlapping positions are
 * shown as invalid and snap back on release.
 *
 * Keyboard: focus the tile's layout button, arrows move, Shift+arrows resize,
 * Enter (or leaving the button) saves, Escape cancels.
 */
export function useTileDrag(tile: Tile) {
  const { content } = useContent();
  const { commitTile, savedTile } = useEditor();
  const [preview, setPreview] = useState<GridPos | null>(null);
  const [invalid, setInvalid] = useState(false);
  const start = useRef<{ x: number; y: number; pos: GridPos; mode: 'move' | 'resize'; grid: DOMRect; row: number; gap: number } | null>(null);
  const latest = useRef<{ pos: GridPos; bad: boolean } | null>(null);

  const begin = useCallback(
    (mode: 'move' | 'resize') => (e: RPointerEvent<HTMLElement>) => {
      if (e.button !== 0) return;
      if (matchMedia('(max-width: 860px)').matches) return; // layout editing is desktop-only
      const grid = (e.currentTarget.closest('.grid') as HTMLElement | null)?.getBoundingClientRect();
      const gridEl = e.currentTarget.closest('.grid') as HTMLElement | null;
      if (!grid || !gridEl) return;
      const cs = getComputedStyle(gridEl);
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      start.current = {
        x: e.clientX,
        y: e.clientY,
        pos: tile.layout,
        mode,
        grid,
        row: parseFloat(cs.gridAutoRows) || 30,
        gap: parseFloat(cs.columnGap) || 12,
      };
    },
    [tile.layout],
  );

  const move = useCallback(
    (e: RPointerEvent<HTMLElement>) => {
      const s = start.current;
      if (!s) return;
      const { dx, dy } = pxToCells(e.clientX - s.x, e.clientY - s.y, s.grid.width, s.row, s.gap);
      const p = s.pos;
      const next = clampPos(s.mode === 'move' ? { ...p, x: p.x + dx, y: p.y + dy } : { ...p, w: p.w + dx, h: p.h + dy });
      const bad = collides(content.tiles, tile.id, next);
      latest.current = { pos: next, bad };
      setPreview(next);
      setInvalid(bad);
    },
    [content.tiles, tile.id],
  );

  const end = useCallback(() => {
    const s = start.current;
    const l = latest.current;
    start.current = null;
    latest.current = null;
    setPreview(null);
    setInvalid(false);
    if (!s || !l || l.bad) return;
    const p = l.pos;
    if (p.x === s.pos.x && p.y === s.pos.y && p.w === s.pos.w && p.h === s.pos.h) return;
    const saved = savedTile(tile.id);
    if (saved) void commitTile(saved, { ...saved, layout: p });
  }, [commitTile, savedTile, tile.id]);

  const [announce, setAnnounce] = useState('');
  const keyPos = useRef<GridPos | null>(null);

  const save = useCallback(
    (p: GridPos) => {
      const s = tile.layout;
      if (p.x === s.x && p.y === s.y && p.w === s.w && p.h === s.h) return;
      const saved = savedTile(tile.id);
      if (saved) void commitTile(saved, { ...saved, layout: p });
    },
    [commitTile, savedTile, tile.id, tile.layout],
  );

  const stopKeys = useCallback(
    (commit: boolean) => {
      const p = keyPos.current;
      keyPos.current = null;
      setPreview(null);
      setInvalid(false);
      if (!p) return;
      if (commit && !collides(content.tiles, tile.id, p)) {
        save(p);
        setAnnounce(`saved: ${describePos(p)}`);
      } else {
        setAnnounce(commit ? 'overlaps another tile, not saved' : 'cancelled');
      }
    },
    [content.tiles, save, tile.id],
  );

  const keyHandlers = {
    onKeyDown: (e: RKeyboardEvent<HTMLElement>) => {
      if (e.key === 'Enter' || e.key === 'Escape') {
        if (!keyPos.current) return;
        e.preventDefault();
        return stopKeys(e.key === 'Enter');
      }
      const next = nudge(keyPos.current ?? tile.layout, e.key, e.shiftKey);
      if (!next) return;
      e.preventDefault();
      const bad = collides(content.tiles, tile.id, next);
      keyPos.current = next;
      setPreview(next);
      setInvalid(bad);
      setAnnounce(`${describePos(next)}${bad ? ', overlaps another tile' : ''}`);
    },
    onBlur: () => stopKeys(true),
  };

  const handlers = (mode: 'move' | 'resize') => ({
    onPointerDown: begin(mode),
    onPointerMove: move,
    onPointerUp: end,
    onPointerCancel: end,
  });

  return { preview, invalid, moveHandlers: handlers('move'), resizeHandlers: handlers('resize'), keyHandlers, announce, dragging: preview !== null };
}

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { seed } from '../content/seed.ts';
import type { Tile } from '../content/types.ts';
import { diffTile, isEmpty } from './diff.ts';
import { addItem, blankItem, findItem, moveItem, moveLinkToGroup, removeItem, setItemVisibility } from './items.ts';

const tile = (id: string) => seed.tiles.find((t) => t.id === id) as Tile;

test('no change → nothing to write', () => {
  assert.ok(isEmpty(diffTile(tile('projects'), tile('projects'))));
});

test('renaming a tile writes only the tile row', () => {
  const t = tile('projects');
  const c = diffTile(t, { ...t, title: 'work' });
  assert.equal(c.upsertTile?.title, 'work');
  assert.equal(c.upsertItems.length, 0);
  assert.equal(c.deleteItems.length, 0);
});

test('toggling one item writes only that item', () => {
  const t = tile('projects');
  const c = diffTile(t, setItemVisibility(t, 'p2', 'private'));
  assert.equal(c.upsertTile, undefined);
  assert.deepEqual(c.upsertItems.map((i) => [i.id, i.visibility]), [['p2', 'private']]);
});

test('moving an item rewrites the two swapped positions', () => {
  const t = tile('projects');
  const c = diffTile(t, moveItem(t, 'p2', -1));
  assert.deepEqual(c.upsertItems.map((i) => [i.id, i.position]).sort(), [['p1', 1], ['p2', 0]]);
  assert.deepEqual(moveItem(t, 'p1', -1), t, 'moving the first item up is a no-op');
});

test('removing and adding items', () => {
  const t = tile('notes');
  const c = diffTile(t, removeItem(t, 'n1'));
  assert.deepEqual(c.deleteItems, ['n1']);
  const added = addItem(t, blankItem('note'));
  assert.equal(diffTile(t, added).upsertItems.length, 1);
});

test('links: add to a group, move between groups', () => {
  const t = tile('links');
  const moved = moveLinkToGroup(t, 'l1', 'g2');
  assert.equal(findItem(moved, 'l1')?.groupId, 'g2');
  const c = diffTile(t, moved);
  assert.ok(c.upsertItems.some((i) => i.id === 'l1' && i.data.group === 'g2'));
  const withNew = addItem(t, blankItem('link'), 'g2');
  assert.equal(findItem(withNew, withNew.type === 'links' ? withNew.data.groups[1].links.at(-1)!.id : '')?.groupId, 'g2');
});

test('create and delete whole tiles', () => {
  const t = tile('notes');
  const created = diffTile(null, t);
  assert.ok(created.upsertTile);
  assert.equal(created.upsertItems.length, 2);
  assert.deepEqual(diffTile(t, null), { deleteTile: 'notes', upsertItems: [], deleteItems: [] });
});

import { bottomRow, clampPos, collides, pxToCells } from './grid.ts';

test('grid: collisions against the seed layout', () => {
  // hero occupies x3..8, y0..17
  assert.ok(collides(seed.tiles, 'identity', { x: 2, y: 0, w: 3, h: 7 }));
  assert.ok(!collides(seed.tiles, 'identity', { x: 0, y: 0, w: 3, h: 7 }), 'its own spot is free');
  assert.ok(!collides(seed.tiles, 'x', { x: 0, y: bottomRow(seed.tiles), w: 12, h: 4 }));
});

test('grid: clamping and pixel snapping', () => {
  assert.deepEqual(clampPos({ x: 11, y: -2, w: 4, h: 1 }), { x: 8, y: 0, w: 4, h: 3 });
  // 1200px grid, 12px gaps → col 89px + 12 gap = 101px per step; rows 30+12 = 42px
  assert.deepEqual(pxToCells(150, -50, 1200, 30, 12), { dx: 1, dy: -1 });
  assert.deepEqual(pxToCells(40, 20, 1200, 30, 12), { dx: 0, dy: 0 });
});

test('keyboard nudge: arrows move, shift resizes, edges hold', async () => {
  const { nudge } = await import('./grid.ts');
  const p = { x: 0, y: 0, w: 4, h: 6 };
  assert.deepEqual(nudge(p, 'ArrowRight', false), { x: 1, y: 0, w: 4, h: 6 });
  assert.deepEqual(nudge(p, 'ArrowLeft', false), p);
  assert.deepEqual(nudge(p, 'ArrowDown', true), { x: 0, y: 0, w: 4, h: 7 });
  assert.deepEqual(nudge({ x: 8, y: 2, w: 4, h: 6 }, 'ArrowRight', true), { x: 8, y: 2, w: 4, h: 6 });
  assert.deepEqual(nudge({ x: 0, y: 0, w: 2, h: 3 }, 'ArrowLeft', true), { x: 0, y: 0, w: 2, h: 3 });
  assert.equal(nudge(p, 'Enter', false), null);
});

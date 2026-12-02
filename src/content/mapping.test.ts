import { test } from 'node:test';
import assert from 'node:assert/strict';
import { assemble, disassemble } from './mapping.ts';
import { seed } from './seed.ts';

test('seed survives a round trip through database rows', () => {
  const rows = disassemble(seed);
  const back = assemble({ ...rows, settings: { ...rows.settings, updated_at: seed.settings.updatedAt } });
  const byId = (c: typeof seed) => Object.fromEntries(c.tiles.map((t) => [t.id, t]));
  assert.deepEqual(byId(back), byId(seed));
  assert.deepEqual(back.settings, seed.settings);
});

test('list entries become item rows with their own visibility', () => {
  const rows = disassemble(seed);
  const projects = rows.items.filter((i) => i.tile_id === 'projects');
  assert.equal(projects.length, 3);
  assert.ok(projects.every((p) => !('visibility' in p.data) && !('id' in p.data)));
  const links = rows.items.filter((i) => i.tile_id === 'links');
  assert.ok(links.every((l) => typeof l.data.group === 'string'));
  assert.equal(rows.tiles.find((t) => t.id === 'projects')!.data.items, undefined);
});

test('items hidden by RLS simply disappear from the assembled tile', () => {
  const rows = disassemble(seed);
  const items = rows.items.filter((i) => i.id !== 'p2' && i.id !== 'l3');
  const c = assemble({ ...rows, items });
  const projects = c.tiles.find((t) => t.id === 'projects');
  assert.ok(projects?.type === 'projects');
  assert.deepEqual(projects.data.items.map((p) => p.id), ['p1', 'p3']);
  const links = c.tiles.find((t) => t.id === 'links');
  assert.ok(links?.type === 'links');
  assert.deepEqual(links.data.groups[1].links.map((l) => l.id), ['l4']);
});

test('updatedAt is the newest row timestamp', () => {
  const rows = disassemble(seed);
  rows.items[0].updated_at = '2027-01-01T00:00:00Z';
  assert.equal(assemble(rows).settings.updatedAt, '2027-01-01T00:00:00Z');
});

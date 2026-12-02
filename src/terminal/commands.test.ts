import { test } from 'node:test';
import assert from 'node:assert/strict';
import { complete, run, type TermContext } from './commands.ts';

const ctx = (over: Partial<TermContext> = {}): TermContext => ({
  role: 'guest',
  tiles: [
    { id: 'about', title: 'about' },
    { id: 'projects', title: 'projects' },
    { id: 'notes', title: 'notes' },
  ],
  editing: false,
  ...over,
});

test('sudo login asks the UI to sign in, only for guests', () => {
  assert.deepEqual(run('sudo login', ctx()).effect, { kind: 'login' });
  assert.equal(run('sudo login', ctx({ role: 'root' })).effect, undefined);
  assert.equal(run('login', ctx()).effect, undefined);
  assert.equal(run('sudo rm -rf /', ctx()).effect, undefined);
});

test('open by number, exact name, or prefix', () => {
  assert.deepEqual(run('open 1', ctx()).effect, { kind: 'jump', id: 'projects' });
  assert.deepEqual(run('open Notes', ctx()).effect, { kind: 'jump', id: 'notes' });
  assert.deepEqual(run('open ab', ctx()).effect, { kind: 'jump', id: 'about' });
  assert.equal(run('open 9', ctx()).effect, undefined);
});

test('edit is root-only and toggles', () => {
  assert.equal(run('edit', ctx()).effect, undefined);
  assert.deepEqual(run('edit', ctx({ role: 'root' })).effect, { kind: 'edit', on: true });
  assert.deepEqual(run('edit', ctx({ role: 'root', editing: true })).effect, { kind: 'edit', on: false });
  assert.deepEqual(run('edit off', ctx({ role: 'root' })).effect, { kind: 'edit', on: false });
});

test('logout only when signed in', () => {
  assert.equal(run('logout', ctx()).effect, undefined);
  assert.deepEqual(run('logout', ctx({ role: 'user' })).effect, { kind: 'logout' });
});

test('help hides commands the role cannot use', () => {
  const guest = run('help', ctx()).lines.join('\n');
  assert.match(guest, /sudo login/);
  assert.doesNotMatch(guest, /edit|logout/);
  assert.match(run('help', ctx({ role: 'root' })).lines.join('\n'), /edit/);
});

test('unknown and empty input', () => {
  assert.match(run('foo', ctx()).lines[0], /command not found/);
  assert.deepEqual(run('   ', ctx()), { lines: [] });
});

test('tab completion', () => {
  assert.equal(complete('su', ctx()), 'sudo ');
  assert.equal(complete('sudo l', ctx()), 'sudo login');
  assert.equal(complete('open pr', ctx()), 'open projects');
  assert.equal(complete('e', ctx()), 'exit ');
  assert.equal(complete('e', ctx({ role: 'root' })), 'e');
  assert.equal(complete('l', ctx({ role: 'root' })), 'l'); // ls, logout
});

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('vercel.json is valid JSON and rewrites to index.html', () => {
  const cfg = JSON.parse(readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'));
  assert.equal(cfg.rewrites[0].destination, '/index.html');
  // The SPA rewrite must not swallow built assets or book audio.
  const source = new RegExp('^' + cfg.rewrites[0].source + '$');
  assert.ok(source.test('/a1.1/3/grammatik'));
  assert.ok(!source.test('/assets/index.js'));
  assert.ok(!source.test('/book-audio/kb/x.mp3'));
});

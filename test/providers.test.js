// Online források (src/core/providers.js): a címek formája, és hogy a lejátszó-ügynök minden forráson fut-e (@match).
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { loadCore, gmStore, meta } = require('./helpers.js');
const { build } = require('../tools/build.js');

const { gmGet, gmSet } = gmStore();
const { PROVS, pth } = loadCore(['providers'], { gmGet, gmSet, Extras: { hasKey: () => false } }, ['PROVS', 'pth']);

test('útvonal: film és sorozatrész', () => {
  assert.equal(pth(false, 603), 'movie/603');
  assert.equal(pth(true, 1399, 2, 5), 'tv/1399/2/5');
});

test('minden forrásnak egyedi azonosítója, neve és https címe van', () => {
  assert.equal(new Set(PROVS.map(p => p.id)).size, PROVS.length);
  for (const p of PROVS) {
    assert.ok(p.name, p.id);
    assert.match(p.url(false, 603, 1, 1, 0), /^https:\/\//, p.id);
    assert.match(p.url(true, 1399, 2, 5, 0), /^https:\/\//, p.id);
    assert.notEqual(p.url(false, 603), p.url(true, 603, 1, 1), `${p.id}: a film és a sorozat címe nem lehet azonos`);
  }
});

test('sorozatnál az évad és a rész is benne van a címben', () => {
  for (const p of PROVS) { const u = p.url(true, 1399, 7, 13, 0); assert.ok(u.includes('7') && u.includes('13'), `${p.id}: ${u}`); }
});

test('a 111movies kezdőidőt csak 5 másodperc fölött kap', () => {
  const p = PROVS.find(x => x.id === '111');
  assert.ok(p.start && p.imdb);
  assert.ok(!p.url(false, 'tt0133093', 1, 1, 3).includes('startAt'));
  assert.match(p.url(false, 'tt0133093', 1, 1, 125.7), /\?startAt=125$/);
});

test('minden forrás címe szerepel a fejléc @match sorai között (különben nem fut rajta a lejátszó-ügynök)', () => {
  const pats = meta(build().desktop)['@match'].map(m => new RegExp('^' + m.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*') + '$'));
  for (const p of PROVS) for (const u of [p.url(false, 603, 1, 1, 0), p.url(true, 1399, 2, 5, 0)])
    assert.ok(pats.some(re => re.test(u)), `${p.id}: ${u} nincs a @match sorok között`);
});

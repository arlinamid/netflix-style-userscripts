// Szereplők és rendezők keresése (Extras.findPeople, src/core/extras.js): elgépelés, fordított névsorrend, régi magyar színészek.
// A TMDB válaszai itt kitaláltak, a szűrés a szkript valódi kódjával fut.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { loadCore, gmStore, gmXhr } = require('./helpers.js');

const P = (name, popularity, works = 0, dept = 'Acting') => ({ id: name.length * 1000 + Math.round(popularity * 10), name, popularity, known_for_department: dept,
  known_for: Array.from({ length: works }, (_, i) => ({ title: `${name} filmje ${i + 1}` })) });
// lekérdezés → a TMDB /search/person találatai
const TMDB = {
  'katalin karádi': [P('Katalin Karády', 0.2, 3), P('Karádi Valaki', 0.05, 0)],
  'steven spilberg': [P('Steven Spielberg', 9.5, 3, 'Directing'), P('Steven Spielman', 0.4, 1)],
  'latabár': [P('Latabár Kálmán', 0.1, 3), P('Latabárné Xy', 0.05, 0)],
  'kabos': [P('Kabos Gyula', 0.1, 3), P('Kabosi Ismert', 2.4, 2)],
  'tom hanks': [P('Tom Hanks', 30, 3), P('Tom Hanks', 0.6, 0, 'Crew')],
  'zx': [P('Zx', 5, 3)],
};

function extras() {
  const { gmGet, gmSet } = gmStore({ tmdbKey: 'x'.repeat(32) });
  const xhr = gmXhr(url => { const q = decodeURIComponent((url.match(/[?&]query=([^&]*)/) || [])[1] || ''); return TMDB[q] ? { results: TMDB[q] } : { results: [] }; });
  const { Extras } = loadCore(['extras'], { gmGet, gmSet, GM_xmlhttpRequest: xhr, SITE: 'filmi' }, ['Extras']);
  return { Extras, xhr };
}
const names = async q => (await extras().Extras.findPeople(q)).map(p => p.name);

test('fordított névsorrend és ékezethiba: „katalin karádi” → Karády Katalin', async () => {
  assert.deepEqual(await names('katalin karádi'), ['Katalin Karády']);
});

test('egy betű elgépelés: „steven spilberg” → Steven Spielberg', async () => {
  assert.deepEqual(await names('steven spilberg'), ['Steven Spielberg']);
});

test('csak vezetéknév, régi magyar színész: „latabár” → Latabár Kálmán (kis népszerűség, de több ismert munka)', async () => {
  assert.deepEqual(await names('latabár'), ['Latabár Kálmán']);
});

test('csak vezetéknév, de van ismertebb névrokon: „kabos” → csak az ismertebb', async () => {
  assert.deepEqual(await names('kabos'), ['Kabosi Ismert']);
});

test('azonos nevű, nem színész/rendező találatok kimaradnak, egy név csak egyszer jön', async () => {
  assert.deepEqual(await names('tom hanks'), ['Tom Hanks']);
});

test('3 betűnél rövidebb keresésre nincs lekérés', async () => {
  const { Extras, xhr } = extras();
  assert.deepEqual(await Extras.findPeople('zx'), []);
  assert.equal(xhr.calls.length, 0);
});

test('kulcs nélkül nincs lekérés', async () => {
  const { gmGet, gmSet } = gmStore();
  const xhr = gmXhr(() => ({ results: [] }));
  const { Extras } = loadCore(['extras'], { gmGet, gmSet, GM_xmlhttpRequest: xhr, SITE: 'filmi' }, ['Extras']);
  assert.equal(Extras.hasKey(), false);
  assert.deepEqual(await Extras.findPeople('tom hanks'), []);
  assert.equal(xhr.calls.length, 0);
});

// Előzetesek és háttérképek a TMDB-ből (src/core/trailers.js), a két oldal valódi beállításaival (src/filmi/trailers.js, src/jmtv/trailers.js).
// A TMDB válaszai kitaláltak; a YouTube-lejátszót itt nem indítjuk el.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { src, loadCore, gmStore, gmXhr } = require('./helpers.js');

const V = (key, o = {}) => ({ site: 'YouTube', key, type: 'Trailer', iso_639_1: 'en', official: false, published_at: '2020-01-01T00:00:00Z', ...o });

test('bestTrailer: magyar előzetes > hivatalos angol > teaser; csak érvényes YouTube-kulcs', () => {
  const { bestTrailer } = loadCore(['trailers'], {}, ['bestTrailer']);
  assert.equal(bestTrailer([V('aaaaaaaaaaa', { official: true }), V('bbbbbbbbbbb', { iso_639_1: 'hu' })]), 'bbbbbbbbbbb');
  assert.equal(bestTrailer([V('aaaaaaaaaaa', { type: 'Teaser', official: true }), V('ccccccccccc')]), 'ccccccccccc');
  assert.equal(bestTrailer([V('aaaaaaaaaaa'), V('ddddddddddd', { published_at: '2024-01-01T00:00:00Z' })]), 'ddddddddddd'); // azonos pontnál a frissebb
  assert.equal(bestTrailer([V('rövid'), V('eeeeeeeeeee', { site: 'Vimeo' }), V('fffffffffff', { type: 'Featurette' })]), null);
  assert.equal(bestTrailer(undefined), null);
});

// TMDB: imdbId → /find válasz; /tv|movie/{id}/videos → előzetesek; /tv/{id} → sorozat adatai
const TMDB = {
  '/find/tt-film': { movie_results: [{ id: 11, backdrop_path: '/film.jpg' }] },
  '/movie/11/videos': { results: [V('filmtrailer')] },
  '/find/tt-sor': { tv_results: [{ id: 22, backdrop_path: null }] },
  '/tv/22/videos': { results: [V('sorozattrlr', { iso_639_1: 'hu' })] },
  '/find/tt-resz': { tv_episode_results: [{ show_id: 33 }] },
  '/tv/33/videos': { results: [] },
  '/tv/33': { backdrop_path: '/resz.jpg' },
  '/find/tt-nincs': {},
};
const tmdb = url => TMDB[new URL(url).pathname.replace(/^\/3/, '')] ?? null;

// a közös váz + az oldal beállítása; a többi nevet (el, ICON, CFG, toast, NF…) csonk adja
function site(name, { key = 'x'.repeat(32), route = tmdb } = {}) {
  const st = gmStore({ tmdbKey: key }), xhr = gmXhr(route), toasts = [];
  const deps = {
    GM_xmlhttpRequest: xhr, GM_getValue: st.gmGet, GM_setValue: st.gmSet, GMget: st.gmGet, GMset: st.gmSet, store: { get: st.gmGet, set: st.gmSet },
    MOBILE: false, CFG: { trailers: true }, toast: (...a) => toasts.push(a), NF: { openSettings: () => {} },
    el: () => ({}), ICON: {}, $$: () => [], addEventListener: () => {}, document: { addEventListener() {} },
  };
  if (name === 'jmtv') { delete deps.GMget; delete deps.GMset; } // a JobbMintATv a saját trailers.js-ében hozza létre
  const code = `'use strict';\n${src('core/trailers.js')}\n${src(`${name}/trailers.js`)}\nreturn { Trailer, Player };`;
  const out = new Function(...Object.keys(deps), code)(...Object.values(deps));
  return { ...out, xhr, map: st.map, toasts };
}

for (const name of ['filmi', 'jmtv']) test(`${name} meta: film – előzetes és háttérkép, gyorsítótárból másodszor kérés nélkül`, async () => {
  const { Trailer, xhr, map } = site(name);
  const m = await Trailer.meta('tt-film');
  assert.equal(m.k, 'filmtrailer'); assert.equal(m.bd, '/film.jpg');
  assert.equal(xhr.calls.length, 2);
  assert.deepEqual(Object.keys(map.get('nf-tr')), ['tt-film']);
  assert.equal((await Trailer.meta('tt-film')).k, 'filmtrailer');
  assert.equal(xhr.calls.length, 2);
  assert.equal(Trailer.cached('tt-film').bd, '/film.jpg');
});

for (const name of ['filmi', 'jmtv']) test(`${name} meta: epizód imdbId-ja – a sorozat háttérképe a /tv/{id}-ből; egyszerre csak egy lekérés`, async () => {
  const { Trailer, xhr } = site(name);
  const [a, b] = await Promise.all([Trailer.meta('tt-resz'), Trailer.meta('tt-resz')]);
  assert.equal(a, b);
  assert.deepEqual({ k: a.k, bd: a.bd }, { k: null, bd: '/resz.jpg' });
  assert.deepEqual(xhr.calls.map(u => new URL(u).pathname), ['/3/find/tt-resz', '/3/tv/33/videos', '/3/tv/33']);
});

test('find: csak a kulcs, ugyanabból a gyorsítótárból; ismeretlen cím → null, de gyorsítótárazva (mindkét oldalon)', async () => {
  for (const name of ['filmi', 'jmtv']) {
    const { Trailer, xhr, map } = site(name);
    assert.equal(await Trailer.find('tt-sor'), 'sorozattrlr');
    assert.equal(await Trailer.find('tt-nincs'), null);
    assert.equal(await Trailer.find('tt-nincs'), null);
    assert.equal((await Trailer.meta('tt-sor')).k, 'sorozattrlr');
    assert.deepEqual(xhr.calls.map(u => new URL(u).pathname), ['/3/find/tt-sor', '/3/tv/22/videos', '/3/find/tt-nincs'], name);
    assert.deepEqual(Object.keys(map.get('nf-tr')['tt-sor']).sort(), ['bd', 'k', 't']);
  }
});

test('a JobbMintATv régi, háttérkép nélküli gyorsítótár-bejegyzését egyszer újra lekéri', async () => {
  const { Trailer, xhr, map } = site('jmtv');
  map.set('nf-tr', { 'tt-film': { k: 'regikulcs00', t: Date.now() } });
  const m = await Trailer.meta('tt-film');
  assert.deepEqual({ k: m.k, bd: m.bd }, { k: 'filmtrailer', bd: '/film.jpg' });
  assert.equal(xhr.calls.length, 2);
});

test('érvénytelen TMDB-kulcs (401): üzenet és null mindkét oldalon; kulcs nélkül nincs kérés', async () => {
  for (const name of ['filmi', 'jmtv']) {
    const { Trailer, toasts } = site(name, { route: () => null }); // 404 → nem 401: nincs üzenet
    assert.equal(await Trailer.meta('tt-film'), null);
    assert.equal(toasts.length, 0);
    const s401 = site(name, { route: () => null });
    s401.Trailer.req = () => Promise.reject(new Error('HTTP 401'));
    assert.equal(await s401.Trailer.find('tt-film'), null);
    assert.equal(s401.toasts.length, 1, name);
    const nokey = site(name, { key: '' });
    assert.equal(await nokey.Trailer.meta('tt-film'), null);
    assert.equal(nokey.xhr.calls.length, 0);
  }
});

test('v4 olvasási token (hosszú kulcs): api_key nélküli címek', async () => {
  const { Trailer, xhr } = site('jmtv', { key: 'e'.repeat(60) });
  await Trailer.find('tt-film');
  assert.equal(xhr.calls.length, 2);
  assert.ok(xhr.calls.every(u => !/api_key=/.test(u)));
});

test('a lejátszó a tárolt némítást veszi át; a két oldal ugyanazokkal a metódusokkal', () => {
  for (const name of ['filmi', 'jmtv']) {
    const { Player } = site(name);
    assert.equal(Player.muted, true);
    assert.deepEqual(Object.keys(Player).sort(), ['busyElsewhere', 'cmd', 'cur', 'finish', 'fit', 'mount', 'muteButton', 'muted', 'onMessage', 'owns', 'paintMute', 'post', 'start', 'stop', 'toggleMute']);
  }
});

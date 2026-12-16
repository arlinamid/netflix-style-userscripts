// Füstteszt: a teljes, összeállított szkript lefut egy szimulált böngészőben (jsdom) a két oldal címén, hiba nélkül,
// és felépíti a saját fejlécét. A mobil változat az alsó menüsort is. Az oldalak HTML-je itt csak egy minimális váz.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { JSDOM, VirtualConsole } = require('jsdom');
const { build } = require('../tools/build.js');

const out = build();
const PAGES = {
  'https://filmi.hu/': `<div id="page"><header id="header"><a href="/" class="logo">filmi</a>
    <nav><a href="/">Kezdőlap</a><a href="/sorozatok">Sorozatok</a><a href="/online-filmek">Filmek</a></nav></header><div id="main"><div class="container"></div></div></div>`,
  'https://jobbmintatv.pro/': `<div id="header"><a class="info" href="//jobbmintatv.pro/">JobbMintATv</a><a id="sorozatok" class="info">Sorozatok</a>
    <a id="kereses" class="info">Keresés</a></div><div id="main"></div><div id="hirek"></div><div id="footer"></div>`,
  // filmoldal: itt nincs #video_cim, a címsort az adatlapból építi fel a szkript
  'https://jobbmintatv.pro/online/Alkonyat/': `<div id="header"><a class="info" href="//jobbmintatv.pro/">JobbMintATv</a></div>
    <div id="main"><div class="nf-wrap"><div id="main_video"><div id="video"><iframe src="about:blank"></iframe></div>
    <div id="navigacio"><div id="navcont"><a class="adatlap" href="/online/Alkonyat/adatlap">Adatlap</a></div></div></div></div>
    <div id="sorozat_adatlap_film"><h1>Alkonyat</h1><h1>Twilight</h1><p>Leírás.</p>
    <div id="adatlap_menu">Évjárat: 2008 IMDb: 5.4</div></div></div><div id="footer"></div>`,
};

async function run(code, url, store = new Map(), overrides = {}, html = PAGES[url.split('#')[0]]) {
  const errors = [], vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(e.message + (e.detail ? ' · ' + (e.detail.stack || e.detail) : '')));
  const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body>${html}</body></html>`, { url, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window;
  Object.assign(w, {
    GM_getValue: (k, d) => store.has(k) ? store.get(k) : d, GM_setValue: (k, v) => store.set(k, v), GM_registerMenuCommand: () => {},
    GM_addStyle: css => { const s = w.document.createElement('style'); s.textContent = css; (w.document.head || w.document.documentElement).append(s); return s; },
    GM_xmlhttpRequest: o => setTimeout(() => o.onerror && o.onerror(new Error('offline')), 0),
    fetch: () => Promise.reject(new Error('offline')),
    matchMedia: q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } },
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    scrollTo: () => {}, scrollBy: () => {}, ...overrides,
  });
  w.HTMLElement.prototype.scrollIntoView = () => {};
  w.addEventListener('error', e => errors.push(e.message));
  w.addEventListener('unhandledrejection', e => errors.push('unhandled: ' + (e.reason && e.reason.stack || e.reason)));
  try { w.eval(code); } catch (e) { errors.push(e.stack); }
  await new Promise(r => setTimeout(r, 400));
  return { w, d: w.document, errors };
}

test('JobbMintATv filmoldal: a lejátszó gombsora a címsorba kerül (nem az adatblokk alá)', async () => {
  const { w, d, errors } = await run(out.desktop, 'https://jobbmintatv.pro/online/Alkonyat/');
  assert.deepEqual(errors, []);
  const bar = d.getElementById('nf-titlebar'), tools = d.getElementById('nf-player-tools');
  assert.ok(bar && tools, 'nincs címsor vagy gombsor');
  assert.equal(tools.parentElement, bar);
  assert.equal(bar.querySelector('h1').textContent, 'Alkonyat');
  assert.ok(tools.querySelector('[data-action="theater"]') && tools.querySelector('[data-action="details"]'));
  w.close();
});

for (const url of Object.keys(PAGES).filter(u => new URL(u).pathname === '/')) {
  test(`asztali változat: ${url} – lefut hiba nélkül, felépül a fejléc`, async () => {
    const { w, d, errors } = await run(out.desktop, url);
    assert.deepEqual(errors, []);
    assert.equal(d.documentElement.getAttribute('data-nf-run'), 'asztali');
    assert.ok(d.getElementById('nf-q'), 'nincs keresőmező (#nf-q)');
    assert.ok(!d.getElementById('nfmb-tabs'), 'az asztali változatban nem lehet mobil menüsor');
    w.close();
  });

  test(`mobil változat: ${url} – lefut hiba nélkül, felépül az alsó menüsor`, async () => {
    const { w, d, errors } = await run(out.mobile, url);
    assert.deepEqual(errors, []);
    assert.equal(d.documentElement.getAttribute('data-nf-run'), 'mobil');
    assert.ok(d.documentElement.hasAttribute('data-nf-mob'));
    const tabs = d.getElementById('nfmb-tabs');
    assert.ok(tabs, 'nincs alsó menüsor (#nfmb-tabs)');
    assert.ok([...tabs.children].some(b => /Keresés/.test(b.textContent)) && [...tabs.children].some(b => /Továbbiak/.test(b.textContent)));
    w.close();
  });
}

test('ha az asztali és a mobil változat is telepítve van, csak az első fut', async () => {
  const { w, d, errors } = await run(out.desktop, 'https://filmi.hu/');
  w.eval(out.mobile);
  await new Promise(r => setTimeout(r, 100));
  assert.deepEqual(errors, []);
  assert.equal(d.documentElement.getAttribute('data-nf-run'), 'asztali');
  assert.ok(!d.getElementById('nfmb-tabs'));
  assert.equal(d.querySelectorAll('#nf-q').length, 1);
  w.close();
});

test('Máshol: TMDB-only sorozat, saját lista, kézi jelölés és főcím', async t => {
  const url = 'https://filmi.hu/#nfx=tv:123:2:3';
  const store = new Map([['tmdbKey', 'test']]);
  const { w, d, errors } = await run(out.desktop, url, store, {
    GM_xmlhttpRequest: o => {
      const body = o.url.includes('/tv/123?') ? {
        name: 'Tesztcím', seasons: [{ season_number: 2, episode_count: 6 }],
        aggregate_credits: { cast: [{ id: 8, name: 'Teszt Elek' }] },
      } : {};
      setTimeout(() => o.onload({ status: 200, response: body }), 0);
    },
    prompt: () => '10-42',
  });
  t.after(() => w.close());
  assert.deepEqual(errors, []);
  const player = d.querySelector('#nfx-pl');
  assert.match(player.textContent, /Teszt Elek/);
  const control = label => [...player.querySelectorAll('button')].find(b => b.getAttribute('aria-label') === label);
  control('Hozzáadás a Saját listámhoz').click();
  assert.equal(Object.values(store.get('filmi:nf-list'))[0].title, 'Tesztcím');
  control('Eltávolítás a Saját listámról').click();
  assert.deepEqual(Object.keys(store.get('filmi:nf-list')), []);
  control('Megnézettnek jelölés').click();
  assert.equal(store.get('filmi:nf-extprog')[url].manual, true);
  control('Főcím beállítása').click();
  const frame = player.querySelector('iframe').contentWindow;
  w.dispatchEvent(new w.MessageEvent('message', { source: frame, data: { nfAgent: 1, kind: 'pos', t: 17, dur: 1000, playing: true } }));
  assert.equal(player.querySelector('.nfp-skip').hidden, false);
  assert.equal(store.get('filmi:nf-extprog')[url].manual, true);
});

test('Máshol: régi pozíciók a megfelelő filmhez és sorozathoz kerülnek a kezdőlapon', async t => {
  const url = 'https://jobbmintatv.pro/';
  const store = new Map([['jmtv:nf-extprog', {
    [url + '#nfx=movie:42']: { title: 'Film', t: 600, dur: 600, u: 1 },
    [url + '#nfx=tv:42:1:1']: { title: 'Sorozat', s: 1, e: 1, t: 900, dur: 900, u: 2 },
    [url + '#nfx=tv:42:1:2']: { title: 'Sorozat', s: 1, e: 2, t: 400, dur: 900, u: 3 },
  }]]);
  const html = PAGES[url].replace('<div id="main"></div>', '<div id="main"><div class="lapozda"></div></div>');
  const { w, d, errors } = await run(out.desktop, url, store, {}, html);
  t.after(() => w.close());
  assert.deepEqual(errors, []);
  const links = name => [...d.querySelectorAll('section[aria-label="' + name + '"] a.nf-card')].map(a => a.hash);
  assert.deepEqual(links('Saját előzményeim'), ['#nfx=tv:42:1:2', '#nfx=movie:42']);
  assert.deepEqual(links('Folytasd a nézést'), ['#nfx=tv:42:1:2']);
});

test('Máshol: feliratot használva a következő rész magyar és angol felirata előre letöltődik', async t => {
  const url = 'https://filmi.hu/#nfx=tv:123:2:3';
  const store = new Map([['tmdbKey', 'test'], ['filmi:nf-subauto', { 'x:tv123': 'hu' }]]);
  const SRT = '1\n00:00:01,000 --> 00:00:02,000\nSzia\n';
  const asked = [];
  const { w, d, errors } = await run(out.desktop, url, store, {
    GM_xmlhttpRequest: o => {
      asked.push(o.url);
      let body = {};
      if (o.url.includes('/tv/123?')) body = { name: 'Tesztcím', original_name: 'Test Show', seasons: [{ season_number: 2, episode_count: 6 }] };
      else if (o.url.includes('subtitlecat.com/index.php?search=')) body = /S02E04/.test(decodeURIComponent(o.url)) ? '<table><tr><td><a href="/subs/9/Test.Show.S02E04.html">Test Show S02E04</a></td><td>12 languages</td></tr></table>' : '';
      else if (o.url.endsWith('/subs/9/Test.Show.S02E04.html')) body = '<a href="Test.Show.S02E04-hu.srt">hu</a><a href="Test.Show.S02E04-en.srt">en</a>';
      else if (/\.srt$/.test(o.url)) body = SRT;
      const text = typeof body === 'string' ? body : JSON.stringify(body);
      setTimeout(() => o.onload({ status: 200, response: o.responseType === 'json' ? body : text, responseText: text }), 0);
    },
  });
  t.after(() => w.close());
  assert.deepEqual(errors, []);
  const frame = d.querySelector('#nfx-pl iframe').contentWindow;
  w.dispatchEvent(new w.MessageEvent('message', { source: frame, data: { nfAgent: 1, kind: 'pos', t: 100, dur: 2400, playing: true } }));
  await new Promise(r => setTimeout(r, 300));
  const pre = store.get('filmi:nf-subpre')['x:tv123|2|4'];
  assert.ok(pre, 'a következő rész (2. évad 4. rész) előtöltve');
  assert.match(pre.hu.url, /S02E04-hu\.srt$/);
  assert.match(pre.en.url, /S02E04-en\.srt$/);
  const cached = Object.keys(store.get('filmi:nf-subtxt'));
  assert.ok(cached.some(k => k.endsWith('|hu')) && cached.some(k => k.endsWith('|en')), 'mindkét szöveg a gyorsítótárban');
  assert.ok(asked.some(u => /search=Test%20Show%20S02E04/.test(u)));
});

test('Máshol-adatlap: az előzmény-kártya az oldal adatlap-ablakát nyitja a TMDB-adatokkal, a folytatás-kártya közvetlenül indul', async t => {
  const url = 'https://jobbmintatv.pro/';
  const store = new Map([['tmdbKey', 'test'], ['jmtv:nf-extprog', { [url + '#nfx=tv:42:1:2']: { title: 'Sorozat', s: 1, e: 2, t: 400, dur: 900, u: 3, tmdb: 42 } }]]);
  const html = PAGES[url].replace('<div id="main"></div>', '<div id="main"><div class="lapozda"></div></div>');
  const { w, d, errors } = await run(out.desktop, url, store, {
    GM_xmlhttpRequest: o => {
      const body = /\/tv\/42\?/.test(o.url) ? { name: 'Sorozat', original_name: 'The Show', first_air_date: '2015-03-17', overview: 'Egy sorozat leírása.', poster_path: '/p.jpg', backdrop_path: '/b.jpg',
        seasons: [{ season_number: 0, episode_count: 2 }, { season_number: 1, episode_count: 13 }, { season_number: 2, episode_count: 19 }], external_ids: { imdb_id: 'tt3501584' } } : {};
      setTimeout(() => o.onload({ status: 200, response: body, responseText: JSON.stringify(body) }), 0);
    },
  }, html);
  t.after(() => w.close());
  assert.deepEqual(errors, []);
  const cardIn = name => d.querySelector('section[aria-label="' + name + '"] a.nf-card');
  const click = a => a.dispatchEvent(new w.MouseEvent('click', { bubbles: true, cancelable: true, button: 0 }));
  const cont = cardIn('Folytasd a nézést');
  assert.equal(cont.dataset.play, '1', 'a folytatás közvetlenül indul');
  click(cardIn('Saját előzményeim'));
  await new Promise(r => setTimeout(r, 200));
  const modal = d.getElementById('nf-modal');
  assert.equal(modal.hidden, false);
  assert.equal(modal.querySelector('.nf-d-title').textContent, 'Sorozat');
  assert.match(modal.querySelector('.nf-d-desc').textContent, /Egy sorozat leírása/);
  assert.match(modal.querySelector('.nf-d-meta').textContent, /2015.*2 évad/);
  assert.ok(modal.querySelector('.nf-d-eps'), 'részlista');
  assert.deepEqual([...modal.querySelectorAll('.nf-d-select option')].map(o => o.value), ['1', '2']);
  assert.match(modal.querySelector('.nf-btn-play').getAttribute('href'), /#nfx=tv:42:1:2$/, 'folytatás az utolsó Máshol nézett részről');
  assert.ok(modal.querySelector('[aria-label="Hozzáadás a Saját listámhoz"]'));
});

// Tévé mód: a lapon belüli teljes képernyős réteg (tévére küldéshez). A részváltás itt nem tölt be új oldalt.
test('tévé mód: a gomb teljes képernyős réteget nyit a lapon, Esc (kilépés a teljes képernyőből) bezárja', async () => {
  const { w, d, errors } = await run(out.desktop, 'https://jobbmintatv.pro/online/Alkonyat/');
  // a vezérlő a TMDB / adatlap betöltése (offline: 3 mp-es várakozás) után épül fel
  for (let i = 0; i < 40 && !d.querySelector('[data-action="tv"]'); i++) await new Promise(r => setTimeout(r, 100));
  const btn = d.querySelector('[data-action="tv"]');
  assert.ok(btn, 'nincs tévé mód gomb');
  // jsdom nem ismeri a teljes képernyőt: csonk, ami beállítja a fullscreenElement-et és jelez
  let fs = null;
  Object.defineProperty(d, 'fullscreenElement', { configurable: true, get: () => fs });
  w.HTMLElement.prototype.requestFullscreen = function () { fs = this; d.dispatchEvent(new w.Event('fullscreenchange')); return Promise.resolve(); };
  d.exitFullscreen = () => { fs = null; d.dispatchEvent(new w.Event('fullscreenchange')); return Promise.resolve(); };
  const main = d.querySelector('#video iframe');
  btn.click();
  await new Promise(r => setTimeout(r, 50));
  const tv = d.getElementById('nf-tv');
  assert.ok(tv, 'nem nyílt meg a réteg');
  assert.equal(fs, tv, 'nem a réteg ment teljes képernyőre');
  const ifr = tv.querySelector('iframe');
  assert.ok(ifr && !/fullscreen/.test(ifr.allow) && !ifr.hasAttribute('allowfullscreen'), 'a beágyazott lejátszó ne léphessen saját teljes képernyőre');
  assert.ok(!d.querySelector('.nfm-ov'), 'tévé módban nem kell a „kép a képben ablakban megy” réteg');
  assert.equal(main.getAttribute('src'), 'about:blank');
  // Esc: a böngésző kilép a teljes képernyőből → a réteg bezárul, a lap ugyanott marad
  fs = null; d.dispatchEvent(new w.Event('fullscreenchange'));
  await new Promise(r => setTimeout(r, 50));
  assert.equal(d.getElementById('nf-tv'), null, 'a réteg nem zárult be');
  assert.equal(w.location.pathname, '/online/Alkonyat/');
  assert.deepEqual(errors, []);
  w.close();
});

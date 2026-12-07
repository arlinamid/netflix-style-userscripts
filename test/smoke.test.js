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

async function run(code, url) {
  const errors = [], vc = new VirtualConsole();
  vc.on('jsdomError', e => errors.push(e.message + (e.detail ? ' · ' + (e.detail.stack || e.detail) : '')));
  const dom = new JSDOM(`<!DOCTYPE html><html><head></head><body>${PAGES[url]}</body></html>`, { url, runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: vc });
  const w = dom.window, store = new Map();
  Object.assign(w, {
    GM_getValue: (k, d) => store.has(k) ? store.get(k) : d, GM_setValue: (k, v) => store.set(k, v), GM_registerMenuCommand: () => {},
    GM_addStyle: css => { const s = w.document.createElement('style'); s.textContent = css; (w.document.head || w.document.documentElement).append(s); return s; },
    GM_xmlhttpRequest: o => setTimeout(() => o.onerror && o.onerror(new Error('offline')), 0),
    fetch: () => Promise.reject(new Error('offline')),
    matchMedia: q => ({ matches: false, media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
    IntersectionObserver: class { observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } },
    ResizeObserver: class { observe() {} unobserve() {} disconnect() {} },
    scrollTo: () => {}, scrollBy: () => {},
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

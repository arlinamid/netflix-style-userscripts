// A lejátszó-ügynök (src/core/player-agent.js) a beágyazott lejátszókban: kinek küldi a pozíciót, és milyen gyakran járja be a DOM-ot.
// Az ablak, a keretek és az idő csonk, a DOM jsdom.
'use strict';
const test = require('node:test'), assert = require('node:assert/strict');
const { JSDOM } = require('jsdom');
const { src } = require('./helpers.js');

// betölti az ügynököt egy keretbe ágyazott lejátszóként; anc: a location.ancestorOrigins (szülő → … → felső ablak)
function agent(anc, { video = true, host = 'ok.ru', ab = {}, play = null } = {}) {
  const dom = new JSDOM('<!DOCTYPE html><html><body><div class="player"></div></body></html>', { url: `https://${host}/videoembed/1`, pretendToBeVisual: true });
  const d = dom.window.document, posts = [], scans = [], walks = [], injected = [], loops = [];
  let tick = null, onMessage = null, clock = 1e6, vid = null;
  if (video) {
    const v = d.createElement('video');
    Object.defineProperty(v, 'duration', { value: 5400 });
    Object.defineProperty(v, 'currentTime', { value: 12, writable: true });
    let paused = !!play;
    Object.defineProperty(v, 'paused', { get: () => paused });
    v.setAttribute('src', 'https://cdn.example/film.mp4');
    v.play = () => { const r = play ? play(v) : Promise.resolve(); return Promise.resolve(r).then(() => { paused = false; }); };
    vid = v;
    Object.defineProperty(v, 'readyState', { value: 4 });
    Object.defineProperty(v, 'textTracks', { value: Object.assign([], { addEventListener() {} }) }); // a jsdomban nincs rendes TextTrackList
    d.querySelector('.player').append(v);
  }
  const app = d.documentElement.appendChild.bind(d.documentElement);
  d.documentElement.appendChild = n => { if (n.tagName === 'SCRIPT') injected.push(n.textContent); return app(n); };
  const qsa = d.querySelectorAll.bind(d), tw = d.createTreeWalker.bind(d);
  d.querySelectorAll = sel => (scans.push(sel), qsa(sel));
  d.createTreeWalker = (...a) => (walks.push(1), tw(...a));
  const top = { postMessage: (m, o) => posts.push([m, o]) };
  const deps = {
    SITE: null, FILMI_RE: /(^|\.)filmi\.hu$/, JMTV_RE: /(^|\.)jobbmintatv\.pro$/,
    AdBlock: { on: id => ab[id] !== false },
    window: { top }, location: { ancestorOrigins: anc, hostname: host, host, hash: '' }, document: d,
    addEventListener: (type, fn) => { if (type === 'message') onMessage = fn; },
    setInterval: fn => { if (!tick) tick = fn; else loops.push(fn); }, clearInterval: () => {}, setTimeout: () => {}, requestAnimationFrame: () => {},
    Date: { now: () => clock }, NodeFilter: dom.window.NodeFilter, innerHeight: 800, MutationObserver: dom.window.MutationObserver,
  };
  new Function(...Object.keys(deps), `'use strict';\n${src('core/player-agent.js')}`)(...Object.values(deps));
  return { posts, scans, walks, injected, loops, video: vid, doc: d, tick: () => tick && tick(), msg: (origin, data) => onMessage && onMessage({ origin, data }), ran: !!tick, advance: ms => { clock += ms; } };
}

test('a filmi.hu felső ablakának küld, pontosan az ő originjére', () => {
  const a = agent(['https://filmi.hu']);
  a.tick();
  assert.equal(a.posts.length, 1);
  assert.equal(a.posts[0][1], 'https://filmi.hu');
  assert.deepEqual({ kind: a.posts[0][0].kind, t: a.posts[0][0].t, dur: a.posts[0][0].dur }, { kind: 'pos', t: 12, dur: 5400 });
});

test('beágyazott keretláncban is a felső ablak (JobbMintATv) originjére küld', () => {
  const a = agent(['https://videopark.example', 'https://www.jobbmintatv.pro']);
  a.tick();
  assert.deepEqual(a.posts.map(p => p[1]), ['https://www.jobbmintatv.pro']);
});

test("soha nem küld '*' címzéssel: ha csak egy közbülső keret a két oldal egyike, nem küld semmit", () => {
  const a = agent(['https://filmi.hu', 'https://idegen.example']);
  assert.ok(a.ran, 'a parancsok fogadása és a reklámszűrés miatt az ügynök fut');
  a.tick(); a.advance(5000); a.tick();
  assert.deepEqual(a.posts, []);
});

test('a hasonló nevű idegen oldal nem számít a filmi.hu-nak (filmi.hu.valami.com)', () => {
  const a = agent(['https://filmi.hu.valami.com']);
  assert.equal(a.ran, false);
  a.tick();
  assert.deepEqual(a.posts, []);
});

test('parancsot csak a két oldalról fogad', () => {
  const a = agent(['https://filmi.hu']);
  a.msg('https://filmi.hu.valami.com', { nfCmd: 1, cmd: 'seek', t: 600, exact: true });
  a.tick();
  assert.ok(!a.posts.some(p => p[0].kind === 'seeked'));
  a.msg('https://filmi.hu', { nfCmd: 1, cmd: 'seek', t: 600, exact: true });
  a.tick();
  assert.ok(a.posts.some(p => p[0].kind === 'seeked' && p[0].t === 600));
});

test('a fő videót megjegyzi: 3 másodpercig nem keres újra, és a shadow rootokba csak akkor néz, ha a sima DOM-ban nincs videó', () => {
  const a = agent(['https://filmi.hu']);
  for (let i = 0; i < 3; i++) { a.tick(); a.advance(900); }
  assert.deepEqual(a.scans.filter(s => s === 'video' || s === '*'), ['video'], 'egy keresés, mélyebb bejárás nélkül');
  a.advance(1000); a.tick();
  assert.deepEqual(a.scans.filter(s => s === 'video' || s === '*'), ['video', 'video'], '3 mp után újra');
});

test('videó nélkül másodpercenként legfeljebb egyszer jár be mindent (a shadow rootokat is)', () => {
  const a = agent(['https://filmi.hu'], { video: false });
  a.tick(); a.tick(); a.tick();
  assert.deepEqual(a.scans.filter(s => s === 'video' || s === '*'), ['video', '*']);
  a.advance(1000); a.tick();
  assert.deepEqual(a.scans.filter(s => s === 'video' || s === '*'), ['video', '*', 'video', '*']);
});

test('saját felirat mellett az oldal szövegét feliratsoronként legfeljebb kétszer nézi át', () => {
  const a = agent(['https://filmi.hu']);
  a.msg('https://filmi.hu', { nfCmd: 1, cmd: 'subs', cues: [[0, 30, 'Ez egy hosszú feliratsor']], off: 0, label: 'magyar' });
  const before = a.walks.length; // a parancs maga egyszer átnézi
  for (let i = 0; i < 5; i++) { a.advance(1000); a.tick(); }
  assert.equal(a.walks.length - before, 1, 'ugyanannál a feliratsornál még egyszer, aztán nem');
});

test('reklámszűrő: a felugró ablakok tiltása minden beágyazott lejátszóban fut, kikapcsolva nem', () => {
  assert.ok(agent(['https://filmi.hu']).injected.some(c => c.includes("'open'") && c.includes('nf-popup')));
  assert.ok(!agent(['https://filmi.hu'], { ab: { popups: false } }).injected.some(c => c.includes('nf-popup')));
});

test('reklámszűrő: a videa „popup” jelzőjét és ajánlott-videó ugrását csak a videa.hu-n veszi ki', () => {
  assert.ok(agent(['https://www.jobbmintatv.pro'], { host: 'videa.hu' }).injected.some(c => c.includes('featurelist.popup')));
  assert.ok(!agent(['https://filmi.hu'], { host: 'ok.ru' }).injected.some(c => c.includes('featurelist.popup')));
  assert.ok(!agent(['https://filmi.hu'], { host: 'videa.hu', ab: { stay: false } }).injected.some(c => c.includes('featurelist.popup')));
});

test('idegen felső ablak alatt semmit nem injektál', () => {
  assert.deepEqual(agent(['https://idegen.example']).injected, []);
});

const flush = () => new Promise(r => setImmediate(r));
test('„play” parancs: nyugtáz, és elindítja a videót', async () => {
  const a = agent(['https://filmi.hu'], { play: () => {} });
  a.msg('https://filmi.hu', { nfCmd: 1, cmd: 'play' });
  assert.ok(a.posts.some(p => p[0].kind === 'autoplay'));
  a.loops[0](); await flush();
  assert.equal(a.video.paused, true, 'az első 2,5 mp-ben hagyja, hogy a lejátszó maga induljon');
  a.advance(3000); a.loops[0](); await flush();
  assert.equal(a.video.paused, false);
  assert.equal(a.video.muted, false);
  assert.equal(a.doc.getElementById('nf-unmute'), null);
});

test('„play” parancs: ha a böngésző hanggal nem engedi, némítva indul, és megjelenik a hang gomb', async () => {
  const a = agent(['https://filmi.hu'], { play: v => v.muted ? undefined : Promise.reject(Object.assign(new Error('x'), { name: 'NotAllowedError' })) });
  a.msg('https://filmi.hu', { nfCmd: 1, cmd: 'play' });
  a.advance(3000); a.loops[0](); await flush(); await flush();
  assert.equal(a.video.muted, true);
  assert.equal(a.video.paused, false);
  const b = a.doc.getElementById('nf-unmute'); assert.ok(b);
  b.click();
  assert.equal(a.video.muted, false);
  assert.equal(a.doc.getElementById('nf-unmute'), null);
});

test('„play” parancsot idegen oldalról nem fogad', () => {
  const a = agent(['https://filmi.hu'], { play: () => {} });
  a.msg('https://filmi.hu.valami.com', { nfCmd: 1, cmd: 'play' });
  assert.ok(!a.posts.some(p => p[0].kind === 'autoplay'));
  assert.deepEqual(a.loops, []);
});

test('az oldal-kontextusba injektált szkriptek érvényes JavaScriptek', () => {
  const codes = [...agent(['https://filmi.hu'], { host: 'videa.hu' }).injected, ...agent(['https://filmi.hu'], { host: '111movies.net' }).injected];
  assert.ok(codes.length >= 2);
  codes.forEach(c => assert.doesNotThrow(() => new Function(c), c.slice(0, 80)));
});

test('„play” parancs: ha a lejátszó saját reklámja megy egy másik videóban, a filmhez nem nyúl', async () => {
  let calls = 0;
  const a = agent(['https://filmi.hu'], { play: () => { calls++; } });
  const ad = a.doc.createElement('video'); Object.defineProperty(ad, 'paused', { value: false }); Object.defineProperty(ad, 'duration', { value: 15 });
  a.doc.body.append(ad);
  a.msg('https://filmi.hu', { nfCmd: 1, cmd: 'play' });
  for (let i = 0; i < 4; i++) { a.advance(3000); a.loops[0](); await flush(); }
  assert.equal(calls, 0);
  assert.equal(a.video.paused, true);
});

test('„play” parancs: előbb a lejátszó saját Play gombját nyomja meg, a videót nem indítja közvetlenül', async () => {
  let calls = 0, clicks = 0;
  const a = agent(['https://filmi.hu'], { play: () => { calls++; } });
  const b = a.doc.createElement('button'); b.className = 'videa-toolbar-playpause'; Object.defineProperty(b, 'offsetWidth', { value: 40 });
  b.addEventListener('click', () => clicks++); a.doc.body.append(b);
  a.msg('https://filmi.hu', { nfCmd: 1, cmd: 'play' });
  a.advance(3000); a.loops[0](); await flush();
  a.advance(1000); a.loops[0](); await flush();
  assert.equal(clicks, 1);
  assert.equal(calls, 0);
});

const errorPanel = (a, text, noembed) => {
  const c = a.doc.createElement('div'); c.className = 'error-panel-content';
  c.innerHTML = (noembed ? '<span class="error-panel-noembed-icon"></span>' : '<span class="error-panel-icon"></span>') + `<div class="error-panel-text">${text}</div>` + (noembed ? '<a class="error-panel-button">Irány a Videa.hu!</a>' : '');
  Object.defineProperty(c.querySelector('.error-panel-text'), 'offsetWidth', { value: 300 });
  a.doc.body.append(c);
};

test('videa: törölt videónál egyszer jelzi a hibát a beágyazó oldalnak (a másik oldalon kereséshez)', () => {
  const a = agent(['https://filmi.hu'], { host: 'videa.hu', video: false });
  errorPanel(a, 'Törölt videó! (999)');
  a.tick(); a.advance(1000); a.tick();
  const g = a.posts.filter(p => p[0].kind === 'gone');
  assert.equal(g.length, 1);
  assert.equal(g[0][0].msg, 'Törölt videó! (999)');
  assert.equal(g[0][1], 'https://filmi.hu');
});

test('videa: a „csak a videa.hu-n nézhető” panel nem számít törölt videónak', () => {
  const a = agent(['https://www.jobbmintatv.pro'], { host: 'videa.hu', video: false });
  errorPanel(a, 'A videó beágyazva nem tekinthető meg!', true);
  a.tick(); a.advance(1000); a.tick();
  assert.ok(!a.posts.some(p => p[0].kind === 'gone'));
});

test('a törölt videó jelzése csak a videán fut', () => {
  const a = agent(['https://filmi.hu'], { host: 'ok.ru', video: false });
  errorPanel(a, 'Törölt videó! (999)');
  a.tick();
  assert.ok(!a.posts.some(p => p[0].kind === 'gone'));
});

test('saját felirat mellett a lejátszó natív felirata láthatatlan, és a visszakapcsolt sávval nem harcol a végtelenségig', () => {
  const a = agent(['https://jobbmintatv.pro']);
  // a vidmario-szerű lejátszó: a kikapcsolt sávot azonnal visszakapcsolja
  let sets = 0; const track = { kind: 'subtitles', get mode() { return 'showing'; }, set mode(m) { sets++; } };
  a.video.textTracks.push(track);
  a.msg('https://jobbmintatv.pro', { nfCmd: 1, cmd: 'subs', cues: [[0, 30, 'Öt perce észleli.']], off: 0, label: 'magyar' });
  for (let i = 0; i < 10; i++) { a.advance(1000); a.tick(); }
  assert.ok(sets >= 1 && sets <= 4, `legfeljebb négyszer kapcsolja ki (most ${sets})`);
  assert.ok(a.doc.documentElement.classList.contains('nf-subs-on'));
  assert.match([...a.doc.querySelectorAll('style')].map(s => s.textContent).join(''), /html\.nf-subs-on:not\(\.nf-subs-pip\) video::cue\{color:transparent/);
});

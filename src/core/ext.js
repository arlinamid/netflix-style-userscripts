  const Ext = (() => {
    const get = (k, d) => (gmGet ? gmGet(k, d) : d), set = (k, v) => { if (gmSet) gmSet(k, v); };
    const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const OTHER = SITE === 'filmi' ? 'JobbMintATv' : 'filmi.hu';
    const FILM_Q = new Set(['Q11424', 'Q506240', 'Q202866', 'Q24862', 'Q229390', 'Q93204', 'Q20650540', 'Q645928']);
    const TV_Q = new Set(['Q5398426', 'Q1259759', 'Q581714', 'Q117467246', 'Q15416', 'Q21191270', 'Q63952888', 'Q526877', 'Q7725310']);

    /* ---- keresés: TMDB ---- */
    async function viaTmdb(q) {
      if (!Extras.hasKey()) return [];
      const r = await Extras.tmdb('/search/multi?language=hu-HU&include_adult=false&query=' + encodeURIComponent(q)).catch(() => null);
      return ((r && r.results) || []).filter(x => (x.media_type === 'movie' || x.media_type === 'tv') && ((x.vote_count || 0) > 2 || (x.popularity || 0) > 3)).slice(0, 12).map(x => ({
        tv: x.media_type === 'tv', tmdb: x.id, imdb: '', title: x.title || x.name || '', orig: x.original_title || x.original_name || '',
        year: ((x.release_date || x.first_air_date || '').slice(0, 4)) || '', img: x.poster_path ? 'https://image.tmdb.org/t/p/w342' + x.poster_path : '',
        overview: x.overview || '', pop: x.popularity || 0, lang: x.original_language || '' }));
    }
    /* ---- keresés: magyar Wikipédia → Wikidata (magyar cím, eredeti cím, IMDb, TMDB) ---- */
    const wjson = u => fetch(u, { credentials: 'omit', headers: { accept: 'application/json' } }).then(r => r.ok ? r.json() : null).catch(() => null);
    async function viaWiki(q) {
      const s = await wjson(`https://hu.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=8&prop=pageprops|pageimages&ppprop=wikibase_item&piprop=thumbnail&pithumbsize=342&format=json&origin=*`);
      const pages = Object.values((s && s.query && s.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).filter(p => p.pageprops && p.pageprops.wikibase_item);
      if (!pages.length) return [];
      const ids = pages.map(p => p.pageprops.wikibase_item);
      const w = await wjson(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join('|')}&props=claims|labels&languages=hu|en&format=json&origin=*`);
      const ents = (w && w.entities) || {};
      const out = [];
      pages.forEach(p => {
        const e = ents[p.pageprops.wikibase_item]; if (!e || !e.claims) return;
        const val = pid => ((e.claims[pid] || [])[0] || {}).mainsnak; const v = pid => { const m = val(pid); return m && m.datavalue ? m.datavalue.value : null; };
        const kinds = (e.claims.P31 || []).map(c => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value.id).filter(Boolean);
        const tv = kinds.some(k => TV_Q.has(k)), film = kinds.some(k => FILM_Q.has(k));
        const imdb = v('P345'); if (!tv && !film && !(typeof imdb === 'string' && /^tt\d+$/.test(imdb))) return;
        const date = (v('P577') || v('P580') || {}).time || '';
        const ot = v('P1476');
        const langs = (e.claims.P364 || []).map(c => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value.id).filter(Boolean);
        out.push({ lang: langs.includes('Q9067') ? 'hu' : langs.length ? 'x' : '', tv: tv && !film, tmdb: +(tv ? v('P4983') : v('P4947')) || +(v('P4947') || v('P4983')) || 0, imdb: typeof imdb === 'string' ? imdb : '',
          title: (e.labels.hu && e.labels.hu.value) || p.title.replace(/\s*\((film|televíziós sorozat|sorozat|[^)]*film)\)\s*$/i, ''),
          orig: (ot && ot.text) || (e.labels.en && e.labels.en.value) || '', year: (date.match(/\d{4}/) || [''])[0], img: (p.thumbnail && p.thumbnail.source) || '', overview: '', pop: 0, wiki: 1 });
      });
      return out;
    }
    // a kettő összefésülve: azonos TMDB-/IMDb-azonosító vagy azonos (eredeti) cím + évszám egy tétel
    const MEM = new Map();
    function lookup(q) {
      const k = nrm(q); if (MEM.has(k)) return MEM.get(k);
      const pr = Promise.all([viaTmdb(q), viaWiki(q).catch(() => [])]).then(([a, b]) => {
        const out = a.slice();
        b.forEach(w => {
          const m = out.find(x => (w.tmdb && x.tmdb === w.tmdb && x.tv === w.tv) || (w.imdb && x.imdb === w.imdb));
          if (m) { if (!m.lang && w.lang) m.lang = w.lang; if (!m.imdb && w.imdb) m.imdb = w.imdb; if (!m.tmdb && w.tmdb) m.tmdb = w.tmdb; if (!m.img && w.img) m.img = w.img; if (/[áéíóöőúüű]/i.test(w.title) && !/[áéíóöőúüű]/i.test(m.title)) m.title = w.title; }
          else out.push(w);
        });
        return out.filter(x => x.title && (x.imdb || x.tmdb));
      });
      MEM.set(k, pr); return pr;
    }
    const keyOf = it => it.imdb || (it.tmdb ? (it.tv ? 'tv' : 'movie') + it.tmdb : it.okOnly || it.ok ? 'ok' + (it.okOnly || it.ok) : '');
    const idFor = it => it.imdb || (it.tmdb ? String(it.tmdb) : '');
    // ok: az ok.ru-feltöltés azonosítója (filmnél a forrás); azonosító nélküli ok.ru-videó: #nfx=ok:<id>
    const hrefFor = (it, s, e, ok) => !idFor(it) && it.ok ? `${location.origin}/#nfx=ok:${it.ok}`
      : `${location.origin}/#nfx=${it.tv ? 'tv' : 'movie'}:${encodeURIComponent(idFor(it))}${it.tv ? `:${s || 1}:${e || 1}` : ''}${!it.tv && ok ? '&ok=' + ok : ''}`;
    // a megnyitott címek adatai (a #nfx=… címhez): cím, eredeti cím, kép, TMDB-azonosító
    const remember = it => { const o = get('nf-ext', {}) || {}; o[keyOf(it)] = { tv: it.tv, tmdb: it.tmdb || 0, imdb: it.imdb || '', title: it.title, orig: it.orig || '', year: it.year || '', img: it.img || '', overview: it.overview || '', lang: it.lang || '',
        ok: it.ok || '', okv: it.okv || null, u: Date.now() };
      const ks = Object.keys(o); if (ks.length > 300) ks.sort((a, b) => o[a].u - o[b].u).slice(0, ks.length - 300).forEach(x => delete o[x]); set('nf-ext', o); };

    /* ---- keresőblokk ---- */
    const CSS = `
.nfx-sec,.nfx-sec *{box-sizing:border-box;float:none!important}
.nfx-sec{margin:34px 0 10px;text-align:left}
.nfx-h{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;font:800 19px Inter,sans-serif!important;color:#fff!important;margin:0 0 6px!important;padding:0!important;background:none!important;border:0!important}
.nfx-h small{font:500 13px Inter;color:#9a9a9a}
.nfx-sub{font:500 13px Inter;color:#8c8c8c;margin:0 0 14px}
.nfx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:22px 10px}
.nfx-c{display:block;color:#e5e5e5!important;text-decoration:none!important;border-radius:6px;transition:transform .2s}
.nfx-c:hover,.nfx-c:focus-visible{transform:scale(1.04)}
.nfx-p{position:relative;aspect-ratio:2/3;border-radius:6px;overflow:hidden;background:linear-gradient(145deg,#2c2c2c,#181818);display:flex;align-items:center;justify-content:center;font:800 15px/1.3 Inter;color:#888;text-align:center;padding:10px}
.nfx-p img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.nfx-b{position:absolute;left:6px;top:6px;z-index:2;padding:3px 7px;border-radius:3px;font:800 10px Inter;letter-spacing:.04em;text-transform:uppercase;color:#fff;background:#e50914}
.nfx-b.nfx-o{background:#2b6de5}.nfx-b.nfx-k{background:#ee8208}
.nfx-d{position:absolute;right:6px;bottom:6px;z-index:2;padding:2px 6px;border-radius:3px;font:700 11px Inter;color:#fff;background:rgba(0,0,0,.75)}
.nfx-wide .nfx-grid{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}.nfx-wide .nfx-p{aspect-ratio:16/9}
.nfx-okrow{margin:22px 0 0}.nfx-okrow .nfx-h{font-size:16px!important}
.nfx-t{font:700 13px/1.3 Inter;color:#fff;margin:8px 0 2px}
.nfx-m{font:500 12px/1.35 Inter;color:#9a9a9a}
@media (max-width:640px){.nfx-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px 6px}}
`;
    let cssDone = false;
    const css = () => { if (cssDone) return; cssDone = true; const st = document.createElement('style'); st.textContent = CSS + PLAYER_CSS; (document.head || document.documentElement).append(st); };
    const okWorthy = c => !c.tv && (c.lang === 'hu' || (!c.lang && +c.year && +c.year < 1960));
    const okKey = v => nrm(v.name) + '|' + (v.year || '');
    // ugyanaz a film ne legyen a „Máshol” és az „Az ok.ru-n” sávban is: a Máshol-beli marad
    const dedupe = () => { const shown = new Set([...document.querySelectorAll('.nfx-sec:not(.nfx-wide) .nfx-c[data-ok]')].map(a => a.dataset.ok));
      document.querySelectorAll('.nfx-wide').forEach(sec => { sec.querySelectorAll('.nfx-c[data-ok]').forEach(a => { if (shown.has(a.dataset.ok)) a.remove(); });
        if (!sec.querySelector('.nfx-c')) sec.hidden = true; }); };
    const okMeta = v => [v.year || '', v.dur ? Okru.fmtDur(v.dur) : ''].filter(Boolean).join(' · ');
    // ismert film (TMDB / Wikidata) az ok.ru-feltöltéssel
    function filmCard(c, okm, sub) {
      css();
      const a = document.createElement('a'); a.className = 'nfx-c'; a.href = hrefFor(c, 1, 1, okm.id); a.dataset.ok = okKey(okm);
      const meta = [c.orig && nrm(c.orig) !== nrm(c.title) ? c.orig : '', c.year, sub || ''].filter(Boolean).join(' · ');
      a.innerHTML = `<div class="nfx-p">${esc(c.title)}<span class="nfx-b nfx-k">ok.ru</span></div><div class="nfx-t">${esc(c.title)}</div><div class="nfx-m">${esc(meta)}</div>`;
      const img = c.img || okm.img; if (img) { const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = img; im.onerror = () => im.remove(); a.firstChild.prepend(im); }
      a.setAttribute('aria-label', `${c.title}${meta ? ', ' + meta : ''}, ok.ru`);
      a.addEventListener('click', ev => { if (ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); open({ ...c, ok: okm.id }, 1, 1, okm.id); });
      return a;
    }
    // azonosító nélküli ok.ru-videó (szabad keresés)
    function okCard(v) {
      const it = { tv: false, tmdb: 0, imdb: '', ok: v.id, okv: { id: v.id, name: v.name, title: v.title, raw: v.raw, year: v.year, dur: v.dur, img: v.img },
        title: v.name || v.title, orig: '', year: v.year ? String(v.year) : '', img: v.img, overview: '' };
      const a = document.createElement('a'); a.className = 'nfx-c'; a.href = hrefFor(it); a.dataset.ok = okKey(v);
      a.innerHTML = `<div class="nfx-p"><span class="nfx-b nfx-k">ok.ru</span>${v.dur ? `<span class="nfx-d">${esc(Okru.fmtDur(v.dur))}</span>` : ''}</div><div class="nfx-t">${esc(v.title)}</div><div class="nfx-m">${esc(okMeta(v))}</div>`;
      if (v.img) { const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = v.img; im.onerror = () => im.remove(); a.firstChild.prepend(im); }
      a.setAttribute('aria-label', `${v.title}, ${okMeta(v)}, ok.ru`);
      a.addEventListener('click', ev => { if (ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); open(it); });
      return a;
    }
    // „Az ok.ru-n”: szabad keresés a feltöltések címében (filmcím vagy szereplő: a feltöltők gyakran a szereplőket is beírják)
    function okBlock(q, onFound) {
      css();
      const sec = document.createElement('section'); sec.className = 'nfx-sec nfx-wide'; sec.hidden = true; sec.setAttribute('aria-label', 'Az ok.ru-n');
      if (nrm(q).replace(/ /g, '').length < 3) return sec;
      setTimeout(async () => {
        if (!sec.isConnected) return;
        const list = await Okru.films(q).catch(() => []);
        if (!sec.isConnected || !list.length) return;
        const grid = document.createElement('div'); grid.className = 'nfx-grid';
        list.slice(0, 18).forEach(v => grid.append(okCard(v)));
        sec.innerHTML = `<h3 class="nfx-h">Az ok.ru-n<small>filmhosszú feltöltések</small></h3>
          <p class="nfx-sub">Felhasználók feltöltései – főleg régi magyar filmek. A kép, a hang és a nyelv változó lehet.</p>`;
        sec.append(grid); sec.hidden = false; dedupe(); if (!sec.hidden && onFound) onFound(list.length);
      }, 600);
      return sec;
    }
    // egy személy (TMDB) itt nem elérhető magyar filmjei az ok.ru-n · works: [{tmdb, title, orig, year, img, role}] · active(): még kell-e
    function okRow(works, active) {
      css();
      const wrap = document.createElement('div'); wrap.className = 'nfx-okrow'; wrap.hidden = true;
      wrap.innerHTML = '<h4 class="nfx-h">Az ok.ru-n<small>felhasználói feltöltések</small></h4>';
      const grid = document.createElement('div'); grid.className = 'nfx-grid'; wrap.append(grid);
      let i = 0;
      const worker = async () => { while (i < works.length && active()) {
        const idx = i, w = works[i++]; const m = await Okru.find(w).catch(() => null); if (!m || !active()) continue;
        const c = { tv: false, tmdb: w.tmdb || 0, imdb: '', title: w.title, orig: w.orig || '', year: w.year ? String(w.year) : '', img: w.img || '', overview: '', lang: w.lang || '' };
        const card = filmCard(c, m, w.role || ''); card.dataset.i = idx;
        grid.insertBefore(card, [...grid.children].find(x => +x.dataset.i > idx) || null); wrap.hidden = false;
      } };
      Promise.all([worker(), worker(), worker()]);
      return wrap;
    }
    // q: a keresett szöveg · here: az itteni találatok ({title}) · onFound(n)
    function searchBlock(q, here, onFound) {
      css();
      const sec = document.createElement('section'); sec.className = 'nfx-sec'; sec.hidden = true; sec.setAttribute('aria-label', 'Máshol');
      if (nrm(q).replace(/ /g, '').length < 3) return sec;
      setTimeout(async () => {
        if (!sec.isConnected) return;
        const [cands0, other, onMk] = await Promise.all([lookup(q), Handoff.otherList(q), Mediaklikk.titles(q)]);
        // ami a Médiaklikken megvan, az ott fut (a Médiaklikk-találatok közt), nem a 111movies-on
        const cands = cands0.filter(c => ![c.title, c.orig].some(t => t && onMk.has(nrm(t))));
        if (!sec.isConnected) return;
        if (!cands.length) return;
        const active = () => sec.isConnected;
        const [localTitles, otherTitles] = await Promise.all([
          Handoff.indexTitles(here || [], active), Handoff.indexTitles(other, active),
        ]);
        const grid = document.createElement('div'); grid.className = 'nfx-grid';
        let nOther = 0, n111 = 0, nOk = 0;
        // magyar (vagy nagyon régi, nyelv nélküli) filmek: az ok.ru feltöltései közt keressük, a 111movies-on ezek ritkán vannak meg
        const okFor = new Map();
        await Promise.all(cands.filter(okWorthy).slice(0, 10).map(async c => { const m = await Okru.find(c); if (m) okFor.set(c, m); }));
        for (const c of cands) {
          if (!sec.isConnected) return;
          if ((localTitles.size || otherTitles.size) && !c.imdb && c.tmdb && Extras.hasKey()) {
            const ids = await Extras.tmdb(`/${c.tv ? 'tv' : 'movie'}/${c.tmdb}/external_ids`).catch(() => null);
            if (ids && ids.imdb_id) c.imdb = ids.imdb_id;
          }
          if (localTitles.has(c.imdb)) continue;
          const o = otherTitles.get(c.imdb);
          const okm = !o && okFor.get(c);
          if (okm) { nOk++; grid.append(filmCard(c, okm)); if (grid.childElementCount >= 18) break; continue; }
          const a = document.createElement('a'); a.className = 'nfx-c';
          const meta = [c.orig && nrm(c.orig) !== nrm(c.title) ? c.orig : '', c.year, c.tv ? 'sorozat' : 'film'].filter(Boolean).join(' · ');
          if (o) { a.href = o.href; nOther++; a.innerHTML = `<div class="nfx-p">${esc(c.title)}<span class="nfx-b">${esc(OTHER)}</span></div>`; }
          else { a.href = hrefFor(c, 1, 1); n111++; a.innerHTML = `<div class="nfx-p">${esc(c.title)}<span class="nfx-b nfx-o">Eredeti nyelven</span></div>`;
            a.addEventListener('click', ev => { ev.preventDefault(); open(c, 1, 1); }); }
          const img = c.img || (o && o.img); if (img) { const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = img; im.onerror = () => im.remove(); a.firstChild.prepend(im); }
          a.insertAdjacentHTML('beforeend', `<div class="nfx-t">${esc(c.title)}</div><div class="nfx-m">${esc(meta)}</div>`);
          a.setAttribute('aria-label', `${c.title}${meta ? ', ' + meta : ''}, ${o ? OTHER : 'eredeti nyelven, online forrásból'}`);
          grid.append(a);
          if (grid.childElementCount >= 18) break;
        }
        if (!grid.childElementCount || !active()) return;
        sec.innerHTML = `<h3 class="nfx-h">Máshol<small>${[nOther ? `${nOther} cím a ${esc(OTHER)}-n` : '', nOk ? `${nOk} magyar film az ok.ru-n` : '', n111 ? `${n111} cím eredeti nyelven (online forrásból)` : ''].filter(Boolean).join(' · ')}</small></h3>
          <p class="nfx-sub">Ezeket ezen az oldalon nem találtam. ${Extras.hasKey() ? 'Címek: TMDB és Wikipédia' : 'Címek: Wikipédia / Wikidata'}.</p>`;
        sec.append(grid); sec.hidden = false; dedupe(); if (onFound) onFound(grid.childElementCount);
      }, 450);
      return sec;
    }

    /* ---- lejátszó a #nfx=… címen ---- */
    const PLAYER_CSS = `
#nfx-pl,#nfx-pl *{box-sizing:border-box;float:none!important}
#nfx-pl{position:fixed;inset:0;z-index:950;overflow:auto;background:#0b0b0b;color:#e5e5e5;font-family:Inter,system-ui,sans-serif;text-align:left;padding:calc(var(--nf-head,68px) + 14px) 0 50px}
html.nfx-open,html.nfx-open body{overflow:hidden!important}
.nfx-in{width:min(1280px,94vw);margin:0 auto}
.nfx-box{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:10px;overflow:hidden;box-shadow:0 14px 50px rgba(0,0,0,.7)}
.nfx-box iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.nfx-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:16px 0 0}
.nfx-bar h1{flex:1;min-width:240px;margin:0!important;font:800 clamp(22px,2.4vw,32px)/1.15 Inter!important;color:#fff!important;padding:0!important;background:none!important;border:0!important}
.nfx-bar h1 small{display:block;font:500 14px Inter;color:#9a9a9a;margin-top:6px}
.nfx-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:42px;min-width:42px;padding:0 14px;border-radius:6px;border:0;background:rgba(255,255,255,.12);color:#fff!important;font:700 14px Inter;cursor:pointer;text-decoration:none!important}
.nfx-btn:hover{background:rgba(255,255,255,.22)}.nfx-btn[aria-pressed="true"]{background:rgba(255,255,255,.3)}.nfx-btn svg{width:20px;height:20px}.nfx-btn.nfx-pri{background:#fff;color:#000!important}
.nfx-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.nfx-sel{width:auto!important;padding:0 10px;border-radius:6px;border:1px solid #3a3a3a;background:#141414;color:#fff;font:600 14px Inter}
.nfx-ov{margin:14px 0 0;max-width:900px;font:400 15px/1.6 Inter;color:#cfcfcf}
.nfx-note{margin:10px 0 0;font:500 12px Inter;color:#777}
#nfx-pl{overflow-anchor:none}.nfx-more{margin-top:10px}.nfx-more .nfx-sec{margin:28px 0 6px}
#nfx-pl .nf-x-sec{padding:26px 0 4px}
.nfx-st{font:500 12px Inter;color:#6f6f6f;margin:14px 0 0}
`;
    const ICO = {
      trailer: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.2v5.6l4.6-2.8z" fill="currentColor"/></svg>',
      seen: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
      seenOn: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
      intro: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5v14M9 7l8 5-8 5z"/><path d="M20 5v14"/></svg>',
      back: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
      next: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5 4.8v14.4a.8.8 0 0 0 1.2.7L16.5 13a1.2 1.2 0 0 0 0-2L6.2 4.1A.8.8 0 0 0 5 4.8zM18 4h2v16h-2z"/></svg>',
    };
    const parse = h => { h = String(h || '');
      const k = h.match(/#nfx=ok:(\d+)/); if (k) return { tv: false, id: 'ok' + k[1], imdb: '', tmdb: 0, okOnly: k[1], ok: k[1], s: 1, e: 1 };
      const m = h.match(/#nfx=(tv|movie):([^:&]+)(?::(\d+):(\d+))?(?:&ok=(\d+))?/); if (!m) return null; const id = decodeURIComponent(m[2]);
      return { tv: m[1] === 'tv', id, imdb: /^tt\d+$/.test(id) ? id : '', tmdb: /^\d+$/.test(id) ? +id : 0, s: +(m[3] || 1), e: +(m[4] || 1), ok: m[5] || '' }; };
    const info = (p, o = get('nf-ext', {}) || {}) => { if (p.okOnly) return o['ok' + p.okOnly] || null;
      return o[keyOf(p)] || Object.values(o).find(x => !!x.tv === p.tv && ((p.imdb && x.imdb === p.imdb) || (p.tmdb && x.tmdb === p.tmdb))) || null; };
    const progKey = c => c.href;
    const progAll = () => get('nf-extprog', {}) || {};
    function historyEntries() {
      const latest = {}, titles = get('nf-ext', {}) || {};
      for (const [href, w] of Object.entries(progAll())) {
        const p = parse(href);
        if (!p || !(w.t > 0) || !(w.dur > 0)) continue;
        const it = info(p, titles) || p, slug = 'x:' + keyOf(it);
        if (latest[slug]?.u >= w.u) continue;
        latest[slug] = { ...w, slug, href, img: w.img || it.img, tmdb: w.tmdb || it.tmdb, tv: p.tv, film: !p.tv };
      }
      return latest;
    }
    function removeHistory(slug) {
      const all = progAll(), titles = get('nf-ext', {}) || {};
      for (const href of Object.keys(all)) {
        const p = parse(href);
        if (p && 'x:' + keyOf(info(p, titles) || p) === slug) delete all[href];
      }
      set('nf-extprog', all);
    }
    // A kezdőlap „Neked ajánljuk” sorának Máshol-része (src/core/extras.js homeRows): a Máshol nézett címek TMDB-ajánlásai,
    // az oldal kártyáival. Az oldalon fent lévő cím az oldal adatlapjára mutat, a többi a másik oldalra vagy a Máshol lejátszóra.
    // CARD_X: a nem az oldal adatlapjára mutató kártyák címe → a TMDB-adatuk (mini-kártya, előzetes; kattintáskor a remember)
    const CARD_X = new Map();
    addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); const it = a && CARD_X.get(a.href); if (it && a.hash.startsWith('#nfx=')) remember(it); }, true);
    const homeSeeds = () => !Extras.hasKey() ? [] : Object.values(historyEntries()).sort((a, b) => b.u - a.u).filter(w => w.tmdb && w.t / w.dur >= 0.25).slice(0, 3);
    async function homeCandidates(max = 14) {
      const seeds = homeSeeds(); if (!seeds.length) return [];
      const id = it => (it.tv ? 'tv:' : 'movie:') + it.tmdb;
      const seen = new Set(Object.values(historyEntries()).map(id)), scores = new Map();
      const lists = await Promise.all(seeds.map(w => similarOf(w).catch(() => [])));
      lists.forEach((list, i) => list.forEach(({ c }, rank) => {
        const k = id(c); if (seen.has(k)) return;
        const x = scores.get(k) || { c, score: 0, reason: seeds[i].title + ' alapján' };
        x.score += Math.min(1, seeds[i].t / seeds[i].dur) / ((1 + i * 0.25) * (1 + rank * 0.1));
        scores.set(k, x);
      }));
      return placeCards([...scores.values()].sort((a, b) => b.score - a.score), max);
    }
    // TMDB-címek → az oldal kártyái ({ it, score }), a sorrend megtartásával: ami az oldalon fent van, az oldal adatlapjára mutat,
    // a többi a másik oldalra, az ok.ru-feltöltésre vagy a Máshol lejátszóra (jelöléssel). list: [{ c, score?, reason? }]
    async function placeCards(list, max) {
      const ranked = list.slice(0, max + 8), out = [];
      let i = 0;
      const worker = async () => { while (i < ranked.length && out.length < max) {
        const idx = i, x = ranked[i++], w = await placeOf(x.c).catch(() => null); if (!w) continue;
        const c = { ...(w.k === 'ok' ? { ...x.c, ok: w.okm.id } : x.c), place: w.k === 'other' ? { k: 'other', href: w.href } : null };
        const href = w.k === 'here' || w.k === 'other' ? w.href : w.k === 'ok' ? hrefFor(c, 1, 1, w.okm.id) : hrefFor(c, 1, 1);
        const badge = w.k === 'other' ? OTHER.toUpperCase() : w.k === 'ok' ? 'OK.RU' : w.k === 'online' ? 'EREDETI NYELVEN' : '';
        if (w.k !== 'here') CARD_X.set(href, c);
        out.push({ idx, it: { href, title: c.title, img: (w.k === 'here' && w.img) || c.img || w.img || '', year: c.year, series: c.tv, badge, sub: x.reason }, score: x.score || 0 });
      } };
      await Promise.all([worker(), worker(), worker(), worker()]);
      return out.sort((a, b) => a.idx - b.idx);
    }
    // Máshol-cím adatlapja az oldal saját adatlap-ablakában (Modal): az oldal renderDetail-jének megfelelő adatok a TMDB-ből.
    // ext: nincs itteni rész-lista; az évadok részeit az addGaps tölti a TMDB-ből (az oldal adatlapján is ez pótolja a hiányzókat).
    const DET = new Map();
    function details(href) {
      const p = nfxHere(href), base = CARD_X.get(href) || (p && (info(p) || p));
      if (!base || (!base.tmdb && !base.imdb) || !Extras.hasKey()) return Promise.resolve(null);
      const k = (base.tv ? 'tv' : 'movie') + (base.tmdb || base.imdb);
      if (!DET.has(k)) DET.set(k, (async () => {
        const it = { ...base }, t = it.tv ? 'tv' : 'movie';
        if (!it.tmdb) { const f = await Extras.tmdb(`/find/${it.imdb}?external_source=imdb_id`); it.tmdb = ((it.tv ? f.tv_results : f.movie_results) || [])[0]?.id || 0; if (!it.tmdb) return null; }
        const x = await Extras.tmdb(`/${t}/${it.tmdb}?language=hu-HU&append_to_response=external_ids`);
        it.imdb = it.imdb || x.imdb_id || x.external_ids?.imdb_id || '';
        it.title = it.title || x.title || x.name || ''; it.orig = it.orig || x.original_title || x.original_name || '';
        it.year = it.year || (x.release_date || x.first_air_date || '').slice(0, 4); it.lang = it.lang || x.original_language || '';
        it.overview = it.overview || x.overview || '';
        const poster = x.poster_path ? 'https://image.tmdb.org/t/p/w500' + x.poster_path : it.img || '', bd = x.backdrop_path ? 'https://image.tmdb.org/t/p/w1280' + x.backdrop_path : '';
        it.img = it.img || poster;
        if (!it.place) remember(it); // a lejátszás gombja és a részek a Máshol lejátszót nyitják: ott ezekből az adatokból dolgozik
        const seasons = (x.seasons || []).filter(z => z.season_number > 0 && z.episode_count > 0).map(z => ({ n: z.season_number, eps: z.episode_count }));
        const last = historyEntries()['x:' + keyOf(it)];
        return { ext: true, slug: 'x:' + keyOf(it), url: hrefFor(it), title: it.title, orig: it.orig, year: it.year, desc: it.overview, isFilm: !it.tv,
          img: SITE === 'filmi' ? poster : bd || poster, fallback: poster, imdbId: it.imdb, tmdbTarget: { type: t, id: it.tmdb },
          play: it.place ? it.place.href : it.ok ? hrefFor(it, 1, 1, it.ok) : hrefFor(it, 1, 1),
          seasons, episodes: [], epSeason: last && last.s, cur: last && last.s ? { s: last.s, e: last.e } : null,
          cast: [], cats: [], director: [], age: '', imdb: '',
          similarLoad: async () => (await placeCards(await similarOf(it).catch(() => []), 18)).map(y => y.it) };
      })().catch(() => null));
      return DET.get(k);
    }
    // a mini-kártya ezeknél nem az oldal adatlapjából dolgozik, hanem a TMDB-ből (src/core/mini.js)
    const nfxHere = href => { try { const u = new URL(href, location.href); return u.origin === location.origin && u.hash.startsWith('#nfx=') ? parse(u.hash) : null; } catch (e) { return null; } };
    const known = href => CARD_X.has(href) || !!nfxHere(href);
    const MINI_X = new Map();
    function miniMeta(href) {
      const p = nfxHere(href), it = CARD_X.get(href) || (p && (info(p) || p));
      if (!it || !Extras.hasKey() || (!it.tmdb && !it.imdb)) return Promise.resolve(null);
      const k = (it.tv ? 'tv' : 'movie') + (it.tmdb || it.imdb);
      if (!MINI_X.has(k)) MINI_X.set(k, (async () => {
        let tmdb = it.tmdb;
        if (!tmdb) { const f = await Extras.tmdb(`/find/${it.imdb}?external_source=imdb_id`); tmdb = ((it.tv ? f.tv_results : f.movie_results) || [])[0]?.id; if (!tmdb) return null; }
        const d = await Extras.tmdb(`/${it.tv ? 'tv' : 'movie'}/${tmdb}?language=hu-HU&append_to_response=videos&include_video_language=hu,en,null`);
        return { k: bestTrailer(d.videos?.results), bd: d.backdrop_path || null, title: d.title || d.name || it.title, year: (d.release_date || d.first_air_date || '').slice(0, 4),
          vote: d.vote_count >= 10 ? Math.round(d.vote_average * 10) / 10 : 0, seasons: d.number_of_seasons || 0, tv: !!it.tv, genres: (d.genres || []).map(g => g.name) };
      })().catch(() => null));
      return MINI_X.get(k);
    }
    function open(it, s, e, ok) { remember(it); const h = hrefFor(it, s, e, ok); if (location.hash === h.slice(h.indexOf('#'))) start(); else location.href = h; }
    // azonosító nélküli ok.ru-videó: a címéből (név + évszám) megkeressük a filmet a TMDB-n / Wikipédián
    async function okEnrich(it) {
      const v = it.okv; if (!v || !v.name) return it;
      const c = (await lookup(v.name).catch(() => [])).find(x => !x.tv && [x.title, x.orig].some(t => t && nrm(t) === nrm(v.name)) && (!v.year || !+x.year || Math.abs(+x.year - v.year) <= 1));
      if (!c) return it;
      return { ...it, tmdb: c.tmdb || 0, imdb: c.imdb || '', title: c.title, orig: c.orig, year: c.year || it.year, img: c.img || it.img, overview: c.overview || it.overview, lang: c.lang || it.lang };
    }
    // a választott forrás címenként (ok: ok.ru-feltöltés, p:<id>: online forrás); _def: a legutóbb választott online forrás az új címekhez
    const srcPrefs = () => get('nf-extsrc', {}) || {};
    const setSrcPref = (it, v) => { const o = srcPrefs(); o[keyOf(it)] = v; if (v.startsWith('p:')) o._def = v; const ks = Object.keys(o).filter(k => k !== '_def');
      if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(k => delete o[k]); set('nf-extsrc', o); };
    // TMDB: évadok részszáma (a következő résznél évadváltáshoz) és IMDb-azonosító (bevezető-átugrás, felirat)
    async function tmdbMore(it) {
      if (!Extras.hasKey()) return it;
      try {
        if (!it.tmdb && it.imdb) { const f = await Extras.tmdb(`/find/${it.imdb}?external_source=imdb_id`); const x = (it.tv ? f.tv_results : f.movie_results) || []; if (x[0]) it.tmdb = x[0].id; }
        if (it.tmdb) {
          const d = await Extras.tmdb(`/${it.tv ? 'tv' : 'movie'}/${it.tmdb}?language=hu-HU&append_to_response=external_ids,videos&include_video_language=hu,en,null`);
          it.trailer = bestTrailer(d.videos?.results);
          if (!it.imdb && d.external_ids && d.external_ids.imdb_id) it.imdb = d.external_ids.imdb_id;
          if (!it.title) it.title = d.title || d.name || ''; if (!it.orig) it.orig = d.original_title || d.original_name || '';
          if (!it.overview) it.overview = d.overview || ''; if (!it.img && d.poster_path) it.img = 'https://image.tmdb.org/t/p/w342' + d.poster_path;
          if (!it.lang) it.lang = d.original_language || ''; if (!it.year) it.year = (d.release_date || d.first_air_date || '').slice(0, 4);
          if (it.tv) it.seasons = (d.seasons || []).filter(x => x.season_number > 0).map(x => ({ n: x.season_number, eps: x.episode_count || 0 }));
        }
      } catch (e) {}
      return it;
    }
    /* ---- lejátszónézet: szereplők, ajánlók, egyéb adatok (TMDB) ----
       Az ajánlott címeknél megnézzük, hol érhetők el: ezen az oldalon, a másikon, (magyar és régi filmnél) az ok.ru-n, különben online forrásból. */
    const WHERE_X = new Map();
    const bare = t => nrm(String(t || '').replace(/\s*[-–:]?\s*\d+\.\s*évad.*$/i, ''));
    const siteHit = (list, c) => list.find(x => { const tn = [x.title, x.orig].filter(Boolean).map(bare);
      if (!tn.some(t => [c.title, c.orig].some(n => n && bare(n) === t))) return false;
      const y = +x.year || 0; return !y || !+c.year || Math.abs(y - +c.year) <= (c.tv ? 2 : 1); });
    function placeOf(c) {
      const k = (c.tv ? 'tv' : 'mv') + (c.tmdb || c.imdb || nrm(c.title) + c.year);
      if (WHERE_X.has(k)) return WHERE_X.get(k);
      const hit = (get('nf-xwhere', {}) || {})[k];
      if (hit && Date.now() - hit.t < (hit.v && hit.v.k !== 'online' ? 7 : 2) * 864e5) { const pr = Promise.resolve(hit.v); WHERE_X.set(k, pr); return pr; }
      const pr = (async () => {
        const names = [c.title, c.orig].filter((t, i, a) => t && a.findIndex(x => nrm(x) === nrm(t)) === i);
        for (const [site, kind] of [[SITE, 'here'], [SITE === 'filmi' ? 'jmtv' : 'filmi', 'other']])
          for (const t of names) { const m = siteHit(await Handoff.siteList(site, t), c); if (m) return { k: kind, href: m.href, img: m.img || '' }; }
        if (okWorthy(c)) { const m = await Okru.find(c).catch(() => null); if (m) return { k: 'ok', okm: m }; }
        return c.tmdb || c.imdb ? { k: 'online' } : null;
      })().catch(() => null).then(v => { const o = get('nf-xwhere', {}) || {}; o[k] = { v, t: Date.now() };
        const ks = Object.keys(o); if (ks.length > 1500) ks.sort((a, b) => o[a].t - o[b].t).slice(0, ks.length - 1500).forEach(x => delete o[x]); set('nf-xwhere', o); return v; });
      WHERE_X.set(k, pr); return pr;
    }
    function placeCard(c, w, sub) {
      if (w.k === 'ok') return filmCard(c, w.okm, sub);
      const a = document.createElement('a'); a.className = 'nfx-c';
      const meta = [c.year, sub || (c.tv ? 'sorozat' : 'film')].filter(Boolean).join(' · ');
      const badge = w.k === 'other' ? `<span class="nfx-b">${esc(OTHER)}</span>` : w.k === 'online' ? '<span class="nfx-b nfx-o">Eredeti nyelven</span>' : '';
      a.innerHTML = `<div class="nfx-p">${esc(c.title)}${badge}</div><div class="nfx-t">${esc(c.title)}</div><div class="nfx-m">${esc(meta)}</div>`;
      if (w.k === 'online') { a.href = hrefFor(c, 1, 1); a.addEventListener('click', ev => { if (ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); open(c, 1, 1); }); }
      else a.href = w.href;
      const img = c.img || w.img; if (img) { const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = img; im.onerror = () => im.remove(); a.firstChild.prepend(im); }
      a.setAttribute('aria-label', `${c.title}${meta ? ', ' + meta : ''}, ${w.k === 'here' ? 'ezen az oldalon' : w.k === 'other' ? OTHER : 'eredeti nyelven, online forrásból'}`);
      return a;
    }
    // egy ajánló szakasz: akkor tölt, amikor a közelébe görgetsz · load() → [{ c, sub }] (a legjobb elöl)
    function placeSec(title, note, load, root, max = 12) {
      const sec = document.createElement('section'); sec.className = 'nfx-sec'; sec.setAttribute('aria-label', title);
      sec.innerHTML = `<h3 class="nfx-h">${esc(title)}</h3><div class="nfx-grid"></div><p class="nfx-st" aria-live="polite">Címek keresése…</p>`;
      const grid = sec.querySelector('.nfx-grid'), st = sec.querySelector('.nfx-st');
      const io = new IntersectionObserver(async en => {
        if (!en.some(x => x.isIntersecting)) return; io.disconnect();
        const list = await load().catch(() => []); let i = 0, n = 0;
        const worker = async () => { while (i < list.length && n < max && sec.isConnected) {
          const idx = i, x = list[i++], w = await placeOf(x.c); if (!w || n >= max || !sec.isConnected) continue; n++;
          const card = placeCard(x.c, w, x.sub); card.dataset.i = idx; grid.insertBefore(card, [...grid.children].find(e => +e.dataset.i > idx) || null);
        } };
        await Promise.all([worker(), worker(), worker()]);
        if (!n) { sec.remove(); return; }
        st.textContent = note || ''; if (!note) st.remove();
      }, { root, rootMargin: '500px 0px' });
      io.observe(sec);
      return sec;
    }
    const fromTmdb = (x, tv) => ({ tv: x.media_type ? x.media_type === 'tv' : tv, tmdb: x.id, imdb: '', title: x.title || x.name || '', orig: x.original_title || x.original_name || '',
      year: (x.release_date || x.first_air_date || '').slice(0, 4), img: x.poster_path ? 'https://image.tmdb.org/t/p/w342' + x.poster_path : '', overview: x.overview || '', lang: x.original_language || '' });
    // hasonló címek: magyar filmnél előbb a hasonló korú, azonos műfajú magyar filmek, aztán a TMDB ajánlásai és hasonlói
    async function similarOf(it) {
      const t = it.tv ? 'tv' : 'movie', out = [], seen = new Set([t + it.tmdb]);
      const add = (arr, tv) => (arr || []).forEach(x => { const c = fromTmdb(x, tv); const k = (c.tv ? 'tv' : 'movie') + c.tmdb; if (!c.title || seen.has(k)) return; seen.add(k); out.push({ c }); });
      if (it.lang === 'hu' && !it.tv) {
        const d = await Extras.tmdb(`/movie/${it.tmdb}?language=hu-HU`).catch(() => null), y = +it.year || 0, g = d && d.genres && d.genres[0];
        if (y) { const r = await Extras.tmdb(`/discover/movie?language=hu-HU&with_original_language=hu&sort_by=vote_count.desc&primary_release_date.gte=${y - 8}-01-01&primary_release_date.lte=${y + 8}-12-31${g ? '&with_genres=' + g.id : ''}`).catch(() => null);
          add(r && r.results, false); }
      }
      const [a, b] = await Promise.all(['recommendations', 'similar'].map(k => Extras.tmdb(`/${t}/${it.tmdb}/${k}?language=hu-HU`).catch(() => null)));
      add(a && a.results, it.tv); add(b && b.results, it.tv);
      return out.slice(0, 30);
    }
    const personRow = (p, it, root) => placeSec(`További címek ${p.name} szereplésével`, '', async () => {
      if (!p.id) { const f = (await Extras.findPeople(p.name))[0]; if (!f) return []; p = { ...p, id: f.id }; }
      return (await Extras.personWorks({ id: p.id, dept: 'Acting' })).filter(w => w.tmdb !== it.tmdb).map(w => ({ c: { ...w, year: w.year ? String(w.year) : '', imdb: '' }, sub: w.role }));
    }, root);
    function moreFor(it, pl) {
      const box = document.createElement('div'); box.className = 'nfx-more';
      if (!Extras.hasKey() || !it.tmdb) return box;
      const rows = document.createElement('div'); const d = { imdbId: it.imdb, tmdbTarget: { type: it.tv ? 'tv' : 'movie', id: it.tmdb }, title: it.title, cast: [] };
      const ex = Extras.forExt(d, p => {
        // a szereplőre kattintva: a munkái az ajánlók élén
        const old = [...rows.querySelectorAll('.nfx-sec')].find(x => x.getAttribute('aria-label') === `További címek ${p.name} szereplésével`);
        const sec = old || personRow(p, it, pl); if (!old) rows.prepend(sec); sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      rows.append(placeSec(it.tv ? 'Hasonló sorozatok és filmek' : 'Hasonló filmek', `Ajánlások: TMDB · ${SITE === 'filmi' ? 'filmi.hu' : 'JobbMintATv'}, ${OTHER}, ok.ru vagy online forrás`, () => similarOf(it), pl));
      Extras.tmdbMeta(it.imdb, d.tmdbTarget).then(m => { if (m) m.cast.slice(0, 2).forEach(c => rows.append(personRow(c, it, pl))); });
      box.append(ex.cast, rows, ex.about);
      return box;
    }
    let started = false;
    async function start() {
      const p = parse(location.hash); if (!p) return;
      if (started) { location.reload(); return; } started = true;
      css();
      let it = { tv: p.tv, imdb: p.imdb, tmdb: p.tmdb, title: '', orig: '', year: '', img: '', overview: '', ...(info(p) || {}) };
      if (!it.imdb) it.imdb = p.imdb; if (!it.tmdb) it.tmdb = p.tmdb;
      if (p.okOnly) { it.ok = p.okOnly; if (!it.okv) it.okv = { id: p.okOnly, name: it.title, title: it.title, year: +it.year || 0, dur: 0 };
        if (!it.tmdb && !it.imdb) it = await okEnrich(it); }
      if (/^(tt)?\d+$/.test(it.title || '')) it.title = ''; // korábban azonosítóként mentett cím: a TMDB adja meg
      it = await tmdbMore(it);
      if (!it.title) it.title = it.orig || (it.okv && it.okv.name) || p.id;
      remember(it);
      // forrás: filmnél az ok.ru feltöltései vagy egy online forrás (111movies, VidLink, …). Magyar filmnél (és ha nincs más) az ok.ru az alap.
      const provs = PROVS.filter(x => x.imdb ? idFor(it) : it.tmdb), has111 = provs.length > 0;
      const pref = srcPrefs()[keyOf(it)] || '', defP = srcPrefs()._def || '';
      const prov = provs.find(x => 'p:' + x.id === pref) || (!pref && provs.find(x => 'p:' + x.id === defP)) || provs[0] || null;
      let okList = [];
      // ha a 111movies is szóba jön és nem magyar a film, az ok.ru-ra csak rövid ideig várunk
      if (!it.tv) okList = await Promise.race([Okru.matches(it).catch(() => []), new Promise(r => setTimeout(() => r([]), has111 && it.lang !== 'hu' ? 3500 : 13000))]);
      if (it.okv && it.okv.id && !okList.some(v => v.id === it.okv.id)) okList.unshift(it.okv);
      let okSel = p.ok || '';
      if (!okSel && !pref.startsWith('p:') && okList.length && (!has111 || it.lang === 'hu' || /\b(magyar|szinkron)/i.test(okList[0].raw || okList[0].title || ''))) okSel = okList[0].id;
      const okCur = okList.find(v => v.id === okSel) || (okSel ? { id: okSel, title: '', dur: 0 } : null);
      const nextOf = (s, e) => { if (!it.tv) return null; const se = (it.seasons || []).find(x => x.n === s);
        if (se && se.eps && e >= se.eps) { const nx = (it.seasons || []).find(x => x.n === s + 1); return nx ? { s: s + 1, e: 1 } : null; } return { s, e: e + 1 }; };
      const ctxFor = (s, e) => { const n = nextOf(s, e); const href = hrefFor(it, s, e);
        const saved = progAll()[href]; const t0 = saved && saved.t > 30 && (!saved.dur || saved.t < saved.dur - 60) ? saved.t : 0;
        return { href, slug: 'x:' + keyOf(it), title: it.title, orig: it.orig, s: it.tv ? s : 0, e: it.tv ? e : 0, isFilm: !it.tv, next: n ? hrefFor(it, n.s, n.e) : '', nextEp: n,
          imdb: it.imdb, img: it.img, _t0: t0,
          src: okCur && !it.tv ? Okru.embed(okCur.id) : prov ? prov.url(it.tv, prov.imdb ? idFor(it) : it.tmdb, s, e, t0) : 'about:blank' };
      };
      let ctx = ctxFor(p.s, p.e);
      // a lap: lejátszó, cím, évad / rész választó, gombok
      const pl = document.createElement('div'); pl.id = 'nfx-pl'; pl.setAttribute('role', 'dialog'); pl.setAttribute('aria-label', it.title);
      pl.innerHTML = `<div class="nfx-in"><div class="nfx-box"><iframe allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="origin"></iframe></div>
        <div class="nfx-bar"><button type="button" class="nfx-btn nfx-back" aria-label="Vissza" title="Vissza (Esc)">${ICO.back}</button><h1></h1><span class="nfx-tools"></span></div>
        <p class="nfx-ov"></p><p class="nfx-note"></p></div>`;
      pl.querySelector('.nfx-note').textContent = (okCur && !it.tv
        ? `Az ok.ru lejátszójával: felhasználói feltöltés${okCur.title ? ` („${okCur.title}”)` : ''}, a kép és a hang minősége változó lehet.`
        : `Eredeti nyelven, a ${prov ? prov.name : '111movies'} lejátszójával. Ha nem indul el, vagy nincs meg, válassz másik forrást a listából.`) + ' Ezt a címet sem a filmi.hu-n, sem a JobbMintATv-n nem találtam. '
        + (idFor(it) ? (Extras.hasKey() ? 'Adatok: TMDB, Wikipédia.' : 'Adatok: Wikipédia / Wikidata.') : '');
      const ifr = pl.querySelector('iframe'), box = pl.querySelector('.nfx-box'), tools = pl.querySelector('.nfx-tools'), h1 = pl.querySelector('h1');
      const hm = m => m >= 60 ? `${Math.floor(m / 60)} ó ${m % 60} p` : m + ' perc';
      const paintHead = () => { h1.innerHTML = `${esc(it.title)}<small>${esc([it.orig && nrm(it.orig) !== nrm(it.title) ? it.orig : '', it.year, it.tv ? `${ctx.s}. évad ${ctx.e}. rész` : 'film',
          !it.tv && it.rt ? hm(it.rt) : '', (it.genres || []).slice(0, 3).join(', '), it.vote ? 'TMDB ' + it.vote.toLocaleString('hu-HU') : ''].filter(Boolean).join(' · '))}</small>`;
        document.title = it.title + (it.tv ? ` · É${ctx.s} R${ctx.e}` : '') + (okCur && !it.tv ? ' · ok.ru' : ' · eredeti nyelven'); };
      paintHead(); pl.querySelector('.nfx-ov').textContent = it.overview || '';
      if (it.tv && it.tmdb && Extras.hasKey()) seasonInfo(it.tmdb, ctx.s).then(info => {
        const x = info[ctx.e]; if (!x || (!x.t && !x.o)) return;
        const ov = pl.querySelector('.nfx-ov'), b = document.createElement('b'); b.textContent = `${ctx.e}. rész${x.t ? ': ' + x.t : ''}`; b.style.cssText = 'display:block;color:#fff;margin-bottom:4px';
        ov.replaceChildren(b, x.o || it.overview || ''); if (x.mt) ov.append(Object.assign(document.createElement('i'), { textContent: x.mt === 1 ? ' · gépi fordítás' : ' · angolul', style: 'font-style:normal;color:#7d7d7d' }));
      });
      const close = () => { flush(); if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) history.back(); else location.href = location.origin + '/'; };
      pl.querySelector('.nfx-back').onclick = close;
      addEventListener('keydown', ev => { if (ev.key === 'Escape' && !document.querySelector('.nfm-pop') && !document.fullscreenElement) close(); });
      if (it.tv) {
        const ss = document.createElement('select'), es = document.createElement('select'); ss.className = es.className = 'nfx-sel'; ss.setAttribute('aria-label', 'Évad'); es.setAttribute('aria-label', 'Rész');
        const seasons = it.seasons && it.seasons.length ? it.seasons : Array.from({ length: Math.max(ctx.s, 10) }, (_, i) => ({ n: i + 1, eps: 0 }));
        seasons.forEach(x => ss.append(new Option(`${x.n}. évad`, x.n, false, x.n === ctx.s)));
        const fillEps = () => { const se = seasons.find(x => x.n === +ss.value); const n = (se && se.eps) || Math.max(ctx.e, 24); es.replaceChildren(...Array.from({ length: n }, (_, i) => new Option(`${i + 1}. rész`, i + 1, false, +ss.value === ctx.s && i + 1 === ctx.e))); };
        fillEps(); ss.onchange = () => { fillEps(); es.value = '1'; go(); }; es.onchange = () => go();
        const go = () => { flush(); location.href = hrefFor(it, +ss.value, +es.value); };
        tools.append(ss, es);
        if (provs.length > 1) {
          const ps = document.createElement('select'); ps.className = 'nfx-sel'; ps.setAttribute('aria-label', 'Forrás'); ps.title = 'Forrás';
          provs.forEach(x => ps.append(new Option(x.name, x.id, false, x === prov)));
          ps.onchange = () => { flush(); setSrcPref(it, 'p:' + ps.value); location.reload(); };
          tools.append(ps);
        }
        if (ctx.next) { const nb = document.createElement('a'); nb.className = 'nfx-btn nfx-pri'; nb.href = ctx.next; nb.innerHTML = ICO.next + '<span>Következő rész</span>'; nb.onclick = () => flush(); tools.append(nb); }
      } else if (okList.length || provs.length > 1) {
        // forrásválasztó: az ok.ru feltöltései (legjobb elöl) és, ha van azonosító, az online források
        const src = document.createElement('select'); src.className = 'nfx-sel'; src.setAttribute('aria-label', 'Forrás'); src.title = 'Forrás';
        const short = t => (t = String(t || '')).length > 42 ? t.slice(0, 40) + '…' : t;
        okList.slice(0, 10).forEach(v => src.append(new Option(`ok.ru · ${short(v.title || v.name)}${v.dur ? ' · ' + Okru.fmtDur(v.dur) : ''}`, v.id, false, v.id === okSel)));
        provs.forEach(x => src.append(new Option(`${x.name} · eredeti nyelven`, 'p:' + x.id, false, !okSel && x === prov)));
        src.onchange = () => { flush(); const v = okList.find(x => x.id === src.value);
          const go = h => { if (h.slice(h.indexOf('#')) === location.hash) location.reload(); else location.replace(h); };
          if (src.value.startsWith('p:')) { setSrcPref(it, src.value); return go(hrefFor(it, 1, 1, '')); }
          if (has111) setSrcPref(it, 'ok');
          // azonosító nélküli filmnél a feltöltés maga a cím: az újat is megjegyezzük, ugyanazzal a névvel
          if (!has111 && v) { const nx = { ...it, ok: v.id, okv: v }; remember(nx); go(hrefFor(nx)); }
          else go(hrefFor(it, 1, 1, src.value)); };
        tools.append(src);
      }
      document.body.append(pl); document.documentElement.classList.add('nfx-open');
      // szereplők, hasonló címek, a szereplők további címei, egyéb adatok (TMDB-kulccsal)
      pl.querySelector('.nfx-in').append(moreFor(it, pl));
      if (it.tmdb && Extras.hasKey()) Extras.tmdbMeta(it.imdb, { type: it.tv ? 'tv' : 'movie', id: it.tmdb }).then(m => { if (!m) return; it.rt = m.runtime; it.genres = m.genres; it.vote = m.votes >= 10 ? m.vote : 0; paintHead(); });
      ifr.src = ctx.src;
      // előzmény (külön tároló: ezek a címek egyik oldalon sincsenek)
      let last = { t: 0, dur: 0 }, lastSave = 0, resumed = false;
      const save = (c, t, dur) => { const o = progAll(); if (o[c.href]?.manual || !(t > 0 && dur > 0)) return; o[progKey(c)] = { t: Math.round(t), dur: Math.round(dur), u: Date.now(), title: it.title, img: it.img, tmdb: it.tmdb, next: c.next, nextEp: c.nextEp, s: c.s, e: c.e };
        const ks = Object.keys(o); if (ks.length > 800) ks.sort((a, b) => o[a].u - o[b].u).slice(0, ks.length - 800).forEach(x => delete o[x]); set('nf-extprog', o); };
      const watchedBtn = document.createElement('button');
      watchedBtn.type = 'button'; watchedBtn.className = 'nfx-btn';
      let marked = !!progAll()[ctx.href]?.manual;
      const paintWatched = () => { const label = marked ? 'Megnézve – jelölés törlése' : 'Megnézettnek jelölés'; watchedBtn.innerHTML = marked ? ICO.seenOn : ICO.seen;
        watchedBtn.title = label; watchedBtn.setAttribute('aria-label', label); watchedBtn.setAttribute('aria-pressed', String(marked)); };
      watchedBtn.onclick = () => {
        const all = progAll();
        if (marked) delete all[ctx.href];
        else all[ctx.href] = { title: it.title, img: it.img, tmdb: it.tmdb, s: ctx.s, e: ctx.e, next: ctx.next, nextEp: ctx.nextEp, t: 1, dur: 1, u: Date.now(), manual: true };
        marked = !marked; set('nf-extprog', all); paintWatched();
      };
      if (it.trailer) {
        const trailer = document.createElement('a');
        trailer.className = 'nfx-btn'; trailer.innerHTML = ICO.trailer; trailer.title = 'Előzetes (YouTube)'; trailer.setAttribute('aria-label', 'Előzetes megnyitása a YouTube-on');
        trailer.href = 'https://www.youtube.com/watch?v=' + it.trailer; trailer.target = '_blank'; trailer.rel = 'noopener';
        tools.append(trailer);
      }
      paintWatched(); tools.append(watchedBtn, Library.button({ key: 'x:' + keyOf(it), href: hrefFor(it), title: it.title, img: it.img, series: it.tv }, 'nfx-btn'));
      const flush = () => { if (!marked && last.dur && last.t > 0) save(ctx, last.t, last.dur); };
      addEventListener('pagehide', flush);
      const seek = (t, exact) => Media.walkPost(ifr.contentWindow, { nfCmd: 1, cmd: 'seek', t, exact: !!exact });
      const toast = html => { const old = document.getElementById('nfx-toast'); if (old) old.remove(); const t = document.createElement('div'); t.id = 'nfx-toast';
        t.style.cssText = 'position:fixed;left:50%;bottom:30px;transform:translateX(-50%);z-index:2147483600;max-width:min(560px,calc(100% - 24px));padding:14px 18px;border-radius:8px;background:rgba(24,24,24,.97);color:#e5e5e5;font:400 14px/1.45 Inter,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.6)';
        t.innerHTML = html; document.body.append(t); setTimeout(() => t.remove(), 7000); };
      const introTimes = () => get('nf-extintro', {}) || {};
      let intro = introTimes()[ctx.href];
      const introBtn = document.createElement('button');
      introBtn.type = 'button'; introBtn.className = 'nfx-btn'; introBtn.innerHTML = ICO.intro; introBtn.title = 'Főcím beállítása'; introBtn.setAttribute('aria-label', 'Főcím beállítása');
      introBtn.onclick = () => {
        const value = window.prompt('A főcím kezdete és vége másodpercben (például 30-95). Üresen hagyva törölheted.', intro ? intro.start + '-' + intro.end : '');
        if (value === null) return;
        const match = value.trim().match(/^(\d+)\s*-\s*(\d+)$/);
        if (value.trim() && (!match || +match[2] <= +match[1] + 2 || (last.dur && +match[2] >= last.dur))) {
          toast('Adj meg egy legalább három másodperces szakaszt a videón belül.'); return;
        }
        const all = introTimes();
        if (match) all[ctx.href] = { start: +match[1], end: +match[2] };
        else delete all[ctx.href];
        set('nf-extintro', all); intro = all[ctx.href]; toast(intro ? 'Főcím mentve ehhez a részhez vagy filmhez.' : 'Saját főcímidő törölve.');
      };
      tools.append(introBtn);
      const PB = Playback.attach({ host: box, href: ctx.href, customIntro: () => intro, imdbP: it.imdb, s: ctx.s, e: ctx.e, title: it.title, next: ctx.next, nextEp: ctx.nextEp, isFilm: !it.tv, seek, flush, toast });
      addEventListener('message', ev => {
        const m = ev.data; if (!m || m.nfAgent !== 1 || !Media.inTree(ifr.contentWindow, ev.source) || m.kind !== 'pos' || !(m.dur > 60)) return;
        last = { t: +m.t || 0, dur: +m.dur || 0 }; PB.onPos(last.t, last.dur, !!m.playing);
        // az ok.ru lejátszója nem kap kezdőidőt: az első jelzésnél tekerünk oda, ahol abbahagytad
        if (((okCur && !it.tv) || (prov && !prov.start)) && !resumed && ctx._t0 > 30) { resumed = true; if (last.t < 10 && ctx._t0 < last.dur - 60) { seek(ctx._t0, true);
          toast(`Folytatás innen: <b>${Math.floor(ctx._t0 / 60)}:${String(Math.floor(ctx._t0 % 60)).padStart(2, '0')}</b>`); } }
        if (m.playing && last.t > 0 && Date.now() - lastSave > 4000) { lastSave = Date.now(); save(ctx, last.t, last.dur); }
      });
      Media.controller({ ctx, noOrig: true, frame: () => ifr, host: () => box,
        resolve: async url => { const q = parse(url); return q ? ctxFor(q.s, q.e) : null; },
        save, prog: h => progAll()[h] || null, seek, toast,
        btn: (icon, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'nfx-btn'; b.title = label + (label === 'Kép a képben' ? ' (I)' : ''); b.setAttribute('aria-label', label); b.innerHTML = icon; b.onclick = fn; return b; },
        mount: list => tools.append(...list) });
    }
    /* ---- Adatlap: az itt hiányzó évadok és részek ----
       A sorozat teljes évad- és részlistája a TMDB-ből (kulcs nélkül a magyar Wikipédia epizódlistájából) jön. Ami ezen az oldalon nincs fent,
       az halványan bekerül a listába: a másik oldalon keressük (filmi.hu / JobbMintATv), ha ott sincs, a 111movies játssza le, eredeti nyelven. */
    const SEAS = new Map();
    function refSeasons(d) {
      const k = d.imdbId || ''; if (!k) return Promise.resolve(null);
      if (SEAS.has(k)) return SEAS.get(k);
      const cache = get('nf-seasons', {}) || {}, hit = cache[k];
      if (hit && Date.now() - hit.at < 3 * 864e5) { const p = Promise.resolve(hit); SEAS.set(k, p); return p; }
      const pr = (async () => {
        let tmdb = 0, list = [], src = '';
        const titles = {}; // kulcs nélkül: a részek magyar címe a Wikipédiából („évad:rész”)
        if (Extras.hasKey()) {
          const m = await Extras.tmdbMeta(k);
          if (m && m.type === 'tv') {
            tmdb = m.id;
            const t = await Extras.tmdb(`/tv/${m.id}`).catch(() => null), last = t && t.last_episode_to_air;
            list = ((t && t.seasons) || []).filter(x => x.season_number > 0 && x.episode_count > 0 && (!last || x.season_number <= last.season_number))
              .map(x => ({ n: x.season_number, eps: last && x.season_number === last.season_number ? Math.min(x.episode_count, last.episode_number) : x.episode_count }));
            if (list.length) src = 'TMDB';
          }
        }
        if (!list.length) {
          const w = (await Mediaklikk.wikiList(d.title).catch(() => null)) || (d.orig ? await Mediaklikk.wikiList(d.orig).catch(() => null) : null);
          const by = new Map(); ((w && w.eps) || []).forEach(x => { if (x.s > 0 && x.e > 0) { by.set(x.s, Math.max(by.get(x.s) || 0, x.e)); if (x.t) titles[x.s + ':' + x.e] = x.t; } });
          list = [...by].sort((a, b) => a[0] - b[0]).map(([n, eps]) => ({ n, eps }));
          if (list.length) src = 'Wikipédia';
        }
        return { at: Date.now(), tmdb, src, seasons: list, titles };
      })().then(r => { if (r.seasons.length) { const c = get('nf-seasons', {}) || {}; c[k] = r; const ks = Object.keys(c);
          if (ks.length > 200) ks.sort((a, b) => c[a].at - c[b].at).slice(0, ks.length - 200).forEach(x => delete c[x]); set('nf-seasons', c); }
        return r; }).catch(() => null);
      SEAS.set(k, pr); return pr;
    }
    const itemOf = (d, ref) => ({ tv: true, imdb: d.imdbId || '', tmdb: (ref && ref.tmdb) || 0, title: d.title, orig: d.orig || '', year: d.year || '',
      img: d.img ? new URL(d.img, location.href).href : '' });
    // hol van meg a rész: a másik oldalon (url) vagy csak a 111movies-on
    const WHERE = new Map();
    const whereIs = (d, s, e) => { const k = `${d.imdbId}:${s}:${e}`; if (!WHERE.has(k)) WHERE.set(k, Handoff.findOther({ title: d.title, orig: d.orig, imdb: d.imdbId, s, e, isFilm: false }).catch(() => null)); return WHERE.get(k); };
    /* ---- A részek címe, tartalma és képe (TMDB, magyarul) ----
       Az évad részei a TMDB-ből jönnek, magyarul. Ahol nincs magyar tartalom, az angolt a Google Fordító fordítja le (jelölve: gépi fordítás);
       ahol a magyar cím csak „1. epizód”, az eredeti cím marad. Kulcs nélkül a részek magyar címe a Wikipédia epizódlistájából jön, tartalom nélkül. */
    const EPI = new Map();
    const PLACE = /^(?:\d+\.?\s*)?(?:epiz[oó]d|r[eé]sz|episode)(?:\s*\d+)?\.?$/i;
    // több szöveg egy kérésben: a sorok közti üres sor a határ; ha a darabszám nem jön ki, egyenként
    async function trAll(texts) {
      const out = new Array(texts.length).fill(''), groups = []; let cur = [], len = 0;
      texts.forEach((t, i) => { if (cur.length && len + t.length > 1500) { groups.push(cur); cur = []; len = 0; } cur.push(i); len += t.length + 2; });
      if (cur.length) groups.push(cur);
      for (const g of groups) {
        const parts = await Media.gtx(g.map(i => texts[i].replace(/\s*\n+\s*/g, ' ')).join('\n\n')).then(r => r.split(/\n\s*\n/)).catch(() => []);
        if (parts.length === g.length) g.forEach((i, j) => { out[i] = parts[j].trim(); });
        else for (const i of g) out[i] = await Media.gtx(texts[i]).catch(() => '');
      }
      return out;
    }
    // { [rész]: { t: cím, o: tartalom, img: kép, mt: gépi fordítás } }
    function seasonInfo(tmdb, n) {
      const k = tmdb + ':' + n; if (EPI.has(k)) return EPI.get(k);
      const cache = get('nf-epinfo', {}) || {}, hit = cache[k];
      if (hit && Date.now() - hit.at < 14 * 864e5) { const p = Promise.resolve(hit.eps); EPI.set(k, p); return p; }
      const pr = (async () => {
        const hu = await Extras.tmdb(`/tv/${tmdb}/season/${n}?language=hu-HU`);
        const eps = {}, need = [];
        (hu.episodes || []).forEach(x => { const t = String(x.name || '').trim(), o = String(x.overview || '').trim();
          eps[x.episode_number] = { t: PLACE.test(t) ? '' : t, o, img: x.still_path ? 'https://image.tmdb.org/t/p/w300' + x.still_path : '', mt: 0 };
          if (!o || PLACE.test(t) || !t) need.push(x.episode_number); });
        if (need.length) {
          const en = await Extras.tmdb(`/tv/${tmdb}/season/${n}?language=en-US`).catch(() => null);
          const by = new Map(((en && en.episodes) || []).map(x => [x.episode_number, x]));
          const todo = [];
          need.forEach(e => { const x = by.get(e), m = eps[e]; if (!x || !m) return;
            if (!m.t && x.name && !PLACE.test(x.name)) m.t = x.name;
            if (!m.o && x.overview) todo.push([e, x.overview]); });
          const tr = todo.length ? await trAll(todo.map(x => x[1])) : [];
          todo.forEach(([e, o], i) => { eps[e].o = tr[i] || o; eps[e].mt = tr[i] ? 1 : 2; }); // 2: angolul maradt
        }
        return eps;
      })().then(eps => { const c = get('nf-epinfo', {}) || {}; c[k] = { at: Date.now(), eps }; const ks = Object.keys(c);
          if (ks.length > 150) ks.sort((a, b) => c[a].at - c[b].at).slice(0, ks.length - 150).forEach(x => delete c[x]); set('nf-epinfo', c); return eps; })
        .catch(() => { EPI.delete(k); return {}; });
      EPI.set(k, pr); return pr;
    }
    async function epInfo(d, n) {
      const ref = await refSeasons(d); if (!ref) return {};
      if (ref.tmdb && Extras.hasKey()) return seasonInfo(ref.tmdb, n);
      const out = {}; Object.entries(ref.titles || {}).forEach(([k, t]) => { const [s, e] = k.split(':'); if (+s === n) out[e] = { t, o: '', img: '' }; });
      return out;
    }
    const EP_CSS = `.nf-ep-o{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:6px 0 0;font:400 13px/1.45 Inter,system-ui,sans-serif;color:#bcbcbc}
.nf-ep-o i{font-style:normal;color:#7d7d7d}`;
    let epCss = false;
    // a lista sorai (li[data-ep]): cím, tartalom, kép
    function decorate(list, d, n, live) {
      if (!epCss) { epCss = true; const st = document.createElement('style'); st.textContent = EP_CSS; (document.head || document.documentElement).append(st); }
      epInfo(d, n).then(info => {
        if (!live()) return;
        list.querySelectorAll('li[data-ep]').forEach(li => {
          const e = +li.dataset.ep, x = info[e]; if (!x || li.dataset.dec) return; li.dataset.dec = '1';
          const t = li.querySelector('.nf-ep-t'), sub = li.querySelector('.nf-ep-s');
          if (x.t && t) t.textContent = `${e === 0 ? 'Különkiadás' : e + '.'} ${x.t}`;
          if (x.o && sub) { const p = document.createElement('p'); p.className = 'nf-ep-o'; p.title = x.o; p.textContent = x.o;
            if (x.mt) p.append(Object.assign(document.createElement('i'), { textContent: x.mt === 1 ? ' · gépi fordítás' : ' · angolul' })); sub.after(p); }
          const th = li.querySelector('.nf-ep-th');
          if (x.img && th) { let im = th.querySelector('img'); if (!im) { im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; th.prepend(im); }
            im.style.objectPosition = 'center'; im.src = x.img; }
        });
      }).catch(() => {});
    }
    const GAP_CSS = `.nf-epi.nf-miss .nf-ep-th img{filter:grayscale(1) brightness(.55)}.nf-epi.nf-miss .nf-ep-t{color:#bdbdbd}
.nf-ep-badge.nf-gap{background:#3a3a3a;color:#ddd}.nf-ep-badge.nf-gap.nf-o{background:#2b6de5;color:#fff}.nf-ep-badge.nf-gap.nf-x{background:#5b5b5b;color:#fff}`;
    let gapCss = false;
    const PLAY_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
    // az évadválasztóba az itt nem szereplő évadok („máshol”)
    function addSeasons(sel, d, onAdd) {
      refSeasons(d).then(ref => {
        if (!ref || !sel.isConnected) return;
        const have = new Set(d.seasons.map(x => x.n)); let n = 0;
        // az oldal „évadai” közül azok, amik a sorozatban nincsenek (pl. a JobbMintATv X-akták 19. évada: a két film)
        [...sel.options].forEach(o => { if (!o.dataset.gap && offRef(ref, +o.value)) o.textContent = `${o.value}. évad · egyéb feltöltés`; });
        ref.seasons.filter(x => !have.has(x.n)).forEach(x => {
          const o = new Option(`${x.n}. évad · máshol`, x.n); o.dataset.gap = '1';
          const after = [...sel.options].find(p => +p.value > x.n); sel.insertBefore(o, after || null); n++;
        });
        if (n && onAdd) onAdd(n);
      });
    }
    // a sorozatban nincs ilyen évad (a Wikipédia-listánál csak az utolsó utáni számít, mert az évadok felismerése ott bizonytalanabb)
    const offRef = (ref, n) => !!(ref && ref.seasons.length && !ref.seasons.some(x => x.n === n) && (ref.src === 'TMDB' || n > Math.max(...ref.seasons.map(x => x.n))));
    // n. évad: a hiányzó részek beillesztése a lista sorai közé (a sorok data-ep = a rész sorszáma)
    function addGaps(list, d, n, img) {
      if (!gapCss) { gapCss = true; const st = document.createElement('style'); st.textContent = GAP_CSS; (document.head || document.documentElement).append(st); }
      const gen = (list._gapGen = (list._gapGen || 0) + 1), live = () => list.isConnected && list._gapGen === gen;
      decorate(list, d, n, live);
      const empty = () => { if (!list.querySelector('.nf-epi')) list.replaceChildren(Object.assign(document.createElement('li'), { className: 'nf-eps-empty', textContent: 'Ehhez az évadhoz nem találtam részeket.' })); };
      return refSeasons(d).then(async ref => {
        if (!live()) return;
        const se = ref && ref.seasons.find(x => x.n === n);
        if (offRef(ref, n) && list.querySelector('.nf-epi') && !list.querySelector('.nf-off')) {
          const note = document.createElement('li'); note.className = 'nf-eps-empty nf-off';
          note.textContent = `A ${ref.src} szerint a sorozatnak ${ref.seasons.length} évada van, ${n}. évada nincs. Ide az oldal feltöltője valószínűleg filmeket vagy más évadok részeit tette, más számozással.`;
          list.prepend(note);
        }
        const have = new Set([...list.querySelectorAll('[data-ep]')].map(x => +x.dataset.ep));
        const miss = se ? Array.from({ length: se.eps }, (_, i) => i + 1).filter(e => !have.has(e)) : [];
        if (!miss.length) return empty();
        list.querySelectorAll('.nf-eps-empty').forEach(x => x.remove());
        const it = itemOf(d, ref), prog = progAll(), other = OTHER;
        const rows = miss.map(e => {
          const href = hrefFor(it, n, e), p = prog[href], pg = p && p.dur ? p.t / p.dur : 0;
          const li = document.createElement('li'); li.dataset.ep = e;
          li.innerHTML = `<a class="nf-epi nf-miss" href="${esc(href)}"><span class="nf-ep-n">${e}</span><div class="nf-ep-th">${img ? `<img alt="" loading="lazy" src="${esc(img)}">` : ''}${pg > 0 ? `<span class="nf-prog"><i style="width:${Math.min(100, pg * 100).toFixed(1)}%"></i></span>` : ''}<span>${PLAY_SVG}</span></div>
            <div><div class="nf-ep-t">${e}. rész</div><div class="nf-ep-s">${esc(d.title)} · ${n}. évad · nincs fent ezen az oldalon</div></div><span class="nf-ep-badge nf-gap">KERESÉS…</span></a>`;
          const a = li.firstChild, badge = a.lastChild, sub = a.querySelector('.nf-ep-s');
          let done = null;
          const settle = o => { done = o || 0; if (o && o.url) { a.href = o.url; badge.textContent = other.toUpperCase(); badge.classList.add('nf-x'); sub.textContent = `${d.title} · ${n}. évad · a ${other}-n`; }
            else { a.href = href; badge.textContent = 'EREDETI NYELVEN'; badge.classList.add('nf-o'); sub.textContent = `${d.title} · ${n}. évad · eredeti nyelven, online forrásból`; } };
          a.addEventListener('click', ev => {
            if (done && done.url) return; // a másik oldal része: sima hivatkozás
            ev.preventDefault();
            if (done === 0) return open(it, n, e);
            badge.textContent = 'KERESÉS…';
            whereIs(d, n, e).then(o => { settle(o); if (o && o.url) location.href = o.url; else open(it, n, e); });
          });
          a.setAttribute('aria-label', `${e}. rész, ${n}. évad, nincs fent ezen az oldalon`);
          const after = [...list.children].find(x => x.dataset.ep && +x.dataset.ep > e);
          list.insertBefore(li, after || null);
          return { e, settle };
        });
        decorate(list, d, n, live);
        // a másik oldal ellenőrzése a háttérben, kettesével (évadváltáskor leáll)
        let i = 0;
        const worker = async () => { while (i < rows.length && live()) { const r = rows[i++]; r.settle(await whereIs(d, n, r.e)); } };
        await Promise.all([worker(), worker()]);
      }).catch(() => { if (live()) empty(); });
    }
    if (parse(location.hash)) { const go = () => start(); if (document.body) go(); else document.addEventListener('DOMContentLoaded', go, { once: true }); }
    addEventListener('hashchange', () => { if (parse(location.hash)) start(); else if (started) location.reload(); });
    return { historyEntries, removeHistory, homeSeeds, homeCandidates, known, miniMeta, details, searchBlock, okBlock, okRow, open, lookup, addSeasons, addGaps };
  })();

  // Mindkét oldal ugyanebben a sorrendben és ugyanazokkal az ikonokkal építi fel a lejátszó vezérlőit.

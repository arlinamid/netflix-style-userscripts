  /* ================= Máshol: ami egyik oldalon sincs meg → 111movies, eredeti nyelven =================
     A keresőben: a TMDB (kulccsal) és a magyar Wikipédia / Wikidata (kulcs nélkül is) alapján kikeresi, mire gondolsz
     (magyar cím → eredeti cím, évszám, IMDb / TMDB azonosító). Ami az itteni találatok közt nincs, azt megnézi a másik oldalon;
     ha ott sincs, a 111movies lejátszójával játssza le, ezen a lapon, a #nfx=… cím alatt (felirat, kép a képben, folytatás). */
  const mkFilmCSS = `
.nf-mk-card{display:block;color:#fff!important;text-decoration:none!important;background:#222;border-radius:6px;overflow:hidden}
.nf-track>.nf-mk-card{flex:0 0 clamp(156px,18vw,256px)}
.nf-mk-cth{position:relative;aspect-ratio:16/9;background:#2a2a2a}
.nf-mk-card img{width:100%;height:100%;object-fit:cover;display:block}
.nf-mk-cprog{position:absolute;left:0;bottom:0;height:4px;background:#e50914}
.nf-mk-card span{display:block;padding:9px;font:600 14px/1.35 Inter,system-ui,sans-serif}
.nf-mk-card span small{display:block;margin-top:3px;font:500 12px Inter,system-ui,sans-serif;color:#9a9a9a}
.nf-mk-search{margin:24px 0}.nf-mk-search>a{color:#ddd;text-decoration:underline}
.nf-mk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-bottom:12px}
`;
  const Mediaklikk = (() => {
    const catalogUrl = 'https://mediaklikk.hu/tema/magyar-film/';
    const pages = new Map();
    function loadPage(n) {
      const hit = pages.get(n);
      if (hit && Date.now() - hit.at < 900000) return hit.result;
      const result = new Promise((resolve, reject) => {
        GM_xmlhttpRequest({ method: 'GET', url: n === 1 ? catalogUrl : catalogUrl + 'page/' + n + '/', anonymous: true, timeout: 8000,
          onerror: reject, ontimeout: reject, onload(r) {
            if (r.status !== 200) { reject(new Error('Médiaklikk')); return; }
            const doc = new DOMParser().parseFromString(r.responseText, 'text/html');
            const items = [];
            for (const a of doc.querySelectorAll('.oneListItem > a[href]')) {
              const url = new URL(a.getAttribute('href'), catalogUrl);
              if (url.origin !== 'https://mediaklikk.hu' || !/^\/(retro|filmek)\/video\//.test(url.pathname)) continue;
              const h = a.querySelector('h4')?.cloneNode(true);
              h?.querySelectorAll('.hms-sr-only').forEach(x => x.remove());
              const title = h?.textContent.trim();
              if (!title) continue;
              const image = a.querySelector('.oneListPic')?.style.backgroundImage.match(/^url\(["']?([^)"']+)/)?.[1];
              items.push({ title, href: url.href.replace(/\/?$/, '/'), retro: url.pathname.startsWith('/retro/'),
                img: image && /^(?:https:)?\/\/cdn\.cms\.mtv\.hu\//i.test(image) ? new URL(image, catalogUrl).href : '' });
            }
            resolve(items);
          } });
      });
      pages.set(n, { at: Date.now(), result });
      result.catch(() => pages.delete(n));
      return result;
    }
    /* ---- lejátszás ezen a lapon, a #nfmk=… címen ----
       A Médiaklikk filmoldala kerül a keretbe (a lejátszó csak mediaklikk.hu-s hivatkozóval indul), és a szkript ott csak a lejátszót hagyja meg.
       Alatta, mint a többi lejátszónál: filmnél a film adatai, sorozatnál az évadválasztó és a részek. A pozíciót a player.mediaklikk.hu-ban
       futó lejátszó-ügynök küldi: ebből lesz a folytatás, a kártyák csíkja és a következő rész ajánlója. */
    const PATH_RE = /^\/[\w-]+\/video\/[\w\/-]+\/$/;
    const API = 'https://mediaklikk.hu/wp-content/plugins/hms-tri-widgets/interfaces/vod-recommend.php';
    const gv = (k, d) => (gmGet ? gmGet(k, d) : d), sv = (k, v) => { if (gmSet) gmSet(k, v); };
    const pathOf = href => { try { const u = new URL(href, 'https://mediaklikk.hu/'); return u.hostname === 'mediaklikk.hu' ? u.pathname.replace(/\/?$/, '/') : ''; } catch (e) { return ''; } };
    const hashFor = (path, title) => '#nfmk=' + encodeURIComponent(path) + ':' + encodeURIComponent(title || '');
    const hrefFor = (path, title) => location.origin + '/' + hashFor(path, title);
    const parse = h => { const m = String(h || '').match(/#nfmk=([^:&]+)(?::([^&]*))?/); if (!m) return null;
      try { const path = decodeURIComponent(m[1]); return PATH_RE.test(path) ? { path, title: decodeURIComponent(m[2] || '').slice(0, 200) } : null; } catch (e) { return null; } };
    const progAll = () => gv('nf-mkprog', {}) || {};
    const progOf = path => { const p = progAll()[path]; return p && p.dur ? p : null; };
    const PL_CSS = `
#nf-mk-pl,#nf-mk-pl *{box-sizing:border-box;float:none!important}
#nf-mk-pl{position:fixed;inset:0;z-index:950;overflow:auto;background:#0b0b0b;color:#e5e5e5;font-family:Inter,system-ui,sans-serif;text-align:left;padding:calc(var(--nf-head,68px) + 14px) 0 50px}
html.nf-mk-open,html.nf-mk-open body{overflow:hidden!important}
.nf-mk-in{width:min(1280px,94vw);margin:0 auto}
.nf-mk-box{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:10px;overflow:hidden;box-shadow:0 14px 50px rgba(0,0,0,.7)}
.nf-mk-box iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.nf-mk-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:16px 0 0}
.nf-mk-bar h1{flex:1;min-width:240px;margin:0!important;font:800 clamp(22px,2.4vw,32px)/1.15 Inter,sans-serif!important;color:#fff!important;padding:0!important;background:none!important;border:0!important}
.nf-mk-bar h1 small{display:block;font:500 14px Inter,sans-serif;color:#9a9a9a;margin-top:6px}
.nf-mk-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.nf-mk-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:42px;min-width:42px;padding:0 14px;border-radius:6px;border:0;background:rgba(255,255,255,.12);color:#fff!important;font:700 14px Inter,sans-serif;cursor:pointer;text-decoration:none!important}
.nf-mk-btn:hover{background:rgba(255,255,255,.22)}.nf-mk-btn svg{width:20px;height:20px}.nf-mk-btn.nf-mk-pri{background:#fff;color:#000!important}
.nf-mk-sel{width:auto!important;height:42px;padding:0 10px;border-radius:6px;border:1px solid #3a3a3a;background:#141414;color:#fff;font:600 14px Inter,sans-serif}
.nf-mk-meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 0 0;font:600 14px Inter,sans-serif;color:#bcbcbc}
.nf-mk-meta:empty{display:none}
.nf-mk-age{padding:1px 7px;border:1px solid #888;border-radius:3px;font-size:12px;color:#e5e5e5}
.nf-mk-ov{margin:12px 0 0;max-width:900px;font:400 15px/1.6 Inter,sans-serif;color:#cfcfcf}
.nf-mk-ov:empty{display:none}
.nf-mk-eps[hidden]{display:none}
.nf-mk-src{margin-left:auto;font:500 12px Inter,sans-serif;color:#8c8c8c}
.nf-mk-eps h2{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:30px 0 12px!important;font:800 20px Inter,sans-serif!important;color:#fff!important;padding:0!important;background:none!important;border:0!important}
.nf-mk-ep{display:grid;grid-template-columns:34px minmax(120px,190px) 1fr;gap:16px;align-items:center;padding:14px 12px;border-top:1px solid #262626;color:#e5e5e5!important;text-decoration:none!important;border-radius:6px}
.nf-mk-ep:hover,.nf-mk-ep:focus-visible{background:#1c1c1c}
.nf-mk-ep.nf-mk-cur{background:#242424}
.nf-mk-ep>b{font:700 22px Inter,sans-serif;color:#9a9a9a;text-align:center}
.nf-mk-ep .nf-mk-th{position:relative;aspect-ratio:16/9;border-radius:4px;overflow:hidden;background:#222}
.nf-mk-ep .nf-mk-th img{width:100%;height:100%;object-fit:cover;display:block}
.nf-mk-ep strong{display:flex;justify-content:space-between;gap:12px;font:700 15px/1.3 Inter,sans-serif;color:#fff}
.nf-mk-ep strong small{flex:none;font:500 13px Inter,sans-serif;color:#9a9a9a}
.nf-mk-ep p{margin:6px 0 0;font:400 13px/1.45 Inter,sans-serif;color:#a8a8a8;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.nf-mk-prog{position:absolute;left:0;bottom:0;height:4px;background:#e50914}
@media (max-width:640px){.nf-mk-ep{grid-template-columns:minmax(100px,140px) 1fr}.nf-mk-ep>b{display:none}}
`;
    const ICO = {
      back: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
      next: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5 4.8v14.4a.8.8 0 0 0 1.2.7L16.5 13a1.2 1.2 0 0 0 0-2L6.2 4.1A.8.8 0 0 0 5 4.8zM18 4h2v16h-2z"/></svg>',
    };
    const gmPage = (method, url, data) => new Promise(resolve => GM_xmlhttpRequest({ method, url, data, anonymous: true, timeout: 10000,
      headers: data ? { 'Content-Type': 'application/json' } : undefined,
      onerror: () => resolve(null), ontimeout: () => resolve(null), onload: r => resolve(r.status === 200 ? r.responseText : null) }));
    // a filmoldal adatai: cím, év, hossz, korhatár, elérhetőség, leírás, kép, a bejegyzés azonosítója (ezzel kérhetők le a részek)
    const infos = new Map();
    function loadInfo(path) {
      if (infos.has(path)) return infos.get(path);
      const pr = gmPage('GET', 'https://mediaklikk.hu' + path).then(txt => {
        if (!txt) return null;
        const doc = new DOMParser().parseFromString(txt, 'text/html'), box = doc.querySelector('.vp-info.program_info');
        if (!box) return null;
        const t = (root, sel) => (root.querySelector(sel)?.textContent || '').replace(/\s+/g, ' ').trim();
        const until = box.querySelector('.available_until');
        const age = +((box.querySelector('.adultContentLimit [class^="acl-"]')?.className || '').match(/acl-(\d+)/) || [])[1] || 0;
        const postId = +(doc.querySelector('.vp-container[data-postid]')?.getAttribute('data-postid') || doc.querySelector('.firstCurrentItem[data-postid]')?.getAttribute('data-postid') || 0);
        return { title: t(box, '.article_title'), year: t(box, '.article_date_metas .year'), length: t(box, '.article_date_metas .length') || t(box, '.article_length'),
          until: until && !/display\s*:\s*none/i.test(until.getAttribute('style') || '') ? t(box, '.available_until') : '', age, lead: t(box, '.article_lead'),
          img: doc.querySelector('meta[property="og:image"]')?.getAttribute('content') || '', postId };
      });
      infos.set(path, pr); pr.then(x => { if (!x) infos.delete(path); });
      return pr;
    }
    // sorozat: a Médiaklikk „További részek” listája (filmnél üres). Az évadot a címből olvassa ki („I. Sorozat”, „2. évad”).
    const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
    const SEASON_RE = /(?:^|[\s,.(–-])([IVX]{1,4}|\d{1,2})\.\s*(?:sorozat|évad|szezon)\b/i;
    const SLASH_RE = /(?:^|\s)([IVX]{1,4}|\d{1,2})\/(\d{1,3})\b/;
    async function loadEpisodes(postId) {
      if (!postId) return [];
      const txt = await gmPage('POST', API, JSON.stringify({ id: postId, type: 'ByEpisode', excluded_ids: [] }));
      let j = null; try { j = JSON.parse(txt || 'null'); } catch (e) {}
      const raw = j && j.Results && j.Results.ByEpisode && j.Results.ByEpisode.Items;
      const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : [];
      const show = (list.find(x => x.ProgramPage && x.ProgramPage.Title) || {}).ProgramPage?.Title || '';
      const eps = list.map(x => {
        const path = pathOf(x.Permalink || ''); if (!PATH_RE.test(path)) return null;
        // évad a címből: „I. Sorozat”, „2. évad”, vagy „II/12.” (évad/rész)
        const full = String(x.Title || '').trim(), sm = full.match(SEASON_RE), sl = full.match(SLASH_RE);
        const season = sm ? (ROMAN[sm[1].toUpperCase()] || +sm[1] || 0) : sl ? (ROMAN[sl[1].toUpperCase()] || +sl[1] || 0) : (Array.isArray(x.Season) ? +x.Season[0] || 0 : +x.Season || 0);
        let name = full;
        const cut = sm || sl, after = cut ? full.slice(cut.index + cut[0].length).replace(/^[\s,.:–-]+/, '').trim() : '';
        if (after) name = after;
        else if (show && name.toLowerCase().startsWith(show.toLowerCase())) name = name.slice(show.length);
        name = name.replace(/^[\s,.:–-]*(?:([IVX]{1,4}|\d{1,2})\.\s*(?:sorozat|évad|szezon)\b|([IVX]{1,4}|\d{1,2})\/\d{1,3}\.?)?[\s,.:–-]*/i, '').trim() || full;
        return { path, full, name, season, slash: !!sl, num: (sl && +sl[2]) || +x.EpisodeNumber || 0, date: String(x.Date || ''), img: x.Image || '', min: x.LengthInMinutes || Math.ceil((+x.Length || 0) / 60) || 0,
          desc: String(x.Description || x.Lead || '').trim() };
      }).filter(Boolean);
      eps.sort((a, b) => (a.season || 99) - (b.season || 99) || a.num - b.num || a.date.localeCompare(b.date));
      // a Médiaklikk sorszáma a sorozaton átfutó (évadonként nem 1-től indul): a rész száma az évadon belüli helye
      const seen = {}; eps.forEach(e => { e.show = show; seen[e.season] = (seen[e.season] || 0) + 1; e.pos = e.slash && e.num ? e.num : seen[e.season]; });
      return eps;
    }

    /* ---- részek azonosítása: Wikipédia (a „… epizódjainak listája” szócikk), TMDB (kulccsal), IMDb-azonosító a Wikidatából ----
       A Médiaklikk sorszáma a sorozaton átfut, és az évadot sem mindig adja meg. A pontos évadot és részszámot a cím alapján keresi ki
       ezekből; az IMDb-azonosítóval működik a felirat-keresés és a bevezető átugrása. Az eredményt egy hétig megjegyzi. */
    const wjson = u => fetch(u, { credentials: 'omit', headers: { accept: 'application/json' } }).then(r => r.ok ? r.json() : null).catch(() => null);
    const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const STOP = new Set(['a', 'az', 'es', 'egy', 'the', 'and', 'of', 'resz', 'epizod']);
    const toks = (s, show) => { const sh = new Set(fold(show).split(' ')); return fold(s).split(' ').filter(w => w && !STOP.has(w) && !sh.has(w) && !/^\d+$/.test(w)); };
    // két cím hasonlósága 0–1: közös szavak (a ragozás miatt a legalább 4 betűs közös eleje is elég)
    const same = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b.slice(0, Math.max(4, b.length - 2))) || b.startsWith(a.slice(0, Math.max(4, a.length - 2)))));
    const sim = (A, B) => { if (!A.length || !B.length) return 0; let n = 0; const used = new Set();
      A.forEach(a => { const i = B.findIndex((b, j) => !used.has(j) && same(a, b)); if (i >= 0) { used.add(i); n++; } }); return n / Math.max(A.length, B.length); };
    const ORD = ['', 'elso', 'masodik', 'harmadik', 'negyedik', 'otodik', 'hatodik', 'hetedik', 'nyolcadik', 'kilencedik', 'tizedik', 'tizenegyedik', 'tizenkettedik'];
    const seasonOfHeading = t => { const f = fold(t); let m = f.match(/(\d{1,2}) (?:evad|szezon|sorozat|resz)\b/) || f.match(/\b(?:evad|season) (\d{1,2})\b/); if (m) return +m[1];
      const w = f.match(/\b([a-z]+) (?:evad|szezon|sorozat)\b/); const i = w ? ORD.indexOf(w[1]) : -1; if (i > 0) return i;
      m = f.match(/\b([ivx]{1,4}) (?:evad|szezon|sorozat)\b/); return m ? ROMAN[m[1].toUpperCase()] || 0 : 0; };
    // a szócikk táblázatai: a szakaszcím adja az évadot, a fejléc a cím és az évadon belüli sorszám oszlopát
    function wikiEpisodes(html) {
      const doc = new DOMParser().parseFromString(html, 'text/html'), out = [];
      let season = 0, sec = 0, secHasEps = false, autoSeason = 0;
      const walk = [...doc.querySelectorAll('h2, h3, table.wikitable')];
      for (const el of walk) {
        if (/^H[23]$/.test(el.tagName)) {
          if (/jegyzet|forr[aá]s|hivatkoz|kapcsol|l[aá]sd m[eé]g|k[uü]ls[oő]/i.test(el.textContent)) { season = -1; continue; }
          if (secHasEps) autoSeason++; secHasEps = false; sec++; season = seasonOfHeading(el.textContent); continue;
        }
        if (season < 0) continue;
        const rows = [...el.rows]; if (rows.length < 2) continue;
        const head = [...rows[0].cells].map(c => fold((c.querySelector('abbr') || {}).title || '') + ' ' + fold(c.textContent));
        const ti = (() => { let i = head.findIndex(h => /magyar cim/.test(h)); if (i < 0) i = head.findIndex(h => /\bcim/.test(h) && !/eredeti/.test(h)); if (i < 0) i = head.findIndex(h => /\bcim|title/.test(h)); return i; })();
        if (ti < 0) continue;
        const oi = head.findIndex((h, i) => i !== ti && /eredeti cim|original/.test(h));
        const ei = head.findIndex(h => /evadban|evadbeli|\bev\b|^ ?ev\./.test(h));
        let pos = 0;
        for (const r of rows.slice(1)) {
          const c = [...r.cells]; if (c.length !== rows[0].cells.length || c.some(x => x.tagName === 'TH' && x !== c[0])) continue;
          const title = ((c[ti].querySelector('b') || c[ti]).textContent || '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim(); if (!title) continue;
          pos++;
          const en = ei >= 0 ? parseInt(c[ei].textContent, 10) : NaN;
          out.push({ s: season || autoSeason + 1, e: en > 0 ? en : pos, t: title, o: oi >= 0 ? c[oi].textContent.replace(/\s+/g, ' ').trim() : '' });
        }
        if (pos) secHasEps = true;
      }
      return out;
    }
    async function wikiList(show) {
      const q = `"${show}" epizódjainak listája`;
      const s = await wjson(`https://hu.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=6&format=json&origin=*`);
      const hits = ((s && s.query && s.query.search) || []).map(x => x.title), f = fold(show);
      const titles = [...hits.filter(t => /epiz[oó]djainak list[aá]ja/i.test(t) && fold(t).includes(f)), ...hits.filter(t => fold(t).startsWith(f) || fold(t) === 'a ' + f)];
      for (const t of [...new Set(titles)].slice(0, 3)) {
        const r = await wjson(`https://hu.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(t)}&prop=text&redirects=1&format=json&formatversion=2&origin=*`);
        const eps = r && r.parse && r.parse.text ? wikiEpisodes(r.parse.text) : [];
        if (eps.length >= 2) return { src: 'Wikipédia', page: r.parse.title, eps };
      }
      return null;
    }
    async function tmdbList(tmdb) {
      if (!tmdb || !Extras.hasKey()) return null;
      const d = await Extras.tmdb(`/tv/${tmdb}?language=hu-HU`).catch(() => null);
      const seasons = ((d && d.seasons) || []).filter(x => x.season_number > 0).slice(0, 15);
      const eps = [];
      for (const se of seasons) {
        const r = await Extras.tmdb(`/tv/${tmdb}/season/${se.season_number}?language=hu-HU`).catch(() => null);
        ((r && r.episodes) || []).forEach(x => { if (x.name) eps.push({ s: se.season_number, e: x.episode_number, t: x.name, o: '' }); });
      }
      return eps.length ? { src: 'TMDB', eps } : null;
    }
    async function showRef(show) {
      const key = fold(show); if (!key) return null;
      const cache = gv('nf-mkref', {}) || {}, hit = cache[key];
      if (hit && Date.now() - hit.at < 7 * 864e5) return hit;
      const cands = await Ext.lookup(show).catch(() => []);
      const it = cands.find(c => c.tv && fold(c.title) === key) || cands.find(c => c.tv && (fold(c.title).includes(key) || fold(c.orig).includes(key))) || null;
      const list = (await wikiList(show).catch(() => null)) || (await tmdbList(it && it.tmdb).catch(() => null));
      const ref = { at: Date.now(), imdb: (it && it.imdb) || '', tmdb: (it && it.tmdb) || 0, src: list ? list.src : '', page: (list && list.page) || '', eps: list ? list.eps.map(x => [x.s, x.e, x.t, x.o]) : [] };
      cache[key] = ref; const ks = Object.keys(cache); if (ks.length > 150) ks.sort((a, b) => cache[a].at - cache[b].at).slice(0, ks.length - 150).forEach(k => delete cache[k]);
      sv('nf-mkref', cache);
      return ref;
    }
    // a Médiaklikk-részek párosítása a referencialistával; az évad a címből (ha van) a döntetlent dönti el
    function applyRef(eps, ref) {
      if (!ref || !ref.eps.length) return 0;
      const R = ref.eps.map(([s, e, t, o]) => ({ s, e, A: toks(t, eps[0].show), B: o ? toks(o, eps[0].show) : [] }));
      const taken = new Set(); let n = 0;
      eps.map(ep => { const T = toks(ep.name, ep.show);
        let best = null, sc = 0;
        R.forEach((r, i) => { const v = Math.max(sim(T, r.A), sim(T, r.B)) + (ep.season && r.s === ep.season ? 0.01 : 0); if (v > sc) { sc = v; best = i; } });
        return { ep, best, sc };
      }).sort((a, b) => b.sc - a.sc).forEach(({ ep, best, sc }) => {
        if (best == null || sc < 0.6 || taken.has(best)) return;
        taken.add(best); ep.season = R[best].s; ep.pos = R[best].e; ep.ref = true; n++;
      });
      return n;
    }

    let started = false;
    async function start() {
      const p = parse(location.hash); if (!p) return;
      if (started) { location.reload(); return; } started = true;
      if (!document.getElementById('nf-mk-css')) { const st = document.createElement('style'); st.id = 'nf-mk-css'; st.textContent = PL_CSS; (document.head || document.documentElement).append(st); }
      const idOf = { imdb: '' };
      const ctxFor = (path, title, ep, next) => ({ href: 'mk:' + path, slug: 'mk:' + (ep && ep.show ? 'show:' + ep.show : path), title: (ep && ep.show) || title || 'Médiaklikk', orig: '',
        s: ep ? ep.season || 1 : 0, e: ep ? ep.pos || 1 : 0, isFilm: !ep, next: next ? hrefFor(next.path, next.full) : '', nextEp: next && next.pos ? { s: next.season || 1, e: next.pos } : null, imdb: idOf.imdb, img: '',
        src: 'https://mediaklikk.hu' + path + '#nf-embed', path });
      let ctx = ctxFor(p.path, p.title, null, null);
      const pl = document.createElement('div'); pl.id = 'nf-mk-pl'; pl.setAttribute('role', 'dialog'); pl.setAttribute('aria-label', p.title || 'Médiaklikk');
      pl.innerHTML = `<div class="nf-mk-in"><div class="nf-mk-box"><iframe allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>
        <div class="nf-mk-bar"><button type="button" class="nf-mk-btn nf-mk-back" aria-label="Vissza" title="Vissza (Esc)">${ICO.back}</button><h1></h1><span class="nf-mk-tools"></span></div>
        <div class="nf-mk-meta"></div><p class="nf-mk-ov"></p><section class="nf-mk-eps" hidden aria-label="Részek"><h2>Részek</h2><div class="nf-mk-list"></div></section></div>`;
      const ifr = pl.querySelector('iframe'), box = pl.querySelector('.nf-mk-box'), h1 = pl.querySelector('h1'), tools = pl.querySelector('.nf-mk-tools');
      const meta = pl.querySelector('.nf-mk-meta'), ov = pl.querySelector('.nf-mk-ov'), epsSec = pl.querySelector('.nf-mk-eps');
      const head = (title, sub) => { h1.replaceChildren(title); if (sub) { const s = document.createElement('small'); s.textContent = sub; h1.append(s); } };
      head(p.title || 'Médiaklikk', 'Médiaklikk');
      document.title = (p.title || 'Médiaklikk') + ' · Médiaklikk';
      const close = () => { flush(); location.replace(location.pathname + location.search); };
      pl.querySelector('.nf-mk-back').onclick = close;
      addEventListener('keydown', ev => { if (ev.key === 'Escape' && !document.querySelector('.nfm-pop') && !document.fullscreenElement) close(); });
      document.body.append(pl); document.documentElement.classList.add('nf-mk-open');
      ifr.title = p.title || 'Médiaklikk'; ifr.src = ctx.src;

      // pozíció: mentés, folytatás (az első pozíció-üzenetkor odateker), következő rész ajánlója
      let last = { t: 0, dur: 0 }, lastSave = 0, resumed = false, PB = null;
      const saved = progOf(p.path); const t0 = saved && saved.t > 30 && saved.t < saved.dur - 60 ? saved.t : 0;
      const save = (c, t, dur) => { const o = progAll(); o[c.path || p.path] = { t: Math.round(t), dur: Math.round(dur), u: Date.now(), title: c.title, s: c.s, e: c.e };
        const ks = Object.keys(o); if (ks.length > 800) ks.sort((a, b) => o[a].u - o[b].u).slice(0, ks.length - 800).forEach(x => delete o[x]); sv('nf-mkprog', o); };
      const flush = () => { if (last.dur && last.t > 0) save(ctx, last.t, last.dur); };
      addEventListener('pagehide', flush);
      const seek = (t, exact) => Media.walkPost(ifr.contentWindow, { nfCmd: 1, cmd: 'seek', t, exact: !!exact });
      const toast = html => { const old = document.getElementById('nfx-toast'); if (old) old.remove(); const t = document.createElement('div'); t.id = 'nfx-toast';
        t.style.cssText = 'position:fixed;left:50%;bottom:30px;transform:translateX(-50%);z-index:2147483600;max-width:min(560px,calc(100% - 24px));padding:14px 18px;border-radius:8px;background:rgba(24,24,24,.97);color:#e5e5e5;font:400 14px/1.45 Inter,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.6)';
        t.innerHTML = html; document.body.append(t); setTimeout(() => t.remove(), 7000); };
      addEventListener('message', ev => {
        const m = ev.data; if (!m || m.nfAgent !== 1 || !Media.inTree(ifr.contentWindow, ev.source) || m.kind !== 'pos' || !(m.dur > 60)) return;
        last = { t: +m.t || 0, dur: +m.dur || 0 };
        if (!resumed) { resumed = true; if (t0 > 5 && last.t < t0 - 10) { seek(t0, true); toast(`<b>Folytatás</b><br>Onnan, ahol abbahagytad: ${Math.floor(t0 / 60)}:${String(Math.floor(t0 % 60)).padStart(2, '0')}`); } }
        if (PB) PB.onPos(last.t, last.dur, !!m.playing);
        if (m.playing && last.t > 0 && Date.now() - lastSave > 4000) { lastSave = Date.now(); save(ctx, last.t, last.dur); }
      });

      // adatok, és ha sorozat: részek
      const info = await loadInfo(p.path);
      const eps = info ? await loadEpisodes(info.postId) : [];
      // pontos évad / részszám és IMDb-azonosító: Wikipédia, TMDB, Wikidata
      let ref = null;
      if (eps.length) {
        ref = await showRef(eps[0].show || (info && info.title) || p.title).catch(() => null);
        if (applyRef(eps, ref)) {
          eps.forEach(e => { if (!e.ref) e.pos = 0; });
          eps.sort((a, b) => (a.season || 99) - (b.season || 99) || (a.pos || 999) - (b.pos || 999) || a.date.localeCompare(b.date));
        }
        idOf.imdb = (ref && ref.imdb) || '';
      } else if (info && info.title) {
        const c = await Ext.lookup(info.title).catch(() => []);
        const f = c.find(x => !x.tv && fold(x.title) === fold(info.title) && (!info.year || !x.year || Math.abs(+x.year - +info.year) <= 1));
        idOf.imdb = (f && f.imdb) || '';
      }
      const idx = eps.findIndex(e => e.path === p.path);
      const ep = idx >= 0 ? eps[idx] : null, next = idx >= 0 ? eps[idx + 1] || null : null;
      ctx = ctxFor(p.path, (info && info.title) || p.title, ep, next);
      if (ep) {
        head(ep.show || ep.full, [[ep.season ? `${ep.season}. évad` : '', ep.pos ? `${ep.pos}. rész` : ''].filter(Boolean).join(' '), ep.name].filter(Boolean).join(' · '));
        document.title = `${ep.show || ep.full} · ${ep.name} · Médiaklikk`;
      } else if (info && info.title) { head(info.title, 'Médiaklikk'); document.title = info.title + ' · Médiaklikk'; }
      if (info) {
        [info.year, info.length].filter(Boolean).forEach(t => { const s = document.createElement('span'); s.textContent = t; meta.append(s); });
        if (info.age) { const s = document.createElement('span'); s.className = 'nf-mk-age'; s.textContent = info.age + '+'; meta.append(s); }
        if (info.until) { const s = document.createElement('span'); s.textContent = info.until; meta.append(s); }
        ov.textContent = info.lead;
        pl.setAttribute('aria-label', ep ? `${ep.show} · ${ep.name}` : info.title);
      }
      if (eps.length > 1 || (eps.length && !ep)) {
        const list = epsSec.querySelector('.nf-mk-list'), seasons = [...new Set(eps.map(e => e.season))];
        const paint = s => {
          list.replaceChildren(...eps.filter(e => seasons.length < 2 || e.season === s).map((e, i) => {
            const a = document.createElement('a'); a.className = 'nf-mk-ep' + (e.path === p.path ? ' nf-mk-cur' : ''); a.href = hrefFor(e.path, e.full);
            if (e.path === p.path) a.setAttribute('aria-current', 'true');
            const n = document.createElement('b'); n.textContent = e.pos || '–';
            const th = document.createElement('div'); th.className = 'nf-mk-th';
            if (e.img) { const im = document.createElement('img'); im.src = e.img; im.alt = ''; im.loading = 'lazy'; th.append(im); }
            const pr = progOf(e.path); if (pr) { const bar = document.createElement('i'); bar.className = 'nf-mk-prog'; bar.style.width = Math.min(100, Math.round(pr.t / pr.dur * 100)) + '%'; th.append(bar); }
            const tx = document.createElement('div'), st = document.createElement('strong'), sm = document.createElement('small'), d = document.createElement('p');
            st.append(e.name); sm.textContent = e.min ? e.min + ' perc' : ''; st.append(sm); d.textContent = e.desc; tx.append(st, d);
            a.append(n, th, tx); a.onclick = () => flush();
            return a;
          }));
        };
        if (seasons.length > 1) {
          const sel = document.createElement('select'); sel.className = 'nf-mk-sel'; sel.setAttribute('aria-label', 'Évad');
          seasons.forEach(s => sel.append(new Option(s ? `${s}. évad` : 'Egyéb részek', s, false, s === (ep ? ep.season : seasons[0]))));
          sel.onchange = () => paint(+sel.value); epsSec.querySelector('h2').append(sel);
        }
        if (ref && ref.src && eps.some(e => e.ref)) { const sm = document.createElement('small'); sm.className = 'nf-mk-src'; sm.textContent = 'Évad és részszám: ' + ref.src + (ref.page ? ' (' + ref.page + ')' : ''); epsSec.querySelector('h2').append(sm); }
        paint(ep ? ep.season : seasons[0]); epsSec.hidden = false;
      }
      if (next) { const nb = document.createElement('a'); nb.className = 'nf-mk-btn nf-mk-pri'; nb.href = ctx.next; nb.innerHTML = ICO.next + '<span>Következő rész</span>'; nb.onclick = () => flush(); tools.append(nb); }
      PB = Playback.attach({ host: box, imdbP: ctx.imdb, s: ctx.s, e: ctx.e, title: ctx.title, next: ctx.next, nextEp: ctx.nextEp, isFilm: ctx.isFilm, href: ctx.href, seek, flush, toast });
      // felirat, kép a képben – ugyanaz a vezérlő, mint a többi lejátszónál
      Media.controller({ ctx, noOrig: true, frame: () => ifr, host: () => box,
        resolve: async url => { const q = parse(url); if (!q) return null; const e = eps.find(x => x.path === q.path); const i = e ? eps.indexOf(e) : -1;
          return ctxFor(q.path, q.title, e || null, i >= 0 ? eps[i + 1] || null : null); },
        save, prog: h => progOf(String(h).replace(/^mk:/, '')), seek, toast,
        btn: (icon, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'nf-mk-btn'; b.title = label + (label === 'Kép a képben' ? ' (I)' : ''); b.setAttribute('aria-label', label); b.innerHTML = icon; b.onclick = fn; return b; },
        mount: list => tools.append(...list) });
    }
    if (parse(location.hash)) { const go = () => start(); if (document.body) go(); else document.addEventListener('DOMContentLoaded', go, { once: true }); }
    addEventListener('hashchange', () => { if (parse(location.hash)) start(); else if (started) location.reload(); });
    const play = item => { location.href = hrefFor(pathOf(item.href), item.title); };

    function card(item) {
      const a = document.createElement('a'); a.className = 'nf-mk-card'; a.href = item.href;
      a.setAttribute('aria-label', item.title + ' – lejátszás');
      a.addEventListener('click', ev => {
        if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
        ev.preventDefault(); ev.stopPropagation(); play(item);
      });
      const th = document.createElement('div'); th.className = 'nf-mk-cth';
      if (item.img) { const img = document.createElement('img'); img.src = item.img; img.alt = ''; img.loading = 'lazy'; th.append(img); }
      const pr = progOf(pathOf(item.href));
      if (pr) { const bar = document.createElement('i'); bar.className = 'nf-mk-cprog'; bar.style.width = Math.min(100, Math.round(pr.t / pr.dur * 100)) + '%'; th.append(bar); }
      const title = document.createElement('span'); title.textContent = item.title;
      if (item.sub) { const sm = document.createElement('small'); sm.textContent = item.sub; title.append(sm); }
      a.append(th, title);
      return a;
    }
    function homeRow(row) {
      const sec = row({ title: 'Retró magyar filmek a Médiaklikken', more: catalogUrl, items: [], render: card });
      const io = new IntersectionObserver(async entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        io.disconnect();
        const films = await loadPage(1).catch(() => []);
        const retro = films.filter(f => f.retro);
        if (retro.length) sec.fill(retro); else sec.remove();
      }, { rootMargin: '500px' });
      io.observe(sec);
      return sec;
    }
    /* ---- keresés: a teljes Médiaklikk (videók és műsorok). A sorozat részei műsoronként egy kártyát adnak, ami a legfrissebb részt nyitja meg
       (a lejátszónézetben ott a részlista). Amit itt talál, azt a „Máshol” rész már nem ajánlja a 111movies-on. */
    const SEARCH = 'https://mediaklikk.hu/wp-content/plugins/hms-mediaklikk/interfaces/get_results.php';
    const strip = h => { const d = document.createElement('div'); d.innerHTML = String(h || ''); return d.textContent.replace(/\s+/g, ' ').trim(); };
    const searchMem = new Map();
    function mkSearch(q) {
      const k = fold(q); if (searchMem.has(k)) return searchMem.get(k);
      const today = new Date().toISOString().slice(0, 10);
      const ask = (type, size) => new Promise(resolve => GM_xmlhttpRequest({ method: 'POST', url: SEARCH, anonymous: true, timeout: 10000,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' },
        data: new URLSearchParams({ action: 'search', s_type: type, keyword: q, fromDate: '2013-01-01', toDate: today, pageSize: String(size), getAudioPrograms: 'false' }).toString(),
        onerror: () => resolve([]), ontimeout: () => resolve([]),
        onload: r => { let j = null; try { j = JSON.parse(r.responseText); } catch (e) {} resolve((j && j[0] && j[0].data && j[0].data.items) || []); } }));
      const pr = Promise.all([ask('video', 40), ask('musor', 10)]).then(([vids, shows]) => {
        const showT = new Map(shows.map(h => [+h.source.ID, { title: strip(h.source.post_title), img: h.source.featured_image_url_medium || '' }]));
        const groups = new Map(), films = [];
        vids.forEach(h => {
          const src = h.source || {}, path = pathOf(String(src.URL || src.permalink || '').replace(/^\/\//, 'https://'));
          if (!PATH_RE.test(path)) return;
          const img = String(src.featured_image_url_medium || src.featured_image_url_large || '').replace(/^http:\/\//, 'https://').replace(/^\/\//, 'https://');
          const it = { title: strip(src.post_title), href: 'https://mediaklikk.hu' + path, img: /^https:\/\/cdn\.cms\.mtv\.hu\//i.test(img) ? img : '' };
          const map = ((src.meta || {})['reverse-show-map'] || [])[0], sid = +((String(map && map.value || '').match(/"ShowId";i:(\d+)/) || [])[1] || 0);
          if (sid && (showT.has(sid) || vids.filter(x => String(((x.source.meta || {})['reverse-show-map'] || [{}])[0].value || '').includes(`"ShowId";i:${sid};`)).length > 1)) {
            if (!groups.has(sid)) groups.set(sid, []); groups.get(sid).push(it);
          } else films.push(it);
        });
        // műsorazonosító nélküli részek: a cím eleje dönt („X I. Sorozat …”, vagy egy már ismert sorozatnévvel kezdődik)
        const SER = /^(.+?)[\s,.:–-]*(?:(?:[IVX]{1,4}|\d{1,2})\.\s*(?:sorozat|évad)\b|(?:[IVX]{1,4}|\d{1,2})\/\d{1,3}\b|\d{1,3}\.\s*(?:rész|epizód)\b)/i;
        const list = [...groups].map(([sid, eps]) => { const sh = showT.get(sid);
          return { title: (sh && sh.title) || ((eps[0].title.match(SER) || [])[1] || eps[0].title).trim(), eps, img: sh && sh.img }; });
        const rest = [];
        films.forEach(f => {
          const ft = fold(f.title), hit = list.find(x => ft.startsWith(fold(x.title) + ' '));
          if (hit) { hit.eps.push(f); return; }
          const m = f.title.match(SER); if (!m) { rest.push(f); return; }
          const key = fold(m[1]), g = list.find(x => fold(x.title) === key);
          if (g) g.eps.push(f); else list.push({ title: m[1].trim(), eps: [f], img: '' });
        });
        const series = list.map(x => ({ title: x.title, href: x.eps[0].href, img: x.eps[0].img || x.img || '', sub: `Sorozat · ${x.eps.length}${vids.length >= 40 ? '+' : ''} rész`, series: true }));
        return { series, films: rest };
      });
      searchMem.set(k, pr); pr.then(r => { if (!r.series.length && !r.films.length) setTimeout(() => searchMem.delete(k), 60000); });
      return pr;
    }
    // a „Máshol” résznek: a Médiaklikken megtalált címek (sorozatnév vagy filmcím), egyszerűsített alakban
    const titles = q => mkSearch(q).then(r => new Set([...r.series, ...r.films].map(x => fold(x.title)).filter(Boolean))).catch(() => new Set());
    function search(q, onFound) {
      const sec = document.createElement('section'); sec.className = 'nf-mk-search'; sec.hidden = true;
      if (fold(q).replace(/ /g, '').length < 3) return sec;
      setTimeout(async () => {
        if (!sec.isConnected) return;
        const r = await mkSearch(q).catch(() => ({ series: [], films: [] }));
        if (!sec.isConnected) return;
        const grid = document.createElement('div'); grid.className = 'nf-mk-grid';
        [...r.series, ...r.films].slice(0, 24).forEach(it => grid.append(card(it)));
        const link = document.createElement('a'); link.href = 'https://mediaklikk.hu/talalati-lista/?search_mk=' + encodeURIComponent(q); link.target = '_blank'; link.rel = 'noopener';
        link.textContent = 'Keresés a Médiaklikk oldalán';
        if (grid.childElementCount) { const h = document.createElement('h3'); h.textContent = 'A Médiaklikken'; sec.append(h, grid); if (onFound) onFound(grid.childElementCount); }
        sec.append(link); sec.hidden = false;
      }, 450);
      return sec;
    }
    return { homeRow, search, titles, wikiList };
  })();


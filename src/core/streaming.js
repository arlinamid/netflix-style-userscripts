  /* ================= Netflix és Disney+ a keresőben (a saját előfizetéseddel) =================
     A keresőben az itteni találatok alatt megjelenik, mi van meg a Netflixen és a Disney+-on. A kártya a Netflix vagy
     a Disney+ saját oldalán nyílik meg, ezen a lapon: ott fut a lejátszás (DRM-védett, más oldalba nem ágyazható).
     - Netflix: a Tampermonkey a böngésző Netflix-sütijeivel hívja a Netflix webes keresőjét (ugyanazt, amit a netflix.com
       keresője). Ha be vagy lépve a Netflixre ebben a böngészőben, ez magától működik.
     - Disney+: a belépési token a disneyplus.com-ról jön (lásd a hidat a stream-bridge.js-ben). Ha lejárt, elég a
       disneyplus.com-ot megnyitni egy percre.
     Mindkettő kikapcsolható a Beállításokban. */
  const Streaming = (() => {
    // a Netflix keresőjének beépített azonosítója (2026. december); a híd frissíti, ha a Netflix lecseréli
    const NF_QID = '2904779b-8938-46ca-90c9-94a45527e40e', NF_QVER = 102;
    const NF_URL = 'https://www.netflix.com', DP_URL = 'https://www.disneyplus.com';
    const DP_API = 'https://disney.api.edge.bamgrid.com/explore/v1.21/search?query=';
    const DP_IMG = id => `https://disney.images.edge.bamgrid.com/ripcut-delivery/v2/variant/disney/${id}/scale?width=400&aspectRatio=1.78&format=webp`;
    const get = (k, d) => (gmGet ? gmGet(k, d) : d);
    const set = (k, v) => { if (gmSet) gmSet(k, v); };
    const enabled = svc => get(svc === 'nf' ? 'nf-st-netflix' : 'nf-st-disney', true) !== false;
    const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const req = o => new Promise(resolve => {
      if (typeof GM_xmlhttpRequest !== 'function') return resolve(null);
      GM_xmlhttpRequest({ timeout: 10000, ...o, onload: r => resolve(r), onerror: () => resolve(null), ontimeout: () => resolve(null) });
    });
    const json = r => { try { return JSON.parse(r.responseText); } catch (e) { return null; } };

    /* ---- Netflix ---- */
    // a változók a netflix.com keresőjének kéréséből; a képek mind ugyanazt a 16:9-es dobozképet kérik
    const IMG = ['SportClipStill', 'SportClipStillHighRes', 'PodcastEpisodicStill', 'PodcastEpisodicStillHighRes', 'PodcastEpisodicLogo', 'RankedBoxart',
      'ContinueWatchingBoxart', 'ContinueWatchingBoxartHighRes', 'CharacterCircle', 'Channel', 'ChannelLogo', 'EntryPointBackground', 'EntryPointLogo',
      'EntryPointSectionBackground', 'StandardBoxart', 'CloudGameBoxart', 'MobileGameBoxart', 'StandardBoxartHighRes', 'CloudGameBoxartHighRes', 'MobileGameBoxartHighRes'];
    const BOX = { artworkType: 'SDP', dimension: { width: 342, height: 192 }, features: { enableLockBadgeChecks: true, fallbackStrategy: 'STILL' } };
    const uuid = () => (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); });
    function nfVars(term, size = 24) {
      const v = {};
      IMG.forEach(k => { v['imageParamsFor' + k] = BOX; });
      return Object.assign(v, { enableTheming: false, includeSearchDestinationCards: false, fetchHighResCards: false, channelsCardV2Enabled: false,
        loceEnabled: true, includeEntryPointSectionBackground: false, eddEnabled: false, searchTerm: term, pageSize: size,
        options: { session: { id: uuid() }, pageCapabilities: { base: { canHandlePlayingCloudGames: false, capabilitiesBySection: { pinotGallery: { base: {
          capabilitiesBySectionTreatment: { pinotStandard: { base: { capabilitiesByEntityTreatment: { pinotStandardBoxshot: { base: { canHandleEntityKinds: ['MOVIE', 'SHOW'] } } }, maxTotalEntities: 300 } } } } } } } } } });
    }
    // a válaszból: [{ svc, id, title, tv, year, img, href, prog }]
    function parseNf(j) {
      const edges = (((j && j.data && j.data.page && j.data.page.sections) || {}).edges || []).map(e => e && e.node).filter(Boolean);
      const gal = edges.find(n => n.__typename === 'PinotGallerySection') || edges.find(n => n.entities && /Gallery/.test(n.__typename || ''));
      const out = [];
      (((gal && gal.entities) || {}).edges || []).forEach(e => {
        const n = e && e.node, u = n && n.unifiedEntity;
        if (!u || !/^(Movie|Show)$/.test(u.__typename) || !(+u.videoId > 0)) return;
        const tv = u.__typename === 'Show', ep = tv ? u.currentEpisode : u, art = n.contextualArtwork && n.contextualArtwork.artwork;
        const pos = +((ep && ep.bookmark) || {}).position || 0, len = +(ep && ep.runtimeSec) || 0;
        const img = art && /^https:\/\/[^/]+\.nflxso\.net\//.test(art.url || '') ? art.url : '';
        out.push({ svc: 'nf', id: String(u.videoId), title: String(n.displayString || ''), tv, year: +u.releaseYear || 0, img,
          sub: tv ? String(u.numSeasonsLabel || '') : (len ? Math.round(len / 60) + ' perc' : ''),
          href: `${NF_URL}/watch/${u.videoId}`, info: `${NF_URL}/title/${u.videoId}`, prog: pos > 60 && len ? Math.min(1, pos / len) : 0 });
      });
      return out;
    }
    // { status: 'ok' | 'login' | 'stale' | 'error', items }
    async function nfSearch(term) {
      const st = get(STREAM_NF, {}) || {};
      const body = { operationName: 'SearchPageQueryResults', variables: nfVars(term), extensions: { persistedQuery: { id: st.qid || NF_QID, version: st.qver || NF_QVER } } };
      const r = await req({ method: 'POST', url: NF_URL + '/graphql', anonymous: false, data: JSON.stringify(body),
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', Referer: NF_URL + '/search' } });
      if (!r) return { status: 'error', items: [] };
      if (r.status === 401 || r.status === 403 || /\/login/.test(r.finalUrl || '')) return { status: 'login', items: [] };
      const j = json(r);
      if (!j) return { status: r.status >= 300 && r.status < 400 ? 'login' : 'error', items: [] };
      const errs = (j.errors || []).map(e => [e.message, e.extensions && (e.extensions.code || e.extensions.errorDetail)].join(' ')).join(' ');
      if (/PERSISTED_QUERY_NOT_FOUND|PersistedQueryNotFound/i.test(errs)) {
        // a híd által tárolt azonosító elavult: a beépítettel még egyszer
        if (st.qid && st.qid !== NF_QID) { set(STREAM_NF, { ...st, qid: '' }); return nfSearch(term); }
        return { status: 'stale', items: [] };
      }
      if (!j.data || !j.data.page) return { status: /auth|login|unauthenticated|UNAUTHORIZED/i.test(errs) ? 'login' : 'error', items: [] };
      return { status: 'ok', items: parseNf(j) };
    }

    /* ---- Disney+ ---- */
    const dpToken = () => { const s = get(STREAM_DP, {}) || {}; return s.tok && s.exp > Date.now() + 60000 ? s.tok : ''; };
    function parseDp(j) {
      const cont = ((j && j.data && j.data.page && j.data.page.containers) || []).find(c => c && Array.isArray(c.items)) || {};
      const out = [];
      (cont.items || []).forEach(it => {
        const v = it && it.visuals, a = it && (it.actions || []).find(x => /^entity-[0-9a-f-]{36}$/.test((x && x.pageId) || ''));
        if (!v || !a || v.isUnavailable) return;
        const m = v.metastringParts || {}, t = (((v.artwork || {}).standard || {}).tile || {});
        const imgId = ((t['1.78'] || t['1.33'] || {}).imageId) || '';
        const year = +((m.releaseYearRange || {}).startYear) || 0, genres = ((m.genres || {}).values || []).slice(0, 2).join(', ');
        // a Disney+ keresője nem mondja meg egyértelműen, film-e vagy sorozat: a kártyán ilyenkor a műfaj áll
        const tv = m.seasonsAvailable || m.episodesAvailable ? true : null;
        out.push({ svc: 'dp', id: a.pageId.slice(7), title: String(v.title || ''), tv, year, img: /^[0-9a-f-]{20,}$/i.test(imgId) ? DP_IMG(imgId) : '',
          sub: genres, href: `${DP_URL}/browse/${a.pageId}`, info: `${DP_URL}/browse/${a.pageId}`, prog: 0 });
      });
      return out;
    }
    async function dpSearch(term) {
      // még soha nem volt nyitva a disneyplus.com: nincs mit jelezni (lehet, hogy nincs is Disney+-előfizetés)
      const tok = dpToken(); if (!tok) return { status: (get(STREAM_DP, {}) || {}).seen ? 'login' : 'none', items: [] };
      const r = await req({ method: 'GET', url: DP_API + encodeURIComponent(term), anonymous: true, headers: { Authorization: 'Bearer ' + tok, Accept: 'application/json' } });
      if (!r) return { status: 'error', items: [] };
      if (r.status === 401 || r.status === 403) { set(STREAM_DP, { ...(get(STREAM_DP, {}) || {}), exp: 0 }); return { status: 'login', items: [] }; }
      const j = json(r); if (!j || !j.data) return { status: 'error', items: [] };
      return { status: 'ok', items: parseDp(j) };
    }

    /* ---- egyezés: a kereső (és a TMDB / Wikipédia szerinti eredeti cím) a találat címével ---- */
    // a Netflix mindig ad ~24 „hasonló” címet is; csak azt mutatjuk, aminek a címe tényleg egyezik
    function matches(items, names) {
      const keys = names.map(fold).filter(k => k.replace(/ /g, '').length >= 2);
      const hit = t => { const f = fold(t); return keys.some(k => f === k || f.startsWith(k + ' ') || (k.length >= 5 && f.includes(k)) || (f.length >= 5 && k.startsWith(f + ' '))); };
      return items.filter(it => hit(it.title));
    }
    const MEM = new Map();
    const memo = (svc, term, fn) => { const k = svc + '|' + fold(term); if (!MEM.has(k)) { const p = fn(term); MEM.set(k, p); p.then(r => { if (r.status !== 'ok') MEM.delete(k); }); } return MEM.get(k); };
    async function find(svc, q, alt) {
      const fn = svc === 'nf' ? nfSearch : dpSearch;
      const terms = [q, ...alt.filter(t => fold(t) !== fold(q))].slice(0, 3);
      const res = await Promise.all(terms.map(t => memo(svc, t, fn)));
      const first = res[0];
      if (first.status !== 'ok') return { status: first.status, items: [] };
      const seen = new Set(), items = [];
      res.forEach(r => matches(r.items, [q, ...alt]).forEach(it => { if (!seen.has(it.id)) { seen.add(it.id); items.push(it); } }));
      return { status: 'ok', items: items.slice(0, 18) };
    }

    /* ---- megjelenítés ---- */
    const CSS = `
.nfs-sec,.nfs-sec *{box-sizing:border-box;float:none!important}
.nfs-sec{margin:30px 0 10px;text-align:left}
.nfs-h{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;font:800 19px Inter,sans-serif!important;color:#fff!important;margin:0 0 12px!important;padding:0!important;background:none!important;border:0!important}
.nfs-h small{font:500 13px Inter;color:#9a9a9a}
.nfs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:18px 10px;margin-bottom:14px}
.nfs-c{display:block;color:#e5e5e5!important;text-decoration:none!important;border-radius:6px;transition:transform .2s}
.nfs-c:hover,.nfs-c:focus-visible{transform:scale(1.04)}
.nfs-p{position:relative;aspect-ratio:16/9;border-radius:6px;overflow:hidden;background:linear-gradient(145deg,#2c2c2c,#181818);display:flex;align-items:center;justify-content:center;font:800 15px/1.3 Inter;color:#888;text-align:center;padding:10px}
.nfs-p img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.nfs-b{position:absolute;left:6px;top:6px;z-index:2;padding:3px 7px;border-radius:3px;font:800 10px Inter;letter-spacing:.04em;text-transform:uppercase;color:#fff;background:#e50914}
.nfs-b.nfs-dp{background:#0e4bd8}
.nfs-pr{position:absolute;left:0;bottom:0;height:4px;z-index:2;background:#e50914}
.nfs-t{font:700 13px/1.3 Inter;color:#fff;margin:8px 0 2px}
.nfs-m{font:500 12px/1.35 Inter;color:#9a9a9a}
.nfs-note{font:500 13px/1.45 Inter;color:#9a9a9a;margin:0 0 10px}
.nfs-note a,.nfs-more{color:#ddd!important;text-decoration:underline!important}
@media (max-width:640px){.nfs-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 6px}}
`;
    let cssDone = false;
    const css = () => { if (cssDone) return; cssDone = true; const st = document.createElement('style'); st.textContent = CSS; (document.head || document.documentElement).append(st); };
    const NAME = { nf: 'Netflix', dp: 'Disney+' };
    function card(it) {
      const a = document.createElement('a'); a.className = 'nfs-c'; a.href = it.href; a.target = '_self'; a.rel = 'noopener';
      a.addEventListener('click', e => {
        if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
        e.preventDefault();
        const dest = new URL(it.href);
        if (dest.origin !== (it.svc === 'nf' ? NF_URL : DP_URL)) return;
        const ticket = crypto.randomUUID();
        GM_setValue('nfs-return-v1', {ticket, href: location.href, until: Date.now() + 120000});
        dest.hash = 'nfs-return=' + ticket;
        location.assign(dest.href);
      });
      const meta = [it.year || '', it.tv == null ? '' : it.tv ? 'sorozat' : 'film', it.sub].filter(Boolean).join(' · ');
      a.title = `${it.title} – megnyitás a ${NAME[it.svc]} oldalán`;
      a.setAttribute('aria-label', `${it.title}${meta ? ', ' + meta : ''}, megnyitás a ${NAME[it.svc]} oldalán, ezen a lapon`);
      a.innerHTML = `<div class="nfs-p">${esc(it.title)}<span class="nfs-b${it.svc === 'dp' ? ' nfs-dp' : ''}">${NAME[it.svc]}</span>${it.prog ? `<span class="nfs-pr" style="width:${Math.round(it.prog * 100)}%"></span>` : ''}</div>
        <div class="nfs-t">${esc(it.title)}</div><div class="nfs-m">${esc(meta)}</div>`;
      if (it.img) { const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.src = it.img; im.onerror = () => im.remove(); a.firstChild.prepend(im); }
      return a;
    }
    const note = (svc, status, q) => {
      const p = document.createElement('p'); p.className = 'nfs-note';
      const site = svc === 'nf' ? `${NF_URL}/` : `${DP_URL}/`;
      const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`;
      p.innerHTML = status === 'login'
        ? (svc === 'nf' ? `Netflix: nem vagy bejelentkezve ebben a böngészőben. ${link(site, 'Lépj be a netflix.com-on')}, aztán keress újra. (Ha nincs Netflixed, a Beállításokban kikapcsolhatod.)`
          : `Disney+: a belépés lejárt vagy még nincs meg. ${link(site, 'Nyisd meg a disneyplus.com-ot')} bejelentkezve (elég egy percre), aztán keress újra.`)
        : status === 'stale' ? `Netflix: a Netflix frissítette a keresőjét. ${link(`${NF_URL}/search?q=${encodeURIComponent(q)}`, 'Keress rá egyszer a netflix.com-on')}, és a szkript megjegyzi az újat.`
        : `${NAME[svc]}: most nem sikerült a keresés. ${link(svc === 'nf' ? `${NF_URL}/search?q=${encodeURIComponent(q)}` : `${DP_URL}/search?q=${encodeURIComponent(q)}`, 'Keresés közvetlenül az oldalán')}.`;
      return p;
    };
    // a keresőpanelbe: q a keresett szöveg; onFound(n), ha volt egyező cím
    function search(q, onFound) {
      const sec = document.createElement('section'); sec.className = 'nfs-sec'; sec.hidden = true; sec.setAttribute('aria-label', 'Netflix és Disney+');
      const svcs = ['nf', 'dp'].filter(enabled);
      if (!svcs.length || fold(q).replace(/ /g, '').length < 2) return sec;
      css();
      setTimeout(async () => {
        if (!sec.isConnected) return;
        // magyar cím → eredeti cím (TMDB / Wikipédia), mert a Netflix a profil nyelvén adja a címeket
        const cands = await Promise.race([Ext.lookup(q).catch(() => []), new Promise(r => setTimeout(() => r([]), 4000))]);
        const alt = [];
        (cands || []).slice(0, 3).forEach(c => [c.orig, c.title].forEach(t => { if (t && !alt.some(x => fold(x) === fold(t))) alt.push(t); }));
        const results = await Promise.all(svcs.map(s => find(s, q, alt).catch(() => ({ status: 'error', items: [] }))));
        if (!sec.isConnected) return;
        let found = 0;
        svcs.forEach((s, i) => {
          const r = results[i];
          if ((r.status === 'ok' && !r.items.length) || r.status === 'none') return; // nincs egyezés vagy nincs beállítva: nem szól bele
          const h = document.createElement('h3'); h.className = 'nfs-h';
          h.innerHTML = `${s === 'nf' ? 'A Netflixen' : 'A Disney+-on'}${r.items.length ? `<small>${r.items.length} cím · a saját előfizetéseddel, ezen a lapon nyílik</small>` : ''}`;
          sec.append(h);
          if (r.status !== 'ok') { sec.append(note(s, r.status, q)); return; }
          const grid = document.createElement('div'); grid.className = 'nfs-grid';
          r.items.forEach(it => grid.append(card(it)));
          const more = document.createElement('a'); more.className = 'nfs-more'; more.target = '_blank'; more.rel = 'noopener';
          more.href = s === 'nf' ? `${NF_URL}/search?q=${encodeURIComponent(q)}` : `${DP_URL}/search?q=${encodeURIComponent(q)}`;
          more.textContent = `További találatok a ${NAME[s]} oldalán`;
          sec.append(grid, more); found += r.items.length;
        });
        if (!sec.childElementCount) return;
        sec.hidden = false;
        if (found && onFound) onFound(found);
      }, 500);
      return sec;
    }

    /* ---- Beállítások: ki/bekapcsolás és állapot ---- */
    function section(h, sw) {
      const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'most' : m < 60 ? `${m} perce` : m < 1440 ? `${Math.round(m / 60)} órája` : `${Math.round(m / 1440)} napja`; };
      const nfState = () => { const s = get(STREAM_NF, {}) || {};
        return s.seen ? `Utoljára a netflix.com-on: ${ago(s.seen)}${s.member === false ? ' (nem volt aktív előfizetés)' : ''}. A keresés a böngésző Netflix-belépésével megy.` : 'A keresés a böngésző Netflix-belépésével megy: ha be vagy lépve a netflix.com-on, nincs más teendő.'; };
      const dpState = () => { const s = get(STREAM_DP, {}) || {};
        if (s.tok && s.exp > Date.now() + 60000) return `Belépés érvényes eddig: ${new Date(s.exp).toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' })}. Ha lejár, nyisd meg a disneyplus.com-ot, és frissül.`;
        return s.seen ? 'A belépés lejárt: nyisd meg a <a href="https://www.disneyplus.com/" target="_blank" rel="noopener">disneyplus.com</a>-ot bejelentkezve, és magától frissül.' : 'Még nincs belépés: nyisd meg egyszer a <a href="https://www.disneyplus.com/" target="_blank" rel="noopener">disneyplus.com</a>-ot bejelentkezve.'; };
      const st = h('div', { class: 'nf-st', role: 'status' });
      const testB = h('button', { type: 'button', class: 'nf-sbtn', text: 'Kapcsolat ellenőrzése' });
      testB.addEventListener('click', async () => {
        testB.disabled = true; st.className = 'nf-st'; st.textContent = 'Ellenőrzés…';
        const TXT = { ok: 'működik', login: 'nincs belépés', none: 'még nem volt nyitva a disneyplus.com', stale: 'a Netflix keresője változott (keress egyszer a netflix.com-on)', error: 'hiba' };
        const [a, b] = await Promise.all([enabled('nf') ? nfSearch('a').catch(() => ({ status: 'error' })) : null, enabled('dp') ? dpSearch('a').catch(() => ({ status: 'error' })) : null]);
        const parts = [a && `Netflix: ${TXT[a.status]}`, b && `Disney+: ${TXT[b.status]}`].filter(Boolean);
        st.className = 'nf-st ' + ([a, b].every(x => !x || x.status === 'ok') ? 'ok' : 'err');
        st.textContent = parts.join(' · ') || 'Mindkettő ki van kapcsolva.';
        testB.disabled = false;
      });
      return h('section', {}, [h('h3', { text: 'Netflix és Disney+' }),
        h('div', { class: 'nf-set-d', style: 'margin:-4px 0 6px', text: 'A keresőben a saját előfizetésed címei is megjelennek. A lejátszás a Netflix vagy a Disney+ oldalán indul ezen a lapon. Ctrl+kattintás: új lap. Alt+P: kép a képben.' }),
        sw('Netflix-találatok', nfState(), enabled('nf'), v => set('nf-st-netflix', v)),
        sw('Disney+-találatok', dpState(), enabled('dp'), v => set('nf-st-disney', v)),
        h('div', { class: 'nf-set-row' }, [st, testB])]);
    }

    return { search, section, nfSearch, dpSearch, parseNf, parseDp, nfVars, matches };
  })();

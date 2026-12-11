  /* ================= Szereplők, egyéb adatok és ajánló (közös a két oldalon) =================
     TMDB-ből (ha van kulcs): szereplők fotóval és szereppel, rendező/alkotó, ország, nyelv, bemutató, hossz, csatorna, pontszám.
     Ajánló: ugyanazon kategóriák címei (több közös kategória = előrébb), a főszereplők további filmjei az oldalon,
     a főoldalon pedig „Neked ajánljuk” és „Mert megnézted: …” a nézési előzmények műfajai és szereplői alapján. */
  const Extras = (() => {
    const CSS = `
.nf-x,.nf-x *,.nf-x-sec,.nf-x-sec *{box-sizing:border-box;float:none!important}
.nf-x-h{clear:both;width:auto!important}
.nf-x-sec,.nf-cast,.nf-about{width:auto!important;clear:both}
.nf-x-sec{padding:6px 48px 26px}
.nf-x-h{font:800 22px Inter!important;color:#fff!important;margin:0 0 14px!important;background:none!important;border:0!important;padding:0!important;letter-spacing:-.01em}
.nf-cast{display:flex;gap:14px;overflow-x:auto;scrollbar-width:thin;scrollbar-color:#3a3a3a transparent;padding:4px 2px 10px;scroll-snap-type:x proximity}
.nf-cast::-webkit-scrollbar{height:6px}.nf-cast::-webkit-scrollbar-thumb{background:#3a3a3a;border-radius:3px}
.nf-cm-p{flex:0 0 104px;text-align:center;scroll-snap-align:start;color:#e5e5e5!important;text-decoration:none!important}
.nf-cm-p .nf-av{width:96px;height:96px;margin:0 auto 8px;border-radius:50%;overflow:hidden;background:linear-gradient(145deg,#3a3a3a,#1f1f1f);display:flex;align-items:center;justify-content:center;font:800 28px Inter;color:#bdbdbd;box-shadow:0 4px 14px rgba(0,0,0,.4);transition:transform .2s,box-shadow .2s}
.nf-cm-p .nf-av img{width:100%;height:100%;object-fit:cover;display:block}
button.nf-cm-p{border:0;background:none;padding:0;font:inherit;cursor:pointer}
a.nf-cm-p:hover .nf-av,button.nf-cm-p:hover .nf-av,button.nf-cm-p:focus-visible .nf-av{transform:scale(1.06);box-shadow:0 0 0 3px #fff,0 6px 18px rgba(0,0,0,.6)}
.nf-cm-p b{display:block;font:700 13px/1.25 Inter;color:#fff}
.nf-cm-p small{display:block;font:500 12px/1.3 Inter;color:#9a9a9a;margin-top:2px}
.nf-about{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 32px;font:400 14px/1.5 Inter;color:#ddd}
.nf-about p{margin:0 0 10px;word-break:break-word}
.nf-about .nf-lbl{color:#777}
.nf-about a{color:#ddd!important;font-weight:600}.nf-about a:hover{text-decoration:underline!important}
.nf-about .nf-tagline{grid-column:1/-1;font:italic 500 15px Inter;color:#bbb;margin-bottom:12px}
.nf-x-src{font:500 12px Inter;color:#6f6f6f;margin-top:4px}
.nf-x-rows .nf-row{margin:0 0 18px}
.nf-x-rows .nf-row .nf-row-head{padding-left:48px}
@media (max-width:760px){.nf-x-sec{padding:6px 20px 22px}.nf-x-rows .nf-row .nf-row-head{padding-left:20px}}
`;
    let cssDone = false;
    const css = () => { if (cssDone) return; cssDone = true; const st = document.createElement('style'); st.textContent = CSS; (document.head || document.documentElement).append(st); };
    const h = (tag, props = {}, kids = []) => {
      const e = document.createElement(tag);
      Object.entries(props).forEach(([k, v]) => { if (v == null || v === false) return; if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); });
      [].concat(kids).forEach(c => c != null && e.append(c)); return e;
    };
    const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const nkey = u => String(u || '').replace(/^https?:/, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
    const dn = (type, code) => { try { return new Intl.DisplayNames(['hu'], { type }).of(code); } catch (e) { return code; } };

    /* ---- TMDB: részletes adatok ---- */
    const key = () => String((gmGet ? gmGet('tmdbKey', '') : '') || '').trim();
    const tmdbReq = path => new Promise((res, rej) => {
      const k = key(); if (!k || typeof GM_xmlhttpRequest !== 'function') return rej(new Error('nincs kulcs'));
      const v4 = k.length > 40;
      GM_xmlhttpRequest({ method: 'GET', timeout: 12000, responseType: 'json',
        url: 'https://api.themoviedb.org/3' + path + (v4 ? '' : (path.includes('?') ? '&' : '?') + 'api_key=' + encodeURIComponent(k)),
        headers: v4 ? { Authorization: 'Bearer ' + k, accept: 'application/json' } : { accept: 'application/json' },
        onload: r => { if (r.status >= 200 && r.status < 300) { try { res(typeof r.response === 'object' && r.response ? r.response : JSON.parse(r.responseText)); } catch (e) { rej(e); } } else rej(new Error('HTTP ' + r.status)); },
        onerror: () => rej(new Error('hálózati hiba')), ontimeout: () => rej(new Error('időtúllépés')) });
    });
    const pending = new Map();
    function tmdbMeta(imdbId, direct) {
      const cacheKey = direct ? direct.type + ':' + direct.id : imdbId;
      if (!cacheKey || !key()) return Promise.resolve(null);
      const cache = (gmGet && gmGet('nf-meta', {})) || {}; const hit = cache[cacheKey];
      if (hit && (!hit.m || hit.m.genres) && Date.now() - hit.t < (hit.m ? 14 : 3) * 864e5) return Promise.resolve(hit.m); // (a régebbi tárolt adatokban nincs műfaj és szereplő-azonosító)
      if (pending.has(cacheKey)) return pending.get(cacheKey);
      const pr = (async () => {
        let target = direct;
        if (!target) {
          const f = await tmdbReq(`/find/${imdbId}?external_source=imdb_id`);
          const tv = f.tv_results?.[0]?.id || f.tv_episode_results?.[0]?.show_id;
          const movie = f.movie_results?.[0]?.id;
          if (!tv && !movie) return null;
          target = { type: tv ? 'tv' : 'movie', id: tv || movie };
        }
        const { type, id } = target;
        const d = await tmdbReq(`/${type}/${id}?language=hu-HU&append_to_response=${type === 'tv' ? 'aggregate_credits' : 'credits'}`);
        const cr = type === 'tv' ? d.aggregate_credits : d.credits;
        const cast = ((cr && cr.cast) || []).slice(0, 18).map(c => ({ id: c.id, name: c.name, role: c.character || (c.roles && c.roles[0] && c.roles[0].character) || '', img: c.profile_path || '', eps: c.total_episode_count || 0 }));
        const crew = (cr && cr.crew) || [];
        const jobs = (re) => [...new Set(crew.filter(c => (c.job && re.test(c.job)) || (c.jobs && c.jobs.some(j => re.test(j.job)))).map(c => c.name))].slice(0, 3);
        const m = { type, id, cast, genres: (d.genres || []).map(g => g.name).filter(Boolean).slice(0, 4),
          directors: type === 'tv' ? (d.created_by || []).map(c => c.name).slice(0, 3) : jobs(/^Director$/),
          writers: type === 'tv' ? [] : jobs(/^(Screenplay|Writer|Novel|Story)$/),
          music: jobs(/^Original Music Composer$/).slice(0, 2),
          runtime: type === 'tv' ? ((d.episode_run_time || [])[0] || 0) : (d.runtime || 0),
          date: type === 'tv' ? d.first_air_date : d.release_date, last: type === 'tv' ? d.last_air_date : '',
          status: d.status || '', seasons: d.number_of_seasons || 0, episodes: d.number_of_episodes || 0,
          countries: (d.production_countries || []).map(c => c.iso_3166_1).concat(d.origin_country || []).filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 4),
          lang: d.original_language || '', tagline: d.tagline || '', overview: d.overview || '',
          studios: (type === 'tv' ? (d.networks || []) : (d.production_companies || [])).map(c => c.name).slice(0, 3),
          vote: d.vote_average ? Math.round(d.vote_average * 10) / 10 : 0, votes: d.vote_count || 0 };
        return m;
      })().then(m => { const c = (gmGet && gmGet('nf-meta', {})) || {}; c[cacheKey] = { m, t: Date.now() };
        const ks = Object.keys(c); if (ks.length > 600) ks.sort((a, b) => c[a].t - c[b].t).slice(0, ks.length - 600).forEach(x => delete c[x]);
        if (gmSet) gmSet('nf-meta', c); return m; })
        .catch(() => null).finally(() => pending.delete(cacheKey));
      pending.set(cacheKey, pr); return pr;
    }

    /* ---- Szereplőfotó a Wikipédiából (ha nincs TMDB-kulcs, vagy a TMDB-ben nincs kép) ----
       Csak akkor fogadja el, ha a cikk leírása szerint színészről / alkotóról szól, így a névrokonok kimaradnak. */
    const WIKI_OK = /(actor|actress|comedian|director|filmmaker|presenter|television|singer|model|voice|színész|színésznő|rendező|műsorvezető|énekes|humorista|szinkron)/i;
    const wikiMem = new Map();
    let wikiActive = 0; const wikiQueue = [];
    const wikiRun = () => { while (wikiActive < 4 && wikiQueue.length) { const job = wikiQueue.shift(); wikiActive++; job().finally(() => { wikiActive--; wikiRun(); }); } };
    function wikiPhoto(name) {
      const k = norm(name); if (!k) return Promise.resolve(null);
      if (wikiMem.has(k)) return wikiMem.get(k);
      const cache = (gmGet && gmGet('nf-ppl', {})) || {}; const hit = cache[k];
      if (hit && Date.now() - hit.t < (hit.u ? 60 : 10) * 864e5) { const pr = Promise.resolve(hit.u); wikiMem.set(k, pr); return pr; }
      const pr = new Promise(resolve => { wikiQueue.push(async () => {
        let url = null;
        for (const [lang, t] of [['en', name], ['en', name + ' (actor)'], ['en', name + ' (actress)'], ['hu', name]]) {
          try {
            const r = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t.replace(/ /g, '_'))}`, { headers: { accept: 'application/json' }, credentials: 'omit' });
            if (!r.ok) continue;
            const j = await r.json();
            if (j.type !== 'standard' || !WIKI_OK.test(j.description || '') || !j.thumbnail) continue;
            url = j.thumbnail.source; break;
          } catch (e) {}
        }
        const c = (gmGet && gmGet('nf-ppl', {})) || {}; c[k] = { u: url, t: Date.now() };
        const ks = Object.keys(c); if (ks.length > 3000) ks.sort((a, b) => c[a].t - c[b].t).slice(0, ks.length - 3000).forEach(x => delete c[x]);
        if (gmSet) gmSet('nf-ppl', c);
        resolve(url);
      }); wikiRun(); });
      wikiMem.set(k, pr); return pr;
    }

    /* ---- Szereplők sáv ---- */
    // onPerson({ id, name }): a lejátszónézetben a szereplőre kattintva a további munkái (ott nincs az oldalnak szereplőoldala)
    function castStrip(d, site, onPerson) {
      const sec = h('section', { class: 'nf-x-sec', 'aria-label': 'Szereplők' }, [h('h3', { class: 'nf-x-h', text: 'Szereplők' })]);
      const strip = h('div', { class: 'nf-cast' }); sec.append(strip);
      const siteCast = (d.cast || []).filter(c => c && c.name);
      const linkOf = name => { const n = norm(name); const m = siteCast.find(c => norm(c.name) === n); return m ? m.href : ''; };
      const credit = h('div', { class: 'nf-x-src', hidden: '', text: 'Szereplőfotók: TMDB, illetve Wikimedia Commons (Wikipédia)' });
      sec.append(credit);
      const setImg = (av, src, name, onFail) => { const i = h('img', { alt: '', loading: 'lazy', src }); i.onerror = () => { i.remove(); av.textContent = initials(name); if (onFail) onFail(); }; av.replaceChildren(i); };
      const wikiFill = (av, name) => { av.dataset.wiki = name; };
      const person = (name, role, img, href, pid) => {
        const av = h('span', { class: 'nf-av', 'aria-hidden': 'true' });
        if (img) setImg(av, 'https://image.tmdb.org/t/p/w185' + img, name, () => { wikiFill(av, name); if (seen) lookupWiki(); }); else { av.textContent = initials(name); wikiFill(av, name); }
        const kids = [av, h('b', { text: name }), role ? h('small', { text: role }) : null];
        return href ? h('a', { class: 'nf-cm-p', href, title: `${name} további filmjei` }, kids)
          : onPerson ? h('button', { type: 'button', class: 'nf-cm-p', title: `${name} további filmjei`, onclick: () => onPerson({ id: pid || 0, name }) }, kids) : h('div', { class: 'nf-cm-p' }, kids);
      };
      const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
      // a sáv láthatóvá válásakor a fotó nélküli szereplőkhöz Wikipédia-képet keres
      let seen = false;
      const lookupWiki = () => { strip.querySelectorAll('.nf-av[data-wiki]').forEach(av => { const name = av.dataset.wiki; delete av.dataset.wiki;
        wikiPhoto(name).then(u => { if (u && av.isConnected && !av.querySelector('img')) { setImg(av, u, name); credit.hidden = false; } }); }); };
      new IntersectionObserver((en, io) => { if (en[0].isIntersecting) { seen = true; io.disconnect(); lookupWiki(); } }, { rootMargin: '300px 0px' }).observe(strip);
      const fill = list => { strip.replaceChildren(...list); if (seen) lookupWiki(); if (strip.querySelector('img[src*="image.tmdb.org"]')) credit.hidden = false; };
      if (siteCast.length) fill(siteCast.slice(0, 16).map(c => person(c.name, '', '', c.href)));
      tmdbMeta(d.imdbId, d.tmdbTarget).then(m => {
        if (!m || !m.cast.length || !sec.isConnected && !sec.parentNode) return;
        const used = new Set();
        const list = m.cast.map(c => { used.add(norm(c.name)); return person(c.name, c.role + (c.eps ? ` · ${c.eps} rész` : ''), c.img, linkOf(c.name), c.id); });
        siteCast.filter(c => !used.has(norm(c.name))).slice(0, 6).forEach(c => list.push(person(c.name, '', '', c.href)));
        fill(list);
      });
      if (!siteCast.length && !d.imdbId) sec.hidden = true;
      if (!siteCast.length) tmdbMeta(d.imdbId, d.tmdbTarget).then(m => { if (!m || !m.cast.length) sec.remove(); });
      return sec;
    }

    /* ---- Egyéb adatok ---- */
    function aboutBox(d, siteFields) {
      const sec = h('section', { class: 'nf-x-sec', 'aria-label': 'Egyéb adatok' }, [h('h3', { class: 'nf-x-h', text: 'Egyéb adatok: ' + d.title })]);
      const grid = h('div', { class: 'nf-about' }); sec.append(grid);
      const line = (label, val) => { if (!val || (Array.isArray(val) && !val.length)) return null;
        const p = h('p', {}, [h('span', { class: 'nf-lbl', text: label + ': ' })]);
        if (Array.isArray(val)) val.forEach((x, i) => { if (i) p.append(', '); p.append(x && x.href ? h('a', { href: x.href, text: x.name }) : (x && x.name) || String(x)); }); else p.append(String(val));
        return p; };
      const render = m => {
        const rows = [];
        if (m && m.tagline) rows.push(h('p', { class: 'nf-tagline', text: '„' + m.tagline + '”' }));
        const fmtD = s => { if (!s) return ''; const dt = new Date(s); return isNaN(dt) ? s : dt.toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' }); };
        const status = { 'Returning Series': 'folyamatban', Ended: 'befejeződött', Canceled: 'elkaszálták', 'In Production': 'készül', Released: 'bemutatva', Planned: 'tervezett' };
        if (m) {
          rows.push(line('Műfaj', m.genres || []), line(m.type === 'tv' ? 'Alkotó' : 'Rendező', m.directors), line('Forgatókönyv', m.writers), line('Zene', m.music));
          rows.push(line(m.type === 'tv' ? 'Első adás' : 'Bemutató', fmtD(m.date)));
          if (m.type === 'tv' && (m.seasons || m.episodes)) rows.push(line('Évadok', `${m.seasons} évad · ${m.episodes} rész` + (status[m.status] ? ` · ${status[m.status]}` : '')));
          rows.push(line(m.type === 'tv' ? 'Egy rész hossza' : 'Hossz', m.runtime ? (m.runtime >= 60 && m.type !== 'tv' ? `${Math.floor(m.runtime / 60)} óra ${m.runtime % 60} perc` : `${m.runtime} perc`) : ''));
          rows.push(line('Ország', m.countries.map(c => dn('region', c))), line('Eredeti nyelv', m.lang ? dn('language', m.lang) : ''), line(m.type === 'tv' ? 'Csatorna' : 'Stúdió', m.studios));
          rows.push(line('TMDB-pontszám', m.vote ? `${m.vote.toLocaleString('hu-HU')} / 10 (${m.votes.toLocaleString('hu-HU')} szavazat)` : ''));
        }
        (siteFields || []).forEach(([l, v]) => rows.push(line(l, v)));
        grid.replaceChildren(...rows.filter(Boolean));
        if (m) sec.append(h('div', { class: 'nf-x-src', text: 'Adatok: TMDB és az oldal saját adatlapja' }));
        if (!grid.children.length) sec.remove();
      };
      render(null);
      tmdbMeta(d.imdbId, d.tmdbTarget).then(m => { if (m) render(m); });
      return sec;
    }

    /* ---- Ajánló sorok ---- */
    // lusta sor: akkor tölt, amikor a közelébe görgetsz; A: adapter
    function lazy(A, title, load, scrollRoot) {
      const holder = h('div', { class: 'nf-x-lazy' });
      const io = new IntersectionObserver(async en => {
        if (!en[0].isIntersecting) return; io.disconnect();
        let items = []; try { items = await load(); } catch (e) {}
        if (!items || items.length < 2) { holder.remove(); return; }
        holder.replaceWith(A.row({ title, items: items.slice(0, 24) }));
      }, { root: scrollRoot || null, rootMargin: '400px 0px' });
      requestAnimationFrame(() => io.observe(holder));
      holder.style.minHeight = '1px';
      return holder;
    }
    const dedupe = (items, exclude) => { const seen = new Set(exclude || []); return items.filter(it => { const k = nkey(it.href); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
    // A kategóriák első oldalai: aki több közös kategóriában is szerepel, előrébb kerül
    async function byCategories(A, d) {
      const cats = (d.cats || []).slice(0, 4); if (!cats.length) return [];
      const lists = await Promise.all(cats.map(c => A.categoryItems(c, d).catch(() => [])));
      const score = new Map(), keep = new Map();
      lists.forEach((l, i) => l.forEach((it, rank) => { const k = nkey(it.href); keep.set(k, keep.get(k) || it); score.set(k, (score.get(k) || 0) + 10 - i * 1.5 - rank * 0.05); }));
      const self = [nkey(d.url), nkey(d.play)];
      return dedupe([...keep.entries()].sort((a, b) => (score.get(b[0]) + (+b[1].imdb || 0) * 0.3) - (score.get(a[0]) + (+a[1].imdb || 0) * 0.3)).map(x => x[1]), self);
    }
    function recoRows(A, d, opts = {}) {
      const box = h('div', { class: 'nf-x-rows' });
      const self = [nkey(d.url), nkey(d.play)];
      // Máshol-adatlap (src/core/ext.js details): a TMDB hasonló címei az oldal kártyáival
      if (d.similarLoad) box.append(lazy(A, d.isFilm ? 'Hasonló filmek' : 'Hasonló sorozatok', d.similarLoad, opts.scrollRoot));
      box.append(lazy(A, 'Hasonló kategóriában', () => byCategories(A, d), opts.scrollRoot));
      // a főszereplők sorrendje a TMDB szerint (az oldal listájában néha rendezők is vannak); kulcs nélkül az oldal sorrendje
      Promise.race([tmdbMeta(d.imdbId, d.tmdbTarget), new Promise(r => setTimeout(() => r(null), 2500))]).then(m => {
        let list = (d.cast || []).filter(c => c.href);
        if (m && m.cast.length) { const order = m.cast.map(c => norm(c.name)); const inT = list.filter(c => order.includes(norm(c.name))).sort((x, y) => order.indexOf(norm(x.name)) - order.indexOf(norm(y.name))); if (inT.length) list = inT; }
        list.slice(0, 3).forEach(c => box.append(lazy(A, `További címek ${c.name} szereplésével`, async () => dedupe(await A.personItems(c), self), opts.scrollRoot)));
      });
      return box;
    }
    function forDetail(A, d, opts = {}) {
      css();
      return { cast: castStrip(d, A.site), after: h('div', { class: 'nf-x' }, [recoRows(A, d, opts), aboutBox(d, A.siteFields ? A.siteFields(d) : [])]) };
    }

    /* ---- Főoldal: Neked ajánljuk / Mert megnézted ---- */
    function homeRows(A) {
      css();
      const history = Object.entries(A.watchAll() || {});
      const entries = history.sort((a, b) => b[1].u - a[1].u).slice(0, 30);
      const extSeeds = Ext.homeSeeds(); // a Máshol nézett címek is ebbe a sorba adnak ajánlást (src/core/ext.js homeCandidates)
      if (!entries.length && !extSeeds.length) return [];
      const catW = new Map(), castW = new Map();
      entries.forEach(([, w], i) => {
        const engagement = w.dur > 0 ? Math.min(1, (w.t || 0) / w.dur) : 0;
        const wt = (0.25 + engagement) / (1 + i * 0.25);
        (w.cats || []).forEach(c => { const k = c.ref; const cur = catW.get(k) || { c, w: 0, film: 0, ser: 0 }; cur.w += wt; if (w.film) cur.film++; else cur.ser++; catW.set(k, cur); });
        (w.cast || []).slice(0, 4).forEach(c => { if (!c.href) return; const cur = castW.get(c.href) || { c, w: 0 }; cur.w += wt; castW.set(c.href, cur); });
      });
      const watched = new Set(history.flatMap(([, w]) => [nkey(w.href), nkey(w.root)]).filter(Boolean));
      const topCats = [...catW.values()].sort((a, b) => b.w - a.w).slice(0, 3);
      const topCast = [...castW.values()].filter(x => x.w > 0.5).sort((a, b) => b.w - a.w).slice(0, 3);
      const rows = [];
      if (topCats.length || topCast.length || extSeeds.length) rows.push(lazy(A, 'Neked ajánljuk', async () => {
        const candidates = new Map();
        // a két forrás pontjai más skálán vannak: mindkettőt a saját legjobbjához mérjük, úgy fésüljük össze
        // (a Máshol-címeknél a # utáni rész maga a cím, ezért ott a teljes href a kulcs)
        const merge = list => { const max = Math.max(...list.map(x => x.score), 1e-9);
          list.forEach(x => { const k = /#nfx=/.test(x.it.href) ? x.it.href : nkey(x.it.href); if (!k || watched.has(k)) return; const sc = x.score / max, cur = candidates.get(k);
            if (cur) { cur.final += sc; if (sc > cur.best) { cur.best = sc; cur.reason = x.reason || x.it.sub; } }
            else candidates.set(k, { it: x.it, final: sc, best: sc, reason: x.reason || x.it.sub }); }); };
        const site = new Map();
        const add = (items, weight, reason) => {
          const seen = new Set();
          items.forEach((it, rank) => {
            const k = nkey(it.href);
            if (!k || watched.has(k) || seen.has(k)) return;
            seen.add(k);
            const points = weight / (1 + rank * 0.025);
            const candidate = site.get(k) || { it, score: 0, strongest: 0 };
            candidate.score += points;
            if (points > candidate.strongest) { candidate.strongest = points; candidate.reason = reason; }
            site.set(k, candidate);
          });
        };
        const [, ext] = await Promise.all([Promise.all([
          ...topCats.map(async x => add(await A.categoryItems(x.c, { isFilm: x.film >= x.ser }).catch(() => []), x.w, x.c.name + ' műfajban')),
          ...topCast.map(async x => add(await A.personItems(x.c).catch(() => []), x.w * 1.6, x.c.name + ' szereplésével')),
        ]), extSeeds.length ? Ext.homeCandidates().catch(() => []) : []]);
        merge([...site.values()]); merge(ext);
        return [...candidates.values()].sort((a, b) => b.final - a.final || a.it.title.localeCompare(b.it.title, 'hu'))
          .slice(0, 24).map(x => ({ ...x.it, sub: x.reason }));
      }));
      const last = entries.find(([, w]) => (w.cats && w.cats.length) || w.cast);
      if (last) rows.push(lazy(A, `Mert megnézted: ${last[1].title}`, async () => {
        const d = await A.detailsFor(last[1]); if (!d) return [];
        const sim = A.similarOf ? await A.similarOf(d) : [];
        const cats = await byCategories(A, d);
        return dedupe([...sim, ...cats], [...watched]);
      }));
      if (topCast[0]) rows.push(lazy(A, `Kedvenc szereplőd: ${topCast[0].c.name}`, async () => dedupe(await A.personItems(topCast[0].c), [...watched])));
      return rows;
    }

    /* ---- Keresés szereplőre / rendezőre (TMDB) ----
       A TMDB személykeresője megadja, kire gondolsz, és milyen filmekben, sorozatokban szerepelt vagy rendezett;
       ezeket a címeket a szkript az adott oldal saját keresőjével keresi meg, és csak a ténylegesen fent lévőket mutatja. */
    const PP_CSS = `
.nf-pp,.nf-pp *{box-sizing:border-box;float:none!important}
.nf-pp{margin:0 0 30px}
.nf-pp-chips{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 16px}
.nf-pp-chip{display:inline-flex;align-items:center;gap:10px;padding:5px 16px 5px 5px;border-radius:30px;background:#262626;border:2px solid transparent;color:#fff;cursor:pointer;font:600 14px/1.2 Inter,sans-serif;text-align:left}
.nf-pp-chip:hover{background:#333}.nf-pp-chip[aria-pressed=true]{border-color:#fff;background:#333}
.nf-pp-av{width:42px;height:42px;flex:none;border-radius:50%;overflow:hidden;background:linear-gradient(145deg,#3a3a3a,#1f1f1f);display:flex;align-items:center;justify-content:center;font:800 15px Inter;color:#bdbdbd}
.nf-pp-av img{width:100%;height:100%;object-fit:cover;display:block}
.nf-pp-chip small{display:block;font:500 12px Inter;color:#a3a3a3;margin-top:2px}
.nf-pp-h{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;font:800 19px Inter!important;color:#fff!important;margin:0 0 14px!important;padding:0!important;background:none!important;border:0!important}
.nf-pp-h small{font:500 13px Inter;color:#9a9a9a}
.nf-pp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--nf-pp-w,170px),1fr));gap:26px 8px}
.nf-pp-st{font:500 13px Inter;color:#8c8c8c;margin:12px 0 0}
.nf-pp-src{font:500 12px Inter;color:#6f6f6f;margin-top:10px}
@media (max-width:640px){.nf-pp-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 6px}}
`;
    let ppCss = false;
    const DEPT = { Acting: 'Színész', Directing: 'Rendező', Writing: 'Forgatókönyvíró', Production: 'Producer', Creator: 'Alkotó' };
    const memP = new Map();
    const cached = (store, k, days, fn) => {
      const c = (gmGet && gmGet(store, {})) || {}; const hit = c[k];
      if (hit && Date.now() - hit.t < (hit.v ? days : Math.min(days, 2)) * 864e5) return Promise.resolve(hit.v);
      return fn().then(v => { const c2 = (gmGet && gmGet(store, {})) || {}; c2[k] = { v, t: Date.now() };
        const ks = Object.keys(c2); if (ks.length > 1500) ks.sort((a, b) => c2[a].t - c2[b].t).slice(0, ks.length - 1500).forEach(x => delete c2[x]);
        if (gmSet) gmSet(store, c2); return v; });
    };
    // kire illik a keresés: minden beírt szó egy névrész eleje legyen, vagy egy betű eltéréssel maga a névrész
    // (bármilyen sorrendben: „karádi katalin” → Katalin Karády, „steven spilberg” → Steven Spielberg)
    const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0;
      while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false;
        if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
      return d + (a.length - i) + (b.length - j) <= 1; };
    const nameMatch = (q, name) => { const qt = norm(q).split(' ').filter(Boolean), nt = norm(name).split(' ').filter(Boolean);
      return qt.length > 0 && qt.every(w => nt.some(n => n.startsWith(w) || (w.length >= 4 && near(w, n)))); };
    function findPeople(q) {
      if (!key() || norm(q).replace(/ /g, '').length < 3) return Promise.resolve([]);
      const k = norm(q); if (memP.has(k)) return memP.get(k);
      const pr = tmdbReq('/search/person?language=hu-HU&include_adult=false&query=' + encodeURIComponent(q))
        // egy szónál (ami lehet cím is) csak az ismertebbek, vagy akinek a teljes vezetékneve az; teljes névnél a kevésbé ismertek is (pl. régi magyar színészek)
        .then(r => { const nq = norm(q), multi = nq.split(' ').length > 1, seen = new Set();
          const all = (r.results || []).filter(p => p.name && nameMatch(q, p.name) && /^(Acting|Directing|Writing|Creator|Production)$/.test(p.known_for_department || ''));
          // (a régi magyar színészek TMDB-népszerűsége 0,1 körüli, de több ismert munkájuk van: Kabos Gyula, Latabár Kálmán)
          const pop = p => p.popularity || 0, works = p => (p.known_for || []).length, known = all.filter(p => pop(p) >= 1.5);
          return (multi ? all.filter(p => pop(p) >= 0.1 || works(p) >= 2) : known.length || nq.length < 5 ? known : all.filter(p => (pop(p) >= 0.3 || works(p) >= 3) && norm(p.name).split(' ').includes(nq)))
            .filter(p => { const k = norm(p.name).split(' ').sort().join(' '); if (seen.has(k)) return false; seen.add(k); return true; }); })
        .then(list => list
          .slice(0, 5).map(p => ({ id: p.id, name: p.name, img: p.profile_path || '', dept: p.known_for_department,
            known: (p.known_for || []).map(x => x.title || x.name).filter(Boolean).slice(0, 2) })))
        .catch(() => []);
      memP.set(k, pr); return pr;
    }
    // a személy munkái, legismertebb elöl (talk show, hírműsor, valóságshow és „önmaga” szerepek nélkül)
    function personWorks(p) {
      return cached('nf-pwork2', String(p.id), 14, () => tmdbReq(`/person/${p.id}/combined_credits?language=hu-HU`).then(r => {
        const junk = x => (x.genre_ids || []).some(g => g === 10767 || g === 10763 || g === 10764) || /^(self|himself|herself|themselves|önmaga|saját maga)\b/i.test(x.character || '');
        const cast = (r.cast || []).filter(x => !junk(x)).map(x => ({ ...x, role: x.character || '', rk: 'cast' }));
        const crew = (r.crew || []).filter(x => /^(Director|Creator|Screenplay|Writer|Novel)$/.test(x.job || '')).map(x => ({ ...x, role: x.job === 'Director' ? 'rendező' : x.job === 'Creator' ? 'alkotó' : 'író', rk: 'crew' }));
        const main = p.dept === 'Acting' ? cast : crew, other = p.dept === 'Acting' ? crew : cast;
        const list = main.length >= 6 ? main : main.concat(other);
        const seen = new Set(), out = [];
        list.sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0)).forEach(x => {
          const id = x.media_type + x.id; if (seen.has(id)) return; seen.add(id);
          const y = (x.release_date || x.first_air_date || '').slice(0, 4);
          out.push({ tv: x.media_type === 'tv', tmdb: x.id, lang: x.original_language || '', img: x.poster_path ? 'https://image.tmdb.org/t/p/w342' + x.poster_path : '',
            title: x.title || x.name || '', orig: x.original_title || x.original_name || '', year: y ? +y : 0, role: x.role });
        });
        return out.filter(x => x.title).slice(0, 30);
      })).catch(() => []);
    }
    // egy TMDB-cím megkeresése az oldalon (A.findTitle: az oldal saját keresője), a találat 7 napig tárolva
    function onSite(A, w) {
      return cached('nf-tmatch', SITE + '|' + norm(w.title) + '|' + norm(w.orig) + '|' + w.year, 7, async () => {
        const names = [w.title, w.orig].filter((t, i, a) => t && a.findIndex(x => norm(x) === norm(t)) === i);
        for (const t of names) {
          let items = []; try { items = await A.findTitle(t); } catch (e) {}
          const ok = items.find(it => {
            const tn = [it.title, it.orig].filter(Boolean).map(s => norm(String(s).replace(/\s*[-–:]?\s*\d+\.\s*évad.*$/i, '')));
            if (!tn.some(x => names.some(n => norm(n) === x))) return false;
            const iy = +it.year || 0; return !iy || !w.year || Math.abs(iy - w.year) <= (w.tv ? 2 : 1);
          });
          if (ok) { const o = {}; ['href', 'title', 'img', 'fallback', 'year', 'imdb', 'series', 'id', 'orig'].forEach(k => { if (ok[k] != null && ok[k] !== '') o[k] = ok[k]; }); return o; }
        }
        return null;
      });
    }
    // A: { findTitle(title) → Promise<item[]>, card(item) → Element, cardW }  ·  onFound(n): első találatnál jelez
    function peopleBlock(q, A, onFound) {
      const box = h('section', { class: 'nf-pp', hidden: '', 'aria-label': 'Szereplők és alkotók' });
      if (!ppCss) { ppCss = true; const st = document.createElement('style'); st.textContent = PP_CSS; (document.head || document.documentElement).append(st); }
      let run = 0, okEl = null;
      findPeople(q).then(people => {
        if (!people.length) return;
        const chips = h('div', { class: 'nf-pp-chips', role: 'group', 'aria-label': 'Személyek' });
        const head = h('h3', { class: 'nf-pp-h' }), grid = h('div', { class: 'nf-pp-grid', style: `--nf-pp-w:${A.cardW || 170}px` }), st = h('p', { class: 'nf-pp-st', 'aria-live': 'polite' });
        const ini = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
        const show = async p => {
          const my = ++run;
          [...chips.children].forEach(c => c.setAttribute('aria-pressed', String(c.dataset.id === String(p.id))));
          head.replaceChildren(document.createTextNode(p.name), h('small', { text: [DEPT[p.dept], (SITE === 'filmi' ? 'a filmi.hu-n' : 'a JobbMintATv-n') + ' elérhető munkái'].filter(Boolean).join(' · ') }));
          grid.replaceChildren(); st.textContent = 'Címek keresése az oldalon…';
          const works = await personWorks(p); if (my !== run) return;
          let found = 0, done = 0, i = 0; const have = new Set(), hit = new Set();
          if (okEl) { okEl.remove(); okEl = null; }
          const next = async () => {
            while (i < works.length && my === run) {
              const idx = i, w = works[i++]; const it = await onSite(A, w).catch(() => null); done++;
              if (my !== run) return;
              if (it) hit.add(idx);
              if (it && !have.has(it.href)) {
                have.add(it.href); found++;
                const c = A.card({ ...it, sub: w.role || '' }); c.dataset.ppi = idx; // a legismertebb elöl, a betöltés sorrendjétől függetlenül
                const after = [...grid.children].find(x => +x.dataset.ppi > idx); grid.insertBefore(c, after || null);
                if (found === 1 && onFound) onFound(p);
              }
              st.textContent = done < works.length ? `Címek keresése az oldalon… ${done}/${works.length}` : (found ? '' : `${p.name} munkái közül egy sincs fent ezen az oldalon.`);
            }
          };
          await Promise.all([next(), next(), next(), next()]);
          // ami itt nincs fent: a magyar (és a nagyon régi) filmjei az ok.ru feltöltései közt
          if (my !== run) return;
          const miss = works.filter((w, idx) => !hit.has(idx) && !w.tv && (w.lang === 'hu' || (!w.lang && w.year && w.year < 1960))).slice(0, 16);
          if (miss.length) { okEl = Ext.okRow(miss, () => my === run && box.isConnected); st.before(okEl); }
        };
        people.forEach((p, idx) => {
          const av = h('span', { class: 'nf-pp-av', 'aria-hidden': 'true' });
          if (p.img) { const im = h('img', { alt: '', src: 'https://image.tmdb.org/t/p/w92' + p.img }); im.onerror = () => { av.textContent = ini(p.name); }; av.append(im); } else av.textContent = ini(p.name);
          const b = h('button', { type: 'button', class: 'nf-pp-chip', 'data-id': String(p.id), 'aria-pressed': 'false', onclick: () => show(p) },
            [av, h('span', {}, [p.name, h('small', { text: [DEPT[p.dept], p.known.join(', ')].filter(Boolean).join(' · ') })])]);
          chips.append(b);
        });
        box.append(chips, head, grid, st, h('div', { class: 'nf-pp-src', text: 'Szereplők és filmográfia: TMDB' }));
        box.hidden = false;
        show(people[0]);
      });
      return box;
    }

    // a lejátszónézethez (#nfx=…): szereplősáv és egyéb adatok az oldal adatlapja nélkül
    function forExt(d, onPerson) { css(); return { cast: castStrip(d, '', onPerson), about: aboutBox(d, []) }; }

    return { forDetail, forExt, homeRows, tmdbMeta, peopleBlock, personWorks, findPeople, hasKey: () => !!key(), tmdb: tmdbReq };
  })();



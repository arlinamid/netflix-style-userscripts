    /* ================= Adatlap: beolvasás a /video/ID oldalról ================= */
    function parseDetails(doc, url) {
      const md = doc.querySelector('.movie-datas'); if (!md) return null;
      const feat = md.querySelector('.features') || md;
      const lds = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(s => { try { return JSON.parse(s.textContent); } catch (e) { return null; } }).filter(Boolean)
        .flatMap(j => Array.isArray(j) ? j : (j['@graph'] || [j]));
      const ld = lds.find(j => /^(Movie|TVEpisode|TVSeries)$/.test(j['@type'])) || {};
      const adat = doc.querySelector('#reszekAdat');
      const episodes = adat ? [...adat.querySelectorAll('a[href]')].map(a => {
        const href = abs(a.getAttribute('href'));
        return { id: vidId(href), href, season: parseInt(a.getAttribute('data-e'), 10) || 1, ep: parseInt(a.getAttribute('data-p'), 10) || 0 };
      }).filter(e => e.id) : [];
      const id = vidId(url);
      const txt = feat.textContent.replace(/\s+/g, ' ');
      const pick = re => ((txt.match(re) || [])[1] || '').trim();
      const h1 = (feat.querySelector('h1 span, h1') || {}).textContent || '';
      const isFilm = !episodes.length && ld['@type'] !== 'TVEpisode';
      const panel = doc.querySelector('#reszekPanel');
      const seriesName = (ld.partOfSeries && ld.partOfSeries.name) || (panel && panel.getAttribute('data-sorozat')) || '';
      const clean = s => s.replace(/\s*\d+\.\s*évad\s*\d+\.\s*rész.*$/i, '').replace(/\s*teljes (film|sorozat).*$/i, '').trim();
      const imdbA = feat.querySelector('a[href*="imdb.com/title/"]');
      const posterEl = md.querySelector('img');
      let poster = posterEl ? abs(posterEl.getAttribute('data-src') || posterEl.getAttribute('src') || '') : '';
      if (!poster && ld.image) poster = abs(typeof ld.image === 'string' ? ld.image : (ld.image.url || ''));
      const cur = episodes.find(e => e.id === id) || null;
      const sorted = [...episodes].sort((a, b) => a.season - b.season || a.ep - b.ep);
      const ci = cur ? sorted.indexOf(cur) : -1;
      const navA = cls => { const a = doc.querySelector('.epnav a.' + cls); return a ? abs(a.getAttribute('href')) : ''; };
      const sim = doc.querySelector('.container > .row.list');
      const d = {
        id, url: abs(url).replace(/[?#].*$/, ''), isFilm,
        title: isFilm ? clean(h1) : (seriesName || clean(h1)),
        orig: clean(pick(/Eredeti c[íi]me:\s*(.+?)\s*(?:Kategóriák:|Publikálva:|Korhatár:|IMDB|Szereplők:|$)/i)),
        desc: decodeEnt(ld.description || (doc.querySelector('meta[name="description"]') || {}).content || '').replace(/\s+/g, ' ').trim(),
        year: pick(/Publikálva:\s*(\d{4})/) || ((feat.querySelector('a[href^="/videos/"]') || {}).textContent || '').trim(),
        age: pick(/Korhatár:\s*(\d+)/) || (txt.match(/(\d{1,2})\s*éves/) || [])[1] || '',
        imdb: pick(/IMDB értékelés:\s*([\d.,]+)/i) || (imdbA ? imdbA.textContent.trim() : '') || ((ld.aggregateRating || {}).ratingValue || ''),
        imdbId: imdbA ? ((imdbA.getAttribute('href').match(/tt\d{5,10}/) || [])[0] || '') : '',
        cats: uniqBy([...md.querySelectorAll('.tags a[href]')].map(a => ({ name: a.textContent.replace(/\s+/g, ' ').trim(), href: abs(a.getAttribute('href')), id: +((a.getAttribute('href').match(/\/(?:category|series)\/(\d+)/) || [])[1] || 0) })), c => c.href),
        cast: uniqBy([...md.querySelectorAll('a[href*="/people/"]')].map(a => ({ name: a.textContent.replace(/\s+/g, ' ').trim(), href: abs(a.getAttribute('href')) })), c => c.href),
        img: poster, episodes: sorted,
        seasons: [...new Set(sorted.map(e => e.season))].map(n => ({ n })),
        cur: cur ? { id: cur.id, s: cur.season, e: cur.ep } : null,
        next: navA('epnav-kov') || (ci >= 0 && sorted[ci + 1] ? sorted[ci + 1].href : ''),
        nextEp: ci >= 0 && sorted[ci + 1] ? { s: sorted[ci + 1].season, e: sorted[ci + 1].ep } : null,
        prev: navA('epnav-elozo') || (ci > 0 ? sorted[ci - 1].href : ''),
        similar: sim ? parseCards(sim) : [],
        host: (() => { const f = doc.querySelector('#movie-frame'); try { return f ? new URL(f.getAttribute('data-src') || f.getAttribute('src') || '', location.origin).host : ''; } catch (e) { return ''; } })(),
        src: (() => { const f = doc.querySelector('#movie-frame'); const v = f ? (f.getAttribute('data-src') || f.getAttribute('src') || '') : ''; try { return v ? new URL(v, location.origin).href : ''; } catch (e) { return ''; } })(),
      };
      if (!d.imdbId) d.imdbId = ((doc.documentElement.innerHTML.match(/imdb\.com\/title\/(tt\d{5,10})/) || [])[1]) || '';
      d.slug = sorted.length ? 's' + Math.min(...sorted.map(e => e.id)) : 'f' + id; // sorozat: a legkisebb rész-azonosító; film: a saját azonosító
      d.play = isFilm ? d.url : (sorted[0] ? sorted[0].href : d.url);
      return d;
    }
    const DCACHE = new Map();
    function loadDetails(href) {
      const key = abs(href).replace(/[?#].*$/, '');
      if (DCACHE.has(key)) return DCACHE.get(key);
      const cached = ss.get('nfd1:' + key, null);
      if (cached) { const p = Promise.resolve(cached); DCACHE.set(key, p); return p; }
      const pr = fetchDoc(key).then(doc => {
        const d = parseDetails(doc, key);
        if (d) ss.set('nfd1:' + key, d);
        return d;
      }).catch(() => { DCACHE.delete(key); return null; });
      DCACHE.set(key, pr); return pr;
    }

    /* ================= Adatlap: megjelenítés (Netflix-stílus) ================= */
    function renderDetail(d, { page = false, currentHref = '' } = {}) {
      const root = el('article', { class: 'nf-detail', 'aria-label': d.title });
      const res = Watch.resume(d);
      if (!page) {
        const hero = el('div', { class: 'nf-d-hero nf-blurmode' });
        const bg = el('div', { class: 'nf-d-bg' }), poster = el('div', { class: 'nf-d-poster' });
        if (d.img) { bg.style.backgroundImage = `url("${d.img}")`; poster.style.backgroundImage = `url("${d.img}")`; }
        hero.append(bg, poster);
        const actions = el('div', { class: 'nf-d-actions' }, [res ? el('a', { class: 'nf-btn nf-btn-play', href: res.href, html: ICON.play + res.label })
          : el('a', { class: 'nf-btn nf-btn-play', href: d.play, html: ICON.play + (d.isFilm ? 'Lejátszás' : 'Első rész') })]);
        if (res && !d.isFilm) actions.append(el('a', { class: 'nf-iconbtn', href: d.play, title: 'Elölről (1. rész)', 'aria-label': 'Elölről, első rész', html: ICON.replay }));
        actions.append(Library.detailButton(d));
        hero.append(el('div', { class: 'nf-d-hero-in' }, [el('h2', { class: 'nf-d-title', text: d.title }), actions]));
        root.append(hero);
        if (Trailer.ready() && d.imdbId) {
          const mute = Player.muteButton(); mute.hidden = true;
          const replay = el('button', { type: 'button', class: 'nf-mute nf-replay', hidden: '', 'aria-label': 'Előzetes újrajátszása', title: 'Előzetes', html: ICON.replay });
          hero.append(mute, replay);
          Trailer.meta(d.imdbId).then(m => {
            if (!m || !root.isConnected) return;
            if (m.bd) { const im = new Image(); im.onload = () => { bg.style.backgroundImage = `url("${im.src}")`; hero.classList.remove('nf-blurmode'); }; im.src = TMDB_IMG(m.bd); }
            if (!m.k) return;
            const start = () => {
              if (!root.isConnected) return;
              replay.hidden = true;
              Player.mount(hero, m.k, { onStart: () => { mute.hidden = false; }, onEnd: () => { mute.hidden = true; replay.hidden = false; }, onStop: () => { mute.hidden = true; replay.hidden = false; } });
            };
            replay.addEventListener('click', start);
            if (Trailer.auto()) setTimeout(() => { if (root.isConnected && !Player.busyElsewhere(hero)) start(); else replay.hidden = false; }, 900);
            else replay.hidden = false;
          });
        }
      } else {
        root.append(el('div', { class: 'nf-d-head' }, [el('h2', { class: 'nf-d-sub', text: d.isFilm ? 'A filmről' : 'A sorozatról' }), Library.detailButton(d)]));
      }

      const meta = el('div', { class: 'nf-d-meta' });
      if (d.year) meta.append(el('span', { text: d.year }));
      if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad · ' + (d.episodes.length || d.seasons.reduce((a, x) => a + (x.eps || 0), 0)) + ' rész' }));
      if (d.age) meta.append(el('span', { class: 'nf-tag', text: d.age + '+' }));
      meta.append(el('span', { class: 'nf-tag', text: 'HD' }));
      if (d.imdb) meta.append(el('span', { class: 'nf-imdb', text: 'IMDb ' + d.imdb }));
      const left = el('div', { class: 'nf-d-left' }, [meta]);
      if (d.orig && d.orig.toLowerCase() !== d.title.toLowerCase()) left.append(el('div', { class: 'nf-d-orig', text: d.orig }));
      if (d.desc) left.append(el('p', { class: 'nf-d-desc', text: d.desc }));
      const right = el('div', { class: 'nf-d-right' });
      const linkLine = (label, list, max) => {
        if (!list.length) return;
        const p = el('p', {}, [el('span', { class: 'nf-lbl', text: label + ': ' })]);
        const show = n => { [...p.childNodes].slice(1).forEach(c => c.remove()); list.slice(0, n).forEach((x, i) => { if (i) p.append(', '); p.append(el('a', { href: x.href, text: x.name })); });
          if (list.length > n) { p.append(', '); p.append(el('button', { type: 'button', class: 'nf-more-cast', text: 'továbbiak', onclick: () => show(list.length) })); } };
        show(max || 99); right.append(p);
      };
      linkLine('Szereplők', d.cast, 4);
      linkLine('Műfajok', d.cats.map(c => ({ ...c, name: cap(c.name), href: c.id ? catURL(!d.isFilm, c.id) : c.href })));
      root.append(el('div', { class: 'nf-d-body' }, [left, right]));

      // d.ext: Máshol-cím (src/core/ext.js details): itt nincs rész-lista, az évadok részeit az addGaps tölti a TMDB-ből
      if (!d.isFilm && d.seasons.length && (d.episodes.length || d.ext)) {
        const list = el('ol', { class: 'nf-eplist' });
        const head = el('div', { class: 'nf-d-eps-head' }, [el(page ? 'h2' : 'h3', { text: 'Részek' })]);
        const wSel = Watch.all()[d.slug];
        let start = (d.cur && d.cur.s) || (wSel && wSel.s) || d.seasons[0].n;
        if (!d.seasons.some(x => x.n === start)) start = d.seasons[0].n;
        // az évadválasztó egy évadnál is elkészül (rejtve): a máshol meglévő évadok ebbe kerülnek
        const sel = el('select', { class: 'nf-d-select', 'aria-label': 'Évad választása', hidden: d.seasons.length > 1 ? null : '' }, d.seasons.map(x => el('option', { value: x.n, text: x.n + '. évad', selected: x.n === start ? '' : null })));
        sel.addEventListener('change', () => loadSeason(+sel.value));
        const tag = d.seasons.length > 1 ? null : el('span', { class: 'nf-tag', text: d.seasons[0].n + '. évad' });
        head.append(sel); if (tag) head.append(tag);
        NF.ext.addSeasons(sel, d, () => { sel.hidden = false; if (tag) tag.remove(); });
        const lastEp = d.episodes[d.episodes.length - 1];
        const loadSeason = n => {
          const eps = d.episodes.filter(e => e.season === n);
          if (!eps.length) { list.replaceChildren(el('li', { class: 'nf-eps-empty', text: 'Részek keresése máshol…' })); NF.ext.addGaps(list, d, n, d.img); return; }
          list.replaceChildren(...eps.map(e => {
            const isCur = (currentHref && vidId(currentHref) === e.id) || (!currentHref && wSel && vidId(wSel.href) === e.id);
            const pg = Watch.progressOf(e.href);
            const th = el('div', { class: 'nf-ep-th' }, [d.img ? el('img', { alt: '', loading: 'lazy', src: d.img }) : null, pg > 0 ? el('span', { class: 'nf-prog' }, [el('i', { style: `width:${Math.min(100, pg * 100).toFixed(1)}%` })]) : null, el('span', { html: ICON.play })]);
            return el('li', { 'data-ep': e.ep }, [el('a', { class: 'nf-epi' + (isCur ? ' nf-cur' : ''), href: e.href, 'aria-current': isCur ? 'true' : null }, [
              el('span', { class: 'nf-ep-n', text: String(e.ep) }), th,
              el('div', {}, [el('div', { class: 'nf-ep-t', text: e.ep === 0 ? 'Különkiadás' : `${e.ep}. rész` }), el('div', { class: 'nf-ep-s', text: `${d.title} · ${n}. évad` + (pg > 0.97 ? ' · megnézve' : '') })]),
              isCur && currentHref ? el('span', { class: 'nf-ep-badge nf-now', text: 'MOST NÉZED' }) : (e === lastEp ? el('span', { class: 'nf-ep-badge', text: 'LEGÚJABB' }) : el('span')),
            ])]);
          }));
          NF.ext.addGaps(list, d, n, d.img);
        };
        root.append(el('section', { class: 'nf-d-eps', id: page ? 'nf-eps' : null }, [head, list]));
        loadSeason(start);
      }
      const X = NF.extras.forDetail(ADAPTER, d);
      root.append(X.cast);
      if (d.similar && d.similar.length) {
        root.append(el('div', { class: 'nf-d-sim' }, [row({ title: d.isFilm ? 'Hasonló filmek' : 'Hasonló sorozatok', items: d.similar.slice(0, 18) })]));
      }
      root.append(X.after);
      return root;
    }
    // Az ajánlónak (közös modul) szükséges oldalspecifikus függvények
    const ADAPTER = {
      site: 'filmi',
      row: ({ title, items }) => row({ title, items }),
      categoryItems: (c, ctx) => c && c.id ? pageItems(catURL(!!ctx && ctx.isFilm === false, c.id)).then(r => r.items) : Promise.resolve([]),
      personItems: c => c && c.href ? pageItems(new URL(c.href, location.origin).pathname).then(r => r.items) : Promise.resolve([]),
      watchAll: () => Watch.all(),
      detailsFor: w => loadDetails(w.href),
      similarOf: d => Promise.resolve(d.similar || []),
      siteFields: d => [['Eredeti cím', d.orig && d.orig.toLowerCase() !== d.title.toLowerCase() ? d.orig : ''], ['Műfajok', d.cats.map(c => ({ name: cap(c.name), href: c.id ? catURL(!d.isFilm, c.id) : c.href }))],
        ['Korhatár', d.age ? d.age + ' év' : ''], ['IMDb', d.imdb ? d.imdb + ' / 10' : ''], ['Évjárat (filmi.hu)', d.year]],
    };

    /* ================= Részletek ablak ================= */
    const Modal = {
      box: null, pushed: false, ctrl: 0, last: null,
      ensure() {
        if (this.box) return;
        this.box = el('div', { id: 'nf-modal', hidden: '', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Részletek' });
        this.box.addEventListener('click', e => { if (e.target === this.box) this.close(); });
        this.box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } });
        document.body.append(this.box);
        addEventListener('popstate', () => { if (!this.box.hidden && location.hash !== '#reszletek') this.close(true); });
      },
      async open(href) {
        this.ensure(); Mini.hide(); Player.stop();
        const id = ++this.ctrl; this.last = document.activeElement;
        this.box.replaceChildren(el('div', { class: 'nf-skel nf-loading-box' }));
        this.box.hidden = false; document.documentElement.classList.add('nf-modal');
        if (location.hash !== '#reszletek') { history.pushState({ nfModal: 1 }, '', location.pathname + location.search + '#reszletek'); this.pushed = true; }
        const d = await (NF.ext.known(href) ? NF.ext.details(href) : loadDetails(href)); // Máshol-cím: az adatok a TMDB-ből
        if (id !== this.ctrl || this.box.hidden) return;
        if (!d) { location.href = href; return; }
        const view = renderDetail(d);
        const close = el('button', { type: 'button', class: 'nf-close', 'aria-label': 'Bezárás', html: ICON.close, onclick: () => this.close() });
        view.prepend(close);
        this.box.replaceChildren(view); this.box.scrollTop = 0; close.focus();
      },
      close(fromPop) {
        if (!this.box || this.box.hidden) return;
        if (Player.cur && this.box.contains(Player.cur.host)) Player.stop();
        this.box.hidden = true; this.box.replaceChildren(); document.documentElement.classList.remove('nf-modal');
        if (!fromPop && this.pushed && location.hash === '#reszletek') history.back();
        this.pushed = false;
        if (this.last && this.last.focus) this.last.focus({ preventScroll: true });
      },
    };
    const CARD_SEL = '#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card, #nf-modal .nf-card, #nf-vdetail .nf-card';
    function hookCardClicks() {
      document.addEventListener('click', e => {
        const a = e.target.closest(CARD_SEL);
        if (!a || a.dataset.play || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !(isVideoHref(a.href) || NF.ext.known(a.href))) return;
        e.preventDefault(); Modal.open(a.href);
      });
    }


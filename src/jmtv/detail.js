    /* ================= Adatlap: beolvasás ================= */
    const abs = h => { try { return new URL(h, location.origin).href; } catch (e) { return h; } };
    const seriesRoot = url => { const m = (url || '').match(/^(.*?\/online\/[^/?#]+)/); return m ? m[1] + '/' : url; };
    async function fetchDoc(url, signal) {
      const r = await fetch(url, { credentials: 'same-origin', signal });
      return new DOMParser().parseFromString(decodePage(await r.arrayBuffer()), 'text/html'); // inert: nem futtat szkriptet, nem tölt képet
    }
    function parseEpisodes(doc) {
      const seen = new Set(), list = [];
      for (const a of doc.querySelectorAll('.adresz a[href], #navigacio3 a[href]')) {
        const h = abs(a.getAttribute('href')); const m = h.match(/\/(\d+)_evad\/(\d+)_resz\/?$/);
        if (!m || seen.has(h)) continue; seen.add(h);
        list.push({ href: h, season: +m[1], ep: +m[2] });
      }
      return list.sort((x, y) => x.ep - y.ep);
    }
    function parseDetails(doc, url) {
      const box = doc.querySelector('#sorozat_adatlap, #sorozat_adatlap_film'); if (!box) return null;
      const isFilm = box.id === 'sorozat_adatlap_film';
      const h1 = box.querySelectorAll('h1');
      const menu = box.querySelector('#adatlap_menu') || doc.querySelector('#adatlap_menu');
      const txt = (menu ? menu.textContent : '').replace(/\s+/g, ' ');
      const pick = re => ((txt.match(re) || [])[1] || '').trim();
      const links = sel => menu ? [...menu.querySelectorAll(sel)].map(a => ({ name: a.textContent.trim(), href: abs(a.getAttribute('href')) })) : [];
      const seasons = []; const sseen = new Set();
      for (const a of doc.querySelectorAll('.adresz a[href]')) {
        const h = abs(a.getAttribute('href')); const m = h.match(/\/(\d+)_evad\/?$/);
        if (m && !sseen.has(m[1])) { sseen.add(m[1]); seasons.push({ n: +m[1], href: h }); }
      }
      seasons.sort((x, y) => x.n - y.n);
      const eps = parseEpisodes(doc);
      const root = seriesRoot(url); const slug = (root.match(/\/online\/([^/]+)/) || [])[1] || '';
      const cover = doc.querySelector('#sorozat_borito img');
      const first = doc.querySelector('a.elso[href]'), rnd = doc.querySelector('a.rand[href]');
      const imdbA = menu ? menu.querySelector('a[href*="imdb.com"]') : null;
      const d = {
        url: isFilm ? url : root, slug, isFilm,
        title: (h1[0] ? h1[0].textContent : '').trim(), orig: (h1[1] ? h1[1].textContent : '').trim(),
        desc: ((box.querySelector('p') || {}).textContent || '').trim(),
        year: pick(/Évjárat:\s*(\d{4})/), age: pick(/Korhatár:\s*(\d+)/), imdb: pick(/IMDb:\s*([\d.,]+)/i),
        views: pick(/Látták:\s*([\d ]+)/), watching: pick(/Jelenleg nézik:\s*(\d+)/),
        director: links('a[href*="/rendezo/"]'), cast: links('a[href*="/szinesz/"]'), cats: links('a[href*="/mind/"]'),
        seasons, episodes: eps, epSeason: eps.length ? eps[0].season : null,
        first: first ? abs(first.getAttribute('href')) : '', random: rnd ? abs(rnd.getAttribute('href')) : '',
        imdbId: imdbA ? ((imdbA.getAttribute('href').match(/tt\d{5,10}/) || [])[0] || '') : '',
        img: slug ? `/borito/sorozat/${slug}_big.jpg` : '', fallback: cover ? abs(cover.getAttribute('src')) : (slug ? `/borito/sorozat/${slug}_mid.jpg` : ''),
      };
      d.play = isFilm ? url : (d.first || (seasons[0] ? seasons[0].href : root));
      return d;
    }
    const DCACHE = new Map();
    async function loadDetails(it) {
      const href = typeof it === 'string' ? it : it.href;
      const key = abs(/_evad\//.test(href) ? seriesRoot(href) : href);
      if (DCACHE.has(key)) return DCACHE.get(key);
      let cached = null; try { cached = JSON.parse(sessionStorage.getItem('nfd4:' + key) || 'null'); } catch (e) {}
      if (cached) { DCACHE.set(key, Promise.resolve(cached)); return cached; }
      const pr = fetchDoc(key).then(doc => {
        const d = parseDetails(doc, key);
        if (d) { const { episodes, ...light } = d; try { sessionStorage.setItem('nfd4:' + key, JSON.stringify({ ...light, episodes: [] , epSeason: null })); } catch (e) {} }
        return d;
      }).catch(() => null);
      DCACHE.set(key, pr); return pr;
    }
    const ECACHE = new Map();
    function seasonEpisodes(d, n) {
      if (d.epSeason === n && d.episodes.length) return Promise.resolve(d.episodes);
      const url = `${seriesRoot(d.url)}${n}_evad/`;
      if (!ECACHE.has(url)) ECACHE.set(url, fetchDoc(url).then(parseEpisodes).catch(() => []));
      return ECACHE.get(url);
    }

    /* ================= Adatlap: megjelenítés (Netflix-stílus) ================= */
    function renderDetail(d, { page = false, currentHref = '', inPlayer = false } = {}) {
      const root = el('article', { class: 'nf-detail', 'aria-label': d.title });
      if (inPlayer) root.append(el('div', { class: 'nf-d-head' }, [el('h2', { class: 'nf-d-sub', text: d.isFilm ? 'A filmről' : 'A sorozatról' }), Library.detailButton(d)]));
      const hero = el('div', { class: 'nf-d-hero' });
      const bg = new Image(); bg.onload = () => { hero.style.backgroundImage = `url("${bg.src}")`; };
      bg.onerror = () => { if (d.fallback && bg.src.indexOf(d.fallback) < 0) bg.src = d.fallback; }; bg.src = d.img || d.fallback;
      const res = Watch.resume(d);
      const actions = el('div', { class: 'nf-d-actions' }, [res ? el('a', { class: 'nf-btn nf-btn-play', href: res.href, html: ICON.play + res.label }) : el('a', { class: 'nf-btn nf-btn-play', href: d.play, html: ICON.play + (d.isFilm ? 'Lejátszás' : (d.first ? 'Első rész' : 'Lejátszás')) })]);
      if (d.random) actions.append(el('a', { class: 'nf-iconbtn', href: d.random, title: 'Véletlen rész', 'aria-label': 'Véletlen rész', html: ICON.shuffle }));
      if (page) {
        const fav = menuFavLink();
        if (fav) actions.append(el('button', { type: 'button', class: 'nf-iconbtn', title: 'Kedvencekhez adás', 'aria-label': 'Kedvencekhez adás', html: ICON.plus,
          onclick: e => { fav.click(); e.currentTarget.innerHTML = ICON.check || '✓'; e.currentTarget.title = 'Hozzáadva'; } }));
      } else if (!d.ext) actions.append(el('a', { class: 'nf-iconbtn', href: d.url, title: 'Adatlap megnyitása', 'aria-label': 'Adatlap megnyitása', html: ICON.info }));
      actions.append(Library.detailButton(d));
      hero.append(el('div', { class: 'nf-d-hero-in' }, [el(page ? 'h1' : 'h2', { class: 'nf-d-title', text: d.title }), actions]));
      if (!inPlayer) root.append(hero);
      if (!inPlayer && Trailer.ready() && d.imdbId) {
        const mute = Player.muteButton(); mute.hidden = true;
        const replay = el('button', { type: 'button', class: 'nf-mute nf-replay', hidden: '', 'aria-label': 'Előzetes újrajátszása', title: 'Előzetes', html: ICON.replay });
        hero.append(mute, replay);
        Trailer.find(d.imdbId).then(k => {
          if (!k) return;
          const start = () => {
            if (!root.isConnected) return;
            replay.hidden = true;
            Player.mount(hero, k, {
              onStart: () => { mute.hidden = false; },
              onEnd: () => { mute.hidden = true; replay.hidden = false; },
              onStop: () => { mute.hidden = true; replay.hidden = false; },
            });
          };
          replay.addEventListener('click', start);
          if (Trailer.auto()) setTimeout(() => { if (root.isConnected && !Player.busyElsewhere(hero)) start(); else replay.hidden = false; }, page ? 1500 : 900);
          else replay.hidden = false;
        });
      }

      const meta = el('div', { class: 'nf-d-meta' });
      if (d.year) meta.append(el('span', { text: d.year }));
      if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad' }));
      if (d.age) meta.append(el('span', { class: 'nf-tag', text: d.age + '+' }));
      meta.append(el('span', { class: 'nf-tag', text: 'HD' }));
      if (d.imdb) meta.append(el('span', { class: 'nf-imdb', text: 'IMDb ' + d.imdb }));
      if (d.views) meta.append(el('span', { text: d.views + ' megtekintés' }));
      const left = el('div', { class: 'nf-d-left' }, [meta]);
      if (d.orig && d.orig !== d.title) left.append(el('div', { class: 'nf-d-orig', text: d.orig }));
      if (d.desc) left.append(el('p', { class: 'nf-d-desc', text: d.desc }));
      const right = el('div', { class: 'nf-d-right' });
      const linkLine = (label, list, max) => {
        if (!list.length) return;
        const p = el('p', {}, [el('span', { class: 'nf-lbl', text: label + ': ' })]);
        const show = n => { [...p.childNodes].slice(1).forEach(c => c.remove()); list.slice(0, n).forEach((x, i) => { if (i) p.append(', '); p.append(el('a', { href: x.href, text: x.name })); });
          if (list.length > n) { p.append(', '); p.append(el('button', { type: 'button', class: 'nf-more-cast', text: 'továbbiak', onclick: () => show(list.length) })); } };
        show(max || 99); right.append(p);
      };
      linkLine('Szereplők', d.cast, 4); linkLine('Rendező', d.director); linkLine('Műfajok', d.cats);
      if (d.watching) right.append(el('p', {}, [el('span', { class: 'nf-lbl', text: 'Most nézik: ' }), d.watching + ' néző']));
      root.append(el('div', { class: 'nf-d-body' }, [left, right]));

      if (!d.isFilm && d.seasons.length) {
        const list = el('ol', { class: 'nf-eplist' });
        const head = el('div', { class: 'nf-d-eps-head' }, [el(page ? 'h2' : 'h3', { text: 'Részek' })]);
        head.firstChild.style.cssText = 'font:800 24px Inter;margin:0;color:#fff';
        const cur = currentHref.match(/\/(\d+)_evad\//); let start = cur ? +cur[1] : (d.epSeason || d.seasons[0].n);
        if (!d.seasons.some(x => x.n === start)) start = d.seasons[0].n;
        // az évadválasztó egy évadnál is elkészül (rejtve): a máshol meglévő évadok ebbe kerülnek
        const sel = el('select', { class: 'nf-d-select', 'aria-label': 'Évad választása', hidden: d.seasons.length > 1 ? null : '' }, d.seasons.map(x => el('option', { value: x.n, text: x.n + '. évad', selected: x.n === start ? '' : null })));
        sel.addEventListener('change', () => loadSeason(+sel.value));
        const tag = d.seasons.length > 1 ? null : el('span', { class: 'nf-tag', text: d.seasons[0].n + '. évad' });
        head.append(sel); if (tag) head.append(tag);
        NF.ext.addSeasons(sel, d, () => { sel.hidden = false; if (tag) tag.remove(); });
        const cover = d.ext ? d.fallback : `/borito/sorozat/${d.slug}_mid.jpg`;
        let lgen = 0;
        const loadSeason = async n => {
          const my = ++lgen;
          list.replaceChildren(el('li', { class: 'nf-eps-empty', text: 'Részek betöltése…' }));
          // az itt nem szereplő évadot nem kérjük le; d.ext (Máshol-cím, src/core/ext.js details): itt nincs rész-lista, az addGaps tölti a TMDB-ből
          const eps = !d.ext && d.seasons.some(x => x.n === n) ? await seasonEpisodes(d, n) : [];
          if (my !== lgen) return;
          if (!eps.length) { list.replaceChildren(el('li', { class: 'nf-eps-empty', text: 'Részek keresése máshol…' })); NF.ext.addGaps(list, d, n, cover); return; }
          list.replaceChildren(...eps.map((e, i) => {
            const isCur = currentHref && abs(currentHref).replace(/\/?$/, '/') === e.href.replace(/\/?$/, '/');
            const pg = Watch.progressOf(e.href);
            const th = el('div', { class: 'nf-ep-th' }, [pg > 0 ? el('span', { class: 'nf-prog' }, [el('i', { style: `width:${Math.min(100, pg * 100).toFixed(1)}%` })]) : null, el('img', { alt: '', loading: 'lazy', src: `/borito/sorozat/${d.slug}_mid.jpg` }), el('span', { html: ICON.play })]);
            return el('li', { 'data-ep': e.ep }, [el('a', { class: 'nf-epi' + (isCur ? ' nf-cur' : ''), href: e.href, 'aria-current': isCur ? 'true' : null }, [
              el('span', { class: 'nf-ep-n', text: String(e.ep) }), th,
              el('div', {}, [el('div', { class: 'nf-ep-t', text: e.ep === 0 ? 'Különkiadás / pilot' : `${e.ep}. rész` }), el('div', { class: 'nf-ep-s', text: `${d.title} · ${n}. évad` })]),
              i === eps.length - 1 && n === d.seasons[d.seasons.length - 1].n ? el('span', { class: 'nf-ep-badge', text: 'LEGÚJABB' }) : el('span'),
            ])]);
          }));
          NF.ext.addGaps(list, d, n, cover);
        };
        root.append(el('section', { class: 'nf-d-eps' }, [head, list]));
        loadSeason(start);
      }
      const X = NF.extras.forDetail(ADAPTER, d);
      root.append(X.cast);
      if (inPlayer) {
        // az oldal saját „Hasonló sorozatok / filmek” listája, Netflix-sorként
        const sim = $$('.ajanlott .ajanlottdiv a[href]').map(a => { const href = abs(a.getAttribute('href')); const im = a.querySelector('img');
          return { href, title: ((a.querySelector('span') || {}).textContent || (im && im.alt) || '').trim(), img: im ? abs(im.getAttribute('src')) : slugImg(href) }; }).filter(x => x.title);
        if (sim.length) root.append(el('div', { class: 'nf-x nf-x-rows' }, [row({ title: d.isFilm ? 'Hasonló filmek' : 'Hasonló sorozatok', items: sim })]));
      }
      root.append(X.after);
      return root;
    }
    // Az ajánlónak (közös modul) szükséges oldalspecifikus függvények
    const LCACHE = new Map();
    const cachedDoc = (url, parse) => { if (!LCACHE.has(url)) { LCACHE.set(url, fetchDoc(url).then(parse).catch(() => [])); } return LCACHE.get(url); };
    const ADAPTER = {
      site: 'jmtv',
      row: ({ title, items }) => row({ title, items }),
      categoryItems: (c, ctx) => {
        const slug = ((c && c.href || '').match(/\/mind\/\d+\/\d+\/([^/?#]+)/) || [])[1]; if (!slug) return Promise.resolve([]);
        const type = ctx && ctx.isFilm === true ? 'filmek' : ctx && ctx.isFilm === false ? 'sorozatok' : 'mind';
        return cachedDoc(browseURL({ type, sort: '5', page: '1', cats: [slug], imdb: '', evmin: '', evmax: '' }), parseBrowseItems);
      },
      personItems: c => c && c.href ? cachedDoc(abs(c.href), doc => [...doc.querySelectorAll('a.lista[href]')].map(a => {
        const href = abs(a.getAttribute('href'));
        return { href, title: ((a.querySelector('.cimk') || {}).textContent || '').trim(), imdb: (((a.querySelector('.imdb') || {}).textContent || '').match(/[\d.]+/) || [''])[0],
          year: ((a.querySelector('.egyebekk') || {}).textContent || '').trim(), img: slugImg(href) };
      }).filter(x => x.title)) : Promise.resolve([]),
      watchAll: () => Watch.all(),
      detailsFor: w => loadDetails(w.root || (w.film ? w.href : `/online/${w.slug}/`)),
      siteFields: d => [['Eredeti cím', d.orig && d.orig !== d.title ? d.orig : ''], ['Műfajok', d.cats], ['Rendező (oldal)', d.director], ['Korhatár', d.age ? d.age + ' év' : ''],
        ['IMDb', d.imdb ? d.imdb + ' / 10' : ''], ['Látták', d.views ? d.views + ' alkalommal' : ''], ['Most nézik', d.watching ? d.watching + ' néző' : '']],
    };
    function menuFavLink() { return $$('#adatlap_menu a, #adatlap_menu div').find(x => /kedvencekhez/i.test(x.textContent) && x.children.length === 0) || null; }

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
    const isDetailHref = h => /\/online\/[^/?#]+\/?$/.test(new URL(h, location.origin).pathname);
    function hookCardClicks() {
      document.addEventListener('click', e => {
        const a = e.target.closest('#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card');
        if (!a || a.dataset.play || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !(isDetailHref(a.href) || NF.ext.known(a.href))) return;
        e.preventDefault(); Modal.open(a.href);
      });
    }


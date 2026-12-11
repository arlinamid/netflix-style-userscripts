  // nagy kezdőbetű (a műfajnevek az oldalakon kisbetűsek); a két oldal is ezt használja
  const cap = t => t ? t.charAt(0).toLocaleUpperCase('hu-HU') + t.slice(1) : t;

  /* ================= Mini-kártya (Netflix hover) – közös váz =================
     A két oldal (filmi.hu, JobbMintATv) Mini objektuma ebből készül; az oldal saját része az o paraméterben jön.
     o.use()            a mini által használt, az oldal hatókörében élő nevek (el, ICON, Modal, Trailer, Player, Watch, loadDetails, Ext).
                        Ext (NF.ext): a Máshol- és a másik oldali címek kártyáinál a TMDB-adatok és az előzetes (nincs itteni adatlap).
                        Függvény, mert a Trailer, Player és Watch később jön létre, mint a Mini.
     o.prefetch(href)   true: rámutatáskor előtölti az adatlapot és az előzetest (az oldal adatlap-címei)
     o.width(r)         a mini szélessége a kártya téglalapjából; o.top(r, W, H) a teteje (a képernyőre szorítás előtt).
                        A kártyák alakja oldalanként más (filmi: álló plakát, JobbMintATv: fekvő kép), ezért ez az oldalé.
     o.card(c)          a kártya adatai: { title, sub, mark, details, opens, resume(d) }
                          mark     kiemelt felirat (pl. É1:R2 vagy a közvetlenül lejátszható rész), a meta sor elején
                          details  van Részletek gomb; opens: a képre kattintás az adatlapot nyitja; resume(d): a lejátszás a folytatásra mutasson
     o.poster           a kártyakép álló plakát (nf-poster-mode), amíg nincs meg a TMDB-háttérkép */
  const MINI_CARDS = '#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card, #nf-modal .nf-card, #nf-vdetail .nf-card';
  function createMini(o) {
    return {
      box: null, timer: null, hideT: null, card: null,
      init() {
        if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        const { el, Trailer, loadDetails } = o.use();
        this.box = el('div', { id: 'nf-mini', hidden: '' });
        document.body.append(this.box);
        // Megbízható bezárás: minden egérmozgásnál megnézi, hogy a mutató a mini-kártyán (vagy a saját kártyáján) van-e még.
        // (Korábban egy szomszéd kártya érintése törölte a bezárást, és a mini + az előzetes nyitva maradt.)
        document.addEventListener('mousemove', e => {
          if (this.box.hidden) return;
          const inside = this.box.contains(e.target) || (this.card && this.card.contains(e.target));
          if (inside) { clearTimeout(this.hideT); this.hideT = null; } else if (!this.hideT) this.hideSoon();
        }, { passive: true });
        document.documentElement.addEventListener('mouseleave', () => this.hide()); // az egér elhagyta az ablakot
        addEventListener('blur', () => this.hide());
        document.addEventListener('mouseover', e => {
          const c = e.target.closest(MINI_CARDS);
          if (!c || c === this.card || c.closest('#nf-modal')) return; // a megnyitott adatlapon nem
          clearTimeout(this.timer);
          if (Trailer.auto()) { // előtöltés, mire a kártya megnyílik
            const X = o.use().Ext;
            if (X && X.known(c.href)) X.miniMeta(c.href);
            else if (o.prefetch(c.href)) loadDetails(c.href).then(d => { if (d && d.imdbId) Trailer.meta(d.imdbId); });
          }
          this.timer = setTimeout(() => this.show(c), 450);
        });
        document.addEventListener('mouseout', e => {
          const c = e.target.closest(MINI_CARDS); if (!c) return;
          if (this.box.contains(e.relatedTarget) || c.contains(e.relatedTarget)) return;
          clearTimeout(this.timer); // még meg sem nyílt mini: ne nyíljon meg
        });
        addEventListener('scroll', () => this.hide(), { passive: true, capture: true });
        addEventListener('resize', () => this.hide());
      },
      hideSoon() { clearTimeout(this.hideT); this.hideT = setTimeout(() => { this.hideT = null; this.hide(); }, 140); },
      hide() { if (!this.box) return; const { Player } = o.use(); clearTimeout(this.timer); clearTimeout(this.vidT); clearTimeout(this.hideT); this.hideT = null; if (Player.cur && this.box.contains(Player.cur.host)) Player.stop(); this.box.hidden = true; this.card = null; },
      show(c) {
        const html = document.documentElement;
        if (html.classList.contains('nf-modal') || html.classList.contains('nf-searching') && !c.closest('#nf-search')) return; // keresés közben csak a találatok fölött
        const r = c.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
        const { el, ICON, Modal, Trailer, Player, Watch, loadDetails } = o.use();
        this.card = c;
        const W = o.width(r), left = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2));
        const href = c.href, img = (c.querySelector('img') || {}).src || '';
        // Máshol-cím (#nfx=…) vagy a másik oldal címe: az adatok és az előzetes a TMDB-ből jönnek, az adatlap is (Modal → Ext.details);
        // a folytatás-kártya (data-play) közvetlenül indul, a képe nem az adatlapot nyitja
        const X = o.use().Ext, ext = !!X && X.known(href);
        const v = ext ? { ...o.card(c), mark: '', details: true, opens: !c.dataset.play, resume: () => false } : o.card(c), { title, sub, mark } = v;
        const play = el('a', { class: 'nf-iconbtn nf-solid-w', href, 'aria-label': 'Lejátszás', html: ICON.play });
        const ctrl = el('div', { class: 'nf-mi-ctrl' }, [play]);
        if (v.details) ctrl.append(el('button', { type: 'button', class: 'nf-iconbtn nf-mi-x', 'aria-label': 'Részletek', title: 'Részletek', html: ICON.down, onclick: () => Modal.open(href) }));
        const meta = el('div', { class: 'nf-mi-m' }), genres = el('div', { class: 'nf-mi-g' }), titleEl = el('div', { class: 'nf-mi-t', text: title });
        if (mark) meta.append(el('strong', { text: mark, style: 'color:#fff' }));
        else if (sub) meta.append(el('span', { text: sub }));
        const imgEl = el('a', { class: o.poster ? 'nf-mi-img nf-poster-mode' : 'nf-mi-img', href, 'aria-label': title, style: img ? `background-image:url("${img}")` : '' });
        if (v.opens) imgEl.addEventListener('click', e => { if (!e.ctrlKey && !e.metaKey) { e.preventDefault(); Modal.open(href); } });
        this.box.replaceChildren(imgEl, el('div', { class: 'nf-mi-body' }, [ctrl, titleEl, meta, genres]));
        this.box.style.width = W + 'px'; this.box.style.left = left + 'px';
        this.box.hidden = false;
        const H = this.box.offsetHeight;
        this.box.style.top = Math.max(8, Math.min(innerHeight - H - 8, o.top(r, W, H))) + 'px';
        // TMDB: fekvő háttérkép a kártyakép helyett, és ha lehet, az előzetes 200 ms múlva
        const media = m => {
          if (!m || this.card !== c) return;
          if (m.bd) { imgEl.style.backgroundImage = `url("${TMDB_IMG(m.bd, 'w780')}")`; imgEl.classList.remove('nf-poster-mode'); }
          if (!m.k || !Trailer.auto()) return;
          clearTimeout(this.vidT);
          this.vidT = setTimeout(() => {
            if (this.card !== c || this.box.hidden) return;
            const mute = Player.muteButton(); mute.hidden = true; imgEl.append(mute);
            const bar = el('span', { class: 'nf-mi-load', 'aria-hidden': 'true' }); imgEl.append(bar);
            Player.mount(imgEl, m.k, { onStart: () => { mute.hidden = false; bar.remove(); }, onEnd: () => { mute.remove(); bar.remove(); }, onStop: () => { mute.remove(); bar.remove(); } });
          }, 200);
        };
        if (ext) {
          if (Trailer.ready()) X.miniMeta(href).then(m => {
            if (!m || this.card !== c) return;
            media(m);
            meta.replaceChildren();
            if (sub) meta.append(el('span', { text: sub }));
            if (m.vote) meta.append(el('span', { class: 'nf-imdb', text: 'TMDB ' + m.vote }));
            if (m.tv && m.seasons) meta.append(el('span', { text: m.seasons + ' évad' })); else if (m.year) meta.append(el('span', { text: m.year }));
            genres.replaceChildren(); m.genres.slice(0, 3).forEach((g, i) => { if (i) genres.append(el('i', { text: '•' })); genres.append(cap(g)); });
          });
          return;
        }
        loadDetails(href).then(d => {
          if (!d || this.card !== c) return;
          if (v.resume(d)) { const rr = Watch.resume(d); play.href = rr ? rr.href : d.play; if (rr) play.setAttribute('aria-label', rr.label); }
          if (d.imdbId && Trailer.ready()) Trailer.meta(d.imdbId).then(media);
          meta.replaceChildren();
          if (mark) meta.append(el('strong', { text: mark, style: 'color:#fff' }));
          if (d.imdb) meta.append(el('span', { class: 'nf-imdb', text: 'IMDb ' + d.imdb }));
          if (d.age) meta.append(el('span', { class: 'nf-tag', text: d.age + '+' }));
          if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad' }));
          else if (d.year) meta.append(el('span', { text: d.year }));
          meta.append(el('span', { class: 'nf-tag', text: 'HD' }));
          if (!d.isFilm) titleEl.textContent = d.title;
          genres.replaceChildren(); d.cats.slice(0, 3).forEach((g, i) => { if (i) genres.append(el('i', { text: '•' })); genres.append(cap(g.name)); });
        });
      },
    };
  }

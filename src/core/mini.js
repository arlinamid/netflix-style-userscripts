  /* ================= Mini-kártya (Netflix hover) – közös váz =================
     A két oldal (filmi.hu, JobbMintATv) Mini objektuma ebből készül; az oldal saját része az o paraméterben jön.
     o.use()            a mini által használt, az oldal hatókörében élő nevek (el, ICON, Modal, Trailer, Player, Watch, loadDetails).
                        Függvény, mert a Trailer, Player és Watch később jön létre, mint a Mini.
     o.cards            a kártyák szelektora (ezek fölött nyílik)
     o.skip(c)          true: ennél a kártyánál ne nyíljon meg (pl. a megnyitott adatlapon)
     o.prefetch(href)   true: rámutatáskor előtölti az adatlapot és az előzetest; o.warm(imdbId) az előzetes előtöltése
     o.blocked(c)       true: most ne nyíljon meg (a nyitott adatlapon kívül)
     o.width(r)         a mini szélessége a kártya téglalapjából; o.top(r, W, H) a teteje (a képernyőre szorítás előtt)
     o.card(c)          a kártya adatai: { title, sub, mark, details, opens, resume(d) }
                          mark     kiemelt felirat (pl. É1:R2), a betöltés után a meta sor elején
                          details  van Részletek gomb; opens: a képre kattintás az adatlapot nyitja; resume(d): a lejátszás a folytatásra mutasson
     o.markFirst        a mark már a betöltés előtt is látszik (különben addig a sub)
     o.poster           a kép álló plakát (nf-poster-mode), amíg nincs háttérkép
     o.media(d, m)      előzetes és háttérkép a betöltött adatokhoz; m.img a kép, m.live() még ez a kártya látszik-e, m.play(kulcs) elindítja az előzetest
     o.seriesTitle      sorozatnál a betöltött címet írja ki
     o.genre(g)         egy műfaj felirata */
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
          const c = e.target.closest(o.cards);
          if (!c || c === this.card || o.skip(c)) return;
          clearTimeout(this.timer);
          if (Trailer.auto() && o.prefetch(c.href)) loadDetails(c.href).then(d => { if (d && d.imdbId) o.warm(d.imdbId); }); // előtöltés, mire a kártya megnyílik
          this.timer = setTimeout(() => this.show(c), 450);
        });
        document.addEventListener('mouseout', e => {
          const c = e.target.closest(o.cards); if (!c) return;
          if (this.box.contains(e.relatedTarget) || c.contains(e.relatedTarget)) return;
          clearTimeout(this.timer); // még meg sem nyílt mini: ne nyíljon meg
        });
        addEventListener('scroll', () => this.hide(), { passive: true, capture: true });
        addEventListener('resize', () => this.hide());
      },
      hideSoon() { clearTimeout(this.hideT); this.hideT = setTimeout(() => { this.hideT = null; this.hide(); }, 140); },
      hide() { if (!this.box) return; const { Player } = o.use(); clearTimeout(this.timer); clearTimeout(this.vidT); clearTimeout(this.hideT); this.hideT = null; if (Player.cur && this.box.contains(Player.cur.host)) Player.stop(); this.box.hidden = true; this.card = null; },
      show(c) {
        if (document.documentElement.classList.contains('nf-modal') || o.blocked(c)) return;
        const r = c.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
        const { el, ICON, Modal, Player, Watch, loadDetails } = o.use();
        this.card = c;
        const W = o.width(r), left = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2));
        const href = c.href, img = (c.querySelector('img') || {}).src || '';
        const v = o.card(c), { title, sub, mark } = v;
        const play = el('a', { class: 'nf-iconbtn nf-solid-w', href, 'aria-label': 'Lejátszás', html: ICON.play });
        const ctrl = el('div', { class: 'nf-mi-ctrl' }, [play]);
        if (v.details) ctrl.append(el('button', { type: 'button', class: 'nf-iconbtn nf-mi-x', 'aria-label': 'Részletek', title: 'Részletek', html: ICON.down, onclick: () => Modal.open(href) }));
        const meta = el('div', { class: 'nf-mi-m' }), genres = el('div', { class: 'nf-mi-g' }), titleEl = el('div', { class: 'nf-mi-t', text: title });
        if (o.markFirst && mark) meta.append(el('strong', { text: mark, style: 'color:#fff' }));
        else if (sub) meta.append(el('span', { text: sub }));
        const imgEl = o.poster ? el('a', { class: 'nf-mi-img nf-poster-mode', href, 'aria-label': title, style: img ? `background-image:url("${img}")` : '' })
          : el('a', { class: 'nf-mi-img', href, 'aria-label': title, style: `background-image:url("${img}")` });
        if (v.opens) imgEl.addEventListener('click', e => { if (!e.ctrlKey && !e.metaKey) { e.preventDefault(); Modal.open(href); } });
        this.box.replaceChildren(imgEl, el('div', { class: 'nf-mi-body' }, [ctrl, titleEl, meta, genres]));
        this.box.style.width = W + 'px'; this.box.style.left = left + 'px';
        this.box.hidden = false;
        const H = this.box.offsetHeight;
        this.box.style.top = Math.max(8, Math.min(innerHeight - H - 8, o.top(r, W, H))) + 'px';
        loadDetails(href).then(d => {
          if (!d || this.card !== c) return;
          if (v.resume(d)) { const rr = Watch.resume(d); play.href = rr ? rr.href : d.play; if (rr) play.setAttribute('aria-label', rr.label); }
          o.media(d, {
            img: imgEl,
            live: () => this.card === c,
            play: k => {
              clearTimeout(this.vidT);
              this.vidT = setTimeout(() => {
                if (this.card !== c || this.box.hidden) return;
                const mute = Player.muteButton(); mute.hidden = true; imgEl.append(mute);
                const bar = el('span', { class: 'nf-mi-load', 'aria-hidden': 'true' }); imgEl.append(bar);
                Player.mount(imgEl, k, { onStart: () => { mute.hidden = false; bar.remove(); }, onEnd: () => { mute.remove(); bar.remove(); }, onStop: () => { mute.remove(); bar.remove(); } });
              }, 200);
            },
          });
          meta.replaceChildren();
          if (mark) meta.append(el('strong', { text: mark, style: 'color:#fff' }));
          if (d.imdb) meta.append(el('span', { class: 'nf-imdb', text: 'IMDb ' + d.imdb }));
          if (d.age) meta.append(el('span', { class: 'nf-tag', text: d.age + '+' }));
          if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad' }));
          else if (d.year) meta.append(el('span', { text: d.year }));
          meta.append(el('span', { class: 'nf-tag', text: 'HD' }));
          if (o.seriesTitle && !d.isFilm) titleEl.textContent = d.title;
          genres.replaceChildren(); d.cats.slice(0, 3).forEach((g, i) => { if (i) genres.append(el('i', { text: '•' })); genres.append(o.genre(g)); });
        });
      },
    };
  }

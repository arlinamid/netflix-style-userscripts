    /* ================= Mini-kártya (Netflix hover) – a közös váz: src/core/mini.js ================= */
    const Mini = createMini({
      use: () => ({ el, ICON, Modal, Trailer, Player, Watch, loadDetails }),
      cards: CARD_SEL,
      skip: c => !!c.closest('#nf-modal'),
      prefetch: isVideoHref,
      warm: id => Trailer.meta(id),
      blocked: c => document.documentElement.classList.contains('nf-searching') && !c.closest('#nf-search'),
      width: r => Math.round(Math.max(r.width * 2.1, 320)),
      top: (r, W, H) => r.top + r.height / 2 - H / 2,
      card(c) {
        const sub = (c.getAttribute('aria-label') || '').split(', ').slice(1).join(', ');
        const direct = !!c.dataset.play; // közvetlen lejátszás (pl. egy rész): nincs adatlap-nyitás és folytatás
        return { title: (c.querySelector('.nf-ct span') || {}).textContent || '', sub, mark: direct && sub ? sub : '', details: true, opens: !direct, resume: () => !direct };
      },
      markFirst: false,
      poster: true,
      media(d, m) {
        if (d.imdbId && Trailer.ready()) Trailer.meta(d.imdbId).then(t => {
          if (!t || !m.live()) return;
          if (t.bd) { m.img.style.backgroundImage = `url("${TMDB_IMG(t.bd, 'w780')}")`; m.img.classList.remove('nf-poster-mode'); }
          if (!t.k || !Trailer.auto()) return;
          m.play(t.k);
        });
      },
      seriesTitle: true,
      genre: g => cap(g.name),
    });


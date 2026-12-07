    /* ================= Mini-kártya (Netflix hover) – a közös váz: src/core/mini.js ================= */
    const Mini = createMini({
      use: () => ({ el, ICON, Modal, Trailer, Player, Watch, loadDetails }),
      cards: '#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card',
      skip: () => false,
      prefetch: isDetailHref,
      warm: id => Trailer.find(id),
      blocked: () => false,
      width: r => Math.round(r.width * 1.5),
      top: (r, W) => r.top - (W * 9 / 16 - r.height) / 2 - 6,
      card(c) {
        const ep = c.href.match(/\/(\d+)_evad\/(\d+)_resz/), detail = isDetailHref(c.href);
        return {
          title: c.querySelector('.nf-ct') ? c.querySelector('.nf-ct').firstChild.textContent : '',
          sub: (c.getAttribute('aria-label') || '').split(', ').slice(1).join(', '),
          mark: ep ? `É${ep[1]}:R${ep[2]}` : '', details: detail, opens: detail, resume: d => d.play && detail,
        };
      },
      markFirst: true,
      poster: false,
      media(d, m) {
        if (Trailer.auto() && d.imdbId) Trailer.find(d.imdbId).then(k => { if (k && m.live()) m.play(k); });
      },
      seriesTitle: false,
      genre: g => g.name,
    });


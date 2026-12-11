    /* ================= Mini-kártya (Netflix hover) – a közös váz: src/core/mini.js ================= */
    const Mini = createMini({
      use: () => ({ el, ICON, Modal, Trailer, Player, Watch, loadDetails, Ext: NF.ext }),
      prefetch: isDetailHref,
      width: r => Math.round(r.width * 1.5), // fekvő kép: a mini kép része a kártya fölé nagyít
      top: (r, W) => r.top - (W * 9 / 16 - r.height) / 2 - 6,
      card(c) {
        const ep = c.href.match(/\/(\d+)_evad\/(\d+)_resz/), detail = isDetailHref(c.href);
        return {
          title: c.querySelector('.nf-ct') ? c.querySelector('.nf-ct').firstChild.textContent : '',
          sub: (c.getAttribute('aria-label') || '').split(', ').slice(1).join(', '),
          mark: ep ? `É${ep[1]}:R${ep[2]}` : '', details: detail, opens: detail, resume: d => d.play && detail,
        };
      },
      poster: false,
    });


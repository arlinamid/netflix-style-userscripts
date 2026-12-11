    /* ================= Mini-kártya (Netflix hover) – a közös váz: src/core/mini.js ================= */
    const Mini = createMini({
      use: () => ({ el, ICON, Modal, Trailer, Player, Watch, loadDetails, Ext: NF.ext }),
      prefetch: isVideoHref,
      width: r => Math.round(Math.max(r.width * 2.1, 320)), // álló plakát: a mini jóval szélesebb a kártyánál
      top: (r, W, H) => r.top + r.height / 2 - H / 2,
      card(c) {
        const sub = (c.getAttribute('aria-label') || '').split(', ').slice(1).join(', ');
        const direct = !!c.dataset.play; // közvetlen lejátszás (pl. egy rész): nincs adatlap-nyitás és folytatás
        return { title: (c.querySelector('.nf-ct span') || {}).textContent || '', sub, mark: direct && sub ? sub : '', details: true, opens: !direct, resume: () => !direct };
      },
      poster: true,
    });


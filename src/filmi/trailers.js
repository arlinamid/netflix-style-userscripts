    /* ================= Előzetesek + háttérképek: TMDB → YouTube – a közös váz: src/core/trailers.js ================= */
    const Trailer = createTrailer({ get: GMget, set: GMset, cfg: CFG, toast, nf: NF });

    const Player = createYtPlayer({ el, ICON, $$, get: GMget, set: GMset, anchor: ':scope > .nf-mute, :scope > .nf-d-hero-in, :scope > .nf-hero-content, :scope > .nf-mi-load' });
    addEventListener('message', e => Player.onMessage(e));
    document.addEventListener('visibilitychange', () => { if (document.hidden) Player.stop(); });


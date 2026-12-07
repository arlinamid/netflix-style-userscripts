    /* ================= Előzetesek + háttérképek: TMDB → YouTube – a közös váz: src/core/trailers.js ================= */
    const GMget = (k, d) => { try { return typeof GM_getValue === 'function' ? GM_getValue(k, d) : store.get(k, d); } catch (e) { return d; } };
    const GMset = (k, v) => { try { if (typeof GM_setValue === 'function') GM_setValue(k, v); else store.set(k, v); } catch (e) {} };
    const Trailer = createTrailer({ get: GMget, set: GMset, cfg: CFG, toast, nf: NF });

    const Player = createYtPlayer({ el, ICON, $$, get: GMget, set: GMset, anchor: ':scope > .nf-mute, :scope > .nf-d-hero-in, :scope > .nf-hero-content' });
    addEventListener('message', e => Player.onMessage(e));
    document.addEventListener('visibilitychange', () => { if (document.hidden) Player.stop(); });


    /* ================= Előzetesek: TMDB → YouTube – a közös váz: src/core/trailers.js ================= */
    const GMget = (k, d) => { try { return typeof GM_getValue === 'function' ? GM_getValue(k, d) : store.get(k, d); } catch (e) { return d; } };
    const GMset = (k, v) => { try { if (typeof GM_setValue === 'function') GM_setValue(k, v); else store.set(k, v); } catch (e) {} };
    const Trailer = createTrailer({
      get: GMget, set: GMset, cfg: CFG, toast, nf: NF,
      methods: {
        // a YouTube-kulcs vagy null
        find(imdbId) {
          if (!this.ready() || !imdbId) return Promise.resolve(null);
          const hit = this.hit(imdbId); if (hit) return Promise.resolve(hit.k);
          return this.once(imdbId, async () => {
            const f = await this.req(`/find/${imdbId}?external_source=imdb_id`);
            const tv = (f.tv_results || [])[0], mv = (f.movie_results || [])[0];
            const t = tv ? ['tv', tv.id] : mv ? ['movie', mv.id] : null;
            return this.save(imdbId, { k: t ? await this.videoKey(t) : null }, 800).k;
          });
        },
      },
    });

    const Player = createYtPlayer({ el, ICON, $$, get: GMget, set: GMset, anchor: ':scope > .nf-mute, :scope > .nf-d-hero-in, :scope > .nf-hero-content' });
    addEventListener('message', e => Player.onMessage(e));
    document.addEventListener('visibilitychange', () => { if (document.hidden) Player.stop(); });


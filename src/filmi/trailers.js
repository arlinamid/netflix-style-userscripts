    /* ================= Előzetesek + háttérképek: TMDB → YouTube – a közös váz: src/core/trailers.js ================= */
    const Trailer = createTrailer({
      get: GMget, set: GMset, cfg: CFG, toast, nf: NF,
      methods: {
        cached(imdbId) {
          if (!imdbId || !this.ready()) return null;
          return this.hit(imdbId);
        },
        // { k: YouTube-kulcs vagy null, bd: háttérkép útvonala vagy null }
        meta(imdbId) {
          if (!this.ready() || !imdbId) return Promise.resolve(null);
          const hit = this.cached(imdbId); if (hit) return Promise.resolve(hit);
          return this.once(imdbId, async () => {
            const f = await this.req(`/find/${imdbId}?external_source=imdb_id`);
            const tv = (f.tv_results || [])[0], mv = (f.movie_results || [])[0], ep = (f.tv_episode_results || [])[0];
            let t = tv ? ['tv', tv.id] : mv ? ['movie', mv.id] : ep ? ['tv', ep.show_id] : null;
            let key = null, bd = (tv || mv || {}).backdrop_path || null;
            if (t) {
              key = await this.videoKey(t);
              if (!bd && ep) { try { const s = await this.req(`/tv/${ep.show_id}`); bd = s.backdrop_path || null; } catch (e) {} }
            }
            return this.save(imdbId, { k: key, bd }, 900);
          });
        },
      },
    });

    const Player = createYtPlayer({ el, ICON, $$, get: GMget, set: GMset, anchor: ':scope > .nf-mute, :scope > .nf-d-hero-in, :scope > .nf-hero-content, :scope > .nf-mi-load' });
    addEventListener('message', e => Player.onMessage(e));
    document.addEventListener('visibilitychange', () => { if (document.hidden) Player.stop(); });


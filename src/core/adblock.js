  /* ================= Reklámszűrő (közös a két oldalon és a beágyazott lejátszókban) =================
     A Beállítások „Reklámszűrő” része. Az értékek a szkript közös tárolójában vannak (nf-ab), oldal-előtag nélkül, mert a
     beágyazott lejátszókban (videa.hu, ok.ru, …) futó lejátszó-ügynök is ezt olvassa, még a tárolás modul előtt.
     Minden szűrő alapból be van kapcsolva. */
  const AdBlock = (() => {
    const KEY = 'nf-ab';
    const GROUPS = [
      { id: 'player', title: 'Beágyazott lejátszók', note: 'videa, ok.ru, Indavideo, YouTube, VK Videó és az online források' },
      { id: 'site', title: 'Oldalak', note: 'filmi.hu és JobbMintATv' },
    ];
    const ITEMS = [
      { id: 'popups', group: 'player', label: 'Felugró ablakok és új lapok tiltása', desc: 'A lejátszó nem nyithat új ablakot vagy lapot: se reklámot, se megosztást, se „Megnyitás a videa.hu-n” oldalt.' },
      { id: 'stay', group: 'player', label: 'Maradj az oldalon', desc: 'A videóra koppintva nem visz át a videa.hu-ra (a koppintás elindítja vagy megállítja a videót), a logó sem, és a videó végén sem ugrik át egy ajánlott videára.' },
      { id: 'scripts', group: 'player', label: 'Reklámszkriptek tiltása', desc: 'Az online forrásoknál (111movies, VidLink, Vidsrc, …) a lejátszó reklámszkriptje nem fut le.' },
      { id: 'preroll', group: 'site', label: 'Lejátszó előtti reklám átugrása (filmi.hu)', desc: 'A film lejátszója rögtön betölt. Ha támogatni szeretnéd az oldalt, kapcsold ki.' },
      { id: 'banners', group: 'site', label: 'Reklámhelyek elrejtése', desc: 'A bannerek helye eltűnik az oldalakról.' },
    ];
    const raw = (k, d) => { try { return typeof GM_getValue === 'function' ? GM_getValue(k, d) : d; } catch (e) { return d; } };
    const read = () => { const v = raw(KEY, null); return v && typeof v === 'object' ? v : {}; };
    function on(id) {
      const v = read()[id];
      if (v !== undefined) return v !== false;
      if (id === 'preroll') return raw('filmi:nf-skipad', true) !== false; // a korábbi, csak filmi.hu-s kapcsoló
      return true;
    }
    function set(id, value) {
      const o = read(); o[id] = !!value;
      try { if (typeof GM_setValue === 'function') GM_setValue(KEY, o); } catch (e) {}
      if (id === 'preroll') { try { if (typeof GM_setValue === 'function') GM_setValue('filmi:nf-skipad', !!value); } catch (e) {} }
    }
    // A felső oldalon (filmi.hu / JobbMintATv): egy beágyazott lejátszó nem irányíthatja át az egész lapot a saját oldalára
    // (a videa lejátszója pl. a videó végén vagy koppintásra a parent.location-t állítja). A Navigation API-val, ahol van;
    // a saját kattintásaid (userInitiated) és a lap saját átirányításai nem érintettek.
    const PLAYER_HOST = /(^|\.)(videa\.hu|ok\.ru|indavideo\.hu|videopark\.top|youtube\.com|vkvideo\.ru|vk\.com|vk\.ru)$/;
    let topGuarded = false;
    function guardTop() {
      if (topGuarded || window.top !== window || !on('stay') || !window.navigation || typeof window.navigation.addEventListener !== 'function') return;
      topGuarded = true;
      window.navigation.addEventListener('navigate', e => {
        try {
          if (!e.cancelable || e.userInitiated || e.hashChange || e.navigationType === 'traverse') return;
          if (PLAYER_HOST.test(new URL(e.destination.url).hostname)) e.preventDefault();
        } catch (x) {}
      });
    }
    return { GROUPS, ITEMS, on, set, guardTop };
  })();

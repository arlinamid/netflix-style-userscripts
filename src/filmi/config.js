

    /* ================= Beállítások ================= */
    const CFG = {
      hideAds: true,        // banner-reklámhelyek elrejtése (csak CSS)
      skipPreroll: true,    // a lejátszó előtti reklám átugrása: rögtön a film tölt be (a Tampermonkey menüből ki/bekapcsolható)
      hero: true,           // forgó kiemelt sáv
      heroCount: 6,
      heroInterval: 9000,
      accent: '#e50914',
      trailers: true,       // hivatalos előzetesek (TMDB → YouTube); a Tampermonkey menüből is ki/bekapcsolható
      trailerDelay: 2500,   // ms – ennyi után vált a kép előzetesre a hero-ban
      gridBatch: 30,        // a rácsnézet ennyi találatot tölt be egyszerre
    };

    // Műfajok (a filmi.hu kategória-azonosítói; filmeknél /category/ID, sorozatoknál /series/ID)
    const GENRES = [[56, 'Karácsonyi'], [28, 'Akció'], [27, 'Vígjáték'], [36, 'Dráma'], [37, 'Thriller'], [32, 'Horror'], [31, 'Romantikus'], [33, 'Sci-fi'],
      [29, 'Kaland'], [34, 'Bűnügyi'], [43, 'Fantasy'], [38, 'Családi'], [39, 'Animáció'], [42, 'Misztikus'], [41, 'Történelmi'], [35, 'Háborús'],
      [40, 'Életrajzi'], [46, 'Western'], [45, 'Sport'], [44, 'Zene'], [49, 'Musical'], [48, 'Anime'], [47, 'Dokumentum'], [57, 'Török'], [55, 'Feliratos']];
    const genreName = id => (GENRES.find(g => g[0] === +id) || [0, 'Kategória ' + id])[1];
    const XMAS = new Date().getMonth() >= 10; // november–december: a karácsonyi filmek előre kerülnek

    /* ================= Útvonal ================= */
    const P = location.pathname.replace(/\/+$/, '') || '/';
    const Q = new URLSearchParams(location.search);
    const ROUTE = P === '/' && Q.has('search') ? 'search'
      : P === '/' && !Q.has('p') ? 'home'
      : /^\/video\/\d+/.test(P) ? 'video'
      : (/^\/(sorozatok|online-filmek)$/.test(P) || /^\/(category|series)\/\d+$/.test(P) || /^\/videos\/\d{4}$/.test(P) || (P === '/' && Q.has('p'))) ? 'browse'
      : 'other';
    const addRootCls = () => { if (!document.documentElement) return false; document.documentElement.classList.add('nf-r-' + ROUTE, 'nf-hide'); return true; };
    if (!addRootCls()) { const mo = new MutationObserver(() => { if (addRootCls()) mo.disconnect(); }); mo.observe(document, { childList: true }); }

    const SKIP_AD = CFG.skipPreroll && (() => { try { return typeof GM_getValue !== 'function' || GM_getValue('nf-skipad', true) !== false; } catch (e) { return true; } })();


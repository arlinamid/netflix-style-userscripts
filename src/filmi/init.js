    /* ================= Indítás ================= */
    function init() {
      try {
        buildHeader();
        if (ROUTE === 'home' && !buildHome()) document.documentElement.classList.remove('nf-r-home');
        buildBrowse();
        if (ROUTE === 'video') skipPreroll();
        const vd = buildVideoPage();
        if (vd) trackPlayer(vd);
        document.documentElement.classList.add('nf-built');
        let lastHash = location.hash;
        addEventListener('hashchange', () => {
          if (ROUTE !== 'browse' || !$('#nf-browse') || location.hash === lastHash) return;
          const relevant = h => /^#racs/.test(h) || h === '';
          if (!relevant(location.hash) && !relevant(lastHash)) return;
          if (/^#(q=|reszletek)/.test(location.hash) || /^#(q=|reszletek)/.test(lastHash)) { lastHash = location.hash; return; }
          lastHash = location.hash;
          Player.stop(); Mini.hide(); $('#nf-browse').remove(); document.documentElement.classList.remove('nf-browse'); buildBrowse(); scrollTo(0, 0);
        });
        Mini.init();
        hookCardClicks();
        setupTrailers();
        if (location.hash === '#reszletek') history.replaceState(history.state, '', location.pathname + location.search);
      } catch (e) {
        console.error('[filmi-netflix]', e);
        document.documentElement.classList.remove('nf-r-home', 'nf-browse');
      } finally {
        document.documentElement.classList.remove('nf-hide');
      }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

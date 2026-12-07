    /* ================= Indítás ================= */
    function init() {
      if ($('#sorozat_adatlap')) document.documentElement.classList.add('nf-series');
      buildHeader();
      if (buildHome()) buildHero();
      buildSeriesPage();
      buildBrowse();
      let gridHash = location.hash === '#racs';
      addEventListener('hashchange', () => {
        const g = location.hash === '#racs'; if (g === gridHash || !$('#nf-browse')) return;
        gridHash = g; Player.stop(); $('#nf-browse').remove(); document.documentElement.classList.remove('nf-browse'); buildBrowse(); scrollTo(0, 0);
      });
      buildLayout();
      buildPlayer();
      trackPlayer();
      Mini.init();
      hookCardClicks();
      setupTrailers();
      if (location.hash === '#reszletek') history.replaceState(history.state, '', location.pathname + location.search);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

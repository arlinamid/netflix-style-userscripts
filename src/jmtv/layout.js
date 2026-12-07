    /* ================= Adatlap oldal ================= */
    function buildSeriesPage() {
      if (!$('#sorozat_adatlap') || $('#main .nf-detail')) return;
      const d = parseDetails(document, location.href); if (!d) return;
      document.title = d.title + ' · JobbMintATv';
      $('#main').prepend(renderDetail(d, { page: true, currentHref: location.href }));
    }

    /* ================= Belső oldalak elrendezése ================= */
    function buildLayout() {
      const main = $('#main'), news = $('#hirek'), side = $('#sorozatok-menu-leugro');
      if (!main || $('#nf-layout') || document.documentElement.classList.contains('nf-home') || document.documentElement.classList.contains('nf-series')) return;
      const lay = el('div', { id: 'nf-layout' }); main.before(lay);
      if (side && getComputedStyle(side).display !== 'none') lay.append(side);
      lay.append(main); if (news) lay.append(news);
      $$('#hirek>.box').forEach(b => { if (!b.textContent.trim() && !b.querySelector('img')) b.style.display = 'none'; });
      const check = () => lay.classList.toggle('nf-noside', !(lay.contains(side) && getComputedStyle(side).display !== 'none'));
      check(); addEventListener('resize', check);
      setTimeout(() => dispatchEvent(new Event('resize')), 50);
    }


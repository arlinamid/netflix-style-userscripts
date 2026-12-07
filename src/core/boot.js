  const MOBILE = false; // a mobil változatban (netflix-style.mobile.user.js, a tools/build.js állítja elő) true
  // ha az asztali és a mobil változat is telepítve van, csak az elsőként induló fut (különben minden kétszer épülne fel)
  if (document.documentElement.hasAttribute('data-nf-run')) return;
  document.documentElement.setAttribute('data-nf-run', MOBILE ? 'mobil' : 'asztali');
  const FILMI_RE = /(^|\.)filmi\.hu$/, JMTV_RE = /(^|\.)jobbmintatv\.pro$/, ANC_RE = /filmi\.hu|jobbmintatv\.pro/;
  let SITE = FILMI_RE.test(location.hostname) ? 'filmi' : JMTV_RE.test(location.hostname) ? 'jmtv' : null;

  /* ================= Átirányítás a videa.hu-ra (beágyazás letiltva) =================
     Ha a feltöltő letiltotta a beágyazást, a videó csak a saját videa.hu-s oldalán indul. A filmi.hu / JobbMintATv lejátszója
     ilyenkor átvezet oda, és a cím # részében átadja, mi ez a rész (cím, évad/rész, következő rész, előzmény-kulcs).
     Ezen a videa.hu-s oldalon a szkript csak akkor csinál bármit, ha így érkeztél. */
  const HAND = (() => {
    if (SITE || !/(^|\.)videa\.hu$/.test(location.hostname) || window.top !== window || !/^\/videok\//.test(location.pathname)) return null;
    const okUrl = (u, site) => { try { const x = new URL(u); return x.protocol === 'https:' && (site === 'filmi' ? FILMI_RE : JMTV_RE).test(x.hostname) ? x.href : ''; } catch (e) { return ''; } };
    const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
    let raw = null;
    const m = location.hash.match(/(?:^#|&)nf=([^&]+)/);
    if (m) { try { raw = decodeURIComponent(m[1]); sessionStorage.setItem('nf-hand:' + location.pathname, raw); } catch (e) {}
      try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {} }
    else { try { raw = sessionStorage.getItem('nf-hand:' + location.pathname); } catch (e) {} }
    let p = null; try { p = JSON.parse(raw || 'null'); } catch (e) {}
    if (!p || (p.site !== 'filmi' && p.site !== 'jmtv')) return null;
    const back = okUrl(p.back, p.site); if (!back) return null;
    const ep = x => x && +x.s > 0 && +x.e >= 0 ? { s: +x.s | 0, e: +x.e | 0 } : null;
    return { site: p.site, back, slug: str(p.slug, 200), href: okUrl(p.href, p.site), title: str(p.title, 200) || 'Vissza', next: okUrl(p.next, p.site),
      nextEp: ep(p.nextEp), s: +p.s | 0, e: +p.e | 0, isFilm: !!p.isFilm, imdb: /^tt\d{5,10}$/.test(p.imdb || '') ? p.imdb : '', t: Math.max(0, +p.t || 0), win: !!p.win };
  })();
  if (HAND) SITE = HAND.site;


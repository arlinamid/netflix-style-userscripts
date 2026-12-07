  /* ================= Mobil réteg (csak a netflix-style.mobile.user.js-ben) =================
     A tools/build-mobile.js teszi a fő szkript /* @mobile-layer *\/ sora helyére. Ugyanaz a felület, telefonra igazítva:
     alsó menüsor, kisebb fejléc és kiemelt sáv, húzható sorok, teljes képernyős adatlap és beállítások, alulról nyíló
     menük, a lejátszó ritkábban kellő gombjai egy „Továbbiak” lapon. Kevesebb szöveg: a leírások rövidebbek, a
     billentyű-tippek és a nézettség eltűnnek. */
  const NfMobile = (() => {
    const R = 'html[data-nf-mob]';
    const ICO = {
      home: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z',
      tv: 'M3 6h18v12H3zM8 21h8M12 18v3',
      film: 'M4 4h16v16H4zM8 4v16M16 4v16M4 9h4M4 15h4M16 9h4M16 15h4',
      search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',
      more: 'M4 6h16M4 12h16M4 18h16',
      dots: 'M5 12h.01M12 12h.01M19 12h.01',
      gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
      user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
      link: 'M9 18l6-6-6-6',
      pip: 'M3 5h18v14H3zM12 12h7v5h-7z',
    };
    const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
    // a lejátszó eszköztárának gombjai: ezek maradnak kint, a többi a „Továbbiak” lapra kerül (a mozi mód telefonon nem kell)
    const KEEP = ['prev', 'next', 'episodes', 'cc'], SHEET = ['details', 'random', 'auto', 'sleep', 'pip', 'upload'];
    const CSS = `
${R}{-webkit-text-size-adjust:100%;text-size-adjust:100%;--nf-head:56px;--nf-pad:16px;--nfmb-tab:58px;--nfmb-safe:env(safe-area-inset-bottom,0px)}
${R} *{-webkit-tap-highlight-color:transparent}
${R} body{padding-bottom:calc(var(--nfmb-tab) + var(--nfmb-safe))!important}
/* ---- fejléc: logó + kereső; a menü és a fogaskerék az alsó sávba költözik ---- */
${R} #nf-head,${R} #header{gap:8px!important;padding:0 12px!important;padding-top:env(safe-area-inset-top,0px)!important}
${R} #nf-head .nf-nav,${R} #nf-head .nf-gear,${R} #nf-head .nf-acc,${R} #header .nf-nav,${R} #header .nf-gear,${R} #header>a.info:not(:first-child),${R} #header #szamol,${R} #header #szamolvid{display:none!important}
${R} .nf-logo{margin-right:4px!important}${R} .nf-logo img{height:26px!important}${R} .nf-logo b{font-size:21px!important}
${R} #header>a.info:first-child{margin-right:0!important;padding:4px 4px 4px 0!important;flex:0 0 auto}
${R} #header>a.info:first-child img{height:26px!important;width:auto!important;max-width:100%}
${R} #header #logo{font-size:19px!important;white-space:nowrap}
${R} #nf-search-form{flex:1 1 auto!important;width:auto!important;min-width:0!important;height:40px!important;margin:0 0 0 auto!important}
${R} #nf-search-form #nf-q{font-size:16px!important;padding-left:40px!important}/* 16px alatt az iOS ránagyít a mezőre */
${R} #nf-search-form>svg{left:12px!important}
${R} #nf-search{padding:14px var(--nf-pad) calc(var(--nfmb-tab) + 40px)!important}
${R} .nf-chips{flex-wrap:nowrap!important;overflow-x:auto;scrollbar-width:none;margin-right:calc(-1 * var(--nf-pad))}${R} .nf-chips::-webkit-scrollbar{display:none}
${R} .nf-chip{flex:0 0 auto}
/* ---- alsó menüsor ---- */
#nfmb-tabs{position:fixed;left:0;right:0;bottom:0;z-index:1200;display:flex;height:calc(var(--nfmb-tab) + var(--nfmb-safe));padding:0 4px var(--nfmb-safe);box-sizing:border-box;
  background:rgba(18,18,18,.96);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-top:1px solid rgba(255,255,255,.08);font-family:Inter,system-ui,sans-serif}
#nfmb-tabs>a,#nfmb-tabs>button{all:unset;box-sizing:border-box;flex:1 1 0;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;color:#a3a3a3;font:600 10.5px/1.1 Inter,system-ui,sans-serif;cursor:pointer;text-align:center}
#nfmb-tabs svg{width:23px;height:23px}
#nfmb-tabs [aria-current="page"],#nfmb-tabs [aria-expanded="true"]{color:#fff}
${R}.nf-searching #nfmb-tabs [aria-current="page"]{color:#a3a3a3}${R}.nf-searching #nfmb-tabs .nfmb-q{color:#fff}/* keresés közben a Keresés fül az aktív */
#nfmb-tabs>:active{opacity:.6}
#nfmb-tabs span{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
${R}[data-nfmb-kb] #nfmb-tabs,${R}.nfx-open #nfmb-tabs,${R}.nf-mk-open #nfmb-tabs,${R}[data-nfmb-full] #nfmb-tabs{display:none}
${R}[data-nfmb-kb] body{padding-bottom:0!important}
/* ---- saját alsó lap (Továbbiak, a lejátszó további gombjai) ---- */
.nfmb-back{position:fixed;inset:0;z-index:2147483640;background:rgba(0,0,0,.55);animation:nfmbFade .18s}
.nfmb-sheet{position:fixed;left:0;right:0;bottom:0;z-index:2147483641;max-height:78vh;overflow:auto;box-sizing:border-box;padding:8px 0 calc(12px + var(--nfmb-safe,0px));
  background:#1f1f1f;color:#fff;border-radius:16px 16px 0 0;box-shadow:0 -10px 40px rgba(0,0,0,.6);font:500 16px Inter,system-ui,sans-serif;animation:nfmbUp .22s cubic-bezier(.2,.8,.2,1)}
.nfmb-sheet::before{content:"";display:block;width:40px;height:4px;margin:2px auto 8px;border-radius:2px;background:#555}
.nfmb-sheet h4{margin:4px 20px 8px!important;font:700 12px Inter,system-ui,sans-serif!important;letter-spacing:.08em;text-transform:uppercase;color:#8c8c8c!important;padding:0!important;background:none!important;border:0!important}
.nfmb-sheet a,.nfmb-sheet button{all:unset;box-sizing:border-box;display:flex;align-items:center;gap:16px;width:100%;min-height:52px;padding:0 20px;color:#fff;cursor:pointer}
.nfmb-sheet a:active,.nfmb-sheet button:active{background:#333}
.nfmb-sheet svg{width:22px;height:22px;flex:0 0 auto;color:#bdbdbd}
.nfmb-sheet small{margin-left:auto;font-size:13px;color:#8c8c8c;white-space:nowrap}
.nfmb-sheet [aria-pressed="true"] small{color:#46d369}
.nfmb-sheet [aria-current="page"]{font-weight:700}
.nfmb-sheet hr{border:0;border-top:1px solid #333;margin:6px 0}
@keyframes nfmbUp{from{transform:translateY(100%)}to{transform:none}}@keyframes nfmbFade{from{opacity:0}to{opacity:1}}
/* ---- a menük (évad, forrás, felirat) alulról nyíló lapként ---- */
${R} .nfs-menu,${R} .nfm-menu,${R} .nfm-pop{left:0!important;right:0!important;top:auto!important;bottom:0!important;width:auto!important;min-width:0!important;max-width:none!important;
  max-height:72vh!important;border-radius:16px 16px 0 0!important;border:0!important;padding-bottom:calc(12px + var(--nfmb-safe))!important;box-shadow:0 0 0 100vmax rgba(0,0,0,.55)!important;animation:nfmbUp .22s cubic-bezier(.2,.8,.2,1)!important}
${R} .nfs-opt,${R} .nfm-mi{min-height:48px!important;display:flex!important;align-items:center}
${R} .nfm-pop{overflow-x:hidden!important}${R} .nfm-pop .nfm-row{flex-wrap:wrap!important}
${R} .nfm-pop input,${R} .nfm-pop select,${R} input[type=search],${R} input[type=text]{font-size:16px!important}
/* ---- kiemelt sáv: kisebb, leírás és pöttyök nélkül (húzással lapozható); előzetes nem indul magától ---- */
${R} #nf-hero{height:min(70vh,560px)!important;min-height:420px}
${R} #nf-hero~#nf-rows{margin-top:-18px!important}/* a sorok ne takarják a kiemelt sáv gombjait */
${R} #nf-hero.nf-hero-inset{margin:6px var(--nf-pad) 22px!important;height:min(58vh,460px)!important;min-height:340px}
${R} .nf-hero-content,${R} #nf-hero.nf-hero-inset .nf-hero-content{left:var(--nf-pad)!important;right:var(--nf-pad)!important;bottom:28px!important;max-width:none!important}
${R} #nf-hero.nf-hero-inset .nf-hero-content{left:18px!important;right:18px!important;bottom:20px!important}
${R} .nf-hero-title{font-size:clamp(26px,8.5vw,38px)!important;line-height:1.05!important}
${R} .nf-hero-title img{max-height:96px!important;max-width:78%!important}
${R} .nf-hero-desc,${R} .nf-hero-dots,${R} .nf-hero-poster,${R} .nf-hero-kicker{display:none!important}
${R} .nf-hero-meta{font-size:13px!important;flex-wrap:wrap}
${R} .nf-hero-actions{display:flex!important;gap:10px!important;margin-top:14px!important}
${R} .nf-hero-actions .nf-btn{flex:1 1 0;justify-content:center;min-height:44px;padding:0 12px!important;font-size:16px!important}
${R} .nf-mute{right:var(--nf-pad)!important;top:calc(var(--nf-head) + 10px)!important;bottom:auto!important}
/* ---- sorok: ujjal húzhatók, a következő kártya kilóg (nincs nyíl, nincs hover-nagyítás) ---- */
${R} .nf-arrow{display:none!important}
${R} .nf-row{--n:3.3!important;margin-bottom:22px!important}${R} .nf-row.nf-top{--n:2.3!important}
${SITE === 'jmtv' ? R + ' .nf-row:not(.nf-top){--n:2.2!important}' : ''}/* a JobbMintATv kártyái fekvők */
${R} .nf-track{padding:8px var(--nf-pad)!important;margin:0!important;scroll-snap-type:x proximity!important;scroll-behavior:auto!important;overscroll-behavior-x:contain}
${R} .nf-row-title{font-size:17px!important}
${R} .nf-card:hover,${R} .nf-card:focus-within{transform:none!important}
${R} .nf-detail .nf-row{--n:2.3!important}
/* ---- adatlap: teljes képernyő ---- */
${R} #nf-modal{padding:0!important;align-items:stretch!important}
${R} #nf-modal .nf-detail{width:100%!important;min-height:100%;border-radius:0!important;animation:nfmbUp .25s cubic-bezier(.2,.8,.2,1)!important}
${R} #nf-modal .nf-close{position:fixed!important;top:calc(10px + env(safe-area-inset-top,0px))!important;right:10px!important;z-index:40;width:40px!important;height:40px!important;background:rgba(0,0,0,.7)!important}
${R} .nf-d-hero{aspect-ratio:auto!important;min-height:min(62vh,380px)!important}
${R} .nf-d-hero .nf-mute,${R} .nf-d-hero .nf-replay{top:calc(10px + env(safe-area-inset-top,0px))!important;left:10px!important;right:auto!important;bottom:auto!important}
${R} .nf-d-hero .nf-replay{left:60px!important}
${R} .nf-d-hero-in{left:var(--nf-pad)!important;right:var(--nf-pad)!important;bottom:16px!important}
${R} .nf-d-title{font-size:clamp(24px,7.5vw,34px)!important}
${R} .nf-d-actions{flex-wrap:wrap;gap:10px!important}
${R} .nf-d-actions .nf-btn-play{flex:1 1 100%;justify-content:center;min-height:46px}
${R} .nf-d-body,${R} .nf-d-head,${R} .nf-d-eps{padding-left:var(--nf-pad)!important;padding-right:var(--nf-pad)!important}
${R} .nf-d-desc{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden;cursor:pointer}
${R} .nf-d-desc.nfmb-open{display:block;-webkit-line-clamp:unset}
${R} .nf-ep-th{width:120px!important;flex:0 0 120px!important}
${R} .nf-epi{gap:12px!important}
${R} .nf-cast{scroll-snap-type:x proximity}
/* ---- beállítások: teljes képernyő ---- */
${R} #nf-settings{padding:0!important;align-items:stretch!important}
${R} .nf-set{width:100%!important;min-height:100%;border-radius:0!important;padding:calc(22px + env(safe-area-inset-top,0px)) 18px calc(30px + var(--nfmb-safe))!important;box-shadow:none!important}
${R} .nf-set h2{font-size:24px!important;padding-right:48px!important}
${R} .nf-set-row{flex-wrap:wrap;gap:10px!important}
${R} .nf-set select{min-height:44px}
${R} .nf-sbtn{min-height:44px}
/* ---- értesítés: az alsó sáv fölött, teljes szélességben ---- */
${R} #nf-toast{left:10px!important;right:10px!important;width:auto!important;max-width:none!important;transform:none!important;bottom:calc(var(--nfmb-tab) + var(--nfmb-safe) + 10px)!important}
${R}.nfx-open #nf-toast,${R}[data-nfmb-kb] #nf-toast{bottom:calc(10px + var(--nfmb-safe))!important}
/* ---- lejátszó oldal ---- */
${R} .nf-keys,${R} #nf-player-tools>[data-action="theater"],${R} .nf-view,${R} .nf-uploader{display:none!important}
${R} #nf-titlebar{gap:12px!important;margin:14px 0 12px!important}
${R} #nf-titlebar h1,${R} #nf-titlebar h2{font-size:22px!important}
${R} #nf-player-tools{width:100%;flex-wrap:nowrap!important;gap:6px!important}
${R} #nf-player-tools>button,${R} #nf-player-tools>a{width:44px!important;height:44px!important;flex:0 0 auto}
${R} #nf-player-tools>[data-action]:not([data-action="prev"]):not([data-action="next"]):not([data-action="episodes"]):not([data-action="cc"]):not([data-action="nfmb-more"]){display:none!important}
${R} #nf-player-tools>[data-action="prev"]{order:1}${R} #nf-player-tools>[data-action="next"]{order:2}${R} #nf-player-tools>[data-action="episodes"]{order:3}
${R} #nf-player-tools>[data-action="cc"]{order:4}${R} #nf-player-tools>.nfm-globe{order:5}${R} #nf-player-tools>.nfm-chev{order:6}
${R} #nf-player-tools>[data-action="nfmb-more"]{order:9;margin-left:auto}
${R} .nf-skip,${R} .nf-next{right:10px!important;bottom:56px!important}
${R} .nf-next{width:calc(100% - 20px)!important;padding:14px!important}
${R} .nf-comment{font-size:14px}
/* ---- beépített lejátszónézet (#nfx=) ---- */
${R} #nfx-pl{padding:calc(var(--nf-head) + 6px) 0 calc(30px + var(--nfmb-safe))!important}
${R} .nfx-in{width:auto!important;margin:0 12px!important}
${R} .nfx-box{border-radius:6px!important;margin:0 -12px;width:calc(100% + 24px)!important}
${R} .nfx-bar{gap:8px!important}
${R} .nfx-bar h1{min-width:0!important;flex:1 1 calc(100% - 60px)!important;font-size:21px!important}
${R} .nfx-tools{width:100%;gap:6px!important}
${R} .nfx-tools .nfx-sel,${R} .nfx-tools .nfs-btn{flex:1 1 30%;min-width:0;max-width:100%}
${R} .nfx-btn{height:44px!important;min-width:44px!important}
${R} .nfx-ov{font-size:14px!important;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:4;overflow:hidden}
${R} .nfx-ov.nfmb-open{display:block}
${R} .nfx-grid{grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:14px 8px!important}
/* ---- böngésző nézet (szűrők) ---- */
${R} .nf-b-head{gap:10px!important}
${R} .nf-b-filters{flex-wrap:wrap;gap:8px!important}
${R} .nf-dd-menu{max-height:60vh;overflow:auto}
`;

    let sheet = null;
    function closeSheet() { if (!sheet) return; sheet.back.remove(); sheet.el.remove(); if (sheet.btn) sheet.btn.setAttribute('aria-expanded', 'false'); const b = sheet.btn; sheet = null; b && b.focus({ preventScroll: true }); }
    // egyszerű alsó lap: items = [{ label, icon, href?, onClick?, note?, pressed?, current? } | 'hr' | { head }]
    function openSheet(title, items, btn) {
      if (sheet) { const same = sheet.btn === btn; closeSheet(); if (same) return; }
      const back = document.createElement('div'); back.className = 'nfmb-back';
      const el = document.createElement('div'); el.className = 'nfmb-sheet'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', title); el.tabIndex = -1;
      for (const it of items) {
        if (it === 'hr') { el.append(document.createElement('hr')); continue; }
        if (it.head) { const h = document.createElement('h4'); h.textContent = it.head; el.append(h); continue; }
        const x = document.createElement(it.href ? 'a' : 'button');
        if (it.href) x.href = it.href; else x.type = 'button';
        x.innerHTML = (it.svg || svg(it.icon || ICO.link)) + '<span></span>' + (it.note ? '<small></small>' : '');
        x.querySelector('span').textContent = it.label; if (it.note) x.querySelector('small').textContent = it.note;
        if (it.pressed != null) x.setAttribute('aria-pressed', String(!!it.pressed));
        if (it.current) x.setAttribute('aria-current', 'page');
        if (it.disabled) { x.setAttribute('aria-disabled', 'true'); x.style.opacity = '.4'; }
        x.addEventListener('click', e => { if (it.disabled) { e.preventDefault(); return; } if (it.onClick) { e.preventDefault(); closeSheet(); it.onClick(); } });
        el.append(x);
      }
      back.addEventListener('click', closeSheet);
      document.body.append(back, el);
      sheet = { el, back, btn }; if (btn) btn.setAttribute('aria-expanded', 'true');
      el.focus({ preventScroll: true });
      // lefelé húzva bezárul
      let y0 = null; el.addEventListener('touchstart', e => { y0 = el.scrollTop <= 0 ? e.touches[0].clientY : null; }, { passive: true });
      el.addEventListener('touchmove', e => { if (y0 == null) return; const dy = e.touches[0].clientY - y0; el.style.transform = dy > 0 ? `translateY(${dy}px)` : ''; }, { passive: true });
      el.addEventListener('touchend', e => { if (y0 == null) return; const dy = (e.changedTouches[0] || {}).clientY - y0; y0 = null; if (dy > 90) closeSheet(); else el.style.transform = ''; });
    }
    addEventListener('keydown', e => { if (e.key === 'Escape' && sheet) { e.stopPropagation(); closeSheet(); } }, true);

    /* ---- alsó menüsor ---- */
    const DEF_NAV = {
      filmi: [['Kezdőlap', '/'], ['Sorozatok', '/sorozatok'], ['Filmek', '/online-filmek'], ['Rajzfilmek', '/category/39']],
      jmtv: [['Kezdőlap', '/'], ['Sorozatok', '/sorozatok/1/1'], ['Filmek', '/filmek/1/1'], ['Véletlen', '/random']],
    };
    const TAB_ICO = [ICO.home, ICO.tv, ICO.film];
    function navLinks() {
      const as = [...document.querySelectorAll('.nf-nav a')];
      if (as.length) return as.map(a => ({ label: a.textContent.trim(), href: a.getAttribute('href'), current: a.getAttribute('aria-current') === 'page' }));
      return (DEF_NAV[SITE] || DEF_NAV.filmi).map(([label, href]) => ({ label, href, current: href === '/' ? location.pathname === '/' : location.pathname.startsWith(href.replace(/\/1\/1$/, '')) }));
    }
    function focusSearch() {
      const q = document.getElementById('nf-q'); if (!q) return;
      if (document.documentElement.classList.contains('nfx-open')) return;
      scrollTo({ top: 0 }); q.focus(); q.select && q.select();
    }
    function moreItems() {
      const links = navLinks(), out = [{ head: 'Böngészés' }];
      links.slice(3).forEach(l => out.push({ label: l.label, href: l.href, current: l.current, icon: l.href === '/random' ? 'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 4-2 5-5m3-5c1-1 2-2 4-2h3m-3-3 3 3-3 3' : ICO.film }));
      out.push('hr');
      const gear = document.querySelector('.nf-gear');
      if (gear) out.push({ label: 'Beállítások', icon: ICO.gear, onClick: () => gear.click() });
      const acc = document.querySelector('#nf-head .nf-acc, #header a[href*="profil"], #header a[href*="signin"]');
      if (acc) out.push({ label: 'Fiók', icon: ICO.user, href: acc.getAttribute('href') });
      return out;
    }
    function buildTabs() {
      let bar = document.getElementById('nfmb-tabs');
      if (!bar) { bar = document.createElement('nav'); bar.id = 'nfmb-tabs'; bar.setAttribute('aria-label', 'Fő menü'); document.body.append(bar); }
      const links = navLinks(); bar.replaceChildren();
      links.slice(0, 3).forEach((l, i) => {
        const a = document.createElement('a'); a.href = l.href; a.innerHTML = svg(TAB_ICO[i]) + '<span></span>'; a.querySelector('span').textContent = l.label;
        if (l.current) a.setAttribute('aria-current', 'page'); bar.append(a);
      });
      const s = document.createElement('button'); s.type = 'button'; s.className = 'nfmb-q'; s.innerHTML = svg(ICO.search) + '<span>Keresés</span>'; s.addEventListener('click', focusSearch);
      const m = document.createElement('button'); m.type = 'button'; m.innerHTML = svg(ICO.more) + '<span>Továbbiak</span>'; m.setAttribute('aria-haspopup', 'dialog'); m.setAttribute('aria-expanded', 'false');
      if (links.slice(3).some(l => l.current)) m.setAttribute('aria-current', 'page');
      m.addEventListener('click', () => openSheet('Továbbiak', moreItems(), m));
      bar.append(s, m);
    }

    /* ---- lejátszó eszköztár: „Továbbiak” gomb a ritkán kellő vezérlőknek ---- */
    function fixTools(bar) {
      const hidden = SHEET.map(id => bar.querySelector(`:scope>[data-action="${id}"]`)).filter(Boolean);
      let more = bar.querySelector(':scope>[data-action="nfmb-more"]');
      if (!hidden.length) { if (more) more.remove(); return; }
      if (!more) {
        more = document.createElement('button'); more.type = 'button'; more.dataset.action = 'nfmb-more'; more.title = 'További vezérlők';
        more.setAttribute('aria-label', 'További vezérlők'); more.setAttribute('aria-haspopup', 'dialog'); more.innerHTML = svg(ICO.dots);
        more.addEventListener('click', () => openSheet('Lejátszás', toolItems(bar), more));
      }
      if (bar.lastElementChild !== more) bar.append(more);
    }
    function toolItems(bar) {
      bar.dispatchEvent(new FocusEvent('focusin', { bubbles: true })); // a filmi.hu ilyenkor frissíti az automatikus/alvó gomb állapotát
      return SHEET.map(id => bar.querySelector(`:scope>[data-action="${id}"]`)).filter(Boolean).map(b => {
        const label = (b.getAttribute('aria-label') || b.title || '').replace(/\s*\([A-Z]\)$/, '');
        const pressed = b.getAttribute('aria-pressed'), ico = b.querySelector('svg');
        const note = b.dataset.action === 'sleep' ? (b.dataset.count ? b.dataset.count + ' rész' : 'ki') : pressed != null ? (pressed === 'true' ? 'be' : 'ki') : '';
        return { label: b.dataset.action === 'auto' ? 'Automatikus lejátszás' : b.dataset.action === 'sleep' ? 'Alvó mód' : label, svg: ico ? ico.outerHTML : '',
          note, pressed: pressed == null ? null : pressed === 'true', disabled: b.disabled,
          onClick: () => { b.click(); if (b.dataset.action === 'auto' || b.dataset.action === 'sleep') setTimeout(() => { const m = bar.querySelector(':scope>[data-action="nfmb-more"]'); m && openSheet('Lejátszás', toolItems(bar), m); }, 60); } };
      });
    }

    /* ---- kiemelt sáv: vízszintes húzással lapoz (a pöttyök rejtve) ---- */
    function heroSwipe(hero) {
      if (hero.__nfmb) return; hero.__nfmb = 1;
      let x0 = 0, y0 = 0, on = false;
      hero.addEventListener('touchstart', e => { const t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; on = e.touches.length === 1; }, { passive: true });
      hero.addEventListener('touchend', e => {
        if (!on) return; on = false; const t = e.changedTouches[0]; const dx = t.clientX - x0, dy = t.clientY - y0;
        if (Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
        const dots = [...hero.querySelectorAll('.nf-hero-dots button')]; if (dots.length < 2) return;
        const cur = Math.max(0, dots.findIndex(d => d.getAttribute('aria-current') === 'true'));
        dots[(cur + (dx < 0 ? 1 : -1) + dots.length) % dots.length].click();
      }, { passive: true });
    }

    /* ---- figyelő: ami később épül fel (eszköztár, kiemelt sáv, fejléc) ---- */
    let queued = false, navSig = '';
    function scan() {
      queued = false; if (!document.body) return;
      const sig = [...document.querySelectorAll('.nf-nav a')].map(a => a.getAttribute('href') + (a.getAttribute('aria-current') || '')).join('|');
      if (!document.getElementById('nfmb-tabs') || sig !== navSig) { navSig = sig; buildTabs(); }
      document.querySelectorAll('#nf-player-tools').forEach(fixTools);
      document.querySelectorAll('#nf-hero').forEach(heroSwipe);
      // a keresőmező felirata rövidebb, hogy a keskeny mezőben ne vágódjon le
      const q = document.getElementById('nf-q');
      if (q && !q.dataset.nfmbPh) { q.dataset.nfmbPh = '1'; q.placeholder = /szereplő/.test(q.placeholder) ? 'Cím vagy szereplő' : 'Cím'; }
    }
    const queue = () => { if (!queued) { queued = true; requestAnimationFrame(scan); setTimeout(() => queued && scan(), 300); } };

    function start() {
      const root = document.documentElement;
      if (root.hasAttribute('data-nf-mob')) return;
      root.setAttribute('data-nf-mob', '');
      const st = document.createElement('style'); st.id = 'nfmb-css'; st.textContent = CSS; (document.head || root).append(st);
      const ready = () => {
        const vp = document.querySelector('meta[name=viewport]');
        if (vp && !/viewport-fit/.test(vp.content)) vp.content += ', viewport-fit=cover';
        else if (!vp) { const m = document.createElement('meta'); m.name = 'viewport'; m.content = 'width=device-width, initial-scale=1, viewport-fit=cover'; document.head.append(m); }
        if (!st.isConnected) document.head.append(st);
        scan();
        new MutationObserver(queue).observe(document.body, { childList: true, subtree: true });
        // a leírás egy koppintásra kinyílik
        document.addEventListener('click', e => { const d = e.target.closest('.nf-d-desc, .nfx-ov'); if (d && !e.target.closest('a,button')) d.classList.toggle('nfmb-open'); });
      };
      if (document.body) ready(); else document.addEventListener('DOMContentLoaded', ready, { once: true });
      // gépelés közben (nyitott billentyűzet) az alsó sáv eltűnik
      const kb = () => { const a = document.activeElement; root.toggleAttribute('data-nfmb-kb', !!a && (/^(INPUT|TEXTAREA)$/.test(a.tagName) && !/^(checkbox|radio|range|button|submit)$/.test(a.type) || a.isContentEditable)); };
      document.addEventListener('focusin', kb); document.addEventListener('focusout', () => setTimeout(kb, 50));
      // teljes képernyős videónál sem kell
      document.addEventListener('fullscreenchange', () => root.toggleAttribute('data-nfmb-full', !!document.fullscreenElement));
      document.addEventListener('webkitfullscreenchange', () => root.toggleAttribute('data-nfmb-full', !!document.webkitFullscreenElement));
    }
    return { start, openSheet };
  })();
  if (SITE && !HAND) NfMobile.start();

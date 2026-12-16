// ==UserScript==
// @name         Netflix-stílus – filmi.hu és JobbMintATv (mobil)
// @namespace    https://github.com/arlinamid
// @version      4.14.0
// @description  Telefonra (Tampermonkey, pl. iOS Safariban): ugyanaz, mint az asztali változat, érintésre igazítva – alsó menüsor, alulról nyíló menük, teljes képernyős adatlap. Egy szkript két oldalra: a filmi.hu és a JobbMintATv Netflix-szerű felületet kap – forgó kiemelt sáv előzetesekkel, sorok és Top 10, élő kereső, részletek ablak évadválasztóval, mini-kártya, szűrhető böngésző, mozi módos lejátszó, folytatás pontos pozícióval, bevezető átugrása, automatikus következő rész, kép a képben részváltással, eredeti nyelvű lejátszás és felirat, a keresőben a saját Netflix- és Disney+-előfizetésed címei.
// @author       Rózsavölgyi János
// @homepageURL  https://github.com/arlinamid/netflix-style-userscripts
// @supportURL   https://github.com/arlinamid/netflix-style-userscripts/issues
// @updateURL    https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/netflix-style.mobile.user.js
// @downloadURL  https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/netflix-style.mobile.user.js
// @license      PolyForm-Noncommercial-1.0.0
// @match        https://filmi.hu/*
// @match        https://www.filmi.hu/*
// @match        https://jobbmintatv.pro/*
// @match        https://www.jobbmintatv.pro/*
// @match        https://videa.hu/player*
// @match        https://videa.hu/videok/*
// @match        https://ok.ru/videoembed/*
// @match        https://embed.indavideo.hu/*
// @match        https://videopark.top/*
// @match        https://www.youtube.com/embed/*
// @match        https://vkvideo.ru/video_ext.php*
// @match        https://vk.com/video_ext.php*
// @match        https://vk.ru/video_ext.php*
// @match        https://111movies.net/*
// @match        https://player.vidmario.net/*
// @match        https://vidlink.pro/*
// @match        https://vidsrc.sh/*
// @match        https://vidfast.pro/*
// @match        https://vidfast.vc/*
// @match        https://player.videasy.net/*
// @match        https://player.videasy.to/*
// @match        https://vidrock.net/*
// @match        https://player.vidzee.wtf/*
// @match        https://vidnest.fun/*
// @match        https://vidsrc.fyi/*
// @match        https://vidsrc.wtf/*
// @match        https://www.viduki.net/*
// @match        https://multiembed.mov/*
// @match        https://streamingnow.mov/*
// @match        https://megaplay.lol/*
// @match        https://mediaklikk.hu/*/video/*
// @match        https://player.mediaklikk.hu/playernew/*
// @match        https://www.netflix.com/*
// @match        https://www.disneyplus.com/*
// @run-at       document-start
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @grant        unsafeWindow
// @connect      api.themoviedb.org
// @connect      api.theintrodb.org
// @connect      jobbmintatv.pro
// @connect      mediaklikk.hu
// @connect      ok.ru
// @connect      filmi.hu
// @connect      www.subtitlecat.com
// @connect      subtitlecat.com
// @connect      translate.googleapis.com
// @connect      www.netflix.com
// @connect      disney.api.edge.bamgrid.com
// ==/UserScript==
// GENERÁLT FÁJL – ne szerkeszd, a forrás az src/ mappában van (node tools/build.js).

(function () {
  'use strict';
  const MOBILE = true; // a mobil változatban (netflix-style.mobile.user.js, a tools/build.js állítja elő) true
  // ha az asztali és a mobil változat is telepítve van, csak az elsőként induló fut (különben minden kétszer épülne fel)
  if (document.documentElement.hasAttribute('data-nf-run')) return;
  document.documentElement.setAttribute('data-nf-run', MOBILE ? 'mobil' : 'asztali');
  const FILMI_RE = /(^|\.)filmi\.hu$/, JMTV_RE = /(^|\.)jobbmintatv\.pro$/;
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

  /* ================= Netflix és Disney+: híd a saját bejelentkezéseidhez =================
     A szkript a netflix.com és a disneyplus.com oldalon is elindul, ott megjeleníti a lejátszógombokat és frissíti a keresési adatokat (és itt meg is áll):
     - Netflix: a kereső belső azonosítóját (persisted query) jegyzi meg, amikor a Netflixen keresel. A Netflix ezt
       kiadásonként cseréli; a szkriptben van egy beépített érték, ez a híd frissíti, ha az elavul. A sütiket nem olvassa:
       a filmi.hu / JobbMintATv felől a Tampermonkey a böngésző saját Netflix-sütijeivel kérdez.
     - Disney+: a Disney+ nem sütivel, hanem az oldal tárolójában lévő belépési tokennel azonosít. A híd ezt a tokent
       (és a lejáratát) teszi át a szkript saját tárolójába, amíg a disneyplus.com nyitva van; a token 4 óránként cserélődik.
     A tárolt adatot a szkript csak a netflix.com és a Disney+ API felé küldi, máshova soha. */
  const STREAM_NF = 'nf-stream-nf', STREAM_DP = 'nf-stream-dp';
  if (!SITE && !HAND && window.top === window && /(^|\.)(netflix\.com|disneyplus\.com)$/.test(location.hostname)) {
    (function providerControls() {
      const key = 'nfs-return-v1';
      let back;
      try {
        const marker = '#nfs-return=';
        const marked = location.hash.startsWith(marker);
        const ticket = marked ? location.hash.slice(marker.length) : '';
        const record = marked ? (GM_getValue(key, {}) || {}) : {};
        const raw = marked ? (record.ticket === ticket && record.until > Date.now() ? record.href : null) : sessionStorage.getItem(key);
        if (marked && raw) GM_setValue(key, null);
        if (raw) {
          const u = new URL(raw);
          if (/^https:\/\/(www\.)?(filmi\.hu|jobbmintatv\.pro)$/.test(u.origin) && !u.username && !u.password) {
            back = u;
            sessionStorage.setItem(key, u.href);
          }
        }
        if (marked) history.replaceState(history.state, '', location.pathname + location.search);
      } catch {}
      const mount = () => {
        const host = document.createElement('div');
        host.style.cssText = 'position:fixed;right:16px;top:14%;z-index:2147483647;transition:opacity .2s';
        const root = host.attachShadow({mode:'open'});
        root.innerHTML = '<style>button,output{font:600 14px system-ui;color:white;background:#151515ed;border:1px solid #ffffff50;border-radius:8px;padding:9px 13px;margin:3px}button{cursor:pointer}button:hover{background:#b20710}output{display:block;max-width:320px}output:empty{display:none}</style><button id="back"></button><button id="pip" title="Kép a képben (Alt+P)">PiP</button><output role="status"></output>';
        const ret = root.querySelector('#back'), pip = root.querySelector('#pip'), msg = root.querySelector('output');
        ret.hidden = !back;
        if (back) {
          ret.textContent = '← ' + back.hostname;
          ret.onclick = () => {
            try { sessionStorage.removeItem(key); } catch {}
            location.assign(back.href);
          };
        }
        let timer, busy = false;
        function reveal() {
          host.style.opacity = '1';
          host.style.pointerEvents = 'auto';
          clearTimeout(timer);
          timer = setTimeout(() => {
            if (host.matches(':hover,:focus-within')) return;
            host.style.opacity = '0.22';
          }, 3500);
        }
        function sync() {
          const parent = document.fullscreenElement || document.body;
          if (parent && host.parentNode !== parent) parent.append(host);
          pip.textContent = document.pictureInPictureElement ? 'PiP bezárása' : 'PiP';
          host.hidden = !back && !document.querySelector('video');
        }
        async function toggle() {
          if (busy) return;
          busy = true;
          msg.textContent = '';
          try {
            if (document.pictureInPictureElement) return await document.exitPictureInPicture();
            if (!document.pictureInPictureEnabled) throw Error('A böngésző vagy az oldal letiltotta a PiP módot.');
            const score = v => {
              const r = v.getBoundingClientRect();
              return (!v.paused ? 1e10 : 0) + r.width * r.height;
            };
            const v = [...document.querySelectorAll('video')].filter(v => v.readyState && v.videoWidth && !v.ended).sort((a,b) => score(b)-score(a))[0];
            if (!v) throw Error('Indítsd el a filmet, majd próbáld újra.');
            const disabled = v.disablePictureInPicture;
            const restore = () => { if (disabled) v.disablePictureInPicture = true; };
            try {
              if (disabled) v.disablePictureInPicture = false;
              await v.requestPictureInPicture();
              v.addEventListener('leavepictureinpicture', restore, {once:true});
            } catch (e) { restore(); throw e; }
          } catch (e) { msg.textContent = e.name + ' · ' + e.message; }
          finally { busy = false; sync(); reveal(); }
        }
        pip.onclick = toggle;
        host.onpointerenter = host.onfocusin = reveal;
        window.addEventListener('keydown', e => {
          if (host.hidden || e.repeat || !e.altKey || e.ctrlKey || e.shiftKey || e.metaKey || e.code !== 'KeyP' || e.target.isContentEditable || e.target.closest?.('input,textarea,select')) return;
          e.preventDefault(); e.stopImmediatePropagation(); toggle();
        }, true);
        document.addEventListener('fullscreenchange', sync);
        document.addEventListener('leavepictureinpicture', sync, true);
        sync(); reveal(); setInterval(sync, 1200);
      };
      if (document.body) mount(); else document.addEventListener('DOMContentLoaded', mount, {once:true});
    })();
    (function streamBridge() {
      if (typeof GM_setValue !== 'function' || typeof GM_getValue !== 'function') return;
      const W = typeof unsafeWindow !== 'undefined' ? unsafeWindow : window;
      const keep = (key, patch) => { const o = GM_getValue(key, {}) || {}; GM_setValue(key, { ...o, ...patch, seen: Date.now() }); };
      if (/(^|\.)netflix\.com$/.test(location.hostname)) {
        // a kereső kérésének törzséből csak az azonosító és a verzió kell
        const sniff = body => {
          if (typeof body !== 'string' || body.indexOf('SearchPageQueryResults') < 0) return;
          try {
            const b = JSON.parse(body), pq = b && b.operationName === 'SearchPageQueryResults' && b.extensions && b.extensions.persistedQuery;
            if (pq && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(pq.id || '')) keep(STREAM_NF, { qid: pq.id, qver: +pq.version || 102 });
          } catch (e) {}
        };
        try {
          const of = W.fetch;
          if (typeof of === 'function') W.fetch = function (u, o) { try { if (o && /graphql/.test(typeof u === 'string' ? u : (u && u.url) || '')) sniff(o.body); } catch (e) {} return of.apply(this, arguments); };
          const XP = W.XMLHttpRequest && W.XMLHttpRequest.prototype;
          if (XP) { const oo = XP.open, os = XP.send;
            XP.open = function (m, u) { try { this.__nfGql = /graphql/.test(String(u)); } catch (e) {} return oo.apply(this, arguments); };
            XP.send = function (b) { try { if (this.__nfGql) sniff(b); } catch (e) {} return os.apply(this, arguments); }; }
        } catch (e) {}
        // tag vagy-e (a felület ebből tudja, hogy van bejelentkezés)
        const check = () => { try { const ui = W.netflix.reactContext.models.userInfo.data;
          keep(STREAM_NF, { member: ui.membershipStatus === 'CURRENT_MEMBER', country: String(ui.currentCountry || '').slice(0, 2) }); } catch (e) {} };
        addEventListener('DOMContentLoaded', check); setTimeout(check, 4000);
      } else {
        // Disney+: a tárolóban az a bejegyzés, amiben access_token van (a kulcs neve kiadásonként változhat)
        const jwtExp = t => { try { const p = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))); return +p.exp > 0 ? p.exp * 1000 : 0; } catch (e) { return 0; } };
        let last = '';
        const grab = () => {
          let tok = '', ttl = 0, region = '';
          try { for (let i = 0; i < localStorage.length; i++) {
            const v = localStorage.getItem(localStorage.key(i)) || ''; if (v.indexOf('"access_token"') < 0) continue;
            const o = JSON.parse(v); if (o && typeof o.access_token === 'string' && o.access_token.length > 100) { tok = o.access_token; ttl = +o.expires_in || 0; region = String(o.region || ''); break; }
          } } catch (e) {}
          if (!tok || tok === last) return;
          last = tok;
          // ha a tokenből nem olvasható ki a lejárat: mostantól expires_in (ez felülbecsülhet, ezért 10 perccel rövidebb)
          keep(STREAM_DP, { tok, exp: jwtExp(tok) || Date.now() + Math.max(0, ttl - 600) * 1000, region: region.slice(0, 40) });
        };
        grab(); addEventListener('load', grab); setInterval(grab, 60000);
      }
    })();
    return;
  }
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
  /* ================= Lejátszó-ügynök (beágyazott lejátszókban: ok.ru, Videa, Indavideo, videopark, YouTube, VK Videó) =================
     Csak akkor fut, ha az ablak a filmi.hu-ba vagy a JobbMintATv-be van ágyazva. Megkeresi a fő <video> elemet (a rövid reklámokat kihagyja),
     2 másodpercenként elküldi a pozíciót a beágyazó oldalnak, és végrehajtja a tekerési parancsot. */
  if (!SITE) {
    if (window.top === window) return;
    // a két oldal originje, vagy null (a hostnévre pontosan illeszt: a filmi.hu.valami.com nem jó)
    const siteOrigin = o => { try { const u = new URL(o); return FILMI_RE.test(u.hostname) || JMTV_RE.test(u.hostname) ? u.origin : null; } catch (e) { return null; } };
    const anc = location.ancestorOrigins ? [...location.ancestorOrigins] : [document.referrer];
    const topOrigin = siteOrigin(anc[anc.length - 1] || '');
    if (!topOrigin && !anc.some(siteOrigin)) return;
    // Az üzenetek a felső ablaknak mennek, és csak akkor, ha az a filmi.hu vagy a JobbMintATv: soha nem '*' címzéssel,
    // mert akkor egy idegen felső ablak is megkapná, mit és hol nézel. (Ha csak egy közbülső keret a két oldal egyike,
    // a reklámszűrés és a parancsok fogadása működik, küldeni nem küld.)
    const target = topOrigin;
    // Médiaklikk: a filmoldal a filmi.hu / JobbMintATv lejátszónézetébe ágyazva (#nf-embed). A videó a player.mediaklikk.hu
    // lejátszójában fut, ami csak mediaklikk.hu-s hivatkozóval indul el, ezért a filmoldal kerül a keretbe, és ebből csak a lejátszó látszik.
    // (a player.mediaklikk.hu-ban a lejátszó-ügynök fut tovább: az küldi a pozíciót a folytatáshoz)
    if (location.hostname === 'mediaklikk.hu') {
      if (location.hash !== '#nf-embed') return;
      const st = document.createElement('style');
      st.textContent = `html,body{background:#000!important;overflow:hidden!important}
body *{visibility:hidden!important}
.vp-video-outer,.vp-video-outer *,#didomi-host,#didomi-host *,.qc-cmp2-container,.qc-cmp2-container *,.fc-consent-root,.fc-consent-root *,#onetrust-consent-sdk,#onetrust-consent-sdk *,[id^="sp_message_container"],[id^="sp_message_container"] *{visibility:visible!important}
.vp-video-outer{position:fixed!important;inset:0!important;z-index:2147483646!important;width:auto!important;height:auto!important;max-width:none!important;margin:0!important;padding:0!important;background:#000!important;transform:none!important}
.vp-video,.vp-video>.live-player-container{position:absolute!important;inset:0!important;width:100%!important;height:100%!important;max-width:none!important;margin:0!important;padding:0!important}
.qc-cmp-cleanslate,#didomi-host,.fc-consent-root,#onetrust-consent-sdk{z-index:2147483647!important}`;
      document.documentElement.append(st);
      // a lejátszó csak a play ikonra kattintva tölti be a videót
      const t0 = Date.now(), iv = setInterval(() => {
        const play = document.querySelector('.vp-video .mtva-player-play-icon');
        if (play) { clearInterval(iv); play.click(); } else if (Date.now() - t0 > 20000) clearInterval(iv);
      }, 300);
      return;
    }
    /* ---- Reklámszűrő a beágyazott lejátszóban (Beállítások → Reklámszűrő). Csak akkor, ha a filmi.hu / JobbMintATv lejátszójaként fut. ----
       (Homokozóba zárni a keretet nem lehet, mert azt több lejátszó felismeri és leáll.) */
    // oldal-kontextusú szkript: a lejátszó saját változóit csak így éri el (a szkript külön világban fut)
    const inject = code => {
      const run = () => { const r = document.documentElement; if (!r) return false; const sc = document.createElement('script'); sc.textContent = code; r.appendChild(sc); sc.remove(); return true; };
      if (!run()) { const mo = new MutationObserver(() => { if (run()) mo.disconnect(); }); mo.observe(document, { childList: true }); }
    };
    // 111movies / vidmario és a többi online forrás: a lejátszó reklámszkriptje (rt.js, felugró ablak minden kattintásra) nem fut le
    if (AdBlock.on('scripts') && /(^|\.)(vidmario\.net|111movies\.net|vidlink\.pro|vidsrc\.(sh|fyi|wtf)|vidfast\.(pro|vc)|videasy\.(net|to)|vidrock\.net|vidzee\.wtf|vidnest\.fun|viduki\.net|multiembed\.mov|streamingnow\.mov|megaplay\.lol)$/.test(location.hostname)) {
      const BAD = /\/rt\.js|llvpn\.com|profiton|\/tag\.min\.js/i;
      const kill = n => { if (n.tagName === 'SCRIPT' && BAD.test(n.getAttribute('src') || '')) { n.type = 'javascript/blocked'; n.remove(); } };
      new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType !== 1) return; kill(n); if (n.querySelectorAll) n.querySelectorAll('script[src]').forEach(kill); })))
        .observe(document, { childList: true, subtree: true });
    }
    // Felugró ablakok: a lejátszó nem nyithat új ablakot vagy lapot (window.open, a rejtett kereteken át is; új lapos / felső ablakos linkek).
    // A window.open egy üres ablak-utánzatot ad vissza: több lejátszó azonnal .focus()-t hív rajta, és null-ra hibával megállna.
    // A tiltott címet „nf-popup” eseményként jelzi (a „csak a videa.hu-n nézhető” videók címét ebből olvassuk ki).
    if (AdBlock.on('popups')) inject(`(function(){var D={closed:true,focus:function(){},blur:function(){},close:function(){},postMessage:function(){},location:{href:'',assign:function(){},replace:function(){}}};
      var tell=function(u){try{document.dispatchEvent(new CustomEvent('nf-popup',{detail:u==null?'':String(u)}))}catch(e){}};
      var no=function(u){tell(u);return D};
      try{Object.defineProperty(window,'open',{value:no,writable:false,configurable:false})}catch(e){try{window.open=no}catch(x){}}
      var fix=function(f){try{if(f&&f.contentWindow)Object.defineProperty(f.contentWindow,'open',{value:no,writable:false,configurable:false})}catch(e){}};
      ['appendChild','insertBefore','append','prepend'].forEach(function(k){var P=k==='append'||k==='prepend'?Element.prototype:Node.prototype,o=P[k];if(!o)return;
        P[k]=function(){var r=o.apply(this,arguments);for(var i=0;i<arguments.length;i++){var n=arguments[i];if(n&&n.tagName==='IFRAME')fix(n);else if(n&&n.querySelectorAll)n.querySelectorAll('iframe').forEach(fix)}return r}});
      var link=function(e){var a=e.target&&e.target.closest&&e.target.closest('a[href]');if(!a)return;var t=(a.getAttribute('target')||'').toLowerCase(),h=a.getAttribute('href')||'';
        if(t&&t!=='_self'&&!/^(#|javascript:)/i.test(h)){e.preventDefault();e.stopImmediatePropagation();tell(a.href)}};
      window.addEventListener('click',link,true);window.addEventListener('auxclick',link,true);})();`);
    // Videa: ha a videó adataiban „popup” jelző van, a videóra koppintás megállítja a lejátszást, és új lapon a videa.hu-s oldalt nyitja meg;
    // a logó is oda visz, a videó végén pedig a lejátszó egy ajánlott videára léphet tovább (akár a beágyazó oldalt is átirányítva).
    // A jelzőket a betöltött adatokból kivesszük, így a koppintás egyszerűen elindítja / megállítja a videót.
    if (AdBlock.on('stay') && /(^|\.)videa\.hu$/.test(location.hostname)) inject(`(function(){
      var strip=function(x){try{if(x&&x.featurelist){delete x.featurelist.popup;var l=x.featurelist.videa_logo;if(l)l.jump_to_video=0}if(x&&x.video&&x.video.getnext_url)delete x.video.getnext_url}catch(e){}return x};
      var patch=function(){var V=window.VIDEA,U=V&&V.VideaPlayerUtils;if(!U||U.__nf)return;U.__nf=1;var x2j=U.xmlToJson;
        if(typeof x2j==='function')U.xmlToJson=function(){return strip(x2j.apply(this,arguments))};U.openInNewTab=function(){};U.openInWindow=function(){}};
      patch();document.addEventListener('DOMContentLoaded',patch);
      var n=0,iv=setInterval(function(){patch();try{var c=window.videaPlayerController;strip(c&&c.context&&c.context.xmlValues)}catch(e){}if(++n>2400)clearInterval(iv)},500);})();`);
    // A fő videó (a leghosszabb, legalább 1 perces; a rövid reklámok kimaradnak). Előbb a sima DOM <video> elemei,
    // a shadow rootokba csak akkor néz be, ha ott nincs ilyen. Az eredményt megjegyzi: amíg a videó az oldalon van,
    // 3 másodpercig nem keres újra (videó nélkül 1 másodpercig), így a képkockánként futó felirat sem járja be a DOM-ot.
    const deep = (root, acc) => { root.querySelectorAll('*').forEach(e => { if (e.tagName === 'VIDEO') acc.push(e); if (e.shadowRoot) deep(e.shadowRoot, acc); }); return acc; };
    const longest = list => list.filter(v => isFinite(v.duration) && v.duration > 60).sort((a, b) => b.duration - a.duration)[0] || null;
    let vidCache = null, vidAt = -Infinity;
    const mainVideo = () => {
      const now = Date.now();
      if (vidCache ? vidCache.isConnected && now - vidAt < 3000 : now - vidAt < 1000) return vidCache;
      vidCache = longest([...document.querySelectorAll('video')]) || longest(deep(document, [])); vidAt = now;
      return vidCache;
    };
    let pending = null, tol = 15, tries = 0, lastSent = 0, guardT = null, guardUntil = 0;
    const send = msg => { if (!target) return; try { window.top.postMessage({ nfAgent: 1, host: location.host, ...msg }, target); } catch (e) {} };
    // Videa: „csak a videa.hu-n nézhető” hiba. A hibapanel gombja a videó videa.hu-s oldalát nyitná meg; a címet egy rövid
    // oldal-kontextusú szkript olvassa ki (a gomb kattintásakor hívott window.open-t egy pillanatra elfogja), és a beágyazó oldal kapja meg.
    let noembed = 0, gone = 0;
    // Videa: törölt vagy más okból nem elérhető videó (pl. „Törölt videó! (999)”). A hibapanel szövegét a beágyazó oldal kapja meg,
    // ami ilyenkor a másik oldalon (filmi.hu ↔ JobbMintATv) keresi ugyanezt a részt. A „csak a videa.hu-n” és a sütiengedély-kérés nem ilyen.
    const checkGone = () => {
      if (gone || noembed || !/(^|\.)videa\.hu$/.test(location.hostname)) return;
      const tx = document.querySelector('.error-panel-text'); if (!tx || !(tx.offsetWidth || tx.offsetHeight || tx.getClientRects().length)) return;
      if (document.querySelector('.error-panel-noembed-icon') || document.querySelector('video')) return;
      const msg = tx.textContent.replace(/\s+/g, ' ').trim(), btn = document.querySelector('.error-panel-button');
      if (!msg || /tárhely|hozzáférés|engedélyez|storage|access|allow/i.test(msg + ' ' + (btn ? btn.textContent : ''))) return;
      gone = 1; send({ kind: 'gone', msg: msg.slice(0, 160) });
    };
    const checkNoembed = () => {
      if (noembed || !/(^|\.)videa\.hu$/.test(location.hostname)) return;
      const ic = document.querySelector('.error-panel-noembed-icon'), btn = document.querySelector('.error-panel-button');
      if (!ic || !btn) return;
      const txt = btn.textContent + ' ' + ((document.querySelector('.error-panel-text') || {}).textContent || '');
      if (/tárhely|hozzáférés|engedélyez|storage|access|allow/i.test(txt)) return; // sütihozzáférés-kérés: az helyben megoldható
      noembed = 1;
      let got = false;
      document.addEventListener('nf-noembed-url', e => { if (got) return; got = true; send({ kind: 'noembed', url: String(e.detail || '') }); });
      // ha a felugró ablakok tiltva vannak, a window.open már a miénk: a címet az „nf-popup” esemény hozza
      document.addEventListener('nf-popup', e => { const u = String(e.detail || ''); if (got || !/\/videok\//.test(u)) return; got = true; send({ kind: 'noembed', url: u }); });
      const sc = document.createElement('script');
      sc.textContent = `(function(){var o=window.open,on=1;window.open=function(u){if(on&&typeof u==='string'&&/\\/videok\\//.test(u)){on=0;window.open=o;document.dispatchEvent(new CustomEvent('nf-noembed-url',{detail:u}));return null}return o.apply(this,arguments)};
        var b=document.querySelector('.error-panel-button');try{if(window.jQuery)jQuery(b).trigger('click');else b.click()}catch(e){}setTimeout(function(){if(on){on=0;window.open=o}},800)})();`;
      (document.head || document.documentElement).append(sc); sc.remove();
      setTimeout(() => { if (!got) { got = true; send({ kind: 'noembed', url: '' }); } }, 1200);
    };
    /* felirat: saját felirat-sáv a videó fölött (teljes képernyőn is), natív kép a képben módban a böngésző szövegsávja */
    let subs = null, subVideo = null, subTrack = null, subBox = null;
    const subEl = () => {
      if (!subBox) { subBox = document.createElement('div'); subBox.setAttribute('aria-live', 'off');
        subBox.style.cssText = 'position:fixed;z-index:2147483647;left:50%;transform:translateX(-50%);max-width:92vw;padding:.15em .5em;border-radius:4px;background:rgba(0,0,0,.72);color:#fff;text-align:center;white-space:pre-line;pointer-events:none;font:700 clamp(14px,3.3vw,34px)/1.3 Arial,"Segoe UI",sans-serif;text-shadow:0 1px 3px #000;display:none'; }
      const fs = document.fullscreenElement || document.webkitFullscreenElement; const parent = fs && fs.tagName !== 'VIDEO' ? fs : (document.body || document.documentElement);
      if (subBox.parentNode !== parent) parent.appendChild(subBox);
      return subBox;
    };
    const cueAt = t => { const c = subs.cues; let lo = 0, hi = c.length - 1, f = -1; while (lo <= hi) { const mid = (lo + hi) >> 1; if (c[mid][0] + subs.off <= t) { f = mid; lo = mid + 1; } else hi = mid - 1; } return f >= 0 && t < c[f][1] + subs.off ? c[f][2] : ''; };
    function subTick(v) {
      if (!subs) { if (subBox) subBox.style.display = 'none'; if (subTrack) subTrack.mode = 'disabled'; return; }
      if (v && v !== subVideo) {
        subVideo = v;
        try { subTrack = v.addTextTrack('subtitles', subs.label, 'hu'); const Cue = window.VTTCue || window.TextTrackCue;
          subs.cues.forEach(([a, b, tx]) => { try { subTrack.addCue(new Cue(Math.max(0, a + subs.off), Math.max(0.05, b + subs.off), tx)); } catch (x) {} });
          subTrack.mode = document.pictureInPictureElement === v ? 'showing' : 'hidden';
          // kép a képben: a saját szövegsávunkat a böngésző rajzolja, ezért ott a natív felirat nem lehet láthatatlan (lásd ownSubs)
          v.addEventListener('enterpictureinpicture', () => { document.documentElement.classList.add('nf-subs-pip'); if (subs && subTrack) subTrack.mode = 'showing'; });
          v.addEventListener('leavepictureinpicture', () => { document.documentElement.classList.remove('nf-subs-pip'); if (subTrack) subTrack.mode = subs ? 'hidden' : 'disabled'; });
        } catch (x) { subTrack = null; }
      }
    }
    // a lejátszó saját felirata, amíg a miénk látszik: különben két felirat lenne egymás alatt (pl. az online forrásoknál)
    // 1) a videó többi szövegsávja kikapcsolva (ebből rajzol a natív felirat és sok lejátszó is), 2) az ismert lejátszók feliratrétege
    // elrejtve, 3) ami még marad: a videó fölötti elem, aminek a szövege épp a mi feliratunk.
    // Van lejátszó, amelyik a mentett felirat-beállítását kikényszeríti (vidmario / 111movies: a kikapcsolt sávot azonnal visszakapcsolja).
    // Vele nem vívunk végtelen ki-be kapcsolást: sávonként háromszor kapcsoljuk ki, a natív kirajzolást pedig a ::cue szabály teszi láthatatlanná.
    const OWN_SUBS = '.jw-captions,.jw-text-track-container,.plyr__captions,.vjs-text-track-display,.art-subtitle,.shaka-text-container,.vds-captions,media-captions,[data-media-captions],.dplayer-subtitle,.xgplayer-subtitles,.fp-captions,.fluid_subtitles_container,.clappr-subtitle,.op-player__captions';
    const ownOff = new Map(), ownFight = new Map(), ownHid = new Set(); let ownCss = null, ownCue = '', ownPass = 0;
    const norm = t => String(t || '').replace(/<[^>]+>/g, '').replace(/\s+/g, '').toLowerCase(); // szóközök nélkül: a sortörés (<br>) a szövegből kimarad
    function ownSubs(v) {
      const on = !!subs, root = document.documentElement; if (!root) return;
      if (on && !ownCss) { ownCss = document.createElement('style'); ownCss.textContent = `html.nf-subs-on :is(${OWN_SUBS}){display:none!important}`
        + 'html.nf-subs-on:not(.nf-subs-pip) video::cue{color:transparent!important;background:transparent!important;text-shadow:none!important;outline:none!important}'; (document.head || root).append(ownCss); }
      root.classList.toggle('nf-subs-on', on);
      if (!on) { ownOff.forEach((m, t) => { try { t.mode = m; } catch (e) {} }); ownOff.clear(); ownFight.clear(); ownHid.forEach(e => e.style.removeProperty('visibility')); ownHid.clear(); ownCue = ''; return; }
      if (!v) return;
      for (const t of v.textTracks || []) if (t !== subTrack && t.mode !== 'disabled') {
        if (!ownOff.has(t)) ownOff.set(t, t.mode); else { const n = ownFight.get(t) || 0; if (n >= 3) continue; ownFight.set(t, n + 1); } // visszakapcsolták
        try { t.mode = 'disabled'; } catch (e) {}
      }
      if (!v.__nfOwn && v.textTracks) { v.__nfOwn = 1; const re = () => { if (subs) ownSubs(v); }; v.textTracks.addEventListener('change', re); v.textTracks.addEventListener('addtrack', re); }
      const cur = norm(cueAt(v.currentTime || 0)); if (cur.length < 5 || !document.body) return;
      // az oldal szövegét feliratsoronként csak kétszer nézi át (most és a következő másodpercben, ha a lejátszó később rajzol), nem minden másodpercben
      if (cur === ownCue && ++ownPass > 1) return;
      if (cur !== ownCue) { ownCue = cur; ownPass = 0; }
      const r = v.getBoundingClientRect(), w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(), k = 0; n && k < 4000; n = w.nextNode(), k++) {
        const s = norm(n.nodeValue); if (s.length < 3 || !cur.includes(s)) continue;
        let e = n.parentElement; if (!e || e === subBox || subBox && subBox.contains(e) || /^(SCRIPT|STYLE|TITLE)$/.test(e.tagName)) continue;
        while (e.parentElement && e.parentElement !== document.body && !e.parentElement.contains(v) && cur.includes(norm(e.parentElement.textContent))) e = e.parentElement;
        const b = e.getBoundingClientRect(); if (!b.width || b.bottom < r.top || b.top > r.bottom || b.right < r.left || b.left > r.right) continue;
        e.style.setProperty('visibility', 'hidden', 'important'); ownHid.add(e);
      }
    }
    (function subLoop() {
      requestAnimationFrame(subLoop);
      if (!subs) return;
      const v = subVideo || mainVideo(); if (!v) return;
      const box = subEl(), tx = cueAt(v.currentTime || 0);
      if (box.textContent !== tx) box.textContent = tx;
      const r = v.getBoundingClientRect();
      if (!tx || r.width < 50 || document.pictureInPictureElement === v) { box.style.display = 'none'; return; }
      box.style.display = 'block'; box.style.top = 'auto';
      box.style.left = (r.left + r.width / 2) + 'px'; box.style.bottom = Math.max(0, innerHeight - r.bottom + r.height * 0.08) + 'px';
      box.style.fontSize = Math.max(14, Math.min(34, r.height * 0.045)) + "px";
    })();
    /* Automatikus indítás részváltás után (a beágyazó oldal „play” parancsa). Telefonon a böngésző a hangos lejátszást csak
       koppintásra engedi: ilyenkor némítva indul, és a bal felső gombbal egy koppintással bekapcsolható a hang. */
    const anyVideo = () => { const list = [...document.querySelectorAll('video')]; return (list.length ? list : deep(document, []))
      .filter(v => v.currentSrc || v.getAttribute('src') || v.querySelector('source')).sort((a, b) => b.clientWidth * b.clientHeight - a.clientWidth * a.clientHeight)[0] || null; };
    // a lejátszók saját Play gombjai (a videáé ki-be kapcsol: csak akkor nyomjuk meg, ha semmi nem megy, és a lejátszó még nem indult el)
    const PLAY_BTN = '.videa-toolbar-playpause,.vjs-big-play-button,[class*="big-play"],[class*="BigPlay"],.html5-vpl_panel_play,.ytp-large-play-button,.jw-display-icon-display,.plyr__control--overlaid,button[aria-label="Play"],button[aria-label="Lejátszás"]';
    // a lejátszó már maga indul: valamelyik videó megy (pl. a saját reklámja egy külön videóban), reklám töltődik, vagy a lejátszás már elkezdődött
    const playerBusy = () => [...document.querySelectorAll('video')].some(v => !v.paused && !v.ended)
      || !!document.querySelector('.vjs-has-started,.vjs-ad-playing,.vjs-ad-loading,.ad-showing,.jw-flag-ads');
    let apOn = false;
    function unmutePill(v) {
      if (document.getElementById('nf-unmute')) return;
      const b = document.createElement('button'); b.id = 'nf-unmute'; b.type = 'button';
      b.innerHTML = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H2v6h4l5 4zM23 9l-6 6M17 9l6 6"/></svg><span>Koppints a hangért</span>';
      b.style.cssText = 'position:fixed;left:12px;top:12px;z-index:2147483647;display:flex;align-items:center;gap:8px;height:40px;padding:0 16px 0 12px;border:0;border-radius:20px;background:rgba(20,20,20,.86);color:#fff;font:700 14px/1 Arial,"Segoe UI",sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.5);cursor:pointer;-webkit-tap-highlight-color:transparent';
      const done = () => { b.remove(); clearTimeout(tm); };
      b.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); v.muted = false; if (!v.volume) v.volume = 1; if (v.paused) { try { const p = v.play(); if (p && p.catch) p.catch(() => {}); } catch (x) {} } done(); }, true);
      v.addEventListener('volumechange', () => { if (!v.muted) done(); });
      const fs = document.fullscreenElement || document.webkitFullscreenElement;
      (fs && fs.tagName !== 'VIDEO' ? fs : document.body || document.documentElement).appendChild(b);
      const tm = setTimeout(done, 120000);
    }
    // Ha a film végül némítva megy (a lejátszó maga némította, mert a böngésző hanggal nem engedte), a hang gomb megjelenik.
    function watchMuted() {
      const t0 = Date.now(); let seen = 0;
      const iv = setInterval(() => {
        const v = mainVideo();
        if (v && !v.paused && !v.ended) { if (v.muted) { if (++seen >= 2) { unmutePill(v); clearInterval(iv); } } else { clearInterval(iv); } }
        if (Date.now() - t0 > 90000) clearInterval(iv);
      }, 1000);
    }
    /* Sorrend: 1) amíg a lejátszó maga indul (fut egy videó, akár a reklám; reklám töltődik), nem nyúlunk hozzá: ha a reklám alatt a film
       videóját indítanánk, a film a reklám alatt, némán kezdene futni, iPhone-on pedig a lejátszó beakad (pörgő ikon);
       2) az első 2,5 mp-ben hagyjuk, hogy a magától induló lejátszó (autoplay=1) elinduljon; 3) a lejátszó saját Play gombja: így a
       lejátszó a megszokott sorrendben indul (előbb a saját reklámja, utána a film) és maga kezeli a némítást; 4) ha ez sem segít,
       közvetlenül a videó, és ha a böngésző hanggal nem engedi, némítva. */
    function autoPlay() {
      if (apOn) return; apOn = true;
      const t0 = Date.now(); let busy = false, clicked = 0;
      const stop = () => { clearInterval(iv); apOn = false; watchMuted(); };
      const iv = setInterval(() => {
        const now = Date.now();
        if (now - t0 > 30000) { clearInterval(iv); apOn = false; return; }
        if (busy) return;
        if (playerBusy()) return stop();
        if (now - t0 < 2500 || now - clicked < 4000) return;
        const b = !clicked && [...document.querySelectorAll(PLAY_BTN)].find(x => x.offsetWidth || x.offsetHeight);
        if (b) { clicked = now; try { b.click(); } catch (e) {} return; }
        const v = mainVideo() || anyVideo();
        if (!v) { clicked = 0; return; } // a lejátszó még nem hozta létre a videót: később újra a Play gomb
        busy = true;
        let p; try { p = v.play(); } catch (e) { p = Promise.reject(e); }
        Promise.resolve(p).then(stop, err => {
          if (err && err.name === 'NotAllowedError' && !v.muted) {
            v.muted = true; v.setAttribute('playsinline', ''); // iOS: némítva is csak a lapon belül lejátszott videó indulhat magától
            let q; try { q = v.play(); } catch (e) { q = Promise.reject(e); }
            return Promise.resolve(q).then(() => { unmutePill(v); clearInterval(iv); apOn = false; }, () => { busy = false; });
          }
          busy = false;
        });
      }, 700);
    }
    setInterval(() => {
      checkNoembed(); checkGone();
      const v = mainVideo();
      if (subs) { subTick(v); ownSubs(subVideo || v); }
      if (!v) return;
      if (pending != null && v.readyState >= 1) {
        if (Math.abs(v.currentTime - pending) > tol) { try { v.currentTime = pending; } catch (e) {} tries++; }
        if (Math.abs(v.currentTime - pending) <= tol || tries > 4) { send({ kind: 'seeked', t: v.currentTime }); guardT = pending; guardUntil = Date.now() + 30000; pending = null; tries = 0; }
      }
      // néhány lejátszó az első Play-nél 0-ra ugrik vissza – ilyenkor még egyszer odateker
      if (guardT != null && Date.now() < guardUntil && !v.paused && v.currentTime < 5 && guardT > 30) { try { v.currentTime = guardT; } catch (e) {} guardT = null; }
      if (Date.now() - lastSent >= 1000) { lastSent = Date.now(); send({ kind: 'pos', t: v.currentTime, dur: v.duration, playing: !v.paused && !v.ended }); }
    }, 1000);
    addEventListener('message', e => {
      let h = ''; try { h = new URL(e.origin).hostname; } catch (_) {}
      if (!(FILMI_RE.test(h) || JMTV_RE.test(h))) return; // csak a két oldal küldhet parancsot (a kép a képben ablak is a lap saját ablakából küld)
      const d = e.data; if (!d || d.nfCmd !== 1) return;
      if (d.cmd === 'play') { send({ kind: 'autoplay' }); autoPlay(); }
      else if (d.cmd === 'seek' && typeof d.t === 'number') { pending = Math.max(0, d.t); tol = d.exact ? 1.5 : 15; tries = 0; if (d.exact) guardT = null; }
      else if (d.cmd === 'subs') { if (subTrack) { try { subTrack.mode = 'disabled'; } catch (x) {} } subTrack = null; subs = Array.isArray(d.cues) && d.cues.length ? { cues: d.cues, off: +d.off || 0, label: String(d.label || 'Felirat') } : null; subVideo = null; ownCue = ''; const v = mainVideo(); subTick(v); ownSubs(v); }
    });
    return;
  }

  /* ================= Tárolás =================
     Oldalanként külön névtér (előzmények, pozíciók, gyorsítótár, beállítások); a TMDB-kulcs, az előzetesek
     ki/bekapcsolása és a némítás a két oldalon közös, így a kulcsot elég egyszer megadni. */
  const SHARED = new Set(['tmdbKey', 'tmdbAsked', 'nf-trailers', 'nf-muted', 'nf-ab', STREAM_NF, STREAM_DP, 'nf-st-netflix', 'nf-st-disney']); // nf-ab: a Reklámszűrő (az AdBlock modul közvetlenül is olvassa); nf-stream-*: a Netflix/Disney+ híd (stream-bridge.js)
  const nsKey = k => SHARED.has(k) ? k : SITE + ':' + k;
  const rawGet = typeof GM_getValue === 'function' ? GM_getValue : null;
  const rawSet = typeof GM_setValue === 'function' ? GM_setValue : null;
  const gmGet = rawGet ? (k, d) => rawGet(nsKey(k), d) : undefined;
  const gmSet = rawSet ? (k, v) => rawSet(nsKey(k), v) : undefined;

  // Átköltözés a régi, külön szkriptekből: azok utolsó verziója az oldal saját tárolójába (localStorage) menti
  // az előzményeket és a beállításokat, innen egyszer átvesszük őket.
  (function migrate() {
    if (!rawGet || !rawSet || window.top !== window) return;
    let pack = null; try { pack = JSON.parse(localStorage.getItem('nf-migrate-v1') || 'null'); } catch (e) {}
    if (!pack || !pack.data || gmGet('nf-migrated', false)) return;
    const merge = (a, b) => { const out = { ...(b || {}) }; Object.entries(a || {}).forEach(([k, v]) => { if (!out[k] || (v && v.u > (out[k].u || 0))) out[k] = v; }); return out; };
    ['nf-watch', 'nf-prog'].forEach(k => { if (pack.data[k]) gmSet(k, merge(pack.data[k], gmGet(k, {}))); });
    ['nf-skipad', 'nf-skipintro', 'nf-autonext'].forEach(k => { if (pack.data[k] !== undefined && gmGet(k, undefined) === undefined) gmSet(k, pack.data[k]); });
    gmSet('nf-migrated', true);
    try { localStorage.removeItem('nf-migrate-v1'); } catch (e) {}
  })();
  const markMerged = () => { if (document.documentElement) document.documentElement.dataset.nfMerged = '3'; else setTimeout(markMerged, 20); };
  markMerged();

  // Saját lista: ikongomb (könyvjelző) az adatlapon és a „Máshol” lejátszóban, a kezdőlapon egy sor, ha van benne valami
  const Library = (() => {
    const read = () => gmGet ? gmGet('nf-list', {}) : {};
    const event = 'nf-list-change';
    const MARK = fill => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M6 3.5h12a1 1 0 0 1 1 1v16l-7-4.5-7 4.5v-16a1 1 0 0 1 1-1z"/></svg>`;
    function button(item, cls) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = cls;
      const paint = () => {
        const saved = !!read()[item.key], label = saved ? 'Eltávolítás a Saját listámról' : 'Hozzáadás a Saját listámhoz';
        b.innerHTML = MARK(saved); b.title = label;
        b.setAttribute('aria-label', label); b.setAttribute('aria-pressed', String(saved));
      };
      b.onclick = () => {
        const list = read();
        if (list[item.key]) delete list[item.key];
        else list[item.key] = { ...item, u: Date.now() };
        if (gmSet) gmSet('nf-list', list);
        paint(); window.dispatchEvent(new Event(event));
      };
      paint(); return b;
    }
    function detailButton(d) {
      return button({ key: d.slug || d.url, href: d.url, title: d.title, img: d.img, series: !d.isFilm }, 'nf-iconbtn');
    }
    function row(makeRow) {
      const section = makeRow({ title: 'Saját listám', items: [] });
      const refresh = () => {
        const items = Object.values(read()).sort((a, b) => b.u - a.u);
        section.fill(items); section.style.display = items.length ? '' : 'none';
      };
      refresh(); window.addEventListener(event, refresh);
      return section;
    }
    return { button, detailButton, row };
  })();
  /* ================= Beállítások panel (közös a két oldalon) =================
     Felugró kérdések helyett egy helyen: TMDB-kulcs, előzetesek, hang, lejátszás, előzmények.
     A fejléc fogaskerék ikonja és a Tampermonkey menü „Beállítások” pontja nyitja meg. */
  const Settings = (() => {
    const ICO = {
      gear: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
      close: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    };
    const CSS = `
.nf-gear{width:40px;height:40px;border-radius:50%;border:0;background:transparent;display:inline-flex;align-items:center;justify-content:center;color:#fff;opacity:.85;cursor:pointer;flex:0 0 auto;position:relative;padding:0}
.nf-gear:hover{opacity:1;background:rgba(255,255,255,.1)}.nf-gear svg{width:21px;height:21px}
.nf-gear.nf-dot::after{content:"";position:absolute;top:8px;right:8px;width:8px;height:8px;border-radius:50%;background:#e50914;box-shadow:0 0 0 2px #141414}
#nf-settings,#nf-settings *{box-sizing:border-box;float:none!important}
#nf-settings h2,#nf-settings h3{clear:both;width:auto!important}
.nf-set section,.nf-set-row,.nf-set-foot{width:100%!important;clear:both}
#nf-settings{position:fixed;inset:0;z-index:2100;background:rgba(0,0,0,.72);display:flex;align-items:flex-start;justify-content:center;overflow-y:auto;padding:48px 16px;font-family:Inter,ui-sans-serif,system-ui,sans-serif}
#nf-settings[hidden]{display:none}
.nf-set{position:relative;width:min(620px,100%);background:#181818;color:#e5e5e5;border-radius:12px;box-shadow:0 20px 60px rgba(0,0,0,.7);padding:30px 32px 26px;animation:nfSetPop .22s cubic-bezier(.2,.8,.2,1)}
@keyframes nfSetPop{from{transform:scale(.95);opacity:0}to{transform:none;opacity:1}}
.nf-set h2{font:800 28px/1.1 Inter!important;color:#fff!important;margin:0 0 4px!important;letter-spacing:-.02em;background:none!important;border:0!important;padding:0!important}
.nf-set .nf-set-sub{font:500 14px Inter;color:#8c8c8c;margin:0 0 18px}
.nf-set-x{position:absolute;top:16px;right:16px;width:38px;height:38px;border-radius:50%;border:0;background:#2a2a2a;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}
.nf-set-x svg{width:20px;height:20px}.nf-set-x:hover{background:#3a3a3a}
.nf-set section{border-top:1px solid #2f2f2f;padding:18px 0 6px}
.nf-set h3{font:700 13px Inter!important;letter-spacing:.12em;text-transform:uppercase;color:#a3a3a3!important;margin:0 0 12px!important;background:none!important;border:0!important;padding:0!important}
.nf-set-row{display:flex;align-items:center;justify-content:space-between;gap:16px;padding:10px 0}
.nf-set-row>div:first-child{min-width:0}
.nf-set-l{font:600 15px Inter;color:#fff}
.nf-set-d{font:400 13px/1.45 Inter;color:#9a9a9a;margin-top:3px}
.nf-set-d a{color:#d0d0d0!important;text-decoration:underline!important}
.nf-sw{position:relative;flex:0 0 auto;width:46px;height:26px;border-radius:13px;border:0;background:#4d4d4d;cursor:pointer;transition:background .2s;padding:0}
.nf-sw::after{content:"";position:absolute;top:3px;left:3px;width:20px;height:20px;border-radius:50%;background:#fff;transition:transform .2s}
.nf-sw[aria-checked="true"]{background:#e50914}.nf-sw[aria-checked="true"]::after{transform:translateX(20px)}
.nf-set select{appearance:none;-webkit-appearance:none;flex:0 0 auto;background:#2a2a2a url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M7 10l5 5 5-5z'/%3E%3C/svg%3E") no-repeat right 8px center/20px;
  border:1px solid #4d4d4d!important;border-radius:6px!important;color:#fff!important;font:600 14px Inter!important;padding:8px 34px 8px 12px!important;cursor:pointer;height:auto!important;width:auto!important}
.nf-key{display:flex;gap:8px;margin-top:10px;flex-wrap:wrap}
.nf-key input{flex:1 1 240px;min-width:0;height:42px!important;background:#2a2a2a!important;border:1px solid #4d4d4d!important;border-radius:6px!important;color:#fff!important;font:500 14px ui-monospace,Consolas,monospace!important;padding:0 12px!important;margin:0!important}
.nf-key input:focus{border-color:#fff!important;outline:none}
.nf-sbtn{height:42px;padding:0 16px;border-radius:6px;border:0;font:700 14px Inter;cursor:pointer;background:#2f2f2f;color:#fff;white-space:nowrap}
.nf-sbtn:hover{background:#3d3d3d}.nf-sbtn.nf-pri{background:#fff;color:#000}.nf-sbtn.nf-pri:hover{background:#ddd}
.nf-sbtn.nf-danger{background:transparent;border:1px solid #e50914;color:#ff6b6b}.nf-sbtn.nf-danger:hover{background:#e50914;color:#fff}
.nf-sbtn[disabled]{opacity:.5;cursor:default}
.nf-st{font:600 13px Inter;margin-top:8px;min-height:18px;color:#9a9a9a}
.nf-st.ok{color:#46d369}.nf-st.err{color:#ff6b6b}
.nf-set-foot{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;border-top:1px solid #2f2f2f;padding-top:18px;margin-top:10px}
.nf-reload{font:600 13px Inter;color:#f5c518}
.nf-reload[hidden]{display:none}
@media (max-width:560px){.nf-set{padding:24px 18px 20px}}
.nf-ab-intro{font:400 13px/1.45 Inter;color:#9a9a9a;margin:-4px 0 6px}
.nf-ab details{border-top:1px solid #262626}
.nf-ab details:first-of-type{border-top:0}
.nf-ab summary{list-style:none;display:flex;align-items:center;gap:8px;padding:12px 0;cursor:pointer;font:700 16px Inter;color:#fff;-webkit-tap-highlight-color:transparent}
.nf-ab summary::-webkit-details-marker{display:none}
.nf-ab summary small{font:600 13px Inter;color:#8c8c8c}
.nf-ab summary svg{width:16px;height:16px;color:#8c8c8c;transition:transform .2s}
.nf-ab details[open] summary svg{transform:rotate(180deg)}
.nf-ab-note{font:400 12.5px/1.4 Inter;color:#8c8c8c;margin:-6px 0 4px}
.nf-ab label{display:flex;align-items:flex-start;gap:12px;padding:9px 0;cursor:pointer}
.nf-ab input[type=checkbox]{flex:0 0 auto;width:20px!important;height:20px!important;margin:1px 0 0!important;accent-color:#e50914;cursor:pointer}
`;
    let box = null, needReload = false;
    const h = (tag, props = {}, kids = []) => {
      const e = document.createElement(tag);
      Object.entries(props).forEach(([k, v]) => { if (v == null || v === false) return; if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); });
      [].concat(kids).forEach(c => c != null && e.append(c)); return e;
    };
    const get = (k, d) => (gmGet ? gmGet(k, d) : d);
    const set = (k, v) => { if (gmSet) gmSet(k, v); };
    const keyReq = key => new Promise((res, rej) => {
      if (typeof GM_xmlhttpRequest !== 'function') return rej(new Error('a Tampermonkey nem enged hálózati kérést'));
      const v4 = key.length > 40;
      GM_xmlhttpRequest({ method: 'GET', timeout: 10000, url: 'https://api.themoviedb.org/3/configuration' + (v4 ? '' : '?api_key=' + encodeURIComponent(key)),
        headers: v4 ? { Authorization: 'Bearer ' + key, accept: 'application/json' } : { accept: 'application/json' },
        onload: r => r.status >= 200 && r.status < 300 ? res() : rej(new Error(r.status === 401 ? 'érvénytelen kulcs' : 'HTTP ' + r.status)),
        onerror: () => rej(new Error('hálózati hiba')), ontimeout: () => rej(new Error('időtúllépés')) });
    });
    const sw = (label, desc, on, onChange) => {
      const b = h('button', { type: 'button', class: 'nf-sw', role: 'switch', 'aria-checked': String(!!on), 'aria-label': label });
      b.addEventListener('click', () => { const v = b.getAttribute('aria-checked') !== 'true'; b.setAttribute('aria-checked', String(v)); onChange(v); });
      return h('div', { class: 'nf-set-row' }, [h('div', {}, [h('div', { class: 'nf-set-l', text: label }), desc ? h('div', { class: 'nf-set-d', html: desc }) : null]), b]);
    };
    const sel = (label, desc, value, options, onChange) => {
      const s = h('select', { 'aria-label': label }, options.map(([v, t]) => h('option', { value: v, text: t, selected: v === value ? '' : null })));
      s.addEventListener('change', () => onChange(s.value));
      return h('div', { class: 'nf-set-row' }, [h('div', {}, [h('div', { class: 'nf-set-l', text: label }), desc ? h('div', { class: 'nf-set-d', html: desc }) : null]), s]);
    };
    // Reklámszűrő: csoportonként lenyitható lista, a csoport címében a bekapcsolt szűrők száma (pl. 3/3)
    const CHEV = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>';
    function adblockSection() {
      const sec = h('section', { class: 'nf-ab' }, [h('h3', { text: 'Reklámszűrő' }),
        h('div', { class: 'nf-ab-intro', text: 'Mindkét oldalon és a beágyazott lejátszókban is érvényes. A változás az oldal frissítése után lép életbe.' })]);
      AdBlock.GROUPS.forEach(g => {
        const items = AdBlock.ITEMS.filter(it => it.group === g.id); if (!items.length) return;
        const count = h('small');
        const upd = () => { count.textContent = `${items.filter(it => AdBlock.on(it.id)).length}/${items.length}`; };
        const det = h('details', { open: '' }, [h('summary', {}, [h('span', { text: g.title }), count, h('span', { html: CHEV })]), g.note ? h('div', { class: 'nf-ab-note', text: g.note }) : null]);
        items.forEach(it => {
          const cb = h('input', { type: 'checkbox', checked: AdBlock.on(it.id) ? '' : null, 'aria-describedby': 'nf-ab-d-' + it.id });
          cb.addEventListener('change', () => { AdBlock.set(it.id, cb.checked); upd(); markReload(); });
          det.append(h('label', {}, [cb, h('div', {}, [h('div', { class: 'nf-set-l', text: it.label }), h('div', { class: 'nf-set-d', id: 'nf-ab-d-' + it.id, text: it.desc })])]));
        });
        upd(); sec.append(det);
      });
      return sec;
    }
    const markReload = () => { needReload = true; const r = box && box.querySelector('.nf-reload'); if (r) r.hidden = false; };
    function build(focus) {
      const site = SITE === 'filmi' ? 'filmi.hu' : 'JobbMintATv';
      const panel = h('div', { class: 'nf-set', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'nf-set-t' });
      panel.append(h('button', { type: 'button', class: 'nf-set-x', 'aria-label': 'Bezárás', html: ICO.close, onclick: close }),
        h('h2', { id: 'nf-set-t', text: 'Beállítások' }),
        h('p', { class: 'nf-set-sub', text: `Netflix-stílus · ${site} · a beállítások csak ebben a böngészőben tárolódnak` }));
      // TMDB
      const key = String(get('tmdbKey', '') || '');
      const inp = h('input', { type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: 'API Key (32 karakter) vagy Read Access Token', 'aria-label': 'TMDB API-kulcs', value: key });
      const st = h('div', { class: 'nf-st', role: 'status', text: key ? 'Kulcs megadva.' : 'Nincs kulcs megadva – kulcs nélkül a képek állók maradnak.' });
      const showB = h('button', { type: 'button', class: 'nf-sbtn', text: 'Mutat', onclick: () => { inp.type = inp.type === 'password' ? 'text' : 'password'; showB.textContent = inp.type === 'password' ? 'Mutat' : 'Elrejt'; } });
      const saveB = h('button', { type: 'button', class: 'nf-sbtn nf-pri', text: 'Mentés és ellenőrzés' });
      saveB.addEventListener('click', async () => {
        const k = inp.value.trim();
        set('tmdbKey', k); set('nf-tr', {}); set('tmdbAsked', true); markReload();
        if (!k) { st.className = 'nf-st'; st.textContent = 'A kulcs törölve, az előzetesek kikapcsolva.'; return; }
        st.className = 'nf-st'; st.textContent = 'Ellenőrzés…'; saveB.disabled = true;
        try { await keyReq(k); st.className = 'nf-st ok'; st.textContent = 'A kulcs működik. Frissítsd az oldalt, és indulnak az előzetesek.'; }
        catch (e) { st.className = 'nf-st err'; st.textContent = 'Nem sikerült ellenőrizni (' + e.message + '). Nézd meg, pontosan másoltad-e.'; }
        saveB.disabled = false;
        document.querySelectorAll('.nf-gear').forEach(g => g.classList.toggle('nf-dot', !k));
      });
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') saveB.click(); });
      const tmdb = h('section', {}, [h('h3', { text: 'Előzetesek és háttérképek' }),
        h('div', { class: 'nf-set-row', style: 'display:block' }, [h('div', { class: 'nf-set-l', text: 'TMDB API-kulcs' }),
          h('div', { class: 'nf-set-d', html: 'Ingyenes: regisztrálj a <a href="https://www.themoviedb.org/signup" target="_blank" rel="noopener">themoviedb.org</a> oldalon, majd a <a href="https://www.themoviedb.org/settings/api" target="_blank" rel="noopener">Beállítások → API</a> oldalon igényelj kulcsot (Developer, személyes használat). Mindkét oldalon működik.' }),
          h('div', { class: 'nf-key' }, [inp, showB, saveB]), st]),
        sw('Előzetesek', 'Kulccsal a kiemelt sávban, a mini-kártyán és a részletek ablakban elindul a hivatalos előzetes.', get('nf-trailers', true) !== false, v => { set('nf-trailers', v); markReload(); }),
        sw('Előzetesek hanggal', 'Kikapcsolva némítva indulnak (a hangszóró gombbal bármikor hangosíthatod).', get('nf-muted', true) === false, v => { set('nf-muted', !v); markReload(); })]);
      panel.append(tmdb);
      // Lejátszás (filmi.hu)
      panel.append(h('section', {}, [h('h3', { text: 'Lejátszás' }),
        sel('Bevezető átugrása', 'A <a href="https://theintrodb.org" target="_blank" rel="noopener">TheIntroDB</a> közösségi időpontjai alapján. A magyar változat néha eltér az eredetitől, ezért a gomb a biztosabb.', (() => { const m = get('nf-skipintro', 'button'); return /^(button|auto|off)$/.test(m) ? m : 'button'; })(),
          [['button', 'Gomb a lejátszón'], ['auto', 'Automatikus'], ['off', 'Kikapcsolva']], v => set('nf-skipintro', v)),
        sw('Következő rész automatikusan', 'A stáblistánál 10 másodperc visszaszámlálás után indul a következő rész, és a lejátszó magától elindul. Telefonon némítva indul, ha a böngésző hanggal nem engedi: a hangot a lejátszó bal felső gombjával kapcsolhatod be.', get('nf-autonext', true) !== false, v => set('nf-autonext', v))]));
      panel.append(Streaming.section(h, sw));
      panel.append(adblockSection());
      // Előzmények
      const delB = h('button', { type: 'button', class: 'nf-sbtn nf-danger', text: 'Előzmények törlése' });
      let armed = false;
      delB.addEventListener('click', () => {
        if (!armed) { armed = true; delB.textContent = 'Biztosan törlöd? Kattints újra'; setTimeout(() => { armed = false; delB.textContent = 'Előzmények törlése'; }, 4000); return; }
        set('nf-watch', {}); set('nf-prog', {}); set('nf-extprog', {}); armed = false; delB.textContent = 'Törölve'; delB.disabled = true; markReload();
      });
      const cnt = Object.keys(get('nf-watch', {}) || {}).length + Object.keys(Ext.historyEntries()).length;
      panel.append(h('section', {}, [h('h3', { text: 'Előzmények' }),
        h('div', { class: 'nf-set-row' }, [h('div', {}, [h('div', { class: 'nf-set-l', text: `${cnt} cím a „Folytasd” és a „Saját előzményeim” sorban` }),
          h('div', { class: 'nf-set-d', text: `Csak a(z) ${site} előzményeit törli, a pozíciókkal együtt. Egy-egy címet a kártya × gombjával is eltávolíthatsz.` })]), delB])]));
      panel.append(h('div', { class: 'nf-set-foot' }, [h('span', { class: 'nf-reload', hidden: needReload ? null : '', text: 'Néhány változás az oldal frissítése után lép életbe.' }),
        h('div', { style: 'display:flex;gap:8px;margin-left:auto' }, [h('button', { type: 'button', class: 'nf-sbtn', text: 'Oldal frissítése', onclick: () => location.reload() }), h('button', { type: 'button', class: 'nf-sbtn nf-pri', text: 'Kész', onclick: close })])]));
      box.replaceChildren(panel);
      setTimeout(() => (focus === 'tmdb' ? inp : panel.querySelector('.nf-set-x')).focus(), 30);
    }
    function open(focus) {
      if (!box) {
        const st = document.createElement('style'); st.textContent = CSS; document.head.append(st);
        box = h('div', { id: 'nf-settings', hidden: '' });
        box.addEventListener('click', e => { if (e.target === box) close(); });
        box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
        document.body.append(box);
      }
      build(focus); box.hidden = false; document.documentElement.style.overflow = 'hidden';
    }
    function close() { if (!box || box.hidden) return; box.hidden = true; document.documentElement.style.overflow = ''; }
    // fogaskerék a fejlécbe; piros pötty, ha még nincs TMDB-kulcs
    function gear() {
      const g = h('button', { type: 'button', class: 'nf-gear' + (get('tmdbKey', '') ? '' : ' nf-dot'), 'aria-label': 'Beállítások', title: 'Beállítások', html: ICO.gear, onclick: () => open() });
      if (!document.getElementById('nf-gear-css')) { const st = document.createElement('style'); st.id = 'nf-gear-css'; st.textContent = CSS.split('#nf-settings,')[0]; (document.head || document.documentElement).append(st); }
      return g;
    }
    if (typeof GM_registerMenuCommand === 'function') GM_registerMenuCommand('Beállítások', () => open());
    return { open, gear };
  })();

  /* ================= Szereplők, egyéb adatok és ajánló (közös a két oldalon) =================
     TMDB-ből (ha van kulcs): szereplők fotóval és szereppel, rendező/alkotó, ország, nyelv, bemutató, hossz, csatorna, pontszám.
     Ajánló: ugyanazon kategóriák címei (több közös kategória = előrébb), a főszereplők további filmjei az oldalon,
     a főoldalon pedig „Neked ajánljuk” és „Mert megnézted: …” a nézési előzmények műfajai és szereplői alapján. */
  const Extras = (() => {
    const CSS = `
.nf-x,.nf-x *,.nf-x-sec,.nf-x-sec *{box-sizing:border-box;float:none!important}
.nf-x-h{clear:both;width:auto!important}
.nf-x-sec,.nf-cast,.nf-about{width:auto!important;clear:both}
.nf-x-sec{padding:6px 48px 26px}
.nf-x-h{font:800 22px Inter!important;color:#fff!important;margin:0 0 14px!important;background:none!important;border:0!important;padding:0!important;letter-spacing:-.01em}
.nf-cast{display:flex;gap:14px;overflow-x:auto;scrollbar-width:thin;scrollbar-color:#3a3a3a transparent;padding:4px 2px 10px;scroll-snap-type:x proximity}
.nf-cast::-webkit-scrollbar{height:6px}.nf-cast::-webkit-scrollbar-thumb{background:#3a3a3a;border-radius:3px}
.nf-cm-p{flex:0 0 104px;text-align:center;scroll-snap-align:start;color:#e5e5e5!important;text-decoration:none!important}
.nf-cm-p .nf-av{width:96px;height:96px;margin:0 auto 8px;border-radius:50%;overflow:hidden;background:linear-gradient(145deg,#3a3a3a,#1f1f1f);display:flex;align-items:center;justify-content:center;font:800 28px Inter;color:#bdbdbd;box-shadow:0 4px 14px rgba(0,0,0,.4);transition:transform .2s,box-shadow .2s}
.nf-cm-p .nf-av img{width:100%;height:100%;object-fit:cover;display:block}
button.nf-cm-p{border:0;background:none;padding:0;font:inherit;cursor:pointer}
a.nf-cm-p:hover .nf-av,button.nf-cm-p:hover .nf-av,button.nf-cm-p:focus-visible .nf-av{transform:scale(1.06);box-shadow:0 0 0 3px #fff,0 6px 18px rgba(0,0,0,.6)}
.nf-cm-p b{display:block;font:700 13px/1.25 Inter;color:#fff}
.nf-cm-p small{display:block;font:500 12px/1.3 Inter;color:#9a9a9a;margin-top:2px}
.nf-about{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:4px 32px;font:400 14px/1.5 Inter;color:#ddd}
.nf-about p{margin:0 0 10px;word-break:break-word}
.nf-about .nf-lbl{color:#777}
.nf-about a{color:#ddd!important;font-weight:600}.nf-about a:hover{text-decoration:underline!important}
.nf-about .nf-tagline{grid-column:1/-1;font:italic 500 15px Inter;color:#bbb;margin-bottom:12px}
.nf-x-src{font:500 12px Inter;color:#6f6f6f;margin-top:4px}
.nf-x-rows .nf-row{margin:0 0 18px}
.nf-x-rows .nf-row .nf-row-head{padding-left:48px}
@media (max-width:760px){.nf-x-sec{padding:6px 20px 22px}.nf-x-rows .nf-row .nf-row-head{padding-left:20px}}
`;
    let cssDone = false;
    const css = () => { if (cssDone) return; cssDone = true; const st = document.createElement('style'); st.textContent = CSS; (document.head || document.documentElement).append(st); };
    const h = (tag, props = {}, kids = []) => {
      const e = document.createElement(tag);
      Object.entries(props).forEach(([k, v]) => { if (v == null || v === false) return; if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v); });
      [].concat(kids).forEach(c => c != null && e.append(c)); return e;
    };
    const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const nkey = u => String(u || '').replace(/^https?:/, '').replace(/[?#].*$/, '').replace(/\/+$/, '').toLowerCase();
    const dn = (type, code) => { try { return new Intl.DisplayNames(['hu'], { type }).of(code); } catch (e) { return code; } };

    /* ---- TMDB: részletes adatok ---- */
    const key = () => String((gmGet ? gmGet('tmdbKey', '') : '') || '').trim();
    const tmdbReq = path => new Promise((res, rej) => {
      const k = key(); if (!k || typeof GM_xmlhttpRequest !== 'function') return rej(new Error('nincs kulcs'));
      const v4 = k.length > 40;
      GM_xmlhttpRequest({ method: 'GET', timeout: 12000, responseType: 'json',
        url: 'https://api.themoviedb.org/3' + path + (v4 ? '' : (path.includes('?') ? '&' : '?') + 'api_key=' + encodeURIComponent(k)),
        headers: v4 ? { Authorization: 'Bearer ' + k, accept: 'application/json' } : { accept: 'application/json' },
        onload: r => { if (r.status >= 200 && r.status < 300) { try { res(typeof r.response === 'object' && r.response ? r.response : JSON.parse(r.responseText)); } catch (e) { rej(e); } } else rej(new Error('HTTP ' + r.status)); },
        onerror: () => rej(new Error('hálózati hiba')), ontimeout: () => rej(new Error('időtúllépés')) });
    });
    const pending = new Map();
    function tmdbMeta(imdbId, direct) {
      const cacheKey = direct ? direct.type + ':' + direct.id : imdbId;
      if (!cacheKey || !key()) return Promise.resolve(null);
      const cache = (gmGet && gmGet('nf-meta', {})) || {}; const hit = cache[cacheKey];
      if (hit && (!hit.m || hit.m.genres) && Date.now() - hit.t < (hit.m ? 14 : 3) * 864e5) return Promise.resolve(hit.m); // (a régebbi tárolt adatokban nincs műfaj és szereplő-azonosító)
      if (pending.has(cacheKey)) return pending.get(cacheKey);
      const pr = (async () => {
        let target = direct;
        if (!target) {
          const f = await tmdbReq(`/find/${imdbId}?external_source=imdb_id`);
          const tv = f.tv_results?.[0]?.id || f.tv_episode_results?.[0]?.show_id;
          const movie = f.movie_results?.[0]?.id;
          if (!tv && !movie) return null;
          target = { type: tv ? 'tv' : 'movie', id: tv || movie };
        }
        const { type, id } = target;
        const d = await tmdbReq(`/${type}/${id}?language=hu-HU&append_to_response=${type === 'tv' ? 'aggregate_credits' : 'credits'}`);
        const cr = type === 'tv' ? d.aggregate_credits : d.credits;
        const cast = ((cr && cr.cast) || []).slice(0, 18).map(c => ({ id: c.id, name: c.name, role: c.character || (c.roles && c.roles[0] && c.roles[0].character) || '', img: c.profile_path || '', eps: c.total_episode_count || 0 }));
        const crew = (cr && cr.crew) || [];
        const jobs = (re) => [...new Set(crew.filter(c => (c.job && re.test(c.job)) || (c.jobs && c.jobs.some(j => re.test(j.job)))).map(c => c.name))].slice(0, 3);
        const m = { type, id, cast, genres: (d.genres || []).map(g => g.name).filter(Boolean).slice(0, 4),
          directors: type === 'tv' ? (d.created_by || []).map(c => c.name).slice(0, 3) : jobs(/^Director$/),
          writers: type === 'tv' ? [] : jobs(/^(Screenplay|Writer|Novel|Story)$/),
          music: jobs(/^Original Music Composer$/).slice(0, 2),
          runtime: type === 'tv' ? ((d.episode_run_time || [])[0] || 0) : (d.runtime || 0),
          date: type === 'tv' ? d.first_air_date : d.release_date, last: type === 'tv' ? d.last_air_date : '',
          status: d.status || '', seasons: d.number_of_seasons || 0, episodes: d.number_of_episodes || 0,
          countries: (d.production_countries || []).map(c => c.iso_3166_1).concat(d.origin_country || []).filter((v, i, a) => v && a.indexOf(v) === i).slice(0, 4),
          lang: d.original_language || '', tagline: d.tagline || '', overview: d.overview || '',
          studios: (type === 'tv' ? (d.networks || []) : (d.production_companies || [])).map(c => c.name).slice(0, 3),
          vote: d.vote_average ? Math.round(d.vote_average * 10) / 10 : 0, votes: d.vote_count || 0 };
        return m;
      })().then(m => { const c = (gmGet && gmGet('nf-meta', {})) || {}; c[cacheKey] = { m, t: Date.now() };
        const ks = Object.keys(c); if (ks.length > 600) ks.sort((a, b) => c[a].t - c[b].t).slice(0, ks.length - 600).forEach(x => delete c[x]);
        if (gmSet) gmSet('nf-meta', c); return m; })
        .catch(() => null).finally(() => pending.delete(cacheKey));
      pending.set(cacheKey, pr); return pr;
    }

    /* ---- Szereplőfotó a Wikipédiából (ha nincs TMDB-kulcs, vagy a TMDB-ben nincs kép) ----
       Csak akkor fogadja el, ha a cikk leírása szerint színészről / alkotóról szól, így a névrokonok kimaradnak. */
    const WIKI_OK = /(actor|actress|comedian|director|filmmaker|presenter|television|singer|model|voice|színész|színésznő|rendező|műsorvezető|énekes|humorista|szinkron)/i;
    const wikiMem = new Map();
    let wikiActive = 0; const wikiQueue = [];
    const wikiRun = () => { while (wikiActive < 4 && wikiQueue.length) { const job = wikiQueue.shift(); wikiActive++; job().finally(() => { wikiActive--; wikiRun(); }); } };
    function wikiPhoto(name) {
      const k = norm(name); if (!k) return Promise.resolve(null);
      if (wikiMem.has(k)) return wikiMem.get(k);
      const cache = (gmGet && gmGet('nf-ppl', {})) || {}; const hit = cache[k];
      if (hit && Date.now() - hit.t < (hit.u ? 60 : 10) * 864e5) { const pr = Promise.resolve(hit.u); wikiMem.set(k, pr); return pr; }
      const pr = new Promise(resolve => { wikiQueue.push(async () => {
        let url = null;
        for (const [lang, t] of [['en', name], ['en', name + ' (actor)'], ['en', name + ' (actress)'], ['hu', name]]) {
          try {
            const r = await fetch(`https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(t.replace(/ /g, '_'))}`, { headers: { accept: 'application/json' }, credentials: 'omit' });
            if (!r.ok) continue;
            const j = await r.json();
            if (j.type !== 'standard' || !WIKI_OK.test(j.description || '') || !j.thumbnail) continue;
            url = j.thumbnail.source; break;
          } catch (e) {}
        }
        const c = (gmGet && gmGet('nf-ppl', {})) || {}; c[k] = { u: url, t: Date.now() };
        const ks = Object.keys(c); if (ks.length > 3000) ks.sort((a, b) => c[a].t - c[b].t).slice(0, ks.length - 3000).forEach(x => delete c[x]);
        if (gmSet) gmSet('nf-ppl', c);
        resolve(url);
      }); wikiRun(); });
      wikiMem.set(k, pr); return pr;
    }

    /* ---- Szereplők sáv ---- */
    // onPerson({ id, name }): a lejátszónézetben a szereplőre kattintva a további munkái (ott nincs az oldalnak szereplőoldala)
    function castStrip(d, site, onPerson) {
      const sec = h('section', { class: 'nf-x-sec', 'aria-label': 'Szereplők' }, [h('h3', { class: 'nf-x-h', text: 'Szereplők' })]);
      const strip = h('div', { class: 'nf-cast' }); sec.append(strip);
      const siteCast = (d.cast || []).filter(c => c && c.name);
      const linkOf = name => { const n = norm(name); const m = siteCast.find(c => norm(c.name) === n); return m ? m.href : ''; };
      const credit = h('div', { class: 'nf-x-src', hidden: '', text: 'Szereplőfotók: TMDB, illetve Wikimedia Commons (Wikipédia)' });
      sec.append(credit);
      const setImg = (av, src, name, onFail) => { const i = h('img', { alt: '', loading: 'lazy', src }); i.onerror = () => { i.remove(); av.textContent = initials(name); if (onFail) onFail(); }; av.replaceChildren(i); };
      const wikiFill = (av, name) => { av.dataset.wiki = name; };
      const person = (name, role, img, href, pid) => {
        const av = h('span', { class: 'nf-av', 'aria-hidden': 'true' });
        if (img) setImg(av, 'https://image.tmdb.org/t/p/w185' + img, name, () => { wikiFill(av, name); if (seen) lookupWiki(); }); else { av.textContent = initials(name); wikiFill(av, name); }
        const kids = [av, h('b', { text: name }), role ? h('small', { text: role }) : null];
        return href ? h('a', { class: 'nf-cm-p', href, title: `${name} további filmjei` }, kids)
          : onPerson ? h('button', { type: 'button', class: 'nf-cm-p', title: `${name} további filmjei`, onclick: () => onPerson({ id: pid || 0, name }) }, kids) : h('div', { class: 'nf-cm-p' }, kids);
      };
      const initials = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
      // a sáv láthatóvá válásakor a fotó nélküli szereplőkhöz Wikipédia-képet keres
      let seen = false;
      const lookupWiki = () => { strip.querySelectorAll('.nf-av[data-wiki]').forEach(av => { const name = av.dataset.wiki; delete av.dataset.wiki;
        wikiPhoto(name).then(u => { if (u && av.isConnected && !av.querySelector('img')) { setImg(av, u, name); credit.hidden = false; } }); }); };
      new IntersectionObserver((en, io) => { if (en[0].isIntersecting) { seen = true; io.disconnect(); lookupWiki(); } }, { rootMargin: '300px 0px' }).observe(strip);
      const fill = list => { strip.replaceChildren(...list); if (seen) lookupWiki(); if (strip.querySelector('img[src*="image.tmdb.org"]')) credit.hidden = false; };
      if (siteCast.length) fill(siteCast.slice(0, 16).map(c => person(c.name, '', '', c.href)));
      tmdbMeta(d.imdbId, d.tmdbTarget).then(m => {
        if (!m || !m.cast.length || !sec.isConnected && !sec.parentNode) return;
        const used = new Set();
        const list = m.cast.map(c => { used.add(norm(c.name)); return person(c.name, c.role + (c.eps ? ` · ${c.eps} rész` : ''), c.img, linkOf(c.name), c.id); });
        siteCast.filter(c => !used.has(norm(c.name))).slice(0, 6).forEach(c => list.push(person(c.name, '', '', c.href)));
        fill(list);
      });
      if (!siteCast.length && !d.imdbId) sec.hidden = true;
      if (!siteCast.length) tmdbMeta(d.imdbId, d.tmdbTarget).then(m => { if (!m || !m.cast.length) sec.remove(); });
      return sec;
    }

    /* ---- Egyéb adatok ---- */
    function aboutBox(d, siteFields) {
      const sec = h('section', { class: 'nf-x-sec', 'aria-label': 'Egyéb adatok' }, [h('h3', { class: 'nf-x-h', text: 'Egyéb adatok: ' + d.title })]);
      const grid = h('div', { class: 'nf-about' }); sec.append(grid);
      const line = (label, val) => { if (!val || (Array.isArray(val) && !val.length)) return null;
        const p = h('p', {}, [h('span', { class: 'nf-lbl', text: label + ': ' })]);
        if (Array.isArray(val)) val.forEach((x, i) => { if (i) p.append(', '); p.append(x && x.href ? h('a', { href: x.href, text: x.name }) : (x && x.name) || String(x)); }); else p.append(String(val));
        return p; };
      const render = m => {
        const rows = [];
        if (m && m.tagline) rows.push(h('p', { class: 'nf-tagline', text: '„' + m.tagline + '”' }));
        const fmtD = s => { if (!s) return ''; const dt = new Date(s); return isNaN(dt) ? s : dt.toLocaleDateString('hu-HU', { year: 'numeric', month: 'long', day: 'numeric' }); };
        const status = { 'Returning Series': 'folyamatban', Ended: 'befejeződött', Canceled: 'elkaszálták', 'In Production': 'készül', Released: 'bemutatva', Planned: 'tervezett' };
        if (m) {
          rows.push(line('Műfaj', m.genres || []), line(m.type === 'tv' ? 'Alkotó' : 'Rendező', m.directors), line('Forgatókönyv', m.writers), line('Zene', m.music));
          rows.push(line(m.type === 'tv' ? 'Első adás' : 'Bemutató', fmtD(m.date)));
          if (m.type === 'tv' && (m.seasons || m.episodes)) rows.push(line('Évadok', `${m.seasons} évad · ${m.episodes} rész` + (status[m.status] ? ` · ${status[m.status]}` : '')));
          rows.push(line(m.type === 'tv' ? 'Egy rész hossza' : 'Hossz', m.runtime ? (m.runtime >= 60 && m.type !== 'tv' ? `${Math.floor(m.runtime / 60)} óra ${m.runtime % 60} perc` : `${m.runtime} perc`) : ''));
          rows.push(line('Ország', m.countries.map(c => dn('region', c))), line('Eredeti nyelv', m.lang ? dn('language', m.lang) : ''), line(m.type === 'tv' ? 'Csatorna' : 'Stúdió', m.studios));
          rows.push(line('TMDB-pontszám', m.vote ? `${m.vote.toLocaleString('hu-HU')} / 10 (${m.votes.toLocaleString('hu-HU')} szavazat)` : ''));
        }
        (siteFields || []).forEach(([l, v]) => rows.push(line(l, v)));
        grid.replaceChildren(...rows.filter(Boolean));
        if (m) sec.append(h('div', { class: 'nf-x-src', text: 'Adatok: TMDB és az oldal saját adatlapja' }));
        if (!grid.children.length) sec.remove();
      };
      render(null);
      tmdbMeta(d.imdbId, d.tmdbTarget).then(m => { if (m) render(m); });
      return sec;
    }

    /* ---- Ajánló sorok ---- */
    // lusta sor: akkor tölt, amikor a közelébe görgetsz; A: adapter
    function lazy(A, title, load, scrollRoot) {
      const holder = h('div', { class: 'nf-x-lazy' });
      const io = new IntersectionObserver(async en => {
        if (!en[0].isIntersecting) return; io.disconnect();
        let items = []; try { items = await load(); } catch (e) {}
        if (!items || items.length < 2) { holder.remove(); return; }
        holder.replaceWith(A.row({ title, items: items.slice(0, 24) }));
      }, { root: scrollRoot || null, rootMargin: '400px 0px' });
      requestAnimationFrame(() => io.observe(holder));
      holder.style.minHeight = '1px';
      return holder;
    }
    const dedupe = (items, exclude) => { const seen = new Set(exclude || []); return items.filter(it => { const k = nkey(it.href); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
    // A kategóriák első oldalai: aki több közös kategóriában is szerepel, előrébb kerül
    async function byCategories(A, d) {
      const cats = (d.cats || []).slice(0, 4); if (!cats.length) return [];
      const lists = await Promise.all(cats.map(c => A.categoryItems(c, d).catch(() => [])));
      const score = new Map(), keep = new Map();
      lists.forEach((l, i) => l.forEach((it, rank) => { const k = nkey(it.href); keep.set(k, keep.get(k) || it); score.set(k, (score.get(k) || 0) + 10 - i * 1.5 - rank * 0.05); }));
      const self = [nkey(d.url), nkey(d.play)];
      return dedupe([...keep.entries()].sort((a, b) => (score.get(b[0]) + (+b[1].imdb || 0) * 0.3) - (score.get(a[0]) + (+a[1].imdb || 0) * 0.3)).map(x => x[1]), self);
    }
    function recoRows(A, d, opts = {}) {
      const box = h('div', { class: 'nf-x-rows' });
      const self = [nkey(d.url), nkey(d.play)];
      // Máshol-adatlap (src/core/ext.js details): a TMDB hasonló címei az oldal kártyáival
      if (d.similarLoad) box.append(lazy(A, d.isFilm ? 'Hasonló filmek' : 'Hasonló sorozatok', d.similarLoad, opts.scrollRoot));
      box.append(lazy(A, 'Hasonló kategóriában', () => byCategories(A, d), opts.scrollRoot));
      // a főszereplők sorrendje a TMDB szerint (az oldal listájában néha rendezők is vannak); kulcs nélkül az oldal sorrendje
      Promise.race([tmdbMeta(d.imdbId, d.tmdbTarget), new Promise(r => setTimeout(() => r(null), 2500))]).then(m => {
        let list = (d.cast || []).filter(c => c.href);
        if (m && m.cast.length) { const order = m.cast.map(c => norm(c.name)); const inT = list.filter(c => order.includes(norm(c.name))).sort((x, y) => order.indexOf(norm(x.name)) - order.indexOf(norm(y.name))); if (inT.length) list = inT; }
        list.slice(0, 3).forEach(c => box.append(lazy(A, `További címek ${c.name} szereplésével`, async () => dedupe(await A.personItems(c), self), opts.scrollRoot)));
      });
      return box;
    }
    function forDetail(A, d, opts = {}) {
      css();
      return { cast: castStrip(d, A.site), after: h('div', { class: 'nf-x' }, [recoRows(A, d, opts), aboutBox(d, A.siteFields ? A.siteFields(d) : [])]) };
    }

    /* ---- Főoldal: Neked ajánljuk / Mert megnézted ---- */
    function homeRows(A) {
      css();
      const history = Object.entries(A.watchAll() || {});
      const entries = history.sort((a, b) => b[1].u - a[1].u).slice(0, 30);
      const extSeeds = Ext.homeSeeds(); // a Máshol nézett címek is ebbe a sorba adnak ajánlást (src/core/ext.js homeCandidates)
      if (!entries.length && !extSeeds.length) return [];
      const catW = new Map(), castW = new Map();
      entries.forEach(([, w], i) => {
        const engagement = w.dur > 0 ? Math.min(1, (w.t || 0) / w.dur) : 0;
        const wt = (0.25 + engagement) / (1 + i * 0.25);
        (w.cats || []).forEach(c => { const k = c.ref; const cur = catW.get(k) || { c, w: 0, film: 0, ser: 0 }; cur.w += wt; if (w.film) cur.film++; else cur.ser++; catW.set(k, cur); });
        (w.cast || []).slice(0, 4).forEach(c => { if (!c.href) return; const cur = castW.get(c.href) || { c, w: 0 }; cur.w += wt; castW.set(c.href, cur); });
      });
      const watched = new Set(history.flatMap(([, w]) => [nkey(w.href), nkey(w.root)]).filter(Boolean));
      const topCats = [...catW.values()].sort((a, b) => b.w - a.w).slice(0, 3);
      const topCast = [...castW.values()].filter(x => x.w > 0.5).sort((a, b) => b.w - a.w).slice(0, 3);
      const rows = [];
      if (topCats.length || topCast.length || extSeeds.length) rows.push(lazy(A, 'Neked ajánljuk', async () => {
        const candidates = new Map();
        // a két forrás pontjai más skálán vannak: mindkettőt a saját legjobbjához mérjük, úgy fésüljük össze
        // (a Máshol-címeknél a # utáni rész maga a cím, ezért ott a teljes href a kulcs)
        const merge = list => { const max = Math.max(...list.map(x => x.score), 1e-9);
          list.forEach(x => { const k = /#nfx=/.test(x.it.href) ? x.it.href : nkey(x.it.href); if (!k || watched.has(k)) return; const sc = x.score / max, cur = candidates.get(k);
            if (cur) { cur.final += sc; if (sc > cur.best) { cur.best = sc; cur.reason = x.reason || x.it.sub; } }
            else candidates.set(k, { it: x.it, final: sc, best: sc, reason: x.reason || x.it.sub }); }); };
        const site = new Map();
        const add = (items, weight, reason) => {
          const seen = new Set();
          items.forEach((it, rank) => {
            const k = nkey(it.href);
            if (!k || watched.has(k) || seen.has(k)) return;
            seen.add(k);
            const points = weight / (1 + rank * 0.025);
            const candidate = site.get(k) || { it, score: 0, strongest: 0 };
            candidate.score += points;
            if (points > candidate.strongest) { candidate.strongest = points; candidate.reason = reason; }
            site.set(k, candidate);
          });
        };
        const [, ext] = await Promise.all([Promise.all([
          ...topCats.map(async x => add(await A.categoryItems(x.c, { isFilm: x.film >= x.ser }).catch(() => []), x.w, x.c.name + ' műfajban')),
          ...topCast.map(async x => add(await A.personItems(x.c).catch(() => []), x.w * 1.6, x.c.name + ' szereplésével')),
        ]), extSeeds.length ? Ext.homeCandidates().catch(() => []) : []]);
        merge([...site.values()]); merge(ext);
        return [...candidates.values()].sort((a, b) => b.final - a.final || a.it.title.localeCompare(b.it.title, 'hu'))
          .slice(0, 24).map(x => ({ ...x.it, sub: x.reason }));
      }));
      const last = entries.find(([, w]) => (w.cats && w.cats.length) || w.cast);
      if (last) rows.push(lazy(A, `Mert megnézted: ${last[1].title}`, async () => {
        const d = await A.detailsFor(last[1]); if (!d) return [];
        const sim = A.similarOf ? await A.similarOf(d) : [];
        const cats = await byCategories(A, d);
        return dedupe([...sim, ...cats], [...watched]);
      }));
      if (topCast[0]) rows.push(lazy(A, `Kedvenc szereplőd: ${topCast[0].c.name}`, async () => dedupe(await A.personItems(topCast[0].c), [...watched])));
      return rows;
    }

    /* ---- Keresés szereplőre / rendezőre (TMDB) ----
       A TMDB személykeresője megadja, kire gondolsz, és milyen filmekben, sorozatokban szerepelt vagy rendezett;
       ezeket a címeket a szkript az adott oldal saját keresőjével keresi meg, és csak a ténylegesen fent lévőket mutatja. */
    const PP_CSS = `
.nf-pp,.nf-pp *{box-sizing:border-box;float:none!important}
.nf-pp{margin:0 0 30px}
.nf-pp-chips{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 16px}
.nf-pp-chip{display:inline-flex;align-items:center;gap:10px;padding:5px 16px 5px 5px;border-radius:30px;background:#262626;border:2px solid transparent;color:#fff;cursor:pointer;font:600 14px/1.2 Inter,sans-serif;text-align:left}
.nf-pp-chip:hover{background:#333}.nf-pp-chip[aria-pressed=true]{border-color:#fff;background:#333}
.nf-pp-av{width:42px;height:42px;flex:none;border-radius:50%;overflow:hidden;background:linear-gradient(145deg,#3a3a3a,#1f1f1f);display:flex;align-items:center;justify-content:center;font:800 15px Inter;color:#bdbdbd}
.nf-pp-av img{width:100%;height:100%;object-fit:cover;display:block}
.nf-pp-chip small{display:block;font:500 12px Inter;color:#a3a3a3;margin-top:2px}
.nf-pp-h{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;font:800 19px Inter!important;color:#fff!important;margin:0 0 14px!important;padding:0!important;background:none!important;border:0!important}
.nf-pp-h small{font:500 13px Inter;color:#9a9a9a}
.nf-pp-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(var(--nf-pp-w,170px),1fr));gap:26px 8px}
.nf-pp-st{font:500 13px Inter;color:#8c8c8c;margin:12px 0 0}
.nf-pp-src{font:500 12px Inter;color:#6f6f6f;margin-top:10px}
@media (max-width:640px){.nf-pp-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 6px}}
`;
    let ppCss = false;
    const DEPT = { Acting: 'Színész', Directing: 'Rendező', Writing: 'Forgatókönyvíró', Production: 'Producer', Creator: 'Alkotó' };
    const memP = new Map();
    const cached = (store, k, days, fn) => {
      const c = (gmGet && gmGet(store, {})) || {}; const hit = c[k];
      if (hit && Date.now() - hit.t < (hit.v ? days : Math.min(days, 2)) * 864e5) return Promise.resolve(hit.v);
      return fn().then(v => { const c2 = (gmGet && gmGet(store, {})) || {}; c2[k] = { v, t: Date.now() };
        const ks = Object.keys(c2); if (ks.length > 1500) ks.sort((a, b) => c2[a].t - c2[b].t).slice(0, ks.length - 1500).forEach(x => delete c2[x]);
        if (gmSet) gmSet(store, c2); return v; });
    };
    // kire illik a keresés: minden beírt szó egy névrész eleje legyen, vagy egy betű eltéréssel maga a névrész
    // (bármilyen sorrendben: „karádi katalin” → Katalin Karády, „steven spilberg” → Steven Spielberg)
    const near = (a, b) => { if (Math.abs(a.length - b.length) > 1) return false; let i = 0, j = 0, d = 0;
      while (i < a.length && j < b.length) { if (a[i] === b[j]) { i++; j++; continue; } if (++d > 1) return false;
        if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; } }
      return d + (a.length - i) + (b.length - j) <= 1; };
    const nameMatch = (q, name) => { const qt = norm(q).split(' ').filter(Boolean), nt = norm(name).split(' ').filter(Boolean);
      return qt.length > 0 && qt.every(w => nt.some(n => n.startsWith(w) || (w.length >= 4 && near(w, n)))); };
    function findPeople(q) {
      if (!key() || norm(q).replace(/ /g, '').length < 3) return Promise.resolve([]);
      const k = norm(q); if (memP.has(k)) return memP.get(k);
      const pr = tmdbReq('/search/person?language=hu-HU&include_adult=false&query=' + encodeURIComponent(q))
        // egy szónál (ami lehet cím is) csak az ismertebbek, vagy akinek a teljes vezetékneve az; teljes névnél a kevésbé ismertek is (pl. régi magyar színészek)
        .then(r => { const nq = norm(q), multi = nq.split(' ').length > 1, seen = new Set();
          const all = (r.results || []).filter(p => p.name && nameMatch(q, p.name) && /^(Acting|Directing|Writing|Creator|Production)$/.test(p.known_for_department || ''));
          // (a régi magyar színészek TMDB-népszerűsége 0,1 körüli, de több ismert munkájuk van: Kabos Gyula, Latabár Kálmán)
          const pop = p => p.popularity || 0, works = p => (p.known_for || []).length, known = all.filter(p => pop(p) >= 1.5);
          return (multi ? all.filter(p => pop(p) >= 0.1 || works(p) >= 2) : known.length || nq.length < 5 ? known : all.filter(p => (pop(p) >= 0.3 || works(p) >= 3) && norm(p.name).split(' ').includes(nq)))
            .filter(p => { const k = norm(p.name).split(' ').sort().join(' '); if (seen.has(k)) return false; seen.add(k); return true; }); })
        .then(list => list
          .slice(0, 5).map(p => ({ id: p.id, name: p.name, img: p.profile_path || '', dept: p.known_for_department,
            known: (p.known_for || []).map(x => x.title || x.name).filter(Boolean).slice(0, 2) })))
        .catch(() => []);
      memP.set(k, pr); return pr;
    }
    // a személy munkái, legismertebb elöl (talk show, hírműsor, valóságshow és „önmaga” szerepek nélkül)
    function personWorks(p) {
      return cached('nf-pwork2', String(p.id), 14, () => tmdbReq(`/person/${p.id}/combined_credits?language=hu-HU`).then(r => {
        const junk = x => (x.genre_ids || []).some(g => g === 10767 || g === 10763 || g === 10764) || /^(self|himself|herself|themselves|önmaga|saját maga)\b/i.test(x.character || '');
        const cast = (r.cast || []).filter(x => !junk(x)).map(x => ({ ...x, role: x.character || '', rk: 'cast' }));
        const crew = (r.crew || []).filter(x => /^(Director|Creator|Screenplay|Writer|Novel)$/.test(x.job || '')).map(x => ({ ...x, role: x.job === 'Director' ? 'rendező' : x.job === 'Creator' ? 'alkotó' : 'író', rk: 'crew' }));
        const main = p.dept === 'Acting' ? cast : crew, other = p.dept === 'Acting' ? crew : cast;
        const list = main.length >= 6 ? main : main.concat(other);
        const seen = new Set(), out = [];
        list.sort((a, b) => (b.vote_count || 0) - (a.vote_count || 0)).forEach(x => {
          const id = x.media_type + x.id; if (seen.has(id)) return; seen.add(id);
          const y = (x.release_date || x.first_air_date || '').slice(0, 4);
          out.push({ tv: x.media_type === 'tv', tmdb: x.id, lang: x.original_language || '', img: x.poster_path ? 'https://image.tmdb.org/t/p/w342' + x.poster_path : '',
            title: x.title || x.name || '', orig: x.original_title || x.original_name || '', year: y ? +y : 0, role: x.role });
        });
        return out.filter(x => x.title).slice(0, 30);
      })).catch(() => []);
    }
    // egy TMDB-cím megkeresése az oldalon (A.findTitle: az oldal saját keresője), a találat 7 napig tárolva
    function onSite(A, w) {
      return cached('nf-tmatch', SITE + '|' + norm(w.title) + '|' + norm(w.orig) + '|' + w.year, 7, async () => {
        const names = [w.title, w.orig].filter((t, i, a) => t && a.findIndex(x => norm(x) === norm(t)) === i);
        for (const t of names) {
          let items = []; try { items = await A.findTitle(t); } catch (e) {}
          const ok = items.find(it => {
            const tn = [it.title, it.orig].filter(Boolean).map(s => norm(String(s).replace(/\s*[-–:]?\s*\d+\.\s*évad.*$/i, '')));
            if (!tn.some(x => names.some(n => norm(n) === x))) return false;
            const iy = +it.year || 0; return !iy || !w.year || Math.abs(iy - w.year) <= (w.tv ? 2 : 1);
          });
          if (ok) { const o = {}; ['href', 'title', 'img', 'fallback', 'year', 'imdb', 'series', 'id', 'orig'].forEach(k => { if (ok[k] != null && ok[k] !== '') o[k] = ok[k]; }); return o; }
        }
        return null;
      });
    }
    // A: { findTitle(title) → Promise<item[]>, card(item) → Element, cardW }  ·  onFound(n): első találatnál jelez
    function peopleBlock(q, A, onFound) {
      const box = h('section', { class: 'nf-pp', hidden: '', 'aria-label': 'Szereplők és alkotók' });
      if (!ppCss) { ppCss = true; const st = document.createElement('style'); st.textContent = PP_CSS; (document.head || document.documentElement).append(st); }
      let run = 0, okEl = null;
      findPeople(q).then(people => {
        if (!people.length) return;
        const chips = h('div', { class: 'nf-pp-chips', role: 'group', 'aria-label': 'Személyek' });
        const head = h('h3', { class: 'nf-pp-h' }), grid = h('div', { class: 'nf-pp-grid', style: `--nf-pp-w:${A.cardW || 170}px` }), st = h('p', { class: 'nf-pp-st', 'aria-live': 'polite' });
        const ini = n => n.split(/\s+/).filter(Boolean).slice(0, 2).map(x => x[0]).join('').toUpperCase();
        const show = async p => {
          const my = ++run;
          [...chips.children].forEach(c => c.setAttribute('aria-pressed', String(c.dataset.id === String(p.id))));
          head.replaceChildren(document.createTextNode(p.name), h('small', { text: [DEPT[p.dept], (SITE === 'filmi' ? 'a filmi.hu-n' : 'a JobbMintATv-n') + ' elérhető munkái'].filter(Boolean).join(' · ') }));
          grid.replaceChildren(); st.textContent = 'Címek keresése az oldalon…';
          const works = await personWorks(p); if (my !== run) return;
          let found = 0, done = 0, i = 0; const have = new Set(), hit = new Set();
          if (okEl) { okEl.remove(); okEl = null; }
          const next = async () => {
            while (i < works.length && my === run) {
              const idx = i, w = works[i++]; const it = await onSite(A, w).catch(() => null); done++;
              if (my !== run) return;
              if (it) hit.add(idx);
              if (it && !have.has(it.href)) {
                have.add(it.href); found++;
                const c = A.card({ ...it, sub: w.role || '' }); c.dataset.ppi = idx; // a legismertebb elöl, a betöltés sorrendjétől függetlenül
                const after = [...grid.children].find(x => +x.dataset.ppi > idx); grid.insertBefore(c, after || null);
                if (found === 1 && onFound) onFound(p);
              }
              st.textContent = done < works.length ? `Címek keresése az oldalon… ${done}/${works.length}` : (found ? '' : `${p.name} munkái közül egy sincs fent ezen az oldalon.`);
            }
          };
          await Promise.all([next(), next(), next(), next()]);
          // ami itt nincs fent: a magyar (és a nagyon régi) filmjei az ok.ru feltöltései közt
          if (my !== run) return;
          const miss = works.filter((w, idx) => !hit.has(idx) && !w.tv && (w.lang === 'hu' || (!w.lang && w.year && w.year < 1960))).slice(0, 16);
          if (miss.length) { okEl = Ext.okRow(miss, () => my === run && box.isConnected); st.before(okEl); }
        };
        people.forEach((p, idx) => {
          const av = h('span', { class: 'nf-pp-av', 'aria-hidden': 'true' });
          if (p.img) { const im = h('img', { alt: '', src: 'https://image.tmdb.org/t/p/w92' + p.img }); im.onerror = () => { av.textContent = ini(p.name); }; av.append(im); } else av.textContent = ini(p.name);
          const b = h('button', { type: 'button', class: 'nf-pp-chip', 'data-id': String(p.id), 'aria-pressed': 'false', onclick: () => show(p) },
            [av, h('span', {}, [p.name, h('small', { text: [DEPT[p.dept], p.known.join(', ')].filter(Boolean).join(' · ') })])]);
          chips.append(b);
        });
        box.append(chips, head, grid, st, h('div', { class: 'nf-pp-src', text: 'Szereplők és filmográfia: TMDB' }));
        box.hidden = false;
        show(people[0]);
      });
      return box;
    }

    // a lejátszónézethez (#nfx=…): szereplősáv és egyéb adatok az oldal adatlapja nélkül
    function forExt(d, onPerson) { css(); return { cast: castStrip(d, '', onPerson), about: aboutBox(d, []) }; }

    return { forDetail, forExt, homeRows, tmdbMeta, peopleBlock, personWorks, findPeople, hasKey: () => !!key(), tmdb: tmdbReq };
  })();


  /* ================= Lejátszás: bevezető átugrása (TheIntroDB) és automatikus következő rész (közös) =================
     A filmi.hu-oldal ugyanezt a saját lejátszójában használja; ezt a közös változatot a JobbMintATv lejátszója kapja. */
  const Playback = (() => {
    const CSS = `
.nfp-skip{position:absolute;right:28px;bottom:78px;z-index:30;display:flex;align-items:center;gap:8px;height:46px;padding:0 22px;border-radius:4px;border:2px solid rgba(255,255,255,.85);
  background:rgba(20,20,20,.72);color:#fff;font:700 16px Inter,system-ui,sans-serif;cursor:pointer;backdrop-filter:blur(4px);box-shadow:0 6px 24px rgba(0,0,0,.5);float:none!important}
.nfp-skip:hover,.nfp-skip:focus-visible{background:#fff;color:#000;border-color:#fff}
.nfp-skip svg{width:18px;height:18px}
.nfp-skip[hidden],.nfp-next[hidden]{display:none!important}
.nfp-next,.nfp-next *{box-sizing:border-box;float:none!important}
.nfp-next{position:absolute;right:28px;bottom:78px;z-index:31;width:min(380px,calc(100% - 56px));padding:18px 18px 16px;border-radius:8px;background:rgba(18,18,18,.94);
  box-shadow:0 14px 44px rgba(0,0,0,.7);backdrop-filter:blur(6px);overflow:hidden;font-family:Inter,system-ui,sans-serif;text-align:left}
.nfp-k{font:700 12px Inter;letter-spacing:.14em;text-transform:uppercase;color:#a3a3a3}
.nfp-t{font:800 20px/1.2 Inter;color:#fff;margin:6px 0 14px}
.nfp-a{display:flex;gap:8px;flex-wrap:wrap}
.nfp-b{display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 16px;border-radius:6px;background:rgba(255,255,255,.12);color:#fff!important;font:700 14px Inter;border:0;cursor:pointer;text-decoration:none!important}
.nfp-b:hover{background:rgba(255,255,255,.22)}.nfp-b.nfp-pri{background:#fff;color:#000!important}.nfp-b.nfp-pri:hover{background:rgba(255,255,255,.8)}
.nfp-b svg{width:18px;height:18px}
.nfp-bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.15)}
.nfp-bar i{display:block;height:100%;width:0;background:#e50914}
@media (max-width:640px){.nfp-skip,.nfp-next{right:12px;bottom:60px}.nfp-skip{height:40px;padding:0 14px;font-size:14px}}
`;
    const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L7.5 3.64A1 1 0 0 0 6 4.5z"/></svg>';
    const RIGHT = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>';
    const get = (k, d) => (gmGet ? gmGet(k, d) : d), set = (k, v) => { if (gmSet) gmSet(k, v); };
    const mode = () => { const m = get('nf-skipintro', 'button'); return /^(button|auto|off)$/.test(m) ? m : 'button'; };
    const sleepLeft = href => {
      const stop = get('nf-sleep', null);
      return stop && stop.href === href ? stop.left : 0;
    };
    const setSleep = (href, left) => set('nf-sleep', left ? { href, left } : null);
    const autoNext = href => get('nf-autonext', true) !== false && (!href || sleepLeft(href) !== 1);
    const advanceSleep = (href, next) => {
      const left = href && sleepLeft(href);
      if (left > 1) setSleep(next, left - 1);
    };
    /* Részváltás után a következő oldal lejátszója magától induljon. Az új oldal a böngésző szemében „kattintás nélkül” nyílik meg,
       ezért telefonon a beágyazott lejátszó nem indul el. A részváltás előtt megjelöljük a következő rész címét (2 percig érvényes);
       az új oldal ebből tudja, hogy „play” parancsot küldjön a lejátszó-ügynöknek (az kell, hanggal vagy némítva elindítja). */
    const apKey = h => { try { const u = new URL(h, location.href); return u.host + u.pathname.replace(/\/+$/, ''); } catch (e) { return ''; } };
    const markAutoplay = href => { const k = href && apKey(href); if (k) set('nf-autoplay', { h: k, at: Date.now() }); };
    const wantAutoplay = () => {
      const a = get('nf-autoplay', null); if (!a || a.h !== apKey(location.href)) return false;
      set('nf-autoplay', null); return Date.now() - a.at < 120000;
    };
    // post(msg): üzenet a lejátszó-ablak(ok)nak. Másodpercenként ismétli, amíg az ügynök nem nyugtázza (a keret lassan tölthet be).
    function autostart(post) {
      let acked = false; const t0 = Date.now();
      const onMsg = e => { const m = e.data; if (m && m.nfAgent === 1 && m.kind === 'autoplay') acked = true; };
      addEventListener('message', onMsg);
      (function tick() {
        if (acked || Date.now() - t0 > 45000) { removeEventListener('message', onMsg); return; }
        post({ nfCmd: 1, cmd: 'play' }); setTimeout(tick, 1000);
      })();
    }
    // a lejátszónézet részlinkjei (előző / következő / részlista): kattintáskor megjelöli a célt
    function markEpisodeLinks(isEpisode) {
      document.addEventListener('click', e => {
        if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return;
        const a = e.target && e.target.closest && e.target.closest('a[href]');
        if (a && a.target !== '_blank' && isEpisode(a.href)) markAutoplay(a.href);
      }, true);
    }
    function segments(imdb, s, e) {
      if (!imdb || typeof GM_xmlhttpRequest !== 'function') return Promise.resolve(null);
      const key = imdb + (s ? `:${s}:${e}` : '');
      const hit = (get('nf-seg', {}) || {})[key];
      if (hit && Date.now() - hit.t < (hit.d ? 14 : 3) * 864e5) return Promise.resolve(hit.d);
      return new Promise(res => GM_xmlhttpRequest({ method: 'GET', timeout: 10000, responseType: 'json', headers: { accept: 'application/json' },
        url: 'https://api.theintrodb.org/v2/media?imdb_id=' + encodeURIComponent(imdb) + (s ? `&season=${s}&episode=${e}` : ''),
        onload: r => {
          let j = r.response; try { if (!j || typeof j !== 'object') j = JSON.parse(r.responseText); } catch (x) { j = null; }
          const d = r.status === 200 && j && !j.error ? { intro: j.intro || [], recap: j.recap || [], credits: j.credits || [], preview: j.preview || [] } : null;
          if (r.status === 200 || r.status === 404) { const c = get('nf-seg', {}) || {}; c[key] = { d, t: Date.now() };
            const ks = Object.keys(c); if (ks.length > 2000) ks.sort((a, b) => c[a].t - c[b].t).slice(0, ks.length - 2000).forEach(k => delete c[k]); set('nf-seg', c); }
          res(d);
        }, onerror: () => res(null), ontimeout: () => res(null) }));
    }
    // o: { host, imdbP, s, e, title, next, nextEp, isFilm, seek(t), flush(), goNext(), toast(html, actions) }
    function attach(o) {
      if (!o.host) return { onPos() {}, destroy() {} };
      const D = o.doc || document; // a kép a képben ablak saját dokumentuma is lehet
      if (!D.getElementById('nfp-css')) { const st = D.createElement('style'); st.id = 'nfp-css'; st.textContent = CSS; D.head.append(st); }
      if ((D.defaultView || window).getComputedStyle(o.host).position === 'static') o.host.style.position = 'relative';
      const mk = (tag, cls, html) => { const e = D.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
      const skipBtn = mk('button', 'nfp-skip'); skipBtn.type = 'button'; skipBtn.hidden = true;
      const nextBox = mk('div', 'nfp-next'); nextBox.hidden = true; nextBox.setAttribute('role', 'dialog'); nextBox.setAttribute('aria-label', 'Következő rész');
      o.host.append(skipBtn, nextBox);
      let segs = null, dismissed = false, cdT = null;
      const done = new Set();
      Promise.resolve(o.imdbP).then(id => segments(id, o.s, o.e)).then(x => { segs = x; });
      const LABEL = { intro: 'Bevezető átugrása', recap: 'Előzmények átugrása', preview: 'Előzetes átugrása' };
      const ranges = dur => { const out = [];
        const custom = o.customIntro?.();
        ['recap', 'intro', 'preview'].forEach(k => (k === 'intro' && custom ? [{ start_ms: custom.start * 1000, end_ms: custom.end * 1000 }] : segs?.[k] || []).forEach((x, i) => { const st = (x.start_ms || 0) / 1000, en = Math.min(x.end_ms == null ? dur : x.end_ms / 1000, dur - 1); if (en - st >= 3 && st < dur - 5) out.push({ id: k + i, k, st, en, label: LABEL[k] }); }));
        return out; };
      const creditsAt = dur => { const c = segs && segs.credits && segs.credits[0]; const st = c && c.start_ms != null ? c.start_ms / 1000 : 0; return st && st < dur - 8 && st > dur * 0.6 ? st : dur - 20; };
      const hideNext = () => { if (nextBox.hidden) return; nextBox.hidden = true; clearTimeout(cdT); cdT = null; };
      const startCd = () => { const bar = nextBox.querySelector('.nfp-bar i'); clearTimeout(cdT); bar.style.transition = 'none'; bar.style.width = '0';
        requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = 'width 10s linear'; bar.style.width = '100%'; }));
        cdT = setTimeout(() => { if (!nextBox.hidden && !dismissed && autoNext(o.href)) { advanceSleep(o.href, o.next); markAutoplay(o.next); if (o.flush) o.flush(); if (o.goNext) o.goNext(); else location.href = o.next; } }, 10000); };
      const showNext = playing => {
        const auto = autoNext(o.href) && playing;
        if (!nextBox.hidden) { if (!auto && cdT) { clearTimeout(cdT); cdT = null; const b = nextBox.querySelector('.nfp-bar i'); b.style.transition = 'none'; b.style.width = '0'; } else if (auto && !cdT) startCd(); return; }
        const label = o.nextEp ? `${o.nextEp.s}. évad ${o.nextEp.e}. rész` : 'Következő rész';
        nextBox.replaceChildren(mk('div', 'nfp-k', 'Következik'), Object.assign(mk('div', 'nfp-t'), { textContent: `${o.title} · ${label}` }));
        const a = mk('div', 'nfp-a');
        const go = mk('a', 'nfp-b nfp-pri', PLAY + '<span>Következő rész</span>'); go.href = o.next; go.addEventListener('click', ev => { markAutoplay(o.next); if (o.flush) o.flush(); if (o.goNext) { ev.preventDefault(); hideNext(); dismissed = true; o.goNext(); } });
        const stay = mk('button', 'nfp-b', 'Stáblista nézése'); stay.type = 'button'; stay.addEventListener('click', () => { dismissed = true; hideNext(); });
        a.append(go, stay); nextBox.append(a, mk('div', 'nfp-bar', '<i></i>'));
        nextBox.hidden = false; if (auto) startCd();
      };
      return {
        destroy() { clearTimeout(cdT); skipBtn.remove(); nextBox.remove(); },
        onPos(t, dur, playing) {
          if (!dur) return;
          const m = mode(); let r = null;
          if (m !== 'off') r = ranges(dur).find(x => t >= x.st - 0.5 && t < x.en - 1.5 && !done.has(x.id)) || null;
          if (r && m === 'auto') {
            done.add(r.id); skipBtn.hidden = true; o.seek(r.en, true); const back = r.st;
            if (o.toast) { o.toast(`<b>${r.k === 'intro' ? 'Bevezető' : r.k === 'recap' ? 'Előzmények' : 'Előzetes'} átugorva</b>`, [['Vissza', () => o.seek(back, true)], ['Rendben', null, true]]); setTimeout(() => { const tt = D.getElementById('nf-toast'); if (tt) tt.remove(); }, 6000); }
          } else if (r) {
            if (skipBtn.hidden || skipBtn.dataset.id !== r.id) { skipBtn.dataset.id = r.id; skipBtn.innerHTML = r.label + RIGHT; skipBtn.hidden = false; skipBtn.onclick = () => { done.add(r.id); skipBtn.hidden = true; o.seek(r.en, true); }; }
          } else skipBtn.hidden = true;
          if (!o.isFilm && o.next && !dismissed) { if (t >= creditsAt(dur) && t < dur - 0.5) showNext(playing); else hideNext(); }
        },
      };
    }
    return { attach, sleepLeft, setSleep, autoNext, advanceSleep, markAutoplay, wantAutoplay, autostart, markEpisodeLinks };
  })();

  /* ================= Átvezetés a videa.hu-ra, ha a feltöltő letiltotta a beágyazást (közös) =================
     attach(): a filmi.hu / JobbMintATv lejátszója fölé panelt tesz („Lejátszás a videa.hu-n”). page(): a videa.hu-s oldalon visszatérő gomb,
     folytatás, előzménymentés, bevezető átugrása és következő rész. */
  const Handoff = (() => {
    const CSS = `
.nfh-ov,.nfh-ov *{box-sizing:border-box;float:none!important}
.nfh-ov{position:absolute;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;padding:24px;background:radial-gradient(ellipse at center,rgba(20,20,20,.985),#000);font-family:Inter,system-ui,sans-serif;text-align:center;color:#fff}
.nfh-box{max-width:560px}
.nfh-k{font:700 12px Inter;letter-spacing:.14em;text-transform:uppercase;color:#e50914;margin-bottom:10px}
.nfh-t{font:800 24px/1.25 Inter;margin:0 0 10px;color:#fff}
.nfh-p{font:400 15px/1.55 Inter;color:#bcbcbc;margin:0 0 22px}
.nfh-a{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
.nfh-b{display:inline-flex;align-items:center;gap:9px;height:46px;padding:0 22px;border-radius:6px;background:rgba(255,255,255,.14);color:#fff!important;font:700 15px Inter;border:0;cursor:pointer;text-decoration:none!important}
.nfh-b:hover{background:rgba(255,255,255,.24)}.nfh-b.nfh-pri{background:#fff;color:#000!important}.nfh-b.nfh-pri:hover{background:rgba(255,255,255,.82)}
.nfh-b svg{width:20px;height:20px}
.nfh-alt{margin:0 0 16px;font:500 13px Inter;color:#9a9a9a}
.nfh-alt .nfh-b{margin-bottom:8px}
.nfh-altn{font:500 13px/1.45 Inter;color:#a8a8a8}
/* telefonon a lejátszó doboza alacsony: a panel tömörebb, és görgethető, ha nem fér ki */
@media (max-width:640px){.nfh-ov{padding:12px;overflow-y:auto;align-items:safe center}.nfh-k{margin-bottom:6px}.nfh-t{font-size:17px;margin-bottom:6px}.nfh-p{font-size:13px;line-height:1.45;margin-bottom:12px}.nfh-b{height:40px;padding:0 14px;font-size:14px}}
`, BAR_CSS = `
.nfh-bar,.nfh-bar *{box-sizing:border-box}
.nfh-bar{position:fixed;left:16px;bottom:18px;z-index:2147483600;display:flex;align-items:center;gap:10px;max-width:min(520px,calc(100vw - 32px));height:48px;padding:0 16px 0 6px;border-radius:24px;
  background:rgba(14,14,14,.94);box-shadow:0 8px 30px rgba(0,0,0,.55);backdrop-filter:blur(6px);font-family:Inter,system-ui,sans-serif;color:#fff}
.nfh-bar a.nfh-back{display:inline-flex;align-items:center;gap:6px;flex:none;height:36px;color:#fff!important;font:700 14px Inter;text-decoration:none!important;padding:0 12px 0 8px;border-radius:18px;background:#e50914}
.nfh-bar a.nfh-back:hover{background:#f6121d}
.nfh-bar a.nfh-back svg{width:18px;height:18px}
.nfh-bar .nfh-tt{font:700 14px Inter;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
`, PAGE_CSS = `
#nf-toast{position:fixed;left:50%;bottom:34px;transform:translateX(-50%);z-index:2147483601;display:flex;align-items:center;gap:16px;max-width:min(560px,calc(100% - 24px));padding:14px 16px 14px 20px;border-radius:8px;
  background:rgba(24,24,24,.97);color:#e5e5e5;font:400 14px/1.45 Inter,system-ui,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.6)}
#nf-toast b{color:#fff}#nf-toast .nf-ta{display:flex;gap:8px;flex:none}
#nf-toast button{height:34px;padding:0 14px;border-radius:5px;border:0;background:rgba(255,255,255,.14);color:#fff;font:700 13px Inter;cursor:pointer}
#nf-toast button.nf-pri{background:#fff;color:#000}
@media (max-width:640px){.nfh-t{font-size:19px}}
#nf-toast{bottom:84px}
`;
    const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L7.5 3.64A1 1 0 0 0 6 4.5z"/></svg>';
    const EXT = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>';
    const BACK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>';
    const SITE_NAME = { filmi: 'filmi.hu', jmtv: 'JobbMintATv' };
    const get = (k, d) => (gmGet ? gmGet(k, d) : d), set = (k, v) => { if (gmSet) gmSet(k, v); };
    const css = (doc, extra) => { if (!doc.getElementById('nfh-css')) { const st = doc.createElement('style'); st.id = 'nfh-css'; st.textContent = CSS + (extra || ''); (doc.head || doc.documentElement).append(st); } };
    const mk = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const fmt = t => { t = Math.max(0, Math.round(t)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
    const normHref = h => String(h || '').replace(/[?#].*$/, '').replace(/\/+$/, '');

    // A kis ablak (külön böngészőablakban a videa.hu-s oldal) és a forrásoldal közti jelzések a szkript közös tárolóján át mennek:
    // nf-hand-alive = az ablak él (2 mp-enként frissül), nf-hand-goto = { url } → az ablak erre vált, { close } → bezárul.
    const WIN = 'nf-videa';
    const winAlive = () => Date.now() - (+get('nf-hand-alive', 0) || 0) < 6000;
    const winFeatures = () => { const w = Math.min(1180, Math.round(screen.availWidth * 0.62)), h = Math.min(860, Math.round(w * 0.72));
      return `popup=yes,width=${w},height=${h},left=${Math.max(0, screen.availWidth - w - 40)},top=${Math.max(0, Math.round((screen.availHeight - h) / 3))}`; };

    /* ---- Ugyanez a rész a másik oldalon (filmi.hu ↔ JobbMintATv) ----
       Ha itt a videó csak a videa.hu-n nézhető, megkeressük a másik oldalon is: ha ott másik feltöltés (más videó vagy más
       lejátszó) van, felajánljuk. A másik oldal saját keresőjét és oldalait olvassuk (GM_xmlhttpRequest, csak olvasás). */
    const gmFetch = (url, cp1250) => new Promise(res => {
      if (typeof GM_xmlhttpRequest !== 'function') return res(null);
      GM_xmlhttpRequest({ method: 'GET', url, timeout: 15000, responseType: 'arraybuffer',
        onload: r => { if (r.status < 200 || r.status >= 300) return res(null);
          let txt = ''; try { txt = new TextDecoder(cp1250 ? 'windows-1250' : 'utf-8').decode(r.response); } catch (e) { txt = r.responseText || ''; }
          res({ url: r.finalUrl || url, doc: new DOMParser().parseFromString(txt, 'text/html') }); },
        onerror: () => res(null), ontimeout: () => res(null) });
    });
    const CP = { 'á': 'E1', 'é': 'E9', 'í': 'ED', 'ó': 'F3', 'ö': 'F6', 'ő': 'F5', 'ú': 'FA', 'ü': 'FC', 'ű': 'FB', 'Á': 'C1', 'É': 'C9', 'Í': 'CD', 'Ó': 'D3', 'Ö': 'D6', 'Ő': 'D5', 'Ú': 'DA', 'Ü': 'DC', 'Ű': 'DB' };
    const enc1250 = s => [...s].map(c => CP[c] ? '%' + CP[c] : c.charCodeAt(0) < 128 ? encodeURIComponent(c) : '').join('');
    const PLAYER_RE = /videa\.hu|ok\.ru|indavideo|videopark|youtube|vkvideo|vk\.com|dailymotion|streamtape|voe\.sx|mixdrop|dood/i;
    const srcKey = src => { try { const u = new URL(src, location.href); const v = u.searchParams.get('v') || u.searchParams.get('f') || u.searchParams.get('id') || u.pathname; return u.hostname.replace(/^www\./, '') + '|' + v; } catch (e) { return String(src || ''); } };
    const hostOf = src => { try { return new URL(src, location.href).hostname.replace(/^(www|embed)\./, ''); } catch (e) { return ''; } };
    // a sorozat adatlapja részenként ugyanaz (a hiányzó részek keresésénél sokszor kell): egyszer töltjük le (a legutóbbi 30 oldal marad meg)
    const PMEM = new Map();
    const pageOnce = (u, cp1250) => { if (!PMEM.has(u)) { const pr = gmFetch(u, cp1250); PMEM.set(u, pr); pr.then(x => { if (!x) PMEM.delete(u); });
        if (PMEM.size > 30) PMEM.delete(PMEM.keys().next().value); } return PMEM.get(u); };
    // A kereső címmel ad jelölteket. Az azonosságot az adatlap IMDb-hivatkozása igazolja.
    const identities = new Map();
    function candidateId(item) {
      const url = new URL(item.href, location.origin);
      const jmtv = JMTV_RE.test(url.hostname);
      if (!jmtv && !FILMI_RE.test(url.hostname)) return Promise.resolve('');
      if (jmtv) {
        const slug = url.pathname.match(/^\/online\/([^/]+)/);
        if (!slug) return Promise.resolve('');
        url.pathname = '/online/' + slug[1] + '/';
      }
      const key = url.href;
      if (!identities.has(key)) {
        const request = pageOnce(key, jmtv).then(page => {
          const box = page && page.doc.querySelector(jmtv ? '#adatlap_menu' : '.movie-datas');
          const link = box && box.querySelector('a[href*="imdb.com/title/"]');
          return link ? (link.getAttribute('href').match(/imdb\.com\/title\/(tt\d+)\b/i) || [])[1] || '' : '';
        });
        identities.set(key, request);
        request.then(id => { if (!id) identities.delete(key); }, () => identities.delete(key));
      }
      return identities.get(key);
    }
    async function matchId(list, imdb) {
      if (!/^tt\d+$/.test(imdb)) return null;
      for (const item of list) {
        if (await candidateId(item) === imdb) return item;
      }
      return null;
    }
    async function indexTitles(list, active) {
      const byId = new Map();
      for (let i = 0; i < list.length && active(); i += 4) {
        const batch = list.slice(i, i + 4);
        const ids = await Promise.all(batch.map(candidateId));
        ids.forEach((id, j) => { if (id && !byId.has(id)) byId.set(id, batch[j]); });
      }
      return byId;
    }
    async function otherTitle(i) {
      if (!i.imdb) return null;
      for (const title of new Set([i.title, i.orig].filter(Boolean))) {
        const match = await matchId(await otherList(title), i.imdb);
        if (match) return match;
      }
      return null;
    }
    async function jmtvList(q) {
      const r = await gmFetch('https://jobbmintatv.pro/ajax.php?keres2=' + enc1250(q), true); if (!r) return [];
      return [...r.doc.querySelectorAll('a[href*="/online/"]')].map(a => {
        const div = a.querySelector('div') || a, b = div.querySelector('b'), sp = div.querySelector('span'), im = a.querySelector('img');
        return { href: new URL(a.getAttribute('href'), 'https://jobbmintatv.pro').href, title: (b ? b.textContent : (im || {}).alt || '').trim(),
          orig: [...div.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).filter(Boolean).join(' '),
          img: im ? new URL(im.getAttribute('src'), 'https://jobbmintatv.pro').href.replace(/_lit\.jpg/, '_mid.jpg') : '',
          year: ((sp ? sp.textContent : '').match(/\b(19|20)\d{2}\b/) || [])[0] || '' };
      });
    }
    async function filmiList(q) {
      const r = await gmFetch('https://filmi.hu/?search=' + encodeURIComponent(q)); if (!r) return [];
      return [...r.doc.querySelectorAll('.row.list .card')].map(c => {
        const a = c.querySelector('a.filename[href], a[href*="/video/"]'); if (!a) return null;
        const ta = c.querySelector('.card-title a') || a; const sm = [...c.querySelectorAll('small')].map(s => s.textContent.trim()); const im = c.querySelector('img');
        return { href: new URL(a.getAttribute('href'), 'https://filmi.hu').href, title: (ta.textContent || '').replace(/\s+/g, ' ').trim(),
          img: im ? new URL(im.getAttribute('data-src') || im.getAttribute('src') || '', 'https://filmi.hu').href : '',
          year: sm.find(t => /^(19|20)\d{2}$/.test(t)) || '', series: sm.some(t => /sorozat/i.test(t)) || !!c.querySelector('.mdi-cube-outline') };
      }).filter(Boolean);
    }
    // a másik oldal keresője (a keresőhöz: ami itt nincs meg, megvan-e ott)
    const OLIST = new Map();
    const otherList = q => { const k = String(q || '').toLowerCase().trim(), hit = OLIST.get(k); if (hit && Date.now() - hit.at < 5 * 6e4) return hit.pr;
      const pr = (SITE === 'filmi' ? jmtvList(q) : filmiList(q)).catch(() => []); OLIST.set(k, { at: Date.now(), pr }); return pr; };
    async function onJmtv(i) {
      const m = await otherTitle(i); if (!m) return null;
      const slug = (m.href.match(/\/online\/([^/]+)/) || [])[1]; if (!slug) return null;
      const url = i.isFilm ? `https://jobbmintatv.pro/online/${slug}/` : `https://jobbmintatv.pro/online/${slug}/${i.s}_evad/${i.e}_resz/`;
      const p = await gmFetch(url, true); if (!p || normHref(p.url) !== normHref(url)) return null; // nem létező rész → főoldalra irányít
      const ifr = [...p.doc.querySelectorAll('#video iframe, #videa_player_iframe, #main_video iframe')].find(f => PLAYER_RE.test(f.getAttribute('src') || ''));
      return ifr ? { url, name: 'JobbMintATv', src: ifr.getAttribute('src') } : null;
    }
    async function onFilmi(i) {
      const m = await otherTitle(i); if (!m) return null;
      let p = await pageOnce(m.href); if (!p) return null;
      let url = m.href;
      if (!i.isFilm) {
        const a = p.doc.querySelector(`#reszekAdat a[data-e="${i.s}"][data-p="${i.e}"]`); if (!a) return null;
        url = new URL(a.getAttribute('href'), 'https://filmi.hu').href;
        if (url.replace(/\/+$/, '') !== m.href.replace(/\/+$/, '')) { p = await gmFetch(url); if (!p) return null; }
      }
      const f = p.doc.querySelector('#movie-frame[data-src], #film-block iframe[src]');
      const src = f && (f.getAttribute('data-src') || f.getAttribute('src'));
      return src ? { url, name: 'filmi.hu', src } : null;
    }
    // i: { title, orig, year, s, e, isFilm, src (itteni lejátszó címe) } → { url, name, host } | null
    function findOther(i) {
      if (!i || !i.title || (!i.isFilm && !(i.s && i.e))) return Promise.resolve(null);
      return (SITE === 'filmi' ? onJmtv(i) : onFilmi(i)).then(r => {
        if (!r || !r.src) return null;
        if (i.src && srcKey(r.src) === srcKey(i.src)) return null; // ugyanaz a feltöltés: ott sem menne
        return { url: r.url, name: r.name, host: hostOf(r.src), sameHost: hostOf(r.src) === hostOf(i.src || '') };
      }).catch(() => null);
    }

    // o: { host, info: () => Promise<{slug, href, title, orig, year, src, s, e, next, nextEp, isFilm, imdb, t}> }
    function attach(o) {
      let shown = false, win = null, overlay = null, originalAudio = false;
      // a kis ablak „Következő rész” jelzése: ez a lap lép tovább (csak ugyanazon az oldalon belüli címre)
      addEventListener('message', e => {
        const m = e.data; if (!m || m.nfHand !== 1 || m.cmd !== 'go' || !/^https:\/\/(www\.)?videa\.hu$/.test(e.origin)) return;
        try { const u = new URL(m.href); if (u.protocol === 'https:' && u.hostname === location.hostname) location.href = u.href; } catch (x) {}
      });
      return {
        // beágyazva is megy: ha nyitva maradt a kis ablak, bezárjuk
        playingHere() { if (!shown && winAlive()) { set('nf-hand-goto', { close: true, at: Date.now() }); set('nf-hand-alive', 0); } },
        sourceChanged(original) {
          originalAudio = original;
          if (overlay) overlay.remove();
          overlay = null;
          shown = false;
        },
        // Törölt vagy nem elérhető videó (a lejátszó hibaüzenetével): ugyanez a rész a másik oldalon, ha ott más feltöltés van
        gone(msg) {
          if (originalAudio || shown || !o.host) return; shown = true;
          css(document);
          if (getComputedStyle(o.host).position === 'static') o.host.style.position = 'relative';
          const ov = overlay = mk('div', 'nfh-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'A videó nem elérhető');
          const box = mk('div', 'nfh-box'), k = mk('div', 'nfh-k', 'Nem elérhető'), t = mk('h3', 'nfh-t'), pp = mk('p', 'nfh-p'), a = mk('div', 'nfh-a');
          const other = SITE === 'filmi' ? 'JobbMintATv' : 'filmi.hu', why = msg ? `A lejátszó üzenete: „${msg}”. ` : '';
          t.textContent = 'Ez a videó nem érhető el';
          pp.textContent = why + `Keresem ezt a részt a ${other}-n…`;
          const close = mk('button', 'nfh-b', 'Bezárás'); close.type = 'button'; close.onclick = () => ov.remove();
          a.append(close); box.append(k, t, pp, a); ov.append(box); o.host.append(ov);
          Promise.resolve(o.info()).then(i => findOther(i)).then(r => {
            if (overlay !== ov || !ov.isConnected) return;
            if (!r) { pp.textContent = why + `A ${other}-n sem találtam másik feltöltést. Az eredeti nyelvű lejátszással (földgömb gomb) még megnézheted.`; return; }
            pp.textContent = why + (r.sameHost ? `A ${r.name}-n megvan, egy másik videa.hu-s feltöltésben.` : `A ${r.name}-n megvan, más lejátszóval (${r.host}).`);
            const b = mk('a', 'nfh-b nfh-pri', PLAY + `<span>Lejátszás a ${r.name}-n</span>`); b.href = r.url; a.prepend(b);
          }).catch(() => { if (overlay === ov) pp.textContent = why + `A ${other}-n nem sikerült keresni.`; });
        },
        show(url) {
          if (originalAudio || shown || !o.host) return; shown = true;
          css(document);
          if (getComputedStyle(o.host).position === 'static') o.host.style.position = 'relative';
          const ov = overlay = mk('div', 'nfh-ov'); ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'A videó csak a videa.hu-n nézhető');
          const box = mk('div', 'nfh-box'), k = mk('div', 'nfh-k', 'Beágyazás letiltva'), t = mk('h3', 'nfh-t'), pp = mk('p', 'nfh-p'), a = mk('div', 'nfh-a');
          t.textContent = 'Ezt a videót csak a videa.hu-n lehet lejátszani';
          const alt = mk('div', 'nfh-alt'), other = SITE === 'filmi' ? 'JobbMintATv' : 'filmi.hu';
          alt.textContent = `Keresem ezt a részt a ${other}-n is…`;
          box.append(k, t, pp, alt, a); ov.append(box); o.host.append(ov);
          const infoP = Promise.resolve(o.info());
          // ugyanez a rész a másik oldalon, ha ott más feltöltés van
          const altP = infoP.then(i => findOther(i)).then(r => {
            if (!r) { alt.remove(); return null; }
            alt.replaceChildren();
            const b = mk('a', 'nfh-b nfh-pri', PLAY + `<span>Lejátszás a ${r.name}-n</span>`); b.href = r.url;
            const note = mk('div', 'nfh-altn'); note.textContent = r.sameHost ? `Ott egy másik videa.hu-s feltöltés van – lehet, hogy az beágyazva is megy.` : `Ott más lejátszóval (${r.host}) van fent, beágyazva.`;
            alt.append(b, note);
            a.querySelectorAll('.nfh-pri').forEach(x => x.classList.remove('nfh-pri'));
            return r;
          });
          if (!url) {
            pp.textContent = 'A feltöltő letiltotta a beágyazást. A lejátszó saját „Tovább a Videára” gombjával megnyithatod a videa.hu-n.';
            const ok = mk('button', 'nfh-b nfh-pri', 'Rendben'); ok.type = 'button'; ok.onclick = () => ov.remove(); a.append(ok); return;
          }
          let target = url;
          const go = mk('a', 'nfh-b nfh-pri', PLAY + '<span>Lejátszás kis ablakban</span>');
          const tab = mk('a', 'nfh-b', EXT + '<span>Új lapon</span>'); tab.target = '_blank'; tab.rel = 'noopener';
          go.href = tab.href = url;
          const playing = () => {
            k.textContent = 'Kis ablakban'; t.textContent = 'A videó a kis ablakban megy';
            pp.textContent = 'Itt maradhatsz: a rész végén ez a lap lép a következő részre, és ha az is csak a videa.hu-n megy, a kis ablak magától átvált rá.';
            const front = mk('button', 'nfh-b nfh-pri', EXT + '<span>Ablak előtérbe</span>'); front.type = 'button';
            front.onclick = () => { const w = (win && !win.closed) ? win : window.open('', WIN); if (w && w.location && w.location.href === 'about:blank') { try { w.location.href = target; } catch (x) {} } if (w) w.focus(); };
            const again = mk('a', 'nfh-b', '<span>Megnyitás újra</span>'); again.href = target; again.onclick = ev => { ev.preventDefault(); open(); };
            a.replaceChildren(front, again); alt.remove();
          };
          const open = () => {
            win = window.open(target, WIN, winFeatures());
            if (!win) { pp.textContent = 'A böngésző letiltotta a felugró ablakot. Engedélyezd ennél az oldalnál, vagy nyisd meg új lapon.'; return; }
            try { win.focus(); } catch (x) {}
            playing();
          };
          go.addEventListener('click', ev => { ev.preventDefault(); open(); });
          pp.textContent = 'A feltöltő letiltotta a beágyazást, de a videa.hu-s oldalán megy. Megnyitom egy kis ablakban, te itt maradhatsz: menti, hol tartasz, átugorja a bevezetőt, és a végén ez a lap lép a következő részre.';
          a.append(go, tab);
          infoP.then(async i => {
            const p = { site: SITE, back: location.href, slug: i.slug || '', href: i.href || '', title: i.title || '', s: i.s || 0, e: i.e || 0, next: i.next ? new URL(i.next, location.href).href : '',
              nextEp: i.nextEp || null, isFilm: !!i.isFilm, imdb: i.imdb || '', t: Math.round(i.t || 0) };
            const base = url.replace(/#.*$/, '');
            tab.href = base + '#nf=' + encodeURIComponent(JSON.stringify(p));
            target = go.href = base + '#nf=' + encodeURIComponent(JSON.stringify({ ...p, win: 1 }));
            // ha a kis ablak már nyitva van (az előző rész ott ment), kattintás nélkül átvált erre a részre
            // (ha a másik oldalon megvan más feltöltésben, inkább azt ajánljuk, és a kis ablak marad, ahol van)
            if (winAlive()) { const r = await Promise.race([altP, new Promise(x => setTimeout(() => x(null), 8000))]); if (overlay === ov && ov.isConnected && !r && winAlive()) { set('nf-hand-goto', { url: target, at: Date.now() }); playing(); } }
          });
        },
      };
    }

    // A videa.hu-s oldal (csak a filmi.hu / JobbMintATv felől érkezve)
    function page(H) {
      const name = SITE_NAME[H.site];
      const onRoot = fn => { if (document.body) fn(); else document.addEventListener('DOMContentLoaded', fn, { once: true }); };
      onRoot(() => {
        css(document, BAR_CSS + PAGE_CSS);
        const bar = mk('div', 'nfh-bar');
        const back = mk('a', 'nfh-back', BACK + `<span>${H.win ? 'Bezárás' : 'Vissza: ' + name}</span>`); back.href = H.back;
        if (H.win) back.addEventListener('click', ev => { ev.preventDefault(); set('nf-hand-alive', 0); flush(); try { if (window.opener) window.opener.focus(); } catch (x) {} window.close(); });
        const label = H.s ? `${H.title} · ${H.s}. évad ${H.e}. rész` : H.title;
        bar.title = 'A feltöltő csak a videa.hu-n engedi lejátszani';
        bar.append(back, Object.assign(mk('span', 'nfh-tt'), { textContent: label }));
        document.body.append(bar);
        try { document.title = label + ' · videa.hu'; } catch (e) {}
      });
      const toast = (html, actions) => {
        const old = document.getElementById('nf-toast'); if (old) old.remove();
        const t = mk('div'); t.id = 'nf-toast'; t.setAttribute('role', 'status'); const msg = mk('div', '', html); const r = mk('div', 'nf-ta');
        (actions || [['Rendben', null, true]]).forEach(([lbl, fn, pri]) => { const b = mk('button', pri ? 'nf-pri' : ''); b.type = 'button'; b.textContent = lbl; b.onclick = () => { t.remove(); if (fn) fn(); }; r.append(b); });
        t.append(msg, r); document.body.append(t);
        if (!actions) setTimeout(() => t.remove(), 9000);
      };
      // előzmények: ugyanoda ment, ahová a filmi.hu / JobbMintATv lejátszója
      const saveProg = (t, dur) => {
        if (!H.href || !dur) return;
        const p = get('nf-prog', {}) || {}; p[H.href] = { t: Math.round(t), dur: Math.round(dur), u: Date.now() }; set('nf-prog', p);
        if (H.slug) { const w = get('nf-watch', {}) || {}; if (w[H.slug] && normHref(w[H.slug].href) === normHref(H.href)) { w[H.slug] = { ...w[H.slug], t: Math.round(t), dur: Math.round(dur), u: Date.now() }; set('nf-watch', w); } }
      };
      // H.href a forrásoldal kulcsformája: a JobbMintATv perjellel végződő címet használ, a filmi.hu perjel nélkülit – úgy hagyjuk, ahogy jött
      const saved = H.href ? (get('nf-prog', {}) || {})[H.href] : null;
      const resumeAt = saved && saved.t > 30 ? saved.t : H.t;
      let video = null, PB = null, resumed = !(resumeAt > 30), lastSave = 0, last = { t: 0, dur: 0 }, guard = null;
      const findVideo = () => {
        const ifr = document.getElementById('videa_player_iframe') || document.querySelector('iframe[src*="/player"]');
        let doc = null; try { doc = ifr && ifr.contentDocument; } catch (e) {}
        const v = doc ? [...doc.querySelectorAll('video')].filter(x => isFinite(x.duration) && x.duration > 60).sort((a, b) => b.duration - a.duration)[0] : null;
        return v ? { v, ifr } : null;
      };
      const seek = t => { if (video) { try { video.currentTime = Math.max(0, t); } catch (e) {} } };
      const flush = () => { if (last.dur && last.t > 0) saveProg(last.t, last.dur); };
      // kis ablak: életjel a forrásoldalnak, és a forrásoldal kérésére váltás a következő részre vagy bezárás
      if (H.win) {
        const born = Date.now();
        const beat = () => set('nf-hand-alive', Date.now()); beat(); setInterval(beat, 2000);
        setInterval(() => {
          const g = get('nf-hand-goto', null); if (!g || !(g.at > born)) return;
          set('nf-hand-goto', null);
          if (g.close) { flush(); set('nf-hand-alive', 0); window.close(); return; }
          if (typeof g.url === 'string' && /^https:\/\/(www\.)?videa\.hu\/videok\//.test(g.url)) { flush(); location.href = g.url; }
        }, 1000);
        addEventListener('pagehide', () => set('nf-hand-alive', 0));
      }
      // következő rész: kis ablakban a forrásoldal lép tovább (az dönti el, hogy az új rész hol megy), különben ez az ablak megy vissza
      const goNext = () => {
        let sent = false;
        if (H.win && H.next) try { if (window.opener && !window.opener.closed) { window.opener.postMessage({ nfHand: 1, cmd: 'go', href: H.next }, new URL(H.back).origin); sent = true; } } catch (x) {}
        if (sent) toast('<b>Következő rész</b><br>Betöltöm… ha beágyazva is megy, ez az ablak bezárul.');
        else location.href = H.next;
      };
      setInterval(() => {
        if (!video || !video.isConnected) {
          const f = findVideo(); if (!f) return; const first = !video; video = f.v;
          if (first) try { f.ifr.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
          if (!PB && NF.playback) PB = NF.playback.attach({ host: f.ifr.parentElement, href: H.href, imdbP: H.imdb, s: H.s, e: H.e, title: H.title, next: H.next, nextEp: H.nextEp, isFilm: H.isFilm, seek, flush, toast, goNext });
        }
        const v = video, t = v.currentTime, dur = v.duration, playing = !v.paused && !v.ended;
        if (!resumed && v.readyState >= 1) {
          resumed = true; seek(resumeAt); guard = { t: resumeAt, until: Date.now() + 30000 };
          toast(`<b>Folytatás ${fmt(resumeAt)}-tól</b><br>Ott folytatod, ahol legutóbb abbahagytad.`, [['Elölről', () => { guard = null; seek(0); }], ['Rendben', null, true]]);
          setTimeout(() => { const x = document.getElementById('nf-toast'); if (x) x.remove(); }, 9000);
        }
        // a lejátszó az első Play-nél néha 0-ra ugrik vissza
        if (guard && Date.now() < guard.until && playing && t < 5) { seek(guard.t); guard = null; }
        if (!isFinite(dur) || dur < 60) return;
        last = { t, dur };
        if (PB) PB.onPos(t, dur, playing);
        if (playing && t > 0 && Date.now() - lastSave > 4000) { lastSave = Date.now(); saveProg(t, dur); }
      }, 1000);
      addEventListener('pagehide', flush);
      document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    }
    // egy oldal keresője (a lejátszónézet ajánlóihoz: fent van-e itt vagy a másikon), 5 percig megjegyezve
    const SLIST = new Map();
    const siteList = (site, q) => { const k = site + '|' + String(q || '').toLowerCase().trim(), hit = SLIST.get(k); if (hit && Date.now() - hit.at < 5 * 6e4) return hit.pr;
      const pr = (site === 'filmi' ? filmiList(q) : jmtvList(q)).catch(() => []); SLIST.set(k, { at: Date.now(), pr }); return pr; };
    return { attach, page, otherList, siteList, indexTitles, findOther };
  })();

  /* ================= Média: kép a képben részváltással, eredeti nyelv (111movies), felirat (SubtitleCat) =================
     A lejátszó egy másik oldal ablakában fut; a pozíciót és a feliratot a benne futó ügynök kezeli, ez a modul vezérli.
     Kép a képben: Document Picture-in-Picture ablak (Chrome, Edge), benne a lejátszó. Az ablak ehhez a laphoz tartozik,
     ezért a következő résznél a benne lévő lejátszót cseréljük, és az ablak nyitva marad. Ahol ez nincs, külön kis ablak. */
  /* ---- online források (mint a Cinewhale-en): a TMDB-azonosítóval, a 111movies az IMDb-azonosítóval is ----
     { azonosító, név, cím (sorozat?, azonosító, évad, rész, kezdőidő), IMDb-vel is megy, kezdőidőt kap } */
  const pth = (tv, id, s, e) => tv ? `tv/${id}/${s}/${e}` : `movie/${id}`;
  const PROVS = [
    ['111', '111movies', (tv, id, s, e, t0) => `https://111movies.net/${pth(tv, id, s, e)}` + (t0 > 5 ? `?startAt=${Math.floor(t0)}` : ''), 1, 1],
    ['vidlink', 'VidLink', (tv, id, s, e) => `https://vidlink.pro/${pth(tv, id, s, e)}`],
    ['vidsrc', 'Vidsrc', (tv, id, s, e) => `https://vidsrc.sh/embed/${pth(tv, id, s, e)}`],
    ['vidfast', 'Vidfast', (tv, id, s, e) => `https://vidfast.pro/${pth(tv, id, s, e)}`],
    ['videasy', 'Videasy', (tv, id, s, e) => `https://player.videasy.net/${pth(tv, id, s, e)}`],
    ['vidrock', 'Vidrock', (tv, id, s, e) => `https://vidrock.net/${pth(tv, id, s, e)}`],
    ['vidzee', 'Vidzee', (tv, id, s, e) => `https://player.vidzee.wtf/embed/${pth(tv, id, s, e)}`],
    ['vidnest', 'Vidnest', (tv, id, s, e) => `https://vidnest.fun/${pth(tv, id, s, e)}`],
    ['vidfyi', 'Vidfyi', (tv, id, s, e) => `https://vidsrc.fyi/embed/${pth(tv, id, s, e)}`],
    ['vidwtf', 'Vidwtf', (tv, id, s, e) => `https://vidsrc.wtf/api/1/${tv ? 'tv' : 'movie'}/?id=${id}` + (tv ? `&s=${s}&e=${e}` : '')],
    ['multi', 'MultiEmbed', (tv, id, s, e) => `https://multiembed.mov/?video_id=${id}&tmdb=1` + (tv ? `&s=${s}&e=${e}` : '')],
    ['megaplay', 'MegaPlay', (tv, id, s, e) => `https://megaplay.lol/${pth(tv, id, s, e)}`],
  ].map(([id, name, url, imdb, start]) => ({ id, name, url, imdb: !!imdb, start: !!start }));
  // IMDb → TMDB-azonosító (a legtöbb online forrás ezzel megy): TMDB-kulccsal a TMDB-ből, kulcs nélkül a Wikidatából; a talált azonosító megmarad
  const tmdbIdCached = imdb => ((gmGet && gmGet('nf-tmdbid', {})) || {})[imdb] || 0;
  const TID = new Map();
  function tmdbIdOf(imdb) {
    if (!/^tt\d+$/.test(imdb || '')) return Promise.resolve(0);
    const hit = tmdbIdCached(imdb); if (hit) return Promise.resolve(hit);
    if (TID.has(imdb)) return TID.get(imdb);
    const pr = (async () => {
      let id = 0;
      if (Extras.hasKey()) { const m = await Extras.tmdbMeta(imdb); if (m && m.id) id = m.id; }
      if (!id) {
        const j = u => fetch(u, { credentials: 'omit' }).then(r => r.ok ? r.json() : null).catch(() => null);
        // a találatok közül az első, aminek tényleg ez az IMDb-azonosítója és van TMDB-azonosítója (egy IMDb-azonosító több elemen is lehet)
        const q = await j(`https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=haswbstatement:P345=${imdb}&srlimit=3&format=json&origin=*`);
        const qids = ((q && q.query && q.query.search) || []).map(x => x.title);
        if (qids.length) { const w = await j(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${qids.join('|')}&props=claims&format=json&origin=*`);
          for (const qid of qids) {
            const cl = (w && w.entities && w.entities[qid] && w.entities[qid].claims) || {}, v = pid => +((((cl[pid] || [])[0] || {}).mainsnak || {}).datavalue || {}).value || 0;
            if ((cl.P345 || []).some(c => (((c || {}).mainsnak || {}).datavalue || {}).value === imdb) && (id = v('P4983') || v('P4947'))) break;
          } }
      }
      if (id && gmSet) { const c = (gmGet && gmGet('nf-tmdbid', {})) || {}; c[imdb] = id; const ks = Object.keys(c); if (ks.length > 800) ks.slice(0, ks.length - 800).forEach(k => delete c[k]); gmSet('nf-tmdbid', c); }
      return id;
    })().catch(() => 0);
    TID.set(imdb, pr); pr.then(id => { if (!id) TID.delete(imdb); }); return pr;
  }

  /* ---- Netflix-stílusú felület: legördülő menük, gombok, csúszkák ----
     A szkript saját <select> elemei mellé egy Netflix-féle gomb és lista kerül; a natív select rejtve marad, az az igazi érték
     (a meglévő onchange-kezelők, a később hozzáadott vagy átnevezett opciók és a programból állított érték is működik).
     A gombok és csúszkák egységes kinézete egy közös stíluslapból jön, ami mindig a többi után töltődik be. */
  const NfUI = (() => {
    const SEL = 'select.nf-d-select,select.nfx-sel,select.nf-mk-sel,select.nf-sel,.nf-set select';
    const CSS = `
.nfs-native{position:absolute!important;width:1px!important;height:1px!important;min-width:0!important;margin:0!important;padding:0!important;border:0!important;opacity:0!important;pointer-events:none!important;clip-path:inset(50%)!important}
.nfs-btn{box-sizing:border-box!important;display:inline-flex!important;align-items:center!important;justify-content:space-between!important;gap:16px!important;flex:0 0 auto;float:none!important;height:42px!important;min-width:0!important;max-width:100%!important;margin:0!important;padding:0 14px 0 16px!important;border:1px solid #4d4d4d!important;border-radius:4px!important;background:#242424!important;color:#fff!important;font:500 15px/1 Inter,system-ui,sans-serif!important;letter-spacing:normal!important;text-transform:none!important;text-align:left!important;white-space:nowrap!important;cursor:pointer!important;box-shadow:none!important;transition:border-color .2s,background-color .2s!important}
.nfs-btn:hover{border-color:#8c8c8c!important;background:#2c2c2c!important}
.nfs-btn[aria-expanded="true"]{border-color:#fff!important}
.nfs-btn:focus-visible{outline:2px solid #fff!important;outline-offset:2px!important}
.nfs-btn:disabled{opacity:.45!important;cursor:default!important}
.nfs-btn[hidden]{display:none!important}
.nfs-btn>span{overflow:hidden;text-overflow:ellipsis}
.nfs-btn>i{flex:none;width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:6px solid currentColor;transition:transform .2s}
.nfs-btn[aria-expanded="true"]>i{transform:rotate(180deg)}
.nfs-btn.nfs-lg{height:44px!important;gap:32px!important;padding:0 16px 0 18px!important;font-size:18px!important}
.nfs-menu{position:fixed;z-index:2147483646;box-sizing:border-box;min-width:140px;max-width:min(520px,calc(100vw - 24px));overflow-y:auto;margin:0;padding:10px 0;border:1px solid #4d4d4d;border-radius:4px;background:#242424;color:#fff;box-shadow:0 14px 36px rgba(0,0,0,.65);font:500 15px/1.25 Inter,system-ui,sans-serif;text-align:left;outline:0;scrollbar-width:thin;scrollbar-color:#5c5c5c transparent;animation:nfsIn .14s ease-out}
.nfs-menu.nfs-lg{font-size:18px}
.nfs-menu[data-up]{animation-name:nfsUp}
.nfs-menu *{box-sizing:border-box}
.nfs-menu::-webkit-scrollbar{width:8px}.nfs-menu::-webkit-scrollbar-thumb{background:#5c5c5c;border-radius:4px}.nfs-menu::-webkit-scrollbar-track{background:transparent}
.nfs-opt{display:flex;align-items:baseline;gap:10px;padding:9px 18px 9px 14px;white-space:nowrap;cursor:pointer;color:#fff}
.nfs-opt>b{flex:none;width:14px;font-weight:700}
.nfs-opt>span{overflow:hidden;text-overflow:ellipsis}
.nfs-opt small{font-size:.78em;font-weight:400;color:#bcbcbc}
.nfs-opt.nfs-on{background:#424242}
.nfs-opt[aria-selected="true"]{font-weight:700}
.nfs-opt[aria-disabled="true"]{opacity:.4;cursor:default}
.nfs-grp{padding:12px 18px 4px;font:700 11px Inter,system-ui,sans-serif;letter-spacing:.07em;text-transform:uppercase;color:#8c8c8c}
.nfs-grp:first-child{padding-top:2px}
@keyframes nfsIn{from{opacity:0;transform:translateY(-6px)}to{opacity:1;transform:none}}
@keyframes nfsUp{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
/* gombok: elsődleges fehér, másodlagos áttetsző szürke, kerek ikongombok (a Netflix mintájára) */
.nf-btn{transition:background-color .25s,transform .15s!important}
.nf-btn-play:hover{background:rgba(255,255,255,.75)!important}
.nf-btn-ghost{background:rgba(128,128,128,.4)!important}
.nf-btn-ghost:hover{background:rgba(128,128,128,.6)!important}
.nf-hero-actions .nf-btn{border-radius:9999px!important;padding:0 24px 0 20px!important}
.nf-iconbtn{transition:border-color .2s,background-color .2s!important}
.nf-iconbtn:hover{border-color:#fff!important;background:rgba(42,42,42,.6)!important}
.nf-iconbtn.nf-solid-w:hover{background:rgba(255,255,255,.75)!important;border-color:transparent!important}
.nfx-btn,.nf-mk-btn,.nf-pbtn{border-radius:4px!important;background:rgba(128,128,128,.4)!important;transition:background-color .2s,transform .1s!important}
.nfx-btn:hover,.nf-mk-btn:hover,.nf-pbtn:hover{background:rgba(128,128,128,.6)!important}
.nfx-btn.nfx-pri,.nf-mk-btn.nf-mk-pri,.nf-pbtn.nf-pri{background:#fff!important;color:#000!important}
.nfx-btn.nfx-pri:hover,.nf-mk-btn.nf-mk-pri:hover,.nf-pbtn.nf-pri:hover{background:rgba(255,255,255,.75)!important}
.nfx-btn:active,.nf-mk-btn:active,.nf-pbtn:active,.nf-sbtn:active{transform:scale(.97)}
#nf-player-tools>button,#nf-player-tools>a{border-radius:4px;background:rgba(128,128,128,.32);transition:background-color .2s}
#nf-player-tools>button:hover,#nf-player-tools>a:hover{background:rgba(128,128,128,.55)}
#nf-player-tools>button.nfm-globe{border-radius:4px 0 0 4px}#nf-player-tools>button.nfm-chev{border-radius:0 4px 4px 0}
.nf-sbtn{border-radius:4px!important;transition:background-color .2s,transform .1s}
.nf-sbtn:not(.nf-pri):not(.nf-danger){background:rgba(128,128,128,.4)!important}.nf-sbtn:not(.nf-pri):not(.nf-danger):hover{background:rgba(128,128,128,.6)!important}
.nf-sbtn.nf-pri:hover{background:rgba(255,255,255,.75)!important}
.nf-more-btn{border-radius:4px!important;border-color:rgba(255,255,255,.5)!important}.nf-more-btn:hover{border-color:#fff!important}
#nf-toast button{border-radius:4px!important;background:rgba(128,128,128,.4)!important}#nf-toast button:hover{background:rgba(128,128,128,.6)!important}
#nf-toast button.nf-pri{background:#fff!important;color:#000!important}#nf-toast button.nf-pri:hover{background:rgba(255,255,255,.75)!important}
/* a böngészés szűrőgombja és menüje: fekete doboz, fehér keret, háromszög (mint a Netflix műfajválasztója) */
.nf-dd>button{border-radius:2px!important;background:#000!important;border:1px solid rgba(255,255,255,.9)!important}
.nf-dd>button:hover{background:rgba(255,255,255,.1)!important}
.nf-dd-menu{background:rgba(0,0,0,.92)!important;border:1px solid rgba(255,255,255,.15)!important;border-radius:2px!important}
.nf-dd-menu a:hover{background:transparent!important;text-decoration:underline!important}
/* a forrásválasztó menü (földgömb melletti nyíl) ugyanilyen */
.nfm-menu{padding:10px 0!important;border:1px solid #4d4d4d;border-radius:4px!important;background:#242424!important}
.nfm-mi{border-radius:0!important;padding:9px 18px 9px 14px!important;color:#fff!important}
.nfm-mi:hover,.nfm-mi:focus-visible{background:#424242!important}
.nfm-menu h4{margin:10px 18px 4px!important;font-family:Inter,system-ui,sans-serif!important}.nfm-mi small{font-family:Inter,system-ui,sans-serif!important}.nfm-sep{margin:8px 0!important;background:#4d4d4d!important}
/* csúszkák: piros kitöltés, fehér gomb, ami fölé víve megnő */
.nf-b-imdb input[type=range]{height:4px!important;background:linear-gradient(90deg,#e50914 var(--v,0%),rgba(255,255,255,.25) var(--v,0%))!important;cursor:pointer}
.nf-b-imdb input[type=range]::-webkit-slider-thumb{width:14px!important;height:14px!important;background:#e50914!important;box-shadow:none!important;transition:transform .15s}
.nf-b-imdb input[type=range]:hover::-webkit-slider-thumb,.nf-b-imdb input[type=range]:focus-visible::-webkit-slider-thumb{transform:scale(1.35)}
.nf-b-imdb input[type=range]::-moz-range-thumb{width:14px!important;height:14px!important;background:#e50914!important;transition:transform .15s}
.nf-b-imdb input[type=range]:hover::-moz-range-thumb{transform:scale(1.35)}
.nf-b-imdb input[type=range]:focus-visible{outline:2px solid #fff;outline-offset:6px}
.nf-b-imdb output{color:#fff!important}
`;
    const P = HTMLSelectElement.prototype, dV = Object.getOwnPropertyDescriptor(P, 'value'), dI = Object.getOwnPropertyDescriptor(P, 'selectedIndex');
    let open = null, uid = 0;
    // a választható elem szövege: a „ · ” utáni rész (pl. „· máshol”, „· eredeti nyelven”) halványabban, mint a Netflixen az „(8 rész)”
    const label = (o, into) => { const t = o.label || o.text || '', i = t.indexOf(' · ');
      into.replaceChildren(i > 0 ? t.slice(0, i) : t); if (i > 0) { const s = document.createElement('small'); s.textContent = t.slice(i + 3); into.append(' ', s); } };
    function close(focus) {
      if (!open) return; const { menu, btn, off } = open; open = null; off(); menu.remove(); btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus();
    }
    function choose(sel, i) {
      if (i < 0 || sel.options[i].disabled) return;
      const ch = sel.selectedIndex !== i; dI.set.call(sel, i); sel.__nfs.sync();
      if (ch) { sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
    }
    function openMenu(sel) {
      const btn = sel.__nfs.btn; close();
      const menu = document.createElement('div'), id = 'nfs-' + (++uid);
      menu.className = 'nfs-menu' + (btn.classList.contains('nfs-lg') ? ' nfs-lg' : ''); menu.id = id; menu.setAttribute('role', 'listbox'); menu.tabIndex = -1;
      menu.setAttribute('aria-label', sel.getAttribute('aria-label') || sel.title || '');
      const rows = [];
      [...sel.children].forEach(n => {
        const add = o => { const r = document.createElement('div'), i = o.index; r.className = 'nfs-opt'; r.id = id + '-' + i; r.setAttribute('role', 'option');
          r.setAttribute('aria-selected', String(i === sel.selectedIndex)); if (o.disabled) r.setAttribute('aria-disabled', 'true'); if (o.hidden) return;
          const b = document.createElement('b'), s = document.createElement('span'); b.textContent = i === sel.selectedIndex ? '✓' : ''; label(o, s); r.append(b, s); r.__i = i; rows.push(r); menu.append(r); };
        if (n.tagName === 'OPTGROUP') { const g = document.createElement('div'); g.className = 'nfs-grp'; g.textContent = n.label; g.setAttribute('role', 'presentation'); menu.append(g); [...n.children].forEach(add); }
        else if (n.tagName === 'OPTION') add(n);
      });
      (document.fullscreenElement || document.body).append(menu);
      let act = -1;
      const go = k => { if (!rows.length) return; k = Math.max(0, Math.min(rows.length - 1, k)); if (rows[act]) rows[act].classList.remove('nfs-on');
        act = k; rows[k].classList.add('nfs-on'); menu.setAttribute('aria-activedescendant', rows[k].id); rows[k].scrollIntoView({ block: 'nearest' }); };
      // hely: a gomb alá, ha nem fér, fölé; a lista legalább a gomb széles
      const r = btn.getBoundingClientRect(), below = innerHeight - r.bottom - 12, above = r.top - 12;
      menu.style.minWidth = Math.ceil(r.width) + 'px';
      const h = menu.scrollHeight + 2, up = h > below && above > below;
      menu.style.maxHeight = Math.max(120, Math.min(440, up ? above - 6 : below - 6)) + 'px';
      if (up) { menu.dataset.up = ''; menu.style.bottom = (innerHeight - r.top + 6) + 'px'; } else menu.style.top = (r.bottom + 6) + 'px';
      const left = Math.min(r.left, innerWidth - menu.offsetWidth - 12); menu.style.left = Math.max(12, left) + 'px';
      go(Math.max(0, rows.findIndex(x => x.__i === sel.selectedIndex)));
      let typed = '', tt = 0;
      menu.addEventListener('pointermove', e => { const t = e.target.closest('.nfs-opt'); if (t && rows.indexOf(t) !== act) go(rows.indexOf(t)); });
      menu.addEventListener('click', e => { const t = e.target.closest('.nfs-opt'); if (!t || t.getAttribute('aria-disabled')) return; close(true); choose(sel, t.__i); });
      menu.addEventListener('keydown', e => {
        const k = e.key, page = Math.max(1, Math.floor(menu.clientHeight / 40));
        if (k === 'ArrowDown') go(act + 1); else if (k === 'ArrowUp') go(act - 1); else if (k === 'Home') go(0); else if (k === 'End') go(rows.length - 1);
        else if (k === 'PageDown') go(act + page); else if (k === 'PageUp') go(act - page);
        else if (k === 'Enter' || k === ' ') { const i = rows[act] && rows[act].__i; close(true); if (i != null) choose(sel, i); }
        else if (k === 'Escape') close(true); else if (k === 'Tab') { close(true); return; }
        else if (k.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { clearTimeout(tt); typed += k.toLowerCase(); tt = setTimeout(() => { typed = ''; }, 700);
          const n = rows.length, from = typed.length === 1 ? act + 1 : act; for (let j = 0; j < n; j++) { const x = rows[(from + j) % n]; if (x.textContent.replace('✓', '').trim().toLowerCase().startsWith(typed)) { go((from + j) % n); break; } } }
        else return;
        e.preventDefault(); e.stopPropagation();
      });
      const outside = e => { if (!menu.contains(e.target) && !btn.contains(e.target)) close(); };
      const away = e => { if (!menu.contains(e.target)) close(); };
      const shut = () => close();
      document.addEventListener('pointerdown', outside, true); addEventListener('scroll', away, true); addEventListener('resize', shut); addEventListener('blur', shut);
      open = { sel, menu, btn, off: () => { document.removeEventListener('pointerdown', outside, true); removeEventListener('scroll', away, true); removeEventListener('resize', shut); removeEventListener('blur', shut); } };
      btn.setAttribute('aria-expanded', 'true'); btn.setAttribute('aria-controls', id); menu.focus({ preventScroll: true });
    }
    function enhance(sel) {
      if (sel.__nfs) { if (sel.nextElementSibling !== sel.__nfs.btn) sel.after(sel.__nfs.btn); return; }
      if (sel.multiple || sel.size > 1) return;
      const btn = document.createElement('button'), lbl = document.createElement('span'), car = document.createElement('i');
      btn.type = 'button'; btn.className = 'nfs-btn' + (sel.classList.contains('nf-d-select') ? ' nfs-lg' : ''); btn.setAttribute('aria-haspopup', 'listbox'); btn.setAttribute('aria-expanded', 'false');
      btn.append(lbl, car);
      const sync = () => {
        const o = sel.options[sel.selectedIndex]; if (o) label(o, lbl); else lbl.textContent = '';
        const a = sel.getAttribute('aria-label'); if (a) btn.setAttribute('aria-label', a + (o ? ': ' + o.text : '')); else btn.removeAttribute('aria-label');
        if (sel.title) btn.title = sel.title; btn.hidden = sel.hidden || sel.style.display === 'none'; btn.disabled = sel.disabled;
      };
      sel.__nfs = { btn, sync };
      Object.defineProperty(sel, 'value', { configurable: true, get() { return dV.get.call(this); }, set(v) { dV.set.call(this, v); sync(); } });
      Object.defineProperty(sel, 'selectedIndex', { configurable: true, get() { return dI.get.call(this); }, set(v) { dI.set.call(this, v); sync(); } });
      sel.classList.add('nfs-native'); sel.tabIndex = -1; sel.setAttribute('aria-hidden', 'true');
      sel.addEventListener('change', sync);
      new MutationObserver(() => { sync(); if (open && open.sel === sel) openMenu(sel); })
        .observe(sel, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['hidden', 'style', 'disabled', 'title', 'aria-label', 'label', 'selected'] });
      btn.addEventListener('click', () => { if (open && open.sel === sel) close(); else openMenu(sel); });
      btn.addEventListener('keydown', e => {
        if (open && open.sel === sel && e.key === 'Escape') { close(true); e.preventDefault(); e.stopPropagation(); return; }
        if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key) || (e.altKey && e.key === 'ArrowDown')) { e.preventDefault(); e.stopPropagation(); openMenu(sel); }
      });
      sel.after(btn); sync();
    }
    const scan = root => { if (root.nodeType !== 1) return; if (root.matches(SEL)) enhance(root); else if (root.firstElementChild) root.querySelectorAll(SEL).forEach(enhance); };
    let started = false;
    function start() {
      if (started) return; started = true;
      const st = document.createElement('style'); st.id = 'nf-ui-css'; st.textContent = CSS;
      // a stíluslap mindig a többi után jön, hogy a később betöltött modulstílusok se írják felül: a <html> utolsó gyereke,
      // így a <head>-be tett stílusok után áll; ha a <html> végére kerül egy újabb, újra a végére tesszük
      const last = () => { if (document.documentElement.lastElementChild !== st) document.documentElement.append(st); };
      const boot = () => {
        last(); scan(document.documentElement);
        new MutationObserver(ms => { for (const m of ms) { if (m.target === document.head || m.target === document.documentElement) { if ([...m.addedNodes].some(n => n !== st && (n.tagName === 'STYLE' || n.tagName === 'LINK'))) last(); if (m.target === document.head) continue; }
          m.addedNodes.forEach(scan);
          m.removedNodes.forEach(n => { if (n.nodeType !== 1) return; (n.tagName === 'SELECT' ? [n] : n.firstElementChild ? [...n.querySelectorAll('select')] : []).forEach(s => {
            if (s.__nfs && !s.isConnected) { if (open && open.sel === s) close(); s.__nfs.btn.remove(); } }); }); } })
          .observe(document.documentElement, { childList: true, subtree: true });
      };
      if (document.documentElement) boot(); else { const mo = new MutationObserver(() => { if (document.documentElement) { mo.disconnect(); boot(); } }); mo.observe(document, { childList: true }); }
    }
    return { start, enhance, close };
  })();

  // nagy kezdőbetű (a műfajnevek az oldalakon kisbetűsek); a két oldal is ezt használja
  const cap = t => t ? t.charAt(0).toLocaleUpperCase('hu-HU') + t.slice(1) : t;

  /* ================= Mini-kártya (Netflix hover) – közös váz =================
     A két oldal (filmi.hu, JobbMintATv) Mini objektuma ebből készül; az oldal saját része az o paraméterben jön.
     o.use()            a mini által használt, az oldal hatókörében élő nevek (el, ICON, Modal, Trailer, Player, Watch, loadDetails, Ext).
                        Ext (NF.ext): a Máshol- és a másik oldali címek kártyáinál a TMDB-adatok és az előzetes (nincs itteni adatlap).
                        Függvény, mert a Trailer, Player és Watch később jön létre, mint a Mini.
     o.prefetch(href)   true: rámutatáskor előtölti az adatlapot és az előzetest (az oldal adatlap-címei)
     o.width(r)         a mini szélessége a kártya téglalapjából; o.top(r, W, H) a teteje (a képernyőre szorítás előtt).
                        A kártyák alakja oldalanként más (filmi: álló plakát, JobbMintATv: fekvő kép), ezért ez az oldalé.
     o.card(c)          a kártya adatai: { title, sub, mark, details, opens, resume(d) }
                          mark     kiemelt felirat (pl. É1:R2 vagy a közvetlenül lejátszható rész), a meta sor elején
                          details  van Részletek gomb; opens: a képre kattintás az adatlapot nyitja; resume(d): a lejátszás a folytatásra mutasson
     o.poster           a kártyakép álló plakát (nf-poster-mode), amíg nincs meg a TMDB-háttérkép */
  const MINI_CARDS = '#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card, #nf-modal .nf-card, #nf-vdetail .nf-card';
  function createMini(o) {
    return {
      box: null, timer: null, hideT: null, card: null,
      init() {
        if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
        const { el, Trailer, loadDetails } = o.use();
        this.box = el('div', { id: 'nf-mini', hidden: '' });
        document.body.append(this.box);
        // Megbízható bezárás: minden egérmozgásnál megnézi, hogy a mutató a mini-kártyán (vagy a saját kártyáján) van-e még.
        // (Korábban egy szomszéd kártya érintése törölte a bezárást, és a mini + az előzetes nyitva maradt.)
        document.addEventListener('mousemove', e => {
          if (this.box.hidden) return;
          const inside = this.box.contains(e.target) || (this.card && this.card.contains(e.target));
          if (inside) { clearTimeout(this.hideT); this.hideT = null; } else if (!this.hideT) this.hideSoon();
        }, { passive: true });
        document.documentElement.addEventListener('mouseleave', () => this.hide()); // az egér elhagyta az ablakot
        addEventListener('blur', () => this.hide());
        document.addEventListener('mouseover', e => {
          const c = e.target.closest(MINI_CARDS);
          if (!c || c === this.card || c.closest('#nf-modal')) return; // a megnyitott adatlapon nem
          clearTimeout(this.timer);
          if (Trailer.auto()) { // előtöltés, mire a kártya megnyílik
            const X = o.use().Ext;
            if (X && X.known(c.href)) X.miniMeta(c.href);
            else if (o.prefetch(c.href)) loadDetails(c.href).then(d => { if (d && d.imdbId) Trailer.meta(d.imdbId); });
          }
          this.timer = setTimeout(() => this.show(c), 450);
        });
        document.addEventListener('mouseout', e => {
          const c = e.target.closest(MINI_CARDS); if (!c) return;
          if (this.box.contains(e.relatedTarget) || c.contains(e.relatedTarget)) return;
          clearTimeout(this.timer); // még meg sem nyílt mini: ne nyíljon meg
        });
        addEventListener('scroll', () => this.hide(), { passive: true, capture: true });
        addEventListener('resize', () => this.hide());
      },
      hideSoon() { clearTimeout(this.hideT); this.hideT = setTimeout(() => { this.hideT = null; this.hide(); }, 140); },
      hide() { if (!this.box) return; const { Player } = o.use(); clearTimeout(this.timer); clearTimeout(this.vidT); clearTimeout(this.hideT); this.hideT = null; if (Player.cur && this.box.contains(Player.cur.host)) Player.stop(); this.box.hidden = true; this.card = null; },
      show(c) {
        const html = document.documentElement;
        if (html.classList.contains('nf-modal') || html.classList.contains('nf-searching') && !c.closest('#nf-search')) return; // keresés közben csak a találatok fölött
        const r = c.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
        const { el, ICON, Modal, Trailer, Player, Watch, loadDetails } = o.use();
        this.card = c;
        const W = o.width(r), left = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2));
        const href = c.href, img = (c.querySelector('img') || {}).src || '';
        // Máshol-cím (#nfx=…) vagy a másik oldal címe: az adatok és az előzetes a TMDB-ből jönnek, az adatlap is (Modal → Ext.details);
        // a folytatás-kártya (data-play) közvetlenül indul, a képe nem az adatlapot nyitja
        const X = o.use().Ext, ext = !!X && X.known(href);
        const v = ext ? { ...o.card(c), mark: '', details: true, opens: !c.dataset.play, resume: () => false } : o.card(c), { title, sub, mark } = v;
        const play = el('a', { class: 'nf-iconbtn nf-solid-w', href, 'aria-label': 'Lejátszás', html: ICON.play });
        const ctrl = el('div', { class: 'nf-mi-ctrl' }, [play]);
        if (v.details) ctrl.append(el('button', { type: 'button', class: 'nf-iconbtn nf-mi-x', 'aria-label': 'Részletek', title: 'Részletek', html: ICON.down, onclick: () => Modal.open(href) }));
        const meta = el('div', { class: 'nf-mi-m' }), genres = el('div', { class: 'nf-mi-g' }), titleEl = el('div', { class: 'nf-mi-t', text: title });
        if (mark) meta.append(el('strong', { text: mark, style: 'color:#fff' }));
        else if (sub) meta.append(el('span', { text: sub }));
        const imgEl = el('a', { class: o.poster ? 'nf-mi-img nf-poster-mode' : 'nf-mi-img', href, 'aria-label': title, style: img ? `background-image:url("${img}")` : '' });
        if (v.opens) imgEl.addEventListener('click', e => { if (!e.ctrlKey && !e.metaKey) { e.preventDefault(); Modal.open(href); } });
        this.box.replaceChildren(imgEl, el('div', { class: 'nf-mi-body' }, [ctrl, titleEl, meta, genres]));
        this.box.style.width = W + 'px'; this.box.style.left = left + 'px';
        this.box.hidden = false;
        const H = this.box.offsetHeight;
        this.box.style.top = Math.max(8, Math.min(innerHeight - H - 8, o.top(r, W, H))) + 'px';
        // TMDB: fekvő háttérkép a kártyakép helyett, és ha lehet, az előzetes 200 ms múlva
        const media = m => {
          if (!m || this.card !== c) return;
          if (m.bd) { imgEl.style.backgroundImage = `url("${TMDB_IMG(m.bd, 'w780')}")`; imgEl.classList.remove('nf-poster-mode'); }
          if (!m.k || !Trailer.auto()) return;
          clearTimeout(this.vidT);
          this.vidT = setTimeout(() => {
            if (this.card !== c || this.box.hidden) return;
            const mute = Player.muteButton(); mute.hidden = true; imgEl.append(mute);
            const bar = el('span', { class: 'nf-mi-load', 'aria-hidden': 'true' }); imgEl.append(bar);
            Player.mount(imgEl, m.k, { onStart: () => { mute.hidden = false; bar.remove(); }, onEnd: () => { mute.remove(); bar.remove(); }, onStop: () => { mute.remove(); bar.remove(); } });
          }, 200);
        };
        if (ext) {
          if (Trailer.ready()) X.miniMeta(href).then(m => {
            if (!m || this.card !== c) return;
            media(m);
            meta.replaceChildren();
            if (sub) meta.append(el('span', { text: sub }));
            if (m.vote) meta.append(el('span', { class: 'nf-imdb', text: 'TMDB ' + m.vote }));
            if (m.tv && m.seasons) meta.append(el('span', { text: m.seasons + ' évad' })); else if (m.year) meta.append(el('span', { text: m.year }));
            genres.replaceChildren(); m.genres.slice(0, 3).forEach((g, i) => { if (i) genres.append(el('i', { text: '•' })); genres.append(cap(g)); });
          });
          return;
        }
        loadDetails(href).then(d => {
          if (!d || this.card !== c) return;
          if (v.resume(d)) { const rr = Watch.resume(d); play.href = rr ? rr.href : d.play; if (rr) play.setAttribute('aria-label', rr.label); }
          if (d.imdbId && Trailer.ready()) Trailer.meta(d.imdbId).then(media);
          meta.replaceChildren();
          if (mark) meta.append(el('strong', { text: mark, style: 'color:#fff' }));
          if (d.imdb) meta.append(el('span', { class: 'nf-imdb', text: 'IMDb ' + d.imdb }));
          if (d.age) meta.append(el('span', { class: 'nf-tag', text: d.age + '+' }));
          if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad' }));
          else if (d.year) meta.append(el('span', { text: d.year }));
          meta.append(el('span', { class: 'nf-tag', text: 'HD' }));
          if (!d.isFilm) titleEl.textContent = d.title;
          genres.replaceChildren(); d.cats.slice(0, 3).forEach((g, i) => { if (i) genres.append(el('i', { text: '•' })); genres.append(cap(g.name)); });
        });
      },
    };
  }
  /* ================= Előzetesek: TMDB → YouTube – közös váz =================
     createTrailer(o)   a Trailer objektum: kulcs, be/ki, TMDB-kérés, gyorsítótár, egy kérés imdbId-nként;
                        meta(imdbId) → { k: YouTube-kulcs, bd: háttérkép }, find(imdbId) → csak a kulcs.
       o.get / o.set    tárolás (GMget / GMset), o.cfg az oldal CFG-je, o.toast az oldal üzenetsávja, o.nf az NF
     bestTrailer(list)  a TMDB /videos találataiból a legjobb YouTube-előzetes kulcsa (magyar, Trailer, hivatalos, friss), vagy null
     createYtPlayer(o)  a hangtalan YouTube-előzetes lejátszója (egyszerre egy); o.anchor: ez elé kerül a videó a gazdaelemben */
  const TMDB_IMG = (p, size = 'w1280') => p ? `https://image.tmdb.org/t/p/${size}${p}` : '';

  function bestTrailer(results) {
    const score = x => (x.iso_639_1 === 'hu' ? 100 : 0) + (x.type === 'Trailer' ? 40 : x.type === 'Teaser' ? 20 : 0) + (x.official ? 10 : 0) + (Date.parse(x.published_at) || 0) / 1e13;
    const best = (results || []).filter(x => x.site === 'YouTube' && /^[\w-]{11}$/.test(x.key) && /Trailer|Teaser/.test(x.type)).sort((a, b) => score(b) - score(a))[0];
    return best ? best.key : null;
  }

  function createTrailer(o) {
    const { get, set } = o;
    return {
      key() { return String(get('tmdbKey', '') || '').trim(); },
      enabled() { return o.cfg.trailers && get('nf-trailers', true) !== false; },
      ready() { return this.enabled() && !!this.key() && typeof GM_xmlhttpRequest === 'function'; },
      // automatikus indítás csak, ha nincs kérve mozgáscsökkentés / adatforgalom-takarékosság
      auto() { return !MOBILE && this.ready() && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData); },
      req(path) {
        const k = this.key(); const v4 = k.length > 40; // a v4 "Read Access Token" hosszú JWT, a v3 kulcs 32 karakter
        const url = 'https://api.themoviedb.org/3' + path + (v4 ? '' : (path.includes('?') ? '&' : '?') + 'api_key=' + encodeURIComponent(k));
        return new Promise((resolve, reject) => GM_xmlhttpRequest({
          method: 'GET', url, timeout: 10000, responseType: 'json',
          headers: v4 ? { Authorization: 'Bearer ' + k, accept: 'application/json' } : { accept: 'application/json' },
          onload: r => { if (r.status >= 200 && r.status < 300) { try { resolve(typeof r.response === 'object' && r.response ? r.response : JSON.parse(r.responseText)); } catch (e) { reject(e); } } else reject(new Error('HTTP ' + r.status)); },
          onerror: () => reject(new Error('hálózati hiba')), ontimeout: () => reject(new Error('időtúllépés')),
        }));
      },
      pending: new Map(),
      // a cím előzetesének kulcsa a /find után kapott ['tv'|'movie', id] alapján
      async videoKey(t) { return bestTrailer((await this.req(`/${t[0]}/${t[1]}/videos?include_video_language=hu,en,null`)).results); },
      // a gyorsítótárból: a találat, ha még friss (van kulcs vagy háttérkép: 60 nap, különben 7).
      // A háttérkép nélküli régi bejegyzés (a JobbMintATv korábban csak a kulcsot mentette) elavultnak számít.
      cached(imdbId) {
        if (!imdbId || !this.ready()) return null;
        const hit = (get('nf-tr', {}) || {})[imdbId];
        return hit && 'bd' in hit && Date.now() - hit.t < ((hit.k || hit.bd) ? 60 : 7) * 864e5 ? hit : null;
      },
      // mentés a gyorsítótárba (a legrégebbiek törlésével legfeljebb max darab); a mentett bejegyzést adja vissza
      save(imdbId, entry, max) {
        const c2 = get('nf-tr', {}) || {}; c2[imdbId] = { ...entry, t: Date.now() };
        const ids = Object.keys(c2); if (ids.length > max) ids.sort((a, b) => c2[a].t - c2[b].t).slice(0, ids.length - max).forEach(x => delete c2[x]);
        set('nf-tr', c2);
        return c2[imdbId];
      },
      // imdbId-nként egyszerre egy lekérés; érvénytelen kulcsnál szól, hiba esetén null
      once(imdbId, run) {
        if (this.pending.has(imdbId)) return this.pending.get(imdbId);
        const pr = run().catch(e => { if (/HTTP 401/.test(e.message)) o.toast('<b>A TMDB-kulcs érvénytelen.</b> Add meg újra a Beállításokban.', [['Később', null], ['Beállítások', () => o.nf.openSettings('tmdb'), true]]); return null; })
          .finally(() => this.pending.delete(imdbId));
        this.pending.set(imdbId, pr); return pr;
      },
      // { k: YouTube-kulcs vagy null, bd: háttérkép útvonala vagy null }
      meta(imdbId) {
        if (!this.ready() || !imdbId) return Promise.resolve(null);
        const hit = this.cached(imdbId); if (hit) return Promise.resolve(hit);
        return this.once(imdbId, async () => {
          const f = await this.req(`/find/${imdbId}?external_source=imdb_id`);
          const tv = (f.tv_results || [])[0], mv = (f.movie_results || [])[0], ep = (f.tv_episode_results || [])[0];
          const t = tv ? ['tv', tv.id] : mv ? ['movie', mv.id] : ep ? ['tv', ep.show_id] : null;
          let key = null, bd = (tv || mv || {}).backdrop_path || null;
          if (t) {
            key = await this.videoKey(t);
            if (!bd && ep) { try { const s = await this.req(`/tv/${ep.show_id}`); bd = s.backdrop_path || null; } catch (e) {} }
          }
          return this.save(imdbId, { k: key, bd }, 900);
        });
      },
      // csak a YouTube-kulcs vagy null
      find(imdbId) { return this.meta(imdbId).then(m => m ? m.k : null); },
      askKey() { o.nf.openSettings('tmdb'); },
    };
  }

  function createYtPlayer(o) {
    const { el, ICON, $$, get, set } = o;
    return {
      cur: null,
      muted: get('nf-muted', true) !== false,
      owns(host) { return !!(this.cur && this.cur.host === host); },
      busyElsewhere(host) { return !!(this.cur && this.cur.host !== host && this.cur.host.isConnected && this.cur.started); },
      fit(p) {
        const W = p.host.clientWidth, H = p.host.clientHeight; if (!W || !H) return;
        let w = W, h = W * 9 / 16; if (h < H) { h = H; w = H * 16 / 9; }
        const s = W < 520 ? 1.42 : 1.22; // ráközelít, hogy a YouTube felső sávja és ikonjai ne látsszanak (kis lejátszón erősebben)
        p.ifr.style.width = Math.ceil(w * s) + 'px'; p.ifr.style.height = Math.ceil(h * s) + 'px';
      },
      mount(host, key, hooks = {}) {
        this.stop();
        const src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(key) +
          '?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&cc_load_policy=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
        const wrap = el('div', { class: 'nf-vid', 'aria-hidden': 'true' });
        const ifr = el('iframe', { src, title: 'Előzetes', tabindex: '-1', allow: 'autoplay; encrypted-media; picture-in-picture', referrerpolicy: 'strict-origin-when-cross-origin' });
        wrap.append(ifr);
        const anchor = host.querySelector(o.anchor);
        host.insertBefore(wrap, anchor || null);
        const p = { host, wrap, ifr, ...hooks, started: false, ended: false };
        this.cur = p; this.fit(p);
        p.onResize = () => this.fit(p); addEventListener('resize', p.onResize);
        ifr.addEventListener('load', () => { this.post(p, { event: 'listening', id: 'nf', channel: 'widget' }); });
        // csak akkor jelenik meg, ha a YouTube jelezte, hogy tényleg megy; ha 8 mp alatt sem indul el (letiltott, korhatáros, nem elérhető), marad a borítókép
        p.safety = setTimeout(() => { if (!p.started && !p.ended) this.finish(p, true); }, 8000);
        return p;
      },
      post(p, msg) { try { p.ifr.contentWindow.postMessage(JSON.stringify(msg), 'https://www.youtube-nocookie.com'); } catch (e) {} },
      cmd(p, func) { this.post(p, { event: 'command', func, args: [] }); },
      start(p) {
        if (p.started || p.ended) return; p.started = true;
        p.wrap.classList.add('nf-on');
        if (!this.muted) this.cmd(p, 'unMute');
        if (p.onStart) p.onStart();
      },
      finish(p, stopped) {
        if (p.ended) return; p.ended = true;
        clearTimeout(p.safety); removeEventListener('resize', p.onResize);
        p.wrap.classList.remove('nf-on'); setTimeout(() => p.wrap.remove(), 900);
        if (this.cur === p) this.cur = null;
        const fn = stopped ? p.onStop : p.onEnd; if (fn) fn();
      },
      stop() { if (this.cur) this.finish(this.cur, true); },
      onMessage(e) {
        // Egyszerre csak egy lejátszó él, ezért elég az eredetet ellenőrizni (a Tampermonkey-sandbox miatt az e.source összevetése nem mindig megbízható)
        const p = this.cur; if (!p || e.origin !== 'https://www.youtube-nocookie.com') return;
        let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (_) { return; }
        if (!d || !d.event) return;
        const st = d.event === 'onStateChange' ? d.info : (d.info && typeof d.info.playerState === 'number' ? d.info.playerState : null);
        if (st === 1) this.start(p);
        else if (st === 0) this.finish(p, false);
        if (d.event === 'onError') this.finish(p, true); // hiba: vissza a borítóképre, nem lép tovább
      },
      toggleMute() {
        this.muted = !this.muted; set('nf-muted', this.muted);
        if (this.cur) this.cmd(this.cur, this.muted ? 'mute' : 'unMute');
        $$('.nf-mute:not(.nf-replay)').forEach(b => this.paintMute(b));
      },
      paintMute(b) { b.innerHTML = this.muted ? ICON.mute : ICON.vol; b.setAttribute('aria-label', this.muted ? 'Hang bekapcsolása' : 'Némítás'); b.title = b.getAttribute('aria-label'); },
      muteButton() { const b = el('button', { type: 'button', class: 'nf-mute', onclick: e => { e.preventDefault(); e.stopPropagation(); this.toggleMute(); } }); this.paintMute(b); return b; },
    };
  }
  const Media = (() => {
    const get = (k, d) => (gmGet ? gmGet(k, d) : d), set = (k, v) => { if (gmSet) gmSet(k, v); };
    const mk = (doc, tag, cls, html) => { const e = doc.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
    const ICO = {
      chev: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
      pip: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="15" rx="2"/><rect x="12" y="11.5" width="7.5" height="6" rx="1" fill="currentColor"/></svg>',
      cc: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M10.5 10.2a2.4 2.4 0 1 0 0 3.6M17.5 10.2a2.4 2.4 0 1 0 0 3.6"/></svg>',
      globe: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c2.6 2.8 3.9 6 3.9 9.5S14.6 18.7 12 21.5C9.4 18.7 8.1 15.5 8.1 12S9.4 5.3 12 2.5z"/></svg>',
      next: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5 4.8v14.4a.8.8 0 0 0 1.2.7L16.5 13a1.2 1.2 0 0 0 0-2L6.2 4.1A.8.8 0 0 0 5 4.8zM18 4h2v16h-2z"/></svg>',
      back: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>',
      tv: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="4.5" width="19" height="13" rx="2"/><path d="M8 21h8M12 17.5V21"/></svg>',
      full: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
      x: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
    };
    const pad2 = n => String(n).padStart(2, '0');

    /* ---- keretek: üzenet egy lejátszó-ablaknak és a beágyazott ablakainak ---- */
    const walkPost = (w, msg) => { const go = (x, d) => { try { x.postMessage(msg, '*'); } catch (e) {} if (d > 3) return; try { for (let i = 0; i < x.frames.length; i++) go(x.frames[i], d + 1); } catch (e) {} }; if (w) go(w, 0); };
    const inTree = (w, src) => { const go = (x, d) => { if (x === src) return true; if (d > 3) return false; try { for (let i = 0; i < x.frames.length; i++) if (go(x.frames[i], d + 1)) return true; } catch (e) {} return false; }; return !!(w && src && go(w, 0)); };

    /* ---- letöltés (a Tampermonkey kérése: más oldalról is olvashat) ---- */
    const gmText = (url, opt = {}) => new Promise((res, rej) => {
      if (typeof GM_xmlhttpRequest !== 'function') return rej(new Error('nincs GM_xmlhttpRequest'));
      GM_xmlhttpRequest({ method: opt.method || 'GET', url, timeout: opt.timeout || 20000, responseType: 'arraybuffer', headers: opt.headers || {}, data: opt.data,
        onload: r => {
          if (r.status < 200 || r.status >= 300) return rej(new Error('HTTP ' + r.status));
          let t = ''; try { const b = r.response; t = new TextDecoder('utf-8').decode(b); if (opt.srt && /�/.test(t)) t = new TextDecoder('windows-1250').decode(b); } catch (e) { t = r.responseText || ''; }
          res(t);
        }, onerror: () => rej(new Error('hálózati hiba')), ontimeout: () => rej(new Error('időtúllépés')) });
    });

    /* ---- SRT ---- */
    const tsec = s => { const m = String(s).trim().replace(',', '.').match(/(?:(\d+):)?(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?/); return m ? (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3] + +(m[4] || '0').padEnd(3, '0').slice(0, 3) / 1000 : null; };
    function parseSrt(text) {
      const out = [];
      String(text || '').replace(/^\uFEFF/, '').replace(/\r/g, '').split(/\n\s*\n/).forEach(b => {
        const L = b.split('\n'); const i = L.findIndex(l => /-->/.test(l)); if (i < 0) return;
        const m = L[i].match(/(.+?)\s*-->\s*(.+)/); const st = tsec(m[1]), en = tsec(m[2]); if (st == null || en == null || en <= st) return;
        const tx = L.slice(i + 1).join('\n').replace(/\{\\an\d\}/gi, '').replace(/<\/?(font|i|b|u)[^>]*>/gi, '').trim();
        if (tx) out.push([Math.round(st * 1000) / 1000, Math.round(en * 1000) / 1000, tx]);
      });
      return out.sort((a, b) => a[0] - b[0]);
    }

    /* ---- SubtitleCat: keresés, nyelvek, letöltés; ha nincs kész magyar, gépi fordítás (mint az oldal saját fordítója) ---- */
    const SC = 'https://www.subtitlecat.com';
    const LANG = { hu: 'Magyar', en: 'Angol', de: 'Német', es: 'Spanyol', fr: 'Francia', it: 'Olasz', tr: 'Török', ro: 'Román', sk: 'Szlovák', cs: 'Cseh', pl: 'Lengyel', hr: 'Horvát', sr: 'Szerb' };
    const strip = s => String(s || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&nbsp;/g, ' ').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
    async function scSearch(q) {
      const html = await gmText(`${SC}/index.php?search=${encodeURIComponent(q)}`);
      const out = [], seen = new Set(), re = /<a[^>]+href="(\/?subs\/[^"]+)"[^>]*>([\s\S]*?)<\/a>/gi; let m;
      while ((m = re.exec(html)) && out.length < 30) {
        const path = '/' + m[1].replace(/^\//, ''); if (seen.has(path)) continue; seen.add(path);
        const tr = html.slice(html.lastIndexOf('<tr', m.index), html.indexOf('</tr>', m.index));
        const tds = [...tr.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)].map(x => strip(x[1]));
        out.push({ path, title: strip(m[2]), dl: +((tds.find(t => /download/i.test(t)) || '').match(/\d+/) || [0])[0], langs: +((tds.find(t => /language/i.test(t)) || '').match(/\d+/) || [0])[0] });
      }
      return out;
    }
    async function scPage(path) {
      const html = await gmText(SC + path);
      const ready = {}; let m; const re = /href="([^"]+?-([a-z]{2}(?:-[A-Za-z]{2})?)\.srt)"/g;
      while ((m = re.exec(html))) if (!ready[m[2]]) ready[m[2]] = new URL(m[1], SC + path).href;
      const tr = html.match(/translate_from_server_folder\(\s*'[^']*'\s*,\s*'([^']+)'\s*,\s*'([^']+)'\s*\)/);
      return { ready, orig: tr ? new URL(tr[2].replace(/\/?$/, '/') + tr[1], SC + '/').href : '' };
    }
    async function gtx(text) {
      const r = await gmText('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=hu&dt=t&q=' + encodeURIComponent(text), { timeout: 15000 });
      const j = JSON.parse(r); if (!Array.isArray(j && j[0])) throw new Error('fordítás');
      return j[0].map(x => (x && x[0]) || '').join('');
    }
    async function translateSrt(srt, onProg) {
      const lines = String(srt).replace(/^\uFEFF/, '').replace(/\r/g, '').split('\n');
      const meta = l => /^[0-9 ]*$/.test(l) || /-->/.test(l);
      const batches = []; let cur = [], len = 0;
      lines.forEach((l, i) => { if (meta(l)) return; const piece = l.replace(/<\/?font[^>]*>/gi, '').replace(/&/g, 'and'); if (len + piece.length > 1400 && cur.length) { batches.push(cur); cur = []; len = 0; } cur.push([i, piece]); len += piece.length + 1; });
      if (cur.length) batches.push(cur);
      let done = 0;
      const work = async b => {
        let t = ''; for (let a = 0; a < 3; a++) { try { t = await gtx(b.map(x => x[1]).join('\n')); break; } catch (e) { if (a === 2) throw e; await new Promise(r => setTimeout(r, 500 * (a + 1))); } }
        const parts = t.split('\n'); b.forEach(([i], k) => { lines[i] = parts[k] != null ? parts[k] : lines[i]; });
        done++; if (onProg) onProg(Math.round(done / batches.length * 100));
      };
      let k = 0; await Promise.all([0, 1, 2, 3].map(async () => { while (k < batches.length) await work(batches[k++]); }));
      return lines.join('\n');
    }
    // felirat-szöveg (gyorsítótár: az utolsó 25)
    async function subText(sel, onProg) {
      const key = sel.path + '|' + sel.lang + (sel.mt ? '|mt' : '');
      const c = get('nf-subtxt', {}) || {}; if (c[key] && c[key].s) return c[key].s;
      let s;
      if (sel.mt) { const src = await gmText(sel.url, { srt: true }); if (!/-->/.test(src)) throw new Error('a forrásfelirat nem elérhető'); s = await translateSrt(src, onProg); }
      else { s = await gmText(sel.url, { srt: true }); if (!/-->/.test(s)) throw new Error('üres felirat'); }
      const c2 = get('nf-subtxt', {}) || {}; c2[key] = { s, t: Date.now() };
      const ks = Object.keys(c2); if (ks.length > 25) ks.sort((a, b) => c2[a].t - c2[b].t).slice(0, ks.length - 25).forEach(x => delete c2[x]);
      set('nf-subtxt', c2); return s;
    }
    const subQuery = ctx => `${ctx.orig || ctx.title}${!ctx.isFilm && ctx.s ? ` S${pad2(ctx.s)}E${pad2(ctx.e)}` : ''}`;
    // a következő rész előtöltött feliratai: nf-subpre[sorozat|évad|rész] = { hu, en, t } (a hivatkozás oldalanként másképp normalizált, ezért nem az a kulcs)
    const epKey = (c, s = c.s, e = c.e) => !c.isFilm && s && e ? `${c.slug || nrmT(c.orig || c.title)}|${s}|${e}` : '';
    const nrmT = t => String(t || '').toLowerCase().replace(/\s+/g, ' ').trim();
    const preOf = c => { const k = epKey(c), x = k && (get('nf-subpre', {}) || {})[k]; return x && Date.now() - x.t < 3 * 864e5 ? x : null; };
    // automatikus választás egy részhez: a keresés első olyan találata, amelyben van kész magyar (vagy gépi fordításra alkalmas)
    async function autoPick(ctx) {
      const want = (get('nf-subauto', {}) || {})[ctx.slug]; if (!want) return null;
      const pre = preOf(ctx); if (pre && pre[want]) return pre[want]; // az előző rész alatt már megkeresve és letöltve
      const list = await scSearch(subQuery(ctx)).catch(() => []);
      const tag = !ctx.isFilm && ctx.s ? new RegExp(`s0?${ctx.s}\\s*e0?${ctx.e}(?!\\d)`, 'i') : null;
      for (const r of list.filter(x => !tag || tag.test(x.title)).slice(0, 4)) {
        const pg = await scPage(r.path).catch(() => null); if (!pg) continue;
        if (pg.ready[want]) return { path: r.path, name: r.title, lang: want, url: pg.ready[want], off: 0 };
        if (want === 'hu' && pg.orig) return { path: r.path, name: r.title, lang: 'hu', url: pg.orig, mt: 1, off: 0 };
      }
      return null;
    }
    // A következő rész magyar és angol feliratának előtöltése, amíg az aktuálisat nézed: keresés, letöltés, a magyarnál szükség esetén
    // gépi fordítás (ez a lassú rész). A szöveg a felirat-gyorsítótárba (subText) kerül, a választás az nf-subpre-be: a következő rész
    // automatikus felirata és a Felirat panel „Előtöltve” gombjai innen azonnal dolgoznak. Egy részt egyszerre egyszer.
    const PRE_RUN = new Map();
    function preloadNext(c) {
      const s = c.nextEp && c.nextEp.s, e = c.nextEp && c.nextEp.e, k = c.next && epKey(c, s, e);
      if (!k) return Promise.resolve(null);
      const n = { ...c, s, e, href: c.next };
      if (preOf(n)) return Promise.resolve(preOf(n));
      if (!PRE_RUN.has(k)) PRE_RUN.set(k, (async () => {
        const list = await scSearch(subQuery(n)).catch(() => []);
        const tag = new RegExp(`s0?${s}\\s*e0?${e}(?!\\d)`, 'i'), out = { hu: null, en: null };
        let huMt = null;
        for (const r of list.filter(x => tag.test(x.title)).slice(0, 4)) {
          const pg = await scPage(r.path).catch(() => null); if (!pg) continue;
          const sel = (lang, url, mt) => ({ path: r.path, name: r.title, lang, url, off: 0, ...(mt ? { mt: 1 } : {}) });
          if (!out.hu && pg.ready.hu) out.hu = sel('hu', pg.ready.hu);
          if (!out.en && pg.ready.en) out.en = sel('en', pg.ready.en);
          if (!huMt && pg.orig) huMt = sel('hu', pg.orig, true);
          if (out.hu && out.en) break;
        }
        if (!out.hu) out.hu = huMt;
        for (const l of ['en', 'hu']) if (out[l]) await subText(out[l]).catch(() => { out[l] = null; }); // egymás után: a lejátszás mellett kíméletesen
        if (!out.hu && !out.en) return null;
        const all = get('nf-subpre', {}) || {}; all[k] = { ...out, t: Date.now() };
        const ks = Object.keys(all); if (ks.length > 40) ks.sort((a, b) => all[a].t - all[b].t).slice(0, ks.length - 40).forEach(x => delete all[x]);
        set('nf-subpre', all); return all[k];
      })().catch(() => null).finally(() => PRE_RUN.delete(k)));
      return PRE_RUN.get(k);
    }
    // mikor induljon: ha feliratot használsz ennél a címnél (most be van kapcsolva, vagy automatikus), és már legalább 90 mp-et néztél
    const preWanted = (c, subsOn, t) => !c.isFilm && !!c.next && t >= 90 && (subsOn || !!(get('nf-subauto', {}) || {})[c.slug]);

    /* ---- eredeti nyelv: online forrás (alapból 111movies, IMDb-azonosítóval; a többi TMDB-azonosítóval) ----
       nf-orig: címenként a forrás azonosítója (a régi 1-es érték = 111movies); nf-orig-def: a legutóbb választott forrás */
    const Orig = {
      on: slug => !!(slug && (get('nf-orig', {}) || {})[slug]),
      prov: slug => PROVS.find(x => x.id === (get('nf-orig', {}) || {})[slug]) || PROVS.find(x => x.id === get('nf-orig-def', '111')) || PROVS[0],
      set(slug, v) { const o = get('nf-orig', {}) || {}; if (v) o[slug] = typeof v === 'string' ? v : Orig.prov(slug).id; else delete o[slug]; set('nf-orig', o); if (typeof v === 'string') set('nf-orig-def', v); },
      url: (ctx, t) => { if (!ctx.imdb) return ''; let p = Orig.prov(ctx.slug), id = p.imdb ? ctx.imdb : tmdbIdCached(ctx.imdb);
        if (!id) { p = PROVS[0]; id = ctx.imdb; } return p.url(!ctx.isFilm, id, ctx.s || 1, ctx.e || 1, t); },
    };
    const srcFor = (ctx, t) => (Orig.on(ctx.slug) && ctx.imdb ? Orig.url(ctx, t) : ctx.src) || '';

    /* ---- stílus ---- */
    const CSS = `
.nfm-pop,.nfm-pop *{box-sizing:border-box;float:none!important}
.nfm-pop{position:fixed;z-index:2147483000;right:max(16px,calc(50% - 640px));top:calc(var(--nf-head,68px) + 12px);width:min(460px,calc(100vw - 32px));max-height:calc(100vh - 120px);overflow:auto;
  background:#181818;color:#e5e5e5;border-radius:10px;box-shadow:0 18px 60px rgba(0,0,0,.75);font:400 14px/1.45 Inter,system-ui,sans-serif;padding:18px 18px 16px;text-align:left}
.nfm-pop h3{display:flex;align-items:center;justify-content:space-between;margin:0 0 12px!important;font:800 18px Inter!important;color:#fff!important;padding:0!important;background:none!important;border:0!important}
.nfm-x{width:32px;height:32px;border:0;border-radius:50%;background:transparent;color:#fff;cursor:pointer;display:inline-flex;align-items:center;justify-content:center}.nfm-x:hover{background:rgba(255,255,255,.12)}.nfm-x svg{width:18px;height:18px}
.nfm-row{display:flex;gap:8px;margin:0 0 10px}
.nfm-in{flex:1;min-width:0;height:40px;padding:0 12px;border-radius:6px;border:1px solid #3a3a3a;background:#0f0f0f;color:#fff;font:500 14px Inter}
.nfm-b{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:40px;padding:0 14px;border-radius:6px;border:0;background:rgba(255,255,255,.12);color:#fff;font:700 13px Inter;cursor:pointer;white-space:nowrap}
.nfm-b svg{width:18px;height:18px;flex:none}.nfm-b:hover{background:rgba(255,255,255,.22)}.nfm-b.nfm-pri{background:#fff;color:#000}.nfm-b.nfm-pri:hover{background:rgba(255,255,255,.82)}.nfm-b[disabled]{opacity:.5;cursor:default}
.nfm-list{display:flex;flex-direction:column;gap:6px;margin:6px 0 4px}
.nfm-it{display:block;width:100%;text-align:left;padding:9px 12px;border-radius:6px;border:0;background:#232323;color:#e5e5e5;cursor:pointer;font:600 13px/1.35 Inter;word-break:break-word}
.nfm-it:hover,.nfm-it.nfm-on{background:#333;color:#fff}.nfm-it small{display:block;font:500 12px Inter;color:#9a9a9a;margin-top:2px}
.nfm-st{font:500 13px Inter;color:#a3a3a3;margin:8px 0 0;min-height:18px}
.nfm-chk{display:flex;align-items:center;gap:8px;margin:12px 0 0;font:500 13px Inter;color:#ccc;cursor:pointer}
.nfm-ov,.nfm-ov *{box-sizing:border-box;float:none!important}
.nfm-ov{position:absolute;inset:0;z-index:45;display:flex;align-items:center;justify-content:center;background:#000;color:#fff;font-family:Inter,system-ui,sans-serif;text-align:center;padding:20px}
.nfm-ov h3{font:800 22px Inter!important;margin:0 0 8px!important;color:#fff!important;background:none!important;border:0!important;padding:0!important}.nfm-ov p{margin:0 0 18px;color:#aaa;font:400 14px/1.5 Inter}
.nfm-on-btn{box-shadow:inset 0 0 0 2px #fff}
#nf-player-tools>button.nfm-globe{border-radius:6px 0 0 6px}#nf-player-tools>button.nfm-chev{width:22px;margin-left:-5px;border-radius:0 6px 6px 0}#nf-player-tools>button.nfm-chev svg{width:14px;height:14px}
.nfm-menu,.nfm-menu *{box-sizing:border-box;float:none!important}
.nfm-menu{position:fixed;z-index:2147483000;min-width:230px;max-height:min(460px,calc(100vh - 24px));overflow:auto;padding:6px;border-radius:8px;background:#181818;box-shadow:0 14px 44px rgba(0,0,0,.75);font:500 14px Inter,system-ui,sans-serif;text-align:left}
.nfm-menu h4{margin:6px 10px 6px!important;font:700 11px Inter!important;letter-spacing:.06em;text-transform:uppercase;color:#8c8c8c!important;padding:0!important;background:none!important;border:0!important}
.nfm-mi{display:flex;align-items:center;gap:10px;width:100%;padding:8px 10px;border:0;border-radius:5px;background:transparent;color:#e5e5e5;cursor:pointer;font:500 14px Inter,system-ui,sans-serif;text-align:left}
.nfm-mi:hover,.nfm-mi:focus-visible{background:#2e2e2e;color:#fff;outline:0}.nfm-mi i{width:16px;font-style:normal;color:#fff;flex:none}.nfm-mi small{margin-left:auto;color:#8c8c8c;font:500 12px Inter}
.nfm-sep{height:1px;margin:6px 4px;background:#2e2e2e}
`;
    const PIP_BASE = `
#nfp-wrap{position:fixed;inset:0}
#nfp-wrap iframe{position:absolute;inset:0;width:100%;height:100%;border:0;background:#000}
#nfp-bar{position:absolute;left:0;right:0;top:0;z-index:40;display:flex;align-items:center;gap:8px;padding:8px 10px;background:linear-gradient(180deg,rgba(0,0,0,.85),transparent);color:#fff;opacity:0;transition:opacity .2s;pointer-events:none}
#nfp-bar .t{flex:1;min-width:0;font:700 13px/1.2 Inter,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#nfp-bar button{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 10px;border-radius:15px;border:0;background:rgba(255,255,255,.16);color:#fff;font:700 12px Inter,system-ui,sans-serif;cursor:pointer}
#nfp-bar button:hover{background:rgba(255,255,255,.3)}#nfp-bar svg{width:16px;height:16px}
#nfp-msg{position:absolute;inset:0;z-index:35;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;background:#000;color:#ddd;text-align:center;font:500 14px/1.45 Inter,system-ui,sans-serif}
#nfp-msg[hidden]{display:none}
#nfp-msg button{height:34px;padding:0 14px;border-radius:6px;border:0;background:#fff;color:#000;font:700 13px Inter,system-ui,sans-serif;cursor:pointer}
`;
    const PIP_CSS = `html,body{margin:0;height:100%;background:#000;overflow:hidden;font-family:Inter,"Segoe UI",system-ui,sans-serif}${PIP_BASE}
body:hover #nfp-bar,#nfp-bar:focus-within{opacity:1;pointer-events:auto}`;
    /* tévé mód: ugyanez a lapon belül, egy teljes képernyős rétegben. Az egér a beágyazott lejátszó fölött nem látszik a lapnak,
       ezért a felső sáv csak akkor jelenik meg, ha az egér a sáv fölé ér, a megnyitáskor és részváltáskor pedig pár másodpercre. */
    const TV_CSS = `#nf-tv{position:fixed;inset:0;z-index:2147483600;background:#000;font-family:Inter,"Segoe UI",system-ui,sans-serif}
#nf-tv #nfp-wrap{position:absolute}${PIP_BASE}
#nf-tv #nfp-bar{pointer-events:auto;padding-bottom:22px}
#nf-tv #nfp-bar:hover,#nf-tv #nfp-bar:focus-within,#nf-tv.nf-tv-show #nfp-bar{opacity:1}`;
    let cssDone = false;
    const css = () => { if (cssDone) return; cssDone = true; const st = document.createElement('style'); st.textContent = CSS; (document.head || document.documentElement).append(st); };

    /* ================= vezérlő egy lejátszó oldalhoz =================
       S: { ctx, frame(): <iframe>, host(): elem, resolve(url) → ctx, save(ctx,t,dur), prog(href) → {t,dur}, seek(t,exact), toast, btn(icon,label,onclick) → elem,
            mount(buttons[]) } — oldalanként (filmi / JobbMintATv) adja meg a futtató. */
    function controller(S) {
      css();
      let ctx = S.ctx, last = { t: 0, dur: 0 }, subs = null; // subs: { sel, cues, off }
      const seenSrc = new WeakSet(); let pendingSeek = null, preFor = '';
      const mainWin = () => { const f = S.frame(); return f && f.contentWindow; };
      const sendSubs = w => walkPost(w, subs ? { nfCmd: 1, cmd: 'subs', cues: subs.cues, off: subs.off, label: LANG[subs.sel.lang] || subs.sel.lang } : { nfCmd: 1, cmd: 'subs', cues: null });
      // az ügynök üzenetei a lapon lévő lejátszóból: új ablak (újratöltés, forrásváltás) → felirat újraküldése, várakozó tekerés
      addEventListener('message', e => {
        const m = e.data; if (!m || m.nfAgent !== 1 || !inTree(mainWin(), e.source)) return;
        if (!seenSrc.has(e.source)) { seenSrc.add(e.source); if (subs) setTimeout(() => sendSubs(mainWin()), 300); }
        if (m.kind === 'pos' && m.dur > 60) {
          last = { t: +m.t || 0, dur: +m.dur || 0 };
          if (pendingSeek != null) { const t = pendingSeek; pendingSeek = null; S.seek(t, true); }
          if (preFor !== ctx.href && preWanted(ctx, !!subs, last.t)) { preFor = ctx.href; preloadNext(ctx); }
        }
      });
      const btns = {};
      /* ---- felirat ---- */
      const subSel = () => (get('nf-subsel', {}) || {})[ctx.href] || null;
      const saveSel = sel => { const o = get('nf-subsel', {}) || {}; if (sel) o[ctx.href] = { ...sel, t: Date.now() }; else delete o[ctx.href];
        const ks = Object.keys(o); if (ks.length > 400) ks.sort((a, b) => o[a].t - o[b].t).slice(0, ks.length - 400).forEach(k => delete o[k]); set('nf-subsel', o); };
      async function applySel(sel, onProg) {
        const txt = await subText(sel, onProg); const cues = parseSrt(txt); if (!cues.length) throw new Error('nem sikerült értelmezni a feliratot');
        subs = { sel, cues, off: sel.off || 0 }; sendSubs(mainWin()); if (pip) pip.subs(); paint(); return cues.length;
      }
      const subsOff = () => { subs = null; saveSel(null); sendSubs(mainWin()); if (pip) pip.subs(); paint(); };
      function paint() {
        if (btns.cc) btns.cc.classList.toggle('nfm-on-btn', !!subs);
        if (btns.orig) btns.orig.classList.toggle('nfm-on-btn', Orig.on(ctx.slug));
      }
      function subPanel() {
        const old = document.querySelector('.nfm-pop'); if (old) { old.remove(); return; }
        const pop = mk(document, 'div', 'nfm-pop'); pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', 'Felirat');
        const close = mk(document, 'button', 'nfm-x', ICO.x); close.type = 'button'; close.setAttribute('aria-label', 'Bezárás'); close.onclick = () => pop.remove();
        const h = mk(document, 'h3'); h.append('Felirat (SubtitleCat)', close);
        const inp = mk(document, 'input', 'nfm-in'); inp.type = 'search'; inp.value = subQuery(ctx); inp.setAttribute('aria-label', 'Felirat keresése');
        const go = mk(document, 'button', 'nfm-b nfm-pri', 'Keresés'); go.type = 'button';
        const row1 = mk(document, 'div', 'nfm-row'); row1.append(inp, go);
        const list = mk(document, 'div', 'nfm-list'), st = mk(document, 'p', 'nfm-st');
        st.setAttribute('aria-live', 'polite');
        // időeltolás + kikapcsolás, ha már van felirat
        const tools = mk(document, 'div', 'nfm-row'); tools.style.marginTop = '10px';
        const offTxt = mk(document, 'span'); offTxt.style.cssText = 'align-self:center;font:600 13px Inter;color:#ccc;min-width:92px;text-align:center';
        const shift = d => { if (!subs) return; subs.off = Math.round((subs.off + d) * 10) / 10; subs.sel.off = subs.off; saveSel(subs.sel); sendSubs(mainWin()); if (pip) pip.subs(); offTxt.textContent = `Eltolás: ${subs.off > 0 ? '+' : ''}${subs.off.toFixed(1)} mp`; };
        const minus = mk(document, 'button', 'nfm-b', '−0,5 mp'), plus = mk(document, 'button', 'nfm-b', '+0,5 mp'), offB = mk(document, 'button', 'nfm-b', 'Kikapcsolás');
        [minus, plus, offB].forEach(b => { b.type = 'button'; });
        minus.onclick = () => shift(-0.5); plus.onclick = () => shift(0.5); offB.onclick = () => { subsOff(); refreshTools(); st.textContent = 'Felirat kikapcsolva.'; };
        tools.append(minus, offTxt, plus, offB);
        const refreshTools = () => { tools.hidden = !subs; if (subs) offTxt.textContent = `Eltolás: ${subs.off > 0 ? '+' : ''}${subs.off.toFixed(1)} mp`; };
        const auto = mk(document, 'label', 'nfm-chk'); const cb = mk(document, 'input'); cb.type = 'checkbox';
        cb.checked = !!(get('nf-subauto', {}) || {})[ctx.slug];
        cb.onchange = () => { const o = get('nf-subauto', {}) || {}; if (cb.checked) o[ctx.slug] = (subs && subs.sel.lang) || 'hu'; else delete o[ctx.slug]; set('nf-subauto', o); };
        auto.append(cb, ctx.isFilm ? 'Emlékezzen erre a filmhez' : 'A sorozat többi részéhez is keressen automatikusan');
        const choose = async r => {
          [...list.children].forEach(x => x.classList.toggle('nfm-on', x.dataset.p === r.path));
          st.textContent = 'Nyelvek betöltése…';
          let pg; try { pg = await scPage(r.path); } catch (e) { st.textContent = 'Nem sikerült megnyitni a feliratot.'; return; }
          const opts = [];
          if (pg.ready.hu) opts.push(['Magyar (kész)', { lang: 'hu', url: pg.ready.hu }]);
          else if (pg.orig) opts.push(['Magyar (gépi fordítás)', { lang: 'hu', url: pg.orig, mt: 1 }]);
          ['en', 'de', 'es', 'fr', 'it'].forEach(l => { if (pg.ready[l]) opts.push([LANG[l] + ' (kész)', { lang: l, url: pg.ready[l] }]); });
          if (!opts.length) { st.textContent = 'Ehhez nincs letölthető felirat.'; return; }
          st.replaceChildren('Nyelv: ');
          opts.forEach(([label, o]) => {
            const b = mk(document, 'button', 'nfm-b', label); b.type = 'button'; b.style.margin = '4px 6px 0 0';
            b.onclick = async () => {
              const sel = { path: r.path, name: r.title, off: 0, ...o };
              st.textContent = o.mt ? 'Fordítás magyarra… 0%' : 'Letöltés…';
              try { const n = await applySel(sel, p => { st.textContent = `Fordítás magyarra… ${p}%`; }); saveSel(sel);
                if (cb.checked) cb.onchange();
                st.textContent = `Bekapcsolva: ${LANG[o.lang] || o.lang}${o.mt ? ' (gépi fordítás)' : ''}, ${n} felirat-sor.`; refreshTools();
              } catch (e) { st.textContent = 'Hiba: ' + (e && e.message || e); }
            };
            st.append(b);
          });
        };
        const search = async () => {
          const q = inp.value.trim(); if (!q) return;
          list.replaceChildren(); st.textContent = 'Keresés…';
          let res = []; try { res = await scSearch(q); } catch (e) { st.textContent = 'A SubtitleCat nem érhető el.'; return; }
          if (!res.length) { st.textContent = 'Nincs találat. Próbáld rövidebben (pl. csak a címmel).'; return; }
          st.textContent = 'Válassz feliratot:';
          res.slice(0, 12).forEach(r => { const b = mk(document, 'button', 'nfm-it'); b.type = 'button'; b.dataset.p = r.path; b.append(r.title);
            b.append(mk(document, 'small', '', [r.langs ? r.langs + ' nyelv' : '', r.dl ? r.dl + ' letöltés' : ''].filter(Boolean).join(' · '))); b.onclick = () => choose(r); list.append(b); });
        };
        go.onclick = search; inp.addEventListener('keydown', e => { if (e.key === 'Enter') search(); if (e.key === 'Escape') pop.remove(); });
        // az előző rész alatt előtöltött feliratok: egy kattintás, letöltés és fordítás nélkül
        const pre = preOf(ctx), quick = mk(document, 'div', 'nfm-row');
        if (pre) {
          quick.style.cssText = 'align-items:center;flex-wrap:wrap';
          quick.append(mk(document, 'span', '', 'Előtöltve:'));
          [['hu', 'Magyar'], ['en', 'Angol']].forEach(([l, label]) => { const sel = pre[l]; if (!sel) return;
            const b = mk(document, 'button', 'nfm-b' + (subs && subs.sel.url === sel.url ? ' nfm-pri' : ''), label + (sel.mt ? ' (gépi)' : '')); b.type = 'button';
            b.onclick = async () => { try { const n = await applySel({ ...sel }); saveSel(sel); if (cb.checked) cb.onchange();
              st.textContent = `Bekapcsolva: ${LANG[l]}${sel.mt ? ' (gépi fordítás)' : ''}, ${n} felirat-sor.`; refreshTools();
              [...quick.querySelectorAll('.nfm-b')].forEach(x => x.classList.toggle('nfm-pri', x === b)); } catch (e) { st.textContent = 'Hiba: ' + (e && e.message || e); } };
            quick.append(b); });
        }
        pop.append(h, ...(pre ? [quick] : []), row1, list, st, tools, auto, mk(document, 'div', 'nfm-st', 'Feliratok: SubtitleCat · gépi fordítás: Google Fordító'));
        refreshTools(); document.body.append(pop); inp.focus();
        if (subs) st.textContent = `Most: ${subs.sel.name} · ${LANG[subs.sel.lang] || subs.sel.lang}`; else search();
      }
      /* ---- eredeti nyelv ---- */
      async function setOrig(v, pid) {
        if (!ctx.imdb) { S.toast('<b>Eredeti nyelv</b><br>Ehhez a címhez nem találtam IMDb-azonosítót, ezért nem tudom megkeresni.'); return; }
        if (v) { // a TMDB-azonosítós forráshoz előbb az azonosító kell
          const p = pid ? PROVS.find(x => x.id === pid) : Orig.prov(ctx.slug);
          if (p && !p.imdb && !(await tmdbIdOf(ctx.imdb))) { S.toast(`<b>${p.name}</b><br>Ehhez a címhez nem találtam TMDB-azonosítót, ezért ez a forrás nem használható. Próbáld a 111movies-t.`); return; }
        }
        Orig.set(ctx.slug, v ? (pid || true) : false); paint();
        const f = S.frame(); if (!f) return;
        S.sourceChanged(v);
        const t = last.t > 5 ? last.t : ((S.prog(ctx.href) || {}).t || 0);
        const url = v ? Orig.url(ctx, 0) : ctx.src;
        if (f.hasAttribute('data-src')) f.setAttribute('data-src', url);
        if (f.getAttribute('src') && f.getAttribute('src') !== 'about:blank') { f.src = url; if (t > 5) pendingSeek = t; }
        S.toast(v ? `<b>Eredeti nyelv</b><br>A ${Orig.prov(ctx.slug).name} lejátszója az eredeti hanggal. A sorozat többi részénél is így marad. Ha nem indul el, a földgömb melletti nyíllal másik forrást választhatsz.` : '<b>Magyar változat</b><br>Visszaváltottam az oldal saját lejátszójára.');
        setTimeout(() => { const x = document.getElementById('nf-toast'); if (x) x.remove(); }, 6000);
      }
      // a földgömb melletti nyíl: forrásválasztó menü
      function origMenu() {
        const old = document.querySelector('.nfm-menu'); if (old) { old.remove(); return; }
        const m = mk(document, 'div', 'nfm-menu'); m.setAttribute('role', 'menu'); m.setAttribute('aria-label', 'Forrás');
        const on = Orig.on(ctx.slug), cur = on ? Orig.prov(ctx.slug).id : '';
        const item = (label, sel, fn, note) => { const b = mk(document, 'button', 'nfm-mi'); b.type = 'button'; b.setAttribute('role', 'menuitemradio'); b.setAttribute('aria-checked', String(sel));
          b.append(mk(document, 'i', '', sel ? '✓' : ''), label); if (note) b.append(mk(document, 'small', '', note)); b.onclick = () => { close(); fn(); }; return b; };
        m.append(item('Az oldal lejátszója', !on, () => { if (on) setOrig(false); }, 'magyar'), mk(document, 'div', 'nfm-sep'), mk(document, 'h4', '', 'Eredeti nyelven'));
        PROVS.forEach(p => m.append(item(p.name, cur === p.id, () => setOrig(true, p.id))));
        const r = btns.chev.getBoundingClientRect(); document.body.append(m);
        const h = m.offsetHeight, below = innerHeight - r.bottom - 18; // lent, ha elfér; különben a gomb fölött
        m.style.top = (h <= below || r.top - 18 < h ? Math.max(12, Math.min(r.bottom + 6, innerHeight - h - 12)) : r.top - 6 - h) + 'px'; m.style.left = Math.max(12, Math.min(r.right - m.offsetWidth, innerWidth - m.offsetWidth - 12)) + 'px';
        const close = () => { m.remove(); removeEventListener('pointerdown', out, true); removeEventListener('keydown', esc, true); };
        const out = e => { if (!m.contains(e.target) && e.target !== btns.chev && !btns.chev.contains(e.target)) close(); };
        const esc = e => { if (e.key === 'Escape') { e.stopPropagation(); close(); btns.chev.focus(); } };
        addEventListener('pointerdown', out, true); addEventListener('keydown', esc, true);
        (m.querySelector('[aria-checked="true"]') || m.querySelector('.nfm-mi')).focus();
      }
      /* ---- kép a képben ---- */
      let pip = null;
      async function openPip(tv) {
        if (pip) { pip.close(); return; }
        pip = await Pip(ctx, { ...S, seekWhenReady: t => { pendingSeek = t; }, lastT: () => last.t }, { getSubs: () => subs, setCtx: c => { ctx = c; }, onClose: () => { pip = null; } }, tv === true);
      }
      const openTv = () => openPip(true);
      /* ---- gombok ---- */
      btns.cc = S.btn(ICO.cc, 'Felirat', subPanel); btns.cc.dataset.action = 'cc';
      if (!S.noOrig) { btns.orig = S.btn(ICO.globe, 'Eredeti nyelv', () => setOrig(!Orig.on(ctx.slug))); btns.orig.classList.add('nfm-globe');
        btns.chev = S.btn(ICO.chev, 'Forrás választása', origMenu); btns.chev.classList.add('nfm-chev'); btns.chev.setAttribute('aria-haspopup', 'menu'); }
      btns.pip = S.btn(ICO.pip, 'Kép a képben', () => openPip(false)); btns.pip.dataset.action = 'pip';
      btns.tv = S.btn(ICO.tv, 'Tévé mód (teljes képernyő, a részek oldalbetöltés nélkül váltanak: tévére küldéshez)', openTv); btns.tv.dataset.action = 'tv';
      S.mount([btns.cc, btns.orig, btns.chev, btns.pip, btns.tv].filter(Boolean));
      paint();
      addEventListener('keydown', e => {
        const t = e.target; if (e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
        if (document.documentElement.classList.contains('nf-searching') || document.documentElement.classList.contains('nf-modal')) return;
        if (e.key.toLowerCase() === 'i') { e.preventDefault(); openPip(false); }
        else if (e.key.toLowerCase() === 'f') { e.preventDefault(); openTv(); }
      });
      // betöltéskor: eredeti nyelv, ha a címnél be van kapcsolva; mentett vagy automatikus felirat
      if (!S.noOrig && Orig.on(ctx.slug) && ctx.imdb) (async () => {
        if (!Orig.prov(ctx.slug).imdb) await tmdbIdOf(ctx.imdb); // a TMDB-azonosítós forráshoz (ha nincs meg, a 111movies indul)
        const f = S.frame(); const url = Orig.url(ctx, 0); if (f) { S.sourceChanged(true); if (f.hasAttribute('data-src')) f.setAttribute('data-src', url); if (f.getAttribute('src')) f.src = url; }
      })();
      (async () => {
        const sel = subSel() || await autoPick(ctx).catch(() => null);
        if (sel) { try { await applySel(sel); saveSel(sel); } catch (e) {} }
      })();
      return { get ctx() { return ctx; } };
    }

    /* ================= kép a képben ablak, részváltással ================= */
    /* tv: tévé mód. A kép a képben ablak helyett a lapon nyílik egy teljes képernyős réteg, és a részek ebben cserélődnek, oldalbetöltés
       nélkül. A lapváltás kiléptet a teljes képernyőből, és a Chrome „Küldés” (Cast) képét is megszakítja (fekete kép, elakadás a tévén):
       így a lap és a teljes képernyő végig ugyanaz marad. A teljes képernyőt még az első várakozás előtt kérjük, a kattintás idejében. */
    async function Pip(ctx0, S, H, tv) {
      let win = null, D = null, root = null;
      const fsEl = () => document.fullscreenElement || document.webkitFullscreenElement || null;
      const goFull = () => { const rq = root.requestFullscreen || root.webkitRequestFullscreen; try { const p = rq && rq.call(root, { navigationUI: 'hide' }); if (p && p.catch) p.catch(() => {}); } catch (e) {} };
      if (tv) {
        win = window; D = document;
        if (!D.getElementById('nf-tv-css')) { const st = mk(D, 'style'); st.id = 'nf-tv-css'; st.textContent = TV_CSS; (D.head || D.documentElement).append(st); }
        root = mk(D, 'div'); root.id = 'nf-tv'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Tévé mód'); D.body.append(root);
        goFull();
      } else {
        const w0 = Math.min(720, Math.round(screen.availWidth * 0.36)), h0 = Math.round(w0 * 9 / 16);
        try { if (window.documentPictureInPicture && documentPictureInPicture.requestWindow) win = await documentPictureInPicture.requestWindow({ width: w0, height: h0 }); } catch (e) { win = null; }
        if (!win) win = window.open('', 'nf-pip', `popup=yes,width=${w0},height=${h0},left=${screen.availWidth - w0 - 30},top=${screen.availHeight - h0 - 80}`);
        if (!win) { S.toast('<b>Kép a képben</b><br>A böngésző letiltotta az ablakot. Engedélyezd a felugró ablakokat ennél az oldalnál.'); H.onClose(); return null; }
        D = win.document;
        D.title = 'Kép a képben';
        const st = D.createElement('style'); st.textContent = PIP_CSS; D.head.append(st);
        D.body.replaceChildren(); root = D.body;
      }
      const title0 = document.title;
      const wrap = mk(D, 'div'); wrap.id = 'nfp-wrap';
      // tévé módban a beágyazott lejátszó nem léphet saját teljes képernyőre: a réteg már az, és a keret cseréjekor a böngésző
      // a teljes képernyő egészéből kiléptetne
      const ifr = mk(D, 'iframe'); ifr.allow = tv ? 'autoplay; encrypted-media; picture-in-picture' : 'autoplay; fullscreen; encrypted-media; picture-in-picture'; if (!tv) ifr.setAttribute('allowfullscreen', ''); ifr.referrerPolicy = 'origin';
      const bar = mk(D, 'div'); bar.id = 'nfp-bar';
      const title = mk(D, 'div', 't');
      const nextB = mk(D, 'button', '', ICO.next + '<span>Következő</span>'); nextB.type = 'button';
      const fullB = tv ? mk(D, 'button', '', ICO.full + '<span>Teljes képernyő</span>') : null; if (fullB) { fullB.type = 'button'; fullB.hidden = true; fullB.onclick = goFull; }
      const backB = mk(D, 'button', '', ICO.back + '<span>' + (tv ? 'Kilépés' : 'Vissza a lapra') + '</span>'); backB.type = 'button';
      const msg = mk(D, 'div'); msg.id = 'nfp-msg'; msg.hidden = true;
      bar.append(...[title, nextB, fullB, backB].filter(Boolean)); wrap.append(ifr, msg, bar); root.append(wrap);
      let showT = null; const flash = () => { if (!tv) return; root.classList.add('nf-tv-show'); clearTimeout(showT); showT = setTimeout(() => root.classList.remove('nf-tv-show'), 4000); };
      // a lapon lévő lejátszót megállítjuk, és jelezzük, hogy kép a képben fut
      const mf = S.frame(), host = S.host();
      const mainSrc = mf ? mf.getAttribute('src') : '';
      if (mf && mainSrc) mf.src = 'about:blank';
      let ov = null;
      if (host && !tv) {
        if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
        ov = mk(document, 'div', 'nfm-ov'); const box = mk(document, 'div');
        const bb = mk(document, 'button', 'nfm-b nfm-pri', ICO.back + '<span>Visszahozás</span>'); bb.type = 'button'; bb.onclick = () => close();
        box.append(Object.assign(mk(document, 'h3'), { textContent: 'Kép a képben ablakban megy' }), Object.assign(mk(document, 'p'), { textContent: 'Ezt a lapot nyitva kell hagynod: a következő résznél a kis ablak magától vált.' }), bb);
        ov.append(box); host.append(ov);
      }
      let ctx = ctx0, last = { t: 0, dur: 0 }, PB = null, resumed = true, lastSave = 0, seen = new WeakSet(), closed = false, subs = null, preFor = '';
      const pipSeek = (t, exact) => walkPost(ifr.contentWindow, { nfCmd: 1, cmd: 'seek', t, exact: !!exact });
      const sendSubs = () => walkPost(ifr.contentWindow, subs ? { nfCmd: 1, cmd: 'subs', cues: subs.cues, off: subs.off, label: LANG[subs.sel.lang] || '' } : { nfCmd: 1, cmd: 'subs', cues: null });
      const pipToast = (html, actions) => { /* a kis ablakban nincs hely felugró üzenetnek: csak a fő lapon; tévé módban a rétegbe kerül, különben a teljes képernyő eltakarná */
        S.toast(html, actions); const t = tv && document.getElementById('nf-toast'); if (t && t.parentNode !== root) root.append(t); };
      const save = () => { if (last.dur && last.t > 0) S.save(ctx, last.t, last.dur); };
      async function load(c, startAt) {
        ctx = c; H.setCtx(c); last = { t: 0, dur: 0 }; seen = new WeakSet();
        const label = c.isFilm || !c.s ? c.title : `${c.title} · ${c.s}. évad ${c.e}. rész`;
        title.textContent = label; D.title = label; nextB.hidden = !c.next; msg.hidden = true; flash();
        const saved = S.prog(c.href); const t0 = startAt != null ? startAt : (saved && saved.t > 30 && (!saved.dur || saved.t < saved.dur - 60) ? saved.t : 0);
        resumed = !(t0 > 5); c._t0 = t0;
        const src = srcFor(c, 0); if (!src) { msg.replaceChildren('Ehhez a részhez nem találtam lejátszót.'); msg.hidden = false; return; }
        ifr.src = src + (/videa\.hu|ok\.ru|vkvideo|vk\.com|indavideo/.test(src) && !/[?&]autoplay=/.test(src) ? (src.includes('?') ? '&' : '?') + 'autoplay=1' : '');
        // tévé módban a lap saját ablakában fut: a lejátszó-ügynök nyugtázza a „play” parancsot, így az új rész magától indul
        if (tv) NF.playback.autostart(m => walkPost(ifr.contentWindow, m));
        if (PB) PB.destroy();
        PB = NF.playback.attach({ host: wrap, doc: D, href: c.href, imdbP: c.imdb, s: c.s, e: c.e, title: c.title, next: c.next, nextEp: c.nextEp, isFilm: c.isFilm, seek: pipSeek, flush: save, goNext, toast: pipToast });
        // felirat: a lapon választott (ha ugyanez a rész), vagy a sorozatnál bekapcsolt automatikus
        const cur = H.getSubs();
        subs = cur && c === ctx0 ? cur : null;
        if (!subs) { const sel = (get('nf-subsel', {}) || {})[c.href] || await autoPick(c).catch(() => null);
          if (sel && ctx === c) { try { const cues = parseSrt(await subText(sel)); if (cues.length) subs = { sel, cues, off: sel.off || 0 }; } catch (e) {} } }
        if (ctx === c) sendSubs();
      }
      async function goNext() {
        if (!ctx.next || closed) return;
        save(); msg.replaceChildren('Következő rész betöltése…'); msg.hidden = false;
        let n = null; try { n = await S.resolve(ctx.next); } catch (e) {}
        if (!n) { msg.replaceChildren('Nem sikerült betölteni a következő részt.'); return; }
        load(n, null);
      }
      nextB.onclick = goNext;
      backB.onclick = () => close();
      const onMsg = e => {
        const m = e.data; if (!m || m.nfAgent !== 1 || !inTree(ifr.contentWindow, e.source)) return;
        if (!seen.has(e.source)) { seen.add(e.source); if (subs) setTimeout(sendSubs, 300); }
        if (m.kind === 'noembed' || m.kind === 'gone') {
          msg.replaceChildren(Object.assign(mk(D, 'div'), { textContent: m.kind === 'gone' ? 'Ez a rész nem érhető el (törölték). A lapon megkeresem a másik oldalon.' : 'Ezt a részt a feltöltő csak a videa.hu-n engedi lejátszani.' }));
          const a = mk(D, 'button', '', 'Megnyitás a lapon'); a.type = 'button'; a.onclick = () => close(); msg.append(a);
          if (ctx.next) { const b = mk(D, 'button', '', 'Következő rész'); b.type = 'button'; b.onclick = goNext; msg.append(b); }
          msg.hidden = false; return;
        }
        if (m.kind !== 'pos' || !(m.dur > 60)) return;
        msg.hidden = true;
        last = { t: +m.t || 0, dur: +m.dur || 0 };
        if (!resumed) { resumed = true; pipSeek(ctx._t0); }
        if (PB) PB.onPos(last.t, last.dur, !!m.playing);
        if (preFor !== ctx.href && preWanted(ctx, !!subs, last.t)) { preFor = ctx.href; preloadNext(ctx); }
        if (m.playing && last.t > 0 && Date.now() - lastSave > 4000) { lastSave = Date.now(); save(); }
      };
      win.addEventListener('message', onMsg);
      function close() {
        if (closed) return; closed = true; save();
        if (tv) {
          removeEventListener('message', onMsg); document.removeEventListener('fullscreenchange', onFs); document.removeEventListener('webkitfullscreenchange', onFs); removeEventListener('keydown', onKey, true);
          clearTimeout(showT); ifr.src = 'about:blank'; document.title = title0;
          if (fsEl() === root) { try { (document.exitFullscreen || document.webkitExitFullscreen).call(document); } catch (e) {} }
          root.remove();
        } else { try { win.close(); } catch (e) {} }
        H.onClose();
        if (ov) ov.remove();
        const here = String(location.href).replace(/[?#].*$/, '').replace(/\/+$/, ''), there = String(ctx.href).replace(/[?#].*$/, '').replace(/\/+$/, '');
        if (there && there !== here) { location.href = ctx.href; return; }
        if (mf && mainSrc) { mf.src = srcFor(ctx, 0) || mainSrc; if (last.t > 5) setTimeout(() => S.seekWhenReady(last.t), 0); }
      }
      // tévé mód: Esc (kilépés a teljes képernyőből) bezárja. Ha a böngésző nem engedte a teljes képernyőt, a réteg az ablakot tölti ki,
      // és a sávon a „Teljes képernyő” gombbal lehet újra kérni.
      let wasFull = false;
      function onFs() { const f = fsEl() === root; if (fullB) fullB.hidden = f; if (f) wasFull = true; else if (wasFull && !closed) close(); }
      function onKey(e) { if (e.key === 'Escape' && !fsEl() && !closed) { e.preventDefault(); e.stopPropagation(); close(); } }
      if (tv) {
        document.addEventListener('fullscreenchange', onFs); document.addEventListener('webkitfullscreenchange', onFs); addEventListener('keydown', onKey, true);
        wasFull = fsEl() === root; // ha a teljes képernyő már a figyelő előtt bekapcsolt
        setTimeout(() => { if (!closed && fsEl() !== root && fullB) fullB.hidden = false; }, 1500);
      } else {
        win.addEventListener('pagehide', () => { if (!closed) close(); });
        const iv = setInterval(() => { if (win.closed) { clearInterval(iv); if (!closed) close(); } }, 700);
      }
      // az első rész: az épp nézett pozíciótól
      const startT = S.lastT ? S.lastT() : 0;
      load(ctx0, startT > 5 ? startT : null);
      return { tv: !!tv, close, subs() { subs = H.getSubs(); sendSubs(); } };
    }

    return { controller, Orig, srcFor, parseSrt, walkPost, inTree, gtx };
  })();

  /* ================= Máshol: ami egyik oldalon sincs meg → 111movies, eredeti nyelven =================
     A keresőben: a TMDB (kulccsal) és a magyar Wikipédia / Wikidata (kulcs nélkül is) alapján kikeresi, mire gondolsz
     (magyar cím → eredeti cím, évszám, IMDb / TMDB azonosító). Ami az itteni találatok közt nincs, azt megnézi a másik oldalon;
     ha ott sincs, a 111movies lejátszójával játssza le, ezen a lapon, a #nfx=… cím alatt (felirat, kép a képben, folytatás). */
  const mkFilmCSS = `
.nf-mk-card{display:block;color:#fff!important;text-decoration:none!important;background:#222;border-radius:6px;overflow:hidden}
.nf-track>.nf-mk-card{flex:0 0 clamp(156px,18vw,256px)}
.nf-mk-cth{position:relative;aspect-ratio:16/9;background:#2a2a2a}
.nf-mk-card img{width:100%;height:100%;object-fit:cover;display:block}
.nf-mk-cprog{position:absolute;left:0;bottom:0;height:4px;background:#e50914}
.nf-mk-card span{display:block;padding:9px;font:600 14px/1.35 Inter,system-ui,sans-serif}
.nf-mk-card span small{display:block;margin-top:3px;font:500 12px Inter,system-ui,sans-serif;color:#9a9a9a}
.nf-mk-search{margin:24px 0}.nf-mk-search>a{color:#ddd;text-decoration:underline}
.nf-mk-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;margin-bottom:12px}
`;
  const Mediaklikk = (() => {
    const catalogUrl = 'https://mediaklikk.hu/tema/magyar-film/';
    const pages = new Map();
    function loadPage(n) {
      const hit = pages.get(n);
      if (hit && Date.now() - hit.at < 900000) return hit.result;
      const result = new Promise((resolve, reject) => {
        GM_xmlhttpRequest({ method: 'GET', url: n === 1 ? catalogUrl : catalogUrl + 'page/' + n + '/', anonymous: true, timeout: 8000,
          onerror: reject, ontimeout: reject, onload(r) {
            if (r.status !== 200) { reject(new Error('Médiaklikk')); return; }
            const doc = new DOMParser().parseFromString(r.responseText, 'text/html');
            const items = [];
            for (const a of doc.querySelectorAll('.oneListItem > a[href]')) {
              const url = new URL(a.getAttribute('href'), catalogUrl);
              if (url.origin !== 'https://mediaklikk.hu' || !/^\/(retro|filmek)\/video\//.test(url.pathname)) continue;
              const h = a.querySelector('h4')?.cloneNode(true);
              h?.querySelectorAll('.hms-sr-only').forEach(x => x.remove());
              const title = h?.textContent.trim();
              if (!title) continue;
              const image = a.querySelector('.oneListPic')?.style.backgroundImage.match(/^url\(["']?([^)"']+)/)?.[1];
              items.push({ title, href: url.href.replace(/\/?$/, '/'), retro: url.pathname.startsWith('/retro/'),
                img: image && /^(?:https:)?\/\/cdn\.cms\.mtv\.hu\//i.test(image) ? new URL(image, catalogUrl).href : '' });
            }
            resolve(items);
          } });
      });
      pages.set(n, { at: Date.now(), result });
      result.catch(() => pages.delete(n));
      return result;
    }
    /* ---- lejátszás ezen a lapon, a #nfmk=… címen ----
       A Médiaklikk filmoldala kerül a keretbe (a lejátszó csak mediaklikk.hu-s hivatkozóval indul), és a szkript ott csak a lejátszót hagyja meg.
       Alatta, mint a többi lejátszónál: filmnél a film adatai, sorozatnál az évadválasztó és a részek. A pozíciót a player.mediaklikk.hu-ban
       futó lejátszó-ügynök küldi: ebből lesz a folytatás, a kártyák csíkja és a következő rész ajánlója. */
    const PATH_RE = /^\/[\w-]+\/video\/[\w/-]+\/$/;
    const API = 'https://mediaklikk.hu/wp-content/plugins/hms-tri-widgets/interfaces/vod-recommend.php';
    const gv = (k, d) => (gmGet ? gmGet(k, d) : d), sv = (k, v) => { if (gmSet) gmSet(k, v); };
    const pathOf = href => { try { const u = new URL(href, 'https://mediaklikk.hu/'); return u.hostname === 'mediaklikk.hu' ? u.pathname.replace(/\/?$/, '/') : ''; } catch (e) { return ''; } };
    const hashFor = (path, title) => '#nfmk=' + encodeURIComponent(path) + ':' + encodeURIComponent(title || '');
    const hrefFor = (path, title) => location.origin + '/' + hashFor(path, title);
    const parse = h => { const m = String(h || '').match(/#nfmk=([^:&]+)(?::([^&]*))?/); if (!m) return null;
      try { const path = decodeURIComponent(m[1]); return PATH_RE.test(path) ? { path, title: decodeURIComponent(m[2] || '').slice(0, 200) } : null; } catch (e) { return null; } };
    const progAll = () => gv('nf-mkprog', {}) || {};
    const progOf = path => { const p = progAll()[path]; return p && p.dur ? p : null; };
    const PL_CSS = `
#nf-mk-pl,#nf-mk-pl *{box-sizing:border-box;float:none!important}
#nf-mk-pl{position:fixed;inset:0;z-index:950;overflow:auto;background:#0b0b0b;color:#e5e5e5;font-family:Inter,system-ui,sans-serif;text-align:left;padding:calc(var(--nf-head,68px) + 14px) 0 50px}
html.nf-mk-open,html.nf-mk-open body{overflow:hidden!important}
.nf-mk-in{width:min(1280px,94vw);margin:0 auto}
.nf-mk-box{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:10px;overflow:hidden;box-shadow:0 14px 50px rgba(0,0,0,.7)}
.nf-mk-box iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.nf-mk-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:16px 0 0}
.nf-mk-bar h1{flex:1;min-width:240px;margin:0!important;font:800 clamp(22px,2.4vw,32px)/1.15 Inter,sans-serif!important;color:#fff!important;padding:0!important;background:none!important;border:0!important}
.nf-mk-bar h1 small{display:block;font:500 14px Inter,sans-serif;color:#9a9a9a;margin-top:6px}
.nf-mk-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.nf-mk-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:42px;min-width:42px;padding:0 14px;border-radius:6px;border:0;background:rgba(255,255,255,.12);color:#fff!important;font:700 14px Inter,sans-serif;cursor:pointer;text-decoration:none!important}
.nf-mk-btn:hover{background:rgba(255,255,255,.22)}.nf-mk-btn svg{width:20px;height:20px}.nf-mk-btn.nf-mk-pri{background:#fff;color:#000!important}
.nf-mk-sel{width:auto!important;height:42px;padding:0 10px;border-radius:6px;border:1px solid #3a3a3a;background:#141414;color:#fff;font:600 14px Inter,sans-serif}
.nf-mk-meta{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:12px 0 0;font:600 14px Inter,sans-serif;color:#bcbcbc}
.nf-mk-meta:empty{display:none}
.nf-mk-age{padding:1px 7px;border:1px solid #888;border-radius:3px;font-size:12px;color:#e5e5e5}
.nf-mk-ov{margin:12px 0 0;max-width:900px;font:400 15px/1.6 Inter,sans-serif;color:#cfcfcf}
.nf-mk-ov:empty{display:none}
.nf-mk-eps[hidden]{display:none}
.nf-mk-src{margin-left:auto;font:500 12px Inter,sans-serif;color:#8c8c8c}
.nf-mk-eps h2{display:flex;align-items:center;gap:12px;flex-wrap:wrap;margin:30px 0 12px!important;font:800 20px Inter,sans-serif!important;color:#fff!important;padding:0!important;background:none!important;border:0!important}
.nf-mk-ep{display:grid;grid-template-columns:34px minmax(120px,190px) 1fr;gap:16px;align-items:center;padding:14px 12px;border-top:1px solid #262626;color:#e5e5e5!important;text-decoration:none!important;border-radius:6px}
.nf-mk-ep:hover,.nf-mk-ep:focus-visible{background:#1c1c1c}
.nf-mk-ep.nf-mk-cur{background:#242424}
.nf-mk-ep>b{font:700 22px Inter,sans-serif;color:#9a9a9a;text-align:center}
.nf-mk-ep .nf-mk-th{position:relative;aspect-ratio:16/9;border-radius:4px;overflow:hidden;background:#222}
.nf-mk-ep .nf-mk-th img{width:100%;height:100%;object-fit:cover;display:block}
.nf-mk-ep strong{display:flex;justify-content:space-between;gap:12px;font:700 15px/1.3 Inter,sans-serif;color:#fff}
.nf-mk-ep strong small{flex:none;font:500 13px Inter,sans-serif;color:#9a9a9a}
.nf-mk-ep p{margin:6px 0 0;font:400 13px/1.45 Inter,sans-serif;color:#a8a8a8;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.nf-mk-prog{position:absolute;left:0;bottom:0;height:4px;background:#e50914}
@media (max-width:640px){.nf-mk-ep{grid-template-columns:minmax(100px,140px) 1fr}.nf-mk-ep>b{display:none}}
`;
    const ICO = {
      back: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
      next: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5 4.8v14.4a.8.8 0 0 0 1.2.7L16.5 13a1.2 1.2 0 0 0 0-2L6.2 4.1A.8.8 0 0 0 5 4.8zM18 4h2v16h-2z"/></svg>',
    };
    const gmPage = (method, url, data) => new Promise(resolve => GM_xmlhttpRequest({ method, url, data, anonymous: true, timeout: 10000,
      headers: data ? { 'Content-Type': 'application/json' } : undefined,
      onerror: () => resolve(null), ontimeout: () => resolve(null), onload: r => resolve(r.status === 200 ? r.responseText : null) }));
    // a filmoldal adatai: cím, év, hossz, korhatár, elérhetőség, leírás, kép, a bejegyzés azonosítója (ezzel kérhetők le a részek)
    const infos = new Map();
    function loadInfo(path) {
      if (infos.has(path)) return infos.get(path);
      const pr = gmPage('GET', 'https://mediaklikk.hu' + path).then(txt => {
        if (!txt) return null;
        const doc = new DOMParser().parseFromString(txt, 'text/html'), box = doc.querySelector('.vp-info.program_info');
        if (!box) return null;
        const t = (root, sel) => (root.querySelector(sel)?.textContent || '').replace(/\s+/g, ' ').trim();
        const until = box.querySelector('.available_until');
        const age = +((box.querySelector('.adultContentLimit [class^="acl-"]')?.className || '').match(/acl-(\d+)/) || [])[1] || 0;
        const postId = +(doc.querySelector('.vp-container[data-postid]')?.getAttribute('data-postid') || doc.querySelector('.firstCurrentItem[data-postid]')?.getAttribute('data-postid') || 0);
        return { title: t(box, '.article_title'), year: t(box, '.article_date_metas .year'), length: t(box, '.article_date_metas .length') || t(box, '.article_length'),
          until: until && !/display\s*:\s*none/i.test(until.getAttribute('style') || '') ? t(box, '.available_until') : '', age, lead: t(box, '.article_lead'),
          img: doc.querySelector('meta[property="og:image"]')?.getAttribute('content') || '', postId };
      });
      infos.set(path, pr); pr.then(x => { if (!x) infos.delete(path); });
      return pr;
    }
    // sorozat: a Médiaklikk „További részek” listája (filmnél üres). Az évadot a címből olvassa ki („I. Sorozat”, „2. évad”).
    const ROMAN = { I: 1, II: 2, III: 3, IV: 4, V: 5, VI: 6, VII: 7, VIII: 8, IX: 9, X: 10, XI: 11, XII: 12 };
    const SEASON_RE = /(?:^|[\s,.(–-])([IVX]{1,4}|\d{1,2})\.\s*(?:sorozat|évad|szezon)\b/i;
    const SLASH_RE = /(?:^|\s)([IVX]{1,4}|\d{1,2})\/(\d{1,3})\b/;
    async function loadEpisodes(postId) {
      if (!postId) return [];
      const txt = await gmPage('POST', API, JSON.stringify({ id: postId, type: 'ByEpisode', excluded_ids: [] }));
      let j = null; try { j = JSON.parse(txt || 'null'); } catch (e) {}
      const raw = j && j.Results && j.Results.ByEpisode && j.Results.ByEpisode.Items;
      const list = Array.isArray(raw) ? raw : raw && typeof raw === 'object' ? Object.values(raw) : [];
      const show = (list.find(x => x.ProgramPage && x.ProgramPage.Title) || {}).ProgramPage?.Title || '';
      const eps = list.map(x => {
        const path = pathOf(x.Permalink || ''); if (!PATH_RE.test(path)) return null;
        // évad a címből: „I. Sorozat”, „2. évad”, vagy „II/12.” (évad/rész)
        const full = String(x.Title || '').trim(), sm = full.match(SEASON_RE), sl = full.match(SLASH_RE);
        const season = sm ? (ROMAN[sm[1].toUpperCase()] || +sm[1] || 0) : sl ? (ROMAN[sl[1].toUpperCase()] || +sl[1] || 0) : (Array.isArray(x.Season) ? +x.Season[0] || 0 : +x.Season || 0);
        let name = full;
        const cut = sm || sl, after = cut ? full.slice(cut.index + cut[0].length).replace(/^[\s,.:–-]+/, '').trim() : '';
        if (after) name = after;
        else if (show && name.toLowerCase().startsWith(show.toLowerCase())) name = name.slice(show.length);
        name = name.replace(/^[\s,.:–-]*(?:([IVX]{1,4}|\d{1,2})\.\s*(?:sorozat|évad|szezon)\b|([IVX]{1,4}|\d{1,2})\/\d{1,3}\.?)?[\s,.:–-]*/i, '').trim() || full;
        return { path, full, name, season, slash: !!sl, num: (sl && +sl[2]) || +x.EpisodeNumber || 0, date: String(x.Date || ''), img: x.Image || '', min: x.LengthInMinutes || Math.ceil((+x.Length || 0) / 60) || 0,
          desc: String(x.Description || x.Lead || '').trim() };
      }).filter(Boolean);
      eps.sort((a, b) => (a.season || 99) - (b.season || 99) || a.num - b.num || a.date.localeCompare(b.date));
      // a Médiaklikk sorszáma a sorozaton átfutó (évadonként nem 1-től indul): a rész száma az évadon belüli helye
      const seen = {}; eps.forEach(e => { e.show = show; seen[e.season] = (seen[e.season] || 0) + 1; e.pos = e.slash && e.num ? e.num : seen[e.season]; });
      return eps;
    }

    /* ---- részek azonosítása: Wikipédia (a „… epizódjainak listája” szócikk), TMDB (kulccsal), IMDb-azonosító a Wikidatából ----
       A Médiaklikk sorszáma a sorozaton átfut, és az évadot sem mindig adja meg. A pontos évadot és részszámot a cím alapján keresi ki
       ezekből; az IMDb-azonosítóval működik a felirat-keresés és a bevezető átugrása. Az eredményt egy hétig megjegyzi. */
    const wjson = u => fetch(u, { credentials: 'omit', headers: { accept: 'application/json' } }).then(r => r.ok ? r.json() : null).catch(() => null);
    const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const STOP = new Set(['a', 'az', 'es', 'egy', 'the', 'and', 'of', 'resz', 'epizod']);
    const toks = (s, show) => { const sh = new Set(fold(show).split(' ')); return fold(s).split(' ').filter(w => w && !STOP.has(w) && !sh.has(w) && !/^\d+$/.test(w)); };
    // két cím hasonlósága 0–1: közös szavak (a ragozás miatt a legalább 4 betűs közös eleje is elég)
    const same = (a, b) => a === b || (a.length >= 4 && b.length >= 4 && (a.startsWith(b.slice(0, Math.max(4, b.length - 2))) || b.startsWith(a.slice(0, Math.max(4, a.length - 2)))));
    const sim = (A, B) => { if (!A.length || !B.length) return 0; let n = 0; const used = new Set();
      A.forEach(a => { const i = B.findIndex((b, j) => !used.has(j) && same(a, b)); if (i >= 0) { used.add(i); n++; } }); return n / Math.max(A.length, B.length); };
    const ORD = ['', 'elso', 'masodik', 'harmadik', 'negyedik', 'otodik', 'hatodik', 'hetedik', 'nyolcadik', 'kilencedik', 'tizedik', 'tizenegyedik', 'tizenkettedik'];
    const seasonOfHeading = t => { const f = fold(t); let m = f.match(/(\d{1,2}) (?:evad|szezon|sorozat|resz)\b/) || f.match(/\b(?:evad|season) (\d{1,2})\b/); if (m) return +m[1];
      const w = f.match(/\b([a-z]+) (?:evad|szezon|sorozat)\b/); const i = w ? ORD.indexOf(w[1]) : -1; if (i > 0) return i;
      m = f.match(/\b([ivx]{1,4}) (?:evad|szezon|sorozat)\b/); return m ? ROMAN[m[1].toUpperCase()] || 0 : 0; };
    // a szócikk táblázatai: a szakaszcím adja az évadot, a fejléc a cím és az évadon belüli sorszám oszlopát
    function wikiEpisodes(html) {
      const doc = new DOMParser().parseFromString(html, 'text/html'), out = [];
      let season = 0, secHasEps = false, autoSeason = 0;
      const walk = [...doc.querySelectorAll('h2, h3, table.wikitable')];
      for (const el of walk) {
        if (/^H[23]$/.test(el.tagName)) {
          if (/jegyzet|forr[aá]s|hivatkoz|kapcsol|l[aá]sd m[eé]g|k[uü]ls[oő]/i.test(el.textContent)) { season = -1; continue; }
          if (secHasEps) autoSeason++; secHasEps = false; season = seasonOfHeading(el.textContent); continue;
        }
        if (season < 0) continue;
        const rows = [...el.rows]; if (rows.length < 2) continue;
        const head = [...rows[0].cells].map(c => fold((c.querySelector('abbr') || {}).title || '') + ' ' + fold(c.textContent));
        const ti = (() => { let i = head.findIndex(h => /magyar cim/.test(h)); if (i < 0) i = head.findIndex(h => /\bcim/.test(h) && !/eredeti/.test(h)); if (i < 0) i = head.findIndex(h => /\bcim|title/.test(h)); return i; })();
        if (ti < 0) continue;
        const oi = head.findIndex((h, i) => i !== ti && /eredeti cim|original/.test(h));
        const ei = head.findIndex(h => /evadban|evadbeli|\bev\b|^ ?ev\./.test(h));
        let pos = 0;
        for (const r of rows.slice(1)) {
          const c = [...r.cells]; if (c.length !== rows[0].cells.length || c.some(x => x.tagName === 'TH' && x !== c[0])) continue;
          const title = ((c[ti].querySelector('b') || c[ti]).textContent || '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, ' ').trim(); if (!title) continue;
          pos++;
          const en = ei >= 0 ? parseInt(c[ei].textContent, 10) : NaN;
          out.push({ s: season || autoSeason + 1, e: en > 0 ? en : pos, t: title, o: oi >= 0 ? c[oi].textContent.replace(/\s+/g, ' ').trim() : '' });
        }
        if (pos) secHasEps = true;
      }
      return out;
    }
    async function wikiList(show) {
      const q = `"${show}" epizódjainak listája`;
      const s = await wjson(`https://hu.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&srlimit=6&format=json&origin=*`);
      const hits = ((s && s.query && s.query.search) || []).map(x => x.title), f = fold(show);
      const titles = [...hits.filter(t => /epiz[oó]djainak list[aá]ja/i.test(t) && fold(t).includes(f)), ...hits.filter(t => fold(t).startsWith(f) || fold(t) === 'a ' + f)];
      for (const t of [...new Set(titles)].slice(0, 3)) {
        const r = await wjson(`https://hu.wikipedia.org/w/api.php?action=parse&page=${encodeURIComponent(t)}&prop=text&redirects=1&format=json&formatversion=2&origin=*`);
        const eps = r && r.parse && r.parse.text ? wikiEpisodes(r.parse.text) : [];
        if (eps.length >= 2) return { src: 'Wikipédia', page: r.parse.title, eps };
      }
      return null;
    }
    async function tmdbList(tmdb) {
      if (!tmdb || !Extras.hasKey()) return null;
      const d = await Extras.tmdb(`/tv/${tmdb}?language=hu-HU`).catch(() => null);
      const seasons = ((d && d.seasons) || []).filter(x => x.season_number > 0).slice(0, 15);
      const eps = [];
      for (const se of seasons) {
        const r = await Extras.tmdb(`/tv/${tmdb}/season/${se.season_number}?language=hu-HU`).catch(() => null);
        ((r && r.episodes) || []).forEach(x => { if (x.name) eps.push({ s: se.season_number, e: x.episode_number, t: x.name, o: '' }); });
      }
      return eps.length ? { src: 'TMDB', eps } : null;
    }
    async function showRef(show) {
      const key = fold(show); if (!key) return null;
      const cache = gv('nf-mkref', {}) || {}, hit = cache[key];
      if (hit && Date.now() - hit.at < 7 * 864e5) return hit;
      const cands = await Ext.lookup(show).catch(() => []);
      const it = cands.find(c => c.tv && fold(c.title) === key) || cands.find(c => c.tv && (fold(c.title).includes(key) || fold(c.orig).includes(key))) || null;
      const list = (await wikiList(show).catch(() => null)) || (await tmdbList(it && it.tmdb).catch(() => null));
      const ref = { at: Date.now(), imdb: (it && it.imdb) || '', tmdb: (it && it.tmdb) || 0, src: list ? list.src : '', page: (list && list.page) || '', eps: list ? list.eps.map(x => [x.s, x.e, x.t, x.o]) : [] };
      cache[key] = ref; const ks = Object.keys(cache); if (ks.length > 150) ks.sort((a, b) => cache[a].at - cache[b].at).slice(0, ks.length - 150).forEach(k => delete cache[k]);
      sv('nf-mkref', cache);
      return ref;
    }
    // a Médiaklikk-részek párosítása a referencialistával; az évad a címből (ha van) a döntetlent dönti el
    function applyRef(eps, ref) {
      if (!ref || !ref.eps.length) return 0;
      const R = ref.eps.map(([s, e, t, o]) => ({ s, e, A: toks(t, eps[0].show), B: o ? toks(o, eps[0].show) : [] }));
      const taken = new Set(); let n = 0;
      eps.map(ep => { const T = toks(ep.name, ep.show);
        let best = null, sc = 0;
        R.forEach((r, i) => { const v = Math.max(sim(T, r.A), sim(T, r.B)) + (ep.season && r.s === ep.season ? 0.01 : 0); if (v > sc) { sc = v; best = i; } });
        return { ep, best, sc };
      }).sort((a, b) => b.sc - a.sc).forEach(({ ep, best, sc }) => {
        if (best == null || sc < 0.6 || taken.has(best)) return;
        taken.add(best); ep.season = R[best].s; ep.pos = R[best].e; ep.ref = true; n++;
      });
      return n;
    }

    let started = false;
    async function start() {
      const p = parse(location.hash); if (!p) return;
      if (started) { location.reload(); return; } started = true;
      if (!document.getElementById('nf-mk-css')) { const st = document.createElement('style'); st.id = 'nf-mk-css'; st.textContent = PL_CSS; (document.head || document.documentElement).append(st); }
      const idOf = { imdb: '' };
      const ctxFor = (path, title, ep, next) => ({ href: 'mk:' + path, slug: 'mk:' + (ep && ep.show ? 'show:' + ep.show : path), title: (ep && ep.show) || title || 'Médiaklikk', orig: '',
        s: ep ? ep.season || 1 : 0, e: ep ? ep.pos || 1 : 0, isFilm: !ep, next: next ? hrefFor(next.path, next.full) : '', nextEp: next && next.pos ? { s: next.season || 1, e: next.pos } : null, imdb: idOf.imdb, img: '',
        src: 'https://mediaklikk.hu' + path + '#nf-embed', path });
      let ctx = ctxFor(p.path, p.title, null, null);
      const pl = document.createElement('div'); pl.id = 'nf-mk-pl'; pl.setAttribute('role', 'dialog'); pl.setAttribute('aria-label', p.title || 'Médiaklikk');
      pl.innerHTML = `<div class="nf-mk-in"><div class="nf-mk-box"><iframe allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen></iframe></div>
        <div class="nf-mk-bar"><button type="button" class="nf-mk-btn nf-mk-back" aria-label="Vissza" title="Vissza (Esc)">${ICO.back}</button><h1></h1><span class="nf-mk-tools"></span></div>
        <div class="nf-mk-meta"></div><p class="nf-mk-ov"></p><section class="nf-mk-eps" hidden aria-label="Részek"><h2>Részek</h2><div class="nf-mk-list"></div></section></div>`;
      const ifr = pl.querySelector('iframe'), box = pl.querySelector('.nf-mk-box'), h1 = pl.querySelector('h1'), tools = pl.querySelector('.nf-mk-tools');
      const meta = pl.querySelector('.nf-mk-meta'), ov = pl.querySelector('.nf-mk-ov'), epsSec = pl.querySelector('.nf-mk-eps');
      const head = (title, sub) => { h1.replaceChildren(title); if (sub) { const s = document.createElement('small'); s.textContent = sub; h1.append(s); } };
      head(p.title || 'Médiaklikk', 'Médiaklikk');
      document.title = (p.title || 'Médiaklikk') + ' · Médiaklikk';
      const close = () => { flush(); location.replace(location.pathname + location.search); };
      pl.querySelector('.nf-mk-back').onclick = close;
      addEventListener('keydown', ev => { if (ev.key === 'Escape' && !document.querySelector('.nfm-pop') && !document.fullscreenElement) close(); });
      document.body.append(pl); document.documentElement.classList.add('nf-mk-open');
      ifr.title = p.title || 'Médiaklikk'; ifr.src = ctx.src;

      // pozíció: mentés, folytatás (az első pozíció-üzenetkor odateker), következő rész ajánlója
      let last = { t: 0, dur: 0 }, lastSave = 0, resumed = false, PB = null;
      const saved = progOf(p.path); const t0 = saved && saved.t > 30 && saved.t < saved.dur - 60 ? saved.t : 0;
      const save = (c, t, dur) => { const o = progAll(); o[c.path || p.path] = { t: Math.round(t), dur: Math.round(dur), u: Date.now(), title: c.title, s: c.s, e: c.e };
        const ks = Object.keys(o); if (ks.length > 800) ks.sort((a, b) => o[a].u - o[b].u).slice(0, ks.length - 800).forEach(x => delete o[x]); sv('nf-mkprog', o); };
      const flush = () => { if (last.dur && last.t > 0) save(ctx, last.t, last.dur); };
      addEventListener('pagehide', flush);
      const seek = (t, exact) => Media.walkPost(ifr.contentWindow, { nfCmd: 1, cmd: 'seek', t, exact: !!exact });
      const toast = html => { const old = document.getElementById('nfx-toast'); if (old) old.remove(); const t = document.createElement('div'); t.id = 'nfx-toast';
        t.style.cssText = 'position:fixed;left:50%;bottom:30px;transform:translateX(-50%);z-index:2147483600;max-width:min(560px,calc(100% - 24px));padding:14px 18px;border-radius:8px;background:rgba(24,24,24,.97);color:#e5e5e5;font:400 14px/1.45 Inter,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.6)';
        t.innerHTML = html; document.body.append(t); setTimeout(() => t.remove(), 7000); };
      addEventListener('message', ev => {
        const m = ev.data; if (!m || m.nfAgent !== 1 || !Media.inTree(ifr.contentWindow, ev.source) || m.kind !== 'pos' || !(m.dur > 60)) return;
        last = { t: +m.t || 0, dur: +m.dur || 0 };
        if (!resumed) { resumed = true; if (t0 > 5 && last.t < t0 - 10) { seek(t0, true); toast(`<b>Folytatás</b><br>Onnan, ahol abbahagytad: ${Math.floor(t0 / 60)}:${String(Math.floor(t0 % 60)).padStart(2, '0')}`); } }
        if (PB) PB.onPos(last.t, last.dur, !!m.playing);
        if (m.playing && last.t > 0 && Date.now() - lastSave > 4000) { lastSave = Date.now(); save(ctx, last.t, last.dur); }
      });

      // adatok, és ha sorozat: részek
      const info = await loadInfo(p.path);
      const eps = info ? await loadEpisodes(info.postId) : [];
      // pontos évad / részszám és IMDb-azonosító: Wikipédia, TMDB, Wikidata
      let ref = null;
      if (eps.length) {
        ref = await showRef(eps[0].show || (info && info.title) || p.title).catch(() => null);
        if (applyRef(eps, ref)) {
          eps.forEach(e => { if (!e.ref) e.pos = 0; });
          eps.sort((a, b) => (a.season || 99) - (b.season || 99) || (a.pos || 999) - (b.pos || 999) || a.date.localeCompare(b.date));
        }
        idOf.imdb = (ref && ref.imdb) || '';
      } else if (info && info.title) {
        const c = await Ext.lookup(info.title).catch(() => []);
        const f = c.find(x => !x.tv && fold(x.title) === fold(info.title) && (!info.year || !x.year || Math.abs(+x.year - +info.year) <= 1));
        idOf.imdb = (f && f.imdb) || '';
      }
      const idx = eps.findIndex(e => e.path === p.path);
      const ep = idx >= 0 ? eps[idx] : null, next = idx >= 0 ? eps[idx + 1] || null : null;
      ctx = ctxFor(p.path, (info && info.title) || p.title, ep, next);
      if (ep) {
        head(ep.show || ep.full, [[ep.season ? `${ep.season}. évad` : '', ep.pos ? `${ep.pos}. rész` : ''].filter(Boolean).join(' '), ep.name].filter(Boolean).join(' · '));
        document.title = `${ep.show || ep.full} · ${ep.name} · Médiaklikk`;
      } else if (info && info.title) { head(info.title, 'Médiaklikk'); document.title = info.title + ' · Médiaklikk'; }
      if (info) {
        [info.year, info.length].filter(Boolean).forEach(t => { const s = document.createElement('span'); s.textContent = t; meta.append(s); });
        if (info.age) { const s = document.createElement('span'); s.className = 'nf-mk-age'; s.textContent = info.age + '+'; meta.append(s); }
        if (info.until) { const s = document.createElement('span'); s.textContent = info.until; meta.append(s); }
        ov.textContent = info.lead;
        pl.setAttribute('aria-label', ep ? `${ep.show} · ${ep.name}` : info.title);
      }
      if (eps.length > 1 || (eps.length && !ep)) {
        const list = epsSec.querySelector('.nf-mk-list'), seasons = [...new Set(eps.map(e => e.season))];
        const paint = s => {
          list.replaceChildren(...eps.filter(e => seasons.length < 2 || e.season === s).map((e, i) => {
            const a = document.createElement('a'); a.className = 'nf-mk-ep' + (e.path === p.path ? ' nf-mk-cur' : ''); a.href = hrefFor(e.path, e.full);
            if (e.path === p.path) a.setAttribute('aria-current', 'true');
            const n = document.createElement('b'); n.textContent = e.pos || '–';
            const th = document.createElement('div'); th.className = 'nf-mk-th';
            if (e.img) { const im = document.createElement('img'); im.src = e.img; im.alt = ''; im.loading = 'lazy'; th.append(im); }
            const pr = progOf(e.path); if (pr) { const bar = document.createElement('i'); bar.className = 'nf-mk-prog'; bar.style.width = Math.min(100, Math.round(pr.t / pr.dur * 100)) + '%'; th.append(bar); }
            const tx = document.createElement('div'), st = document.createElement('strong'), sm = document.createElement('small'), d = document.createElement('p');
            st.append(e.name); sm.textContent = e.min ? e.min + ' perc' : ''; st.append(sm); d.textContent = e.desc; tx.append(st, d);
            a.append(n, th, tx); a.onclick = () => flush();
            return a;
          }));
        };
        if (seasons.length > 1) {
          const sel = document.createElement('select'); sel.className = 'nf-mk-sel'; sel.setAttribute('aria-label', 'Évad');
          seasons.forEach(s => sel.append(new Option(s ? `${s}. évad` : 'Egyéb részek', s, false, s === (ep ? ep.season : seasons[0]))));
          sel.onchange = () => paint(+sel.value); epsSec.querySelector('h2').append(sel);
        }
        if (ref && ref.src && eps.some(e => e.ref)) { const sm = document.createElement('small'); sm.className = 'nf-mk-src'; sm.textContent = 'Évad és részszám: ' + ref.src + (ref.page ? ' (' + ref.page + ')' : ''); epsSec.querySelector('h2').append(sm); }
        paint(ep ? ep.season : seasons[0]); epsSec.hidden = false;
      }
      if (next) { const nb = document.createElement('a'); nb.className = 'nf-mk-btn nf-mk-pri'; nb.href = ctx.next; nb.innerHTML = ICO.next + '<span>Következő rész</span>'; nb.onclick = () => flush(); tools.append(nb); }
      PB = Playback.attach({ host: box, imdbP: ctx.imdb, s: ctx.s, e: ctx.e, title: ctx.title, next: ctx.next, nextEp: ctx.nextEp, isFilm: ctx.isFilm, href: ctx.href, seek, flush, toast });
      // felirat, kép a képben – ugyanaz a vezérlő, mint a többi lejátszónál
      Media.controller({ ctx, noOrig: true, frame: () => ifr, host: () => box,
        resolve: async url => { const q = parse(url); if (!q) return null; const e = eps.find(x => x.path === q.path); const i = e ? eps.indexOf(e) : -1;
          return ctxFor(q.path, q.title, e || null, i >= 0 ? eps[i + 1] || null : null); },
        save, prog: h => progOf(String(h).replace(/^mk:/, '')), seek, toast,
        btn: (icon, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'nf-mk-btn'; b.title = label + (label === 'Kép a képben' ? ' (I)' : ''); b.setAttribute('aria-label', label); b.innerHTML = icon; b.onclick = fn; return b; },
        mount: list => tools.append(...list) });
    }
    if (parse(location.hash)) { const go = () => start(); if (document.body) go(); else document.addEventListener('DOMContentLoaded', go, { once: true }); }
    addEventListener('hashchange', () => { if (parse(location.hash)) start(); else if (started) location.reload(); });
    const play = item => { location.href = hrefFor(pathOf(item.href), item.title); };

    function card(item) {
      const a = document.createElement('a'); a.className = 'nf-mk-card'; a.href = item.href;
      a.setAttribute('aria-label', item.title + ' – lejátszás');
      a.addEventListener('click', ev => {
        if (ev.button !== 0 || ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.altKey) return;
        ev.preventDefault(); ev.stopPropagation(); play(item);
      });
      const th = document.createElement('div'); th.className = 'nf-mk-cth';
      if (item.img) { const img = document.createElement('img'); img.src = item.img; img.alt = ''; img.loading = 'lazy'; th.append(img); }
      const pr = progOf(pathOf(item.href));
      if (pr) { const bar = document.createElement('i'); bar.className = 'nf-mk-cprog'; bar.style.width = Math.min(100, Math.round(pr.t / pr.dur * 100)) + '%'; th.append(bar); }
      const title = document.createElement('span'); title.textContent = item.title;
      if (item.sub) { const sm = document.createElement('small'); sm.textContent = item.sub; title.append(sm); }
      a.append(th, title);
      return a;
    }
    function homeRow(row) {
      const sec = row({ title: 'Retró magyar filmek a Médiaklikken', more: catalogUrl, items: [], render: card });
      const io = new IntersectionObserver(async entries => {
        if (!entries.some(e => e.isIntersecting)) return;
        io.disconnect();
        const films = await loadPage(1).catch(() => []);
        const retro = films.filter(f => f.retro);
        if (retro.length) sec.fill(retro); else sec.remove();
      }, { rootMargin: '500px' });
      io.observe(sec);
      return sec;
    }
    /* ---- keresés: a teljes Médiaklikk (videók és műsorok). A sorozat részei műsoronként egy kártyát adnak, ami a legfrissebb részt nyitja meg
       (a lejátszónézetben ott a részlista). Amit itt talál, azt a „Máshol” rész már nem ajánlja a 111movies-on. */
    const SEARCH = 'https://mediaklikk.hu/wp-content/plugins/hms-mediaklikk/interfaces/get_results.php';
    const strip = h => { const d = document.createElement('div'); d.innerHTML = String(h || ''); return d.textContent.replace(/\s+/g, ' ').trim(); };
    const searchMem = new Map();
    function mkSearch(q) {
      const k = fold(q); if (searchMem.has(k)) return searchMem.get(k);
      const today = new Date().toISOString().slice(0, 10);
      const ask = (type, size) => new Promise(resolve => GM_xmlhttpRequest({ method: 'POST', url: SEARCH, anonymous: true, timeout: 10000,
        headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8', 'X-Requested-With': 'XMLHttpRequest' },
        data: new URLSearchParams({ action: 'search', s_type: type, keyword: q, fromDate: '2013-01-01', toDate: today, pageSize: String(size), getAudioPrograms: 'false' }).toString(),
        onerror: () => resolve([]), ontimeout: () => resolve([]),
        onload: r => { let j = null; try { j = JSON.parse(r.responseText); } catch (e) {} resolve((j && j[0] && j[0].data && j[0].data.items) || []); } }));
      const pr = Promise.all([ask('video', 40), ask('musor', 10)]).then(([vids, shows]) => {
        const showT = new Map(shows.map(h => [+h.source.ID, { title: strip(h.source.post_title), img: h.source.featured_image_url_medium || '' }]));
        const groups = new Map(), films = [];
        vids.forEach(h => {
          const src = h.source || {}, path = pathOf(String(src.URL || src.permalink || '').replace(/^\/\//, 'https://'));
          if (!PATH_RE.test(path)) return;
          const img = String(src.featured_image_url_medium || src.featured_image_url_large || '').replace(/^http:\/\//, 'https://').replace(/^\/\//, 'https://');
          const it = { title: strip(src.post_title), href: 'https://mediaklikk.hu' + path, img: /^https:\/\/cdn\.cms\.mtv\.hu\//i.test(img) ? img : '' };
          const map = ((src.meta || {})['reverse-show-map'] || [])[0], sid = +((String(map && map.value || '').match(/"ShowId";i:(\d+)/) || [])[1] || 0);
          if (sid && (showT.has(sid) || vids.filter(x => String(((x.source.meta || {})['reverse-show-map'] || [{}])[0].value || '').includes(`"ShowId";i:${sid};`)).length > 1)) {
            if (!groups.has(sid)) groups.set(sid, []); groups.get(sid).push(it);
          } else films.push(it);
        });
        // műsorazonosító nélküli részek: a cím eleje dönt („X I. Sorozat …”, vagy egy már ismert sorozatnévvel kezdődik)
        const SER = /^(.+?)[\s,.:–-]*(?:(?:[IVX]{1,4}|\d{1,2})\.\s*(?:sorozat|évad)\b|(?:[IVX]{1,4}|\d{1,2})\/\d{1,3}\b|\d{1,3}\.\s*(?:rész|epizód)\b)/i;
        const list = [...groups].map(([sid, eps]) => { const sh = showT.get(sid);
          return { title: (sh && sh.title) || ((eps[0].title.match(SER) || [])[1] || eps[0].title).trim(), eps, img: sh && sh.img }; });
        const rest = [];
        films.forEach(f => {
          const ft = fold(f.title), hit = list.find(x => ft.startsWith(fold(x.title) + ' '));
          if (hit) { hit.eps.push(f); return; }
          const m = f.title.match(SER); if (!m) { rest.push(f); return; }
          const key = fold(m[1]), g = list.find(x => fold(x.title) === key);
          if (g) g.eps.push(f); else list.push({ title: m[1].trim(), eps: [f], img: '' });
        });
        const series = list.map(x => ({ title: x.title, href: x.eps[0].href, img: x.eps[0].img || x.img || '', sub: `Sorozat · ${x.eps.length}${vids.length >= 40 ? '+' : ''} rész`, series: true }));
        return { series, films: rest };
      });
      searchMem.set(k, pr); pr.then(r => { if (!r.series.length && !r.films.length) setTimeout(() => searchMem.delete(k), 60000); });
      return pr;
    }
    // a „Máshol” résznek: a Médiaklikken megtalált címek (sorozatnév vagy filmcím), egyszerűsített alakban
    const titles = q => mkSearch(q).then(r => new Set([...r.series, ...r.films].map(x => fold(x.title)).filter(Boolean))).catch(() => new Set());
    function search(q, onFound) {
      const sec = document.createElement('section'); sec.className = 'nf-mk-search'; sec.hidden = true;
      if (fold(q).replace(/ /g, '').length < 3) return sec;
      setTimeout(async () => {
        if (!sec.isConnected) return;
        const r = await mkSearch(q).catch(() => ({ series: [], films: [] }));
        if (!sec.isConnected) return;
        const grid = document.createElement('div'); grid.className = 'nf-mk-grid';
        [...r.series, ...r.films].slice(0, 24).forEach(it => grid.append(card(it)));
        const link = document.createElement('a'); link.href = 'https://mediaklikk.hu/talalati-lista/?search_mk=' + encodeURIComponent(q); link.target = '_blank'; link.rel = 'noopener';
        link.textContent = 'Keresés a Médiaklikk oldalán';
        if (grid.childElementCount) { const h = document.createElement('h3'); h.textContent = 'A Médiaklikken'; sec.append(h, grid); if (onFound) onFound(grid.childElementCount); }
        sec.append(link); sec.hidden = false;
      }, 450);
      return sec;
    }
    return { homeRow, search, titles, wikiList };
  })();

  /* ================= ok.ru: felhasználói feltöltések (régi magyar filmek) =================
     Az ok.ru nyilvános videókeresője (JSON, süti nélkül). Csak a teljes hosszú, beágyazható (saját feltöltésű) videók számítanak. */
  const Okru = (() => {
    const API = 'https://ok.ru/web-api/v2/video/fetchSearchResult';
    const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const MIN = 40 * 60; // ennél rövidebb videó nem film
    const MEM = new Map();
    function search(q) {
      const k = fold(q); if (!k) return Promise.resolve([]);
      if (MEM.has(k)) return MEM.get(k);
      const pr = new Promise(res => {
        if (typeof GM_xmlhttpRequest !== 'function') return res([]);
        GM_xmlhttpRequest({ method: 'POST', url: API, anonymous: true, timeout: 12000, headers: { 'Content-Type': 'application/json', accept: 'application/json' },
          data: JSON.stringify({ id: 1, parameters: { searchQuery: q, currentStateId: 'video', durationType: 'ANY', hd: false } }),
          onerror: () => res([]), ontimeout: () => res([]),
          onload(r) {
            let j = null; try { j = JSON.parse(r.responseText); } catch (e) {}
            const list = (j && j.success && j.result && j.result.videos && j.result.videos.list) || [];
            res(list.map(v => v && v.movie).filter(m => m && /^\d+$/.test(String(m.id)) && !m.blocked && m.provider === 'UploadedODKL').map(m => {
              const v = { id: String(m.id), raw: String(m.title || '').trim(), dur: Math.round((+m.duration || 0) / 1000), views: +m.totalViews || 0,
                img: (m.thumbnail && (m.thumbnail.big || m.thumbnail.small)) || '' };
              return Object.assign(v, parseTitle(v.raw));
            }));
          } });
      });
      MEM.set(k, pr); pr.then(l => { if (!l.length) MEM.delete(k); });
      return pr;
    }
    // „Meseautó (Gaál Béla,1934)_HD_WEB” → { name: 'Meseautó', year: 1934, title: 'Meseautó (Gaál Béla,1934)' }
    function parseTitle(raw) {
      const title = raw.replace(/\.(mkv|mp4|avi)\.?$/i, '').replace(/_+/g, ' ').replace(/\([^)]*\d\s*fps[^)]*\)/gi, '').replace(/[\s,–-]*\bteljes\s+film\b/gi, '')
        .replace(/\(\s*(?:\d{3,4}p|full\s*hd|hd|web(?:-?dl)?)\s*\)/gi, '').replace(/\b(?:full\s*hd|hd|\d{3,4}p|web(?:-?dl)?|dvdrip|tvrip)\b/gi, '')
        .replace(/\s{2,}/g, ' ').replace(/[\s\-–_.,(]+$/, '').replace(/[\s\-–]+teljes$/i, '').trim();
      const ym = title.match(/(?:^|[^\d])(19[0-9]{2}|20[0-2][0-9])(?!\d)/);
      let name = ym ? title.slice(0, ym.index + ym[0].indexOf(ym[1])) : title;
      name = name.replace(/\s*\([^)]*$/, '').replace(/[\s\-–_.,:(]+$/, '').trim() || title;
      return { title, name, year: ym ? +ym[1] : 0 };
    }
    const JUNK = /\b(elozetes|trailer|reszlet|reszletek|jelenet|interju|werbung)\b/;
    const isFilm = v => v.dur >= MIN && !/[Ѐ-ӿ]/.test(v.raw) && !JUNK.test(fold(v.raw));
    // egy ismert film ({title, orig, year}) feltöltései, a legjobb elöl
    async function matches(f) {
      const names = [f.title, f.orig].filter(Boolean).map(fold).filter((n, i, a) => n && a.indexOf(n) === i);
      if (!names.length) return [];
      const fy = +f.year || 0, out = new Map();
      for (const q of [f.title, f.orig].filter((t, i, a) => t && a.findIndex(x => fold(x) === fold(t)) === i)) {
        for (const v of await search(q)) {
          if (out.has(v.id) || !isFilm(v)) continue;
          const nm = fold(v.name), all = fold(v.title);
          const exact = names.includes(nm), loose = names.some(n => all === n || all.startsWith(n + ' '));
          if (!exact && !loose) continue;
          if (fy && v.year && Math.abs(v.year - fy) > 1) continue; // pl. a 2000-es Meseautó nem az 1934-es
          if (!exact && fy && !v.year) continue;
          const score = (fy && v.year ? 4 : 0) + (exact ? 2 : 0) + Math.log10(v.views + 1) * 0.4 - (/szinezett|colorized/.test(all) ? 1.5 : 0);
          out.set(v.id, { ...v, score });
        }
        if (out.size) break;
      }
      return [...out.values()].sort((a, b) => b.score - a.score);
    }
    const MEMF = new Map();
    const find = f => { const k = fold(f.title) + '|' + fold(f.orig) + '|' + (f.year || ''); if (!MEMF.has(k)) MEMF.set(k, matches(f).then(l => l[0] || null).catch(() => null)); return MEMF.get(k); };
    // szabad keresés (cím vagy szereplő): filmhosszú találatok, egy film több feltöltéséből a legnézettebb
    async function films(q) {
      const words = fold(q).split(' ').filter(w => w.length > 1);
      if (!words.length) return [];
      const groups = new Map();
      for (const v of await search(q)) {
        if (!isFilm(v)) continue;
        const all = ' ' + fold(v.raw) + ' ';
        if (!words.every(w => all.includes(' ' + w) )) continue;
        const k = fold(v.name) + '|' + (v.year || '');
        const g = groups.get(k); if (!g || v.views > g.views) groups.set(k, v);
      }
      return [...groups.values()];
    }
    const fmtDur = s => { const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60); return h ? `${h} ó ${m} p` : `${m} p`; };
    return { search, matches, find, films, fmtDur, embed: id => `https://ok.ru/videoembed/${id}?autoplay=1` };
  })();

  const Ext = (() => {
    const get = (k, d) => (gmGet ? gmGet(k, d) : d), set = (k, v) => { if (gmSet) gmSet(k, v); };
    const nrm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const OTHER = SITE === 'filmi' ? 'JobbMintATv' : 'filmi.hu';
    const FILM_Q = new Set(['Q11424', 'Q506240', 'Q202866', 'Q24862', 'Q229390', 'Q93204', 'Q20650540', 'Q645928']);
    const TV_Q = new Set(['Q5398426', 'Q1259759', 'Q581714', 'Q117467246', 'Q15416', 'Q21191270', 'Q63952888', 'Q526877', 'Q7725310']);

    /* ---- keresés: TMDB ---- */
    async function viaTmdb(q) {
      if (!Extras.hasKey()) return [];
      const r = await Extras.tmdb('/search/multi?language=hu-HU&include_adult=false&query=' + encodeURIComponent(q)).catch(() => null);
      return ((r && r.results) || []).filter(x => (x.media_type === 'movie' || x.media_type === 'tv') && ((x.vote_count || 0) > 2 || (x.popularity || 0) > 3)).slice(0, 12).map(x => ({
        tv: x.media_type === 'tv', tmdb: x.id, imdb: '', title: x.title || x.name || '', orig: x.original_title || x.original_name || '',
        year: ((x.release_date || x.first_air_date || '').slice(0, 4)) || '', img: x.poster_path ? 'https://image.tmdb.org/t/p/w342' + x.poster_path : '',
        overview: x.overview || '', pop: x.popularity || 0, lang: x.original_language || '' }));
    }
    /* ---- keresés: magyar Wikipédia → Wikidata (magyar cím, eredeti cím, IMDb, TMDB) ---- */
    const wjson = u => fetch(u, { credentials: 'omit', headers: { accept: 'application/json' } }).then(r => r.ok ? r.json() : null).catch(() => null);
    async function viaWiki(q) {
      const s = await wjson(`https://hu.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=8&prop=pageprops|pageimages&ppprop=wikibase_item&piprop=thumbnail&pithumbsize=342&format=json&origin=*`);
      const pages = Object.values((s && s.query && s.query.pages) || {}).sort((a, b) => (a.index || 0) - (b.index || 0)).filter(p => p.pageprops && p.pageprops.wikibase_item);
      if (!pages.length) return [];
      const ids = pages.map(p => p.pageprops.wikibase_item);
      const w = await wjson(`https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids.join('|')}&props=claims|labels&languages=hu|en&format=json&origin=*`);
      const ents = (w && w.entities) || {};
      const out = [];
      pages.forEach(p => {
        const e = ents[p.pageprops.wikibase_item]; if (!e || !e.claims) return;
        const val = pid => ((e.claims[pid] || [])[0] || {}).mainsnak; const v = pid => { const m = val(pid); return m && m.datavalue ? m.datavalue.value : null; };
        const kinds = (e.claims.P31 || []).map(c => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value.id).filter(Boolean);
        const tv = kinds.some(k => TV_Q.has(k)), film = kinds.some(k => FILM_Q.has(k));
        const imdb = v('P345'); if (!tv && !film && !(typeof imdb === 'string' && /^tt\d+$/.test(imdb))) return;
        const date = (v('P577') || v('P580') || {}).time || '';
        const ot = v('P1476');
        const langs = (e.claims.P364 || []).map(c => c.mainsnak && c.mainsnak.datavalue && c.mainsnak.datavalue.value.id).filter(Boolean);
        out.push({ lang: langs.includes('Q9067') ? 'hu' : langs.length ? 'x' : '', tv: tv && !film, tmdb: +(tv ? v('P4983') : v('P4947')) || +(v('P4947') || v('P4983')) || 0, imdb: typeof imdb === 'string' ? imdb : '',
          title: (e.labels.hu && e.labels.hu.value) || p.title.replace(/\s*\((film|televíziós sorozat|sorozat|[^)]*film)\)\s*$/i, ''),
          orig: (ot && ot.text) || (e.labels.en && e.labels.en.value) || '', year: (date.match(/\d{4}/) || [''])[0], img: (p.thumbnail && p.thumbnail.source) || '', overview: '', pop: 0, wiki: 1 });
      });
      return out;
    }
    // a kettő összefésülve: azonos TMDB-/IMDb-azonosító vagy azonos (eredeti) cím + évszám egy tétel
    const MEM = new Map();
    function lookup(q) {
      const k = nrm(q); if (MEM.has(k)) return MEM.get(k);
      const pr = Promise.all([viaTmdb(q), viaWiki(q).catch(() => [])]).then(([a, b]) => {
        const out = a.slice();
        b.forEach(w => {
          const m = out.find(x => (w.tmdb && x.tmdb === w.tmdb && x.tv === w.tv) || (w.imdb && x.imdb === w.imdb));
          if (m) { if (!m.lang && w.lang) m.lang = w.lang; if (!m.imdb && w.imdb) m.imdb = w.imdb; if (!m.tmdb && w.tmdb) m.tmdb = w.tmdb; if (!m.img && w.img) m.img = w.img; if (/[áéíóöőúüű]/i.test(w.title) && !/[áéíóöőúüű]/i.test(m.title)) m.title = w.title; }
          else out.push(w);
        });
        return out.filter(x => x.title && (x.imdb || x.tmdb));
      });
      MEM.set(k, pr); return pr;
    }
    const keyOf = it => it.imdb || (it.tmdb ? (it.tv ? 'tv' : 'movie') + it.tmdb : it.okOnly || it.ok ? 'ok' + (it.okOnly || it.ok) : '');
    const idFor = it => it.imdb || (it.tmdb ? String(it.tmdb) : '');
    // ok: az ok.ru-feltöltés azonosítója (filmnél a forrás); azonosító nélküli ok.ru-videó: #nfx=ok:<id>
    const hrefFor = (it, s, e, ok) => !idFor(it) && it.ok ? `${location.origin}/#nfx=ok:${it.ok}`
      : `${location.origin}/#nfx=${it.tv ? 'tv' : 'movie'}:${encodeURIComponent(idFor(it))}${it.tv ? `:${s || 1}:${e || 1}` : ''}${!it.tv && ok ? '&ok=' + ok : ''}`;
    // a megnyitott címek adatai (a #nfx=… címhez): cím, eredeti cím, kép, TMDB-azonosító
    const remember = it => { const o = get('nf-ext', {}) || {}; o[keyOf(it)] = { tv: it.tv, tmdb: it.tmdb || 0, imdb: it.imdb || '', title: it.title, orig: it.orig || '', year: it.year || '', img: it.img || '', overview: it.overview || '', lang: it.lang || '',
        ok: it.ok || '', okv: it.okv || null, u: Date.now() };
      const ks = Object.keys(o); if (ks.length > 300) ks.sort((a, b) => o[a].u - o[b].u).slice(0, ks.length - 300).forEach(x => delete o[x]); set('nf-ext', o); };

    /* ---- keresőblokk ---- */
    const CSS = `
.nfx-sec,.nfx-sec *{box-sizing:border-box;float:none!important}
.nfx-sec{margin:34px 0 10px;text-align:left}
.nfx-h{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;font:800 19px Inter,sans-serif!important;color:#fff!important;margin:0 0 6px!important;padding:0!important;background:none!important;border:0!important}
.nfx-h small{font:500 13px Inter;color:#9a9a9a}
.nfx-sub{font:500 13px Inter;color:#8c8c8c;margin:0 0 14px}
.nfx-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:22px 10px}
.nfx-c{display:block;color:#e5e5e5!important;text-decoration:none!important;border-radius:6px;transition:transform .2s}
.nfx-c:hover,.nfx-c:focus-visible{transform:scale(1.04)}
.nfx-p{position:relative;aspect-ratio:2/3;border-radius:6px;overflow:hidden;background:linear-gradient(145deg,#2c2c2c,#181818);display:flex;align-items:center;justify-content:center;font:800 15px/1.3 Inter;color:#888;text-align:center;padding:10px}
.nfx-p img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.nfx-b{position:absolute;left:6px;top:6px;z-index:2;padding:3px 7px;border-radius:3px;font:800 10px Inter;letter-spacing:.04em;text-transform:uppercase;color:#fff;background:#e50914}
.nfx-b.nfx-o{background:#2b6de5}.nfx-b.nfx-k{background:#ee8208}
.nfx-d{position:absolute;right:6px;bottom:6px;z-index:2;padding:2px 6px;border-radius:3px;font:700 11px Inter;color:#fff;background:rgba(0,0,0,.75)}
.nfx-wide .nfx-grid{grid-template-columns:repeat(auto-fill,minmax(230px,1fr))}.nfx-wide .nfx-p{aspect-ratio:16/9}
.nfx-okrow{margin:22px 0 0}.nfx-okrow .nfx-h{font-size:16px!important}
.nfx-t{font:700 13px/1.3 Inter;color:#fff;margin:8px 0 2px}
.nfx-m{font:500 12px/1.35 Inter;color:#9a9a9a}
@media (max-width:640px){.nfx-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px 6px}}
`;
    let cssDone = false;
    const css = () => { if (cssDone) return; cssDone = true; const st = document.createElement('style'); st.textContent = CSS + PLAYER_CSS; (document.head || document.documentElement).append(st); };
    const okWorthy = c => !c.tv && (c.lang === 'hu' || (!c.lang && +c.year && +c.year < 1960));
    const okKey = v => nrm(v.name) + '|' + (v.year || '');
    // ugyanaz a film ne legyen a „Máshol” és az „Az ok.ru-n” sávban is: a Máshol-beli marad
    const dedupe = () => { const shown = new Set([...document.querySelectorAll('.nfx-sec:not(.nfx-wide) .nfx-c[data-ok]')].map(a => a.dataset.ok));
      document.querySelectorAll('.nfx-wide').forEach(sec => { sec.querySelectorAll('.nfx-c[data-ok]').forEach(a => { if (shown.has(a.dataset.ok)) a.remove(); });
        if (!sec.querySelector('.nfx-c')) sec.hidden = true; }); };
    const okMeta = v => [v.year || '', v.dur ? Okru.fmtDur(v.dur) : ''].filter(Boolean).join(' · ');
    // ismert film (TMDB / Wikidata) az ok.ru-feltöltéssel
    function filmCard(c, okm, sub) {
      css();
      const a = document.createElement('a'); a.className = 'nfx-c'; a.href = hrefFor(c, 1, 1, okm.id); a.dataset.ok = okKey(okm);
      const meta = [c.orig && nrm(c.orig) !== nrm(c.title) ? c.orig : '', c.year, sub || ''].filter(Boolean).join(' · ');
      a.innerHTML = `<div class="nfx-p">${esc(c.title)}<span class="nfx-b nfx-k">ok.ru</span></div><div class="nfx-t">${esc(c.title)}</div><div class="nfx-m">${esc(meta)}</div>`;
      const img = c.img || okm.img; if (img) { const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = img; im.onerror = () => im.remove(); a.firstChild.prepend(im); }
      a.setAttribute('aria-label', `${c.title}${meta ? ', ' + meta : ''}, ok.ru`);
      a.addEventListener('click', ev => { if (ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); open({ ...c, ok: okm.id }, 1, 1, okm.id); });
      return a;
    }
    // azonosító nélküli ok.ru-videó (szabad keresés)
    function okCard(v) {
      const it = { tv: false, tmdb: 0, imdb: '', ok: v.id, okv: { id: v.id, name: v.name, title: v.title, raw: v.raw, year: v.year, dur: v.dur, img: v.img },
        title: v.name || v.title, orig: '', year: v.year ? String(v.year) : '', img: v.img, overview: '' };
      const a = document.createElement('a'); a.className = 'nfx-c'; a.href = hrefFor(it); a.dataset.ok = okKey(v);
      a.innerHTML = `<div class="nfx-p"><span class="nfx-b nfx-k">ok.ru</span>${v.dur ? `<span class="nfx-d">${esc(Okru.fmtDur(v.dur))}</span>` : ''}</div><div class="nfx-t">${esc(v.title)}</div><div class="nfx-m">${esc(okMeta(v))}</div>`;
      if (v.img) { const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = v.img; im.onerror = () => im.remove(); a.firstChild.prepend(im); }
      a.setAttribute('aria-label', `${v.title}, ${okMeta(v)}, ok.ru`);
      a.addEventListener('click', ev => { if (ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); open(it); });
      return a;
    }
    // „Az ok.ru-n”: szabad keresés a feltöltések címében (filmcím vagy szereplő: a feltöltők gyakran a szereplőket is beírják)
    function okBlock(q, onFound) {
      css();
      const sec = document.createElement('section'); sec.className = 'nfx-sec nfx-wide'; sec.hidden = true; sec.setAttribute('aria-label', 'Az ok.ru-n');
      if (nrm(q).replace(/ /g, '').length < 3) return sec;
      setTimeout(async () => {
        if (!sec.isConnected) return;
        const list = await Okru.films(q).catch(() => []);
        if (!sec.isConnected || !list.length) return;
        const grid = document.createElement('div'); grid.className = 'nfx-grid';
        list.slice(0, 18).forEach(v => grid.append(okCard(v)));
        sec.innerHTML = `<h3 class="nfx-h">Az ok.ru-n<small>filmhosszú feltöltések</small></h3>
          <p class="nfx-sub">Felhasználók feltöltései – főleg régi magyar filmek. A kép, a hang és a nyelv változó lehet.</p>`;
        sec.append(grid); sec.hidden = false; dedupe(); if (!sec.hidden && onFound) onFound(list.length);
      }, 600);
      return sec;
    }
    // egy személy (TMDB) itt nem elérhető magyar filmjei az ok.ru-n · works: [{tmdb, title, orig, year, img, role}] · active(): még kell-e
    function okRow(works, active) {
      css();
      const wrap = document.createElement('div'); wrap.className = 'nfx-okrow'; wrap.hidden = true;
      wrap.innerHTML = '<h4 class="nfx-h">Az ok.ru-n<small>felhasználói feltöltések</small></h4>';
      const grid = document.createElement('div'); grid.className = 'nfx-grid'; wrap.append(grid);
      let i = 0;
      const worker = async () => { while (i < works.length && active()) {
        const idx = i, w = works[i++]; const m = await Okru.find(w).catch(() => null); if (!m || !active()) continue;
        const c = { tv: false, tmdb: w.tmdb || 0, imdb: '', title: w.title, orig: w.orig || '', year: w.year ? String(w.year) : '', img: w.img || '', overview: '', lang: w.lang || '' };
        const card = filmCard(c, m, w.role || ''); card.dataset.i = idx;
        grid.insertBefore(card, [...grid.children].find(x => +x.dataset.i > idx) || null); wrap.hidden = false;
      } };
      Promise.all([worker(), worker(), worker()]);
      return wrap;
    }
    // q: a keresett szöveg · here: az itteni találatok ({title}) · onFound(n)
    function searchBlock(q, here, onFound) {
      css();
      const sec = document.createElement('section'); sec.className = 'nfx-sec'; sec.hidden = true; sec.setAttribute('aria-label', 'Máshol');
      if (nrm(q).replace(/ /g, '').length < 3) return sec;
      setTimeout(async () => {
        if (!sec.isConnected) return;
        const [cands0, other, onMk] = await Promise.all([lookup(q), Handoff.otherList(q), Mediaklikk.titles(q)]);
        // ami a Médiaklikken megvan, az ott fut (a Médiaklikk-találatok közt), nem a 111movies-on
        const cands = cands0.filter(c => ![c.title, c.orig].some(t => t && onMk.has(nrm(t))));
        if (!sec.isConnected) return;
        if (!cands.length) return;
        const active = () => sec.isConnected;
        const [localTitles, otherTitles] = await Promise.all([
          Handoff.indexTitles(here || [], active), Handoff.indexTitles(other, active),
        ]);
        const grid = document.createElement('div'); grid.className = 'nfx-grid';
        let nOther = 0, n111 = 0, nOk = 0;
        // magyar (vagy nagyon régi, nyelv nélküli) filmek: az ok.ru feltöltései közt keressük, a 111movies-on ezek ritkán vannak meg
        const okFor = new Map();
        await Promise.all(cands.filter(okWorthy).slice(0, 10).map(async c => { const m = await Okru.find(c); if (m) okFor.set(c, m); }));
        for (const c of cands) {
          if (!sec.isConnected) return;
          if ((localTitles.size || otherTitles.size) && !c.imdb && c.tmdb && Extras.hasKey()) {
            const ids = await Extras.tmdb(`/${c.tv ? 'tv' : 'movie'}/${c.tmdb}/external_ids`).catch(() => null);
            if (ids && ids.imdb_id) c.imdb = ids.imdb_id;
          }
          if (localTitles.has(c.imdb)) continue;
          const o = otherTitles.get(c.imdb);
          const okm = !o && okFor.get(c);
          if (okm) { nOk++; grid.append(filmCard(c, okm)); if (grid.childElementCount >= 18) break; continue; }
          const a = document.createElement('a'); a.className = 'nfx-c';
          const meta = [c.orig && nrm(c.orig) !== nrm(c.title) ? c.orig : '', c.year, c.tv ? 'sorozat' : 'film'].filter(Boolean).join(' · ');
          if (o) { a.href = o.href; nOther++; a.innerHTML = `<div class="nfx-p">${esc(c.title)}<span class="nfx-b">${esc(OTHER)}</span></div>`; }
          else { a.href = hrefFor(c, 1, 1); n111++; a.innerHTML = `<div class="nfx-p">${esc(c.title)}<span class="nfx-b nfx-o">Eredeti nyelven</span></div>`;
            a.addEventListener('click', ev => { ev.preventDefault(); open(c, 1, 1); }); }
          const img = c.img || (o && o.img); if (img) { const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = img; im.onerror = () => im.remove(); a.firstChild.prepend(im); }
          a.insertAdjacentHTML('beforeend', `<div class="nfx-t">${esc(c.title)}</div><div class="nfx-m">${esc(meta)}</div>`);
          a.setAttribute('aria-label', `${c.title}${meta ? ', ' + meta : ''}, ${o ? OTHER : 'eredeti nyelven, online forrásból'}`);
          grid.append(a);
          if (grid.childElementCount >= 18) break;
        }
        if (!grid.childElementCount || !active()) return;
        sec.innerHTML = `<h3 class="nfx-h">Máshol<small>${[nOther ? `${nOther} cím a ${esc(OTHER)}-n` : '', nOk ? `${nOk} magyar film az ok.ru-n` : '', n111 ? `${n111} cím eredeti nyelven (online forrásból)` : ''].filter(Boolean).join(' · ')}</small></h3>
          <p class="nfx-sub">Ezeket ezen az oldalon nem találtam. ${Extras.hasKey() ? 'Címek: TMDB és Wikipédia' : 'Címek: Wikipédia / Wikidata'}.</p>`;
        sec.append(grid); sec.hidden = false; dedupe(); if (onFound) onFound(grid.childElementCount);
      }, 450);
      return sec;
    }

    /* ---- lejátszó a #nfx=… címen ---- */
    const PLAYER_CSS = `
#nfx-pl,#nfx-pl *{box-sizing:border-box;float:none!important}
#nfx-pl{position:fixed;inset:0;z-index:950;overflow:auto;background:#0b0b0b;color:#e5e5e5;font-family:Inter,system-ui,sans-serif;text-align:left;padding:calc(var(--nf-head,68px) + 14px) 0 50px}
html.nfx-open,html.nfx-open body{overflow:hidden!important}
.nfx-in{width:min(1280px,94vw);margin:0 auto}
.nfx-box{position:relative;width:100%;aspect-ratio:16/9;background:#000;border-radius:10px;overflow:hidden;box-shadow:0 14px 50px rgba(0,0,0,.7)}
.nfx-box iframe{position:absolute;inset:0;width:100%;height:100%;border:0}
.nfx-bar{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:16px 0 0}
.nfx-bar h1{flex:1;min-width:240px;margin:0!important;font:800 clamp(22px,2.4vw,32px)/1.15 Inter!important;color:#fff!important;padding:0!important;background:none!important;border:0!important}
.nfx-bar h1 small{display:block;font:500 14px Inter;color:#9a9a9a;margin-top:6px}
.nfx-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:42px;min-width:42px;padding:0 14px;border-radius:6px;border:0;background:rgba(255,255,255,.12);color:#fff!important;font:700 14px Inter;cursor:pointer;text-decoration:none!important}
.nfx-btn:hover{background:rgba(255,255,255,.22)}.nfx-btn[aria-pressed="true"]{background:rgba(255,255,255,.3)}.nfx-btn svg{width:20px;height:20px}.nfx-btn.nfx-pri{background:#fff;color:#000!important}
.nfx-tools{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.nfx-sel{width:auto!important;padding:0 10px;border-radius:6px;border:1px solid #3a3a3a;background:#141414;color:#fff;font:600 14px Inter}
.nfx-ov{margin:14px 0 0;max-width:900px;font:400 15px/1.6 Inter;color:#cfcfcf}
.nfx-note{margin:10px 0 0;font:500 12px Inter;color:#777}
#nfx-pl{overflow-anchor:none}.nfx-more{margin-top:10px}.nfx-more .nfx-sec{margin:28px 0 6px}
#nfx-pl .nf-x-sec{padding:26px 0 4px}
.nfx-st{font:500 12px Inter;color:#6f6f6f;margin:14px 0 0}
`;
    const ICO = {
      trailer: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="M10 9.2v5.6l4.6-2.8z" fill="currentColor"/></svg>',
      seen: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>',
      seenOn: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
      intro: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5v14M9 7l8 5-8 5z"/><path d="M20 5v14"/></svg>',
      back: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
      next: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M5 4.8v14.4a.8.8 0 0 0 1.2.7L16.5 13a1.2 1.2 0 0 0 0-2L6.2 4.1A.8.8 0 0 0 5 4.8zM18 4h2v16h-2z"/></svg>',
    };
    const parse = h => { h = String(h || '');
      const k = h.match(/#nfx=ok:(\d+)/); if (k) return { tv: false, id: 'ok' + k[1], imdb: '', tmdb: 0, okOnly: k[1], ok: k[1], s: 1, e: 1 };
      const m = h.match(/#nfx=(tv|movie):([^:&]+)(?::(\d+):(\d+))?(?:&ok=(\d+))?/); if (!m) return null; const id = decodeURIComponent(m[2]);
      return { tv: m[1] === 'tv', id, imdb: /^tt\d+$/.test(id) ? id : '', tmdb: /^\d+$/.test(id) ? +id : 0, s: +(m[3] || 1), e: +(m[4] || 1), ok: m[5] || '' }; };
    const info = (p, o = get('nf-ext', {}) || {}) => { if (p.okOnly) return o['ok' + p.okOnly] || null;
      return o[keyOf(p)] || Object.values(o).find(x => !!x.tv === p.tv && ((p.imdb && x.imdb === p.imdb) || (p.tmdb && x.tmdb === p.tmdb))) || null; };
    const progKey = c => c.href;
    const progAll = () => get('nf-extprog', {}) || {};
    function historyEntries() {
      const latest = {}, titles = get('nf-ext', {}) || {};
      for (const [href, w] of Object.entries(progAll())) {
        const p = parse(href);
        if (!p || !(w.t > 0) || !(w.dur > 0)) continue;
        const it = info(p, titles) || p, slug = 'x:' + keyOf(it);
        if (latest[slug]?.u >= w.u) continue;
        latest[slug] = { ...w, slug, href, img: w.img || it.img, tmdb: w.tmdb || it.tmdb, tv: p.tv, film: !p.tv };
      }
      return latest;
    }
    function removeHistory(slug) {
      const all = progAll(), titles = get('nf-ext', {}) || {};
      for (const href of Object.keys(all)) {
        const p = parse(href);
        if (p && 'x:' + keyOf(info(p, titles) || p) === slug) delete all[href];
      }
      set('nf-extprog', all);
    }
    // A kezdőlap „Neked ajánljuk” sorának Máshol-része (src/core/extras.js homeRows): a Máshol nézett címek TMDB-ajánlásai,
    // az oldal kártyáival. Az oldalon fent lévő cím az oldal adatlapjára mutat, a többi a másik oldalra vagy a Máshol lejátszóra.
    // CARD_X: a nem az oldal adatlapjára mutató kártyák címe → a TMDB-adatuk (mini-kártya, előzetes; kattintáskor a remember)
    const CARD_X = new Map();
    addEventListener('click', e => { const a = e.target.closest && e.target.closest('a[href]'); const it = a && CARD_X.get(a.href); if (it && a.hash.startsWith('#nfx=')) remember(it); }, true);
    const homeSeeds = () => !Extras.hasKey() ? [] : Object.values(historyEntries()).sort((a, b) => b.u - a.u).filter(w => w.tmdb && w.t / w.dur >= 0.25).slice(0, 3);
    async function homeCandidates(max = 14) {
      const seeds = homeSeeds(); if (!seeds.length) return [];
      const id = it => (it.tv ? 'tv:' : 'movie:') + it.tmdb;
      const seen = new Set(Object.values(historyEntries()).map(id)), scores = new Map();
      const lists = await Promise.all(seeds.map(w => similarOf(w).catch(() => [])));
      lists.forEach((list, i) => list.forEach(({ c }, rank) => {
        const k = id(c); if (seen.has(k)) return;
        const x = scores.get(k) || { c, score: 0, reason: seeds[i].title + ' alapján' };
        x.score += Math.min(1, seeds[i].t / seeds[i].dur) / ((1 + i * 0.25) * (1 + rank * 0.1));
        scores.set(k, x);
      }));
      return placeCards([...scores.values()].sort((a, b) => b.score - a.score), max);
    }
    // TMDB-címek → az oldal kártyái ({ it, score }), a sorrend megtartásával: ami az oldalon fent van, az oldal adatlapjára mutat,
    // a többi a másik oldalra, az ok.ru-feltöltésre vagy a Máshol lejátszóra (jelöléssel). list: [{ c, score?, reason? }]
    async function placeCards(list, max) {
      const ranked = list.slice(0, max + 8), out = [];
      let i = 0;
      const worker = async () => { while (i < ranked.length && out.length < max) {
        const idx = i, x = ranked[i++], w = await placeOf(x.c).catch(() => null); if (!w) continue;
        const c = { ...(w.k === 'ok' ? { ...x.c, ok: w.okm.id } : x.c), place: w.k === 'other' ? { k: 'other', href: w.href } : null };
        const href = w.k === 'here' || w.k === 'other' ? w.href : w.k === 'ok' ? hrefFor(c, 1, 1, w.okm.id) : hrefFor(c, 1, 1);
        const badge = w.k === 'other' ? OTHER.toUpperCase() : w.k === 'ok' ? 'OK.RU' : w.k === 'online' ? 'EREDETI NYELVEN' : '';
        if (w.k !== 'here') CARD_X.set(href, c);
        out.push({ idx, it: { href, title: c.title, img: (w.k === 'here' && w.img) || c.img || w.img || '', year: c.year, series: c.tv, badge, sub: x.reason }, score: x.score || 0 });
      } };
      await Promise.all([worker(), worker(), worker(), worker()]);
      return out.sort((a, b) => a.idx - b.idx);
    }
    // Máshol-cím adatlapja az oldal saját adatlap-ablakában (Modal): az oldal renderDetail-jének megfelelő adatok a TMDB-ből.
    // ext: nincs itteni rész-lista; az évadok részeit az addGaps tölti a TMDB-ből (az oldal adatlapján is ez pótolja a hiányzókat).
    const DET = new Map();
    function details(href) {
      const p = nfxHere(href), base = CARD_X.get(href) || (p && (info(p) || p));
      if (!base || (!base.tmdb && !base.imdb) || !Extras.hasKey()) return Promise.resolve(null);
      const k = (base.tv ? 'tv' : 'movie') + (base.tmdb || base.imdb);
      if (!DET.has(k)) DET.set(k, (async () => {
        const it = { ...base }, t = it.tv ? 'tv' : 'movie';
        if (!it.tmdb) { const f = await Extras.tmdb(`/find/${it.imdb}?external_source=imdb_id`); it.tmdb = ((it.tv ? f.tv_results : f.movie_results) || [])[0]?.id || 0; if (!it.tmdb) return null; }
        const x = await Extras.tmdb(`/${t}/${it.tmdb}?language=hu-HU&append_to_response=external_ids`);
        it.imdb = it.imdb || x.imdb_id || x.external_ids?.imdb_id || '';
        it.title = it.title || x.title || x.name || ''; it.orig = it.orig || x.original_title || x.original_name || '';
        it.year = it.year || (x.release_date || x.first_air_date || '').slice(0, 4); it.lang = it.lang || x.original_language || '';
        it.overview = it.overview || x.overview || '';
        const poster = x.poster_path ? 'https://image.tmdb.org/t/p/w500' + x.poster_path : it.img || '', bd = x.backdrop_path ? 'https://image.tmdb.org/t/p/w1280' + x.backdrop_path : '';
        it.img = it.img || poster;
        if (!it.place) remember(it); // a lejátszás gombja és a részek a Máshol lejátszót nyitják: ott ezekből az adatokból dolgozik
        const seasons = (x.seasons || []).filter(z => z.season_number > 0 && z.episode_count > 0).map(z => ({ n: z.season_number, eps: z.episode_count }));
        const last = historyEntries()['x:' + keyOf(it)];
        return { ext: true, slug: 'x:' + keyOf(it), url: hrefFor(it), title: it.title, orig: it.orig, year: it.year, desc: it.overview, isFilm: !it.tv,
          img: SITE === 'filmi' ? poster : bd || poster, fallback: poster, imdbId: it.imdb, tmdbTarget: { type: t, id: it.tmdb },
          play: it.place ? it.place.href : it.ok ? hrefFor(it, 1, 1, it.ok) : hrefFor(it, 1, 1),
          seasons, episodes: [], epSeason: last && last.s, cur: last && last.s ? { s: last.s, e: last.e } : null,
          cast: [], cats: [], director: [], age: '', imdb: '',
          similarLoad: async () => (await placeCards(await similarOf(it).catch(() => []), 18)).map(y => y.it) };
      })().catch(() => null));
      return DET.get(k);
    }
    // a mini-kártya ezeknél nem az oldal adatlapjából dolgozik, hanem a TMDB-ből (src/core/mini.js)
    const nfxHere = href => { try { const u = new URL(href, location.href); return u.origin === location.origin && u.hash.startsWith('#nfx=') ? parse(u.hash) : null; } catch (e) { return null; } };
    const known = href => CARD_X.has(href) || !!nfxHere(href);
    const MINI_X = new Map();
    function miniMeta(href) {
      const p = nfxHere(href), it = CARD_X.get(href) || (p && (info(p) || p));
      if (!it || !Extras.hasKey() || (!it.tmdb && !it.imdb)) return Promise.resolve(null);
      const k = (it.tv ? 'tv' : 'movie') + (it.tmdb || it.imdb);
      if (!MINI_X.has(k)) MINI_X.set(k, (async () => {
        let tmdb = it.tmdb;
        if (!tmdb) { const f = await Extras.tmdb(`/find/${it.imdb}?external_source=imdb_id`); tmdb = ((it.tv ? f.tv_results : f.movie_results) || [])[0]?.id; if (!tmdb) return null; }
        const d = await Extras.tmdb(`/${it.tv ? 'tv' : 'movie'}/${tmdb}?language=hu-HU&append_to_response=videos&include_video_language=hu,en,null`);
        return { k: bestTrailer(d.videos?.results), bd: d.backdrop_path || null, title: d.title || d.name || it.title, year: (d.release_date || d.first_air_date || '').slice(0, 4),
          vote: d.vote_count >= 10 ? Math.round(d.vote_average * 10) / 10 : 0, seasons: d.number_of_seasons || 0, tv: !!it.tv, genres: (d.genres || []).map(g => g.name) };
      })().catch(() => null));
      return MINI_X.get(k);
    }
    function open(it, s, e, ok) { remember(it); const h = hrefFor(it, s, e, ok); if (location.hash === h.slice(h.indexOf('#'))) start(); else location.href = h; }
    // azonosító nélküli ok.ru-videó: a címéből (név + évszám) megkeressük a filmet a TMDB-n / Wikipédián
    async function okEnrich(it) {
      const v = it.okv; if (!v || !v.name) return it;
      const c = (await lookup(v.name).catch(() => [])).find(x => !x.tv && [x.title, x.orig].some(t => t && nrm(t) === nrm(v.name)) && (!v.year || !+x.year || Math.abs(+x.year - v.year) <= 1));
      if (!c) return it;
      return { ...it, tmdb: c.tmdb || 0, imdb: c.imdb || '', title: c.title, orig: c.orig, year: c.year || it.year, img: c.img || it.img, overview: c.overview || it.overview, lang: c.lang || it.lang };
    }
    // a választott forrás címenként (ok: ok.ru-feltöltés, p:<id>: online forrás); _def: a legutóbb választott online forrás az új címekhez
    const srcPrefs = () => get('nf-extsrc', {}) || {};
    const setSrcPref = (it, v) => { const o = srcPrefs(); o[keyOf(it)] = v; if (v.startsWith('p:')) o._def = v; const ks = Object.keys(o).filter(k => k !== '_def');
      if (ks.length > 400) ks.slice(0, ks.length - 400).forEach(k => delete o[k]); set('nf-extsrc', o); };
    // TMDB: évadok részszáma (a következő résznél évadváltáshoz) és IMDb-azonosító (bevezető-átugrás, felirat)
    async function tmdbMore(it) {
      if (!Extras.hasKey()) return it;
      try {
        if (!it.tmdb && it.imdb) { const f = await Extras.tmdb(`/find/${it.imdb}?external_source=imdb_id`); const x = (it.tv ? f.tv_results : f.movie_results) || []; if (x[0]) it.tmdb = x[0].id; }
        if (it.tmdb) {
          const d = await Extras.tmdb(`/${it.tv ? 'tv' : 'movie'}/${it.tmdb}?language=hu-HU&append_to_response=external_ids,videos&include_video_language=hu,en,null`);
          it.trailer = bestTrailer(d.videos?.results);
          if (!it.imdb && d.external_ids && d.external_ids.imdb_id) it.imdb = d.external_ids.imdb_id;
          if (!it.title) it.title = d.title || d.name || ''; if (!it.orig) it.orig = d.original_title || d.original_name || '';
          if (!it.overview) it.overview = d.overview || ''; if (!it.img && d.poster_path) it.img = 'https://image.tmdb.org/t/p/w342' + d.poster_path;
          if (!it.lang) it.lang = d.original_language || ''; if (!it.year) it.year = (d.release_date || d.first_air_date || '').slice(0, 4);
          if (it.tv) it.seasons = (d.seasons || []).filter(x => x.season_number > 0).map(x => ({ n: x.season_number, eps: x.episode_count || 0 }));
        }
      } catch (e) {}
      return it;
    }
    /* ---- lejátszónézet: szereplők, ajánlók, egyéb adatok (TMDB) ----
       Az ajánlott címeknél megnézzük, hol érhetők el: ezen az oldalon, a másikon, (magyar és régi filmnél) az ok.ru-n, különben online forrásból. */
    const WHERE_X = new Map();
    const bare = t => nrm(String(t || '').replace(/\s*[-–:]?\s*\d+\.\s*évad.*$/i, ''));
    const siteHit = (list, c) => list.find(x => { const tn = [x.title, x.orig].filter(Boolean).map(bare);
      if (!tn.some(t => [c.title, c.orig].some(n => n && bare(n) === t))) return false;
      const y = +x.year || 0; return !y || !+c.year || Math.abs(y - +c.year) <= (c.tv ? 2 : 1); });
    function placeOf(c) {
      const k = (c.tv ? 'tv' : 'mv') + (c.tmdb || c.imdb || nrm(c.title) + c.year);
      if (WHERE_X.has(k)) return WHERE_X.get(k);
      const hit = (get('nf-xwhere', {}) || {})[k];
      if (hit && Date.now() - hit.t < (hit.v && hit.v.k !== 'online' ? 7 : 2) * 864e5) { const pr = Promise.resolve(hit.v); WHERE_X.set(k, pr); return pr; }
      const pr = (async () => {
        const names = [c.title, c.orig].filter((t, i, a) => t && a.findIndex(x => nrm(x) === nrm(t)) === i);
        for (const [site, kind] of [[SITE, 'here'], [SITE === 'filmi' ? 'jmtv' : 'filmi', 'other']])
          for (const t of names) { const m = siteHit(await Handoff.siteList(site, t), c); if (m) return { k: kind, href: m.href, img: m.img || '' }; }
        if (okWorthy(c)) { const m = await Okru.find(c).catch(() => null); if (m) return { k: 'ok', okm: m }; }
        return c.tmdb || c.imdb ? { k: 'online' } : null;
      })().catch(() => null).then(v => { const o = get('nf-xwhere', {}) || {}; o[k] = { v, t: Date.now() };
        const ks = Object.keys(o); if (ks.length > 1500) ks.sort((a, b) => o[a].t - o[b].t).slice(0, ks.length - 1500).forEach(x => delete o[x]); set('nf-xwhere', o); return v; });
      WHERE_X.set(k, pr); return pr;
    }
    function placeCard(c, w, sub) {
      if (w.k === 'ok') return filmCard(c, w.okm, sub);
      const a = document.createElement('a'); a.className = 'nfx-c';
      const meta = [c.year, sub || (c.tv ? 'sorozat' : 'film')].filter(Boolean).join(' · ');
      const badge = w.k === 'other' ? `<span class="nfx-b">${esc(OTHER)}</span>` : w.k === 'online' ? '<span class="nfx-b nfx-o">Eredeti nyelven</span>' : '';
      a.innerHTML = `<div class="nfx-p">${esc(c.title)}${badge}</div><div class="nfx-t">${esc(c.title)}</div><div class="nfx-m">${esc(meta)}</div>`;
      if (w.k === 'online') { a.href = hrefFor(c, 1, 1); a.addEventListener('click', ev => { if (ev.button || ev.ctrlKey || ev.metaKey || ev.shiftKey) return; ev.preventDefault(); open(c, 1, 1); }); }
      else a.href = w.href;
      const img = c.img || w.img; if (img) { const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.src = img; im.onerror = () => im.remove(); a.firstChild.prepend(im); }
      a.setAttribute('aria-label', `${c.title}${meta ? ', ' + meta : ''}, ${w.k === 'here' ? 'ezen az oldalon' : w.k === 'other' ? OTHER : 'eredeti nyelven, online forrásból'}`);
      return a;
    }
    // egy ajánló szakasz: akkor tölt, amikor a közelébe görgetsz · load() → [{ c, sub }] (a legjobb elöl)
    function placeSec(title, note, load, root, max = 12) {
      const sec = document.createElement('section'); sec.className = 'nfx-sec'; sec.setAttribute('aria-label', title);
      sec.innerHTML = `<h3 class="nfx-h">${esc(title)}</h3><div class="nfx-grid"></div><p class="nfx-st" aria-live="polite">Címek keresése…</p>`;
      const grid = sec.querySelector('.nfx-grid'), st = sec.querySelector('.nfx-st');
      const io = new IntersectionObserver(async en => {
        if (!en.some(x => x.isIntersecting)) return; io.disconnect();
        const list = await load().catch(() => []); let i = 0, n = 0;
        const worker = async () => { while (i < list.length && n < max && sec.isConnected) {
          const idx = i, x = list[i++], w = await placeOf(x.c); if (!w || n >= max || !sec.isConnected) continue; n++;
          const card = placeCard(x.c, w, x.sub); card.dataset.i = idx; grid.insertBefore(card, [...grid.children].find(e => +e.dataset.i > idx) || null);
        } };
        await Promise.all([worker(), worker(), worker()]);
        if (!n) { sec.remove(); return; }
        st.textContent = note || ''; if (!note) st.remove();
      }, { root, rootMargin: '500px 0px' });
      io.observe(sec);
      return sec;
    }
    const fromTmdb = (x, tv) => ({ tv: x.media_type ? x.media_type === 'tv' : tv, tmdb: x.id, imdb: '', title: x.title || x.name || '', orig: x.original_title || x.original_name || '',
      year: (x.release_date || x.first_air_date || '').slice(0, 4), img: x.poster_path ? 'https://image.tmdb.org/t/p/w342' + x.poster_path : '', overview: x.overview || '', lang: x.original_language || '' });
    // hasonló címek: magyar filmnél előbb a hasonló korú, azonos műfajú magyar filmek, aztán a TMDB ajánlásai és hasonlói
    async function similarOf(it) {
      const t = it.tv ? 'tv' : 'movie', out = [], seen = new Set([t + it.tmdb]);
      const add = (arr, tv) => (arr || []).forEach(x => { const c = fromTmdb(x, tv); const k = (c.tv ? 'tv' : 'movie') + c.tmdb; if (!c.title || seen.has(k)) return; seen.add(k); out.push({ c }); });
      if (it.lang === 'hu' && !it.tv) {
        const d = await Extras.tmdb(`/movie/${it.tmdb}?language=hu-HU`).catch(() => null), y = +it.year || 0, g = d && d.genres && d.genres[0];
        if (y) { const r = await Extras.tmdb(`/discover/movie?language=hu-HU&with_original_language=hu&sort_by=vote_count.desc&primary_release_date.gte=${y - 8}-01-01&primary_release_date.lte=${y + 8}-12-31${g ? '&with_genres=' + g.id : ''}`).catch(() => null);
          add(r && r.results, false); }
      }
      const [a, b] = await Promise.all(['recommendations', 'similar'].map(k => Extras.tmdb(`/${t}/${it.tmdb}/${k}?language=hu-HU`).catch(() => null)));
      add(a && a.results, it.tv); add(b && b.results, it.tv);
      return out.slice(0, 30);
    }
    const personRow = (p, it, root) => placeSec(`További címek ${p.name} szereplésével`, '', async () => {
      if (!p.id) { const f = (await Extras.findPeople(p.name))[0]; if (!f) return []; p = { ...p, id: f.id }; }
      return (await Extras.personWorks({ id: p.id, dept: 'Acting' })).filter(w => w.tmdb !== it.tmdb).map(w => ({ c: { ...w, year: w.year ? String(w.year) : '', imdb: '' }, sub: w.role }));
    }, root);
    function moreFor(it, pl) {
      const box = document.createElement('div'); box.className = 'nfx-more';
      if (!Extras.hasKey() || !it.tmdb) return box;
      const rows = document.createElement('div'); const d = { imdbId: it.imdb, tmdbTarget: { type: it.tv ? 'tv' : 'movie', id: it.tmdb }, title: it.title, cast: [] };
      const ex = Extras.forExt(d, p => {
        // a szereplőre kattintva: a munkái az ajánlók élén
        const old = [...rows.querySelectorAll('.nfx-sec')].find(x => x.getAttribute('aria-label') === `További címek ${p.name} szereplésével`);
        const sec = old || personRow(p, it, pl); if (!old) rows.prepend(sec); sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      rows.append(placeSec(it.tv ? 'Hasonló sorozatok és filmek' : 'Hasonló filmek', `Ajánlások: TMDB · ${SITE === 'filmi' ? 'filmi.hu' : 'JobbMintATv'}, ${OTHER}, ok.ru vagy online forrás`, () => similarOf(it), pl));
      Extras.tmdbMeta(it.imdb, d.tmdbTarget).then(m => { if (m) m.cast.slice(0, 2).forEach(c => rows.append(personRow(c, it, pl))); });
      box.append(ex.cast, rows, ex.about);
      return box;
    }
    let started = false;
    async function start() {
      const p = parse(location.hash); if (!p) return;
      if (started) { location.reload(); return; } started = true;
      css();
      let it = { tv: p.tv, imdb: p.imdb, tmdb: p.tmdb, title: '', orig: '', year: '', img: '', overview: '', ...(info(p) || {}) };
      if (!it.imdb) it.imdb = p.imdb; if (!it.tmdb) it.tmdb = p.tmdb;
      if (p.okOnly) { it.ok = p.okOnly; if (!it.okv) it.okv = { id: p.okOnly, name: it.title, title: it.title, year: +it.year || 0, dur: 0 };
        if (!it.tmdb && !it.imdb) it = await okEnrich(it); }
      if (/^(tt)?\d+$/.test(it.title || '')) it.title = ''; // korábban azonosítóként mentett cím: a TMDB adja meg
      it = await tmdbMore(it);
      if (!it.title) it.title = it.orig || (it.okv && it.okv.name) || p.id;
      remember(it);
      // forrás: filmnél az ok.ru feltöltései vagy egy online forrás (111movies, VidLink, …). Magyar filmnél (és ha nincs más) az ok.ru az alap.
      const provs = PROVS.filter(x => x.imdb ? idFor(it) : it.tmdb), has111 = provs.length > 0;
      const pref = srcPrefs()[keyOf(it)] || '', defP = srcPrefs()._def || '';
      const prov = provs.find(x => 'p:' + x.id === pref) || (!pref && provs.find(x => 'p:' + x.id === defP)) || provs[0] || null;
      let okList = [];
      // ha a 111movies is szóba jön és nem magyar a film, az ok.ru-ra csak rövid ideig várunk
      if (!it.tv) okList = await Promise.race([Okru.matches(it).catch(() => []), new Promise(r => setTimeout(() => r([]), has111 && it.lang !== 'hu' ? 3500 : 13000))]);
      if (it.okv && it.okv.id && !okList.some(v => v.id === it.okv.id)) okList.unshift(it.okv);
      let okSel = p.ok || '';
      if (!okSel && !pref.startsWith('p:') && okList.length && (!has111 || it.lang === 'hu' || /\b(magyar|szinkron)/i.test(okList[0].raw || okList[0].title || ''))) okSel = okList[0].id;
      const okCur = okList.find(v => v.id === okSel) || (okSel ? { id: okSel, title: '', dur: 0 } : null);
      const nextOf = (s, e) => { if (!it.tv) return null; const se = (it.seasons || []).find(x => x.n === s);
        if (se && se.eps && e >= se.eps) { const nx = (it.seasons || []).find(x => x.n === s + 1); return nx ? { s: s + 1, e: 1 } : null; } return { s, e: e + 1 }; };
      const ctxFor = (s, e) => { const n = nextOf(s, e); const href = hrefFor(it, s, e);
        const saved = progAll()[href]; const t0 = saved && saved.t > 30 && (!saved.dur || saved.t < saved.dur - 60) ? saved.t : 0;
        return { href, slug: 'x:' + keyOf(it), title: it.title, orig: it.orig, s: it.tv ? s : 0, e: it.tv ? e : 0, isFilm: !it.tv, next: n ? hrefFor(it, n.s, n.e) : '', nextEp: n,
          imdb: it.imdb, img: it.img, _t0: t0,
          src: okCur && !it.tv ? Okru.embed(okCur.id) : prov ? prov.url(it.tv, prov.imdb ? idFor(it) : it.tmdb, s, e, t0) : 'about:blank' };
      };
      let ctx = ctxFor(p.s, p.e);
      // a lap: lejátszó, cím, évad / rész választó, gombok
      const pl = document.createElement('div'); pl.id = 'nfx-pl'; pl.setAttribute('role', 'dialog'); pl.setAttribute('aria-label', it.title);
      pl.innerHTML = `<div class="nfx-in"><div class="nfx-box"><iframe allow="autoplay; fullscreen; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="origin"></iframe></div>
        <div class="nfx-bar"><button type="button" class="nfx-btn nfx-back" aria-label="Vissza" title="Vissza (Esc)">${ICO.back}</button><h1></h1><span class="nfx-tools"></span></div>
        <p class="nfx-ov"></p><p class="nfx-note"></p></div>`;
      pl.querySelector('.nfx-note').textContent = (okCur && !it.tv
        ? `Az ok.ru lejátszójával: felhasználói feltöltés${okCur.title ? ` („${okCur.title}”)` : ''}, a kép és a hang minősége változó lehet.`
        : `Eredeti nyelven, a ${prov ? prov.name : '111movies'} lejátszójával. Ha nem indul el, vagy nincs meg, válassz másik forrást a listából.`) + ' Ezt a címet sem a filmi.hu-n, sem a JobbMintATv-n nem találtam. '
        + (idFor(it) ? (Extras.hasKey() ? 'Adatok: TMDB, Wikipédia.' : 'Adatok: Wikipédia / Wikidata.') : '');
      const ifr = pl.querySelector('iframe'), box = pl.querySelector('.nfx-box'), tools = pl.querySelector('.nfx-tools'), h1 = pl.querySelector('h1');
      const hm = m => m >= 60 ? `${Math.floor(m / 60)} ó ${m % 60} p` : m + ' perc';
      const paintHead = () => { h1.innerHTML = `${esc(it.title)}<small>${esc([it.orig && nrm(it.orig) !== nrm(it.title) ? it.orig : '', it.year, it.tv ? `${ctx.s}. évad ${ctx.e}. rész` : 'film',
          !it.tv && it.rt ? hm(it.rt) : '', (it.genres || []).slice(0, 3).join(', '), it.vote ? 'TMDB ' + it.vote.toLocaleString('hu-HU') : ''].filter(Boolean).join(' · '))}</small>`;
        document.title = it.title + (it.tv ? ` · É${ctx.s} R${ctx.e}` : '') + (okCur && !it.tv ? ' · ok.ru' : ' · eredeti nyelven'); };
      paintHead(); pl.querySelector('.nfx-ov').textContent = it.overview || '';
      if (it.tv && it.tmdb && Extras.hasKey()) seasonInfo(it.tmdb, ctx.s).then(info => {
        const x = info[ctx.e]; if (!x || (!x.t && !x.o)) return;
        const ov = pl.querySelector('.nfx-ov'), b = document.createElement('b'); b.textContent = `${ctx.e}. rész${x.t ? ': ' + x.t : ''}`; b.style.cssText = 'display:block;color:#fff;margin-bottom:4px';
        ov.replaceChildren(b, x.o || it.overview || ''); if (x.mt) ov.append(Object.assign(document.createElement('i'), { textContent: x.mt === 1 ? ' · gépi fordítás' : ' · angolul', style: 'font-style:normal;color:#7d7d7d' }));
      });
      const close = () => { flush(); if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin) history.back(); else location.href = location.origin + '/'; };
      pl.querySelector('.nfx-back').onclick = close;
      addEventListener('keydown', ev => { if (ev.key === 'Escape' && !document.querySelector('.nfm-pop') && !document.fullscreenElement) close(); });
      if (it.tv) {
        const ss = document.createElement('select'), es = document.createElement('select'); ss.className = es.className = 'nfx-sel'; ss.setAttribute('aria-label', 'Évad'); es.setAttribute('aria-label', 'Rész');
        const seasons = it.seasons && it.seasons.length ? it.seasons : Array.from({ length: Math.max(ctx.s, 10) }, (_, i) => ({ n: i + 1, eps: 0 }));
        seasons.forEach(x => ss.append(new Option(`${x.n}. évad`, x.n, false, x.n === ctx.s)));
        const fillEps = () => { const se = seasons.find(x => x.n === +ss.value); const n = (se && se.eps) || Math.max(ctx.e, 24); es.replaceChildren(...Array.from({ length: n }, (_, i) => new Option(`${i + 1}. rész`, i + 1, false, +ss.value === ctx.s && i + 1 === ctx.e))); };
        fillEps(); ss.onchange = () => { fillEps(); es.value = '1'; go(); }; es.onchange = () => go();
        const go = () => { flush(); location.href = hrefFor(it, +ss.value, +es.value); };
        tools.append(ss, es);
        if (provs.length > 1) {
          const ps = document.createElement('select'); ps.className = 'nfx-sel'; ps.setAttribute('aria-label', 'Forrás'); ps.title = 'Forrás';
          provs.forEach(x => ps.append(new Option(x.name, x.id, false, x === prov)));
          ps.onchange = () => { flush(); setSrcPref(it, 'p:' + ps.value); location.reload(); };
          tools.append(ps);
        }
        if (ctx.next) { const nb = document.createElement('a'); nb.className = 'nfx-btn nfx-pri'; nb.href = ctx.next; nb.innerHTML = ICO.next + '<span>Következő rész</span>'; nb.onclick = () => flush(); tools.append(nb); }
      } else if (okList.length || provs.length > 1) {
        // forrásválasztó: az ok.ru feltöltései (legjobb elöl) és, ha van azonosító, az online források
        const src = document.createElement('select'); src.className = 'nfx-sel'; src.setAttribute('aria-label', 'Forrás'); src.title = 'Forrás';
        const short = t => (t = String(t || '')).length > 42 ? t.slice(0, 40) + '…' : t;
        okList.slice(0, 10).forEach(v => src.append(new Option(`ok.ru · ${short(v.title || v.name)}${v.dur ? ' · ' + Okru.fmtDur(v.dur) : ''}`, v.id, false, v.id === okSel)));
        provs.forEach(x => src.append(new Option(`${x.name} · eredeti nyelven`, 'p:' + x.id, false, !okSel && x === prov)));
        src.onchange = () => { flush(); const v = okList.find(x => x.id === src.value);
          const go = h => { if (h.slice(h.indexOf('#')) === location.hash) location.reload(); else location.replace(h); };
          if (src.value.startsWith('p:')) { setSrcPref(it, src.value); return go(hrefFor(it, 1, 1, '')); }
          if (has111) setSrcPref(it, 'ok');
          // azonosító nélküli filmnél a feltöltés maga a cím: az újat is megjegyezzük, ugyanazzal a névvel
          if (!has111 && v) { const nx = { ...it, ok: v.id, okv: v }; remember(nx); go(hrefFor(nx)); }
          else go(hrefFor(it, 1, 1, src.value)); };
        tools.append(src);
      }
      document.body.append(pl); document.documentElement.classList.add('nfx-open');
      // szereplők, hasonló címek, a szereplők további címei, egyéb adatok (TMDB-kulccsal)
      pl.querySelector('.nfx-in').append(moreFor(it, pl));
      if (it.tmdb && Extras.hasKey()) Extras.tmdbMeta(it.imdb, { type: it.tv ? 'tv' : 'movie', id: it.tmdb }).then(m => { if (!m) return; it.rt = m.runtime; it.genres = m.genres; it.vote = m.votes >= 10 ? m.vote : 0; paintHead(); });
      ifr.src = ctx.src;
      // előzmény (külön tároló: ezek a címek egyik oldalon sincsenek)
      let last = { t: 0, dur: 0 }, lastSave = 0, resumed = false;
      const save = (c, t, dur) => { const o = progAll(); if (o[c.href]?.manual || !(t > 0 && dur > 0)) return; o[progKey(c)] = { t: Math.round(t), dur: Math.round(dur), u: Date.now(), title: it.title, img: it.img, tmdb: it.tmdb, next: c.next, nextEp: c.nextEp, s: c.s, e: c.e };
        const ks = Object.keys(o); if (ks.length > 800) ks.sort((a, b) => o[a].u - o[b].u).slice(0, ks.length - 800).forEach(x => delete o[x]); set('nf-extprog', o); };
      const watchedBtn = document.createElement('button');
      watchedBtn.type = 'button'; watchedBtn.className = 'nfx-btn';
      let marked = !!progAll()[ctx.href]?.manual;
      const paintWatched = () => { const label = marked ? 'Megnézve – jelölés törlése' : 'Megnézettnek jelölés'; watchedBtn.innerHTML = marked ? ICO.seenOn : ICO.seen;
        watchedBtn.title = label; watchedBtn.setAttribute('aria-label', label); watchedBtn.setAttribute('aria-pressed', String(marked)); };
      watchedBtn.onclick = () => {
        const all = progAll();
        if (marked) delete all[ctx.href];
        else all[ctx.href] = { title: it.title, img: it.img, tmdb: it.tmdb, s: ctx.s, e: ctx.e, next: ctx.next, nextEp: ctx.nextEp, t: 1, dur: 1, u: Date.now(), manual: true };
        marked = !marked; set('nf-extprog', all); paintWatched();
      };
      if (it.trailer) {
        const trailer = document.createElement('a');
        trailer.className = 'nfx-btn'; trailer.innerHTML = ICO.trailer; trailer.title = 'Előzetes (YouTube)'; trailer.setAttribute('aria-label', 'Előzetes megnyitása a YouTube-on');
        trailer.href = 'https://www.youtube.com/watch?v=' + it.trailer; trailer.target = '_blank'; trailer.rel = 'noopener';
        tools.append(trailer);
      }
      paintWatched(); tools.append(watchedBtn, Library.button({ key: 'x:' + keyOf(it), href: hrefFor(it), title: it.title, img: it.img, series: it.tv }, 'nfx-btn'));
      const flush = () => { if (!marked && last.dur && last.t > 0) save(ctx, last.t, last.dur); };
      addEventListener('pagehide', flush);
      const seek = (t, exact) => Media.walkPost(ifr.contentWindow, { nfCmd: 1, cmd: 'seek', t, exact: !!exact });
      const toast = html => { const old = document.getElementById('nfx-toast'); if (old) old.remove(); const t = document.createElement('div'); t.id = 'nfx-toast';
        t.style.cssText = 'position:fixed;left:50%;bottom:30px;transform:translateX(-50%);z-index:2147483600;max-width:min(560px,calc(100% - 24px));padding:14px 18px;border-radius:8px;background:rgba(24,24,24,.97);color:#e5e5e5;font:400 14px/1.45 Inter,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.6)';
        t.innerHTML = html; document.body.append(t); setTimeout(() => t.remove(), 7000); };
      const introTimes = () => get('nf-extintro', {}) || {};
      let intro = introTimes()[ctx.href];
      const introBtn = document.createElement('button');
      introBtn.type = 'button'; introBtn.className = 'nfx-btn'; introBtn.innerHTML = ICO.intro; introBtn.title = 'Főcím beállítása'; introBtn.setAttribute('aria-label', 'Főcím beállítása');
      introBtn.onclick = () => {
        const value = window.prompt('A főcím kezdete és vége másodpercben (például 30-95). Üresen hagyva törölheted.', intro ? intro.start + '-' + intro.end : '');
        if (value === null) return;
        const match = value.trim().match(/^(\d+)\s*-\s*(\d+)$/);
        if (value.trim() && (!match || +match[2] <= +match[1] + 2 || (last.dur && +match[2] >= last.dur))) {
          toast('Adj meg egy legalább három másodperces szakaszt a videón belül.'); return;
        }
        const all = introTimes();
        if (match) all[ctx.href] = { start: +match[1], end: +match[2] };
        else delete all[ctx.href];
        set('nf-extintro', all); intro = all[ctx.href]; toast(intro ? 'Főcím mentve ehhez a részhez vagy filmhez.' : 'Saját főcímidő törölve.');
      };
      tools.append(introBtn);
      const PB = Playback.attach({ host: box, href: ctx.href, customIntro: () => intro, imdbP: it.imdb, s: ctx.s, e: ctx.e, title: it.title, next: ctx.next, nextEp: ctx.nextEp, isFilm: !it.tv, seek, flush, toast });
      addEventListener('message', ev => {
        const m = ev.data; if (!m || m.nfAgent !== 1 || !Media.inTree(ifr.contentWindow, ev.source) || m.kind !== 'pos' || !(m.dur > 60)) return;
        last = { t: +m.t || 0, dur: +m.dur || 0 }; PB.onPos(last.t, last.dur, !!m.playing);
        // az ok.ru lejátszója nem kap kezdőidőt: az első jelzésnél tekerünk oda, ahol abbahagytad
        if (((okCur && !it.tv) || (prov && !prov.start)) && !resumed && ctx._t0 > 30) { resumed = true; if (last.t < 10 && ctx._t0 < last.dur - 60) { seek(ctx._t0, true);
          toast(`Folytatás innen: <b>${Math.floor(ctx._t0 / 60)}:${String(Math.floor(ctx._t0 % 60)).padStart(2, '0')}</b>`); } }
        if (m.playing && last.t > 0 && Date.now() - lastSave > 4000) { lastSave = Date.now(); save(ctx, last.t, last.dur); }
      });
      Media.controller({ ctx, noOrig: true, frame: () => ifr, host: () => box,
        resolve: async url => { const q = parse(url); return q ? ctxFor(q.s, q.e) : null; },
        save, prog: h => progAll()[h] || null, seek, toast,
        btn: (icon, label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'nfx-btn'; b.title = label + (label === 'Kép a képben' ? ' (I)' : ''); b.setAttribute('aria-label', label); b.innerHTML = icon; b.onclick = fn; return b; },
        mount: list => tools.append(...list) });
    }
    /* ---- Adatlap: az itt hiányzó évadok és részek ----
       A sorozat teljes évad- és részlistája a TMDB-ből (kulcs nélkül a magyar Wikipédia epizódlistájából) jön. Ami ezen az oldalon nincs fent,
       az halványan bekerül a listába: a másik oldalon keressük (filmi.hu / JobbMintATv), ha ott sincs, a 111movies játssza le, eredeti nyelven. */
    const SEAS = new Map();
    function refSeasons(d) {
      const k = d.imdbId || ''; if (!k) return Promise.resolve(null);
      if (SEAS.has(k)) return SEAS.get(k);
      const cache = get('nf-seasons', {}) || {}, hit = cache[k];
      if (hit && Date.now() - hit.at < 3 * 864e5) { const p = Promise.resolve(hit); SEAS.set(k, p); return p; }
      const pr = (async () => {
        let tmdb = 0, list = [], src = '';
        const titles = {}; // kulcs nélkül: a részek magyar címe a Wikipédiából („évad:rész”)
        if (Extras.hasKey()) {
          const m = await Extras.tmdbMeta(k);
          if (m && m.type === 'tv') {
            tmdb = m.id;
            const t = await Extras.tmdb(`/tv/${m.id}`).catch(() => null), last = t && t.last_episode_to_air;
            list = ((t && t.seasons) || []).filter(x => x.season_number > 0 && x.episode_count > 0 && (!last || x.season_number <= last.season_number))
              .map(x => ({ n: x.season_number, eps: last && x.season_number === last.season_number ? Math.min(x.episode_count, last.episode_number) : x.episode_count }));
            if (list.length) src = 'TMDB';
          }
        }
        if (!list.length) {
          const w = (await Mediaklikk.wikiList(d.title).catch(() => null)) || (d.orig ? await Mediaklikk.wikiList(d.orig).catch(() => null) : null);
          const by = new Map(); ((w && w.eps) || []).forEach(x => { if (x.s > 0 && x.e > 0) { by.set(x.s, Math.max(by.get(x.s) || 0, x.e)); if (x.t) titles[x.s + ':' + x.e] = x.t; } });
          list = [...by].sort((a, b) => a[0] - b[0]).map(([n, eps]) => ({ n, eps }));
          if (list.length) src = 'Wikipédia';
        }
        return { at: Date.now(), tmdb, src, seasons: list, titles };
      })().then(r => { if (r.seasons.length) { const c = get('nf-seasons', {}) || {}; c[k] = r; const ks = Object.keys(c);
          if (ks.length > 200) ks.sort((a, b) => c[a].at - c[b].at).slice(0, ks.length - 200).forEach(x => delete c[x]); set('nf-seasons', c); }
        return r; }).catch(() => null);
      SEAS.set(k, pr); return pr;
    }
    const itemOf = (d, ref) => ({ tv: true, imdb: d.imdbId || '', tmdb: (ref && ref.tmdb) || 0, title: d.title, orig: d.orig || '', year: d.year || '',
      img: d.img ? new URL(d.img, location.href).href : '' });
    // hol van meg a rész: a másik oldalon (url) vagy csak a 111movies-on
    const WHERE = new Map();
    const whereIs = (d, s, e) => { const k = `${d.imdbId}:${s}:${e}`; if (!WHERE.has(k)) WHERE.set(k, Handoff.findOther({ title: d.title, orig: d.orig, imdb: d.imdbId, s, e, isFilm: false }).catch(() => null)); return WHERE.get(k); };
    /* ---- A részek címe, tartalma és képe (TMDB, magyarul) ----
       Az évad részei a TMDB-ből jönnek, magyarul. Ahol nincs magyar tartalom, az angolt a Google Fordító fordítja le (jelölve: gépi fordítás);
       ahol a magyar cím csak „1. epizód”, az eredeti cím marad. Kulcs nélkül a részek magyar címe a Wikipédia epizódlistájából jön, tartalom nélkül. */
    const EPI = new Map();
    const PLACE = /^(?:\d+\.?\s*)?(?:epiz[oó]d|r[eé]sz|episode)(?:\s*\d+)?\.?$/i;
    // több szöveg egy kérésben: a sorok közti üres sor a határ; ha a darabszám nem jön ki, egyenként
    async function trAll(texts) {
      const out = new Array(texts.length).fill(''), groups = []; let cur = [], len = 0;
      texts.forEach((t, i) => { if (cur.length && len + t.length > 1500) { groups.push(cur); cur = []; len = 0; } cur.push(i); len += t.length + 2; });
      if (cur.length) groups.push(cur);
      for (const g of groups) {
        const parts = await Media.gtx(g.map(i => texts[i].replace(/\s*\n+\s*/g, ' ')).join('\n\n')).then(r => r.split(/\n\s*\n/)).catch(() => []);
        if (parts.length === g.length) g.forEach((i, j) => { out[i] = parts[j].trim(); });
        else for (const i of g) out[i] = await Media.gtx(texts[i]).catch(() => '');
      }
      return out;
    }
    // { [rész]: { t: cím, o: tartalom, img: kép, mt: gépi fordítás } }
    function seasonInfo(tmdb, n) {
      const k = tmdb + ':' + n; if (EPI.has(k)) return EPI.get(k);
      const cache = get('nf-epinfo', {}) || {}, hit = cache[k];
      if (hit && Date.now() - hit.at < 14 * 864e5) { const p = Promise.resolve(hit.eps); EPI.set(k, p); return p; }
      const pr = (async () => {
        const hu = await Extras.tmdb(`/tv/${tmdb}/season/${n}?language=hu-HU`);
        const eps = {}, need = [];
        (hu.episodes || []).forEach(x => { const t = String(x.name || '').trim(), o = String(x.overview || '').trim();
          eps[x.episode_number] = { t: PLACE.test(t) ? '' : t, o, img: x.still_path ? 'https://image.tmdb.org/t/p/w300' + x.still_path : '', mt: 0 };
          if (!o || PLACE.test(t) || !t) need.push(x.episode_number); });
        if (need.length) {
          const en = await Extras.tmdb(`/tv/${tmdb}/season/${n}?language=en-US`).catch(() => null);
          const by = new Map(((en && en.episodes) || []).map(x => [x.episode_number, x]));
          const todo = [];
          need.forEach(e => { const x = by.get(e), m = eps[e]; if (!x || !m) return;
            if (!m.t && x.name && !PLACE.test(x.name)) m.t = x.name;
            if (!m.o && x.overview) todo.push([e, x.overview]); });
          const tr = todo.length ? await trAll(todo.map(x => x[1])) : [];
          todo.forEach(([e, o], i) => { eps[e].o = tr[i] || o; eps[e].mt = tr[i] ? 1 : 2; }); // 2: angolul maradt
        }
        return eps;
      })().then(eps => { const c = get('nf-epinfo', {}) || {}; c[k] = { at: Date.now(), eps }; const ks = Object.keys(c);
          if (ks.length > 150) ks.sort((a, b) => c[a].at - c[b].at).slice(0, ks.length - 150).forEach(x => delete c[x]); set('nf-epinfo', c); return eps; })
        .catch(() => { EPI.delete(k); return {}; });
      EPI.set(k, pr); return pr;
    }
    async function epInfo(d, n) {
      const ref = await refSeasons(d); if (!ref) return {};
      if (ref.tmdb && Extras.hasKey()) return seasonInfo(ref.tmdb, n);
      const out = {}; Object.entries(ref.titles || {}).forEach(([k, t]) => { const [s, e] = k.split(':'); if (+s === n) out[e] = { t, o: '', img: '' }; });
      return out;
    }
    const EP_CSS = `.nf-ep-o{display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;margin:6px 0 0;font:400 13px/1.45 Inter,system-ui,sans-serif;color:#bcbcbc}
.nf-ep-o i{font-style:normal;color:#7d7d7d}`;
    let epCss = false;
    // a lista sorai (li[data-ep]): cím, tartalom, kép
    function decorate(list, d, n, live) {
      if (!epCss) { epCss = true; const st = document.createElement('style'); st.textContent = EP_CSS; (document.head || document.documentElement).append(st); }
      epInfo(d, n).then(info => {
        if (!live()) return;
        list.querySelectorAll('li[data-ep]').forEach(li => {
          const e = +li.dataset.ep, x = info[e]; if (!x || li.dataset.dec) return; li.dataset.dec = '1';
          const t = li.querySelector('.nf-ep-t'), sub = li.querySelector('.nf-ep-s');
          if (x.t && t) t.textContent = `${e === 0 ? 'Különkiadás' : e + '.'} ${x.t}`;
          if (x.o && sub) { const p = document.createElement('p'); p.className = 'nf-ep-o'; p.title = x.o; p.textContent = x.o;
            if (x.mt) p.append(Object.assign(document.createElement('i'), { textContent: x.mt === 1 ? ' · gépi fordítás' : ' · angolul' })); sub.after(p); }
          const th = li.querySelector('.nf-ep-th');
          if (x.img && th) { let im = th.querySelector('img'); if (!im) { im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; th.prepend(im); }
            im.style.objectPosition = 'center'; im.src = x.img; }
        });
      }).catch(() => {});
    }
    const GAP_CSS = `.nf-epi.nf-miss .nf-ep-th img{filter:grayscale(1) brightness(.55)}.nf-epi.nf-miss .nf-ep-t{color:#bdbdbd}
.nf-ep-badge.nf-gap{background:#3a3a3a;color:#ddd}.nf-ep-badge.nf-gap.nf-o{background:#2b6de5;color:#fff}.nf-ep-badge.nf-gap.nf-x{background:#5b5b5b;color:#fff}`;
    let gapCss = false;
    const PLAY_SVG = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>';
    // az évadválasztóba az itt nem szereplő évadok („máshol”)
    function addSeasons(sel, d, onAdd) {
      refSeasons(d).then(ref => {
        if (!ref || !sel.isConnected) return;
        const have = new Set(d.seasons.map(x => x.n)); let n = 0;
        // az oldal „évadai” közül azok, amik a sorozatban nincsenek (pl. a JobbMintATv X-akták 19. évada: a két film)
        [...sel.options].forEach(o => { if (!o.dataset.gap && offRef(ref, +o.value)) o.textContent = `${o.value}. évad · egyéb feltöltés`; });
        ref.seasons.filter(x => !have.has(x.n)).forEach(x => {
          const o = new Option(`${x.n}. évad · máshol`, x.n); o.dataset.gap = '1';
          const after = [...sel.options].find(p => +p.value > x.n); sel.insertBefore(o, after || null); n++;
        });
        if (n && onAdd) onAdd(n);
      });
    }
    // a sorozatban nincs ilyen évad (a Wikipédia-listánál csak az utolsó utáni számít, mert az évadok felismerése ott bizonytalanabb)
    const offRef = (ref, n) => !!(ref && ref.seasons.length && !ref.seasons.some(x => x.n === n) && (ref.src === 'TMDB' || n > Math.max(...ref.seasons.map(x => x.n))));
    // n. évad: a hiányzó részek beillesztése a lista sorai közé (a sorok data-ep = a rész sorszáma)
    function addGaps(list, d, n, img) {
      if (!gapCss) { gapCss = true; const st = document.createElement('style'); st.textContent = GAP_CSS; (document.head || document.documentElement).append(st); }
      const gen = (list._gapGen = (list._gapGen || 0) + 1), live = () => list.isConnected && list._gapGen === gen;
      decorate(list, d, n, live);
      const empty = () => { if (!list.querySelector('.nf-epi')) list.replaceChildren(Object.assign(document.createElement('li'), { className: 'nf-eps-empty', textContent: 'Ehhez az évadhoz nem találtam részeket.' })); };
      return refSeasons(d).then(async ref => {
        if (!live()) return;
        const se = ref && ref.seasons.find(x => x.n === n);
        if (offRef(ref, n) && list.querySelector('.nf-epi') && !list.querySelector('.nf-off')) {
          const note = document.createElement('li'); note.className = 'nf-eps-empty nf-off';
          note.textContent = `A ${ref.src} szerint a sorozatnak ${ref.seasons.length} évada van, ${n}. évada nincs. Ide az oldal feltöltője valószínűleg filmeket vagy más évadok részeit tette, más számozással.`;
          list.prepend(note);
        }
        const have = new Set([...list.querySelectorAll('[data-ep]')].map(x => +x.dataset.ep));
        const miss = se ? Array.from({ length: se.eps }, (_, i) => i + 1).filter(e => !have.has(e)) : [];
        if (!miss.length) return empty();
        list.querySelectorAll('.nf-eps-empty').forEach(x => x.remove());
        const it = itemOf(d, ref), prog = progAll(), other = OTHER;
        const rows = miss.map(e => {
          const href = hrefFor(it, n, e), p = prog[href], pg = p && p.dur ? p.t / p.dur : 0;
          const li = document.createElement('li'); li.dataset.ep = e;
          li.innerHTML = `<a class="nf-epi nf-miss" href="${esc(href)}"><span class="nf-ep-n">${e}</span><div class="nf-ep-th">${img ? `<img alt="" loading="lazy" src="${esc(img)}">` : ''}${pg > 0 ? `<span class="nf-prog"><i style="width:${Math.min(100, pg * 100).toFixed(1)}%"></i></span>` : ''}<span>${PLAY_SVG}</span></div>
            <div><div class="nf-ep-t">${e}. rész</div><div class="nf-ep-s">${esc(d.title)} · ${n}. évad · nincs fent ezen az oldalon</div></div><span class="nf-ep-badge nf-gap">KERESÉS…</span></a>`;
          const a = li.firstChild, badge = a.lastChild, sub = a.querySelector('.nf-ep-s');
          let done = null;
          const settle = o => { done = o || 0; if (o && o.url) { a.href = o.url; badge.textContent = other.toUpperCase(); badge.classList.add('nf-x'); sub.textContent = `${d.title} · ${n}. évad · a ${other}-n`; }
            else { a.href = href; badge.textContent = 'EREDETI NYELVEN'; badge.classList.add('nf-o'); sub.textContent = `${d.title} · ${n}. évad · eredeti nyelven, online forrásból`; } };
          a.addEventListener('click', ev => {
            if (done && done.url) return; // a másik oldal része: sima hivatkozás
            ev.preventDefault();
            if (done === 0) return open(it, n, e);
            badge.textContent = 'KERESÉS…';
            whereIs(d, n, e).then(o => { settle(o); if (o && o.url) location.href = o.url; else open(it, n, e); });
          });
          a.setAttribute('aria-label', `${e}. rész, ${n}. évad, nincs fent ezen az oldalon`);
          const after = [...list.children].find(x => x.dataset.ep && +x.dataset.ep > e);
          list.insertBefore(li, after || null);
          return { e, settle };
        });
        decorate(list, d, n, live);
        // a másik oldal ellenőrzése a háttérben, kettesével (évadváltáskor leáll)
        let i = 0;
        const worker = async () => { while (i < rows.length && live()) { const r = rows[i++]; r.settle(await whereIs(d, n, r.e)); } };
        await Promise.all([worker(), worker()]);
      }).catch(() => { if (live()) empty(); });
    }
    if (parse(location.hash)) { const go = () => start(); if (document.body) go(); else document.addEventListener('DOMContentLoaded', go, { once: true }); }
    addEventListener('hashchange', () => { if (parse(location.hash)) start(); else if (started) location.reload(); });
    return { historyEntries, removeHistory, homeSeeds, homeCandidates, known, miniMeta, details, searchBlock, okBlock, okRow, open, lookup, addSeasons, addGaps };
  })();

  // Mindkét oldal ugyanebben a sorrendben és ugyanazokkal az ikonokkal építi fel a lejátszó vezérlőit.
  /* ================= Netflix és Disney+ a keresőben (a saját előfizetéseddel) =================
     A keresőben az itteni találatok alatt megjelenik, mi van meg a Netflixen és a Disney+-on. A kártya a Netflix vagy
     a Disney+ saját oldalán nyílik meg, ezen a lapon: ott fut a lejátszás (DRM-védett, más oldalba nem ágyazható).
     - Netflix: a Tampermonkey a böngésző Netflix-sütijeivel hívja a Netflix webes keresőjét (ugyanazt, amit a netflix.com
       keresője). Ha be vagy lépve a Netflixre ebben a böngészőben, ez magától működik.
     - Disney+: a belépési token a disneyplus.com-ról jön (lásd a hidat a stream-bridge.js-ben). Ha lejárt, elég a
       disneyplus.com-ot megnyitni egy percre.
     Mindkettő kikapcsolható a Beállításokban. */
  const Streaming = (() => {
    // a Netflix keresőjének beépített azonosítója (2026. december); a híd frissíti, ha a Netflix lecseréli
    const NF_QID = '2904779b-8938-46ca-90c9-94a45527e40e', NF_QVER = 102;
    const NF_URL = 'https://www.netflix.com', DP_URL = 'https://www.disneyplus.com';
    const DP_API = 'https://disney.api.edge.bamgrid.com/explore/v1.21/search?query=';
    const DP_IMG = id => `https://disney.images.edge.bamgrid.com/ripcut-delivery/v2/variant/disney/${id}/scale?width=400&aspectRatio=1.78&format=webp`;
    const get = (k, d) => (gmGet ? gmGet(k, d) : d);
    const set = (k, v) => { if (gmSet) gmSet(k, v); };
    const enabled = svc => get(svc === 'nf' ? 'nf-st-netflix' : 'nf-st-disney', true) !== false;
    const fold = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
    const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const req = o => new Promise(resolve => {
      if (typeof GM_xmlhttpRequest !== 'function') return resolve(null);
      GM_xmlhttpRequest({ timeout: 10000, ...o, onload: r => resolve(r), onerror: () => resolve(null), ontimeout: () => resolve(null) });
    });
    const json = r => { try { return JSON.parse(r.responseText); } catch (e) { return null; } };

    /* ---- Netflix ---- */
    // a változók a netflix.com keresőjének kéréséből; a képek mind ugyanazt a 16:9-es dobozképet kérik
    const IMG = ['SportClipStill', 'SportClipStillHighRes', 'PodcastEpisodicStill', 'PodcastEpisodicStillHighRes', 'PodcastEpisodicLogo', 'RankedBoxart',
      'ContinueWatchingBoxart', 'ContinueWatchingBoxartHighRes', 'CharacterCircle', 'Channel', 'ChannelLogo', 'EntryPointBackground', 'EntryPointLogo',
      'EntryPointSectionBackground', 'StandardBoxart', 'CloudGameBoxart', 'MobileGameBoxart', 'StandardBoxartHighRes', 'CloudGameBoxartHighRes', 'MobileGameBoxartHighRes'];
    const BOX = { artworkType: 'SDP', dimension: { width: 342, height: 192 }, features: { enableLockBadgeChecks: true, fallbackStrategy: 'STILL' } };
    const uuid = () => (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => { const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); });
    function nfVars(term, size = 24) {
      const v = {};
      IMG.forEach(k => { v['imageParamsFor' + k] = BOX; });
      return Object.assign(v, { enableTheming: false, includeSearchDestinationCards: false, fetchHighResCards: false, channelsCardV2Enabled: false,
        loceEnabled: true, includeEntryPointSectionBackground: false, eddEnabled: false, searchTerm: term, pageSize: size,
        options: { session: { id: uuid() }, pageCapabilities: { base: { canHandlePlayingCloudGames: false, capabilitiesBySection: { pinotGallery: { base: {
          capabilitiesBySectionTreatment: { pinotStandard: { base: { capabilitiesByEntityTreatment: { pinotStandardBoxshot: { base: { canHandleEntityKinds: ['MOVIE', 'SHOW'] } } }, maxTotalEntities: 300 } } } } } } } } } });
    }
    // a válaszból: [{ svc, id, title, tv, year, img, href, prog }]
    function parseNf(j) {
      const edges = (((j && j.data && j.data.page && j.data.page.sections) || {}).edges || []).map(e => e && e.node).filter(Boolean);
      const gal = edges.find(n => n.__typename === 'PinotGallerySection') || edges.find(n => n.entities && /Gallery/.test(n.__typename || ''));
      const out = [];
      (((gal && gal.entities) || {}).edges || []).forEach(e => {
        const n = e && e.node, u = n && n.unifiedEntity;
        if (!u || !/^(Movie|Show)$/.test(u.__typename) || !(+u.videoId > 0)) return;
        const tv = u.__typename === 'Show', ep = tv ? u.currentEpisode : u, art = n.contextualArtwork && n.contextualArtwork.artwork;
        const pos = +((ep && ep.bookmark) || {}).position || 0, len = +(ep && ep.runtimeSec) || 0;
        const img = art && /^https:\/\/[^/]+\.nflxso\.net\//.test(art.url || '') ? art.url : '';
        out.push({ svc: 'nf', id: String(u.videoId), title: String(n.displayString || ''), tv, year: +u.releaseYear || 0, img,
          sub: tv ? String(u.numSeasonsLabel || '') : (len ? Math.round(len / 60) + ' perc' : ''),
          href: `${NF_URL}/watch/${u.videoId}`, info: `${NF_URL}/title/${u.videoId}`, prog: pos > 60 && len ? Math.min(1, pos / len) : 0 });
      });
      return out;
    }
    // { status: 'ok' | 'login' | 'stale' | 'error', items }
    async function nfSearch(term) {
      const st = get(STREAM_NF, {}) || {};
      const body = { operationName: 'SearchPageQueryResults', variables: nfVars(term), extensions: { persistedQuery: { id: st.qid || NF_QID, version: st.qver || NF_QVER } } };
      const r = await req({ method: 'POST', url: NF_URL + '/graphql', anonymous: false, data: JSON.stringify(body),
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', Referer: NF_URL + '/search' } });
      if (!r) return { status: 'error', items: [] };
      if (r.status === 401 || r.status === 403 || /\/login/.test(r.finalUrl || '')) return { status: 'login', items: [] };
      const j = json(r);
      if (!j) return { status: r.status >= 300 && r.status < 400 ? 'login' : 'error', items: [] };
      const errs = (j.errors || []).map(e => [e.message, e.extensions && (e.extensions.code || e.extensions.errorDetail)].join(' ')).join(' ');
      if (/PERSISTED_QUERY_NOT_FOUND|PersistedQueryNotFound/i.test(errs)) {
        // a híd által tárolt azonosító elavult: a beépítettel még egyszer
        if (st.qid && st.qid !== NF_QID) { set(STREAM_NF, { ...st, qid: '' }); return nfSearch(term); }
        return { status: 'stale', items: [] };
      }
      if (!j.data || !j.data.page) return { status: /auth|login|unauthenticated|UNAUTHORIZED/i.test(errs) ? 'login' : 'error', items: [] };
      return { status: 'ok', items: parseNf(j) };
    }

    /* ---- Disney+ ---- */
    const dpToken = () => { const s = get(STREAM_DP, {}) || {}; return s.tok && s.exp > Date.now() + 60000 ? s.tok : ''; };
    function parseDp(j) {
      const cont = ((j && j.data && j.data.page && j.data.page.containers) || []).find(c => c && Array.isArray(c.items)) || {};
      const out = [];
      (cont.items || []).forEach(it => {
        const v = it && it.visuals, a = it && (it.actions || []).find(x => /^entity-[0-9a-f-]{36}$/.test((x && x.pageId) || ''));
        if (!v || !a || v.isUnavailable) return;
        const m = v.metastringParts || {}, t = (((v.artwork || {}).standard || {}).tile || {});
        const imgId = ((t['1.78'] || t['1.33'] || {}).imageId) || '';
        const year = +((m.releaseYearRange || {}).startYear) || 0, genres = ((m.genres || {}).values || []).slice(0, 2).join(', ');
        // a Disney+ keresője nem mondja meg egyértelműen, film-e vagy sorozat: a kártyán ilyenkor a műfaj áll
        const tv = m.seasonsAvailable || m.episodesAvailable ? true : null;
        out.push({ svc: 'dp', id: a.pageId.slice(7), title: String(v.title || ''), tv, year, img: /^[0-9a-f-]{20,}$/i.test(imgId) ? DP_IMG(imgId) : '',
          sub: genres, href: `${DP_URL}/browse/${a.pageId}`, info: `${DP_URL}/browse/${a.pageId}`, prog: 0 });
      });
      return out;
    }
    async function dpSearch(term) {
      // még soha nem volt nyitva a disneyplus.com: nincs mit jelezni (lehet, hogy nincs is Disney+-előfizetés)
      const tok = dpToken(); if (!tok) return { status: (get(STREAM_DP, {}) || {}).seen ? 'login' : 'none', items: [] };
      const r = await req({ method: 'GET', url: DP_API + encodeURIComponent(term), anonymous: true, headers: { Authorization: 'Bearer ' + tok, Accept: 'application/json' } });
      if (!r) return { status: 'error', items: [] };
      if (r.status === 401 || r.status === 403) { set(STREAM_DP, { ...(get(STREAM_DP, {}) || {}), exp: 0 }); return { status: 'login', items: [] }; }
      const j = json(r); if (!j || !j.data) return { status: 'error', items: [] };
      return { status: 'ok', items: parseDp(j) };
    }

    /* ---- egyezés: a kereső (és a TMDB / Wikipédia szerinti eredeti cím) a találat címével ---- */
    // a Netflix mindig ad ~24 „hasonló” címet is; csak azt mutatjuk, aminek a címe tényleg egyezik
    function matches(items, names) {
      const keys = names.map(fold).filter(k => k.replace(/ /g, '').length >= 2);
      const hit = t => { const f = fold(t); return keys.some(k => f === k || f.startsWith(k + ' ') || (k.length >= 5 && f.includes(k)) || (f.length >= 5 && k.startsWith(f + ' '))); };
      return items.filter(it => hit(it.title));
    }
    const MEM = new Map();
    const memo = (svc, term, fn) => { const k = svc + '|' + fold(term); if (!MEM.has(k)) { const p = fn(term); MEM.set(k, p); p.then(r => { if (r.status !== 'ok') MEM.delete(k); }); } return MEM.get(k); };
    async function find(svc, q, alt) {
      const fn = svc === 'nf' ? nfSearch : dpSearch;
      const terms = [q, ...alt.filter(t => fold(t) !== fold(q))].slice(0, 3);
      const res = await Promise.all(terms.map(t => memo(svc, t, fn)));
      const first = res[0];
      if (first.status !== 'ok') return { status: first.status, items: [] };
      const seen = new Set(), items = [];
      res.forEach(r => matches(r.items, [q, ...alt]).forEach(it => { if (!seen.has(it.id)) { seen.add(it.id); items.push(it); } }));
      return { status: 'ok', items: items.slice(0, 18) };
    }

    /* ---- megjelenítés ---- */
    const CSS = `
.nfs-sec,.nfs-sec *{box-sizing:border-box;float:none!important}
.nfs-sec{margin:30px 0 10px;text-align:left}
.nfs-h{display:flex;align-items:baseline;gap:12px;flex-wrap:wrap;font:800 19px Inter,sans-serif!important;color:#fff!important;margin:0 0 12px!important;padding:0!important;background:none!important;border:0!important}
.nfs-h small{font:500 13px Inter;color:#9a9a9a}
.nfs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:18px 10px;margin-bottom:14px}
.nfs-c{display:block;color:#e5e5e5!important;text-decoration:none!important;border-radius:6px;transition:transform .2s}
.nfs-c:hover,.nfs-c:focus-visible{transform:scale(1.04)}
.nfs-p{position:relative;aspect-ratio:16/9;border-radius:6px;overflow:hidden;background:linear-gradient(145deg,#2c2c2c,#181818);display:flex;align-items:center;justify-content:center;font:800 15px/1.3 Inter;color:#888;text-align:center;padding:10px}
.nfs-p img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.nfs-b{position:absolute;left:6px;top:6px;z-index:2;padding:3px 7px;border-radius:3px;font:800 10px Inter;letter-spacing:.04em;text-transform:uppercase;color:#fff;background:#e50914}
.nfs-b.nfs-dp{background:#0e4bd8}
.nfs-pr{position:absolute;left:0;bottom:0;height:4px;z-index:2;background:#e50914}
.nfs-t{font:700 13px/1.3 Inter;color:#fff;margin:8px 0 2px}
.nfs-m{font:500 12px/1.35 Inter;color:#9a9a9a}
.nfs-note{font:500 13px/1.45 Inter;color:#9a9a9a;margin:0 0 10px}
.nfs-note a,.nfs-more{color:#ddd!important;text-decoration:underline!important}
@media (max-width:640px){.nfs-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:14px 6px}}
`;
    let cssDone = false;
    const css = () => { if (cssDone) return; cssDone = true; const st = document.createElement('style'); st.textContent = CSS; (document.head || document.documentElement).append(st); };
    const NAME = { nf: 'Netflix', dp: 'Disney+' };
    function card(it) {
      const a = document.createElement('a'); a.className = 'nfs-c'; a.href = it.href; a.target = '_self'; a.rel = 'noopener';
      a.addEventListener('click', e => {
        if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented) return;
        e.preventDefault();
        const dest = new URL(it.href);
        if (dest.origin !== (it.svc === 'nf' ? NF_URL : DP_URL)) return;
        const ticket = crypto.randomUUID();
        GM_setValue('nfs-return-v1', {ticket, href: location.href, until: Date.now() + 120000});
        dest.hash = 'nfs-return=' + ticket;
        location.assign(dest.href);
      });
      const meta = [it.year || '', it.tv == null ? '' : it.tv ? 'sorozat' : 'film', it.sub].filter(Boolean).join(' · ');
      a.title = `${it.title} – megnyitás a ${NAME[it.svc]} oldalán`;
      a.setAttribute('aria-label', `${it.title}${meta ? ', ' + meta : ''}, megnyitás a ${NAME[it.svc]} oldalán, ezen a lapon`);
      a.innerHTML = `<div class="nfs-p">${esc(it.title)}<span class="nfs-b${it.svc === 'dp' ? ' nfs-dp' : ''}">${NAME[it.svc]}</span>${it.prog ? `<span class="nfs-pr" style="width:${Math.round(it.prog * 100)}%"></span>` : ''}</div>
        <div class="nfs-t">${esc(it.title)}</div><div class="nfs-m">${esc(meta)}</div>`;
      if (it.img) { const im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.src = it.img; im.onerror = () => im.remove(); a.firstChild.prepend(im); }
      return a;
    }
    const note = (svc, status, q) => {
      const p = document.createElement('p'); p.className = 'nfs-note';
      const site = svc === 'nf' ? `${NF_URL}/` : `${DP_URL}/`;
      const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(text)}</a>`;
      p.innerHTML = status === 'login'
        ? (svc === 'nf' ? `Netflix: nem vagy bejelentkezve ebben a böngészőben. ${link(site, 'Lépj be a netflix.com-on')}, aztán keress újra. (Ha nincs Netflixed, a Beállításokban kikapcsolhatod.)`
          : `Disney+: a belépés lejárt vagy még nincs meg. ${link(site, 'Nyisd meg a disneyplus.com-ot')} bejelentkezve (elég egy percre), aztán keress újra.`)
        : status === 'stale' ? `Netflix: a Netflix frissítette a keresőjét. ${link(`${NF_URL}/search?q=${encodeURIComponent(q)}`, 'Keress rá egyszer a netflix.com-on')}, és a szkript megjegyzi az újat.`
        : `${NAME[svc]}: most nem sikerült a keresés. ${link(svc === 'nf' ? `${NF_URL}/search?q=${encodeURIComponent(q)}` : `${DP_URL}/search?q=${encodeURIComponent(q)}`, 'Keresés közvetlenül az oldalán')}.`;
      return p;
    };
    // a keresőpanelbe: q a keresett szöveg; onFound(n), ha volt egyező cím
    function search(q, onFound) {
      const sec = document.createElement('section'); sec.className = 'nfs-sec'; sec.hidden = true; sec.setAttribute('aria-label', 'Netflix és Disney+');
      const svcs = ['nf', 'dp'].filter(enabled);
      if (!svcs.length || fold(q).replace(/ /g, '').length < 2) return sec;
      css();
      setTimeout(async () => {
        if (!sec.isConnected) return;
        // magyar cím → eredeti cím (TMDB / Wikipédia), mert a Netflix a profil nyelvén adja a címeket
        const cands = await Promise.race([Ext.lookup(q).catch(() => []), new Promise(r => setTimeout(() => r([]), 4000))]);
        const alt = [];
        (cands || []).slice(0, 3).forEach(c => [c.orig, c.title].forEach(t => { if (t && !alt.some(x => fold(x) === fold(t))) alt.push(t); }));
        const results = await Promise.all(svcs.map(s => find(s, q, alt).catch(() => ({ status: 'error', items: [] }))));
        if (!sec.isConnected) return;
        let found = 0;
        svcs.forEach((s, i) => {
          const r = results[i];
          if ((r.status === 'ok' && !r.items.length) || r.status === 'none') return; // nincs egyezés vagy nincs beállítva: nem szól bele
          const h = document.createElement('h3'); h.className = 'nfs-h';
          h.innerHTML = `${s === 'nf' ? 'A Netflixen' : 'A Disney+-on'}${r.items.length ? `<small>${r.items.length} cím · a saját előfizetéseddel, ezen a lapon nyílik</small>` : ''}`;
          sec.append(h);
          if (r.status !== 'ok') { sec.append(note(s, r.status, q)); return; }
          const grid = document.createElement('div'); grid.className = 'nfs-grid';
          r.items.forEach(it => grid.append(card(it)));
          const more = document.createElement('a'); more.className = 'nfs-more'; more.target = '_blank'; more.rel = 'noopener';
          more.href = s === 'nf' ? `${NF_URL}/search?q=${encodeURIComponent(q)}` : `${DP_URL}/search?q=${encodeURIComponent(q)}`;
          more.textContent = `További találatok a ${NAME[s]} oldalán`;
          sec.append(grid, more); found += r.items.length;
        });
        if (!sec.childElementCount) return;
        sec.hidden = false;
        if (found && onFound) onFound(found);
      }, 500);
      return sec;
    }

    /* ---- Beállítások: ki/bekapcsolás és állapot ---- */
    function section(h, sw) {
      const ago = t => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'most' : m < 60 ? `${m} perce` : m < 1440 ? `${Math.round(m / 60)} órája` : `${Math.round(m / 1440)} napja`; };
      const nfState = () => { const s = get(STREAM_NF, {}) || {};
        return s.seen ? `Utoljára a netflix.com-on: ${ago(s.seen)}${s.member === false ? ' (nem volt aktív előfizetés)' : ''}. A keresés a böngésző Netflix-belépésével megy.` : 'A keresés a böngésző Netflix-belépésével megy: ha be vagy lépve a netflix.com-on, nincs más teendő.'; };
      const dpState = () => { const s = get(STREAM_DP, {}) || {};
        if (s.tok && s.exp > Date.now() + 60000) return `Belépés érvényes eddig: ${new Date(s.exp).toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' })}. Ha lejár, nyisd meg a disneyplus.com-ot, és frissül.`;
        return s.seen ? 'A belépés lejárt: nyisd meg a <a href="https://www.disneyplus.com/" target="_blank" rel="noopener">disneyplus.com</a>-ot bejelentkezve, és magától frissül.' : 'Még nincs belépés: nyisd meg egyszer a <a href="https://www.disneyplus.com/" target="_blank" rel="noopener">disneyplus.com</a>-ot bejelentkezve.'; };
      const st = h('div', { class: 'nf-st', role: 'status' });
      const testB = h('button', { type: 'button', class: 'nf-sbtn', text: 'Kapcsolat ellenőrzése' });
      testB.addEventListener('click', async () => {
        testB.disabled = true; st.className = 'nf-st'; st.textContent = 'Ellenőrzés…';
        const TXT = { ok: 'működik', login: 'nincs belépés', none: 'még nem volt nyitva a disneyplus.com', stale: 'a Netflix keresője változott (keress egyszer a netflix.com-on)', error: 'hiba' };
        const [a, b] = await Promise.all([enabled('nf') ? nfSearch('a').catch(() => ({ status: 'error' })) : null, enabled('dp') ? dpSearch('a').catch(() => ({ status: 'error' })) : null]);
        const parts = [a && `Netflix: ${TXT[a.status]}`, b && `Disney+: ${TXT[b.status]}`].filter(Boolean);
        st.className = 'nf-st ' + ([a, b].every(x => !x || x.status === 'ok') ? 'ok' : 'err');
        st.textContent = parts.join(' · ') || 'Mindkettő ki van kapcsolva.';
        testB.disabled = false;
      });
      return h('section', {}, [h('h3', { text: 'Netflix és Disney+' }),
        h('div', { class: 'nf-set-d', style: 'margin:-4px 0 6px', text: 'A keresőben a saját előfizetésed címei is megjelennek. A lejátszás a Netflix vagy a Disney+ oldalán indul ezen a lapon. Ctrl+kattintás: új lap. Alt+P: kép a képben.' }),
        sw('Netflix-találatok', nfState(), enabled('nf'), v => set('nf-st-netflix', v)),
        sw('Disney+-találatok', dpState(), enabled('dp'), v => set('nf-st-disney', v)),
        h('div', { class: 'nf-set-row' }, [st, testB])]);
    }

    return { search, section, nfSearch, dpSearch, parseNf, parseDp, nfVars, matches };
  })();
  const toolbarActions = [
    ['prev', 'Előző rész (P)', 'm14 5-7 7 7 7'],
    ['next', 'Következő rész (N)', 'm10 5 7 7-7 7'],
    ['episodes', 'Részek', 'M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1'],
    ['details', 'Adatlap', 'M3 4h18v16H3zM7 9h10M7 14h6'],
    ['random', 'Véletlen rész', 'M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 4-2 5-5m3-5c1-1 2-2 4-2h3m-3-3 3 3-3 3'],
    ['auto', 'Automatikus lejátszás', 'M5 8a8 8 0 1 1-1 7M2 5v5h5m3-2 6 4-6 4z'],
    ['sleep', 'Alvó mód', 'M20 15a9 9 0 0 1-11-12 9 9 0 1 0 11 12z'],
    ['theater', 'Mozi mód (T)', 'M2 5h20v14H2zM8 9l-3 3 3 3m8-6 3 3-3 3'],
    ['upload', 'Új rész feltöltése', 'M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5'],
  ];
  function toolbarButton(icon, label, action) {
    const b = document.createElement('button');
    b.type = 'button'; b.title = label; b.setAttribute('aria-label', label); b.innerHTML = icon;
    if (action) b.addEventListener('click', action);
    return b;
  }
  function playerToolbar(actions) {
    const bar = document.createElement('div');
    bar.id = 'nf-player-tools'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', 'Lejátszóvezérlők');
    const style = document.createElement('style');
    style.textContent = `
      #nf-player-tools{display:flex;flex-flow:row wrap;align-items:center;gap:6px;max-width:100%}
      #nf-player-tools>button,#nf-player-tools>a{box-sizing:border-box;position:relative;display:inline-flex;align-items:center;justify-content:center;float:none;margin:0;padding:0;width:42px;height:42px;min-width:0;border:0;border-radius:6px;background:#282828;color:#fff;cursor:pointer}
      #nf-player-tools>button:hover,#nf-player-tools>a:hover{background:#444}
      #nf-player-tools>:focus-visible{outline:2px solid white;outline-offset:2px}
      #nf-player-tools>button:disabled{opacity:.4;cursor:default}
      #nf-player-tools>[aria-pressed=true]{box-shadow:inset 0 0 0 2px white}
      #nf-player-tools svg{width:20px;height:20px;pointer-events:none}
      #nf-player-tools [data-count]::after{content:attr(data-count);position:absolute;right:3px;bottom:2px;font:700 11px/1 system-ui}
      #navcont>[data-nf-delegate]{display:none!important}`;
    document.head.append(style);
    for (const [id,label,path] of toolbarActions) {
      const action = actions[id];
      if (action === undefined) continue;
      const icon = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
      let control;
      if (typeof action === 'string' && action) {
        control = document.createElement('a'); control.href = action; control.title = label;
        control.setAttribute('aria-label', label); control.innerHTML = icon;
      } else {
        control = toolbarButton(icon, label, action); control.disabled = !action;
      }
      control.dataset.action = id; bar.append(control);
    }
    return bar;
  }
  const toolbarMedia = {
    btn: toolbarButton,
    mount(list) { document.getElementById('nf-player-tools')?.prepend(...list); },
  };

  const NF = { openSettings: f => Settings.open(f), gear: () => Settings.gear(), extras: Extras, playback: Playback, handoff: Handoff, media: Media, ext: Ext };

  NfUI.start();
  /* ================= Mobil réteg (csak a netflix-style.mobile.user.js-ben) =================
     A tools/build.js teszi a fő szkript /* @mobile-layer *\/ sora helyére. Ugyanaz a felület, telefonra igazítva:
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
    // a lejátszó eszköztárának gombjai: kint marad a prev, next, episodes és cc, ezek a „Továbbiak” lapra kerülnek (a mozi mód telefonon nem kell)
    const SHEET = ['details', 'random', 'auto', 'sleep', 'pip', 'upload'];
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
  if (!HAND) AdBlock.guardTop();
  if (HAND) Handoff.page(HAND);
  else if (SITE === 'filmi') runFilmi(gmGet, gmSet, NF);
  else runJobbMintATv(gmGet, gmSet, NF);

  /* ======================================================================================================
     filmi.hu
     ====================================================================================================== */
  function runFilmi(GM_getValue, GM_setValue, NF) {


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

    const SKIP_AD = CFG.skipPreroll && AdBlock.on('preroll'); // Beállítások → Reklámszűrő

    /* ================= Stílus ================= */
    const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
  :root{--nf-bg:#141414;--nf-s1:#181818;--nf-s2:#222;--nf-s3:#2f2f2f;--nf-line:rgba(255,255,255,.08);
    --nf-tx:#e5e5e5;--nf-mut:#a3a3a3;--nf-red:${CFG.accent};--nf-rad:6px;--nf-head:68px;--nf-pad:4%}
  html,body,#page,#main{background:var(--nf-bg)!important;color:var(--nf-tx)!important}
  html,body{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif!important;-webkit-font-smoothing:antialiased}
  body{padding-top:var(--nf-head)!important;margin:0!important;overflow-x:hidden}
  html.nf-r-home body{padding-top:0!important}
  html.nf-searching body{overflow:hidden!important}
  a,a:hover{color:inherit;text-decoration:none!important}
  ::selection{background:var(--nf-red);color:#fff}
  ::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-track{background:transparent}
  ::-webkit-scrollbar-thumb{background:#3a3a3a;border-radius:10px;border:2px solid var(--nf-bg)}::-webkit-scrollbar-thumb:hover{background:#555}
  :focus-visible{outline:2px solid #fff;outline-offset:2px}
  ${CFG.hideAds && AdBlock.on('banners') ? '.ads,#main>img,#footer .ads,#footer ins,#footer iframe:not([src*="filmi"]){display:none!important}' : ''}
  /* az eredeti tartalom elrejtése, amíg (és ha) a Netflix-nézet felépül */
  html.nf-hide.nf-r-home #main,html.nf-hide.nf-r-search #main,html.nf-hide.nf-r-browse #main>.container-fluid,html.nf-hide.nf-r-browse #main>.container{visibility:hidden}
  html.nf-r-home #main,html.nf-r-search #main{display:none!important}
  html.nf-browse #main>.container-fluid,html.nf-browse #main>.container:not(#nf-keep){display:none!important}
  #header{display:none!important}
  ${SKIP_AD ? '#film-block #ad-box,#film-block #film-loader{display:none!important}#film-block #movie-frame{display:block!important}' : ''}
  .scroll-top{background:var(--nf-s3)!important;border-radius:50%!important}

  /* ---------- Fejléc ---------- */
  #nf-head,#nf-head *{box-sizing:border-box}
  #nf-head{position:fixed;top:0;left:0;right:0;height:var(--nf-head);z-index:1000;display:flex;align-items:center;gap:6px;padding:0 var(--nf-pad);
    background:linear-gradient(180deg,rgba(0,0,0,.8) 10%,rgba(0,0,0,0));transition:background-color .3s,box-shadow .3s}
  #nf-head.nf-solid,html.nf-searching #nf-head{background:rgba(20,20,20,.98);box-shadow:0 2px 16px rgba(0,0,0,.5)}
  .nf-logo{display:flex;align-items:center;margin-right:14px;flex:0 0 auto}
  .nf-logo img{height:34px;width:auto;display:block}
  .nf-logo b{font:900 26px/1 Inter;color:var(--nf-red);letter-spacing:-.03em;text-transform:uppercase}
  .nf-nav{display:flex;gap:4px;align-items:center;margin-right:auto}
  .nf-nav a{font:500 15px Inter;color:#d6d6d6;padding:9px 16px;border-radius:999px;transition:background .2s,color .2s;white-space:nowrap}
  .nf-nav a:hover{background:rgba(255,255,255,.1);color:#fff}
  .nf-nav a[aria-current="page"]{background:rgba(255,255,255,.18);font-weight:700;color:#fff}
  .nf-acc{width:40px;height:40px;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;opacity:.85;flex:0 0 auto}
  .nf-acc:hover{opacity:1;background:rgba(255,255,255,.1)}.nf-acc svg{width:22px;height:22px}
  @media (max-width:980px){.nf-nav a:not([aria-current]){display:none}}

  /* ---------- Netflix-kereső ---------- */
  #nf-search-form{position:relative;display:flex;align-items:center;width:clamp(200px,26vw,380px);height:44px;margin:0 6px;
    border:1px solid rgba(255,255,255,.35);border-radius:999px;background:rgba(0,0,0,.55);transition:border-color .2s,background .2s}
  #nf-search-form:focus-within{border-color:#fff;background:rgba(0,0,0,.85)}
  #nf-search-form>svg{position:absolute;left:14px;width:20px;height:20px;pointer-events:none;color:#fff}
  #nf-search-form #nf-q{all:unset;box-sizing:border-box;width:100%;height:100%;padding:0 42px 0 44px!important;font:500 15px Inter,sans-serif!important;color:#fff!important}
  #nf-search-form #nf-q::placeholder{color:rgba(255,255,255,.55)}
  #nf-search-form #nf-q::-webkit-search-cancel-button{display:none}
  #nf-search-form .nf-clear{position:absolute;right:6px;width:32px;height:32px;border:0;border-radius:50%;background:transparent;color:#fff;cursor:pointer;display:none;align-items:center;justify-content:center}
  #nf-search-form .nf-clear:hover{background:rgba(255,255,255,.12)}
  #nf-search-form.nf-has .nf-clear{display:flex}
  #nf-search-form .nf-clear svg{width:18px;height:18px}
  #nf-search{position:fixed;inset:var(--nf-head) 0 0 0;z-index:900;background:var(--nf-bg);overflow:auto;padding:22px var(--nf-pad) 60px;box-sizing:border-box}
  #nf-search[hidden]{display:none}
  .nf-s-label{font:500 14px Inter;color:rgba(255,255,255,.55);margin:0 0 12px}
  .nf-chips{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px;margin-bottom:26px}
  .nf-chips::-webkit-scrollbar{display:none}
  .nf-chip{flex:0 0 auto;display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 20px;border-radius:8px;border:0;cursor:pointer;
    background:rgba(128,128,128,.2);color:rgba(255,255,255,.85)!important;font:600 15px Inter;white-space:nowrap;transition:background .15s,color .15s}
  .nf-chip:hover{background:rgba(128,128,128,.35);color:#fff!important}
  .nf-chip svg{width:16px;height:16px;opacity:.7}
  .nf-s-status{font:500 14px Inter;color:var(--nf-mut);margin:0 0 14px;min-height:20px}
  .nf-s-status strong{color:#fff}
  .nf-grid,.nf-b-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:30px 10px}
  @media (max-width:640px){.nf-grid,.nf-b-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:18px 6px}}
  .nf-more-btn{display:block;margin:32px auto 0;height:44px;padding:0 28px;border-radius:var(--nf-rad);border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;font:700 15px Inter;cursor:pointer}
  .nf-more-btn:hover{background:rgba(255,255,255,.1)}
  .nf-skel{aspect-ratio:2/3;border-radius:var(--nf-rad);background:linear-gradient(90deg,#1f1f1f 0%,#2a2a2a 50%,#1f1f1f 100%);background-size:200% 100%;animation:nfShim 1.2s infinite}
  @keyframes nfShim{from{background-position:200% 0}to{background-position:-200% 0}}

  /* ---------- Kártya (álló plakát, mint a Netflix kiemelt soraiban) ---------- */
  .nf-card{position:relative;display:block;border-radius:var(--nf-rad);background:var(--nf-s2);overflow:hidden;aspect-ratio:2/3;
    transition:transform .3s cubic-bezier(.2,.8,.2,1) .15s,box-shadow .3s .15s,filter .2s}
  .nf-card img{display:block;width:100%;height:100%;object-fit:cover}
  .nf-card .nf-ct{position:absolute;left:0;right:0;bottom:0;padding:34px 10px 9px;font:700 13px/1.25 Inter;color:#fff;
    background:linear-gradient(0deg,rgba(0,0,0,.92),rgba(0,0,0,0));opacity:0;transform:translateY(6px);transition:opacity .25s,transform .25s}
  .nf-card .nf-ct>span:first-child{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .nf-card .nf-cm{display:flex;flex-wrap:wrap;gap:4px 8px;font:600 11px Inter;color:#ccc;margin-top:4px}
  .nf-card .nf-cm .nf-imdb{color:#f5c518}
  .nf-card:hover .nf-ct,.nf-card:focus-visible .nf-ct,.nf-card.nf-has-prog .nf-ct,.nf-card.nf-noimg .nf-ct{opacity:1;transform:none}
  .nf-card.nf-noimg .nf-ct{top:0;display:flex;flex-direction:column;justify-content:flex-end;background:linear-gradient(160deg,#3a0a0e,#151515)}
  .nf-card:focus-visible{transform:scale(1.1);z-index:20;box-shadow:0 14px 36px rgba(0,0,0,.8)}
  .nf-card:hover{filter:brightness(1.08)}
  .nf-badge-s{position:absolute;left:50%;transform:translateX(-50%);bottom:0;z-index:2;background:var(--nf-red);color:#fff;font:800 10px Inter;letter-spacing:.03em;padding:3px 7px;border-radius:3px 3px 0 0;white-space:nowrap}
  .nf-card.nf-has-badge .nf-ct{padding-bottom:24px}
  .nf-kind{position:absolute;top:6px;left:6px;z-index:2;background:rgba(0,0,0,.72);color:#fff;font:800 9px Inter;letter-spacing:.08em;padding:3px 6px;border-radius:3px}
  .nf-kind b{color:var(--nf-red)}
  .nf-top10{position:absolute;top:0;right:0;z-index:2;background:var(--nf-red);color:#fff;font:900 9px/1 Inter;padding:4px 4px 3px;border-radius:0 0 0 3px;text-align:center}
  .nf-top10 b{display:block;font-size:14px}

  /* ---------- Hero ---------- */
  #nf-hero *{box-sizing:border-box}
  #nf-hero{position:relative;height:clamp(480px,82vh,800px);overflow:hidden;background:#000}
  #nf-hero .nf-hero-bg{position:absolute;inset:0;background-size:cover;background-position:center 22%;opacity:0;transition:opacity 1.1s ease;transform:scale(1.04)}
  #nf-hero .nf-hero-bg.nf-on{opacity:1;animation:nfKen 14s ease-out forwards}
  #nf-hero .nf-hero-bg.nf-blur{filter:blur(28px) saturate(1.3) brightness(.7);transform:scale(1.25);animation:none}
  @keyframes nfKen{from{transform:scale(1.04)}to{transform:scale(1.12)}}
  #nf-hero::after{content:"";position:absolute;inset:0;pointer-events:none;z-index:1;
    background:linear-gradient(0deg,var(--nf-bg) 0%,rgba(20,20,20,0) 30%),linear-gradient(77deg,rgba(0,0,0,.85) 0%,rgba(0,0,0,.45) 38%,rgba(0,0,0,0) 70%)}
  .nf-hero-poster{position:absolute;z-index:1;right:calc(var(--nf-pad) + 70px);top:50%;height:62%;aspect-ratio:2/3;transform:translateY(-55%) rotate(2deg);border-radius:10px;
    background:#111 center/cover no-repeat;box-shadow:0 30px 80px rgba(0,0,0,.7);opacity:0;transition:opacity .8s}
  #nf-hero.nf-blurmode .nf-hero-poster{opacity:1}
  #nf-hero.nf-vid-on .nf-hero-poster{opacity:0}
  @media (max-width:900px){.nf-hero-poster{display:none}}
  .nf-hero-content{position:absolute;z-index:2;left:var(--nf-pad);bottom:30%;max-width:min(580px,90%)}
  .nf-hero-kicker{display:flex;align-items:center;gap:10px;font:700 13px Inter;letter-spacing:.14em;text-transform:uppercase;color:#ddd}
  .nf-badge{background:var(--nf-red);color:#fff;padding:4px 7px;border-radius:3px;font:800 12px Inter;letter-spacing:.04em}
  .nf-hero-title{font:900 clamp(34px,5.2vw,72px)/1.02 Inter,sans-serif!important;letter-spacing:-.03em;margin:14px 0 10px!important;color:#fff!important;text-shadow:0 2px 24px rgba(0,0,0,.5)}
  .nf-hero-meta{display:flex;flex-wrap:wrap;gap:12px;font:600 15px Inter;color:#ddd;min-height:20px}
  .nf-hero-meta .nf-imdb{color:#f5c518}.nf-hero-meta .nf-age{border:1px solid rgba(255,255,255,.5);padding:0 6px;border-radius:3px}
  .nf-hero-desc{font:400 16px/1.55 Inter;color:#e5e5e5;margin:14px 0 0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 1px 8px rgba(0,0,0,.6);max-height:5em;transition:opacity .6s,max-height .8s}
  #nf-hero.nf-vid-on .nf-hero-desc{opacity:0;max-height:0;margin:0;transition:opacity .6s,max-height .8s .2s,margin .8s .2s}
  #nf-hero.nf-vid-on .nf-hero-bg{animation-play-state:paused}
  .nf-hero-actions{display:flex;gap:12px;margin-top:22px;flex-wrap:wrap}
  .nf-btn{display:inline-flex;align-items:center;gap:10px;height:46px;padding:0 26px;border-radius:var(--nf-rad);font:700 17px Inter;cursor:pointer;border:0;transition:transform .15s,background .2s;white-space:nowrap}
  .nf-btn svg{width:22px;height:22px}
  .nf-btn-play{background:#fff;color:#000!important}.nf-btn-play:hover{background:rgba(255,255,255,.78)}
  .nf-btn-ghost{background:rgba(109,109,110,.7);color:#fff!important}.nf-btn-ghost:hover{background:rgba(109,109,110,.45)}
  .nf-btn:active{transform:scale(.97)}
  .nf-hero-dots{position:absolute;z-index:3;right:var(--nf-pad);bottom:34%;display:flex;gap:6px}
  .nf-hero-dots button{width:26px;height:4px;padding:0;border:0;border-radius:2px;background:rgba(255,255,255,.35);cursor:pointer}
  .nf-hero-dots button[aria-current="true"]{background:#fff}
  #nf-hero.nf-hero-inset{margin:4px var(--nf-pad) 2.6vw;border-radius:12px;height:clamp(360px,60vh,620px);box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #nf-hero.nf-hero-inset::after{background:linear-gradient(77deg,rgba(0,0,0,.82) 0%,rgba(0,0,0,.4) 40%,rgba(0,0,0,0) 70%),linear-gradient(0deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,0) 35%)}
  #nf-hero.nf-hero-inset .nf-hero-content{left:44px;bottom:11%}
  #nf-hero.nf-hero-inset .nf-hero-dots{right:32px;bottom:9%}
  #nf-hero.nf-hero-inset .nf-mute{right:32px;bottom:calc(9% + 22px)}
  #nf-hero.nf-hero-inset .nf-hero-title{font-size:clamp(30px,4.2vw,60px)!important}
  #nf-hero.nf-hero-inset .nf-hero-poster{right:110px;height:72%}

  /* ---------- Sorok ---------- */
  #nf-rows{position:relative;z-index:5;margin-top:-14vh;padding-bottom:40px}
  .nf-row{margin:0 0 3vw;--n:8}
  @media (max-width:1600px){.nf-row{--n:7}}@media (max-width:1300px){.nf-row{--n:6}}@media (max-width:1050px){.nf-row{--n:5}}@media (max-width:800px){.nf-row{--n:4}}@media (max-width:520px){.nf-row{--n:3}}
  .nf-row-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:0 var(--nf-pad);margin:0 0 4px;position:relative;z-index:2;pointer-events:none}
  .nf-row-head>*{pointer-events:auto}
  .nf-row-title{font:800 clamp(17px,1.5vw,22px) Inter!important;color:#e5e5e5!important;margin:0!important;letter-spacing:-.01em;display:flex;align-items:baseline;gap:10px}
  .nf-row-title a.nf-more{font:700 13px Inter;color:#54b9c5!important;opacity:0;transform:translateX(-6px);transition:.25s}
  .nf-row:hover .nf-row-title a.nf-more,.nf-row-title a.nf-more:focus-visible{opacity:1;transform:none}
  .nf-tabs{display:flex;gap:6px;flex-wrap:wrap}
  .nf-tab{height:30px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#ccc;font:600 12px Inter;cursor:pointer}
  .nf-tab:hover{border-color:#fff;color:#fff}.nf-tab[aria-pressed="true"]{background:#fff;color:#000;border-color:#fff}
  .nf-row-wrap{position:relative}
  .nf-track{display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;scroll-behavior:smooth;scroll-snap-type:x mandatory;scroll-padding:0 var(--nf-pad);
    padding:34px var(--nf-pad);margin:-26px 0;scrollbar-width:none}
  .nf-track::-webkit-scrollbar{display:none}
  .nf-track>*{flex:0 0 calc((100% - (var(--n) - 1) * 8px) / var(--n));scroll-snap-align:start;min-width:0}
  .nf-arrow{position:absolute;top:8px;bottom:8px;z-index:30;width:calc(var(--nf-pad) - 4px);min-width:36px;border:0;cursor:pointer;color:#fff;
    background:rgba(20,20,20,.6);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s,background .2s}
  .nf-arrow svg{width:30px;height:30px;transition:transform .2s}
  .nf-arrow:hover{background:rgba(20,20,20,.85)}.nf-arrow:hover svg{transform:scale(1.25)}
  .nf-arrow.prev{left:0;border-radius:0 var(--nf-rad) var(--nf-rad) 0}.nf-arrow.next{right:0;border-radius:var(--nf-rad) 0 0 var(--nf-rad)}
  .nf-row:hover .nf-arrow:not([disabled]){opacity:1}.nf-arrow[disabled]{pointer-events:none}
  .nf-row.nf-top{--n:6}
  @media (max-width:1300px){.nf-row.nf-top{--n:5}}@media (max-width:1050px){.nf-row.nf-top{--n:4}}@media (max-width:800px){.nf-row.nf-top{--n:3}}@media (max-width:520px){.nf-row.nf-top{--n:2}}
  .nf-rank-card{position:relative;display:flex;align-items:flex-end}
  .nf-rank{flex:0 0 46%;margin-right:-9%;text-align:right;font:900 clamp(110px,12vw,210px)/.78 Inter;letter-spacing:-.08em;color:var(--nf-bg);
    -webkit-text-stroke:3px #595959;user-select:none;z-index:0}
  .nf-rank-card .nf-card{flex:0 0 58%;z-index:1}
  .nf-genres{display:flex;flex-wrap:wrap;gap:8px;padding:0 var(--nf-pad);margin-top:12px}
  .nf-genres a{height:40px;display:inline-flex;align-items:center;padding:0 18px;border-radius:8px;background:rgba(128,128,128,.2);font:600 14px Inter;color:#e5e5e5;transition:background .15s}
  .nf-genres a:hover{background:var(--nf-red);color:#fff}

  /* ---------- Netflix-adatlap (ablak és lejátszóoldal) ---------- */
  .nf-detail,.nf-detail *{box-sizing:border-box}
  .nf-detail{background:var(--nf-s1);border-radius:10px;overflow:hidden;color:var(--nf-tx);box-shadow:0 10px 50px rgba(0,0,0,.6)}
  .nf-d-hero{position:relative;aspect-ratio:16/8;min-height:300px;background:#000;overflow:hidden}
  .nf-d-bg{position:absolute;inset:0;background:#000 center 20%/cover no-repeat;transition:filter .6s,transform .6s}
  .nf-d-hero.nf-blurmode .nf-d-bg{filter:blur(26px) saturate(1.3) brightness(.65);transform:scale(1.3)}
  .nf-d-poster{position:absolute;z-index:1;right:48px;top:34px;height:62%;aspect-ratio:2/3;border-radius:8px;background:#111 center/cover no-repeat;box-shadow:0 20px 50px rgba(0,0,0,.7);opacity:0;transition:opacity .5s}
  .nf-d-hero.nf-blurmode .nf-d-poster{opacity:1}
  .nf-d-hero::after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(0deg,var(--nf-s1) 0%,rgba(24,24,24,.35) 38%,rgba(0,0,0,0) 65%),linear-gradient(90deg,rgba(0,0,0,.55),rgba(0,0,0,0) 60%)}
  .nf-d-hero-in{position:absolute;z-index:2;left:48px;right:48px;bottom:44px}
  .nf-d-title{font:900 clamp(30px,4.4vw,58px)/1 Inter!important;letter-spacing:-.035em;color:#fff!important;margin:0 0 22px!important;max-width:70%;text-shadow:0 2px 24px rgba(0,0,0,.6)}
  .nf-d-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  .nf-d-actions .nf-btn{height:44px;border-radius:4px;padding:0 24px 0 18px;font-size:16px}
  .nf-iconbtn{width:42px;height:42px;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(42,42,42,.6);color:#fff!important;
    display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:border-color .2s,background .2s;padding:0;flex:0 0 auto}
  .nf-iconbtn:hover{border-color:#fff;background:rgba(255,255,255,.12)}
  .nf-iconbtn svg{width:20px;height:20px}
  .nf-iconbtn.nf-solid-w{background:#fff;border-color:#fff;color:#000!important}.nf-iconbtn.nf-solid-w:hover{background:rgba(255,255,255,.8)}
  .nf-d-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:30px 48px 6px}
  .nf-d-sub{font:800 13px Inter!important;letter-spacing:.14em;text-transform:uppercase;color:var(--nf-mut)!important;margin:0!important}
  .nf-d-head .nf-d-title{font-size:clamp(26px,2.6vw,38px)!important;margin:0!important;max-width:100%;text-shadow:none}
  .nf-d-body{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:16px 40px;padding:6px 48px 32px}
  .nf-d-meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;font:500 16px Inter;color:#bcbcbc;margin-bottom:12px}
  .nf-d-meta .nf-imdb{color:#f5c518;font-weight:700}
  .nf-tag{border:1px solid rgba(255,255,255,.4);border-radius:3px;padding:0 6px;font:600 12px/18px Inter;color:#ddd}
  .nf-d-orig{font:700 18px Inter;color:#fff;margin:4px 0 10px}
  .nf-d-desc{font:400 16px/1.6 Inter;color:#e5e5e5;margin:0}
  .nf-d-right p{font:400 14px/1.5 Inter;color:#ddd;margin:0 0 14px;word-break:break-word}
  .nf-d-right .nf-lbl{color:#777}
  .nf-d-right a{color:#ddd!important;font-weight:600}.nf-d-right a:hover{text-decoration:underline!important}
  .nf-more-cast{color:#fff;cursor:pointer;background:none;border:0;padding:0;font:italic 500 14px Inter}
  .nf-d-eps{padding:8px 48px 40px}
  .nf-d-eps-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:16px;flex-wrap:wrap}
  .nf-d-eps-head h2,.nf-d-eps-head h3{font:800 24px Inter!important;margin:0!important;color:#fff!important}
  .nf-d-select{appearance:none;-webkit-appearance:none;background:#242424 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M7 10l5 5 5-5z'/%3E%3C/svg%3E") no-repeat right 12px center/22px;
    border:1px solid #4d4d4d!important;border-radius:4px!important;color:#fff!important;font:700 18px Inter!important;padding:10px 46px 10px 16px!important;cursor:pointer;min-width:160px}
  .nf-eplist{list-style:none;margin:0;padding:0;border-top:1px solid #404040}
  .nf-epi{display:grid;grid-template-columns:44px 150px minmax(0,1fr) auto;align-items:center;gap:18px;padding:16px;border-bottom:1px solid #404040;border-radius:4px;transition:background .15s}
  .nf-epi:hover,.nf-epi.nf-cur{background:#333}
  .nf-ep-n{font:400 24px Inter;color:#d2d2d2;text-align:center}
  .nf-ep-th{position:relative;aspect-ratio:16/9;border-radius:4px;overflow:hidden;background:#2a2a2a}
  .nf-ep-th img{width:100%;height:100%;object-fit:cover;object-position:center 22%;display:block}
  .nf-ep-th>span:last-child{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s;background:rgba(0,0,0,.35)}
  .nf-ep-th>span:last-child svg{width:34px;height:34px;padding:7px;border:2px solid #fff;border-radius:50%;background:rgba(0,0,0,.5);color:#fff}
  .nf-epi:hover .nf-ep-th>span:last-child,.nf-epi.nf-cur .nf-ep-th>span:last-child{opacity:1}
  .nf-ep-t{font:700 16px Inter;color:#fff}.nf-ep-s{font:500 13px Inter;color:#a3a3a3;margin-top:4px}
  .nf-ep-badge{font:700 11px Inter;color:#fff;background:var(--nf-red);padding:3px 7px;border-radius:3px;white-space:nowrap}
  .nf-ep-badge.nf-now{background:#fff;color:#000}
  .nf-eps-empty{color:var(--nf-mut);font:500 14px Inter;padding:20px 0}
  .nf-d-sim{padding:0 0 30px}
  .nf-d-sim .nf-row{margin:0;--n:6}
  .nf-detail .nf-row{--nf-pad:48px}
  @media (max-width:760px){.nf-detail .nf-row{--nf-pad:20px;--n:3}}
  @media (max-width:760px){.nf-d-body{grid-template-columns:minmax(0,1fr);padding:0 20px 24px}.nf-d-hero-in{left:20px;right:20px;bottom:24px}.nf-d-eps{padding:8px 20px 32px}.nf-d-head{padding:24px 20px 6px}
    .nf-epi{grid-template-columns:110px minmax(0,1fr);gap:12px;padding:12px 8px}.nf-ep-n,.nf-ep-badge{display:none}.nf-d-title{max-width:100%}.nf-d-poster{display:none}}

  /* ---------- Részletek ablak ---------- */
  #nf-modal{position:fixed;inset:0;z-index:1500;background:rgba(0,0,0,.7);overflow-y:auto;padding:32px 16px;display:flex;justify-content:center;align-items:flex-start}
  #nf-modal[hidden]{display:none}
  #nf-modal .nf-detail{width:min(940px,100%);position:relative;animation:nfPop .25s cubic-bezier(.2,.8,.2,1)}
  @keyframes nfPop{from{transform:scale(.94);opacity:0}to{transform:none;opacity:1}}
  #nf-modal .nf-close{position:absolute;top:16px;right:16px;z-index:5;width:40px;height:40px;border-radius:50%;border:0;background:#181818;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}
  #nf-modal .nf-close svg{width:22px;height:22px}
  #nf-modal .nf-loading-box{width:min(940px,100%);aspect-ratio:16/10;border-radius:10px}
  html.nf-modal body{overflow:hidden!important}

  /* ---------- Mini-kártya (ráhúzásra) ---------- */
  #nf-mini,#nf-mini *{box-sizing:border-box}
  #nf-mini{position:fixed;z-index:1200;background:var(--nf-s1);border-radius:8px;overflow:hidden;box-shadow:0 10px 36px rgba(0,0,0,.8);
    transform-origin:center 30%;animation:nfMini .22s cubic-bezier(.2,.8,.2,1)}
  #nf-mini[hidden]{display:none}
  @keyframes nfMini{from{transform:scale(.7);opacity:0}to{transform:none;opacity:1}}
  #nf-mini .nf-mi-img{position:relative;overflow:hidden;display:block;aspect-ratio:16/9;background:#000 center 20%/cover no-repeat;cursor:pointer}
  #nf-mini .nf-mi-img.nf-poster-mode{background-size:cover;background-position:center 18%}
  #nf-mini .nf-mi-body{padding:14px 16px 16px}
  #nf-mini .nf-mi-ctrl{display:flex;gap:8px;align-items:center;margin-bottom:12px}
  #nf-mini .nf-mi-ctrl .nf-iconbtn{width:40px;height:40px}
  #nf-mini .nf-mi-ctrl .nf-mi-x{margin-left:auto}
  #nf-mini .nf-mi-t{font:700 15px Inter;color:#fff;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #nf-mini .nf-mi-m{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font:600 13px Inter;color:#bcbcbc;min-height:20px}
  #nf-mini .nf-mi-m .nf-imdb{color:#f5c518}
  #nf-mini .nf-mi-g{font:500 13px Inter;color:#fff;margin-top:8px;min-height:18px}
  #nf-mini .nf-mi-g i{font-style:normal;color:#646464;margin:0 5px}
  #nf-mini .nf-mi-load{position:absolute;left:0;bottom:0;height:3px;width:30%;background:var(--nf-red);z-index:3;animation:nfLoad 1.1s ease-in-out infinite}
  @keyframes nfLoad{0%{transform:translateX(-100%)}100%{transform:translateX(340%)}}
  #nf-mini .nf-mute{right:10px;bottom:10px;width:34px;height:34px}#nf-mini .nf-mute svg{width:16px;height:16px}

  /* ---------- Lejátszó (videóoldal) ---------- */
  html.nf-r-video #main>.container.mt-4{max-width:min(1280px,94vw)!important;padding:0!important;margin-top:18px!important}
  html.nf-r-video #film-block{border-radius:10px;overflow:hidden;background:#000!important;box-shadow:0 30px 90px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.04)}
  html.nf-built.nf-r-video .movie-datas,html.nf-built.nf-r-video .share_wrp,html.nf-built.nf-r-video .epnav,html.nf-built.nf-r-video .epnav-wrap,
  html.nf-built.nf-r-video .container.mt-4>h3,html.nf-built.nf-r-video .container.mt-4>.row.list,html.nf-built.nf-r-video .container.mt-4>.d-block.row{display:none!important}
  html.nf-built.nf-r-video .container.mt-4 .body>:not(#film-block):not(#nf-titlebar){display:none!important} /* eredeti adatlap, részléptető, megosztás, natív hirdetés */
  #nf-titlebar,#nf-titlebar *{box-sizing:border-box}
  #nf-titlebar{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px 24px;margin:22px 0 18px}
  #nf-titlebar h1{margin:0!important;font:900 clamp(24px,2.8vw,38px)/1.05 Inter!important;letter-spacing:-.025em;color:#fff!important}
  #nf-titlebar .nf-ep{display:flex;gap:8px;align-items:center;margin-top:8px;font:600 15px Inter;color:var(--nf-mut)}
  #nf-titlebar .nf-ep strong{color:#fff;background:var(--nf-s2);padding:3px 9px;border-radius:4px;font-weight:700;white-space:nowrap}
  .nf-pbtns{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  #nf-titlebar select.nf-pbtn option{background:#181818;color:white}
  .nf-pbtn{display:inline-flex;align-items:center;gap:8px;height:42px;padding:0 16px;border-radius:var(--nf-rad);background:rgba(255,255,255,.1);color:#fff!important;font:700 14px Inter;border:0;cursor:pointer;transition:background .15s,transform .1s}
  .nf-pbtn:hover{background:rgba(255,255,255,.2)}.nf-pbtn:active{transform:scale(.96)}
  .nf-pbtn svg{width:20px;height:20px}
  .nf-pbtn.nf-pri{background:#fff;color:#000!important}.nf-pbtn.nf-pri:hover{background:rgba(255,255,255,.8)}
  .nf-pbtn[aria-disabled="true"]{opacity:.35;pointer-events:none}
  .nf-keys{flex-basis:100%;text-align:right;font:500 12px Inter;color:#777;margin-top:-6px}
  .nf-keys kbd{font:700 11px Inter;background:var(--nf-s2);border:1px solid var(--nf-s3);border-bottom-width:2px;border-radius:4px;padding:1px 6px;color:#ccc}
  #nf-vdetail{margin:0 0 56px}
  #nf-vdetail .nf-detail{box-shadow:none}
  html.nf-theater #main>.container.mt-4{max-width:100vw!important;margin-top:0!important}
  html.nf-theater #film-block{border-radius:0;height:calc(100vh - var(--nf-head));padding:0!important;box-shadow:none}
  html.nf-theater #film-block::before{display:none}
  html.nf-theater #nf-titlebar,html.nf-theater #nf-vdetail{width:min(1280px,94vw);margin-left:auto;margin-right:auto}

  /* ---------- Átugrás és következő rész (a lejátszó fölött) ---------- */
  .nf-skip{position:absolute;right:28px;bottom:78px;z-index:30;display:flex;align-items:center;gap:8px;height:46px;padding:0 22px;border-radius:4px;border:2px solid rgba(255,255,255,.85);
    background:rgba(20,20,20,.72);color:#fff;font:700 16px Inter;cursor:pointer;backdrop-filter:blur(4px);box-shadow:0 6px 24px rgba(0,0,0,.5);animation:nfPop .25s}
  .nf-skip:hover,.nf-skip:focus-visible{background:#fff;color:#000;border-color:#fff}
  .nf-skip svg{width:18px;height:18px}
  .nf-skip[hidden],.nf-next[hidden]{display:none}
  .nf-next,.nf-next *{box-sizing:border-box}
  .nf-next{position:absolute;right:28px;bottom:78px;z-index:31;width:min(380px,calc(100% - 56px));padding:18px 18px 16px;border-radius:8px;background:rgba(18,18,18,.94);
    box-shadow:0 14px 44px rgba(0,0,0,.7);backdrop-filter:blur(6px);animation:nfPop .25s;overflow:hidden}
  .nf-next-k{font:700 12px Inter;letter-spacing:.14em;text-transform:uppercase;color:var(--nf-mut)}
  .nf-next-t{font:800 20px/1.2 Inter;color:#fff;margin:6px 0 14px}
  .nf-next-a{display:flex;gap:8px;flex-wrap:wrap}
  .nf-next-bar{position:absolute;left:0;right:0;bottom:0;height:4px;background:rgba(255,255,255,.15)}
  .nf-next-bar i{display:block;height:100%;width:0;background:var(--nf-red)}
  @media (max-width:640px){.nf-skip,.nf-next{right:12px;bottom:60px}.nf-skip{height:40px;padding:0 14px;font-size:14px}}

  /* ---------- Böngésző (Sorozatok / Filmek / műfajok) ---------- */
  #nf-browse,#nf-browse *{box-sizing:border-box}
  #nf-browse{padding:0 0 60px;min-height:70vh}
  .nf-b-body{padding:0 var(--nf-pad)}
  .nf-b-head{position:sticky;top:var(--nf-head);z-index:50;display:flex;align-items:center;gap:14px 20px;flex-wrap:wrap;padding:14px var(--nf-pad) 16px;margin:0;
    background:linear-gradient(180deg,var(--nf-bg) 75%,rgba(20,20,20,0))}
  .nf-b-head h1{font:800 clamp(24px,2.4vw,32px)/1 Inter!important;color:#fff!important;margin:0!important;letter-spacing:-.025em}
  .nf-b-head h1 small{font:600 .55em Inter;color:var(--nf-mut);margin-left:10px;letter-spacing:0}
  .nf-dd{position:relative}
  .nf-dd>button{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 14px 0 16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.35);color:#fff;font:600 14px Inter;cursor:pointer;border-radius:999px}
  .nf-dd>button:hover{background:rgba(255,255,255,.12)}.nf-dd>button[aria-expanded="true"] svg{transform:rotate(180deg)}
  .nf-dd>button svg{width:16px;height:16px}
  .nf-dd-menu{position:absolute;top:calc(100% + 6px);left:0;z-index:60;display:grid;grid-template-columns:repeat(2,minmax(150px,1fr));min-width:320px;max-height:min(62vh,460px);overflow:auto;padding:8px 0;background:#1f1f1f;border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,.7);scrollbar-width:thin}
  .nf-dd-menu[hidden]{display:none}
  .nf-dd-menu a{font:600 14px/1 Inter;color:#e5e5e5;padding:11px 18px}.nf-dd-menu a:hover{background:rgba(255,255,255,.08);color:#fff}
  .nf-dd-menu a[aria-current]{color:#fff;font-weight:800}
  .nf-seg{display:inline-flex;background:rgba(128,128,128,.2);border-radius:999px;padding:3px;gap:2px}
  .nf-seg a{font:600 13px Inter;color:#ccc;padding:7px 14px;border-radius:999px}.nf-seg a:hover{color:#fff}
  .nf-seg a[aria-current]{background:#fff;color:#000}
  .nf-b-filters{display:flex;align-items:center;gap:12px 22px;flex-wrap:wrap;margin:0 0 22px}
  .nf-b-sort{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .nf-b-lbl{font:600 12px Inter;letter-spacing:.1em;text-transform:uppercase;color:var(--nf-mut);margin-right:4px}
  .nf-pill{font:600 13px Inter;color:#ddd;height:32px;display:inline-flex;align-items:center;padding:0 13px;border-radius:999px;border:1px solid rgba(255,255,255,.22);background:transparent;cursor:pointer}
  .nf-pill:hover{border-color:#fff;color:#fff}.nf-pill[aria-current]{background:#fff;border-color:#fff;color:#000}
  .nf-b-imdb{display:flex;align-items:center;gap:10px;font:600 13px Inter;color:#ddd;margin:0}
  .nf-b-imdb input[type=range]{-webkit-appearance:none;appearance:none;width:160px;height:4px;border-radius:2px;background:linear-gradient(90deg,#f5c518 var(--v,0%),#444 var(--v,0%));outline:none;padding:0!important;border:0!important}
  .nf-b-imdb input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;cursor:pointer;box-shadow:0 0 0 3px rgba(0,0,0,.4)}
  .nf-b-imdb input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:0;cursor:pointer}
  .nf-b-imdb output{min-width:38px;font:800 13px Inter;color:#f5c518}
  .nf-b-genres{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 26px}
  .nf-b-genres button{height:34px;display:inline-flex;align-items:center;padding:0 14px;border-radius:8px;border:0;background:rgba(128,128,128,.2);font:600 13px Inter;color:#e5e5e5;cursor:pointer;transition:background .15s,color .15s}
  .nf-b-genres button:hover{background:rgba(128,128,128,.38);color:#fff}
  .nf-b-genres button[aria-pressed="true"]{background:var(--nf-red);color:#fff}
  .nf-b-genres button svg{width:14px;height:14px;margin:0 6px 0 -4px}
  .nf-b-head-r{display:flex;align-items:center;gap:10px;margin-left:auto;flex-wrap:wrap}
  .nf-view a{display:inline-flex;align-items:center;gap:6px}.nf-view svg{width:15px;height:15px}
  @media (max-width:640px){.nf-view span{display:none}}
  .nf-b-rows{padding-top:4px}
  .nf-b-more{display:flex;flex-direction:column;align-items:center;gap:10px;padding:36px 0 0;min-height:60px}
  .nf-b-note{font:500 13px Inter;color:var(--nf-mut)}
  .nf-spin{width:34px;height:34px;border-radius:50%;border:3px solid rgba(255,255,255,.15);border-top-color:var(--nf-red);animation:nfSpin .8s linear infinite}
  @keyframes nfSpin{to{transform:rotate(360deg)}}
  .nf-b-empty{font:500 16px Inter;color:var(--nf-mut);padding:40px 0;grid-column:1/-1}

  /* ---------- Folytatás ---------- */
  .nf-prog{position:absolute;left:8px;right:8px;bottom:7px;height:3px;background:rgba(255,255,255,.35);border-radius:2px;z-index:3;overflow:hidden}
  .nf-prog i{display:block;height:100%;background:var(--nf-red)}
  .nf-card.nf-has-prog .nf-ct{padding-bottom:18px}
  .nf-cw{position:relative;min-width:0}
  .nf-rm{position:absolute;top:8px;right:8px;z-index:25;width:28px;height:28px;border-radius:50%;background:rgba(0,0,0,.7);border:1px solid rgba(255,255,255,.55);color:#fff;
    display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:0;transition:opacity .2s;padding:0}
  .nf-rm svg{width:14px;height:14px}
  .nf-row[aria-label="Saját előzményeim"] .nf-badge-s{background:#2e7d32}.nf-cw:hover .nf-rm,.nf-rm:focus-visible{opacity:1}
  .nf-ep-th .nf-prog{left:6px;right:6px;bottom:6px}

  /* ---------- Előzetesek ---------- */
  .nf-vid{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .9s ease;background:#000;z-index:1}
  .nf-vid.nf-on{opacity:1}
  .nf-vid iframe{position:absolute;top:50%;left:50%;border:0;transform:translate(-50%,-50%)}
  .nf-mute{position:absolute;z-index:4;width:42px;height:42px;border-radius:50%;border:1.5px solid rgba(255,255,255,.7);background:rgba(0,0,0,.35);color:#fff;
    display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;transition:background .2s,border-color .2s}
  .nf-mute:hover{background:rgba(255,255,255,.12);border-color:#fff}.nf-mute svg{width:20px;height:20px}.nf-mute[hidden]{display:none}
  #nf-hero .nf-mute{right:var(--nf-pad);bottom:calc(34% + 22px)}
  .nf-d-hero .nf-mute{right:48px;bottom:48px}
  .nf-d-hero .nf-replay{right:100px}
  #nf-toast,#nf-toast *{box-sizing:border-box}
  #nf-toast{position:fixed;right:20px;bottom:20px;z-index:2000;width:min(380px,calc(100vw - 40px));background:#232323;color:#e5e5e5;border-radius:10px;padding:16px 18px;
    box-shadow:0 12px 40px rgba(0,0,0,.7);font:500 14px/1.5 Inter;animation:nfPop .25s}
  #nf-toast b{color:#fff}#nf-toast .nf-ta{display:flex;gap:8px;margin-top:12px;justify-content:flex-end}
  #nf-toast button{height:36px;padding:0 14px;border-radius:4px;border:0;font:700 14px Inter;cursor:pointer;background:rgba(255,255,255,.12);color:#fff}
  #nf-toast button.nf-pri{background:#fff;color:#000}
  .nf-tmdb{display:flex;align-items:center;gap:12px;margin-top:14px;font:500 12px Inter;color:#808080}
  .nf-tmdb img{height:12px;width:auto}

  /* ---------- Lábléc ---------- */
  #footer{background:#0b0b0b!important;color:#808080!important;border:0!important;padding:36px var(--nf-pad)!important;font:500 13px/1.7 Inter!important}
  #footer a{color:#a3a3a3!important}#footer a:hover{color:#fff!important}
  #footer *{background-color:transparent!important;color:inherit}
  `;
    if (typeof GM_addStyle === 'function') GM_addStyle(CSS + mkFilmCSS);
    else { const s = document.createElement('style'); s.textContent = CSS + mkFilmCSS; (document.head || document.documentElement).appendChild(s); }

    /* ================= Segédek ================= */
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const el = (tag, props = {}, kids = []) => {
      const e = document.createElement(tag);
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
      }
      for (const c of [].concat(kids)) if (c != null) e.append(c);
      return e;
    };
    const ICON = {
      play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L7.5 3.64A1 1 0 0 0 6 4.5z"/></svg>',
      theater: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 9 4.5 12 7 15M17 9l2.5 3-2.5 3"/></svg>',
      search: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
      close: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
      left: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
      right: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
      info: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
      down: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
      check: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
      vol: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
      mute: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>',
      replay: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
      rows: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="5" rx="1"/><rect x="3" y="14" width="18" height="5" rx="1"/></svg>',
      grid: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
      clock: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
      user: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/></svg>',
      list: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01"/></svg>',
    };
    const store = {
      get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    };
    const ss = {
      get(k, d) { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
      set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    };
    const abs = h => { try { return new URL(h, location.origin).href; } catch (e) { return h; } };
    const vidId = h => +((String(h || '').match(/\/video\/(\d+)/) || [])[1] || 0);
    const isVideoHref = h => !!vidId(h);
    const decodeEnt = s => { if (!s || !/&[#\w]+;/.test(s)) return s || ''; const t = document.createElement('textarea'); t.innerHTML = s; return t.value; };
    const uniqBy = (arr, f) => { const seen = new Set(); return arr.filter(x => { const k = f(x); if (!k || seen.has(k)) return false; seen.add(k); return true; }); };
    const GMget = (k, d) => { try { return typeof GM_getValue === 'function' ? GM_getValue(k, d) : store.get(k, d); } catch (e) { return d; } };
    const GMset = (k, v) => { try { if (typeof GM_setValue === 'function') GM_setValue(k, v); else store.set(k, v); } catch (e) {} };

    async function fetchDoc(url, signal) {
      const r = await fetch(url, { credentials: 'same-origin', signal });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return new DOMParser().parseFromString(await r.text(), 'text/html'); // inert: nem futtat szkriptet, nem tölt képet
    }

    // Az oldal kártyája: <div class="card tip"> plakát + <small> évjárat / ★ értékelés / SOROZAT
    function parseCard(c) {
      const a = c.querySelector('a.filename[href], a[href*="/video/"]'); if (!a) return null;
      const href = abs(a.getAttribute('href')); if (!isVideoHref(href)) return null;
      const img = c.querySelector('img');
      const titleA = c.querySelector('.card-title a') || a;
      const it = { id: vidId(href), href, title: (titleA.textContent || titleA.getAttribute('title') || (img && img.alt) || '').replace(/\s+/g, ' ').trim(),
        img: img ? abs(img.getAttribute('data-src') || img.getAttribute('src') || '') : '', year: '', imdb: '', series: false };
      c.querySelectorAll('small').forEach(s => {
        const t = s.textContent.replace(/\s+/g, ' ').trim();
        if (/^(19|20)\d{2}$/.test(t)) it.year = t;
        else if (/^\d{1,2}([.,]\d)?$/.test(t)) it.imdb = t.replace(',', '.');
        else if (/sorozat/i.test(t) || s.querySelector('.mdi-cube-outline')) it.series = true;
      });
      if (!it.series && /\d+\.\s*évad|\d+\.\s*rész/i.test(it.title)) it.series = true;
      return it;
    }
    const parseCards = root => uniqBy([...root.querySelectorAll('.card')].map(parseCard).filter(Boolean), i => i.id);
    const listItems = doc => uniqBy([...doc.querySelectorAll('.row.list .card')].map(parseCard).filter(Boolean), i => i.id);
    const lastPage = doc => [...doc.querySelectorAll('.pagination a[href]')].map(a => +(new URL(a.getAttribute('href'), location.origin).searchParams.get('p') || a.textContent) || 0).reduce((m, x) => Math.max(m, x), 1);

    /* ================= Kártya ================= */
    function card(it) {
      const a = el('a', { class: 'nf-card' + (it.badge ? ' nf-has-badge' : ''), href: it.href, 'aria-label': it.title + (it.sub ? ', ' + it.sub : ''), 'data-play': it.play ? '1' : null });
      const t = el('div', { class: 'nf-ct' }, [el('span', { text: it.title })]);
      if (it.img) {
        const img = el('img', { alt: '', loading: 'lazy', decoding: 'async', src: it.img });
        img.addEventListener('error', () => { img.remove(); a.classList.add('nf-noimg'); }, { once: true });
        a.append(img);
      } else a.classList.add('nf-noimg');
      const meta = [];
      if (it.imdb) meta.push(el('span', { class: 'nf-imdb', text: '★ ' + it.imdb }));
      if (it.year) meta.push(el('span', { text: it.year }));
      if (it.sub) meta.push(el('span', { text: it.sub }));
      if (meta.length) t.append(el('div', { class: 'nf-cm' }, meta));
      a.append(t);
      if (it.series && !it.badge && !it.noKind) a.append(el('span', { class: 'nf-kind', html: '<b>S</b> SOROZAT' }));
      if (it.badge) a.append(el('span', { class: 'nf-badge-s', text: it.badge }));
      if (it.top) a.append(el('span', { class: 'nf-top10', html: 'TOP<b>10</b>' }));
      if (it.progress > 0) { a.classList.add('nf-has-prog'); a.append(el('span', { class: 'nf-prog', 'aria-hidden': 'true' }, [el('i', { style: `width:${Math.min(100, Math.max(3, it.progress * 100)).toFixed(1)}%` })])); }
      return a;
    }

    /* ================= Fejléc + Netflix-kereső ================= */
    function buildHeader() {
      if ($('#nf-head')) return;
      const logoImg = $('#header .nav-brand img');
      const logo = el('a', { class: 'nf-logo', href: '/', 'aria-label': 'filmi.hu – kezdőlap' }, [logoImg ? el('img', { src: logoImg.getAttribute('src'), alt: 'filmi.hu' }) : el('b', { text: 'FILMI' })]);
      const p = P, cid = +((p.match(/^\/(?:category|series)\/(\d+)/) || [])[1] || 0);
      const links = [['Kezdőlap', '/', p === '/' && ROUTE === 'home'],
        ['Sorozatok', '/sorozatok', /^\/(sorozatok|series)/.test(p)],
        ['Filmek', '/online-filmek', /^\/(online-filmek|videos)/.test(p) || (/^\/category/.test(p) && cid !== 39 && cid !== 56) || (p === '/' && Q.has('p'))],
        ['Rajzfilmek', '/category/39', cid === 39]];
      if (XMAS) links.push(['Karácsonyi', '/category/56', cid === 56]);
      const nav = el('nav', { class: 'nf-nav', 'aria-label': 'Fő menü' }, links.map(([t, u, cur]) => el('a', { href: u, 'aria-current': cur ? 'page' : null, text: t })));
      const form = el('form', { id: 'nf-search-form', role: 'search', onsubmit: e => e.preventDefault() });
      form.innerHTML = ICON.search + '<input id="nf-q" type="search" autocomplete="off" spellcheck="false" placeholder="' + (NF.extras.hasKey() ? 'Filmek, sorozatok, szereplők' : 'Filmek, sorozatok') + '" aria-label="Keresés címre, szereplőre vagy rendezőre"><button type="button" class="nf-clear" aria-label="Keresés törlése">' + ICON.close + '</button>';
      const accA = $$('#header a[href*="signin"], #header a[href*="profil"], #header a[href*="logout"]')[0];
      const acc = el('a', { class: 'nf-acc', href: accA ? accA.getAttribute('href') : '/signin/', 'aria-label': 'Fiók', title: 'Fiók', html: ICON.user });
      const head = el('header', { id: 'nf-head' }, [logo, nav, form, NF.gear(), acc]);
      document.body.prepend(head);
      const f = () => head.classList.toggle('nf-solid', scrollY > 30);
      addEventListener('scroll', f, { passive: true }); f();
      Search.init(form);
    }

    const Search = {
      q: '', ctrl: null, timer: null, cache: new Map(), pushed: false, page: 1, pages: 1,
      init(form) {
        this.form = form; this.input = $('#nf-q', form);
        this.panel = el('section', { id: 'nf-search', hidden: '', 'aria-label': 'Keresési találatok' });
        this.panel.innerHTML = '<p class="nf-s-label"></p><div class="nf-chips" role="list"></div><p class="nf-s-status" aria-live="polite"></p><div class="nf-grid"></div>';
        document.body.append(this.panel);
        this.input.addEventListener('input', () => this.onInput());
        this.input.addEventListener('focus', () => { if (!this.input.value.trim()) this.open(); });
        this.input.addEventListener('blur', () => setTimeout(() => {
          if (!this.input.value.trim() && !this.panel.contains(document.activeElement)) this.close(false);
        }, 150));
        this.input.addEventListener('keydown', e => {
          if (e.key === 'Enter') { const c = $('.nf-grid .nf-card', this.panel); if (c) { this.remember(); c.click(); } }
          else if (e.key === 'ArrowDown') { const c = $('.nf-grid .nf-card', this.panel); if (c) { e.preventDefault(); c.focus(); } }
          else if (e.key === 'Escape') { this.close(true); }
        });
        $('.nf-clear', form).addEventListener('click', () => { this.input.value = ''; this.onInput(); this.input.focus(); });
        this.panel.addEventListener('click', e => { if (e.target.closest('.nf-card')) this.remember(); });
        this.panel.addEventListener('keydown', e => this.gridKeys(e));
        addEventListener('keydown', e => {
          const t = e.target;
          if (e.key === '/' && !(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) { e.preventDefault(); this.input.focus(); }
          else if (e.key === 'Escape' && !this.panel.hidden && t !== this.input && !document.documentElement.classList.contains('nf-modal')) this.close(true);
        });
        addEventListener('popstate', () => { if (!this.panel.hidden && !/^#q=/.test(location.hash) && ROUTE !== 'search') this.close(false); });
        const m = location.hash.match(/^#q=(.+)$/);
        if (ROUTE === 'search') { this.input.value = Q.get('search') || ''; this.onInput(true); }
        else if (m) { this.input.value = decodeURIComponent(m[1]); this.onInput(); }
      },
      open() {
        if (!this.panel.hidden) return;
        this.panel.hidden = false; document.documentElement.classList.add('nf-searching');
        if (!this.input.value.trim()) this.renderIdle();
      },
      close(clearInput) {
        if (ROUTE === 'search') { location.href = '/'; return; }
        this.panel.hidden = true; document.documentElement.classList.remove('nf-searching');
        if (this.ctrl) this.ctrl.abort();
        if (clearInput) { this.input.value = ''; this.form.classList.remove('nf-has'); this.input.blur(); }
        if (/^#q=/.test(location.hash)) {
          if (this.pushed) { this.pushed = false; history.back(); }
          else history.replaceState(history.state, '', location.pathname + location.search);
        }
      },
      setHash(q) {
        if (ROUTE === 'search') { history.replaceState(history.state, '', '/?search=' + encodeURIComponent(q)); return; }
        const url = location.pathname + location.search + (q ? '#q=' + encodeURIComponent(q) : '');
        if (q && !this.pushed && !/^#q=/.test(location.hash)) { history.pushState({ nfSearch: 1 }, '', url); this.pushed = true; }
        else history.replaceState(history.state, '', url);
      },
      onInput(now) {
        const q = this.input.value.trim();
        this.form.classList.toggle('nf-has', !!this.input.value);
        clearTimeout(this.timer);
        if (!q) { this.q = ''; if (document.activeElement === this.input || ROUTE === 'search') { this.open(); this.renderIdle(); if (ROUTE !== 'search') this.setHash(''); } else this.close(false); return; }
        this.open(); this.setHash(q);
        if (q.length < 2) { this.renderIdle('Írj legalább 2 karaktert…'); return; }
        this.timer = setTimeout(() => this.run(q), now ? 0 : 280);
      },
      async run(q) {
        if (this.ctrl) this.ctrl.abort();
        const ctrl = this.ctrl = new AbortController();
        this.q = q;
        const grid = $('.nf-grid', this.panel);
        if (!this.cache.has(q)) {
          $('.nf-s-status', this.panel).textContent = 'Keresés…';
          grid.replaceChildren(...Array.from({ length: 14 }, () => el('div', { class: 'nf-skel' })));
        }
        try {
          let data = this.cache.get(q);
          if (!data) {
            const doc = await fetchDoc('/?search=' + encodeURIComponent(q), ctrl.signal);
            const total = +(((doc.querySelector('h1') || {}).textContent || '').match(/(\d[\d\s.]*)\s*találat/) || [0, '0'])[1].replace(/\D/g, '');
            data = { items: listItems(doc), total, pages: lastPage(doc) };
            this.cache.set(q, data);
          }
          if (ctrl.signal.aborted || q !== this.q) return;
          this.render(q, data);
        } catch (e) {
          if (e.name !== 'AbortError') $('.nf-s-status', this.panel).textContent = 'Hiba történt a keresés közben. Próbáld újra.';
        }
      },
      chips(label, list) {
        $('.nf-s-label', this.panel).textContent = label;
        $('.nf-chips', this.panel).replaceChildren(...list);
        $('.nf-s-label', this.panel).hidden = $('.nf-chips', this.panel).hidden = !list.length;
      },
      chipQuery(text, icon) {
        const b = el('button', { type: 'button', class: 'nf-chip', role: 'listitem', onclick: () => { this.input.value = text; this.onInput(true); this.input.focus(); } });
        b.innerHTML = icon || ''; b.append(text);
        return b;
      },
      genreChips(filter) {
        return GENRES.filter(([, n]) => !filter || n.toLowerCase().includes(filter)).slice(0, filter ? 6 : 14)
          .map(([id, n]) => el('a', { class: 'nf-chip', role: 'listitem', href: '/category/' + id, text: n }));
      },
      async renderIdle(msg) {
        $('.nf-pp', this.panel)?.remove(); $('.nfx-sec', this.panel)?.remove(); $('.nf-mk-search', this.panel)?.remove(); $('.nfs-sec', this.panel)?.remove();
        const recent = store.get('nf-recent', []);
        this.chips(recent.length ? 'Legutóbbi keresések és műfajok' : 'Böngéssz műfaj szerint', [...recent.map(t => this.chipQuery(t, ICON.clock)), ...this.genreChips()]);
        $('.nf-s-status', this.panel).textContent = msg || (NF.extras.hasKey() ? 'Kezdj el gépelni – címre, szereplőre vagy rendezőre keresünk. Népszerű most:' : 'Kezdj el gépelni – film vagy sorozat címére keresünk. Népszerű most:');
        const H = await homeData();
        if (this.q || this.input.value.trim().length >= 2) return;
        $('.nf-grid', this.panel).replaceChildren(...(H.popular || []).concat(H.series || []).slice(0, 21).map(card));
      },
      render(q, data) {
        const low = q.toLowerCase();
        this.chips('Műfajok', this.genreChips(low));
        const st = $('.nf-s-status', this.panel), grid = $('.nf-grid', this.panel);
        grid.replaceChildren(); $('.nf-more-btn', this.panel)?.remove();
        this.page = 1; this.pages = data.pages;
        // szereplő / rendező a TMDB alapján (ha van kulcs)
        $('.nf-pp', this.panel)?.remove();
        let ppHit = false;
        if (NF.extras.hasKey()) st.before(NF.extras.peopleBlock(q, { cardW: 160, card,
          findTitle: async t => { const doc = await fetchDoc('/?search=' + encodeURIComponent(t)); return listItems(doc); } },
          () => { if (this.q !== q || data.items.length) return; ppHit = true; st.innerHTML = ''; st.append('Cím szerint nincs találat erre: ', el('strong', { text: '„' + q + '”' })); grid.replaceChildren(); }));
        // ami itt nincs meg: a másik oldalon vagy eredeti nyelven (111movies)
        $('.nfx-sec', this.panel)?.remove(); $('.nf-mk-search', this.panel)?.remove(); $('.nfs-sec', this.panel)?.remove();
        const noLocal = () => { if (this.q !== q || data.items.length) return; ppHit = true; st.innerHTML = ''; st.append('Ezen az oldalon nincs találat erre: ', el('strong', { text: '„' + q + '”' })); grid.replaceChildren(); };
        grid.after(NF.ext.okBlock(q, noLocal));
        grid.after(NF.ext.searchBlock(q, data.items, noLocal));
        grid.after(Streaming.search(q, noLocal));
        grid.after(Mediaklikk.search(q, noLocal));
        if (!data.items.length) {
          st.innerHTML = ''; st.append('Nincs találat erre: ', el('strong', { text: '„' + q + '”' }), ' – ezek is érdekelhetnek:');
          homeData().then(H => { if (this.q === q && !ppHit) grid.replaceChildren(...(H.popular || []).slice(0, 14).map(card)); });
          return;
        }
        st.innerHTML = ''; st.append(el('strong', { text: (data.total || data.items.length).toLocaleString('hu-HU') }), ' találat erre: „' + q + '”');
        grid.append(...data.items.map(card));
        this.moreBtn(q);
      },
      moreBtn(q) {
        $('.nf-more-btn', this.panel)?.remove();
        if (this.page >= this.pages) return;
        const b = el('button', { type: 'button', class: 'nf-more-btn', text: 'További találatok', onclick: async () => {
          b.disabled = true; b.textContent = 'Betöltés…';
          try {
            const doc = await fetchDoc('/?search=' + encodeURIComponent(q) + '&p=' + (this.page + 1));
            if (this.q !== q) return;
            this.page++;
            const have = new Set($$('.nf-grid .nf-card', this.panel).map(c => vidId(c.href)));
            $('.nf-grid', this.panel).append(...listItems(doc).filter(i => !have.has(i.id)).map(card));
            this.moreBtn(q);
          } catch (e) { b.disabled = false; b.textContent = 'Újrapróbálás'; }
        } });
        $('.nf-grid', this.panel).after(b);
      },
      remember() {
        const q = this.input.value.trim(); if (q.length < 2) return;
        store.set('nf-recent', [q, ...store.get('nf-recent', []).filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 8));
      },
      gridKeys(e) {
        const cur = e.target.closest('.nf-grid .nf-card'); if (!cur || !/^Arrow/.test(e.key)) return;
        const cards = $$('.nf-grid .nf-card', this.panel); const i = cards.indexOf(cur);
        const cols = cards.filter(c => c.offsetTop === cards[0].offsetTop).length || 1;
        const j = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols }[e.key];
        e.preventDefault();
        if (j < 0) { this.input.focus(); return; }
        if (cards[j]) cards[j].focus();
      },
    };

    /* ================= Főoldal adatai ================= */
    function parseHome(doc) {
      const H = { popular: [], premier: [], series: [], watching: [], all: [], cats: [] };
      doc.querySelectorAll('#main h2').forEach(h => {
        const title = h.textContent.replace(/\s+/g, ' ').trim();
        if (/kategóri/i.test(title)) { H.cats = uniqBy([...h.parentElement.querySelectorAll('a[href*="/category/"]')].map(a => [a.textContent.replace(/\s+/g, ' ').trim(), a.getAttribute('href')]), x => x[1]); return; }
        let sec = h.parentElement, hops = 0;
        while (sec && sec.querySelectorAll('.card').length < 2 && hops < 5) { sec = sec.parentElement; hops++; }
        if (!sec) return;
        const items = parseCards(sec);
        if (/legnépszerűbb/i.test(title)) H.popular = items;
        else if (/premier/i.test(title)) H.premier = items;
        else if (/sorozat/i.test(title)) H.series = items.map(i => ({ ...i, series: true }));
        else if (/online nézik|nézik/i.test(title)) H.watching = items;
      });
      H.all = listItems(doc);
      return H;
    }
    let HOME_P = null;
    function homeData() {
      if (HOME_P) return HOME_P;
      if (ROUTE === 'home') { const H = parseHome(document); ss.set('nf-home', H); return (HOME_P = Promise.resolve(H)); }
      const c = ss.get('nf-home', null);
      if (c) return (HOME_P = Promise.resolve(c));
      return (HOME_P = fetchDoc('/').then(d => { const H = parseHome(d); ss.set('nf-home', H); return H; }).catch(() => ({ popular: [], premier: [], series: [], watching: [], all: [], cats: [] })));
    }

    /* ================= Sorok ================= */
    function row({ title, more, items, top, tabs, render }) {
      const sec = el('section', { class: 'nf-row' + (top ? ' nf-top' : ''), 'aria-label': title });
      const h = el('h2', { class: 'nf-row-title' }, [title]);
      if (more) h.append(el('a', { class: 'nf-more', href: more, text: 'Összes ›' }));
      const head = el('div', { class: 'nf-row-head' }, [h]);
      if (tabs) head.append(tabs);
      const track = el('div', { class: 'nf-track' });
      const prev = el('button', { type: 'button', class: 'nf-arrow prev', 'aria-label': 'Előző', html: ICON.left, disabled: '' });
      const next = el('button', { type: 'button', class: 'nf-arrow next', 'aria-label': 'Következő', html: ICON.right });
      const upd = () => { prev.disabled = track.scrollLeft < 8; next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8; };
      prev.addEventListener('click', () => track.scrollBy({ left: -track.clientWidth * 0.9 }));
      next.addEventListener('click', () => track.scrollBy({ left: track.clientWidth * 0.9 }));
      track.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
      sec.fill = list => { track.replaceChildren(...list.map(render || ((it, i) => top ? rankCard(it, i) : card(it)))); track.scrollLeft = 0; requestAnimationFrame(upd); };
      sec.track = track;
      sec.append(head, el('div', { class: 'nf-row-wrap' }, [prev, track, next]));
      sec.fill(items || []);
      return sec;
    }
    function rankCard(it, i) {
      return el('div', { class: 'nf-rank-card' }, [el('span', { class: 'nf-rank', 'aria-hidden': 'true', text: String(i + 1) }), card({ ...it, top: i < 10, noKind: true })]);
    }
    // A sor akkor tölt be, amikor a közelébe görgetsz
    function lazyRow(def) {
      const sec = row({ title: def.title, more: def.more, items: [], top: def.top });
      sec.track.replaceChildren(...Array.from({ length: 8 }, () => el('div', { class: 'nf-skel' })));
      const io = new IntersectionObserver(async en => {
        if (!en[0].isIntersecting) return; io.disconnect();
        try {
          const items = await def.load();
          if (!items.length) { sec.remove(); return; }
          sec.fill(def.top ? items.slice(0, 10) : items.slice(0, 30));
        } catch (e) { sec.remove(); }
      }, { rootMargin: '600px 0px' });
      io.observe(sec);
      return sec;
    }
    const PCACHE = new Map();
    function pageItems(url) {
      if (!PCACHE.has(url)) {
        const c = ss.get('nfp:' + url, null);
        PCACHE.set(url, c ? Promise.resolve(c) : fetchDoc(url).then(doc => { const r = { items: listItems(doc), last: lastPage(doc) }; ss.set('nfp:' + url, r); return r; }));
        PCACHE.get(url).catch(() => PCACHE.delete(url));
      }
      return PCACHE.get(url);
    }
    const catURL = (series, id, p = 1) => `/${series ? 'series' : 'category'}/${id}` + (p > 1 ? '?p=' + p : '');
    const genreOrder = () => XMAS ? GENRES : [...GENRES.slice(1), GENRES[0]];

    function buildHome() {
      if (ROUTE !== 'home' || $('#nf-rows')) return false;
      const H = parseHome(document); ss.set('nf-home', H); HOME_P = Promise.resolve(H);
      if (!H.popular.length && !H.all.length) return false;
      const wrap = el('div', { id: 'nf-rows' });
      Watch.personalRows('all').forEach(r => wrap.append(r));
      wrap.append(Library.row(row));
      NF.extras.homeRows(ADAPTER).forEach(r => wrap.append(r));
      wrap.append(Mediaklikk.homeRow(row));
      if (H.popular.length) wrap.append(row({ title: 'Top 10 – most a legnépszerűbb', items: H.popular.slice(0, 10), top: true }));
      if (H.premier.length) wrap.append(row({ title: 'Premier filmek és sorozatok', more: '/?p=1', items: H.premier }));
      if (H.series.length) wrap.append(row({ title: 'Népszerű sorozatok', more: '/sorozatok', items: H.series }));
      if (XMAS) wrap.append(lazyRow({ title: 'Karácsonyi hangulat', more: '/category/56', load: () => pageItems('/category/56').then(r => r.items) }));
      wrap.append(lazyRow({ title: 'Friss feltöltések', more: '/online-filmek', load: () => pageItems('/online-filmek').then(r => r.items.map(i => ({ ...i, badge: 'ÚJ' }))) }));
      if (H.watching.length) wrap.append(row({ title: 'Mások most ezt nézik', items: H.watching }));
      wrap.append(lazyRow({ title: 'Új sorozatrészek', more: '/sorozatok', load: () => pageItems('/sorozatok').then(r => r.items.map(i => ({ ...i, series: true }))) }));
      genreOrder().filter(([id]) => id !== 56).slice(0, 12).forEach(([id, n]) => wrap.append(lazyRow({ title: n, more: catURL(false, id), load: () => pageItems(catURL(false, id)).then(r => r.items) })));
      if (H.all.length) wrap.append(row({ title: 'Teljes filmek magyarul', more: '/?p=1', items: H.all }));
      wrap.append(el('section', { class: 'nf-row', 'aria-label': 'Műfajok' }, [el('div', { class: 'nf-row-head' }, [el('h2', { class: 'nf-row-title', text: 'Műfajok' })]),
        el('div', { class: 'nf-genres' }, genreOrder().map(([id, n]) => el('a', { href: catURL(false, id), text: n })))]));
      $('#main').before(wrap);
      if (CFG.hero && H.popular.length) wrap.before(createHero(H.popular.slice(0, CFG.heroCount).map(i => ({ ...i, row: 'Most népszerű' }))));
      else wrap.style.marginTop = 'calc(var(--nf-head) + 10px)';
      return true;
    }

    /* ================= Hero ================= */
    function createHero(items, { badge = i => `TOP ${i + 1}`, inset = false } = {}) {
      const hero = el('section', { id: 'nf-hero', class: inset ? 'nf-hero-inset' : null, 'aria-label': 'Kiemelt' });
      hero.innerHTML = `<div class="nf-hero-bg"></div><div class="nf-hero-bg"></div><div class="nf-hero-poster"></div>
        <div class="nf-hero-content"><div class="nf-hero-kicker"><span class="nf-badge"></span><span class="nf-row-k"></span></div>
        <h1 class="nf-hero-title"></h1><div class="nf-hero-meta"></div><p class="nf-hero-desc"></p>
        <div class="nf-hero-actions"><a class="nf-btn nf-btn-play">${ICON.play}Lejátszás</a><button type="button" class="nf-btn nf-btn-ghost nf-hero-info">${ICON.info}Részletek</button></div></div>
        <div class="nf-hero-dots" role="group" aria-label="Kiemelt elemek"></div>`;
      const bgs = $$('.nf-hero-bg', hero), dots = $('.nf-hero-dots', hero), poster = $('.nf-hero-poster', hero);
      items.forEach((it, i) => dots.append(el('button', { type: 'button', 'aria-label': `${i + 1}. kiemelt: ${it.title}`, onclick: () => { show(i); restart(); } })));
      let cur = -1, layer = 0, timer = null, paused = false, vidT = null, heroVisible = true;
      const muteBtn = Player.muteButton(); muteBtn.hidden = true; hero.append(muteBtn);
      new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; if (!heroVisible && Player.owns(hero)) Player.stop(); }, { threshold: 0.35 }).observe(hero);
      // háttér: TMDB-háttérkép, ha van; különben az álló plakát elmosva + élesen jobb oldalt
      function paint(i, url, blur) {
        const pre = new Image();
        pre.onload = () => {
          if (cur !== i) return;
          const next = bgs[layer ^ 1], prev = bgs[layer];
          next.style.backgroundImage = `url("${pre.src}")`; next.classList.toggle('nf-blur', !!blur);
          next.classList.add('nf-on'); prev.classList.remove('nf-on'); layer ^= 1;
          hero.classList.toggle('nf-blurmode', !!blur);
        };
        pre.src = url;
      }
      function heroTrailer(i, k) {
        if (!k || !Trailer.auto()) return;
        clearTimeout(vidT);
        vidT = setTimeout(() => {
          if (cur !== i || !heroVisible || document.hidden || document.documentElement.classList.contains('nf-modal') || Player.busyElsewhere(hero)) return;
          Player.mount(hero, k, {
            onStart: () => { hero.classList.add('nf-vid-on'); muteBtn.hidden = false; },
            onEnd: () => { hero.classList.remove('nf-vid-on'); muteBtn.hidden = true; show((cur + 1) % items.length); restart(); },
            onStop: () => { hero.classList.remove('nf-vid-on'); muteBtn.hidden = true; },
          });
        }, CFG.trailerDelay);
      }
      function show(i) {
        clearTimeout(vidT); if (Player.owns(hero)) Player.stop();
        cur = i; const it = items[i];
        poster.style.backgroundImage = it.img ? `url("${it.img}")` : '';
        $('.nf-badge', hero).textContent = badge(i); $('.nf-row-k', hero).textContent = it.row || '';
        $('.nf-hero-title', hero).textContent = it.title; $('.nf-btn-play', hero).href = it.href;
        const m = $('.nf-hero-meta', hero); m.replaceChildren();
        [[it.imdb && 'IMDb ' + it.imdb, 'nf-imdb'], [it.year], [it.series ? 'Sorozat' : '']].forEach(([t, c]) => { if (t) m.append(el('span', { class: c, text: t })); });
        $('.nf-hero-desc', hero).textContent = '';
        $$('button', dots).forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false'));
        const tm = Trailer.cached(it.imdbId);
        if (tm && tm.bd) paint(i, TMDB_IMG(tm.bd)); else if (it.img) paint(i, it.img, true);
        loadDetails(it.href).then(async d => {
          if (cur !== i || !d) return;
          fill(d);
          if (!d.imdbId) return;
          const meta = await Trailer.meta(d.imdbId);
          if (cur !== i || !meta) return;
          if (meta.bd && !(tm && tm.bd)) paint(i, TMDB_IMG(meta.bd));
          heroTrailer(i, meta.k);
        });
      }
      function fill(d) {
        const r = Watch.resume(d); $('.nf-btn-play', hero).href = r ? r.href : d.play;
        if (r) $('.nf-btn-play', hero).lastChild.textContent = r.e ? 'Folytatás' : 'Folytatás';
        else $('.nf-btn-play', hero).lastChild.textContent = 'Lejátszás';
        const m = $('.nf-hero-meta', hero); m.replaceChildren();
        [[d.imdb && 'IMDb ' + d.imdb, 'nf-imdb'], [d.year], [d.age && d.age + '+', 'nf-age'], [!d.isFilm && d.seasons.length ? d.seasons.length + ' évad' : ''], [d.cats.slice(0, 2).map(c => cap(c.name)).join(' · ')]]
          .forEach(([t, c]) => { if (t) m.append(el('span', { class: c, text: t })); });
        $('.nf-hero-desc', hero).textContent = d.desc || '';
        if (!d.isFilm) $('.nf-hero-title', hero).textContent = d.title;
      }
      function restart() { clearInterval(timer); timer = setInterval(() => { if (!paused && !document.hidden && !hero.classList.contains('nf-vid-on')) show((cur + 1) % items.length); }, CFG.heroInterval); }
      hero.addEventListener('mouseenter', () => paused = true); hero.addEventListener('mouseleave', () => paused = false);
      $('.nf-hero-info', hero).addEventListener('click', () => Modal.open(items[cur].href));
      show(0); restart();
      return hero;
    }

    /* ================= Adatlap: beolvasás a /video/ID oldalról ================= */
    function parseDetails(doc, url) {
      const md = doc.querySelector('.movie-datas'); if (!md) return null;
      const feat = md.querySelector('.features') || md;
      const lds = [...doc.querySelectorAll('script[type="application/ld+json"]')].map(s => { try { return JSON.parse(s.textContent); } catch (e) { return null; } }).filter(Boolean)
        .flatMap(j => Array.isArray(j) ? j : (j['@graph'] || [j]));
      const ld = lds.find(j => /^(Movie|TVEpisode|TVSeries)$/.test(j['@type'])) || {};
      const adat = doc.querySelector('#reszekAdat');
      const episodes = adat ? [...adat.querySelectorAll('a[href]')].map(a => {
        const href = abs(a.getAttribute('href'));
        return { id: vidId(href), href, season: parseInt(a.getAttribute('data-e'), 10) || 1, ep: parseInt(a.getAttribute('data-p'), 10) || 0 };
      }).filter(e => e.id) : [];
      const id = vidId(url);
      const txt = feat.textContent.replace(/\s+/g, ' ');
      const pick = re => ((txt.match(re) || [])[1] || '').trim();
      const h1 = (feat.querySelector('h1 span, h1') || {}).textContent || '';
      const isFilm = !episodes.length && ld['@type'] !== 'TVEpisode';
      const panel = doc.querySelector('#reszekPanel');
      const seriesName = (ld.partOfSeries && ld.partOfSeries.name) || (panel && panel.getAttribute('data-sorozat')) || '';
      const clean = s => s.replace(/\s*\d+\.\s*évad\s*\d+\.\s*rész.*$/i, '').replace(/\s*teljes (film|sorozat).*$/i, '').trim();
      const imdbA = feat.querySelector('a[href*="imdb.com/title/"]');
      const posterEl = md.querySelector('img');
      let poster = posterEl ? abs(posterEl.getAttribute('data-src') || posterEl.getAttribute('src') || '') : '';
      if (!poster && ld.image) poster = abs(typeof ld.image === 'string' ? ld.image : (ld.image.url || ''));
      const cur = episodes.find(e => e.id === id) || null;
      const sorted = [...episodes].sort((a, b) => a.season - b.season || a.ep - b.ep);
      const ci = cur ? sorted.indexOf(cur) : -1;
      const navA = cls => { const a = doc.querySelector('.epnav a.' + cls); return a ? abs(a.getAttribute('href')) : ''; };
      const sim = doc.querySelector('.container > .row.list');
      const d = {
        id, url: abs(url).replace(/[?#].*$/, ''), isFilm,
        title: isFilm ? clean(h1) : (seriesName || clean(h1)),
        orig: clean(pick(/Eredeti c[íi]me:\s*(.+?)\s*(?:Kategóriák:|Publikálva:|Korhatár:|IMDB|Szereplők:|$)/i)),
        desc: decodeEnt(ld.description || (doc.querySelector('meta[name="description"]') || {}).content || '').replace(/\s+/g, ' ').trim(),
        year: pick(/Publikálva:\s*(\d{4})/) || ((feat.querySelector('a[href^="/videos/"]') || {}).textContent || '').trim(),
        age: pick(/Korhatár:\s*(\d+)/) || (txt.match(/(\d{1,2})\s*éves/) || [])[1] || '',
        imdb: pick(/IMDB értékelés:\s*([\d.,]+)/i) || (imdbA ? imdbA.textContent.trim() : '') || ((ld.aggregateRating || {}).ratingValue || ''),
        imdbId: imdbA ? ((imdbA.getAttribute('href').match(/tt\d{5,10}/) || [])[0] || '') : '',
        cats: uniqBy([...md.querySelectorAll('.tags a[href]')].map(a => ({ name: a.textContent.replace(/\s+/g, ' ').trim(), href: abs(a.getAttribute('href')), id: +((a.getAttribute('href').match(/\/(?:category|series)\/(\d+)/) || [])[1] || 0) })), c => c.href),
        cast: uniqBy([...md.querySelectorAll('a[href*="/people/"]')].map(a => ({ name: a.textContent.replace(/\s+/g, ' ').trim(), href: abs(a.getAttribute('href')) })), c => c.href),
        img: poster, episodes: sorted,
        seasons: [...new Set(sorted.map(e => e.season))].map(n => ({ n })),
        cur: cur ? { id: cur.id, s: cur.season, e: cur.ep } : null,
        next: navA('epnav-kov') || (ci >= 0 && sorted[ci + 1] ? sorted[ci + 1].href : ''),
        nextEp: ci >= 0 && sorted[ci + 1] ? { s: sorted[ci + 1].season, e: sorted[ci + 1].ep } : null,
        prev: navA('epnav-elozo') || (ci > 0 ? sorted[ci - 1].href : ''),
        similar: sim ? parseCards(sim) : [],
        host: (() => { const f = doc.querySelector('#movie-frame'); try { return f ? new URL(f.getAttribute('data-src') || f.getAttribute('src') || '', location.origin).host : ''; } catch (e) { return ''; } })(),
        src: (() => { const f = doc.querySelector('#movie-frame'); const v = f ? (f.getAttribute('data-src') || f.getAttribute('src') || '') : ''; try { return v ? new URL(v, location.origin).href : ''; } catch (e) { return ''; } })(),
      };
      if (!d.imdbId) d.imdbId = ((doc.documentElement.innerHTML.match(/imdb\.com\/title\/(tt\d{5,10})/) || [])[1]) || '';
      d.slug = sorted.length ? 's' + Math.min(...sorted.map(e => e.id)) : 'f' + id; // sorozat: a legkisebb rész-azonosító; film: a saját azonosító
      d.play = isFilm ? d.url : (sorted[0] ? sorted[0].href : d.url);
      return d;
    }
    const DCACHE = new Map();
    function loadDetails(href) {
      const key = abs(href).replace(/[?#].*$/, '');
      if (DCACHE.has(key)) return DCACHE.get(key);
      const cached = ss.get('nfd1:' + key, null);
      if (cached) { const p = Promise.resolve(cached); DCACHE.set(key, p); return p; }
      const pr = fetchDoc(key).then(doc => {
        const d = parseDetails(doc, key);
        if (d) ss.set('nfd1:' + key, d);
        return d;
      }).catch(() => { DCACHE.delete(key); return null; });
      DCACHE.set(key, pr); return pr;
    }

    /* ================= Adatlap: megjelenítés (Netflix-stílus) ================= */
    function renderDetail(d, { page = false, currentHref = '' } = {}) {
      const root = el('article', { class: 'nf-detail', 'aria-label': d.title });
      const res = Watch.resume(d);
      if (!page) {
        const hero = el('div', { class: 'nf-d-hero nf-blurmode' });
        const bg = el('div', { class: 'nf-d-bg' }), poster = el('div', { class: 'nf-d-poster' });
        if (d.img) { bg.style.backgroundImage = `url("${d.img}")`; poster.style.backgroundImage = `url("${d.img}")`; }
        hero.append(bg, poster);
        const actions = el('div', { class: 'nf-d-actions' }, [res ? el('a', { class: 'nf-btn nf-btn-play', href: res.href, html: ICON.play + res.label })
          : el('a', { class: 'nf-btn nf-btn-play', href: d.play, html: ICON.play + (d.isFilm ? 'Lejátszás' : 'Első rész') })]);
        if (res && !d.isFilm) actions.append(el('a', { class: 'nf-iconbtn', href: d.play, title: 'Elölről (1. rész)', 'aria-label': 'Elölről, első rész', html: ICON.replay }));
        actions.append(Library.detailButton(d));
        hero.append(el('div', { class: 'nf-d-hero-in' }, [el('h2', { class: 'nf-d-title', text: d.title }), actions]));
        root.append(hero);
        if (Trailer.ready() && d.imdbId) {
          const mute = Player.muteButton(); mute.hidden = true;
          const replay = el('button', { type: 'button', class: 'nf-mute nf-replay', hidden: '', 'aria-label': 'Előzetes újrajátszása', title: 'Előzetes', html: ICON.replay });
          hero.append(mute, replay);
          Trailer.meta(d.imdbId).then(m => {
            if (!m || !root.isConnected) return;
            if (m.bd) { const im = new Image(); im.onload = () => { bg.style.backgroundImage = `url("${im.src}")`; hero.classList.remove('nf-blurmode'); }; im.src = TMDB_IMG(m.bd); }
            if (!m.k) return;
            const start = () => {
              if (!root.isConnected) return;
              replay.hidden = true;
              Player.mount(hero, m.k, { onStart: () => { mute.hidden = false; }, onEnd: () => { mute.hidden = true; replay.hidden = false; }, onStop: () => { mute.hidden = true; replay.hidden = false; } });
            };
            replay.addEventListener('click', start);
            if (Trailer.auto()) setTimeout(() => { if (root.isConnected && !Player.busyElsewhere(hero)) start(); else replay.hidden = false; }, 900);
            else replay.hidden = false;
          });
        }
      } else {
        root.append(el('div', { class: 'nf-d-head' }, [el('h2', { class: 'nf-d-sub', text: d.isFilm ? 'A filmről' : 'A sorozatról' }), Library.detailButton(d)]));
      }

      const meta = el('div', { class: 'nf-d-meta' });
      if (d.year) meta.append(el('span', { text: d.year }));
      if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad · ' + (d.episodes.length || d.seasons.reduce((a, x) => a + (x.eps || 0), 0)) + ' rész' }));
      if (d.age) meta.append(el('span', { class: 'nf-tag', text: d.age + '+' }));
      meta.append(el('span', { class: 'nf-tag', text: 'HD' }));
      if (d.imdb) meta.append(el('span', { class: 'nf-imdb', text: 'IMDb ' + d.imdb }));
      const left = el('div', { class: 'nf-d-left' }, [meta]);
      if (d.orig && d.orig.toLowerCase() !== d.title.toLowerCase()) left.append(el('div', { class: 'nf-d-orig', text: d.orig }));
      if (d.desc) left.append(el('p', { class: 'nf-d-desc', text: d.desc }));
      const right = el('div', { class: 'nf-d-right' });
      const linkLine = (label, list, max) => {
        if (!list.length) return;
        const p = el('p', {}, [el('span', { class: 'nf-lbl', text: label + ': ' })]);
        const show = n => { [...p.childNodes].slice(1).forEach(c => c.remove()); list.slice(0, n).forEach((x, i) => { if (i) p.append(', '); p.append(el('a', { href: x.href, text: x.name })); });
          if (list.length > n) { p.append(', '); p.append(el('button', { type: 'button', class: 'nf-more-cast', text: 'továbbiak', onclick: () => show(list.length) })); } };
        show(max || 99); right.append(p);
      };
      linkLine('Szereplők', d.cast, 4);
      linkLine('Műfajok', d.cats.map(c => ({ ...c, name: cap(c.name), href: c.id ? catURL(!d.isFilm, c.id) : c.href })));
      root.append(el('div', { class: 'nf-d-body' }, [left, right]));

      // d.ext: Máshol-cím (src/core/ext.js details): itt nincs rész-lista, az évadok részeit az addGaps tölti a TMDB-ből
      if (!d.isFilm && d.seasons.length && (d.episodes.length || d.ext)) {
        const list = el('ol', { class: 'nf-eplist' });
        const head = el('div', { class: 'nf-d-eps-head' }, [el(page ? 'h2' : 'h3', { text: 'Részek' })]);
        const wSel = Watch.all()[d.slug];
        let start = (d.cur && d.cur.s) || (wSel && wSel.s) || d.seasons[0].n;
        if (!d.seasons.some(x => x.n === start)) start = d.seasons[0].n;
        // az évadválasztó egy évadnál is elkészül (rejtve): a máshol meglévő évadok ebbe kerülnek
        const sel = el('select', { class: 'nf-d-select', 'aria-label': 'Évad választása', hidden: d.seasons.length > 1 ? null : '' }, d.seasons.map(x => el('option', { value: x.n, text: x.n + '. évad', selected: x.n === start ? '' : null })));
        sel.addEventListener('change', () => loadSeason(+sel.value));
        const tag = d.seasons.length > 1 ? null : el('span', { class: 'nf-tag', text: d.seasons[0].n + '. évad' });
        head.append(sel); if (tag) head.append(tag);
        NF.ext.addSeasons(sel, d, () => { sel.hidden = false; if (tag) tag.remove(); });
        const lastEp = d.episodes[d.episodes.length - 1];
        const loadSeason = n => {
          const eps = d.episodes.filter(e => e.season === n);
          if (!eps.length) { list.replaceChildren(el('li', { class: 'nf-eps-empty', text: 'Részek keresése máshol…' })); NF.ext.addGaps(list, d, n, d.img); return; }
          list.replaceChildren(...eps.map(e => {
            const isCur = (currentHref && vidId(currentHref) === e.id) || (!currentHref && wSel && vidId(wSel.href) === e.id);
            const pg = Watch.progressOf(e.href);
            const th = el('div', { class: 'nf-ep-th' }, [d.img ? el('img', { alt: '', loading: 'lazy', src: d.img }) : null, pg > 0 ? el('span', { class: 'nf-prog' }, [el('i', { style: `width:${Math.min(100, pg * 100).toFixed(1)}%` })]) : null, el('span', { html: ICON.play })]);
            return el('li', { 'data-ep': e.ep }, [el('a', { class: 'nf-epi' + (isCur ? ' nf-cur' : ''), href: e.href, 'aria-current': isCur ? 'true' : null }, [
              el('span', { class: 'nf-ep-n', text: String(e.ep) }), th,
              el('div', {}, [el('div', { class: 'nf-ep-t', text: e.ep === 0 ? 'Különkiadás' : `${e.ep}. rész` }), el('div', { class: 'nf-ep-s', text: `${d.title} · ${n}. évad` + (pg > 0.97 ? ' · megnézve' : '') })]),
              isCur && currentHref ? el('span', { class: 'nf-ep-badge nf-now', text: 'MOST NÉZED' }) : (e === lastEp ? el('span', { class: 'nf-ep-badge', text: 'LEGÚJABB' }) : el('span')),
            ])]);
          }));
          NF.ext.addGaps(list, d, n, d.img);
        };
        root.append(el('section', { class: 'nf-d-eps', id: page ? 'nf-eps' : null }, [head, list]));
        loadSeason(start);
      }
      const X = NF.extras.forDetail(ADAPTER, d);
      root.append(X.cast);
      if (d.similar && d.similar.length) {
        root.append(el('div', { class: 'nf-d-sim' }, [row({ title: d.isFilm ? 'Hasonló filmek' : 'Hasonló sorozatok', items: d.similar.slice(0, 18) })]));
      }
      root.append(X.after);
      return root;
    }
    // Az ajánlónak (közös modul) szükséges oldalspecifikus függvények
    const ADAPTER = {
      site: 'filmi',
      row: ({ title, items }) => row({ title, items }),
      categoryItems: (c, ctx) => c && c.id ? pageItems(catURL(!!ctx && ctx.isFilm === false, c.id)).then(r => r.items) : Promise.resolve([]),
      personItems: c => c && c.href ? pageItems(new URL(c.href, location.origin).pathname).then(r => r.items) : Promise.resolve([]),
      watchAll: () => Watch.all(),
      detailsFor: w => loadDetails(w.href),
      similarOf: d => Promise.resolve(d.similar || []),
      siteFields: d => [['Eredeti cím', d.orig && d.orig.toLowerCase() !== d.title.toLowerCase() ? d.orig : ''], ['Műfajok', d.cats.map(c => ({ name: cap(c.name), href: c.id ? catURL(!d.isFilm, c.id) : c.href }))],
        ['Korhatár', d.age ? d.age + ' év' : ''], ['IMDb', d.imdb ? d.imdb + ' / 10' : ''], ['Évjárat (filmi.hu)', d.year]],
    };

    /* ================= Részletek ablak ================= */
    const Modal = {
      box: null, pushed: false, ctrl: 0, last: null,
      ensure() {
        if (this.box) return;
        this.box = el('div', { id: 'nf-modal', hidden: '', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Részletek' });
        this.box.addEventListener('click', e => { if (e.target === this.box) this.close(); });
        this.box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } });
        document.body.append(this.box);
        addEventListener('popstate', () => { if (!this.box.hidden && location.hash !== '#reszletek') this.close(true); });
      },
      async open(href) {
        this.ensure(); Mini.hide(); Player.stop();
        const id = ++this.ctrl; this.last = document.activeElement;
        this.box.replaceChildren(el('div', { class: 'nf-skel nf-loading-box' }));
        this.box.hidden = false; document.documentElement.classList.add('nf-modal');
        if (location.hash !== '#reszletek') { history.pushState({ nfModal: 1 }, '', location.pathname + location.search + '#reszletek'); this.pushed = true; }
        const d = await (NF.ext.known(href) ? NF.ext.details(href) : loadDetails(href)); // Máshol-cím: az adatok a TMDB-ből
        if (id !== this.ctrl || this.box.hidden) return;
        if (!d) { location.href = href; return; }
        const view = renderDetail(d);
        const close = el('button', { type: 'button', class: 'nf-close', 'aria-label': 'Bezárás', html: ICON.close, onclick: () => this.close() });
        view.prepend(close);
        this.box.replaceChildren(view); this.box.scrollTop = 0; close.focus();
      },
      close(fromPop) {
        if (!this.box || this.box.hidden) return;
        if (Player.cur && this.box.contains(Player.cur.host)) Player.stop();
        this.box.hidden = true; this.box.replaceChildren(); document.documentElement.classList.remove('nf-modal');
        if (!fromPop && this.pushed && location.hash === '#reszletek') history.back();
        this.pushed = false;
        if (this.last && this.last.focus) this.last.focus({ preventScroll: true });
      },
    };
    const CARD_SEL = '#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card, #nf-modal .nf-card, #nf-vdetail .nf-card';
    function hookCardClicks() {
      document.addEventListener('click', e => {
        const a = e.target.closest(CARD_SEL);
        if (!a || a.dataset.play || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !(isVideoHref(a.href) || NF.ext.known(a.href))) return;
        e.preventDefault(); Modal.open(a.href);
      });
    }

    /* ================= Mini-kártya (Netflix hover) – a közös váz: src/core/mini.js ================= */
    const Mini = createMini({
      use: () => ({ el, ICON, Modal, Trailer, Player, Watch, loadDetails, Ext: NF.ext }),
      prefetch: isVideoHref,
      width: r => Math.round(Math.max(r.width * 2.1, 320)), // álló plakát: a mini jóval szélesebb a kártyánál
      top: (r, W, H) => r.top + r.height / 2 - H / 2,
      card(c) {
        const sub = (c.getAttribute('aria-label') || '').split(', ').slice(1).join(', ');
        const direct = !!c.dataset.play; // közvetlen lejátszás (pl. egy rész): nincs adatlap-nyitás és folytatás
        return { title: (c.querySelector('.nf-ct span') || {}).textContent || '', sub, mark: direct && sub ? sub : '', details: true, opens: !direct, resume: () => !direct };
      },
      poster: true,
    });

    /* ================= Előzetesek + háttérképek: TMDB → YouTube – a közös váz: src/core/trailers.js ================= */
    const Trailer = createTrailer({ get: GMget, set: GMset, cfg: CFG, toast, nf: NF });

    const Player = createYtPlayer({ el, ICON, $$, get: GMget, set: GMset, anchor: ':scope > .nf-mute, :scope > .nf-d-hero-in, :scope > .nf-hero-content, :scope > .nf-mi-load' });
    addEventListener('message', e => Player.onMessage(e));
    document.addEventListener('visibilitychange', () => { if (document.hidden) Player.stop(); });

    /* ================= Folytatás: utoljára nézett rész + pozíció ================= */
    const fmtTime = t => { t = Math.max(0, Math.round(t)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
    const Watch = {
      all() { return GMget('nf-watch', {}) || {}; },            // sorozatonként/filmenként az utolsó rész
      prog() { return GMget('nf-prog', {}) || {}; },            // részenként a pozíció
      norm: h => abs(h).replace(/[?#].*$/, '').replace(/\/+$/, ''),
      progressOf(href) { const p = this.prog()[this.norm(href)]; return p && p.dur ? p.t / p.dur : 0; },
      save(slug, entry) {
        const w = this.all(); w[slug] = { ...(w[slug] || {}), ...entry, u: Date.now() };
        const ks = Object.keys(w); if (ks.length > 300) ks.sort((a, b) => w[a].u - w[b].u).slice(0, ks.length - 300).forEach(k => delete w[k]);
        GMset('nf-watch', w);
      },
      saveProg(href, t, dur) {
        const p = this.prog(); p[this.norm(href)] = { t: Math.round(t), dur: Math.round(dur), u: Date.now() };
        const keys = Object.keys(p); if (keys.length > 1500) keys.sort((a, b) => p[a].u - p[b].u).slice(0, keys.length - 1500).forEach(k => delete p[k]);
        GMset('nf-prog', p);
      },
      remove(slug) { if (slug.startsWith('x:')) return NF.ext.removeHistory(slug); const w = this.all(); delete w[slug]; GMset('nf-watch', w); },
      // Hova vigyen a „Folytatás”: a félbehagyott részre, vagy ha végignézted, a következőre
      resumeOf(w) {
        if (!w) return null;
        const finished = w.dur && w.t >= w.dur - 90;
        if (finished && w.next) { const n = w.nextEp; return { href: w.next, progress: 0, e: n, label: n ? `Következő: É${n.s}:R${n.e}` : 'Következő rész', sub: n ? `Következő: ${n.s}. évad ${n.e}. rész` : 'Következő rész' }; }
        if (finished && !w.next) return null;
        const e = w.s ? { s: w.s, e: w.e } : null;
        return { href: w.href, progress: w.dur ? w.t / w.dur : 0, e, label: e ? `Folytatás É${e.s}:R${e.e}` : 'Folytatás', sub: e ? `${e.s}. évad ${e.e}. rész` + (w.t > 30 ? ` · ${fmtTime(w.t)}` : '') : (w.t > 30 ? fmtTime(w.t) : '') };
      },
      resume(d) { return d && d.slug ? this.resumeOf(this.all()[d.slug] || (d.slug.startsWith('x:') ? NF.ext.historyEntries()[d.slug] : null)) : null; },
      continueList(kind = 'all') {
        return Object.entries({ ...this.all(), ...NF.ext.historyEntries() }).sort((a, b) => b[1].u - a[1].u)
          .filter(([, w]) => kind === 'all' || (kind === 'film' ? w.film : !w.film)).slice(0, 24).map(([slug, w]) => {
            const r = this.resumeOf(w); if (!r) return null;
            return { slug, href: r.href, title: w.title || '?', img: w.img, sub: r.sub, progress: r.progress, play: true, series: !w.film, noKind: true };
          }).filter(Boolean);
      },
      // „Folytasd a nézést” + „Saját előzményeim” sorok; kind: 'all' | 'series' | 'film'
      personalRows(kind = 'all') {
        const out = [];
        const cw = this.continueList(kind);
        if (cw.length) {
          const cwRow = row({ title: 'Folytasd a nézést', items: cw, render: it => this.continueCard(it, () => { if (!cwRow.track.children.length) cwRow.remove(); }) });
          out.push(cwRow);
        }
        if (this.historyList(kind).length) {
          const tabs = kind === 'all' ? el('div', { class: 'nf-tabs', role: 'group', 'aria-label': 'Előzmények szűrése' }) : null;
          const hRow = row({ title: 'Saját előzményeim', items: this.historyList(kind), tabs,
            render: it => this.continueCard(it, () => { if (!hRow.track.children.length) hRow.remove(); }) });
          if (tabs) [['all', 'Mind'], ['series', 'Sorozatok'], ['film', 'Filmek']].forEach(([k, label]) => {
            const b = el('button', { type: 'button', class: 'nf-tab', 'aria-pressed': k === 'all' ? 'true' : 'false', text: label });
            b.addEventListener('click', () => { $$('.nf-tab', tabs).forEach(x => x.setAttribute('aria-pressed', String(x === b))); const list = this.historyList(k);
              hRow.fill(list); if (!list.length) hRow.track.replaceChildren(el('p', { class: 'nf-b-lbl', style: 'padding:30px 0', text: k === 'film' ? 'Még nem néztél filmet.' : 'Még nem néztél sorozatot.' })); });
            tabs.append(b);
          });
          out.push(hRow);
        }
        return out;
      },
      // Saját előzmények: minden megnézett cím egyszer, a legutóbbi elöl
      historyList(kind = 'all') {
        const ago = u => { const d = Math.floor((Date.now() - u) / 864e5); return d <= 0 ? 'ma' : d === 1 ? 'tegnap' : d < 7 ? d + ' napja' : d < 30 ? Math.floor(d / 7) + ' hete' : Math.floor(d / 30) + ' hónapja'; };
        return Object.entries({ ...this.all(), ...NF.ext.historyEntries() }).sort((a, b) => b[1].u - a[1].u)
          .filter(([, w]) => kind === 'all' || (kind === 'film' ? w.film : !w.film)).slice(0, 40)
          .map(([slug, w]) => {
            const pr = w.dur ? w.t / w.dur : 0;
            return { slug, href: w.href, title: w.title || '?', img: w.img, series: !w.film, noKind: true,
              sub: (w.s ? `Utoljára: É${w.s}:R${w.e}` : 'Film') + ' · ' + ago(w.u), progress: pr >= 0.97 ? 1 : pr, badge: pr >= 0.97 ? 'MEGNÉZVE' : '' };
          });
      },
      continueCard(it, onEmpty) {
        const wrapEl = el('div', { class: 'nf-cw' }, [card(it)]);
        wrapEl.append(el('button', { type: 'button', class: 'nf-rm', 'aria-label': `${it.title} eltávolítása a listából`, title: 'Eltávolítás a listából', html: ICON.close,
          onclick: e => { e.preventDefault(); e.stopPropagation(); this.remove(it.slug); Mini.hide(); wrapEl.remove(); if (onEmpty) onEmpty(); } }));
        return wrapEl;
      },
    };

    // Üzenet a lejátszó-ablaknak és annak beágyazott ablakainak
    const playerFrame = () => $('#movie-frame') || $('#film-block iframe');
    function postToPlayerFrames(msg) {
      const ifr = playerFrame(); if (!ifr || !ifr.contentWindow) return;
      const walk = (w, depth) => { try { w.postMessage(msg, '*'); } catch (e) {} if (depth > 3) return; try { for (let i = 0; i < w.frames.length; i++) walk(w.frames[i], depth + 1); } catch (e) {} };
      walk(ifr.contentWindow, 0);
    }
    function isPlayerFrame(src) {
      const ifr = playerFrame(); if (!ifr || !src || !ifr.contentWindow) return false;
      const walk = (w, depth) => { if (w === src) return true; if (depth > 3) return false; try { for (let i = 0; i < w.frames.length; i++) if (walk(w.frames[i], depth + 1)) return true; } catch (e) {} return false; };
      return walk(ifr.contentWindow, 0);
    }

    /* ================= Átugrási időpontok: TheIntroDB (bevezető, előzmények, stáblista, előzetes) ================= */
    const Skip = {
      mode() { const m = GMget('nf-skipintro', 'button'); return /^(button|auto|off)$/.test(m) ? m : 'button'; }, // gomb | automatikus | ki
      get(imdb, s, e) {
        if (!imdb || typeof GM_xmlhttpRequest !== 'function') return Promise.resolve(null);
        const key = imdb + (s ? `:${s}:${e}` : '');
        const hit = (GMget('nf-seg', {}) || {})[key];
        if (hit && Date.now() - hit.t < (hit.d ? 14 : 3) * 864e5) return Promise.resolve(hit.d);
        return new Promise(res => GM_xmlhttpRequest({
          method: 'GET', timeout: 10000, responseType: 'json', headers: { accept: 'application/json' },
          url: 'https://api.theintrodb.org/v2/media?imdb_id=' + encodeURIComponent(imdb) + (s ? `&season=${s}&episode=${e}` : ''),
          onload: r => {
            let j = r.response; try { if (!j || typeof j !== 'object') j = JSON.parse(r.responseText); } catch (x) { j = null; }
            const d = r.status === 200 && j && !j.error ? { intro: j.intro || [], recap: j.recap || [], credits: j.credits || [], preview: j.preview || [] } : null;
            if (r.status === 200 || r.status === 404) { // csak a végleges választ tárolja (hálózati hibát, 429-et nem)
              const c = GMget('nf-seg', {}) || {}; c[key] = { d, t: Date.now() };
              const ks = Object.keys(c); if (ks.length > 2000) ks.sort((a, b) => c[a].t - c[b].t).slice(0, ks.length - 2000).forEach(k => delete c[k]);
              GMset('nf-seg', c);
            }
            res(d);
          },
          onerror: () => res(null), ontimeout: () => res(null),
        }));
      },
    };

    function trackPlayer(d) {
      if (!d || !$('#film-block')) return;
      const href = Watch.norm(location.href);
      const saved = Watch.prog()[href];
      Watch.save(d.slug, { root: d.play, cats: d.cats.filter(c => c.id).slice(0, 6).map(c => ({ ref: 'c' + c.id, id: c.id, name: c.name })), cast: d.cast.slice(0, 5) });
      Watch.save(d.slug, { href, title: d.title, img: d.img, s: d.cur ? d.cur.s : 0, e: d.cur ? d.cur.e : 0, next: d.next ? Watch.norm(d.next) : '', nextEp: d.nextEp,
        t: saved ? saved.t : 0, dur: saved ? saved.dur : 0, film: d.isFilm, host: d.host });
      let resumed = !(saved && saved.t > 30 && (!saved.dur || saved.t < saved.dur - 60));
      let last = { t: 0, dur: 0 }, lastSaved = 0;
      const seekAll = (t, exact) => postToPlayerFrames({ nfCmd: 1, cmd: 'seek', t, exact: !!exact });
      const doResume = () => {
        resumed = true; seekAll(saved.t);
        toast(`<b>Folytatás ${fmtTime(saved.t)}-tól</b><br>Ott folytatod, ahol legutóbb abbahagytad.`, [['Elölről', () => seekAll(0)], ['Rendben', null, true]]);
        setTimeout(() => $('#nf-toast') && $('#nf-toast').remove(), 9000);
      };
      const record = (t, dur, playing) => {
        if (!dur || dur < 60) return;
        last = { t, dur };
        if (!resumed) doResume();
        if (playing && t > 3) HO.playingHere();
        onPos(t, dur, playing);
        if (playing && t > 0 && Date.now() - lastSaved > 4000) { lastSaved = Date.now(); Watch.saveProg(href, t, dur); Watch.save(d.slug, { t: Math.round(t), dur: Math.round(dur) }); }
      };
      // ok.ru, Videa, Indavideo: a beágyazott ablakban futó ügynök üzenetei
      addEventListener('message', e => {
        const m = e.data; if (!m || m.nfAgent !== 1 || !isPlayerFrame(e.source)) return;
        if (m.kind === 'pos') record(+m.t || 0, +m.dur || 0, !!m.playing);
        else if (m.kind === 'gone') HO.gone(typeof m.msg === 'string' ? m.msg.slice(0, 160) : '');
        else if (m.kind === 'noembed') HO.show(typeof m.url === 'string' && /^https:\/\/(www\.)?videa\.hu\/videok\//.test(m.url) ? m.url : '');
      });
      const flush = () => { if (last.dur && last.t > 0) { Watch.saveProg(href, last.t, last.dur); Watch.save(d.slug, { t: Math.round(last.t), dur: Math.round(last.dur) }); } };
      // részváltás után: a lejátszó magától indul (telefonon némítva, ha a böngésző hanggal nem engedi)
      if (NF.playback.wantAutoplay()) NF.playback.autostart(postToPlayerFrames);
      // „csak a videa.hu-n nézhető” videók: átvezetés a videa.hu-s oldalra
      const HO = NF.handoff.attach({ host: $('#film-block'), info: () => ({ slug: d.slug, href, title: d.title, orig: d.orig || '', year: d.year || '',
        src: (() => { const f = playerFrame(); return f ? (f.getAttribute('src') || f.getAttribute('data-src') || '') : ''; })(), s: d.cur ? d.cur.s : 0, e: d.cur ? d.cur.e : 0,
        next: d.next ? Watch.norm(d.next) : '', nextEp: d.nextEp, isFilm: d.isFilm, imdb: d.imdbId || '', t: (Watch.prog()[href] || {}).t || 0 }) });
      // kép a képben (részváltással), eredeti nyelv (111movies), felirat (SubtitleCat)
      const toCtx = (dd, url) => ({ href: Watch.norm(url), slug: dd.slug, title: dd.title, orig: dd.orig || '', s: dd.cur ? dd.cur.s : 0, e: dd.cur ? dd.cur.e : 0, isFilm: dd.isFilm,
        next: dd.next ? Watch.norm(dd.next) : '', nextEp: dd.nextEp, imdb: dd.imdbId || '', img: dd.img || '', src: dd.src || '' });
      const curSrc = (() => { const f = playerFrame(); const v = f ? (f.getAttribute('data-src') || f.getAttribute('src') || '') : ''; try { return v ? new URL(v, location.origin).href : ''; } catch (e) { return ''; } })();
      NF.media.controller({
        ctx: { ...toCtx(d, location.href), src: curSrc || d.src || '' }, sourceChanged: HO.sourceChanged, frame: playerFrame, host: () => $('#film-block'),
        resolve: async url => { let dd = await loadDetails(url); if (!dd || !dd.src) { const doc = await fetchDoc(abs(url)); dd = parseDetails(doc, abs(url)); } return dd ? toCtx(dd, url) : null; },
        save: (c, t, dur) => { Watch.saveProg(c.href, t, dur); Watch.save(c.slug, { href: c.href, title: c.title, img: c.img || undefined, s: c.s, e: c.e, next: c.next, nextEp: c.nextEp, film: c.isFilm, t: Math.round(t), dur: Math.round(dur) }); },
        prog: h => Watch.prog()[Watch.norm(h)] || null, seek: seekAll, toast,
        ...toolbarMedia,
      });

      // Átugrás-gomb és „Következő rész” doboz a lejátszó fölött
      const fb = $('#film-block');
      const skipBtn = el('button', { type: 'button', class: 'nf-skip', hidden: '' });
      const nextBox = el('div', { class: 'nf-next', hidden: '', role: 'dialog', 'aria-label': 'Következő rész' });
      fb.append(skipBtn, nextBox);
      let segs = null, nextDismissed = false, countdownT = null;
      const done = new Set();
      Skip.get(d.imdbId, d.cur ? d.cur.s : 0, d.cur ? d.cur.e : 0).then(x => { segs = x; });
      const LABEL = { intro: 'Bevezető átugrása', recap: 'Előzmények átugrása', preview: 'Előzetes átugrása' };
      function ranges(dur) {
        if (!segs) return [];
        const out = [];
        ['recap', 'intro', 'preview'].forEach(k => (segs[k] || []).forEach((x, i) => {
          const st = (x.start_ms || 0) / 1000, en = Math.min(x.end_ms == null ? dur : x.end_ms / 1000, dur - 1);
          if (en - st >= 3 && st < dur - 5) out.push({ id: k + i, k, st, en, label: LABEL[k] });
        }));
        return out;
      }
      // a magyar feltöltés néha rövidebb az eredetinél: ha a stáblista ideje nem fér bele, az utolsó 20 mp a jelzés
      function creditsAt(dur) {
        const c = segs && segs.credits && segs.credits[0];
        const st = c && c.start_ms != null ? c.start_ms / 1000 : 0;
        return st && st < dur - 8 && st > dur * 0.6 ? st : dur - 20;
      }
      function onPos(t, dur, playing) {
        const mode = Skip.mode();
        let r = null;
        if (mode !== 'off') r = ranges(dur).find(x => t >= x.st - 0.5 && t < x.en - 1.5 && !done.has(x.id)) || null;
        if (r && mode === 'auto') {
          done.add(r.id); skipBtn.hidden = true; seekAll(r.en, true);
          const back = r.st;
          toast(`<b>${r.k === 'intro' ? 'Bevezető' : r.k === 'recap' ? 'Előzmények' : 'Előzetes'} átugorva</b>`, [['Vissza', () => seekAll(back, true)], ['Rendben', null, true]]);
          setTimeout(() => $('#nf-toast') && $('#nf-toast').remove(), 6000);
        } else if (r) {
          if (skipBtn.hidden || skipBtn.dataset.id !== r.id) {
            skipBtn.dataset.id = r.id; skipBtn.innerHTML = r.label + ICON.right; skipBtn.hidden = false;
            skipBtn.onclick = () => { done.add(r.id); skipBtn.hidden = true; seekAll(r.en, true); };
          }
        } else skipBtn.hidden = true;
        if (!d.isFilm && d.next && !nextDismissed) {
          if (t >= creditsAt(dur) && t < dur - 0.5) showNext(playing); else hideNext();
        }
      }
      function showNext(playing) {
        const auto = NF.playback.autoNext(href) && playing;
        if (!nextBox.hidden) { if (!auto && countdownT) { clearTimeout(countdownT); countdownT = null; const b = $('.nf-next-bar i', nextBox); if (b) { b.style.transition = 'none'; b.style.width = '0'; } } else if (auto && !countdownT) startCountdown(); return; }
        const label = d.nextEp ? `${d.nextEp.s}. évad ${d.nextEp.e}. rész` : 'Következő rész';
        nextBox.replaceChildren(el('div', { class: 'nf-next-k', text: 'Következik' }), el('div', { class: 'nf-next-t', text: `${d.title} · ${label}` }),
          el('div', { class: 'nf-next-a' }, [el('a', { class: 'nf-pbtn nf-pri', href: d.next, html: ICON.play + '<span>Következő rész</span>', onclick: () => { NF.playback.markAutoplay(d.next); flush(); } }),
            el('button', { type: 'button', class: 'nf-pbtn', text: 'Stáblista nézése', onclick: () => { nextDismissed = true; hideNext(); } })]),
          el('div', { class: 'nf-next-bar' }, [el('i')]));
        nextBox.hidden = false;
        if (auto) startCountdown();
      }
      function startCountdown() {
        const bar = $('.nf-next-bar i', nextBox); clearTimeout(countdownT);
        bar.style.transition = 'none'; bar.style.width = '0';
        requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = 'width 10s linear'; bar.style.width = '100%'; }));
        countdownT = setTimeout(() => { if (!nextBox.hidden && !nextDismissed && NF.playback.autoNext(href)) { NF.playback.advanceSleep(href, Watch.norm(d.next)); NF.playback.markAutoplay(d.next); flush(); location.href = d.next; } }, 10000);
      }
      function hideNext() { if (nextBox.hidden) return; nextBox.hidden = true; clearTimeout(countdownT); countdownT = null; }
      addEventListener('pagehide', flush);
      document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
    }

    function toast(html, actions) {
      $('#nf-toast')?.remove();
      const t = el('div', { id: 'nf-toast', role: 'status', html: '<div></div>' }); t.firstChild.innerHTML = html;
      const r = el('div', { class: 'nf-ta' });
      (actions || [['Rendben', null, true]]).forEach(([label, fn, pri]) => r.append(el('button', { type: 'button', class: pri ? 'nf-pri' : '', text: label, onclick: () => { t.remove(); if (fn) fn(); } })));
      t.append(r); document.body.append(t);
      if (!actions) setTimeout(() => t.remove(), 9000);
    }
    function setupTrailers() {
      if (Trailer.ready()) ['https://www.youtube-nocookie.com', 'https://i.ytimg.com', 'https://image.tmdb.org'].forEach(h => {
        if (!document.querySelector(`link[rel=preconnect][href="${h}"]`)) document.head.append(el('link', { rel: 'preconnect', href: h, crossorigin: '' }));
      });
      // TMDB forrásmegjelölés (kötelező)
      const f = $('#footer');
      if (f && ROUTE === 'video' && !$('.nf-tidb', f)) f.append(el('div', { class: 'nf-tmdb nf-tidb' }, ['Átugrási időpontok: ', el('a', { href: 'https://theintrodb.org', target: '_blank', rel: 'noopener', text: 'TheIntroDB' }), ' (közösségi adatbázis)']));
      if (f && Trailer.ready() && !$('.nf-tmdb:not(.nf-tidb)', f)) f.append(el('div', { class: 'nf-tmdb' }, [
        el('img', { src: 'https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg', alt: 'TMDB' }),
        'This product uses the TMDB API but is not endorsed or certified by TMDB.',
      ]));
    }

    /* ================= Böngésző: Sorozatok / Filmek / műfaj / évjárat ================= */
    // Állapot a címsor # részében: #racs/k=28.36/m=and/ev=1990-2026/imdb=6.5/r=imdb
    function browseBase() {
      const series = /^\/(sorozatok|series)/.test(P);
      const cat = +((P.match(/^\/(?:category|series)\/(\d+)/) || [])[1] || 0);
      const year = +((P.match(/^\/videos\/(\d{4})/) || [])[1] || 0);
      return { series, cat, year, fresh: P === '/online-filmek' };
    }
    function parseState() {
      const b = browseBase(); const h = location.hash.replace(/^#/, '');
      const st = { series: b.series, cats: b.cat ? [b.cat] : [], mode: 'and', evmin: b.year || 0, evmax: b.year || 0, imdb: 0, sort: 'friss', grid: false };
      if (/^racs/.test(h)) {
        st.grid = true;
        h.split('/').slice(1).forEach(kv => {
          const [k, v = ''] = kv.split('=');
          if (k === 'k') st.cats = v.split('.').map(Number).filter(Boolean).slice(0, 4);
          else if (k === 'm') st.mode = v === 'or' ? 'or' : 'and';
          else if (k === 'ev') { const [a, z] = v.split('-').map(Number); st.evmin = a || 0; st.evmax = z || 0; }
          else if (k === 'imdb') st.imdb = parseFloat(v) || 0;
          else if (k === 'r') st.sort = /^(friss|imdb|ev|cim)$/.test(v) ? v : 'friss';
        });
      }
      if (b.cat || b.year || (P === '/' && Q.has('p'))) st.grid = true;
      return st;
    }
    function stateHash(st) {
      const parts = ['racs'];
      const b = browseBase();
      const sameCats = b.cat ? (st.cats.length === 1 && st.cats[0] === b.cat) : !st.cats.length;
      if (!sameCats) parts.push('k=' + st.cats.join('.'));
      if (st.cats.length > 1 && st.mode === 'or') parts.push('m=or');
      const sameYear = b.year ? (st.evmin === b.year && st.evmax === b.year) : (!st.evmin && !st.evmax);
      if (!sameYear) parts.push(`ev=${st.evmin || ''}-${st.evmax || ''}`);
      if (st.imdb) parts.push('imdb=' + st.imdb);
      if (st.sort !== 'friss') parts.push('r=' + st.sort);
      return '#' + parts.join('/');
    }

    // Forrás: oldalakat tölt be (30 cím/oldal), szűri és visszaadja a találatokat.
    function makeFeed(st) {
      const yNow = new Date().getFullYear();
      const pass = it => (!st.imdb || (+it.imdb || 0) >= st.imdb) && (!st.evmin || (+it.year || 0) >= st.evmin) && (!st.evmax || ((+it.year || 9999) <= st.evmax));
      let sources; // [{ url(p), p, last, done }]
      if (!st.cats.length) {
        if (st.series) sources = [{ url: p => '/sorozatok' + (p > 1 ? '?p=' + p : '') }];
        else if (st.evmin >= 2015 && (st.evmax || yNow) - st.evmin <= 11) { // évjárat-oldalak (a filmi.hu 2015-től listáz évenként)
          sources = []; for (let y = Math.min(st.evmax || yNow, yNow); y >= st.evmin; y--) sources.push({ url: (yy => p => `/videos/${yy}` + (p > 1 ? '?p=' + p : ''))(y), seq: true });
        } else sources = [{ url: p => '/?p=' + p }];
      } else if (st.cats.length === 1 || st.mode === 'or') sources = st.cats.map(c => ({ url: p => catURL(st.series, c, p) }));
      else sources = [{ url: p => catURL(st.series, st.cats[0], p), and: st.cats.slice(1) }];
      sources.forEach(s => { s.p = 0; s.last = Infinity; s.done = false; });
      const seen = new Set(); let scanned = 0;
      const needAnd = sources.some(s => s.and);
      // ÉS-szűrés: a többi kategóriát a cím adatlapjáról ellenőrzi (gyorsítótárazva)
      const andCheck = async items => {
        const out = []; const req = sources[0].and; let i = 0;
        const worker = async () => { while (i < items.length) { const it = items[i++]; const d = await loadDetails(it.href); if (d && req.every(c => d.cats.some(x => x.id === c))) out.push(it); } };
        await Promise.all(Array.from({ length: 8 }, worker));
        return items.filter(x => out.includes(x));
      };
      return {
        get done() { return sources.every(s => s.done); },
        get scanned() { return scanned; },
        async next() {
          // a következő nem kimerült forrás következő oldala (VAGY: körbeforgó; évjárat: sorban)
          const active = sources.filter(s => !s.done); if (!active.length) return [];
          const s = active[0].seq ? active[0] : active.sort((a, b) => a.p - b.p)[0];
          s.p++;
          if (s.p > s.last) { s.done = true; return []; }
          let r; try { r = await pageItems(s.url(s.p)); } catch (e) { s.done = true; return []; }
          s.last = r.last || 1; scanned++;
          if (!r.items.length || s.p >= s.last) s.done = true;
          let items = r.items.filter(it => !seen.has(it.id)); items.forEach(it => seen.add(it.id));
          if (st.series) items = items.map(it => ({ ...it, series: true }));
          items = items.filter(pass);
          if (needAnd && items.length) items = await andCheck(items);
          return items;
        },
      };
    }

    function buildBrowse() {
      if (ROUTE !== 'browse' || $('#nf-browse')) return;
      const st = parseState(); const b = browseBase();
      const mode = st.grid ? 'grid' : 'rows';
      document.documentElement.classList.add('nf-browse');
      const typeName = st.series ? 'Sorozatok' : 'Filmek';
      const catNames = st.cats.map(genreName).join(st.mode === 'or' ? ' / ' : ' + ');
      const go = patch => { Player.stop(); location.hash = stateHash({ ...st, ...patch }); };

      const root = el('section', { id: 'nf-browse', 'aria-label': typeName });
      const h1 = el('h1', { text: typeName });
      if (catNames) h1.append(el('small', { text: catNames }));
      else if (b.year) h1.append(el('small', { text: b.year }));
      else if (b.fresh && mode === 'rows') h1.append(el('small', { text: 'friss feltöltések' }));
      // műfaj-lenyíló (Netflix: „Műfajok”)
      const menu = el('div', { class: 'nf-dd-menu', hidden: '', role: 'menu' }, [
        el('a', { href: st.series ? '/sorozatok' : '/online-filmek', role: 'menuitem', 'aria-current': st.cats.length ? null : 'true', text: 'Összes műfaj' }),
        ...genreOrder().map(([id, n]) => el('a', { href: catURL(st.series, id), role: 'menuitem', 'aria-current': st.cats.length === 1 && st.cats[0] === id ? 'true' : null, text: n })),
      ]);
      const ddBtn = el('button', { type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false' }, [catNames || 'Műfajok']);
      ddBtn.insertAdjacentHTML('beforeend', ICON.down);
      ddBtn.addEventListener('click', e => { e.stopPropagation(); menu.hidden = !menu.hidden; ddBtn.setAttribute('aria-expanded', String(!menu.hidden)); });
      document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) { menu.hidden = true; ddBtn.setAttribute('aria-expanded', 'false'); } });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { menu.hidden = true; ddBtn.focus(); } });
      const seg = el('nav', { class: 'nf-seg', 'aria-label': 'Típus' }, [
        el('a', { href: st.cats.length === 1 ? catURL(true, st.cats[0]) : '/sorozatok', 'aria-current': st.series ? 'page' : null, text: 'Sorozatok' }),
        el('a', { href: st.cats.length === 1 ? catURL(false, st.cats[0]) : '/online-filmek', 'aria-current': st.series ? null : 'page', text: 'Filmek' })]);
      const rowsHref = st.series ? '/sorozatok' : '/online-filmek';
      const view = el('nav', { class: 'nf-seg nf-view', 'aria-label': 'Nézet' }, [
        el('a', { href: rowsHref, 'aria-current': mode === 'rows' ? 'page' : null, html: ICON.rows + '<span>Sorok</span>' }),
        el('a', { href: (mode === 'grid' ? location.pathname + location.search + location.hash : rowsHref + '#racs') || '#racs', 'aria-current': mode === 'grid' ? 'page' : null, html: ICON.grid + '<span>Szűrők</span>' }),
      ]);
      root.append(el('div', { class: 'nf-b-head' }, [h1, el('div', { class: 'nf-dd' }, [ddBtn, menu]), el('div', { class: 'nf-b-head-r' }, [seg, view])]));
      $('#main').prepend(root);
      document.title = typeName + (catNames ? ' – ' + catNames : '') + ' · filmi.hu';
      if (mode === 'rows') { buildBrowseRows(root, st); return; }

      const body = el('div', { class: 'nf-b-body' }); root.append(body);
      // Rendezés
      const sorts = [['friss', 'Legfrissebb'], ['imdb', 'IMDb'], ['ev', 'Évjárat'], ['cim', 'Cím (A–Z)']];
      const sortBox = el('div', { class: 'nf-b-sort', role: 'group', 'aria-label': 'Rendezés' }, [el('span', { class: 'nf-b-lbl', text: 'Rendezés' }),
        ...sorts.map(([k, n]) => el('button', { type: 'button', class: 'nf-pill', 'aria-current': st.sort === k ? 'true' : null, text: n, onclick: () => go({ sort: k }) }))]);
      // Csúszkák: IMDb-minimum és évjárat-tartomány
      const yMinLim = 1950, yMaxLim = new Date().getFullYear();
      const sliders = { imdb: st.imdb, evmin: st.evmin || yMinLim, evmax: st.evmax || yMaxLim };
      const apply = () => go({ imdb: sliders.imdb, evmin: sliders.evmin === yMinLim ? 0 : sliders.evmin, evmax: sliders.evmax === yMaxLim ? 0 : sliders.evmax });
      const mkRange = (label, min, max, step, key, fmt) => {
        const r = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(sliders[key]), 'aria-label': label });
        const o = el('output');
        const paint = () => { const v = +r.value; r.style.setProperty('--v', ((v - min) / (max - min)) * 100 + '%'); o.textContent = fmt(v); };
        r.addEventListener('input', () => {
          let v = +r.value;
          if (key === 'evmin' && v > sliders.evmax) v = sliders.evmax; if (key === 'evmax' && v < sliders.evmin) v = sliders.evmin;
          r.value = v; sliders[key] = v; paint();
        });
        r.addEventListener('change', apply); paint();
        return el('label', { class: 'nf-b-imdb' }, [el('span', { class: 'nf-b-lbl', text: label }), r, o]);
      };
      const sliderRow = el('div', { class: 'nf-b-filters' }, [
        mkRange('IMDb min.', 0, 9.5, 0.5, 'imdb', v => v ? v.toFixed(1) + '+' : 'mind'),
        mkRange('Évjárat-tól', yMinLim, yMaxLim, 1, 'evmin', v => String(v)),
        mkRange('Évjárat-ig', yMinLim, yMaxLim, 1, 'evmax', v => String(v)),
      ]);
      if (st.imdb || st.evmin || st.evmax) sliderRow.append(el('button', { type: 'button', class: 'nf-pill', text: 'Csúszkák alaphelyzetbe', onclick: () => go({ imdb: 0, evmin: 0, evmax: 0 }) }));
      // Kategóriák: több is választható (mindegyik vagy bármelyik egyezzen)
      const toggleCat = id => go({ cats: st.cats.includes(id) ? st.cats.filter(c => c !== id) : [...st.cats, id].slice(-4) });
      const genreRow = el('div', { class: 'nf-b-genres', role: 'group', 'aria-label': 'Kategóriák' }, [
        el('span', { class: 'nf-b-lbl', text: 'Kategóriák' }),
        el('button', { type: 'button', 'aria-pressed': st.cats.length ? 'false' : 'true', text: 'Összes', onclick: () => go({ cats: [] }) }),
        ...genreOrder().map(([id, n]) => { const on = st.cats.includes(id); const bt = el('button', { type: 'button', 'aria-pressed': on ? 'true' : 'false', title: on ? 'Kategória eltávolítása' : 'Kategória hozzáadása', html: on ? ICON.check : '', onclick: () => toggleCat(id) }); bt.append(n); return bt; }),
      ]);
      if (st.cats.length > 1) genreRow.append(el('span', { class: 'nf-seg', style: 'margin-left:8px' }, [
        el('a', { href: '#', 'aria-current': st.mode === 'and' ? 'true' : null, text: 'Mindegyik', onclick: e => { e.preventDefault(); go({ mode: 'and' }); } }),
        el('a', { href: '#', 'aria-current': st.mode === 'or' ? 'true' : null, text: 'Bármelyik', onclick: e => { e.preventDefault(); go({ mode: 'or' }); } })]));
      body.append(el('div', { class: 'nf-b-filters' }, [sortBox]), sliderRow, genreRow);

      // Rács + végtelen görgetés
      const grid = el('div', { class: 'nf-b-grid' });
      const more = el('div', { class: 'nf-b-more' });
      body.append(grid, more);
      const feed = makeFeed(st);
      const all = [];
      const sorter = { imdb: (a, b) => (+b.imdb || 0) - (+a.imdb || 0), ev: (a, b) => (+b.year || 0) - (+a.year || 0), cim: (a, b) => a.title.localeCompare(b.title, 'hu') }[st.sort];
      let loading = false;
      const isAnd = st.cats.length > 1 && st.mode === 'and';
      const loadMore = async () => {
        if (loading || feed.done) return; loading = true;
        const note = el('span', { class: 'nf-b-note' });
        more.replaceChildren(el('div', { class: 'nf-spin', role: 'status', 'aria-label': 'Továbbiak betöltése' }), note);
        // rendezett nézetben nagyobb adagot tölt, hogy a sorrend értelmes legyen; ÉS-szűrésnél kevesebb oldalt (adatlapot is ellenőriz)
        const want = sorter ? CFG.gridBatch * 2 : CFG.gridBatch, maxPages = isAnd ? 4 : (sorter ? 10 : 8);
        let got = 0, pages = 0;
        while (got < want && pages < maxPages && !feed.done) {
          let items = []; try { items = await feed.next(); } catch (e) {}
          pages++; got += items.length;
          if (items.length) {
            all.push(...items);
            if (sorter) { all.sort(sorter); grid.replaceChildren(...all.map(card)); } else grid.append(...items.map(card));
          }
          if (isAnd) note.textContent = `${feed.scanned} oldal átnézve · ${all.length} cím felel meg mindegyik kategóriának…`;
        }
        loading = false; more.replaceChildren();
        if (!all.length && feed.done) grid.replaceChildren(el('p', { class: 'nf-b-empty', text: 'Ezekkel a szűrőkkel nincs találat. Próbálj másik műfajt, tágabb évjáratot vagy alacsonyabb IMDb-határt.' }));
        else if (feed.done) more.append(el('span', { class: 'nf-b-lbl', text: 'Ennyi volt – a lista végére értél.' }));
        else {
          if (sorter) more.append(el('span', { class: 'nf-b-note', text: `Rendezve a betöltött ${all.length} cím között.` }));
          else if (!all.length) more.append(el('span', { class: 'nf-b-note', text: `Eddig ${feed.scanned} oldalt néztem át, még nincs találat.` }));
          more.append(el('button', { type: 'button', class: 'nf-more-btn', text: all.length ? 'Továbbiak betöltése' : 'Keresés tovább', onclick: () => loadMore() }));
          if (!sorter && !isAnd && got) requestAnimationFrame(() => { const r = more.getBoundingClientRect(); if (r.top < innerHeight + 900) loadMore(); });
        }
      };
      if (!sorter && !isAnd) new IntersectionObserver(en => { if (en[0].isIntersecting) loadMore(); }, { rootMargin: '900px 0px' }).observe(more);
      loadMore();
    }

    function buildBrowseRows(root, st) {
      const box = el('div', { class: 'nf-b-rows' });
      const series = st.series;
      const base = series ? '/sorozatok' : '/online-filmek';
      root.append(box);
      pageItems(base).then(async r => {
        const first = r.items.map(i => ({ ...i, series: series || i.series }));
        if (CFG.hero && first.length) box.before(createHero(first.slice(0, CFG.heroCount).map(i => ({ ...i, row: series ? 'Új részek' : 'Friss feltöltés' })), { badge: () => 'ÚJ', inset: true }));
        Watch.personalRows(series ? 'series' : 'film').reverse().forEach(rw => box.prepend(rw));
        if (first.length) box.append(row({ title: series ? 'Legújabb sorozatrészek' : 'Friss feltöltések', more: base + '#racs', items: first }));
        const H = await homeData();
        const top = series ? H.series : H.popular.filter(i => !i.series);
        if (top.length) box.append(row({ title: series ? 'Top 10 sorozat ma' : 'Top 10 film ma', items: top.slice(0, 10), top: true }));
        if (!series && H.premier.length) box.append(row({ title: 'Premierek', items: H.premier.filter(i => !i.series) }));
        box.append(lazyRow({ title: 'Legjobbra értékelt', more: base + '#racs/r=imdb', load: async () => {
          const urls = series ? [1, 2, 3, 4].map(p => '/sorozatok' + (p > 1 ? '?p=' + p : '')) : [1, 2, 3, 4].map(p => '/?p=' + p);
          const lists = await Promise.all(urls.map(u => pageItems(u).then(x => x.items).catch(() => [])));
          return uniqBy(lists.flat(), i => i.id).filter(i => +i.imdb > 0).sort((a, b) => b.imdb - a.imdb).map(i => ({ ...i, series: series || i.series }));
        } }));
        genreOrder().forEach(([id, n]) => box.append(lazyRow({ title: n, more: catURL(series, id), load: () => pageItems(catURL(series, id)).then(x => x.items.map(i => ({ ...i, series: series || i.series }))) })));
      }).catch(() => { box.append(el('p', { class: 'nf-b-empty', style: 'padding:40px var(--nf-pad)', text: 'Nem sikerült betölteni a listát. Frissítsd az oldalt.' })); });
    }

    /* ================= Videóoldal: lejátszó + adatlap ================= */
    function buildVideoPage() {
      if (ROUTE !== 'video') return null;
      const fb = $('#film-block'); if (!fb || $('#nf-titlebar')) return null;
      const d = parseDetails(document, location.href); if (!d) return null;
      ss.set('nfd1:' + d.url, d); DCACHE.set(d.url, Promise.resolve(d));
      document.documentElement.classList.add('nf-player');
      const left = el('div', {}, [el('h1', { text: d.title })]);
      if (d.cur) {
        left.append(el('div', { class: 'nf-ep' }, [el('strong', { text: `${d.cur.s}. évad` }), el('strong', { text: `${d.cur.e}. rész` }), el('span', { text: `· ${d.episodes.length} rész összesen` })]));
        document.title = `${d.title} · É${d.cur.s} R${d.cur.e} · filmi.hu`;
      } else {
        const m = [d.year, d.imdb && 'IMDb ' + d.imdb, d.cats.slice(0, 3).map(c => cap(c.name)).join(', ')].filter(Boolean);
        if (m.length) left.append(el('div', { class: 'nf-ep' }, m.map(t => el('span', { text: t }))));
        document.title = `${d.title} · filmi.hu`;
      }
      const href = Watch.norm(location.href);
      const choices = d.episodes.filter(ep => ep.id !== vidId(location.href));
      const actions = { details: () => $('#nf-vdetail')?.scrollIntoView({ behavior: 'smooth' }), theater: toggleTheater };
      if (!d.isFilm) Object.assign(actions, {
        prev: d.prev || null, next: d.next || null,
        episodes: () => $('#nf-eps')?.scrollIntoView({ behavior: 'smooth' }),
        random: choices.length ? () => { const to = choices[Math.floor(Math.random() * choices.length)].href; NF.playback.markAutoplay(to); location.href = to; } : null,
        auto: d.next ? () => { GMset('nf-autonext', GMget('nf-autonext', true) === false); paint(); } : null,
        sleep: d.next ? () => { NF.playback.setSleep(href, (NF.playback.sleepLeft(href) + 1) % 4); paint(); } : null,
      });
      const btns = playerToolbar(actions);
      function paint() {
        const auto = btns.querySelector('[data-action="auto"]'), sleep = btns.querySelector('[data-action="sleep"]');
        if (!auto) return;
        const on = GMget('nf-autonext', true) !== false, left = NF.playback.sleepLeft(href);
        auto.setAttribute('aria-pressed', String(on)); auto.title = 'Automatikus továbblépés: ' + (on ? 'be' : 'ki');
        sleep.title = left ? `Megállás ${left} rész után` : 'Alvó mód: ki';
        sleep.setAttribute('aria-label', sleep.title); sleep.setAttribute('aria-pressed', String(!!left));
        if (left) sleep.dataset.count = String(left); else delete sleep.dataset.count;
      }
      paint(); btns.addEventListener('focusin', paint);
      const bar = el('div', { id: 'nf-titlebar' }, [left, btns, el('div', { class: 'nf-keys', html: (d.isFilm ? '' : '<kbd>N</kbd> következő &nbsp; <kbd>P</kbd> előző &nbsp; ') + '<kbd>T</kbd> mozi mód &nbsp; <kbd>/</kbd> keresés' })]);
      // részváltás (előző / következő / részlista): az új oldalon a lejátszó magától indul
      if (!d.isFilm) { const eps = new Set([d.next, d.prev, ...d.episodes.map(ep => ep.href)].filter(Boolean).map(h => abs(h).replace(/[?#].*$/, '')));
        NF.playback.markEpisodeLinks(h => eps.has(String(h).replace(/[?#].*$/, ''))); }
      const holder = fb.parentElement; // .body
      fb.after(bar);
      const det = el('div', { id: 'nf-vdetail' }, [renderDetail(d, { page: true, currentHref: location.href })]);
      (holder.closest('.container') || holder).append(det);
      if (store.get('nf-theater', false)) document.documentElement.classList.add('nf-theater');
      addEventListener('keydown', e => {
        const t = e.target;
        if (document.documentElement.classList.contains('nf-searching') || document.documentElement.classList.contains('nf-modal') || e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
        const k = e.key.toLowerCase();
        if (k === 'n' && d.next) { NF.playback.markAutoplay(d.next); location.href = d.next; }
        else if (k === 'p' && d.prev) { NF.playback.markAutoplay(d.prev); location.href = d.prev; }
        else if (k === 't') toggleTheater();
        else if (k === 'escape' && document.documentElement.classList.contains('nf-theater')) toggleTheater();
      });
      return d;
    }
    // Lejátszó előtti reklám: a dobozt elrejti, a reklámvideót kiüríti, a film iframe-jét azonnal betölti.
    // Amint a lejátszó elemei megvannak (még az oldal betöltése előtt), mert az oldal reklámszkriptje akkor indít, amikor a lejátszó
    // félig látszik: ha a film kerete addigra nem kapott címet, a szkript a saját „A videó betöltése…” rétegét teszi rá, ami
    // telefonon, lassú betöltésnél 10 mp után „nem sikerült” hibára vált, és eltakarja a már működő lejátszót.
    // A reklámvideó forráscímét (data-src) is elvesszük, így az oldal szkriptje később sem tudja elindítani (rejtve sem tölt adatot).
    let prerollDone = false;
    function skipPreroll() {
      if (!SKIP_AD || prerollDone) return;
      const fr = $('#movie-frame'), v = $('#ad-video'); if (!fr) return;
      prerollDone = true;
      const kill = () => {
        if (!v) return;
        if (!v.paused) { try { v.pause(); } catch (e) {} }
        v.muted = true; v.removeAttribute('data-src');
        if (v.getAttribute('src') || v.querySelector('source')) { try { v.removeAttribute('src'); v.querySelectorAll('source').forEach(x => x.remove()); v.load(); } catch (e) {} }
      };
      const show = () => {
        if (!fr.getAttribute('src') && fr.getAttribute('data-src')) fr.setAttribute('src', fr.getAttribute('data-src'));
        fr.style.display = 'block';
        const box = $('#ad-box'); if (box) box.style.display = 'none';
        const ld = $('#film-loader'); if (ld) ld.style.display = 'none';
      };
      kill(); show();
      if (v) new MutationObserver(kill).observe(v, { attributes: true, attributeFilter: ['src', 'data-src'], childList: true });
      let n = 0; const iv = setInterval(() => { show(); if (++n >= 24) clearInterval(iv); }, 500);
    }
    // már az oldal felépülése közben: amint a film kerete megjelenik
    if (ROUTE === 'video' && SKIP_AD) {
      const early = () => { if ($('#movie-frame')) { skipPreroll(); return true; } return false; };
      if (!early()) { const mo = new MutationObserver(() => { if (early()) mo.disconnect(); }); mo.observe(document, { childList: true, subtree: true });
        document.addEventListener('DOMContentLoaded', () => mo.disconnect(), { once: true }); }
    }
    function toggleTheater() {
      const on = document.documentElement.classList.toggle('nf-theater');
      store.set('nf-theater', on);
      if (on) scrollTo({ top: 0, behavior: 'smooth' });
    }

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
  }

  /* ======================================================================================================
     JobbMintATv
     ====================================================================================================== */
  function runJobbMintATv(GM_getValue, GM_setValue, NF) {


    /* ================= Beállítások ================= */
    const CFG = {
      hideAds: true,        // reklámhelyek (.add) elrejtése – csak CSS
      hero: true,           // forgó kiemelt sáv a főoldalon
      heroCount: 6,
      heroInterval: 9000,
      heroDetails: true,    // leírás/IMDb/évjárat betöltése az adatlapról (munkamenetre gyorsítótárazva)
      searchPageSize: 60,   // ennyi találat jelenik meg egyszerre
      accent: '#e50914',
      trailers: true,       // hivatalos előzetesek (TMDB → YouTube); a Tampermonkey menüből is ki/bekapcsolható
      trailerDelay: 2500,   // ms – ennyi után vált a kép előzetesre a hero-ban
    };

    /* ================= Stílus ================= */
    const CSS = `
  @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
  :root{--nf-bg:#141414;--nf-s1:#181818;--nf-s2:#222;--nf-s3:#2f2f2f;--nf-line:rgba(255,255,255,.08);
    --nf-tx:#e5e5e5;--nf-mut:#a3a3a3;--nf-red:${CFG.accent};--nf-rad:6px;--nf-head:68px;--nf-pad:4%}
  html,body{background:var(--nf-bg)!important;color:var(--nf-tx)!important;
    font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif!important;-webkit-font-smoothing:antialiased}
  body{padding-top:var(--nf-head)!important;margin:0!important;overflow-x:hidden}
  html.nf-home body{padding-top:0!important}
  html.nf-searching body{overflow:hidden!important}
  a{color:inherit;text-decoration:none}
  ::selection{background:var(--nf-red);color:#fff}
  ::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-track{background:transparent}
  ::-webkit-scrollbar-thumb{background:#3a3a3a;border-radius:10px;border:2px solid var(--nf-bg)}::-webkit-scrollbar-thumb:hover{background:#555}
  :focus-visible{outline:2px solid #fff;outline-offset:2px}
  ${CFG.hideAds && AdBlock.on('banners') ? '.add,.ntadbnnrszone{display:none!important}' : ''}

  /* ---------- Fejléc ---------- */
  #header{position:fixed!important;top:0;left:0;right:0;width:auto!important;height:var(--nf-head)!important;z-index:1000;
    display:flex!important;align-items:center;gap:6px;padding:0 var(--nf-pad)!important;box-sizing:border-box;float:none!important;
    background:linear-gradient(180deg,rgba(0,0,0,.8) 10%,rgba(0,0,0,0))!important;transition:background-color .3s,box-shadow .3s}
  #header.nf-solid,html.nf-searching #header{background:rgba(20,20,20,.98)!important;box-shadow:0 2px 16px rgba(0,0,0,.5)}
  #header>*{float:none!important}
  #header a.info{height:auto!important;width:auto!important;display:flex!important;align-items:center;padding:8px!important;border-radius:var(--nf-rad);opacity:.85;transition:opacity .2s,background .2s}
  #header a.info:hover{opacity:1;background:rgba(255,255,255,.08)}
  #header a.info:first-child{margin-right:8px;opacity:1;padding-left:0!important}#header a.info:first-child:hover{background:none}
  #logo{float:none!important;color:var(--nf-red)!important;font:900 26px/1 Inter,sans-serif!important;letter-spacing:-.03em;text-transform:uppercase;margin:0!important}
  #home{display:none!important}
  #header a.info:has(#velet),#header #kereses,#kereses-leugro{display:none!important}
  #velet,#series,#search,#login{float:none!important;width:22px!important;height:22px!important;background-size:contain!important;background-position:center!important;background-repeat:no-repeat!important;filter:brightness(0) invert(1)}
  .nf-nav{display:flex;gap:4px;align-items:center;margin-right:auto}
  .nf-nav a{font:500 15px Inter;color:#d6d6d6;padding:9px 16px;border-radius:999px;transition:background .2s,color .2s}
  .nf-nav a:hover{background:rgba(255,255,255,.1);color:#fff}
  .nf-nav a[aria-current="page"]{background:rgba(255,255,255,.18);font-weight:700;color:#fff}
  #szamol,#szamolvid{display:flex!important;gap:8px;width:auto!important;height:auto!important;margin:0!important}
  #szamol a,#szamolvid a{background:rgba(255,255,255,.08)!important;border:0!important;border-radius:999px!important;padding:6px 12px!important;font-size:12px!important;font-weight:600;color:var(--nf-tx)!important;height:auto!important;line-height:1.2!important}
  #szamol a:hover,#szamolvid a:hover{background:rgba(255,255,255,.16)!important}
  @media (max-width:1100px){#szamol,#szamolvid{display:none!important}}
  @media (max-width:860px){.nf-nav a:not([aria-current]){display:none}}

  /* ---------- Netflix-kereső ---------- */
  #nf-search-form{position:relative;display:flex;align-items:center;width:clamp(200px,26vw,380px);height:44px;margin:0 6px;
    border:1px solid rgba(255,255,255,.35);border-radius:999px;background:rgba(0,0,0,.55);transition:border-color .2s,background .2s}
  #nf-search-form:focus-within{border-color:#fff;background:rgba(0,0,0,.85)}
  #nf-search-form>svg{position:absolute;left:14px;width:20px;height:20px;pointer-events:none;color:#fff}
  #nf-search-form #nf-q{all:unset;box-sizing:border-box;width:100%;height:100%;padding:0 42px 0 44px!important;
    font:500 15px Inter,sans-serif!important;color:#fff!important;background:transparent!important;border:0!important}
  #nf-search-form #nf-q::placeholder{color:rgba(255,255,255,.55)}
  #nf-search-form #nf-q::-webkit-search-cancel-button{display:none}
  #nf-search-form .nf-clear{position:absolute;right:6px;width:32px;height:32px;border:0;border-radius:50%;background:transparent;color:#fff;cursor:pointer;display:none;align-items:center;justify-content:center}
  #nf-search-form .nf-clear:hover{background:rgba(255,255,255,.12)}
  #nf-search-form.nf-has .nf-clear{display:flex}
  #nf-search-form .nf-clear svg{width:18px;height:18px}
  #nf-search *,#nf-rows *{float:none!important}
  #nf-search{position:fixed;inset:var(--nf-head) 0 0 0;z-index:900;background:var(--nf-bg);overflow:auto;padding:22px var(--nf-pad) 60px;box-sizing:border-box}
  #nf-search[hidden]{display:none}
  .nf-s-label{font:500 14px Inter;color:rgba(255,255,255,.55);margin:0 0 12px}
  .nf-chips{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding-bottom:4px;margin-bottom:26px}
  .nf-chips::-webkit-scrollbar{display:none}
  .nf-chip{flex:0 0 auto;display:inline-flex;align-items:center;gap:8px;height:44px;padding:0 20px;border-radius:8px;border:0;cursor:pointer;
    background:rgba(128,128,128,.2);color:rgba(255,255,255,.85);font:600 15px Inter;white-space:nowrap;transition:background .15s,color .15s}
  .nf-chip:hover{background:rgba(128,128,128,.35);color:#fff}
  .nf-chip svg{width:16px;height:16px;opacity:.7}
  .nf-s-status{font:500 14px Inter;color:var(--nf-mut);margin:0 0 14px;min-height:20px}
  .nf-s-status strong{color:#fff}
  .nf-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:24px 8px}
  @media (max-width:640px){.nf-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 6px}}
  .nf-more-btn{display:block;margin:32px auto 0;height:44px;padding:0 28px;border-radius:var(--nf-rad);border:1px solid rgba(255,255,255,.4);background:transparent;color:#fff;font:700 15px Inter;cursor:pointer}
  .nf-more-btn:hover{background:rgba(255,255,255,.1)}
  .nf-skel{aspect-ratio:16/9;border-radius:var(--nf-rad);background:linear-gradient(90deg,#1f1f1f 0%,#2a2a2a 50%,#1f1f1f 100%);background-size:200% 100%;animation:nfShim 1.2s infinite}
  @keyframes nfShim{from{background-position:200% 0}to{background-position:-200% 0}}

  /* ---------- Kártya ---------- */
  .nf-card{position:relative;display:block;border-radius:var(--nf-rad);background:var(--nf-s2);overflow:hidden;
    transition:transform .3s cubic-bezier(.2,.8,.2,1) .15s,box-shadow .3s .15s;aspect-ratio:16/9}
  .nf-card img{display:block;width:100%;height:100%;object-fit:cover}
  .nf-card .nf-ct{position:absolute;left:0;right:0;bottom:0;padding:28px 10px 8px;font:700 13px/1.25 Inter;color:#fff;
    background:linear-gradient(0deg,rgba(0,0,0,.9),rgba(0,0,0,0));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .nf-card .nf-cm{display:flex;gap:8px;font:600 11px Inter;color:#ccc;margin-top:3px;max-height:0;opacity:0;transition:max-height .25s,opacity .25s;overflow:hidden}
  .nf-card .nf-cm .nf-imdb{color:#f5c518}
  .nf-card:focus-visible{transform:scale(1.14);z-index:20;box-shadow:0 14px 36px rgba(0,0,0,.8)}
  @media (hover:none){.nf-card:hover{transform:scale(1.08);z-index:20}}
  .nf-card:hover{filter:brightness(1.08)}
  .nf-card:hover .nf-cm,.nf-card:focus-visible .nf-cm{max-height:20px;opacity:1}
  .nf-badge-s{position:absolute;left:50%;transform:translateX(-50%);bottom:0;z-index:2;background:var(--nf-red);color:#fff;font:800 10px Inter;letter-spacing:.03em;padding:3px 7px;border-radius:3px 3px 0 0;white-space:nowrap}
  .nf-card.nf-has-badge .nf-ct{padding-bottom:22px}
  .nf-top10{position:absolute;top:0;right:0;z-index:2;background:var(--nf-red);color:#fff;font:900 9px/1 Inter;padding:4px 4px 3px;border-radius:0 0 0 3px;text-align:center}
  .nf-top10 b{display:block;font-size:14px}

  /* ---------- Hero ---------- */
  #nf-hero *{float:none!important}
  #nf-hero{position:relative;height:clamp(460px,80vh,780px);overflow:hidden;background:#000}
  #nf-hero .nf-hero-bg{position:absolute;inset:0;background-size:cover;background-position:center 25%;opacity:0;transition:opacity 1.1s ease;transform:scale(1.04)}
  #nf-hero .nf-hero-bg.nf-on{opacity:1;animation:nfKen 14s ease-out forwards}
  @keyframes nfKen{from{transform:scale(1.04)}to{transform:scale(1.12)}}
  #nf-hero::after{content:"";position:absolute;inset:0;pointer-events:none;
    background:linear-gradient(77deg,rgba(0,0,0,.85) 0%,rgba(0,0,0,.45) 38%,rgba(0,0,0,0) 70%),linear-gradient(0deg,var(--nf-bg) 0%,rgba(20,20,20,0) 30%)}
  .nf-hero-content{position:absolute;z-index:2;left:var(--nf-pad);bottom:32%;max-width:min(560px,90%)}
  .nf-hero-kicker{display:flex;align-items:center;gap:10px;font:700 13px Inter;letter-spacing:.14em;text-transform:uppercase;color:#ddd}
  .nf-badge{background:var(--nf-red);color:#fff;padding:4px 7px;border-radius:3px;font:800 12px Inter;letter-spacing:.04em}
  .nf-hero-title{font:900 clamp(34px,5.2vw,72px)/1.02 Inter,sans-serif;letter-spacing:-.03em;margin:14px 0 10px;color:#fff;text-shadow:0 2px 24px rgba(0,0,0,.5)}
  .nf-hero-meta{display:flex;flex-wrap:wrap;gap:12px;font:600 15px Inter;color:#ddd;min-height:20px}
  .nf-hero-meta .nf-imdb{color:#f5c518}.nf-hero-meta .nf-age{border:1px solid rgba(255,255,255,.5);padding:0 6px;border-radius:3px}
  .nf-hero-desc{font:400 16px/1.55 Inter;color:#e5e5e5;margin:14px 0 0;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;text-shadow:0 1px 8px rgba(0,0,0,.6)}
  .nf-hero-actions{display:flex;gap:12px;margin-top:22px;flex-wrap:wrap}
  .nf-btn{display:inline-flex;align-items:center;gap:10px;height:46px;padding:0 26px;border-radius:var(--nf-rad);font:700 17px Inter;cursor:pointer;border:0;transition:transform .15s,background .2s}
  .nf-btn svg{width:22px;height:22px}
  .nf-btn-play{background:#fff;color:#000!important}.nf-btn-play:hover{background:rgba(255,255,255,.78)}
  .nf-btn-ghost{background:rgba(109,109,110,.7);color:#fff!important}.nf-btn-ghost:hover{background:rgba(109,109,110,.45)}
  .nf-btn:active{transform:scale(.97)}
  .nf-hero-dots{position:absolute;z-index:3;right:var(--nf-pad);bottom:36%;display:flex;gap:6px}
  .nf-hero-dots button{width:26px;height:4px;padding:0;border:0;border-radius:2px;background:rgba(255,255,255,.35);cursor:pointer}
  .nf-hero-dots button[aria-current="true"]{background:#fff}

  /* ---------- Főoldal: sorok ---------- */
  html.nf-home #main,html.nf-home #hirek,html.nf-home #sorozatok-menu-leugro{display:none!important}
  #nf-rows{position:relative;z-index:5;margin-top:-16vh;padding-bottom:40px}
  html.nf-home:not(.nf-has-hero) #nf-rows{margin-top:calc(var(--nf-head) + 10px)}
  .nf-row{margin:0 0 3vw;--n:6}
  @media (max-width:1400px){.nf-row{--n:5}}@media (max-width:1100px){.nf-row{--n:4}}@media (max-width:800px){.nf-row{--n:3}}@media (max-width:500px){.nf-row{--n:2}}
  .nf-row-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:0 var(--nf-pad);margin:0 0 4px;position:relative;z-index:2;pointer-events:none}
  .nf-row-head>*{pointer-events:auto}
  .nf-row-title{font:800 clamp(17px,1.5vw,22px) Inter!important;color:#e5e5e5!important;margin:0!important;border:0!important;padding:0!important;background:none!important;letter-spacing:-.01em;display:flex;align-items:baseline;gap:10px}
  .nf-row-title a.nf-more{font:700 13px Inter;color:#54b9c5;opacity:0;transform:translateX(-6px);transition:.25s}
  .nf-row:hover .nf-row-title a.nf-more,.nf-row-title a.nf-more:focus-visible{opacity:1;transform:none}
  .nf-tabs{display:flex;gap:6px;flex-wrap:wrap}
  .nf-tab{height:30px;padding:0 12px;border-radius:999px;border:1px solid rgba(255,255,255,.25);background:transparent;color:#ccc;font:600 12px Inter;cursor:pointer}
  .nf-tab:hover{border-color:#fff;color:#fff}.nf-tab[aria-pressed="true"]{background:#fff;color:#000;border-color:#fff}
  .nf-row-wrap{position:relative}
  .nf-track{display:flex;gap:8px;overflow-x:auto;overflow-y:hidden;scroll-behavior:smooth;scroll-snap-type:x mandatory;scroll-padding:0 var(--nf-pad);
    padding:34px var(--nf-pad);margin:-26px 0;scrollbar-width:none}
  .nf-track::-webkit-scrollbar{display:none}
  .nf-track>*{flex:0 0 calc((100% - (var(--n) - 1) * 8px) / var(--n));scroll-snap-align:start;min-width:0}
  .nf-track.nf-loading{opacity:.4;transition:opacity .2s}
  .nf-arrow{position:absolute;top:8px;bottom:8px;z-index:30;width:calc(var(--nf-pad) - 4px);min-width:36px;border:0;cursor:pointer;color:#fff;
    background:rgba(20,20,20,.6);display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s,background .2s}
  .nf-arrow svg{width:30px;height:30px;transition:transform .2s}
  .nf-arrow:hover{background:rgba(20,20,20,.85)}.nf-arrow:hover svg{transform:scale(1.25)}
  .nf-arrow.prev{left:0;border-radius:0 var(--nf-rad) var(--nf-rad) 0}.nf-arrow.next{right:0;border-radius:var(--nf-rad) 0 0 var(--nf-rad)}
  .nf-row:hover .nf-arrow:not([disabled]){opacity:1}.nf-arrow[disabled]{pointer-events:none}
  /* Top 10 */
  .nf-row.nf-top .nf-track>*{flex-basis:calc((100% - (var(--n) - 1) * 8px) / var(--n) * 1.18)}
  .nf-rank-card{position:relative;display:flex;align-items:center}
  .nf-rank{flex:0 0 40%;margin-right:-4%;text-align:right;font:900 clamp(80px,9vw,150px)/.8 Inter;letter-spacing:-.08em;color:var(--nf-bg);
    -webkit-text-stroke:3px #595959;user-select:none;z-index:0}
  .nf-rank-card .nf-card{flex:0 0 64%;z-index:1}
  /* Közösség */
  .nf-comment{background:var(--nf-s1);border-radius:10px;padding:14px 16px;display:flex;flex-direction:column;gap:6px;min-height:120px;box-sizing:border-box;transition:background .2s}
  .nf-comment:hover{background:var(--nf-s2)}
  .nf-comment .nf-cu{font:700 13px Inter;color:#fff}.nf-comment .nf-cx{font:400 14px/1.45 Inter;color:#ddd;flex:1;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
  .nf-comment .nf-cf{display:flex;justify-content:space-between;gap:8px;font:600 12px Inter;color:var(--nf-mut)}
  .nf-comment .nf-cf b{color:#54b9c5;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .nf-genres{display:flex;flex-wrap:wrap;gap:8px;padding:0 var(--nf-pad);margin-top:12px}
  .nf-genres a{height:40px;display:inline-flex;align-items:center;padding:0 18px;border-radius:8px;background:rgba(128,128,128,.2);font:600 14px Inter;color:#e5e5e5;transition:background .15s}
  .nf-genres a:hover{background:var(--nf-red);color:#fff}
  .nf-actors a{background:transparent;border:1px solid rgba(255,255,255,.2)}
  .nf-actors a:hover{background:rgba(255,255,255,.12)}

  /* ---------- Elrendezés (adatlap és belső oldalak) ---------- */
  #nf-layout{position:relative;z-index:5;display:grid;grid-template-columns:270px minmax(0,1fr) 300px;grid-template-areas:"side main news";gap:32px;
    padding:24px 3% 56px;box-sizing:border-box;max-width:2000px;margin:0 auto;clear:both}
  #nf-layout.nf-noside{grid-template-columns:minmax(0,1fr) 300px;grid-template-areas:"main news"}
  #nf-layout>#sorozatok-menu-leugro{grid-area:side;position:sticky!important;top:calc(var(--nf-head) + 16px);align-self:start;width:auto!important;margin:0!important;
    max-height:calc(100vh - var(--nf-head) - 32px);overflow:auto;background:var(--nf-s1)!important;border-radius:10px;padding:12px;box-sizing:border-box}
  #nf-layout>#main{grid-area:main;float:none!important;width:auto!important;margin:0!important;min-width:0;background:none!important}
  #nf-layout>#hirek{grid-area:news;float:none!important;width:auto!important;margin:0!important;min-width:0;background:none!important}
  #nf-layout>#main>*,#nf-layout>#hirek>*,#nf-layout .ajanlott,#nf-layout .ajanlottdiv{float:none!important}
  #nf-layout .ajanlott{clear:both}
  @media (max-width:1560px){#nf-layout{grid-template-columns:260px minmax(0,1fr);grid-template-areas:"side main" "side news"}
    #nf-layout.nf-noside{grid-template-columns:minmax(0,1fr);grid-template-areas:"main" "news"}
    #nf-layout>#hirek{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:16px;align-items:start}
    #nf-layout>#hirek>h2{grid-column:1 / -1}#nf-layout>#hirek>.box{margin:0!important}}
  @media (max-width:820px){#nf-layout,#nf-layout.nf-noside{grid-template-columns:minmax(0,1fr);grid-template-areas:"main" "news" "side";gap:24px}
    #nf-layout>#sorozatok-menu-leugro{position:static!important;max-height:none}}
  #sorozatok-menu-leugro .kategoriak{display:flex!important;flex-wrap:wrap;gap:4px;height:auto!important;margin:10px 0!important}
  #sorozatok-menu-leugro .kategoriak a{width:auto!important;height:auto!important;float:none!important;background:var(--nf-s2);border:0!important;border-radius:999px;padding:5px 10px!important;font:600 12px Inter;color:var(--nf-mut)!important}
  #sorozatok-menu-leugro .kategoriak a:hover{color:#fff!important;background:var(--nf-s3)}
  #kereses-input2{width:100%!important}#tartalom{height:auto!important}
  #kereses-input2,textarea,input[type=text],input[type=password]{background:var(--nf-s2)!important;color:var(--nf-tx)!important;border:1px solid var(--nf-s3)!important;
    border-radius:var(--nf-rad)!important;padding:10px 12px!important;font:500 14px Inter,sans-serif!important;outline:none;box-sizing:border-box}
  #tartalom a.fckall{display:block;border-radius:8px;transition:background .15s;border:0!important}#tartalom a.fckall:hover{background:var(--nf-s2)}
  #tartalom a.fckall>div{display:grid!important;grid-template-columns:92px 1fr;column-gap:10px;align-items:center;padding:6px!important;font:500 12px/1.35 Inter;color:var(--nf-mut);background:none!important;border:0!important;height:auto!important}
  #tartalom a.fckall>div,#tartalom a.fckall>div *{text-align:left!important}
  #tartalom a.fckall img{grid-row:1 / span 4;width:92px!important;height:52px!important;object-fit:cover;border-radius:4px;margin:0!important;float:none!important}
  #tartalom a.fckall b{color:#fff;font:700 13px Inter}#tartalom a.fckall br{display:none}#tartalom a.fckall span{color:#808080;font-size:11px}
  .ajanlott{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px;height:auto!important;width:100%!important;float:none!important;clear:both;box-sizing:border-box;background:none!important;border:0!important;padding:0!important;margin:30px 0 0!important}
  .ajanlott>h2{grid-column:1 / -1}
  .ajanlottdiv{float:none!important;width:auto!important;height:auto!important;margin:0!important;border-radius:var(--nf-rad);overflow:hidden;background:var(--nf-s2)!important;transition:transform .25s,box-shadow .25s;border:0!important;padding:0!important}
  .ajanlottdiv:hover{transform:scale(1.06);box-shadow:0 12px 28px rgba(0,0,0,.7);z-index:2;position:relative}.ajanlottdiv a{display:block}
  .ajanlottdiv img{display:block;width:100%!important;height:auto!important;aspect-ratio:16/9;object-fit:cover;margin:0!important}
  .ajanlottdiv span{text-align:left!important;display:block;padding:8px 10px 10px;font:600 13px/1.3 Inter;color:#ddd!important;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:none!important}
  h2{font:800 19px Inter!important;color:#fff!important;background:none!important;border:0!important;padding:0!important;margin:0 0 12px!important;letter-spacing:-.01em}
  .box{background:var(--nf-s1)!important;border:0!important;border-radius:10px!important;padding:16px!important;margin:0 0 16px!important;box-shadow:none!important;color:var(--nf-tx)!important;width:auto!important;height:auto!important;float:none!important;box-sizing:border-box}
  #hirek .box{font:500 13px/1.6 Inter}#hirek .box b{color:#fff}#hirek .box a:hover{color:#fff;text-decoration:underline;text-decoration-color:var(--nf-red)}
  .kategoriak_hirek{display:flex!important;flex-wrap:wrap;gap:6px}.kategoriak_hirek>h2{flex-basis:100%}
  .kategoriak_hirek a{display:inline-block;background:var(--nf-s2)!important;border:0!important;border-radius:999px!important;padding:6px 12px!important;font:600 13px Inter!important;color:#ddd!important;margin:0!important}
  .kategoriak_hirek a:hover{background:var(--nf-red)!important;color:#fff!important;text-decoration:none!important}

  /* ---------- Adatlap ---------- */
  html.nf-series #sorozatok-menu-leugro,html.nf-series #hirek,html.nf-series #sorozat_borito,html.nf-series #sorozat_adatlap{display:none!important}
  html.nf-series #main{float:none!important;width:min(1180px,94vw)!important;margin:24px auto 60px!important;background:none!important}
  html.nf-series #main>*{float:none!important}
  #sorozat_adatlap_film *{float:none!important}
  #sorozat_adatlap_film h1{font:900 clamp(26px,3vw,40px)/1.05 Inter!important;color:#fff!important;margin:0 0 4px!important;background:none!important;border:0!important;padding:0!important}
  #sorozat_adatlap_film h1+h1{font:600 16px Inter!important;color:var(--nf-mut)!important;margin-bottom:12px!important}
  #sorozat_adatlap_film>p{font:400 16px/1.65 Inter!important;color:#ddd!important;max-width:80ch;background:none!important;padding:0!important}

  /* ---------- Netflix-adatlap (oldal és ablak) ---------- */
  .nf-detail,.nf-detail *{float:none!important;box-sizing:border-box}
  .nf-detail{clear:both;background:var(--nf-s1);border-radius:10px;overflow:hidden;color:var(--nf-tx);box-shadow:0 10px 50px rgba(0,0,0,.6)}
  .nf-d-hero{position:relative;aspect-ratio:16/8;min-height:300px;background:#000 center 20%/cover no-repeat}
  .nf-d-hero::after{content:"";position:absolute;inset:0;background:linear-gradient(0deg,var(--nf-s1) 0%,rgba(24,24,24,.35) 38%,rgba(0,0,0,0) 65%),linear-gradient(90deg,rgba(0,0,0,.55),rgba(0,0,0,0) 60%)}
  .nf-d-hero-in{position:absolute;z-index:2;left:48px;right:48px;bottom:44px}
  .nf-d-title{font:900 clamp(30px,4.4vw,58px)/1 Inter!important;letter-spacing:-.035em;color:#fff!important;margin:0 0 22px!important;max-width:70%;text-shadow:0 2px 24px rgba(0,0,0,.6);border:0!important;padding:0!important;background:none!important}
  .nf-d-actions{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
  .nf-d-actions .nf-btn{height:44px;border-radius:4px;padding:0 24px 0 18px;font-size:16px}
  .nf-iconbtn{width:42px;height:42px;border-radius:50%;border:2px solid rgba(255,255,255,.5);background:rgba(42,42,42,.6);color:#fff;
    display:inline-flex;align-items:center;justify-content:center;cursor:pointer;transition:border-color .2s,background .2s;padding:0}
  .nf-iconbtn:hover{border-color:#fff;background:rgba(255,255,255,.12)}
  .nf-iconbtn svg{width:20px;height:20px}
  .nf-iconbtn.nf-solid-w{background:#fff;border-color:#fff;color:#000}.nf-iconbtn.nf-solid-w:hover{background:rgba(255,255,255,.8)}
  .nf-d-body{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:16px 40px;padding:0 48px 32px}
  .nf-d-meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;font:500 16px Inter;color:#bcbcbc;margin-bottom:12px}
  .nf-d-meta .nf-imdb{color:#f5c518;font-weight:700}
  .nf-tag{border:1px solid rgba(255,255,255,.4);border-radius:3px;padding:0 6px;font:600 12px/18px Inter;color:#ddd}
  .nf-d-orig{font:700 18px Inter;color:#fff;margin:4px 0 10px}
  .nf-d-desc{font:400 16px/1.55 Inter;color:#e5e5e5;margin:0}
  .nf-d-right p{font:400 14px/1.5 Inter;color:#ddd;margin:0 0 14px;word-break:break-word}
  .nf-d-right .nf-lbl{color:#777}
  .nf-d-right a{color:#ddd;font-weight:600}.nf-d-right a:hover{text-decoration:underline}
  .nf-d-right .nf-more-cast{font-style:italic;color:#fff;cursor:pointer;background:none;border:0;padding:0;font:italic 500 14px Inter}
  .nf-d-eps{padding:8px 48px 40px}
  .nf-d-eps-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:16px;flex-wrap:wrap}
  .nf-d-eps-head h2,.nf-d-eps-head h3{font:800 24px Inter!important;margin:0!important;color:#fff!important;background:none!important;border:0!important;padding:0!important;box-shadow:none!important;width:auto!important}
  .nf-d-select{appearance:none;-webkit-appearance:none;background:#242424 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Cpath fill='%23fff' d='M7 10l5 5 5-5z'/%3E%3C/svg%3E") no-repeat right 12px center/22px;
    border:1px solid #4d4d4d!important;border-radius:4px!important;color:#fff!important;font:700 18px Inter!important;padding:10px 46px 10px 16px!important;cursor:pointer;min-width:160px}
  .nf-eplist{list-style:none;margin:0;padding:0;border-top:1px solid #404040}
  .nf-epi{display:grid;grid-template-columns:44px 150px minmax(0,1fr) auto;align-items:center;gap:18px;padding:18px 16px;border-bottom:1px solid #404040;border-radius:4px;transition:background .15s}
  .nf-epi:hover,.nf-epi.nf-cur{background:#333}
  .nf-ep-n{font:400 24px Inter;color:#d2d2d2;text-align:center}
  .nf-ep-th{position:relative;aspect-ratio:16/9;border-radius:4px;overflow:hidden;background:#2a2a2a}
  .nf-ep-th img{width:100%;height:100%;object-fit:cover;display:block}
  .nf-ep-th span{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s;background:rgba(0,0,0,.35)}
  .nf-ep-th span svg{width:34px;height:34px;padding:7px;border:2px solid #fff;border-radius:50%;background:rgba(0,0,0,.5);color:#fff}
  .nf-epi:hover .nf-ep-th span{opacity:1}
  .nf-ep-t{font:700 16px Inter;color:#fff}.nf-ep-s{font:500 13px Inter;color:#a3a3a3;margin-top:4px}
  .nf-ep-badge{font:700 11px Inter;color:#fff;background:var(--nf-red);padding:3px 7px;border-radius:3px;white-space:nowrap}
  .nf-eps-empty{color:var(--nf-mut);font:500 14px Inter;padding:20px 0}
  @media (max-width:760px){.nf-d-body{grid-template-columns:minmax(0,1fr);padding:0 20px 24px}.nf-d-hero-in{left:20px;right:20px;bottom:24px}.nf-d-eps{padding:8px 20px 32px}
    .nf-epi{grid-template-columns:110px minmax(0,1fr);gap:12px;padding:12px 8px}.nf-ep-n,.nf-ep-badge{display:none}.nf-d-title{max-width:100%}}

  /* ---------- Részletek ablak ---------- */
  #nf-modal{position:fixed;inset:0;z-index:1500;background:rgba(0,0,0,.7);overflow-y:auto;padding:32px 16px;display:flex;justify-content:center;align-items:flex-start}
  #nf-modal[hidden]{display:none}
  #nf-modal .nf-detail{width:min(920px,100%);position:relative;animation:nfPop .25s cubic-bezier(.2,.8,.2,1)}
  @keyframes nfPop{from{transform:scale(.94);opacity:0}to{transform:none;opacity:1}}
  #nf-modal .nf-close{position:absolute;top:16px;right:16px;z-index:5;width:40px;height:40px;border-radius:50%;border:0;background:#181818;color:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer}
  #nf-modal .nf-close svg{width:22px;height:22px}
  #nf-modal .nf-loading-box{width:min(920px,100%);aspect-ratio:16/10;border-radius:10px}
  html.nf-modal body{overflow:hidden!important}

  /* ---------- Mini-kártya (ráhúzásra) ---------- */
  #nf-mini,#nf-mini *{float:none!important;box-sizing:border-box}
  #nf-mini{position:fixed;z-index:1200;background:var(--nf-s1);border-radius:8px;overflow:hidden;box-shadow:0 10px 36px rgba(0,0,0,.8);
    transform-origin:center 30%;animation:nfMini .22s cubic-bezier(.2,.8,.2,1)}
  #nf-mini[hidden]{display:none}
  @keyframes nfMini{from{transform:scale(.7);opacity:0}to{transform:none;opacity:1}}
  #nf-mini .nf-mi-img{display:block;aspect-ratio:16/9;background:#000 center/cover no-repeat;cursor:pointer}
  #nf-mini .nf-mi-body{padding:14px 16px 16px}
  #nf-mini .nf-mi-ctrl{display:flex;gap:8px;align-items:center;margin-bottom:12px}
  #nf-mini .nf-mi-ctrl .nf-iconbtn{width:40px;height:40px}
  #nf-mini .nf-mi-ctrl .nf-mi-x{margin-left:auto}
  #nf-mini .nf-mi-t{font:700 15px Inter;color:#fff;margin-bottom:6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #nf-mini .nf-mi-m{display:flex;flex-wrap:wrap;align-items:center;gap:6px 8px;font:600 13px Inter;color:#bcbcbc;min-height:20px}
  #nf-mini .nf-mi-m .nf-imdb{color:#f5c518}
  #nf-mini .nf-mi-g{font:500 13px Inter;color:#fff;margin-top:8px;min-height:18px}
  #nf-mini .nf-mi-g i{font-style:normal;color:#646464;margin:0 5px}
  #sorozat_borito *{float:none!important}
  #sorozat_borito{float:none!important;width:auto!important;margin:0!important;background:none!important}
  #sorozat_borito>img{width:100%!important;height:auto!important;aspect-ratio:16/9;object-fit:cover;border-radius:10px;display:block}
  #sorozat_adatlap{float:none!important;width:auto!important;margin:0!important;background:none!important;padding:0!important}
  #sorozat_adatlap h1{font:900 clamp(30px,3.6vw,48px)/1.05 Inter!important;color:#fff!important;letter-spacing:-.03em;margin:0 0 4px!important;background:none!important;padding:0!important}
  #sorozat_adatlap h1+h1{font:600 17px Inter!important;color:var(--nf-mut)!important;letter-spacing:0;margin-bottom:16px!important}
  #sorozat_adatlap>p{font:400 16px/1.65 Inter!important;color:#ddd!important;background:none!important;padding:0!important;max-width:75ch}
  #adatlap_menu{display:flex!important;flex-wrap:wrap;gap:24px;background:none!important;margin-top:18px}
  #adatlap_menu>div{float:none!important;width:auto!important;background:var(--nf-s1)!important;border-radius:10px;padding:14px!important;flex:1 1 220px;font:500 13px/1.7 Inter}
  #adatlap_menu a{display:inline-block;background:var(--nf-s2)!important;border:0!important;border-radius:999px;padding:4px 11px!important;margin:3px 2px!important;font:600 12px Inter!important;color:#ddd!important}
  #adatlap_menu a:hover{background:var(--nf-s3)!important;color:#fff!important}
  #navigacio2{background:none!important;width:auto!important;height:auto!important}
  #navcont{display:flex!important;flex-direction:row-reverse;justify-content:flex-start;align-items:center;flex-wrap:wrap;gap:8px;height:auto!important;width:auto!important;background:none!important;padding:0!important;margin:0!important;float:none!important}
  .evad_link_vezerlo{float:none!important;display:inline-flex!important;align-items:center;justify-content:center;gap:6px;height:42px!important;min-width:42px;padding:0 12px!important;box-sizing:border-box;
    border-radius:var(--nf-rad)!important;background:rgba(255,255,255,.09)!important;border:0!important;color:#fff!important;font:700 14px Inter!important;margin:0!important;width:auto!important;transition:background .15s,transform .1s;cursor:pointer}
  .evad_link_vezerlo:hover{background:rgba(255,255,255,.2)!important}.evad_link_vezerlo:active{transform:scale(.96)}
  .evad_link_vezerlo img{filter:brightness(0) invert(1);width:20px!important;height:20px!important;object-fit:contain;margin:0!important}
  .evad_link_vezerlo.elso,.evad_link_vezerlo.kovetkezo{background:#fff!important;color:#000!important;padding:0 20px!important}
  .evad_link_vezerlo.elso:hover,.evad_link_vezerlo.kovetkezo:hover{background:rgba(255,255,255,.8)!important}.evad_link_vezerlo.kovetkezo img{filter:brightness(0)}
  .adresz,#navigacio3>div{display:flex!important;flex-wrap:wrap;align-items:center;gap:6px;height:auto!important;width:auto!important;background:none!important;margin:14px 0 0!important;padding:0!important;float:none!important;border:0!important}
  .adresz a,#navigacio3 a{float:none!important;display:inline-flex!important;align-items:center;justify-content:center;min-width:40px;height:36px!important;padding:0 10px!important;box-sizing:border-box;
    border-radius:var(--nf-rad)!important;background:var(--nf-s2)!important;border:0!important;color:#ddd!important;font:600 14px Inter!important;margin:0!important;width:auto!important;line-height:1!important;transition:background .15s}
  .adresz a:hover,#navigacio3 a:hover{background:var(--nf-s3)!important;color:#fff!important}
  .adresz a:first-child,#navigacio3>div>a:first-child{background:none!important;min-width:84px;justify-content:flex-start;padding:0!important;font:700 12px Inter!important;letter-spacing:.12em;text-transform:uppercase;color:var(--nf-mut)!important;pointer-events:none}
  #navigacio3 a.aktiv_evad:not(:first-child){background:#fff!important;color:#000!important;font-weight:800!important}
  #navigacio3 a.aktiv_resz:not(:first-child){background:var(--nf-red)!important;color:#fff!important;font-weight:800!important}

  /* ---------- Lejátszó ---------- */
  html.nf-player .nf-player-wrap{width:100%!important;background:none!important}
  #main_video{width:min(1280px,94vw)!important;margin:18px auto 56px!important;background:none!important;float:none!important;padding:0!important}
  #video{float:none!important;width:100%!important;height:auto!important;aspect-ratio:16/9;background:#000!important;border-radius:10px;overflow:hidden;margin:0!important;box-shadow:0 30px 90px rgba(0,0,0,.7),0 0 0 1px rgba(255,255,255,.04)}
  #video iframe,#videa_player_iframe{display:block!important;width:100%!important;height:100%!important;border:0!important}
  #nf-titlebar,#nf-titlebar *{float:none!important}
  #nf-titlebar{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px 24px;margin:22px 0 14px}
  #nf-titlebar h1{margin:0;font:900 clamp(26px,3vw,40px)/1.05 Inter;letter-spacing:-.025em;color:#fff}
  #nf-titlebar .nf-ep{display:flex;gap:10px;align-items:center;margin-top:8px;font:600 15px Inter;color:var(--nf-mut)}
  #nf-titlebar .nf-ep strong{color:#fff;background:var(--nf-s2);padding:3px 9px;border-radius:4px;font-weight:700;white-space:nowrap}
  #nf-titlebar .nf-uploader{font:500 13px Inter;color:#808080}#nf-titlebar .nf-uploader a{color:#bbb}
  #navigacio{float:none!important;width:auto!important;height:auto!important;background:none!important;margin:0!important;padding:0!important}
  #navigacio3{float:none!important;width:auto!important;height:auto!important;background:var(--nf-s1)!important;border-radius:10px;padding:6px 16px 16px!important;margin:16px 0 26px!important}
  #navigacio3>div:last-child{max-height:132px;overflow:auto;padding-right:4px!important}
  .nf-keys{flex-basis:100%;order:-1;text-align:right;font:500 12px Inter;color:#777;margin-top:4px}
  .nf-keys kbd{font:700 11px Inter;background:var(--nf-s2);border:1px solid var(--nf-s3);border-bottom-width:2px;border-radius:4px;padding:1px 6px;color:#ccc}
  #video_cim{display:none!important}
  .comment{background:var(--nf-s2)!important;border:0!important;border-radius:8px!important;padding:12px 14px!important;margin:0 0 10px!important;width:auto!important;height:auto!important;float:none!important}
  .comment p{font:400 14px/1.55 Inter!important;color:#ddd!important;margin:6px 0 0!important}
  .date_menu{font:500 12px Inter;color:#888}.date_menu a.user{color:#fff!important;font-weight:700;margin-right:6px}.date_menu a.c_rep{color:#54b9c5!important;margin-left:8px}
  .vote_menu{float:right!important;display:flex;align-items:center;gap:6px;background:var(--nf-s3);border-radius:999px;padding:2px 8px}
  .vote_menu img{filter:brightness(0) invert(.8);width:14px!important;height:14px!important}
  html.nf-theater #main_video{width:100vw!important;margin:0 0 40px!important}
  html.nf-theater #video{border-radius:0;height:calc(100vh - var(--nf-head))!important;aspect-ratio:auto;box-shadow:none}
  html.nf-theater #nf-titlebar,html.nf-theater #navigacio,html.nf-theater #navigacio3,html.nf-theater #main_video>.box,html.nf-theater #nf-vdetail{width:min(1280px,94vw);margin-left:auto!important;margin-right:auto!important}
  /* lejátszó oldal: a filmi.hu-éval azonos adatblokk (a sorozatról / a filmről, részek, szereplők, ajánló, egyéb adatok) */
  #nf-vdetail,#nf-vdetail *{float:none!important}
  #nf-vdetail{clear:both;margin:18px 0 28px;text-align:left}
  #nf-vdetail h2,#nf-vdetail h3,#nf-vdetail p,#nf-vdetail .nf-d-orig,#nf-vdetail .nf-epi>div{text-align:left!important}
  #nf-vdetail .nf-detail{box-shadow:none}
  #nf-vdetail .nf-d-head{display:flex;align-items:flex-end;justify-content:space-between;gap:16px;flex-wrap:wrap;padding:28px 48px 10px}
  #nf-vdetail .nf-d-sub{font:800 13px Inter!important;letter-spacing:.14em;text-transform:uppercase;color:var(--nf-mut)!important;margin:0!important;background:none!important;border:0!important;padding:0!important}
  #nf-vdetail .nf-d-body{padding-top:4px}
  html.nf-vdet:has(#nf-vdetail .nf-d-eps) #navigacio3,html.nf-vdet #sorozat_adatlap_film,html.nf-vdet #sorozat_borito,html.nf-vdet #sorozat_borito_film,html.nf-vdet .ajanlott{display:none!important}
  @media (max-width:760px){#nf-vdetail .nf-d-head{padding:22px 20px 8px}}

  /* ---------- Sorozatok / Filmek böngésző ---------- */
  html.nf-browse #main_kat{display:none!important}
  #nf-browse,#nf-browse *{float:none!important;box-sizing:border-box}
  #nf-browse{padding:0 0 60px;min-height:70vh}
  .nf-b-body{padding:0 var(--nf-pad)}
  .nf-b-head{position:sticky;top:var(--nf-head);z-index:50;display:flex;align-items:center;gap:14px 20px;flex-wrap:wrap;padding:14px var(--nf-pad) 16px;margin:0;
    background:linear-gradient(180deg,var(--nf-bg) 75%,rgba(20,20,20,0))}
  .nf-b-head h1{font:800 clamp(24px,2.4vw,32px)/1 Inter!important;color:#fff!important;margin:0!important;letter-spacing:-.025em;border:0!important;padding:0!important;background:none!important}
  .nf-b-head h1 small{font:600 .55em Inter;color:var(--nf-mut);margin-left:10px;letter-spacing:0}
  .nf-dd{position:relative}
  .nf-dd>button{display:inline-flex;align-items:center;gap:8px;height:36px;padding:0 14px 0 16px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.35);color:#fff;font:600 14px Inter;cursor:pointer;border-radius:999px}
  .nf-dd>button:hover{background:rgba(255,255,255,.12)}.nf-dd>button[aria-expanded="true"] svg{transform:rotate(180deg)}
  .nf-dd>button svg{width:16px;height:16px}
  .nf-dd-menu{position:absolute;top:calc(100% + 6px);left:0;z-index:60;display:flex;flex-direction:column;min-width:220px;max-height:min(62vh,440px);overflow:auto;padding:8px 0;background:#1f1f1f;border-radius:10px;box-shadow:0 14px 34px rgba(0,0,0,.7);scrollbar-width:thin}
  .nf-dd-menu[hidden]{display:none}
  .nf-dd-menu a{font:600 14px/1 Inter;color:#e5e5e5;padding:11px 18px}.nf-dd-menu a:hover{background:rgba(255,255,255,.08);color:#fff}
  .nf-dd-menu a[aria-current]{color:#fff;font-weight:800}
  .nf-seg{display:inline-flex;background:rgba(128,128,128,.2);border-radius:999px;padding:3px;gap:2px}
  .nf-seg a{font:600 13px Inter;color:#ccc;padding:7px 14px;border-radius:999px}.nf-seg a:hover{color:#fff}
  .nf-seg a[aria-current]{background:#fff;color:#000}
  .nf-b-filters{display:flex;align-items:center;gap:12px 22px;flex-wrap:wrap;margin:0 0 22px}
  .nf-b-sort{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
  .nf-b-lbl{font:600 12px Inter;letter-spacing:.1em;text-transform:uppercase;color:var(--nf-mut);margin-right:4px}
  .nf-pill{font:600 13px Inter;color:#ddd;height:32px;display:inline-flex;align-items:center;padding:0 13px;border-radius:999px;border:1px solid rgba(255,255,255,.22)}
  .nf-pill:hover{border-color:#fff;color:#fff}.nf-pill[aria-current]{background:#fff;border-color:#fff;color:#000}
  .nf-b-imdb{display:flex;align-items:center;gap:10px;font:600 13px Inter;color:#ddd}
  .nf-b-imdb input[type=range]{-webkit-appearance:none;appearance:none;width:160px;height:4px;border-radius:2px;background:linear-gradient(90deg,#f5c518 var(--v,0%),#444 var(--v,0%));outline:none;padding:0!important;border:0!important}
  .nf-b-imdb input[type=range]::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;cursor:pointer;box-shadow:0 0 0 3px rgba(0,0,0,.4)}
  .nf-b-imdb input[type=range]::-moz-range-thumb{width:16px;height:16px;border-radius:50%;background:#fff;border:0;cursor:pointer}
  .nf-b-imdb output{min-width:38px;font:800 13px Inter;color:#f5c518}
  .nf-chip-x{display:inline-flex;align-items:center;gap:6px;height:32px;padding:0 6px 0 13px;border-radius:999px;background:var(--nf-red);color:#fff;font:700 13px Inter}
  .nf-chip-x svg{width:16px;height:16px}
  .nf-b-sliders{gap:14px 28px}
  .nf-b-genres{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 26px}
  .nf-b-genres a{height:34px;display:inline-flex;align-items:center;padding:0 14px;border-radius:8px;background:rgba(128,128,128,.2);font:600 13px Inter;color:#e5e5e5;transition:background .15s,color .15s}
  .nf-b-genres a:hover{background:rgba(128,128,128,.38);color:#fff}
  .nf-b-genres a[aria-current]{background:var(--nf-red);color:#fff}
  .nf-b-genres a svg{width:14px;height:14px;margin:0 6px 0 -4px}
  .nf-b-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:36px 8px}
  @media (max-width:640px){.nf-b-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:20px 6px}.nf-view span{display:none}}
  .nf-b-head-r{display:flex;align-items:center;gap:10px;margin-left:auto;flex-wrap:wrap}
  .nf-view a{display:inline-flex;align-items:center;gap:6px}.nf-view svg{width:15px;height:15px}
  .nf-b-rows{padding-top:4px}
  #nf-hero.nf-hero-inset{margin:4px var(--nf-pad) 2.6vw;border-radius:12px;height:clamp(360px,60vh,620px);box-shadow:0 10px 40px rgba(0,0,0,.5)}
  #nf-hero.nf-hero-inset::after{background:linear-gradient(77deg,rgba(0,0,0,.82) 0%,rgba(0,0,0,.4) 40%,rgba(0,0,0,0) 70%),linear-gradient(0deg,rgba(0,0,0,.55) 0%,rgba(0,0,0,0) 35%)}
  #nf-hero.nf-hero-inset .nf-hero-content{left:44px;bottom:11%}
  #nf-hero.nf-hero-inset .nf-hero-dots{right:32px;bottom:9%}
  #nf-hero.nf-hero-inset .nf-mute{right:32px;bottom:calc(9% + 22px)}
  #nf-hero.nf-hero-inset .nf-hero-title{font-size:clamp(30px,4.2vw,60px)}
  .nf-b-more{display:flex;justify-content:center;padding:36px 0 0;min-height:60px}
  .nf-spin{width:34px;height:34px;border-radius:50%;border:3px solid rgba(255,255,255,.15);border-top-color:var(--nf-red);animation:nfSpin .8s linear infinite}
  @keyframes nfSpin{to{transform:rotate(360deg)}}
  .nf-b-empty{font:500 16px Inter;color:var(--nf-mut);padding:40px 0}

  /* ---------- Folytatás ---------- */
  .nf-prog{position:absolute;left:8px;right:8px;bottom:7px;height:3px;background:rgba(255,255,255,.35);border-radius:2px;z-index:3;overflow:hidden}
  .nf-prog i{display:block;height:100%;background:var(--nf-red)}
  .nf-card.nf-has-prog .nf-ct{padding-bottom:18px}
  .nf-cw{position:relative;min-width:0}
  .nf-rm{position:absolute;top:8px;right:8px;z-index:25;width:28px;height:28px;border-radius:50%;background:rgba(0,0,0,.7);border:1px solid rgba(255,255,255,.55);color:#fff;
    display:flex;align-items:center;justify-content:center;cursor:pointer;opacity:0;transition:opacity .2s;padding:0}
  .nf-rm svg{width:14px;height:14px}
  .nf-row[aria-label="Saját előzményeim"] .nf-badge-s{background:#2e7d32}.nf-cw:hover .nf-rm,.nf-rm:focus-visible{opacity:1}
  .nf-ep-th .nf-prog{left:6px;right:6px;bottom:6px}

  /* ---------- Előzetesek ---------- */
  .nf-vid{position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0;transition:opacity .9s ease;background:#000}
  .nf-vid.nf-on{opacity:1}
  .nf-vid iframe{position:absolute;top:50%;left:50%;border:0;transform:translate(-50%,-50%)}
  .nf-mute{position:absolute;z-index:4;width:42px;height:42px;border-radius:50%;border:1.5px solid rgba(255,255,255,.7);background:rgba(0,0,0,.35);color:#fff;
    display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;transition:background .2s,border-color .2s}
  .nf-mute:hover{background:rgba(255,255,255,.12);border-color:#fff}.nf-mute svg{width:20px;height:20px}.nf-mute[hidden]{display:none}
  #nf-hero .nf-mute{right:var(--nf-pad);bottom:calc(36% + 22px)}
  #nf-hero.nf-vid-on .nf-hero-desc{opacity:0;max-height:0;margin:0;transition:opacity .6s,max-height .8s .2s,margin .8s .2s}
  #nf-hero .nf-hero-desc{max-height:5em;transition:opacity .6s,max-height .8s}
  #nf-hero.nf-vid-on .nf-hero-bg{animation-play-state:paused}
  .nf-d-hero .nf-mute{right:48px;bottom:48px}
  .nf-d-hero .nf-replay{right:100px}
  #nf-mini .nf-mi-img{position:relative;overflow:hidden}
  #nf-mini .nf-mi-load{position:absolute;left:0;bottom:0;height:3px;width:30%;background:var(--nf-red);z-index:3;animation:nfLoad 1.1s ease-in-out infinite}
  @keyframes nfLoad{0%{transform:translateX(-100%)}100%{transform:translateX(340%)}}
  #nf-mini .nf-mute{right:10px;bottom:10px;width:34px;height:34px}#nf-mini .nf-mute svg{width:16px;height:16px}
  #nf-toast,#nf-toast *{float:none!important;box-sizing:border-box}
  #nf-toast{position:fixed;right:20px;bottom:20px;z-index:2000;width:min(380px,calc(100vw - 40px));background:#232323;color:#e5e5e5;border-radius:10px;padding:16px 18px;
    box-shadow:0 12px 40px rgba(0,0,0,.7);font:500 14px/1.5 Inter;animation:nfPop .25s}
  #nf-toast b{color:#fff}#nf-toast .nf-ta{display:flex;gap:8px;margin-top:12px;justify-content:flex-end}
  #nf-toast button{height:36px;padding:0 14px;border-radius:4px;border:0;font:700 14px Inter;cursor:pointer;background:rgba(255,255,255,.12);color:#fff}
  #nf-toast button.nf-pri{background:#fff;color:#000}
  .nf-tmdb{display:flex;align-items:center;gap:12px;margin-top:14px;font:500 12px Inter;color:#808080}
  .nf-tmdb img{height:12px;width:auto}

  /* ---------- Lábléc ---------- */
  #footer{background:#0b0b0b!important;color:#808080!important;border:0!important;padding:36px var(--nf-pad)!important;font:500 13px/1.7 Inter!important;width:auto!important;height:auto!important;float:none!important;clear:both}
  #footer *{float:none!important}#footer a{color:#a3a3a3!important}#footer a:hover{color:#fff!important}
  `;
    if (typeof GM_addStyle === 'function') GM_addStyle(CSS + mkFilmCSS);
    else { const s = document.createElement('style'); s.textContent = CSS + mkFilmCSS; (document.head || document.documentElement).appendChild(s); }

    /* ================= Segédek ================= */
    const $ = (s, r = document) => r.querySelector(s);
    const $$ = (s, r = document) => [...r.querySelectorAll(s)];
    const el = (tag, props = {}, kids = []) => {
      const e = document.createElement(tag);
      for (const [k, v] of Object.entries(props)) {
        if (v == null || v === false) continue;
        if (k === 'class') e.className = v; else if (k === 'text') e.textContent = v; else if (k === 'html') e.innerHTML = v;
        else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v);
      }
      for (const c of [].concat(kids)) if (c != null) e.append(c);
      return e;
    };
    const ICON = {
      play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L7.5 3.64A1 1 0 0 0 6 4.5z"/></svg>',
      shuffle: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></svg>',
      theater: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M7 9 4.5 12 7 15M17 9l2.5 3-2.5 3"/></svg>',
      search: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
      close: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
      left: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg>',
      right: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="m9 5 7 7-7 7"/></svg>',
      info: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>',
      down: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m6 9 6 6 6-6"/></svg>',
      plus: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
      check: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
      vol: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/></svg>',
      mute: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="m17 9 5 6M22 9l-5 6"/></svg>',
      replay: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>',
      rows: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="5" width="18" height="5" rx="1"/><rect x="3" y="14" width="18" height="5" rx="1"/></svg>',
      grid: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
      clock: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    };
    const midImg = src => (src || '').replace(/_(lit|big)\.jpg/, '_mid.jpg');
    const slugImg = href => { const m = (href || '').match(/\/online\/([^/?#]+)/); return m ? `/borito/sorozat/${m[1]}_mid.jpg` : ''; };
    const store = {
      get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
      set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    };

    // A szerver windows-1250 / ISO-8859-2 kódolású lekérdezést vár – UTF-8-cal az ékezetes szavakra "Nincs találat!" jön.
    const CP1250 = { 'á':'E1','é':'E9','í':'ED','ó':'F3','ö':'F6','ő':'F5','ú':'FA','ü':'FC','ű':'FB','Á':'C1','É':'C9','Í':'CD','Ó':'D3','Ö':'D6','Ő':'D5','Ú':'DA','Ü':'DC','Ű':'DB','ä':'E4','Ä':'C4','ß':'DF','č':'E8','š':'9A','ž':'9E' };
    const encHU = s => [...s].map(c => CP1250[c] ? '%' + CP1250[c] : (c.charCodeAt(0) < 128 ? encodeURIComponent(c) : '')).join('');
    const decodePage = buf => { try { return new TextDecoder(document.characterSet || 'windows-1250').decode(buf); } catch (e) { return new TextDecoder().decode(buf); } };

    // Kártya
    function card(it) {
      const a = el('a', { class: 'nf-card' + (it.badge ? ' nf-has-badge' : ''), href: it.href, 'aria-label': it.title + (it.sub ? ', ' + it.sub : ''), 'data-play': it.play ? '1' : null });
      const img = el('img', { alt: '', loading: 'lazy', decoding: 'async', src: it.img || slugImg(it.href) });
      img.addEventListener('error', () => { if (it.fallback && img.src.indexOf(it.fallback) < 0) img.src = it.fallback; }, { once: true });
      const t = el('div', { class: 'nf-ct' }, [it.title]);
      const meta = [];
      if (it.imdb) meta.push(el('span', { class: 'nf-imdb', text: 'IMDb ' + it.imdb }));
      if (it.year) meta.push(el('span', { text: it.year }));
      if (it.sub) meta.push(el('span', { text: it.sub }));
      if (it.views) meta.push(el('span', { text: it.views }));
      if (meta.length) t.append(el('div', { class: 'nf-cm' }, meta));
      a.append(img, t);
      if (it.badge) a.append(el('span', { class: 'nf-badge-s', text: it.badge }));
      if (it.top) a.append(el('span', { class: 'nf-top10', html: 'TOP<b>10</b>' }));
      if (it.progress > 0) { a.classList.add('nf-has-prog'); a.append(el('span', { class: 'nf-prog', 'aria-hidden': 'true' }, [el('i', { style: `width:${Math.min(100, Math.max(3, it.progress * 100)).toFixed(1)}%` })])); }
      return a;
    }

    function parseMeta(s) {
      s = (s || '').replace(/\s+/g, ' ');
      return {
        imdb: (s.match(/imdb:\s*([\d.]+)/i) || [])[1] || '',
        year: (s.match(/\b(19|20)\d{2}\b/) || [])[0] || '',
        views: ((s.match(/([\d\s]+)\s*megtekint/) || [])[1] || '').trim(),
        when: (s.match(/^\s*([^[]+?)\s*\[/) || [])[1] || '',
      };
    }

    // A sidebar / keres2 elemszerkezete: <a><div><img alt><b>Cím</b><br>Eredeti<br><span>meta</span></div></a>
    function parseListItem(a) {
      const img = a.querySelector('img'); if (!img) return null;
      const div = a.querySelector('div') || a;
      const b = div.querySelector('b'); const span = div.querySelector('span');
      const orig = [...div.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent.trim()).filter(Boolean).join(' ');
      const metaTxt = span ? span.textContent : '';
      const m = parseMeta(metaTxt);
      return {
        href: a.href || a.getAttribute('href'), title: (img.getAttribute('alt') || (b ? b.textContent : '')).trim(),
        orig, img: midImg(img.getAttribute('src')), fallback: img.getAttribute('src'),
        imdb: m.imdb, year: m.year, views: m.views ? m.views + ' megtekintés' : '', watched: /[tr]oljára\s+megtekintve/i.test(metaTxt), // az oldal néha elgépelve írja: "uroljára"
        extra: span ? [...span.querySelectorAll('*')].map(x => x.textContent.trim()).join(' ') : '',
      };
    }

    /* ================= Fejléc + Netflix-kereső ================= */
    function buildHeader() {
      const h = $('#header'); if (!h || $('.nf-nav', h)) return;
      const path = location.pathname;
      const links = [['Kezdőlap', '/'], ['Sorozatok', '/sorozatok/1/1'], ['Filmek', '/filmek/1/1'], ['Véletlen', '/random']];
      const nav = el('nav', { class: 'nf-nav', 'aria-label': 'Fő menü' }, links.map(([t, u]) => {
        const cur = u === '/' ? path === '/' : path.startsWith(u.split('/1')[0]);
        return el('a', { href: u, 'aria-current': cur ? 'page' : null, text: t });
      }));
      const logo = h.querySelector('a.info'); if (logo) logo.after(nav); else h.prepend(nav);
      const form = el('form', { id: 'nf-search-form', role: 'search', onsubmit: e => e.preventDefault() });
      form.innerHTML = ICON.search + '<input id="nf-q" type="search" autocomplete="off" spellcheck="false" placeholder="' + (NF.extras.hasKey() ? 'Címek, szereplők, rendezők' : 'Címek, eredeti címek') + '" aria-label="Keresés címre, szereplőre vagy rendezőre"><button type="button" class="nf-clear" aria-label="Keresés törlése">' + ICON.close + '</button>';
      nav.after(form);
      form.after(NF.gear());
      const f = () => h.classList.toggle('nf-solid', scrollY > 30);
      addEventListener('scroll', f, { passive: true }); f();
      Search.init(form);
    }

    const Search = {
      q: '', ctrl: null, timer: null, cache: new Map(), results: [], shown: 0, pushed: false,
      init(form) {
        this.form = form; this.input = $('#nf-q', form);
        this.panel = el('section', { id: 'nf-search', hidden: '', 'aria-label': 'Keresési találatok' });
        this.panel.innerHTML = '<p class="nf-s-label"></p><div class="nf-chips" role="list"></div><p class="nf-s-status" aria-live="polite"></p><div class="nf-grid"></div>';
        document.body.append(this.panel);
        this.input.addEventListener('input', () => this.onInput());
        this.input.addEventListener('focus', () => { if (!this.input.value.trim()) this.open(); });
        this.input.addEventListener('blur', () => setTimeout(() => {
          if (!this.input.value.trim() && !this.panel.contains(document.activeElement)) this.close(false);
        }, 150));
        this.input.addEventListener('keydown', e => {
          if (e.key === 'Enter') { const c = $('.nf-grid .nf-card', this.panel); if (c) { this.remember(); location.href = c.href; } }
          else if (e.key === 'ArrowDown') { const c = $('.nf-grid .nf-card', this.panel); if (c) { e.preventDefault(); c.focus(); } }
          else if (e.key === 'Escape') { this.close(true); }
        });
        $('.nf-clear', form).addEventListener('click', () => { this.input.value = ''; this.onInput(); this.input.focus(); });
        this.panel.addEventListener('click', e => { if (e.target.closest('.nf-card')) this.remember(); });
        this.panel.addEventListener('keydown', e => this.gridKeys(e));
        addEventListener('keydown', e => {
          const t = e.target;
          if (e.key === '/' && !(t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) { e.preventDefault(); this.input.focus(); }
          else if (e.key === 'Escape' && !this.panel.hidden && t !== this.input) this.close(true);
        });
        addEventListener('popstate', () => { if (!this.panel.hidden && !/^#q=/.test(location.hash)) this.close(false); });
        // Kategóriák gyorsítótárazása a javaslatokhoz
        const cats = $$('.kategoriak_hirek a[href*="/mind/"]').map(a => [a.textContent.trim(), new URL(a.href).pathname]);
        if (cats.length) store.set('nf-cats', cats);
        const m = location.hash.match(/^#q=(.+)$/);
        if (m) { this.input.value = decodeURIComponent(m[1]); this.onInput(); }
      },
      open() {
        if (!this.panel.hidden) return;
        this.panel.hidden = false; document.documentElement.classList.add('nf-searching');
        if (!this.input.value.trim()) this.renderIdle();
      },
      close(clearInput) {
        this.panel.hidden = true; document.documentElement.classList.remove('nf-searching');
        if (this.ctrl) this.ctrl.abort();
        if (clearInput) { this.input.value = ''; this.form.classList.remove('nf-has'); this.input.blur(); }
        if (/^#q=/.test(location.hash)) {
          if (this.pushed) { this.pushed = false; history.back(); }
          else history.replaceState(history.state, '', location.pathname + location.search);
        }
      },
      setHash(q) {
        const url = location.pathname + location.search + (q ? '#q=' + encodeURIComponent(q) : '');
        if (q && !this.pushed && !/^#q=/.test(location.hash)) { history.pushState({ nfSearch: 1 }, '', url); this.pushed = true; }
        else history.replaceState(history.state, '', url);
      },
      onInput() {
        const q = this.input.value.trim();
        this.form.classList.toggle('nf-has', !!this.input.value);
        clearTimeout(this.timer);
        if (!q) { this.q = ''; if (document.activeElement === this.input) { this.renderIdle(); this.setHash(''); } else this.close(false); return; }
        this.open(); this.setHash(q);
        if (q.length < 2) { this.renderIdle('Írj legalább 2 karaktert…'); return; }
        this.timer = setTimeout(() => this.run(q), 250);
      },
      async fetchHTML(url, signal) { const r = await fetch(url, { signal, credentials: 'same-origin' }); return decodePage(await r.arrayBuffer()); },
      async run(q) {
        if (this.ctrl) this.ctrl.abort();
        const ctrl = this.ctrl = new AbortController();
        this.q = q;
        const grid = $('.nf-grid', this.panel);
        if (!this.cache.has(q)) {
          $('.nf-s-status', this.panel).textContent = 'Keresés…';
          grid.replaceChildren(...Array.from({ length: 12 }, () => el('div', { class: 'nf-skel' })));
        }
        try {
          let data = this.cache.get(q);
          if (!data) {
            const enc = encHU(q);
            const [rich, plain] = await Promise.all([
              this.fetchHTML('/ajax.php?keres2=' + enc, ctrl.signal),
              this.fetchHTML('/ajax.php?keres=' + enc, ctrl.signal).catch(() => ''),
            ]);
            const d1 = new DOMParser().parseFromString('<div>' + rich + '</div>', 'text/html');
            const d2 = new DOMParser().parseFromString('<div>' + plain + '</div>', 'text/html');
            const items = $$('a', d1).map(parseListItem).filter(Boolean)
              .map(it => ({ ...it, href: new URL(it.href, location.origin).href, img: new URL(it.img, location.origin).href, fallback: new URL(it.fallback, location.origin).href }));
            const titles = $$('a', d2).map(a => a.textContent.replace(/\s+/g, ' ').trim()).filter(t => t && !/^nincs találat/i.test(t));
            data = { items, titles };
            this.cache.set(q, data);
          }
          if (ctrl.signal.aborted || q !== this.q) return;
          this.render(q, data);
        } catch (e) {
          if (e.name !== 'AbortError') $('.nf-s-status', this.panel).textContent = 'Hiba történt a keresés közben. Próbáld újra.';
        }
      },
      chips(label, list) {
        $('.nf-s-label', this.panel).textContent = label;
        $('.nf-chips', this.panel).replaceChildren(...list);
        $('.nf-s-label', this.panel).hidden = $('.nf-chips', this.panel).hidden = !list.length;
      },
      chipQuery(text, icon) {
        const b = el('button', { type: 'button', class: 'nf-chip', role: 'listitem', onclick: () => { this.input.value = text; this.onInput(); this.input.focus(); } });
        b.innerHTML = icon || ''; b.append(text);
        return b;
      },
      renderIdle(msg) {
        $('.nf-pp', this.panel)?.remove(); $('.nfx-sec', this.panel)?.remove(); $('.nf-mk-search', this.panel)?.remove(); $('.nfs-sec', this.panel)?.remove();
        const recent = store.get('nf-recent', []);
        const cats = store.get('nf-cats', []);
        const list = [
          ...recent.map(t => this.chipQuery(t, ICON.clock)),
          ...cats.map(([t, u]) => el('a', { class: 'nf-chip', role: 'listitem', href: u, text: t })),
        ];
        this.chips(recent.length ? 'Legutóbbi keresések és műfajok' : 'Böngéssz műfaj szerint', list);
        $('.nf-s-status', this.panel).textContent = msg || (NF.extras.hasKey() ? 'Kezdj el gépelni – címre, eredeti címre, szereplőre vagy rendezőre keresünk.' : 'Kezdj el gépelni – cím vagy eredeti cím alapján keresünk.');
        $('.nf-grid', this.panel).replaceChildren(...popular().slice(0, 18).map(card));
      },
      render(q, data) {
        const low = q.toLowerCase();
        const cats = store.get('nf-cats', []).filter(([t]) => t.toLowerCase().includes(low));
        const seen = new Set(data.items.slice(0, 3).map(i => i.title.toLowerCase()));
        const sugg = data.titles.filter(t => !seen.has(t.toLowerCase()) && t.toLowerCase() !== low).slice(0, 12);
        this.chips('További javaslatok', [
          ...cats.map(([t, u]) => el('a', { class: 'nf-chip', role: 'listitem', href: u, text: t })),
          ...sugg.map(t => this.chipQuery(t)),
        ]);
        const st = $('.nf-s-status', this.panel), grid = $('.nf-grid', this.panel);
        this.results = data.items; this.shown = 0; grid.replaceChildren();
        // szereplő / rendező a TMDB alapján (ha van kulcs)
        $('.nf-pp', this.panel)?.remove();
        if (NF.extras.hasKey()) st.before(NF.extras.peopleBlock(q, { cardW: 210, card,
          findTitle: async t => { const html = await this.fetchHTML('/ajax.php?keres2=' + encHU(t));
            const d = new DOMParser().parseFromString('<div>' + html + '</div>', 'text/html');
            return $$('a', d).map(parseListItem).filter(Boolean).map(it => ({ ...it, href: new URL(it.href, location.origin).href, img: new URL(it.img, location.origin).href, fallback: new URL(it.fallback, location.origin).href })); } },
          () => { if (this.q !== q || data.items.length) return; st.innerHTML = ''; st.append('Cím szerint nincs találat erre: ', el('strong', { text: '„' + q + '”' })); grid.replaceChildren(); }));
        // ami itt nincs meg: a másik oldalon vagy eredeti nyelven (111movies)
        $('.nfx-sec', this.panel)?.remove(); $('.nf-mk-search', this.panel)?.remove(); $('.nfs-sec', this.panel)?.remove();
        const noLocal = () => { if (this.q !== q || data.items.length) return; st.innerHTML = ''; st.append('Ezen az oldalon nincs találat erre: ', el('strong', { text: '„' + q + '”' })); grid.replaceChildren(); };
        grid.after(NF.ext.okBlock(q, noLocal));
        grid.after(NF.ext.searchBlock(q, data.items, noLocal));
        grid.after(Streaming.search(q, noLocal));
        grid.after(Mediaklikk.search(q, noLocal));
        if (!data.items.length) {
          st.innerHTML = ''; st.append('Nincs találat erre: ', el('strong', { text: '„' + q + '”' }), ' – ezek is érdekelhetnek:');
          grid.replaceChildren(...popular().slice(0, 18).map(card));
          return;
        }
        st.innerHTML = ''; st.append(el('strong', { text: data.items.length.toLocaleString('hu-HU') }), ' találat erre: „' + q + '”');
        this.more();
      },
      more() {
        const grid = $('.nf-grid', this.panel);
        $('.nf-more-btn', this.panel)?.remove();
        const next = this.results.slice(this.shown, this.shown + CFG.searchPageSize);
        grid.append(...next.map(it => card({ ...it, sub: it.orig && it.orig !== it.title ? it.orig : '' })));
        this.shown += next.length;
        if (this.shown < this.results.length)
          grid.after(el('button', { type: 'button', class: 'nf-more-btn', text: `További ${Math.min(CFG.searchPageSize, this.results.length - this.shown)} találat`, onclick: () => this.more() }));
      },
      remember() {
        const q = this.input.value.trim(); if (q.length < 2) return;
        store.set('nf-recent', [q, ...store.get('nf-recent', []).filter(x => x.toLowerCase() !== q.toLowerCase())].slice(0, 8));
      },
      gridKeys(e) {
        const cur = e.target.closest('.nf-grid .nf-card'); if (!cur || !/^Arrow/.test(e.key)) return;
        const cards = $$('.nf-grid .nf-card', this.panel); const i = cards.indexOf(cur);
        const cols = cards.filter(c => c.offsetTop === cards[0].offsetTop).length || 1;
        const j = { ArrowRight: i + 1, ArrowLeft: i - 1, ArrowDown: i + cols, ArrowUp: i - cols }[e.key];
        e.preventDefault();
        if (j < 0) { this.input.focus(); return; }
        if (cards[j]) cards[j].focus();
      },
    };

    /* ================= Főoldal adatai ================= */
    let HOME = null;
    function collectHome() {
      if (HOME) return HOME;
      const rows = $$('.lapozda').map(lp => {
        const head = lp.previousElementSibling && lp.previousElementSibling.matches('a.fooldallapozdalink') ? lp.previousElementSibling : null;
        const seen = new Set(); const items = [];
        for (const a of $$('a', lp)) {
          const img = a.querySelector('img'), b = a.querySelector('b');
          if (!img || !b || seen.has(a.href)) continue; seen.add(a.href);
          items.push({ href: a.href, title: b.textContent.trim(), img: midImg(img.getAttribute('src')) });
        }
        return { title: head ? head.textContent.replace(/:\s*$/, '').trim() : '', more: head ? head.href : null, items };
      }).filter(r => r.items.length);
      const watching = $$('.ajanlott .ajanlottdiv a').map(a => ({ href: a.href, title: (a.querySelector('span') || a).textContent.trim(), img: midImg((a.querySelector('img') || {}).src) }));
      const side = $$('#tartalom a.fckall').map(parseListItem).filter(Boolean);
      const boxes = $$('#hirek > .box');
      const byTitle = t => boxes.find(b => (b.querySelector('h2') || {}).textContent?.trim().startsWith(t));
      const eps = (byTitle('Friss részek')?.querySelectorAll('a') || []);
      const episodes = [...eps].map(a => {
        const t = a.textContent.replace(/\s+/g, ' ').trim(); const m = t.match(/^(.*?)\s*(\d+)\.\s*évad\s*(\d+)\.\s*rész/i);
        return { href: a.href, title: m ? m[1] : t, sub: m ? `${m[2]}. évad · ${m[3]}. rész` : '', badge: 'ÚJ RÉSZ' };
      });
      const films = [...(byTitle('Friss filmek')?.querySelectorAll('a') || [])].map(a => ({ href: a.href, title: a.textContent.trim(), badge: 'ÚJ' }));
      const comments = boxes.filter(b => b.querySelector('a.last_comm')).flatMap(b => $$('a.last_comm', b)).map(a => {
        const bs = $$('b', a); const user = (a.querySelector('b.user') || {}).textContent || '';
        const plain = bs.filter(x => !x.classList.contains('user'));
        const title = plain[0] ? plain[0].textContent.trim() : ''; const when = plain[1] ? plain[1].textContent.trim() : '';
        let txt = a.textContent; [user, title, when].forEach(s => { if (s) txt = txt.replace(s, ''); });
        return { href: a.href, user: user.trim(), title, when, text: txt.replace(/\s+/g, ' ').trim() };
      });
      const actors = $$('#hirek a.lista').map(a => [a.textContent.trim(), a.href]);
      const cats = $$('.kategoriak_hirek a[href*="/mind/"]').map(a => [a.textContent.trim(), a.href]);
      HOME = { rows, watching, side, episodes, films, comments, actors, cats };
      try { sessionStorage.setItem('nf-popular', JSON.stringify((rows[0] ? rows[0].items : []).concat(rows[2] ? rows[2].items : []).slice(0, 24))); } catch (e) {}
      return HOME;
    }
    function popular() {
      if ($('.lapozda')) { const H = collectHome(); return H.rows.flatMap(r => r.items).filter((v, i, a) => a.findIndex(x => x.href === v.href) === i); }
      try { return JSON.parse(sessionStorage.getItem('nf-popular') || '[]'); } catch (e) { return []; }
    }

    /* ================= Sorok ================= */
    function row({ title, more, items, top, tabs, render }) {
      const sec = el('section', { class: 'nf-row' + (top ? ' nf-top' : ''), 'aria-label': title });
      const h = el('h2', { class: 'nf-row-title' }, [title]);
      if (more) h.append(el('a', { class: 'nf-more', href: more, text: 'Összes ›' }));
      const head = el('div', { class: 'nf-row-head' }, [h]);
      if (tabs) head.append(tabs);
      const track = el('div', { class: 'nf-track' });
      const prev = el('button', { type: 'button', class: 'nf-arrow prev', 'aria-label': 'Előző', html: ICON.left, disabled: '' });
      const next = el('button', { type: 'button', class: 'nf-arrow next', 'aria-label': 'Következő', html: ICON.right });
      const upd = () => { prev.disabled = track.scrollLeft < 8; next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 8; };
      prev.addEventListener('click', () => track.scrollBy({ left: -track.clientWidth * 0.9 }));
      next.addEventListener('click', () => track.scrollBy({ left: track.clientWidth * 0.9 }));
      track.addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd);
      sec.fill = list => { track.replaceChildren(...list.map(render || ((it, i) => top ? rankCard(it, i) : card(it)))); track.scrollLeft = 0; requestAnimationFrame(upd); };
      sec.track = track;
      sec.append(head, el('div', { class: 'nf-row-wrap' }, [prev, track, next]));
      sec.fill(items);
      return sec;
    }
    function rankCard(it, i) {
      return el('div', { class: 'nf-rank-card' }, [el('span', { class: 'nf-rank', 'aria-hidden': 'true', text: String(i + 1) }), card({ ...it, top: i < 10 })]);
    }
    function commentCard(c) {
      return el('a', { class: 'nf-comment', href: c.href }, [
        el('span', { class: 'nf-cu', text: c.user || 'Vendég' }),
        el('span', { class: 'nf-cx', text: c.text || '…' }),
        el('span', { class: 'nf-cf' }, [el('b', { text: c.title }), el('span', { text: c.when })]),
      ]);
    }

    function buildHome() {
      if (!$('.lapozda') || !$('#hirek') || $('#nf-rows')) return false;
      const H = collectHome();
      document.documentElement.classList.add('nf-home');
      const wrap = el('div', { id: 'nf-rows' });
      const siteWatched = H.side.filter(i => i.watched).map(i => ({ ...i, badge: 'FOLYTATÁS' }));
      Watch.personalRows('all', siteWatched).forEach(r => wrap.append(r));
      wrap.append(Library.row(row));
      NF.extras.homeRows(ADAPTER).forEach(r => wrap.append(r));
      wrap.append(Mediaklikk.homeRow(row));
      H.rows.forEach((r, k) => {
        const isTop = k === 0;
        wrap.append(row({ title: isTop ? 'Top 10 – ' + r.title.toLowerCase() : r.title, more: r.more, items: isTop ? r.items.slice(0, 10) : r.items, top: isTop }));
        if (k === 1 && H.episodes.length) wrap.append(row({ title: 'Friss részek', items: H.episodes }));
        if (k === 3 && H.films.length) wrap.append(row({ title: 'Friss filmek', items: H.films }));
      });
      if (H.watching.length) wrap.append(row({ title: 'Mások most ezt nézik', items: H.watching }));

      // Böngészés: az oldalsáv listája rendezőfülekkel (az eredeti, rejtett gombokat kattintja)
      const sortLinks = $$('#sorozatok-menu-leugro .kategoriak a');
      if (H.side.length) {
        const tabs = el('div', { class: 'nf-tabs', role: 'group', 'aria-label': 'Rendezés' });
        const browse = row({ title: 'Böngészés', items: H.side.filter(i => !i.watched).map(i => ({ ...i, sub: i.orig })), tabs });
        sortLinks.forEach((a, i) => {
          const t = el('button', { type: 'button', class: 'nf-tab', 'aria-pressed': 'false', text: a.textContent.trim() });
          t.addEventListener('click', () => {
            $$('.nf-tab', tabs).forEach(x => x.setAttribute('aria-pressed', String(x === t)));
            browse.track.classList.add('nf-loading');
            a.click();
          });
          tabs.append(t);
        });
        const tart = $('#tartalom');
        if (tart) new MutationObserver(() => {
          clearTimeout(tart._nfT);
          tart._nfT = setTimeout(() => {
            browse.track.classList.remove('nf-loading');
            browse.fill($$('a.fckall', tart).map(parseListItem).filter(Boolean).filter(i => !i.watched).map(i => ({ ...i, sub: i.orig })));
          }, 80);
        }).observe(tart, { childList: true, subtree: true });
        wrap.append(browse);
      }

      if (H.cats.length) {
        const sec = el('section', { class: 'nf-row', 'aria-label': 'Műfajok' }, [el('div', { class: 'nf-row-head' }, [el('h2', { class: 'nf-row-title', text: 'Műfajok' })]),
          el('div', { class: 'nf-genres' }, H.cats.map(([t, u]) => el('a', { href: u, text: t })))]);
        wrap.append(sec);
      }
      if (H.comments.length) wrap.append(row({ title: 'Legutóbbi hozzászólások', items: H.comments, render: commentCard }));
      if (H.actors.length) {
        wrap.append(el('section', { class: 'nf-row', 'aria-label': 'Színészek' }, [el('div', { class: 'nf-row-head' }, [el('h2', { class: 'nf-row-title', text: 'Népszerű színészek' })]),
          el('div', { class: 'nf-genres nf-actors' }, H.actors.map(([t, u]) => el('a', { href: u, text: t })))]));
      }
      const anchor = $('#main'); anchor.before(wrap);
      return true;
    }

    /* ================= Hero ================= */
    function buildHero() {
      if (!CFG.hero || !$('#nf-rows') || $('#nf-hero')) return;
      const H = collectHome(); const src = H.rows[0] || H.rows[1]; if (!src) return;
      const items = src.items.slice(0, CFG.heroCount).map(i => ({ ...i, row: src.title }));
      const hero = createHero(items);
      $('#nf-rows').before(hero);
      document.documentElement.classList.add('nf-has-hero');
    }
    function createHero(items, { badge = i => `TOP ${i + 1}`, inset = false } = {}) {
      const hero = el('section', { id: 'nf-hero', class: inset ? 'nf-hero-inset' : null, 'aria-label': 'Kiemelt' });
      hero.innerHTML = `<div class="nf-hero-bg"></div><div class="nf-hero-bg"></div>
        <div class="nf-hero-content"><div class="nf-hero-kicker"><span class="nf-badge"></span><span class="nf-row-k"></span></div>
        <h1 class="nf-hero-title"></h1><div class="nf-hero-meta"></div><p class="nf-hero-desc"></p>
        <div class="nf-hero-actions"><a class="nf-btn nf-btn-play">${ICON.play}Lejátszás</a><button type="button" class="nf-btn nf-btn-ghost nf-hero-info">${ICON.info}Részletek</button></div></div>
        <div class="nf-hero-dots" role="group" aria-label="Kiemelt elemek"></div>`;
      const bgs = $$('.nf-hero-bg', hero), dots = $('.nf-hero-dots', hero);
      items.forEach((it, i) => dots.append(el('button', { type: 'button', 'aria-label': `${i + 1}. kiemelt: ${it.title}`, onclick: () => { show(i); restart(); } })));
      let cur = -1, layer = 0, timer = null, paused = false, vidT = null, heroVisible = true;
      const bigImg = s => s.replace(/_(mid|lit)\.jpg/, '_big.jpg');
      const muteBtn = Player.muteButton(); muteBtn.hidden = true; hero.append(muteBtn);
      new IntersectionObserver(([en]) => { heroVisible = en.isIntersecting; if (!heroVisible && Player.owns(hero)) Player.stop(); }, { threshold: 0.35 }).observe(hero);
      function heroTrailer(i, d) {
        if (!Trailer.auto() || !d.imdbId) return;
        Trailer.find(d.imdbId).then(k => {
          if (!k || cur !== i) return;
          clearTimeout(vidT);
          vidT = setTimeout(() => {
            if (cur !== i || !heroVisible || document.hidden || document.documentElement.classList.contains('nf-modal') || Player.busyElsewhere(hero)) return;
            Player.mount(hero, k, {
              onStart: () => { hero.classList.add('nf-vid-on'); muteBtn.hidden = false; },
              onEnd: () => { hero.classList.remove('nf-vid-on'); muteBtn.hidden = true; show((cur + 1) % items.length); restart(); },
              onStop: () => { hero.classList.remove('nf-vid-on'); muteBtn.hidden = true; },
            });
          }, CFG.trailerDelay);
        });
      }
      function show(i) {
        clearTimeout(vidT); if (Player.owns(hero)) Player.stop();
        cur = i; const it = items[i]; const next = bgs[layer ^ 1], prev = bgs[layer]; const pre = new Image();
        pre.onload = () => { next.style.backgroundImage = `url("${pre.src}")`; next.classList.add('nf-on'); prev.classList.remove('nf-on'); layer ^= 1; };
        pre.onerror = () => { if (pre.src.indexOf(it.img) < 0) pre.src = it.img; };
        pre.src = bigImg(it.img);
        $('.nf-badge', hero).textContent = badge(i); $('.nf-row-k', hero).textContent = it.row;
        $('.nf-hero-title', hero).textContent = it.title; $('.nf-btn-play', hero).href = it.href;
        $('.nf-hero-meta', hero).textContent = ''; $('.nf-hero-desc', hero).textContent = '';
        $$('button', dots).forEach((d, k) => d.setAttribute('aria-current', k === i ? 'true' : 'false'));
        if (CFG.heroDetails) loadDetails(it).then(d => { if (cur === i && d) { fill(d); heroTrailer(i, d); } });
      }
      function fill(d) {
        if (d.play) { const r = Watch.resume(d); $('.nf-btn-play', hero).href = r ? r.href : d.play; }
        const m = $('.nf-hero-meta', hero); m.replaceChildren();
        [[d.imdb && 'IMDb ' + d.imdb, 'nf-imdb'], [d.year], [d.age && d.age + '+', 'nf-age'], [d.orig]].forEach(([t, c]) => { if (t) m.append(el('span', { class: c, text: t })); });
        $('.nf-hero-desc', hero).textContent = d.desc || '';
      }
      function restart() { clearInterval(timer); timer = setInterval(() => { if (!paused && !document.hidden && !hero.classList.contains('nf-vid-on')) show((cur + 1) % items.length); }, CFG.heroInterval); }
      hero.addEventListener('mouseenter', () => paused = true); hero.addEventListener('mouseleave', () => paused = false);
      $('.nf-hero-info', hero).addEventListener('click', () => Modal.open(items[cur].href));
      show(0); restart();
      return hero;
    }
    /* ================= Adatlap: beolvasás ================= */
    const abs = h => { try { return new URL(h, location.origin).href; } catch (e) { return h; } };
    const seriesRoot = url => { const m = (url || '').match(/^(.*?\/online\/[^/?#]+)/); return m ? m[1] + '/' : url; };
    async function fetchDoc(url, signal) {
      const r = await fetch(url, { credentials: 'same-origin', signal });
      return new DOMParser().parseFromString(decodePage(await r.arrayBuffer()), 'text/html'); // inert: nem futtat szkriptet, nem tölt képet
    }
    function parseEpisodes(doc) {
      const seen = new Set(), list = [];
      for (const a of doc.querySelectorAll('.adresz a[href], #navigacio3 a[href]')) {
        const h = abs(a.getAttribute('href')); const m = h.match(/\/(\d+)_evad\/(\d+)_resz\/?$/);
        if (!m || seen.has(h)) continue; seen.add(h);
        list.push({ href: h, season: +m[1], ep: +m[2] });
      }
      return list.sort((x, y) => x.ep - y.ep);
    }
    function parseDetails(doc, url) {
      const box = doc.querySelector('#sorozat_adatlap, #sorozat_adatlap_film'); if (!box) return null;
      const isFilm = box.id === 'sorozat_adatlap_film';
      const h1 = box.querySelectorAll('h1');
      const menu = box.querySelector('#adatlap_menu') || doc.querySelector('#adatlap_menu');
      const txt = (menu ? menu.textContent : '').replace(/\s+/g, ' ');
      const pick = re => ((txt.match(re) || [])[1] || '').trim();
      const links = sel => menu ? [...menu.querySelectorAll(sel)].map(a => ({ name: a.textContent.trim(), href: abs(a.getAttribute('href')) })) : [];
      const seasons = []; const sseen = new Set();
      for (const a of doc.querySelectorAll('.adresz a[href]')) {
        const h = abs(a.getAttribute('href')); const m = h.match(/\/(\d+)_evad\/?$/);
        if (m && !sseen.has(m[1])) { sseen.add(m[1]); seasons.push({ n: +m[1], href: h }); }
      }
      seasons.sort((x, y) => x.n - y.n);
      const eps = parseEpisodes(doc);
      const root = seriesRoot(url); const slug = (root.match(/\/online\/([^/]+)/) || [])[1] || '';
      const cover = doc.querySelector('#sorozat_borito img');
      const first = doc.querySelector('a.elso[href]'), rnd = doc.querySelector('a.rand[href]');
      const imdbA = menu ? menu.querySelector('a[href*="imdb.com"]') : null;
      const d = {
        url: isFilm ? url : root, slug, isFilm,
        title: (h1[0] ? h1[0].textContent : '').trim(), orig: (h1[1] ? h1[1].textContent : '').trim(),
        desc: ((box.querySelector('p') || {}).textContent || '').trim(),
        year: pick(/Évjárat:\s*(\d{4})/), age: pick(/Korhatár:\s*(\d+)/), imdb: pick(/IMDb:\s*([\d.,]+)/i),
        views: pick(/Látták:\s*([\d ]+)/), watching: pick(/Jelenleg nézik:\s*(\d+)/),
        director: links('a[href*="/rendezo/"]'), cast: links('a[href*="/szinesz/"]'), cats: links('a[href*="/mind/"]'),
        seasons, episodes: eps, epSeason: eps.length ? eps[0].season : null,
        first: first ? abs(first.getAttribute('href')) : '', random: rnd ? abs(rnd.getAttribute('href')) : '',
        imdbId: imdbA ? ((imdbA.getAttribute('href').match(/tt\d{5,10}/) || [])[0] || '') : '',
        img: slug ? `/borito/sorozat/${slug}_big.jpg` : '', fallback: cover ? abs(cover.getAttribute('src')) : (slug ? `/borito/sorozat/${slug}_mid.jpg` : ''),
      };
      d.play = isFilm ? url : (d.first || (seasons[0] ? seasons[0].href : root));
      return d;
    }
    const DCACHE = new Map();
    async function loadDetails(it) {
      const href = typeof it === 'string' ? it : it.href;
      const key = abs(/_evad\//.test(href) ? seriesRoot(href) : href);
      if (DCACHE.has(key)) return DCACHE.get(key);
      let cached = null; try { cached = JSON.parse(sessionStorage.getItem('nfd4:' + key) || 'null'); } catch (e) {}
      if (cached) { DCACHE.set(key, Promise.resolve(cached)); return cached; }
      const pr = fetchDoc(key).then(doc => {
        const d = parseDetails(doc, key);
        if (d) { const { episodes, ...light } = d; try { sessionStorage.setItem('nfd4:' + key, JSON.stringify({ ...light, episodes: [] , epSeason: null })); } catch (e) {} }
        return d;
      }).catch(() => null);
      DCACHE.set(key, pr); return pr;
    }
    const ECACHE = new Map();
    function seasonEpisodes(d, n) {
      if (d.epSeason === n && d.episodes.length) return Promise.resolve(d.episodes);
      const url = `${seriesRoot(d.url)}${n}_evad/`;
      if (!ECACHE.has(url)) ECACHE.set(url, fetchDoc(url).then(parseEpisodes).catch(() => []));
      return ECACHE.get(url);
    }

    /* ================= Adatlap: megjelenítés (Netflix-stílus) ================= */
    function renderDetail(d, { page = false, currentHref = '', inPlayer = false } = {}) {
      const root = el('article', { class: 'nf-detail', 'aria-label': d.title });
      if (inPlayer) root.append(el('div', { class: 'nf-d-head' }, [el('h2', { class: 'nf-d-sub', text: d.isFilm ? 'A filmről' : 'A sorozatról' }), Library.detailButton(d)]));
      const hero = el('div', { class: 'nf-d-hero' });
      const bg = new Image(); bg.onload = () => { hero.style.backgroundImage = `url("${bg.src}")`; };
      bg.onerror = () => { if (d.fallback && bg.src.indexOf(d.fallback) < 0) bg.src = d.fallback; }; bg.src = d.img || d.fallback;
      const res = Watch.resume(d);
      const actions = el('div', { class: 'nf-d-actions' }, [res ? el('a', { class: 'nf-btn nf-btn-play', href: res.href, html: ICON.play + res.label }) : el('a', { class: 'nf-btn nf-btn-play', href: d.play, html: ICON.play + (d.isFilm ? 'Lejátszás' : (d.first ? 'Első rész' : 'Lejátszás')) })]);
      if (d.random) actions.append(el('a', { class: 'nf-iconbtn', href: d.random, title: 'Véletlen rész', 'aria-label': 'Véletlen rész', html: ICON.shuffle }));
      if (page) {
        const fav = menuFavLink();
        if (fav) actions.append(el('button', { type: 'button', class: 'nf-iconbtn', title: 'Kedvencekhez adás', 'aria-label': 'Kedvencekhez adás', html: ICON.plus,
          onclick: e => { fav.click(); e.currentTarget.innerHTML = ICON.check || '✓'; e.currentTarget.title = 'Hozzáadva'; } }));
      } else if (!d.ext) actions.append(el('a', { class: 'nf-iconbtn', href: d.url, title: 'Adatlap megnyitása', 'aria-label': 'Adatlap megnyitása', html: ICON.info }));
      actions.append(Library.detailButton(d));
      hero.append(el('div', { class: 'nf-d-hero-in' }, [el(page ? 'h1' : 'h2', { class: 'nf-d-title', text: d.title }), actions]));
      if (!inPlayer) root.append(hero);
      if (!inPlayer && Trailer.ready() && d.imdbId) {
        const mute = Player.muteButton(); mute.hidden = true;
        const replay = el('button', { type: 'button', class: 'nf-mute nf-replay', hidden: '', 'aria-label': 'Előzetes újrajátszása', title: 'Előzetes', html: ICON.replay });
        hero.append(mute, replay);
        Trailer.find(d.imdbId).then(k => {
          if (!k) return;
          const start = () => {
            if (!root.isConnected) return;
            replay.hidden = true;
            Player.mount(hero, k, {
              onStart: () => { mute.hidden = false; },
              onEnd: () => { mute.hidden = true; replay.hidden = false; },
              onStop: () => { mute.hidden = true; replay.hidden = false; },
            });
          };
          replay.addEventListener('click', start);
          if (Trailer.auto()) setTimeout(() => { if (root.isConnected && !Player.busyElsewhere(hero)) start(); else replay.hidden = false; }, page ? 1500 : 900);
          else replay.hidden = false;
        });
      }

      const meta = el('div', { class: 'nf-d-meta' });
      if (d.year) meta.append(el('span', { text: d.year }));
      if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad' }));
      if (d.age) meta.append(el('span', { class: 'nf-tag', text: d.age + '+' }));
      meta.append(el('span', { class: 'nf-tag', text: 'HD' }));
      if (d.imdb) meta.append(el('span', { class: 'nf-imdb', text: 'IMDb ' + d.imdb }));
      if (d.views) meta.append(el('span', { text: d.views + ' megtekintés' }));
      const left = el('div', { class: 'nf-d-left' }, [meta]);
      if (d.orig && d.orig !== d.title) left.append(el('div', { class: 'nf-d-orig', text: d.orig }));
      if (d.desc) left.append(el('p', { class: 'nf-d-desc', text: d.desc }));
      const right = el('div', { class: 'nf-d-right' });
      const linkLine = (label, list, max) => {
        if (!list.length) return;
        const p = el('p', {}, [el('span', { class: 'nf-lbl', text: label + ': ' })]);
        const show = n => { [...p.childNodes].slice(1).forEach(c => c.remove()); list.slice(0, n).forEach((x, i) => { if (i) p.append(', '); p.append(el('a', { href: x.href, text: x.name })); });
          if (list.length > n) { p.append(', '); p.append(el('button', { type: 'button', class: 'nf-more-cast', text: 'továbbiak', onclick: () => show(list.length) })); } };
        show(max || 99); right.append(p);
      };
      linkLine('Szereplők', d.cast, 4); linkLine('Rendező', d.director); linkLine('Műfajok', d.cats);
      if (d.watching) right.append(el('p', {}, [el('span', { class: 'nf-lbl', text: 'Most nézik: ' }), d.watching + ' néző']));
      root.append(el('div', { class: 'nf-d-body' }, [left, right]));

      if (!d.isFilm && d.seasons.length) {
        const list = el('ol', { class: 'nf-eplist' });
        const head = el('div', { class: 'nf-d-eps-head' }, [el(page ? 'h2' : 'h3', { text: 'Részek' })]);
        head.firstChild.style.cssText = 'font:800 24px Inter;margin:0;color:#fff';
        const cur = currentHref.match(/\/(\d+)_evad\//); let start = cur ? +cur[1] : (d.epSeason || d.seasons[0].n);
        if (!d.seasons.some(x => x.n === start)) start = d.seasons[0].n;
        // az évadválasztó egy évadnál is elkészül (rejtve): a máshol meglévő évadok ebbe kerülnek
        const sel = el('select', { class: 'nf-d-select', 'aria-label': 'Évad választása', hidden: d.seasons.length > 1 ? null : '' }, d.seasons.map(x => el('option', { value: x.n, text: x.n + '. évad', selected: x.n === start ? '' : null })));
        sel.addEventListener('change', () => loadSeason(+sel.value));
        const tag = d.seasons.length > 1 ? null : el('span', { class: 'nf-tag', text: d.seasons[0].n + '. évad' });
        head.append(sel); if (tag) head.append(tag);
        NF.ext.addSeasons(sel, d, () => { sel.hidden = false; if (tag) tag.remove(); });
        const cover = d.ext ? d.fallback : `/borito/sorozat/${d.slug}_mid.jpg`;
        let lgen = 0;
        const loadSeason = async n => {
          const my = ++lgen;
          list.replaceChildren(el('li', { class: 'nf-eps-empty', text: 'Részek betöltése…' }));
          // az itt nem szereplő évadot nem kérjük le; d.ext (Máshol-cím, src/core/ext.js details): itt nincs rész-lista, az addGaps tölti a TMDB-ből
          const eps = !d.ext && d.seasons.some(x => x.n === n) ? await seasonEpisodes(d, n) : [];
          if (my !== lgen) return;
          if (!eps.length) { list.replaceChildren(el('li', { class: 'nf-eps-empty', text: 'Részek keresése máshol…' })); NF.ext.addGaps(list, d, n, cover); return; }
          list.replaceChildren(...eps.map((e, i) => {
            const isCur = currentHref && abs(currentHref).replace(/\/?$/, '/') === e.href.replace(/\/?$/, '/');
            const pg = Watch.progressOf(e.href);
            const th = el('div', { class: 'nf-ep-th' }, [pg > 0 ? el('span', { class: 'nf-prog' }, [el('i', { style: `width:${Math.min(100, pg * 100).toFixed(1)}%` })]) : null, el('img', { alt: '', loading: 'lazy', src: `/borito/sorozat/${d.slug}_mid.jpg` }), el('span', { html: ICON.play })]);
            return el('li', { 'data-ep': e.ep }, [el('a', { class: 'nf-epi' + (isCur ? ' nf-cur' : ''), href: e.href, 'aria-current': isCur ? 'true' : null }, [
              el('span', { class: 'nf-ep-n', text: String(e.ep) }), th,
              el('div', {}, [el('div', { class: 'nf-ep-t', text: e.ep === 0 ? 'Különkiadás / pilot' : `${e.ep}. rész` }), el('div', { class: 'nf-ep-s', text: `${d.title} · ${n}. évad` })]),
              i === eps.length - 1 && n === d.seasons[d.seasons.length - 1].n ? el('span', { class: 'nf-ep-badge', text: 'LEGÚJABB' }) : el('span'),
            ])]);
          }));
          NF.ext.addGaps(list, d, n, cover);
        };
        root.append(el('section', { class: 'nf-d-eps' }, [head, list]));
        loadSeason(start);
      }
      const X = NF.extras.forDetail(ADAPTER, d);
      root.append(X.cast);
      if (inPlayer) {
        // az oldal saját „Hasonló sorozatok / filmek” listája, Netflix-sorként
        const sim = $$('.ajanlott .ajanlottdiv a[href]').map(a => { const href = abs(a.getAttribute('href')); const im = a.querySelector('img');
          return { href, title: ((a.querySelector('span') || {}).textContent || (im && im.alt) || '').trim(), img: im ? abs(im.getAttribute('src')) : slugImg(href) }; }).filter(x => x.title);
        if (sim.length) root.append(el('div', { class: 'nf-x nf-x-rows' }, [row({ title: d.isFilm ? 'Hasonló filmek' : 'Hasonló sorozatok', items: sim })]));
      }
      root.append(X.after);
      return root;
    }
    // Az ajánlónak (közös modul) szükséges oldalspecifikus függvények
    const LCACHE = new Map();
    const cachedDoc = (url, parse) => { if (!LCACHE.has(url)) { LCACHE.set(url, fetchDoc(url).then(parse).catch(() => [])); } return LCACHE.get(url); };
    const ADAPTER = {
      site: 'jmtv',
      row: ({ title, items }) => row({ title, items }),
      categoryItems: (c, ctx) => {
        const slug = ((c && c.href || '').match(/\/mind\/\d+\/\d+\/([^/?#]+)/) || [])[1]; if (!slug) return Promise.resolve([]);
        const type = ctx && ctx.isFilm === true ? 'filmek' : ctx && ctx.isFilm === false ? 'sorozatok' : 'mind';
        return cachedDoc(browseURL({ type, sort: '5', page: '1', cats: [slug], imdb: '', evmin: '', evmax: '' }), parseBrowseItems);
      },
      personItems: c => c && c.href ? cachedDoc(abs(c.href), doc => [...doc.querySelectorAll('a.lista[href]')].map(a => {
        const href = abs(a.getAttribute('href'));
        return { href, title: ((a.querySelector('.cimk') || {}).textContent || '').trim(), imdb: (((a.querySelector('.imdb') || {}).textContent || '').match(/[\d.]+/) || [''])[0],
          year: ((a.querySelector('.egyebekk') || {}).textContent || '').trim(), img: slugImg(href) };
      }).filter(x => x.title)) : Promise.resolve([]),
      watchAll: () => Watch.all(),
      detailsFor: w => loadDetails(w.root || (w.film ? w.href : `/online/${w.slug}/`)),
      siteFields: d => [['Eredeti cím', d.orig && d.orig !== d.title ? d.orig : ''], ['Műfajok', d.cats], ['Rendező (oldal)', d.director], ['Korhatár', d.age ? d.age + ' év' : ''],
        ['IMDb', d.imdb ? d.imdb + ' / 10' : ''], ['Látták', d.views ? d.views + ' alkalommal' : ''], ['Most nézik', d.watching ? d.watching + ' néző' : '']],
    };
    function menuFavLink() { return $$('#adatlap_menu a, #adatlap_menu div').find(x => /kedvencekhez/i.test(x.textContent) && x.children.length === 0) || null; }

    /* ================= Részletek ablak ================= */
    const Modal = {
      box: null, pushed: false, ctrl: 0, last: null,
      ensure() {
        if (this.box) return;
        this.box = el('div', { id: 'nf-modal', hidden: '', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Részletek' });
        this.box.addEventListener('click', e => { if (e.target === this.box) this.close(); });
        this.box.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); this.close(); } });
        document.body.append(this.box);
        addEventListener('popstate', () => { if (!this.box.hidden && location.hash !== '#reszletek') this.close(true); });
      },
      async open(href) {
        this.ensure(); Mini.hide(); Player.stop();
        const id = ++this.ctrl; this.last = document.activeElement;
        this.box.replaceChildren(el('div', { class: 'nf-skel nf-loading-box' }));
        this.box.hidden = false; document.documentElement.classList.add('nf-modal');
        if (location.hash !== '#reszletek') { history.pushState({ nfModal: 1 }, '', location.pathname + location.search + '#reszletek'); this.pushed = true; }
        const d = await (NF.ext.known(href) ? NF.ext.details(href) : loadDetails(href)); // Máshol-cím: az adatok a TMDB-ből
        if (id !== this.ctrl || this.box.hidden) return;
        if (!d) { location.href = href; return; }
        const view = renderDetail(d);
        const close = el('button', { type: 'button', class: 'nf-close', 'aria-label': 'Bezárás', html: ICON.close, onclick: () => this.close() });
        view.prepend(close);
        this.box.replaceChildren(view); this.box.scrollTop = 0; close.focus();
      },
      close(fromPop) {
        if (!this.box || this.box.hidden) return;
        if (Player.cur && this.box.contains(Player.cur.host)) Player.stop();
        this.box.hidden = true; this.box.replaceChildren(); document.documentElement.classList.remove('nf-modal');
        if (!fromPop && this.pushed && location.hash === '#reszletek') history.back();
        this.pushed = false;
        if (this.last && this.last.focus) this.last.focus({ preventScroll: true });
      },
    };
    const isDetailHref = h => /\/online\/[^/?#]+\/?$/.test(new URL(h, location.origin).pathname);
    function hookCardClicks() {
      document.addEventListener('click', e => {
        const a = e.target.closest('#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card');
        if (!a || a.dataset.play || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !(isDetailHref(a.href) || NF.ext.known(a.href))) return;
        e.preventDefault(); Modal.open(a.href);
      });
    }

    /* ================= Mini-kártya (Netflix hover) – a közös váz: src/core/mini.js ================= */
    const Mini = createMini({
      use: () => ({ el, ICON, Modal, Trailer, Player, Watch, loadDetails, Ext: NF.ext }),
      prefetch: isDetailHref,
      width: r => Math.round(r.width * 1.5), // fekvő kép: a mini kép része a kártya fölé nagyít
      top: (r, W) => r.top - (W * 9 / 16 - r.height) / 2 - 6,
      card(c) {
        const ep = c.href.match(/\/(\d+)_evad\/(\d+)_resz/), detail = isDetailHref(c.href);
        return {
          title: c.querySelector('.nf-ct') ? c.querySelector('.nf-ct').firstChild.textContent : '',
          sub: (c.getAttribute('aria-label') || '').split(', ').slice(1).join(', '),
          mark: ep ? `É${ep[1]}:R${ep[2]}` : '', details: detail, opens: detail, resume: d => d.play && detail,
        };
      },
      poster: false,
    });

    /* ================= Előzetesek + háttérképek: TMDB → YouTube – a közös váz: src/core/trailers.js ================= */
    const GMget = (k, d) => { try { return typeof GM_getValue === 'function' ? GM_getValue(k, d) : store.get(k, d); } catch (e) { return d; } };
    const GMset = (k, v) => { try { if (typeof GM_setValue === 'function') GM_setValue(k, v); else store.set(k, v); } catch (e) {} };
    const Trailer = createTrailer({ get: GMget, set: GMset, cfg: CFG, toast, nf: NF });

    const Player = createYtPlayer({ el, ICON, $$, get: GMget, set: GMset, anchor: ':scope > .nf-mute, :scope > .nf-d-hero-in, :scope > .nf-hero-content' });
    addEventListener('message', e => Player.onMessage(e));
    document.addEventListener('visibilitychange', () => { if (document.hidden) Player.stop(); });

    /* ================= Folytatás: utoljára nézett rész + pozíció ================= */
    const fmtTime = t => { t = Math.max(0, Math.round(t)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); };
    const epOf = href => { const m = (href || '').match(/\/(\d+)_evad\/(\d+)_resz/); return m ? { s: +m[1], e: +m[2] } : null; };
    const Watch = {
      all() { return GMget('nf-watch', {}) || {}; },            // sorozatonként/filmenként az utolsó rész
      prog() { return GMget('nf-prog', {}) || {}; },            // részenként a pozíció
      norm: h => abs(h).replace(/[?#].*$/, '').replace(/\/?$/, '/'),
      progressOf(href) { const p = this.prog()[this.norm(href)]; return p && p.dur ? p.t / p.dur : 0; },
      save(slug, entry) {
        const w = this.all(); w[slug] = { ...(w[slug] || {}), ...entry, u: Date.now() };
        const ks = Object.keys(w); if (ks.length > 300) ks.sort((a, b) => w[a].u - w[b].u).slice(0, ks.length - 300).forEach(k => delete w[k]);
        GMset('nf-watch', w);
      },
      saveProg(href, t, dur) {
        const p = this.prog(); p[this.norm(href)] = { t: Math.round(t), dur: Math.round(dur), u: Date.now() };
        const keys = Object.keys(p); if (keys.length > 1500) keys.sort((a, b) => p[a].u - p[b].u).slice(0, keys.length - 1500).forEach(k => delete p[k]);
        GMset('nf-prog', p);
      },
      remove(slug) { if (slug.startsWith('x:')) return NF.ext.removeHistory(slug); const w = this.all(); delete w[slug]; GMset('nf-watch', w); },
      // Hova vigyen a „Folytatás”: a félbehagyott részre, vagy ha végignézted, a következőre
      resumeOf(w) {
        if (!w) return null;
        const finished = w.dur && w.t >= w.dur - 90;
        if (finished && w.next) { const n = w.nextEp || epOf(w.next); return { href: w.next, progress: 0, label: n ? `Következő: É${n.s}:R${n.e}` : 'Következő rész', sub: n ? `Következő: ${n.s}. évad ${n.e}. rész` : 'Következő rész' }; }
        if (finished && !w.next) return null;
        const e = (w.s ? { s: w.s, e: w.e } : epOf(w.href));
        return { href: w.href, progress: w.dur ? w.t / w.dur : 0, label: e ? `Folytatás É${e.s}:R${e.e}` : 'Folytatás', sub: e ? `${e.s}. évad ${e.e}. rész` + (w.t > 30 ? ` · ${fmtTime(w.t)}` : '') : (w.t > 30 ? fmtTime(w.t) : '') };
      },
      resume(d) { return d && d.slug ? this.resumeOf(this.all()[d.slug] || (d.slug.startsWith('x:') ? NF.ext.historyEntries()[d.slug] : null)) : null; },
      continueList(kind = 'all') {
        return Object.entries({ ...this.all(), ...NF.ext.historyEntries() }).sort((a, b) => b[1].u - a[1].u)
          .filter(([, w]) => kind === 'all' || (kind === 'film' ? w.film : !w.film)).slice(0, 24).map(([slug, w]) => {
          const r = this.resumeOf(w); if (!r) return null;
          // a Máshol-címek folytatása közvetlenül indul (data-play), nem az adatlapot nyitja
          return { slug, href: r.href, title: w.title || slug, img: w.img || `/borito/sorozat/${slug}_mid.jpg`, sub: r.sub, progress: r.progress, play: slug.startsWith('x:') };
        }).filter(Boolean);
      },
      // „Folytasd a nézést” + „Saját előzményeim” sorok; kind: 'all' | 'series' | 'film'
      personalRows(kind = 'all', extraContinue = []) {
        const out = [];
        const cw = this.continueList(kind);
        const slugs = new Set(cw.map(i => i.slug));
        const extra = extraContinue.filter(i => !slugs.has((i.href.match(/\/online\/([^/]+)/) || [])[1]));
        if (cw.length || extra.length) {
          const cwRow = row({ title: 'Folytasd a nézést', items: [...cw, ...extra], render: it => it.slug ? this.continueCard(it, () => { if (!cwRow.track.children.length) cwRow.remove(); }) : card(it) });
          out.push(cwRow);
        }
        if (this.historyList(kind).length) {
          const tabs = kind === 'all' ? el('div', { class: 'nf-tabs', role: 'group', 'aria-label': 'Előzmények szűrése' }) : null;
          const hRow = row({ title: 'Saját előzményeim', items: this.historyList(kind), tabs,
            render: it => this.continueCard(it, () => { if (!hRow.track.children.length) hRow.remove(); }) });
          if (tabs) [['all', 'Mind'], ['series', 'Sorozatok'], ['film', 'Filmek']].forEach(([k, label]) => {
            const b = el('button', { type: 'button', class: 'nf-tab', 'aria-pressed': k === 'all' ? 'true' : 'false', text: label });
            b.addEventListener('click', () => { $$('.nf-tab', tabs).forEach(x => x.setAttribute('aria-pressed', String(x === b))); const list = this.historyList(k);
              hRow.fill(list); if (!list.length) hRow.track.replaceChildren(el('p', { class: 'nf-b-lbl', style: 'padding:30px 0', text: k === 'film' ? 'Még nem néztél filmet.' : 'Még nem néztél sorozatot.' })); });
            tabs.append(b);
          });
          out.push(hRow);
        }
        return out;
      },
      // Saját előzmények: minden megnézett cím egyszer, a legutóbbi elöl (sorozat + film)
      historyList(kind = 'all') {
        const ago = u => { const d = Math.floor((Date.now() - u) / 864e5); return d <= 0 ? 'ma' : d === 1 ? 'tegnap' : d < 7 ? d + ' napja' : d < 30 ? Math.floor(d / 7) + ' hete' : Math.floor(d / 30) + ' hónapja'; };
        return Object.entries({ ...this.all(), ...NF.ext.historyEntries() }).sort((a, b) => b[1].u - a[1].u)
          .filter(([, w]) => kind === 'all' || (kind === 'film' ? w.film : !w.film)).slice(0, 40)
          .map(([slug, w]) => {
            const e = (w.s ? { s: w.s, e: w.e } : epOf(w.href)); const pr = w.dur ? w.t / w.dur : 0;
            return { slug, href: w.film || slug.startsWith('x:') ? w.href : `/online/${slug}/`, title: w.title || slug, img: w.img || `/borito/sorozat/${slug}_mid.jpg`,
              sub: (e ? `Utoljára: É${e.s}:R${e.e}` : 'Film') + ' · ' + ago(w.u), progress: pr >= 0.97 ? 1 : pr, badge: pr >= 0.97 ? 'MEGNÉZVE' : '' };
          });
      },
      continueCard(it, onEmpty) {
        const wrapEl = el('div', { class: 'nf-cw' }, [card(it)]);
        wrapEl.append(el('button', { type: 'button', class: 'nf-rm', 'aria-label': `${it.title} eltávolítása a listából`, title: 'Eltávolítás a listából', html: ICON.close,
          onclick: e => { e.preventDefault(); e.stopPropagation(); this.remove(it.slug); Mini.hide(); wrapEl.remove(); if (onEmpty) onEmpty(); } }));
        return wrapEl;
      },
    };

    // Híd a Videa-lejátszóhoz: az oldal saját `videaPlayer` objektumát egy oldal-kontextusú kis szkript éri el (a userscript-sandbox nem látja közvetlenül)
    const VP = {
      ready: false, seq: 0, wait: new Map(),
      inject() {
        if (this.ready) return; this.ready = true;
        addEventListener('nf-vp-res', e => { try { const r = JSON.parse(e.detail); const f = this.wait.get(r.id); if (f) { this.wait.delete(r.id); f(r); } } catch (_) {} });
        const code = `(function(){function P(){try{return typeof videaPlayer!=='undefined'?videaPlayer:null}catch(e){return null}}
          window.addEventListener('nf-vp-cmd',function(e){var d={};try{d=JSON.parse(e.detail)}catch(x){}var p=P(),r={id:d.id};
          try{if(!p){r.err='nop'}else if(d.cmd==='state'){r.t=+p.getCurrentTime()||0;r.dur=+p.getDuration()||0;r.playing=!!p.isPlaying()}
          else if(d.cmd==='seek'){p.seekTo(d.v);r.ok=1}}catch(x){r.err=String(x)}
          window.dispatchEvent(new CustomEvent('nf-vp-res',{detail:JSON.stringify(r)}))});})();`;
        const sc = document.createElement('script'); sc.textContent = code; (document.head || document.documentElement).append(sc); sc.remove();
      },
      call(cmd, v) {
        this.inject(); const id = ++this.seq;
        return new Promise(res => { this.wait.set(id, res); setTimeout(() => { if (this.wait.delete(id)) res(null); }, 800);
          dispatchEvent(new CustomEvent('nf-vp-cmd', { detail: JSON.stringify({ id, cmd, v }) })); });
      },
    };

    // Üzenet a lejátszó-ablaknak és annak beágyazott ablakainak (a nem saját domainű ablakok `frames` listája is bejárható)
    function postToPlayerFrames(msg) {
      const ifr = $('#video iframe'); if (!ifr || !ifr.contentWindow) return;
      const walk = (w, depth) => { try { w.postMessage(msg, '*'); } catch (e) {} if (depth > 3) return; try { for (let i = 0; i < w.frames.length; i++) walk(w.frames[i], depth + 1); } catch (e) {} };
      walk(ifr.contentWindow, 0);
    }
    function isPlayerFrame(src) {
      const ifr = $('#video iframe'); if (!ifr || !src) return false;
      const walk = (w, depth) => { if (w === src) return true; if (depth > 3) return false; try { for (let i = 0; i < w.frames.length; i++) if (walk(w.frames[i], depth + 1)) return true; } catch (e) {} return false; };
      return walk(ifr.contentWindow, 0);
    }

    function trackPlayer() {
      if (!$('#main_video')) return;
      const m = location.pathname.match(/^\/online\/([^/]+)\/?(?:(\d+)_evad\/(\d+)_resz\/?)?$/); if (!m) return;
      const slug = m[1], href = Watch.norm(location.href), ep = m[2] ? { s: +m[2], e: +m[3] } : null;
      const vc = $('#video_cim'); const raw = vc ? [...vc.childNodes].filter(n => n.nodeName !== 'A').map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim() : '';
      const filmH1 = $('#sorozat_adatlap_film h1');
      const title = ((raw.match(/^(.*?)\s*\d+\.\s*évad/i) || [])[1] || (filmH1 && filmH1.textContent) || raw || document.title).trim();
      const nextA = $('#kovetkezo-gyors'); const next = nextA && nextA.href && /_resz/.test(nextA.href) ? Watch.norm(nextA.href) : '';
      const ifr = $('#video iframe'); let host = ''; try { host = ifr ? new URL(ifr.src).host : ''; } catch (e) {}
      const saved = Watch.prog()[href];
      Watch.save(slug, { slug, href, title, img: `/borito/sorozat/${slug}_mid.jpg`, next, t: saved ? saved.t : 0, dur: saved ? saved.dur : 0, film: !ep, host });
      // ajánlóhoz: a cím műfajai és szereplői
      loadDetails(ep ? `/online/${slug}/` : location.href).then(d => { if (d) Watch.save(slug, { root: d.url, cats: d.cats.slice(0, 6).map(c => ({ ref: c.href, name: c.name, href: c.href })), cast: d.cast.slice(0, 5) }); });

      let resumed = !(saved && saved.t > 30 && (!saved.dur || saved.t < saved.dur - 60));
      let last = { t: 0, dur: 0, at: 0 }, lastSaved = 0, PB = null;
      const record = (t, dur, playing) => {
        if (!dur || dur < 60) return;
        last = { t, dur, at: Date.now() };
        if (!resumed) doResume(t);
        if (playing && t > 3) HO.playingHere();
        if (PB) PB.onPos(t, dur, playing);
        if (playing && t > 0 && Date.now() - lastSaved > 4000) { lastSaved = Date.now(); Watch.saveProg(href, t, dur); Watch.save(slug, { t: Math.round(t), dur: Math.round(dur) }); }
      };
      const seekAll = (t, exact) => { VP.call('seek', t); postToPlayerFrames({ nfCmd: 1, cmd: 'seek', t, exact: !!exact }); };
      const doResume = () => {
        resumed = true; seekAll(saved.t);
        toast(`<b>Folytatás ${fmtTime(saved.t)}-tól</b><br>Ott folytatod, ahol legutóbb abbahagytad.`, [['Elölről', () => seekAll(0)], ['Rendben', null, true]]);
        setTimeout(() => $('#nf-toast') && $('#nf-toast').remove(), 9000);
      };

      // 1) Videa: az oldal saját API-ja (híd)
      if (/videa\.hu$/.test(host)) {
        let tries = 0;
        const tick = async () => {
          const r = await VP.call('state');
          if (r && !r.err && r.dur) record(r.t, r.dur, r.playing);
          else if (++tries > 120) return;
          setTimeout(tick, r && r.dur ? 5000 : 1000);
        };
        setTimeout(tick, 1500);
      }
      // 2) Minden lejátszó (Videa, ok.ru, Indavideo, videopark, YouTube): a beágyazott ablakban futó ügynök üzenetei
      addEventListener('message', e => {
        const d = e.data; if (!d || d.nfAgent !== 1 || !isPlayerFrame(e.source)) return;
        if (d.kind === 'pos') record(+d.t || 0, +d.dur || 0, !!d.playing);
        else if (d.kind === 'gone') HO.gone(typeof d.msg === 'string' ? d.msg.slice(0, 160) : '');
        else if (d.kind === 'noembed') HO.show(typeof d.url === 'string' && /^https:\/\/(www\.)?videa\.hu\/videok\//.test(d.url) ? d.url : '');
      });
      // „csak a videa.hu-n nézhető” videók: átvezetés a videa.hu-s oldalra
      const HO = NF.handoff.attach({ host: (ifr && ifr.parentElement) || $('#video') || $('#main_video'), info: async () => {
        const dd = await Promise.race([loadDetails(ep ? `/online/${slug}/` : location.href), new Promise(r => setTimeout(r, 2500))]).catch(() => null);
        const nm2 = next.match(/\/(\d+)_evad\/(\d+)_resz/);
        return { slug, href, title, orig: (dd && dd.orig) || '', year: (dd && dd.year) || '', src: ifr ? ifr.src : '', s: ep ? ep.s : 0, e: ep ? ep.e : 0, next, nextEp: nm2 ? { s: +nm2[1], e: +nm2[2] } : null, isFilm: !ep, imdb: (dd && dd.imdbId) || '', t: (Watch.prog()[href] || {}).t || 0 };
      } });
      // kilépéskor az utolsó ismert pozíció mentése (szinkron, nem kell várni a lejátszóra)
      const flush = () => { if (last.dur && last.t > 0) { Watch.saveProg(href, last.t, last.dur); Watch.save(slug, { t: Math.round(last.t), dur: Math.round(last.dur) }); } };
      addEventListener('pagehide', flush);
      document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
      // részváltás után: a lejátszó magától indul (telefonon némítva, ha a böngésző hanggal nem engedi)
      if (NF.playback.wantAutoplay()) NF.playback.autostart(postToPlayerFrames);
      if (ep) NF.playback.markEpisodeLinks(h => { try { const u = new URL(h); return u.host === location.host && /^\/online\/([^/]+)\/\d+_evad\/\d+_resz\/?$/.test(u.pathname) && u.pathname.split('/')[2] === slug; } catch (e) { return false; } });
      // Bevezető átugrása + automatikus következő rész (közös modul)
      const nm = next.match(/\/(\d+)_evad\/(\d+)_resz/);
      PB = NF.playback.attach({ host: (ifr && ifr.parentElement) || $('#video') || $('#main_video'), imdbP: loadDetails(ep ? `/online/${slug}/` : location.href).then(d => d && d.imdbId),
        s: ep ? ep.s : 0, e: ep ? ep.e : 0, title, next, nextEp: nm ? { s: +nm[1], e: +nm[2] } : null, isFilm: !ep, seek: seekAll, flush, toast });

      // kép a képben (részváltással), eredeti nyelv (111movies), felirat (SubtitleCat)
      const frame = () => $('#video iframe');
      const epOf = u => { const x = String(u).match(/\/online\/([^/]+)\/?(?:(\d+)_evad\/(\d+)_resz)?/); return x ? { slug: x[1], s: x[2] ? +x[2] : 0, e: x[3] ? +x[3] : 0 } : null; };
      const nextEpOf = u => { const x = String(u || '').match(/\/(\d+)_evad\/(\d+)_resz/); return x ? { s: +x[1], e: +x[2] } : null; };
      const resolve = async url => {
        const u = abs(url), doc = await fetchDoc(u), p = epOf(u); if (!p) return null;
        const f = [...doc.querySelectorAll('#video iframe, #videa_player_iframe')].find(x => x.getAttribute('src')); const nA = doc.querySelector('#kovetkezo-gyors');
        const vcd = doc.querySelector('#video_cim'); const rawT = vcd ? [...vcd.childNodes].filter(n => n.nodeName !== 'A').map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim() : '';
        const dd = await loadDetails(p.s ? `/online/${p.slug}/` : u).catch(() => null);
        const nx = nA && nA.getAttribute('href') && /_resz/.test(nA.getAttribute('href')) ? Watch.norm(abs(nA.getAttribute('href'))) : '';
        return { href: Watch.norm(u), slug: p.slug, title: (dd && dd.title) || ((rawT.match(/^(.*?)\s*\d+\.\s*évad/i) || [])[1]) || rawT || p.slug, orig: (dd && dd.orig) || '', s: p.s, e: p.e, isFilm: !p.s,
          next: nx, nextEp: nextEpOf(nx), imdb: (dd && dd.imdbId) || '', img: `/borito/sorozat/${p.slug}_mid.jpg`, src: f ? abs(f.getAttribute('src')) : '' };
      };
      Promise.race([loadDetails(ep ? `/online/${slug}/` : location.href), new Promise(r => setTimeout(r, 3000))]).catch(() => null).then(dd => {
        NF.media.controller({
          sourceChanged: HO.sourceChanged,
          ctx: { href, slug, title, orig: (dd && dd.orig) || '', s: ep ? ep.s : 0, e: ep ? ep.e : 0, isFilm: !ep, next, nextEp: nextEpOf(next), imdb: (dd && dd.imdbId) || '', img: `/borito/sorozat/${slug}_mid.jpg`, src: ifr ? ifr.src : '' },
          frame, host: () => (frame() && frame().parentElement) || $('#video'), resolve,
          save: (c, t, dur) => { Watch.saveProg(c.href, t, dur); Watch.save(c.slug, { slug: c.slug, href: c.href, title: c.title, img: c.img, next: c.next, film: c.isFilm, t: Math.round(t), dur: Math.round(dur) }); },
          prog: h => Watch.prog()[Watch.norm(h)] || null, seek: seekAll, toast,
          ...toolbarMedia,
        });
      });
    }

    function toast(html, actions) {
      $('#nf-toast')?.remove();
      const t = el('div', { id: 'nf-toast', role: 'status', html: '<div></div>' }); t.firstChild.innerHTML = html;
      const row = el('div', { class: 'nf-ta' });
      (actions || [['Rendben', null, true]]).forEach(([label, fn, pri]) => row.append(el('button', { type: 'button', class: pri ? 'nf-pri' : '', text: label, onclick: () => { t.remove(); if (fn) fn(); } })));
      t.append(row); document.body.append(t);
      if (!actions) setTimeout(() => t.remove(), 9000);
    }
    function setupTrailers() {
      if (Trailer.ready()) ['https://www.youtube-nocookie.com', 'https://i.ytimg.com', 'https://www.google.com'].forEach(h => {
        if (!document.querySelector(`link[rel=preconnect][href="${h}"]`)) document.head.append(el('link', { rel: 'preconnect', href: h, crossorigin: '' }));
      });
      // TMDB forrásmegjelölés (kötelező)
      const f = $('#footer');
      if (f && Trailer.ready() && !$('.nf-tmdb', f)) f.append(el('div', { class: 'nf-tmdb' }, [
        el('img', { src: 'https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg', alt: 'TMDB' }),
        'This product uses the TMDB API but is not endorsed or certified by TMDB.',
      ]));
    }

    /* ================= Sorozatok / Filmek böngésző ================= */
    // URL: /{sorozatok|filmek|mind}/{rendezés}/{oldal}/{műfaj}/{x}/{y}/{imdbMin}/{évMin}/{évMax}
    function parseBrowseURL(path) {
      const seg = path.replace(/^\/+/, '').split('/');
      const cats = [seg[3], seg[4], seg[5]].filter(Boolean);
      return { type: seg[0], sort: seg[1] || '1', page: seg[2] || '1', cats, kat: cats[0] || '', imdb: seg[6] || '', evmin: seg[7] || '', evmax: seg[8] || '' };
    }
    function browseURL(st) {
      const c = (st.cats || []).slice(0, 3);
      const tail = [c[0] || '', c[1] || '', c[2] || '', st.imdb, st.evmin, st.evmax];
      while (tail.length && !tail[tail.length - 1]) tail.pop();
      return `/${st.type}/${st.sort}/${st.page}/` + (tail.length ? tail.join('/') + '/' : '');
    }
    function parseBrowseItems(doc) {
      return [...doc.querySelectorAll('#listaf .eltesz_lista_bor a.kocka, #listaf a.kocka')].map(a => {
        const img = a.querySelector('img'); const meta = (a.querySelector('.egyebekk') || (a.parentElement && a.parentElement.querySelector('.egyebekk')) || {}).textContent || ''; // a meta a link mellett van
        const m = parseMeta(meta.replace(/imdb:/i, 'imdb: '));
        const src = img ? abs(img.getAttribute('src')) : '';
        return { href: abs(a.getAttribute('href')), title: ((a.querySelector('.cimk') || {}).textContent || (img && img.alt) || '').trim(),
          img: src, fallback: src.replace(/_big\.jpg/, '_mid.jpg'), imdb: m.imdb, year: m.year, badge: /feliratos/i.test(meta) ? 'FELIRATOS' : '' };
      }).filter((v, i, arr) => v.href && arr.findIndex(x => x.href === v.href) === i);
    }
    const nextPageHref = doc => { const a = [...doc.querySelectorAll('#lapozda a[href]')].find(x => /következő/i.test(x.textContent)); return a ? abs(a.getAttribute('href')) : ''; };

    function buildBrowse() {
      const mk = $('#main_kat'); if (!mk || !$('#listaf') || $('#nf-browse')) return;
      const st = parseBrowseURL(location.pathname);
      if (!/^(sorozatok|filmek|mind)$/.test(st.type)) return;
      // Netflix-szerűen alapból sorok; rács, ha szűrsz, rendezel, lapozol vagy a „Szűrők” nézetet kéred (#racs)
      const filtered = !!(st.cats.length || st.imdb || st.evmin || st.evmax || st.sort !== '1' || st.page !== '1');
      const mode = filtered || location.hash === '#racs' ? 'grid' : 'rows';
      document.documentElement.classList.add('nf-browse');
      const typeName = { sorozatok: 'Sorozatok', filmek: 'Filmek', mind: 'Összes cím' }[st.type];
      const genres = $$('#szuroelrejt a.lka').map(a => {
        const lc = parseBrowseURL(new URL(a.href).pathname).cats;
        const added = lc.filter(c => !st.cats.includes(c)), removed = st.cats.filter(c => !lc.includes(c));
        const slug = added[0] || removed[0] || lc[lc.length - 1] || '';
        return { name: a.textContent.trim(), slug, active: st.cats.includes(slug) };
      }).filter(g => g.slug);
      // az aktív kategóriák (az oldal néha nem listázza az aktívat gombként – ilyenkor a slugból írjuk ki)
      const activeGs = st.cats.map(c => genres.find(g => g.slug === c) || { name: c, slug: c, active: true });
      const catNames = activeGs.map(g => g.name).join(' + ');
      const toggleCat = slug => { const set = st.cats.includes(slug) ? st.cats.filter(c => c !== slug) : [...st.cats, slug].slice(-3); return browseURL({ ...st, page: '1', cats: set }); };
      const sorts = $$('#szuro a.lmisz').map(a => ({ name: a.textContent.trim(), code: a.getAttribute('href') ? parseBrowseURL(new URL(a.href).pathname).sort : st.sort, active: a.classList.contains('aktiv') }));
      const sortNames = { friss: 'Legfrissebb', 'népszerű': 'Népszerű', 'év': 'Évjárat', 'látogató': 'Látogatók', imdb: 'IMDb', cim: 'Cím (A–Z)' };
      const go = patch => { location.href = browseURL({ ...st, page: '1', ...patch }); };

      const root = el('section', { id: 'nf-browse', 'aria-label': typeName });
      // Fejléc: cím + műfaj lenyíló + típusváltó
      const h1 = el('h1', { text: typeName }); if (activeGs.length) h1.append(el('small', { text: catNames }));
      const menu = el('div', { class: 'nf-dd-menu', hidden: '', role: 'menu' }, [
        el('a', { href: browseURL({ ...st, page: '1', cats: [] }), role: 'menuitem', 'aria-current': activeGs.length ? null : 'true', text: 'Összes műfaj' }),
        ...genres.map(g => el('a', { href: browseURL({ ...st, page: '1', cats: [g.slug] }), role: 'menuitem', 'aria-current': st.cats.length === 1 && st.cats[0] === g.slug ? 'true' : null, text: g.name })),
      ]);
      const ddBtn = el('button', { type: 'button', 'aria-haspopup': 'true', 'aria-expanded': 'false' }, [activeGs.length ? catNames : 'Műfajok']);
      ddBtn.insertAdjacentHTML('beforeend', ICON.down);
      ddBtn.addEventListener('click', e => { e.stopPropagation(); menu.hidden = !menu.hidden; ddBtn.setAttribute('aria-expanded', String(!menu.hidden)); });
      document.addEventListener('click', e => { if (!menu.hidden && !menu.contains(e.target)) { menu.hidden = true; ddBtn.setAttribute('aria-expanded', 'false'); } });
      document.addEventListener('keydown', e => { if (e.key === 'Escape' && !menu.hidden) { menu.hidden = true; ddBtn.focus(); } });
      const seg = el('nav', { class: 'nf-seg', 'aria-label': 'Típus' }, ['sorozatok', 'filmek', 'mind'].map(t =>
        el('a', { href: browseURL({ ...st, type: t, page: '1' }), 'aria-current': t === st.type ? 'page' : null, text: { sorozatok: 'Sorozatok', filmek: 'Filmek', mind: 'Mind' }[t] })));
      const view = el('nav', { class: 'nf-seg nf-view', 'aria-label': 'Nézet' }, [
        el('a', { href: `/${st.type}/1/1/`, 'aria-current': mode === 'rows' ? 'page' : null, html: ICON.rows + '<span>Sorok</span>' }),
        el('a', { href: (filtered ? location.pathname : `/${st.type}/1/1/`) + '#racs', 'aria-current': mode === 'grid' ? 'page' : null, html: ICON.grid + '<span>Szűrők</span>' }),
      ]);
      root.append(el('div', { class: 'nf-b-head' }, [h1, el('div', { class: 'nf-dd' }, [ddBtn, menu]), el('div', { class: 'nf-b-head-r' }, [seg, view])]));
      if (mode === 'rows') {
        buildBrowseRows(root, st, genres);
        mk.before(root);
        document.title = typeName + ' · JobbMintATv';
        return;
      }
      const body = el('div', { class: 'nf-b-body' }); root.append(body);

      // Szűrők: rendezés + IMDb-minimum (+ aktív műfaj törlése)
      const sortBox = el('div', { class: 'nf-b-sort', role: 'group', 'aria-label': 'Rendezés' }, [el('span', { class: 'nf-b-lbl', text: 'Rendezés' }),
        ...sorts.map(x => el('a', { class: 'nf-pill', href: browseURL({ ...st, page: '1', sort: x.code }), 'aria-current': (x.active || x.code === st.sort) ? 'true' : null, text: sortNames[x.name] || x.name }))]);
      // Csúszkák: IMDb-minimum és évjárat-tartomány (az oldal saját szűrői; a határokat az eredeti csúszkákból veszi)
      const yIn = id => $('#' + id); const yMinLim = +(yIn('evmin')?.min || 1930), yMaxLim = +(yIn('evmax')?.max || new Date().getFullYear());
      const sliders = { imdb: parseFloat(st.imdb) || 0, evmin: +st.evmin || yMinLim, evmax: +st.evmax || yMaxLim };
      const apply = () => {
        const def = !sliders.imdb && sliders.evmin === yMinLim && sliders.evmax === yMaxLim;
        go(def ? { imdb: '', evmin: '', evmax: '' } : { imdb: String(sliders.imdb), evmin: String(sliders.evmin), evmax: String(sliders.evmax) });
      };
      const mkRange = (label, min, max, step, key, fmt) => {
        const r = el('input', { type: 'range', min: String(min), max: String(max), step: String(step), value: String(sliders[key]), 'aria-label': label });
        const o = el('output');
        const paint = () => { const v = +r.value; r.style.setProperty('--v', ((v - min) / (max - min)) * 100 + '%'); o.textContent = fmt(v); };
        r.addEventListener('input', () => {
          let v = +r.value;
          if (key === 'evmin' && v > sliders.evmax) v = sliders.evmax; if (key === 'evmax' && v < sliders.evmin) v = sliders.evmin;
          r.value = v; sliders[key] = v; paint();
        });
        r.addEventListener('change', apply); paint();
        return el('label', { class: 'nf-b-imdb' }, [el('span', { class: 'nf-b-lbl', text: label }), r, o]);
      };
      const filters = el('div', { class: 'nf-b-filters' }, [sortBox]);
      const sliderRow = el('div', { class: 'nf-b-filters nf-b-sliders' }, [
        mkRange('IMDb min.', 0, 10, 0.5, 'imdb', v => v ? v.toFixed(1) + '+' : 'mind'),
        mkRange('Évjárat-tól', yMinLim, yMaxLim, 1, 'evmin', v => String(v)),
        mkRange('Évjárat-ig', yMinLim, yMaxLim, 1, 'evmax', v => String(v)),
      ]);
      if (sliders.imdb || sliders.evmin !== yMinLim || sliders.evmax !== yMaxLim)
        sliderRow.append(el('a', { class: 'nf-pill', href: browseURL({ ...st, page: '1', imdb: '', evmin: '', evmax: '' }), text: 'Csúszkák alaphelyzetbe' }));
      // Kategóriák: mind látszik, mint az eredeti szűrőn
      const genreRow = el('div', { class: 'nf-b-genres', role: 'group', 'aria-label': 'Kategóriák' }, [
        el('span', { class: 'nf-b-lbl', text: 'Kategóriák (max. 3)' }),
        el('a', { href: browseURL({ ...st, page: '1', cats: [] }), 'aria-current': activeGs.length ? null : 'true', text: 'Összes' }),
        ...genres.map(g => el('a', { href: toggleCat(g.slug), 'aria-pressed': g.active ? 'true' : 'false', 'aria-current': g.active ? 'true' : null,
          title: g.active ? 'Kategória eltávolítása' : (st.cats.length >= 3 ? 'Legfeljebb 3 kategória – a legrégebbi kikerül' : 'Kategória hozzáadása'),
          html: (g.active ? ICON.check : '') + '<span></span>' }, [])).map((a, i) => { a.lastChild.textContent = genres[i].name; return a; }),
      ]);
      body.append(filters, sliderRow, genreRow);

      // Rács + végtelen görgetés
      const grid = el('div', { class: 'nf-b-grid' });
      const first = parseBrowseItems(document);
      if (first.length) grid.append(...first.map(card));
      else grid.append(el('p', { class: 'nf-b-empty', text: 'Ezekkel a szűrőkkel nincs találat. Próbálj másik műfajt vagy alacsonyabb IMDb-határt.' }));
      const more = el('div', { class: 'nf-b-more' });
      body.append(grid, more);
      let next = nextPageHref(document), loading = false;
      const seen = new Set(first.map(i => i.href));
      const loadMore = async () => {
        if (loading || !next) return; loading = true; more.replaceChildren(el('div', { class: 'nf-spin', role: 'status', 'aria-label': 'Továbbiak betöltése' }));
        try {
          const doc = await fetchDoc(next);
          const items = parseBrowseItems(doc).filter(i => !seen.has(i.href)); items.forEach(i => seen.add(i.href));
          grid.append(...items.map(card)); next = items.length ? nextPageHref(doc) : '';
        } catch (e) { more.replaceChildren(el('button', { type: 'button', class: 'nf-more-btn', text: 'Újrapróbálás', onclick: () => { loading = false; loadMore(); } })); return; }
        loading = false; more.replaceChildren();
        if (!next) more.append(el('span', { class: 'nf-b-lbl', text: 'Ennyi volt – a lista végére értél.' }));
      };
      if (next) new IntersectionObserver(en => { if (en[0].isIntersecting) loadMore(); }, { rootMargin: '900px 0px' }).observe(more);
      mk.before(root);
      document.title = typeName + (activeGs.length ? ' – ' + catNames : '') + ' · JobbMintATv';
    }

    function buildBrowseRows(root, st, genres) {
      const first = parseBrowseItems(document);
      if (CFG.hero && first.length) root.append(createHero(first.slice(0, CFG.heroCount).map(i => ({ ...i, row: 'Legfrissebb' })), { badge: () => 'ÚJ', inset: true }));
      const box = el('div', { class: 'nf-b-rows' });
      Watch.personalRows(st.type === 'sorozatok' ? 'series' : st.type === 'filmek' ? 'film' : 'all').forEach(r => box.append(r));
      if (first.length) box.append(row({ title: 'Legfrissebb', more: `/${st.type}/1/1/#racs`, items: first.slice(0, 30) }));
      const defs = [
        { title: 'Top 10 – most népszerű', sort: '5', top: true },
        { title: 'Legjobbra értékelt', sort: '2' },
        { title: 'A legtöbben nézték', sort: '4' },
        ...genres.map(g => ({ title: cap(g.name), sort: '5', cats: [g.slug] })),
      ];
      defs.forEach(d => box.append(lazyRow(d, st)));
      root.append(box);
    }
    // A sor akkor tölt be, amikor a közelébe görgetsz (nem kér le egyszerre 30 oldalt)
    function lazyRow(def, st) {
      const url = browseURL({ ...st, sort: def.sort, page: '1', cats: def.cats || [], imdb: '', evmin: '', evmax: '' });
      const sec = row({ title: def.title, more: url, items: [], top: def.top });
      sec.track.replaceChildren(...Array.from({ length: 6 }, () => el('div', { class: 'nf-skel' })));
      const io = new IntersectionObserver(async en => {
        if (!en[0].isIntersecting) return; io.disconnect();
        try {
          const items = parseBrowseItems(await fetchDoc(url));
          if (!items.length) { sec.remove(); return; }
          sec.fill(def.top ? items.slice(0, 10) : items.slice(0, 30));
        } catch (e) { sec.remove(); }
      }, { rootMargin: '500px 0px' });
      io.observe(sec);
      return sec;
    }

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

    /* ================= Lejátszó ================= */
    function buildPlayer() {
      const mv = $('#main_video'); if (!mv) return;
      document.documentElement.classList.add('nf-player'); mv.parentElement.classList.add('nf-player-wrap');
      const vc = $('#video_cim'), nav = $('#navigacio');
      if (vc && nav && !$('#nf-titlebar')) {
        const up = vc.querySelector('a');
        const raw = [...vc.childNodes].filter(n => n !== up).map(n => n.textContent).join(' ').replace(/\s+/g, ' ').trim();
        const m = raw.match(/^(.*?)\s*(\d+)\.\s*évad\s*(\d+)\.\s*rész/i);
        const left = el('div', {}, [el('h1', { text: m ? m[1] : raw })]);
        if (m) { left.append(el('div', { class: 'nf-ep' }, [el('strong', { text: `${m[2]}. évad` }), el('strong', { text: `${m[3]}. rész` })])); document.title = `${m[1]} · É${m[2]} R${m[3]}`; }
        const bar = el('div', { id: 'nf-titlebar' }, [left]);
        if (up) bar.append(el('div', { class: 'nf-uploader' }, ['Feltöltő: ', up.cloneNode(true)]));
        nav.before(bar);
      }
      const nc = $('#navcont');
      const natives = nc ? $$('a', nc) : [];
      const prev = natives.find(a => /előző/i.test(a.getAttribute('info') || ''));
      const next = nc?.querySelector('#kovetkezo-gyors, .kovetkezo, .elso');
      const detail = nc?.querySelector('.adatlap'), random = nc?.querySelector('.random'), upload = nc?.querySelector('.feltolt');
      const auto = nc?.querySelector('#aut_play'), sleep = nc?.querySelector('#lapozmen');
      const actions = { details: detail?.href || (() => $('#nf-vdetail')?.scrollIntoView({ behavior: 'smooth' })), theater: toggleTheater };
      if (/_resz\/?$/.test(location.pathname)) Object.assign(actions, {
        prev: prev?.href || null, next: next?.href || null,
        episodes: () => ($('#nf-vdetail .nf-d-eps') || $('#navigacio3'))?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
        random: random?.href || null, auto: auto ? () => auto.click() : null, sleep: sleep ? () => sleep.click() : null,
      });
      else if (next?.href) actions.next = next.href;
      if (upload?.href) actions.upload = upload.href;
      const tools = playerToolbar(actions);
      const titlebar = $('#nf-titlebar');
      if (titlebar) titlebar.append(tools); else (nav || mv).after(tools);
      for (const [key, node] of Object.entries({ prev, next, details: detail, random, auto, sleep, upload })) {
        if (!node || !actions[key]) continue;
        node.dataset.nfDelegate = '';
        if (key !== 'auto' && key !== 'sleep') continue;
        const button = tools.querySelector(`[data-action="${key}"]`);
        const sync = () => {
          const state = node.textContent.trim();
          button.title = node.getAttribute('info') || (key === 'auto' ? 'Automatikus lejátszás' : 'Alvó mód');
          button.setAttribute('aria-label', (key === 'sleep' ? 'Alvó mód – ' : '') + button.title);
          if (key === 'sleep' && /^[1-3]$/.test(state)) button.dataset.count = state; else delete button.dataset.count;
          button.setAttribute('aria-pressed', String(key === 'sleep' ? !!button.dataset.count : state === 'A'));
        };
        sync(); new MutationObserver(sync).observe(node, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['info'] });
      }
      if (nc) nc.append(el('div', { class: 'nf-keys', html: '<kbd>N</kbd> következő &nbsp; <kbd>P</kbd> előző &nbsp; <kbd>T</kbd> mozi mód &nbsp; <kbd>/</kbd> keresés' }));
      if (store.get('nf-theater', false)) document.documentElement.classList.add('nf-theater');
      buildPlayerDetail();
      const findNav = re => $$('#navcont a').find(a => re.test((a.getAttribute('info') || '') + ' ' + a.className + ' ' + a.textContent));
      addEventListener('keydown', e => {
        const t = e.target;
        if (document.documentElement.classList.contains('nf-searching') || document.documentElement.classList.contains('nf-modal') || e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
        const k = e.key.toLowerCase();
        if (k === 'n') { const a = $('#kovetkezo-gyors') || findNav(/következő/i); if (a && a.href) { NF.playback.markAutoplay(a.href); location.href = a.href; } }
        else if (k === 'p') { const a = findNav(/előző/i); if (a && a.href) { NF.playback.markAutoplay(a.href); location.href = a.href; } }
        else if (k === 't') toggleTheater();
        else if (k === 'escape' && document.documentElement.classList.contains('nf-theater')) toggleTheater();
      });
    }
    // a lejátszó alatti adatblokk: filmnél az oldal saját adatlapjából, résznél a sorozat adatlapjából (gyorsítótárból)
    function buildPlayerDetail() {
      if ($('#nf-vdetail')) return;
      const filmBox = $('#sorozat_adatlap_film');
      const m = location.pathname.match(/^\/online\/([^/]+)\/\d+_evad\//);
      const dp = filmBox ? Promise.resolve(parseDetails(document, location.href)) : m ? loadDetails(`/online/${m[1]}/`) : Promise.resolve(null);
      dp.then(d => {
        if (!d || $('#nf-vdetail')) return;
        const anchor = $('#navigacio3') || $('#navigacio') || $('#video'); if (!anchor) return;
        if (filmBox && !$('#nf-titlebar')) {
          const left = el('div', {}, [el('h1', { text: d.title })]);
          const meta = [d.year, d.imdb ? 'IMDb ' + d.imdb : ''].filter(Boolean);
          if (meta.length) left.append(el('div', { class: 'nf-ep' }, meta.map(t => el('strong', { text: t }))));
          const bar = el('div', { id: 'nf-titlebar' }, [left]);
          // a gombsor már kint van (a buildPlayer a navigáció után tette, mert akkor még nem volt címsor): ide, a cím mellé
          const tools = $('#nf-player-tools'); if (tools) bar.append(tools);
          ($('#navigacio') || anchor).before(bar);
          document.title = d.title + ' · JobbMintATv';
        }
        anchor.after(el('div', { id: 'nf-vdetail' }, [renderDetail(d, { page: true, currentHref: location.href, inPlayer: true })]));
        document.documentElement.classList.add('nf-vdet');
      }).catch(() => {});
    }
    function toggleTheater() {
      const on = document.documentElement.classList.toggle('nf-theater');
      store.set('nf-theater', on);
      if (on) scrollTo({ top: 0, behavior: 'smooth' });
    }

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
  }
})();

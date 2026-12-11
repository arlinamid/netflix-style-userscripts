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


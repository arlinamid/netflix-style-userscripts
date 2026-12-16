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

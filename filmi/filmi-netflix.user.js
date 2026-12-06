// ==UserScript==
// @name         Filmi.hu – Netflix-stílus
// @namespace    https://github.com/arlinamid
// @version      1.2.0
// @description  Netflix-stílusú filmi.hu: forgó hero előzetesekkel, teljes szélességű sorok (Top 10, Folytasd, Saját előzmények, műfajok), élő Netflix-kereső, részletek ablak évadválasztóval, mini-kártya előzetessel, szűrhető böngésző és mozi módos lejátszó, ami megjegyzi, hol tartasz.
// @author       Rózsavölgyi János
// @homepageURL  https://github.com/arlinamid/netflix-style-userscripts
// @supportURL   https://github.com/arlinamid/netflix-style-userscripts/issues
// @updateURL    https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/filmi/filmi-netflix.user.js
// @downloadURL  https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/filmi/filmi-netflix.user.js
// @license      MIT
// @match        https://filmi.hu/*
// @match        https://www.filmi.hu/*
// @match        https://videa.hu/player*
// @match        https://ok.ru/videoembed/*
// @match        https://embed.indavideo.hu/*
// @run-at       document-start
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @connect      api.themoviedb.org
// @connect      api.theintrodb.org
// ==/UserScript==

(function () {
  'use strict';
  const SITE_RE = /(^|\.)filmi\.hu$/;

  /* ================= Lejátszó-ügynök (beágyazott lejátszókban: ok.ru, Videa, Indavideo) =================
     Csak akkor fut, ha az ablak a filmi.hu-ba van ágyazva. Megkeresi a fő <video> elemet (a rövid reklámokat kihagyja),
     2 másodpercenként elküldi a pozíciót a filmi.hu-oldalnak, és végrehajtja a tekerési parancsot. */
  if (!SITE_RE.test(location.hostname)) {
    if (window.top === window) return;
    const anc = location.ancestorOrigins ? [...location.ancestorOrigins] : [document.referrer];
    const last = anc[anc.length - 1] || '';
    const topOrigin = /filmi\.hu/.test(last) ? (() => { try { return new URL(last).origin; } catch (e) { return null; } })() : null;
    if (!topOrigin && !anc.some(o => /filmi\.hu/.test(o || ''))) return;
    const target = topOrigin || '*';
    const deep = (root, acc) => { root.querySelectorAll('*').forEach(e => { if (e.tagName === 'VIDEO') acc.push(e); if (e.shadowRoot) deep(e.shadowRoot, acc); }); return acc; };
    const mainVideo = () => deep(document, []).filter(v => isFinite(v.duration) && v.duration > 60).sort((a, b) => b.duration - a.duration)[0] || null;
    let pending = null, tries = 0, lastSent = 0, guardT = null, guardUntil = 0;
    const send = msg => { try { window.top.postMessage({ nfAgent: 1, host: location.host, ...msg }, target); } catch (e) {} };
    setInterval(() => {
      const v = mainVideo(); if (!v) return;
      if (pending != null && v.readyState >= 1) {
        if (Math.abs(v.currentTime - pending) > 15) { try { v.currentTime = pending; } catch (e) {} tries++; }
        if (Math.abs(v.currentTime - pending) <= 15 || tries > 4) { send({ kind: 'seeked', t: v.currentTime }); guardT = pending; guardUntil = Date.now() + 30000; pending = null; tries = 0; }
      }
      // néhány lejátszó az első Play-nél 0-ra ugrik vissza – ilyenkor még egyszer odateker
      if (guardT != null && Date.now() < guardUntil && !v.paused && v.currentTime < 5 && guardT > 30) { try { v.currentTime = guardT; } catch (e) {} guardT = null; }
      if (Date.now() - lastSent >= 1000) { lastSent = Date.now(); send({ kind: 'pos', t: v.currentTime, dur: v.duration, playing: !v.paused && !v.ended }); }
    }, 1000);
    addEventListener('message', e => {
      let h = ''; try { h = new URL(e.origin).hostname; } catch (_) {}
      if (e.source !== window.top || !SITE_RE.test(h)) return;
      const d = e.data; if (!d || d.nfCmd !== 1) return;
      if (d.cmd === 'seek' && typeof d.t === 'number') { pending = Math.max(0, d.t); tries = 0; }
    });
    return;
  }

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
${CFG.hideAds ? '.ads,#main>img,#footer .ads,#footer ins,#footer iframe:not([src*="filmi"]){display:none!important}' : ''}
/* az eredeti tartalom elrejtése, amíg (és ha) a Netflix-nézet felépül */
html.nf-hide.nf-r-home #main,html.nf-hide.nf-r-search #main,html.nf-hide.nf-r-browse #main>.container-fluid,html.nf-hide.nf-r-browse #main>.container{visibility:hidden}
html.nf-r-home #main,html.nf-r-search #main{display:none!important}
html.nf-browse #main>.container-fluid,html.nf-browse #main>.container:not(#nf-keep){display:none!important}
#header{display:none!important}
${SKIP_AD ? '#film-block #ad-box{display:none!important}#film-block #movie-frame{display:block!important}' : ''}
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
.nf-row-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:0 var(--nf-pad);margin:0 0 4px}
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
  if (typeof GM_addStyle === 'function') GM_addStyle(CSS);
  else { const s = document.createElement('style'); s.textContent = CSS; (document.head || document.documentElement).appendChild(s); }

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
  const cap = t => t ? t.charAt(0).toLocaleUpperCase('hu-HU') + t.slice(1) : t;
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
    form.innerHTML = ICON.search + '<input id="nf-q" type="search" autocomplete="off" spellcheck="false" placeholder="Filmek, sorozatok" aria-label="Keresés címre"><button type="button" class="nf-clear" aria-label="Keresés törlése">' + ICON.close + '</button>';
    const accA = $$('#header a[href*="signin"], #header a[href*="profil"], #header a[href*="logout"]')[0];
    const acc = el('a', { class: 'nf-acc', href: accA ? accA.getAttribute('href') : '/signin/', 'aria-label': 'Fiók', title: 'Fiók', html: ICON.user });
    const head = el('header', { id: 'nf-head' }, [logo, nav, form, acc]);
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
          const total = +(((doc.querySelector('h1') || {}).textContent || '').match(/(\d[\d\s.]*)\s*találat/) || [0, 0])[1].replace(/\D/g, '');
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
      const recent = store.get('nf-recent', []);
      this.chips(recent.length ? 'Legutóbbi keresések és műfajok' : 'Böngéssz műfaj szerint', [...recent.map(t => this.chipQuery(t, ICON.clock)), ...this.genreChips()]);
      $('.nf-s-status', this.panel).textContent = msg || 'Kezdj el gépelni – film vagy sorozat címére keresünk. Népszerű most:';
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
      if (!data.items.length) {
        st.innerHTML = ''; st.append('Nincs találat erre: ', el('strong', { text: '„' + q + '”' }), ' – ezek is érdekelhetnek:');
        homeData().then(H => { if (this.q === q) grid.replaceChildren(...(H.popular || []).slice(0, 14).map(card)); });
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
  const TMDB_IMG = (p, size = 'w1280') => p ? `https://image.tmdb.org/t/p/${size}${p}` : '';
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
      root.append(el('div', { class: 'nf-d-head' }, [el('h2', { class: 'nf-d-sub', text: d.isFilm ? 'A filmről' : 'A sorozatról' })]));
    }

    const meta = el('div', { class: 'nf-d-meta' });
    if (d.year) meta.append(el('span', { text: d.year }));
    if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad · ' + d.episodes.length + ' rész' }));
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

    if (!d.isFilm && d.episodes.length) {
      const list = el('ol', { class: 'nf-eplist' });
      const head = el('div', { class: 'nf-d-eps-head' }, [el(page ? 'h2' : 'h3', { text: 'Részek' })]);
      const wSel = Watch.all()[d.slug];
      let start = (d.cur && d.cur.s) || (wSel && wSel.s) || d.seasons[0].n;
      if (!d.seasons.some(x => x.n === start)) start = d.seasons[0].n;
      if (d.seasons.length > 1) {
        const sel = el('select', { class: 'nf-d-select', 'aria-label': 'Évad választása' }, d.seasons.map(x => el('option', { value: x.n, text: x.n + '. évad', selected: x.n === start ? '' : null })));
        sel.addEventListener('change', () => loadSeason(+sel.value));
        head.append(sel);
      } else head.append(el('span', { class: 'nf-tag', text: d.seasons[0].n + '. évad' }));
      const lastEp = d.episodes[d.episodes.length - 1];
      const loadSeason = n => {
        const eps = d.episodes.filter(e => e.season === n);
        if (!eps.length) { list.replaceChildren(el('li', { class: 'nf-eps-empty', text: 'Ehhez az évadhoz nem találtam részeket.' })); return; }
        list.replaceChildren(...eps.map(e => {
          const isCur = (currentHref && vidId(currentHref) === e.id) || (!currentHref && wSel && vidId(wSel.href) === e.id);
          const pg = Watch.progressOf(e.href);
          const th = el('div', { class: 'nf-ep-th' }, [d.img ? el('img', { alt: '', loading: 'lazy', src: d.img }) : null, pg > 0 ? el('span', { class: 'nf-prog' }, [el('i', { style: `width:${Math.min(100, pg * 100).toFixed(1)}%` })]) : null, el('span', { html: ICON.play })]);
          return el('li', {}, [el('a', { class: 'nf-epi' + (isCur ? ' nf-cur' : ''), href: e.href, 'aria-current': isCur ? 'true' : null }, [
            el('span', { class: 'nf-ep-n', text: String(e.ep) }), th,
            el('div', {}, [el('div', { class: 'nf-ep-t', text: e.ep === 0 ? 'Különkiadás' : `${e.ep}. rész` }), el('div', { class: 'nf-ep-s', text: `${d.title} · ${n}. évad` + (pg > 0.97 ? ' · megnézve' : '') })]),
            isCur && currentHref ? el('span', { class: 'nf-ep-badge nf-now', text: 'MOST NÉZED' }) : (e === lastEp ? el('span', { class: 'nf-ep-badge', text: 'LEGÚJABB' }) : el('span')),
          ])]);
        }));
      };
      root.append(el('section', { class: 'nf-d-eps', id: page ? 'nf-eps' : null }, [head, list]));
      loadSeason(start);
    }
    if (d.similar && d.similar.length) {
      root.append(el('div', { class: 'nf-d-sim' }, [row({ title: d.isFilm ? 'Hasonló filmek' : 'Hasonló sorozatok', items: d.similar.slice(0, 18) })]));
    }
    return root;
  }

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
      const d = await loadDetails(href);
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
      if (!a || a.dataset.play || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !isVideoHref(a.href)) return;
      e.preventDefault(); Modal.open(a.href);
    });
  }

  /* ================= Mini-kártya (Netflix hover) ================= */
  const Mini = {
    box: null, timer: null, hideT: null, card: null,
    init() {
      if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
      this.box = el('div', { id: 'nf-mini', hidden: '' });
      document.body.append(this.box);
      // Megbízható bezárás: minden egérmozgásnál megnézi, hogy a mutató a mini-kártyán (vagy a saját kártyáján) van-e még
      document.addEventListener('mousemove', e => {
        if (this.box.hidden) return;
        const inside = this.box.contains(e.target) || (this.card && this.card.contains(e.target));
        if (inside) { clearTimeout(this.hideT); this.hideT = null; } else if (!this.hideT) this.hideSoon();
      }, { passive: true });
      document.documentElement.addEventListener('mouseleave', () => this.hide());
      addEventListener('blur', () => this.hide());
      document.addEventListener('mouseover', e => {
        const c = e.target.closest(CARD_SEL);
        if (!c || c === this.card || c.closest('#nf-modal')) return;
        clearTimeout(this.timer);
        if (Trailer.auto() && isVideoHref(c.href)) loadDetails(c.href).then(d => { if (d && d.imdbId) Trailer.meta(d.imdbId); }); // előtöltés, mire a kártya megnyílik
        this.timer = setTimeout(() => this.show(c), 450);
      });
      document.addEventListener('mouseout', e => {
        const c = e.target.closest(CARD_SEL); if (!c) return;
        if (this.box.contains(e.relatedTarget) || c.contains(e.relatedTarget)) return;
        clearTimeout(this.timer);
      });
      addEventListener('scroll', () => this.hide(), { passive: true, capture: true });
      addEventListener('resize', () => this.hide());
    },
    hideSoon() { clearTimeout(this.hideT); this.hideT = setTimeout(() => { this.hideT = null; this.hide(); }, 140); },
    hide() { if (!this.box) return; clearTimeout(this.timer); clearTimeout(this.vidT); clearTimeout(this.hideT); this.hideT = null; if (Player.cur && this.box.contains(Player.cur.host)) Player.stop(); this.box.hidden = true; this.card = null; },
    show(c) {
      if (document.documentElement.classList.contains('nf-modal') || document.documentElement.classList.contains('nf-searching') && !c.closest('#nf-search')) return;
      const r = c.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
      this.card = c;
      const W = Math.round(Math.max(r.width * 2.1, 320)), left = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2));
      const href = c.href, img = (c.querySelector('img') || {}).src || '';
      const title = (c.querySelector('.nf-ct span') || {}).textContent || '';
      const sub = (c.getAttribute('aria-label') || '').split(', ').slice(1).join(', ');
      const direct = !!c.dataset.play;
      const play = el('a', { class: 'nf-iconbtn nf-solid-w', href, 'aria-label': 'Lejátszás', html: ICON.play });
      const ctrl = el('div', { class: 'nf-mi-ctrl' }, [play]);
      ctrl.append(el('button', { type: 'button', class: 'nf-iconbtn nf-mi-x', 'aria-label': 'Részletek', title: 'Részletek', html: ICON.down, onclick: () => Modal.open(href) }));
      const meta = el('div', { class: 'nf-mi-m' }), genres = el('div', { class: 'nf-mi-g' });
      if (sub) meta.append(el('span', { text: sub }));
      const imgEl = el('a', { class: 'nf-mi-img nf-poster-mode', href, 'aria-label': title, style: img ? `background-image:url("${img}")` : '' });
      imgEl.addEventListener('click', e => { if (!e.ctrlKey && !e.metaKey && !direct) { e.preventDefault(); Modal.open(href); } });
      this.box.replaceChildren(imgEl, el('div', { class: 'nf-mi-body' }, [ctrl, el('div', { class: 'nf-mi-t', text: title }), meta, genres]));
      this.box.style.width = W + 'px'; this.box.style.left = left + 'px';
      this.box.hidden = false;
      const H = this.box.offsetHeight;
      this.box.style.top = Math.max(8, Math.min(innerHeight - H - 8, r.top + r.height / 2 - H / 2)) + 'px';
      loadDetails(href).then(d => {
        if (!d || this.card !== c) return;
        if (!direct) { const rr = Watch.resume(d); play.href = rr ? rr.href : d.play; if (rr) play.setAttribute('aria-label', rr.label); }
        if (d.imdbId && Trailer.ready()) Trailer.meta(d.imdbId).then(m => {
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
        });
        meta.replaceChildren();
        if (direct && sub) meta.append(el('strong', { text: sub, style: 'color:#fff' }));
        if (d.imdb) meta.append(el('span', { class: 'nf-imdb', text: 'IMDb ' + d.imdb }));
        if (d.age) meta.append(el('span', { class: 'nf-tag', text: d.age + '+' }));
        if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad' }));
        else if (d.year) meta.append(el('span', { text: d.year }));
        meta.append(el('span', { class: 'nf-tag', text: 'HD' }));
        if (!d.isFilm) $('.nf-mi-t', this.box).textContent = d.title;
        genres.replaceChildren(); d.cats.slice(0, 3).forEach((g, i) => { if (i) genres.append(el('i', { text: '•' })); genres.append(cap(g.name)); });
      });
    },
  };

  /* ================= Előzetesek + háttérképek: TMDB → YouTube ================= */
  const Trailer = {
    key() { return String(GMget('tmdbKey', '') || '').trim(); },
    enabled() { return CFG.trailers && GMget('nf-trailers', true) !== false; },
    ready() { return this.enabled() && !!this.key() && typeof GM_xmlhttpRequest === 'function'; },
    // automatikus indítás csak, ha nincs kérve mozgáscsökkentés / adatforgalom-takarékosság
    auto() { return this.ready() && !matchMedia('(prefers-reduced-motion: reduce)').matches && !(navigator.connection && navigator.connection.saveData); },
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
    cached(imdbId) {
      if (!imdbId || !this.ready()) return null;
      const hit = (GMget('nf-tr', {}) || {})[imdbId];
      return hit && Date.now() - hit.t < ((hit.k || hit.bd) ? 60 : 7) * 864e5 ? hit : null;
    },
    // { k: YouTube-kulcs vagy null, bd: háttérkép útvonala vagy null }
    meta(imdbId) {
      if (!this.ready() || !imdbId) return Promise.resolve(null);
      const hit = this.cached(imdbId); if (hit) return Promise.resolve(hit);
      if (this.pending.has(imdbId)) return this.pending.get(imdbId);
      const pr = (async () => {
        const f = await this.req(`/find/${imdbId}?external_source=imdb_id`);
        const tv = (f.tv_results || [])[0], mv = (f.movie_results || [])[0], ep = (f.tv_episode_results || [])[0];
        let t = tv ? ['tv', tv.id] : mv ? ['movie', mv.id] : ep ? ['tv', ep.show_id] : null;
        let key = null, bd = (tv || mv || {}).backdrop_path || null;
        if (t) {
          const v = await this.req(`/${t[0]}/${t[1]}/videos?include_video_language=hu,en,null`);
          const score = x => (x.iso_639_1 === 'hu' ? 100 : 0) + (x.type === 'Trailer' ? 40 : x.type === 'Teaser' ? 20 : 0) + (x.official ? 10 : 0) + (Date.parse(x.published_at) || 0) / 1e13;
          const best = (v.results || []).filter(x => x.site === 'YouTube' && /^[\w-]{11}$/.test(x.key) && /Trailer|Teaser/.test(x.type)).sort((a, b) => score(b) - score(a))[0];
          key = best ? best.key : null;
          if (!bd && ep) { try { const s = await this.req(`/tv/${ep.show_id}`); bd = s.backdrop_path || null; } catch (e) {} }
        }
        const c2 = GMget('nf-tr', {}) || {}; c2[imdbId] = { k: key, bd, t: Date.now() };
        const ids = Object.keys(c2); if (ids.length > 900) ids.sort((a, b) => c2[a].t - c2[b].t).slice(0, ids.length - 900).forEach(x => delete c2[x]);
        GMset('nf-tr', c2);
        return c2[imdbId];
      })().catch(e => { if (/HTTP 401/.test(e.message)) toast('<b>A TMDB-kulcs érvénytelen.</b> Állítsd be újra a Tampermonkey menüben („TMDB API-kulcs”).'); return null; })
        .finally(() => this.pending.delete(imdbId));
      this.pending.set(imdbId, pr); return pr;
    },
    async askKey() {
      const k = prompt('Illeszd be a TMDB API-kulcsot (v3) vagy a Read Access Tokent (v4).\nCsak ebben a böngészőben, a Tampermonkey tárolójában marad.', this.key());
      if (k == null) return;
      GMset('tmdbKey', k.trim()); GMset('nf-tr', {}); GMset('tmdbAsked', true);
      if (!k.trim()) { toast('A TMDB-kulcs törölve, az előzetesek kikapcsolva.'); return; }
      try { await this.req('/configuration'); toast('<b>Kész!</b> A TMDB-kulcs működik – frissítsd az oldalt, és indulnak az előzetesek.'); }
      catch (e) { toast('<b>Nem sikerült ellenőrizni a kulcsot</b> (' + e.message + '). Nézd meg, hogy pontosan másoltad-e.'); }
    },
  };

  const Player = {
    cur: null,
    muted: GMget('nf-muted', true) !== false,
    owns(host) { return !!(this.cur && this.cur.host === host); },
    busyElsewhere(host) { return !!(this.cur && this.cur.host !== host && this.cur.host.isConnected && this.cur.started); },
    fit(p) {
      const W = p.host.clientWidth, H = p.host.clientHeight; if (!W || !H) return;
      let w = W, h = W * 9 / 16; if (h < H) { h = H; w = H * 16 / 9; }
      const s = W < 520 ? 1.42 : 1.22; // ráközelít, hogy a YouTube felső sávja és ikonjai ne látsszanak
      p.ifr.style.width = Math.ceil(w * s) + 'px'; p.ifr.style.height = Math.ceil(h * s) + 'px';
    },
    mount(host, key, hooks = {}) {
      this.stop();
      const src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(key) +
        '?autoplay=1&mute=1&controls=0&disablekb=1&fs=0&iv_load_policy=3&modestbranding=1&playsinline=1&rel=0&cc_load_policy=0&enablejsapi=1&origin=' + encodeURIComponent(location.origin);
      const wrap = el('div', { class: 'nf-vid', 'aria-hidden': 'true' });
      const ifr = el('iframe', { src, title: 'Előzetes', tabindex: '-1', allow: 'autoplay; encrypted-media; picture-in-picture', referrerpolicy: 'strict-origin-when-cross-origin' });
      wrap.append(ifr);
      const anchor = host.querySelector(':scope > .nf-mute, :scope > .nf-d-hero-in, :scope > .nf-hero-content, :scope > .nf-mi-load');
      host.insertBefore(wrap, anchor || null);
      const p = { host, wrap, ifr, ...hooks, started: false, ended: false };
      this.cur = p; this.fit(p);
      p.onResize = () => this.fit(p); addEventListener('resize', p.onResize);
      ifr.addEventListener('load', () => { this.post(p, { event: 'listening', id: 'nf', channel: 'widget' }); });
      // csak akkor jelenik meg, ha a YouTube jelezte, hogy tényleg megy; ha 8 mp alatt sem indul el, marad a kép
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
      const p = this.cur; if (!p || e.origin !== 'https://www.youtube-nocookie.com') return;
      let d; try { d = typeof e.data === 'string' ? JSON.parse(e.data) : e.data; } catch (_) { return; }
      if (!d || !d.event) return;
      const st = d.event === 'onStateChange' ? d.info : (d.info && typeof d.info.playerState === 'number' ? d.info.playerState : null);
      if (st === 1) this.start(p);
      else if (st === 0) this.finish(p, false);
      if (d.event === 'onError') this.finish(p, true);
    },
    toggleMute() {
      this.muted = !this.muted; GMset('nf-muted', this.muted);
      if (this.cur) this.cmd(this.cur, this.muted ? 'mute' : 'unMute');
      $$('.nf-mute:not(.nf-replay)').forEach(b => this.paintMute(b));
    },
    paintMute(b) { b.innerHTML = this.muted ? ICON.mute : ICON.vol; b.setAttribute('aria-label', this.muted ? 'Hang bekapcsolása' : 'Némítás'); b.title = b.getAttribute('aria-label'); },
    muteButton() { const b = el('button', { type: 'button', class: 'nf-mute', onclick: e => { e.preventDefault(); e.stopPropagation(); this.toggleMute(); } }); this.paintMute(b); return b; },
  };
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
    remove(slug) { const w = this.all(); delete w[slug]; GMset('nf-watch', w); },
    // Hova vigyen a „Folytatás”: a félbehagyott részre, vagy ha végignézted, a következőre
    resumeOf(w) {
      if (!w) return null;
      const finished = w.dur && w.t >= w.dur - 90;
      if (finished && w.next) { const n = w.nextEp; return { href: w.next, progress: 0, e: n, label: n ? `Következő: É${n.s}:R${n.e}` : 'Következő rész', sub: n ? `Következő: ${n.s}. évad ${n.e}. rész` : 'Következő rész' }; }
      if (finished && !w.next) return null;
      const e = w.s ? { s: w.s, e: w.e } : null;
      return { href: w.href, progress: w.dur ? w.t / w.dur : 0, e, label: e ? `Folytatás É${e.s}:R${e.e}` : 'Folytatás', sub: e ? `${e.s}. évad ${e.e}. rész` + (w.t > 30 ? ` · ${fmtTime(w.t)}` : '') : (w.t > 30 ? fmtTime(w.t) : '') };
    },
    resume(d) { return d && d.slug ? this.resumeOf(this.all()[d.slug]) : null; },
    continueList(kind = 'all') {
      return Object.entries(this.all()).sort((a, b) => b[1].u - a[1].u)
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
      return Object.entries(this.all()).sort((a, b) => b[1].u - a[1].u)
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
    autoNext() { return GMget('nf-autonext', true) !== false; },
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
    Watch.save(d.slug, { href, title: d.title, img: d.img, s: d.cur ? d.cur.s : 0, e: d.cur ? d.cur.e : 0, next: d.next ? Watch.norm(d.next) : '', nextEp: d.nextEp,
      t: saved ? saved.t : 0, dur: saved ? saved.dur : 0, film: d.isFilm, host: d.host });
    let resumed = !(saved && saved.t > 30 && (!saved.dur || saved.t < saved.dur - 60));
    let last = { t: 0, dur: 0 }, lastSaved = 0;
    const seekAll = t => postToPlayerFrames({ nfCmd: 1, cmd: 'seek', t });
    const doResume = () => {
      resumed = true; seekAll(saved.t);
      toast(`<b>Folytatás ${fmtTime(saved.t)}-tól</b><br>Ott folytatod, ahol legutóbb abbahagytad.`, [['Elölről', () => seekAll(0)], ['Rendben', null, true]]);
      setTimeout(() => $('#nf-toast') && $('#nf-toast').remove(), 9000);
    };
    const record = (t, dur, playing) => {
      if (!dur || dur < 60) return;
      last = { t, dur };
      if (!resumed) doResume();
      onPos(t, dur, playing);
      if (playing && t > 0 && Date.now() - lastSaved > 4000) { lastSaved = Date.now(); Watch.saveProg(href, t, dur); Watch.save(d.slug, { t: Math.round(t), dur: Math.round(dur) }); }
    };
    // ok.ru, Videa, Indavideo: a beágyazott ablakban futó ügynök üzenetei
    addEventListener('message', e => {
      const m = e.data; if (!m || m.nfAgent !== 1 || !isPlayerFrame(e.source)) return;
      if (m.kind === 'pos') record(+m.t || 0, +m.dur || 0, !!m.playing);
    });
    const flush = () => { if (last.dur && last.t > 0) { Watch.saveProg(href, last.t, last.dur); Watch.save(d.slug, { t: Math.round(last.t), dur: Math.round(last.dur) }); } };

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
        done.add(r.id); skipBtn.hidden = true; seekAll(r.en);
        const back = r.st;
        toast(`<b>${r.k === 'intro' ? 'Bevezető' : r.k === 'recap' ? 'Előzmények' : 'Előzetes'} átugorva</b>`, [['Vissza', () => seekAll(back)], ['Rendben', null, true]]);
        setTimeout(() => $('#nf-toast') && $('#nf-toast').remove(), 6000);
      } else if (r) {
        if (skipBtn.hidden || skipBtn.dataset.id !== r.id) {
          skipBtn.dataset.id = r.id; skipBtn.innerHTML = r.label + ICON.right; skipBtn.hidden = false;
          skipBtn.onclick = () => { done.add(r.id); skipBtn.hidden = true; seekAll(r.en); };
        }
      } else skipBtn.hidden = true;
      if (!d.isFilm && d.next && !nextDismissed) {
        if (t >= creditsAt(dur) && t < dur - 0.5) showNext(playing); else hideNext();
      }
    }
    function showNext(playing) {
      const auto = Skip.autoNext() && playing;
      if (!nextBox.hidden) { if (!auto && countdownT) { clearTimeout(countdownT); countdownT = null; const b = $('.nf-next-bar i', nextBox); if (b) { b.style.transition = 'none'; b.style.width = '0'; } } else if (auto && !countdownT) startCountdown(); return; }
      const label = d.nextEp ? `${d.nextEp.s}. évad ${d.nextEp.e}. rész` : 'Következő rész';
      nextBox.replaceChildren(el('div', { class: 'nf-next-k', text: 'Következik' }), el('div', { class: 'nf-next-t', text: `${d.title} · ${label}` }),
        el('div', { class: 'nf-next-a' }, [el('a', { class: 'nf-pbtn nf-pri', href: d.next, html: ICON.play + '<span>Következő rész</span>', onclick: flush }),
          el('button', { type: 'button', class: 'nf-pbtn', text: 'Stáblista nézése', onclick: () => { nextDismissed = true; hideNext(); } })]),
        el('div', { class: 'nf-next-bar' }, [el('i')]));
      nextBox.hidden = false;
      if (auto) startCountdown();
    }
    function startCountdown() {
      const bar = $('.nf-next-bar i', nextBox); clearTimeout(countdownT);
      bar.style.transition = 'none'; bar.style.width = '0';
      requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transition = 'width 10s linear'; bar.style.width = '100%'; }));
      countdownT = setTimeout(() => { if (!nextBox.hidden && !nextDismissed) { flush(); location.href = d.next; } }, 10000);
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
    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand('TMDB API-kulcs beállítása', () => Trailer.askKey());
      GM_registerMenuCommand('Lejátszó előtti reklám átugrása be/ki', () => {
        const on = GMget('nf-skipad', true) === false; GMset('nf-skipad', on);
        toast(on ? 'A lejátszó előtti reklám <b>átugrása bekapcsolva</b> – frissítsd az oldalt.' : 'A lejátszó előtti reklám <b>újra lefut</b> – frissítsd az oldalt.');
      });
      GM_registerMenuCommand('Bevezető átugrása: gomb / automatikus / ki', () => {
        const order = ['button', 'auto', 'off'], next = order[(order.indexOf(Skip.mode()) + 1) % 3]; GMset('nf-skipintro', next);
        toast('Bevezető és előzmények átugrása: <b>' + { button: 'gomb a lejátszón', auto: 'automatikus', off: 'kikapcsolva' }[next] + '</b>.');
      });
      GM_registerMenuCommand('Következő rész automatikusan be/ki', () => {
        const on = !Skip.autoNext(); GMset('nf-autonext', on);
        toast(on ? 'A stáblistánál <b>10 mp után indul a következő rész</b>.' : 'A következő rész <b>nem indul magától</b>, csak gombra.');
      });
      GM_registerMenuCommand('Előzetesek be/ki', () => {
        const on = GMget('nf-trailers', true) === false; GMset('nf-trailers', on);
        if (!on) Player.stop();
        toast(on ? 'Előzetesek <b>bekapcsolva</b> – frissítsd az oldalt.' : 'Előzetesek <b>kikapcsolva</b>.');
      });
    }
    // TMDB forrásmegjelölés (kötelező)
    const f = $('#footer');
    if (f && ROUTE === 'video' && !$('.nf-tidb', f)) f.append(el('div', { class: 'nf-tmdb nf-tidb' }, ['Átugrási időpontok: ', el('a', { href: 'https://theintrodb.org', target: '_blank', rel: 'noopener', text: 'TheIntroDB' }), ' (közösségi adatbázis)']));
    if (f && Trailer.ready() && !$('.nf-tmdb:not(.nf-tidb)', f)) f.append(el('div', { class: 'nf-tmdb' }, [
      el('img', { src: 'https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg', alt: 'TMDB' }),
      'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    ]));
    if (CFG.trailers && !Trailer.key() && !GMget('tmdbAsked', false) && typeof GM_xmlhttpRequest === 'function') {
      setTimeout(() => toast('<b>Előzetesek és háttérképek</b><br>Add meg az ingyenes TMDB API-kulcsodat, és a plakátok helyén széles háttérképek és hivatalos előzetesek jelennek meg.', [
        ['Most nem', () => GMset('tmdbAsked', true)], ['Beállítás', () => Trailer.askKey(), true]]), 1500);
    }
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
    const btns = el('div', { class: 'nf-pbtns' });
    if (!d.isFilm) {
      btns.append(
        el('a', { class: 'nf-pbtn', href: d.prev || '#', 'aria-disabled': d.prev ? null : 'true', title: 'Előző rész (P)', html: ICON.left + '<span>Előző</span>' }),
        el('a', { class: 'nf-pbtn nf-pri', href: d.next || '#', 'aria-disabled': d.next ? null : 'true', title: 'Következő rész (N)', html: '<span>Következő</span>' + ICON.right }),
        el('button', { type: 'button', class: 'nf-pbtn', title: 'Összes rész', html: ICON.list + '<span>Részek</span>', onclick: () => { const t = $('#nf-eps'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }));
    }
    btns.append(el('button', { type: 'button', class: 'nf-pbtn', title: 'Mozi mód (T)', 'aria-label': 'Mozi mód (T)', html: ICON.theater, onclick: toggleTheater }));
    const bar = el('div', { id: 'nf-titlebar' }, [left, btns, el('div', { class: 'nf-keys', html: (d.isFilm ? '' : '<kbd>N</kbd> következő &nbsp; <kbd>P</kbd> előző &nbsp; ') + '<kbd>T</kbd> mozi mód &nbsp; <kbd>/</kbd> keresés' })]);
    const holder = fb.parentElement; // .body
    fb.after(bar);
    const det = el('div', { id: 'nf-vdetail' }, [renderDetail(d, { page: true, currentHref: location.href })]);
    (holder.closest('.container') || holder).append(det);
    if (store.get('nf-theater', false)) document.documentElement.classList.add('nf-theater');
    addEventListener('keydown', e => {
      const t = e.target;
      if (document.documentElement.classList.contains('nf-searching') || document.documentElement.classList.contains('nf-modal') || e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
      const k = e.key.toLowerCase();
      if (k === 'n' && d.next) location.href = d.next;
      else if (k === 'p' && d.prev) location.href = d.prev;
      else if (k === 't') toggleTheater();
      else if (k === 'escape' && document.documentElement.classList.contains('nf-theater')) toggleTheater();
    });
    return d;
  }
  // Lejátszó előtti reklám: a dobozt elrejti, a reklámvideót leállítja, a film iframe-jét azonnal betölti.
  // Az oldal reklámszkriptje később is próbálkozhat, ezért pár másodpercig figyel.
  function skipPreroll() {
    if (!SKIP_AD) return;
    const fr = $('#movie-frame'); if (!fr) return;
    const kill = () => {
      const v = $('#ad-video'); if (!v) return;
      if (!v.paused) { try { v.pause(); } catch (e) {} }
      v.muted = true;
      if (v.getAttribute('src') || v.querySelector('source')) { try { v.removeAttribute('src'); v.querySelectorAll('source').forEach(x => x.remove()); v.load(); } catch (e) {} }
    };
    const show = () => {
      if (!fr.getAttribute('src') && fr.getAttribute('data-src')) fr.setAttribute('src', fr.getAttribute('data-src'));
      fr.style.display = 'block';
      const box = $('#ad-box'); if (box) box.style.display = 'none';
    };
    kill(); show();
    let n = 0; const iv = setInterval(() => { kill(); show(); if (++n >= 24) clearInterval(iv); }, 500);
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
})();

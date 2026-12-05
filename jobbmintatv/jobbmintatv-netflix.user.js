// ==UserScript==
// @name         JobbMintATv – Netflix-stílus
// @namespace    https://github.com/arlinamid
// @version      2.7.3
// @description  Netflix-stílusú JobbMintATv: forgó hero, teljes szélességű sorok (Top 10, Folytasd, Friss részek…), Netflix-kereső élő találatrácsával (ékezethiba javítva), átalakított adatlap és lejátszó mozi móddal.
// @author       Rózsavölgyi János
// @homepageURL  https://github.com/arlinamid/netflix-style-userscripts
// @supportURL   https://github.com/arlinamid/netflix-style-userscripts/issues
// @updateURL    https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/jobbmintatv/jobbmintatv-netflix.user.js
// @downloadURL  https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/jobbmintatv/jobbmintatv-netflix.user.js
// @license      MIT
// @match        https://jobbmintatv.pro/*
// @match        https://www.jobbmintatv.pro/*
// @match        https://videa.hu/player*
// @match        https://embed.indavideo.hu/*
// @match        https://ok.ru/videoembed/*
// @match        https://videopark.top/*
// @match        https://www.youtube.com/embed/*
// @run-at       document-start
// @grant        GM_addStyle
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @connect      api.themoviedb.org
// ==/UserScript==

(function () {
  'use strict';

  /* ================= Lejátszó-ügynök (beágyazott lejátszókban: Videa, ok.ru, Indavideo, videopark, YouTube) =================
     Csak akkor fut, ha az ablak a JobbMintATv-oldalba van ágyazva. Megkeresi a fő <video> elemet (a rövid reklámokat kihagyja),
     2 másodpercenként elküldi a pozíciót a JobbMintATv-oldalnak, és végrehajtja a tekerési parancsot. */
  if (!/(^|\.)jobbmintatv\.pro$/.test(location.hostname)) {
    if (window.top === window) return;
    const anc = location.ancestorOrigins ? [...location.ancestorOrigins] : [document.referrer];
    const topOrigin = anc.length && /jobbmintatv\.pro/.test(anc[anc.length - 1] || '') ? new URL(anc[anc.length - 1]).origin : null;
    if (!topOrigin && !anc.some(o => /jobbmintatv\.pro/.test(o || ''))) return;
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
      if (Date.now() - lastSent >= 2000) { lastSent = Date.now(); send({ kind: 'pos', t: v.currentTime, dur: v.duration, playing: !v.paused && !v.ended }); }
    }, 1000);
    addEventListener('message', e => {
      if (e.source !== window.top || !/(^|\.)jobbmintatv\.pro$/.test((() => { try { return new URL(e.origin).hostname; } catch (_) { return ''; } })())) return;
      const d = e.data; if (!d || d.nfCmd !== 1) return;
      if (d.cmd === 'seek' && typeof d.t === 'number') { pending = Math.max(0, d.t); tries = 0; }
    });
    return;
  }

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
${CFG.hideAds ? '.add,.ntadbnnrszone{display:none!important}' : ''}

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
.nf-row-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap;padding:0 var(--nf-pad);margin:0 0 4px}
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
.ajanlott{display:grid!important;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:14px;height:auto!important;width:auto!important;background:none!important;border:0!important;padding:0!important;margin:30px 0 0!important}
.ajanlott>h2{grid-column:1 / -1}
.ajanlottdiv{width:auto!important;height:auto!important;margin:0!important;border-radius:var(--nf-rad);overflow:hidden;background:var(--nf-s2)!important;transition:transform .25s,box-shadow .25s;border:0!important;padding:0!important}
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
html.nf-theater #nf-titlebar,html.nf-theater #navigacio,html.nf-theater #navigacio3,html.nf-theater #main_video>.box{width:min(1280px,94vw);margin-left:auto!important;margin-right:auto!important}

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
    const a = el('a', { class: 'nf-card' + (it.badge ? ' nf-has-badge' : ''), href: it.href, 'aria-label': it.title + (it.sub ? ', ' + it.sub : '') });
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
      when: (s.match(/^\s*([^\[]+?)\s*\[/) || [])[1] || '',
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
    form.innerHTML = ICON.search + '<input id="nf-q" type="search" autocomplete="off" spellcheck="false" placeholder="Címek, eredeti címek" aria-label="Keresés címre"><button type="button" class="nf-clear" aria-label="Keresés törlése">' + ICON.close + '</button>';
    nav.after(form);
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
      const recent = store.get('nf-recent', []);
      const cats = store.get('nf-cats', []);
      const list = [
        ...recent.map(t => this.chipQuery(t, ICON.clock)),
        ...cats.map(([t, u]) => el('a', { class: 'nf-chip', role: 'listitem', href: u, text: t })),
      ];
      this.chips(recent.length ? 'Legutóbbi keresések és műfajok' : 'Böngéssz műfaj szerint', list);
      $('.nf-s-status', this.panel).textContent = msg || 'Kezdj el gépelni – cím vagy eredeti cím alapján keresünk.';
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
  function renderDetail(d, { page = false, currentHref = '' } = {}) {
    const root = el('article', { class: 'nf-detail', 'aria-label': d.title });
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
    } else actions.append(el('a', { class: 'nf-iconbtn', href: d.url, title: 'Adatlap megnyitása', 'aria-label': 'Adatlap megnyitása', html: ICON.info }));
    hero.append(el('div', { class: 'nf-d-hero-in' }, [el(page ? 'h1' : 'h2', { class: 'nf-d-title', text: d.title }), actions]));
    root.append(hero);
    if (Trailer.ready() && d.imdbId) {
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
      if (d.seasons.length > 1) {
        const sel = el('select', { class: 'nf-d-select', 'aria-label': 'Évad választása' }, d.seasons.map(x => el('option', { value: x.n, text: x.n + '. évad', selected: x.n === start ? '' : null })));
        sel.addEventListener('change', () => loadSeason(+sel.value));
        head.append(sel);
      } else head.append(el('span', { class: 'nf-tag', text: d.seasons[0].n + '. évad' }));
      const loadSeason = async n => {
        list.replaceChildren(el('li', { class: 'nf-eps-empty', text: 'Részek betöltése…' }));
        const eps = await seasonEpisodes(d, n);
        if (!eps.length) { list.replaceChildren(el('li', { class: 'nf-eps-empty', text: 'Ehhez az évadhoz nem találtam részeket.' })); return; }
        list.replaceChildren(...eps.map((e, i) => {
          const isCur = currentHref && abs(currentHref).replace(/\/?$/, '/') === e.href.replace(/\/?$/, '/');
          const pg = Watch.progressOf(e.href);
          const th = el('div', { class: 'nf-ep-th' }, [pg > 0 ? el('span', { class: 'nf-prog' }, [el('i', { style: `width:${Math.min(100, pg * 100).toFixed(1)}%` })]) : null, el('img', { alt: '', loading: 'lazy', src: `/borito/sorozat/${d.slug}_mid.jpg` }), el('span', { html: ICON.play })]);
          return el('li', {}, [el('a', { class: 'nf-epi' + (isCur ? ' nf-cur' : ''), href: e.href, 'aria-current': isCur ? 'true' : null }, [
            el('span', { class: 'nf-ep-n', text: String(e.ep) }), th,
            el('div', {}, [el('div', { class: 'nf-ep-t', text: e.ep === 0 ? 'Különkiadás / pilot' : `${e.ep}. rész` }), el('div', { class: 'nf-ep-s', text: `${d.title} · ${n}. évad` })]),
            i === eps.length - 1 && n === d.seasons[d.seasons.length - 1].n ? el('span', { class: 'nf-ep-badge', text: 'LEGÚJABB' }) : el('span'),
          ])]);
        }));
      };
      root.append(el('section', { class: 'nf-d-eps' }, [head, list]));
      loadSeason(start);
    }
    return root;
  }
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
  const isDetailHref = h => /\/online\/[^/?#]+\/?$/.test(new URL(h, location.origin).pathname);
  function hookCardClicks() {
    document.addEventListener('click', e => {
      const a = e.target.closest('#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card');
      if (!a || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !isDetailHref(a.href)) return;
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
        const c = e.target.closest('#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card');
        if (!c || c === this.card) return;
        clearTimeout(this.timer);
        if (Trailer.auto() && isDetailHref(c.href)) loadDetails(c.href).then(d => { if (d && d.imdbId) Trailer.find(d.imdbId); }); // előtöltés, mire a kártya megnyílik
        this.timer = setTimeout(() => this.show(c), 450);
      });
      document.addEventListener('mouseout', e => {
        const c = e.target.closest('#nf-rows .nf-card, #nf-search .nf-card, #nf-browse .nf-card'); if (!c) return;
        if (this.box.contains(e.relatedTarget) || c.contains(e.relatedTarget)) return;
        clearTimeout(this.timer); // még meg sem nyílt mini: ne nyíljon meg
      });
      addEventListener('scroll', () => this.hide(), { passive: true, capture: true });
      addEventListener('resize', () => this.hide());
    },
    hideSoon() { clearTimeout(this.hideT); this.hideT = setTimeout(() => { this.hideT = null; this.hide(); }, 140); },
    hide() { if (!this.box) return; clearTimeout(this.timer); clearTimeout(this.vidT); clearTimeout(this.hideT); this.hideT = null; if (Player.cur && this.box.contains(Player.cur.host)) Player.stop(); this.box.hidden = true; this.card = null; },
    show(c) {
      if (document.documentElement.classList.contains('nf-modal')) return;
      const r = c.getBoundingClientRect(); if (!r.width || r.bottom < 0 || r.top > innerHeight) return;
      this.card = c;
      const W = Math.round(r.width * 1.5), left = Math.max(12, Math.min(innerWidth - W - 12, r.left + r.width / 2 - W / 2));
      const href = c.href, img = (c.querySelector('img') || {}).src || '';
      const title = c.querySelector('.nf-ct') ? c.querySelector('.nf-ct').firstChild.textContent : '';
      const sub = (c.getAttribute('aria-label') || '').split(', ').slice(1).join(', ');
      const ep = href.match(/\/(\d+)_evad\/(\d+)_resz/);
      const detail = isDetailHref(href);
      const play = el('a', { class: 'nf-iconbtn nf-solid-w', href, 'aria-label': 'Lejátszás', html: ICON.play });
      const ctrl = el('div', { class: 'nf-mi-ctrl' }, [play]);
      if (detail) ctrl.append(el('button', { type: 'button', class: 'nf-iconbtn nf-mi-x', 'aria-label': 'Részletek', title: 'Részletek', html: ICON.down, onclick: () => Modal.open(href) }));
      const meta = el('div', { class: 'nf-mi-m' }), genres = el('div', { class: 'nf-mi-g' });
      if (ep) meta.append(el('strong', { text: `É${ep[1]}:R${ep[2]}`, style: 'color:#fff' }));
      else if (sub) meta.append(el('span', { text: sub }));
      const imgEl = el('a', { class: 'nf-mi-img', href, 'aria-label': title, style: `background-image:url("${img}")` });
      if (detail) imgEl.addEventListener('click', e => { if (!e.ctrlKey && !e.metaKey) { e.preventDefault(); Modal.open(href); } });
      this.box.replaceChildren(imgEl, el('div', { class: 'nf-mi-body' }, [ctrl, el('div', { class: 'nf-mi-t', text: title }), meta, genres]));
      this.box.style.width = W + 'px'; this.box.style.left = left + 'px';
      this.box.hidden = false;
      const H = this.box.offsetHeight;
      this.box.style.top = Math.max(8, Math.min(innerHeight - H - 8, r.top - (W * 9 / 16 - r.height) / 2 - 6)) + 'px';
      loadDetails(href).then(d => {
        if (!d || this.card !== c) return;
        if (d.play && detail) { const r = Watch.resume(d); play.href = r ? r.href : d.play; if (r) play.setAttribute('aria-label', r.label); }
        if (Trailer.auto() && d.imdbId) Trailer.find(d.imdbId).then(k => {
          if (!k || this.card !== c) return;
          clearTimeout(this.vidT);
          this.vidT = setTimeout(() => {
            if (this.card !== c || this.box.hidden) return;
            const mute = Player.muteButton(); mute.hidden = true; imgEl.append(mute);
            const bar = el('span', { class: 'nf-mi-load', 'aria-hidden': 'true' }); imgEl.append(bar);
            Player.mount(imgEl, k, { onStart: () => { mute.hidden = false; bar.remove(); }, onEnd: () => { mute.remove(); bar.remove(); }, onStop: () => { mute.remove(); bar.remove(); } });
          }, 200);
        });
        meta.replaceChildren();
        if (ep) meta.append(el('strong', { text: `É${ep[1]}:R${ep[2]}`, style: 'color:#fff' }));
        if (d.imdb) meta.append(el('span', { class: 'nf-imdb', text: 'IMDb ' + d.imdb }));
        if (d.age) meta.append(el('span', { class: 'nf-tag', text: d.age + '+' }));
        if (!d.isFilm && d.seasons.length) meta.append(el('span', { text: d.seasons.length + ' évad' }));
        else if (d.year) meta.append(el('span', { text: d.year }));
        meta.append(el('span', { class: 'nf-tag', text: 'HD' }));
        genres.replaceChildren(); d.cats.slice(0, 3).forEach((g, i) => { if (i) genres.append(el('i', { text: '•' })); genres.append(g.name); });
      });
    },
  };

  /* ================= Előzetesek: TMDB → YouTube ================= */
  const GMget = (k, d) => { try { return typeof GM_getValue === 'function' ? GM_getValue(k, d) : store.get(k, d); } catch (e) { return d; } };
  const GMset = (k, v) => { try { if (typeof GM_setValue === 'function') GM_setValue(k, v); else store.set(k, v); } catch (e) {} };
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
    find(imdbId) {
      if (!this.ready() || !imdbId) return Promise.resolve(null);
      const cache = GMget('nf-tr', {}) || {}; const hit = cache[imdbId]; const now = Date.now();
      if (hit && now - hit.t < (hit.k ? 60 : 7) * 864e5) return Promise.resolve(hit.k);
      if (this.pending.has(imdbId)) return this.pending.get(imdbId);
      const pr = (async () => {
        const f = await this.req(`/find/${imdbId}?external_source=imdb_id`);
        const tv = (f.tv_results || [])[0], mv = (f.movie_results || [])[0];
        const t = tv ? ['tv', tv.id] : mv ? ['movie', mv.id] : null;
        let key = null;
        if (t) {
          const v = await this.req(`/${t[0]}/${t[1]}/videos?include_video_language=hu,en,null`);
          const score = x => (x.iso_639_1 === 'hu' ? 100 : 0) + (x.type === 'Trailer' ? 40 : x.type === 'Teaser' ? 20 : 0) + (x.official ? 10 : 0) + (Date.parse(x.published_at) || 0) / 1e13;
          const best = (v.results || []).filter(x => x.site === 'YouTube' && /^[\w-]{11}$/.test(x.key) && /Trailer|Teaser/.test(x.type)).sort((a, b) => score(b) - score(a))[0];
          key = best ? best.key : null;
        }
        const c2 = GMget('nf-tr', {}) || {}; c2[imdbId] = { k: key, t: Date.now() };
        const ids = Object.keys(c2); if (ids.length > 800) ids.sort((a, b) => c2[a].t - c2[b].t).slice(0, ids.length - 800).forEach(x => delete c2[x]);
        GMset('nf-tr', c2);
        return key;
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
      const anchor = host.querySelector(':scope > .nf-mute, :scope > .nf-d-hero-in, :scope > .nf-hero-content');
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
    remove(slug) { const w = this.all(); delete w[slug]; GMset('nf-watch', w); },
    // Hova vigyen a „Folytatás”: a félbehagyott részre, vagy ha végignézted, a következőre
    resumeOf(w) {
      if (!w) return null;
      const finished = w.dur && w.t >= w.dur - 90;
      if (finished && w.next) { const n = epOf(w.next); return { href: w.next, progress: 0, label: n ? `Következő: É${n.s}:R${n.e}` : 'Következő rész', sub: n ? `Következő: ${n.s}. évad ${n.e}. rész` : 'Következő rész' }; }
      if (finished && !w.next) return null;
      const e = epOf(w.href);
      return { href: w.href, progress: w.dur ? w.t / w.dur : 0, label: e ? `Folytatás É${e.s}:R${e.e}` : 'Folytatás', sub: e ? `${e.s}. évad ${e.e}. rész` + (w.t > 30 ? ` · ${fmtTime(w.t)}` : '') : (w.t > 30 ? fmtTime(w.t) : '') };
    },
    resume(d) { return d && d.slug ? this.resumeOf(this.all()[d.slug]) : null; },
    continueList(kind = 'all') {
      return Object.entries(this.all()).sort((a, b) => b[1].u - a[1].u)
        .filter(([, w]) => kind === 'all' || (kind === 'film' ? w.film : !w.film)).slice(0, 24).map(([slug, w]) => {
        const r = this.resumeOf(w); if (!r) return null;
        return { slug, href: r.href, title: w.title || slug, img: w.img || `/borito/sorozat/${slug}_mid.jpg`, sub: r.sub, progress: r.progress };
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
        let cur = kind;
        const tabs = kind === 'all' ? el('div', { class: 'nf-tabs', role: 'group', 'aria-label': 'Előzmények szűrése' }) : null;
        const hRow = row({ title: 'Saját előzményeim', items: this.historyList(kind), tabs,
          render: it => this.continueCard(it, () => { if (!hRow.track.children.length) hRow.remove(); }) });
        if (tabs) [['all', 'Mind'], ['series', 'Sorozatok'], ['film', 'Filmek']].forEach(([k, label]) => {
          const b = el('button', { type: 'button', class: 'nf-tab', 'aria-pressed': k === 'all' ? 'true' : 'false', text: label });
          b.addEventListener('click', () => { cur = k; $$('.nf-tab', tabs).forEach(x => x.setAttribute('aria-pressed', String(x === b))); const list = this.historyList(k);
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
      return Object.entries(this.all()).sort((a, b) => b[1].u - a[1].u)
        .filter(([, w]) => kind === 'all' || (kind === 'film' ? w.film : !w.film)).slice(0, 40)
        .map(([slug, w]) => {
          const e = epOf(w.href); const pr = w.dur ? w.t / w.dur : 0;
          return { slug, href: w.film ? w.href : `/online/${slug}/`, title: w.title || slug, img: w.img || `/borito/sorozat/${slug}_mid.jpg`,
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

    let resumed = !(saved && saved.t > 30 && (!saved.dur || saved.t < saved.dur - 60));
    let last = { t: 0, dur: 0, at: 0 }, lastSaved = 0;
    const record = (t, dur, playing) => {
      if (!dur || dur < 60) return;
      last = { t, dur, at: Date.now() };
      if (!resumed) doResume(t);
      if (playing && t > 0 && Date.now() - lastSaved > 4000) { lastSaved = Date.now(); Watch.saveProg(href, t, dur); Watch.save(slug, { t: Math.round(t), dur: Math.round(dur) }); }
    };
    const seekAll = t => { VP.call('seek', t); postToPlayerFrames({ nfCmd: 1, cmd: 'seek', t }); };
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
    });
    // kilépéskor az utolsó ismert pozíció mentése (szinkron, nem kell várni a lejátszóra)
    const flush = () => { if (last.dur && last.t > 0) { Watch.saveProg(href, last.t, last.dur); Watch.save(slug, { t: Math.round(last.t), dur: Math.round(last.dur) }); } };
    addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); });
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
    if (typeof GM_registerMenuCommand === 'function') {
      GM_registerMenuCommand('TMDB API-kulcs beállítása', () => Trailer.askKey());
      GM_registerMenuCommand('Előzetesek be/ki', () => {
        const on = GMget('nf-trailers', true) === false; GMset('nf-trailers', on);
        if (!on) Player.stop();
        toast(on ? 'Előzetesek <b>bekapcsolva</b> – frissítsd az oldalt.' : 'Előzetesek <b>kikapcsolva</b>.');
      });
    }
    // TMDB forrásmegjelölés (kötelező)
    const f = $('#footer');
    if (f && Trailer.ready() && !$('.nf-tmdb', f)) f.append(el('div', { class: 'nf-tmdb' }, [
      el('img', { src: 'https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg', alt: 'TMDB' }),
      'This product uses the TMDB API but is not endorsed or certified by TMDB.',
    ]));
    if (CFG.trailers && !Trailer.key() && !GMget('tmdbAsked', false) && typeof GM_xmlhttpRequest === 'function') {
      setTimeout(() => toast('<b>Előzetesek bekapcsolása</b><br>Add meg az ingyenes TMDB API-kulcsodat, és a képek helyén hivatalos előzetesek indulnak.', [
        ['Most nem', () => GMset('tmdbAsked', true)], ['Beállítás', () => Trailer.askKey(), true]]), 1500);
    }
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
    const activeG = activeGs[0] || null;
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

  const cap = t => t ? t.charAt(0).toLocaleUpperCase('hu-HU') + t.slice(1) : t;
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
    if (nc) {
      $$('a', nc).forEach(a => { const t = a.getAttribute('info'); if (t && !a.getAttribute('aria-label')) a.setAttribute('aria-label', t); });
      const th = el('a', { class: 'evad_link_vezerlo nf-theater-btn', href: '#', role: 'button', 'aria-label': 'Mozi mód (T)', title: 'Mozi mód (T)', html: ICON.theater });
      th.querySelector('svg').style.cssText = 'width:20px;height:20px';
      th.addEventListener('click', e => { e.preventDefault(); toggleTheater(); });
      nc.append(th, el('div', { class: 'nf-keys', html: '<kbd>N</kbd> következő &nbsp; <kbd>P</kbd> előző &nbsp; <kbd>T</kbd> mozi mód &nbsp; <kbd>/</kbd> keresés' }));
    }
    if (store.get('nf-theater', false)) document.documentElement.classList.add('nf-theater');
    const findNav = re => $$('#navcont a').find(a => re.test((a.getAttribute('info') || '') + ' ' + a.className + ' ' + a.textContent));
    addEventListener('keydown', e => {
      const t = e.target;
      if (document.documentElement.classList.contains('nf-searching') || document.documentElement.classList.contains('nf-modal') || e.ctrlKey || e.metaKey || e.altKey || (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)))) return;
      const k = e.key.toLowerCase();
      if (k === 'n') { const a = $('#kovetkezo-gyors') || findNav(/következő/i); if (a && a.href) location.href = a.href; }
      else if (k === 'p') { const a = findNav(/előző/i); if (a && a.href) location.href = a.href; }
      else if (k === 't') toggleTheater();
      else if (k === 'escape' && document.documentElement.classList.contains('nf-theater')) toggleTheater();
    });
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
})();

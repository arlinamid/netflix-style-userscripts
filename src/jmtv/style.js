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


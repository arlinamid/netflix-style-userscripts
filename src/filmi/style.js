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


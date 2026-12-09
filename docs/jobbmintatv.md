# JobbMintATv – Netflix-stílus

**[Telepítés egy kattintással](https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/netflix-style.user.js)** (az egyesített szkript, mindkét oldalon működik) · a Tampermonkey beállításáról és a TMDB-kulcsról a [fő leírás](../README.md#telepítés-lépésről-lépésre) szól.

![Főoldal](img/jobbmintatv-fooldal.jpg)


## Mit változtat meg?

### Fejléc és kereső
- Fix, görgetésre sötétedő fejléc: **Kezdőlap · Sorozatok · Filmek · Véletlen**, mellette a sorozatok és filmek száma.
- **Netflix-kereső**: gépelés közben a JobbMintATv kereséséből rácsba tölti a találatokat (cím, eredeti cím, IMDb, évjárat). Az **ékezetes keresés javítva**: az oldal windows-1250 kódolást vár, a szkript ezt intézi, így a „szív” vagy az „Agymenők” is talál. Javaslatok, legutóbbi keresések, billentyűzetes navigáció, `/` gyorsbillentyű.

### Főoldal
- **Kiemelt sáv**: a legnépszerűbb sorozatok forognak nagy borítóképpel, leírással, IMDb-vel, évjárattal, korhatárral. TMDB-kulccsal pár másodperc után a hivatalos előzetes indul.
- **Sorok**: Folytasd a nézést · Saját előzményeim (Mind / Sorozatok / Filmek) · **Top 10** · a főoldal saját listái (felkapott, legnézettebb sorozatok és filmek) · Friss részek · Friss filmek · Mások most ezt nézik · Böngészés rendezőfülekkel · Műfajok · Legutóbbi hozzászólások · Népszerű színészek.

### Kártyák, mini-kártya, részletek ablak
- Széles (16:9) borítók, ráhúzásra mini-kártya előzetessel, IMDb-vel, korhatárral, évadszámmal és műfajokkal. TMDB-kulccsal a borító helyén a TMDB széles háttérképe jelenik meg. Résznél a kártyán rögtön látszik az évad és a rész (pl. É7:R2), sorozatnál a teljes cím. Keresés közben csak a találatok fölött nyílik meg, és a lejátszó alatti adatblokk kártyáin is működik.
- **Részletek ablak**: nagy fejléc előzetessel, leírás, szereplők, rendező, műfajok, nézettség. Sorozatnál **évadválasztó** és a részek listája a nézési folyamattal. Ha már nézted, a gomb „Folytatás É2:R5”, vagy végignézett résznél „Következő: É2:R6”.
- A sorozat adatlapja (`/online/…`) is ezt a Netflix-nézetet kapja.

### Szereplők, egyéb adatok, ajánló
- Szereplősáv fotókkal (TMDB vagy Wikipédia) és TMDB-kulccsal szereppel, kattintásra az oldal szereplőoldala a további filmekkel.
- „Egyéb adatok” doboz: alkotó vagy rendező, bemutató, évadok, hossz, ország, nyelv, csatorna vagy stúdió, TMDB-pontszám és az oldal saját adatai.
- Ajánló: „Hasonló kategóriában”, „További címek X szereplésével”, a főoldalon pedig „Neked ajánljuk”, „Mert megnézted: …” és „Kedvenc szereplőd: …”.

### Sorozatok és Filmek oldal
- **Sorok nézet**: kiemelt sáv, saját sorok, Legfrissebb, Top 10 (most népszerű), Legjobbra értékelt, A legtöbben nézték és minden műfaj egy sorban.
- **Szűrők nézet**: az oldal saját szűrőjét kezeli Netflix-felülettel.
  - **Rendezés**: Legfrissebb, Népszerű, Évjárat, Látogatók, IMDb, Cím.
  - **IMDb min.**, **évjárat-tól / -ig** csúszka.
  - **Kategóriák**: mind látszik, egyszerre legfeljebb 3 választható (az oldal is így működik).
  - Végtelen görgetés.

### Lejátszó
- Letisztult címsor (sorozat · évad · rész, feltöltő; filmnél cím, évjárat, IMDb), mellette a gombsor: felirat, forrás, kép a képben, adatlap, mozi mód, résznél előző / következő rész, részek, véletlen rész, automatikus lejátszás, alvó mód és új rész feltöltése.
- **Mozi mód** (`T`), következő / előző rész (`N` / `P`), `Esc`.
- **A lejátszó alatt ugyanaz, mint a filmi.hu-n**: filmeknél és részeknél „A filmről / A sorozatról” blokk (évjárat, évadok, korhatár, IMDb, leírás, szereplők, rendező, műfajok), a részek listája évadválasztóval, szereplők fotóval, hasonló címek, „Hasonló kategóriában” és „További címek X szereplésével” sorok, valamint az egyéb adatok.
- **Pozíció mentése** minden lejátszóból: Videa (a lejátszó saját felületén át), ok.ru, Indavideo, VK Videó (vkvideo.ru), videopark és YouTube. Legközelebb felajánlja: „Folytatás 23:41-től”.
- **Bevezető átugrása**: ha a [TheIntroDB](https://theintrodb.org) adatbázisában van időpont a részhez, a lejátszó jobb alsó sarkában „Bevezető átugrása” gomb jelenik meg (a Beállításokban automatikusra is állítható).
- **Következő rész**: a stáblistánál (adat nélkül az utolsó 20 másodpercben) „Következik: … · 1. évad 2. rész” doboz 10 másodperces visszaszámlálással és „Stáblista nézése” gombbal.
- A reklámhelyeket (`.add`) elrejti (Beállítások → Reklámszűrő).
- **Reklámszűrő a lejátszóban:** a videa és a többi beágyazott lejátszó nem nyithat felugró ablakot, és a videóra koppintva nem visz át a videa.hu-ra. Részváltás után a lejátszó magától indul (telefonon némítva, a „Koppints a hangért” gombbal hangosítható).

## Képek

| | |
|---|---|
| ![Sorok](img/jobbmintatv-sorok.jpg) | ![Részletek](img/jobbmintatv-reszletek.jpg) |
| ![Szűrők](img/jobbmintatv-szurok.jpg) | |

## Műszaki részletek (fejlesztőknek)

- Az oldal régi jQuery-s, quirks módú és windows-1250 kódolású. A szkript a lekért oldalakat `TextDecoder(document.characterSet)`-tel olvassa, a keresést windows-1250 szerint kódolja (`encHU`), a régi `float`-os elrendezést `float:none` szabályokkal semlegesíti.
- Böngésző URL: `/{sorozatok|filmek|mind}/{rendezés}/{oldal}/{kat1}/{kat2}/{kat3}/{imdb}/{évMin}/{évMax}`.
- Lejátszó-ügynök a beágyazott lejátszókban, `postMessage`-dzsel. Videánál emellett a lejátszó saját felületét is használja (`videaPlayer.getCurrentTime/seekTo`).
- Tárolás: `GM_setValue` (`nf-watch`, `nf-prog`, `nf-tr`, `tmdbKey`, `nf-muted`, `nf-trailers`).

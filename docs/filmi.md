# filmi.hu – Netflix-stílus

**[Telepítés egy kattintással](https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/netflix-style.user.js)** (az egyesített szkript, mindkét oldalon működik) · a Tampermonkey beállításáról és a TMDB-kulcsról a [fő leírás](../README.md#telepítés-lépésről-lépésre) szól.

![Főoldal](img/filmi-fooldal.jpg)


## Mit változtat meg?

### Fejléc és kereső
- Fix, görgetésre sötétedő fejléc a filmi.hu logóval és menügombokkal: **Kezdőlap · Sorozatok · Filmek · Rajzfilmek**, novemberben és decemberben **Karácsonyi** is.
- **Élő kereső**: gépelés közben a filmi.hu saját keresőjéből tölti a találatokat rácsba (talált címek száma, „További találatok” gomb). Műfajokat javasol, és megjegyzi a legutóbbi 8 keresést. A `/` billentyű bárhonnan a keresőbe ugrik.
- A filmi.hu keresési oldala (`/?search=…`) is ezt a felületet mutatja.

### Főoldal
- **Kiemelt sáv**: a „Jelenleg a legnépszerűbb” első hat címe forog, leírással, IMDb-pontszámmal, korhatárral és műfajokkal.
  - TMDB-kulccsal széles háttérkép és pár másodperc után a hivatalos előzetes jelenik meg.
  - Kulcs nélkül elmosott háttér és jobb oldalt élesen a plakát.
- **Sorok**: Folytasd a nézést · Saját előzményeim · **Top 10** (nagy sorszámokkal) · Premier filmek és sorozatok · Népszerű sorozatok · Karácsonyi hangulat (télen) · Friss feltöltések · Mások most ezt nézik · Új sorozatrészek · 12 műfajsor · Teljes filmek · műfajgombok.
- A műfajsorok csak akkor töltődnek be, amikor odagörgetsz.

### Kártyák, mini-kártya, részletek ablak
- Álló plakátok. A sorozatokon kis **SOROZAT** címke, ráhúzásra megjelenik a cím, az IMDb-pontszám és az évjárat.
- **Mini-kártya** ráhúzásra: előzetes vagy háttérkép, ▶ lejátszás (vagy folytatás), ⌄ részletek, IMDb, korhatár, évadszám, műfajok.
- **Részletek ablak** kattintásra: nagy fejléc előzetessel, leírás, eredeti cím, szereplők, műfajok és hasonló címek sora.
  - Sorozatnál **évadválasztó** és a részek listája. Az adatokat a filmi.hu „Összes rész” listájából veszi, így minden évad egy helyen van.
  - Ha már nézted a sorozatot, a gomb „Folytatás É2:R5”, mellette „Elölről” gomb.

### Szereplők, egyéb adatok, ajánló
- Szereplősáv fotókkal (TMDB vagy Wikipédia) és TMDB-kulccsal szereppel, kattintásra az oldal szereplőoldala a további filmekkel.
- „Egyéb adatok” doboz: alkotó vagy rendező, bemutató, évadok, hossz, ország, nyelv, csatorna vagy stúdió, TMDB-pontszám és az oldal saját adatai.
- Ajánló: „Hasonló kategóriában”, „További címek X szereplésével”, a főoldalon pedig „Neked ajánljuk”, „Mert megnézted: …” és „Kedvenc szereplőd: …”.

### Sorozatok és Filmek oldal
- **Sorok nézet** (`/sorozatok`, `/online-filmek`): kiemelt sáv a legfrissebb címekkel, saját sorok, Legújabb / Friss feltöltések, Top 10, Premierek, Legjobbra értékelt és minden műfaj egy sorban.
- **Szűrők nézet** (jobb felső gomb, illetve a műfaj- és évjárat-oldalak `/category/…`, `/series/…`, `/videos/…`):
  - **Rendezés**: Legfrissebb, IMDb, Évjárat, Cím (A–Z).
  - **IMDb min.**, **évjárat-tól / -ig** csúszka.
  - **Kategóriák**: 25 műfaj, egyszerre több is. Két vagy több műfajnál választhatsz: **Mindegyik** (pl. akció ÉS vígjáték) vagy **Bármelyik**.
  - Végtelen görgetés. A szűrők a címsorban maradnak (pl. `/online-filmek#racs/k=28.27/r=imdb`), így könyvjelzőzhetők.

> **Miért lassabb néha a szűrés?** A filmi.hu-n nincs olyan szűrő, ami egyszerre kezelné a műfajt, az évjáratot és az IMDb-t. Ezért a szkript tölti le a listákat, és maga szűr. A „Mindegyik” módban minden cím adatlapját is megnézi (gyorsítótárazva), ezért ott látod, hány oldalt nézett már át.

### Lejátszó oldal (`/video/…`)
- A **lejátszó előtti reklámot átugorja**: a film lejátszója azonnal betölt, már az oldal betöltése közben. Kikapcsolható a Beállítások Reklámszűrő részében (fogaskerék ikon a fejlécben).
- **Reklámszűrő a lejátszóban:** a videa és a többi beágyazott lejátszó nem nyithat felugró ablakot, és a videóra koppintva nem visz át a videa.hu-ra. Részváltás után a lejátszó magától indul (telefonon némítva, a „Koppints a hangért” gombbal hangosítható).
- Letisztult címsor: sorozatnál „1. évad · 2. rész · 206 rész összesen”, filmnél évjárat, IMDb, műfajok.
- Gombok: **Előző**, **Következő**, **Részek** (a listára görget), **Mozi mód**. Billentyűk: `N`, `P`, `T`, `Esc`.
- Alatta Netflix-adatlap: leírás, szereplők, műfajok, a részek listája évadválasztóval, „MOST NÉZED” jelöléssel és a már nézett részek folyamatcsíkjával. Legalul a hasonló címek sora.
- **Pozíció mentése**: az ok.ru, Videa és Indavideo lejátszóból néhány másodpercenként elmenti, hol tartasz. Legközelebb oda teker, és szól: „Folytatás 23:41-től” (az **Elölről** gombbal mégis az elejétől nézheted).
- **Bevezető átugrása**: ha a [TheIntroDB](https://theintrodb.org) adatbázisában van időpont az adott részhez, a bevezető (és ha van, az előzmények vagy az előzetes) alatt a lejátszó jobb alsó sarkában megjelenik a **Bevezető átugrása** gomb. A Beállításokban automatikusra is állíthatod (ilyenkor egy „Vissza” gombbal visszaléphetsz), vagy kikapcsolhatod.
- **Következő rész**: a stáblista elején (vagy ha nincs adat, a rész utolsó 20 másodpercében) Netflix-szerű doboz jelenik meg: „Következik: Jóbarátok · 1. évad 3. rész”, piros csíkkal visszaszámol 10 másodpercet, utána átvált a következő részre. A **Stáblista nézése** gombbal maradhatsz, és ha megállítod a lejátszást, a visszaszámlálás is megáll. A Beállításokban kikapcsolható.

> Az időpontok az eredeti kiadáshoz tartoznak, a magyar feltöltés néha eltér tőle. Ezért alapból gomb van, nem automatikus ugrás. A stáblista időpontját a szkript csak akkor használja, ha az belefér a videóba.

## Képek

| | |
|---|---|
| ![Sorok](img/filmi-sorok.jpg) | ![Mini-kártya](img/filmi-minikartya.jpg) |
| ![Részletek](img/filmi-reszletek.jpg) | ![Szűrők](img/filmi-szurok.jpg) |
| ![Kereső](img/filmi-kereso.jpg) | ![Lejátszó](img/filmi-lejatszo.jpg) |

## Műszaki részletek (fejlesztőknek)

- Futás: `@run-at document-start`. A CSS rögtön betöltődik, az eredeti tartalom addig rejtve marad, amíg a Netflix-nézet felépül. Ha valami hibára fut, az eredeti oldal jelenik meg.
- Adatforrások: a filmi.hu saját HTML-oldalai (`.row.list .card` kártyák, `#reszekAdat` résztábla, `application/ld+json` leírás, IMDb-link). Ezeket `fetch` + `DOMParser` olvassa, munkamenetre gyorsítótárazva.
- Lejátszó-ügynök: ugyanez a szkript fut az `ok.ru/videoembed`, `videa.hu/player` és `embed.indavideo.hu` iframe-ekben is, de csak akkor, ha filmi.hu-ba vannak ágyazva. Megkeresi a fő `<video>` elemet, `postMessage`-dzsel jelenti a pozíciót, és végrehajtja a tekerést.
- Tárolás: `GM_setValue` (`nf-watch`, `nf-prog`, `nf-tr`, `nf-seg`, `tmdbKey`, `nf-muted`, `nf-skipad`, `nf-skipintro`, `nf-autonext`, `nf-trailers`).
- Átugrás: `GET https://api.theintrodb.org/v2/media?imdb_id=…&season=…&episode=…` (kulcs nélkül). A válaszban `intro`, `recap`, `credits`, `preview` tömbök vannak `start_ms` / `end_ms` mezőkkel (`null` = a videó eleje, illetve vége). A találatot 14 napig, a „nincs adat” választ 3 napig tárolja. A lejátszó-ügynök másodpercenként jelenti a pozíciót, az ugrást ugyanazzal a `seek` paranccsal végzi, mint a folytatást.
- Előzetesek: TMDB `/find/{imdb}` → `/{tv|movie}/{id}/videos`. A legjobb találat a magyar nyelvű, hivatalos „Trailer”. A `youtube-nocookie.com` beágyazást `postMessage`-dzsel vezérli, és csak akkor mutatja, ha a YouTube jelezte, hogy tényleg elindult.

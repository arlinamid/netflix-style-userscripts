# Netflix-stílusú userscriptek magyar streamingoldalakhoz

Két [Tampermonkey](https://www.tampermonkey.net/)-szkript, amely a **filmi.hu** és a **JobbMintATv** oldalt Netflix-szerű felületté alakítja: forgó kiemelt sáv hivatalos előzetesekkel, teljes szélességű sorok, Top 10, élő kereső, részletek ablak évadválasztóval, ráhúzásra megnyíló mini-kártya, szűrhető böngésző, mozi módos lejátszó. A szkript azt is megjegyzi, melyik résznél és hányadik percnél tartasz.

A szkriptek csak a te böngésződben változtatják meg az oldal kinézetét és kezelését. Tartalmat nem tárolnak, nem töltenek le és nem tesznek közzé, a filmeket továbbra is az eredeti oldal és az ott beágyazott lejátszók adják.

| Oldal | Szkript | Verzió | Telepítés |
|---|---|---|---|
| [filmi.hu](https://filmi.hu) | [`filmi/filmi-netflix.user.js`](filmi/filmi-netflix.user.js) | 1.2.0 | **[Telepítés egy kattintással](https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/filmi/filmi-netflix.user.js)** |
| [JobbMintATv](https://jobbmintatv.pro) | [`jobbmintatv/jobbmintatv-netflix.user.js`](jobbmintatv/jobbmintatv-netflix.user.js) | 2.7.3 | **[Telepítés egy kattintással](https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/jobbmintatv/jobbmintatv-netflix.user.js)** |

![filmi.hu – főoldal Netflix-stílusban](docs/img/filmi-fooldal.jpg)

---

## Tartalom

- [Funkciók](#funkciók)
- [Telepítés lépésről lépésre](#telepítés-lépésről-lépésre)
- [Előzetesek bekapcsolása (TMDB-kulcs)](#előzetesek-bekapcsolása-tmdb-kulcs)
- [Használat](#használat)
- [Beállítások](#beállítások)
- [Adatkezelés](#adatkezelés)
- [Hibaelhárítás](#hibaelhárítás)
- [Frissítés, kikapcsolás, eltávolítás](#frissítés-kikapcsolás-eltávolítás)
- [Képernyőképek](#képernyőképek)
- [Felelősségkizárás és licenc](#felelősségkizárás-és-licenc)

---

## Funkciók

Mindkét szkriptben megvan:

- **Netflix-fejléc**: lekerekített gombokból álló menü, görgetésre sötétedő sáv, mindig kéznél lévő kereső.
- **Kiemelt sáv (hero)**: forgó, nagy kiemelés a legnépszerűbb címekkel, leírással, IMDb-pontszámmal, korhatárral. TMDB-kulccsal pár másodperc után a háttérkép helyén **elindul a hivatalos előzetes** (némítva, egy gombbal hangosítható).
- **Teljes szélességű sorok**: lapozó nyilakkal, Top 10 sor nagy sorszámokkal, műfajsorok, amelyek csak akkor töltődnek be, amikor odagörgetsz.
- **Folytasd a nézést**: sorozatonként az utoljára nézett rész, folyamatjelző csíkkal. Ha végignézted, a következő részt ajánlja.
- **Saját előzményeim**: minden cím, amit néztél, a legutóbbi elöl, Mind / Sorozatok / Filmek fülekkel. A kártya sarkában lévő × gombbal törölhetsz belőle.
- **Mini-kártya**: ha egy borítón tartod az egeret, Netflix-szerű kis kártya nyílik előzetessel, pontszámmal, műfajokkal. Az egér elmozdításakor biztosan bezárul, az előzetes is leáll.
- **Részletek ablak**: nagy fejléckép vagy előzetes, leírás, szereplők, műfajok. Sorozatnál évadválasztó és a részek listája, rajtuk a nézési folyamattal.
- **Élő Netflix-kereső**: gépelés közben azonnal mutatja a találatokat rácsban. Javasol műfajokat, és megjegyzi a legutóbbi kereséseidet. Billentyűzettel is kezelhető.
- **Böngésző szűrőkkel**: Sorozatok és Filmek oldal Netflix-sorokkal, illetve **Szűrők** nézet rendezéssel, IMDb-minimum- és évjárat-csúszkával, több kategória kiválasztásával és végtelen görgetéssel.
- **Lejátszó**: letisztult címsor, előző / következő rész gomb, **mozi mód**, billentyűparancsok.
- **Folytatás pontos pozícióval**: a szkript megjegyzi, hányadik percnél jártál, és legközelebb felajánlja: „Folytatás 23:41-től”.
- **Bevezető átugrása és automatikus következő rész** (filmi.hu): a [TheIntroDB](https://theintrodb.org) közösségi adatbázisa alapján „Bevezető átugrása” gomb a lejátszón, a stáblistánál pedig Netflix-szerű „Következő rész” doboz 10 másodperces visszaszámlálással.
- **Reklámok**: a banner-reklámhelyeket elrejti.

Oldalankénti részletek: [filmi.hu](filmi/README.md) · [JobbMintATv](jobbmintatv/README.md)

---

## Telepítés lépésről lépésre

### 1. Telepítsd a Tampermonkey bővítményt

| Böngésző | Letöltés |
|---|---|
| Google Chrome, Brave, Opera, Vivaldi | [Chrome Web Store – Tampermonkey](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo) |
| Microsoft Edge | [Edge-bővítmények – Tampermonkey](https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd) |
| Mozilla Firefox | [Firefox-kiegészítők – Tampermonkey](https://addons.mozilla.org/hu/firefox/addon/tampermonkey/) |

Kattints a „Hozzáadás a Chrome-hoz” (Edge-ben „Beszerzés”, Firefoxban „Hozzáadás a Firefoxhoz”) gombra, majd hagyd jóvá.

### 2. Engedélyezd a felhasználói szkripteket (Chrome és Edge)

Az újabb Chrome- és Edge-verziókban a Tampermonkey csak akkor futtat szkriptet, ha ezt külön engedélyezed:

- **Chrome (138-as verziótól):** nyisd meg a `chrome://extensions` oldalt, a Tampermonkey kártyáján kattints a **Részletek** gombra, és kapcsold be a **Felhasználói szkriptek engedélyezése** (Allow User Scripts) kapcsolót.
- **Régebbi Chrome:** a `chrome://extensions` oldal jobb felső sarkában kapcsold be a **Fejlesztői mód** kapcsolót.
- **Edge:** az `edge://extensions` oldalon kapcsold be a **Fejlesztői mód** kapcsolót. Ha a Tampermonkey részletei között van **Felhasználói szkriptek engedélyezése** kapcsoló, azt is kapcsold be.
- **Firefox:** nincs teendő.

> Ha ezt kihagyod, a Tampermonkey ikonján figyelmeztetés jelenik meg, és a szkript nem fut. A Tampermonkey saját útmutatója: [tampermonkey.net – Q209](https://www.tampermonkey.net/faq.php?q=Q209).

### 3. Telepítsd a szkriptet

Kattints a megfelelő linkre:

- **filmi.hu:** [filmi-netflix.user.js telepítése](https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/filmi/filmi-netflix.user.js)
- **JobbMintATv:** [jobbmintatv-netflix.user.js telepítése](https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/jobbmintatv/jobbmintatv-netflix.user.js)

A Tampermonkey megnyitja a telepítő oldalt, ahol látod a szkript nevét, verzióját és azt, hogy mely oldalakon fut. Kattints a **Telepítés** gombra. Mindkettőt telepítheted, egymást nem zavarják.

<details>
<summary><b>Kézi telepítés (ha a link nem nyitja meg a Tampermonkeyt)</b></summary>

1. Nyisd meg a szkriptfájlt itt a repóban (pl. [`filmi/filmi-netflix.user.js`](filmi/filmi-netflix.user.js)), és kattints a **Raw** gombra, vagy másold ki a teljes tartalmát.
2. Kattints a böngésző eszköztárán a Tampermonkey ikonra → **Új szkript létrehozása…**
3. Töröld ki az alapértelmezett tartalmat, illeszd be a szkriptet, majd mentsd: **Fájl → Mentés** vagy `Ctrl+S`.

Kézi telepítésnél is működik az automatikus frissítés, mert a szkript fejléce tartalmazza a frissítési címet.
</details>

### 4. Nyisd meg az oldalt

Menj a [filmi.hu](https://filmi.hu) vagy a [jobbmintatv.pro](https://jobbmintatv.pro) oldalra, és frissítsd (`F5`). Ha minden rendben, Netflix-szerű sötét felületet látsz piros logóval és lekerekített menügombokkal.

Az első látogatáskor a jobb alsó sarokban felugrik egy kérdés az előzetesekről. Ezt a következő részben állíthatod be, vagy a **Most nem** gombbal kihagyhatod.

---

## Előzetesek bekapcsolása (TMDB-kulcs)

Az előzeteseket és (a filmi.hu-n) a széles háttérképeket a [The Movie Database (TMDB)](https://www.themoviedb.org/) ingyenes API-ja adja. Ehhez saját, ingyenes kulcs kell. Kulcs nélkül is működik minden más, csak a képek maradnak állók.

1. Regisztrálj a [themoviedb.org](https://www.themoviedb.org/signup) oldalon, és erősítsd meg az e-mail-címedet.
2. Nyisd meg a **Beállítások → API** oldalt: [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api).
3. Igényelj kulcsot: típusnak válaszd a **Developer**t, a célnál írd, hogy személyes használat (pl. „personal userscript”). Az űrlap után azonnal megkapod.
4. Másold ki **vagy** az **API Read Access Token**t (hosszú szöveg), **vagy** az **API Key**t (32 karakter). Mindkettő működik.
5. A filmi.hu vagy JobbMintATv oldalon kattints a Tampermonkey ikonra → a szkript neve alatt **TMDB API-kulcs beállítása** → illeszd be → OK.
6. Az első előzetesnél a Tampermonkey megkérdezheti, hogy a szkript elérheti-e az `api.themoviedb.org` címet. Válaszd a **Mindig engedélyez** (Always allow) lehetőséget.
7. Frissítsd az oldalt.

A kulcs csak a te böngésződben, a Tampermonkey tárolójában marad. Mindkét szkriptnek külön kell megadni, mert a Tampermonkey szkriptenként tárolja az adatokat.

> Az előzeteseket a YouTube adatvédelmi módú lejátszója (`youtube-nocookie.com`) játssza le, mindig némítva indulnak. A hangszóró ikonnal hangosíthatod őket, a szkript ezt megjegyzi.

---

## Használat

### Billentyűparancsok

| Billentyű | Hol | Mit csinál |
|---|---|---|
| `/` | bárhol | a keresőbe ugrik |
| `Esc` | kereső / részletek ablak / mozi mód | bezárja, illetve kilép |
| `↓` `↑` `←` `→` | keresési találatok | lépkedés a rácsban, `Enter` megnyitja |
| `N` | lejátszó | következő rész |
| `P` | lejátszó | előző rész |
| `T` | lejátszó | mozi mód be/ki |

### Kártyák és részletek

- **Egy kattintás a borítón**: megnyílik a részletek ablak (a böngésző Vissza gombja bezárja).
- **Ráhúzás**: fél másodperc után mini-kártya nyílik. A ▶ gomb rögtön lejátssza (vagy ott folytatja, ahol abbahagytad), a ⌄ gomb megnyitja a részleteket.
- **Ctrl / középső kattintás**: új lapon nyitja meg az eredeti oldalt.
- A **Folytasd a nézést** sor kártyái egyenesen a lejátszóra visznek.

### Szűrők

A Sorozatok / Filmek oldalon a jobb felső **Szűrők** gombbal váltasz rácsnézetre:

- **Rendezés**: legfrissebb, IMDb, évjárat, cím.
- **IMDb min.** és **évjárat-tól / -ig** csúszka: a csúszka elengedésekor frissül a lista.
- **Kategóriák**: több is kiválasztható. A filmi.hu-n választhatsz, hogy mindegyik vagy bármelyik kategória egyezzen.
- A szűrők a címsorban is megmaradnak, így könyvjelzőzheted vagy elküldheted őket.

---

## Beállítások

A Tampermonkey ikonra kattintva, a szkript neve alatt:

| Menüpont | filmi.hu | JobbMintATv |
|---|:---:|:---:|
| TMDB API-kulcs beállítása | ✓ | ✓ |
| Előzetesek be/ki | ✓ | ✓ |
| Lejátszó előtti reklám átugrása be/ki | ✓ | – |
| Bevezető átugrása: gomb / automatikus / ki | ✓ | – |
| Következő rész automatikusan be/ki | ✓ | – |

Haladóknak: minden szkript elején van egy `CFG` blokk (pl. hány elem forogjon a kiemelt sávban, milyen gyorsan, milyen legyen a kiemelőszín). Ha ezt átírod, egy frissítés felülírhatja, ezért inkább kapcsold ki az automatikus frissítést annál a szkriptnél.

---

## Adatkezelés

- A nézési előzmények, a lejátszási pozíciók, a TMDB-kulcs és a beállítások **csak a te böngésződben**, a Tampermonkey tárolójában vannak. Semmit nem küldünk el sehová.
- A szkript a TMDB API-nak csak egy cím IMDb-azonosítóját küldi el, hogy megtalálja hozzá az előzetest és a háttérképet. Az eredményt helyben tárolja, így ugyanazt a címet nem kérdezi le újra.
- A filmi.hu-szkript a TheIntroDB-nek az IMDb-azonosítót, valamint az évad és a rész számát küldi el, hogy megkapja a bevezető és a stáblista időpontját. Ehhez nem kell kulcs, és ezt is helyben tárolja.
- Az előzményeket bármikor törölheted kártyánként (× gomb), vagy teljesen: Tampermonkey Vezérlőpult → a szkript → **Tárolás** fül.

---

## Hibaelhárítás

<details>
<summary><b>Semmi nem változott az oldalon</b></summary>

- Nézd meg, hogy a Tampermonkey ikonján van-e szám vagy figyelmeztetés. Ha figyelmeztetés van, nincs bekapcsolva a **Felhasználói szkriptek engedélyezése** vagy a **Fejlesztői mód** (lásd [2. lépés](#2-engedélyezd-a-felhasználói-szkripteket-chrome-és-edge)).
- A Tampermonkey Vezérlőpulton ellenőrizd, hogy a szkript be van-e kapcsolva (zöld kapcsoló).
- Frissítsd az oldalt `Ctrl+F5`-tel.
</details>

<details>
<summary><b>Nem indulnak az előzetesek</b></summary>

- Add meg a TMDB-kulcsot (lásd fent), és frissítsd az oldalt.
- Ha a Tampermonkey rákérdezett a TMDB elérésére, és azt választottad, hogy ne engedje: Vezérlőpult → a szkript → **Beállítások** → *XHR-biztonság* résznél engedélyezd az `api.themoviedb.org` címet.
- Egyes reklámblokkolók letiltják a `youtube-nocookie.com` címet. Ezt engedélyezd a filmi.hu-n vagy a jobbmintatv.pro-n.
- Ha be van kapcsolva a rendszerben a *Mozgás csökkentése* vagy a böngészőben az *Adatforgalom-takarékosság*, a szkript nem indít magától előzetest. A részletek ablakban a ↻ gombbal ilyenkor is elindíthatod.
- Nem minden címhez van előzetes a TMDB-n. Ilyenkor a kép marad.
</details>

<details>
<summary><b>Nem jegyzi meg, hol tartok</b></summary>

- A pozíciót a beágyazott lejátszóból olvassa ki (filmi.hu: ok.ru, Videa, Indavideo; JobbMintATv: ezeken felül videopark és YouTube is). Ehhez a Tampermonkeynak a lejátszó oldalán is futnia kell. Ha korábban letiltottad a szkriptet ezeken a címeken, engedélyezd újra.
- A pozíciót néhány másodpercenként menti, és amikor bezárod a lapot. Ha csak pár másodpercig néztél bele, még nincs mit folytatni.
</details>

<details>
<summary><b>Nem jelenik meg a „Bevezető átugrása” gomb, vagy rossz helyre ugrik</b></summary>

- Az időpontokat a [TheIntroDB](https://theintrodb.org) közösségi adatbázisa adja. Nem minden sorozathoz és részhez van benne adat, ilyenkor nincs gomb.
- Az időpontok az eredeti kiadáshoz tartoznak. A filmi.hu-n lévő magyar változat néha rövidebb vagy hosszabb, ezért alapból gomb van, nem automatikus ugrás. Ha egy sorozatnál rendszeresen rossz helyre ugrik, az adatbázisban magad is javíthatod.
- A „Következő rész” doboz akkor is megjelenik a rész utolsó 20 másodpercében, ha az adatbázisban nincs stáblista-időpont.
</details>

<details>
<summary><b>Szétesett a kinézet / valami nem működik</b></summary>

Az oldalak időnként átalakítják a saját kódjukat, ilyenkor a szkriptet is igazítani kell. Nyiss egy [hibajegyet](https://github.com/arlinamid/netflix-style-userscripts/issues): írd le, melyik oldalon és melyik aloldalon (URL), mit csináltál, és ha lehet, csatolj képernyőképet. Ideiglenesen a Tampermonkey ikonjában kikapcsolhatod a szkriptet, ekkor az eredeti oldal jelenik meg.
</details>

---

## Frissítés, kikapcsolás, eltávolítás

- **Frissítés:** automatikus. A Tampermonkey naponta ellenőrzi, van-e új verzió. Azonnal is frissíthetsz: Vezérlőpult → a szkript sorában a dátumra kattintva, vagy **Segédprogramok → Frissítések keresése**. Ha újra rákattintasz a telepítési linkre, az is frissít. Az előzményeid megmaradnak.
- **Ideiglenes kikapcsolás:** Tampermonkey ikon → a szkript melletti kapcsoló, majd frissítsd az oldalt.
- **Eltávolítás:** Tampermonkey Vezérlőpult → a szkript sorában a kuka ikon. Ezzel az előzmények is törlődnek.

---

## Képernyőképek

### filmi.hu

| | |
|---|---|
| ![Sorok, Top 10](docs/img/filmi-sorok.jpg) | ![Mini-kártya](docs/img/filmi-minikartya.jpg) |
| Folytasd a nézést, Saját előzményeim, Top 10 | Mini-kártya ráhúzásra |
| ![Részletek ablak](docs/img/filmi-reszletek.jpg) | ![Szűrők](docs/img/filmi-szurok.jpg) |
| Részletek ablak évadválasztóval | Szűrők: rendezés, csúszkák, kategóriák |
| ![Kereső](docs/img/filmi-kereso.jpg) | ![Lejátszó](docs/img/filmi-lejatszo.jpg) |
| Élő kereső | Lejátszó: címsor, részek listája |

### JobbMintATv

| | |
|---|---|
| ![Főoldal](docs/img/jobbmintatv-fooldal.jpg) | ![Sorok](docs/img/jobbmintatv-sorok.jpg) |
| Kiemelt sáv | Sorok, Top 10 |
| ![Részletek](docs/img/jobbmintatv-reszletek.jpg) | ![Szűrők](docs/img/jobbmintatv-szurok.jpg) |
| Részletek ablak | Szűrők |

> A képernyőképek TMDB-kulcs nélkül készültek, ezért állók a képek. Kulccsal a kiemelt sávban és a mini-kártyán előzetes fut.

---

## Felelősségkizárás és licenc

- Ezek a szkriptek független, nem hivatalos kiegészítők. Semmilyen kapcsolatban nem állnak a filmi.hu, a JobbMintATv vagy a Netflix üzemeltetőivel. A „Netflix” név csak a megjelenés stílusát jelöli.
- A szkriptek csak a te böngésződben változtatják meg az oldalak megjelenését. Tartalmat nem tárolnak és nem terjesztenek, a lejátszott tartalmakért az adott oldal felel.
- A filmi.hu-szkript a lejátszó előtti reklámot alapból átugorja. Ha támogatni szeretnéd az oldalt, ezt a Tampermonkey menüben kikapcsolhatod.
- Az átugrási időpontokat a [TheIntroDB](https://theintrodb.org) közösségi adatbázisa szolgáltatja.
- This product uses the TMDB API but is not endorsed or certified by TMDB. ![TMDB](https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg)

Licenc: [MIT](LICENSE) · Készítette: Rózsavölgyi János ([@arlinamid](https://github.com/arlinamid)) · Változások: [CHANGELOG.md](CHANGELOG.md)

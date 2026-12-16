# Netflix-stílusú userscriptek magyar streamingoldalakhoz

Egyetlen [Tampermonkey](https://www.tampermonkey.net/)-szkript, amely a **filmi.hu** és a **JobbMintATv** oldalt Netflix-szerű felületté alakítja: forgó kiemelt sáv hivatalos előzetesekkel, teljes szélességű sorok, Top 10, élő kereső, részletek ablak évadválasztóval, ráhúzásra megnyíló mini-kártya, szűrhető böngésző, mozi módos lejátszó. A szkript azt is megjegyzi, melyik résznél és hányadik percnél tartasz.

A szkriptek csak a te böngésződben változtatják meg az oldal kinézetét és kezelését. Tartalmat nem tárolnak, nem töltenek le és nem tesznek közzé, a filmeket továbbra is az eredeti oldal és az ott beágyazott lejátszók adják.

### **[Telepítés egy kattintással](https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/netflix-style.user.js)**

**Telefonon:** **[mobil változat telepítése](https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/netflix-style.mobile.user.js)**. Lásd: [Telefonon (mobil változat)](#telefonon-mobil-változat).

[`netflix-style.user.js`](netflix-style.user.js) · verzió 4.14.0 · egy szkript, két oldal: [filmi.hu](https://filmi.hu) és [JobbMintATv](https://jobbmintatv.pro). A TMDB-kulcsot elég egyszer megadni, az előzmények oldalanként külön maradnak.

> **Korábban a két külön szkriptet használtad?** Lásd: [Átállás a külön szkriptekről](#átállás-a-külön-szkriptekről).

![filmi.hu – főoldal Netflix-stílusban](docs/img/filmi-fooldal.jpg)

---

## Tartalom

- [Funkciók](#funkciók)
- [Telepítés lépésről lépésre](#telepítés-lépésről-lépésre)
- [Telefonon (mobil változat)](#telefonon-mobil-változat)
- [Előzetesek bekapcsolása (TMDB-kulcs)](#előzetesek-bekapcsolása-tmdb-kulcs)
- [Használat](#használat)
- [Beállítások](#beállítások)
- [Adatkezelés](#adatkezelés)
- [Hibaelhárítás](#hibaelhárítás)
- [Átállás a külön szkriptekről](#átállás-a-külön-szkriptekről)
- [Frissítés, kikapcsolás, eltávolítás](#frissítés-kikapcsolás-eltávolítás)
- [Képernyőképek](#képernyőképek)
- [Fejlesztés](#fejlesztés)
- [Felelősségkizárás és licenc](#felelősségkizárás-és-licenc)

---

## Funkciók

Mindkét oldalon megvan:

- **Netflix-fejléc**: lekerekített gombokból álló menü, görgetésre sötétedő sáv, mindig kéznél lévő kereső.
- **Kiemelt sáv (hero)**: forgó, nagy kiemelés a legnépszerűbb címekkel, leírással, IMDb-pontszámmal, korhatárral. TMDB-kulccsal pár másodperc után a háttérkép helyén **elindul a hivatalos előzetes** (némítva, egy gombbal hangosítható).
- **Teljes szélességű sorok**: lapozó nyilakkal, Top 10 sor nagy sorszámokkal, műfajsorok, amelyek csak akkor töltődnek be, amikor odagörgetsz.
- **Folytasd a nézést**: sorozatonként az utoljára nézett rész, folyamatjelző csíkkal. Ha végignézted, a következő részt ajánlja.
- **Saját előzményeim**: minden cím, amit néztél, a legutóbbi elöl, Mind / Sorozatok / Filmek fülekkel. A kártya sarkában lévő × gombbal törölhetsz belőle.
- **Mini-kártya**: ha egy borítón tartod az egeret, Netflix-szerű kis kártya nyílik előzetessel, pontszámmal, műfajokkal, TMDB-kulccsal széles háttérképpel. A két oldalon ugyanúgy működik. Keresés közben csak a találatok fölött nyílik meg. Az egér elmozdításakor biztosan bezárul, az előzetes is leáll.
- **Részletek ablak**: nagy fejléckép vagy előzetes, leírás, szereplők, műfajok. Sorozatnál évadválasztó és a részek listája, rajtuk a nézési folyamattal.
- **Szereplők és egyéb adatok**: szereplősáv fotókkal (TMDB-ből, kulcs nélkül vagy ha ott nincs kép, a Wikipédiából), TMDB-kulccsal szereppel is, például „Rachel Green · 236 rész”. Egy szereplőre kattintva az oldalon lévő további filmjeihez jutsz. Alatta a Netflix „Egyéb adatok” doboza: alkotó vagy rendező, forgatókönyv, zene, bemutató, évadok, hossz, ország, eredeti nyelv, csatorna vagy stúdió, TMDB-pontszám, plusz az oldal saját adatai.
- **Saját listám** – Az adatlapokon és a „Máshol” lejátszóban mentett címeket a kezdőlapon találod. A „Máshol” lejátszóban a „Főcím beállítása” gombbal saját időhatárokat adhatsz meg.
- **Ajánló**: a részleteknél „Hasonló kategóriában” (minél több közös műfaj, annál előrébb) és „További címek X szereplésével” a főszereplőkre. A főoldalon az előzményeid műfajai és szereplői, valamint a „Máshol” nézett címeid TMDB-ajánlásai alapján **Neked ajánljuk** (az ajánlás okával; a máshol elérhető címeken jelölés: a másik oldal neve, OK.RU vagy EREDETI NYELVEN), **Mert megnézted: …** és **Kedvenc szereplőd: …** sor.
- **Élő Netflix-kereső**: gépelés közben azonnal mutatja a találatokat rácsban. Javasol műfajokat, és megjegyzi a legutóbbi kereséseidet. Billentyűzettel is kezelhető.
- **Médiaklikk**: mindkét főoldalon külön sorban láthatók a magyarfilmes katalógus friss retró címei. A kereső a teljes Médiaklikket nézi; egy sorozat egy kártya, ami a lejátszónézetben a részlistával nyílik. A kártyára kattintva a Médiaklikk lejátszója ezen a lapon indul, saját lejátszónézetben. Filmnél a film adatai, sorozatnál az évadválasztó és a többi rész látható. Az évadot és a részszámot a Wikipédia epizódlistájából, kulccsal a TMDB-ből egyezteti. A nézet ugyanúgy menti a pozíciót és folytat, mint a többi lejátszó, felirattal és kép a képben móddal. Ha a lejátszó 101102-es hibát jelez, a reklámblokkoló okozza: engedélyezd a mediaklikk.hu-t.
- **Máshol: ami egyik oldalon sincs meg**: ha a keresett cím nincs az oldalon, a kereső alján megjelenik a „Máshol” rész. A szkript a TMDB-ben (kulccsal) és a magyar Wikipédiában / Wikidatában (kulcs nélkül is) megkeresi, mire gondolsz. Magyar címre is megtalálja az eredeti címet, az évszámot és az IMDb-azonosítót. Ha a cím a másik oldalon (filmi.hu ↔ JobbMintATv) fent van, oda visz. Ha egyik oldalon sincs, a 111movies lejátszójával, eredeti nyelven játssza le itt, saját lejátszó-nézetben: évad- és részválasztó, következő rész, bevezető átugrása, felirat, kép a képben, folytatás. Magyar filmnél (és a nagyon régieknél) az ok.ru egy felhasználói feltöltését játssza le. A lejátszónézetben filmnél választható a forrás (ok.ru-feltöltések vagy 111movies).
- **A részek tartalma magyarul**: TMDB-kulccsal a részlistában minden rész címe, rövid tartalma és képe látszik, magyarul. Ahol a TMDB-ben nincs magyar tartalom, a szkript az angolt gépi fordítással mutatja („gépi fordítás”). Kulcs nélkül a magyar Wikipédia epizódlistájából a részek címe jelenik meg.
- **Adatok és ajánlók a lejátszónézetben** (TMDB-kulccsal): az egyik oldalon sem elérhető címeknél is van szereplősáv, egyéb adatok, „Hasonló filmek” és „További címek X szereplésével”. Minden ajánlott címnél jelzi, hol nézhető meg: itt, a másik oldalon, az ok.ru-n vagy online forrásból.
- **Online források**: a lejátszónézetben (ami egyik oldalon sincs meg) a „Forrás” listából választható a lejátszó: 111movies, VidLink, Vidsrc, Vidfast, Videasy, Vidrock, Vidzee, Vidnest, Vidfyi, Vidwtf, MultiEmbed vagy MegaPlay. Ha valamelyiken nincs meg a cím, vagy nem indul, válts másikra. A választást címenként megjegyzi, az új címeknél a legutóbb választott forrással indul. A források a TMDB-azonosítót kapják meg (a 111movies az IMDb-azonosítót is), ezért kulcs nélkül, csak IMDb-azonosítóval a 111movies marad.
- **Hiányzó részek máshonnan**: ha egy sorozat valamelyik része vagy évada nincs fent az oldalon, az adatlap részlistájában halványan, a jelvényén pedig az látszik, hol érhető el: a másik oldalon (filmi.hu ↔ JobbMintATv) vagy online forrásból, eredeti nyelven. A teljes részlista a TMDB-ből jön, kulcs nélkül a magyar Wikipédia epizódlistájából, ehhez kell, hogy az adatlapon legyen IMDb-hivatkozás.
- **Régi magyar filmek (ok.ru)**: a kereső alján az „Az ok.ru-n” sáv a filmhosszú ok.ru-feltöltések közt keres címre vagy szereplőre (pl. „jávor pál”, „karády katalin”, „latabár”). TMDB-kulccsal a szereplők blokkja is mutatja az illető oldalon nem elérhető magyar filmjeit az ok.ru-n. A feltöltések minősége és nyelve változó.
- **Keresés szereplőre és rendezőre** (TMDB-kulccsal): írd be például, hogy „tom hanks” vagy „nolan”. A szkript a TMDB-ből kikeresi, kire gondolsz, és megmutatja az adott oldalon ténylegesen elérhető filmjeit és sorozatait, a legismertebbel kezdve, a szereppel együtt. Több névrokonnál a személyek között válthatsz.
- **Böngésző szűrőkkel**: Sorozatok és Filmek oldal Netflix-sorokkal, illetve **Szűrők** nézet rendezéssel, IMDb-minimum- és évjárat-csúszkával, több kategória kiválasztásával és végtelen görgetéssel.
- **Netflix-stílusú menük és gombok**: az évad-, rész- és forrásválasztók, a Beállítások listái a Netflix évadválasztójának mintájára nyílnak (billentyűzettel is), a gombok és a csúszkák is a Netflixet követik.
- **Lejátszó**: letisztult címsor, előző / következő rész gomb, **mozi mód**, billentyűparancsok.
- **Folytatás pontos pozícióval**: a szkript megjegyzi, hányadik percnél jártál, és legközelebb felajánlja: „Folytatás 23:41-től”.
- **Bevezető átugrása és automatikus következő rész**: a [TheIntroDB](https://theintrodb.org) közösségi adatbázisa alapján „Bevezető átugrása” gomb a lejátszón, a stáblistánál pedig Netflix-szerű „Következő rész” doboz 10 másodperces visszaszámlálással.
- **Netflix és Disney+ a keresőben**: a találatok alatt az is megjelenik, mi van meg a saját Netflix- és Disney+-előfizetésedben. A kártya a Netflix vagy a Disney+ oldalán nyílik meg ezen a lapon, és ott egy gombbal visszajössz. A Disney+-hoz egyszer meg kell nyitni bejelentkezve a disneyplus.com-ot. Mindkettő kikapcsolható a Beállításokban.
- **Kép a képben, részváltással**: a lejátszó melletti gombbal (vagy az `I` billentyűvel) a videó lebegő, mindig felül lévő ablakba kerül (Chrome, Edge). A rész végén a kis ablakban indul a következő rész, az ablak nyitva marad, a bevezető átugrása és a visszaszámlálás ott is működik, és menti, hol tartasz. Bezáráskor a lap arra a részre ugrik, amelyiknél abbahagytad. Ehhez a lapot nyitva kell hagyni.
- **Tévé mód (tévére küldéshez)**: a lejátszó melletti tévé gombbal (vagy az `F` billentyűvel) a videó teljes képernyőn megy, és a részek oldalbetöltés nélkül, ugyanott váltanak. Így a Chrome „Küldés” (Cast) funkciójával tévére vagy Android TV boxra küldött kép a részváltásnál sem akad meg, és a teljes képernyő is megmarad. A bevezető átugrása, a visszaszámlálás, a felirat és a mentés itt is működik. Kilépés: `Esc`, vagy a kép tetejére vitt egérrel előjövő sáv „Kilépés” gombja.
- **Eredeti nyelven (online forrásból)**: a földgömb gombbal az oldal lejátszója helyett egy online forrás indul az eredeti hanggal, a mellette lévő nyíllal pedig kiválaszthatod, melyik: 111movies, VidLink, Vidsrc, Vidfast, Videasy, Vidrock, Vidzee, Vidnest, Vidfyi, Vidwtf, MultiEmbed vagy MegaPlay (vagy vissza az oldal saját lejátszójára). A földgömb a legutóbb választott forrással kapcsol be. A beállítás címenként megmarad, a sorozat többi részénél is. A 111movies az IMDb-azonosítóval megy, a többihez a szkript a TMDB-ből (kulcs nélkül a Wikidatából) keresi meg a TMDB-azonosítót.
- **Felirat (SubtitleCat)**: a CC gombbal feliratot kereshetsz cím, évad és rész alapján. Ha van kész magyar felirat, azt tölti le, ha nincs, gépi fordítással magyarra fordítja a forrásfeliratot. Más kész nyelvek is választhatók. A felirat a videó fölött jelenik meg, teljes képernyőn és kép a képben módban is, fél másodperces lépésekben eltolható. Bekapcsolhatod, hogy a sorozat többi részéhez magától keressen.
- **Ugyanez a rész a másik oldalon**: ha a videót törölték a videa.hu-ról („Törölt videó!”), vagy csak a videa.hu-n nézhető, a szkript megkeresi ugyanazt a filmet vagy részt a másik oldalon (filmi.hu ↔ JobbMintATv). Ha ott más feltöltés van (például a Tulsa királya a filmi.hu-n videa-tiltott, a JobbMintATv-n vkvideo-val megy), egy gombbal ott nézheted, beágyazva.
- **„Csak a videa.hu-n nézhető” videók kis ablakban**: ha a feltöltő letiltotta a beágyazást, a lejátszó fölött egy gomb a videót a videa.hu saját oldalán, egy kis ablakban nyitja meg, te pedig az eredeti lapon maradsz. A szkript ott is folytat onnan, ahol abbahagytad, menti az előzményt, és átugorja a bevezetőt. A rész végén az eredeti lap lép a következő részre. Ha az is csak a videa.hu-n megy, a kis ablak magától átvált rá, ha beágyazva is megy, bezárul.
- **Reklámszűrő**: külön rész a Beállításokban, csoportosított kapcsolókkal. A beágyazott lejátszókban (videa, ok.ru, Indavideo, YouTube, VK Videó, online források) nem nyílhat felugró ablak vagy új lap. A videára koppintva nem visz át a videa.hu-ra, és a lejátszó a lapot sem irányíthatja át a saját oldalára. Az online forrásoknál a reklámszkript nem fut le. A filmi.hu lejátszó előtti reklámját átugorja, a bannerek helyét elrejti. A szkript nem használ szűrőlistákat (EasyList és társai), és nem helyettesíti a reklámblokkolót.

Oldalankénti részletek: [filmi.hu](docs/filmi.md) · [JobbMintATv](docs/jobbmintatv.md)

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

Kattints erre a linkre: **[netflix-style.user.js telepítése](https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/netflix-style.user.js)**

A Tampermonkey megnyitja a telepítő oldalt, ahol látod a szkript nevét, verzióját és azt, hogy mely oldalakon fut (filmi.hu, jobbmintatv.pro és a beágyazott lejátszók). Kattints a **Telepítés** gombra. Ez az egy szkript mindkét oldalon működik.

<details>
<summary><b>Kézi telepítés (ha a link nem nyitja meg a Tampermonkeyt)</b></summary>

1. Nyisd meg a szkriptfájlt itt a repóban ([`netflix-style.user.js`](netflix-style.user.js)), és kattints a **Raw** gombra, vagy másold ki a teljes tartalmát.
2. Kattints a böngésző eszköztárán a Tampermonkey ikonra → **Új szkript létrehozása…**
3. Töröld ki az alapértelmezett tartalmat, illeszd be a szkriptet, majd mentsd: **Fájl → Mentés** vagy `Ctrl+S`.

Kézi telepítésnél is működik az automatikus frissítés, mert a szkript fejléce tartalmazza a frissítési címet.
</details>

### 4. Nyisd meg az oldalt

Menj a [filmi.hu](https://filmi.hu) vagy a [jobbmintatv.pro](https://jobbmintatv.pro) oldalra, és frissítsd (`F5`). Ha minden rendben, Netflix-szerű sötét felületet látsz piros logóval és lekerekített menügombokkal.

A fejléc jobb oldalán egy fogaskerék ikont látsz. Ez nyitja a **Beállításokat**, és amíg nincs megadva TMDB-kulcs, egy kis piros pötty jelzi rajta. Felugró kérdés nincs.

---

## Telefonon (mobil változat)

Telefonra külön szkript van: **[netflix-style.mobile.user.js telepítése](https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/netflix-style.mobile.user.js)**. Ugyanazt tudja, mint az asztali, de érintésre igazítva. Telepítsd a Tampermonkey-t a telefon böngészőjébe (iOS-en a Safari Tampermonkey-bővítményét), majd nyisd meg a fenti linket, és telepítsd.

Mi más telefonon:

- **Alsó menüsor:** Kezdőlap, Sorozatok, Filmek, Keresés, Továbbiak. A Továbbiak alatt van a többi menüpont (Rajzfilmek, Véletlen…), a **Beállítások** és a fiók.
- **Kiemelt sáv:** ujjal oldalra húzva lapozható. Az előzetes itt nem indul el magától, a háttérkép marad.
- **Sorok:** ujjal húzhatók. Az adatlap és a Beállítások teljes képernyőn nyílik. Az évad-, forrás- és feliratválasztó alulról csúszik fel; lefelé húzva vagy mellé koppintva bezárul.
- **Lejátszó:** kint az előző és a következő rész, a részek, a felirat és a földgömb a forrásválasztóval. A többi (adatlap, véletlen rész, automatikus lejátszás, alvó mód, kép a képben, feltöltés) a **⋯** gomb alatt van.
- **Kevesebb szöveg:** rövidebb leírások (koppintásra kinyílnak), nézettség és billentyű-tippek nélkül.

Az asztali és a mobil változat ugyanabból a forrásból készül, és ugyanúgy frissül. Egy eszközre elég az egyiket telepíteni; ha mindkettő fent van, csak az elsőként induló fut.

---

## Előzetesek bekapcsolása (TMDB-kulcs)

Az előzeteseket és a széles háttérképeket (mindkét oldalon a mini-kártyán, a filmi.hu-n a kiemelt sávban és az adatlapon is) a [The Movie Database (TMDB)](https://www.themoviedb.org/) ingyenes API-ja adja. Ehhez saját, ingyenes kulcs kell. Kulcs nélkül is működik minden más, csak a képek maradnak állók.

1. Regisztrálj a [themoviedb.org](https://www.themoviedb.org/signup) oldalon, és erősítsd meg az e-mail-címedet.
2. Nyisd meg a **Beállítások → API** oldalt: [themoviedb.org/settings/api](https://www.themoviedb.org/settings/api).
3. Igényelj kulcsot: típusnak válaszd a **Developer**t, a célnál írd, hogy személyes használat (pl. „personal userscript”). Az űrlap után azonnal megkapod.
4. Másold ki **vagy** az **API Read Access Token**t (hosszú szöveg), **vagy** az **API Key**t (32 karakter). Mindkettő működik.
5. A filmi.hu vagy JobbMintATv oldalon kattints a fejlécben a **fogaskerék** ikonra (vagy Tampermonkey ikon → **Beállítások**), illeszd be a kulcsot a **TMDB API-kulcs** mezőbe, és nyomd meg a **Mentés és ellenőrzés** gombot. Azonnal kiírja, hogy működik-e a kulcs.
6. Az első előzetesnél a Tampermonkey megkérdezheti, hogy a szkript elérheti-e az `api.themoviedb.org` címet. Válaszd a **Mindig engedélyez** (Always allow) lehetőséget.
7. Frissítsd az oldalt.

A kulcs csak a te böngésződben, a Tampermonkey tárolójában marad. Elég egyszer megadni, mindkét oldalon működik.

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
| `I` | lejátszó | kép a képben be/ki |
| `F` | lejátszó | tévé mód be/ki (teljes képernyő, részváltás oldalbetöltés nélkül) |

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

Minden beállítás egy panelen van. A fejléc **fogaskerék** ikonja nyitja meg, vagy a Tampermonkey ikon → a szkript neve alatt **Beállítások**. Felugró ablakok és kérdések nincsenek, a változás azonnal mentődik. Ha valamelyikhez frissíteni kell az oldalt, a panel alján szól, és ott egy **Oldal frissítése** gomb is van.

| Beállítás | filmi.hu | JobbMintATv | Megjegyzés |
|---|:---:|:---:|---|
| TMDB API-kulcs | ✓ | ✓ | közös a két oldalon, mentéskor ellenőrzi |
| Előzetesek | ✓ | ✓ | közös |
| Előzetesek hanggal | ✓ | ✓ | közös; alapból némítva indulnak |
| Bevezető átugrása (gomb / automatikus / ki) | ✓ | ✓ | TheIntroDB-időpontok alapján |
| Következő rész automatikusan | ✓ | ✓ | 10 mp visszaszámlálás a stáblistánál; az új rész magától indul (telefonon némítva, ha kell) |
| Reklámszűrő: felugró ablakok, maradj az oldalon, reklámszkriptek | ✓ | ✓ | közös; a beágyazott lejátszókban |
| Reklámszűrő: lejátszó előtti reklám átugrása | ✓ | – | kikapcsolható, ha támogatnád az oldalt |
| Reklámszűrő: reklámhelyek elrejtése | ✓ | ✓ | közös |
| Előzmények törlése | ✓ | ✓ | oldalanként, kétlépéses megerősítéssel |

Haladóknak: a szkriptben oldalanként van egy `CFG` blokk (pl. hány elem forogjon a kiemelt sávban, milyen gyorsan, milyen legyen a kiemelőszín). Ha ezt átírod, egy frissítés felülírhatja, ezért ilyenkor inkább kapcsold ki az automatikus frissítést.

---

## Adatkezelés

- A nézési előzmények, a lejátszási pozíciók, a TMDB-kulcs és a beállítások **csak a te böngésződben**, a Tampermonkey tárolójában vannak. Semmit nem küldünk el sehová. Az előzmények és a beállítások oldalanként külön tárolódnak, csak a TMDB-kulcs, az előzetesek ki/bekapcsolása és a némítás közös.
- A szkript a TMDB API-nak csak egy cím IMDb-azonosítóját küldi el, hogy megtalálja hozzá az előzetest, a háttérképet, a szereplőket és az egyéb adatokat. Az eredményt helyben tárolja, így ugyanazt a címet nem kérdezi le újra.
- Ha van TMDB-kulcs, a keresőbe írt szöveget a szkript elküldi a TMDB személykeresőjének, a talált személy filmográfiáját pedig lekéri. A filmográfia címeit az adott oldal saját keresőjével keresi meg. A filmográfiát és az oldalon talált címeket helyben tárolja.
- Ha egy videó csak a videa.hu-n nézhető, a szkript a másik oldal (filmi.hu, illetve JobbMintATv) saját keresőjében megkeresi a címet, és megnyitja a rész oldalát, hogy lássa, ott milyen lejátszó van. Ehhez csak a címet és az évad/rész számát használja.
- Felirat keresésekor a szkript a SubtitleCatnek a címet (és az évad/rész számát) küldi el. Gépi fordításkor a felirat szövegét a Google Fordítónak küldi, ahogy a SubtitleCat saját fordítója is. A feliratot és a választást helyben tárolja.
- A részek tartalmához (TMDB-kulccsal) a sorozat TMDB-azonosítóját a TMDB-nek küldi el; ahol nincs magyar tartalom, az angol szöveget a Google Fordítónak.
- A hiányzó részekhez a sorozat IMDb-azonosítóját a TMDB-nek (kulcs nélkül a címét a magyar Wikipédiának) küldi el, és a címét a másik oldal keresőjében is megkeresi.
- A „Máshol” részhez a keresett szöveget a magyar Wikipédiának és a Wikidatának küldi el (TMDB-kulccsal a TMDB-nek is), és a másik oldal keresőjében is megkeresi.
- Eredeti nyelvű lejátszásnál a 111movies lejátszója az IMDb-azonosítót és az évad/rész számát kapja meg, a többi online forrás a TMDB-azonosítót. Ehhez a szkript az IMDb-azonosítót a TMDB-nek (kulcs nélkül a Wikidatának) küldi el.
- A szereplőfotókhoz a Wikipédiának a szereplő nevét küldi el (csak akkor, ha a TMDB-ből nincs kép). A választ helyben tárolja.
- A szkript a TheIntroDB-nek az IMDb-azonosítót, valamint az évad és a rész számát küldi el, hogy megkapja a bevezető és a stáblista időpontját. Ehhez nem kell kulcs, és ezt is helyben tárolja.
- Az ajánló teljesen helyben, a böngésződben dolgozik: a megnézett címek műfajait és főszereplőit jegyzi meg, és ezek alapján az oldal saját listáiból válogat.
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

- A pozíciót a beágyazott lejátszóból olvassa ki (ok.ru, Videa, Indavideo, VK Videó, és a JobbMintATv-n videopark és YouTube is). Ehhez a Tampermonkeynak a lejátszó oldalán is futnia kell. Ha korábban letiltottad a szkriptet ezeken a címeken, engedélyezd újra.
- A pozíciót néhány másodpercenként menti, és amikor bezárod a lapot. Ha csak pár másodpercig néztél bele, még nincs mit folytatni.
</details>

<details>
<summary><b>Nem jelenik meg a „Bevezető átugrása” gomb, vagy rossz helyre ugrik</b></summary>

- Az időpontokat a [TheIntroDB](https://theintrodb.org) közösségi adatbázisa adja. Nem minden sorozathoz és részhez van benne adat, ilyenkor nincs gomb.
- Az időpontok az eredeti kiadáshoz tartoznak. A filmi.hu-n lévő magyar változat néha rövidebb vagy hosszabb, ezért alapból gomb van, nem automatikus ugrás. Ha egy sorozatnál rendszeresen rossz helyre ugrik, az adatbázisban magad is javíthatod.
- A „Következő rész” doboz akkor is megjelenik a rész utolsó 20 másodpercében, ha az adatbázisban nincs stáblista-időpont.
</details>

<details>
<summary><b>„Ezt a videót csak a videa.hu-n lehet lejátszani”</b></summary>

- A feltöltő a videa.hu-n letiltotta, hogy a videója más oldalba ágyazva fusson, ezért a videó csak a videa.hu saját oldalán indul. A szkript ezt nem kerüli meg: a „Lejátszás kis ablakban” gombbal a videa.hu oldalát nyitja meg egy külön ablakban.
- Ha ugyanez a rész a másik oldalon (filmi.hu ↔ JobbMintATv) más feltöltésben fent van, a panel azt ajánlja először: „Lejátszás a JobbMintATv-n” / „Lejátszás a filmi.hu-n”.
- Ha a böngésző letiltja a felugró ablakot, engedélyezd a filmi.hu-nál, illetve a JobbMintATv-nél (a címsor jobb szélén megjelenő ikonnal), vagy válaszd az „Új lapon” gombot.
- A kis ablak és az eredeti lap a szkript közös tárolóján keresztül jelez egymásnak. Ehhez a Tampermonkeynak a videa.hu-n is futnia kell, a szkript ott csak akkor csinál bármit, ha a filmi.hu vagy a JobbMintATv felől érkeztél.
</details>

<details>
<summary><b>Szétesett a kinézet / valami nem működik</b></summary>

Az oldalak időnként átalakítják a saját kódjukat, ilyenkor a szkriptet is igazítani kell. Nyiss egy [hibajegyet](https://github.com/arlinamid/netflix-style-userscripts/issues): írd le, melyik oldalon és melyik aloldalon (URL), mit csináltál, és ha lehet, csatolj képernyőképet. Ideiglenesen a Tampermonkey ikonjában kikapcsolhatod a szkriptet, ekkor az eredeti oldal jelenik meg.
</details>

---

## Átállás a külön szkriptekről

A 3.0-s verzióig két külön szkript volt (*Filmi.hu – Netflix-stílus* és *JobbMintATv – Netflix-stílus*). Ezek most egyetlen szkriptbe olvadtak.

1. Telepítsd az egyesített szkriptet: **[netflix-style.user.js](https://raw.githubusercontent.com/arlinamid/netflix-style-userscripts/main/netflix-style.user.js)**
2. Töröld a két régit a Tampermonkey Vezérlőpulton (kuka ikon).
3. A TMDB-kulcsot add meg újra (fogaskerék ikon → **Beállítások** → TMDB API-kulcs).

A régi szkriptek már nincsenek a repóban, és nem is frissülnek. Ha a régi szkripted korábban megkapta az utolsó, átköltöztető verziót, az előzményeidet az egyesített szkript az első indításkor magától átveszi. Ha nem, az előzmények a régi szkripttel együtt elvesznek.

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

## Fejlesztés

A két telepíthető fájlt (`netflix-style.user.js` és `netflix-style.mobile.user.js`) nem kézzel szerkesztjük: az `src/` mappából állnak össze. A forrás felépítése:

| Hely | Tartalom |
|------|----------|
| `src/meta.js` | a Tampermonkey-fejléc: név, verzió, `@match`, `@grant`, `@connect` |
| `src/core/` | a közös rész: lejátszó-ügynök a beágyazott lejátszókban, tárolás, beállítások, TMDB (`extras.js`), lejátszás, online források (`providers.js`), Netflix-stílusú vezérlők (`nfui.js`), a ráhúzásra nyíló mini-kártya (`mini.js`), előzetesek, háttérképek és a YouTube-lejátszó (`trailers.js`), kép a képben és felirat (`media.js`), ok.ru, Médiaklikk, lejátszónézet (`ext.js`), Netflix- és Disney+-találatok (`streaming.js`) és a híd a két oldalon (`stream-bridge.js`), indítás (`start.js`) |
| `src/filmi/` | a filmi.hu felülete: stílus, fejléc és kereső, főoldal, adatlap, folytatás, böngésző, videóoldal. A `mini.js` és a `trailers.js` itt már csak az oldal saját részeit adja át a közös résznek |
| `src/jmtv/` | a JobbMintATv felülete, ugyanígy felosztva |
| `src/mobile.js` | a mobil réteg (csak a mobil változatba kerül) |

A darabok nem önálló modulok: a `tools/build.js` a benne felsorolt sorrendben egymás után fűzi őket, és ugyanabban a hatókörben futnak. Egy darab ezért látja a korábbiak változóit, és a sorrend számít. Új fájlnál a listába is fel kell venni (ha kimarad, a teszt jelzi).

```
npm install          # egyszer: a teszteszközök (jsdom) és a commit előtti hook bekapcsolása
npm run build        # a két szkript összeállítása az src/-ből
npm test             # tesztek
```

- **Commit előtt** a `.githooks/pre-commit` (`tools/precommit.js`) magától újraépíti a két szkriptet, ha a commitban `src/`-fájl változott, és hozzáadja őket a commithoz. A git indexéből épít, vagyis pontosan abból, ami a commitba kerül. Ha valaki a generált fájlt szerkesztette kézzel, megállítja a commitot, mert a következő összeállítás felülírná. A hookot az `npm install` kapcsolja be (`git config core.hooksPath .githooks`).
- **Tesztek** (`test/`, Node beépített tesztfuttatójával):
  - az összeállítás: a gitben lévő szkriptek naprakészek, érvényes JavaScriptek, a mobil változat csak a várt pontokon tér el, és a verzió egyezik a CHANGELOG-gal és a README-vel;
  - a szereplőkeresés: elgépelés, fordított névsorrend, régi magyar színészek (kitalált TMDB-válaszokkal, a valódi kóddal);
  - az online források: a címek formája, és hogy minden forrás szerepel a `@match` sorok között;
  - a mini-kártya és az előzetesek: a közös rész a két oldal valódi beállításaival (szimulált böngészőben, kitalált TMDB-válaszokkal);
  - a lejátszó-ügynök: a pozíciót csak a két oldal pontos originjére küldi (soha nem `'*'` címzéssel), és ritkán járja be a DOM-ot;
  - füstteszt: a teljes szkript (asztali és mobil) lefut egy szimulált böngészőben (jsdom) a két oldal címén, hiba nélkül; a JobbMintATv egy filmoldalán a lejátszó gombsora a címsorba kerül.
- **CI:** a GitHub Actions minden pushnál és pull requestnél lefuttatja az ellenőrzést (`npm run check`) és a teszteket, Node 22-vel és 24-gyel.

A `dev/` mappában egy helyi tesztoldal van, ami a szkript valódi moduljait (TMDB, Wikipédia, másik oldal, ok.ru, lejátszónézet) egy sima weboldalon futtatja, Tampermonkey nélkül:

```
python dev/serve.py
```

Ezután: http://127.0.0.1:8766/ (hiányzó részek, lejátszónézet), http://127.0.0.1:8766/orig.html (földgömb és forrásválasztó), http://127.0.0.1:8766/ui.html (legördülők, gombok, csúszkák), illetve http://127.0.0.1:8766/mobile.html (a mobil réteg, telefonméretben nézd; `?site=jmtv` a JobbMintATv-s változat). A TMDB-kulcsot a `TMDB_API_KEY` környezeti változóból vagy a repó gyökerében lévő `.env` fájlból olvassa (minta: `.env.example`). A kulcsot a szerver teszi a kérésekhez, a böngészőbe nem kerül ki, a `.env` pedig nincs a gitben.

## Felelősségkizárás és licenc

- Ezek a szkriptek független, nem hivatalos kiegészítők. Semmilyen kapcsolatban nem állnak a filmi.hu, a JobbMintATv vagy a Netflix üzemeltetőivel. A „Netflix” név csak a megjelenés stílusát jelöli.
- A szkriptek csak a te böngésződben változtatják meg az oldalak megjelenését. Tartalmat nem tárolnak és nem terjesztenek, a lejátszott tartalmakért az adott oldal felel.
- A filmi.hu-szkript a lejátszó előtti reklámot alapból átugorja. Ha támogatni szeretnéd az oldalt, ezt a Beállítások Reklámszűrő részében kikapcsolhatod.
- Az átugrási időpontokat a [TheIntroDB](https://theintrodb.org) közösségi adatbázisa szolgáltatja.
- This product uses the TMDB API but is not endorsed or certified by TMDB. ![TMDB](https://www.themoviedb.org/assets/v4/logos/v2/blue_short-8e7b30f73a4020692ccca9c88bafe5dcb6f8a62a4c6bc55cd9ba82bb2cd95f6c.svg)

Repó felépítése: [`netflix-style.user.js`](netflix-style.user.js) és [`netflix-style.mobile.user.js`](netflix-style.mobile.user.js) (a telepíthető szkriptek, az [`src/`](src) mappából összeállítva) · [`test/`](test) (tesztek) · [`docs/`](docs) (oldalankénti leírás: [filmi.hu](docs/filmi.md), [JobbMintATv](docs/jobbmintatv.md); képek: [`docs/img/`](docs/img))

Licenc: [PolyForm Noncommercial 1.0.0](LICENSE) (nem kereskedelmi célra szabadon használható) · Készítette: Rózsavölgyi János ([@arlinamid](https://github.com/arlinamid)) · Változások: [CHANGELOG.md](CHANGELOG.md)

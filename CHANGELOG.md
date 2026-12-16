# Változások

## Egyesített szkript (`netflix-style.user.js`)

### 4.14.0 – 2026-12-16

- **Tévé mód (tévére küldéshez):** új gomb a lejátszó mellett (vagy az `F` billentyű). A videó teljes képernyőn, a lapon belül megy, és a következő rész oldalbetöltés nélkül indul ugyanott. Eddig a részváltás új oldalt töltött be: a böngésző kilépett a teljes képernyőből, és a Chrome „Küldés” (Cast) funkciójával tévére vagy Android TV boxra küldött kép a részváltásnál elfeketedett vagy megakadt. A bevezető átugrása, a visszaszámlálás, a felirat és a pozíciómentés tévé módban is működik. Kilépés: `Esc` vagy a felső sáv „Kilépés” gombja (a sáv akkor jelenik meg, ha az egeret a kép tetejére viszed). Kilépéskor a lap arra a részre ugrik, amelyiknél abbahagytad. Mindkét oldalon, a „Máshol” és a Médiaklikk lejátszóban is.

### 4.13.1 – 2026-12-13

- **Netflix és Disney+ a keresőben:** az itteni találatok alatt megjelenik, mi van meg a Netflixen és a Disney+-on, a saját előfizetéseddel. A kártya a Netflix vagy a Disney+ saját oldalán nyílik meg, ezen a lapon (Ctrl+kattintás: új lap). A Netflix-keresés a böngésző Netflix-belépésével megy. A Disney+-hoz egyszer meg kell nyitni a disneyplus.com-ot bejelentkezve: a szkript onnan veszi át a belépést, és ha lejár, a disneyplus.com megnyitásakor frissíti. Mindkettő kikapcsolható a Beállításokban (Netflix és Disney+), ahol a kapcsolat ellenőrizhető is.
- A netflix.com és a disneyplus.com lejátszóján egy kis gombsor jelenik meg: vissza a filmi.hu-ra vagy a JobbMintATv-re, ahonnan jöttél, és kép a képben (Alt+P).

### 4.12.0 – 2026-12-11

- A „Máshol” lejátszóból a korábbi és új megtekintések is megjelennek a kezdőlapon. A megnézett filmeket és részeket kézzel is megjelölheted.
- A saját listádra az adatlapról és a „Máshol” lejátszóból menthetsz (könyvjelző ikon). A „Saját listám” sor csak akkor látszik a kezdőlapon, ha van benne cím. A „Neked ajánljuk” sor a „Máshol” (eredeti nyelven) nézett címeid alapján is ajánl, külön sor helyett ugyanabban a sorban, ugyanolyan kártyákkal. Ezeknél a címeknél is van mini-kártya TMDB-adatokkal és előzetessel, akkor is, ha a másik oldalra vagy a „Máshol” lejátszóba visznek.
- A TMDB-adatok közvetlenül a film vagy sorozat TMDB-azonosítójával is betöltődnek. Az elérhető előzetest a lejátszóból nyithatod meg, a magyar változat elsőbbséget kap.
- **Máshol-adatlap:** a „Máshol” (eredeti nyelven, a másik oldalon vagy ok.ru-n elérhető) címeknek is van adatlapja, ugyanabban az ablakban, mint az oldal címeinek: előzetes, leírás, Saját lista, folytatás az utolsó Máshol nézett résztől, évadok és részek (TMDB), szereplők és hasonló címek. A kártyára, a mini-kártya Részletek gombjára vagy képére kattintva nyílik; a „Folytasd” kártyája továbbra is azonnal indul.
- **Felirat előtöltése:** ha feliratot használsz egy sorozatnál, 90 mp nézés után a háttérben megkeresi és letölti a következő rész magyar (ha kell, gépi fordítással) és angol feliratát. A következő rész automatikus felirata azonnal indul, a Felirat panelben pedig „Előtöltve: Magyar / Angol” gombokkal egy kattintás. Kép a képben módban is működik.
- **Dupla felirat:** a saját felirat mellett nem jelenik meg a lejátszó saját felirata akkor sem, ha a lejátszó (pl. a 111movies mögötti vidmario) a mentett felirat-beállítását újra és újra bekapcsolja.
- A „Főcím beállítása” gombbal filmenként vagy epizódonként saját időhatárokat adhatsz meg az átugráshoz.

### 4.11.2 – 2026-12-09
- **Törölt videó:** ha a videa lejátszója azt jelzi, hogy a videót törölték vagy nem érhető el (pl. „Törölt videó! (999)”), a lejátszó fölött egy panel jelenik meg a lejátszó üzenetével. A szkript megkeresi ugyanezt a filmet vagy részt a másik oldalon (filmi.hu ↔ JobbMintATv). Ha ott más feltöltés van, egy gombbal ott nézheted. Ha nincs, az eredeti nyelvű lejátszást ajánlja. Mindkét oldalon és a kép a képben ablakban is működik.
- A videa.hu-ra átvezető és a törölt videós panel telefonon tömörebb, és görgethető, ha nem fér ki a lejátszó dobozában.

### 4.11.1 – 2026-12-09
- **Telefonon beakadó pörgő ikon a videa lejátszóban (részváltás után):** a videa a saját reklámját egy külön videóban játssza, közben a film szünetel. Az automatikus indítás ezt nem vette észre, és a reklám alatt elindította a filmet: a film némán, a reklám alatt kezdett futni, iPhone-on pedig a lejátszó beakadt. Most nem nyúl a lejátszóhoz, amíg az maga indul (fut egy videó, reklám töltődik, vagy a lejátszás már elkezdődött). Ha a lejátszó nem indul el magától, a saját Play gombját nyomja meg, így a megszokott sorrend marad: előbb a reklám, utána a film. A videót csak végső esetben indítja közvetlenül. Ha a film végül némítva megy, megjelenik a „Koppints a hangért” gomb.

### 4.11.0 – 2026-12-09
- **Reklámszűrő a Beállításokban:** külön rész, csoportonként lenyitható listával, a csoport címében a bekapcsolt szűrők számával (pl. 3/3). Mindkét oldalon és a beágyazott lejátszókban is érvényes, minden szűrő alapból be van kapcsolva.
  - **Felugró ablakok és új lapok tiltása:** eddig csak az online forrásoknál működött, most minden beágyazott lejátszóban (videa, ok.ru, Indavideo, YouTube, VK Videó). A tiltott ablak helyett a lejátszó egy üres ablakot kap, így nem akad meg.
  - **Maradj az oldalon:** a videa lejátszója egyes videóknál a videóra koppintva megállt, és új lapon megnyitotta a videó videa.hu-s oldalát. Most a koppintás elindítja vagy megállítja a videót. A videa logója sem visz át, és a videó végén a lejátszó nem ugrik egy ajánlott videára. A filmi.hu és a JobbMintATv lapját egy beágyazott lejátszó nem irányíthatja át a saját oldalára (ahol a böngésző ismeri a Navigation API-t).
  - **Reklámszkriptek tiltása** az online forrásoknál (eddig is így volt, most kikapcsolható).
  - **Lejátszó előtti reklám átugrása (filmi.hu)** és **reklámhelyek elrejtése** (most a JobbMintATv-n is kikapcsolható). A korábbi kapcsoló beállítása megmarad.
- **filmi.hu, telefonon:** a lejátszó előtti reklám kezelése már az oldal betöltése közben lefut. Eddig lassú betöltésnél az oldal saját „A videó betöltése…” rétege rákerülhetett a lejátszóra, és 10 másodperc után „nem sikerült” hibára váltva eltakarta a már működő videót. A rejtett reklámvideó később sem indulhat el, és nem tölt adatot.
- **Részváltás után a lejátszó magától indul:** automatikus következő résznél, a „Következő rész” gombbal, az előző / következő gombbal, a részlistából, a véletlen résszel és az N / P billentyűvel is. Telefonon a böngésző kattintás nélkül csak hang nélkül enged lejátszani: ilyenkor némítva indul, és a lejátszó bal felső sarkában a „Koppints a hangért” gombbal kapcsolható be a hang. Mindkét oldalon, minden beágyazott lejátszóval.

### 4.10.2 – 2026-12-07
- **Biztonság:** a beágyazott lejátszókban (Videa, ok.ru, online források) futó rész a pozíciót csak a filmi.hu-nak vagy a JobbMintATv-nek küldi el, pontosan az ő címükre. Eddig egy ritka beágyazásnál bármelyik oldal megkaphatta, mit és hol nézel. A hasonló nevű idegen oldalakat (pl. filmi.hu.valami.com) sem fogadja el a két oldal egyikeként.
- **Gyorsabb lejátszás közben:** a lejátszóban a szkript sokkal ritkábban járja be az oldalt a videó után kutatva, saját felirat mellett pedig nem olvassa végig minden másodpercben az oldal szövegét. Gyengébb gépen ez kevesebb processzort és akkumulátort fogyaszt.

### 4.10.1 – 2026-12-07
- **JobbMintATv, mini-kártya:** ugyanúgy működik, mint a filmi.hu-n. A kártyakép helyén a TMDB széles háttérképe jelenik meg (TMDB-kulccsal). Sorozatnál a teljes cím látszik, a műfajok nagybetűvel kezdődnek. Keresés közben csak a találatok fölött nyílik meg. A rész jelölése (pl. É7:R2) már a betöltés előtt látszik. A lejátszóoldal adatblokkjának kártyáin is megnyílik.
- **JobbMintATv, filmoldal:** a lejátszó gombjai (felirat, forrás, kép a képben, adatlap, mozi mód) újra a cím mellett vannak a lejátszó alatt. Eddig az egész adatblokk alá csúsztak.
- **JobbMintATv, előzetesek:** ha egy cím IMDb-azonosítója egy sorozat részéhez tartozik, a sorozat előzetesét és háttérképét keresi meg, mint a filmi.hu-n. A korábban tárolt, háttérkép nélküli előzetes-adatokat egyszer újra lekéri.
- A régi, külön filmi.hu- és JobbMintATv-szkriptek kikerültek a repóból. Az oldalankénti leírás most a [`docs/filmi.md`](docs/filmi.md) és a [`docs/jobbmintatv.md`](docs/jobbmintatv.md) fájlban van.
- Belül: a mini-kártya, az előzetesek és a YouTube-lejátszó kódja a két oldalon közös lett (`src/core/mini.js`, `src/core/trailers.js`), és teszteket kapott.

### 4.10.0 – 2026-12-07
- **Mobil változat telefonra:** [`netflix-style.mobile.user.js`](netflix-style.mobile.user.js). Ugyanazok a funkciók, érintéses kezelésre igazítva:
  - **Alsó menüsor:** Kezdőlap, Sorozatok, Filmek, Keresés és Továbbiak. A Továbbiak alatt van a többi menüpont, a Beállítások és a fiók. Gépelés közben és a lejátszónézetben a menüsor eltűnik.
  - **Fejléc:** kisebb, csak a logó és a kereső marad benne. A keresőmező 16 pontos betűvel jelenik meg, így az iOS nem nagyít rá.
  - **Kiemelt sáv:** alacsonyabb, a leírás és a pöttyök nélkül. Ujjal oldalra húzva lapozható. Az előzetes nem indul el magától, ami adatforgalmat és akkumulátort takarít meg.
  - **Sorok:** ujjal húzhatók, a következő kártya kilóg a szélen. Nincsenek lapozó nyilak és ráhúzásos nagyítás.
  - **Teljes képernyőn nyílik** az adatlap és a Beállítások. Az adatlap leírása négy sor után levágódik, és egy koppintásra kinyílik.
  - **Menük:** az évadválasztó, a forrásválasztó és a feliratpanel alulról nyíló lapként jelenik meg.
  - **Lejátszó eszköztára:** egy sorban az előző és a következő rész, a részek, a felirat, a földgömb és a forrásválasztó. A ritkábban kellő gombok a „⋯” lapra kerültek: adatlap, véletlen rész, automatikus lejátszás, alvó mód, kép a képben, feltöltés. A mozi mód és a billentyű-tippek telefonon nem jelennek meg.
  - **Kevesebb szöveg:** a nézettség és a feltöltő neve rejtve van, és a hosszú leírások rövidebbek.
  - **Keresés:** keresés közben az alsó menüsorban a Keresés fül világít, a keresőmező felirata rövidebb („Cím vagy szereplő”), így nem vágódik le.
- JobbMintATv: keskeny ablakban (640 px alatt) a keresési találatok két oszlopban jelennek meg. Eddig egy oszlopban, képernyőszélességű kártyákon jöttek, az asztali változatban is.
- A mobil változat a fő szkriptből készül (`node tools/build-mobile.js`), a mobil réteg a `mobile/mobile.js`-ben van. Így minden új funkció mindkét változatba bekerül. Ha mindkettő telepítve van, csak az egyik fut.
- Fejlesztői tesztoldal: `dev/mobile.html` a mobil réteghez (telefonméretben nézd).

### 4.9.1 – 2026-12-07
- A keresőben a szereplők és rendezők elgépelve és fordított névsorrendben is megtalálhatók: „katalin karádi” → Karády Katalin, „steven spilberg” → Steven Spielberg. Egy névrésznél egy betű eltérés is elég.
- A régi magyar színészek is előjönnek (Karády Katalin, Jávor Pál, Kabos Gyula, Latabár Kálmán). A TMDB-ben kicsi a népszerűségük, ezért eddig kimaradtak. Teljes névnél most elég, ha van néhány ismert munkájuk, csak vezetéknévnél („latabár”, „kabos”) pedig akkor jönnek, ha ismertebb névrokon nincs.

### 4.9.0 – 2026-12-07
- A lejátszónézetben (`#nfx=…`, az egyik oldalon sem elérhető címek) TMDB-kulccsal ugyanazok az adatok, mint az oldalak adatlapján. A cím alatt a hossz, a műfajok és a TMDB-pontszám, alatta a szereplősáv fotókkal és szerepekkel, végül az egyéb adatok: rendező, forgatókönyv, zene, bemutató, ország, nyelv.
- Ajánlók a lejátszónézetben: „Hasonló filmek” (sorozatnál „Hasonló sorozatok és filmek”), és „További címek X szereplésével” a két főszereplőre. Egy szereplőre kattintva az ő címei kerülnek az ajánlók élére. Magyar filmnél a hasonló korú, azonos műfajú magyar filmek jönnek előre. Minden címnél a szkript megnézi, hol érhető el: ezen az oldalon, a másikon, magyar és régi filmnél az ok.ru-n, különben eredeti nyelven, online forrásból. A kártya jelvénye ezt mutatja. A helyeket 7 napig megjegyzi.
- A TMDB-adatokba bekerült a műfaj és a szereplők azonosítója; a régebben tárolt adatokat a szkript egyszer újra lekéri. Az adatlapok „Egyéb adatok” részében is megjelenik a műfaj.

### 4.8.1 – 2026-12-07
- Nem jelenik meg kétszer a felirat. Ha a CC gombbal feliratot választasz, és a lejátszónak is van saját felirata (például az online forrásoknál, eredeti nyelven), a lejátszóé elrejtődik, amíg a miénk látszik. A szkript kikapcsolja a videó többi feliratsávját, elrejti az ismert lejátszók feliratrétegét, és ami ezek után is marad, azt a szövege alapján. A CC kikapcsolásakor a lejátszó felirata visszajön.

### 4.8.0 – 2026-12-07
- Netflix-stílusú legördülő menük mindenhol, ahol a szkriptnek választólistája van: az adatlap évadválasztója, a lejátszónézet évad-, rész- és forrásválasztója, a Médiaklikk évadválasztója és a Beállítások listái. A böngésző saját listája helyett a Netflix évadválasztójának mintájára sötét doboz nyílik háromszöggel, kiemeléssel és pipával a kiválasztott elemnél; a „· máshol”, „· eredeti nyelven” és hasonló kiegészítések halványabban látszanak. Billentyűzettel is kezelhető (nyilak, Home/End, Enter, Esc, gépelés), és felfelé nyílik, ha lent nincs hely.
- Egységes, Netflix-szerű gombok: fehér elsődleges és áttetsző szürke másodlagos gombok, a kiemelt sávban lekerekítve, kerek ikongombok, a Netflix áttűnéseivel. Ugyanígy a lejátszó eszköztára, a Beállítások, az értesítések gombjai, a böngésző műfajszűrője (fekete doboz, fehér keret) és a földgömb melletti forrásválasztó menü.
- A böngésző csúszkái pirosak, a gombjuk fölé víve megnő.
- Fejlesztői tesztoldal: `dev/ui.html` a legördülőkhöz, gombokhoz és csúszkákhoz, a filmi.hu valódi stíluslapjával.

### 4.7.0 – 2026-12-07
- A lejátszó földgömb gombja („Eredeti nyelv”) mellett egy nyíl nyitja a forrásválasztót mindkét oldalon: az oldal saját lejátszója (magyar), vagy a 12 online forrás valamelyike eredeti nyelven (111movies, VidLink, Vidsrc, Vidfast, Videasy, Vidrock, Vidzee, Vidnest, Vidfyi, Vidwtf, MultiEmbed, MegaPlay). A földgömb továbbra is ki-be kapcsol, a legutóbb választott forrással. A választás címenként megmarad, a sorozat többi részénél is.
- A TMDB-azonosítós forrásokhoz a szkript az IMDb-azonosítóból keresi meg a TMDB-azonosítót: kulccsal a TMDB-ben, kulcs nélkül a Wikidatában, és megjegyzi. Ha nincs meg, a 111movies indul.
- Fejlesztői tesztoldal: `dev/orig.html` a földgömbhöz és a forrásválasztóhoz; a tesztoldal már a valódi Média-modult tölti be.

### 4.6.0 – 2026-12-07
- Több online forrás a lejátszónézetben (`#nfx=…`), mert a 111movies-on sok külföldi cím nincs meg. A „Forrás” listában a 111movies mellett VidLink, Vidsrc, Vidfast, Videasy, Vidrock, Vidzee, Vidnest, Vidfyi, Vidwtf, MultiEmbed és MegaPlay választható (ugyanazok, mint a Cinewhale-en). A TMDB-azonosítóval mennek, a 111movies az IMDb-azonosítóval is. A választást címenként megjegyzi, és a legutóbb választott forrás lesz az alapértelmezett az új címeknél. Filmnél a lista az ok.ru-feltöltésekkel együtt jelenik meg, sorozatnál az évad- és részválasztó mellett.
- Az új forrásoknál is működik a felugró reklámablakok tiltása, és ahol a lejátszó a saját lapjában van, a mentett pozíció és a folytatás.
- A hiányzó részek és a „Máshol” rész jelölése „eredeti nyelven” lett a „111movies” helyett.

### 4.5.1 – 2026-12-07
- Az oldal azon „évadai”, amik a sorozatban nincsenek (pl. a JobbMintATv X-akták 19. évada a két mozifilmmel, a 20. a 8. évad néhány részével), az évadválasztóban „egyéb feltöltés” jelölést kapnak, a részlistájuk fölött pedig rövid magyarázat áll. A hiányzó évadok keresését ezek nem zavarják.

### 4.5.0 – 2026-12-07
- A részek címe, tartalma és képe magyarul, a TMDB-ből (TMDB-kulccsal), az adatlap részlistájában és a lejátszó alatti részlistában, a máshonnan elérhető részeknél is. Ahol a TMDB-ben nincs magyar tartalom, az angolt a Google Fordító fordítja le, ezt a sor végén a „gépi fordítás” jelzi. Ahol a magyar cím csak „1. epizód”, az eredeti cím látszik. Kulcs nélkül a részek magyar címe a Wikipédia epizódlistájából jön, tartalom nélkül.
- A 111movies-lejátszónézetben (`#nfx=tv:…`) a lejátszó alatt az aktuális rész címe és tartalma látszik, nem csak a sorozat leírása.
- A lejátszónézet közvetlen hivatkozásból megnyitva is a sorozat címét mutatja, nem az IMDb-azonosítót.
- Fejlesztői tesztoldal (`python dev/serve.py`): a szkript valódi moduljai egy helyi oldalon. A TMDB-kulcsot a `TMDB_API_KEY` környezeti változóból vagy a `.env` fájlból a szerver teszi a kérésekhez.

### 4.4.0 – 2026-12-07
- Hiányzó évadok és részek az adatlapon. A sorozat teljes évad- és részlistáját a TMDB-ből veszi (kulcs nélkül a magyar Wikipédia „… epizódjainak listája” szócikkéből). Ami ezen az oldalon nincs fent, az halványan bekerül a részek közé, az itt nem szereplő évadok „máshol” jelöléssel az évadválasztóba. A szkript a háttérben megnézi, fent van-e a rész a másik oldalon (filmi.hu ↔ JobbMintATv). Ha igen, oda visz, ha nem, a 111movies lejátszójával játssza le itt, eredeti nyelven. A még le nem adott részek nem jelennek meg.

### 4.3.1 – 2026-12-06
- A sorok „Összes ›” linkje újra kattintható mindkét oldalon. A kártyasáv a nagyításhoz hagyott felső helyével eddig rálógott a sor címére, így a kattintás a sávra esett, nem a linkre.

### 4.3.0 – 2026-12-06
- Régi magyar filmek az ok.ru-ról. Az ok.ru nyilvános videókeresőjét használja, süti nélkül, és csak a filmhosszú, beágyazható feltöltéseket nézi. A „Máshol” részben a magyar filmek (a TMDB vagy a Wikidata szerint magyar nyelvűek, illetve az 1960 előtti, nyelv nélküli filmek) az ok.ru-ról játszódnak, nem a 111movies-ról. A cím és az évszám alapján a legjobb feltöltést választja, így például a 2000-es Meseautó nem keveredik az 1934-essel.
- Új „Az ok.ru-n” sáv a keresőben: szabad keresés a feltöltések címében. Szereplőre is talál (pl. „jávor pál”, „karády katalin”, „latabár”), mert a feltöltők a címbe gyakran beírják a szereplőket. Egy film több feltöltéséből a legnézettebb jelenik meg, ami a „Máshol” részben már szerepel, az itt nem ismétlődik.
- TMDB-kulccsal a szereplők blokkja az ok.ru-n elérhető magyar filmeket is mutatja azok közül, amelyek az oldalon nincsenek fent.
- A lejátszónézetben (`#nfx=…`) filmnél forrásválasztó van: az ok.ru feltöltései és a 111movies. Magyar filmnél az ok.ru az alapértelmezett, a többinél akkor, ha a feltöltés magyar szinkronos. Azonosító nélküli ok.ru-videó a `#nfx=ok:<id>` címen nyílik, a címéből próbálja megtalálni a filmet a Wikipédián vagy a TMDB-n. Mentett pozíció és folytatás az ok.ru lejátszójában is.

### 4.2.1 – 2026-12-06
- A kereső a teljes Médiaklikket nézi (videók és műsorok), nem csak a magyarfilm-katalógus első oldalait. Egy sorozat részei egy „Sorozat” kártyát adnak, ami a legfrissebb részt nyitja meg a lejátszónézetben.
- Ami a Médiaklikken megvan, azt a „Máshol” rész nem ajánlja a 111movies-on. A Médiaklikk-találatok a „Máshol” fölött jelennek meg.
- Évad és rész a „II/12.” formájú címekből is (pl. Mézga Aladár különös kalandjai); a rész neve a jelölés utáni szöveg.

### 4.2.0 – 2026-12-06
- Médiaklikk-retrósor mindkét főoldalon, magyarfilmes találatok és teljes katalóguskeresés a keresőben. A Médiaklikk-kártyák ezen a lapon, saját lejátszónézetben nyílnak meg (`#nfmk=…`), nem visznek át a mediaklikk.hu-ra. A nézet ugyanúgy működik, mint a többi lejátszó: a Médiaklikk-oldalból csak a lejátszó látszik. Filmnél alatta jelennek meg a film adatai (év, hossz, korhatár, leírás). Sorozatnál az évadválasztó, a Médiaklikken elérhető részek és a „Következő rész” gomb látható. A pontos évadot és részszámot a magyar Wikipédia „… epizódjainak listája” szócikkéből veszi, TMDB-kulccsal ennek hiányában a TMDB-ből. A párosítás cím alapján, közelítően történik. Ha egyik sem található, a cím („I. Sorozat”) dönt. Az IMDb-azonosító a Wikidatából jön, ezzel működik a felirat-keresés és a bevezető átugrása. Közös ikonsor (felirat, kép a képben), mentett pozíció és folytatás, haladáscsík a kártyákon, automatikus következő rész.

### 4.1.3 – 2026-12-06
- A két lejátszó közös ikonsort használ. Az azonos műveletek ikonja és sorrendje megegyezik. A JobbMintATv feltöltési gombja a sor végén található.

### 4.1.2 – 2026-12-06
- A Filmi lejátszójából közvetlenül elérhető az adatlap, sorozatoknál a véletlen rész, az automatikus továbblépés és az 1–3 részes alvó mód. A JobbMintATv epizódoldalán a Részek gomb az évad részlistájához visz.

### 4.1.1 – 2026-12-06
- A másik oldal találatait az adatlap IMDb-azonosítója alapján ellenőrzi a kereső és a lejátszó.
- Eredeti hangra váltáskor eltűnik a Videa beágyazási tiltását jelző panel.

### 4.1.0 – 2026-12-06
- **Máshol a keresőben**: ha egy cím nincs az oldalon, a szkript a TMDB (kulccsal) és a magyar Wikipédia + Wikidata (kulcs nélkül is) alapján kikeresi. Magyar címből eredeti cím, évszám, IMDb- és TMDB-azonosító lesz. Megnézi a másik oldalon is: ha ott fent van, oda visz, ha egyik oldalon sincs, a 111movies-szal, eredeti nyelven játssza le. A saját lejátszó-nézet a `#nfx=…` cím alatt nyílik: évad- és részválasztó (TMDB-évadokkal évadváltás is), következő rész, bevezető átugrása, felirat, kép a képben, folytatás külön előzménytárolóban.

### 4.0.1 – 2026-12-06
- 111movies: a lejátszóba ágyazott felugró reklám (rt.js), ami a Play vagy bármely gomb megnyomására új oldalt nyitott, nem fut le. A lejátszón belül a `window.open` (rejtett ablakon keresztül is) és a más oldalra mutató új lapos linkek le vannak tiltva. Homokozó (sandbox) helyett, mert azt a lejátszó felismeri és leáll. Csak akkor működik, ha a filmi.hu vagy a JobbMintATv lejátszójaként fut.

### 4.0.0 – 2026-12-06
- **Kép a képben, részváltással** (mindkét oldalon): Document Picture-in-Picture ablak a lejátszóval, gombbal vagy az `I` billentyűvel. A következő résznél (gomb vagy automatikus visszaszámlálás) az ablakban cserél, az ablak nyitva marad. Bevezető átugrása, folytatás és előzménymentés az ablakban is. Bezáráskor a lap a nézett részre ugrik. Tiltott videa-résznél jelzi a helyzetet, és felajánlja a következő részt. Ahol nincs Document PiP, külön kis ablak nyílik.
- **Eredeti nyelvű lejátszás (111movies)**: kapcsoló a lejátszó mellett. IMDb-azonosító alapján a 111movies / vidmario lejátszója az eredeti hanggal, címenként megjegyezve, a kép a képben ablakban is. Az ügynök a vidmario lejátszójában is fut (pozíció, átugrás, felirat).
- **Felirat (SubtitleCat)**: keresés, nyelvválasztás, kész magyar felirat vagy gépi fordítás magyarra. Saját felirat-sáv a videó fölött (teljes képernyőn is, natív kép a képben módban szövegsávként), ±0,5 mp eltolás, részenként megjegyezve, sorozatnál automatikus keresés a következő részekhez.
- Új `@match`: `111movies.net/*`, `player.vidmario.net/*`. Új `@connect`: `www.subtitlecat.com`, `subtitlecat.com`, `translate.googleapis.com`.

### 3.9.0 – 2026-12-06
- **JobbMintATv lejátszó oldal = filmi.hu lejátszó oldal**: filmeknél és részeknél a lejátszó alatt „A filmről / A sorozatról” blokk, a részek listája évadválasztóval (a jelenlegi rész kiemelve, előrehaladás-csíkkal), szereplők fotóval, „Hasonló sorozatok / filmek” Netflix-sorként (az oldal saját ajánlójából), „Hasonló kategóriában”, „További címek X szereplésével” és „Egyéb adatok”. Filmeknél címsor is van (cím, évjárat, IMDb). Az oldal saját évad/rész gombjai, film-adatlapja és hasonló-rácsa ilyenkor rejtve van, mert a blokk tartalmazza őket.

### 3.8.0 – 2026-12-06
- **VK Videó (vkvideo.ru, vk.com) támogatása** mindkét oldalon: pozíciómentés, „Folytatás …-tól”, bevezető átugrása és automatikus következő rész a VK-s lejátszóban is. Új `@match`: `vkvideo.ru/video_ext.php*`, `vk.com/video_ext.php*`, `vk.ru/video_ext.php*`.

### 3.7.0 – 2026-12-06
- **Ugyanez a rész a másik oldalon**: ha a videó csak a videa.hu-n nézhető, a szkript a másik oldal (filmi.hu ↔ JobbMintATv) keresőjében megkeresi ugyanazt a filmet vagy részt (cím, eredeti cím, évszám, évad/rész). Ha ott más feltöltés van, a panel első gombja oda visz („Lejátszás a JobbMintATv-n”), és mutatja, milyen lejátszóval megy ott. Ha a kis ablak már nyitva van, de a rész a másik oldalon is megvan, a szkript nem vált át magától, hanem felajánlja. Új `@connect`: `jobbmintatv.pro`, `filmi.hu`.
- A panel háttere teljesen takarja a lejátszó hibaüzenetét.

### 3.6.0 – 2026-12-06
- **Keresés szereplőre és rendezőre** mindkét oldalon (TMDB-kulccsal). A TMDB személykeresője alapján a kereső felső részén megjelennek a személyek, alattuk az adott oldalon ténylegesen elérhető munkáik. A szkript a TMDB-filmográfia címeit (magyar és eredeti cím, évszám) az oldal saját keresőjével keresi meg, a legismertebbel kezdve. Talk show, hírműsor, valóságshow és „önmaga” szerepek nélkül. A filmográfia 14 napig, az oldalon talált címek 7 napig tárolódnak.
- Javítás: a filmi.hu-n a találat nélküli keresés „Hiba történt” üzenettel állt le, „Nincs találat” helyett.

### 3.5.0 – 2026-12-06
- **„Csak a videa.hu-n nézhető” videók**: a lejátszó-ügynök felismeri a Videa beágyazási tiltását, és a lejátszó fölött panel jelenik meg. A „Lejátszás kis ablakban” gomb a videót a videa.hu saját oldalán, egy kis ablakban nyitja meg (vagy új lapon). A szkript ott is folytat onnan, ahol abbahagytad, menti az előzményt a forrásoldal rendes kulcsa alá, átugorja a bevezetőt, és felkínálja a következő részt. A következő részre az eredeti lap lép. Ha az is tiltott, a kis ablak kattintás nélkül átvált rá, ha beágyazva is megy, a kis ablak bezárul. A beágyazási tiltást a szkript nem kerüli meg.
- Új `@match`: `https://videa.hu/videok/*` (csak a filmi.hu / JobbMintATv felől érkezve csinál bármit).

### 3.4.1 – 2026-12-06
- Javítás: a JobbMintATv lejátszó oldalán a „Hasonló sorozatok” kártyái egymás alá kerültek, mert az oldal balra úsztatja a dobozt, és így a rács egy kártya szélességűre zsugorodott. Most a teljes szélességet kitöltő rácsban, egymás mellett vannak.

### 3.4.0 – 2026-12-06
- **A JobbMintATv is megkapta a filmi.hu lejátszófunkcióit**: bevezető, előzmények és előzetes átugrása a TheIntroDB alapján (gomb vagy automatikus), és automatikus következő rész 10 másodperces visszaszámlálással. A Beállítások „Lejátszás” része mindkét oldalon látszik (a reklám-átugrás csak a filmi.hu-n, mert a JobbMintATv-n nincs lejátszó előtti reklám).
- Pontos tekerés átugráskor: a lejátszó-ügynök eddig a 15 másodpercnél kisebb eltérést „már ott van”-nak vette (ez a folytatásnál jó), így a rövid bevezetőknél nem ugrott. Átugráskor most 1,5 másodperces pontossággal teker.

### 3.3.1 – 2026-12-06
- Javítás: a JobbMintATv-n szétesett a Beállítások panel „Előzmények” sora, mert az oldal saját stílusa balra úsztatja a címsorokat. A panelen és a szereplő- és adatblokkokban kikapcsoltam az úsztatást.

### 3.3.0 – 2026-12-06
- **Szereplőfotók TMDB-kulcs nélkül is**: ha nincs kulcs, vagy a TMDB-ben nincs kép, a szkript a Wikipédiából (Wikimedia Commons) keres fotót. Csak színészről vagy alkotóról szóló cikket fogad el, így a névrokonok kimaradnak. A keresés akkor indul, amikor a szereplősáv láthatóvá válik, legfeljebb 4 párhuzamos kéréssel, és az eredményt 60 napig tárolja.

### 3.2.0 – 2026-12-06
- **Szereplők sáv** a részleteknél és az adatlapon: TMDB-kulccsal fotóval, szereppel és (sorozatnál) a részek számával. Egy szereplőre kattintva az oldal saját szereplőoldalára jutsz, a további filmjeihez.
- **Egyéb adatok** doboz (mint a Netflixen): alkotó vagy rendező, forgatókönyv, zene, bemutató, évadok és állapot, hossz, ország, eredeti nyelv, csatorna vagy stúdió, TMDB-pontszám, mellette az oldal saját adatai (műfajok, korhatár, IMDb, nézettség).
- **Ajánló a részleteknél**: „Hasonló kategóriában” (a cím kategóriáinak első oldalai, a több közös kategóriájú címek előrébb) és „További címek X szereplésével” a három főszereplőre. JobbMintATv-n a főszereplőket a TMDB sorrendje alapján választja, mert az oldal listájában rendezők is vannak.
- **Ajánló a főoldalon** az előzmények alapján: „Neked ajánljuk” egyezés-százalékkal (kedvenc műfajok és szereplők, a már megnézett címek nélkül), „Mert megnézted: …” és „Kedvenc szereplőd: …”.
- A lejátszás közben a szkript a cím műfajait és főszereplőit is elmenti az előzményekbe (ebből dolgozik az ajánló).

### 3.1.0 – 2026-12-06
- **Beállítások panel** a felugró kérdések helyett. A fejléc fogaskerék ikonja (vagy a Tampermonkey menü „Beállítások” pontja) nyitja meg: TMDB-kulcs mentéskori ellenőrzéssel, előzetesek, hang, bevezető átugrása, automatikus következő rész, reklám átugrása, előzmények törlése.
- Megszűnt a TMDB-kulcs `prompt` ablaka, az első látogatáskor felugró „Előzetesek bekapcsolása” doboz és a menüs kapcsolók értesítői. Kulcs nélkül csak egy piros pötty jelzi a fogaskeréken, hogy van mit beállítani.

### 3.0.0 – 2026-12-06
- **A két szkript összevonva**: egy telepítés, egy Tampermonkey-bejegyzés a filmi.hu-ra és a JobbMintATv-re. A funkciók oldalanként változatlanok (filmi.hu 1.2.0, JobbMintATv 2.7.3 szerint).
- Közös lejátszó-ügynök minden beágyazott lejátszóhoz (ok.ru, Videa, Indavideo, videopark, YouTube), másodpercenkénti pozíciójelentéssel.
- Közös TMDB-kulcs, előzetes-kapcsoló és némítás. Az előzmények, a pozíciók és a többi beállítás oldalanként külön névtérben marad.
- Átköltözés: a régi szkriptek utolsó verziója (filmi.hu 1.3.0, JobbMintATv 2.8.0) átadja az előzményeket és a beállításokat, az egyesített szkript első indításkor átveszi őket.

## filmi.hu

### 1.2.0 – 2026-12-06
- **Bevezető átugrása** a [TheIntroDB](https://theintrodb.org) közösségi időpontjai alapján: gomb a lejátszón a bevezetőnél, az előzményeknél és az előzetesnél. A Tampermonkey menüben automatikusra állítható vagy kikapcsolható.
- **Automatikus következő rész**: a stáblistánál (adat nélkül az utolsó 20 másodpercben) „Következő rész” doboz 10 másodperces visszaszámlálással, „Stáblista nézése” gombbal. Szünetnél megáll, a menüben kikapcsolható.
- A lejátszó-ügynök másodpercenként jelenti a pozíciót (eddig 2 másodpercenként), így a gombok pontosabban jelennek meg.

### 1.1.1 – 2026-12-05
- Automatikus frissítés a GitHub-repóból (`@updateURL`, `@downloadURL`), licenc és hibajegy-link a fejlécben.

### 1.1.0 – 2026-12-05
- A lejátszó előtti reklám átugrása: a film lejátszója azonnal betölt. Kikapcsolható a Tampermonkey menüben („Lejátszó előtti reklám átugrása be/ki”).

### 1.0.0 – 2026-12-05
- Első kiadás: Netflix-fejléc és élő kereső, kiemelt sáv TMDB-háttérképpel és előzetessel, sorok (Top 10, Folytasd, Saját előzményeim, műfajok), mini-kártya, részletek ablak évadválasztóval, Sorozatok / Filmek oldal sorokkal és szűrőkkel (rendezés, IMDb- és évjárat-csúszka, több kategória „Mindegyik / Bármelyik” módban), lejátszó oldal címsorral, mozi móddal, részlistával és pozíciómentéssel (ok.ru, Videa, Indavideo).

## JobbMintATv

### 2.7.3 – 2026-12-05
- Automatikus frissítés a GitHub-repóból, licenc és hibajegy-link a fejlécben.
- A „Részek” címsor már nem kap piros hátteret az oldal saját stílusától.
- Az előzetes csak akkor jelenik meg, ha a YouTube jelezte, hogy tényleg elindult. Hiba vagy 8 másodperc várakozás után a kép marad.

### 2.7 és korábbiak
- Netflix-fejléc gombokkal, Netflix-kereső (ékezethiba javítva), kiemelt sáv, sorok és Top 10, részletek ablak évadválasztóval, mini-kártya előzetessel (TMDB → YouTube), Sorozatok / Filmek oldal sorokkal és szűrőkkel (minden kategória, IMDb- és évjárat-csúszka, több kategória egyszerre), Folytasd a nézést és Saját előzményeim, pozíciómentés minden lejátszóból, mozi mód.

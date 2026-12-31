// ═══════════════════════════════════════════
// Apps: kaarten opzij schuiven en de subpagina
// ═══════════════════════════════════════════
(() => {
    const spoor = document.getElementById('apps-spoor');
    const vorigeKnop = document.getElementById('apps-vorige');
    const volgendeKnop = document.getElementById('apps-volgende');
    const stippenVak = document.getElementById('apps-stippen');
    const pagina = document.getElementById('app-pagina');
    const inhoud = document.getElementById('app-pagina-inhoud');
    const sluitKnop = document.getElementById('app-pagina-sluit');
    if (!spoor || !pagina || !inhoud) return;

    const kaarten = [...spoor.querySelectorAll('.app-kaart')];
    if (!kaarten.length) return;

    // Voor de ronde lus staan er aan beide kanten kopieën in de rij: de laatste
    // kaarten vóór de eerste, en de eerste achter de laatste. Schuif je voorbij
    // een uiteinde, dan kom je op een kopie uit en springt de rij stilletjes naar
    // de echte kaart. Er staan er meerdere, zodat ook de buren links en rechts
    // kloppen: met maar één kopie bleef er naast de laatste een leeg gat, en
    // sprong de volgende kaart daar ineens in beeld.
    const KOPIEEN = Math.min(3, kaarten.length);
    const maakKloon = (kaart) => {
        const kloon = kaart.cloneNode(true);
        kloon.classList.add('is-kloon');
        kloon.classList.remove('is-actief', 'is-wissel');
        kloon.setAttribute('aria-hidden', 'true');
        kloon.setAttribute('tabindex', '-1');
        kloon.removeAttribute('style');
        return kloon;
    };
    spoor.prepend(...kaarten.slice(-KOPIEEN).map(maakKloon));
    spoor.append(...kaarten.slice(0, KOPIEEN).map(maakKloon));
    // Alle kaarten in de rij, inclusief de kopieën.
    const alle = [...spoor.children];

    // Alle teksten per app staan hier bij elkaar. De kaart in de pagina is
    // alleen de voorkant; dit is wat je ziet als je erop klikt.
    // Mensen installeren mijn apps het liefst via Nuviko: één download, en daarna
    // alles met één klik en zonder melding van macOS.
    const NUVIKO = 'https://github.com/Catelixs/Nuviko/releases/latest/download/Nuviko.dmg';

    const APPS = {
        curviko: {
            naam: 'Curviko',
            icoon: 'assets/apps/curviko-icoon.png',
            icoonAlt: 'Icoon van Curviko: een lichtblauwe cursor met een paarse sleep op een donkerblauw vlak',
            slogan: 'Maak je cursor van jezelf.',
            meta: 'macOS 14 of nieuwer · Apple Silicon en Intel · Gratis · Open source (MIT)',
            tekst: 'Curviko verandert de cursor van je Mac in iets van jezelf. Kies een thema of maak je eigen cursor, zet een effect erachter en laat een buddy je muis volgen. De app staat in de menubalk en werkt in het Nederlands en Engels.',
            kan: [
                '<strong>39 thema’s</strong> voor de pijl, het handje, de tekstcursor en de effecten. De meeste bewegen. Nieuw: Kerst, Vuurwerk en Zomer.',
                '<strong>Je eigen cursor</strong> van een emoji, foto of GIF, of zelfgetekende pixel art. Windows-cursors werken ook.',
                '<strong>Motion blur en sporen:</strong> lint, komeet, sterren, bubbels en meer.',
                '<strong>Klikeffecten:</strong> ringen, golven, confetti of een klikgeluid.',
                '<strong>Buddy’s:</strong> tot zes vriendjes tegelijk die je muis volgen of zelf op ontdekking gaan. Kies uit 26 pixeldieren en meer, of maak je eigen buddy.',
                '<strong>Automatische thema’s</strong> die meewisselen met licht en donker, de tijd, je app of de seizoenen en feestdagen.',
                '<strong>Deel een thema</strong> als bestand. Je vriend klikt erop en heeft hem ook.',
                '<strong>Gewone cursor:</strong> met één klik heb je de cursor van macOS terug. Met ⌘Z komt je thema weer terug.',
                '<strong>Legt zichzelf uit:</strong> laat je muis op een knop of schuif rusten en je leest wat hij doet. Met ⌘F vind je elke instelling.',
                '<strong>Licht voor je Mac:</strong> staat de muis stil, dan tekent Curviko niets.',
                '<strong>Jouw stijl voor de app:</strong> negen kleurthema’s, je eigen accentkleur en sneeuw, sterren of regen in het venster.',
            ],
            held: { src: 'assets/projecten/groot/app-curviko.jpg?v=3', alt: 'Het venster van Curviko met het thema Curviko in gebruik: een blauwe cursor met een sleep, en de thema’s eronder' },
            hoog: [
                { titel: '39 thema’s, de meeste bewegen', tekst: 'Rustig zoals macOS, of vol kleur zoals Neon, Snoep en Regenboog. Ze wisselen vanzelf mee met licht en donker, de tijd of de seizoenen.', src: 'assets/apps/curviko-themas-2.webp', alt: 'Acht thema’s van Curviko, zoals Neon, Zonsondergang, Snoep, Regenboog en Goud' },
                { titel: 'Een vriendje dat je muis volgt', tekst: 'Een kat, een spookje, een robot of een van de 26 pixeldieren. Tot zes tegelijk, en ze gaan zelf op ontdekking als je even niets doet.', src: 'assets/apps/curviko-buddy-2.webp', alt: 'Het venster van Curviko met drie buddy’s: een sterrenbeer, een uil en een vos. Eronder kies je er meer' },
                { titel: 'Maak je eigen cursor', tekst: 'Van een emoji, een foto of een GIF, of teken hem zelf in pixel art. Zet er een spoor en een klikeffect achter, en deel hem als bestand.', maak: 'cursors' },
            ],
            probeer: '.speel-curviko',
            download: 'https://github.com/Catelixs/Curviko/releases/latest/download/Curviko.dmg',
            github: 'https://github.com/Catelixs/Curviko',
            noot: 'De eerste keer vraagt macOS om toestemming: klik op Gereed en daarna bij Privacy en beveiliging op Toch openen. Met Nuviko hoeft dat maar één keer, voor al mijn apps.',
        },
        velieko: {
            naam: 'Velieko',
            icoon: 'assets/apps/velieko-icoon.png',
            icoonAlt: 'Icoon van Velieko: een wit beeldscherm met paarse golven op een donker vlak',
            slogan: 'Laat je bureaublad bewegen.',
            meta: 'macOS 13 of nieuwer · Apple Silicon en Intel · Gratis · Open source (MIT)',
            tekst: 'Velieko maakt van je bureaublad een live wallpaper. Gebruik je eigen video’s, foto’s en GIF’s, of kies een rustig bewegend landschap. Het werkt op je bureaublad, lockscreen en screensaver. De app staat in de menubalk en werkt in het Nederlands en Engels.',
            kan: [
                '<strong>Eigen video’s en GIF’s</strong> als wallpaper. Stel per video het volume, de snelheid en het begin en einde in.',
                '<strong>Eigen foto’s</strong> met sneeuw, regen, lichtstralen, mist of fonkelende sterren.',
                '<strong>Zestien live landschappen,</strong> van Bosweg en Poollicht tot Onweer, Lavameer, De zon en een Zwart gat van NASA. Vier ervan volgen je klok, van zonsopkomst tot sterrennacht.',
                '<strong>Wisselen op jouw moment:</strong> overdag een lichte wallpaper en ’s avonds een donkere, of op vaste tijden, zoals 14:00 en 20:30.',
                '<strong>Klok achter je landschap:</strong> de cijfers staan achter de bergen, bomen of stad. Klopt het niet, dan kies je zelf wat vooraan staat: met een kwast, een klik op een persoon of dier, of het toverstokje. Kies elk lettertype van je Mac en zoek het op naam.',
                '<strong>Elke wallpaper zijn eigen klok:</strong> wissel je van wallpaper, dan wisselt de klok mee. Liever één klok voor allemaal? Dat kan ook.',
                '<strong>Achter iemand die beweegt:</strong> in je eigen video blijft de klok achter een persoon of dier, ook als die loopt (macOS 14 of nieuwer).',
                '<strong>Bureaublad, lockscreen en screensaver,</strong> elk met een eigen wallpaper. Na een herstart staat alles er weer.',
                '<strong>Meerdere schermen,</strong> elk met een eigen wallpaper, of laat elk scherm apart wisselen.',
                '<strong>Kwaliteit of batterij:</strong> kies een stand of stel scherpte en beelden per seconde zelf in. Wordt je Mac warm, dan speelt Velieko vanzelf lichter.',
                '<strong>Jouw regels:</strong> pauzeer of demp bij een andere app, op batterij of als je weg bent.',
                '<strong>Werkt samen met Widiko:</strong> verander de klok van Velieko zoals een widget, en je widgets blijven uit de buurt van de klok.',
            ],
            held: { film: 'assets/apps/speel/sunrise-lake.mp4', src: 'assets/apps/speel/sunrise-lake.jpg', alt: 'Velieko speelt het live landschap Bergmeer: een rode berg die weerspiegelt in stil water', label: 'Live · Bergmeer' },
            hoog: [
                { titel: 'Een klok die in het landschap staat', tekst: 'De cijfers staan achter de bergen, bomen of stad. Klopt het niet precies? Dan teken je zelf wat vooraan staat. Het weer en je batterij kunnen erbij.', maak: 'klok' },
                { titel: 'Zestien live landschappen', tekst: 'Van Bosweg en Poollicht tot Onweer, Lavameer en De zon. Vier ervan volgen je klok, van zonsopkomst tot sterrennacht. Allemaal gratis te gebruiken.', src: 'assets/apps/velieko-sjablonen.jpg?v=2', alt: 'Overzicht van de zestien live landschappen van Velieko, van Bosweg en Kalme zee tot Lavameer en De zon' },
                { titel: 'Ook je eigen video’s en foto’s', tekst: 'Sleep ze in het venster en kijk eerst hoe het wordt. Er verandert pas iets als je op Bewaar klikt.', src: 'assets/projecten/groot/app-velieko.jpg?v=3', alt: 'Het venster van Velieko: Bergwolk speelt, met een grote klok in de blauwe lucht en de knoppen Bureaublad, Lockscreen en Screensaver' },
            ],
            probeer: '.speel-velieko',
            download: 'https://github.com/Catelixs/Velieko/releases/latest/download/Velieko.dmg',
            github: 'https://github.com/Catelixs/Velieko',
            noot: 'De eerste keer vraagt macOS om toestemming: klik op Gereed en daarna bij Privacy en beveiliging op Toch openen. Met Nuviko hoeft dat maar één keer, voor al mijn apps.',
        },
        widiko: {
            naam: 'Widiko',
            icoon: 'assets/apps/widiko-icoon.png',
            icoonAlt: 'Icoon van Widiko: een klok, een meter en een balk op een oranje-paars vlak',
            slogan: 'Widgets die je zelf ontwerpt.',
            meta: 'macOS 13 of nieuwer · Apple Silicon en Intel · Gratis · Open source (MIT)',
            tekst: 'Widiko zet widgets op je bureaublad die je helemaal zelf vormgeeft. Zonder code en zonder abonnement. Je zet ze op hun plek in een voorbeeld van je eigen bureaublad, en ze kunnen zelfs achter de bergen of de persoon op je wallpaper staan. De app werkt in het Nederlands en Engels.',
            kan: [
                '<strong>Laat Widiko je bureaublad inrichten:</strong> zeg waarvoor je je Mac gebruikt, en Widiko zet de widgets op de rustigste plekken van je wallpaper.',
                '<strong>82 kant-en-klare widgets:</strong> klokken, kalender en agenda, weer, muziek, systeemmeters, tekst en foto’s.',
                '<strong>Widgets om op te klikken:</strong> een takenlijst, notities, een focustimer, drie op een rij en knoppen voor je apps.',
                '<strong>Stapels en mappen:</strong> zet meerdere widgets op één plek en scrol erdoorheen, of bewaar ze in een map.',
                '<strong>Andere letters met één klik:</strong> pixels, handschrift, een poster en meer, voor één widget of allemaal.',
                '<strong>Diepte-effect:</strong> widgets kunnen achter de bergen of de persoon op je wallpaper staan.',
                '<strong>Zeven stijlen met één klik,</strong> en alles zelf aanpassen: kleuren, letters, vormen, glas en lagen.',
                '<strong>Zoek een match:</strong> Widiko haalt de kleuren uit je wallpaper. Of klik op Verras me.',
                '<strong>Op je bureaublad zelf:</strong> houd Option (⌥) boven een widget om hem te verslepen, groter te maken of te draaien.',
                '<strong>Eén klik verder:</strong> klik op een widget en de app die erbij hoort gaat open. Herinneringen vink je zo af.',
                '<strong>Profielen:</strong> een bureaublad voor je werk en een voor het weekend. Ze wisselen vanzelf als je dat wilt.',
                '<strong>Fotoalbums en GIF’s:</strong> sleep ze op het voorbeeld.',
                '<strong>Back-up:</strong> al je widgets in één bestand, handig voor een nieuwe Mac.',
                '<strong>Meerdere schermen,</strong> elk met eigen widgets.',
                '<strong>Werkt samen met Velieko:</strong> verander de klok van Velieko zoals een widget.',
            ],
            held: { src: 'assets/projecten/groot/app-widiko.jpg?v=3', alt: 'Het venster van Widiko met een klok, het weer, een kalender, systeemmeters en een muziekspeler op een oranje-paarse wallpaper' },
            hoog: [
                { titel: 'Andere letters met één klik', tekst: 'Pixels, een terminal, handschrift of een poster. Kies er een voor één widget of voor allemaal. Kleuren, vormen en glas pas je ook zelf aan.', src: 'assets/apps/widiko-letters.webp', alt: 'De pagina Typografie van Widiko met elf soorten letters, zoals Pixel, Terminal, Elegant en Handschrift' },
                { titel: '82 kant-en-klare widgets', tekst: 'Klokken, het weer, je kalender, muziek, een takenlijst en zelfs een konijn. Kies er een en hij ziet er meteen goed uit.', src: 'assets/apps/widiko-widgets-2.webp', alt: 'Een bureaublad vol widgets van Widiko, zoals het weer, een plant, klokken, een muziekspeler en een konijn' },
                { titel: 'Achter je wallpaper', tekst: 'Widiko zoekt zelf wat er vooraan staat, en zet je widget erachter. Klopt het niet, dan kies je het zelf met een kwast of een klik.', src: 'assets/apps/widiko-achter.webp', alt: 'Een grote paarse klok van Widiko, half achter een oranje heuvel op de wallpaper' },
            ],
            probeer: '.speel-widiko',
            download: 'https://github.com/Catelixs/Widiko/releases/latest/download/Widiko.dmg',
            github: 'https://github.com/Catelixs/Widiko',
            noot: 'Widiko is nog in bèta, dus er kan nog iets veranderen. De eerste keer vraagt macOS om toestemming: klik op Gereed en daarna bij Privacy en beveiliging op Toch openen. Met Nuviko hoeft dat maar één keer, voor al mijn apps.',
        },
        ikooniko: {
            naam: 'Ikooniko',
            icoon: 'assets/apps/ikooniko-icoon.png?v=2',
            icoonAlt: 'Icoon van Ikooniko: een witte map met een oranje icoon met een omgekrulde hoek op een blauw-paars vlak',
            slogan: 'Maak je iconen van jezelf.',
            meta: 'macOS 14 of nieuwer · Apple Silicon en Intel · Gratis · Open source (GPL-3.0)',
            tekst: 'Ikooniko geeft je apps en mappen andere iconen. Kleur je mappen, maak zelf een icoon of geef je hele Mac in één klik een nieuwe stijl met een thema. Er verandert niets tot je op Pas toe klikt. De app werkt in het Nederlands en Engels.',
            kanTitel: 'Wat het kan',
            kan: [
                '<strong>Apps en mappen in één app,</strong> ook veel tegelijk, en ook apps buiten de map Apps.',
                '<strong>Je eigen afbeeldingen:</strong> PNG, JPEG, HEIC, WebP, GIF, SVG, PDF en .icns.',
                '<strong>Gekleurde mappen:</strong> twaalf vaste kleuren, elke kleur die je wilt, of een verloop.',
                '<strong>Icoonmaker en bibliotheek:</strong> ontwerp zelf een icoon met een afbeelding, symbool, emoji of tekst, en bewaar het voor later.',
                '<strong>24 kant-en-klare stijlen,</strong> en Verras me als je niet kunt kiezen.',
                '<strong>Zoek een match:</strong> iconen in de kleuren van je achtergrond, ook van een bewegende uit Velieko.',
                '<strong>Thema’s:</strong> een stijl in één klik op je hele Mac. Nieuwe apps kunnen meteen meedoen. Deel je eigen thema als één bestand.',
                '<strong>Hele icoonpakketten,</strong> zoals WhiteSur of Papirus. Bekijk eerst een paar voorbeelden.',
                '<strong>Alles snel vinden:</strong> met ⌘F zoek je in je iconen, thema’s en alle instellingen.',
                '<strong>Eerder gebruikt:</strong> kies een van de laatste vijf iconen van een app of map opnieuw.',
                '<strong>Volgt je mappen:</strong> geef een map een andere naam of plek, en Ikooniko kent het icoon nog steeds.',
                '<strong>Werkt samen met Dockiko:</strong> maak zelf een icoon voor een groep in je Dock.',
                '<strong>Vanuit de Finder:</strong> klik rechts op een app of map en kies Icoon veranderen met Ikooniko.',
            ],
            held: { src: 'assets/apps/ikooniko-iconen-3.webp', alt: 'Het venster van Ikooniko met veertien gekleurde mappen, elk met een eigen teken' },
            hoog: [
                { titel: 'Maak zelf een icoon', tekst: 'Begin met een afbeelding, symbool, emoji of tekst. Kies de kleur, vorm en schaduw, en bewaar het in je eigen bibliotheek.', src: 'assets/apps/ikooniko-maker-2.webp', alt: 'De Icoonmaker van Ikooniko met een paars icoon met een blad, en schuifjes voor grootte, draaien en schaduw' },
                { titel: 'Je hele Mac in één stijl', tekst: 'Een thema geeft al je apps en mappen in één klik een nieuwe look. Met Probeer eerst zie je alles voordat er iets verandert.', src: 'assets/apps/ikooniko-themas-2.webp', alt: 'De thema’s van Ikooniko, zoals Oceaan, Bos, Zonsondergang en Neon' },
            ],
            download: 'https://github.com/Catelixs/Ikooniko/releases/latest/download/Ikooniko.dmg',
            github: 'https://github.com/Catelixs/Ikooniko',
            noot: 'Ikooniko is nog in bèta, dus er kan nog iets veranderen. De eerste keer vraagt macOS om toestemming: klik op Gereed en daarna bij Privacy en beveiliging op Toch openen. Met Nuviko hoeft dat maar één keer, voor al mijn apps.',
        },
        dockiko: {
            naam: 'Dockiko',
            icoon: 'assets/apps/dockiko-icoon.png',
            icoonAlt: 'Icoon van Dockiko: een wit scherm met een Dock op een oranje vlak',
            slogan: 'Maak je Dock van jezelf.',
            meta: 'macOS 13 of nieuwer · Apple Silicon en Intel · Gratis · Open source (MIT)',
            tekst: 'Met Dockiko krijg je een eigen Dock, naast die van je Mac of in plaats daarvan. Jij kiest de kleuren, de apps en hoe hij beweegt. Vind je de gewone Dock prima? Dan maakt Dockiko de instellingen ervan makkelijk. De app werkt in het Nederlands en Engels.',
            kan: [
                '<strong>Je eigen Dock:</strong> onder, links of rechts, op één scherm of op allemaal.',
                '<strong>Jouw look:</strong> kies er een die klaarstaat, of je eigen kleuren. Zoek een match neemt de kleuren van je achtergrond over.',
                '<strong>Het echte glas van macOS,</strong> helder of met een kleurtje (vanaf macOS 26). Oudere Macs krijgen een zachte waas.',
                '<strong>Animaties:</strong> iconen die golven, kantelen of gloeien onder je muis, en stuiteren of springen als een app opent. Je ziet elke animatie voordat je kiest.',
                '<strong>Jouw teken onder open apps:</strong> een hartje, een regenboog of je eigen plaatje. Ook een GIF.',
                '<strong>Een Prullenmand die zich vult:</strong> je ziet hoe vol hij is en leegt hem met de rechtermuisknop. Dockiko vraagt het altijd eerst.',
                '<strong>Ruim mijn Dock op:</strong> kies wat er blijft, en Dockiko maakt er nette groepjes van.',
                '<strong>Mappen, streepjes en labels</strong> tussen je apps. Finder en de Prullenmand zet je waar jij wilt.',
                '<strong>Profielen,</strong> zoals Werk en Vrije tijd. Ze kunnen vanzelf wisselen, op tijd of door de app die je gebruikt.',
                '<strong>Snelle zoekbalk:</strong> met ⌥ Spatie vind je apps en bestanden, en maak je sommen.',
                '<strong>De Dock van je Mac:</strong> stel de grootte, de plek en het verbergen makkelijk in.',
                '<strong>Altijd terug:</strong> met Terug naar mijn oude Dock staat alles weer zoals het was.',
            ],
            held: { reeks: [
                { naam: 'Snoepje', kleur: 'linear-gradient(135deg, #f7a8d8, #9b6bff)', src: 'assets/apps/dockiko-look-snoepje.webp', alt: 'Een roze-paarse Dock op een bureaublad met palmbomen bij zonsondergang' },
                { naam: 'Bos', kleur: 'linear-gradient(135deg, #a4dc6a, #3f8f5c)', src: 'assets/apps/dockiko-look-bos.webp', alt: 'Een groene Dock op een bureaublad met een uil in het groen' },
                { naam: 'Oceaan', kleur: 'linear-gradient(135deg, #5cc8f5, #2f5fd8)', src: 'assets/apps/dockiko-look-oceaan.webp', alt: 'Een blauwe Dock op een bureaublad met een vuurtoren aan het water' },
                { naam: 'Zonnig', kleur: 'linear-gradient(135deg, #ffd27a, #ff7043)', src: 'assets/apps/dockiko-look-zonnig.webp', alt: 'Een oranje Dock op een bureaublad met een gloeiende zon in de ruimte' },
            ] },
            hoog: [
                { titel: 'Kies je look', tekst: 'Snoepje, bos of nachtlicht: met één klik ziet je Dock er anders uit. Of kies je eigen kleuren.', src: 'assets/apps/dockiko-looks.webp', alt: 'Drie looks van Dockiko onder elkaar: een roze-paarse, een groene en een donkerblauwe Dock' },
                { titel: 'Kies je animatie', tekst: 'Laat je iconen golven, kantelen of gloeien als je muis langskomt. Liever rustig? Dan zet je het uit.', src: 'assets/apps/dockiko-animaties.webp', alt: 'Drie animaties van Dockiko: iconen die golven, een icoon dat kantelt en een icoon dat gloeit' },
                { titel: 'Zie welke app open is', tekst: 'Zet er een hartje, een regenboog of je eigen plaatje onder. Ook een GIF kan.', src: 'assets/apps/dockiko-teken.webp', alt: 'Drie Docks van Dockiko met onder de iconen een hartje, een regenboogstreep en een pootje' },
                { titel: 'Het glas van macOS', tekst: 'Je wallpaper schijnt door je Dock heen, helder of met een kleurtje. Dit werkt vanaf macOS 26.', src: 'assets/apps/dockiko-glas.webp', alt: 'Een doorzichtige Dock van Dockiko waar gekleurde heuvels doorheen schijnen' },
                { titel: 'Ruim je Dock op', tekst: 'Kies welke apps mogen blijven. Dockiko zet ze in nette groepjes. Toch niet fijn? Je zet alles zo weer terug.', src: 'assets/apps/dockiko-opruimen.webp', alt: 'Boven een volle Dock met kleine iconen, eronder dezelfde Dock met minder apps in nette groepjes' },
            ],
            download: 'https://github.com/Catelixs/Dockiko/releases/latest/download/Dockiko.dmg',
            github: 'https://github.com/Catelixs/Dockiko',
            noot: 'Dockiko is nog in bèta, dus er kan nog iets veranderen of misgaan. De eerste keer vraagt macOS om toestemming: klik op Gereed en daarna bij Privacy en beveiliging op Toch openen. Met Nuviko hoeft dat maar één keer, voor al mijn apps.',
        },
        nuviko: {
            naam: 'Nuviko',
            icoon: 'assets/apps/nuviko-icoon.png',
            icoonAlt: 'Icoon van Nuviko: een stapel kleurige app-blokjes op een donkerpaars vlak',
            slogan: 'Al mijn apps op één plek.',
            meta: 'macOS 13 of nieuwer · Apple Silicon en Intel · Gratis · Open source (GPL-3.0)',
            tekst: 'Met Nuviko installeer, open en update je al mijn apps vanuit één venster: Velieko, Curviko, Widiko, Ikooniko en Dockiko. En er komt nog meer. Komt er een nieuwe app uit, dan staat die meteen in Nuviko. De app werkt in het Nederlands en Engels.',
            kan: [
                '<strong>Eén rustige Home:</strong> al je apps in een lijst, met één zin die zegt hoe het ervoor staat.',
                '<strong>Installeren met één klik.</strong> Nuviko haalt de app van GitHub en controleert eerst of het bestand klopt. Je ziet vooraf hoe groot hij is.',
                '<strong>Geen melding meer van macOS:</strong> alleen Nuviko zelf open je de eerste keer met Toch openen. De apps die je ermee installeert openen gewoon.',
                '<strong>Updates:</strong> Nuviko kijkt één keer per dag. Met Werk alles bij heb je alles in één keer nieuw, met je instellingen erbij. Of laat Nuviko het vanzelf doen. Je ziet steeds hoe ver een update is.',
                '<strong>Terug als iets misgaat:</strong> Nuviko bewaart de vorige versie en zet die met één klik terug. Ook een oudere versie kan, uit de geschiedenis.',
                '<strong>Vergeten downloads:</strong> staat een app nog in je map Downloads, dan zet Nuviko hem in Apps, of ruimt hij de extra kopie op.',
                '<strong>Meld een probleem:</strong> loopt er iets mis of heb je een idee? Vanuit Nuviko stuur je het zo naar mij op GitHub.',
                '<strong>Ook zonder internet rustig:</strong> ben je offline, dan zegt Nuviko dat gewoon. Installeren wacht tot je weer online bent.',
                '<strong>Eén stijl voor al je apps:</strong> kies een thema en geef het in één klik aan al je apps.',
                '<strong>In de menubalk:</strong> zie hoeveel updates er zijn en open elke app met één klik.',
                '<strong>Van jezelf:</strong> negen thema’s, grote of kleine kaarten en je eigen voortgangsbalk.',
            ],
            held: { src: 'assets/apps/nuviko-home-2.webp', alt: 'Home van Nuviko: Velieko, Curviko en Widiko zijn bijgewerkt, en Ikooniko en Dockiko kun je nog installeren' },
            hoog: [
                { titel: 'Altijd up-to-date', tekst: 'Nuviko kijkt elke dag of er iets nieuws is. Met Werk alles bij heb je alles in één klik nieuw, met je instellingen erbij. Gaat er iets mis, dan zet je de vorige versie terug.', src: 'assets/apps/nuviko-updates.webp', alt: 'Home van Nuviko met twee updates klaar en de knop Werk alles bij' },
                { titel: 'Eén stijl voor al je apps', tekst: 'Kies een thema, kleur en letters, en geef het in één klik aan al je apps. Toch niet mooi? Je zet het zo terug.', src: 'assets/apps/nuviko-stijl.webp', alt: 'De pagina App-stijl van Nuviko met negen thema’s, zoals Ruimte, Poollicht en Zonsondergang' },
            ],
            probeer: '.speel-nuviko',
            download: NUVIKO,
            github: 'https://github.com/Catelixs/Nuviko',
            noot: 'Nuviko is nog in bèta. Bij de eerste start zegt macOS dat hij de app niet kan controleren. Klik op Gereed en daarna bij Privacy en beveiliging op Toch openen. Dat hoeft maar één keer, en alleen voor Nuviko. Er is geen betaald Apple-ontwikkelaarsaccount; alle code staat openbaar.',
            hub: true,
        },
    };

    // ── De rij kaarten ─────────────────────────
    const rustig = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let actief = 0;

    function middenVan(kaart) {
        return kaart.offsetLeft - spoor.offsetLeft + kaart.offsetWidth / 2;
    }

    // Waar de rij moet staan om deze kaart in het midden te hebben.
    function positieVan(kaart) {
        return middenVan(kaart) - spoor.clientWidth / 2;
    }

    // Welke kaart in de rij staat het dichtst bij het midden? Dat mag ook een
    // kopie zijn.
    function dichtstbijzijnde() {
        const midden = spoor.scrollLeft + spoor.clientWidth / 2;
        let best = 0;
        let kortst = Infinity;
        alle.forEach((kaart, i) => {
            const afstand = Math.abs(middenVan(kaart) - midden);
            if (afstand < kortst) {
                kortst = afstand;
                best = i;
            }
        });
        return best;
    }

    // Welke echte kaart hoort bij een plek in de rij? De kopieën tellen mee als
    // hun echte kaart.
    function echteIndex(plek) {
        const n = kaarten.length;
        return (((plek - KOPIEEN) % n) + n) % n;
    }

    function bepaalActief() {
        zetActief(echteIndex(dichtstbijzijnde()));
    }

    // Sta je op een kopie, spring dan zonder animatie naar de echte kaart.
    // De kaart ziet er precies hetzelfde uit, dus je merkt er niets van.
    function hercentreer() {
        if (spoor.classList.contains('is-sleept')) return;
        const plek = dichtstbijzijnde();
        const doel = KOPIEEN + echteIndex(plek);
        if (doel === plek) return;
        spoor.scrollLeft = positieVan(alle[doel]);
    }

    // Zachte swoosh als je naar een andere kaart gaat. Die maken we zelf met de
    // browser: ruis door een bandfilter waarvan de toonhoogte rustig op of neer
    // beweegt. Vooruit waait hij omhoog, terug omlaag. De geluidsknop bepaalt of
    // je hem hoort, net als bij de andere geluidjes op de site.
    let appAudio = null;
    let appRuis = null;
    let appStem = null;          // de swoosh die nu klinkt, als die er is
    let swooshTimer = 0;
    let swooshRichting = 1;

    // De swoosh klinkt pas als je even gestopt bent met wisselen. Hussel je de
    // kaarten heel snel heen en weer, dan hoor je één zachte swoosh aan het eind
    // in plaats van een rij die elkaar overschreeuwt. En er klinkt er nooit meer
    // dan één tegelijk: een lopende swoosh stopt zachtjes voordat de volgende
    // begint.
    function planSwoosh(richting) {
        swooshRichting = richting;
        window.clearTimeout(swooshTimer);
        swooshTimer = window.setTimeout(() => {
            swooshTimer = 0;
            speelAppSweep(swooshRichting);
        }, 110);
    }

    function stopAppStem() {
        const stem = appStem;
        appStem = null;
        if (!stem) return;
        try {
            const nu = appAudio ? appAudio.currentTime : 0;
            const gain = stem.versterking.gain;
            gain.cancelScheduledValues(nu);
            gain.setValueAtTime(Math.max(0.0001, gain.value || 0.0001), nu);
            gain.exponentialRampToValueAtTime(0.0001, nu + 0.05);
            stem.bron.stop(nu + 0.07);
        } catch (fout) { /* al gestopt */ }
    }

    function speelAppSweep(richting) {
        const knop = document.getElementById('sound-toggle');
        if (knop && knop.getAttribute('aria-pressed') === 'false') return;
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        try {
            if (!appAudio) appAudio = new Ctx();
            if (appAudio.state === 'suspended') appAudio.resume();
            if (!appRuis) {
                const lengte = Math.floor(appAudio.sampleRate * 0.4);
                appRuis = appAudio.createBuffer(1, lengte, appAudio.sampleRate);
                const data = appRuis.getChannelData(0);
                for (let n = 0; n < lengte; n++) data[n] = Math.random() * 2 - 1;
            }
            stopAppStem();
            const ctx = appAudio;
            const terug = richting < 0;
            const start = ctx.currentTime + 0.01;
            // Kort, laag en zacht: een tikje lucht dat heen of terug kantelt.
            const duur = (terug ? 0.18 : 0.21) + Math.random() * 0.03;
            const schaal = 0.96 + Math.random() * 0.08;
            const van = (terug ? 1250 : 760) * schaal;
            const naar = (terug ? 760 : 1250) * schaal;
            const piek = 0.028 * (0.9 + Math.random() * 0.2);

            const bron = ctx.createBufferSource();
            bron.buffer = appRuis;
            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.Q.value = 0.75 + Math.random() * 0.2;
            filter.frequency.setValueAtTime(van, start);
            filter.frequency.exponentialRampToValueAtTime(naar, start + duur);
            const versterking = ctx.createGain();
            versterking.gain.setValueAtTime(0.0001, start);
            versterking.gain.exponentialRampToValueAtTime(piek, start + duur * 0.5);
            versterking.gain.exponentialRampToValueAtTime(0.0001, start + duur);

            bron.connect(filter);
            let laatste = filter;
            if (ctx.createStereoPanner) {
                const pan = ctx.createStereoPanner();
                pan.pan.setValueAtTime(terug ? -0.06 : 0.06, start);
                filter.connect(pan);
                laatste = pan;
            }
            laatste.connect(versterking);
            versterking.connect(ctx.destination);

            const offset = Math.random() * Math.max(0, appRuis.duration - duur - 0.05);
            bron.start(start, offset);
            bron.stop(start + duur + 0.04);
            appStem = { bron, versterking };
            bron.onended = () => {
                if (appStem && appStem.bron === bron) appStem = null;
                try {
                    bron.disconnect();
                    filter.disconnect();
                    if (laatste !== filter) laatste.disconnect();
                    versterking.disconnect();
                } catch (fout) { /* al opgeruimd */ }
            };
        } catch (fout) { /* browser zonder geluid: gewoon doorgaan */ }
    }

    let vorigeActief = -1;

    // stil: tijdens het langzaam doorschuiven in de ruststand of het zachte
    // stoppen. Dan blijft de swoosh uit en speelt de wissel-animatie niet.
    function zetActief(i, stil = false) {
        actief = i;
        // Eén keer een zachte swoosh per wissel, hoe je ook wisselt: pijltje,
        // stip, slepen of scrollen.
        if (!stil && vorigeActief !== -1 && vorigeActief !== i) {
            planSwoosh(i > vorigeActief ? 1 : -1);
        }
        kaarten.forEach((kaart, n) => {
            const nu = n === i;
            kaart.classList.toggle('is-actief', nu);
            if (nu && vorigeActief !== -1 && vorigeActief !== i && !rustig() && !stil) {
                // Opnieuw starten: de klasse eraf, even niets doen, en er weer op.
                kaart.classList.remove('is-wissel');
                void kaart.offsetWidth;
                kaart.classList.add('is-wissel');
            } else if (!nu) {
                kaart.classList.remove('is-wissel');
            }
        });
        // De kopieën lopen mee met hun echte kaart.
        alle.forEach((kaart, plek) => {
            if (kaart.classList.contains('is-kloon')) kaart.classList.toggle('is-actief', echteIndex(plek) === i);
        });
        vorigeActief = i;
        if (stippenVak) {
            [...stippenVak.children].forEach((stip, n) => {
                if (n === i) stip.setAttribute('aria-current', 'true');
                else stip.removeAttribute('aria-current');
            });
        }
    }

    function gaNaar(i) {
        const n = kaarten.length;
        const doel = ((i % n) + n) % n;   // altijd binnen de echte kaarten
        if (doel === actief) return;
        // Een lopende zachte stop mag niet tegen het schuiven vechten.
        stopZachteBeweging();

        // Gaan we van de eerste terug naar de laatste? Dan schuiven we via de
        // kopie links. Gaan we van de laatste naar de eerste? Via de kopie
        // rechts. Scrollen we gewoon door, dan pakken we de echte kaart.
        let plek = KOPIEEN + doel;
        if (actief === 0 && doel === n - 1) plek = KOPIEEN - 1;
        else if (actief === n - 1 && doel === 0) plek = KOPIEEN + n;

        const kaart = alle[plek];
        const links = positieVan(kaart);
        const max = spoor.scrollWidth - spoor.clientWidth;
        spoor.scrollTo({
            left: Math.max(0, Math.min(links, max)),
            behavior: rustig() ? 'auto' : 'smooth',
        });
        zetActief(doel);
    }

    // Stippen onder de kaarten, één per app
    if (stippenVak) {
        kaarten.forEach((kaart, i) => {
            const stip = document.createElement('button');
            stip.type = 'button';
            stip.className = 'apps-stip';
            const app = APPS[kaart.dataset.app];
            stip.setAttribute('aria-label', app ? `Ga naar ${app.naam}` : `Ga naar app ${i + 1}`);
            stip.addEventListener('click', () => gaNaar(i));
            stippenVak.appendChild(stip);
        });
    }

    if (vorigeKnop) vorigeKnop.addEventListener('click', () => gaNaar(actief - 1));
    if (volgendeKnop) volgendeKnop.addEventListener('click', () => gaNaar(actief + 1));

    spoor.addEventListener('scroll', () => {
        window.clearTimeout(spoor._tik);
        spoor._tik = window.setTimeout(() => {
            bepaalActief();
            hercentreer();
            // Staat de rij stil terwijl het vastklikken nog uit staat (bijvoorbeeld
            // na een klik op een pijl vanuit de ruststand)? Dan klikt hij nu vast.
            if (spoor.classList.contains('is-auto') && !autoLoop && !stopLoop && !sleep && !wachtOpLoslaten) {
                spoor.classList.remove('is-auto');
            }
        }, 90);
    }, { passive: true });

    spoor.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            gaNaar(actief + 1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            gaNaar(actief - 1);
        }
    });

    window.addEventListener('resize', () => {
        window.clearTimeout(spoor._tik);
        // De maat kan veranderen; zet de actieve kaart weer netjes in het midden.
        spoor.scrollLeft = positieVan(alle[KOPIEEN + actief]);
        bepaalActief();
    });

    // Met de muis de kaarten opzij slepen, net als met een vinger op de telefoon.
    // Een tik zonder sleep blijft gewoon een klik die de app opent.
    let sleep = null;
    let netGesleept = false;

    spoor.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || e.button !== 0) return;
        sleep = { x: e.clientX, links: spoor.scrollLeft, bezig: false };
    });

    window.addEventListener('pointermove', (e) => {
        if (!sleep) return;
        const dx = e.clientX - sleep.x;
        if (!sleep.bezig && Math.abs(dx) < 8) return;
        if (!sleep.bezig) {
            sleep.bezig = true;
            spoor.classList.add('is-sleept');
        }
        spoor.scrollLeft = sleep.links - dx;
    });

    function stopSleep() {
        if (!sleep) return;
        if (sleep.bezig) {
            spoor.classList.remove('is-sleept');
            netGesleept = true;
            window.setTimeout(() => { netGesleept = false; }, 90);
            bepaalActief();
        }
        sleep = null;
    }
    window.addEventListener('pointerup', stopSleep);
    window.addEventListener('pointercancel', stopSleep);

    // Als de wissel-animatie klaar is, gaat de klasse weer weg.
    kaarten.forEach((kaart) => {
        kaart.addEventListener('animationend', (e) => {
            if (e.target === kaart && e.animationName === 'appKaartWissel') {
                kaart.classList.remove('is-wissel');
            }
        });
    });

    // Tikken op een kaart opent de subpagina. Dat geldt ook voor de kopieën.
    alle.forEach((kaart) => {
        kaart.addEventListener('click', () => {
            if (netGesleept || tikNetOpen) return;
            openApp(kaart);
        });
    });

    // De kaart kantelt een klein beetje mee met de muis en er komt een zachte
    // lichtvlek onder de cursor. Alleen met een echte muis en zonder "minder
    // beweging". Staat de kaart stil, dan valt alles rustig terug.
    const fijneMuis = window.matchMedia('(hover: hover) and (pointer: fine)');
    alle.forEach((kaart) => {
        kaart.addEventListener('pointermove', (e) => {
            if (e.pointerType !== 'mouse' || !fijneMuis.matches || rustig()) return;
            const r = kaart.getBoundingClientRect();
            const px = (e.clientX - r.left) / r.width;
            const py = (e.clientY - r.top) / r.height;
            kaart.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
            kaart.style.setProperty('--my', (py * 100).toFixed(1) + '%');
            kaart.style.setProperty('--ry', ((px - 0.5) * 7).toFixed(2) + 'deg');
            kaart.style.setProperty('--rx', ((0.5 - py) * 6).toFixed(2) + 'deg');
        });
        kaart.addEventListener('pointerleave', () => {
            kaart.style.setProperty('--rx', '0deg');
            kaart.style.setProperty('--ry', '0deg');
            kaart.style.setProperty('--mx', '50%');
            kaart.style.setProperty('--my', '50%');
        });
    });

    // ── Heel langzaam doorschuiven als je niets doet ──
    // Ben je een tijdje stil, dan schuift de rij heel rustig door, net alsof je
    // zelf heel langzaam veegt. Beweeg je de muis of druk je iets, dan stopt het
    // meteen en heb je zelf weer de controle. De ruststand zelf (na vijftien
    // seconden stilte) staat in script.js; hier kijken we alleen of die aan staat.
    const AUTO_SNELHEID = 22;   // pixels per seconde
    let autoLoop = 0;
    let autoLaatst = 0;
    let autoX = 0;              // de positie in de rij, met kommagetallen
    let autoPlek = -1;
    let aanwijzerOmlaag = false;
    let wachtOpLoslaten = false;

    function appsInBeeld() {
        const rij = spoor.closest('.apps-rij') || spoor;
        const r = rij.getBoundingClientRect();
        return r.bottom > 80 && r.top < window.innerHeight - 80;
    }

    function magAuto() {
        return !rustig()
            && !document.hidden
            && !document.documentElement.classList.contains('is-stil')
            && !document.documentElement.classList.contains('is-zuinig')
            && document.documentElement.classList.contains('is-idle')
            && !pagina.classList.contains('is-open')
            && spoor.scrollWidth > spoor.clientWidth
            && appsInBeeld();
    }

    function autoStap(nu) {
        autoLoop = 0;
        if (!magAuto()) {
            stopAuto();
            return;
        }
        if (!autoLaatst) autoLaatst = nu;
        const dt = Math.min(0.1, (nu - autoLaatst) / 1000);
        autoLaatst = nu;

        // De browser rondt de scrollpositie af op hele pixels. Daarom houden we
        // de echte positie zelf bij; zetRij schuift het restje er vloeiend bij.
        autoX += AUTO_SNELHEID * dt;
        // Bij de eerste kopie rechts aangekomen? Ga precies één ronde terug. Daar
        // staat hetzelfde beeld, dus je ziet geen sprong.
        const begin = positieVan(alle[KOPIEEN]);
        const eind = positieVan(alle[KOPIEEN + kaarten.length]);
        if (autoX >= eind) autoX -= eind - begin;
        zetRij(autoX);

        // Welke kaart staat nu het dichtst bij het midden? Die wordt de actieve.
        const plek = dichtstbijzijnde();
        if (plek !== autoPlek) {
            autoPlek = plek;
            zetActief(echteIndex(plek), true);
        }
        autoLoop = requestAnimationFrame(autoStap);
    }

    // Stopt de ruststand-beweging midden tussen twee kaarten, dan springt de rij
    // niet hard naar de dichtstbijzijnde kaart. Hij rolt er in een paar tienden
    // van een seconde rustig naartoe. Pas als hij daar precies staat, klikt hij
    // weer vast. Zo voelt stoppen net zo zacht als het bewegen.
    let stopLoop = 0;

    // Zet de rij op een plek met cijfers achter de komma. Scrollen kan alleen per
    // hele pixel en dat zie je bij langzaam bewegen als schokjes. Het restje
    // schuiven we daarom met translate, dat kan wel tussen de pixels in.
    function zetRij(x) {
        spoor.scrollLeft = x;
        const rest = spoor.scrollLeft - x;
        const schuif = Math.abs(rest) < 2 ? `${rest.toFixed(3)}px` : '';
        alle.forEach((kaart) => { kaart.style.translate = schuif; });
    }

    function wisRest() {
        alle.forEach((kaart) => { kaart.style.translate = ''; });
    }

    function stopZachteBeweging() {
        wisRest();
        if (stopLoop) {
            cancelAnimationFrame(stopLoop);
            stopLoop = 0;
        }
    }

    function zachteStop() {
        if (stopLoop) cancelAnimationFrame(stopLoop);
        stopLoop = 0;
        if (!spoor.classList.contains('is-auto')) {
            wisRest();
            return;
        }
        // Doel: de kaart die het dichtst bij de huidige stand ligt.
        const doel = positieVan(alle[dichtstbijzijnde()]);
        const start = spoor.scrollLeft - (parseFloat(alle[0].style.translate) || 0);
        const delta = doel - start;

        const klaar = () => {
            wisRest();
            spoor.scrollLeft = doel;
            spoor.classList.remove('is-auto');
            bepaalActief();
            hercentreer();
        };

        if (Math.abs(delta) < 0.5) {
            klaar();
            return;
        }
        const duur = Math.min(520, 220 + Math.abs(delta) * 0.9);
        let begin = 0;
        const stap = (nu) => {
            stopLoop = 0;
            if (!begin) begin = nu;
            const t = Math.min(1, (nu - begin) / duur);
            // Snel beginnen, zachtjes uitrollen.
            const zacht = 1 - Math.pow(1 - t, 3);
            zetRij(start + delta * zacht);
            if (t < 1) {
                stopLoop = requestAnimationFrame(stap);
            } else {
                klaar();
            }
        };
        stopLoop = requestAnimationFrame(stap);
    }

    function startAuto() {
        if (autoLoop || !magAuto()) return;
        stopZachteBeweging();
        autoLaatst = 0;
        autoX = spoor.scrollLeft;
        autoPlek = dichtstbijzijnde();
        spoor.classList.add('is-auto');
        autoLoop = requestAnimationFrame(autoStap);
    }

    function stopAuto() {
        if (autoLoop) {
            cancelAnimationFrame(autoLoop);
            autoLoop = 0;
        }
        autoLaatst = 0;
        // Al bezig met rustig stoppen of wachten op loslaten? Dan niet opnieuw.
        if (wachtOpLoslaten || stopLoop) return;
        // Houdt de bezoeker de kaart nog vast (een tik of een veeg), dan blijft
        // het vastklikken nog even uit. Anders rolt de rij rustig naar de
        // dichtstbijzijnde kaart.
        if (aanwijzerOmlaag) wachtOpLoslaten = true;
        else zachteStop();
    }

    // Onthoud op welke kaart een vinger of muis neerkomt. Zo kan een tik op een
    // kaart altijd meteen openen, ook als de rij in de ruststand nog net
    // doorschoof of na het loslaten terugklikt naar de dichtstbijzijnde kaart.
    let tikKaart = null;
    let tikStart = null;
    let tikNetOpen = false;

    spoor.addEventListener('pointerdown', (e) => {
        aanwijzerOmlaag = true;
        // Schuift de rij nog (ruststand of zachte stop) en pakt de bezoeker hem
        // vast? Dan stopt dat meteen en klikt hij pas na het loslaten weer vast.
        stopZachteBeweging();
        if (spoor.classList.contains('is-auto')) wachtOpLoslaten = true;
        const kaart = e.target && e.target.closest ? e.target.closest('.app-kaart') : null;
        tikKaart = kaart || null;
        tikStart = kaart ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
    });
    window.addEventListener('pointermove', (e) => {
        if (!tikStart || e.pointerId !== tikStart.id) return;
        if (Math.abs(e.clientX - tikStart.x) > 10 || Math.abs(e.clientY - tikStart.y) > 10) {
            tikKaart = null;
            tikStart = null;
        }
    });
    const laatLos = (e) => {
        aanwijzerOmlaag = false;
        if (wachtOpLoslaten) {
            wachtOpLoslaten = false;
            // Neemt de browser op een telefoon het vegen over, dan regelt hij
            // het vastklikken zelf. Anders rollen we rustig naar de kaart.
            if (e && e.type === 'pointercancel') {
                spoor.classList.remove('is-auto');
            } else {
                zachteStop();
            }
        }
        const kaart = tikKaart;
        const start = tikStart;
        tikKaart = null;
        tikStart = null;
        // Alleen een tik met een vinger openen we hier meteen. Een klik met de
        // muis loopt gewoon via de click-luisteraar.
        if (!kaart || !start || !e || e.type !== 'pointerup' || e.pointerType !== 'touch') return;
        if (e.pointerId !== start.id) return;
        tikNetOpen = true;
        window.setTimeout(() => { tikNetOpen = false; }, 600);
        openApp(kaart);
    };
    window.addEventListener('pointerup', laatLos);
    window.addEventListener('pointercancel', laatLos);

    // Alleen als de ruststand aan of uit gaat, kijken we of het langzaam
    // doorschuiven moet starten of stoppen. Verder kost het niets.
    new MutationObserver(() => {
        if (magAuto()) startAuto();
        else stopAuto();
    }).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

    // ── De subpagina ───────────────────────────
    let focusTerug = null;
    let sluitTimer = null;
    let netGeopend = 0;

    function bouwInhoud(app) {
        const icoon = app.mysterie
            ? `<span class="app-pagina-icoon app-pagina-icoon--mysterie" aria-hidden="true">${app.teken || '?'}</span>`
            : `<img class="app-pagina-icoon" src="${app.icoon}" width="256" height="256" decoding="async" alt="${app.icoonAlt}">`;

        const badge = app.binnenkort ? '<span class="app-binnenkort">Binnenkort</span>' : '';

        const lijst = app.kan && app.kan.length
            ? `<h4>${app.kanTitel || 'Wat kan het?'}</h4><ul class="app-pagina-lijst">${app.kan.map((punt) => `<li>${punt}</li>`).join('')}</ul>`
            : '';

        // Een beeld dat je kunt vergroten. Zelfgemaakte beelden (maak) bouwen we hier op.
        const tijdNu = () => new Date().toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
        const MAAK = {
            klok: () => `<div class="ap-maak ap-klok" role="img" aria-label="De klok van Velieko staat achter de Matterhorn: de berg staat voor de cijfers">
                <img src="assets/apps/speel/matterhorn.jpg" alt="" loading="lazy" decoding="async">
                <span class="ap-klok-laag"><b>${tijdNu()}</b></span>
                <small>${new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}</small></div>`,
            cursors: () => `<div class="ap-maak ap-cursors" role="img" aria-label="Zes cursors van Curviko: Galaxy, Curviko, Neon, Zonsondergang, Snoep en Regenboog">
                ${['galaxy', 'curviko', 'neon', 'zonsondergang', 'snoep', 'regenboog'].map((c) => `<img src="assets/apps/speel/cursor-${c}.png" alt="" loading="lazy" decoding="async">`).join('')}</div>`,
        };
        const beeld = (b) => (b.maak ? MAAK[b.maak]()
            : `<button type="button" class="ap-beeld${b.staand ? ' ap-staand' : ''}" aria-label="Vergroot: ${b.alt}"><img src="${b.src}" alt="${b.alt}" loading="lazy" decoding="async"></button>`);

        let held = '';
        if (app.held) {
            held = app.held.reeks
                ? `<figure class="ap-held ap-reeks">${app.held.reeks.map(beeld).join('')}</figure>
                   <div class="ap-reeks-knoppen" role="group" aria-label="Kies een look">${app.held.reeks.map((b) => `<button type="button" class="ap-look" aria-pressed="false"><i style="background:${b.kleur}" aria-hidden="true"></i>${b.naam}</button>`).join('')}</div>`
                : app.held.film
                ? `<figure class="ap-held ap-held--film"><canvas width="1280" height="720" role="img" aria-label="${app.held.alt}" style="background-image:url('${app.held.src}')"></canvas>${app.held.label ? `<figcaption><i aria-hidden="true"></i>${app.held.label}</figcaption>` : ''}</figure>`
                : `<figure class="ap-held">${beeld(app.held)}</figure>`;
        }

        const hoog = app.hoog && app.hoog.length
            ? `<div class="ap-hoogtepunten">${app.hoog.map((h) => `
                <div class="ap-hoog">
                    <div class="ap-hoog-beeld">${beeld(h)}</div>
                    <div class="ap-hoog-tekst"><h4>${h.titel}</h4><p>${h.tekst}</p></div>
                </div>`).join('')}</div>`
            : '';

        const probeer = app.probeer && document.querySelector(app.probeer)
            ? `<button type="button" class="ap-probeer" data-probeer="${app.probeer}">Probeer het hier <span aria-hidden="true">&rarr;</span></button>`
            : '';

        let acties = '';
        if (app.hub) {
            acties = `
            <div class="app-pagina-acties">
                <a class="app-download" href="${app.download}">Download Nuviko voor Mac</a>
                ${probeer}
            </div>
            <p class="app-pagina-los">Alle code staat op <a href="${app.github}" target="_blank" rel="noopener">GitHub</a>.</p>`;
        } else if (app.download) {
            // Eerst Nuviko: daarmee krijg je deze app en de rest met één klik.
            acties = `
            <div class="app-pagina-acties">
                <a class="app-download app-download--nuviko" href="${NUVIKO}"><img src="assets/apps/nuviko-icoon.png" width="28" height="28" alt="">Installeer met Nuviko</a>
                ${probeer}
            </div>
            <p class="app-pagina-los">Nuviko is mijn gratis app die al mijn apps installeert en bijwerkt. Liever alleen ${app.naam}? <a href="${app.download}">Download hem los</a></p>`;
        } else if (app.binnenkort) {
            acties = '<div class="app-pagina-acties"><span class="app-binnenkort-knop">Binnenkort beschikbaar</span></div>';
        }

        const noot = app.noot ? `<p class="app-pagina-noot">${app.noot}</p>` : '';

        // Onderaan nog een keer de knop, voor wie alles gelezen heeft.
        const slot = app.download
            ? `<div class="ap-slot"><img src="${app.icoon}" width="64" height="64" alt=""><div><strong>Zin in ${app.naam}?</strong><span>Gratis, voor macOS. ${app.hub ? 'Daarna installeer je al mijn apps met één klik.' : 'Met Nuviko installeer je hem met één klik.'}</span></div><a class="app-download${app.hub ? '' : ' app-download--nuviko'}" href="${app.hub ? app.download : NUVIKO}">${app.hub ? 'Download Nuviko' : '<img src="assets/apps/nuviko-icoon.png" width="28" height="28" alt="">Installeer met Nuviko'}</a></div>`
            : '';

        inhoud.innerHTML = `
            <div class="app-pagina-kop">
                ${icoon}
                <div class="app-pagina-titels">
                    <h3 id="app-pagina-titel">${app.naam}</h3>
                    <p class="app-pagina-slogan">${app.slogan}</p>
                </div>
            </div>
            <p class="app-pagina-meta">${app.meta}${badge}</p>
            ${held}
            <p class="app-pagina-tekst">${app.tekst}</p>
            ${acties}
            ${hoog}
            ${lijst}
            ${slot}
            ${noot}
        `;
        startFilm(app);
        startReeks();
        inhoud.scrollTop = 0;
    }

    // De film bovenaan (Velieko) tekenen we op een canvas, net als in het speelvak:
    // zo zet geen enkele browser er eigen knoppen overheen.
    let film = null;
    // Een reeks beelden (Dockiko) wisselt vanzelf, tot je zelf een look kiest.
    let reeksKlok = 0;
    function stopReeks() { window.clearInterval(reeksKlok); reeksKlok = 0; }
    function startReeks() {
        stopReeks();
        const beelden = [...inhoud.querySelectorAll('.ap-reeks .ap-beeld')];
        if (!beelden.length) return;
        const knoppen = [...inhoud.querySelectorAll('.ap-look')];
        let nu = 0;
        const toon = (n) => {
            nu = n;
            beelden.forEach((b, i) => b.classList.toggle('is-aan', i === n));
            knoppen.forEach((k, i) => k.setAttribute('aria-pressed', i === n));
        };
        knoppen.forEach((k, i) => k.addEventListener('click', () => { stopReeks(); toon(i); }));
        toon(0);
        if (rustig()) return;
        reeksKlok = window.setInterval(() => {
            if (zoomOpen || document.hidden) return;
            const n = (nu + 1) % beelden.length;
            const img = beelden[n].querySelector('img');
            if (img.complete && img.naturalWidth) toon(n); // nog niet geladen? Dan even wachten
        }, 3200);
    }
    function stopFilm() {
        if (!film) return;
        film.video.pause();
        film.video.removeAttribute('src');
        film.video.load();
        film = null;
    }
    function startFilm(app) {
        stopFilm();
        const doek = inhoud.querySelector('.ap-held--film canvas');
        if (!doek || rustig()) return;
        const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, src: app.held.film });
        const pen = doek.getContext('2d', { alpha: false });
        const mijn = film = { video };
        const volgend = (f) => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(f) : requestAnimationFrame(f));
        let lus = false; // één tekenlus, ook als 'playing' vaker komt
        const teken = () => {
            if (film !== mijn || video.paused) { lus = false; return; }
            if (video.readyState > 1) { pen.drawImage(video, 0, 0, doek.width, doek.height); doek.classList.add('speelt'); }
            volgend(teken);
        };
        video.addEventListener('playing', () => { if (!lus) { lus = true; teken(); } });
        video.play().catch(() => { /* dan blijft het stilstaande beeld staan */ });
    }

    // Vergroten: een tik op een screenshot laat hem groot zien.
    const zoom = document.createElement('div');
    zoom.className = 'ap-zoom';
    zoom.hidden = true;
    zoom.innerHTML = '<img alt=""><button type="button" class="app-pagina-sluit" aria-label="Verkleinen">&times;</button>';
    pagina.appendChild(zoom);
    let zoomTerug = null;
    let zoomBeeld = 0;
    let zoomOpen = false; // los van het wegvagen: dicht is meteen dicht
    function sluitZoom() {
        if (!zoomOpen) return;
        zoomOpen = false;
        cancelAnimationFrame(zoomBeeld); // ging hij net open? Dan niet alsnog openen
        zoom.classList.remove('is-open');
        window.setTimeout(() => { if (!zoom.classList.contains('is-open')) zoom.hidden = true; }, rustig() ? 0 : 220);
        if (zoomTerug) zoomTerug.focus({ preventScroll: true });
        zoomTerug = null;
    }
    zoom.addEventListener('click', sluitZoom);
    inhoud.addEventListener('click', (e) => {
        const knop = e.target.closest('.ap-beeld');
        if (knop) {
            const img = knop.querySelector('img');
            zoom.querySelector('img').src = img.currentSrc || img.src;
            zoom.querySelector('img').alt = img.alt;
            zoomTerug = knop;
            zoom.hidden = false;
            zoomOpen = true;
            zoomBeeld = requestAnimationFrame(() => zoom.classList.add('is-open'));
            zoom.querySelector('button').focus({ preventScroll: true });
            return;
        }
        // Probeer het hier: sluit de pagina en ga naar het speelvak van deze app.
        const probeer = e.target.closest('[data-probeer]');
        if (probeer) {
            const doel = document.querySelector(probeer.dataset.probeer);
            sluitApp();
            window.setTimeout(() => {
                doel.scrollIntoView({ behavior: rustig() ? 'auto' : 'smooth', block: 'center' });
                const eerste = doel.querySelector('button, a[href]');
                if (eerste) eerste.focus({ preventScroll: true });
            }, rustig() ? 0 : 300);
        }
    });

    let openBeeld = 0;
    function openApp(kaart) {
        const app = APPS[kaart.dataset.app];
        if (!app) return;
        // Nog een swoosh die staat te wachten? Die hoort niet meer bij deze klik.
        window.clearTimeout(swooshTimer);
        swooshTimer = 0;
        if (typeof speelKlik === 'function') speelKlik();

        window.clearTimeout(sluitTimer);
        // Bij het sluiten gaat de focus terug naar de echte kaart, nooit naar een
        // onzichtbare kopie (die is verborgen voor schermlezers).
        focusTerug = kaart.classList.contains('is-kloon')
            ? kaarten.find((k) => k.dataset.app === kaart.dataset.app) || kaart
            : kaart;
        netGeopend = performance.now();
        pagina.classList.toggle('is-mysterie', !!app.mysterie);
        bouwInhoud(app);
        pagina.hidden = false;
        document.body.style.overflow = 'hidden';
        // Eerst tonen, dan in het volgende beeld de overgang laten lopen.
        cancelAnimationFrame(openBeeld);
        openBeeld = requestAnimationFrame(() => pagina.classList.add('is-open'));
        sluitKnop.focus();
    }

    function sluitApp() {
        if (pagina.hidden) return;
        cancelAnimationFrame(openBeeld); // net geopend? Dan niet alsnog openen
        pagina.classList.remove('is-open');
        document.body.style.overflow = '';

        stopFilm();
        stopReeks();
        sluitZoom();
        const klaar = () => {
            pagina.hidden = true;
            inhoud.innerHTML = '';
            pagina.classList.remove('is-mysterie');
        };
        if (rustig()) klaar();
        else sluitTimer = window.setTimeout(klaar, 260);

        if (focusTerug) {
            focusTerug.focus();
            focusTerug = null;
        }
    }

    sluitKnop.addEventListener('click', sluitApp);
    pagina.addEventListener('click', (e) => {
        if (e.target !== pagina) return;
        // Een tik die de subpagina net opende, mag hem niet meteen weer sluiten.
        if (performance.now() - netGeopend < 400) return;
        sluitApp();
    });

    document.addEventListener('keydown', (e) => {
        if (pagina.hidden) return;

        if (e.key === 'Escape') {
            if (zoomOpen) sluitZoom(); else sluitApp();
            return;
        }

        // Tab blijft binnen de subpagina, anders tab je achter de overlay.
        if (e.key === 'Tab') {
            // Staat een screenshot groot open, dan telt alleen de zoomlaag mee.
            const bak = zoomOpen ? zoom : pagina;
            const knoppen = [...bak.querySelectorAll('button, a[href]')].filter((el) => !el.disabled && el.offsetParent !== null);
            if (!knoppen.length) return;
            const nu = knoppen.indexOf(document.activeElement);
            const volgende = e.shiftKey
                ? (nu <= 0 ? knoppen.length - 1 : nu - 1)
                : (nu === -1 || nu === knoppen.length - 1 ? 0 : nu + 1);
            e.preventDefault();
            knoppen[volgende].focus();
        }
    });

    // Zet de rij meteen op de eerste echte kaart (na de kopieën links).
    spoor.scrollLeft = positieVan(alle[KOPIEEN]);
    zetActief(0);
})();

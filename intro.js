// intro.js — de intro bij elk bezoek.
// De bezoeker ziet "Portfolio" met de knop "Doorgaan". De gloedbollen op de
// achtergrond bewegen naar willekeurige plekken en de knoptekst verandert na
// een tijdje. Alleen een klik op de knop "Doorgaan" opent de intro: de ronde
// opening groeit vanuit het midden, het woord, de lijn en de knop verdwijnen
// en de naam in de hero komt letter voor letter tevoorschijn.
// De vormgeving en de animaties staan in style.css.

(() => {
    const html = document.documentElement;

    // Klikken op het logo speelt de intro opnieuw af (handig om te testen).
    // Staat hij op false, dan is het logo gewoon de link naar de bovenkant.
    const INTRO_KNOP = true;

    const intro = document.getElementById('intro');
    if (!intro) return;

    // Wie minder beweging wil, slaat de intro over. De head-script regelt dat al;
    // hier staan we stil, zodat er niets in de weg blijft staan.
    const minder = window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (minder) return;

    const knop = document.getElementById('intro-knop');
    const knopTekst = knop ? knop.querySelector('.intro-knop-tekst') : null;
    const gloed = Array.from(intro.querySelectorAll('.intro-gloed'));
    const pagina = [
        document.querySelector('.skip-link'),
        document.querySelector('.navbar'),
        document.querySelector('main'),
        document.querySelector('footer'),
    ].filter(Boolean);

    // De zinnen die de knoptekst na 15 seconden kan worden.
    const zinnen = [
        'Wanneer ga je klikken? 👀',
        'Ik wacht nog steeds...',
        'Hallooo?',
        'Vandaag nog?',
        'Spannend hoor...',
        'Klikken mag hè :)',
        'Ben je er nog?',
        'Niet verlegen zijn.',
        'Deze knop bijt niet.',
        'Kom op, doe het.',
        'Ik word niet jonger.',
        'Nog even twijfelen?',
        'Je bent dichtbij...',
        'Waarom zo moeilijk?',
        'Ik geloof in je.',
        'Gewoon klikken.',
        'Nog 3... 2... 1...',
        'Dit duurt lang zeg.',
        'Ik heb de hele dag.',
        'Oke, ik wacht wel.',
    ];
    const LAATSTE_ZIN = 'Nog 3... 2... 1...';

    let bezig = false;
    let timers = [];
    let breedteAnim = null;

    function stop() {
        timers.forEach(window.clearTimeout);
        timers = [];
    }

    // Willekeurig getal tussen min en max.
    function kies(min, max) {
        return min + Math.random() * (max - min);
    }

    // De pagina achter de intro is niet bedienbaar zolang de intro openstaat.
    function zetPaginaInert(aan) {
        pagina.forEach((el) => {
            el.inert = aan;
        });
    }

    // De gloedbollen schuiven steeds naar een nieuwe, willekeurige plek.
    // Elke bol heeft zijn eigen tempo, zodat er geen patroon in zit.
    function startGloed() {
        gloed.forEach((g, n) => {
            const paars = n === 0;
            function beweeg() {
                const x = paars ? kies(-6, 28) : kies(-28, 6);
                const y = paars ? kies(-30, 8) : kies(-8, 30);
                const s = kies(0.85, 1.3);
                g.style.setProperty('--gx', x.toFixed(1) + 'vw');
                g.style.setProperty('--gy', y.toFixed(1) + 'vh');
                g.style.setProperty('--gs', s.toFixed(3));
                g.style.setProperty('--gduur', Math.round(kies(5000, 9000)) + 'ms');
                timers.push(window.setTimeout(beweeg, Math.round(kies(4500, 8500))));
            }
            beweeg();
        });
    }

    // De knoptekst: eerst 15 seconden "Doorgaan", daarna elke 10 seconden een
    // zin. Elke zin komt één keer langs; "Nog 3... 2... 1..." is altijd de
    // laatste. Drie seconden daarna drukt de knop zichzelf in.
    // Staat de knop uit (bij het logo), dan zetten we de tekst alleen terug.
    function startZinnen(metWissel) {
        if (!knopTekst) return;
        if (breedteAnim) {
            breedteAnim.cancel();
            breedteAnim = null;
        }
        knop.style.width = '';
        knopTekst.classList.remove('is-wissel');
        knopTekst.textContent = 'Doorgaan';
        if (!metWissel) return;

        // Alle zinnen behalve de laatste in willekeurige volgorde.
        const rest = zinnen.filter((zin) => zin !== LAATSTE_ZIN);
        for (let i = rest.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [rest[i], rest[j]] = [rest[j], rest[i]];
        }
        const volgorde = rest.concat(LAATSTE_ZIN);
        let stap = 0;

        function wissel() {
            const zin = volgorde[stap];
            const isLaatste = zin === LAATSTE_ZIN;
            stap += 1;
            knopTekst.classList.add('is-wissel');
            timers.push(window.setTimeout(() => {
                const oud = knop.getBoundingClientRect().width;
                knopTekst.textContent = zin;
                knopTekst.classList.remove('is-wissel');
                const nieuw = knop.getBoundingClientRect().width;
                // De knop groeit of krimpt zacht mee met de nieuwe tekst.
                if (Math.abs(nieuw - oud) > 0.5 && knop.animate) {
                    if (breedteAnim) breedteAnim.cancel();
                    breedteAnim = knop.animate(
                        [{ width: oud + 'px' }, { width: nieuw + 'px' }],
                        { duration: 320, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
                    );
                    breedteAnim.onfinish = () => {
                        breedteAnim = null;
                    };
                }
                if (isLaatste) {
                    // "Nog 3... 2... 1...": na 3 seconden drukt de knop zichzelf in.
                    timers.push(window.setTimeout(open, 3000));
                }
            }, 180));
            if (!isLaatste) {
                timers.push(window.setTimeout(wissel, 10000));
            }
        }

        timers.push(window.setTimeout(wissel, 15000));
    }

    // De intro staat klaar: het woord, de lijn en de knop komen binnen.
    // replayen = true: spel via het logo. De knop blijft dan weg en de intro
    // speelt vanzelf af en gaat daarna open.
    function start(replayen) {
        stop();
        bezig = false;
        html.dataset.intro = '1';
        html.classList.add('naam-wacht');
        html.style.overflow = 'hidden'; // niet scrollen tijdens de intro
        intro.classList.remove('is-open');
        intro.classList.toggle('zonder-knop', !!replayen);
        intro.classList.add('is-dicht');
        void intro.offsetWidth; // de reset meteen doorvoeren
        intro.classList.remove('is-dicht');

        // De laad-animaties van de letters, lijn en knop opnieuw starten.
        intro.classList.add('geen-anim');
        void intro.offsetWidth;
        intro.classList.remove('geen-anim');

        zetPaginaInert(true);
        startGloed();
        startZinnen(!replayen);
        if (replayen) {
            // Via het logo: na de laadanimatie gaat de intro vanzelf open.
            timers.push(window.setTimeout(open, 2800));
        }
    }

    // De site moet klaar zijn voordat de intro opengaat, anders kijk je (vooral
    // op een telefoon met trage verbinding) naar een halflege pagina. Klaar is:
    // alles geladen wat bij het begin hoort (de rest laadt daarna, van boven
    // naar beneden) en de lettertypes staan klaar.
    let siteKlaar = false;
    let wachtOpSite = false;
    function markeerKlaar() {
        if (siteKlaar) return;
        siteKlaar = true;
        if (wachtOpSite) {
            wachtOpSite = false;
            knop.removeAttribute('aria-busy');
            open();
        }
    }
    const geladen = document.readyState === 'complete'
        ? Promise.resolve()
        : new Promise((klaar) => window.addEventListener('load', klaar, { once: true }));
    const letters = document.fonts && document.fonts.ready ? document.fonts.ready.catch(() => {}) : Promise.resolve();
    Promise.all([geladen, letters]).then(markeerKlaar);
    // Vangnet: na 12 seconden gaat hij toch open, ook als één bestand blijft hangen.
    window.setTimeout(markeerKlaar, 12000);

    // De klik op de knop: de ronde opening groeit en de naam in de hero begint
    // te bewegen.
    function open() {
        if (bezig || intro.classList.contains('is-open')) return;
        if (!siteKlaar) {
            // Nog niet klaar: de knop laat zien dat hij bezig is en gaat vanzelf
            // open zodra de site er staat.
            if (wachtOpSite) return;
            wachtOpSite = true;
            stop();
            if (knop) knop.setAttribute('aria-busy', 'true');
            if (knopTekst) {
                if (breedteAnim) { breedteAnim.cancel(); breedteAnim = null; }
                knop.style.width = '';
                knopTekst.classList.remove('is-wissel');
                knopTekst.textContent = 'Even laden...';
            }
            return;
        }
        bezig = true;
        stop();
        intro.classList.add('is-open');

        // De naam in de hero begint als de ronde opening bijna open is.
        timers.push(window.setTimeout(() => {
            html.classList.remove('naam-wacht');
        }, 520));

        timers.push(window.setTimeout(() => {
            html.removeAttribute('data-intro');
            intro.classList.remove('is-open');
            html.style.overflow = '';
            zetPaginaInert(false);
            bezig = false;
        }, 1200));
    }

    // Opnieuw: de intro komt terug via een klik op het logo, zonder knop.
    function replay() {
        start(true);
    }

    // Alleen de knop "Doorgaan" opent de intro; de rest van het vlak doet niets.
    if (knop) knop.addEventListener('click', open);

    if (INTRO_KNOP) {
        const logo = document.querySelector('.navbar .logo');
        if (logo) {
            logo.addEventListener('click', (e) => {
                e.preventDefault();
                replay();
            });
        }
    }

    // Terwijl de intro wacht op een klik, laadt de rest van de site alvast in de
    // achtergrond: alle plaatjes die anders pas laden als je erheen scrolt. Zo is
    // na "Doorgaan" alles er meteen. Een paar tegelijk, zodat de intro soepel blijft.
    // Met databesparing aan slaan we dit over.
    function laadAlvast() {
        const zuinig = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''));
        if (zuinig) return;
        const rij = Array.from(document.querySelectorAll('img[loading="lazy"]'));
        const volgende = () => {
            const img = rij.shift();
            if (!img) return;
            if (img.complete && img.naturalWidth) { volgende(); return; }
            img.addEventListener('load', volgende, { once: true });
            img.addEventListener('error', volgende, { once: true });
            img.loading = 'eager';
        };
        for (let i = 0; i < 4; i++) volgende();
    }
    if (document.readyState === 'complete') window.setTimeout(laadAlvast, 300);
    else window.addEventListener('load', () => window.setTimeout(laadAlvast, 300), { once: true });

    // Laat het vangnet in de head-script weten dat dit script draait.
    html.dataset.introActief = '1';

    if (html.dataset.intro === '1') start();
})();

// intro.js — de intro bij elk bezoek.
// De bezoeker ziet PORTFOLIO met de lopende lijn en klikt op
// "Klik om binnen te komen". Dan gaat de intro open: de ronde opening groeit
// vanuit het midden, het woord en de lijn verdwijnen en de naam in de hero
// komt letter voor letter tevoorschijn.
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
    const pagina = [
        document.querySelector('.skip-link'),
        document.querySelector('.navbar'),
        document.querySelector('main'),
        document.querySelector('footer'),
    ].filter(Boolean);

    let bezig = false;
    let timers = [];

    function stop() {
        timers.forEach(window.clearTimeout);
        timers = [];
    }

    // De pagina achter de intro is niet bedienbaar zolang de intro openstaat.
    function zetPaginaInert(aan) {
        pagina.forEach((el) => {
            el.inert = aan;
        });
    }

    // De intro staat klaar: het woord, de lijn en de hint komen binnen.
    function start() {
        stop();
        bezig = false;
        html.dataset.intro = '1';
        html.classList.add('naam-wacht');
        intro.classList.remove('is-open');
        intro.classList.add('is-dicht');
        void intro.offsetWidth; // de reset meteen doorvoeren
        intro.classList.remove('is-dicht');

        // De laad-animaties van de letters, lijn en hint opnieuw starten.
        intro.classList.add('geen-anim');
        void intro.offsetWidth;
        intro.classList.remove('geen-anim');

        zetPaginaInert(true);
    }

    // De klik: de ronde opening groeit en de naam in de hero begint te bewegen.
    function open() {
        if (bezig || intro.classList.contains('is-open')) return;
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
            zetPaginaInert(false);
            bezig = false;
        }, 1200));
    }

    // Opnieuw: de intro komt terug (bijvoorbeeld via een klik op het logo).
    function replay() {
        start();
        if (knop) knop.focus({ preventScroll: true });
    }

    if (knop) knop.addEventListener('click', open);
    intro.addEventListener('click', open);

    if (INTRO_KNOP) {
        const logo = document.querySelector('.navbar .logo');
        if (logo) {
            logo.addEventListener('click', (e) => {
                e.preventDefault();
                replay();
            });
        }
    }

    // Laat het vangnet in de head-script weten dat dit script draait.
    html.dataset.introActief = '1';

    if (html.dataset.intro === '1') start();
})();

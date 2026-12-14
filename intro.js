// intro.js — het vlak dat één keer bij het eerste bezoek over de pagina schuift.
// De tijdlijn zelf staat in style.css. Dit script doet vier dingen:
//   1. het onthoudt dat de intro gezien is,
//   2. het laat de naam in de hero beginnen op het moment dat het vlak weggaat,
//   3. een klik of een toets slaat de intro over,
//   4. zolang INTRO_KNOP aan staat, speelt een klik linksboven op je naam
//      (B.Lardinois) de intro opnieuw af, zodat je hem kunt bekijken en testen.

(() => {
    const html = document.documentElement;
    const SLEUTEL = 'intro-gezien';

    // Klikken op het logo speelt de intro opnieuw af (handig om te testen).
    // Staat hij op false, dan is het logo gewoon de link naar de bovenkant.
    const INTRO_KNOP = false;

    let intro = document.getElementById('intro');
    if (!intro) return;

    let bezig = false;
    let timers = [];

    function stop() {
        timers.forEach(window.clearTimeout);
        timers = [];
    }

    // De intro loopt: na 1,08 s begint de naam in de hero, na 1,7 s is het vlak weg.
    function start() {
        stop();
        bezig = true;
        // Meteen opslaan: wie tijdens de intro herlaadt, houdt hem niet eindeloos.
        try {
            localStorage.setItem(SLEUTEL, '1');
        } catch (e) {
            // Geen opslag (privémodus): dan komt de intro bij elk bezoek terug.
        }
        // Het gat opent in het midden, precies waar de naam in de hero staat.
        timers.push(window.setTimeout(() => html.classList.remove('naam-wacht'), 1150));
        timers.push(window.setTimeout(() => {
            bezig = false;
            html.removeAttribute('data-intro');
        }, 2160));
    }

    // Overslaan: eerst kort het vlak, pas daarna de pagina.
    function eindig() {
        if (!bezig) return;
        bezig = false;
        stop();
        html.classList.remove('naam-wacht');
        intro.classList.add('intro-snel');
        timers.push(window.setTimeout(() => html.removeAttribute('data-intro'), 220));
    }

    // Opnieuw: een kopie van het vlak, zodat alle letters weer bij nul beginnen.
    function replay() {
        intro.classList.remove('intro-snel');
        html.dataset.intro = '1';
        html.classList.add('naam-wacht');
        const nieuw = intro.cloneNode(true);
        intro.replaceWith(nieuw);
        intro = nieuw;
        start();
    }

    document.addEventListener('click', (e) => {
        if (bezig && e.target.closest('#intro')) eindig();
    });
    document.addEventListener('keydown', () => {
        if (bezig) eindig();
    });

    if (INTRO_KNOP) {
        const logo = document.querySelector('.navbar .logo');
        if (logo) {
            logo.addEventListener('click', (e) => {
                e.preventDefault();
                replay();
            });
        }
    }

    if (html.dataset.intro === '1') start();
})();

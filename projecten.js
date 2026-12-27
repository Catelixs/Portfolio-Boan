// ═══════════════════════════════════════════
// Uitgelichte projecten: het podium
// ═══════════════════════════════════════════
// Eén groot beeld met daaronder drie projecten. De foto's vloeien in elkaar over
// en zoomen langzaam uit. Het openen van de foto's zelf staat in script.js.
(() => {
    const html = document.documentElement;
    const stil = () => html.classList.contains('is-idle') || html.classList.contains('is-stil') || matchMedia('(prefers-reduced-motion: reduce)').matches;
    // Podium: loopt rustig zelf door, ook nadat de bezoeker een project koos.
    const podium = document.querySelector('.podium');
    if (!podium) return;
    const slides = [...podium.children];
    const keuzes = [...document.querySelectorAll('.keuze')];
    const gloed = [...document.querySelectorAll('.podium-gloed img')];
    const VLOEI = 1800;  // zo lang duurt het overvloeien
    const FOTO = 5000 + VLOEI;   // 5 seconden helemaal in beeld, plus het overvloeien
    const verder = slides.map((s, i) => (i ? 0 : 1));   // met welke foto een project de volgende ronde begint
    const reeksen = slides.map((s) => [...s.querySelectorAll('.project-fotos img')]);
    // Na twee foto's komt het volgende project. Zonder fotoreeks (posters, apps) 9 seconden.
    const DUUR = reeksen.map((r) => (r.length > 1 ? FOTO * 2 : 9000));
    const lichtbak = document.getElementById('lightbox');
    let nu = 0, zien = false, tijd = 0, laatst = 0;
    let foto = 0, fotoTijd = 0;
    // Ease in-out: begint zacht tijdens het invloeien en komt zacht tot rust
    // terwijl de volgende foto eroverheen vloeit.
    const zoom = (img, van = 1.14) => {
        img.getAnimations().forEach((a) => a.cancel());
        if (!stil()) img.animate([{ scale: van }, { scale: 1 }], { duration: FOTO + VLOEI, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'both' });
    };
    // Buiten beeld staat het zoomen op pauze en gaat het daarna verder waar het was.
    const zoomPauze = (uit) => (reeksen[nu][foto]?.getAnimations() || []).forEach((an) => {
        if (uit) an.pause();
        else if (an.playState === 'paused') an.play();
    });
    if (reeksen[0][0]) zoom(reeksen[0][0]);
    zoomPauze(true);
    // Haalt de volgende foto's alvast op en pakt ze uit, zodat het wisselen niet hapert.
    const maakKlaar = () => {
        const v = (nu + 1) % slides.length;
        [reeksen[nu][verder[nu]], reeksen[v][verder[v]], ...slides[v].querySelectorAll('.project-posters img, .app-ramen img')].forEach((f) => {
            if (!f) return;
            f.loading = 'eager';
            f.decode().catch(() => { /* dan laadt hij gewoon later */ });
        });
    };
    const toonFoto = (k, vloei) => {
        const reeks = reeksen[nu];
        const oud = reeks[foto];
        foto = k;
        verder[nu] = (k + 1) % (reeks.length || 1);
        setTimeout(maakKlaar, VLOEI + 200);
        fotoTijd = 0;
        gloed.forEach((a) => a.classList.toggle('actief', a.dataset.plek === `${nu}-${k}`));
        if (!reeks.length) return;
        reeks.forEach((f, n) => { f.classList.toggle('aan', n === k); f.classList.toggle('oud', !!vloei && f === oud && n !== k); });
        zoom(reeks[k], vloei ? 1.14 : 1.06);   // bij een nieuw project extra rustig
        if (vloei) reeks[k].animate([{ opacity: 0 }, { opacity: 1 }], { duration: VLOEI, easing: 'ease-in-out' });
        reeks[k].parentElement.dataset.foto = reeks[k].dataset.naam;
    };
    const toon = (i) => {
        const vorige = slides[nu];
        nu = (i + slides.length) % slides.length;
        // Het nieuwe project vloeit over het vorige heen. Dat blijft eronder staan,
        // zodat het beeld onderweg niet donker wordt.
        slides.forEach((s) => s.classList.toggle('vorig', s === vorige && s !== slides[nu]));
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
            slides[nu].animate([{ opacity: 0 }, { opacity: 1 }], { duration: VLOEI, easing: 'ease-in-out' })
                .onfinish = () => vorige.classList.remove('vorig');
        } else vorige.classList.remove('vorig');
        tijd = 0;
        [slides, keuzes].forEach((l) => l.forEach((x, k) => x.classList.toggle('actief', k === nu)));
        keuzes.forEach((t, k) => { t.setAttribute('aria-pressed', k === nu); balk(k, 0); });
        toonFoto(verder[nu]);
    };
    const balk = (i, x) => { keuzes[i].querySelector('.keuze-balk').style.transform = `scaleX(${x})`; };
    // Kiest de bezoeker zelf, dan begint dat project opnieuw en loopt het daarna gewoon door.
    // Het balkje stopt niet meer als de muis erop staat: dat voelde alsof het vastliep.
    // Alleen met het toetsenbord in het podium (en bij een open foto) wacht het.
    const kiesZelf = (i) => { if (i === nu) { tijd = 0; balk(nu, 0); } else toon(i); };
    keuzes.forEach((t, i) => t.addEventListener('click', () => kiesZelf(i)));
    const wacht = () => { const a = document.activeElement; if (!podium.contains(a)) return false; try { return a.matches(':focus-visible'); } catch { return false; } };
    let x0 = 0, y0 = 0;
    podium.addEventListener('touchstart', (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
    podium.addEventListener('touchend', (e) => {
        const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) kiesZelf(nu + (dx < 0 ? 1 : -1));
    }, { passive: true });
    let ronde = 0;   // zo loopt er altijd maar één lus tegelijk
    const start = (r) => requestAnimationFrame((t) => { laatst = t; loop(t, r); });
    const loop = (t, r) => {
        if (!zien || r !== ronde) return;
        const dt = Math.min(60, t - laatst);
        laatst = t;
        // In rust hoeft er niets getekend te worden: dan alleen af en toe kijken.
        if (stil()) { setTimeout(() => start(r), 400); return; }
        if (!lichtbak.classList.contains('active')) {
            const pauze = wacht();
            if (!pauze) {
                tijd += dt;
                if (tijd >= DUUR[nu]) toon(nu + 1);
                else balk(nu, tijd / DUUR[nu]);
            }
            const reeks = reeksen[nu];
            const volgende = (foto + 1) % (reeks.length || 1);
            fotoTijd += dt;
            if (reeks.length > 1 && fotoTijd >= FOTO && reeks[volgende].complete && !(!pauze && DUUR[nu] - tijd < 1500)) toonFoto(volgende, true);
        }
        requestAnimationFrame((n) => loop(n, r));
    };
    new IntersectionObserver(([m]) => {
        const was = zien;
        zien = m.isIntersecting;
        zoomPauze(!zien);
        if (zien && !was) setTimeout(maakKlaar, 600);
        if (zien && !was) start(++ronde);
    }, { threshold: 0.35 }).observe(podium);
})();

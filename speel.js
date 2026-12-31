(() => {
    const html = document.documentElement;
    const weinig = matchMedia('(prefers-reduced-motion: reduce)');
    const stil = () => html.classList.contains('is-idle') || html.classList.contains('is-stil');
    const kies = (knoppen, knop) => knoppen.forEach((k) => k.setAttribute('aria-pressed', k === knop));
    const laad = (src) => { const i = new Image(); i.src = src; return i; };

    // De subpagina van een app openen we via de bestaande kaart (die staat verborgen).
    // Bij het sluiten gaat de focus terug naar de knop waar je vandaan kwam.
    const pagina = document.getElementById('app-pagina');
    let opener = null;
    document.querySelectorAll('[data-open]').forEach((k) => k.addEventListener('click', () => {
        opener = k;
        document.querySelector(`.app-kaart:not(.is-kloon)[data-app="${k.dataset.open}"]`).click();
    }));
    new MutationObserver(() => {
        if (!opener || pagina.classList.contains('is-open') || !pagina.hidden) return;
        opener.focus({ preventScroll: true });
        opener = null;
    }).observe(pagina, { attributes: true, attributeFilter: ['hidden'] });

    // ── Curviko: cursor, trail en vriendje ─────
    // [vak in pixels, beeldjes per stemming, beeldjes per seconde] uit de app zelf
    const T = [[8, 16, 12], [14.3, 5, 4.5]];
    const BUDDY = {
        ghost: { vak: 160, b: T[0], f: T[1], maat: 104, vliegt: .3 }, cat: { vak: 160, b: T[0], f: T[1], maat: 104 }, dog: { vak: 160, b: T[0], f: T[1], maat: 104 },
        robot: { vak: 160, b: T[0], f: T[1], maat: 104 }, ship: { vak: 160, b: T[0], f: T[1], maat: 108, vliegt: .9 },
        duck: { vak: 24, b: [10, 24, 1], f: [14, 9, 4], maat: 96 }, axolotl: { vak: 50, b: [4, 4, 1], f: [8, 5, 4], maat: 125 },
        penguin: { vak: 34, b: [4, 4, 1], f: [8, 5, 4], maat: 102 }, dragon: { vak: 62, b: [4, 4, 1], f: [8, 5, 4], maat: 124 }, starbear: { vak: 38, b: [4, 4, 1], f: [8, 5, 4], maat: 114 },
    };
    const CURSOR = {
        galaxy: { a: [157, 140, 255], b: [255, 122, 224], soort: 'ster', maat: 58 }, curviko: { a: [124, 92, 255], b: [33, 212, 253], soort: 'lint', dik: 15, maat: 52 },
        neon: { a: [0, 255, 198], b: [0, 179, 255], soort: 'lint', dik: 8, maat: 52 }, zonsondergang: { a: [255, 179, 71], b: [255, 61, 119], soort: 'stip', maat: 52 },
        snoep: { a: [255, 138, 198], b: [255, 61, 139], soort: 'glans', maat: 52 }, regenboog: { regenboog: true, a: [255, 55, 95], b: [255, 55, 95], soort: 'lint', dik: 19, maat: 52 },
    };
    const kaart = document.querySelector('.speel-curviko');
    const veld = kaart.querySelector('.veld');
    const c = veld.getContext('2d');
    const buddyKnoppen = [...kaart.querySelectorAll('[data-buddy]')], cursorKnoppen = [...kaart.querySelectorAll('[data-cursor]')];
    const plaat = {}, pijl = {};
    Object.keys(BUDDY).forEach((k) => { plaat[k] = laad(`assets/apps/speel/buddy-${k}.png`); });
    Object.keys(CURSOR).forEach((k) => { pijl[k] = laad(`assets/apps/speel/cursor-${k}.png`); });
    // Op de knop staat het eerste zittende beeldje.
    buddyKnoppen.forEach((k) => {
        const naam = k.dataset.buddy, v = BUDDY[naam].vak, ctx = k.firstElementChild.getContext('2d');
        plaat[naam].decode().then(() => { ctx.imageSmoothingEnabled = v === 160; ctx.drawImage(plaat[naam], 0, v, v, v, 0, 0, 96, 96); });
    });

    let B = 0, H = 0, buddy = 'ghost', cursor = 'galaxy', zien = false, bezig = 0, laatst = 0, klok = 0;
    let binnen = false, opKnop = false, laatsteInvoer = -1e9, rest = 0;
    const p = { x: 0, y: 0 }, doel = { x: 0, y: 0 };
    const d = { x: 0, y: 0, vx: 0, vy: 0, loopt: false, links: false, stem: 1, beeld: 0, stilSinds: 0, sprong: 0 };
    let spoor = [], deeltjes = [];
    const maat = () => {
        const r = veld.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1), eerst = !B;
        B = r.width; H = r.height;
        const tekst = kaart.querySelector('.speel-tekst');
        leegBoven = tekst.offsetTop + tekst.offsetHeight; leegOnder = kaart.querySelector('.speel-balk').offsetTop;
        veld.width = B * dpr; veld.height = H * dpr;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (eerst) { const q = zwerf(0); Object.assign(p, q); Object.assign(doel, q); d.x = q.x - 120; d.y = q.y + (smal() ? 0 : 30); }
        if (!bezig) teken();
    };
    // Raakt niemand het vak aan, dan maakt de cursor zelf een rustig rondje.
    // Op een telefoon blijft hij in het lege stuk tussen de tekst en de knoppen.
    const smal = () => B < 760;
    let leegBoven = 0, leegOnder = 0;
    const zwerf = (t) => smal()
        ? { x: B * (.5 + .22 * Math.sin(t * .7)), y: (leegBoven + leegOnder) / 2 + Math.max(0, (leegOnder - leegBoven) / 2 - 60) * Math.sin(t * 1.4) }
        : { x: B * (.69 + .2 * Math.sin(t * .62)), y: H * (.36 + .19 * Math.sin(t * 1.24)) };
    const kleur = (t, a, h) => {
        const k = CURSOR[cursor];
        if (k.regenboog) return `hsla(${h}, 95%, 62%, ${a})`;
        return `rgba(${k.a.map((v, i) => Math.round(v + (k.b[i] - v) * t)).join()},${a})`;
    };
    const ster = (x, y, r, punten, draai) => {
        c.beginPath();
        for (let i = 0; i < punten * 2; i++) { const h = draai + i * Math.PI / punten, s = i % 2 ? r * (punten === 4 ? .3 : .48) : r; c.lineTo(x + Math.cos(h) * s, y + Math.sin(h) * s); }
        c.closePath(); c.fill();
    };
    const strooi = (x, y, vx, vy, leef, r) => deeltjes.push({ x, y, vx, vy, leef, oud: 0, r, draai: Math.random() * 6, h: klok * 140 % 360 });

    const stap = (dt) => {
        klok += dt;
        const vrij = !binnen && klok - laatsteInvoer > 1.6 && !weinig.matches;
        if (vrij) { Object.assign(doel, zwerf(klok)); }
        const k = 1 - Math.exp(-dt * (vrij ? 3.2 : 40)), ox = p.x, oy = p.y;
        p.x += (doel.x - p.x) * k; p.y += (doel.y - p.y) * k;
        const weg = Math.hypot(p.x - ox, p.y - oy), s = CURSOR[cursor];
        if (s.soort === 'lint') { if (weg > .3) spoor.push({ x: p.x, y: p.y, t: klok }); } else {
            rest += weg;
            const om = s.soort === 'stip' ? 13 : 15;
            while (rest > om) {
                rest -= om;
                const u = weg ? rest / weg : 0, w = s.soort === 'stip' ? 0 : 9;
                strooi(p.x - (p.x - ox) * u + (Math.random() - .5) * w, p.y - (p.y - oy) * u + (Math.random() - .5) * w, (Math.random() - .5) * 16, s.soort === 'stip' ? 0 : 14, .75, s.soort === 'stip' ? 6.5 : 5 + Math.random() * 5);
            }
        }
        spoor = spoor.filter((q) => klok - q.t < .55);
        deeltjes = deeltjes.filter((q) => (q.oud += dt) < q.leef);
        deeltjes.forEach((q) => { q.x += q.vx * dt; q.y += q.vy * dt; q.draai += dt * 1.5; });

        // Zo loopt het vriendje ook in de app: opstaan bij echte afstand, afremmen bij aankomst.
        const b = BUDDY[buddy], dx = p.x - d.x, dy = p.y - d.y, ver = Math.hypot(dx, dy), stop = 34 + b.maat * .5;
        if (!d.loopt && ver > stop + 14) d.loopt = true;
        if (d.loopt && ver <= stop + 1) { d.loopt = false; d.stilSinds = klok; }
        const tempo = d.loopt ? Math.min(Math.max((ver - stop) * 4, 40), 800) : 0, g = 1 - Math.exp(-dt * 10);
        d.vx += ((ver ? dx / ver * tempo : 0) - d.vx) * g; d.vy += ((ver ? dy / ver * tempo : 0) - d.vy) * g;
        d.x += d.vx * dt; d.y += d.vy * dt;
        d.x = Math.max(b.maat * .45, Math.min(B - b.maat * .45, d.x)); // nooit half buiten het vak
        if (Math.abs(d.vx) > 25) d.links = d.vx < 0;
        d.sprong = Math.max(0, d.sprong - dt * 2.4);
        const stem = d.loopt ? 0 : klok - d.stilSinds > 6 ? 2 : 1;
        if (stem !== d.stem) { d.stem = stem; d.beeld = 0; }
        d.beeld = (d.beeld + dt * b.f[stem]) % b.b[stem];
    };

    const teken = () => {
        c.clearRect(0, 0, B, H);
        const s = CURSOR[cursor];
        if (s.soort === 'lint' && spoor.length > 2) {
            c.lineCap = 'round';
            for (let i = 1; i < spoor.length - 1; i++) {
                const v = spoor[i - 1], q = spoor[i], n = spoor[i + 1], leeft = 1 - (klok - q.t) / .55;
                c.strokeStyle = kleur(1 - leeft, leeft * .9, (q.t * 260) % 360); c.lineWidth = Math.max(.5, s.dik * leeft);
                c.beginPath(); c.moveTo((v.x + q.x) / 2, (v.y + q.y) / 2); c.quadraticCurveTo(q.x, q.y, (q.x + n.x) / 2, (q.y + n.y) / 2); c.stroke();
            }
        }
        deeltjes.forEach((q) => {
            const t = q.oud / q.leef, r = q.r * (1 - t * .7);
            c.fillStyle = kleur(t, 1 - t, q.h);
            if (s.soort === 'ster') ster(q.x, q.y, r * 1.25, 5, q.draai);
            else if (s.soort === 'glans') ster(q.x, q.y, r * 1.5, 4, 0);
            else { c.beginPath(); c.arc(q.x, q.y, r, 0, 7); c.fill(); }
        });
        const b = BUDDY[buddy], img = plaat[buddy];
        if (img.complete && img.naturalWidth) {
            c.save();
            c.translate(d.x, d.y - Math.sin(d.sprong * Math.PI) * 26);
            if (b.vliegt && d.loopt) { const v = Math.hypot(d.vx, d.vy); c.rotate((d.links ? -1 : 1) * Math.atan2(d.vy, Math.max(Math.abs(d.vx), 1)) * b.vliegt * Math.min(v / 200, 1)); }
            if (d.links) c.scale(-1, 1);
            c.imageSmoothingEnabled = b.vak === 160;
            c.drawImage(img, Math.floor(d.beeld) * b.vak, d.stem * b.vak, b.vak, b.vak, -b.maat / 2, -b.maat / 2, b.maat, b.maat);
            c.restore();
            c.imageSmoothingEnabled = true;
        }
        const pl = pijl[cursor];
        if (!opKnop && pl.complete && pl.naturalWidth) c.drawImage(pl, p.x - s.maat * .21, p.y - s.maat * .116, s.maat, s.maat);
    };
    const lus = (t) => {
        bezig = 0;
        if (!zien || stil()) return;
        stap(Math.min(.05, (t - laatst) / 1000)); laatst = t;
        teken();
        bezig = requestAnimationFrame(lus);
    };
    const start = () => { if (!bezig && zien && !stil()) { laatst = performance.now(); bezig = requestAnimationFrame(lus); } };

    const wijs = (e) => {
        const r = veld.getBoundingClientRect();
        opKnop = e.pointerType === 'mouse' && !!e.target.closest('button, .speel-balk');
        html.classList.toggle('in-speelveld', e.pointerType === 'mouse' && !opKnop);
        // Boven de knoppen blijft het vriendje erboven wachten.
        doel.x = e.clientX - r.left; doel.y = Math.min(e.clientY - r.top, kaart.querySelector('.speel-balk').offsetTop - 20);
        binnen = true; laatsteInvoer = klok;
    };
    const weg = () => { binnen = false; opKnop = false; laatsteInvoer = klok; html.classList.remove('in-speelveld'); };
    kaart.addEventListener('pointermove', wijs, { passive: true });
    kaart.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        wijs(e);
        for (let i = 0; i < 16; i++) { const h = i / 16 * Math.PI * 2, v = 90 + Math.random() * 90; strooi(doel.x, doel.y, Math.cos(h) * v, Math.sin(h) * v, .8, 6 + Math.random() * 5); }
        d.sprong = 1;
    }, { passive: true });
    kaart.addEventListener('pointerleave', weg);
    kaart.addEventListener('pointercancel', weg);
    kaart.addEventListener('pointerup', (e) => { if (e.pointerType !== 'mouse') weg(); });

    const zetBuddy = (k) => { buddy = k.dataset.buddy; d.beeld = 0; d.sprong = 1; d.stilSinds = klok; kies(buddyKnoppen, k); if (!bezig) teken(); };
    const zetCursor = (k) => { cursor = k.dataset.cursor; spoor = []; deeltjes = []; kies(cursorKnoppen, k); if (!bezig) teken(); };
    buddyKnoppen.forEach((k) => k.addEventListener('click', () => zetBuddy(k)));
    cursorKnoppen.forEach((k) => k.addEventListener('click', () => zetCursor(k)));
    const ander = (l) => { const o = l.filter((k) => k.getAttribute('aria-pressed') !== 'true'); return o[Math.floor(Math.random() * o.length)]; };
    kaart.querySelector('.verras').addEventListener('click', () => {
        const a = ander(buddyKnoppen), b = ander(cursorKnoppen);
        zetBuddy(a); zetCursor(b);
        [a, b].forEach((k) => { const r = k.parentElement; r.scrollTo({ left: k.offsetLeft - r.offsetLeft - r.clientWidth / 2 + 24, behavior: 'smooth' }); });
    });
    if ('ResizeObserver' in window) new ResizeObserver(maat).observe(veld);
    else window.addEventListener('resize', maat);
    new IntersectionObserver(([m]) => { zien = m.isIntersecting; if (zien) start(); else weg(); }).observe(kaart);

    // ── Velieko: wallpapers met een klok in het landschap ──────────
    const vel = document.querySelector('.speel-velieko'), scherm = vel.querySelector('.mac-scherm');
    // De video zelf staat niet op de pagina: we tekenen hem op een canvas. Zo plakken
    // browsers als Opera er geen eigen knoppen overheen.
    const doek = scherm.querySelector('.mac-film');
    // Het doek pas aanmaken bij het eerste beeld: tot dan zie je het stille beeld
    // eronder. (Een ondoorzichtig doek dat te vroeg klaarstaat, blijft op een iPhone
    // zwart als de video niet mag spelen, bijvoorbeeld met energiebesparing aan.)
    let film = null;
    const video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'none' });
    let tekent = false;
    // Samen met Widiko tekent dezelfde film ook in het Widiko-vak: één video, twee doeken.
    let widPen = null, widKijkt = () => false;
    const volgend = (f) => (video.requestVideoFrameCallback ? video.requestVideoFrameCallback(f) : requestAnimationFrame(f));
    const beeldje = () => {
        if (video.readyState > 1) {
            if (!film) film = doek.getContext('2d', { alpha: false });
            if (film) film.drawImage(video, 0, 0, doek.width, doek.height);
            if (widPen) widPen.drawImage(video, 0, 0, widPen.canvas.width, widPen.canvas.height);
        }
        if (video.paused) { tekent = false; return; }
        volgend(beeldje);
    };
    video.addEventListener('playing', () => { if (!tekent) { tekent = true; beeldje(); } koppel.film(); });
    video.addEventListener('timeupdate', () => koppel.film());
    const over = scherm.querySelector('.mac-over');
    const wps = [...vel.querySelectorAll('[data-wp]')], achter = vel.querySelector('.schakel');
    // Waar de klok het mooist staat, en waar een masker bij hoort (gemaakt met de luchtzoeker van Velieko).
    const plek = { matterhorn: [.5, .555], melkweg: [.5, .64], sneeuwberg: [.6, .37], 'sunrise-lake': [.56, .27, '#1d1535'] };
    const WP = {};
    Object.entries(plek).forEach(([k, [x, y, kleur = '#ffffff']]) => { WP[k] = { x, y, kleur, beeld: `assets/apps/speel/${k}.jpg`, film: `assets/apps/speel/${k}.mp4`, masker: `assets/apps/speel/masker-${k}.webp?6` }; });
    let zelfKleur = false, zetKleur;
    // Werkt samen met Widiko: Velieko is de baas over de klok, Widiko volgt via deze haken.
    const koppel = { positie() {}, uiterlijk() {}, wpStart() {}, wpKlaar() {}, losgelaten() {}, film() {} };
    let velZien = false, nu = WP.matterhorn, doelWp = nu, beurt = 0, wachtFilm = false;

    const speel = () => {
        if ((velZien || widKijkt()) && !stil() && !weinig.matches && !html.classList.contains('is-zuinig')) {
            if (wachtFilm || !video.src) { video.src = nu.film; wachtFilm = false; }
            video.play().catch(() => { /* dan blijft het stilstaande beeld */ });
        } else video.pause();
    };
    const zetKlok = (x, y) => {
        scherm.style.setProperty('--kx', Math.min(.96, Math.max(.04, x)).toFixed(4));
        scherm.style.setProperty('--ky', Math.min(.95, Math.max(.08, y)).toFixed(4));
        koppel.positie();
    };
    const zetMasker = () => {
        scherm.style.setProperty('--masker', achter.getAttribute('aria-checked') === 'true' ? `url("${new URL(nu.masker, location.href)}")` : 'none');
    };
    const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
    // De klok dooft, het nieuwe beeld vloeit eroverheen, en dan komt de klok terug.
    const toon = async (w) => {
        const mijn = ++beurt;
        doelWp = w;
        scherm.classList.add('klok-weg');
        koppel.wpStart(w);
        const nieuw = new Image();
        nieuw.src = w.beeld;
        const m = laad(w.masker);
        await Promise.allSettled([nieuw.decode(), m.decode(), wacht(250)]);
        if (mijn !== beurt) return;
        over.getAnimations().forEach((a) => a.cancel());
        over.src = w.beeld;
        await over.decode().catch(() => {});
        if (mijn !== beurt) return;
        await over.animate([{ opacity: 0 }, { opacity: 1 }], { duration: weinig.matches ? 1 : 700, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
        if (mijn !== beurt) return;
        nu = w;
        zetKlok(w.x, w.y); zetMasker();
        if (!zelfKleur) zetKleur(w.kleur);
        scherm.classList.remove('klok-weg');
        koppel.wpKlaar();
        video.pause();
        wachtFilm = true;
        if (weinig.matches) return; // dan blijft het een stilstaand beeld
        video.addEventListener('timeupdate', () => { if (mijn === beurt) over.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, fill: 'forwards' }); }, { once: true });
        speel();
    };
    wps.forEach((k) => k.addEventListener('click', () => {
        if (WP[k.dataset.wp] === doelWp) return;
        kies(wps, k);
        toon(WP[k.dataset.wp]);
    }));

    // De klok zelf
    const tijden = scherm.querySelectorAll('.k-tijd'), datums = scherm.querySelectorAll('.k-datum');
    const klokken = [...vel.querySelectorAll('[data-klok]')], kleuren = [...vel.querySelectorAll('[data-kleur]')];
    let klokSoort = 'digitaal', stond = '';
    const UREN = ['twaalf', 'één', 'twee', 'drie', 'vier', 'vijf', 'zes', 'zeven', 'acht', 'negen', 'tien', 'elf'];
    const DELEN = ['', 'vijf over', 'tien over', 'kwart over', 'tien voor half', 'vijf voor half', 'half', 'vijf over half', 'tien over half', 'kwart voor', 'tien voor', 'vijf voor'];
    const inWoorden = (u, m) => {
        const s = Math.floor((m + 2) / 5), d = s % 12, naam = UREN[(u + (s === 12 || d >= 4 ? 1 : 0)) % 12];
        const [a, b] = d ? [DELEN[d], naam] : [naam, 'uur'];
        return [a[0].toUpperCase() + a.slice(1), b];
    };
    const streep = (hoek, van, tot, dik) => { const h = hoek * 2 * Math.PI, x = Math.sin(h), y = -Math.cos(h); return `<line x1="${(x * van).toFixed(2)}" y1="${(y * van).toFixed(2)}" x2="${(x * tot).toFixed(2)}" y2="${(y * tot).toFixed(2)}" stroke-width="${dik}"/>`; };
    const tijd = () => {
        const n = new Date(), u = n.getHours(), m = n.getMinutes(), t = `${String(u).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
        if (stond === t + klokSoort) return;
        stond = t + klokSoort;
        const regels = (r) => r.map((x) => `<span>${x}</span>`).join('');
        const html2 = klokSoort === 'onder' ? regels(t.split(':')) : klokSoort === 'woorden' ? regels(inWoorden(u, m))
            : klokSoort === 'wijzers' ? `<svg viewBox="-50 -50 100 100" role="img" aria-label="${t}">${Array.from({ length: 12 }, (_, i) => streep(i / 12, i % 3 ? 44.5 : 41, 48, i % 3 ? 1.6 : 2.5)).join('')}${streep((u % 12 + m / 60) / 12, 0, 23.5, 4.6)}${streep(m / 60, 0, 39, 3.3)}<circle r="2.6" fill="currentColor"/></svg>` : t;
        tijden.forEach((x) => { x.innerHTML = html2; });
        const datum = n.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
        datums.forEach((x) => { x.textContent = datum; });
        scherm.dataset.klok = klokSoort;
        scherm.querySelectorAll('.klok-laag, .klok-voor').forEach((x) => { x.hidden = klokSoort === 'uit'; });
        scherm.querySelector('time').textContent = t;
        koppel.uiterlijk();
    };
    tijd(); setInterval(tijd, 5000);
    klokken.forEach((k) => k.addEventListener('click', () => { klokSoort = k.dataset.klok; kies(klokken, k); tijd(); }));
    // Zolang de bezoeker zelf nog niets koos, past de kleur zich aan de wallpaper aan.
    zetKleur = (kleur) => {
        scherm.style.setProperty('--kk', kleur);
        scherm.classList.toggle('klok-donker', kleur === '#1d1535');
        kies(kleuren, kleuren.find((k) => k.dataset.kleur === kleur));
        koppel.uiterlijk();
    };
    kleuren.forEach((k) => k.addEventListener('click', () => { zelfKleur = true; zetKleur(k.dataset.kleur); }));
    achter.addEventListener('click', () => { achter.setAttribute('aria-checked', achter.getAttribute('aria-checked') !== 'true'); zetMasker(); koppel.uiterlijk(); });

    // Slepen
    const klokje = scherm.querySelector('.klok-laag .klok');
    let pakt = null;
    klokje.addEventListener('pointerdown', (e) => {
        const r = scherm.getBoundingClientRect(), k = klokje.getBoundingClientRect();
        pakt = { dx: e.clientX - (k.left + k.width / 2), dy: e.clientY - (k.top + k.height / 2), r };
        try { klokje.setPointerCapture(e.pointerId); } catch { /* oude browser */ }
        e.preventDefault();
    });
    klokje.addEventListener('pointermove', (e) => { if (pakt) zetKlok((e.clientX - pakt.dx - pakt.r.left) / pakt.r.width, (e.clientY - pakt.dy - pakt.r.top) / pakt.r.height); });
    ['pointerup', 'pointercancel'].forEach((s) => klokje.addEventListener(s, () => { if (pakt) koppel.losgelaten(); pakt = null; }));

    zetKlok(nu.x, nu.y); zetMasker(); zetKleur(nu.kleur);
    const wpSleutel = (w) => Object.keys(WP).find((k) => WP[k] === w);
    new IntersectionObserver(([m]) => { velZien = m.isIntersecting; speel(); }, { threshold: .2 }).observe(vel);
    new MutationObserver(() => { speel(); start(); }).observe(html, { attributes: true, attributeFilter: ['class'] });

    // ── Widiko: zelf widgets op een bureaublad zetten ──────────
    const wid = document.querySelector('.speel-widiko');
    if (wid) {
        const wsch = wid.querySelector('.wid-scherm'), wpBeeld = wsch.querySelector('.wid-wp');
        const lagen = { achter: wsch.querySelector('.wid-achter'), voor: wsch.querySelector('.wid-voor') };
        const aanUit = [...wid.querySelectorAll('[data-widget]')], stijlen = [...wid.querySelectorAll('[data-stijl]')].filter((k) => k.tagName === 'BUTTON');
        const themas = [...wid.querySelectorAll('[data-thema]')].filter((k) => k.tagName === 'BUTTON'), wwps = [...wid.querySelectorAll('[data-wwp]')];
        const diep = wid.querySelector('.schakel:not(.samen)'), diepTekst = diep.querySelector('span');
        const samenKnop = wid.querySelector('.schakel.samen'), balkNaam = wsch.querySelector('.mac-balk b');
        // samen = de schakelaar; gekoppeld = de klok in beeld is echt die van Velieko (na het vervagen).
        let samen = false, gekoppeld = false, samenBeurt = 0;
        const NAAM = { klok: 'Klok', kalender: 'Kalender', systeem: 'Systeem', weer: 'Weer', notitie: 'Notitie', aftellen: 'Aftellen' };
        // Beginplek per widget; de klok staat per wallpaper op de mooiste plek achter de bergen.
        const BEGIN = { kalender: [.13, .3], systeem: [.79, .83], weer: [.87, .2], notitie: [.17, .82], aftellen: [.5, .86] };
        const KLOK = { matterhorn: [.5, .56, '#fff'], melkweg: [.5, .6, '#fff'], sneeuwberg: [.64, .3, '#fff'], 'sunrise-lake': [.56, .25, '#1d1535'] };
        let wpNu = 'matterhorn';
        const el = {};
        const zet = (w, x, y) => { el[w].style.setProperty('--x', Math.min(.95, Math.max(.05, x)).toFixed(4)); el[w].style.setProperty('--y', Math.min(.94, Math.max(.1, y)).toFixed(4)); };
        const MAANDEN = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
        const kalender = () => {
            const d = new Date(), j = d.getFullYear(), m = d.getMonth(), eerste = (new Date(j, m, 1).getDay() + 6) % 7, dagen = new Date(j, m + 1, 0).getDate();
            let r = ['M', 'D', 'W', 'D', 'V', 'Z', 'Z'].map((x) => `<i>${x}</i>`).join('') + '<span></span>'.repeat(eerste);
            for (let n = 1; n <= dagen; n++) r += n === d.getDate() ? `<span class="wk-nu">${n}</span>` : `<span>${n}</span>`;
            return `<b>${MAANDEN[m][0].toUpperCase() + MAANDEN[m].slice(1)}</b><div class="wk-rooster">${r}</div>`;
        };
        const ring = (naam) => `<div class="wr"><svg viewBox="0 0 100 100"><circle class="wr-spoor" cx="50" cy="50" r="42"/><circle class="wr-boog" cx="50" cy="50" r="42" stroke-dasharray="264" stroke-dashoffset="264"/></svg><b>0%</b>${naam}</div>`;
        const aftellen = () => {
            const d = new Date(), kerst = new Date(d.getFullYear(), 11, 25);
            if (d > kerst) kerst.setFullYear(d.getFullYear() + 1);
            const n = Math.ceil((kerst - d) / 864e5);
            return n <= 1 && d.getMonth() === 11 && d.getDate() >= 25 ? '<b>🎄</b>Fijne kerst' : `<b>${n}</b>${n === 1 ? 'dag' : 'dagen'} tot kerst`;
        };
        const INHOUD = {
            klok: () => '<small class="wk-datum"></small><span class="wk-tijd"></span>',
            kalender,
            systeem: () => ring('Processor') + ring('Geheugen') + ring('Opslag'),
            weer: () => '<span class="ww-zon"></span><span><b>14°</b><small>Zonnig</small></span>',
            notitie: () => '<b>Niet vergeten</b><br>Je eigen widgets maken met Widiko ✦',
            aftellen,
        };
        Object.keys(NAAM).forEach((w) => {
            const d = document.createElement('div');
            d.className = `wg wg-${w}`;
            d.dataset.w = w;
            d.innerHTML = INHOUD[w]();
            d.setAttribute('aria-label', `Widget ${NAAM[w]}, sleep om te verplaatsen`);
            el[w] = d;
            if (BEGIN[w]) zet(w, ...BEGIN[w]);
        });
        const achterWg = new Set(['klok']);
        let gekozen = 'klok';
        const plaats = (w) => (achterWg.has(w) ? lagen.achter : lagen.voor).appendChild(el[w]);
        const kiesWg = (w) => {
            gekozen = w;
            Object.values(el).forEach((d) => d.classList.toggle('gekozen', d.dataset.w === w));
            diep.setAttribute('aria-checked', achterWg.has(w));
            diepTekst.textContent = `${NAAM[w]} achter de bergen`;
            diep.disabled = !el[w].isConnected;
        };
        const zetAan = (w, aan) => {
            if (aan) { plaats(w); kiesWg(w); } else { el[w].remove(); if (gekozen === w) { const ander = Object.keys(el).find((k) => el[k].isConnected); if (ander) kiesWg(ander); else diep.disabled = true; } }
            aanUit.find((k) => k.dataset.widget === w).setAttribute('aria-pressed', aan);
            if (aan && gekoppeld) wijkStraks();
        };
        aanUit.forEach((k) => {
            if (k.getAttribute('aria-pressed') === 'true') plaats(k.dataset.widget);
            k.addEventListener('click', () => zetAan(k.dataset.widget, k.getAttribute('aria-pressed') !== 'true'));
        });
        kiesWg('klok');
        diep.addEventListener('click', () => {
            if (gekoppeld && gekozen === 'klok') { achter.click(); return; } // Velieko beslist, en geeft het terug
            if (achterWg.has(gekozen)) achterWg.delete(gekozen); else achterWg.add(gekozen);
            plaats(gekozen); kiesWg(gekozen);
        });
        const zetMaskerW = () => wsch.style.setProperty('--masker', `url("${new URL(`assets/apps/speel/masker-${wpNu}.webp?6`, location.href)}")`);
        const zetKlokPlek = () => { if (gekoppeld) return; const [x, y, kleur] = KLOK[wpNu]; zet('klok', x, y); el.klok.style.setProperty('--kk', kleur); };
        zetMaskerW(); zetKlokPlek();

        // Slepen, met de muis of een vinger
        let sleep = null;
        wsch.addEventListener('pointerdown', (e) => {
            const d = e.target.closest('.wg');
            if (!d) return;
            const r = wsch.getBoundingClientRect(), b = d.getBoundingClientRect();
            sleep = { d, r, dx: e.clientX - (b.left + b.width / 2), dy: e.clientY - (b.top + b.height / 2) };
            try { d.setPointerCapture(e.pointerId); } catch { /* oude browser */ }
            d.classList.add('pakt');
            kiesWg(d.dataset.w);
            e.preventDefault();
        });
        wsch.addEventListener('pointermove', (e) => {
            if (!sleep) return;
            const x = (e.clientX - sleep.dx - sleep.r.left) / sleep.r.width, y = (e.clientY - sleep.dy - sleep.r.top) / sleep.r.height;
            if (gekoppeld && sleep.d === el.klok) zetKlok(x, y); // de klok van Velieko schuift in beide vakken mee
            else zet(sleep.d.dataset.w, x, y);
        });
        ['pointerup', 'pointercancel'].forEach((s) => wsch.addEventListener(s, () => { if (sleep) { sleep.d.classList.remove('pakt'); if (gekoppeld) wijk(); } sleep = null; }));

        const zetStijl = (k) => { wsch.dataset.stijl = k.dataset.stijl; kies(stijlen, k); };
        const zetThema = (k) => { wsch.dataset.thema = k.dataset.thema; kies(themas, k); };
        stijlen.forEach((k) => k.addEventListener('click', () => zetStijl(k)));
        themas.forEach((k) => k.addEventListener('click', () => zetThema(k)));
        // Het nieuwe beeld vloeit over het oude; de widgets doven even en komen terug.
        let wBeurt = 0, wDoel = wpNu, wOver = null;
        const wisselWp = async (sleutel) => {
            if (sleutel === wDoel) return;
            const mijn = ++wBeurt;
            wDoel = sleutel;
            kies(wwps, wwps.find((k) => k.dataset.wwp === sleutel));
            const b = laad(`assets/apps/speel/${sleutel}.jpg`), m = laad(`assets/apps/speel/masker-${sleutel}.webp?6`);
            wsch.classList.add('wissel');
            await Promise.allSettled([b.decode(), m.decode(), new Promise((r) => setTimeout(r, 300))]);
            if (mijn !== wBeurt) return;
            if (wOver) wOver.remove();
            wOver = Object.assign(wpBeeld.cloneNode(), { src: b.src, alt: '' });
            wOver.setAttribute('aria-hidden', 'true');
            wpBeeld.after(wOver);
            await wOver.animate([{ opacity: 0 }, { opacity: 1 }], { duration: weinig.matches ? 1 : 550, easing: 'ease-in-out', fill: 'forwards' }).finished.catch(() => {});
            if (mijn !== wBeurt) return;
            wpNu = sleutel;
            wpBeeld.src = b.src;
            await wpBeeld.decode().catch(() => {});
            if (mijn !== wBeurt) return;
            wOver.remove(); wOver = null;
            zetMaskerW(); zetKlokPlek();
            wsch.classList.remove('wissel');
            koppel.film();
        };
        wwps.forEach((k) => k.addEventListener('click', () => {
            // Samen beslist Velieko; die zegt het via koppel.wpStart weer terug, zodat beide vakken tegelijk wisselen.
            if (samen) vel.querySelector(`[data-wp="${k.dataset.wwp}"]`).click();
            else wisselWp(k.dataset.wwp);
        }));
        wid.querySelector('.verras').addEventListener('click', () => {
            const ander = (l) => { const o = l.filter((k) => k.getAttribute('aria-pressed') !== 'true'); return o[Math.floor(Math.random() * o.length)]; };
            zetStijl(ander(stijlen)); zetThema(ander(themas));
        });

        // Tijd en meters. Alleen bijwerken als het vak in beeld is.
        let wZien = false, tik = 0;
        const bij = () => {
            const n = new Date();
            if (!gekoppeld) el.klok.querySelector('.wk-tijd').textContent = `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
            el.klok.querySelector('.wk-datum').textContent = n.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
            wsch.querySelector('.mac-balk time').textContent = `${String(n.getHours()).padStart(2, '0')}:${String(n.getMinutes()).padStart(2, '0')}`;
            el.systeem.querySelectorAll('.wr').forEach((r, i) => {
                const oud = +r.dataset.v || [31, 58, 82][i];
                const v = i === 2 ? oud : Math.round(Math.min(92, Math.max(8, oud + (Math.random() - .5) * 18)));
                r.dataset.v = v;
                r.querySelector('.wr-boog').style.strokeDashoffset = (264 * (1 - v / 100)).toFixed(1);
                r.querySelector('b').textContent = `${v}%`;
            });
        };
        bij();

        // Samen met Velieko: de klok van Velieko wordt je klok-widget, en je widgets gaan opzij.
        const wijk = () => {
            if (!gekoppeld || !el.klok.isConnected || el.klok.hidden) return;
            const r = wsch.getBoundingClientRect(), k = el.klok.getBoundingClientRect(), m = r.width * .015;
            Object.entries(el).forEach(([w, d]) => {
                if (w === 'klok' || !d.isConnected || (sleep && sleep.d === d)) return;
                const b = d.getBoundingClientRect();
                if (b.right < k.left - m || b.left > k.right + m || b.bottom < k.top - m || b.top > k.bottom + m) return;
                const cx = (b.left + b.right) / 2 - r.left, cy = (b.top + b.bottom) / 2 - r.top, bw = b.width / 2, bh = b.height / 2;
                const plekken = [
                    [cx, k.top - m - bh - r.top], [cx, k.bottom + m + bh - r.top],
                    [k.left - m - bw - r.left, cy], [k.right + m + bw - r.left, cy],
                ].filter(([x, y]) => x - bw >= 0 && x + bw <= r.width && y - bh >= r.height * .07 && y + bh <= r.height)
                    .sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy));
                if (!plekken.length) return;
                d.classList.add('wijkt');
                zet(w, plekken[0][0] / r.width, plekken[0][1] / r.height);
                clearTimeout(d.wijkTimer);
                d.wijkTimer = setTimeout(() => d.classList.remove('wijkt'), 700);
            });
        };
        let wijkTimer = 0;
        const wijkStraks = () => { clearTimeout(wijkTimer); wijkTimer = setTimeout(wijk, 120); };

        // Alleen de twee getallen over; de plek zelf rekent CSS uit, net als bij Velieko.
        koppel.positie = () => {
            if (!gekoppeld) return;
            wsch.style.setProperty('--kx', scherm.style.getPropertyValue('--kx'));
            wsch.style.setProperty('--ky', scherm.style.getPropertyValue('--ky'));
        };
        let vorigeTijd = '';
        koppel.uiterlijk = () => {
            if (!gekoppeld) return;
            const html2 = tijden[0].innerHTML, nieuweVorm = el.klok.dataset.vklok !== klokSoort;
            if (html2 !== vorigeTijd || nieuweVorm) {
                vorigeTijd = html2;
                el.klok.dataset.vklok = klokSoort;
                el.klok.querySelector('.wk-tijd').innerHTML = html2;
            }
            el.klok.hidden = klokSoort === 'uit';
            el.klok.style.setProperty('--kk', scherm.style.getPropertyValue('--kk'));
            const velAchter = achter.getAttribute('aria-checked') === 'true';
            if (velAchter !== achterWg.has('klok')) {
                if (velAchter) achterWg.add('klok'); else achterWg.delete('klok');
                if (el.klok.isConnected) plaats('klok');
                if (gekozen === 'klok') kiesWg('klok');
            }
            if (nieuweVorm) wijkStraks(); // een andere klok is groter of kleiner
        };
        // De bewegende wallpaper van Velieko komt pas in beeld als hij dezelfde is
        // als het beeld eronder, en echt speelt. Anders blijft het stille beeld staan.
        let widDoek = null;
        koppel.film = () => {
            const mag = gekoppeld && widPen && !video.paused && video.readyState > 1 && nu === doelWp
                && wpSleutel(nu) === wpNu && !wsch.classList.contains('wissel');
            if (mag) wsch.classList.add('film-aan');
        };
        widKijkt = () => gekoppeld && wZien;
        koppel.wpStart = (w) => {
            if (!gekoppeld) return;
            wsch.classList.remove('film-aan');
            wsch.classList.add('klok-weg');
            wisselWp(wpSleutel(w));
        };
        koppel.wpKlaar = () => {
            if (!gekoppeld) return;
            koppel.positie();
            wsch.classList.remove('klok-weg');
            wijkStraks();
        };
        koppel.losgelaten = () => { if (gekoppeld) wijk(); };

        // Aan of uit: de klok dooft, wisselt van eigenaar en komt rustig terug. Snel klikken kan geen kwaad.
        const DOOF = weinig.matches ? 0 : 320;
        samenKnop.addEventListener('click', () => {
            samen = !samen;
            const mijn = ++samenBeurt;
            samenKnop.setAttribute('aria-checked', samen);
            wsch.classList.add('klok-weg');
            setTimeout(() => {
                if (mijn !== samenBeurt) return;
                gekoppeld = samen;
                wsch.classList.toggle('samen', samen);
                if (samen) {
                    if (!widDoek) {
                        widDoek = Object.assign(document.createElement('canvas'), { width: 1280, height: 720, className: 'wid-film' });
                        widDoek.setAttribute('aria-hidden', 'true');
                        wpBeeld.after(widDoek);
                    }
                    widPen = widDoek.getContext('2d', { alpha: false });
                } else {
                    widPen = null;
                    wsch.classList.remove('film-aan');
                }
                speel();
                balkNaam.textContent = samen ? 'Widiko + Velieko' : 'Widiko';
                if (samen) {
                    if (!el.klok.isConnected) zetAan('klok', true);
                    vorigeTijd = '';
                    koppel.positie(); koppel.uiterlijk();
                    const velWp = wpSleutel(doelWp);
                    if (velWp !== wDoel) wisselWp(velWp);
                } else {
                    el.klok.hidden = false;
                    delete el.klok.dataset.vklok;
                    el.klok.innerHTML = INHOUD.klok();
                    if (!achterWg.has('klok')) { achterWg.add('klok'); if (el.klok.isConnected) plaats('klok'); }
                    if (gekozen === 'klok') kiesWg('klok');
                    zetKlokPlek(); bij();
                }
                // Pas terug in beeld als Velieko niet zelf nog aan het wisselen is.
                if (!scherm.classList.contains('klok-weg') || !samen) wsch.classList.remove('klok-weg');
                if (samen) wijkStraks();
            }, DOOF);
        });
        const loop = () => { clearInterval(tik); if (wZien && !stil()) tik = setInterval(bij, 2500); };
        new IntersectionObserver(([m]) => { wZien = m.isIntersecting; if (wZien) bij(); loop(); speel(); }, { threshold: .2 }).observe(wid);
        new MutationObserver(loop).observe(html, { attributes: true, attributeFilter: ['class'] });
    }
})();

// ── Nuviko: zelf apps installeren in een nagebouwd venster ──
(() => {
    const kaart = document.querySelector('.speel-nuviko');
    if (!kaart) return;
    const venster = kaart.querySelector('.nuv-venster');
    const dock = kaart.querySelector('.nuv-dock');
    const status = kaart.querySelector('.nuv-status');
    const alles = kaart.querySelector('.nuv-alles');
    const titel = kaart.querySelector('.nuv-titel strong');
    const rijen = [...kaart.querySelectorAll('.nuv-app:not(.later)')];
    const stijlKnoppen = [...kaart.querySelectorAll('[data-voortgang]')];
    const weinig = matchMedia('(prefers-reduced-motion: reduce)');
    const UPDATE_NA = 5000;   // zo lang na het installeren komt er een update
    const naam = (rij) => rij.querySelector('.nuv-naam b').textContent.trim();
    const knop = (rij) => rij.querySelector('.nuv-knop');
    const zet = (rij, tekst, label) => { rij.querySelector('.nk-tekst').textContent = tekst; knop(rij).setAttribute('aria-label', label); };
    const is = (rij, k) => rij.classList.contains(k);
    const timers = new Map();

    stijlKnoppen.forEach((k) => k.addEventListener('click', () => {
        stijlKnoppen.forEach((x) => x.setAttribute('aria-pressed', x === k));
        venster.dataset.voortgang = k.dataset.voortgang;
    }));

    function zetAlles() {
        const bezig = rijen.some((r) => is(r, 'bezig'));
        const nieuw = rijen.some((r) => !is(r, 'bezig') && !is(r, 'klaar') && !is(r, 'update'));
        if (nieuw) alles.textContent = 'Installeer alles';
        else if (rijen.some((r) => is(r, 'update'))) alles.textContent = 'Werk alles bij';
        else alles.textContent = bezig ? 'Bezig…' : 'Opnieuw';
        // De titel zegt hoe het ervoor staat, net als op Home in Nuviko.
        const updates = rijen.filter((r) => is(r, 'update')).length, staat = rijen.filter((r) => is(r, 'klaar') || is(r, 'update')).length;
        titel.textContent = updates ? (updates === 1 ? '1 update staat klaar' : `${updates} updates staan klaar`)
            : staat === rijen.length ? 'Alles is bijgewerkt' : staat ? `${staat} ${staat === 1 ? 'app' : 'apps'} op deze Mac` : 'Kies je eerste app';
        // Tijdens het laden valt er niets op nieuw te beginnen.
        alles.disabled = alles.textContent === 'Bezig…';
    }

    // Installeren of bijwerken: allebei met de voortgang die je koos.
    function laad(rij, wacht = 0) {
        if (is(rij, 'bezig')) return;
        const update = is(rij, 'update');
        clearTimeout(timers.get(rij));
        rij.classList.remove('update', 'klaar');
        rij.classList.add('bezig');
        zet(rij, '0%', `${naam(rij)} wordt ${update ? 'bijgewerkt' : 'geïnstalleerd'}`);
        status.textContent = `${naam(rij)} wordt ${update ? 'bijgewerkt' : 'geïnstalleerd'}…`;
        zetAlles();
        // Een zachte curve met een paar kleine adempauzes, zoals een echte download.
        const duur = weinig.matches ? 400 : (update ? 2600 : 3600) + Math.random() * 700;
        let begin = 0;
        const stap = (t) => {
            if (!begin) begin = t + wacht;
            const x = Math.min(1, Math.max(0, (t - begin) / duur));
            const glad = x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
            const p = Math.min(1, glad - Math.sin(x * Math.PI * 3) * .025 * (1 - x));
            rij.style.setProperty('--p', Math.max(0, p).toFixed(3));
            rij.querySelector('.nk-tekst').textContent = `${Math.round(Math.max(0, p) * 100)}%`;
            if (x < 1) requestAnimationFrame(stap); else klaar(rij, update);
        };
        requestAnimationFrame(stap);
    }

    function klaar(rij, update) {
        rij.classList.remove('bezig');
        rij.classList.add('klaar');
        rij.style.removeProperty('--p');
        zet(rij, 'Open', `Open ${naam(rij)}`);
        if (!update) {
            const icoon = rij.querySelector('img').cloneNode();
            icoon.alt = naam(rij);
            icoon.dataset.app = rij.dataset.app;
            icoon.classList.add('nieuw');
            dock.appendChild(icoon);
            // Even later is er een update, zodat je de voortgang nog eens ziet.
            timers.set(rij, setTimeout(() => {
                if (!is(rij, 'klaar')) return;
                rij.classList.remove('klaar');
                rij.classList.add('update');
                zet(rij, 'Update', `Werk ${naam(rij)} bij`);
                status.textContent = `Er is een update voor ${naam(rij)}`;
                zetAlles();
            }, UPDATE_NA));
        }
        const nog = rijen.some((r) => !is(r, 'klaar'));
        status.textContent = update ? `${naam(rij)} is bijgewerkt`
            : nog ? `${naam(rij)} staat in je Apps-map` : 'Alles is geïnstalleerd. Updates gaan vanzelf.';
        zetAlles();
    }

    // Open: het icoon in het Dock wipt op, en daarna ga je naar die app op de site.
    let openTimer = 0;
    function open(rij) {
        clearTimeout(openTimer);
        const icoon = dock.querySelector(`img[data-app="${rij.dataset.app}"]`);
        if (icoon) { icoon.classList.remove('nieuw', 'wip'); void icoon.offsetWidth; icoon.classList.add('wip'); }
        status.textContent = `${naam(rij)} gaat open`;
        const doel = document.querySelector(`.speel-${rij.dataset.app}`);
        if (!doel) return;
        openTimer = setTimeout(() => {
            doel.scrollIntoView({ behavior: weinig.matches ? 'auto' : 'smooth', block: 'center' });
            const k = doel.matches('button, a') ? doel : doel.querySelector('button, a');
            if (k) k.focus({ preventScroll: true });
        }, weinig.matches ? 0 : 550);
    }

    rijen.forEach((rij) => knop(rij).addEventListener('click', () => {
        if (is(rij, 'bezig')) return;
        if (is(rij, 'klaar')) open(rij); else laad(rij);
    }));

    alles.addEventListener('click', () => {
        if (alles.disabled) return;
        if (rijen.every((r) => is(r, 'klaar'))) {
            clearTimeout(openTimer);
            rijen.forEach((rij) => { clearTimeout(timers.get(rij)); rij.classList.remove('klaar'); zet(rij, 'Installeer', `Installeer ${naam(rij)}`); });
            dock.querySelectorAll('img[data-app]').forEach((i) => i.remove());
            status.textContent = `${rijen.length} apps klaar om te installeren`;
            zetAlles();
            return;
        }
        // Eén voor één, net na elkaar: zo zie je ze een voor een binnenkomen.
        // Alles wat nog niet staat of een update heeft; wat al laadt, laadt gewoon door.
        const nieuw = alles.textContent === 'Installeer alles';
        const doen = rijen.filter((r) => !is(r, 'bezig') && !is(r, 'klaar'));
        doen.forEach((rij, i) => laad(rij, i * 500));
        if (doen.length) status.textContent = nieuw ? 'Alles wordt geïnstalleerd…' : 'Alles wordt bijgewerkt…';
    });
})();

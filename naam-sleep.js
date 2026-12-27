// naam-sleep.js — elke letter van de naam zit aan een elastiekje.
// Eerst komt hij rustig mee. Trek je door, dan bouwt de spanning op en pas
// daarna gaat hij trillen (met één keer het shake-geluid). Loslaten = terug.

(() => {
    const naam = document.querySelector('.animated-name');
    if (!naam) return;

    const zacht = window.matchMedia('(prefers-reduced-motion: reduce)');

    document.documentElement.classList.add('naam-sleep');

    const RAND = 12;                 // vrije ruimte tot de rand van het scherm
    const MAX_REK = Math.min(200, Math.max(120, window.innerWidth * 0.2));
    const SPANNING_VANAF = 0.78;     // vanaf dit deel van de rek gaat hij trillen
    const WACHT = 320;               // milliseconden wachten voordat het trillen begint
    const OPBOUW = 420;              // milliseconden waarin het trillen aangroeit
    const SCHUD = 8;                 // hoogste aantal pixels dat hij heen en weer gaat

    const letters = () => Array.from(naam.querySelectorAll('.letter'));
    const staat = new WeakMap();

    // ── ademen: elke letter zweeft rustig op en neer ───────────────
    function maakDrijf() {
        letters().forEach((el, i) => {
            if (el.querySelector('.drijf')) return;
            const binnen = document.createElement('span');
            binnen.className = 'drijf';
            binnen.textContent = el.textContent;
            el.textContent = '';
            el.appendChild(binnen);
            binnen.style.setProperty('--adem-duur', (5.1 + (i % 4) * 0.45).toFixed(2) + 's');
            binnen.style.setProperty('--adem-start', (1.1 - i * 0.37).toFixed(2) + 's');
        });
    }

    maakDrijf();

    function maakStaat(el) {
        let s = staat.get(el);
        if (!s) {
            s = { x: 0, y: 0, vx: 0, vy: 0, rot: 0, loop: 0, sleep: null };
            staat.set(el, s);
        }
        return s;
    }

    function teken(el, s) {
        el.style.translate = s.x.toFixed(2) + 'px ' + s.y.toFixed(2) + 'px';
        el.style.rotate = s.rot.toFixed(2) + 'deg';
    }

    function rust(el, s) {
        s.x = 0; s.y = 0; s.vx = 0; s.vy = 0; s.rot = 0;
        el.style.translate = '';
        el.style.rotate = '';
        el.classList.remove('is-terug');
    }

    // ── geluid ───────────────────────────────────────────────────
    // Eén instelling kiest het geluid. De rest volgt uit het bestand zelf:
    // een kort geluid tikt om de HERHAAL milliseconden, een lang geluid speelt
    // één keer. De letter laat altijd los net voor het einde, en nooit later
    // dan SPEELTIJD. Zo werkt een ander geluid zonder de timing aan te raken.
    const GELUID_MAP = 'lettershake-';   // of 'lettershake2-' voor het korte geluid
    const GELUID_VERSIE = '?v=20261213'; // nieuwe geluidsbestanden, niet uit de cache
    // Op een telefoon zijn de speakers klein. Daar speelt het geluid harder.
    const VOLUME = window.matchMedia('(pointer: coarse)').matches ? 0.62 : 0.3;
    const SPEELTIJD = 1850;              // ms: langer dan dit blijft geen letter hangen
    const HERHAAL = 300;                 // ms tussen twee tikken bij een kort geluid
    const TERUG_MARGE = 140;             // ms voor het einde laat de letter los
    const KORT = 0.8;                    // seconden: korter dan dit telt als een tik

    const tikBezig = new Set();

    function werkGeluidVlag() {
        naam.dataset.shakeGeluid = tikBezig.size ? 'aan' : 'uit';
    }

    // iPhone negeert a.volume; daarom via het hulpje uit script.js als dat er is.
    const vol = typeof geluidVolume === 'object' ? geluidVolume : { zet(a, v) { a.volume = v; }, lees(a) { return a.volume; } };

    const GELUIDEN = ['1', '2', '3'].map((nr) => {
        const a = new Audio('assets/audio/' + GELUID_MAP + nr + '.m4a' + GELUID_VERSIE);
        a.preload = 'auto';
        vol.zet(a, 0);
        const klaar = () => { tikBezig.delete(a); werkGeluidVlag(); };
        a.addEventListener('play', () => { tikBezig.add(a); werkGeluidVlag(); });
        a.addEventListener('pause', klaar);
        a.addEventListener('ended', () => { vol.zet(a, 0); klaar(); });
        return a;
    });

    function magGeluid() {
        if (zacht.matches) return false;
        const knop = document.getElementById('sound-toggle');
        return !knop || knop.getAttribute('aria-pressed') !== 'false';
    }

    // het geluid starten, of bij een tik de volgende tik
    function speelGeluid(nogEenKeer) {
        if (!magGeluid()) return null;
        if (!nogEenKeer) {
            const spelend = GELUIDEN.find((a) => !a.paused);
            if (spelend) return spelend;
        }

        // een tik pakt bij voorkeur een variant die stil staat, zodat twee
        // tikken elkaar niet afkappen
        const vrij = GELUIDEN.filter((a) => a.paused);
        const keuze = Math.floor(Math.random() * (vrij.length || GELUIDEN.length));
        const a = vrij.length ? vrij[keuze] : GELUIDEN[keuze];
        naam.dataset.shakeBron = String(keuze + 1);
        try { a.currentTime = 0; } catch (fout) { /* nog niet geladen */ }
        // kleine verschillen in toonhoogte en sterkte: nooit twee keer hetzelfde
        a.playbackRate = 0.95 + Math.random() * 0.12;
        const doelVolume = VOLUME * (0.8 + Math.random() * 0.4);
        vol.zet(a, 0);
        const belofte = a.play();
        if (belofte && belofte.catch) belofte.catch(() => {});
        if (!a.paused) { tikBezig.add(a); werkGeluidVlag(); }

        // zachtjes opkomen in plaats van hard beginnen
        let stap = 0;
        const omhoog = () => {
            stap += 1;
            if (!a.paused) vol.zet(a, Math.min(doelVolume, vol.lees(a) + doelVolume / 4));
            if (stap < 4 && !a.paused) window.setTimeout(omhoog, 25);
        };
        window.setTimeout(omhoog, 25);
        return a;
    }

    // meteen helemaal stil, zonder van beeldwissels af te hangen
    function hardStopGeluid() {
        GELUIDEN.forEach((a) => {
            try {
                if (!a.paused) a.pause();
                a.currentTime = 0;
            } catch (fout) { /* nog niet geladen */ }
            vol.zet(a, 0);
        });
        tikBezig.clear();
        werkGeluidVlag();
    }

    function stopGeluid() {
        const spelend = GELUIDEN.filter((a) => !a.paused && vol.lees(a) > 0.01);
        if (!spelend.length) {
            hardStopGeluid();
            return;
        }
        // korte fade met timers: die werken ook als het tabblad even stil staat
        const demp = (stap) => {
            spelend.forEach((a) => {
                if (!a.paused) vol.zet(a, Math.max(0, vol.lees(a) * 0.5));
            });
            if (stap >= 5 || !spelend.some((a) => !a.paused)) {
                hardStopGeluid();
                return;
            }
            window.setTimeout(() => demp(stap + 1), 20);
        };
        demp(0);
        window.setTimeout(hardStopGeluid, 180);   // vangnet
    }

    function looptErGeluid() {
        return GELUIDEN.some((a) => !a.paused);
    }

    // Zachte pop als twee letters van plek wisselen. We maken hem zelf met de
    // browser: een korte ronde toon die snel zakt. Toonhoogte, duur, klankkleur,
    // sterkte en links/rechts verschillen duidelijk per wissel, zodat hij nooit
    // twee keer precies hetzelfde klinkt.
    let popAudio = null;

    function zorgPopAudio() {
        if (!magGeluid()) return null;
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        try {
            if (!popAudio) popAudio = new Ctx();
            if (popAudio.state === 'suspended') popAudio.resume();
            return popAudio;
        } catch (fout) {
            popAudio = null;
            return null;
        }
    }

    function speelLetterPop() {
        if (!magGeluid()) return;
        const ctx = zorgPopAudio();
        if (!ctx) return;
        try {
            if (ctx.state === 'suspended') ctx.resume();
            const start = ctx.currentTime + 0.004;
            // Ruimere spreiding: lage en hoge pops, korte en langere pops.
            const duur = 0.075 + Math.random() * 0.06;
            const van = 260 + Math.random() * 190;
            const naar = van * (0.33 + Math.random() * 0.16);
            const aanval = 0.005 + Math.random() * 0.01;
            const piek = (0.05 + Math.random() * 0.045) * (VOLUME / 0.3);
            const klank = Math.random() < 0.32 ? 'triangle' : 'sine';

            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = klank;
            osc.frequency.setValueAtTime(van, start);
            osc.frequency.exponentialRampToValueAtTime(naar, start + duur);
            g.gain.setValueAtTime(0.0001, start);
            g.gain.exponentialRampToValueAtTime(piek, start + aanval);
            g.gain.exponentialRampToValueAtTime(0.0001, start + duur);

            // Soms hoor je de pop iets meer links of rechts, daarna trekt hij
            // terug naar het midden.
            let pan = null;
            if (ctx.createStereoPanner) {
                pan = ctx.createStereoPanner();
                const richting = Math.random() * 2 - 1;
                pan.pan.setValueAtTime(richting * 0.28, start);
                pan.pan.linearRampToValueAtTime(0, start + duur);
            }

            osc.connect(g);
            if (pan) {
                g.connect(pan);
                pan.connect(ctx.destination);
            } else {
                g.connect(ctx.destination);
            }
            osc.start(start);
            osc.stop(start + duur + 0.025);
            osc.onended = () => {
                try {
                    osc.disconnect();
                    g.disconnect();
                    if (pan) pan.disconnect();
                } catch (fout) { /* al weg */ }
            };
        } catch (fout) { /* geluid niet beschikbaar */ }
    }

    // Hoe lang mag de letter aan de muis blijven hangen?
    // duur is in seconden; 0 betekent: nog niet bekend.
    function losNa(duur) {
        if (!duur) return SPEELTIJD;                    // onbekend: toch loslaten
        if (duur < KORT) return SPEELTIJD;              // korte tik: vaste speeltijd
        // lang geluid: net voor het einde, maar nooit later dan SPEELTIJD
        return Math.min(SPEELTIJD, Math.max(300, duur * 1000 - TERUG_MARGE));
    }

    // Bij een kort geluid: tikken tot vlak voor het loslaten.
    function herhaalTikken(s) {
        const stop = SPEELTIJD - TERUG_MARGE;
        const start = performance.now();
        const volgende = () => {
            if (!s.sleep || !s.sleep.geluidGehad) return;
            if (performance.now() - start > stop) return;
            speelGeluid(true);
            if (s.sleep) s.sleep.tikTimer = window.setTimeout(volgende, HERHAAL);
        };
        s.sleep.tikTimer = window.setTimeout(volgende, HERHAAL);
    }

    // Geluid starten én meteen plannen wanneer de letter loslaat.
    function startShakeGeluid(el, s) {
        const a = speelGeluid();

        const plan = () => {
            const duur = a && isFinite(a.duration) && a.duration > 0
                ? a.duration / (a.playbackRate || 1)
                : 0;
            if (s.sleep) s.sleep.terugTimer = window.setTimeout(() => forceerTerug(el), losNa(duur));
            if (duur && duur < KORT) herhaalTikken(s);
        };

        if (a && !(a.duration > 0)) {
            // het bestand is nog niet geladen: even wachten, maar niet te lang
            let gedaan = false;
            const eenmalig = () => {
                if (gedaan) return;
                gedaan = true;
                plan();
            };
            a.addEventListener('loadedmetadata', eenmalig, { once: true });
            window.setTimeout(eenmalig, 400);
            return;
        }
        plan();
    }

    // De letters blijven stil staan als je er alleen over heen gaat. Alleen
    // vasthouden en trekken laat ze bewegen.
    let sleept = false;

    // ── het elastiekje ─────────────────────────────────────────────
    // Tot LOS komt hij gewoon mee, daarna wordt hij steeds stroever en
    // komt hij nooit verder dan MAX_REK.
    function rekUit(ruw) {
        const m = Math.hypot(ruw.x, ruw.y);
        if (!m) return { x: 0, y: 0 };
        const los = MAX_REK * 0.35;
        let bereikt = m;
        if (m > los) {
            const rest = MAX_REK - los;
            bereikt = los + rest * (1 - Math.exp(-(m - los) / rest));
        }
        const k = bereikt / m;
        return { x: ruw.x * k, y: ruw.y * k };
    }

    // ── tekenen + spanning opbouwen ────────────────────────────────
    function tekenSleep(el) {
        const s = maakStaat(el);
        if (!s.sleep) return;

        const ruw = Math.hypot(s.sleep.ruw.x, s.sleep.ruw.y);
        const drempel = MAX_REK * SPANNING_VANAF;

        let schud = 0;
        if (!zacht.matches && ruw > drempel) {
            if (!s.sleep.spanningSinds) s.sleep.spanningSinds = performance.now();
            const hoeLang = performance.now() - s.sleep.spanningSinds - WACHT;
            schud = Math.max(0, Math.min(1, hoeLang / OPBOUW)) * SCHUD;
        } else {
            s.sleep.spanningSinds = 0;
        }

        // Het trillen loopt als een golf, niet als losse sprongen per beeld.
        // Twee golven met een eigen snelheid geven een onrustig gevoel dat
        // toch vloeiend blijft.
        const tijd = performance.now() / 1000;
        const fase = s.sleep.fase;
        const golf = schud
            ? Math.sin(tijd * 41 + fase) * 0.6 + Math.sin(tijd * 67 + fase * 1.7) * 0.4
            : 0;
        s.x = s.sleep.zacht.x + golf * schud;
        s.y = s.sleep.zacht.y + (schud ? Math.sin(tijd * 53 + fase * 2.3) * 0.5 * schud * 0.8 : 0);
        s.rot = Math.max(-12, Math.min(12, s.x * 0.05 + golf * 1.6));
        teken(el, s);

        // Zet je de letter zelf weer rustig terug? Dan stopt het geluid meteen
        // en laat hij niet meer vanzelf los. Trek je hem weer uit, dan begint
        // het trillen en het geluid opnieuw. Onder 0,9 keer de drempel is hij
        // rustig, dus dan staat het schudden toch al stil.
        if (s.sleep.geluidGehad && ruw < drempel * 0.9) {
            s.sleep.geluidGehad = false;
            stopTimers(s);
            stopGeluid();
        }

        // geluid pas als hij echt schudt (meteen gevolgd door het loslaten)
        if (schud > 0.8) {
            if (!s.sleep.geluidGehad) {
                s.sleep.geluidGehad = true;
                startShakeGeluid(el, s);
            }
        }
    }

    function trilLoop(el) {
        const s = maakStaat(el);
        if (s.loop) return;
        const tik = () => {
            if (!s.sleep) { s.loop = 0; return; }
            tekenSleep(el);
            s.loop = requestAnimationFrame(tik);
        };
        s.loop = requestAnimationFrame(tik);
    }

    // ── terugschieten ──────────────────────────────────────────────
    function veerTerug(el) {
        const s = maakStaat(el);
        if (s.loop) { cancelAnimationFrame(s.loop); s.loop = 0; }
        s.sleep = null;
        s.rustTot = performance.now() + 350;   // even geen hover-duwtje
        stopGeluid();
        // tijdens het terugschieten geen CSS-overgang, anders wordt het een glijder
        el.classList.add('is-terug');
        if (zacht.matches) { rust(el, s); return; }

        // Dicht bij zijn plek veert de letter zacht en rustig terug; hoe
        // verder hij ervandaan is, hoe groter de kracht en hoe sneller hij
        // terugsnapt. Afstand is de afstand tot de plek waar hij moet staan.
        const afstand = Math.min(Math.hypot(s.x, s.y), 520);
        const k = 180 + afstand * 2.6;
        const c = 13 + afstand * 0.035;
        let vorige = performance.now();

        setTimeout(() => {
            if (!s.sleep && (Math.abs(s.x) > 0.2 || Math.abs(s.y) > 0.2)) rust(el, s);
        }, 2400);

        const tik = (nu) => {
            s.veerLoop = 0;
            const dt = Math.min(0.032, (nu - vorige) / 1000);
            vorige = nu;
            s.vx += (-k * s.x - c * s.vx) * dt;
            s.vy += (-k * s.y - c * s.vy) * dt;
            s.x += s.vx * dt;
            s.y += s.vy * dt;
            s.rot *= Math.max(0, 1 - dt * 12);
            teken(el, s);
            if (Math.abs(s.x) < 0.2 && Math.abs(s.y) < 0.2 && Math.abs(s.vx) < 0.6 && Math.abs(s.vy) < 0.6) {
                rust(el, s);
                return;
            }
            s.veerLoop = requestAnimationFrame(tik);
        };
        s.veerLoop = requestAnimationFrame(tik);
    }

    // ── husselen: een letter op een andere loslaten wisselt van plek ──
    // Je sleept een letter naar een andere letter en laat los. De twee
    // wisselen dan van plek en schuiven met een veer naar hun nieuwe plek.
    // Zo kun je de naam door elkaar husselen. Tik twee keer snel op dezelfde
    // letter om de naam terug te zetten in de oorspronkelijke volgorde.

    const TERUG_NA = 30000;   // ms na de laatste verplaatsing: naam weer terug

    const beginRegels = Array.from(naam.querySelectorAll('.name-line')).map((regel) => ({
        regel,
        letters: Array.from(regel.querySelectorAll('.letter')),
    }));

    let laatsteTik = { el: null, tijd: 0 };

    // De klok voor het terugzetten telt alleen terwijl de naam in beeld is en
    // het tabblad open staat. Scrol je weg, dan staat de klok stil; kom je
    // terug, dan loopt hij verder waar hij was gebleven.
    let naamInBeeld = true;
    let paginaZichtbaar = !document.hidden;
    let verplaatst = false;
    let terugTimer = 0;
    let terugResterend = 0;
    let terugStart = 0;
    let feest = false;   // het obsidiaan-feestbeeld staat open

    function klokPauze() {
        if (!terugTimer) return;
        clearTimeout(terugTimer);
        terugTimer = 0;
        terugResterend = Math.max(0, terugResterend - (performance.now() - terugStart));
    }

    function klokStart() {
        if (terugTimer || !verplaatst || terugResterend <= 0) return;
        if (feest) return;
        if (!naamInBeeld || !paginaZichtbaar) return;
        terugStart = performance.now();
        terugTimer = window.setTimeout(terugKlaar, terugResterend);
    }

    function planTerug() {
        klokPauze();
        terugResterend = TERUG_NA;
        klokStart();
    }

    function terugKlaar() {
        terugTimer = 0;
        terugResterend = 0;
        if (verplaatst) herstelNaam();
    }

    if ('IntersectionObserver' in window) {
        const kijker = new IntersectionObserver((items) => {
            naamInBeeld = items.some((item) => item.isIntersecting);
            if (naamInBeeld) klokStart();
            else klokPauze();
        }, { threshold: 0.2 });
        kijker.observe(naam);
    }

    document.addEventListener('visibilitychange', () => {
        paginaZichtbaar = !document.hidden;
        if (paginaZichtbaar) klokStart();
        else klokPauze();
    });

    function midden(el) {
        const r = el.getBoundingClientRect();
        return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
    }

    // Welke letter ligt er onder de gesleepte letter? Alleen als het midden
    // van de gesleepte letter dicht genoeg bij het midden van de andere staat.
    // Voor een vinger is er minstens 12 en 16 px ruimte rond dat midden.
    function kiesDoel(el) {
        const a = midden(el);
        let doel = null;
        let beste = 1;
        letters().forEach((ander) => {
            if (ander === el) return;
            const b = midden(ander);
            const rx = Math.max((a.w + b.w) * 0.24, 12);
            const ry = Math.max((a.h + b.h) * 0.2, 16);
            const dx = (b.x - a.x) / rx;
            const dy = (b.y - a.y) / ry;
            const score = dx * dx + dy * dy;
            if (score < beste) {
                beste = score;
                doel = ander;
            }
        });
        return doel;
    }

    // Verzet de letters met `verander` (ruilen of terugzetten). Alle letters
    // die daardoor opschuiven, schuiven met een veer naar hun nieuwe plek.
    // De gesleepte letter begint waar hij was losgelaten.
    function herorden(verander) {
        const alle = letters();
        const voor = new Map();
        const rot = new Map();
        alle.forEach((el) => {
            voor.set(el, midden(el));
            const s = maakStaat(el);
            rot.set(el, s.rot);
            if (s.loop) { cancelAnimationFrame(s.loop); s.loop = 0; }
            if (s.veerLoop) { cancelAnimationFrame(s.veerLoop); s.veerLoop = 0; }
            stopTimers(s);
            s.sleep = null;
        });
        // Even geen overgang en geen oude verplaatsing, zodat we de nieuwe
        // plekken kunnen opmeten.
        alle.forEach((el) => {
            const s = maakStaat(el);
            el.classList.add('is-terug');
            el.classList.remove('is-sleep');
            s.x = 0; s.y = 0; s.vx = 0; s.vy = 0; s.rot = 0;
            el.style.translate = '';
            el.style.rotate = '';
        });
        // De begin-animatie van de letters is klaar; die mag niet opnieuw
        // starten als een letter in de HTML van plek wisselt.
        naam.classList.add('is-gehusseld');
        verander();
        alle.forEach((el) => {
            const s = maakStaat(el);
            const nu = midden(el);
            const oud = voor.get(el);
            const dx = oud.x - nu.x;
            const dy = oud.y - nu.y;
            if (Math.abs(dx) > 0.4 || Math.abs(dy) > 0.4) {
                s.x = dx;
                s.y = dy;
                s.rot = rot.get(el) || 0;
                veerTerug(el);
            } else {
                rust(el, s);
            }
        });
    }

    function herstelNaam() {
        if (!verplaatst) return;
        verplaatst = false;
        klokPauze();
        terugResterend = 0;
        stopGeluid();
        herorden(() => {
            beginRegels.forEach(({ regel, letters: begin }) => {
                begin.forEach((el) => regel.appendChild(el));
            });
        });
    }

    // Zelfde terugzetten, maar zonder veer: de letters gaan meteen naar hun
    // eigen plek en wachten onzichtbaar (naam-wacht). Daarna komen ze één
    // voor één van onder naar boven, net als bij de hero na de intro.
    function herstelNaamVoorEntree() {
        if (!verplaatst) return;
        verplaatst = false;
        klokPauze();
        terugResterend = 0;
        stopGeluid();
        letters().forEach((el) => {
            const s = maakStaat(el);
            if (s.loop) { cancelAnimationFrame(s.loop); s.loop = 0; }
            if (s.veerLoop) { cancelAnimationFrame(s.veerLoop); s.veerLoop = 0; }
            stopTimers(s);
            s.sleep = null;
            s.x = 0; s.y = 0; s.vx = 0; s.vy = 0; s.rot = 0;
            el.classList.remove('is-sleep', 'is-terug');
            el.style.translate = '';
            el.style.rotate = '';
        });
        beginRegels.forEach(({ regel, letters: begin }) => {
            begin.forEach((el) => regel.appendChild(el));
        });
        naam.classList.remove('is-gehusseld');
        document.documentElement.classList.add('naam-wacht');
    }

    // Laat de letter los. Staat hij op een andere letter, dan ruilen ze;
    // anders veert hij terug naar zijn eigen plek. Twee snelle tikken op
    // dezelfde letter zetten de naam terug in de oorspronkelijke volgorde.
    function laatLos(el) {
        const s = maakStaat(el);
        const sleep = s.sleep;
        el.classList.remove('is-sleep');
        sleept = false;
        stopTimers(s);
        if (sleep && el.hasPointerCapture(sleep.id)) {
            try { el.releasePointerCapture(sleep.id); } catch (fout) { /* al los */ }
        }

        const nu = performance.now();
        const tik = sleep && nu - sleep.begon < 300 && Math.hypot(s.x, s.y) < 4;
        if (tik) {
            if (laatsteTik.el === el && nu - laatsteTik.tijd < 360) {
                laatsteTik = { el: null, tijd: 0 };
                if (verplaatst) {
                    herstelNaam();
                    return;
                }
            } else {
                laatsteTik = { el, tijd: nu };
            }
        }

        const doel = kiesDoel(el);
        if (doel) {
            stopGeluid();
            herorden(() => {
                const merk = document.createComment('');
                el.parentNode.insertBefore(merk, el);
                doel.parentNode.insertBefore(el, doel);
                merk.parentNode.insertBefore(doel, merk);
                merk.remove();
            });
            verplaatst = true;
            if (isObsidiaan()) {
                toonFeest();
                return;
            }
            speelLetterPop();
            planTerug();
            return;
        }
        veerTerug(el);
        klokStart();
    }

    // ── easter egg: de tweede regel spelt "obsidiaan" ───────────────
    // Dan komt er een feestbeeld in de stijl van de intro: groot "Obsidiaan"
    // in een paars verloop, daaronder een lijn en de tekst waarom obsidiaan
    // gekozen is. Er klinkt een kort, zelfgemaakt geluidje. Het beeld blijft
    // staan tot je klikt of een toets indrukt (Escape, Enter of Spatie). Dan
    // is er eerst een korte uitbarsting en daarna veert de naam terug.
    // Wie het woord raadt, krijgt daarna ook sterretjes over de hele site.
    // Nog een keer het woord raden zet ze weer uit; zo wisselt het steeds.

    const SLUIT_BURST = 620;   // ms: dan veert de naam al terug achter het beeld
    const SLUIT_WEG = 1120;    // ms: dan is het feestbeeld helemaal weg
    const SLUIT_RUSTIG = 240;  // ms bij minder beweging: geen uitbarsting
    const feestScene = document.getElementById('obsidiaan');
    const feestPagina = [
        document.querySelector('.skip-link'),
        document.querySelector('.navbar'),
        document.querySelector('main'),
        document.querySelector('footer'),
    ].filter(Boolean);
    let feestAudio = null;
    let feestSluit = 0;

    // Klopt de tweede regel precies met "obsidiaan"? De b is in de naam een
    // hoofdletter (B), daarom vergelijken we in kleine letters.
    function isObsidiaan() {
        const regels = naam.querySelectorAll('.name-line');
        const tweede = regels[1] ? regels[1].textContent : '';
        return tweede.toLowerCase() === 'obsidiaan';
    }

    // Audio alvast klaarzetten tijdens het vasthouden: de browser staat geluid
    // pas toe na een aanraking of klik.
    function bereidFeestGeluidVoor() {
        if (feestAudio || !magGeluid()) return;
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return;
        try {
            feestAudio = new Ctx();
            if (feestAudio.state === 'suspended') feestAudio.resume();
        } catch (fout) {
            feestAudio = null;
        }
    }

    // Een kort, vrolijk arpeggio met een hoge glitter erover. We maken het
    // zelf met de oscillatoren van de browser, dus er is geen geluidsbestand
    // voor nodig.
    function speelFeestGeluid() {
        if (!magGeluid()) return;
        bereidFeestGeluidVoor();
        if (!feestAudio) return;
        try {
            if (feestAudio.state === 'suspended') feestAudio.resume();
            const start = feestAudio.currentTime + 0.03;
            const master = feestAudio.createGain();
            const demper = feestAudio.createDynamicsCompressor();
            master.gain.setValueAtTime(Math.max(0.35, Math.min(1, VOLUME * 2.2)), start);
            master.connect(demper);
            demper.connect(feestAudio.destination);

            // oplopende noten: C5 E5 G5 C6 E6 G6
            const noten = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98];
            noten.forEach((freq, i) => {
                const t = start + i * 0.085;
                const osc = feestAudio.createOscillator();
                const boven = feestAudio.createOscillator();
                const g = feestAudio.createGain();
                const g2 = feestAudio.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(freq, t);
                boven.type = 'sine';
                boven.frequency.setValueAtTime(freq * 2, t);
                g.gain.setValueAtTime(0, t);
                g.gain.linearRampToValueAtTime(0.22, t + 0.012);
                g.gain.exponentialRampToValueAtTime(0.0008, t + 0.9);
                g2.gain.setValueAtTime(0, t);
                g2.gain.linearRampToValueAtTime(0.05, t + 0.015);
                g2.gain.exponentialRampToValueAtTime(0.0005, t + 0.55);
                osc.connect(g).connect(master);
                boven.connect(g2).connect(master);
                osc.start(t);
                boven.start(t);
                osc.stop(t + 0.95);
                boven.stop(t + 0.6);
            });

            // hoge glittertjes na de laatste noot
            [2093, 2637.02, 3135.96].forEach((freq, i) => {
                const t = start + 0.5 + i * 0.055;
                const osc = feestAudio.createOscillator();
                const g = feestAudio.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, t);
                g.gain.setValueAtTime(0, t);
                g.gain.linearRampToValueAtTime(0.045, t + 0.01);
                g.gain.exponentialRampToValueAtTime(0.0004, t + 1.05);
                osc.connect(g).connect(master);
                osc.start(t);
                osc.stop(t + 1.15);
            });
            window.setTimeout(() => {
                try { master.disconnect(); } catch (fout) { /* al weg */ }
            }, 2100);
        } catch (fout) { /* geluid niet beschikbaar */ }
    }

    // Sterretjes: op willekeurige plekken, met een eigen maat, tempo en delay.
    // In het feestbeeld vliegen ze bij sluiten naar buiten (metBurst); op de
    // hero fonkelen ze alleen zacht.
    function vulSterren(vak, aantal, metBurst) {
        if (!vak || vak.childElementCount) return;
        const fragment = document.createDocumentFragment();
        for (let i = 0; i < aantal; i += 1) {
            const ster = document.createElement('i');
            ster.style.setProperty('--x', (4 + Math.random() * 92).toFixed(1) + '%');
            ster.style.setProperty('--y', (4 + Math.random() * 92).toFixed(1) + '%');
            ster.style.setProperty('--s', (3 + Math.random() * 6).toFixed(1) + 'px');
            ster.style.setProperty('--d', (-Math.random() * 4).toFixed(2) + 's');
            ster.style.setProperty('--t', (2.2 + Math.random() * 2.6).toFixed(2) + 's');
            if (metBurst) {
                const hoek = (Math.PI * 2 * i) / aantal + (Math.random() - 0.5) * 0.6;
                const ver = 70 + Math.random() * 120;
                ster.style.setProperty('--ux', (Math.cos(hoek) * ver).toFixed(0) + 'px');
                ster.style.setProperty('--uy', (Math.sin(hoek) * ver).toFixed(0) + 'px');
                ster.style.setProperty('--r', (Math.random() * 90 - 45).toFixed(0) + 'deg');
            } else {
                ster.style.setProperty('--o', (0.45 + Math.random() * 0.4).toFixed(2));
            }
            fragment.appendChild(ster);
        }
        vak.appendChild(fragment);
    }

    function vulSchitter() {
        vulSterren(feestScene ? feestScene.querySelector('.obsidiaan-schitter') : null, 18, true);
    }

    // Sterretjes over de hele site als beloning: zodra de bezoeker "obsidiaan"
    // heeft geraden, liggen ze op willekeurige plekken over de pagina zelf.
    // Ze scrollen dus mee met de inhoud. De browser onthoudt dat voortaan.
    // Het woord zelf is de schakelaar: nog een keer raden zet ze aan of uit.
    const STERREN_SLEUTEL = 'obsidiaan-gevonden';
    const STERREN_UIT_SLEUTEL = 'obsidiaan-sterren-uit';
    const siteSterren = document.getElementById('site-sterren');

    function sterrenAlOntgrendeld() {
        try {
            return window.localStorage.getItem(STERREN_SLEUTEL) === '1';
        } catch (fout) {
            return false;
        }
    }

    function sterrenUitgezet() {
        try {
            return window.localStorage.getItem(STERREN_UIT_SLEUTEL) === '1';
        } catch (fout) {
            return false;
        }
    }

    function paginaHoogte() {
        const footer = document.querySelector('footer');
        const onderkant = footer
            ? footer.getBoundingClientRect().bottom + window.scrollY
            : document.body.scrollHeight;
        return Math.max(window.innerHeight, Math.ceil(onderkant));
    }

    function zetSterrenHoogte() {
        if (!siteSterren) return;
        siteSterren.style.height = paginaHoogte() + 'px';
    }

    function vulSiteSterren() {
        if (!siteSterren || siteSterren.childElementCount) return;
        const hoogte = paginaHoogte();
        const breedte = document.documentElement.clientWidth || window.innerWidth;
        const aantal = Math.max(28, Math.min(120, Math.round((breedte * hoogte) / 85000)));
        vulSterren(siteSterren, aantal, false);
    }

    function werkSterrenUi() {
        const ontgrendeld = sterrenAlOntgrendeld();
        const uit = sterrenUitgezet();
        if (!siteSterren) return;
        if (ontgrendeld && !uit) {
            vulSiteSterren();
            zetSterrenHoogte();
            siteSterren.hidden = false;
        } else {
            siteSterren.hidden = true;
        }
    }

    // Houd de sterrenlaag even hoog als de pagina, ook na filteren of draaien.
    if (siteSterren) {
        zetSterrenHoogte();
        window.addEventListener('resize', () => {
            if (!siteSterren.hidden) zetSterrenHoogte();
        });
        if ('ResizeObserver' in window) {
            const kijker = new ResizeObserver(() => {
                if (!siteSterren.hidden) zetSterrenHoogte();
            });
            kijker.observe(document.body);
        }
    }

    werkSterrenUi();

    function toonFeest() {
        if (!feestScene) {
            planTerug();
            return;
        }
        feest = true;
        klokPauze();
        terugResterend = 0;
        window.clearTimeout(feestSluit);
        feestSluit = 0;
        vulSchitter();
        if (siteSterren) {
            // Eerste keer: sterren aan. Daarna wisselt elke keer dat je het
            // woord opnieuw spelt: aan, uit, aan, enzovoort.
            const wasOntgrendeld = sterrenAlOntgrendeld();
            const nuUit = wasOntgrendeld ? !sterrenUitgezet() : false;
            try {
                window.localStorage.setItem(STERREN_SLEUTEL, '1');
                window.localStorage.setItem(STERREN_UIT_SLEUTEL, nuUit ? '1' : '0');
            } catch (fout) { /* geen opslag */ }
            werkSterrenUi();
        }
        feestScene.hidden = false;
        feestScene.classList.remove('is-aan', 'is-slot');
        void feestScene.offsetWidth;   // de beginsituatie meteen doorvoeren
        feestScene.classList.add('is-aan');
        document.documentElement.classList.add('obsidiaan-open');
        document.documentElement.style.overflow = 'hidden';
        feestPagina.forEach((el) => { el.inert = true; });
        try { feestScene.focus({ preventScroll: true }); } catch (fout) { /* oude browser */ }
        speelFeestGeluid();
    }

    function sluitFeest() {
        if (!feest || !feestScene || feestSluit) return;
        feest = false;
        const rustig = window.matchMedia
            && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        feestScene.classList.add('is-slot');   // korte uitbarsting voordat het beeld weggaat
        if (rustig) {
            herstelNaam();
        } else {
            // Na de uitbarsting staat de naam al klaar, nog onzichtbaar;
            // bij het weggaan van het beeld komen de letters omhoog.
            window.setTimeout(herstelNaamVoorEntree, SLUIT_BURST);
        }
        feestSluit = window.setTimeout(() => {
            feestSluit = 0;
            feestScene.hidden = true;
            feestScene.classList.remove('is-aan', 'is-slot');
            document.documentElement.classList.remove('obsidiaan-open');
            document.documentElement.style.overflow = '';
            feestPagina.forEach((el) => { el.inert = false; });
            if (!rustig) document.documentElement.classList.remove('naam-wacht');
        }, rustig ? SLUIT_RUSTIG : SLUIT_WEG);
    }

    if (feestScene) {
        feestScene.addEventListener('click', sluitFeest);
        document.addEventListener('keydown', (e) => {
            if (feest && (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                sluitFeest();
            }
        });
    }

    naam.addEventListener('pointerdown', (e) => {
        const el = e.target.closest ? e.target.closest('.letter') : null;
        if (!el || e.button !== 0) return;

        // vasthouden telt als bezig: de klok voor terugzetten staat even stil
        klokPauze();
        bereidFeestGeluidVoor();
        const s = maakStaat(el);
        // pak je hem opnieuw vast terwijl hij nog terugveert? Dan stopt dat eerst
        if (s.veerLoop) { cancelAnimationFrame(s.veerLoop); s.veerLoop = 0; }
        const kader = el.getBoundingClientRect();
        sleept = true;
        s.sleep = {
            id: e.pointerId,
            begon: performance.now(),
            startX: e.clientX - s.x,
            startY: e.clientY - s.y,
            ruw: { x: 0, y: 0 },
            zacht: { x: 0, y: 0 },
            spanningSinds: 0,
            fase: Math.random() * Math.PI * 2,
            geluidGehad: false,
            terugTimer: 0,
            tikTimer: 0,
            minX: RAND - kader.left,
            maxX: window.innerWidth - RAND - kader.right,
        };
        el.classList.add('is-sleep');
        try { el.setPointerCapture(e.pointerId); } catch (fout) { /* oude browser */ }

        // De browser staat geluid pas toe na een klik. Daarom zetten we het
        // geluid hier alvast klaar (onhoorbaar) en niet pas bij het trillen.
        if (!looptErGeluid()) {
            const klaar = GELUIDEN[0].play();
            if (klaar && klaar.catch) klaar.catch(() => {});
            window.setTimeout(() => {
                if (!GELUIDEN[0].paused && GELUIDEN[0].currentTime < 0.3 && vol.lees(GELUIDEN[0]) === 0) {
                    GELUIDEN[0].pause();
                    GELUIDEN[0].currentTime = 0;
                }
            }, 60);
        }
        trilLoop(el);
    });

    naam.addEventListener('pointermove', (e) => {
        const el = document.querySelector('.letter.is-sleep');
        if (!el) return;
        const s = maakStaat(el);
        if (!s.sleep || e.pointerId !== s.sleep.id) return;

        s.sleep.ruw = { x: e.clientX - s.sleep.startX, y: e.clientY - s.sleep.startY };

        const zachtRek = rekUit(s.sleep.ruw);
        zachtRek.x = Math.max(s.sleep.minX, Math.min(s.sleep.maxX, zachtRek.x));
        s.sleep.zacht = zachtRek;

        tekenSleep(el);
        if (!s.loop) trilLoop(el);
    });

    function stopTimers(s) {
        if (!s.sleep) return;
        if (s.sleep.terugTimer) { clearTimeout(s.sleep.terugTimer); s.sleep.terugTimer = 0; }
        if (s.sleep.tikTimer) { clearTimeout(s.sleep.tikTimer); s.sleep.tikTimer = 0; }
    }

    // laat de letter los terwijl je hem nog vasthoudt
    function forceerTerug(el) {
        if (!el.classList.contains('is-sleep')) return;
        laatLos(el);
    }

    function stopSleep() {
        const el = document.querySelector('.letter.is-sleep');
        if (!el) {
            sleept = false;
            stopGeluid();
            return;
        }
        laatLos(el);
    }

    naam.addEventListener('pointerup', stopSleep);
    naam.addEventListener('pointercancel', stopSleep);
    naam.addEventListener('lostpointercapture', stopSleep);
    naam.addEventListener('dragstart', (e) => e.preventDefault());

    // ook als je buiten de naam of buiten het venster loslaat
    window.addEventListener('pointerup', stopSleep);
    window.addEventListener('pointercancel', stopSleep);
    window.addEventListener('blur', () => { if (sleept) stopSleep(); });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) hardStopGeluid();
        if (document.hidden && sleept) stopSleep();
    });

    // vangnet: er mag nooit geluid blijven lopen zonder dat je iets vasthoudt
    window.setInterval(() => {
        if (!document.querySelector('.letter.is-sleep') && looptErGeluid()) {
            hardStopGeluid();
        }
    }, 800);
})();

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

    const GELUIDEN = ['1', '2', '3'].map((nr) => {
        const a = new Audio('assets/audio/' + GELUID_MAP + nr + '.m4a' + GELUID_VERSIE);
        a.preload = 'auto';
        a.volume = 0;
        const klaar = () => { tikBezig.delete(a); werkGeluidVlag(); };
        a.addEventListener('play', () => { tikBezig.add(a); werkGeluidVlag(); });
        a.addEventListener('pause', klaar);
        a.addEventListener('ended', () => { a.volume = 0; klaar(); });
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
        a.volume = 0;
        const belofte = a.play();
        if (belofte && belofte.catch) belofte.catch(() => {});
        if (!a.paused) { tikBezig.add(a); werkGeluidVlag(); }

        // zachtjes opkomen in plaats van hard beginnen
        let stap = 0;
        const omhoog = () => {
            stap += 1;
            if (!a.paused) a.volume = Math.min(doelVolume, a.volume + doelVolume / 4);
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
            a.volume = 0;
        });
        tikBezig.clear();
        werkGeluidVlag();
    }

    function stopGeluid() {
        const spelend = GELUIDEN.filter((a) => !a.paused && a.volume > 0.01);
        if (!spelend.length) {
            hardStopGeluid();
            return;
        }
        // korte fade met timers: die werken ook als het tabblad even stil staat
        const demp = (stap) => {
            spelend.forEach((a) => {
                if (!a.paused) a.volume = Math.max(0, a.volume * 0.5);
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

        const afstand = Math.min(Math.hypot(s.x, s.y), 460);
        const k = 250 + afstand * 1.7;   // verder weg = harder terugschieten
        const c = 16 + afstand * 0.02;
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

    naam.addEventListener('pointerdown', (e) => {
        const el = e.target.closest ? e.target.closest('.letter') : null;
        if (!el || e.button !== 0) return;

        const s = maakStaat(el);
        // pak je hem opnieuw vast terwijl hij nog terugveert? Dan stopt dat eerst
        if (s.veerLoop) { cancelAnimationFrame(s.veerLoop); s.veerLoop = 0; }
        const kader = el.getBoundingClientRect();
        sleept = true;
        s.sleep = {
            id: e.pointerId,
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
                if (!GELUIDEN[0].paused && GELUIDEN[0].currentTime < 0.3 && GELUIDEN[0].volume === 0) {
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
        const s = maakStaat(el);
        el.classList.remove('is-sleep');
        sleept = false;
        stopTimers(s);
        if (s.sleep && el.hasPointerCapture(s.sleep.id)) {
            try { el.releasePointerCapture(s.sleep.id); } catch (fout) { /* al los */ }
        }
        veerTerug(el);
    }

    function stopSleep() {
        const el = document.querySelector('.letter.is-sleep');
        if (!el) {
            sleept = false;
            stopGeluid();
            return;
        }
        const s = maakStaat(el);
        stopTimers(s);
        el.classList.remove('is-sleep');
        sleept = false;
        if (s.sleep && el.hasPointerCapture(s.sleep.id)) {
            try { el.releasePointerCapture(s.sleep.id); } catch (fout) { /* al los */ }
        }
        veerTerug(el);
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

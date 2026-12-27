// ═══════════════════════════════════════════
// Hulpjes voor oudere browsers en iPhone
// ═══════════════════════════════════════════
// Oude Safari kent addEventListener op een media query nog niet.
function luisterMedia(mq, fn) {
    if (mq.addEventListener) mq.addEventListener('change', fn);
    else if (mq.addListener) mq.addListener(fn);
}
// Zonder getAnimations zijn er gewoon geen lopende animaties om te stoppen.
if (window.Element && !Element.prototype.getAnimations) {
    Element.prototype.getAnimations = function () { return []; };
}

// Op iPhone en iPad kan een site het volume van geluid niet zelf zetten:
// media.volume wordt daar genegeerd en blijft altijd 1. Daar sturen we het
// geluid door een volumeknop van de browser zelf (Web Audio). Elders blijft
// het gewoon media.volume.
const geluidVolume = (() => {
    const gewoon = { zet(el, v) { el.volume = v; }, lees(el) { return el.volume; } };
    let vast = false;
    try {
        const proef = document.createElement('audio');
        proef.volume = 0.5;
        vast = Math.abs(proef.volume - 0.5) > 0.01;
    } catch (fout) { vast = true; }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!vast || !Ctx) return gewoon;

    let ctx = null;
    const knoppen = new WeakMap();
    function knop(el) {
        if (knoppen.has(el)) return knoppen.get(el);
        let gain = null;
        try {
            if (!ctx) ctx = new Ctx();
            const bron = ctx.createMediaElementSource(el);
            gain = ctx.createGain();
            bron.connect(gain);
            gain.connect(ctx.destination);
        } catch (fout) { gain = null; }
        knoppen.set(el, gain);
        return gain;
    }
    // Wakker maken mag alleen na een tik. Elk geluid start na een tik en zet
    // vlak daarvoor zijn volume, dus daar proberen we het.
    function wek() {
        if (ctx && ctx.state !== 'running') {
            try { const p = ctx.resume(); if (p && p.catch) p.catch(() => {}); } catch (fout) { /* niet erg */ }
        }
    }
    return {
        zet(el, v) {
            const g = knop(el);
            if (!g) { el.volume = v; return; }
            g.gain.value = Math.max(0, Math.min(1, v));
            wek();
        },
        lees(el) {
            const g = knop(el);
            return g ? g.gain.value : el.volume;
        },
    };
})();

// ═══════════════════════════════════════════
// Image Protection
// ═══════════════════════════════════════════
// Let op: dit maakt kopiëren en opslaan lastiger, maar het kan niet
// volledig worden tegengehouden. Een schermafbeelding of de bestanden via
// de browser bekijken blijft altijd mogelijk.
const beschermdWerk = 'img, .gallery-item, .about-card, .lightbox';

// Geen rechtsklikmenu op afbeeldingen, werkkaarten en de fotoviewer.
document.addEventListener('contextmenu', (e) => {
    if (e.target && e.target.closest && e.target.closest(beschermdWerk)) {
        e.preventDefault();
    }
});

// Afbeeldingen niet kunnen slepen, ook niet via een link of kaart eromheen.
document.querySelectorAll('img').forEach(img => {
    img.setAttribute('draggable', 'false');
});
document.addEventListener('dragstart', (e) => {
    if (e.target && e.target.closest && e.target.closest(beschermdWerk)) {
        e.preventDefault();
    }
});

// Geen tekst of afbeeldingen uit het werk kopiëren of knippen. In het
// contactformulier en de gewone tekst blijft kopiëren gewoon werken.
function selectieBevatWerk(selectie) {
    if (!selectie || selectie.isCollapsed || !selectie.rangeCount) return false;
    const bereik = selectie.getRangeAt(0);
    const inBeschermdDeel = (node) => {
        const el = node && (node.nodeType === 1 ? node : node.parentElement);
        return !!(el && el.closest && el.closest('.gallery, .lightbox, .about-card, .about-photo-wrap'));
    };
    if (inBeschermdDeel(bereik.startContainer) || inBeschermdDeel(bereik.endContainer)) return true;
    const stuk = bereik.cloneContents();
    return !!(stuk && stuk.querySelector && stuk.querySelector('img'));
}

['copy', 'cut'].forEach(type => {
    document.addEventListener(type, (e) => {
        const doel = e.target;
        if (doel && doel.closest && doel.closest('input, textarea, [contenteditable="true"]')) return;
        if (selectieBevatWerk(window.getSelection())) e.preventDefault();
    });
});

// Opslaan en broncode bekijken via sneltoetsen blokkeren, ook op Mac.
document.addEventListener('keydown', (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const toets = (e.key || '').toLowerCase();
    if (toets === 's' || toets === 'u') {
        e.preventDefault();
    }
});

// ═══════════════════════════════════════════
// Scroll Progress Bar
// ═══════════════════════════════════════════
const scrollProgress = document.querySelector('.scroll-progress');

let scrollTicking = false;

function updateScrollProgress() {
    const scrollTop = window.scrollY;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const scrollPercent = (scrollTop / docHeight) * 100;
    scrollProgress.style.transform = `scaleX(${Math.min(1, Math.max(0, scrollPercent / 100))})`;
}

// ═══════════════════════════════════════════
// Gallery Progress Bar (side)
// ═══════════════════════════════════════════
const gallerySection = document.querySelector('.gallery');
const galleryProgressContainer = document.querySelector('.gallery-progress');
const galleryProgressBar = document.querySelector('.gallery-progress-bar');

function updateGalleryProgress() {
    const galleryRect = gallerySection.getBoundingClientRect();
    const galleryTop = galleryRect.top;
    const galleryHeight = galleryRect.height;
    const windowHeight = window.innerHeight;

    // Only show when truly inside gallery (with offset)
    const enterOffset = 200;  // Appears 200px after entering gallery
    const exitOffset = 150;   // Disappears 150px before leaving gallery

    const galleryEntered = galleryTop < windowHeight - enterOffset;
    const galleryNotLeft = galleryTop + galleryHeight > exitOffset;

    if (galleryEntered && galleryNotLeft) {
        galleryProgressContainer.classList.add('visible');

        // Calculate progress (only within gallery bounds)
        const startProgress = windowHeight - enterOffset;
        const endProgress = -galleryHeight + exitOffset;
        const range = startProgress - endProgress;
        const current = galleryTop;
        const progress = Math.min(100, Math.max(0, ((startProgress - current) / range) * 100));
        galleryProgressBar.style.transform = `scaleY(${progress / 100})`;
    } else {
        galleryProgressContainer.classList.remove('visible');
    }
}

function onScroll() {
    if (!scrollTicking) {
        requestAnimationFrame(() => {
            updateScrollProgress();
            updateGalleryProgress();
            scrollTicking = false;
        });
        scrollTicking = true;
    }
}

window.addEventListener('scroll', onScroll, { passive: true });
updateScrollProgress();
updateGalleryProgress();

// ═══════════════════════════════════════════
// Custom Cursor
// ═══════════════════════════════════════════
const cursor = document.querySelector('.cursor');
const cursorDot = document.querySelector('.cursor-dot');

let mouseX = 0, mouseY = 0;
let cursorX = 0, cursorY = 0;
let cursorLoop = 0;
let cursorGeplaatst = false;
let cursorActief = true;

// De cursor volgt de muis alleen zolang hij nog moet bijwerken. Vroeger liep
// er altijd een lus op 60 beelden per seconde, ook als de muis stilstond of
// het venster niet actief was. Dat kostte onnodig veel rekenkracht.
function animateCursor() {
    cursorLoop = 0;
    if (!cursorActief || document.hidden) return;

    const dx = mouseX - cursorX;
    const dy = mouseY - cursorY;

    if (Math.abs(dx) < 0.15 && Math.abs(dy) < 0.15) {
        cursorX = mouseX;
        cursorY = mouseY;
        cursor.style.translate = `${cursorX}px ${cursorY}px`;
        return;
    }

    cursorX += dx * 0.15;
    cursorY += dy * 0.15;
    cursor.style.translate = `${cursorX}px ${cursorY}px`;
    cursorLoop = requestAnimationFrame(animateCursor);
}

function startCursorLoop() {
    const html = document.documentElement;
    if (html.classList.contains('is-stil') || html.classList.contains('is-idle')) return;
    cursorActief = true;
    if (!cursorLoop && cursorGeplaatst && !document.hidden) {
        cursorLoop = requestAnimationFrame(animateCursor);
    }
}

function stopCursorLoop() {
    cursorActief = false;
    if (cursorLoop) {
        cancelAnimationFrame(cursorLoop);
        cursorLoop = 0;
    }
}

// Verlaat de muis het venster, dan verdwijnt de eigen cursor. Anders blijft hij
// hangen aan de rand. Kom je terug (mousemove), dan staat hij er meteen weer.
document.documentElement.addEventListener('mouseleave', () => {
    document.documentElement.classList.add('cursor-buiten');
});
// Safari geeft bij het verlaten van het venster soms geen mouseleave, maar wel
// een mouseout zonder doel. Zo werkt het daar ook.
window.addEventListener('mouseout', (e) => {
    if (!e.relatedTarget) document.documentElement.classList.add('cursor-buiten');
});

document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    document.documentElement.classList.remove('cursor-buiten');
    document.documentElement.classList.add('cursor-actief');

    // Small dot follows instantly
    cursorDot.style.translate = `${mouseX}px ${mouseY}px`;

    if (!cursorGeplaatst) {
        cursorGeplaatst = true;
        cursorX = mouseX;
        cursorY = mouseY;
        cursor.style.translate = `${cursorX}px ${cursorY}px`;
    }
    startCursorLoop();
});

// Pauzeer alle doorlopende CSS-animaties en de cursorlus zodra het tabblad of
// venster niet actief is. Kom je terug, dan gaan ze gewoon weer verder.
function zetPaginaStil(stil) {
    document.documentElement.classList.toggle('is-stil', stil);
    if (stil) stopCursorLoop();
}

// Staat de muziek aan als je het tabblad verlaat? Dan pauzeren we hem en gaan
// we bij terugkomst verder waar hij was. Zo speelt er niets af op de
// achtergrond en kost het geen rekenkracht.
let muziekVerderNaStil = false;

document.addEventListener('visibilitychange', () => {
    zetPaginaStil(document.hidden);

    if (document.hidden) {
        if (bgAudio && !bgAudio.paused) {
            muziekVerderNaStil = true;
            bgAudio.pause();
        }
        return;
    }

    cursorActief = true;
    if (muziekVerderNaStil) {
        muziekVerderNaStil = false;
        const verder = bgAudio.play();
        // Sommige browsers willen eerst een klik. Lukt het niet, dan blijft de
        // muziek uit tot de bezoeker zelf op de muziekknop klikt.
        if (verder && verder.catch) verder.catch(() => { /* niets */ });
    }
    meldInvoer();
});
window.addEventListener('blur', () => zetPaginaStil(true));
window.addEventListener('focus', () => {
    if (!document.hidden) {
        zetPaginaStil(false);
        cursorActief = true;
        meldInvoer();
    }
});
if (document.hidden) zetPaginaStil(true);

// Onderdelen die je niet ziet, hoeven niet te bewegen. Ze staan stil tot ze bijna
// in beeld komen. Zo houdt de browser zijn kracht over voor wat je wel ziet.
if ('IntersectionObserver' in window) {
    const beeldKijker = new IntersectionObserver((meldingen) => {
        meldingen.forEach((m) => m.target.classList.toggle('buiten-beeld', !m.isIntersecting));
    }, { rootMargin: '300px 0px' });
    document.querySelectorAll('main section, .animated-banner').forEach((deel) => beeldKijker.observe(deel));
}

// Ook elke losse versiering met een eindeloze animatie (zwevende vormen, gloed,
// bubbels) krijgt een eigen kijker. Staat hij buiten beeld, dan staat hij stil.
// Een animatie die je niet ziet, kan de videokaart niet overnemen; dan rekende de
// browser hem 60 keer per seconde voor niets uit.
if ('IntersectionObserver' in window && document.getAnimations) {
    // Chrome geeft een animatie alleen aan de videokaart als het element op dat
    // moment echt getekend wordt. Begint hij terwijl hij nog onzichtbaar is (tijdens
    // de intro, of vlak voor het infaden), dan blijft hij voorgoed op de processor.
    // Daarom: is hij echt in beeld, dan zetten we hem twee beeldjes stil en weer
    // aan. Dat zie je niet, maar dan kijkt de browser opnieuw.
    const inBeeld = new WeakMap();
    const herstart = (el) => {
        if (!inBeeld.get(el)) return;
        if (document.documentElement.dataset.intro === '1') { window.setTimeout(() => herstart(el), 1000); return; } // eerst de intro
        el.classList.add('herstart');
        requestAnimationFrame(() => requestAnimationFrame(() => el.classList.remove('herstart')));
    };
    const versieringKijker = new IntersectionObserver((meldingen) => {
        meldingen.forEach((m) => {
            m.target.classList.toggle('buiten-beeld', !m.isIntersecting);
            inBeeld.set(m.target, m.isIntersecting);
            if (m.isIntersecting) window.setTimeout(() => herstart(m.target), 1200); // na het infaden
        });
    }, { rootMargin: '120px 0px' });
    const bekeken = new WeakSet();
    const zoekVersiering = () => {
        document.getAnimations().forEach((a) => {
            const el = a.effect && a.effect.target;
            const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : null;
            if (!el || !t || t.iterations !== Infinity || bekeken.has(el)) return;
            const r = el.getBoundingClientRect();
            if (!r.width && !r.height) return; // geen eigen vlak: dan laten we hem met rust
            bekeken.add(el);
            versieringKijker.observe(el);
        });
    };
    // Na de intro en daarna af en toe: zo doen nieuwe versieringen ook mee.
    window.setTimeout(zoekVersiering, 1500);
    window.setTimeout(zoekVersiering, 5000);
    let zoekTimer = 0;
    window.addEventListener('scroll', () => { window.clearTimeout(zoekTimer); zoekTimer = window.setTimeout(zoekVersiering, 600); }, { passive: true });
}

// ═══════════════════════════════════════════
// Ruststand bij stilte
// ═══════════════════════════════════════════
// Doe je een tijdje niets (geen muis, geen toets, geen scroll), dan pauzeren
// alle doorlopende animaties, net als wanneer het venster niet actief is. Zo
// gebruikt de pagina geen rekenkracht en batterij terwijl je niets doet. Een
// klein beetje beweging of één toets en alles loopt meteen weer.
const RUST_NA = 60000;   // milliseconden zonder invoer voordat de ruststand ingaat
let rustTimer = 0;

function zetRuststand(aan) {
    document.documentElement.classList.toggle('is-idle', aan);
    if (aan) stopCursorLoop();
}

function meldInvoer() {
    if (document.documentElement.classList.contains('is-idle')) zetRuststand(false);
    window.clearTimeout(rustTimer);
    rustTimer = window.setTimeout(() => {
        if (!document.hidden) zetRuststand(true);
    }, RUST_NA);
}

['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart', 'scroll'].forEach((soort) => {
    window.addEventListener(soort, meldInvoer, { passive: true });
});
meldInvoer();

// Hover effect on interactive elements. Eén luisteraar op de pagina in plaats
// van een aparte luisteraar op elke knop en link. Dat is lichter, en werkt ook
// voor knoppen die later ontstaan.
const hoverKies = 'a, button, .gallery-item, .project-card, .lightbox-close, .lightbox-nav';

function hoverElement(el) {
    return el && el.closest ? el.closest(hoverKies) : null;
}

document.addEventListener('pointerover', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const doel = hoverElement(e.target);
    if (doel && hoverElement(e.relatedTarget) !== doel) cursor.classList.add('hover');
});

document.addEventListener('pointerout', (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    const doel = hoverElement(e.target);
    if (doel && hoverElement(e.relatedTarget) !== doel) cursor.classList.remove('hover');
});

// ═══════════════════════════════════════════
// Scroll Animations
// ═══════════════════════════════════════════
// Wat in beeld komt, schuift tevoorschijn. We meten dat zelf bij het scrollen
// in plaats van het aan een IntersectionObserver over te laten: die melding
// komt niet in elke browser of omgeving door, en dan blijft de tekst op
// opacity 0 staan. Zo is de sectie altijd te lezen.
let nogTeOnthullen = [...document.querySelectorAll('.fade-in')];

function onthulWatInBeeldStaat() {
    if (!nogTeOnthullen.length) return;

    const grens = window.innerHeight - 50;

    nogTeOnthullen = nogTeOnthullen.filter((el) => {
        const box = el.getBoundingClientRect();
        const inBeeld = box.top < grens && box.bottom > 0;
        if (inBeeld) el.classList.add('visible');
        return !inBeeld;
    });
}

// Geen requestAnimationFrame: dat wacht op een beeldtick, en als die uitblijft
// blijft de tekst onzichtbaar. Tien elementen meten is op zichzelf al snel.
window.addEventListener('scroll', onthulWatInBeeldStaat, { passive: true });
window.addEventListener('resize', onthulWatInBeeldStaat);
window.addEventListener('load', onthulWatInBeeldStaat);
window.addEventListener('pageshow', onthulWatInBeeldStaat);
onthulWatInBeeldStaat();

// ═══════════════════════════════════════════
// Image Fade-in on Load
// ═══════════════════════════════════════════
document.querySelectorAll('.gallery-item img').forEach(img => {
    if (img.complete) {
        img.classList.add('loaded');
    } else {
        img.addEventListener('load', () => img.classList.add('loaded'), { once: true });
        img.addEventListener('error', () => img.classList.add('loaded'), { once: true });
    }
});

// ═══════════════════════════════════════════
// Smooth Scrolling
// ═══════════════════════════════════════════
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            // Wie "beweging verminderen" aan heeft staan, springt meteen naar de
            // sectie in plaats van er rustig naartoe te schuiven.
            const geenBeweging = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
            // Staat het mobiele menu nog open, dan houdt dat de pagina op slot en
            // kan de browser niet schuiven. Eerst dicht, dan pas springen.
            sluitMenu();
            target.scrollIntoView({
                behavior: geenBeweging ? 'instant' : 'smooth',
                block: 'start'
            });
        }
    });
});

// ═══════════════════════════════════════════
// Form Submission
// ═══════════════════════════════════════════
const form = document.querySelector('.contact-form');
const formStatus = document.querySelector('.form-status');

if (form) {
    const formKnop = form.querySelector('.btn');
    // Onthoud de vaste knoptekst. Anders zou een fout na een eerdere
    // geslaagde verzending "Verstuurd" blijven staan in plaats van "Verstuur bericht".
    const origineleKnopTekst = formKnop.textContent;

    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        const btn = formKnop;

        btn.disabled = true;
        btn.textContent = 'Versturen…';
        formStatus.dataset.staat = '';
        formStatus.textContent = 'Versturen…';

        // Alvast klaarzetten tijdens de klik; de browser staat geluid pas toe
        // na een klik of aanraking.
        zorgFormAudio();

        try {
            // De action van het formulier is het Formspree-endpoint: daar gaat het
            // bericht echt naartoe (met fetch, zodat je op de pagina blijft).
            const antwoord = await fetch(form.action, {
                method: 'POST',
                body: new FormData(form),
                headers: { Accept: 'application/json' }
            });

            if (!antwoord.ok) throw new Error('Status ' + antwoord.status);

            form.reset();
            formStatus.dataset.staat = 'goed';
            formStatus.textContent = 'Bedankt, je bericht is verstuurd. Ik reageer meestal binnen twee dagen.';
            btn.textContent = 'Verstuurd';
            speelFormGeluid(true);
        } catch (fout) {
            formStatus.dataset.staat = 'fout';
            formStatus.textContent = 'Versturen lukte niet. Probeer het nog eens of mail naar Boan.Lardinois@student.gildeopleidingen.nl.';
            btn.textContent = origineleKnopTekst;
            speelFormGeluid(false);
        } finally {
            btn.disabled = false;
        }
    });
}

// ═══════════════════════════════════════════
// Sterren bij het versturen
// ═══════════════════════════════════════════
const STERREN_KLEUREN = ['#a77bff', '#c9b0ff', '#8b5cf6', '#ffffff', '#9ad8ff'];

function pakSterkleur() {
    return STERREN_KLEUREN[Math.floor(Math.random() * STERREN_KLEUREN.length)];
}

// Bij "Verstuur bericht" spat er een groot feest van sterren uit de knop,
// met een paarse ring en een korte stoot van de knop zelf.
if (form) {
    const verstuurKnop = form.querySelector('.btn');

    if (verstuurKnop) {
        verstuurKnop.addEventListener('click', () => {
            if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
            // Staat er nog een vak leeg, dan verstuurt de browser niets. Dan
            // laten we het feest ook achterwege.
            if (!form.checkValidity()) return;

            const box = verstuurKnop.getBoundingClientRect();
            const middenX = box.left + box.width / 2;
            const middenY = box.top + box.height / 2;

            // De ring groeit vanuit de knop naar buiten.
            const ring = document.createElement('span');
            ring.className = 'verstuur-ring';
            ring.style.left = middenX.toFixed(1) + 'px';
            ring.style.top = middenY.toFixed(1) + 'px';
            ring.style.width = box.width.toFixed(1) + 'px';
            ring.style.height = box.height.toFixed(1) + 'px';
            document.body.appendChild(ring);
            setTimeout(() => ring.remove(), 900);

            // De knop zelf geeft een korte stoot.
            verstuurKnop.classList.remove('is-feest');
            void verstuurKnop.offsetWidth;
            verstuurKnop.classList.add('is-feest');
            setTimeout(() => verstuurKnop.classList.remove('is-feest'), 600);

            // 28 sterren sproeien in het rond, groot en klein door elkaar.
            for (let i = 0; i < 28; i++) {
                const ster = document.createElement('span');
                ster.className = 'verstuur-ster';
                const maat = 6 + Math.random() * 10;
                const hoek = Math.random() * Math.PI * 2;
                const afstand = 70 + Math.random() * 120;
                const dx = Math.cos(hoek) * afstand;
                const dy = Math.sin(hoek) * afstand * 0.85 - 30;
                const dr = Math.random() * 360 - 180;

                ster.style.width = maat.toFixed(1) + 'px';
                ster.style.height = maat.toFixed(1) + 'px';
                ster.style.left = (middenX + (Math.random() - 0.5) * box.width * 0.8).toFixed(1) + 'px';
                ster.style.top = (middenY + (Math.random() - 0.5) * box.height * 0.5).toFixed(1) + 'px';
                ster.style.setProperty('--mx', (dx * 0.7).toFixed(1) + 'px');
                ster.style.setProperty('--my', (dy * 0.7 - 14).toFixed(1) + 'px');
                ster.style.setProperty('--dx', dx.toFixed(1) + 'px');
                // De zwaartekracht trekt ze aan het eind een beetje omlaag.
                ster.style.setProperty('--dy', (dy + 34).toFixed(1) + 'px');
                ster.style.setProperty('--dr', dr.toFixed(0) + 'deg');
                ster.style.setProperty('--half', (dr * 0.5).toFixed(0) + 'deg');
                ster.style.setProperty('--piek', (1 + Math.random() * 0.5).toFixed(2));
                ster.style.setProperty('--tijd', (0.85 + Math.random() * 0.45).toFixed(2) + 's');
                ster.style.setProperty('--wacht', (Math.random() * 0.09).toFixed(2) + 's');
                ster.style.setProperty('--sterkleur', pakSterkleur());

                document.body.appendChild(ster);
                setTimeout(() => ster.remove(), 1600);
            }
        });
    }
}

// ═══════════════════════════════════════════
// Click Ripple Effect
// ═══════════════════════════════════════════
document.addEventListener('click', (e) => {
    const ripple = document.createElement('div');
    ripple.style.cssText = `
        position: fixed;
        width: 20px;
        height: 20px;
        background: rgba(95, 13, 242, 0.3);
        border-radius: 50%;
        pointer-events: none;
        z-index: 9998;
        transform: translate(-50%, -50%);
        left: ${e.clientX}px;
        top: ${e.clientY}px;
        animation: rippleEffect 0.6s ease-out forwards;
    `;
    document.body.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
});

// Add ripple animation to stylesheet
const style = document.createElement('style');
style.textContent = `
    @keyframes rippleEffect {
        to {
            transform: translate(-50%, -50%) scale(4);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// ═══════════════════════════════════════════
// Stagger Animation for Social Cards
// ═══════════════════════════════════════════
document.querySelectorAll('.social-card').forEach((card, index) => {
    card.style.transitionDelay = `${index * 0.1}s`;
});

// ═══════════════════════════════════════════
// Lightbox Gallery
// ═══════════════════════════════════════════
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightbox-img');
const lightboxOnder = document.getElementById('lightbox-img-onder');
const lightboxCounter = document.getElementById('lightbox-counter');
const lightboxCaption = document.getElementById('lightbox-caption');
const lightboxInfo = document.querySelector('.lightbox-info');
const closeBtn = document.getElementById('lightbox-close');
const prevBtn = document.getElementById('lightbox-prev');
const nextBtn = document.getElementById('lightbox-next');

const galleryItems = document.querySelectorAll('.gallery-item');
let actieveItems = [...galleryItems];   // wat er na het filter nog te zien is
let currentIndex = 0;

let focusVoorLightbox = null;

// Alles wat je op dat moment ziet, achter elkaar: een werk met meerdere
// pagina's levert elke pagina apart. Zo loop je na de laatste pagina van een
// werk vanzelf door naar het volgende werk, in plaats van binnen dat ene werk
// rond te blijven hangen.
let reeks = [];

function bouwReeks() {
    const lijst = [];

    actieveItems.forEach((item) => {
        const img = item.querySelector('img');
        const titel = item.dataset.titel || img.alt;
        const paginas = item.dataset.pages ? item.dataset.pages.split('|') : null;

        if (paginas) {
            paginas.forEach((bron, p) => {
                lijst.push({
                    bron,
                    alt: `${titel}, pagina ${p + 1} van ${paginas.length}`,
                });
            });
        } else {
            // In de tegel staat een kleinere versie; in de lightbox de volledige.
            lijst.push({ bron: img.dataset.vol || img.src, alt: img.alt });
        }
    });

    return lijst;
}

// Waar begint deze tegel in de reeks? Alles vóór hem telt zijn pagina's mee.
function beginVan(item) {
    let i = 0;
    const tot = actieveItems.indexOf(item);

    for (let n = 0; n < tot; n++) {
        const vorige = actieveItems[n];
        i += vorige.dataset.pages ? vorige.dataset.pages.split('|').length : 1;
    }

    return i;
}

// richting: 1 = volgende, -1 = vorige, 0 = openen. De foto schuift daarmee
// van de goede kant binnen.
function toonBeeld(richting = 0) {
    const beeld = reeks[currentIndex];
    lightboxCounter.textContent = `${currentIndex + 1} / ${reeks.length}`;
    wisselBeeld(beeld.bron, beeld.alt, richting);
    laadBurenVoor();
}

// Het nieuwe beeld wordt eerst opgehaald en pas daarna verwisseld. Zo blijft de
// huidige foto staan terwijl de volgende binnenkomt, in plaats van een lege
// flits. De teller is er voor als je snel doorklikt: alleen de laatste telt.
let wisselTeller = 0;

// Een swipe zoals een rij foto's: de oude foto schuift links het kader uit
// terwijl de nieuwe rechts binnenkomt. Beide bewegen even hard en blijven
// volop zichtbaar, dus je ziet geen flits en geen dubbele foto.
function wisselBeeld(bron, alt, richting = 0) {
    const beurt = ++wisselTeller;
    const rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const kanBewegen = !rustig && typeof lightboxImg.animate === 'function';
    const duurSwipe = kanBewegen ? 420 : 0;
    const duurIn = kanBewegen ? 220 : 0;
    const zacht = 'cubic-bezier(0.33, 0.6, 0.25, 1)';

    const plaats = () => {
        if (beurt !== wisselTeller) return;

        // Oude animaties eerst opruimen, anders blijft een vorige stand hangen.
        [lightboxImg, lightboxOnder].forEach((el) => {
            if (el) el.getAnimations().forEach((a) => a.cancel());
        });

        const hadBeeld = Boolean(lightboxImg.getAttribute('src'));
        const kader = lightboxImg.parentElement;

        // De maat van het kader nu, en de maat die het moet worden. Zo groeit
        // of krimpt het kader rustig mee in plaats van meteen te verspringen
        // wanneer een liggende foto een staande wordt.
        const oudBreed = kader ? kader.clientWidth : 0;
        const oudHoog = kader ? kader.clientHeight : 0;
        let nieuwBreed = oudBreed;
        let nieuwHoog = oudHoog;

        if (kader && voor.naturalWidth) {
            const stijl = getComputedStyle(lightboxImg);
            const maxBreed = parseFloat(stijl.maxWidth) || Infinity;
            const maxHoog = parseFloat(stijl.maxHeight) || Infinity;
            const verhouding = voor.naturalWidth / voor.naturalHeight;
            nieuwBreed = Math.min(maxBreed, maxHoog * verhouding);
            nieuwHoog = nieuwBreed / verhouding;
        }

        // Afstand die de foto's samen afleggen: de breedste van de twee
        // kaders plus een randje, zodat de oude foto helemaal uit beeld gaat.
        const afstand = Math.round(Math.max(oudBreed, nieuwBreed) + 24);

        if (kader) {
            // Eerst de huidige maat vastleggen, dan pas oude animaties wissen.
            kader.getAnimations().forEach((a) => a.cancel());
            kader.style.width = oudBreed + 'px';
            kader.style.height = oudHoog + 'px';

            if (richting && hadBeeld && kanBewegen && nieuwBreed && nieuwHoog) {
                const groei = kader.animate(
                    [
                        { width: oudBreed + 'px', height: oudHoog + 'px' },
                        { width: nieuwBreed + 'px', height: nieuwHoog + 'px' },
                    ],
                    { duration: duurSwipe, easing: zacht, fill: 'forwards' }
                );
                // Klaar: laat het kader weer zelf de maat van de foto nemen.
                groei.finished.then(() => {
                    if (beurt !== wisselTeller) return;
                    kader.style.width = '';
                    kader.style.height = '';
                }).catch(() => {});
            } else {
                kader.style.width = '';
                kader.style.height = '';
            }
        }

        if (lightboxOnder && richting && hadBeeld) {
            // De oude foto schuift het kader uit.
            lightboxOnder.src = lightboxImg.src;
            lightboxOnder.style.opacity = '1';
            const uit = lightboxOnder.animate(
                kanBewegen
                    ? [
                        { transform: 'translateX(0)' },
                        { transform: `translateX(${-richting * afstand}px)` },
                    ]
                    : [{ opacity: 1 }, { opacity: 0 }],
                { duration: duurSwipe, easing: zacht, fill: 'forwards' }
            );
            // Na de beweging is hij klaar: wegwezen, anders blijft hij staan.
            uit.finished.then(() => {
                if (beurt === wisselTeller) lightboxOnder.style.opacity = '0';
            }).catch(() => {});
        } else if (lightboxOnder) {
            lightboxOnder.style.opacity = '0';
        }

        lightboxImg.src = bron;
        lightboxImg.alt = alt;

        // De beschrijving staat niet meer onder de foto; hij zit in de alt-tekst
        // van het beeld, zodat een schermlezer hem nog wel voorleest.
        if (lightboxCaption) lightboxCaption.textContent = alt;

        if (!richting) {
            // Bij openen: de foto komt zacht binnen.
            lightboxImg.animate(
                [{ opacity: 0 }, { opacity: 1 }],
                { duration: duurIn, easing: 'ease-out' }
            );
            return;
        }

        // De nieuwe foto komt van de andere kant binnenschuiven.
        lightboxImg.animate(
            kanBewegen
                ? [
                    { transform: `translateX(${richting * afstand}px)` },
                    { transform: 'translateX(0)' },
                ]
                : [{ opacity: 0 }, { opacity: 1 }],
            { duration: duurSwipe, easing: zacht }
        );
    };

    const klaar = () => {
        if (beurt !== wisselTeller) return;
        plaats();
    };

    const voor = new Image();
    voor.onload = klaar;
    voor.onerror = klaar;
    voor.src = bron;
}

// De buren alvast binnenhalen, zodat doorbladeren meteen doorloopt.
function laadBurenVoor() {
    if (reeks.length < 2) return;

    [currentIndex + 1, currentIndex - 1].forEach((i) => {
        const plek = (i + reeks.length) % reeks.length;
        const vast = new Image();
        vast.src = reeks[plek].bron;
    });
}

function aantalBeelden() {
    return reeks.length;
}

function openBij(item) {
    openReeks(bouwReeks(), beginVan(item));
}

function openReeks(lijst, begin) {
    reeks = lijst;
    currentIndex = begin;
    focusVoorLightbox = document.activeElement;
    toonBeeld();
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();

    // De cursor wordt wit in de lightbox, zodat hij op het donkere vlak te
    // zien blijft.
    cursor.style.borderColor = '#ffffff';
    cursorDot.style.background = '#ffffff';

    const lightboxButtons = document.querySelectorAll('.lightbox-close, .lightbox-nav');
    lightboxButtons.forEach(el => {
        el.addEventListener('mouseenter', () => cursor.classList.add('hover'));
        el.addEventListener('mouseleave', () => cursor.classList.remove('hover'));
    }, { once: true });
}

function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
    reeks = [];

    // Het kader weer zijn eigen maat laten nemen, zodat de volgende foto die
    // je opent niet in de vorm van de vorige begint.
    const kader = lightboxImg.parentElement;
    if (kader) {
        kader.getAnimations().forEach((a) => a.cancel());
        kader.style.width = '';
        kader.style.height = '';
    }

    // Terug naar de foto die je openklikte, niet naar boven aan de pagina
    if (focusVoorLightbox) {
        focusVoorLightbox.focus();
        focusVoorLightbox = null;
    }

    // Herstel cursor naar paars
    cursor.style.borderColor = '';
    cursorDot.style.background = '';
}

function showPrevImage() {
    currentIndex = (currentIndex - 1 + aantalBeelden()) % aantalBeelden();
    toonBeeld(-1);
}

function showNextImage() {
    currentIndex = (currentIndex + 1) % aantalBeelden();
    toonBeeld(1);
}

// Click on gallery item to open lightbox
galleryItems.forEach((item, index) => {
    const img = item.querySelector('img');
    const paginas = item.dataset.pages ? item.dataset.pages.split('|') : null;
    const titel = item.dataset.titel || img.alt || 'afbeelding ' + (index + 1);

    // De tegel is een echte <button>, dus Enter en spatie werken al vanzelf.
    item.setAttribute('aria-label', (paginas ? 'Blader door: ' : 'Vergroot: ') + titel);

    // Welke tegel je ook aanklikt, je komt in dezelfde doorlopende reeks
    // terecht: eerst alle pagina's van dit werk, daarna het volgende werk.
    item.addEventListener('click', () => openBij(item));
});

// De uitgelichte projecten: elk project bladert door zijn eigen foto's. De knop
// "Bekijk alle foto's" heeft de hele lijst; een losse foto begint op zijn plek.
document.querySelectorAll('.project').forEach((project) => {
    const lijst = project.dataset.fotos.split('|').map((regel) => {
        const [bron, alt] = regel.split('::');
        return { bron: `assets/projecten/groot/${bron}.jpg`, alt };
    });
    project.querySelectorAll('[data-foto]').forEach((knop) => {
        knop.addEventListener('click', () => {
            // pas bij het klikken kijken: de foto in het vak kan intussen gewisseld zijn
            const begin = lijst.findIndex((beeld) => beeld.bron.endsWith(`/${knop.dataset.foto}.jpg`));
            openReeks(lijst, Math.max(0, begin));
        });
    });
});

// Close lightbox
closeBtn.addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
});

// Navigate through images
prevBtn.addEventListener('click', showPrevImage);
nextBtn.addEventListener('click', showNextImage);

// ═══════════════════════════════════════════
// Vegen door de foto's (telefoon en tablet)
// ═══════════════════════════════════════════
// Een korte horizontale veeg gaat naar de vorige of volgende foto. Een tik
// (bijna geen beweging) of een verticale beweging doet niets, zodat je niet
// per ongeluk doorschiet als je alleen even naar de foto kijkt.
const VEEG_MINIMAAL = 45;   // pixels voordat het als veeg telt
let veegStartX = 0;
let veegStartY = 0;
let veegBezig = false;

lightbox.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) {   // twee vingers (zoomen): geen veeg
        veegBezig = false;
        return;
    }
    veegStartX = e.touches[0].clientX;
    veegStartY = e.touches[0].clientY;
    veegBezig = true;
}, { passive: true });

lightbox.addEventListener('touchend', (e) => {
    if (!veegBezig) return;
    veegBezig = false;

    const raak = e.changedTouches[0];
    const dx = raak.clientX - veegStartX;
    const dy = raak.clientY - veegStartY;

    if (Math.abs(dx) < VEEG_MINIMAAL) return;        // tik, geen veeg
    if (Math.abs(dx) < Math.abs(dy)) return;         // vooral verticaal

    if (dx < 0) showNextImage();                     // naar links = volgende
    else showPrevImage();                            // naar rechts = vorige
}, { passive: true });

lightbox.addEventListener('touchcancel', () => {
    veegBezig = false;
}, { passive: true });

// ═══════════════════════════════════════════
// Filter op categorie (de url onthoudt je keuze)
// ═══════════════════════════════════════════
const filterChips = document.querySelectorAll('.filter-chip');
const filterStatus = document.querySelector('.filter-status');

// Beweegt de bezoeker het liefst niets? Dan slaan we animaties over.
const kanAnimaties = () =>
    typeof Element.prototype.animate === 'function' &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// De tellers komen uit de html zelf, dus ze kloppen ook als je werk toevoegt
function telPerCategorie() {
    const perCategorie = {};
    galleryItems.forEach(item => {
        const cat = item.dataset.categorie || 'overig';
        perCategorie[cat] = (perCategorie[cat] || 0) + 1;
    });

    filterChips.forEach(chip => {
        const waarde = chip.dataset.filter;
        const aantal = waarde === 'alles' ? galleryItems.length : (perCategorie[waarde] || 0);
        chip.querySelector('.filter-count').textContent = aantal || '';
        chip.hidden = aantal === 0;          // een lege categorie hoeft geen knop
    });
}

function zetFilter(waarde, onthoud = true) {
    let zichtbaar = 0;

    galleryItems.forEach(item => {
        const past = waarde === 'alles' || item.dataset.categorie === waarde;
        item.hidden = !past;
        if (past) zichtbaar++;
    });

    actieveItems = [...document.querySelectorAll('.gallery-item:not([hidden])')];

    filterChips.forEach(chip => {
        chip.setAttribute('aria-pressed', String(chip.dataset.filter === waarde));
    });

    if (filterStatus) {
        filterStatus.textContent = `${zichtbaar} van ${galleryItems.length} werken`;
    }

    // Kleine entree bij het wisselen van tab: de tegels komen na elkaar
    // binnengeschoven, en de gekozen knop geeft een korte tik. Alleen bij een
    // klik, niet als de pagina net opent.
    if (onthoud && kanAnimaties()) {
        actieveItems.slice(0, 16).forEach((item, i) => {
            item.animate(
                [
                    { opacity: 0, transform: 'translateY(16px) scale(0.985)' },
                    { opacity: 1, transform: 'translateY(0) scale(1)' },
                ],
                {
                    duration: 380,
                    delay: Math.min(i, 12) * 24,
                    easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
                    fill: 'backwards',
                }
            );
        });

        const gekozen = [...filterChips].find(chip => chip.dataset.filter === waarde);
        if (gekozen) {
            gekozen.animate(
                [{ transform: 'scale(1)' }, { transform: 'scale(1.06)' }, { transform: 'scale(1)' }],
                { duration: 300, easing: 'ease-out' }
            );
        }
    }

    if (onthoud) {
        const url = new URL(location.href);
        if (waarde === 'alles') url.searchParams.delete('categorie');
        else url.searchParams.set('categorie', waarde);
        history.replaceState(null, '', url);
    }
}

if (filterChips.length) {
    telPerCategorie();

    filterChips.forEach(chip => {
        chip.addEventListener('click', () => zetFilter(chip.dataset.filter));
    });

    // Deelbare link: open de pagina met ?categorie=fotografie
    const uitUrl = new URL(location.href).searchParams.get('categorie');
    const bestaat = [...filterChips].some(chip => chip.dataset.filter === uitUrl);
    zetFilter(bestaat ? uitUrl : 'alles', false);
}

// Keyboard navigation
document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;

    // Tab blijft binnen de lightbox, anders tab je achter de overlay
    if (e.key === 'Tab') {
        const knoppen = [closeBtn, prevBtn, nextBtn];
        const nu = knoppen.indexOf(document.activeElement);
        const volgende = e.shiftKey
            ? (nu <= 0 ? knoppen.length - 1 : nu - 1)
            : (nu === -1 || nu === knoppen.length - 1 ? 0 : nu + 1);
        e.preventDefault();
        knoppen[volgende].focus();
        return;
    }

    switch(e.key) {
        case 'Escape':
            closeLightbox();
            break;
        case 'ArrowLeft':
            showPrevImage();
            break;
        case 'ArrowRight':
            showNextImage();
            break;
    }
});

// ═══════════════════════════════════════════
// Mobile Hamburger Menu
// ═══════════════════════════════════════════
const hamburger = document.getElementById('hamburger');
const navLinks = document.querySelector('.nav-links');

function zetMenu(open) {
    hamburger.classList.toggle('active', open);
    navLinks.classList.toggle('active', open);
    hamburger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
}

// Menu dicht en de pagina weer scrollbaar. De sectielinks gebruiken dit ook,
// zodat ze pas schuiven als het menu de pagina niet meer op slot houdt.
function sluitMenu() {
    if (!hamburger || !navLinks) return;
    hamburger.classList.remove('active');
    navLinks.classList.remove('active');
    hamburger.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
}

if (hamburger) {
    hamburger.addEventListener('click', () => {
        zetMenu(!navLinks.classList.contains('active'));
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && navLinks.classList.contains('active')) {
            zetMenu(false);
            hamburger.focus();
        }
    });
}

// Sluit menu bij klik op link
document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', sluitMenu);
});

// ═══════════════════════════════════════════
// De naam: letters komen één voor één omhoog
// ═══════════════════════════════════════════
// De naam staat gewoon in de HTML; pas als dit script loopt wordt hij in losse
// letters gehakt. Zonder JavaScript lees je dus dezelfde naam, zonder animatie.
const animatedName = document.querySelector('.animated-name');

if (animatedName) {
    // Voor een schermlezer blijft de h1 één naam, de losse letters zijn beeld
    animatedName.setAttribute('aria-label', animatedName.textContent.replace(/\s+/g, ' ').trim());

    let volgnummer = 0;
    animatedName.querySelectorAll('.name-line').forEach((regel) => {
        const tekst = regel.textContent;
        regel.textContent = '';
        regel.setAttribute('aria-hidden', 'true');

        [...tekst].forEach((teken) => {
            const letter = document.createElement('span');
            letter.className = 'letter';
            letter.textContent = teken;
            letter.style.setProperty('--i', volgnummer);
            volgnummer += 1;
            regel.appendChild(letter);
        });
    });
}

// ═══════════════════════════════════════════
// Audio Visualizer Player
// ═══════════════════════════════════════════
const bgAudio = document.getElementById('bg-audio');
const audioVisualizer = document.getElementById('audio-visualizer');
const volumeSlider = document.getElementById('volume-slider');

// State
let isMuted = true;
let savedVolume = 0.3;
let audioPlaying = false;
let audioStarted = false;
let fadeBeurt = 0;

// De muziek start pas als de bezoeker op de muziekknop klikt. Vroeger probeerde
// de pagina bij het laden al te spelen op volume 0. Dat kostte onnodig
// dataverkeer en rekenkracht voor geluid dat je toch niet hoorde.
geluidVolume.zet(bgAudio, 0);

// Check of audio speelt
bgAudio.addEventListener('playing', () => {
    audioPlaying = true;
    audioStarted = true;
    updateVisualizer();
});

bgAudio.addEventListener('pause', () => {
    audioPlaying = false;
    fadeBeurt += 1;
    updateVisualizer();
});

// Smooth fade functie. Een nieuwe fade stopt de vorige, anders kunnen twee
// fades tegelijk aan het volume trekken.
function fadeVolume(targetVol, duration = 1000) {
    const beurt = ++fadeBeurt;
    const startVol = geluidVolume.lees(bgAudio);
    const startTime = performance.now();

    function animateFade(currentTime) {
        if (beurt !== fadeBeurt) return;

        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Ease-in-out
        const easeProgress = progress < 0.5
            ? 2 * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;

        geluidVolume.zet(bgAudio, startVol + (targetVol - startVol) * easeProgress);

        if (progress < 1) {
            requestAnimationFrame(animateFade);
        }
    }

    requestAnimationFrame(animateFade);

    // Vangnet: als de browser de animatie even pauzeert (bijvoorbeeld op een
    // telefoon die net op de achtergrond stond), zet het volume alsnog goed.
    window.setTimeout(() => {
        if (beurt === fadeBeurt) geluidVolume.zet(bgAudio, targetVol);
    }, duration + 80);
}

// Start of herstart de muziek. We beginnen op 0 en faden naar het laatst
// hoorbare volume, zodat er geen harde sprong in het geluid komt.
function startAudio() {
    geluidVolume.zet(bgAudio, 0);
    const playPromise = bgAudio.play();

    const naStart = () => {
        audioStarted = true;
        audioPlaying = true;
        isMuted = false;
        fadeVolume(savedVolume, 600);
        volumeSlider.value = savedVolume * 100;
        updateVisualizer();
    };

    if (playPromise !== undefined) {
        playPromise.then(naStart).catch(() => {
            audioPlaying = false;
            updateVisualizer();
        });
    } else {
        naStart();
    }
}

// Klik op visualizer = echt pauzeren of weer starten.
if (audioVisualizer) {
    audioVisualizer.addEventListener('click', () => {
        // Nog nooit gestart (autoplay geblokkeerd): nu starten.
        if (!audioStarted) {
            startAudio();
            return;
        }

        // Gepauzeerd: verdergaan waar je was.
        if (bgAudio.paused) {
            startAudio();
            return;
        }

        // De muziek speelt, maar staat op 0 (bijvoorbeeld via de schuif):
        // dan is dit een unmute, geen pauze.
        if (isMuted) {
            fadeVolume(savedVolume, 600);
            isMuted = false;
            volumeSlider.value = savedVolume * 100;
            updateVisualizer();
            return;
        }

        // Hoorbaar aan het spelen: nu echt pauzeren.
        bgAudio.pause();
        audioPlaying = false;
        updateVisualizer();
    });
}

// Volume slider
volumeSlider.addEventListener('input', (e) => {
    e.stopPropagation();
    const newVolume = parseFloat(e.target.value) / 100;
    fadeBeurt += 1; // een lopende fade mag niet tegen de schuif vechten
    geluidVolume.zet(bgAudio, newVolume);

    if (newVolume > 0) {
        savedVolume = newVolume;
        isMuted = false;
    } else {
        isMuted = true;
    }
    updateVisualizer();
});

// Het volumevenster: blijft een halve seconde open als de muis van de knop
// naar de schuif gaat. Zo valt het nooit weg onderweg, ook niet als je snel
// of schuin beweegt.
const audioControl = document.querySelector('.audio-control');
if (audioControl) {
    let sluitTimer = 0;

    const openVenster = () => {
        clearTimeout(sluitTimer);
        audioControl.classList.add('is-open');
    };

    const sluitVenster = () => {
        clearTimeout(sluitTimer);
        sluitTimer = window.setTimeout(() => {
            if (!audioControl.matches(':hover')) audioControl.classList.remove('is-open');
        }, 400);
    };

    audioControl.addEventListener('pointerenter', openVenster);
    audioControl.addEventListener('pointerleave', sluitVenster);
    audioControl.addEventListener('focusin', openVenster);
    audioControl.addEventListener('focusout', sluitVenster);
    volumeSlider.addEventListener('pointerdown', openVenster);

    // klik je ergens anders, dan gaat het venster meteen dicht
    document.addEventListener('pointerdown', (e) => {
        if (!audioControl.contains(e.target)) audioControl.classList.remove('is-open');
    });
}

// Update visualizer state
function updateVisualizer() {
    if (!audioVisualizer) return;

    if (audioPlaying && !isMuted) {
        // Muziek speelt - toon visualizer
        audioVisualizer.classList.add('playing');
        audioVisualizer.classList.remove('paused');
        audioVisualizer.setAttribute('aria-pressed', 'true');
        audioVisualizer.setAttribute('aria-label', 'Muziek pauzeren');
    } else {
        // Muziek gepauzeerd/gemuted - toon play icon
        audioVisualizer.classList.add('paused');
        audioVisualizer.classList.remove('playing');
        audioVisualizer.setAttribute('aria-pressed', 'false');
        audioVisualizer.setAttribute('aria-label', 'Muziek afspelen');
    }
}

// Initial state - start met play icon
audioVisualizer?.classList.add('paused');

// ═══════════════════════════════════════════
// Geluidjes: klik en thema-sweep
// ═══════════════════════════════════════════
// Twee korte geluiden uit assets/audio. De stilte aan het begin is eruit
// geknipt, zodat je ze hoort op het moment dat je klikt.
//
// Wie geen geluid wil, zet het uit met de knop naast het thema. Die keuze
// blijft bewaard, net als het thema zelf.
let geluidAan = true;
try {
    geluidAan = localStorage.getItem('geluid') !== 'uit';
} catch (fout) { /* niets */ }
//
// De klik is één bestand, maar we spelen hem nooit twee keer hetzelfde af:
// de toonhoogte en het volume verschillen telkens een beetje. Zo klinkt een
// rij klikken niet als een stempel. Vijf spelers naast elkaar, zodat snel
// doorklikken elkaar niet afkapt.
const klikSpelers = Array.from({ length: 5 }, () => {
    const speler = new Audio('assets/audio/click.wav');
    speler.preload = 'auto';
    // Zonder dit houdt de browser de toonhoogte gelijk en klinkt alleen het
    // tempo anders; nu verschuift de toon mee met de snelheid.
    speler.preservesPitch = false;
    speler.mozPreservesPitch = false;
    speler.webkitPreservesPitch = false;
    return speler;
});
let klikBeurt = 0;

function speelKlik() {
    if (!geluidAan) return;

    const speler = klikSpelers[klikBeurt];
    klikBeurt = (klikBeurt + 1) % klikSpelers.length;

    // Iets lager of hoger, en nooit even hard.
    speler.playbackRate = 0.92 + Math.random() * 0.16;
    geluidVolume.zet(speler, 0.12 + Math.random() * 0.06);

    try {
        speler.currentTime = 0;
        const bezig = speler.play();
        if (bezig && bezig.catch) bezig.catch(() => { /* stil */ });
    } catch (fout) { /* browser zonder geluid: gewoon doorgaan */ }
}

// De kaartenstapel bij "Over mij" krijgt een korte, zachte whoosh in plaats
// van een tik. Die maken we met de browser: ruis door een bandfilter waarvan
// de toonhoogte snel op of neer beweegt. Vooruit waait hij omhoog, terug omlaag.
// Elke keer verschillen toon, duur en sterkte een beetje, zodat het geen
// vast geluidje wordt. De geluidsknop bepaalt of je hem hoort.
let kaartAudio = null;
let kaartRuis = null;

function zorgKaartAudio() {
    if (!geluidAan) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
        if (!kaartAudio) kaartAudio = new Ctx();
        if (kaartAudio.state === 'suspended') kaartAudio.resume();
        if (!kaartRuis) {
            const lengte = Math.floor(kaartAudio.sampleRate * 0.35);
            kaartRuis = kaartAudio.createBuffer(1, lengte, kaartAudio.sampleRate);
            const data = kaartRuis.getChannelData(0);
            for (let i = 0; i < lengte; i++) data[i] = Math.random() * 2 - 1;
        }
        return kaartAudio;
    } catch (fout) {
        kaartAudio = null;
        return null;
    }
}

function speelKaart(richting) {
    if (!geluidAan) return;
    const ctx = zorgKaartAudio();
    if (!ctx) return;

    try {
        if (ctx.state === 'suspended') ctx.resume();
        const terug = richting < 0;
        const start = ctx.currentTime + 0.006;
        // Korte duur (0,14-0,18 s), met kleine willekeurige verschillen.
        const duur = (terug ? 0.14 : 0.155) + Math.random() * 0.03;
        const schaal = 0.92 + Math.random() * 0.16;
        const van = (terug ? 1900 : 780) * schaal;
        const naar = (terug ? 620 : 2100) * schaal;
        const piek = (terug ? 0.065 : 0.078) * (0.85 + Math.random() * 0.3);

        const bron = ctx.createBufferSource();
        bron.buffer = kaartRuis;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.Q.value = 0.9 + Math.random() * 0.5;
        filter.frequency.setValueAtTime(van, start);
        filter.frequency.exponentialRampToValueAtTime(naar, start + duur);
        const versterking = ctx.createGain();
        versterking.gain.setValueAtTime(0.0001, start);
        versterking.gain.exponentialRampToValueAtTime(piek, start + duur * 0.36);
        versterking.gain.exponentialRampToValueAtTime(0.0001, start + duur);

        bron.connect(filter);
        let laatste = filter;
        if (ctx.createStereoPanner) {
            const pan = ctx.createStereoPanner();
            // De whoosh komt licht van de kant waar de kaart vandaan komt.
            pan.pan.setValueAtTime(terug ? 0.16 : -0.16, start);
            pan.pan.linearRampToValueAtTime(0, start + duur);
            filter.connect(pan);
            laatste = pan;
        }
        laatste.connect(versterking);
        versterking.connect(ctx.destination);

        const offset = Math.random() * Math.max(0, kaartRuis.duration - duur - 0.05);
        bron.start(start, offset);
        bron.stop(start + duur + 0.04);
        bron.onended = () => {
            try {
                bron.disconnect();
                filter.disconnect();
                if (laatste !== filter) laatste.disconnect();
                versterking.disconnect();
            } catch (fout) { /* al opgeruimd */ }
        };
    } catch (fout) { /* browser zonder geluid: gewoon doorgaan */ }
}

// De sweep hoort bij de themawissel. Ook die verschuift elke keer een beetje
// van toonhoogte en sterkte, maar blijft verder rustig.
const sweepSpeler = new Audio('assets/audio/sweep.wav?v=20261215-17');
sweepSpeler.preload = 'auto';
sweepSpeler.preservesPitch = false;
sweepSpeler.mozPreservesPitch = false;
sweepSpeler.webkitPreservesPitch = false;

function speelSweep() {
    if (!geluidAan) return;

    sweepSpeler.playbackRate = 0.92 + Math.random() * 0.16;
    geluidVolume.zet(sweepSpeler, 0.50 + Math.random() * 0.12);

    try {
        sweepSpeler.currentTime = 0;
        const bezig = sweepSpeler.play();
        if (bezig && bezig.catch) bezig.catch(() => { /* stil */ });
    } catch (fout) { /* browser zonder geluid: gewoon doorgaan */ }
}

// Zachte geluidjes bij het contactformulier: een korte oplopende bevestiging
// bij succes en een lage tik bij een fout. We maken ze zelf met de browser,
// dus er is geen extra bestand nodig. De geluidsknop bepaalt of ze klinken.
let formAudio = null;

function zorgFormAudio() {
    if (!geluidAan) return null;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    try {
        if (!formAudio) formAudio = new Ctx();
        if (formAudio.state === 'suspended') formAudio.resume();
        return formAudio;
    } catch (fout) {
        formAudio = null;
        return null;
    }
}

function speelFormGeluid(goed) {
    if (!geluidAan) return;
    const ctx = zorgFormAudio();
    if (!ctx) return;

    try {
        if (ctx.state === 'suspended') ctx.resume();
        const start = ctx.currentTime + 0.02;
        const master = ctx.createGain();
        master.gain.value = window.matchMedia('(pointer: coarse)').matches ? 0.65 : 0.45;
        master.connect(ctx.destination);

        const speelNoot = (freq, t, duur, type, sterkte) => {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, t);
            g.gain.setValueAtTime(0, t);
            g.gain.linearRampToValueAtTime(sterkte, t + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0008, t + duur);
            osc.connect(g).connect(master);
            osc.start(t);
            osc.stop(t + duur + 0.03);
        };

        if (goed) {
            // vriendelijke oplopende drieklank: C5 E5 G5
            [523.25, 659.25, 783.99].forEach((freq, i) => {
                speelNoot(freq, start + i * 0.085, 0.45, 'sine', 0.11 - i * 0.01);
                speelNoot(freq * 2, start + i * 0.085, 0.35, 'triangle', 0.025);
            });
        } else {
            // lage, korte tik: geen harde foutmelding
            speelNoot(220, start, 0.16, 'triangle', 0.10);
            speelNoot(174.61, start + 0.12, 0.22, 'triangle', 0.09);
        }

        window.setTimeout(() => {
            try { master.disconnect(); } catch (fout) { /* al weg */ }
        }, 1100);
    } catch (fout) { /* geluid niet beschikbaar */ }
}

// Alleen op dingen die je echt kunt aanklikken, niet op elke klik in de pagina.
const KLIKBAAR = 'a[href], button, [role="button"], summary';

document.addEventListener('click', (e) => {
    const doel = e.target.closest(KLIKBAAR);
    if (!doel) return;

    // De volumeschuif zit in de muziekknop: daar hoort geen klik bij.
    if (e.target.closest('.volume-control')) return;

    // De themaknop heeft de sweep, anders hoorde je twee geluiden door elkaar.
    if (doel.id === 'theme-toggle') return;

    // De geluidsknop zelf blijft stil: die zet het geluid juist aan of uit.
    if (doel.id === 'sound-toggle') return;

    speelKlik();
});

// De knop naast het thema: geluidjes aan of uit
const soundToggle = document.getElementById('sound-toggle');

function zetGeluid(aan, onthoud) {
    geluidAan = aan;

    if (soundToggle) {
        soundToggle.setAttribute('aria-pressed', String(aan));
        soundToggle.setAttribute('aria-label', aan ? 'Geluidjes uitzetten' : 'Geluidjes aanzetten');
    }

    if (onthoud) {
        try { localStorage.setItem('geluid', aan ? 'aan' : 'uit'); } catch (fout) { /* niets */ }
    }
}

zetGeluid(geluidAan, false);

if (soundToggle) {
    soundToggle.addEventListener('click', () => zetGeluid(!geluidAan, true));
}

// ═══════════════════════════════════════════
// Volledig scherm
// ═══════════════════════════════════════════
// De knop staat naast het thema en het geluid. Bestaat de Fullscreen API niet
// (bijvoorbeeld op een iPhone), dan blijft de knop verborgen.
const fullscreenToggle = document.getElementById('fullscreen-toggle');
const isFullscreen = () => !!(document.fullscreenElement || document.webkitFullscreenElement);

if (fullscreenToggle && (document.fullscreenEnabled || document.webkitFullscreenEnabled)) {
    fullscreenToggle.hidden = false;

    const syncFullscreenButton = () => {
        const aan = isFullscreen();
        fullscreenToggle.setAttribute('aria-pressed', String(aan));
        fullscreenToggle.setAttribute('aria-label', aan
            ? 'Volledig scherm uitzetten'
            : 'Volledig scherm aanzetten');
    };

    fullscreenToggle.addEventListener('click', async () => {
        try {
            if (isFullscreen()) {
                const uit = document.exitFullscreen || document.webkitExitFullscreen;
                if (uit) await uit.call(document);
            } else {
                const root = document.documentElement;
                const aan = root.requestFullscreen || root.webkitRequestFullscreen;
                if (aan) await aan.call(root);
            }
        } catch (fout) { /* browser weigert: niets aan de hand */ }
    });

    document.addEventListener('fullscreenchange', syncFullscreenButton);
    document.addEventListener('webkitfullscreenchange', syncFullscreenButton);
    syncFullscreenButton();
}

// ═══════════════════════════════════════════
// Jaartal automatisch bijwerken
// ═══════════════════════════════════════════
// Elke plek met data-year (de paarse balk en de footer) toont het huidige jaar,
// zodat er na nieuwjaar niets handmatig aangepast hoeft te worden.
document.querySelectorAll('[data-year]').forEach(el => {
    el.textContent = new Date().getFullYear();
});

// ═══════════════════════════════════════════
// Licht / donker thema
// ═══════════════════════════════════════════
// De eerste keuze staat al in de <head> (tegen een witte flits); hier komt de
// knop en wordt de keuze onthouden.
const themeToggle = document.getElementById('theme-toggle');
const themeColorMeta = document.querySelector('meta[name="theme-color"]');

function zetThema(donker, onthoud) {
    document.documentElement.dataset.theme = donker ? 'dark' : 'light';

    if (themeToggle) {
        themeToggle.setAttribute('aria-pressed', String(donker));
        themeToggle.setAttribute('aria-label', donker
            ? 'Licht thema aanzetten'
            : 'Donker thema aanzetten');
    }

    if (themeColorMeta) {
        themeColorMeta.setAttribute('content', donker ? '#0b0b10' : '#ffffff');
    }

    if (onthoud) {
        try { localStorage.setItem('thema', donker ? 'donker' : 'licht'); } catch (e) { /* niets */ }
    }
}

let themaDonker = document.documentElement.dataset.theme === 'dark';
zetThema(themaDonker, false);

if (themeToggle) {
    themeToggle.addEventListener('click', () => {
        themaDonker = !themaDonker;
        speelSweep();

        // De wissel tekent een cirkel die vanuit de knop over de pagina trekt.
        // De kleuren mengen dus nooit, wat met een gewoon kleurverloop de grote
        // naam halverwege liet wegvallen.
        const box = themeToggle.getBoundingClientRect();
        const html = document.documentElement;
        const x = Math.round(box.left + box.width / 2);
        const y = Math.round(box.top + box.height / 2);
        html.style.setProperty('--wissel-x', x + 'px');
        html.style.setProperty('--wissel-y', y + 'px');

        // De cirkel groeit precies tot de verste hoek: anders is hij ruim
        // eerder klaar dan de animatie en lijkt hij ineens te stoppen.
        const versteHoek = Math.hypot(
            Math.max(x, innerWidth - x),
            Math.max(y, innerHeight - y)
        );
        html.style.setProperty('--wissel-r', Math.ceil(versteHoek) + 'px');

        const wissel = () => zetThema(themaDonker, true);
        const minderBeweging = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        if (document.startViewTransition && !minderBeweging) {
            const overgang = document.startViewTransition(wissel);
            // Wie snel nog eens klikt, breekt de vorige wissel af. Dat is
            // normaal, maar het mag geen fout in de console achterlaten.
            if (overgang) {
                overgang.ready.catch(() => { /* afgebroken: niets aan de hand */ });
                overgang.finished.catch(() => { /* afgebroken: niets aan de hand */ });
            }
        } else {
            wissel();
        }
    });
}

// Zolang de bezoeker zelf niets koos, verandert de site mee met het systeem
luisterMedia(window.matchMedia('(prefers-color-scheme: dark)'), (e) => {
    try {
        if (localStorage.getItem('thema')) return;
    } catch (fout) {
        return;
    }
    themaDonker = e.matches;
    zetThema(themaDonker, false);
});

// ═══════════════════════════════════════════
// De paarse balk: stilstaan onder de muis, meeschuiven met je vinger
// ═══════════════════════════════════════════
// De balk loopt als CSS-animatie. We bedienen die animatie rechtstreeks, zodat
// hij tijdens het vegen stil blijft staan en daarna verder loopt op precies
// de plek waar je hem losliet. Nooit een sprong of een lege rand.
const banner = document.querySelector('.animated-banner');
const bannerTrack = banner ? banner.querySelector('.banner-track') : null;

// De balk schuift steeds precies één herhaling op. Rechts moet daarna nog genoeg
// tekst staan om het scherm te vullen, anders zie je op een breed scherm aan het
// eind van elke ronde een leeg gat. Daarom vullen we aan tot het altijd past.
let bannerKopieen = bannerTrack ? bannerTrack.children.length : 4;

function vulBanner() {
    if (!bannerTrack || !bannerTrack.children.length) return;
    const breedte = bannerTrack.scrollWidth / bannerKopieen;
    if (!breedte) return;
    const nodig = Math.min(40, Math.ceil(window.innerWidth / breedte) + 2);
    if (nodig <= bannerKopieen) return;
    for (let i = bannerKopieen; i < nodig; i++) {
        const kopie = bannerTrack.children[0].cloneNode(true);
        kopie.setAttribute('aria-hidden', 'true');
        bannerTrack.appendChild(kopie);
    }
    bannerKopieen = nodig;
    bannerTrack.style.setProperty('--kopieen', nodig);
}
vulBanner();
window.addEventListener('resize', vulBanner);

if (banner && bannerTrack && bannerTrack.getAnimations) {
    const gevonden = bannerTrack.getAnimations();
    const animatie = gevonden.find(a => a.animationName === 'bannerScroll') || gevonden[0] || null;

    // De duur van de animatie bepaalt hoeveel milliseconden één pixel veeg is
    const timing = animatie ? animatie.effect.getComputedTiming().duration : 0;
    const cyclus = typeof timing === 'number' ? timing : 20000;
    let kopieBreedte = bannerTrack.scrollWidth / bannerKopieen;   // breedte van één herhaling

    const minderBeweging = window.matchMedia('(prefers-reduced-motion: reduce)');
    const kanSchuiven = () => Boolean(animatie) && cyclus > 100 && !minderBeweging.matches;

    let sleept = false;
    let sleeptHorizontaal = false;
    let startX = 0;
    let startY = 0;
    let startTijd = 0;

    banner.addEventListener('pointerdown', (e) => {
        if (!kanSchuiven()) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;

        sleept = true;
        sleeptHorizontaal = false;
        startX = e.clientX;
        startY = e.clientY;
        startTijd = Number(animatie.currentTime || 0) % cyclus;

        // Meteen vasthouden, zodat het loslaten altijd hier binnenkomt, ook
        // als de muis de balk intussen heeft verlaten. Anders zou de balk
        // stil kunnen blijven staan.
        try { banner.setPointerCapture(e.pointerId); } catch (fout) { /* zonder capture ook goed */ }

        animatie.pause();               // de balk staat stil onder je vinger
    });

    banner.addEventListener('pointermove', (e) => {
        if (!sleept) return;

        const dx = e.clientX - startX;
        const dy = e.clientY - startY;

        if (!sleeptHorizontaal) {
            // Eerst kijken welke kant de beweging op gaat: pas bij een
            // duidelijke horizontale veeg gaan we meeschuiven.
            if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
            if (Math.abs(dy) > Math.abs(dx)) {         // verticaal: pagina scrollen
                sleept = false;
                animatie.play();
                return;
            }
            sleeptHorizontaal = true;
        }

        if (!kopieBreedte) kopieBreedte = bannerTrack.scrollWidth / bannerKopieen;
        if (!kopieBreedte) return;

        // Eén ronde duurt `cyclus` ms en verschuift precies één kopie breed
        let tijd = (startTijd - dx * (cyclus / kopieBreedte)) % cyclus;
        if (tijd < 0) tijd += cyclus;
        animatie.currentTime = tijd;
    });

    function stopSchuiven() {
        if (!sleept) return;
        sleept = false;
        sleeptHorizontaal = false;
        animatie.play();
    }

    banner.addEventListener('pointerup', stopSchuiven);
    banner.addEventListener('pointercancel', stopSchuiven);
    banner.addEventListener('lostpointercapture', stopSchuiven);

    // Alleen met een echte muis stilstaan bij hover; op een telefoon blijft de
    // balk dus lopen en stopt hij niet meer zodra je hem aanraakt.
    if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        banner.addEventListener('mouseenter', () => {
            if (kanSchuiven() && !sleept) animatie.pause();
        });
        banner.addEventListener('mouseleave', () => {
            if (kanSchuiven() && !sleept) animatie.play();
        });
    }

    window.addEventListener('resize', () => {
        kopieBreedte = bannerTrack.scrollWidth / bannerKopieen;
    });
}

// ═══════════════════════════════════════════
// Over mij: kaartenstapel
// ═══════════════════════════════════════════
(() => {
    const wrap = document.getElementById('aboutWrap');
    const stack = document.getElementById('aboutStack');
    const status = document.getElementById('aboutStatus');
    if (!wrap || !stack || !status) return;

    const order = [...stack.querySelectorAll('.about-card')];
    const n = order.length;
    if (!n) return;
    let bezig = false;

    function layout() {
        order.forEach((c, i) => {
            c.style.setProperty('--p', i);
            c.style.zIndex = n - i;
            c.setAttribute('aria-hidden', i !== 0);
        });
        order.forEach(c => c.classList.toggle('about-peek', c === order[1]));
        const id = +order[0].dataset.id;
        wrap.dataset.front = id;
        status.textContent = `Kaart ${id + 1} van ${n}: ${order[0].dataset.t}`;
    }

    function volgende() {
        // Minder beweging gewenst: direct de volgende kaart, zonder wegvliegen
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            speelKaart(1);
            order.push(order.shift());
            layout();
            return;
        }
        if (bezig) return;
        bezig = true;
        speelKaart(1);
        const f = order[0];
        f.classList.add('about-fly');
        setTimeout(() => {
            order.push(order.shift());
            f.classList.remove('about-fly');
            layout();
            bezig = false;
        }, 300);
    }

    function vorige() {
        if (bezig) return;
        bezig = true;
        speelKaart(-1);
        order.unshift(order.pop());
        layout();
        setTimeout(() => { bezig = false; }, 400);
    }

    // Klik = volgende kaart, swipe links = volgende, swipe rechts = vorige
    let x0 = null;
    stack.addEventListener('pointerdown', e => { x0 = e.clientX; });
    stack.addEventListener('pointerup', e => {
        if (x0 === null) return;
        const dx = e.clientX - x0;
        x0 = null;
        if (Math.abs(dx) < 8 || dx < -40) volgende();
        else if (dx > 40) vorige();
    });
    stack.addEventListener('pointercancel', () => { x0 = null; });
    stack.addEventListener('keydown', e => {
        if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            volgende();
        }
        if (e.key === 'ArrowLeft') {
            e.preventDefault();
            vorige();
        }
    });

    layout();
})();
// ── Socials: je naam op een platform kopiëren met één tik ──
(() => {
    const melding = document.querySelector('.soc-melding');
    const knoppen = document.querySelectorAll('.soc-kopieer');
    if (!melding || !knoppen.length) return;
    const VINK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5 10 17.5 19 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    let weg = 0;

    // Werkt de klembordfunctie niet (oude browser), dan via een verborgen tekstvak.
    const kopieer = async (tekst) => {
        try { await navigator.clipboard.writeText(tekst); return true; } catch { /* hieronder verder */ }
        const vak = Object.assign(document.createElement('textarea'), { value: tekst });
        vak.setAttribute('readonly', '');
        vak.style.cssText = 'position:fixed;opacity:0;pointer-events:none';
        document.body.appendChild(vak);
        vak.select();
        let gelukt = false;
        try { gelukt = document.execCommand('copy'); } catch { gelukt = false; }
        vak.remove();
        return gelukt;
    };

    knoppen.forEach((knop) => {
        const icoon = knop.innerHTML;
        knop.addEventListener('click', async () => {
            const tekst = knop.dataset.kopieer;
            const gelukt = await kopieer(tekst);
            melding.textContent = gelukt ? `Gekopieerd: ${tekst.replace(/^https:\/\/(www\.)?/, '')}` : 'Kopiëren lukte niet';
            melding.classList.add('is-zichtbaar');
            if (gelukt) {
                knop.classList.add('gekopieerd');
                knop.innerHTML = VINK;
                window.setTimeout(() => { knop.classList.remove('gekopieerd'); knop.innerHTML = icoon; }, 1600);
            }
            window.clearTimeout(weg);
            weg = window.setTimeout(() => melding.classList.remove('is-zichtbaar'), 2000);
        });
    });
})();

// ── Reels: een band die rustig opzij schuift en rondloopt ──
// De video's spelen alleen als ze in beeld zijn, zonder geluid, op een canvas
// (zodat browsers als Opera er geen eigen knoppen overheen zetten).
// Muis erop of toetsenbord: de band remt zacht af. Slepen of vegen mag ook.
(() => {
    const rij = document.querySelector('.soc-reels-rij');
    if (!rij) return;
    const html = document.documentElement;
    const rustig = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (navigator.connection && navigator.connection.saveData) return; // dan blijven de stille beelden staan

    const origineel = [...rij.querySelectorAll('.soc-reel')];
    const films = new Map(); // bron -> { video, doeken: [{ doek, pen, kloon }] }
    const doekVan = (doek, kloon) => {
        const bron = doek.dataset.film;
        if (!films.has(bron)) films.set(bron, { bron, video: null, doeken: [] });
        films.get(bron).doeken.push({ doek, pen: null, kloon, x: 0, w: 0 });
    };
    origineel.forEach((r) => r.querySelectorAll('canvas[data-film]').forEach((d) => doekVan(d, false)));
    // Elke kaart krijgt de vorm van zijn video: staand (9:16) of liggend (16:9).
    origineel.forEach((r) => {
        const d = r.querySelector('canvas');
        if (!d) return;
        r.style.setProperty('--vorm', `${d.width} / ${d.height}`);
        // De omslag hoort op de kaart zelf, zodat hij blijft staan als de video wegvaagt.
        r.style.setProperty('--poster', d.style.backgroundImage);
        r.classList.toggle('is-liggend', d.width > d.height);
    });

    let zien = false;
    const mag = () => zien && !html.classList.contains('is-stil') && !html.classList.contains('is-idle') && !html.classList.contains('is-zuinig') && !document.hidden;
    const beweegt = () => mag() && !rustig.matches;

    // ── De band (alleen als bewegen mag) ──
    const SNELHEID = 15; // px per seconde: rustig
    let band = null, setBreedte = 0, pos = 0, snel = 0, raf = 0, laatst = 0;
    let boven = false, focus = false, focusDoel = null, sleep = null, verbergKlik = false;
    const wrap = (p) => (setBreedte > 0 ? ((p % setBreedte) + setBreedte) % setBreedte : p);
    const inBeeld = (d) => !band || (d.x - pos + d.w > 0 && d.x - pos < rij.clientWidth);
    const zet = () => {
        if (!band) return;
        if (!focus && !sleep) pos = wrap(pos);
        band.style.transform = `translate3d(${(-pos).toFixed(2)}px,0,0)`;
    };
    // Elke kaart krijgt een eigen vak met een eigen gloedlaag erachter. Die laag
    // beweegt niet; alleen zijn kleur verandert rustig als de video speelt.
    const inVak = (kaart) => {
        const vak = document.createElement('div');
        vak.className = 'soc-reel-vak';
        const d = kaart.querySelector('canvas');
        const liggend = d && d.width > d.height;
        vak.sfeer = [0, 1].map(() => {
            const c = document.createElement('canvas');
            c.className = 'soc-reel-sfeer';
            c.width = liggend ? 48 : 27;
            c.height = liggend ? 27 : 48;
            c.setAttribute('aria-hidden', 'true');
            return c;
        });
        vak.beurt = 0;
        vak.append(...vak.sfeer, kaart);
        const f = d && films.get(d.dataset.film);
        if (f && f.poster && f.poster.complete && f.poster.naturalWidth) sfeerTeken(vak, f.poster);
        return vak;
    };
    const maakKloon = (r) => {
        const k = r.cloneNode(true);
        k.classList.add('is-kloon');
        k.setAttribute('aria-hidden', 'true');
        k.tabIndex = -1;
        k.querySelectorAll('canvas[data-film]').forEach((d) => doekVan(d, true));
        return k;
    };
    const meet = () => {
        const oud = setBreedte;
        const kaarten = band.querySelectorAll('.soc-reel');
        const a = kaarten[0].getBoundingClientRect().left;
        setBreedte = kaarten[origineel.length].getBoundingClientRect().left - a;
        // genoeg kopieën zodat er nooit een gat valt
        while (band.scrollWidth < rij.clientWidth + setBreedte * 2) origineel.forEach((r) => band.appendChild(inVak(maakKloon(r))));
        films.forEach((f) => f.doeken.forEach((d) => { d.x = d.doek.getBoundingClientRect().left - a; d.w = d.doek.offsetWidth; }));
        if (oud > 0 && setBreedte > 0) pos = pos / oud * setBreedte;
        zet();
    };
    const bouwBand = () => {
        band = document.createElement('div');
        band.className = 'soc-reels-band';
        origineel.forEach((r) => { band.appendChild(inVak(r)); r.draggable = false; });
        origineel.forEach((r) => band.appendChild(inVak(maakKloon(r))));
        rij.appendChild(band);
        rij.classList.add('is-band');
        meet();
    };

    const stap = (t) => {
        raf = 0;
        const dt = laatst ? Math.min(0.05, (t - laatst) / 1000) : 0;
        laatst = t;
        if (!sleep) {
            if (focusDoel !== null) {
                pos += (focusDoel - pos) * (1 - Math.exp(-dt * 9));
                snel = 0;
            } else {
                if (boven && !rij.matches(':hover')) boven = false; // muis weg zonder 'leave' (bv. na een sprong in de pagina)
                const doel = boven || focus ? 0 : SNELHEID;
                snel += (doel - snel) * (1 - Math.exp(-dt * 2.6));
                pos += snel * dt;
            }
            zet();
        }
        if (t - laatstGekozen > 250) kies(); // vier keer per seconde is genoeg
        if (beweegt()) raf = requestAnimationFrame(stap);
        else laatst = 0;
    };
    const start = () => { if (band && !raf && beweegt()) raf = requestAnimationFrame(stap); };

    // ── Sfeerlicht (zoals 'ambient' bij YouTube) ──
    // Achter elke kaart ligt een piepkleine kopie van het beeld (27×48), flink
    // uitvergroot en vervaagd. Zo straalt de video zijn eigen kleuren uit: links
    // andere dan rechts. Het licht is vooraf gemaakt: per video een strookje
    // met vier piepkleine beeldjes per seconde (X-sfeer.jpg). Tijdens het spelen
    // pakken we het beeldje dat bij dit moment hoort, een tikje vooruit, zodat
    // de zachte overgang precies tegelijk met de video klaar is. Geen vertraging
    // en niets wordt uit de video teruggelezen.
    const SFEER_PER_SEC = 4, SFEER_KOL = 10, SFEER_VOORUIT = 0.12;
    const sfeerTeken = (vak, bron, vlak) => {
        if (!vak || !vak.sfeer) return;
        const volgende = vak.sfeer[vak.beurt ^ 1];
        try {
            const pen = volgende.getContext('2d');
            pen.imageSmoothingQuality = 'high';
            if (vlak) pen.drawImage(bron, vlak[0], vlak[1], vlak[2], vlak[3], 0, 0, volgende.width, volgende.height);
            else pen.drawImage(bron, 0, 0, volgende.width, volgende.height);
        } catch { return; }
        vak.beurt ^= 1;
        vak.sfeer[vak.beurt].classList.add('aan');
        vak.sfeer[vak.beurt ^ 1].classList.remove('aan');
    };
    const vakVan = (d) => d.vak || (d.vak = d.doek.closest('.soc-reel-vak'));
    const sfeerVolg = (f) => {
        const v = f.video, st = f.strook;
        if (!st || !st.naturalWidth || !v.duration) return false;
        const cw = st.naturalWidth / SFEER_KOL;
        const ch = cw * f.doeken[0].doek.height / f.doeken[0].doek.width;
        const max = Math.min(Math.floor(v.duration * SFEER_PER_SEC), SFEER_KOL * Math.round(st.naturalHeight / ch) - 1);
        const i = Math.max(0, Math.min(max, Math.round((v.currentTime + SFEER_VOORUIT) * SFEER_PER_SEC)));
        if (i === f.sfeerIdx) return true;
        f.sfeerIdx = i;
        const vlak = [(i % SFEER_KOL) * cw, Math.floor(i / SFEER_KOL) * ch, cw, ch];
        f.doeken.forEach((d) => { if (inBeeld(d)) sfeerTeken(vakVan(d), st, vlak); });
        return true;
    };
    const sfeerRust = (f) => { // video stopt: het licht gaat mee terug naar de omslag
        f.sfeerIdx = -1;
        if (f.poster && f.poster.naturalWidth) f.doeken.forEach((d) => sfeerTeken(vakVan(d), f.poster));
    };
    // Meteen sfeerlicht uit de omslag, ook als de video (nog) niet speelt.
    films.forEach((f) => {
        const bron = (f.doeken[0].doek.style.backgroundImage.match(/url\(["']?([^"')]+)/) || [])[1];
        if (!bron) return;
        f.poster = new Image();
        f.poster.onload = () => f.doeken.forEach((d) => { const vak = vakVan(d); if (vak && !vak.sfeer.some((c) => c.classList.contains('aan'))) sfeerTeken(vak, f.poster); });
        f.poster.src = bron;
    });

    // ── Video's ──
    const tekenOp = (f, alles) => {
        const v = f.video;
        if (!v || v.readyState < 2) return;
        f.doeken.forEach((d) => {
            if (!alles && !inBeeld(d)) return;
            if (!d.pen) d.pen = d.doek.getContext('2d', { alpha: false }); // pas nu: een leeg doek blijft doorzichtig, dan zie je de poster
            d.pen.drawImage(v, 0, 0, d.doek.width, d.doek.height);
        });
    };
    // Per video precies één tekenlus. (Eerder kwam er bij elke herstart een lus
    // bij, waardoor het na een tijdje steeds zwaarder werd en ging haperen.)
    // Elke start krijgt een nieuw volgnummer; een oude lus ziet dat en stopt.
    const teken = (f) => {
        const v = f.video;
        const mijn = f.beurt = (f.beurt || 0) + 1;
        if (f.rvfc && v.cancelVideoFrameCallback) v.cancelVideoFrameCallback(f.rvfc);
        const stap = () => {
            if (f.beurt !== mijn || v.paused || v.ended) return;
            tekenOp(f, false);
            const nu = performance.now();
            if (!sfeerVolg(f) && (!f.sfeerTijd || nu - f.sfeerTijd > 1000)) { // geen strookje: dan uit de video zelf
                f.sfeerTijd = nu;
                f.doeken.forEach((d) => { if (inBeeld(d)) sfeerTeken(vakVan(d), v); });
            }
            if (f.nieuw) { // pas tonen als het eerste beeld er echt staat
                f.nieuw = false;
                f.doeken.forEach((d) => d.doek.parentElement.classList.add('speelt'));
            }
            f.rvfc = v.requestVideoFrameCallback ? v.requestVideoFrameCallback(stap) : 0;
            if (!v.requestVideoFrameCallback) requestAnimationFrame(stap);
        };
        stap();
    };
    // Niet alles tegelijk: alleen de reel in het midden speelt, plus die waar je
    // muis op staat. De rest blijft rustig op zijn laatste beeld staan, en een
    // video die nooit aan de beurt komt, wordt ook niet gedownload.
    let laatstGekozen = 0;
    let midden_film = null;
    const spelersHover = (f) => boven && f.doeken.some((d) => d.doek.parentElement.matches(':hover'));
    const kies = () => {
        laatstGekozen = performance.now();
        const spelers = new Set();
        if (mag() && !rustig.matches) {
            // Posities rekenen we uit de meting (geen dure opmeting van de pagina).
            const breed = rij.clientWidth;
            const plek = (d) => (band ? d.x - pos : d.doek.getBoundingClientRect().left - rij.getBoundingClientRect().left);
            const zichtbaar = (d) => { const x = plek(d); return x + d.w > 0 && x < breed; };
            const afstandTot = (d) => Math.abs(plek(d) + d.w / 2 - breed / 2);
            let beste = null, afstand = Infinity, huidig = Infinity;
            films.forEach((f) => f.doeken.forEach((d) => {
                if (!zichtbaar(d)) return;
                const a = afstandTot(d);
                if (a < afstand) { afstand = a; beste = f; }
                if (f === midden_film) huidig = 0; // nog in beeld
                if (boven && d.doek.parentElement.matches(':hover')) spelers.add(f);
            }));
            // Om de beurt: de huidige speelt helemaal af (zolang hij in beeld is).
            // Daarna gaat de beurt naar de reel die nu het dichtst bij het midden staat,
            // maar niet meteen weer dezelfde.
            const bezig = midden_film && huidig === 0 && midden_film.video && !midden_film.video.ended && !midden_film.klaar;
            if (!bezig) {
                let nieuw = null, nieuwAfstand = Infinity;
                films.forEach((f) => f.doeken.forEach((d) => {
                    if (f.klaar && performance.now() - f.klaar < 12000) return;
                    if (!zichtbaar(d)) return;
                    const a = afstandTot(d);
                    if (a < nieuwAfstand) { nieuwAfstand = a; nieuw = f; }
                }));
                beste = nieuw || beste;
                if (beste) beste.klaar = 0;
            } else beste = midden_film;
            midden_film = beste;
            if (beste) spelers.add(beste);
        }
        films.forEach((f) => {
            if (spelers.has(f)) {
                if (!f.video) {
                    f.video = Object.assign(document.createElement('video'), { muted: true, loop: false, playsInline: true, preload: 'auto', src: f.bron });
                    // Eén keer helemaal afgespeeld: de beurt gaat naar de volgende.
                    // Stopt hij, dan vaagt hij zacht terug naar de nette omslag (geen half beeld).
                    const rust = () => { f.doeken.forEach((d) => d.doek.parentElement.classList.remove('speelt')); sfeerRust(f); };
                    const strook = f.doeken[0].doek.dataset.sfeer;
                    if (strook) { f.strook = new Image(); f.strook.src = strook; f.sfeerIdx = -1; }
                    f.video.addEventListener('ended', () => { rust(); f.klaar = performance.now(); kies(); });
                    f.video.addEventListener('playing', () => { f.nieuw = true; teken(f); });
                    f.video.addEventListener('pause', rust);
                } else if (f.video.paused && !spelersHover(f)) {
                    f.video.currentTime = 0; // weer aan de beurt: netjes vanaf het begin
                }
                if (f.video.paused) f.video.play().catch(() => { /* dan blijft het stille beeld staan */ });
            } else if (f.video && !f.video.paused) f.video.pause();
        });
    };
    const regel = () => {
        if (!band && !rustig.matches) bouwBand();
        kies();
        start();
    };

    // ── Muis, vinger, toetsenbord ──
    rij.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') boven = true; });
    rij.addEventListener('pointerover', (e) => { if (e.pointerType === 'mouse' && e.target.closest('.soc-reel')) kies(); });
    rij.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') boven = false; });
    rij.addEventListener('pointerdown', (e) => {
        if (!band || e.button !== 0) return;
        focusDoel = null;
        sleep = { id: e.pointerId, x: e.clientX, begin: pos, lx: e.clientX, lt: e.timeStamp, vx: 0, bewogen: false };
    });
    rij.addEventListener('pointermove', (e) => {
        if (!sleep || e.pointerId !== sleep.id) return;
        const dx = e.clientX - sleep.x;
        if (!sleep.bewogen) {
            if (Math.abs(dx) < 6) return;
            sleep.bewogen = true;
            try { rij.setPointerCapture(e.pointerId); } catch { /* niet erg */ }
            rij.classList.add('is-slepen');
        }
        pos = sleep.begin - dx;
        const dt = e.timeStamp - sleep.lt;
        if (dt > 0) sleep.vx = 0.7 * (-(e.clientX - sleep.lx) / dt * 1000) + 0.3 * sleep.vx;
        sleep.lx = e.clientX;
        sleep.lt = e.timeStamp;
        band.style.transform = `translate3d(${(-pos).toFixed(2)}px,0,0)`;
    });
    const laatLos = (e) => {
        if (!sleep || e.pointerId !== sleep.id) return;
        if (sleep.bewogen) {
            // zachte uitloop in de richting van de veeg
            snel = e.timeStamp - sleep.lt > 120 ? 0 : Math.max(-900, Math.min(900, sleep.vx));
            verbergKlik = true;
            window.setTimeout(() => { verbergKlik = false; }, 300);
        }
        sleep = null;
        rij.classList.remove('is-slepen');
        zet();
        start();
    };
    rij.addEventListener('pointerup', laatLos);
    rij.addEventListener('pointercancel', laatLos);
    rij.addEventListener('click', (e) => { if (verbergKlik) { e.preventDefault(); e.stopPropagation(); verbergKlik = false; } }, true);
    rij.addEventListener('dragstart', (e) => e.preventDefault());
    rij.addEventListener('wheel', (e) => {
        if (!band || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
        e.preventDefault();
        focusDoel = null;
        pos += e.deltaX;
        snel = 0;
        zet();
        start();
    }, { passive: false });
    rij.addEventListener('focusin', (e) => {
        const r = e.target.closest('.soc-reel');
        if (!band || !r) return;
        // Alleen bij het toetsenbord stoppen; na een muisklik loopt de band gewoon door.
        let toets = true;
        try { toets = r.matches(':focus-visible'); } catch { /* oude browser: wel stoppen */ }
        if (!toets) return;
        focus = true;
        rij.scrollLeft = 0;
        // schuif de reel met focus netjes in beeld
        const kaart = r.getBoundingClientRect(), vak = rij.getBoundingClientRect();
        const rand = 16;
        let doel = pos;
        if (kaart.left < vak.left + rand) doel -= vak.left + rand - kaart.left;
        else if (kaart.right > vak.right - rand) doel += kaart.right - (vak.right - rand);
        focusDoel = doel;
        start();
    });
    rij.addEventListener('focusout', (e) => {
        if (rij.contains(e.relatedTarget)) return;
        focus = false;
        focusDoel = null;
        pos = wrap(pos);
        zet();
    });
    rij.addEventListener('scroll', () => { if (band) rij.scrollLeft = 0; });

    if (!rustig.matches) bouwBand(); // meteen, zodat er later niets verspringt

    let wacht = 0;
    window.addEventListener('resize', () => {
        window.clearTimeout(wacht);
        wacht = window.setTimeout(() => { if (band) meet(); }, 150);
    });

    new IntersectionObserver(([m]) => { zien = m.isIntersecting; regel(); }, { threshold: 0.2 }).observe(rij);
    new MutationObserver(regel).observe(html, { attributes: true, attributeFilter: ['class'] });
    document.addEventListener('visibilitychange', regel);
    luisterMedia(rustig, regel);
})();

// ── Al mijn werk: sfeerlicht achter de foto waar je muis op staat ──
// Net als bij de video's: een uitvergrote, vervaagde kopie van de foto zelf
// ligt erachter, dus de gloed heeft precies de kleuren van die foto. Twee lagen
// vloeien zacht in elkaar over als je van foto naar foto gaat.
(() => {
    const galerij = document.querySelector('.gallery');
    const raster = galerij && galerij.querySelector('.gallery-grid');
    if (!raster || !window.matchMedia('(hover: hover)').matches) return;
    galerij.classList.add('met-sfeer');
    const lagen = [0, 1].map(() => {
        const img = document.createElement('img');
        img.className = 'gallery-sfeer';
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
        img.decoding = 'async';
        galerij.insertBefore(img, raster);
        return img;
    });
    let beurt = 0, huidig = null, weg = 0;
    const toon = (item) => {
        window.clearTimeout(weg);
        if (item === huidig) return;
        huidig = item;
        const foto = item.querySelector('img');
        if (!foto) return;
        const laag = lagen[beurt ^ 1];
        const r = item.getBoundingClientRect(), g = galerij.getBoundingClientRect();
        laag.style.left = `${r.left - g.left}px`;
        laag.style.top = `${r.top - g.top}px`;
        laag.style.width = `${r.width}px`;
        laag.style.height = `${r.height}px`;
        laag.src = foto.currentSrc || foto.src;
        const zet = () => {
            if (huidig !== item) return;
            beurt ^= 1;
            lagen[beurt].classList.add('aan');
            lagen[beurt ^ 1].classList.remove('aan');
        };
        (laag.decode ? laag.decode() : Promise.resolve()).then(zet, zet);
    };
    const verberg = () => {
        weg = window.setTimeout(() => { huidig = null; lagen.forEach((l) => l.classList.remove('aan')); }, 60);
    };
    raster.querySelectorAll('.gallery-item').forEach((item) => {
        item.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') toon(item); });
        item.addEventListener('pointerleave', verberg);
        item.addEventListener('focus', () => { let toets = true; try { toets = item.matches(':focus-visible'); } catch { /* oude browser */ } if (toets) toon(item); });
        item.addEventListener('blur', verberg);
    });
    // Verandert de indeling (filter, venstergrootte), dan gaat het licht netjes uit.
    window.addEventListener('resize', verberg);
    galerij.querySelectorAll('.filter-chip').forEach((k) => k.addEventListener('click', verberg));
})();


// ═══════════════════════════════════════════
// Telefoon: tijdens het scrollen staan de versieringen even stil
// ═══════════════════════════════════════════
// Op een telefoon moet het scherm bij elke scrollbeweging alles wat zweeft
// opnieuw samenstellen. Door de zwevende vormen en gloed even te laten wachten
// zolang je scrollt, gaat alle kracht naar het scrollen zelf. Daarna zweven ze
// gewoon verder; je merkt het bijna niet.
(() => {
    if (!window.matchMedia('(hover: none)').matches || !document.getAnimations) return;
    const html = document.documentElement;
    let gemerkt = 0, klaar = 0;
    const merk = () => {
        document.getAnimations().forEach((a) => {
            const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : null;
            const el = a.effect && a.effect.target;
            if (t && t.iterations === Infinity && el && el.classList) el.classList.add('zuinig-stil');
        });
    };
    window.addEventListener('scroll', () => {
        const nu = performance.now();
        if (nu - gemerkt > 2000) { gemerkt = nu; merk(); } // nieuwe versieringen ook meenemen
        if (!html.classList.contains('scrolt')) html.classList.add('scrolt');
        window.clearTimeout(klaar);
        klaar = window.setTimeout(() => html.classList.remove('scrolt'), 220);
    }, { passive: true });
})();

// ═══════════════════════════════════════════
// Zuinige stand
// ═══════════════════════════════════════════
// Een website kan niet zien of 'energiebesparing' aan staat. Wel merken we het
// gevolg: de browser tekent dan maar 30 beelden per seconde (iPhone, Safari en
// Chrome doen dat). Ook een bijna lege batterij die niet laadt telt mee (alleen
// Chrome vertelt dat). Dan wordt de site vanzelf rustiger: doorlopende
// versieringen staan stil en video's spelen niet vanzelf. Eén keer per bezoek
// zie je daar een klein bericht over, met een knop om toch alles aan te zetten.
(() => {
    const html = document.documentElement;
    const lees = (k) => { try { return sessionStorage.getItem(k); } catch { return null; } };
    const bewaar = (k, w) => { try { sessionStorage.setItem(k, w); } catch { /* privémodus: niet erg */ } };
    if (lees('zuinig-keus') === 'uit') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return; // dan is alles al rustig

    // We merken elk element met een eindeloze animatie; de CSS zet die stil zolang
    // html.is-zuinig aan staat. Zo blijft het pauzeren buiten beeld gewoon werken.
    const pauzeerVersiering = () => {
        if (!document.getAnimations) return;
        document.getAnimations().forEach((a) => {
            const t = a.effect && a.effect.getTiming ? a.effect.getTiming() : null;
            const el = a.effect && a.effect.target;
            if (t && t.iterations === Infinity && el && el.classList) el.classList.add('zuinig-stil');
        });
    };

    let melding = null, weg = 0;
    const toon = (tekst) => {
        if (lees('zuinig-gemeld')) return;
        const laat = () => {
            if (html.dataset.intro === '1') { window.setTimeout(laat, 800); return; } // eerst de intro
            bewaar('zuinig-gemeld', '1');
            melding = document.createElement('div');
            melding.className = 'zuinig-melding';
            melding.setAttribute('role', 'status');
            melding.innerHTML = `<span>${tekst}</span><button type="button">Toch alles aan</button>`;
            melding.querySelector('button').addEventListener('click', zetUit);
            document.body.appendChild(melding);
            requestAnimationFrame(() => requestAnimationFrame(() => melding.classList.add('is-zichtbaar')));
            weg = window.setTimeout(verberg, 8000);
            melding.addEventListener('pointerenter', () => window.clearTimeout(weg));
            melding.addEventListener('pointerleave', () => { weg = window.setTimeout(verberg, 3000); });
        };
        laat();
    };
    const verberg = () => {
        if (!melding) return;
        const m = melding;
        melding = null;
        m.classList.remove('is-zichtbaar');
        window.setTimeout(() => m.remove(), 500);
    };
    const zetAan = (tekst) => {
        if (html.classList.contains('is-zuinig') || lees('zuinig-keus') === 'uit') return;
        html.classList.add('is-zuinig');
        pauzeerVersiering();
        toon(tekst);
    };
    function zetUit() {
        bewaar('zuinig-keus', 'uit');
        html.classList.remove('is-zuinig');
        verberg();
    }
    // Komen er later nieuwe versieringen in beeld, dan staan die ook stil.
    let nakijk = 0;
    window.addEventListener('scroll', () => {
        if (!html.classList.contains('is-zuinig')) return;
        window.clearTimeout(nakijk);
        nakijk = window.setTimeout(pauzeerVersiering, 400);
    }, { passive: true });

    // 1. Beeldsnelheid meten, twee keer, en alleen als je echt kijkt.
    const meet = () => new Promise((klaar) => {
        const tijden = [];
        let vorige = 0;
        const stap = (t) => {
            if (document.hidden || html.classList.contains('is-stil')) { klaar(null); return; }
            if (vorige) tijden.push(t - vorige);
            vorige = t;
            if (tijden.length < 60) requestAnimationFrame(stap);
            else { tijden.sort((a, b) => a - b); klaar(tijden[30]); }
        };
        requestAnimationFrame(stap);
    });
    const controleer = async () => {
        const eerste = await meet();
        if (!eerste || eerste < 27) return; // vlot genoeg (of niet te meten)
        await new Promise((r) => window.setTimeout(r, 3000));
        const tweede = await meet();
        if (tweede && tweede >= 27) zetAan('Je apparaat bespaart energie. Daarom beweegt de site wat rustiger.');
    };
    const begin = () => window.setTimeout(controleer, 2500);
    if (document.readyState === 'complete') begin(); else window.addEventListener('load', begin, { once: true });

    // 2. Batterij bijna leeg en niet aan de lader (alleen in Chrome en Edge).
    if (navigator.getBattery) {
        navigator.getBattery().then((b) => {
            const kijk = () => { if (!b.charging && b.level <= 0.2) zetAan('Je batterij is bijna leeg. Daarom beweegt de site wat rustiger.'); };
            kijk();
            b.addEventListener('levelchange', kijk);
            b.addEventListener('chargingchange', kijk);
        }).catch(() => { /* niet beschikbaar */ });
    }
})();

// De letters van de naam: na hun binnenkomst halen we de animatie eraf (zie
// .letter-klaar in style.css). Dat scheelt de processor werk bij elk beeld.
document.addEventListener('animationend', (e) => {
    if ((e.animationName === 'letterUp' || e.animationName === 'letterUpMob') && e.target.classList.contains('letter')) {
        e.target.classList.add('letter-klaar');
    }
});

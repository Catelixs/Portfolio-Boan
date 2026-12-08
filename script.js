// ═══════════════════════════════════════════
// Image Protection
// ═══════════════════════════════════════════

// Disable right-click on images
document.addEventListener('contextmenu', (e) => {
    if (e.target.tagName === 'IMG') {
        e.preventDefault();
    }
});

// Disable drag on images
document.querySelectorAll('img').forEach(img => {
    img.setAttribute('draggable', 'false');
});

// Disable certain keyboard shortcuts when viewing images
document.addEventListener('keydown', (e) => {
    // Disable Ctrl+S, Ctrl+Shift+S, Ctrl+U
    if ((e.ctrlKey && e.key === 's') ||
        (e.ctrlKey && e.shiftKey && e.key === 'S') ||
        (e.ctrlKey && e.key === 'u')) {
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
    scrollProgress.style.width = scrollPercent + '%';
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
        galleryProgressBar.style.height = progress + '%';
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

document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;

    // Small dot follows instantly
    cursorDot.style.left = mouseX + 'px';
    cursorDot.style.top = mouseY + 'px';
});

// Smooth cursor following
function animateCursor() {
    const dx = mouseX - cursorX;
    const dy = mouseY - cursorY;

    cursorX += dx * 0.15;
    cursorY += dy * 0.15;

    cursor.style.left = cursorX + 'px';
    cursor.style.top = cursorY + 'px';

    requestAnimationFrame(animateCursor);
}
animateCursor();

// Hover effect on interactive elements
const hoverElements = document.querySelectorAll('a, button, .gallery-item, .project-card, .lightbox-close, .lightbox-nav');
hoverElements.forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('hover'));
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
    form.addEventListener('submit', async function(e) {
        e.preventDefault();

        const btn = form.querySelector('.btn');
        const origineleTekst = btn.textContent;

        btn.disabled = true;
        btn.textContent = 'Versturen…';
        formStatus.dataset.staat = '';
        formStatus.textContent = 'Versturen…';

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
        } catch (fout) {
            formStatus.dataset.staat = 'fout';
            formStatus.textContent = 'Versturen lukte niet. Probeer het nog eens of mail naar Boan.Lardinois@student.gildeopleidingen.nl.';
            btn.textContent = origineleTekst;
        } finally {
            btn.disabled = false;
        }
    });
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
const lightboxCounter = document.getElementById('lightbox-counter');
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

function toonBeeld() {
    const beeld = reeks[currentIndex];
    lightboxCounter.textContent = `${currentIndex + 1} / ${reeks.length}`;
    wisselBeeld(beeld.bron, beeld.alt);
    laadBurenVoor();
}

// Het nieuwe beeld wordt eerst opgehaald en pas daarna verwisseld. Zo blijft de
// huidige foto staan terwijl de volgende binnenkomt, in plaats van een lege
// flits. De teller is er voor als je snel doorklikt: alleen de laatste telt.
let wisselTeller = 0;

function wisselBeeld(bron, alt) {
    const beurt = ++wisselTeller;

    const plaats = () => {
        if (beurt !== wisselTeller) return;

        lightboxImg.src = bron;
        lightboxImg.alt = alt;

        // Mini-animatie bij het wisselen: het beeld komt terug uit zijn eigen
        // maat en fadet in. Staat beweging uit, dan gebeurt dit niet.
        const rustig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!rustig && lightboxImg.animate) {
            lightboxImg.animate(
                [
                    { opacity: 0, transform: 'scale(0.985)' },
                    { opacity: 1, transform: 'scale(1)' },
                ],
                { duration: 240, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' }
            );
        }
    };

    const voor = new Image();
    voor.onload = plaats;
    voor.onerror = plaats;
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
    reeks = bouwReeks();
    currentIndex = beginVan(item);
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
    toonBeeld();
}

function showNextImage() {
    currentIndex = (currentIndex + 1) % aantalBeelden();
    toonBeeld();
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

// Audio starten bij page load (gemuted = volume 0)
bgAudio.volume = 0;

// Start audio bij page load
window.addEventListener('load', () => {
    const playPromise = bgAudio.play();
    if (playPromise !== undefined) {
        playPromise
            .then(() => {
                audioPlaying = true;
                audioStarted = true;
                updateVisualizer();
            })
            .catch(error => {
                console.log('Audio autoplay prevented:', error);
                audioPlaying = false;
                audioStarted = false;
                updateVisualizer();
            });
    }
});

// Check of audio speelt
bgAudio.addEventListener('playing', () => {
    audioPlaying = true;
    audioStarted = true;
    updateVisualizer();
});

bgAudio.addEventListener('pause', () => {
    audioPlaying = false;
    updateVisualizer();
});

// Smooth fade functie
function fadeVolume(targetVol, duration = 1000) {
    const startVol = bgAudio.volume;
    const startTime = performance.now();

    function animateFade(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Ease-in-out
        const easeProgress = progress < 0.5
            ? 2 * progress * progress
            : 1 - Math.pow(-2 * progress + 2, 2) / 2;

        bgAudio.volume = startVol + (targetVol - startVol) * easeProgress;

        if (progress < 1) {
            requestAnimationFrame(animateFade);
        }
    }

    requestAnimationFrame(animateFade);
}

// Klik op visualizer = play/pause
if (audioVisualizer) {
    audioVisualizer.addEventListener('click', () => {
        if (!audioStarted) {
            bgAudio.play().then(() => {
                audioStarted = true;
                audioPlaying = true;
                fadeVolume(savedVolume, 1000);
                isMuted = false;
                volumeSlider.value = savedVolume * 100;
                updateVisualizer();
            });
            return;
        }

        if (isMuted) {
            fadeVolume(savedVolume, 1000);
            isMuted = false;
            volumeSlider.value = savedVolume * 100;
        } else {
            savedVolume = bgAudio.volume;
            fadeVolume(0, 1000);
            isMuted = true;
            volumeSlider.value = 0;
        }
        updateVisualizer();
    });
}

// Volume slider
volumeSlider.addEventListener('input', (e) => {
    e.stopPropagation();
    const newVolume = parseFloat(e.target.value) / 100;
    savedVolume = newVolume;
    bgAudio.volume = newVolume;

    if (newVolume === 0) {
        isMuted = true;
    } else {
        isMuted = false;
    }
    updateVisualizer();
});

// Update visualizer state
function updateVisualizer() {
    if (!audioVisualizer) return;

    if (audioPlaying && !isMuted) {
        // Muziek speelt - toon visualizer
        audioVisualizer.classList.add('playing');
        audioVisualizer.classList.remove('paused');
        audioVisualizer.setAttribute('aria-pressed', 'true');
    } else {
        // Muziek gepauzeerd/gemuted - toon play icon
        audioVisualizer.classList.add('paused');
        audioVisualizer.classList.remove('playing');
        audioVisualizer.setAttribute('aria-pressed', 'false');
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
    speler.volume = 0.12 + Math.random() * 0.06;

    try {
        speler.currentTime = 0;
        const bezig = speler.play();
        if (bezig && bezig.catch) bezig.catch(() => { /* stil */ });
    } catch (fout) { /* browser zonder geluid: gewoon doorgaan */ }
}

// De sweep hoort bij de themawissel. Ook die verschuift elke keer een beetje
// van toonhoogte en sterkte, maar blijft verder rustig.
const sweepSpeler = new Audio('assets/audio/sweep.wav');
sweepSpeler.preload = 'auto';
sweepSpeler.preservesPitch = false;
sweepSpeler.mozPreservesPitch = false;
sweepSpeler.webkitPreservesPitch = false;

function speelSweep() {
    if (!geluidAan) return;

    sweepSpeler.playbackRate = 0.92 + Math.random() * 0.16;
    sweepSpeler.volume = 0.28 + Math.random() * 0.10;

    try {
        sweepSpeler.currentTime = 0;
        const bezig = sweepSpeler.play();
        if (bezig && bezig.catch) bezig.catch(() => { /* stil */ });
    } catch (fout) { /* browser zonder geluid: gewoon doorgaan */ }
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
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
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

if (banner && bannerTrack && bannerTrack.getAnimations) {
    const gevonden = bannerTrack.getAnimations();
    const animatie = gevonden.find(a => a.animationName === 'bannerScroll') || gevonden[0] || null;

    // De duur van de animatie bepaalt hoeveel milliseconden één pixel veeg is
    const timing = animatie ? animatie.effect.getComputedTiming().duration : 0;
    const cyclus = typeof timing === 'number' ? timing : 20000;
    let kopieBreedte = bannerTrack.scrollWidth / 4;   // breedte van één herhaling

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

        if (!kopieBreedte) kopieBreedte = bannerTrack.scrollWidth / 4;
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
        kopieBreedte = bannerTrack.scrollWidth / 4;
    });
}
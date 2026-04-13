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
const hoverElements = document.querySelectorAll('a, button, .gallery-item, .project-card');
hoverElements.forEach(el => {
    el.addEventListener('mouseenter', () => cursor.classList.add('hover'));
    el.addEventListener('mouseleave', () => cursor.classList.remove('hover'));
});

// ═══════════════════════════════════════════
// Scroll Animations
// ═══════════════════════════════════════════
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
        }
    });
}, observerOptions);

document.querySelectorAll('.fade-in').forEach(el => {
    observer.observe(el);
});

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
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// ═══════════════════════════════════════════
// Form Submission
// ═══════════════════════════════════════════
const form = document.querySelector('.contact-form');
form.addEventListener('submit', function(e) {
    e.preventDefault();

    const btn = form.querySelector('.btn');
    const originalText = btn.textContent;

    btn.textContent = 'Verstuurd!';
    btn.style.background = '#22c55e';

    setTimeout(() => {
        btn.textContent = originalText;
        btn.style.background = '';
        form.reset();
    }, 2000);
});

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
let currentIndex = 0;

function openLightbox(index) {
    currentIndex = index;
    const img = galleryItems[index].querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCounter.textContent = `${index + 1} / ${galleryItems.length}`;
    lightbox.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeLightbox() {
    lightbox.classList.remove('active');
    document.body.style.overflow = '';
}

function showPrevImage() {
    currentIndex = (currentIndex - 1 + galleryItems.length) % galleryItems.length;
    const img = galleryItems[currentIndex].querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCounter.textContent = `${currentIndex + 1} / ${galleryItems.length}`;
}

function showNextImage() {
    currentIndex = (currentIndex + 1) % galleryItems.length;
    const img = galleryItems[currentIndex].querySelector('img');
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightboxCounter.textContent = `${currentIndex + 1} / ${galleryItems.length}`;
}

// Click on gallery item to open lightbox
galleryItems.forEach((item, index) => {
    item.addEventListener('click', () => openLightbox(index));
});

// Close lightbox
closeBtn.addEventListener('click', closeLightbox);
lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox();
});

// Navigate through images
prevBtn.addEventListener('click', showPrevImage);
nextBtn.addEventListener('click', showNextImage);

// Keyboard navigation
document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('active')) return;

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
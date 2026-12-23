// Shared DOM helpers for classic scripts.
window.LaPaz = window.LaPaz || {};
window.LaPaz.qs = function qs(sel, root) { return (root || document).querySelector(sel); };
window.LaPaz.qsa = function qsa(sel, root) { return [...(root || document).querySelectorAll(sel)]; };
window.LaPaz.ready = function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
    else fn();
};
// ── NAV SCROLL ──────────────────────────────────────────────────────────────
const nav = document.getElementById('nav');
let ticking = false;

window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
        nav.classList.toggle('scrolled', window.scrollY > 40);
        ticking = false;
    });
}, { passive: true });


// ── MOBILE MENU ──────────────────────────────────────────────────────────────
const burger = document.querySelector('.burger');
const mNav   = document.getElementById('mNav');

function lockScroll() {
    const scrollY = window.scrollY;
    document.body.style.position = 'fixed';
    document.body.style.top      = `-${scrollY}px`;
    document.body.style.left     = '0';
    document.body.style.right    = '0';
    document.body.dataset.scrollY = scrollY;
}

function unlockScroll() {
    const scrollY = parseInt(document.body.dataset.scrollY || '0', 10);
    document.body.style.position = '';
    document.body.style.top      = '';
    document.body.style.left     = '';
    document.body.style.right    = '';
    window.scrollTo(0, scrollY);
}

function toggleMenu() {
    const isOpen = mNav.classList.toggle('open');
    burger.classList.toggle('open', isOpen);
    nav.classList.toggle('menu-open', isOpen);
    isOpen ? lockScroll() : unlockScroll();
}

function closeMenu() {
    if (!mNav.classList.contains('open')) return;
    mNav.classList.remove('open');
    burger.classList.remove('open');
    nav.classList.remove('menu-open');
    unlockScroll();
}

// Đóng menu khi bấm ra ngoài
document.addEventListener('click', (e) => {
    if (
        mNav.classList.contains('open') &&
        !mNav.contains(e.target) &&
        !burger.contains(e.target)
    ) {
        closeMenu();
    }
});


// ── SCROLL REVEAL (2 chiều, đa hướng) ───────────────────────────────────────
const REVEAL_SEL = '.reveal, .reveal-left, .reveal-right, .reveal-scale';

const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
        const el = entry.target;
        if (entry.isIntersecting) {
            el.classList.remove('hiding');
            requestAnimationFrame(() => el.classList.add('visible'));
        } else {
            if (el.classList.contains('visible')) {
                el.classList.add('hiding');
                el.classList.remove('visible');
            }
        }
    });
}, {
    threshold: 0.08,
    rootMargin: '0px 0px -40px 0px'
});

document.querySelectorAll(REVEAL_SEL).forEach((el) => revealObserver.observe(el));


// ── BLUR-UP IMAGE LOADING ─────────────────────────────────────────────────────
// Mọi ảnh bắt đầu ở trạng thái mờ (img-loading).
// Khi load xong → thêm img-loaded → CSS transition fade in mượt.
// Hero images (fetchpriority=high) skip blur-up vì đã load rất nhanh.
function setupBlurUp() {
    document.querySelectorAll('img').forEach((img) => {
        // Bỏ qua hero images — đã được preload, không cần blur-up
        if (img.getAttribute('fetchpriority') === 'high') return;
        // Bỏ qua ảnh cafe-menu — opacity/visibility do CSS .cmv-active quản lý riêng,
        // thêm img-loading sẽ giữ filter:blur ngay cả khi hover đúng món
        if (img.classList.contains('cafe-menu-img-main')) return;
        // Bỏ qua ảnh đã load xong (từ cache)
        if (img.complete && img.naturalWidth > 0) return;

        img.classList.add('img-loading');

        img.addEventListener('load', () => {
            img.classList.remove('img-loading');
            img.classList.add('img-loaded');
        }, { once: true });

        img.addEventListener('error', () => {
            img.classList.remove('img-loading');
        }, { once: true });
    });
}

// Chạy ngay sau DOM ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', setupBlurUp);
} else {
    setupBlurUp();
}


// ── CAFE MENU TABS — legacy compatibility ──────────────────────────────────
function switchTab(btn, panelId) {
    document.querySelectorAll('.mtab').forEach((t) => t.classList.remove('on'));
    document.querySelectorAll('.mpanel').forEach((p) => p.classList.remove('on'));
    if (btn) btn.classList.add('on');
    const panel = document.getElementById(panelId);
    if (panel) panel.classList.add('on');

    document.querySelectorAll('.cafe-menu-img-main').forEach((img) => img.classList.remove('cmv-active'));
    const def = document.querySelector('.cmv-default');
    if (def) def.classList.add('cmv-active');
}
window.switchTab = switchTab;

// ── INTERACTIVE CAFE MENU — tabs + product image hover/click ────────────────
(function initCafeProductMenu() {
    function ready(fn) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', fn);
        } else {
            fn();
        }
    }

    ready(() => {
        const section = document.querySelector('#cafe');
        if (!section) return;

        const tabs = [...section.querySelectorAll('.cafe-menu-tab[data-cafe-tab]')];
        const board = section.querySelector('.cafe-menu-board');
        const panels = [...section.querySelectorAll('.cafe-menu-panel[data-cafe-panel]')];
        const productImages = [...section.querySelectorAll('.cafe-product-img[data-product-key]')];
        const title = section.querySelector('#cafeProductTitle');
        const caption = section.querySelector('#cafeProductCaption');
        let mobileSelect = null;

        function ensureMobileDropdown() {
            const tabsWrap = section.querySelector('.cafe-menu-tabs');
            if (!tabsWrap || section.querySelector('.cafe-menu-select-wrap')) return;

            const wrap = document.createElement('label');
            wrap.className = 'cafe-menu-select-wrap';
            wrap.innerHTML = `
                <span class="cafe-menu-select-label">Chọn nhóm món</span>
                <select class="cafe-menu-select" aria-label="Chọn nhóm món trong menu cafe"></select>
            `;

            mobileSelect = wrap.querySelector('.cafe-menu-select');
            tabs.forEach((tab) => {
                const option = document.createElement('option');
                option.value = tab.dataset.cafeTab;
                option.textContent = tab.textContent.trim();
                mobileSelect.appendChild(option);
            });

            mobileSelect.addEventListener('change', () => activateTab(mobileSelect.value));
            tabsWrap.insertAdjacentElement('afterend', wrap);
        }

        const categoryDefaults = {
            coffee: {
                title: 'Cà phê phin',
                caption: 'Đen nóng / đá, nâu nóng / đá, bạc xỉu và kem trứng.',
                price: '25k – 30k'
            },
            matcha: {
                title: 'Matcha',
                caption: 'Matcha latte, matcha dừa và matcha xoài.',
                price: '35k'
            },
            tea: {
                title: 'Trà',
                caption: 'Trà chanh, trà tắc, trà đào cam sả và trà hoa quả nhiệt đới.',
                price: '20k – 25k'
            },
            juice: {
                title: 'Nước hoa quả',
                caption: 'Chanh tươi, cam tươi, chanh leo, ép dưa hấu và ép cam cà rốt.',
                price: '25k – 30k'
            },
            smoothie: {
                title: 'Sinh tố',
                caption: 'Bơ, xoài, mãng cầu, chanh leo và chanh leo tuyết.',
                price: '35k'
            },
            'milk-tea': {
                title: 'Trà sữa',
                caption: 'Trà sữa socola, khoai môn, sữa tươi trân châu và trà sữa matcha.',
                price: '25k – 30k'
            },
            dessert: {
                title: 'Pudding',
                caption: 'Kem trứng, matcha, panna cotta và tàu hũ.',
                price: '10k – 15k'
            },
            topping: {
                title: 'Topping',
                caption: 'Khúc bạch, thạch trà và topping lá nếp.',
                price: '5k'
            },
            yogurt: {
                title: 'Sữa chua & đá xay',
                caption: 'Sữa chua đá nguyên vị, sữa chua mix vị và đá xay kem tươi.',
                price: '25k – 30k'
            }
        };

        function updateProductVisual(key, override) {
            const fallback = categoryDefaults[key] || categoryDefaults.coffee;
            productImages.forEach((img) => img.classList.toggle('is-active', img.dataset.productKey === key));

            if (title) title.textContent = override?.title || fallback.title;
            if (caption) caption.textContent = override?.caption || fallback.caption;
        }

        function activateTab(key) {
            if (board) {
                board.classList.remove('is-switching');
                // Force reflow so CSS animation restarts smoothly on every tab change.
                void board.offsetWidth;
                board.classList.add('is-switching');
                window.setTimeout(() => board.classList.remove('is-switching'), 380);
            }

            tabs.forEach((tab) => tab.classList.toggle('is-active', tab.dataset.cafeTab === key));
            panels.forEach((panel) => {
                const isTarget = panel.dataset.cafePanel === key;
                panel.classList.toggle('is-active', isTarget);
                if (isTarget) panel.scrollTop = 0;
            });
            section.querySelectorAll('.cafe-menu-card.is-hovered').forEach((el) => el.classList.remove('is-hovered'));
            if (mobileSelect && mobileSelect.value !== key) mobileSelect.value = key;
            updateProductVisual(key);
        }

        ensureMobileDropdown();

        tabs.forEach((tab) => {
            tab.addEventListener('click', () => activateTab(tab.dataset.cafeTab));
        });

        // Ảnh minh họa chỉ đổi theo tab đang chọn.
        // Các món trong tab vẫn có hiệu ứng hover/focus để người dùng biết đang trỏ vào món nào,
        // nhưng không còn đổi ảnh/title/caption theo từng món để tránh kẹt ảnh sai.
        section.querySelectorAll('.cafe-menu-card[data-product-key]').forEach((item) => {
            const setHovered = () => {
                section.querySelectorAll('.cafe-menu-card.is-hovered').forEach((el) => el.classList.remove('is-hovered'));
                item.classList.add('is-hovered');
            };
            item.addEventListener('mouseenter', setHovered);
            item.addEventListener('focusin', setHovered);
            item.addEventListener('click', setHovered);
        });

        activateTab('coffee');
    });
})();

// ── JUMP TO CAFE TAB FROM OTHER LINKS ─────────────────────
(function initCafeJumpLinks() {
    function ready(fn) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', fn);
        } else {
            fn();
        }
    }

    ready(() => {
        document.querySelectorAll('[data-cafe-jump]').forEach((link) => {
            link.addEventListener('click', (e) => {
                e.preventDefault();

                const key = link.dataset.cafeJump;
                const cafeSection = document.querySelector('#cafe');
                const targetTab = document.querySelector(
                    `#cafe .cafe-menu-tab[data-cafe-tab="${key}"]`
                );

                if (!cafeSection || !targetTab) return;

                cafeSection.scrollIntoView({
                    behavior: 'smooth',
                    block: 'start'
                });

                window.setTimeout(() => {
                    targetTab.click();
                }, 350);
            });
        });
    });
})();
// ── RELOAD SCROLL CORRECTION ─────────────────────────────────────────────────
// Khi reload ở giữa trang, browser restore scroll position nhưng ảnh lazy
// chưa load xong làm layout cao lên → vị trí bị hụt.
// Fix: ghi nhớ scrollY ngay khi script chạy (trước khi layout thay đổi),
// sau window "load" (ảnh đã settle) → scroll instant lại đúng chỗ.
(function fixReloadScroll() {
    // Lấy scrollY sớm nhất — thời điểm này layout chưa bị lazy images đẩy
    const savedY = window.scrollY;

    window.addEventListener('load', () => {
        const hash = window.location.hash;

        if (hash) {
            // Có hash → scroll về đúng section sau khi layout ổn định
            const target = document.querySelector(hash);
            if (!target) return;
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    const navH = document.getElementById('nav').getBoundingClientRect().height;
                    const y    = target.getBoundingClientRect().top + window.scrollY - navH - 8;
                    window.scrollTo({ top: y, behavior: 'instant' });
                });
            });
        } else if (savedY > 100) {
            // Không có hash, đang ở giữa trang.
            // Tại thời điểm "load", ảnh lazy đã load xong và layout đã settle.
            // window.scrollY bây giờ là vị trí browser đã restore — nhưng có thể
            // bị lệch so với savedY vì layout cao hơn sau khi ảnh load.
            // Scroll instant lại chính savedY (vị trí lúc mới mở trang) để khớp.
            requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                    window.scrollTo({ top: savedY, behavior: 'instant' });
                });
            });
        }
    });
})();


// Below-the-fold image preloading preserved from former inline script.
function goToCafeTab(tabId) {
    const btn = document.querySelector(`button[onclick="switchTab(this,'${tabId}')"]`);
    if (btn) switchTab(btn, tabId);
}

(function preloadBelowFold() {
    const GROUP3 = [
        'assets/images/rooms/phong_2_giuong.webp',
        'assets/images/rooms/phong_1_giuong.webp',
        'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800&q=80&auto=format&fit=crop',
        'assets/images/attractions/kim_boi.webp',
        'assets/images/attractions/thac_may.webp',
        'assets/images/attractions/cuc_phuong.webp',
        'assets/images/attractions/trang_an.webp',
        'assets/images/attractions/chua_hang.webp',
        'assets/images/attractions/chua_tac_duc.webp',
        'assets/images/attractions/suoi_ca_cam_thuy.webp',
    ];

    const heroImg = document.querySelector('.hero-img-wrap img');
    function startPreload() {
        GROUP3.forEach((src, i) => {
            setTimeout(() => {
                const img = new Image();
                img.src = src;
            }, i * 150);
        });
    }

    if (heroImg && !heroImg.complete) {
        heroImg.addEventListener('load', startPreload, { once: true });
        setTimeout(startPreload, 3000);
    } else {
        startPreload();
    }
})();
// Hero slideshow + progress, self-contained.
// One source controls slide state, timer, dots and progress fill.
(function initHeroSlideshow() {
    'use strict';

    const SLIDE_DURATION = 5000;
    const slides = Array.from(document.querySelectorAll('.hero-slide'));
    const dots = Array.from(document.querySelectorAll('.hero-dot'));
    const heroBg = document.querySelector('.hero-r-bg');
    const counterCur = document.querySelector('.hero-counter-cur');

    const SLIDE_COLORS = ['#153232', '#1A3A3A', '#0F2A2A', '#122E2E', '#1E3838'];

    if (!slides.length || !dots.length) return;

    let current = Math.max(0, dots.findIndex((dot) => dot.classList.contains('active')));
    let timer = null;

    document.documentElement.style.setProperty('--lapaz-slide-duration', `${SLIDE_DURATION / 1000}s`);

    function ensureProgressFill() {
        dots.forEach((dot) => {
            dot.style.setProperty('--lapaz-slide-duration', `${SLIDE_DURATION / 1000}s`);

            if (!dot.querySelector('.hero-dot-fill')) {
                const fill = document.createElement('span');
                fill.className = 'hero-dot-fill';
                fill.setAttribute('aria-hidden', 'true');
                dot.appendChild(fill);
            }
        });
    }

    function restartProgress() {
        ensureProgressFill();

        dots.forEach((dot, index) => {
            const fill = dot.querySelector('.hero-dot-fill');

            dot.classList.remove('running', 'is-running');

            if (fill) {
                fill.style.animation = 'none';
                fill.style.transform = 'scaleX(0)';
                void fill.offsetWidth;
            }

            if (index === current) {
                dot.classList.add('running', 'is-running');
                if (fill) fill.style.animation = `lapazUnifiedProgress ${SLIDE_DURATION}ms linear forwards`;
            }
        });
    }

    function setActive(index) {
        slides[current]?.classList.remove('active');
        dots[current]?.classList.remove('active', 'running', 'is-running');

        current = (index + slides.length) % slides.length;

        slides[current]?.classList.add('active');
        dots[current]?.classList.add('active');

        if (heroBg) heroBg.style.background = SLIDE_COLORS[current % SLIDE_COLORS.length];
        if (counterCur) counterCur.textContent = String(current + 1).padStart(2, '0');

        restartProgress();
    }

    function resetTimer() {
        clearInterval(timer);
        if (!document.hidden) timer = setInterval(() => goSlide(current + 1), SLIDE_DURATION);
    }

    function goSlide(index) {
        setActive(index);
        resetTimer();
    }

    window.goSlide = goSlide;
    window.nextSlide = function nextSlide() { goSlide(current + 1); };

    dots.forEach((dot, index) => {
        dot.addEventListener('click', () => goSlide(index));
    });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
            clearInterval(timer);
        } else {
            restartProgress();
            resetTimer();
        }
    });

    ensureProgressFill();
    setActive(current);
    resetTimer();
})();
(function () {
    'use strict';
    const qs = window.LaPaz.qs;
    const qsa = window.LaPaz.qsa;
    const ready = window.LaPaz.ready;

    /* ══════════════════════════════════════════════════════════════
       1. SCROLL PROGRESS BAR
       ══════════════════════════════════════════════════════════════ */
    (function initScrollProgress() {
        const bar = document.createElement('div');
        bar.id = 'scroll-progress';
        bar.innerHTML = '<div id="scroll-progress-bar"></div>';
        document.body.prepend(bar);

        const fill = bar.querySelector('#scroll-progress-bar');
        let ticking = false;

        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                const scrollTop = window.scrollY;
                const docH = document.documentElement.scrollHeight - window.innerHeight;
                const pct = docH > 0 ? (scrollTop / docH) * 100 : 0;
                fill.style.width = pct.toFixed(2) + '%';
                ticking = false;
            });
        }, { passive: true });
    })();



})();
(function () {
    'use strict';

    const qs = window.LaPaz.qs;
    const qsa = window.LaPaz.qsa;

    (function initActiveNav() {
        const navLinks = qsa('.nav-links a[href^="#"], .m-nav a[href^="#"]')
            .filter((a) => {
                const href = a.getAttribute('href');
                return href && href !== '#contact' && !a.classList.contains('nav-cta');
            });

        if (!navLinks.length) return;

        const linkIds = new Set(navLinks.map((a) => a.getAttribute('href').slice(1)));
        const sections = Array.from(document.querySelectorAll('section[id]'))
            .filter((section) => linkIds.has(section.id) || section.id === 'contact');

        if (!sections.length) return;

        const getNavHeight = () => qs('#nav')?.offsetHeight || 70;

        function isSpacer(node) {
            return (
                node &&
                node.tagName === 'DIV' &&
                !node.id &&
                !node.className &&
                node.textContent.trim() === ''
            );
        }

        function getDividerBeforeSection(section) {
            let node = section.previousElementSibling;
            while (node) {
                if (node.classList?.contains('divider')) return node;
                if (!isSpacer(node)) return null;
                node = node.previousElementSibling;
            }
            return null;
        }

        function getSectionStart(section) {
            const anchor = getDividerBeforeSection(section) || section;
            return window.scrollY + anchor.getBoundingClientRect().top;
        }

        function clearActive() {
            navLinks.forEach((a) => a.classList.remove('nav-active'));
        }

        function setActive(id) {
            navLinks.forEach((a) => {
                a.classList.toggle('nav-active', a.getAttribute('href') === `#${id}`);
            });
        }

        function update() {
            const scrollLine = window.scrollY + getNavHeight() + 8;
            let active = null;

            for (const section of sections) {
                if (getSectionStart(section) <= scrollLine) active = section;
                else break;
            }

            if (!active || active.id === 'contact') {
                clearActive();
                return;
            }

            setActive(active.id);
        }

        let ticking = false;
        window.addEventListener('scroll', () => {
            if (ticking) return;
            ticking = true;
            requestAnimationFrame(() => {
                update();
                ticking = false;
            });
        }, { passive: true });

        window.addEventListener('resize', update);
        window.addEventListener('load', update);
        update();
    })();
})();
(function () {
    'use strict';
    const qs = window.LaPaz.qs;
    const qsa = window.LaPaz.qsa;
    const ready = window.LaPaz.ready;

    /* ══════════════════════════════════════════════════════════════
       3. DIVIDER ORNAMENT
       ══════════════════════════════════════════════════════════════ */
    (function initDividers() {
        const ornamentSVG = `<svg viewBox="0 0 44 16" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
            <!-- Nhánh trái -->
            <line x1="2"  y1="8" x2="14" y2="8" stroke="currentColor" stroke-width="0.8" stroke-linecap="round"/>
            <!-- Kim cương giữa -->
            <path d="M22 4 L26 8 L22 12 L18 8 Z" stroke="currentColor" stroke-width="0.9" fill="none"/>
            <!-- Chấm trong kim cương -->
            <circle cx="22" cy="8" r="1.2" fill="currentColor" opacity="0.7"/>
            <!-- Nhánh phải -->
            <line x1="30" y1="8" x2="42" y2="8" stroke="currentColor" stroke-width="0.8" stroke-linecap="round"/>
            <!-- Chấm nhỏ hai bên -->
            <circle cx="14" cy="8" r="1.2" fill="none" stroke="currentColor" stroke-width="0.7"/>
            <circle cx="30" cy="8" r="1.2" fill="none" stroke="currentColor" stroke-width="0.7"/>
        </svg>`;

        qsa('.divider').forEach(div => {
            // Chỉ inject nếu chưa có ornament
            if (div.querySelector('.divider-ornament')) return;
            const ornament = document.createElement('span');
            ornament.className = 'divider-ornament';
            ornament.innerHTML = ornamentSVG;
            div.appendChild(ornament);
        });
    })();



})();
(function () {
    'use strict';
    const qs = window.LaPaz.qs;
    const qsa = window.LaPaz.qsa;
    const ready = window.LaPaz.ready;

    /* ══════════════════════════════════════════════════════════════
       5. MOBILE STICKY BOTTOM BAR
       ══════════════════════════════════════════════════════════════ */
    (function initMobileBottomBar() {
        const bar = document.createElement('div');
        bar.id = 'mobile-bottombar';
        bar.setAttribute('role', 'navigation');
        bar.setAttribute('aria-label', 'Liên hệ nhanh');
        bar.innerHTML = `
            <a href="tel:0846208028" id="mbb-letan" aria-label="Gọi lễ tân">
                <span class="mbb-icon">📞</span>
                <span class="mbb-label">Gọi lễ tân</span>
            </a>
            <a href="tel:0912680203" id="mbb-hotline" aria-label="Gọi hotline">
                <span class="mbb-icon">☎️</span>
                <span class="mbb-label">Hotline</span>
            </a>
            <a href="https://zalo.me/0912680203" id="mbb-zalo" target="_blank" rel="noopener" aria-label="Nhắn Zalo">
                <span class="mbb-icon">💬</span>
                <span class="mbb-label">Nhắn Zalo</span>
            </a>
        `;
        document.body.appendChild(bar);
    })();



})();
// Deprecated compatibility stub.
// Hero progress is now handled directly inside hero-slideshow.js.
(function () {
    'use strict';
    document.documentElement.style.setProperty('--lapaz-slide-duration', '5s');
})();
(function () {
    'use strict';
    const qs = window.LaPaz.qs;
    const qsa = window.LaPaz.qsa;
    const ready = window.LaPaz.ready;

    /* ══════════════════════════════════════════════════════════════
       7. MOTION UPGRADES — Ken Burns slide + counter flip
       ══════════════════════════════════════════════════════════════ */
    (function initMotionUpgrades() {
        // Ken Burns: hero slide bắt đầu ở scale(1.06), khi active về scale(1)
        // CSS đã set transition 9s; chỉ cần đảm bảo inactive slide reset về scale lớn
        // → đã xử lý qua CSS .hero-slide { transform: scale(1.06) } / .hero-slide.active { scale(1) }

        // Counter số flip animation
        function patchCounter() {
            const counterEl = qs('.hero-counter-cur');
            if (!counterEl) return;

            // Observer để bắt khi textContent đổi (goSlide cập nhật bằng .textContent)
            const mo = new MutationObserver(() => {
                counterEl.style.opacity = '0';
                counterEl.style.transform = 'translateY(-8px)';
                requestAnimationFrame(() => {
                    requestAnimationFrame(() => {
                        counterEl.style.opacity = '1';
                        counterEl.style.transform = 'translateY(0)';
                    });
                });
            });

            mo.observe(counterEl, { childList: true, characterData: true, subtree: true });
        }

        ready(patchCounter);

        // Staggered reveal delays — thêm tự động cho nhiều phần tử hơn
        ready(() => {
            qsa('.rooms-grid .room-card, .attr-grid .ac, .nearby-grid .nb-card').forEach((el, i) => {
                if (!el.classList.contains('reveal-delay-1') &&
                    !el.classList.contains('reveal-delay-2') &&
                    !el.classList.contains('reveal-delay-3')) {
                    // Đã có delay từ HTML, không ghi đè
                }
            });
        });
    })();


})();
(function initLaPazRevolverSlider() {
    const AUTO_DELAY = 5000;
    const MOBILE_BP = 960;
    const configs = [
        { label: 'Tham quan', sectionSelector: '.attractions', trackSelector: '.attr-grid', itemSelector: '.ac', mobileOnly: false, desktopFocusCount: 3, mobileFocusCount: 1 },
        { label: 'Tiện ích', sectionSelector: '.nearby', trackSelector: '.nearby-grid', itemSelector: '.nb-card', mobileOnly: true, desktopFocusCount: 1, mobileFocusCount: 1 }
    ];

    function ready(fn) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
        else fn();
    }

    const isMobile = () => window.innerWidth <= MOBILE_BP;
    const mod = (value, total) => ((value % total) + total) % total;

    function focusCount(state) {
        return Math.min(isMobile() ? state.mobileFocusCount : state.desktopFocusCount, state.items.length);
    }

    function clearItem(item) {
        item.classList.remove('is-revolver-focus', 'is-revolver-edge', 'is-revolver-left', 'is-revolver-right', 'is-revolver-enter');
        item.style.removeProperty('order');
        clearTimeout(item.__lapazEnterTimer);
    }

    function restartProgress(state) {
        if (!state.dots?.length) return;

        state.dots.forEach((dot, dotIndex) => {
            dot.classList.toggle('is-active', dotIndex === state.index);
            dot.classList.remove('is-running');
        });

        const activeDot = state.dots[state.index];
        if (!activeDot) return;

        void activeDot.offsetWidth;
        activeDot.classList.add('is-running');
    }

    function markDirection(state, direction) {
        state.track.classList.remove('is-revolver-next', 'is-revolver-prev');
        void state.track.offsetWidth;
        state.track.classList.add(direction > 0 ? 'is-revolver-next' : 'is-revolver-prev');
        clearTimeout(state.directionTimer);
        state.directionTimer = setTimeout(() => state.track.classList.remove('is-revolver-next', 'is-revolver-prev'), 760);
    }

    function render(state, direction = 1) {
        if (!state.enabled || !state.items.length) return;

        const total = state.items.length;
        const count = focusCount(state);
        const visible = [
            { index: mod(state.index - 1, total), role: 'edge', side: 'left' },
            ...Array.from({ length: count }, (_, i) => ({ index: mod(state.index + i, total), role: 'focus', side: 'center' })),
            { index: mod(state.index + count, total), role: 'edge', side: 'right' }
        ];
        const map = new Map(visible.map((entry, slot) => [entry.index, { ...entry, slot }]));

        state.items.forEach((item, itemIndex) => {
            const wasVisible = item.classList.contains('is-revolver-focus') || item.classList.contains('is-revolver-edge');
            clearItem(item);
            const data = map.get(itemIndex);
            if (!data) return;

            item.style.order = String(data.slot);
            item.classList.add(data.role === 'focus' ? 'is-revolver-focus' : 'is-revolver-edge');
            if (data.role === 'edge') item.classList.add(data.side === 'left' ? 'is-revolver-left' : 'is-revolver-right');

            if (!wasVisible || state.forceEnter) {
                void item.offsetWidth;
                item.classList.add('is-revolver-enter');
                item.__lapazEnterTimer = setTimeout(() => item.classList.remove('is-revolver-enter'), 760);
            }
        });

        markDirection(state, direction);
        restartProgress(state);
        state.forceEnter = false;
    }

    function schedule(state) {
        clearTimeout(state.autoTimer);
        if (state.enabled) state.autoTimer = setTimeout(() => move(state, 1), AUTO_DELAY);
    }

    function move(state, direction) {
        if (!state.enabled || state.items.length <= 1) return;
        state.index = mod(state.index + direction, state.items.length);
        render(state, direction);
        schedule(state);
    }

    function buildUI(state) {
        if (state.ui) return;

        const oldUi = state.track.previousElementSibling;
        if (oldUi?.classList?.contains('lapaz-slider-ui')) oldUi.remove();

        const ui = document.createElement('div');
        ui.className = 'lapaz-slider-ui';
        ui.setAttribute('aria-label', `Điều hướng ${state.label}`);

        const dotsWrap = document.createElement('div');
        dotsWrap.className = 'lapaz-slider-dots';
        dotsWrap.setAttribute('aria-label', `Trạng thái ${state.label}`);

        state.dots = state.items.map((_, dotIndex) => {
            const dot = document.createElement('button');
            dot.type = 'button';
            dot.className = 'lapaz-slider-dot';
            dot.setAttribute('aria-label', `${state.label} ${dotIndex + 1}`);
            dot.addEventListener('click', () => {
                if (dotIndex === state.index) return;

                const direction = dotIndex > state.index ? 1 : -1;
                state.index = dotIndex;
                render(state, direction);
                schedule(state);
            });

            dotsWrap.appendChild(dot);
            return dot;
        });

        const prev = document.createElement('button');
        prev.type = 'button';
        prev.className = 'lapaz-slider-btn';
        prev.textContent = '‹';
        prev.setAttribute('aria-label', `${state.label} trước`);

        const next = document.createElement('button');
        next.type = 'button';
        next.className = 'lapaz-slider-btn';
        next.textContent = '›';
        next.setAttribute('aria-label', `${state.label} tiếp theo`);

        ui.append(prev, dotsWrap, next);
        state.track.insertAdjacentElement('afterend', ui);
        state.ui = ui;
        state.dotsWrap = dotsWrap;

        prev.addEventListener('click', () => move(state, -1));
        next.addEventListener('click', () => move(state, 1));

        let startX = 0;
        let startY = 0;
        state.track.addEventListener('touchstart', (event) => {
            const touch = event.touches[0];
            startX = touch.clientX;
            startY = touch.clientY;
        }, { passive: true });

        state.track.addEventListener('touchend', (event) => {
            const touch = event.changedTouches[0];
            const dx = touch.clientX - startX;
            const dy = touch.clientY - startY;
            if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy)) move(state, dx < 0 ? 1 : -1);
        }, { passive: true });
    }

    function shouldEnable(state) {
        return !state.mobileOnly || isMobile();
    }

    function enable(state) {
        if (state.enabled) return;
        state.enabled = true;
        state.forceEnter = true;
        state.track.dataset.lapazRevolver = 'active';
        buildUI(state);
        render(state, 1);
        schedule(state);
    }

    function disable(state) {
        if (!state.enabled) return;
        state.enabled = false;
        clearTimeout(state.autoTimer);
        clearTimeout(state.directionTimer);
        state.track.removeAttribute('data-lapaz-revolver');
        state.track.classList.remove('is-revolver-next', 'is-revolver-prev');
        state.items.forEach(clearItem);
        state.dots?.forEach((dot) => dot.classList.remove('is-active', 'is-running'));
    }

    ready(() => {
        const states = configs.map((config) => {
            const section = document.querySelector(config.sectionSelector);
            const track = section?.querySelector(config.trackSelector);
            const items = track ? [...track.querySelectorAll(config.itemSelector)] : [];
            if (!section || !track || !items.length) return null;
            return { ...config, section, track, items, enabled: false, index: 0, autoTimer: null, directionTimer: null, ui: null, dotsWrap: null, dots: [], forceEnter: true };
        }).filter(Boolean);

        function refresh() {
            states.forEach((state) => {
                if (shouldEnable(state)) {
                    enable(state);
                    render(state, 1);
                    schedule(state);
                } else {
                    disable(state);
                }
            });
        }

        refresh();
        let resizeTimer = null;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(refresh, 120);
        });
        window.addEventListener('orientationchange', () => setTimeout(refresh, 180));
    });
})();
// Rooms mobile slider: smooth, stable, no forced height.
(function initRoomsMobileSlider() {
    const BREAKPOINT = 960;
    const INTERVAL = 5000;
    const LEAVE_MS = 720;

    function ready(fn) {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn);
        else fn();
    }

    ready(() => {
        const track = document.querySelector('.rooms-grid--2');
        if (!track) return;

        const cards = Array.from(track.querySelectorAll('.room-card'));
        if (cards.length <= 1) return;

        let index = 0;
        let previousIndex = 0;
        let timer = null;
        let enabled = false;
        let ui = null;
        let dots = [];
        let direction = 1;

        const isMobile = () => window.innerWidth <= BREAKPOINT;

        function buildUI() {
            if (ui) return;

            ui = document.createElement('div');
            ui.className = 'rooms-slider-ui';
            ui.setAttribute('aria-label', 'Điều hướng phòng nghỉ');

            dots = cards.map((_, dotIndex) => {
                const dot = document.createElement('button');
                dot.type = 'button';
                dot.className = 'rooms-slider-dot';
                dot.setAttribute('aria-label', `Xem phòng ${dotIndex + 1}`);
                dot.addEventListener('click', () => {
                    if (dotIndex === index) return;
                    direction = dotIndex > index ? 1 : -1;
                    goTo(dotIndex);
                });
                ui.appendChild(dot);
                return dot;
            });

            track.insertAdjacentElement('afterend', ui);
        }

        function restartProgress(dot) {
            if (!dot) return;
            dot.classList.remove('is-active');
            void dot.offsetWidth;
            dot.classList.add('is-active');
        }

        function render() {
            track.classList.toggle('is-room-prev', direction < 0);

            cards.forEach((card, cardIndex) => {
                const isActive = cardIndex === index;
                const wasPrevious = cardIndex === previousIndex && previousIndex !== index;

                card.classList.toggle('is-room-active', isActive);

                if (wasPrevious) {
                    card.classList.add('is-room-leaving');
                    clearTimeout(card.__roomLeaveTimer);
                    card.__roomLeaveTimer = setTimeout(() => {
                        card.classList.remove('is-room-leaving');
                    }, LEAVE_MS);
                } else if (!isActive) {
                    card.classList.remove('is-room-leaving');
                }
            });

            dots.forEach((dot, dotIndex) => {
                dot.classList.toggle('is-active', dotIndex === index);
            });

            restartProgress(dots[index]);
        }

        function schedule() {
            clearTimeout(timer);
            if (!enabled || document.hidden) return;

            timer = setTimeout(() => {
                direction = 1;
                goTo((index + 1) % cards.length);
            }, INTERVAL);
        }

        function goTo(nextIndex) {
            previousIndex = index;
            index = (nextIndex + cards.length) % cards.length;
            render();
            schedule();
        }

        function enable() {
            if (enabled) return;

            enabled = true;
            buildUI();
            track.classList.add('rooms-mobile-slider');

            cards.forEach((card) => {
                card.classList.remove('is-room-active', 'is-room-leaving');
            });

            cards[index].classList.add('is-room-active');
            render();
            schedule();
        }

        function disable() {
            if (!enabled) return;

            enabled = false;
            clearTimeout(timer);
            track.classList.remove('rooms-mobile-slider', 'is-room-prev');

            cards.forEach((card) => {
                card.classList.remove('is-room-active', 'is-room-leaving');
            });

            dots.forEach((dot) => dot.classList.remove('is-active'));
        }

        function refresh() {
            if (isMobile()) {
                enable();
                render();
                schedule();
            } else {
                disable();
            }
        }

        let startX = 0;
        let startY = 0;

        track.addEventListener('touchstart', (event) => {
            if (!enabled) return;
            const touch = event.touches[0];
            startX = touch.clientX;
            startY = touch.clientY;
        }, { passive: true });

        track.addEventListener('touchend', (event) => {
            if (!enabled) return;
            const touch = event.changedTouches[0];
            const dx = touch.clientX - startX;
            const dy = touch.clientY - startY;

            if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)) {
                direction = dx < 0 ? 1 : -1;
                goTo(index + direction);
            }
        }, { passive: true });

        document.addEventListener('visibilitychange', schedule);

        let resizeTimer = null;
        window.addEventListener('resize', () => {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(refresh, 120);
        });

        refresh();
    });
})();
// La Paz runtime polish: one source of truth for anchor scrolling + map recovery.
// Keep this file loaded AFTER main.js, lapaz-revolver-slider.js and rooms-mobile-slider.js.
(function initLaPazRuntimePolish() {
    'use strict';

    const SLIDE_MS = 5000;
    const MOBILE_BP = 960;
    const MENU_CLOSE_DELAY = 190;
    const SCROLL_CORRECT_DELAY = 760;
    const SCROLL_CORRECT_DELAY_2 = 1150;
    const CORRECTION_THRESHOLD = 12;

    function ready(fn) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', fn, { once: true });
        } else {
            fn();
        }
    }

    ready(() => {
        document.documentElement.style.setProperty('--lapaz-slide-duration', `${SLIDE_MS / 1000}s`);
        initAnchorScroll();
        initMapRecovery();
    });

    function isMobile() {
        return window.innerWidth <= MOBILE_BP;
    }

    function prefersReducedMotion() {
        return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }

    function getNav() {
        return document.getElementById('nav') || document.querySelector('nav');
    }

    function measureScrolledNavHeight() {
        const nav = getNav();
        if (!nav) return 0;

        const currentStyle = window.getComputedStyle(nav);
        const fixedLike = currentStyle.position === 'fixed' || currentStyle.position === 'sticky';
        if (!fixedLike) return 0;

        // If already scrolled, actual height is the right value.
        if (window.scrollY > 40 || nav.classList.contains('scrolled')) {
            return Math.ceil(nav.getBoundingClientRect().height);
        }

        // At page top the nav is taller. For any section jump, final nav will be scrolled.
        // Measure a hidden clone with .scrolled to avoid landing too low on first click.
        const clone = nav.cloneNode(true);
        clone.classList.add('scrolled');
        clone.style.position = 'fixed';
        clone.style.visibility = 'hidden';
        clone.style.pointerEvents = 'none';
        clone.style.left = '0';
        clone.style.right = '0';
        clone.style.top = '0';
        clone.style.transition = 'none';
        document.body.appendChild(clone);
        const h = Math.ceil(clone.getBoundingClientRect().height);
        clone.remove();
        return h || Math.ceil(nav.getBoundingClientRect().height);
    }

    function isSpacer(node) {
        return (
            node &&
            node.tagName === 'DIV' &&
            !node.id &&
            !node.className &&
            node.textContent.trim() === ''
        );
    }

    function getDividerBeforeSection(section) {
        let node = section?.previousElementSibling || null;

        while (node) {
            if (node.classList?.contains('divider')) return node;
            if (!isSpacer(node)) return null;
            node = node.previousElementSibling;
        }

        return null;
    }

    function getTargetFromHash(hash) {
        if (!hash || hash === '#') return null;

        try {
            return document.querySelector(decodeURIComponent(hash));
        } catch (error) {
            try {
                return document.querySelector(hash);
            } catch (_) {
                return null;
            }
        }
    }

    function getAnchorForTarget(target) {
        return getDividerBeforeSection(target) || target;
    }

    function computeTop(target) {
        const anchor = getAnchorForTarget(target);
        const navHeight = measureScrolledNavHeight();
        const docTop = window.scrollY + anchor.getBoundingClientRect().top;
        return Math.max(0, Math.round(docTop - navHeight));
    }

    function closeMobileMenu() {
        if (typeof window.closeMenu === 'function') {
            try { window.closeMenu(); } catch (_) { /* fallback below */ }
        }

        const nav = getNav();
        const menu = document.getElementById('mNav') || document.querySelector('.m-nav');
        const burger = document.querySelector('.burger');

        menu?.classList.remove('open', 'active', 'show', 'is-open', 'on');
        burger?.classList.remove('open', 'active', 'is-open', 'on');
        nav?.classList.remove('menu-open');

        document.body.classList.remove('menu-open', 'nav-open', 'm-nav-open', 'is-menu-open');
        document.documentElement.classList.remove('menu-open', 'nav-open', 'm-nav-open', 'is-menu-open');
    }

    function applyCafeJump(link) {
        const cafeJump = link?.dataset?.cafeJump;
        if (!cafeJump) return;

        window.setTimeout(() => {
            const tab = document.querySelector(`#cafe .cafe-menu-tab[data-cafe-tab="${cafeJump}"]`);
            tab?.click();
        }, 420);
    }

    function correctIfNeeded(target) {
        const top = computeTop(target);
        if (Math.abs(window.scrollY - top) > CORRECTION_THRESHOLD) {
            window.scrollTo({ top, behavior: 'auto' });
        }
    }

    function scrollToTarget(target, options = {}) {
        const behavior = prefersReducedMotion() ? 'auto' : (options.behavior || 'smooth');
        const top = computeTop(target);

        window.scrollTo({ top, behavior });

        // One or two light corrections after smooth scroll/layout settling.
        window.setTimeout(() => correctIfNeeded(target), SCROLL_CORRECT_DELAY);
        if (isMobile()) {
            window.setTimeout(() => correctIfNeeded(target), SCROLL_CORRECT_DELAY_2);
        }
    }

    function scrollToHash(hash, options = {}) {
        const target = getTargetFromHash(hash);
        if (!target) return false;

        const delay = options.fromMobileMenu ? MENU_CLOSE_DELAY : 0;

        window.setTimeout(() => {
            scrollToTarget(target, { behavior: options.behavior || 'smooth' });

            if (options.updateHistory && window.location.hash !== hash) {
                history.pushState(null, '', hash);
            }

            applyCafeJump(options.link);
        }, delay);

        return true;
    }

    function initAnchorScroll() {
        // Capture phase makes this handler win over old inline/default hash behavior.
        // We do NOT stop propagation so inline closeMenu() still works.
        document.addEventListener('click', (event) => {
            const link = event.target.closest('a[href^="#"]');
            if (!link) return;

            const hash = link.getAttribute('href');

            if (!hash || hash === '#') {
                event.preventDefault();
                closeMobileMenu();
                window.setTimeout(() => {
                    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
                    history.pushState(null, '', window.location.pathname + window.location.search);
                }, link.closest('.m-nav') ? MENU_CLOSE_DELAY : 0);
                return;
            }

            const target = getTargetFromHash(hash);
            if (!target) return;

            event.preventDefault();

            const fromMobileMenu = Boolean(link.closest('.m-nav'));
            if (fromMobileMenu) closeMobileMenu();

            scrollToHash(hash, {
                updateHistory: true,
                fromMobileMenu,
                link,
            });
        }, true);

        // Direct hash entry/reload: wait for load and web fonts/images that affect layout.
        if (window.location.hash) {
            window.addEventListener('load', () => {
                window.setTimeout(() => {
                    scrollToHash(window.location.hash, { updateHistory: false, behavior: 'auto' });
                    const target = getTargetFromHash(window.location.hash);
                    if (target) {
                        window.setTimeout(() => correctIfNeeded(target), 450);
                        window.setTimeout(() => correctIfNeeded(target), 950);
                    }
                }, 120);
            }, { once: true });
        }
    }

    function initMapRecovery() {
        document.querySelectorAll('iframe.map-iframe').forEach((iframe) => {
            const box = iframe.closest('.map-box');
            if (!box) return;

            const originalSrc = iframe.getAttribute('src');
            if (!originalSrc) return;

            const detail = box.querySelector('.map-detail');
            const mapsLink = box.querySelector('.btn-maps[href]')?.getAttribute('href') || originalSrc;

            let loaded = false;
            let attempts = 0;
            let watchTimer = null;
            let started = false;

            iframe.loading = 'eager';
            iframe.referrerPolicy = iframe.referrerPolicy || 'no-referrer-when-downgrade';

            if (detail && !detail.querySelector('.map-reload-btn')) {
                const reloadBtn = document.createElement('button');
                reloadBtn.type = 'button';
                reloadBtn.className = 'map-reload-btn';
                reloadBtn.textContent = 'Tải lại bản đồ';
                reloadBtn.addEventListener('click', () => reloadMap(true));
                detail.appendChild(reloadBtn);
            }

            if (!box.querySelector('.map-fallback-link')) {
                const fallback = document.createElement('a');
                fallback.className = 'map-fallback-link';
                fallback.href = mapsLink;
                fallback.target = '_blank';
                fallback.rel = 'noopener';
                fallback.textContent = 'Mở Google Maps ↗';
                box.appendChild(fallback);
            }

            iframe.addEventListener('load', () => {
                loaded = true;
                clearTimeout(watchTimer);
                box.classList.remove('is-map-loading', 'is-map-failed');
                box.classList.add('is-map-loaded');
            });

            iframe.addEventListener('error', () => {
                loaded = false;
                retryOrFail();
            });

            function cacheBust(src) {
                try {
                    const url = new URL(src, window.location.href);
                    url.searchParams.set('lapaz_reload', String(Date.now()));
                    return url.toString();
                } catch (_) {
                    return `${src}${src.includes('?') ? '&' : '?'}lapaz_reload=${Date.now()}`;
                }
            }

            function watch() {
                clearTimeout(watchTimer);
                watchTimer = setTimeout(() => {
                    if (!loaded) retryOrFail();
                }, 7000);
            }

            function retryOrFail() {
                if (attempts >= 2) {
                    box.classList.remove('is-map-loading');
                    box.classList.add('is-map-failed');
                    return;
                }
                reloadMap(false);
            }

            function reloadMap(force) {
                attempts = force ? 0 : attempts + 1;
                loaded = false;
                box.classList.add('is-map-loading');
                box.classList.remove('is-map-loaded', 'is-map-failed');
                iframe.src = cacheBust(originalSrc);
                watch();
            }

            function startMap() {
                if (started) return;
                started = true;
                box.classList.add('is-map-loading');
                watch();
                setTimeout(() => {
                    if (!loaded) reloadMap(false);
                }, 1800);
            }

            if ('IntersectionObserver' in window) {
                const observer = new IntersectionObserver((entries) => {
                    if (entries.some((entry) => entry.isIntersecting)) {
                        startMap();
                        observer.disconnect();
                    }
                }, { rootMargin: '360px 0px' });
                observer.observe(box);
            } else {
                startMap();
            }
        });
    }
})();

document.addEventListener("DOMContentLoaded", () => {
    const modal = document.getElementById("securityWarning");
    const closeBtn = document.getElementById("securityWarningClose");

    if (!modal || !closeBtn) return;

    setTimeout(() => {
        modal.classList.add("is-visible");
        document.body.classList.add("security-warning-open");
    }, 3500);

    closeBtn.addEventListener("click", () => {
        modal.classList.remove("is-visible");
        document.body.classList.remove("security-warning-open");
    });
});

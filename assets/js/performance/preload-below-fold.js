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

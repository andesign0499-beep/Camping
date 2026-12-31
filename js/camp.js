// ==========================================
// HỆ THỐNG MODAL GIAO DIỆN:
// 1. Toast thông báo mượt (thay thế alert)
// 2. Màn hình Chiến Thắng (Win Modal)
// 3. Khu Cắm Trại Tương Tác (Camp Modal)
// 4. Cửa Hàng Năng Lượng & Cứu Trợ Kiểm Lâm (Energy Shop Modal)
// 5. Cẩm Nang Sưu Tập 72 Vật Phẩm (Discovery Book Modal)
// 6. Bản Đồ Hành Trình 45 Màn Chơi (World Map Modal)
// 7. Cài Đặt Hệ Thống & Chọn Màn Chơi (Settings Modal)
// ==========================================

var ICON_GOLD_HTML = '<img class="inline-ui-icon" src="assets/images_webp/mahjong/icon_mj_pairs.webp" alt="Thẻ">';
var ICON_RUBY_HTML = '<img class="inline-ui-icon" src="assets/images_webp/ui/icon_ruby.webp" alt="Kim cương">';
var ICON_ENERGY_HTML = '<img class="inline-ui-icon" src="assets/images_webp/ui/icon_nangluong.webp" alt="Năng lượng">';

// ==========================================
// HỆ THỐNG NÚT 3 MẢNH (3-SLICE BUTTON SYSTEM)
// Giữ nguyên tỉ lệ 2 đầu (aspect-ratio: 60/124), chỉ co giãn ngang phần giữa (center).
// Hỗ trợ 4 màu (Green, Blue, Orange-Red, Gray) và 5 kích thước chuẩn 4/8pt (24, 28, 32, 44, 48px).
// ==========================================
function enhance3sButton(btn) {
    if (!btn || btn.nodeType !== 1) return;
    var matches = btn.classList.contains('btn-3s') ||
                  btn.classList.contains('modal-btn') ||
                  btn.classList.contains('pet-action-btn') ||
                  btn.classList.contains('loc-action-btn') ||
                  btn.classList.contains('st-act-btn') ||
                  btn.classList.contains('camp-tab-btn');
    if (!matches) return;

    if (!btn.querySelector('.btn-3s-bg')) {
        var bg = document.createElement('span');
        bg.className = 'btn-3s-bg';
        bg.setAttribute('aria-hidden', 'true');
        bg.innerHTML = '<span class="b3-left"></span><span class="b3-mid"></span><span class="b3-right"></span>';

        var existingText = btn.querySelector('.btn-3s-text, .footer-btn-label');
        if (!existingText) {
            var txt = document.createElement('span');
            txt.className = 'btn-3s-text';
            while (btn.firstChild) {
                txt.appendChild(btn.firstChild);
            }
            btn.appendChild(bg);
            btn.appendChild(txt);
        } else {
            btn.insertBefore(bg, existingText);
        }
    }
}

function enhanceAll3sButtons(root) {
    var scope = root || document;
    if (scope.nodeType === 1 && (
        scope.classList.contains('btn-3s') ||
        scope.classList.contains('modal-btn') ||
        scope.classList.contains('pet-action-btn') ||
        scope.classList.contains('loc-action-btn') ||
        scope.classList.contains('st-act-btn') ||
        scope.classList.contains('camp-tab-btn')
    )) {
        enhance3sButton(scope);
    }
    if (scope.querySelectorAll) {
        var btns = scope.querySelectorAll('.btn-3s, .modal-btn, .pet-action-btn, .loc-action-btn, .st-act-btn, .camp-tab-btn');
        btns.forEach(enhance3sButton);
    }
}

function setBtnText(btn, text) {
    if (!btn) return;
    var label = btn.querySelector('.btn-3s-text, .footer-btn-label');
    if (label) {
        label.innerText = text;
    } else {
        btn.innerText = text;
        enhance3sButton(btn);
    }
}

window.enhance3sButton = enhance3sButton;
window.enhanceAll3sButtons = enhanceAll3sButtons;
window.setBtnText = setBtnText;

// MutationObserver tối ưu hiệu năng: chỉ áp dụng 3-mảnh cho nút/modal thực sự, bỏ qua toàn bộ bàn cờ & hạt hiệu ứng
if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
    var btnObserver = new MutationObserver(function (mutations) {
        for (var mi = 0; mi < mutations.length; mi++) {
            var m = mutations[mi];
            if (m.type !== 'childList' || !m.addedNodes || !m.addedNodes.length) continue;
            var tgt = m.target;
            if (tgt && tgt.id && (tgt.id === 'grid-board' || tgt.id === 'mycamp-stage' || tgt.id === 'fx-layer')) continue;
            if (tgt && tgt.classList && (tgt.classList.contains('cell') || tgt.classList.contains('board-cell'))) continue;
            for (var ni = 0; ni < m.addedNodes.length; ni++) {
                var node = m.addedNodes[ni];
                if (!node || node.nodeType !== 1) continue;
                var tag = node.tagName;
                if (tag === 'IMG' || tag === 'SPAN' || tag === 'CANVAS' || tag === 'SVG' || tag === 'STYLE') continue;
                if (tag === 'BUTTON') {
                    enhance3sButton(node);
                } else if (
                    node.id === 'modal-overlay' ||
                    (node.classList && (
                        node.classList.contains('modal-overlay') ||
                        node.classList.contains('modal-box') ||
                        node.classList.contains('modal-buttons') ||
                        node.classList.contains('pet-order-group') ||
                        node.classList.contains('kw-modal-shell')
                    ))
                ) {
                    enhanceAll3sButtons(node);
                }
            }
        }
    });
    if (document.body) {
        btnObserver.observe(document.body, { childList: true, subtree: true });
    } else {
        document.addEventListener('DOMContentLoaded', function () {
            btnObserver.observe(document.body, { childList: true, subtree: true });
        });
    }
}

function closeModal() {
    if (typeof window.stopWinFireworks === 'function') {
        window.stopWinFireworks();
    }
    var canvas = document.getElementById('win-fireworks-canvas');
    if (canvas) canvas.remove();
    var modals = document.querySelectorAll('#modal-overlay, .modal-overlay, [id^="modal-overlay"]');
    modals.forEach(function (m) {
        m.remove();
    });
    if (typeof maybeRestoreMyCampPlayHandGuide === 'function') {
        maybeRestoreMyCampPlayHandGuide();
    }
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.checkMyCampReadyGuide === 'function') {
        ONBOARDING.checkMyCampReadyGuide();
    }
    if (window._pendingPetCelebrate && !document.querySelector('#modal-overlay, .modal-overlay')) {
        var petNodeAfterModal = document.getElementById('mycamp-anim-pet');
        if (petNodeAfterModal && petNodeAfterModal.offsetParent !== null && typeof window.triggerMyCampPetCelebrate === 'function') {
            window._pendingPetCelebrate = false;
            setTimeout(function () {
                if (typeof window.triggerMyCampPetCelebrate === 'function') {
                    window.triggerMyCampPetCelebrate();
                }
            }, 160);
        }
    }
    if (!document.querySelector('#modal-overlay, .modal-overlay, #intro-story-overlay, #star-chest-opening-overlay')) {
        var campScrAfterModal = document.getElementById('my-camp-screen');
        if (campScrAfterModal && campScrAfterModal.style.display !== 'none' &&
            typeof getPendingRevealCampItems === 'function' && getPendingRevealCampItems().length > 0 &&
            typeof schedulePendingCampRevealSequence === 'function') {
            schedulePendingCampRevealSequence(260);
        }
    }
}

var _popupRibbonSeq = 0;
function buildPopupRibbonHtml(titleText) {
    if (!titleText) return '';
    _popupRibbonSeq++;
    var arcId = 'popup-ribbon-arc-' + _popupRibbonSeq;
    var rawText = String(titleText);
    var safeText = rawText
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    var fontSizeStyle = '';
    if (rawText.length > 21) {
        fontSizeStyle = ' style="font-size:18.5px;"';
    } else if (rawText.length > 17) {
        fontSizeStyle = ' style="font-size:21px;"';
    }
    return '<div class="popup-ribbon">' +
        '<svg class="popup-ribbon-svg" viewBox="0 0 356 64" aria-hidden="true">' +
            '<defs><path id="' + arcId + '" d="M 12,43 Q 178,24 344,43" /></defs>' +
            '<text class="popup-ribbon-svg-text"' + fontSizeStyle + '>' +
                '<textPath href="#' + arcId + '" startOffset="50%" text-anchor="middle">' + safeText + '</textPath>' +
            '</text>' +
        '</svg>' +
    '</div>';
}
window.buildPopupRibbonHtml = buildPopupRibbonHtml;

function setPopupRibbonTitle(container, titleText) {
    if (!container) return;
    var tp = container.querySelector('.popup-ribbon textPath');
    if (tp) {
        tp.textContent = titleText || '';
        return;
    }
    var sp = container.querySelector('.popup-ribbon span');
    if (sp) sp.textContent = titleText || '';
}
window.setPopupRibbonTitle = setPopupRibbonTitle;

function createModal(innerHtml, extraClass, titleText) {
    closeModal();
    var oldToast = document.getElementById('game-toast');
    if (oldToast) oldToast.remove();
    if (typeof hideNpcBubble === 'function') hideNpcBubble();
    if (typeof hideMyCampGoldenSpeech === 'function') hideMyCampGoldenSpeech();
    if (typeof clearHintVisuals === 'function') clearHintVisuals();

    // Triệt để dọn dẹp các lớp overlay hoặc modal-box cũ còn sót
    var leftovers = document.querySelectorAll('#modal-overlay, .modal-overlay');
    leftovers.forEach(function (el) { el.remove(); });

    var overlay = document.createElement('div');
    overlay.id = 'modal-overlay';
    var isWinModal = extraClass && extraClass.indexOf('win-box') !== -1;
    var isPosterModal = extraClass && extraClass.indexOf('honey-sneak-poster-modal') !== -1;
    var isNoCloseModal = extraClass && extraClass.indexOf('no-close-modal') !== -1;
    if (isWinModal) {
        overlay.classList.add('win-modal-overlay');
    }

    var ribbonHtml = (titleText && !isWinModal) ? buildPopupRibbonHtml(titleText) : '';
    var closeIconHtml = (!isWinModal && !isPosterModal && !isNoCloseModal)
        ? '<button type="button" class="popup-close-icon-btn" id="popup-close-icon-btn" aria-label="Đóng" title="Đóng"><img src="assets/images_webp/ui/close.webp" alt="Đóng"></button>'
        : '';
    var bg3sliceHtml = !isWinModal ? ('<div class="popup-bg-3slice" aria-hidden="true">' +
            '<div class="p3-top"></div>' +
            '<div class="p3-mid"></div>' +
            '<div class="p3-bot"></div>' +
        '</div>') : '';

    overlay.innerHTML = '<div class="modal-box ' + (extraClass || '') + '">' +
        ribbonHtml +
        closeIconHtml +
        bg3sliceHtml +
        '<div class="modal-content-wrap">' + innerHtml + '</div>' +
    '</div>';

    var closeIconBtn = overlay.querySelector('#popup-close-icon-btn');
    if (closeIconBtn) {
        closeIconBtn.onclick = function (e) {
            if (e) e.stopPropagation();
            closeModal();
        };
    }

    if (!isNoCloseModal) {
        overlay.addEventListener('click', function (e) {
            if (e.target === overlay) closeModal();
        });
    }

    document.body.appendChild(overlay);
    enhanceAll3sButtons(overlay);
    return overlay;
}

// ---------- HÀNG ĐỢI POPUP (mỗi lần chỉ hiện 1 cửa sổ, có khoảng trễ giữa 2 popup liền nhau) ----------
// Ưu tiên: số nhỏ hiện trước. Cùng key sẽ không bị xếp trùng. Popup chỉ mở khi không còn modal / overlay nào đang hiển thị.
var PopupQueue = (function () {
    var queue = [];
    var timer = null;
    var GAP_MS = 350;
    var observer = null;

    function isBusy() {
        return !!document.querySelector('#modal-overlay, #intro-story-overlay, #star-chest-opening-overlay, .win-modal-overlay, .honey-mg-overlay');
    }
    function schedule(delay) {
        if (timer || queue.length === 0) return;
        timer = setTimeout(function () {
            timer = null;
            drain();
        }, typeof delay === 'number' ? delay : GAP_MS);
    }
    function drain() {
        if (queue.length === 0) return;
        if (isBusy()) { schedule(GAP_MS * 2); return; }
        var item = queue.shift();
        try { item.fn(); } catch (e) { if (typeof console !== 'undefined') console.warn('PopupQueue error', e); }
        // Nếu popup vừa mở thì chờ nó đóng; nếu không mở được gì thì xử lý tiếp món kế
        schedule(GAP_MS * 2);
    }
    function ensureObserver() {
        if (observer || typeof MutationObserver === 'undefined' || !document.body) return;
        observer = new MutationObserver(function (muts) {
            if (queue.length === 0) return;
            for (var i = 0; i < muts.length; i++) {
                if (muts[i].removedNodes && muts[i].removedNodes.length) { schedule(GAP_MS); return; }
            }
        });
        observer.observe(document.body, { childList: true });
    }
    function enqueue(fn, opts) {
        opts = opts || {};
        if (opts.key) {
            for (var i = 0; i < queue.length; i++) if (queue[i].key === opts.key) return false;
        }
        var item = { fn: fn, key: opts.key || null, priority: typeof opts.priority === 'number' ? opts.priority : 5, seq: Date.now() + Math.random() };
        queue.push(item);
        queue.sort(function (a, b) { return a.priority - b.priority || a.seq - b.seq; });
        ensureObserver();
        schedule(isBusy() ? GAP_MS : 0);
        return true;
    }
    // Bọc 1 hàm mở popup: nếu đang có popup khác hoặc hàng đợi chưa trống -> xếp hàng thay vì đè lên popup cũ
    function wrap(name, priority) {
        var orig = window[name];
        if (typeof orig !== 'function' || orig.__queued) return;
        var wrapped = function () {
            var self = this, args = arguments;
            if (!isBusy() && queue.length === 0) return orig.apply(self, args);
            enqueue(function () { orig.apply(self, args); }, { key: name, priority: priority });
        };
        wrapped.__queued = true;
        window[name] = wrapped;
    }
    return { enqueue: enqueue, wrap: wrap, isBusy: isBusy, pending: function () { return queue.length; } };
})();
window.PopupQueue = PopupQueue;

window.addEventListener('load', function () {
    // Thứ tự ưu tiên: Nhận thưởng ngày (1) → Lên cấp / Hành trình (2) → May mắn (3) → Mini-game (4)
    PopupQueue.wrap('openDailyPassModal', 1);
    PopupQueue.wrap('openCampJourneyModal', 2);
    PopupQueue.wrap('showLuckyDropModal', 3);
});

// ---------- 1. TOAST THÔNG BÁO (ĐÃ TẮT TOÀN BỘ HINT NỀN NÂU CHỮ TRẮNG) ----------
var toastTimer = null;
function showToast() {
    var old = document.getElementById('game-toast');
    if (old) old.remove();
    if (toastTimer) {
        clearTimeout(toastTimer);
        toastTimer = null;
    }
}

// ==========================================
// CẤU HÌNH VẬT PHẨM TRẠI CỦA BẠN (ITEMS KHU TRẠI 3D)
// ==========================================
if (typeof KHUTRAI_ITEMS === 'undefined') {
    var KHUTRAI_ITEMS = {
        // --- LỀU TRẠI (TENT) ---
        'trai_lv4':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv4.webp',  name: 'Lều Vòm Mini' },
        'trai_lv5':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv5.webp',  name: 'Lều Vòm Xanh Rêu' },
        'trai_lv6':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv6.webp',  name: 'Lều Chữ A Vàng' },
        'trai_lv7':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv7.webp',  name: 'Lều Gia Đình Nâu' },
        'trai_lv8':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv8.webp',  name: 'Lều Đường Hầm' },
        'trai_lv9':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv9.webp',  name: 'Lều Chuông Bell' },
        'trai_lv10': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv10.webp', name: 'Lều Vòm Geodesic' },
        'trai_lv11': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv11.webp', name: 'Lều Vòm Đèn LED' },
        'trai_lv12': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv112.webp', name: 'Biệt Thự Safari' },

        // --- BÀN DÃ NGOẠI (TABLE) ---
        'ban_lv1':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv1.webp',  name: 'Bàn Nhôm Mini' },
        'ban_lv2':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv2.webp',  name: 'Bàn Xếp Khay Lưới' },
        'ban_lv3':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv3.webp',  name: 'Bàn Vải Xanh Rêu' },
        'ban_lv4':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv4.webp',  name: 'Bàn Xếp Thổ Cẩm' },
        'ban_lv5':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv5.webp',  name: 'Bàn Gỗ Xanh Rêu' },
        'ban_lv6':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv6.webp',  name: 'Bàn Nan Hợp Kim' },
        'ban_lv7':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv7.webp',  name: 'Bàn Gỗ Chân X' },
        'ban_lv8':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv8.webp',  name: 'Bàn Gỗ Sồi' },
        'ban_lv9':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv9.webp',  name: 'Bàn Bếp IGT Đơn' },
        'ban_lv10': { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv10.webp', name: 'Trạm Bếp Chậu Rửa' },
        'ban_lv11': { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv11.webp', name: 'Trạm Bếp Treo Đồ' },
        'ban_lv12': { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv12.webp', name: 'Bếp Đảo Hoàng Gia' },

        // --- BẾP & LỬA TRẠI (STOVE: TỪ LV.4 HỐ ĐÁ XẾP CỦI TRỞ LÊN) ---
        'bep_lv4':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv4.webp',  name: 'Hố Đá Xếp Củi' },
        'bep_lv5':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv5.webp',  name: 'Đống Củi Vòng Đá' },
        'bep_lv6':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv6.webp',  name: 'Lửa Trại Rực Hồng' },

        // --- GHẾ DÃ NGOẠI (CHAIR) ---
        'ghe_lv1':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv1.webp',  name: 'Ghế Đôn Cầu Vồng' },
        'ghe_lv2':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv2.webp',  name: 'Ghế Mini Xanh' },
        'ghe_lv3':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv3.webp',  name: 'Ghế Vải Màu Cát' },
        'ghe_lv4':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv4.webp',  name: 'Ghế Xanh Tay Vịn' },
        'ghe_lv5':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv5.webp',  name: 'Ghế Xếp Thổ Cẩm' },
        'ghe_lv6':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv6.webp',  name: 'Ghế Khung Cong' },
        'ghe_lv7':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv7.webp',  name: 'Ghế Xếp Xanh Navy' },
        'ghe_lv8':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv8.webp',  name: 'Ghế Gỗ Đệm Nâu' },
        'ghe_lv9':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv9.webp',  name: 'Ghế Gỗ Vải Kem' },
        'ghe_lv10': { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv10.webp', name: 'Ghế Đạo Diễn Đỏ' },
        'ghe_lv11': { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv11.webp', name: 'Ghế Tựa Cao Nâu' },
        'ghe_lv12': { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv12.webp', name: 'Ghế Glamping Đỏ' },

        // --- ĐÈN BÃO TREO CỘT ĐÈN TỪ LEVEL 6 (LAMP) ---
        'congcu_lv6':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv6.webp',  name: 'Đèn Bão Màu Cam' },
        'congcu_lv7':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv7.webp',  name: 'Đèn Bão Xanh Rêu' },
        'congcu_lv8':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv8.webp',  name: 'Đèn Bão Cổ Điển' },
        'congcu_lv9':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv9.webp',  name: 'Đèn Măng-Xông Rêu' },
        'congcu_lv10': { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv10.webp', name: 'Đèn Chụp Bạc' },
        'congcu_lv11': { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv11.webp', name: 'Đèn Đồng Vàng' },
        'congcu_lv12': { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv12.webp', name: 'Đèn Hoàng Gia' },
        'cafe_lv5':    { type: 'drink',  path: 'assets/images_webp/items_khutrai/cafe_lv5.webp',  name: 'Cốc Cà Phê Đỏ' },
        'cafe_lv6':    { type: 'drink',  path: 'assets/images_webp/items_khutrai/cafe_lv6.webp',  name: 'Cà Phê Trứng Kem' },
        'cafe_lv7':    { type: 'drink',  path: 'assets/images_webp/items_khutrai/cafe_lv7.webp',  name: 'Cà Phê Đá' },
        'cafe_lv8':    { type: 'drink',  path: 'assets/images_webp/items_khutrai/cafe_lv8.webp',  name: 'Bạc Xỉu Đá' },
        'cafe_lv9':    { type: 'drink',  path: 'assets/images_webp/items_khutrai/cafe_lv9.webp',  name: 'Trà Trái Cây Nhiệt Đới' },
        'hoa_lv5':     { type: 'flower', path: 'assets/images_webp/items_khutrai/hoa_lv5.webp',   name: 'Lọ Hoa Cúc Trắng' },
        'hoa_lv6':     { type: 'flower', path: 'assets/images_webp/items_khutrai/hoa_lv6.webp',   name: 'Lọ Hoa Oải Hương' },
        'hoa_lv7':     { type: 'flower', path: 'assets/images_webp/items_khutrai/hoa_lv7.webp',   name: 'Lọ Hoa Mao Lương' },
        'hoa_lv8':     { type: 'flower', path: 'assets/images_webp/items_khutrai/hoa_lv8.webp',   name: 'Bình Hoa Dã Ngoại' }
    };
}

function reconcileMyCampEquipped() {
    if (!SAVE) return;
    if (!SAVE.myCampEquipped || typeof SAVE.myCampEquipped !== 'object') {
        SAVE.myCampEquipped = {};
    }
    if (!SAVE.myCampUnequipped || typeof SAVE.myCampUnequipped !== 'object') {
        SAVE.myCampUnequipped = {};
    }
    if (!SAVE.myCampManualEquipped || typeof SAVE.myCampManualEquipped !== 'object') {
        SAVE.myCampManualEquipped = {};
    }
    var eq = SAVE.myCampEquipped;
    var uneq = SAVE.myCampUnequipped;
    var rawItems = Array.isArray(SAVE.campItems) ? SAVE.campItems : [];

    // Tự động dọn sạch các vật phẩm bị double-click trùng lặp tức thời (< 1.2s), nhưng GIỮ NGUYÊN cặp 2 chiếc ghế cùng loại
    if (rawItems.length > 1) {
        var cleaned = [];
        for (var idx = 0; idx < rawItems.length; idx++) {
            var cur = rawItems[idx];
            if (!cur || !cur.id) continue;
            var cLen = cleaned.length;
            if (cLen >= 1 && cleaned[cLen - 1].id === cur.id) {
                var prevTime = cleaned[cLen - 1].addedAt || 0;
                var curTime = cur.addedAt || 0;
                var isSameTickDup = (prevTime > 0 && curTime > 0 && Math.abs(curTime - prevTime) < 1200) || (cleaned[cLen - 1].uid && cur.uid && cleaned[cLen - 1].uid === cur.uid);
                if (isSameTickDup) {
                    continue;
                }
            }
            cleaned.push(cur);
        }
        if (cleaned.length !== rawItems.length) {
            SAVE.campItems = cleaned;
        }
    }

    // Chuyển đổi dữ liệu cũ: mọi món đã mở khóa bằng Thẻ trước đó tự động trở thành Đã sở hữu & sẵn sàng trang bị
    if (SAVE.itemCompletedCounts && typeof SAVE.itemCompletedCounts === 'object' && typeof KHUTRAI_ITEMS !== 'undefined') {
        if (!Array.isArray(SAVE.campItems)) SAVE.campItems = [];
        var migrateTs = Date.now();
        var migratedAny = false;
        Object.keys(SAVE.itemCompletedCounts).forEach(function (mid) {
            if (!SAVE.itemCompletedCounts[mid] || !KHUTRAI_ITEMS[mid]) return;
            if (mid === 'bep_lv1' || mid === 'bep_lv2' || mid === 'bep_lv3') return;
            var mCfg = KHUTRAI_ITEMS[mid];
            var curCnt = SAVE.campItems.filter(function (it) { return it && it.id === mid; }).length;
            var reqCnt = (mCfg.type === 'chair') ? 2 : 1;
            if (curCnt < reqCnt) {
                var mLv = parseInt(String(mid).split('_lv')[1], 10) || 2;
                var firstAdded = null;
                for (var mi = curCnt; mi < reqCnt; mi++) {
                    var mEntry = {
                        uid: 'camp_mig_' + mid + '_' + mi + '_' + Math.random().toString(36).substr(2, 5),
                        id: mid,
                        level: mLv,
                        name: mCfg.name,
                        fromLevel: mLv,
                        addedAt: migrateTs - ((reqCnt - 1 - mi) * 2000)
                    };
                    SAVE.campItems.push(mEntry);
                    if (!firstAdded) firstAdded = mEntry;
                    migratedAny = true;
                }
                if (firstAdded && typeof autoEquipIfSlotEmpty === 'function') {
                    autoEquipIfSlotEmpty(firstAdded, false);
                }
            }
        });
        if (migratedAny) rawItems = SAVE.campItems;
    }

    // Loại bỏ các cấp Bếp củi cũ (bep_lv1..3) không còn dùng trong khu trại khỏi kho & slot đang gắn
    if (Array.isArray(SAVE.campItems)) {
        var filteredCampItems = SAVE.campItems.filter(function (it) {
            if (!it || !it.id) return false;
            return it.id !== 'bep_lv1' && it.id !== 'bep_lv2' && it.id !== 'bep_lv3';
        });
        if (filteredCampItems.length !== SAVE.campItems.length) {
            SAVE.campItems = filteredCampItems;
        }
    }
    if (eq.stove) {
        var eqStoveId = (typeof eq.stove === 'object') ? eq.stove.id : eq.stove;
        if (eqStoveId === 'bep_lv1' || eqStoveId === 'bep_lv2' || eqStoveId === 'bep_lv3') {
            eq.stove = null;
        }
    }

    var items = Array.isArray(SAVE.campItems) ? SAVE.campItems : [];
    var nonChairSlots = ['tent', 'table', 'stove', 'lamp', 'drink', 'flower'];
    var usedUids = {};

    // Đảm bảo toàn bộ vật phẩm trong kho đều có uid duy nhất
    items.forEach(function (it) {
        if (!it.uid) {
            it.uid = 'camp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7);
        }
    });

    // 1A. Kiểm tra các slot đơn (tent, table, stove, lamp)
    nonChairSlots.forEach(function (slot) {
        var val = eq[slot];
        if (!val) {
            eq[slot] = null;
            return;
        }

        var itemId = (typeof val === 'object' && val) ? val.id : val;
        var itemUid = (typeof val === 'object' && val) ? val.uid : null;

        if (itemUid && items.some(function (it) { return it.uid === itemUid; }) && !usedUids[itemUid]) {
            usedUids[itemUid] = true;
            eq[slot] = { id: itemId, uid: itemUid };
            return;
        }

        var match = items.find(function (it) {
            return it.id === itemId && !usedUids[it.uid];
        });

        if (match) {
            usedUids[match.uid] = true;
            eq[slot] = { id: itemId, uid: match.uid };
        } else {
            eq[slot] = null;
        }
    });

    // 1B. ĐỒNG BỘ 2 CHIẾC GHẾ (chair1 & chair2): BẮT BUỘC LUÔN GIỐNG HỆT NHAU VÀ PHẢI CÓ ĐỦ 2 CHIẾC CÙNG LOẠI TRONG KHO
    var preferredChairId = (eq.chair1 && (eq.chair1.id || eq.chair1)) || (eq.chair2 && (eq.chair2.id || eq.chair2)) || null;
    var matchingPreferredChairs = preferredChairId
        ? items.filter(function (it) { return it && it.id === preferredChairId; })
        : [];

    if (matchingPreferredChairs.length >= 2) {
        eq.chair1 = { id: preferredChairId, uid: matchingPreferredChairs[0].uid };
        eq.chair2 = { id: preferredChairId, uid: matchingPreferredChairs[1].uid };
        usedUids[matchingPreferredChairs[0].uid] = true;
        usedUids[matchingPreferredChairs[1].uid] = true;
    } else {
        eq.chair1 = null;
        eq.chair2 = null;
    }

    // 2. Với các slot ĐANG TRỐNG và người chơi KHÔNG chủ động tháo:
    // (Bỏ qua các món đang chờ diễn hoạt ảnh xuất hiện/nâng cấp trong SAVE.campPendingReveal!)
    var pendingEquipMap = {};
    if (Array.isArray(SAVE.campPendingEquip)) {
        SAVE.campPendingEquip.forEach(function (pid) { if (pid) pendingEquipMap[pid] = true; });
    }
    if (Array.isArray(SAVE.campPendingReveal)) {
        SAVE.campPendingReveal.forEach(function (pid) { if (pid) pendingEquipMap[pid] = true; });
    }

    function getSlotType(slot) {
        if (slot === 'tent') return 'tent';
        if (slot === 'table') return 'table';
        if (slot === 'stove') return 'stove';
        if (slot === 'lamp') return 'lamp';
        if (slot === 'drink') return 'drink';
        if (slot === 'flower') return 'flower';
        return null;
    }

    nonChairSlots.forEach(function (slot) {
        if (eq[slot]) return;
        if (uneq[slot]) return;

        var targetType = getSlotType(slot);
        if (!targetType) return;

        var candidates = items.filter(function (it) {
            if (usedUids[it.uid]) return false;
            if (pendingEquipMap[it.id]) return false;
            var cfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[it.id] : null;
            var itType = cfg ? cfg.type : null;
            if (!itType) {
                var prefix = String(it.id).split('_lv')[0];
                var lv = parseInt(String(it.id).split('_lv')[1], 10) || 1;
                if (prefix === 'trai' && lv >= 4) itType = 'tent';
                else if (prefix === 'ban') itType = 'table';
                else if (prefix === 'bep' && lv >= 4) itType = 'stove';
                else if (prefix === 'congcu' && lv >= 6) itType = 'lamp';
            }
            return itType === targetType;
        });

        if (candidates.length > 0) {
            candidates.sort(function (a, b) {
                var lvA = a.level || (parseInt(String(a.id).split('_lv')[1], 10) || 1);
                var lvB = b.level || (parseInt(String(b.id).split('_lv')[1], 10) || 1);
                return lvB - lvA;
            });
            var best = candidates[0];
            usedUids[best.uid] = true;
            eq[slot] = { id: best.id, uid: best.uid };
        }
    });

    // 2B. Tự động gắn cặp 2 ghế giống nhau có cấp cao nhất nếu slot ghế đang trống và người chơi không chủ động tháo
    if (!eq.chair1 && !eq.chair2 && !uneq.chair1 && !uneq.chair2) {
        var chairGroups = {};
        items.forEach(function (it) {
            if (!it || !it.id) return;
            if (pendingEquipMap[it.id]) return;
            var cfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[it.id] : null;
            var isChair = (cfg && cfg.type === 'chair') || String(it.id).indexOf('ghe_lv') === 0;
            if (!isChair) return;
            if (!chairGroups[it.id]) chairGroups[it.id] = [];
            chairGroups[it.id].push(it);
        });

        var validPairIds = Object.keys(chairGroups).filter(function (cid) {
            return chairGroups[cid].length >= 2;
        });

        if (validPairIds.length > 0) {
            validPairIds.sort(function (a, b) {
                var lvA = parseInt(String(a).split('_lv')[1], 10) || 1;
                var lvB = parseInt(String(b).split('_lv')[1], 10) || 1;
                return lvB - lvA;
            });
            var bestChairId = validPairIds[0];
            var pair = chairGroups[bestChairId];
            eq.chair1 = { id: bestChairId, uid: pair[0].uid };
            eq.chair2 = { id: bestChairId, uid: pair[1].uid };
            usedUids[pair[0].uid] = true;
            usedUids[pair[1].uid] = true;
        }
    }
}

// Tự động gắn hoặc nâng cấp vật phẩm trong Trại của bạn:
// - Khi người chơi làm nhiệm vụ nhận được món chưa có trong slot: Tự động gắn vào slot đó.
// - Khi người chơi nhận được món có CẤP CAO HƠN món đang dùng trong slot: Tự động chuyển món mới sang "Đang dùng" (trừ khi người chơi đã chủ động chọn bàn/lều/ghế ưa thích)!
function autoEquipIfSlotEmpty(itemObj, forceUpgrade) {
    if (!SAVE || !itemObj) return false;
    if (!SAVE.myCampEquipped || typeof SAVE.myCampEquipped !== 'object') {
        SAVE.myCampEquipped = {};
    }
    if (!SAVE.myCampUnequipped || typeof SAVE.myCampUnequipped !== 'object') {
        SAVE.myCampUnequipped = {};
    }
    if (!SAVE.myCampManualEquipped || typeof SAVE.myCampManualEquipped !== 'object') {
        SAVE.myCampManualEquipped = {};
    }
    var eq = SAVE.myCampEquipped;
    var uneq = SAVE.myCampUnequipped;
    var manual = SAVE.myCampManualEquipped;
    var itemId = itemObj.id;
    var itemCfg = (typeof KHUTRAI_ITEMS !== 'undefined' && KHUTRAI_ITEMS[itemId]) ? KHUTRAI_ITEMS[itemId] : null;
    var type = itemCfg ? itemCfg.type : (function () {
        var line = String(itemId).split('_lv')[0];
        var lv = parseInt(String(itemId).split('_lv')[1], 10) || 1;
        if (line === 'trai' && lv >= 4) return 'tent';
        if (line === 'ban') return 'table';
        if (line === 'bep') return 'stove';
        if (line === 'ghe') return 'chair';
        if (line === 'congcu' && lv >= 6) return 'lamp';
        return null;
    })();

    if (!type) return false;

    var entry = { id: itemId, uid: itemObj.uid };
    var newLv = itemObj.level || (typeof itemLevel === 'function' ? itemLevel(itemId) : (parseInt(String(itemId).split('_lv')[1], 10) || 1));

    function getItemLv(val) {
        if (!val) return 0;
        var id = (typeof val === 'object' && val) ? val.id : val;
        return typeof itemLevel === 'function' ? itemLevel(id) : (parseInt(String(id).split('_lv')[1], 10) || 1);
    }

    var isManual = !!manual[type];

    if (type === 'tent') {
        var curTentLv = getItemLv(eq.tent);
        if (!eq.tent && !uneq.tent) {
            eq.tent = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'tent';
            return true;
        } else if (forceUpgrade || (!isManual && !uneq.tent && newLv > curTentLv)) {
            eq.tent = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'tent';
            return true;
        }
    } else if (type === 'table') {
        var curTableLv = getItemLv(eq.table);
        if (!eq.table && !uneq.table) {
            eq.table = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'table';
            return true;
        } else if (forceUpgrade || (!isManual && !uneq.table && newLv > curTableLv)) {
            eq.table = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'table';
            return true;
        }
    } else if (type === 'stove') {
        var curStoveLv = getItemLv(eq.stove);
        if (!eq.stove && !uneq.stove) {
            eq.stove = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'stove';
            return true;
        } else if (forceUpgrade || (!isManual && !uneq.stove && newLv > curStoveLv)) {
            eq.stove = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'stove';
            return true;
        }
    } else if (type === 'lamp') {
        var curLampLv = getItemLv(eq.lamp);
        if (!eq.lamp && !uneq.lamp) {
            eq.lamp = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'lamp';
            return true;
        } else if (forceUpgrade || (!isManual && !uneq.lamp && newLv > curLampLv)) {
            eq.lamp = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'lamp';
            return true;
        }
    } else if (type === 'drink') {
        var curDrinkLv = getItemLv(eq.drink);
        if (!eq.drink && !uneq.drink) {
            eq.drink = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = ['drink1', 'drink2'];
            return true;
        } else if (forceUpgrade || (!isManual && !uneq.drink && newLv > curDrinkLv)) {
            eq.drink = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = ['drink1', 'drink2'];
            return true;
        }
    } else if (type === 'flower') {
        var curFlowerLv = getItemLv(eq.flower);
        if (!eq.flower && !uneq.flower) {
            eq.flower = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'flower';
            return true;
        } else if (forceUpgrade || (!isManual && !uneq.flower && newLv > curFlowerLv)) {
            eq.flower = entry;
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'flower';
            return true;
        }
    } else if (type === 'chair') {
        // Chỉ tự động trang bị khi trong kho ĐÃ ĐỦ 2 CHIẾC GHẾ CÙNG LOẠI (để 2 ghế trên bãi trại luôn giống hệt nhau)
        var sameChairs = Array.isArray(SAVE.campItems)
            ? SAVE.campItems.filter(function (it) { return it && it.id === itemId; })
            : [];
        if (sameChairs.length < 2) {
            return false;
        }
        var curChairLv = Math.max(getItemLv(eq.chair1), getItemLv(eq.chair2));
        if ((!eq.chair1 || !eq.chair2) && !uneq.chair1 && !uneq.chair2) {
            eq.chair1 = { id: itemId, uid: sameChairs[0].uid };
            eq.chair2 = { id: itemId, uid: sameChairs[1].uid };
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = ['chair1', 'chair2'];
            return true;
        } else if ((forceUpgrade || (!isManual && !uneq.chair1 && !uneq.chair2)) && newLv > curChairLv) {
            eq.chair1 = { id: itemId, uid: sameChairs[0].uid };
            eq.chair2 = { id: itemId, uid: sameChairs[1].uid };
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = ['chair1', 'chair2'];
            return true;
        }
    }
    return false;
}

// Duyệt toàn bộ kho campItems và tự động nâng cấp các slot sang món có cấp cao nhất (khi được yêu cầu)
function autoUpgradeCampEquippedToHighest(forceUpgrade) {
    if (!SAVE || !Array.isArray(SAVE.campItems) || SAVE.campItems.length === 0) return false;
    if (!SAVE.myCampEquipped || typeof SAVE.myCampEquipped !== 'object') {
        SAVE.myCampEquipped = {};
    }
    var changed = false;
    var sorted = SAVE.campItems.slice().sort(function (a, b) {
        var lvA = a.level || (typeof itemLevel === 'function' ? itemLevel(a.id) : (parseInt(String(a.id).split('_lv')[1], 10) || 1));
        var lvB = b.level || (typeof itemLevel === 'function' ? itemLevel(b.id) : (parseInt(String(b.id).split('_lv')[1], 10) || 1));
        return lvA - lvB;
    });

    sorted.forEach(function (it) {
        if (autoEquipIfSlotEmpty(it, forceUpgrade)) {
            changed = true;
        }
    });

    return changed;
}

if (typeof window !== 'undefined') {
    window.autoEquipIfSlotEmpty = autoEquipIfSlotEmpty;
    window.autoUpgradeCampEquippedToHighest = autoUpgradeCampEquippedToHighest;
}

function isItemEquippedInMyCamp(itemOrUid) {
    if (!SAVE || !SAVE.myCampEquipped || !itemOrUid) return false;
    var uid = (typeof itemOrUid === 'object' && itemOrUid) ? itemOrUid.uid : itemOrUid;
    var id = (typeof itemOrUid === 'object' && itemOrUid) ? itemOrUid.id : null;
    var eq = SAVE.myCampEquipped;
    var slots = ['tent', 'chair1', 'chair2', 'table', 'stove', 'lamp', 'drink', 'flower'];

    for (var i = 0; i < slots.length; i++) {
        var val = eq[slots[i]];
        if (!val) continue;
        if (typeof val === 'object' && val) {
            if (uid && val.uid === uid) return true;
            if (!val.uid && id && val.id === id) return true;
        } else if (typeof val === 'string') {
            if (uid && val === uid) return true;
            if (id && val === id) return true;
        }
    }
    return false;
}

function equipItemInMyCamp(item) {
    if (!SAVE || !item) return false;
    reconcileMyCampEquipped();

    var itemId = item.id || item;
    var itemUid = item.uid || null;

    var itemCfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[itemId] : null;
    if (!itemCfg) return false;

    var type = itemCfg.type;
    var eq = SAVE.myCampEquipped;
    if (!SAVE.myCampUnequipped || typeof SAVE.myCampUnequipped !== 'object') {
        SAVE.myCampUnequipped = {};
    }
    if (!SAVE.myCampManualEquipped || typeof SAVE.myCampManualEquipped !== 'object') {
        SAVE.myCampManualEquipped = {};
    }
    // Ghi nhớ người chơi đã chủ động tự tay chọn món cho slot này
    SAVE.myCampManualEquipped[type] = true;

    var entry = { id: itemId, uid: itemUid };

    // Nguyên tắc: Chỉ được sử dụng 1 lều, 2 ghế, 1 bàn, 1 bếp, 1 đèn bão (từ Lv.6)
    if (type === 'tent') {
        eq.tent = entry;
        SAVE.myCampUnequipped.tent = false;
        if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'tent';
    } else if (type === 'table') {
        eq.table = entry;
        SAVE.myCampUnequipped.table = false;
        if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'table';
    } else if (type === 'stove') {
        eq.stove = entry;
        SAVE.myCampUnequipped.stove = false;
        if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'stove';
    } else if (type === 'lamp') {
        eq.lamp = entry;
        SAVE.myCampUnequipped.lamp = false;
        if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'lamp';
    } else if (type === 'drink') {
        eq.drink = entry;
        SAVE.myCampUnequipped.drink = false;
        if (typeof window !== 'undefined') window._pendingCampDropSlotKey = ['drink1', 'drink2'];
    } else if (type === 'flower') {
        eq.flower = entry;
        SAVE.myCampUnequipped.flower = false;
        if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'flower';
    } else if (type === 'chair') {
        // Bắt buộc phải có đủ 2 chiếc ghế cùng loại trong kho mới cho phép trang bị cả cặp đồng bộ
        var sameChairList = Array.isArray(SAVE.campItems)
            ? SAVE.campItems.filter(function (it) { return it && it.id === itemId; })
            : [];
        if (sameChairList.length < 2) {
            return false;
        }
        eq.chair1 = { id: itemId, uid: sameChairList[0].uid };
        eq.chair2 = { id: itemId, uid: sameChairList[1].uid };
        SAVE.myCampUnequipped.chair1 = false;
        SAVE.myCampUnequipped.chair2 = false;
        if (typeof window !== 'undefined') window._pendingCampDropSlotKey = ['chair1', 'chair2'];
    }

    // Xóa vật phẩm khỏi danh sách chờ trang bị (đã tự mua) ngay khi người chơi trang bị lên đảo
    if (Array.isArray(SAVE.campPendingEquip)) {
        SAVE.campPendingEquip = SAVE.campPendingEquip.filter(function (pid) { return pid !== itemId; });
    }
    if (typeof saveGame === 'function') saveGame();
    return true;
}

function unequipItemInMyCamp(itemOrUid) {
    if (!SAVE || !SAVE.myCampEquipped || !itemOrUid) return false;
    if (!SAVE.myCampUnequipped || typeof SAVE.myCampUnequipped !== 'object') {
        SAVE.myCampUnequipped = {};
    }
    var uid = (typeof itemOrUid === 'object' && itemOrUid) ? itemOrUid.uid : itemOrUid;
    var id = (typeof itemOrUid === 'object' && itemOrUid) ? itemOrUid.id : null;
    var eq = SAVE.myCampEquipped;
    var slots = ['tent', 'chair1', 'chair2', 'table', 'stove', 'lamp', 'drink', 'flower'];
    var changed = false;

    slots.forEach(function (slot) {
        var val = eq[slot];
        if (!val) return;
        var isMatch = false;
        if (typeof val === 'object' && val) {
            if (uid && val.uid === uid) isMatch = true;
            else if (!val.uid && id && val.id === id) isMatch = true;
        } else if (typeof val === 'string') {
            if (uid && val === uid) isMatch = true;
            else if (id && val === id) isMatch = true;
        }
        if (isMatch) {
            if (slot === 'chair1' || slot === 'chair2') {
                // Tháo 1 ghế sẽ tháo đồng bộ cả cặp 2 ghế để không bao giờ lẻ 1 ghế trên bãi trại
                eq.chair1 = null;
                eq.chair2 = null;
                SAVE.myCampUnequipped.chair1 = true;
                SAVE.myCampUnequipped.chair2 = true;
            } else {
                eq[slot] = null;
                SAVE.myCampUnequipped[slot] = true;
            }
            changed = true;
        }
    });

    if (changed && typeof saveGame === 'function') saveGame();
    return changed;
}

// Xác định đèn bão từ Level 6 (congcu_lv6 .. congcu_lv12) mà người chơi đang sở hữu để treo dưới cột đèn icon_den.webp
function getActiveCampLampItemData() {
    if (typeof SAVE === 'undefined' || !SAVE) return null;
    if (SAVE.myCampUnequipped && SAVE.myCampUnequipped.lamp) return null;

    var eq = SAVE.myCampEquipped || {};
    var isManualLamp = !!(SAVE.myCampManualEquipped && SAVE.myCampManualEquipped.lamp);
    var campList = Array.isArray(SAVE.campItems) ? SAVE.campItems : [];

    function parseLampLv(itemId) {
        if (!itemId || String(itemId).indexOf('congcu_lv') !== 0) return 0;
        var lv = parseInt(String(itemId).split('_lv')[1], 10) || 0;
        return lv >= 6 ? lv : 0;
    }

    function resolveLampMeta(itemId) {
        var lv = parseLampLv(itemId);
        if (lv < 6) return null;
        if (typeof KHUTRAI_ITEMS !== 'undefined' && KHUTRAI_ITEMS[itemId]) {
            return {
                id: itemId,
                level: lv,
                name: KHUTRAI_ITEMS[itemId].name,
                path: KHUTRAI_ITEMS[itemId].path
            };
        }
        return {
            id: itemId,
            level: lv,
            name: (typeof getItemCleanName === 'function') ? getItemCleanName(itemId) : itemId,
            path: 'assets/images_webp/items_khutrai/' + itemId + '.webp'
        };
    }

    // 1. Nếu người chơi đã chủ động chọn 1 chiếc đèn trong "Đồ cắm trại" và món đó còn trong kho
    if (isManualLamp && eq.lamp) {
        var manualId = (typeof eq.lamp === 'object' && eq.lamp) ? eq.lamp.id : eq.lamp;
        var manualUid = (typeof eq.lamp === 'object' && eq.lamp) ? eq.lamp.uid : null;
        var hasManualInCamp = campList.some(function (it) {
            return manualUid ? (it.uid === manualUid) : (it.id === manualId);
        });
        if (hasManualInCamp && parseLampLv(manualId) >= 6) {
            return resolveLampMeta(manualId);
        }
    }

    // 2. Tìm chiếc đèn từ Level 6 (congcu_lv6..12) cấp cao nhất mà người chơi đang có (trong kho Đồ cắm trại hoặc trên bàn cờ hiện tại)
    var bestLampId = null;
    var bestLampLv = 0;

    if (eq.lamp) {
        var eqId = (typeof eq.lamp === 'object' && eq.lamp) ? eq.lamp.id : eq.lamp;
        var eqUid = (typeof eq.lamp === 'object' && eq.lamp) ? eq.lamp.uid : null;
        var existsInCamp = campList.some(function (it) {
            return eqUid ? (it.uid === eqUid) : (it.id === eqId);
        });
        var eqLv = existsInCamp ? parseLampLv(eqId) : 0;
        if (eqLv >= 6) {
            bestLampId = eqId;
            bestLampLv = eqLv;
        }
    }

    var pendingRevealLampMap = {};
    if (Array.isArray(SAVE.campPendingReveal)) {
        SAVE.campPendingReveal.forEach(function (pid) { if (pid) pendingRevealLampMap[pid] = true; });
    }
    campList.forEach(function (it) {
        if (!it || !it.id || pendingRevealLampMap[it.id]) return;
        var lv = parseLampLv(it.id);
        if (lv > bestLampLv) {
            bestLampLv = lv;
            bestLampId = it.id;
        }
    });

    if (typeof boardData !== 'undefined' && Array.isArray(boardData)) {
        boardData.forEach(function (cell) {
            if (!cell || cell.isLocked || cell.isRock || cell.isBubble || !cell.id) return;
            var lv = parseLampLv(cell.id);
            if (lv > bestLampLv) {
                bestLampLv = lv;
                bestLampId = cell.id;
            }
        });
    } else if (SAVE.currentBoardState && Array.isArray(SAVE.currentBoardState.board)) {
        SAVE.currentBoardState.board.forEach(function (cell) {
            if (!cell || cell.isLocked || cell.isRock || cell.isBubble || !cell.id) return;
            var lv = parseLampLv(cell.id);
            if (lv > bestLampLv) {
                bestLampLv = lv;
                bestLampId = cell.id;
            }
        });
    }

    return bestLampId ? resolveLampMeta(bestLampId) : null;
}
if (typeof window !== 'undefined') {
    window.getActiveCampLampItemData = getActiveCampLampItemData;
}

// ---------- 3. CỬA HÀNG (ĐIỂM ĐẾN, THÚ CƯNG & TRANG TRÍ) ----------
var CAMP_DECORS = [
    {
        id: 'decor_caugo',
        name: 'Cầu Gỗ',
        img: 'assets/images_webp/items_khutrai/item_caugo.webp',
        price: 35
    },
    {
        id: 'decor_thuyensup',
        name: 'Thuyền SUP',
        img: 'assets/images_webp/items_khutrai/item_thuyensub.webp',
        price: 50
    },
    {
        id: 'decor_tiec_cafe',
        name: 'Tiệc Cafe',
        img: 'assets/images_webp/items_khutrai/tiec_cafe.webp',
        price: 35,
        exclusiveGroup: 'table_feast'
    },
    {
        id: 'decor_tiec_trachieu',
        name: 'Tiệc Trà Chiều',
        img: 'assets/images_webp/items_khutrai/tiec_trachieu.webp',
        price: 60,
        exclusiveGroup: 'table_feast'
    },
    {
        id: 'decor_tiec_bbq',
        name: 'Tiệc BBQ',
        img: 'assets/images_webp/items_khutrai/tiec_bbq.webp',
        price: 90,
        exclusiveGroup: 'table_feast'
    }
];

// Tính Độ Ấm Áp Của Trại (Cozy Buff): mời bạn ngồi ghế (+5%/ghế) + bày Tiệc bàn (+5%..+10%), tối đa +20% Thẻ Mahjong
function getCampCozyBuffInfo() {
    var g1 = (typeof getSeatedGuestOnChair === 'function') ? getSeatedGuestOnChair('chair1') : null;
    var g2 = (typeof getSeatedGuestOnChair === 'function') ? getSeatedGuestOnChair('chair2') : null;
    var chairCount = (g1 ? 1 : 0) + (g2 ? 1 : 0);
    var chairPct = chairCount * 5;

    var ownedDecors = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.ownedDecors)) ? SAVE.ownedDecors : [];
    var activeDecors = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.activeDecors)) ? SAVE.activeDecors : ownedDecors;
    var partyPct = 0;
    var partyName = '';
    if (ownedDecors.indexOf('decor_tiec_bbq') !== -1 && activeDecors.indexOf('decor_tiec_bbq') !== -1) {
        partyPct = 10; partyName = 'Tiệc BBQ';
    } else if (ownedDecors.indexOf('decor_tiec_trachieu') !== -1 && activeDecors.indexOf('decor_tiec_trachieu') !== -1) {
        partyPct = 8; partyName = 'Tiệc Trà Chiều';
    } else if (ownedDecors.indexOf('decor_tiec_cafe') !== -1 && activeDecors.indexOf('decor_tiec_cafe') !== -1) {
        partyPct = 5; partyName = 'Tiệc Cafe';
    }

    var totalPct = Math.min(20, chairPct + partyPct);
    return {
        totalPct: totalPct,
        chairCount: chairCount,
        chairPct: chairPct,
        partyPct: partyPct,
        partyName: partyName
    };
}
if (typeof window !== 'undefined') window.getCampCozyBuffInfo = getCampCozyBuffInfo;

// ==========================================
// HÀNH TRÌNH CẮM TRẠI (CHỌN CHƯƠNG / BẢN ĐỒ KHU TRẠI)
// - Chương 1 (Cao nguyên Lâm Viên): Trại hiện tại với 41 vật phẩm.
// - Chương 2 (Núi Mắt Thần): Mở khóa khi hoàn thành Chương 1 (41/41 vật phẩm), xây dựng lại từ đầu với bộ vật phẩm mới (Coming Soon).
// - Chương 3–5: Bản đồ tiếp nối (Coming Soon).
// ==========================================
var CAMP_JOURNEY_CHAPTERS = [
    {
        id: 1,
        locId: 'loc_dongdo',
        title: 'Chương 1',
        name: 'Cao nguyên Lâm Viên',
        img: 'assets/images_webp/background/bg_hodongdo.webp',
        desc: 'Khu trại đầu tiên bên dòng suối thông cùng Golden.',
        totalItems: 50,
        isPlayable: true,
        isComingSoonItems: false,
        unlockReqPrevItems: 0
    },
    {
        id: 2,
        locId: 'loc_matthan',
        title: 'Chương 2',
        name: 'Núi Mắt Thần',
        img: 'assets/images_webp/background/bg_nuimatthan.webp',
        desc: 'Bản đồ mới xây dựng lại từ đầu với bộ vật phẩm hoàn toàn mới!',
        totalItems: 0,
        isPlayable: true,
        isComingSoonItems: true,
        unlockReqPrevItems: 50
    },
    {
        id: 3,
        locId: 'loc_bangioc',
        title: 'Chương 3',
        name: 'Thác Bản Giốc',
        img: 'assets/images_webp/background/bg_thacbandoc.webp',
        desc: 'Dựng trại bên dòng thác trắng xóa — bộ vật phẩm mới sắp ra mắt.',
        totalItems: 0,
        isPlayable: false,
        isComingSoonItems: true,
        unlockReqPrevItems: 0
    },
    {
        id: 4,
        locId: 'loc_muine',
        title: 'Chương 4',
        name: 'Đồi Cát Mũi Né',
        img: 'assets/images_webp/background/bg_doichatmuine.webp?v=10.46',
        desc: 'Cắm trại Glamping giữa đồi cát vàng — sắp ra mắt.',
        totalItems: 0,
        isPlayable: false,
        isComingSoonItems: true,
        unlockReqPrevItems: 0
    },
    {
        id: 5,
        locId: 'loc_songnuocbinhba',
        title: 'Chương 5',
        name: 'Sóng nước Bình Ba',
        img: 'assets/images_webp/background/bg_songnuocbinhba.webp?v=10.46',
        desc: 'Nghỉ dưỡng ven biển xanh ngọc — sắp ra mắt.',
        totalItems: 0,
        isPlayable: false,
        isComingSoonItems: true,
        unlockReqPrevItems: 0
    }
];
if (typeof window !== 'undefined') window.CAMP_JOURNEY_CHAPTERS = CAMP_JOURNEY_CHAPTERS;

function getChapter1CompletedItemCount() {
    if (typeof SAVE === 'undefined' || !SAVE || typeof CAMP_QUEST_SEQUENCE === 'undefined') return 0;
    var done = 0;
    for (var i = 0; i < CAMP_QUEST_SEQUENCE.length; i++) {
        if (isKhutraiItemQuestCompleted(CAMP_QUEST_SEQUENCE[i])) done++;
    }
    return done;
}
window.getChapter1CompletedItemCount = getChapter1CompletedItemCount;

function getActiveCampChapterId() {
    if (typeof SAVE === 'undefined' || !SAVE) return 1;
    var chId = (typeof SAVE.activeCampChapter === 'number' && SAVE.activeCampChapter >= 1) ? SAVE.activeCampChapter : 1;
    var found = CAMP_JOURNEY_CHAPTERS.find(function (c) { return c.id === chId; });
    if (!found) chId = 1;
    return chId;
}
window.getActiveCampChapterId = getActiveCampChapterId;

function getCampChapterMeta(chId) {
    return CAMP_JOURNEY_CHAPTERS.find(function (c) { return c.id === chId; }) || CAMP_JOURNEY_CHAPTERS[0];
}

function isCampChapterConditionMet(chId) {
    if (chId === 1) return true;
    var meta = getCampChapterMeta(chId);
    if (!meta || !meta.isPlayable) return false;
    if (chId === 2) {
        return getChapter1CompletedItemCount() >= (meta.unlockReqPrevItems || 41);
    }
    return false;
}

function isCampChapterUnlocked(chId) {
    if (chId === 1) return true;
    if (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.unlockedCampChapters) && SAVE.unlockedCampChapters.indexOf(chId) !== -1) {
        return true;
    }
    return false;
}

function updateCampJourneyBadge() {
    var badge = document.getElementById('camp-journey-badge');
    if (!badge) return;
    var canUnlockCh2 = isCampChapterConditionMet(2) && !isCampChapterUnlocked(2);
    badge.style.display = canUnlockCh2 ? 'inline-flex' : 'none';
}
window.updateCampJourneyBadge = updateCampJourneyBadge;

function switchToCampChapter(chId) {
    var meta = getCampChapterMeta(chId);
    if (!meta || !SAVE) return false;
    if (!isCampChapterUnlocked(chId) && !isCampChapterConditionMet(chId)) {
        if (typeof playSound === 'function') playSound('error');
        showToast('Hãy hoàn thành toàn bộ vật phẩm Chương 1 để mở ' + meta.title + '!');
        return false;
    }
    if (!Array.isArray(SAVE.unlockedCampChapters)) SAVE.unlockedCampChapters = [1];
    var isFirstUnlock = (SAVE.unlockedCampChapters.indexOf(chId) === -1);
    if (isFirstUnlock) SAVE.unlockedCampChapters.push(chId);

    if (!Array.isArray(SAVE.ownedLocations)) SAVE.ownedLocations = ['loc_dongdo'];
    if (SAVE.ownedLocations.indexOf(meta.locId) === -1) SAVE.ownedLocations.push(meta.locId);

    SAVE.activeCampChapter = chId;
    SAVE.activeLocation = meta.locId;
    if (typeof saveGame === 'function') saveGame(true);
    if (typeof updateActiveLocationBackground === 'function') updateActiveLocationBackground();
    if (typeof updateCampJourneyBadge === 'function') updateCampJourneyBadge();
    if (typeof renderMyCampScene === 'function') renderMyCampScene();

    if (typeof playSound === 'function') playSound(isFirstUnlock ? 'camp_equip' : 'tap');
    if (typeof showToast === 'function') {
        if (chId === 1) {
            showToast('Đang xem lại Chương 1 — ' + meta.name + '!');
        } else if (isFirstUnlock) {
            showToast('Chào mừng tới ' + meta.title + ' — ' + meta.name + '!');
        } else {
            showToast('Đã chuyển sang ' + meta.title + ' — ' + meta.name + '!');
        }
    }
    return true;
}
window.switchToCampChapter = switchToCampChapter;

function openCampJourneyModal(onBack) {
    if (typeof flushPendingCampRevealsImmediate === 'function' && flushPendingCampRevealsImmediate()) {
        if (typeof renderMyCampScene === 'function') renderMyCampScene();
    }

    var activeChId = getActiveCampChapterId();
    var ch1Done = getChapter1CompletedItemCount();
    var ch1Total = (typeof CAMP_QUEST_SEQUENCE !== 'undefined' && CAMP_QUEST_SEQUENCE.length) ? CAMP_QUEST_SEQUENCE.length : 41;

    var cardsHtml = '';
    CAMP_JOURNEY_CHAPTERS.forEach(function (ch) {
        var isActive = (activeChId === ch.id);
        var isUnlocked = isCampChapterUnlocked(ch.id);
        var isCondMet = isCampChapterConditionMet(ch.id);
        var cardCls = 'location-card journey-chapter-card' +
            (isActive ? ' is-active' : '') +
            (!isUnlocked && !isCondMet ? ' is-locked' : '');

        var cloudHtml = (ch.locId === 'loc_matthan')
            ? '<div class="loc-card-clouds">' +
                '<img src="assets/images_webp/background/may2.webp" class="loc-card-cloud loc-card-cloud-top" alt="">' +
                '<img src="assets/images_webp/background/may1.webp" class="loc-card-cloud loc-card-cloud-bottom" alt="">' +
              '</div>'
            : '';

        var progressHtml = '';
        var btnHtml = '';

        if (ch.id === 1) {
            var pct1 = Math.min(100, Math.round((ch1Done / Math.max(1, ch1Total)) * 100));
            progressHtml =
                '<div class="journey-prog-row">' +
                    '<div class="journey-prog-track"><div class="journey-prog-fill" style="width:' + pct1 + '%;"></div></div>' +
                    '<span class="journey-prog-txt">' + ch1Done + '/' + ch1Total + ' món</span>' +
                '</div>';
            if (isActive) {
                btnHtml = '<button type="button" class="loc-action-btn btn-active" disabled>Đang ở đây</button>';
            } else {
                btnHtml = '<button type="button" class="loc-action-btn btn-equip" data-journey-ch="1">Xem lại</button>';
            }
        } else if (ch.id === 2) {
            var req2 = ch.unlockReqPrevItems || ch1Total;
            var pct2 = Math.min(100, Math.round((Math.min(ch1Done, req2) / Math.max(1, req2)) * 100));
            if (isUnlocked || isCondMet) {
                progressHtml = '<div class="journey-status-tag is-coming">Vật phẩm mới: Coming Soon</div>';
                if (isActive) {
                    btnHtml = '<button type="button" class="loc-action-btn btn-active" disabled>Đang ở đây</button>';
                } else {
                    btnHtml = '<button type="button" class="loc-action-btn btn-buy" data-journey-ch="2">' + (isUnlocked ? 'Vào trại' : 'Mở Chương 2') + '</button>';
                }
            } else {
                progressHtml =
                    '<div class="journey-req-text">Hoàn thành Chương 1 (' + ch1Done + '/' + req2 + ')</div>' +
                    '<div class="journey-prog-row">' +
                        '<div class="journey-prog-track"><div class="journey-prog-fill is-req" style="width:' + pct2 + '%;"></div></div>' +
                        '<span class="journey-prog-txt">' + pct2 + '%</span>' +
                    '</div>';
                btnHtml = '<button type="button" class="loc-action-btn btn-active btn-locked" disabled>Chưa mở</button>';
            }
        } else {
            progressHtml = '<div class="journey-status-tag is-coming">Sắp ra mắt</div>';
            btnHtml = '<button type="button" class="loc-action-btn btn-active btn-locked" disabled>Coming Soon</button>';
        }

        cardsHtml +=
            '<div class="' + cardCls + '">' +
                '<div class="loc-card-img-wrap">' +
                    '<img src="' + ch.img + '" alt="' + ch.name + '" class="loc-card-img">' +
                    cloudHtml +
                    '<span class="journey-ch-pill">' + ch.title + '</span>' +
                    (ch.isComingSoonItems ? '<span class="journey-cs-corner">Coming Soon</span>' : '') +
                '</div>' +
                '<div class="loc-card-footer journey-card-footer">' +
                    '<div class="loc-info-col">' +
                        '<div class="loc-name">' + ch.name + '</div>' +
                        progressHtml +
                    '</div>' +
                    '<div class="loc-action-col">' +
                        btnHtml +
                    '</div>' +
                '</div>' +
            '</div>';
    });

    var overlay = createModal(
        '<div class="modal-sub journey-modal-sub">Mở bản đồ mới hoặc xem lại trại đã xây</div>' +
        '<div class="locations-scroll-wrap journey-scroll-wrap">' +
            '<div class="locations-list">' + cardsHtml + '</div>' +
        '</div>',
        'camp-box camp-journey-modal kem-wood-modal',
        'HÀNH TRÌNH CẮM TRẠI'
    );

    enhanceAll3sButtons(overlay);

    overlay.querySelectorAll('[data-journey-ch]').forEach(function (btn) {
        btn.onclick = function () {
            var targetCh = parseInt(btn.getAttribute('data-journey-ch'), 10);
            if (switchToCampChapter(targetCh)) {
                closeModal();
                if (onBack) onBack();
            }
        };
    });

    var closeIcon = overlay.querySelector('#popup-close-icon-btn');
    if (closeIcon) {
        closeIcon.onclick = function (e) {
            if (e) e.stopPropagation();
            closeModal();
            if (onBack) onBack();
        };
    }
}
window.openCampJourneyModal = openCampJourneyModal;

function openCamp(highlightLevel, onBack, initialTab) {
    if (initialTab === 'locations') {
        openCampJourneyModal(onBack);
        return;
    }

    var petsList = (typeof PET_CHARACTERS !== 'undefined') ? PET_CHARACTERS : [
        { id: 'character01', name: 'Golden', img: 'assets/images_webp/ui/character01.webp', price: 0 },
        { id: 'character04', name: 'Poodle', img: 'assets/images_webp/ui/character04.webp', price: 35 },
        { id: 'character03', name: 'Bulldog', img: 'assets/images_webp/ui/character03.webp', price: 60 },
        { id: 'character10', name: 'Ba Tư', img: 'assets/images_webp/ui/character10.webp', price: 95 },
        { id: 'character07', name: 'Mèo Anh', img: 'assets/images_webp/ui/character07.webp', price: 140 },
        { id: 'character06', name: 'Xiêm', img: 'assets/images_webp/ui/character06.webp', price: 190 }
    ];

    var defaultTab = (initialTab === 'decor') ? 'decor' : 'pets';

    var overlay = createModal(
        '<div class="camp-tab-nav">' +
            '<button class="camp-tab-btn btn-3s' + (defaultTab === 'pets' ? ' active' : '') + '" id="tab-btn-pets">' + (typeof I18N !== 'undefined' ? I18N.t('camp.tab_pets') : 'Thú cưng') + '</button>' +
            '<button class="camp-tab-btn btn-3s' + (defaultTab === 'decor' ? ' active' : '') + '" id="tab-btn-decor">Trang trí</button>' +
        '</div>' +
        '<div id="camp-pane-pets" class="camp-tab-pane" style="' + (defaultTab === 'pets' ? '' : 'display:none;') + '">' +
            '<div class="modal-sub" id="pets-unlocked-sub">' + (typeof I18N !== 'undefined' ? I18N.t('camp.pets_sub', { count: (SAVE.ownedPets ? SAVE.ownedPets.length : 1) }) : 'Bộ sưu tập thú cưng đồng hành') + '</div>' +
            '<div class="pets-scroll-wrap">' +
                '<div class="pets-grid" id="pets-grid-container"></div>' +
            '</div>' +
        '</div>' +
        '<div id="camp-pane-decor" class="camp-tab-pane" style="' + (defaultTab === 'decor' ? '' : 'display:none;') + '">' +
            '<div class="modal-sub" id="decor-unlocked-sub">Bộ sưu tập đồ trang trí khu trại</div>' +
            '<div class="pets-scroll-wrap">' +
                '<div class="pets-grid camp-decor-shop-grid" id="decor-grid-container"></div>' +
            '</div>' +
        '</div>',
        'camp-box kem-wood-modal',
        (typeof I18N !== 'undefined' ? I18N.t('camp.title') : 'CỬA HÀNG')
    );

    var tabBtnPets = overlay.querySelector('#tab-btn-pets');
    var tabBtnDecor = overlay.querySelector('#tab-btn-decor');
    var panePets = overlay.querySelector('#camp-pane-pets');
    var paneDecor = overlay.querySelector('#camp-pane-decor');
    var petsGridContainer = overlay.querySelector('#pets-grid-container');
    var petsSub = overlay.querySelector('#pets-unlocked-sub');
    var decorGridContainer = overlay.querySelector('#decor-grid-container');
    var decorSub = overlay.querySelector('#decor-unlocked-sub');

    function switchTab(tab) {
        tabBtnPets.classList.toggle('active', tab === 'pets');
        if (tabBtnDecor) tabBtnDecor.classList.toggle('active', tab === 'decor');

        panePets.style.display = (tab === 'pets') ? '' : 'none';
        if (paneDecor) paneDecor.style.display = (tab === 'decor') ? '' : 'none';

        if (tab === 'pets') {
            renderPetsGrid();
        } else if (tab === 'decor') {
            renderDecorsGrid();
        }
    }

    tabBtnPets.onclick = function () { switchTab('pets'); };
    if (tabBtnDecor) tabBtnDecor.onclick = function () { switchTab('decor'); };

    function renderPetsGrid() {
        if (!SAVE.ownedPets || !Array.isArray(SAVE.ownedPets)) SAVE.ownedPets = ['character01'];
        if (!SAVE.activePet) SAVE.activePet = 'character01';

        var ownedCount = SAVE.ownedPets.length;
        if (petsSub) {
            petsSub.innerHTML = 'Đã sở hữu: <b>' + ownedCount + '/' + petsList.length + '</b> thú cưng';
        }

        var html = '';
        petsList.forEach(function (pet) {
            var isOwned = SAVE.ownedPets.includes(pet.id);
            var isActive = (SAVE.activePet === pet.id);
            var cardCls = 'pet-card' + (isActive ? ' is-active' : '');

            var priceHtml = '';
            if (isOwned) {
                priceHtml = '<div class="pet-price owned">' + (isActive ? 'Đang chọn' : 'Đã sở hữu') + '</div>';
            } else {
                var p = (typeof pet.price === 'number') ? pet.price : 45;
                priceHtml = '<div class="pet-price">' + p.toLocaleString('vi-VN') + ' ' + ICON_RUBY_HTML + '</div>';
            }

            var btnHtml = '';
            if (isActive) {
                btnHtml = '<button class="pet-action-btn btn-active" disabled>Đang dùng</button>';
            } else if (isOwned) {
                btnHtml = '<button class="pet-action-btn btn-equip" data-id="' + pet.id + '">Sử dụng</button>';
            } else {
                btnHtml = '<button class="pet-action-btn btn-buy" data-id="' + pet.id + '">Mua</button>';
            }

            html += '<div class="' + cardCls + '">' +
                '<div class="pet-avatar-wrap">' +
                    '<img src="' + pet.img + '" alt="' + pet.name + '" class="pet-avatar-img">' +
                '</div>' +
                '<div class="pet-name">' + pet.name + '</div>' +
                priceHtml +
                btnHtml +
            '</div>';
        });

        petsGridContainer.innerHTML = html;
        enhanceAll3sButtons(petsGridContainer);

        // Gắn sự kiện mua & sử dụng
        petsGridContainer.querySelectorAll('.btn-buy').forEach(function (btn) {
            btn.onclick = function () {
                var petId = btn.dataset.id;
                var pet = petsList.find(function (p) { return p.id === petId; });
                if (!pet) return;
                var cost = (typeof pet.price === 'number') ? pet.price : 45;
                var currentGems = (typeof playerGems !== 'undefined') ? playerGems : (SAVE.gems || 0);

                if (currentGems < cost) {
                    if (typeof playSound === 'function') playSound('error');
                    showToast('Chưa đủ Kim Cương để mua ' + pet.name + '!');
                    return;
                }

                if (typeof playerGems !== 'undefined') {
                    playerGems -= cost;
                    SAVE.gems = playerGems;
                } else {
                    SAVE.gems = Math.max(0, (SAVE.gems || 0) - cost);
                }

                if (!SAVE.ownedPets.includes(petId)) {
                    SAVE.ownedPets.push(petId);
                }
                SAVE.activePet = petId;
                if (typeof clearSeatedGuestByPetId === 'function') clearSeatedGuestByPetId(petId);
                if (typeof ensurePetOrderGroups === 'function') {
                    ensurePetOrderGroups(SAVE.playerLevel || 1);
                }
                saveGame();

                if (typeof updateUIStats === 'function') updateUIStats();
                if (typeof updateCompanionAvatar === 'function') updateCompanionAvatar();
                if (typeof renderOrders === 'function') renderOrders();
                if (typeof playSound === 'function') playSound('win');
                showToast('Đã chọn ' + pet.name + ' đồng hành!');
                window._pendingPetCelebrate = true;
                renderPetsGrid();
                if (typeof renderMyCampScene === 'function') renderMyCampScene();
            };
        });

        petsGridContainer.querySelectorAll('.btn-equip').forEach(function (btn) {
            btn.onclick = function () {
                var petId = btn.dataset.id;
                var pet = petsList.find(function (p) { return p.id === petId; });
                if (!pet) return;
                SAVE.activePet = petId;
                if (typeof clearSeatedGuestByPetId === 'function') clearSeatedGuestByPetId(petId);
                if (typeof ensurePetOrderGroups === 'function') {
                    ensurePetOrderGroups(SAVE.playerLevel || 1);
                }
                saveGame();

                if (typeof updateCompanionAvatar === 'function') updateCompanionAvatar();
                if (typeof renderOrders === 'function') renderOrders();
                if (typeof playSound === 'function') playSound('tap');
                showToast('Đã chọn ' + pet.name + ' làm bạn đồng hành!', '#2e7d32');
                renderPetsGrid();
                if (typeof renderMyCampScene === 'function') renderMyCampScene();
            };
        });
    }

    function renderDecorsGrid() {
        if (!decorGridContainer) return;
        if (!SAVE.ownedDecors || !Array.isArray(SAVE.ownedDecors)) SAVE.ownedDecors = [];
        if (!SAVE.activeDecors || !Array.isArray(SAVE.activeDecors)) SAVE.activeDecors = SAVE.ownedDecors.slice();

        var ownedCount = SAVE.ownedDecors.length;
        var cozyInfo = getCampCozyBuffInfo();
        if (decorSub) {
            decorSub.innerHTML = 'Đã sở hữu: <b>' + ownedCount + '/' + CAMP_DECORS.length + '</b> đồ trang trí' +
                ' · <span class="cozy-buff-inline">Ấm áp trại: <b>+' + cozyInfo.totalPct + '% Thẻ</b></span>';
        }

        var html = '';
        CAMP_DECORS.forEach(function (dc) {
            var isOwned = SAVE.ownedDecors.includes(dc.id);
            var isActive = isOwned && SAVE.activeDecors.includes(dc.id);
            var cardCls = 'pet-card camp-decor-shop-card' + (isActive ? ' is-active' : '');

            var priceHtml = '';
            if (isOwned) {
                priceHtml = '<div class="pet-price owned">' + (isActive ? 'Đang hiển thị' : 'Đã sở hữu') + '</div>';
            } else {
                priceHtml = '<div class="pet-price">' + dc.price.toLocaleString('vi-VN') + ' ' + ICON_RUBY_HTML + '</div>';
            }

            var btnHtml = '';
            if (isActive) {
                btnHtml = '<button class="pet-action-btn btn-equip" data-decor-toggle="' + dc.id + '">Ẩn đi</button>';
            } else if (isOwned) {
                btnHtml = '<button class="pet-action-btn btn-equip" data-decor-toggle="' + dc.id + '">Sử dụng</button>';
            } else {
                btnHtml = '<button class="pet-action-btn btn-buy" data-decor-buy="' + dc.id + '">Mua</button>';
            }

            html += '<div class="' + cardCls + '">' +
                '<div class="camp-decor-shop-thumb">' +
                    '<img src="' + dc.img + '" alt="' + dc.name + '" class="camp-decor-shop-img">' +
                '</div>' +
                '<div class="pet-name">' + dc.name + '</div>' +
                priceHtml +
                btnHtml +
            '</div>';
        });

        decorGridContainer.innerHTML = html;
        enhanceAll3sButtons(decorGridContainer);

        decorGridContainer.querySelectorAll('[data-decor-buy]').forEach(function (btn) {
            btn.onclick = function () {
                var decorId = btn.getAttribute('data-decor-buy');
                var dc = CAMP_DECORS.find(function (x) { return x.id === decorId; });
                if (!dc) return;
                var currentGems = (typeof playerGems !== 'undefined') ? playerGems : (SAVE.gems || 0);
                if (currentGems < dc.price) {
                    if (typeof playSound === 'function') playSound('error');
                    showToast('Chưa đủ Kim Cương để mua ' + dc.name + '!');
                    return;
                }
                if (typeof playerGems !== 'undefined') {
                    playerGems -= dc.price;
                    SAVE.gems = playerGems;
                } else {
                    SAVE.gems = Math.max(0, (SAVE.gems || 0) - dc.price);
                }
                if (!SAVE.ownedDecors.includes(decorId)) SAVE.ownedDecors.push(decorId);
                if (dc.exclusiveGroup) {
                    CAMP_DECORS.forEach(function (other) {
                        if (other.id !== decorId && other.exclusiveGroup === dc.exclusiveGroup) {
                            var oIdx = SAVE.activeDecors.indexOf(other.id);
                            if (oIdx !== -1) SAVE.activeDecors.splice(oIdx, 1);
                        }
                    });
                }
                if (!SAVE.activeDecors.includes(decorId)) SAVE.activeDecors.push(decorId);
                saveGame();

                if (typeof updateUIStats === 'function') updateUIStats();
                if (typeof playSound === 'function') playSound('camp_equip');
                showToast('Đã mua và đặt ' + dc.name + ' vào khu trại!', '#2e7d32');
                window._pendingPetCelebrate = true;
                renderDecorsGrid();
                if (typeof renderMyCampScene === 'function') renderMyCampScene();
            };
        });

        decorGridContainer.querySelectorAll('[data-decor-toggle]').forEach(function (btn) {
            btn.onclick = function () {
                var decorId = btn.getAttribute('data-decor-toggle');
                var dc = CAMP_DECORS.find(function (x) { return x.id === decorId; });
                if (!dc || !SAVE.ownedDecors.includes(decorId)) return;
                if (!Array.isArray(SAVE.activeDecors)) SAVE.activeDecors = [];
                var idx = SAVE.activeDecors.indexOf(decorId);
                if (idx !== -1) {
                    SAVE.activeDecors.splice(idx, 1);
                    if (typeof playSound === 'function') playSound('tap');
                    showToast('Đã cất ' + dc.name + ' khỏi khu trại');
                } else {
                    if (dc.exclusiveGroup) {
                        CAMP_DECORS.forEach(function (other) {
                            if (other.id !== decorId && other.exclusiveGroup === dc.exclusiveGroup) {
                                var oIdx = SAVE.activeDecors.indexOf(other.id);
                                if (oIdx !== -1) SAVE.activeDecors.splice(oIdx, 1);
                            }
                        });
                    }
                    SAVE.activeDecors.push(decorId);
                    if (typeof playSound === 'function') playSound('click');
                    showToast('Đã đặt ' + dc.name + ' vào khu trại!', '#2e7d32');
                }
                saveGame();
                renderDecorsGrid();
                if (typeof renderMyCampScene === 'function') renderMyCampScene();
            };
        });
    }

    if (defaultTab === 'decor') {
        renderDecorsGrid();
    } else {
        renderPetsGrid();
    }

    var campCloseIcon = overlay.querySelector('#popup-close-icon-btn');
    if (campCloseIcon) {
        campCloseIcon.onclick = function (e) {
            if (e) e.stopPropagation();
            closeModal();
            if (onBack) onBack();
        };
    }
}

// ==========================================
// POPUP "ĐỒ CẮM TRẠI" — CỬA HÀNG & KHO DỰNG TRẠI (CHỈ SHOW 5 NHÓM TRONG items_khutrai)
// - Không còn hiển thị item thưởng từ nhiệm vụ; người chơi dùng Vàng kiếm được để mua & dựng trại.
// - Ghế (chair) bắt buộc mua 2 chiếc cùng lúc (giá = 2x đơn giá theo level).
// ==========================================
var KHUTRAI_BASE_PRICE_BY_LV = [0, 15, 30, 50, 80, 120, 180, 260, 380, 550, 800, 1150, 1600];
var KHUTRAI_SHOP_GROUPS = [
    { type: 'tent',   label: 'Lều',      title: 'Lều Trại (Lv.4 – Lv.12)' },
    { type: 'table',  label: 'Bàn',      title: 'Bàn Dã Ngoại (Lv.2 – Lv.12)' },
    { type: 'chair',  label: 'Ghế ×2',   title: 'Ghế Dã Ngoại · Bộ 2 chiếc (Lv.2 – Lv.12)' },
    { type: 'drink',  label: 'Đồ uống',  title: 'Đồ Uống Trên Bàn (Lv.5 – Lv.9)' },
    { type: 'flower', label: 'Lọ hoa',   title: 'Lọ Hoa Trên Bàn (Lv.5 – Lv.8)' },
    { type: 'stove',  label: 'Bếp',      title: 'Bếp & Lửa Trại (Lv.4 – Lv.6)' },
    { type: 'lamp',   label: 'Đèn',      title: 'Đèn Bão (Lv.6 – Lv.12)' }
];

function getKhutraiItemLevel(itemId) {
    var parts = String(itemId || '').split('_lv');
    return parseInt(parts[1], 10) || 1;
}

// Bảng giá Vàng dựng & nâng cấp Trại (Vòng 1 tối ưu nhanh để dựng đủ Bàn -> Ghế -> Lều -> Bếp; Lều Lv.5+ = 2x Bàn, Ghế đôi = 1.2x Bàn)
// Cấp số nhân ×2 chuẩn Merge-2 cho mỗi cấp vật phẩm (Lv.2 -> Lv.12):
// Bàn / Bếp / Đèn: Thẻ = 10 × 2^(lv-2), Vàng = 200 × 2^(lv-2)
// Ghế đôi (= 1.2× Bàn): Thẻ = 12 × 2^(lv-2), Vàng = 240 × 2^(lv-2)
// Lều (= 2× Bàn): Thẻ = 20 × 2^(lv-2), Vàng = 400 × 2^(lv-2) (tỷ lệ cố định 1 Thẻ : 20 Vàng toàn bộ 41 món!)
var KHUTRAI_UPGRADE_PRICE_TABLE = [0, 0, 200, 400, 800, 1600, 3200, 6400, 12800, 25600, 51200, 102400, 204800];
var KHUTRAI_CHAIR_PAIR_PRICE_TABLE = [0, 0, 240, 480, 960, 1920, 3840, 7680, 15360, 30720, 61440, 122880, 245760];
var KHUTRAI_CARD_COST_TABLE = [0, 0, 10, 20, 40, 80, 160, 320, 640, 1280, 2560, 5120, 10240];

// Hệ số tăng quà tặng (Vàng & Thẻ) theo cấp bàn chơi — cấp số nhân 1.072^(lv-1) bám sát độ khó ×2 kiểu Merge-2 qua 60 màn
function getCampEconomyScale(lvOverride) {
    var lv = 1;
    if (typeof lvOverride === 'number' && isFinite(lvOverride) && lvOverride >= 1) {
        lv = Math.floor(lvOverride);
    } else if (typeof SAVE !== 'undefined' && SAVE && SAVE.mahjong) {
        lv = Math.max(1, SAVE.mahjong.level || 1, (SAVE.mahjong.highestCleared || 0) + 1);
    }
    return Math.pow(1.072, Math.min(79, Math.max(0, lv - 1)));
}
window.getCampEconomyScale = getCampEconomyScale;

// Chuỗi nhiệm vụ tuyến tính 50 vật phẩm Chương 1: Bàn -> Ghế -> Đồ uống -> Lều -> Bếp -> Lọ hoa, xen kẽ Đèn (từ vòng 3).
var CAMP_QUEST_SEQUENCE = [
    // Vòng 1: Dựng đủ bộ cốt lõi + đặt Đồ uống & Lọ hoa đầu tiên lên bàn
    'ban_lv2', 'ghe_lv2', 'cafe_lv5', 'trai_lv4', 'bep_lv4', 'hoa_lv5',
    // Vòng 2: Nâng cấp toàn bộ + nâng cấp Đồ uống & Lọ hoa
    'ban_lv3', 'ghe_lv3', 'cafe_lv6', 'trai_lv5', 'bep_lv5', 'hoa_lv6',
    // Vòng 3: Lửa Trại Rực Hồng, Đèn Bão & Đồ uống/Hoa cấp 7
    'ban_lv4', 'ghe_lv4', 'cafe_lv7', 'trai_lv6', 'bep_lv6', 'congcu_lv6', 'hoa_lv7',
    // Vòng 4: Nâng cấp Bạc Xỉu & Bình Hoa Dã Ngoại
    'ban_lv5', 'ghe_lv5', 'cafe_lv8', 'trai_lv7', 'congcu_lv7', 'hoa_lv8',
    // Vòng 5: Trà Trái Cây Nhiệt Đới
    'ban_lv6', 'ghe_lv6', 'cafe_lv9', 'trai_lv8', 'congcu_lv8',
    // Vòng 6 -> 9: Luân phiên Bàn -> Ghế -> Lều -> Đèn tới Lv.12 Lều & Đèn
    'ban_lv7', 'ghe_lv7', 'trai_lv9', 'congcu_lv9',
    'ban_lv8', 'ghe_lv8', 'trai_lv10', 'congcu_lv10',
    'ban_lv9', 'ghe_lv9', 'trai_lv11', 'congcu_lv11',
    'ban_lv10', 'ghe_lv10', 'trai_lv12', 'congcu_lv12',
    // Vòng 10 -> 11: Hoàn thiện Bàn & Ghế Lv.11 - Lv.12
    'ban_lv11', 'ghe_lv11',
    'ban_lv12', 'ghe_lv12'
];
window.CAMP_QUEST_SEQUENCE = CAMP_QUEST_SEQUENCE;

function getKhutraiCardCost(itemId) {
    var cfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[itemId] : null;
    if (!cfg) return 10;
    var lv = Math.max(2, Math.min(12, getKhutraiItemLevel(itemId)));
    if (cfg.type === 'drink' || cfg.type === 'flower') {
        // Đồ uống (Lv.5..9) & Lọ hoa (Lv.5..8): khởi điểm 15 Thẻ rồi nhân ×2 mỗi cấp (15 -> 30 -> 60 -> 120 -> 240)
        return 15 * Math.pow(2, Math.max(0, lv - 5));
    }
    var pow = Math.pow(2, lv - 2);
    if (cfg.type === 'tent') return 20 * pow;  // Lều = 2× Bàn (Lv.4=80 -> Lv.12=20.480)
    if (cfg.type === 'chair') return 12 * pow; // Ghế đôi = 1.2× Bàn (Lv.2=12 -> Lv.12=12.288)
    return 10 * pow;                           // Bàn / Bếp / Đèn (Lv.2=10 -> Lv.12=10.240)
}
window.getKhutraiCardCost = getKhutraiCardCost;

function getKhutraiPurchasePrice(itemId) {
    var cfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[itemId] : null;
    if (!cfg) return 0;
    // Giá Vàng tăng chính xác ×2 mỗi cấp vật phẩm (tỷ lệ cố định 20 Vàng / Thẻ)
    return getKhutraiCardCost(itemId) * 20;
}

function getLivePlayerCoins() {
    if (typeof playerCoins === 'number' && isFinite(playerCoins)) return Math.max(0, Math.floor(playerCoins));
    if (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.coins === 'number' && isFinite(SAVE.coins)) return Math.max(0, Math.floor(SAVE.coins));
    return 0;
}

function getLivePlayerCards() {
    if (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.cards === 'number' && isFinite(SAVE.cards)) {
        return Math.max(0, Math.floor(SAVE.cards));
    }
    return 0;
}
window.getLivePlayerCards = getLivePlayerCards;

function isKhutraiItemQuestCompleted(itemId) {
    if (!SAVE || !itemId) return false;
    if (isKhutraiItemOwned(itemId)) return true;
    return !!(SAVE.itemCompletedCounts && typeof SAVE.itemCompletedCounts[itemId] === 'number' && SAVE.itemCompletedCounts[itemId] > 0);
}

// Danh sách vật phẩm vừa đủ Thẻ và đang chờ diễn hoạt ảnh nâng cấp / xuất hiện khi người chơi nhấn vào nút Trại
function getPendingRevealCampItems() {
    if (typeof SAVE === 'undefined' || !SAVE || !Array.isArray(SAVE.campPendingReveal) || typeof KHUTRAI_ITEMS === 'undefined') {
        return [];
    }
    var out = [];
    SAVE.campPendingReveal.forEach(function (id) {
        if (id && KHUTRAI_ITEMS[id] && out.indexOf(id) === -1) out.push(id);
    });
    return out;
}
window.getPendingRevealCampItems = getPendingRevealCampItems;

function queuePendingRevealItem(itemId) {
    if (typeof SAVE === 'undefined' || !SAVE || !itemId || typeof KHUTRAI_ITEMS === 'undefined' || !KHUTRAI_ITEMS[itemId]) return;
    if (!Array.isArray(SAVE.campPendingReveal)) SAVE.campPendingReveal = [];
    var newType = KHUTRAI_ITEMS[itemId].type;
    var newLv = getKhutraiItemLevel(itemId);
    // Nếu đã có món cùng nhóm đang chờ diễn anim ở cấp thấp hơn -> thay bằng cấp cao nhất mới mở
    var replaced = false;
    for (var i = 0; i < SAVE.campPendingReveal.length; i++) {
        var curId = SAVE.campPendingReveal[i];
        var curCfg = KHUTRAI_ITEMS[curId];
        if (curCfg && curCfg.type === newType) {
            if (newLv >= getKhutraiItemLevel(curId)) {
                SAVE.campPendingReveal[i] = itemId;
            }
            replaced = true;
            break;
        }
    }
    if (!replaced && SAVE.campPendingReveal.indexOf(itemId) === -1) {
        SAVE.campPendingReveal.push(itemId);
    }
}

function removePendingRevealItem(itemId) {
    if (typeof SAVE === 'undefined' || !SAVE || !Array.isArray(SAVE.campPendingReveal)) return;
    SAVE.campPendingReveal = SAVE.campPendingReveal.filter(function (id) { return id !== itemId; });
}

function updateMahjongCampRevealBadge(overrideCount, withPop) {
    var badge = document.getElementById('mj-mycamp-reveal-badge');
    var campBtn = document.getElementById('btn-my-camp');
    var count = (typeof overrideCount === 'number') ? overrideCount : getPendingRevealCampItems().length;
    if (badge) {
        if (count > 0) {
            badge.textContent = count > 99 ? '99+' : String(count);
            badge.style.display = 'inline-flex';
            if (withPop) {
                badge.classList.remove('is-pop');
                void badge.offsetWidth;
                badge.classList.add('is-pop');
            }
        } else {
            badge.style.display = 'none';
            badge.classList.remove('is-pop');
        }
    }
    if (withPop && count > 0 && campBtn) {
        campBtn.classList.remove('is-item-catch');
        void campBtn.offsetWidth;
        campBtn.classList.add('is-item-catch');
        setTimeout(function () { if (campBtn) campBtn.classList.remove('is-item-catch'); }, 400);
    }
}
window.updateMahjongCampRevealBadge = updateMahjongCampRevealBadge;

// Vật phẩm khi đủ Thẻ sẽ tự động chờ diễn hoạt ảnh xuất hiện/nâng cấp ở Trại (không còn bước mua bằng Vàng)
function getCompletedUnequippedCampItems() {
    return [];
}
window.getCompletedUnequippedCampItems = getCompletedUnequippedCampItems;

// Vật phẩm tiếp theo trong chuỗi mà người chơi đang gom THẺ để mở khóa
function getNextUncompletedCampQuestId() {
    if (typeof SAVE === 'undefined' || !SAVE || typeof KHUTRAI_ITEMS === 'undefined') return null;
    for (var i = 0; i < CAMP_QUEST_SEQUENCE.length; i++) {
        var id = CAMP_QUEST_SEQUENCE[i];
        if (!KHUTRAI_ITEMS[id]) continue;
        if (!isKhutraiItemQuestCompleted(id)) return id;
    }
    return null;
}
window.getNextUncompletedCampQuestId = getNextUncompletedCampQuestId;

var _campQuestAnimQueue = [];
var _campQuestAnimRunning = false;
var _campQuestAnimTimers = [];
var _campQuestAnimRafs = [];

function clearCampQuestAnimTimers() {
    while (_campQuestAnimTimers.length > 0) {
        clearTimeout(_campQuestAnimTimers.pop());
    }
    while (_campQuestAnimRafs.length > 0) {
        cancelAnimationFrame(_campQuestAnimRafs.pop());
    }
}

function flushCampQuestAnimQueue() {
    clearCampQuestAnimTimers();
    _campQuestAnimQueue = [];
    _campQuestAnimRunning = false;
    document.querySelectorAll('.mj-qp-fly-clone').forEach(function (el) {
        if (el && el.parentNode) el.parentNode.removeChild(el);
    });
    var barEl = document.getElementById('mj-quest-progress-bar');
    if (barEl) {
        barEl.classList.remove('is-ready-flash', 'is-item-exiting', 'is-item-entering', 'is-gain-pulse');
    }
    updateCampQuestProgressUI();
}
window.flushCampQuestAnimQueue = flushCampQuestAnimQueue;

var BONUS_CARD_CHEST_BASE_COST = 150;
var BONUS_CARD_CHEST_GEMS = 8;

function getBonusCardChestCost() {
    var scale = getCampEconomyScale();
    return Math.max(150, Math.round((BONUS_CARD_CHEST_BASE_COST * scale) / 50) * 50);
}

function getCurrentCampQuestState() {
    var readyItems = getCompletedUnequippedCampItems();
    var nextId = getNextUncompletedCampQuestId();
    var activeItem = null;
    var progress = 0;
    var target = 0;
    var pct = 100;
    var allDone = !nextId;

    if (nextId && typeof KHUTRAI_ITEMS !== 'undefined' && KHUTRAI_ITEMS[nextId]) {
        var cfg = KHUTRAI_ITEMS[nextId];
        target = Math.max(1, getKhutraiCardCost(nextId));
        // Thanh tiến trình trong màn chơi hiển thị trực tiếp số THẺ hiện có / số Thẻ cần để mở khóa vật phẩm!
        progress = getLivePlayerCards();
        pct = Math.max(0, Math.min(100, Math.round((Math.min(progress, target) / target) * 100)));
        activeItem = {
            id: nextId,
            name: cfg.name,
            path: cfg.path,
            type: cfg.type,
            level: getKhutraiItemLevel(nextId),
            cardCost: target,
            price: getKhutraiPurchasePrice(nextId)
        };
    } else {
        // Sau khi mở hết 41/41 món: chuyển sang Rương Thẻ Thưởng vô tận (tự co giãn mốc Thẻ theo cấp màn -> +8 KC + 1 Gợi ý + 1 Xáo thẻ)
        target = getBonusCardChestCost();
        progress = getLivePlayerCards();
        pct = Math.max(0, Math.min(100, Math.round((Math.min(progress, target) / target) * 100)));
        activeItem = {
            id: '_bonus_card_chest',
            name: 'Rương Thẻ Thưởng',
            path: 'assets/images_webp/ui/icon_ruongdong.webp',
            type: 'chest',
            level: 12,
            cardCost: target,
            price: 0,
            isBonusChest: true
        };
    }

    return {
        activeItem: activeItem,
        progress: progress,
        target: target,
        pct: pct,
        readyItems: readyItems,
        readyCount: readyItems.length,
        justCompletedItem: null,
        allDone: allDone
    };
}
window.getCurrentCampQuestState = getCurrentCampQuestState;

function syncCampQuestBadgesOnly(overrideCount, withCampPop) {
    var decorBadge = document.getElementById('mycamp-decor-badge');
    if (decorBadge) {
        decorBadge.style.display = 'none';
    }
    var pendingCount = (typeof overrideCount === 'number') ? overrideCount : getPendingRevealCampItems().length;
    updateMahjongCampRevealBadge(pendingCount, !!withCampPop);

    // Thanh tiến trình trong màn chơi KHÔNG hiện chấm đỏ hay trạng thái active khi vật phẩm đang tích thẻ chưa đầy
    var readyBadge = document.getElementById('mj-qp-ready-badge');
    if (readyBadge) {
        readyBadge.style.display = 'none';
    }
    var barEl = document.getElementById('mj-quest-progress-bar');
    if (barEl) {
        barEl.classList.remove('has-ready-items');
    }
}

function updateCampQuestProgressUI(opts) {
    opts = opts || {};
    var st = getCurrentCampQuestState();

    // Nếu đang chạy chuỗi hiệu ứng bay ra ngoài thì không ghi đè giữa chừng (chỉ cập nhật ngoài Home nếu cần)
    if (_campQuestAnimRunning && !opts.forceDuringAnim) {
        return;
    }

    // 1. Cập nhật chấm đỏ báo hiệu trên nút Về Trại khi có vật phẩm mới chờ diễn anim nâng cấp
    syncCampQuestBadgesOnly();

    // 2. Cập nhật Thanh Tiến Trình vật phẩm góc trên-trái màn Gameplay Mahjong
    var barEl = document.getElementById('mj-quest-progress-bar');
    if (!barEl) return;
    var iconEl = document.getElementById('mj-qp-icon');
    var nameEl = document.getElementById('mj-qp-name');
    var numsEl = document.getElementById('mj-qp-nums');
    var fillEl = document.getElementById('mj-qp-fill');

    var displayItem = st.activeItem;
    barEl.classList.remove('is-ready-flash');
    barEl.classList.toggle('is-all-done', false);

    if (displayItem) {
        if (iconEl && iconEl.getAttribute('src') !== displayItem.path) iconEl.src = displayItem.path;
        if (nameEl) nameEl.textContent = displayItem.name;
        if (numsEl) numsEl.textContent = st.progress.toLocaleString('vi-VN') + '/' + st.target.toLocaleString('vi-VN');
        if (fillEl) {
            fillEl.style.width = st.pct + '%';
            fillEl.classList.toggle('is-empty', st.progress <= 0);
        }
    }

    if (opts.pulse) {
        barEl.classList.remove('is-gain-pulse');
        void barEl.offsetWidth;
        barEl.classList.add('is-gain-pulse');
    }
    if (opts.enterAnim) {
        barEl.classList.remove('is-item-entering');
        void barEl.offsetWidth;
        barEl.classList.add('is-item-entering');
        var enterTid = setTimeout(function () {
            barEl.classList.remove('is-item-entering');
        }, 320);
        _campQuestAnimTimers.push(enterTid);
    }
}
window.updateCampQuestProgressUI = updateCampQuestProgressUI;

// Tự động sở hữu vật phẩm khi đủ THẺ & xếp vào hàng chờ diễn anim xuất hiện/nâng cấp khi người chơi nhấn vào nút Trại!
function autoUnlockCampQuestItemByCards(itemId) {
    var cfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[itemId] : null;
    if (!cfg || !SAVE) return null;
    if (isKhutraiItemQuestCompleted(itemId)) return null;

    var cardCost = Math.max(1, getKhutraiCardCost(itemId));
    var curCards = getLivePlayerCards();
    if (curCards < cardCost) return null;

    var newCards = Math.max(0, curCards - cardCost);
    SAVE.cards = newCards;

    if (!SAVE.itemCompletedCounts || typeof SAVE.itemCompletedCounts !== 'object') SAVE.itemCompletedCounts = {};
    if (!Array.isArray(SAVE.allHistoricalOrderedItems)) SAVE.allHistoricalOrderedItems = [];
    if (!Array.isArray(SAVE.campItems)) SAVE.campItems = [];

    SAVE.itemCompletedCounts[itemId] = 1;
    if (SAVE.allHistoricalOrderedItems.indexOf(itemId) === -1) {
        SAVE.allHistoricalOrderedItems.push(itemId);
    }

    var lv = getKhutraiItemLevel(itemId);
    var existingCount = getOwnedKhutraiEntries(itemId).length;
    var needToAdd = (cfg.type === 'chair') ? Math.max(0, 2 - existingCount) : Math.max(0, 1 - existingCount);
    var baseTs = Date.now();
    for (var i = 0; i < needToAdd; i++) {
        var entry = {
            uid: 'camp_' + baseTs + '_' + i + '_' + Math.random().toString(36).substr(2, 6),
            id: itemId,
            level: lv,
            name: cfg.name,
            fromLevel: lv,
            addedAt: baseTs - ((Math.max(1, needToAdd) - 1 - i) * 2000)
        };
        SAVE.campItems.push(entry);
    }

    // Chưa thay vội ngoài nền: xếp vào hàng chờ để hiện chấm đỏ ở nút Trại & diễn anim NPC chạy lại + nâng cấp khi vào Trại!
    queuePendingRevealItem(itemId);

    return {
        id: itemId,
        name: cfg.name,
        path: cfg.path,
        type: cfg.type,
        level: lv,
        cardCost: cardCost,
        price: 0,
        remainingCards: newCards,
        badgeAfter: getPendingRevealCampItems().length
    };
}

// Hiệu ứng vật phẩm vừa hoàn thành bay theo đường cong từ thanh nhiệm vụ sang nút Về Trại / Đồ Cắm Trại
function spawnCampQuestFlyOutAnim(itemEv, startEl, targetEl, onLand) {
    if (!itemEv || !itemEv.path) {
        if (typeof onLand === 'function') onLand();
        return;
    }
    var sRect = (startEl && startEl.getBoundingClientRect().width > 0)
        ? startEl.getBoundingClientRect()
        : { left: 24, top: 24, width: 46, height: 46 };
    var rawTRect = targetEl ? targetEl.getBoundingClientRect() : null;
    var tRect = (rawTRect && (rawTRect.width > 0 || rawTRect.height > 0))
        ? rawTRect
        : { left: window.innerWidth - 76, top: window.innerHeight - 80, width: 64, height: 64 };

    var sx = sRect.left + sRect.width * 0.5;
    var sy = sRect.top + sRect.height * 0.5;
    var tx = tRect.left + tRect.width * 0.5;
    var ty = tRect.top + tRect.height * 0.5;
    // Điểm uốn Bezier lượn đẹp qua giữa màn hình rồi đáp gọn vào nút Về Trại / Đồ Cắm Trại
    var cx = sx + (tx - sx) * 0.62;
    var cy = Math.max(46, sy + (ty - sy) * 0.22);

    var flyEl = document.createElement('div');
    flyEl.className = 'mj-qp-fly-clone';
    flyEl.innerHTML = '<img src="' + itemEv.path + '" alt="' + itemEv.name + '">';
    flyEl.style.left = sx + 'px';
    flyEl.style.top = sy + 'px';
    document.body.appendChild(flyEl);

    var duration = 500;
    var startTs = performance.now();
    var landed = false;

    function finishLand() {
        if (landed) return;
        landed = true;
        if (flyEl.parentNode) flyEl.parentNode.removeChild(flyEl);
        if (targetEl) {
            targetEl.classList.remove('mj-camp-btn-receive');
            void targetEl.offsetWidth;
            targetEl.classList.add('mj-camp-btn-receive');
            var bTid = setTimeout(function () {
                targetEl.classList.remove('mj-camp-btn-receive');
            }, 380);
            _campQuestAnimTimers.push(bTid);
            if (typeof triggerParticleBurst === 'function') {
                triggerParticleBurst(targetEl, ['#ffd54f', '#fff59d', '#76d437', '#ffffff']);
            }
        }
        if (typeof onLand === 'function') onLand();
    }

    // Bảo hiểm nếu tab bị nền hóa hoặc rAF chậm -> vẫn chắc chắn đáp vào nút Trại và bật chấm đỏ
    var landGuardTid = setTimeout(finishLand, duration + 180);
    _campQuestAnimTimers.push(landGuardTid);

    function step(now) {
        if (landed) return;
        var t = Math.min(1, Math.max(0, (now - startTs) / duration));
        // Ease in-out cubic
        var e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        var inv = 1 - e;
        var x = inv * inv * sx + 2 * inv * e * cx + e * e * tx;
        var y = inv * inv * sy + 2 * inv * e * cy + e * e * ty;
        var scale = t < 0.28 ? (1 + (t / 0.28) * 0.34) : (1.34 - ((t - 0.28) / 0.72) * 0.78);
        var rot = Math.sin(t * Math.PI) * (tx > sx ? 14 : -14);

        flyEl.style.left = x + 'px';
        flyEl.style.top = y + 'px';
        flyEl.style.transform = 'translate(-50%, -50%) scale(' + scale.toFixed(3) + ') rotate(' + rot.toFixed(1) + 'deg)';
        flyEl.style.opacity = t > 0.86 ? String(Math.max(0, (1 - t) / 0.14)) : '1';

        if (t < 1) {
            _campQuestAnimRafs.push(requestAnimationFrame(step));
        } else {
            clearTimeout(landGuardTid);
            finishLand();
        }
    }
    _campQuestAnimRafs.push(requestAnimationFrame(step));
}

function runCampQuestAnimQueue(isCascadeStep) {
    var barEl = document.getElementById('mj-quest-progress-bar');
    if (!_campQuestAnimQueue.length || !barEl || !document.body.classList.contains('is-mahjong-active')) {
        _campQuestAnimRunning = false;
        if (barEl) barEl.classList.remove('is-ready-flash', 'is-item-exiting', 'is-item-entering');
        updateCampQuestProgressUI({ enterAnim: !!isCascadeStep, forceDuringAnim: true });
        return;
    }

    _campQuestAnimRunning = true;
    var ev = _campQuestAnimQueue.shift();
    var iconBox = barEl.querySelector('.mj-qp-icon-box');
    var iconEl = document.getElementById('mj-qp-icon');
    var nameEl = document.getElementById('mj-qp-name');
    var numsEl = document.getElementById('mj-qp-nums');
    var fillEl = document.getElementById('mj-qp-fill');
    var targetBtn = document.getElementById('btn-my-camp') || document.getElementById('btn-mycamp-decor');

    // Bước 1: Hiện món đồ đầy 100% xanh lá (nếu là món kế tiếp nối chuỗi -> trượt vào rồi đầy ngay!)
    barEl.classList.remove('is-item-exiting', 'is-item-entering', 'is-all-done');
    barEl.classList.add('is-ready-flash');
    if (iconEl) iconEl.src = ev.path;
    if (nameEl) nameEl.textContent = ev.name;
    var showTarget = ev.cardCost || ev.price || 1;
    if (numsEl) numsEl.textContent = showTarget.toLocaleString('vi-VN') + '/' + showTarget.toLocaleString('vi-VN');
    if (fillEl) {
        fillEl.classList.remove('is-empty');
        fillEl.style.width = '100%';
    }
    if (isCascadeStep) {
        void barEl.offsetWidth;
        barEl.classList.add('is-item-entering');
    } else {
        barEl.classList.remove('is-gain-pulse');
        void barEl.offsetWidth;
        barEl.classList.add('is-gain-pulse');
    }

    // Bước 2: Sau 340ms (đủ mắt thấy món vừa đầy), cho món biến mất khỏi thanh & bay vèo sang nút Về Trại / Đồ Cắm Trại
    var holdMs = isCascadeStep ? 380 : 300;
    var t1 = setTimeout(function () {
        if (!document.body.classList.contains('is-mahjong-active')) {
            flushCampQuestAnimQueue();
            return;
        }
        barEl.classList.remove('is-item-entering');
        barEl.classList.add('is-item-exiting');
        if (typeof playSound === 'function') playSound('item_fly_home');

        spawnCampQuestFlyOutAnim(ev, iconBox || barEl, targetBtn, function () {
            syncCampQuestBadgesOnly(ev.badgeAfter, true);
            barEl.classList.remove('is-item-exiting', 'is-ready-flash');

            // Bước 3: Nếu còn món tiếp theo cũng vừa đầy luôn -> nối chuỗi bay tiếp; ngược lại xếp món kế tiếp vào!
            if (_campQuestAnimQueue.length > 0) {
                var t2 = setTimeout(function () {
                    runCampQuestAnimQueue(true);
                }, 90);
                _campQuestAnimTimers.push(t2);
            } else {
                _campQuestAnimRunning = false;
                updateCampQuestProgressUI({ enterAnim: true, forceDuringAnim: true });
            }
        });
    }, holdMs);
    _campQuestAnimTimers.push(t1);
}

// Cộng THẺ kiếm được ở màn chơi & tự động mở khóa vật phẩm vào Đồ Cắm Trại khi đủ mốc Thẻ (hỗ trợ bay nối chuỗi!)
function advanceCampQuestCards(addCards, opts) {
    opts = opts || {};
    if (typeof SAVE === 'undefined' || !SAVE) return [];
    var delta = Math.floor(addCards || 0);
    if (delta > 0) {
        SAVE.cards = getLivePlayerCards() + delta;
    }

    var newlyUnlocked = [];
    var bonusChestsOpened = 0;
    var nextId = getNextUncompletedCampQuestId();
    while (nextId) {
        var reqCards = Math.max(1, getKhutraiCardCost(nextId));
        if (getLivePlayerCards() >= reqCards) {
            var unlocked = autoUnlockCampQuestItemByCards(nextId);
            if (!unlocked) break;
            newlyUnlocked.push(unlocked);
            nextId = getNextUncompletedCampQuestId();
        } else {
            break;
        }
    }

    // Sau khi đã mở hết 41/41 vật phẩm: cứ đủ mốc Thẻ tự động mở Rương Thẻ Thưởng (+8 KC + 1 Gợi ý + 1 Xáo thẻ)!
    if (!nextId) {
        var chestCost = getBonusCardChestCost();
        while (getLivePlayerCards() >= chestCost) {
            SAVE.cards = Math.max(0, getLivePlayerCards() - chestCost);
            if (typeof playerGems !== 'undefined') {
                playerGems = (playerGems || 0) + BONUS_CARD_CHEST_GEMS;
                SAVE.gems = playerGems;
            } else {
                SAVE.gems = (SAVE.gems || 0) + BONUS_CARD_CHEST_GEMS;
            }
            if (!SAVE.mahjong) SAVE.mahjong = { level: 1, highestCleared: 0, boosters: { undo: 3, shuffle: 3, hint: 3 } };
            if (!SAVE.mahjong.boosters) SAVE.mahjong.boosters = { undo: 3, shuffle: 3, hint: 3 };
            SAVE.mahjong.boosters.hint = (SAVE.mahjong.boosters.hint || 0) + 1;
            SAVE.mahjong.boosters.shuffle = (SAVE.mahjong.boosters.shuffle || 0) + 1;
            bonusChestsOpened++;
            newlyUnlocked.push({
                id: '_bonus_card_chest',
                name: 'Rương Thẻ Thưởng',
                path: 'assets/images_webp/ui/icon_ruongdong.webp',
                type: 'chest',
                cardCost: chestCost,
                price: 0,
                remainingCards: SAVE.cards,
                badgeAfter: getCompletedUnequippedCampItems().length,
                isBonusChest: true
            });
        }
        if (bonusChestsOpened > 0) {
            if (typeof updateUIStats === 'function') updateUIStats();
            if (typeof showToast === 'function') {
                var totalBonusGems = bonusChestsOpened * BONUS_CARD_CHEST_GEMS;
                showToast('Mở Rương Thẻ Thưởng: +' + totalBonusGems + ' Kim Cương, +' + bonusChestsOpened + ' Gợi ý & Xáo thẻ!');
            }
            if (typeof playSound === 'function') playSound('win');
        }
    }

    if (newlyUnlocked.length > 0) {
        if (typeof saveGame === 'function') saveGame();
        if (typeof updateUIStats === 'function') updateUIStats();
        if (typeof window.updateMyCampNotifyBadge === 'function') window.updateMyCampNotifyBadge();

        var isMahjongScreen = document.body.classList.contains('is-mahjong-active');
        var hasBlockingModal = !!document.getElementById('modal-overlay');

        if (!opts.silentFly && isMahjongScreen && !hasBlockingModal) {
            newlyUnlocked.forEach(function (ev) { _campQuestAnimQueue.push(ev); });
            if (!_campQuestAnimRunning) {
                var startDelay = Math.max(0, Math.floor(opts.delayFlyOutMs || 0));
                if (startDelay > 0) {
                    _campQuestAnimRunning = true;
                    var dTid = setTimeout(function () {
                        runCampQuestAnimQueue(false);
                    }, startDelay);
                    _campQuestAnimTimers.push(dTid);
                } else {
                    runCampQuestAnimQueue(false);
                }
            }
        } else if (!opts.silentFly && !isMahjongScreen && !hasBlockingModal) {
            updateCampQuestProgressUI();
            if (typeof schedulePendingCampRevealSequence === 'function') {
                schedulePendingCampRevealSequence(180);
            }
        } else {
            syncCampQuestBadgesOnly(undefined, isMahjongScreen);
            updateCampQuestProgressUI();
            if (!isMahjongScreen && !hasBlockingModal && typeof schedulePendingCampRevealSequence === 'function') {
                schedulePendingCampRevealSequence(220);
            }
        }
        return newlyUnlocked.map(function (b) { return b.id; });
    }

    if (delta > 0) {
        if (typeof saveGame === 'function') saveGame();
        if (typeof updateUIStats === 'function') updateUIStats();
    }
    if (!_campQuestAnimRunning && !opts.deferPulse) {
        updateCampQuestProgressUI({ pulse: (delta > 0) });
    }
    return [];
}
window.advanceCampQuestCards = advanceCampQuestCards;
window.checkAndAutoCompleteCampQuests = function (opts) {
    return advanceCampQuestCards(0, opts || {});
};

function rollbackCampQuestCards(subCards) {
    if (typeof SAVE === 'undefined' || !SAVE) return;
    var sub = Math.floor(subCards || 0);
    if (sub > 0) {
        SAVE.cards = Math.max(0, getLivePlayerCards() - sub);
    }
    if (!_campQuestAnimRunning) {
        updateCampQuestProgressUI();
    }
}
window.rollbackCampQuestCards = rollbackCampQuestCards;

// Giữ wrapper an toàn cho các nguồn thưởng Vàng ngoài màn chơi (Vàng chỉ dùng mua đồ trong Đồ Cắm Trại, không cộng Thẻ)
function advanceCampQuestGold() {
    if (typeof window.updateMyCampNotifyBadge === 'function') window.updateMyCampNotifyBadge();
    if (!_campQuestAnimRunning) updateCampQuestProgressUI();
    return [];
}
window.advanceCampQuestGold = advanceCampQuestGold;
window.rollbackCampQuestGold = function () {
    if (!_campQuestAnimRunning) updateCampQuestProgressUI();
};

function onClickCampQuestProgressBar() {
    var st = getCurrentCampQuestState();
    if (typeof playSound === 'function') playSound('click');

    // Khi đã có ít nhất 1 vật phẩm đã tự mua chờ trang bị -> về Trại & mở thẳng mục Đồ cắm trại!
    if (st.readyCount > 0) {
        var focusId = st.readyItems[0] || null;
        flushCampQuestAnimQueue();
        if (typeof openMyCamp === 'function') {
            openMyCamp({
                onSwapped: function () {
                    setTimeout(function () {
                        openCampItemsModal(null, focusId);
                    }, 340);
                }
            });
        } else {
            openCampItemsModal(null, focusId);
        }
        return;
    }

    updateCampQuestProgressUI({ pulse: true });
}
window.onClickCampQuestProgressBar = onClickCampQuestProgressBar;

// Tính cấp độ cao nhất đã sở hữu của từng nhóm đồ trên Trại (phục vụ scale thưởng vuốt ve)
function getCampHighestOwnedLevel(type) {
    if (typeof SAVE === 'undefined' || !SAVE || !Array.isArray(SAVE.campItems)) return 0;
    var maxLv = 0;
    SAVE.campItems.forEach(function (entry) {
        if (!entry || !entry.id || typeof KHUTRAI_ITEMS === 'undefined' || !KHUTRAI_ITEMS[entry.id]) return;
        if (KHUTRAI_ITEMS[entry.id].type === type) {
            var lv = getKhutraiItemLevel(entry.id);
            if (lv > maxLv) maxLv = lv;
        }
    });
    return maxLv;
}

function getCampAverageMainLevel() {
    var sum = getCampHighestOwnedLevel('tent') + getCampHighestOwnedLevel('table') + getCampHighestOwnedLevel('chair');
    return sum / 3;
}

function getKhutraiCatalogList(filterType) {
    if (typeof KHUTRAI_ITEMS === 'undefined' || !KHUTRAI_ITEMS) return [];
    var list = [];
    KHUTRAI_SHOP_GROUPS.forEach(function (grp) {
        if (filterType && filterType !== 'all' && grp.type !== filterType) return;
        var itemsInGrp = Object.keys(KHUTRAI_ITEMS).filter(function (id) {
            return KHUTRAI_ITEMS[id] && KHUTRAI_ITEMS[id].type === grp.type && getKhutraiItemLevel(id) >= 2;
        }).sort(function (a, b) {
            return getKhutraiItemLevel(a) - getKhutraiItemLevel(b);
        });
        list.push({ group: grp, itemIds: itemsInGrp });
    });
    return list;
}

function getOwnedKhutraiEntries(itemId) {
    if (!SAVE || !Array.isArray(SAVE.campItems)) return [];
    return SAVE.campItems.filter(function (it) { return it && it.id === itemId; });
}

function isKhutraiItemOwned(itemId) {
    var cfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[itemId] : null;
    if (!cfg) return false;
    var entries = getOwnedKhutraiEntries(itemId);
    return (cfg.type === 'chair') ? (entries.length >= 2) : (entries.length >= 1);
}

function getMaxQuestUnlockedLevelForType(type) {
    if (!SAVE || typeof KHUTRAI_ITEMS === 'undefined') return 0;
    var maxLv = 0;
    var counts = (SAVE.itemCompletedCounts && typeof SAVE.itemCompletedCounts === 'object') ? SAVE.itemCompletedCounts : null;
    Object.keys(KHUTRAI_ITEMS).forEach(function (id) {
        var cfg = KHUTRAI_ITEMS[id];
        if (!cfg || cfg.type !== type) return;
        var completed = counts && typeof counts[id] === 'number' && counts[id] > 0;
        if (completed || isKhutraiItemOwned(id)) {
            var lv = getKhutraiItemLevel(id);
            if (lv > maxLv) maxLv = lv;
        }
    });
    return maxLv;
}

function isKhutraiItemUnlockedByQuest(itemId) {
    if (!SAVE) return false;
    if (isKhutraiItemOwned(itemId)) return true;
    if (getKhutraiItemLevel(itemId) < 2) return false;
    var mapCnt = (SAVE.itemCompletedCounts && typeof SAVE.itemCompletedCounts[itemId] === 'number')
        ? SAVE.itemCompletedCounts[itemId]
        : 0;
    return mapCnt > 0;
}

function purchaseKhutraiItem(itemId) {
    var cfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[itemId] : null;
    if (!cfg || !SAVE) return { ok: false, reason: 'invalid' };
    if (!isKhutraiItemUnlockedByQuest(itemId)) return { ok: false, reason: 'locked' };
    if (isKhutraiItemOwned(itemId)) return { ok: false, reason: 'owned' };

    var price = getKhutraiPurchasePrice(itemId);
    var curCoins = (typeof playerCoins !== 'undefined') ? playerCoins : (SAVE.coins || 0);
    if (curCoins < price) return { ok: false, reason: 'no_gold', price: price };

    if (typeof playerCoins !== 'undefined') {
        playerCoins -= price;
        SAVE.coins = playerCoins;
    } else {
        SAVE.coins = curCoins - price;
    }

    if (!Array.isArray(SAVE.campItems)) SAVE.campItems = [];
    var lv = getKhutraiItemLevel(itemId);
    var existingCount = getOwnedKhutraiEntries(itemId).length;
    var needToAdd = (cfg.type === 'chair') ? Math.max(1, 2 - existingCount) : 1;
    var baseTs = Date.now();
    var addedEntries = [];

    for (var i = 0; i < needToAdd; i++) {
        var entry = {
            uid: 'camp_' + baseTs + '_' + i + '_' + Math.random().toString(36).substr(2, 6),
            id: itemId,
            level: lv,
            name: cfg.name,
            fromLevel: lv,
            // Cách nhau >1.2s để reconcileMyCampEquipped luôn giữ trọn cặp 2 chiếc ghế
            addedAt: baseTs - ((needToAdd - 1 - i) * 2000)
        };
        SAVE.campItems.push(entry);
        addedEntries.push(entry);
    }

    if (addedEntries[0]) {
        equipItemInMyCamp(addedEntries[0]);
    }
    if (typeof saveGame === 'function') saveGame();
    if (typeof updateUIStats === 'function') updateUIStats();
    return { ok: true, price: price, isChairPair: (cfg.type === 'chair') };
}

function openCampItemsModal(onClose, initialFocusId) {
    if (!SAVE.campItems || !Array.isArray(SAVE.campItems)) SAVE.campItems = [];
    if (typeof flushPendingCampRevealsImmediate === 'function' && flushPendingCampRevealsImmediate()) {
        if (typeof renderMyCampScene === 'function') renderMyCampScene();
    }
    reconcileMyCampEquipped();

    var title = (typeof I18N !== 'undefined' && I18N.t('camp.decor_modal_title')) ? I18N.t('camp.decor_modal_title') : 'ĐỒ CẮM TRẠI';
    var readyOnOpen = getCompletedUnequippedCampItems();
    var selectedItemId = (initialFocusId && KHUTRAI_ITEMS[initialFocusId])
        ? initialFocusId
        : (readyOnOpen.length > 0 ? readyOnOpen[0] : null);

    var overlay = createModal(
        '<div class="camp-items-modal-pane">' +
            '<div class="camp-items-wrap">' +
                '<div id="camp-items-grid"></div>' +
            '</div>' +
            '<div id="camp-info-bar" class="camp-info-bar" style="display:none;"></div>' +
        '</div>',
        'camp-box camp-decor-modal kem-wood-modal',
        title
    );

    var infoBar = overlay.querySelector('#camp-info-bar');
    var itemsGrid = overlay.querySelector('#camp-items-grid');

    function renderCampItems() {
        if (!SAVE.campItems || !Array.isArray(SAVE.campItems)) SAVE.campItems = [];
        reconcileMyCampEquipped();

        var activeQuestId = getNextUncompletedCampQuestId();

        if (selectedItemId && KHUTRAI_ITEMS[selectedItemId]) {
            if (infoBar) infoBar.style.display = '';
            var cfg = KHUTRAI_ITEMS[selectedItemId];
            var lv = getKhutraiItemLevel(selectedItemId);
            var isChair = (cfg.type === 'chair');
            var owned = isKhutraiItemOwned(selectedItemId);
            var questDone = isKhutraiItemUnlockedByQuest(selectedItemId);
            var ownedEntries = getOwnedKhutraiEntries(selectedItemId);
            var isEquipped = owned && ownedEntries.some(isItemEquippedInMyCamp);

            if (infoBar) {
                if (!owned) {
                    var hintLine = 'Chơi Mahjong để gom đủ Thẻ tự động dựng vật phẩm!';
                    if (selectedItemId === activeQuestId) {
                        var stNow = getCurrentCampQuestState();
                        hintLine = 'Đang gom thẻ: <b>' + stNow.progress.toLocaleString('vi-VN') + ' / ' + stNow.target.toLocaleString('vi-VN') + ' Thẻ</b> (' + stNow.pct + '%)';
                    }
                    infoBar.innerHTML = '<div class="camp-info-content">' +
                        '<div class="camp-info-name"><b>??? (Lv.' + lv + ')</b> <span style="color:var(--popup-text-muted, #826651);font-size:11px;font-weight:500;">— Chưa đủ Thẻ</span></div>' +
                        '<div class="camp-info-actions"><span style="color:var(--popup-text-muted, #826651);font-size:11.5px;font-weight:600;">' + hintLine + '</span></div>' +
                    '</div>';
                } else {
                    var actionsHtml = isEquipped
                        ? ('<button type="button" class="btn-3s btn-gray size-44 camp-inline-status-btn" disabled>Đang dùng</button>' +
                           '<button type="button" class="btn-3s btn-orange size-44 camp-inline-unequip-btn" id="camp-inline-unequip-btn">Gỡ</button>')
                        : '<button type="button" class="btn-3s btn-green size-44 camp-inline-equip-btn camp-inline-buy-btn" id="camp-inline-equip-btn">Sử dụng</button>';

                    var metaText = isEquipped
                        ? ('Lv.' + lv + ' · Đang trưng bày ở Trại')
                        : ('Lv.' + lv + (isChair ? ' · Bộ 2 ghế · Đã sở hữu' : ' · Đã sở hữu'));

                    infoBar.innerHTML = '<div class="camp-info-content">' +
                        '<div class="camp-info-name is-stacked">' +
                            '<span class="camp-info-title-line">' + cfg.name + '</span>' +
                            '<span class="camp-info-sub-line" style="color:' + (isEquipped ? 'var(--popup-status-success-text, #2E7A4B)' : 'var(--popup-text-muted, #826651)') + ';">' + metaText + '</span>' +
                        '</div>' +
                        '<div class="camp-info-actions camp-info-actions-row">' + actionsHtml + '</div>' +
                    '</div>';

                    enhanceAll3sButtons(infoBar);

                    var equipBtn = infoBar.querySelector('#camp-inline-equip-btn');
                    if (equipBtn) {
                        equipBtn.onclick = function (e) {
                            e.stopPropagation();
                            var targetEntry = ownedEntries[0];
                            if (!targetEntry) return;
                            equipItemInMyCamp(targetEntry);
                            if (typeof playSound === 'function') playSound('click');
                            updateCampQuestProgressUI();
                            renderMyCampScene();
                            renderCampItems();
                        };
                    }

                    var unequipBtn = infoBar.querySelector('#camp-inline-unequip-btn');
                    if (unequipBtn) {
                        unequipBtn.onclick = function (e) {
                            e.stopPropagation();
                            var targetEntry = ownedEntries[0];
                            if (!targetEntry) return;
                            unequipItemInMyCamp(targetEntry);
                            if (typeof playSound === 'function') playSound('click');
                            updateCampQuestProgressUI();
                            renderMyCampScene();
                            renderCampItems();
                        };
                    }
                }
            }
        } else if (infoBar) {
            infoBar.innerHTML = '';
            infoBar.style.display = 'none';
        }

        if (!itemsGrid) return;
        var groups = getKhutraiCatalogList('all');
        var html = '';
        groups.forEach(function (gEntry) {
            var cleanGroupTitle = String(gEntry.group.title || '').replace(/\s*\(Lv\.[^)]+\)/i, '');
            html += '<div class="book-chain book-v2-chain camp-v2-chain">' +
                '<div class="book-v2-tab-header">' +
                    '<span class="book-v2-tab-title">' + cleanGroupTitle + '</span>' +
                '</div>' +
                '<div class="book-grid book-v2-grid">';
            var totalInGroup = gEntry.itemIds.length;
            gEntry.itemIds.forEach(function (id, idx) {
                var cfg = KHUTRAI_ITEMS[id];
                var owned = isKhutraiItemOwned(id);
                var entries = getOwnedKhutraiEntries(id);
                var isEquipped = owned && entries.some(isItemEquippedInMyCamp);
                var isSelected = (selectedItemId === id);

                var showArrow = (idx < totalInGroup - 1) && ((idx + 1) % 5 !== 0);
                var arrowHtml = showArrow ? '<span class="book-v2-arrow" aria-hidden="true">▸</span>' : '';

                var innerHtml = '';
                if (!owned) {
                    innerHtml = '<span class="book-v2-q" aria-label="Chưa đủ Thẻ">?</span>';
                } else {
                    innerHtml = '<img src="' + cfg.path + '" class="book-v2-item-img" alt="' + cfg.name + '">';
                    if (isEquipped) {
                        innerHtml += '<img src="assets/images_webp/ui/icon_check.webp" class="camp-v2-equipped-check" alt="Đang dùng">';
                    }
                }

                var slotCls = 'book-slot book-v2-slot camp-item-slot camp-v2-slot' +
                    (owned ? ' discovered' : ' locked') +
                    (isSelected ? ' is-selected' : '') +
                    (isEquipped ? ' is-equipped' : '');

                html += '<div class="' + slotCls + '" data-item-id="' + id + '">' +
                    innerHtml +
                    arrowHtml +
                '</div>';
            });
            html += '</div></div>';
        });

        itemsGrid.innerHTML = html;

        // Cuộn mượt tới vật phẩm sẵn sàng đầu tiên khi vừa mở
        if (selectedItemId && !itemsGrid._didAutoScroll) {
            itemsGrid._didAutoScroll = true;
            var selNode = itemsGrid.querySelector('.camp-item-slot.is-selected');
            if (selNode && typeof selNode.scrollIntoView === 'function') {
                setTimeout(function () {
                    try { selNode.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
                }, 80);
            }
        }

        itemsGrid.querySelectorAll('.camp-item-slot').forEach(function (slotEl) {
            slotEl.onclick = function () {
                var id = slotEl.dataset.itemId;
                if (selectedItemId === id) {
                    var img = slotEl.querySelector('img');
                    if (img && img.animate) {
                        img.animate([
                            { transform: 'scale(0.85)' },
                            { transform: 'scale(1.18)' },
                            { transform: 'scale(1)' }
                        ], { duration: 240, easing: 'ease-out' });
                    }
                } else {
                    selectedItemId = id;
                    if (typeof playSound === 'function') playSound('tap');
                    renderCampItems();
                }
            };
        });

        if (typeof CampBuildTutorial !== 'undefined' && CampBuildTutorial.onCampModalRender) {
            CampBuildTutorial.onCampModalRender(overlay, selectedItemId, 'all');
        }
    }

    renderCampItems();

    var decorCloseIcon = overlay.querySelector('#popup-close-icon-btn');
    if (decorCloseIcon) {
        decorCloseIcon.onclick = function (e) {
            if (e) e.stopPropagation();
            closeModal();
            renderMyCampScene();
            if (typeof CampBuildTutorial !== 'undefined' && CampBuildTutorial.onCampModalClosed) {
                CampBuildTutorial.onCampModalClosed();
            }
            if (onClose) onClose();
        };
    }
}
window.openCampItemsModal = openCampItemsModal;
window.getKhutraiPurchasePrice = getKhutraiPurchasePrice;

// ==========================================
// NÂNG CẤP THỦ CÔNG ĐỒ CẮM TRẠI BẰNG ICON MŨI TÊN TRÊN BẢN ĐỒ "TRẠI CỦA BẠN"
// (Đã bỏ cơ chế tự động nâng cấp; hiện icon_update_item.webp ngay giữa item đủ điều kiện)
// ==========================================
var CampBuildTutorial = {
    checkBoardTrigger: function () { return false; },
    onOpenMyCamp: function () {},
    onCampModalRender: function () {},
    onCampModalClosed: function () {},
    clearVisuals: function () {}
};
window.CampBuildTutorial = CampBuildTutorial;

var CAMP_UPGRADE_TYPE_LABELS = {
    tent: 'Lều',
    table: 'Bàn',
    chair: 'Ghế',
    stove: 'Bếp',
    lamp: 'Đèn'
};

var _campAutoUpgradeTimers = [];
function clearCampAutoUpgradeTimers() {
    while (_campAutoUpgradeTimers.length > 0) {
        clearTimeout(_campAutoUpgradeTimers.pop());
    }
}

function getEquippedLevelForType(type) {
    if (!SAVE || !SAVE.myCampEquipped) return 0;
    var eq = SAVE.myCampEquipped;
    var entry = (type === 'chair') ? (eq.chair1 || eq.chair2) : eq[type];
    var id = (entry && typeof entry === 'object') ? entry.id : entry;
    return id ? getKhutraiItemLevel(id) : 0;
}

function getMaxOwnedLevelForType(type) {
    if (!SAVE || !Array.isArray(SAVE.campItems) || typeof KHUTRAI_ITEMS === 'undefined') return 0;
    var maxLv = 0;
    Object.keys(KHUTRAI_ITEMS).forEach(function (id) {
        var cfg = KHUTRAI_ITEMS[id];
        if (!cfg || cfg.type !== type) return;
        if (isKhutraiItemOwned(id)) {
            var lv = getKhutraiItemLevel(id);
            if (lv > maxLv) maxLv = lv;
        }
    });
    return maxLv;
}

function getCampUpgradeOptionForType(type) {
    if (typeof SAVE === 'undefined' || !SAVE || typeof KHUTRAI_ITEMS === 'undefined') return null;
    var curCoins = (typeof playerCoins !== 'undefined') ? playerCoins : (SAVE.coins || 0);
    var baseLv = Math.max(getEquippedLevelForType(type), getMaxOwnedLevelForType(type));

    // Lọc các cấp cao hơn đã mở khóa và sắp xếp TĂNG DẦN để nâng cấp lần lượt từ level thấp lên cao
    var nextCandidates = Object.keys(KHUTRAI_ITEMS).filter(function (id) {
        var cfg = KHUTRAI_ITEMS[id];
        if (!cfg || cfg.type !== type) return false;
        var lv = getKhutraiItemLevel(id);
        if (lv < 2 || lv <= baseLv) return false;
        if (!isKhutraiItemUnlockedByQuest(id)) return false;
        if (isKhutraiItemOwned(id)) return false;
        return true;
    }).sort(function (a, b) {
        return getKhutraiItemLevel(a) - getKhutraiItemLevel(b);
    });

    if (nextCandidates.length === 0) return null;
    var pickId = nextCandidates[0];
    var price = getKhutraiPurchasePrice(pickId);
    if (price > curCoins) return null;

    var pickCfg = KHUTRAI_ITEMS[pickId];
    return {
        type: type,
        itemId: pickId,
        price: price,
        name: pickCfg.name,
        path: pickCfg.path,
        level: getKhutraiItemLevel(pickId),
        typeLabel: CAMP_UPGRADE_TYPE_LABELS[type] || 'Vật phẩm',
        isChairPair: (type === 'chair')
    };
}

function getAvailableCampUpgrades() {
    if (typeof SAVE === 'undefined' || !SAVE || typeof KHUTRAI_ITEMS === 'undefined') return [];
    reconcileMyCampEquipped();
    var types = ['tent', 'table', 'chair', 'stove', 'lamp'];
    var upgrades = [];
    types.forEach(function (t) {
        var opt = getCampUpgradeOptionForType(t);
        if (opt) upgrades.push(opt);
    });
    return upgrades;
}
window.getAvailableCampUpgrades = getAvailableCampUpgrades;
window.getAvailableCampAutoUpgrades = getAvailableCampUpgrades;

function spawnCampMinusGoldEffect(type, price, itemName) {
    var slotIdMap = {
        tent: 'mycamp-slot-tent',
        table: 'mycamp-slot-table',
        chair: 'mycamp-slot-chair1',
        stove: 'mycamp-slot-stove',
        lamp: 'mycamp-slot-lamp'
    };
    var slotEl = document.getElementById(slotIdMap[type] || '') || document.getElementById('mycamp-items-container');
    var targetWrap = document.getElementById('mycamp-items-container') || document.body;
    if (!targetWrap) return;

    var leftPx = 190;
    var topPx = 220;
    if (slotEl && slotEl.style) {
        var sl = parseFloat(slotEl.style.left);
        var st = parseFloat(slotEl.style.top);
        var sw = parseFloat(slotEl.style.width) || 60;
        if (!isNaN(sl)) leftPx = sl + sw * 0.5;
        if (!isNaN(st)) topPx = Math.max(24, st - 8);
    }

    var fx = document.createElement('div');
    fx.className = 'camp-minus-gold-float';
    fx.style.left = leftPx + 'px';
    fx.style.top = topPx + 'px';
    fx.innerHTML = '<span class="camp-minus-amt">-' + price.toLocaleString('vi-VN') + '</span> <img src="assets/images_webp/ui/icon_glod.webp" alt="🪙">';
    targetWrap.appendChild(fx);

    setTimeout(function () {
        if (fx && fx.parentNode) fx.parentNode.removeChild(fx);
    }, 1350);

    if (slotEl && typeof triggerParticleBurst === 'function') {
        triggerParticleBurst(slotEl, ['#ffd54f', '#fff59d', '#4caf50', '#ffffff']);
    }
    if (typeof showToast === 'function' && itemName) {
        showToast('Đã nâng cấp: ' + itemName + ' (-' + price.toLocaleString('vi-VN') + ' Vàng)');
    }
}

function openCampUpgradeConfirmModal(type, preferredItemId) {
    if (typeof SAVE === 'undefined' || !SAVE || typeof KHUTRAI_ITEMS === 'undefined') return;
    reconcileMyCampEquipped();

    var upgrade = null;
    if (preferredItemId && KHUTRAI_ITEMS[preferredItemId] && !isKhutraiItemOwned(preferredItemId) && isKhutraiItemUnlockedByQuest(preferredItemId)) {
        var prefCfg = KHUTRAI_ITEMS[preferredItemId];
        var prefType = prefCfg.type || type;
        upgrade = {
            type: prefType,
            itemId: preferredItemId,
            price: getKhutraiPurchasePrice(preferredItemId),
            name: prefCfg.name,
            path: prefCfg.path,
            level: getKhutraiItemLevel(preferredItemId),
            typeLabel: CAMP_UPGRADE_TYPE_LABELS[prefType] || 'Vật phẩm',
            isChairPair: (prefType === 'chair')
        };
    } else if (type) {
        upgrade = getCampUpgradeOptionForType(type);
    }

    if (!upgrade) {
        renderMyCampScene();
        return;
    }

    var modalTitle = upgrade.typeLabel + ' Level ' + upgrade.level;
    var subNote = upgrade.isChairPair ? ' (Bộ 2 ghế)' : '';
    var priceText = upgrade.price.toLocaleString('vi-VN');

    var overlay = createModal(
        '<div class="camp-upgrade-confirm-body">' +
            '<div class="camp-upgrade-preview-box">' +
                '<img src="' + upgrade.path + '" class="camp-upgrade-preview-img" alt="' + upgrade.name + '">' +
            '</div>' +
            '<div class="camp-upgrade-item-subname">' + upgrade.name + subNote + '</div>' +
            '<div class="camp-upgrade-price-line">' +
                '<span class="camp-upgrade-price-label">Giá</span>' +
                '<span class="camp-upgrade-price-val">' + priceText + '</span>' +
                '<img src="assets/images_webp/ui/icon_glod.webp" class="camp-upgrade-gold-icon" alt="Vàng">' +
            '</div>' +
            '<div class="camp-upgrade-question">Bạn có muốn nâng cấp?</div>' +
            '<div class="camp-upgrade-actions">' +
                '<button type="button" class="btn-3s btn-gray size-44 camp-upgrade-action-btn" id="btn-camp-upgrade-cancel">Hủy bỏ</button>' +
                '<button type="button" class="btn-3s btn-green size-44 camp-upgrade-action-btn" id="btn-camp-upgrade-confirm">Nâng cấp</button>' +
            '</div>' +
        '</div>',
        'camp-upgrade-modal kem-wood-modal',
        modalTitle
    );

    var cancelBtn = overlay.querySelector('#btn-camp-upgrade-cancel');
    var confirmBtn = overlay.querySelector('#btn-camp-upgrade-confirm');

    if (cancelBtn) {
        cancelBtn.onclick = function (e) {
            if (e) e.stopPropagation();
            if (typeof playSound === 'function') playSound('tap');
            closeModal();
        };
    }

    if (confirmBtn) {
        confirmBtn.onclick = function (e) {
            if (e) e.stopPropagation();
            var res = purchaseKhutraiItem(upgrade.itemId);
            if (!res || !res.ok) {
                if (typeof playSound === 'function') playSound('tap');
                if (res && res.reason === 'no_gold') {
                    showToast('Chưa đủ Vàng! Hãy chơi Camping Mahjong để kiếm thêm Vàng.');
                } else {
                    showToast('Không thể nâng cấp vật phẩm này!');
                }
                closeModal();
                renderMyCampScene();
                return;
            }

            closeModal();
            window._pendingCampDropSlotKey = (upgrade.type === 'chair') ? ['chair1', 'chair2'] : upgrade.type;
            window._pendingPetCelebrate = true;
            if (typeof playSound === 'function') playSound('camp_equip');
            renderMyCampScene();
            spawnCampMinusGoldEffect(upgrade.type, res.price, upgrade.name);
            if (typeof updateUIStats === 'function') updateUIStats();
            if (typeof window.updateMyCampNotifyBadge === 'function') window.updateMyCampNotifyBadge();
        };
    }
}
window.openCampUpgradeConfirmModal = openCampUpgradeConfirmModal;

// Đã tắt hoàn toàn cơ chế tự động mua nâng cấp khi vào Trại
function runMyCampAutoUpgradeSequence() {
    clearCampAutoUpgradeTimers();
}

function getNextCampUpgradeTargetForType(type) {
    if (typeof KHUTRAI_ITEMS === 'undefined') return null;
    var baseLv = Math.max(getEquippedLevelForType(type), getMaxOwnedLevelForType(type));
    var nextIds = Object.keys(KHUTRAI_ITEMS).filter(function (id) {
        var cfg = KHUTRAI_ITEMS[id];
        if (!cfg || cfg.type !== type) return false;
        var lv = getKhutraiItemLevel(id);
        return lv >= 2 && lv > baseLv;
    }).sort(function (a, b) {
        return getKhutraiItemLevel(a) - getKhutraiItemLevel(b);
    });
    if (nextIds.length === 0) return null;
    var nextId = nextIds[0];
    var nextCfg = KHUTRAI_ITEMS[nextId];
    return {
        type: type,
        itemId: nextId,
        level: getKhutraiItemLevel(nextId),
        name: nextCfg.name,
        path: nextCfg.path,
        price: getKhutraiPurchasePrice(nextId),
        unlocked: isKhutraiItemUnlockedByQuest(nextId),
        isChairPair: (type === 'chair')
    };
}

function openCampItemStatusModal(type, targetChairSlot) {
    if (typeof SAVE === 'undefined' || !SAVE || typeof KHUTRAI_ITEMS === 'undefined') return;
    reconcileMyCampEquipped();

    var eq = SAVE.myCampEquipped || {};
    var eqEntry = (type === 'chair') ? (eq.chair1 || eq.chair2) : eq[type];
    var eqId = (eqEntry && typeof eqEntry === 'object') ? eqEntry.id : eqEntry;
    var eqCfg = (eqId && KHUTRAI_ITEMS[eqId]) ? KHUTRAI_ITEMS[eqId] : null;
    var eqLv = eqId ? getKhutraiItemLevel(eqId) : 0;
    var baseLv = Math.max(eqLv, getMaxOwnedLevelForType(type));

    var defaultPreviewMap = {
        tent: 'assets/images_webp/items_khutrai/trai_lv0.webp',
        table: 'assets/images_webp/items_khutrai/ban_lv0.webp',
        chair: 'assets/images_webp/items_khutrai/ghe_lv0_1.webp',
        stove: 'assets/images_webp/items_khutrai/bep_lv4.webp',
        lamp: 'assets/images_webp/items_khutrai/congcu_lv6.webp'
    };
    var defaultNameMap = {
        tent: 'Lều Trại',
        table: 'Bàn Dã Ngoại',
        chair: 'Ghế Dã Ngoại',
        stove: 'Bếp & Lửa Trại',
        lamp: 'Đèn Bão'
    };

    var typeLabel = CAMP_UPGRADE_TYPE_LABELS[type] || 'Vật phẩm';
    var modalTitle = eqCfg ? eqCfg.name : (defaultNameMap[type] || typeLabel);
    var previewSrc = eqCfg ? eqCfg.path : (defaultPreviewMap[type] || '');
    var currentLvLabel = eqLv > 0 ? ('Hiện tại: ' + typeLabel + ' Level ' + eqLv) : ('Hiện tại: Chưa xây dựng');

    var seatPickerHtml = '';
    if (type === 'chair' && eqLv >= 2) {
        seatPickerHtml = '<div class="camp-seat-picker-wrap" id="camp-seat-picker-wrap"></div>';
    }

    var overlay = createModal(
        '<div class="camp-upgrade-confirm-body camp-status-modal-body">' +
            '<div class="camp-status-scroll-body">' +
                (previewSrc
                    ? '<div class="camp-upgrade-preview-box"><img src="' + previewSrc + '" class="camp-upgrade-preview-img" alt="' + modalTitle + '"></div>'
                    : '') +
                '<div class="camp-upgrade-item-subname">' + currentLvLabel + '</div>' +
                seatPickerHtml +
            '</div>' +
            '<div class="camp-upgrade-actions">' +
                '<button type="button" class="btn-3s btn-blue size-44 camp-upgrade-action-btn" id="btn-camp-status-change">Thay đổi</button>' +
                '<button type="button" class="btn-3s btn-green size-44 camp-upgrade-action-btn" id="btn-camp-status-play">Chơi ngay</button>' +
            '</div>' +
        '</div>',
        'camp-upgrade-modal camp-status-modal kem-wood-modal',
        modalTitle
    );

    if (type === 'chair' && eqLv >= 2) {
        var pickerEl = overlay.querySelector('#camp-seat-picker-wrap');
        var activeChairSlot = (targetChairSlot === 'chair2') ? 'chair2' : 'chair1';
        var activeChairLabel = (activeChairSlot === 'chair2') ? 'Ghế 2' : 'Ghế 1';
        var standingPetId = (SAVE && SAVE.activePet) ? SAVE.activePet : 'character01';
        var shopPetsSource = (typeof PET_CHARACTERS !== 'undefined' && Array.isArray(PET_CHARACTERS) && PET_CHARACTERS.length)
            ? PET_CHARACTERS
            : [
                { id: 'character01', name: 'Golden',  img: 'assets/images_webp/ui/character01.webp' },
                { id: 'character04', name: 'Poodle',  img: 'assets/images_webp/ui/character04.webp' },
                { id: 'character03', name: 'Bulldog', img: 'assets/images_webp/ui/character03.webp' },
                { id: 'character10', name: 'Ba Tư',   img: 'assets/images_webp/ui/character10.webp' },
                { id: 'character07', name: 'Mèo Anh', img: 'assets/images_webp/ui/character07.webp' },
                { id: 'character06', name: 'Mèo Xiêm',img: 'assets/images_webp/ui/character06.webp' }
            ];
        // Chỉ hiển thị 5 NPC còn lại (loại bỏ NPC đang đứng trong Trại)
        var npcListForSeat = shopPetsSource.filter(function (p) {
            return p && p.id && p.id !== standingPetId;
        });

        function renderSeatPicker() {
            if (!pickerEl) return;
            var cur1 = getSeatedGuestOnChair('chair1');
            var cur2 = getSeatedGuestOnChair('chair2');
            var curSeated = (activeChairSlot === 'chair1') ? cur1 : cur2;
            var otherSeated = (activeChairSlot === 'chair1') ? cur2 : cur1;
            var otherChairLabel = (activeChairSlot === 'chair1') ? 'Ghế 2' : 'Ghế 1';

            var h = '<div class="camp-seat-picker-title">Mời bạn vào ngồi ' + activeChairLabel + '</div>' +
                '<div class="camp-seat-npc-grid">';
            npcListForSeat.forEach(function (n) {
                var isHere = (curSeated === n.id);
                var isOther = (otherSeated === n.id);
                var btnLabel = isHere ? 'Rời ghế' : (isOther ? 'Đổi sang' : 'Mời ngồi');
                var btnTheme = isHere ? 'btn-gray' : (isOther ? 'btn-blue' : 'btn-green');
                h += '<div class="camp-seat-npc-card' + (isHere ? ' is-seated' : '') + '">' +
                    '<div class="camp-seat-avatar-wrap"><img src="' + n.img + '" alt="' + n.name + '" class="camp-seat-avatar-img"></div>' +
                    '<div class="camp-seat-npc-name">' + n.name + '</div>' +
                    '<button type="button" class="btn-3s ' + btnTheme + ' size-28 camp-seat-invite-btn" data-seat-npc="' + n.id + '">' + btnLabel + '</button>' +
                '</div>';
            });
            h += '</div>';
            pickerEl.innerHTML = h;
            if (typeof enhanceAll3sButtons === 'function') {
                enhanceAll3sButtons(pickerEl);
            }
            pickerEl.querySelectorAll('[data-seat-npc]').forEach(function (nBtn) {
                nBtn.onclick = function (ev) {
                    ev.stopPropagation();
                    var pid = nBtn.getAttribute('data-seat-npc');
                    if (typeof playSound === 'function') playSound('tap');
                    if (getSeatedGuestOnChair(activeChairSlot) === pid) {
                        clearCampChairGuest(activeChairSlot);
                    } else {
                        seatNpcOnCampChair(activeChairSlot, pid);
                    }
                    renderMyCampScene();
                    renderSeatPicker();
                };
            });
        }
        renderSeatPicker();
    }

    var changeBtn = overlay.querySelector('#btn-camp-status-change');
    var playBtn = overlay.querySelector('#btn-camp-status-play');

    if (changeBtn) {
        changeBtn.onclick = function (e) {
            if (e) e.stopPropagation();
            if (typeof playSound === 'function') playSound('click');
            openCampItemsModal();
        };
    }

    if (playBtn) {
        playBtn.onclick = function (e) {
            if (e) e.stopPropagation();
            if (typeof playSound === 'function') playSound('click');
            closeModal();
            closeMyCamp();
        };
    }
}
window.openCampItemStatusModal = openCampItemStatusModal;

// ==========================================
// ĐỊNH NGHĨA KINH TẾ QUẢNG CÁO & CỬA HÀNG
// Đọc từ js/config.js (GAME_CONFIG) để người dùng có thể dễ dàng chỉnh sửa
// ==========================================
var COIN_PACKS = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.coinExchangePacks) ? GAME_CONFIG.coinExchangePacks : [
    {
        id: 'coin_pack_1',
        name: 'Túi Vàng Nhỏ',
        coins: 1250,
        gemCost: 5,
        badge: null,
        desc: 'Đổi từ 5 Kim Cương'
    },
    {
        id: 'coin_pack_2',
        name: 'Rương Vàng Lớn',
        coins: 4200,
        gemCost: 15,
        badge: 'TIẾT KIỆM +12%',
        desc: 'Đổi từ 15 Kim Cương'
    },
    {
        id: 'coin_pack_3',
        name: 'Kho Vàng Hoàng Gia',
        coins: 9000,
        gemCost: 30,
        badge: 'SIÊU LỜI +20%',
        desc: 'Đổi từ 30 Kim Cương'
    }
];

// ---------- MÔ PHỎNG XEM QUẢNG CÁO (REWARDED AD) ----------
function simulateWatchAd(title, onReward) {
    var timerVal = 3;
    var overlay = createModal(
        '<div class="ad-sim-container">' +
            '<div class="ad-sim-topbar">' +
                '<span class="ad-sponsor-tag">QUẢNG CÁO TÀI TRỢ</span>' +
                '<span id="ad-sim-timer" class="ad-sim-timer">Bỏ qua sau 3s</span>' +
            '</div>' +
            '<div class="ad-sim-viewport">' +
                '<div class="ad-sim-badge">CAMPING MERGE ADVENTURE</div>' +
                '<div class="ad-sim-icon-glow"></div>' +
                '<div class="ad-sim-title">' + (title || 'Đang phát video tài trợ...') + '</div>' +
                '<div class="ad-sim-sub">Cảm ơn bạn đã xem quảng cáo ủng hộ trò chơi!</div>' +
                '<div class="ad-sim-pbar-wrap">' +
                    '<div id="ad-sim-pbar" class="ad-sim-pbar"></div>' +
                '</div>' +
            '</div>' +
            '<div class="ad-sim-bottom">' +
                '<button class="modal-btn disabled-btn" id="ad-sim-action" disabled>Đang phát (3s)...</button>' +
            '</div>' +
        '</div>',
        'ad-sim-box'
    );

    var pbar = overlay.querySelector('#ad-sim-pbar');
    var timerEl = overlay.querySelector('#ad-sim-timer');
    var actionBtn = overlay.querySelector('#ad-sim-action');

    setTimeout(function () {
        if (pbar) pbar.style.width = '100%';
    }, 50);

    var countdownInterval = setInterval(function () {
        if (!overlay || !overlay.isConnected) {
            clearInterval(countdownInterval);
            return;
        }
        timerVal--;
        if (timerVal > 0) {
            if (timerEl) timerEl.innerText = 'Bỏ qua sau ' + timerVal + 's';
            if (actionBtn) setBtnText(actionBtn, 'Đang phát (' + timerVal + 's)...');
        } else {
            clearInterval(countdownInterval);
            if (timerEl) timerEl.innerText = 'Hoàn tất';
            if (actionBtn) {
                actionBtn.className = 'modal-btn primary';
                actionBtn.disabled = false;
                setBtnText(actionBtn, 'NHẬN THƯỞNG NGAY');
                actionBtn.onclick = function () {
                    closeModal();
                    if (onReward) onReward();
                };
            }
        }
    }, 800);
}

// ---------- 4A. CỬA HÀNG NĂNG LƯỢNG & CỨU TRỢ (TRẠM TIẾP NĂNG LƯỢNG) ----------
// opts: { energy, maxEnergy, coins, gems, secLeft, adsLeft, onBuyCoins, onBuyGems, onWatchAd, onRescue, onOpenGemShop }
function showEnergyShopModal(opts) {
    var rescueCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energyShop && GAME_CONFIG.energyShop.rescue)
        ? GAME_CONFIG.energyShop.rescue
        : { enabled: true, amount: 15, dailyLimit: 2 };
    var needRescue = (rescueCfg.enabled !== false) && opts.energy <= 5 && typeof opts.onRescue === 'function';

    var rescueHtml = needRescue
        ? '<div class="shop-card rescue-card">' +
            '<div class="shop-card-left">' +
                '<div class="shop-card-title">+' + rescueCfg.amount + ' ' + ICON_ENERGY_HTML + '</div>' +
                '<div class="shop-card-desc">Hỗ trợ khẩn cấp khi cạn kiệt năng lượng</div>' +
            '</div>' +
            '<button class="modal-btn primary" id="btn-shop-rescue">MIỄN PHÍ</button>' +
          '</div>'
        : '';

    var adAmt = (typeof AD_REWARDS !== 'undefined' && AD_REWARDS.energy) ? AD_REWARDS.energy.amount : 25;
    var adLeftText = typeof opts.adsLeft === 'number' ? ' • Còn ' + opts.adsLeft + ' lượt hôm nay' : '';

    // 0. Quà Miễn Phí Mỗi Ngày (+20 Năng lượng, mở từ Cấp 3 — tạo thói quen ghé Cửa hàng mỗi ngày)
    var hasDailyFreeHook = (typeof opts.onClaimDailyFreeEnergy === 'function');
    var dailyFreeAvail = !!opts.dailyFreeEnergyAvailable;
    var dailyFreeHtml = hasDailyFreeHook
        ? '<div class="shop-card starter-card has-badge">' +
            '<div class="shop-badge kw-badge-wood">QUÀ MỖI NGÀY</div>' +
            '<div class="shop-card-left">' +
                '<div class="shop-card-title">+20 ' + ICON_ENERGY_HTML + ' Quà Miễn Phí</div>' +
                '<div class="shop-card-desc">Ghé Cửa hàng mỗi ngày để nhận ngay +20 Năng lượng miễn phí!</div>' +
            '</div>' +
            (dailyFreeAvail
                ? '<button class="modal-btn primary" id="btn-shop-daily-free">NHẬN NGAY</button>'
                : '<button class="modal-btn disabled-btn" disabled>ĐÃ NHẬN</button>'
            ) +
          '</div>'
        : '';

    var energyGemPacks = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energyShop && Array.isArray(GAME_CONFIG.energyShop.gemPacks))
        ? GAME_CONFIG.energyShop.gemPacks
        : [
            { energy: 50,  gemCost: 5,  badge: null,            desc: 'Nạp nhanh 50 Năng Lượng bằng Kim Cương' },
            { energy: 120, gemCost: 10, badge: 'TIẾT KIỆM 17%', desc: 'Gói lớn 120 Năng Lượng (1💎 = 12⚡)' },
            { energy: 300, gemCost: 22, badge: 'SIÊU LỜI +36%', desc: 'Gói đại 300 Năng Lượng chơi thả ga' }
        ];

    var gemPacksHtml = '';
    energyGemPacks.forEach(function (p, idx) {
        var canAfford = opts.gems >= p.gemCost;
        var badgeHtml = p.badge ? '<div class="shop-badge kw-badge-wood">' + p.badge + '</div>' : '';
        var desc = renderWithCurrencyIcons(p.desc || 'Nạp siêu tốc bằng Kim Cương (Bỏ qua thời gian chờ)');
        gemPacksHtml += '<div class="shop-card' + (p.badge ? ' has-badge' : '') + '">' +
            badgeHtml +
            '<div class="shop-card-left">' +
                '<div class="shop-card-title">+' + p.energy + ' ' + ICON_ENERGY_HTML + '</div>' +
                '<div class="shop-card-desc">' + desc + '</div>' +
            '</div>' +
            '<button class="modal-btn ' + (canAfford ? 'gem-btn' : 'disabled-btn') + ' btn-buy-energy-gem" data-idx="' + idx + '">' +
                p.gemCost + ' ' + ICON_RUBY_HTML +
            '</button>' +
        '</div>';
    });

    var curRegenSec = (typeof getEnergyRegenSec === 'function') ? getEnergyRegenSec() : ENERGY_REGEN_SEC;

    var overlay = createModal(
        '<div class="kw-modal-shell">' +
            '<div id="shop-status-bar" class="kw-summary-banner kw-currency-status">' +
                '<div class="kw-status-balances">' +
                    '<span>Hiện có:</span>' +
                    '<b>' + opts.energy + ' ' + ICON_ENERGY_HTML + '</b>' +
                    '<span class="kw-sep">•</span>' +
                    '<b>' + opts.gems + ' ' + ICON_RUBY_HTML + '</b>' +
                '</div>' +
                '<div class="kw-status-note">Hồi tự động +1 ' + ICON_ENERGY_HTML + ' mỗi ' + curRegenSec + 's (còn ' + opts.secLeft + 's)</div>' +
            '</div>' +
            '<div class="shop-scroll kw-scroll-area">' +
                '<div class="kw-card-panel kw-shop-panel">' +
                    dailyFreeHtml +
                    // 1. Xem Ads nhận năng lượng
                    '<div class="shop-card popular-card has-badge">' +
                        '<div class="shop-badge kw-badge-wood">MIỄN PHÍ</div>' +
                        '<div class="shop-card-left">' +
                            '<div class="shop-card-title">+' + adAmt + ' ' + ICON_ENERGY_HTML + '</div>' +
                            '<div class="shop-card-desc">Xem 1 video ngắn nhận ngay miễn phí' + adLeftText + '</div>' +
                        '</div>' +
                        '<button class="modal-btn primary" id="btn-shop-ad">XEM ADS</button>' +
                    '</div>' +
                    // 2. Các gói nạp siêu tốc bằng Kim Cương
                    gemPacksHtml +
                    rescueHtml +
                '</div>' +
            '</div>' +
        '</div>',
        'shop-box kem-wood-modal',
        'TRẠM NĂNG LƯỢNG'
    );

    var shopStatusBar = overlay.querySelector('#shop-status-bar');
    overlay.querySelectorAll('.btn-buy-energy-gem').forEach(function (btn) {
        btn.onclick = function () {
            var idx = parseInt(btn.dataset.idx, 10);
            var pack = energyGemPacks[idx];
            if (!pack) return;
            if (opts.gems < pack.gemCost) {
                if (shopStatusBar) shopStatusBar.innerHTML = '<span style="color:var(--popup-status-danger-text, #B83B35);font-weight:600;">Chưa đủ ' + pack.gemCost + ' Kim Cương! Hãy mở Cẩm Nang hoặc xem Ads tại Cửa Hàng Kim Cương nhé.</span>';
                return;
            }
            closeModal();
            if (opts.onBuyGems) opts.onBuyGems(pack);
        };
    });

    var dailyFreeBtn = overlay.querySelector('#btn-shop-daily-free');
    if (dailyFreeBtn && typeof opts.onClaimDailyFreeEnergy === 'function') {
        dailyFreeBtn.onclick = function () {
            closeModal();
            opts.onClaimDailyFreeEnergy();
        };
    }

    var adBtn = overlay.querySelector('#btn-shop-ad');
    if (adBtn) {
        adBtn.onclick = function () {
            closeModal();
            opts.onWatchAd();
        };
    }
    var rescueBtn = overlay.querySelector('#btn-shop-rescue');
    if (rescueBtn) {
        rescueBtn.onclick = function () {
            closeModal();
            opts.onRescue();
        };
    }
    var closeElMb = overlay.querySelector('#mb-close');
    if (closeElMb) closeElMb.onclick = closeModal;
}

// ---------- 4B. CỬA HÀNG KIM CƯƠNG IAP (MÔ PHỎNG) ----------
function renderWithCurrencyIcons(str) {
    if (!str || typeof str !== 'string') return '';
    return str
        .replace(/🎁\s*/g, '')
        .replace(/✨\s*/g, '')
        .replace(/💎/g, ICON_RUBY_HTML)
        .replace(/[🪙🟨💰\uFFFD]/g, ICON_GOLD_HTML)
        .replace(/⚡/g, ICON_ENERGY_HTML);
}

function showGemShopModal(opts) {
    var gemAdAmt = (typeof AD_REWARDS !== 'undefined' && AD_REWARDS.gem) ? AD_REWARDS.gem.amount : 8;
    var gemAdsLeft = typeof opts.adsLeft === 'number' ? opts.adsLeft : (typeof getAdsLeft === 'function' ? getAdsLeft('gem') : 0);
    var dailyClaimed = !!opts.dailyGiftClaimed;

    // 1. Quà Tiếp Tế Hàng Ngày (Mỗi ngày 1 lần)
    var dailyAmt = (typeof AD_REWARDS !== 'undefined' && AD_REWARDS.dailyGift) ? AD_REWARDS.dailyGift.amount : 5;
    var dailyHtml = '<div class="shop-card starter-card has-badge">' +
        '<div class="shop-badge kw-badge-wood">HẰNG NGÀY</div>' +
        '<div class="shop-card-left">' +
            '<div class="shop-card-title">+' + dailyAmt + ' ' + ICON_RUBY_HTML + ' Quà Mỗi Ngày</div>' +
            '<div class="shop-card-desc">Đăng nhập mỗi ngày để nhận Kim Cương miễn phí</div>' +
        '</div>' +
        (dailyClaimed
            ? '<button class="modal-btn disabled-btn" disabled>ĐÃ NHẬN</button>'
            : '<button class="modal-btn primary" id="btn-claim-daily">Nhận Ngay</button>'
        ) +
    '</div>';

    // 2. Video Quảng Cáo Nhận Kim Cương
    var canWatchGem = gemAdsLeft > 0;
    var gemAdHtml = '<div class="shop-card popular-card has-badge">' +
        '<div class="shop-badge kw-badge-wood">TÀI TRỢ</div>' +
        '<div class="shop-card-left">' +
            '<div class="shop-card-title">+' + gemAdAmt + ' ' + ICON_RUBY_HTML + ' Video Thưởng</div>' +
            '<div class="shop-card-desc">Xem 1 video ngắn nhận ngay ' + gemAdAmt + ' Kim Cương • Còn ' + gemAdsLeft + ' lượt hôm nay</div>' +
        '</div>' +
        '<button class="modal-btn ' + (canWatchGem ? 'primary' : 'disabled-btn') + '" id="btn-gem-watch-ad" ' + (canWatchGem ? '' : 'disabled') + '>' +
            (canWatchGem ? 'XEM ADS' : 'HẾT LƯỢT') +
        '</button>' +
    '</div>';

    // 3. 3 Gói IAP Kim Cương (Coming Soon — chờ mở cổng thanh toán)
    var iapPacks = [
        { badge: 'GÓI NẠP',  gems: 60,  title: 'Túi Kim Cương Nhỏ',  desc: 'Khởi đầu tiện lợi để sưu tầm phụ kiện khu trại' },
        { badge: 'PHỔ BIẾN', gems: 180, title: 'Rương Kim Cương Vừa', desc: 'Tiết kiệm hơn — mở thêm Cảnh Đảo & Bạn Thú Cưng' },
        { badge: 'SIÊU HỜI', gems: 500, title: 'Kho Báu Glamping',    desc: 'Trọn bộ Kim Cương cho hòn đảo cắm trại trong mơ' }
    ];
    var iapHtml = iapPacks.map(function (pk) {
        return '<div class="shop-card has-badge is-iap-coming-soon">' +
            '<div class="shop-badge kw-badge-wood">' + pk.badge + '</div>' +
            '<div class="shop-card-left">' +
                '<div class="shop-card-title">+' + pk.gems.toLocaleString('vi-VN') + ' ' + ICON_RUBY_HTML + ' ' + pk.title + '</div>' +
                '<div class="shop-card-desc">' + pk.desc + '</div>' +
            '</div>' +
            '<button type="button" class="modal-btn disabled-btn" disabled>Coming Soon</button>' +
        '</div>';
    }).join('');

    var liveCardsVal = (typeof opts.cards === 'number')
        ? opts.cards
        : ((typeof getLivePlayerCards === 'function') ? getLivePlayerCards() : ((typeof SAVE !== 'undefined' && SAVE && SAVE.cards) || 0));

    var overlay = createModal(
        '<div class="kw-modal-shell">' +
            '<div id="gem-status-bar" class="kw-summary-banner kw-currency-status">' +
                '<div class="kw-status-balances">' +
                    '<span>Số dư:</span>' +
                    '<b>' + (opts.gems || 0).toLocaleString('vi-VN') + ' ' + ICON_RUBY_HTML + '</b>' +
                    '<span class="kw-sep">•</span>' +
                    '<b>' + liveCardsVal.toLocaleString('vi-VN') + ' ' + ICON_GOLD_HTML + '</b>' +
                '</div>' +
                '<div class="kw-status-note">Dùng Kim Cương để mở khóa Cảnh Đảo, Bạn Thú Cưng &amp; Đồ Trang Trí Trại</div>' +
            '</div>' +
            '<div class="shop-scroll kw-scroll-area">' +
                '<div class="kw-card-panel kw-shop-panel">' +
                    dailyHtml +
                    gemAdHtml +
                    iapHtml +
                '</div>' +
            '</div>' +
        '</div>',
        'shop-box gem-shop-box kem-wood-modal',
        'TRẠM KIM CƯƠNG'
    );

    var dailyBtn = overlay.querySelector('#btn-claim-daily');
    if (dailyBtn && !dailyClaimed) {
        dailyBtn.onclick = function () {
            closeModal();
            if (opts.onClaimDailyFree) opts.onClaimDailyFree();
        };
    }
    var gemAdBtn = overlay.querySelector('#btn-gem-watch-ad');
    if (gemAdBtn && canWatchGem) {
        gemAdBtn.onclick = function () {
            closeModal();
            if (opts.onWatchAd) opts.onWatchAd();
        };
    }
    var closeElMb = overlay.querySelector('#mb-close');
    if (closeElMb) closeElMb.onclick = closeModal;
}

// ---------- 4C. ĐÃ BỎ MUA VÀNG TRONG SHOP (Vàng kiếm từ đơn hàng dùng để mua đồ dựng Trại) ----------
function showCoinShopModal(opts) {
    if (typeof showToast === 'function') {
        showToast('Vàng kiếm từ đơn hàng dùng để mua đồ dựng Trại!');
    }
}

// ---------- 4D. HỘP TIẾP TẾ MAY MẮN (LUCKY AIR DROP) ----------
function showLuckyDropModal(onReward) {
    var ldCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.adRewards && GAME_CONFIG.adRewards.luckyDrop)
        ? GAME_CONFIG.adRewards.luckyDrop
        : { energy: 15, coin: 300, gem: 2, dailyLimit: 2 };
    var leftCnt = (typeof getAdsLeft === 'function') ? getAdsLeft('mystery') : (ldCfg.dailyLimit || 3);
    var overlay = createModal(
        '<div class="kw-modal-shell">' +
            '<div class="kw-card-panel lucky-drop-dialog">' +
                '<div class="lucky-drop-visual"><img src="assets/images_webp/ui/icon_ruongdong.webp" style="width:68px;height:68px;object-fit:contain;" alt=""></div>' +
                '<div class="lucky-drop-desc">' +
                    'Kiểm lâm vừa thả dù một kiện hàng tiếp tế đặc biệt xuống khu trại!<br>' +
                    'Xem một đoạn video ngắn để nhận ngẫu nhiên phần quà (còn <b>' + leftCnt + '</b> lượt hôm nay):' +
                '</div>' +
                '<div class="lucky-drop-rewards-list">' +
                    '<div class="lucky-reward-pill">' + ICON_ENERGY_HTML + ' +' + ldCfg.energy + ' Năng Lượng</div>' +
                    '<div class="lucky-reward-pill">' + ICON_GOLD_HTML + ' +' + ldCfg.coin.toLocaleString('vi-VN') + ' Vàng</div>' +
                    '<div class="lucky-reward-pill">' + ICON_RUBY_HTML + ' +' + ldCfg.gem + ' Kim Cương</div>' +
                '</div>' +
            '</div>' +
            '<div class="modal-buttons dp-bottom-btn-row">' +
                '<button class="modal-btn gem-btn" id="btn-lucky-watch">Xem video</button>' +
            '</div>' +
        '</div>',
        'lucky-box kem-wood-modal',
        'TIẾP TẾ MAY MẮN'
    );

    overlay.querySelector('#btn-lucky-watch').onclick = function () {
        closeModal();
        simulateWatchAd('Mở Kiện Hàng Tiếp Tế May Mắn', function () {
            var rolls = [
                { type: 'energy', val: ldCfg.energy, text: '+' + ldCfg.energy + ' Năng lượng', color: '#2e7d32' },
                { type: 'coin', val: ldCfg.coin, text: '+' + ldCfg.coin.toLocaleString('vi-VN') + ' Vàng', color: '#f57f17' },
                { type: 'gem', val: ldCfg.gem, text: '+' + ldCfg.gem + ' Kim cương', color: '#1565c0' }
            ];
            var roll = rolls[Math.floor(Math.random() * rolls.length)];
            if (onReward) onReward(roll);
        });
    };
}

// ---------- 5. CẨM NANG SƯU TẬP VẬT PHẨM DÃ NGOẠI (1.1 - NHẬN THƯỞNG MỞ KHÓA & ĐỦ BỘ) ----------
function grantBookSingleReward(id, sourceEl) {
    if (!id || !SAVE || !SAVE.discovered || !SAVE.discovered[id]) return null;
    if (!SAVE.claimedBook) SAVE.claimedBook = {};
    if (SAVE.claimedBook[id]) return null;

    var rw = (typeof getBookReward === 'function') ? getBookReward(id) : { cards: 0, gems: 1 };
    var rwCards = (typeof rw.cards === 'number') ? rw.cards : (rw.coins > 0 ? Math.max(2, Math.round(rw.coins / 20)) : 0);
    SAVE.claimedBook[id] = true;

    if (rwCards > 0 && typeof advanceCampQuestCards === 'function') {
        advanceCampQuestCards(rwCards, { silentFly: true });
    }
    if (rw.gems > 0) {
        if (typeof playerGems !== 'undefined') playerGems += rw.gems;
        SAVE.gems = (typeof playerGems !== 'undefined') ? playerGems : ((SAVE.gems || 0) + rw.gems);
    }

    if (sourceEl && typeof spawnFlyingCurrency === 'function') {
        if (rw.gems > 0) spawnFlyingCurrency(sourceEl, 'ruby', rw.gems);
        if (rwCards > 0) spawnFlyingCurrency(sourceEl, 'cards', rwCards);
    }
    return { cards: rwCards, gems: rw.gems || 0 };
}

function grantBookChainReward(line, sourceEl) {
    if (!line || typeof isChainFullyDiscovered !== 'function' || !isChainFullyDiscovered(line)) return null;
    if (!SAVE.claimedBookChains) SAVE.claimedBookChains = {};
    if (SAVE.claimedBookChains[line]) return null;

    var rw = (typeof getChainBookReward === 'function') ? getChainBookReward(line) : { energy: 0, gems: 5, cards: 15 };
    var rwCards = (typeof rw.cards === 'number') ? rw.cards : (rw.coins > 0 ? Math.max(10, Math.round(rw.coins / 10)) : 15);
    SAVE.claimedBookChains[line] = true;

    if (rwCards > 0 && typeof advanceCampQuestCards === 'function') {
        advanceCampQuestCards(rwCards, { silentFly: true });
    }
    if (rw.gems > 0) {
        if (typeof playerGems !== 'undefined') playerGems += rw.gems;
        SAVE.gems = (typeof playerGems !== 'undefined') ? playerGems : ((SAVE.gems || 0) + rw.gems);
    }

    if (sourceEl && typeof spawnFlyingCurrency === 'function') {
        if (rw.gems > 0) spawnFlyingCurrency(sourceEl, 'ruby', rw.gems);
        if (rwCards > 0) spawnFlyingCurrency(sourceEl, 'cards', rwCards);
    }
    return { cards: rwCards, gems: rw.gems || 0 };
}

function openDiscoveryBook(focusItemId, opts) {
    if (!SAVE.discovered) SAVE.discovered = {};
    if (!SAVE.claimedBook) SAVE.claimedBook = {};
    if (!SAVE.claimedBookChains) SAVE.claimedBookChains = {};

    var targetFocusId = (typeof focusItemId === 'string' && focusItemId.indexOf('_lv') !== -1) ? focusItemId : null;
    var focusGenLines = [];
    if (!targetFocusId && typeof focusItemId === 'string' && typeof GENERATORS !== 'undefined' && GENERATORS[focusItemId]) {
        (GENERATORS[focusItemId] || []).forEach(function (dropId) {
            var ln = String(dropId).split('_lv')[0];
            if (ln && focusGenLines.indexOf(ln) === -1) focusGenLines.push(ln);
        });
    }
    var focusBadgeText = (opts && opts.fromBoardInfo) ? 'Đang chọn' : 'Đang tìm';

    var totalItems = ITEM_CHAINS.reduce(function (sum, ch) { return sum + (ch.names ? ch.names.length : 12); }, 0);
    var discCount = countDiscoveredItems();

    var chainsHtml = '';
    ITEM_CHAINS.forEach(function (ch) {
        var slotsHtml = '';
        var chainDisc = 0;
        var maxChainLv = ch.names ? ch.names.length : 12;
        for (var lv = 1; lv <= maxChainLv; lv++) {
            var id = ch.line + '_lv' + lv;
            var imgPath = (typeof getItemImagePath === 'function') ? getItemImagePath(id) : ('assets/images_webp/items/' + id + '.webp');
            var isDisc = !!SAVE.discovered[id];
            var isClaimable = isDisc && !SAVE.claimedBook[id];
            if (isDisc) chainDisc++;

            var isFocusSlot = (targetFocusId && id === targetFocusId);
            var hasArrow = (lv < maxChainLv && (lv % 5 !== 0));
            var arrowHtml = hasArrow ? '<span class="book-v2-arrow" aria-hidden="true">▸</span>' : '';
            var focusHtml = isFocusSlot ? '<span class="book-focus-badge">' + focusBadgeText + '</span>' : '';

            var innerSlotHtml = '';
            if (!isDisc) {
                innerSlotHtml = '<span class="book-v2-q" aria-label="Chưa khám phá">?</span>';
            } else if (isClaimable) {
                var rw = (typeof getBookReward === 'function') ? getBookReward(id) : { cards: 0, gems: 1 };
                var rwImg = (rw.gems > 0) ? 'assets/images_webp/ui/icon_ruby.webp' : 'assets/images_webp/mahjong/icon_mj_pairs.webp';
                innerSlotHtml =
                    '<div class="book-flip-inner">' +
                        '<div class="book-flip-face book-flip-front">' +
                            '<img src="' + rwImg + '" class="book-v2-rw-icon" alt="">' +
                        '</div>' +
                        '<div class="book-flip-face book-flip-back">' +
                            '<img src="' + imgPath + '" class="book-v2-item-img" alt="' + id + '">' +
                        '</div>' +
                    '</div>';
            } else {
                innerSlotHtml = '<img src="' + imgPath + '" class="book-v2-item-img" alt="' + id + '">';
            }

            var cls = 'book-slot book-v2-slot' +
                (isDisc ? ' discovered' : ' locked') +
                (isClaimable ? ' claimable' : '') +
                (isFocusSlot ? ' is-focused-target' : '');

            slotsHtml += '<div class="' + cls + '" data-id="' + id + '" data-name="' + (ch.names[lv - 1] || id) + '" data-lv="' + lv + '">' +
                focusHtml +
                innerSlotHtml +
                arrowHtml +
            '</div>';
        }

        var isFullChain = (chainDisc >= maxChainLv);
        var isChainClaimed = !!SAVE.claimedBookChains[ch.line];
        var chainRw = (typeof getChainBookReward === 'function') ? getChainBookReward(ch.line) : { energy: 30, gems: 5, coins: 15 };
        var chainBonusHtml = '';
        if (isFullChain && !isChainClaimed) {
            chainBonusHtml = '<button type="button" class="book-chain-claim-btn" data-claim-chain="' + ch.line + '">Đủ bộ +' + chainRw.energy + ICON_ENERGY_HTML + ' +' + chainRw.gems + ICON_RUBY_HTML + '</button>';
        } else if (isFullChain && isChainClaimed) {
            chainBonusHtml = '<span class="book-chain-claimed-tag">✓ Đủ bộ</span>';
        }

        var isFocusChain = !!((targetFocusId && targetFocusId.indexOf(ch.line + '_lv') === 0) || focusGenLines.indexOf(ch.line) !== -1);
        chainsHtml += '<div class="book-chain book-v2-chain' + (isFocusChain ? ' is-focused-chain' : '') + '" data-chain-line="' + ch.line + '">' +
            '<div class="book-v2-tab-header">' +
                '<span class="book-v2-tab-title">' + ch.title + '</span>' +
            '</div>' +
            (chainBonusHtml ? '<div class="book-v2-chain-bonus-row">' + chainBonusHtml + '</div>' : '') +
            '<div class="book-grid book-v2-grid">' + slotsHtml + '</div>' +
        '</div>';
    });

    var overlay = createModal(
        '<div class="kw-modal-shell">' +
            '<div class="kw-summary-banner book-head-banner modal-title" title="Chạm 5 lần để bật/tắt công cụ Test">' +
                (typeof I18N !== 'undefined' ? I18N.t('handbook.sub', { count: discCount, total: totalItems }) : ('Đã khám phá: <b>' + discCount + '/' + totalItems + '</b> vật phẩm cắm trại')) +
            '</div>' +
            '<div class="book-scroll kw-scroll-area">' + chainsHtml + '</div>' +
        '</div>',
        'book-box kem-wood-modal',
        (typeof I18N !== 'undefined' ? I18N.t('handbook.title') : 'CẨM NANG')
    );

    function syncAfterBookClaim() {
        if (typeof saveGame === 'function') saveGame();
        if (typeof updateUIStats === 'function') updateUIStats();
        if (typeof updateBookBadge === 'function') updateBookBadge();
    }

    // Kích hoạt bí mật: Chạm 5 lần liên tục vào tiêu đề Cẩm Nang để bật / tắt công cụ Test
    var bookHeaderTitle = overlay.querySelector('.modal-title');
    if (bookHeaderTitle) {
        var headerTapCount = 0;
        var headerTapTimer = null;
        bookHeaderTitle.style.cursor = 'pointer';
        bookHeaderTitle.onclick = function (e) {
            e.stopPropagation();
            headerTapCount++;
            if (headerTapTimer) clearTimeout(headerTapTimer);
            headerTapTimer = setTimeout(function () { headerTapCount = 0; }, 1500);
            if (headerTapCount >= 5) {
                headerTapCount = 0;
                if (headerTapTimer) clearTimeout(headerTapTimer);
                closeModal();
                var curState = !!(typeof SAVE !== 'undefined' && SAVE && SAVE.settings && SAVE.settings.showTestTool);
                var newState = !curState;
                if (typeof setDevToolEnabled === 'function') {
                    setDevToolEnabled(newState);
                } else if (typeof SAVE !== 'undefined' && SAVE && SAVE.settings) {
                    SAVE.settings.showTestTool = newState;
                    if (typeof saveGame === 'function') saveGame();
                    if (typeof updateDevToolVisibility === 'function') updateDevToolVisibility();
                }
                if (typeof playSound === 'function') playSound('win');
                if (typeof showToast === 'function') {
                    showToast(newState ? 'Đã BẬT công cụ Test (+1.000 Kim Cương)!' : 'Đã TẮT công cụ Test!', newState ? '#2e7d32' : '#c62828');
                }
            }
        };
    }

    overlay.querySelectorAll('.book-chain-claim-btn').forEach(function (cBtn) {
        cBtn.onclick = function (e) {
            e.stopPropagation();
            var ln = cBtn.getAttribute('data-claim-chain');
            var cr = grantBookChainReward(ln, cBtn);
            if (!cr) return;
            if (typeof playSound === 'function') playSound('win');
            var doneSpan = document.createElement('span');
            doneSpan.className = 'book-chain-claimed-tag';
            doneSpan.textContent = '✓ Đủ bộ';
            cBtn.replaceWith(doneSpan);
            showToast('Thưởng đủ bộ: +' + cr.gems + ' Kim Cương · +' + (cr.cards || 0) + ' Thẻ!', '#2e7d32');
            syncAfterBookClaim();
        };
    });

    overlay.querySelectorAll('.book-slot').forEach(function (slot) {
        slot.onclick = function () {
            var id = slot.dataset.id;
            var name = slot.dataset.name;
            var lv = parseInt(slot.dataset.lv, 10);
            var isDisc = !!SAVE.discovered[id];

            if (isDisc && !SAVE.claimedBook[id]) {
                if (slot.dataset.flipping === '1') return;
                slot.dataset.flipping = '1';
                var rw = grantBookSingleReward(id, slot);
                slot.classList.add('is-flipped');
                if (typeof playSound === 'function') playSound(rw && rw.gems > 0 ? 'bonus' : 'coin');
                var rwTxt = [];
                if (rw && rw.cards > 0) rwTxt.push('+' + rw.cards + ' Thẻ');
                if (rw && rw.gems > 0) rwTxt.push('+' + rw.gems + ' Kim Cương');
                showToast(name + ' (Lv.' + lv + '): Nhận ' + rwTxt.join(' & ') + '!', '#2e7d32');
                syncAfterBookClaim();
                setTimeout(function () {
                    slot.classList.remove('claimable');
                    slot.dataset.flipping = '0';
                }, 480);
                return;
            }

            if (isDisc) {
                var img = slot.querySelector('.book-v2-item-img') || slot.querySelector('img');
                if (img && img.animate) {
                    img.animate([
                        { transform: 'scale(0.84)' },
                        { transform: 'scale(1.16)' },
                        { transform: 'scale(1)' }
                    ], { duration: 240, easing: 'ease-out' });
                }
                if (typeof playSound === 'function') playSound('tap');
                showToast(name + ' (Lv.' + lv + ') — Đã mở khóa', '#4e342e');
            } else {
                var gen = getChainGenerator(id.split('_lv')[0]);
                if (typeof playSound === 'function') playSound('tap');
                showToast('Hãy ghép từ ' + gen.name + ' để mở khóa Lv.' + lv + '!', '#795548');
            }
        };
    });

    var closeElMb = overlay.querySelector('#mb-close');
    if (closeElMb) closeElMb.onclick = closeModal;

    // Tự động cuộn mượt dẫn tới đúng vị trí item / nhánh trong Cẩm Nang Cắm Trại (bấm chữ "i" hoặc click đúp nhiệm vụ)
    if (targetFocusId || focusGenLines.length > 0) {
        requestAnimationFrame(function () {
            var scrollEl = overlay.querySelector('.book-scroll');
            var focusEl = targetFocusId
                ? overlay.querySelector('.book-slot[data-id="' + targetFocusId + '"]')
                : overlay.querySelector('.book-chain[data-chain-line="' + focusGenLines[0] + '"]');
            if (scrollEl && focusEl) {
                var offsetTopInScroll = 0;
                var cur = focusEl;
                while (cur && cur !== scrollEl) {
                    offsetTopInScroll += cur.offsetTop || 0;
                    cur = cur.offsetParent;
                }
                var targetScrollTop = targetFocusId
                    ? (offsetTopInScroll - (scrollEl.clientHeight * 0.5) + (focusEl.offsetHeight * 0.5))
                    : (offsetTopInScroll - 12);
                scrollEl.scrollTo({
                    top: Math.max(0, Math.round(targetScrollTop)),
                    behavior: 'smooth'
                });
            }
        });
    }
}

// ---------- 5B. POPUP THƯỞNG ĐIỂM DANH MỖI NGÀY (ĐƠN GIẢN CHUẨN MERGE) ----------
function openDailyPassModal() {
    if (typeof ensureDailyPassState !== 'function') return;
    var dp = ensureDailyPassState();
    var cfg = (typeof getDailyPassConfig === 'function') ? getDailyPassConfig() : null;
    if (!dp || !cfg) return;

    var isEn = (typeof I18N !== 'undefined' && I18N.currentLang && String(I18N.currentLang).toLowerCase().indexOf('en') === 0);
    var dayWord = isEn ? 'Day' : 'Ngày';
    var daysPlaqueWord = isEn ? 'Days' : 'Ngày';
    var modalTitle = isEn ? 'DAILY REWARDS' : 'THƯỞNG MỖI NGÀY';

    function getSmallBoxSvg() {
        return '<svg class="dp-ms-gift-svg" viewBox="0 0 64 60" aria-hidden="true">' +
            '<rect x="10" y="24" width="44" height="30" rx="6" fill="#ffad1f" stroke="#c86d08" stroke-width="2.5"/>' +
            '<rect x="10" y="24" width="44" height="9" rx="3" fill="#8e3b00" opacity="0.18"/>' +
            '<rect x="27" y="24" width="10" height="30" fill="#d52bf7"/>' +
            '<rect x="6" y="16" width="52" height="12" rx="5" fill="#ffd23f" stroke="#c86d08" stroke-width="2.5"/>' +
            '<rect x="26" y="16" width="12" height="12" fill="#eb52ff"/>' +
            '<path d="M32 17 C22 4, 8 7, 13 17 C17 21, 27 19, 32 17 Z" fill="#f257ff" stroke="#9e14c2" stroke-width="2.2"/>' +
            '<path d="M32 17 C42 4, 56 7, 51 17 C47 21, 37 19, 32 17 Z" fill="#f257ff" stroke="#9e14c2" stroke-width="2.2"/>' +
            '<circle cx="32" cy="16.5" r="4.5" fill="#ff8aff" stroke="#9e14c2" stroke-width="2"/>' +
        '</svg>';
    }

    function getGrandBoxSvg() {
        return '<svg class="dp-ms-gift-svg is-grand" viewBox="0 0 74 68" aria-hidden="true">' +
            '<rect x="11" y="28" width="52" height="34" rx="12" fill="#e53924" stroke="#96190c" stroke-width="2.6"/>' +
            '<rect x="11" y="28" width="52" height="10" fill="#6b0d04" opacity="0.22"/>' +
            '<rect x="31" y="28" width="12" height="34" fill="#64dd17"/>' +
            '<rect x="7" y="18" width="60" height="14" rx="7" fill="#ff5733" stroke="#96190c" stroke-width="2.6"/>' +
            '<rect x="30" y="18" width="14" height="14" fill="#76ff03"/>' +
            '<path d="M37 19 C24 3, 7 6, 13 19 C18 24, 30 21, 37 19 Z" fill="#69f0ae" stroke="#257a09" stroke-width="2.4"/>' +
            '<path d="M37 19 C50 3, 67 6, 61 19 C56 24, 44 21, 37 19 Z" fill="#76ff03" stroke="#257a09" stroke-width="2.4"/>' +
            '<circle cx="37" cy="18.5" r="5.5" fill="#b2ff59" stroke="#257a09" stroke-width="2.2"/>' +
        '</svg>';
    }

    function getRewardEntries(item) {
        var list = [];
        var cardsAmt = (typeof item.cards === 'number') ? item.cards : (item.coins > 0 ? Math.round(item.coins / 20) : 0);
        if (cardsAmt > 0) {
            list.push({
                type: 'cards',
                val: cardsAmt,
                text: cardsAmt.toLocaleString('vi-VN'),
                img: 'assets/images_webp/mahjong/icon_mj_pairs.webp',
                label: cardsAmt.toLocaleString('vi-VN') + ' Thẻ'
            });
        }
        if (item.gems > 0) {
            list.push({
                type: 'gems',
                val: item.gems,
                text: String(item.gems),
                img: 'assets/images_webp/ui/icon_ruby.webp',
                label: item.gems + ' Kim Cương'
            });
        }
        return list;
    }

    function calcMilestoneBarPercent(totalDays) {
        var d = Math.max(1, Math.min(30, totalDays || 1));
        if (d <= 1) return 4;
        if (d <= 8) return 4 + ((d - 1) / 7) * 14;         // 1..8  -> 4%..18%
        if (d <= 15) return 18 + ((d - 8) / 7) * 25;       // 8..15 -> 18%..43%
        if (d <= 22) return 43 + ((d - 15) / 7) * 25;      // 15..22 -> 43%..68%
        return 68 + ((d - 22) / 8) * 32;                   // 22..30 -> 68%..100%
    }

    function grantBundleReward(rw, srcEl) {
        if (!rw) return;
        var cardsAmt = (typeof rw.cards === 'number') ? rw.cards : (rw.coins > 0 ? Math.round(rw.coins / 20) : 0);
        if (cardsAmt > 0) {
            if (typeof advanceCampQuestCards === 'function') {
                advanceCampQuestCards(cardsAmt, { silentFly: true });
            } else if (typeof SAVE !== 'undefined' && SAVE) {
                SAVE.cards = (SAVE.cards || 0) + cardsAmt;
            }
            if (srcEl && typeof spawnFlyingCurrency === 'function') spawnFlyingCurrency(srcEl, 'cards', cardsAmt);
        }
        if (rw.gems > 0) {
            if (typeof playerGems !== 'undefined') playerGems += rw.gems;
            SAVE.gems = (typeof playerGems !== 'undefined') ? playerGems : ((SAVE.gems || 0) + rw.gems);
            if (srcEl && typeof spawnFlyingCurrency === 'function') spawnFlyingCurrency(srcEl, 'ruby', rw.gems);
        }
        if (typeof saveGame === 'function') saveGame();
        if (typeof updateUIStats === 'function') updateUIStats();
        if (typeof window.updateDailyPassUI === 'function') window.updateDailyPassUI();
    }

    function formatInlineRewards(item) {
        var html = '';
        var cardsAmt = (typeof item.cards === 'number') ? item.cards : (item.coins > 0 ? Math.round(item.coins / 20) : 0);
        if (cardsAmt > 0) {
            html += '<span class="dp-dt-rw-pair">+' + cardsAmt.toLocaleString('vi-VN') + '<img src="assets/images_webp/mahjong/icon_mj_pairs.webp" alt="Thẻ"></span>';
        }
        if (item.gems > 0) {
            html += '<span class="dp-dt-rw-pair">+' + item.gems + '<img src="assets/images_webp/ui/icon_ruby.webp" alt="Kim cương"></span>';
        }
        return html;
    }

    var overlay = createModal(
        '<div class="daily-pass-scroll" id="daily-pass-scroll">' +
            '<div class="daily-pass-simple-wrap" id="daily-pass-body"></div>' +
        '</div>',
        'daily-pass-box',
        modalTitle
    );

    var scrollEl = overlay.querySelector('#daily-pass-scroll');
    var bodyEl = overlay.querySelector('#daily-pass-body');

    function renderPassContent() {
        var prevScroll = scrollEl ? scrollEl.scrollTop : 0;
        dp = ensureDailyPassState();
        var unlockedDays = dp.loginDaysUnlocked || 1;

        // 1. Lưới 7 ngày (Ngày 1..6 ô vuông 3x2, Ngày 7 băng ngang thưởng đủ 3 loại) — Tông nâu chủ đạo #b58451
        var daysHtml = '';
        (cfg.sevenDayRewards || []).forEach(function (dItem) {
            var d = dItem.day;
            var isClaimed = !!dp.claimedDays[d];
            var isClaimable = (d <= unlockedDays) && !isClaimed;
            var entries = getRewardEntries(dItem);

            var tileCls = 'dp-gift-tile' +
                (dItem.isGrand ? ' day-grand' : '') +
                (isClaimed ? ' is-claimed' : '') +
                (isClaimable ? ' is-claimable' : '');

            var innerHtml = '';
            if (isClaimed) {
                var rwItemsHtml = '';
                entries.forEach(function (ent) {
                    rwItemsHtml +=
                        '<div class="dp-open-rw-item">' +
                            '<img src="' + ent.img + '" class="dp-open-rw-img" alt="">' +
                            '<span class="dp-open-rw-qty">' + ent.text + '</span>' +
                        '</div>';
                });
                innerHtml =
                    '<div class="dp-open-rw-group' + (entries.length > 1 ? ' is-multi' : '') + '">' +
                        rwItemsHtml +
                    '</div>' +
                    '<img src="assets/images_webp/ui/icon_check.webp" class="dp-tile-check-icon" alt="✓">';
            } else {
                innerHtml =
                    (isClaimable ? '<div class="dp-claim-halo" aria-hidden="true"></div>' : '') +
                    '<div class="dp-tile-label-stack">' +
                        '<span class="dp-tile-word">' + dayWord + '</span>' +
                        '<span class="dp-tile-num">' + d + '</span>' +
                    '</div>' +
                    (isClaimable
                        ? '<img src="assets/images_webp/ui/icon_star.webp" class="dp-tile-state-icon is-claimable" alt="Có thể nhận">'
                        : '');
            }

            var stateLabel = isClaimed ? 'đã nhận' : (isClaimable ? 'có thể nhận' : 'chưa mở');
            daysHtml +=
                '<button type="button" class="' + tileCls + '" data-day-tile="' + d + '" aria-label="' + dayWord + ' ' + d + ': ' + stateLabel + '">' +
                    innerHtml +
                '</button>';
        });

        // Chỉ giữ phần Điểm Danh 7 Ngày (đã bỏ Nhiệm Vụ Hàng Ngày để game gọn nhẹ)
        bodyEl.innerHTML =
            '<div class="dp-7day-simple-grid">' + daysHtml + '</div>';

        if (scrollEl && prevScroll > 0) {
            scrollEl.scrollTop = prevScroll;
        }

        // Gắn sự kiện mở hộp quà 7 ngày
        bodyEl.querySelectorAll('[data-day-tile]').forEach(function (tile) {
            tile.onclick = function (e) {
                e.stopPropagation();
                var dayNum = parseInt(tile.getAttribute('data-day-tile'), 10);
                var dObj = (cfg.sevenDayRewards || []).find(function (x) { return x.day === dayNum; });
                if (!dObj) return;

                if (dp.claimedDays[dayNum]) {
                    if (typeof playSound === 'function') playSound('tap');
                    return;
                }
                if (dayNum > (dp.loginDaysUnlocked || 1)) {
                    if (typeof playSound === 'function') playSound('tap');
                    return;
                }

                dp.claimedDays[dayNum] = true;
                if (typeof playSound === 'function') playSound('win');
                grantBundleReward(dObj, tile);
                renderPassContent();
            };
        });
    }

    renderPassContent();
}
window.openDailyPassModal = openDailyPassModal;

// ---------- 5C. POPUP CHI TIẾT CHUỖI VẬT PHẨM KHI BẤM NÚT [i] ----------
function openItemChainInfoModal(itemId) {
    if (!itemId) return;

    // Trường hợp bấm [i] khi đang chọn Máy phát (Generator)
    if (typeof GENERATORS !== 'undefined' && GENERATORS[itemId]) {
        var genCleanName = (typeof getItemCleanName === 'function') ? getItemCleanName(itemId) : itemId;
        var genImg = (typeof getItemImagePath === 'function') ? getItemImagePath(itemId) : ('assets/images_webp/items/' + itemId + '.webp');
        var branchList = [];
        (GENERATORS[itemId] || []).forEach(function (dropId) {
            var ln = String(dropId).split('_lv')[0];
            if (branchList.indexOf(ln) === -1) branchList.push(ln);
        });

        var branchesHtml = '';
        branchList.forEach(function (ln) {
            var ch = (typeof ITEM_CHAINS !== 'undefined') ? ITEM_CHAINS.find(function (c) { return c.line === ln; }) : null;
            if (!ch) return;
            var bgCls = (typeof getCellBgClass === 'function') ? getCellBgClass(ln) : 'cell-bg-01';
            var lv1Icon = (typeof getItemImagePath === 'function') ? getItemImagePath(ln + '_lv1') : ('assets/images_webp/items/' + ln + '_lv1.webp');
            var isAutoBr = (typeof isAutoGenerator === 'function' && isAutoGenerator(itemId));
            var isRareBr = (typeof isRareSecondaryLine === 'function' && isRareSecondaryLine(ln));
            var brSub = isAutoBr
                ? (isRareBr
                    ? '★ Nhánh phụ hiếm (+40% thưởng đơn hàng) — Tự nhả miễn phí (0⚡) vào 8 ô xung quanh mỗi 16s'
                    : 'Tự nhả miễn phí (0⚡) vào 8 ô trống xung quanh mỗi 16 giây (hoặc bấm 1⚡)')
                : (isRareBr
                    ? '★ Nhánh phụ hiếm (+40% thưởng đơn hàng) — Ưu tiên giữ lại!'
                    : 'Bấm vào máy phát tốn 1⚡ để sinh vật phẩm thuộc nhánh này');
            branchesHtml += '<div class="ici-source-banner" style="margin-bottom:8px;">' +
                '<div class="ici-chain-slot ' + bgCls + '" style="width:46px;height:46px;flex-shrink:0;">' +
                    '<img src="' + lv1Icon + '" alt="">' +
                '</div>' +
                '<div>' +
                    '<div style="font-weight:700;font-size:13px;color:var(--popup-text-primary, #533622);">' + ch.title + ' (Lv.1 – Lv.' + ch.names.length + ')</div>' +
                    '<div style="font-size:11px;font-weight:500;color:var(--popup-text-muted, #826651);">' + brSub + '</div>' +
                '</div>' +
            '</div>';
        });

        var genOverlay = createModal(
            '<div class="kw-modal-shell">' +
                '<div class="kw-summary-banner ici-source-banner" style="margin-bottom:0;">' +
                    '<img src="' + genImg + '" alt="">' +
                    '<div>' +
                        '<div style="font-weight:700;font-size:14.5px;color:var(--popup-text-primary, #533622);">' + genCleanName + '</div>' +
                        '<div style="font-size:11.5px;font-weight:500;color:var(--popup-text-muted, #826651);">Nguồn phát vật phẩm cắm trại trên bàn chơi</div>' +
                    '</div>' +
                '</div>' +
                '<div class="kw-card-panel" style="padding:10px;">' +
                    '<div style="font-size:12px;font-weight:700;color:var(--popup-text-heading, #6B4426);text-align:left;margin:0 0 8px;">Các chuỗi vật phẩm rơi ra:</div>' +
                    '<div class="ici-gen-branches-list">' + branchesHtml + '</div>' +
                '</div>' +
            '</div>',
            'item-info-popup-box kem-wood-modal',
            'NGUỒN PHÁT'
        );
        return;
    }

    var parts = String(itemId).split('_lv');
    var line = parts[0];
    var curLv = parseInt(parts[1], 10) || 1;
    var chain = (typeof ITEM_CHAINS !== 'undefined') ? ITEM_CHAINS.find(function (c) { return c.line === line; }) : null;
    if (!chain) return;

    var gen = getChainGenerator(line);
    var maxLv = chain.names ? chain.names.length : 12;
    var curName = chain.names[curLv - 1] || itemId;
    var curImg = (typeof getItemImagePath === 'function') ? getItemImagePath(itemId) : ('assets/images_webp/items/' + itemId + '.webp');

    var gridHtml = '';
    for (var lv = 1; lv <= maxLv; lv++) {
        var cid = line + '_lv' + lv;
        var isDisc = !!(SAVE && SAVE.discovered && SAVE.discovered[cid]) || (lv <= curLv);
        var hasArrow = (lv < maxLv && (lv % 5 !== 0));
        var slotCls = 'ici-v2-slot' +
            (lv === curLv ? ' is-current' : '') +
            (!isDisc ? ' is-locked' : '');
        var cName = chain.names[lv - 1] || cid;
        var cImg = (typeof getItemImagePath === 'function') ? getItemImagePath(cid) : ('assets/images_webp/items/' + cid + '.webp');
        var innerVisual = isDisc
            ? '<img src="' + cImg + '" class="ici-v2-slot-img" alt="' + cName + '">'
            : '<img src="assets/images_webp/ui/icon_lock.webp" class="ici-v2-lock-img" alt="Chưa mở">';
        gridHtml += '<div class="' + slotCls + '" data-lv="' + lv + '" data-id="' + cid + '" data-name="' + cName + '" data-img="' + cImg + '" data-disc="' + (isDisc ? '1' : '0') + '">' +
            innerVisual +
            (hasArrow ? '<span class="ici-v2-arrow" aria-hidden="true">▸</span>' : '') +
        '</div>';
    }

    var overlay = createModal(
        '<div class="kw-modal-shell ici-v2-shell">' +
            '<div class="ici-v2-hero">' +
                '<img id="ici-hero-img" src="' + curImg + '" class="ici-v2-hero-img" alt="' + curName + '">' +
                '<div id="ici-hero-level" class="ici-v2-hero-level">Level ' + curLv + '</div>' +
                '<div id="ici-hero-name" class="ici-v2-hero-name">' + curName + '</div>' +
            '</div>' +
            '<div class="ici-v2-grid">' + gridHtml + '</div>' +
            '<div class="ici-v2-produced-band" id="ici-produced-box" title="Chạm xem chi tiết nguồn phát">' +
                '<div class="ici-v2-produced-title">Tạo từ</div>' +
                '<div class="ici-v2-produced-row">' +
                    '<img src="' + gen.icon + '" class="ici-v2-gen-img" alt="' + gen.name + '">' +
                    '<span class="ici-v2-gen-name">' + gen.name + '</span>' +
                '</div>' +
            '</div>' +
        '</div>',
        'item-info-popup-box kem-wood-modal ici-v2-modal',
        (chain.title || curName).toUpperCase()
    );

    var heroImg = overlay.querySelector('#ici-hero-img');
    var heroLv = overlay.querySelector('#ici-hero-level');
    var heroName = overlay.querySelector('#ici-hero-name');

    overlay.querySelectorAll('.ici-v2-slot').forEach(function (slot) {
        slot.onclick = function () {
            if (typeof playSound === 'function') playSound('tap');
            var slv = parseInt(slot.getAttribute('data-lv'), 10) || 1;
            var sname = slot.getAttribute('data-name');
            var simg = slot.getAttribute('data-img');
            var sdisc = slot.getAttribute('data-disc') === '1';

            overlay.querySelectorAll('.ici-v2-slot.is-current').forEach(function (el) {
                el.classList.remove('is-current');
            });
            slot.classList.add('is-current');

            if (heroLv) heroLv.textContent = 'Level ' + slv;
            if (sdisc) {
                if (heroImg && simg) heroImg.src = simg;
                if (heroName) heroName.textContent = sname;
            } else {
                if (heroImg) heroImg.src = 'assets/images_webp/ui/icon_lock.webp';
                if (heroName) heroName.textContent = 'Chưa mở khóa — Ghép 2 món Lv.' + Math.max(1, slv - 1);
            }
        };
    });

    var producedBox = overlay.querySelector('#ici-produced-box');
    if (producedBox && gen && gen.genId && typeof GENERATORS !== 'undefined' && GENERATORS[gen.genId]) {
        producedBox.style.cursor = 'pointer';
        producedBox.onclick = function () {
            if (typeof playSound === 'function') playSound('tap');
            openItemChainInfoModal(gen.genId);
        };
    }

    var closeBtn = overlay.querySelector('#ici-close-btn');
    if (closeBtn) closeBtn.onclick = closeModal;
}
window.openItemChainInfoModal = openItemChainInfoModal;

// ---------- 7. MÀN HÌNH CÀI ĐẶT & CHỌN MÀN NHANH ----------
// opts: { currentLevel, onSelectLevel, isAuto, onToggleAuto, onUnlockChanged, onRestartLevel, onResetAll, onCloudRestore }
function openSettingsModal(opts) {
    var s = SAVE.settings || {};
    var isAuto = !!opts.isAuto;
    var pid = SAVE.playerId || generatePlayerId();
    var gUser = SAVE.googleUser;

    function buildGoogleCardHtml(user) {
        if (!user) {
            return '<div class="st-google-unlinked">' +
                '<button class="google-auth-btn" id="st-google-login-btn" type="button">' +
                    '<svg class="google-logo-svg" viewBox="0 0 24 24" width="20" height="20">' +
                        '<path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>' +
                        '<path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>' +
                        '<path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.95 0 12s.45 3.83 1.25 5.42l4.03-3.15z"/>' +
                        '<path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>' +
                    '</svg>' +
                    '<span>' + (typeof I18N !== 'undefined' ? I18N.t('settings.google_login_btn') : 'Đăng nhập Google') + '</span>' +
                '</button>' +
            '</div>';
        }
        return '<div class="st-google-linked">' +
            '<div class="st-google-user-row">' +
                '<div class="st-google-avatar-wrap">' +
                    '<img src="' + (user.picture || user.photoURL || 'assets/images_webp/ui/character01.webp') + '" class="st-google-avatar" alt="">' +
                '</div>' +
                '<div class="st-google-user-meta">' +
                    '<div class="st-google-name">' + (user.name || user.displayName || 'Người chơi Google') + '</div>' +
                    '<div class="st-google-email">' + (user.email || '') + '</div>' +
                    '<div class="st-google-status">' + (typeof I18N !== 'undefined' ? I18N.t('settings.google_connected') : 'Đã liên kết tài khoản Google') + '</div>' +
                '</div>' +
            '</div>' +
        '</div>';
    }

    var playerAvatarSrc = (typeof getSelectedPlayerAvatarImg === 'function')
        ? getSelectedPlayerAvatarImg()
        : (SAVE.playerAvatar || 'assets/images_webp/ui/character01.webp');
    var playerDisplayName = (SAVE.playerName && String(SAVE.playerName).trim())
        ? String(SAVE.playerName).trim().replace(/[<>&"]/g, '')
        : pid;

    var accountCardHtml =
        '<div class="st-account-card st-ref-player-card">' +
            '<div class="st-ref-player-top">' +
                '<div class="st-ref-avatar-frame">' +
                    '<img src="' + playerAvatarSrc + '" class="st-ref-avatar-img" alt="Avatar">' +
                '</div>' +
                '<div class="st-ref-player-info">' +
                    '<div class="st-ref-name-line">' +
                        '<span class="st-ref-player-name">' + playerDisplayName + '</span>' +
                        '<button class="st-ref-mini-icon-btn" id="st-edit-id-btn" type="button" title="' + (isEn ? 'Edit Profile' : 'Chỉnh sửa hồ sơ') + '">' +
                            '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">' +
                                '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>' +
                            '</svg>' +
                        '</button>' +
                    '</div>' +
                    '<div class="st-ref-id-line">' +
                        '<span>ID: <b id="st-player-id-val">' + pid + '</b></span>' +
                        '<button class="st-ref-mini-icon-btn" id="st-copy-id-btn" type="button" title="' + (typeof I18N !== 'undefined' ? I18N.t('settings.copy') : 'Sao chép ID người chơi') + '">' +
                            '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">' +
                                '<path d="M16 1H4C2.9 1 2 1.9 2 3v14h2V3h12V1zm3 4H8C6.9 5 6 5.9 6 7v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>' +
                            '</svg>' +
                        '</button>' +
                    '</div>' +
                '</div>' +
            '</div>' +
        '</div>';

    var curLang = (typeof I18N !== 'undefined' && I18N.currentLang === 'en') ? 'en' : 'vi';
    var isEn = (curLang === 'en');

    var langBoxHtml =
        '<div class="lang-dropdown-container st-ref-lang-wrap" id="st-lang-container">' +
            '<button type="button" class="modal-btn primary st-ref-wide-btn" id="st-lang-trigger" title="' + (typeof I18N !== 'undefined' ? I18N.t('settings.lang_dropdown_hint') : 'Bấm để mở danh sách chọn ngôn ngữ') + '">' +
                '<span id="st-lbl-lang">' + (typeof I18N !== 'undefined' ? I18N.t('settings.lang_label') : 'Ngôn ngữ') + ' (' + (isEn ? 'English' : 'Tiếng Việt') + ')</span>' +
            '</button>' +
            '<div class="lang-dropdown-menu" id="st-lang-menu" style="display:none">' +
                '<div class="lang-option-item ' + (curLang === 'vi' ? 'active' : '') + '" data-lang="vi">' +
                    '<div class="lang-opt-main">' +
                        (typeof I18N !== 'undefined' ? I18N.getFlagHtml('vi', 24) : '') +
                        '<div>' +
                            '<span class="lang-opt-title">Tiếng Việt</span>' +
                            '<span class="lang-opt-sub">(Vietnamese)</span>' +
                        '</div>' +
                    '</div>' +
                    (curLang === 'vi' ? '<span class="lang-opt-check">✓</span>' : '') +
                '</div>' +
                '<div class="lang-option-item ' + (curLang === 'en' ? 'active' : '') + '" data-lang="en">' +
                    '<div class="lang-opt-main">' +
                        (typeof I18N !== 'undefined' ? I18N.getFlagHtml('en', 24) : '') +
                        '<div>' +
                            '<span class="lang-opt-title">English</span>' +
                            '<span class="lang-opt-sub">(Tiếng Anh)</span>' +
                        '</div>' +
                    '</div>' +
                    (curLang === 'en' ? '<span class="lang-opt-check">✓</span>' : '') +
                '</div>' +
            '</div>' +
        '</div>';

    var showDevRows = !!(s.showTestTool);
    var devRowsHtml = showDevRows
        ? (
            '<!-- Mở khóa tất cả level (Chế độ Test) -->' +
            '<div class="st-row">' +
                '<div class="st-row-left">' +
                    '<img src="assets/images_webp/ui/icon_lock.webp" class="st-icon" alt="">' +
                    '<span class="st-label" id="st-lbl-unlock">' + (typeof I18N !== 'undefined' ? I18N.t('settings.unlock_all') : 'Mở khóa tất cả level') + '</span>' +
                '</div>' +
                '<button class="toggle-btn ' + (s.unlockAllLevels ? 'on' : 'off') + '" id="st-unlock">' +
                    (s.unlockAllLevels ? (typeof I18N !== 'undefined' ? I18N.t('settings.on') : 'BẬT') : (typeof I18N !== 'undefined' ? I18N.t('settings.off') : 'TẮT')) +
                '</button>' +
            '</div>' +

            '<!-- Tự động đổ đầy bàn (Chế độ Test) -->' +
            '<div class="st-row">' +
                '<div class="st-row-left">' +
                    '<img src="assets/images_webp/ui/icon_auto.webp" class="st-icon" alt="">' +
                    '<span class="st-label" id="st-lbl-auto">' + (typeof I18N !== 'undefined' ? I18N.t('settings.auto_fill') : 'Tự động đổ đầy bàn') + '</span>' +
                '</div>' +
                '<button class="toggle-btn ' + (isAuto ? 'on' : 'off') + '" id="st-auto">' +
                    (isAuto ? (typeof I18N !== 'undefined' ? I18N.t('settings.on') : 'BẬT') : (typeof I18N !== 'undefined' ? I18N.t('settings.off') : 'TẮT')) +
                '</button>' +
            '</div>'
        )
        : '';

    var isFsInit = !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
    var lblSaveProgress = isEn ? 'Save progress:' : 'Lưu tiến trình:';
    var lblFullscreenBtn = (typeof I18N !== 'undefined' ? I18N.t('settings.fullscreen_label') : 'Toàn màn hình') + ': ' + (isFsInit ? (typeof I18N !== 'undefined' ? I18N.t('settings.on') : 'BẬT') : (typeof I18N !== 'undefined' ? I18N.t('settings.off') : 'TẮT'));

    var overlay = createModal(
        '<div class="kw-modal-shell st-ref-shell">' +
            '<div class="st-rows kw-scroll-area st-ref-scroll">' +
                '<!-- Khối Người Chơi (Avatar, Tên, ID, Nút Profile) -->' +
                accountCardHtml +

                '<!-- 3 Nút Lớn Xếp Dọc: Ngôn ngữ / Toàn màn hình / Xóa dữ liệu -->' +
                '<div class="st-ref-btn-stack" id="st-main-btns">' +
                    langBoxHtml +

                    '<button type="button" class="modal-btn primary st-ref-wide-btn" id="st-fullscreen">' +
                        '<span id="st-lbl-fullscreen">' + lblFullscreenBtn + '</span>' +
                    '</button>' +

                    '<button type="button" class="modal-btn primary st-ref-wide-btn" id="st-reset">' +
                        '<span id="st-lbl-reset">' + (typeof I18N !== 'undefined' ? I18N.t('settings.reset_btn') : 'Xóa dữ liệu') + '</span>' +
                    '</button>' +
                '</div>' +

                '<div id="reset-confirm-area" class="reset-confirm-area kw-card-panel" style="display:none">' +
                    '<p style="margin:0 0 10px 0;font-size:12.5px;font-weight:600;color:var(--popup-status-danger-text, #B83B35);line-height:1.4;">' + (typeof I18N !== 'undefined' ? I18N.t('settings.reset_warning') : 'Bạn chắc chắn muốn xóa toàn bộ tiến trình, sao, vàng và cẩm nang về ban đầu?') + '</p>' +
                    '<div class="st-actions">' +
                        '<button class="modal-btn danger-btn" id="st-confirm-reset" style="flex:2">' + (typeof I18N !== 'undefined' ? I18N.t('settings.reset_confirm') : 'Xác nhận xóa hết') + '</button>' +
                        '<button class="modal-btn gem-btn" id="st-cancel-reset" style="flex:1">' + (typeof I18N !== 'undefined' ? I18N.t('settings.reset_cancel') : 'Hủy') + '</button>' +
                    '</div>' +
                '</div>' +

                '<!-- Mục Lưu tiến trình & Đăng nhập Google -->' +
                '<div class="st-ref-save-section">' +
                    '<div class="st-ref-save-title" id="st-lbl-save-progress">' + lblSaveProgress + '</div>' +
                    '<div class="st-ref-divider"></div>' +
                    '<div id="st-google-area">' + buildGoogleCardHtml(gUser) + '</div>' +
                    '<div class="st-ref-divider"></div>' +
                '</div>' +

                '<!-- Hàng nút icon Âm thanh hiệu ứng & Nhạc nền -->' +
                '<div class="st-ref-icon-row">' +
                    '<button type="button" class="modal-btn st-ref-sq-btn ' + (s.sound ? 'primary on' : 'disabled-btn off') + '" id="st-sound" title="' + (typeof I18N !== 'undefined' ? I18N.t('settings.sfx_label') : 'Âm thanh hiệu ứng') + '">' +
                        '<img src="assets/images_webp/ui/icon_mussic.webp" class="st-ref-sq-icon" alt="SFX">' +
                    '</button>' +
                    '<button type="button" class="modal-btn st-ref-sq-btn ' + (s.bgm ? 'primary on' : 'disabled-btn off') + '" id="st-bgm" title="' + (typeof I18N !== 'undefined' ? I18N.t('settings.bgm_label') : 'Nhạc nền cắm trại') + '">' +
                        '<img src="assets/images_webp/ui/icon_amthanh.webp" class="st-ref-sq-icon" alt="BGM">' +
                    '</button>' +
                '</div>' +

                (devRowsHtml ? '<div class="kw-card-panel st-kem-group" style="margin-top:8px;">' + devRowsHtml + '</div>' : '') +

                '<div class="st-ref-version">v12.49</div>' +
            '</div>' +
        '</div>',
        'settings-popup-box kem-wood-modal',
        (typeof I18N !== 'undefined' ? I18N.t('settings.title') : 'CÀI ĐẶT')
    );

    // Elements
    var bgmBtn = overlay.querySelector('#st-bgm');
    var soundBtn = overlay.querySelector('#st-sound');
    var fullscreenBtn = overlay.querySelector('#st-fullscreen');
    var unlockBtn = overlay.querySelector('#st-unlock');
    var autoBtn = overlay.querySelector('#st-auto');

    function isFullscreenActive() {
        return !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
    }

    function syncFullscreenButton() {
        if (!fullscreenBtn) return;
        var isOn = isFullscreenActive();
        var lblEl = overlay.querySelector('#st-lbl-fullscreen');
        var fsLabel = (typeof I18N !== 'undefined' ? I18N.t('settings.fullscreen_label') : 'Toàn màn hình');
        var fsState = (typeof I18N !== 'undefined' ? I18N.t(isOn ? 'settings.on' : 'settings.off') : (isOn ? 'BẬT' : 'TẮT'));
        if (lblEl) lblEl.textContent = fsLabel + ': ' + fsState;
        fullscreenBtn.className = 'modal-btn primary st-ref-wide-btn ' + (isOn ? 'on' : 'off');
    }

    // Cập nhật text trong popup cài đặt tại chỗ khi đổi ngôn ngữ
    function updateAllSettingsTexts(lang) {
        var isEnLang = (lang === 'en');

        // Tiêu đề Ribbon & Phụ đề
        if (typeof I18N !== 'undefined') setPopupRibbonTitle(overlay, I18N.t('settings.title'));
        var subEl = overlay.querySelector('.popup-sub');
        if (subEl && typeof I18N !== 'undefined') subEl.textContent = I18N.t('settings.sub');

        // ID Người chơi & Các nút sao chép / đổi ID
        var idLabel = overlay.querySelector('.st-id-label');
        if (idLabel && typeof I18N !== 'undefined') idLabel.textContent = I18N.t('settings.user_id_label');
        var editBtnText = overlay.querySelector('#st-edit-id-btn span');
        if (editBtnText && typeof I18N !== 'undefined') editBtnText.textContent = I18N.t('settings.edit_id');
        var copyBtnText = overlay.querySelector('#st-copy-id-btn span');
        if (copyBtnText && typeof I18N !== 'undefined') copyBtnText.textContent = I18N.t('settings.copy');

        // Ngôn ngữ
        var langLabel = overlay.querySelector('#st-lbl-lang');
        if (langLabel && typeof I18N !== 'undefined') langLabel.textContent = I18N.t('settings.lang_label') + ' (' + (isEnLang ? 'English' : 'Tiếng Việt') + ')';
        var saveProgEl = overlay.querySelector('#st-lbl-save-progress');
        if (saveProgEl) saveProgEl.textContent = isEnLang ? 'Save progress:' : 'Lưu tiến trình:';
        var resetLblEl = overlay.querySelector('#st-lbl-reset');
        if (resetLblEl && typeof I18N !== 'undefined') resetLblEl.textContent = I18N.t('settings.reset_btn');

        // Tích chọn trong Menu ngôn ngữ
        var optItems = overlay.querySelectorAll('.lang-option-item');
        optItems.forEach(function (el) {
            var elLang = el.getAttribute('data-lang');
            var isSel = (elLang === lang);
            el.classList.toggle('active', isSel);
            var existingCheck = el.querySelector('.lang-opt-check');
            if (isSel && !existingCheck) {
                var chk = document.createElement('span');
                chk.className = 'lang-opt-check';
                chk.textContent = '✓';
                el.appendChild(chk);
            } else if (!isSel && existingCheck) {
                existingCheck.remove();
            }
        });

        // Nhãn các hàng chức năng
        var lblBgm = overlay.querySelector('#st-lbl-bgm');
        if (lblBgm && typeof I18N !== 'undefined') lblBgm.textContent = I18N.t('settings.bgm_label');
        var lblSfx = overlay.querySelector('#st-lbl-sfx');
        if (lblSfx && typeof I18N !== 'undefined') lblSfx.textContent = I18N.t('settings.sfx_label');
        var lblFullscreen = overlay.querySelector('#st-lbl-fullscreen');
        if (lblFullscreen && typeof I18N !== 'undefined') lblFullscreen.textContent = I18N.t('settings.fullscreen_label');
        var lblUnlock = overlay.querySelector('#st-lbl-unlock');
        if (lblUnlock && typeof I18N !== 'undefined') lblUnlock.textContent = I18N.t('settings.unlock_all');
        var lblAuto = overlay.querySelector('#st-lbl-auto');
        if (lblAuto && typeof I18N !== 'undefined') lblAuto.textContent = I18N.t('settings.auto_fill');

        // Nhãn các nút Bật / Tắt
        if (bgmBtn) {
            bgmBtn.classList.toggle('primary', !!s.bgm);
            bgmBtn.classList.toggle('disabled-btn', !s.bgm);
            bgmBtn.classList.toggle('on', !!s.bgm);
            bgmBtn.classList.toggle('off', !s.bgm);
        }
        if (soundBtn) {
            soundBtn.classList.toggle('primary', !!s.sound);
            soundBtn.classList.toggle('disabled-btn', !s.sound);
            soundBtn.classList.toggle('on', !!s.sound);
            soundBtn.classList.toggle('off', !s.sound);
        }
        syncFullscreenButton();
        if (unlockBtn && typeof I18N !== 'undefined') {
            unlockBtn.textContent = I18N.t(s.unlockAllLevels ? 'settings.on' : 'settings.off');
        }
        if (autoBtn && typeof I18N !== 'undefined') {
            autoBtn.textContent = I18N.t(opts.isAuto ? 'settings.on' : 'settings.off');
        }

        // Các nút hành động chính ở chân popup
        var closeBtnEl = overlay.querySelector('#st-close');
        if (closeBtnEl && typeof I18N !== 'undefined') setBtnText(closeBtnEl, I18N.t('settings.close_btn'));
        var resetBtnEl = overlay.querySelector('#st-reset');
        if (resetBtnEl && typeof I18N !== 'undefined') setBtnText(resetBtnEl, I18N.t('settings.reset_btn'));

        // Khu vực xác nhận Xóa dữ liệu
        var resetWarn = overlay.querySelector('#reset-confirm-area p');
        if (resetWarn && typeof I18N !== 'undefined') resetWarn.textContent = I18N.t('settings.reset_warning');
        var resetConfirmBtn = overlay.querySelector('#st-confirm-reset');
        if (resetConfirmBtn && typeof I18N !== 'undefined') setBtnText(resetConfirmBtn, I18N.t('settings.reset_confirm'));
        var resetCancelBtn = overlay.querySelector('#st-cancel-reset');
        if (resetCancelBtn && typeof I18N !== 'undefined') setBtnText(resetCancelBtn, I18N.t('settings.reset_cancel'));

        // Cập nhật nhãn nút Google hoặc trạng thái liên kết
        var gBtnSpan = overlay.querySelector('#st-google-login-btn span');
        if (gBtnSpan && typeof I18N !== 'undefined') gBtnSpan.textContent = I18N.t('settings.google_login_btn');
        var gStatus = overlay.querySelector('.st-google-status');
        if (gStatus && typeof I18N !== 'undefined') gStatus.textContent = I18N.t('settings.google_connected');

        // Nút Lưu/Hủy chỉnh sửa ID inline
        var inlineSave = overlay.querySelector('#st-inline-save-btn');
        if (inlineSave && typeof I18N !== 'undefined') setBtnText(inlineSave, I18N.t('settings.save'));
        var inlineCancel = overlay.querySelector('#st-inline-cancel-btn');
        if (inlineCancel && typeof I18N !== 'undefined') setBtnText(inlineCancel, I18N.t('settings.cancel'));
    }

    // 1. CHỈNH SỬA ID NGƯỜI CHƠI TRỰC TIẾP (INLINE - KHÔNG TẠO POPUP CHỒNG)
    var editIdBtn = overlay.querySelector('#st-edit-id-btn');
    var editInlinePanel = overlay.querySelector('#st-edit-id-inline');
    var inlineInput = overlay.querySelector('#st-inline-id-input');
    var inlineSaveBtn = overlay.querySelector('#st-inline-save-btn');
    var inlineCancelBtn = overlay.querySelector('#st-inline-cancel-btn');
    var inlineMsg = overlay.querySelector('#st-inline-id-msg');
    var playerIdVal = overlay.querySelector('#st-player-id-val');

    if (editIdBtn) {
        editIdBtn.onclick = function (e) {
            e.stopPropagation();
            if (typeof playSound === 'function') playSound('tap');
            closeModal();
            if (typeof openCampJourneyModal === 'function') {
                openCampJourneyModal(SAVE.playerLevel || 1, SAVE.playerExp || 0);
            }
        };
    }

    if (false && editIdBtn && editInlinePanel) {
        editIdBtn.onclick = function (e) {
            e.stopPropagation();
            var isOpen = editInlinePanel.style.display !== 'none';
            if (isOpen) {
                editInlinePanel.style.display = 'none';
            } else {
                editInlinePanel.style.display = 'flex';
                if (inlineMsg) inlineMsg.style.display = 'none';
                if (inlineInput) {
                    inlineInput.value = SAVE.playerId || pid;
                    setTimeout(function () { inlineInput.focus(); }, 60);
                }
            }
        };
    }

    if (inlineCancelBtn && editInlinePanel) {
        inlineCancelBtn.onclick = function (e) {
            e.stopPropagation();
            editInlinePanel.style.display = 'none';
        };
    }

    if (inlineInput) {
        inlineInput.addEventListener('input', function () {
            inlineInput.value = inlineInput.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
        });
    }

    if (inlineSaveBtn && inlineInput) {
        inlineSaveBtn.onclick = function (e) {
            e.stopPropagation();
            var newId = (inlineInput.value || '').trim().toUpperCase();
            var curId = SAVE.playerId || pid;

            if (!newId || newId.length < 3) {
                if (inlineMsg) {
                    inlineMsg.style.display = 'block';
                    inlineMsg.style.background = '#ffebee';
                    inlineMsg.style.color = '#c62828';
                    inlineMsg.innerText = 'ID phải có ít nhất 3 ký tự!';
                }
                inlineInput.focus();
                return;
            }

            if (!/^[A-Z0-9_-]{3,16}$/.test(newId)) {
                if (inlineMsg) {
                    inlineMsg.style.display = 'block';
                    inlineMsg.style.background = '#ffebee';
                    inlineMsg.style.color = '#c62828';
                    inlineMsg.innerText = 'ID chỉ gồm chữ cái, số và dấu gạch (-)!';
                }
                inlineInput.focus();
                return;
            }

            if (newId === curId) {
                editInlinePanel.style.display = 'none';
                return;
            }

            inlineSaveBtn.disabled = true;
            setBtnText(inlineSaveBtn, '...');

            if (typeof FIREBASE_SYNC !== 'undefined' && FIREBASE_SYNC.isConfigured()) {
                FIREBASE_SYNC.claimPlayerId(newId, curId, function (success, resultOrMsg) {
                    inlineSaveBtn.disabled = false;
                    setBtnText(inlineSaveBtn, typeof I18N !== 'undefined' ? I18N.t('settings.save') : 'Lưu');
                    if (success) {
                        SAVE.playerId = newId;
                        if (typeof saveGame === 'function') saveGame();
                        if (FIREBASE_SYNC.getCurrentUser()) {
                            FIREBASE_SYNC.save(SAVE);
                        }
                        if (playerIdVal) playerIdVal.textContent = newId;
                        editInlinePanel.style.display = 'none';
                        showToast('Đã đổi ID thành công: ' + newId, '#2e7d32');
                    } else {
                        if (inlineMsg) {
                            inlineMsg.style.display = 'block';
                            inlineMsg.style.background = '#ffebee';
                            inlineMsg.style.color = '#c62828';
                            inlineMsg.innerText = resultOrMsg;
                        }
                    }
                });
            } else {
                SAVE.playerId = newId;
                if (typeof saveGame === 'function') saveGame();
                if (playerIdVal) playerIdVal.textContent = newId;
                inlineSaveBtn.disabled = false;
                setBtnText(inlineSaveBtn, typeof I18N !== 'undefined' ? I18N.t('settings.save') : 'Lưu');
                editInlinePanel.style.display = 'none';
                showToast('Đã đổi ID thành công: ' + newId, '#2e7d32');
            }
        };
    }

    // 2. SAO CHÉP ID NGƯỜI CHƠI
    var copyIdBtn = overlay.querySelector('#st-copy-id-btn');
    if (copyIdBtn) {
        copyIdBtn.onclick = function (e) {
            e.stopPropagation();
            var curSaveId = SAVE.playerId || pid;
            if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(curSaveId).then(function () {
                    showToast('Đã sao chép ID: ' + curSaveId, '#2e7d32');
                }).catch(function () {
                    showToast('ID của bạn: ' + curSaveId, '#2e7d32');
                });
            } else {
                showToast('ID của bạn: ' + curSaveId);
            }
        };
    }

    // 3. ĐĂNG NHẬP GOOGLE & CẬP NHẬT GIAO DIỆN TẠI CHỖ (IN-PLACE)
    function bindGoogleLogin() {
        var gBtn = overlay.querySelector('#st-google-login-btn');
        if (gBtn) {
            gBtn.onclick = function (e) {
                e.stopPropagation();
                if (typeof FIREBASE_SYNC !== 'undefined' && FIREBASE_SYNC.isConfigured()) {
                    FIREBASE_SYNC.loginWithGoogle(function (user) {
                        showToast('Đăng nhập Google thành công!');
                        var gArea = overlay.querySelector('#st-google-area');
                        if (gArea) {
                            gArea.innerHTML = buildGoogleCardHtml({
                                picture: user.photoURL || user.picture,
                                name: user.displayName || user.name,
                                email: user.email
                            });
                        }
                    }, function (err) {
                        console.warn('Google sign-in notice:', err);
                        var msg = (err && err.message) ? err.message : String(err);
                        var code = (err && err.code) ? err.code : '';
                        if (code === 'auth/configuration-not-found' || msg.indexOf('configuration-not-found') !== -1) {
                            showToast('Chưa bật Google trong Firebase!');
                        } else if (code === 'auth/unauthorized-domain' || msg.indexOf('unauthorized-domain') !== -1) {
                            showToast('Vui lòng thêm domain vào Firebase!');
                        } else if (code === 'auth/popup-closed-by-user' || msg.indexOf('popup-closed-by-user') !== -1) {
                            showToast('Đã đóng cửa sổ chọn Google.');
                        } else if (code === 'auth/popup-blocked' || msg.indexOf('popup-blocked') !== -1) {
                            showToast('Trình duyệt đang chặn Popup!');
                        } else {
                            showToast('Đăng nhập Google thất bại!');
                        }
                    });
                } else {
                    showToast('Chưa cấu hình Firebase Google!');
                }
            };
        }
    }
    bindGoogleLogin();

    // 4. DROPDOWN CHỌN NGÔN NGỮ & CẬP NHẬT TẠI CHỖ (KHÔNG RE-RENDER POPUP)
    var langContainer = overlay.querySelector('#st-lang-container');
    var langTrigger = overlay.querySelector('#st-lang-trigger');
    var langMenu = overlay.querySelector('#st-lang-menu');
    var langArrow = overlay.querySelector('#st-lang-arrow');

    if (langTrigger && langMenu) {
        langTrigger.onclick = function (e) {
            e.stopPropagation();
            var isOpen = langMenu.style.display !== 'none';
            if (isOpen) {
                langMenu.style.display = 'none';
                if (langArrow) langArrow.classList.remove('rotated');
                if (langContainer) langContainer.classList.remove('open');
            } else {
                langMenu.style.display = 'flex';
                if (langArrow) langArrow.classList.add('rotated');
                if (langContainer) langContainer.classList.add('open');
            }
        };

        var options = overlay.querySelectorAll('.lang-option-item');
        options.forEach(function (opt) {
            opt.onclick = function (e) {
                e.stopPropagation();
                var targetLang = this.getAttribute('data-lang');
                if (typeof I18N !== 'undefined') {
                    I18N.setLanguage(targetLang);
                    if (typeof saveGame === 'function') saveGame();
                    var msg = targetLang === 'en'
                        ? I18N.t('toasts.lang_switched_en')
                        : I18N.t('toasts.lang_switched_vi');
                    showToast(msg, '#2e7d32');
                }
                // Cập nhật toàn bộ nhãn/text trong popup hiện tại mượt mà
                updateAllSettingsTexts(targetLang);
                // Đóng menu sổ xuống
                langMenu.style.display = 'none';
                var curArrow = overlay.querySelector('#st-lang-arrow');
                if (curArrow) curArrow.classList.remove('rotated');
                if (langContainer) langContainer.classList.remove('open');
            };
        });
    }

    // 5. CÁC NÚT BẬT/TẮT TÍNH NĂNG CẬP NHẬT TRỰC TIẾP (IN-PLACE, KHÔNG TẠO LẠI POPUP)
    if (bgmBtn) {
        bgmBtn.onclick = function (e) {
            e.stopPropagation();
            s.bgm = !s.bgm;
            s.bgmUserToggled = true;
            if (typeof saveGame === 'function') saveGame();
            if (typeof updateBgmPlayback === 'function') updateBgmPlayback();
            var isOn = !!s.bgm;
            bgmBtn.className = 'modal-btn st-ref-sq-btn ' + (isOn ? 'primary on' : 'disabled-btn off');
        };
    }

    if (soundBtn) {
        soundBtn.onclick = function (e) {
            e.stopPropagation();
            s.sound = !s.sound;
            if (typeof saveGame === 'function') saveGame();
            var isOn = !!s.sound;
            soundBtn.className = 'modal-btn st-ref-sq-btn ' + (isOn ? 'primary on' : 'disabled-btn off');
        };
    }

    if (fullscreenBtn) {
        fullscreenBtn.onclick = function (e) {
            e.stopPropagation();
            if (typeof playSound === 'function') playSound('tap');
            var rootEl = document.documentElement;
            if (isFullscreenActive()) {
                var exitFn = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen;
                if (exitFn) {
                    try {
                        var exitRes = exitFn.call(document);
                        if (exitRes && typeof exitRes.then === 'function') {
                            exitRes.then(syncFullscreenButton).catch(syncFullscreenButton);
                        } else {
                            setTimeout(syncFullscreenButton, 50);
                        }
                    } catch (err) {
                        syncFullscreenButton();
                    }
                }
            } else {
                var reqFn = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen || rootEl.msRequestFullscreen;
                if (!reqFn) {
                    var msgUnsupported = typeof I18N !== 'undefined'
                        ? I18N.t('settings.fullscreen_unsupported')
                        : 'Trình duyệt không hỗ trợ toàn màn hình!';
                    if (typeof showToast === 'function') showToast(msgUnsupported);
                    syncFullscreenButton();
                    return;
                }
                try {
                    var reqRes = reqFn.call(rootEl);
                    if (reqRes && typeof reqRes.then === 'function') {
                        reqRes.then(syncFullscreenButton).catch(function () {
                            var msgFail = typeof I18N !== 'undefined'
                                ? I18N.t('settings.fullscreen_unsupported')
                                : 'Trình duyệt không hỗ trợ toàn màn hình!';
                            if (typeof showToast === 'function') showToast(msgFail);
                            syncFullscreenButton();
                        });
                    } else {
                        setTimeout(syncFullscreenButton, 50);
                    }
                } catch (err) {
                    var msgErr = typeof I18N !== 'undefined'
                        ? I18N.t('settings.fullscreen_unsupported')
                        : 'Trình duyệt không hỗ trợ toàn màn hình!';
                    if (typeof showToast === 'function') showToast(msgErr);
                    syncFullscreenButton();
                }
            }
        };
    }

    function onSettingsFullscreenChange() {
        if (!document.body.contains(overlay)) {
            document.removeEventListener('fullscreenchange', onSettingsFullscreenChange);
            document.removeEventListener('webkitfullscreenchange', onSettingsFullscreenChange);
            return;
        }
        syncFullscreenButton();
    }
    document.addEventListener('fullscreenchange', onSettingsFullscreenChange);
    document.addEventListener('webkitfullscreenchange', onSettingsFullscreenChange);

    if (unlockBtn) {
        unlockBtn.onclick = function (e) {
            e.stopPropagation();
            s.unlockAllLevels = !s.unlockAllLevels;
            if (typeof saveGame === 'function') saveGame();
            if (opts.onUnlockChanged) opts.onUnlockChanged();
            var isOn = !!s.unlockAllLevels;
            unlockBtn.className = 'toggle-btn ' + (isOn ? 'on' : 'off');
            unlockBtn.textContent = typeof I18N !== 'undefined' ? I18N.t(isOn ? 'settings.on' : 'settings.off') : (isOn ? 'BẬT' : 'TẮT');
        };
    }

    if (autoBtn) {
        autoBtn.onclick = function (e) {
            e.stopPropagation();
            if (opts.onToggleAuto) opts.onToggleAuto();
            opts.isAuto = !opts.isAuto;
            var isOn = !!opts.isAuto;
            autoBtn.className = 'toggle-btn ' + (isOn ? 'on' : 'off');
            autoBtn.textContent = typeof I18N !== 'undefined' ? I18N.t(isOn ? 'settings.on' : 'settings.off') : (isOn ? 'BẬT' : 'TẮT');
        };
    }

    // 6. XÓA DỮ LIỆU & XÁC NHẬN (IN-PLACE)
    var resetBtn = overlay.querySelector('#st-reset');
    var resetArea = overlay.querySelector('#reset-confirm-area');
    var mainBtns = overlay.querySelector('#st-main-btns');
    var cancelResetBtn = overlay.querySelector('#st-cancel-reset');
    var confirmResetBtn = overlay.querySelector('#st-confirm-reset');

    if (resetBtn && resetArea && mainBtns) {
        resetBtn.onclick = function (e) {
            e.stopPropagation();
            resetArea.style.display = 'block';
            mainBtns.style.display = 'none';
        };
    }

    if (cancelResetBtn && resetArea && mainBtns) {
        cancelResetBtn.onclick = function (e) {
            e.stopPropagation();
            resetArea.style.display = 'none';
            mainBtns.style.display = 'flex';
        };
    }

    if (confirmResetBtn) {
        confirmResetBtn.onclick = function (e) {
            e.stopPropagation();
            closeModal();
            if (opts.onResetAll) opts.onResetAll();
        };
    }
}

// ---------- MODAL ĐĂNG NHẬP GOOGLE & ĐỒNG BỘ ĐÁM MÂY ----------
function showGoogleAuthModal(params) {
    var opts = params.opts || {};
    var onSuccess = params.onSuccess;

    var overlay = createModal(
        '<div class="google-auth-dialog">' +
            '<div class="google-dialog-header">' +
                '<svg class="google-logo-svg big" viewBox="0 0 24 24" width="36" height="36">' +
                    '<path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"/>' +
                    '<path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"/>' +
                    '<path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.17 0 9.95 0 12s.45 3.83 1.25 5.42l4.03-3.15z"/>' +
                    '<path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"/>' +
                '</svg>' +
                '<div class="google-dialog-title">Đăng Nhập Tài Khoản Google</div>' +
            '</div>' +
            '<div class="google-dialog-desc">' +
                'Liên kết Gmail của bạn để tự động lưu tiến trình (Level, Vàng, Cẩm Nang và Màn hình đang chơi dở) giúp bạn tiếp tục chơi trên bất kỳ máy tính hoặc điện thoại nào.' +
            '</div>' +

            '<div class="g-input-group">' +
                '<label class="g-input-label" for="g-email-input">Địa chỉ Email Google (Gmail):</label>' +
                '<input type="email" id="g-email-input" class="g-modal-input" placeholder="ví dụ: camping.player@gmail.com" value="' + (SAVE.googleUser ? SAVE.googleUser.email : '') + '" autocomplete="email">' +
            '</div>' +

            '<div id="g-cloud-found-notice" class="g-cloud-found-notice" style="display:none;"></div>' +

            '<div class="modal-buttons" style="margin-top:14px;flex-direction:column;gap:8px;">' +
                '<button class="modal-btn primary" id="g-submit-btn" style="width:100%;height:44px;">Đăng Nhập & Đồng Bộ Đám Mây</button>' +
                '<button class="modal-btn" id="g-open-fb-btn" style="width:100%;height:38px;font-size:0.8125rem;background:#fff3e0;border:1.5px solid #ffcc80;color:#e65100;">Cấu hình Google Firebase (100% Miễn phí)</button>' +
                '<button class="modal-btn gem-btn" id="g-open-import-btn" style="width:100%;height:40px;font-size:0.875rem;">Nhập mã sao lưu từ máy khác</button>' +
                '<button class="modal-btn" id="g-cancel-btn" style="width:100%;height:40px;">Quay lại</button>' +
            '</div>' +
        '</div>',
        'google-auth-box',
        'LƯU ĐÁM MÂY'
    );

    var emailInput = overlay.querySelector('#g-email-input');
    var submitBtn = overlay.querySelector('#g-submit-btn');
    var openFbBtn = overlay.querySelector('#g-open-fb-btn');
    var importBtn = overlay.querySelector('#g-open-import-btn');
    var cancelBtn = overlay.querySelector('#g-cancel-btn');
    var noticeBox = overlay.querySelector('#g-cloud-found-notice');

    if (cancelBtn) {
        cancelBtn.onclick = function () {
            closeModal();
            openSettingsModal(opts);
        };
    }

    if (openFbBtn) {
        openFbBtn.onclick = function () {
            closeModal();
            showFirebaseSetupModal(opts);
        };
    }

    if (importBtn) {
        importBtn.onclick = function () {
            closeModal();
            showImportSyncModal(opts);
        };
    }

    if (submitBtn && emailInput) {
        submitBtn.onclick = function () {
            var email = (emailInput.value || '').trim();
            if (!email || email.indexOf('@') === -1 || email.indexOf('.') === -1) {
                showToast('Vui lòng nhập đúng định dạng email (ví dụ: ten@gmail.com)', '#c62828');
                emailInput.focus();
                return;
            }

            // Kiểm tra xem đã có dữ liệu đám mây của tài khoản này chưa
            var existingCloud = restoreSaveFromCloud(email);
            if (existingCloud && (!SAVE.googleUser || SAVE.googleUser.email !== email)) {
                // Tìm thấy dữ liệu đám mây từ trước
                var cloudLv = existingCloud.level || 1;
                var cloudCoins = (existingCloud.coins || 0).toLocaleString('vi-VN');
                var cloudStars = existingCloud.stars ? Object.keys(existingCloud.stars).length : 0;

                noticeBox.style.display = 'block';
                noticeBox.innerHTML =
                    '<b>Tìm thấy dữ liệu Đám Mây của tài khoản này:</b><br>' +
                    '• Màn hiện tại: <b>Level ' + cloudLv + '</b> (' + cloudStars + ' màn đạt sao)<br>' +
                    '• Kho Vàng: <b>' + cloudCoins + ' Vàng</b><br>' +
                    '<div style="margin-top:8px;display:flex;gap:6px;">' +
                        '<button class="modal-btn primary" id="g-apply-cloud-btn" style="flex:1;height:36px;font-size:0.8125rem;">Nạp dữ liệu từ Đám Mây</button>' +
                        '<button class="modal-btn danger-btn" id="g-overwrite-cloud-btn" style="flex:1;height:36px;font-size:0.8125rem;">Ghi đè bằng máy này</button>' +
                    '</div>';

                var applyBtn = noticeBox.querySelector('#g-apply-cloud-btn');
                var overwriteBtn = noticeBox.querySelector('#g-overwrite-cloud-btn');

                if (applyBtn) {
                    applyBtn.onclick = function () {
                        SAVE = Object.assign(defaultSave(), existingCloud);
                        SAVE.googleUser = {
                            email: email,
                            name: email.split('@')[0],
                            picture: 'assets/images_webp/ui/character01.webp',
                            lastSynced: Date.now()
                        };
                        saveGame();
                        if (opts.onCloudRestore) opts.onCloudRestore();
                        closeModal();
                        showToast('Đồng bộ dữ liệu thành công!');
                        if (onSuccess) onSuccess();
                    };
                }

                if (overwriteBtn) {
                    overwriteBtn.onclick = function () {
                        SAVE.googleUser = {
                            email: email,
                            name: email.split('@')[0],
                            picture: 'assets/images_webp/ui/character01.webp',
                            lastSynced: Date.now()
                        };
                        syncSaveToCloud();
                        closeModal();
                        showToast('Đã lưu tiến trình lên Google!');
                        if (onSuccess) onSuccess();
                    };
                }
                return;
            }

            // Chưa có dữ liệu cũ -> liên kết và sao lưu tiến trình hiện tại ngay lập tức
            SAVE.googleUser = {
                email: email,
                name: email.split('@')[0],
                picture: 'assets/images_webp/ui/character01.webp',
                lastSynced: Date.now()
            };
            syncSaveToCloud();
            closeModal();
            showToast('Đã liên kết tài khoản Google!');
            if (onSuccess) onSuccess();
        };
    }
}

// ---------- MODAL NHẬP MÃ ĐỒNG BỘ CHUYỂN MÁY ----------
function showImportSyncModal(opts) {
    var overlay = createModal(
        '<div class="google-auth-dialog">' +
            '<div class="google-dialog-header">' +
                '<div style="font-size:2rem;line-height:1;margin-bottom:6px;"></div>' +
                '<div class="google-dialog-title">Nhập Mã Sao Lưu Chuyển Máy</div>' +
            '</div>' +
            '<div class="google-dialog-desc">' +
                'Dán Mã Đồng Bộ bạn đã bấm "Sao chép" từ máy tính hoặc điện thoại cũ vào ô bên dưới để khôi phục toàn bộ tiến trình trên máy này.' +
            '</div>' +

            '<div class="g-input-group">' +
                '<textarea id="g-import-code-area" class="g-modal-textarea" rows="4" placeholder="Dán mã sao lưu vào đây..."></textarea>' +
            '</div>' +

            '<div class="modal-buttons" style="margin-top:14px;flex-direction:column;gap:8px;">' +
                '<button class="modal-btn primary" id="g-do-import-btn" style="width:100%;height:44px;">Đồng Bộ Vào Máy Này</button>' +
                '<button class="modal-btn" id="g-cancel-import-btn" style="width:100%;height:40px;">Quay lại</button>' +
            '</div>' +
        '</div>',
        'google-auth-box',
        'ĐỒNG BỘ MÁY'
    );

    var codeArea = overlay.querySelector('#g-import-code-area');
    var doImportBtn = overlay.querySelector('#g-do-import-btn');
    var cancelBtn = overlay.querySelector('#g-cancel-import-btn');

    if (cancelBtn) {
        cancelBtn.onclick = function () {
            closeModal();
            openSettingsModal(opts);
        };
    }

    if (doImportBtn && codeArea) {
        doImportBtn.onclick = function () {
            var code = (codeArea.value || '').trim();
            if (!code) {
                showToast('Vui lòng dán mã sao lưu!');
                codeArea.focus();
                return;
            }

            var ok = importSyncCode(code);
            if (ok) {
                if (opts.onCloudRestore) opts.onCloudRestore();
                closeModal();
                showToast('Đồng bộ tiến trình thành công!');
            } else {
                showToast('Mã sao lưu không hợp lệ!');
            }
        };
    }
}

// ---------- MODAL HƯỚNG DẪN & CẤU HÌNH GOOGLE FIREBASE MIỄN PHÍ ----------
function showFirebaseSetupModal(opts) {
    var curCfg = (typeof FIREBASE_SYNC !== 'undefined') ? FIREBASE_SYNC.getActiveConfig() : null;
    var isLinked = !!curCfg;
    var overlay = createModal(
        '<div class="fb-guide-dialog">' +
            '<div class="fb-guide-header">' +
                '<span style="font-size:1.75rem;"></span>' +
                '<div>' +
                    '<h3 class="fb-guide-title">Lưu Trữ Google Firebase Miễn Phí</h3>' +
                    '<div style="font-size:0.75rem;color:#795548;">Spark Plan: 50.000 lượt đọc / 20.000 lượt ghi / ngày (100% Free)</div>' +
                '</div>' +
            '</div>' +

            '<div class="fb-step-list">' +
                '<div class="fb-step-item">' +
                    '<span class="fb-step-num">1</span>' +
                    '<div class="fb-step-text">' +
                        'Truy cập <b>Firebase Console</b> và tạo dự án mới (đặt tên ví dụ: <code>merge-camping-game</code>):<br>' +
                        '<a href="https://console.firebase.google.com/" target="_blank" class="fb-link-btn" rel="noreferrer">Mở Firebase Console ↗</a>' +
                    '</div>' +
                '</div>' +

                '<div class="fb-step-item">' +
                    '<span class="fb-step-num">2</span>' +
                    '<div class="fb-step-text">' +
                        'Vào menu <b>Authentication</b> -> Thẻ <b>Sign-in method</b> -> Chọn <b>Google</b> và bật <b>Enable</b>.' +
                    '</div>' +
                '</div>' +

                '<div class="fb-step-item">' +
                    '<span class="fb-step-num">3</span>' +
                    '<div class="fb-step-text">' +
                        'Vào menu <b>Firestore Database</b> -> Bấm <b>Create database</b> -> Chọn chế độ <b>Start in test mode</b>.' +
                    '</div>' +
                '</div>' +

                '<div class="fb-step-item">' +
                    '<span class="fb-step-num">4</span>' +
                    '<div class="fb-step-text">' +
                        'Bấm vào biểu tượng <b>Cài đặt dự án</b> (Project settings) -> Cuộn xuống mục <b>Your apps</b> -> Chọn Web <b>&lt;/&gt;</b> -> Sao chép đoạn <code>firebaseConfig = { ... }</code>.' +
                    '</div>' +
                '</div>' +

                '<div class="fb-step-item">' +
                    '<span class="fb-step-num">5</span>' +
                    '<div class="fb-step-text">' +
                        'Dán mã cấu hình của bạn vào ô dưới đây (hoặc dán trực tiếp vào file <code>js/config.js</code>):' +
                        '<textarea id="fb-config-input" class="g-modal-textarea" rows="3" placeholder="Dán đoạn firebaseConfig = { apiKey: &quot;...&quot;, projectId: &quot;...&quot; } vào đây...">' +
                            (curCfg ? JSON.stringify(curCfg, null, 2) : '') +
                        '</textarea>' +
                    '</div>' +
                '</div>' +
            '</div>' +
        '</div>' +

        '<div class="modal-buttons" style="flex-direction:row;gap:8px;margin-top:8px;flex-shrink:0;">' +
            '<button class="modal-btn primary" id="fb-apply-cfg-btn" style="flex:2;height:42px;font-size:0.875rem;">Kích Hoạt</button>' +
            (isLinked ? '<button class="modal-btn danger-btn" id="fb-clear-cfg-btn" style="flex:1;height:42px;font-size:0.8125rem;">Hủy</button>' : '') +
        '</div>',
        'google-auth-box',
        'FIREBASE CLOUD'
    );

    var configInput = overlay.querySelector('#fb-config-input');
    var applyBtn = overlay.querySelector('#fb-apply-cfg-btn');
    var clearBtn = overlay.querySelector('#fb-clear-cfg-btn');
    var closeBtn = overlay.querySelector('#popup-close-icon-btn');

    if (closeBtn) {
        closeBtn.onclick = function () {
            closeModal();
            openSettingsModal(opts);
        };
    }

    if (clearBtn) {
        clearBtn.onclick = function () {
            if (typeof FIREBASE_SYNC !== 'undefined') {
                FIREBASE_SYNC.clearConfig();
                showToast('Đã xóa cấu hình Firebase.');
                closeModal();
                openSettingsModal(opts);
            }
        };
    }

    if (applyBtn && configInput) {
        applyBtn.onclick = function () {
            var rawText = (configInput.value || '').trim();
            if (!rawText) {
                showToast('Vui lòng dán mã cấu hình!');
                configInput.focus();
                return;
            }

            if (typeof FIREBASE_SYNC !== 'undefined') {
                var res = FIREBASE_SYNC.saveConfig(rawText);
                if (res.success) {
                    showToast('Kích hoạt Firebase thành công!');
                    closeModal();
                    openSettingsModal(opts);
                } else {
                    showToast('Cấu hình không hợp lệ!');
                }
            }
        };
    }
}

// ---------- MODAL ĐỔI ID NGƯỜI CHƠI & ĐỒNG BỘ ĐÁM MÂY ----------
function showEditPlayerIdModal(opts) {
    var curId = SAVE.playerId || generatePlayerId();
    var overlay = createModal(
        '<div class="popup-sub" style="margin-bottom:8px;">Đặt ID dễ nhớ cho tài khoản của bạn</div>' +
        '<div class="edit-id-dialog">' +
            '<div class="edit-id-desc">' +
                'Hệ thống sẽ kiểm tra và cập nhật trên <b>Đám Mây</b> nếu tên này chưa có ai sử dụng.' +
            '</div>' +

            '<div class="g-input-group">' +
                '<label class="g-input-label" for="new-player-id-input">ID Người Chơi Mới (3 - 16 ký tự):</label>' +
                '<input type="text" id="new-player-id-input" class="g-modal-input" maxlength="16" placeholder="ví dụ: CAMP-QUOCBAO" value="' + curId + '" style="text-transform:uppercase;font-weight:700;letter-spacing:0.8px;">' +
            '</div>' +

            '<div id="edit-id-msg-box" style="display:none;font-size:0.7813rem;font-weight:600;padding:6px 10px;border-radius:8px;margin-bottom:4px;"></div>' +

            '<div class="st-actions" style="margin-top:8px;">' +
                '<button class="st-act-btn green" id="btn-save-new-id">Lưu & Đồng Bộ</button>' +
                '<button class="st-act-btn blue" id="btn-cancel-edit-id">Quay lại</button>' +
            '</div>' +
        '</div>',
        'settings-popup-box',
        'ĐỔI ID'
    );

    var input = overlay.querySelector('#new-player-id-input');
    var saveBtn = overlay.querySelector('#btn-save-new-id');
    var cancelBtn = overlay.querySelector('#btn-cancel-edit-id');
    var msgBox = overlay.querySelector('#edit-id-msg-box');

    if (cancelBtn) {
        cancelBtn.onclick = function () {
            closeModal();
            openSettingsModal(opts);
        };
    }

    if (input) {
        setTimeout(function () { input.focus(); }, 150);
        input.addEventListener('input', function () {
            input.value = input.value.toUpperCase().replace(/[^A-Z0-9_-]/g, '');
        });
    }

    if (saveBtn && input) {
        saveBtn.onclick = function () {
            var newId = (input.value || '').trim().toUpperCase();
            if (!newId || newId.length < 3) {
                msgBox.style.display = 'block';
                msgBox.style.background = '#ffebee';
                msgBox.style.color = '#c62828';
                msgBox.innerText = 'ID phải có ít nhất 3 ký tự!';
                input.focus();
                return;
            }

            if (!/^[A-Z0-9_-]{3,16}$/.test(newId)) {
                msgBox.style.display = 'block';
                msgBox.style.background = '#ffebee';
                msgBox.style.color = '#c62828';
                msgBox.innerText = 'ID chỉ được chứa chữ cái, số và dấu gạch (-)!';
                input.focus();
                return;
            }

            if (newId === curId) {
                closeModal();
                openSettingsModal(opts);
                return;
            }

            saveBtn.disabled = true;
            setBtnText(saveBtn, 'Đang kiểm tra...');

            if (typeof FIREBASE_SYNC !== 'undefined' && FIREBASE_SYNC.isConfigured()) {
                FIREBASE_SYNC.claimPlayerId(newId, curId, function (success, resultOrMsg) {
                    saveBtn.disabled = false;
                    setBtnText(saveBtn, 'Lưu & Đồng Bộ');
                    if (success) {
                        SAVE.playerId = newId;
                        saveGame();
                        if (FIREBASE_SYNC.getCurrentUser()) {
                            FIREBASE_SYNC.save(SAVE);
                        }
                        showToast('Đã đổi ID thành công: ' + newId, '#2e7d32');
                        closeModal();
                        openSettingsModal(opts);
                    } else {
                        msgBox.style.display = 'block';
                        msgBox.style.background = '#ffebee';
                        msgBox.style.color = '#c62828';
                        msgBox.innerText = resultOrMsg;
                    }
                });
            } else {
                SAVE.playerId = newId;
                saveGame();
                showToast('Đã đổi ID thành công: ' + newId, '#2e7d32');
                closeModal();
                openSettingsModal(opts);
            }
        };
    }
}

// ==========================================
// MÀN HÌNH "TRẠI CỦA BẠN" (MY CAMP SCREEN)
// ==========================================
var myCampState = {
    panX: 0,
    panY: 0,
    zoom: 1.0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    startPanX: 0,
    startPanY: 0,
    isPinching: false,
    startPinchDist: 0,
    startPinchZoom: 1.0,
    hasMoved: false,
    initialized: false
};

function applyMyCampTransform(smooth) {
    var stage = document.getElementById('mycamp-stage');
    if (!stage) return;
    if (smooth) {
        stage.style.transition = 'transform 0.28s cubic-bezier(0.2, 0.9, 0.3, 1)';
        setTimeout(function () {
            if (stage) stage.style.transition = '';
        }, 300);
    } else {
        stage.style.transition = '';
    }
    stage.style.transform = 'translate(' + myCampState.panX + 'px, ' + myCampState.panY + 'px) scale(' + myCampState.zoom + ')';
}

function setMyCampZoom(targetZoom, smooth) {
    var cfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;
    var vp = (cfg && cfg.viewport) ? cfg.viewport : {};
    var minZ = vp.minZoom !== undefined ? vp.minZoom : 0.7;
    var maxZ = vp.maxZoom !== undefined ? vp.maxZoom : 1.4;
    var clamped = Math.min(maxZ, Math.max(minZ, targetZoom));
    myCampState.zoom = Math.round(clamped * 1000) / 1000;
    applyMyCampTransform(smooth);
}

function setMyCampPan(x, y, smooth) {
    var limitX = Math.max(300, (typeof window !== 'undefined' && window.innerWidth ? window.innerWidth * 0.8 : 300));
    var limitY = Math.max(350, (typeof window !== 'undefined' && window.innerHeight ? window.innerHeight * 0.8 : 350));
    myCampState.panX = Math.min(limitX, Math.max(-limitX, Math.round(x)));
    myCampState.panY = Math.min(limitY, Math.max(-limitY, Math.round(y)));
    applyMyCampTransform(smooth);
}

function resetMyCampView(smooth) {
    var cfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;
    var vp = (cfg && cfg.viewport) ? cfg.viewport : {};
    myCampState.panX = vp.initialPanX !== undefined ? vp.initialPanX : 0;
    myCampState.panY = vp.initialPanY !== undefined ? vp.initialPanY : 0;
    myCampState.zoom = vp.defaultZoom !== undefined ? vp.defaultZoom : 1.0;
    applyMyCampTransform(smooth !== false);
}

function initMyCampViewportInteractions() {
    var viewport = document.getElementById('mycamp-viewport');
    if (!viewport || viewport._panZoomInit) return;
    viewport._panZoomInit = true;

    // --- MOUSE DRAG ---
    viewport.addEventListener('mousedown', function (e) {
        if (e.button !== 0) return;
        var cfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;
        if (cfg && cfg.viewport && cfg.viewport.enablePan === false) return;

        myCampState.isDragging = true;
        myCampState.hasMoved = false;
        myCampState.dragStartX = e.clientX;
        myCampState.dragStartY = e.clientY;
        myCampState.startPanX = myCampState.panX;
        myCampState.startPanY = myCampState.panY;
        viewport.classList.add('is-grabbing');
    });

    window.addEventListener('mousemove', function (e) {
        if (!myCampState.isDragging) return;
        var dx = e.clientX - myCampState.dragStartX;
        var dy = e.clientY - myCampState.dragStartY;
        if (Math.abs(dx) > 3 || Math.abs(dy) > 3) myCampState.hasMoved = true;
        setMyCampPan(myCampState.startPanX + dx, myCampState.startPanY + dy, false);
    });

    function endMouseDrag() {
        if (myCampState.isDragging) {
            myCampState.isDragging = false;
            viewport.classList.remove('is-grabbing');
        }
    }
    window.addEventListener('mouseup', endMouseDrag);

    // --- MOUSE WHEEL ZOOM ---
    viewport.addEventListener('wheel', function (e) {
        var cfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;
        if (cfg && cfg.viewport && cfg.viewport.enableZoom === false) return;
        e.preventDefault();
        var delta = -Math.sign(e.deltaY) * 0.08;
        setMyCampZoom(myCampState.zoom + delta, false);
    }, { passive: false });

    // --- TOUCH DRAG & PINCH-ZOOM ---
    viewport.addEventListener('touchstart', function (e) {
        var cfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;
        if (e.touches.length === 1) {
            if (cfg && cfg.viewport && cfg.viewport.enablePan === false) return;
            myCampState.isDragging = true;
            myCampState.isPinching = false;
            myCampState.hasMoved = false;
            myCampState.dragStartX = e.touches[0].clientX;
            myCampState.dragStartY = e.touches[0].clientY;
            myCampState.startPanX = myCampState.panX;
            myCampState.startPanY = myCampState.panY;
        } else if (e.touches.length === 2) {
            if (cfg && cfg.viewport && cfg.viewport.enableZoom === false) return;
            myCampState.isDragging = false;
            myCampState.isPinching = true;
            var t1 = e.touches[0], t2 = e.touches[1];
            myCampState.startPinchDist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            myCampState.startPinchZoom = myCampState.zoom;
        }
    }, { passive: false });

    viewport.addEventListener('touchmove', function (e) {
        if (e.cancelable) e.preventDefault();
        if (myCampState.isPinching && e.touches.length === 2) {
            var t1 = e.touches[0], t2 = e.touches[1];
            var dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
            if (myCampState.startPinchDist > 0) {
                var factor = dist / myCampState.startPinchDist;
                setMyCampZoom(myCampState.startPinchZoom * factor, false);
            }
        } else if (myCampState.isDragging && e.touches.length === 1) {
            var dx = e.touches[0].clientX - myCampState.dragStartX;
            var dy = e.touches[0].clientY - myCampState.dragStartY;
            if (Math.abs(dx) > 3 || Math.abs(dy) > 3) myCampState.hasMoved = true;
            setMyCampPan(myCampState.startPanX + dx, myCampState.startPanY + dy, false);
        }
    }, { passive: false });

    function endTouch(e) {
        if (e.touches.length === 1) {
            myCampState.isPinching = false;
            myCampState.isDragging = true;
            myCampState.dragStartX = e.touches[0].clientX;
            myCampState.dragStartY = e.touches[0].clientY;
            myCampState.startPanX = myCampState.panX;
            myCampState.startPanY = myCampState.panY;
        } else if (e.touches.length === 0) {
            myCampState.isDragging = false;
            myCampState.isPinching = false;
        }
    }
    viewport.addEventListener('touchend', endTouch);
    viewport.addEventListener('touchcancel', endTouch);

    // Double-click to reset view to center
    viewport.addEventListener('dblclick', function () {
        resetMyCampView(true);
    });
}

// Bật tính năng vuốt ve thú cưng tặng Vàng ngay khi người chơi bắt đầu dựng Trại (đã qua Màn 1 hoặc có món nâng cấp đầu tiên)
function isPetRewardFeatureUnlocked() {
    if (typeof SAVE === 'undefined' || !SAVE) return false;
    if (SAVE.mahjong && (SAVE.mahjong.highestCleared || 0) >= 1) return true;
    if (Array.isArray(SAVE.campItems) && SAVE.campItems.length > 0) return true;
    return false;
}
window.isPetRewardFeatureUnlocked = isPetRewardFeatureUnlocked;

var myCampGoldenSpeechTimer = null;
var myCampSplashObserver = null;
var myCampPlayGuideUnlockedAfterSpeech = false;

function showMyCampPlayHandGuide() {
    var screen = document.getElementById('my-camp-screen');
    if (!screen || screen.style.display === 'none') return;
    if (document.getElementById('modal-overlay')) return;
    if (document.getElementById('mycamp-golden-speech')) return;
    if (isPetRewardFeatureUnlocked()) return;

    var playBtn = document.getElementById('btn-mycamp-play');
    if (!playBtn) return;
    playBtn.classList.add('hint-pulse');
    if (typeof showTutorialHandTap === 'function') {
        showTutorialHandTap(playBtn, 'mycamp_play', true);
    }
}

function maybeRestoreMyCampPlayHandGuide() {
    if (!myCampPlayGuideUnlockedAfterSpeech) return;
    setTimeout(function () {
        showMyCampPlayHandGuide();
    }, 80);
}

function hideMyCampGoldenSpeech(pointToPlayAfter) {
    if (myCampGoldenSpeechTimer) {
        clearTimeout(myCampGoldenSpeechTimer);
        myCampGoldenSpeechTimer = null;
    }
    if (myCampSplashObserver) {
        try { myCampSplashObserver.disconnect(); } catch (e) {}
        myCampSplashObserver = null;
    }
    var bubble = document.getElementById('mycamp-golden-speech');
    if (bubble && bubble.parentNode) {
        bubble.parentNode.removeChild(bubble);
    }
    var stage = document.getElementById('mycamp-stage');
    if (stage) stage.classList.remove('has-golden-speech');

    if (pointToPlayAfter) {
        myCampPlayGuideUnlockedAfterSpeech = true;
        showMyCampPlayHandGuide();
    }
}

function runAfterSplashReady(callback) {
    function isBootOverlayBlocking() {
        var sp = document.getElementById('splash-screen');
        if (sp && !sp.classList.contains('is-hiding')) return true;
        var intro = document.getElementById('intro-story-overlay');
        if (intro && !intro.classList.contains('is-closing')) return true;
        return false;
    }

    if (!isBootOverlayBlocking()) {
        setTimeout(callback, 180);
        return;
    }
    var fired = false;
    var fallbackTimer = null;
    function fireOnce() {
        if (fired) return;
        if (document.getElementById('intro-story-overlay') && !document.getElementById('intro-story-overlay').classList.contains('is-closing')) {
            // Người chơi vẫn đang xem chuỗi 4 tranh Intro cốt truyện -> chờ xem xong mới cho Golden chào mừng ở Home
            return;
        }
        fired = true;
        if (fallbackTimer) {
            clearTimeout(fallbackTimer);
            fallbackTimer = null;
        }
        if (myCampSplashObserver) {
            try { myCampSplashObserver.disconnect(); } catch (e) {}
            myCampSplashObserver = null;
        }
        setTimeout(callback, 240);
    }
    if (typeof MutationObserver !== 'undefined') {
        myCampSplashObserver = new MutationObserver(function () {
            if (!isBootOverlayBlocking()) {
                fireOnce();
            }
        });
        myCampSplashObserver.observe(document.getElementById('game-app') || document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['class']
        });
    }
    // Dự phòng tối đa cho Splash nếu không có Intro cốt truyện đang mở (5.6s)
    fallbackTimer = setTimeout(function () {
        if (!document.getElementById('intro-story-overlay')) {
            fireOnce();
        }
    }, 5600);
}

function showMyCampGoldenWelcome(autoHideMs, guidePlayOnClose) {
    hideMyCampGoldenSpeech(false);
    var screen = document.getElementById('my-camp-screen');
    var stage = document.getElementById('mycamp-stage');
    if (!screen || screen.style.display === 'none' || !stage) return;
    if (document.getElementById('modal-overlay')) return;

    var activePetId = (typeof SAVE !== 'undefined' && SAVE && SAVE.activePet) ? SAVE.activePet : 'character01';
    if (activePetId !== 'character01') return;

    var shouldGuidePlay = (guidePlayOnClose !== undefined) ? !!guidePlayOnClose : !isPetRewardFeatureUnlocked();
    if (shouldGuidePlay) {
        // Trong 5s Golden đang nói lời chào, tạm ẩn ngón tay ở nút Play để người chơi tập trung đọc thoại trước
        if (typeof clearTutorialHand === 'function') clearTutorialHand();
        var playBtnInit = document.getElementById('btn-mycamp-play');
        if (playBtnInit) playBtnInit.classList.remove('hint-pulse');
    }

    var cfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;
    var petCfg = (cfg && cfg.pets && cfg.pets['character01']) ? cfg.pets['character01'] : { left: 108, top: 320, width: 76, height: 90 };
    var bgHeight = (cfg && cfg.background && cfg.background.height) ? cfg.background.height : 569;

    var petLeft = (typeof petCfg.left === 'number' ? petCfg.left : 108);
    var petWidth = (typeof petCfg.width === 'number' ? petCfg.width : 76);
    var petTopY = (typeof petCfg.top === 'number' ? petCfg.top : 320);
    // Tọa độ tâm của đồng xu vàng (#mycamp-pet-ready-coin: top -20px, cao 24px, căn giữa theo chiều ngang pet)
    var coinCenterX = petLeft + Math.round(petWidth * 0.5);
    var coinCenterY = petTopY - 8;

    var welcomeText = (typeof I18N !== 'undefined' && typeof I18N.t === 'function' && I18N.t('npc.welcome_mycamp') !== 'npc.welcome_mycamp')
        ? I18N.t('npc.welcome_mycamp')
        : 'Chào mừng bạn đến khu trại, hãy ghép đồ và giúp Golden có 1 khu trại đẹp nhé!';

    var bubble = document.createElement('div');
    bubble.id = 'mycamp-golden-speech';
    bubble.className = 'npc-speech-bubble mycamp-golden-speech';
    bubble.title = 'Chạm để đóng';
    bubble.innerHTML =
        '<div class="talk-bg-3slice" aria-hidden="true">' +
            '<div class="t3-left"></div>' +
            '<div class="t3-mid"></div>' +
            '<div class="t3-right"></div>' +
        '</div>' +
        '<div class="npc-speech-text mycamp-golden-speech-text"></div>';

    var txtEl = bubble.querySelector('.mycamp-golden-speech-text');
    if (txtEl) txtEl.textContent = welcomeText;

    bubble.addEventListener('click', function (e) {
        e.stopPropagation();
        if (typeof playSound === 'function') playSound('tap');
        hideMyCampGoldenSpeech(shouldGuidePlay);
    });
    bubble.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    bubble.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });

    stage.classList.add('has-golden-speech');
    stage.appendChild(bubble);

    // Đặt đầu nhọn mũi tên của talk_bg_left (pixel X=5, Y=133 trên ảnh gốc 101x185) khớp đúng vị trí đồng xu vàng
    var bH = bubble.offsetHeight || 61;
    var tipOffsetX = Math.round(bH * (5 / 185));
    var tipOffsetFromBottom = Math.round(bH * ((185 - 133) / 185));
    bubble.style.left = Math.max(16, coinCenterX - tipOffsetX) + 'px';
    bubble.style.bottom = Math.max(60, (bgHeight - coinCenterY) - tipOffsetFromBottom) + 'px';

    // Nhún nhẹ chú chó Golden chào mừng người chơi
    var petEl = document.getElementById('mycamp-anim-pet');
    if (petEl) {
        petEl.style.transition = 'transform 0.22s cubic-bezier(0.18, 0.89, 0.32, 1.28)';
        petEl.style.transform = 'scale(1.12) translateY(-5px)';
        setTimeout(function () {
            if (petEl && !petHoldState.isHolding) petEl.style.transform = '';
        }, 280);
    }

    var duration = (typeof autoHideMs === 'number') ? autoHideMs : 5000;
    if (duration > 0) {
        myCampGoldenSpeechTimer = setTimeout(function () {
            hideMyCampGoldenSpeech(shouldGuidePlay);
        }, duration);
    }
}
window.showMyCampGoldenWelcome = showMyCampGoldenWelcome;
window.hideMyCampGoldenSpeech = hideMyCampGoldenSpeech;

var _cloudTransitionBusy = false;
var _cloudCurtainsPredecoded = false;

function predecodeCloudCurtains() {
    if (_cloudCurtainsPredecoded) return;
    _cloudCurtainsPredecoded = true;
    var overlay = document.getElementById('cloud-transition-overlay');
    if (!overlay) return;
    overlay.querySelectorAll('img.cloud-curtain').forEach(function (im) {
        if (typeof im.decode === 'function') {
            im.decode().catch(function () {});
        }
    });
}
if (typeof window !== 'undefined') {
    window.addEventListener('load', function () { setTimeout(predecodeCloudCurtains, 200); });
}

function playCloudScreenTransition(onMidpointSwap, onFinished) {
    var overlay = document.getElementById('cloud-transition-overlay');
    if (!overlay) {
        if (typeof onMidpointSwap === 'function') onMidpointSwap();
        if (typeof onFinished === 'function') onFinished();
        return;
    }
    if (_cloudTransitionBusy) return;
    _cloudTransitionBusy = true;

    overlay.classList.remove('is-closing', 'is-opening');
    overlay.classList.add('is-active');

    requestAnimationFrame(function () {
        requestAnimationFrame(function () {
            overlay.classList.add('is-closing');
            if (typeof playSound === 'function') playSound('cloud_whoosh');

            // Đợi 2 rèm mây trượt vào khít (350ms) -> lặng lẽ đổi màn hình bên dưới khi mây đang đứng yên
            setTimeout(function () {
                try {
                    if (typeof onMidpointSwap === 'function') onMidpointSwap();
                } catch (e) {}

                // Chờ 2 frame sau khi render màn mới xong rồi mới bắt đầu rút mây để 0 khựng khung hình!
                requestAnimationFrame(function () {
                    setTimeout(function () {
                        overlay.classList.remove('is-closing');
                        overlay.classList.add('is-opening');

                        setTimeout(function () {
                            overlay.classList.remove('is-active', 'is-opening');
                            _cloudTransitionBusy = false;
                            if (typeof onFinished === 'function') onFinished();
                        }, 400);
                    }, 55);
                });
            }, 355);
        });
    });
}
window.playCloudScreenTransition = playCloudScreenTransition;

function _doOpenMyCampImmediate(opts) {
    opts = opts || {};
    var screen = document.getElementById('my-camp-screen');
    if (!screen) return;

    if (typeof clearTutorialHand === 'function') clearTutorialHand();
    var myCampBtn = document.getElementById('btn-my-camp');
    if (myCampBtn) myCampBtn.classList.remove('hint-pulse');
    if (typeof hideNpcBubble === 'function') hideNpcBubble();
    hideMyCampGoldenSpeech();
    if (!opts.isInitialBoot && typeof SAVE !== 'undefined' && SAVE && !SAVE.tutTentLv4Seen) {
        SAVE.tutTentLv4Seen = true;
        if (typeof saveGame === 'function') saveGame();
    }

    reconcileMyCampEquipped();
    initMyCampViewportInteractions();

    if (!myCampState.initialized) {
        resetMyCampView(false);
        myCampState.initialized = true;
    }

    screen.style.display = 'block';
    document.body.classList.remove('is-mahjong-active');
    if (!opts.isInitialBoot && typeof saveLastActiveScreen === 'function') {
        saveLastActiveScreen('camp');
    }
    flushCampQuestAnimQueue();
    if (window.MAHJONG && typeof window.MAHJONG.clearIdleHint === 'function') {
        window.MAHJONG.clearIdleHint();
    }
    screen.querySelectorAll('.backdrop-cloud[data-src]').forEach(function (el) {
        var s = el.getAttribute('data-src');
        if (s) {
            el.setAttribute('src', s);
            el.removeAttribute('data-src');
        }
    });
    renderMyCampScene();
    if (typeof updateCampJourneyBadge === 'function') updateCampJourneyBadge();
    if (typeof updateUIStats === 'function') updateUIStats();
    if (typeof updateBookBadge === 'function') updateBookBadge();
    if (typeof updateStarChestUI === 'function') updateStarChestUI();
    if (window.VISUAL_FX && typeof window.VISUAL_FX.resumeCampPixiFx === 'function') {
        window.VISUAL_FX.resumeCampPixiFx();
    }

    if (typeof opts.onSwapped === 'function') opts.onSwapped();
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.onEnteredMyCamp === 'function') {
        ONBOARDING.onEnteredMyCamp(opts);
    }

    var pendingRevealsNow = (typeof getPendingRevealCampItems === 'function') ? getPendingRevealCampItems() : [];
    if (pendingRevealsNow.length > 0) {
        hideMyCampGoldenSpeech(false);
        if (Math.abs(myCampState.panX) > 20 || Math.abs(myCampState.panY) > 20 || Math.abs(myCampState.zoom - 1) > 0.08) {
            resetMyCampView(true);
        }
        if (opts.isInitialBoot) {
            runAfterSplashReady(function () {
                if (typeof schedulePendingCampRevealSequence === 'function') {
                    schedulePendingCampRevealSequence(220);
                }
            });
        } else if (typeof schedulePendingCampRevealSequence === 'function') {
            schedulePendingCampRevealSequence(opts.instant ? 180 : 480);
        }
    } else if (opts.isInitialBoot) {
        if (!isPetRewardFeatureUnlocked()) {
            var playBtnBoot = document.getElementById('btn-mycamp-play');
            if (playBtnBoot) playBtnBoot.classList.remove('hint-pulse');
            runAfterSplashReady(function () {
                if (!isPetRewardFeatureUnlocked()) {
                    showMyCampGoldenWelcome(5000, true);
                }
            });
        }
    }
}

function openMyCamp(opts) {
    opts = opts || {};
    var screen = document.getElementById('my-camp-screen');
    if (!screen) return;

    var alreadyOpen = (screen.style.display !== 'none');
    if (opts.isInitialBoot || opts.instant || alreadyOpen) {
        if (!opts.silent && !opts.isInitialBoot && typeof playSound === 'function') playSound('click');
        _doOpenMyCampImmediate(opts);
        return;
    }

    playCloudScreenTransition(function () {
        _doOpenMyCampImmediate(opts);
    });
}

function _doCloseMyCampImmediate(opts) {
    opts = opts || {};
    var screen = document.getElementById('my-camp-screen');
    if (!screen) return;
    myCampPlayGuideUnlockedAfterSpeech = false;
    hideMyCampGoldenSpeech(false);
    if (typeof clearTutorialHand === 'function') clearTutorialHand();
    if (typeof flushPendingCampRevealsImmediate === 'function' && flushPendingCampRevealsImmediate()) {
        if (typeof renderMyCampScene === 'function') renderMyCampScene();
    }
    screen.style.display = 'none';
    document.body.classList.add('is-mahjong-active');
    if (!opts.isInitialBoot && typeof saveLastActiveScreen === 'function') {
        saveLastActiveScreen('mahjong');
    }
    clearCampAutoUpgradeTimers();
    updateCampQuestProgressUI();
    setTimeout(function () {
        if (document.body.classList.contains('is-mahjong-active')) {
            advanceCampQuestCards(0);
        }
    }, 260);

    var playBtn = document.getElementById('btn-mycamp-play');
    if (playBtn) playBtn.classList.remove('hint-pulse');

    stopCampAnimators();
    if (typeof window.updateMyCampNotifyBadge === 'function') {
        window.updateMyCampNotifyBadge();
    }
    if (window.VISUAL_FX && typeof window.VISUAL_FX.pauseCampPixiFx === 'function') {
        window.VISUAL_FX.pauseCampPixiFx();
    }

    if (typeof opts.onSwapped === 'function') opts.onSwapped();
    if (typeof window.MAHJONG !== 'undefined') {
        if (typeof window.MAHJONG.syncCompanionPet === 'function') {
            window.MAHJONG.syncCompanionPet(SAVE && SAVE.activePet);
        }
        if (typeof window.MAHJONG.renderBoard === 'function') {
            window.MAHJONG.renderBoard();
        }
    }
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.onClosedMyCamp === 'function') {
        ONBOARDING.onClosedMyCamp(function (newLv) {
            if (typeof triggerLevelUp === 'function') {
                setTimeout(function () { triggerLevelUp(newLv); }, 260);
            }
        });
    }
    if (typeof scheduleHint === 'function' && typeof ONBOARDING !== 'undefined' && ONBOARDING.isLv1TutorialActive && ONBOARDING.isLv1TutorialActive()) {
        setTimeout(function () { scheduleHint(); }, 120);
    }
}

function closeMyCamp(opts) {
    opts = opts || {};
    var screen = document.getElementById('my-camp-screen');
    if (!screen) return;

    var alreadyClosed = (screen.style.display === 'none');
    if (opts.instant || alreadyClosed) {
        if (!opts.silent && !alreadyClosed && typeof playSound === 'function') playSound('click');
        _doCloseMyCampImmediate(opts);
        return;
    }

    playCloudScreenTransition(function () {
        _doCloseMyCampImmediate(opts);
    });
}

var campAnimTimers = {};
var petHoldState = {
    isHolding: false,
    timer: null
};

// ==========================================
// LIVING ISLAND: HỆ THỐNG MULTI-NPC ĐI DẠO 4 HƯỚNG, TRÒ CHUYỆN & TỰ NGỒI GHẾ THƯ GIÃN
// ==========================================
var campNpcImgCache = {};
function getCampNpcCachedImage(src) {
    if (!src) return null;
    if (!campNpcImgCache[src]) {
        var im = new Image();
        im.src = src;
        campNpcImgCache[src] = im;
    }
    return campNpcImgCache[src];
}

// Tọa độ chân đế mở đầu cho các NPC sở hữu (nằm gọn trong vùng đỏ bao quanh Lều/Ghế/Bàn/Bếp)
var CAMP_ISLAND_SPAWN_SPOTS = [
    { x: 146, y: 392, wp: 1 }, // 0: Lối cỏ trái giữa (trước cửa lều)
    { x: 338, y: 404, wp: 5 }, // 1: Lối cỏ phải (bên phải bàn)
    { x: 234, y: 462, wp: 3 }, // 2: Lối cỏ trước bếp lửa
    { x: 304, y: 366, wp: 7 }, // 3: Lối cỏ sau ghế 2 ven suối
    { x: 112, y: 356, wp: 0 }, // 4: Bãi cỏ trái bên cạnh lều
    { x: 294, y: 444, wp: 4 }  // 5: Lối cỏ trước phải bàn
];

// Đồ thị đường đi vòng khép kín 100% nằm bên trong vùng đỏ đã khoanh (vòng quanh cụm Ghế 1 + Ghế 2 + Bàn + Bếp)
var CAMP_ROAM_NODES = [
    { x: 112, y: 356, edges: [1] },           // 0: Góc cỏ trái bên cạnh lều
    { x: 146, y: 392, edges: [0, 2, 8, 10] }, // 1: Lối cỏ trái giữa (trước cửa lều)
    { x: 186, y: 432, edges: [1, 3, 10] },    // 2: Lối cỏ trái dưới
    { x: 234, y: 462, edges: [2, 4] },        // 3: Lối cỏ giữa phía trước
    { x: 294, y: 444, edges: [3, 5] },        // 4: Lối cỏ phải dưới (trước bàn)
    { x: 338, y: 404, edges: [4, 6, 7] },     // 5: Lối cỏ phải giữa (bên phải bàn)
    { x: 368, y: 372, edges: [5, 7] },        // 6: Góc cỏ phải gần SUP & nấm
    { x: 304, y: 366, edges: [5, 6, 8, 11] }, // 7: Lối cỏ sau ghế 2 ven suối
    { x: 242, y: 344, edges: [1, 7, 9, 11] }, // 8: Ngã tư giữa (giữa lều & ghế 2)
    { x: 232, y: 314, edges: [8] },           // 9: Nhánh cỏ trên (giữa lều & cầu gỗ)
    { x: 174, y: 406, edges: [1, 2] },        // 10: Điểm dừng ngay ngoài Ghế 1 (tự ngồi ghế)
    { x: 288, y: 362, edges: [7, 8] }         // 11: Điểm dừng ngay sau Ghế 2 (tự ngồi ghế)
];

var CAMP_ROAM_SCENIC_IDS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

// Các điểm đứng ngắm vật phẩm gần nhất nằm trong vùng cỏ an toàn, thoáng mắt không che khuất món đồ
var CAMP_REVEAL_STAND_SPOTS = {
    table:  { nodes: [5, 3, 4], itemCenterX: 273 },
    drink:  { nodes: [5, 3, 4], itemCenterX: 265 },
    flower: { nodes: [5, 3, 4], itemCenterX: 288 },
    chair:  { nodes: [1, 7, 2], itemCenterX: 236 },
    tent:   { nodes: [1, 0, 8], itemCenterX: 178 },
    stove:  { nodes: [2, 4, 3], itemCenterX: 222 },
    lamp:   { nodes: [8, 9, 7], itemCenterX: 236 }
};

var CAMP_REVEAL_CHEER_LINES = {
    table:  ['Bàn mới đẹp quá!', 'Bày tiệc thôi nào!', 'Tuyệt vời quá đi!'],
    drink:  ['Đồ uống ngon quá!', 'Nhâm nhi thôi nào!', 'Mát lạnh thích quá!'],
    flower: ['Hoa trên bàn xinh quá!', 'Thơm ngát luôn nè!', 'Góc bàn đẹp mê ly!'],
    chair:  ['Ghế mới êm quá!', 'Ngồi chill thích lắm!', 'Xịn quá trời luôn!'],
    tent:   ['Lều mới xịn quá!', 'Trại đẹp mê ly!', 'Tuyệt quá chủ trại!'],
    stove:  ['Có bếp lửa ấm rồi!', 'Nướng BBQ thôi nào!', 'Lửa trại đẹp quá!'],
    lamp:   ['Đèn mới sáng rực!', 'Lung linh quá đi!', 'Đẹp xuất sắc luôn!']
};

var _campRevealRunning = false;
var _campRevealTimers = [];

function clearCampRevealTimers() {
    while (_campRevealTimers.length > 0) {
        clearTimeout(_campRevealTimers.pop());
    }
}

function scheduleCampRevealTimer(fn, ms) {
    var tid = setTimeout(function () {
        var idx = _campRevealTimers.indexOf(tid);
        if (idx !== -1) _campRevealTimers.splice(idx, 1);
        fn();
    }, ms);
    _campRevealTimers.push(tid);
    return tid;
}

// Hoàn tất tức thì các món còn nằm trong hàng chờ (dùng khi người chơi mở Popup Đồ Cắm Trại hoặc rời khỏi Trại giữa chừng)
function flushPendingCampRevealsImmediate() {
    clearCampRevealTimers();
    _campRevealRunning = false;
    if (typeof campRoamState !== 'undefined' && campRoamState) {
        campRoamState.revealActive = false;
    }
    var pending = (typeof getPendingRevealCampItems === 'function') ? getPendingRevealCampItems() : [];
    if (!pending.length || typeof SAVE === 'undefined' || !SAVE) {
        if (typeof updateMahjongCampRevealBadge === 'function') updateMahjongCampRevealBadge(0, false);
        return false;
    }
    var items = Array.isArray(SAVE.campItems) ? SAVE.campItems : [];
    pending.forEach(function (itemId) {
        if (typeof removePendingRevealItem === 'function') removePendingRevealItem(itemId);
        var matchEntry = items.find(function (it) { return it && it.id === itemId; });
        if (matchEntry && typeof equipItemInMyCamp === 'function') {
            equipItemInMyCamp(matchEntry);
        }
    });
    if (typeof window !== 'undefined') window._pendingCampDropSlotKey = null;
    if (typeof updateMahjongCampRevealBadge === 'function') updateMahjongCampRevealBadge(0, false);
    if (typeof saveGame === 'function') saveGame(true);
    return true;
}
window.flushPendingCampRevealsImmediate = flushPendingCampRevealsImmediate;

function spawnCampRevealSparkleAndBanner(slotEl, itemName, isUpgrade) {
    var itemsContainer = document.getElementById('mycamp-items-container');
    if (!itemsContainer || !slotEl) return;

    var lx = parseFloat(slotEl.style.left) || 180;
    var ty = parseFloat(slotEl.style.top) || 300;
    var w = parseFloat(slotEl.style.width) || slotEl.offsetWidth || 72;
    var h = parseFloat(slotEl.style.height) || slotEl.offsetHeight || Math.round(w * 0.85);
    var cx = Math.round(lx + w * 0.5);
    var cy = Math.round(ty + h * 0.48);

    // 1. Vòng sáng & 6 ngôi sao lấp lánh bung tròn quanh vật phẩm
    var burst = document.createElement('div');
    burst.className = 'camp-reveal-sparkle-burst';
    burst.style.left = cx + 'px';
    burst.style.top = cy + 'px';

    var ring = document.createElement('div');
    ring.className = 'camp-reveal-ring';
    burst.appendChild(ring);

    var starDirs = [
        { rx: -42, ry: -32 },
        { rx: 42,  ry: -30 },
        { rx: -48, ry: 8 },
        { rx: 48,  ry: 10 },
        { rx: -22, ry: -46 },
        { rx: 24,  ry: -44 }
    ];
    starDirs.forEach(function (d, idx) {
        var st = document.createElement('img');
        st.src = 'assets/images_webp/ui/icon_star.webp';
        st.className = 'camp-reveal-star';
        st.alt = '';
        st.style.setProperty('--rx', d.rx + 'px');
        st.style.setProperty('--ry', d.ry + 'px');
        st.style.animationDelay = (idx * 25) + 'ms';
        burst.appendChild(st);
    });
    itemsContainer.appendChild(burst);

    // 2. Nhãn tên vật phẩm bay lên phía trên vật phẩm (tách hẳn khỏi bong bóng thoại của NPC bên cạnh)
    if (itemName) {
        var banner = document.createElement('div');
        banner.className = 'camp-reveal-banner-pop';
        banner.style.left = cx + 'px';
        banner.style.top = Math.max(44, ty - 26) + 'px';
        banner.textContent = (isUpgrade ? 'Nâng cấp: ' : 'Mới: ') + itemName;
        itemsContainer.appendChild(banner);
        setTimeout(function () {
            if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
        }, 1620);
    }

    setTimeout(function () {
        if (burst && burst.parentNode) burst.parentNode.removeChild(burst);
    }, 780);
}

// Thay thế / dựng mới vật phẩm TẠI CHỖ trên DOM (KHÔNG gọi renderMyCampScene để NPC không bị reset vị trí!)
function applyCampItemRevealInPlace(itemId, onSwapped) {
    var cfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[itemId] : null;
    if (!cfg || typeof SAVE === 'undefined' || !SAVE) {
        if (typeof removePendingRevealItem === 'function') removePendingRevealItem(itemId);
        if (typeof onSwapped === 'function') onSwapped();
        return;
    }

    var myCfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;
    var itemsArr = Array.isArray(SAVE.campItems) ? SAVE.campItems : [];
    var matchEntry = itemsArr.find(function (it) { return it && it.id === itemId; });
    if (!matchEntry) {
        if (typeof removePendingRevealItem === 'function') removePendingRevealItem(itemId);
        if (typeof onSwapped === 'function') onSwapped();
        return;
    }

    var slotKeys = (cfg.type === 'chair') ? ['chair1', 'chair2']
        : (cfg.type === 'drink' ? ['drink1', 'drink2'] : [cfg.type]);
    var eqBefore = SAVE.myCampEquipped || {};
    var hadEquippedBefore = (cfg.type === 'drink')
        ? !!eqBefore.drink
        : slotKeys.some(function (sk) { return !!eqBefore[sk]; });

    // Nếu thay ghế và có NPC tự ngồi trên ghế đó thì cho đứng dậy trước khi đổi mẫu ghế
    if (cfg.type === 'chair' && campRoamState && Array.isArray(campRoamState.actors)) {
        campRoamState.actors.forEach(function (act) {
            if (act && act.state === 'auto_sit' && (act.autoSitChair === 'chair1' || act.autoSitChair === 'chair2')) {
                unmountAutoSitFromChair(act.autoSitChair);
                var exNode = CAMP_ROAM_NODES[act.autoSitChair === 'chair1' ? 10 : 11];
                act.autoSitChair = null;
                act.autoSitCanvas = null;
                act.x = exNode.x;
                act.y = exNode.y;
                act.el.style.display = 'flex';
                act.state = 'idle';
                act.idleTimer = 1.2;
            }
        });
    }

    var oldImgsToPoof = [];
    slotKeys.forEach(function (sk) {
        var el = document.getElementById('mycamp-slot-' + sk);
        if (!el || el.style.display === 'none') return;
        var oldImg = el.querySelector('.mycamp-prop-img');
        if (oldImg) oldImgsToPoof.push(oldImg);
    });

    function commitDomSwap() {
        if (typeof removePendingRevealItem === 'function') removePendingRevealItem(itemId);
        if (typeof equipItemInMyCamp === 'function') equipItemInMyCamp(matchEntry);
        if (typeof window !== 'undefined') window._pendingCampDropSlotKey = null;
        if (typeof saveGame === 'function') saveGame(true);
        if (typeof updateMahjongCampRevealBadge === 'function') updateMahjongCampRevealBadge();
        if (typeof updateBookBadge === 'function') updateBookBadge();
        if (typeof updateStarChestUI === 'function') updateStarChestUI();

        // Nếu là đèn bão (lamp): đảm bảo cột đèn (#mycamp-decor-lamp) hiện lên đồng bộ
        if (cfg.type === 'lamp') {
            var poleEl = document.getElementById('mycamp-decor-lamp');
            if (poleEl) {
                poleEl.style.display = '';
                if (!poleEl.querySelector('.mycamp-prop-img')) {
                    var poleCfg = (myCfg && Array.isArray(myCfg.items))
                        ? myCfg.items.find(function (it) { return it && it.id === 'lamp'; })
                        : null;
                    var poleSrc = (poleCfg && poleCfg.src) ? poleCfg.src : 'assets/images_webp/items_khutrai/icon_den.webp';
                    var pImg = document.createElement('img');
                    pImg.src = poleSrc;
                    pImg.className = 'mycamp-prop-img';
                    pImg.style.cssText = 'width:100%;height:auto;object-fit:contain;';
                    pImg.alt = (poleCfg && poleCfg.name) ? poleCfg.name : 'Cột đèn';
                    poleEl.appendChild(pImg);
                }
            }
        }

        var primarySlotEl = null;
        slotKeys.forEach(function (sk, sIdx) {
            var slotEl = document.getElementById('mycamp-slot-' + sk);
            if (!slotEl) return;
            if (sIdx === 0) primarySlotEl = slotEl;

            var slotCfg = (myCfg && Array.isArray(myCfg.items))
                ? myCfg.items.find(function (it) { return it && it.type === 'slot' && it.slotKey === sk; })
                : null;
            var imgFit = (slotCfg && slotCfg.fit === 'contain')
                ? 'width:100%;height:100%;object-fit:contain;'
                : 'width:100%;height:auto;object-fit:contain;';

            slotEl.style.display = '';
            slotEl.classList.remove('is-placeholder-slot', 'is-empty-upgrade-slot');
            slotEl.removeAttribute('data-placeholder');
            slotEl.setAttribute('data-item-id', itemId);
            slotEl.title = cfg.name || '';
            if (slotCfg && slotCfg.zIndex !== undefined) {
                slotEl.style.zIndex = String(slotCfg.zIndex);
            }

            var propImg = slotEl.querySelector('.mycamp-prop-img');
            if (!propImg) {
                propImg = document.createElement('img');
                propImg.className = 'mycamp-prop-img';
                propImg.style.cssText = imgFit;
                slotEl.insertBefore(propImg, slotEl.firstChild);
            } else {
                if (typeof gsap !== 'undefined') {
                    gsap.killTweensOf(propImg);
                    gsap.set(propImg, { clearProps: 'transform,opacity,scale,scaleX,scaleY,x,y' });
                }
                propImg.style.transition = '';
                propImg.style.transform = '';
                propImg.style.opacity = '';
                propImg.style.cssText = imgFit;
            }
            propImg.src = cfg.path;
            propImg.alt = cfg.name || '';

            // Nếu là ghế đang có khách mời thủ công ngồi -> cập nhật lớp tay cầm ghế tương ứng mẫu mới
            if (sk === 'chair1' || sk === 'chair2') {
                var handOverlay = slotEl.querySelector('.mycamp-chair-hand-overlay');
                var newHandSrc = (myCfg && myCfg.chairSeatConfig && myCfg.chairSeatConfig.handLayers)
                    ? myCfg.chairSeatConfig.handLayers[itemId]
                    : null;
                if (handOverlay) {
                    if (newHandSrc) handOverlay.src = newHandSrc;
                    else if (handOverlay.parentNode) handOverlay.parentNode.removeChild(handOverlay);
                } else if (newHandSrc && slotEl.querySelector('.mycamp-chair-guest-canvas')) {
                    var hImg = document.createElement('img');
                    hImg.src = newHandSrc;
                    hImg.className = 'mycamp-chair-hand-overlay';
                    hImg.alt = '';
                    slotEl.appendChild(hImg);
                }
            }
        });

        if (typeof playSound === 'function') playSound('camp_equip');
        if (primarySlotEl) {
            spawnCampRevealSparkleAndBanner(primarySlotEl, cfg.name, hadEquippedBefore);
        }
        if (cfg.type === 'chair') {
            var ch2El = document.getElementById('mycamp-slot-chair2');
            if (ch2El) spawnCampRevealSparkleAndBanner(ch2El, '', hadEquippedBefore);
        }

        // Rơi đàn hồi từ trên xuống + hạt cỏ/bụi tiếp đất + cập nhật hiệu ứng PixiJS (lửa trại, ánh đèn) mà KHÔNG reset NPC!
        if (typeof VISUAL_FX !== 'undefined' && typeof VISUAL_FX.onCampSceneRendered === 'function') {
            VISUAL_FX.onCampSceneRendered(slotKeys);
        }

        if (typeof onSwapped === 'function') onSwapped();
    }

    // Nếu đang có vật phẩm cũ hoặc bãi đất mẫu -> thu nhỏ tan biến nhanh rồi đổi sang món mới
    if (oldImgsToPoof.length > 0) {
        if (typeof gsap !== 'undefined') {
            oldImgsToPoof.forEach(function (im) {
                gsap.killTweensOf(im);
                gsap.timeline()
                    .set(im, { transformOrigin: '50% 80%' })
                    .to(im, { scaleX: 1.12, scaleY: 0.86, duration: 0.06, ease: 'power1.out' })
                    .to(im, { scaleX: 0.16, scaleY: 0.16, opacity: 0, duration: 0.12, ease: 'power2.in' });
            });
        } else {
            oldImgsToPoof.forEach(function (im) {
                im.style.transition = 'transform 0.16s ease-in, opacity 0.16s ease-in';
                im.style.transform = 'scale(0.18)';
                im.style.opacity = '0';
            });
        }
        scheduleCampRevealTimer(commitDomSwap, 175);
    } else {
        scheduleCampRevealTimer(commitDomSwap, 40);
    }
}

function runPendingCampRevealSequence() {
    var screen = document.getElementById('my-camp-screen');
    if (!screen || screen.style.display === 'none' || document.getElementById('modal-overlay')) {
        _campRevealRunning = false;
        if (campRoamState) campRoamState.revealActive = false;
        return;
    }

    var pending = (typeof getPendingRevealCampItems === 'function') ? getPendingRevealCampItems() : [];
    if (!pending.length) {
        _campRevealRunning = false;
        if (campRoamState) campRoamState.revealActive = false;
        if (typeof updateMahjongCampRevealBadge === 'function') updateMahjongCampRevealBadge(0, false);
        return;
    }

    _campRevealRunning = true;
    hideMyCampGoldenSpeech(false);
    var nextItemId = pending[0];
    var cfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[nextItemId] : null;
    if (!cfg) {
        if (typeof removePendingRevealItem === 'function') removePendingRevealItem(nextItemId);
        scheduleCampRevealTimer(runPendingCampRevealSequence, 60);
        return;
    }

    // Bước 1: Diễn hoạt ảnh xuất hiện / thay thế vật phẩm mới NGAY LẬP TỨC
    applyCampItemRevealInPlace(nextItemId, function onItemAppeared() {
        // Bước 2: Ngay khi vật phẩm mới vừa đáp xuống đảo -> cho NPC chạy lại gần rồi nhảy lên vui mừng!
        if (window.CAMP_LIVING_ISLAND && typeof window.CAMP_LIVING_ISLAND.walkNpcsToItemAndCelebrate === 'function') {
            scheduleCampRevealTimer(function () {
                if (!screen || screen.style.display === 'none') {
                    _campRevealRunning = false;
                    return;
                }
                window.CAMP_LIVING_ISLAND.walkNpcsToItemAndCelebrate(
                    cfg.type,
                    cfg.name,
                    null,
                    function onCelebrationDone() {
                        if (!screen || screen.style.display === 'none') {
                            _campRevealRunning = false;
                            return;
                        }
                        var more = (typeof getPendingRevealCampItems === 'function') ? getPendingRevealCampItems() : [];
                        if (more.length > 0) {
                            scheduleCampRevealTimer(runPendingCampRevealSequence, 260);
                        } else {
                            _campRevealRunning = false;
                            if (campRoamState) campRoamState.revealActive = false;
                        }
                    }
                );
            }, 240);
        } else {
            // Dự phòng an toàn nếu Living Island chưa khởi tạo
            scheduleCampRevealTimer(function () {
                var more = (typeof getPendingRevealCampItems === 'function') ? getPendingRevealCampItems() : [];
                if (more.length > 0) runPendingCampRevealSequence();
                else _campRevealRunning = false;
            }, 950);
        }
    });
}

function schedulePendingCampRevealSequence(delayMs) {
    if (_campRevealRunning) return;
    var pending = (typeof getPendingRevealCampItems === 'function') ? getPendingRevealCampItems() : [];
    if (!pending.length) return;
    clearCampRevealTimers();
    var wait = (typeof delayMs === 'number' && delayMs >= 0) ? delayMs : 280;
    scheduleCampRevealTimer(function () {
        runPendingCampRevealSequence();
    }, wait);
}
window.schedulePendingCampRevealSequence = schedulePendingCampRevealSequence;

var CAMP_CHAT_SPOTS = [
    { x: 234, y: 462, wp: 3 },
    { x: 146, y: 392, wp: 1 },
    { x: 338, y: 404, wp: 5 },
    { x: 242, y: 344, wp: 8 }
];

// Đa giác vùng đỏ người chơi đánh dấu (ngoài) trừ lõi cụm Bàn + 2 Ghế + Bếp (trong) trên sân khấu 460x569
var CAMP_RED_OUTER_POLY = [
    [84, 346], [118, 330], [166, 376], [222, 346], [218, 298], [242, 298],
    [284, 338], [322, 348], [344, 364], [382, 354], [394, 372],
    [358, 414], [306, 456], [258, 478], [214, 476], [162, 438], [112, 386]
];

var CAMP_RED_HOLE_POLY = [
    [258, 350], [312, 402], [258, 444], [182, 396]
];

function isPointInPolygon(x, y, poly) {
    var inside = false;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        var xi = poly[i][0], yi = poly[i][1];
        var xj = poly[j][0], yj = poly[j][1];
        if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
            inside = !inside;
        }
    }
    return inside;
}

function projectPointToPolygonEdge(x, y, poly, nudgeDir) {
    var bestD2 = Infinity;
    var bestX = x;
    var bestY = y;
    var bestNx = 0;
    var bestNy = 0;
    for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        var ax = poly[j][0], ay = poly[j][1];
        var bx = poly[i][0], by = poly[i][1];
        var abx = bx - ax, aby = by - ay;
        var len2 = abx * abx + aby * aby || 1;
        var t = Math.max(0, Math.min(1, ((x - ax) * abx + (y - ay) * aby) / len2));
        var px = ax + abx * t;
        var py = ay + aby * t;
        var dx = x - px, dy = y - py;
        var d2 = dx * dx + dy * dy;
        if (d2 < bestD2) {
            bestD2 = d2;
            bestX = px;
            bestY = py;
            var segLen = Math.sqrt(len2);
            // Pháp tuyến hướng vào trong đa giác thuận chiều kim đồng hồ (trên trục Y hướng xuống)
            bestNx = -aby / segLen;
            bestNy = abx / segLen;
        }
    }
    return { x: bestX + bestNx * nudgeDir, y: bestY + bestNy * nudgeDir };
}

// Giữ NPC đi 100% bên trong vùng đỏ đã khoanh (ngoài biên đỏ -> kéo vào; chạm vùng bàn ghế -> đẩy ra)
function clampToCampGrassBounds(x, y) {
    var px = x, py = y;
    if (!isPointInPolygon(px, py, CAMP_RED_OUTER_POLY)) {
        var pIn = projectPointToPolygonEdge(px, py, CAMP_RED_OUTER_POLY, 1.8);
        px = pIn.x;
        py = pIn.y;
    }
    if (isPointInPolygon(px, py, CAMP_RED_HOLE_POLY)) {
        var pOut = projectPointToPolygonEdge(px, py, CAMP_RED_HOLE_POLY, -1.8);
        px = pOut.x;
        py = pOut.y;
        if (!isPointInPolygon(px, py, CAMP_RED_OUTER_POLY)) {
            var pFix = projectPointToPolygonEdge(px, py, CAMP_RED_OUTER_POLY, 1.8);
            px = pFix.x;
            py = pFix.y;
        }
    }
    return { x: px, y: py };
}

var CAMP_CHAT_DIALOGUES = [
    ['Trại mình nay xịn quá!', 'Sắp nâng cấp tiếp rồi!'],
    ['Tối nay nướng BBQ nhé!', 'Nhất trí luôn nè!'],
    ['Gió bên suối mát ghê~', 'Nghe tiếng nước thích thật!'],
    ['Chiều nay uống trà nha?', 'Thêm bánh ngọt nữa nhé!'],
    ['Ghế mới ngồi êm không?', 'Êm ru, thư giãn lắm!'],
    ['Cố kiếm thêm Thẻ nha!', 'Vào ghép bài ngay thôi!'],
    ['Đi dạo quanh đảo vui ghê!', 'Cảnh đẹp quá trời luôn!'],
    ['Lửa trại ấm áp quá~', 'Ngồi quây quần thích thật!'],
    ['Cậu thích chiếc lều không?', 'Rộng rãi lại xinh nữa!'],
    ['Hôm nay trời đẹp quá!', 'Nắng dịu gió nhẹ thích ghê~']
];

var CAMP_CHAT_TRIO_LINES = [
    'Cho mình tham gia với!',
    'Ý hay quá đi thôi!',
    'Đông vui quá trời nè!'
];

var CAMP_CHILL_CHAIR_LINES = [
    'Ghế êm quá~',
    'Ngồi nghỉ chút thôi!',
    'Hóng gió mát ghê~',
    'Ngắm suối thích thật!'
];

var CAMP_TAP_GREET_LINES = [
    'Chào chủ trại!',
    'Đi dạo thích quá~',
    'Hôm nay thật vui!',
    'Đảo mình đẹp quá!'
];

function findCampNearestNode(x, y) {
    var bestIdx = 0;
    var bestD = Infinity;
    for (var i = 0; i < CAMP_ROAM_NODES.length; i++) {
        var n = CAMP_ROAM_NODES[i];
        var d = Math.hypot(n.x - x, n.y - y);
        if (d < bestD) {
            bestD = d;
            bestIdx = i;
        }
    }
    return bestIdx;
}

function findCampRoamPath(startIdx, endIdx) {
    if (startIdx === endIdx) return [endIdx];
    var visited = {};
    var queue = [[startIdx]];
    visited[startIdx] = true;
    while (queue.length) {
        var path = queue.shift();
        var cur = path[path.length - 1];
        var edges = CAMP_ROAM_NODES[cur].edges || [];
        for (var i = 0; i < edges.length; i++) {
            var nxt = edges[i];
            if (nxt === endIdx) {
                return path.concat([nxt]);
            }
            if (!visited[nxt]) {
                visited[nxt] = true;
                queue.push(path.concat([nxt]));
            }
        }
    }
    return [endIdx];
}

function computeCampFootZIndex(footY) {
    if (footY < 355) return 13;
    if (footY < 386) return 14;
    if (footY < 432) return 15;
    if (footY < 448) return 16;
    if (footY < 462) return 18;
    if (footY < 474) return 19;
    return 20;
}

// Tỷ lệ phối cảnh theo chiều sâu trên đảo (từ nhánh trên & hai bên ngang lều/SUP: 0.8x -> sát mép trước: 1.0x)
function computeCampPerspectiveScale(footY) {
    if (footY <= 362) return 0.80;
    if (footY >= 472) return 1.00;
    return 0.80 + ((footY - 362) / 110) * 0.20;
}

var campRoamState = {
    rafId: null,
    lastTs: 0,
    actors: [],
    activeHuddle: null,
    revealActive: false,
    nextChatIn: 6,
    nextSitIn: 9,
    timeouts: [],
    cfg: null
};

function clearCampRoamTimeouts() {
    if (!campRoamState.timeouts.length) return;
    campRoamState.timeouts.forEach(function (t) { clearTimeout(t); });
    campRoamState.timeouts = [];
}

function scheduleCampRoamTimeout(fn, ms) {
    var tid = setTimeout(function () {
        var idx = campRoamState.timeouts.indexOf(tid);
        if (idx !== -1) campRoamState.timeouts.splice(idx, 1);
        fn();
    }, ms);
    campRoamState.timeouts.push(tid);
    return tid;
}

function removeCampMiniBubble(hostEl) {
    if (!hostEl) return;
    var old = hostEl.querySelector('.mycamp-mini-chat-bubble');
    if (old && old.parentNode) old.parentNode.removeChild(old);
}

function showCampMiniBubble(hostEl, text, durationMs, isChair) {
    if (!hostEl || !text) return;
    removeCampMiniBubble(hostEl);
    var b = document.createElement('div');
    b.className = 'mycamp-mini-chat-bubble' + (isChair ? ' is-chair-bubble' : '');
    b.textContent = text;
    hostEl.appendChild(b);
    var dur = durationMs || 2400;
    scheduleCampRoamTimeout(function () {
        if (!b || !b.parentNode) return;
        b.classList.add('is-fading');
        scheduleCampRoamTimeout(function () {
            if (b && b.parentNode) b.parentNode.removeChild(b);
        }, 230);
    }, Math.max(400, dur - 220));
}

function unmountAutoSitFromChair(chairKey) {
    var chairEl = document.getElementById('mycamp-slot-' + chairKey);
    if (!chairEl) return;
    var autoNodes = chairEl.querySelectorAll('[data-auto-sit="1"]');
    if (!autoNodes.length) return;
    autoNodes.forEach(function (n) {
        if (n && n.parentNode) n.parentNode.removeChild(n);
    });
    removeCampMiniBubble(chairEl);
    // Chỉ gỡ has-seated-guest nếu không còn khách được mời thủ công
    if (!chairEl.querySelector('.mycamp-chair-guest-canvas')) {
        chairEl.classList.remove('has-seated-guest', 'is-auto-seated');
    } else {
        chairEl.classList.remove('is-auto-seated');
    }
}

function stopCampLivingIsland() {
    if (campRoamState.rafId) {
        cancelAnimationFrame(campRoamState.rafId);
        campRoamState.rafId = null;
    }
    clearCampRoamTimeouts();
    unmountAutoSitFromChair('chair1');
    unmountAutoSitFromChair('chair2');
    campRoamState.actors.forEach(function (a) {
        if (a && a.el) removeCampMiniBubble(a.el);
    });
    campRoamState.actors = [];
    campRoamState.activeHuddle = null;
    campRoamState.revealActive = false;
    campRoamState.lastTs = 0;
}

function stopCampAnimators() {
    Object.keys(campAnimTimers).forEach(function (k) {
        clearInterval(campAnimTimers[k]);
        delete campAnimTimers[k];
    });
    stopCampLivingIsland();
    if (petHoldState.timer) {
        clearInterval(petHoldState.timer);
        petHoldState.timer = null;
    }
    petHoldState.isHolding = false;
    petHoldState.rewardArmed = false;
    petHoldState.holdStartTs = 0;
}

// Thông báo bay lên (Số tiền thưởng / Thời gian đếm ngược)
function showPetFloatingToast(container, text, isGold) {
    if (!container) return;
    var toast = document.createElement('div');
    toast.className = 'pet-float-toast' + (isGold ? ' gold' : '');
    toast.innerHTML = text;
    container.appendChild(toast);
    setTimeout(function () {
        if (toast && toast.parentNode) toast.parentNode.removeChild(toast);
    }, 1250);
}

function startCampAnimators() {
    stopCampAnimators();

    var cfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;

    // 1. LIVING ISLAND: CHẠY ĐỒNG BỘ TẤT CẢ NPC SỞ HỮU TRÊN BÃI CỎ (ĐI DẠO 4 HƯỚNG, TRÒ CHUYỆN, NGỒI GHẾ THƯ GIÃN & VUỐT VE NHẬN VÀNG)
    var activePetId = (SAVE && SAVE.activePet) ? SAVE.activePet : 'character01';
    var rwdCfg = (cfg && cfg.petReward) ? cfg.petReward : {
        cooldownMinutes: 60,
        intervalSeconds: 1,
        maxCoinsPerCycle: 3,
        coinValue: 10
    };
    var cooldownMs = (rwdCfg.cooldownMinutes || 60) * 60 * 1000;
    var intervalMsPet = (rwdCfg.intervalSeconds || 1) * 1000;
    var maxCoinsPerCycle = rwdCfg.maxCoinsPerCycle || 3;
    var coinValue = rwdCfg.coinValue || 10;

    function isPetRewardReady() {
        if (!isPetRewardFeatureUnlocked()) return false;
        var lastClaim = (SAVE && SAVE.lastPetRewardTime) ? SAVE.lastPetRewardTime : 0;
        return (Date.now() - lastClaim) >= cooldownMs;
    }

    function drawNpcSheetFrame(canvas, sheet, frameIdx, displayWidth) {
        if (!canvas || !sheet || !sheet.image) return;
        var sheetImg = getCampNpcCachedImage(sheet.image);
        if (!sheetImg || !sheetImg.complete || !sheetImg.naturalWidth) return;
        var total = sheet.totalFrames || 1;
        var idx = ((frameIdx % total) + total) % total;
        var sizeChanged = (canvas.width !== sheet.frameWidth || canvas.height !== sheet.frameHeight);
        var drawKey = sheet.image + '|' + idx + '|' + (displayWidth || '') + '|' + sheet.frameWidth + 'x' + sheet.frameHeight;
        if (!sizeChanged && canvas._lastDrawKey === drawKey) return;
        if (sizeChanged) {
            canvas.width = sheet.frameWidth;
            canvas.height = sheet.frameHeight;
            canvas._ctx2d = null;
        }
        if (displayWidth && canvas.style.width !== displayWidth + 'px') {
            canvas.style.width = displayWidth + 'px';
        }
        var cols = sheet.cols || 5;
        var col = idx % cols;
        var row = Math.floor(idx / cols);
        var sx = col * sheet.frameWidth;
        var sy = row * sheet.frameHeight;
        var dyTrim = (typeof window !== 'undefined' && typeof window.getPetSheetBottomTrim === 'function')
            ? window.getPetSheetBottomTrim(sheet.image, sheetImg, sheet.frameWidth, sheet.frameHeight)
            : 0;
        var ctx = canvas._ctx2d || (canvas._ctx2d = canvas.getContext('2d'));
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(sheetImg, sx, sy, sheet.frameWidth, sheet.frameHeight, 0, dyTrim, sheet.frameWidth, sheet.frameHeight);
        canvas._lastDrawKey = drawKey;
    }

    var petNodes = document.querySelectorAll('#mycamp-items-container .mycamp-roam-pet');
    if (petNodes && petNodes.length && cfg && cfg.pets) {
        campRoamState.cfg = cfg;
        campRoamState.actors = [];
        campRoamState.activeHuddle = null;
        campRoamState.nextChatIn = 5.0 + Math.random() * 2.5;
        campRoamState.nextSitIn = 7.5 + Math.random() * 3.5;

        petNodes.forEach(function (el, idx) {
            var pid = el.getAttribute('data-pet-id') || activePetId;
            var pCfg = cfg.pets[pid];
            if (!pCfg) return;
            var canvas = el.querySelector('canvas');
            if (!canvas) return;

            // Preload toàn bộ sheet của NPC vào cache ảnh dùng chung
            ['state1Sheet', 'state2Sheet', 'state3Sheet', 'petSheet', 'jumpSheet', 'sitSheet'].forEach(function (k) {
                if (pCfg[k] && pCfg[k].image) getCampNpcCachedImage(pCfg[k].image);
            });
            if (pCfg.walkSheets) {
                ['down', 'up', 'right', 'left'].forEach(function (d) {
                    if (pCfg.walkSheets[d] && pCfg.walkSheets[d].image) {
                        getCampNpcCachedImage(pCfg.walkSheets[d].image);
                    }
                });
            }

            var boxW = (typeof pCfg.width === 'number') ? pCfg.width : 76;
            var boxH = (typeof pCfg.height === 'number') ? pCfg.height : 90;
            var initLeft = parseFloat(el.style.left);
            var initTop = parseFloat(el.style.top);
            var footX = (isNaN(initLeft) ? 108 : initLeft) + boxW * 0.5;
            var footY = (isNaN(initTop) ? 320 : initTop) + boxH;
            var hasWalk = !!(pCfg.walkSheets && pCfg.walkSheets.down && pCfg.walkSheets.up && pCfg.walkSheets.right && pCfg.walkSheets.left);

            var actor = {
                petId: pid,
                isPrimary: (el.id === 'mycamp-anim-pet'),
                el: el,
                canvas: canvas,
                cfg: pCfg,
                boxW: boxW,
                boxH: boxH,
                x: footX,
                y: footY,
                hasWalk: hasWalk,
                dir: 'down',
                state: 'idle',
                idlePhase: 'rest',
                idleTimer: hasWalk ? (0.9 + idx * 0.75 + Math.random() * 1.1) : (2.4 + idx * 0.9),
                stateTimer: 0,
                frameFloat: 0,
                path: [],
                targetChair: null,
                autoSitChair: null,
                autoSitCanvas: null,
                autoSitFrameFloat: 0,
                flipX: false,
                huddleRole: null,
                huddleSpot: null,
                lastDrawKey: ''
            };

            // Vẽ ngay frame 0 để hiển thị sắc nét tức thì
            if (pCfg.state1Sheet) {
                var s1Img = getCampNpcCachedImage(pCfg.state1Sheet.image);
                var s1W = pCfg.state1Width || 60;
                if (s1Img && s1Img.complete) {
                    drawNpcSheetFrame(canvas, pCfg.state1Sheet, 0, s1W);
                } else if (s1Img) {
                    s1Img.addEventListener('load', function () {
                        if (actor.state === 'idle') drawNpcSheetFrame(canvas, pCfg.state1Sheet, 0, s1W);
                    }, { once: true });
                }
            }

            campRoamState.actors.push(actor);
        });

        function applyActorPosition(actor) {
            if (!actor || !actor.el) return;
            var leftPx = Math.round(actor.x - actor.boxW * 0.5);
            var topPx = Math.round(actor.y - actor.boxH);
            var zVal = computeCampFootZIndex(actor.y);
            var pScale = computeCampPerspectiveScale(actor.y);
            var pScaleStr = pScale.toFixed(3);
            actor.perspectiveScale = pScale;
            if (actor._lastLeft !== leftPx) {
                actor.el.style.left = leftPx + 'px';
                actor._lastLeft = leftPx;
            }
            if (actor._lastTop !== topPx) {
                actor.el.style.top = topPx + 'px';
                actor._lastTop = topPx;
            }
            if (actor._lastZ !== zVal) {
                actor.el.style.zIndex = String(zVal);
                actor._lastZ = zVal;
            }
            if (actor._lastScaleStr !== pScaleStr) {
                actor.el.style.setProperty('--pet-persp-scale', pScaleStr);
                actor.el.style.setProperty('--pet-bubble-scale', Math.min(2.0, 1 / pScale).toFixed(3));
                actor._lastScaleStr = pScaleStr;
            }
        }
        campRoamState.actors.forEach(applyActorPosition);

        function setActorFlip(actor, flipped) {
            actor.flipX = !!flipped;
            if (actor.canvas) actor.canvas.classList.toggle('is-flipped-x', actor.flipX);
        }

        function setActorBreathing(actor, enabled) {
            if (actor.canvas) actor.canvas.classList.toggle('is-idle-breathing', !!enabled);
        }

        function buildActorPathToNode(actor, targetNodeIdx, exactDest) {
            var curIdx = findCampNearestNode(actor.x, actor.y);
            var nodeChain = findCampRoamPath(curIdx, targetNodeIdx);
            var pts = [];
            for (var i = 0; i < nodeChain.length; i++) {
                var n = CAMP_ROAM_NODES[nodeChain[i]];
                if (i === 0 && Math.hypot(n.x - actor.x, n.y - actor.y) < 14 && nodeChain.length > 1) continue;
                var isLast = (i === nodeChain.length - 1);
                var rawPt;
                if (isLast && exactDest) {
                    rawPt = clampToCampGrassBounds(exactDest.x, exactDest.y);
                } else {
                    var jx = isLast ? (Math.random() * 12 - 6) : (Math.random() * 8 - 4);
                    var jy = isLast ? (Math.random() * 8 - 4) : (Math.random() * 6 - 3);
                    rawPt = clampToCampGrassBounds(n.x + jx, n.y + jy);
                }
                pts.push({ x: Math.round(rawPt.x), y: Math.round(rawPt.y) });
            }
            if (!pts.length && exactDest) {
                var cDest = clampToCampGrassBounds(exactDest.x, exactDest.y);
                pts.push({ x: Math.round(cDest.x), y: Math.round(cDest.y) });
            }
            actor.path = pts;
            actor.stuckTimer = 0;
        }

        function assignRandomRoam(actor) {
            if (!actor.hasWalk) {
                actor.state = 'idle';
                actor.idlePhase = 'rest';
                actor.idleTimer = 3.2 + Math.random() * 2.5;
                return;
            }
            var curIdx = findCampNearestNode(actor.x, actor.y);
            // Ưu tiên các điểm chưa có NPC khác đang đứng gần
            var candidates = CAMP_ROAM_SCENIC_IDS.filter(function (nid) { return nid !== curIdx; });
            var openCandidates = candidates.filter(function (nid) {
                var n = CAMP_ROAM_NODES[nid];
                return !campRoamState.actors.some(function (o) {
                    return o !== actor && o.state !== 'auto_sit' && Math.hypot(o.x - n.x, o.y - n.y) < 34;
                });
            });
            var pool = openCandidates.length ? openCandidates : candidates;
            var chosen = pool[Math.floor(Math.random() * pool.length)];
            setActorFlip(actor, false);
            setActorBreathing(actor, false);
            buildActorPathToNode(actor, chosen, null);
            actor.state = 'roam';
            actor.frameFloat = 0;
        }

        function abortActiveHuddle(keepActor) {
            var h = campRoamState.activeHuddle;
            if (!h) return;
            campRoamState.activeHuddle = null;
            h.members.forEach(function (m) {
                setActorFlip(m, false);
                if (m.el) removeCampMiniBubble(m.el);
                if (m !== keepActor && (m.state === 'walk_to_chat' || m.state === 'chat_wait' || m.state === 'chat')) {
                    m.state = 'idle';
                    m.idlePhase = 'rest';
                    m.idleTimer = 0.8 + Math.random() * 1.0;
                    m.path = [];
                }
            });
        }

        function getAutoSitEligibleChairs() {
            var out = [];
            ['chair1', 'chair2'].forEach(function (ck) {
                var chairEl = document.getElementById('mycamp-slot-' + ck);
                if (!chairEl) return;
                var eqId = chairEl.getAttribute('data-item-id') || '';
                var m = eqId.match(/_lv(\d+)/);
                var lv = m ? parseInt(m[1], 10) : 0;
                if (lv < 2) return;
                if (typeof getSeatedGuestOnChair === 'function' && getSeatedGuestOnChair(ck)) return;
                var claimed = campRoamState.actors.some(function (a) {
                    return a.autoSitChair === ck || a.targetChair === ck;
                });
                if (!claimed) out.push({ chairKey: ck, equippedId: eqId, chairEl: chairEl });
            });
            return out;
        }

        function mountAutoSitOnChair(actor, chairKey) {
            var chairEl = document.getElementById('mycamp-slot-' + chairKey);
            if (!chairEl || !actor.cfg || !actor.cfg.sitSheet) return false;
            var eqId = chairEl.getAttribute('data-item-id') || '';
            var m = eqId.match(/_lv(\d+)/);
            if (!m || parseInt(m[1], 10) < 2) return false;
            if (typeof getSeatedGuestOnChair === 'function' && getSeatedGuestOnChair(chairKey)) return false;

            unmountAutoSitFromChair(chairKey);

            var chairSeatCfg = (cfg && cfg.chairSeatConfig) ? cfg.chairSeatConfig : null;
            var seatOff = (chairSeatCfg && chairSeatCfg.offsetsByChair && (chairSeatCfg.offsetsByChair[eqId] || chairSeatCfg.offsetsByChair.default))
                ? (chairSeatCfg.offsetsByChair[eqId] || chairSeatCfg.offsetsByChair.default)
                : { dx: 5, dy: -10, scale: 1 };
            var guestW = Math.round((actor.cfg.sitWidth || 58) * (seatOff.scale || 1));
            var totalDx = (seatOff.dx || 0) + (actor.cfg.sitOffsetX || 0);
            var totalDy = (seatOff.dy || 0) + (actor.cfg.sitOffsetY || 0);

            var c = document.createElement('canvas');
            c.id = 'mycamp-chair-guest-' + chairKey + '-canvas';
            c.className = 'mycamp-chair-guest-canvas';
            c.setAttribute('data-pet-id', actor.petId);
            c.setAttribute('data-auto-sit', '1');
            c.width = actor.cfg.sitSheet.frameWidth;
            c.height = actor.cfg.sitSheet.frameHeight;
            c.style.width = guestW + 'px';
            c.style.marginLeft = totalDx + 'px';
            c.style.marginBottom = (-totalDy) + 'px';

            chairEl.classList.add('has-seated-guest', 'is-auto-seated');
            chairEl.appendChild(c);

            var handSrc = (chairSeatCfg && chairSeatCfg.handLayers && eqId) ? chairSeatCfg.handLayers[eqId] : null;
            if (handSrc) {
                var handImg = document.createElement('img');
                handImg.src = handSrc;
                handImg.className = 'mycamp-chair-hand-overlay';
                handImg.setAttribute('data-auto-sit', '1');
                handImg.alt = '';
                chairEl.appendChild(handImg);
            }

            actor.el.style.display = 'none';
            actor.autoSitChair = chairKey;
            actor.targetChair = null;
            actor.autoSitCanvas = c;
            actor.autoSitFrameFloat = 0;
            actor.state = 'auto_sit';
            actor.stateTimer = 11 + Math.random() * 6;
            drawNpcSheetFrame(c, actor.cfg.sitSheet, 0, guestW);

            var chillLine = CAMP_CHILL_CHAIR_LINES[Math.floor(Math.random() * CAMP_CHILL_CHAIR_LINES.length)];
            showCampMiniBubble(chairEl, chillLine, 2600, true);
            return true;
        }

        function dismountAutoSit(actor) {
            if (!actor || !actor.autoSitChair) return;
            var ck = actor.autoSitChair;
            unmountAutoSitFromChair(ck);
            actor.autoSitChair = null;
            actor.autoSitCanvas = null;
            var exitNode = CAMP_ROAM_NODES[ck === 'chair1' ? 10 : 11];
            actor.x = exitNode.x;
            actor.y = exitNode.y;
            applyActorPosition(actor);
            actor.el.style.display = 'flex';
            assignRandomRoam(actor);
        }

        function tryStartChatHuddle(forceNow) {
            if (campRoamState.activeHuddle) return false;
            var welcomeOpen = !!document.getElementById('mycamp-golden-speech');
            var freeActors = campRoamState.actors.filter(function (a) {
                if (a.isPrimary && welcomeOpen) return false;
                return a.state === 'idle' || a.state === 'roam';
            });
            if (freeActors.length < 2) return false;
            var walkers = freeActors.filter(function (a) { return a.hasWalk; });
            if (!walkers.length) return false;

            // Chọn 2 NPC (hoặc 3 NPC với 30% cơ hội khi có từ 3 bạn rảnh)
            var shuffled = freeActors.slice().sort(function () { return Math.random() - 0.5; });
            // Đảm bảo ít nhất 1 walker trong nhóm
            if (!shuffled[0].hasWalk && !shuffled[1].hasWalk) {
                shuffled[0] = walkers[0];
            }
            var count = (shuffled.length >= 3 && (Math.random() < 0.30)) ? 3 : 2;
            var group = shuffled.slice(0, count);

            // Nếu có 1 bạn chưa có walkSheets, cả nhóm tới chụm ngay bên cạnh bạn đó!
            var stationary = group.find(function (a) { return !a.hasWalk; });
            var spot;
            if (stationary) {
                spot = { x: Math.max(125, Math.min(325, stationary.x)), y: Math.max(375, Math.min(472, stationary.y)), wp: findCampNearestNode(stationary.x, stationary.y) };
            } else {
                spot = CAMP_CHAT_SPOTS[Math.floor(Math.random() * CAMP_CHAT_SPOTS.length)];
            }

            var offsets = (group.length === 3)
                ? [{ dx: -26, dy: 2, flip: false }, { dx: 26, dy: 2, flip: true }, { dx: 0, dy: -14, flip: false }]
                : [{ dx: -25, dy: 0, flip: false }, { dx: 25, dy: 2, flip: true }];

            group.forEach(function (member, i) {
                var off = offsets[i];
                var clampedDest = clampToCampGrassBounds(spot.x + off.dx, spot.y + off.dy);
                var dest = { x: Math.round(clampedDest.x), y: Math.round(clampedDest.y) };
                member.huddleSpot = dest;
                member.huddleRole = off;
                setActorFlip(member, false);
                setActorBreathing(member, false);
                if (!member.hasWalk || forceNow) {
                    if (forceNow && member.hasWalk) {
                        member.x = dest.x;
                        member.y = dest.y;
                        applyActorPosition(member);
                    }
                    member.path = [];
                    member.state = 'chat_wait';
                } else {
                    buildActorPathToNode(member, spot.wp, dest);
                    member.state = 'walk_to_chat';
                    member.frameFloat = 0;
                }
            });

            var dlg = CAMP_CHAT_DIALOGUES[Math.floor(Math.random() * CAMP_CHAT_DIALOGUES.length)];
            campRoamState.activeHuddle = {
                members: group,
                phase: 'gathering',
                elapsed: 0,
                lines: dlg,
                trioLine: CAMP_CHAT_TRIO_LINES[Math.floor(Math.random() * CAMP_CHAT_TRIO_LINES.length)],
                spokenFlags: [false, false, false]
            };
            return true;
        }

        function tryStartAutoSit(forceNow) {
            var chairs = getAutoSitEligibleChairs();
            if (!chairs.length) return false;
            var welcomeOpen = !!document.getElementById('mycamp-golden-speech');
            var candidates = campRoamState.actors.filter(function (a) {
                if (!a.hasWalk || !a.cfg || !a.cfg.sitSheet) return false;
                if (a.state !== 'idle' && a.state !== 'roam') return false;
                if (a.isPrimary && (welcomeOpen || isPetRewardReady())) return false;
                return true;
            });
            if (!candidates.length) return false;

            var chosenChair = chairs[Math.floor(Math.random() * chairs.length)];
            var actor = candidates[Math.floor(Math.random() * candidates.length)];
            var entryNodeIdx = (chosenChair.chairKey === 'chair1') ? 10 : 11;
            var entryNode = CAMP_ROAM_NODES[entryNodeIdx];

            actor.targetChair = chosenChair.chairKey;
            setActorFlip(actor, false);
            setActorBreathing(actor, false);
            if (forceNow) {
                actor.x = entryNode.x;
                actor.y = entryNode.y;
                applyActorPosition(actor);
                return mountAutoSitOnChair(actor, chosenChair.chairKey);
            }
            buildActorPathToNode(actor, entryNodeIdx, { x: entryNode.x, y: entryNode.y });
            actor.state = 'walk_to_chair';
            actor.frameFloat = 0;
            return true;
        }

        function stepActorMove(actor, dt) {
            if (!actor.path || !actor.path.length) return true;
            var target = actor.path[0];
            var dx = target.x - actor.x;
            var dy = target.y - actor.y;
            var dist = Math.hypot(dx, dy);
            var baseSpeed = (actor.cfg && actor.cfg.walkSpeed) ? actor.cfg.walkSpeed : 38;
            var pScaleNow = actor.perspectiveScale || computeCampPerspectiveScale(actor.y);
            var speedMult = (actor.state === 'walk_to_reveal') ? 2.65 : 1.0;
            var speed = baseSpeed * speedMult * (0.52 + 0.48 * pScaleNow);

            if (dist <= Math.max(3, speed * dt)) {
                actor.x = target.x;
                actor.y = target.y;
                actor.path.shift();
                applyActorPosition(actor);
                return actor.path.length === 0;
            }

            var vx = dx / dist;
            var vy = dy / dist;

            // Nới nhẹ khoảng cách nếu 2 NPC đi lướt qua quá sát nhau (trừ lúc tiến tới ghế/nhóm thoại)
            if (actor.state === 'roam') {
                for (var i = 0; i < campRoamState.actors.length; i++) {
                    var other = campRoamState.actors[i];
                    if (other === actor || other.state === 'auto_sit') continue;
                    var sx = actor.x - other.x;
                    var sy = actor.y - other.y;
                    var sd = Math.hypot(sx, sy);
                    if (sd > 0.5 && sd < 26) {
                        var push = (26 - sd) / 26 * 0.45;
                        vx += (sx / sd) * push;
                        vy += (sy / sd) * push;
                    }
                }
                var vLen = Math.hypot(vx, vy) || 1;
                vx /= vLen;
                vy /= vLen;
            }

            var prevX = actor.x;
            var prevY = actor.y;
            var rawNextX = prevX + vx * speed * dt;
            var rawNextY = prevY + vy * speed * dt;
            var nextPos = clampToCampGrassBounds(rawNextX, rawNextY);
            actor.x = nextPos.x;
            actor.y = nextPos.y;

            var hitBoundary = (Math.abs(nextPos.x - rawNextX) > 0.35 || Math.abs(nextPos.y - rawNextY) > 0.35);
            var actualMoved = Math.hypot(actor.x - prevX, actor.y - prevY);
            var newDist = Math.hypot(target.x - actor.x, target.y - actor.y);
            if (hitBoundary || actualMoved < speed * dt * 0.25 || newDist >= dist - 0.05) {
                actor.stuckTimer = (actor.stuckTimer || 0) + dt;
                var limitSec = (hitBoundary && actor.state === 'roam') ? 0.14 : 0.30;
                if (actor.stuckTimer >= limitSec) {
                    actor.stuckTimer = 0;
                    if (actor.state === 'roam') {
                        // Chạm mép cỏ hoặc bị cản -> lập tức quay đầu đổi hướng đi tiếp, không đứng im!
                        assignRandomRoam(actor);
                        return false;
                    }
                    actor.path.shift();
                    applyActorPosition(actor);
                    return actor.path.length === 0;
                }
            } else {
                actor.stuckTimer = 0;
            }

            if (Math.abs(dx) >= Math.abs(dy) * 0.90) {
                actor.dir = (dx >= 0) ? 'right' : 'left';
            } else {
                actor.dir = (dy >= 0) ? 'down' : 'up';
            }

            applyActorPosition(actor);

            var walkSheet = actor.cfg && actor.cfg.walkSheets ? actor.cfg.walkSheets[actor.dir] : null;
            var walkFpsBase = (actor.cfg && actor.cfg.walkFps) ? actor.cfg.walkFps : 10;
            var walkFps = (actor.state === 'walk_to_reveal') ? (walkFpsBase * 1.38) : walkFpsBase;
            var walkW = (actor.cfg && (actor.cfg.walkWidth || actor.cfg.state1Width)) ? (actor.cfg.walkWidth || actor.cfg.state1Width) : 60;
            actor.frameFloat += dt * walkFps;
            if (walkSheet) {
                drawNpcSheetFrame(actor.canvas, walkSheet, Math.floor(actor.frameFloat), walkW);
            }
            return false;
        }

        function updateLivingIslandFrame(now) {
            if (!campRoamState.rafId) return;
            if (typeof document !== 'undefined' && document.hidden) {
                campRoamState.lastTs = 0;
                campRoamState.rafId = requestAnimationFrame(updateLivingIslandFrame);
                return;
            }
            var dt = campRoamState.lastTs ? Math.min(0.06, Math.max(0.004, (now - campRoamState.lastTs) / 1000)) : 0.016;
            campRoamState.lastTs = now;

            var welcomeOpen = !!document.getElementById('mycamp-golden-speech');

            // 1. Điều phối tụ tập trò chuyện & tự ngồi ghế thư giãn (tạm dừng trong lúc NPC chạy lại mừng đồ mới)
            if (!campRoamState.revealActive) {
                if (!campRoamState.activeHuddle) {
                    campRoamState.nextChatIn -= dt;
                    if (campRoamState.nextChatIn <= 0) {
                        var startedChat = tryStartChatHuddle(false);
                        campRoamState.nextChatIn = startedChat ? (11 + Math.random() * 6) : (5 + Math.random() * 3);
                    }
                } else {
                    var h = campRoamState.activeHuddle;
                    h.elapsed += dt;
                    if (h.phase === 'gathering') {
                        var allReady = h.members.every(function (m) { return m.state === 'chat_wait'; });
                        if (allReady || h.elapsed >= 7.0) {
                            h.phase = 'talking';
                            h.elapsed = 0;
                            h.members.forEach(function (m) {
                                m.state = 'chat';
                                m.path = [];
                                m.frameFloat = 0;
                                setActorBreathing(m, false);
                                setActorFlip(m, !!(m.huddleRole && m.huddleRole.flip));
                            });
                        }
                    } else if (h.phase === 'talking') {
                        // Đổi lượt nói nhịp nhàng để 2 bong bóng không bao giờ đè lên nhau
                        if (!h.spokenFlags[0] && h.elapsed >= 0.20 && h.members[0]) {
                            h.spokenFlags[0] = true;
                            showCampMiniBubble(h.members[0].el, h.lines[0], 2100, false);
                        }
                        if (!h.spokenFlags[1] && h.elapsed >= 2.35 && h.members[1]) {
                            h.spokenFlags[1] = true;
                            showCampMiniBubble(h.members[1].el, h.lines[1], 2250, false);
                        }
                        if (!h.spokenFlags[2] && h.elapsed >= 4.55 && h.members[2]) {
                            h.spokenFlags[2] = true;
                            showCampMiniBubble(h.members[2].el, h.trioLine, 1850, false);
                        }
                        var totalChatDur = (h.members.length >= 3) ? 6.5 : 4.8;
                        if (h.elapsed >= totalChatDur) {
                            var doneMembers = h.members.slice();
                            campRoamState.activeHuddle = null;
                            doneMembers.forEach(function (m) {
                                setActorFlip(m, false);
                                if (m.state === 'chat') {
                                    m.state = 'idle';
                                    m.idlePhase = 'rest';
                                    m.idleTimer = 0.6 + Math.random() * 1.1;
                                }
                            });
                            campRoamState.nextChatIn = 10 + Math.random() * 6;
                        }
                    }
                }

                campRoamState.nextSitIn -= dt;
                if (campRoamState.nextSitIn <= 0) {
                    var startedSit = tryStartAutoSit(false);
                    campRoamState.nextSitIn = startedSit ? (14 + Math.random() * 8) : (7 + Math.random() * 4);
                }
            }

            // 2. Cập nhật từng NPC
            for (var i = 0; i < campRoamState.actors.length; i++) {
                var a = campRoamState.actors[i];
                var pCfg = a.cfg;
                var baseFps = (pCfg.fps && pCfg.fps > 0) ? pCfg.fps : 8;

                // Giữ Golden đứng yên tại vị trí chào khi bong bóng chào đầu game đang hiện
                if (a.isPrimary && welcomeOpen && a.state !== 'pet' && a.state !== 'jump') {
                    a.state = 'idle';
                    a.path = [];
                    a.x = 146;
                    a.y = 410;
                    applyActorPosition(a);
                    setActorFlip(a, false);
                    setActorBreathing(a, true);
                    if (pCfg.state1Sheet) drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, 0, pCfg.state1Width || 60);
                    continue;
                }

                if (a.state === 'jump') {
                    setActorBreathing(a, false);
                    var jSheet = pCfg.jumpSheet;
                    if (!jSheet) {
                        a.state = 'idle';
                        a.idleTimer = 1.0;
                        a.jumpLoopsRemaining = 0;
                        continue;
                    }
                    a.frameFloat += dt * baseFps;
                    var jIdx = Math.floor(a.frameFloat);
                    if (jIdx >= jSheet.totalFrames) {
                        if (a.jumpLoopsRemaining && a.jumpLoopsRemaining > 1) {
                            a.jumpLoopsRemaining--;
                            a.frameFloat = 0;
                            drawNpcSheetFrame(a.canvas, jSheet, 0, pCfg.jumpWidth || pCfg.state1Width || 60);
                        } else {
                            a.jumpLoopsRemaining = 0;
                            a.state = 'idle';
                            a.idlePhase = 'rest';
                            a.idleTimer = 1.4 + Math.random() * 1.2;
                            a.frameFloat = 0;
                            setActorFlip(a, false);
                            if (pCfg.state1Sheet) drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, 0, pCfg.state1Width || 60);
                        }
                    } else {
                        drawNpcSheetFrame(a.canvas, jSheet, jIdx, pCfg.jumpWidth || pCfg.state1Width || 60);
                    }
                    continue;
                }

                if (a.state === 'walk_to_reveal') {
                    setActorBreathing(a, false);
                    var arrivedReveal = stepActorMove(a, dt);
                    if (arrivedReveal) {
                        a.state = 'reveal_wait';
                        a.frameFloat = 0;
                        if (typeof a.revealFaceLeft === 'boolean') {
                            setActorFlip(a, a.revealFaceLeft);
                        }
                        if (pCfg.state1Sheet) drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, 0, pCfg.state1Width || 60);
                        if (typeof a._onRevealArrived === 'function') {
                            var arriveCb = a._onRevealArrived;
                            a._onRevealArrived = null;
                            arriveCb(a);
                        }
                    }
                    continue;
                }

                if (a.state === 'reveal_wait') {
                    setActorBreathing(a, true);
                    if (pCfg.state1Sheet) drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, 0, pCfg.state1Width || 60);
                    continue;
                }

                if (a.state === 'pet') {
                    setActorBreathing(a, false);
                    setActorFlip(a, false);
                    var ptSheet = pCfg.petSheet || pCfg.state2Sheet;
                    var ptW = pCfg.petSheet ? (pCfg.petWidth || pCfg.state1Width || 60) : (pCfg.state2Width || pCfg.state1Width || 60);
                    if (!ptSheet) {
                        a.state = 'idle';
                        continue;
                    }
                    a.frameFloat += dt * baseFps;
                    var ptIdx = Math.floor(a.frameFloat);
                    if (ptIdx >= ptSheet.totalFrames) {
                        if (a.isPrimary && petHoldState.isHolding) {
                            a.frameFloat = 0;
                            drawNpcSheetFrame(a.canvas, ptSheet, 0, ptW);
                        } else {
                            a.state = 'idle';
                            a.idlePhase = 'rest';
                            a.idleTimer = 1.5 + Math.random() * 1.2;
                            a.frameFloat = 0;
                            if (pCfg.state1Sheet) drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, 0, pCfg.state1Width || 60);
                        }
                    } else {
                        drawNpcSheetFrame(a.canvas, ptSheet, ptIdx, ptW);
                    }
                    continue;
                }

                if (a.state === 'tap_wave') {
                    setActorBreathing(a, false);
                    var wSheet = pCfg.state2Sheet || pCfg.state1Sheet;
                    var wW = pCfg.state2Width || pCfg.state1Width || 60;
                    a.frameFloat += dt * baseFps;
                    a.stateTimer -= dt;
                    if (wSheet) drawNpcSheetFrame(a.canvas, wSheet, Math.floor(a.frameFloat), wW);
                    if (a.stateTimer <= 0) {
                        a.state = 'idle';
                        a.idlePhase = 'rest';
                        a.idleTimer = 1.0 + Math.random() * 1.2;
                    }
                    continue;
                }

                if (a.state === 'auto_sit') {
                    // Nếu người chơi mời thủ công khách khác vào ghế này -> nhường ghế ngay!
                    if (typeof getSeatedGuestOnChair === 'function' && getSeatedGuestOnChair(a.autoSitChair)) {
                        dismountAutoSit(a);
                        continue;
                    }
                    // Nếu thú cưng chính vừa đủ 1h hồi xu vàng -> đứng dậy ra bãi cỏ để người chơi dễ vuốt ve
                    if (a.isPrimary && isPetRewardReady()) {
                        dismountAutoSit(a);
                        continue;
                    }
                    a.stateTimer -= dt;
                    if (a.stateTimer <= 0 || !a.autoSitCanvas || !a.autoSitCanvas.isConnected) {
                        dismountAutoSit(a);
                        continue;
                    }
                    var sitSh = pCfg.sitSheet;
                    if (sitSh) {
                        var sitFps = (sitSh.fps && sitSh.fps > 0) ? sitSh.fps : 9.3;
                        a.autoSitFrameFloat += dt * sitFps;
                        drawNpcSheetFrame(a.autoSitCanvas, sitSh, Math.floor(a.autoSitFrameFloat), null);
                    }
                    continue;
                }

                if (a.state === 'walk_to_chair') {
                    setActorBreathing(a, false);
                    var arrivedChair = stepActorMove(a, dt);
                    if (arrivedChair) {
                        var okSit = mountAutoSitOnChair(a, a.targetChair);
                        if (!okSit) {
                            a.targetChair = null;
                            assignRandomRoam(a);
                        }
                    }
                    continue;
                }

                if (a.state === 'walk_to_chat') {
                    setActorBreathing(a, false);
                    var arrivedChat = stepActorMove(a, dt);
                    if (arrivedChat) {
                        a.state = 'chat_wait';
                        a.frameFloat = 0;
                        setActorFlip(a, !!(a.huddleRole && a.huddleRole.flip));
                        if (pCfg.state1Sheet) drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, 0, pCfg.state1Width || 60);
                    }
                    continue;
                }

                if (a.state === 'chat_wait') {
                    setActorBreathing(a, true);
                    if (pCfg.state1Sheet) drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, 0, pCfg.state1Width || 60);
                    continue;
                }

                if (a.state === 'chat') {
                    setActorBreathing(a, false);
                    var chatSh = pCfg.state2Sheet || pCfg.state1Sheet;
                    var chatW = pCfg.state2Width || pCfg.state1Width || 60;
                    a.frameFloat += dt * baseFps;
                    if (chatSh) drawNpcSheetFrame(a.canvas, chatSh, Math.floor(a.frameFloat), chatW);
                    continue;
                }

                if (a.state === 'roam') {
                    setActorBreathing(a, false);
                    var arrivedRoam = stepActorMove(a, dt);
                    if (arrivedRoam) {
                        a.state = 'idle';
                        a.idlePhase = (Math.random() < 0.35 && pCfg.state2Sheet) ? 'anim2' : 'rest';
                        a.idleTimer = 2.0 + Math.random() * 2.4;
                        a.frameFloat = 0;
                        if (a.idlePhase === 'rest' && pCfg.state1Sheet) {
                            drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, 0, pCfg.state1Width || 60);
                        }
                    }
                    continue;
                }

                // Trạng thái 'idle' (nghỉ thở nhẹ hoặc vẫy tay rồi tiếp tục đi dạo)
                if (a.idlePhase === 'anim2' && pCfg.state2Sheet) {
                    setActorBreathing(a, false);
                    a.frameFloat += dt * baseFps;
                    var a2Idx = Math.floor(a.frameFloat);
                    if (a2Idx >= pCfg.state2Sheet.totalFrames) {
                        if (a.hasWalk) {
                            assignRandomRoam(a);
                        } else {
                            a.idlePhase = 'rest';
                            a.idleTimer = 3.5 + Math.random() * 2.5;
                            a.frameFloat = 0;
                            if (pCfg.state1Sheet) drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, 0, pCfg.state1Width || 60);
                        }
                    } else {
                        drawNpcSheetFrame(a.canvas, pCfg.state2Sheet, a2Idx, pCfg.state2Width || pCfg.state1Width || 60);
                    }
                } else if (a.idlePhase === 'anim1' && pCfg.state1Sheet) {
                    setActorBreathing(a, false);
                    a.frameFloat += dt * baseFps;
                    var a1Idx = Math.floor(a.frameFloat);
                    if (a1Idx >= pCfg.state1Sheet.totalFrames) {
                        a.idlePhase = (pCfg.state2Sheet && Math.random() < 0.55) ? 'anim2' : 'rest';
                        a.idleTimer = 2.6 + Math.random() * 2.0;
                        a.frameFloat = 0;
                        if (a.idlePhase === 'rest') drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, 0, pCfg.state1Width || 60);
                    } else {
                        drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, a1Idx, pCfg.state1Width || 60);
                    }
                } else {
                    setActorBreathing(a, true);
                    a.idleTimer -= dt;
                    if (pCfg.state1Sheet) drawNpcSheetFrame(a.canvas, pCfg.state1Sheet, 0, pCfg.state1Width || 60);
                    if (a.idleTimer <= 0) {
                        if (a.hasWalk) {
                            assignRandomRoam(a);
                        } else {
                            a.idlePhase = 'anim1';
                            a.frameFloat = 0;
                        }
                    }
                }
            }

            campRoamState.rafId = requestAnimationFrame(updateLivingIslandFrame);
        }

        campRoamState.lastTs = performance.now();
        campRoamState.rafId = requestAnimationFrame(updateLivingIslandFrame);

        // Cho NPC chạy hào hứng đến gần vật phẩm mới/nâng cấp -> diễn anim đổi vật phẩm -> nhảy lên ăn mừng!
        function walkNpcsToItemAndCelebrate(itemType, itemName, onReadyForSwap, onComplete) {
            if (!campRoamState.actors.length) {
                if (typeof onReadyForSwap === 'function') onReadyForSwap();
                scheduleCampRoamTimeout(function () {
                    if (typeof onComplete === 'function') onComplete();
                }, 900);
                return false;
            }

            campRoamState.revealActive = true;
            abortActiveHuddle(null);

            var spotInfo = CAMP_REVEAL_STAND_SPOTS[itemType] || CAMP_REVEAL_STAND_SPOTS.table;
            var standNodes = spotInfo.nodes || [4, 3, 5];
            var itemCenterX = (typeof spotInfo.itemCenterX === 'number') ? spotInfo.itemCenterX : 230;

            var primary = campRoamState.actors.find(function (a) { return a.isPrimary; }) || campRoamState.actors[0];
            var companions = campRoamState.actors.filter(function (a) {
                return a !== primary && a.hasWalk && a.state !== 'auto_sit' && a.state !== 'pet';
            });
            var squad = [primary];
            if (companions.length > 0 && standNodes.length > 1) {
                // Chọn bạn đồng hành đang ở gần vật phẩm nhất cùng chạy tới ăn mừng
                var targetNode0 = CAMP_ROAM_NODES[standNodes[1]];
                companions.sort(function (a, b) {
                    return Math.hypot(a.x - targetNode0.x, a.y - targetNode0.y) - Math.hypot(b.x - targetNode0.x, b.y - targetNode0.y);
                });
                squad.push(companions[0]);
            }

            var triggeredSwap = false;
            var arriveGuardTid = null;

            function beginSwapAndJump() {
                if (triggeredSwap) return;
                triggeredSwap = true;
                if (arriveGuardTid) {
                    clearTimeout(arriveGuardTid);
                    arriveGuardTid = null;
                }

                if (typeof onReadyForSwap === 'function') {
                    onReadyForSwap();
                }

                var jumpDelayMs = (typeof onReadyForSwap === 'function') ? 380 : 60;
                scheduleCampRoamTimeout(function () {
                    var cheers = CAMP_REVEAL_CHEER_LINES[itemType] || CAMP_REVEAL_CHEER_LINES.table;
                    var cheerLine = cheers[Math.floor(Math.random() * cheers.length)];

                    squad.forEach(function (m, idx) {
                        if (!m || !m.el || !m.el.isConnected) return;
                        m._onRevealArrived = null;
                        m.path = [];
                        m.state = 'jump';
                        m.frameFloat = 0;
                        m.jumpLoopsRemaining = 2;
                        setActorFlip(m, m.x > itemCenterX + 14);
                        if (idx === 0) {
                            showCampMiniBubble(m.el, cheerLine, 2150, false);
                        }
                    });

                    // Hoàn tất lễ ăn mừng -> trả lại trạng thái đi dạo tự do & báo hoàn thành cho hàng chờ món kế tiếp
                    scheduleCampRoamTimeout(function () {
                        campRoamState.revealActive = false;
                        if (typeof onComplete === 'function') onComplete();
                    }, 1550);
                }, jumpDelayMs);
            }

            squad.forEach(function (member, idx) {
                if (member.state === 'auto_sit') {
                    dismountAutoSit(member);
                }
                member.targetChair = null;
                member.huddleSpot = null;
                member.huddleRole = null;
                setActorFlip(member, false);
                setActorBreathing(member, false);
                if (member.el) removeCampMiniBubble(member.el);

                var nodeIdx = standNodes[Math.min(idx, standNodes.length - 1)];
                var targetNode = CAMP_ROAM_NODES[nodeIdx] || { x: 234, y: 462 };
                member.revealFaceLeft = (targetNode.x > itemCenterX + 12);

                if (!member.hasWalk || Math.hypot(member.x - targetNode.x, member.y - targetNode.y) < 16) {
                    member.path = [];
                    member.state = 'reveal_wait';
                    setActorFlip(member, member.revealFaceLeft);
                    if (idx === 0) {
                        scheduleCampRoamTimeout(beginSwapAndJump, 160);
                    }
                } else {
                    buildActorPathToNode(member, nodeIdx, { x: targetNode.x, y: targetNode.y });
                    member.state = 'walk_to_reveal';
                    member.frameFloat = 0;
                    if (idx === 0) {
                        member._onRevealArrived = function () {
                            beginSwapAndJump();
                        };
                    }
                }
            });

            // Bảo hiểm tối đa 2.9s để NPC kịp chạy đến tận cạnh vật phẩm mà không bao giờ kẹt
            arriveGuardTid = scheduleCampRoamTimeout(function () {
                if (!triggeredSwap) beginSwapAndJump();
            }, 2900);

            return true;
        }

        // Expose nhẹ cho QA / debug kiểm thử mượt mà
        window.CAMP_LIVING_ISLAND = {
            getState: function () {
                return {
                    count: campRoamState.actors.length,
                    revealActive: !!campRoamState.revealActive,
                    huddle: campRoamState.activeHuddle ? {
                        phase: campRoamState.activeHuddle.phase,
                        members: campRoamState.activeHuddle.members.map(function (m) { return m.petId; })
                    } : null,
                    actors: campRoamState.actors.map(function (a) {
                        return {
                            petId: a.petId,
                            state: a.state,
                            dir: a.dir,
                            x: Math.round(a.x),
                            y: Math.round(a.y),
                            hasWalk: a.hasWalk,
                            autoSitChair: a.autoSitChair
                        };
                    })
                };
            },
            walkNpcsToItemAndCelebrate: walkNpcsToItemAndCelebrate,
            forceChatNow: function () {
                abortActiveHuddle(null);
                return tryStartChatHuddle(true);
            },
            forceAutoSitNow: function () {
                return tryStartAutoSit(true);
            }
        };

        // Gắn tương tác chạm vui vẻ cho các NPC đồng hành (ngoài thú cưng chính)
        campRoamState.actors.forEach(function (actor) {
            if (actor.isPrimary || !actor.el || actor.el._companionTapInit) return;
            actor.el._companionTapInit = true;
            actor.el.style.cursor = 'pointer';
            actor.el.addEventListener('click', function (e) {
                e.stopPropagation();
                if (typeof myCampState !== 'undefined' && myCampState && myCampState.hasMoved) return;
                if (typeof playSound === 'function') playSound('tap');
                if (campRoamState.activeHuddle && campRoamState.activeHuddle.members.indexOf(actor) !== -1) {
                    abortActiveHuddle(actor);
                }
                actor.state = 'tap_wave';
                actor.stateTimer = 2.2;
                actor.frameFloat = 0;
                actor.path = [];
                setActorFlip(actor, false);
                var tapSc = ((actor.perspectiveScale || 1) * 1.12).toFixed(3);
                actor.el.style.transition = 'transform 0.16s cubic-bezier(0.18, 0.89, 0.32, 1.28)';
                actor.el.style.transform = 'scale(' + tapSc + ') translateY(-5px)';
                setTimeout(function () {
                    if (actor.el) actor.el.style.transform = '';
                }, 200);
                var greet = CAMP_TAP_GREET_LINES[Math.floor(Math.random() * CAMP_TAP_GREET_LINES.length)];
                showCampMiniBubble(actor.el, greet, 2200, false);
            });
        });

        // Cập nhật đồng xu vàng & tương tác vuốt ve giữ tay trên thú cưng chính (#mycamp-anim-pet)
        function updatePetReadyBadge() {
            var badge = document.getElementById('mycamp-pet-ready-coin');
            if (!badge) return;
            var ready = isPetRewardReady();
            badge.style.display = ready ? 'flex' : 'none';
            if (ready) badge.style.opacity = '1';
        }
        updatePetReadyBadge();
        campAnimTimers['pet_cooldown'] = setInterval(function () {
            if (typeof document !== 'undefined' && document.hidden) return;
            updatePetReadyBadge();
        }, 2000);

        var primaryActor = campRoamState.actors.find(function (a) { return a.isPrimary; }) || null;
        var container = document.getElementById('mycamp-anim-pet');
        if (container && primaryActor && !container._petHoldInit) {
            container._petHoldInit = true;
            container.style.cursor = 'pointer';
            container.addEventListener('contextmenu', function (e) { e.preventDefault(); });

            function claimPetHoldReward(forceMax) {
                if (!petHoldState.rewardArmed) return;
                petHoldState.rewardArmed = false;

                if (!SAVE || !isPetRewardReady()) return;

                var holdMs = Math.max(0, Date.now() - (petHoldState.holdStartTs || Date.now()));
                var steps = forceMax
                    ? maxCoinsPerCycle
                    : Math.min(maxCoinsPerCycle, Math.max(1, Math.floor(holdMs / intervalMsPet)));
                var ecoScalePet = (typeof getCampEconomyScale === 'function') ? getCampEconomyScale() : 1;
                var scaledCardUnit = Math.max(2, Math.round(2 * ecoScalePet));
                var totalCards = steps * scaledCardUnit;

                SAVE.petCycleCoinsClaimed = 0;
                SAVE.lastPetRewardTime = Date.now();
                if (typeof advanceCampQuestCards === 'function') {
                    advanceCampQuestCards(totalCards, { silentFly: false });
                } else {
                    SAVE.cards = (SAVE.cards || 0) + totalCards;
                }

                // Mốc vuốt ve theo ngày: lần 1 tặng +1 Gợi ý, lần 3 tặng +1 Xáo thẻ
                var petTodayKey = (typeof todayKey === 'function') ? todayKey() : new Date().toISOString().slice(0, 10);
                if (SAVE.dailyPetDate !== petTodayKey) {
                    SAVE.dailyPetDate = petTodayKey;
                    SAVE.dailyPetCount = 0;
                }
                SAVE.dailyPetCount = (SAVE.dailyPetCount || 0) + 1;
                var dailyBoosterReward = null;
                if (SAVE.dailyPetCount === 1 || SAVE.dailyPetCount === 3) {
                    if (!SAVE.mahjong || typeof SAVE.mahjong !== 'object') {
                        SAVE.mahjong = { level: 1, highestCleared: 0, boosters: { undo: 3, shuffle: 3, hint: 3 }, dailyDoneDate: '', dailyTrophies: 0, totalPairsMatched: 0 };
                    }
                    if (!SAVE.mahjong.boosters) SAVE.mahjong.boosters = { undo: 3, shuffle: 3, hint: 3 };
                    if (SAVE.dailyPetCount === 1) {
                        SAVE.mahjong.boosters.hint = (SAVE.mahjong.boosters.hint || 0) + 1;
                        dailyBoosterReward = '+1 Gợi ý';
                    } else {
                        SAVE.mahjong.boosters.shuffle = (SAVE.mahjong.boosters.shuffle || 0) + 1;
                        dailyBoosterReward = '+1 Xáo thẻ';
                    }
                }

                if (typeof saveGame === 'function') saveGame();
                if (typeof updateUIStats === 'function') updateUIStats();
                if (typeof playSound === 'function') playSound(steps >= maxCoinsPerCycle ? 'win' : 'coin');

                var badge = document.getElementById('mycamp-pet-ready-coin');
                var flyOrigin = (badge && badge.style.display !== 'none') ? badge : container;

                if (typeof spawnFlyingCurrency === 'function') {
                    spawnFlyingCurrency(flyOrigin, 'cards', totalCards, { directLift: true });
                }
                if (typeof showPetFloatingToast === 'function') {
                    showPetFloatingToast(container, dailyBoosterReward ? ('+' + totalCards + ' Thẻ · ' + dailyBoosterReward) : ('+' + totalCards + ' Thẻ'), true);
                }
                if (dailyBoosterReward && typeof showToast === 'function') {
                    showToast('Vuốt ve mốc ngày (' + SAVE.dailyPetCount + '/3): Nhận thêm ' + dailyBoosterReward + '!');
                }

                if (badge) {
                    badge.style.display = 'none';
                    badge.style.opacity = '1';
                }
                updatePetReadyBadge();
                if (typeof window.updateMyCampNotifyBadge === 'function') window.updateMyCampNotifyBadge();
            }

            function stopPetHold(skipReward) {
                var wasArmed = !!petHoldState.rewardArmed;
                petHoldState.isHolding = false;
                if (petHoldState.timer) {
                    clearInterval(petHoldState.timer);
                    petHoldState.timer = null;
                }
                if (wasArmed && !skipReward) {
                    claimPetHoldReward(false);
                } else {
                    petHoldState.rewardArmed = false;
                }
                if (container) {
                    container.style.transform = '';
                }
            }

            function pulsePetChargingFeedback(chargeStep) {
                var badge = document.getElementById('mycamp-pet-ready-coin');
                var coinImg = badge ? badge.querySelector('.pet-ready-coin-img') : null;
                if (coinImg && coinImg.animate) {
                    coinImg.animate([
                        { transform: 'scale(1)' },
                        { transform: 'scale(1.28)', offset: 0.5 },
                        { transform: 'scale(1.06)' }
                    ], { duration: 240, easing: 'ease-out' });
                }
                if (container) {
                    var pSc = primaryActor.perspectiveScale || 1;
                    container.style.transform = 'scale(' + (pSc * (1.14 + chargeStep * 0.035)).toFixed(3) + ') translateY(-' + (6 + chargeStep * 1.5) + 'px)';
                }
                if (typeof playSound === 'function') playSound('tap');
            }

            function onPetTouchDown(e) {
                if (e.button !== undefined && e.button !== 0) return;
                e.stopPropagation();
                if (petHoldState.isHolding) return;

                if (campRoamState.activeHuddle && campRoamState.activeHuddle.members.indexOf(primaryActor) !== -1) {
                    abortActiveHuddle(primaryActor);
                }
                primaryActor.state = 'pet';
                primaryActor.frameFloat = 0;
                primaryActor.path = [];
                setActorFlip(primaryActor, false);
                setActorBreathing(primaryActor, false);
                var pSh = primaryActor.cfg.petSheet || primaryActor.cfg.state2Sheet;
                var pW = primaryActor.cfg.petSheet ? (primaryActor.cfg.petWidth || primaryActor.cfg.state1Width || 60) : (primaryActor.cfg.state2Width || 60);
                if (pSh) drawNpcSheetFrame(primaryActor.canvas, pSh, 0, pW);

                container.style.transition = 'transform 0.15s cubic-bezier(0.18, 0.89, 0.32, 1.28)';
                container.style.transform = 'scale(' + ((primaryActor.perspectiveScale || 1) * 1.15).toFixed(3) + ') translateY(-6px)';
                if (typeof playSound === 'function') playSound('tap');
                if (typeof recordDailyTaskProgress === 'function') {
                    recordDailyTaskProgress('camp', 1);
                }

                if (!isPetRewardReady()) {
                    if (!isPetRewardFeatureUnlocked() && activePetId === 'character01' && !document.getElementById('mycamp-golden-speech')) {
                        showMyCampGoldenWelcome(5000, true);
                    }
                    setTimeout(function () {
                        if (container && !petHoldState.isHolding) container.style.transform = '';
                    }, 200);
                    return;
                }

                petHoldState.isHolding = true;
                petHoldState.rewardArmed = true;
                petHoldState.holdStartTs = Date.now();
                var elapsedTicks = 0;
                if (petHoldState.timer) clearInterval(petHoldState.timer);
                petHoldState.timer = setInterval(function () {
                    if (!petHoldState.isHolding) {
                        clearInterval(petHoldState.timer);
                        petHoldState.timer = null;
                        return;
                    }
                    elapsedTicks += 1;
                    if (elapsedTicks >= maxCoinsPerCycle) {
                        claimPetHoldReward(true);
                        stopPetHold(true);
                    } else {
                        pulsePetChargingFeedback(elapsedTicks);
                    }
                }, intervalMsPet);
            }

            container.addEventListener('mousedown', onPetTouchDown);
            container.addEventListener('touchstart', onPetTouchDown, { passive: false });

            if (window._myCampPetEndHandler) {
                window.removeEventListener('mouseup', window._myCampPetEndHandler);
                window.removeEventListener('touchend', window._myCampPetEndHandler);
                window.removeEventListener('touchcancel', window._myCampPetEndHandler);
            }
            window._myCampPetEndHandler = function () {
                if (petHoldState.isHolding) stopPetHold(false);
            };
            window.addEventListener('mouseup', window._myCampPetEndHandler);
            window.addEventListener('touchend', window._myCampPetEndHandler);
            window.addEventListener('touchcancel', window._myCampPetEndHandler);
        }

        // Nhảy lên vui sướng đồng loạt cho TẤT CẢ NPC đang trên bãi cỏ khi nâng cấp / sắm đồ!
        window.triggerMyCampPetCelebrate = function () {
            abortActiveHuddle(null);
            campRoamState.actors.forEach(function (a) {
                if (a.state === 'auto_sit' || !a.cfg || !a.cfg.jumpSheet) return;
                a.state = 'jump';
                a.frameFloat = 0;
                a.path = [];
                setActorFlip(a, false);
                setActorBreathing(a, false);
                drawNpcSheetFrame(a.canvas, a.cfg.jumpSheet, 0, a.cfg.jumpWidth || a.cfg.state1Width || 60);
            });
        };

        if (window._pendingPetCelebrate && !document.querySelector('#modal-overlay, .modal-overlay')) {
            window._pendingPetCelebrate = false;
            setTimeout(function () {
                if (typeof window.triggerMyCampPetCelebrate === 'function') {
                    window.triggerMyCampPetCelebrate();
                }
            }, 160);
        }
    }

    // 1B. CHẠY HOẠT ẢNH 24 KHUNG (3 GIÂY @ 8 FPS) CHO CÁC NPC ĐANG NGỒI TRÊN GHẾ 1 & GHẾ 2
    ['chair1', 'chair2'].forEach(function (chairSlotKey, cIdx) {
        var guestCanvas = document.getElementById('mycamp-chair-guest-' + chairSlotKey + '-canvas');
        if (!guestCanvas) return;
        var guestPetId = guestCanvas.getAttribute('data-pet-id');
        var guestCfg = (cfg && cfg.pets && guestPetId) ? cfg.pets[guestPetId] : null;
        var sitSheet = (guestCfg && guestCfg.sitSheet) ? guestCfg.sitSheet : null;
        if (!sitSheet || !sitSheet.image) return;

        var sitImg = new Image();
        var totalSitFrames = sitSheet.totalFrames || 1;
        var sitCols = sitSheet.cols || 5;
        var sitFps = (sitSheet.fps && sitSheet.fps > 0) ? sitSheet.fps : ((guestCfg && guestCfg.fps) ? guestCfg.fps : 8);
        var sitFrameIdx = (cIdx === 1 && totalSitFrames > 8) ? Math.floor(totalSitFrames / 2) : 0;

        var sitCanvasEl = document.getElementById('mycamp-chair-guest-' + chairSlotKey + '-canvas');
        var sitCanvasCtx = null;
        function drawSitFrame(fIdx) {
            var c = (sitCanvasEl && sitCanvasEl.isConnected) ? sitCanvasEl : (sitCanvasEl = document.getElementById('mycamp-chair-guest-' + chairSlotKey + '-canvas'));
            if (!c || !sitImg.complete) return;
            if (c.width !== sitSheet.frameWidth || c.height !== sitSheet.frameHeight) {
                c.width = sitSheet.frameWidth;
                c.height = sitSheet.frameHeight;
                sitCanvasCtx = null;
            }
            var col = fIdx % sitCols;
            var row = Math.floor(fIdx / sitCols);
            var ctx = sitCanvasCtx || (sitCanvasCtx = c.getContext('2d'));
            ctx.clearRect(0, 0, c.width, c.height);
            ctx.drawImage(
                sitImg,
                col * sitSheet.frameWidth, row * sitSheet.frameHeight, sitSheet.frameWidth, sitSheet.frameHeight,
                0, 0, sitSheet.frameWidth, sitSheet.frameHeight
            );
        }

        sitImg.onload = function () { drawSitFrame(sitFrameIdx); };
        sitImg.src = sitSheet.image;
        if (sitImg.complete) drawSitFrame(sitFrameIdx);

        if (totalSitFrames > 1) {
            campAnimTimers['chair_guest_' + chairSlotKey] = setInterval(function () {
                if (typeof document !== 'undefined' && document.hidden) return;
                sitFrameIdx = (sitFrameIdx + 1) % totalSitFrames;
                drawSitFrame(sitFrameIdx);
            }, Math.round(1000 / sitFps));
        }
    });

    // 2. CHẠY HOẠT ẢNH CHO CÁC ĐỐI TƯỢNG KHÁC TRONG MYCAMP_CONFIG.items
    var itemsList = (cfg && Array.isArray(cfg.items)) ? cfg.items : [];

    itemsList.forEach(function (item) {
        // Nếu item bị ẩn trong mycamp_config.js thì không chạy hoạt ảnh
        if (item.visible === false || item.hidden === true || item.enabled === false) return;
        if (item.type === 'pet' || item.id === 'slot-pet' || item.id === 'npc-dog-golden') return;
        if (item.type === 'anim_states') {
            // Đối tượng hoạt ảnh nhiều trạng thái (Đứng 1 lúc rồi ngồi)
            var elemId = 'mycamp-anim-' + item.id;
            var imgElem = document.getElementById(elemId + '-img');
            if (!imgElem) return;

            var standFrames = item.standFrames || [];
            var sitFrames = item.sitFrames || [];
            if (!standFrames.length && !sitFrames.length) return;

            // Preload toàn bộ ảnh đứng và ngồi vào bộ nhớ cache trình duyệt
            standFrames.concat(sitFrames).forEach(function (src) {
                var img = new Image();
                img.src = src;
            });

            var fps = (item.fps && item.fps > 0) ? item.fps : 8;
            var intervalMs = Math.round(1000 / fps);

            var currentState = 'stand'; // Trạng thái ban đầu: Đứng
            var currentFrameIdx = 0;
            var stateElapsedMs = 0;
            var standDurationMs = (item.standDuration || 5) * 1000;
            var sitDurationMs = (item.sitDuration || 5) * 1000;

            campAnimTimers[item.id] = setInterval(function () {
                var img = document.getElementById(elemId + '-img');
                if (!img) return;

                var frames = (currentState === 'stand') ? standFrames : sitFrames;
                if (!frames || !frames.length) return;

                // Tiến 1 khung hình
                currentFrameIdx = (currentFrameIdx + 1) % frames.length;
                img.src = frames[currentFrameIdx];

                // Cập nhật chiều rộng tương ứng với tư thế
                var targetWidth = (currentState === 'stand')
                    ? (item.standWidth || 56)
                    : (item.sitWidth || 72);
                if (img.style.width !== targetWidth + 'px') {
                    img.style.width = targetWidth + 'px';
                }

                // Tính thời gian chuyển đổi động tác
                stateElapsedMs += intervalMs;
                var currentLimit = (currentState === 'stand') ? standDurationMs : sitDurationMs;

                // Khi hết thời gian VÀ đã hoàn thành trọn vẹn 1 chu kỳ loop
                if (stateElapsedMs >= currentLimit && currentFrameIdx === 0) {
                    currentState = (currentState === 'stand') ? 'sit' : 'stand';
                    stateElapsedMs = 0;
                    currentFrameIdx = 0;
                }
            }, intervalMs);

            // Tương tác chạm (Tap / Click)
            var container = document.getElementById(elemId);
            if (container && !container._tapInit) {
                container._tapInit = true;
                container.style.cursor = 'pointer';
                container.addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (typeof playSound === 'function') playSound('tap');

                    // Nếu đang ngồi thì bật dậy đứng ngay
                    if (currentState === 'sit') {
                        currentState = 'stand';
                        stateElapsedMs = 0;
                        currentFrameIdx = 0;
                    }

                    container.style.transition = 'transform 0.18s cubic-bezier(0.18, 0.89, 0.32, 1.28)';
                    container.style.transform = 'scale(1.18) translateY(-8px)';
                    setTimeout(function () {
                        if (container) container.style.transform = '';
                    }, 200);

                    showPetFloatingToast(container, '✨', false);
                });
            }
            return;
        }

        if (item.type !== 'anim') return;

        var framesList = item.frames || [];
        if (!framesList.length && item.framesPrefix && item.frameCount) {
            framesList = [];
            for (var f = 1; f <= item.frameCount; f++) {
                framesList.push(item.framesPrefix + f + (item.extension || '.png'));
            }
        }
        if (!framesList.length) return;

        // Preload frames to browser cache
        framesList.forEach(function (src) {
            var img = new Image();
            img.src = src;
        });

        var elemId = 'mycamp-anim-' + item.id;
        var fps = (item.fps && item.fps > 0) ? item.fps : 8;
        var intervalMs = Math.round(1000 / fps);
        var currentFrame = 0;

        campAnimTimers[item.id] = setInterval(function () {
            var img = document.getElementById(elemId + '-img');
            if (!img) return;
            currentFrame = (currentFrame + 1) % framesList.length;
            img.src = framesList[currentFrame];
        }, intervalMs);

        // Tap reaction
        var container = document.getElementById(elemId);
        if (container && !container._tapInit) {
            container._tapInit = true;
            container.style.cursor = 'pointer';
            container.addEventListener('click', function (e) {
                e.stopPropagation();
                if (typeof playSound === 'function') playSound('tap');

                container.style.transition = 'transform 0.18s cubic-bezier(0.18, 0.89, 0.32, 1.28)';
                container.style.transform = 'scale(1.18) translateY(-8px)';
                setTimeout(function () {
                    if (container) container.style.transform = '';
                }, 200);

                showPetFloatingToast(container, '✨', false);
            });
        }
    });
}

function getSeatedGuestOnChair(slotKey) {
    if (typeof SAVE === 'undefined' || !SAVE) return null;
    var map = SAVE.myCampSeatedGuests;
    if (!map || typeof map !== 'object') return null;
    var seatedId = map[slotKey] || null;
    var standingId = SAVE.activePet || 'character01';
    if (seatedId && seatedId === standingId) {
        map[slotKey] = null;
        return null;
    }
    return seatedId;
}

function clearSeatedGuestByPetId(petId) {
    if (typeof SAVE === 'undefined' || !SAVE || !petId) return;
    if (!SAVE.myCampSeatedGuests || typeof SAVE.myCampSeatedGuests !== 'object') return;
    if (SAVE.myCampSeatedGuests.chair1 === petId) SAVE.myCampSeatedGuests.chair1 = null;
    if (SAVE.myCampSeatedGuests.chair2 === petId) SAVE.myCampSeatedGuests.chair2 = null;
}

function seatNpcOnCampChair(slotKey, petId) {
    if (typeof SAVE === 'undefined' || !SAVE) return false;
    if (slotKey !== 'chair1' && slotKey !== 'chair2') return false;
    var standingId = SAVE.activePet || 'character01';
    if (petId && petId === standingId) return false;
    if (!SAVE.myCampSeatedGuests || typeof SAVE.myCampSeatedGuests !== 'object') {
        SAVE.myCampSeatedGuests = { chair1: null, chair2: null };
    }
    var otherKey = (slotKey === 'chair1') ? 'chair2' : 'chair1';
    if (SAVE.myCampSeatedGuests[otherKey] === petId) {
        SAVE.myCampSeatedGuests[otherKey] = null;
    }
    SAVE.myCampSeatedGuests[slotKey] = petId || null;
    if (typeof saveGame === 'function') saveGame();
    return true;
}

function clearCampChairGuest(slotKey) {
    if (typeof SAVE === 'undefined' || !SAVE) return false;
    if (!SAVE.myCampSeatedGuests || typeof SAVE.myCampSeatedGuests !== 'object') return false;
    if (slotKey) {
        SAVE.myCampSeatedGuests[slotKey] = null;
    } else {
        SAVE.myCampSeatedGuests.chair1 = null;
        SAVE.myCampSeatedGuests.chair2 = null;
    }
    if (typeof saveGame === 'function') saveGame();
    return true;
}
window.getSeatedGuestOnChair = getSeatedGuestOnChair;
window.seatNpcOnCampChair = seatNpcOnCampChair;
window.clearCampChairGuest = clearCampChairGuest;

function renderMyCampScene() {
    var stage = document.getElementById('mycamp-stage');
    var itemsContainer = document.getElementById('mycamp-items-container') || stage;
    var screen = document.getElementById('my-camp-screen');
    if (!stage) return;

    var cfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;
    var bgCfg = (cfg && cfg.background) ? cfg.background : {};
    var bgWidth = (bgCfg.width !== undefined) ? bgCfg.width : 400;
    var bgHeight = (bgCfg.height !== undefined) ? bgCfg.height : Math.round(bgWidth * 1640 / 1100);
    var bgColor = bgCfg.color || '#566443';
    var bgSrc = (typeof getMyCampBackgroundSrc === 'function')
        ? getMyCampBackgroundSrc()
        : (bgCfg.src || 'assets/images_webp/background/bg_nuimatthan.webp');

    // 1. Cấu hình 3 lớp nền: Lớp 1 (đáy): bg_game_all.jpg 100% cover; Lớp 2: hòn đảo trại; Lớp 3: gradient overlay đè 20% chân đảo
    if (screen) {
        screen.style.backgroundImage = "url('assets/images_webp/ui/bg_game_all.webp')";
        screen.style.backgroundPosition = "center top";
        screen.style.backgroundRepeat = "no-repeat";
        screen.style.backgroundSize = "cover";
        screen.style.backgroundColor = '#263622';

        // Lớp gradient overlay đè lên 20% phía dưới hòn đảo
        var gradOverlay = document.getElementById('mycamp-gradient-overlay');
        if (!gradOverlay) {
            gradOverlay = document.createElement('div');
            gradOverlay.id = 'mycamp-gradient-overlay';
            gradOverlay.className = 'mycamp-gradient-overlay';
            screen.appendChild(gradOverlay);
        }

        // Hiệu ứng ánh sáng nhẹ (Lighting Effect)
        var lightOverlay = document.getElementById('mycamp-lighting-overlay');
        if (!lightOverlay) {
            lightOverlay = document.createElement('div');
            lightOverlay.id = 'mycamp-lighting-overlay';
            lightOverlay.className = 'mycamp-lighting-overlay';
            screen.appendChild(lightOverlay);
        }
        var lightCfg = bgCfg.lighting || {};
        if (lightCfg.enabled) {
            lightOverlay.style.display = 'block';
            var lColor = lightCfg.color || 'rgba(255, 255, 215, 0.26)';
            var lPosX = lightCfg.positionX || '50%';
            var lPosY = lightCfg.positionY || '18%';
            var lSize = lightCfg.size || '72%';
            lightOverlay.style.background = 'radial-gradient(circle at ' + lPosX + ' ' + lPosY + ', ' + lColor + ' 0%, rgba(255, 255, 255, 0) ' + lSize + ')';
            if (lightCfg.pulse) {
                lightOverlay.classList.add('mycamp-light-pulse');
            } else {
                lightOverlay.classList.remove('mycamp-light-pulse');
            }
        } else {
            lightOverlay.style.display = 'none';
            lightOverlay.classList.remove('mycamp-light-pulse');
        }
    }

    // 2. Cố định kích thước nền và căn giữa sân khấu cắm trại
    stage.style.width = bgWidth + 'px';
    stage.style.height = bgHeight + 'px';
    stage.style.marginLeft = (-Math.round(bgWidth / 2)) + 'px';
    stage.style.marginTop = (-Math.round(bgHeight / 2)) + 'px';

    // 3. Ảnh nền khu trại (luôn nằm cùng tọa độ với các item)
    var bgImg = document.getElementById('mycamp-bg-img');
    if (bgImg) {
        if (bgImg.getAttribute('src') !== bgSrc) bgImg.src = bgSrc;
        bgImg.style.width = '100%';
        bgImg.style.height = '100%';
    }

    // 4. Lưới ô căn chỉnh (Grid overlay)
    var gridOverlay = document.getElementById('mycamp-grid-overlay');
    if (gridOverlay && cfg && cfg.grid) {
        gridOverlay.style.display = cfg.grid.show ? 'block' : 'none';
        if (cfg.grid.cellWidth && cfg.grid.cellHeight) {
            gridOverlay.style.backgroundSize = cfg.grid.cellWidth + 'px ' + cfg.grid.cellHeight + 'px';
        }
        if (cfg.grid.opacity !== undefined) {
            gridOverlay.style.opacity = cfg.grid.opacity;
        }
    }

    // 5. Render danh sách các đối tượng từ MYCAMP_CONFIG.items theo Chương đang xem
    var activeChapterId = (typeof getActiveCampChapterId === 'function') ? getActiveCampChapterId() : 1;
    var activeChapterMeta = (typeof getCampChapterMeta === 'function') ? getCampChapterMeta(activeChapterId) : null;
    if (SAVE && activeChapterMeta && SAVE.activeLocation !== activeChapterMeta.locId) {
        SAVE.activeLocation = activeChapterMeta.locId;
        var bgImgSync = document.getElementById('mycamp-bg-img');
        if (bgImgSync && typeof getMyCampBackgroundSrc === 'function') {
            bgImgSync.src = getMyCampBackgroundSrc();
        }
    }
    var isChapter1 = (activeChapterId === 1);
    var eq = (isChapter1 && SAVE && SAVE.myCampEquipped) ? SAVE.myCampEquipped : {};
    var itemsList = (cfg && Array.isArray(cfg.items)) ? cfg.items : [];
    var activeLampData = (isChapter1 && typeof getActiveCampLampItemData === 'function') ? getActiveCampLampItemData() : null;
    var activeLocId = (SAVE && SAVE.activeLocation) ? SAVE.activeLocation : 'loc_dongdo';

    // Banner nhẹ khi đang đứng ở Chương 2+ (xây lại từ đầu, bộ vật phẩm mới Coming Soon)
    var chBannerEl = document.getElementById('mycamp-chapter-banner');
    if (chBannerEl) {
        if (!isChapter1 && activeChapterMeta) {
            chBannerEl.innerHTML =
                '<span class="mcb-text"><b>' + activeChapterMeta.title + ' · ' + activeChapterMeta.name + '</b><span>Vật phẩm mới: <em>Coming Soon</em></span></span>' +
                '<button type="button" class="mcb-back-ch1-btn" id="btn-mcb-back-ch1">Xem Ch.1</button>';
            chBannerEl.style.display = 'flex';
            var backCh1Btn = chBannerEl.querySelector('#btn-mcb-back-ch1');
            if (backCh1Btn) {
                backCh1Btn.onclick = function (e) {
                    e.stopPropagation();
                    switchToCampChapter(1);
                };
            }
        } else {
            chBannerEl.style.display = 'none';
            chBannerEl.innerHTML = '';
        }
    }

    // Đã bỏ mũi tên nâng cấp ngoài màn Trại Của Tôi để đảo sạch thoáng; vật phẩm hoàn thành xếp trong mục Đồ cắm trại!
    function buildCampUpgradeBtnHtml() {
        return '';
    }

    var chairSlotConfigs = {};
    var html = '';
    itemsList.forEach(function (baseItem) {
        var locOv = (baseItem.locationOverrides && baseItem.locationOverrides[activeLocId])
            ? baseItem.locationOverrides[activeLocId]
            : null;
        var item = locOv ? Object.assign({}, baseItem, locOv) : baseItem;

        // TÍNH NĂNG ẨN / HIỆN: Nếu đặt visible: false hoặc hidden: true thì bỏ qua không vẽ lên bãi cắm trại
        if (item.visible === false || item.hidden === true || item.enabled === false) return;
        if (item.type === 'slot' && (item.slotKey === 'chair1' || item.slotKey === 'chair2')) {
            chairSlotConfigs[item.slotKey] = item;
        }

        var style = 'position:absolute;' +
            'left:' + (typeof item.left === 'number' ? item.left + 'px' : item.left) + ';' +
            'top:' + (typeof item.top === 'number' ? item.top + 'px' : item.top) + ';' +
            'width:' + (typeof item.width === 'number' ? item.width + 'px' : item.width) + ';' +
            'height:' + (typeof item.height === 'number' ? item.height + 'px' : item.height) + ';' +
            'z-index:' + (item.zIndex !== undefined ? item.zIndex : 10) + ';';

        if (item.transform) style += 'transform:' + item.transform + ';';
        if (item.extraStyle) style += item.extraStyle + ';';

        var imgFit = item.fit ? ('object-fit:' + item.fit + ';height:100%;') : '';

        if (item.type === 'pet' || item.id === 'slot-pet' || item.id === 'npc-dog-golden') {
            // Dựng TẤT CẢ thú cưng người chơi đã sở hữu lên bãi cỏ (trừ bạn đang ngồi ghế mời thủ công)
            var activePetId = (SAVE && SAVE.activePet) ? SAVE.activePet : 'character01';
            var ownedList = (SAVE && Array.isArray(SAVE.ownedPets) && SAVE.ownedPets.length) ? SAVE.ownedPets : [activePetId];
            var manualChair1 = getSeatedGuestOnChair('chair1');
            var manualChair2 = getSeatedGuestOnChair('chair2');

            var grassPetIds = [];
            function pushUniqueGrassPet(pid) {
                if (!pid || grassPetIds.indexOf(pid) !== -1) return;
                if (pid !== activePetId && (pid === manualChair1 || pid === manualChair2)) return;
                var pc = (cfg && cfg.pets && cfg.pets[pid]) ? cfg.pets[pid] : null;
                if (!pc || (!pc.state1Sheet && !pc.state2Sheet)) return;
                grassPetIds.push(pid);
            }
            pushUniqueGrassPet(activePetId);
            ownedList.forEach(pushUniqueGrassPet);

            grassPetIds.forEach(function (pid, pIdx) {
                var petConfig = cfg.pets[pid];
                var s1Sheet = petConfig.state1Sheet || petConfig.state2Sheet;
                var boxW = (typeof petConfig.width === 'number') ? petConfig.width : (item.width || 76);
                var boxH = (typeof petConfig.height === 'number') ? petConfig.height : (item.height || 90);
                var spot = CAMP_ISLAND_SPAWN_SPOTS[pIdx % CAMP_ISLAND_SPAWN_SPOTS.length];
                var petLeft = (pIdx === 0 && typeof petConfig.left === 'number') ? petConfig.left : Math.round(spot.x - boxW * 0.5);
                var petTop = (pIdx === 0 && typeof petConfig.top === 'number') ? petConfig.top : Math.round(spot.y - boxH);
                var petZ = computeCampFootZIndex(petTop + boxH);
                var initPScale = computeCampPerspectiveScale(petTop + boxH);
                var isPrimary = (pid === activePetId);
                var elemId = isPrimary ? 'mycamp-anim-pet' : ('mycamp-anim-pet-' + pid);
                var extraCls = isPrimary ? ' mycamp-roam-pet' : ' mycamp-roam-pet mycamp-companion-pet';
                var initialW = petConfig.state1Width || 60;

                var petStyle = 'position:absolute;' +
                    'left:' + petLeft + 'px;' +
                    'top:' + petTop + 'px;' +
                    'width:' + boxW + 'px;' +
                    'height:' + boxH + 'px;' +
                    'z-index:' + petZ + ';' +
                    '--pet-persp-scale:' + initPScale.toFixed(3) + ';' +
                    '--pet-bubble-scale:' + Math.min(2.0, 1 / initPScale).toFixed(3) + ';' +
                    'display:flex;align-items:flex-end;justify-content:center;';

                html += '<div id="' + elemId + '" class="mycamp-item mycamp-anim-item mycamp-pet' + extraCls + ' mycamp-pet-' + pid + '" data-pet-id="' + pid + '" style="' + petStyle + '" title="' + (petConfig.name || '') + '">';
                html += '<div class="mycamp-pet-shadow" aria-hidden="true"></div>';
                html += '<canvas id="' + elemId + '-canvas" class="mycamp-prop-img" style="display:block;width:' + initialW + 'px;height:auto;pointer-events:none;" width="' + s1Sheet.frameWidth + '" height="' + s1Sheet.frameHeight + '"></canvas>';
                if (isPrimary) {
                    html += '<div id="mycamp-pet-ready-coin" class="pet-ready-coin" style="display:none;"><img src="assets/images_webp/mahjong/icon_mj_pairs.webp" class="pet-ready-coin-img" alt="Thẻ"></div>';
                }
                html += '</div>';
            });
            return;
        }

        if (item.type === 'shop_decor') {
            var ownedDecors = (SAVE && Array.isArray(SAVE.ownedDecors)) ? SAVE.ownedDecors : [];
            var activeDecors = (SAVE && Array.isArray(SAVE.activeDecors)) ? SAVE.activeDecors : [];
            var isDecorShown = isChapter1 && ownedDecors.indexOf(item.decorId) !== -1 && activeDecors.indexOf(item.decorId) !== -1;
            var sElemId = 'mycamp-decor-' + item.id;
            if (isDecorShown) {
                html += '<div id="' + sElemId + '" class="mycamp-item mycamp-shop-decor mycamp-' + item.id + '" style="' + style + '" title="' + (item.name || '') + '">';
                html += '<img src="' + item.src + '" class="mycamp-prop-img" style="' + imgFit + '" alt="' + (item.name || '') + '">';
                html += '</div>';
            } else {
                html += '<div id="' + sElemId + '" class="mycamp-item mycamp-shop-decor mycamp-' + item.id + '" style="' + style + 'display:none;" title="' + (item.name || '') + '"></div>';
            }
            return;
        }

        if (item.type === 'decor' || item.type === 'cloud') {
            // Nếu là cột đèn icon_den.webp (id: 'lamp'): ẩn cột đèn nếu người chơi chưa sở hữu đèn Level 6+
            if (item.id === 'lamp' && !activeLampData) {
                html += '<div id="mycamp-decor-lamp" class="mycamp-item mycamp-lamp" style="' + style + 'display:none;" title="' + (item.name || '') + '"></div>';
                return;
            }
            // Vật trang trí cố định (Cây thông, cột đèn, đám mây, v.v.)
            var elemId = 'mycamp-decor-' + item.id;
            var cloudClass = item.type === 'cloud'
                ? (' mycamp-cloud ' + (item.animClass || (item.id === 'cloud-top' ? 'mycamp-cloud-top-anim' : (item.id === 'cloud-bottom' ? 'mycamp-cloud-bottom-anim' : ''))))
                : '';
            var cloudImgStyle = (item.opacity !== undefined) ? ('opacity:' + item.opacity + ';') : '';
            html += '<div id="' + elemId + '" class="mycamp-item mycamp-' + item.id + cloudClass + '" style="' + style + '" title="' + (item.name || '') + '">';
            html += '<img src="' + item.src + '" class="mycamp-prop-img" style="' + imgFit + cloudImgStyle + '" alt="' + (item.name || '') + '">';
            html += '</div>';
        } else if (item.type === 'anim_states') {
            // Đối tượng hoạt ảnh nhiều trạng thái luân phiên (Đứng 1 lúc rồi ngồi)
            var elemId = 'mycamp-anim-' + item.id;
            var initialSrc = (item.standFrames && item.standFrames[0]) || (item.sitFrames && item.sitFrames[0]) || '';
            var initialWidth = item.standWidth || 56;
            html += '<div id="' + elemId + '" class="mycamp-item mycamp-anim-item mycamp-' + item.id + '" style="' + style + 'display:flex;align-items:flex-end;justify-content:center;" title="' + (item.name || '') + '">';
            html += '<img id="' + elemId + '-img" src="' + initialSrc + '" class="mycamp-prop-img" style="display:block;width:' + initialWidth + 'px;height:auto;pointer-events:none;" alt="' + (item.name || '') + '">';
            html += '</div>';
        } else if (item.type === 'anim') {
            // Đối tượng hoạt ảnh chuỗi hình (Sprite animation)
            var elemId = 'mycamp-anim-' + item.id;
            var framesList = item.frames || [];
            if (!framesList.length && item.framesPrefix && item.frameCount) {
                framesList = [];
                for (var f = 1; f <= item.frameCount; f++) {
                    framesList.push(item.framesPrefix + f + (item.extension || '.png'));
                }
            }
            var initialSrc = framesList[0] || '';
            html += '<div id="' + elemId + '" class="mycamp-item mycamp-anim-item mycamp-' + item.id + '" style="' + style + '" title="' + (item.name || '') + '">';
            html += '<img id="' + elemId + '-img" src="' + initialSrc + '" class="mycamp-prop-img" style="' + imgFit + '" alt="' + (item.name || '') + '">';
            html += '</div>';
        } else if (item.type === 'slot') {
            // Slot gắn đồ trang bị người chơi thu thập
            var elemId = 'mycamp-slot-' + item.slotKey;
            var upgradeBtnHtml = buildCampUpgradeBtnHtml(item.slotKey);
            var hasUpgradeCls = upgradeBtnHtml ? ' has-camp-upgrade' : '';

            // Trường hợp đặc biệt: Đèn bão treo dưới cột đèn (slotKey === 'lamp', từ Level 6)
            if (item.slotKey === 'lamp') {
                if (activeLampData) {
                    html += '<div id="' + elemId + '" class="mycamp-item mycamp-lamp-item' + hasUpgradeCls + '" data-item-id="' + activeLampData.id + '" style="' + style + '" title="' + (activeLampData.name || item.name || '') + '">';
                    html += '<img src="' + activeLampData.path + '" class="mycamp-prop-img" style="' + imgFit + '" alt="' + (activeLampData.name || item.name || '') + '">';
                    html += upgradeBtnHtml;
                    html += '</div>';
                } else if (upgradeBtnHtml) {
                    html += '<div id="' + elemId + '" class="mycamp-item mycamp-lamp-item is-empty-upgrade-slot' + hasUpgradeCls + '" style="' + style + 'min-height:36px;" title="' + (item.name || '') + '">';
                    html += upgradeBtnHtml;
                    html += '</div>';
                } else {
                    html += '<div id="' + elemId + '" class="mycamp-item mycamp-lamp-item" style="' + style + 'display:none;" title="' + (item.name || '') + '"></div>';
                }
                return;
            }

            var eqKey = (item.slotKey === 'drink1' || item.slotKey === 'drink2') ? 'drink' : item.slotKey;
            var equippedVal = eq[eqKey];
            var equippedId = (typeof equippedVal === 'object' && equippedVal) ? equippedVal.id : equippedVal;

            // BẢO VỆ TUYỆT ĐỐI: Chỉ hiển thị nếu vật phẩm thực sự nằm trong kho SAVE.campItems của người chơi
            var itemUid = (typeof equippedVal === 'object' && equippedVal) ? equippedVal.uid : null;
            var existsInCamp = false;
            if (SAVE && Array.isArray(SAVE.campItems)) {
                if (itemUid) {
                    existsInCamp = SAVE.campItems.some(function (it) { return it.uid === itemUid; });
                }
                if (!existsInCamp && equippedId) {
                    existsInCamp = SAVE.campItems.some(function (it) { return it.id === equippedId; });
                }
            }

            var itemData = null;
            if (existsInCamp && equippedId) {
                if (typeof KHUTRAI_ITEMS !== 'undefined' && KHUTRAI_ITEMS[equippedId]) {
                    itemData = KHUTRAI_ITEMS[equippedId];
                } else {
                    itemData = {
                        name: (typeof getItemCleanName === 'function') ? getItemCleanName(equippedId) : equippedId,
                        path: (typeof getItemImagePath === 'function') ? getItemImagePath(equippedId) : ('assets/images_webp/items/' + equippedId + '.webp')
                    };
                }
            }

            if (itemData) {
                var isChairSlot = (item.slotKey === 'chair1' || item.slotKey === 'chair2');
                var seatedPetId = isChairSlot ? getSeatedGuestOnChair(item.slotKey) : null;
                var seatedPetCfg = (seatedPetId && cfg && cfg.pets && cfg.pets[seatedPetId] && cfg.pets[seatedPetId].sitSheet)
                    ? cfg.pets[seatedPetId]
                    : null;
                var chairSeatCfg = (cfg && cfg.chairSeatConfig) ? cfg.chairSeatConfig : null;
                var handOverlaySrc = (seatedPetCfg && chairSeatCfg && chairSeatCfg.handLayers && equippedId)
                    ? chairSeatCfg.handLayers[equippedId]
                    : null;
                var seatedCls = seatedPetCfg ? ' has-seated-guest' : '';

                var isTableSlot = (item.slotKey === 'table');
                var activeTableFeast = null;
                if (isTableSlot && cfg && cfg.tableFeasts && SAVE && Array.isArray(SAVE.ownedDecors) && Array.isArray(SAVE.activeDecors)) {
                    var feastIds = Object.keys(cfg.tableFeasts);
                    for (var fi = 0; fi < feastIds.length; fi++) {
                        var fId = feastIds[fi];
                        if (SAVE.ownedDecors.indexOf(fId) !== -1 && SAVE.activeDecors.indexOf(fId) !== -1) {
                            activeTableFeast = cfg.tableFeasts[fId];
                            break;
                        }
                    }
                }
                var feastCls = activeTableFeast ? ' has-table-feast' : '';

                html += '<div id="' + elemId + '" class="mycamp-item mycamp-' + item.slotKey + hasUpgradeCls + seatedCls + feastCls + '" data-item-id="' + equippedId + '" style="' + style + '" title="' + (itemData.name || item.name || '') + '">';
                html += '<img src="' + itemData.path + '" class="mycamp-prop-img" style="' + imgFit + '" alt="' + (itemData.name || item.name || '') + '">';

                // Lớp bữa tiệc bày lên trên mặt bàn (BBQ / Trà Chiều / Cafe)
                if (activeTableFeast) {
                    var fW = activeTableFeast.width || 60;
                    var fTop = (typeof activeTableFeast.top === 'number') ? activeTableFeast.top : -4;
                    var fLeftOff = (typeof activeTableFeast.offsetX === 'number') ? activeTableFeast.offsetX : 0;
                    var feastStyle = 'width:' + fW + 'px;top:' + fTop + 'px;margin-left:' + fLeftOff + 'px;';
                    html += '<img src="' + activeTableFeast.src + '" class="mycamp-table-feast-overlay" style="' + feastStyle + '" alt="' + (activeTableFeast.name || '') + '">';
                }

                // Lớp 2 & 3: Chỉ dựng NPC ngồi và lớp tay cầm ghế (*_hand.webp) khi có NPC ngồi vào ghế!
                if (seatedPetCfg) {
                    var seatOff = (chairSeatCfg && chairSeatCfg.offsetsByChair && (chairSeatCfg.offsetsByChair[equippedId] || chairSeatCfg.offsetsByChair.default))
                        ? (chairSeatCfg.offsetsByChair[equippedId] || chairSeatCfg.offsetsByChair.default)
                        : { dx: 0, dy: -10, scale: 1 };
                    var guestW = Math.round((seatedPetCfg.sitWidth || 56) * (seatOff.scale || 1));
                    var totalDx = (seatOff.dx || 0) + (seatedPetCfg.sitOffsetX || 0);
                    var totalDy = (seatOff.dy || 0) + (seatedPetCfg.sitOffsetY || 0);
                    var guestStyle = 'width:' + guestW + 'px;margin-left:' + totalDx + 'px;margin-bottom:' + (-totalDy) + 'px;';
                    html += '<canvas id="mycamp-chair-guest-' + item.slotKey + '-canvas" class="mycamp-chair-guest-canvas" data-pet-id="' + seatedPetId + '" width="' + seatedPetCfg.sitSheet.frameWidth + '" height="' + seatedPetCfg.sitSheet.frameHeight + '" style="' + guestStyle + '"></canvas>';
                    if (handOverlaySrc) {
                        html += '<img src="' + handOverlaySrc + '" class="mycamp-chair-hand-overlay" alt="">';
                    }
                }

                html += upgradeBtnHtml;
                html += '</div>';
            } else {
                var defaultSlotMap = {
                    tent: 'assets/images_webp/items_khutrai/trai_lv0.webp',
                    chair1: 'assets/images_webp/items_khutrai/ghe_lv0_1.webp',
                    chair2: 'assets/images_webp/items_khutrai/ghe_lv0_2.webp',
                    table: 'assets/images_webp/items_khutrai/ban_lv0.webp'
                };
                var defaultZMap = { tent: 8, chair2: 9, chair1: 10, table: 11 };
                var placeholderSrc = item.defaultSrc || defaultSlotMap[item.slotKey] || '';
                if (placeholderSrc) {
                    var phZ = (item.placeholderZIndex !== undefined) ? item.placeholderZIndex : (defaultZMap[item.slotKey] !== undefined ? defaultZMap[item.slotKey] : (item.zIndex !== undefined ? item.zIndex : 10));
                    var placeholderStyle = 'position:absolute;' +
                        'left:' + (typeof item.left === 'number' ? item.left + 'px' : item.left) + ';' +
                        'top:' + (typeof item.top === 'number' ? item.top + 'px' : item.top) + ';' +
                        'width:' + (typeof item.width === 'number' ? item.width + 'px' : item.width) + ';' +
                        'height:' + (typeof item.height === 'number' ? item.height + 'px' : item.height) + ';' +
                        'z-index:' + phZ + ';';
                    if (item.transform) placeholderStyle += 'transform:' + item.transform + ';';
                    if (item.extraStyle) placeholderStyle += item.extraStyle + ';';
                    var phTitle = item.defaultName || item.name || '';
                    html += '<div id="' + elemId + '" class="mycamp-item mycamp-' + item.slotKey + ' is-placeholder-slot' + hasUpgradeCls + '" data-placeholder="1" style="' + placeholderStyle + '" title="' + phTitle + '">';
                    html += '<img src="' + placeholderSrc + '" class="mycamp-prop-img" style="' + imgFit + '" alt="' + phTitle + '">';
                    html += upgradeBtnHtml;
                    html += '</div>';
                } else if (upgradeBtnHtml) {
                    html += '<div id="' + elemId + '" class="mycamp-item mycamp-' + item.slotKey + ' is-empty-upgrade-slot' + hasUpgradeCls + '" style="' + style + 'min-height:40px;" title="' + (item.name || '') + '">';
                    html += upgradeBtnHtml;
                    html += '</div>';
                } else {
                    html += '<div id="' + elemId + '" class="mycamp-item mycamp-' + item.slotKey + '" style="' + style + 'display:none;" title="' + (item.name || '') + '"></div>';
                }
            }
        }
    });

    itemsContainer.innerHTML = html;

    // Cập nhật số vật phẩm đang chờ trang bị trên nút Đồ cắm trại & thanh tiến trình Gameplay
    if (typeof updateCampQuestProgressUI === 'function') {
        updateCampQuestProgressUI();
    }

    // Khởi động các bộ chạy hoạt ảnh chuỗi hình
    startCampAnimators();

    // Khởi tạo bộ tương tác chạm rung lắc, nhún nhảy cho các đồ vật trên đảo
    initMyCampItemTapInteractions();

    // Áp dụng transform pan & zoom hiện tại
    applyMyCampTransform();

    // Khởi tạo / cập nhật hiệu ứng PixiJS (Khói lửa trại, Nắng Godray, Đèn phát sáng) & GSAP rơi đồ xuống đảo
    if (typeof VISUAL_FX !== 'undefined' && VISUAL_FX.onCampSceneRendered) {
        var isVisible = screen && screen.style.display !== 'none';
        var dropSlot = isVisible ? (window._pendingCampDropSlotKey || null) : null;
        if (isVisible) window._pendingCampDropSlotKey = null;
        VISUAL_FX.onCampSceneRendered(dropSlot);
    }
}

// ==========================================
// HIỆU ỨNG TƯƠNG TÁC KHI NGƯỜI CHƠI CHẠM VÀO ĐỒ VẬT TRONG TRẠI CỦA BẠN
// - Đèn: lúc lắc đung đưa như con lắc
// - Lều: nhún nhún co giãn đàn hồi
// - Ghế: nhún nhún nảy tưng tưng
// - Bàn: lắc lắc nghiêng qua lại
// - Bếp: rung nhẹ
// ==========================================
function playFallbackCssAnimation(el, className) {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth; // Force reflow
    el.classList.add(className);
    setTimeout(function () {
        if (el) el.classList.remove(className);
    }, 900);
}

function triggerCampItemTapReaction(itemEl) {
    if (!itemEl) return;
    // Bỏ qua thú cưng vì có cơ chế vuốt ve giữ chạm riêng
    if (itemEl.id === 'mycamp-anim-pet' || itemEl.classList.contains('mycamp-pet')) return;

    var elId = itemEl.id || '';
    var slotKey = '';
    var mSlot = elId.match(/^mycamp-slot-([a-zA-Z0-9_-]+)/);
    if (mSlot) slotKey = mSlot[1];
    var mDecor = elId.match(/^mycamp-decor-([a-zA-Z0-9_-]+)/);
    var decorId = mDecor ? mDecor[1] : '';

    if (typeof playSound === 'function') {
        playSound('tap');
    }
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
        try { navigator.vibrate(15); } catch (e) {}
    }

    var hasGSAP = typeof gsap !== 'undefined';

    // 0. Ô ĐẤT MẶC ĐỊNH KHI CHƯA GHÉP ĐỒ (PLACEHOLDER GROUND PATCH)
    if (itemEl.dataset.placeholder === '1' || itemEl.classList.contains('is-placeholder-slot')) {
        if (hasGSAP) {
            gsap.killTweensOf(itemEl);
            gsap.fromTo(itemEl,
                { scaleX: 1, scaleY: 1 },
                {
                    keyframes: [
                        { scaleX: 1.04, scaleY: 0.97, duration: 0.09, ease: 'power1.out' },
                        { scaleX: 0.99, scaleY: 1.01, duration: 0.11, ease: 'sine.inOut' },
                        { scaleX: 1.00, scaleY: 1.00, duration: 0.10, ease: 'sine.out' }
                    ],
                    transformOrigin: '50% 80%',
                    onComplete: function () {
                        gsap.set(itemEl, { clearProps: 'scaleX,scaleY,transformOrigin' });
                    }
                }
            );
        }
        return;
    }

    // 1. CHIẾC ĐÈN LÚC LẮC (LAMP PENDULUM SWING)
    if (slotKey === 'lamp' || decorId === 'lamp' || itemEl.classList.contains('mycamp-lamp-item') || itemEl.classList.contains('mycamp-lamp')) {
        var lampEl = document.getElementById('mycamp-slot-lamp') || itemEl;
        var poleEl = document.getElementById('mycamp-decor-lamp');

        // Cột đèn rung nhẹ nếu bấm vào cột
        if (poleEl && hasGSAP) {
            gsap.killTweensOf(poleEl);
            gsap.fromTo(poleEl, 
                { rotation: 0 },
                {
                    keyframes: [
                        { rotation: 2, duration: 0.08, ease: 'power1.out' },
                        { rotation: -1.5, duration: 0.1, ease: 'sine.inOut' },
                        { rotation: 0.8, duration: 0.09, ease: 'sine.inOut' },
                        { rotation: 0, duration: 0.08, ease: 'sine.out' }
                    ],
                    transformOrigin: '50% 100%'
                }
            );
        }

        // Đèn bão lúc lắc qua lại như con lắc treo
        if (lampEl) {
            if (hasGSAP) {
                gsap.killTweensOf(lampEl);
                gsap.fromTo(lampEl,
                    { rotation: 0 },
                    {
                        keyframes: [
                            { rotation: 18, duration: 0.16, ease: 'power2.out' },
                            { rotation: -14, duration: 0.20, ease: 'sine.inOut' },
                            { rotation: 10, duration: 0.18, ease: 'sine.inOut' },
                            { rotation: -6, duration: 0.16, ease: 'sine.inOut' },
                            { rotation: 3, duration: 0.14, ease: 'sine.inOut' },
                            { rotation: 0, duration: 0.12, ease: 'sine.out' }
                        ],
                        transformOrigin: '50% 4%',
                        onComplete: function () {
                            gsap.set(lampEl, { clearProps: 'rotation,transformOrigin' });
                        }
                    }
                );
            } else {
                playFallbackCssAnimation(lampEl, 'vfx-camp-tap-lamp');
            }
        }
        return;
    }

    // 2. CHIẾC LỀU NHÚN NHÚN (TENT SQUASH & STRETCH SPRING)
    if (slotKey === 'tent' || itemEl.classList.contains('mycamp-tent')) {
        if (hasGSAP) {
            gsap.killTweensOf(itemEl);
            gsap.fromTo(itemEl,
                { scaleX: 1, scaleY: 1, y: 0 },
                {
                    keyframes: [
                        { scaleX: 1.15, scaleY: 0.85, y: 2, duration: 0.11, ease: 'power2.out' },
                        { scaleX: 0.90, scaleY: 1.12, y: -9, duration: 0.16, ease: 'power1.out' },
                        { scaleX: 1.07, scaleY: 0.95, y: 0, duration: 0.14, ease: 'sine.inOut' },
                        { scaleX: 0.98, scaleY: 1.02, y: -2, duration: 0.12, ease: 'sine.inOut' },
                        { scaleX: 1.00, scaleY: 1.00, y: 0, duration: 0.12, ease: 'sine.out' }
                    ],
                    transformOrigin: '50% 100%',
                    onComplete: function () {
                        gsap.set(itemEl, { clearProps: 'scaleX,scaleY,y,transformOrigin' });
                    }
                }
            );
        } else {
            playFallbackCssAnimation(itemEl, 'vfx-camp-tap-tent');
        }
        return;
    }

    // 3. CHIẾC GHẾ NHÚN NHÚN (CHAIR BOUNCY HOP & SPRING)
    if (slotKey === 'chair1' || slotKey === 'chair2' || itemEl.classList.contains('mycamp-chair1') || itemEl.classList.contains('mycamp-chair2')) {
        if (hasGSAP) {
            gsap.killTweensOf(itemEl);
            gsap.fromTo(itemEl,
                { scaleX: 1, scaleY: 1, y: 0 },
                {
                    keyframes: [
                        { scaleX: 1.14, scaleY: 0.86, y: 2, duration: 0.09, ease: 'power2.out' },
                        { scaleX: 0.91, scaleY: 1.12, y: -12, duration: 0.16, ease: 'power2.out' },
                        { scaleX: 1.08, scaleY: 0.93, y: 0, duration: 0.13, ease: 'power2.in' },
                        { scaleX: 0.97, scaleY: 1.03, y: -3, duration: 0.12, ease: 'sine.inOut' },
                        { scaleX: 1.00, scaleY: 1.00, y: 0, duration: 0.12, ease: 'sine.out' }
                    ],
                    transformOrigin: '50% 100%',
                    onComplete: function () {
                        gsap.set(itemEl, { clearProps: 'scaleX,scaleY,y,transformOrigin' });
                    }
                }
            );
        } else {
            playFallbackCssAnimation(itemEl, 'vfx-camp-tap-chair');
        }
        return;
    }

    // 4. CHIẾC BÀN LẮC LẮC (TABLE WOBBLE & TILT)
    if (slotKey === 'table' || itemEl.classList.contains('mycamp-table')) {
        if (hasGSAP) {
            gsap.killTweensOf(itemEl);
            gsap.fromTo(itemEl,
                { x: 0, rotation: 0 },
                {
                    keyframes: [
                        { x: -6, rotation: -5, duration: 0.09, ease: 'power2.out' },
                        { x: 6, rotation: 4.5, duration: 0.12, ease: 'sine.inOut' },
                        { x: -4, rotation: -3, duration: 0.12, ease: 'sine.inOut' },
                        { x: 3, rotation: 1.8, duration: 0.12, ease: 'sine.inOut' },
                        { x: -1, rotation: -0.8, duration: 0.10, ease: 'sine.inOut' },
                        { x: 0, rotation: 0, duration: 0.10, ease: 'sine.out' }
                    ],
                    transformOrigin: '50% 100%',
                    onComplete: function () {
                        gsap.set(itemEl, { clearProps: 'x,rotation,transformOrigin' });
                    }
                }
            );
        } else {
            playFallbackCssAnimation(itemEl, 'vfx-camp-tap-table');
        }
        return;
    }

    // 5. BẾP LỬA RUNG NHẸ (STOVE RUMBLE)
    if (slotKey === 'stove' || itemEl.classList.contains('mycamp-stove')) {
        if (hasGSAP) {
            gsap.killTweensOf(itemEl);
            gsap.fromTo(itemEl,
                { scaleX: 1, scaleY: 1, y: 0 },
                {
                    keyframes: [
                        { scaleX: 1.09, scaleY: 0.91, y: 1, duration: 0.08, ease: 'power2.out' },
                        { scaleX: 0.95, scaleY: 1.07, y: -5, duration: 0.13, ease: 'power1.out' },
                        { scaleX: 1.04, scaleY: 0.96, y: 0, duration: 0.12, ease: 'sine.inOut' },
                        { scaleX: 1.00, scaleY: 1.00, y: 0, duration: 0.10, ease: 'sine.out' }
                    ],
                    transformOrigin: '50% 100%',
                    onComplete: function () {
                        gsap.set(itemEl, { clearProps: 'scaleX,scaleY,y,transformOrigin' });
                    }
                }
            );
        } else {
            playFallbackCssAnimation(itemEl, 'vfx-camp-tap-stove');
        }
        return;
    }

    // 6. CÁC ĐỒ TRANG TRÍ HOẶC CÂY CỐI KHÁC (GENTLE SWAY)
    if (hasGSAP) {
        gsap.killTweensOf(itemEl);
        gsap.fromTo(itemEl,
            { scaleX: 1, scaleY: 1, y: 0 },
            {
                keyframes: [
                    { scaleX: 1.08, scaleY: 0.92, duration: 0.09, ease: 'power1.out' },
                    { scaleX: 0.96, scaleY: 1.06, y: -4, duration: 0.14, ease: 'sine.inOut' },
                    { scaleX: 1.02, scaleY: 0.98, y: 0, duration: 0.11, ease: 'sine.inOut' },
                    { scaleX: 1.00, scaleY: 1.00, y: 0, duration: 0.10, ease: 'sine.out' }
                ],
                transformOrigin: '50% 100%',
                onComplete: function () {
                    gsap.set(itemEl, { clearProps: 'scaleX,scaleY,y,transformOrigin' });
                }
            }
        );
    } else {
        playFallbackCssAnimation(itemEl, 'vfx-camp-tap-stove');
    }
}

function initMyCampItemTapInteractions() {
    var itemsContainer = document.getElementById('mycamp-items-container');
    if (!itemsContainer || itemsContainer._itemTapInit) return;
    itemsContainer._itemTapInit = true;

    itemsContainer.addEventListener('click', function (e) {
        // Nếu người chơi đang rê chuột hoặc vuốt để kéo màn hình thì bỏ qua
        if (typeof myCampState !== 'undefined' && myCampState && myCampState.hasMoved) return;

        // Ưu tiên xử lý bấm vào nút mũi tên nâng cấp (icon_update_item.webp) nằm giữa item
        var upgradeBtn = e.target.closest('.mycamp-upgrade-btn');
        if (upgradeBtn && itemsContainer.contains(upgradeBtn)) {
            e.stopPropagation();
            e.preventDefault();
            if (typeof playSound === 'function') playSound('click');
            openCampUpgradeConfirmModal(upgradeBtn.dataset.upgradeType, upgradeBtn.dataset.upgradeItemId);
            return;
        }

        var itemEl = e.target.closest('.mycamp-item');
        if (!itemEl || !itemsContainer.contains(itemEl)) return;
        // Bỏ qua thú cưng vì có cơ chế vuốt ve giữ chạm riêng
        if (itemEl.id === 'mycamp-anim-pet' || itemEl.classList.contains('mycamp-pet')) return;

        e.stopPropagation();
        triggerCampItemTapReaction(itemEl);

        // Chỉ mở popup Mời bạn ngồi ghế khi chạm vào Ghế 1 hoặc Ghế 2 (Lv.2+); các món khác chỉ rung nhún vui mắt
        var elId = itemEl.id || '';
        if (elId === 'mycamp-slot-chair1' || elId === 'mycamp-slot-chair2') {
            var tapChairSlot = (elId === 'mycamp-slot-chair2') ? 'chair2' : 'chair1';
            if (getEquippedLevelForType('chair') >= 2) {
                openCampItemStatusModal('chair', tapChairSlot);
            }
        }
    });
}

// Tự động gắn sự kiện cho các nút điều khiển Trại Của Bạn
if (typeof document !== 'undefined' && typeof document.getElementById === 'function') {
    function initMyCampListeners() {
        var myCampBtn = document.getElementById('btn-my-camp');
        if (myCampBtn) {
            myCampBtn.onclick = function () {
                openMyCamp();
            };
        }
        var backBtn = document.getElementById('btn-mycamp-back');
        if (backBtn) {
            backBtn.onclick = function () {
                closeMyCamp();
            };
        }
        var playBtn = document.getElementById('btn-mycamp-play');
        if (playBtn) {
            playBtn.onclick = function () {
                closeMyCamp();
            };
        }
        var decorBtn = document.getElementById('btn-mycamp-decor');
        if (decorBtn) {
            decorBtn.onclick = function () {
                openCampItemsModal();
            };
        }
        var journeyBtn = document.getElementById('btn-camp-journey');
        if (journeyBtn) {
            journeyBtn.onclick = function () {
                if (typeof playSound === 'function') playSound('click');
                openCampJourneyModal();
            };
        }
        var resetBtn = document.getElementById('btn-mycamp-reset');
        if (resetBtn) {
            resetBtn.onclick = function () {
                resetMyCampView(true);
            };
        }
        initMyCampViewportInteractions();
        initMyCampItemTapInteractions();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initMyCampListeners);
    } else {
        initMyCampListeners();
    }
}


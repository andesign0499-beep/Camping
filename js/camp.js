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

var ICON_GOLD_HTML = '<img class="inline-ui-icon" src="assets/images_webp/ui/icon_glod.webp" alt="Vàng">';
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
}

var _popupRibbonSeq = 0;
function buildPopupRibbonHtml(titleText) {
    if (!titleText) return '';
    _popupRibbonSeq++;
    var arcId = 'popup-ribbon-arc-' + _popupRibbonSeq;
    var safeText = String(titleText)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
    return '<div class="popup-ribbon">' +
        '<svg class="popup-ribbon-svg" viewBox="0 0 356 64" aria-hidden="true">' +
            '<defs><path id="' + arcId + '" d="M 12,43 Q 178,24 344,43" /></defs>' +
            '<text class="popup-ribbon-svg-text">' +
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
    if (isWinModal) {
        overlay.classList.add('win-modal-overlay');
    }

    var ribbonHtml = (titleText && !isWinModal) ? buildPopupRibbonHtml(titleText) : '';
    var closeIconHtml = (!isWinModal && !isPosterModal)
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

    overlay.addEventListener('click', function (e) {
        if (e.target === overlay) closeModal();
    });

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
    PopupQueue.wrap('openHoneyIntroModal', 4);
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
        'trai_lv4': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv4.webp', name: 'Bạt Tăng Che Nắng' },
        'trai_lv5': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv5.webp', name: 'Lều Vòm Cắm Trại 2 Người' },
        'trai_lv6': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv6.webp', name: 'Lều Gia Đình Chống Gió' },
        'trai_lv7': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv7.webp', name: 'Lều Kim Tự Tháp Glamping' },
        'trai_lv8': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv8.webp', name: 'Biệt Thự Lều Glamping' },
        'trai_lv9': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv9.webp', name: 'Lều Safari Hoàng Gia' },
        'trai_lv10': { type: 'tent', path: 'assets/images_webp/items_khutrai/trai_lv10.webp', name: 'Lều Dome Kính Thiên Văn' },
        'trai_lv11': { type: 'tent', path: 'assets/images_webp/items_khutrai/trai_lv11.webp', name: 'Biệt Thự Vòm Glamping' },
        'trai_lv12': { type: 'tent', path: 'assets/images_webp/items_khutrai/trai_lv112.webp', name: 'Lâu Đài Cắm Trại Đỉnh Cao' },

        // --- BÀN DÃ NGOẠI (TABLE) ---
        'ban_lv1':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv1.webp',  name: 'Bàn Nhôm Vuông Mini' },
        'ban_lv2':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv2.webp',  name: 'Bàn Vải Gấp Dã Ngoại' },
        'ban_lv3':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv3.webp',  name: 'Bàn Trà Dã Ngoại' },
        'ban_lv4':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv4.webp',  name: 'Bàn Gỗ Cuộn Dã Ngoại' },
        'ban_lv5':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv5.webp',  name: 'Bàn Dã Ngoại Kèm Giá Lưới' },
        'ban_lv6':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv6.webp',  name: 'Bàn Cắm Trại Đa Năng' },
        'ban_lv7':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv7.webp',  name: 'Bàn Chiến Thuật IGT' },
        'ban_lv8':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv8.webp',  name: 'Trạm Bếp Nấu Ăn Glamping' },
        'ban_lv9':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv9.webp',  name: 'Bàn Tiệc Gỗ Sồi Hoàng Gia' },
        'ban_lv10': { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv10.webp', name: 'Bàn Quầy Bar Cắm Trại' },
        'ban_lv11': { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv11.webp', name: 'Bàn Đảo Bếp Sang Trọng' },
        'ban_lv12': { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv12.webp', name: 'Bàn Hoàng Gia Đỉnh Cao' },

        // --- BẾP & LỬA TRẠI (STOVE) ---
        'bep_lv1':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv1.webp',  name: 'Nhánh Củi Khô' },
        'bep_lv2':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv2.webp',  name: 'Khúc Gỗ Tròn' },
        'bep_lv3':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv3.webp',  name: 'Bó Củi Buộc Dây' },
        'bep_lv4':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv4.webp',  name: 'Hố Đá Xếp Lửa' },
        'bep_lv5':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv5.webp',  name: 'Đống Củi Trại Vòng Đá' },
        'bep_lv6':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv6.webp',  name: 'Lửa Trại Rực Hồng' },

        // --- GHẾ DÃ NGOẠI (CHAIR) ---
        'ghe_lv1':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv1.webp',  name: 'Ghế Đôn Xếp Mini' },
        'ghe_lv2':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv2.webp',  name: 'Ghế Xếp Tựa Lưng Xanh' },
        'ghe_lv3':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv3.webp',  name: 'Ghế Xếp Dã Ngoại Màu Cát' },
        'ghe_lv4':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv4.webp',  name: 'Ghế Xếp Có Tay Vịn' },
        'ghe_lv5':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv5.webp',  name: 'Ghế Câu Cá Có Khay' },
        'ghe_lv6':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv6.webp',  name: 'Ghế Mặt Trăng Moon Chair' },
        'ghe_lv7':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv7.webp',  name: 'Ghế Tựa Lưng Cao Có Gối' },
        'ghe_lv8':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv8.webp',  name: 'Ghế Đạo Diễn Cao Cấp' },
        'ghe_lv9':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv9.webp',  name: 'Ghế Sofa Hơi Đôi Dã Ngoại' },
        'ghe_lv10': { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv10.webp', name: 'Ghế Bập Bênh Thư Giãn' },
        'ghe_lv11': { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv11.webp', name: 'Giường Xếp Glamping Đệm Dày' },
        'ghe_lv12': { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv12.webp', name: 'Ghế Ngai Vàng Cắm Trại Đỉnh Cao' },

        // --- ĐÈN BÃO TREO CỘT ĐÈN TỪ LEVEL 6 (LAMP) ---
        'congcu_lv6':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv6.webp',  name: 'Đèn Bão Dã Ngoại Vintage' },
        'congcu_lv7':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv7.webp',  name: 'Đèn Cắm Trại Chân Cao Tripod' },
        'congcu_lv8':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv8.webp',  name: 'Đèn Bão Cổ Điển Retro' },
        'congcu_lv9':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv9.webp',  name: 'Cột Đèn Glamping Đôi' },
        'congcu_lv10': { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv10.webp', name: 'Đèn Thao Tác Chuyên Dụng' },
        'congcu_lv11': { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv11.webp', name: 'Hệ Thống Chiếu Sáng Trại Glamping' },
        'congcu_lv12': { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv12.webp', name: 'Đèn Cực Quang Glamping Thượng Hạng' }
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

    var items = Array.isArray(SAVE.campItems) ? SAVE.campItems : [];
    var nonChairSlots = ['tent', 'table', 'stove', 'lamp'];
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
    function getSlotType(slot) {
        if (slot === 'tent') return 'tent';
        if (slot === 'table') return 'table';
        if (slot === 'stove') return 'stove';
        if (slot === 'lamp') return 'lamp';
        return null;
    }

    nonChairSlots.forEach(function (slot) {
        if (eq[slot]) return;
        if (uneq[slot]) return;

        var targetType = getSlotType(slot);
        if (!targetType) return;

        var candidates = items.filter(function (it) {
            if (usedUids[it.uid]) return false;
            var cfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[it.id] : null;
            var itType = cfg ? cfg.type : null;
            if (!itType) {
                var prefix = String(it.id).split('_lv')[0];
                var lv = parseInt(String(it.id).split('_lv')[1], 10) || 1;
                if (prefix === 'trai' && lv >= 4) itType = 'tent';
                else if (prefix === 'ban') itType = 'table';
                else if (prefix === 'bep') itType = 'stove';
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
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'chair1';
            return true;
        } else if ((forceUpgrade || (!isManual && !uneq.chair1 && !uneq.chair2)) && newLv > curChairLv) {
            eq.chair1 = { id: itemId, uid: sameChairs[0].uid };
            eq.chair2 = { id: itemId, uid: sameChairs[1].uid };
            if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'chair2';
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
    var slots = ['tent', 'chair1', 'chair2', 'table', 'stove', 'lamp'];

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
        if (typeof window !== 'undefined') window._pendingCampDropSlotKey = 'chair2';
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
    var slots = ['tent', 'chair1', 'chair2', 'table', 'stove', 'lamp'];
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

    campList.forEach(function (it) {
        if (!it || !it.id) return;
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
    }
];

function openCamp(highlightLevel, onBack, initialTab) {
    var petsList = (typeof PET_CHARACTERS !== 'undefined') ? PET_CHARACTERS : [
        { id: 'character01', name: 'Golden', img: 'assets/images_webp/ui/character01.webp', price: 0 },
        { id: 'character04', name: 'Poodle', img: 'assets/images_webp/ui/character04.webp', price: 25 },
        { id: 'character03', name: 'Bulldog', img: 'assets/images_webp/ui/character03.webp', price: 45 },
        { id: 'character10', name: 'Ba Tư', img: 'assets/images_webp/ui/character10.webp', price: 90 },
        { id: 'character07', name: 'Mèo Anh', img: 'assets/images_webp/ui/character07.webp', price: 180 },
        { id: 'character06', name: 'Xiêm', img: 'assets/images_webp/ui/character06.webp', price: 250 }
    ];

    var defaultTab = (initialTab === 'pets' || initialTab === 'decor') ? initialTab : 'locations';

    var overlay = createModal(
        '<div class="camp-tab-nav">' +
            '<button class="camp-tab-btn btn-3s' + (defaultTab === 'locations' ? ' active' : '') + '" id="tab-btn-locations">' + (typeof I18N !== 'undefined' ? I18N.t('camp.tab_destinations') : 'Điểm đến') + '</button>' +
            '<button class="camp-tab-btn btn-3s' + (defaultTab === 'pets' ? ' active' : '') + '" id="tab-btn-pets">' + (typeof I18N !== 'undefined' ? I18N.t('camp.tab_pets') : 'Thú cưng') + '</button>' +
            '<button class="camp-tab-btn btn-3s' + (defaultTab === 'decor' ? ' active' : '') + '" id="tab-btn-decor">Trang trí</button>' +
        '</div>' +
        '<div id="camp-pane-locations" class="camp-tab-pane" style="' + (defaultTab === 'locations' ? '' : 'display:none;') + '">' +
            '<div class="modal-sub" id="loc-unlocked-sub">' + (typeof I18N !== 'undefined' ? I18N.t('camp.dest_sub', { count: (SAVE.ownedLocations ? SAVE.ownedLocations.length : 1), total: (typeof CAMP_LOCATIONS !== 'undefined' ? CAMP_LOCATIONS.length : 9) }) : 'Bộ sưu tập bối cảnh điểm đến') + '</div>' +
            '<div class="locations-scroll-wrap">' +
                '<div class="locations-list" id="locations-list-container"></div>' +
            '</div>' +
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
    var tabBtnLocations = overlay.querySelector('#tab-btn-locations');
    var tabBtnDecor = overlay.querySelector('#tab-btn-decor');
    var panePets = overlay.querySelector('#camp-pane-pets');
    var paneLocations = overlay.querySelector('#camp-pane-locations');
    var paneDecor = overlay.querySelector('#camp-pane-decor');
    var petsGridContainer = overlay.querySelector('#pets-grid-container');
    var petsSub = overlay.querySelector('#pets-unlocked-sub');
    var locationsListContainer = overlay.querySelector('#locations-list-container');
    var locSub = overlay.querySelector('#loc-unlocked-sub');
    var decorGridContainer = overlay.querySelector('#decor-grid-container');
    var decorSub = overlay.querySelector('#decor-unlocked-sub');

    function switchTab(tab) {
        tabBtnPets.classList.toggle('active', tab === 'pets');
        tabBtnLocations.classList.toggle('active', tab === 'locations');
        if (tabBtnDecor) tabBtnDecor.classList.toggle('active', tab === 'decor');

        panePets.style.display = (tab === 'pets') ? '' : 'none';
        paneLocations.style.display = (tab === 'locations') ? '' : 'none';
        if (paneDecor) paneDecor.style.display = (tab === 'decor') ? '' : 'none';

        if (tab === 'pets') {
            renderPetsGrid();
        } else if (tab === 'locations') {
            renderLocationsList();
        } else if (tab === 'decor') {
            renderDecorsGrid();
        }
    }

    tabBtnPets.onclick = function () { switchTab('pets'); };
    tabBtnLocations.onclick = function () { switchTab('locations'); };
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
                if (typeof ensurePetOrderGroups === 'function') {
                    ensurePetOrderGroups(SAVE.playerLevel || 1);
                }
                saveGame();

                if (typeof updateUIStats === 'function') updateUIStats();
                if (typeof updateCompanionAvatar === 'function') updateCompanionAvatar();
                if (typeof renderOrders === 'function') renderOrders();
                if (typeof playSound === 'function') playSound('win');
                showToast('Đã chọn ' + pet.name + ' đồng hành!');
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

    function renderLocationsList() {
        if (!SAVE.ownedLocations || !Array.isArray(SAVE.ownedLocations)) SAVE.ownedLocations = ['loc_dongdo'];
        SAVE.ownedLocations = SAVE.ownedLocations.filter(function (id) { return id !== 'loc_doibu'; });
        if (!SAVE.ownedLocations.includes('loc_dongdo')) SAVE.ownedLocations.unshift('loc_dongdo');
        var locations = (typeof CAMP_LOCATIONS !== 'undefined') ? CAMP_LOCATIONS : [];
        if (!SAVE.activeLocation || !locations.some(function (l) { return l.id === SAVE.activeLocation; })) {
            SAVE.activeLocation = 'loc_dongdo';
        }
        var ownedCount = SAVE.ownedLocations.length;
        if (locSub) {
            locSub.innerHTML = (typeof I18N !== 'undefined')
                ? I18N.t('camp.dest_sub', { count: ownedCount, total: locations.length })
                : ('Đã sở hữu: <b>' + ownedCount + '/' + locations.length + '</b> điểm đến cắm trại');
        }

        var html = '';
        locations.forEach(function (loc) {
            var isOwned = SAVE.ownedLocations.includes(loc.id);
            var isActive = (SAVE.activeLocation === loc.id);
            var cardCls = 'location-card' + (isActive ? ' is-active' : '');
            var locName = (typeof I18N !== 'undefined' && loc.nameKey) ? I18N.t('camp.' + loc.nameKey) : loc.name;

            var priceHtml = '';
            if (isOwned) {
                var statusText = isActive
                    ? ((typeof I18N !== 'undefined') ? I18N.t('camp.dest_active') : 'Đang dùng làm cảnh nền')
                    : ((typeof I18N !== 'undefined') ? I18N.t('camp.dest_owned') : 'Đã sở hữu');
                priceHtml = '<div class="loc-price-status ' + (isActive ? 'active' : 'owned') + '">' +
                    statusText +
                '</div>';
            } else {
                var p = (typeof loc.price === 'number') ? loc.price : 75;
                priceHtml = '<div class="loc-price">' +
                    p.toLocaleString('vi-VN') + ' ' + (typeof ICON_RUBY_HTML !== 'undefined' ? ICON_RUBY_HTML : '💎') +
                '</div>';
            }

            var btnHtml = '';
            if (isActive) {
                btnHtml = '<button class="loc-action-btn btn-active" disabled>' +
                    ((typeof I18N !== 'undefined') ? I18N.t('camp.dest_using') : 'Đang dùng') +
                '</button>';
            } else if (isOwned) {
                btnHtml = '<button class="loc-action-btn btn-equip" data-id="' + loc.id + '">' +
                    ((typeof I18N !== 'undefined') ? I18N.t('camp.dest_select') : 'Sử dụng') +
                '</button>';
            } else {
                btnHtml = '<button class="loc-action-btn btn-buy" data-id="' + loc.id + '">' +
                    ((typeof I18N !== 'undefined') ? I18N.t('camp.dest_buy') : 'Mua') +
                '</button>';
            }

            var cloudHtml = (loc.id === 'loc_matthan')
                ? '<div class="loc-card-clouds">' +
                    '<img src="assets/images_webp/background/may2.webp" class="loc-card-cloud loc-card-cloud-top" alt="Mây đỉnh">' +
                    '<img src="assets/images_webp/background/may1.webp" class="loc-card-cloud loc-card-cloud-bottom" alt="Mây sườn">' +
                  '</div>'
                : '';

            html += '<div class="' + cardCls + '">' +
                '<div class="loc-card-img-wrap">' +
                    '<img src="' + loc.img + '" alt="' + locName + '" class="loc-card-img">' +
                    cloudHtml +
                '</div>' +
                '<div class="loc-card-footer">' +
                    '<div class="loc-info-col">' +
                        '<div class="loc-name">' + locName + '</div>' +
                        priceHtml +
                    '</div>' +
                    '<div class="loc-action-col">' +
                        btnHtml +
                    '</div>' +
                '</div>' +
            '</div>';
        });

        locationsListContainer.innerHTML = html;
        enhanceAll3sButtons(locationsListContainer);

        locationsListContainer.querySelectorAll('.btn-buy').forEach(function (btn) {
            btn.onclick = function () {
                var locId = btn.dataset.id;
                var loc = locations.find(function (l) { return l.id === locId; });
                if (!loc) return;
                var cost = (typeof loc.price === 'number') ? loc.price : 75;
                var currentGems = (typeof playerGems !== 'undefined') ? playerGems : (SAVE.gems || 0);
                var locName = (typeof I18N !== 'undefined' && loc.nameKey) ? I18N.t('camp.' + loc.nameKey) : loc.name;

                if (currentGems < cost) {
                    if (typeof playSound === 'function') playSound('error');
                    showToast('Chưa đủ Kim Cương để mua ' + locName + '!');
                    return;
                }

                if (typeof playerGems !== 'undefined') {
                    playerGems -= cost;
                    SAVE.gems = playerGems;
                } else {
                    SAVE.gems = Math.max(0, (SAVE.gems || 0) - cost);
                }

                if (!SAVE.ownedLocations.includes(locId)) {
                    SAVE.ownedLocations.push(locId);
                }
                SAVE.activeLocation = locId;
                saveGame();

                if (typeof updateUIStats === 'function') updateUIStats();
                if (typeof updateActiveLocationBackground === 'function') updateActiveLocationBackground();
                if (typeof playSound === 'function') playSound('win');
                showToast('Mở khóa cảnh nền: ' + locName + '!');
                renderLocationsList();
                if (typeof renderMyCampScene === 'function') renderMyCampScene();
            };
        });

        locationsListContainer.querySelectorAll('.btn-equip').forEach(function (btn) {
            btn.onclick = function () {
                var locId = btn.dataset.id;
                var loc = locations.find(function (l) { return l.id === locId; });
                if (!loc) return;
                var locName = (typeof I18N !== 'undefined' && loc.nameKey) ? I18N.t('camp.' + loc.nameKey) : loc.name;
                SAVE.activeLocation = locId;
                saveGame();

                if (typeof updateActiveLocationBackground === 'function') updateActiveLocationBackground();
                if (typeof playSound === 'function') playSound('tap');
                showToast('Đổi cảnh nền: ' + locName + '!');
                renderLocationsList();
                if (typeof renderMyCampScene === 'function') renderMyCampScene();
            };
        });
    }

    function renderDecorsGrid() {
        if (!decorGridContainer) return;
        if (!SAVE.ownedDecors || !Array.isArray(SAVE.ownedDecors)) SAVE.ownedDecors = [];
        if (!SAVE.activeDecors || !Array.isArray(SAVE.activeDecors)) SAVE.activeDecors = SAVE.ownedDecors.slice();

        var ownedCount = SAVE.ownedDecors.length;
        if (decorSub) {
            decorSub.innerHTML = 'Đã sở hữu: <b>' + ownedCount + '/' + CAMP_DECORS.length + '</b> đồ trang trí';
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
                if (!SAVE.activeDecors.includes(decorId)) SAVE.activeDecors.push(decorId);
                saveGame();

                if (typeof updateUIStats === 'function') updateUIStats();
                if (typeof playSound === 'function') playSound('camp_equip');
                showToast('Đã mua và đặt ' + dc.name + ' vào khu trại!', '#2e7d32');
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
                    SAVE.activeDecors.push(decorId);
                    if (typeof playSound === 'function') playSound('camp_equip');
                    showToast('Đã đặt ' + dc.name + ' vào khu trại!', '#2e7d32');
                }
                saveGame();
                renderDecorsGrid();
                if (typeof renderMyCampScene === 'function') renderMyCampScene();
            };
        });
    }

    if (defaultTab === 'pets') {
        renderPetsGrid();
    } else if (defaultTab === 'decor') {
        renderDecorsGrid();
    } else {
        renderLocationsList();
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
    { type: 'tent',  label: 'Lều',     title: 'Lều Trại (Lv.4 – Lv.12)' },
    { type: 'table', label: 'Bàn',     title: 'Bàn Dã Ngoại (Lv.1 – Lv.12)' },
    { type: 'chair', label: 'Ghế ×2',  title: 'Ghế Dã Ngoại · Bộ 2 chiếc (Lv.1 – Lv.12)' },
    { type: 'stove', label: 'Bếp',     title: 'Bếp & Lửa Trại (Lv.1 – Lv.12)' },
    { type: 'lamp',  label: 'Đèn',     title: 'Đèn Bão (Lv.6 – Lv.12)' }
];

function getKhutraiItemLevel(itemId) {
    var parts = String(itemId || '').split('_lv');
    return parseInt(parts[1], 10) || 1;
}

// Giá mua đồ dựng Trại = mức năng lượng cần thiết để tạo ra món đó: 2^(lv - 1) (ghế mua 2 chiếc = 2 * 2^(lv - 1))
function getKhutraiPurchasePrice(itemId) {
    var cfg = (typeof KHUTRAI_ITEMS !== 'undefined') ? KHUTRAI_ITEMS[itemId] : null;
    if (!cfg) return 0;
    var lv = Math.max(1, Math.min(12, getKhutraiItemLevel(itemId)));
    var energyCost = Math.pow(2, lv - 1);
    if (cfg.type === 'chair') return energyCost * 2; // Ghế mua 2 cái 1 lúc
    return energyCost;
}

function getKhutraiCatalogList(filterType) {
    if (typeof KHUTRAI_ITEMS === 'undefined' || !KHUTRAI_ITEMS) return [];
    var list = [];
    KHUTRAI_SHOP_GROUPS.forEach(function (grp) {
        if (filterType && filterType !== 'all' && grp.type !== filterType) return;
        var itemsInGrp = Object.keys(KHUTRAI_ITEMS).filter(function (id) {
            return KHUTRAI_ITEMS[id] && KHUTRAI_ITEMS[id].type === grp.type;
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

function isKhutraiItemUnlockedByQuest(itemId) {
    if (!SAVE) return false;
    var mapCnt = (SAVE.itemCompletedCounts && typeof SAVE.itemCompletedCounts[itemId] === 'number')
        ? SAVE.itemCompletedCounts[itemId]
        : 0;
    if (mapCnt > 0) return true;
    return isKhutraiItemOwned(itemId);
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

function openCampItemsModal(onClose) {
    if (!SAVE.campItems || !Array.isArray(SAVE.campItems)) SAVE.campItems = [];
    reconcileMyCampEquipped();

    var title = (typeof I18N !== 'undefined' && I18N.t('camp.decor_modal_title')) ? I18N.t('camp.decor_modal_title') : 'ĐỒ CẮM TRẠI';
    var selectedItemId = null;
    var isAutoUpgradeOn = (typeof SAVE !== 'undefined' && SAVE) ? (SAVE.autoUpgradeCamp !== false) : true;

    var overlay = createModal(
        '<div class="camp-items-modal-pane">' +
            '<div class="camp-items-wrap">' +
                '<div id="camp-items-grid"></div>' +
            '</div>' +
            '<div id="camp-info-bar" class="camp-info-bar" style="display:none;"></div>' +
        '</div>' +
        '<div class="camp-auto-upgrade-row">' +
            '<label class="camp-auto-upgrade-label" for="chk-camp-auto-upgrade">' +
                '<input type="checkbox" id="chk-camp-auto-upgrade" class="camp-auto-upgrade-chk"' + (isAutoUpgradeOn ? ' checked' : '') + '>' +
                '<span>Tự động nâng cấp khi vào Trại</span>' +
            '</label>' +
        '</div>',
        'camp-box camp-decor-modal kem-wood-modal',
        title
    );

    var infoBar = overlay.querySelector('#camp-info-bar');
    var itemsGrid = overlay.querySelector('#camp-items-grid');
    var autoChk = overlay.querySelector('#chk-camp-auto-upgrade');
    if (autoChk) {
        autoChk.onchange = function () {
            if (typeof SAVE !== 'undefined' && SAVE) {
                SAVE.autoUpgradeCamp = !!autoChk.checked;
                if (typeof saveGame === 'function') saveGame();
            }
            if (typeof window.updateMyCampNotifyBadge === 'function') {
                window.updateMyCampNotifyBadge();
            }
            if (typeof playSound === 'function') playSound('tap');
            if (typeof showToast === 'function') {
                showToast(autoChk.checked ? 'Đã bật tự động mua nâng cấp khi vào Trại' : 'Đã tắt tự động mua khi vào Trại');
            }
        };
    }

    function renderCampItems() {
        if (!SAVE.campItems || !Array.isArray(SAVE.campItems)) SAVE.campItems = [];
        reconcileMyCampEquipped();

        var curCoins = (typeof playerCoins !== 'undefined') ? playerCoins : (SAVE.coins || 0);

        if (selectedItemId && KHUTRAI_ITEMS[selectedItemId]) {
            if (infoBar) infoBar.style.display = '';
            var cfg = KHUTRAI_ITEMS[selectedItemId];
            var lv = getKhutraiItemLevel(selectedItemId);
            var isChair = (cfg.type === 'chair');
            var unlocked = isKhutraiItemUnlockedByQuest(selectedItemId);
            var owned = isKhutraiItemOwned(selectedItemId);
            var ownedEntries = getOwnedKhutraiEntries(selectedItemId);
            var isEquipped = owned && ownedEntries.some(isItemEquippedInMyCamp);
            var price = getKhutraiPurchasePrice(selectedItemId);

            if (infoBar) {
                if (!unlocked) {
                    infoBar.innerHTML = '<div class="camp-info-content">' +
                        '<div class="camp-info-name"><b>??? (Lv.' + lv + ')</b> <span style="color:var(--popup-text-muted, #826651);font-size:11px;font-weight:500;">— Chưa mở bán</span></div>' +
                        '<div class="camp-info-actions"><span style="color:var(--popup-text-muted, #826651);font-size:11.5px;font-weight:500;">Hoàn thành món này trong nhiệm vụ để mở!</span></div>' +
                    '</div>';
                } else {
                    var btnHtml = '';
                    if (!owned) {
                        var canAfford = curCoins >= price;
                        btnHtml = '<button class="btn-3s ' + (canAfford ? 'btn-green' : 'btn-gray') + ' size-32 camp-inline-buy-btn" id="camp-inline-buy-btn">' +
                            (isChair ? 'Mua 2 ghế · ' : 'Mua · ') + price.toLocaleString('vi-VN') + ' ' + ICON_GOLD_HTML +
                        '</button>';
                    } else if (isEquipped) {
                        btnHtml = '<button class="btn-3s btn-gray size-32 camp-inline-equip-btn" id="camp-inline-equip-btn">Tháo ra</button>';
                    } else {
                        btnHtml = '<button class="btn-3s btn-green size-32 camp-inline-equip-btn" id="camp-inline-equip-btn">Sử dụng</button>';
                    }

                    var metaText = isEquipped
                        ? ' <span style="color:var(--popup-status-success-text, #2E7A4B);font-size:11px;font-weight:600;">(Đang dùng ở Trại)</span>'
                        : (owned
                            ? ' <span style="color:var(--popup-text-muted, #826651);font-size:11px;font-weight:500;">(Đã sở hữu)</span>'
                            : (isChair ? ' <span style="color:var(--popup-status-warning-text, #9C5918);font-size:11px;font-weight:600;">(Bộ 2 ghế)</span>' : ''));

                    infoBar.innerHTML = '<div class="camp-info-content">' +
                        '<div class="camp-info-name"><b>' + cfg.name + ' (Lv.' + lv + ')</b>' + metaText + '</div>' +
                        '<div class="camp-info-actions">' + btnHtml + '</div>' +
                    '</div>';

                    var buyBtn = infoBar.querySelector('#camp-inline-buy-btn');
                    if (buyBtn) {
                        enhance3sButton(buyBtn);
                        buyBtn.onclick = function (e) {
                            e.stopPropagation();
                            var res = purchaseKhutraiItem(selectedItemId);
                            if (!res.ok) {
                                if (res.reason === 'no_gold') {
                                    if (typeof playSound === 'function') playSound('tap');
                                    showToast('Chưa đủ Vàng! Hãy giao đơn hàng để kiếm thêm Vàng.');
                                } else if (res.reason === 'locked') {
                                    if (typeof playSound === 'function') playSound('tap');
                                    showToast('Hoàn thành món này trong nhiệm vụ để mở bán!');
                                }
                                return;
                            }
                            if (typeof playSound === 'function') playSound('camp_equip');
                            showToast((res.isChairPair ? 'Đã mua 2 chiếc ' : 'Đã mua ') + cfg.name + ' & bày lên Trại!');
                            renderMyCampScene();
                            renderCampItems();
                        };
                    }

                    var equipBtn = infoBar.querySelector('#camp-inline-equip-btn');
                    if (equipBtn) {
                        enhance3sButton(equipBtn);
                        equipBtn.onclick = function (e) {
                            e.stopPropagation();
                            var targetEntry = ownedEntries[0];
                            if (!targetEntry) return;
                            if (isEquipped) {
                                unequipItemInMyCamp(targetEntry);
                                showToast('Đã tháo ' + cfg.name + ' khỏi Trại!');
                                if (typeof playSound === 'function') playSound('tap');
                            } else {
                                equipItemInMyCamp(targetEntry);
                                showToast('Đã bày ' + cfg.name + ' lên Trại!');
                                if (typeof playSound === 'function') playSound('camp_equip');
                            }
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
                var unlocked = isKhutraiItemUnlockedByQuest(id);
                var owned = isKhutraiItemOwned(id);
                var entries = getOwnedKhutraiEntries(id);
                var isEquipped = owned && entries.some(isItemEquippedInMyCamp);
                var isSelected = (selectedItemId === id);
                var price = getKhutraiPurchasePrice(id);

                var showArrow = (idx < totalInGroup - 1) && ((idx + 1) % 5 !== 0);
                var arrowHtml = showArrow ? '<span class="book-v2-arrow" aria-hidden="true">▸</span>' : '';

                var innerHtml = '';
                if (!unlocked) {
                    innerHtml = '<span class="book-v2-q" aria-label="Chưa mở khóa">?</span>';
                } else {
                    innerHtml = '<img src="' + cfg.path + '" class="book-v2-item-img" alt="' + cfg.name + '">';
                    if (isEquipped) {
                        innerHtml += '<img src="assets/images_webp/ui/icon_check.webp" class="camp-v2-equipped-check" alt="Đang dùng">';
                    } else if (!owned) {
                        innerHtml += '<span class="camp-v2-price-pill">' + price.toLocaleString('vi-VN') + '<img src="assets/images_webp/ui/icon_glod.webp" alt=""></span>';
                    }
                }

                var slotCls = 'book-slot book-v2-slot camp-item-slot camp-v2-slot' +
                    (unlocked ? ' discovered' : ' locked') +
                    (isSelected ? ' is-selected' : '') +
                    (isEquipped ? ' is-equipped' : '') +
                    (unlocked && !owned ? ' is-buyable' : '');

                html += '<div class="' + slotCls + '" data-item-id="' + id + '">' +
                    innerHtml +
                    arrowHtml +
                '</div>';
            });
            html += '</div></div>';
        });

        itemsGrid.innerHTML = html;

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
// TỰ ĐỘNG MUA & THAY THẾ ĐỒ MỚI KHI VÀO "TRẠI CỦA BẠN" (KHI ĐỦ ĐIỀU KIỆN)
// (Tạm tắt hướng dẫn bàn tay CampBuildTutorial để thay bằng tự động mua + hiệu ứng - tiền)
// ==========================================
var CampBuildTutorial = {
    checkBoardTrigger: function () { return false; },
    onOpenMyCamp: function () {},
    onCampModalRender: function () {},
    onCampModalClosed: function () {},
    clearVisuals: function () {}
};
window.CampBuildTutorial = CampBuildTutorial;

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

function getAvailableCampAutoUpgrades() {
    if (typeof SAVE === 'undefined' || !SAVE || typeof KHUTRAI_ITEMS === 'undefined') return [];
    if (SAVE.autoUpgradeCamp === false) return [];
    reconcileMyCampEquipped();
    var simCoins = (typeof playerCoins !== 'undefined') ? playerCoins : (SAVE.coins || 0);
    var types = ['tent', 'table', 'chair', 'stove', 'lamp'];
    var upgrades = [];

    types.forEach(function (t) {
        var curLv = getEquippedLevelForType(t);
        // Nếu người chơi đang tháo trống slot (myCampUnequipped) thì vẫn bỏ qua? Chỉ nâng nếu không chủ động tháo hoặc đang có đồ cũ
        var candidates = Object.keys(KHUTRAI_ITEMS).filter(function (id) {
            var cfg = KHUTRAI_ITEMS[id];
            if (!cfg || cfg.type !== t) return false;
            var lv = getKhutraiItemLevel(id);
            if (lv <= curLv) return false;
            if (!isKhutraiItemUnlockedByQuest(id)) return false;
            if (isKhutraiItemOwned(id)) return false;
            return getKhutraiPurchasePrice(id) <= simCoins;
        }).sort(function (a, b) {
            return getKhutraiItemLevel(b) - getKhutraiItemLevel(a);
        });

        if (candidates.length > 0) {
            var pickId = candidates[0];
            var price = getKhutraiPurchasePrice(pickId);
            simCoins -= price;
            upgrades.push({
                type: t,
                itemId: pickId,
                price: price,
                name: KHUTRAI_ITEMS[pickId].name,
                level: getKhutraiItemLevel(pickId)
            });
        }
    });

    return upgrades;
}
window.getAvailableCampAutoUpgrades = getAvailableCampAutoUpgrades;

function spawnCampMinusGoldEffect(type, price, itemName) {
    var slotIdMap = {
        tent: 'mycamp-slot-tent',
        table: 'mycamp-slot-table',
        chair: 'mycamp-slot-chair2',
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
        showToast('Trang bị mới: ' + itemName + ' (-' + price.toLocaleString('vi-VN') + ' Vàng)');
    }
}

function runMyCampAutoUpgradeSequence() {
    clearCampAutoUpgradeTimers();
    var upgrades = getAvailableCampAutoUpgrades();
    if (!upgrades || upgrades.length === 0) return;

    upgrades.forEach(function (u, idx) {
        var delay = 380 + idx * 680;
        var tid = setTimeout(function () {
            var screen = document.getElementById('my-camp-screen');
            if (!screen || screen.style.display === 'none') return;
            var res = purchaseKhutraiItem(u.itemId);
            if (!res || !res.ok) return;
            if (typeof playSound === 'function') playSound('camp_equip', idx);
            renderMyCampScene();
            spawnCampMinusGoldEffect(u.type, res.price, u.name);
            if (typeof updateUIStats === 'function') updateUIStats();
        }, delay);
        _campAutoUpgradeTimers.push(tid);
    });
}

// ==========================================
// ĐỊNH NGHĨA KINH TẾ QUẢNG CÁO & CỬA HÀNG
// Đọc từ js/config.js (GAME_CONFIG) để người dùng có thể dễ dàng chỉnh sửa
// ==========================================
var COIN_PACKS = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.coinExchangePacks) ? GAME_CONFIG.coinExchangePacks : [
    {
        id: 'coin_pack_1',
        name: 'Túi Vàng Nhỏ',
        coins: 3500,
        gemCost: 5,
        badge: null,
        desc: 'Đổi từ 5 Kim Cương'
    },
    {
        id: 'coin_pack_2',
        name: 'Rương Vàng Lớn',
        coins: 11000,
        gemCost: 15,
        badge: 'TIẾT KIỆM 15%',
        desc: 'Đổi từ 15 Kim Cương'
    },
    {
        id: 'coin_pack_3',
        name: 'Kho Vàng Hoàng Gia',
        coins: 25000,
        gemCost: 30,
        badge: 'SIÊU LỜI +30%',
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

    // 3. Gói Test +500 Kim Cương (Mở sẵn để test)
    var testGemHtml = (typeof opts.onClaimTestGem === 'function')
        ? '<div class="shop-card has-badge">' +
            '<div class="shop-badge kw-badge-wood">GÓI TEST</div>' +
            '<div class="shop-card-left">' +
                '<div class="shop-card-title">+500 ' + ICON_RUBY_HTML + ' Kim Cương Test</div>' +
                '<div class="shop-card-desc">Nhận nhanh 500 Kim Cương miễn phí (Gói Test)</div>' +
            '</div>' +
            '<button class="modal-btn gem-btn" id="btn-claim-test-gem">+500 ' + ICON_RUBY_HTML + '</button>' +
        '</div>'
        : '';

    // 4. Mẹo kiếm Kim Cương trong game
    var tipHtml = '<div class="shop-card kw-tip-card">' +
        '<div class="shop-card-left">' +
            '<div class="shop-card-title kw-tip-title">Cách Nhận Kim Cương Trong Game</div>' +
            '<div class="shop-card-desc kw-tip-desc">' +
                '• Lên cấp Trại: <b>+2 ' + ICON_RUBY_HTML + '</b> (mốc Lv.5, 10, 15...: <b>+5</b>)<br>' +
                '• Khám phá món mới trong Cẩm Nang: <b>+1 ' + ICON_RUBY_HTML + '</b><br>' +
                '• Mở Rương Sao & Nhiệm Vụ Ngày: <b>+2 → +9 ' + ICON_RUBY_HTML + '</b><br>' +
                '• Điểm danh Ngày 3 / 6 / 7: <b>+8 / +15 / +25 ' + ICON_RUBY_HTML + '</b>' +
            '</div>' +
        '</div>' +
    '</div>';

    var overlay = createModal(
        '<div class="kw-modal-shell">' +
            '<div id="gem-status-bar" class="kw-summary-banner kw-currency-status">' +
                '<div class="kw-status-balances">' +
                    '<span>Số dư:</span>' +
                    '<b>' + opts.gems + ' ' + ICON_RUBY_HTML + '</b>' +
                    '<span class="kw-sep">•</span>' +
                    '<b>' + opts.coins.toLocaleString('vi-VN') + ' ' + ICON_GOLD_HTML + '</b>' +
                    '<span class="kw-sep">•</span>' +
                    '<b>' + opts.energy + ' ' + ICON_ENERGY_HTML + '</b>' +
                '</div>' +
                '<div class="kw-status-note">Dùng để mở rộng Kho tạm, mở Bong bóng & nạp Năng lượng siêu tốc</div>' +
            '</div>' +
            '<div class="shop-scroll kw-scroll-area">' +
                '<div class="kw-card-panel kw-shop-panel">' +
                    dailyHtml +
                    gemAdHtml +
                    testGemHtml +
                    tipHtml +
                '</div>' +
            '</div>' +
        '</div>',
        'shop-box gem-shop-box kem-wood-modal',
        'TRẠM KIM CƯƠNG'
    );

    var testGemBtn = overlay.querySelector('#btn-claim-test-gem');
    if (testGemBtn && typeof opts.onClaimTestGem === 'function') {
        testGemBtn.onclick = function () {
            closeModal();
            opts.onClaimTestGem();
        };
    }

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
        : { energy: 40, coin: 2500, gem: 4, dailyLimit: 3 };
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

    var rw = (typeof getBookReward === 'function') ? getBookReward(id) : { coins: 0, gems: 1 };
    SAVE.claimedBook[id] = true;

    if (rw.coins > 0) {
        if (typeof playerCoins !== 'undefined') playerCoins += rw.coins;
        SAVE.coins = (typeof playerCoins !== 'undefined') ? playerCoins : ((SAVE.coins || 0) + rw.coins);
    }
    if (rw.gems > 0) {
        if (typeof playerGems !== 'undefined') playerGems += rw.gems;
        SAVE.gems = (typeof playerGems !== 'undefined') ? playerGems : ((SAVE.gems || 0) + rw.gems);
    }

    if (sourceEl && typeof spawnFlyingCurrency === 'function') {
        if (rw.gems > 0) spawnFlyingCurrency(sourceEl, 'ruby', rw.gems);
        if (rw.coins > 0) spawnFlyingCurrency(sourceEl, 'gold', Math.min(80, rw.coins));
    }
    return rw;
}

function grantBookChainReward(line, sourceEl) {
    if (!line || typeof isChainFullyDiscovered !== 'function' || !isChainFullyDiscovered(line)) return null;
    if (!SAVE.claimedBookChains) SAVE.claimedBookChains = {};
    if (SAVE.claimedBookChains[line]) return null;

    var rw = (typeof getChainBookReward === 'function') ? getChainBookReward(line) : { energy: 30, gems: 5, coins: 300 };
    SAVE.claimedBookChains[line] = true;

    if (rw.energy > 0) {
        var cap = (typeof getEnergyOverflowCap === 'function') ? getEnergyOverflowCap() : 999;
        if (typeof playerEnergy !== 'undefined') playerEnergy = Math.min(cap, playerEnergy + rw.energy);
        SAVE.energy = (typeof playerEnergy !== 'undefined') ? playerEnergy : Math.min(cap, (SAVE.energy || 0) + rw.energy);
    }
    if (rw.coins > 0) {
        if (typeof playerCoins !== 'undefined') playerCoins += rw.coins;
        SAVE.coins = (typeof playerCoins !== 'undefined') ? playerCoins : ((SAVE.coins || 0) + rw.coins);
    }
    if (rw.gems > 0) {
        if (typeof playerGems !== 'undefined') playerGems += rw.gems;
        SAVE.gems = (typeof playerGems !== 'undefined') ? playerGems : ((SAVE.gems || 0) + rw.gems);
    }

    if (sourceEl && typeof spawnFlyingCurrency === 'function') {
        if (rw.energy > 0) spawnFlyingCurrency(sourceEl, 'energy', rw.energy);
        if (rw.gems > 0) spawnFlyingCurrency(sourceEl, 'ruby', rw.gems);
        if (rw.coins > 0) spawnFlyingCurrency(sourceEl, 'gold', Math.min(80, rw.coins));
    }
    return rw;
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
                var rw = (typeof getBookReward === 'function') ? getBookReward(id) : { coins: 0, gems: 1 };
                var rwImg = (rw.gems > 0) ? 'assets/images_webp/ui/icon_ruby.webp' : 'assets/images_webp/ui/icon_glod.webp';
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
                    showToast(newState ? '🛠️ Đã BẬT công cụ Test bí mật!' : '🔒 Đã TẮT công cụ Test bí mật!', newState ? '#2e7d32' : '#c62828');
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
            showToast('🎁 Thưởng đủ bộ: +' + cr.energy + '⚡ · +' + cr.gems + '💎 · +' + cr.coins + ' Vàng!', '#2e7d32');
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
                if (rw && rw.coins > 0) rwTxt.push('+' + rw.coins + ' Vàng');
                if (rw && rw.gems > 0) rwTxt.push('+' + rw.gems + ' 💎');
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
        if (item.coins > 0) {
            var coinImg = item.coins >= 500
                ? 'assets/images_webp/items/icon_coin_lv3.webp'
                : 'assets/images_webp/items/icon_coin_lv2.webp';
            list.push({
                type: 'coins',
                val: item.coins,
                text: item.coins.toLocaleString('vi-VN'),
                img: coinImg,
                label: item.coins.toLocaleString('vi-VN') + ' Vàng'
            });
        }
        if (item.energy > 0) {
            list.push({
                type: 'energy',
                val: item.energy,
                text: String(item.energy),
                img: 'assets/images_webp/ui/icon_nangluong.webp',
                label: item.energy + '⚡'
            });
        }
        if (item.gems > 0) {
            list.push({
                type: 'gems',
                val: item.gems,
                text: String(item.gems),
                img: 'assets/images_webp/ui/icon_ruby.webp',
                label: item.gems + '💎'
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
        if (rw.energy > 0) {
            var cap = (typeof getEnergyOverflowCap === 'function') ? getEnergyOverflowCap() : 999;
            if (typeof playerEnergy !== 'undefined') playerEnergy = Math.min(cap, playerEnergy + rw.energy);
            SAVE.energy = (typeof playerEnergy !== 'undefined') ? playerEnergy : Math.min(cap, (SAVE.energy || 0) + rw.energy);
            if (srcEl && typeof spawnFlyingCurrency === 'function') spawnFlyingCurrency(srcEl, 'energy', rw.energy);
        }
        if (rw.coins > 0) {
            if (typeof playerCoins !== 'undefined') playerCoins += rw.coins;
            SAVE.coins = (typeof playerCoins !== 'undefined') ? playerCoins : ((SAVE.coins || 0) + rw.coins);
            if (srcEl && typeof spawnFlyingCurrency === 'function') spawnFlyingCurrency(srcEl, 'gold', Math.min(90, rw.coins));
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
        if (item.energy > 0) {
            html += '<span class="dp-dt-rw-pair">+' + item.energy + '<img src="assets/images_webp/ui/icon_nangluong.webp" alt="⚡"></span>';
        }
        if (item.coins > 0) {
            html += '<span class="dp-dt-rw-pair">+' + item.coins.toLocaleString('vi-VN') + '<img src="assets/images_webp/ui/icon_glod.webp" alt="🪙"></span>';
        }
        if (item.gems > 0) {
            html += '<span class="dp-dt-rw-pair">+' + item.gems + '<img src="assets/images_webp/ui/icon_ruby.webp" alt="💎"></span>';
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
                    '<div class="dp-tile-lid" aria-hidden="true"><span class="dp-lid-notch"></span></div>' +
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

        // 2. Khung Nhiệm Vụ Hàng Ngày bên dưới (cuộn xuống để xem & nhận quà)
        var tasks = cfg.dailyTasks || [];
        var tasksHtml = '';
        tasks.forEach(function (t) {
            var cur = Math.min(t.target, (dp.progress && dp.progress[t.type]) || 0);
            var pct = Math.min(100, Math.round((cur / Math.max(1, t.target)) * 100));
            var isDone = cur >= t.target;
            var isClaimed = !!(dp.claimedTasks && dp.claimedTasks[t.id]);

            var tBtnHtml = '';
            if (isClaimed) {
                tBtnHtml = '<button type="button" class="dp-dt-btn is-done" disabled>✓ Xong</button>';
            } else if (isDone) {
                tBtnHtml = '<button type="button" class="dp-dt-btn is-claim" data-claim-task="' + t.id + '">Nhận</button>';
            } else {
                tBtnHtml = '<button type="button" class="dp-dt-btn is-locked" disabled>' + cur + '/' + t.target + '</button>';
            }

            tasksHtml +=
                '<div class="dp-dt-row">' +
                    '<div class="dp-dt-left">' +
                        '<div class="dp-dt-title">' + t.title + '</div>' +
                        '<div class="dp-dt-bar' + (isDone ? ' is-full' : '') + '">' +
                            '<div class="dp-dt-bar-fill" style="width:' + pct + '%;"></div>' +
                            '<span class="dp-dt-bar-txt">' + cur + ' / ' + t.target + '</span>' +
                        '</div>' +
                    '</div>' +
                    '<div class="dp-dt-right">' +
                        '<div class="dp-dt-inline-rws">' + formatInlineRewards(t) + '</div>' +
                        tBtnHtml +
                    '</div>' +
                '</div>';
        });

        var dailyTasksSectionHtml = tasks.length > 0 ? (
            '<div class="dp-daily-tasks-card">' +
                '<div class="dp-dt-head">' +
                    '<div class="dp-dt-head-left">' +
                        '<img src="assets/images_webp/ui/icon_nhiemvu.webp" class="dp-dt-head-icon" alt="">' +
                        '<span class="dp-dt-head-title">' + (isEn ? 'Daily Tasks' : 'Nhiệm Vụ Hàng Ngày') + '</span>' +
                    '</div>' +
                    '<span class="dp-dt-reset-pill">' + (isEn ? 'Reset 00:00' : 'Làm mới 00:00') + '</span>' +
                '</div>' +
                '<div class="dp-dt-list">' + tasksHtml + '</div>' +
            '</div>'
        ) : '';

        bodyEl.innerHTML =
            '<div class="dp-7day-simple-grid">' + daysHtml + '</div>' +
            dailyTasksSectionHtml;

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
                    showToast('Hãy quay lại vào ' + dayWord + ' ' + dayNum + ' để mở hộp quà này nhé!');
                    return;
                }

                dp.claimedDays[dayNum] = true;
                if (typeof playSound === 'function') playSound('win');
                grantBundleReward(dObj, tile);

                var rwParts = getRewardEntries(dObj).map(function (x) { return '+' + x.label; });
                showToast('🎉 Quà ' + dayWord + ' ' + dayNum + ': ' + rwParts.join(', ') + '!');
                renderPassContent();
            };
        });

        // Gắn sự kiện nhận quà từng Nhiệm Vụ Hàng Ngày
        bodyEl.querySelectorAll('[data-claim-task]').forEach(function (tBtn) {
            tBtn.onclick = function (e) {
                e.stopPropagation();
                var tid = tBtn.getAttribute('data-claim-task');
                var tObj = (cfg.dailyTasks || []).find(function (x) { return x.id === tid; });
                if (!tObj || (dp.claimedTasks && dp.claimedTasks[tid]) || ((dp.progress && dp.progress[tObj.type]) || 0) < tObj.target) return;
                if (!dp.claimedTasks) dp.claimedTasks = {};
                dp.claimedTasks[tid] = true;
                if (typeof playSound === 'function') playSound('bonus');
                grantBundleReward(tObj, tBtn);
                showToast('🎉 Hoàn thành: ' + tObj.title + '!');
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

    var accountCardHtml =
        '<div class="st-account-card">' +
            '<div class="st-account-id-row">' +
                '<div class="st-id-meta">' +
                    '<span class="st-id-label">' + (typeof I18N !== 'undefined' ? I18N.t('settings.user_id_label') : 'ID NGƯỜI CHƠI') + '</span>' +
                    '<span class="st-id-val" id="st-player-id-val">' + pid + '</span>' +
                '</div>' +
                '<div class="st-id-btn-group">' +
                    '<button class="st-edit-id-btn" id="st-edit-id-btn" type="button" title="' + (typeof I18N !== 'undefined' ? I18N.t('settings.edit_id') : 'Đổi ID người chơi') + '">' +
                        '<span>' + (typeof I18N !== 'undefined' ? I18N.t('settings.edit_id') : 'Đổi ID') + '</span>' +
                    '</button>' +
                    '<button class="st-copy-btn" id="st-copy-id-btn" type="button" title="' + (typeof I18N !== 'undefined' ? I18N.t('settings.copy') : 'Sao chép ID người chơi') + '">' +
                        '<svg class="st-copy-svg" viewBox="0 0 24 24" width="13" height="13" fill="currentColor">' +
                            '<path d="M16 1H4C2.9 1 2 1.9 2 3v14h2V3h12V1zm3 4H8C6.9 5 6 5.9 6 7v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z"/>' +
                        '</svg>' +
                        '<span>' + (typeof I18N !== 'undefined' ? I18N.t('settings.copy') : 'Sao chép') + '</span>' +
                    '</button>' +
                '</div>' +
            '</div>' +
            '<!-- Khung chỉnh sửa ID inline (không mở popup mới, không chồng popup) -->' +
            '<div class="st-edit-id-inline" id="st-edit-id-inline" style="display:none;">' +
                '<div class="st-inline-input-row">' +
                    '<input type="text" id="st-inline-id-input" class="st-inline-input" maxlength="16" value="' + pid + '" autocomplete="off" spellcheck="false">' +
                    '<button type="button" class="modal-btn primary st-inline-btn" id="st-inline-save-btn">' + (typeof I18N !== 'undefined' ? I18N.t('settings.save') : 'Lưu') + '</button>' +
                    '<button type="button" class="modal-btn gem-btn st-inline-btn" id="st-inline-cancel-btn">' + (typeof I18N !== 'undefined' ? I18N.t('settings.cancel') : 'Hủy') + '</button>' +
                '</div>' +
                '<div id="st-inline-id-msg" class="st-inline-msg" style="display:none;"></div>' +
            '</div>' +
            '<div id="st-google-area">' + buildGoogleCardHtml(gUser) + '</div>' +
        '</div>';

    var curLang = (typeof I18N !== 'undefined' && I18N.currentLang === 'en') ? 'en' : 'vi';
    var isEn = (curLang === 'en');

    var langBoxHtml =
        '<div class="lang-dropdown-container" id="st-lang-container">' +
            '<div class="lang-dropdown-trigger" id="st-lang-trigger" role="button" tabindex="0" title="' + (typeof I18N !== 'undefined' ? I18N.t('settings.lang_dropdown_hint') : 'Bấm để mở danh sách chọn ngôn ngữ') + '">' +
                '<div class="st-row-left">' +
                    '<img src="assets/images_webp/ui/icon_ngonngu.webp" class="st-icon" alt="">' +
                    '<span class="st-label" id="st-lbl-lang">' + (typeof I18N !== 'undefined' ? I18N.t('settings.lang_label') : 'Ngôn ngữ') + '</span>' +
                '</div>' +
                '<div class="lang-current-pill">' +
                    (typeof I18N !== 'undefined' ? I18N.getFlagHtml(curLang, 22) : '') +
                    '<span class="lang-current-text">' + (isEn ? 'English' : 'Tiếng Việt') + '</span>' +
                    '<img src="assets/images_webp/ui/icon_down.webp" class="lang-arrow" id="st-lang-arrow" alt="▼">' +
                '</div>' +
            '</div>' +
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

    var overlay = createModal(
        '<div class="kw-modal-shell">' +
            '<div class="st-rows kw-scroll-area">' +
                '<!-- Khối ID Người Chơi & Đồng Bộ Google -->' +
                accountCardHtml +

                '<div class="kw-card-panel st-kem-group">' +
                    '<!-- Ngôn ngữ -->' +
                    langBoxHtml +

                    '<!-- Nhạc nền cắm trại -->' +
                    '<div class="st-row">' +
                        '<div class="st-row-left">' +
                            '<img src="assets/images_webp/ui/icon_amthanh.webp" class="st-icon" alt="">' +
                            '<span class="st-label" id="st-lbl-bgm">' + (typeof I18N !== 'undefined' ? I18N.t('settings.bgm_label') : 'Nhạc nền cắm trại') + '</span>' +
                        '</div>' +
                        '<button class="toggle-btn ' + (s.bgm ? 'on' : 'off') + '" id="st-bgm">' +
                            (s.bgm ? (typeof I18N !== 'undefined' ? I18N.t('settings.on') : 'BẬT') : (typeof I18N !== 'undefined' ? I18N.t('settings.off') : 'TẮT')) +
                        '</button>' +
                    '</div>' +

                    '<!-- Âm thanh hiệu ứng -->' +
                    '<div class="st-row">' +
                        '<div class="st-row-left">' +
                            '<img src="assets/images_webp/ui/icon_mussic.webp" class="st-icon" alt="">' +
                            '<span class="st-label" id="st-lbl-sfx">' + (typeof I18N !== 'undefined' ? I18N.t('settings.sfx_label') : 'Âm thanh hiệu ứng') + '</span>' +
                        '</div>' +
                        '<button class="toggle-btn ' + (s.sound ? 'on' : 'off') + '" id="st-sound">' +
                            (s.sound ? (typeof I18N !== 'undefined' ? I18N.t('settings.on') : 'BẬT') : (typeof I18N !== 'undefined' ? I18N.t('settings.off') : 'TẮT')) +
                        '</button>' +
                    '</div>' +

                    '<!-- Toàn màn hình trình duyệt -->' +
                    (function () {
                        var isFs = !!(document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement);
                        return '<div class="st-row">' +
                            '<div class="st-row-left">' +
                                '<svg class="st-icon" viewBox="0 0 24 24" fill="none" stroke="#8a4f24" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                                    '<path d="M4 9V5a1 1 0 0 1 1-1h4"/><path d="M15 4h4a1 1 0 0 1 1 1v4"/>' +
                                    '<path d="M20 15v4a1 1 0 0 1-1 1h-4"/><path d="M9 20H5a1 1 0 0 1-1-1v-4"/>' +
                                '</svg>' +
                                '<span class="st-label" id="st-lbl-fullscreen">' + (typeof I18N !== 'undefined' ? I18N.t('settings.fullscreen_label') : 'Toàn màn hình') + '</span>' +
                            '</div>' +
                            '<button class="toggle-btn ' + (isFs ? 'on' : 'off') + '" id="st-fullscreen">' +
                                (isFs ? (typeof I18N !== 'undefined' ? I18N.t('settings.on') : 'BẬT') : (typeof I18N !== 'undefined' ? I18N.t('settings.off') : 'TẮT')) +
                            '</button>' +
                        '</div>';
                    })() +

                    devRowsHtml +
                '</div>' +
            '</div>' +

            '<div id="reset-confirm-area" class="reset-confirm-area kw-card-panel" style="display:none">' +
                '<p style="margin:0 0 10px 0;font-size:12.5px;font-weight:600;color:var(--popup-status-danger-text, #B83B35);line-height:1.4;">' + (typeof I18N !== 'undefined' ? I18N.t('settings.reset_warning') : 'Bạn chắc chắn muốn xóa toàn bộ tiến trình, sao, vàng và cẩm nang về ban đầu?') + '</p>' +
                '<div class="st-actions">' +
                    '<button class="modal-btn danger-btn" id="st-confirm-reset" style="flex:2">' + (typeof I18N !== 'undefined' ? I18N.t('settings.reset_confirm') : 'Xác nhận xóa hết') + '</button>' +
                    '<button class="modal-btn gem-btn" id="st-cancel-reset" style="flex:1">' + (typeof I18N !== 'undefined' ? I18N.t('settings.reset_cancel') : 'Hủy') + '</button>' +
                '</div>' +
            '</div>' +

            '<div class="modal-buttons dp-bottom-btn-row" id="st-main-btns">' +
                '<button class="modal-btn gem-btn" id="st-reset">' + (typeof I18N !== 'undefined' ? I18N.t('settings.reset_btn') : 'Xóa dữ liệu') + '</button>' +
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
        fullscreenBtn.className = 'toggle-btn ' + (isOn ? 'on' : 'off');
        fullscreenBtn.textContent = typeof I18N !== 'undefined'
            ? I18N.t(isOn ? 'settings.on' : 'settings.off')
            : (isOn ? 'BẬT' : 'TẮT');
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
        if (langLabel && typeof I18N !== 'undefined') langLabel.textContent = I18N.t('settings.lang_label');
        var pillWrap = overlay.querySelector('.lang-current-pill');
        if (pillWrap && typeof I18N !== 'undefined') {
            pillWrap.innerHTML = I18N.getFlagHtml(lang, 22) +
                '<span class="lang-current-text">' + (isEnLang ? 'English' : 'Tiếng Việt') + '</span>' +
                '<img src="assets/images_webp/ui/icon_down.webp" class="lang-arrow" id="st-lang-arrow" alt="▼">';
        }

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
        if (bgmBtn && typeof I18N !== 'undefined') {
            bgmBtn.textContent = I18N.t(s.bgm ? 'settings.on' : 'settings.off');
        }
        if (soundBtn && typeof I18N !== 'undefined') {
            soundBtn.textContent = I18N.t(s.sound ? 'settings.on' : 'settings.off');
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

    if (editIdBtn && editInlinePanel) {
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
            bgmBtn.className = 'toggle-btn ' + (isOn ? 'on' : 'off');
            bgmBtn.textContent = typeof I18N !== 'undefined' ? I18N.t(isOn ? 'settings.on' : 'settings.off') : (isOn ? 'BẬT' : 'TẮT');
        };
    }

    if (soundBtn) {
        soundBtn.onclick = function (e) {
            e.stopPropagation();
            s.sound = !s.sound;
            if (typeof saveGame === 'function') saveGame();
            var isOn = !!s.sound;
            soundBtn.className = 'toggle-btn ' + (isOn ? 'on' : 'off');
            soundBtn.textContent = typeof I18N !== 'undefined' ? I18N.t(isOn ? 'settings.on' : 'settings.off') : (isOn ? 'BẬT' : 'TẮT');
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

// Chỉ bật tính năng vuốt ve thú cưng tặng Vàng sau khi người chơi đã ghép xong bộ Lều, Bàn và Ghế đầu tiên
function isPetRewardFeatureUnlocked() {
    if (typeof ONBOARDING !== 'undefined' && ONBOARDING && typeof ONBOARDING.hasEarnedTableChairTent === 'function') {
        return !!ONBOARDING.hasEarnedTableChairTent();
    }
    if (typeof SAVE === 'undefined' || !SAVE) return false;
    var hasTable = false, hasChair = false, hasTent = false;
    function checkId(id) {
        if (!id || typeof id !== 'string') return;
        var parts = id.split('_lv');
        var line = parts[0];
        var lv = parseInt(parts[1], 10) || 1;
        if (line === 'ban' && lv >= 1) hasTable = true;
        else if (line === 'ghe' && lv >= 1) hasChair = true;
        else if (line === 'trai' && lv >= 4) hasTent = true;
    }
    if (SAVE.itemCompletedCounts && typeof SAVE.itemCompletedCounts === 'object') {
        Object.keys(SAVE.itemCompletedCounts).forEach(function (id) {
            if (SAVE.itemCompletedCounts[id] > 0) checkId(id);
        });
    }
    if (Array.isArray(SAVE.campItems)) {
        SAVE.campItems.forEach(function (it) { if (it && it.id) checkId(it.id); });
    }
    if (SAVE.myCampEquipped && typeof SAVE.myCampEquipped === 'object') {
        Object.keys(SAVE.myCampEquipped).forEach(function (k) {
            var v = SAVE.myCampEquipped[k];
            checkId(v && typeof v === 'object' ? v.id : v);
        });
    }
    return hasTable && hasChair && hasTent;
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

function openMyCamp(opts) {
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
    screen.querySelectorAll('.backdrop-cloud[data-src]').forEach(function (el) {
        var s = el.getAttribute('data-src');
        if (s) {
            el.setAttribute('src', s);
            el.removeAttribute('data-src');
        }
    });
    renderMyCampScene();
    if (typeof updateBookBadge === 'function') updateBookBadge();
    if (typeof updateStarChestUI === 'function') updateStarChestUI();
    if (window.VISUAL_FX && typeof window.VISUAL_FX.resumeCampPixiFx === 'function') {
        window.VISUAL_FX.resumeCampPixiFx();
    }

    if (!opts.silent && typeof playSound === 'function') playSound('click');
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.onEnteredMyCamp === 'function') {
        ONBOARDING.onEnteredMyCamp(opts);
    }
    if (opts.isInitialBoot) {
        if (!isPetRewardFeatureUnlocked()) {
            var playBtnBoot = document.getElementById('btn-mycamp-play');
            if (playBtnBoot) playBtnBoot.classList.remove('hint-pulse');
            runAfterSplashReady(function () {
                if (!isPetRewardFeatureUnlocked()) {
                    showMyCampGoldenWelcome(5000, true);
                }
            });
        }
    } else {
        runMyCampAutoUpgradeSequence();
    }
}

function closeMyCamp() {
    var screen = document.getElementById('my-camp-screen');
    if (!screen) return;
    myCampPlayGuideUnlockedAfterSpeech = false;
    hideMyCampGoldenSpeech(false);
    if (typeof clearTutorialHand === 'function') clearTutorialHand();
    screen.style.display = 'none';
    clearCampAutoUpgradeTimers();

    var playBtn = document.getElementById('btn-mycamp-play');
    if (playBtn) playBtn.classList.remove('hint-pulse');

    stopCampAnimators();
    if (typeof window.updateMyCampNotifyBadge === 'function') {
        window.updateMyCampNotifyBadge();
    }
    if (window.VISUAL_FX && typeof window.VISUAL_FX.pauseCampPixiFx === 'function') {
        window.VISUAL_FX.pauseCampPixiFx();
    }

    if (typeof playSound === 'function') playSound('click');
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

var campAnimTimers = {};
var petHoldState = {
    isHolding: false,
    timer: null
};

function stopCampAnimators() {
    Object.keys(campAnimTimers).forEach(function (k) {
        clearInterval(campAnimTimers[k]);
        delete campAnimTimers[k];
    });
    if (petHoldState.timer) {
        clearInterval(petHoldState.timer);
        petHoldState.timer = null;
    }
    petHoldState.isHolding = false;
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

    // 1. CHẠY HOẠT ẢNH CHO THÚ CƯNG THEO CƠ CHẾ NGƯỜI CHƠI CHỌN MUA (SAVE.activePet)
    var activePetId = (SAVE && SAVE.activePet) ? SAVE.activePet : 'character01';
    var petConfig = (cfg && cfg.pets && cfg.pets[activePetId]) ? cfg.pets[activePetId] : null;

    if (petConfig) {
        var f1 = petConfig.state1Frames || petConfig.standFrames || petConfig.idleFrames || [];
        var f2 = petConfig.state2Frames || petConfig.sitFrames || petConfig.helloFrames || [];
        var f3 = petConfig.state3Frames || petConfig.barkFrames || [];
        var sheet1 = petConfig.state1Sheet || null;
        var sheet2 = petConfig.state2Sheet || null;
        var sheet3 = petConfig.state3Sheet || null;
        var hasSheet = !!(sheet1 || sheet2 || sheet3);

        if (f1.length || f2.length || f3.length || hasSheet) {
            var elemId = 'mycamp-anim-pet';
            var canvasElem = document.getElementById(elemId + '-canvas');
            var imgElem = document.getElementById(elemId + '-img');

            if (canvasElem || imgElem) {
                var sheet1Img = null;
                var sheet2Img = null;
                var sheet3Img = null;
                if (sheet1) {
                    sheet1Img = new Image();
                    sheet1Img.src = sheet1.image;
                }
                if (sheet2) {
                    sheet2Img = new Image();
                    sheet2Img.src = sheet2.image;
                }
                if (sheet3) {
                    sheet3Img = new Image();
                    sheet3Img.src = sheet3.image;
                }
                if (!hasSheet) {
                    // Preload toàn bộ frames PNG nếu dùng ảnh rời
                    f1.concat(f2).concat(f3).forEach(function (src) {
                        var img = new Image();
                        img.src = src;
                    });
                }

                var fps = (petConfig.fps && petConfig.fps > 0) ? petConfig.fps : 8;
                var intervalMs = Math.round(1000 / fps);

                var s1HoldMs = (typeof petConfig.state1HoldSeconds === 'number' ? petConfig.state1HoldSeconds : 6) * 1000;
                var s2DurationMs = (petConfig.state2Duration || petConfig.sitDuration || petConfig.helloDuration || 5) * 1000;
                var s3DurationMs = (petConfig.state3Duration || petConfig.barkDuration || 4) * 1000;
                var s1Width = petConfig.state1Width || petConfig.standWidth || petConfig.idleWidth || 60;
                var s2Width = petConfig.state2Width || petConfig.sitWidth || petConfig.helloWidth || 60;
                var s3Width = petConfig.state3Width || petConfig.barkWidth || s1Width;
                var s3Chance = (typeof petConfig.state3Chance === 'number') ? petConfig.state3Chance : 0.35;

                var currentState = (sheet1 || f1.length) ? 'state1' : 'state2';
                var currentFrameIdx = 0;
                var stateElapsedMs = 0;
                var s1HoldElapsedMs = 0;
                var isRestingAtS1Start = false;

                function drawSheetFrame(canvas, sheet, sheetImg, frameIdx, displayWidth) {
                    if (!canvas || !sheet || !sheetImg || !sheetImg.complete) return;
                    if (canvas.width !== sheet.frameWidth || canvas.height !== sheet.frameHeight) {
                        canvas.width = sheet.frameWidth;
                        canvas.height = sheet.frameHeight;
                    }
                    if (canvas.style.width !== displayWidth + 'px') {
                        canvas.style.width = displayWidth + 'px';
                    }
                    var col = frameIdx % sheet.cols;
                    var row = Math.floor(frameIdx / sheet.cols);
                    var sx = col * sheet.frameWidth;
                    var sy = row * sheet.frameHeight;
                    var dyTrim = (typeof window !== 'undefined' && typeof window.getPetSheetBottomTrim === 'function')
                        ? window.getPetSheetBottomTrim(sheet.image, sheetImg, sheet.frameWidth, sheet.frameHeight)
                        : 0;
                    var ctx = canvas.getContext('2d');
                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                    ctx.drawImage(sheetImg, sx, sy, sheet.frameWidth, sheet.frameHeight, 0, dyTrim, sheet.frameWidth, sheet.frameHeight);
                }

                // Vẽ ngay frame đầu tiên nếu dùng Sprite Sheet
                if (canvasElem && sheet1 && sheet1Img) {
                    if (sheet1Img.complete) {
                        drawSheetFrame(canvasElem, sheet1, sheet1Img, 0, s1Width);
                    } else {
                        sheet1Img.onload = function () {
                            if (currentState === 'state1') drawSheetFrame(canvasElem, sheet1, sheet1Img, 0, s1Width);
                        };
                    }
                }

                campAnimTimers['pet'] = setInterval(function () {
                    var canvas = document.getElementById(elemId + '-canvas');
                    var img = document.getElementById(elemId + '-img');
                    if (!canvas && !img) return;

                    var activeSheet = (currentState === 'state1') ? sheet1 : (currentState === 'state2' ? sheet2 : sheet3);
                    var activeSheetImg = (currentState === 'state1') ? sheet1Img : (currentState === 'state2' ? sheet2Img : sheet3Img);
                    var frames = (currentState === 'state1') ? f1 : (currentState === 'state2' ? f2 : f3);
                    var totalCount = activeSheet ? activeSheet.totalFrames : (frames ? frames.length : 0);
                    if (totalCount <= 0) return;

                    var hasState2 = !!(sheet2 || f2.length);
                    var hasState3 = !!(sheet3 || f3.length);
                    var canAlternate = hasState2 || hasState3;

                    function renderActivePetFrame(stateName, frameIndex) {
                        var sh = (stateName === 'state1') ? sheet1 : (stateName === 'state2' ? sheet2 : sheet3);
                        var shImg = (stateName === 'state1') ? sheet1Img : (stateName === 'state2' ? sheet2Img : sheet3Img);
                        var fr = (stateName === 'state1') ? f1 : (stateName === 'state2' ? f2 : f3);
                        var tw = (stateName === 'state1') ? s1Width : (stateName === 'state2' ? s2Width : s3Width);
                        if (canvas && sh && shImg) {
                            drawSheetFrame(canvas, sh, shImg, frameIndex, tw);
                        } else if (img && fr && fr.length) {
                            img.src = fr[frameIndex];
                            if (img.style.width !== tw + 'px') img.style.width = tw + 'px';
                        }
                    }

                    function setIdleBreathing(enabled) {
                        if (canvas) canvas.classList.toggle('is-idle-breathing', !!enabled);
                        if (img) img.classList.toggle('is-idle-breathing', !!enabled);
                    }

                    // Chu kỳ mới: đứng yên thở nhẹ 6s ở frame đầu tiên (frame 0) của anim 1 -> diễn nối liền anim 1 -> anim 2 -> anim 3 -> quay về nghỉ 6s ở frame 0 anim 1
                    if (canAlternate && !petHoldState.isHolding) {
                        if (currentState === 'state1') {
                            if (isRestingAtS1Start) {
                                setIdleBreathing(true);
                                s1HoldElapsedMs += intervalMs;
                                if (s1HoldElapsedMs >= s1HoldMs) {
                                    isRestingAtS1Start = false;
                                    s1HoldElapsedMs = 0;
                                    setIdleBreathing(false);
                                    if (totalCount > 1) {
                                        currentFrameIdx = 1;
                                        renderActivePetFrame('state1', currentFrameIdx);
                                    } else {
                                        currentState = hasState2 ? 'state2' : 'state3';
                                        currentFrameIdx = 0;
                                        renderActivePetFrame(currentState, 0);
                                    }
                                }
                            } else {
                                setIdleBreathing(false);
                                if (currentFrameIdx < totalCount - 1) {
                                    currentFrameIdx++;
                                    renderActivePetFrame('state1', currentFrameIdx);
                                } else {
                                    currentState = hasState2 ? 'state2' : (hasState3 ? 'state3' : 'state1');
                                    currentFrameIdx = 0;
                                    if (currentState === 'state1') {
                                        isRestingAtS1Start = true;
                                        s1HoldElapsedMs = 0;
                                        setIdleBreathing(true);
                                    }
                                    renderActivePetFrame(currentState, 0);
                                }
                            }
                            return;
                        }

                        setIdleBreathing(false);
                        if (currentFrameIdx < totalCount - 1) {
                            currentFrameIdx++;
                            renderActivePetFrame(currentState, currentFrameIdx);
                        } else if (currentState === 'state2' && hasState3) {
                            currentState = 'state3';
                            currentFrameIdx = 0;
                            renderActivePetFrame('state3', 0);
                        } else {
                            currentState = (sheet1 || f1.length) ? 'state1' : 'state2';
                            currentFrameIdx = 0;
                            isRestingAtS1Start = (currentState === 'state1');
                            s1HoldElapsedMs = 0;
                            renderActivePetFrame(currentState, 0);
                            if (isRestingAtS1Start) setIdleBreathing(true);
                        }
                        return;
                    }

                    setIdleBreathing(false);
                    currentFrameIdx = (currentFrameIdx + 1) % totalCount;
                    renderActivePetFrame(currentState, currentFrameIdx);
                }, intervalMs);

                // Cập nhật biểu tượng đồng xu bé trên đầu thú cưng (khi hết 10 phút)
                var rwdCfg = (cfg && cfg.petReward) ? cfg.petReward : {
                    cooldownMinutes: 10,
                    intervalSeconds: 1,
                    maxCoinsPerCycle: 3,
                    coinValue: 1
                };
                var cooldownMs = (rwdCfg.cooldownMinutes || 10) * 60 * 1000;
                var intervalMsPet = (rwdCfg.intervalSeconds || 1) * 1000;
                var maxCoinsPerCycle = rwdCfg.maxCoinsPerCycle || 3;
                var coinValue = rwdCfg.coinValue || 1;

                function isPetRewardReady() {
                    if (!isPetRewardFeatureUnlocked()) return false;
                    var lastClaim = (SAVE && SAVE.lastPetRewardTime) ? SAVE.lastPetRewardTime : 0;
                    var elapsed = Date.now() - lastClaim;
                    if (elapsed < cooldownMs) return false;
                    var claimed = (SAVE && typeof SAVE.petCycleCoinsClaimed === 'number') ? SAVE.petCycleCoinsClaimed : 0;
                    return claimed < maxCoinsPerCycle;
                }

                function updatePetReadyBadge() {
                    var badge = document.getElementById('mycamp-pet-ready-coin');
                    if (!badge) return;
                    var ready = isPetRewardReady();
                    badge.style.display = ready ? 'flex' : 'none';
                    if (ready && !badge._respawning) {
                        badge.style.opacity = '1';
                    }
                }
                updatePetReadyBadge();
                campAnimTimers['pet_cooldown'] = setInterval(updatePetReadyBadge, 2000);

                // Tương tác vuốt ve: không hiện hint chữ, cứ mỗi 1 giây bay 1 đồng vàng (tối đa 3 đồng / lần), sau đó hồi 10 phút
                var container = document.getElementById(elemId);
                if (container && !container._petHoldInit) {
                    container._petHoldInit = true;
                    container.style.cursor = 'pointer';

                    // Chống mở context menu khi nhấn giữ lâu trên màn hình cảm ứng
                    container.addEventListener('contextmenu', function (e) {
                        e.preventDefault();
                    });

                    function stopPetHold() {
                        petHoldState.isHolding = false;
                        if (petHoldState.timer) {
                            clearInterval(petHoldState.timer);
                            petHoldState.timer = null;
                        }
                        if (container) {
                            container.style.transform = '';
                        }
                    }

                    function dispenseOnePetCoin() {
                        if (!isPetRewardReady()) {
                            stopPetHold();
                            return;
                        }
                        if (!SAVE) return;
                        var claimed = (typeof SAVE.petCycleCoinsClaimed === 'number') ? SAVE.petCycleCoinsClaimed : 0;
                        claimed += 1;

                        if (typeof playerCoins !== 'undefined') playerCoins += coinValue;
                        SAVE.coins = (SAVE.coins || 0) + coinValue;

                        var isFinishedCycle = (claimed >= maxCoinsPerCycle);
                        if (isFinishedCycle) {
                            SAVE.petCycleCoinsClaimed = 0;
                            SAVE.lastPetRewardTime = Date.now();
                        } else {
                            SAVE.petCycleCoinsClaimed = claimed;
                        }

                        if (typeof saveGame === 'function') saveGame();
                        if (typeof updateUIStats === 'function') updateUIStats();
                        if (typeof playSound === 'function') playSound(isFinishedCycle ? 'win' : 'coin');

                        var badge = document.getElementById('mycamp-pet-ready-coin');
                        var flyOrigin = (badge && badge.style.display !== 'none') ? badge : container;

                        if (typeof spawnFlyingCurrency === 'function') {
                            spawnFlyingCurrency(flyOrigin, 'gold', coinValue, { directLift: true });
                        }

                        if (badge) {
                            if (isFinishedCycle) {
                                badge._respawning = false;
                                badge.style.opacity = '1';
                                badge.style.display = 'none';
                            } else {
                                // Ẩn ngay đồng vừa bay đi, sau đó bật đồng tiếp theo thế chỗ vào đúng vị trí
                                badge._respawning = true;
                                badge.style.opacity = '0';
                                setTimeout(function () {
                                    var curBadge = document.getElementById('mycamp-pet-ready-coin');
                                    if (!curBadge) return;
                                    curBadge._respawning = false;
                                    if (!isPetRewardReady()) {
                                        curBadge.style.display = 'none';
                                        curBadge.style.opacity = '1';
                                        return;
                                    }
                                    curBadge.style.display = 'flex';
                                    curBadge.style.opacity = '1';
                                    var coinImg = curBadge.querySelector('.pet-ready-coin-img');
                                    if (coinImg && coinImg.animate) {
                                        coinImg.animate([
                                            { transform: 'scale(0.15)', opacity: 0 },
                                            { transform: 'scale(1.18)', opacity: 1, offset: 0.65 },
                                            { transform: 'scale(1)', opacity: 1 }
                                        ], { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' });
                                    }
                                }, 180);
                            }
                        }

                        if (container) {
                            container.style.transform = 'scale(' + (1.14 + claimed * 0.03) + ') translateY(-' + (6 + claimed * 1.5) + 'px)';
                        }

                        if (isFinishedCycle) {
                            updatePetReadyBadge();
                            if (typeof window.updateMyCampNotifyBadge === 'function') window.updateMyCampNotifyBadge();
                            stopPetHold();
                        }
                    }

                    function onPetTouchDown(e) {
                        if (e.button !== undefined && e.button !== 0) return;
                        e.stopPropagation();
                        if (petHoldState.isHolding) return;

                        // 1. Chuyển ngay sang động tác anim thứ 2 khi người chơi chạm vào
                        if (f2.length || sheet2) {
                            currentState = 'state2';
                            stateElapsedMs = 0;
                            s1HoldElapsedMs = 0;
                            isRestingAtS1Start = false;
                            currentFrameIdx = 0;
                            var img = document.getElementById(elemId + '-img');
                            if (img) {
                                img.classList.remove('is-idle-breathing');
                                if (f2[0]) img.src = f2[0];
                                img.style.width = s2Width + 'px';
                            }
                            var canvas = document.getElementById(elemId + '-canvas');
                            if (canvas) {
                                canvas.classList.remove('is-idle-breathing');
                                if (sheet2 && sheet2Img) {
                                    drawSheetFrame(canvas, sheet2, sheet2Img, 0, s2Width);
                                }
                            }
                        }

                        container.style.transition = 'transform 0.15s cubic-bezier(0.18, 0.89, 0.32, 1.28)';
                        container.style.transform = 'scale(1.15) translateY(-6px)';
                        if (typeof playSound === 'function') playSound('tap');
                        if (typeof recordDailyTaskProgress === 'function') {
                            recordDailyTaskProgress('camp', 1);
                        }

                        if (!isPetRewardReady()) {
                            // Khi chưa mở khóa vuốt ve nhận Vàng (chưa ghép xong bộ Lều, Bàn, Ghế đầu tiên), chạm vào Golden sẽ nhắc lời chào 5s rồi chỉ tay vào nút Play
                            if (!isPetRewardFeatureUnlocked() && activePetId === 'character01' && !document.getElementById('mycamp-golden-speech')) {
                                showMyCampGoldenWelcome(5000, true);
                            }
                            setTimeout(function () {
                                if (container && !petHoldState.isHolding) container.style.transform = '';
                            }, 200);
                            return;
                        }

                        // Đang có vàng: cứ mỗi 1 giây vuốt ve bay ra 1 đồng vàng (tối đa 3 đồng)
                        petHoldState.isHolding = true;
                        if (petHoldState.timer) clearInterval(petHoldState.timer);
                        petHoldState.timer = setInterval(function () {
                            if (!petHoldState.isHolding) {
                                clearInterval(petHoldState.timer);
                                petHoldState.timer = null;
                                return;
                            }
                            dispenseOnePetCoin();
                        }, intervalMsPet);
                    }

                    container.addEventListener('mousedown', onPetTouchDown);
                    container.addEventListener('touchstart', onPetTouchDown, { passive: false });

                    window.addEventListener('mouseup', function () {
                        if (petHoldState.isHolding) stopPetHold();
                    });
                    window.addEventListener('touchend', function () {
                        if (petHoldState.isHolding) stopPetHold();
                    });
                    window.addEventListener('touchcancel', function () {
                        if (petHoldState.isHolding) stopPetHold();
                    });
                }
            }
        }
    }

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
        screen.style.backgroundImage = "url('assets/images_webp/ui/bg_game_all.jpg')";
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

    // 5. Render danh sách các đối tượng từ MYCAMP_CONFIG.items
    var eq = (SAVE && SAVE.myCampEquipped) ? SAVE.myCampEquipped : {};
    var itemsList = (cfg && Array.isArray(cfg.items)) ? cfg.items : [];
    var activeLampData = (typeof getActiveCampLampItemData === 'function') ? getActiveCampLampItemData() : null;
    var activeLocId = (SAVE && SAVE.activeLocation) ? SAVE.activeLocation : 'loc_dongdo';

    var html = '';
    itemsList.forEach(function (baseItem) {
        var locOv = (baseItem.locationOverrides && baseItem.locationOverrides[activeLocId])
            ? baseItem.locationOverrides[activeLocId]
            : null;
        var item = locOv ? Object.assign({}, baseItem, locOv) : baseItem;

        // TÍNH NĂNG ẨN / HIỆN: Nếu đặt visible: false hoặc hidden: true thì bỏ qua không vẽ lên bãi cắm trại
        if (item.visible === false || item.hidden === true || item.enabled === false) return;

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
            // Thú cưng đồng hành theo cơ chế người chơi chọn mua (SAVE.activePet)
            var activePetId = (SAVE && SAVE.activePet) ? SAVE.activePet : 'character01';
            var petConfig = (cfg && cfg.pets && cfg.pets[activePetId]) ? cfg.pets[activePetId] : null;

            // Nếu con vật chưa có chuyển động (chưa có frame animation hay spritesheet) thì tự động để trống bãi cỏ
            var f1 = petConfig ? (petConfig.state1Frames || petConfig.standFrames || petConfig.idleFrames || []) : [];
            var f2 = petConfig ? (petConfig.state2Frames || petConfig.sitFrames || petConfig.helloFrames || []) : [];
            var f3 = petConfig ? (petConfig.state3Frames || petConfig.barkFrames || []) : [];
            var s1Sheet = petConfig ? petConfig.state1Sheet : null;
            var s2Sheet = petConfig ? petConfig.state2Sheet : null;
            var s3Sheet = petConfig ? petConfig.state3Sheet : null;
            var hasSheet = !!(s1Sheet || s2Sheet || s3Sheet);

            if (!petConfig || (!f1.length && !f2.length && !f3.length && !hasSheet)) {
                // "Nếu con vật nào chưa có chuyển động thì cứ để trống"
                return;
            }

            var petLeft = (petConfig.left !== undefined) ? petConfig.left : item.left;
            var petTop = (petConfig.top !== undefined) ? petConfig.top : item.top;
            var petWidth = (petConfig.width !== undefined) ? petConfig.width : item.width;
            var petHeight = (petConfig.height !== undefined) ? petConfig.height : item.height;
            var petZIndex = (petConfig.zIndex !== undefined) ? petConfig.zIndex : item.zIndex;

            var petStyle = 'position:absolute;' +
                'left:' + (typeof petLeft === 'number' ? petLeft + 'px' : petLeft) + ';' +
                'top:' + (typeof petTop === 'number' ? petTop + 'px' : petTop) + ';' +
                'width:' + (typeof petWidth === 'number' ? petWidth + 'px' : petWidth) + ';' +
                'height:' + (typeof petHeight === 'number' ? petHeight + 'px' : petHeight) + ';' +
                'z-index:' + (petZIndex !== undefined ? petZIndex : 18) + ';' +
                'display:flex;align-items:flex-end;justify-content:center;';

            var elemId = 'mycamp-anim-pet';
            var initialSrc = f1[0] || f2[0] || '';
            var initialW = petConfig.state1Width || petConfig.standWidth || petConfig.idleWidth || 60;

            html += '<div id="' + elemId + '" class="mycamp-item mycamp-anim-item mycamp-pet mycamp-pet-' + activePetId + '" data-pet-id="' + activePetId + '" style="' + petStyle + '" title="' + (petConfig.name || '') + '">';
            if (hasSheet) {
                var activeS = s1Sheet || s2Sheet;
                html += '<canvas id="' + elemId + '-canvas" class="mycamp-prop-img" style="display:block;width:' + initialW + 'px;height:auto;pointer-events:none;" width="' + activeS.frameWidth + '" height="' + activeS.frameHeight + '"></canvas>';
            } else {
                html += '<img id="' + elemId + '-img" src="' + initialSrc + '" class="mycamp-prop-img" style="display:block;width:' + initialW + 'px;height:auto;pointer-events:none;" alt="' + (petConfig.name || '') + '">';
            }
            // Đồng xu bé trên đầu thú cưng (hiển thị khi hết chu kỳ 10 phút để người chơi biết chạm vào nhận tiền)
            html += '<div id="mycamp-pet-ready-coin" class="pet-ready-coin" style="display:none;"><img src="assets/images_webp/ui/icon_glod.webp" class="pet-ready-coin-img" alt="Vàng"></div>';
            html += '</div>';
            return;
        }

        if (item.type === 'shop_decor') {
            var ownedDecors = (SAVE && Array.isArray(SAVE.ownedDecors)) ? SAVE.ownedDecors : [];
            var activeDecors = (SAVE && Array.isArray(SAVE.activeDecors)) ? SAVE.activeDecors : [];
            var isDecorShown = ownedDecors.indexOf(item.decorId) !== -1 && activeDecors.indexOf(item.decorId) !== -1;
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

            // Trường hợp đặc biệt: Đèn bão treo dưới cột đèn (slotKey === 'lamp', từ Level 6)
            if (item.slotKey === 'lamp') {
                if (activeLampData) {
                    html += '<div id="' + elemId + '" class="mycamp-item mycamp-lamp-item" data-item-id="' + activeLampData.id + '" style="' + style + '" title="' + (activeLampData.name || item.name || '') + '">';
                    html += '<img src="' + activeLampData.path + '" class="mycamp-prop-img" style="' + imgFit + '" alt="' + (activeLampData.name || item.name || '') + '">';
                    html += '</div>';
                } else {
                    html += '<div id="' + elemId + '" class="mycamp-item mycamp-lamp-item" style="' + style + 'display:none;" title="' + (item.name || '') + '"></div>';
                }
                return;
            }

            var equippedVal = eq[item.slotKey];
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
                html += '<div id="' + elemId + '" class="mycamp-item mycamp-' + item.slotKey + '" data-item-id="' + equippedId + '" style="' + style + '" title="' + (itemData.name || item.name || '') + '">';
                html += '<img src="' + itemData.path + '" class="mycamp-prop-img" style="' + imgFit + '" alt="' + (itemData.name || item.name || '') + '">';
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
                    html += '<div id="' + elemId + '" class="mycamp-item mycamp-' + item.slotKey + ' is-placeholder-slot" data-placeholder="1" style="' + placeholderStyle + '" title="' + phTitle + '">';
                    html += '<img src="' + placeholderSrc + '" class="mycamp-prop-img" style="' + imgFit + '" alt="' + phTitle + '">';
                    html += '</div>';
                } else {
                    html += '<div id="' + elemId + '" class="mycamp-item mycamp-' + item.slotKey + '" style="' + style + 'display:none;" title="' + (item.name || '') + '"></div>';
                }
            }
        }
    });

    itemsContainer.innerHTML = html;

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

        var itemEl = e.target.closest('.mycamp-item');
        if (!itemEl || !itemsContainer.contains(itemEl)) return;
        // Bỏ qua thú cưng vì có cơ chế vuốt ve giữ chạm riêng
        if (itemEl.id === 'mycamp-anim-pet' || itemEl.classList.contains('mycamp-pet')) return;

        e.stopPropagation();
        triggerCampItemTapReaction(itemEl);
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


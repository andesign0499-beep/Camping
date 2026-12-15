// =============================================================================
// HỆ THỐNG MỞ KHÓA DẦN (PROGRESSIVE DISCLOSURE) & TUTORIAL LEVEL 1 -> LEVEL 5
// Nguyên tắc cốt lõi:
// - Chỉ mở một tính năng đúng lúc người chơi bắt đầu cần nó
// - Level 1: Ẩn hoàn toàn nút phụ, hướng dẫn 5 bước khép kín (Sinh đồ -> Gộp ->
//   Mở ô khóa -> Trả đơn đầu tiên -> Xem trại dựng món đầu -> Lên Level 2)
// - Level 2: Kho đồ (0/6) + Nút Bán + Nhiệm vụ (7d0h có sẵn 1 nhiệm vụ đã xong)
// - Level 3: Cửa hàng (Quà miễn phí +20 Năng lượng mỗi ngày) + Đổi đồ cắm trại
// - Level 4: Mini-game Lấy Mật Ong (5/5 + lượt đầu dễ có thưởng Năng lượng)
//            + Hiện xem trước Khám phá dạng ổ khóa nhỏ (Lv.5) kích thích tò mò
// - Level 5: Mở khóa hoàn toàn Khám phá (Bản đồ địa điểm mới & Cẩm nang)
// =============================================================================

(function () {
    'use strict';

    var LEVEL_UNLOCKS = {
        storage: 2,
        sell: 2,
        dailyPass: 2,
        shop: 3,
        campDecor: 3,
        honey: 4,
        explorePreview: 4,
        explore: 5
    };

    var softPointerTimer = null;
    var softPointerCleanup = null;
    var myCampGuidePendingTimer = null;

    function getPlayerLevelSafe() {
        if (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') {
            return Math.max(1, SAVE.playerLevel);
        }
        return 1;
    }

    function getTodayKeySafe() {
        if (typeof todayKey === 'function') return todayKey();
        var d = new Date();
        return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
    }

    function defaultOnboardingState() {
        return {
            introStorySeen: false,
            lv1Step: 1, // 1..5 = Đang trong Tutorial Lv.1; 6 = Đã hoàn tất Tutorial Lv.1
            lv1SpawnTaps: 0,
            lv1MergedOnce: false,
            lv1UnlockedWebOnce: false,
            lv1DeliveredOnce: false,
            lv1VisitedCamp: false,
            myCampGuideShown: false,
            storageEarlyUnlocked: false,
            storageTutorialShown: false,
            dailyPassTutorialShown: false,
            shopTutorialShown: false,
            campDecorTutorialShown: false,
            honeyTutorialShown: false,
            honeyFirstEasyDone: false,
            exploreTutorialShown: false,
            dailyFreeEnergyDate: ''
        };
    }

    function ensureOnboardingState() {
        if (typeof SAVE === 'undefined' || !SAVE) return defaultOnboardingState();
        if (!SAVE.onboarding || typeof SAVE.onboarding !== 'object') {
            var lv = getPlayerLevelSafe();
            var hasHistory = (lv >= 2) ||
                ((SAVE.totalOrdersDelivered || 0) >= 1) ||
                (Array.isArray(SAVE.campItems) && SAVE.campItems.length > 0);
            var st = defaultOnboardingState();
            if (hasHistory) {
                // Tự động chuyển đổi an toàn cho tài khoản cũ (không ép học lại Lv.1)
                st.introStorySeen = true;
                st.lv1Step = 6;
                st.lv1SpawnTaps = 2;
                st.lv1MergedOnce = true;
                st.lv1UnlockedWebOnce = true;
                st.lv1DeliveredOnce = true;
                st.lv1VisitedCamp = true;
                st.myCampGuideShown = true;
                if (lv >= 2) {
                    st.storageTutorialShown = true;
                    st.dailyPassTutorialShown = true;
                }
                if (lv >= 3) {
                    st.shopTutorialShown = true;
                    st.campDecorTutorialShown = true;
                }
                if (lv >= 4) {
                    st.honeyTutorialShown = true;
                    if (SAVE.minigameTickets && (SAVE.minigameTickets.honeyWins || 0) > 0) {
                        st.honeyFirstEasyDone = true;
                    }
                }
                if (lv >= 5) {
                    st.exploreTutorialShown = true;
                }
            }
            SAVE.onboarding = st;
        }
        var ob = SAVE.onboarding;
        var existingMissingIntroFlag = (ob.introStorySeen === undefined);
        var def = defaultOnboardingState();
        Object.keys(def).forEach(function (k) {
            if (ob[k] === undefined) ob[k] = def[k];
        });
        if (existingMissingIntroFlag) {
            var alreadyProgressed = (getPlayerLevelSafe() >= 2) ||
                ((SAVE.totalOrdersDelivered || 0) >= 1) ||
                (Array.isArray(SAVE.campItems) && SAVE.campItems.length > 0);
            if (alreadyProgressed) {
                ob.introStorySeen = true;
            }
        }
        // Đảm bảo khi đã lên Level 2+ thì không bao giờ bị kẹt ở Tutorial Level 1
        if (getPlayerLevelSafe() >= 2 && ob.lv1Step < 6) {
            ob.lv1Step = 6;
        }
        return ob;
    }

    function isLv1HardTutorialActive() {
        if (typeof window !== 'undefined' && window.autoBotRunning) return false;
        var ob = ensureOnboardingState();
        return getPlayerLevelSafe() === 1 && ob.lv1Step >= 1 && ob.lv1Step <= 4;
    }

    function isLv1TutorialActive() {
        if (typeof window !== 'undefined' && window.autoBotRunning) return false;
        var ob = ensureOnboardingState();
        return getPlayerLevelSafe() === 1 && ob.lv1Step >= 1 && ob.lv1Step <= 4;
    }

    // Kiểm tra người chơi đã kiếm được đủ cả 3 nhóm: Bàn (ban), Ghế (ghe) và Lều (trai_lv4+) cho Khu Trại chưa
    function hasEarnedTableChairTent() {
        if (typeof SAVE === 'undefined' || !SAVE) return false;
        var hasTable = false;
        var hasChair = false;
        var hasTent = false;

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

    function isFeatureUnlocked(feature) {
        var lv = getPlayerLevelSafe();
        var ob = ensureOnboardingState();
        switch (feature) {
            case 'myCamp':
                return true;
            case 'storage':
                return lv >= LEVEL_UNLOCKS.storage || !!ob.storageEarlyUnlocked;
            case 'sell':
                return lv >= LEVEL_UNLOCKS.sell;
            case 'dailyPass':
                return lv >= LEVEL_UNLOCKS.dailyPass;
            case 'shop':
                return lv >= LEVEL_UNLOCKS.shop;
            case 'campDecor':
                return lv >= LEVEL_UNLOCKS.campDecor;
            case 'honey':
                return lv >= LEVEL_UNLOCKS.honey;
            case 'book':
                return true;
            case 'explorePreview':
                return lv >= LEVEL_UNLOCKS.explorePreview;
            case 'explore':
                return lv >= LEVEL_UNLOCKS.explore;
            default:
                return true;
        }
    }

    function isDailyFreeEnergyAvailable() {
        if (!isFeatureUnlocked('shop')) return false;
        var ob = ensureOnboardingState();
        return ob.dailyFreeEnergyDate !== getTodayKeySafe();
    }

    function claimDailyFreeEnergy() {
        var ob = ensureOnboardingState();
        var tKey = getTodayKeySafe();
        if (ob.dailyFreeEnergyDate === tKey) return false;
        ob.dailyFreeEnergyDate = tKey;
        if (typeof saveGame === 'function') saveGame();
        applyProgressiveVisibility();
        return true;
    }

    // Kiểm tra tỷ lệ ô trống trên bàn chơi (< 40% mở sớm Kho đồ cho người chơi Lv.1 sau Tutorial)
    function checkBoardPressureStorageUnlock(boardArr) {
        if (!Array.isArray(boardArr) || !boardArr.length) return false;
        var ob = ensureOnboardingState();
        if (ob.storageEarlyUnlocked || getPlayerLevelSafe() >= 2) return false;
        if (ob.lv1Step < 5) return false;

        var playableTotal = 0;
        var emptyCount = 0;
        for (var i = 0; i < boardArr.length; i++) {
            var c = boardArr[i];
            if (!c) {
                playableTotal++;
                emptyCount++;
            } else if (!c.isRock && !c.isLocked) {
                playableTotal++;
                if (!c.id) emptyCount++;
            }
        }
        if (playableTotal >= 6 && (emptyCount / playableTotal) < 0.4) {
            ob.storageEarlyUnlocked = true;
            if (typeof saveGame === 'function') saveGame();
            applyProgressiveVisibility();
            if (!ob.storageTutorialShown) {
                triggerSoftTutorial('storage');
            }
            return true;
        }
        return false;
    }

    function setElementHidden(el, hidden) {
        if (!el) return;
        el.classList.toggle('pd-hidden', !!hidden);
        if (hidden) {
            el.setAttribute('aria-hidden', 'true');
        } else {
            el.removeAttribute('aria-hidden');
        }
    }

    function setExploreLockBadge(el, isLockedPreview) {
        if (!el) return;
        el.classList.toggle('is-pd-locked-preview', !!isLockedPreview);
        var badge = el.querySelector('.pd-lock-pill');
        if (badge) badge.remove();
    }

    // Đồng bộ hiển thị toàn bộ nút UI theo đúng lộ trình Level 1 -> Level 5
    function applyProgressiveVisibility() {
        var ob = ensureOnboardingState();

        // 1. Nút Kho đồ (#btn-storage): Ẩn hoàn toàn ở Lv.1, mở ở Lv.2 (hoặc khi ô trống < 40%)
        var btnStorage = document.getElementById('btn-storage');
        setElementHidden(btnStorage, !isFeatureUnlocked('storage'));

        // 2. Nút Nhiệm vụ 7 ngày (#btn-daily-pass): Ẩn hoàn toàn ở Lv.1, mở ở Lv.2
        var btnDaily = document.getElementById('btn-daily-pass');
        setElementHidden(btnDaily, !isFeatureUnlocked('dailyPass'));

        // 3. Nút Xem Trại (#btn-my-camp): Chỉ hiện khi người chơi đã kiếm đủ Bàn + Ghế + Lều (hoặc đã vào Trại / có đồ Trại)
        var btnMyCamp = document.getElementById('btn-my-camp');
        setElementHidden(btnMyCamp, !isFeatureUnlocked('myCamp'));
        if (btnMyCamp && !ob.lv1VisitedCamp && hasEarnedTableChairTent()) {
            var campBadge = document.getElementById('mycamp-notify-badge');
            if (campBadge && (!campBadge.textContent || campBadge.textContent === '0')) {
                campBadge.textContent = '3';
                campBadge.style.display = 'flex';
            }
        }

        // 4. Nút Cửa hàng / Dấu + trên thanh HUD Năng lượng & Kim cương (Mở ở Lv.3)
        var shopUnlocked = isFeatureUnlocked('shop');
        var energyBanner = document.getElementById('btn-refill-energy');
        var gemBanner = document.getElementById('btn-gem-shop');
        if (energyBanner) {
            var addE = energyBanner.querySelector('.hud-add-btn');
            if (addE) addE.style.display = shopUnlocked ? '' : 'none';
            var oldFreeDot = energyBanner.querySelector('.shop-daily-free-dot');
            if (oldFreeDot) oldFreeDot.remove();
        }
        if (gemBanner) {
            var addG = gemBanner.querySelector('.hud-add-btn');
            if (addG) addG.style.display = shopUnlocked ? '' : 'none';
        }

        // 5. Nút Mini-game Lấy Mật Ong (#btn-minigame-entry): Ẩn hoàn toàn ở Lv.1..3, mở từ Lv.4
        var btnHoney = document.getElementById('btn-minigame-entry');
        if (btnHoney) {
            if (!isFeatureUnlocked('honey')) {
                btnHoney.classList.add('pd-hidden');
                btnHoney.style.display = 'none';
            } else {
                btnHoney.classList.remove('pd-hidden');
                if (typeof window.HONEY_MINIGAME !== 'undefined' && typeof window.HONEY_MINIGAME.updateHUD === 'function') {
                    window.HONEY_MINIGAME.updateHUD();
                }
            }
        }

        // 6. Các nút trong màn hình Khu Trại (#my-camp-screen):
        // - #btn-mycamp-decor (Đổi đồ cắm trại): Ẩn Lv.1..2, mở Lv.3
        var btnDecor = document.getElementById('btn-mycamp-decor');
        setElementHidden(btnDecor, !isFeatureUnlocked('campDecor'));

        // - #btn-book (Cẩm nang Khám phá): Mở ngay từ lúc người chơi vào Khu Trại
        // - #btn-camp (Khám phá Địa điểm & Thú cưng): Ẩn Lv.1..3 -> Hiện mờ ở Lv.4 -> Mở khóa hoàn toàn ở Lv.5
        var exploreFull = isFeatureUnlocked('explore');
        var explorePreview = isFeatureUnlocked('explorePreview');
        var btnCamp = document.getElementById('btn-camp');
        var btnBook = document.getElementById('btn-book');

        setElementHidden(btnCamp, !explorePreview);
        setExploreLockBadge(btnCamp, explorePreview && !exploreFull);

        setElementHidden(btnBook, false);
        setExploreLockBadge(btnBook, false);

        // 7. Nút Bán (#board-info-right): Ẩn ở Lv.1
        if (!isFeatureUnlocked('sell')) {
            var rightCol = document.getElementById('board-info-right');
            if (rightCol) rightCol.style.display = 'none';
        }

        // 8. Cập nhật lại dòng gợi ý mặc định trên thanh info bar đáy bàn chơi ở Lv.1
        var descEl = document.getElementById('board-info-desc');
        if (descEl && !isFeatureUnlocked('sell') && descEl.textContent && descEl.textContent.indexOf('bán') !== -1) {
            descEl.textContent = 'Chạm vào Xe Kéo để tạo đồ và ghép vật phẩm';
        }
    }

    // =========================================================================
    // SPOTLIGHT & DIM OVERLAY CHO TUTORIAL CỨNG LEVEL 1 (BƯỚC 1 -> BƯỚC 4)
    // =========================================================================
    function clearSpotlight() {
        var oldOverlay = document.getElementById('ftue-spotlight-layer');
        if (oldOverlay) oldOverlay.remove();
        var oldBanner = document.getElementById('ftue-step-banner');
        if (oldBanner) oldBanner.remove();
        document.querySelectorAll('.ftue-spotlight-target').forEach(function (el) {
            el.classList.remove('ftue-spotlight-target');
        });
        document.body.classList.remove('ftue-hard-lock');
    }

    // Dựng lớp tối nhẹ (dim overlay) có ô cắt sáng quanh 1 hoặc 2 phần tử mục tiêu
    // Khi isBlocking = true (Bước 1..4), chỉ các ô mục tiêu mới nhận sự kiện chạm/kéo
    function showSpotlight(targets, promptText, opts) {
        clearSpotlight();
        opts = opts || {};
        var validEls = (Array.isArray(targets) ? targets : [targets]).filter(function (el) {
            if (!el || !el.getBoundingClientRect) return false;
            var r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
        });
        if (!validEls.length) return false;

        var rects = validEls.map(function (el) {
            var r = el.getBoundingClientRect();
            return {
                left: r.left,
                top: r.top,
                right: r.right,
                bottom: r.bottom,
                width: r.width,
                height: r.height
            };
        });

        // Tạo lớp dim bằng SVG mask cắt lỗ biên mềm (Gaussian feather) quanh các phần tử mục tiêu để cạnh sáng mượt tự nhiên, không bị cứng
        var layer = document.createElement('div');
        layer.id = 'ftue-spotlight-layer';
        layer.className = 'ftue-spotlight-layer' + (opts.isBlocking ? ' is-blocking' : '');

        var vw = window.innerWidth || 390;
        var vh = window.innerHeight || 844;
        var outerFeatherRectsSvg = rects.map(function (rc) {
            var pad = 4;
            var rx = Math.min(18, Math.round(Math.min(rc.width, rc.height) * 0.36));
            return '<rect x="' + (rc.left - pad).toFixed(1) + '" y="' + (rc.top - pad).toFixed(1) +
                '" width="' + (rc.width + pad * 2).toFixed(1) + '" height="' + (rc.height + pad * 2).toFixed(1) +
                '" rx="' + rx + '" ry="' + rx + '" fill="black" fill-opacity="0.9" />';
        }).join('');
        var innerCoreRectsSvg = rects.map(function (rc) {
            var inset = 2;
            var w = Math.max(8, rc.width - inset * 2);
            var h = Math.max(8, rc.height - inset * 2);
            var rx = Math.min(14, Math.round(Math.min(w, h) * 0.32));
            return '<rect x="' + (rc.left + inset).toFixed(1) + '" y="' + (rc.top + inset).toFixed(1) +
                '" width="' + w.toFixed(1) + '" height="' + h.toFixed(1) +
                '" rx="' + rx + '" ry="' + rx + '" fill="black" />';
        }).join('');

        layer.innerHTML =
            '<svg class="ftue-dim-svg" width="' + vw + '" height="' + vh + '" viewBox="0 0 ' + vw + ' ' + vh + '">' +
                '<defs>' +
                    '<filter id="ftue-mask-feather-outer" filterUnits="userSpaceOnUse" x="0" y="0" width="' + vw + '" height="' + vh + '">' +
                        '<feGaussianBlur stdDeviation="8.5" />' +
                    '</filter>' +
                    '<filter id="ftue-mask-feather-core" filterUnits="userSpaceOnUse" x="0" y="0" width="' + vw + '" height="' + vh + '">' +
                        '<feGaussianBlur stdDeviation="3.5" />' +
                    '</filter>' +
                    '<mask id="ftue-cutout-mask">' +
                        '<rect x="0" y="0" width="' + vw + '" height="' + vh + '" fill="white" />' +
                        '<g filter="url(#ftue-mask-feather-outer)">' + outerFeatherRectsSvg + '</g>' +
                        '<g filter="url(#ftue-mask-feather-core)">' + innerCoreRectsSvg + '</g>' +
                    '</mask>' +
                '</defs>' +
                '<rect x="0" y="0" width="' + vw + '" height="' + vh + '" fill="rgba(16, 11, 6, 0.52)" mask="url(#ftue-cutout-mask)" />' +
            '</svg>';

        document.body.appendChild(layer);

        validEls.forEach(function (el) {
            el.classList.add('ftue-spotlight-target');
        });

        if (opts.isBlocking) {
            document.body.classList.add('ftue-hard-lock');
        }

        if (promptText) {
            var banner = document.createElement('div');
            banner.id = 'ftue-step-banner';
            banner.className = 'ftue-step-banner';
            banner.innerHTML = promptText;
            // Đặt banner tránh đè lên mục tiêu: nếu mục tiêu nằm nửa trên màn hình thì đặt xuống dưới, ngược lại đặt lên trên
            var avgY = rects.reduce(function (acc, rc) { return acc + rc.top + rc.height * 0.5; }, 0) / rects.length;
            if (avgY < vh * 0.48) {
                banner.style.bottom = '104px';
                banner.style.top = 'auto';
            } else {
                banner.style.top = '112px';
                banner.style.bottom = 'auto';
            }
            document.body.appendChild(banner);
        }

        return true;
    }

    // Kiểm tra 1 cell / element có được phép tương tác trong Tutorial cứng Lv.1 (Bước 1..4) không
    function canInteractCellDuringTutorial(cellIdx, boardData) {
        if (!isLv1HardTutorialActive()) return true;
        var ob = ensureOnboardingState();
        if (ob.lv1Step === 1) {
            var c = boardData && boardData[cellIdx];
            return !!(c && c.id === 'generator_cooler' && !c.isLocked);
        }
        if (ob.lv1Step === 2) {
            var pair = findLv1FreeMergePair(boardData);
            if (!pair) return true;
            return cellIdx === pair.from || cellIdx === pair.to;
        }
        if (ob.lv1Step === 3) {
            var webPair = findLv1WebUnlockPair(boardData);
            if (webPair) {
                return cellIdx === webPair.from || cellIdx === webPair.to;
            }
            // Nếu chưa có món khớp ô nhện, cho phép bấm máy phát để sinh món khớp
            var gc = boardData && boardData[cellIdx];
            return !!(gc && gc.id === 'generator_cooler' && !gc.isLocked);
        }
        if (ob.lv1Step === 4) {
            // Nếu đơn đầu tiên đã đủ đồ -> ưu tiên bấm nút Giao; nếu chưa đủ đồ vẫn cho thao tác bình thường
            var deliverBtn = document.querySelector('#orders-container .btn-group-deliver');
            return !deliverBtn;
        }
        return true;
    }

    function findGeneratorIndex(boardData) {
        if (!Array.isArray(boardData)) return -1;
        for (var i = 0; i < boardData.length; i++) {
            if (boardData[i] && boardData[i].id === 'generator_cooler' && !boardData[i].isLocked) return i;
        }
        return -1;
    }

    function findLv1FreeMergePair(boardData) {
        if (!Array.isArray(boardData)) return null;
        var map = {};
        for (var i = 0; i < boardData.length; i++) {
            var c = boardData[i];
            if (!c || !c.id || c.isLocked || c.isRock || c.isBubble) continue;
            if (typeof GENERATORS !== 'undefined' && GENERATORS[c.id]) continue;
            if (map[c.id] !== undefined) {
                return { from: map[c.id], to: i, id: c.id };
            }
            map[c.id] = i;
        }
        return null;
    }

    function findLv1WebUnlockPair(boardData) {
        if (!Array.isArray(boardData)) return null;
        var freeById = {};
        for (var i = 0; i < boardData.length; i++) {
            var c = boardData[i];
            if (!c || !c.id || c.isLocked || c.isRock || c.isBubble) continue;
            if (typeof GENERATORS !== 'undefined' && GENERATORS[c.id]) continue;
            if (freeById[c.id] === undefined) freeById[c.id] = i;
        }
        for (var j = 0; j < boardData.length; j++) {
            var w = boardData[j];
            if (w && w.isLocked && !w.isRock && w.id && freeById[w.id] !== undefined) {
                return { from: freeById[w.id], to: j, id: w.id };
            }
        }
        return null;
    }

    // Quyết định vật phẩm rơi cố định trong Bước 1 & Bước 3 để kịch bản Lv.1 luôn mượt 100%, không bao giờ kẹt
    function getDeterministicTutorialSpawn(boardData) {
        if (!isLv1HardTutorialActive()) return null;
        var ob = ensureOnboardingState();
        if (ob.lv1Step === 1) {
            // 2 lần chạm đầu luôn sinh ra 2 chiếc Bàn Lv.1 (ban_lv1) để ghép thành ban_lv2 -> mở ô nhện ban_lv2 (ô 10) -> ra ban_lv3 cho đơn đầu tiên!
            return 'ban_lv1';
        }
        if (ob.lv1Step === 3) {
            // Nếu người chơi bằng cách nào đó chưa có món khớp ô nhện -> rơi đúng món khớp 1 ô nhện Lv.1/Lv.2 đang có
            if (!findLv1WebUnlockPair(boardData) && Array.isArray(boardData)) {
                for (var i = 0; i < boardData.length; i++) {
                    var w = boardData[i];
                    if (w && w.isLocked && !w.isRock && w.id && (w.id.endsWith('_lv1') || w.id.endsWith('_lv2'))) {
                        return w.id;
                    }
                }
            }
        }
        return null;
    }

    // Cập nhật hiển thị đúng bước hiện tại của Tutorial Level 1 (Bước 1 -> Bước 5)
    function renderLv1TutorialStep(boardData, boardElement) {
        if (typeof window !== 'undefined' && window.autoBotRunning) {
            clearSpotlight();
            return false;
        }
        var myCampScreen = document.getElementById('my-camp-screen');
        if ((myCampScreen && myCampScreen.style.display !== 'none') || document.getElementById('modal-overlay') || document.getElementById('honey-minigame-overlay')) {
            clearSpotlight();
            return false;
        }
        if (!isLv1TutorialActive()) {
            clearSpotlight();
            return false;
        }

        var ob = ensureOnboardingState();
        var step = ob.lv1Step;

        // Tự động đẩy bước nếu trạng thái bàn đã thỏa mãn (tránh kẹt khi reload giữa chừng)
        if (step === 1 && (ob.lv1SpawnTaps >= 2 || findLv1FreeMergePair(boardData))) {
            ob.lv1Step = 2;
            step = 2;
            if (typeof saveGame === 'function') saveGame();
        }
        if (step === 2 && ob.lv1MergedOnce) {
            ob.lv1Step = 3;
            step = 3;
            if (typeof saveGame === 'function') saveGame();
        }
        if (step === 3 && ob.lv1UnlockedWebOnce) {
            ob.lv1Step = 4;
            step = 4;
            if (typeof saveGame === 'function') saveGame();
        }
        if (step === 4 && ob.lv1DeliveredOnce) {
            ob.lv1Step = 6;
            clearSpotlight();
            if (typeof saveGame === 'function') saveGame();
            applyProgressiveVisibility();
            checkMyCampReadyGuide();
            return false;
        }

        // BƯỚC 1: Sinh đồ (chạm máy phát 2 lần)
        if (step === 1) {
            var genIdx = findGeneratorIndex(boardData);
            var genEl = (genIdx !== -1 && boardElement && boardElement.children[genIdx]) ? boardElement.children[genIdx] : null;
            if (!genEl) return false;
            var tapsLeft = Math.max(1, 2 - (ob.lv1SpawnTaps || 0));
            showSpotlight(genEl, 'Chạm vào <b>Xe Kéo</b> ' + tapsLeft + ' lần nữa để lấy đồ (' + (ob.lv1SpawnTaps || 0) + '/2)', { isBlocking: true });
            if (typeof showTutorialHandTap === 'function') showTutorialHandTap(genEl, 'ftue_spawn', true);
            return true;
        }

        // BƯỚC 2: Gộp 2 món Lv.1 thành Lv.2
        if (step === 2) {
            var pair = findLv1FreeMergePair(boardData);
            if (!pair) {
                var gIdx2 = findGeneratorIndex(boardData);
                var gEl2 = (gIdx2 !== -1 && boardElement && boardElement.children[gIdx2]) ? boardElement.children[gIdx2] : null;
                if (gEl2) {
                    showSpotlight(gEl2, 'Chạm vào <b>Xe Kéo</b> để lấy thêm món giống nhau!', { isBlocking: true });
                    if (typeof showTutorialHandTap === 'function') showTutorialHandTap(gEl2, 'ftue_spawn', true);
                }
                return true;
            }
            var fromEl = boardElement && boardElement.children[pair.from];
            var toEl = boardElement && boardElement.children[pair.to];
            if (fromEl && toEl) {
                showSpotlight([fromEl, toEl], 'Kéo <b>2 món giống nhau</b> ghép thành cấp 2!', { isBlocking: true });
                if (typeof showTutorialHandDrag === 'function') showTutorialHandDrag(fromEl, toEl, true);
                return true;
            }
            return false;
        }

        // BƯỚC 3: Gộp vào ô phủ mạng nhện để mở rộng đất
        if (step === 3) {
            var wPair = findLv1WebUnlockPair(boardData);
            if (wPair && boardElement && boardElement.children[wPair.from] && boardElement.children[wPair.to]) {
                var wFrom = boardElement.children[wPair.from];
                var wTo = boardElement.children[wPair.to];
                showSpotlight([wFrom, wTo], 'Kéo ghép vào <b>ô phủ mạng nhện</b> để mở rộng bàn chơi!', { isBlocking: true });
                if (typeof showTutorialHandDrag === 'function') showTutorialHandDrag(wFrom, wTo, true);
                return true;
            }
            // Nếu chưa có món khớp ô nhện -> chỉ vào Xe Kéo để sinh đúng món khớp
            var gIdx3 = findGeneratorIndex(boardData);
            var gEl3 = (gIdx3 !== -1 && boardElement && boardElement.children[gIdx3]) ? boardElement.children[gIdx3] : null;
            if (gEl3) {
                showSpotlight(gEl3, 'Chạm <b>Xe Kéo</b> lấy thêm đồ để mở ô mạng nhện!', { isBlocking: true });
                if (typeof showTutorialHandTap === 'function') showTutorialHandTap(gEl3, 'ftue_spawn', true);
                return true;
            }
            return false;
        }

        // BƯỚC 4: Trả đơn hàng đầu tiên (chỉ hiện 1 nhân vật giao đơn)
        if (step === 4) {
            var deliverBtn = document.querySelector('#orders-container .btn-group-deliver');
            if (deliverBtn) {
                showSpotlight(deliverBtn, 'Đủ đồ rồi! Chạm nút <b>Giao</b> để hoàn thành đơn đầu tiên!', { isBlocking: true });
                if (typeof showTutorialHandTap === 'function') showTutorialHandTap(deliverBtn, 'deliver', true);
                return true;
            }
            // Nếu chưa đủ món (hiếm khi xảy ra) -> không khóa màn hình để người chơi ghép tiếp món cho đơn đầu
            clearSpotlight();
            return false;
        }

        // BƯỚC 5: Chờ người chơi kiếm đủ cả Bàn, Ghế và Lều mới hướng dẫn vào Trại của bạn
        if (step === 5) {
            clearSpotlight();
            applyProgressiveVisibility();
            return false;
        }

        return false;
    }

    // =========================================================================
    // CÁC HOOK SỰ KIỆN CHO TUTORIAL LEVEL 1
    // =========================================================================
    function onGeneratorSpawned(genId, spawnedId, boardData) {
        var ob = ensureOnboardingState();
        if (getPlayerLevelSafe() === 1 && ob.lv1Step === 1 && genId === 'generator_cooler') {
            ob.lv1SpawnTaps = (ob.lv1SpawnTaps || 0) + 1;
            if (ob.lv1SpawnTaps >= 2) {
                ob.lv1Step = 2;
            }
            if (typeof saveGame === 'function') saveGame();
        }
        checkBoardPressureStorageUnlock(boardData);
    }

    function onMergePerformed(res, brokeAnyWeb, boardData) {
        var ob = ensureOnboardingState();
        if (getPlayerLevelSafe() === 1) {
            if (ob.lv1Step === 2) {
                ob.lv1MergedOnce = true;
                ob.lv1Step = brokeAnyWeb ? 4 : 3;
                if (brokeAnyWeb) ob.lv1UnlockedWebOnce = true;
                if (typeof saveGame === 'function') saveGame();
            } else if (ob.lv1Step === 3 && brokeAnyWeb) {
                ob.lv1UnlockedWebOnce = true;
                ob.lv1Step = 4;
                if (typeof saveGame === 'function') saveGame();
            }
        }
    }

    function onFirstOrderDelivered() {
        var ob = ensureOnboardingState();
        if (getPlayerLevelSafe() === 1 && ob.lv1Step <= 4) {
            ob.lv1DeliveredOnce = true;
            ob.lv1Step = 6; // Kết thúc Tutorial cứng Lv.1 để người chơi tự do trả đơn kiếm đủ Bàn, Ghế, Lều
            clearSpotlight();
            if (typeof saveGame === 'function') saveGame();
            applyProgressiveVisibility();
        }
        checkMyCampReadyGuide();
    }

    function checkMyCampReadyGuide() {
        if (typeof window !== 'undefined' && window.autoBotRunning) return false;
        var ob = ensureOnboardingState();
        if (ob.myCampGuideShown || ob.lv1VisitedCamp) return false;
        if (!hasEarnedTableChairTent()) return false;

        applyProgressiveVisibility();
        if (myCampGuidePendingTimer) return true;

        myCampGuidePendingTimer = setTimeout(function () {
            myCampGuidePendingTimer = null;
            var curOb = ensureOnboardingState();
            if (curOb.myCampGuideShown || curOb.lv1VisitedCamp) return;
            var myCampScreen = document.getElementById('my-camp-screen');
            if (myCampScreen && myCampScreen.style.display !== 'none') return;
            if (document.getElementById('modal-overlay')) return;
            var myCampBtn = document.getElementById('btn-my-camp');
            if (myCampBtn) {
                curOb.myCampGuideShown = true;
                if (typeof saveGame === 'function') saveGame();
                showSoftPointer(myCampBtn, 'Đã đủ bộ Bàn, Ghế và Lều! Chạm Xem Trại để dựng khu trại của bạn nhé!', 8000);
                var ptr = document.getElementById('pd-soft-pointer');
                if (ptr) ptr._guideKey = 'myCamp';
            }
        }, 650);
        return true;
    }

    // Khi người chơi vào Khu Trại lần đầu sau khi kiếm đủ Bàn, Ghế, Lều (hoặc khi mở game vào Trại)
    function onEnteredMyCamp(opts) {
        opts = opts || {};
        var ob = ensureOnboardingState();
        if (myCampGuidePendingTimer) {
            clearTimeout(myCampGuidePendingTimer);
            myCampGuidePendingTimer = null;
        }
        clearSpotlight();
        clearSoftPointer();
        applyProgressiveVisibility();

        // Lần đầu tiên vào game sau màn hình Loading: Hiển thị chuỗi 4 tranh truyện Intro dẫn dắt cốt truyện trước khi vào Home
        if (opts.isInitialBoot && !ob.introStorySeen && !(typeof window !== 'undefined' && window.autoBotRunning)) {
            openIntroStorySequence();
        }

        // Nếu vừa vào game ở Level 1 trước khi hoàn thành Tutorial trên bàn chơi:
        // Không đánh dấu lv1VisitedCamp để tránh nhảy cóc qua Level 2 khi bấm Play
        var readyForCampGraduation = !opts.isInitialBoot && (
            ob.lv1Step >= 5 ||
            hasEarnedTableChairTent() ||
            (SAVE && Array.isArray(SAVE.campItems) && SAVE.campItems.length > 0)
        );
        if (opts.isInitialBoot && getPlayerLevelSafe() === 1 && !ob.lv1VisitedCamp && ob.lv1Step <= 4) {
            var playBtn = document.getElementById('btn-mycamp-play');
            if (playBtn) playBtn.classList.add('hint-pulse');
            return { shouldGraduateToLevel2: false };
        }

        if (!ob.lv1VisitedCamp && readyForCampGraduation) {
            ob.lv1VisitedCamp = true;
            ob.myCampGuideShown = true;
            ob.lv1Step = 6;
            if (typeof saveGame === 'function') saveGame();
            return { shouldGraduateToLevel2: getPlayerLevelSafe() === 1 };
        }

        // Level 3+: Lần đầu vào Khu Trại khi vừa mở Đổi đồ cắm trại -> chỉ dẫn mềm
        if (getPlayerLevelSafe() >= 3 && !ob.campDecorTutorialShown && isFeatureUnlocked('campDecor')) {
            ob.campDecorTutorialShown = true;
            if (typeof saveGame === 'function') saveGame();
            setTimeout(function () {
                var decorBtn = document.getElementById('btn-mycamp-decor');
                if (decorBtn && document.getElementById('my-camp-screen') && document.getElementById('my-camp-screen').style.display !== 'none') {
                    showSoftPointer(decorBtn, 'Đổi và trang trí đồ cắm trại theo ý thích tại đây!', 6000);
                }
            }, 650);
        }

        // Level 5+: Lần đầu vào Khu Trại khi vừa mở Khám phá -> chỉ dẫn mềm
        if (getPlayerLevelSafe() >= 5 && !ob.exploreTutorialShown && isFeatureUnlocked('explore')) {
            ob.exploreTutorialShown = true;
            if (typeof saveGame === 'function') saveGame();
            setTimeout(function () {
                var campExploreBtn = document.getElementById('btn-camp');
                if (campExploreBtn && document.getElementById('my-camp-screen') && document.getElementById('my-camp-screen').style.display !== 'none') {
                    showSoftPointer(campExploreBtn, 'Khám phá những địa điểm cắm trại mới tuyệt đẹp tại đây!', 6500);
                }
            }, 650);
        }

        return { shouldGraduateToLevel2: false };
    }

    // Khi rời Khu Trại quay về bàn chơi sau Bước 5 -> Thăng cấp Level 2 & kích hoạt Tutorial mềm Kho đồ!
    function onClosedMyCamp(onLevelUpFn) {
        clearSoftPointer();
        var ob = ensureOnboardingState();
        if (getPlayerLevelSafe() === 1 && ob.lv1VisitedCamp) {
            // Đủ EXP lên thẳng Level 2 để mở vòng lặp Level 2 (Kho đồ + Nút Bán + Nhiệm vụ)
            var reqExp = (typeof getExpRequiredForLevel === 'function') ? getExpRequiredForLevel(1) : 40;
            var curExp = (SAVE && typeof SAVE.playerExp === 'number') ? SAVE.playerExp : 0;
            var need = Math.max(1, reqExp - curExp);
            if (typeof addPlayerExp === 'function') {
                addPlayerExp(need, function (newLv) {
                    if (typeof onLevelUpFn === 'function') onLevelUpFn(newLv);
                });
            }
        }
        applyProgressiveVisibility();
    }

    // =========================================================================
    // TUTORIAL MỀM (SOFT TUTORIAL) TỪ LEVEL 2 TRỞ ĐI — KHÔNG KHÓA MÀN HÌNH
    // Bong bóng thoại ngắn + mũi tên nhấp nháy, người chơi tự do chạm chỗ khác
    // =========================================================================
    function clearSoftPointer() {
        if (softPointerTimer) {
            clearTimeout(softPointerTimer);
            softPointerTimer = null;
        }
        if (softPointerCleanup) {
            softPointerCleanup();
            softPointerCleanup = null;
        }
        var old = document.getElementById('pd-soft-pointer');
        if (old) old.remove();
        var hand = document.getElementById('tutorial-hand');
        if (hand && hand._targetType === 'soft_tut' && typeof clearTutorialHand === 'function') {
            clearTutorialHand();
        }
    }

    function showSoftPointer(targetEl, bubbleText, durationMs) {
        clearSoftPointer();
        if (!targetEl) return;
        var rect = targetEl.getBoundingClientRect();
        if (!rect.width || !rect.height) return;

        // Chỉ hiện bàn tay chỉ dẫn + bong bóng thoại ngắn (không vẽ mũi tên tròn và không vẽ viền stroke bao quanh icon)
        if (typeof showTutorialHandTap === 'function') {
            showTutorialHandTap(targetEl, 'soft_tut', true);
        }

        if (bubbleText) {
            var vw = window.innerWidth || 390;
            var vh = window.innerHeight || 844;
            var centerX = rect.left + rect.width * 0.5;
            var isTopHalf = (rect.top < vh * 0.42);

            var pointer = document.createElement('div');
            pointer.id = 'pd-soft-pointer';
            pointer.className = 'pd-soft-pointer ' + (isTopHalf ? 'point-up' : 'point-down');
            pointer.style.left = Math.max(24, Math.min(vw - 24, centerX)) + 'px';
            pointer.style.top = isTopHalf ? (rect.bottom + 10) + 'px' : (rect.top - 12) + 'px';
            pointer.innerHTML = '<div class="pd-soft-bubble">' + bubbleText + '</div>';
            document.body.appendChild(pointer);

            // Chống tràn mép trái/phải cho bong bóng thoại mềm
            var bubbleEl = pointer.querySelector('.pd-soft-bubble');
            if (bubbleEl) {
                var br = bubbleEl.getBoundingClientRect();
                var shiftX = 0;
                if (br.left < 12) shiftX = 12 - br.left;
                else if (br.right > vw - 12) shiftX = (vw - 12) - br.right;
                if (shiftX !== 0) {
                    bubbleEl.style.transform = 'translateX(' + shiftX.toFixed(0) + 'px)';
                }
            }
        }

        var dismissOnAnyTouch = function () {
            clearSoftPointer();
        };
        setTimeout(function () {
            document.addEventListener('pointerdown', dismissOnAnyTouch, { once: true, capture: true });
        }, 120);
        softPointerCleanup = function () {
            document.removeEventListener('pointerdown', dismissOnAnyTouch, { capture: true });
        };

        softPointerTimer = setTimeout(clearSoftPointer, durationMs || 7000);
    }

    function triggerSoftTutorial(featureKey) {
        if (typeof window !== 'undefined' && window.autoBotRunning) return;
        var activePtr = document.getElementById('pd-soft-pointer');
        if (myCampGuidePendingTimer || (activePtr && activePtr._guideKey === 'myCamp')) return;
        var ob = ensureOnboardingState();
        var myCampScreen = document.getElementById('my-camp-screen');
        var onBoard = !myCampScreen || myCampScreen.style.display === 'none';

        if (featureKey === 'storage' && !ob.storageTutorialShown) {
            ob.storageTutorialShown = true;
            if (typeof saveGame === 'function') saveGame();
            if (onBoard) {
                var btnStorage = document.getElementById('btn-storage');
                showSoftPointer(btnStorage, 'Bàn hơi chật rồi, cất bớt đồ chưa dùng vào balo nhé!', 7000);
            }
            return;
        }

        if (featureKey === 'shop' && !ob.shopTutorialShown) {
            ob.shopTutorialShown = true;
            if (typeof saveGame === 'function') saveGame();
            if (onBoard) {
                var btnEnergy = document.getElementById('btn-refill-energy');
                showSoftPointer(btnEnergy, 'Cửa hàng đã mở! Vào nhận gói Quà +20 Năng lượng miễn phí mỗi ngày nhé!', 7500);
            }
            return;
        }

        if (featureKey === 'honey' && !ob.honeyTutorialShown) {
            ob.honeyTutorialShown = true;
            if (typeof saveGame === 'function') saveGame();
            if (onBoard) {
                var btnHoney = document.getElementById('btn-minigame-entry');
                if (btnHoney && btnHoney.style.display !== 'none') {
                    showSoftPointer(btnHoney, 'Mở khóa Lấy Mật Ong (5/5)! Chơi lượt hướng dẫn siêu dễ để nhận ngay Năng lượng nhé!', 7500);
                }
            }
            return;
        }

        if (featureKey === 'explore' && !ob.exploreTutorialShown) {
            if (onBoard) {
                var btnMyCamp = document.getElementById('btn-my-camp');
                showSoftPointer(btnMyCamp, 'Đạt Cấp 5! Khám phá bản đồ địa điểm cắm trại mới đã mở trong Khu Trại rồi!', 7500);
            }
            return;
        }
    }

    // Xử lý sự kiện khi người chơi vừa thăng cấp (Lv.2, Lv.3, Lv.4, Lv.5)
    function onPlayerLevelUp(newLevel) {
        var ob = ensureOnboardingState();
        if (newLevel >= 2 && ob.lv1Step < 6) {
            ob.lv1Step = 6;
            clearSpotlight();
        }

        // Level 2: Mở Kho đồ + Nút Bán + Bảng Nhiệm vụ 7 ngày (Quà Ngày 1 đã sẵn sàng nhận ngay)
        if (newLevel === 2) {
            if (typeof ensureDailyPassState === 'function') {
                ensureDailyPassState();
            }
            if (typeof saveGame === 'function') saveGame();
            applyProgressiveVisibility();
            if (typeof updateDailyPassUI === 'function') updateDailyPassUI();
            if (typeof updateStorageUI === 'function') updateStorageUI();
            setTimeout(function () {
                triggerSoftTutorial('storage');
            }, 900);
            return;
        }

        // Level 3: Mở Cửa hàng (có Quà miễn phí +20⚡ mỗi ngày) + Đổi đồ cắm trại
        if (newLevel === 3) {
            if (typeof saveGame === 'function') saveGame();
            applyProgressiveVisibility();
            setTimeout(function () {
                triggerSoftTutorial('shop');
            }, 900);
            return;
        }

        // Level 4: Bắt đầu xuất hiện các nhiệm vụ NPC chứa vé Lấy Mật Ong (đủ 5/5 vé sẽ mở biểu tượng Mini-game) + Xem trước nút Khám phá mờ nhẹ
        if (newLevel === 4) {
            if (typeof SAVE !== 'undefined' && SAVE) {
                if (!SAVE.minigameTickets || typeof SAVE.minigameTickets !== 'object') {
                    SAVE.minigameTickets = { honey: 0, honeyStage: 1, honeyWins: 0 };
                }
            }
            if (typeof saveGame === 'function') saveGame();
            applyProgressiveVisibility();
            if (typeof window.HONEY_MINIGAME !== 'undefined' && typeof window.HONEY_MINIGAME.updateHUD === 'function') {
                window.HONEY_MINIGAME.updateHUD();
            }
            return;
        }

        // Level 5: Mở khóa hoàn toàn Khám phá (Bản đồ địa điểm & Cẩm nang)
        if (newLevel === 5) {
            if (typeof saveGame === 'function') saveGame();
            applyProgressiveVisibility();
            setTimeout(function () {
                triggerSoftTutorial('explore');
            }, 900);
            return;
        }

        applyProgressiveVisibility();
    }

    // Nhắc nhẹ Mini-game Lấy Mật Ong khi vừa hết năng lượng ở Lv.4+ (nếu đủ 5/5 vé)
    function checkLowEnergyHoneyNudge(curEnergy) {
        if (!isFeatureUnlocked('honey')) return;
        if (curEnergy > 5) return;
        var ob = ensureOnboardingState();
        if (ob.honeyFirstEasyDone) return;
        var btnHoney = document.getElementById('btn-minigame-entry');
        if (btnHoney && btnHoney.style.display !== 'none') {
            showSoftPointer(btnHoney, 'Hết năng lượng rồi! Chơi Lấy Mật Ong (5/5) đổi gió & nhận ngay +40⚡ nhé!', 7000);
        }
    }

    // =========================================================================
    // CHUỖI 4 TRANH TRUYỆN INTRO LẦN ĐẦU VÀO GAME (SAU SPLASH -> TRƯỚC HOME)
    // Dẫn dắt cốt truyện: Khu trại ấm áp -> Tiệc lửa trại -> Bão ập tới -> Gió cuốn bay lều bàn ghế
    // =========================================================================
    var INTRO_STORY_SLIDES = [
        {
            src: 'assets/images_webp/ui/intro1.jpg',
            mood: 'calm',
            titleKey: 'npc.intro_slide1_title',
            textKey: 'npc.intro_slide1_text',
            fallbackTitle: 'Khu Trại Trong Mơ',
            fallbackText: 'Giữa đồi thông yên bình, chú chó Golden đã tự tay dựng nên một khu trại ấm áp dưới ánh trăng...'
        },
        {
            src: 'assets/images_webp/ui/intro2.jpg',
            mood: 'warm',
            titleKey: 'npc.intro_slide2_title',
            textKey: 'npc.intro_slide2_text',
            fallbackTitle: 'Đêm Tiệc Bên Lửa Trại',
            fallbackText: 'Mỗi tối, bạn bè khắp rừng lại ghé chơi, quây quần nướng tiệc và trò chuyện rôm rả bên bếp lửa.'
        },
        {
            src: 'assets/images_webp/ui/intro3.jpg',
            mood: 'storm',
            titleKey: 'npc.intro_slide3_title',
            textKey: 'npc.intro_slide3_text',
            fallbackTitle: 'Cơn Giông Bất Ngờ!',
            fallbackText: 'Nhưng rồi một đêm giông sét ập tới! Mưa lớn trút xuống khiến buổi tiệc của cả nhóm náo loạn...'
        },
        {
            src: 'assets/images_webp/ui/intro4.jpg',
            mood: 'windstorm',
            titleKey: 'npc.intro_slide4_title',
            textKey: 'npc.intro_slide4_text',
            fallbackTitle: 'Dựng Lại Trại Cùng Golden',
            fallbackText: 'Gió lốc cuốn bay cả lều và bàn ghế! Hãy ghép đồ giúp Golden dựng lại khu trại thật đẹp nhé!'
        }
    ];

    function tIntro(key, fallback) {
        if (typeof I18N !== 'undefined' && typeof I18N.t === 'function') {
            var val = I18N.t(key);
            if (val && val !== key) return val;
        }
        return fallback;
    }

    function openIntroStorySequence(onComplete) {
        var existing = document.getElementById('intro-story-overlay');
        if (existing) existing.remove();

        // Preload trước cả 4 tranh để chuyển slide mượt tức thì 0ms
        INTRO_STORY_SLIDES.forEach(function (sl) {
            var pre = new Image();
            pre.src = sl.src;
        });

        var host = document.getElementById('game-app') || document.body;
        var overlay = document.createElement('div');
        overlay.id = 'intro-story-overlay';
        overlay.className = 'intro-story-overlay is-mood-calm';
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');

        var slidesBgHtml = '';
        var slidesArtHtml = '';
        var dotsHtml = '';
        for (var i = 0; i < INTRO_STORY_SLIDES.length; i++) {
            var s = INTRO_STORY_SLIDES[i];
            slidesBgHtml += '<img src="' + s.src + '" class="intro-story-bleed-img' + (i === 0 ? ' is-active' : '') + '" data-slide="' + i + '" alt="" aria-hidden="true">';
            slidesArtHtml += '<div class="intro-story-art-slide' + (i === 0 ? ' is-active' : '') + '" data-slide="' + i + '">' +
                '<img src="' + s.src + '" class="intro-story-art-img" alt="' + s.fallbackTitle + '">' +
            '</div>';
            dotsHtml += '<button type="button" class="intro-story-dot' + (i === 0 ? ' is-active' : '') + '" data-dot="' + i + '" aria-label="Trang ' + (i + 1) + '"></button>';
        }

        overlay.innerHTML =
            '<div class="intro-story-bleed-wrap" aria-hidden="true">' + slidesBgHtml + '</div>' +
            '<div class="intro-story-lightning-flash" id="intro-story-flash" aria-hidden="true"></div>' +
            '<div class="intro-story-topbar">' +
                '<div class="intro-story-step-pill">' +
                    '<span id="intro-story-badge-label">' + tIntro('npc.intro_story_badge', 'Câu chuyện mở đầu') + '</span>' +
                    '<span class="intro-story-step-sep">•</span>' +
                    '<span id="intro-story-step-num">1/' + INTRO_STORY_SLIDES.length + '</span>' +
                '</div>' +
                '<button type="button" class="intro-story-skip-btn" id="btn-intro-story-skip">' +
                    tIntro('npc.intro_story_skip', 'Bỏ qua ▸') +
                '</button>' +
            '</div>' +
            '<div class="intro-story-art-stage" id="intro-story-art-stage">' +
                '<div class="intro-story-art-frame" id="intro-story-art-frame">' +
                    slidesArtHtml +
                    '<div class="intro-story-art-vignette" aria-hidden="true"></div>' +
                '</div>' +
            '</div>' +
            '<div class="intro-story-bottom-dock">' +
                '<div class="intro-story-card" id="intro-story-card">' +
                    '<div class="intro-story-avatar-badge">' +
                        '<img src="assets/images_webp/ui/character01.webp" alt="Golden">' +
                    '</div>' +
                    '<div class="intro-story-text-col">' +
                        '<div class="intro-story-title" id="intro-story-title"></div>' +
                        '<div class="intro-story-caption" id="intro-story-caption"></div>' +
                    '</div>' +
                '</div>' +
                '<div class="intro-story-controls">' +
                    '<div class="intro-story-dots" id="intro-story-dots">' + dotsHtml + '</div>' +
                    '<button type="button" class="btn-3s btn-green intro-story-next-btn" id="btn-intro-story-next">' +
                        tIntro('npc.intro_story_next', 'Tiếp theo ▸') +
                    '</button>' +
                '</div>' +
            '</div>';

        host.appendChild(overlay);
        if (typeof window.enhanceAll3sButtons === 'function') {
            window.enhanceAll3sButtons(overlay);
        }

        var currentIdx = 0;
        var lastStepTs = 0;
        var isClosing = false;

        var titleEl = overlay.querySelector('#intro-story-title');
        var captionEl = overlay.querySelector('#intro-story-caption');
        var stepNumEl = overlay.querySelector('#intro-story-step-num');
        var nextBtn = overlay.querySelector('#btn-intro-story-next');
        var skipBtn = overlay.querySelector('#btn-intro-story-skip');
        var artStage = overlay.querySelector('#intro-story-art-stage');
        var artFrame = overlay.querySelector('#intro-story-art-frame');
        var cardEl = overlay.querySelector('#intro-story-card');
        var flashEl = overlay.querySelector('#intro-story-flash');
        var bleedImgs = overlay.querySelectorAll('.intro-story-bleed-img');
        var artSlides = overlay.querySelectorAll('.intro-story-art-slide');
        var dotBtns = overlay.querySelectorAll('.intro-story-dot');

        function setNextButtonLabel(txt) {
            if (!nextBtn) return;
            if (typeof window.setBtnText === 'function') {
                window.setBtnText(nextBtn, txt);
            } else {
                var span = nextBtn.querySelector('.btn-3s-text');
                if (span) span.textContent = txt;
                else nextBtn.textContent = txt;
            }
        }

        function triggerStormEffect() {
            if (flashEl) {
                flashEl.classList.remove('is-flashing');
                void flashEl.offsetWidth;
                flashEl.classList.add('is-flashing');
            }
            if (artFrame) {
                artFrame.classList.remove('is-storm-shaking');
                void artFrame.offsetWidth;
                artFrame.classList.add('is-storm-shaking');
            }
        }

        function renderSlide(idx, withAudio) {
            currentIdx = Math.max(0, Math.min(INTRO_STORY_SLIDES.length - 1, idx));
            var slide = INTRO_STORY_SLIDES[currentIdx];
            var isLast = (currentIdx === INTRO_STORY_SLIDES.length - 1);

            overlay.classList.toggle('is-storm-theme', slide.mood === 'storm' || slide.mood === 'windstorm');
            overlay.classList.toggle('is-last-slide', isLast);

            for (var i = 0; i < artSlides.length; i++) {
                var active = (i === currentIdx);
                artSlides[i].classList.toggle('is-active', active);
                if (bleedImgs[i]) bleedImgs[i].classList.toggle('is-active', active);
                if (dotBtns[i]) {
                    dotBtns[i].classList.toggle('is-active', active);
                    dotBtns[i].classList.toggle('is-passed', i < currentIdx);
                }
            }

            if (stepNumEl) stepNumEl.textContent = (currentIdx + 1) + '/' + INTRO_STORY_SLIDES.length;

            if (cardEl) {
                cardEl.classList.remove('is-text-anim');
                void cardEl.offsetWidth;
                cardEl.classList.add('is-text-anim');
            }
            if (titleEl) titleEl.textContent = tIntro(slide.titleKey, slide.fallbackTitle);
            if (captionEl) captionEl.textContent = tIntro(slide.textKey, slide.fallbackText);

            setNextButtonLabel(isLast
                ? tIntro('npc.intro_story_start', 'Giúp Golden ngay!')
                : tIntro('npc.intro_story_next', 'Tiếp theo ▸')
            );
            if (skipBtn) {
                skipBtn.style.visibility = isLast ? 'hidden' : 'visible';
            }

            if (slide.mood === 'storm' || slide.mood === 'windstorm') {
                triggerStormEffect();
            }

            if (withAudio && typeof playSound === 'function') {
                if (slide.mood === 'storm' || slide.mood === 'windstorm') {
                    playSound('rock_crack');
                } else {
                    playSound('tap');
                }
            }
        }

        function finishIntroStory() {
            if (isClosing) return;
            isClosing = true;
            var ob = ensureOnboardingState();
            ob.introStorySeen = true;
            if (typeof saveGame === 'function') saveGame();

            if (typeof playSound === 'function') playSound('sweep');
            overlay.classList.add('is-closing');
            document.removeEventListener('keydown', onIntroKeyDown);

            setTimeout(function () {
                if (overlay && overlay.parentNode) {
                    overlay.parentNode.removeChild(overlay);
                }
                if (typeof onComplete === 'function') onComplete();
            }, 440);
        }

        function goNextSlide() {
            var now = Date.now();
            if (now - lastStepTs < 240 || isClosing) return;
            lastStepTs = now;

            if (currentIdx < INTRO_STORY_SLIDES.length - 1) {
                renderSlide(currentIdx + 1, true);
            } else {
                finishIntroStory();
            }
        }

        function goPrevSlide() {
            var now = Date.now();
            if (now - lastStepTs < 220 || isClosing) return;
            if (currentIdx > 0) {
                lastStepTs = now;
                renderSlide(currentIdx - 1, true);
            }
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                goNextSlide();
            });
        }
        if (skipBtn) {
            skipBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                finishIntroStory();
            });
        }
        for (var d = 0; d < dotBtns.length; d++) {
            (function (dotIdx) {
                dotBtns[dotIdx].addEventListener('click', function (e) {
                    e.stopPropagation();
                    if (dotIdx !== currentIdx && !isClosing) {
                        lastStepTs = Date.now();
                        renderSlide(dotIdx, true);
                    }
                });
            })(d);
        }

        // Hỗ trợ chạm vào tranh hoặc vuốt trái/phải tự nhiên như các game mobile hiện đại
        var touchStartX = null;
        var touchStartY = null;
        function bindTapAndSwipe(el) {
            if (!el) return;
            el.addEventListener('pointerdown', function (e) {
                touchStartX = e.clientX;
                touchStartY = e.clientY;
            });
            el.addEventListener('pointerup', function (e) {
                if (touchStartX === null) return;
                var dx = e.clientX - touchStartX;
                var dy = e.clientY - touchStartY;
                touchStartX = null;
                touchStartY = null;
                if (Math.abs(dx) > 38 && Math.abs(dx) > Math.abs(dy) * 1.2) {
                    if (dx < 0) goNextSlide();
                    else goPrevSlide();
                } else if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
                    goNextSlide();
                }
            });
        }
        bindTapAndSwipe(artStage);
        bindTapAndSwipe(cardEl);

        function onIntroKeyDown(e) {
            if (!document.getElementById('intro-story-overlay') || isClosing) {
                document.removeEventListener('keydown', onIntroKeyDown);
                return;
            }
            if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                goNextSlide();
            } else if (e.key === 'ArrowLeft') {
                e.preventDefault();
                goPrevSlide();
            } else if (e.key === 'Escape') {
                e.preventDefault();
                finishIntroStory();
            }
        }
        document.addEventListener('keydown', onIntroKeyDown);

        renderSlide(0, false);
        return overlay;
    }
    window.openIntroStorySequence = openIntroStorySequence;

    window.ONBOARDING = {
        LEVEL_UNLOCKS: LEVEL_UNLOCKS,
        ensureState: ensureOnboardingState,
        openIntroStorySequence: openIntroStorySequence,
        isLv1TutorialActive: isLv1TutorialActive,
        isLv1HardTutorialActive: isLv1HardTutorialActive,
        isFeatureUnlocked: isFeatureUnlocked,
        isDailyFreeEnergyAvailable: isDailyFreeEnergyAvailable,
        claimDailyFreeEnergy: claimDailyFreeEnergy,
        checkBoardPressureStorageUnlock: checkBoardPressureStorageUnlock,
        applyVisibility: applyProgressiveVisibility,
        clearSpotlight: clearSpotlight,
        showSpotlight: showSpotlight,
        canInteractCell: canInteractCellDuringTutorial,
        getDeterministicTutorialSpawn: getDeterministicTutorialSpawn,
        renderLv1Step: renderLv1TutorialStep,
        onGeneratorSpawned: onGeneratorSpawned,
        onMergePerformed: onMergePerformed,
        onFirstOrderDelivered: onFirstOrderDelivered,
        hasEarnedTableChairTent: hasEarnedTableChairTent,
        checkMyCampReadyGuide: checkMyCampReadyGuide,
        onEnteredMyCamp: onEnteredMyCamp,
        onClosedMyCamp: onClosedMyCamp,
        onPlayerLevelUp: onPlayerLevelUp,
        checkLowEnergyHoneyNudge: checkLowEnergyHoneyNudge,
        showSoftPointer: showSoftPointer,
        clearSoftPointer: clearSoftPointer,
        triggerSoftTutorial: triggerSoftTutorial
    };
})();

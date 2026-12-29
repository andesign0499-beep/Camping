// =============================================================================
// CÔNG CỤ TEST NHANH CHO CAMPING MAHJONG & TRẠI CỦA TÔI
// Kích hoạt bằng cách chạm 5 lần liên tục vào icon Cẩm Nang trong Trại Của Tôi
// =============================================================================

(function () {
    'use strict';

    var autoPlayTimer = null;
    var autoPlayStepTimer = null;
    var isAutoPlaying = false;

    function syncAutoPlayUI() {
        var floatBtn = document.getElementById('dev-floating-btn');
        if (floatBtn) {
            floatBtn.textContent = isAutoPlaying ? 'AUTO ●' : 'TEST';
            floatBtn.style.background = isAutoPlaying
                ? 'linear-gradient(135deg,#e65100,#bf360c)'
                : 'linear-gradient(135deg,#2e7d32,#1b5e20)';
            floatBtn.style.borderColor = isAutoPlaying ? '#ffcc80' : '#a5d6a7';
        }
        var modalBtn = document.getElementById('dev-toggle-autoplay');
        if (modalBtn) {
            modalBtn.textContent = isAutoPlaying ? 'Tự động chơi: ĐANG BẬT (Nhấn để tắt)' : 'Tự động chơi: TẮT';
            modalBtn.style.background = isAutoPlaying ? '#d84315' : '#0288d1';
        }
    }

    function stopAutoPlay(silent) {
        isAutoPlaying = false;
        if (autoPlayTimer) { clearInterval(autoPlayTimer); autoPlayTimer = null; }
        if (autoPlayStepTimer) { clearTimeout(autoPlayStepTimer); autoPlayStepTimer = null; }
        syncAutoPlayUI();
        if (!silent && typeof showToast === 'function') showToast('Đã TẮT tự động chơi!');
    }

    function runAutoPlayTick() {
        if (!isAutoPlaying) return;
        if (document.getElementById('dev-test-modal-overlay')) return;

        // Tự bấm Màn tiếp khi hiện popup qua màn hoặc nút Bắt đầu Chương mới
        var winNextBtn = document.getElementById('btn-mj-win-next');
        if (winNextBtn) {
            winNextBtn.click();
            return;
        }
        var chapterStartBtn = document.getElementById('btn-mj-chapter-start');
        if (chapterStartBtn) {
            chapterStartBtn.click();
            return;
        }
        if (document.getElementById('modal-overlay')) return;
        if (!document.body.classList.contains('is-mahjong-active')) return;
        if (typeof window.MAHJONG === 'undefined') return;

        var st = window.MAHJONG.getState ? window.MAHJONG.getState() : null;
        if (!st || st.tilesLeft <= 0) return;

        var pair = (typeof window.MAHJONG.pickSmartHintPair === 'function')
            ? window.MAHJONG.pickSmartHintPair()
            : null;
        if (!pair && typeof window.MAHJONG.getMatchablePairs === 'function') {
            var list = window.MAHJONG.getMatchablePairs();
            if (list && list.length) pair = list[0];
        }
        if (!pair) {
            if (typeof window.MAHJONG.doShuffle === 'function') window.MAHJONG.doShuffle(true);
            return;
        }
        if (pair[0] && pair[0].el) pair[0].el.click();
        if (autoPlayStepTimer) clearTimeout(autoPlayStepTimer);
        autoPlayStepTimer = setTimeout(function () {
            autoPlayStepTimer = null;
            if (!isAutoPlaying) return;
            if (pair[1] && pair[1].el && pair[1].el.isConnected) pair[1].el.click();
        }, 150);
    }

    function startAutoPlay() {
        if (isAutoPlaying) return;
        isAutoPlaying = true;
        if (!document.body.classList.contains('is-mahjong-active') && typeof closeMyCamp === 'function') {
            closeMyCamp({ instant: true, silent: true });
        }
        syncAutoPlayUI();
        if (autoPlayTimer) clearInterval(autoPlayTimer);
        autoPlayTimer = setInterval(runAutoPlayTick, 460);
        setTimeout(runAutoPlayTick, 160);
        if (typeof showToast === 'function') showToast('Đã BẬT tự động chơi Mahjong!');
    }

    function toggleAutoPlay() {
        if (isAutoPlaying) stopAutoPlay(false);
        else startAutoPlay();
    }

    function jumpToLevel(targetLv) {
        var lv = Math.max(1, parseInt(targetLv, 10) || 1);
        if (typeof SAVE === 'undefined' || !SAVE) return;
        if (!SAVE.mahjong) SAVE.mahjong = { level: 1, highestCleared: 0, boosters: { undo: 3, shuffle: 3, hint: 3 } };
        SAVE.mahjong.level = lv;
        SAVE.mahjong.highestCleared = Math.max(SAVE.mahjong.highestCleared || 0, lv - 1);
        SAVE.playerLevel = Math.max(SAVE.playerLevel || 1, Math.min(30, Math.ceil(lv / 2)));
        SAVE.level = SAVE.playerLevel;
        if (typeof saveGame === 'function') saveGame(true);
        if (typeof window.MAHJONG !== 'undefined' && typeof window.MAHJONG.startLevel === 'function') {
            window.MAHJONG.startLevel(lv, false, { forceNew: true });
        }
        if (typeof updateUIStats === 'function') updateUIStats();
        if (typeof updateStarChestUI === 'function') updateStarChestUI();
        if (typeof showToast === 'function') showToast('Đã nhảy tới Màn ' + lv + '!');
    }

    function addResources(cardAmt, gemAmt) {
        if (typeof SAVE === 'undefined' || !SAVE) return;
        if (cardAmt && typeof window.advanceCampQuestCards === 'function') {
            window.advanceCampQuestCards(cardAmt);
        } else if (cardAmt) {
            SAVE.cards = (SAVE.cards || 0) + cardAmt;
        }
        if (gemAmt) { playerGems = (playerGems || 0) + gemAmt; SAVE.gems = playerGems; }
        if (typeof saveGame === 'function') saveGame(true);
        if (typeof updateUIStats === 'function') updateUIStats();
        if (typeof updateMyCampNotifyBadge === 'function') updateMyCampNotifyBadge();
        if (typeof showToast === 'function') showToast('Đã cộng tài nguyên test!');
    }

    function openDevTestModal() {
        var existing = document.getElementById('dev-test-modal-overlay');
        if (existing) { existing.remove(); return; }

        var overlay = document.createElement('div');
        overlay.id = 'dev-test-modal-overlay';
        overlay.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,0.68);display:flex;align-items:center;justify-content:center;padding:14px;';
        overlay.innerHTML =
            '<div style="width:100%;max-width:340px;background:#fff8eb;border:3px solid #c67d38;border-radius:20px;padding:16px;color:#4f2f16;font-family:Nunito,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,0.45);">' +
                '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">' +
                    '<b style="font-size:16px;">DEV TEST — CAMPING MAHJONG</b>' +
                    '<button id="dev-close-btn" style="border:none;background:#e57373;color:#fff;border-radius:8px;padding:4px 10px;font-weight:800;cursor:pointer;">Đóng</button>' +
                '</div>' +
                '<div style="display:flex;flex-direction:column;gap:8px;">' +
                    '<button id="dev-toggle-autoplay" style="padding:10px;border:none;border-radius:10px;background:' + (isAutoPlaying ? '#d84315' : '#0288d1') + ';color:#fff;font-weight:800;cursor:pointer;">' + (isAutoPlaying ? 'Tự động chơi: ĐANG BẬT (Nhấn để tắt)' : 'Tự động chơi: TẮT') + '</button>' +
                    '<button id="dev-instant-win" style="padding:10px;border:none;border-radius:10px;background:#2e7d32;color:#fff;font-weight:800;cursor:pointer;">Thắng nhanh màn hiện tại</button>' +
                    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">' +
                        '<button class="dev-jump-btn" data-lv="1" style="padding:8px;border:none;border-radius:8px;background:#5c6bc0;color:#fff;font-weight:800;cursor:pointer;">Màn 1</button>' +
                        '<button class="dev-jump-btn" data-lv="11" style="padding:8px;border:none;border-radius:8px;background:#5c6bc0;color:#fff;font-weight:800;cursor:pointer;">Màn 11</button>' +
                        '<button class="dev-jump-btn" data-lv="21" style="padding:8px;border:none;border-radius:8px;background:#5c6bc0;color:#fff;font-weight:800;cursor:pointer;">Màn 21</button>' +
                        '<button class="dev-jump-btn" data-lv="36" style="padding:8px;border:none;border-radius:8px;background:#5c6bc0;color:#fff;font-weight:800;cursor:pointer;">Màn 36</button>' +
                        '<button class="dev-jump-btn" data-lv="51" style="padding:8px;border:none;border-radius:8px;background:#5c6bc0;color:#fff;font-weight:800;cursor:pointer;">Màn 51</button>' +
                        '<button class="dev-jump-btn" data-lv="61" style="padding:8px;border:none;border-radius:8px;background:#5c6bc0;color:#fff;font-weight:800;cursor:pointer;">Màn 61</button>' +
                    '</div>' +
                    '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;">' +
                        '<button id="dev-add-cards-100" style="padding:8px;border:none;border-radius:8px;background:#2e7d32;color:#fff;font-weight:800;cursor:pointer;">+100 Thẻ</button>' +
                        '<button id="dev-add-cards-1000" style="padding:8px;border:none;border-radius:8px;background:#f59e0b;color:#fff;font-weight:800;cursor:pointer;">+1.000 Thẻ</button>' +
                        '<button id="dev-add-gems" style="padding:8px;border:none;border-radius:8px;background:#ec4899;color:#fff;font-weight:800;cursor:pointer;">+50 KC</button>' +
                    '</div>' +
                '</div>' +
            '</div>';
        document.body.appendChild(overlay);

        overlay.querySelector('#dev-close-btn').onclick = function () { overlay.remove(); };
        overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };
        overlay.querySelector('#dev-toggle-autoplay').onclick = function () {
            var turningOn = !isAutoPlaying;
            toggleAutoPlay();
            if (turningOn) overlay.remove();
        };
        overlay.querySelector('#dev-instant-win').onclick = function () {
            overlay.remove();
            if (typeof closeMyCamp === 'function') closeMyCamp();
            if (typeof window.MAHJONG !== 'undefined' && typeof window.MAHJONG.instantWinCurrentLevel === 'function') {
                window.MAHJONG.instantWinCurrentLevel();
            }
        };
        overlay.querySelectorAll('.dev-jump-btn').forEach(function (btn) {
            btn.onclick = function () {
                jumpToLevel(parseInt(btn.getAttribute('data-lv'), 10) || 1);
                overlay.remove();
            };
        });
        overlay.querySelector('#dev-add-cards-100').onclick = function () { addResources(100, 0); };
        overlay.querySelector('#dev-add-cards-1000').onclick = function () { addResources(1000, 0); };
        overlay.querySelector('#dev-add-gems').onclick = function () { addResources(0, 50); };
    }

    function updateDevToolVisibility() {
        var show = !!(typeof SAVE !== 'undefined' && SAVE && SAVE.settings && SAVE.settings.showTestTool);
        var btn = document.getElementById('dev-floating-btn');
        var modal = document.getElementById('dev-test-modal-overlay');
        if (!show) {
            stopAutoPlay(true);
            if (btn) btn.remove();
            if (modal) modal.remove();
        } else if (!btn) {
            btn = document.createElement('button');
            btn.id = 'dev-floating-btn';
            btn.textContent = 'TEST';
            btn.style.cssText = 'position:fixed;bottom:86px;right:12px;z-index:99999;background:linear-gradient(135deg,#2e7d32,#1b5e20);color:#fff;border:2px solid #a5d6a7;border-radius:20px;padding:7px 13px;font-weight:800;font-size:12px;box-shadow:0 4px 14px rgba(0,0,0,0.4);cursor:pointer;font-family:Nunito,sans-serif;';
            btn.onclick = openDevTestModal;
            document.body.appendChild(btn);
            syncAutoPlayUI();
        }
    }

    window.jumpToLevel = jumpToLevel;
    window.addResources = addResources;
    window.openDevTestModal = openDevTestModal;
    window.updateDevToolVisibility = updateDevToolVisibility;
    window.toggleDevAutoPlay = toggleAutoPlay;
    window.stopDevAutoPlay = stopAutoPlay;
    window.setDevToolEnabled = function (enabled) {
        var wasEnabled = !!(typeof SAVE !== 'undefined' && SAVE && SAVE.settings && SAVE.settings.showTestTool);
        if (typeof SAVE !== 'undefined' && SAVE && SAVE.settings) {
            SAVE.settings.showTestTool = !!enabled;
            if (enabled && !wasEnabled) {
                playerGems = (typeof playerGems === 'number' ? playerGems : (SAVE.gems || 0)) + 1000;
                SAVE.gems = playerGems;
            }
            if (typeof saveGame === 'function') saveGame(true);
        }
        if (enabled && !wasEnabled) {
            if (typeof updateUIStats === 'function') updateUIStats();
            if (typeof spawnFlyingCurrency === 'function') {
                spawnFlyingCurrency(document.getElementById('btn-gem-shop') || document.body, 'ruby', 1000);
            }
        }
        updateDevToolVisibility();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateDevToolVisibility);
    } else {
        updateDevToolVisibility();
    }
})();

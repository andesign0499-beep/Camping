// =============================================================================
// CÔNG CỤ TEST NHANH CHO CAMPING MAHJONG & TRẠI CỦA TÔI
// Kích hoạt bằng cách chạm 5 lần liên tục vào icon Cẩm Nang trong Trại Của Tôi
// =============================================================================

(function () {
    'use strict';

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
            window.MAHJONG.startLevel(lv, false);
        }
        if (typeof updateUIStats === 'function') updateUIStats();
        if (typeof updateStarChestUI === 'function') updateStarChestUI();
        if (typeof showToast === 'function') showToast('Đã nhảy tới Màn ' + lv + '!');
    }

    function addResources(coinAmt, gemAmt, honeyTickets) {
        if (typeof SAVE === 'undefined' || !SAVE) return;
        if (coinAmt) {
            playerCoins = (playerCoins || 0) + coinAmt;
            SAVE.coins = playerCoins;
        }
        if (honeyTickets && typeof window.advanceCampQuestCards === 'function') {
            window.advanceCampQuestCards(honeyTickets * 5);
        }
        if (gemAmt) { playerGems = (playerGems || 0) + gemAmt; SAVE.gems = playerGems; }
        if (honeyTickets) {
            if (!SAVE.minigameTickets) SAVE.minigameTickets = { honey: 0, honeyStage: 1, honeyWins: 0 };
            SAVE.minigameTickets.honey = (SAVE.minigameTickets.honey || 0) + honeyTickets;
        }
        if (typeof saveGame === 'function') saveGame(true);
        if (typeof updateUIStats === 'function') updateUIStats();
        if (typeof window.HONEY_MINIGAME !== 'undefined' && typeof window.HONEY_MINIGAME.updateHUD === 'function') {
            window.HONEY_MINIGAME.updateHUD();
        }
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
                        '<button id="dev-add-coins" style="padding:8px;border:none;border-radius:8px;background:#f59e0b;color:#fff;font-weight:800;cursor:pointer;">+5.000 Vàng</button>' +
                        '<button id="dev-add-gems" style="padding:8px;border:none;border-radius:8px;background:#ec4899;color:#fff;font-weight:800;cursor:pointer;">+50 KC</button>' +
                        '<button id="dev-add-honey" style="padding:8px;border:none;border-radius:8px;background:#d97706;color:#fff;font-weight:800;cursor:pointer;">+5 Vé Ong</button>' +
                    '</div>' +
                '</div>' +
            '</div>';
        document.body.appendChild(overlay);

        overlay.querySelector('#dev-close-btn').onclick = function () { overlay.remove(); };
        overlay.onclick = function (e) { if (e.target === overlay) overlay.remove(); };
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
        overlay.querySelector('#dev-add-coins').onclick = function () { addResources(5000, 0, 0); };
        overlay.querySelector('#dev-add-gems').onclick = function () { addResources(0, 50, 0); };
        overlay.querySelector('#dev-add-honey').onclick = function () { addResources(0, 0, 5); };
    }

    function updateDevToolVisibility() {
        var show = !!(typeof SAVE !== 'undefined' && SAVE && SAVE.settings && SAVE.settings.showTestTool);
        var btn = document.getElementById('dev-floating-btn');
        var modal = document.getElementById('dev-test-modal-overlay');
        if (!show) {
            if (btn) btn.remove();
            if (modal) modal.remove();
        } else if (!btn) {
            btn = document.createElement('button');
            btn.id = 'dev-floating-btn';
            btn.textContent = 'TEST';
            btn.style.cssText = 'position:fixed;bottom:86px;right:12px;z-index:99999;background:linear-gradient(135deg,#2e7d32,#1b5e20);color:#fff;border:2px solid #a5d6a7;border-radius:20px;padding:7px 13px;font-weight:800;font-size:12px;box-shadow:0 4px 14px rgba(0,0,0,0.4);cursor:pointer;font-family:Nunito,sans-serif;';
            btn.onclick = openDevTestModal;
            document.body.appendChild(btn);
        }
    }

    window.jumpToLevel = jumpToLevel;
    window.addResources = addResources;
    window.openDevTestModal = openDevTestModal;
    window.updateDevToolVisibility = updateDevToolVisibility;
    window.setDevToolEnabled = function (enabled) {
        if (typeof SAVE !== 'undefined' && SAVE && SAVE.settings) {
            SAVE.settings.showTestTool = !!enabled;
            if (typeof saveGame === 'function') saveGame();
        }
        updateDevToolVisibility();
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateDevToolVisibility);
    } else {
        updateDevToolVisibility();
    }
})();

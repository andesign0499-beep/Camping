// =============================================================================
// MINI-GAME MAP 1: LÉN LẤY MẬT ONG RỪNG (STEALTH HONEY HARVEST — 60FPS CANVAS)
// - Tích lũy Vé Mật Ong (1/5 -> 5/5) khi hoàn thành đơn hàng NPC ngoài bàn chơi
// - Hỗ trợ Chơi Ngay khi đủ 5/5 vé HOẶC Chơi Thử trực tiếp từ popup giới thiệu
// - Điều khiển 1 ngón tay mượt mà (chạm & kéo bất kỳ đâu trên màn hình để lái muỗng mật)
// - Hiệu ứng ong bay sống động trên ảnh 1 frame (nhấp nhô, nghiêng mình, rung cánh, bóng đổ,
//   hạt phấn vàng, ong ngái ngủ Zzz tắt/bật ra-đa, ong đội trưởng quét đèn pha)
// =============================================================================

(function () {
    'use strict';

    var TICKET_TARGET = 5;
    var ASSET_DIR = 'assets/Minigame/matong/';

    // Cấu hình 2 frame vỗ cánh (10 fps) & kích thước 130% cho 3 loại ong
    // nativeFacing: 1 = ảnh gốc quay mặt sang PHẢI, -1 = ảnh gốc quay mặt sang TRÁI
    var BEE_ANIM_FPS = 10;
    var BEE_SPRITE_CONFIG = {
        ong1: {
            frames: [ASSET_DIR + 'ong1_frame1.webp', ASSET_DIR + 'ong1_frame2.webp'],
            nativeFacing: 1,
            drawW: 35,
            drawH: 36,
            bodyRadius: 12
        },
        ong2: {
            frames: [ASSET_DIR + 'ong2_frame1.webp', ASSET_DIR + 'ong2_frame2.webp'],
            nativeFacing: -1,
            drawW: 40,
            drawH: 36,
            bodyRadius: 12.5
        },
        ong3: {
            frames: [ASSET_DIR + 'ong3_frame1.webp', ASSET_DIR + 'ong3_frame2.webp'],
            nativeFacing: 1,
            drawW: 48,
            drawH: 49,
            bodyRadius: 15
        }
    };

    // Cấu hình chú mèo bò đi lấy mật (6 frame bò liên tục, chiều rộng 44px, tỷ lệ gốc 100x151)
    var CAT_DRAW_W = 44;
    var CAT_DRAW_H = 66.44;
    var CAT_WIN_DRAW_W = 56;
    var CAT_WIN_DRAW_H = 58;
    var CAT_MIN_START_SPEED = 42;
    var CAT_MAX_SPEED = 248;
    var CAT_ACCEL = 195;
    var CAT_STRIDE_PX = 14;
    var CAT_CRAWL_FRAMES = [
        ASSET_DIR + 'meo2.webp',
        ASSET_DIR + 'meo3.webp',
        ASSET_DIR + 'meo4.webp',
        ASSET_DIR + 'meo5.webp',
        ASSET_DIR + 'meo6.webp',
        ASSET_DIR + 'meo1.webp'
    ];

    var SCENE_IMAGES_SRC = {
        bg: ASSET_DIR + 'bg_matong.webp',
        branch: ASSET_DIR + 'caylon.webp?v=12.54',
        hive: ASSET_DIR + 'toong.webp',
        bushLeft: ASSET_DIR + 'cauduoi_trai.webp',
        bushRight: ASSET_DIR + 'cayduoi_phai.webp',
        catWin: ASSET_DIR + 'meo_win.webp',
        catLose: ASSET_DIR + 'meo_lose.webp',
        goBtn: ASSET_DIR + 'btn_go.webp',
        bubble: 'assets/images_webp/items/icon_bongbong.webp',
        ticketIcon: ASSET_DIR + 'icon_nhiemvu.webp',
        entryThumb: ASSET_DIR + 'img_ve.webp',
        popupBg: ASSET_DIR + 'popup_bg.webp',
        popupLogo: ASSET_DIR + 'logo_matong.webp',
        ticketStatIcon: ASSET_DIR + 'icon_ve.webp',
        cupIcon: ASSET_DIR + 'icon_cup.webp'
    };

    var imgCache = {};
    var imagesPreloaded = false;

    function loadImg(src) {
        if (imgCache[src]) return imgCache[src];
        var im = new Image();
        im.src = src;
        imgCache[src] = im;
        return im;
    }

    function preloadAllAssets() {
        if (imagesPreloaded) return;
        imagesPreloaded = true;
        Object.keys(SCENE_IMAGES_SRC).forEach(function (k) {
            loadImg(SCENE_IMAGES_SRC[k]);
        });
        Object.keys(BEE_SPRITE_CONFIG).forEach(function (bk) {
            BEE_SPRITE_CONFIG[bk].frames.forEach(loadImg);
        });
        CAT_CRAWL_FRAMES.forEach(loadImg);
    }

    function ensureSaveMinigameState() {
        if (typeof SAVE === 'undefined' || !SAVE) return { honey: 0, honeyStage: 1, honeyWins: 0 };
        if (!SAVE.minigameTickets || typeof SAVE.minigameTickets !== 'object') {
            SAVE.minigameTickets = { honey: 0, honeyStage: 1, honeyWins: 0 };
        }
        if (typeof SAVE.minigameTickets.honey !== 'number' || SAVE.minigameTickets.honey < 0) {
            SAVE.minigameTickets.honey = 0;
        }
        if ((SAVE.playerLevel || 1) < 4 && SAVE.minigameTickets.honey > 0) {
            SAVE.minigameTickets.honey = 0;
        }
        if (typeof SAVE.minigameTickets.honeyStage !== 'number' || SAVE.minigameTickets.honeyStage < 1) {
            SAVE.minigameTickets.honeyStage = 1;
        }
        if (typeof SAVE.minigameTickets.honeyWins !== 'number' || SAVE.minigameTickets.honeyWins < 0) {
            SAVE.minigameTickets.honeyWins = Math.max(0, SAVE.minigameTickets.honeyStage - 1);
        }
        if (typeof SAVE.minigameTickets.honeyBestTimeSec !== 'number' || SAVE.minigameTickets.honeyBestTimeSec <= 0) {
            SAVE.minigameTickets.honeyBestTimeSec = 0;
        }
        return SAVE.minigameTickets;
    }

    function getTicketCount() {
        return ensureSaveMinigameState().honey;
    }

    function updateTicketHUD() {
        var st = ensureSaveMinigameState();
        var lbl = document.getElementById('minigame-ticket-label');
        var btn = document.getElementById('btn-minigame-entry');
        var badge = document.getElementById('minigame-ready-dot');
        var honeyAllowed = (typeof ONBOARDING === 'undefined' || ONBOARDING.isFeatureUnlocked('honey'));
        var ready = honeyAllowed && st.honey >= TICKET_TARGET;
        if (lbl) {
            lbl.textContent = st.honey + '/' + TICKET_TARGET;
        }
        if (btn) {
            btn.style.display = ready ? 'flex' : 'none';
            btn.classList.toggle('is-ready', ready);
            btn.title = 'Đủ ' + st.honey + '/' + TICKET_TARGET + ' vé Mật Ong! Chạm để cùng Golden đi lấy mật ngay!';
        }
        if (badge) {
            badge.style.display = 'none';
        }
    }

    // Hiệu ứng tấm vé mật ong bay từ khay NPC vừa giao về thẳng nút Mini-game góc trái (chỉ hiện nút khi đủ 5 vé)
    function awardTicketFromOrder(sourceEl, count) {
        var amt = (typeof count === 'number' && count > 0) ? count : 1;
        var st = ensureSaveMinigameState();
        var prevTickets = st.honey;
        st.honey += amt;
        if (typeof saveGame === 'function') saveGame();

        var isReadyNow = st.honey >= TICKET_TARGET;
        var crossedTarget = (prevTickets < TICKET_TARGET && isReadyNow);
        var notifyFirstReadyTutorial = function () {
            if (crossedTarget && typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.triggerSoftTutorial === 'function') {
                ONBOARDING.triggerSoftTutorial('honey');
            }
        };

        var targetBtn = document.getElementById('btn-minigame-entry');
        if (!isReadyNow || !sourceEl || !targetBtn || (typeof window !== 'undefined' && window.autoBotRunning)) {
            updateTicketHUD();
            notifyFirstReadyTutorial();
            return;
        }

        // Nếu vừa đạt mốc đủ 5 vé, bật hiển thị nút trước để tấm vé thứ 5 bay thẳng vào icon
        if (crossedTarget) {
            updateTicketHUD();
        }

        var sRect = sourceEl.getBoundingClientRect();
        var tRect = targetBtn.getBoundingClientRect();
        if (!sRect.width || !tRect.width) {
            updateTicketHUD();
            notifyFirstReadyTutorial();
            return;
        }

        var flyer = document.createElement('img');
        flyer.src = SCENE_IMAGES_SRC.ticketIcon;
        flyer.className = 'flying-honey-ticket';
        var startX = sRect.left + sRect.width * 0.72 - 15;
        var startY = sRect.top + 6;
        var endX = tRect.left + tRect.width * 0.5 - 15;
        var endY = tRect.top + tRect.height * 0.5 - 15;
        flyer.style.left = startX + 'px';
        flyer.style.top = startY + 'px';
        document.body.appendChild(flyer);

        var dx = endX - startX;
        var dy = endY - startY;

        if (flyer.animate) {
            var anim = flyer.animate([
                { transform: 'translate3d(0,0,0) scale(0.75) rotate(-12deg)', opacity: 0.95 },
                { transform: 'translate3d(' + (dx * 0.48) + 'px,' + (dy * 0.48 - 34) + 'px,0) scale(1.28) rotate(10deg)', opacity: 1, offset: 0.48 },
                { transform: 'translate3d(' + dx + 'px,' + dy + 'px,0) scale(0.88) rotate(0deg)', opacity: 0.95 }
            ], {
                duration: 560,
                easing: 'cubic-bezier(0.22, 0.88, 0.32, 1.12)'
            });
            anim.onfinish = function () {
                if (flyer.parentNode) flyer.remove();
                updateTicketHUD();
                targetBtn.classList.remove('ticket-hit-bounce');
                void targetBtn.offsetWidth;
                targetBtn.classList.add('ticket-hit-bounce');
                if (st.honey === TICKET_TARGET && typeof showToast === 'function') {
                    showToast('Đủ 5/5 vé Mật Ong! Chạm biểu tượng Tổ Ong để đi lấy mật nhé!');
                }
                notifyFirstReadyTutorial();
            };
        } else {
            setTimeout(function () {
                if (flyer.parentNode) flyer.remove();
                updateTicketHUD();
                notifyFirstReadyTutorial();
            }, 500);
        }
    }

    // Mở popup poster HONEY SNEAK trước khi vào mini-game (nền & logo xuất hiện lần lượt, logo nhún nhảy, 7 chú ong bay quanh tổ & logo)
    function openHoneyIntroModal() {
        preloadAllAssets();
        var st = ensureSaveMinigameState();
        var hasTickets = st.honey >= TICKET_TARGET;
        var winsCount = (typeof st.honeyWins === 'number') ? st.honeyWins : Math.max(0, (st.honeyStage || 1) - 1);

        if (typeof createModal !== 'function') {
            openHoneyMinigame({ useTickets: hasTickets });
            return;
        }

        var html =
            '<div class="honey-poster-card">' +
                '<div class="honey-poster-bg-frame">' +
                    '<img src="' + SCENE_IMAGES_SRC.popupBg + '" class="honey-poster-bg" alt="Honey Sneak">' +
                '</div>' +
                '<img src="' + SCENE_IMAGES_SRC.popupLogo + '" class="honey-poster-logo" alt="Honey Sneak">' +
                '<canvas id="honey-poster-bees-canvas" class="honey-poster-bees-canvas"></canvas>' +
                '<div class="honey-poster-overlay-ui">' +
                    '<button type="button" class="modal-btn gem-btn honey-poster-play-btn" id="btn-honey-poster-play">' +
                        (hasTickets ? 'Chơi ngay' : 'Chơi thử') +
                    '</button>' +
                    '<div class="honey-poster-stats">' +
                        '<div class="honey-poster-stat is-tickets">' +
                            '<span class="honey-poster-stat-lbl">Vé:</span> ' +
                            '<span class="honey-poster-stat-val">' + st.honey + '/' + TICKET_TARGET + '</span>' +
                            '<img src="' + SCENE_IMAGES_SRC.ticketStatIcon + '" class="honey-poster-stat-icon" alt="">' +
                        '</div>' +
                        '<div class="honey-poster-stat is-wins">' +
                            '<span class="honey-poster-stat-lbl">Thắng:</span> ' +
                            '<span class="honey-poster-stat-val">' + winsCount + '</span>' +
                            '<img src="' + SCENE_IMAGES_SRC.cupIcon + '" class="honey-poster-stat-icon" alt="">' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</div>';

        var overlay = createModal(html, 'honey-sneak-poster-modal', '');
        var playBtn = overlay.querySelector('#btn-honey-poster-play');
        var beesCanvas = overlay.querySelector('#honey-poster-bees-canvas');
        var posterRafId = null;

        function stopPosterBees() {
            if (posterRafId) {
                cancelAnimationFrame(posterRafId);
                posterRafId = null;
            }
        }

        if (beesCanvas) {
            var bCtx = beesCanvas.getContext('2d');
            // 7 chú ong thật bay xung quanh tổ mật (4 con) và logo HONEY SNEAK (3 con)
            var posterBees = [
                // 4 con bay quanh Tổ Mật (tâm ~ 0.655 W, 0.305 H)
                { anchor: 'hive', type: 'ong1', cx: 0.655, cy: 0.305, rx: 0.16, ry: 0.055, speed: 1.65,  angle: 0.2, scale: 0.72, phase: 0.3, fig8: false },
                { anchor: 'hive', type: 'ong3', cx: 0.655, cy: 0.315, rx: 0.19, ry: 0.070, speed: -1.35, angle: 2.3, scale: 0.68, phase: 1.4, fig8: true  },
                { anchor: 'hive', type: 'ong1', cx: 0.650, cy: 0.285, rx: 0.13, ry: 0.045, speed: 2.05,  angle: 4.1, scale: 0.64, phase: 2.7, fig8: false },
                { anchor: 'hive', type: 'ong2', cx: 0.665, cy: 0.335, rx: 0.21, ry: 0.060, speed: 1.15,  angle: 5.2, scale: 0.66, phase: 3.9, fig8: true  },
                // 3 con bay quanh Logo HONEY SNEAK (tâm ~ 0.50 W, 0.025 H)
                { anchor: 'logo', type: 'ong1', cx: 0.500, cy: 0.025, rx: 0.30, ry: 0.052, speed: 1.25,  angle: 0.7, scale: 0.74, phase: 1.1, fig8: true  },
                { anchor: 'logo', type: 'ong3', cx: 0.500, cy: 0.040, rx: 0.32, ry: 0.048, speed: -1.10, angle: 3.4, scale: 0.68, phase: 2.2, fig8: false },
                { anchor: 'logo', type: 'ong2', cx: 0.500, cy: 0.015, rx: 0.24, ry: 0.042, speed: 1.50,  angle: 4.9, scale: 0.66, phase: 4.5, fig8: true  }
            ];
            var startTs = performance.now();

            function renderPosterBees(nowTs) {
                if (!document.body.contains(overlay) || !document.body.contains(beesCanvas)) {
                    stopPosterBees();
                    return;
                }
                var cardEl = beesCanvas.parentElement;
                if (cardEl) {
                    var rect = cardEl.getBoundingClientRect();
                    var dpr = Math.min(window.devicePixelRatio || 1, 2);
                    // Canvas mở rộng nhẹ lên trên & 2 bên để ong bay quanh logo không bị cắt mép
                    var padX = 24;
                    var padTop = 68;
                    var padBot = 12;
                    var logW = Math.max(1, rect.width + padX * 2);
                    var logH = Math.max(1, rect.height + padTop + padBot);
                    var targetW = Math.round(logW * dpr);
                    var targetH = Math.round(logH * dpr);
                    if (beesCanvas.width !== targetW || beesCanvas.height !== targetH) {
                        beesCanvas.width = targetW;
                        beesCanvas.height = targetH;
                    }

                    bCtx.save();
                    bCtx.clearRect(0, 0, targetW, targetH);
                    bCtx.scale(dpr, dpr);

                    var t = (nowTs - startTs) / 1000;
                    // Xuất hiện mượt sau khi nền & logo vừa nảy lên
                    var fadeIn = clamp((t - 0.32) / 0.35, 0, 1);
                    if (fadeIn > 0) {
                        bCtx.globalAlpha = fadeIn;
                        var cardW = rect.width;
                        var cardH = rect.height;

                        posterBees.forEach(function (pb) {
                            var ang = pb.angle + t * pb.speed;
                            var ox = pb.cx * cardW + Math.cos(ang) * (pb.rx * cardW) + padX;
                            var sinTerm = pb.fig8 ? Math.sin(ang * 2) : Math.sin(ang);
                            var oy = pb.cy * cardH + sinTerm * (pb.ry * cardH) + padTop;

                            var vx = -Math.sin(ang) * pb.speed * (pb.rx * cardW);
                            var vy = (pb.fig8 ? 2 * Math.cos(ang * 2) : Math.cos(ang)) * pb.speed * (pb.ry * cardH);
                            var facing = (vx >= 0) ? 1 : -1;

                            var cfg = BEE_SPRITE_CONFIG[pb.type] || BEE_SPRITE_CONFIG.ong1;
                            var frameIdx = Math.floor(t * BEE_ANIM_FPS + pb.phase * 2) % cfg.frames.length;
                            var beeIm = loadImg(cfg.frames[frameIdx]);
                            var dw = cfg.drawW * pb.scale;
                            var dh = cfg.drawH * pb.scale;
                            var flipX = (facing === cfg.nativeFacing) ? 1 : -1;
                            var tilt = clamp(vy * 0.0018, -0.22, 0.22) * facing;

                            // Đốm sáng phấn hoa nhỏ phía sau đuôi ong
                            var sparkleAlpha = (0.35 + 0.35 * Math.sin(t * 7 + pb.phase)) * fadeIn;
                            bCtx.fillStyle = 'rgba(255, 241, 118, ' + sparkleAlpha.toFixed(2) + ')';
                            bCtx.beginPath();
                            bCtx.arc(ox - facing * (dw * 0.42), oy + 2, 2.1, 0, Math.PI * 2);
                            bCtx.fill();

                            bCtx.save();
                            bCtx.translate(ox, oy);
                            bCtx.rotate(tilt);
                            bCtx.scale(flipX, 1);
                            if (beeIm && beeIm.complete && beeIm.naturalWidth) {
                                bCtx.drawImage(beeIm, -dw / 2, -dh / 2, dw, dh);
                            }
                            bCtx.restore();
                        });
                    }
                    bCtx.restore();
                }
                posterRafId = requestAnimationFrame(renderPosterBees);
            }
            posterRafId = requestAnimationFrame(renderPosterBees);
        }

        if (playBtn) {
            playBtn.onclick = function (e) {
                if (e) e.stopPropagation();
                stopPosterBees();
                if (typeof playSound === 'function') playSound('click');
                if (typeof closeModal === 'function') closeModal();
                openHoneyMinigame({ useTickets: hasTickets });
            };
        }
    }

    // =========================================================================
    // ENGINE GAMEPLAY 60FPS TRÊN HỆ TỌA ĐỘ CHUẨN 500 x 896 (KHỚP TỶ LỆ 1000x1792)
    // =========================================================================
    var W = 500;
    var H = 896;
    var activeSession = null;

    function clamp(v, min, max) {
        return v < min ? min : (v > max ? max : v);
    }

    function normalizeAngleDiff(a, b) {
        var d = a - b;
        while (d > Math.PI) d -= Math.PI * 2;
        while (d < -Math.PI) d += Math.PI * 2;
        return d;
    }

    function lerpAngle(a, b, t) {
        return a + normalizeAngleDiff(b, a) * t;
    }

    // =========================================================================
    // ĐƯỜNG ĐI ZÍC ZẮC CỐ ĐỊNH BO GÓC 32PX & VỊ TRÍ ĐẶT SẴN CỦA ĐÀN ONG CANH GÁC
    // =========================================================================
    var ZIGZAG_CORNER_RADIUS = 32;
    var ZIGZAG_VERTICES = [
        { x: 250, y: 760 }, // Xuất phát (dưới giữa)
        { x: 438, y: 760 }, // Góc dưới phải
        { x: 438, y: 658 }, // Lên hàng 2 (phải)
        { x: 54,  y: 658 }, // Sang trái hàng 2
        { x: 54,  y: 540 }, // Lên hàng 3 (trái)
        { x: 438, y: 540 }, // Sang phải hàng 3
        { x: 438, y: 418 }, // Lên hàng 4 (phải)
        { x: 54,  y: 418 }, // Sang trái hàng 4
        { x: 54,  y: 304 }, // Lên hàng 5 (trái)
        { x: 434, y: 304 }, // Sang phải hàng 5
        { x: 434, y: 198 }, // Lên sát tổ ong (phải)
        { x: 262, y: 198 }  // Đích: Tổ Ong trên cành cây
    ];

    function buildRoundedZigzagPath(vertices, cornerR) {
        var rawPts = [];
        function pushPt(x, y) {
            if (rawPts.length > 0) {
                var prev = rawPts[rawPts.length - 1];
                if (Math.hypot(x - prev.x, y - prev.y) < 0.25) return;
            }
            rawPts.push({ x: x, y: y });
        }

        function appendLine(x0, y0, x1, y1, stepPx) {
            var d = Math.hypot(x1 - x0, y1 - y0);
            var steps = Math.max(1, Math.ceil(d / stepPx));
            for (var i = 0; i <= steps; i++) {
                var t = i / steps;
                pushPt(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t);
            }
        }

        var curX = vertices[0].x;
        var curY = vertices[0].y;
        pushPt(curX, curY);

        for (var i = 1; i < vertices.length - 1; i++) {
            var pPrev = vertices[i - 1];
            var pCurr = vertices[i];
            var pNext = vertices[i + 1];

            var vInX = pCurr.x - pPrev.x;
            var vInY = pCurr.y - pPrev.y;
            var lenIn = Math.hypot(vInX, vInY) || 1;
            var uInX = vInX / lenIn;
            var uInY = vInY / lenIn;

            var vOutX = pNext.x - pCurr.x;
            var vOutY = pNext.y - pCurr.y;
            var lenOut = Math.hypot(vOutX, vOutY) || 1;
            var uOutX = vOutX / lenOut;
            var uOutY = vOutY / lenOut;

            var r = Math.min(cornerR, lenIn * 0.45, lenOut * 0.45);
            var t1x = pCurr.x - uInX * r;
            var t1y = pCurr.y - uInY * r;
            var t2x = pCurr.x + uOutX * r;
            var t2y = pCurr.y + uOutY * r;

            appendLine(curX, curY, t1x, t1y, 3.5);

            // Tâm cung tròn bo góc 90 độ bán kính r = 32px
            var cx = t1x + uOutX * r;
            var cy = t1y + uOutY * r;
            var a1 = Math.atan2(t1y - cy, t1x - cx);
            var a2 = Math.atan2(t2y - cy, t2x - cx);
            var da = normalizeAngleDiff(a2, a1);
            var arcSteps = 16;
            for (var k = 1; k <= arcSteps; k++) {
                var ang = a1 + da * (k / arcSteps);
                pushPt(cx + Math.cos(ang) * r, cy + Math.sin(ang) * r);
            }
            curX = t2x;
            curY = t2y;
        }

        var pEnd = vertices[vertices.length - 1];
        appendLine(curX, curY, pEnd.x, pEnd.y, 3.5);

        // Tính độ dài cung tích lũy (s) và vector tiếp tuyến đơn vị (tx, ty)
        var samples = [];
        var totalLen = 0;
        for (var si = 0; si < rawPts.length; si++) {
            if (si > 0) {
                totalLen += Math.hypot(rawPts[si].x - rawPts[si - 1].x, rawPts[si].y - rawPts[si - 1].y);
            }
            samples.push({ x: rawPts[si].x, y: rawPts[si].y, s: totalLen, tx: 1, ty: 0 });
        }
        for (var ti = 0; ti < samples.length; ti++) {
            var pA = samples[Math.max(0, ti - 1)];
            var pB = samples[Math.min(samples.length - 1, ti + 1)];
            var dtx = pB.x - pA.x;
            var dty = pB.y - pA.y;
            var dtl = Math.hypot(dtx, dty) || 1;
            samples[ti].tx = dtx / dtl;
            samples[ti].ty = dty / dtl;
        }
        return { samples: samples, totalLen: totalLen };
    }

    var ZIGZAG_PATH = buildRoundedZigzagPath(ZIGZAG_VERTICES, ZIGZAG_CORNER_RADIUS);

    function getPathPointAtDist(dist) {
        var samples = ZIGZAG_PATH.samples;
        var s = clamp(dist, 0, ZIGZAG_PATH.totalLen);
        var lo = 0;
        var hi = samples.length - 1;
        while (lo < hi - 1) {
            var mid = (lo + hi) >> 1;
            if (samples[mid].s <= s) lo = mid;
            else hi = mid;
        }
        var a = samples[lo];
        var b = samples[hi];
        var seg = Math.max(0.0001, b.s - a.s);
        var t = clamp((s - a.s) / seg, 0, 1);
        return {
            x: a.x + (b.x - a.x) * t,
            y: a.y + (b.y - a.y) * t,
            s: s,
            tx: a.tx + (b.tx - a.tx) * t,
            ty: a.ty + (b.ty - a.ty) * t
        };
    }

    function projectMoveOntoZigzagPath(curDist, stepDx, stepDy) {
        var stepMag = Math.hypot(stepDx, stepDy);
        if (stepMag < 0.001) return curDist;
        var curPt = getPathPointAtDist(curDist);
        var targetX = curPt.x + stepDx;
        var targetY = curPt.y + stepDy;
        var searchSpan = Math.max(85, Math.min(160, stepMag * 2.5 + 56));
        var minS = Math.max(0, curDist - searchSpan);
        var maxS = Math.min(ZIGZAG_PATH.totalLen, curDist + searchSpan);
        var samples = ZIGZAG_PATH.samples;

        // Chiếu liên tục xuống từng đoạn thẳng [A, B] thay vì bắt điểm rời rạc -> mịn tuyệt đối từng sub-pixel
        var bestS = curDist;
        var bestD2 = Infinity;
        for (var i = 0; i < samples.length - 1; i++) {
            var a = samples[i];
            var b = samples[i + 1];
            if (b.s < minS) continue;
            if (a.s > maxS) break;
            var abx = b.x - a.x;
            var aby = b.y - a.y;
            var abLen2 = abx * abx + aby * aby;
            var t = abLen2 > 0.000001
                ? clamp(((targetX - a.x) * abx + (targetY - a.y) * aby) / abLen2, 0, 1)
                : 0;
            var px = a.x + abx * t;
            var py = a.y + aby * t;
            var dx = px - targetX;
            var dy = py - targetY;
            var d2 = dx * dx + dy * dy;
            if (d2 < bestD2) {
                bestD2 = d2;
                bestS = a.s + (b.s - a.s) * t;
            }
        }
        return clamp(bestS, 0, ZIGZAG_PATH.totalLen);
    }

    // Kho 14 vị trí ứng viên rải đều 5 tầng bản đồ (mỗi lần vào sẽ xáo trộn, dịch chuyển ngẫu nhiên & đảo hành vi)
    // radarMode: 'spin' (xoay tròn 360°) | 'sweep' (quét qua lại) | 'roam' (bay tự do)
    // canSleep: true -> định kỳ ngủ Zzz (tắt hoàn toàn ra-đa) để người chơi canh chạy qua
    // roamFree: true -> bay tự do khắp bản đồ, luân phiên ngủ Zzz và thức đi tuần
    var GUARD_POST_POOL = [
        // Tầng 1 (dưới - tránh sát điểm xuất phát của mèo 250,760)
        { x: 78,  y: 706, baseLook: -1.35 },
        { x: 416, y: 706, baseLook: -1.85 },
        // Tầng 2 (giữa dưới)
        { x: 112, y: 612, baseLook: 1.30 },
        { x: 248, y: 612, baseLook: -1.40 },
        { x: 414, y: 612, baseLook: 1.85 },
        // Tầng 3 (giữa)
        { x: 82,  y: 494, baseLook: 1.25 },
        { x: 210, y: 494, baseLook: 1.57 },
        { x: 332, y: 494, baseLook: -1.45 },
        { x: 418, y: 494, baseLook: 2.05 },
        // Tầng 4 (giữa trên)
        { x: 82,  y: 372, baseLook: -0.60 },
        { x: 248, y: 372, baseLook: 1.57 },
        { x: 414, y: 372, baseLook: -2.20 },
        // Tầng 5 & đỉnh (sát Tổ Ong)
        { x: 146, y: 258, baseLook: 1.50 },
        { x: 336, y: 254, baseLook: 1.75 },
        { x: 120, y: 158, baseLook: 1.30 },
        { x: 412, y: 152, baseLook: 1.75 }
    ];

    var BEE_TYPES = ['ong1', 'ong2', 'ong3'];
    var GUARD_BOX_HALF = 36; // Khoảng di chuyển 72x72px (±36px quanh tâm canh gác)
    var BEE_STING_SPEED = 580;

    function shuffleArray(arr) {
        var copy = arr.slice();
        for (var i = copy.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    function createStageBees(stageNum, isEasyTutorialRun) {
        var speedMul = isEasyTutorialRun ? 0.62 : (1 + Math.min(0.24, (stageNum - 1) * 0.04));
        var coneHalf = (Math.PI / 7.2) * (isEasyTutorialRun ? 0.72 : 0.85);
        var catStartX = ZIGZAG_VERTICES[0].x;
        var catStartY = ZIGZAG_VERTICES[0].y;

        // Lượt chơi hướng dẫn đầu tiên ở Level 4: chỉ 4 chú ong chậm & ngủ lâu, vẫn random nhẹ vị trí/nhịp ngủ
        if (isEasyTutorialRun) {
            var easyPosts = [
                { x: 78,  y: 706, baseLook: -1.35 },
                { x: 414, y: 612, baseLook: 1.85 },
                { x: 248, y: 372, baseLook: 1.57 },
                { x: 412, y: 152, baseLook: 1.75 }
            ];
            return easyPosts.map(function (gp, idx) {
                var hx = clamp(gp.x + (Math.random() * 2 - 1) * 24, 48, W - 48);
                var hy = clamp(gp.y + (Math.random() * 2 - 1) * 14, 148, 718);
                var initLook = gp.baseLook + (Math.random() * 2 - 1) * 0.35;
                var awakeDur = 1.9 + Math.random() * 0.4;
                var sleepDur = 3.0 + Math.random() * 0.5;
                return {
                    id: idx,
                    homeX: hx,
                    homeY: hy,
                    x: hx,
                    y: hy,
                    wpX: hx,
                    wpY: hy,
                    vx: 0,
                    vy: 0,
                    type: BEE_TYPES[Math.floor(Math.random() * BEE_TYPES.length)],
                    radarMode: 'sweep',
                    spinDir: (Math.random() < 0.5) ? 1 : -1,
                    baseLook: initLook,
                    sweepAmp: 0.95 + Math.random() * 0.2,
                    radarSpeed: (0.88 + Math.random() * 0.16) * speedMul,
                    lookAngle: initLook,
                    facing: (Math.cos(initLook) >= 0) ? 1 : -1,
                    coneLen: Math.round((84 + Math.random() * 6) * 0.75),
                    coneHalfAngle: coneHalf,
                    canSleep: true,
                    roamFree: false,
                    roamSpeed: 64 * speedMul,
                    curveSign: (Math.random() < 0.5) ? 1 : -1,
                    awakeDuration: awakeDur,
                    sleepDuration: sleepDur,
                    sleepCycle: Math.random() * (awakeDur + sleepDur),
                    isSleeping: false,
                    patrolSpeed: 24 + Math.random() * 10,
                    patrolTimer: 0.3 + Math.random() * 0.8,
                    behaviorTimer: 3.5 + Math.random() * 3.0,
                    hoverPauseTimer: 0,
                    phase: Math.random() * Math.PI * 2,
                    alertLevel: 0,
                    aiState: 'guard',
                    zzzParticles: [],
                    zzzSpawnAcc: 0
                };
            });
        }

        // Lượt chơi bình thường: ngẫu nhiên hóa vị trí (có thể lật gương X), loại ong, chế độ ra-đa, bay tự do & nhịp ngủ
        var mirrorX = (Math.random() < 0.5);
        var shuffledPool = shuffleArray(GUARD_POST_POOL);
        var chosenSpots = [];

        for (var pi = 0; pi < shuffledPool.length && chosenSpots.length < 10; pi++) {
            var cand = shuffledPool[pi];
            var baseX = mirrorX ? (W - cand.x) : cand.x;
            var baseLookCand = mirrorX ? (Math.PI - cand.baseLook) : cand.baseLook;
            var jx = clamp(baseX + (Math.random() * 2 - 1) * 32, 46, W - 46);
            var jy = clamp(cand.y + (Math.random() * 2 - 1) * 18, 145, 718);

            // Tránh spawn sát vị trí xuất phát của chú mèo
            if (Math.hypot(jx - catStartX, jy - catStartY) < 130) continue;

            // Tránh chồng chéo quá gần với ong khác
            var tooClose = chosenSpots.some(function (s) {
                return Math.hypot(s.x - jx, s.y - jy) < 76;
            });
            if (tooClose) continue;

            chosenSpots.push({
                x: jx,
                y: jy,
                baseLook: baseLookCand + (Math.random() * 2 - 1) * 0.45
            });
        }

        // Bù đủ 10 chú ong nếu lọc quá chặt
        for (var fi = 0; fi < shuffledPool.length && chosenSpots.length < 10; fi++) {
            var fb = shuffledPool[fi];
            var fbx = clamp((mirrorX ? (W - fb.x) : fb.x) + (Math.random() * 2 - 1) * 18, 46, W - 46);
            var fby = clamp(fb.y + (Math.random() * 2 - 1) * 12, 145, 718);
            if (Math.hypot(fbx - catStartX, fby - catStartY) < 120) continue;
            var dup = chosenSpots.some(function (s) { return Math.hypot(s.x - fbx, s.y - fby) < 48; });
            if (!dup) {
                chosenSpots.push({
                    x: fbx,
                    y: fby,
                    baseLook: (mirrorX ? (Math.PI - fb.baseLook) : fb.baseLook) + (Math.random() * 2 - 1) * 0.45
                });
            }
        }

        // Chọn ngẫu nhiên 2 hoặc 3 chú ong bay tự do (ưu tiên khu vực giữa bản đồ)
        var roamTargetCount = (Math.random() < 0.45) ? 3 : 2;
        var midIndices = [];
        chosenSpots.forEach(function (sp, idx) {
            if (sp.y >= 240 && sp.y <= 640) midIndices.push(idx);
        });
        midIndices = shuffleArray(midIndices);
        var roamSet = {};
        for (var ri = 0; ri < Math.min(roamTargetCount, midIndices.length); ri++) {
            roamSet[midIndices[ri]] = true;
        }

        return chosenSpots.map(function (gp, idx) {
            var isRoam = !!roamSet[idx];
            var radarMode = isRoam ? 'roam' : ((Math.random() < 0.34) ? 'spin' : 'sweep');
            var canSleep = isRoam ? true : (Math.random() < 0.80);
            var awakeDur = 2.1 + Math.random() * 1.3;
            var sleepDur = 1.9 + Math.random() * 1.0;
            var scaledAwake = Math.max(2.0, awakeDur / Math.min(1.18, speedMul));
            var scaledSleep = Math.max(1.7, sleepDur / Math.min(1.12, speedMul));
            var initLook = (radarMode === 'spin' || isRoam)
                ? (Math.random() * Math.PI * 2 - Math.PI)
                : gp.baseLook;

            return {
                id: idx,
                homeX: gp.x,
                homeY: gp.y,
                x: gp.x,
                y: gp.y,
                wpX: gp.x,
                wpY: gp.y,
                vx: 0,
                vy: 0,
                type: BEE_TYPES[Math.floor(Math.random() * BEE_TYPES.length)],
                radarMode: radarMode,
                spinDir: (Math.random() < 0.5) ? 1 : -1,
                baseLook: gp.baseLook,
                sweepAmp: 0.88 + Math.random() * 0.55,
                radarSpeed: (1.14 + Math.random() * 0.38) * speedMul,
                lookAngle: initLook,
                facing: (Math.cos(initLook) >= 0) ? 1 : -1,
                coneLen: Math.round((90 + Math.random() * 14) * 0.75),
                coneHalfAngle: coneHalf,
                canSleep: canSleep,
                roamFree: isRoam,
                roamSpeed: (66 + Math.random() * 26) * speedMul,
                curveSign: (Math.random() < 0.5) ? 1 : -1,
                awakeDuration: scaledAwake,
                sleepDuration: scaledSleep,
                sleepCycle: Math.random() * (scaledAwake + scaledSleep),
                isSleeping: false,
                patrolSpeed: 24 + Math.random() * 18,
                patrolTimer: 0.25 + Math.random() * 1.1,
                behaviorTimer: 3.2 + Math.random() * 3.5,
                hoverPauseTimer: 0,
                phase: Math.random() * Math.PI * 2,
                alertLevel: 0,
                aiState: 'guard', // 'guard' | 'sting' | 'return'
                zzzParticles: [],
                zzzSpawnAcc: 0
            };
        });
    }

    var PATH_REWARD_LEVELS = [2, 4, 6];
    var PATH_REWARD_FRACTIONS = [0.24, 0.54, 0.81];

    function getRewardItemImgSrc(itemId) {
        if (typeof getItemImagePath === 'function') return getItemImagePath(itemId);
        return 'assets/images_webp/items/' + itemId + '.webp';
    }

    function pickHoneyPathRewardIds() {
        var lines = [];
        if (typeof getActiveGeneratorsForOrders === 'function' && typeof GENERATORS !== 'undefined') {
            var activeGens = getActiveGeneratorsForOrders(typeof boardData !== 'undefined' ? boardData : null);
            activeGens.forEach(function (gId) {
                (GENERATORS[gId] || []).forEach(function (dropId) {
                    var ln = String(dropId).split('_lv')[0];
                    if (ln && lines.indexOf(ln) === -1) lines.push(ln);
                });
            });
        }
        if (lines.length === 0) lines = ['ban', 'ghe', 'trai'];

        var pool = lines.slice();
        for (var i = pool.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = pool[i];
            pool[i] = pool[j];
            pool[j] = tmp;
        }
        return PATH_REWARD_LEVELS.map(function (lv, idx) {
            var ln = pool[idx % pool.length] || 'ban';
            return ln + '_lv' + lv;
        });
    }

    function createPathPickups() {
        var ids = pickHoneyPathRewardIds();
        return ids.map(function (itemId, idx) {
            var lv = PATH_REWARD_LEVELS[idx] || 2;
            var dist = ZIGZAG_PATH.totalLen * (PATH_REWARD_FRACTIONS[idx] || 0.5);
            var pt = getPathPointAtDist(dist);
            var imgSrc = getRewardItemImgSrc(itemId);
            loadImg(imgSrc);
            var cleanName = (typeof getItemCleanName === 'function') ? getItemCleanName(itemId) : ('Cấp ' + lv);
            return {
                id: itemId,
                lv: lv,
                name: cleanName,
                imgSrc: imgSrc,
                dist: dist,
                x: pt.x,
                y: pt.y,
                collected: false
            };
        });
    }

    function openHoneyMinigame(opts) {
        opts = opts || {};
        preloadAllAssets();
        closeHoneyMinigame();

        var st = ensureSaveMinigameState();
        var useTickets = !!opts.useTickets && st.honey >= TICKET_TARGET;
        var stageNum = st.honeyStage || 1;
        var isEasyTutorialRun = (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.ensureState === 'function' && !ONBOARDING.ensureState().honeyFirstEasyDone);

        var HONEY_TIME_LIMIT_SEC = 180; // 3 phút đếm ngược

        function formatCountdown(sec) {
            var s = Math.max(0, Math.ceil(sec));
            var mins = Math.floor(s / 60);
            var secs = s % 60;
            return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
        }

        function formatRecordTime(sec) {
            if (!sec || sec <= 0) return '--:--';
            var clamped = Math.max(0, sec);
            var mins = Math.floor(clamped / 60);
            var rem = clamped - mins * 60;
            var secsInt = Math.floor(rem);
            var tenths = Math.floor((rem - secsInt) * 10 + 0.0001);
            if (tenths >= 10) {
                tenths = 0;
                secsInt += 1;
                if (secsInt >= 60) {
                    secsInt = 0;
                    mins += 1;
                }
            }
            return (mins < 10 ? '0' : '') + mins + ':' + (secsInt < 10 ? '0' : '') + secsInt + '.' + tenths;
        }

        var root = document.createElement('div');
        root.id = 'honey-minigame-overlay';
        root.className = 'honey-mg-overlay';
        root.innerHTML =
            '<div class="honey-mg-backdrop"></div>' +
            '<div class="honey-mg-frame" id="honey-mg-frame">' +
                '<canvas id="honey-mg-canvas" class="honey-mg-canvas"></canvas>' +
                '<div class="honey-mg-topbar">' +
                    '<button type="button" class="honey-mg-exit-btn" id="btn-honey-mg-exit" title="Quay lại bàn chơi">✕ Thoát</button>' +
                    '<div class="honey-mg-timer-wrap">' +
                        '<div class="honey-mg-timer-pill" id="honey-mg-timer-pill">' +
                            '<span class="honey-mg-timer-icon" aria-hidden="true">⏱</span>' +
                            '<span id="honey-mg-timer-txt">03:00</span>' +
                        '</div>' +
                        '<div class="honey-mg-best-txt" id="honey-mg-best-txt">Kỷ lục: ' + formatRecordTime(st.honeyBestTimeSec) + '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="honey-mg-guide-banner" id="honey-mg-guide-banner">' +
                    'Nhấn giữ nút Go để mèo bò theo đường zíc zắc — buông tay dừng lại khi ra-đa quét qua!' +
                '</div>' +
                '<button type="button" class="honey-mg-go-btn" id="btn-honey-go" aria-label="Nhấn giữ để mèo chạy">' +
                    '<span class="honey-mg-go-label">Go</span>' +
                '</button>' +
                '<div class="honey-mg-footer-tip">' +
                    (isEasyTutorialRun
                        ? 'Lượt hướng dẫn: Nhấn giữ nút Go cho mèo bò lên Tổ Mật — buông tay để đứng im né ong!'
                        : 'Mẹo: Đứng im để không bị ong đốt') +
                '</div>' +
                '<div class="honey-mg-result-layer" id="honey-mg-result-layer" style="display:none;"></div>' +
            '</div>';

        document.body.appendChild(root);

        var frameEl = root.querySelector('#honey-mg-frame');
        var canvas = root.querySelector('#honey-mg-canvas');
        var ctx = canvas.getContext('2d');
        var guideBannerEl = root.querySelector('#honey-mg-guide-banner');
        var resultLayerEl = root.querySelector('#honey-mg-result-layer');
        var timerPillEl = root.querySelector('#honey-mg-timer-pill');
        var timerTxtEl = root.querySelector('#honey-mg-timer-txt');
        var bestTxtEl = root.querySelector('#honey-mg-best-txt');
        var goBtnEl = root.querySelector('#btn-honey-go');

        var initPathPt = getPathPointAtDist(0);
        var initCatAngle = Math.atan2(initPathPt.ty, initPathPt.tx) + Math.PI / 2;
        var state = {
            status: 'playing', // 'playing' | 'sting_attack' | 'caught_anim' | 'caught_modal' | 'win_anim' | 'win_modal'
            elapsed: 0,
            runElapsed: 0,
            timeRemaining: HONEY_TIME_LIMIT_SEC,
            lastDisplayedSec: HONEY_TIME_LIMIT_SEC,
            lastClearTimeSec: 0,
            isNewRecord: false,
            lastTs: performance.now(),
            rafId: null,
            useTickets: useTickets,
            ticketsConsumed: false,
            reviveUsed: false,
            camouflageTimer: 0,
            shakeTimer: 0,
            shakeMag: 0,
            hasMovedOnce: false,
            goBtnHeld: false,
            goPointerId: null,
            hive: { x: 262, y: 151, hitY: 198, hitR: 32, bounce: 0 },
            pathPickups: createPathPickups(),
            collectedPickups: [],
            pickupsFlushed: false,
            cat: {
                pathDist: 0,
                animDist: 0,
                lastStepFrame: -1,
                speed: 0,
                isMoving: false,
                x: initPathPt.x,
                y: initPathPt.y,
                targetX: initPathPt.x,
                targetY: initPathPt.y,
                angle: initCatAngle,
                hitRadius: 12
            },
            keys: {},
            bees: createStageBees(stageNum, isEasyTutorialRun),
            fireflies: [],
            particles: [],
            floatingTexts: [],
            hiveDrips: [],
            orbitBees: [
                { angle: 0.2, speed: 2.0, rx: 48, ry: 16, yOff: -12, type: 'ong1', phase: 0.1 },
                { angle: 2.4, speed: -1.7, rx: 54, ry: 19, yOff: 6,  type: 'ong1', phase: 1.4 },
                { angle: 4.5, speed: 2.3, rx: 42, ry: 14, yOff: 20, type: 'ong3', phase: 2.7 }
            ],
            caughtByBee: null,
            suspicion: 0
        };

        // Khởi tạo đom đóm / hạt nắng lơ lửng trên đồng cỏ
        for (var fi = 0; fi < 22; fi++) {
            state.fireflies.push({
                x: Math.random() * W,
                y: 210 + Math.random() * (H - 260),
                r: 1.8 + Math.random() * 2.6,
                vx: (Math.random() - 0.5) * 14,
                vy: -6 - Math.random() * 12,
                phase: Math.random() * Math.PI * 2
            });
        }

        function pickGuardWaypoint(bee) {
            if (bee.roamFree) {
                var nx, ny, tries = 0;
                do {
                    nx = 44 + Math.random() * (W - 88);
                    ny = 210 + Math.random() * 520;
                    tries++;
                } while (tries < 6 && Math.hypot(nx - bee.x, ny - bee.y) < 120);
                bee.wpX = nx;
                bee.wpY = ny;
                bee.curveSign = (Math.random() < 0.5) ? 1 : -1;
            } else {
                bee.wpX = bee.homeX + (Math.random() * 2 - 1) * GUARD_BOX_HALF;
                bee.wpY = bee.homeY + (Math.random() * 2 - 1) * GUARD_BOX_HALF;
            }
        }

        // Khởi tạo vị trí canh gác trong ô 40x40px cho từng chú ong
        state.bees.forEach(function (b) {
            b.x = b.homeX;
            b.y = b.homeY;
            pickGuardWaypoint(b);
            b.vx = 0;
            b.vy = 0;
            b.facing = (Math.cos(b.lookAngle) >= 0) ? 1 : -1;
            b.alertLevel = 0;
            b.aiState = 'guard'; // 'guard' | 'sting' | 'return'
            b.zzzParticles = [];
            b.zzzSpawnAcc = 0;
        });

        function resizeCanvas() {
            if (!frameEl || !canvas) return;
            var rect = frameEl.getBoundingClientRect();
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.max(1, Math.round(rect.width * dpr));
            canvas.height = Math.max(1, Math.round(rect.height * dpr));
        }
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        function markFirstMoveAndConsumeTicket() {
            if (!state.hasMovedOnce) {
                state.hasMovedOnce = true;
                if (guideBannerEl) guideBannerEl.classList.add('is-faded');
                if (state.useTickets && !state.ticketsConsumed) {
                    st.honey = Math.max(0, st.honey - TICKET_TARGET);
                    state.ticketsConsumed = true;
                    updateTicketHUD();
                    if (typeof saveGame === 'function') saveGame();
                }
            }
        }

        function releaseGoHold() {
            state.goBtnHeld = false;
            state.goPointerId = null;
            state.cat.speed = 0;
            state.cat.isMoving = false;
            if (goBtnEl) goBtnEl.classList.remove('is-pressed');
        }

        function onGoPointerDown(e) {
            if (state.status !== 'playing') return;
            if (e.button !== undefined && e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            state.goBtnHeld = true;
            state.goPointerId = e.pointerId;
            if (goBtnEl) {
                goBtnEl.classList.add('is-pressed');
                if (goBtnEl.setPointerCapture && e.pointerId !== undefined) {
                    try { goBtnEl.setPointerCapture(e.pointerId); } catch (err) {}
                }
            }
            markFirstMoveAndConsumeTicket();
        }

        function onGoPointerUp(e) {
            if (!state.goBtnHeld) return;
            if (e && e.pointerId !== undefined && state.goPointerId !== null && e.pointerId !== state.goPointerId) return;
            releaseGoHold();
        }

        function onWindowBlur() {
            releaseGoHold();
            state.keys = {};
        }

        function isGoKeyHeld() {
            return !!(state.keys[' '] || state.keys.Spacebar || state.keys.ArrowUp || state.keys.w || state.keys.W);
        }

        function onKeyDown(e) {
            state.keys[e.key] = true;
            if (state.status === 'playing' && isGoKeyHeld()) {
                if (goBtnEl) goBtnEl.classList.add('is-pressed');
                markFirstMoveAndConsumeTicket();
            }
        }
        function onKeyUp(e) {
            state.keys[e.key] = false;
            if (!state.goBtnHeld && !isGoKeyHeld()) {
                if (goBtnEl) goBtnEl.classList.remove('is-pressed');
            }
        }

        if (goBtnEl) {
            goBtnEl.addEventListener('pointerdown', onGoPointerDown, { passive: false });
            goBtnEl.addEventListener('lostpointercapture', releaseGoHold);
            goBtnEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        }
        window.addEventListener('pointerup', onGoPointerUp);
        window.addEventListener('pointercancel', onGoPointerUp);
        window.addEventListener('blur', onWindowBlur);
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('keyup', onKeyUp);

        var exitBtn = root.querySelector('#btn-honey-mg-exit');
        if (exitBtn) {
            exitBtn.onclick = function () {
                if (typeof playSound === 'function') playSound('click');
                closeHoneyMinigame();
            };
        }

        function spawnBurst(x, y, colors, count, speedMax) {
            var n = count || 14;
            var spMax = speedMax || 150;
            for (var i = 0; i < n; i++) {
                var ang = Math.random() * Math.PI * 2;
                var sp = 35 + Math.random() * spMax;
                state.particles.push({
                    x: x,
                    y: y,
                    vx: Math.cos(ang) * sp,
                    vy: Math.sin(ang) * sp - 25,
                    r: 3 + Math.random() * 4.5,
                    life: 0,
                    maxLife: 0.42 + Math.random() * 0.35,
                    color: colors[i % colors.length]
                });
            }
        }

        function spawnFloatingText(x, y, text, color) {
            state.floatingTexts.push({
                x: x,
                y: y,
                text: text,
                color: color || '#fff8e1',
                life: 0,
                maxLife: 0.95
            });
        }

        function getCatHeadPoint() {
            return {
                x: state.cat.x + Math.sin(state.cat.angle) * 8,
                y: state.cat.y - Math.cos(state.cat.angle) * 8
            };
        }

        function triggerStingAttack(bee) {
            if (state.status !== 'playing') return;
            state.status = 'sting_attack';
            releaseGoHold();
            state.caughtByBee = bee;
            bee.aiState = 'sting';
            bee.isSleeping = false;
            bee.alertLevel = 1;
            state.suspicion = 1;
            if (typeof playSound === 'function') playSound('full_board');
            spawnFloatingText(bee.x, bee.y - 34, 'PHÁT HIỆN!', '#ff5252');
        }

        function triggerCaught(bee) {
            if (state.status !== 'playing' && state.status !== 'sting_attack') return;
            state.status = 'caught_anim';
            releaseGoHold();
            state.caughtByBee = bee;
            bee.alertLevel = 1;
            state.shakeTimer = 0.42;
            state.shakeMag = 10;
            if (typeof playSound === 'function') playSound('error');
            var hp = getCatHeadPoint();
            spawnBurst(hp.x, hp.y, ['#ff5252', '#ffab00', '#ffffff'], 22, 185);
            spawnFloatingText(hp.x, hp.y - 34, 'BỊ ONG ĐỐT!', '#ff5252');

            setTimeout(function () {
                if (!activeSession || state.status !== 'caught_anim') return;
                state.status = 'caught_modal';
                showCaughtResultCard();
            }, 580);
        }

        function updateTimerHUD(force) {
            var dispSec = Math.max(0, Math.ceil(state.timeRemaining));
            if (!force && dispSec === state.lastDisplayedSec) return;
            state.lastDisplayedSec = dispSec;
            if (timerTxtEl) {
                timerTxtEl.textContent = formatCountdown(dispSec);
            }
            if (timerPillEl) {
                timerPillEl.classList.toggle('is-urgent', dispSec <= 20);
            }
            if (bestTxtEl) {
                bestTxtEl.textContent = 'Kỷ lục: ' + formatRecordTime(st.honeyBestTimeSec);
            }
        }

        function triggerTimeoutLose() {
            if (state.status !== 'playing') return;
            state.status = 'caught_anim';
            releaseGoHold();
            state.timeRemaining = 0;
            updateTimerHUD(true);
            state.shakeTimer = 0.36;
            state.shakeMag = 7;
            if (typeof playSound === 'function') playSound('error');
            var hp = getCatHeadPoint();
            spawnFloatingText(hp.x, hp.y - 34, 'HẾT GIỜ!', '#ff5252');

            setTimeout(function () {
                if (!activeSession || state.status !== 'caught_anim') return;
                state.status = 'caught_modal';
                showCaughtResultCard('timeout');
            }, 540);
        }

        function triggerWinHarvest() {
            if (state.status !== 'playing') return;
            state.status = 'win_anim';
            releaseGoHold();
            state.hive.bounce = 1;
            if (typeof playSound === 'function') playSound('win');

            var clearSec = Math.max(0.1, Number(state.runElapsed.toFixed(1)));
            state.lastClearTimeSec = clearSec;
            if (!st.honeyBestTimeSec || clearSec < st.honeyBestTimeSec) {
                st.honeyBestTimeSec = clearSec;
                state.isNewRecord = true;
                if (typeof saveGame === 'function') saveGame();
            } else {
                state.isNewRecord = false;
            }
            updateTimerHUD(true);

            // Đưa chú mèo tiến vào chạm Tổ Mật & nổ pháo hoa mật vàng rực rỡ
            state.cat.targetX = state.hive.x;
            state.cat.targetY = state.hive.hitY + 14;
            spawnBurst(state.hive.x, state.hive.hitY + 12, ['#ffd54f', '#ffb300', '#fff9c4', '#ffffff', '#ff8f00'], 36, 230);
            spawnFloatingText(state.hive.x, state.hive.hitY - 30, state.isNewRecord ? 'KỶ LỤC MỚI!' : 'LẤY ĐƯỢC MẬT ONG RỒI!', '#ffd54f');

            setTimeout(function () {
                if (!activeSession || state.status !== 'win_anim') return;
                state.status = 'win_modal';
                showWinResultCard();
            }, 820);
        }

        function buildHoneyKemModalHtml(titleText, innerHtml, extraClass) {
            var ribbonHtml = (typeof buildPopupRibbonHtml === 'function')
                ? buildPopupRibbonHtml(titleText)
                : ('<div class="popup-ribbon"><span>' + titleText + '</span></div>');
            return '<div class="modal-box shop-box kem-wood-modal honey-result-modal-box ' + (extraClass || '') + '">' +
                ribbonHtml +
                '<div class="popup-bg-3slice" aria-hidden="true">' +
                    '<div class="p3-top"></div>' +
                    '<div class="p3-mid"></div>' +
                    '<div class="p3-bot"></div>' +
                '</div>' +
                '<div class="modal-content-wrap">' +
                    '<div class="kw-modal-shell">' + innerHtml + '</div>' +
                '</div>' +
            '</div>';
        }

        function showCaughtResultCard(reason) {
            if (!resultLayerEl) return;
            var isTimeout = (reason === 'timeout');
            var canWatchAd = (typeof simulateWatchAd === 'function');
            var hasReplayTickets = (st.honey >= TICKET_TARGET);

            var reviveBtnHtml = canWatchAd
                ? '<button type="button" class="modal-btn gem-btn honey-lose-revive-btn" id="btn-honey-revive">Xem Ads Để Tiếp Tục</button>'
                : '<button type="button" class="modal-btn disabled-btn honey-lose-revive-btn" id="btn-honey-revive" disabled>Xem Ads Để Tiếp Tục</button>';

            var retryBtnHtml = hasReplayTickets
                ? '<button type="button" class="modal-btn primary honey-lose-half-btn" id="btn-honey-retry">Chơi Lại</button>'
                : '<button type="button" class="modal-btn disabled-btn honey-lose-half-btn" id="btn-honey-retry" disabled>Chơi Lại</button>';

            var quitBtnHtml = '<button type="button" class="modal-btn danger-btn honey-lose-half-btn" id="btn-honey-quit">Thoát</button>';

            resultLayerEl.style.display = 'flex';
            resultLayerEl.innerHTML = buildHoneyKemModalHtml(
                isTimeout ? 'HẾT THỜI GIAN!' : 'BỊ ONG ĐỐT RỒI!',
                '<div class="kw-summary-banner honey-result-info-card is-lose">' +
                    '<img src="' + SCENE_IMAGES_SRC.catLose + '" class="honey-result-cat-img is-lose" alt="Mèo thua cuộc">' +
                    '<div class="honey-result-sub">' +
                        (isTimeout
                            ? 'Đã hết 3 phút rồi! Bạn có thể xem Ads để thêm thời gian đi tiếp hoặc chơi lại nhé!'
                            : 'Ra-đa ong vừa phát hiện chú mèo! Bạn có muốn xem Ads ngụy trang dưới tán lá để đi tiếp ngay tại chỗ không?') +
                    '</div>' +
                '</div>' +
                '<div class="honey-result-actions honey-lose-actions">' +
                    '<div class="honey-lose-row1">' + reviveBtnHtml + '</div>' +
                    '<div class="honey-lose-row2">' +
                        retryBtnHtml +
                        quitBtnHtml +
                    '</div>' +
                '</div>'
            );

            if (typeof enhanceAll3sButtons === 'function') enhanceAll3sButtons(resultLayerEl);

            var revBtn = resultLayerEl.querySelector('#btn-honey-revive');
            if (revBtn && canWatchAd) {
                revBtn.onclick = function () {
                    var adTitle = isTimeout ? 'Thêm 60s Đi Tiếp Lấy Mật' : 'Ngụy Trang Lá Rừng Đi Tiếp (2.8s Bất Tử)';
                    simulateWatchAd(adTitle, function () {
                        if (!activeSession) return;
                        state.reviveUsed = true;
                        state.camouflageTimer = 2.8;
                        if (isTimeout || state.timeRemaining <= 1) {
                            state.timeRemaining = 60;
                            updateTimerHUD(true);
                        }
                        state.suspicion = 0;
                        state.bees.forEach(function (b) {
                            b.alertLevel = 0;
                            b.aiState = 'return';
                        });
                        releaseGoHold();
                        state.caughtByBee = null;
                        resultLayerEl.style.display = 'none';
                        state.status = 'playing';
                        state.lastTs = performance.now();
                        spawnFloatingText(state.cat.x, state.cat.y - 42, isTimeout ? '+60 GIÂY ĐI TIẾP!' : 'NGỤY TRANG 2.8s!', '#69f0ae');
                    });
                };
            }

            var retryBtn = resultLayerEl.querySelector('#btn-honey-retry');
            if (retryBtn && hasReplayTickets) {
                retryBtn.onclick = function () {
                    if (st.honey < TICKET_TARGET) return;
                    if (typeof playSound === 'function') playSound('click');
                    st.honey = Math.max(0, st.honey - TICKET_TARGET);
                    state.useTickets = true;
                    state.ticketsConsumed = true;
                    state.reviveUsed = false;
                    updateTicketHUD();
                    if (typeof saveGame === 'function') saveGame();
                    resetRunInPlace();
                };
            }

            var quitBtn = resultLayerEl.querySelector('#btn-honey-quit');
            if (quitBtn) {
                quitBtn.onclick = function () {
                    if (typeof playSound === 'function') playSound('click');
                    closeHoneyMinigame();
                };
            }
        }

        function flushCollectedPickupsToPouch(showNoticeToast) {
            if (state.pickupsFlushed || !Array.isArray(state.collectedPickups) || state.collectedPickups.length === 0) return 0;
            state.pickupsFlushed = true;
            var added = state.collectedPickups.slice();
            added.forEach(function (itemId) {
                if (typeof enqueueRewardItemToPouch === 'function') {
                    enqueueRewardItemToPouch(itemId);
                } else if (typeof SAVE !== 'undefined' && SAVE) {
                    if (!Array.isArray(SAVE.rewardQueue)) SAVE.rewardQueue = [];
                    SAVE.rewardQueue.push(itemId);
                }
            });
            if (typeof saveGame === 'function') saveGame();
            if (typeof syncPendingGeneratorDock === 'function') syncPendingGeneratorDock();
            if (showNoticeToast && typeof showToast === 'function') {
                showToast('🎁 Đã gửi ' + added.length + ' vật phẩm thưởng vào khay bên trái nút Nhiệm vụ!');
            }
            return added.length;
        }

        function grantHoneyRewards(multiplier) {
            var mul = multiplier || 1;
            var energyGain = (isEasyTutorialRun ? 40 : 35) * mul;
            var goldGain = (isEasyTutorialRun ? 35 : 20) * mul;
            var gemGain = 3 * mul;

            if (isEasyTutorialRun && typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.ensureState === 'function') {
                ONBOARDING.ensureState().honeyFirstEasyDone = true;
            }

            if (typeof playerEnergy !== 'undefined') {
                var eCap = (typeof getEnergyOverflowCap === 'function') ? getEnergyOverflowCap() : 999;
                playerEnergy = Math.min(eCap, playerEnergy + energyGain);
                if (typeof SAVE !== 'undefined' && SAVE) SAVE.energy = playerEnergy;
            }
            if (typeof playerCoins !== 'undefined') {
                playerCoins += goldGain;
                if (typeof SAVE !== 'undefined' && SAVE) SAVE.coins = playerCoins;
            }
            if (typeof playerGems !== 'undefined') {
                playerGems += gemGain;
                if (typeof SAVE !== 'undefined' && SAVE) SAVE.gems = playerGems;
            }

            if (state.useTickets) {
                st.honeyStage = (st.honeyStage || 1) + 1;
                st.honeyWins = (typeof st.honeyWins === 'number' ? st.honeyWins : 0) + 1;
            }
            flushCollectedPickupsToPouch(false);
            if (typeof updateUIStats === 'function') updateUIStats();
            if (typeof saveGame === 'function') saveGame();

            closeHoneyMinigame();
            updateTicketHUD();

            var mgBtn = document.getElementById('btn-minigame-entry');
            var anchorEl = (mgBtn && mgBtn.style.display !== 'none')
                ? mgBtn
                : (document.getElementById('btn-daily-pass') || document.getElementById('grid-board') || document.body);
            if (typeof spawnFlyingCurrency === 'function') {
                spawnFlyingCurrency(anchorEl, 'energy', energyGain);
                spawnFlyingCurrency(anchorEl, 'gold', Math.min(90, goldGain));
                spawnFlyingCurrency(anchorEl, 'ruby', gemGain);
            }
            if (typeof showToast === 'function') {
                showToast('Thu hoạch Mật Ong: +' + energyGain + '⚡, +' + goldGain.toLocaleString('vi-VN') + ' Vàng, +' + gemGain + ' Kim cương!');
            }
        }

        function showWinResultCard() {
            if (!resultLayerEl) return;
            var baseEnergy = isEasyTutorialRun ? 40 : 35;
            var baseGold = isEasyTutorialRun ? 35 : 20;
            var baseGem = 3;

            var pickupRwChips = (state.collectedPickups || []).map(function (pid) {
                var pLv = parseInt(String(pid).split('_lv')[1], 10) || 2;
                return '<div class="honey-win-rw-chip"><img src="' + getRewardItemImgSrc(pid) + '" alt=""><span>Lv.' + pLv + '</span></div>';
            }).join('');

            resultLayerEl.style.display = 'flex';
            resultLayerEl.innerHTML = buildHoneyKemModalHtml(
                'THU HOẠCH MẬT ONG',
                '<div class="kw-summary-banner honey-result-info-card is-win">' +
                    '<img src="' + SCENE_IMAGES_SRC.catWin + '" class="honey-result-cat-img is-win" alt="Mèo lấy được mật">' +
                    '<div class="honey-result-sub">Tuyệt đỉnh! Bạn đã khéo léo vượt qua đội hình đàn ong và lấy trọn mật vàng óng!<br><b>Thời gian: ' + formatRecordTime(state.lastClearTimeSec) + '</b>' + (state.isNewRecord ? ' <span style="color:var(--popup-status-warning-text, #9C5918);font-weight:600;">(Kỷ lục mới!)</span>' : ' • Kỷ lục: ' + formatRecordTime(st.honeyBestTimeSec)) + '</div>' +
                    '<div class="honey-win-rewards">' +
                        '<div class="honey-win-rw-chip"><img src="assets/images_webp/ui/icon_nangluong.webp" alt=""><span>+' + baseEnergy + '</span></div>' +
                        '<div class="honey-win-rw-chip"><img src="assets/images_webp/ui/icon_glod.webp" alt=""><span>+' + baseGold.toLocaleString('vi-VN') + '</span></div>' +
                        '<div class="honey-win-rw-chip"><img src="assets/images_webp/ui/icon_ruby.webp" alt=""><span>+' + baseGem + '</span></div>' +
                        pickupRwChips +
                    '</div>' +
                '</div>' +
                '<div class="honey-result-actions">' +
                    (typeof simulateWatchAd === 'function'
                        ? '<button class="modal-btn gem-btn kw-wide-action-btn" id="btn-honey-claim-x2">Xem Ads Nhận Nhân Đôi (×2)</button>'
                        : '') +
                    '<button class="modal-btn primary kw-wide-action-btn" id="btn-honey-claim-normal">Nhận Thưởng</button>' +
                '</div>',
                'is-win'
            );

            if (typeof enhanceAll3sButtons === 'function') enhanceAll3sButtons(resultLayerEl);

            var btnNormal = resultLayerEl.querySelector('#btn-honey-claim-normal');
            if (btnNormal) {
                btnNormal.onclick = function () {
                    if (typeof playSound === 'function') playSound('win');
                    grantHoneyRewards(1);
                };
            }

            var btnX2 = resultLayerEl.querySelector('#btn-honey-claim-x2');
            if (btnX2) {
                btnX2.onclick = function () {
                    simulateWatchAd('Nhân Đôi Mật Ong Rừng (×2 Toàn Bộ Quà)', function () {
                        if (typeof playSound === 'function') playSound('win');
                        grantHoneyRewards(2);
                    });
                };
            }
        }

        function resetRunInPlace() {
            var startPt = getPathPointAtDist(0);
            releaseGoHold();
            state.status = 'playing';
            state.hasMovedOnce = false;
            state.runElapsed = 0;
            state.timeRemaining = HONEY_TIME_LIMIT_SEC;
            state.isNewRecord = false;
            updateTimerHUD(true);
            state.cat.pathDist = 0;
            state.cat.animDist = 0;
            state.cat.lastStepFrame = -1;
            state.cat.speed = 0;
            state.cat.isMoving = false;
            state.cat.x = startPt.x;
            state.cat.y = startPt.y;
            state.cat.targetX = startPt.x;
            state.cat.targetY = startPt.y;
            state.cat.angle = Math.atan2(startPt.ty, startPt.tx) + Math.PI / 2;
            state.suspicion = 0;
            state.camouflageTimer = 0;
            state.caughtByBee = null;
            state.pathPickups = createPathPickups();
            state.collectedPickups = [];
            state.pickupsFlushed = false;
            state.bees = createStageBees(stageNum, isEasyTutorialRun);
            state.bees.forEach(function (b) {
                b.x = b.homeX;
                b.y = b.homeY;
                pickGuardWaypoint(b);
                b.vx = 0;
                b.vy = 0;
                b.facing = (Math.cos(b.lookAngle) >= 0) ? 1 : -1;
                b.alertLevel = 0;
                b.aiState = 'guard';
                b.zzzParticles = [];
                b.zzzSpawnAcc = 0;
            });
            if (resultLayerEl) resultLayerEl.style.display = 'none';
            state.lastTs = performance.now();
        }

        // =====================================================================
        // CẬP NHẬT VẬT LÝ, TRÍ TUỆ ĐÀN ONG & VA CHẠM MỖI FRAME (60FPS)
        // =====================================================================
        function update(dt) {
            state.elapsed += dt;
            if (state.status === 'playing') {
                state.runElapsed += dt;
                state.timeRemaining = Math.max(0, state.timeRemaining - dt);
                updateTimerHUD(false);
                if (state.timeRemaining <= 0) {
                    triggerTimeoutLose();
                    return;
                }
            }
            if (state.shakeTimer > 0) {
                state.shakeTimer = Math.max(0, state.shakeTimer - dt);
            }
            if (state.hive.bounce > 0) {
                state.hive.bounce = Math.max(0, state.hive.bounce - dt * 2.2);
            }
            if (state.camouflageTimer > 0) {
                state.camouflageTimer = Math.max(0, state.camouflageTimer - dt);
            }

            // Nhấn giữ nút Go (hoặc Space / Mũi tên lên): chú mèo tăng tốc dần tới tốc độ tối đa; buông tay dừng ngay lập tức
            var isCatMoving = false;
            if (state.status === 'playing') {
                var pressingGo = state.goBtnHeld || isGoKeyHeld();
                if (pressingGo) {
                    markFirstMoveAndConsumeTicket();
                    state.cat.speed = Math.min(
                        CAT_MAX_SPEED,
                        Math.max(CAT_MIN_START_SPEED, state.cat.speed) + CAT_ACCEL * dt
                    );
                    var nextDist = Math.min(ZIGZAG_PATH.totalLen, state.cat.pathDist + state.cat.speed * dt);
                    var movedDist = nextDist - state.cat.pathDist;
                    state.cat.pathDist = nextDist;
                    if (movedDist > 0.01) {
                        state.cat.animDist += movedDist;
                        isCatMoving = true;
                        var curStepFrame = Math.floor(state.cat.animDist / CAT_STRIDE_PX);
                        if (curStepFrame !== state.cat.lastStepFrame) {
                            state.cat.lastStepFrame = curStepFrame;
                            if (typeof playSound === 'function') playSound('cat_crawl', curStepFrame % 2);
                        }
                    }
                } else {
                    state.cat.speed = 0;
                }
                state.cat.isMoving = isCatMoving;

                var curPathPt = getPathPointAtDist(state.cat.pathDist);
                state.cat.x = curPathPt.x;
                state.cat.y = curPathPt.y;
                state.cat.targetX = state.cat.x;
                state.cat.targetY = state.cat.y;
                var desiredAngle = Math.atan2(curPathPt.ty, curPathPt.tx) + Math.PI / 2;
                state.cat.angle = lerpAngle(state.cat.angle, desiredAngle, Math.min(1, dt * 22));
            } else {
                state.cat.speed = 0;
                state.cat.isMoving = false;
                if (state.status === 'win_anim' || state.status === 'win_modal') {
                    var toTx = state.cat.targetX - state.cat.x;
                    var toTy = state.cat.targetY - state.cat.y;
                    var toDist = Math.hypot(toTx, toTy);
                    if (toDist > 0.2) {
                        var maxCatStep = 420 * dt;
                        var desiredStep = Math.min(toDist, toDist * Math.min(1, dt * 16), maxCatStep);
                        state.cat.x += (toTx / toDist) * desiredStep;
                        state.cat.y += (toTy / toDist) * desiredStep;
                        state.cat.animDist += desiredStep;
                    }
                }
            }

            // Hạt bụi cỏ nhỏ bay ra sau chân khi chú mèo bò nhanh
            if (state.status === 'playing' && isCatMoving && state.cat.speed > 110 && Math.random() < 0.42) {
                var backX = state.cat.x - Math.sin(state.cat.angle) * 18;
                var backY = state.cat.y + Math.cos(state.cat.angle) * 18;
                state.particles.push({
                    x: backX + (Math.random() - 0.5) * 10,
                    y: backY + (Math.random() - 0.5) * 10,
                    vx: (Math.random() - 0.5) * 18,
                    vy: (Math.random() - 0.5) * 18,
                    r: 2.0 + Math.random() * 2.0,
                    life: 0,
                    maxLife: 0.32,
                    color: '#fff59d'
                });
            }

            // Giọt mật nhỏ tự nhiên rơi từ Tổ Ong
            if (Math.random() < dt * 0.85) {
                state.hiveDrips.push({
                    x: state.hive.x + (Math.random() - 0.5) * 8,
                    y: state.hive.y + 42,
                    vy: 28,
                    life: 0,
                    maxLife: 1.05
                });
            }
            for (var di = state.hiveDrips.length - 1; di >= 0; di--) {
                var dr = state.hiveDrips[di];
                dr.life += dt;
                dr.vy += 155 * dt;
                dr.y += dr.vy * dt;
                if (dr.life >= dr.maxLife) state.hiveDrips.splice(di, 1);
            }

            // Đom đóm đồng cỏ
            state.fireflies.forEach(function (f) {
                f.x += f.vx * dt;
                f.y += f.vy * dt;
                if (f.x < -10) f.x = W + 10;
                if (f.x > W + 10) f.x = -10;
                if (f.y < 190) f.y = H - 70;
            });

            // Ong nhỏ bay vòng quanh Tổ Ong
            state.orbitBees.forEach(function (ob) {
                ob.angle += ob.speed * dt;
            });

            // Hạt nổ & chữ bay
            for (var pi = state.particles.length - 1; pi >= 0; pi--) {
                var p = state.particles[pi];
                p.life += dt;
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += 190 * dt;
                if (p.life >= p.maxLife) state.particles.splice(pi, 1);
            }
            for (var ti = state.floatingTexts.length - 1; ti >= 0; ti--) {
                var ft = state.floatingTexts[ti];
                ft.life += dt;
                ft.y -= 34 * dt;
                if (ft.life >= ft.maxLife) state.floatingTexts.splice(ti, 1);
            }

            // Tọa độ đầu chú mèo đang bò trên đường zíc zắc
            var catHp = getCatHeadPoint();
            var headX = catHp.x;
            var headY = catHp.y;

            // Cập nhật từng chú ong canh gác tại vị trí đặt sẵn (di chuyển trong ô 40x40px, xoay ra-đa hoặc ngủ Zzz)
            for (var bi = 0; bi < state.bees.length; bi++) {
                var b = state.bees[bi];
                var hoverY = Math.sin(state.elapsed * 5.8 + b.phase) * 2.4;

                // 1. Trạng thái bay tới đốt khi ra-đa đã phát hiện cái muỗng
                if (state.status === 'sting_attack' && state.caughtByBee === b) {
                    var sdx = headX - b.x;
                    var sdy = headY - b.y;
                    var sdist = Math.hypot(sdx, sdy);
                    var angToSpoon = Math.atan2(sdy, sdx);
                    b.lookAngle = angToSpoon;
                    b.facing = (Math.cos(angToSpoon) >= 0) ? 1 : -1;
                    if (sdist <= 18) {
                        b.x = headX;
                        b.y = headY;
                        triggerCaught(b);
                        return;
                    }
                    var stepSting = Math.min(sdist, BEE_STING_SPEED * dt);
                    b.vx = (sdx / sdist) * BEE_STING_SPEED;
                    b.vy = (sdy / sdist) * BEE_STING_SPEED;
                    b.x += (sdx / sdist) * stepSting;
                    b.y += (sdy / sdist) * stepSting;
                    if (Math.random() < 0.7) {
                        state.particles.push({
                            x: b.x - b.facing * 10,
                            y: b.y + (Math.random() - 0.5) * 6,
                            vx: -b.vx * 0.14,
                            vy: -b.vy * 0.14,
                            r: 2.2 + Math.random() * 1.8,
                            life: 0,
                            maxLife: 0.26,
                            color: 'rgba(255, 112, 67, 0.92)'
                        });
                    }
                    continue;
                }

                if (state.status === 'caught_anim' && state.caughtByBee === b) {
                    b.x += (headX - b.x) * Math.min(1, dt * 8);
                    b.y += (headY - b.y) * Math.min(1, dt * 8);
                    continue;
                }

                // 2. Quay về ô canh gác 40x40px (sau khi người chơi dùng Ngụy Trang đi tiếp)
                if (b.aiState === 'return') {
                    var rdx = b.homeX - b.x;
                    var rdy = b.homeY - b.y;
                    var rdist = Math.hypot(rdx, rdy);
                    if (rdist <= 10) {
                        b.aiState = 'guard';
                        b.vx = 0;
                        b.vy = 0;
                        pickGuardWaypoint(b);
                    } else {
                        var rSpd = 180;
                        b.vx = (rdx / rdist) * rSpd;
                        b.vy = (rdy / rdist) * rSpd;
                        b.x += b.vx * dt;
                        b.y += b.vy * dt;
                        b.lookAngle = lerpAngle(b.lookAngle, Math.atan2(b.vy, b.vx), Math.min(1, dt * 8));
                        b.facing = (Math.cos(b.lookAngle) >= 0) ? 1 : -1;
                    }
                } else {
                    // 3. Chế độ Canh gác tại vị trí đặt sẵn: cập nhật chu kỳ ngủ Zzz
                    if (b.canSleep) {
                        b.sleepCycle += dt;
                        var totalCyc = b.awakeDuration + b.sleepDuration;
                        b.isSleeping = ((b.sleepCycle % totalCyc) >= b.awakeDuration);
                        if (b.isSleeping) {
                            b.zzzSpawnAcc += dt;
                            if (b.zzzSpawnAcc >= 0.52) {
                                b.zzzSpawnAcc = 0;
                                b.zzzParticles.push({ x: b.x + (b.facing * 8), y: b.y - 14, life: 0, maxLife: 1.05 });
                            }
                        }
                    } else {
                        b.isSleeping = false;
                    }

                    // Đổi nhịp hành vi ngẫu nhiên theo thời gian để đàn ong sinh động, không lặp lại máy móc
                    if (!b.isSleeping) {
                        if (b.hoverPauseTimer > 0) {
                            b.hoverPauseTimer -= dt;
                        } else {
                            b.behaviorTimer -= dt;
                            if (b.behaviorTimer <= 0) {
                                b.behaviorTimer = 3.2 + Math.random() * 3.8;
                                var rollAction = Math.random();
                                if (rollAction < 0.35) {
                                    // Dừng lơ lửng quan sát một nhịp ngắn
                                    b.hoverPauseTimer = 0.55 + Math.random() * 0.65;
                                } else if (rollAction < 0.70) {
                                    // Đổi hướng lượn / hướng xoay ra-đa
                                    if (b.roamFree) {
                                        b.curveSign = -b.curveSign;
                                        b.roamSpeed = clamp((b.roamSpeed || 74) * (0.88 + Math.random() * 0.24), 56, 102);
                                        pickGuardWaypoint(b);
                                    } else {
                                        b.spinDir = -b.spinDir;
                                        b.patrolSpeed = 22 + Math.random() * 20;
                                        pickGuardWaypoint(b);
                                    }
                                } else if (!b.roamFree) {
                                    // Đảo nhẹ giữa quét qua lại và xoay vòng (nếu không phải lượt hướng dẫn dễ)
                                    if (!isEasyTutorialRun && Math.random() < 0.45) {
                                        b.radarMode = (b.radarMode === 'spin') ? 'sweep' : 'spin';
                                        if (b.radarMode === 'sweep') b.baseLook = b.lookAngle;
                                    }
                                }
                            }
                        }
                    }

                    // Di chuyển: ong bay tự do (roamFree) lượn khắp bản đồ, ong canh gác cố định đi trong ô 72x72px
                    if (b.isSleeping || b.hoverPauseTimer > 0) {
                        b.vx *= Math.max(0, 1 - dt * 5.5);
                        b.vy *= Math.max(0, 1 - dt * 5.5);
                        if (b.roamFree) {
                            b.x = clamp(b.x + b.vx * dt, 34, W - 34);
                            b.y = clamp(b.y + b.vy * dt + hoverY * dt * 1.4, 195, 745);
                        } else {
                            b.x = clamp(b.x + b.vx * dt, b.homeX - GUARD_BOX_HALF, b.homeX + GUARD_BOX_HALF);
                            b.y = clamp(b.y + b.vy * dt + hoverY * dt * 1.4, b.homeY - GUARD_BOX_HALF, b.homeY + GUARD_BOX_HALF);
                        }
                        if (!b.isSleeping) {
                            if (b.radarMode === 'spin') {
                                b.lookAngle += b.spinDir * b.radarSpeed * dt;
                            } else if (b.roamFree) {
                                b.lookAngle += Math.sin(state.elapsed * (b.radarSpeed || 1.3) + b.phase) * 0.9 * dt;
                            } else {
                                b.lookAngle = b.baseLook + Math.sin(state.elapsed * b.radarSpeed + b.phase) * b.sweepAmp;
                            }
                            b.facing = (Math.cos(b.lookAngle) >= 0) ? 1 : -1;
                        }
                    } else if (b.roamFree) {
                        b.patrolTimer -= dt;
                        var rToX = b.wpX - b.x;
                        var rToY = b.wpY - b.y;
                        var rWpDist = Math.hypot(rToX, rToY);
                        if (b.patrolTimer <= 0 || rWpDist < 22) {
                            pickGuardWaypoint(b);
                            b.patrolTimer = 2.2 + Math.random() * 2.0;
                            rToX = b.wpX - b.x;
                            rToY = b.wpY - b.y;
                            rWpDist = Math.max(1, Math.hypot(rToX, rToY));
                        }
                        var rnX = rToX / Math.max(1, rWpDist);
                        var rnY = rToY / Math.max(1, rWpDist);
                        var curve = 0.28 * (b.curveSign || 1) * Math.sin(state.elapsed * 2.4 + b.phase);
                        var steerX = rnX - rnY * curve;
                        var steerY = rnY + rnX * curve;
                        var steerLen = Math.max(0.001, Math.hypot(steerX, steerY));
                        var rDesVx = (steerX / steerLen) * (b.roamSpeed || 74);
                        var rDesVy = (steerY / steerLen) * (b.roamSpeed || 74);
                        b.vx += (rDesVx - b.vx) * Math.min(1, dt * 3.4);
                        b.vy += (rDesVy - b.vy) * Math.min(1, dt * 3.4);
                        b.x = clamp(b.x + b.vx * dt, 34, W - 34);
                        b.y = clamp(b.y + b.vy * dt + hoverY * dt * 1.8, 195, 745);

                        var flyAngle = Math.atan2(b.vy, b.vx);
                        var roamLook = flyAngle + Math.sin(state.elapsed * (b.radarSpeed || 1.3) + b.phase) * 0.45;
                        b.lookAngle = lerpAngle(b.lookAngle, roamLook, Math.min(1, dt * 6.5));
                        b.facing = (Math.cos(b.lookAngle) >= 0) ? 1 : -1;
                    } else {
                        b.patrolTimer -= dt;
                        var toWpX = b.wpX - b.x;
                        var toWpY = b.wpY - b.y;
                        var wpDist = Math.hypot(toWpX, toWpY);
                        if (b.patrolTimer <= 0 || wpDist < 4) {
                            pickGuardWaypoint(b);
                            b.patrolTimer = 0.9 + Math.random() * 1.2;
                            toWpX = b.wpX - b.x;
                            toWpY = b.wpY - b.y;
                            wpDist = Math.max(1, Math.hypot(toWpX, toWpY));
                        }
                        var desVx = (toWpX / Math.max(1, wpDist)) * b.patrolSpeed;
                        var desVy = (toWpY / Math.max(1, wpDist)) * b.patrolSpeed;
                        b.vx += (desVx - b.vx) * Math.min(1, dt * 4.2);
                        b.vy += (desVy - b.vy) * Math.min(1, dt * 4.2);
                        b.x = clamp(b.x + b.vx * dt, b.homeX - GUARD_BOX_HALF, b.homeX + GUARD_BOX_HALF);
                        b.y = clamp(b.y + b.vy * dt + hoverY * dt * 1.6, b.homeY - GUARD_BOX_HALF, b.homeY + GUARD_BOX_HALF);

                        // Xoay ra-đa canh gác (xoay tròn 360° hoặc quét qua lại mượt mà)
                        if (b.radarMode === 'spin') {
                            b.lookAngle += b.spinDir * b.radarSpeed * dt;
                        } else {
                            b.lookAngle = b.baseLook + Math.sin(state.elapsed * b.radarSpeed + b.phase) * b.sweepAmp;
                        }
                        b.facing = (Math.cos(b.lookAngle) >= 0) ? 1 : -1;
                    }
                }

                // Cập nhật hạt chữ Zzz bay lên
                for (var zi = b.zzzParticles.length - 1; zi >= 0; zi--) {
                    var zp = b.zzzParticles[zi];
                    zp.life += dt;
                    zp.y -= 20 * dt;
                    zp.x += Math.sin(zp.life * 5) * 7 * dt;
                    if (zp.life >= zp.maxLife) b.zzzParticles.splice(zi, 1);
                }

                // Hạt phấn vàng nhẹ sau đuôi ong khi thức
                if (!b.isSleeping && Math.random() < dt * 3.8) {
                    state.particles.push({
                        x: b.x - b.facing * 12,
                        y: b.y + 3 + (Math.random() - 0.5) * 5,
                        vx: -b.facing * 12,
                        vy: (Math.random() - 0.5) * 10,
                        r: 1.4 + Math.random() * 1.2,
                        life: 0,
                        maxLife: 0.30,
                        color: 'rgba(255, 241, 118, 0.80)'
                    });
                }

                // 4. Kiểm tra ra-đa quét thấy chú mèo ĐANG BÒ DI CHUYỂN -> ong bay tới đốt ngay lập tức! (Buông nút Go đứng im sẽ không bị đốt)
                if (state.status === 'playing' && state.camouflageTimer <= 0 && state.hasMovedOnce && isCatMoving && !b.isSleeping && b.aiState === 'guard') {
                    var eyeX = b.x + b.facing * 8;
                    var eyeY = b.y + 2;
                    var toHeadX = headX - eyeX;
                    var toHeadY = headY - eyeY;
                    var coneDist = Math.hypot(toHeadX, toHeadY);

                    if (coneDist <= b.coneLen + state.cat.hitRadius * 0.45 && coneDist > 2) {
                        var angToHead = Math.atan2(toHeadY, toHeadX);
                        var angDiff = Math.abs(normalizeAngleDiff(angToHead, b.lookAngle));
                        if (angDiff <= b.coneHalfAngle) {
                            triggerStingAttack(b);
                            return;
                        }
                    }
                }

                if (state.status === 'playing') {
                    b.alertLevel = Math.max(0, b.alertLevel - dt * 3.5);
                }
            }

            if (state.status === 'playing') {
                state.suspicion = Math.max(0, state.suspicion - dt * 3);

                // Kiểm tra chú mèo bò qua 3 vật phẩm thưởng (Lv.2, Lv.4, Lv.6) trên đường đi
                for (var pik = 0; pik < state.pathPickups.length; pik++) {
                    var pk = state.pathPickups[pik];
                    if (pk.collected) continue;
                    if (state.cat.pathDist >= pk.dist - 16 || Math.hypot(state.cat.x - pk.x, state.cat.y - pk.y) <= 28) {
                        pk.collected = true;
                        state.collectedPickups.push(pk.id);
                        if (typeof playSound === 'function') playSound('coin');
                        spawnBurst(pk.x, pk.y, ['#ffd54f', '#fff59d', '#ffffff', '#69f0ae'], 14, 130);
                        spawnFloatingText(pk.x, pk.y - 22, '+Lv.' + pk.lv + '!', '#fff59d');
                    }
                }

                // Kiểm tra chú mèo đã bò hết đường zíc zắc / chạm Tổ Mật Ong -> CHIẾN THẮNG!
                var distToHive = Math.hypot(headX - state.hive.x, headY - state.hive.hitY);
                if (state.cat.pathDist >= ZIGZAG_PATH.totalLen - 12 || distToHive <= state.hive.hitR + state.cat.hitRadius) {
                    triggerWinHarvest();
                }
            }
        }

        // =====================================================================
        // RENDER ĐỒ HỌA ĐA LỚP 60FPS
        // =====================================================================
        function render() {
            var cw = canvas.width;
            var ch = canvas.height;
            ctx.save();
            ctx.clearRect(0, 0, cw, ch);

            // 1. NỀN ĐỒNG CỎ (bg_matong.jpg): luôn phủ kín toàn màn hình (cover) theo mọi tỷ lệ
            var bgIm = loadImg(SCENE_IMAGES_SRC.bg);
            if (bgIm && bgIm.complete && bgIm.naturalWidth) {
                var bgScale = Math.max(cw / W, ch / H);
                var bgDrawW = W * bgScale;
                var bgDrawH = H * bgScale;
                var bgX = (cw - bgDrawW) * 0.5;
                var bgY = (ch - bgDrawH) * 0.5;
                ctx.drawImage(bgIm, bgX, bgY, bgDrawW, bgDrawH);
            } else {
                var skyG = ctx.createLinearGradient(0, 0, 0, ch);
                skyG.addColorStop(0, '#b3e5fc');
                skyG.addColorStop(0.28, '#aed581');
                skyG.addColorStop(1, '#558b2f');
                ctx.fillStyle = skyG;
                ctx.fillRect(0, 0, cw, ch);
            }

            // Các đối tượng gameplay giữ nguyên tỷ lệ khung hình đồng nhất (contain 1:1, không bị kéo méo)
            var uScale = Math.min(cw / W, ch / H);
            var offsetX = (cw - W * uScale) * 0.5;
            var offsetY = (ch - H * uScale) * 0.5;
            ctx.translate(offsetX, offsetY);
            ctx.scale(uScale, uScale);

            // Rung màn hình khi bị phát hiện
            if (state.shakeTimer > 0) {
                var sAmt = state.shakeMag * (state.shakeTimer / 0.42);
                ctx.translate((Math.random() - 0.5) * sAmt * 2, (Math.random() - 0.5) * sAmt * 2);
            }

            // Đom đóm nắng vàng lơ lửng
            state.fireflies.forEach(function (f) {
                var alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(state.elapsed * 3.2 + f.phase));
                ctx.fillStyle = 'rgba(255, 245, 157, ' + alpha.toFixed(2) + ')';
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                ctx.fill();
            });

            // 2. CÀNH CÂY LỚN & TỔ ONG MẬT (caylon.png + toong.png)
            var branchIm = loadImg(SCENE_IMAGES_SRC.branch);
            var hiveIm = loadImg(SCENE_IMAGES_SRC.hive);
            var branchSway = Math.sin(state.elapsed * 1.4) * 0.009;

            // Vòng sáng mục tiêu dưới Tổ Ong mời gọi chú mèo bò tới
            var rCatHp = getCatHeadPoint();
            var headX = rCatHp.x;
            var headY = rCatHp.y;
            var distHive = Math.hypot(headX - state.hive.x, headY - state.hive.hitY);
            var hiveGlowBoost = clamp(1 - (distHive - 70) / 220, 0.25, 1);

            ctx.save();
            var hHalo = ctx.createRadialGradient(state.hive.x, state.hive.hitY, 8, state.hive.x, state.hive.hitY, 66);
            hHalo.addColorStop(0, 'rgba(255, 238, 88, ' + (0.45 * hiveGlowBoost).toFixed(2) + ')');
            hHalo.addColorStop(1, 'rgba(255, 193, 7, 0)');
            ctx.fillStyle = hHalo;
            ctx.beginPath();
            ctx.arc(state.hive.x, state.hive.hitY, 66, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Giọt mật nhỏ rơi từ tổ ong
            state.hiveDrips.forEach(function (dr) {
                var a = Math.max(0, 1 - dr.life / dr.maxLife);
                ctx.fillStyle = 'rgba(255, 193, 7, ' + a.toFixed(2) + ')';
                ctx.beginPath();
                ctx.ellipse(dr.x, dr.y, 2.8, 4.2, 0, 0, Math.PI * 2);
                ctx.fill();
            });

            // Tổ ong đung đưa nhẹ dưới cành cây (dịch lên 6px theo cành cây -> y=97 để cuống tổ chạm khít cành)
            if (hiveIm && hiveIm.complete && hiveIm.naturalWidth) {
                ctx.save();
                ctx.translate(state.hive.x, 97);
                var hiveSwing = Math.sin(state.elapsed * 2.1) * 0.038;
                var bounceScale = 1 + Math.sin(state.hive.bounce * Math.PI * 3) * 0.14 * state.hive.bounce;
                ctx.rotate(hiveSwing);
                ctx.scale(bounceScale, 2 - bounceScale * 0.99);
                ctx.drawImage(hiveIm, -38.5, 0, 77, 117);
                ctx.restore();
            }

            // Cành cây lớn phía trên (dịch lên trên 6px -> mép dưới neo tại y=174, giữ tỷ lệ gốc khi tán lá mở rộng lên trên)
            if (branchIm && branchIm.complete && branchIm.naturalWidth) {
                var branchW = 474;
                var branchH = branchW * (branchIm.naturalHeight / branchIm.naturalWidth);
                var branchY = 174 - branchH;
                ctx.save();
                ctx.rotate(branchSway);
                ctx.drawImage(branchIm, -6, branchY, branchW, branchH);
                ctx.restore();
            }

            // 3 chú ong thật (2 frame, 10 fps) bay vòng quanh tổ mật
            state.orbitBees.forEach(function (ob) {
                var ox = state.hive.x + Math.cos(ob.angle) * ob.rx;
                var oy = state.hive.y + ob.yOff + Math.sin(ob.angle * 2) * ob.ry * 0.55;
                var oVx = -Math.sin(ob.angle) * ob.speed;
                var oFacing = (oVx >= 0) ? 1 : -1;
                var oCfg = BEE_SPRITE_CONFIG[ob.type] || BEE_SPRITE_CONFIG.ong1;
                var oFrameIdx = Math.floor(state.elapsed * BEE_ANIM_FPS + (ob.phase || 0) * 2) % oCfg.frames.length;
                var oIm = loadImg(oCfg.frames[oFrameIdx]);
                var oW = Math.round(oCfg.drawW * 0.56);
                var oH = Math.round(oCfg.drawH * 0.56);

                ctx.save();
                ctx.translate(ox, oy);
                var oFlipX = (oFacing === oCfg.nativeFacing) ? 1 : -1;
                ctx.scale(oFlipX, 1);
                if (oIm && oIm.complete && oIm.naturalWidth) {
                    ctx.drawImage(oIm, -oW / 2, -oH / 2, oW, oH);
                }
                ctx.restore();
            });

            // 2.5. VẼ ĐƯỜNG ZÍC ZẮC CỐ ĐỊNH BO GÓC 32PX (NÉT ĐỨT TRẮNG KEM + VỆT VÀNG MẬT ĐÃ ĐI QUA)
            ctx.save();
            function traceRoundedZigzag(c) {
                var pts = ZIGZAG_VERTICES;
                c.beginPath();
                c.moveTo(pts[0].x, pts[0].y);
                for (var vi = 1; vi < pts.length - 1; vi++) {
                    c.arcTo(pts[vi].x, pts[vi].y, pts[vi + 1].x, pts[vi + 1].y, ZIGZAG_CORNER_RADIUS);
                }
                c.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
            }
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            // Đổ bóng mềm nhẹ dưới nét đứt giúp đường đi nổi bật trên nền cỏ
            traceRoundedZigzag(ctx);
            ctx.strokeStyle = 'rgba(38, 72, 20, 0.24)';
            ctx.lineWidth = 7;
            ctx.setLineDash([12, 10]);
            ctx.stroke();

            // Nét đứt chính màu trắng kem
            traceRoundedZigzag(ctx);
            ctx.strokeStyle = 'rgba(255, 253, 240, 0.82)';
            ctx.lineWidth = 3.2;
            ctx.setLineDash([12, 10]);
            ctx.stroke();
            ctx.setLineDash([]);

            // Vệt mật vàng óng theo đoạn đường chú mèo đã bò qua
            if (state.cat.pathDist > 2) {
                var pSamples = ZIGZAG_PATH.samples;
                ctx.beginPath();
                ctx.moveTo(pSamples[0].x, pSamples[0].y);
                for (var psi = 1; psi < pSamples.length; psi++) {
                    if (pSamples[psi].s > state.cat.pathDist) {
                        var tipPt = getPathPointAtDist(state.cat.pathDist);
                        ctx.lineTo(tipPt.x, tipPt.y);
                        break;
                    }
                    ctx.lineTo(pSamples[psi].x, pSamples[psi].y);
                }
                ctx.strokeStyle = 'rgba(255, 213, 79, 0.78)';
                ctx.lineWidth = 4;
                ctx.setLineDash([12, 10]);
                ctx.stroke();
                ctx.setLineDash([]);
            }
            ctx.restore();

            // 2.7. VẼ 3 VẬT PHẨM THƯỞNG CẤP 2, 4, 6 DỌC ĐƯỜNG ĐI
            state.pathPickups.forEach(function (pk, pIdx) {
                if (pk.collected) return;
                var bobY = Math.sin(state.elapsed * 3.4 + pIdx * 1.4) * 3;
                var px = pk.x;
                var py = pk.y + bobY;

                ctx.save();
                ctx.translate(px, py);

                var pkGlow = ctx.createRadialGradient(0, 0, 4, 0, 0, 24);
                pkGlow.addColorStop(0, 'rgba(255, 241, 118, 0.58)');
                pkGlow.addColorStop(1, 'rgba(255, 213, 79, 0)');
                ctx.fillStyle = pkGlow;
                ctx.beginPath();
                ctx.arc(0, 0, 24, 0, Math.PI * 2);
                ctx.fill();

                // Nền màu be ấm chuẩn ô bàn chơi (#EFE1C6), bỏ viền ngoài
                ctx.fillStyle = '#EFE1C6';
                ctx.beginPath();
                ctx.arc(0, 0, 17, 0, Math.PI * 2);
                ctx.fill();

                var pkIm = loadImg(pk.imgSrc);
                if (pkIm && pkIm.complete && pkIm.naturalWidth) {
                    ctx.drawImage(pkIm, -12, -12, 24, 24);
                }

                // Lớp bong bóng phủ phía trên giống vật phẩm bong bóng trong game
                var bblIm = loadImg(SCENE_IMAGES_SRC.bubble);
                if (bblIm && bblIm.complete && bblIm.naturalWidth) {
                    ctx.drawImage(bblIm, -19, -19, 38, 38);
                }

                ctx.fillStyle = '#78350f';
                if (typeof ctx.roundRect === 'function') {
                    ctx.beginPath();
                    ctx.roundRect(-12, 11, 24, 12, 6);
                    ctx.fill();
                } else {
                    ctx.fillRect(-12, 11, 24, 12);
                }
                ctx.font = '800 8.5px "Nunito", sans-serif';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillStyle = '#fffef5';
                ctx.fillText('Lv.' + pk.lv, 0, 17.5);
                ctx.restore();
            });

            // 3. BÓNG ĐỔ DƯỚI BÃI CỎ CHO ĐÀN ONG & CHÚ MÈO
            var isCatWinPose = (state.status === 'win_anim' || state.status === 'win_modal');
            var isCatLosePose = (state.status === 'caught_anim' || state.status === 'caught_modal');
            state.bees.forEach(function (b) {
                ctx.fillStyle = 'rgba(34, 68, 20, 0.17)';
                ctx.beginPath();
                ctx.ellipse(b.x, b.y + 23, 13, 4.4, 0, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.save();
            if (isCatWinPose || isCatLosePose) {
                ctx.fillStyle = 'rgba(34, 68, 20, 0.24)';
                ctx.beginPath();
                ctx.ellipse(state.cat.x, state.cat.y + 25, 19, 6.5, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.translate(state.cat.x, state.cat.y + 3);
                ctx.rotate(state.cat.angle);
                ctx.fillStyle = 'rgba(34, 68, 20, 0.24)';
                ctx.beginPath();
                ctx.ellipse(0, 2, 15.5, 23, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();

            // 4. RA-ĐA QUÉT XOAY CỦA ĐÀN ONG CANH GÁC (TẮT HOÀN TOÀN KHI ONG ĐANG NGỦ Zzz)
            state.bees.forEach(function (b) {
                if (b.isSleeping) return;
                var effLen = b.coneLen;
                var effHalf = b.coneHalfAngle;
                var eyeX = b.x + b.facing * 8;
                var eyeY = b.y + 2;

                ctx.save();
                ctx.translate(eyeX, eyeY);
                ctx.rotate(b.lookAngle);

                var isStinging = (b.aiState === 'sting');
                var alertLv = clamp(b.alertLevel || 0, 0, 1);

                // Vùng quét ra-đa mờ nhẹ (~8%) hòa tự nhiên vào nền cỏ như cũ
                var baseGrad = ctx.createRadialGradient(0, 0, 4, 0, 0, effLen);
                if (isStinging || alertLv > 0.35) {
                    var tintA = Math.min(0.18, 0.09 + alertLv * 0.08);
                    baseGrad.addColorStop(0, 'rgba(255, 138, 101, ' + tintA.toFixed(2) + ')');
                    baseGrad.addColorStop(0.65, 'rgba(255, 224, 178, ' + (tintA * 0.45).toFixed(2) + ')');
                    baseGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
                } else {
                    baseGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
                    baseGrad.addColorStop(0.65, 'rgba(255, 255, 255, 0.03)');
                    baseGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
                }

                ctx.fillStyle = baseGrad;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.arc(0, 0, effLen, -effHalf, effHalf);
                ctx.closePath();
                ctx.fill();

                // Hai tia biên tam giác siêu mảnh mờ (~8%)
                ctx.strokeStyle = isStinging
                    ? 'rgba(255, 171, 145, 0.16)'
                    : 'rgba(255, 255, 255, 0.08)';
                ctx.lineWidth = 1.0;
                ctx.beginPath();
                ctx.moveTo(6, 0);
                ctx.lineTo(Math.cos(-effHalf) * effLen * 0.94, Math.sin(-effHalf) * effLen * 0.94);
                ctx.moveTo(6, 0);
                ctx.lineTo(Math.cos(effHalf) * effLen * 0.94, Math.sin(effHalf) * effLen * 0.94);
                ctx.stroke();

                // Các vòng cung sóng màu trắng mờ nhẹ (~14%) chạy dọc theo nón ra-đa
                var waveCount = 2;
                var waveFreq = isStinging ? 1.25 : 0.72;
                ctx.lineCap = 'round';
                for (var wi = 0; wi < waveCount; wi++) {
                    var tWave = (state.elapsed * waveFreq + b.phase * 0.37 + wi / waveCount) % 1;
                    var waveR = 10 + tWave * (effLen - 10);
                    var fadeEnv = Math.sin(tWave * Math.PI);
                    var alphaMain = fadeEnv * (isStinging ? 0.34 : 0.14);
                    if (alphaMain <= 0.01) continue;

                    var arcHalf = effHalf * (0.86 + tWave * 0.12);
                    var strokeW = 2.0 - tWave * 0.8;

                    ctx.strokeStyle = isStinging
                        ? 'rgba(255, 224, 210, ' + alphaMain.toFixed(2) + ')'
                        : 'rgba(255, 255, 255, ' + alphaMain.toFixed(2) + ')';
                    ctx.lineWidth = strokeW;
                    ctx.beginPath();
                    ctx.arc(0, 0, waveR, -arcHalf, arcHalf);
                    ctx.stroke();
                }

                ctx.restore();
            });

            // 5. VẼ CHÚ MÈO BÒ ĐI LẤY MẬT (thở nhẹ lúc nằm im, lúc chiến thắng meo_win.png và lúc thua cuộc meo_lose.png)
            ctx.save();
            ctx.translate(state.cat.x, state.cat.y);
            if (isCatWinPose || isCatLosePose) {
                var poseImg = loadImg(isCatWinPose ? SCENE_IMAGES_SRC.catWin : SCENE_IMAGES_SRC.catLose);
                var poseBreath = Math.sin(state.elapsed * (isCatWinPose ? 3.6 : 2.9));
                ctx.translate(0, poseBreath * (isCatWinPose ? -1.4 : 1.0));
                ctx.scale(1 + poseBreath * 0.032, 1 - poseBreath * 0.026);
                if (poseImg && poseImg.complete && poseImg.naturalWidth) {
                    ctx.drawImage(poseImg, -CAT_WIN_DRAW_W / 2, -CAT_WIN_DRAW_H / 2, CAT_WIN_DRAW_W, CAT_WIN_DRAW_H);
                }
            } else {
                var catFrameIdx = Math.floor(state.cat.animDist / CAT_STRIDE_PX) % CAT_CRAWL_FRAMES.length;
                var catIm = loadImg(CAT_CRAWL_FRAMES[catFrameIdx]);
                ctx.rotate(state.cat.angle);

                // Thở nhẹ tự nhiên khi chú mèo nằm im chờ né ong
                if (!state.cat.isMoving) {
                    var idleBreath = Math.sin(state.elapsed * 3.1);
                    ctx.scale(1 + idleBreath * 0.028, 1 - idleBreath * 0.022);
                }

                // Hiệu ứng vòm lá ngụy trang nếu vừa hồi sinh bằng Ads
                if (state.camouflageTimer > 0) {
                    var camoPulse = 0.55 + 0.25 * Math.sin(state.elapsed * 10);
                    ctx.fillStyle = 'rgba(105, 240, 174, ' + (camoPulse * 0.35).toFixed(2) + ')';
                    ctx.strokeStyle = 'rgba(185, 246, 202, 0.9)';
                    ctx.lineWidth = 2.5;
                    ctx.beginPath();
                    ctx.arc(0, -2, 32, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                }

                if (catIm && catIm.complete && catIm.naturalWidth) {
                    ctx.drawImage(catIm, -CAT_DRAW_W / 2, -CAT_DRAW_H / 2, CAT_DRAW_W, CAT_DRAW_H);
                }
            }
            ctx.restore();

            // 7. VẼ ĐÀN ONG CANH GÁC (2 FRAME VỖ CÁNH 10 FPS; KHI NGỦ DÙNG SPRITE ONG2 NHẮM MẮT)
            state.bees.forEach(function (b) {
                var effType = b.isSleeping ? 'ong2' : ((b.type === 'ong2') ? 'ong1' : b.type);
                var cfg = BEE_SPRITE_CONFIG[effType] || BEE_SPRITE_CONFIG.ong1;
                var frameIdx = Math.floor(state.elapsed * BEE_ANIM_FPS + b.phase * 2) % cfg.frames.length;
                var beeIm = loadImg(cfg.frames[frameIdx]);

                ctx.save();
                ctx.translate(b.x, b.y);

                // Lật ngang chuẩn xác theo hướng mặt của từng ảnh gốc (ong1 & ong3 gốc quay phải, ong2 gốc quay trái)
                var flipX = (b.facing === cfg.nativeFacing) ? 1 : -1;
                var isStinging = (b.aiState === 'sting');
                var buzzFreq = b.isSleeping ? 9 : (isStinging ? 34 : 18);
                var buzzAmp = b.isSleeping ? 0.012 : (isStinging ? 0.036 : 0.02);
                var sx = flipX * (1 + Math.sin(state.elapsed * buzzFreq + b.phase) * buzzAmp);
                var sy = 1 - Math.sin(state.elapsed * buzzFreq + b.phase) * buzzAmp;
                var bankTilt = clamp((b.vx || 0) * 0.0012, -0.22, 0.22);

                ctx.rotate(bankTilt);
                ctx.scale(sx, sy);

                if (beeIm && beeIm.complete && beeIm.naturalWidth) {
                    ctx.drawImage(beeIm, -cfg.drawW / 2, -cfg.drawH / 2, cfg.drawW, cfg.drawH);
                }
                ctx.restore();

                // Chữ Zzz bay lên cho Ong Đang Ngủ
                b.zzzParticles.forEach(function (zp) {
                    var za = Math.max(0, 1 - zp.life / zp.maxLife);
                    ctx.save();
                    ctx.font = '900 ' + Math.round(11 + zp.life * 6) + 'px "Baloo 2", sans-serif';
                    ctx.fillStyle = 'rgba(255, 255, 255, ' + za.toFixed(2) + ')';
                    ctx.strokeStyle = 'rgba(74, 20, 140, ' + (za * 0.75).toFixed(2) + ')';
                    ctx.lineWidth = 2.4;
                    ctx.strokeText('Z', zp.x, zp.y);
                    ctx.fillText('Z', zp.x, zp.y);
                    ctx.restore();
                });

                // Dấu chấm than (!) đỏ rực khi ong phát hiện và lao tới đốt
                if (b.aiState === 'sting' || b.alertLevel > 0.25) {
                    ctx.save();
                    ctx.font = '900 20px "Baloo 2", sans-serif';
                    ctx.textAlign = 'center';
                    ctx.fillStyle = '#ff3d00';
                    ctx.strokeStyle = '#3e2211';
                    ctx.lineWidth = 3.4;
                    ctx.strokeText('!', b.x, b.y - cfg.drawH * 0.66);
                    ctx.fillText('!', b.x, b.y - cfg.drawH * 0.66);
                    ctx.restore();
                }
            });

            // 8. HẠT PHẤN NỔ & CHỮ THƯỞNG BAY
            state.particles.forEach(function (p) {
                var pa = Math.max(0, 1 - p.life / p.maxLife);
                ctx.globalAlpha = pa;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
                ctx.fill();
            });
            ctx.globalAlpha = 1;

            state.floatingTexts.forEach(function (ft) {
                var fa = Math.max(0, 1 - ft.life / ft.maxLife);
                ctx.save();
                ctx.globalAlpha = fa;
                ctx.font = '800 16px "Baloo 2", "Nunito", sans-serif';
                ctx.textAlign = 'center';
                ctx.strokeStyle = '#3e2211';
                ctx.lineWidth = 4;
                ctx.strokeText(ft.text, ft.x, ft.y);
                ctx.fillStyle = ft.color;
                ctx.fillText(ft.text, ft.x, ft.y);
                ctx.restore();
            });

            // 9. HAI BỤI CÂY TIỀN CẢNH GÓC DƯỚI TRÁI & PHẢI (căn sát mép dưới thực tế của màn hình trên mọi tỷ lệ điện thoại)
            var bLeftIm = loadImg(SCENE_IMAGES_SRC.bushLeft);
            var bRightIm = loadImg(SCENE_IMAGES_SRC.bushRight);
            var screenLeftX = -offsetX / uScale;
            var screenRightX = (cw - offsetX) / uScale;
            var screenBottomY = (ch - offsetY) / uScale;
            if (bLeftIm && bLeftIm.complete && bLeftIm.naturalWidth) {
                ctx.drawImage(bLeftIm, screenLeftX - 6, screenBottomY - 176, 182, 180);
            }
            if (bRightIm && bRightIm.complete && bRightIm.naturalWidth) {
                ctx.drawImage(bRightIm, screenRightX - 180, screenBottomY - 172, 186, 176);
            }

            ctx.restore();
        }

        function loop(now) {
            if (!activeSession || activeSession.root !== root) return;
            var dt = Math.min(0.05, Math.max(0.001, (now - state.lastTs) / 1000));
            state.lastTs = now;
            update(dt);
            render();
            state.rafId = requestAnimationFrame(loop);
        }

        activeSession = {
            root: root,
            cleanup: function () {
                flushCollectedPickupsToPouch(true);
                if (state.rafId) cancelAnimationFrame(state.rafId);
                window.removeEventListener('resize', resizeCanvas);
                window.removeEventListener('pointerup', onGoPointerUp);
                window.removeEventListener('pointercancel', onGoPointerUp);
                window.removeEventListener('blur', onWindowBlur);
                window.removeEventListener('keydown', onKeyDown);
                window.removeEventListener('keyup', onKeyUp);
                if (root && root.parentNode) root.remove();
            }
        };

        state.rafId = requestAnimationFrame(loop);
    }

    function closeHoneyMinigame() {
        if (activeSession) {
            var fn = activeSession.cleanup;
            activeSession = null;
            fn();
        }
        var leftover = document.getElementById('honey-minigame-overlay');
        if (leftover) leftover.remove();
    }

    function bindEntryButton() {
        var btn = document.getElementById('btn-minigame-entry');
        if (btn && !btn._honeyBound) {
            btn._honeyBound = true;
            btn.addEventListener('click', function (e) {
                e.stopPropagation();
                if (document.getElementById('modal-overlay')) return;
                if (typeof playSound === 'function') playSound('click');
                openHoneyIntroModal();
            });
        }
        updateTicketHUD();
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', bindEntryButton);
    } else {
        setTimeout(bindEntryButton, 0);
    }

    window.HONEY_MINIGAME = {
        open: openHoneyMinigame,
        openIntro: openHoneyIntroModal,
        close: closeHoneyMinigame,
        updateHUD: updateTicketHUD,
        awardTicketFromOrder: awardTicketFromOrder,
        getTicketCount: getTicketCount,
        getStats: function () {
            var st = ensureSaveMinigameState();
            return {
                tickets: st.honey || 0,
                target: TICKET_TARGET,
                wins: typeof st.honeyWins === 'number' ? st.honeyWins : Math.max(0, (st.honeyStage || 1) - 1),
                stage: st.honeyStage || 1
            };
        }
    };
})();

// =============================================================================
// HỆ THỐNG CÂU CHUYỆN MỞ ĐẦU (4 TRANH INTRO) & ONBOARDING CHO CAMPING MAHJONG
// - Tự động hiển thị 4 tranh truyện tranh mở đầu (intro1..4.webp) khi người chơi
//   vào game lần đầu (hoặc sau khi Đặt lại dữ liệu).
// - Không khóa cứng giao diện sau khi xem xong truyện.
// =============================================================================

(function () {
    'use strict';

    var INTRO_SLIDES = [
        {
            img: 'assets/images_webp/ui/intro1.webp',
            titleKey: 'intro_slide1_title',
            textKey: 'intro_slide1_text',
            fallbackTitle: 'Khu Trại Trong Mơ',
            fallbackText: 'Giữa đồi thông yên bình, chú chó Golden đã tự tay dựng nên một khu trại ấm áp dưới ánh trăng...',
            storm: false
        },
        {
            img: 'assets/images_webp/ui/intro2.webp',
            titleKey: 'intro_slide2_title',
            textKey: 'intro_slide2_text',
            fallbackTitle: 'Đêm Tiệc Bên Lửa Trại',
            fallbackText: 'Mỗi tối, bạn bè khắp rừng lại ghé chơi, quây quần nướng tiệc và trò chuyện rôm rả bên bếp lửa.',
            storm: false
        },
        {
            img: 'assets/images_webp/ui/intro3.webp',
            titleKey: 'intro_slide3_title',
            textKey: 'intro_slide3_text',
            fallbackTitle: 'Cơn Giông Bất Ngờ!',
            fallbackText: 'Nhưng rồi một đêm giông sét ập tới! Mưa lớn trút xuống khiến buổi tiệc của cả nhóm náo loạn...',
            storm: true
        },
        {
            img: 'assets/images_webp/ui/intro4.webp',
            titleKey: 'intro_slide4_title',
            textKey: 'intro_slide4_text',
            fallbackTitle: 'Dựng Lại Trại Cùng Golden',
            fallbackText: 'Gió lốc cuốn bay cả lều và bàn ghế! Hãy ghép đồ giúp Golden dựng lại khu trại thật đẹp nhé!',
            storm: true
        }
    ];

    function tOr(key, fallback) {
        if (typeof I18N !== 'undefined' && typeof I18N.t === 'function') {
            var val = I18N.t(key);
            if (val && val !== key) return val;
        }
        return fallback;
    }

    function hasProgressedPlayer() {
        if (typeof SAVE === 'undefined' || !SAVE) return false;
        if ((SAVE.playerLevel || 1) >= 2) return true;
        if (SAVE.mahjong && (SAVE.mahjong.highestCleared || 0) >= 1) return true;
        if (Array.isArray(SAVE.campItems) && SAVE.campItems.length > 0) return true;
        return false;
    }

    function ensureState() {
        if (typeof SAVE === 'undefined' || !SAVE) {
            return { introStorySeen: false, lv1Step: 6, honeyFirstEasyDone: false };
        }
        if (!SAVE.onboarding || typeof SAVE.onboarding !== 'object') {
            SAVE.onboarding = {
                introStorySeen: hasProgressedPlayer(),
                lv1Step: 6,
                honeyFirstEasyDone: false
            };
        }
        if (typeof SAVE.onboarding.introStorySeen !== 'boolean') {
            SAVE.onboarding.introStorySeen = hasProgressedPlayer();
        }
        SAVE.onboarding.lv1Step = 6;
        return SAVE.onboarding;
    }

    function showIntroStory(forceReplay, onDone) {
        var st = ensureState();
        if (!forceReplay && st.introStorySeen) {
            if (typeof onDone === 'function') onDone();
            return false;
        }
        if (document.getElementById('intro-story-overlay')) return true;

        // Tải trước cả 4 ảnh truyện tranh để chuyển trang không bị khựng
        INTRO_SLIDES.forEach(function (sl) {
            var im = new Image();
            im.src = sl.img;
        });

        var host = document.getElementById('game-app') || document.body;
        var currentIdx = 0;
        var isClosing = false;

        var bleedHtml = INTRO_SLIDES.map(function (sl, i) {
            return '<img src="' + sl.img + '" class="intro-story-bleed-img' + (i === 0 ? ' is-active' : '') + '" data-idx="' + i + '" alt="">';
        }).join('');

        var slidesHtml = INTRO_SLIDES.map(function (sl, i) {
            return '<div class="intro-story-art-slide' + (i === 0 ? ' is-active' : '') + '" data-idx="' + i + '">' +
                '<img src="' + sl.img + '" class="intro-story-art-img" alt="' + tOr(sl.titleKey, sl.fallbackTitle) + '">' +
            '</div>';
        }).join('');

        var dotsHtml = INTRO_SLIDES.map(function (_, i) {
            return '<button type="button" class="intro-story-dot' + (i === 0 ? ' is-active' : '') + '" data-dot="' + i + '" aria-label="Trang ' + (i + 1) + '"></button>';
        }).join('');

        var overlay = document.createElement('div');
        overlay.id = 'intro-story-overlay';
        overlay.className = 'intro-story-overlay';
        overlay.innerHTML =
            '<div class="intro-story-bleed-wrap" aria-hidden="true">' + bleedHtml + '</div>' +
            '<div class="intro-story-art-stage" id="intro-story-stage">' +
                '<div class="intro-story-art-frame" id="intro-story-frame">' +
                    slidesHtml +
                    '<div class="intro-story-art-vignette" aria-hidden="true"></div>' +
                '</div>' +
            '</div>' +
            '<div class="intro-story-lightning-flash" id="intro-story-flash" aria-hidden="true"></div>' +
            '<div class="intro-story-topbar">' +
                '<div class="intro-story-step-pill">' +
                    '<span>' + tOr('intro_story_badge', 'Câu chuyện mở đầu') + '</span>' +
                    '<span class="intro-story-step-sep">·</span>' +
                    '<span id="intro-story-step-num">1/' + INTRO_SLIDES.length + '</span>' +
                '</div>' +
                '<button type="button" class="intro-story-skip-btn" id="btn-intro-skip">' + tOr('intro_story_skip', 'Bỏ qua ▸') + '</button>' +
            '</div>' +
            '<div class="intro-story-bottom-dock">' +
                '<div class="intro-story-card" id="intro-story-card">' +
                    '<div class="intro-story-text-col">' +
                        '<div class="intro-story-title" id="intro-story-title"></div>' +
                        '<div class="intro-story-caption" id="intro-story-caption"></div>' +
                    '</div>' +
                '</div>' +
                '<div class="intro-story-controls">' +
                    '<div class="intro-story-dots" id="intro-story-dots">' + dotsHtml + '</div>' +
                    '<button type="button" class="btn-3s btn-green size-44 intro-story-next-btn" id="btn-intro-next">' + tOr('intro_story_next', 'Tiếp theo ▸') + '</button>' +
                '</div>' +
            '</div>';

        host.appendChild(overlay);
        if (typeof enhanceAll3sButtons === 'function') {
            enhanceAll3sButtons(overlay);
        }

        var frameEl = overlay.querySelector('#intro-story-frame');
        var flashEl = overlay.querySelector('#intro-story-flash');
        var stepNumEl = overlay.querySelector('#intro-story-step-num');
        var cardEl = overlay.querySelector('#intro-story-card');
        var titleEl = overlay.querySelector('#intro-story-title');
        var captionEl = overlay.querySelector('#intro-story-caption');
        var nextBtn = overlay.querySelector('#btn-intro-next');
        var skipBtn = overlay.querySelector('#btn-intro-skip');
        var stageEl = overlay.querySelector('#intro-story-stage');

        function renderSlide(idx, withEffects) {
            currentIdx = Math.max(0, Math.min(INTRO_SLIDES.length - 1, idx));
            var sl = INTRO_SLIDES[currentIdx];
            var isLast = (currentIdx === INTRO_SLIDES.length - 1);

            overlay.classList.toggle('is-storm-theme', !!sl.storm);
            overlay.classList.toggle('is-last-slide', isLast);

            overlay.querySelectorAll('.intro-story-bleed-img').forEach(function (el, i) {
                el.classList.toggle('is-active', i === currentIdx);
            });
            overlay.querySelectorAll('.intro-story-art-slide').forEach(function (el, i) {
                el.classList.toggle('is-active', i === currentIdx);
            });
            overlay.querySelectorAll('.intro-story-dot').forEach(function (el, i) {
                el.classList.toggle('is-active', i === currentIdx);
                el.classList.toggle('is-passed', i < currentIdx);
            });

            if (stepNumEl) stepNumEl.textContent = (currentIdx + 1) + '/' + INTRO_SLIDES.length;
            if (titleEl) titleEl.textContent = tOr(sl.titleKey, sl.fallbackTitle);
            if (captionEl) captionEl.textContent = tOr(sl.textKey, sl.fallbackText);

            if (cardEl) {
                cardEl.classList.remove('is-text-anim');
                void cardEl.offsetWidth;
                cardEl.classList.add('is-text-anim');
            }

            if (nextBtn) {
                var btnLabel = isLast
                    ? tOr('intro_story_start', 'Giúp Golden ngay!')
                    : tOr('intro_story_next', 'Tiếp theo ▸');
                var txtSpan = nextBtn.querySelector('.btn-3s-text');
                if (txtSpan) txtSpan.textContent = btnLabel;
                else nextBtn.textContent = btnLabel;
            }

            if (withEffects && sl.storm) {
                if (flashEl) {
                    flashEl.classList.remove('is-flashing');
                    void flashEl.offsetWidth;
                    flashEl.classList.add('is-flashing');
                }
                if (frameEl) {
                    frameEl.classList.remove('is-storm-shaking');
                    void frameEl.offsetWidth;
                    frameEl.classList.add('is-storm-shaking');
                }
                if (typeof triggerVibrate === 'function') triggerVibrate(22);
            }
        }

        function finishIntro() {
            if (isClosing) return;
            isClosing = true;
            if (typeof playSound === 'function') playSound('bonus');
            var curSt = ensureState();
            curSt.introStorySeen = true;
            if (typeof saveGame === 'function') saveGame(true);

            overlay.classList.add('is-closing');
            setTimeout(function () {
                if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay);
                if (typeof onDone === 'function') onDone();
            }, 440);
        }

        function goNext() {
            if (isClosing) return;
            if (currentIdx < INTRO_SLIDES.length - 1) {
                if (typeof playSound === 'function') playSound('tap');
                renderSlide(currentIdx + 1, true);
            } else {
                finishIntro();
            }
        }

        if (nextBtn) nextBtn.onclick = function (e) { if (e) e.stopPropagation(); goNext(); };
        if (skipBtn) skipBtn.onclick = function (e) { if (e) e.stopPropagation(); finishIntro(); };
        if (cardEl) cardEl.onclick = function (e) { if (e) e.stopPropagation(); goNext(); };
        if (stageEl) stageEl.onclick = function (e) { if (e) e.stopPropagation(); goNext(); };

        overlay.querySelectorAll('.intro-story-dot').forEach(function (dot) {
            dot.onclick = function (e) {
                if (e) e.stopPropagation();
                var target = parseInt(dot.getAttribute('data-dot'), 10);
                if (!isNaN(target) && target !== currentIdx) {
                    if (typeof playSound === 'function') playSound('tap');
                    renderSlide(target, true);
                }
            };
        });

        // Hỗ trợ vuốt ngang để lật trang truyện trên điện thoại
        var swipeStartX = null;
        overlay.addEventListener('pointerdown', function (e) {
            swipeStartX = e.clientX;
        });
        overlay.addEventListener('pointerup', function (e) {
            if (swipeStartX === null) return;
            var dx = e.clientX - swipeStartX;
            swipeStartX = null;
            if (Math.abs(dx) > 48) {
                if (dx < 0) goNext();
                else if (currentIdx > 0) {
                    if (typeof playSound === 'function') playSound('tap');
                    renderSlide(currentIdx - 1, false);
                }
            }
        });

        renderSlide(0, false);
        return true;
    }

    function applyVisibility() {
        ['btn-daily-pass', 'btn-my-camp', 'btn-mycamp-decor', 'btn-camp', 'btn-book'].forEach(function (id) {
            var el = document.getElementById(id);
            if (el) {
                el.classList.remove('pd-hidden', 'is-pd-locked-preview');
                el.removeAttribute('aria-hidden');
            }
        });
        if (typeof window.HONEY_MINIGAME !== 'undefined' && typeof window.HONEY_MINIGAME.updateHUD === 'function') {
            window.HONEY_MINIGAME.updateHUD();
        }
    }

    window.ONBOARDING = {
        ensureState: ensureState,
        showIntroStory: showIntroStory,
        isFeatureUnlocked: function () { return true; },
        isLv1TutorialActive: function () { return false; },
        isLv1HardTutorialActive: function () { return false; },
        hasEarnedTableChairTent: function () {
            if (typeof SAVE === 'undefined' || !SAVE) return false;
            return (SAVE.mahjong && (SAVE.mahjong.highestCleared || 0) >= 1) ||
                (Array.isArray(SAVE.campItems) && SAVE.campItems.length > 0);
        },
        isDailyFreeEnergyAvailable: function () { return false; },
        claimDailyFreeEnergy: function () { return false; },
        applyVisibility: applyVisibility,
        clearSpotlight: function () {},
        clearSoftPointer: function () {},
        triggerSoftTutorial: function () {},
        onEnteredMyCamp: function (opts) {
            applyVisibility();
            if (opts && opts.isInitialBoot) {
                showIntroStory(false);
            }
        },
        onClosedMyCamp: function () {},
        onPlayerLevelUp: function () { applyVisibility(); }
    };
})();

// ==========================================
// BOARD UI & INTERACTION CONTROLLER
// Sử dụng dữ liệu từ js/data.js, luật chơi từ js/engine.js,
// lưu trữ từ js/progress.js và hệ thống modal từ js/camp.js
// ==========================================

var boardElement = document.getElementById('grid-board');

var currentLevel = 1;
var currentLevelCfg = null;
var boardData = [];
var currentOrders = [];
var selectedIndex = null;
var levelClicks = 0;
var levelUnwantedClicks = 0; // Số lượt nguồn phát rơi lệch sang nhánh không cần thiết (được miễn trừ khi tính Sao)
var isAutoEnabled = false; // AUTO chỉ là chế độ debug, mặc định tắt
var levelWon = false;

// Mô hình B: Bàn cờ duy nhất liên tục (Continuous Board), không bao giờ ngắt quãng hay khóa máy phát
function isLevelCompleted() {
    return false;
}

// Thông báo nhắc nhở nhẹ nhàng khi người chơi vẫn bấm vào thùng sinh đồ sau khi đã xong nhiệm vụ
var lastCompletedGenBadgeTs = 0;
function notifyLevelDoneOnGenerator(cellElement) {
    var now = Date.now();
    if (now - lastCompletedGenBadgeTs > 700) {
        lastCompletedGenBadgeTs = now;
        if (cellElement && typeof showFloatingBadge === 'function') {
            showFloatingBadge(cellElement, 'Đã hoàn thành nhiệm vụ!', '#2e7d32');
            var img = cellElement.querySelector('.item-img');
            if (img && typeof safeAnimate === 'function') {
                safeAnimate(img, [
                    { transform: 'scale(1)' },
                    { transform: 'scale(1.15)' },
                    { transform: 'scale(1)' }
                ], { duration: 220, easing: 'ease-out' });
            }
        }
    }
}

// Lập tức đánh dấu toàn bộ nguồn phát đồ trên bàn cờ chuyển sang trạng thái đã hoàn thành (ngừng nhấp nháy, giảm sáng nhẹ)
function markGeneratorsCompleted() {
    if (!boardElement || !boardData) return;
    boardData.forEach(function (c, idx) {
        if (c && c.id && !c.isRock && GENERATORS[c.id]) {
            var cell = boardElement.children[idx];
            if (cell) {
                cell.classList.add('generator-done');
                var badge = cell.querySelector('.generator-energy-badge');
                if (badge) {
                    badge.style.opacity = '0.25';
                    badge.style.animation = 'none';
                }
            }
        }
    });
}
var levelBudget = 0; // Ngân sách năng lượng chuẩn của màn: chỉ dùng để tính sao
var isReplayLevel = false; // Màn đã từng thắng -> chơi lại không nhận Vàng/Kim cương
var regenSecLeft = ENERGY_REGEN_SEC;

// Năng lượng dùng chung giữa các màn, lưu trong SAVE (không nạp đầy khi vào màn mới)
var playerEnergy = SAVE.energy;
var playerCoins = SAVE.coins;
var playerGems = SAVE.gems;

var energyUI = document.getElementById('energy-val');
var energyTimerUI = document.getElementById('energy-timer');
var coinUI = document.getElementById('coin-val');
var gemUI = document.getElementById('gem-val');
var currentLvBadgeUI = document.getElementById('current-lv-badge');
var btnSell = document.getElementById('btn-sell');
var sellPriceUI = document.getElementById('sell-price');
var sellBtnTextUI = document.getElementById('sell-btn-text');
var bookBadgeUI = document.getElementById('book-badge');

var levelSelect = document.getElementById('level-select');
var btnPrevLv = document.getElementById('btn-prev-lv');
var btnNextLv = document.getElementById('btn-next-lv');
var btnResetLv = document.getElementById('btn-reset-lv');
var btnRefillEnergy = document.getElementById('btn-refill-energy');
var btnToggleAuto = document.getElementById('btn-toggle-auto');
var ordersContainer = document.getElementById('orders-container');
var webCountUI = document.getElementById('web-count');
var levelStatusMsg = document.getElementById('level-status-msg');

// Bộ đếm gợi ý nước đi tự động sau 10 giây không thao tác (tránh làm phiền người chơi)
var hintTimer = null;
var HINT_DELAY_MS = 10000;

// ==========================================
// ==========================================
// HỆ THỐNG ÂM THANH CRYSTAL DOPAMINE BRIGHT MERGE-2 (CELESTA + BUBBLE-POP QUÃNG SÁNG C5-C7 + THƯ VIỆN MẪU .WAV & ZZFX)
// ==========================================
var audioCtx = null;
var masterBrightFilter = null;
var mergeComboStep = 0;
var mergeComboCount = 0;
var lastMergeAudioTs = 0;
var bgmGainNode = null;
var bgmOsc1 = null;
var bgmOsc2 = null;
var bgmTimer = null;
var isBgmPlaying = false;
var CUSTOM_SFX_STORAGE_KEY = 'MERGE_CAMPING_CUSTOM_SFX_V1';
var sampleBufferCache = {};

// Thang âm Đô Trưởng Quãng Sáng (Lv.1 -> Lv.7 leo từ C5 -> B5; từ Lv.8 vòng lại C5 -> G5 êm ái, không bị quá chói ở các cấp cuối)
var MERGE_SCALE_NOTES = [
    523.25, // 1: C5
    587.33, // 2: D5
    659.25, // 3: E5
    698.46, // 4: F5
    783.99, // 5: G5
    880.00, // 6: A5
    987.77, // 7: B5
    523.25, // 8: C5 (Vòng lại từ cấp 8 về lại âm C5)
    587.33, // 9: D5
    659.25, // 10: E5
    698.46, // 11: F5
    783.99  // 12: G5
];
var FLUTE_CHORD_CYCLE = MERGE_SCALE_NOTES;

function getAudioSfxConfig() {
    var base = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.audioSfx)
        ? GAME_CONFIG.gameplay.audioSfx
        : {};
    try {
        var raw = localStorage.getItem('MERGE_CAMPING_CUSTOM_SFX_V1');
        if (raw) {
            var custom = JSON.parse(raw);
            if (custom && (custom.presetName === 'merge_cook_tactile' || custom.presetName === 'crystal_dopamine_bright')) {
                localStorage.removeItem('MERGE_CAMPING_CUSTOM_SFX_V1');
                return base;
            }
            if (custom && typeof custom === 'object') {
                if (custom.bgmVolume === 0.24 || custom.bgmVolume === 0.22 || custom.bgmVolume === 0.35) {
                    custom.bgmVolume = 0.14;
                }
                if (custom.merge && Array.isArray(custom.merge.baseNotes) && custom.merge.baseNotes[11] > 1500) {
                    custom.merge.baseNotes = MERGE_SCALE_NOTES.slice();
                }
                return Object.assign({}, base, custom, {
                    spawn: Object.assign({}, base.spawn || {}, custom.spawn || {}),
                    move: Object.assign({}, base.move || {}, custom.move || {}),
                    merge: Object.assign({}, base.merge || {}, custom.merge || {}),
                    bubble: Object.assign({}, base.bubble || {}, custom.bubble || {}),
                    full_board: Object.assign({}, base.full_board || {}, custom.full_board || {}),
                    order_ready: Object.assign({}, base.order_ready || {}, custom.order_ready || {}),
                    coin: Object.assign({}, base.coin || {}, custom.coin || {}),
                    zzfxOverrides: custom.zzfxOverrides || {},
                    sampleOverrides: custom.sampleOverrides || {}
                });
            }
        }
    } catch (e) {}
    return base;
}

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx && audioCtx.state === 'suspended' && (typeof document === 'undefined' || !document.hidden)) {
        audioCtx.resume();
    }
    if (audioCtx && !masterBrightFilter) {
        try {
            masterBrightFilter = audioCtx.createBiquadFilter();
            masterBrightFilter.type = 'highshelf';
            masterBrightFilter.frequency.setValueAtTime(2200, audioCtx.currentTime);
            masterBrightFilter.gain.setValueAtTime(6.5, audioCtx.currentTime);
            masterBrightFilter.connect(audioCtx.destination);
        } catch (e) {
            masterBrightFilter = null;
        }
    }
    if (audioCtx && masterBrightFilter) {
        var cfg = getAudioSfxConfig();
        var shelfDb = (typeof cfg.brightnessHighShelfDb === 'number') ? cfg.brightnessHighShelfDb : 6.5;
        masterBrightFilter.gain.setValueAtTime(shelfDb, audioCtx.currentTime);
    }
}

function getAudioDestination() {
    initAudio();
    return masterBrightFilter || (audioCtx && audioCtx.destination);
}

// Tải trước & phát mẫu âm thanh từ thư viện miễn phí (assets/sfx_library/*.wav hoặc DataURL tùy chỉnh)
function playLibrarySample(sampleUrl, playbackRate, gainMul) {
    try {
        initAudio();
        if (!audioCtx || !sampleUrl) return false;
        var cfg = getAudioSfxConfig();
        var masterVol = (typeof cfg.masterVolume === 'number') ? cfg.masterVolume : 1.15;
        var semiOffset = (typeof cfg.pitchSemitoneOffset === 'number') ? cfg.pitchSemitoneOffset : 0;
        var semiMul = Math.pow(2, semiOffset / 12);
        var finalRate = Math.max(0.35, Math.min(3.5, (playbackRate || 1.0) * semiMul));
        var finalGain = Math.max(0.01, (gainMul || 0.85) * masterVol);

        function triggerBuffer(buf) {
            var src = audioCtx.createBufferSource();
            var g = audioCtx.createGain();
            src.buffer = buf;
            src.playbackRate.setValueAtTime(finalRate, audioCtx.currentTime);
            g.gain.setValueAtTime(finalGain, audioCtx.currentTime);
            src.connect(g);
            g.connect(getAudioDestination());
            src.start(0);
        }

        if (sampleBufferCache[sampleUrl]) {
            triggerBuffer(sampleBufferCache[sampleUrl]);
            return true;
        }

        fetch(sampleUrl)
            .then(function (r) { return r.arrayBuffer(); })
            .then(function (ab) { return audioCtx.decodeAudioData(ab); })
            .then(function (decoded) {
                sampleBufferCache[sampleUrl] = decoded;
                triggerBuffer(decoded);
            })
            .catch(function () {});
        return true;
    } catch (e) {
        return false;
    }
}

function triggerVibrate(pattern) {
    try {
        if (SAVE.settings && !SAVE.settings.vibrate) return;
        if (navigator && navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) {}
}

// Trình tổng hợp âm thanh mã nguồn mở ZzFX (MIT License - Frank Force) tích hợp trực tiếp
function playZzfxArray(p) {
    try {
        initAudio();
        if (!audioCtx || !Array.isArray(p)) return false;
        var cfg = getAudioSfxConfig();
        var semiOffset = (typeof cfg.pitchSemitoneOffset === 'number') ? cfg.pitchSemitoneOffset : 0;
        var semiMul = Math.pow(2, semiOffset / 12);
        var volume = (p[0] !== undefined ? p[0] : 1) * 0.38 * (cfg.masterVolume || 1.15);
        var randomness = p[1] !== undefined ? p[1] : 0.03;
        var frequency = (p[2] !== undefined ? p[2] : 520) * semiMul;
        var attack = p[3] || 0;
        var sustain = p[4] || 0;
        var release = p[5] !== undefined ? p[5] : 0.1;
        var shape = p[6] || 0;
        var shapeCurve = p[7] !== undefined ? p[7] : 1;
        var slide = p[8] || 0;
        var deltaSlide = p[9] || 0;
        var pitchJump = p[10] || 0;
        var pitchJumpTime = p[11] || 0;
        var repeatTime = p[12] || 0;
        var noise = p[13] || 0;
        var modulation = p[14] || 0;
        var bitCrush = p[15] || 0;
        var delay = p[16] || 0;
        var sustainVolume = p[17] !== undefined ? p[17] : 1;
        var decay = p[18] || 0;
        var tremolo = p[19] || 0;

        var sampleRate = 44100;
        var PI2 = Math.PI * 2;
        frequency *= (1 + randomness * 2 * (Math.random() - 0.5)) * PI2 / sampleRate;
        slide *= 500 * PI2 / Math.pow(sampleRate, 2);
        deltaSlide *= 500 * PI2 / Math.pow(sampleRate, 3);
        attack = attack * sampleRate | 0;
        decay = decay * sampleRate | 0;
        sustain = sustain * sampleRate | 0;
        release = release * sampleRate | 0;
        delay = delay * sampleRate | 0;
        pitchJump *= PI2 / sampleRate;
        pitchJumpTime = pitchJumpTime * sampleRate | 0;
        repeatTime = repeatTime * sampleRate | 0;

        var length = attack + decay + sustain + release + delay | 0;
        if (length <= 0 || length > sampleRate * 4) return false;

        var b = new Float32Array(length);
        var t = 0, tm = 0, i = 0, j = 1, r = 0, c = 0, s = 0, f, env;
        for (; i < length; b[i++] = s) {
            if (++c > (bitCrush * 100 | 0)) {
                c = 0;
                tm = t * frequency * Math.sin(r * modulation * PI2 / sampleRate - Math.atan(r * modulation));
                s = shape ? (shape > 1 ? (shape > 2 ? (shape > 3 ? Math.sin( Math.pow(tm % PI2, 3) ) : Math.max(Math.min(Math.tan(tm), 1), -1)) : 1 - (2 * tm / PI2 % 2 + 2) % 2) : 1 - 4 * Math.abs(Math.round(tm / PI2) - tm / PI2)) : Math.sin(tm);
                s = (repeatTime ? 1 - tremolo + tremolo * Math.sin(PI2 * i / repeatTime) : 1) * (s > 0 ? 1 : -1) * Math.pow(Math.abs(s), shapeCurve) * volume;
                if (noise) s *= 1 - noise + noise * (Math.random() * 2 - 1);
                env = i < attack ? i / attack : i < attack + decay ? 1 - (i - attack) / decay * (1 - sustainVolume) : i < attack + decay + sustain ? sustainVolume : i < length - delay ? (length - i - delay) / release * sustainVolume : 0;
                s = delay ? s / 2 + (delay > i ? 0 : (i < length - delay ? 1 : (length - i) / delay) * b[i - delay | 0] / 2) : s;
                s *= env;
            }
            f = (frequency += slide += deltaSlide) * Math.cos(modulation * r++);
            t += f - f * noise * (1 - (Math.sin(i) + 1) * 1e9 % 2);
            if (j && ++j > pitchJumpTime) {
                frequency += pitchJump;
                j = 0;
            }
            if (repeatTime && !(++r % repeatTime)) {
                frequency = p[2] * semiMul * PI2 / sampleRate;
                slide = p[8] * 500 * PI2 / Math.pow(sampleRate, 2);
                j = j || 1;
            }
        }
        var buf = audioCtx.createBuffer(1, length, sampleRate);
        buf.getChannelData(0).set(b);
        var src = audioCtx.createBufferSource();
        src.buffer = buf;
        src.connect(getAudioDestination());
        src.start();
        return true;
    } catch (e) {
        return false;
    }
}

// Hàm gảy chuông pha lê Celesta + Kalimba Sáng (3 tầng họa âm 1x + 2x + 3x lấp lánh, trong veo, không bao giờ bị trầm đục)
function playKalimbaPluck(freq, startTime, duration, peakGain, graceRatio, opts) {
    if (!audioCtx) return;
    opts = opts || {};
    var cfg = getAudioSfxConfig();
    var masterVol = (typeof cfg.masterVolume === 'number') ? cfg.masterVolume : 1.15;
    var semiOffset = (typeof cfg.pitchSemitoneOffset === 'number') ? cfg.pitchSemitoneOffset : 0;
    var semiMul = Math.pow(2, semiOffset / 12);
    var targetFreq = Math.min(6000, Math.max(120, freq * semiMul));
    var finalGain = Math.max(0.002, (peakGain || 0.16) * masterVol);
    var dur = Math.max(0.035, duration || 0.125);
    var bellMix = (typeof cfg.sparkleBellMix === 'number') ? cfg.sparkleBellMix : 0.42;

    var mainOsc = audioCtx.createOscillator();
    var harmOsc = audioCtx.createOscillator();
    var bellOsc = audioCtx.createOscillator();
    var filter = audioCtx.createBiquadFilter();
    var mainGain = audioCtx.createGain();
    var harmGain = audioCtx.createGain();
    var bellGain = audioCtx.createGain();

    mainOsc.type = opts.waveType || (cfg.merge && cfg.merge.waveType) || 'sine';
    harmOsc.type = 'triangle';
    bellOsc.type = 'sine';

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.filterCutoff || (cfg.merge && cfg.merge.filterCutoff) || 5800, startTime);

    var startFreq = graceRatio ? targetFreq * graceRatio : targetFreq;
    var slideTime = Math.min(0.022, dur * 0.28);
    mainOsc.frequency.setValueAtTime(startFreq, startTime);
    harmOsc.frequency.setValueAtTime(targetFreq * 2.0, startTime);
    bellOsc.frequency.setValueAtTime(targetFreq * 3.0, startTime);
    if (graceRatio && graceRatio !== 1) {
        mainOsc.frequency.exponentialRampToValueAtTime(targetFreq, startTime + slideTime);
    }

    var attack = Math.min(0.003, dur * 0.10);
    mainGain.gain.setValueAtTime(0.0005, startTime);
    mainGain.gain.linearRampToValueAtTime(finalGain, startTime + attack);
    mainGain.gain.exponentialRampToValueAtTime(0.0005, startTime + dur);

    var hRatio = (opts.harmonic2Gain !== undefined) ? opts.harmonic2Gain : 0.34;
    harmGain.gain.setValueAtTime(0.0005, startTime);
    harmGain.gain.linearRampToValueAtTime(finalGain * hRatio, startTime + attack);
    harmGain.gain.exponentialRampToValueAtTime(0.0005, startTime + dur * 0.78);

    bellGain.gain.setValueAtTime(0.0005, startTime);
    bellGain.gain.linearRampToValueAtTime(finalGain * bellMix * 0.45, startTime + attack);
    bellGain.gain.exponentialRampToValueAtTime(0.0005, startTime + dur * 0.58);

    mainOsc.connect(filter);
    harmOsc.connect(harmGain);
    harmGain.connect(filter);
    bellOsc.connect(bellGain);
    bellGain.connect(filter);
    filter.connect(mainGain);
    mainGain.connect(getAudioDestination());

    var stopTime = startTime + dur + 0.015;
    mainOsc.start(startTime);
    harmOsc.start(startTime);
    bellOsc.start(startTime);
    mainOsc.stop(stopTime);
    harmOsc.stop(stopTime);
    bellOsc.stop(stopTime);

    mainOsc.onended = function () {
        try {
            mainOsc.disconnect();
            harmOsc.disconnect();
            bellOsc.disconnect();
            filter.disconnect();
            mainGain.disconnect();
            harmGain.disconnect();
            bellGain.disconnect();
        } catch (e) {}
    };
}
var playFluteNote = playKalimbaPluck;

// ==========================================
// HỆ THỐNG NHẠC NỀN BGM LIỀN MẠCH TUYỆT ĐỐI (GAPLESS WEB AUDIO BUFFER LOOP & CROSSFADE ENGINE)
// Không bao giờ bị ngắt quãng giữa các vòng lặp hoặc khi chuyển bài
// ==========================================
var BGM_PLAYLIST = [
    'assets/music/Morning_Light_on_Pine.mp3'
];
var bgmAudioElement = null;
var currentBgmIndex = -1;
var bgmBufferCache = {};
var bgmActiveSource = null;
var bgmActiveGain = null;
var bgmNextTimer = null;
var bgmActiveUrl = '';
var bgmIsLoading = false;

function getNextRandomBgmIndex() {
    var sfxCfg = getAudioSfxConfig();
    if (sfxCfg && typeof sfxCfg.preferredBgmIndex === 'number' && sfxCfg.preferredBgmIndex >= 0 && sfxCfg.preferredBgmIndex < BGM_PLAYLIST.length) {
        return sfxCfg.preferredBgmIndex;
    }
    if (BGM_PLAYLIST.length <= 1) return 0;
    var next;
    do {
        next = Math.floor(Math.random() * BGM_PLAYLIST.length);
    } while (next === currentBgmIndex);
    return next;
}

function stopWebAudioBgmSource(fadeSec) {
    if (bgmNextTimer) {
        clearTimeout(bgmNextTimer);
        bgmNextTimer = null;
    }
    if (bgmActiveSource) {
        var oldSrc = bgmActiveSource;
        var oldGain = bgmActiveGain;
        bgmActiveSource = null;
        bgmActiveGain = null;
        try {
            if (fadeSec && fadeSec > 0 && audioCtx && oldGain) {
                var now = audioCtx.currentTime;
                oldGain.gain.setValueAtTime(oldGain.gain.value, now);
                oldGain.gain.linearRampToValueAtTime(0.0001, now + fadeSec);
                setTimeout(function () {
                    try { oldSrc.stop(); oldSrc.disconnect(); oldGain.disconnect(); } catch (e) {}
                }, fadeSec * 1000 + 50);
            } else {
                oldSrc.stop();
                oldSrc.disconnect();
                if (oldGain) oldGain.disconnect();
            }
        } catch (e) {}
    }
}

function playBgmBufferSource(decodedBuffer, targetUrl, isSingleLoop, targetVol, targetRate) {
    if (!SAVE.settings || !SAVE.settings.bgm) return;
    initAudio();
    if (!audioCtx) return;

    // Crossfade mượt 1.2 giây từ bản đang phát (nếu có) sang bản mới để tạo chuỗi nhạc nền liên tục
    stopWebAudioBgmSource(1.2);

    var src = audioCtx.createBufferSource();
    var gain = audioCtx.createGain();
    src.buffer = decodedBuffer;
    src.playbackRate.setValueAtTime(targetRate, audioCtx.currentTime);

    // Khi chọn 1 bài cố định (như Pha Lê Rừng Thông), bật loop sample-accurate (0.000ms độ trễ nối vòng!)
    src.loop = !!isSingleLoop;
    if (isSingleLoop) {
        src.loopStart = 0;
        src.loopEnd = decodedBuffer.duration;
    }

    var now = audioCtx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(targetVol, now + 0.85);

    src.connect(gain);
    gain.connect(audioCtx.destination);
    src.start(0);

    bgmActiveSource = src;
    bgmActiveGain = gain;
    bgmActiveUrl = targetUrl;

    // Nếu ở chế độ xoay vòng nhiều bài (isSingleLoop === false), hẹn giờ nối bài tiếp theo sớm 1.5s trước khi hết bài (Crossfade liền mạch)
    if (!isSingleLoop) {
        var playDurMs = Math.max(2000, ((decodedBuffer.duration / targetRate) - 1.5) * 1000);
        bgmNextTimer = setTimeout(function () {
            if (SAVE.settings && SAVE.settings.bgm) {
                playBgmTrack(getNextRandomBgmIndex());
            }
        }, playDurMs);
    }
}

function playBgmTrack(index) {
    if (!SAVE.settings || !SAVE.settings.bgm) {
        stopBgm();
        return;
    }
    var sfxCfg = getAudioSfxConfig();
    var targetBgmVol = (typeof sfxCfg.bgmVolume === 'number') ? sfxCfg.bgmVolume : 0.14;
    var targetRate = (typeof sfxCfg.bgmPlaybackRate === 'number') ? sfxCfg.bgmPlaybackRate : 1.0;

    var isFixedSingleTrack = false;
    var targetUrl = '';

    if (sfxCfg && sfxCfg.customBgmDataUrl) {
        targetUrl = sfxCfg.customBgmDataUrl;
        isFixedSingleTrack = true;
    } else {
        if (typeof sfxCfg.preferredBgmIndex === 'number' && sfxCfg.preferredBgmIndex >= 0 && sfxCfg.preferredBgmIndex < BGM_PLAYLIST.length) {
            index = sfxCfg.preferredBgmIndex;
            isFixedSingleTrack = true;
        }
        currentBgmIndex = ((typeof index === 'number' && index >= 0) ? index : 5) % BGM_PLAYLIST.length;
        targetUrl = BGM_PLAYLIST[currentBgmIndex];
    }

    // Nếu bài này đang phát bằng Web Audio Buffer rồi thì chỉ cập nhật âm lượng & tốc độ mượt mà, không cắt tiếng
    if (bgmActiveSource && bgmActiveUrl === targetUrl && isFixedSingleTrack) {
        if (bgmActiveGain && audioCtx) {
            bgmActiveGain.gain.setTargetAtTime(targetBgmVol, audioCtx.currentTime, 0.15);
        }
        try { bgmActiveSource.playbackRate.setValueAtTime(targetRate, audioCtx.currentTime); } catch (e) {}
        return;
    }

    // Ưu tiên phát bằng Web Audio API AudioBufferSourceNode để nối vòng lặp 0ms không bao giờ bị khựng
    try {
        initAudio();
        if (audioCtx) {
            if (bgmBufferCache[targetUrl]) {
                if (bgmAudioElement) bgmAudioElement.pause();
                playBgmBufferSource(bgmBufferCache[targetUrl], targetUrl, isFixedSingleTrack, targetBgmVol, targetRate);
                return;
            }
            if (!bgmIsLoading) {
                bgmIsLoading = true;
                fetch(targetUrl)
                    .then(function (r) { return r.arrayBuffer(); })
                    .then(function (ab) { return audioCtx.decodeAudioData(ab); })
                    .then(function (decoded) {
                        bgmIsLoading = false;
                        bgmBufferCache[targetUrl] = decoded;
                        if (SAVE.settings && SAVE.settings.bgm) {
                            if (bgmAudioElement) bgmAudioElement.pause();
                            playBgmBufferSource(decoded, targetUrl, isFixedSingleTrack, targetBgmVol, targetRate);
                        }
                    })
                    .catch(function () {
                        bgmIsLoading = false;
                        playHtmlAudioFallback(targetUrl, isFixedSingleTrack, targetBgmVol, targetRate);
                    });
                return;
            }
        }
    } catch (e) {
        bgmIsLoading = false;
    }

    playHtmlAudioFallback(targetUrl, isFixedSingleTrack, targetBgmVol, targetRate);
}

function playHtmlAudioFallback(targetUrl, isFixedSingleTrack, targetBgmVol, targetRate) {
    if (!bgmAudioElement) {
        bgmAudioElement = new Audio();
        bgmAudioElement.addEventListener('ended', function () {
            if (!bgmAudioElement.loop) {
                playBgmTrack(getNextRandomBgmIndex());
            }
        });
        bgmAudioElement.addEventListener('error', function () {
            setTimeout(function () {
                if (SAVE.settings && SAVE.settings.bgm) {
                    playBgmTrack((currentBgmIndex + 1) % BGM_PLAYLIST.length);
                }
            }, 1200);
        });
    }
    bgmAudioElement.volume = targetBgmVol;
    bgmAudioElement.loop = !!isFixedSingleTrack;
    if (bgmAudioElement.src.indexOf(targetUrl) === -1) {
        bgmAudioElement.src = targetUrl;
        bgmAudioElement.currentTime = 0;
    }
    bgmAudioElement.playbackRate = targetRate;
    var playPromise = bgmAudioElement.play();
    if (playPromise !== undefined) {
        playPromise.catch(function () {});
    }
}

function startBgm() {
    if (!SAVE.settings || !SAVE.settings.bgm) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    if (bgmActiveSource) {
        if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
        var sfxCfg = getAudioSfxConfig();
        if (bgmActiveGain && audioCtx) {
            bgmActiveGain.gain.setTargetAtTime((typeof sfxCfg.bgmVolume === 'number') ? sfxCfg.bgmVolume : 0.14, audioCtx.currentTime, 0.15);
        }
        return;
    }
    if (bgmAudioElement && !bgmAudioElement.paused) return;
    if (currentBgmIndex === -1) {
        currentBgmIndex = getNextRandomBgmIndex();
    }
    playBgmTrack(currentBgmIndex);
}

function stopBgm() {
    stopWebAudioBgmSource(0.25);
    if (bgmAudioElement) {
        bgmAudioElement.pause();
    }
}

function updateBgmPlayback() {
    if (SAVE.settings && SAVE.settings.bgm) {
        startBgm();
    } else {
        stopBgm();
    }
}

// Tự động tắt/tạm dừng toàn bộ nhạc nền & âm thanh ngay khi người chơi chuyển tab, thu nhỏ trình duyệt, khóa màn hình hoặc thoát game
function pauseAllAudioOnLeave() {
    try {
        if (audioCtx && audioCtx.state === 'running') {
            audioCtx.suspend();
        }
        if (bgmAudioElement && !bgmAudioElement.paused) {
            bgmAudioElement.pause();
        }
    } catch (e) {}
}

function resumeAllAudioOnReturn() {
    try {
        if (typeof document !== 'undefined' && document.hidden) return;
        if (typeof document !== 'undefined' && typeof document.hasFocus === 'function' && !document.hasFocus()) return;
        if (SAVE.settings && SAVE.settings.bgm) {
            if (audioCtx && audioCtx.state === 'suspended') {
                audioCtx.resume();
            }
            if (!bgmActiveSource && (!bgmAudioElement || bgmAudioElement.paused)) {
                startBgm();
            } else if (bgmAudioElement && bgmAudioElement.paused && !bgmActiveSource) {
                bgmAudioElement.play().catch(function () {});
            }
        }
    } catch (e) {}
}

if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) {
            pauseAllAudioOnLeave();
        } else {
            resumeAllAudioOnReturn();
        }
    });
}
if (typeof window !== 'undefined') {
    window.addEventListener('blur', pauseAllAudioOnLeave);
    window.addEventListener('pagehide', pauseAllAudioOnLeave);
    window.addEventListener('beforeunload', pauseAllAudioOnLeave);
    window.addEventListener('focus', resumeAllAudioOnReturn);
    window.addEventListener('pageshow', resumeAllAudioOnReturn);
}

// ==========================================
// HỆ THỐNG HIỆU ỨNG ÂM THANH SFX CRYSTAL DOPAMINE BRIGHT (QUÃNG SÁNG C5-C7 + HỖ TRỢ SAMPLE .WAV & ZZFX)
// ==========================================
function playSound(type, itemId) {
    try {
        if (SAVE.settings && !SAVE.settings.sound) return;
        initAudio();
        if (!audioCtx) return;
        var now = audioCtx.currentTime;
        var sfxCfg = getAudioSfxConfig();
        var masterVol = (typeof sfxCfg.masterVolume === 'number') ? sfxCfg.masterVolume : 1.15;
        var semiOffset = (typeof sfxCfg.pitchSemitoneOffset === 'number') ? sfxCfg.pitchSemitoneOffset : 0;
        var semiMul = Math.pow(2, semiOffset / 12);

        // Tính cấp độ vật phẩm (1..12) khi ghép để cố định âm thanh theo đúng Level của vật phẩm
        var parsedMergeLv = 2;
        if (type === 'merge') {
            if (typeof itemId === 'number') {
                parsedMergeLv = Math.max(1, Math.min(12, Math.round(itemId)));
            } else if (itemId && typeof itemId === 'string' && itemId.indexOf('_lv') !== -1) {
                parsedMergeLv = Math.max(1, Math.min(12, parseInt(itemId.split('_lv')[1], 10) || 2));
            }
            var nowMsCombo = Date.now();
            var comboWinMs = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.combo && GAME_CONFIG.gameplay.combo.windowSec)
                ? GAME_CONFIG.gameplay.combo.windowSec * 1000
                : 3800;
            if (nowMsCombo - lastMergeAudioTs < comboWinMs) {
                mergeComboCount++;
            } else {
                mergeComboCount = 1;
            }
            lastMergeAudioTs = nowMsCombo;
            mergeComboStep = parsedMergeLv - 1;
        }

        // 1. Ưu tiên phát Sample thực từ Thư Viện Âm Thanh Miễn Phí (assets/sfx_library/*.wav) nếu người dùng đã chọn trong sfx-studio.html
        var sampleKey = (type === 'merge' && sfxCfg.sampleOverrides && sfxCfg.sampleOverrides['merge_lv' + parsedMergeLv])
            ? ('merge_lv' + parsedMergeLv)
            : type;
        if (sfxCfg.sampleOverrides && sfxCfg.sampleOverrides[sampleKey]) {
            var sOv = sfxCfg.sampleOverrides[sampleKey];
            var sUrl = (typeof sOv === 'string') ? sOv : sOv.url;
            var sBaseRate = (typeof sOv === 'object' && sOv.rate) ? sOv.rate : 1.0;
            var sGain = (typeof sOv === 'object' && sOv.gain) ? sOv.gain : 0.9;
            if (type === 'merge' && sampleKey === 'merge') {
                var mgScaleS = (sfxCfg.merge && Array.isArray(sfxCfg.merge.baseNotes) && sfxCfg.merge.baseNotes.length >= 12)
                    ? sfxCfg.merge.baseNotes
                    : MERGE_SCALE_NOTES;
                var baseRef = mgScaleS[0] || 523.25;
                var targetLvFreq = mgScaleS[parsedMergeLv - 1] || 523.25;
                sBaseRate *= (targetLvFreq / baseRef);
            }
            if (playLibrarySample(sUrl, sBaseRate, sGain)) return;
        }

        // 2. Nếu người dùng đã gán một mẫu âm thanh ZzFX tùy chỉnh từ sfx-studio.html
        if (sfxCfg.zzfxOverrides && Array.isArray(sfxCfg.zzfxOverrides[type])) {
            var zArr = sfxCfg.zzfxOverrides[type].slice();
            if (type === 'merge') {
                var mgScaleZ = (sfxCfg.merge && Array.isArray(sfxCfg.merge.baseNotes) && sfxCfg.merge.baseNotes.length >= 12)
                    ? sfxCfg.merge.baseNotes
                    : MERGE_SCALE_NOTES;
                zArr[2] = mgScaleZ[parsedMergeLv - 1] || 523.25;
            }
            if (playZzfxArray(zArr)) return;
        }

        function playTransientSweep(fStart, fEnd, durSec, gainVal, wave, cutoffFreq, delaySec) {
            try {
                var t0 = now + (delaySec || 0);
                var osc = audioCtx.createOscillator();
                var flt = audioCtx.createBiquadFilter();
                var g = audioCtx.createGain();
                osc.type = wave || 'sine';
                osc.frequency.setValueAtTime(Math.max(40, fStart * semiMul), t0);
                osc.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd * semiMul), t0 + durSec);
                flt.type = 'lowpass';
                flt.frequency.setValueAtTime(cutoffFreq || 5200, t0);
                var peak = Math.max(0.001, gainVal * masterVol);
                g.gain.setValueAtTime(0.0005, t0);
                g.gain.linearRampToValueAtTime(peak, t0 + Math.min(0.003, durSec * 0.14));
                g.gain.exponentialRampToValueAtTime(0.0005, t0 + durSec);
                osc.connect(flt);
                flt.connect(g);
                g.connect(getAudioDestination());
                osc.start(t0);
                osc.stop(t0 + durSec + 0.012);
                osc.onended = function () {
                    try { osc.disconnect(); flt.disconnect(); g.disconnect(); } catch (e) {}
                };
            } catch (e) {}
        }

        if (type === 'spawn') {
            // Tiếng bấm máy phát Kalimba Sáng Trong: Pop giọt sương (480Hz -> 1180Hz) + Gảy phím Kalimba B5 (987.77Hz)
            var spCfg = sfxCfg.spawn || {};
            var jitter = 1 + ((Math.random() * 2 - 1) * (spCfg.jitter || 0.035));
            var spawnLv = 1;
            if (itemId && typeof itemId === 'string' && itemId.indexOf('_lv') !== -1) {
                spawnLv = parseInt(itemId.split('_lv')[1]) || 1;
            }
            var lvPitch = spawnLv >= 3 ? 1.26 : (spawnLv === 2 ? 1.122 : 1.0);
            var f0 = (spCfg.fStart || 480) * jitter * lvPitch;
            var f1 = (spCfg.fEnd || 1180) * jitter * lvPitch;
            var spDur = spCfg.duration || 0.045;
            var spGain = spCfg.gain || 0.16;
            var spCut = spCfg.filterCutoff || 4600;

            // Lớp 1: Pop giọt nước hướng lên (480Hz -> 1180Hz)
            playTransientSweep(f0, f1, spDur, spGain, 'sine', spCut, 0);
            // Lớp 2: Nốt gảy phím Kalimba ngắn B5 (987.77Hz) sáng trong
            var bellBase = (spCfg.bellFreq || 987.77) * jitter * lvPitch;
            playKalimbaPluck(bellBase, now + 0.006, 0.075, (spCfg.woodGain || 0.09) * 1.30, 0.86, {
                filterCutoff: spCut,
                harmonic2Gain: 0.30
            });

            if (spawnLv >= 3) {
                playKalimbaPluck(987.77, now + 0.028, 0.090, 0.12, 0.90, { filterCutoff: 4600, harmonic2Gain: 0.30 });
                playKalimbaPluck(1318.51, now + 0.055, 0.110, 0.12, 0.92, { filterCutoff: 4800, harmonic2Gain: 0.28 });
                triggerVibrate([15, 20, 15]);
            } else if (spawnLv === 2) {
                playKalimbaPluck(1174.66, now + 0.026, 0.085, 0.10, 0.90, { filterCutoff: 4600, harmonic2Gain: 0.30 });
                triggerVibrate(12);
            }
        } else if (type === 'move' || type === 'tap' || type === 'click') {
            // Tiếng chạm / đặt đồ sang ô trống theo âm sắc Kalimba Sáng Trong (520Hz -> 840Hz, 24ms)
            var mvCfg = sfxCfg.move || {};
            playTransientSweep(mvCfg.fStart || 520, mvCfg.fEnd || 840, mvCfg.duration || 0.024, mvCfg.gain || 0.05, 'sine', mvCfg.filterCutoff || 3400, 0);
        } else if (type === 'merge') {
            // Tiếng ghép đồ Kalimba Sáng Trong cố định theo từng Level vật phẩm (Lv.1-7: C5->B5, Lv.8-12: vòng lại C5->G5)
            var mgCfg = sfxCfg.merge || {};
            var scale = (Array.isArray(mgCfg.baseNotes) && mgCfg.baseNotes.length >= 12) ? mgCfg.baseNotes : MERGE_SCALE_NOTES;
            var itemLv = parsedMergeLv;
            var lvIdx = Math.max(0, Math.min(scale.length - 1, itemLv - 1));

            var noteFreq = scale[lvIdx] || 523.25;
            var lvGainMul = (Array.isArray(mgCfg.levelGains) && typeof mgCfg.levelGains[lvIdx] === 'number')
                ? mgCfg.levelGains[lvIdx]
                : 1.0;
            var popStart = mgCfg.popRatioStart || 0.58;
            var bodyDur = (mgCfg.bodyDuration || 0.115) * (1 + (lvIdx % 7) * 0.025);
            var bodyGain = (mgCfg.gain || 0.18) * lvGainMul;
            var mgCut = mgCfg.filterCutoff || 4800;

            // Lớp 1: Tiếng bật nắp giọt nước đầu nốt
            playTransientSweep(noteFreq * popStart, noteFreq * 1.28, mgCfg.popDuration || 0.024, bodyGain * 0.75, 'sine', mgCut, 0);
            // Lớp 2: Nốt gảy phím Kalimba Sáng Trong cố định của Level hiện tại
            playKalimbaPluck(noteFreq, now + 0.005, bodyDur, bodyGain, 0.82, {
                waveType: mgCfg.waveType || 'sine',
                filterCutoff: mgCut,
                harmonic2Gain: mgCfg.harmonic2Gain !== undefined ? mgCfg.harmonic2Gain : 0.30
            });
            // Lớp 3: Nốt hòa âm quãng 5 Kalimba sáng dịu đi kèm
            var spkGain = (mgCfg.sparkleGain !== undefined ? mgCfg.sparkleGain : 0.09) * lvGainMul;
            if (spkGain > 0) {
                playKalimbaPluck(noteFreq * 1.498, now + 0.028, bodyDur * 0.85, spkGain * (itemLv >= 4 ? 1.1 : 0.75), 0.92, {
                    filterCutoff: mgCut,
                    harmonic2Gain: 0.22
                });
                if (itemLv >= 5) {
                    playKalimbaPluck(noteFreq * 1.498, now + 0.052, bodyDur * 0.82, spkGain * 0.8, 0.94, {
                        filterCutoff: mgCut,
                        harmonic2Gain: 0.18
                    });
                }
            }
            triggerVibrate(itemLv >= 5 ? [12, 18, 12] : 10);
        } else if (type === 'bubble') {
            // Tiếng sinh Bong Bóng theo bộ Kalimba Sáng Trong (420Hz -> 980Hz -> 1480Hz) + nốt Kalimba C6 (1046.5Hz)
            var bbCfg = sfxCfg.bubble || {};
            var bf0 = bbCfg.fStart || 420;
            var bf1 = bbCfg.fMid || 980;
            var bf2 = bbCfg.fEnd || 1480;
            var bGain = bbCfg.gain || 0.16;
            playTransientSweep(bf0, bf1, 0.052, bGain, 'sine', 4200, 0);
            playTransientSweep(bf1 * 0.78, bf2, 0.065, bGain * 0.90, 'sine', 4600, 0.044);
            playKalimbaPluck(1046.50, now + 0.088, 0.085, bGain * 0.55, 0.92, { filterCutoff: 4600, harmonic2Gain: 0.28 });
        } else if (type === 'full_board' || type === 'error') {
            // Tiếng cảnh báo bàn cờ đầy: 2 nốt gõ Kalimba mộc D5 -> A4 (587.33Hz -> 440Hz) lịch sự, rõ ràng
            var fbCfg = sfxCfg.full_board || {};
            var fbDur = fbCfg.duration || 0.065;
            var fbGain = fbCfg.gain || 0.13;
            var fbCut = fbCfg.filterCutoff || 2400;
            playKalimbaPluck(fbCfg.f1 || 587.33, now, fbDur, fbGain, 0.95, { filterCutoff: fbCut, harmonic2Gain: 0.25 });
            playKalimbaPluck(fbCfg.f2 || 440.00, now + (fbCfg.gap || 0.065), fbDur * 1.15, fbGain * 0.92, 0.95, { filterCutoff: fbCut, harmonic2Gain: 0.25 });
            triggerVibrate([15, 25]);
        } else if (type === 'order_ready') {
            // Tiếng hoàn thành món trong đơn hàng: Tam âm Kalimba Sáng Trong G5 -> C6 -> E6
            var orCfg = sfxCfg.order_ready || {};
            var orDur = orCfg.duration || 0.130;
            var orGain = orCfg.gain || 0.15;
            var orGap = orCfg.gap || 0.052;
            playKalimbaPluck(orCfg.note1 || 783.99, now, orDur * 0.9, orGain * 0.9, 0.90, { filterCutoff: 4600, harmonic2Gain: 0.30 });
            playKalimbaPluck(orCfg.note2 || 1046.50, now + orGap, orDur, orGain, 0.92, { filterCutoff: 4800, harmonic2Gain: 0.30 });
            playKalimbaPluck(orCfg.note3 || 1318.51, now + orGap * 2, orDur * 1.2, orGain * 1.02, 0.94, { filterCutoff: 4800, harmonic2Gain: 0.28 });
        } else if (type === 'bonus') {
            // Tiếng nhận hộp quà / tiếp tế: Hợp âm Kalimba Sáng Trong C5 -> E5 -> G5 -> C6
            [523.25, 659.25, 783.99, 1046.50].forEach(function (f, idx) {
                playKalimbaPluck(f, now + idx * 0.038, 0.12, 0.13, 0.90, { filterCutoff: 4800, harmonic2Gain: 0.30 });
            });
        } else if (type === 'sweep') {
            // Âm thanh lướt phím Kalimba E5 -> G5 -> C6
            var sweepNotes = [659.25, 783.99, 1046.50];
            sweepNotes.forEach(function (freq, idx) {
                playKalimbaPluck(freq, now + idx * 0.038, 0.11, 0.12, 0.90, { filterCutoff: 4600, harmonic2Gain: 0.30 });
            });
            triggerVibrate(18);
        } else if (type === 'rock_crack') {
            // Âm thanh tách mở ô đá theo âm sắc Kalimba Sáng Trong (G5 -> C6)
            playTransientSweep(360, 780, 0.042, 0.15, 'triangle', 3400, 0);
            playKalimbaPluck(783.99, now + 0.025, 0.105, 0.12, 0.88, { filterCutoff: 4600, harmonic2Gain: 0.30 });
            playKalimbaPluck(1046.50, now + 0.055, 0.115, 0.12, 0.90, { filterCutoff: 4800, harmonic2Gain: 0.28 });
            triggerVibrate([18, 25]);
        } else if (type === 'camp_equip') {
            // Tiếng trang bị vật phẩm mới trong Trại của bạn: tiếng đặt đồ gỗ ấm + hợp âm Kalimba lung linh (G5 -> B5 -> D6 -> G6)
            var ceCfg = sfxCfg.camp_equip || {};
            var seqStep = (typeof itemId === 'number' && isFinite(itemId)) ? Math.max(0, Math.min(4, Math.floor(itemId))) : 0;
            var seqPitchMul = Math.pow(2, seqStep / 12);
            var ceCut = ceCfg.filterCutoff || 5000;
            var ceGain = ceCfg.gain || 0.15;
            var ceGap = ceCfg.gap || 0.046;
            var ceDur = ceCfg.duration || 0.135;
            var ceFinalDur = ceCfg.finalDuration || 0.23;
            var ceNotes = (Array.isArray(ceCfg.notes) && ceCfg.notes.length > 0)
                ? ceCfg.notes
                : [783.99, 987.77, 1174.66, 1567.98];

            // Lớp 1: Tiếng đặt vật phẩm gỗ ấm xuống bãi trại
            playTransientSweep(
                (ceCfg.thockStart || 240) * seqPitchMul,
                (ceCfg.thockEnd || 460) * seqPitchMul,
                ceCfg.thockDuration || 0.038,
                ceCfg.thockGain || 0.14,
                'triangle',
                2400,
                0
            );
            // Lớp 2: Chuỗi phím Kalimba sáng trong vút lên tạo cảm giác trang bị mới rực rỡ
            ceNotes.forEach(function (freq, idx) {
                var isLast = (idx === ceNotes.length - 1);
                var noteDur = isLast ? ceFinalDur : ceDur;
                var noteGain = isLast ? (ceGain * 1.08) : (ceGain * (0.90 + idx * 0.04));
                playKalimbaPluck(freq * seqPitchMul, now + 0.018 + idx * ceGap, noteDur, noteGain, isLast ? 0.94 : 0.90, {
                    filterCutoff: ceCut,
                    harmonic2Gain: isLast ? 0.34 : 0.28
                });
            });
            // Lớp 3: Nốt lấp lánh quãng 8 nhẹ ở cuối
            var lastFreq = ceNotes[ceNotes.length - 1] || 1567.98;
            playKalimbaPluck(lastFreq * 1.5 * seqPitchMul, now + 0.018 + (ceNotes.length - 1) * ceGap + 0.032, 0.16, ceGain * 0.42, 0.95, {
                filterCutoff: 5600,
                harmonic2Gain: 0.22
            });
            triggerVibrate([14, 24, 18]);
        } else if (type === 'coin') {
            playCoinChime(typeof itemId === 'number' ? itemId : 0);
        } else if (type === 'cat_crawl') {
            // Tiếng bước chân mèo rón rén theo đúng bộ âm sắc Kalimba Sáng Trong & giọt nước của game (luân phiên E5 / G5)
            var isRightPaw = (itemId === 1);
            var pawJitter = 0.985 + Math.random() * 0.03;
            var pawNote = (isRightPaw ? 783.99 : 659.25) * pawJitter; // G5 / E5 (ngũ cung C trưởng)
            var sweepStart = (isRightPaw ? 490 : 430) * pawJitter;
            var sweepEnd = (isRightPaw ? 780 : 680) * pawJitter;
            // Lớp 1: Chạm đệm chân nhẹ hướng lên (cùng chất liệu với tiếng move/tap)
            playTransientSweep(sweepStart, sweepEnd, 0.020, 0.032, 'sine', 2600, 0);
            // Lớp 2: Nốt Kalimba ngắn êm dịu tạo nhịp rón rén vui tai
            playKalimbaPluck(pawNote, now + 0.002, 0.045, 0.055, 0.82, {
                filterCutoff: 2500,
                harmonic2Gain: 0.20
            });
        } else if (type === 'win') {
            // Khúc nhạc Kalimba Sáng Trong hoàn thành đơn hàng / thắng màn tươi vui (C5 -> E5 -> G5 -> C6 -> E6)
            var winNotes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
            winNotes.forEach(function (freq, idx) {
                var dur = (idx === winNotes.length - 1) ? 0.22 : 0.125;
                playKalimbaPluck(freq, now + idx * 0.052, dur, 0.15, 0.90, { filterCutoff: 4800, harmonic2Gain: 0.30 });
            });
            triggerVibrate([20, 35, 25]);
        }
    } catch (e) { console.log(e); }
}

// ==========================================
// TỐI ƯU HÓA HIỆU NĂNG ANIMATION & HẠT (PERFORMANCE OPTIMIZER)
// Wrapper an toàn giúp dọn sạch hoàn toàn animation Web API khỏi bộ nhớ trình duyệt khi kết thúc
// ==========================================
function safeAnimate(element, keyframes, options, onComplete) {
    if (!element || !element.animate) {
        if (typeof onComplete === 'function') onComplete();
        return null;
    }
    var anim = null;
    var duration = (typeof options === 'number') ? options : ((options && options.duration) || 300);
    var isDone = false;

    function finish() {
        if (isDone) return;
        isDone = true;
        try {
            if (anim) {
                anim.onfinish = null;
                anim.oncancel = null;
                anim.cancel();
            }
        } catch (e) {}
        if (typeof onComplete === 'function') onComplete();
    }

    try {
        var opt = Object.assign({}, (typeof options === 'object' ? options : { duration: duration }));
        // Tuyệt đối không dùng fill: 'forwards' để tránh rò rỉ Web Animation objects trong bộ nhớ
        if (opt.fill === 'forwards') opt.fill = 'none';

        anim = element.animate(keyframes, opt);
        anim.onfinish = finish;
        anim.oncancel = finish;
        setTimeout(finish, duration + 60);
    } catch (e) {
        finish();
    }
    return anim;
}

// DỌN SẠCH MỌI PHẦN TỬ TRÔI NỔI MỒ CÔI (CHỐNG KẸT CHẤM MÀU TRÊN MÀN HÌNH)
function cleanOrphanedFx() {
    try {
        var strays = document.querySelectorAll('body > div');
        strays.forEach(function (d) {
            if (!d) return;
            if (
                d.id === 'game-app' ||
                d.id === 'modal-overlay' ||
                d.id === 'star-chest-opening-overlay' ||
                d.id === 'honey-minigame-overlay' ||
                d.id === 'ftue-spotlight-layer' ||
                d.id === 'ftue-step-banner' ||
                d.id === 'pd-soft-pointer' ||
                d.id === 'tutorial-hand' ||
                d.classList.contains('modal-overlay') ||
                d.classList.contains('honey-mg-overlay') ||
                d.classList.contains('win-modal-overlay')
            ) return;
            // Xóa các giao diện test nếu setting đang tắt
            if (d.id === 'dev-floating-btn' || d.id === 'dev-floating-status' || d.id === 'dev-test-modal-overlay') {
                if (!(typeof SAVE !== 'undefined' && SAVE && SAVE.settings && SAVE.settings.showTestTool)) {
                    d.remove();
                }
                return;
            }
            // Quét sạch các chấm tròn / hạt particle trôi nổi cũ còn sót lại trên body
            var st = window.getComputedStyle(d);
            if (st.position === 'fixed' && (st.borderRadius === '50%' || parseInt(st.zIndex, 10) >= 90000 || d.style.borderRadius === '50%')) {
                d.remove();
            }
        });
    } catch (e) {}
}

// ==========================================
// HIỆU ỨNG GHÉP ĐỒ SIÊU NHẸ (KHÔNG TẠO DIV HẠT NỔ TRÔI NỔI ĐỂ CHỐNG KẸT CHẤM)
// ==========================================
function triggerParticleBurst(cellElement, customColors) {
    if (!cellElement) return;
    cleanOrphanedFx();
    var img = cellElement.querySelector ? (cellElement.querySelector('.item-img') || cellElement.querySelector('img')) : null;
    if (img) {
        safeAnimate(img, [
            { transform: 'scale(0.85)' },
            { transform: 'scale(1.18)', offset: 0.5 },
            { transform: 'scale(1.0)' }
        ], { duration: 240, easing: 'ease-out' });
    }
}

function showFloatingBadge(cellElement, text, color) {
    if (!cellElement) return;
    if (typeof window !== 'undefined' && window.autoBotRunning) return;

    var rect = cellElement.getBoundingClientRect();
    var tag = document.createElement('div');
    tag.textContent = text;
    tag.style.cssText = 'position:fixed;pointer-events:none;z-index:100001;font-weight:800;font-size:12px;line-height:16px;' +
        'padding:3px 8px;border-radius:8px;color:#fff;background:' + (color || '#2e7d32') + ';' +
        'box-shadow:0 2px 6px rgba(0,0,0,.3);left:' + (rect.left + rect.width / 2) + 'px;top:' + rect.top + 'px;';
    document.body.appendChild(tag);
    safeAnimate(tag, [
        { transform: 'translate(-50%, 0) scale(0.85)', opacity: 1 },
        { transform: 'translate(-50%, -24px) scale(1.02)', opacity: 0 }
    ], { duration: 750, easing: 'ease-out' }, function () {
        tag.remove();
    });
}

// Hiệu ứng Combo x2, x3, x4... thị giác nổi bật, tự động đổi màu rực rỡ theo cấp combo và hiển thị số Vàng thưởng
function triggerComboEffect(cellElement, comboCount, comboGold) {
    if (!cellElement) return;
    if (typeof window !== 'undefined' && window.autoBotRunning) return;

    var rect = cellElement.getBoundingClientRect();
    var comboTag = document.createElement('div');
    comboTag.className = 'combo-popup-badge';
    var html = 'COMBO x' + comboCount + '!';
    if (comboGold > 0) {
        html += ' <span style="display:inline-flex;align-items:center;gap:3px;margin-left:4px;color:#fffde7;">(+' + comboGold + ' <img src="assets/images_webp/ui/icon_glod.webp" style="width:14px;height:14px;vertical-align:middle;">)</span>';
    }
    comboTag.innerHTML = html;
    if (comboGold > 0) {
        playCoinChime(comboCount);
    }

    var comboGradients = [
        'linear-gradient(135deg, #ff9800, #f57c00)',
        'linear-gradient(135deg, #ff5722, #e64a19)',
        'linear-gradient(135deg, #e91e63, #c2185b)',
        'linear-gradient(135deg, #9c27b0, #7b1fa2)',
        'linear-gradient(135deg, #673ab7, #512da8)',
        'linear-gradient(135deg, #00bcd4, #0097a7)'
    ];
    var bg = comboGradients[(comboCount - 2) % comboGradients.length];

    comboTag.style.cssText = 'position:fixed;pointer-events:none;z-index:100002;font-weight:900;' +
        'font-size:' + (comboCount >= 4 ? '15px' : '12px') + ';line-height:16px;' +
        'padding:4px 12px;border-radius:16px;color:#fff;background:' + bg + ';' +
        'border:1.5px solid #fff;box-shadow:0 3px 8px rgba(0,0,0,.35);' +
        'left:' + (rect.left + rect.width / 2) + 'px;top:' + (rect.top - 12) + 'px;';
    document.body.appendChild(comboTag);

    safeAnimate(comboTag, [
        { transform: 'translate(-50%, 0) scale(0.6)', opacity: 0 },
        { transform: 'translate(-50%, -14px) scale(1.2)', opacity: 1, offset: 0.25 },
        { transform: 'translate(-50%, -22px) scale(1)', opacity: 1, offset: 0.65 },
        { transform: 'translate(-50%, -38px) scale(0.95)', opacity: 0 }
    ], { duration: 800, easing: 'cubic-bezier(.17,.89,.32,1.25)' }, function () {
        comboTag.remove();
    });
}

// Âm thanh tiếng đồng xu vàng & kim cương theo phong cách Kalimba Sáng Trong (C6 -> A6: 1046.5Hz -> 1760Hz)
var COIN_CHIME_NOTES = [1046.50, 1174.66, 1318.51, 1567.98, 1760.00, 1975.53, 1760.00, 1567.98];
function playCoinChime(stepIdx) {
    try {
        if (SAVE.settings && !SAVE.settings.sound) return;
        initAudio();
        if (!audioCtx) return;
        var sfxCfg = getAudioSfxConfig();
        if (sfxCfg.sampleOverrides && sfxCfg.sampleOverrides.coin) {
            var sOv = sfxCfg.sampleOverrides.coin;
            var sUrl = (typeof sOv === 'string') ? sOv : sOv.url;
            var sRate = ((typeof sOv === 'object' && sOv.rate) ? sOv.rate : 1.0) * (1.0 + ((stepIdx || 0) % 6) * 0.06);
            if (playLibrarySample(sUrl, sRate, 0.85)) return;
        }
        if (sfxCfg.zzfxOverrides && Array.isArray(sfxCfg.zzfxOverrides.coin)) {
            if (playZzfxArray(sfxCfg.zzfxOverrides.coin)) return;
        }
        var now = audioCtx.currentTime;
        var cCfg = sfxCfg.coin || {};
        var masterVol = (typeof sfxCfg.masterVolume === 'number') ? sfxCfg.masterVolume : 1.15;
        var semiOffset = (typeof sfxCfg.pitchSemitoneOffset === 'number') ? sfxCfg.pitchSemitoneOffset : 0;
        var semiMul = Math.pow(2, semiOffset / 12);
        var freq = COIN_CHIME_NOTES[(stepIdx || 0) % COIN_CHIME_NOTES.length] * semiMul;
        var dur = cCfg.duration || 0.110;
        var peak = Math.max(0.001, (cCfg.gain || 0.10) * masterVol);

        var osc = audioCtx.createOscillator();
        var shimmerOsc = audioCtx.createOscillator();
        var filter = audioCtx.createBiquadFilter();
        var gain = audioCtx.createGain();
        var shimmerGain = audioCtx.createGain();

        osc.type = 'sine';
        shimmerOsc.type = 'triangle';
        osc.frequency.setValueAtTime(freq * 0.90, now);
        osc.frequency.exponentialRampToValueAtTime(freq, now + 0.010);
        shimmerOsc.frequency.setValueAtTime(freq * (cCfg.shimmerRatio || 2.3), now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(cCfg.filterCutoff || 5200, now);

        gain.gain.setValueAtTime(0.0002, now);
        gain.gain.linearRampToValueAtTime(peak, now + 0.0025);
        gain.gain.exponentialRampToValueAtTime(0.0002, now + dur);

        shimmerGain.gain.setValueAtTime(0.0002, now);
        shimmerGain.gain.linearRampToValueAtTime(peak * 0.34, now + 0.002);
        shimmerGain.gain.exponentialRampToValueAtTime(0.0002, now + Math.min(0.045, dur * 0.5));

        osc.connect(filter);
        shimmerOsc.connect(shimmerGain);
        shimmerGain.connect(filter);
        filter.connect(gain);
        gain.connect(getAudioDestination());

        osc.start(now);
        shimmerOsc.start(now);
        osc.stop(now + dur + 0.012);
        shimmerOsc.stop(now + dur + 0.012);

        osc.onended = function () {
            try {
                osc.disconnect();
                shimmerOsc.disconnect();
                shimmerGain.disconnect();
                filter.disconnect();
                gain.disconnect();
            } catch (e) {}
        };
    } catch (e) {}
}

// Hiệu ứng mưa đồng Vàng (icon_glod.png), Kim Cương (icon_ruby.png) & Năng Lượng (icon_nangluong.png) kèm số tiền bay lần lượt lên thanh HUD
var _activeFlyingCurrencyCount = 0;

function spawnFlyingCurrency(sourceEl, type, amount, opts) {
    if (!sourceEl || amount <= 0) return;

    var directLift = !!(opts && opts.directLift);

    // Khi Bot tự chơi hoặc khi đang có quá nhiều đồng bay trên màn hình (> 12):
    // Cập nhật UI ngay lập tức không tạo thêm DOM animation để duy trì ổn định 60 FPS
    var isBot = (typeof window !== 'undefined' && window.autoBotRunning);
    if (isBot || _activeFlyingCurrencyCount >= 12) {
        updateUIStats();
        return;
    }

    var targetBanner = document.getElementById(
        type === 'ruby' ? 'btn-gem-shop' : (type === 'energy' ? 'btn-refill-energy' : 'btn-coin-shop')
    );
    var srcRect = sourceEl.getBoundingClientRect();
    var startX = srcRect.left + srcRect.width / 2;
    var startY = srcRect.top + srcRect.height / 2;

    var endX = startX;
    var endY = 24;
    if (targetBanner) {
        var tgtRect = targetBanner.getBoundingClientRect();
        endX = tgtRect.left + tgtRect.width / 2;
        endY = tgtRect.top + tgtRect.height / 2;
    }

    var iconSrc = type === 'ruby'
        ? 'assets/images_webp/ui/icon_ruby.webp'
        : (type === 'energy' ? 'assets/images_webp/ui/icon_nangluong.webp' : 'assets/images_webp/ui/icon_glod.webp');
    var badgeColor = type === 'ruby' ? '#1e88e5' : (type === 'energy' ? '#2e7d32' : '#f57f17');

    // Chùm đồng xu / năng lượng bung tỏa rồi hút cong về HUD kiểu Flambé
    var count = type === 'ruby'
        ? Math.min(Math.max(1, amount), 3)
        : (type === 'energy'
            ? Math.min(Math.max(1, Math.ceil(amount / 8)), 4)
            : (amount <= 1 ? 1 : Math.min(Math.max(2, Math.round(amount / 15)), 4)));

    var basePerPiece = Math.floor(amount / count);
    var remainder = amount - basePerPiece * count;

    for (let i = 0; i < count; i++) {
        let pieceVal = basePerPiece + (i === count - 1 ? remainder : 0);
        if (pieceVal <= 0) pieceVal = 1;

        _activeFlyingCurrencyCount++;
        let launchPiece = () => {
            let coin = document.createElement('img');
            coin.src = iconSrc;
            coin.className = 'flying-currency';

            let angle = (i / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
            let burstRadius = 18 + Math.random() * 12;
            let burstX = directLift ? 0 : Math.cos(angle) * burstRadius;
            let burstY = directLift ? -18 : Math.sin(angle) * burstRadius;
            let sx = startX;
            let sy = startY;

            coin.style.left = sx + 'px';
            coin.style.top = sy + 'px';
            document.body.appendChild(coin);

            // Tạo số tiền (+X) bay lên lần lượt theo từng đồng xu
            let numTag = document.createElement('div');
            numTag.textContent = '+' + pieceVal;
            numTag.style.cssText = 'position:fixed;pointer-events:none;z-index:270001;font-family:"Baloo 2","Nunito",sans-serif;' +
                'font-weight:800;font-size:12px;line-height:16px;padding:0 4px;border-radius:4px;color:#fff;' +
                'background:' + badgeColor + ';box-shadow:0 2px 4px rgba(0,0,0,0.3);' +
                'left:' + (sx + burstX * 0.6) + 'px;top:' + (sy - 8) + 'px;';
            document.body.appendChild(numTag);

            safeAnimate(numTag, [
                { transform: 'translate(-50%, 0) scale(0.85)', opacity: 1 },
                { transform: 'translate(-50%, -28px) scale(1.06)', opacity: 0 }
            ], { duration: 460, easing: 'ease-out' }, function () {
                numTag.remove();
            });

            let dx = endX - sx;
            let dy = endY - sy;
            let arcX = dx * 0.42 + (directLift ? 0 : (i % 2 === 0 ? -24 : 24));
            let arcY = dy * 0.38 - 28;
            let startScale = directLift ? 0.86 : 0.45;

            safeAnimate(coin, [
                { transform: 'translate(-50%, -50%) scale(' + startScale + ')', opacity: 1 },
                { transform: 'translate(calc(-50% + ' + burstX + 'px), calc(-50% + ' + burstY + 'px)) scale(1.14)', opacity: 1, offset: 0.22 },
                { transform: 'translate(calc(-50% + ' + arcX + 'px), calc(-50% + ' + arcY + 'px)) scale(1.06)', opacity: 1, offset: 0.56 },
                { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(0.62)', opacity: 0 }
            ], { duration: 500, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }, function () {
                coin.remove();
                _activeFlyingCurrencyCount = Math.max(0, _activeFlyingCurrencyCount - 1);
                playCoinChime(i);
                if (targetBanner) {
                    safeAnimate(targetBanner, [
                        { transform: 'scale(1)' },
                        { transform: 'scale(1.14)' },
                        { transform: 'scale(1)' }
                    ], { duration: 150, easing: 'ease-out' });
                }
            });
        };

        if (directLift && i === 0) {
            launchPiece();
        } else {
            setTimeout(launchPiece, i * 55);
        }
    }
}

function getItemImagePath(id) {
    if (!id) return '';
    if (id.indexOf('board_coin_lv') === 0) {
        return 'assets/images_webp/items/icon_coin_lv' + (parseInt(id.split('_lv')[1], 10) || 1) + '.webp';
    }
    if (id.indexOf('board_energy_lv') === 0) {
        return 'assets/images_webp/items/icon_nangluong_lv' + (parseInt(id.split('_lv')[1], 10) || 1) + '.webp';
    }
    return 'assets/images_webp/items/' + id + '.webp';
}

// ==========================================
// HỒI NĂNG LƯỢNG THEO TƯƠNG TÁC (TỰ ĐỘNG +1 SAU MỖI 30S TƯƠNG TÁC TÍCH CỰC)
// Năng lượng chỉ hồi khi người chơi tương tác với game.
// Nếu sau 30s người chơi không tương tác, bộ đếm dừng lại chờ tương tác rồi mới đếm tiếp.
// ==========================================
var lastUserInteractionTs = Date.now();

function recordUserInteraction() {
    lastUserInteractionTs = Date.now();
}

if (typeof window !== 'undefined') {
    ['pointerdown', 'touchstart', 'mousedown', 'keydown'].forEach(function (evt) {
        window.addEventListener(evt, recordUserInteraction, { passive: true });
    });
}

function isUserInteracting() {
    var intervalSec = (typeof getEnergyRegenSec === 'function') ? getEnergyRegenSec() : ENERGY_REGEN_SEC;
    return (Date.now() - lastUserInteractionTs) <= (intervalSec * 1000);
}

function applyElapsedEnergyRegen(showEffects) {
    var maxE = getMaxEnergy();
    var intervalSec = (typeof getEnergyRegenSec === 'function') ? getEnergyRegenSec() : ENERGY_REGEN_SEC;
    if (playerEnergy >= maxE) {
        regenSecLeft = intervalSec;
        if (typeof SAVE !== 'undefined' && SAVE) SAVE.lastEnergyTs = Date.now();
        return 0;
    }
    if (typeof calcIdleEnergyRegen !== 'function') return 0;
    var res = calcIdleEnergyRegen(playerEnergy, maxE);
    regenSecLeft = res.secLeft;
    if (res.added > 0) {
        playerEnergy = Math.min(maxE, playerEnergy + res.added);
        if (typeof SAVE !== 'undefined' && SAVE) SAVE.energy = playerEnergy;
        if (typeof saveGame === 'function') saveGame();
        if (typeof updateUIStats === 'function') updateUIStats();
        if (showEffects && energyUI) {
            energyUI.innerText = playerEnergy;
            safeAnimate(energyUI, [
                { transform: 'scale(1)' },
                { transform: 'scale(1.25)', color: '#ffb300' },
                { transform: 'scale(1)' }
            ], { duration: 320, easing: 'ease-out' });
        }
        var energyBanner = showEffects ? document.getElementById('btn-refill-energy') : null;
        if (energyBanner) {
            triggerParticleBurst(energyBanner, ['#fff700', '#ffd54f', '#ffeb3b', '#ffffff']);
            var icon = energyBanner.querySelector('.hud-stat-icon');
            if (icon) {
                safeAnimate(icon, [
                    { transform: 'scale(1)' },
                    { transform: 'scale(1.3) rotate(-10deg)' },
                    { transform: 'scale(1) rotate(0deg)' }
                ], { duration: 350, easing: 'cubic-bezier(.2,.85,.32,1.2)' });
            }
        }
    }
    return res.added;
}

function tickEnergyRegen() {
    applyElapsedEnergyRegen(true);
    if (typeof tickBoardBubbles === 'function') {
        tickBoardBubbles();
    }
    if (typeof tickBoardAutoGenerators === 'function') {
        tickBoardAutoGenerators();
    }
    if (typeof tickUndoSellCountdown === 'function') {
        tickUndoSellCountdown();
    }

    if (energyTimerUI) {
        energyTimerUI.style.display = 'none';
    }
}
setInterval(tickEnergyRegen, 1000);
if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
        if (!document.hidden) {
            applyElapsedEnergyRegen(false);
        }
    });
}

// ==========================================
// HỆ THỐNG NHÂN VẬT ĐỒNG HÀNH TRÊN ĐỈNH KHUNG BÀN CỜ
// Nhân vật luôn xuất hiện phía trên khung trò chơi và trò chuyện với khán giả theo kịch bản 45 Level
// ==========================================
var npcAvatarBtn = document.getElementById('npc-avatar-btn');
var npcAvatarImg = document.getElementById('npc-avatar-img');
var npcMoodDot = document.getElementById('npc-mood-dot');
var npcSpeakerName = document.getElementById('npc-speaker-name');
var npcSpeechBubble = document.getElementById('npc-speech-bubble');
var npcSpeechText = document.getElementById('npc-speech-text');
var npcBubbleTimer = null;
var currentNpcIndex = 0;
var levelIntroShown = false;
var tutMergeCount = 0;
var tutDeliveredOnce = false;
var tutNewGenTapped = false;

// =============================================================================
// HỆ THỐNG HOẠT ẢNH SPRITESHEET ĐA THÚ CƯNG (PET SPRITESHEET ANIMATIONS)
// =============================================================================
var PET_ANIMATION_CONFIGS = {
    'character01': {
        idle: {
            sheet: 'assets/images_webp/npc_sheets/golden1_anim1.webp',
            frames: 24, frameW: 180, frameH: 224, cols: 5, rows: 5, fps: 8
        },
        action: {
            sheet: 'assets/images_webp/npc_sheets/golden1_anim2.webp',
            frames: 25, frameW: 180, frameH: 224, cols: 5, rows: 5, fps: 8
        }
    },
    'character04': {
        idle: {
            sheet: 'assets/images_webp/npc_sheets/poodle_anim1.webp',
            frames: 24, frameW: 140, frameH: 200, cols: 5, rows: 5, fps: 8
        },
        action: {
            sheet: 'assets/images_webp/npc_sheets/poodle_anim2.webp',
            frames: 25, frameW: 140, frameH: 200, cols: 5, rows: 5, fps: 8
        }
    },
    'character03': {
        idle: {
            sheet: 'assets/images_webp/npc_sheets/bulldog_anim1.webp',
            frames: 24, frameW: 174, frameH: 205, cols: 5, rows: 5, fps: 8
        },
        action: {
            sheet: 'assets/images_webp/npc_sheets/bulldog_anim2.webp',
            frames: 25, frameW: 174, frameH: 205, cols: 5, rows: 5, fps: 8
        }
    },
    'character10': {
        idle: {
            sheet: 'assets/images_webp/npc_sheets/batu_anim1.webp',
            frames: 24, frameW: 200, frameH: 209, cols: 5, rows: 5, fps: 8
        },
        action: {
            sheet: 'assets/images_webp/npc_sheets/batu_anim2.webp',
            frames: 25, frameW: 200, frameH: 209, cols: 5, rows: 5, fps: 8
        }
    },
    'character07': {
        idle: {
            sheet: 'assets/images_webp/npc_sheets/meoanh_anim1.webp',
            frames: 24, frameW: 165, frameH: 189, cols: 5, rows: 5, fps: 8
        },
        action: {
            sheet: 'assets/images_webp/npc_sheets/meoanh_anim2.webp',
            frames: 25, frameW: 165, frameH: 189, cols: 5, rows: 5, fps: 8
        }
    },
    'character06': {
        idle: {
            sheet: 'assets/images_webp/npc_sheets/meoxiem_anim1.webp',
            frames: 24, frameW: 143, frameH: 220, cols: 5, rows: 5, fps: 8
        },
        action: {
            sheet: 'assets/images_webp/npc_sheets/meoxiem_anim2.webp',
            frames: 25, frameW: 143, frameH: 220, cols: 5, rows: 5, fps: 8
        }
    }
};

var _petSheetImages = {};
var _petSheetBottomTrimCache = {};
function getPetSheetImage(url) {
    if (!_petSheetImages[url]) {
        var img = new Image();
        img.src = url;
        _petSheetImages[url] = img;
    }
    return _petSheetImages[url];
}

// Đo phần khoảng trống trong suốt ở mép dưới của frame 0 để căn mọi NPC đứng chung 1 đường chân đế
function getPetSheetBottomTrim(sheetUrl, img, frameW, frameH) {
    var key = sheetUrl + '|' + frameW + 'x' + frameH;
    if (typeof _petSheetBottomTrimCache[key] === 'number') {
        return _petSheetBottomTrimCache[key];
    }
    if (!img || !img.complete || !frameW || !frameH) return 0;
    try {
        var off = document.createElement('canvas');
        off.width = frameW;
        off.height = frameH;
        var octx = off.getContext('2d');
        octx.drawImage(img, 0, 0, frameW, frameH, 0, 0, frameW, frameH);
        var data = octx.getImageData(0, 0, frameW, frameH).data;
        var bottomTrim = 0;
        for (var y = frameH - 1; y >= 0; y--) {
            var rowHasPixel = false;
            var rowOffset = y * frameW * 4;
            for (var x = 0; x < frameW; x++) {
                if (data[rowOffset + x * 4 + 3] > 18) {
                    rowHasPixel = true;
                    break;
                }
            }
            if (rowHasPixel) {
                bottomTrim = (frameH - 1) - y;
                break;
            }
        }
        _petSheetBottomTrimCache[key] = bottomTrim;
        return bottomTrim;
    } catch (e) {
        _petSheetBottomTrimCache[key] = 0;
        return 0;
    }
}
if (typeof window !== 'undefined') {
    window.getPetSheetBottomTrim = getPetSheetBottomTrim;
}

// Khởi tạo và kích hoạt tải trước các file sheet WebP
if (typeof window !== 'undefined') {
    Object.keys(PET_ANIMATION_CONFIGS).forEach(function (k) {
        var c = PET_ANIMATION_CONFIGS[k];
        if (c.idle) getPetSheetImage(c.idle.sheet);
        if (c.action) getPetSheetImage(c.action.sheet);
    });
}

// Tạo phần tử hiển thị thú cưng: Canvas hoạt ảnh mượt nếu có sheet, hoặc Thẻ Img tĩnh nếu chưa có
function createPetAvatarElement(petId, petName, defaultImgSrc) {
    var animCfg = PET_ANIMATION_CONFIGS[petId];
    if (!animCfg || !animCfg.idle) {
        var img = document.createElement('img');
        img.className = 'pet-group-avatar-img';
        img.src = defaultImgSrc || ('assets/images_webp/ui/' + (petId || 'character01') + '.webp');
        img.alt = petName || 'Bạn đồng hành';
        return {
            element: img,
            playAction: function () {}
        };
    }

    var canvas = document.createElement('canvas');
    canvas.className = 'pet-group-avatar-canvas';
    var defaultCfg = animCfg.idle;
    var maxFrameW = animCfg.action ? Math.max(defaultCfg.frameW, animCfg.action.frameW) : defaultCfg.frameW;
    var maxFrameH = animCfg.action ? Math.max(defaultCfg.frameH, animCfg.action.frameH) : defaultCfg.frameH;
    canvas.width = maxFrameW;
    canvas.height = maxFrameH;
    var ctx = canvas.getContext('2d');

    var currentAnimKey = 'idle';
    var currentCfg = animCfg.idle;
    var currentImg = getPetSheetImage(currentCfg.sheet);
    var currentFrame = 0;
    var lastTime = 0;
    var actionLoopsLeft = 0;
    var cycleCount = 0;
    var rafId = null;

    // Thời gian đứng yên ban đầu lệch pha cho từng NPC (0s, 1s, 2s, 3s, 4s, 5s)
    // Sau khi hết thời gian đứng yên -> luân phiên diễn anim 1 (idle) và thi thoảng diễn anim 2 (action - vẫy chào) -> đứng yên 8s lặp lại
    var DEFAULT_INITIAL_REST_BY_NPC = {
        'character01': 0,
        'character04': 1,
        'character03': 2,
        'character10': 3,
        'character07': 4,
        'character06': 5
    };
    var boardNpcCfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG && MYCAMP_CONFIG.boardNpcDisplay && MYCAMP_CONFIG.boardNpcDisplay[petId])
        ? MYCAMP_CONFIG.boardNpcDisplay[petId]
        : null;
    var initRestSec = (boardNpcCfg && typeof boardNpcCfg.initialRestSec === 'number')
        ? boardNpcCfg.initialRestSec
        : (DEFAULT_INITIAL_REST_BY_NPC[petId] !== undefined ? DEFAULT_INITIAL_REST_BY_NPC[petId] : 2);
    var loopRestSec = (boardNpcCfg && typeof boardNpcCfg.loopRestSec === 'number')
        ? boardNpcCfg.loopRestSec
        : 8;
    var waveChance = (boardNpcCfg && typeof boardNpcCfg.waveChance === 'number')
        ? boardNpcCfg.waveChance
        : 0.45;

    var INITIAL_REST_MS = Math.max(0, initRestSec * 1000);
    var LOOP_REST_MS = Math.max(1000, loopRestSec * 1000);
    var IDLE_LOOPS_PER_CYCLE = 2;
    var isResting = (INITIAL_REST_MS > 0);
    var currentRestTargetMs = INITIAL_REST_MS;
    var restStartTime = 0;
    var idleLoopsLeft = IDLE_LOOPS_PER_CYCLE;

    function switchToAnim(key) {
        if (key === 'action' && animCfg.action) {
            var actImg = getPetSheetImage(animCfg.action.sheet);
            if (actImg && actImg.complete) {
                currentAnimKey = 'action';
                currentCfg = animCfg.action;
                currentImg = actImg;
                currentFrame = 0;
                actionLoopsLeft = 1;
                return true;
            }
        }
        currentAnimKey = 'idle';
        currentCfg = animCfg.idle;
        currentImg = getPetSheetImage(currentCfg.sheet);
        currentFrame = 0;
        idleLoopsLeft = IDLE_LOOPS_PER_CYCLE;
        return false;
    }

    function render(time) {
        if (!canvas.isConnected) {
            if (rafId) cancelAnimationFrame(rafId);
            return;
        }

        rafId = requestAnimationFrame(render);
        if (document.hidden) return;
        // Tạm dừng vẽ canvas NPC bàn cờ khi đang ở Trại của tôi hoặc đang mở popup/minigame che kín
        var campScr = document.getElementById('my-camp-screen');
        if ((campScr && campScr.style.display !== 'none') || document.getElementById('honey-minigame-overlay')) {
            return;
        }
        if (!currentImg.complete) return;

        if (isResting) {
            if (!restStartTime) restStartTime = time;
            var restElapsed = time - restStartTime;
            if (restElapsed >= currentRestTargetMs) {
                isResting = false;
                currentRestTargetMs = LOOP_REST_MS;
                cycleCount++;
                // Thi thoảng diễn anim số 2 (vẫy chào): xen kẽ tự nhiên theo xác suất ~45% hoặc mỗi chu kỳ chẵn
                var shouldWave = !!(animCfg.action && ((cycleCount % 2 === 0) || Math.random() < waveChance));
                if (!shouldWave || !switchToAnim('action')) {
                    switchToAnim('idle');
                }
                lastTime = time;
            } else {
                // Giữ frame 0 của idle và thở nhẹ theo nhịp sin (~2.8s/nhịp) ở 15 FPS để giảm tải CPU/GPU
                if (time - lastTime < 66) return;
                lastTime = time;
                var idleCfg = animCfg.idle;
                var idleImg = getPetSheetImage(idleCfg.sheet);
                if (!idleImg.complete) return;
                var breath = Math.sin((restElapsed / 1000) * (Math.PI * 2 / 2.8));
                var scaleY = 1 + breath * 0.016;
                var scaleX = 1 - breath * 0.008;
                var dyTrimRest = getPetSheetBottomTrim(idleCfg.sheet, idleImg, idleCfg.frameW, idleCfg.frameH);
                var dxRest = Math.round((canvas.width - idleCfg.frameW) / 2);
                var dyRest = (canvas.height - idleCfg.frameH) + dyTrimRest;

                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.save();
                ctx.translate(canvas.width / 2, canvas.height);
                ctx.scale(scaleX, scaleY);
                ctx.drawImage(
                    idleImg,
                    0, 0, idleCfg.frameW, idleCfg.frameH,
                    -canvas.width / 2 + dxRest, -canvas.height + dyRest, idleCfg.frameW, idleCfg.frameH
                );
                ctx.restore();
                return;
            }
        }

        var fps = currentCfg.fps || 8;
        if (time - lastTime < (1000 / fps)) return;
        lastTime = time;

        var col = currentFrame % currentCfg.cols;
        var row = Math.floor(currentFrame / currentCfg.cols);
        var sx = col * currentCfg.frameW;
        var sy = row * currentCfg.frameH;
        var dyTrim = getPetSheetBottomTrim(currentCfg.sheet, currentImg, currentCfg.frameW, currentCfg.frameH);
        var dx = Math.round((canvas.width - currentCfg.frameW) / 2);
        var dy = (canvas.height - currentCfg.frameH) + dyTrim;

        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(currentImg, sx, sy, currentCfg.frameW, currentCfg.frameH, dx, dy, currentCfg.frameW, currentCfg.frameH);

        currentFrame++;
        if (currentFrame >= currentCfg.frames) {
            currentFrame = 0;
            if (currentAnimKey === 'action') {
                actionLoopsLeft--;
                if (actionLoopsLeft <= 0) {
                    switchToAnim('idle');
                    isResting = true;
                    currentRestTargetMs = LOOP_REST_MS;
                    restStartTime = time;
                }
            } else {
                idleLoopsLeft--;
                if (idleLoopsLeft <= 0) {
                    isResting = true;
                    currentRestTargetMs = LOOP_REST_MS;
                    restStartTime = time;
                }
            }
        }
    }

    rafId = requestAnimationFrame(render);

    function playAction(loops) {
        if (!animCfg.action) return;
        if (switchToAnim('action')) {
            actionLoopsLeft = Math.max(1, loops || 1);
            isResting = false;
            lastTime = performance.now();
        }
    }

    return {
        element: canvas,
        playAction: playAction
    };
}

function updateCompanionAvatar() {
    var activeId = (typeof SAVE !== 'undefined' && SAVE && SAVE.activePet) ? SAVE.activePet : 'character01';
    var pet = (typeof PET_CHARACTERS !== 'undefined') ? PET_CHARACTERS.find(function (p) { return p.id === activeId; }) : null;
    var imgPath = pet ? pet.img : ('assets/images_webp/ui/' + activeId + '.webp');
    var petName = pet ? pet.name : 'Bạn đồng hành';
    var container = document.getElementById('npc-avatar-btn');
    if (container) {
        container.innerHTML = '';
        var av = createPetAvatarElement(activeId, petName, imgPath);
        container.appendChild(av.element);
    }
}
window.updateCompanionAvatar = updateCompanionAvatar;

// =============================================================================
// HỆ THỐNG THOẠI & ĐẶT ĐƠN ĐA THÚ CƯNG (MULTI-PET DIALOGUE & SPEECH)
// =============================================================================
var PET_DIALOGUES = {
    'character01': {
        name: 'Golden',
        sound: 'Gâu gâu!',
        requests: [
            'Tuyệt lắm bạn ơi! Chầm chậm thôi, từng cọc lều một, mình ghép {item} nhé!',
            'Gâu gâu! Kỹ năng hướng đạo cơ bản: chuẩn bị {item} cho Lều Chính nào!',
            'Cố lên bạn ơi! Có {item} là Bãi Cỏ Ven Suối ấm cúng hẳn lên!'
        ],
        thanks: [
            'Tuyệt lắm bạn ơi! {item} chuẩn hướng đạo sinh luôn!',
            'Gâu! Từng cọc lều một, khu trại của ông nội hồi sinh nhờ bạn cả đấy!',
            'Ấm áp quá! Mọi vị khách ghé trại sẽ mê chiếc {item} này lắm!'
        ]
    },
    'character04': {
        name: 'Poodle',
        sound: 'Áng áng~',
        requests: [
            'Ôi, sắc màu của {item} hợp với ánh nắng chiều bên bờ suối quá!',
            'Glamping chữa lành là phải có {item} thật tinh tế bạn ơi~',
            'Áng áng~ Giúp mình hoàn thiện Góc Tiệc Trà bằng {item} nghệ thuật nhé!'
        ],
        thanks: [
            'Ôi tuyệt tác! {item} đặt dưới dây đèn vàng lung linh như tranh vẽ!',
            'Áng áng~ Gu thẩm mỹ của bạn đỉnh thật đấy, tâm hồn mình được chữa lành rồi!',
            'Thơm và đẹp quá! {item} làm góc Glamping của chúng mình sang hẳn lên!'
        ]
    },
    'character03': {
        name: 'Bulldog',
        sound: 'Hực!',
        requests: [
            'Cứ để anh đóng cái cầu gỗ này! Còn em lo chuẩn bị {item} cho nóng nhé!',
            'Hực! Đồ trại là phải chắc chắn! Đưa anh {item} để anh gia cố Bếp Đá nào!',
            'Làm việc nặng là phải chất lượng! Ghép giúp anh {item} chuẩn bài nhé!'
        ],
        thanks: [
            'Hực! Chắc như bàn thạch! {item} này đúng chuẩn thợ mộc kiêm bếp trưởng!',
            'Ngon lành! Có {item} rồi, tối nay anh nướng Pizza đãi cả trại!',
            'Đáng mặt đàn em! {item} vừa bền vừa xịn, anh rất ưng!'
        ]
    },
    'character10': {
        name: 'Ba Tư',
        sound: 'Meo~',
        requests: [
            'Meo~ Đừng giẫm lên khóm nấm đỏ ấy chứ, mang {item} lại đây đúng điệu nào!',
            'Purr... Hệ sinh thái rừng thông cần {item} để thu hoạch bền vững nhé~',
            'Nhẹ tay thôi bạn ơi~ Chuẩn bị {item} thanh lịch cho Vườn Nấm Đỏ của tôi nào!'
        ],
        thanks: [
            'Meo~ Chu đáo lắm, {item} này đạt chuẩn kiểm lâm rừng thông của tôi rồi đó!',
            'Purr... Hương rừng thông hòa cùng {item} thật thanh khiết làm sao~',
            'Tuy lúc đầu tôi hơi khó tính, nhưng tài ghép {item} của bạn làm tôi nể rồi đấy!'
        ]
    },
    'character07': {
        name: 'Mèo Anh',
        sound: 'Meo!',
        requests: [
            'Khách đông thế này là hốt bạc rồi! Giao nhanh {item}, tôi thưởng thêm quà nhé!',
            'Meo! Quầy Tiếp Tế đang cháy hàng {item}, đối tác uy tín mau tiếp ứng nào!',
            'Thương vụ lớn đây! Hoàn thành {item} tôi bật mí lối qua Dốc Sương Mù Bắc!'
        ],
        thanks: [
            'Hốt bạc rồi đối tác ơi! {item} vừa lên kệ là khách VIP chốt đơn ngay!',
            'Meo meo! Làm ăn với bạn chỉ có phát tài! Nhận phần thưởng hậu hĩnh nè!',
            'Đúng chuẩn thương nhân sành ăn! {item} thượng hạng thế này mới xứng tầm!'
        ]
    },
    'character06': {
        name: 'Xiêm',
        sound: 'Meow!',
        requests: [
            'Đằng sau màn sương mù luôn là bầu trời sao đẹp nhất. Cùng chuẩn bị {item} nhé?',
            'Meow! Để chinh phục Đỉnh Rừng Thông & Đài Thiên Văn, chúng ta cần {item}!',
            'Gió đêm trên đỉnh núi đã nổi, hãy ghép {item} cho chuyến săn sao đêm nay!'
        ],
        thanks: [
            'Meow! Sắc sảo lắm! Có {item} rồi, bầu trời sao đêm nay thuộc về chúng ta!',
            'Điềm tĩnh và chuẩn xác! {item} đã sẵn sàng cho Chuyến Thám Hiểm đỉnh cao!',
            'Tuyệt đẹp! Từ Đài Thiên Văn nhìn xuống, hành trình của bạn tỏa sáng như vì sao!'
        ]
    }
};

function getPetOrderDialogue(orderId, petId) {
    var pId = petId || (typeof SAVE !== 'undefined' && SAVE && SAVE.activePet) || 'character01';
    var petData = PET_DIALOGUES[pId] || PET_DIALOGUES['character01'];
    var soundPrefix = (petData && petData.sound) ? (petData.sound + ' ') : '';

    if (typeof ITEM_STORY_DIALOGUES !== 'undefined' && orderId && ITEM_STORY_DIALOGUES[orderId]) {
        var baseStory = ITEM_STORY_DIALOGUES[orderId];
        // Nếu người chơi chọn thú cưng khác Golden, xen kẽ câu thoại mang đậm cá tính thú cưng (45%) và câu dẫn vật phẩm kèm tiếng kêu (55%)
        if (pId !== 'character01' && Math.random() < 0.45 && petData && Array.isArray(petData.requests) && petData.requests.length) {
            var itemName = (typeof getItemDisplayName === 'function') ? getItemDisplayName(orderId) : 'vật phẩm';
            return petData.requests[Math.floor(Math.random() * petData.requests.length)].replace('{item}', itemName);
        }
        if (baseStory.indexOf(petData.sound) === 0) return baseStory;
        return soundPrefix + baseStory;
    }

    var fallbackName = (typeof getItemDisplayName === 'function') ? getItemDisplayName(orderId) : 'vật phẩm';
    var reqs = petData.requests;
    var raw = reqs[Math.floor(Math.random() * reqs.length)];
    return raw.replace('{item}', fallbackName);
}
window.getPetOrderDialogue = getPetOrderDialogue;

function getPetThankDialogue(petId, orderId) {
    var pId = petId || (typeof SAVE !== 'undefined' && SAVE && SAVE.activePet) || 'character01';
    var petData = PET_DIALOGUES[pId] || PET_DIALOGUES['character01'];
    var itemName = (typeof getItemDisplayName === 'function') ? getItemDisplayName(orderId) : 'món đồ';
    var thks = petData.thanks;
    var raw = thks[Math.floor(Math.random() * thks.length)];
    return raw.replace('{item}', itemName);
}
window.getPetThankDialogue = getPetThankDialogue;

function isNpcSpeechEnabled() {
    return !!(typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.showNpcSpeechBubble === true);
}

function isBoardHintsEnabled() {
    return !!(typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.showBoardHints === true);
}

function setPetSpeech(petId, speechText, autoHideMs, options) {
    if (!isNpcSpeechEnabled()) {
        hideNpcBubble();
        return;
    }
    var pId = petId || (typeof SAVE !== 'undefined' && SAVE && SAVE.activePet) || 'character01';
    var pet = (typeof PET_CHARACTERS !== 'undefined') ? PET_CHARACTERS.find(function (p) { return p.id === pId; }) : null;

    // Tìm phần tử avatar của con vật tương ứng trên màn hình để đặt bong bóng lên đúng trên đầu
    var groupEl = document.querySelector('.pet-order-group[data-pet-id="' + pId + '"]');
    var targetWrap = groupEl ? groupEl.querySelector('.pet-group-avatar-wrap') : null;
    if (!targetWrap) {
        targetWrap = document.querySelector('.pet-group-avatar-wrap') || document.getElementById('npc-avatar-btn');
    }

    if (npcBubbleTimer) {
        clearTimeout(npcBubbleTimer);
        npcBubbleTimer = null;
    }
    if (document.getElementById('modal-overlay')) {
        hideNpcBubble();
        return;
    }

    if (!npcSpeechBubble) npcSpeechBubble = document.getElementById('npc-speech-bubble');
    if (!npcSpeechText) npcSpeechText = document.getElementById('npc-speech-text');

    var allowFullText = !!(options && options.noTruncate);
    var isGuide = !!(options && options.isGuide);
    if (speechText && typeof speechText === 'string') {
        speechText = speechText.trim();
        // Giới hạn cứng câu thoại tối đa 80 ký tự (riêng câu hướng dẫn chạm item giữ trọn đủ ý)
        var maxLen = allowFullText ? 140 : 80;
        if (speechText.length > maxLen) {
            speechText = speechText.slice(0, maxLen - 3).trim() + '...';
        }
    }

    if (speechText && npcSpeechBubble && npcSpeechText) {
        npcSpeechText.textContent = speechText;
        npcSpeechBubble.classList.toggle('is-item-guide', isGuide);
        // Luôn giữ bong bóng thoại cố định trong #scene-right-column để không bị nhảy vị trí hay bị xóa khi renderOrders()
        var rightCol = document.getElementById('scene-right-column');
        if (rightCol && npcSpeechBubble.parentNode !== rightCol) {
            rightCol.appendChild(npcSpeechBubble);
        }
        npcSpeechBubble.style.display = 'flex';

        // Tắt talking trên các con vật khác, chỉ bật cho con vật đang nói
        document.querySelectorAll('.pet-group-avatar-wrap.talking').forEach(function (el) {
            el.classList.remove('talking');
        });
        if (targetWrap) {
            targetWrap.classList.add('talking');
        }

        if (autoHideMs && autoHideMs > 0) {
            npcBubbleTimer = setTimeout(hideNpcBubble, autoHideMs);
        }
    } else {
        hideNpcBubble();
    }
}
window.setPetSpeech = setPetSpeech;

function getNpcById(npcId) {
    return (typeof NPC_CHARACTERS !== 'undefined' && NPC_CHARACTERS[npcId])
        ? NPC_CHARACTERS[npcId]
        : { id: 'gau', name: 'Cắm Trại Viên', avatar: 'assets/images_webp/ui/character01.webp' };
}

function getNextNpcId() {
    var order = (typeof NPC_ORDER !== 'undefined') ? NPC_ORDER : ['gau', 'cao', 'de'];
    currentNpcIndex = (currentNpcIndex + 1) % order.length;
    return order[currentNpcIndex];
}

function getCurrentNpcId() {
    var order = (typeof NPC_ORDER !== 'undefined') ? NPC_ORDER : ['gau', 'cao', 'de'];
    return order[currentNpcIndex % order.length];
}

function clearTutorialHand() {
    var old = document.getElementById('tutorial-hand');
    if (old) {
        try {
            var anims = old.getAnimations ? old.getAnimations() : [];
            for (var i = 0; i < anims.length; i++) {
                if (anims[i] && anims[i].cancel) anims[i].cancel();
            }
        } catch (e) {}
        old.remove();
    }
    var oldArrow = document.getElementById('ftue-drag-arrow-svg');
    if (oldArrow) oldArrow.remove();
    document.querySelectorAll('.hint-pulse').forEach(function (el) {
        if (!el.classList.contains('cell')) el.classList.remove('hint-pulse');
    });
}

function showTutorialHandTap(targetEl, targetType, forceShow) {
    clearTutorialHand();
    var allowTut = !!forceShow || (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.isLv1TutorialActive === 'function' && ONBOARDING.isLv1TutorialActive());
    if (!allowTut && !isBoardHintsEnabled()) return;
    if (!targetEl) return;
    var rect = targetEl.getBoundingClientRect();
    if (!rect.width) return;
    var hand = document.createElement('div');
    hand.id = 'tutorial-hand';
    if (targetType) hand._targetType = targetType;
    var img = document.createElement('img');
    img.src = 'assets/images_webp/ui/icon_hand.webp';
    img.alt = '';
    img.className = 'tutorial-hand-img';
    hand.appendChild(img);
    hand.style.left = (rect.left + rect.width * 0.5) + 'px';
    hand.style.top = (rect.top + rect.height * 0.5) + 'px';
    document.body.appendChild(hand);
    hand.animate([
        { transform: 'translate(-25%, -20%) scale(1)' },
        { transform: 'translate(-25%, -34%) scale(0.9)' },
        { transform: 'translate(-25%, -20%) scale(1)' }
    ], { duration: 850, iterations: Infinity, easing: 'ease-in-out' });
}

function showTutorialHandDrag(fromEl, toEl, forceShow) {
    clearTutorialHand();
    var allowTut = !!forceShow || (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.isLv1TutorialActive === 'function' && ONBOARDING.isLv1TutorialActive());
    if (!allowTut && !isBoardHintsEnabled()) return;
    if (!fromEl || !toEl) return;
    var r1 = fromEl.getBoundingClientRect();
    var r2 = toEl.getBoundingClientRect();
    if (!r1.width || !r2.width) return;
    var x1 = r1.left + r1.width * 0.5;
    var y1 = r1.top + r1.height * 0.5;
    var x2 = r2.left + r2.width * 0.5;
    var y2 = r2.top + r2.height * 0.5;
    var dx = x2 - x1;
    var dy = y2 - y1;

    var hand = document.createElement('div');
    hand.id = 'tutorial-hand';
    var img = document.createElement('img');
    img.src = 'assets/images_webp/ui/icon_hand.webp';
    img.alt = '';
    img.className = 'tutorial-hand-img';
    hand.appendChild(img);
    hand.style.left = x1 + 'px';
    hand.style.top = y1 + 'px';
    document.body.appendChild(hand);
    hand.animate([
        { transform: 'translate(-25%, -20%) scale(1)', opacity: 0.95 },
        { transform: 'translate(calc(-25% + ' + dx + 'px), calc(-20% + ' + dy + 'px)) scale(0.94)', opacity: 1 },
        { transform: 'translate(calc(-25% + ' + dx + 'px), calc(-20% + ' + dy + 'px)) scale(0.88)', opacity: 0 }
    ], { duration: 1350, iterations: Infinity, easing: 'ease-in-out' });
}

function setNpcState(npcId, moodEmoji, speechText, autoHideMs) {
    var pId = (typeof SAVE !== 'undefined' && SAVE && SAVE.activePet) ? SAVE.activePet : 'character01';
    setPetSpeech(pId, speechText, autoHideMs);
}

function hideNpcBubble() {
    if (npcBubbleTimer) {
        clearTimeout(npcBubbleTimer);
        npcBubbleTimer = null;
    }
    if (npcSpeechBubble) {
        npcSpeechBubble.style.display = 'none';
        npcSpeechBubble.classList.remove('is-item-guide');
    }
    document.querySelectorAll('.pet-group-avatar-wrap.talking').forEach(function (el) {
        el.classList.remove('talking');
    });
    if (npcAvatarBtn) npcAvatarBtn.classList.remove('talking');
}

function buildOrderItemGuideSpeech(itemId) {
    if (!itemId) return '';
    var lv = (typeof itemLv === 'function') ? itemLv(itemId) : (parseInt(String(itemId).split('_lv')[1], 10) || 1);
    var ln = (typeof itemLine === 'function') ? itemLine(itemId) : String(itemId).split('_lv')[0];
    var cleanName = '';
    if (typeof I18N !== 'undefined' && typeof I18N.getItemName === 'function') {
        cleanName = I18N.getItemName(itemId);
    } else if (typeof getItemCleanName === 'function') {
        cleanName = getItemCleanName(itemId);
    } else if (typeof getItemDisplayName === 'function') {
        cleanName = getItemDisplayName(itemId).replace(/\s*\(Lv\.\d+\)\s*$/, '');
    } else {
        cleanName = itemId;
    }

    var genId = (typeof getGeneratorForLine === 'function')
        ? getGeneratorForLine(ln)
        : ((typeof getChainGenerator === 'function') ? getChainGenerator(ln).id : 'generator_cooler');
    var genName = (typeof I18N !== 'undefined' && typeof I18N.getItemName === 'function')
        ? I18N.getItemName(genId)
        : ((typeof getChainGenerator === 'function') ? getChainGenerator(ln).name : genId);

    if (typeof I18N !== 'undefined' && typeof I18N.t === 'function') {
        var msg = I18N.t('npc.item_guide', { name: cleanName, lv: lv, gen: genName });
        if (msg && msg !== 'npc.item_guide') return msg;
    }
    return 'Món này là ' + cleanName + ' (Level ' + lv + '), nằm trong ' + genName + ' nhé!';
}

var activeGuidingLightCleanupFns = [];

function cleanupActiveGuidingLights() {
    while (activeGuidingLightCleanupFns.length > 0) {
        var fn = activeGuidingLightCleanupFns.pop();
        try { if (typeof fn === 'function') fn(); } catch (e) {}
    }
    document.querySelectorAll('.guiding-light-fx-node').forEach(function (el) {
        el.remove();
    });
    document.querySelectorAll('.gen-guiding-spotlight').forEach(function (el) {
        el.classList.remove('gen-guiding-spotlight');
    });
}

function findGeneratorTargetElementForItem(itemId) {
    if (!itemId) return null;
    var ln = (typeof itemLine === 'function') ? itemLine(itemId) : String(itemId).split('_lv')[0];
    var genId = (typeof getGeneratorForLine === 'function')
        ? getGeneratorForLine(ln)
        : ((typeof getChainGenerator === 'function') ? getChainGenerator(ln).id : null);
    if (!genId) return null;

    // 1. Ưu tiên tìm ô Máy phát đang nằm trên bàn chơi 7x9
    if (Array.isArray(boardData) && boardElement) {
        var genIdx = boardData.findIndex(function (c) {
            return c && c.id === genId && !c.isRock && !c.isLocked;
        });
        if (genIdx !== -1 && boardElement.children[genIdx]) {
            return { el: boardElement.children[genIdx], genId: genId, location: 'board' };
        }
    }

    // 2. Nếu Máy phát mới mở khóa đang nằm ở khay chờ bên trái NPC
    var pendingDockSlot = document.querySelector('.pending-gen-slot[data-gen-id="' + genId + '"]');
    if (pendingDockSlot) {
        return { el: pendingDockSlot, genId: genId, location: 'dock' };
    }

    // 3. Nếu Máy phát phụ đang được người chơi cất tạm trong Kho Đồ Tạm
    if (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.campStorage) && SAVE.campStorage.indexOf(genId) !== -1) {
        var storageBtn = document.getElementById('btn-storage');
        if (storageBtn) {
            return { el: storageBtn, genId: genId, location: 'storage' };
        }
    }

    return { el: null, genId: genId, location: 'locked' };
}

function flyGuidingLightToGenerator(sourceEl, itemId) {
    if (!sourceEl || !itemId) return;
    cleanupActiveGuidingLights();

    var found = findGeneratorTargetElementForItem(itemId);
    if (!found || !found.el) {
        if (found && found.genId && typeof showToast === 'function') {
            var genNameLocked = (typeof getItemCleanName === 'function') ? getItemCleanName(found.genId) : 'Máy phát mới';
            showToast('Nguồn phát: ' + genNameLocked + ' (chưa đặt trên bàn)');
        }
        return;
    }

    var targetEl = found.el;
    var srcRect = sourceEl.getBoundingClientRect();
    var tgtRect = targetEl.getBoundingClientRect();
    if (!srcRect.width || !tgtRect.width) return;

    // Nhún nhẹ ô nhiệm vụ khi phát tia sáng
    if (sourceEl.animate) {
        sourceEl.animate([
            { transform: 'scale(0.9)' },
            { transform: 'scale(1.12)' },
            { transform: 'scale(1)' }
        ], { duration: 240, easing: 'cubic-bezier(0.2, 0.9, 0.3, 1.2)' });
    }

    var x0 = srcRect.left + srcRect.width / 2;
    var y0 = srcRect.top + srcRect.height / 2;
    var x2 = tgtRect.left + tgtRect.width / 2;
    var y2 = tgtRect.top + tgtRect.height / 2;

    // Điểm uốn đường cong Bezier tạo quỹ đạo bay mềm mại tự nhiên
    var dx = x2 - x0;
    var dy = y2 - y0;
    var dist = Math.hypot(dx, dy) || 1;
    var curveSign = (dx >= 0) ? 1 : -1;
    var perpOffset = Math.min(68, Math.max(26, dist * 0.22)) * curveSign;
    var cx = (x0 + x2) * 0.5 + (-dy / dist) * perpOffset * 0.55;
    var cy = (y0 + y2) * 0.5 - Math.min(48, Math.max(18, dist * 0.14));

    var layer = document.createElement('div');
    layer.className = 'guiding-light-fx-node guiding-light-layer';
    document.body.appendChild(layer);

    // Đốm sáng dẫn đường chính (nhân trắng vàng rực + đuôi sao chổi)
    var orb = document.createElement('div');
    orb.className = 'guiding-light-orb';
    layer.appendChild(orb);

    var cancelled = false;
    var rafId = null;
    var spotlightTimer = null;

    var cleanupThisFlight = function () {
        cancelled = true;
        if (rafId) cancelAnimationFrame(rafId);
        if (spotlightTimer) clearTimeout(spotlightTimer);
        if (layer && layer.parentNode) layer.remove();
        targetEl.classList.remove('gen-guiding-spotlight');
    };
    activeGuidingLightCleanupFns.push(cleanupThisFlight);

    var duration = Math.min(720, Math.max(520, Math.round(dist * 1.65)));
    var startTs = null;
    var lastSparkTs = 0;

    function spawnTrailSpark(px, py, scaleMul) {
        var sp = document.createElement('span');
        sp.className = 'guiding-light-spark';
        var sz = (7 + Math.random() * 6.5) * (scaleMul || 1);
        var jx = (Math.random() - 0.5) * 9;
        var jy = (Math.random() - 0.5) * 9;
        sp.style.width = sz + 'px';
        sp.style.height = sz + 'px';
        sp.style.left = (px + jx) + 'px';
        sp.style.top = (py + jy) + 'px';
        layer.appendChild(sp);
        setTimeout(function () {
            if (sp.parentNode) sp.remove();
        }, 420);
    }

    function step(now) {
        if (cancelled) return;
        if (startTs === null) startTs = now;
        var rawT = Math.min(1, Math.max(0, (now - startTs) / duration));
        // Ease-in-out mượt mà, tăng tốc nhẹ về phía máy phát
        var t = rawT < 0.5
            ? 2 * rawT * rawT
            : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

        var inv = 1 - t;
        var bx = inv * inv * x0 + 2 * inv * t * cx + t * t * x2;
        var by = inv * inv * y0 + 2 * inv * t * cy + t * t * y2;

        // Góc tiếp tuyến để kéo đuôi sáng hướng đúng chiều bay
        var tx = 2 * inv * (cx - x0) + 2 * t * (x2 - cx);
        var ty = 2 * inv * (cy - y0) + 2 * t * (y2 - cy);
        var angleDeg = Math.atan2(ty, tx) * (180 / Math.PI);
        var orbScale = 0.85 + Math.sin(rawT * Math.PI) * 0.32;

        orb.style.transform = 'translate3d(' + bx + 'px,' + by + 'px,0) rotate(' + angleDeg + 'deg) scale(' + orbScale.toFixed(3) + ')';

        if (now - lastSparkTs >= 24) {
            lastSparkTs = now;
            spawnTrailSpark(bx, by, 1);
        }

        if (rawT < 1) {
            rafId = requestAnimationFrame(step);
        } else {
            if (orb.parentNode) orb.remove();

            // Hiệu ứng vòng sóng ánh sáng bung ra đúng tâm Máy phát khi chạm đích
            var ring = document.createElement('div');
            ring.className = 'guiding-light-impact-ring';
            ring.style.left = x2 + 'px';
            ring.style.top = y2 + 'px';
            layer.appendChild(ring);

            for (var k = 0; k < 7; k++) {
                spawnTrailSpark(x2 + (Math.random() - 0.5) * 26, y2 + (Math.random() - 0.5) * 26, 1.25);
            }

            targetEl.classList.remove('gen-guiding-spotlight');
            void targetEl.offsetWidth;
            targetEl.classList.add('gen-guiding-spotlight');

            if (found.location === 'storage' && typeof showToast === 'function') {
                var stGenName = (typeof getItemCleanName === 'function') ? getItemCleanName(found.genId) : 'Máy phát';
                showToast(stGenName + ' đang cất trong Kho Đồ Tạm!');
            } else if (found.location === 'dock' && typeof showToast === 'function') {
                var dkGenName = (typeof getItemCleanName === 'function') ? getItemCleanName(found.genId) : 'Máy phát mới';
                showToast('Hãy kéo ' + dkGenName + ' vào bàn chơi nhé!');
            }

            spotlightTimer = setTimeout(function () {
                targetEl.classList.remove('gen-guiding-spotlight');
                if (layer && layer.parentNode) layer.remove();
            }, 1650);
        }
    }

    rafId = requestAnimationFrame(step);
}

function highlightGeneratorForOrderItem(itemId, sourceEl) {
    if (sourceEl) {
        flyGuidingLightToGenerator(sourceEl, itemId);
        return;
    }
    if (!isBoardHintsEnabled()) return;
    if (!itemId) return;
    var found = findGeneratorTargetElementForItem(itemId);
    if (!found || !found.el) return;
    clearHintVisuals();
    found.el.classList.add('hint-pulse');
}

function clearHintVisuals() {
    clearTutorialHand();
    document.querySelectorAll('.pending-gen-slot.hint-pulse').forEach(function (el) {
        el.classList.remove('hint-pulse');
    });
    if (!boardElement) return;
    boardElement.querySelectorAll('.hint-pulse').forEach(c => c.classList.remove('hint-pulse'));
}

// =============================================================================
// HỆ THỐNG KỊCH BẢN CỐT TRUYỆN MỖI LEVEL (LEVEL STORY SEQUENCES)
// Hỗ trợ hiển thị chuỗi câu thoại chú chó dẫn dắt từng bước mở đầu màn chơi
// =============================================================================
var storySequenceTimer = null;
var storyStepIndex = 0;

function advanceStoryStep() {
    if (storySequenceTimer) {
        clearTimeout(storySequenceTimer);
        storySequenceTimer = null;
    }
    var dlg = (typeof LEVEL_STORY_DIALOGUES !== 'undefined') ? LEVEL_STORY_DIALOGUES[currentLevel] : null;
    var texts = (dlg && Array.isArray(dlg.texts) && dlg.texts.length) ? dlg.texts : (dlg && dlg.text ? [dlg.text] : []);
    var nextStep = storyStepIndex + 1;
    if (nextStep < texts.length) {
        showStoryStep(nextStep, texts, dlg);
    } else {
        storyStepIndex = 999;
        scheduleHint();
    }
}

function showStoryStep(step, texts, dlg) {
    storyStepIndex = step;
    var text = texts[step];
    var isLast = (step === texts.length - 1);

    if (isLast && currentLevel <= 10 && !tutNewGenTapped) {
        // Câu cuối hướng dẫn chạm nguồn phát: hiển thị bàn tay chỉ vào nguồn phát
        var genIdx = boardData.findIndex(function (c) {
            return c && GENERATORS[c.id] && !c.isLocked && !c.isRock;
        });
        if (genIdx !== -1 && boardElement.children[genIdx]) {
            var genCell = boardElement.children[genIdx];
            genCell.classList.add('hint-pulse');
            showTutorialHandTap(genCell);
        }
        setNpcState((dlg && dlg.npc) || 'gau', '', text, 0);
    } else {
        // Tự động chuyển câu thoại tiếp theo sau 3.8s hoặc khi người chơi chạm vào bong bóng thoại
        var autoHide = isLast ? 5500 : 3800;
        setNpcState((dlg && dlg.npc) || 'gau', '', text, autoHide);
        if (!isLast) {
            storySequenceTimer = setTimeout(function () {
                advanceStoryStep();
            }, 3800);
        }
    }
}

function playLevelStory(lvNum) {
    if (!isNpcSpeechEnabled() && !isBoardHintsEnabled()) return false;
    if (typeof LEVEL_STORY_DIALOGUES === 'undefined') return false;
    var dlg = LEVEL_STORY_DIALOGUES[lvNum];
    if (!dlg) return false;
    var texts = (dlg && Array.isArray(dlg.texts) && dlg.texts.length) ? dlg.texts : (dlg && dlg.text ? [dlg.text] : []);
    if (!texts.length) return false;

    clearHintVisuals();
    showStoryStep(0, texts, dlg);
    return true;
}

function updateEarlyLevelsTutorial() {
    if (currentLevel > 10 || levelWon || isAutoEnabled || document.getElementById('modal-overlay')) return false;

    // Nếu đang trong chuỗi câu thoại mở đầu (chưa tới câu cuối hướng dẫn thùng), không ngắt ngang
    var dlg = (typeof LEVEL_STORY_DIALOGUES !== 'undefined') ? LEVEL_STORY_DIALOGUES[currentLevel] : null;
    var texts = (dlg && Array.isArray(dlg.texts) && dlg.texts.length) ? dlg.texts : [];
    if (texts.length > 1 && storyStepIndex < texts.length - 1) {
        return true;
    }

    // Cấu hình hướng dẫn cho 10 level đầu:
    // - Lv 1..3: Làm quen Xe Kéo (generator_cooler)
    // - Lv 4..6: Mở Ba Lô Dã Ngoại (generator_backpack)
    // - Lv 7..9: Mở Thùng Bếp & Sinh Tồn (generator_crate)
    var targetGenMap = {
        1: { id: 'generator_cooler', npc: 'gau', emoji: '', key: 'intro_lv1', text: 'Chạm vào xe kéo để lấy đồ cắm trại và ghép hoàn thành nhiệm vụ bạn nhé.' },
        2: { id: 'generator_cooler', npc: 'gau', emoji: '', key: 'intro_lv2', text: 'Chạm Xe Kéo để ghép bàn gỗ và ghế tựa êm ái nào!' },
        3: { id: 'generator_cooler', npc: 'gau', emoji: '', key: 'intro_lv3', text: 'Chạm Xe Kéo dựng thêm bạt che lớn và lều trại ấm áp nhé!' },
        4: { id: 'generator_backpack', npc: 'cao', emoji: '', key: 'intro_lv4', text: 'Chạm Ba Lô để lấy bánh mì và pha cà phê ấm nóng nào!' },
        5: { id: 'generator_backpack', npc: 'cao', emoji: '', key: 'intro_lv5', text: 'Mở Ba Lô chuẩn bị búa cắm cọc và làm bữa ăn no nê bạn nhé!' },
        6: { id: 'generator_backpack', npc: 'cao', emoji: '', key: 'intro_lv6', text: 'Mở Ba Lô pha bình cà phê nóng và lấy đèn pin đi dạo thôi!' },
        7: { id: 'generator_crate', npc: 'de', emoji: '', key: 'intro_lv7', text: 'Chạm Thùng Đồ lấy thảm trải cỏ và bật bếp lửa sưởi ấm nhé!' },
        8: { id: 'generator_crate', npc: 'de', emoji: '', key: 'intro_lv8', text: 'Mở Thùng Đồ chuẩn bị bếp nướng và hộp sơ cứu phòng thân nhé!' },
        9: { id: 'generator_crate', npc: 'de', emoji: '', key: 'intro_lv9', text: 'Mở Thùng Đồ nhóm ngọn lửa trại rực rỡ cho đêm tiệc đáng nhớ nhé!' },
        10: { id: 'generator_cooler', npc: 'gau', emoji: '', key: 'intro_lv10', text: 'Hội tụ 3 nguồn phát! Chạm thùng để làm nhiệm vụ!' }
    };

    var cfg = targetGenMap[currentLevel];
    if (!cfg) return false;

    // Ở Level 1: Sau khi đã chạm nguồn phát ít nhất 1 lần, tiếp tục hướng dẫn bàn tay ghép đồ và nộp đơn (không tự bật bong bóng thoại)
    if (currentLevel === 1) {
        // Bước 3: Hướng dẫn nộp đơn ở lần đầu tiên có đơn hàng hoàn thành
        var readyCard = ordersContainer ? ordersContainer.querySelector('.order-card.ready') : null;
        if (readyCard && !tutDeliveredOnce) {
            showTutorialHandTap(readyCard);
            return true;
        }

        // Bước 2: Hướng dẫn kéo ghép ở lần ghép đầu tiên (tutMergeCount === 0)
        var best = findBestMerge(boardData, currentOrders, currentLevelCfg);
        if (best && tutMergeCount === 0 && tutNewGenTapped) {
            var cFrom = boardElement.children[best.from];
            var cTo = boardElement.children[best.to];
            if (cFrom) cFrom.classList.add('hint-pulse');
            if (cTo) cTo.classList.add('hint-pulse');
            showTutorialHandDrag(cFrom, cTo);
            return true;
        }
    }

    // Hướng dẫn bàn tay chỉ vào thùng sinh đồ của màn (khi người chơi chưa bấm vào thùng)
    if (!tutNewGenTapped) {
        var genIdx = -1;
        boardData.forEach((c, idx) => {
            if (genIdx === -1 && c && c.id === cfg.id && !c.isLocked) {
                genIdx = idx;
            }
        });
        if (genIdx !== -1 && boardElement.children[genIdx]) {
            var genCell = boardElement.children[genIdx];
            genCell.classList.add('hint-pulse');
            showTutorialHandTap(genCell);
            return true;
        }
    }

    return false;
}

// Hướng dẫn người chơi chạm nút GIAO khi đã ghép xong đơn hàng
// hoặc bấm vào nút "Trại của bạn" khi đã sở hữu Lều cắm trại Lv.4 (không tự động mở bong bóng thoại)
function updateOrderActionTutorials() {
    if (!isBoardHintsEnabled()) {
        clearTutorialHand();
        return false;
    }
    if (levelWon || document.getElementById('modal-overlay') || dragState) return false;
    
    // 1. Ưu tiên: Nút Giao đơn hàng (khi đã đủ món trong khay đơn hàng)
    var deliverBtn = ordersContainer ? ordersContainer.querySelector('.btn-group-deliver') : null;
    if (deliverBtn) {
        var hand = document.getElementById('tutorial-hand');
        if (!hand || hand._targetType !== 'deliver') {
            showTutorialHandTap(deliverBtn, 'deliver');
            deliverBtn.classList.add('hint-pulse');
        }
        return true;
    }

    // Nếu không còn nút Giao nào mà bàn tay đang chỉ vào deliver -> xóa bàn tay
    var handEl = document.getElementById('tutorial-hand');
    if (handEl && handEl._targetType === 'deliver') {
        clearTutorialHand();
    }

    // 2. Hướng dẫn vào "Trại của bạn" khi đã sở hữu Lều Lv.4
    return checkAndShowTentLv4Hint();
}

function checkAndShowTentLv4Hint() {
    // Ưu tiên hệ thống Mở khóa dần mới: chỉ hướng dẫn vào Trại khi người chơi đã kiếm đủ Bàn + Ghế + Lều
    if (typeof ONBOARDING !== 'undefined') return false;
    if (levelWon || document.getElementById('modal-overlay') || dragState) return false;
    if (typeof SAVE === 'undefined' || !SAVE || SAVE.tutTentLv4Seen) return false;

    var myCampScreen = document.getElementById('my-camp-screen');
    if (myCampScreen && myCampScreen.style.display !== 'none') {
        SAVE.tutTentLv4Seen = true;
        if (typeof saveGame === 'function') saveGame();
        return false;
    }

    // Kiểm tra người chơi đã sở hữu lều Lv.4 trở lên chưa:
    var hasTentLv4 = false;
    if (boardData && Array.isArray(boardData)) {
        hasTentLv4 = boardData.some(function (c) {
            return c && c.id && !c.isRock && c.id.indexOf('trai_lv') === 0 && (parseInt(c.id.split('_lv')[1], 10) >= 4);
        });
    }
    if (!hasTentLv4 && SAVE.discovered) {
        for (var k in SAVE.discovered) {
            if (k.indexOf('trai_lv') === 0 && parseInt(k.split('_lv')[1], 10) >= 4) {
                hasTentLv4 = true;
                break;
            }
        }
    }
    if (!hasTentLv4 && Array.isArray(SAVE.campItems)) {
        hasTentLv4 = SAVE.campItems.some(function (it) {
            return it && it.id && it.id.indexOf('trai_lv') === 0 && (parseInt(it.id.split('_lv')[1], 10) >= 4);
        });
    }

    if (!hasTentLv4) return false;

    var myCampBtn = document.getElementById('btn-my-camp');
    if (!myCampBtn) return false;

    var hand = document.getElementById('tutorial-hand');
    if (!hand || hand._targetType !== 'mycamp') {
        showTutorialHandTap(myCampBtn, 'mycamp');
        myCampBtn.classList.add('hint-pulse');
    }

    return true;
}

function scheduleHint() {
    clearHintVisuals();
    if (hintTimer) clearTimeout(hintTimer);
    if (levelWon || document.getElementById('modal-overlay')) {
        hideNpcBubble();
        if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.clearSpotlight === 'function') {
            ONBOARDING.clearSpotlight();
        }
        return;
    }

    // Luôn ưu tiên kịch bản hướng dẫn 5 bước Level 1 (Progressive Disclosure) ngay cả khi showBoardHints = false
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.renderLv1Step === 'function' && ONBOARDING.renderLv1Step(boardData, boardElement)) {
        return;
    }

    if (!isBoardHintsEnabled()) {
        hideNpcBubble();
        if (typeof CampBuildTutorial !== 'undefined' && CampBuildTutorial.checkBoardTrigger) {
            CampBuildTutorial.checkBoardTrigger();
        }
        return;
    }

    // Hiển thị bàn tay hướng dẫn giao đơn / mở Trại của bạn hoặc 3 level đầu (không tự hiện bong bóng thoại)
    if (!updateOrderActionTutorials() && currentLevel <= 3) {
        updateEarlyLevelsTutorial();
    }

    // Chỉ sau 10 giây (HINT_DELAY_MS = 10000) người chơi không tương tác với màn hình mới hiện bong bóng thoại NPC
    hintTimer = setTimeout(function () {
        showIdleHint(false);
    }, HINT_DELAY_MS);
}

function buildCharacterHintText(npcId, actionType, itemName) {
    if (typeof I18N !== 'undefined') {
        if (actionType === 'deliver') return I18N.t('npc.deliver_ready');
        if (actionType === 'merge_web') return I18N.t('npc.merge_web', { item: itemName });
        if (actionType === 'merge_free') return I18N.t('npc.merge_free', { item: itemName });
        if (actionType === 'spawn') return I18N.t('npc.spawn_prompt');
    }
    if (actionType === 'deliver') {
        return 'Xong đơn! Chạm NỘP nhận Vàng nhé!';
    }
    if (actionType === 'merge_web') {
        return 'Kéo ' + itemName + ' vào ô Nhện nhé!';
    }
    if (actionType === 'merge_free') {
        return 'Ghép 2 ' + itemName + ' để giao đơn nhé!';
    }
    if (actionType === 'spawn') {
        return 'Chạm Nguồn phát để lấy thêm đồ nhé!';
    }
    return '';
}

function showIdleHint(isManualClick) {
    var myCampScreen = document.getElementById('my-camp-screen');
    if (myCampScreen && myCampScreen.style.display !== 'none') return;
    if (!isBoardHintsEnabled() && !isNpcSpeechEnabled()) {
        clearHintVisuals();
        hideNpcBubble();
        return;
    }
    if (levelWon || dragState || document.getElementById('modal-overlay')) return;

    clearHintVisuals();

    var liveGrp = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.petOrderGroups) && SAVE.petOrderGroups[0])
        ? SAVE.petOrderGroups[0]
        : null;
    var activePetId = (liveGrp && liveGrp.petId) || ((typeof SAVE !== 'undefined' && SAVE && SAVE.activePet) ? SAVE.activePet : 'character01');
    var slot1Id = (liveGrp && Array.isArray(liveGrp.orders) && liveGrp.orders[0]) ? liveGrp.orders[0].id : 'ban_lv2';
    var storyQuote = (liveGrp && liveGrp.contextDialogue)
        ? liveGrp.contextDialogue
        : ((typeof getPetOrderDialogue === 'function') ? getPetOrderDialogue(slot1Id, activePetId) : '');

    var deliverBtn = ordersContainer ? ordersContainer.querySelector('.btn-group-deliver') : null;
    if (deliverBtn) {
        showTutorialHandTap(deliverBtn, 'deliver');
        deliverBtn.classList.add('hint-pulse');
        setPetSpeech(activePetId, storyQuote || 'Ghép xong rồi! Chạm nút GIAO nhận thưởng và mở đất nhé!', 4500);
        return;
    }

    var best = findBestMerge(boardData, currentOrders, currentLevelCfg);
    if (best) {
        var cFrom = boardElement.children[best.from];
        var cTo = boardElement.children[best.to];
        if (cFrom) cFrom.classList.add('hint-pulse');
        if (cTo) cTo.classList.add('hint-pulse');
        setPetSpeech(activePetId, storyQuote, 4500);
        return;
    }

    var empties = getEmptyIndexes(boardData);
    if (playerEnergy > 0 && empties.length > 0) {
        var readyGenCount = 0;
        boardData.forEach((c, idx) => {
            if (c && GENERATORS[c.id] && !c.isLocked && !c.isRock && boardElement.children[idx]) {
                var rSt = (typeof getGeneratorRestState === 'function') ? getGeneratorRestState(c, boardData) : null;
                if (!rSt || !rSt.isResting) {
                    boardElement.children[idx].classList.add('hint-pulse');
                    readyGenCount++;
                }
            }
        });
        if (readyGenCount === 0) {
            var pendingGenSlots = document.querySelectorAll('.pending-gen-slot[data-gen-id]');
            if (pendingGenSlots && pendingGenSlots.length > 0) {
                pendingGenSlots.forEach(function (el) { el.classList.add('hint-pulse'); });
                setPetSpeech(activePetId, 'Máy phát trên bàn đang nghỉ hồi phục! Kéo máy phát mới ở khay chờ xuống bàn nhé!', 4500);
                return;
            }
        }
        setPetSpeech(activePetId, storyQuote, 4500);
        return;
    }

    if (playerEnergy <= 0) {
        var outEnergyMsg = (typeof I18N !== 'undefined') ? I18N.t('npc.out_of_energy') : 'Hết năng lượng! Hãy nạp thêm nhé!';
        setPetSpeech(activePetId, outEnergyMsg, 4000);
        return;
    }
    if (empties.length === 0) {
        var boardFullMsg = (typeof I18N !== 'undefined') ? I18N.t('npc.board_full_sell') : 'Bàn cờ đầy! Chọn đồ rồi bấm BÁN nhé!';
        setPetSpeech(activePetId, boardFullMsg, 4000);
    }
}

// ==========================================
// TẢI LEVEL & VẼ BÀN CỜ (CÓ LƯU & KHÔI PHỤC TRẠNG THÁI ĐANG CHƠI)
// ==========================================
// TẢI & LƯU BÀN CỜ DUY NHẤT VĨNH VIỄN (MODEL B: PERSISTENT BOARD + EXP LEVEL)
// - Bàn cờ giữ nguyên 100% đồ thừa, không bao giờ bị dọn sạch.
// - Tiến trình được ghi nhận liên tục qua Cấp Độ Người Chơi (SAVE.playerLevel) & EXP (SAVE.playerExp).
// ==========================================
function persistCurrentBoardState() {
    if (boardData && boardData.length) {
        var pLv = (typeof SAVE !== 'undefined' && SAVE.playerLevel) ? SAVE.playerLevel : (currentLevel || 1);
        var requiredLayoutVersion = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.initialBoard && GAME_CONFIG.initialBoard.layoutVersion) || 3;
        SAVE.persistentBoard = {
            layoutVersion: requiredLayoutVersion,
            boardData: boardData.map(function (c) {
                return c ? {
                    id: c.id,
                    isRock: !!c.isRock,
                    isLocked: !!c.isLocked,
                    isBubble: !!c.isBubble,
                    bubbleExpiresAt: c.bubbleExpiresAt || null,
                    isSurprise: !!c.isSurprise,
                    rockLayer: c.rockLayer,
                    isGeneratorRock: !!c.isGeneratorRock,
                    autoCharges: (typeof c.autoCharges === 'number') ? c.autoCharges : undefined,
                    autoLastTickAt: c.autoLastTickAt || undefined,
                    chargesLeft: (typeof c.chargesLeft === 'number') ? c.chargesLeft : undefined,
                    restUntil: c.restUntil || undefined,
                    restTotalMs: c.restTotalMs || undefined
                } : makeEmptyCell();
            }),
            activeOrders: (currentOrders || []).map(function (o) {
                return {
                    id: o.id,
                    done: false,
                    gold: o.gold || ((typeof orderReward === 'function') ? orderReward(o.id) : 50),
                    exp: o.exp || ((typeof orderExp === 'function') ? orderExp(o.id) : 15)
                };
            }),
            savedAt: Date.now()
        };
        SAVE.currentBoardState = SAVE.persistentBoard;
        SAVE.level = pLv;
        SAVE.playerLevel = pLv;
    }
    saveGame();
}

// Tự động phục hồi các ô vật phẩm bị thiếu tiền tố nhánh (ví dụ "_lv2", "_lv3" từ lỗi túi 2 nhánh trước đây)
function sanitizeBoardAndSaveItems(board) {
    var validLines = ['an', 'qua', 'ban', 'cafe', 'trai', 'tham', 'ghe', 'bep', 'hoa', 'congcu', 'antoan', 'thucung', 'cauca'];
    var hasWoodGen = Array.isArray(board) && board.some(function (c) { return c && c.id === 'generator_wood'; });
    var hasAnimalGen = Array.isArray(board) && board.some(function (c) { return c && c.id === 'generator_animal'; });
    var fallbackPool = hasAnimalGen ? ['thucung', 'cauca'] : (hasWoodGen ? ['bep', 'hoa'] : ['bep', 'ban']);
    var repairSeq = 0;

    function repairId(rawId) {
        if (!rawId || typeof rawId !== 'string') return null;
        if (rawId === 'generator_firefly') return 'generator_wood';
        if (GENERATORS[rawId]) return rawId;
        if (typeof isBoardCurrencyItem === 'function' && isBoardCurrencyItem(rawId)) return rawId;
        if (rawId.indexOf('board_coin_lv') === 0 || rawId.indexOf('board_energy_lv') === 0) return rawId;

        var parts = rawId.split('_lv');
        var ln = parts[0] || '';
        var lv = parseInt(parts[1], 10) || 1;
        if (ln === 'domdom') ln = 'hoa';
        else if (ln === 'nam') ln = 'qua';
        if (validLines.indexOf(ln) === -1) {
            ln = fallbackPool[repairSeq % fallbackPool.length];
            repairSeq++;
        }
        var maxLv = (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(ln) : 12;
        lv = Math.max(1, Math.min(maxLv, lv));
        return ln + '_lv' + lv;
    }

    if (Array.isArray(board)) {
        for (var i = 0; i < board.length; i++) {
            var c = board[i];
            if (c && c.id) {
                c.id = repairId(c.id);
            }
        }
    }

    if (typeof SAVE !== 'undefined' && SAVE) {
        if (Array.isArray(SAVE.campStorage)) {
            SAVE.campStorage = SAVE.campStorage.map(repairId).filter(Boolean);
        }
        if (Array.isArray(SAVE.rewardQueue)) {
            SAVE.rewardQueue = SAVE.rewardQueue.map(repairId).filter(Boolean);
        }
        if (Array.isArray(SAVE.orders)) {
            SAVE.orders.forEach(function (o) {
                if (o && o.id) o.id = repairId(o.id);
            });
        }
        ['persistentBoard', 'currentBoardState'].forEach(function (bKey) {
            var bState = SAVE[bKey];
            if (bState && typeof bState === 'object') {
                if (Array.isArray(bState.cells)) {
                    bState.cells.forEach(function (c) {
                        if (c && c.id) c.id = repairId(c.id);
                    });
                }
                if (Array.isArray(bState.orders)) {
                    bState.orders.forEach(function (o) {
                        if (o && o.id) o.id = repairId(o.id);
                    });
                }
            }
        });
        if (Array.isArray(SAVE.petOrderGroups)) {
            SAVE.petOrderGroups = SAVE.petOrderGroups.filter(function (g) {
                if (!g) return false;
                if (g.isAutoOrder) {
                    var autoSlot = (Array.isArray(g.orders) && g.orders[0]) || (Array.isArray(g.slots) && g.slots[0]);
                    var autoLn = autoSlot ? (String(autoSlot.id || '').split('_lv')[0]) : '';
                    return validLines.indexOf(autoLn) !== -1;
                }
                return true;
            });
            SAVE.petOrderGroups.forEach(function (g) {
                if (!g) return;
                if (Array.isArray(g.orders)) {
                    g.orders.forEach(function (o) {
                        if (o && o.id) o.id = repairId(o.id);
                    });
                }
                if (Array.isArray(g.slots)) {
                    g.slots.forEach(function (s) {
                        if (s && s.id) s.id = repairId(s.id);
                    });
                }
            });
        }
        if (Array.isArray(SAVE.campItems)) {
            SAVE.campItems.forEach(function (it) {
                if (it && it.id) it.id = repairId(it.id);
            });
        }
        if (Array.isArray(SAVE.recentOrdersHistory)) {
            SAVE.recentOrdersHistory = SAVE.recentOrdersHistory.map(repairId).filter(Boolean);
        }
        ['discovered', 'claimedBook'].forEach(function (mapKey) {
            var mapObj = SAVE[mapKey];
            if (mapObj && typeof mapObj === 'object') {
                Object.keys(mapObj).forEach(function (k) {
                    var ln = String(k).split('_lv')[0] || '';
                    if (!GENERATORS[k] && validLines.indexOf(ln) === -1) {
                        delete mapObj[k];
                    }
                });
            }
        });
    }
}

function loadLevel(lvNum, options) {
    options = options || {};
    closeModal();
    clearHintVisuals();
    hideNpcBubble();
    updateCompanionAvatar();

    var pLv = (typeof SAVE !== 'undefined' && SAVE.playerLevel) ? SAVE.playerLevel : (parseInt(lvNum, 10) || 1);
    currentLevel = pLv;
    SAVE.level = pLv;
    SAVE.playerLevel = pLv;
    currentLevelCfg = getLevelConfig(1);

    if (typeof updateActiveLocationBackground === 'function') {
        updateActiveLocationBackground();
    }

    levelClicks = 0;
    levelUnwantedClicks = 0;
    tutMergeCount = 0;
    tutDeliveredOnce = false;
    tutNewGenTapped = false;
    levelIntroShown = false;
    levelWon = false;
    selectedIndex = null;
    updateSellButton(null);

    // Phục hồi bàn cờ duy nhất từ localStorage
    var requiredLayoutVersion = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.initialBoard && GAME_CONFIG.initialBoard.layoutVersion) || 3;
    var hasPersistent = !options.forceReset &&
        SAVE.persistentBoard &&
        SAVE.persistentBoard.layoutVersion === requiredLayoutVersion &&
        Array.isArray(SAVE.persistentBoard.boardData) &&
        SAVE.persistentBoard.boardData.length === TOTAL_CELLS;

    if (hasPersistent) {
        var nowLoadTs = Date.now();
        boardData = SAVE.persistentBoard.boardData.map(function (c) {
            if (!c) return makeEmptyCell();
            if (c.isBubble && c.bubbleExpiresAt && nowLoadTs >= c.bubbleExpiresAt) {
                var expLv = (typeof itemLv === 'function') ? itemLv(c.id) : 4;
                var farmCoinId = (expLv >= 8) ? 'board_coin_lv3' : ((expLv >= 6) ? 'board_coin_lv2' : 'board_coin_lv1');
                return { id: farmCoinId, isRock: false, isLocked: false };
            }
            return {
                id: c.id,
                isRock: !!c.isRock,
                isLocked: !!c.isLocked,
                isBubble: !!c.isBubble,
                bubbleExpiresAt: c.bubbleExpiresAt || null,
                isSurprise: !!c.isSurprise,
                rockLayer: c.rockLayer,
                isGeneratorRock: !!c.isGeneratorRock,
                autoCharges: (typeof c.autoCharges === 'number') ? c.autoCharges : undefined,
                autoLastTickAt: c.autoLastTickAt || undefined,
                chargesLeft: (typeof c.chargesLeft === 'number') ? c.chargesLeft : undefined,
                restUntil: c.restUntil || undefined,
                restTotalMs: c.restTotalMs || undefined
            };
        });

        // Nạp danh sách đơn hàng cho thú cưng trước để đồng bộ máy phát theo đơn
        if (typeof ensurePetOrderGroups === 'function') {
            ensurePetOrderGroups(SAVE.playerLevel || currentLevel || 1);
        }
        syncCurrentOrdersFromGroups();

        if (typeof checkAndUnlockGeneratorsByMilestone === 'function') {
            checkAndUnlockGeneratorsByMilestone(boardData);
        }
        if (typeof ensureAllGeneratorsOnBoard === 'function') {
            ensureAllGeneratorsOnBoard(boardData, currentOrders);
        }
        if (typeof populateRockHiddenItems === 'function') {
            populateRockHiddenItems(boardData);
        }
        sanitizeBoardAndSaveItems(boardData);
        persistCurrentBoardState();
    } else {
        // Khởi tạo bàn cờ xuất phát từ cấu hình ban đầu
        var baseLevelCfg = getLevelConfig(1);
        boardData = buildBoard(baseLevelCfg);

        if (typeof ensurePetOrderGroups === 'function') {
            ensurePetOrderGroups(SAVE.playerLevel || currentLevel || 1);
        }
        syncCurrentOrdersFromGroups();

        if (typeof checkAndUnlockGeneratorsByMilestone === 'function') {
            checkAndUnlockGeneratorsByMilestone(boardData);
        }
        if (typeof ensureAllGeneratorsOnBoard === 'function') {
            ensureAllGeneratorsOnBoard(boardData, currentOrders);
        }
        if (typeof populateRockHiddenItems === 'function') {
            populateRockHiddenItems(boardData);
        }

        persistCurrentBoardState();
    }

    if (isAutoEnabled) {
        fillBoardInstantly();
    }

    renderBoard();
    updateUIStats();
    levelIntroShown = true;
}

// Khởi tạo nhẹ bàn cờ khi bắt đầu màn mới:
// - Lv.1 -> Lv.4 (bàn 5x5 nhỏ) đã có sẵn các món freeItems mồi ngay cạnh mạng nhện nên không rải thêm đồ ngẫu nhiên.
// - Lv.5 -> Lv.10: rải 1 cặp (2 món Lv.1) ưu tiên đúng dòng sản phẩm nằm trong đơn hàng.
// - Lv.11+: rải tối đa 2 cặp (4 món Lv.1) ưu tiên đúng các dòng sản phẩm nằm trong đơn hàng của màn chơi.
function populateInitialBoardItems() {
    if (currentLevel <= 4) return;

    var generators = [];
    boardData.forEach((c, idx) => {
        if (c && GENERATORS[c.id] && !c.isLocked && !c.isRock) generators.push(idx);
    });
    if (!generators.length) return;

    var empties = getEmptyIndexes(boardData);
    if (!empties.length) return;

    // Thu thập các dòng sản phẩm từ các máy sinh đồ trong màn
    var genLines = [];
    generators.forEach(genIdx => {
        var genId = boardData[genIdx].id;
        var list = GENERATORS[genId] || [];
        list.forEach(id => {
            var line = id.split('_lv')[0];
            if (genLines.indexOf(line) === -1) {
                genLines.push(line);
            }
        });
    });

    // Ưu tiên chọn các dòng có trong đơn hàng hiện tại để không bao giờ rải đồ thừa ngoài nhiệm vụ
    var orderLines = [];
    if (currentOrders && Array.isArray(currentOrders)) {
        currentOrders.forEach(function (o) {
            if (!o || o.done || !o.id) return;
            var line = itemLine(o.id);
            if (genLines.indexOf(line) !== -1 && orderLines.indexOf(line) === -1) {
                orderLines.push(line);
            }
        });
    }
    var availableLines = orderLines.length > 0 ? orderLines : (genLines.length > 0 ? genLines : ['an', 'ban', 'cafe']);

    // Rải 1 cặp ở Lv.5-10 và tối đa 2 cặp ở Lv.11+ để mồi nước ghép đầu tiên mà vẫn giữ bàn cờ thông thoáng
    var maxPairs = currentLevel <= 10 ? 1 : 2;
    var pairCount = Math.min(maxPairs, Math.floor(empties.length / 6));
    for (var p = 0; p < pairCount; p++) {
        var line = availableLines[p % availableLines.length];
        var itemId = line + '_lv1';
        for (var k = 0; k < 2; k++) {
            var curEmpties = getEmptyIndexes(boardData);
            if (!curEmpties.length) break;
            var pick = curEmpties[Math.floor(Math.random() * curEmpties.length)];
            boardData[pick] = { id: itemId, isRock: false, isLocked: false };
        }
    }
}

function fillBoardInstantly() {
    if (isLevelCompleted()) return;
    var generators = [];
    boardData.forEach((c, idx) => {
        if (c && GENERATORS[c.id] && !c.isLocked && !c.isRock) generators.push(idx);
    });
    if (!generators.length) return;

    while (getEmptyIndexes(boardData).length > 0 && playerEnergy > 0) {
        var genIdx = generators[Math.floor(Math.random() * generators.length)];
        var genId = boardData[genIdx].id;
        if (spawnItem(boardData, genId, currentOrders, currentLevelCfg) === -1) break;
        playerEnergy--;
        levelClicks++;
        if (typeof wasLastSpawnUnwanted === 'function' && wasLastSpawnUnwanted()) {
            levelUnwantedClicks++;
        }
    }
}

function updateBookBadge() {
    var cnt = (typeof countUnclaimedBookRewards === 'function') ? countUnclaimedBookRewards() : 0;
    var badgeEl = document.getElementById('book-badge') || bookBadgeUI;
    if (badgeEl) {
        if (cnt > 0) {
            badgeEl.textContent = cnt > 99 ? '99+' : String(cnt);
            badgeEl.style.display = 'inline-flex';
        } else {
            badgeEl.style.display = 'none';
        }
    }
    if (typeof updateMyCampNotifyBadge === 'function') {
        updateMyCampNotifyBadge();
    }
}
window.updateBookBadge = updateBookBadge;

function updateMyCampNotifyBadge() {
    var badgeEl = document.getElementById('mycamp-notify-badge');
    if (!badgeEl) return;
    var total = 0;

    // 1. Sổ tay khám phá có thưởng chưa nhận
    if (typeof countUnclaimedBookRewards === 'function') {
        total += countUnclaimedBookRewards();
    }

    // 2. Thú cưng trong Trại đã hết hồi chiêu nhận xu vàng (chỉ bật sau khi ghép xong Lều, Bàn, Ghế đầu tiên)
    var petFeatureUnlocked = (typeof window.isPetRewardFeatureUnlocked === 'function')
        ? window.isPetRewardFeatureUnlocked()
        : (typeof ONBOARDING !== 'undefined' && ONBOARDING && typeof ONBOARDING.hasEarnedTableChairTent === 'function' ? ONBOARDING.hasEarnedTableChairTent() : false);
    if (petFeatureUnlocked && typeof SAVE !== 'undefined' && SAVE) {
        var cfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;
        var cdMin = (cfg && cfg.petReward && cfg.petReward.cooldownMinutes) ? cfg.petReward.cooldownMinutes : 10;
        var elapsed = Date.now() - (SAVE.lastPetRewardTime || 0);
        if (elapsed >= cdMin * 60 * 1000) total += 1;
    }

    // 3. Rương thưởng tăng cấp chưa mở ở màn hình Home (chỉ tính từ Lv.2 trở lên)
    if (typeof getUnclaimedLevelChests === 'function' && typeof SAVE !== 'undefined' && SAVE) {
        total += getUnclaimedLevelChests(SAVE.playerLevel).length;
    }

    // 4. Có đồ dựng Trại mới đủ điều kiện tự động mua & nâng cấp
    if (typeof getAvailableCampAutoUpgrades === 'function') {
        total += getAvailableCampAutoUpgrades().length;
    }

    if (total > 0) {
        badgeEl.textContent = total > 99 ? '99+' : String(total);
        badgeEl.style.display = 'inline-flex';
    } else {
        badgeEl.style.display = 'none';
    }
}
window.updateMyCampNotifyBadge = updateMyCampNotifyBadge;

function updateDailyPassUI() {
    if (typeof ensureDailyPassState === 'function') ensureDailyPassState();
    var timerLbl = document.getElementById('daily-pass-timer-label');
    if (timerLbl && typeof formatDailyPassRemainingTime === 'function') {
        timerLbl.textContent = formatDailyPassRemainingTime();
    }
    var badgeEl = document.getElementById('daily-pass-badge');
    if (badgeEl && typeof countUnclaimedDailyPassRewards === 'function') {
        var cnt = countUnclaimedDailyPassRewards();
        if (cnt > 0) {
            badgeEl.textContent = cnt > 99 ? '99+' : String(cnt);
            badgeEl.style.display = 'inline-flex';
        } else {
            badgeEl.style.display = 'none';
        }
    }
}
window.updateDailyPassUI = updateDailyPassUI;

// ---------------------------------------------------------------------------
// ĐÁNH DẤU TRÊN Ô: vương miện (đạt cấp tối đa), ghim cam (món nhiệm vụ đang cần) & cảnh báo bàn đầy
// ---------------------------------------------------------------------------
var boardNeedTargetIds = [];
var lastBoardFreeCount = null;
var lastBoardSpaceToastAt = 0;

function parseItemLineLevel(id) {
    var parts = String(id || '').split('_lv');
    return { line: parts[0] || '', level: parseInt(parts[1], 10) || 0 };
}

// Item đã đạt cấp tối đa của chuỗi (kể cả Xu / Năng lượng Lv.5) -> hiện vương miện nhỏ ở góc
function isItemAtMaxLevel(id) {
    if (!id || GENERATORS[id]) return false;
    if (typeof isBoardCurrencyItem === 'function' && isBoardCurrencyItem(id)) {
        var cInfo = (typeof getBoardCurrencyInfo === 'function') ? getBoardCurrencyInfo(id) : null;
        return !!(cInfo && cInfo.level >= 5);
    }
    var p = parseItemLineLevel(id);
    if (!p.line || p.level < 1) return false;
    var maxLv = (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(p.line) : 0;
    return maxLv > 1 && p.level >= maxLv;
}

// Item thuộc chuỗi của 1 nhiệm vụ đang mở và còn thấp hơn món cần tối đa 2 cấp -> nên giữ lại để ghép
function isItemNeededForOrders(id, targetIds) {
    if (!id || !Array.isArray(targetIds) || targetIds.length === 0) return false;
    if (GENERATORS[id] || (typeof isBoardCurrencyItem === 'function' && isBoardCurrencyItem(id))) return false;
    var p = parseItemLineLevel(id);
    for (var i = 0; i < targetIds.length; i++) {
        var t = parseItemLineLevel(targetIds[i]);
        if (t.line === p.line && p.level < t.level && p.level >= t.level - 2) return true;
    }
    return false;
}

function getBoardFreeCellCount() {
    var free = 0;
    for (var i = 0; i < boardData.length; i++) {
        var c = boardData[i];
        if (!c || (!c.id && !c.isRock)) free++;
    }
    return free;
}

// Trả về { free, level: 'low' | 'full' } khi bàn sắp / đã đầy, ngược lại null
function getBoardSpaceWarning() {
    var free = getBoardFreeCellCount();
    if (free <= 0) {
        return { free: free, level: 'full', title: 'Bàn đã đầy!', desc: 'Hãy ghép, bán hoặc cất đồ vào Kho để có chỗ trống' };
    }
    if (free <= 3) {
        return { free: free, level: 'low', title: 'Bàn sắp đầy! (còn ' + free + ' ô)', desc: 'Ghép đồ cùng loại, bán đồ thừa hoặc cất vào Kho' };
    }
    return null;
}

function applyBoardSpaceWarningState() {
    var warn = getBoardSpaceWarning();
    var free = getBoardFreeCellCount();
    var bar = document.getElementById('board-item-info-bar');
    var storageBtn = document.getElementById('btn-storage');
    if (bar) {
        bar.classList.toggle('is-low-space', !!(warn && warn.level === 'low'));
        bar.classList.toggle('is-full-board', !!(warn && warn.level === 'full'));
    }
    if (storageBtn) storageBtn.classList.toggle('is-low-space-pulse', !!warn);

    // Chỉ báo Toast 1 lần khi vừa tụt xuống ngưỡng mới (không báo lúc tải game, có thời gian chờ 25s)
    if (lastBoardFreeCount !== null && warn && free < lastBoardFreeCount && (Date.now() - lastBoardSpaceToastAt) > 25000) {
        if (typeof showToast === 'function' && !document.getElementById('modal-overlay')) {
            showToast(warn.level === 'full' ? 'Bàn đã đầy! Ghép, bán hoặc cất vào Kho' : 'Bàn sắp đầy: còn ' + free + ' ô trống');
            lastBoardSpaceToastAt = Date.now();
        }
    }
    lastBoardFreeCount = free;
}

function renderBoard() {
    if (!boardElement) return;
    // 1. Nếu boardElement chưa có đủ 63 ô (lần đầu tải), khởi tạo khung 63 ô cố định một lần duy nhất
    if (boardElement.children.length !== TOTAL_CELLS) {
        boardElement.innerHTML = '';
        for (var i = 0; i < TOTAL_CELLS; i++) {
            var isLight = ((Math.floor(i / COLS) + (i % COLS)) % 2 === 1);
            var newCell = document.createElement('div');
            newCell.className = 'cell ' + (isLight ? 'bg-empty-light' : 'bg-empty');
            newCell.dataset.index = i;
            boardElement.appendChild(newCell);
        }
    }

    // 2. Tìm các ô trên bàn cờ đáp ứng tối đa 4 đơn hàng đang hiển thị (chưa hoàn thành)
    var activeOrderMap = {};
    var needTargetIds = [];
    if (currentOrders) {
        var visibleOrders = (typeof getVisibleOrders === 'function')
            ? getVisibleOrders(currentOrders)
            : currentOrders.filter(o => !o.done).slice(0, 4);
        visibleOrders.forEach(o => {
            if (!o.done && !o.stashed) {
                activeOrderMap[o.id] = (activeOrderMap[o.id] || 0) + 1;
                needTargetIds.push(o.id);
            }
        });
    }
    boardNeedTargetIds = needTargetIds;
    var readyCellIndexes = new Set();
    boardData.forEach((c, idx) => {
        if (c && c.id && !c.isLocked && !c.isRock && !c.isBubble && !GENERATORS[c.id] && activeOrderMap[c.id] > 0) {
            readyCellIndexes.add(idx);
            activeOrderMap[c.id]--;
        }
    });

    var isDoneLevel = isLevelCompleted();

    // 3. Tối ưu hóa DOM Reuse: Cập nhật tại chỗ (In-place patch) từng ô mà không phá hủy/tạo lại DOM
    for (var i = 0; i < TOTAL_CELLS; i++) {
        var cell = boardElement.children[i];
        var itemData = boardData[i];

        // Nền cờ vua xen kẽ mặc định lớp dưới cùng (board_cell_empty & board_cell_empty_light)
        var isLight = ((Math.floor(i / COLS) + (i % COLS)) % 2 === 1);
        var baseCheckerClass = isLight ? 'bg-empty-light' : 'bg-empty';

        // Xác định class nền ô đá nếu là ô đá (nằm đè lên nền cờ vua)
        var pLvForRock = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number')
            ? SAVE.playerLevel
            : (currentLevel || 1);
        var rockLockLv = (itemData && itemData.isRock && typeof isRockCellLockedByLevel === 'function' && isRockCellLockedByLevel(i, itemData, pLvForRock))
            ? getRockUnlockLevel(i, itemData)
            : 0;

        var rockClass = '';
        if (itemData && itemData.isRock) {
            var rVar = (typeof getRockCellVariant === 'function')
                ? getRockCellVariant(i, itemData)
                : (((i * 7 + 11) % 6) + 1);
            rockClass = (rockLockLv > 0)
                ? ('bg-rock-lock bg-rock-lock-' + rVar)
                : ('bg-rock bg-rock-' + rVar);
        }

        var isSelected = (selectedIndex === i);
        var isReady = readyCellIndexes.has(i);
        var isLocked = !!(itemData && itemData.isLocked);
        var isBubble = !!(itemData && itemData.isBubble);
        var isGen = !!(itemData && itemData.id && GENERATORS[itemData.id] && !itemData.isRock);
        if (isGen) {
            isLocked = false;
            if (itemData) {
                itemData.isLocked = false;
            }
        }

        var targetClass = 'cell ' + baseCheckerClass +
            (rockClass ? (' ' + rockClass) : '') +
            (isSelected ? ' selected' : '') +
            (isReady ? ' order-ready-item' : '') +
            (isLocked ? ' locked' : '') +
            (isBubble ? ' has-bubble' : '') +
            (isGen ? ' generator-wrapper' : '') +
            (isGen && isDoneLevel ? ' generator-done' : '');

        if (cell.className !== targetClass) {
            cell.className = targetClass;
        }

        // Cập nhật nội dung bên trong ô
        if (!itemData || !itemData.id || itemData.isRock) {
            if (cell.firstElementChild) {
                cell.innerHTML = '';
            }
        } else {
            // Đảm bảo có img.item-img
            var img = cell.querySelector('.item-img');
            var targetSrc = getItemImagePath(itemData.id);
            if (!img) {
                img = document.createElement('img');
                img.className = 'item-img';
                img.draggable = false;
                img.dataset.id = itemData.id;
                img.dataset.index = i;
                img.src = targetSrc;
                cell.appendChild(img);
            } else {
                if (img.getAttribute('src') !== targetSrc) {
                    img.src = targetSrc;
                }
                img.dataset.id = itemData.id;
                img.dataset.index = i;
                if (img.style.visibility) img.style.visibility = '';
            }

            // Mạng nhện khóa ô (Tuyệt đối không bao giờ phủ mạng nhện lên nguồn phát)
            var web = cell.querySelector('.web-overlay');
            if (isLocked && !isGen) {
                if (!web) {
                    web = document.createElement('img');
                    web.src = 'assets/images_webp/board/board_cell_web.webp';
                    web.className = 'web-overlay';
                    cell.appendChild(web);
                }
            } else {
                if (web) web.remove();
            }

            // Bong bóng vật phẩm bay lơ lửng nhẹ (không hiện số đếm lùi trên ô)
            var bbl = cell.querySelector('.bubble-overlay');
            var bblTimer = cell.querySelector('.bubble-timer');
            if (bblTimer) bblTimer.remove();
            if (isBubble) {
                if (!bbl) {
                    bbl = document.createElement('img');
                    bbl.src = 'assets/images_webp/items/icon_bongbong.webp';
                    bbl.className = 'bubble-overlay';
                    bbl.alt = '';
                    cell.appendChild(bbl);
                }
            } else {
                if (bbl) bbl.remove();
            }
            var oldStarBadge = cell.querySelector('.surprise-star-badge');
            if (oldStarBadge) oldStarBadge.remove();

            // Dấu tích xanh icon_check.png sẵn sàng nộp đơn (đẩy ra góc ảnh, tuyệt đối không gắn lên bong bóng)
            var chk = cell.querySelector('.board-item-ready-tick');
            if (isReady && !isLocked && !isBubble) {
                if (!chk) {
                    chk = document.createElement('img');
                    chk.className = 'board-item-ready-tick';
                    chk.src = 'assets/images_webp/ui/icon_check.webp';
                    chk.alt = '✓';
                    cell.appendChild(chk);
                }
            } else if (chk) {
                chk.remove();
            }

            // Vương miện nhỏ ở góc trên phải cho item đã đạt cấp tối đa
            var crownEl = cell.querySelector('.board-item-max-crown');
            var showCrown = !isLocked && !isBubble && !isGen && isItemAtMaxLevel(itemData.id);
            if (showCrown) {
                if (!crownEl) {
                    crownEl = document.createElement('img');
                    crownEl.className = 'board-item-max-crown';
                    crownEl.src = 'assets/images_webp/ui/icon_crown.svg';
                    crownEl.alt = 'Cấp tối đa';
                    crownEl.draggable = false;
                    cell.appendChild(crownEl);
                }
            } else if (crownEl) {
                crownEl.remove();
            }

            // Dọn ghim cam cũ (đã bỏ theo yêu cầu) nếu còn sót trong DOM
            var oldNeedPin = cell.querySelector('.board-item-need-pin');
            if (oldNeedPin) oldNeedPin.remove();

            // Máy sinh đồ (ngôi sao lấp lánh, huy hiệu năng lượng, thanh sạc Tự Sinh 0⚡ & lớp Nghỉ / Hồi Phục)
            var star1 = cell.querySelector('.sparkle-star');
            var energyBadge = cell.querySelector('.generator-energy-badge');
            var autoWrap = cell.querySelector('.auto-gen-status-wrap');
            var restWrap = cell.querySelector('.gen-rest-overlay');
            var lowChargePill = cell.querySelector('.gen-low-charge-pill');
            var isPassiveAuto = isGen && typeof isAutoGenerator === 'function' && isAutoGenerator(itemData.id);
            var restState = (isGen && !isLocked && typeof getGeneratorRestState === 'function')
                ? getGeneratorRestState(itemData, boardData)
                : { isResting: false, chargesLeft: 99, maxCharges: 99, remainingMs: 0, pct: 100 };
            var isRestingNow = !!restState.isResting;
            var restEnabledNow = isGen && !isLocked && typeof isGeneratorRestEnabledForBoard === 'function' && isGeneratorRestEnabledForBoard(boardData);

            cell.classList.toggle('is-gen-resting', isRestingNow);

            if (isGen && !isLocked) {
                if (isRestingNow) {
                    if (star1) cell.querySelectorAll('.sparkle-star').forEach(function (stEl) { stEl.remove(); });
                    if (energyBadge) energyBadge.remove();
                    if (autoWrap) autoWrap.remove();
                    if (lowChargePill) lowChargePill.remove();
                    if (!restWrap) {
                        restWrap = document.createElement('div');
                        restWrap.className = 'gen-rest-overlay';
                        restWrap.innerHTML =
                            '<div class="gen-rest-ring" style="--rest-prog:0">' +
                                '<span class="gen-rest-clock-inner">' +
                                    '<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                                        '<circle cx="12" cy="12" r="9"></circle>' +
                                        '<polyline points="12 7 12 12 15.5 14"></polyline>' +
                                    '</svg>' +
                                '</span>' +
                            '</div>';
                        cell.appendChild(restWrap);
                    }
                    updateSingleGenRestCellUI(cell, itemData);
                } else {
                    if (restWrap) restWrap.remove();
                    if (!star1) {
                        for (var s = 0; s < 3; s++) {
                            var star = document.createElement('div');
                            star.className = 'sparkle-star star-' + (s + 1);
                            cell.appendChild(star);
                        }
                    }
                    if (isPassiveAuto) {
                        if (energyBadge) energyBadge.remove();
                        if (!autoWrap) {
                            autoWrap = document.createElement('div');
                            autoWrap.className = 'auto-gen-status-wrap';
                            autoWrap.innerHTML = '<div class="auto-gen-bar"><div class="auto-gen-bar-fill"></div></div>';
                            cell.appendChild(autoWrap);
                        }
                        updateSingleAutoGenCellUI(cell, itemData, i);
                    } else {
                        if (autoWrap) autoWrap.remove();
                        if (!energyBadge) {
                            energyBadge = document.createElement('img');
                            energyBadge.src = 'assets/images_webp/ui/icon_nangluong.webp';
                            energyBadge.className = 'generator-energy-badge';
                            energyBadge.alt = 'Năng lượng';
                            cell.appendChild(energyBadge);
                        } else if (energyBadge.getAttribute('src') !== 'assets/images_webp/ui/icon_nangluong.webp') {
                            energyBadge.src = 'assets/images_webp/ui/icon_nangluong.webp';
                        }
                        if (isDoneLevel) {
                            if (energyBadge.style.opacity !== '0.25') {
                                energyBadge.style.opacity = '0.25';
                                energyBadge.style.animation = 'none';
                            }
                        } else {
                            if (energyBadge.style.opacity === '0.25') {
                                energyBadge.style.opacity = '';
                                energyBadge.style.animation = '';
                            }
                        }
                    }

                    // Hiển thị chấm báo số lượt còn lại nhẹ khi máy sắp vào nhịp nghỉ (<= 4 lượt)
                    if (restEnabledNow && !isPassiveAuto && restState.chargesLeft > 0 && restState.chargesLeft <= 4) {
                        if (!lowChargePill) {
                            lowChargePill = document.createElement('span');
                            lowChargePill.className = 'gen-low-charge-pill';
                            cell.appendChild(lowChargePill);
                        }
                        lowChargePill.textContent = String(restState.chargesLeft);
                    } else if (lowChargePill) {
                        lowChargePill.remove();
                    }
                }
            } else {
                if (star1) {
                    cell.querySelectorAll('.sparkle-star').forEach(s => s.remove());
                }
                if (energyBadge) {
                    energyBadge.remove();
                }
                if (autoWrap) {
                    autoWrap.remove();
                }
                if (restWrap) {
                    restWrap.remove();
                }
                if (lowChargePill) {
                    lowChargePill.remove();
                }
            }
        }

        // Dọn sạch nút bán cũ trên từng ô nếu còn tồn tại trong DOM
        var oldFloatingSellBtn = cell.querySelector('.cell-floating-sell-btn');
        if (oldFloatingSellBtn) {
            oldFloatingSellBtn.remove();
        }
    }

    applyBoardSpaceWarningState();

    // Đồng bộ khung thông tin vật phẩm đang chọn & nút Bán dưới footer (bg_item_home.webp)
    if (selectedIndex !== null && boardData[selectedIndex]) {
        var selItem = boardData[selectedIndex];
        if (selItem && selItem.id && !selItem.isRock && !selItem.isLocked && !selItem.isBubble && !GENERATORS[selItem.id]) {
            updateSellButton(selItem.id);
        } else {
            updateSellButton(null);
        }
        updateBoardSelectionInfoBar(selectedIndex);
    } else {
        updateSellButton(null);
        updateBoardSelectionInfoBar(null);
    }

    // Ghi nhận khám phá sổ tay âm thầm qua chấm đỏ #book-badge, không bắn Toast gây chồng popup khi đang ghép đồ
    scanBoardForDiscoveries(boardData);
    updateBookBadge();
    renderOrders();
    updateUIStats();
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.applyVisibility === 'function') {
        ONBOARDING.applyVisibility();
    }
    scheduleHint();
    cleanOrphanedFx();
    if (typeof VISUAL_FX !== 'undefined' && VISUAL_FX.syncBoardItemGlows) {
        VISUAL_FX.syncBoardItemGlows();
    }
    persistCurrentBoardState();
}

// Hiệu ứng thẻ nhiệm vụ sau khi hoàn thành bay sang chú chó rồi mất đi để người chơi ngắm cảnh
function flyCompletedOrderToPet(cardEl, onComplete) {
    var petEl = document.getElementById('npc-avatar-btn') || document.getElementById('npc-guide-wrap');
    if (!cardEl || !petEl) {
        if (onComplete) onComplete();
        return;
    }

    var cRect = cardEl.getBoundingClientRect();
    var petRect = petEl.getBoundingClientRect();

    if (!cRect.width || !petRect.width || (typeof window !== 'undefined' && window.autoBotRunning)) {
        if (onComplete) onComplete();
        return;
    }

    // Tạo bản sao của thẻ nhiệm vụ bay vút từ vị trí hiện tại sang chú chó
    var flyer = cardEl.cloneNode(true);
    flyer.classList.add('order-card-flying-away');

    // Dọn các badge con không cần thiết
    var badges = flyer.querySelectorAll('.order-deliver-btn, .board-item-ready-tick, .order-ready-badge, .floating-badge');
    badges.forEach(function (b) { b.remove(); });

    flyer.style.cssText = 'position:fixed;pointer-events:none;z-index:180010;' +
        'left:' + cRect.left + 'px;top:' + cRect.top + 'px;' +
        'width:' + cRect.width + 'px;height:' + cRect.height + 'px;' +
        'margin:0;box-shadow:0 8px 24px rgba(46, 204, 113, 0.55);' +
        'border-radius:12px;transform-origin:center center;';
    document.body.appendChild(flyer);

    // Ẩn thẻ gốc trong container ngay lập tức
    cardEl.style.visibility = 'hidden';

    var dx = (petRect.left + petRect.width * 0.5) - (cRect.left + cRect.width * 0.5);
    var dy = (petRect.top + petRect.height * 0.5) - (cRect.top + cRect.height * 0.5);

    // Chờ 150ms để người chơi kịp thấy hiệu ứng hoàn thành trước khi bay sang chú chó
    setTimeout(function () {
        safeAnimate(flyer, [
            { transform: 'translate(0, 0) scale(1) rotate(0deg)', opacity: 1 },
            { transform: 'translate(' + (dx * 0.45) + 'px, ' + (dy * 0.45 - 26) + 'px) scale(0.92) rotate(-12deg)', opacity: 0.95, offset: 0.45 },
            { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(0.12) rotate(-26deg)', opacity: 0, offset: 1 }
        ], {
            duration: 480,
            easing: 'cubic-bezier(.22, .85, .36, 1)'
        }, function () {
            if (flyer.parentNode) flyer.remove();

            // Chú chó mừng rỡ đón nhận nhiệm vụ
            safeAnimate(petEl, [
                { transform: 'scale(1) translateY(0)' },
                { transform: 'scale(1.22, 0.82) translateY(6px)', offset: 0.2 },
                { transform: 'scale(0.88, 1.18) translateY(-14px)', offset: 0.48 },
                { transform: 'scale(1.06, 0.96) translateY(-3px)', offset: 0.75 },
                { transform: 'scale(1) translateY(0)', offset: 1 }
            ], { duration: 460, easing: 'cubic-bezier(.175, .885, .32, 1.275)' });

            triggerParticleBurst(petEl, ['#ff6b81', '#ffd166', '#a8e6cf', '#2ecc71', '#ffffff']);
            var cardPetId = (cardEl && cardEl.dataset && cardEl.dataset.petId) ? cardEl.dataset.petId : ((typeof SAVE !== 'undefined' && SAVE) ? SAVE.activePet : 'character01');
            var petData = (typeof PET_DIALOGUES !== 'undefined' && PET_DIALOGUES[cardPetId]) ? PET_DIALOGUES[cardPetId] : null;
            var cheerMsg = petData ? (petData.sound + ' Cảm ơn bạn!') : 'Gâu! Cảm ơn bạn!';
            showFloatingBadge(petEl, cheerMsg, '#2e7d32');

            if (onComplete) onComplete();
        });
    }, 150);
}

// Hàm giao đơn hàng kèm hiệu ứng vật phẩm bay từ bàn cờ lên ô nhiệm vụ và bắn tiền thưởng ra
function deliverReadyOrderWithFlight(orderObj, boardCellIdx, targetCardEl) {
    if (!orderObj || orderObj.done) return;

    // Tự động tìm lại ô chứa item trên bàn cờ nếu ô truyền vào không khớp (do người chơi di chuyển hoặc thao tác nhanh)
    if (boardCellIdx === -1 || !boardData[boardCellIdx] || boardData[boardCellIdx].id !== orderObj.id || boardData[boardCellIdx].isLocked || boardData[boardCellIdx].isRock || boardData[boardCellIdx].isBubble) {
        boardCellIdx = findOrderMatch(boardData, orderObj.id);
        if (boardCellIdx === -1) return;
    }

    // Tự động tìm lại thẻ nhiệm vụ tương ứng nếu targetCardEl bị thiếu hoặc không còn gắn trong DOM
    if (!targetCardEl || !document.body.contains(targetCardEl)) {
        targetCardEl = ordersContainer && (
            ordersContainer.querySelector('.order-card[data-order-id="' + orderObj.id + '"]:not(.done)') ||
            ordersContainer.querySelector('.order-card.ready')
        );
    }

    orderObj.done = true;
    tutDeliveredOnce = true;

    var cellEl = boardElement && boardElement.children[boardCellIdx];
    var cellImg = cellEl && cellEl.querySelector('.item-img');
    var itemId = boardData[boardCellIdx].id;
    var rw = (typeof orderReward === 'function') ? orderReward(itemId) : 50;

    if (cellEl && targetCardEl && cellImg) {
        var srcRect = cellEl.getBoundingClientRect();
        var tgtRect = targetCardEl.getBoundingClientRect();

        // Tạo bản sao vật phẩm bay vút lên ô đơn hàng
        var flyingItem = document.createElement('img');
        flyingItem.src = cellImg.src;
        flyingItem.style.cssText = 'position:fixed;pointer-events:none;z-index:180005;' +
            'width:' + srcRect.width * 0.8 + 'px;height:' + srcRect.height * 0.8 + 'px;' +
            'left:' + (srcRect.left + srcRect.width * 0.1) + 'px;top:' + (srcRect.top + srcRect.height * 0.1) + 'px;' +
            'filter:drop-shadow(0 0 12px #2ecc71);transition:none;';
        document.body.appendChild(flyingItem);

        // Xóa dữ liệu và ẩn item trên ô bàn cờ ngay lập tức
        boardData[boardCellIdx] = makeEmptyCell();
        cellImg.style.visibility = 'hidden';
        var oldBadge = cellEl.querySelector('.board-item-ready-tick, .order-ready-badge');
        if (oldBadge) oldBadge.remove();
        cellEl.classList.remove('order-ready-item');

        var dx = (tgtRect.left + tgtRect.width * 0.5) - (srcRect.left + srcRect.width * 0.5);
        var dy = (tgtRect.top + tgtRect.height * 0.5) - (srcRect.top + srcRect.height * 0.5);

        var onDeliveryAnimFinish = function () {
            if (flyingItem && flyingItem.parentNode) flyingItem.remove();
            playerCoins += rw;
            spawnFlyingCurrency(targetCardEl, 'gold', rw);

            // Thưởng EXP cho người chơi và kiểm tra Lên Cấp
            var expGain = (orderObj && orderObj.exp) || ((typeof orderExp === 'function') ? orderExp(itemId) : 15);
            if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.onFirstOrderDelivered === 'function') {
            ONBOARDING.onFirstOrderDelivered();
        }
        if (typeof addPlayerExp === 'function') {
                addPlayerExp(expGain, function (newLevel) {
                    setTimeout(function () {
                        triggerLevelUp(newLevel);
                    }, 650);
                });
            }

            playSound('win');
            updateUIStats();
            selectedIndex = null;
            updateSellButton(null);

            // Nổ hiệu ứng ngôi sao hoàn thành tại thẻ nhiệm vụ
            triggerParticleBurst(targetCardEl, ['#2ecc71', '#a8e6cf', '#ffd54f', '#ffffff']);
            showFloatingBadge(targetCardEl, '+' + rw + ' Vàng | +' + expGain + ' XP', '#2e7d32');

            if (isAutoEnabled) fillBoardInstantly();

            // Thẻ nhiệm vụ hoàn thành bay sang thú cưng rồi đổi sang đơn hàng mới ngay lập tức
            flyCompletedOrderToPet(targetCardEl, function () {
                if (typeof recordOrderDelivered === 'function') {
                    recordOrderDelivered(itemId);
                }
                if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.checkMyCampReadyGuide === 'function') {
                    ONBOARDING.checkMyCampReadyGuide();
                }
                var oIdx = currentOrders.indexOf(orderObj);
                if (oIdx !== -1) {
                    var existingIds = currentOrders.filter(function (o) { return o !== orderObj; }).map(function (o) { return o.id; });
                    var existingPetIds = currentOrders.filter(function (o) { return o !== orderObj && o.petId; }).map(function (o) { return o.petId; });
                    var tierHint = oIdx === 0 ? 'easy' : (oIdx === 1 ? 'medium' : 'hard');
                    var hist = (typeof SAVE !== 'undefined' && Array.isArray(SAVE.recentOrdersHistory)) ? SAVE.recentOrdersHistory : [];
                    currentOrders[oIdx] = (typeof generateContinuousOrder === 'function')
                        ? generateContinuousOrder(SAVE.playerLevel || 1, existingIds, tierHint, itemId, hist, existingPetIds)
                        : { id: 'ghe_lv2', done: false, gold: 48, exp: 15, petId: 'character01' };
                }
                persistCurrentBoardState();
                renderOrders();
                renderBoard();
                checkAutoDeliverRevealedOrders();
            });
        };

        if (typeof window !== 'undefined' && window.autoBotRunning) {
            onDeliveryAnimFinish();
        } else {
            safeAnimate(flyingItem, [
                { transform: 'translate(0, 0) scale(1)', opacity: 1 },
                { transform: 'translate(' + (dx * 0.4) + 'px, ' + (dy * 0.4 - 24) + 'px) scale(1.25)', opacity: 1, offset: 0.5 },
                { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(0.65)', opacity: 0.8 }
            ], { duration: 420, easing: 'cubic-bezier(.2,.85,.32,1.15)' }, onDeliveryAnimFinish);
        }
    } else {
        boardData[boardCellIdx] = makeEmptyCell();
        playerCoins += rw;
        if (targetCardEl) spawnFlyingCurrency(targetCardEl, 'gold', rw);

        var expGainFallback = (orderObj && orderObj.exp) || ((typeof orderExp === 'function') ? orderExp(itemId) : 15);
        if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.onFirstOrderDelivered === 'function') {
            ONBOARDING.onFirstOrderDelivered();
        }
        if (typeof addPlayerExp === 'function') {
            addPlayerExp(expGainFallback, function (newLevel) {
                setTimeout(function () {
                    triggerLevelUp(newLevel);
                }, 650);
            });
        }

        playSound('win');
        updateUIStats();
        selectedIndex = null;
        updateSellButton(null);

        if (isAutoEnabled) fillBoardInstantly();

        var onDoneOrder = function () {
            if (typeof recordOrderDelivered === 'function') {
                recordOrderDelivered(itemId);
            }
            if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.checkMyCampReadyGuide === 'function') {
                ONBOARDING.checkMyCampReadyGuide();
            }
            var oIdx = currentOrders.indexOf(orderObj);
            if (oIdx !== -1) {
                var existingIds = currentOrders.filter(function (o) { return o !== orderObj; }).map(function (o) { return o.id; });
                var existingPetIds = currentOrders.filter(function (o) { return o !== orderObj && o.petId; }).map(function (o) { return o.petId; });
                var tierHint = oIdx === 0 ? 'easy' : (oIdx === 1 ? 'medium' : 'hard');
                var hist = (typeof SAVE !== 'undefined' && Array.isArray(SAVE.recentOrdersHistory)) ? SAVE.recentOrdersHistory : [];
                currentOrders[oIdx] = (typeof generateContinuousOrder === 'function')
                    ? generateContinuousOrder(SAVE.playerLevel || 1, existingIds, tierHint, itemId, hist, existingPetIds)
                    : { id: 'ghe_lv2', done: false, gold: 48, exp: 15, petId: 'character01' };
            }
            persistCurrentBoardState();
            renderOrders();
            renderBoard();
            checkAutoDeliverRevealedOrders();
        };

        if (targetCardEl) {
            flyCompletedOrderToPet(targetCardEl, onDoneOrder);
        } else {
            onDoneOrder();
        }
    }
}

function orderGroupHasHoneyTicket(group) {
    if (!group || group.isAutoOrder) return false;
    var honeyUnlockedNow = (typeof ONBOARDING === 'undefined' || ONBOARDING.isFeatureUnlocked('honey'));
    if (!honeyUnlockedNow) return false;
    return group.hasHoneyTicket !== undefined ? !!group.hasHoneyTicket : true;
}

// Cập nhật lại giao diện đơn hàng & bàn cờ khi có sự kiện mới (người chơi chủ động bấm nút NỘP để giao)
function checkAutoDeliverRevealedOrders() {
    if (levelWon || !currentOrders || !ordersContainer) return;
    renderOrders();
    renderBoard();
}

// Tính phần trăm tiến độ màn chơi (0 -> 100%) theo số nhiệm vụ đã hoàn thành & cấp vật phẩm đang chế tạo trên bàn
function computeLevelProgressPct() {
    if (!currentOrders || !currentOrders.length) return 0;
    if (levelWon) return 100;

    var totalOrders = currentOrders.length;
    var doneOrders = 0;
    var totalUnits = 0;
    var doneUnits = 0;
    var activeNeedByLine = {};

    currentOrders.forEach(function (o) {
        var w = itemUnits(o.id);
        totalUnits += w;
        if (o.done) {
            doneOrders++;
            doneUnits += w;
        } else {
            var ln = itemLine(o.id);
            activeNeedByLine[ln] = (activeNeedByLine[ln] || 0) + w;
        }
    });

    if (totalUnits <= 0) return 0;
    if (doneOrders >= totalOrders) return 100;

    // Thu thập tổng đơn vị các vật phẩm cấp >= 2 đang có trên bàn cờ thuộc các nhánh nhiệm vụ chưa hoàn thành
    var boardUnitsByLine = {};
    if (boardData && boardData.length) {
        boardData.forEach(function (c) {
            if (!c || !c.id || c.isRock || c.isLocked || c.isBubble || GENERATORS[c.id]) return;
            var lv = itemLv(c.id);
            if (lv >= 2) {
                var ln = itemLine(c.id);
                boardUnitsByLine[ln] = (boardUnitsByLine[ln] || 0) + itemUnits(c.id);
            }
        });
    }

    var craftedRemainingUnits = 0;
    var totalRemainingUnits = Math.max(1, totalUnits - doneUnits);
    Object.keys(activeNeedByLine).forEach(function (ln) {
        var need = activeNeedByLine[ln];
        var have = boardUnitsByLine[ln] || 0;
        // Giới hạn tối đa 85% trọng số của nhánh chưa nộp để chỉ chạm 100% khi nộp xong nhiệm vụ
        craftedRemainingUnits += Math.min(need * 0.85, have);
    });

    // Kết hợp tiến độ số lượng nhiệm vụ đã nộp (50%) + tiến độ cấp vật phẩm chế tạo (50%)
    var orderRatio = doneOrders / totalOrders;
    var unitRatio = (doneUnits + craftedRemainingUnits) / totalUnits;
    var combinedPct = Math.round(((orderRatio * 0.45) + (unitRatio * 0.55)) * 100);
    return Math.max(0, Math.min(100, combinedPct));
}

function updateUIStats() {
    if (energyUI) energyUI.innerText = playerEnergy.toLocaleString('vi-VN');
    if (coinUI) coinUI.innerText = playerCoins.toLocaleString('vi-VN');
    if (gemUI) gemUI.innerText = playerGems.toLocaleString('vi-VN');

    var pLv = (typeof SAVE !== 'undefined' && SAVE.playerLevel) ? SAVE.playerLevel : (currentLevel || 1);
    var pExp = (typeof SAVE !== 'undefined' && SAVE.playerExp) ? SAVE.playerExp : 0;
    var expNeeded = (typeof getExpRequiredForLevel === 'function') ? getExpRequiredForLevel(pLv) : 50;
    var progPct = Math.min(100, Math.floor((pExp / expNeeded) * 100));

    if (currentLvBadgeUI) {
        var numEl = currentLvBadgeUI.querySelector('.lv-map-num');
        if (numEl) numEl.innerText = pLv;
        else currentLvBadgeUI.innerText = pLv;
        currentLvBadgeUI.style.setProperty('--lv-prog', progPct);
    }

    SAVE.coins = playerCoins;
    SAVE.gems = playerGems;
    SAVE.energy = playerEnergy;
    SAVE.level = pLv;
    SAVE.playerLevel = pLv;
    saveGame();
}

// ==========================================
// ĐỒNG BỘ ĐƠN HÀNG THEO NHÓM THÚ CƯNG (PET ORDER GROUPS)
// ==========================================
function syncCurrentOrdersFromGroups() {
    if (typeof ensurePetOrderGroups === 'function') {
        ensurePetOrderGroups(SAVE.playerLevel || 1);
    }
    var flat = [];
    if (SAVE && Array.isArray(SAVE.petOrderGroups)) {
        SAVE.petOrderGroups.forEach(function (group, gIdx) {
            if (group && Array.isArray(group.orders)) {
                group.orders.forEach(function (o, oIdx) {
                    o.petId = group.petId;
                    o.groupIdx = gIdx;
                    o.orderIdx = oIdx;
                    flat.push(o);
                });
            }
        });
    }
    currentOrders = flat;
    return currentOrders;
}

// Hiệu ứng vật phẩm bay từ bàn cờ lên khay đơn hàng (khi double-click hoặc chạm ô)
function flyItemToTraySlot(fromCellIdx, targetSlotEl, onFinish) {
    if (fromCellIdx === -1 || !boardData[fromCellIdx] || !boardData[fromCellIdx].id || boardData[fromCellIdx].isRock || boardData[fromCellIdx].isLocked || boardData[fromCellIdx].isBubble) {
        if (onFinish) onFinish();
        return;
    }

    var consumedItemId = boardData[fromCellIdx].id;
    // Xóa item trên bàn cờ ngay lập tức để chắc chắn vật phẩm được thu hồi khỏi bàn chơi
    boardData[fromCellIdx] = makeEmptyCell();
    if (selectedIndex === fromCellIdx) {
        selectedIndex = null;
        updateSellButton(null);
    }

    var cellEl = boardElement && boardElement.children[fromCellIdx];
    var cellImg = cellEl && cellEl.querySelector('.item-img');
    if (!cellEl || !cellImg || !targetSlotEl || (typeof window !== 'undefined' && window.autoBotRunning)) {
        if (cellEl) {
            if (cellImg) cellImg.style.visibility = 'hidden';
            var bdg = cellEl.querySelector('.board-item-ready-tick');
            if (bdg) bdg.remove();
            cellEl.classList.remove('order-ready-item');
        }
        if (onFinish) onFinish();
        return;
    }

    var srcRect = cellEl.getBoundingClientRect();
    var tgtRect = targetSlotEl.getBoundingClientRect();

    var flyer = document.createElement('img');
    flyer.src = cellImg.src || getItemImagePath(consumedItemId);
    flyer.style.cssText = 'position:fixed;pointer-events:none;z-index:180020;' +
        'width:' + (srcRect.width * 0.85) + 'px;height:' + (srcRect.height * 0.85) + 'px;' +
        'left:' + (srcRect.left + srcRect.width * 0.075) + 'px;top:' + (srcRect.top + srcRect.height * 0.075) + 'px;' +
        'filter:drop-shadow(0 0 10px #2ecc71);transition:none;';
    document.body.appendChild(flyer);

    cellImg.style.visibility = 'hidden';
    var oldBadge = cellEl.querySelector('.board-item-ready-tick');
    if (oldBadge) oldBadge.remove();
    cellEl.classList.remove('order-ready-item');

    var dx = (tgtRect.left + tgtRect.width * 0.5) - (srcRect.left + srcRect.width * 0.5);
    var dy = (tgtRect.top + tgtRect.height * 0.5) - (srcRect.top + srcRect.height * 0.5);

    safeAnimate(flyer, [
        { transform: 'translate(0, 0) scale(1)', opacity: 1 },
        { transform: 'translate(' + (dx * 0.45) + 'px, ' + (dy * 0.45 - 28) + 'px) scale(1.22)', opacity: 1, offset: 0.5 },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(0.85)', opacity: 0.95 }
    ], { duration: 380, easing: 'cubic-bezier(.2,.85,.32,1.15)' }, function () {
        if (flyer.parentNode) flyer.remove();
        triggerParticleBurst(targetSlotEl, ['#2ecc71', '#a8e6cf', '#ffd54f', '#ffffff']);
        if (onFinish) onFinish();
    });

    playSound('spawn');
}

// Xử lý Double Click / Double Tap vào ô chứa vật phẩm hoàn thành trên bàn cờ
function handleCellDoubleClick(cellIdx, cellEl) {
    if (cellIdx < 0 || cellIdx >= TOTAL_CELLS) return false;
    var cellData = boardData[cellIdx];
    if (!cellData || !cellData.id || cellData.isRock || cellData.isLocked || cellData.isBubble || GENERATORS[cellData.id]) return false;

    if (typeof isBoardCurrencyItem === 'function' && isBoardCurrencyItem(cellData.id)) {
        collectBoardCurrencyAtIndex(cellIdx);
        return true;
    }

    if (!SAVE || !Array.isArray(SAVE.petOrderGroups)) return false;
    var targetGroup = null;
    var targetOrder = null;

    for (var gi = 0; gi < SAVE.petOrderGroups.length; gi++) {
        var g = SAVE.petOrderGroups[gi];
        if (!g || !Array.isArray(g.orders)) continue;
        for (var oi = 0; oi < g.orders.length; oi++) {
            var o = g.orders[oi];
            if (o && o.id === cellData.id && !o.stashed) {
                targetGroup = g;
                targetOrder = o;
                break;
            }
        }
        if (targetOrder) break;
    }

    if (!targetOrder) return false;

    var slotEl = document.querySelector('.tray-item-slot[data-order-id="' + targetOrder.id + '"]:not(.stashed)');
    if (!slotEl) slotEl = document.querySelector('.tray-item-slot[data-order-id="' + targetOrder.id + '"]');

    targetOrder.stashed = true;
    targetOrder.stashedVerified = true;
    flyItemToTraySlot(cellIdx, slotEl, function () {
        persistCurrentBoardState();
        renderOrders();
        renderBoard();
    });

    return true;
}

// Giao toàn bộ nhóm nhiệm vụ của 1 thú cưng khi đủ điều kiện
function deliverPetOrderGroup(groupIdx) {
    if (!SAVE || !Array.isArray(SAVE.petOrderGroups) || !SAVE.petOrderGroups[groupIdx]) return;
    var group = SAVE.petOrderGroups[groupIdx];
    // Chống tuyệt đối lỗi giao trùng lặp cùng 1 nhóm nhiệm vụ nhiều lần khi bấm nhanh hoặc chạy Auto-Bot
    if (!group || group._isDelivering) return;
    group._isDelivering = true;

    clearTutorialHand();
    document.querySelectorAll('.btn-group-deliver').forEach(function (btn) {
        btn.classList.remove('hint-pulse');
        btn.disabled = true;
    });
    var groupEls = document.querySelectorAll('.pet-order-group');
    var trayEl = groupEls[groupIdx];

    // 1. Nếu có món nào chưa stashed mà đang có trên bàn cờ, cho bay lên khay trước
    var unstashed = group.orders.filter(function (o) { return !o.stashed; });
    var pendingFlights = 0;
    var allLaunched = false;
    var finishCalled = false;

    var completeGroupTransition = function () {
        var currentIdx = SAVE.petOrderGroups.indexOf(group);
        if (currentIdx !== -1) {
            SAVE.petOrderGroups.splice(currentIdx, 1);
        }
        // Xuất hiện nhóm nhiệm vụ mới lần lượt
        ensurePetOrderGroups(SAVE.playerLevel || 1);
        syncCurrentOrdersFromGroups();

        // Kiểm tra và giải phóng máy phát nếu đạt mốc đơn hàng (Đơn 7 mở Ba Lô, Đơn 10 mở Thùng Chứa)
        if (typeof checkAndUnlockGeneratorsByMilestone === 'function') {
            var unlocked = checkAndUnlockGeneratorsByMilestone(boardData);
            if (Array.isArray(unlocked) && unlocked.length > 0) {
                unlocked.forEach(function (genId) {
                    var genIdx = boardData.findIndex(function (c) { return c && c.id === genId; });
                    var genName = (typeof getItemCleanName === 'function') ? getItemCleanName(genId) : 'Máy Phát Mới';
                    if (genIdx !== -1 && boardElement && boardElement.children[genIdx]) {
                        var rCell = boardElement.children[genIdx];
                        triggerParticleBurst(rCell, ['#ffd700', '#ffeb3b', '#e91e63', '#00e676', '#00b0ff', '#ffffff']);
                        showFloatingBadge(rCell, '🎉 ĐÃ MỞ KHÓA ' + genName.toUpperCase() + '! 🎉', '#e67e22');
                    }
                    if (typeof showToast === 'function') {
                        showToast('🎉 Đã mở khóa ' + genName + '! Sẵn sàng nhận nhiệm vụ mới!', 4000);
                    }
                });
            }
        }
        if (typeof ensureAllGeneratorsOnBoard === 'function') {
            ensureAllGeneratorsOnBoard(boardData, currentOrders);
        }
        if (typeof populateRockHiddenItems === 'function') {
            populateRockHiddenItems(boardData);
        }
        sanitizeBoardAndSaveItems(boardData);
        persistCurrentBoardState();
        renderOrders();
        renderBoard();

        var nextActiveGroup = (SAVE && Array.isArray(SAVE.petOrderGroups) && SAVE.petOrderGroups[0]) ? SAVE.petOrderGroups[0] : null;
        if (nextActiveGroup && nextActiveGroup.isNewGenIntroGroup && nextActiveGroup.newGenId) {
            var introGenIdx = boardData.findIndex(function (c) {
                return c && c.id === nextActiveGroup.newGenId && !c.isRock && !c.isLocked;
            });
            if (introGenIdx !== -1 && boardElement && boardElement.children[introGenIdx]) {
                var introGenCell = boardElement.children[introGenIdx];
                introGenCell.classList.add('hint-pulse');
                triggerParticleBurst(introGenCell, ['#ffd700', '#00e676', '#ffeb3b', '#ffffff']);
                showFloatingBadge(introGenCell, '👇 Chạm lấy đồ mới!', '#e65100');
            }
        }
    };

    var finishDelivery = function () {
        var baseGroupGold = 0;
        var baseGroupExp = 0;

        group.orders.forEach(function (o) {
            var rw = (typeof orderReward === 'function') ? orderReward(o.id) : 50;
            var ex = (typeof orderExp === 'function') ? orderExp(o.id) : 15;
            baseGroupGold += (o.gold || rw);
            baseGroupExp += (o.exp || ex);

            if (typeof recordOrderDelivered === 'function') {
                recordOrderDelivered(o.id);
            }
        });

        // Kích hoạt khoảng nghỉ cho Slot 1 sau khi nộp món cấp cao (Tension & Release)
        // (Nếu đang trong chu kỳ lặp lại 2 lần của Ghế thì chưa nghỉ vội để giữ đúng nhịp lặp lại)
        var slot1Order = group.orders.find(function (o) { return o.slotType === 'hard'; });
        if (slot1Order && (!SAVE.slot1ChairRepeat || !SAVE.slot1ChairRepeat.itemId)) {
            var s1Lv = parseInt(String(slot1Order.id).split('_lv')[1], 10) || 1;
            if (typeof getSlot1RestOrdersForLevel === 'function') {
                SAVE.slot1RestCooldown = getSlot1RestOrdersForLevel(s1Lv);
            }
        }

        // Thưởng hoàn thành trọn vẹn nhóm nhiệm vụ: Cộng toàn bộ EXP và Vàng gốc của các món + thưởng bonus 10% (Happy Order thưởng thêm 25% + Vật phẩm Năng lượng/Xu trên bàn)
        var isHappyGroup = !!(group.isHappyOrder || (group.petId === 'character07'));
        var bonusGoldPct = isHappyGroup ? 0.25 : 0.10;
        var bonusExpPct = isHappyGroup ? 0.25 : 0.15;
        var bonusGold = Math.max(10, Math.round(baseGroupGold * bonusGoldPct));
        var bonusExp = Math.max(10, Math.round(baseGroupExp * bonusExpPct));
        var totalGold = baseGroupGold + bonusGold;
        var totalExp = baseGroupExp + bonusExp;

        playerCoins += totalGold;
        var earnedStars = Math.max(1, group.orders.length) + (isHappyGroup ? 1 : 0);
        if (typeof SAVE !== 'undefined' && SAVE) {
            SAVE.questStars = (SAVE.questStars || 0) + earnedStars;
        }
        if (typeof updateStarChestUI === 'function') {
            updateStarChestUI();
        }
        if (typeof recordDailyTaskProgress === 'function') {
            recordDailyTaskProgress('order', 1);
        }

        // Nếu là Đơn Tự Động (Auto-Order) hoặc Đơn Nhập Môn máy phát mới (Intro Order), cộng thẳng Năng lượng thưởng nóng!
        var autoBonusEnergy = ((group.isAutoOrder || group.isNewGenIntroGroup) && typeof group.bonusEnergy === 'number') ? group.bonusEnergy : 0;
        if (autoBonusEnergy > 0) {
            playerEnergy = Math.min(getEnergyOverflowCap(), playerEnergy + autoBonusEnergy);
            if (typeof SAVE !== 'undefined' && SAVE) SAVE.energy = playerEnergy;
        }

        // Nếu là Đơn Hào Phóng (Happy Order / Mèo Anh), thưởng thêm 1 viên Năng lượng hoặc Xu lên ô trống (nếu bàn đầy thì đẩy vào Khay Thưởng Tạm!)
        var happyBonusLabel = autoBonusEnergy > 0 ? (' | +' + autoBonusEnergy + ' ⚡') : '';
        if (!group.isAutoOrder && !group.isNewGenIntroGroup && isHappyGroup && typeof getEmptyIndexes === 'function' && boardData) {
            var freeCells = getEmptyIndexes(boardData);
            var rewardDropId = (Math.random() < 0.6) ? 'board_energy_lv2' : 'board_coin_lv2';
            if (freeCells.length > 0) {
                var dropCellIdx = freeCells[Math.floor(Math.random() * freeCells.length)];
                boardData[dropCellIdx] = { id: rewardDropId, isRock: false, isLocked: false };
                happyBonusLabel += (rewardDropId.indexOf('energy') !== -1) ? ' | +⚡ Quà!' : ' | +🪙 Quà!';
            } else if (typeof enqueueRewardItemToPouch === 'function') {
                enqueueRewardItemToPouch(rewardDropId);
                happyBonusLabel += ' | +🎁 Vào Khay Thưởng!';
            }
        }

        // Chuẩn Gossip Harbor: Đơn Tự Động (Auto-Order) xả Max-Level lấy Vàng & Năng lượng nhưng KHÔNG thưởng vé mini-game để tránh farm vé vô hạn
        // Đồng thời chỉ cộng & bay vé Mini-game cho các nhiệm vụ xuất hiện từ Level 4+ có gắn vé Mật Ong
        var awardMiniTicket = orderGroupHasHoneyTicket(group);

        if (trayEl) {
            spawnFlyingCurrency(trayEl, 'gold', totalGold);
            if (autoBonusEnergy > 0) {
                spawnFlyingCurrency(trayEl, 'energy', autoBonusEnergy);
            }
            if (awardMiniTicket && typeof window.HONEY_MINIGAME !== 'undefined' && typeof window.HONEY_MINIGAME.awardTicketFromOrder === 'function') {
                window.HONEY_MINIGAME.awardTicketFromOrder(trayEl, 1);
            }
            triggerParticleBurst(trayEl, ['#2ecc71', '#a8e6cf', '#ffd54f', '#ffffff']);
            showFloatingBadge(trayEl, 'Trọn bộ! +' + totalGold + ' 🪙 | +' + totalExp + ' XP | +' + earnedStars + ' ⭐' + happyBonusLabel, '#2e7d32');
        } else if (awardMiniTicket && typeof window.HONEY_MINIGAME !== 'undefined' && typeof window.HONEY_MINIGAME.awardTicketFromOrder === 'function') {
            window.HONEY_MINIGAME.awardTicketFromOrder(null, 1);
        }

        if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.onFirstOrderDelivered === 'function') {
            ONBOARDING.onFirstOrderDelivered();
        }
        if (typeof addPlayerExp === 'function') {
            addPlayerExp(totalExp, function (newLevel) {
                if (typeof window !== 'undefined' && window.autoBotRunning) {
                    triggerLevelUp(newLevel);
                } else {
                    setTimeout(function () { triggerLevelUp(newLevel); }, 650);
                }
            });
        }

        playSound('win');
        if (typeof getPetThankDialogue === 'function' && group.orders && group.orders[0]) {
            var thankMsg = getPetThankDialogue(group.petId, group.orders[0].id);
            setPetSpeech(group.petId, thankMsg, 3200);
        }
        updateUIStats();
        selectedIndex = null;
        updateSellButton(null);

        if (trayEl && !(typeof window !== 'undefined' && window.autoBotRunning)) {
            safeAnimate(trayEl, [
                { transform: 'scale(1)', opacity: 1 },
                { transform: 'scale(1.08) translateY(-8px)', opacity: 1, offset: 0.3 },
                { transform: 'scale(0.8) translateY(-30px)', opacity: 0 }
            ], { duration: 400, easing: 'ease-in-out' });
        }

        if (typeof window !== 'undefined' && window.autoBotRunning) {
            completeGroupTransition();
        } else {
            setTimeout(completeGroupTransition, 420);
        }
    };

    var tryFinishDelivery = function () {
        if (!allLaunched || pendingFlights > 0 || finishCalled) return;
        finishCalled = true;
        finishDelivery();
    };

    unstashed.forEach(function (o) {
        var matchIdx = findOrderMatch(boardData, o.id);
        if (matchIdx !== -1) {
            var slotEl = trayEl && (
                trayEl.querySelector('.tray-item-slot[data-order-id="' + o.id + '"]:not(.stashed)') ||
                trayEl.querySelector('.tray-item-slot[data-order-id="' + o.id + '"]')
            );
            if (slotEl) slotEl.classList.add('stashed');
            o.stashed = true;
            o.stashedVerified = true;
            pendingFlights++;
            flyItemToTraySlot(matchIdx, slotEl, function () {
                pendingFlights--;
                tryFinishDelivery();
            });
        }
    });

    allLaunched = true;
    tryFinishDelivery();
}

function applyBoardNpcAndChestConfig() {
    var cfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;
    if (!cfg) return;

    // 1. Áp dụng vị trí Rương Sao nhận quà (đẩy cao lên gần nút Setting)
    var chestTools = document.getElementById('scene-right-tools');
    if (chestTools && cfg.starChestPosition) {
        var cp = cfg.starChestPosition;
        if (cp.top !== undefined && cp.top !== null) {
            chestTools.style.top = (typeof cp.top === 'number') ? (cp.top + 'px') : cp.top;
            chestTools.style.bottom = 'auto';
        } else if (cp.bottom !== undefined && cp.bottom !== null) {
            chestTools.style.bottom = (typeof cp.bottom === 'number') ? (cp.bottom + 'px') : cp.bottom;
            chestTools.style.top = 'auto';
        }
        if (cp.right !== undefined && cp.right !== null) {
            chestTools.style.right = (typeof cp.right === 'number') ? (cp.right + 'px') : cp.right;
        }
    }

    // 2. Áp dụng kích thước và vị trí cho từng NPC & hòn đảo npc_bg.webp trên bàn chơi
    if (!ordersContainer || !cfg.boardNpcDisplay) return;
    var dispMap = cfg.boardNpcDisplay;
    var defIsland = dispMap.defaultIsland || { width: 56, bottom: -16, offsetX: 2 };

    var groups = ordersContainer.querySelectorAll('.pet-order-group');
    groups.forEach(function (groupEl) {
        var petId = groupEl.dataset.petId || 'character01';
        var npcCfg = dispMap[petId] || dispMap['character01'] || {};
        var avatarWrap = groupEl.querySelector('.pet-group-avatar-wrap');
        var avatarEl = groupEl.querySelector('.pet-group-avatar-canvas, .pet-group-avatar-img');
        var islandEl = groupEl.querySelector('.pet-group-island-img');

        if (avatarWrap && npcCfg.bustHeight !== undefined && npcCfg.bustHeight !== null) {
            var bhStr = (typeof npcCfg.bustHeight === 'number') ? (npcCfg.bustHeight + 'px') : String(npcCfg.bustHeight);
            avatarWrap.style.setProperty('height', bhStr, 'important');
        }

        if (avatarEl) {
            if (npcCfg.height !== undefined && npcCfg.height !== null) {
                var hStr = (typeof npcCfg.height === 'number') ? (npcCfg.height + 'px') : String(npcCfg.height);
                avatarEl.style.setProperty('height', hStr, 'important');
                if (avatarWrap && (npcCfg.bustHeight === undefined || npcCfg.bustHeight === null)) {
                    var wrapH = (typeof npcCfg.height === 'number') ? ((npcCfg.height + 4) + 'px') : hStr;
                    avatarWrap.style.setProperty('height', wrapH, 'important');
                }
            }
            if (npcCfg.width !== undefined && npcCfg.width !== null) {
                var wStr = (typeof npcCfg.width === 'number') ? (npcCfg.width + 'px') : String(npcCfg.width);
                avatarEl.style.setProperty('width', wStr, 'important');
                avatarEl.style.setProperty('max-width', 'none', 'important');
            }
            if (npcCfg.bottom !== undefined && npcCfg.bottom !== null) {
                var bStr = (typeof npcCfg.bottom === 'number') ? (npcCfg.bottom + 'px') : String(npcCfg.bottom);
                avatarEl.style.setProperty('bottom', bStr, 'important');
            }
            if (npcCfg.offsetX !== undefined && npcCfg.offsetX !== null) {
                var oxStr = (typeof npcCfg.offsetX === 'number') ? (npcCfg.offsetX + 'px') : String(npcCfg.offsetX);
                avatarEl.style.setProperty('left', oxStr, 'important');
            }
        }

        if (islandEl) {
            if (dispMap.showIsland === false) {
                islandEl.style.display = 'none';
            } else {
                islandEl.style.display = '';
                var iw = (npcCfg.islandWidth !== undefined) ? npcCfg.islandWidth : defIsland.width;
                var ib = (npcCfg.islandBottom !== undefined) ? npcCfg.islandBottom : defIsland.bottom;
                var iox = (npcCfg.islandOffsetX !== undefined) ? npcCfg.islandOffsetX : defIsland.offsetX;
                if (iw !== undefined && iw !== null) {
                    islandEl.style.setProperty('width', (typeof iw === 'number') ? (iw + 'px') : String(iw), 'important');
                }
                if (ib !== undefined && ib !== null) {
                    islandEl.style.setProperty('bottom', (typeof ib === 'number') ? (ib + 'px') : String(ib), 'important');
                }
                if (iox !== undefined && iox !== null) {
                    var oxVal = (typeof iox === 'number') ? (iox + 'px') : String(iox);
                    islandEl.style.setProperty('left', 'calc(50% + ' + oxVal + ')', 'important');
                }
            }
        }
    });
}
window.applyBoardNpcAndChestConfig = applyBoardNpcAndChestConfig;

function computePetOrderGroupTotalGold(group) {
    if (!group || !Array.isArray(group.orders) || !group.orders.length) return 0;
    var baseGold = 0;
    group.orders.forEach(function (o) {
        var rw = (typeof orderReward === 'function') ? orderReward(o.id) : 50;
        baseGold += (o.gold || rw);
    });
    var isHappy = !!(group.isHappyOrder || (group.petId === 'character07'));
    var bonusGold = Math.max(10, Math.round(baseGold * (isHappy ? 0.25 : 0.10)));
    return baseGold + bonusGold;
}

function initOrdersDragScroll() {
    var scrollHost = document.getElementById('merge-order-strip') || ordersContainer;
    var track = document.getElementById('merge-order-track');
    if (!scrollHost) return;

    if (scrollHost._clampOrderScroll) {
        scrollHost._clampOrderScroll();
        return;
    }

    var offsetX = 0;
    var isDown = false;
    var activePointerId = null;
    var startX = 0;
    var startOffsetX = 0;
    var dragged = false;

    function getMaxOffset() {
        if (!track) return 0;
        return Math.max(0, track.scrollWidth - scrollHost.clientWidth + 14);
    }

    function applyOffset(val) {
        var maxOff = getMaxOffset();
        offsetX = Math.max(0, Math.min(maxOff, val));
        if (track) {
            track.style.transform = offsetX > 0 ? ('translate3d(' + (-offsetX) + 'px, 0, 0)') : '';
        }
    }

    scrollHost._clampOrderScroll = function () {
        applyOffset(offsetX);
    };
    scrollHost._resetOrderScroll = function () {
        applyOffset(0);
    };

    scrollHost.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        isDown = true;
        activePointerId = e.pointerId;
        dragged = false;
        startX = e.clientX;
        startOffsetX = offsetX;
    });

    window.addEventListener('pointermove', function (e) {
        if (!isDown || (activePointerId !== null && e.pointerId !== activePointerId)) return;
        var dx = e.clientX - startX;
        if (Math.abs(dx) > 6) dragged = true;
        if (dragged) {
            applyOffset(startOffsetX - dx);
        }
    });

    function endDrag(e) {
        if (!isDown || (activePointerId !== null && e && e.pointerId !== activePointerId)) return;
        isDown = false;
        activePointerId = null;
        if (dragged) {
            scrollHost._suppressClickUntil = Date.now() + 180;
            dragged = false;
        }
    }

    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    scrollHost.addEventListener('wheel', function (e) {
        var delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
        if (!delta) return;
        var maxOff = getMaxOffset();
        if (maxOff <= 0) return;
        e.preventDefault();
        applyOffset(offsetX + delta);
    }, { passive: false });

    window.addEventListener('resize', function () {
        applyOffset(offsetX);
    });

    scrollHost.addEventListener('click', function (e) {
        if (scrollHost._suppressClickUntil && Date.now() < scrollHost._suppressClickUntil) {
            e.stopPropagation();
            e.preventDefault();
        }
    }, true);
}

function renderOrders() {
    if (!ordersContainer) return;
    initOrdersDragScroll();

    syncCurrentOrdersFromGroups();

    var webs = countWebs(boardData);
    if (webCountUI) webCountUI.innerText = `${webs}`;

    var groups = (SAVE && Array.isArray(SAVE.petOrderGroups)) ? SAVE.petOrderGroups : [];
    if (!groups.length) {
        if (typeof ensurePetOrderGroups === 'function') {
            ensurePetOrderGroups(SAVE.playerLevel || 1);
            groups = (SAVE && Array.isArray(SAVE.petOrderGroups)) ? SAVE.petOrderGroups : [];
        }
    }
    if (!groups.length) {
        ordersContainer.innerHTML = '';
        return;
    }

    // Đếm các vật phẩm khả dụng trên bàn cờ (tuyệt đối không tính vật phẩm đang nằm trong bong bóng)
    var availableBoardItems = {};
    if (boardData && boardData.length) {
        boardData.forEach(function (c) {
            if (c && c.id && !c.isLocked && !c.isRock && !c.isBubble && !GENERATORS[c.id]) {
                availableBoardItems[c.id] = (availableBoardItems[c.id] || 0) + 1;
            }
        });
    }

    // Hiển thị các nhiệm vụ của các NPC cùng lúc và nối liền nhau trên bàn chơi (chuẩn 4 khe chính + tối đa 1 Auto-Order)
    var maxVisibleGroups = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.multiNpcOrders && typeof GAME_CONFIG.multiNpcOrders.maxSimultaneousNpcs === 'number')
        ? GAME_CONFIG.multiNpcOrders.maxSimultaneousNpcs
        : 4;
    var hasAutoInGroups = groups.some(function (g) { return g && g.isAutoOrder; });
    var effectiveVisibleLimit = hasAutoInGroups ? (maxVisibleGroups + 1) : maxVisibleGroups;
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.isLv1HardTutorialActive === 'function' && ONBOARDING.isLv1HardTutorialActive()) {
        effectiveVisibleLimit = 1;
    }

    // ƯU TIÊN ĐẨY THẺ SẴN SÀNG GIAO (ALL READY) & AUTO-ORDER SANG SÁT MÉP TRÁI (Chuẩn Travel Town / Gossip Harbor)
    var autoSortEnabled = !(typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.multiNpcOrders && GAME_CONFIG.multiNpcOrders.orderTiering && GAME_CONFIG.multiNpcOrders.orderTiering.autoSortReadyLeft === false);
    if (autoSortEnabled && groups.length > 1) {
        var scoreAvail = Object.assign({}, availableBoardItems);
        var scored = groups.map(function (g, origIdx) {
            var total = (g && Array.isArray(g.orders)) ? g.orders.length : 0;
            var readyCnt = 0;
            if (total > 0) {
                var localAvail = Object.assign({}, scoreAvail);
                g.orders.forEach(function (o) {
                    if (!o) return;
                    if (o.stashed) {
                        readyCnt++;
                    } else if (localAvail[o.id] && localAvail[o.id] > 0) {
                        readyCnt++;
                        localAvail[o.id]--;
                    }
                });
            }
            var isAllReady = (total > 0 && readyCnt === total);
            var rank = isAllReady
                ? (g.isAutoOrder ? 0 : 1)
                : (g.isAutoOrder ? 2 : (readyCnt > 0 ? 3 : 4));
            var ratio = total > 0 ? (readyCnt / total) : 0;
            return { grp: g, origIdx: origIdx, rank: rank, ratio: ratio, isAllReady: isAllReady };
        });

        var orderChanged = false;
        var sorted = scored.slice().sort(function (a, b) {
            if (a.rank !== b.rank) return a.rank - b.rank;
            if (a.ratio !== b.ratio) return b.ratio - a.ratio;
            return a.origIdx - b.origIdx;
        });
        for (var siCheck = 0; siCheck < sorted.length; siCheck++) {
            if (sorted[siCheck].origIdx !== siCheck) {
                orderChanged = true;
                break;
            }
        }
        if (orderChanged && SAVE && Array.isArray(SAVE.petOrderGroups)) {
            SAVE.petOrderGroups = sorted.map(function (x) { return x.grp; });
            groups = SAVE.petOrderGroups;
            // Nếu có đơn vừa nhảy lên đầu vì đã sẵn sàng giao, kéo dải đơn về sát trái để người chơi bấm Giao ngay!
            if (sorted[0] && sorted[0].isAllReady) {
                var stripEl = document.getElementById('merge-order-strip');
                if (stripEl && typeof stripEl._resetOrderScroll === 'function') {
                    stripEl._resetOrderScroll();
                }
            }
        }
    }

    var visibleGroups = groups.slice(0, effectiveVisibleLimit);
    ordersContainer.classList.toggle('is-multi-npc', visibleGroups.length > 1);
    ordersContainer.dataset.npcCount = String(visibleGroups.length);

    // TỐI ƯU HÓA DOM RECONCILIATION: Tránh xóa innerHTML gây giật nháy khi bấm máy sinh đồ
    var existingGroupEls = ordersContainer.querySelectorAll('.pet-order-group');
    var canReconcile = (existingGroupEls.length === visibleGroups.length);
    if (canReconcile) {
        for (var ci = 0; ci < visibleGroups.length; ci++) {
            var vg = visibleGroups[ci];
            var eg = existingGroupEls[ci];
            if (!eg || eg.dataset.petId !== vg.petId) {
                canReconcile = false;
                break;
            }
            var itemSlots = eg.querySelectorAll('.tray-item-slot');
            if (itemSlots.length !== (vg.orders ? vg.orders.length : 0)) {
                canReconcile = false;
                break;
            }
            for (var si = 0; si < vg.orders.length; si++) {
                if (itemSlots[si].dataset.orderId !== vg.orders[si].id) {
                    canReconcile = false;
                    break;
                }
            }
            if (!canReconcile) break;
        }
    }

    if (canReconcile) {
        // Cập nhật trạng thái trực tiếp trên DOM hiện có (giữ nguyên Canvas hoạt ảnh, không bị giật nháy)
        visibleGroups.forEach(function (group, gIdx) {
            var groupEl = existingGroupEls[gIdx];
            var curCnt = group.orders ? group.orders.length : 1;
            groupEl.classList.remove('item-count-1', 'item-count-2', 'item-count-3');
            groupEl.classList.add('item-count-' + Math.min(3, Math.max(1, curCnt)));
            var trayWrap = groupEl.querySelector('.pet-group-tray-wrap');
            var itemSlots = groupEl.querySelectorAll('.tray-item-slot');
            var allReady = true;

            group.orders.forEach(function (o, oIdx) {
                var isReady = false;
                if (o.stashed) {
                    isReady = true;
                } else if (availableBoardItems[o.id] && availableBoardItems[o.id] > 0) {
                    isReady = true;
                    availableBoardItems[o.id]--;
                } else {
                    isReady = false;
                    allReady = false;
                }

                var slot = itemSlots[oIdx];
                if (slot) {
                    for (var bi = 1; bi <= 9; bi++) {
                        slot.classList.remove('cell-bg-0' + bi);
                    }

                    if (isReady) {
                        if (!slot.classList.contains('ready-glow')) slot.classList.add('ready-glow');
                        if (!slot.querySelector('.tray-check-icon')) {
                            var chk = document.createElement('img');
                            chk.className = 'tray-check-icon';
                            chk.src = 'assets/images_webp/ui/icon_check.webp';
                            chk.alt = '✓';
                            slot.appendChild(chk);
                        }
                    } else {
                        slot.classList.remove('ready-glow');
                        var oldChk = slot.querySelector('.tray-check-icon');
                        if (oldChk) oldChk.remove();
                    }

                    if (o.stashed) {
                        if (!slot.classList.contains('stashed')) slot.classList.add('stashed');
                    } else {
                        slot.classList.remove('stashed');
                    }
                }
            });

            // Cập nhật cụm huy hiệu thưởng [1 Tổ Ong + Vàng] & nút GIAO góc trên phải khay
            var topRow = groupEl.querySelector('.pet-group-top-row');
            var rwStack = groupEl.querySelector('.pet-group-reward-stack');
            var rwPill = groupEl.querySelector('.pet-group-gold-pill') || groupEl.querySelector('.pet-group-reward-pill:not(.pet-group-ticket-pill)');
            if (rwPill) {
                var rwNumEl = rwPill.querySelector('.reward-pill-val');
                if (rwNumEl) rwNumEl.textContent = computePetOrderGroupTotalGold(group).toLocaleString('vi-VN');
                if (!rwStack) rwPill.style.display = (allReady && group.orders.length > 0) ? 'none' : 'inline-flex';
            }
            if (rwStack) {
                var wantTicket = orderGroupHasHoneyTicket(group);
                var curTicketPill = rwStack.querySelector('.pet-group-ticket-pill');
                if (wantTicket && !curTicketPill) {
                    var newTicketPill = document.createElement('div');
                    newTicketPill.className = 'pet-group-reward-pill pet-group-ticket-pill';
                    newTicketPill.innerHTML = '<span class="reward-pill-val">1</span>' +
                        '<img src="assets/Minigame/matong/icon_nhiemvu.webp" alt="Vé Mật Ong">';
                    rwStack.insertBefore(newTicketPill, rwStack.firstChild);
                } else if (!wantTicket && curTicketPill) {
                    curTicketPill.remove();
                }
                rwStack.style.display = (allReady && group.orders.length > 0) ? 'none' : 'flex';
            }
            if (topRow || trayWrap) {
                var btnHost = topRow || trayWrap;
                var existingDeliverBtn = groupEl.querySelector('.btn-group-deliver');
                if (allReady && group.orders.length > 0) {
                    groupEl.classList.add('is-all-ready');
                    if (!existingDeliverBtn) {
                        var petObj = (typeof PET_CHARACTERS !== 'undefined')
                            ? PET_CHARACTERS.find(function (p) { return p.id === group.petId; })
                            : null;
                        var petName = petObj ? petObj.name : 'Bạn đồng hành';

                        var deliverBtn = document.createElement('button');
                        deliverBtn.className = 'btn-3s btn-green btn-group-deliver';
                        deliverBtn.type = 'button';
                        deliverBtn.title = 'Nhấn để giao toàn bộ đơn hàng cho ' + petName + '!';
                        deliverBtn.innerHTML = '<span class="btn-3s-bg" aria-hidden="true">' +
                            '<span class="b3-left"></span><span class="b3-mid"></span><span class="b3-right"></span>' +
                            '</span><span class="btn-3s-text">Giao</span>';

                        deliverBtn.addEventListener('click', function (e) {
                            e.stopPropagation();
                            clearTutorialHand();
                            deliverBtn.classList.remove('hint-pulse');
                            deliverPetOrderGroup(gIdx);
                        });
                        btnHost.appendChild(deliverBtn);
                    }
                } else {
                    groupEl.classList.remove('is-all-ready');
                    if (existingDeliverBtn) existingDeliverBtn.remove();
                }
            }
        });
        syncPendingGeneratorDock();
        applyBoardNpcAndChestConfig();
        updateOrderActionTutorials();
        return;
    }

    // Bảo toàn bong bóng thoại nếu đang hiển thị
    if (npcSpeechBubble && ordersContainer.contains(npcSpeechBubble)) {
        var rightCol = document.getElementById('scene-right-column');
        if (rightCol) rightCol.appendChild(npcSpeechBubble);
    }

    ordersContainer.innerHTML = '';

    visibleGroups.forEach(function (group, gIdx) {
        var petObj = (typeof PET_CHARACTERS !== 'undefined')
            ? PET_CHARACTERS.find(function (p) { return p.id === group.petId; })
            : null;
        var petName = petObj ? petObj.name : 'Bạn đồng hành';
        var petImgSrc = petObj ? petObj.img : ('assets/images_webp/ui/' + (group.petId || 'character01') + '.webp');

        var groupEl = document.createElement('div');
        groupEl.className = 'pet-order-group item-count-' + (group.orders ? group.orders.length : 1);
        groupEl.dataset.groupIdx = gIdx;
        groupEl.dataset.petId = group.petId;
        if (group.isHappyOrder) {
            groupEl.classList.add('is-happy-order');
        }

        var allReady = true;
        var groupOrderStates = [];

        group.orders.forEach(function (o) {
            var ready = false;
            if (o.stashed) {
                ready = true;
            } else if (availableBoardItems[o.id] && availableBoardItems[o.id] > 0) {
                ready = true;
                availableBoardItems[o.id]--;
            } else {
                ready = false;
                allReady = false;
            }
            groupOrderStates.push(ready);
        });

        if (allReady && group.orders.length > 0) {
            groupEl.classList.add('is-all-ready');
        }

        // Hàng trên của khay: Bên trái là NPC bán thân (giấu chân sau khay), Bên phải là Huy hiệu thưởng Vàng (200 🪙) hoặc nút Giao
        var topRow = document.createElement('div');
        topRow.className = 'pet-group-top-row';

        var avatarWrap = document.createElement('div');
        avatarWrap.className = 'pet-group-avatar-wrap';
        avatarWrap.title = 'Chạm để trò chuyện cùng ' + petName;

        var islandImg = document.createElement('img');
        islandImg.className = 'pet-group-island-img';
        islandImg.src = 'assets/images_webp/board/npc_bg.webp';
        islandImg.alt = '';
        islandImg.style.display = 'none';
        avatarWrap.appendChild(islandImg);

        var petAvatarObj = createPetAvatarElement(group.petId, petName, petImgSrc);
        avatarWrap.appendChild(petAvatarObj.element);
        groupEl._petAvatarObj = petAvatarObj;

        avatarWrap.addEventListener('click', function () {
            if (petAvatarObj && typeof petAvatarObj.playAction === 'function') {
                petAvatarObj.playAction(1);
            }
            var liveGrp = (SAVE && Array.isArray(SAVE.petOrderGroups) && SAVE.petOrderGroups[gIdx]) ? SAVE.petOrderGroups[gIdx] : group;
            var sampleOrder = (liveGrp.orders && liveGrp.orders[0]) ? liveGrp.orders[0].id : '';
            var npcProf = (typeof getNpcProfileConfig === 'function') ? getNpcProfileConfig(liveGrp.petId) : null;
            var titlePrefix = (liveGrp.questTitle)
                ? ('[' + liveGrp.questTitle + '] ')
                : (npcProf && npcProf.chapter ? ('[' + npcProf.chapter + ' · ' + npcProf.name + '] ') : '');
            var quote = liveGrp.contextDialogue
                ? (titlePrefix + liveGrp.contextDialogue)
                : ((typeof getPetOrderDialogue === 'function')
                    ? (titlePrefix + getPetOrderDialogue(sampleOrder, liveGrp.petId))
                    : ('Chào bạn! Hãy giúp mình chuẩn bị đồ dã ngoại nhé!'));
            setPetSpeech(liveGrp.petId, quote, 4500, { noTruncate: true });
        });

        topRow.appendChild(avatarWrap);

        var totalGroupGold = computePetOrderGroupTotalGold(group);
        var rewardStack = document.createElement('div');
        rewardStack.className = 'pet-group-reward-stack';
        rewardStack.style.display = (allReady && group.orders.length > 0) ? 'none' : 'flex';

        if (group.isAutoOrder) {
            groupEl.classList.add('is-auto-order');
            if (group.bonusEnergy > 0) {
                var autoEnergyPill = document.createElement('div');
                autoEnergyPill.className = 'pet-group-reward-pill pet-group-energy-pill';
                autoEnergyPill.innerHTML = '<span class="reward-pill-val">+' + group.bonusEnergy + '</span>' +
                    '<img src="assets/images_webp/ui/icon_nangluong.webp" alt="Năng lượng">';
                rewardStack.appendChild(autoEnergyPill);
            }
        } else if (orderGroupHasHoneyTicket(group)) {
            var ticketPill = document.createElement('div');
            ticketPill.className = 'pet-group-reward-pill pet-group-ticket-pill';
            ticketPill.innerHTML = '<span class="reward-pill-val">1</span>' +
                '<img src="assets/Minigame/matong/icon_nhiemvu.webp" alt="Vé Mật Ong">';
            rewardStack.appendChild(ticketPill);
        }

        var rewardPill = document.createElement('div');
        rewardPill.className = 'pet-group-reward-pill pet-group-gold-pill';
        rewardPill.innerHTML = '<span class="reward-pill-val">' + totalGroupGold.toLocaleString('vi-VN') + '</span>' +
            '<img src="assets/images_webp/ui/icon_glod.webp" alt="Vàng">';
        rewardStack.appendChild(rewardPill);

        topRow.appendChild(rewardStack);

        if (allReady && group.orders.length > 0) {
            var deliverBtn = document.createElement('button');
            deliverBtn.className = 'btn-3s btn-green btn-group-deliver';
            deliverBtn.type = 'button';
            deliverBtn.title = 'Nhấn để giao toàn bộ đơn hàng cho ' + petName + '!';
            deliverBtn.innerHTML = '<span class="btn-3s-bg" aria-hidden="true">' +
                '<span class="b3-left"></span><span class="b3-mid"></span><span class="b3-right"></span>' +
                '</span><span class="btn-3s-text">Giao</span>';

            deliverBtn.addEventListener('click', function (e) {
                e.stopPropagation();
                clearTutorialHand();
                deliverBtn.classList.remove('hint-pulse');
                deliverPetOrderGroup(gIdx);
            });
            topRow.appendChild(deliverBtn);
        }

        groupEl.appendChild(topRow);

        // Khay đơn hàng 3 mảnh ghép từ ảnh bg_giao_left / bg_giao_center / bg_giao_right (tối thiểu 2 item, tối đa 3 item)
        var trayWrap = document.createElement('div');
        trayWrap.className = 'pet-group-tray-wrap';

        var trayEl = document.createElement('div');
        trayEl.className = 'pet-group-tray';

        var trayBg = document.createElement('div');
        trayBg.className = 'tray-bg';
        trayBg.setAttribute('aria-hidden', 'true');
        trayBg.innerHTML = '<div class="tray-bg-left"></div><div class="tray-bg-mid"></div><div class="tray-bg-right"></div>';
        trayEl.appendChild(trayBg);

        var itemsEl = document.createElement('div');
        itemsEl.className = 'tray-items';

        group.orders.forEach(function (o, oIdx) {
            var isReady = groupOrderStates[oIdx];
            var slot = document.createElement('div');
            slot.className = 'tray-item-slot' + (isReady ? ' ready-glow' : '') + (o.stashed ? ' stashed' : '');
            slot.dataset.groupIdx = gIdx;
            slot.dataset.orderIdx = oIdx;
            slot.dataset.orderId = o.id;
            slot.title = getItemDisplayName(o.id) + (isReady ? ' (Sẵn sàng nộp)' : ' (Cần chế tạo)');

            var img = document.createElement('img');
            img.className = 'item-icon';
            img.src = getItemImagePath(o.id);
            img.alt = getItemDisplayName(o.id);
            slot.appendChild(img);

            // Dấu tích xanh icon_check.png ở góc ảnh khi hoàn thành
            if (isReady) {
                var chk = document.createElement('img');
                chk.className = 'tray-check-icon';
                chk.src = 'assets/images_webp/ui/icon_check.webp';
                chk.alt = '✓';
                slot.appendChild(chk);
            }

            // Click 1 lần vào item nhiệm vụ: Tia sáng dẫn đường bay về phía Máy phát sinh ra item đó
            // Click 2 lần liên tiếp vào item nhiệm vụ: Mở thẳng đúng vị trí item trong Bảng Khám Phá (Cẩm Nang)
            slot.addEventListener('click', function (e) {
                e.stopPropagation();
                var liveGroup = (SAVE && Array.isArray(SAVE.petOrderGroups) && SAVE.petOrderGroups[gIdx]) ? SAVE.petOrderGroups[gIdx] : group;
                var liveOrder = (liveGroup && Array.isArray(liveGroup.orders) && liveGroup.orders[oIdx]) ? liveGroup.orders[oIdx] : o;
                var targetItemId = slot.dataset.orderId || (liveOrder && liveOrder.id);
                if (!targetItemId) return;

                var now = Date.now();
                var lastTs = parseInt(slot.dataset.lastTapTs || '0', 10);
                if (now - lastTs < 380) {
                    slot.dataset.lastTapTs = '0';
                    cleanupActiveGuidingLights();
                    if (typeof playSound === 'function') playSound('click');
                    if (typeof openItemChainInfoModal === 'function') {
                        openItemChainInfoModal(targetItemId);
                    } else if (typeof openDiscoveryBook === 'function') {
                        openDiscoveryBook(targetItemId);
                    }
                    return;
                }

                slot.dataset.lastTapTs = String(now);
                if (typeof playSound === 'function') playSound('tap');
                flyGuidingLightToGenerator(slot, targetItemId);
            });

            itemsEl.appendChild(slot);
        });

        trayEl.appendChild(itemsEl);
        trayWrap.appendChild(trayEl);
        groupEl.appendChild(trayWrap);
        ordersContainer.appendChild(groupEl);
    });

    syncPendingGeneratorDock();
    applyBoardNpcAndChestConfig();
    updateOrderActionTutorials();
}

// ==========================================
// Ô CHỜ MÁY PHÁT MỚI BÊN TRÁI CHÚ CHÓ (LEVEL 4 -> BA LÔ, LEVEL 5 -> THÙNG ĐỒ)
// ==========================================
function syncPendingGeneratorDock() {
    var hostEl = document.getElementById('pending-gen-host');
    if (!hostEl && ordersContainer) {
        hostEl = ordersContainer.querySelector('.pet-order-group');
    }
    if (!hostEl) return;

    var pLv = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number')
        ? SAVE.playerLevel
        : (currentLevel || 1);
    var pendingGens = (typeof getPendingDockGenerators === 'function')
        ? getPendingDockGenerators(boardData, pLv)
        : [];
    var pouchQueue = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.rewardQueue))
        ? SAVE.rewardQueue.filter(Boolean)
        : [];

    var existingDock = hostEl.querySelector('.pending-gen-dock');
    if ((!pendingGens || pendingGens.length === 0) && pouchQueue.length === 0) {
        if (existingDock) existingDock.remove();
        return;
    }

    var key = pendingGens.join(',') + '|pouch:' + pouchQueue.length + ':' + (pouchQueue[0] || '');
    if (existingDock && existingDock.dataset.gensKey === key) {
        return;
    }
    if (existingDock) existingDock.remove();

    var dock = document.createElement('div');
    dock.className = 'pending-gen-dock';
    dock.dataset.gensKey = key;

    // 1. Khay Thưởng Tạm (Reward Queue / Pouch Trick): Chạm hoặc kéo thả từng món xuống bàn chơi
    if (pouchQueue.length > 0) {
        var topPouchId = pouchQueue[0];
        var topPouchName = (typeof getItemCleanName === 'function') ? getItemCleanName(topPouchId) : 'Phần thưởng';
        var pouchSlot = document.createElement('button');
        pouchSlot.type = 'button';
        pouchSlot.className = 'pending-gen-slot reward-pouch-slot';
        pouchSlot.title = 'Khay Thưởng Tạm (' + pouchQueue.length + ' món): Chạm hoặc kéo thả ' + topPouchName + ' vào bàn chơi!';
        pouchSlot.innerHTML =
            '<img class="pending-gen-img" src="' + getItemImagePath(topPouchId) + '" alt="' + topPouchName + '" draggable="false">' +
            '<span class="reward-pouch-count">x' + pouchQueue.length + '</span>';
        pouchSlot.addEventListener('pointerdown', function (ev) {
            onPouchItemPointerDown(ev, topPouchId, pouchSlot);
        });
        dock.appendChild(pouchSlot);
    }

    pendingGens.forEach(function (genId) {
        var genName = (typeof getItemCleanName === 'function') ? getItemCleanName(genId) : 'Máy Phát Mới';
        var slot = document.createElement('div');
        slot.className = 'pending-gen-slot';
        slot.dataset.genId = genId;
        slot.title = genName + ' mới mở khóa! Kéo thả vào ô trống trên bàn chơi!';

        var img = document.createElement('img');
        img.className = 'pending-gen-img';
        img.src = getItemImagePath(genId);
        img.alt = genName;
        img.draggable = false;
        slot.appendChild(img);

        slot.addEventListener('pointerdown', function (e) {
            onPendingGenPointerDown(e, genId, slot);
        });

        dock.appendChild(slot);
    });

    hostEl.insertBefore(dock, hostEl.firstChild);
}

function placePendingGeneratorOnBoard(genId, preferredCellIdx) {
    if (!boardData || !boardData.length || !genId) return false;
    // Kiểm tra xem đã có trên bàn cờ hoặc đang cất trong Kho tạm chưa
    var alreadyIdx = boardData.findIndex(function (c) {
        return c && c.id === genId && !c.isRock && !c.isLocked;
    });
    var inStorage = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.campStorage) && SAVE.campStorage.indexOf(genId) !== -1);
    if (alreadyIdx !== -1 || inStorage) {
        syncPendingGeneratorDock();
        return true;
    }

    var empties = getEmptyIndexes(boardData);
    var targetIdx = -1;

    if (typeof preferredCellIdx === 'number' && preferredCellIdx >= 0 && preferredCellIdx < boardData.length) {
        var tc = boardData[preferredCellIdx];
        if (tc && !tc.isRock && !tc.isLocked) {
            if (!tc.id) {
                targetIdx = preferredCellIdx;
            } else if (!GENERATORS[tc.id] && empties.length > 0) {
                // Nếu người chơi thả vào ô đang có vật phẩm thường, dời vật phẩm đó sang ô trống gần nhất
                boardData[empties[0]] = tc;
                targetIdx = preferredCellIdx;
            }
        }
    }

    if (targetIdx === -1) {
        if (empties.length > 0) {
            // Ưu tiên ô trống gần trung tâm bàn cờ
            empties.sort(function (a, b) {
                var ra = Math.floor(a / 7), ca = a % 7;
                var rb = Math.floor(b / 7), cb = b % 7;
                return (Math.abs(ra - 3) + Math.abs(ca - 3)) - (Math.abs(rb - 3) + Math.abs(cb - 3));
            });
            targetIdx = empties[0];
        } else {
            if (typeof showToast === 'function') {
                showToast('⚠️ Bàn cờ đã đầy! Hãy ghép hoặc bán bớt 1 món đồ để lấy chỗ đặt máy phát nhé!');
            }
            return false;
        }
    }

    var isPassiveGen = (typeof isAutoGenerator === 'function' && isAutoGenerator(genId));
    boardData[targetIdx] = {
        id: genId,
        isRock: false,
        isLocked: false,
        isGeneratorRock: false,
        isNewGenUnlocked: true,
        autoCharges: isPassiveGen ? 1 : undefined,
        autoLastTickAt: isPassiveGen ? Date.now() : undefined
    };

    if (typeof populateRockHiddenItems === 'function') {
        populateRockHiddenItems(boardData);
    }

    // Kích hoạt 2 nhiệm vụ dọn bàn khi đặt máy phát mới xuống bàn
    var cleanupGroup = null;
    if (typeof startNewGeneratorTransitionOrders === 'function') {
        cleanupGroup = startNewGeneratorTransitionOrders(genId, boardData);
        syncCurrentOrdersFromGroups();
    }

    persistCurrentBoardState();
    renderBoard();
    renderOrders();

    playSound('win');
    triggerVibrate([40, 60, 40]);

    var genName = (typeof getItemCleanName === 'function') ? getItemCleanName(genId) : 'Máy Phát Mới';
    if (boardElement && boardElement.children[targetIdx]) {
        var placedCell = boardElement.children[targetIdx];
        triggerParticleBurst(placedCell, ['#ffd700', '#ffeb3b', '#00e676', '#00b0ff', '#ffffff']);
        showFloatingBadge(placedCell, '🎉 ĐÃ ĐẶT ' + genName.toUpperCase() + '! 🎉', '#e67e22');
    }
    if (typeof showToast === 'function') {
        showToast('🧹 Đã đặt ' + genName + '! Hãy hoàn thành 2 đơn dọn bàn trước khi khui túi đồ mới nhé!', 4200);
    }
    return true;
}

function onPouchItemPointerDown(e, itemId, slotEl) {
    if (dragState) endDrag();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();

    clearHintVisuals();
    hideNpcBubble();

    dragState = {
        from: -1,
        fromPouchItem: itemId,
        sourceEl: slotEl,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
        ghost: null
    };
    document.addEventListener('pointermove', onPointerMove, { passive: false });
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerCancel);
}

function onPendingGenPointerDown(e, genId, slotEl) {
    if (dragState) endDrag();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();

    clearHintVisuals();
    hideNpcBubble();

    dragState = {
        from: -1,
        fromPendingGen: genId,
        sourceEl: slotEl,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        active: false,
        ghost: null
    };
    document.addEventListener('pointermove', onPointerMove, { passive: false });
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerCancel);
}

// ==========================================
// XỬ LÝ DI CHUYỂN / GHÉP ITEM CHUNG (DÙNG CHO CẢ KÉO THẢ & CHẠM)
// ==========================================
function executeMoveAndEffects(fromIdx, toIdx) {
    var res = doMove(boardData, fromIdx, toIdx);
    if (res.type === 'none') return res;

    var clearedWebs = [];
    var bonusIdx = -1;
    var mergeGoldEarned = 0;
    var mergeRubyEarned = 0;

    if (res.type === 'move') {
        playSound('move');
    } else if (res.type === 'merge') {
        tutMergeCount++;
        if (typeof recordDailyTaskProgress === 'function') {
            recordDailyTaskProgress('merge', 1);
        }
        playSound('merge', res.newId);
        clearedWebs = clearAdjacentWebs(boardData, res.index, currentLevelCfg);
        bonusIdx = bonusDrop(boardData, currentLevelCfg, res.newId);

        // THU THẬP TẤT CẢ Ô NHỆN VỪA BỊ PHÁ (TRỰC TIẾP & LIỀN KỀ) ĐỂ BIẾN Ô ĐÁ LIỀN KỀ THÀNH Ô NHỆN
        var brokenWebIndices = [];
        if (res.brokeDirectWeb) {
            brokenWebIndices.push(res.index);
        }
        if (Array.isArray(clearedWebs)) {
            clearedWebs.forEach(function (w) {
                if (brokenWebIndices.indexOf(w) === -1) brokenWebIndices.push(w);
            });
        }

        var revealedRocks = [];
        if (typeof revealAdjacentRocksAsWebs === 'function' && brokenWebIndices.length > 0) {
            revealedRocks = revealAdjacentRocksAsWebs(boardData, brokenWebIndices);
        }

        // Thưởng trực tiếp khi ghép:
        // - Chỉ thưởng Vàng/Kim cương trực tiếp khi ghép tới vật phẩm mốc rất cao (Lv.8+)
        // - Đã tắt cộng Vàng tự động ở mọi bước Combo vì đã có cơ chế rớt Xu/Năng lượng trên bàn chơi (board_coin / board_energy)
        var isCurrencyMerge = (typeof isBoardCurrencyItem === 'function' && isBoardCurrencyItem(res.newId));
        var comboGold = 0;
        if (!isReplayLevel && !isCurrencyMerge) {
            var mr = mergeReward(res.newId);
            mergeGoldEarned += mr.coins;
            mergeRubyEarned += mr.gems;

            if (mergeComboCount >= 2 && typeof getComboReward === 'function') {
                comboGold = getComboReward(mergeComboCount);
                if (comboGold > 0) {
                    mergeGoldEarned += comboGold;
                }
            }
        }

        if (mergeGoldEarned > 0 || mergeRubyEarned > 0) {
            playerCoins += mergeGoldEarned;
            playerGems += mergeRubyEarned;
        }
    }

    if (isAutoEnabled) fillBoardInstantly();
    // Tối ưu hiệu năng: nếu là merge, renderBoard() sẽ được gọi ở cuối sau các hiệu ứng
    // để tránh render 2 lần liên tiếp gây lag khung hình
    if (res.type !== 'merge') {
        renderBoard();
    }

    if (res.type === 'merge') {
        var mergedCell = boardElement.children[res.index];
        if (typeof VISUAL_FX === 'undefined' || !VISUAL_FX.gsapElasticMergePop) {
            triggerParticleBurst(mergedCell);
        }

        if (res.brokeDirectWeb && typeof VISUAL_FX !== 'undefined' && VISUAL_FX.emitUnlockGrassDust) {
            VISUAL_FX.emitUnlockGrassDust(mergedCell);
        }

        // Chỉ hiển thị huy hiệu thị giác khi đạt chuỗi Combo từ x3 trở lên (và không hiện khi đang ghép xu/năng lượng)
        if (!isCurrencyMerge && mergeComboCount >= 3) {
            triggerComboEffect(mergedCell, mergeComboCount, comboGold);
        }

        // Hiệu ứng Vàng & Kim cương bay từ ô vừa ghép lên thanh HUD
        if (mergeGoldEarned > 0) {
            spawnFlyingCurrency(mergedCell, 'gold', mergeGoldEarned);
        }
        if (mergeRubyEarned > 0) {
            spawnFlyingCurrency(mergedCell, 'ruby', mergeRubyEarned);
        }

        clearedWebs.forEach(wIdx => {
            var wCell = boardElement.children[wIdx];
            triggerParticleBurst(wCell, ['#ffffff', '#cfd8dc', '#80deea']);
            if (typeof VISUAL_FX !== 'undefined' && VISUAL_FX.emitUnlockGrassDust) {
                VISUAL_FX.emitUnlockGrassDust(wCell);
            }
            showFloatingBadge(wCell, 'Rách nhện!', '#00897b');
        });

        // HIỆU ỨNG NỨT VỠ ĐÁ THÀNH MẠNG NHỆN KHI PHÁ Ô NHỆN LIỀN KỀ
        if (revealedRocks && revealedRocks.length > 0) {
            playSound('rock_crack');
            revealedRocks.forEach(function (rIdx) {
                var rCell = boardElement.children[rIdx];
                if (rCell) {
                    rCell.classList.remove('rock-reveal-anim');
                    void rCell.offsetWidth;
                    rCell.classList.add('rock-reveal-anim');
                    var cellObj = boardData[rIdx];
                    if (cellObj && (cellObj.id === 'generator_backpack' || cellObj.id === 'generator_crate')) {
                        playSound('win');
                        triggerVibrate([40, 60, 40]);
                        triggerParticleBurst(rCell, ['#ffd700', '#ffeb3b', '#e91e63', '#00e676', '#00b0ff', '#ffffff']);
                        var genName = (cellObj.id === 'generator_backpack') ? 'Ba Lô Dã Ngoại' : 'Thùng Bếp Trại';
                        showFloatingBadge(rCell, '🎉 ĐÃ TÌM THẤY ' + genName.toUpperCase() + '! 🎉', '#e67e22');
                    } else if (cellObj && cellObj.isSurprise) {
                        playSound('bonus');
                        triggerParticleBurst(rCell, ['#ffd700', '#ffeb3b', '#ff9800', '#ffffff', '#e91e63']);
                        showFloatingBadge(rCell, '★ Bất ngờ! ' + getItemDisplayName(cellObj.id) + ' ★', '#f39c12');
                    } else {
                        triggerParticleBurst(rCell, ['#8d6e63', '#a1887f', '#d7ccc8', '#b0bec5']);
                        showFloatingBadge(rCell, 'Lộ mạng nhện!', '#8d6e63');
                    }
                    if (typeof VISUAL_FX !== 'undefined' && VISUAL_FX.emitUnlockGrassDust) {
                        VISUAL_FX.emitUnlockGrassDust(rCell);
                    }
                }
            });
            persistCurrentBoardState();
        }
        if (bonusIdx !== -1) {
            playSound('bonus');
            var bCell = boardElement.children[bonusIdx];
            triggerParticleBurst(bCell, ['#ffd54f', '#ffca28', '#fff59d']);
            showFloatingBadge(bCell, '+1 Tiếp tế!', '#f57c00');
        }

        // Cập nhật lại giao diện bàn cờ (renderBoard đã tự động đồng bộ renderOrders)
        // Thả thưởng Bong Bóng vật phẩm (Lv.4-9) hoặc Xu/Năng lượng lên bàn chơi (chỉ với item thường, ở màn mới)
        if (!isReplayLevel && !isCurrencyMerge) {
            var newLvNum = itemLv(res.newId);
            if (typeof getEmptyIndexes === 'function') {
                var emptiesPost = getEmptyIndexes(boardData);
                var comboMilestoneN = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.combo && GAME_CONFIG.gameplay.combo.boardCoinEveryNCombos)
                    ? GAME_CONFIG.gameplay.combo.boardCoinEveryNCombos
                    : 6;
                var isHighComboMilestone = (mergeComboCount >= comboMilestoneN && mergeComboCount % comboMilestoneN === 0 && newLvNum >= 3);

                var activeBubbleCount = 0;
                for (var bi = 0; bi < boardData.length; bi++) {
                    if (boardData[bi] && boardData[bi].isBubble) activeBubbleCount++;
                }
                var nowBubbleTs = Date.now();
                var lastBubbleTs = (typeof window !== 'undefined' && window._lastBubbleSpawnAt) ? window._lastBubbleSpawnAt : 0;
                var bubbleChance = (newLvNum >= 5 && newLvNum <= 8) ? 0.07 : 0.05;
                var canSpawnBubble = emptiesPost.length >= 3 &&
                    activeBubbleCount < 1 &&
                    (nowBubbleTs - lastBubbleTs >= 45000) &&
                    newLvNum >= 4 && newLvNum <= 9 &&
                    Math.random() < bubbleChance;

                if (canSpawnBubble) {
                    var bIdx = emptiesPost[Math.floor(Math.random() * emptiesPost.length)];
                    boardData[bIdx] = {
                        id: res.newId,
                        isRock: false,
                        isLocked: false,
                        isBubble: true,
                        bubbleExpiresAt: nowBubbleTs + 60000
                    };
                    if (typeof window !== 'undefined') window._lastBubbleSpawnAt = nowBubbleTs;
                    playSound('bubble');
                    if (boardElement.children[bIdx]) {
                        showFloatingBadge(boardElement.children[bIdx], '🫧 Bong bóng!', '#0288d1');
                    }
                } else if (((newLvNum >= 5 && Math.random() < 0.10) || isHighComboMilestone)) {
                    var dropCurId = (Math.random() < 0.45) ? 'board_energy_lv1' : 'board_coin_lv1';
                    if (emptiesPost.length > 0) {
                        var cIdx = emptiesPost[Math.floor(Math.random() * emptiesPost.length)];
                        boardData[cIdx] = { id: dropCurId, isRock: false, isLocked: false };
                        if (boardElement.children[cIdx]) {
                            showFloatingBadge(boardElement.children[cIdx], dropCurId === 'board_energy_lv1' ? '+⚡!' : '+🪙!', '#f57c00');
                        }
                    } else if (typeof enqueueRewardItemToPouch === 'function') {
                        enqueueRewardItemToPouch(dropCurId);
                    }
                }
            }
        }

        // Kiểm tra xem món vừa ghép có mở Đơn Hàng Tự Động (Auto-Order) cho vật phẩm Max-Level không!
        if (typeof syncMaxLevelAutoOrders === 'function' && syncMaxLevelAutoOrders(boardData)) {
            syncCurrentOrdersFromGroups();
            renderOrders();
            if (typeof showToast === 'function') {
                showToast('🌟 Đã mở Đơn Hàng Tự Động thu mua đặc sản Max-Level giá cao!');
            }
        }

        if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.onMergePerformed === 'function') {
            ONBOARDING.onMergePerformed(res, brokenWebIndices.length > 0, boardData);
        }
        renderBoard();
        if (typeof VISUAL_FX !== 'undefined' && VISUAL_FX.gsapElasticMergePop) {
            VISUAL_FX.gsapElasticMergePop(boardElement.children[res.index], res.newId);
        }

        // Kiểm tra xem món vừa ghép có hoàn thành đơn hàng nào không để phát âm thanh & nảy thẻ nhiệm vụ
        var matchingOrder = currentOrders.find(function (o) { return !o.done && o.id === res.newId; });
        if (matchingOrder) {
            playSound('order_ready');
            var cardEl = ordersContainer && ordersContainer.querySelector('.order-card[data-order-id="' + res.newId + '"].ready');
            if (cardEl) {
                cardEl.classList.remove('order-card-bounce-attention');
                void cardEl.offsetWidth; // Force reflow
                cardEl.classList.add('order-card-bounce-attention');
            }
        }
    }
    return res;
}

// ==========================================
// KÉO THẢ (POINTER EVENTS) - CHẠY CHO CẢ CHUỘT VÀ CẢM ỨNG
// ==========================================
var DRAG_THRESHOLD = 8;
var dragState = null;
var suppressNextClick = false;

function cellFromPoint(x, y) {
    var el = document.elementFromPoint(x, y);
    return el ? el.closest('.cell') : null;
}

function clearDragVisuals() {
    boardElement.querySelectorAll('.drag-over').forEach(c => c.classList.remove('drag-over'));
    boardElement.querySelectorAll('.dragging-source').forEach(c => c.classList.remove('dragging-source'));
    boardElement.querySelectorAll('.pending-gen-drop-hint').forEach(c => c.classList.remove('pending-gen-drop-hint'));
    boardElement.querySelectorAll('.drag-match-highlight').forEach(c => c.classList.remove('drag-match-highlight'));
    var stBtn = document.getElementById('btn-storage');
    if (stBtn) stBtn.classList.remove('drag-over');
    document.querySelectorAll('.pending-gen-slot.dragging-source').forEach(s => s.classList.remove('dragging-source'));
}

function onPointerDown(e) {
    if (dragState) endDrag();
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (e.target.closest('.cell-floating-sell-btn')) return;
    var cell = e.target.closest('.cell');
    if (!cell) return;
    var idx = parseInt(cell.dataset.index);
    var item = boardData[idx];
    if (!item || !item.id || item.isLocked || item.isRock) return;
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.canInteractCell === 'function' && !ONBOARDING.canInteractCell(idx, boardData)) {
        return;
    }

    clearHintVisuals();
    hideNpcBubble();
    dragState = { from: idx, pointerId: e.pointerId, startX: e.clientX, startY: e.clientY, active: false, ghost: null };
    document.addEventListener('pointermove', onPointerMove, { passive: false });
    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('pointercancel', onPointerCancel);
}

function startDragging() {
    var imgSrc = '';
    var size = 56;

    if (dragState.fromPendingGen || dragState.fromPouchItem) {
        imgSrc = getItemImagePath(dragState.fromPendingGen || dragState.fromPouchItem);
        var refCell = boardElement.children[24] || boardElement.children[0];
        if (refCell) {
            size = refCell.getBoundingClientRect().width || 56;
        }
        if (dragState.sourceEl) {
            dragState.sourceEl.classList.add('dragging-source');
        }
        // Làm nổi bật các ô trống trên bàn cờ để người chơi biết nơi thả máy phát mới
        for (var i = 0; i < boardData.length; i++) {
            var c = boardData[i];
            if (c && !c.isRock && !c.isLocked && !c.id && boardElement.children[i]) {
                boardElement.children[i].classList.add('pending-gen-drop-hint');
            }
        }
    } else {
        var item = boardData[dragState.from];
        var srcCell = boardElement.children[dragState.from];
        size = srcCell.getBoundingClientRect().width;
        imgSrc = getItemImagePath(item.id);
        srcCell.classList.add('dragging-source');
        // Làm nổi bật tất cả ô cùng loại cùng cấp có thể ghép ngay (không áp dụng cho bong bóng)
        if (!item.isBubble && !GENERATORS[item.id] && nextItemId(item.id)) {
            for (var m = 0; m < boardData.length; m++) {
                if (m === dragState.from) continue;
                var mc = boardData[m];
                if (mc && mc.id === item.id && !mc.isRock && !mc.isBubble && boardElement.children[m]) {
                    boardElement.children[m].classList.add('drag-match-highlight');
                }
            }
        }
    }

    var ghost;
    if (!dragState.fromPendingGen && boardData[dragState.from] && boardData[dragState.from].isBubble) {
        ghost = document.createElement('div');
        ghost.style.cssText = 'position:fixed;left:0;top:0;z-index:100000;pointer-events:none;' +
            'width:' + size + 'px;height:' + size + 'px;display:flex;align-items:center;justify-content:center;' +
            'transform-origin:center;will-change:transform;';
        var gItem = document.createElement('img');
        gItem.src = imgSrc;
        gItem.style.cssText = 'width:68%;height:68%;object-fit:contain;filter:drop-shadow(0 4px 5px rgba(0,0,0,.35));';
        var gBubble = document.createElement('img');
        gBubble.src = 'assets/images_webp/items/icon_bongbong.webp';
        gBubble.style.cssText = 'position:absolute;inset:2px;width:calc(100% - 4px);height:calc(100% - 4px);object-fit:contain;filter:drop-shadow(0 4px 7px rgba(79,195,247,0.55));';
        ghost.appendChild(gItem);
        ghost.appendChild(gBubble);
    } else {
        ghost = document.createElement('img');
        ghost.src = imgSrc;
        ghost.style.cssText = 'position:fixed;left:0;top:0;z-index:100000;pointer-events:none;' +
            'width:' + size + 'px;height:' + size + 'px;object-fit:contain;' +
            'filter:drop-shadow(0 6px 6px rgba(0,0,0,.45));transform-origin:center;will-change:transform;';
    }
    document.body.appendChild(ghost);

    dragState.ghost = ghost;
    dragState.size = size;
    dragState.active = true;
    dragState.lastOverCell = null;
    dragState.rafId = null;
    selectedIndex = null;
    updateSellButton(null);
}

function moveGhost(x, y) {
    if (!dragState || !dragState.ghost) return;
    dragState.ghost.style.transform =
        'translate3d(' + (x - dragState.size / 2) + 'px,' + (y - dragState.size / 2) + 'px, 0) scale(1.15)';
}

function onPointerMove(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    if (!dragState.active) {
        if (Math.hypot(e.clientX - dragState.startX, e.clientY - dragState.startY) < DRAG_THRESHOLD) return;
        startDragging();
    }
    e.preventDefault();

    dragState.currentX = e.clientX;
    dragState.currentY = e.clientY;

    if (!dragState.rafId) {
        dragState.rafId = requestAnimationFrame(function () {
            if (!dragState) return;
            dragState.rafId = null;
            if (!dragState.active) return;

            var curX = dragState.currentX;
            var curY = dragState.currentY;
            moveGhost(curX, curY);

            var target = cellFromPoint(curX, curY);
            var validTarget = (target && boardElement.contains(target) && parseInt(target.dataset.index) !== dragState.from)
                ? target
                : null;

            var stBtn = document.getElementById('btn-storage');
            if (stBtn && !dragState.fromPendingGen) {
                var hoverEl = document.elementFromPoint(curX, curY);
                var isOverStorage = !!(hoverEl && (hoverEl === stBtn || stBtn.contains(hoverEl)));
                stBtn.classList.toggle('drag-over', isOverStorage);
            }

            // Chỉ cập nhật DOM khi ô hover thực sự thay đổi, tránh querySelectorAll và style recalculation liên tục mỗi frame
            if (validTarget !== dragState.lastOverCell) {
                if (dragState.lastOverCell) {
                    dragState.lastOverCell.classList.remove('drag-over');
                }
                if (validTarget) {
                    validTarget.classList.add('drag-over');
                }
                dragState.lastOverCell = validTarget;
            }
        });
    }
}

function endDrag() {
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerup', onPointerUp);
    document.removeEventListener('pointercancel', onPointerCancel);
    if (dragState) {
        if (dragState.rafId) {
            cancelAnimationFrame(dragState.rafId);
            dragState.rafId = null;
        }
        if (dragState.ghost) dragState.ghost.remove();
        if (dragState.lastOverCell) {
            dragState.lastOverCell.classList.remove('drag-over');
            dragState.lastOverCell = null;
        }
    }
    clearDragVisuals();
    dragState = null;
}

function onPointerUp(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    var wasActive = dragState.active;
    var from = dragState.from;
    var pendingGenId = dragState.fromPendingGen || null;
    var pouchItemId = dragState.fromPouchItem || null;
    var target = wasActive ? cellFromPoint(e.clientX, e.clientY) : null;
    var underPoint = wasActive ? document.elementFromPoint(e.clientX, e.clientY) : null;
    var draggedCard = underPoint ? underPoint.closest('.order-card') : null;
    endDrag();

    // Nếu người chơi chạm hoặc kéo thả vật phẩm từ Khay Thưởng Tạm (bên trái nút Nhiệm vụ) vào bàn chơi
    if (pouchItemId) {
        suppressNextClick = true;
        setTimeout(() => { suppressNextClick = false; }, 0);
        if (wasActive) {
            if (target && boardElement && boardElement.contains(target)) {
                popNextRewardFromPouchToBoard(parseInt(target.dataset.index, 10));
            } else if (underPoint && boardElement && boardElement.contains(underPoint)) {
                popNextRewardFromPouchToBoard(-1);
            } else {
                var pName = (typeof getItemCleanName === 'function') ? getItemCleanName(pouchItemId) : 'Vật phẩm';
                if (typeof showToast === 'function') {
                    showToast('👇 Hãy chạm hoặc kéo ' + pName + ' thả vào ô trống trên bàn chơi nhé!');
                }
            }
        } else {
            popNextRewardFromPouchToBoard(-1);
        }
        return;
    }

    // Nếu người chơi kéo thả (hoặc chạm vào) máy phát mới ở bên trái chú chó để đưa vào bàn chơi
    if (pendingGenId) {
        suppressNextClick = true;
        setTimeout(() => { suppressNextClick = false; }, 0);
        if (wasActive) {
            if (target && boardElement.contains(target)) {
                placePendingGeneratorOnBoard(pendingGenId, parseInt(target.dataset.index));
            } else if (underPoint && boardElement && boardElement.contains(underPoint)) {
                placePendingGeneratorOnBoard(pendingGenId, -1);
            } else {
                // Nếu kéo chưa tới bàn cờ, nhắc nhẹ người chơi kéo vào ô trống trên bàn
                var gName = (typeof getItemCleanName === 'function') ? getItemCleanName(pendingGenId) : 'Máy Phát Mới';
                if (typeof showToast === 'function') {
                    showToast('👇 Hãy kéo ' + gName + ' thả vào ô trống trên bàn chơi nhé!');
                }
            }
        } else {
            // Chạm trực tiếp vào icon máy phát bên trái chú chó cũng tự động đặt vào ô trống trên bàn chơi!
            placePendingGeneratorOnBoard(pendingGenId, -1);
        }
        return;
    }

    if (wasActive) {
        suppressNextClick = true;
        setTimeout(() => { suppressNextClick = false; }, 0);
        // Kéo thả vào Kho Lưu Trữ Tạm (#btn-storage)
        var storageBtnDrop = underPoint ? underPoint.closest('#btn-storage') : null;
        if (storageBtnDrop) {
            stashBoardItemToStorage(from);
            return;
        }
        // Kéo thả trực tiếp món đồ vào ô thẻ nhiệm vụ
        if (draggedCard && ordersContainer && ordersContainer.contains(draggedCard)) {
            var orderId = draggedCard.dataset.orderId;
            var fromItem = boardData[from];
            if (fromItem && fromItem.id && fromItem.id === orderId && !fromItem.isLocked && !fromItem.isRock && !fromItem.isBubble) {
                var matchingOrder = currentOrders.find(o => o.id === orderId && !o.done);
                if (matchingOrder) {
                    deliverReadyOrderWithFlight(matchingOrder, from, draggedCard);
                    return;
                }
            }
        }
        if (target && boardElement.contains(target)) {
            var targetIdx = parseInt(target.dataset.index);
            if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.canInteractCell === 'function' && !ONBOARDING.canInteractCell(targetIdx, boardData)) {
                scheduleHint();
                return;
            }
            executeMoveAndEffects(from, targetIdx);
        } else {
            scheduleHint();
        }
    } else {
        scheduleHint();
    }
}

function onPointerCancel() {
    endDrag();
    scheduleHint();
}

if (boardElement) {
    boardElement.addEventListener('pointerdown', onPointerDown);
    boardElement.addEventListener('dragstart', e => e.preventDefault());
    boardElement.addEventListener('contextmenu', e => { if (dragState) e.preventDefault(); });
    boardElement.addEventListener('click', function (e) {
        if (suppressNextClick) return;
        if (e.target.closest('.cell-floating-sell-btn')) return;
        var cell = e.target.closest('.cell');
        if (cell && boardElement.contains(cell)) {
            handleCellClick(e, cell);
        }
    });
    boardElement.addEventListener('dblclick', function (e) {
        var cell = e.target.closest('.cell');
        if (cell && boardElement.contains(cell)) {
            var cellIdx = parseInt(cell.dataset.index, 10);
            if (!isNaN(cellIdx) && typeof handleCellDoubleClick === 'function') {
                handleCellDoubleClick(cellIdx, cell);
            }
        }
    });
}

// Chạm ra ngoài bàn cờ sẽ bỏ chọn item và ẩn nút Bán
document.addEventListener('pointerdown', function (e) {
    if (selectedIndex === null) return;
    if (e.target.closest('#grid-board')) return;
    if (e.target.closest('#btn-sell')) return;
    if (e.target.closest('#board-item-info-bar') || e.target.closest('#btn-item-chain-info')) return;
    selectedIndex = null;
    updateSellButton(null);
    renderBoard();
});

// ==========================================
// SINH ITEM & CHẠM CHỌN (TAP-TO-MOVE)
// ==========================================
// Biến theo dõi số lần bấm liên tiếp máy sinh đồ (Bấm 6 lần liên tục mới kích hoạt xả đầy toàn bộ ô trống)
var lastGenClickTs = 0;
var lastGenCellIdx = -1;
var genClickStreak = 0;

function handleGeneratorClick(gen, cellElement) {
    // Nguồn Tự Sinh Gốc Cây Thảo Mộc ('generator_wood'):
    // - Nếu đã có lượt sạc tự sinh (autoCharges >= 1): nhả đồ miễn phí (0⚡) vào ô trống xung quanh!
    // - Nếu đang trong thời gian chờ hồi 16s mà người chơi vẫn chủ động bấm: cho phép sinh đồ ngay bằng 1⚡ để không bao giờ bị kẹt nhịp làm nhiệm vụ!
    if (gen && typeof isAutoGenerator === 'function' && isAutoGenerator(gen.id)) {
        var gIdx = parseInt(cellElement.dataset.index, 10);
        if ((gen.autoCharges || 0) >= 1) {
            var spawned = (typeof tickAutoGenerators === 'function') ? tickAutoGenerators(boardData, Date.now()) : [];
            if (spawned.length > 0) {
                playSound('spawn', spawned[0].itemId);
                scanBoardForDiscoveries(boardData);
                if (typeof syncMaxLevelAutoOrders === 'function' && syncMaxLevelAutoOrders(boardData)) {
                    syncCurrentOrdersFromGroups();
                    renderOrders();
                }
                persistCurrentBoardState();
                renderBoard();
                spawned.forEach(function (ev) {
                    var srcEl = boardElement && boardElement.children[ev.fromIdx];
                    if (srcEl) flyItemFromGenerator(srcEl, ev.toIdx, ev.itemId, 1, 0);
                });
                updateBoardSelectionInfoBar(gIdx);
                return;
            }
        }
        // Nếu cả 8 ô cạnh bên đã kín hoặc đang hồi sạc nhưng người chơi bấm chủ động -> rơi xuống xử lý bấm bằng 1⚡ bên dưới!
    }

    if (isLevelCompleted()) {
        notifyLevelDoneOnGenerator(cellElement);
        return;
    }

    // Kiểm tra trạng thái Nghỉ / Hồi Phục của máy phát (áp dụng cả khi chỉ có 1 máy phát trên bàn)
    if (gen && typeof getGeneratorRestState === 'function') {
        var rState = getGeneratorRestState(gen, boardData);
        if (rState && rState.isResting) {
            var restIdx = cellElement ? parseInt(cellElement.dataset.index, 10) : -1;
            playSound('tap');
            if (typeof openGeneratorRestModal === 'function') {
                openGeneratorRestModal(gen, restIdx);
            }
            return;
        }
    }
    if (currentLevel <= 10 && !tutNewGenTapped) {
        var targetGens = {
            1: 'generator_cooler',
            2: 'generator_cooler',
            3: 'generator_cooler',
            4: 'generator_backpack',
            5: 'generator_backpack',
            6: 'generator_backpack',
            7: 'generator_crate',
            8: 'generator_crate',
            9: 'generator_crate',
            10: 'generator_cooler'
        };
        if (currentLevel === 10 || (gen && gen.id === targetGens[currentLevel])) {
            tutNewGenTapped = true;
            if (storySequenceTimer) {
                clearTimeout(storySequenceTimer);
                storySequenceTimer = null;
            }
            clearHintVisuals();
            hideNpcBubble();
        }
    }
    spawnFromGenerator(gen, cellElement);
}

// ==========================================
// HIỆU ỨNG ĐỒ BAY RA TỪ THÙNG CHỨA / NGUỒN PHÁT SANG Ô TRỐNG
// Tạo cảm giác trực quan, sống động khi người chơi bấm sinh đồ
// ==========================================
function flyItemFromGenerator(sourceEl, targetIdx, itemId, itemLv, delayMs, onLand) {
    if (targetIdx == null || targetIdx < 0) {
        if (typeof onLand === 'function') onLand();
        return;
    }

    var targetCell = boardElement && boardElement.children[targetIdx];
    var targetImg = targetCell ? targetCell.querySelector('.item-img') : null;

    if (typeof window !== 'undefined' && window.autoBotRunning) {
        if (targetImg) targetImg.style.visibility = '';
        if (typeof onLand === 'function') onLand();
        return;
    }

    if (targetImg) {
        targetImg.style.visibility = 'hidden';
    }

    var delay = delayMs || 0;
    setTimeout(function () {
        // Fallback hiển thị ngay nếu thiếu thông tin vị trí DOM
        if (!sourceEl || !targetCell || !sourceEl.getBoundingClientRect || !targetCell.getBoundingClientRect) {
            if (targetImg) targetImg.style.visibility = '';
            if (typeof onLand === 'function') onLand();
            return;
        }

        var srcRect = sourceEl.getBoundingClientRect();
        var tgtRect = targetCell.getBoundingClientRect();

        if (srcRect.width === 0 || tgtRect.width === 0) {
            if (targetImg) targetImg.style.visibility = '';
            if (typeof onLand === 'function') onLand();
            return;
        }

        var flyWidth = Math.max(28, Math.min(tgtRect.width * 0.85, 52));
        var flyHeight = Math.max(28, Math.min(tgtRect.height * 0.85, 52));

        var x0 = srcRect.left + (srcRect.width - flyWidth) / 2;
        var y0 = srcRect.top + (srcRect.height - flyHeight) / 2;

        var x1 = tgtRect.left + (tgtRect.width - flyWidth) / 2;
        var y1 = tgtRect.top + (tgtRect.height - flyHeight) / 2;

        var dx = x1 - x0;
        var dy = y1 - y0;

        var flyer = document.createElement('img');
        flyer.src = getItemImagePath(itemId);
        flyer.alt = itemId;
        flyer.className = 'spawn-flying-item';

        var glowFilter = itemLv === 3
            ? 'drop-shadow(0 0 10px #ffd54f) drop-shadow(0 3px 6px rgba(0,0,0,0.35))'
            : (itemLv === 2 ? 'drop-shadow(0 0 8px #64b5f6) drop-shadow(0 3px 6px rgba(0,0,0,0.3))' : 'drop-shadow(0 3px 5px rgba(0,0,0,0.25))');

        flyer.style.cssText = 'position:fixed;pointer-events:none;z-index:180005;will-change:transform,opacity;' +
            'width:' + flyWidth + 'px;height:' + flyHeight + 'px;' +
            'left:' + x0 + 'px;top:' + y0 + 'px;' +
            'filter:' + glowFilter + ';object-fit:contain;';

        document.body.appendChild(flyer);

        // Nguồn phát nhún nhẹ khi đồ phóng ra
        safeAnimate(sourceEl, [
            { transform: 'scale(0.94)' },
            { transform: 'scale(1.06)' },
            { transform: 'scale(1)' }
        ], { duration: 180, easing: 'ease-out' });

        var arcPeakY = Math.min(-26, (dy * 0.5) - 32);
        var tiltDeg = (dx >= 0 ? 1 : -1) * (10 + Math.random() * 8);
        var duration = 260;

        var landed = false;
        var finishFlight = function () {
            if (landed) return;
            landed = true;
            if (flyer.parentNode) flyer.remove();

            if (targetImg) {
                targetImg.style.visibility = '';
                if (itemLv === 3) {
                    safeAnimate(targetImg, [
                        { transform: 'scale(1.35)' },
                        { transform: 'scale(0.95)' },
                        { transform: 'scale(1)' }
                    ], { duration: 220, easing: 'cubic-bezier(.2,.85,.32,1.2)' });
                } else if (itemLv === 2) {
                    safeAnimate(targetImg, [
                        { transform: 'scale(1.25)' },
                        { transform: 'scale(1)' }
                    ], { duration: 190, easing: 'ease-out' });
                } else {
                    safeAnimate(targetImg, [
                        { transform: 'scale(1.16)' },
                        { transform: 'scale(1)' }
                    ], { duration: 170, easing: 'ease-out' });
                }
            }

            if (itemLv === 3) {
                triggerParticleBurst(targetCell, ['#ffd700', '#ff9800', '#ffffff', '#ffeb3b']);
                showFloatingBadge(targetCell, 'Lv.3 CỰC MAY MẮN!', '#e65100');
            } else if (itemLv === 2) {
                showFloatingBadge(targetCell, 'Lv.2!', '#1976d2');
            }

            if (typeof onLand === 'function') {
                onLand();
            }
        };

        if (typeof VISUAL_FX !== 'undefined' && VISUAL_FX.gsapFlyFromGenerator) {
            var handledByGsap = VISUAL_FX.gsapFlyFromGenerator(sourceEl, targetCell, flyer, dx, dy, itemLv, finishFlight);
            if (handledByGsap) return;
        }

        safeAnimate(flyer, [
            { transform: 'translate(0, 0) scale(0.35) rotate(0deg)', opacity: 0.8 },
            { transform: 'translate(' + (dx * 0.45) + 'px, ' + (dy * 0.45 + arcPeakY) + 'px) scale(1.18) rotate(' + tiltDeg + 'deg)', opacity: 1, offset: 0.48 },
            { transform: 'translate(' + dx + 'px, ' + dy + 'px) scale(1.0) rotate(0deg)', opacity: 1 }
        ], {
            duration: duration,
            easing: 'cubic-bezier(0.2, 0.85, 0.32, 1.15)'
        }, finishFlight);
    }, delay);
}

// Bấm 1 lần: Sinh 1 item từ nguồn phát vào 1 ô trống ngẫu nhiên (tiêu tốn 1⚡ hoặc 2⚡ khi bật ×2)
function spawnFromGenerator(gen, cellElement) {
    if (isLevelCompleted()) return;
    if (playerEnergy <= 0) {
        if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.checkLowEnergyHoneyNudge === 'function') {
            ONBOARDING.checkLowEnergyHoneyNudge(playerEnergy);
        }
        openEnergyShop();
        return;
    }
    var boost = (typeof getPowerBoostMultiplier === 'function') ? getPowerBoostMultiplier() : 1;
    if (boost === 2 && playerEnergy < 2) {
        boost = 1;
        if (typeof showToast === 'function') {
            showToast('Không đủ 2⚡, tạm sinh đồ mức ×1!', 2000);
        }
    }
    var target = spawnItem(boardData, gen.id, currentOrders, currentLevelCfg, { powerBoost: boost });
    if (target === -1) {
        playSound('full_board');
        renderBoard();
        var best = findBestMerge(boardData, currentOrders, currentLevelCfg);
        if (best) {
            var cFrom = boardElement.children[best.from];
            var cTo = boardElement.children[best.to];
            if (cFrom) cFrom.classList.add('hint-pulse');
            if (cTo) cTo.classList.add('hint-pulse');
            var fullMergeMsg = (typeof I18N !== 'undefined') ? I18N.t('npc.board_full_merge') : 'Bàn cờ đầy! Ghép cặp nhấp nháy nhé!';
            setNpcState('de', '', fullMergeMsg, 2200);
        } else {
            var fullNoMovesMsg = (typeof I18N !== 'undefined') ? I18N.t('npc.board_full_no_moves') : 'Bàn cờ hết nước! Chọn đồ rồi BÁN nhé!';
            setNpcState('de', '', fullNoMovesMsg, 2400);
        }
        return;
    }
    if (playerEnergy >= getMaxEnergy()) {
        SAVE.lastEnergyTs = Date.now();
    }
    playerEnergy = Math.max(0, playerEnergy - boost);
    levelClicks++;

    // Trừ lượt sạc máy phát (nghỉ hồi phục sau N lượt bấm, áp dụng cả khi chỉ có 1 máy phát trên bàn)
    var genRestResult = (typeof consumeGeneratorCharge === 'function')
        ? consumeGeneratorCharge(gen, boardData)
        : { enteredRest: false };
    if (genRestResult && genRestResult.enteredRest && cellElement) {
        var restSecDisp = Math.max(1, Math.ceil((genRestResult.remainingMs || 45000) / 1000));
        showFloatingBadge(cellElement, '⏱ Nghỉ ' + restSecDisp + 's', '#6d4c41');
    }
    if (boost === 2 && cellElement) {
        showFloatingBadge(cellElement, '⚡×2', '#ff9800');
    }
    if (typeof wasLastSpawnUnwanted === 'function' && wasLastSpawnUnwanted()) {
        levelUnwantedClicks++;
    }

    var spreadIdx = -1;
    if (currentLevelCfg && currentLevelCfg.spreadEvery && levelClicks % currentLevelCfg.spreadEvery === 0) {
        spreadIdx = spreadWeb(boardData);
    }

    var spawnedItem = lastSpawnResult ? lastSpawnResult.id : null;
    var spawnedLv = (lastSpawnResult && lastSpawnResult.itemLv) || 1;
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.onGeneratorSpawned === 'function') {
        ONBOARDING.onGeneratorSpawned(gen.id, spawnedItem, boardData);
    }
    if (playerEnergy <= 5 && typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.checkLowEnergyHoneyNudge === 'function') {
        ONBOARDING.checkLowEnergyHoneyNudge(playerEnergy);
    }
    playSound('spawn', spawnedItem);
    renderBoard();

    // Hiệu ứng đồ bay ra từ thùng chứa sang ô đích trực quan
    flyItemFromGenerator(cellElement, target, spawnedItem, spawnedLv, 0, function () {
        if (spreadIdx !== -1 && boardElement.children[spreadIdx]) {
            showFloatingBadge(boardElement.children[spreadIdx], 'Nhện lan!', '#6a1b9a');
        }
        checkAutoDeliverRevealedOrders();
    });
}

// Bấm 6 lần liên tục: Xả đồ ra toàn bộ các ô trống trên bàn cờ (tiêu tốn tương ứng với số ô trống và năng lượng hiện có)
function bulkSpawnFromGenerator(gen, cellElement) {
    if (isLevelCompleted()) return;
    if (playerEnergy <= 0) {
        if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.checkLowEnergyHoneyNudge === 'function') {
            ONBOARDING.checkLowEnergyHoneyNudge(playerEnergy);
        }
        openEnergyShop();
        return;
    }
    var empties = getEmptyIndexes(boardData);
    if (!empties.length) {
        playSound('full_board');
        renderBoard();
        showToast('Bàn cờ đã đầy! Hãy ghép các món trên bàn trước nhé.', '#f57c00');
        return;
    }

    var boost = (typeof getPowerBoostMultiplier === 'function') ? getPowerBoostMultiplier() : 1;
    if (boost === 2 && playerEnergy < 2) {
        boost = 1;
    }
    var spawnCount = Math.min(empties.length, Math.floor(playerEnergy / boost));
    if (typeof isGeneratorRestEnabledForBoard === 'function' && isGeneratorRestEnabledForBoard(boardData) && typeof getGeneratorRestState === 'function') {
        var bulkRestSt = getGeneratorRestState(gen, boardData);
        if (bulkRestSt && bulkRestSt.isResting) {
            var bRestIdx = cellElement ? parseInt(cellElement.dataset.index, 10) : -1;
            if (typeof openGeneratorRestModal === 'function') openGeneratorRestModal(gen, bRestIdx);
            return;
        }
        if (bulkRestSt && typeof bulkRestSt.chargesLeft === 'number') {
            spawnCount = Math.min(spawnCount, Math.max(0, bulkRestSt.chargesLeft));
        }
    }
    if (spawnCount <= 0) {
        openEnergyShop();
        return;
    }

    var spawnedTargets = [];
    var countLv2 = 0;
    var countLv3 = 0;
    var bulkEnteredRest = null;
    if (playerEnergy >= getMaxEnergy()) {
        SAVE.lastEnergyTs = Date.now();
    }
    for (var i = 0; i < spawnCount; i++) {
        var tIdx = spawnItem(boardData, gen.id, currentOrders, currentLevelCfg, { powerBoost: boost });
        if (tIdx === -1) break;
        playerEnergy = Math.max(0, playerEnergy - boost);
        levelClicks++;
        if (typeof consumeGeneratorCharge === 'function') {
            var bRes = consumeGeneratorCharge(gen, boardData);
            if (bRes && bRes.enteredRest) {
                bulkEnteredRest = bRes;
            }
        }
        if (typeof wasLastSpawnUnwanted === 'function' && wasLastSpawnUnwanted()) {
            levelUnwantedClicks++;
        }
        var sLv = (lastSpawnResult && lastSpawnResult.itemLv) || 1;
        var sId = (lastSpawnResult && lastSpawnResult.id) || ('an_lv' + sLv);
        if (sLv === 2) countLv2++;
        if (sLv === 3) countLv3++;
        spawnedTargets.push({ idx: tIdx, lv: sLv, id: sId });

        if (currentLevelCfg && currentLevelCfg.spreadEvery && levelClicks % currentLevelCfg.spreadEvery === 0) {
            spreadWeb(boardData);
        }
        if (bulkEnteredRest) break;
    }

    var bestSpawnItem = countLv3 > 0 ? 'an_lv3' : (countLv2 > 0 ? 'an_lv2' : 'an_lv1');
    playSound('spawn', bestSpawnItem);
    updateUIStats();
    renderBoard();

    // Hiệu ứng pháo hoa & badge thông báo xả đồ cực đã mắt
    if (cellElement) {
        triggerParticleBurst(cellElement, ['#ffd54f', '#ffb300', '#ffffff', '#4fc3f7']);
        var bulkMsg = 'XẢ ĐẦY Ô TRỐNG (-' + spawnedTargets.length + ' Năng lượng)';
        if (countLv3 > 0 && countLv2 > 0) {
            bulkMsg = 'XẢ ĐẦY (' + countLv3 + ' món Lv.3, ' + countLv2 + ' món Lv.2)';
        } else if (countLv3 > 0) {
            bulkMsg = 'XẢ ĐẦY (' + countLv3 + ' món Lv.3 CỰC MAY!)';
        } else if (countLv2 > 0) {
            bulkMsg = 'XẢ ĐẦY (' + countLv2 + ' món Lv.2)';
        }
        showFloatingBadge(cellElement, bulkMsg, countLv3 > 0 ? '#e65100' : '#2e7d32');
    }

    // Hiệu ứng vòi phun: Đồ bay lần lượt từ thùng chứa ra từng ô trống
    spawnedTargets.forEach(function (sp, seq) {
        var staggerDelay = Math.min(seq * 32, 280);
        flyItemFromGenerator(cellElement, sp.idx, sp.id, sp.lv, staggerDelay, function () {
            if (seq === spawnedTargets.length - 1) {
                checkAutoDeliverRevealedOrders();
            }
        });
    });

    if (playerEnergy <= 0) {
        setTimeout(openEnergyShop, 450);
    }
}

var lastTapCellIdx = -1;
var lastTapTime = 0;

function handleCellClick(e, cellElement) {
    var index = parseInt(cellElement.dataset.index);
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.canInteractCell === 'function' && !ONBOARDING.canInteractCell(index, boardData)) {
        return;
    }

    // Phát hiện chạm 2 lần liên tiếp (double-tap trên màn hình cảm ứng)
    var now = Date.now();
    if (index === lastTapCellIdx && (now - lastTapTime) < 380) {
        if (typeof handleCellDoubleClick === 'function' && handleCellDoubleClick(index, cellElement)) {
            lastTapCellIdx = -1;
            lastTapTime = 0;
            selectedIndex = null;
            updateSellButton(null);
            return;
        }
    }
    lastTapCellIdx = index;
    lastTapTime = now;

    var clickedItem = boardData[index];

    if (clickedItem && clickedItem.isBubble) {
        selectedIndex = null;
        updateSellButton(null);
        openBubbleModal(index);
        return;
    }

    if (clickedItem && clickedItem.id && !clickedItem.isLocked && !clickedItem.isRock && GENERATORS[clickedItem.id] && !isAutoEnabled) {
        selectedIndex = index;
        updateSellButton(clickedItem.id);
        if (isLevelCompleted()) {
            renderBoard();
            notifyLevelDoneOnGenerator(cellElement);
            return;
        }
        handleGeneratorClick(clickedItem, cellElement);
        return;
    }

    // Nếu ô đang chọn trước đó là Máy phát và người chơi chạm sang ô vật phẩm khác: chuyển chọn sang vật phẩm đó thay vì hoán đổi vị trí máy phát ngoài ý muốn
    if (selectedIndex !== null && selectedIndex !== index && boardData[selectedIndex] && boardData[selectedIndex].id && GENERATORS[boardData[selectedIndex].id]) {
        selectedIndex = null;
        updateSellButton(null);
    }

    if (selectedIndex === null) {
        if (clickedItem && clickedItem.isRock) {
            cellElement.classList.remove('rock-tap-shake');
            void cellElement.offsetWidth;
            cellElement.classList.add('rock-tap-shake');
            var pLvClick = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : (currentLevel || 1);
            var reqRockLv = (typeof isRockCellLockedByLevel === 'function' && isRockCellLockedByLevel(index, clickedItem, pLvClick))
                ? getRockUnlockLevel(index, clickedItem)
                : 0;
            if (reqRockLv > 0) {
                showToast('🔒 Ô đá khóa! Đạt Cấp ' + reqRockLv + ' để mở khóa ô này!');
            } else {
                showToast('Ghép ô mạng nhện liền kề để giải phóng ô đá!');
            }
            return;
        }
        if (clickedItem && clickedItem.id && !clickedItem.isRock) {
            if (!clickedItem.isLocked) {
                selectedIndex = index;
                updateSellButton(clickedItem.id);
                renderBoard();
            }
            var itemQuote = (typeof getPetOrderDialogue === 'function')
                ? getPetOrderDialogue(clickedItem.id)
                : getItemDisplayName(clickedItem.id);
            setPetSpeech(null, itemQuote, 4000);
        }
    } else {
        if (selectedIndex === index) {
            selectedIndex = null;
            updateSellButton(null);
            hideNpcBubble();
            renderBoard();
            return;
        }

        var fromIdx = selectedIndex;
        var toIdx = index;
        var toItem = boardData[toIdx];

        selectedIndex = null;
        updateSellButton(null);

        if (toItem && toItem.isRock) {
            var targetCell = boardElement.children[toIdx];
            if (targetCell) {
                targetCell.classList.remove('rock-tap-shake');
                void targetCell.offsetWidth;
                targetCell.classList.add('rock-tap-shake');
            }
            showToast('Ghép ô mạng nhện liền kề để giải phóng ô đá!');
            renderBoard();
            return;
        }

        executeMoveAndEffects(fromIdx, toIdx);
    }
}

// ==========================================
// TRẠM TIẾP NĂNG LƯỢNG, SỔ TAY, BẢN ĐỒ & CÀI ĐẶT
// ==========================================
function openEnergyShop() {
    showEnergyShopModal({
        energy: playerEnergy,
        maxEnergy: getMaxEnergy(),
        coins: playerCoins,
        gems: playerGems,
        secLeft: regenSecLeft,
        isIdle: !isUserInteracting(),
        adsLeft: getAdsLeft('energy'),
        dailyFreeEnergyAvailable: (typeof ONBOARDING !== 'undefined' && ONBOARDING.isDailyFreeEnergyAvailable()),
        onClaimDailyFreeEnergy: function () {
            if (typeof ONBOARDING === 'undefined' || !ONBOARDING.claimDailyFreeEnergy()) {
                showToast('Hôm nay bạn đã nhận Quà Năng lượng miễn phí rồi!');
                return;
            }
            var freeAmt = 20;
            playerEnergy = Math.min(getEnergyOverflowCap(), playerEnergy + freeAmt);
            if (typeof SAVE !== 'undefined' && SAVE) SAVE.energy = playerEnergy;
            playSound('bonus');
            updateUIStats();
            saveGame();
            var targetEl = document.getElementById('btn-refill-energy') || document.body;
            spawnFlyingCurrency(targetEl, 'energy', freeAmt);
            showToast('Nhận Quà Miễn Phí Mỗi Ngày +' + freeAmt + ' Năng lượng!');
        },
        onBuyGems: function (pack) {
            var gemCost = (pack && typeof pack.gemCost === 'number') ? pack.gemCost : GEM_ENERGY_PRICE;
            var energyAmt = (pack && typeof pack.energy === 'number') ? pack.energy : GEM_ENERGY_PACK;
            if (playerGems < gemCost) {
                showToast('Chưa đủ Kim Cương!');
                return;
            }
            playerGems -= gemCost;
            playerEnergy += energyAmt;
            playSound('bonus');
            updateUIStats();
            saveGame();
            showToast('Nạp siêu tốc +' + energyAmt + ' Năng lượng!');
        },
        onWatchAd: function () {
            if (getAdsLeft('energy') <= 0) {
                showToast('Hết lượt quảng cáo hôm nay!');
                return;
            }
            var amt = AD_REWARDS.energy.amount;
            simulateWatchAd('Tiếp Tế Năng Lượng (+' + amt + ' Năng lượng)', function () {
                consumeAd('energy');
                playerEnergy += amt;
                playSound('bonus');
                updateUIStats();
                showToast('Nhận +' + amt + ' Năng lượng tài trợ!');
            });
        },
        onRescue: function () {
            var rCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energyShop && GAME_CONFIG.energyShop.rescue)
                ? GAME_CONFIG.energyShop.rescue
                : { amount: 20, dailyLimit: 2 };
            resetAdsIfNewDay();
            var used = SAVE.ads.rescue || 0;
            if (used >= (rCfg.dailyLimit || 2)) {
                showToast('Đã hết lượt Cứu Trợ hôm nay! Hãy xem Ads hoặc chờ hồi năng lượng nhé.');
                return;
            }
            SAVE.ads.rescue = used + 1;
            var rescueAmt = rCfg.amount || 20;
            playerEnergy += rescueAmt;
            playSound('bonus');
            updateUIStats();
            saveGame();
            showToast('Nhận Cứu Trợ Kiểm Lâm +' + rescueAmt + ' Năng lượng! (Còn ' + Math.max(0, (rCfg.dailyLimit || 2) - SAVE.ads.rescue) + ' lượt hôm nay)');
        },
        onOpenGemShop: openGemShop
    });
}

function openGemShop() {
    showGemShopModal({
        gems: playerGems,
        coins: playerCoins,
        energy: playerEnergy,
        adsLeft: getAdsLeft('gem'),
        dailyGiftClaimed: !!(SAVE && SAVE.ads && SAVE.ads.dailyGemClaimed),
        onClaimDailyFree: function () {
            if (SAVE && SAVE.ads && SAVE.ads.dailyGemClaimed) {
                showToast('Hôm nay bạn đã nhận quà rồi!');
                return;
            }
            if (!SAVE.ads) SAVE.ads = {};
            SAVE.ads.dailyGemClaimed = true;
            var amt = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.adRewards && GAME_CONFIG.adRewards.dailyGift)
                ? GAME_CONFIG.adRewards.dailyGift.amount : 5;
            playerGems += amt;
            updateUIStats();
            saveGame();
            playSound('coin');
            var targetEl = document.getElementById('btn-gem-shop') || document.body;
            spawnFlyingCurrency(targetEl, 'ruby', amt);
            showToast('Đã nhận +' + amt + ' Kim Cương hằng ngày!');
            openGemShop();
        },
        onWatchAd: function () {
            if (getAdsLeft('gem') <= 0) {
                showToast('Hết lượt nhận Kim cương hôm nay!');
                return;
            }
            var amt = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.adRewards && GAME_CONFIG.adRewards.gem)
                ? GAME_CONFIG.adRewards.gem.amount : 8;
            simulateWatchAd('Tài Trợ Kim Cương (+' + amt + ' Kim cương)', function () {
                consumeAd('gem');
                playerGems += amt;
                updateUIStats();
                saveGame();
                playSound('win');
                var targetEl = document.getElementById('btn-gem-shop') || document.body;
                spawnFlyingCurrency(targetEl, 'ruby', amt);
                showToast('Nhận +' + amt + ' Kim cương tài trợ!');
            });
        },
        onClaimTestGem: function () {
            playerGems += 500;
            SAVE.gems = playerGems;
            updateUIStats();
            saveGame();
            playSound('win');
            var targetEl = document.getElementById('btn-gem-shop') || document.body;
            spawnFlyingCurrency(targetEl, 'ruby', 500);
            showToast('Đã nhận +500 Kim Cương Test!');
            openGemShop();
        }
    });
}

function openCoinShop() {
    if (typeof showToast === 'function') {
        showToast('Vàng kiếm từ đơn hàng dùng để mua đồ dựng Trại!');
    }
}

function openLuckyDrop() {
    if (typeof getAdsLeft === 'function' && getAdsLeft('mystery') <= 0) {
        showToast('Hết lượt Tiếp Tế May Mắn hôm nay! Hãy quay lại vào ngày mai nhé.', '#e65100');
        return;
    }
    showLuckyDropModal(function (roll) {
        if (typeof consumeAd === 'function') consumeAd('mystery');
        if (roll.type === 'energy') {
            playerEnergy = Math.min(getEnergyOverflowCap(), playerEnergy + roll.val);
        } else if (roll.type === 'coin') {
            playerCoins += roll.val;
            var coinEl = document.getElementById('btn-coin-shop') || document.body;
            spawnFlyingCurrency(coinEl, 'gold', Math.min(roll.val, 100));
        } else if (roll.type === 'gem') {
            playerGems += roll.val;
            var gemEl = document.getElementById('btn-gem-shop') || document.body;
            spawnFlyingCurrency(gemEl, 'ruby', roll.val);
        }
        updateUIStats();
        saveGame();
        playSound('win');
        showToast('Mở hộp thành công: ' + roll.text + '!', roll.color || '#2e7d32');
    });
}

function updateSellButton(itemId) {
    var rightCol = document.getElementById('board-info-right');
    var curIcon = document.getElementById('board-sell-currency-icon');
    var plusSign = document.querySelector('#board-sell-price-row .sell-plus-sign');
    var sellWord = (typeof I18N !== 'undefined') ? I18N.t('hud.btn_sell') : 'Bán';

    if (!btnSell) return;
    btnSell.classList.remove('is-undo-mode');

    // Nếu không chọn ô nào nhưng vừa bán đồ xong (trong vòng 8 giây) -> Hiện nút HOÀN TÁC!
    if ((!itemId || GENERATORS[itemId]) && !itemId && lastSoldUndoState && Date.now() < lastSoldUndoState.expiresAt) {
        if (sellPriceUI) sellPriceUI.innerText = lastSoldUndoState.price;
        if (sellBtnTextUI) sellBtnTextUI.innerText = 'Hoàn tác';
        if (plusSign) plusSign.textContent = '-';
        if (curIcon) curIcon.src = 'assets/images_webp/ui/icon_glod.webp';
        btnSell.title = 'Hoàn tác lấy lại vật phẩm vừa bán';
        btnSell.classList.remove('disabled');
        btnSell.classList.add('is-undo-mode');
        btnSell.style.display = 'inline-flex';
        if (rightCol) rightCol.style.display = 'flex';
        updateBoardSelectionInfoBar(null);
        return;
    }

    if (!itemId || GENERATORS[itemId]) {
        btnSell.classList.add('disabled');
        if (rightCol) rightCol.style.display = 'none';
        if (sellPriceUI) sellPriceUI.innerText = '0';
        if (sellBtnTextUI) sellBtnTextUI.innerText = sellWord;
    } else if (typeof isBoardCurrencyItem === 'function' && isBoardCurrencyItem(itemId)) {
        var cInfo = getBoardCurrencyInfo(itemId);
        var val = cInfo ? cInfo.value : 2;
        if (sellPriceUI) sellPriceUI.innerText = val;
        if (sellBtnTextUI) sellBtnTextUI.innerText = 'Thu';
        if (plusSign) plusSign.textContent = '+';
        if (curIcon) {
            curIcon.src = (cInfo && cInfo.type === 'energy')
                ? 'assets/images_webp/ui/icon_nangluong.webp'
                : 'assets/images_webp/ui/icon_glod.webp';
        }
        btnSell.title = 'Thu thập ngay +' + val;
        btnSell.classList.remove('disabled');
        btnSell.style.display = 'inline-flex';
        if (rightCol) rightCol.style.display = 'flex';
    } else {
        if (typeof ONBOARDING !== 'undefined' && !ONBOARDING.isFeatureUnlocked('sell')) {
            btnSell.classList.add('disabled');
            btnSell.style.display = 'none';
            if (rightCol) rightCol.style.display = 'none';
            if (sellPriceUI) sellPriceUI.innerText = '0';
            if (sellBtnTextUI) sellBtnTextUI.innerText = sellWord;
            return;
        }
        var p = (typeof sellPrice === 'function') ? sellPrice(itemId) : 0;
        if (p <= 0) {
            btnSell.classList.add('disabled');
            btnSell.style.display = 'none';
            if (rightCol) rightCol.style.display = 'none';
            if (sellPriceUI) sellPriceUI.innerText = '0';
            if (sellBtnTextUI) sellBtnTextUI.innerText = sellWord;
        } else {
            if (sellPriceUI) sellPriceUI.innerText = p;
            if (sellBtnTextUI) sellBtnTextUI.innerText = sellWord;
            if (plusSign) plusSign.textContent = '+';
            if (curIcon) curIcon.src = 'assets/images_webp/ui/icon_glod.webp';
            btnSell.title = 'Bán nhận +' + p + ' Vàng';
            btnSell.classList.remove('disabled');
            btnSell.style.display = 'inline-flex';
            if (rightCol) rightCol.style.display = 'flex';
        }
    }
}

function updateBoardSelectionInfoBar(idx) {
    var titleEl = document.getElementById('board-info-title');
    var descEl = document.getElementById('board-info-desc');
    var infoBtn = document.getElementById('btn-item-chain-info');
    if (!titleEl || !descEl) return;

    if (idx === null || idx === undefined || idx < 0 || idx >= TOTAL_CELLS || !boardData[idx] || !boardData[idx].id) {
        if (lastSoldUndoState && Date.now() < lastSoldUndoState.expiresAt) {
            var soldName = (typeof getItemCleanName === 'function') ? getItemCleanName(lastSoldUndoState.itemId) : lastSoldUndoState.itemId;
            var remUndo = Math.max(1, Math.ceil((lastSoldUndoState.expiresAt - Date.now()) / 1000));
            titleEl.textContent = 'Đã bán: ' + soldName;
            descEl.textContent = 'Bấm Hoàn tác (' + remUndo + 's) để lấy lại đồ';
        } else {
            var spaceWarn = (typeof getBoardSpaceWarning === 'function') ? getBoardSpaceWarning() : null;
            if (spaceWarn) {
                titleEl.textContent = spaceWarn.title;
                descEl.textContent = spaceWarn.desc;
            } else {
                titleEl.textContent = 'Chạm vào vật phẩm';
                descEl.textContent = 'Chọn ô trên bàn để xem thông tin hoặc bán';
            }
        }
        if (infoBtn) {
            infoBtn.style.display = 'none';
            infoBtn.dataset.itemId = '';
        }
        return;
    }

    var cell = boardData[idx];
    if (cell.isRock) {
        titleEl.textContent = 'Ô đá rêu phong';
        descEl.textContent = 'Phá mạng nhện sát cạnh để mở rộng đất';
        if (infoBtn) {
            infoBtn.style.display = 'none';
            infoBtn.dataset.itemId = '';
        }
        return;
    }

    var id = cell.id;
    if (GENERATORS[id]) {
        titleEl.textContent = (typeof getItemCleanName === 'function') ? getItemCleanName(id) : id;
        var gRestSt = (typeof getGeneratorRestState === 'function') ? getGeneratorRestState(cell, boardData) : null;
        var gRestOn = (typeof isGeneratorRestEnabledForBoard === 'function') && isGeneratorRestEnabledForBoard(boardData);
        if (gRestSt && gRestSt.isResting) {
            descEl.textContent = 'Đang nghỉ hồi phục (' + formatGenRestTime(gRestSt.remainingMs) + ') • Chạm để tăng tốc';
        } else if (typeof isAutoGenerator === 'function' && isAutoGenerator(id)) {
            descEl.textContent = 'Nguồn tự sinh (0⚡/16s vào 8 ô cạnh bên) • Bấm nhanh (-1⚡) hoặc cất Kho';
        } else if (gRestOn && gRestSt) {
            descEl.textContent = 'Còn ' + gRestSt.chargesLeft + '/' + gRestSt.maxCharges + ' lượt trước khi nghỉ • Chạm tạo đồ (-1 ⚡)';
        } else {
            descEl.textContent = (id === 'generator_cooler')
                ? 'Chạm tiếp để tạo vật phẩm (-1 ⚡)'
                : 'Chạm tạo đồ (-1 ⚡) • Kéo vào Kho để cất tạm';
        }
        if (infoBtn) {
            infoBtn.style.display = 'inline-flex';
            infoBtn.dataset.itemId = id;
        }
        return;
    }

    if (typeof isBoardCurrencyItem === 'function' && isBoardCurrencyItem(id)) {
        var cInfo = getBoardCurrencyInfo(id);
        var cName = (cInfo && cInfo.type === 'energy') ? 'Năng lượng' : 'Xu vàng';
        var cLv = cInfo ? cInfo.level : 1;
        var maxCurrencyGain = (cInfo && cInfo.type === 'energy') ? 100 : 10;
        titleEl.textContent = cName + ' level ' + cLv;
        descEl.textContent = (cLv < 5)
            ? 'Gộp lên Lv.5 nhận tới +' + maxCurrencyGain + '! (Hiện tại +' + (cInfo ? cInfo.value : 1) + ')'
            : 'Đã đạt cấp tối đa (+' + maxCurrencyGain + ') — Bấm Thu ngay!';
        if (infoBtn) {
            infoBtn.style.display = 'none';
            infoBtn.dataset.itemId = '';
        }
        return;
    }

    var parts = String(id).split('_lv');
    var line = parts[0];
    var lv = parseInt(parts[1], 10) || 1;
    var cleanName = (typeof getItemCleanName === 'function') ? getItemCleanName(id) : id;
    var chain = (typeof ITEM_CHAINS !== 'undefined') ? ITEM_CHAINS.find(function (c) { return c.line === line; }) : null;
    var maxLv = (chain && chain.names) ? chain.names.length : 12;
    var isRare = (typeof isRareSecondaryLine === 'function' && isRareSecondaryLine(line));

    titleEl.textContent = cleanName + ' (Lv.' + lv + ')' + (isRare ? ' ★' : '');
    if (cell.isLocked) {
        descEl.textContent = 'Đang vướng nhện — Kéo món cùng cấp vào để ghép mở!';
    } else if (cell.isBubble) {
        descEl.textContent = 'Bong bóng may mắn — Chờ tan hóa thành Xu hoặc mở ngay!';
    } else if (isRare) {
        descEl.textContent = (lv >= maxLv)
            ? '★ Nhánh phụ hiếm cấp tối đa — Đã mở Đơn Tự Động thu mua giá cao!'
            : '★ Nhánh phụ hiếm (+40% thưởng) — Nên giữ lại gộp dần!';
    } else if (lv >= maxLv) {
        descEl.textContent = 'Đã đạt cấp cao nhất của chuỗi!';
    } else {
        descEl.textContent = 'Ghép vật phẩm lên cấp cao hơn';
    }

    // Gợi ý món nhiệm vụ đang cần (không đè lên trạng thái bị khóa / bong bóng)
    if (!cell.isLocked && !cell.isBubble) {
        if (boardNeedTargetIds.indexOf(id) !== -1) {
            descEl.textContent = 'Đúng món nhiệm vụ đang cần — giữ lại để giao!';
        }
    }
    if (isItemAtMaxLevel(id) && !isRare && boardNeedTargetIds.indexOf(id) === -1) {
        descEl.textContent = 'Vương miện: đã đạt cấp cao nhất của chuỗi!';
    }

    if (infoBtn) {
        infoBtn.style.display = chain ? 'inline-flex' : 'none';
        infoBtn.dataset.itemId = chain ? id : '';
    }
}

// =========================================================================
// HOÀN TÁC BÁN ĐỒ (UNDO SELL) + KHAY THƯỞNG TẠM (REWARD QUEUE / POUCH TRICK)
// + ĐỒNG HỒ NGUỒN TỰ SINH (AUTO-GENERATOR 0⚡)
// =========================================================================
var lastSoldUndoState = null;
var lastPouchPoppedState = null;

function enqueueRewardItemToPouch(itemId) {
    if (!itemId || typeof SAVE === 'undefined' || !SAVE) return;
    if (!Array.isArray(SAVE.rewardQueue)) SAVE.rewardQueue = [];
    SAVE.rewardQueue.push(itemId);
    saveGame();
    syncPendingGeneratorDock();
}
window.enqueueRewardItemToPouch = enqueueRewardItemToPouch;

function popNextRewardFromPouchToBoard(preferredCellIdx) {
    if (typeof SAVE === 'undefined' || !SAVE || !Array.isArray(SAVE.rewardQueue) || SAVE.rewardQueue.length === 0) return;
    var empties = (typeof getEmptyIndexes === 'function') ? getEmptyIndexes(boardData) : [];
    if (!empties.length) {
        playSound('full_board');
        if (typeof showToast === 'function') {
            showToast('Bàn cờ đang đầy! Bán hoặc cất 1 món để rút từ Khay Thưởng nhé.');
        }
        return;
    }
    var targetIdx = -1;
    if (typeof preferredCellIdx === 'number' && preferredCellIdx >= 0 && preferredCellIdx < boardData.length) {
        var tc = boardData[preferredCellIdx];
        if (tc && !tc.isRock && !tc.isLocked) {
            if (!tc.id) {
                targetIdx = preferredCellIdx;
            } else if ((typeof GENERATORS === 'undefined' || !GENERATORS[tc.id]) && empties.length > 0) {
                boardData[empties[0]] = tc;
                targetIdx = preferredCellIdx;
            }
        }
    }
    if (targetIdx === -1) {
        targetIdx = (lastSoldUndoState && empties.indexOf(lastSoldUndoState.cellIdx) !== -1)
            ? lastSoldUndoState.cellIdx
            : empties[0];
    }
    var poppedId = SAVE.rewardQueue.shift();
    boardData[targetIdx] = { id: poppedId, isRock: false, isLocked: false };
    lastPouchPoppedState = { cellIdx: targetIdx, itemId: poppedId, ts: Date.now() };
    playSound('spawn', poppedId);
    scanBoardForDiscoveries(boardData);
    if (typeof syncMaxLevelAutoOrders === 'function') syncMaxLevelAutoOrders(boardData);
    syncPendingGeneratorDock();
    persistCurrentBoardState();
    renderBoard();
    renderOrders();
}

function undoLastSoldItem() {
    if (!lastSoldUndoState || Date.now() >= lastSoldUndoState.expiresAt) {
        lastSoldUndoState = null;
        updateSellButton(null);
        return;
    }
    var st = lastSoldUndoState;
    if (playerCoins < st.price) {
        if (typeof showToast === 'function') showToast('Không đủ Vàng để hoàn tác!');
        return;
    }

    var targetIdx = st.cellIdx;
    var curAtSlot = boardData[targetIdx];
    var empties = (typeof getEmptyIndexes === 'function') ? getEmptyIndexes(boardData) : [];
    var cycledToPouch = false;

    if (curAtSlot && curAtSlot.id) {
        if (empties.length > 0) {
            // Dời vật phẩm đang chiếm chỗ sang ô trống khác
            boardData[empties[0]] = curAtSlot;
        } else if (lastPouchPoppedState && lastPouchPoppedState.cellIdx === targetIdx && !curAtSlot.isRock && !curAtSlot.isLocked && !GENERATORS[curAtSlot.id]) {
            // KỸ THUẬT POUCH TRICK / QUEUE CYCLING KINH ĐIỂN CỦA MERGE-2:
            // Khi bàn đầy 100%, hoàn tác bán sẽ đẩy món vừa rút từ Khay Thưởng xuống CUỐI hàng chờ Khay Thưởng!
            if (!Array.isArray(SAVE.rewardQueue)) SAVE.rewardQueue = [];
            SAVE.rewardQueue.push(curAtSlot.itemId || curAtSlot.id);
            cycledToPouch = true;
            lastPouchPoppedState = null;
        } else {
            if (typeof showToast === 'function') showToast('Bàn cờ đã kín chỗ, không thể hoàn tác!');
            return;
        }
    }

    playerCoins = Math.max(0, playerCoins - st.price);
    SAVE.coins = playerCoins;
    boardData[targetIdx] = { id: st.itemId, isRock: false, isLocked: false };
    lastSoldUndoState = null;

    playSound('spawn', st.itemId);
    if (typeof syncMaxLevelAutoOrders === 'function' && syncMaxLevelAutoOrders(boardData)) {
        syncCurrentOrdersFromGroups();
    }
    syncPendingGeneratorDock();
    persistCurrentBoardState();
    selectedIndex = targetIdx;
    updateSellButton(st.itemId);
    updateBoardSelectionInfoBar(targetIdx);
    renderBoard();
    renderOrders();
    updateUIStats();

    if (cycledToPouch && typeof showToast === 'function') {
        showToast('🔄 Đã hoàn tác & xoay vòng món vừa rút về cuối Khay Thưởng!');
    }
}

function tickUndoSellCountdown() {
    if (!lastSoldUndoState) return;
    if (Date.now() >= lastSoldUndoState.expiresAt) {
        lastSoldUndoState = null;
        if (selectedIndex === null) {
            updateSellButton(null);
            updateBoardSelectionInfoBar(null);
        }
    } else if (selectedIndex === null) {
        updateBoardSelectionInfoBar(null);
    }
}

function getAutoGenRemainingSeconds(cellObj) {
    if (!cellObj || !cellObj.id) return 16;
    var cfgAuto = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops && GAME_CONFIG.gameplay.generatorDrops.autoGenerators && GAME_CONFIG.gameplay.generatorDrops.autoGenerators[cellObj.id])
        ? GAME_CONFIG.gameplay.generatorDrops.autoGenerators[cellObj.id]
        : { intervalSec: 16 };
    var intervalMs = ((cfgAuto && cfgAuto.intervalSec) || 16) * 1000;
    var elapsed = Date.now() - (cellObj.autoLastTickAt || Date.now());
    return Math.max(1, Math.ceil((intervalMs - elapsed) / 1000));
}

function updateSingleAutoGenCellUI(domCell, itemData, cellIdx) {
    var wrap = domCell && domCell.querySelector('.auto-gen-status-wrap');
    if (!wrap || !itemData) return;
    var fill = wrap.querySelector('.auto-gen-bar-fill');
    var oldTag = wrap.querySelector('.auto-gen-tag');
    if (oldTag) oldTag.remove();
    var cfgAuto = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops && GAME_CONFIG.gameplay.generatorDrops.autoGenerators && GAME_CONFIG.gameplay.generatorDrops.autoGenerators[itemData.id])
        ? GAME_CONFIG.gameplay.generatorDrops.autoGenerators[itemData.id]
        : { intervalSec: 16 };
    var intervalMs = ((cfgAuto && cfgAuto.intervalSec) || 16) * 1000;

    if ((itemData.autoCharges || 0) >= 1) {
        if (fill) fill.style.width = '100%';
        wrap.classList.add('is-full');
    } else {
        var pct = Math.min(100, Math.max(4, Math.round(((Date.now() - (itemData.autoLastTickAt || Date.now())) / intervalMs) * 100)));
        if (fill) fill.style.width = pct + '%';
        wrap.classList.remove('is-full');
    }
}

function formatGenRestTime(ms) {
    var totalSec = Math.max(0, Math.ceil((ms || 0) / 1000));
    var mins = Math.floor(totalSec / 60);
    var secs = totalSec % 60;
    return mins + ':' + (secs < 10 ? '0' : '') + secs;
}

function updateSingleGenRestCellUI(domCell, itemData) {
    if (!domCell || !itemData || typeof getGeneratorRestState !== 'function') return;
    var wrap = domCell.querySelector('.gen-rest-overlay');
    if (!wrap) return;
    var st = getGeneratorRestState(itemData, boardData);
    var ringEl = wrap.querySelector('.gen-rest-ring');
    if (ringEl) {
        ringEl.style.setProperty('--rest-prog', String(Math.max(2, st.pct || 0)));
    }
}

function openGeneratorRestModal(genCell, cellIdx) {
    if (!genCell || !genCell.id || typeof createModal !== 'function') return;
    var st = (typeof getGeneratorRestState === 'function') ? getGeneratorRestState(genCell, boardData) : null;
    if (!st || !st.isResting) return;

    var genName = (typeof getItemCleanName === 'function') ? getItemCleanName(genCell.id) : 'Máy Phát';
    var genImg = (typeof getItemImagePath === 'function') ? getItemImagePath(genCell.id) : '';
    var gemCost = st.skipGemCost || 2;
    var canAd = (typeof simulateWatchAd === 'function');
    var rubyIconHtml = '<img class="inline-ui-icon" src="assets/images_webp/ui/icon_ruby.webp" alt="Kim cương">';

    var hasPendingDockGen = !!document.querySelector('.pending-gen-slot[data-gen-id]');
    var activeBoardGenCount = (typeof countActiveGeneratorsOnBoard === 'function') ? countActiveGeneratorsOnBoard(boardData) : 1;
    var restSubMsg = hasPendingDockGen
        ? 'Máy phát vừa hoạt động hết công suất và đang nghỉ hồi phục. Hãy kéo máy phát mới ở khay chờ xuống bàn chơi hoặc tăng tốc ngay!'
        : (activeBoardGenCount >= 2
            ? 'Máy phát vừa hoạt động hết công suất và đang nghỉ hồi phục. Bạn có thể chuyển sang máy phát khác hoặc tăng tốc ngay!'
            : 'Máy phát vừa hoạt động hết công suất và đang nghỉ hồi phục. Bạn có thể chờ tự hồi phục hoặc tăng tốc ngay!');

    var html =
        '<div class="kw-modal-shell gen-rest-modal-shell" data-rest-cell-idx="' + cellIdx + '">' +
            '<div class="kw-summary-banner gen-rest-banner">' +
                '<div class="gen-rest-hero-box">' +
                    '<img src="' + genImg + '" alt="' + genName + '" class="gen-rest-hero-img">' +
                '</div>' +
                '<div class="gen-rest-meta">' +
                    '<div class="gen-rest-title">' + genName + '</div>' +
                    '<div class="gen-rest-sub">' + restSubMsg + '</div>' +
                '</div>' +
            '</div>' +
            '<div class="kw-card-panel gen-rest-progress-panel">' +
                '<div class="gen-rest-countdown-row">' +
                    '<span class="gen-rest-countdown-lbl">Thời gian hồi phục còn lại:</span>' +
                    '<span class="gen-rest-countdown-val" id="gen-rest-modal-time">' + formatGenRestTime(st.remainingMs) + '</span>' +
                '</div>' +
                '<div class="dp-dt-bar gen-rest-modal-bar">' +
                    '<div class="dp-dt-bar-fill" id="gen-rest-modal-fill" style="width:' + Math.max(4, st.pct) + '%;"></div>' +
                '</div>' +
            '</div>' +
            '<div class="gen-rest-actions">' +
                (canAd ? '<div class="gen-rest-row1"><button type="button" class="modal-btn gem-btn gen-rest-full-btn" id="btn-gen-rest-ad">Xem Ads Hồi Ngay</button></div>' : '') +
                '<div class="gen-rest-row1">' +
                    '<button type="button" class="modal-btn primary gen-rest-full-btn" id="btn-gen-rest-gem"><span>Hồi Ngay (<span id="gen-rest-gem-cost">' + gemCost + '</span> ' + rubyIconHtml + ')</span></button>' +
                '</div>' +
            '</div>' +
        '</div>';

    var overlay = createModal(html, 'shop-box kem-wood-modal gen-rest-modal-box', 'MÁY PHÁT ĐANG NGHỈ');

    function wakeNowAndRefresh() {
        if (typeof finishGeneratorRestImmediately === 'function') {
            finishGeneratorRestImmediately(genCell);
        }
        persistCurrentBoardState();
        renderBoard();
        updateUIStats();
        closeModal();
        playSound('win');
        if (boardElement && cellIdx >= 0 && boardElement.children[cellIdx]) {
            var wakeCell = boardElement.children[cellIdx];
            triggerParticleBurst(wakeCell, ['#ffd54f', '#69f0ae', '#ffffff']);
            showFloatingBadge(wakeCell, '⚡ Đã sẵn sàng!', '#2e7d32');
        }
    }

    var gemBtn = overlay.querySelector('#btn-gen-rest-gem');
    if (gemBtn) {
        gemBtn.onclick = function () {
            var curSt = (typeof getGeneratorRestState === 'function') ? getGeneratorRestState(genCell, boardData) : null;
            var curCost = (curSt && curSt.skipGemCost) ? curSt.skipGemCost : gemCost;
            if (playerGems < curCost) {
                playSound('error');
                closeModal();
                openGemShop();
                return;
            }
            playerGems -= curCost;
            SAVE.gems = playerGems;
            saveGame();
            wakeNowAndRefresh();
        };
    }

    var adBtn = overlay.querySelector('#btn-gen-rest-ad');
    if (adBtn && canAd) {
        adBtn.onclick = function () {
            closeModal();
            simulateWatchAd('Hồi phục ngay ' + genName, function () {
                wakeNowAndRefresh();
            });
        };
    }

    var closeBtn = overlay.querySelector('#btn-gen-rest-close');
    if (closeBtn) closeBtn.onclick = closeModal;
}
window.openGeneratorRestModal = openGeneratorRestModal;

function tickBoardAutoGenerators() {
    if (!Array.isArray(boardData) || !boardElement) return;
    var campScr = document.getElementById('my-camp-screen');
    var isBoardVisible = (!campScr || campScr.style.display === 'none') && !document.getElementById('honey-minigame-overlay');

    var now = Date.now();

    // 1. Cập nhật đồng hồ Nghỉ / Hồi Phục cho tất cả máy phát đang nghỉ
    if (typeof tickRestingGenerators === 'function') {
        var wokenList = tickRestingGenerators(boardData, now);
        if (wokenList.length > 0) {
            persistCurrentBoardState();
            renderBoard();
            if (isBoardVisible) {
                playSound('bonus');
                wokenList.forEach(function (wIdx) {
                    var wEl = boardElement.children[wIdx];
                    if (wEl) {
                        triggerParticleBurst(wEl, ['#ffd54f', '#69f0ae', '#ffffff']);
                        showFloatingBadge(wEl, '⚡ Sẵn sàng!', '#2e7d32');
                    }
                });
            }
            // Đóng popup hồi phục nếu máy phát đang xem vừa tự hồi xong
            var restShell = document.querySelector('.gen-rest-modal-shell');
            if (restShell) {
                var openIdx = parseInt(restShell.getAttribute('data-rest-cell-idx'), 10);
                if (wokenList.indexOf(openIdx) !== -1 && typeof closeModal === 'function') {
                    closeModal();
                }
            }
        }
    }

    // Cập nhật đồng hồ sống bên trong popup Máy Phát Đang Nghỉ (nếu đang mở)
    var activeRestShell = document.querySelector('.gen-rest-modal-shell');
    if (activeRestShell && typeof getGeneratorRestState === 'function') {
        var openRIdx = parseInt(activeRestShell.getAttribute('data-rest-cell-idx'), 10);
        var openCell = (openRIdx >= 0 && boardData[openRIdx]) ? boardData[openRIdx] : null;
        if (openCell) {
            var liveRSt = getGeneratorRestState(openCell, boardData, now);
            var mTime = document.getElementById('gen-rest-modal-time');
            var mFill = document.getElementById('gen-rest-modal-fill');
            var mCost = document.getElementById('gen-rest-gem-cost');
            if (mTime) mTime.textContent = formatGenRestTime(liveRSt.remainingMs);
            if (mFill) mFill.style.width = Math.max(4, liveRSt.pct || 0) + '%';
            if (mCost && liveRSt.skipGemCost) mCost.textContent = String(liveRSt.skipGemCost);
        }
    }

    // 2. Cập nhật Nguồn Tự Sinh (0⚡)
    if (typeof tickAutoGenerators === 'function') {
        var spawned = tickAutoGenerators(boardData, now);
        if (spawned.length > 0) {
            if (isBoardVisible) {
                playSound('spawn', spawned[0].itemId);
            }
            scanBoardForDiscoveries(boardData);
            if (typeof syncMaxLevelAutoOrders === 'function' && syncMaxLevelAutoOrders(boardData)) {
                syncCurrentOrdersFromGroups();
                renderOrders();
            }
            persistCurrentBoardState();
            renderBoard();
            if (isBoardVisible) {
                spawned.forEach(function (ev) {
                    var srcEl = boardElement.children[ev.fromIdx];
                    if (srcEl) {
                        flyItemFromGenerator(srcEl, ev.toIdx, ev.itemId, 1, 0);
                    }
                });
            }
            return;
        }
    }

    if (!isBoardVisible) return;
    // Cập nhật mượt thanh tiến trình sạc & đồng hồ nghỉ trên từng ô máy phát
    for (var i = 0; i < boardData.length; i++) {
        var c = boardData[i];
        if (!c || !c.id || c.isRock || c.isLocked) continue;
        if (typeof c.restUntil === 'number' && c.restUntil > now) {
            updateSingleGenRestCellUI(boardElement.children[i], c);
            if (selectedIndex === i) {
                updateBoardSelectionInfoBar(selectedIndex);
            }
        } else if (typeof isAutoGenerator === 'function' && isAutoGenerator(c.id)) {
            updateSingleAutoGenCellUI(boardElement.children[i], c, i);
        }
    }
}

// Bán vật phẩm tại vị trí index: Cộng vàng, lưu trạng thái Hoàn Tác (8s) hỗ trợ chống bấm nhầm & Pouch Trick!
function sellItemAtIndex(idx) {
    if (idx === null || idx === undefined || idx < 0 || idx >= TOTAL_CELLS) return;
    var item = boardData[idx];
    if (!item || !item.id || item.isRock || item.isLocked || item.isBubble || GENERATORS[item.id]) return;

    if (typeof isBoardCurrencyItem === 'function' && isBoardCurrencyItem(item.id)) {
        collectBoardCurrencyAtIndex(idx);
        return;
    }

    var soldCell = boardElement.children[idx];
    var soldId = item.id;
    var price = (typeof sellPrice === 'function') ? sellPrice(soldId) : 0;
    if (price <= 0) {
        if (typeof showToast === 'function') {
            showToast('Món có thưởng nhiệm vụ từ 3 Vàng trở lên mới bán được!');
        }
        return;
    }

    playerCoins += price;
    SAVE.coins = playerCoins;

    lastSoldUndoState = {
        cellIdx: idx,
        itemId: soldId,
        price: price,
        expiresAt: Date.now() + 8000
    };

    if (soldCell) {
        spawnFlyingCurrency(soldCell, 'gold', price);
        triggerParticleBurst(soldCell, ['#ffd700', '#ffeb3b', '#00e676', '#ffffff']);
        showFloatingBadge(soldCell, '+' + price.toLocaleString('vi-VN') + ' 🪙', '#2e7d32');
    }
    playSound('bonus');

    boardData[idx] = makeEmptyCell();
    if (typeof syncMaxLevelAutoOrders === 'function' && syncMaxLevelAutoOrders(boardData)) {
        syncCurrentOrdersFromGroups();
        renderOrders();
    }
    persistCurrentBoardState();
    selectedIndex = null;
    updateSellButton(null);
    updateBoardSelectionInfoBar(null);

    if (isAutoEnabled) fillBoardInstantly();
    renderBoard();
    updateUIStats();
}

function refreshLevelSelect() {
    if (!levelSelect) return;
    var MAX_GAME_LEVEL = 60;
    var unlockAll = SAVE.settings && SAVE.settings.unlockAllLevels;
    if (SAVE.maxLevel > MAX_GAME_LEVEL) {
        SAVE.maxLevel = MAX_GAME_LEVEL;
        saveGame();
    }
    levelSelect.innerHTML = '';
    RAW_LEVELS.filter(r => r[0] <= MAX_GAME_LEVEL).forEach(r => {
        var opt = document.createElement('option');
        opt.value = r[0];
        var st = SAVE.stars[r[0]] || 0;
        var mark = st ? ' ' + '★'.repeat(st) : ((!unlockAll && r[0] > SAVE.maxLevel) ? ' (Khóa)' : '');
        opt.textContent = `Lv.${r[0]}${mark}`;
        levelSelect.appendChild(opt);
    });
    levelSelect.value = Math.min(MAX_GAME_LEVEL, currentLevel);
}

function toggleAutoDebug() {
    isAutoEnabled = !isAutoEnabled;
    if (isAutoEnabled) {
        fillBoardInstantly();
        renderBoard();
    }
}

// ==========================================
// (Tính năng dọn dẹp bàn cờ tốn 3 năng lượng đã được gỡ bỏ theo yêu cầu)

// Đồng bộ chiều rộng và vị trí khung bàn chơi lên biến CSS ở cả 2 khoảng (<=600px và >600px)
function syncBoardFooterWidth() {
    var frameEl = document.querySelector('.board-frame-wrapper');
    if (!frameEl) return;
    var rect = frameEl.getBoundingClientRect();
    if (rect.width > 0) {
        document.documentElement.style.setProperty('--board-actual-w', Math.round(rect.width) + 'px');
        document.documentElement.style.setProperty('--board-actual-left', Math.round(rect.left) + 'px');
        document.documentElement.style.setProperty('--board-actual-top', Math.round(rect.top) + 'px');
        document.documentElement.style.setProperty('--board-actual-h', Math.round(rect.height) + 'px');
    }
}

// ==========================================
// HỆ THỐNG THĂNG CẤP TRẠI VIÊN & HÀNH TRÌNH DÃ NGOẠI (LEVEL UP & CAMP JOURNEY)
// ==========================================

function triggerLevelUp(newLevel) {
    playSound('bonus');
    currentLevel = newLevel;

    // Phần thưởng tăng cấp được tích lũy toàn bộ vào Rương Thưởng Cấp Độ ngoài màn hình Home (cộng dồn mọi mốc Lv.2, Lv.3, Lv.4... chưa mở, kể cả khi dùng Auto-Bot)
    var eCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy : {};
    var energyBonus = (typeof eCfg.levelUpEnergy === 'number') ? eCfg.levelUpEnergy : 30;
    var coinBonus = (eCfg.levelUpCoinsBase || 5) + (newLevel * (eCfg.levelUpCoinsPerLevel || 2));
    var gemBonus = (newLevel % 5 === 0) ? (eCfg.levelUpGemsMilestone || 5) : (eCfg.levelUpGems || 2);

    updatePlayerAvatarHUD();
    if (typeof updateStarChestUI === 'function') updateStarChestUI();

    // Kiểm tra và mở khóa các ô đá khóa (board_cell_rock_lock.png) tương ứng với cấp độ mới (Lv.3, 5, 7, 11, 15, 18)
    var unlockedRockCells = (typeof checkAndUnlockRocksByPlayerLevel === 'function')
        ? checkAndUnlockRocksByPlayerLevel(boardData, newLevel)
        : [];

    persistCurrentBoardState();
    updateUIStats();
    renderBoard();
    renderOrders();

    if (unlockedRockCells && unlockedRockCells.length > 0) {
        playSound('rock_crack');
        unlockedRockCells.forEach(function (rIdx) {
            var rCell = boardElement && boardElement.children[rIdx];
            if (rCell) {
                rCell.classList.remove('rock-reveal-anim');
                void rCell.offsetWidth;
                rCell.classList.add('rock-reveal-anim');
                triggerParticleBurst(rCell, ['#ffd700', '#ffeb3b', '#8d6e63', '#00e676', '#ffffff']);
                showFloatingBadge(rCell, '🔓 Mở khóa Lv.' + newLevel + '!', '#ff9800');
            }
        });
    }

    // Thông báo thăng cấp vui tươi dạng Toast (không hiện popup chặn game hay tự mở bong bóng thoại)
    playSound('win');
    if (newLevel === 4) {
        showToast('🧺 Đạt Cấp 4! Mở Giỏ Picnic Dã Ngoại (+' + energyBonus + '⚡, +' + coinBonus.toLocaleString('vi-VN') + '🪙, +' + gemBonus + '💎) — Kéo vào bàn chơi nhé!', 4500);
    } else if (newLevel === 7) {
        showToast('🎒 Đạt Cấp 7! Mở Ba Lô Sinh Tồn (+' + energyBonus + '⚡, +' + coinBonus.toLocaleString('vi-VN') + '🪙, +' + gemBonus + '💎) — Kéo vào bàn chơi nhé!', 4500);
    } else if (newLevel === 10) {
        showToast('🪵 Đạt Cấp 10! Mở Gốc Cây Thảo Mộc (+' + energyBonus + '⚡, +' + coinBonus.toLocaleString('vi-VN') + '🪙, +' + gemBonus + '💎) — Kéo vào bàn chơi nhé!', 4500);
    } else if (newLevel === 13) {
        showToast('🐾 Đạt Cấp 13! Mở Giỏ Đồ Chơi Thú Cưng (+' + energyBonus + '⚡, +' + coinBonus.toLocaleString('vi-VN') + '🪙, +' + gemBonus + '💎) — Kéo vào bàn chơi nhé!', 4500);
    } else {
        showToast('🎉 Thăng cấp Lv.' + newLevel + '! (+' + energyBonus + ' ⚡, +' + coinBonus.toLocaleString('vi-VN') + ' 🪙, +' + gemBonus + ' 💎)');
    }

    // Hiệu ứng nhấp nháy phát sáng ở huy hiệu cấp độ trên thanh HUD để người chơi chủ động bấm vào xem
    var lvBadge = document.getElementById('current-lv-badge');
    if (lvBadge) {
        lvBadge.classList.remove('lv-badge-levelup-pulse');
        void lvBadge.offsetWidth;
        lvBadge.classList.add('lv-badge-levelup-pulse');
    }

    // Kích hoạt lộ trình Mở khóa dần (Progressive Disclosure) theo cấp độ mới (Lv.2 -> Lv.5)
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.onPlayerLevelUp === 'function') {
        ONBOARDING.onPlayerLevelUp(newLevel);
    }

    // Hiển thị câu chuyện cột mốc mới trên bong bóng thoại của thú cưng
    if (typeof LEVEL_STORY_DIALOGUES !== 'undefined' && LEVEL_STORY_DIALOGUES[newLevel]) {
        var stEntry = LEVEL_STORY_DIALOGUES[newLevel];
        var stLine = (stEntry.texts && stEntry.texts[0]) ? stEntry.texts[0] : stEntry.text;
        if (stLine && typeof setPetSpeech === 'function') {
            setPetSpeech(SAVE && SAVE.activePet, stLine, 5200);
        }
    }
}

function showLevelUpModal(info) {
    var genHtml = '';
    if (info.newGen === 'generator_backpack') {
        genHtml = '<div class="level-up-gen-unlock">' +
            '<img src="assets/images_webp/items/generator_backpack.webp" alt="Giỏ Picnic" class="level-up-gen-img">' +
            '<div class="level-up-gen-desc">🎉 <b>MỞ KHÓA GIỎ PICNIC DÃ NGOẠI!</b><br>Nhận thêm nhánh: <i>Đồ ăn, Trái cây tươi & Cà phê</i></div>' +
        '</div>';
    } else if (info.newGen === 'generator_crate') {
        genHtml = '<div class="level-up-gen-unlock">' +
            '<img src="assets/images_webp/items/generator_crate.webp" alt="Ba Lô Sinh Tồn" class="level-up-gen-img">' +
            '<div class="level-up-gen-desc">🎉 <b>MỞ KHÓA BA LÔ SINH TỒN!</b><br>Nhận thêm nhánh: <i>Đèn trại, An toàn & Đệm ngủ</i></div>' +
        '</div>';
    } else if (info.newGen === 'generator_wood') {
        genHtml = '<div class="level-up-gen-unlock">' +
            '<img src="assets/images_webp/items/generator_wood.webp" alt="Gốc Cây Thảo Mộc" class="level-up-gen-img">' +
            '<div class="level-up-gen-desc">🎉 <b>MỞ KHÓA GỐC CÂY THẢO MỘC!</b><br>Nhận thêm nhánh: <i>Củi lửa bếp trại & Hoa rừng</i></div>' +
        '</div>';
    } else if (info.newGen === 'generator_animal') {
        genHtml = '<div class="level-up-gen-unlock">' +
            '<img src="assets/images_webp/items/generator_animal.webp" alt="Giỏ Đồ Chơi Thú Cưng" class="level-up-gen-img">' +
            '<div class="level-up-gen-desc">🎉 <b>MỞ KHÓA GIỎ ĐỒ CHƠI THÚ CƯNG!</b><br>Nhận thêm nhánh: <i>Đồ chơi thú cưng & Câu cá thám hiểm</i></div>' +
        '</div>';
    }

    var petMsg = (typeof SAVE !== 'undefined' && SAVE.activePet === 'character07')
        ? 'Meo meo! Tuyệt vời quá! Khu trại của chúng mình vừa thăng cấp rồi!'
        : 'Gâu gâu! Tuyệt vời quá! Trại viên vừa đạt cột mốc cấp độ mới!';

    var html = '<div class="level-up-popup">' +
        '<div class="level-up-badge-wrap">' +
            '<div class="level-up-big-num">Lv.' + info.level + '</div>' +
        '</div>' +
        '<div class="level-up-title">THĂNG CẤP TRẠI VIÊN!</div>' +
        '<div class="level-up-sub">' + petMsg + '</div>' +
        genHtml +
        '<div class="level-up-rewards-grid">' +
            '<div class="level-up-rw-item">' +
                '<img src="assets/images_webp/ui/icon_nangluong.webp" alt="Năng lượng">' +
                '<span>+' + info.energy + ' Năng Lượng</span>' +
            '</div>' +
            '<div class="level-up-rw-item">' +
                '<img src="assets/images_webp/ui/icon_glod.webp" alt="Vàng">' +
                '<span>+' + info.coins.toLocaleString('vi-VN') + ' Vàng</span>' +
            '</div>' +
            '<div class="level-up-rw-item">' +
                '<img src="assets/images_webp/ui/icon_ruby.webp" alt="Kim Cương">' +
                '<span>+' + info.gems + ' Kim Cương</span>' +
            '</div>' +
        '</div>' +
        '<div class="modal-buttons">' +
            '<button class="modal-btn primary btn-levelup-confirm" id="btn-levelup-confirm">TIẾP TỤC</button>' +
        '</div>' +
    '</div>';

    var overlay = createModal(html, 'level-up-modal-card', 'CHÚC MỪNG LÊN CẤP!');
    var confirmBtn = overlay.querySelector('#btn-levelup-confirm');
    if (confirmBtn) {
        confirmBtn.onclick = closeModal;
    }
}

var PROFILE_AVATARS = [
    { id: 'a01', img: 'assets/avata/a01.webp', name: 'Avatar 1' },
    { id: 'a02', img: 'assets/avata/a02.webp', name: 'Avatar 2' },
    { id: 'a03', img: 'assets/avata/a03.webp', name: 'Avatar 3' },
    { id: 'a04', img: 'assets/avata/a04.webp', name: 'Avatar 4' },
    { id: 'a05', img: 'assets/avata/a05.webp', name: 'Avatar 5' },
    { id: 'a06', img: 'assets/avata/a06.webp', name: 'Avatar 6' },
    { id: 'a07', img: 'assets/avata/a07.webp', name: 'Avatar 7' },
    { id: 'a08', img: 'assets/avata/a08.webp', name: 'Avatar 8' },
    { id: 'a09', img: 'assets/avata/a09.webp', name: 'Avatar 9' },
    { id: 'a10', img: 'assets/avata/a10.webp', name: 'Avatar 10' },
    { id: 'a11', img: 'assets/avata/a11.webp', name: 'Avatar 11' },
    { id: 'a12', img: 'assets/avata/a12.webp', name: 'Avatar 12' },
    { id: 'a13', img: 'assets/avata/a13.webp', name: 'Avatar 13' },
    { id: 'a14', img: 'assets/avata/a14.webp', name: 'Avatar 14' },
    { id: 'a15', img: 'assets/avata/a15.webp', name: 'Avatar 15' }
];

function getSelectedPlayerAvatarImg() {
    var saved = (typeof SAVE !== 'undefined' && SAVE && SAVE.playerAvatar) ? SAVE.playerAvatar : '';
    if (saved) {
        var found = PROFILE_AVATARS.find(function (a) { return a.id === saved || a.img === saved; });
        if (!found) {
            var m = String(saved).match(/(a\d{2})\.(jpg|jpeg|png|webp)$/i);
            if (m) {
                var legacyId = m[1].toLowerCase();
                found = PROFILE_AVATARS.find(function (a) { return a.id === legacyId; });
            }
        }
        if (found) return found.img;
    }
    return PROFILE_AVATARS[0].img;
}

// Rương thưởng tăng cấp chỉ tính từ Lv.2 trở đi (khi mới vào game ở Lv.0 / Lv.1 khởi đầu chưa lên cấp thì chưa có rương thưởng)
function getUnclaimedLevelChests(playerLevel) {
    var rawLv = (playerLevel !== undefined && playerLevel !== null)
        ? playerLevel
        : ((typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : 1);
    var pLv = parseInt(rawLv, 10);
    if (isNaN(pLv) || pLv < 2) return [];
    var claimed = (typeof SAVE !== 'undefined' && SAVE && SAVE.claimedLevelChests) ? SAVE.claimedLevelChests : {};
    var list = [];
    for (var lv = 2; lv <= pLv; lv++) {
        if (!claimed[lv]) list.push(lv);
    }
    return list;
}
window.getUnclaimedLevelChests = getUnclaimedLevelChests;

function updatePlayerAvatarHUD() {
    var avImg = document.getElementById('hud-player-avatar-img');
    if (avImg) {
        var targetSrc = getSelectedPlayerAvatarImg();
        if (avImg.getAttribute('src') !== targetSrc) {
            avImg.src = targetSrc;
        }
    }
    var btn = document.getElementById('btn-world-map');
    if (btn) {
        btn.classList.remove('has-level-chest');
    }
}
window.updatePlayerAvatarHUD = updatePlayerAvatarHUD;

function getHighestCampItemsByCategory() {
    var categories = [
        { key: 'tent',  line: 'trai',   label: 'Lều' },
        { key: 'table', line: 'ban',    label: 'Bàn' },
        { key: 'chair', line: 'ghe',    label: 'Ghế' },
        { key: 'stove', line: 'bep',    label: 'Bếp' },
        { key: 'lamp',  line: 'congcu', label: 'Đèn' }
    ];
    var bestByLine = {};
    var khutraiMap = (typeof KHUTRAI_ITEMS !== 'undefined' && KHUTRAI_ITEMS) ? KHUTRAI_ITEMS : {};

    function considerItemId(id, fallbackName) {
        if (!id || typeof id !== 'string') return;
        var parts = id.split('_lv');
        if (parts.length < 2) return;
        var ln = parts[0];
        var lv = parseInt(parts[1], 10) || 1;
        if (!bestByLine[ln] || lv > bestByLine[ln].level) {
            var kInfo = khutraiMap[id];
            var imgPath = (kInfo && kInfo.path)
                ? kInfo.path
                : ((typeof getItemImagePath === 'function') ? getItemImagePath(id) : ('assets/images_webp/items/' + id + '.webp'));
            var name = (kInfo && kInfo.name)
                ? kInfo.name
                : (fallbackName || ((typeof getItemDisplayName === 'function') ? getItemDisplayName(id) : id));
            bestByLine[ln] = { id: id, level: lv, name: name, img: imgPath };
        }
    }

    if (typeof SAVE !== 'undefined' && SAVE) {
        if (Array.isArray(SAVE.campItems)) {
            SAVE.campItems.forEach(function (it) {
                if (it && it.id) considerItemId(it.id, it.name);
            });
        }
        if (SAVE.myCampEquipped && typeof SAVE.myCampEquipped === 'object') {
            Object.keys(SAVE.myCampEquipped).forEach(function (slotKey) {
                var val = SAVE.myCampEquipped[slotKey];
                if (!val) return;
                var id = (typeof val === 'object') ? val.id : val;
                if (id) considerItemId(id);
            });
        }
    }

    return categories.map(function (cat) {
        var best = bestByLine[cat.line] || null;
        return {
            key: cat.key,
            label: cat.label,
            item: best
        };
    });
}

function openAvatarPickerModal(onDone) {
    var currentSavedAvatar = getSelectedPlayerAvatarImg();
    var tempSelectedAvatar = currentSavedAvatar;

    function buildAvatarGridHtml(selectedImg) {
        return PROFILE_AVATARS.map(function (av) {
            var isSel = (av.img === selectedImg);
            return '<button type="button" class="profile-avatar-tile' + (isSel ? ' is-selected' : '') + '" data-avatar-img="' + av.img + '" title="' + av.name + '">' +
                '<img src="' + av.img + '" alt="' + av.name + '" class="profile-avatar-tile-img">' +
                (isSel ? '<img src="assets/images_webp/ui/icon_check.webp" class="profile-avatar-check" alt="✓">' : '') +
            '</button>';
        }).join('');
    }

    var html =
        '<div class="profile-modal-wrap">' +
            '<div class="profile-avatar-scroll">' +
                '<div class="profile-avatar-grid" id="profile-avatar-grid">' +
                    buildAvatarGridHtml(tempSelectedAvatar) +
                '</div>' +
            '</div>' +
            '<div class="profile-divider" aria-hidden="true"></div>' +
            '<div class="modal-buttons profile-bottom-btns">' +
                '<button type="button" class="modal-btn disabled-btn btn-profile-save" id="btn-avatar-picker-save" disabled>Lưu</button>' +
            '</div>' +
        '</div>';

    var overlay = createModal(html, 'journey-modal-card profile-modal-card kem-wood-modal', 'CHỌN ẢNH ĐẠI DIỆN');
    var gridEl = overlay.querySelector('#profile-avatar-grid');
    var saveBtn = overlay.querySelector('#btn-avatar-picker-save');
    var closeBtn = overlay.querySelector('#btn-avatar-picker-close');

    function syncSaveButtonState() {
        if (!saveBtn) return;
        var hasChanged = (tempSelectedAvatar !== currentSavedAvatar);
        saveBtn.disabled = !hasChanged;
        saveBtn.classList.toggle('primary', hasChanged);
        saveBtn.classList.toggle('disabled-btn', !hasChanged);
    }
    syncSaveButtonState();

    function bindAvatarClicks() {
        if (!gridEl) return;
        gridEl.querySelectorAll('.profile-avatar-tile').forEach(function (tile) {
            tile.onclick = function () {
                var imgSrc = tile.getAttribute('data-avatar-img');
                if (!imgSrc) return;
                tempSelectedAvatar = imgSrc;
                gridEl.innerHTML = buildAvatarGridHtml(tempSelectedAvatar);
                bindAvatarClicks();
                syncSaveButtonState();
                if (typeof playSound === 'function') playSound('tap');
            };
        });
    }
    bindAvatarClicks();

    function handleClosePicker(e) {
        if (e) {
            e.preventDefault();
            e.stopPropagation();
        }
        if (typeof playSound === 'function') playSound('tap');
        closeModal();
        if (typeof onDone === 'function') {
            setTimeout(onDone, 0);
        }
    }

    if (closeBtn) {
        closeBtn.addEventListener('click', handleClosePicker);
    }

    if (saveBtn) {
        saveBtn.addEventListener('click', function (e) {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            if (tempSelectedAvatar === currentSavedAvatar) return;
            if (typeof SAVE !== 'undefined' && SAVE) {
                SAVE.playerAvatar = tempSelectedAvatar;
                saveGame();
            }
            updatePlayerAvatarHUD();
            if (typeof playSound === 'function') playSound('win');
            showToast('Đã lưu ảnh đại diện!');
            closeModal();
            if (typeof onDone === 'function') {
                setTimeout(onDone, 0);
            }
        });
    }
}

function openCampJourneyModal(playerLevel, playerExp) {
    var currentSavedAvatar = getSelectedPlayerAvatarImg();
    var tempSelectedAvatar = currentSavedAvatar;

    var playerDisplayId = (typeof SAVE !== 'undefined' && SAVE && SAVE.playerId)
        ? String(SAVE.playerId)
        : ((typeof generatePlayerId === 'function') ? generatePlayerId() : 'CAMP-PLAYER');
    playerDisplayId = playerDisplayId.replace(/[<>&"]/g, '');

    var currentSavedName = (typeof SAVE !== 'undefined' && SAVE && SAVE.playerName)
        ? String(SAVE.playerName).trim()
        : '';
    if (!currentSavedName) currentSavedName = playerDisplayId;
    var tempPlayerName = currentSavedName;

    var isEn = (typeof I18N !== 'undefined' && I18N.getLang && I18N.getLang() === 'en');
    var lblYourName = isEn ? 'Your name:' : 'Tên của bạn:';
    var lblPickAvatar = isEn ? 'Pick your avatar:' : 'Chọn ảnh đại diện:';
    var lblCancel = isEn ? 'Cancel' : 'Hủy';
    var lblSave = isEn ? 'Save' : 'Lưu';

    var randomNames = [
        'Trại Viên', 'Lữ Khách', 'Nhà Thám Hiểm', 'Bạn Rừng Xanh',
        'Sóc Nâu', 'Gấu Mật', 'Cú Mèo', 'Cáo Nhỏ',
        'Camper', 'Explorer', 'Pinecone', 'Starlight'
    ];

    function buildAvatarGridHtml(selectedImg) {
        return PROFILE_AVATARS.map(function (av) {
            var isSel = (av.img === selectedImg);
            return '<button type="button" class="profile-avatar-tile' + (isSel ? ' is-selected' : '') + '" data-avatar-img="' + av.img + '" title="' + av.name + '">' +
                '<img src="' + av.img + '" alt="' + av.name + '" class="profile-avatar-tile-img">' +
                (isSel ? '<img src="assets/images_webp/ui/icon_check.webp" class="profile-avatar-check" alt="✓">' : '') +
            '</button>';
        }).join('');
    }

    var html =
        '<div class="profile-modal-wrap profile-v2-wrap profile-ref-wrap">' +
            '<div class="profile-name-row">' +
                '<label class="profile-name-label" for="profile-name-input">' + lblYourName + '</label>' +
                '<div class="profile-name-pill">' +
                    '<input type="text" id="profile-name-input" class="profile-name-input" maxlength="20" value="' + currentSavedName.replace(/"/g, '&quot;') + '" placeholder="' + playerDisplayId + '">' +
                    '<button type="button" id="btn-profile-random-name" class="profile-random-btn" title="' + (isEn ? 'Random name' : 'Đổi tên ngẫu nhiên') + '">' +
                        '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
                            '<path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/>' +
                            '<path d="M3 3v5h5"/>' +
                            '<path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/>' +
                            '<path d="M16 16h5v5"/>' +
                        '</svg>' +
                    '</button>' +
                '</div>' +
            '</div>' +
            '<div class="profile-pick-title">' + lblPickAvatar + '</div>' +
            '<div class="profile-divider"></div>' +
            '<div class="profile-avatar-scroll profile-ref-scroll">' +
                '<div class="profile-avatar-grid" id="profile-avatar-grid">' +
                    buildAvatarGridHtml(tempSelectedAvatar) +
                '</div>' +
            '</div>' +
            '<div class="profile-divider"></div>' +
            '<div class="modal-buttons dp-bottom-btn-row profile-bottom-btns">' +
                '<button type="button" class="modal-btn danger-btn btn-profile-cancel" id="btn-profile-cancel">' + lblCancel + '</button>' +
                '<button type="button" class="modal-btn disabled-btn btn-profile-save" id="btn-profile-save" disabled>' + lblSave + '</button>' +
            '</div>' +
        '</div>';

    var overlay = createModal(html, 'journey-modal-card profile-modal-card kem-wood-modal', 'PROFILE');

    var nameInput = overlay.querySelector('#profile-name-input');
    var randomBtn = overlay.querySelector('#btn-profile-random-name');
    var gridEl = overlay.querySelector('#profile-avatar-grid');
    var saveBtn = overlay.querySelector('#btn-profile-save');
    var cancelBtn = overlay.querySelector('#btn-profile-cancel');

    function syncSaveButtonState() {
        if (!saveBtn) return;
        var cleanName = nameInput ? String(nameInput.value || '').trim() : tempPlayerName;
        var hasChanged = (tempSelectedAvatar !== currentSavedAvatar) || (cleanName !== '' && cleanName !== currentSavedName);
        saveBtn.disabled = !hasChanged;
        saveBtn.classList.toggle('primary', hasChanged);
        saveBtn.classList.toggle('disabled-btn', !hasChanged);
    }
    syncSaveButtonState();

    if (nameInput) {
        nameInput.oninput = function () {
            tempPlayerName = String(nameInput.value || '').trim();
            syncSaveButtonState();
        };
    }

    if (randomBtn && nameInput) {
        randomBtn.onclick = function (e) {
            if (e) e.stopPropagation();
            var candidates = randomNames.filter(function (n) { return n !== nameInput.value; });
            var picked = candidates[Math.floor(Math.random() * candidates.length)] || 'Trại Viên';
            nameInput.value = picked;
            tempPlayerName = picked;
            syncSaveButtonState();
            if (typeof playSound === 'function') playSound('tap');
        };
    }

    function bindAvatarClicks() {
        if (!gridEl) return;
        gridEl.querySelectorAll('.profile-avatar-tile').forEach(function (tile) {
            tile.onclick = function (e) {
                if (e) e.stopPropagation();
                var imgSrc = tile.getAttribute('data-avatar-img');
                if (!imgSrc) return;
                tempSelectedAvatar = imgSrc;
                gridEl.innerHTML = buildAvatarGridHtml(tempSelectedAvatar);
                bindAvatarClicks();
                syncSaveButtonState();
                if (typeof playSound === 'function') playSound('tap');
            };
        });
    }
    bindAvatarClicks();

    if (saveBtn) {
        saveBtn.onclick = function (e) {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            var finalName = nameInput ? String(nameInput.value || '').trim() : tempPlayerName;
            if (!finalName) finalName = currentSavedName;
            var hasChanged = (tempSelectedAvatar !== currentSavedAvatar) || (finalName !== currentSavedName);
            if (!hasChanged) return;
            if (typeof SAVE !== 'undefined' && SAVE) {
                SAVE.playerAvatar = tempSelectedAvatar;
                SAVE.playerName = finalName;
                saveGame();
            }
            updatePlayerAvatarHUD();
            if (typeof playSound === 'function') playSound('win');
            closeModal();
        };
    }

    if (cancelBtn) cancelBtn.onclick = closeModal;
}

function initGame() {
    cleanOrphanedFx();
    if (typeof I18N !== 'undefined') {
        I18N.updateStaticHtml();
        I18N.syncItemChainsLanguage();
    }
    updateCompanionAvatar();
    updatePlayerAvatarHUD();
    refreshLevelSelect();
    syncBoardFooterWidth();
    var frameWrapEl = document.querySelector('.board-frame-wrapper');
    if (frameWrapEl && typeof ResizeObserver !== 'undefined') {
        var ro = new ResizeObserver(function () {
            syncBoardFooterWidth();
        });
        ro.observe(frameWrapEl);
    }
    window.addEventListener('resize', function () {
        syncBoardFooterWidth();
        if (document.getElementById('tutorial-hand') || document.getElementById('ftue-spotlight-layer')) {
            scheduleHint();
        }
    });
    if (btnRefillEnergy) btnRefillEnergy.onclick = () => {
        if (document.getElementById('modal-overlay')) return;
        if (typeof ONBOARDING !== 'undefined' && !ONBOARDING.isFeatureUnlocked('shop') && playerEnergy > 0) {
            if (typeof playSound === 'function') playSound('tap');
            showToast('Cửa hàng năng lượng mở khóa tại Cấp 3!');
            return;
        }
        openEnergyShop();
    };
    var btnGemShop = document.getElementById('btn-gem-shop');
    if (btnGemShop) btnGemShop.onclick = () => {
        if (document.getElementById('modal-overlay')) return;
        if (typeof ONBOARDING !== 'undefined' && !ONBOARDING.isFeatureUnlocked('shop')) {
            if (typeof playSound === 'function') playSound('tap');
            showToast('Cửa hàng mở khóa tại Cấp 3!');
            return;
        }
        openGemShop();
    };
    var btnCoinShop = document.getElementById('btn-coin-shop');
    if (btnCoinShop) btnCoinShop.onclick = () => {
        if (document.getElementById('modal-overlay')) return;
        if (typeof showToast === 'function') showToast('Vàng kiếm từ đơn hàng dùng để mua đồ dựng Trại!');
    };
    var btnLuckyDrop = document.getElementById('btn-lucky-drop');
    if (btnLuckyDrop) btnLuckyDrop.onclick = () => {
        if (document.getElementById('modal-overlay')) return;
        openLuckyDrop();
    };


    var btnCamp = document.getElementById('btn-camp');
    if (btnCamp) btnCamp.onclick = () => {
        if (document.getElementById('modal-overlay')) return;
        if (typeof ONBOARDING !== 'undefined' && !ONBOARDING.isFeatureUnlocked('explore')) {
            if (typeof playSound === 'function') playSound('tap');
            showToast('🔒 Đạt Cấp 5 để mở Khám Phá các địa điểm cắm trại mới!');
            return;
        }
        openCamp(null, null);
    };

    var btnBook = document.getElementById('btn-book');
    if (btnBook) {
        var bookSecretTapCount = 0;
        var bookSecretTapResetTimer = null;
        var bookSingleClickTimer = null;

        btnBook.onclick = (e) => {
            if (e) e.stopPropagation();

            bookSecretTapCount++;

            // Mỗi lần chạm trong chuỗi, hủy lệnh mở Cẩm Nang đơn
            if (bookSingleClickTimer) {
                clearTimeout(bookSingleClickTimer);
                bookSingleClickTimer = null;
            }

            // Hẹn giờ reset nếu người dùng ngừng chạm quá 1.5s
            if (bookSecretTapResetTimer) {
                clearTimeout(bookSecretTapResetTimer);
            }
            bookSecretTapResetTimer = setTimeout(() => {
                bookSecretTapCount = 0;
            }, 1500);

            // Đạt đủ 5 lần chạm liên tục: Kích hoạt BẬT hoặc TẮT công cụ Test bí mật
            if (bookSecretTapCount >= 5) {
                bookSecretTapCount = 0;
                if (bookSecretTapResetTimer) clearTimeout(bookSecretTapResetTimer);
                if (bookSingleClickTimer) clearTimeout(bookSingleClickTimer);

                // Đóng modal cẩm nang nếu đang mở
                if (typeof closeModal === 'function') closeModal();

                var isCurrentlyOn = !!(typeof SAVE !== 'undefined' && SAVE && SAVE.settings && SAVE.settings.showTestTool);
                var newState = !isCurrentlyOn;

                if (typeof setDevToolEnabled === 'function') {
                    setDevToolEnabled(newState);
                } else if (typeof SAVE !== 'undefined' && SAVE && SAVE.settings) {
                    SAVE.settings.showTestTool = newState;
                    if (typeof saveGame === 'function') saveGame();
                    if (typeof updateDevToolVisibility === 'function') updateDevToolVisibility();
                }

                if (typeof playSound === 'function') playSound('win');
                if (typeof showToast === 'function') {
                    if (newState) {
                        showToast('🛠️ Đã BẬT công cụ Test bí mật!', '#2e7d32');
                    } else {
                        showToast('🔒 Đã TẮT công cụ Test bí mật!', '#c62828');
                    }
                }
                return;
            }

            // Nếu chạm 1 lần bình thường, sau 280ms không bấm tiếp thì mở Cẩm Nang
            bookSingleClickTimer = setTimeout(() => {
                bookSecretTapCount = 0;
                if (document.getElementById('modal-overlay')) return;
                openDiscoveryBook();
            }, 280);
        };
    }

    var btnMap = document.getElementById('btn-world-map');
    if (btnMap) {
        btnMap.onclick = () => {
            if (document.getElementById('modal-overlay')) return;
            openCampJourneyModal(SAVE.playerLevel, SAVE.playerExp);
        };
    }

    var btnSettings = document.getElementById('btn-settings');
    if (btnSettings) {
        btnSettings.onclick = () => {
            if (document.getElementById('modal-overlay')) return;
            openSettingsModal({
            currentLevel: currentLevel,
            onSelectLevel: function (lv) { loadLevel(lv); },
            isAuto: isAutoEnabled,
            onToggleAuto: toggleAutoDebug,
            onUnlockChanged: refreshLevelSelect,
            onRestartLevel: () => loadLevel(currentLevel, { forceReset: true }),
            onCloudRestore: () => {
                playerCoins = SAVE.coins;
                playerGems = SAVE.gems;
                playerEnergy = SAVE.energy;
                refreshLevelSelect();
                updateCompanionAvatar();
                updateUIStats();
                loadLevel(SAVE.level || 1, { restoreState: true });
            },
            onResetAll: () => {
                resetSave();
                if (typeof ONBOARDING !== 'undefined') {
                    ONBOARDING.clearSpotlight();
                    ONBOARDING.clearSoftPointer();
                    ONBOARDING.ensureState();
                }
                playerCoins = SAVE.coins;
                playerGems = SAVE.gems;
                playerEnergy = SAVE.energy;
                refreshLevelSelect();
                loadLevel(1, { forceReset: true });
                updateStorageUI();
                updateBookBadge();
                updateDailyPassUI();
                updateStarChestUI();
                if (typeof ONBOARDING !== 'undefined') {
                    ONBOARDING.applyVisibility();
                }
                if (typeof window.HONEY_MINIGAME !== 'undefined' && typeof window.HONEY_MINIGAME.updateHUD === 'function') {
                    window.HONEY_MINIGAME.updateHUD();
                }
                if (typeof setDevToolEnabled === 'function') {
                    setDevToolEnabled(false);
                } else if (typeof updateDevToolVisibility === 'function') {
                    updateDevToolVisibility();
                }
                showToast('Đã đặt lại dữ liệu ban đầu!');
            }
        });
        };
    }

    if (btnSell) {
        var onSellBtnClick = function (e) {
            if (e) {
                e.stopPropagation();
                e.preventDefault();
            }
            if (btnSell.classList.contains('disabled')) return;
            if (btnSell.classList.contains('is-undo-mode')) {
                undoLastSoldItem();
                return;
            }
            if (selectedIndex === null) return;
            sellItemAtIndex(selectedIndex);
        };
        btnSell.onclick = onSellBtnClick;
        btnSell.addEventListener('pointerdown', function (e) {
            e.stopPropagation();
        });
    }

    var btnMyCamp = document.getElementById('btn-my-camp');
    if (btnMyCamp) {
        btnMyCamp.onclick = () => {
            if (typeof openMyCamp === 'function') openMyCamp();
        };
    }

    var btnPowerBoost = document.getElementById('btn-power-boost');
    if (btnPowerBoost) {
        btnPowerBoost.onclick = function (e) {
            if (e) e.stopPropagation();
            togglePowerBoost();
        };
    }
    var btnStorage = document.getElementById('btn-storage');
    if (btnStorage) {
        btnStorage.onclick = function (e) {
            if (e) e.stopPropagation();
            openStorageModal();
        };
    }
    var btnDailyPass = document.getElementById('btn-daily-pass');
    if (btnDailyPass) {
        btnDailyPass.onclick = function (e) {
            if (e) e.stopPropagation();
            if (document.getElementById('modal-overlay')) return;
            if (typeof openDailyPassModal === 'function') openDailyPassModal();
        };
    }
    var btnChainInfo = document.getElementById('btn-item-chain-info');
    if (btnChainInfo) {
        btnChainInfo.addEventListener('pointerdown', function (e) {
            e.stopPropagation();
        });
        btnChainInfo.onclick = function (e) {
            if (e) e.stopPropagation();
            if (document.getElementById('modal-overlay')) return;
            var targetId = btnChainInfo.dataset.itemId || (selectedIndex !== null && boardData[selectedIndex] && boardData[selectedIndex].id);
            if (!targetId) return;
            if (typeof playSound === 'function') playSound('tap');
            if (typeof openItemChainInfoModal === 'function') {
                openItemChainInfoModal(targetId);
            } else if (typeof openDiscoveryBook === 'function') {
                openDiscoveryBook(targetId, { fromBoardInfo: true });
            }
        };
    }
    updatePowerBoostUI();
    updateStorageUI();
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.applyVisibility === 'function') {
        ONBOARDING.applyVisibility();
    }
    // Mở Trại của tôi làm màn chơi chính ngay khi vào game
    if (typeof openMyCamp === 'function') {
        openMyCamp({ isInitialBoot: true, silent: true });
    }
    // Đồng bộ lại tọa độ lớp tối Spotlight & bàn tay sau khi bố cục & splash ổn định (chỉ chạy khi đang ở bàn chơi)
    setTimeout(function () {
        var campEl = document.getElementById('my-camp-screen');
        if ((!campEl || campEl.style.display === 'none') && typeof ONBOARDING !== 'undefined' && ONBOARDING.isLv1TutorialActive && ONBOARDING.isLv1TutorialActive()) {
            scheduleHint();
        }
    }, 300);
    setTimeout(function () {
        var campEl = document.getElementById('my-camp-screen');
        if ((!campEl || campEl.style.display === 'none') && typeof ONBOARDING !== 'undefined' && ONBOARDING.isLv1TutorialActive && ONBOARDING.isLv1TutorialActive()) {
            scheduleHint();
        }
    }, 1100);
    var btnMyCampLevelChest = document.getElementById('btn-mycamp-level-chest');
    if (btnMyCampLevelChest) {
        btnMyCampLevelChest.onclick = function (e) {
            if (e) e.stopPropagation();
            claimNextLevelChestFromHome(btnMyCampLevelChest);
        };
    }
    updateStarChestUI();
    updateBookBadge();
    updateDailyPassUI();
    setInterval(function () {
        updateDailyPassUI();
        updateMyCampNotifyBadge();
    }, 30000);

    if (npcAvatarBtn) {
        npcAvatarBtn.onclick = () => {
            showIdleHint(true);
        };
    }
    if (npcSpeechBubble) {
        npcSpeechBubble.onclick = () => {
            var dlg = (typeof LEVEL_STORY_DIALOGUES !== 'undefined') ? LEVEL_STORY_DIALOGUES[currentLevel] : null;
            var texts = dlg && Array.isArray(dlg.texts) ? dlg.texts : [];
            if (texts.length > 1 && storyStepIndex < texts.length - 1) {
                advanceStoryStep();
                return;
            }
            hideNpcBubble();
            clearTutorialHand();
        };
    }

    // Theo dõi tương tác màn hình để reset bộ đếm 10 giây không tương tác
    function onUserScreenActivity(e) {
        if (hintTimer) clearTimeout(hintTimer);
        if (!levelWon && !document.getElementById('modal-overlay')) {
            hintTimer = setTimeout(function () {
                showIdleHint(false);
            }, HINT_DELAY_MS);
        }
        if (e && e.target && e.target.closest) {
            var isSpeechTrigger = e.target.closest('.pet-group-avatar-wrap') ||
                e.target.closest('#npc-avatar-btn') ||
                e.target.closest('.tray-item-slot') ||
                e.target.closest('#grid-board .cell') ||
                e.target.closest('#npc-speech-bubble');
            if (!isSpeechTrigger) {
                hideNpcBubble();
            }
        }
    }
    document.addEventListener('pointerdown', onUserScreenActivity, true);
    document.addEventListener('keydown', onUserScreenActivity, true);

    var startLv = Math.max(SAVE.level || 1, 1);
    getLevelConfig(startLv);
    loadLevel(startLv, { restoreState: true });
    applyElapsedEnergyRegen(false);

    // Bắt tương tác đầu tiên của người chơi để kích hoạt BGM nhẹ nhàng (tuân thủ autoplay policy)
    function onFirstUserGesture() {
        initAudio();
        updateBgmPlayback();
        document.removeEventListener('pointerdown', onFirstUserGesture, true);
        document.removeEventListener('keydown', onFirstUserGesture, true);
    }
    document.addEventListener('pointerdown', onFirstUserGesture, true);
    document.addEventListener('keydown', onFirstUserGesture, true);

    // Tự động lưu nguyên trạng bàn cờ đang chơi khi thoát hoặc đổi tab
    window.addEventListener('beforeunload', persistCurrentBoardState);
    window.addEventListener('pagehide', persistCurrentBoardState);

    window.loadLevel = loadLevel;
    window.persistCurrentBoardState = persistCurrentBoardState;
    window.executeMoveAndEffects = executeMoveAndEffects;
    window.sellItemAtIndex = sellItemAtIndex;
    window.updateOrderActionTutorials = updateOrderActionTutorials;
    window.checkAndShowTentLv4Hint = checkAndShowTentLv4Hint;
    window.placePendingGeneratorOnBoard = placePendingGeneratorOnBoard;
    window.handleGeneratorClick = handleGeneratorClick;
    window.deliverPetOrderGroup = deliverPetOrderGroup;
    window.renderOrders = renderOrders;
    window.renderBoard = renderBoard;
    window.findOrderMatch = findOrderMatch;

    if (typeof enhanceAll3sButtons === 'function') {
        enhanceAll3sButtons(document.body);
    }

    // Hiển thị gò cỏ và đám mây sau cùng khi bàn cờ và thú cưng đã sẵn sàng
    revealNpcStageBg();
    requestAnimationFrame(syncBoardFooterWidth);
}

// ==========================================
// TẢI VÀ HIỆN ẢNH NỀN NPC (npc_bg.webp) SAU CÙNG
// Tránh hiện tượng ảnh gò cỏ xuất hiện trước lơ lửng khi bàn chơi chưa render xong
// ==========================================
function revealNpcStageBg() {
    var cloudWrap = document.getElementById('npc-stage-cloud');
    if (cloudWrap) {
        var cloudImg = cloudWrap.querySelector('.npc-stage-cloud-img');
        if (cloudImg) {
            var cSrc = cloudImg.getAttribute('data-src') || 'assets/images_webp/background/may1.webp';
            if (!cloudImg.src || cloudImg.src.indexOf('may1.webp') === -1) {
                cloudImg.src = cSrc;
            }
        }
    }

    // Đợi một nhịp ngắn sau khi bàn cờ 7x9 và thú cưng đã render xong rồi mới fade-in mượt mà
    requestAnimationFrame(function () {
        setTimeout(function () {
            if (cloudWrap) cloudWrap.classList.add('is-ready');
        }, 150);
    });
}

// ==========================================
// CHẾ ĐỘ ×2 NĂNG LƯỢNG (POWER BOOST) & RƯƠNG SAO (STAR CHEST)
// ==========================================
function getPowerBoostMultiplier() {
    return 1;
}

function updatePowerBoostUI() {
    var btn = document.getElementById('btn-power-boost');
    var lbl = document.getElementById('power-boost-label');
    if (!btn || !lbl) return;
    var isBoost = (getPowerBoostMultiplier() === 2);
    btn.classList.toggle('is-active', isBoost);
    lbl.textContent = isBoost ? 'X2' : 'X1';
}

function togglePowerBoost() {
    if (typeof SAVE === 'undefined' || !SAVE) return;
    SAVE.powerBoost = (SAVE.powerBoost === 2) ? 1 : 2;
    updatePowerBoostUI();
    playSound('click');
    if (typeof saveGame === 'function') saveGame();
    if (typeof showToast === 'function') {
        showToast(SAVE.powerBoost === 2
            ? '⚡ Đã bật chế độ ×2: Tốn 2⚡ mỗi lần chạm để rớt đồ +1 cấp!'
            : '⚡ Đã chuyển về chế độ ×1 bình thường.', 2400);
    }
}

// Đồng bộ hiển thị Rương Thưởng Cấp Độ ở góc trên phải màn hình Home (#my-camp-screen)
function updateStarChestUI() {
    var chestBtn = document.getElementById('btn-mycamp-level-chest');
    var chestBadge = document.getElementById('mycamp-level-chest-badge');
    if (chestBtn) {
        var pLv = Math.max(1, parseInt((typeof SAVE !== 'undefined' && SAVE && SAVE.playerLevel) || 1, 10));
        var unclaimed = getUnclaimedLevelChests(pLv);
        if (unclaimed.length > 0) {
            chestBtn.classList.add('is-ready');
            chestBtn.title = 'Mở rương thưởng Cấp ' + unclaimed[0];
            if (chestBadge) {
                chestBadge.textContent = unclaimed.length > 99 ? '99+' : String(unclaimed.length);
                chestBadge.style.display = 'inline-flex';
            }
        } else {
            chestBtn.classList.remove('is-ready');
            chestBtn.title = 'Lên Lv.' + (pLv + 1) + ' để mở rương thưởng tiếp theo';
            if (chestBadge) {
                chestBadge.style.display = 'none';
            }
        }
    }
    if (typeof updateMyCampNotifyBadge === 'function') {
        updateMyCampNotifyBadge();
    }
}

function claimNextLevelChestFromHome(btnEl) {
    if (document.getElementById('star-chest-opening-overlay') || document.getElementById('modal-overlay')) return;
    var pLv = Math.max(1, parseInt((typeof SAVE !== 'undefined' && SAVE && SAVE.playerLevel) || 1, 10));
    var unclaimed = getUnclaimedLevelChests(pLv);
    if (unclaimed.length === 0) {
        if (typeof playSound === 'function') playSound('tap');
        if (btnEl) {
            btnEl.classList.remove('is-empty-tap');
            void btnEl.offsetWidth;
            btnEl.classList.add('is-empty-tap');
            var oldTip = btnEl.querySelector('.mycamp-chest-empty-tip');
            if (oldTip) oldTip.remove();
            var tip = document.createElement('div');
            tip.className = 'mycamp-chest-empty-tip';
            tip.textContent = 'Đạt Lv.' + (pLv + 1) + ' để mở!';
            btnEl.appendChild(tip);
            setTimeout(function () {
                if (tip && tip.parentNode) tip.parentNode.removeChild(tip);
            }, 1500);
        }
        return;
    }

    var eCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy : {};
    var lvUpEnergy = (typeof eCfg.levelUpEnergy === 'number') ? eCfg.levelUpEnergy : 30;
    var lvCoinsBase = eCfg.levelUpCoinsBase || 5;
    var lvCoinsStep = eCfg.levelUpCoinsPerLevel || 2;
    var lvGemsNormal = eCfg.levelUpGems || 2;
    var lvGemsMilestone = eCfg.levelUpGemsMilestone || 5;

    // Luôn mở tuần tự từ mốc rương thấp nhất chưa nhận (ví dụ ở Lv.4 mở lần lượt Lv.2 -> Lv.3 -> Lv.4)
    var claimLv = unclaimed[0];
    var rwEnergy = lvUpEnergy;
    var rwCoins = lvCoinsBase + (claimLv * lvCoinsStep);
    var rwGems = (claimLv % 5 === 0) ? lvGemsMilestone : lvGemsNormal;

    var nextExpNeeded = (typeof getExpRequiredForLevel === 'function')
        ? getExpRequiredForLevel(pLv)
        : 195;

    openLevelChestRewardOverlay(claimLv, rwEnergy, rwCoins, rwGems, nextExpNeeded, function (shouldOpenNext) {
        updateUIStats();
        updatePlayerAvatarHUD();
        updateStarChestUI();
        if (shouldOpenNext) {
            var curLv = Math.max(1, parseInt((typeof SAVE !== 'undefined' && SAVE && SAVE.playerLevel) || 1, 10));
            if (getUnclaimedLevelChests(curLv).length > 0) {
                setTimeout(function () {
                    claimNextLevelChestFromHome(btnEl);
                }, 120);
            }
        }
    });
}

function openLevelChestRewardOverlay(claimLv, energyRw, coinRw, gemRw, nextExpNeeded, onCloseCallback) {
    if (document.getElementById('star-chest-opening-overlay')) return;
    playSound('click');

    var chestFrames = [
        'assets/images_webp/ui/icon_ruong_anim0.webp?v=12.58',
        'assets/images_webp/ui/icon_ruong_anim1.webp?v=12.58',
        'assets/images_webp/ui/icon_ruong_anim2.webp?v=12.58',
        'assets/images_webp/ui/icon_ruong_anim3.webp?v=12.58',
        'assets/images_webp/ui/icon_ruong_anim4.webp?v=12.58',
        'assets/images_webp/ui/icon_ruong_anim5.webp?v=12.58'
    ];
    chestFrames.forEach(function (src) {
        var pre = new Image();
        pre.src = src;
    });

    var pLvNow = Math.max(1, parseInt((typeof SAVE !== 'undefined' && SAVE && SAVE.playerLevel) || 1, 10));
    var totalUnclaimedNow = getUnclaimedLevelChests(pLvNow).length;
    var expLabel = (typeof nextExpNeeded === 'number' && nextExpNeeded > 0)
        ? nextExpNeeded.toLocaleString('vi-VN')
        : '0';
    var nextLineHtml = (totalUnclaimedNow > 1)
        ? ('<span>Đang mở rương Level ' + claimLv + ' • Còn ' + (totalUnclaimedNow - 1) + ' rương chờ mở</span>')
        : ('<span>Mốc nhận thưởng tiếp theo ' + expLabel + 'xp</span>');

    var overlay = document.createElement('div');
    overlay.id = 'star-chest-opening-overlay';
    overlay.className = 'star-chest-opening-overlay';
    overlay.innerHTML =
        '<div class="star-chest-opening-backdrop"></div>' +
        '<div class="star-chest-opening-stage">' +
            '<img src="assets/images_webp/ui/level_up.webp" class="star-chest-title-img" alt="Level Up!">' +
            '<div class="star-chest-progress-line">' +
                '<span>Level ' + claimLv + '</span>' +
            '</div>' +
            '<div class="star-chest-card" id="star-chest-card">' +
                '<div class="star-chest-rewards-row is-visible" id="star-chest-rewards-row">' +
                    '<div class="star-chest-rw-inline" id="star-chest-rw-0"><span class="rw-plus">+' + energyRw + '</span><img src="assets/images_webp/ui/icon_nangluong.webp" alt="Năng lượng"></div>' +
                    '<div class="star-chest-rw-inline" id="star-chest-rw-1"><span class="rw-plus">+' + coinRw.toLocaleString('vi-VN') + '</span><img src="assets/images_webp/ui/icon_glod.webp" alt="Vàng"></div>' +
                    '<div class="star-chest-rw-inline" id="star-chest-rw-2"><span class="rw-plus">+' + gemRw + '</span><img src="assets/images_webp/ui/icon_ruby.webp" alt="Kim Cương"></div>' +
                '</div>' +
                '<div class="star-chest-hero-wrap">' +
                    '<div class="star-chest-glow-ring" id="star-chest-glow-ring"></div>' +
                    '<div class="star-chest-shockwave" id="star-chest-shockwave" aria-hidden="true"></div>' +
                    '<canvas id="star-chest-fx-canvas" class="star-chest-fx-canvas" width="320" height="320" aria-hidden="true"></canvas>' +
                    '<img id="star-chest-hero-img" class="star-chest-hero-img is-bouncing" src="' + chestFrames[0] + '" alt="Rương Tăng Cấp">' +
                '</div>' +
                '<div class="star-chest-next-line" id="star-chest-next-line">' +
                    nextLineHtml +
                '</div>' +
            '</div>' +
            '<div class="star-chest-tap-hint is-visible" id="star-chest-tap-hint">Chạm vào rương để mở quà!</div>' +
        '</div>';
    document.body.appendChild(overlay);

    var heroImg = overlay.querySelector('#star-chest-hero-img');
    var glowRing = overlay.querySelector('#star-chest-glow-ring');
    var shockwave = overlay.querySelector('#star-chest-shockwave');
    var fxCanvas = overlay.querySelector('#star-chest-fx-canvas');
    var fxCtx = fxCanvas ? fxCanvas.getContext('2d') : null;
    var tapHint = overlay.querySelector('#star-chest-tap-hint');
    var rwItems = [
        overlay.querySelector('#star-chest-rw-0'),
        overlay.querySelector('#star-chest-rw-1'),
        overlay.querySelector('#star-chest-rw-2')
    ];

    var openStep = 0; // 0: chưa mở (đang rung rinh), 1..3: đã mở từng món quà
    var tapLocked = false;
    var canBackdropClose = false;
    var activeParticles = [];
    var fxAnimId = null;

    var draw4PointStar = function (ctx, x, y, r, rot, color, alpha) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = color;
        ctx.beginPath();
        for (var i = 0; i < 8; i++) {
            var rad = (i % 2 === 0) ? r : r * 0.36;
            var a = (i * Math.PI) / 4;
            if (i === 0) ctx.moveTo(Math.cos(a) * rad, Math.sin(a) * rad);
            else ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    };

    var tickChestParticles = function () {
        if (!fxCtx || !fxCanvas || !document.body.contains(overlay)) {
            fxAnimId = null;
            return;
        }
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
        fxCtx.save();
        fxCtx.globalCompositeOperation = 'lighter';

        for (var i = activeParticles.length - 1; i >= 0; i--) {
            var p = activeParticles[i];
            p.life += 1;
            if (p.life >= p.maxLife) {
                activeParticles.splice(i, 1);
                continue;
            }
            p.vx *= p.drag;
            p.vy = p.vy * p.drag + p.gravity;
            p.x += p.vx;
            p.y += p.vy;
            p.rot += p.vRot;

            var t = p.life / p.maxLife;
            var alpha = t < 0.15 ? (t / 0.15) : Math.max(0, 1 - Math.pow((t - 0.15) / 0.85, 1.6));
            var scale = 1 - t * 0.45;

            if (p.kind === 'star') {
                draw4PointStar(fxCtx, p.x, p.y, p.size * scale, p.rot, p.color, alpha);
            } else if (p.kind === 'ribbon') {
                fxCtx.save();
                fxCtx.translate(p.x, p.y);
                fxCtx.rotate(p.rot);
                fxCtx.scale(Math.cos(p.life * 0.25), 1);
                fxCtx.globalAlpha = alpha * 0.95;
                fxCtx.fillStyle = p.color;
                fxCtx.fillRect(-p.size * 0.65, -p.size * 0.28, p.size * 1.3, p.size * 0.56);
                fxCtx.restore();
            } else {
                fxCtx.save();
                fxCtx.globalAlpha = alpha * 0.9;
                fxCtx.fillStyle = p.color;
                fxCtx.beginPath();
                fxCtx.arc(p.x, p.y, Math.max(1, p.size * 0.45 * scale), 0, Math.PI * 2);
                fxCtx.fill();
                fxCtx.restore();
            }
        }

        fxCtx.restore();
        if (activeParticles.length > 0) {
            fxAnimId = requestAnimationFrame(tickChestParticles);
        } else {
            fxAnimId = null;
        }
    };

    var spawnChestSparkleBurst = function (count) {
        if (!fxCtx || !fxCanvas) return;
        var total = count || 28;
        var cx = fxCanvas.width * 0.5;
        var cy = fxCanvas.height * 0.48;
        var colors = ['#ffe082', '#ffd54f', '#fff59d', '#ff8a65', '#80deea', '#f48fb1', '#ffffff'];
        var kinds = ['star', 'star', 'ribbon', 'orb'];

        for (var i = 0; i < total; i++) {
            var angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.65;
            var speed = 3.2 + Math.random() * 5.8;
            activeParticles.push({
                x: cx + (Math.random() - 0.5) * 26,
                y: cy + (Math.random() - 0.5) * 18,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed - 1.4,
                gravity: 0.14 + Math.random() * 0.08,
                drag: 0.965,
                size: 6 + Math.random() * 7,
                rot: Math.random() * Math.PI * 2,
                vRot: (Math.random() - 0.5) * 0.24,
                color: colors[i % colors.length],
                kind: kinds[i % kinds.length],
                life: 0,
                maxLife: 34 + Math.floor(Math.random() * 24)
            });
        }

        if (shockwave) {
            shockwave.classList.remove('is-active');
            void shockwave.offsetWidth;
            shockwave.classList.add('is-active');
        }

        if (!fxAnimId) {
            fxAnimId = requestAnimationFrame(tickChestParticles);
        }
    };

    var closeChestOverlay = function (shouldOpenNext) {
        if (fxAnimId) {
            cancelAnimationFrame(fxAnimId);
            fxAnimId = null;
        }
        if (overlay && overlay.parentNode) overlay.remove();
        updateStarChestUI();
        if (typeof onCloseCallback === 'function') onCloseCallback(!!shouldOpenNext);
    };

    var rewardCredited = false;
    var creditCurrentChestRewards = function () {
        if (rewardCredited) return;
        rewardCredited = true;
        if (!SAVE.claimedLevelChests || typeof SAVE.claimedLevelChests !== 'object') {
            SAVE.claimedLevelChests = {};
        }
        if (!SAVE.claimedLevelChests[claimLv]) {
            SAVE.claimedLevelChests[claimLv] = true;
            playerEnergy = Math.min(getEnergyOverflowCap(), playerEnergy + energyRw);
            playerCoins += coinRw;
            playerGems += gemRw;
            SAVE.energy = playerEnergy;
            SAVE.coins = playerCoins;
            SAVE.gems = playerGems;
            saveGame();
        }
        updateUIStats();
        updatePlayerAvatarHUD();
        updateStarChestUI();
    };

    var runChestOpenFrames = function (stepNum, isFinal) {
        if (!document.body.contains(overlay) || !heroImg) return;
        heroImg.classList.remove('is-bouncing', 'is-opened', 'is-step-pop');
        heroImg.src = chestFrames[0];
        void heroImg.offsetWidth;
        heroImg.classList.add('is-step-pop');

        setTimeout(function () {
            if (!document.body.contains(overlay) || !heroImg) return;
            heroImg.src = chestFrames[1];
        }, 45);

        setTimeout(function () {
            if (!document.body.contains(overlay) || !heroImg) return;
            heroImg.src = chestFrames[2];
        }, 90);

        setTimeout(function () {
            if (!document.body.contains(overlay) || !heroImg) return;
            heroImg.src = chestFrames[3];
        }, 135);

        setTimeout(function () {
            if (!document.body.contains(overlay) || !heroImg) return;
            heroImg.src = chestFrames[4];
        }, 180);

        setTimeout(function () {
            if (!document.body.contains(overlay) || !heroImg) return;
            heroImg.src = chestFrames[5];
            heroImg.classList.remove('is-step-pop');
            heroImg.classList.add('is-opened');

            var rwEl = rwItems[stepNum - 1];
            if (rwEl) rwEl.classList.add('is-revealed');

            if (stepNum === 1) {
                playSound('bonus');
                spawnChestSparkleBurst(26);
                if (typeof spawnFlyingCurrency === 'function') {
                    spawnFlyingCurrency(heroImg, 'energy', energyRw);
                }
                if (tapHint) tapHint.textContent = 'Chạm vào rương để nhận quà tiếp (1/3)';
            } else if (stepNum === 2) {
                playSound('bonus');
                spawnChestSparkleBurst(32);
                if (typeof spawnFlyingCurrency === 'function') {
                    spawnFlyingCurrency(heroImg, 'gold', coinRw);
                }
                if (tapHint) tapHint.textContent = 'Chạm vào rương để nhận quà cuối (2/3)';
            } else if (stepNum === 3) {
                if (glowRing) glowRing.classList.add('is-burst');
                playSound('win');
                spawnChestSparkleBurst(46);
                creditCurrentChestRewards();
                if (typeof spawnFlyingCurrency === 'function') {
                    spawnFlyingCurrency(heroImg, 'ruby', gemRw);
                }
                var curPLv = Math.max(1, parseInt((typeof SAVE !== 'undefined' && SAVE && SAVE.playerLevel) || 1, 10));
                var remChests = getUnclaimedLevelChests(curPLv);
                var nextLineEl = overlay.querySelector('#star-chest-next-line');
                if (remChests.length > 0) {
                    if (nextLineEl) {
                        nextLineEl.innerHTML = '<span>Còn ' + remChests.length + ' rương thưởng chưa mở (Tiếp theo: Level ' + remChests[0] + ')</span>';
                    }
                    if (tapHint) {
                        tapHint.textContent = 'Chạm bất kỳ đâu để mở tiếp Rương Level ' + remChests[0] + '!';
                    }
                } else {
                    if (tapHint) {
                        tapHint.textContent = 'Đã nhận đủ quà! Chạm bất kỳ đâu để đóng';
                    }
                }
                setTimeout(function () {
                    if (document.body.contains(overlay)) canBackdropClose = true;
                }, 320);
            }

            tapLocked = false;
        }, 225);
    };

    var playChest4FrameSequence = function (stepNum, isFinal) {
        if (!heroImg) return;
        if (stepNum === 1) {
            runChestOpenFrames(stepNum, isFinal);
            return;
        }
        // Từ lần chạm thứ 2 trở đi: diễn ngược từ frame mở (5 -> 4 -> 3 -> 2 -> 1 -> 0) để đóng rương mượt rồi mở bung lại
        heroImg.classList.remove('is-bouncing', 'is-opened', 'is-step-pop');
        heroImg.src = chestFrames[5];
        setTimeout(function () {
            if (!document.body.contains(overlay) || !heroImg) return;
            heroImg.src = chestFrames[4];
        }, 34);
        setTimeout(function () {
            if (!document.body.contains(overlay) || !heroImg) return;
            heroImg.src = chestFrames[3];
        }, 68);
        setTimeout(function () {
            if (!document.body.contains(overlay) || !heroImg) return;
            heroImg.src = chestFrames[2];
        }, 102);
        setTimeout(function () {
            if (!document.body.contains(overlay) || !heroImg) return;
            heroImg.src = chestFrames[1];
        }, 136);
        setTimeout(function () {
            if (!document.body.contains(overlay) || !heroImg) return;
            runChestOpenFrames(stepNum, isFinal);
        }, 170);
    };

    var cardEl = overlay.querySelector('#star-chest-card');
    var handleChestTap = function (e) {
        if (e) {
            e.stopPropagation();
            e.preventDefault();
        }
        if (!document.body.contains(overlay) || tapLocked) return;

        if (openStep >= 3) {
            if (canBackdropClose) {
                var curLvCheck = Math.max(1, parseInt((typeof SAVE !== 'undefined' && SAVE && SAVE.playerLevel) || 1, 10));
                var hasMoreChests = getUnclaimedLevelChests(curLvCheck).length > 0;
                closeChestOverlay(hasMoreChests);
            }
            return;
        }

        tapLocked = true;
        openStep++;
        playChest4FrameSequence(openStep, openStep >= 3);
    };

    overlay.addEventListener('click', handleChestTap);
}

// ==========================================
// CHUỖI VÀNG / NĂNG LƯỢNG TRÊN BÀN, BONG BÓNG GHÉP ĐỒ & KHO LƯU TRỮ TẠM
// ==========================================
function collectBoardCurrencyAtIndex(idx) {
    var item = boardData[idx];
    if (!item || !item.id || typeof getBoardCurrencyInfo !== 'function') return;
    var info = getBoardCurrencyInfo(item.id);
    if (!info) return;

    var cellEl = boardElement && boardElement.children[idx];
    if (info.type === 'coin') {
        playerCoins += info.value;
        SAVE.coins = playerCoins;
        if (cellEl) {
            spawnFlyingCurrency(cellEl, 'gold', info.value);
            triggerParticleBurst(cellEl, ['#ffd700', '#ffeb3b', '#ffffff']);
            showFloatingBadge(cellEl, '+' + info.value + ' 🪙', '#2e7d32');
        }
    } else {
        playerEnergy = Math.min(getEnergyOverflowCap(), playerEnergy + info.value);
        SAVE.energy = playerEnergy;
        if (cellEl) {
            spawnFlyingCurrency(cellEl, 'energy', info.value);
            triggerParticleBurst(cellEl, ['#fff700', '#ff9800', '#ffffff']);
            showFloatingBadge(cellEl, '+' + info.value + ' ⚡', '#e65100');
        }
    }

    playSound('bonus');
    boardData[idx] = makeEmptyCell();
    if (selectedIndex === idx) {
        selectedIndex = null;
        updateSellButton(null);
    }
    persistCurrentBoardState();
    updateUIStats();
    renderBoard();
}

function tickBoardBubbles() {
    if (!Array.isArray(boardData) || !boardElement) return;
    var now = Date.now();
    var anyExpired = false;
    for (var i = 0; i < boardData.length; i++) {
        var c = boardData[i];
        if (!c || !c.isBubble) continue;
        var remMs = (c.bubbleExpiresAt || 0) - now;
        if (remMs <= 0) {
            // BUBBLE FARMING CHUẨN MERGE-2: Khi bong bóng hết giờ tự hóa thành đồng Xu trên bàn để gộp lên Xu Lv.5!
            var bLv = (typeof itemLv === 'function') ? itemLv(c.id) : 4;
            var coinDropId = (bLv >= 8) ? 'board_coin_lv3' : ((bLv >= 6) ? 'board_coin_lv2' : 'board_coin_lv1');
            boardData[i] = { id: coinDropId, isRock: false, isLocked: false };
            anyExpired = true;
            if (boardElement.children[i]) {
                triggerParticleBurst(boardElement.children[i], ['#ffd54f', '#ffca28', '#b3e5fc', '#ffffff']);
                showFloatingBadge(boardElement.children[i], '🫧 Hóa thành Xu!', '#f57f17');
            }
        }
    }
    if (anyExpired) {
        persistCurrentBoardState();
        renderBoard();
    }
}

function openBubbleModal(idx) {
    var cell = boardData[idx];
    if (!cell || !cell.isBubble || !cell.id) return;
    var itemId = cell.id;
    var lv = itemLv(itemId);
    var name = (typeof getItemDisplayName === 'function') ? getItemDisplayName(itemId) : itemId;
    var imgPath = getItemImagePath(itemId);
    // Giá Kim Cương cân đối theo năng lượng thực tế (EV máy phát tăng ở cấp cao, 1💎 = 10⚡)
    var bubbleGemTable = { 4: 2, 5: 3, 6: 5, 7: 7, 8: 10, 9: 14 };
    var gemCost = bubbleGemTable[lv] || Math.max(2, Math.round(lv * 1.5));
    var bubbleAdsLeft = (typeof getAdsLeft === 'function') ? getAdsLeft('bubble') : 5;
    var canWatchAd = (lv <= 7 && bubbleAdsLeft > 0 && typeof simulateWatchAd === 'function');
    var secLeft = Math.max(1, Math.ceil(((cell.bubbleExpiresAt || Date.now()) - Date.now()) / 1000));

    var adBtnHtml = (lv <= 7 && typeof simulateWatchAd === 'function')
        ? '<button class="modal-btn ' + (canWatchAd ? 'primary' : 'disabled-btn') + ' kw-wide-action-btn" id="btn-bubble-ad"' + (canWatchAd ? '' : ' disabled') + '>Xem Ads Mở Ngay (' + bubbleAdsLeft + ' lượt)</button>'
        : '';

    var rubyIconHtml = '<img class="inline-ui-icon" src="assets/images_webp/ui/icon_ruby.webp" alt="Kim cương">';

    var html = '<div class="kw-modal-shell">' +
        '<div class="kw-card-panel bubble-kem-card">' +
            '<div class="bubble-timer-pill" id="bubble-live-timer">Tự tan sau: <b>' + secLeft + 's</b></div>' +
            '<div class="bubble-modal-preview-wrap">' +
                '<img src="' + imgPath + '" class="bubble-modal-inner-item" alt="">' +
                '<img src="assets/images_webp/items/icon_bongbong.webp" class="bubble-modal-outer-shell" alt="">' +
            '</div>' +
            '<div class="bubble-item-title">' + name + ' <span class="bubble-lv-chip">Lv.' + lv + '</span></div>' +
            '<div class="bubble-item-sub">Mở ngay để lấy vật phẩm, hoặc chờ hết giờ để bong bóng tự hóa thành <b>Xu Vàng</b> trên bàn!</div>' +
            '<div class="bubble-action-stack">' +
                adBtnHtml +
                '<button class="modal-btn gem-btn kw-wide-action-btn" id="btn-bubble-gem">Mở Bằng ' + gemCost + ' ' + rubyIconHtml + '</button>' +
                '<button class="kw-subtle-link-btn" id="btn-bubble-pop" type="button">Chọc vỡ nhận Xu Lv.1 ngay</button>' +
            '</div>' +
        '</div>' +
    '</div>';

    var overlay = createModal(html, 'bubble-modal-box kem-wood-modal', 'BONG BÓNG MAY MẮN');

    var bubbleTimerId = setInterval(function () {
        if (!document.body.contains(overlay)) {
            clearInterval(bubbleTimerId);
            return;
        }
        var curCell = boardData[idx];
        if (!curCell || !curCell.isBubble) {
            clearInterval(bubbleTimerId);
            closeModal();
            return;
        }
        var rem = Math.max(0, Math.ceil(((curCell.bubbleExpiresAt || Date.now()) - Date.now()) / 1000));
        var tEl = overlay.querySelector('#bubble-live-timer');
        if (tEl) {
            tEl.innerHTML = 'Tự tan sau: <b>' + rem + 's</b>';
        }
        if (rem <= 0) {
            clearInterval(bubbleTimerId);
            closeModal();
        }
    }, 500);

    var unlockBubble = function () {
        clearInterval(bubbleTimerId);
        if (!boardData[idx] || !boardData[idx].isBubble) return;
        boardData[idx].isBubble = false;
        delete boardData[idx].bubbleExpiresAt;
        playSound('win');
        persistCurrentBoardState();
        renderBoard();
        if (boardElement && boardElement.children[idx]) {
            triggerParticleBurst(boardElement.children[idx], ['#b3e5fc', '#ffd700', '#ffffff']);
        }
    };

    var adBtn = overlay.querySelector('#btn-bubble-ad');
    if (adBtn && canWatchAd) {
        adBtn.onclick = function () {
            clearInterval(bubbleTimerId);
            closeModal();
            simulateWatchAd('Mở Bong Bóng: ' + name, function () {
                if (typeof consumeAd === 'function') consumeAd('bubble');
                unlockBubble();
            });
        };
    }

    var gemBtn = overlay.querySelector('#btn-bubble-gem');
    if (gemBtn) {
        gemBtn.onclick = function () {
            if (playerGems < gemCost) {
                if (typeof showToast === 'function') showToast('Chưa đủ ' + gemCost + ' Kim Cương!');
                return;
            }
            playerGems -= gemCost;
            SAVE.gems = playerGems;
            clearInterval(bubbleTimerId);
            closeModal();
            unlockBubble();
            updateUIStats();
            if (typeof saveGame === 'function') saveGame();
        };
    }

    var popBtn = overlay.querySelector('#btn-bubble-pop');
    if (popBtn) {
        popBtn.onclick = function () {
            clearInterval(bubbleTimerId);
            closeModal();
            if (!boardData[idx] || !boardData[idx].isBubble) return;
            boardData[idx] = { id: 'board_coin_lv1', isRock: false, isLocked: false };
            playSound('bubble');
            if (boardElement && boardElement.children[idx]) {
                triggerParticleBurst(boardElement.children[idx], ['#ffd54f', '#81d4fa', '#ffffff']);
                showFloatingBadge(boardElement.children[idx], '🫧 +Xu Lv.1!', '#f57f17');
            }
            persistCurrentBoardState();
            renderBoard();
        };
    }

    var closeBubbleBtn = overlay.querySelector('#btn-bubble-close');
    if (closeBubbleBtn) {
        closeBubbleBtn.onclick = function () {
            clearInterval(bubbleTimerId);
            closeModal();
        };
    }
}

var CAMP_STORAGE_MAX_CAP = 12;

function getCampStorageCap() {
    var cfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.storage) ? GAME_CONFIG.storage : null;
    var defCap = (cfg && cfg.defaultCap) ? cfg.defaultCap : 4;
    var maxCap = (cfg && cfg.maxCap) ? cfg.maxCap : CAMP_STORAGE_MAX_CAP;
    var savedCap = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.campStorageCap === 'number')
        ? SAVE.campStorageCap
        : defCap;
    var usedLen = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.campStorage))
        ? SAVE.campStorage.length
        : 0;
    return Math.min(maxCap, Math.max(defCap, savedCap, usedLen));
}

function getStorageSlotUnlockSpec(slotNum) {
    var cfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.storage && GAME_CONFIG.storage.slotUnlocks)
        ? GAME_CONFIG.storage.slotUnlocks
        : null;
    if (cfg && cfg[slotNum]) return cfg[slotNum];
    var fallback = {
        5:  { type: 'coin', cost: 40 },
        6:  { type: 'coin', cost: 90 },
        7:  { type: 'ad',   adsRequired: 2 },
        8:  { type: 'ad',   adsRequired: 3 },
        9:  { type: 'gem',  cost: 15 },
        10: { type: 'gem',  cost: 25 },
        11: { type: 'gem',  cost: 35 },
        12: { type: 'gem',  cost: 50 }
    };
    return fallback[slotNum] || { type: 'gem', cost: 50 };
}

function canItemBeStashedToStorage(item) {
    if (!item || !item.id || item.isRock || item.isLocked || item.isBubble) {
        return { ok: false, reason: 'Không thể cất ô này vào Kho tạm!' };
    }
    if (typeof isBoardCurrencyItem === 'function' && isBoardCurrencyItem(item.id)) {
        return { ok: false, reason: 'Hãy bấm Thu để nhận vật phẩm tiền tệ này nhé!' };
    }
    if (GENERATORS[item.id]) {
        if (item.id === 'generator_cooler') {
            return { ok: false, reason: 'Xe Kéo Cắm Trại là máy phát chính trên bàn!' };
        }
        var activeGensOnBoard = 0;
        if (Array.isArray(boardData)) {
            boardData.forEach(function (c) {
                if (c && c.id && GENERATORS[c.id] && !c.isRock && !c.isLocked) {
                    activeGensOnBoard++;
                }
            });
        }
        if (activeGensOnBoard <= 1) {
            return { ok: false, reason: 'Cần giữ ít nhất 1 Máy phát trên bàn chơi!' };
        }
    }
    return { ok: true };
}

function updateStorageUI() {
    var lbl = document.getElementById('storage-count-label');
    if (!lbl) return;
    var cnt = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.campStorage)) ? SAVE.campStorage.length : 0;
    var cap = getCampStorageCap();
    lbl.textContent = cnt + '/' + cap;
    var stBtn = document.getElementById('btn-storage');
    if (stBtn) {
        stBtn.title = 'Kho Lưu Trữ Tạm (' + cnt + '/' + cap + ' ô): Kéo vật phẩm hoặc Máy phát phụ vào để cất tạm';
    }
}

function stashBoardItemToStorage(idx) {
    if (typeof SAVE === 'undefined' || !SAVE) return;
    if (!Array.isArray(SAVE.campStorage)) SAVE.campStorage = [];
    if (idx === null || idx === undefined || idx < 0 || idx >= TOTAL_CELLS) return;
    var item = boardData[idx];
    var check = canItemBeStashedToStorage(item);
    if (!check.ok) {
        if (typeof showToast === 'function') showToast(check.reason);
        return;
    }
    var cap = getCampStorageCap();
    if (SAVE.campStorage.length >= cap) {
        if (typeof showToast === 'function') {
            showToast(cap < CAMP_STORAGE_MAX_CAP
                ? ('Kho tạm đã đầy (' + cap + '/' + cap + ')! Mở Kho để mở thêm ô nhé!')
                : ('Kho tạm đã đầy tối đa (' + cap + '/' + cap + ')!'));
        }
        return;
    }
    var isGenItem = !!GENERATORS[item.id];
    var itemName = (typeof getItemCleanName === 'function') ? getItemCleanName(item.id) : item.id;
    if (isGenItem && typeof pauseGeneratorRestForStorage === 'function') {
        pauseGeneratorRestForStorage(item);
    }
    SAVE.campStorage.push(item.id);
    boardData[idx] = makeEmptyCell();
    selectedIndex = null;
    updateSellButton(null);
    playSound('spawn');
    syncPendingGeneratorDock();
    persistCurrentBoardState();
    updateStorageUI();
    renderBoard();
    if (typeof showToast === 'function') {
        showToast(isGenItem ? ('Đã cất ' + itemName + ' vào Kho tạm!') : ('Đã cất ' + itemName + ' vào Kho tạm!'));
    }
}

function openStorageModal() {
    if (typeof SAVE === 'undefined' || !SAVE) return;
    if (!Array.isArray(SAVE.campStorage)) SAVE.campStorage = [];
    if (!SAVE.campStorageAdProgress || typeof SAVE.campStorageAdProgress !== 'object') {
        SAVE.campStorageAdProgress = {};
    }

    var overlay = createModal(
        '<div class="kw-modal-shell" id="storage-modal-shell"></div>',
        'storage-modal-box kem-wood-modal',
        'KHO ĐỒ TẠM'
    );
    var shellEl = overlay.querySelector('#storage-modal-shell');

    function renderStorageModalBody() {
        if (!shellEl) return;
        var cap = getCampStorageCap();
        var maxCap = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.storage && GAME_CONFIG.storage.maxCap)
            ? GAME_CONFIG.storage.maxCap
            : CAMP_STORAGE_MAX_CAP;

        var slotsHtml = '';
        for (var i = 0; i < cap; i++) {
            var itId = SAVE.campStorage[i] || null;
            if (itId) {
                var itName = (typeof getItemCleanName === 'function') ? getItemCleanName(itId) : itId;
                var isGen = !!GENERATORS[itId];
                slotsHtml += '<button type="button" class="storage-slot-card is-filled' + (isGen ? ' is-gen-slot' : '') + '" data-sidx="' + i + '" title="Chạm để lấy ' + itName + ' ra bàn chơi">' +
                    '<img src="' + getItemImagePath(itId) + '" class="storage-slot-item-img" alt="' + itName + '">' +
                '</button>';
            } else {
                slotsHtml += '<div class="storage-slot-card is-empty" aria-label="Ô trống"></div>';
            }
        }

        if (cap < maxCap) {
            var nextSlotNum = cap + 1;
            var spec = getStorageSlotUnlockSpec(nextSlotNum);
            var pillHtml = '';
            if (spec.type === 'coin') {
                pillHtml = '<span class="storage-buy-pill">' + spec.cost.toLocaleString('vi-VN') + '<img src="assets/images_webp/ui/icon_glod.webp" alt="Vàng"></span>';
            } else if (spec.type === 'gem') {
                pillHtml = '<span class="storage-buy-pill">' + spec.cost + '<img src="assets/images_webp/ui/icon_ruby.webp" alt="Kim cương"></span>';
            } else {
                var watched = SAVE.campStorageAdProgress[nextSlotNum] || 0;
                pillHtml = '<span class="storage-buy-pill is-ad-pill">Ads ' + watched + '/' + spec.adsRequired + '</span>';
            }
            slotsHtml += '<button type="button" class="storage-slot-card is-next-unlock" data-unlock-slot="' + nextSlotNum + '" title="Mua thêm Ô số ' + nextSlotNum + '">' +
                '<span class="storage-buy-title">Mua</span>' +
                pillHtml +
            '</button>';
        }

        var selCheck = (selectedIndex !== null && boardData[selectedIndex])
            ? canItemBeStashedToStorage(boardData[selectedIndex])
            : { ok: false };
        var canStashSelected = selCheck.ok && SAVE.campStorage.length < cap;
        var stashBtnHtml = canStashSelected
            ? '<button class="modal-btn gem-btn" id="btn-stash-selected">Cất vào kho</button>'
            : '';

        shellEl.innerHTML =
            '<div class="kw-scroll-area storage-scroll-wrap">' +
                '<div class="storage-grid storage-grid-12">' + slotsHtml + '</div>' +
            '</div>' +
            (canStashSelected
                ? '<div class="modal-buttons dp-bottom-btn-row">' + stashBtnHtml + '</div>'
                : '');

        enhanceAll3sButtons(shellEl);

        // 1. Lấy vật phẩm / máy phát từ Kho ra lại bàn chơi
        shellEl.querySelectorAll('.storage-slot-card.is-filled').forEach(function (card) {
            card.onclick = function () {
                var sIdx = parseInt(card.dataset.sidx, 10);
                var itId = SAVE.campStorage[sIdx];
                if (!itId) return;
                var empties = (typeof getEmptyIndexes === 'function') ? getEmptyIndexes(boardData) : [];
                if (!empties.length) {
                    if (typeof showToast === 'function') showToast('Bàn cờ đang đầy, hãy dọn 1 ô trống trước nhé!');
                    return;
                }
                var targetIdx = empties[0];
                var cleanName = (typeof getItemCleanName === 'function') ? getItemCleanName(itId) : itId;
                var restoredCell = { id: itId, isRock: false, isLocked: false };
                if (GENERATORS[itId] && typeof resumeGeneratorRestFromStorage === 'function') {
                    resumeGeneratorRestFromStorage(itId, restoredCell);
                }
                boardData[targetIdx] = restoredCell;
                SAVE.campStorage.splice(sIdx, 1);
                playSound('spawn');
                closeModal();
                syncPendingGeneratorDock();
                persistCurrentBoardState();
                updateStorageUI();
                renderBoard();
                renderOrders();
                // Hào quang viền trắng tạm thời giúp nhận ra ngay vị trí món vừa lấy từ kho ra bàn
                if (boardElement && boardElement.children[targetIdx]) {
                    var glowEl = boardElement.children[targetIdx];
                    glowEl.classList.remove('storage-return-glow');
                    void glowEl.offsetWidth;
                    glowEl.classList.add('storage-return-glow');
                    setTimeout(function () { glowEl.classList.remove('storage-return-glow'); }, 1100);
                }
                if (typeof showToast === 'function') showToast('Đã lấy ' + cleanName + ' ra bàn chơi!');
            };
        });

        // 2. Mở khóa ô tiếp theo (bằng Vàng / Ads tích lũy / Kim cương)
        var nextBtn = shellEl.querySelector('[data-unlock-slot]');
        if (nextBtn) {
            nextBtn.onclick = function () {
                var slotNum = parseInt(nextBtn.getAttribute('data-unlock-slot'), 10);
                var spec = getStorageSlotUnlockSpec(slotNum);
                if (!spec) return;

                if (spec.type === 'coin') {
                    if (playerCoins < spec.cost) {
                        playSound('error');
                        showToast('Chưa đủ ' + spec.cost.toLocaleString('vi-VN') + ' Vàng để mở Ô ' + slotNum + '!');
                        return;
                    }
                    playerCoins -= spec.cost;
                    SAVE.coins = playerCoins;
                    SAVE.campStorageCap = slotNum;
                    playSound('win');
                    updateUIStats();
                    updateStorageUI();
                    saveGame();
                    showToast('Đã mở vĩnh viễn Ô Kho số ' + slotNum + '!');
                    renderStorageModalBody();
                } else if (spec.type === 'gem') {
                    if (playerGems < spec.cost) {
                        playSound('error');
                        showToast('Chưa đủ ' + spec.cost + ' Kim Cương để mở Ô ' + slotNum + '!');
                        return;
                    }
                    playerGems -= spec.cost;
                    SAVE.gems = playerGems;
                    SAVE.campStorageCap = slotNum;
                    playSound('win');
                    updateUIStats();
                    updateStorageUI();
                    saveGame();
                    showToast('Đã mở vĩnh viễn Ô Kho số ' + slotNum + '!');
                    renderStorageModalBody();
                } else if (spec.type === 'ad') {
                    if (typeof simulateWatchAd !== 'function') return;
                    closeModal();
                    simulateWatchAd('Mở Rộng Kho Đồ Tạm (Ô số ' + slotNum + ')', function () {
                        if (!SAVE.campStorageAdProgress || typeof SAVE.campStorageAdProgress !== 'object') {
                            SAVE.campStorageAdProgress = {};
                        }
                        var cur = (SAVE.campStorageAdProgress[slotNum] || 0) + 1;
                        SAVE.campStorageAdProgress[slotNum] = cur;
                        if (cur >= spec.adsRequired) {
                            SAVE.campStorageCap = slotNum;
                            playSound('win');
                            updateStorageUI();
                            saveGame();
                            showToast('Đã mở vĩnh viễn Ô Kho số ' + slotNum + '!');
                        } else {
                            playSound('bonus');
                            saveGame();
                            showToast('Tiến độ mở Ô ' + slotNum + ': ' + cur + '/' + spec.adsRequired + ' video!');
                        }
                        openStorageModal();
                    });
                }
            };
        }

        // 3. Ô khóa phía sau: nhắc mở theo thứ tự
        shellEl.querySelectorAll('[data-locked-slot]').forEach(function (lBtn) {
            lBtn.onclick = function () {
                playSound('tap');
                showToast('Hãy mở khóa Ô số ' + (cap + 1) + ' trước nhé!');
            };
        });

        var stashBtn = shellEl.querySelector('#btn-stash-selected');
        if (stashBtn) {
            stashBtn.onclick = function () {
                closeModal();
                stashBoardItemToStorage(selectedIndex);
            };
        }
        var closeBtn = shellEl.querySelector('#btn-storage-close');
        if (closeBtn) closeBtn.onclick = closeModal;
    }

    renderStorageModalBody();
}

initGame();
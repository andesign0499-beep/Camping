// =============================================================================
// CORE SHARED SYSTEMS — AUDIO (KALIMBA + BGM), VISUAL FX, HUD, PROFILE,
// LEVEL CHEST (6-FRAME ANIM), & SHOPS
// Dùng chung cho cả Camping Mahjong và Trại Của Tôi (#my-camp-screen)
// =============================================================================

var playerCoins = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.coins === 'number') ? SAVE.coins : 0;
var playerGems = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.gems === 'number') ? SAVE.gems : 15;
var playerEnergy = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.energy === 'number') ? SAVE.energy : 100;
var currentLevel = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : 1;

// ---------- AUDIO ENGINE (WEB AUDIO BRIGHT KALIMBA + BGM) ----------
var audioCtx = null;
var masterBrightFilter = null;
var masterCompressor = null;
var bgmAudioElement = null;
var bgmActiveSource = null;
var bgmActiveGain = null;
var bgmBufferCache = {};
var sampleBufferCache = {};
var sampleLoadStarted = false;
var activeChimeNode = null;
var activeChimeGain = null;
var _playSoundSeq = 0;
var _lastWinSoundTs = 0;
var currentBgmIndex = -1;
var BGM_TRACKS = ['assets/music/Morning_Light_on_Pine.mp3'];

// Bộ 8 âm thanh ĐỒNG BỘ duy nhất (6 âm chính của người chơi + 2 âm gỗ/xáo CC0 cùng tông, bỏ toàn bộ âm cũ gây loạn)
var STUDIO_SFX_MANIFEST = {
    tile_tap:           'assets/sfx_mahjong/tile_tap.wav?v=13.64',
    tile_clack:         'assets/sfx_mahjong/tile_clack.wav?v=13.63',
    combo_chime_warm:   'assets/sfx_mahjong/combo_chime_warm.wav?v=13.63',
    combo_chime_bright: 'assets/sfx_mahjong/combo_chime_bright.wav?v=13.63',
    item_fly_home:      'assets/sfx_mahjong/item_fly_home.wav?v=13.65',
    level_win:          'assets/sfx_mahjong/level_win.wav?v=13.74',
    mj_locked:          'assets/sfx_mahjong/mj_locked.wav?v=13.62',
    mj_shuffle:         'assets/sfx_mahjong/mj_shuffle.wav?v=13.62'
};

var MERGE_SCALE_NOTES = [
    523.25, 587.33, 659.25, 698.46, 783.99, 880.00,
    987.77, 1046.50, 1174.66, 1318.51, 1396.91, 1567.98
];
var COIN_CHIME_NOTES = [1046.50, 1174.66, 1318.51, 1567.98, 1760.00, 1975.53, 1760.00, 1567.98];

function getAudioSfxConfig() {
    return (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.audioSfx)
        ? GAME_CONFIG.gameplay.audioSfx
        : { masterVolume: 1.05, bgmVolume: 0.14 };
}

function initAudio() {
    try {
        if (!audioCtx) {
            var AC = window.AudioContext || window.webkitAudioContext;
            if (AC) audioCtx = new AC();
        }
        if (audioCtx && audioCtx.state === 'suspended' && (typeof document === 'undefined' || !document.hidden)) {
            audioCtx.resume();
        }
        if (audioCtx && !masterBrightFilter) {
            // Mastering Bus: Highshelf ấm sáng nhẹ + DynamicsCompressor chống rè khi nổ nhiều Combo/Xu cùng lúc
            masterBrightFilter = audioCtx.createBiquadFilter();
            masterBrightFilter.type = 'highshelf';
            masterBrightFilter.frequency.setValueAtTime(2600, audioCtx.currentTime);
            masterBrightFilter.gain.setValueAtTime(2.6, audioCtx.currentTime);

            if (typeof audioCtx.createDynamicsCompressor === 'function') {
                masterCompressor = audioCtx.createDynamicsCompressor();
                masterCompressor.threshold.setValueAtTime(-12, audioCtx.currentTime);
                masterCompressor.knee.setValueAtTime(16, audioCtx.currentTime);
                masterCompressor.ratio.setValueAtTime(4, audioCtx.currentTime);
                masterCompressor.attack.setValueAtTime(0.003, audioCtx.currentTime);
                masterCompressor.release.setValueAtTime(0.09, audioCtx.currentTime);
                masterBrightFilter.connect(masterCompressor);
                masterCompressor.connect(audioCtx.destination);
            } else {
                masterBrightFilter.connect(audioCtx.destination);
            }
        }
        if (audioCtx && !sampleLoadStarted) {
            preloadStudioSfxLibrary();
        }
    } catch (e) {}
}

function preloadStudioSfxLibrary() {
    if (sampleLoadStarted || !audioCtx || typeof fetch !== 'function') return;
    sampleLoadStarted = true;
    Object.keys(STUDIO_SFX_MANIFEST).forEach(function (key) {
        var url = STUDIO_SFX_MANIFEST[key];
        fetch(url)
            .then(function (resp) { return resp.ok ? resp.arrayBuffer() : null; })
            .then(function (ab) {
                if (!ab || !audioCtx) return null;
                return audioCtx.decodeAudioData(ab);
            })
            .then(function (decoded) {
                if (decoded) sampleBufferCache[key] = decoded;
            })
            .catch(function () {});
    });
}

function playStudioSample(key, opts) {
    if (!audioCtx) return false;
    var buf = sampleBufferCache[key];
    if (!buf) return false;
    opts = opts || {};
    var cfg = getAudioSfxConfig();
    var mVol = (typeof cfg.masterVolume === 'number') ? cfg.masterVolume : 1.05;
    var startTime = audioCtx.currentTime + (opts.delay || 0);
    var src = audioCtx.createBufferSource();
    src.buffer = buf;
    if (typeof opts.rate === 'number' && opts.rate > 0) {
        src.playbackRate.setValueAtTime(opts.rate, startTime);
    }
    var g = audioCtx.createGain();
    g.gain.setValueAtTime(Math.max(0.01, (opts.gain || 0.7) * mVol), startTime);

    var dest = getAudioDestination();
    var isChime = !!opts.chimeChannel;
    if (isChime && activeChimeNode && activeChimeGain) {
        try {
            var fadeAt = audioCtx.currentTime;
            activeChimeGain.gain.cancelScheduledValues(fadeAt);
            activeChimeGain.gain.setValueAtTime(Math.max(0.001, activeChimeGain.gain.value || 0.2), fadeAt);
            activeChimeGain.gain.exponentialRampToValueAtTime(0.0005, fadeAt + 0.028);
            activeChimeNode.stop(fadeAt + 0.032);
            if (startTime < fadeAt + 0.026) {
                startTime = fadeAt + 0.026;
                if (typeof opts.rate === 'number' && opts.rate > 0) {
                    src.playbackRate.setValueAtTime(opts.rate, startTime);
                }
                g.gain.cancelScheduledValues(fadeAt);
                g.gain.setValueAtTime(Math.max(0.01, (opts.gain || 0.7) * mVol), startTime);
            }
        } catch (e) {}
        activeChimeNode = null;
        activeChimeGain = null;
    }

    if (typeof opts.pan === 'number' && opts.pan !== 0 && typeof audioCtx.createStereoPanner === 'function') {
        var panner = audioCtx.createStereoPanner();
        panner.pan.setValueAtTime(Math.max(-1, Math.min(1, opts.pan)), startTime);
        src.connect(g);
        g.connect(panner);
        panner.connect(dest);
        src.onended = function () {
            if (activeChimeNode === src) { activeChimeNode = null; activeChimeGain = null; }
            try { src.disconnect(); g.disconnect(); panner.disconnect(); } catch (e) {}
        };
    } else {
        src.connect(g);
        g.connect(dest);
        src.onended = function () {
            if (activeChimeNode === src) { activeChimeNode = null; activeChimeGain = null; }
            try { src.disconnect(); g.disconnect(); } catch (e) {}
        };
    }
    if (isChime) {
        activeChimeNode = src;
        activeChimeGain = g;
    }
    src.start(startTime);
    return true;
}

if (typeof window !== 'undefined') {
    window.addEventListener('pointerdown', function _unlockAudioOnce() {
        initAudio();
    }, { once: true, passive: true });
}
if (typeof document !== 'undefined') {
    // Đảm bảo mọi nút bấm UI trong game đều phát âm click (mj_shuffle) mượt mà, không đè nếu nút đó đã phát âm riêng
    document.addEventListener('click', function _globalUiClickSound(e) {
        if (!e || !e.target || typeof e.target.closest !== 'function') return;
        var btn = e.target.closest('button, .camp-tab-btn, .popup-close-icon-btn, .hud-pill, .lang-option-item');
        if (!btn || btn.disabled) return;
        if (btn.closest('.mj-tile')) return;
        var mark = _playSoundSeq;
        setTimeout(function () {
            if (_playSoundSeq === mark) {
                playSound('click');
            }
        }, 0);
    }, true);
}

function getAudioDestination() {
    initAudio();
    return masterBrightFilter || (audioCtx && audioCtx.destination);
}

function triggerVibrate(pattern) {
    try {
        if (typeof SAVE !== 'undefined' && SAVE && SAVE.settings && !SAVE.settings.vibrate) return;
        if (navigator && navigator.vibrate) navigator.vibrate(pattern);
    } catch (e) {}
}

function playKalimbaPluck(freq, startTime, duration, peakGain, graceRatio, opts) {
    if (!audioCtx) return;
    opts = opts || {};
    var cfg = getAudioSfxConfig();
    var masterVol = (typeof cfg.masterVolume === 'number') ? cfg.masterVolume : 1.05;
    var targetFreq = Math.min(5500, Math.max(120, freq));
    var finalGain = Math.max(0.002, (peakGain || 0.16) * masterVol);
    var dur = Math.max(0.04, duration || 0.16);

    var mainOsc = audioCtx.createOscillator();
    var harmOsc = audioCtx.createOscillator();
    var bellOsc = audioCtx.createOscillator();
    var filter = audioCtx.createBiquadFilter();
    var mainGain = audioCtx.createGain();
    var harmGain = audioCtx.createGain();
    var bellGain = audioCtx.createGain();

    mainOsc.type = opts.waveType || 'sine';
    harmOsc.type = 'triangle';
    bellOsc.type = 'sine';

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(opts.filterCutoff || 5400, startTime);

    var startFreq = graceRatio ? targetFreq * graceRatio : targetFreq;
    mainOsc.frequency.setValueAtTime(startFreq, startTime);
    harmOsc.frequency.setValueAtTime(targetFreq * 2.0, startTime);
    bellOsc.frequency.setValueAtTime(targetFreq * 3.0, startTime);
    if (graceRatio && graceRatio !== 1) {
        mainOsc.frequency.exponentialRampToValueAtTime(targetFreq, startTime + Math.min(0.02, dur * 0.25));
    }

    var attack = Math.min(0.004, dur * 0.1);
    mainGain.gain.setValueAtTime(0.0005, startTime);
    mainGain.gain.linearRampToValueAtTime(finalGain, startTime + attack);
    mainGain.gain.exponentialRampToValueAtTime(0.0005, startTime + dur);

    harmGain.gain.setValueAtTime(0.0005, startTime);
    harmGain.gain.linearRampToValueAtTime(finalGain * 0.30, startTime + attack);
    harmGain.gain.exponentialRampToValueAtTime(0.0005, startTime + dur * 0.76);

    bellGain.gain.setValueAtTime(0.0005, startTime);
    bellGain.gain.linearRampToValueAtTime(finalGain * 0.14, startTime + attack);
    bellGain.gain.exponentialRampToValueAtTime(0.0005, startTime + dur * 0.52);

    mainOsc.connect(filter);
    harmOsc.connect(harmGain); harmGain.connect(filter);
    bellOsc.connect(bellGain); bellGain.connect(filter);
    filter.connect(mainGain);
    mainGain.connect(getAudioDestination());

    var stopTime = startTime + dur + 0.02;
    mainOsc.start(startTime);
    harmOsc.start(startTime);
    bellOsc.start(startTime);
    mainOsc.stop(stopTime);
    harmOsc.stop(stopTime);
    bellOsc.stop(stopTime);

    mainOsc.onended = function () {
        try {
            mainOsc.disconnect(); harmOsc.disconnect(); bellOsc.disconnect();
            filter.disconnect(); mainGain.disconnect(); harmGain.disconnect(); bellGain.disconnect();
        } catch (e) {}
    };
}

function playCoinChime(stepIdx) {
    try {
        if (typeof SAVE !== 'undefined' && SAVE && SAVE.settings && !SAVE.settings.sound) return;
        initAudio();
        if (!audioCtx) return;
        var freq = COIN_CHIME_NOTES[(stepIdx || 0) % COIN_CHIME_NOTES.length];
        playKalimbaPluck(freq, audioCtx.currentTime, 0.13, 0.11, 0.92);
    } catch (e) {}
}

// =========================================================================
// BỘ ÂM THANH QUÂN MẠT CHƯỢC TACTILE (MÔ PHỎNG TIẾNG GÕ GỖ/NGÀ THẬT)
// =========================================================================
var MAHJONG_NOISE_BUF = null;
function getMahjongNoiseBuffer() {
    if (!audioCtx) return null;
    if (MAHJONG_NOISE_BUF && MAHJONG_NOISE_BUF.sampleRate === audioCtx.sampleRate) return MAHJONG_NOISE_BUF;
    var sr = audioCtx.sampleRate || 44100;
    var len = Math.floor(sr * 0.08);
    var buf = audioCtx.createBuffer(1, len, sr);
    var ch = buf.getChannelData(0);
    for (var i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1);
    MAHJONG_NOISE_BUF = buf;
    return buf;
}

// Tiếng "TÁCH" khô gọn khi chạm chọn 1 quân bài hợp lệ (~32ms)
function playMahjongTileClick(startTime, gainScale) {
    if (!audioCtx) return;
    var cfg = getAudioSfxConfig();
    var mVol = (typeof cfg.masterVolume === 'number') ? cfg.masterVolume : 1.05;
    var g = 0.20 * (gainScale || 1) * mVol;
    var dest = getAudioDestination();

    // Lớp 1: Xung chạm bề mặt ngà/gỗ sắc gọn
    var nBuf = getMahjongNoiseBuffer();
    if (nBuf) {
        var nSrc = audioCtx.createBufferSource();
        nSrc.buffer = nBuf;
        var bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(2450, startTime);
        bp.Q.setValueAtTime(3.2, startTime);
        var ng = audioCtx.createGain();
        ng.gain.setValueAtTime(0.001, startTime);
        ng.gain.linearRampToValueAtTime(g * 1.15, startTime + 0.002);
        ng.gain.exponentialRampToValueAtTime(0.0005, startTime + 0.022);
        nSrc.connect(bp); bp.connect(ng); ng.connect(dest);
        nSrc.start(startTime); nSrc.stop(startTime + 0.028);
    }

    // Lớp 2: Thân khối quân cờ đặc ruột
    var osc = audioCtx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1280, startTime);
    osc.frequency.exponentialRampToValueAtTime(740, startTime + 0.028);
    var og = audioCtx.createGain();
    og.gain.setValueAtTime(0.001, startTime);
    og.gain.linearRampToValueAtTime(g * 0.78, startTime + 0.002);
    og.gain.exponentialRampToValueAtTime(0.0005, startTime + 0.034);
    osc.connect(og); og.connect(dest);
    osc.start(startTime); osc.stop(startTime + 0.04);
}

// Tiếng "CẠCH-TÁCH!" 2 quân mạt chược va vào nhau + nốt chuông leo thang Combo (và hợp âm bùng nổ từ Combo 5+)
var MAHJONG_COMBO_NOTES = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51];
function playMahjongTileClack(startTime, comboStep) {
    if (!audioCtx) return;
    var cfg = getAudioSfxConfig();
    var mVol = (typeof cfg.masterVolume === 'number') ? cfg.masterVolume : 1.05;
    var dest = getAudioDestination();
    var nBuf = getMahjongNoiseBuffer();
    var step = (typeof comboStep === 'number' && comboStep >= 1) ? Math.floor(comboStep) : 1;

    // 2 cú gõ đôi cực gần (0ms & +26ms) tạo cảm giác 2 quân cờ va cạch-tách giòn tan
    [
        { dt: 0,     bpFreq: 2050, oscHi: 1520, oscLo: 880,  vol: 0.24 },
        { dt: 0.026, bpFreq: 2950, oscHi: 1940, oscLo: 1220, vol: 0.19 }
    ].forEach(function (hit) {
        var t = startTime + hit.dt;
        var g = hit.vol * mVol;
        if (nBuf) {
            var ns = audioCtx.createBufferSource();
            ns.buffer = nBuf;
            var bp = audioCtx.createBiquadFilter();
            bp.type = 'bandpass';
            bp.frequency.setValueAtTime(hit.bpFreq, t);
            bp.Q.setValueAtTime(2.8, t);
            var ng = audioCtx.createGain();
            ng.gain.setValueAtTime(0.001, t);
            ng.gain.linearRampToValueAtTime(g * 1.25, t + 0.002);
            ng.gain.exponentialRampToValueAtTime(0.0005, t + 0.028);
            ns.connect(bp); bp.connect(ng); ng.connect(dest);
            ns.start(t); ns.stop(t + 0.034);
        }
        var osc = audioCtx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(hit.oscHi, t);
        osc.frequency.exponentialRampToValueAtTime(hit.oscLo, t + 0.032);
        var og = audioCtx.createGain();
        og.gain.setValueAtTime(0.001, t);
        og.gain.linearRampToValueAtTime(g * 0.85, t + 0.002);
        og.gain.exponentialRampToValueAtTime(0.0005, t + 0.038);
        osc.connect(og); og.connect(dest);
        osc.start(t); osc.stop(t + 0.044);
    });

    // Âm giai leo tông theo bậc Combo (C5 -> E6), từ Combo 5+ rải hợp âm trưởng sáng rực rỡ
    var noteIdx = Math.max(0, Math.min(MAHJONG_COMBO_NOTES.length - 1, step - 1));
    var baseFreq = MAHJONG_COMBO_NOTES[noteIdx];
    if (step === 1) {
        playKalimbaPluck(baseFreq, startTime + 0.024, 0.13, 0.10, 0.96);
    } else if (step < 5) {
        playKalimbaPluck(baseFreq, startTime + 0.024, 0.20, 0.15, 0.95);
        playKalimbaPluck(baseFreq * 1.25, startTime + 0.064, 0.20, 0.10, 0.98);
    } else {
        // Hợp âm rải "Cool!" bùng nổ cho chuỗi Combo 5..8+
        playKalimbaPluck(baseFreq, startTime + 0.022, 0.24, 0.17, 0.96);
        playKalimbaPluck(baseFreq * 1.25, startTime + 0.062, 0.26, 0.14, 0.98);
        playKalimbaPluck(baseFreq * 1.5, startTime + 0.104, 0.30, 0.15, 0.99);
    }
}

// Tiếng "CỘC-CỘC" trầm đục 2 nhịp khi nhấn phải quân bài đang bị khóa (nhẹ tai, rõ tín hiệu)
function playMahjongLockedKnock(startTime) {
    if (!audioCtx) return;
    var cfg = getAudioSfxConfig();
    var mVol = (typeof cfg.masterVolume === 'number') ? cfg.masterVolume : 1.05;
    var dest = getAudioDestination();
    [
        { dt: 0,     f0: 215, f1: 138, vol: 0.18 },
        { dt: 0.052, f0: 175, f1: 112, vol: 0.14 }
    ].forEach(function (k) {
        var t = startTime + k.dt;
        var osc = audioCtx.createOscillator();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(k.f0, t);
        osc.frequency.exponentialRampToValueAtTime(k.f1, t + 0.045);
        var lp = audioCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(520, t);
        var g = audioCtx.createGain();
        g.gain.setValueAtTime(0.001, t);
        g.gain.linearRampToValueAtTime(k.vol * mVol, t + 0.004);
        g.gain.exponentialRampToValueAtTime(0.0005, t + 0.055);
        osc.connect(lp); lp.connect(g); g.connect(dest);
        osc.start(t); osc.stop(t + 0.062);
    });
}

function stopBgm() {
    try {
        if (bgmActiveSource) {
            try { bgmActiveSource.stop(); } catch (e) {}
            bgmActiveSource = null;
        }
        if (bgmAudioElement) bgmAudioElement.pause();
    } catch (e) {}
}

function startBgm() {
    try {
        if (typeof SAVE === 'undefined' || !SAVE || !SAVE.settings || !SAVE.settings.bgm) return;
        if (typeof document !== 'undefined' && document.hidden) return;
        var sfxCfg = getAudioSfxConfig();
        var vol = (typeof sfxCfg.bgmVolume === 'number') ? sfxCfg.bgmVolume : 0.14;
        if (!bgmAudioElement) {
            bgmAudioElement = new Audio(BGM_TRACKS[0]);
            bgmAudioElement.loop = true;
            bgmAudioElement.preload = 'metadata';
        }
        bgmAudioElement.volume = vol;
        if (bgmAudioElement.paused) {
            var p = bgmAudioElement.play();
            if (p && typeof p.catch === 'function') p.catch(function () {});
        }
    } catch (e) {}
}

function updateBgmPlayback() {
    if (typeof SAVE !== 'undefined' && SAVE && SAVE.settings && SAVE.settings.bgm) {
        startBgm();
    } else {
        stopBgm();
    }
}

function pauseAllAudioOnLeave() {
    try {
        if (audioCtx && audioCtx.state === 'running') audioCtx.suspend();
        if (bgmAudioElement && !bgmAudioElement.paused) bgmAudioElement.pause();
    } catch (e) {}
}

function resumeAllAudioOnReturn() {
    try {
        if (typeof document !== 'undefined' && document.hidden) return;
        if (typeof SAVE !== 'undefined' && SAVE && SAVE.settings && SAVE.settings.bgm) {
            if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
            if (bgmAudioElement && bgmAudioElement.paused) {
                bgmAudioElement.play().catch(function () {});
            }
        }
    } catch (e) {}
}

if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', function () {
        if (document.hidden) pauseAllAudioOnLeave();
        else resumeAllAudioOnReturn();
    });
}
if (typeof window !== 'undefined') {
    window.addEventListener('blur', pauseAllAudioOnLeave);
    window.addEventListener('pagehide', pauseAllAudioOnLeave);
    window.addEventListener('focus', resumeAllAudioOnReturn);
}

function playSound(type, extra) {
    try {
        if (typeof SAVE !== 'undefined' && SAVE && SAVE.settings && !SAVE.settings.sound) return;
        _playSoundSeq++;
        initAudio();
        if (!audioCtx) return;
        var now = audioCtx.currentTime;

        switch (type) {
            case 'select': {
                var tapRate = 0.985 + Math.random() * 0.03;
                // Âm lượng chọn quân = đúng 2/3 (0.60 / 0.90) so với âm 2 quân chạm nhau (tile_clack)
                if (!playStudioSample('tile_tap', { gain: 0.60, rate: tapRate, pan: (Math.random() - 0.5) * 0.08 })) {
                    playMahjongTileClick(now, 1.0);
                }
                break;
            }
            case 'tile_tap': {
                // Chạm phụ trên quân mạt chược (bỏ chọn / chạm quân thứ 2 trước khi bay va)
                if (!playStudioSample('tile_tap', { gain: 0.50, rate: 1.03 + Math.random() * 0.03 })) {
                    playMahjongTileClick(now, 0.82);
                }
                break;
            }
            case 'tap':
            case 'click': {
                // Dùng âm xáo bài êm dịu làm âm click chung cho toàn bộ nút & thao tác UI trong game
                if (!playStudioSample('mj_shuffle', { gain: 0.60, rate: 1.0 + Math.random() * 0.04 })) {
                    playMahjongTileClick(now, 0.80);
                }
                break;
            }
            case 'locked':
            case 'error':
            case 'mismatch': {
                var lk1 = playStudioSample('mj_locked', { gain: 0.58, rate: 0.98 + Math.random() * 0.04 });
                if (lk1) {
                    playStudioSample('mj_locked', { gain: 0.42, rate: 0.86, delay: 0.062 });
                } else {
                    playMahjongLockedKnock(now);
                }
                triggerVibrate(14);
                break;
            }
            case 'match_final': {
                // Cặp cuối cùng kết thúc ván: chỉ phát tiếng va quân mạt chược giòn gọn, nhường trọn kênh chuông cho âm thắng màn (win)
                var fClackOk = playStudioSample('tile_clack', { gain: 0.90, rate: 1.08 });
                if (!fClackOk) {
                    playMahjongTileClick(now, 1.0);
                }
                triggerVibrate(12);
                break;
            }
            case 'merge':
            case 'match': {
                var isObjExtra = (extra && typeof extra === 'object');
                var rawStep = isObjExtra ? extra.comboStep : extra;
                var hasGemDrop = isObjExtra && !!extra.hasGemDrop;
                var step = (typeof rawStep === 'number' && rawStep >= 1) ? Math.floor(rawStep) : 1;
                // Combo 1..4: giữ âm va mạt chược sạch giòn (nhích cao độ rất nhẹ 1.00 -> 1.08), không chồng nhạc cụ lạ
                var clackPitch = Math.min(1.12, 0.99 + Math.max(0, step - 1) * 0.022);
                var clackOk = playStudioSample('tile_clack', { gain: 0.90, rate: clackPitch });
                // Chỉ bật 1 tiếng chuông duy nhất ở mốc Combo cao (Combo 6/8 rơi KC hoặc 8+: sáng rực; 5..7 thường: trầm ấm)
                if (hasGemDrop || step >= 8) {
                    playStudioSample('combo_chime_bright', { gain: hasGemDrop ? 0.62 : 0.60, rate: hasGemDrop ? 1.05 : 1.02, delay: 0.032, chimeChannel: true });
                } else if (step >= 5 && step <= 7) {
                    playStudioSample('combo_chime_warm', { gain: 0.54, rate: 1.0 + (step - 5) * 0.04, delay: 0.032, chimeChannel: true });
                }
                if (!clackOk) {
                    playMahjongTileClack(now, step);
                }
                triggerVibrate(hasGemDrop ? [12, 20, 16] : 10);
                break;
            }
            case 'gold_match': {
                var gClackOk = playStudioSample('tile_clack', { gain: 0.88, rate: 1.04 });
                var gChimeOk = playStudioSample('combo_chime_warm', { gain: 0.56, rate: 1.06, delay: 0.030, chimeChannel: true });
                if (!gClackOk && !gChimeOk) {
                    playMahjongTileClack(now, Math.max(4, (typeof extra === 'number' ? extra : 4)));
                }
                triggerVibrate([14, 24, 18]);
                break;
            }
            case 'gem_drop': {
                if (!playStudioSample('combo_chime_bright', { gain: 0.64, rate: 1.06, chimeChannel: true })) {
                    playKalimbaPluck(1046.50, now, 0.22, 0.16);
                }
                triggerVibrate([12, 20, 16]);
                break;
            }
            case 'shuffle':
                if (!playStudioSample('mj_shuffle', { gain: 0.78, rate: 0.98 + Math.random() * 0.04 })) {
                    playKalimbaPluck(523.25, now, 0.12, 0.13);
                }
                break;
            case 'hint':
                if (!playStudioSample('item_fly_home', { gain: 0.34, rate: 1.14, chimeChannel: true })) {
                    playKalimbaPluck(987.77, now, 0.20, 0.14, 0.92);
                }
                break;
            case 'item_fly_home': {
                if (!playStudioSample('item_fly_home', { gain: 0.72, rate: 1.0, chimeChannel: true })) {
                    playKalimbaPluck(987.77, now, 0.22, 0.16);
                }
                break;
            }
            case 'coin': {
                var cStep = (typeof extra === 'number') ? extra : 0;
                var cRate = 1.0 + (cStep % 4) * 0.035;
                if (!playStudioSample('combo_chime_warm', { gain: 0.32, rate: cRate, chimeChannel: true })) {
                    playCoinChime(cStep);
                }
                break;
            }
            case 'bonus':
            case 'camp_equip':
            case 'pet_happy': {
                if (!playStudioSample('combo_chime_warm', { gain: 0.36, rate: 1.02, chimeChannel: true })) {
                    playKalimbaPluck(783.99, now, 0.20, 0.15);
                }
                break;
            }
            case 'level_win': {
                var nowLvWinMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
                if ((nowLvWinMs - _lastWinSoundTs) < 220) break;
                _lastWinSoundTs = nowLvWinMs;
                if (!playStudioSample('level_win', { gain: 0.74, rate: 1.0, chimeChannel: true })) {
                    playKalimbaPluck(1046.50, now, 0.30, 0.17);
                }
                triggerVibrate([20, 30, 30]);
                break;
            }
            case 'win': {
                var nowWinMs = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
                if ((nowWinMs - _lastWinSoundTs) < 220) break;
                _lastWinSoundTs = nowWinMs;
                if (!playStudioSample('combo_chime_bright', { gain: 0.56, rate: 1.0, chimeChannel: true })) {
                    playKalimbaPluck(1046.50, now, 0.30, 0.17);
                }
                triggerVibrate([20, 30, 30]);
                break;
            }
            case 'cloud_whoosh': {
                // Tiếng gió mây lướt nhẹ êm tai khi chuyển cảnh Trại ↔ Màn chơi
                var sr = audioCtx.sampleRate || 44100;
                var dur = 0.42;
                var len = Math.floor(sr * dur);
                var buf = audioCtx.createBuffer(1, len, sr);
                var ch = buf.getChannelData(0);
                for (var bi = 0; bi < len; bi++) ch[bi] = (Math.random() * 2 - 1);
                var src = audioCtx.createBufferSource();
                src.buffer = buf;
                var bp = audioCtx.createBiquadFilter();
                bp.type = 'bandpass';
                bp.Q.value = 1.4;
                bp.frequency.setValueAtTime(380, now);
                bp.frequency.exponentialRampToValueAtTime(1020, now + 0.18);
                bp.frequency.exponentialRampToValueAtTime(340, now + dur);
                var gn = audioCtx.createGain();
                gn.gain.setValueAtTime(0.001, now);
                gn.gain.linearRampToValueAtTime(0.075, now + 0.14);
                gn.gain.exponentialRampToValueAtTime(0.001, now + dur);
                src.connect(bp);
                bp.connect(gn);
                gn.connect(audioCtx.destination);
                src.start(now);
                src.stop(now + dur + 0.02);
                break;
            }
            default:
                if (!playStudioSample('mj_shuffle', { gain: 0.60, rate: 1.02 })) {
                    playMahjongTileClick(now, 0.80);
                }
                break;
        }
    } catch (e) {}
}

// ---------- VISUAL FX HELPERS ----------
function safeAnimate(element, keyframes, options, onComplete) {
    if (!element) {
        if (typeof onComplete === 'function') onComplete();
        return null;
    }
    if (typeof element.animate === 'function') {
        try {
            var anim = element.animate(keyframes, options);
            if (typeof onComplete === 'function') {
                anim.onfinish = onComplete;
                anim.oncancel = onComplete;
            }
            return anim;
        } catch (e) {}
    }
    if (typeof onComplete === 'function') {
        setTimeout(onComplete, (options && options.duration) ? options.duration : 250);
    }
    return null;
}

function cleanOrphanedFx() {
    document.querySelectorAll('.flying-currency').forEach(function (el) {
        if (!el._bornAt || Date.now() - el._bornAt > 3000) el.remove();
    });
}

function triggerParticleBurst(el) {
    if (!el) return;
    var img = el.querySelector ? (el.querySelector('img') || el) : el;
    safeAnimate(img, [
        { transform: 'scale(0.86)' },
        { transform: 'scale(1.16)', offset: 0.5 },
        { transform: 'scale(1.0)' }
    ], { duration: 240, easing: 'ease-out' });
}

function showFloatingBadge(el, text, color) {
    if (!el) return;
    var rect = el.getBoundingClientRect();
    var tag = document.createElement('div');
    tag.textContent = text;
    tag.style.cssText = 'position:fixed;pointer-events:none;z-index:100001;font-family:"Baloo 2","Nunito",sans-serif;font-weight:800;font-size:13px;line-height:17px;' +
        'padding:3px 9px;border-radius:999px;color:#fff;background:' + (color || '#2e7d32') + ';' +
        'box-shadow:0 3px 8px rgba(0,0,0,.32);left:' + (rect.left + rect.width / 2) + 'px;top:' + rect.top + 'px;';
    document.body.appendChild(tag);
    safeAnimate(tag, [
        { transform: 'translate(-50%, 0) scale(0.85)', opacity: 1 },
        { transform: 'translate(-50%, -26px) scale(1.04)', opacity: 0 }
    ], { duration: 760, easing: 'ease-out' }, function () { tag.remove(); });
}

var _activeFlyingCurrencyCount = 0;

function spawnFlyingCurrency(sourceEl, type, amount, opts) {
    if (!sourceEl || !amount || amount <= 0) return;
    if (_activeFlyingCurrencyCount >= 12) {
        updateUIStats();
        return;
    }

    var directLift = !!(opts && opts.directLift);
    var targetBanner = document.getElementById(
        type === 'ruby' ? 'btn-gem-shop' : 'btn-coin-shop'
    );
    var srcRect = sourceEl.getBoundingClientRect();
    var startX = srcRect.left + srcRect.width / 2;
    var startY = srcRect.top + srcRect.height / 2;
    var endX = startX, endY = 24;
    if (targetBanner) {
        var tgtRect = targetBanner.getBoundingClientRect();
        endX = tgtRect.left + tgtRect.width / 2;
        endY = tgtRect.top + tgtRect.height / 2;
    }

    var iconSrc = (type === 'ruby') ? 'assets/images_webp/ui/icon_ruby.webp' : 'assets/images_webp/mahjong/icon_mj_pairs.webp';
    var badgeColor = (type === 'ruby') ? '#1e88e5' : '#2e7d32';
    var count = (type === 'ruby') ? Math.min(Math.max(1, amount), 3) : Math.min(Math.max(2, Math.round(amount / 6)), 4);
    var basePerPiece = Math.floor(amount / count);
    var remainder = amount - basePerPiece * count;

    for (var i = 0; i < count; i++) {
        (function (idx) {
            var pieceVal = basePerPiece + (idx === count - 1 ? remainder : 0);
            if (pieceVal <= 0) pieceVal = 1;
            _activeFlyingCurrencyCount++;
            var launch = function () {
                var coin = document.createElement('img');
                coin.src = iconSrc;
                coin.className = 'flying-currency';
                coin._bornAt = Date.now();
                var angle = (idx / Math.max(1, count)) * Math.PI * 2 + (Math.random() - 0.5) * 0.5;
                var burstX = directLift ? 0 : Math.cos(angle) * (16 + Math.random() * 12);
                var burstY = directLift ? -18 : Math.sin(angle) * (16 + Math.random() * 12);
                coin.style.left = startX + 'px';
                coin.style.top = startY + 'px';
                document.body.appendChild(coin);

                var numTag = document.createElement('div');
                numTag.textContent = '+' + pieceVal;
                numTag.style.cssText = 'position:fixed;pointer-events:none;z-index:270001;font-family:"Baloo 2","Nunito",sans-serif;' +
                    'font-weight:800;font-size:12px;line-height:16px;padding:0 5px;border-radius:6px;color:#fff;' +
                    'background:' + badgeColor + ';box-shadow:0 2px 4px rgba(0,0,0,0.3);' +
                    'left:' + (startX + burstX * 0.6) + 'px;top:' + (startY - 8) + 'px;';
                document.body.appendChild(numTag);
                safeAnimate(numTag, [
                    { transform: 'translate(-50%, 0) scale(0.85)', opacity: 1 },
                    { transform: 'translate(-50%, -26px) scale(1.06)', opacity: 0 }
                ], { duration: 460, easing: 'ease-out' }, function () { numTag.remove(); });

                var dx = endX - startX, dy = endY - startY;
                var arcX = dx * 0.42 + (directLift ? 0 : (idx % 2 === 0 ? -24 : 24));
                var arcY = dy * 0.38 - 28;
                safeAnimate(coin, [
                    { transform: 'translate(-50%, -50%) scale(0.55)', opacity: 1 },
                    { transform: 'translate(calc(-50% + ' + burstX + 'px), calc(-50% + ' + burstY + 'px)) scale(1.14)', opacity: 1, offset: 0.22 },
                    { transform: 'translate(calc(-50% + ' + arcX + 'px), calc(-50% + ' + arcY + 'px)) scale(1.06)', opacity: 1, offset: 0.56 },
                    { transform: 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px)) scale(0.62)', opacity: 0 }
                ], { duration: 500, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }, function () {
                    coin.remove();
                    _activeFlyingCurrencyCount = Math.max(0, _activeFlyingCurrencyCount - 1);
                    playCoinChime(idx);
                    if (targetBanner) {
                        safeAnimate(targetBanner, [
                            { transform: 'scale(1)' },
                            { transform: 'scale(1.13)' },
                            { transform: 'scale(1)' }
                        ], { duration: 150, easing: 'ease-out' });
                    }
                });
            };
            if (directLift && idx === 0) launch();
            else setTimeout(launch, idx * 55);
        })(i);
    }
}

// ---------- HUD & BADGE SYNCHRONIZATION ----------
function updateUIStats() {
    var energyEl = document.getElementById('energy-val');
    var cardEl = document.getElementById('coin-val');
    var gemEl = document.getElementById('gem-val');
    var lvBadge = document.getElementById('current-lv-badge');
    var liveCards = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.cards === 'number' && isFinite(SAVE.cards))
        ? Math.max(0, Math.floor(SAVE.cards))
        : 0;

    if (energyEl) energyEl.innerText = playerEnergy.toLocaleString('vi-VN');
    if (cardEl) cardEl.innerText = liveCards.toLocaleString('vi-VN');
    if (gemEl) gemEl.innerText = playerGems.toLocaleString('vi-VN');
    var mjGoldEl = document.getElementById('mj-gold-val');
    if (mjGoldEl) mjGoldEl.textContent = liveCards.toLocaleString('vi-VN');

    var pLv = (typeof SAVE !== 'undefined' && SAVE && SAVE.playerLevel) ? SAVE.playerLevel : (currentLevel || 1);
    var pExp = (typeof SAVE !== 'undefined' && SAVE && SAVE.playerExp) ? SAVE.playerExp : 0;
    var expNeeded = (typeof getExpRequiredForLevel === 'function') ? getExpRequiredForLevel(pLv) : 195;
    var progPct = Math.min(100, Math.floor((pExp / Math.max(1, expNeeded)) * 100));

    if (lvBadge) {
        var numEl = lvBadge.querySelector('.lv-map-num');
        if (numEl) numEl.innerText = pLv;
        else lvBadge.innerText = pLv;
        lvBadge.style.setProperty('--lv-prog', progPct);
    }

    if (typeof SAVE !== 'undefined' && SAVE) {
        SAVE.cards = liveCards;
        SAVE.gems = playerGems;
        SAVE.energy = playerEnergy;
        SAVE.level = pLv;
        SAVE.playerLevel = pLv;
        if (typeof saveGame === 'function') saveGame();
    }
}

function updateBookBadge() {
    var cnt = (typeof countUnclaimedBookRewards === 'function') ? countUnclaimedBookRewards() : 0;
    var badgeEl = document.getElementById('book-badge');
    if (badgeEl) {
        if (cnt > 0) {
            badgeEl.textContent = cnt > 99 ? '99+' : String(cnt);
            badgeEl.style.display = 'inline-flex';
        } else {
            badgeEl.style.display = 'none';
        }
    }
    if (typeof updateMyCampNotifyBadge === 'function') updateMyCampNotifyBadge();
}

function updateMyCampNotifyBadge() {
    var badgeEl = document.getElementById('mycamp-notify-badge');
    if (!badgeEl) return;
    var total = 0;

    if (typeof countUnclaimedBookRewards === 'function') total += countUnclaimedBookRewards();

    var petUnlocked = (typeof window.isPetRewardFeatureUnlocked === 'function') ? window.isPetRewardFeatureUnlocked() : false;
    if (petUnlocked && typeof SAVE !== 'undefined' && SAVE) {
        var cfg = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG) ? MYCAMP_CONFIG : null;
        var cdMin = (cfg && cfg.petReward && cfg.petReward.cooldownMinutes) ? cfg.petReward.cooldownMinutes : 60;
        if (Date.now() - (SAVE.lastPetRewardTime || 0) >= cdMin * 60 * 1000) total += 1;
    }

    if (typeof getUnclaimedLevelChests === 'function' && typeof SAVE !== 'undefined' && SAVE) {
        total += getUnclaimedLevelChests(SAVE.playerLevel).length;
    }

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

// ---------- PROFILE & AVATAR PICKER ----------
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
    { id: 'a13', img: 'assets/avata/a13.webp', name: 'Thám Hiểm Rừng Xanh' },
    { id: 'a14', img: 'assets/avata/a14.webp', name: 'Hướng Đạo Tài Ba' },
    { id: 'a15', img: 'assets/avata/a15.webp', name: 'Trại Trưởng Huyền Thoại' }
];

var DAILY_TROPHY_MILESTONES = [
    { levels: 15, cups: 15, gems: 10, avatarId: 'a13', label: '15 Màn', avatarTitle: 'Thám Hiểm Rừng Xanh' },
    { levels: 35, cups: 35, gems: 20, avatarId: 'a14', label: '35 Màn', avatarTitle: 'Hướng Đạo Tài Ba' },
    { levels: 55, cups: 55, gems: 40, avatarId: 'a15', label: '55 Màn', avatarTitle: 'Trại Trưởng Huyền Thoại' }
];
window.DAILY_TROPHY_MILESTONES = DAILY_TROPHY_MILESTONES;

function getProfileAvatarMilestone(avatarId) {
    for (var i = 0; i < DAILY_TROPHY_MILESTONES.length; i++) {
        if (DAILY_TROPHY_MILESTONES[i].avatarId === avatarId) return DAILY_TROPHY_MILESTONES[i];
    }
    return null;
}

function isProfileAvatarUnlocked(avatarId) {
    var ms = getProfileAvatarMilestone(avatarId);
    if (!ms) return true;
    var mj = (typeof SAVE !== 'undefined' && SAVE && SAVE.mahjong) ? SAVE.mahjong : null;
    var cleared = (mj && typeof mj.highestCleared === 'number') ? mj.highestCleared : 0;
    var claimed = (mj && Array.isArray(mj.claimedLevelMilestones)) ? mj.claimedLevelMilestones : [];
    var curAvatar = (typeof SAVE !== 'undefined' && SAVE && SAVE.playerAvatar) ? String(SAVE.playerAvatar) : '';
    return cleared >= ms.levels || claimed.indexOf(ms.levels) !== -1 || curAvatar.indexOf(avatarId) !== -1;
}

function checkAndGrantDailyTrophyMilestones() {
    if (typeof SAVE === 'undefined' || !SAVE || !SAVE.mahjong) return [];
    var mj = SAVE.mahjong;
    if (!Array.isArray(mj.claimedLevelMilestones)) mj.claimedLevelMilestones = [];
    var cleared = typeof mj.highestCleared === 'number' ? mj.highestCleared : 0;
    var unlockedNow = [];
    DAILY_TROPHY_MILESTONES.forEach(function (ms) {
        if (cleared >= ms.levels && mj.claimedLevelMilestones.indexOf(ms.levels) === -1) {
            mj.claimedLevelMilestones.push(ms.levels);
            SAVE.gems = (SAVE.gems || 0) + ms.gems;
            if (typeof playerGems !== 'undefined') playerGems = SAVE.gems;
            unlockedNow.push(ms);
        }
    });
    if (unlockedNow.length > 0) {
        if (typeof saveGame === 'function') saveGame(true);
        if (typeof updateUIStats === 'function') updateUIStats();
    }
    return unlockedNow;
}
window.checkAndGrantDailyTrophyMilestones = checkAndGrantDailyTrophyMilestones;

function getSelectedPlayerAvatarImg() {
    var saved = (typeof SAVE !== 'undefined' && SAVE && SAVE.playerAvatar) ? SAVE.playerAvatar : '';
    if (saved) {
        var found = PROFILE_AVATARS.find(function (a) { return a.id === saved || a.img === saved; });
        if (!found) {
            var m = String(saved).match(/(a\d{2})\.(jpg|jpeg|png|webp)$/i);
            if (m) found = PROFILE_AVATARS.find(function (a) { return a.id === m[1].toLowerCase(); });
        }
        if (found) return found.img;
    }
    return PROFILE_AVATARS[0].img;
}

function updatePlayerAvatarHUD() {
    var avImg = document.getElementById('hud-player-avatar-img');
    if (avImg) {
        var targetSrc = getSelectedPlayerAvatarImg();
        if (avImg.getAttribute('src') !== targetSrc) avImg.src = targetSrc;
    }
}

function openCampJourneyModal() {
    var newlyUnlockedTrophies = checkAndGrantDailyTrophyMilestones();
    if (newlyUnlockedTrophies.length > 0 && typeof showToast === 'function') {
        var lastMs = newlyUnlockedTrophies[newlyUnlockedTrophies.length - 1];
        showToast('Đạt mốc ' + lastMs.label + '! +' + lastMs.gems + ' KC & mở Avatar mới!');
    }
    var currentSavedAvatar = getSelectedPlayerAvatarImg();
    var tempSelectedAvatar = currentSavedAvatar;
    var playerDisplayId = (typeof SAVE !== 'undefined' && SAVE && SAVE.playerId) ? String(SAVE.playerId) : 'CAMP-PLAYER';
    playerDisplayId = playerDisplayId.replace(/[<>&"]/g, '');
    var currentSavedName = (typeof SAVE !== 'undefined' && SAVE && SAVE.playerName) ? String(SAVE.playerName).trim() : '';
    if (!currentSavedName) currentSavedName = playerDisplayId;
    var tempPlayerName = currentSavedName;

    var randomNames = [
        'Trại Viên', 'Lữ Khách', 'Nhà Thám Hiểm', 'Bạn Rừng Xanh',
        'Sóc Nâu', 'Gấu Mật', 'Cú Mèo', 'Cáo Nhỏ'
    ];

    function buildAvatarGridHtml(selectedImg) {
        return PROFILE_AVATARS.map(function (av) {
            var isSel = (av.img === selectedImg);
            var unlocked = isProfileAvatarUnlocked(av.id);
            var ms = unlocked ? null : getProfileAvatarMilestone(av.id);
            return '<button type="button" class="profile-avatar-tile' + (isSel ? ' is-selected' : '') + (!unlocked ? ' is-locked' : '') + '" data-avatar-id="' + av.id + '" data-avatar-img="' + av.img + '" data-locked="' + (!unlocked ? '1' : '0') + '" title="' + av.name + (ms ? (' (Mở ở ' + ms.label + ')') : '') + '">' +
                '<img src="' + av.img + '" alt="' + av.name + '" class="profile-avatar-tile-img">' +
                (isSel ? '<img src="assets/images_webp/ui/icon_check.webp" class="profile-avatar-check" alt="">' : '') +
                (!unlocked && ms ? '<span class="profile-avatar-lock-tag">Màn ' + ms.levels + '</span>' : '') +
            '</button>';
        }).join('');
    }

    var html =
        '<div class="profile-modal-wrap profile-v2-wrap profile-ref-wrap">' +
            '<div class="profile-name-row">' +
                '<label class="profile-name-label" for="profile-name-input">Tên của bạn:</label>' +
                '<div class="profile-name-pill">' +
                    '<input type="text" id="profile-name-input" class="profile-name-input" maxlength="20" value="' + currentSavedName.replace(/"/g, '&quot;') + '" placeholder="' + playerDisplayId + '">' +
                    '<button type="button" id="btn-profile-random-name" class="profile-random-btn" title="Đổi tên ngẫu nhiên">' +
                        '<img src="assets/images_webp/mahjong/icon_shuffle.webp?v=13.14" class="profile-random-ico" alt="">' +
                    '</button>' +
                '</div>' +
            '</div>' +
            '<div class="profile-pick-title">Chọn ảnh đại diện:</div>' +
            '<div class="profile-divider"></div>' +
            '<div class="profile-avatar-scroll profile-ref-scroll">' +
                '<div class="profile-avatar-grid" id="profile-avatar-grid">' + buildAvatarGridHtml(tempSelectedAvatar) + '</div>' +
            '</div>' +
            '<div class="profile-divider"></div>' +
            '<div class="modal-buttons dp-bottom-btn-row profile-bottom-btns">' +
                '<button type="button" class="modal-btn danger-btn btn-profile-cancel" id="btn-profile-cancel">Hủy</button>' +
                '<button type="button" class="modal-btn disabled-btn btn-profile-save" id="btn-profile-save" disabled>Lưu</button>' +
            '</div>' +
        '</div>';

    var overlay = createModal(html, 'journey-modal-card profile-modal-card kem-wood-modal', 'HỒ SƠ TRẠI VIÊN');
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

    if (nameInput) nameInput.oninput = function () { tempPlayerName = String(nameInput.value || '').trim(); syncSaveButtonState(); };
    if (randomBtn && nameInput) {
        randomBtn.onclick = function (e) {
            if (e) e.stopPropagation();
            var candidates = randomNames.filter(function (n) { return n !== nameInput.value; });
            var picked = candidates[Math.floor(Math.random() * candidates.length)] || 'Trại Viên';
            nameInput.value = picked;
            tempPlayerName = picked;
            syncSaveButtonState();
            playSound('tap');
        };
    }

    function bindAvatarClicks() {
        if (!gridEl) return;
        gridEl.querySelectorAll('.profile-avatar-tile').forEach(function (tile) {
            tile.onclick = function (e) {
                if (e) e.stopPropagation();
                if (tile.getAttribute('data-locked') === '1') {
                    var avId = tile.getAttribute('data-avatar-id');
                    var ms = getProfileAvatarMilestone(avId);
                    if (typeof showToast === 'function' && ms) {
                        showToast('Vượt qua ' + ms.label + ' để mở khóa Avatar ' + ms.avatarTitle + '!');
                    }
                    if (typeof playSound === 'function') playSound('tap');
                    return;
                }
                var imgSrc = tile.getAttribute('data-avatar-img');
                if (!imgSrc) return;
                tempSelectedAvatar = imgSrc;
                gridEl.innerHTML = buildAvatarGridHtml(tempSelectedAvatar);
                bindAvatarClicks();
                syncSaveButtonState();
                playSound('tap');
            };
        });
    }
    bindAvatarClicks();

    if (saveBtn) {
        saveBtn.onclick = function (e) {
            if (e) { e.preventDefault(); e.stopPropagation(); }
            var finalName = (nameInput ? String(nameInput.value || '').trim() : tempPlayerName) || currentSavedName;
            if (typeof SAVE !== 'undefined' && SAVE) {
                SAVE.playerAvatar = tempSelectedAvatar;
                SAVE.playerName = finalName;
                saveGame();
            }
            updatePlayerAvatarHUD();
            playSound('click');
            closeModal();
        };
    }
    if (cancelBtn) cancelBtn.onclick = closeModal;
}

// ---------- LEVEL-UP CHEST (6-FRAME ANIMATION) ----------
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
            if (chestBadge) chestBadge.style.display = 'none';
        }
    }
    updateMyCampNotifyBadge();
}

function triggerLevelUp(newLevel, opts) {
    currentLevel = newLevel;
    if (!(opts && opts.silent)) {
        playSound('win');
    }
    updatePlayerAvatarHUD();
    updateStarChestUI();
    updateUIStats();
    var lvBadge = document.getElementById('current-lv-badge');
    if (lvBadge) {
        lvBadge.classList.remove('lv-badge-levelup-pulse');
        void lvBadge.offsetWidth;
        lvBadge.classList.add('lv-badge-levelup-pulse');
    }
    if (typeof showToast === 'function') {
        showToast('Thăng cấp Lv.' + newLevel + '! Rương thưởng mới đã chờ sẵn ở Trại Của Tôi!');
    }
}

function claimNextLevelChestFromHome(btnEl) {
    if (document.getElementById('star-chest-opening-overlay') || document.getElementById('modal-overlay')) return;
    var pLv = Math.max(1, parseInt((typeof SAVE !== 'undefined' && SAVE && SAVE.playerLevel) || 1, 10));
    var unclaimed = getUnclaimedLevelChests(pLv);
    if (unclaimed.length === 0) {
        playSound('tap');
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
            setTimeout(function () { if (tip && tip.parentNode) tip.remove(); }, 1500);
        }
        return;
    }

    var claimLv = unclaimed[0];
    var ecoScaleChest = (typeof window.getCampEconomyScale === 'function') ? window.getCampEconomyScale() : 1;
    var rwCards = Math.max(15, Math.round((22 * ecoScaleChest) / 5) * 5);
    var rwGems = (claimLv % 5 === 0) ? 8 : 3;
    var rwBoosterCount = 1; // +1 Gợi ý Mahjong!
    var nextExpNeeded = (typeof getExpRequiredForLevel === 'function') ? getExpRequiredForLevel(pLv) : 195;

    openLevelChestRewardOverlay(claimLv, rwBoosterCount, rwCards, rwGems, nextExpNeeded, function (shouldOpenNext) {
        updateUIStats();
        updatePlayerAvatarHUD();
        updateStarChestUI();
        if (typeof window.MAHJONG !== 'undefined' && typeof window.MAHJONG.refreshHud === 'function') {
            window.MAHJONG.refreshHud();
        }
        if (shouldOpenNext) {
            var curLv = Math.max(1, parseInt((typeof SAVE !== 'undefined' && SAVE && SAVE.playerLevel) || 1, 10));
            if (getUnclaimedLevelChests(curLv).length > 0) {
                setTimeout(function () { claimNextLevelChestFromHome(btnEl); }, 120);
            }
        }
    });
}

function openLevelChestRewardOverlay(claimLv, boosterRw, cardRw, gemRw, nextExpNeeded, onCloseCallback) {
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
    chestFrames.forEach(function (src) { var pre = new Image(); pre.src = src; });

    var pLvNow = Math.max(1, parseInt((typeof SAVE !== 'undefined' && SAVE && SAVE.playerLevel) || 1, 10));
    var totalUnclaimedNow = getUnclaimedLevelChests(pLvNow).length;
    var expLabel = (typeof nextExpNeeded === 'number' && nextExpNeeded > 0) ? nextExpNeeded.toLocaleString('vi-VN') : '0';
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
            '<div class="star-chest-progress-line"><span>Level ' + claimLv + '</span></div>' +
            '<div class="star-chest-card" id="star-chest-card">' +
                '<div class="star-chest-rewards-row is-visible" id="star-chest-rewards-row">' +
                    '<div class="star-chest-rw-inline" id="star-chest-rw-0"><span class="rw-plus">+' + boosterRw + '</span><img src="assets/images_webp/mahjong/icon_hint.webp" alt="Gợi ý"></div>' +
                    '<div class="star-chest-rw-inline" id="star-chest-rw-1"><span class="rw-plus">+' + cardRw.toLocaleString('vi-VN') + '</span><img src="assets/images_webp/mahjong/icon_mj_pairs.webp" alt="Thẻ"></div>' +
                    '<div class="star-chest-rw-inline" id="star-chest-rw-2"><span class="rw-plus">+' + gemRw + '</span><img src="assets/images_webp/ui/icon_ruby.webp" alt="Kim Cương"></div>' +
                '</div>' +
                '<div class="star-chest-hero-wrap">' +
                    '<div class="star-chest-glow-ring" id="star-chest-glow-ring"></div>' +
                    '<div class="star-chest-shockwave" id="star-chest-shockwave" aria-hidden="true"></div>' +
                    '<canvas id="star-chest-fx-canvas" class="star-chest-fx-canvas" width="320" height="320" aria-hidden="true"></canvas>' +
                    '<img id="star-chest-hero-img" class="star-chest-hero-img is-bouncing" src="' + chestFrames[0] + '" alt="Rương Tăng Cấp">' +
                '</div>' +
                '<div class="star-chest-next-line" id="star-chest-next-line">' + nextLineHtml + '</div>' +
            '</div>' +
            '<div class="star-chest-tap-hint is-visible" id="star-chest-tap-hint">Chạm vào rương để mở quà!</div>' +
        '</div>';
    document.body.appendChild(overlay);

    var heroImg = overlay.querySelector('#star-chest-hero-img');
    var glowRing = overlay.querySelector('#star-chest-glow-ring');
    var shockwave = overlay.querySelector('#star-chest-shockwave');
    var tapHint = overlay.querySelector('#star-chest-tap-hint');
    var rwItems = [
        overlay.querySelector('#star-chest-rw-0'),
        overlay.querySelector('#star-chest-rw-1'),
        overlay.querySelector('#star-chest-rw-2')
    ];

    var openStep = 0, tapLocked = false, canBackdropClose = false, rewardCredited = false;

    function creditCurrentChestRewards() {
        if (rewardCredited) return;
        rewardCredited = true;
        if (!SAVE.claimedLevelChests || typeof SAVE.claimedLevelChests !== 'object') SAVE.claimedLevelChests = {};
        if (!SAVE.claimedLevelChests[claimLv]) {
            SAVE.claimedLevelChests[claimLv] = true;
            playerGems += gemRw;
            SAVE.gems = playerGems;
            if (!SAVE.mahjong) SAVE.mahjong = { level: 1, highestCleared: 0, boosters: { undo: 3, shuffle: 3, hint: 3 } };
            if (!SAVE.mahjong.boosters) SAVE.mahjong.boosters = { undo: 3, shuffle: 3, hint: 3 };
            SAVE.mahjong.boosters.hint = (SAVE.mahjong.boosters.hint || 0) + boosterRw;
            SAVE.mahjong.boosters.shuffle = (SAVE.mahjong.boosters.shuffle || 0) + boosterRw;
            if (cardRw > 0 && typeof window.advanceCampQuestCards === 'function') {
                window.advanceCampQuestCards(cardRw, { silentFly: true });
            } else if (cardRw > 0) {
                SAVE.cards = (SAVE.cards || 0) + cardRw;
            }
            saveGame();
        }
        updateUIStats();
        updatePlayerAvatarHUD();
        updateStarChestUI();
    }

    function runChestOpenFrames(stepNum) {
        if (!document.body.contains(overlay) || !heroImg) return;
        heroImg.classList.remove('is-bouncing', 'is-opened', 'is-step-pop');
        heroImg.src = chestFrames[0];
        void heroImg.offsetWidth;
        heroImg.classList.add('is-step-pop');
        [1, 2, 3, 4].forEach(function (fi) {
            setTimeout(function () { if (document.body.contains(overlay) && heroImg) heroImg.src = chestFrames[fi]; }, fi * 45);
        });
        setTimeout(function () {
            if (!document.body.contains(overlay) || !heroImg) return;
            heroImg.src = chestFrames[5];
            heroImg.classList.remove('is-step-pop');
            heroImg.classList.add('is-opened');
            if (rwItems[stepNum - 1]) rwItems[stepNum - 1].classList.add('is-revealed');
            if (shockwave) {
                shockwave.classList.remove('is-active');
                void shockwave.offsetWidth;
                shockwave.classList.add('is-active');
            }

            if (stepNum === 1) {
                playSound('bonus');
                if (tapHint) tapHint.textContent = 'Chạm vào rương để nhận quà tiếp (1/3)';
            } else if (stepNum === 2) {
                playSound('bonus');
                spawnFlyingCurrency(heroImg, 'cards', cardRw);
                if (tapHint) tapHint.textContent = 'Chạm vào rương để nhận quà cuối (2/3)';
            } else if (stepNum === 3) {
                if (glowRing) glowRing.classList.add('is-burst');
                playSound('win');
                creditCurrentChestRewards();
                spawnFlyingCurrency(heroImg, 'ruby', gemRw);
                var curPLv = Math.max(1, parseInt((SAVE && SAVE.playerLevel) || 1, 10));
                var remChests = getUnclaimedLevelChests(curPLv);
                if (tapHint) {
                    tapHint.textContent = remChests.length > 0
                        ? ('Chạm bất kỳ đâu để mở tiếp Rương Level ' + remChests[0] + '!')
                        : 'Đã nhận đủ quà! Chạm bất kỳ đâu để đóng';
                }
                setTimeout(function () { if (document.body.contains(overlay)) canBackdropClose = true; }, 320);
            }
            tapLocked = false;
        }, 225);
    }

    overlay.addEventListener('click', function (e) {
        if (e) { e.stopPropagation(); e.preventDefault(); }
        if (!document.body.contains(overlay) || tapLocked) return;
        if (openStep >= 3) {
            if (canBackdropClose) {
                var curLvCheck = Math.max(1, parseInt((SAVE && SAVE.playerLevel) || 1, 10));
                var hasMore = getUnclaimedLevelChests(curLvCheck).length > 0;
                if (overlay.parentNode) overlay.remove();
                updateStarChestUI();
                if (typeof onCloseCallback === 'function') onCloseCallback(hasMore);
            }
            return;
        }
        tapLocked = true;
        openStep++;
        runChestOpenFrames(openStep);
    });
}

// ---------- SHOPS ----------
function openGemShop() {
    if (typeof showGemShopModal !== 'function') return;
    var curCards = (typeof window.getLivePlayerCards === 'function')
        ? window.getLivePlayerCards()
        : ((typeof SAVE !== 'undefined' && SAVE && typeof SAVE.cards === 'number') ? SAVE.cards : 0);
    showGemShopModal({
        gems: playerGems,
        cards: curCards,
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
                ? GAME_CONFIG.adRewards.dailyGift.amount : 2;
            playerGems += amt;
            updateUIStats();
            saveGame();
            playSound('coin');
            spawnFlyingCurrency(document.getElementById('btn-gem-shop') || document.body, 'ruby', amt);
            showToast('Đã nhận +' + amt + ' Kim Cương hằng ngày!');
            openGemShop();
        },
        onWatchAd: function () {
            if (getAdsLeft('gem') <= 0) {
                showToast('Hết lượt nhận Kim cương hôm nay!');
                return;
            }
            var amt = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.adRewards && GAME_CONFIG.adRewards.gem)
                ? GAME_CONFIG.adRewards.gem.amount : 2;
            simulateWatchAd('Tài Trợ Kim Cương (+' + amt + ' Kim cương)', function () {
                consumeAd('gem');
                playerGems += amt;
                updateUIStats();
                saveGame();
                playSound('win');
                spawnFlyingCurrency(document.getElementById('btn-gem-shop') || document.body, 'ruby', amt);
                showToast('Nhận +' + amt + ' Kim cương tài trợ!');
            });
        }
    });
}

function openCoinShop() {
    if (typeof showToast === 'function') {
        showToast('Thẻ kiếm từ Camping Mahjong, Điểm danh & vuốt ve thú cưng để tự động dựng & nâng cấp Trại!');
    }
}

function openEnergyShop() {
    openGemShop();
}

// Export globals for camp.js, minigame_honey.js, firebase-sync.js, etc.
window.updateUIStats = updateUIStats;
window.updateBookBadge = updateBookBadge;
window.updateMyCampNotifyBadge = updateMyCampNotifyBadge;
window.updateDailyPassUI = updateDailyPassUI;
window.updateStarChestUI = updateStarChestUI;
window.updatePlayerAvatarHUD = updatePlayerAvatarHUD;
window.getUnclaimedLevelChests = getUnclaimedLevelChests;
window.triggerLevelUp = triggerLevelUp;
window.claimNextLevelChestFromHome = claimNextLevelChestFromHome;
window.openCampJourneyModal = openCampJourneyModal;
window.openGemShop = openGemShop;
window.openCoinShop = openCoinShop;
window.openEnergyShop = openEnergyShop;
window.playSound = playSound;
window.playCoinChime = playCoinChime;
window.startBgm = startBgm;
window.stopBgm = stopBgm;
window.updateBgmPlayback = updateBgmPlayback;
window.initAudio = initAudio;
window.triggerVibrate = triggerVibrate;
window.safeAnimate = safeAnimate;
window.triggerParticleBurst = triggerParticleBurst;
window.showFloatingBadge = showFloatingBadge;
window.spawnFlyingCurrency = spawnFlyingCurrency;
window.getSelectedPlayerAvatarImg = getSelectedPlayerAvatarImg;

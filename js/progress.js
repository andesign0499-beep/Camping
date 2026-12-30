// ==========================================
// TIẾN TRÌNH, LƯU GAME, CÂN BẰNG KINH TẾ, SỔ TAY 72 VẬT PHẨM & KHU CẮM TRẠI
// ==========================================

// ---------- LƯU / TẢI (localStorage) ----------
var SAVE_KEY = 'mergeCamping_save_v1';
var LAST_SCREEN_KEY = 'mergeCamping_lastScreen';
var ECON_VERSION = 4; // v4: Tăng đơn vị Vàng ×10 toàn game (nhân 10 giá & thưởng Vàng, giữ nguyên tỷ lệ cân bằng)

function saveLastActiveScreen(screenName) {
    var val = (screenName === 'mahjong') ? 'mahjong' : 'camp';
    try { localStorage.setItem(LAST_SCREEN_KEY, val); } catch (e) {}
    if (typeof SAVE !== 'undefined' && SAVE) {
        if (SAVE.lastActiveScreen !== val) {
            SAVE.lastActiveScreen = val;
            if (typeof saveGame === 'function') saveGame(true);
        }
    }
}

function getLastActiveScreen() {
    try {
        var stored = localStorage.getItem(LAST_SCREEN_KEY);
        if (stored === 'mahjong' || stored === 'camp') return stored;
    } catch (e) {}
    if (typeof SAVE !== 'undefined' && SAVE && (SAVE.lastActiveScreen === 'mahjong' || SAVE.lastActiveScreen === 'camp')) {
        return SAVE.lastActiveScreen;
    }
    return 'camp';
}
if (typeof window !== 'undefined') {
    window.saveLastActiveScreen = saveLastActiveScreen;
    window.getLastActiveScreen = getLastActiveScreen;
}

// ---------- NĂNG LƯỢNG DÙNG CHUNG GIỮA CÁC MÀN (PERSISTENT ENERGY) ----------
// Năng lượng đọc từ js/config.js. Người chơi bắt đầu với startEnergy,
// đủ chơi liên tục Level 1 → 4; từ Level 5 cần xem quảng cáo, dùng Kim cương hoặc chờ hồi.
var START_ENERGY = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy.startEnergy : 80;
var MAX_ENERGY_BASE = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy.maxEnergyBase : 70;
var MAX_ENERGY_PER_LEVEL = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy.maxEnergyPerLevel : 4;
var MAX_ENERGY_CAP = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy.maxEnergyCap : 200;
var ENERGY_REGEN_SEC = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy.regenIntervalSec : 30;

function getTotalStars() {
    var totalStars = 0;
    if (typeof SAVE !== 'undefined' && SAVE && SAVE.stars) {
        Object.keys(SAVE.stars).forEach(function (k) { totalStars += SAVE.stars[k] || 0; });
    }
    return totalStars;
}

function getEnergyRegenSec() {
    return (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy.regenIntervalSec : ENERGY_REGEN_SEC;
}

// Năng lượng tối đa tăng theo Cấp người chơi (playerLevel), không còn phụ thuộc hệ thống Sao màn chơi cũ
function getMaxEnergy() {
    var pLv = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : 1;
    var base = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy.maxEnergyBase : MAX_ENERGY_BASE;
    var perLv = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy.maxEnergyPerLevel : MAX_ENERGY_PER_LEVEL;
    var cap = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy.maxEnergyCap : MAX_ENERGY_CAP;
    return Math.min(cap, base + Math.max(0, pLv - 1) * perLv);
}

// Trần năng lượng tràn khi nhận thưởng (Ads, Rương, Lên cấp...) — cho phép vượt bình tự hồi
function getEnergyOverflowCap() {
    return (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy && GAME_CONFIG.energy.overflowCap) ? GAME_CONFIG.energy.overflowCap : 999;
}

function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
}

function generatePlayerId() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var code = '';
    for (var i = 0; i < 6; i++) {
        code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return 'CAMP-' + code;
}

function defaultSave() {
    var initCoins = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.initialProfile) ? GAME_CONFIG.initialProfile.coins : 0;
    var initGems = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.initialProfile) ? GAME_CONFIG.initialProfile.gems : 8;
    var initEnergy = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energy) ? GAME_CONFIG.energy.startEnergy : START_ENERGY;
    return {
        playerId: generatePlayerId(),
        googleUser: null,
        currentBoardState: null,
        level: 1,
        maxLevel: 1,
        playerLevel: 1,
        playerExp: 0,
        persistentBoard: null,
        totalOrdersDelivered: 0,
        coins: initCoins,
        cards: 0,
        gems: initGems,
        energy: initEnergy,
        econVer: ECON_VERSION,
        stars: {},
        discovered: {},
        claimedBook: {},
        claimedLevelChests: {},
        claimedBookChains: {},
        dailyPass: null,
        ownedPets: ['character01'],
        activePet: 'character01',
        ownedLocations: ['loc_dongdo'],
        activeLocation: 'loc_dongdo',
        activeCampChapter: 1,
        unlockedCampChapters: [1],
        ownedDecors: [],
        activeDecors: [],
        campItems: [],
        campItemsMigrated: false,
        campQuestProgress: 0,
        campPendingEquip: [],
        campPendingReveal: [],
        myCampEquipped: {},
        myCampUnequipped: {},
        myCampManualEquipped: {},
        claimedStarChests: [],
        questStars: 0,
        powerBoost: 1,
        campStorage: [],
        campStorageCap: 4,
        campStorageAdProgress: {},
        minigameTickets: { honey: 0, honeyStage: 1, honeyWins: 0, honeyBestTimeSec: 0 },
        mahjong: { level: 1, highestCleared: 0, boosters: { undo: 3, shuffle: 3, hint: 3 }, dailyDoneDate: '', dailyTrophies: 0, totalPairsMatched: 0 },
        lastActiveScreen: 'camp',
        onboarding: null,
        starterPackBought: false,
        ads: { day: todayKey(), energy: 0, gem: 0, coin: 0, mystery: 0, bubble: 0, rescue: 0, dailyGemClaimed: false },
        settings: {
            sound: true,
            bgm: true,
            vibrate: true,
            unlockAllLevels: false,
            showTestTool: false,
            lang: (typeof I18N !== 'undefined') ? I18N.currentLang : 'vi'
        },
        petOrderGroups: [],
        lastEnergyTs: Date.now(),
        lastPetRewardTime: 0,
        recentOrdersHistory: [],
        recentBranchHistory: [],
        lastOrderedLevelByBranch: {},
        slot1BranchLevelMap: {},
        slot1RecentBranches: [],
        slot1CompletedIds: [],
        slot1ChairRepeat: null,
        slot1RestCooldown: 0,
        itemCompletedCounts: {},
        allHistoricalOrderedItems: [],
        npcQuestCursor: {}
    };
}

function loadSave() {
    try {
        var raw = localStorage.getItem(SAVE_KEY);
        if (raw) {
            var parsed = JSON.parse(raw);
            var s = Object.assign(defaultSave(), parsed);
            if (!Array.isArray(s.petOrderGroups)) s.petOrderGroups = [];
            if (s.settings && typeof I18N !== 'undefined') {
                var explicit = (typeof localStorage !== 'undefined') ? localStorage.getItem('camping_lang_explicit') : null;
                if (explicit === '1') {
                    var storedLang = (typeof localStorage !== 'undefined') ? localStorage.getItem('camping_language') : null;
                    I18N.currentLang = storedLang || s.settings.lang || 'vi';
                } else {
                    I18N.currentLang = 'vi';
                    try {
                        if (typeof localStorage !== 'undefined') {
                            localStorage.setItem('camping_language', 'vi');
                        }
                    } catch (e) {}
                }
                s.settings.lang = I18N.currentLang;
            }
            if (!s.playerId) s.playerId = generatePlayerId();
            if (!s.googleUser || typeof s.googleUser !== 'object') s.googleUser = null;
            if (s.currentBoardState && typeof s.currentBoardState !== 'object') s.currentBoardState = null;
            if (typeof s.playerLevel !== 'number' || s.playerLevel < 1) s.playerLevel = s.level || 1;
            if (typeof s.playerExp !== 'number' || s.playerExp < 0) s.playerExp = 0;
            if (typeof s.totalOrdersDelivered !== 'number') s.totalOrdersDelivered = 0;
            if (s.persistentBoard && typeof s.persistentBoard !== 'object') s.persistentBoard = null;

            // Tự động chuyển đổi sang cấu hình bàn cờ mới nhất (layoutVersion 8: Ô đá khóa theo cấp độ 3, 5, 7, 11, 15, 18 sử dụng board_cell_rock_lock.png)
            var targetLayoutVer = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.initialBoard && GAME_CONFIG.initialBoard.layoutVersion) || 8;
            if (s.persistentBoard && s.persistentBoard.layoutVersion !== targetLayoutVer) {
                s.persistentBoard = null;
                s.currentBoardState = null;
                s.petOrderGroups = [];
                s.totalOrdersDelivered = 0;
                s.playerLevel = 1;
                s.level = 1;
                s.playerExp = 0;
                s.claimedLevelChests = {};
            }
            if (!s.stars || typeof s.stars !== 'object') s.stars = {};
            if (!s.discovered || typeof s.discovered !== 'object') s.discovered = {};
            if (!s.claimedBook || typeof s.claimedBook !== 'object') s.claimedBook = {};
            if (!s.claimedBookChains || typeof s.claimedBookChains !== 'object') s.claimedBookChains = {};
            if (!s.claimedLevelChests || typeof s.claimedLevelChests !== 'object') {
                s.claimedLevelChests = {};
            } else {
                Object.keys(s.claimedLevelChests).forEach(function (k) {
                    var kLv = parseInt(k, 10);
                    if (isNaN(kLv) || kLv < 2 || kLv > (s.playerLevel || 1)) {
                        delete s.claimedLevelChests[k];
                    }
                });
            }
            if (s.dailyPass && typeof s.dailyPass !== 'object') s.dailyPass = null;
            if (!s.ads || typeof s.ads !== 'object') s.ads = defaultSave().ads;
            var validPetIds = (typeof PET_CHARACTERS !== 'undefined' && Array.isArray(PET_CHARACTERS))
                ? PET_CHARACTERS.map(function (p) { return p.id; })
                : ['character01', 'character04', 'character03', 'character10', 'character07', 'character06'];
            if (!Array.isArray(s.ownedPets) || !s.ownedPets.length) {
                s.ownedPets = ['character01'];
            } else {
                s.ownedPets = s.ownedPets.filter(function (id) { return validPetIds.indexOf(id) !== -1; });
                if (s.ownedPets.indexOf('character01') === -1) s.ownedPets.unshift('character01');
            }
            if (!s.activePet || validPetIds.indexOf(s.activePet) === -1) s.activePet = 'character01';
            if (typeof s.lastPetRewardTime !== 'number') s.lastPetRewardTime = 0;
            if (!Array.isArray(s.recentOrdersHistory)) s.recentOrdersHistory = [];
            if (!Array.isArray(s.recentBranchHistory)) s.recentBranchHistory = [];
            if (!s.slot1BranchLevelMap || typeof s.slot1BranchLevelMap !== 'object') s.slot1BranchLevelMap = {};
            if (!Array.isArray(s.slot1RecentBranches)) s.slot1RecentBranches = [];
            if (!Array.isArray(s.slot1CompletedIds)) s.slot1CompletedIds = [];
            if (s.slot1ChairRepeat && (typeof s.slot1ChairRepeat !== 'object' || !s.slot1ChairRepeat.itemId)) s.slot1ChairRepeat = null;
            if (typeof s.slot1RestCooldown !== 'number' || s.slot1RestCooldown < 0) s.slot1RestCooldown = 0;
            if (!s.itemCompletedCounts || typeof s.itemCompletedCounts !== 'object') s.itemCompletedCounts = {};
            if (typeof s.cards !== 'number' || !isFinite(s.cards) || s.cards < 0) s.cards = 0;
            if (typeof s.campQuestProgress !== 'number' || !isFinite(s.campQuestProgress) || s.campQuestProgress < 0) s.campQuestProgress = 0;
            if (!Array.isArray(s.campPendingEquip)) s.campPendingEquip = [];
            if (!Array.isArray(s.campPendingReveal)) s.campPendingReveal = [];
            if (!s.npcQuestCursor || typeof s.npcQuestCursor !== 'object') s.npcQuestCursor = {};
            if (!Array.isArray(s.allHistoricalOrderedItems)) s.allHistoricalOrderedItems = [];
            if (Array.isArray(s.slot1CompletedIds)) {
                s.slot1CompletedIds.forEach(function (id) {
                    if (id && s.allHistoricalOrderedItems.indexOf(id) === -1) s.allHistoricalOrderedItems.push(id);
                });
            }
            if (Array.isArray(s.recentOrdersHistory)) {
                s.recentOrdersHistory.forEach(function (id) {
                    if (id && s.allHistoricalOrderedItems.indexOf(id) === -1) s.allHistoricalOrderedItems.push(id);
                });
            }
            var maxSensibleLv = (typeof getProgressCap === 'function')
                ? getProgressCap(s.totalOrdersDelivered || 0, s.playerLevel || 1)
                : Math.min(12, Math.floor((s.totalOrdersDelivered || 0) / 3) + 4);
            if (!s.lastOrderedLevelByBranch || typeof s.lastOrderedLevelByBranch !== 'object') {
                s.lastOrderedLevelByBranch = {};
            } else {
                Object.keys(s.lastOrderedLevelByBranch).forEach(function (k) {
                    if (typeof s.lastOrderedLevelByBranch[k] === 'number' && s.lastOrderedLevelByBranch[k] > maxSensibleLv) {
                        s.lastOrderedLevelByBranch[k] = Math.max(2, maxSensibleLv - 1);
                    }
                });
            }
            if (!Array.isArray(s.petOrderGroups)) {
                s.petOrderGroups = [];
            } else {
                // Giữ nguyên 100% danh sách nhóm nhiệm vụ hợp lệ đang thực hiện của người chơi khi nạp lại save.
                // Tuyệt đối không xóa bỏ hay tái tạo nhiệm vụ khi reload trang thiết bị!
                s.petOrderGroups = s.petOrderGroups.filter(function (g) {
                    return g && Array.isArray(g.orders) && g.orders.length > 0 && g.orders.every(function (o) {
                        return o && typeof o.id === 'string' && o.id.length > 0;
                    });
                });
            }
            if (!Array.isArray(s.ownedLocations) || !s.ownedLocations.length) s.ownedLocations = ['loc_dongdo'];
            s.ownedLocations = s.ownedLocations.filter(function (id) { return id !== 'loc_doibu'; });
            if (!s.ownedLocations.includes('loc_dongdo')) s.ownedLocations.unshift('loc_dongdo');
            if (!s.activeLocation || s.activeLocation === 'loc_doibu') s.activeLocation = 'loc_dongdo';
            if (typeof s.activeCampChapter !== 'number' || s.activeCampChapter < 1) s.activeCampChapter = 1;
            if (!Array.isArray(s.unlockedCampChapters) || !s.unlockedCampChapters.length) s.unlockedCampChapters = [1];
            if (s.unlockedCampChapters.indexOf(1) === -1) s.unlockedCampChapters.unshift(1);
            if (!Array.isArray(s.ownedDecors)) s.ownedDecors = [];
            if (!Array.isArray(s.activeDecors)) s.activeDecors = s.ownedDecors.slice();
            if (!Array.isArray(s.campItems)) s.campItems = [];
            if (!s.myCampEquipped || typeof s.myCampEquipped !== 'object') {
                s.myCampEquipped = {};
            }
            if (!s.myCampUnequipped || typeof s.myCampUnequipped !== 'object') {
                s.myCampUnequipped = {};
            }
            if (!s.myCampManualEquipped || typeof s.myCampManualEquipped !== 'object') {
                s.myCampManualEquipped = {};
            }
            if (!Array.isArray(s.claimedStarChests)) s.claimedStarChests = [];
            if (typeof s.questStars !== 'number' || s.questStars < 0) s.questStars = 0;
            if (s.powerBoost !== 2) s.powerBoost = 1;
            if (!Array.isArray(s.campStorage)) s.campStorage = [];
            if (typeof s.campStorageCap !== 'number' || s.campStorageCap < 4) {
                s.campStorageCap = Math.max(4, Array.isArray(s.campStorage) ? s.campStorage.length : 4);
            }
            if (s.campStorageCap > 12) s.campStorageCap = 12;
            if (!s.campStorageAdProgress || typeof s.campStorageAdProgress !== 'object') {
                s.campStorageAdProgress = {};
            }
            if (!s.minigameTickets || typeof s.minigameTickets !== 'object') {
                s.minigameTickets = { honey: 0, honeyStage: 1 };
            }
            if (typeof s.minigameTickets.honey !== 'number' || s.minigameTickets.honey < 0) {
                s.minigameTickets.honey = 0;
            }
            if (typeof s.minigameTickets.honeyStage !== 'number' || s.minigameTickets.honeyStage < 1) {
                s.minigameTickets.honeyStage = 1;
            }
            if (!s.mahjong || typeof s.mahjong !== 'object') {
                s.mahjong = { level: 1, highestCleared: 0, boosters: { undo: 3, shuffle: 3, hint: 3 }, dailyDoneDate: '', dailyTrophies: 0, totalPairsMatched: 0 };
            }
            if (s.onboarding && typeof s.onboarding !== 'object') {
                s.onboarding = null;
            }
            if (!s.campItemsMigrated) {
                s.campItemsMigrated = true;
                var hasOrdersTable = (typeof PROCEDURAL_LEVEL_ORDERS !== 'undefined' && PROCEDURAL_LEVEL_ORDERS);
                Object.keys(s.stars).forEach(function (lvStr) {
                    var lvNum = parseInt(lvStr, 10);
                    if (s.stars[lvStr] > 0) {
                        var orders = hasOrdersTable ? PROCEDURAL_LEVEL_ORDERS[lvNum] : null;
                        if (!orders && typeof RAW_LEVELS !== 'undefined' && Array.isArray(RAW_LEVELS)) {
                            var row = RAW_LEVELS.find(function(r) { return r[0] === lvNum; });
                            if (row && Array.isArray(row[6])) orders = row[6];
                        }
                        if (Array.isArray(orders)) {
                            orders.forEach(function (oId) {
                                var parts = String(oId).split('_lv');
                                var itemLv = parts.length === 2 ? parseInt(parts[1], 10) || 1 : 1;
                                s.campItems.push({
                                    uid: 'camp_init_' + lvNum + '_' + Math.random().toString(36).substr(2, 7),
                                    id: oId,
                                    level: itemLv,
                                    name: getItemCleanName(oId),
                                    fromLevel: lvNum,
                                    addedAt: Date.now()
                                });
                            });
                        }
                    }
                });
            }
            s.settings = Object.assign(defaultSave().settings, parsed.settings || {});
            // Đảm bảo nhạc nền mặc định là TẮT (trừ khi người chơi đã chủ động bấm BẬT trong Cài đặt)
            if (s.settings && !s.settings.bgmUserToggled) {
                s.settings.bgm = false;
            }
            if (typeof s.gems !== 'number') s.gems = 8;
            if (typeof s.lastEnergyTs !== 'number') s.lastEnergyTs = Date.now();
            // Chuyển đổi save sang nền kinh tế Vàng ×10 (v4): chỉ nhân 10 số Vàng hiện có, giữ nguyên Kim Cương & tiến trình
            if (s.econVer !== ECON_VERSION) {
                var prevVer = s.econVer || 0;
                s.econVer = ECON_VERSION;
                var defCoins = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.initialProfile) ? GAME_CONFIG.initialProfile.coins : 0;
                if (prevVer === 3) {
                    s.coins = Math.max(defCoins, Math.round((s.coins || 0) * 10));
                } else {
                    s.coins = Math.max(defCoins, Math.round((s.coins || 0) * 10));
                    s.gems = Math.min(Math.max(s.gems || 8, 8), 50);
                    s.energy = START_ENERGY;
                    s.lastEnergyTs = Date.now();
                }
            }
            if (typeof s.energy !== 'number' || isNaN(s.energy)) s.energy = START_ENERGY;

            // Giới hạn cấp độ tối đa của game là 60 màn (3 Chặng x 20 màn)
            var MAX_GAME_LEVEL = 60;
            if (s.maxLevel > MAX_GAME_LEVEL) s.maxLevel = MAX_GAME_LEVEL;
            if (s.level > MAX_GAME_LEVEL) s.level = MAX_GAME_LEVEL;
            if (s.currentBoardState && s.currentBoardState.level > MAX_GAME_LEVEL) {
                s.currentBoardState.level = MAX_GAME_LEVEL;
            }
            if (s.stars && typeof s.stars === 'object') {
                Object.keys(s.stars).forEach(function (k) {
                    if (parseInt(k, 10) > MAX_GAME_LEVEL) delete s.stars[k];
                });
            }

            return s;
        }
    } catch (e) { console.log(e); }
    return defaultSave();
}

var SAVE = loadSave();

// Cơ chế Debounce lưu trữ tối ưu: giữ cập nhật tức thì trên RAM (0ms)
// và hoãn ghi đĩa localStorage (800ms) để triệt tiêu hiện tượng lag/giật khi bấm liên tục.
var _saveDebounceTimer = null;
var _hasPendingSave = false;

function flushSave() {
    if (_saveDebounceTimer) {
        clearTimeout(_saveDebounceTimer);
        _saveDebounceTimer = null;
    }
    if (_hasPendingSave && typeof localStorage !== 'undefined') {
        try {
            localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE));
            _hasPendingSave = false;
        } catch (e) {
            console.warn('Lỗi ghi saveGame:', e);
        }
    }
}

function saveGame(immediate) {
    _hasPendingSave = true;
    if (immediate) {
        flushSave();
        if (typeof FIREBASE_SYNC !== 'undefined' && FIREBASE_SYNC.isConfigured() && FIREBASE_SYNC.getCurrentUser()) {
            FIREBASE_SYNC.debouncedSave(1000);
        }
        return;
    }
    if (!_saveDebounceTimer) {
        _saveDebounceTimer = setTimeout(function () {
            flushSave();
        }, 800);
    }
    if (typeof FIREBASE_SYNC !== 'undefined' && FIREBASE_SYNC.isConfigured() && FIREBASE_SYNC.getCurrentUser()) {
        FIREBASE_SYNC.debouncedSave(1500);
    }
}

// Tự động ghi ngay lập tức khi người chơi rời khỏi tab hoặc đóng trình duyệt
if (typeof window !== 'undefined') {
    window.addEventListener('beforeunload', flushSave);
    window.addEventListener('pagehide', flushSave);
    if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', function () {
            if (document.visibilityState === 'hidden') {
                flushSave();
            }
        });
    }
}

function resetSave() {
    var oldPlayerId = SAVE ? SAVE.playerId : null;
    SAVE = defaultSave();
    if (oldPlayerId) SAVE.playerId = oldPlayerId; // Giữ nguyên ID người chơi khi reset dữ liệu
    try { localStorage.removeItem(LAST_SCREEN_KEY); } catch (e) {}
    saveGame(true);
}

// ---------- ĐỒNG BỘ ĐÁM MÂY & TÀI KHOẢN GOOGLE (CLOUD SYNC) ----------
var CLOUD_STORAGE_KEY_PREFIX = 'mergeCamping_cloud_';

function syncSaveToCloud(customUser, callback) {
    var user = customUser || (SAVE && SAVE.googleUser);
    if (!user || !user.email) return false;
    try {
        var cloudKey = CLOUD_STORAGE_KEY_PREFIX + encodeURIComponent(user.email.toLowerCase().trim());
        var payload = {
            version: 1,
            savedAt: Date.now(),
            playerId: SAVE.playerId,
            googleUser: user,
            saveData: JSON.parse(JSON.stringify(SAVE))
        };
        localStorage.setItem(cloudKey, JSON.stringify(payload));
        if (SAVE.googleUser) {
            SAVE.googleUser.lastSynced = Date.now();
            try { localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) {}
        }
        // Đồng thời đẩy lên Firebase Firestore nếu đã cấu hình
        if (typeof FIREBASE_SYNC !== 'undefined' && FIREBASE_SYNC.isConfigured() && FIREBASE_SYNC.getCurrentUser()) {
            FIREBASE_SYNC.save(SAVE, user, callback);
        } else if (callback) {
            callback(true);
        }
        return true;
    } catch (e) {
        console.error('Cloud save failed:', e);
        if (callback) callback(false, e);
        return false;
    }
}

function restoreSaveFromCloud(email) {
    if (!email) return null;
    try {
        var cloudKey = CLOUD_STORAGE_KEY_PREFIX + encodeURIComponent(email.toLowerCase().trim());
        var raw = localStorage.getItem(cloudKey);
        if (!raw) return null;
        var parsed = JSON.parse(raw);
        if (parsed && parsed.saveData) {
            return parsed.saveData;
        }
    } catch (e) {
        console.error('Cloud restore failed:', e);
    }
    return null;
}

// Tạo mã sao lưu di động (Export Save Code để copy sang máy khác)
function exportSyncCode() {
    try {
        var cleanSave = JSON.parse(JSON.stringify(SAVE));
        var str = JSON.stringify(cleanSave);
        if (typeof btoa !== 'undefined') {
            return btoa(unescape(encodeURIComponent(str)));
        } else if (typeof Buffer !== 'undefined') {
            return Buffer.from(str, 'utf8').toString('base64');
        }
        return null;
    } catch (e) {
        return null;
    }
}

// Nhập mã sao lưu từ máy khác (Import Save Code)
function importSyncCode(codeStr) {
    if (!codeStr || typeof codeStr !== 'string') return false;
    try {
        var decoded = '';
        if (typeof atob !== 'undefined') {
            decoded = decodeURIComponent(escape(atob(codeStr.trim())));
        } else if (typeof Buffer !== 'undefined') {
            decoded = Buffer.from(codeStr.trim(), 'base64').toString('utf8');
        }
        var parsed = JSON.parse(decoded);
        if (parsed && typeof parsed.coins === 'number' && typeof parsed.level === 'number') {
            SAVE = Object.assign(defaultSave(), parsed);
            saveGame();
            return true;
        }
    } catch (e) {
        console.error('Import failed:', e);
    }
    return false;
}

// ---------- DANH SÁCH THÚ CƯNG ĐỒNG HÀNH (PETS - HIỂN THỊ 6 NPC CÓ ĐỦ 3 ANIMATION) ----------
var PET_PRICE = 45;
var PET_CHARACTERS = [
    { id: 'character01', name: 'Golden', img: 'assets/images_webp/ui/character01.webp', price: 0 },
    { id: 'character04', name: 'Poodle', img: 'assets/images_webp/ui/character04.webp', price: 35 },
    { id: 'character03', name: 'Bulldog', img: 'assets/images_webp/ui/character03.webp', price: 60 },
    { id: 'character10', name: 'Ba Tư', img: 'assets/images_webp/ui/character10.webp', price: 95 },
    { id: 'character07', name: 'Mèo Anh', img: 'assets/images_webp/ui/character07.webp', price: 140 },
    { id: 'character06', name: 'Xiêm', img: 'assets/images_webp/ui/character06.webp', price: 190 }
];

// ---------- HỒI NĂNG LƯỢNG TỰ ĐỘNG THEO THỜI GIAN THỰC (KỂ CẢ KHI TẮT GAME) ----------
// Năng lượng tự hồi mỗi 30 giây / 1 Năng lượng (hoặc 28 giây khi đạt 60 Sao) dựa trên SAVE.lastEnergyTs.
function calcIdleEnergyRegen(currentEnergy, maxEnergy) {
    var intervalSec = getEnergyRegenSec();
    var maxE = (typeof maxEnergy === 'number') ? maxEnergy : getMaxEnergy();
    var curE = (typeof currentEnergy === 'number') ? currentEnergy : 0;
    var now = Date.now();
    if (curE >= maxE || typeof SAVE === 'undefined' || !SAVE) {
        if (typeof SAVE !== 'undefined' && SAVE) SAVE.lastEnergyTs = now;
        return { added: 0, secLeft: intervalSec };
    }
    var lastTs = (typeof SAVE.lastEnergyTs === 'number' && SAVE.lastEnergyTs > 0) ? SAVE.lastEnergyTs : now;
    var elapsedMs = Math.max(0, now - lastTs);
    var intervalMs = intervalSec * 1000;
    var rawAdded = Math.floor(elapsedMs / intervalMs);
    var added = Math.min(maxE - curE, rawAdded);
    if (added > 0) {
        SAVE.lastEnergyTs = (curE + added >= maxE) ? now : (lastTs + added * intervalMs);
    } else if (typeof SAVE.lastEnergyTs !== 'number' || SAVE.lastEnergyTs <= 0) {
        SAVE.lastEnergyTs = now;
    }
    var remMs = Math.max(0, (SAVE.lastEnergyTs + intervalMs) - now);
    var secLeft = Math.max(1, Math.ceil(remMs / 1000));
    return { added: added, secLeft: secLeft };
}

// ---------- KINH TẾ ----------
// Item cấp n tương đương 2^(n-1) item cấp 1 (cũng là số năng lượng đã tốn)
function itemUnits(id) {
    var lv = parseInt(String(id).split('_lv')[1]) || 1;
    return Math.pow(2, lv - 1);
}

// ==========================================
// CÂN BẰNG KINH TẾ (ECON v2) - ĐỌC TỪ js/config.js
// Người dùng có thể điều chỉnh mọi chỉ số trong js/config.js
// ==========================================

// Kiểm tra một nhánh vật phẩm có phải Nhánh Phụ Hiếm (Secondary Rare Drop) hay không
function isRareSecondaryLine(lineOrId) {
    if (!lineOrId) return false;
    var ln = String(lineOrId).indexOf('_lv') !== -1 ? String(lineOrId).split('_lv')[0] : String(lineOrId);
    var cfgRare = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops && GAME_CONFIG.gameplay.generatorDrops.rareSecondaryLines)
        ? GAME_CONFIG.gameplay.generatorDrops.rareSecondaryLines
        : { qua: true, hoa: true, tham: true, cauca: true };
    return !!cfgRare[ln];
}
window.isRareSecondaryLine = isRareSecondaryLine;

// Giá bán trên bàn = floor(orderReward / 3): chỉ item có thưởng nhiệm vụ >= 3 Vàng mới bán được (>= 1 Vàng)
function sellPrice(id) {
    if (!id || String(id).indexOf('_lv') === -1) return 0;
    var minLv = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && typeof GAME_CONFIG.gameplay.sellMinLevel === 'number')
        ? GAME_CONFIG.gameplay.sellMinLevel : 1;
    var lv = parseInt(String(id).split('_lv')[1], 10) || 1;
    if (lv < minLv) return 0;

    var reward = orderReward(id);
    return (reward >= 3) ? Math.floor(reward / 3) : 0;
}

// Thưởng Vàng khi nộp đơn hàng: Lv.1 = 0, Lv.2 = 1, Lv.3 = 2... (+1 Vàng cho bàn/ghế/lều; +40% cho Nhánh Phụ Hiếm)
function orderReward(id) {
    if (!id || String(id).indexOf('_lv') === -1) return 0;
    var parts = String(id).split('_lv');
    var ln = parts[0] || '';
    var lv = parseInt(parts[1], 10) || 1;
    var goldTable = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.itemGoldByLevel)
        ? GAME_CONFIG.gameplay.itemGoldByLevel
        : { 1: 0, 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8, 10: 9, 11: 10, 12: 11 };
    var baseGold = (typeof goldTable[lv] === 'number') ? goldTable[lv] : Math.max(0, lv - 1);
    if (ln === 'ban' || ln === 'ghe' || ln === 'trai') {
        baseGold += 1;
    }
    if (isRareSecondaryLine(id)) {
        var rareMul = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops && typeof GAME_CONFIG.gameplay.generatorDrops.rareOrderBonusMultiplier === 'number')
            ? GAME_CONFIG.gameplay.generatorDrops.rareOrderBonusMultiplier
            : 1.4;
        baseGold = Math.round(baseGold * rareMul);
    }
    return baseGold;
}

// Thưởng Điểm Kinh Nghiệm (EXP) khi nộp đơn hàng cho Thú Cưng (+30% EXP cho Nhánh Phụ Hiếm)
function orderExp(id) {
    var lv = parseInt(String(id).split('_lv')[1]) || 1;
    var base = 10;
    if (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.itemExpByLevel && typeof GAME_CONFIG.itemExpByLevel[lv] === 'number') {
        base = GAME_CONFIG.itemExpByLevel[lv];
    } else {
        base = Math.max(10, Math.round(Math.pow(lv, 1.85) * 10));
    }
    var mult = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && typeof GAME_CONFIG.gameplay.orderExpMultiplier === 'number')
        ? GAME_CONFIG.gameplay.orderExpMultiplier
        : 1.0;
    if (isRareSecondaryLine(id)) {
        mult *= 1.3;
    }
    return Math.max(10, Math.round(base * mult));
}
window.orderExp = orderExp;
window.getExpRequiredForLevel = getExpRequiredForLevel;

// Yêu cầu điểm EXP cần thiết để thăng cấp Level người chơi tiếp theo (Theo bảng GAME_CONFIG.expTable)
function getExpRequiredForLevel(lv) {
    var l = Math.max(1, parseInt(lv, 10) || 1);
    if (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.expTable && typeof GAME_CONFIG.expTable[l] === 'number') {
        return GAME_CONFIG.expTable[l];
    }
    // Fallback nếu chưa load xong GAME_CONFIG
    return Math.round(180 * Math.pow(l, 1.35));
}

// Cộng điểm kinh nghiệm và xử lý thăng cấp tài khoản
function addPlayerExp(amount, onLevelUpCallback) {
    if (!amount || amount <= 0) return false;
    SAVE.playerExp = (SAVE.playerExp || 0) + amount;
    SAVE.totalOrdersDelivered = (SAVE.totalOrdersDelivered || 0) + 1;
    var didLevelUp = false;
    var currentExpNeeded = getExpRequiredForLevel(SAVE.playerLevel || 1);
    
    while (SAVE.playerExp >= currentExpNeeded) {
        SAVE.playerExp -= currentExpNeeded;
        SAVE.playerLevel = (SAVE.playerLevel || 1) + 1;
        SAVE.level = SAVE.playerLevel;
        didLevelUp = true;
        currentExpNeeded = getExpRequiredForLevel(SAVE.playerLevel);
        if (typeof onLevelUpCallback === 'function') {
            onLevelUpCallback(SAVE.playerLevel);
        }
    }
    saveGame();
    return didLevelUp;
}

// Ghi nhận đơn hàng vừa hoàn thành vào bộ đệm FIFO lịch sử chống lặp (tối đa 15 đơn gần nhất)
function recordOrderDelivered(itemId) {
    if (!itemId || typeof SAVE === 'undefined' || !SAVE) return;
    recordHistoricalOrderedItem(itemId);

    // Ghi nhận số lần hoàn thành vào bảng tổng kết
    if (!SAVE.itemCompletedCounts || typeof SAVE.itemCompletedCounts !== 'object') {
        SAVE.itemCompletedCounts = {};
    }
    SAVE.itemCompletedCounts[itemId] = (SAVE.itemCompletedCounts[itemId] || 0) + 1;

    if (!Array.isArray(SAVE.recentOrdersHistory)) {
        SAVE.recentOrdersHistory = [];
    }
    SAVE.recentOrdersHistory.push(itemId);
    if (SAVE.recentOrdersHistory.length > 15) {
        SAVE.recentOrdersHistory.splice(0, SAVE.recentOrdersHistory.length - 15);
    }

    var branch = (typeof itemLine === 'function') ? itemLine(itemId) : (itemId.split('_lv')[0]);
    if (branch) {
        if (!Array.isArray(SAVE.recentBranchHistory)) {
            SAVE.recentBranchHistory = [];
        }
        SAVE.recentBranchHistory.push(branch);
        if (SAVE.recentBranchHistory.length > 30) {
            SAVE.recentBranchHistory.splice(0, SAVE.recentBranchHistory.length - 30);
        }
    }

    saveGame();
}

// Kiểm tra số lần một vật phẩm đã được hoàn thành trong kho đồ cắm trại (hoặc tổng số lần giao)
function getCampItemCompletedCount(itemId) {
    if (!itemId || typeof SAVE === 'undefined' || !SAVE) return 0;
    var campCount = 0;
    if (Array.isArray(SAVE.campItems)) {
        for (var i = 0; i < SAVE.campItems.length; i++) {
            if (SAVE.campItems[i] && SAVE.campItems[i].id === itemId) {
                campCount++;
            }
        }
    }
    var mapCount = (SAVE.itemCompletedCounts && typeof SAVE.itemCompletedCounts[itemId] === 'number')
        ? SAVE.itemCompletedCounts[itemId]
        : 0;
    return Math.max(campCount, mapCount);
}
window.getCampItemCompletedCount = getCampItemCompletedCount;

// Đếm tổng số lần một vật phẩm đã hoàn thành CỘNG VỚI số lượng đang nằm trên thanh nhiệm vụ hiện tại
function getTotalItemOrderedAndActiveCount(itemId, extraPendingIds) {
    if (!itemId) return 0;
    var total = getCampItemCompletedCount(itemId);
    if (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.petOrderGroups)) {
        for (var gi = 0; gi < SAVE.petOrderGroups.length; gi++) {
            var grp = SAVE.petOrderGroups[gi];
            if (grp && Array.isArray(grp.orders)) {
                for (var oi = 0; oi < grp.orders.length; oi++) {
                    if (grp.orders[oi] && grp.orders[oi].id === itemId) {
                        total++;
                    }
                }
            }
        }
    }
    if (Array.isArray(extraPendingIds)) {
        for (var ei = 0; ei < extraPendingIds.length; ei++) {
            if (extraPendingIds[ei] === itemId) total++;
        }
    }
    return total;
}
window.getTotalItemOrderedAndActiveCount = getTotalItemOrderedAndActiveCount;

// Kiểm tra xem một vật phẩm có đang nằm trên thanh nhiệm vụ HOẶC vừa xuất hiện trong các nhiệm vụ gần đây không
// (đảm bảo các lần thực hiện không nằm cùng nhau hoặc gần nhau liên tục)
function isItemRecentlyOrCurrentlyOrdered(itemId, extraPendingIds, recentWindow) {
    if (!itemId) return false;
    if (Array.isArray(extraPendingIds) && extraPendingIds.indexOf(itemId) !== -1) {
        return true;
    }
    if (typeof SAVE !== 'undefined' && SAVE) {
        if (Array.isArray(SAVE.petOrderGroups)) {
            for (var gi = 0; gi < SAVE.petOrderGroups.length; gi++) {
                var grp = SAVE.petOrderGroups[gi];
                if (grp && Array.isArray(grp.orders)) {
                    for (var oi = 0; oi < grp.orders.length; oi++) {
                        if (grp.orders[oi] && grp.orders[oi].id === itemId) {
                            return true;
                        }
                    }
                }
            }
        }
        if (Array.isArray(SAVE.recentOrdersHistory) && SAVE.recentOrdersHistory.length > 0) {
            var win = (typeof recentWindow === 'number' && recentWindow > 0) ? recentWindow : 6;
            var recentSlice = SAVE.recentOrdersHistory.slice(-win);
            if (recentSlice.indexOf(itemId) !== -1) {
                return true;
            }
        }
    }
    return false;
}
window.isItemRecentlyOrCurrentlyOrdered = isItemRecentlyOrCurrentlyOrdered;

// Kiểm tra giới hạn số lần tối đa được phép hoàn thành của một item:
// - Từ cấp 10 trở lên: Chỉ thực hiện 1 lần duy nhất và không thực hiện lại (trừ Ghế được 2 lần)
// - Dưới cấp 10: Tối đa 3 lần (quá 3 lần thì không thực hiện lại)
function getMaxAllowedCompletions(itemId) {
    if (!itemId) return 3;
    var lv = (typeof itemLevel === 'function')
        ? itemLevel(itemId)
        : (parseInt(String(itemId).split('_lv')[1], 10) || 1);
    var ln = (typeof itemLine === 'function')
        ? itemLine(itemId)
        : itemId.split('_lv')[0];

    if (lv >= 10) {
        if (ln === 'ghe') {
            return 2; // Ghế từ cấp 10 trở lên được 2 lần để người chơi đủ 2 ghế ghép vào trại
        }
        return 1; // Các món khác từ cấp 10 trở lên chỉ thực hiện đúng 1 lần duy nhất
    }
    return 3; // Các món dưới cấp 10 tối đa 3 lần
}
window.getMaxAllowedCompletions = getMaxAllowedCompletions;

// Kiểm tra xem một vật phẩm đã hoàn thành (hoặc cộng cả đang giao trên thanh nhiệm vụ) tối đa số lần cho phép hay chưa
function isItemCompletedMaxTimes(itemId, extraPendingIds) {
    if (!itemId) return false;
    var currentCount = getTotalItemOrderedAndActiveCount(itemId, extraPendingIds);
    var maxAllowed = getMaxAllowedCompletions(itemId);
    return currentCount >= maxAllowed;
}
window.isItemCompletedMaxTimes = isItemCompletedMaxTimes;

// Kiểm tra xem một vật phẩm đã từng được giao trong nhiệm vụ trước đó hay chưa
function isItemEverOrdered(itemId) {
    if (!itemId || typeof SAVE === 'undefined' || !SAVE) return false;
    if (Array.isArray(SAVE.allHistoricalOrderedItems) && SAVE.allHistoricalOrderedItems.indexOf(itemId) !== -1) {
        return true;
    }
    if (Array.isArray(SAVE.slot1CompletedIds) && SAVE.slot1CompletedIds.indexOf(itemId) !== -1) {
        return true;
    }
    if (Array.isArray(SAVE.recentOrdersHistory) && SAVE.recentOrdersHistory.indexOf(itemId) !== -1) {
        return true;
    }
    return false;
}
window.isItemEverOrdered = isItemEverOrdered;

// Ghi nhận một vật phẩm đã từng xuất hiện trong nhiệm vụ (không bao giờ mất theo thời gian)
function recordHistoricalOrderedItem(itemId) {
    if (!itemId || typeof SAVE === 'undefined' || !SAVE) return;
    if (!Array.isArray(SAVE.allHistoricalOrderedItems)) {
        SAVE.allHistoricalOrderedItems = [];
    }
    if (SAVE.allHistoricalOrderedItems.indexOf(itemId) === -1) {
        SAVE.allHistoricalOrderedItems.push(itemId);
    }
}
window.recordHistoricalOrderedItem = recordHistoricalOrderedItem;

// Thưởng Vàng khi tạo chuỗi Combo ghép liên tiếp (mặc định tắt vì đã có cơ chế sinh Xu trên bàn chơi)
function getComboReward(comboCount) {
    var cfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.combo)
        ? GAME_CONFIG.gameplay.combo
        : { enabled: false, baseCoins: 0, stepCoins: 0, maxCoins: 0 };
    if (!cfg.enabled || comboCount < 2) return 0;
    var coins = (cfg.baseCoins || 0) + (comboCount - 2) * (cfg.stepCoins || 0);
    return Math.min(cfg.maxCoins || 0, coins);
}

// Shop năng lượng (đọc từ GAME_CONFIG.energyShop)
var ENERGY_PACK = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energyShop && GAME_CONFIG.energyShop.coinPack) ? GAME_CONFIG.energyShop.coinPack.energy : 30;
var ENERGY_PACK_PRICE = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energyShop && GAME_CONFIG.energyShop.coinPack) ? GAME_CONFIG.energyShop.coinPack.coinCost : 1200;
var GEM_ENERGY_PACK = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energyShop && GAME_CONFIG.energyShop.gemPack) ? GAME_CONFIG.energyShop.gemPack.energy : 50;
var GEM_ENERGY_PRICE = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.energyShop && GAME_CONFIG.energyShop.gemPack) ? GAME_CONFIG.energyShop.gemPack.gemCost : 5;

// Quảng cáo thưởng: giới hạn số lượt mỗi ngày
var AD_REWARDS = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.adRewards) ? GAME_CONFIG.adRewards : {
    energy: { amount: 30, dailyLimit: 6 },
    gem: { amount: 8, dailyLimit: 6 },
    coin: { amount: 2500, dailyLimit: 5 },
    dailyGift: { amount: 5, doubleAmount: 10 },
    mysteryChest: { minGems: 12, maxGems: 25, dailyLimit: 3 }
};

function resetAdsIfNewDay() {
    var key = todayKey();
    if (!SAVE.ads || SAVE.ads.day !== key) {
        SAVE.ads = { day: key, energy: 0, gem: 0, coin: 0, mystery: 0, bubble: 0, rescue: 0, dailyGemClaimed: false };
    }
}

function getAdsLeft(type) {
    resetAdsIfNewDay();
    var cfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.adRewards) ? GAME_CONFIG.adRewards[type] : AD_REWARDS[type];
    if (!cfg && type === 'mystery' && typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.adRewards && GAME_CONFIG.adRewards.mysteryChest) {
        cfg = GAME_CONFIG.adRewards.mysteryChest;
    }
    return cfg ? Math.max(0, cfg.dailyLimit - (SAVE.ads[type] || 0)) : 0;
}

function consumeAd(type) {
    resetAdsIfNewDay();
    SAVE.ads[type] = (SAVE.ads[type] || 0) + 1;
    saveGame();
}

// Thưởng mỗi lần ghép: chỉ thưởng ở mốc cấp rất cao (Lv.8+) và không thưởng cho item tiền tệ trên bàn
function mergeReward(newId) {
    if (!newId || String(newId).indexOf('board_coin_') === 0 || String(newId).indexOf('board_energy_') === 0) {
        return { coins: 0, gems: 0 };
    }
    var lv = parseInt(String(newId).split('_lv')[1]) || 2;
    var table = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.mergeRewards)
        ? GAME_CONFIG.gameplay.mergeRewards
        : { 8: { coins: 5, gems: 0 }, 9: { coins: 10, gems: 0 }, 10: { coins: 20, gems: 1 } };
    var r = table[lv] || { coins: 0, gems: 0 };
    return { coins: r.coins || 0, gems: r.gems || 0 };
}

// Thưởng hoàn thành màn: đọc từ GAME_CONFIG.gameplay.levelClear
function levelClearReward(lv, stars, firstTime) {
    var cfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.levelClear) ? GAME_CONFIG.gameplay.levelClear : null;
    var allowReplay = cfg ? cfg.allowReplayReward : false;
    var energyMap = (cfg && cfg.energyPerStar) ? cfg.energyPerStar : { 1: 3, 2: 5, 3: 7 };
    var energyReward = energyMap[stars] || (stars === 1 ? 3 : (stars === 2 ? 5 : 7));
    if (!firstTime && !allowReplay) return { coins: 0, gems: 0, energy: 0 };
    var baseCoins = cfg ? cfg.baseCoins : 150;
    var perLevel = cfg ? cfg.perLevelCoins : 25;
    var perStar = cfg ? cfg.perStarCoins : 50;
    var gems3 = cfg ? cfg.gems3Stars : 2;
    var gemsOther = cfg ? cfg.gems1Or2Stars : 1;
    return {
        coins: baseCoins + lv * perLevel + stars * perStar,
        gems: stars === 3 ? gems3 : gemsOther,
        energy: energyReward
    };
}

// Task 4: Cấu trúc Đơn hàng Kim Tự Tháp (Pyramid Order Generation)
// Tôn trọng cấu hình đơn hàng chuẩn từ GAME_CONFIG.levels (1 Món Chủ Đạo Cấp Cao + 1 Món Vừa + 1 Món Nhẹ)
// Giới hạn tổng chi phí năng lượng lý thuyết giai đoạn Lv.3 - Lv.5 tối đa 18 - 20 Thể lực
function tuneOrders(rawOrders, lvNum, levelCfg) {
    if (rawOrders && Array.isArray(rawOrders) && rawOrders.length > 0) {
        return rawOrders.slice();
    }
    var base = (rawOrders || []).slice();
    var targetCount = lvNum <= 2 ? 2 : 3;

    // Thu thập các dòng item khả dụng từ nguồn phát của màn chơi hiện tại
    var genList = [];
    var cfgGens = (levelCfg && (levelCfg.generators || levelCfg.gens)) || [];
    cfgGens.forEach(function (g) {
        if (g && g[1]) genList.push(g[1]);
    });

    var availableLines = [];
    genList.forEach(function (gId) {
        var items = (typeof GENERATORS !== 'undefined' ? GENERATORS[gId] : null) || [];
        items.forEach(function (it) {
            var line = it.split('_lv')[0];
            if (availableLines.indexOf(line) === -1) {
                availableLines.push(line);
            }
        });
    });

    // Nếu không có generator hoặc không tìm thấy dòng từ generator, trích xuất dòng từ các đơn hàng gốc đã định nghĩa của màn
    if (!availableLines.length) {
        base.forEach(function (id) {
            var line = id.split('_lv')[0];
            if (availableLines.indexOf(line) === -1) {
                availableLines.push(line);
            }
        });
    }
    if (!availableLines.length) availableLines = ['an', 'ban', 'cafe'];

    var existingLines = base.map(function (id) { return id.split('_lv')[0]; });

    // Cấp độ đơn hàng bổ sung: Tối thiểu là Lv.3 để đảm bảo người chơi phải ghép đồ, không bị hoàn thành ngay từ đầu
    // Màn 1-5: Lv.3 - Lv.4
    // Màn 6-15: Lv.4 - Lv.5
    // Màn 16-29: Lv.5 - Lv.6
    // Màn 30+: Lv.6 - Lv.8 (Vật phẩm Cấp 8 làm nhiệm vụ từ Lv.30)
    var subMinLv = lvNum <= 5 ? 3 : (lvNum <= 15 ? 4 : (lvNum <= 29 ? 5 : 6));
    var subMaxLv = lvNum <= 5 ? 4 : (lvNum <= 15 ? 5 : (lvNum <= 29 ? 6 : 8));

    // Ưu tiên bổ sung các dòng chưa có đơn hàng
    for (var i = 0; i < availableLines.length && base.length < targetCount; i++) {
        var line = availableLines[i];
        if (existingLines.indexOf(line) === -1) {
            var lv = subMinLv + (base.length % (subMaxLv - subMinLv + 1));
            var newId = line + '_lv' + lv;
            base.push(newId);
            existingLines.push(line);
        }
    }

    // Nếu vẫn chưa đủ targetCount, bổ sung đơn hàng có cấp độ khác
    var cycleIdx = 0;
    while (base.length < targetCount && cycleIdx < 20) {
        var line = availableLines[cycleIdx % availableLines.length];
        var lv = subMinLv + (cycleIdx % (subMaxLv - subMinLv + 1));
        var candidateId = line + '_lv' + lv;
        if (base.indexOf(candidateId) === -1) {
            base.push(candidateId);
        } else {
            var altLv = Math.max(3, lv - 1);
            var altId = line + '_lv' + altLv;
            if (base.indexOf(altId) === -1) {
                base.push(altId);
            } else {
                base.push(line + '_lv' + (lv + 1));
            }
        }
        cycleIdx++;
    }

    return base.slice(0, targetCount);
}

// B5: Ngân sách năng lượng chuẩn cho mỗi level, đồng bộ với thuật toán rơi đồ theo thiếu hụt (computeLineDeficits)
// Sao được chấm trên số lượt bấm hữu ích (effectiveSpent = levelClicks - levelUnwantedClicks):
// - Chơi chuẩn kỹ thuật (tận dụng đồ mồi/nhện, không bán nhầm, không bấm thừa): luôn đạt 3 Sao công bằng, không sợ đen RNG
// - Chơi ẩu (bỏ qua mạng nhện, bấm loạn nguồn phát không cần thiết, để nhện lan): tụt xuống 2 Sao hoặc 1 Sao
function computeEnergyBudget(board, orderIds, level) {
    var lvNum = (level && level.num) ? level.num : 1;
    var adjWeb = !level || level.adjWeb !== false;

    var totalDeficit = 0;
    if (typeof computeLineDeficits === 'function') {
        var deficits = computeLineDeficits(board, orderIds, level, true);
        Object.keys(deficits).forEach(function (line) {
            totalDeficit += deficits[line] || 0;
        });
    } else {
        var existing = {};
        board.forEach(function (c) {
            if (!c || !c.id || GENERATORS[c.id]) return;
            var line = c.id.split('_lv')[0];
            existing[line] = (existing[line] || 0) + itemUnits(c.id);
        });
        orderIds.forEach(function (id) {
            var line = id.split('_lv')[0];
            var u = itemUnits(id);
            var use = Math.min(u, existing[line] || 0);
            existing[line] = (existing[line] || 0) - use;
            totalDeficit += Math.max(0, u - use);
        });
    }

    var webCount = 0;
    board.forEach(function (c) {
        if (c && c.isLocked) webCount++;
    });

    // Tính số lần click kỳ vọng dựa trên tỷ lệ rơi đồ Cấp 1, 2, 3 mới:
    // Từ Level 11 trở lên, thùng sinh đồ có thể rơi Lv.2 (2 đơn vị) và Lv.3 (4 đơn vị),
    // giúp giảm số lần bấm thực tế của người chơi. Ngân sách năng lượng và ngưỡng 3 sao
    // được chuẩn hóa lại theo số click thực tế này để đảm bảo độ chuẩn xác và hấp dẫn.
    var avgDropVal = (typeof getGeneratorDropExpectedValue === 'function')
        ? getGeneratorDropExpectedValue(lvNum)
        : 1.0;
    var expectedClicks = Math.ceil(totalDeficit / avgDropVal);
    var expectedEff = Math.max(3, expectedClicks);
    if (level && level.bonus) {
        expectedEff *= (lvNum >= 36 ? 0.86 : 0.90);
    }
    if (level && level.spreadEvery) {
        expectedEff *= 1.06;
    }
    if (adjWeb && webCount > 0) {
        expectedEff += Math.min(2, webCount * 0.10);
    }

    // Hạn mức tối đa để đạt 3 sao (effectiveSpent <= budget * 0.70):
    // Cho phép sai số nhỏ 1-2 lượt ở 10 màn đầu và ~12% ở các màn lớn
    var skillAllowance = lvNum <= 4 ? 1.0 : (lvNum <= 10 ? 1.5 : Math.max(2.0, expectedEff * 0.12));
    var target3StarMax = expectedEff + skillAllowance;
    var budget = Math.ceil(target3StarMax / 0.70);

    var minB = lvNum <= 2 ? 8 : (lvNum <= 4 ? 11 : (lvNum <= 10 ? 15 : 18));
    return Math.max(minB, Math.min(450, budget));
}

// Số sao theo phần trăm năng lượng còn lại
function calcStars(energyLeft, budget) {
    var r = budget > 0 ? energyLeft / budget : 0;
    return r >= 0.30 ? 3 : (r >= 0.15 ? 2 : 1);
}

// ---------- SỔ TAY SƯU TẬP VẬT PHẨM (12 DÒNG = 132 VẬT PHẨM) ----------
var ITEM_CHAINS = [
    {
        line: 'an', icon: '', title: 'Ẩm Thực Dã Ngoại',
        names: [
            'Bánh Mì Bơ Tỏi', 'Bánh Mì Kẹp Xúc Xích', 'Bánh Sandwich Phô Mai', 'Cơm Nắm Rong Biển',
            'Cơm Cuộn Kimbap', 'Pizza Xúc Xích Phô Mai', 'Pizza Hải Sản Tôm', 'Xiên Cá Viên Nướng',
            'Xiên Tôm Nướng Sa Tế', 'Mực Nướng Nguyên Con', 'Đùi Heo Nướng BBQ'
        ]
    },
    {
        line: 'qua', icon: '', title: 'Trái Cây Tươi Mát',
        names: [
            'Quả Táo Đỏ Tươi', 'Cam Vàng Mọng Nước', 'Đào Hồng Thơm Ngọt', 'Lê Vàng Giòn Ngọt',
            'Nải Chuối Chín Vàng', 'Dứa Vàng Thắt Nơ', 'Rổ Dâu Tây Đỏ', 'Đĩa Việt Quất Rừng',
            'Giỏ Trái Cây Dã Ngoại'
        ]
    },
    {
        line: 'ban', icon: '', title: 'Bàn Dã Ngoại',
        names: [
            'Bàn Nhôm Mini', 'Bàn Xếp Khay Lưới', 'Bàn Vải Xanh Rêu', 'Bàn Xếp Thổ Cẩm',
            'Bàn Gỗ Xanh Rêu', 'Bàn Nan Hợp Kim', 'Bàn Gỗ Chân X', 'Bàn Gỗ Sồi',
            'Bàn Bếp IGT Đơn', 'Trạm Bếp Chậu Rửa', 'Trạm Bếp Treo Đồ', 'Bếp Đảo Hoàng Gia'
        ]
    },
    {
        line: 'cafe', icon: '', title: 'Cà Phê & Đồ Uống',
        names: [
            'Hạt Cà Phê Rang', 'Bao Tải Cà Phê Hạt', 'Cối Xay Cà Phê Cầm Tay', 'Ấm Pha Moka Pot',
            'Cốc Cà Phê Sứ Đỏ', 'Ly Cappuccino Bọt Sữa', 'Ly Cà Phê Đen Đá', 'Ly Cà Phê Sữa Đá',
            'Trà Trái Cây Nhiệt Đới', 'Hũ Trà Đào Cam Sả', 'Ấm Trà Hoa Thảo Mộc', 'Bình Trà Trái Cây Tiệc Trại'
        ]
    },
    {
        line: 'trai', icon: '', title: 'Lều Trại Trú Ngụ',
        names: [
            'Cọc Ghim Lều', 'Cuộn Dây Dù Lều', 'Khung Cọc Lều', 'Lều Vòm Mini',
            'Lều Vòm Xanh Rêu', 'Lều Chữ A Vàng', 'Lều Gia Đình Nâu', 'Lều Đường Hầm',
            'Lều Chuông Bell', 'Lều Vòm Geodesic', 'Lều Vòm Đèn LED', 'Biệt Thự Safari'
        ]
    },
    {
        line: 'tham', icon: '', title: 'Chỗ Ngủ Êm Ái',
        names: [
            'Gối Hơi Dã Ngoại Xanh', 'Thảm Picnic Kẻ Ca-rô Đỏ', 'Thảm Cuộn Cách Nhiệt Xanh',
            'Bộ Túi Ngủ Cuộn Cam', 'Túi Ngủ Xanh Rêu Ấm Áp', 'Đệm Hơi Đơn Kèm Bơm Tay',
            'Đệm Hơi Đôi Cao Cấp', 'Giường Xếp Khung Nhôm', 'Giường Xếp Chăn Bông Ấm'
        ]
    },
    {
        line: 'ghe', icon: '', title: 'Ghế Nghỉ Ngơi',
        names: [
            'Ghế Đôn Cầu Vồng', 'Ghế Mini Xanh', 'Ghế Vải Màu Cát', 'Ghế Xanh Tay Vịn',
            'Ghế Xếp Thổ Cẩm', 'Ghế Khung Cong', 'Ghế Xếp Xanh Navy', 'Ghế Gỗ Đệm Nâu',
            'Ghế Gỗ Vải Kem', 'Ghế Đạo Diễn Đỏ', 'Ghế Tựa Cao Nâu', 'Ghế Glamping Đỏ'
        ]
    },
    {
        line: 'bep', icon: '', title: 'Lửa & Bếp Trại',
        names: [
            'Nhánh Củi Khô', 'Khúc Gỗ Tròn', 'Bó Củi Buộc Dây', 'Hố Đá Xếp Củi',
            'Đống Củi Vòng Đá', 'Lửa Trại Rực Hồng'
        ]
    },
    {
        line: 'hoa', icon: '', title: 'Hoa Rừng & Bình Hoa',
        names: [
            'Hoa Cúc Trắng Đồng Nội', 'Nhánh Hoa Oải Hương', 'Hoa Mao Lương Vàng', 'Khóm Hoa Đồng Nội',
            'Lọ Thủy Tinh Hoa Cúc', 'Bình Thủy Tinh Oải Hương', 'Bình Hoa Mao Lương Vàng', 'Bình Hoa Thảo Nguyên Thắt Nơ'
        ]
    },
    {
        line: 'congcu', icon: '', title: 'Chiếu Sáng Dã Ngoại',
        names: [
            'Bóng Đèn Lều', 'Đèn Pin Cầm Tay', 'Dây Đèn Đom Đóm', 'Đèn Lồng Sạc',
            'Đèn Bảng LED', 'Đèn Bão Màu Cam', 'Đèn Bão Xanh Rêu', 'Đèn Bão Cổ Điển',
            'Đèn Măng-Xông Rêu', 'Đèn Chụp Bạc', 'Đèn Đồng Vàng', 'Đèn Hoàng Gia'
        ]
    },
    {
        line: 'antoan', icon: '', title: 'An Toàn & Năng Lượng',
        names: [
            'Chai Xịt Chống Muỗi', 'Kem Chống Nắng Dã Ngoại', 'Túi Bàn Chải & Vệ Sinh', 'Cáp Sạc Bọc Dù',
            'Pin Sạc Dự Phòng', 'Túi Y Tế Sơ Cứu', 'Đèn Khò Gas Mini', 'Quạt Tích Điện Dã Ngoại',
            'Tấm Pin Năng Lượng Mặt Trời', 'Loa Bluetooth Dã Ngoại'
        ]
    },
    {
        line: 'thucung', icon: '', title: 'Đồ Chơi Thú Cưng',
        names: [
            'Bánh Quy Xương Thưởng', 'Bóng Tennis Xanh', 'Cuộn Len Cam Mềm', 'Đĩa Bay Cầu Vồng',
            'Chuột Vải Đuôi Thừng', 'Chày Gai Gặm Nướu', 'Đệm Nằm Dấu Chân', 'Cua Đỏ Bóp Kêu',
            'Bạch Tuộc Nhồi Bông Tím', 'Bóng Giấu Hạt Thưởng', 'Lều Đồ Chơi Thú Cưng'
        ]
    },
    {
        line: 'cauca', icon: '', title: 'Câu Cá & Thám Hiểm',
        names: [
            'Hộp Giun Mồi Câu', 'Phao Câu & Lưỡi Câu', 'Xô Đựng Cá Suối', 'Cần Câu Tre Cổ Điển',
            'Cần Câu Máy Chuyên Nghiệp', 'Bộ Đàm Liên Lạc Rừng', 'Ống Nhòm Thám Hiểm', 'Thuyền Kayak Chèo Suối'
        ]
    }
];

// Đồng bộ danh mục 132 vật phẩm với bộ từ điển đa ngôn ngữ
if (typeof I18N !== 'undefined' && typeof I18N.syncItemChainsLanguage === 'function') {
    I18N.syncItemChainsLanguage();
}

function getItemDisplayName(id) {
    if (!id) return '';
    if (typeof I18N !== 'undefined' && typeof I18N.getItemName === 'function') {
        var base = I18N.getItemName(id);
        var parts = String(id).split('_lv');
        var lv = parts.length === 2 ? parseInt(parts[1]) || 1 : null;
        return lv ? base + ' (Lv.' + lv + ')' : base;
    }
    if (id === 'generator_backpack') return 'Giỏ Picnic Dã Ngoại';
    if (id === 'generator_cooler') return 'Xe Kéo Dã Ngoại';
    if (id === 'generator_crate') return 'Ba Lô Sinh Tồn';
    if (id === 'generator_wood') return 'Gốc Cây Thảo Mộc';
    if (id === 'generator_animal') return 'Giỏ Đồ Chơi Thú Cưng';
    var parts = String(id).split('_lv');
    var line = parts[0], lv = parseInt(parts[1]) || 1;
    var chain = ITEM_CHAINS.find(function (c) { return c.line === line; });
    if (!chain) return id;
    return (chain.names[lv - 1] || id) + ' (Lv.' + lv + ')';
}

function getItemCleanName(id) {
    if (!id) return '';
    if (typeof I18N !== 'undefined' && typeof I18N.getItemName === 'function') {
        return I18N.getItemName(id);
    }
    if (id === 'generator_backpack') return 'Giỏ Picnic Dã Ngoại';
    if (id === 'generator_cooler') return 'Xe Kéo Dã Ngoại';
    if (id === 'generator_crate') return 'Ba Lô Sinh Tồn';
    if (id === 'generator_wood') return 'Gốc Cây Thảo Mộc';
    if (id === 'generator_animal') return 'Giỏ Đồ Chơi Thú Cưng';
    var parts = String(id).split('_lv');
    var line = parts[0], lv = parseInt(parts[1]) || 1;
    var chain = (typeof ITEM_CHAINS !== 'undefined') ? ITEM_CHAINS.find(function (c) { return c.line === line; }) : null;
    if (chain && chain.names && chain.names[lv - 1]) return chain.names[lv - 1];
    return id;
}

function isBoardCurrencyItem(id) {
    if (!id || typeof id !== 'string') return false;
    return id.indexOf('board_coin_lv') === 0 || id.indexOf('board_energy_lv') === 0;
}

function getBoardCurrencyInfo(id) {
    if (!isBoardCurrencyItem(id)) return null;
    var lv = Math.max(1, Math.min(5, parseInt(id.split('_lv')[1], 10) || 1));
    if (id.indexOf('board_coin_lv') === 0) {
        // Max-Level Claiming: gộp lên Lv.5 nhận hẳn 10 Vàng (gấp >3 lần ăn lẻ)
        var coinVals = [1, 2, 3, 6, 10];
        return { type: 'coin', level: lv, value: coinVals[lv - 1] };
    }
    // Max-Level Claiming: gộp lên Lv.5 nhận nguyên bình đại 100 Năng lượng!
    var energyVals = [2, 5, 14, 38, 100];
    return { type: 'energy', level: lv, value: energyVals[lv - 1] };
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

function addCampItem(itemId, fromLevel) {
    if (!itemId) return null;
    if (!SAVE.campItems || !Array.isArray(SAVE.campItems)) SAVE.campItems = [];
    // Chặn double-click trùng lặp trong vòng 1.2 giây (nhưng vẫn cho phép thu thập chiếc ghế thứ 2 ở đơn hàng sau)
    if (SAVE.campItems.length > 0) {
        var lastIt = SAVE.campItems[SAVE.campItems.length - 1];
        if (lastIt && lastIt.id === itemId && Math.abs(Date.now() - (lastIt.addedAt || 0)) < 1200) {
            return lastIt;
        }
    }
    var parts = String(itemId).split('_lv');
    var lv = parts.length === 2 ? parseInt(parts[1]) || 1 : 1;
    var name = getItemCleanName(itemId);
    var itemObj = {
        uid: 'camp_' + Date.now() + '_' + Math.random().toString(36).substr(2, 7),
        id: itemId,
        level: lv,
        name: name,
        fromLevel: fromLevel || 1,
        addedAt: Date.now()
    };
    SAVE.campItems.push(itemObj);

    // Tự động gắn vào Trại của bạn nếu slot tương ứng chưa có đồ
    if (typeof autoEquipIfSlotEmpty === 'function') {
        autoEquipIfSlotEmpty(itemObj);
    }

    saveGame();
    return itemObj;
}

function removeCampItem(uid) {
    if (!SAVE.campItems || !Array.isArray(SAVE.campItems)) return false;
    var idx = SAVE.campItems.findIndex(function(it) { return it.uid === uid; });
    if (idx !== -1) {
        SAVE.campItems.splice(idx, 1);
        saveGame();
        return true;
    }
    return false;
}

function getChainGenerator(line) {
    var genId = 'generator_backpack';
    var fallbackName = 'Giỏ Picnic Dã Ngoại';
    if (line === 'ban' || line === 'ghe' || line === 'trai') {
        genId = 'generator_cooler';
        fallbackName = 'Xe Kéo Dã Ngoại';
    } else if (line === 'congcu' || line === 'antoan' || line === 'tham') {
        genId = 'generator_crate';
        fallbackName = 'Ba Lô Sinh Tồn';
    } else if (line === 'bep' || line === 'hoa') {
        genId = 'generator_wood';
        fallbackName = 'Gốc Cây Thảo Mộc';
    } else if (line === 'thucung' || line === 'cauca') {
        genId = 'generator_animal';
        fallbackName = 'Giỏ Đồ Chơi Thú Cưng';
    }
    var resolvedName = (typeof I18N !== 'undefined' && typeof I18N.getItemName === 'function')
        ? I18N.getItemName(genId)
        : fallbackName;
    return {
        id: genId,
        name: resolvedName,
        icon: getItemImagePath(genId)
    };
}

// Thưởng khi mở khóa lần đầu trong Cẩm Nang: mỗi vật phẩm chỉ thưởng 1 Kim cương (không lẫn Vàng)
function getBookReward(id) {
    var cfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.discoveryBook) ? GAME_CONFIG.discoveryBook : null;
    var gems = (cfg && typeof cfg.gemsReward === 'number') ? cfg.gemsReward : 1;
    return { coins: 0, gems: gems };
}

function getChainBookReward(line) {
    var cfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.discoveryBook && GAME_CONFIG.discoveryBook.chainCompletionReward)
        ? GAME_CONFIG.discoveryBook.chainCompletionReward
        : null;
    return {
        energy: (cfg && typeof cfg.energy === 'number') ? cfg.energy : 30,
        gems: (cfg && typeof cfg.gems === 'number') ? cfg.gems : 5,
        coins: (cfg && typeof cfg.coins === 'number') ? cfg.coins : 150
    };
}

function isChainFullyDiscovered(line) {
    if (!line || typeof ITEM_CHAINS === 'undefined' || !SAVE || !SAVE.discovered) return false;
    var ch = ITEM_CHAINS.find(function (c) { return c.line === line; });
    if (!ch || !ch.names || !ch.names.length) return false;
    for (var lv = 1; lv <= ch.names.length; lv++) {
        if (!SAVE.discovered[line + '_lv' + lv]) return false;
    }
    return true;
}

// Quét bàn cờ để ghi nhận vật phẩm mới được mở khóa (không bị nhện khóa)
function scanBoardForDiscoveries(board) {
    var newlyDiscovered = [];
    board.forEach(function (c) {
        if (!c || !c.id || c.isLocked || c.isRock || c.isBubble) return;
        if (typeof GENERATORS !== 'undefined' && GENERATORS[c.id]) return;
        if (isBoardCurrencyItem(c.id)) return;
        if (!SAVE.discovered[c.id]) {
            SAVE.discovered[c.id] = true;
            newlyDiscovered.push(c.id);
        }
    });
    if (newlyDiscovered.length > 0) saveGame();
    return newlyDiscovered;
}

function countDiscoveredItems() {
    return Object.keys(SAVE.discovered || {}).length;
}

function countUnclaimedBookRewards() {
    if (typeof SAVE === 'undefined' || !SAVE) return 0;
    if (!SAVE.discovered) SAVE.discovered = {};
    if (!SAVE.claimedBook) SAVE.claimedBook = {};
    if (!SAVE.claimedBookChains) SAVE.claimedBookChains = {};

    var count = 0;
    Object.keys(SAVE.discovered).forEach(function (id) {
        if (SAVE.discovered[id] && !SAVE.claimedBook[id]) count++;
    });

    if (typeof ITEM_CHAINS !== 'undefined' && Array.isArray(ITEM_CHAINS)) {
        ITEM_CHAINS.forEach(function (ch) {
            if (isChainFullyDiscovered(ch.line) && !SAVE.claimedBookChains[ch.line]) {
                count++;
            }
        });
    }
    return count;
}

// ==========================================
// HỆ THỐNG THƯỞNG ĐIỂM DANH MỖI NGÀY (7 NGÀY + MỐC 8/15/22/30 NGÀY)
// ==========================================
function getDailyPassConfig() {
    var baseCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.dailyPass) ? GAME_CONFIG.dailyPass : {
        cycleDurationDays: 7,
        sevenDayRewards: [
            { day: 1, title: 'Ngày 1', energy: 0,   cards: 25,  gems: 0 },
            { day: 2, title: 'Ngày 2', energy: 0,   cards: 35,  gems: 0 },
            { day: 3, title: 'Ngày 3', energy: 0,   cards: 0,   gems: 6 },
            { day: 4, title: 'Ngày 4', energy: 0,   cards: 50,  gems: 0 },
            { day: 5, title: 'Ngày 5', energy: 0,   cards: 65,  gems: 0 },
            { day: 6, title: 'Ngày 6', energy: 0,   cards: 0,   gems: 12 },
            { day: 7, title: 'Ngày 7', energy: 0,   cards: 110, gems: 20, isGrand: true }
        ],
        dailyTasks: [
            { id: 'merge_25', type: 'merge', target: 15, title: 'Ghép 15 cặp thẻ cắm trại', energy: 0, cards: 20, gems: 0 },
            { id: 'order_3',  type: 'order', target: 2,  title: 'Hoàn thành 2 màn Mahjong', energy: 0, cards: 30, gems: 2 },
            { id: 'camp_1',   type: 'camp',  target: 1,  title: 'Vuốt ve thú cưng ở Trại', energy: 0, cards: 15, gems: 2 }
        ]
    };
    var ecoMult = (typeof window !== 'undefined' && typeof window.getCampEconomyScale === 'function')
        ? Math.max(1, window.getCampEconomyScale() * 0.72)
        : 1;
    var scaledSeven = (baseCfg.sevenDayRewards || []).map(function (it) {
        var baseCards = (typeof it.cards === 'number') ? it.cards : (it.coins > 0 ? Math.round(it.coins / 20) : 0);
        var c = baseCards > 0 ? Math.max(5, Math.round((baseCards * ecoMult) / 5) * 5) : 0;
        return Object.assign({}, it, { cards: c, coins: 0 });
    });
    return Object.assign({}, baseCfg, { sevenDayRewards: scaledSeven });
}

function ensureDailyPassState() {
    if (typeof SAVE === 'undefined' || !SAVE) return null;
    var cfg = getDailyPassConfig();
    var cycleMs = (cfg.cycleDurationDays || 7) * 24 * 60 * 60 * 1000;
    var now = Date.now();
    var tKey = todayKey();
    var changed = false;

    if (!SAVE.dailyPass || typeof SAVE.dailyPass !== 'object') {
        SAVE.dailyPass = {
            cycleStartTs: now,
            loginDaysUnlocked: 1,
            totalLoginDays: 1,
            lastLoginDateKey: tKey,
            claimedDays: {},
            claimedMilestones: {},
            dailyDateKey: tKey,
            progress: { merge: 0, order: 0, camp: 0 },
            claimedTasks: {},
            claimedDailyChest: false
        };
        saveGame();
        return SAVE.dailyPass;
    }

    var dp = SAVE.dailyPass;
    if (typeof dp.cycleStartTs !== 'number' || dp.cycleStartTs <= 0) {
        dp.cycleStartTs = now;
        changed = true;
    }
    if (!dp.claimedDays || typeof dp.claimedDays !== 'object') {
        dp.claimedDays = {};
        changed = true;
    }
    if (!dp.claimedMilestones || typeof dp.claimedMilestones !== 'object') {
        dp.claimedMilestones = {};
        changed = true;
    }
    if (typeof dp.totalLoginDays !== 'number' || dp.totalLoginDays < 1) {
        dp.totalLoginDays = Math.max(1, dp.loginDaysUnlocked || 1);
        changed = true;
    }
    if (!dp.progress || typeof dp.progress !== 'object') {
        dp.progress = { merge: 0, order: 0, camp: 0 };
        changed = true;
    }
    if (!dp.claimedTasks || typeof dp.claimedTasks !== 'object') {
        dp.claimedTasks = {};
        changed = true;
    }

    // Sang ngày mới: tăng tổng ngày tích lũy (mốc 8-15-22-30) và mở tiếp ô trong chu kỳ 7 ngày
    if (dp.lastLoginDateKey !== tKey) {
        dp.lastLoginDateKey = tKey;

        var milestones = cfg.milestoneRewards || [];
        var allMilestonesClaimed = milestones.length > 0 && milestones.every(function (m) {
            return !!dp.claimedMilestones[m.days];
        });
        if (dp.totalLoginDays >= 30 && allMilestonesClaimed) {
            dp.totalLoginDays = 1;
            dp.claimedMilestones = {};
        } else {
            dp.totalLoginDays = (dp.totalLoginDays || 1) + 1;
        }

        var all7Claimed = [1, 2, 3, 4, 5, 6, 7].every(function (d) { return !!dp.claimedDays[d]; });
        if ((now - dp.cycleStartTs >= cycleMs) || all7Claimed) {
            dp.cycleStartTs = now;
            dp.loginDaysUnlocked = 1;
            dp.claimedDays = {};
        } else {
            dp.loginDaysUnlocked = Math.min(7, (dp.loginDaysUnlocked || 1) + 1);
        }
        changed = true;
    }

    if (dp.dailyDateKey !== tKey) {
        dp.dailyDateKey = tKey;
        dp.progress = { merge: 0, order: 0, camp: 0 };
        dp.claimedTasks = {};
        dp.claimedDailyChest = false;
        changed = true;
    }

    if (changed) saveGame();
    return dp;
}

function recordDailyTaskProgress(type, amount) {
    var dp = ensureDailyPassState();
    if (!dp || !type) return;
    var add = (typeof amount === 'number' && amount > 0) ? amount : 1;
    dp.progress[type] = (dp.progress[type] || 0) + add;
    saveGame();
    if (typeof window !== 'undefined' && typeof window.updateDailyPassUI === 'function') {
        window.updateDailyPassUI();
    }
}

function countUnclaimedDailyPassRewards() {
    var dp = ensureDailyPassState();
    if (!dp) return 0;
    var count = 0;

    // Chỉ đếm quà Điểm Danh 7 Ngày chưa nhận (đã gỡ phần Nhiệm Vụ Ngày)
    var unlockedDays = dp.loginDaysUnlocked || 1;
    for (var d = 1; d <= unlockedDays; d++) {
        if (!dp.claimedDays[d]) count++;
    }

    return count;
}

function formatDailyPassRemainingTime() {
    var dp = ensureDailyPassState();
    var cfg = getDailyPassConfig();
    var cycleMs = (cfg.cycleDurationDays || 7) * 24 * 60 * 60 * 1000;
    var startTs = (dp && dp.cycleStartTs) ? dp.cycleStartTs : Date.now();
    var remMs = Math.max(0, (startTs + cycleMs) - Date.now());
    var totalHours = Math.floor(remMs / (60 * 60 * 1000));
    var days = Math.floor(totalHours / 24);
    var hours = totalHours % 24;
    if (days > 0) {
        return days + 'd' + hours + 'h';
    }
    var mins = Math.max(1, Math.floor((remMs % (60 * 60 * 1000)) / 60000));
    return hours + 'h' + mins + 'p';
}

// ==========================================
// ENGINE: LUẬT CHƠI THUẦN (không đụng DOM)
// Dùng chung cho game (board.js) và bot mô phỏng (tools/sim.js)
// ==========================================

var COLS = 7;
var ROWS = 9;
var TOTAL_CELLS = COLS * ROWS;
var MAX_ITEM_LV = 12;
var BONUS_MIN_LV = 5; // ghép ra cấp này trở lên mới có quà (level có cờ bonus)
var BONUS_CHANCE = 0.55; // xác suất nổ quà tiếp tế khi ghép ra item Lv5+

var MAX_VISIBLE_ORDERS = 12; // Tối đa 12 vật phẩm nhiệm vụ từ các NPC hiển thị đồng thời trên màn chơi

var GENERATORS = {
    'generator_cooler': ['ban_lv1', 'ghe_lv1', 'trai_lv1'],
    'generator_backpack': ['an_lv1', 'qua_lv1', 'cafe_lv1'],
    'generator_crate': ['congcu_lv1', 'antoan_lv1', 'tham_lv1'],
    'generator_wood': ['bep_lv1', 'hoa_lv1'],
    'generator_animal': ['thucung_lv1', 'cauca_lv1']
};

// Tạm tắt cơ chế Nguồn Tự Sinh (Auto-Generator): Gốc Cây Thảo Mộc ('generator_wood') dùng cơ chế bấm tốn năng lượng & hồi phục lượt như các máy phát khác
var AUTO_GENERATORS = {};

function isAutoGenerator(id) {
    return !!(id && AUTO_GENERATORS[id]);
}
if (typeof window !== 'undefined') {
    window.AUTO_GENERATORS = AUTO_GENERATORS;
    window.isAutoGenerator = isAutoGenerator;
}

// Hệ thống địa hình tự nhiên bất đối xứng (tránh hoàn toàn kiểu khung hình chữ nhật đều 5x5, 5x6, 5x7)
var PATTERNS = {
    creek_bend: (r, c) => (r === 0 || r === 8 || (r === 1 && (c <= 1 || c >= 5)) || (r === 2 && (c === 0 || c === 6)) || (r === 3 && c === 0) || (r === 5 && c === 6) || (r === 6 && (c === 0 || c === 6)) || (r === 7 && (c <= 1 || c >= 5)) || (r === 2 && c === 4) || (r === 6 && c === 2)),
    pine_alcove: (r, c) => ((r === 0 && c !== 3) || (r === 8 && c !== 3) || (r === 1 && (c === 0 || c >= 5)) || (r === 2 && c === 6) || (r === 3 && c === 1) || (r === 4 && (c === 0 || c === 6)) || (r === 5 && c === 5) || (r === 6 && c === 0) || (r === 7 && (c <= 1 || c === 6))),
    stepping_glade: (r, c) => ((r === 0 && (c <= 2 || c >= 5)) || (r === 1 && (c <= 1 || c === 6)) || (r === 2 && c === 0) || (r === 6 && c === 6) || (r === 7 && (c === 0 || c >= 5)) || (r === 8 && (c <= 1 || c >= 4)) || (r === 3 && c === 5) || (r === 5 && c === 1)),
    boulder_trail: (r, c) => ((r === 0 && c !== 2 && c !== 3) || (r === 8 && c !== 3 && c !== 4) || (c === 0 && (r <= 2 || r >= 6)) || (c === 6 && (r <= 2 || r >= 6)) || (r === 2 && c === 2) || (r === 4 && c === 5) || (r === 6 && c === 4)),
    zigzag: (r, c) => ((r === 0 && c <= 4) || (r === 1 && c <= 1) || (r === 3 && c === 6) || (r === 4 && c === 0) || (r === 5 && c === 6) || (r === 7 && c >= 5) || (r === 8 && c >= 2) || (r === 2 && c === 4) || (r === 6 && c === 2)),
    cross: (r, c) => (((r <= 1 || r >= 7) && (c <= 1 || c >= 5)) || (r === 0 && c === 3) || (r === 8 && c === 3) || (r === 3 && c === 1) || (r === 5 && c === 5)),
    hourglass: (r, c) => ((r === 0 && c !== 3) || (r === 8 && c !== 3) || (r >= 3 && r <= 5 && (c === 0 || c === 6)) || (r === 4 && (c === 1 || c === 5)) || (r === 1 && c === 0) || (r === 7 && c === 6)),
    pillars: (r, c) => ((r === 0 && (c <= 1 || c >= 5)) || (r === 8 && (c <= 1 || c >= 5)) || ((r === 2 || r === 6) && (c === 2 || c === 4)) || (r === 4 && (c === 0 || c === 6))),
    valley: (r, c) => ((c === 0 && r !== 3 && r !== 4) || (c === 6 && r !== 4 && r !== 5) || (r === 0 && (c <= 2 || c >= 5)) || (r === 8 && (c <= 1 || c >= 4)) || (r === 2 && c === 4) || (r === 6 && c === 2)),
    islands: (r, c) => ((r === 0 && c !== 2) || (r === 8 && c !== 4) || (r === 4 && c !== 2 && c !== 4) || (r === 2 && c === 0) || (r === 6 && c === 6)),
    fortress: (r, c) => ((r === 0 && c !== 3) || (r === 8 && c !== 3) || (c === 0 && r !== 4) || (c === 6 && r !== 4) || (r === 2 && c === 2) || (r === 6 && c === 4) || (r === 4 && c === 3)),
    open: (r, c) => (((r === 0 || r === 8) && (c <= 1 || c >= 5)) || ((r === 1 || r === 7) && (c === 0 || c === 6)) || (r === 2 && c === 1) || (r === 6 && c === 5) || (r === 3 && c === 5) || (r === 5 && c === 1))
};
// Ánh xạ tương thích ngược các tên cũ sang địa hình tự nhiên bất đối xứng
PATTERNS.box5x5 = PATTERNS.creek_bend;
PATTERNS.box5x7 = PATTERNS.stepping_glade;
PATTERNS.rounded = PATTERNS.pine_alcove;

// Lấy tối đa 4 nhiệm vụ chưa hoàn thành đang hiển thị trên màn hình
function getVisibleOrders(orders) {
    if (!orders || !Array.isArray(orders)) return [];
    var out = [];
    for (var i = 0; i < orders.length; i++) {
        var o = orders[i];
        if (!o) continue;
        if (typeof o === 'object' && o.done) continue;
        out.push(o);
        if (out.length >= MAX_VISIBLE_ORDERS) break;
    }
    return out;
}

// Hàm random có thể bị thay thế (bot mô phỏng dùng random có seed)
var rand = Math.random;

function itemLine(id) { return id ? id.split('_lv')[0] : ''; }
function itemLv(id) { return id ? (parseInt(id.split('_lv')[1], 10) || 1) : 1; }
var itemLevel = itemLv;

function getItemMaxLevel(lineOrId) {
    if (!lineOrId) return 12;
    var line = lineOrId.indexOf('_') !== -1 ? itemLine(lineOrId) : lineOrId;
    if (line === 'board_coin' || line === 'board_energy') return 5;
    if (typeof ITEM_CHAINS !== 'undefined' && Array.isArray(ITEM_CHAINS)) {
        for (var i = 0; i < ITEM_CHAINS.length; i++) {
            if (ITEM_CHAINS[i].line === line && Array.isArray(ITEM_CHAINS[i].names)) {
                return ITEM_CHAINS[i].names.length;
            }
        }
    }
    return 12;
}

// ==========================================
// BẢNG MÀU NỀN THEO 9 NHÓM HỌ VẬT PHẨM (9 NHÓM + Ô TRỐNG)
// Dùng chung cho: Bàn chơi (board), Đơn hàng (orders) & Cẩm nang (discovery book)
// ==========================================
var ITEM_CELL_BG_MAP = {
    'an': 'cell-bg-01',      // 1. Ẩm thực dã ngoại
    'qua': 'cell-bg-01',     // 2. Trái cây tươi mát
    'ban': 'cell-bg-02',     // 3. Bàn dã ngoại
    'cafe': 'cell-bg-03',    // 4. Cà phê sương sớm
    'trai': 'cell-bg-04',    // 5. Lều trại trú ngụ
    'tham': 'cell-bg-05',    // 6. Chỗ ngủ êm ái
    'ghe': 'cell-bg-06',     // 7. Ghế nghỉ ngơi
    'bep': 'cell-bg-07',     // 8. Lửa & bếp trại
    'hoa': 'cell-bg-07',     // 9. Hoa rừng & bình hoa
    'congcu': 'cell-bg-08',  // 10. Chiếu sáng dã ngoại
    'antoan': 'cell-bg-09',  // 11. Nguồn điện & trạm năng lượng
    'thucung': 'cell-bg-06', // 12. Đồ chơi thú cưng
    'cauca': 'cell-bg-08'    // 13. Câu cá & thám hiểm
};

function getCellBgClass(line) {
    return (typeof ITEM_CELL_BG_MAP !== 'undefined' && ITEM_CELL_BG_MAP[line]) ? ITEM_CELL_BG_MAP[line] : 'bg-empty';
}
function makeEmptyCell() { return { id: null, isRock: false, isLocked: false }; }

// Bảng phân bố ngẫu nhiên tự nhiên 6 biến thể ô đá (1 - 6) trên bàn cờ 7 cột x 9 hàng (63 ô)
// Đảm bảo không có 2 ô liền kề nhau (trên, dưới, trái, phải) bị trùng lặp biến thể cỏ
var ROCK_CELL_VARIANTS_MAP = [
    3, 1, 2, 6, 4, 5, 4,
    6, 2, 3, 5, 1, 2, 1,
    5, 4, 6, 3, 6, 1, 2,
    4, 3, 5, 6, 4, 2, 1,
    5, 1, 3, 5, 6, 4, 3,
    2, 3, 6, 4, 5, 1, 2,
    6, 2, 4, 1, 3, 5, 6,
    5, 4, 1, 3, 2, 1, 2,
    6, 3, 5, 4, 1, 2, 4
];

function getRockCellVariant(cellIdx, cellObj) {
    if (cellObj && typeof cellObj.rockVariant === 'number' && cellObj.rockVariant >= 1 && cellObj.rockVariant <= 6) {
        return cellObj.rockVariant;
    }
    var idx = parseInt(cellIdx, 10);
    if (!isNaN(idx) && idx >= 0 && idx < ROCK_CELL_VARIANTS_MAP.length) {
        return ROCK_CELL_VARIANTS_MAP[idx];
    }
    return ((Math.abs(idx || 0) * 7 + 11) % 6) + 1;
}

// Lấy cấp độ người chơi yêu cầu để mở khóa ô đá có biểu tượng ổ khóa (board_cell_rock_lock.png)
function getRockUnlockLevel(cellIdx, cellObj) {
    if (cellObj && typeof cellObj.rockUnlockLevel === 'number') {
        return cellObj.rockUnlockLevel;
    }
    var cfgLocked = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.initialBoard && GAME_CONFIG.initialBoard.lockedRocks)
        ? GAME_CONFIG.initialBoard.lockedRocks
        : null;
    if (cfgLocked && typeof cfgLocked[cellIdx] === 'number') {
        return cfgLocked[cellIdx];
    }
    return 0;
}

function isRockCellLockedByLevel(cellIdx, cellObj, playerLv) {
    if (!cellObj || !cellObj.isRock) return false;
    var reqLv = getRockUnlockLevel(cellIdx, cellObj);
    if (!reqLv || reqLv <= 0) return false;
    var pLv = (typeof playerLv === 'number' && playerLv > 0)
        ? playerLv
        : ((typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : 1);
    return pLv < reqLv;
}

// Dựng bàn cờ 63 ô từ cấu hình GAME_CONFIG.initialBoard hoặc cấu hình level
function buildBoard(level) {
    var board = new Array(TOTAL_CELLS);
    var cfgBoard = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.initialBoard) ? GAME_CONFIG.initialBoard : null;
    var lockedRocksMap = (cfgBoard && cfgBoard.lockedRocks) ? cfgBoard.lockedRocks : {};

    if (cfgBoard) {
        var rockSet = new Set(Array.isArray(cfgBoard.rocks) ? cfgBoard.rocks : []);
        for (var i = 0; i < TOTAL_CELLS; i++) {
            var isR = rockSet.has(i);
            board[i] = {
                id: null,
                isRock: isR,
                isLocked: false,
                rockVariant: isR ? getRockCellVariant(i) : 0,
                rockUnlockLevel: isR ? (lockedRocksMap[i] || 0) : 0
            };
        }
        if (Array.isArray(cfgBoard.generators)) {
            cfgBoard.generators.forEach(function (g) {
                var cell = (typeof g.cell === 'number') ? g.cell : g[0];
                var id = g.id || g[1];
                if (cell >= 0 && cell < TOTAL_CELLS) {
                    board[cell] = { id: id, isRock: false, isLocked: false };
                }
            });
        }
        if (Array.isArray(cfgBoard.hiddenGenerators)) {
            cfgBoard.hiddenGenerators.forEach(function (g) {
                var cell = (typeof g.cell === 'number') ? g.cell : g[0];
                var id = g.id || g[1];
                if (cell >= 0 && cell < TOTAL_CELLS) {
                    board[cell] = { id: id, isRock: true, isLocked: false, isGeneratorRock: true };
                }
            });
        }
        if (Array.isArray(cfgBoard.freeItems)) {
            cfgBoard.freeItems.forEach(function (f) {
                var cell = (typeof f.cell === 'number') ? f.cell : f[0];
                var id = f.id || f[1];
                if (cell >= 0 && cell < TOTAL_CELLS) {
                    board[cell] = { id: id, isRock: false, isLocked: false };
                }
            });
        }
        if (Array.isArray(cfgBoard.webItems)) {
            cfgBoard.webItems.forEach(function (w) {
                var cell = (typeof w.cell === 'number') ? w.cell : w[0];
                var id = w.id || w[1];
                if (cell >= 0 && cell < TOTAL_CELLS) {
                    board[cell] = { id: id, isRock: false, isLocked: true };
                }
            });
        }
    } else {
        var patFn = (level && PATTERNS[level.pattern]) || PATTERNS.box5x5;
        var hasExplicitRocks = level && Array.isArray(level.rocks);
        var rSet = hasExplicitRocks ? new Set(level.rocks) : null;
        for (var j = 0; j < TOTAL_CELLS; j++) {
            var isRock = rSet ? rSet.has(j) : patFn(Math.floor(j / COLS), j % COLS);
            board[j] = { id: null, isRock: isRock, isLocked: false };
        }
        if (level && level.gens) level.gens.forEach(function (g) { board[g[0]] = { id: g[1], isRock: false, isLocked: false }; });
        if (level && level.free) level.free.forEach(function (f) { board[f[0]] = { id: f[1], isRock: false, isLocked: false }; });
        if (level && level.webs) level.webs.forEach(function (w) { board[w[0]] = { id: w[1], isRock: false, isLocked: true }; });
    }

    if (typeof ensureAllGeneratorsOnBoard === 'function') {
        ensureAllGeneratorsOnBoard(board, level ? level.rawOrders : null);
    }
    populateRockHiddenItems(board);
    return board;
}

function getEmptyIndexes(board) {
    var res = [];
    board.forEach((c, idx) => { if (c && !c.id && !c.isRock && !c.isLocked) res.push(idx); });
    return res;
}

function countWebs(board) {
    return board.filter(c => c && c.isLocked).length;
}

function getOrthogonalNeighbors(idx) {
    var r = Math.floor(idx / COLS), c = idx % COLS;
    var out = [];
    if (r > 0) out.push((r - 1) * COLS + c);
    if (r < ROWS - 1) out.push((r + 1) * COLS + c);
    if (c > 0) out.push(r * COLS + (c - 1));
    if (c < COLS - 1) out.push(r * COLS + (c + 1));
    return out;
}

// Lấy tối đa 8 ô liền kề xung quanh (ngang, dọc, chéo) phục vụ Nguồn Tự Sinh (Auto-Generator 8-tile halo)
function getEightNeighbors(idx) {
    var r = Math.floor(idx / COLS), c = idx % COLS;
    var out = [];
    for (var dr = -1; dr <= 1; dr++) {
        for (var dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            var nr = r + dr, nc = c + dc;
            if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                out.push(nr * COLS + nc);
            }
        }
    }
    return out;
}

// Chọn vật phẩm tự sinh thông minh cho Gốc Cây Thảo Mộc ('generator_wood'):
// - Nếu thanh nhiệm vụ đang cần 'bep' hoặc 'hoa': ưu tiên nhánh đang cần (nếu cần cả 2 thì ~68% Bếp + ~32% Hoa).
// - Nếu không có đơn nào đang cần: tự sinh ~68% Nhánh Chính ('bep_lv1') + ~32% Nhánh Phụ Hiếm ('hoa_lv1').
function pickAutoGeneratorOutputId(board, genId, autoSpec) {
    var visOrders = getVisibleQuestBarOrders();
    var avail = {};
    if (Array.isArray(board)) {
        board.forEach(function (c) {
            if (c && c.id && !c.isLocked && !c.isRock && !c.isBubble && !GENERATORS[c.id]) {
                avail[c.id] = (avail[c.id] || 0) + 1;
            }
        });
    }
    var needBep = false;
    var needHoa = false;
    visOrders.forEach(function (o) {
        if (!o || o.done || !o.id) return;
        if (o.stashed) return;
        if (avail[o.id] && avail[o.id] > 0) {
            avail[o.id]--;
            return;
        }
        var ln = itemLine(o.id);
        if (ln === 'bep') needBep = true;
        if (ln === 'hoa') needHoa = true;
    });

    var rareProb = (autoSpec && typeof autoSpec.rareProb === 'number') ? autoSpec.rareProb : 0.32;
    if (typeof isSecondaryBranchUnlockedForGen === 'function' && !isSecondaryBranchUnlockedForGen(genId, 'hoa')) {
        return 'bep_lv1';
    }
    var chosenLine = 'bep';
    if (needBep && !needHoa) {
        // Khi chỉ cần Bếp: 91% ra Bếp + 9% cơ hội nổ kèm Hoa Rừng (Vùng vàng 5–12% chống rác chuỗi phụ)
        chosenLine = (rand() < 0.09) ? 'hoa' : 'bep';
    } else if (needHoa && !needBep) {
        // Khi chỉ cần Hoa Rừng: 45% Hoa Rừng + 55% Bếp
        chosenLine = (rand() < 0.45) ? 'hoa' : 'bep';
    } else {
        // Cần cả 2 (Order Stacking) hoặc đang nhả thụ động tự do: ưu tiên Bếp + tối đa 12% Hoa Rừng
        chosenLine = (rand() < Math.min(rareProb, 0.12)) ? 'hoa' : 'bep';
    }
    return chosenLine + '_lv1';
}

// Cập nhật chu kỳ sạc & tự nhả vật phẩm miễn phí (0⚡) vào 8 ô trống xung quanh của Gốc Cây Thảo Mộc ('generator_wood')
function tickAutoGenerators(board, nowMs) {
    if (!Array.isArray(board)) return [];
    var now = (typeof nowMs === 'number' && nowMs > 0) ? nowMs : Date.now();
    var spawnedEvents = [];

    for (var idx = 0; idx < board.length; idx++) {
        var cell = board[idx];
        if (!cell || !cell.id || cell.isRock || cell.isLocked || cell.isBubble) continue;
        var autoSpec = AUTO_GENERATORS[cell.id];
        if (!autoSpec) continue;

        var cfgAuto = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops && GAME_CONFIG.gameplay.generatorDrops.autoGenerators && GAME_CONFIG.gameplay.generatorDrops.autoGenerators[cell.id])
            ? GAME_CONFIG.gameplay.generatorDrops.autoGenerators[cell.id]
            : autoSpec;
        var intervalMs = Math.max(4000, ((cfgAuto && cfgAuto.intervalSec) || autoSpec.intervalSec || 16) * 1000);
        var maxCharges = (cfgAuto && cfgAuto.maxCharges) || autoSpec.maxCharges || 2;

        if (typeof cell.autoCharges !== 'number') cell.autoCharges = 1;
        if (typeof cell.autoLastTickAt !== 'number' || cell.autoLastTickAt <= 0) {
            cell.autoLastTickAt = now;
        }

        if (cell.autoCharges < maxCharges) {
            var elapsed = now - cell.autoLastTickAt;
            if (elapsed >= intervalMs) {
                var gained = Math.floor(elapsed / intervalMs);
                cell.autoCharges = Math.min(maxCharges, cell.autoCharges + gained);
                cell.autoLastTickAt = (cell.autoCharges >= maxCharges)
                    ? now
                    : (cell.autoLastTickAt + gained * intervalMs);
            }
        } else {
            cell.autoLastTickAt = now;
        }

        // Nếu đã có ít nhất 1 lượt sạc sẵn sàng -> tìm ô trống trong 8 ô xung quanh để tự nhả miễn phí!
        while (cell.autoCharges >= 1) {
            var nbs = getEightNeighbors(idx).filter(function (nIdx) {
                var nb = board[nIdx];
                return nb && !nb.id && !nb.isRock && !nb.isLocked;
            });
            if (nbs.length === 0) break; // Cả 8 ô xung quanh đều kín -> giữ nguyên lượt sạc "Đầy" chờ dọn ô!
            var targetIdx = nbs[Math.floor(rand() * nbs.length)];
            var outId = pickAutoGeneratorOutputId(board, cell.id, cfgAuto || autoSpec);
            board[targetIdx] = { id: outId, isRock: false, isLocked: false };
            cell.autoCharges--;
            if (cell.autoCharges < maxCharges && now - cell.autoLastTickAt >= intervalMs) {
                cell.autoLastTickAt = now;
            }
            spawnedEvents.push({ fromIdx: idx, toIdx: targetIdx, itemId: outId });
        }
    }
    return spawnedEvents;
}
if (typeof window !== 'undefined') {
    window.getEightNeighbors = getEightNeighbors;
    window.tickAutoGenerators = tickAutoGenerators;
}

// =============================================================================
// HỆ THỐNG TRÌ HOÃN MỞ KHÓA CHUỖI PHỤ (STAGGERED SECONDARY UNLOCK)
// + CƠ CHẾ NGHỈ / HỒI PHỤC MÁY PHÁT SAU SỐ LƯỢT BẤM (GENERATOR CHARGE & REST)
// Giữ nguyên cơ chế không ghép máy phát: bậc đồ sinh ra tự nâng theo cấp item yêu cầu!
// =============================================================================
function isSecondaryBranchUnlockedForGen(genId, line) {
    if (!genId || !line) return true;
    var dropCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops)
        ? GAME_CONFIG.gameplay.generatorDrops
        : null;
    var rareMap = (dropCfg && dropCfg.rareSecondaryLines) ? dropCfg.rareSecondaryLines : { qua: true, hoa: true, tham: true, cauca: true };
    if (!rareMap[line]) return true; // Chuỗi chính luôn mở

    var stagCfg = dropCfg && dropCfg.staggeredSecondaryUnlock;
    if (!stagCfg || stagCfg.enabled === false) return true;

    // Nếu người chơi đã từng khám phá bất kỳ món nào của chuỗi phụ này -> luôn giữ mở (không khóa ngược save cũ)
    if (typeof SAVE !== 'undefined' && SAVE && SAVE.discovered) {
        for (var lvCheck = 1; lvCheck <= 9; lvCheck++) {
            if (SAVE.discovered[line + '_lv' + lvCheck]) return true;
        }
    }

    // Nếu đã hoàn tất chuỗi 4 đơn Nhập Môn cho máy phát này -> mở khóa chuỗi phụ
    if (typeof SAVE !== 'undefined' && SAVE && SAVE.completedGenIntros && SAVE.completedGenIntros[genId]) {
        return true;
    }

    // Hoặc đã khám phá tối thiểu Lv.4 ở bất kỳ chuỗi chính nào của cùng máy phát
    var minPrimLv = (typeof stagCfg.minPrimaryDiscoveredLevel === 'number') ? stagCfg.minPrimaryDiscoveredLevel : 4;
    var genBranches = (typeof GENERATOR_BRANCH_MAP !== 'undefined' && GENERATOR_BRANCH_MAP && GENERATOR_BRANCH_MAP[genId])
        ? GENERATOR_BRANCH_MAP[genId]
        : [];
    if (typeof SAVE !== 'undefined' && SAVE && SAVE.discovered) {
        for (var i = 0; i < genBranches.length; i++) {
            var bLn = genBranches[i];
            if (rareMap[bLn]) continue;
            for (var lv = minPrimLv; lv <= 12; lv++) {
                if (SAVE.discovered[bLn + '_lv' + lv]) return true;
            }
        }
    }
    return false;
}

function getGeneratorRestConfig() {
    if (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops && GAME_CONFIG.gameplay.generatorDrops.generatorRest) {
        return GAME_CONFIG.gameplay.generatorDrops.generatorRest;
    }
    return {
        enabled: true,
        minUnlockedGeneratorsForRest: 1,
        pauseInStorage: true,
        highQuestChargeBonus: { lv8: 1.5, lv11: 2.0 },
        generators: {
            generator_cooler:   { maxCharges: 48, cooldownSec: 45, skipGemCost: 2 },
            generator_backpack: { maxCharges: 44, cooldownSec: 50, skipGemCost: 2 },
            generator_crate:    { maxCharges: 40, cooldownSec: 55, skipGemCost: 3 },
            generator_wood:     { maxCharges: 32, cooldownSec: 45, skipGemCost: 2 },
            generator_animal:   { maxCharges: 40, cooldownSec: 55, skipGemCost: 3 }
        }
    };
}

function getGeneratorRestSpec(genId) {
    var cfg = getGeneratorRestConfig();
    var map = (cfg && cfg.generators) ? cfg.generators : {};
    return map[genId] || { maxCharges: 20, cooldownSec: 50, skipGemCost: 2 };
}

function getGeneratorEffectiveMaxCharges(genId) {
    var cfg = getGeneratorRestConfig();
    var spec = getGeneratorRestSpec(genId);
    var base = Math.max(8, parseInt(spec.maxCharges, 10) || 20);
    var qMaxLv = (typeof getGeneratorActiveQuestMaxLevel === 'function') ? getGeneratorActiveQuestMaxLevel(genId) : 0;
    var bonus = (cfg && cfg.highQuestChargeBonus) ? cfg.highQuestChargeBonus : { lv8: 1.5, lv11: 2.0 };
    if (qMaxLv >= 11 && bonus.lv11) return Math.round(base * bonus.lv11);
    if (qMaxLv >= 8 && bonus.lv8) return Math.round(base * bonus.lv8);
    return base;
}

function countActiveGeneratorsOnBoard(board) {
    if (!Array.isArray(board)) return 0;
    var seen = {};
    var cnt = 0;
    for (var i = 0; i < board.length; i++) {
        var c = board[i];
        if (c && c.id && !c.isRock && !c.isLocked && !c.isBubble && typeof GENERATORS !== 'undefined' && GENERATORS[c.id]) {
            if (!seen[c.id]) {
                seen[c.id] = true;
                cnt++;
            }
        }
    }
    return cnt;
}

function isGeneratorRestEnabledForBoard(board) {
    var cfg = getGeneratorRestConfig();
    if (!cfg || cfg.enabled === false) return false;
    var minGens = (typeof cfg.minUnlockedGeneratorsForRest === 'number') ? cfg.minUnlockedGeneratorsForRest : 1;
    return countActiveGeneratorsOnBoard(board) >= minGens;
}

function getGeneratorRestState(cellObj, board, nowMs) {
    var now = (typeof nowMs === 'number' && nowMs > 0) ? nowMs : Date.now();
    if (!cellObj || !cellObj.id || typeof GENERATORS === 'undefined' || !GENERATORS[cellObj.id]) {
        return { isResting: false, remainingMs: 0, totalCooldownMs: 0, chargesLeft: 99, maxCharges: 99, pct: 100, skipGemCost: 2 };
    }
    var spec = getGeneratorRestSpec(cellObj.id);
    var maxCharges = getGeneratorEffectiveMaxCharges(cellObj.id);
    var totalMs = Math.max(10000, (spec.cooldownSec || 50) * 1000);

    // Tự động đánh thức nếu đã hết giờ nghỉ
    if (typeof cellObj.restUntil === 'number' && cellObj.restUntil > 0) {
        if (now >= cellObj.restUntil) {
            cellObj.restUntil = 0;
            cellObj.restTotalMs = 0;
            cellObj.chargesLeft = maxCharges;
        } else {
            var rem = cellObj.restUntil - now;
            var denom = (typeof cellObj.restTotalMs === 'number' && cellObj.restTotalMs > 0) ? cellObj.restTotalMs : totalMs;
            var pct = Math.min(100, Math.max(0, Math.round(((denom - rem) / denom) * 100)));
            return {
                isResting: true,
                remainingMs: rem,
                totalCooldownMs: denom,
                chargesLeft: 0,
                maxCharges: maxCharges,
                pct: pct,
                skipGemCost: spec.skipGemCost || 2
            };
        }
    }

    var charges = (typeof cellObj.chargesLeft === 'number') ? cellObj.chargesLeft : maxCharges;
    if (charges > maxCharges) charges = maxCharges;
    return {
        isResting: false,
        remainingMs: 0,
        totalCooldownMs: totalMs,
        chargesLeft: charges,
        maxCharges: maxCharges,
        pct: Math.round((charges / Math.max(1, maxCharges)) * 100),
        skipGemCost: spec.skipGemCost || 2
    };
}

function consumeGeneratorCharge(cellObj, board, nowMs) {
    if (!cellObj || !cellObj.id || !isGeneratorRestEnabledForBoard(board)) {
        return { enteredRest: false, chargesLeft: 99, maxCharges: 99 };
    }
    var now = (typeof nowMs === 'number' && nowMs > 0) ? nowMs : Date.now();
    var spec = getGeneratorRestSpec(cellObj.id);
    var maxCharges = getGeneratorEffectiveMaxCharges(cellObj.id);
    if (typeof cellObj.chargesLeft !== 'number' || cellObj.chargesLeft <= 0) {
        cellObj.chargesLeft = maxCharges;
    }
    cellObj.chargesLeft = Math.max(0, cellObj.chargesLeft - 1);
    if (cellObj.chargesLeft <= 0) {
        var cdMs = Math.max(10000, (spec.cooldownSec || 50) * 1000);
        cellObj.restUntil = now + cdMs;
        cellObj.restTotalMs = cdMs;
        return { enteredRest: true, remainingMs: cdMs, chargesLeft: 0, maxCharges: maxCharges };
    }
    return { enteredRest: false, chargesLeft: cellObj.chargesLeft, maxCharges: maxCharges };
}

function finishGeneratorRestImmediately(cellObj) {
    if (!cellObj || !cellObj.id) return false;
    var maxCharges = getGeneratorEffectiveMaxCharges(cellObj.id);
    cellObj.restUntil = 0;
    cellObj.restTotalMs = 0;
    cellObj.chargesLeft = maxCharges;
    return true;
}

function tickRestingGenerators(board, nowMs) {
    if (!Array.isArray(board)) return [];
    var now = (typeof nowMs === 'number' && nowMs > 0) ? nowMs : Date.now();
    var wokenIndices = [];
    for (var i = 0; i < board.length; i++) {
        var c = board[i];
        if (!c || !c.id || c.isRock || c.isLocked || c.isBubble) continue;
        if (typeof c.restUntil === 'number' && c.restUntil > 0 && now >= c.restUntil) {
            finishGeneratorRestImmediately(c);
            wokenIndices.push(i);
        }
    }
    return wokenIndices;
}

function pauseGeneratorRestForStorage(cellObj, nowMs) {
    if (!cellObj || !cellObj.id || typeof SAVE === 'undefined' || !SAVE) return;
    var cfg = getGeneratorRestConfig();
    if (!cfg || cfg.pauseInStorage === false) return;
    var now = (typeof nowMs === 'number' && nowMs > 0) ? nowMs : Date.now();
    if (!SAVE.pausedGenRest || typeof SAVE.pausedGenRest !== 'object') SAVE.pausedGenRest = {};
    if (typeof cellObj.restUntil === 'number' && cellObj.restUntil > now) {
        SAVE.pausedGenRest[cellObj.id] = {
            remainingMs: cellObj.restUntil - now,
            totalMs: cellObj.restTotalMs || (getGeneratorRestSpec(cellObj.id).cooldownSec * 1000),
            chargesLeft: 0
        };
    } else if (typeof cellObj.chargesLeft === 'number') {
        SAVE.pausedGenRest[cellObj.id] = {
            remainingMs: 0,
            totalMs: 0,
            chargesLeft: cellObj.chargesLeft
        };
    }
}

function resumeGeneratorRestFromStorage(genId, cellObj, nowMs) {
    if (!genId || !cellObj || typeof SAVE === 'undefined' || !SAVE || !SAVE.pausedGenRest) return;
    var saved = SAVE.pausedGenRest[genId];
    if (!saved) return;
    var now = (typeof nowMs === 'number' && nowMs > 0) ? nowMs : Date.now();
    if (saved.remainingMs > 0) {
        cellObj.restUntil = now + saved.remainingMs;
        cellObj.restTotalMs = saved.totalMs || saved.remainingMs;
        cellObj.chargesLeft = 0;
    } else if (typeof saved.chargesLeft === 'number') {
        cellObj.chargesLeft = saved.chargesLeft;
    }
    delete SAVE.pausedGenRest[genId];
}

if (typeof window !== 'undefined') {
    window.isSecondaryBranchUnlockedForGen = isSecondaryBranchUnlockedForGen;
    window.getGeneratorRestSpec = getGeneratorRestSpec;
    window.getGeneratorEffectiveMaxCharges = getGeneratorEffectiveMaxCharges;
    window.countActiveGeneratorsOnBoard = countActiveGeneratorsOnBoard;
    window.isGeneratorRestEnabledForBoard = isGeneratorRestEnabledForBoard;
    window.getGeneratorRestState = getGeneratorRestState;
    window.consumeGeneratorCharge = consumeGeneratorCharge;
    window.finishGeneratorRestImmediately = finishGeneratorRestImmediately;
    window.tickRestingGenerators = tickRestingGenerators;
    window.pauseGeneratorRestForStorage = pauseGeneratorRestForStorage;
    window.resumeGeneratorRestFromStorage = resumeGeneratorRestFromStorage;
}

// Cơ chế mới: Ghép ở ô toIdx sẽ phá mạng nhện của các ô liền kề (4 hướng) nếu level.adjWeb = true
function clearAdjacentWebs(board, toIdx, level) {
    if (!level || !level.adjWeb) return [];
    var cleared = [];
    getOrthogonalNeighbors(toIdx).forEach(nIdx => {
        var cell = board[nIdx];
        if (cell && cell.isLocked) {
            cell.isLocked = false;
            cleared.push(nIdx);
        }
    });
    return cleared;
}

// Túi xáo trộn cân bằng (Balanced Shuffle Bag) cho từng nguồn phát và trạng thái lượt sinh gần nhất
var genOffOrderStreak = {};
var genSpawnBags = {};
var genBagMatchKey = {};
var genLastSpawnItem = {};
var lastSpawnResult = { target: -1, id: null, line: null, wasUnwanted: false };

function resetGeneratorPity() {
    genOffOrderStreak = {};
    genSpawnBags = {};
    genBagMatchKey = {};
    genLastSpawnItem = {};
    lastSpawnResult = { target: -1, id: null, line: null, wasUnwanted: false };
}

function wasLastSpawnUnwanted() {
    return !!(lastSpawnResult && lastSpawnResult.wasUnwanted);
}

// Mô phỏng gộp các vật phẩm hiện có trên bàn của 1 nhánh từ Lv.1 -> Lv.8 để tính chính xác lượng đơn vị Lv.1 còn thiếu
function simulateLineProgress(fByLv, wByLv, orderByLv, canBreakWebByAdj) {
    var curF = {};
    var curW = {};
    var remOrders = {};
    for (var l = 1; l <= MAX_ITEM_LV; l++) {
        curF[l] = fByLv[l] || 0;
        curW[l] = wByLv[l] || 0;
        remOrders[l] = orderByLv[l] || 0;
    }

    function hasOrderAbove(lv) {
        for (var k = lv + 1; k <= MAX_ITEM_LV; k++) {
            if ((remOrders[k] || 0) > 0) return true;
        }
        return false;
    }

    for (var lv = 1; lv <= MAX_ITEM_LV; lv++) {
        var needAbove = hasOrderAbove(lv);

        // Nếu không còn đơn ở cấp cao hơn, ưu tiên hoàn thành đơn ngay tại cấp lv trước
        if (!needAbove && remOrders[lv] > 0 && curF[lv] > 0) {
            var takeNow = Math.min(curF[lv], remOrders[lv]);
            curF[lv] -= takeNow;
            remOrders[lv] -= takeNow;
        }

        // Ghép 1 đồ tự do + 1 ô mạng nhện cùng cấp -> 1 đồ tự do ở cấp lv+1
        if (lv < MAX_ITEM_LV && curF[lv] > 0 && curW[lv] > 0) {
            if (needAbove || !canBreakWebByAdj) {
                var webMerges = Math.min(curF[lv], curW[lv]);
                curF[lv] -= webMerges;
                curW[lv] -= webMerges;
                curF[lv + 1] = (curF[lv + 1] || 0) + webMerges;
                needAbove = hasOrderAbove(lv);
            }
        }

        // Kiểm tra lại đơn ở cấp lv sau khi đã xử lý nhện
        if (remOrders[lv] > 0 && curF[lv] > 0) {
            var takeAfter = Math.min(curF[lv], remOrders[lv]);
            curF[lv] -= takeAfter;
            remOrders[lv] -= takeAfter;
            needAbove = hasOrderAbove(lv);
        }

        // Ghép 2 đồ tự do cùng cấp -> 1 đồ tự do ở cấp lv+1 nếu vẫn cần lên cấp cao hơn
        if (lv < MAX_ITEM_LV && needAbove && curF[lv] >= 2) {
            var pairs = Math.floor(curF[lv] / 2);
            curF[lv] -= pairs * 2;
            curF[lv + 1] = (curF[lv + 1] || 0) + pairs;
        }
    }

    var missingOrderUnits = 0;
    var maxUnfinishedLv = 0;
    for (var m = 1; m <= MAX_ITEM_LV; m++) {
        if (remOrders[m] > 0) {
            missingOrderUnits += remOrders[m] * Math.pow(2, m - 1);
            maxUnfinishedLv = Math.max(maxUnfinishedLv, m);
        }
    }

    var netDeficit = 0;
    if (missingOrderUnits > 0) {
        var carryUnits = 0;
        var freeOnlyUnits = 0;
        for (var n = 1; n < maxUnfinishedLv; n++) {
            var fu = (curF[n] || 0) * Math.pow(2, n - 1);
            var wu = (curW[n] || 0) * Math.pow(2, n - 1);
            freeOnlyUnits += fu;
            carryUnits += fu + wu;
        }
        netDeficit = Math.max(0, missingOrderUnits - carryUnits);
        // Nếu tổng (free + web) đủ trên lý thuyết nhưng bị kẹt do các ô còn lại đều nằm trong nhện chưa có đồ tự do mồi
        if (netDeficit === 0) {
            netDeficit = Math.max(1, missingOrderUnits - freeOnlyUnits);
        }
    }

    return {
        deficit: netDeficit,
        remainingWebs: curW,
        remainingFree: curF
    };
}

// Tính lượng đơn vị (Lv.1 units) còn thiếu thực tế của từng nhánh vật phẩm trên bàn cờ
function computeLineDeficits(board, activeOrders, levelCfg, includeAllOrders) {
    var ordersToCheck = activeOrders || (typeof currentOrders !== 'undefined' ? currentOrders : null);
    var lvl = levelCfg || (typeof currentLevelCfg !== 'undefined' ? currentLevelCfg : null);
    var adjWeb = !lvl || lvl.adjWeb !== false;

    // Khi đang chơi (includeAllOrders = false): ưu tiên tính thiếu hụt cho tối đa 4 đơn hàng đang hiển thị.
    // Nếu 4 đơn đang hiển thị đã đủ nguyên liệu trên bàn mà vẫn còn đơn ẩn trong hàng đợi, tự động xét tiếp hàng đợi.
    var subsetOrders = (!includeAllOrders && ordersToCheck && Array.isArray(ordersToCheck))
        ? getVisibleOrders(ordersToCheck)
        : ordersToCheck;

    function runDeficitPass(orderList) {
        var deficits = {};
        var orderByLineLv = {};
        var uncompletedCount = 0;
        if (orderList && Array.isArray(orderList)) {
            orderList.forEach(function (o) {
                if (!o) return;
                if (typeof o === 'object' && o.done) return;
                var id = typeof o === 'string' ? o : o.id;
                if (!id) return;
                var line = itemLine(id);
                var lv = itemLv(id);
                if (!orderByLineLv[line]) orderByLineLv[line] = {};
                orderByLineLv[line][lv] = (orderByLineLv[line][lv] || 0) + 1;
                uncompletedCount++;
            });
        }

        var freeByLineLv = {};
        var webByLineLv = {};

        if (board && Array.isArray(board)) {
            board.forEach(function (c) {
                if (!c || !c.id || c.isRock || c.isBubble || GENERATORS[c.id]) return;
                var line = itemLine(c.id);
                var lv = itemLv(c.id);
                if (!c.isLocked) {
                    if (!freeByLineLv[line]) freeByLineLv[line] = {};
                    freeByLineLv[line][lv] = (freeByLineLv[line][lv] || 0) + 1;
                } else {
                    if (!webByLineLv[line]) webByLineLv[line] = {};
                    webByLineLv[line][lv] = (webByLineLv[line][lv] || 0) + 1;
                }
            });
        }

        var allLines = {};
        Object.keys(orderByLineLv).forEach(function (l) { allLines[l] = true; });
        Object.keys(webByLineLv).forEach(function (l) { allLines[l] = true; });

        var allOrdersDone = uncompletedCount === 0;

        Object.keys(allLines).forEach(function (line) {
            var sim = simulateLineProgress(
                freeByLineLv[line] || {},
                webByLineLv[line] || {},
                orderByLineLv[line] || {},
                adjWeb
            );
            var d = sim.deficit;

            if (!adjWeb || allOrdersDone) {
                var remW = sim.remainingWebs;
                var remF = sim.remainingFree;
                for (var lv = 1; lv <= MAX_ITEM_LV; lv++) {
                    var wNeed = remW[lv] || 0;
                    if (wNeed > 0) {
                        var carryBelow = 0;
                        for (var b = 1; b < lv; b++) {
                            carryBelow += (remF[b] || 0) * Math.pow(2, b - 1);
                        }
                        d += Math.max(1, Math.pow(2, lv - 1) - carryBelow);
                    }
                }
            }

            if (d > 0) {
                deficits[line] = d;
            }
        });

        return deficits;
    }

    var primaryDeficits = runDeficitPass(subsetOrders);
    if (!includeAllOrders && Object.keys(primaryDeficits).length === 0 && ordersToCheck && subsetOrders && subsetOrders.length < ordersToCheck.length) {
        return runDeficitPass(ordersToCheck);
    }
    return primaryDeficits;
}

// Lấy cấp độ vật phẩm yêu cầu cao nhất đang hiển thị trên thanh nhiệm vụ cho 1 nhánh cụ thể (trả về 0 nếu không có đơn)
function getLineActiveQuestMaxLevel(line, explicitOrders) {
    if (!line) return 0;
    var orders = (typeof getVisibleQuestBarOrders === 'function') ? getVisibleQuestBarOrders(explicitOrders) : [];
    var maxLv = 0;
    for (var i = 0; i < orders.length; i++) {
        var o = orders[i];
        if (!o || o.done || !o.id) continue;
        var ln = (typeof itemLine === 'function') ? itemLine(o.id) : String(o.id).split('_lv')[0];
        if (ln !== line) continue;
        var lv = (typeof itemLevel === 'function') ? itemLevel(o.id) : (parseInt(String(o.id).split('_lv')[1], 10) || 1);
        if (lv > maxLv) maxLv = lv;
    }
    return maxLv;
}
window.getLineActiveQuestMaxLevel = getLineActiveQuestMaxLevel;

// Kiểm tra xem máy phát genId có đang gánh nhiệm vụ cao cấp (>= Level 8) hay không
// (CHỈ phụ thuộc vào cấp độ item yêu cầu trên thanh nhiệm vụ, KHÔNG phụ thuộc cấp độ tài khoản người chơi)
function isGeneratorHighLevelActive(genId, effLv, explicitOrders) {
    if (!genId) return false;
    var dropCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops)
        ? GAME_CONFIG.gameplay.generatorDrops
        : null;
    var minQuestLv = (dropCfg && dropCfg.highLevelQuestDrops && typeof dropCfg.highLevelQuestDrops.minQuestLevel === 'number')
        ? dropCfg.highLevelQuestDrops.minQuestLevel
        : 8;
    return getGeneratorActiveQuestMaxLevel(genId, explicitOrders) >= minQuestLv;
}
window.isGeneratorHighLevelActive = isGeneratorHighLevelActive;

// Kiểm tra cấp độ nhiệm vụ cao nhất đang hiển thị thuộc máy phát genId
function getGeneratorActiveQuestMaxLevel(genId, explicitOrders) {
    if (!genId) return 0;
    var genBranches = [];
    if (typeof GENERATOR_BRANCH_MAP !== 'undefined' && GENERATOR_BRANCH_MAP && GENERATOR_BRANCH_MAP[genId]) {
        genBranches = GENERATOR_BRANCH_MAP[genId];
    } else {
        var defaultGenMap = {
            'generator_cooler': ['ban', 'ghe', 'trai'],
            'generator_backpack': ['an', 'qua', 'cafe'],
            'generator_crate': ['congcu', 'antoan', 'tham'],
            'generator_wood': ['bep', 'hoa'],
            'generator_animal': ['thucung', 'cauca']
        };
        genBranches = defaultGenMap[genId] || [];
    }
    if (!genBranches.length && typeof GENERATORS !== 'undefined' && Array.isArray(GENERATORS[genId])) {
        GENERATORS[genId].forEach(function (itId) {
            var ln = (typeof itemLine === 'function') ? itemLine(itId) : String(itId).split('_lv')[0];
            if (genBranches.indexOf(ln) === -1) genBranches.push(ln);
        });
    }
    if (!genBranches.length) return 0;

    var orders = (typeof getVisibleQuestBarOrders === 'function') ? getVisibleQuestBarOrders(explicitOrders) : [];
    var maxLv = 0;
    for (var i = 0; i < orders.length; i++) {
        var o = orders[i];
        if (!o || o.done || !o.id) continue;
        var lv = (typeof itemLevel === 'function') ? itemLevel(o.id) : (parseInt(String(o.id).split('_lv')[1], 10) || 1);
        var ln = (typeof itemLine === 'function') ? itemLine(o.id) : String(o.id).split('_lv')[0];
        if (genBranches.indexOf(ln) !== -1 && lv > maxLv) {
            maxLv = lv;
        }
    }
    return maxLv;
}
window.getGeneratorActiveQuestMaxLevel = getGeneratorActiveQuestMaxLevel;

// Bảng phân bổ xác suất cấp độ rơi CHỈ dựa trên cấp độ item yêu cầu (reqItemLv):
// - reqItemLv <= 4 (hoặc không có đơn): 100% Lv.1
// - reqItemLv === 5: 50% Lv.1, 50% Lv.2
// - reqItemLv === 6: 25% Lv.1, 75% Lv.2
// - reqItemLv === 7: 15% Lv.1, 60% Lv.2, 25% Lv.3
// - reqItemLv 8..10: 20% Lv.2, 30% Lv.3, 50% Lv.4
// - reqItemLv === 11: 30% Lv.3, 50% Lv.4, 20% Lv.5
// - reqItemLv >= 12: 15% Lv.3, 45% Lv.4, 40% Lv.5
function getDropDistributionForQuestLevel(reqItemLv) {
    var dropCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops)
        ? GAME_CONFIG.gameplay.generatorDrops
        : null;
    var qLv = Math.max(0, parseInt(reqItemLv, 10) || 0);

    var capCfg = dropCfg && dropCfg.capstoneQuestDrops;
    if (qLv >= 12 && capCfg && capCfg.lv12) {
        return { lv1: capCfg.lv12.lv1 || 0, lv2: capCfg.lv12.lv2 || 0, lv3: capCfg.lv12.lv3 || 0, lv4: capCfg.lv12.lv4 || 0, lv5: capCfg.lv12.lv5 || 0 };
    }
    if (qLv === 11 && capCfg && capCfg.lv11) {
        return { lv1: capCfg.lv11.lv1 || 0, lv2: capCfg.lv11.lv2 || 0, lv3: capCfg.lv11.lv3 || 0, lv4: capCfg.lv11.lv4 || 0, lv5: capCfg.lv11.lv5 || 0 };
    }

    var hlCfg = dropCfg && dropCfg.highLevelQuestDrops;
    var hlMinLv = (hlCfg && typeof hlCfg.minQuestLevel === 'number') ? hlCfg.minQuestLevel : 8;
    if (qLv >= hlMinLv && hlCfg) {
        return { lv1: hlCfg.lv1 || 0, lv2: hlCfg.lv2 || 0, lv3: hlCfg.lv3 || 0, lv4: hlCfg.lv4 || 0, lv5: hlCfg.lv5 || 0 };
    }

    var tiers = (dropCfg && Array.isArray(dropCfg.questItemTiers) && dropCfg.questItemTiers.length)
        ? dropCfg.questItemTiers
        : [
            { maxQuestLv: 4,  lv1: 1.00, lv2: 0.00, lv3: 0.00, lv4: 0.00, lv5: 0.00 },
            { maxQuestLv: 5,  lv1: 0.50, lv2: 0.50, lv3: 0.00, lv4: 0.00, lv5: 0.00 },
            { maxQuestLv: 6,  lv1: 0.25, lv2: 0.75, lv3: 0.00, lv4: 0.00, lv5: 0.00 },
            { maxQuestLv: 7,  lv1: 0.15, lv2: 0.60, lv3: 0.25, lv4: 0.00, lv5: 0.00 },
            { maxQuestLv: 10, lv1: 0.00, lv2: 0.20, lv3: 0.30, lv4: 0.50, lv5: 0.00 },
            { maxQuestLv: 11, lv1: 0.00, lv2: 0.00, lv3: 0.30, lv4: 0.50, lv5: 0.20 },
            { maxQuestLv: 99, lv1: 0.00, lv2: 0.00, lv3: 0.15, lv4: 0.45, lv5: 0.40 }
        ];

    var tier = tiers.find(function (t) { return qLv <= t.maxQuestLv; }) || tiers[tiers.length - 1];
    return {
        lv1: tier.lv1 || 0,
        lv2: tier.lv2 || 0,
        lv3: tier.lv3 || 0,
        lv4: tier.lv4 || 0,
        lv5: tier.lv5 || 0
    };
}

function getDropExpectedValueForQuestLevel(reqItemLv) {
    var d = getDropDistributionForQuestLevel(reqItemLv);
    var p5 = d.lv5 || 0;
    var p4 = d.lv4 || 0;
    var p3 = d.lv3 || 0;
    var p2 = d.lv2 || 0;
    var p1 = (d.lv1 != null) ? d.lv1 : Math.max(0, 1.0 - p2 - p3 - p4 - p5);
    return Math.max(1.0, (p1 * 1) + (p2 * 2) + (p3 * 4) + (p4 * 8) + (p5 * 16));
}

// Tính toán cấp độ rơi của vật phẩm từ thùng sinh đồ (Lv.1 .. Lv.5)
// CHỈ phụ thuộc vào cấp độ item yêu cầu của nhánh / máy phát đó (không phụ thuộc cấp độ người chơi)
function getGeneratorDropLevel(levelNum, genId, pickedLine, explicitOrders) {
    var reqItemLv = 0;
    if (pickedLine) {
        reqItemLv = getLineActiveQuestMaxLevel(pickedLine, explicitOrders);
    } else if (genId) {
        reqItemLv = getGeneratorActiveQuestMaxLevel(genId, explicitOrders);
    }
    var d = getDropDistributionForQuestLevel(reqItemLv);
    var r = rand();
    var acc = d.lv5 || 0;
    if (acc > 0 && r < acc) return 5;
    acc += (d.lv4 || 0);
    if (d.lv4 > 0 && r < acc) return 4;
    acc += (d.lv3 || 0);
    if (d.lv3 > 0 && r < acc) return 3;
    acc += (d.lv2 || 0);
    if (d.lv2 > 0 && r < acc) return 2;
    return 1;
}

// Giá trị kỳ vọng tương đương Lv.1 của 1 lần bấm sinh đồ theo cấp độ item yêu cầu:
// Lv.1 = 1 điểm, Lv.2 = 2 điểm, Lv.3 = 4 điểm, Lv.4 = 8 điểm, Lv.5 = 16 điểm
function getGeneratorDropExpectedValue(levelNum, genId, pickedLine, explicitOrders) {
    var reqItemLv = 0;
    if (pickedLine) {
        reqItemLv = getLineActiveQuestMaxLevel(pickedLine, explicitOrders);
    } else if (genId) {
        reqItemLv = getGeneratorActiveQuestMaxLevel(genId, explicitOrders);
    }
    return getDropExpectedValueForQuestLevel(reqItemLv);
}

// Lấy danh sách các đơn hàng ĐANG HIỂN THỊ trên thanh nhiệm vụ (tối đa maxSimultaneousNpcs khay NPC)
function getVisibleQuestBarOrders(explicitOrders) {
    if (Array.isArray(explicitOrders) && explicitOrders.length > 0) {
        // NếuSAVE.petOrderGroups đang hoạt động và explicitOrders chính là mảng phẳng currentOrders,
        // chỉ lấy các khay NPC đang hiển thị thực tế trên thanh nhiệm vụ
        if (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.petOrderGroups) && SAVE.petOrderGroups.length > 0 &&
            typeof currentOrders !== 'undefined' && explicitOrders === currentOrders) {
            var maxVis = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.multiNpcOrders && typeof GAME_CONFIG.multiNpcOrders.maxSimultaneousNpcs === 'number')
                ? GAME_CONFIG.multiNpcOrders.maxSimultaneousNpcs
                : 3;
            var visOrders = [];
            SAVE.petOrderGroups.slice(0, maxVis).forEach(function (grp) {
                if (grp && Array.isArray(grp.orders)) {
                    grp.orders.forEach(function (o) {
                        if (o && !o.done && o.id) visOrders.push(o);
                    });
                }
            });
            return visOrders;
        }
        return explicitOrders;
    }

    if (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.petOrderGroups) && SAVE.petOrderGroups.length > 0) {
        var maxVisible = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.multiNpcOrders && typeof GAME_CONFIG.multiNpcOrders.maxSimultaneousNpcs === 'number')
            ? GAME_CONFIG.multiNpcOrders.maxSimultaneousNpcs
            : 3;
        var collected = [];
        SAVE.petOrderGroups.slice(0, maxVisible).forEach(function (grp) {
            if (grp && Array.isArray(grp.orders)) {
                grp.orders.forEach(function (o) {
                    if (o && !o.done && o.id) collected.push(o);
                });
            }
        });
        if (collected.length > 0) return collected;
    }

    if (typeof currentOrders !== 'undefined' && Array.isArray(currentOrders)) {
        return currentOrders;
    }
    return [];
}

// Sinh 1 item từ nguồn phát vào ô trống ngẫu nhiên. Trả về index ô mới, hoặc -1 nếu bàn đầy
// Cơ chế ưu tiên thông minh chống rác bàn chơi:
// 1. Trước khi phát item, kiểm tra trên thanh nhiệm vụ đang cần nhánh nào của máy phát này (trừ các món đã đủ dấu tick ✓ trên bàn).
// 2. Nếu chỉ cần 1 nhánh -> phát 100% nhánh đó.
// 3. Nếu cần từ 2 nhánh trở lên -> chia đều tỷ lệ rơi tuyệt đối giữa các nhánh đang cần (50%:50% hoặc 33.3%:33.3%:33.3%), không rơi nhánh thừa.
// 4. Nếu thanh nhiệm vụ hiện không cần nhánh nào của máy phát này -> chia đều tất cả nhánh của máy phát.
function spawnItem(board, genId, activeOrders, levelCfg, opts) {
    var empty = getEmptyIndexes(board);
    if (!empty.length) {
        lastSpawnResult = { target: -1, id: null, line: null, itemLv: 1, wasUnwanted: false };
        return -1;
    }
    var list = GENERATORS[genId];
    if (!list || !list.length) {
        lastSpawnResult = { target: -1, id: null, line: null, itemLv: 1, wasUnwanted: false };
        return -1;
    }

    var id;
    var wasUnwanted = false;

    // Kiểm tra xem người dùng có cấu hình trọng số riêng khác nhau trong GAME_CONFIG không
    var dropCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops)
        ? GAME_CONFIG.gameplay.generatorDrops
        : null;
    var customWeightsObj = (dropCfg && dropCfg.branchWeights && dropCfg.branchWeights[genId]) ? dropCfg.branchWeights[genId] : null;
    var weights = list.map(function (itemId) {
        var ln = itemLine(itemId);
        var w = (customWeightsObj && typeof customWeightsObj[ln] === 'number') ? customWeightsObj[ln] : 1;
        return Math.max(0, w);
    });
    var firstW = weights[0];
    var isAllEqual = weights.every(function (w) { return w === firstW && w > 0; });
    var smartAssist = !dropCfg || dropCfg.smartPairAssist !== false;

    // Quét các vật phẩm Lv.1 / Lv.2 đang lẻ cặp hoặc dính nhện trên bàn cờ để hỗ trợ giải phóng ô khi bàn hẹp
    var oddLowLvByLine = {};
    var webLowLvByLine = {};
    if (smartAssist && board && board.length) {
        var countsByLineLv = {};
        board.forEach(function (c) {
            if (!c || !c.id || c.isRock || c.isBubble || GENERATORS[c.id]) return;
            var ln = itemLine(c.id);
            var lv = itemLv(c.id);
            if (lv <= 2) {
                if (c.isLocked) {
                    if (!webLowLvByLine[ln] || lv < webLowLvByLine[ln]) webLowLvByLine[ln] = lv;
                } else {
                    var key = ln + '_' + lv;
                    countsByLineLv[key] = (countsByLineLv[key] || 0) + 1;
                }
            }
        });
        list.forEach(function (baseId) {
            var ln = itemLine(baseId);
            if ((countsByLineLv[ln + '_1'] || 0) % 2 === 1) {
                oddLowLvByLine[ln] = 1;
            } else if ((countsByLineLv[ln + '_2'] || 0) % 2 === 1) {
                oddLowLvByLine[ln] = 2;
            }
        });
    }

    if (isAllEqual || !dropCfg || dropCfg.prioritizeQuestBranches !== false) {
        // Kiểm tra trực tiếp các món đang cần trên thanh nhiệm vụ trước khi phát item:
        // - Nếu có 1 nhánh thuộc máy phát đang cần: phát 100% nhánh đó (0% nhánh rác).
        // - Nếu có >= 2 nhánh thuộc máy phát đang cần: chia đều tỷ lệ rơi tuyệt đối giữa các nhánh đó (2 món/nhánh trong túi xáo trộn, 0% nhánh rác).
        // - Nếu không có nhánh nào đang cần (hoặc các món thuộc máy phát đều đã đủ dấu tick ✓): chia đều tất cả nhánh của máy phát.
        var ordersToCheck = getVisibleQuestBarOrders(activeOrders);

        // Đếm các vật phẩm khả dụng đang có sẵn trên bàn cờ (không bị khóa nhện, không phải đá, không nằm trong bong bóng, không phải máy phát)
        var availableBoardItems = {};
        if (board && board.length) {
            board.forEach(function (c) {
                if (c && c.id && !c.isLocked && !c.isRock && !c.isBubble && !GENERATORS[c.id]) {
                    availableBoardItems[c.id] = (availableBoardItems[c.id] || 0) + 1;
                }
            });
        }

        var neededLines = [];
        ordersToCheck.forEach(function (o) {
            if (!o || o.done || !o.id) return;

            // Kiểm tra xem món này đã có dấu tick (đã có sẵn trên bàn cờ hoặc stashed) chưa
            var hasTick = false;
            if (o.stashed) {
                hasTick = true;
            } else if (availableBoardItems[o.id] && availableBoardItems[o.id] > 0) {
                hasTick = true;
                availableBoardItems[o.id]--; // Trừ đi để nếu có 2 nhiệm vụ cùng món thì tính chuẩn xác
            }

            // Chỉ ưu tiên những món người chơi thực sự CHƯA ĐỦ trên bàn chơi
            if (!hasTick) {
                var ln = itemLine(o.id);
                if (ln && neededLines.indexOf(ln) === -1) {
                    neededLines.push(ln);
                }
            }
        });

        var genLines = list.map(function (baseId) { return itemLine(baseId); });
        var matchLines = genLines.filter(function (ln) { return neededLines.indexOf(ln) !== -1; });

        // Tự động làm mới túi xáo trộn ngay khi danh sách nhánh nhiệm vụ cần thiết của máy phát này thay đổi
        var matchKey = matchLines.slice().sort().join(',');
        if (genBagMatchKey[genId] !== matchKey) {
            genBagMatchKey[genId] = matchKey;
            genSpawnBags[genId] = null;
        }

        var bag = genSpawnBags[genId];
        if (Array.isArray(bag)) {
            bag = bag.filter(function (entry) { return !!entry && !!itemLine(entry); });
            genSpawnBags[genId] = bag;
        }
        if (!Array.isArray(bag) || bag.length === 0) {
            bag = [];
            var itemByLine = {};
            list.forEach(function (baseId) {
                itemByLine[itemLine(baseId)] = baseId;
            });

            var rareMap = (dropCfg && dropCfg.rareSecondaryLines) ? dropCfg.rareSecondaryLines : { qua: true, hoa: true, tham: true, cauca: true };
            var primaryLinesOfGen = genLines.filter(function (ln) { return !rareMap[ln]; });
            var rareLinesOfGen = genLines.filter(function (ln) { return !!rareMap[ln] && isSecondaryBranchUnlockedForGen(genId, ln); });
            var matchedPrimary = matchLines.filter(function (ln) { return !rareMap[ln]; });
            var matchedRare = matchLines.filter(function (ln) { return !!rareMap[ln] && isSecondaryBranchUnlockedForGen(genId, ln); });

            if (matchedPrimary.length > 0 && matchedRare.length > 0) {
                // ORDER STACKING (cùng lúc cần cả Nhánh Chính & Nhánh Phụ Hiếm):
                // Rơi ~75% Nhánh Chính + ~25% Nhánh Phụ Hiếm, 0% nhánh rác!
                matchedPrimary.forEach(function (pLn) {
                    var pBase = itemByLine[pLn] || list[0];
                    bag.push(pBase);
                    bag.push(pBase);
                    bag.push(pBase);
                });
                matchedRare.forEach(function (rLn) {
                    bag.push(itemByLine[rLn] || list[0]);
                });
            } else if (matchedRare.length > 0) {
                // Chỉ đang cần Nhánh Phụ Hiếm: pha ~33% Nhánh Phụ Hiếm + ~67% Nhánh Chính chủ lực (chống tắc rác chuỗi phụ)
                var leadPrimaryId = itemByLine[primaryLinesOfGen[0]] || list[0];
                matchedRare.forEach(function (rLn) {
                    bag.push(itemByLine[rLn] || list[0]);
                    bag.push(leadPrimaryId);
                    bag.push(leadPrimaryId);
                });
            } else if (matchedPrimary.length === 1) {
                // Chỉ cần 1 Nhánh Chính -> Tập trung vào đúng nhánh đó (kèm xác suất nhỏ rớt Nhánh Phụ Hiếm ở bước dưới)
                var onlyTargetId = itemByLine[matchedPrimary[0]] || list[0];
                bag.push(onlyTargetId);
                bag.push(onlyTargetId);
            } else if (matchedPrimary.length > 1) {
                // Cần nhiều Nhánh Chính -> Chia đều tuyệt đối tỷ lệ rơi giữa các Nhánh Chính đang cần
                for (var mIdx = 0; mIdx < matchedPrimary.length; mIdx++) {
                    var matchedBaseId = itemByLine[matchedPrimary[mIdx]] || list[0];
                    bag.push(matchedBaseId);
                    bag.push(matchedBaseId);
                }
            } else {
                // Không có nhánh nào của máy phát này đang thiếu -> Chia đều các Nhánh Chính (kèm tỷ lệ nhỏ Nhánh Phụ Hiếm)
                var fallbackPrimary = primaryLinesOfGen.length ? primaryLinesOfGen : genLines;
                for (var bIdx = 0; bIdx < fallbackPrimary.length; bIdx++) {
                    var fbBase = itemByLine[fallbackPrimary[bIdx]] || list[0];
                    bag.push(fbBase);
                    bag.push(fbBase);
                }
            }

            // Xáo trộn ngẫu nhiên Fisher-Yates
            for (var s = bag.length - 1; s > 0; s--) {
                var rIdx = Math.floor(rand() * (s + 1));
                var tmp = bag[s];
                bag[s] = bag[rIdx];
                bag[rIdx] = tmp;
            }

            // Tránh lặp quá nhiều lần cùng 1 món ở điểm nối giữa 2 túi khi đang chia đều nhiều nhánh
            var lastItem = genLastSpawnItem[genId];
            if (lastItem && bag.length > 1 && bag[0] === lastItem && matchLines.length !== 1) {
                for (var k = 1; k < bag.length; k++) {
                    if (bag[k] !== lastItem) {
                        var swapTmp = bag[0];
                        bag[0] = bag[k];
                        bag[k] = swapTmp;
                        break;
                    }
                }
            }
            genSpawnBags[genId] = bag;
        }

        // Nếu bàn cờ còn ít ô trống (<= 8 ô), ưu tiên rút món còn sẵn trong túi khớp với đồ lẻ/nhện trên bàn để ghép giải phóng ô ngay
        var pickBagIdx = 0;
        if (smartAssist && empty.length <= 8 && bag.length > 1) {
            var matchedIdx = -1;
            for (var bi = 0; bi < bag.length; bi++) {
                var candLine = itemLine(bag[bi]);
                if (webLowLvByLine[candLine] || oddLowLvByLine[candLine]) {
                    matchedIdx = bi;
                    break;
                }
            }
            if (matchedIdx !== -1) {
                pickBagIdx = matchedIdx;
            }
        }
        id = bag.splice(pickBagIdx, 1)[0];

        // SECONDARY DROP TRIAGE (Vùng vàng 5–12% chuẩn Merge Mansion & Gossip Harbor):
        // Chỉ nổ kèm Nhánh Phụ Hiếm khi nhánh phụ đã mở khóa (staggered) và bàn còn thoáng (>= 6 ô trống)!
        var rareChance = (dropCfg && typeof dropCfg.rareSideDropChance === 'number') ? dropCfg.rareSideDropChance : 0.09;
        if (rareLinesOfGen && rareLinesOfGen.length > 0 && matchedRare.length === 0 && empty.length >= 6 && rand() < rareChance) {
            var pickedRareLn = rareLinesOfGen[Math.floor(rand() * rareLinesOfGen.length)];
            id = pickedRareLn + '_lv1';
        }

        genLastSpawnItem[genId] = id;
    } else {
        // Trường hợp người dùng chỉnh trọng số riêng trong config.js
        var totalWeight = weights.reduce(function (a, b) { return a + b; }, 0);
        var r = rand() * totalWeight;
        var acc = 0;
        id = list[list.length - 1];
        for (var i = 0; i < list.length; i++) {
            acc += weights[i];
            if (r <= acc && weights[i] > 0) {
                id = list[i];
                break;
            }
        }
        genLastSpawnItem[genId] = id;
    }

    if (!id || !itemLine(id)) {
        id = list[0];
    }
    var pickedLine = itemLine(id);
    if (typeof matchLines !== 'undefined' && matchLines && matchLines.length > 0) {
        wasUnwanted = (matchLines.indexOf(pickedLine) === -1);
    } else {
        wasUnwanted = false;
    }
    var reqItemLv = getLineActiveQuestMaxLevel(pickedLine, activeOrders);
    var minTierQuestLv = (dropCfg && dropCfg.minQuestLevelForTierDrops != null) ? dropCfg.minQuestLevelForTierDrops : 5;
    var dropLv = getGeneratorDropLevel(0, genId, pickedLine, activeOrders);

    // Khi bàn cờ sắp đầy (<= 6 ô trống), nếu nhánh vừa chọn đang có món lẻ hoặc nhện chờ ghép thì khớp đúng cấp đó để ghép ngay
    // (chỉ cho phép sinh Lv.2 khi nhánh đó đang có nhiệm vụ yêu cầu >= minQuestLevelForTierDrops)
    if (smartAssist && empty.length <= 6) {
        var maxAllowedAssistLv = (reqItemLv >= minTierQuestLv) ? 2 : 1;
        if (webLowLvByLine[pickedLine] && webLowLvByLine[pickedLine] <= maxAllowedAssistLv) {
            dropLv = webLowLvByLine[pickedLine];
        } else if (oddLowLvByLine[pickedLine] && oddLowLvByLine[pickedLine] <= maxAllowedAssistLv) {
            dropLv = oddLowLvByLine[pickedLine];
        }
    }

    if (opts && opts.powerBoost === 2) {
        dropLv = Math.min(MAX_ITEM_LV, dropLv + 1);
    }

    dropLv = Math.max(1, Math.min(getItemMaxLevel(pickedLine), dropLv));
    var finalId = pickedLine + '_lv' + dropLv;
    var target = empty[Math.floor(rand() * empty.length)];

    // Tutorial cứng Level 1 (Bước 1 & Bước 3): đảm bảo sinh đúng món mẫu cạnh nhau để người chơi trải nghiệm mượt 100%
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.getDeterministicTutorialSpawn === 'function') {
        var forcedTutId = ONBOARDING.getDeterministicTutorialSpawn(board);
        if (forcedTutId) {
            finalId = forcedTutId;
            pickedLine = itemLine(forcedTutId);
            dropLv = itemLv(forcedTutId);
            wasUnwanted = false;
            var preferredCells = [23, 24, 25, 30, 31, 32];
            for (var pi = 0; pi < preferredCells.length; pi++) {
                if (empty.indexOf(preferredCells[pi]) !== -1) {
                    target = preferredCells[pi];
                    break;
                }
            }
        }
    }

    board[target] = { id: finalId, isRock: false, isLocked: false };
    lastSpawnResult = {
        target: target,
        id: finalId,
        line: pickedLine,
        itemLv: dropLv,
        wasUnwanted: wasUnwanted
    };
    return target;
}

function nextItemId(id) {
    if (!id || GENERATORS[id]) return null;
    var lv = itemLv(id);
    var maxLv = getItemMaxLevel(id);
    return lv < maxLv ? itemLine(id) + '_lv' + (lv + 1) : null;
}

// Di chuyển / ghép / hoán đổi. Trả về { type, index, newId, brokeDirectWeb }
//  type: 'none' | 'move' | 'merge' | 'swap'
function doMove(board, fromIdx, toIdx) {
    var none = { type: 'none', index: -1, newId: null, brokeDirectWeb: false };
    if (fromIdx === toIdx) return none;
    var from = board[fromIdx], to = board[toIdx];
    if (!from || !from.id || from.isLocked || from.isRock) return none;
    if (!to || to.isRock) return none;

    if (!to.id) {
        board[toIdx] = from;
        board[fromIdx] = makeEmptyCell();
        return { type: 'move', index: toIdx, newId: null, brokeDirectWeb: false };
    }
    if (!from.isBubble && !to.isBubble && to.id === from.id && !GENERATORS[from.id]) {
        var nid = nextItemId(from.id);
        if (!nid) return none;
        var broke = !!to.isLocked;
        board[toIdx] = { id: nid, isRock: false, isLocked: false }; // ghép lên ô khóa = phá nhện
        board[fromIdx] = makeEmptyCell();
        return { type: 'merge', index: toIdx, newId: nid, brokeDirectWeb: broke };
    }
    if (!to.isLocked) {
        board[fromIdx] = to;
        board[toIdx] = from;
        return { type: 'swap', index: toIdx, newId: null, brokeDirectWeb: false };
    }
    return none;
}

// Cờ bonus: ghép ra cấp >= BONUS_MIN_LV có xác suất tặng 1 item cấp 1 cùng dòng. Trả về index ô tặng hoặc -1
function bonusDrop(board, level, newId) {
    if (!level || !level.bonus || !newId || itemLv(newId) < BONUS_MIN_LV) return -1;
    if (rand() > BONUS_CHANCE) return -1;
    var empty = getEmptyIndexes(board);
    if (!empty.length) return -1;
    var target = empty[Math.floor(rand() * empty.length)];
    board[target] = { id: itemLine(newId) + '_lv1', isRock: false, isLocked: false };
    return target;
}

// Cờ spreadEvery: nhện lan sang 1 item thường cấp thấp nhất (chỉ lan khi trên bàn vẫn còn ít nhất 1 ổ nhện)
function spreadWeb(board) {
    if (countWebs(board) === 0) return -1;
    var best = [], bestLv = 99;
    board.forEach((c, idx) => {
        if (!c || !c.id || c.isLocked || c.isRock || c.isBubble || GENERATORS[c.id]) return;
        var lv = itemLv(c.id);
        if (lv < bestLv) { bestLv = lv; best = [idx]; }
        else if (lv === bestLv) best.push(idx);
    });
    if (!best.length) return -1;
    var idx = best[Math.floor(rand() * best.length)];
    board[idx].isLocked = true;
    return idx;
}

// Cấp cao nhất cần cho mỗi dòng item (ưu tiên tối đa 4 đơn hàng đang hiển thị + item đang bị nhện khóa)
function neededLevels(board, orders) {
    var need = {};
    var vis = getVisibleOrders(orders);
    var listToUse = vis.length > 0 ? vis : (orders || []);
    listToUse.forEach(o => {
        if (!o || o.done) return;
        var id = typeof o === 'string' ? o : o.id;
        if (!id) return;
        var l = itemLine(id);
        need[l] = Math.max(need[l] || 0, itemLv(id));
    });
    board.forEach(c => {
        if (c && c.id && c.isLocked && !c.isRock && !c.isBubble) {
            var l = itemLine(c.id);
            need[l] = Math.max(need[l] || 0, itemLv(c.id));
        }
    });
    return need;
}

function findOrderMatch(board, orderId) {
    return board.findIndex(c => c && c.id === orderId && !c.isLocked && !c.isRock && !c.isBubble && !GENERATORS[c.id]);
}

// Nước ghép tốt nhất: ưu tiên phá nhện trực tiếp > phá nhện liền kề > tiến tới đơn hàng > ghép dọn bàn
// Dùng cho gợi ý (người chơi) và bot mô phỏng. Trả về { from, to, score } hoặc null
function findBestMerge(board, orders, level) {
    var need = neededLevels(board, orders);
    var byId = {};
    board.forEach((c, i) => {
        if (!c || !c.id || c.isRock || c.isBubble || GENERATORS[c.id]) return;
        if (itemLv(c.id) >= getItemMaxLevel(c.id)) return;
        (byId[c.id] = byId[c.id] || []).push(i);
    });

    var best = null;
    Object.keys(byId).forEach(id => {
        var list = byId[id];
        if (list.length < 2) return;
        var lv = itemLv(id), line = itemLine(id);
        var T = need[line] || 0;
        for (var a = 0; a < list.length; a++) {
            for (var b = a + 1; b < list.length; b++) {
                var ia = list[a], ib = list[b];
                var la = board[ia].isLocked, lb = board[ib].isLocked;
                if (la && lb) continue;

                // Thử cả 2 chiều nếu cả 2 đều tự do (để chọn ô đích cạnh nhiều nhện hơn)
                var pairs = la ? [[ib, ia]] : (lb ? [[ia, ib]] : [[ia, ib], [ib, ia]]);
                pairs.forEach(p => {
                    var from = p[0], to = p[1];
                    var adjCount = (level && level.adjWeb)
                        ? getOrthogonalNeighbors(to).filter(n => board[n] && board[n].isLocked && n !== from).length
                        : 0;
                    var score;
                    if (la || lb) score = 100 + lv + adjCount * 25;
                    else if (adjCount > 0) score = 60 + adjCount * 25 + lv;
                    else if (lv < T) score = 10 + lv;
                    else score = 1;
                    if (!best || score > best.score) best = { from: from, to: to, score: score };
                });
            }
        }
    });
    return best;
}

// ==========================================
// HỆ THỐNG ĐƠN HÀNG THÚ CƯNG DỰNG TRẠI VÔ TẬN (MODEL B: CONTINUOUS EXP ORDERS)
// Người chơi thu thập đồ đạc cắm trại để dựng khu trại hoàn hảo cho bạn thú cưng
// ==========================================

// Kịch bản dẫn truyện riêng biệt cho từng vật phẩm Slot 1 (1 câu ngắn gọn <= 80 ký tự, khớp 100% hình ảnh thực tế)
var ITEM_STORY_DIALOGUES = {
    // 1. Chuỗi Bàn dã ngoại (ban_lv1 -> ban_lv12)
    'ban_lv1':  'Đặt chiếc bàn nhôm mini nhỏ gọn ra bãi cỏ làm góc để đồ nhé!',
    'ban_lv2':  'Ghép chiếc bàn vải xanh có khay lưới để xếp gọn đồ nghề nhé!',
    'ban_lv3':  'Mình cần chiếc bàn gỗ xếp chữ X nhỏ gọn để bày trà chiều nào!',
    'ban_lv4':  'Ghép chiếc bàn gấp xanh rêu khung chữ X gọn nhẹ cho chuyến đi!',
    'ban_lv5':  'Thêm chiếc bàn xếp họa tiết thổ cẩm rực rỡ làm nổi bật khu trại!',
    'ban_lv6':  'Ghép chiếc bàn gỗ nan xếp chân gỗ ấm cúng để quây quần ăn tối!',
    'ban_lv7':  'Mình thích chiếc bàn gỗ viền cam khung hợp kim thật vững chãi!',
    'ban_lv8':  'Dựng chiếc bàn nhôm gấp màu xanh nhạt siêu nhẹ và sạch sẽ nhé!',
    'ban_lv9':  'Chuẩn bị chiếc bàn gỗ sồi mặt rộng để cả nhóm cùng bày đồ ăn!',
    'ban_lv10': 'Nâng cấp lên bàn gỗ óc chó chân cao tăng chỉnh thật chắc chắn!',
    'ban_lv11': 'Ghép bàn bếp IGT có sẵn bếp đơn giữa mặt bàn siêu tiện lợi!',
    'ban_lv12': 'Đỉnh cao! Hoàn thiện trạm bếp inox có cả bếp nấu và bồn rửa!',

    // 2. Chuỗi Ghế nghỉ ngơi (ghe_lv1 -> ghe_lv12)
    'ghe_lv1':  'Lấy chiếc ghế đôn xếp cầu vồng nhỏ xinh để ngồi nghỉ chân nhé!',
    'ghe_lv2':  'Chân mỏi rồi, ghép chiếc ghế xếp mini màu xanh ngọc ngồi nghỉ nhé!',
    'ghe_lv3':  'Thêm chiếc ghế vải bố màu cát êm ái để ngồi ngắm mây trời nào!',
    'ghe_lv4':  'Ghép ghế xếp xanh rêu có tay vịn và gối đầu thật thoải mái!',
    'ghe_lv5':  'Mình muốn chiếc ghế xếp họa tiết thổ cẩm thật nổi bật giữa rừng!',
    'ghe_lv6':  'Ghép chiếc ghế xếp khung cong siêu nhẹ để ngả lưng thư giãn nào!',
    'ghe_lv7':  'Nâng cấp lên ghế xếp màu xanh navy rộng rãi và cực kỳ bền bỉ!',
    'ghe_lv8':  'Ghép chiếc ghế gỗ đệm nâu cổ điển ngồi đọc sách quanh lửa trại!',
    'ghe_lv9':  'Thêm chiếc ghế khung gỗ vải kem thanh lịch đón khách ghé trại!',
    'ghe_lv10': 'Chuẩn bị ghế đạo diễn đỏ tay vịn trắng cực phong cách cho trại!',
    'ghe_lv11': 'Ghép ghế tựa lưng cao màu nâu khung bạc để ngắm sao đêm nhé!',
    'ghe_lv12': 'Tuyệt tác! Chiếc ghế đạo diễn glamping màu đỏ rực rỡ nhất trại!',

    // 3. Chuỗi Lều trại trú ngụ (trai_lv1 -> trai_lv12)
    'trai_lv1':  'Đóng chiếc cọc ghim xanh lá xuống đất để cố định góc lều nhé!',
    'trai_lv2':  'Chuẩn bị cuộn dây dù màu cam chắc chắn để căng lều đón gió nhé!',
    'trai_lv3':  'Ghép bộ khung cọc kim loại để sẵn sàng dựng chiếc lều đầu tiên!',
    'trai_lv4':  'Dựng chiếc lều vòm mini màu cam xanh xinh xắn che nắng sương nào!',
    'trai_lv5':  'Ghép chiếc lều vòm xanh rêu có ô cửa tròn cho giấc ngủ trưa nhé!',
    'trai_lv6':  'Mình thích chiếc lều chữ A vải vàng cổ điển thoáng mát này quá!',
    'trai_lv7':  'Dựng lều vòm gia đình màu nâu chống gió thật vững vàng đêm nay!',
    'trai_lv8':  'Nâng cấp lên lều đường hầm màu be rộng rãi chứa được nhiều đồ!',
    'trai_lv9':  'Ghép chiếc lều chóp Bell Tent Glamping màu kem đẹp như cổ tích!',
    'trai_lv10': 'Oa! Dựng lều vòm cầu Geodesic trắng ngắm bầu trời sao lung linh!',
    'trai_lv11': 'Hoàn thiện lều mái vòm sàn gỗ có dây đèn LED ấm áp tuyệt đẹp!',
    'trai_lv12': 'Kiệt tác! Biệt thự lều Safari sàn gỗ có hiên nghỉ dưỡng hoàng gia!',

    // 4. Chuỗi Ẩm thực dã ngoại (an_lv1 -> an_lv11)
    'an_lv1':  'Nướng ổ bánh mì bơ tỏi thơm giòn ăn kèm xà lách tươi nhé!',
    'an_lv2':  'Làm ổ bánh mì kẹp xúc xích rau củ đậm đà nạp năng lượng nào!',
    'an_lv3':  'Kẹp thêm phô mai và sốt làm bánh sandwich ngon lành tiếp sức!',
    'an_lv4':  'Nắm những viên cơm nắm rong biển Onigiri gọn nhẹ đi dã ngoại!',
    'an_lv5':  'Cuộn đĩa cơm Kimbap đầy đặn rau củ và trứng vàng ươm nhé!',
    'an_lv6':  'Nướng chiếc bánh pizza xúc xích phô mai kéo sợi thơm nức mũi!',
    'an_lv7':  'Nâng cấp lên bánh pizza hải sản tôm tươi và ớt chuông rực rỡ!',
    'an_lv8':  'Nướng xiên cá viên vàng ruộm phết sốt bóng bẩy bên bếp lửa!',
    'an_lv9':  'Xiên tôm tươi nướng sa tế thơm lừng cho bữa tiệc chiều nay!',
    'an_lv10': 'Mực tươi nguyên con nướng sa tế đỏ au hấp dẫn quá đi mất!',
    'an_lv11': 'Đỉnh cao tiệc trại! Đùi heo nướng BBQ bóng mật ong thượng hạng!',

    // 4b. Chuỗi Trái cây tươi mát (qua_lv1 -> qua_lv9)
    'qua_lv1': 'Một quả táo đỏ tươi giòn ngọt tráng miệng đầu buổi dã ngoại!',
    'qua_lv2': 'Quả cam vàng mọng nước bổ sung vitamin C mát lành giữa rừng!',
    'qua_lv3': 'Trái đào hồng phớt thơm dịu ngọt ngào cho buổi trà chiều nhé!',
    'qua_lv4': 'Quả lê vàng giòn tan mát lịm giải khát sau chặng đường dài!',
    'qua_lv5': 'Nải chuối chín vàng ươm cung cấp năng lượng nhanh cho cả đội!',
    'qua_lv6': 'Trái dứa vàng thắt nơ đỏ xinh xắn thơm lừng cả góc bàn tiệc!',
    'qua_lv7': 'Rổ dâu tây đỏ mọng vừa hái trên đồi cao nguyên mát lạnh!',
    'qua_lv8': 'Đĩa việt quất rừng xanh thẫm đặt trên lá tươi cực kỳ thanh mát!',
    'qua_lv9': 'Tuyệt phẩm! Giỏ mây đầy ắp đủ loại trái cây tươi ngon nhất trại!',

    // 5. Chuỗi Cà phê & Đồ uống (cafe_lv1 -> cafe_lv12)
    'cafe_lv1':  'Những hạt cà phê rang mộc thơm nức mũi cho buổi sáng tỉnh táo!',
    'cafe_lv2':  'Mang bao tải hạt cà phê rang mộc dự trữ cho cả chuyến dã ngoại!',
    'cafe_lv3':  'Dùng cối xay cầm tay inox xay nhuyễn những hạt cà phê thơm lừng!',
    'cafe_lv4':  'Đặt ấm pha Moka Pot kiểu Ý lên bếp đun lấy cốt cà phê sánh đặc!',
    'cafe_lv5':  'Rót một cốc cà phê sứ đỏ nóng hổi thơm ngậy lớp bọt kem nhé!',
    'cafe_lv6':  'Pha ly Cappuccino phân tầng phủ bột ca cao cực chill buổi sáng!',
    'cafe_lv7':  'Làm ly cà phê đen đá mát lạnh giải nhiệt giữa trưa nắng rừng nhé!',
    'cafe_lv8':  'Pha ly cà phê sữa đá béo ngậy ngọt dịu cho buổi chiều thư giãn!',
    'cafe_lv9':  'Thưởng thức ly trà trái cây nhiệt đới chanh dâu cam cực sảng khoái!',
    'cafe_lv10': 'Pha hũ trà đào cam sả mát rượi thơm dịu hương thảo mộc thiên nhiên!',
    'cafe_lv11': 'Hãm ấm trà hoa thảo mộc nóng đặt trên đế giữ nhiệt thật thanh tao!',
    'cafe_lv12': 'Tuyệt phẩm! Bình trà trái cây cỡ lớn có vòi rót phục vụ cả tiệc!',

    // 6. Chuỗi Chiếu sáng dã ngoại (congcu_lv1 -> congcu_lv12)
    'congcu_lv1':  'Treo bóng đèn tròn nhỏ xinh lên dây lều cho buổi tối ấm áp nhé!',
    'congcu_lv2':  'Bật chiếc đèn pin cầm tay màu xanh để soi đường quanh bãi cỏ nhé!',
    'congcu_lv3':  'Giăng dây đèn LED đom đóm lung linh trang trí trước cửa lều nào!',
    'congcu_lv4':  'Đặt chiếc đèn lồng sạc quai cam nhỏ gọn chiếu sáng góc sinh hoạt!',
    'congcu_lv5':  'Bật đèn bảng LED gấp gọn công suất lớn soi sáng cả khoảng sân!',
    'congcu_lv6':  'Thắp chiếc đèn bão màu cam cổ điển mang lại cảm giác thật ấm cúng!',
    'congcu_lv7':  'Treo thêm chiếc đèn bão màu xanh rêu vững chãi trước hiên lều nhé!',
    'congcu_lv8':  'Chiếc đèn bão màu đỏ rực rỡ sẽ làm góc trại đêm nổi bật lắm đây!',
    'congcu_lv9':  'Thắp sáng đèn măng-xông quân đội màu xanh cực kỳ bền bỉ nhé!',
    'congcu_lv10': 'Nâng cấp lên đèn măng-xông chụp bạc tỏa ánh sáng rộng khắp bãi cỏ!',
    'congcu_lv11': 'Ghép chiếc đèn măng-xông đồng vàng sang trọng tỏa ánh sáng dịu mắt!',
    'congcu_lv12': 'Kiệt tác ánh sáng! Đèn măng-xông hoàng gia mạ vàng rực rỡ nhất trại!',

    // 7. Chuỗi Lửa & Bếp trại (bep_lv1 -> bep_lv6)
    'bep_lv1':  'Nhặt vài nhánh củi khô làm mồi nhen nhóm ngọn lửa trại đầu tiên!',
    'bep_lv2':  'Kiếm thêm khúc gỗ tròn khô ráo để chuẩn bị nhóm lửa trại đêm nay!',
    'bep_lv3':  'Buộc gọn bó củi khô dự trữ cho ngọn lửa cháy đượm suốt đêm nhé!',
    'bep_lv4':  'Xếp vòng đá quanh củi khô để làm hố đốt lửa an toàn trên bãi cỏ!',
    'bep_lv5':  'Chất đầy củi vào vòng đá, sẵn sàng châm lửa sưởi ấm cả khu trại!',
    'bep_lv6':  'Châm lửa thôi! Đống lửa trại bùng cháy rực hồng ấm áp quá đi mất!',

    // 8. Chuỗi Chỗ ngủ êm ái (tham_lv1 -> tham_lv9)
    'tham_lv1': 'Thổi chiếc gối hơi màu xanh nhỏ gọn để tựa lưng nghỉ ngơi êm ái!',
    'tham_lv2': 'Trải tấm thảm picnic kẻ ca-rô đỏ trắng ra bãi cỏ cùng dã ngoại nào!',
    'tham_lv3': 'Chuẩn bị tấm thảm cuộn cách nhiệt xanh rêu chống ẩm mặt đất nhé!',
    'tham_lv4': 'Mang bộ túi ngủ cuộn màu cam đen gọn gàng sẵn sàng ngủ qua đêm!',
    'tham_lv5': 'Chui vào chiếc túi ngủ con nhộng xanh rêu lót lông cực ấm áp nhé!',
    'tham_lv6': 'Bơm chiếc đệm hơi đơn màu xanh kèm ống bơm tay thật nhanh gọn nào!',
    'tham_lv7': 'Nâng cấp lên đệm hơi đôi cỡ lớn có hai gối liền cực kỳ êm ái!',
    'tham_lv8': 'Dựng chiếc giường xếp khung nhôm cách ly hoàn toàn hơi lạnh mặt đất!',
    'tham_lv9': 'Đỉnh cao nghỉ dưỡng! Giường xếp phủ chăn bông chần màu cam ấm áp!',

    // 9. Chuỗi An toàn & Năng lượng (antoan_lv1 -> antoan_lv10)
    'antoan_lv1':  'Xịt chút chai chống muỗi màu cam để thoải mái vui chơi giữa rừng nhé!',
    'antoan_lv2':  'Thoa kem chống nắng tuýp vàng bảo vệ làn da suốt ngày dã ngoại!',
    'antoan_lv3':  'Mang theo túi bàn chải kem đánh răng giữ vệ sinh sạch sẽ nhé!',
    'antoan_lv4':  'Lấy sợi cáp sạc bọc dù màu cam bền bỉ kết nối các thiết bị điện!',
    'antoan_lv5':  'Cất gọn viên pin sạc dự phòng màu xanh lá để nạp điện khi cần!',
    'antoan_lv6':  'Luôn sẵn sàng túi y tế sơ cứu màu đỏ bảo vệ an toàn cho cả nhóm!',
    'antoan_lv7':  'Dùng đèn khò gas mini đầu xanh hỗ trợ nhóm bếp nhanh chóng nhé!',
    'antoan_lv8':  'Bật chiếc quạt tích điện màu cam thổi gió mát rượi giữa trưa hè!',
    'antoan_lv9':  'Dựng tấm pin năng lượng mặt trời đón nắng tự tạo nguồn điện sạch!',
    'antoan_lv10': 'Bật loa Bluetooth xanh rêu lên chill vài bản nhạc bên bờ suối nhé!',

    // 10. Chuỗi Hoa rừng & Bình hoa (hoa_lv1 -> hoa_lv8)
    'hoa_lv1': 'Hái bông hoa cúc trắng tinh khôi vừa nở bên vệ cỏ sương sớm!',
    'hoa_lv2': 'Nhánh hoa oải hương tím biếc tỏa hương thơm dịu khắp góc lều!',
    'hoa_lv3': 'Bông hoa mao lương vàng tươi rực rỡ như ánh nắng ban mai!',
    'hoa_lv4': 'Kết khóm hoa đồng nội đủ sắc trắng, tím, vàng thật tươi tắn!',
    'hoa_lv5': 'Cắm bông cúc trắng vào lọ thủy tinh trong veo đặt trên bàn trà!',
    'hoa_lv6': 'Bình thủy tinh cắm những nhánh oải hương tím thơm ngát cả lều!',
    'hoa_lv7': 'Bình hoa mao lương vàng rực làm bừng sáng góc bàn gỗ dã ngoại!',
    'hoa_lv8': 'Tuyệt tác thiên nhiên! Bình hoa thảo nguyên thắt nơ dây thừng mộc mạc!',

    // 11. Chuỗi Đồ chơi thú cưng (thucung_lv1 -> thucung_lv11)
    'thucung_lv1':  'Thưởng cho bé thú cưng chiếc bánh quy hình khúc xương giòn rụm!',
    'thucung_lv2':  'Quả bóng tennis xanh lá để ném bắt bóng trên bãi cỏ rộng nào!',
    'thucung_lv3':  'Cuộn len màu cam mềm mại cho các bé mèo vờn chơi thích mê!',
    'thucung_lv4':  'Chiếc đĩa bay cầu vồng sẵn sàng cho màn tung bắt siêu đẳng!',
    'thucung_lv5':  'Chú chuột vải xám đuôi dây thừng khơi dậy bản năng săn bắt!',
    'thucung_lv6':  'Chày gai cao su hai màu giúp thú cưng gặm nướu cực kỳ thích thú!',
    'thucung_lv7':  'Chiếc đệm tròn in hình dấu chân viền dây thừng êm ái cho bé nằm!',
    'thucung_lv8':  'Chú cua đỏ bóp kêu chít chít vui nhộn làm thú cưng vẫy đuôi tít mù!',
    'thucung_lv9':  'Bé bạch tuộc nhồi bông màu tím mắt tròn xoe đáng yêu hết nấc!',
    'thucung_lv10': 'Quả bóng thông minh giấu hạt thưởng bên trong cho bé lăn tìm!',
    'thucung_lv11': 'Đỉnh cao cưng chiều! Lều thổ cẩm nhỏ ngập tràn đồ chơi cho thú cưng!',

    // 12. Chuỗi Câu cá & Thám hiểm (cauca_lv1 -> cauca_lv8)
    'cauca_lv1': 'Đào hộp giun đất tươi làm mồi câu cá bên dòng suối mát nhé!',
    'cauca_lv2': 'Chuẩn bị phao câu đỏ trắng và cuộn dây lưỡi câu thật chắc chắn!',
    'cauca_lv3': 'Oa! Câu được xô cá suối tươi rói bơi tung tăng rồi nè!',
    'cauca_lv4': 'Ghép chiếc cần câu trúc cổ điển có máy quay tay đi câu chiều nay!',
    'cauca_lv5': 'Nâng cấp lên cần câu máy chuyên nghiệp vừa giật được chú cá vàng!',
    'cauca_lv6': 'Bật bộ đàm cam liên lạc với đồng đội khi đi câu xa bờ suối nhé!',
    'cauca_lv7': 'Dùng ống nhòm xanh rêu quan sát đàn cá và cảnh rừng từ xa nào!',
    'cauca_lv8': 'Đỉnh cao khám phá! Hạ thủy thuyền Kayak cam kèm mái chèo gỗ vượt suối!'
};

var PET_ORDER_DIALOGUES = {
    'ban': [
        'Cần thêm một chiếc bàn gấp để bày đồ ăn dã ngoại!',
        'Bày bàn trà ngắm hoàng hôn cùng mình nhé!',
        'Một chiếc bàn nhỏ xinh xắn cho góc trại nào!'
    ],
    'ghe': [
        'Tìm giúp mình chiếc ghế êm để ngồi ngắm cảnh nhé!',
        'Chân mình mỏi rồi, cần ghế tựa lưng ngắm rừng cây!',
        'Ghế gấp gọn gàng để quây quần bên nhau nào!'
    ],
    'trai': [
        'Dựng một chiếc lều ấm áp che sương đêm cho mình nhé!',
        'Lều trại xinh xắn để chúng mình ngủ trưa đón gió!',
        'Thêm lều cắm trại kiên cố đón những chuyến đi xa!'
    ],
    'cafe': [
        'Pha một ly cà phê ấm sưởi ấm sớm mai rừng núi nào!',
        'Mùi cà phê thơm lừng giữa thiên nhiên thật tuyệt!',
        'Ly cà phê phin đậm đà cho ngày mới đầy năng lượng!'
    ],
    'an': [
        'Bụng mình reo rồi, chuẩn bị chút đồ ăn dã ngoại nhé!',
        'Bánh mì kẹp thơm ngon nạp năng lượng đi bộ đường dài!',
        'Chút đồ ăn nhẹ cho buổi dã ngoại nào!'
    ],
    'congcu': [
        'Thắp sáng góc trại bằng chiếc đèn dã ngoại ấm áp nhé!',
        'Ánh đèn lung linh cho đêm cắm trại thêm rực rỡ!',
        'Chuẩn bị đèn chiếu sáng quanh khu vực lều trại nào!'
    ],
    'tham': [
        'Trải thảm êm ra bãi cỏ để mình lăn lộn ngắm mây nào!',
        'Thảm dã ngoại hoa văn xinh xắn cho góc trại!',
        'Ngả lưng trên tấm thảm êm hít thở không khí trong lành!'
    ],
    'bep': [
        'Đốt bếp lửa trại ấm cúng để nướng đồ ăn đêm nhé!',
        'Nhóm ngọn lửa hồng sưởi ấm giữa chiều se lạnh nào!',
        'Bếp nướng dã ngoại tiện lợi cho bữa tối thịnh soạn!'
    ],
    'antoan': [
        'Chuẩn bị nguồn điện dự phòng cho chuyến dã ngoại dài ngày nhé!',
        'Nạp đầy năng lượng để quạt và đèn trại luôn hoạt động!',
        'Trạm điện thông minh giúp khu trại tiện nghi như ở nhà!'
    ],
    'qua': [
        'Thêm chút trái cây tươi mát tráng miệng bên bàn tiệc nhé!',
        'Trái cây mọng nước ngọt lành giải nhiệt giữa rừng thông!',
        'Giỏ quả tươi đầy sắc màu cho buổi picnic thêm rực rỡ!'
    ],
    'hoa': [
        'Hái vài bông hoa rừng cắm bình trang trí bàn trại nhé!',
        'Hương hoa đồng nội thơm dịu làm khu trại thơ mộng quá!',
        'Thêm bình hoa xinh xắn cho góc lều tràn ngập sức sống!'
    ],
    'thucung': [
        'Tìm giúp mình món đồ chơi để nô đùa trên bãi cỏ nhé!',
        'Có thêm đồ chơi mới là tụi mình chạy nhảy cả ngày luôn!',
        'Chuẩn bị góc đồ chơi xinh xắn cho các bạn thú cưng nào!'
    ],
    'cauca': [
        'Chuẩn bị cần câu ra bờ suối câu cá cùng mình nhé!',
        'Hôm nay nước suối trong vắt, đi câu cá và chèo kayak thôi!',
        'Sắm thêm đồ nghề câu cá và ống nhòm thám hiểm rừng nào!'
    ]
};

function getPetOrderDialogue(itemId) {
    if (itemId && ITEM_STORY_DIALOGUES[itemId]) {
        return ITEM_STORY_DIALOGUES[itemId];
    }
    var line = itemLine(itemId);
    var list = PET_ORDER_DIALOGUES[line] || [
        'Hãy giúp mình ghép món đồ cắm trại này nhé!',
        'Khu trại của chúng mình sắp hoàn hảo rồi!',
        'Cùng chuẩn bị đồ nghề cho chuyến dã ngoại nào!'
    ];
    return list[Math.floor(Math.random() * list.length)];
}

// =========================================================================
// THUẬT TOÁN SINH NHIỆM VỤ DỰNG TRẠI LIÊN TỤC (MODEL B)
// Áp dụng "Bộ 4 Tầng Chống Lặp" (4-Tier Anti-Duplication System)
// =========================================================================

// Tầng 3: Phân tầng dải Tier khả dụng theo Slot (easy/medium/hard) & Level người chơi
// Bắt đầu từ tối thiểu Level 3 và tăng dần theo cấp người chơi (lên tối đa Level 12)
function getContinuousOrderTierRange(pLv, tierHint) {
    pLv = Math.max(1, parseInt(pLv, 10) || 1);
    if (tierHint === 'easy') {
        if (pLv <= 3) return [{ tier: 3, w: 100 }];
        if (pLv <= 6) return [{ tier: 3, w: 60 }, { tier: 4, w: 40 }];
        if (pLv <= 10) return [{ tier: 3, w: 40 }, { tier: 4, w: 45 }, { tier: 5, w: 15 }];
        if (pLv <= 14) return [{ tier: 4, w: 40 }, { tier: 5, w: 45 }, { tier: 6, w: 15 }];
        if (pLv <= 17) return [{ tier: 4, w: 25 }, { tier: 5, w: 45 }, { tier: 6, w: 30 }];
        return [{ tier: 5, w: 30 }, { tier: 6, w: 45 }, { tier: 7, w: 25 }];
    } else if (tierHint === 'medium') {
        if (pLv <= 3) return [{ tier: 3, w: 50 }, { tier: 4, w: 50 }];
        if (pLv <= 6) return [{ tier: 4, w: 55 }, { tier: 5, w: 45 }];
        if (pLv <= 10) return [{ tier: 4, w: 30 }, { tier: 5, w: 45 }, { tier: 6, w: 25 }];
        if (pLv <= 14) return [{ tier: 5, w: 30 }, { tier: 6, w: 45 }, { tier: 7, w: 25 }];
        if (pLv <= 17) return [{ tier: 6, w: 25 }, { tier: 7, w: 45 }, { tier: 8, w: 30 }];
        return [{ tier: 6, w: 20 }, { tier: 7, w: 35 }, { tier: 8, w: 30 }, { tier: 9, w: 15 }];
    } else { // 'hard'
        if (pLv <= 3) return [{ tier: 4, w: 70 }, { tier: 5, w: 30 }];
        if (pLv <= 6) return [{ tier: 5, w: 50 }, { tier: 6, w: 50 }];
        if (pLv <= 10) return [{ tier: 5, w: 30 }, { tier: 6, w: 45 }, { tier: 7, w: 25 }];
        if (pLv <= 14) return [{ tier: 6, w: 30 }, { tier: 7, w: 40 }, { tier: 8, w: 30 }];
        if (pLv <= 17) return [{ tier: 7, w: 25 }, { tier: 8, w: 35 }, { tier: 9, w: 25 }, { tier: 10, w: 15 }];
        return [{ tier: 8, w: 20 }, { tier: 9, w: 30 }, { tier: 10, w: 25 }, { tier: 11, w: 15 }, { tier: 12, w: 10 }];
    }
}

// Sở thích phân nhóm vật phẩm của từng Thú cưng khi đặt đơn hàng (Pet Order Preferences)
var PET_PREFERENCES = {
    'character01': ['trai', 'ghe', 'ban'],         // Golden: Đồ cắm trại & bàn ghế cơ bản
    'character05': ['congcu', 'bep', 'an'],        // Labrador: Thám hiểm hoang dã & bếp nướng
    'character04': ['an', 'cafe', 'tham'],         // Poodle: Bữa ăn nhẹ, cà phê & thảm dã ngoại
    'character03': ['antoan', 'trai', 'bep'],      // Bulldog: Lều vững chãi & dụng cụ an toàn
    'character02': ['antoan', 'congcu', 'trai'],   // Béc-giê: Tuần tra & dụng cụ sinh tồn
    'character10': ['tham', 'cafe', 'ghe'],        // Ba Tư: Thảm êm, cà phê & ghế thư giãn
    'character09': ['an', 'trai', 'bep'],          // Maine Coon: Tiệc nướng ngoài trời & lều lớn
    'character08': ['tham', 'ghe', 'cafe'],        // Ragdoll: Nệm ấm, ghế xếp lười & đồ uống
    'character07': ['cafe', 'an', 'tham'],         // Mèo Anh: Trà chiều & đồ ăn ngon
    'character06': ['congcu', 'an', 'antoan']      // Xiêm: Đồ nghề nhanh nhẹn & do thám
};

function pickPetForOrder(orderItemLine, existingPetIds) {
    var owned = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.ownedPets) && SAVE.ownedPets.length > 0)
        ? SAVE.ownedPets.slice()
        : ['character01'];

    // Nếu chỉ có 1 thú cưng (khởi đầu là Golden), luôn là chú chó đó đặt đơn
    if (owned.length === 1) return owned[0];

    var existing = Array.isArray(existingPetIds) ? existingPetIds : [];

    // Ưu tiên chọn thú cưng đã mua chưa có đơn trên bàn cờ để tạo sự đa dạng
    var pool = owned.filter(function (p) { return existing.indexOf(p) === -1; });
    if (!pool.length) pool = owned.slice();

    // Trong nhóm này, ưu tiên thú cưng có sở thích trùng với dòng vật phẩm được sinh
    var matched = pool.filter(function (p) {
        var prefs = PET_PREFERENCES[p] || [];
        return prefs.indexOf(orderItemLine) !== -1;
    });

    var finalPool = (matched.length > 0) ? matched : pool;
    return finalPool[Math.floor(Math.random() * finalPool.length)];
}

// =============================================================================
// THUẬT TOÁN TẠO ĐƠN HÀNG THÚ CƯNG (3 SLOT CỐ ĐỊNH, PHÂN BỔ 3 MÁY PHÁT, CHỐNG LẶP 15 MÓN)
// 1. Cấu trúc 3 Slot Cố Định:
//    - Slot 1 (Khó - Rút Năng Lượng): level = (Max Level đã từng ghép) - Random(0..2), tối thiểu Lv 7. Tỉ lệ 100%.
//    - Slot 2 (Vừa - Sinh Vàng Lẻ): Level 4 đến Level 6. Tỉ lệ 100%.
//    - Slot 3 (Dễ - Chống Kẹt Bàn Cờ): Level 1 đến Level 3. Tỉ lệ 70% (30% đơn chỉ có 2 món).
// 2. Trọng số Máy phát (Generator Weighting):
//    - 3 Slot phải chọn 3 nhánh thuộc 3 Máy phát khác nhau để phân bổ đều áp lực nhấn máy.
// 3. Cơ chế Chống lặp (Anti-Repetition Array):
//    - Lưu ID 15 item gần nhất đã xuất hiện. Nếu New_Item in Recent_Items -> Reroll!
// =============================================================================

var GENERATOR_BRANCH_MAP = {
    'generator_cooler': ['ban', 'ghe', 'trai'],
    'generator_backpack': ['an', 'qua', 'cafe'],
    'generator_crate': ['congcu', 'antoan', 'tham'],
    'generator_wood': ['bep', 'hoa'],
    'generator_animal': ['thucung', 'cauca']
};

var ALL_PERMUTATIONS = [
    ['generator_cooler', 'generator_backpack', 'generator_crate'],
    ['generator_cooler', 'generator_crate', 'generator_backpack'],
    ['generator_backpack', 'generator_cooler', 'generator_crate'],
    ['generator_backpack', 'generator_crate', 'generator_cooler'],
    ['generator_crate', 'generator_cooler', 'generator_backpack'],
    ['generator_crate', 'generator_backpack', 'generator_cooler']
];

function getGeneratorForLine(line) {
    if (!line) return 'generator_cooler';
    for (var genId in GENERATOR_BRANCH_MAP) {
        if (GENERATOR_BRANCH_MAP[genId].indexOf(line) !== -1) {
            return genId;
        }
    }
    return 'generator_cooler';
}

// Xác định danh sách máy phát ĐANG ĐẶT TRÊN BÀN CHƠI:
// - Bắt đầu game (Level 1..3): Chỉ có Xe Kéo Cắm Trại ('generator_cooler') trên bàn cờ.
// - Level 4: Ba Lô ('generator_backpack') xuất hiện bên trái chú chó; chỉ khi người chơi KÉO VÀO BÀN CỜ thì mới tính là đang hoạt động!
// - Level 7: Thùng Đồ ('generator_crate') xuất hiện bên trái chú chó; chỉ khi người chơi KÉO VÀO BÀN CỜ thì mới tính là đang hoạt động!
function getActiveGeneratorsForOrders(board) {
    var active = ['generator_cooler'];
    var b = board || (typeof boardData !== 'undefined' ? boardData : (typeof SAVE !== 'undefined' && SAVE ? SAVE.persistentBoard : null));
    if (Array.isArray(b)) {
        b.forEach(function (c) {
            if (c && c.id && GENERATORS[c.id] && !c.isRock && !c.isLocked && active.indexOf(c.id) === -1) {
                active.push(c.id);
            }
        });
    }
    if (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.campStorage)) {
        SAVE.campStorage.forEach(function (stashedId) {
            if (stashedId && GENERATORS[stashedId] && active.indexOf(stashedId) === -1) {
                active.push(stashedId);
            }
        });
    }
    return active;
}

// Danh sách máy phát đã đủ cấp độ mở khóa (Lv.4 -> Giỏ Picnic, Lv.5 -> Gốc Cây Thảo Mộc Tự Sinh, Lv.7 -> Ba Lô, Lv.13 -> Giỏ Thú Cưng)
function getPendingDockGenerators(board, playerLv) {
    var pLv = (typeof playerLv === 'number' && playerLv > 0)
        ? playerLv
        : ((typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : 1);

    var unlockLevels = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.initialBoard && GAME_CONFIG.initialBoard.generatorUnlockLevels)
        ? GAME_CONFIG.initialBoard.generatorUnlockLevels
        : { generator_cooler: 1, generator_backpack: 4, generator_wood: 5, generator_crate: 7, generator_animal: 13 };

    var onBoard = new Set(['generator_cooler']);
    var b = board || (typeof boardData !== 'undefined' ? boardData : (typeof SAVE !== 'undefined' && SAVE ? SAVE.persistentBoard : null));
    if (Array.isArray(b)) {
        b.forEach(function (c) {
            if (c && c.id && GENERATORS[c.id] && !c.isRock && !c.isLocked) {
                onBoard.add(c.id);
            }
        });
    }
    if (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.campStorage)) {
        SAVE.campStorage.forEach(function (stashedId) {
            if (stashedId && GENERATORS[stashedId]) {
                onBoard.add(stashedId);
            }
        });
    }

    var pending = [];
    var orderedGens = ['generator_backpack', 'generator_wood', 'generator_crate', 'generator_animal'];
    var defaultUnlockMap = { generator_backpack: 4, generator_wood: 5, generator_crate: 7, generator_animal: 13 };
    orderedGens.forEach(function (gId) {
        var reqLv = unlockLevels[gId] || defaultUnlockMap[gId] || 99;
        if (pLv >= reqLv && !onBoard.has(gId)) {
            pending.push(gId);
        }
    });
    return pending;
}

// Không tự động đặt Ba Lô / Thùng Đồ lên bàn cờ nữa (người chơi tự kéo từ icon bên trái chú chó khi đạt Level 4 và Level 7)
function checkAndUnlockGeneratorsByMilestone(board) {
    return [];
}

function getMaxDiscoveredLevelForLine(line) {
    var maxLv = 0;
    if (typeof SAVE !== 'undefined' && SAVE && SAVE.discovered) {
        Object.keys(SAVE.discovered).forEach(function (id) {
            if (id.indexOf(line + '_lv') === 0) {
                var lv = parseInt(id.split('_lv')[1], 10) || 0;
                if (lv > maxLv) maxLv = lv;
            }
        });
    }
    if (typeof boardData !== 'undefined' && Array.isArray(boardData)) {
        boardData.forEach(function (c) {
            if (c && c.id && c.id.indexOf(line + '_lv') === 0 && !c.isRock && !c.isBubble) {
                var lv = parseInt(c.id.split('_lv')[1], 10) || 0;
                if (lv > maxLv) maxLv = lv;
            }
        });
    }
    return maxLv;
}

function getSlotCandidates(genId, slotType, existingIds, recentItems, orderNum) {
    var branches = GENERATOR_BRANCH_MAP[genId] || ['ban', 'ghe', 'trai'];
    var cands = [];
    var pCap = (typeof getProgressCapForOrder === 'function')
        ? getProgressCapForOrder(orderNum)
        : ((typeof getProgressCap === 'function') ? getProgressCap() : 3);

    branches.forEach(function (b) {
        var lineCap = (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(b) : 12;
        var cap = Math.min(lineCap, pCap);
        if (slotType === 'hard') {
            var hardCap = cap;
            var minHardLv = Math.max(2, hardCap - 2);
            for (var lv = minHardLv; lv <= hardCap; lv++) {
                var id = b + '_lv' + lv;
                if (!cands.some(function (c) { return c.id === id; })) {
                    cands.push({ id: id, line: b, level: lv });
                }
            }
        } else if (slotType === 'medium') {
            var medCap = Math.max(2, Math.min(cap, pCap - 1));
            var minMedLv = Math.max(2, medCap - 2);
            for (var mlv = minMedLv; mlv <= medCap; mlv++) {
                var midId = b + '_lv' + mlv;
                if (!cands.some(function (c) { return c.id === midId; })) {
                    cands.push({ id: midId, line: b, level: mlv });
                }
            }
        } else {
            var easyCap = Math.max(2, Math.min(cap, pCap - 2));
            for (var elv = 2; elv <= easyCap; elv++) {
                var easyId = b + '_lv' + elv;
                if (!cands.some(function (c) { return c.id === easyId; })) {
                    cands.push({ id: easyId, line: b, level: elv });
                }
            }
        }
    });

    var valid = cands.filter(function (c) {
        return existingIds.indexOf(c.id) === -1 && recentItems.indexOf(c.id) === -1;
    });
    return { all: cands, valid: valid };
}

function generatePetOrderGroup(petId, playerLevel, existingIds, history15, itemCountHint) {
    playerLevel = Math.max(1, parseInt(playerLevel, 10) || 1);
    existingIds = Array.isArray(existingIds) ? existingIds.slice() : [];

    var recentItems = Array.isArray(history15) ? history15.slice(-15) :
        ((typeof SAVE !== 'undefined' && Array.isArray(SAVE.recentOrdersHistory)) ? SAVE.recentOrdersHistory.slice(-15) : []);

    var shouldIncludeSlot3 = (itemCountHint !== undefined)
        ? (itemCountHint >= 3)
        : (Math.random() < 0.70);

    var activeGens = (typeof getActiveGeneratorsForOrders === 'function')
        ? getActiveGeneratorsForOrders()
        : ['generator_cooler', 'generator_backpack', 'generator_crate'];

    // Phân bổ máy phát cho từng Slot theo số lượng máy phát đang mở
    var genSlot1, genSlot2, genSlot3;
    if (activeGens.length === 1) {
        // 3 đơn đầu: Chỉ có Xe Kéo -> cả 3 slot thuộc Xe Kéo nhưng sẽ chia đều 3 nhánh (ban, ghe, trai)
        genSlot1 = activeGens[0];
        genSlot2 = activeGens[0];
        genSlot3 = activeGens[0];
    } else if (activeGens.length === 2) {
        // Đơn 4-6: Có Xe Kéo + Ba Lô -> Slot 1 và 2 thuộc 2 máy khác nhau
        var shuf2 = activeGens.slice().sort(function () { return Math.random() - 0.5; });
        genSlot1 = shuf2[0];
        genSlot2 = shuf2[1];
        genSlot3 = activeGens[Math.floor(Math.random() * activeGens.length)];
    } else {
        // Đơn 7+: Đủ cả 3 máy -> Slot 1, 2, 3 mỗi slot thuộc 1 máy phát hoàn toàn khác nhau
        var shuf3 = activeGens.slice().sort(function () { return Math.random() - 0.5; });
        genSlot1 = shuf3[0];
        genSlot2 = shuf3[1];
        genSlot3 = shuf3[2];
    }

    var groupOrders = [];
    var tempExisting = existingIds.slice();
    var usedLines = [];

    function pickSlotCandidate(genId, slotType) {
        var cands = getSlotCandidates(genId, slotType, tempExisting, recentItems);
        // Tuyệt đối không chọn nhánh đã xuất hiện trong nhóm đơn này (chống trùng nhánh)
        var pool = cands.valid.filter(function (c) { return usedLines.indexOf(c.line) === -1; });
        if (pool.length === 0) pool = cands.all.filter(function (c) { return usedLines.indexOf(c.line) === -1; });
        if (pool.length === 0) pool = cands.valid;
        if (pool.length === 0) pool = cands.all;

        var chosen = pool[Math.floor(Math.random() * pool.length)];
        tempExisting.push(chosen.id);
        usedLines.push(chosen.line);
        return chosen;
    }

    var cand1 = pickSlotCandidate(genSlot1, 'hard');
    var cand2 = pickSlotCandidate(genSlot2, 'medium');
    var cand3 = shouldIncludeSlot3 ? pickSlotCandidate(genSlot3, 'easy') : null;

    function makeOrder(cand, slotName) {
        var orderId = cand.id;
        var goldRw = (typeof orderReward === 'function') ? orderReward(orderId) : 50;
        var expRw = (typeof orderExp === 'function') ? orderExp(orderId) : 15;
        existingIds.push(orderId);
        recentItems.push(orderId);
        return {
            id: orderId,
            done: false,
            gold: goldRw,
            exp: expRw,
            petId: petId,
            stashed: false,
            slotType: slotName
        };
    }

    if (cand1) groupOrders.push(makeOrder(cand1, 'hard'));
    if (cand2) groupOrders.push(makeOrder(cand2, 'medium'));
    if (cand3) groupOrders.push(makeOrder(cand3, 'easy'));

    // Cập nhật bộ đệm lịch sử chống lặp (tối đa 15 item gần nhất)
    if (typeof SAVE !== 'undefined' && SAVE) {
        SAVE.recentOrdersHistory = recentItems.slice(-15);
    }

    return {
        petId: petId,
        orders: groupOrders
    };
}

function generateContinuousOrder(playerLevel, existingIds, tierHint, justDeliveredId, recentHistory, existingPetIds) {
    existingIds = existingIds || [];
    var recentItems = Array.isArray(recentHistory) ? recentHistory.slice(-15) :
        ((typeof SAVE !== 'undefined' && Array.isArray(SAVE.recentOrdersHistory)) ? SAVE.recentOrdersHistory.slice(-15) : []);

    var allGens = (typeof getActiveGeneratorsForOrders === 'function')
        ? getActiveGeneratorsForOrders()
        : ['generator_cooler', 'generator_backpack', 'generator_crate'];
    var existingLines = existingIds.map(function (id) { return String(id).split('_lv')[0]; });
    var usedGens = existingLines.map(getGeneratorForLine);

    var availableGens = allGens.filter(function (g) { return usedGens.indexOf(g) === -1; });
    if (!availableGens.length) availableGens = allGens.slice();
    var chosenGen = availableGens[Math.floor(Math.random() * availableGens.length)];

    var branches = GENERATOR_BRANCH_MAP[chosenGen] || ['ban', 'ghe', 'trai'];
    var allCandidates = [];

    var pCap = (typeof getProgressCap === 'function') ? getProgressCap() : 3;
    branches.forEach(function (b) {
        var lineCap = (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(b) : 12;
        var cap = Math.min(lineCap, pCap);
        if (tierHint === 'hard') {
            var hardCap = cap;
            var minHardLv = Math.max(2, hardCap - 2);
            for (var lv = minHardLv; lv <= hardCap; lv++) {
                allCandidates.push({ id: b + '_lv' + lv, line: b, level: lv });
            }
        } else if (tierHint === 'easy') {
            var easyCap = Math.max(2, Math.min(cap, pCap - 2));
            for (var elv = 2; elv <= easyCap; elv++) {
                allCandidates.push({ id: b + '_lv' + elv, line: b, level: elv });
            }
        } else {
            // medium
            var medCap = Math.max(2, Math.min(cap, pCap - 1));
            var minMedLv = Math.max(2, medCap - 2);
            for (var mlv = minMedLv; mlv <= medCap; mlv++) {
                allCandidates.push({ id: b + '_lv' + mlv, line: b, level: mlv });
            }
        }
    });

    var valid = allCandidates.filter(function (cand) {
        if (existingIds.indexOf(cand.id) !== -1) return false;
        if (justDeliveredId && cand.id === justDeliveredId) return false;
        if (recentItems.indexOf(cand.id) !== -1) return false;
        return true;
    });

    var chosen = null;
    if (valid.length > 0) {
        chosen = valid[Math.floor(Math.random() * valid.length)];
    } else {
        var nonExisting = allCandidates.filter(function (c) {
            return existingIds.indexOf(c.id) === -1 && (!justDeliveredId || c.id !== justDeliveredId);
        });
        var pool = nonExisting.length > 0 ? nonExisting : allCandidates;
        var bestCand = pool[0];
        var minRecentIdx = 9999;
        pool.forEach(function (c) {
            var idx = recentItems.indexOf(c.id);
            if (idx === -1) {
                minRecentIdx = -1;
                bestCand = c;
            } else if (idx < minRecentIdx) {
                minRecentIdx = idx;
                bestCand = c;
            }
        });
        chosen = bestCand;
    }

    var orderId = chosen.id;
    var goldRw = (typeof orderReward === 'function') ? orderReward(orderId) : 50;
    var expRw = (typeof orderExp === 'function') ? orderExp(orderId) : 15;
    var chosenPetId = pickPetForOrder(chosen.line, existingPetIds);

    return {
        id: orderId,
        done: false,
        gold: goldRw,
        exp: expRw,
        petId: chosenPetId,
        stashed: false,
        slotType: tierHint || 'medium'
    };
}

// =============================================================================
// HỆ THỐNG NHIỆM VỤ LAI (HYBRID ORDER SYSTEM: SLOT 1 CỐ ĐỊNH + SLOT 2 & 3 ĐỘNG QUÉT BÀN CỜ)
// - Slot 1 (Món Khó - Cố định 100%): Nhiệm vụ Cốt truyện (Main Quest) từ GAME_CONFIG.curatedOrders.
// - Slot 2 & 3 (Món Vừa & Dễ - Động 100%): Nhiệm vụ Tiêu thụ (Side Quests) dùng thuật toán Board Scanner
//   quét toàn bộ 63 ô trên bàn cờ (Lv.2 -> Lv.6), ưu tiên nhánh đang ứ đọng nhiều nhất,
//   giao nhiệm vụ "Mồi" (Teasing +1 cấp) hoặc "May mắn" (Serendipity khớp chính xác món đang găm),
//   và kích hoạt Chế độ "Giải cứu" (Van xả áp suất ở Slot 3) khi bàn cờ đầy trên 85%-90%!
// =============================================================================

function getHybridOrderConfig() {
    var cfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.hybridOrders) ? GAME_CONFIG.hybridOrders : {};
    return {
        enabled: cfg.enabled !== false,
        slot1OverMergeProtection: cfg.slot1OverMergeProtection !== false,
        minScanLevel: cfg.minScanLevel || 2,
        maxScanLevel: cfg.maxScanLevel || 6,
        absorbOverMergedInSlot2: cfg.absorbOverMergedInSlot2 !== false,
        teasingProbability: (typeof cfg.teasingProbability === 'number') ? cfg.teasingProbability : 0.55,
        serendipityProbability: (typeof cfg.serendipityProbability === 'number') ? cfg.serendipityProbability : 0.45,
        rescueFillThreshold: (typeof cfg.rescueFillThreshold === 'number') ? cfg.rescueFillThreshold : 0.85,
        liveRescueFillThreshold: (typeof cfg.liveRescueFillThreshold === 'number') ? cfg.liveRescueFillThreshold : 0.90
    };
}

// Bước 1 & 2: Quét toàn bộ 63 ô trên bàn cờ (Scan & Filter Lv.2 -> Lv.6) và phân tích mật độ ứ đọng theo nhánh
function scanBoardForDynamicOrders(board, reservedIds, activeGens) {
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    if (!b && typeof SAVE !== 'undefined' && SAVE && SAVE.persistentBoard && Array.isArray(SAVE.persistentBoard.boardData)) {
        b = SAVE.persistentBoard.boardData;
    }

    var hCfg = getHybridOrderConfig();
    var gens = Array.isArray(activeGens) && activeGens.length ? activeGens : getActiveGeneratorsForOrders(b);
    var activeLines = [];
    gens.forEach(function (gId) {
        (GENERATOR_BRANCH_MAP[gId] || []).forEach(function (ln) {
            if (activeLines.indexOf(ln) === -1) activeLines.push(ln);
        });
    });
    if (!activeLines.length) activeLines = ['ban', 'ghe', 'trai'];

    var reservedCountMap = {};
    if (Array.isArray(reservedIds)) {
        reservedIds.forEach(function (id) {
            if (id) reservedCountMap[id] = (reservedCountMap[id] || 0) + 1;
        });
    }

    var byBranch = {};
    activeLines.forEach(function (ln) {
        byBranch[ln] = {
            line: ln,
            totalCount: 0,
            midCount: 0,
            lowCount: 0,
            byLv: {},
            webByLv: {},
            midLevels: [],
            lowLevels: [],
            overMergedLevels: []
        };
    });

    var openCells = 0;
    var occupiedCells = 0;

    if (Array.isArray(b)) {
        for (var i = 0; i < b.length; i++) {
            var c = b[i];
            if (!c || c.isRock) continue;
            if (!c.isLocked) {
                openCells++;
                if (c.id) occupiedCells++;
            }
            if (!c.id || c.isBubble || GENERATORS[c.id]) continue;

            var ln = itemLine(c.id);
            var lv = itemLv(c.id);
            if (!byBranch[ln]) continue;

            if (c.isLocked) {
                byBranch[ln].webByLv[lv] = (byBranch[ln].webByLv[lv] || 0) + 1;
            } else {
                // Trừ các vật phẩm đã được giữ chỗ cho Slot trước đó
                if (reservedCountMap[c.id] && reservedCountMap[c.id] > 0) {
                    reservedCountMap[c.id]--;
                    continue;
                }
                byBranch[ln].totalCount++;
                byBranch[ln].byLv[lv] = (byBranch[ln].byLv[lv] || 0) + 1;
                if (lv >= hCfg.minScanLevel && lv <= hCfg.maxScanLevel) {
                    byBranch[ln].midCount++;
                }
                if (lv >= 2 && lv <= 4) {
                    byBranch[ln].lowCount++;
                }
            }
        }
    }

    activeLines.forEach(function (ln) {
        var st = byBranch[ln];
        for (var lv = hCfg.maxScanLevel; lv >= hCfg.minScanLevel; lv--) {
            if ((st.byLv[lv] || 0) > 0) st.midLevels.push(lv);
        }
        for (var llv = 2; llv <= 4; llv++) {
            if ((st.byLv[llv] || 0) > 0) st.lowLevels.push(llv);
        }
        for (var olv = MAX_ITEM_LV; olv >= 6; olv--) {
            if ((st.byLv[olv] || 0) > 0) st.overMergedLevels.push(olv);
        }
    });

    var emptyCount = Math.max(0, openCells - occupiedCells);
    var fillRatio = openCells > 0 ? (occupiedCells / openCells) : 0;
    var isRescueMode = (openCells > 0) && (fillRatio >= hCfg.rescueFillThreshold || emptyCount <= 3);
    var isLiveRescueMode = (openCells > 0) && (fillRatio >= hCfg.liveRescueFillThreshold || emptyCount <= 2);

    return {
        byBranch: byBranch,
        activeLines: activeLines,
        openCells: openCells,
        occupiedCells: occupiedCells,
        emptyCount: emptyCount,
        fillRatio: fillRatio,
        isRescueMode: isRescueMode,
        isLiveRescueMode: isLiveRescueMode
    };
}

// Ngữ cảnh cốt truyện lúc mới chơi cho chú chó (ngắn gọn tối đa <= 68 ký tự)
var EARLY_CAMP_STORY_CONTEXT = {
    1: {
        preferredLines: ['ghe', 'ban', 'trai'],
        dialogue: 'Gâu! Chạm Xe Kéo ghép Bàn Ghế dựng trại đầu tiên nhé!'
    },
    2: {
        preferredLines: ['trai', 'ban', 'ghe'],
        dialogue: 'Tuyệt quá! Ghép Lều và Bàn Ghế để phá ô mạng nhện nhé!'
    },
    3: {
        preferredLines: ['ban', 'ghe', 'trai'],
        dialogue: 'Gió rừng mát ghê! Ghép các món đang có giao cho mình nhé!'
    },
    4: {
        preferredLines: ['trai', 'ghe', 'ban'],
        dialogue: 'Bãi trại rộng dần rồi! Ghép các món lẻ lên cấp cao nào!'
    },
    5: {
        preferredLines: ['ghe', 'trai', 'ban'],
        dialogue: 'Khéo lắm! Tiếp tục ghép đồ để chuẩn bị đón túi mới nhé!'
    },
    6: {
        preferredLines: ['ban', 'trai', 'ghe'],
        dialogue: 'Khu trại đẹp rồi! Cùng mình dọn gọn để mở rộng đất nào!'
    }
};

// =============================================================================
// HỆ THỐNG NHIỆM VỤ TỰ ĐỘNG LINH ĐỘNG (DYNAMIC ORDERS):
// 1. Không có 2 item cùng nhánh với nhau trong cùng 1 bộ 3 order (3 slot thuộc 3 nhánh hoàn toàn khác biệt).
// 2. Cấp độ order PHẢI CAO HƠN cấp độ item đang có trên bàn chơi cho nhánh đó (+1 cấp).
// 3. Nếu trên bàn chơi CHƯA CÓ nhánh item đó, mặc định cấp order BẰNG LEVEL với nhánh item đang có trên bàn chơi (baseLevel).
// 4. Khi xuất hiện thì cố định 100%, người chơi nộp đơn xong mới chuyển sang nhiệm vụ mới.
// =============================================================================

function getBoardBranchStats(board, activeLines) {
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    if (!b && typeof SAVE !== 'undefined' && SAVE && SAVE.persistentBoard && Array.isArray(SAVE.persistentBoard.boardData)) {
        b = SAVE.persistentBoard.boardData;
    }

    var lines = Array.isArray(activeLines) && activeLines.length ? activeLines : ['ban', 'ghe', 'trai'];
    var maxBoardLvByLine = {};
    var maxUnlockedLvByLine = {};
    var countByLine = {};
    var unlockedCountByLine = {};
    var webCountByLine = {};
    var maxWebLvByLine = {};
    var overallBoardMaxLv = 0;
    var overallUnlockedMaxLv = 0;

    lines.forEach(function (ln) {
        maxBoardLvByLine[ln] = 0;
        maxUnlockedLvByLine[ln] = 0;
        countByLine[ln] = 0;
        unlockedCountByLine[ln] = 0;
        webCountByLine[ln] = 0;
        maxWebLvByLine[ln] = 0;
    });

    if (Array.isArray(b)) {
        for (var i = 0; i < b.length; i++) {
            var c = b[i];
            if (!c || c.isRock || c.isBubble || !c.id || GENERATORS[c.id]) continue;
            var ln = itemLine(c.id);
            var lv = itemLv(c.id);
            if (lines.indexOf(ln) === -1) continue;

            countByLine[ln] = (countByLine[ln] || 0) + 1;
            if (c.isLocked) {
                webCountByLine[ln] = (webCountByLine[ln] || 0) + 1;
                if (lv > (maxWebLvByLine[ln] || 0)) {
                    maxWebLvByLine[ln] = lv;
                }
            } else {
                unlockedCountByLine[ln] = (unlockedCountByLine[ln] || 0) + 1;
                if (lv > (maxUnlockedLvByLine[ln] || 0)) {
                    maxUnlockedLvByLine[ln] = lv;
                }
                if (lv > overallUnlockedMaxLv) {
                    overallUnlockedMaxLv = lv;
                }
            }
            if (lv > (maxBoardLvByLine[ln] || 0)) {
                maxBoardLvByLine[ln] = lv;
            }
            if (lv > overallBoardMaxLv) {
                overallBoardMaxLv = lv;
            }
        }
    }

    // Cấp cơ sở tính trên các item tự do (không bị mạng nhện)
    var baseLevel = Math.max(2, overallUnlockedMaxLv);

    return {
        lines: lines,
        maxBoardLvByLine: maxBoardLvByLine,
        maxUnlockedLvByLine: maxUnlockedLvByLine,
        countByLine: countByLine,
        unlockedCountByLine: unlockedCountByLine,
        webCountByLine: webCountByLine,
        maxWebLvByLine: maxWebLvByLine,
        overallBoardMaxLv: overallBoardMaxLv,
        overallUnlockedMaxLv: overallUnlockedMaxLv,
        baseLevel: baseLevel
    };
}

// Lấy cấp độ đã order gần nhất của một nhánh item (dùng để đảm bảo khi lặp lại thì level sau phải cao hơn level trước)
function getLastOrderedLevelForLine(line) {
    if (!line) return 0;
    if (typeof SAVE !== 'undefined' && SAVE && SAVE.lastOrderedLevelByBranch && typeof SAVE.lastOrderedLevelByBranch[line] === 'number') {
        return SAVE.lastOrderedLevelByBranch[line];
    }
    if (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.recentOrdersHistory)) {
        for (var i = SAVE.recentOrdersHistory.length - 1; i >= 0; i--) {
            var id = SAVE.recentOrdersHistory[i];
            if (id && typeof itemLine === 'function' && itemLine(id) === line) {
                var lv = (typeof itemLevel === 'function') ? itemLevel(id) : parseInt((id.match(/_lv(\d+)$/) || [])[1], 10);
                if (typeof lv === 'number' && lv > 0) return lv;
            }
        }
    }
    return 0;
}

// BẢNG CẤP ĐỘ ORDER MỞ RỘNG (TĂNG +1 CẤP ĐẨY NHANH NHỊP GAME CHO TOÀN BỘ TIẾN TRÌNH):
// - Cấp 1 (Xe Kéo): Tối đa Lv.4 (Slot 1: Lv.4 | Slot 2-3: Lv.2 - 3)
// - Cấp 2 - 3 (Xe Kéo): Tối đa Lv.5 (Slot 1: Lv.5 | Slot 2-3: Lv.3 - 4)
// - Cấp 4 (Ba Lô Dã Ngoại): Tối đa Lv.6 (Slot 1: Lv.6 | Slot 2-3: Lv.3 - 5)
// - Cấp 5 (Thùng Bếp & Sinh Tồn): Tối đa Lv.7 (Slot 1: Lv.6 - 7 | Slot 2: Lv.5 - 6 | Slot 3: Lv.4 - 5)
// - Cấp 6 - 7 (Mở rộng đất tầng 2): Tối đa Lv.8 (Slot 1: Lv.8 | Slot 2: Lv.6 - 7)
// - Cấp 8 - 9 (Mở rộng đất tầng 3): Tối đa Lv.9 (Slot 1: Lv.9 | Slot 2: Lv.7 - 8)
// - Cấp 10 - 11 (Chinh phục cấp cao): Tối đa Lv.10 (Slot 1: Lv.10 | Slot 2: Lv.8 - 9)
// - Cấp 12 - 13 (Chinh phục cấp cao): Tối đa Lv.11 (Slot 1: Lv.11 | Slot 2: Lv.9 - 10)
// - Cấp 14+ (Đỉnh cao toàn game): Tối đa Lv.12 (Slot 1: Lv.12 - Cấp cao nhất toàn game)
function getMaxSensibleLevelForPlayer(playerLv) {
    var lv = Math.max(1, parseInt(playerLv, 10) || 1);
    if (lv <= 2) return 4;   // Lv 1-2: max Lv.4 (Bàn gỗ, Ghế tay vịn, Lều tăng che)
    if (lv <= 4) return 5;   // Lv 3-4: max Lv.5 (Ba Lô vừa mở ở Lv.4)
    if (lv <= 6) return 6;   // Lv 5-6: max Lv.6
    if (lv <= 8) return 7;   // Lv 7-8: max Lv.7 (Thùng Đồ vừa mở ở Lv.7)
    if (lv <= 11) return 8;  // Lv 9-11: max Lv.8
    if (lv <= 14) return 9;  // Lv 12-14: max Lv.9
    if (lv <= 18) return 10; // Lv 15-18: max Lv.10
    if (lv <= 22) return 11; // Lv 19-22: max Lv.11
    return 12;               // Lv 23+: max Lv.12 (Đỉnh cao toàn game)
}

function getProgressCap(deliveredOrders, playerLv) {
    var delivered = 0;
    if (typeof deliveredOrders === 'number' && deliveredOrders >= 0) {
        delivered = deliveredOrders;
    } else if (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.totalOrdersDelivered === 'number') {
        delivered = SAVE.totalOrdersDelivered;
    }
    var capFromOrders = Math.min(12, Math.floor(Math.max(0, delivered) / 4) + 4);
    var pLv = (typeof playerLv === 'number' && playerLv >= 1)
        ? playerLv
        : ((typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : 1);
    var capFromLevel = getMaxSensibleLevelForPlayer(pLv);
    // capFromLevel là trần cứng tuyệt đối theo Cấp độ Trại của người chơi (không bao giờ vượt quá cấp mà Trại hỗ trợ)
    return Math.min(capFromLevel, capFromOrders);
}

function getProgressCapForOrder(orderNum, playerLv) {
    var num = (typeof orderNum === 'number' && orderNum > 0)
        ? orderNum
        : ((typeof SAVE !== 'undefined' && SAVE && typeof SAVE.totalOrdersDelivered === 'number') ? (SAVE.totalOrdersDelivered + 1) : 1);

    var capFromOrders;
    if (num === 1) capFromOrders = 2; // Đơn 1 làm quen nhanh gọn: Lv.2
    else if (num <= 3) capFromOrders = 3; // Đơn 2 - 3 (Level 1): trần Lv.3
    else if (num <= 7) capFromOrders = 4; // Level 2: trần Lv.4
    else if (num <= 13) capFromOrders = 5; // Level 3: trần Lv.5
    else if (num <= 21) capFromOrders = 6; // Level 4: trần Lv.6
    else if (num <= 32) capFromOrders = 7; // Level 5-6: trần Lv.7
    else if (num <= 45) capFromOrders = 8; // Level 7-8: trần Lv.8
    else if (num <= 60) capFromOrders = 9; // Level 9-11: trần Lv.9
    else if (num <= 78) capFromOrders = 10; // Level 12-15: trần Lv.10
    else if (num <= 98) capFromOrders = 11; // Level 16-20: trần Lv.11
    else capFromOrders = 12;

    var pLv = (typeof playerLv === 'number' && playerLv >= 1)
        ? playerLv
        : ((typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : 1);
    var capFromLevel = getMaxSensibleLevelForPlayer(pLv);
    // capFromLevel là trần cứng tuyệt đối theo Cấp độ Trại của người chơi (không bao giờ vượt quá cấp mà Trại hỗ trợ)
    return Math.min(capFromLevel, capFromOrders);
}

// Xác định số lượng món hàng mục tiêu cho mỗi đơn:
// - Giai đoạn đầu (1..18): 2-3 món giúp làm quen & giữ nhịp mở khóa Ba Lô/Thùng Đồ mượt mà
// - Giai đoạn giữa (19+): xen kẽ 1-2 món (~1.67 slot/đơn) để bảo toàn quỹ 216 vật phẩm < Lv.10 tới cuối game
// - Solo 1 món tự động kích hoạt riêng cho các mốc Lv.10 - Lv.12
function getOrderSlotCount(orderNum) {
    var num = Math.max(1, parseInt(orderNum, 10) || 1);
    if (num <= 3) return 2;
    if (num <= 18) {
        var earlyCycle = [2, 2, 3, 2];
        return earlyCycle[(num - 4) % earlyCycle.length];
    }
    var midCycle = [2, 1, 2, 2, 1];
    return midCycle[(num - 19) % midCycle.length];
}

// Trần cấp độ khuyến nghị cho Slot 1 theo số thứ tự đơn hàng (tránh dồn toàn bộ Lv.10-12 về cuối game)
function getSlot1OrderCap(orderNum) {
    var num = Math.max(1, parseInt(orderNum, 10) || 1);
    if (num <= 1) return 3;
    if (num <= 4) return 4;
    if (num <= 10) return 5;
    if (num <= 19) return 6;
    if (num <= 31) return 7;
    if (num <= 45) return 8;
    if (num <= 59) return 9;
    if (num <= 75) return 10;
    if (num <= 91) return 11;
    return 12;
}

// Tính item order cho một nhánh cụ thể:
// - Khống chế trần cấp độ tối đa theo tiến trình (tăng +1 cấp cho toàn bộ để nhịp game hào hứng, cuốn hút).
// - Slot 1 (Món chính): được phép lên đến progressCap (Cấp 1: Lv.4; Cấp 2-3: Lv.5; Cấp 4: Lv.6; Cấp 5: Lv.7...).
// - Slot 2 (Món vừa): tối đa progressCap - 1 (tối thiểu Lv.2).
// - Slot 3 (Món nhẹ / van xả): tối đa progressCap - 2 (tối thiểu Lv.2).
// - Cơ chế Chống Lặp Tuyệt Đối: Kiểm tra lịch sử recentOrdersHistory và các item cùng nhóm để không lặp lại cùng 1 cấp liên tục!
// Ghi nhận vật phẩm vào lịch sử MRU (Most Recently Used) để chống lặp lại item liên tục
function recordItemInRecentOrdersHistory(itemId) {
    if (!itemId || typeof SAVE === 'undefined' || !SAVE) return;
    if (!Array.isArray(SAVE.recentOrdersHistory)) SAVE.recentOrdersHistory = [];
    var prevIdx = SAVE.recentOrdersHistory.indexOf(itemId);
    if (prevIdx !== -1) {
        SAVE.recentOrdersHistory.splice(prevIdx, 1);
    }
    SAVE.recentOrdersHistory.push(itemId);
    if (SAVE.recentOrdersHistory.length > 50) {
        SAVE.recentOrdersHistory = SAVE.recentOrdersHistory.slice(-50);
    }
    var ln = (typeof itemLine === 'function') ? itemLine(itemId) : String(itemId).split('_lv')[0];
    var lv = (typeof itemLevel === 'function') ? itemLevel(itemId) : (parseInt((String(itemId).match(/_lv(\d+)$/) || [])[1], 10) || 2);
    if (ln) {
        if (!Array.isArray(SAVE.recentBranchHistory)) SAVE.recentBranchHistory = [];
        SAVE.recentBranchHistory.push(ln);
        if (SAVE.recentBranchHistory.length > 40) {
            SAVE.recentBranchHistory = SAVE.recentBranchHistory.slice(-40);
        }
        if (!SAVE.lastOrderedLevelByBranch) SAVE.lastOrderedLevelByBranch = {};
        SAVE.lastOrderedLevelByBranch[ln] = lv;
    }
}

// =============================================================================
// CẤP ĐỘ TUẦN TỰ KẾ TIẾP CỦA MỖI CHUỖI VẬT PHẨM (STRICT SEQUENTIAL PROGRESSION):
// - Luôn trả về cấp độ nhỏ nhất (>= 2) mà người chơi CHƯA từng hoàn thành nhiệm vụ.
// - Bảo đảm người chơi lần lượt làm nhiệm vụ theo item level tăng dần (Lv.2 -> Lv.3 -> ... -> Max),
//   tuyệt đối không bỏ qua cấp trung gian để nhảy cóc lên cấp cao hơn!
// =============================================================================
function getNextSequentialQuestLevel(line) {
    var ln = (typeof line === 'string' && line.trim()) ? line.trim() : 'ban';
    var maxLv = (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(ln) : 12;
    for (var lv = 2; lv <= maxLv; lv++) {
        var id = ln + '_lv' + lv;
        var doneCnt = (typeof getCampItemCompletedCount === 'function') ? getCampItemCompletedCount(id) : 0;
        if (doneCnt <= 0) {
            return lv;
        }
    }
    return maxLv;
}
if (typeof window !== 'undefined') {
    window.getNextSequentialQuestLevel = getNextSequentialQuestLevel;
}

function computeDynamicOrderItemForBranch(line, stats, lastOrderedLevel, slotIdx, orderNum, existingInGroup) {
    var validLine = (typeof line === 'string' && line.trim()) ? line.trim() : 'ban';
    var progressCap = getProgressCapForOrder(orderNum);
    var maxLineCap = (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(validLine) : 12;
    var seqCap = getNextSequentialQuestLevel(validLine);
    var ceiling = Math.min(maxLineCap, seqCap, Math.max(progressCap, 2));

    var isSlot1 = (typeof slotIdx === 'number' && slotIdx === 0);
    var isSlot3 = (typeof slotIdx === 'number' && slotIdx === 2);

    // Slot 1 (món chính): cho phép lên đến ceiling (không bao giờ vượt seqCap)
    // Slot 2 & 3 (món phụ): giữ tối đa <= seqCap và không lấn sân Slot 1
    var effectiveCap;
    if (isSlot1) {
        effectiveCap = ceiling;
    } else if (isSlot3) {
        effectiveCap = Math.max(2, Math.min(maxLineCap, seqCap, ceiling - (ceiling >= 6 ? 2 : (ceiling >= 5 ? 1 : 0))));
    } else {
        effectiveCap = Math.max(2, Math.min(maxLineCap, seqCap, ceiling - (ceiling >= 5 ? 1 : 0)));
    }

    // Tập hợp toàn bộ các cấp độ khả dĩ trong khoảng [2 .. effectiveCap]
    var candidates = [];
    for (var lv = 2; lv <= effectiveCap; lv++) {
        candidates.push(lv);
    }
    if (candidates.length === 0) candidates = [2, 3];

    // Cấp độ kế tiếp của Slot 1 cho nhánh này (để Slot 2 & 3 không tranh mất vật phẩm cốt truyện sắp tới của Slot 1)
    var upcomingSlot1Lv = (typeof SAVE !== 'undefined' && SAVE && SAVE.slot1BranchLevelMap && typeof SAVE.slot1BranchLevelMap[validLine] === 'number')
        ? (SAVE.slot1BranchLevelMap[validLine] + 1)
        : 2;
    var lastBranchLv = (typeof SAVE !== 'undefined' && SAVE && SAVE.lastOrderedLevelByBranch && typeof SAVE.lastOrderedLevelByBranch[validLine] === 'number')
        ? SAVE.lastOrderedLevelByBranch[validLine]
        : 0;

    // Lịch sử chống lặp item: kiểm tra 16 item gần nhất
    var recentHistory = (typeof SAVE !== 'undefined' && Array.isArray(SAVE.recentOrdersHistory)) ? SAVE.recentOrdersHistory : [];
    var recentGroupIds = Array.isArray(existingInGroup) ? existingInGroup : [];
    var allRecent = recentHistory.concat(recentGroupIds);

    // Lọc các cấp độ chưa từng xuất hiện gần đây, không trùng cấp vừa đặt của nhánh, và không lấn sân cấp sắp tới của Slot 1
    var validLevels = candidates.filter(function (lvCandidate) {
        var idCandidate = validLine + '_lv' + lvCandidate;
        if (recentGroupIds.indexOf(idCandidate) !== -1) return false;
        if (allRecent.slice(-16).indexOf(idCandidate) !== -1) return false;
        if (lvCandidate === lastBranchLv && candidates.length > 1) return false;
        if (!isSlot1 && lvCandidate === upcomingSlot1Lv && candidates.length > 1) return false;
        return true;
    });

    if (validLevels.length === 0) {
        validLevels = candidates.filter(function (lvCandidate) {
            var idCandidate = validLine + '_lv' + lvCandidate;
            if (recentGroupIds.indexOf(idCandidate) !== -1) return false;
            if (allRecent.slice(-8).indexOf(idCandidate) !== -1) return false;
            if (!isSlot1 && lvCandidate === upcomingSlot1Lv && candidates.length > 1) return false;
            return true;
        });
    }

    if (validLevels.length === 0) {
        validLevels = candidates.filter(function (lvCandidate) {
            if (!isSlot1 && lvCandidate === upcomingSlot1Lv && candidates.length > 1) return false;
            return recentGroupIds.indexOf(validLine + '_lv' + lvCandidate) === -1;
        });
    }
    if (validLevels.length === 0) validLevels = candidates.slice();

    var orderLv;
    if (isSlot1) {
        orderLv = validLevels[validLevels.length - 1];
    } else {
        // Slot 2 & 3: Ưu tiên cấp độ chưa từng xuất hiện hoặc xuất hiện xa nhất trong lịch sử MRU (xoay vòng tròn đều đặn, không random lặp)
        var maxOnBoard = (stats && stats.maxUnlockedLvByLine && stats.maxUnlockedLvByLine[validLine]) ? stats.maxUnlockedLvByLine[validLine] : 0;
        var preferredBoardLv = (maxOnBoard > 0) ? Math.min(effectiveCap, Math.max(2, maxOnBoard + 1)) : 0;

        validLevels.sort(function (a, b) {
            var idxA = allRecent.lastIndexOf(validLine + '_lv' + a);
            var idxB = allRecent.lastIndexOf(validLine + '_lv' + b);
            if (idxA !== idxB) return idxA - idxB;
            if (preferredBoardLv > 0) {
                var distA = Math.abs(a - preferredBoardLv);
                var distB = Math.abs(b - preferredBoardLv);
                if (distA !== distB) return distA - distB;
            }
            return b - a;
        });
        orderLv = validLevels[0];
    }

    orderLv = Math.max(2, Math.min(orderLv, effectiveCap));
    return validLine + '_lv' + orderLv;
}

// =============================================================================
// HÀM CHỌN VẬT PHẨM KỊCH BẢN TIẾN TRÌNH KHÔNG LẶP LẠI (CHO CẢ SLOT 1, SLOT 2 & SLOT 3):
// - Đi đều qua tất cả các chuỗi vật phẩm đang mở khóa (ban, ghe, trai -> an, cafe, congcu -> bep, tham, antoan)
// - Tăng tuần tự từng cấp độ (Lv.2 -> Lv.12, riêng thảm Lv.2 -> Lv.8)
// - Cam kết đi qua trọn vẹn 95 vật phẩm từ Lv.2 đến Max Level mà KHÔNG LẶP LẠI BẤT KỲ ITEM NÀO ở mọi Slot!
// - Ở Slot 2 & Slot 3: Ưu tiên nhánh đang có sẵn nhiều vật phẩm trên bàn chơi để hỗ trợ giải phóng bàn cờ!
// =============================================================================
function pickScriptedSlot1MainQuestItem(board, orderNum, activeLines, activeGens, excludedLines, boardStats, slotIndex) {
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    var lines = (Array.isArray(activeLines) && activeLines.length > 0)
        ? activeLines.slice()
        : ['ban', 'ghe', 'trai'];
    var exclude = Array.isArray(excludedLines) ? excludedLines : [];
    var sIdx = typeof slotIndex === 'number' ? slotIndex : 0;

    if (typeof SAVE === 'undefined' || !SAVE) {
        return lines[0] + '_lv2';
    }
    if (!SAVE.slot1BranchLevelMap || typeof SAVE.slot1BranchLevelMap !== 'object') {
        SAVE.slot1BranchLevelMap = {};
    }
    if (!Array.isArray(SAVE.slot1RecentBranches)) {
        SAVE.slot1RecentBranches = [];
    }
    if (!Array.isArray(SAVE.slot1CompletedIds)) {
        SAVE.slot1CompletedIds = [];
    }

    var allBranches = ['ban', 'ghe', 'trai', 'an', 'qua', 'cafe', 'congcu', 'antoan', 'tham', 'bep', 'hoa', 'thucung', 'cauca'];
    allBranches.forEach(function (ln) {
        if (typeof SAVE.slot1BranchLevelMap[ln] !== 'number' || SAVE.slot1BranchLevelMap[ln] < 1) {
            SAVE.slot1BranchLevelMap[ln] = 1;
        }
    });

    // -------------------------------------------------------------------------
    // CƠ CHẾ LẶP LẠI 2 LẦN CHO CHIẾC GHẾ Ở SLOT 1 (CÁCH NHAU ĐÚNG 3 NHIỆM VỤ)
    // Để người chơi chắc chắn thu thập đủ 2 chiếc ghế giống nhau trang trí khu trại
    // -------------------------------------------------------------------------
    if (sIdx === 0) {
        if (SAVE.slot1ChairRepeat && typeof SAVE.slot1ChairRepeat === 'object' && SAVE.slot1ChairRepeat.itemId) {
            if (SAVE.slot1ChairRepeat.gapRemaining > 0) {
                // Đang trong 3 nhiệm vụ đệm ở giữa: giảm bộ đếm và loại trừ 'ghe' để dành cho lần 2
                SAVE.slot1ChairRepeat.gapRemaining--;
                exclude = exclude.concat(['ghe']);
            } else {
                // Đúng 3 nhiệm vụ đệm đã trôi qua: LẬP TỨC GIAO LẠI CHIẾC GHẾ NÀY LẦN THỨ 2!
                var repeatChairId = SAVE.slot1ChairRepeat.itemId;
                var repeatChairLv = parseInt(String(repeatChairId).split('_lv')[1], 10) || 2;
                SAVE.slot1ChairRepeat = null; // Đã xong đủ 2 lần ghế cấp này

                // Nếu chiếc ghế này đã có >= 3 lần trong kho đồ cắm trại thì không lặp lại nữa
                if (typeof isItemCompletedMaxTimes === 'function' && isItemCompletedMaxTimes(repeatChairId)) {
                    // Tiếp tục rơi xuống thuật toán chọn bình thường bên dưới
                } else {
                    SAVE.slot1BranchLevelMap['ghe'] = repeatChairLv;
                    SAVE.slot1RecentBranches.push('ghe');
                    if (SAVE.slot1RecentBranches.length > 40) {
                        SAVE.slot1RecentBranches = SAVE.slot1RecentBranches.slice(-40);
                    }
                    if (SAVE.slot1CompletedIds.indexOf(repeatChairId) === -1) {
                        SAVE.slot1CompletedIds.push(repeatChairId);
                    }
                    if (typeof recordHistoricalOrderedItem === 'function') {
                        recordHistoricalOrderedItem(repeatChairId);
                    }
                    return repeatChairId;
                }
            }
        } else {
            // Sau khi vừa hoàn thành Ghế Lần 2, tạo khoảng cách ít nhất 2 nhiệm vụ trước khi xét cấp ghế kế tiếp
            var recentLast = SAVE.slot1RecentBranches.slice(-Math.min(lines.length - 1, 2));
            if (recentLast.indexOf('ghe') !== -1) {
                exclude = exclude.concat(['ghe']);
            }
        }
    }

    // Tìm cấp độ kế tiếp chưa hoàn thành của từng nhánh đang hoạt động (trừ các nhánh đã chọn trong cùng đơn)
    var candidateLines = lines.filter(function (ln) { return exclude.indexOf(ln) === -1; });
    if (candidateLines.length === 0) candidateLines = lines.slice();

    var uncompleted = [];
    candidateLines.forEach(function (ln) {
        var maxLv = (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(ln) : 12;
        var nextLv = getNextSequentialQuestLevel(ln);
        var doneAllOnce = true;
        for (var chkLv = 2; chkLv <= maxLv; chkLv++) {
            var chkCnt = (typeof getCampItemCompletedCount === 'function') ? getCampItemCompletedCount(ln + '_lv' + chkLv) : 0;
            if (chkCnt <= 0) {
                nextLv = chkLv;
                doneAllOnce = false;
                break;
            }
        }
        if (!doneAllOnce && nextLv <= maxLv && (typeof isItemCompletedMaxTimes !== 'function' || !isItemCompletedMaxTimes(ln + '_lv' + nextLv))) {
            uncompleted.push({
                line: ln,
                nextLv: nextLv,
                maxLv: maxLv
            });
        }
    });

    var recentSlot1 = SAVE.slot1RecentBranches;
    var recentOrders = Array.isArray(SAVE.recentOrdersHistory) ? SAVE.recentOrdersHistory : [];
    var stats = boardStats || getBoardBranchStats(b, lines);
    var chosenEntry = null;

    if (uncompleted.length > 0) {
        // Giãn cách nhánh thông minh để xoay vòng đều qua các chuỗi item
        var cooldownLen = 0;
        if (uncompleted.length === 2) cooldownLen = 1;
        else if (uncompleted.length === 3) cooldownLen = 2;
        else if (uncompleted.length >= 4 && uncompleted.length <= 6) cooldownLen = Math.min(uncompleted.length - 2, 3);
        else if (uncompleted.length >= 7) cooldownLen = Math.min(uncompleted.length - 3, 5);

        var recentCooldown = cooldownLen > 0 ? recentSlot1.slice(-cooldownLen) : [];
        var candidates = uncompleted.filter(function (entry) {
            return recentCooldown.indexOf(entry.line) === -1;
        });
        if (candidates.length === 0) {
            candidates = uncompleted.slice();
        }

        // Sắp xếp ưu tiên kiểu Lead-Line Stagger (học theo Travel Town / Gossip Harbor):
        // - Nhánh sớm (Xe Kéo: ban > trai/ghe) được ưu tiên tiến lên 1-1.5 cấp trước Ba Lô / Thùng Đồ
        //   nhờ vậy các mốc Lv.10-12 rải đều từ đơn ~60 đến ~130 thay vì dồn cục 27 món vào cuối game!
        // - Tôn trọng getSlot1OrderCap(orderNum) nếu vẫn còn nhánh nằm trong trần nhịp độ.
        var slot1Cap = getSlot1OrderCap(orderNum);
        var withinCap = candidates.filter(function (e) { return e.nextLv <= slot1Cap; });
        if (withinCap.length > 0) {
            candidates = withinCap;
        }

        function getBranchStaggerScore(entry) {
            var genId = (typeof getGeneratorForLine === 'function') ? getGeneratorForLine(entry.line) : 'generator_cooler';
            var leadOffset = 0;
            if (entry.line === 'ban') leadOffset = 1.6;
            else if (genId === 'generator_cooler') leadOffset = 1.1;
            else if (genId === 'generator_backpack') leadOffset = 0.65;
            else if (genId === 'generator_crate') leadOffset = 0.35;
            else if (genId === 'generator_wood') leadOffset = 0.15;
            return entry.nextLv - leadOffset;
        }

        candidates.sort(function (a, bEntry) {
            var scoreA = getBranchStaggerScore(a);
            var scoreB = getBranchStaggerScore(bEntry);
            if (Math.abs(scoreA - scoreB) > 0.01) {
                return scoreA - scoreB;
            }
            if (a.nextLv !== bEntry.nextLv) {
                return a.nextLv - bEntry.nextLv;
            }
            if (sIdx > 0 && stats && stats.unlockedCountByLine) {
                var cntA = stats.unlockedCountByLine[a.line] || 0;
                var cntB = stats.unlockedCountByLine[bEntry.line] || 0;
                if (cntA !== cntB) return cntB - cntA;
            }
            var idxA = recentSlot1.lastIndexOf(a.line);
            var idxB = recentSlot1.lastIndexOf(bEntry.line);
            return idxA - idxB;
        });

        chosenEntry = candidates[0];
    } else {
        // Fallback End-Game (sau khi đã hoàn thành trọn bộ các vật phẩm):
        // Xoay vòng đều qua các nhánh & cấp độ xa nhất trong lịch sử MRU, tuân thủ giới hạn hoàn thành
        var sortedEndLines = candidateLines.slice().sort(function (a, bLn) {
            return recentSlot1.lastIndexOf(a) - recentSlot1.lastIndexOf(bLn);
        });
        var chosenEndLine = null;
        var chosenEndLv = null;
        for (var sIdx2 = 0; sIdx2 < sortedEndLines.length; sIdx2++) {
            var testEndLine = sortedEndLines[sIdx2];
            var testMaxLv = (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(testEndLine) : 12;
            var testCands = [];
            for (var eLv = testMaxLv; eLv >= 2; eLv--) {
                var eCandId = testEndLine + '_lv' + eLv;
                if (typeof isItemCompletedMaxTimes === 'function' && isItemCompletedMaxTimes(eCandId)) continue;
                // Ưu tiên dọn nốt các món trung-cao Lv.6..9 còn lại sau khi xong hết cột mốc Lv.10-12
                if (eLv <= 9 || testCands.length === 0) testCands.push(eLv);
            }
            if (testCands.length > 0) {
                testCands.sort(function (lvA, lvB) {
                    var scoreA = Math.abs(lvA - 8);
                    var scoreB = Math.abs(lvB - 8);
                    if (scoreA !== scoreB) return scoreA - scoreB;
                    return recentOrders.lastIndexOf(testEndLine + '_lv' + lvA) - recentOrders.lastIndexOf(testEndLine + '_lv' + lvB);
                });
                chosenEndLine = testEndLine;
                chosenEndLv = testCands[0];
                break;
            }
        }
        if (!chosenEndLine) {
            // Khi toàn bộ item đều đã đạt trần hoàn thành, giữ nhịp post-game ổn định ở mức trung-cao (Lv.6..9)
            var endCandidatesAll = [];
            sortedEndLines.forEach(function (ln) {
                var mCap = (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(ln) : 12;
                for (var l = 6; l <= Math.min(mCap, 9); l++) {
                    endCandidatesAll.push({ line: ln, level: l, id: ln + '_lv' + l });
                }
            });
            endCandidatesAll.sort(function (a, b) {
                return (recentOrders.lastIndexOf(a.id) || 0) - (recentOrders.lastIndexOf(b.id) || 0);
            });
            chosenEndLine = (endCandidatesAll[0] && endCandidatesAll[0].line) || sortedEndLines[0] || 'ban';
            chosenEndLv = (endCandidatesAll[0] && endCandidatesAll[0].level) || 7;
        }
        chosenEntry = {
            line: chosenEndLine,
            nextLv: chosenEndLv,
            maxLv: (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(chosenEndLine) : 12
        };
    }

    var chosenBranch = chosenEntry.line;
    var chosenLv = chosenEntry.nextLv;
    var chosenItemId = chosenBranch + '_lv' + chosenLv;

    // Cơ chế lặp lại 2 lần cho Chiếc Ghế ở Slot 1 (cách nhau đúng 3 nhiệm vụ):
    // Lần 1: Thiết lập bộ đếm 3 nhiệm vụ đệm (gapRemaining: 3), chưa đưa vào slot1CompletedIds
    if (sIdx === 0 && chosenBranch === 'ghe') {
        SAVE.slot1ChairRepeat = {
            itemId: chosenItemId,
            gapRemaining: 3
        };
        SAVE.slot1BranchLevelMap[chosenBranch] = Math.max(SAVE.slot1BranchLevelMap[chosenBranch] || 1, chosenLv);
        SAVE.slot1RecentBranches.push(chosenBranch);
        if (SAVE.slot1RecentBranches.length > 40) {
            SAVE.slot1RecentBranches = SAVE.slot1RecentBranches.slice(-40);
        }
        if (typeof recordHistoricalOrderedItem === 'function') {
            recordHistoricalOrderedItem(chosenItemId);
        }
        return chosenItemId;
    }

    // Ghi nhận tiến trình không lặp lại cho các nhánh khác (hoặc Slot khác)
    SAVE.slot1BranchLevelMap[chosenBranch] = Math.max(SAVE.slot1BranchLevelMap[chosenBranch] || 1, chosenLv);
    SAVE.slot1RecentBranches.push(chosenBranch);
    if (SAVE.slot1RecentBranches.length > 40) {
        SAVE.slot1RecentBranches = SAVE.slot1RecentBranches.slice(-40);
    }
    if (SAVE.slot1CompletedIds.indexOf(chosenItemId) === -1) {
        SAVE.slot1CompletedIds.push(chosenItemId);
    }
    if (typeof recordHistoricalOrderedItem === 'function') {
        recordHistoricalOrderedItem(chosenItemId);
    }

    return chosenItemId;
}

// =============================================================================
// HÀM SINH NHIỆM VỤ SLOT 2 (HỒI CỨU / BACKLOG DISCOVERY):
// - Quét lại các item CHƯA TỪNG ĐƯỢC LÀM NHIỆM VỤ (có cấp thấp hơn Slot 1).
// - Khác hoàn toàn nhánh với Slot 1.
// - Ưu tiên các item cấp thấp hơn trước (Lv.2 -> Lv.3...), ưu tiên nhánh có sẵn đồ trên bàn.
// - Nếu toàn bộ item cấp thấp đã từng làm nhiệm vụ: fallback chọn item lâu nhất chưa xuất hiện lại.
// - Tuyệt đối KHÔNG ghi đè hay can thiệp vào slot1BranchLevelMap / slot1CompletedIds!
// =============================================================================
function pickBacklogSlot2Item(board, slot1Id, activeLines, activeGens, boardStats, orderNum) {
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    var lines = (Array.isArray(activeLines) && activeLines.length > 0)
        ? activeLines.slice()
        : ['ban', 'ghe', 'trai'];
    var slot1Line = slot1Id ? ((typeof itemLine === 'function') ? itemLine(slot1Id) : slot1Id.split('_lv')[0]) : '';
    var slot1Lv = slot1Id ? ((typeof itemLevel === 'function') ? itemLevel(slot1Id) : (parseInt((slot1Id.match(/_lv(\d+)$/) || [])[1], 10) || 0)) : 0;
    var oNum = Math.max(1, parseInt(orderNum, 10) || 1);
    var progCap = (typeof getSlot1OrderCap === 'function') ? getSlot1OrderCap(oNum) : 8;

    // Nhánh ứng viên cho Slot 2: khác nhánh với Slot 1
    var candidateLines = lines.filter(function (ln) { return ln !== slot1Line; });
    if (candidateLines.length === 0) candidateLines = lines.slice();

    // Không bao giờ để Slot 2/Đơn nghỉ chân cướp các mốc >= Lv.10 của Slot 1!
    // Khi vừa mở máy phát mới (slot1Lv <= 3 ở đơn >= 10), cho phép Slot 2 lấy đồ máy cũ tới progCap - 1 để giữ nhịp năng lượng đều.
    var maxAllowedLv;
    var minPreferredLv = 2;
    var targetSlotLv;
    if (slot1Lv > 0) {
        maxAllowedLv = (slot1Lv <= 3 && oNum >= 10)
            ? Math.min(9, Math.max(2, progCap - 1))
            : Math.min(9, Math.max(2, slot1Lv - 1));
        if (oNum >= 50) minPreferredLv = 4;
        else if (oNum >= 20) minPreferredLv = 3;
        targetSlotLv = Math.max(minPreferredLv, Math.min(maxAllowedLv, Math.round(Math.max(slot1Lv, progCap) * 0.68)));
    } else {
        // Đơn nghỉ chân (Rest Order): giữ trần an toàn <= 9, tiến dần theo tiến trình (tránh tụt về Lv.2 ở cuối game)
        maxAllowedLv = Math.min(9, Math.max(3, progCap));
        if (oNum >= 70) minPreferredLv = 5;
        else if (oNum >= 40) minPreferredLv = 4;
        targetSlotLv = Math.max(minPreferredLv, Math.min(maxAllowedLv, Math.round(progCap * 0.72)));
    }

    var stats = boardStats || getBoardBranchStats(b, lines);
    var recentOrders = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.recentOrdersHistory))
        ? SAVE.recentOrdersHistory
        : [];
    var recentBranches = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.recentBranchHistory))
        ? SAVE.recentBranchHistory
        : [];

    var preferredUncompleted = [];
    var uncompletedCandidates = [];
    var allAllowedCandidates = [];

    candidateLines.forEach(function (ln) {
        var maxLineCap = (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(ln) : 12;
        var seqCap = getNextSequentialQuestLevel(ln);
        var branchCap = Math.min(maxLineCap, maxAllowedLv, seqCap);
        for (var l = 2; l <= branchCap; l++) {
            var candId = ln + '_lv' + l;
            if (typeof isItemCompletedMaxTimes === 'function' && isItemCompletedMaxTimes(candId)) {
                continue;
            }
            var itemObj = { line: ln, level: l, id: candId };
            allAllowedCandidates.push(itemObj);
            var alreadyDone = (typeof isItemEverOrdered === 'function')
                ? isItemEverOrdered(candId)
                : ((typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.slot1CompletedIds)) ? (SAVE.slot1CompletedIds.indexOf(candId) !== -1) : false);
            if (!alreadyDone) {
                uncompletedCandidates.push(itemObj);
                if (l >= minPreferredLv) {
                    preferredUncompleted.push(itemObj);
                }
            }
        }
    });

    var chosenCand = null;
    var activeUncomp = (preferredUncompleted.length > 0) ? preferredUncompleted : uncompletedCandidates;

    if (activeUncomp.length > 0) {
        activeUncomp.sort(function (a, bEntry) {
            var diffA = Math.abs(a.level - targetSlotLv);
            var diffB = Math.abs(bEntry.level - targetSlotLv);
            if (diffA !== diffB) return diffA - diffB;
            var onBoardA = (stats && stats.unlockedCountByLine) ? (stats.unlockedCountByLine[a.line] || 0) : 0;
            var onBoardB = (stats && stats.unlockedCountByLine) ? (stats.unlockedCountByLine[bEntry.line] || 0) : 0;
            if (onBoardA !== onBoardB) return onBoardB - onBoardA;
            return recentBranches.lastIndexOf(a.line) - recentBranches.lastIndexOf(bEntry.line);
        });
        chosenCand = activeUncomp[0];
    } else if (allAllowedCandidates.length > 0) {
        var prefAllowed = allAllowedCandidates.filter(function (c) { return c.level >= minPreferredLv; });
        var allowedPool = prefAllowed.length > 0 ? prefAllowed : allAllowedCandidates;
        allowedPool.sort(function (a, bEntry) {
            var diffA = Math.abs(a.level - targetSlotLv);
            var diffB = Math.abs(bEntry.level - targetSlotLv);
            if (diffA !== diffB) return diffA - diffB;
            var idxA = recentOrders.lastIndexOf(a.id);
            var idxB = recentOrders.lastIndexOf(bEntry.id);
            if (idxA !== idxB) return idxA - idxB;
            var onBoardA = (stats && stats.unlockedCountByLine) ? (stats.unlockedCountByLine[a.line] || 0) : 0;
            var onBoardB = (stats && stats.unlockedCountByLine) ? (stats.unlockedCountByLine[bEntry.line] || 0) : 0;
            return onBoardB - onBoardA;
        });
        chosenCand = allowedPool[0];
    } else {
        // Quét mở rộng tối đa tới Lv.9 (vẫn tuyệt đối <= seqCap của từng nhánh và < Lv.10) trên candidateLines
        var fallbackCand = null;
        for (var lSearch = 2; lSearch <= 9 && !fallbackCand; lSearch++) {
            var testLv = Math.min(9, Math.max(2, targetSlotLv + ((lSearch % 2 === 0 ? 1 : -1) * Math.floor(lSearch / 2))));
            for (var cIdx = 0; cIdx < candidateLines.length; cIdx++) {
                var fbLine = candidateLines[cIdx];
                var fbMax = Math.min((typeof getItemMaxLevel === 'function') ? getItemMaxLevel(fbLine) : 12, getNextSequentialQuestLevel(fbLine));
                if (testLv > fbMax) continue;
                var testFbId = fbLine + '_lv' + testLv;
                if (typeof isItemCompletedMaxTimes !== 'function' || !isItemCompletedMaxTimes(testFbId)) {
                    fallbackCand = { line: fbLine, level: testLv, id: testFbId };
                    break;
                }
            }
        }
        if (!fallbackCand) {
            for (var fAnyIdx = 0; fAnyIdx < candidateLines.length && !fallbackCand; fAnyIdx++) {
                var aLn = candidateLines[fAnyIdx];
                var aMax = Math.min(9, (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(aLn) : 12, getNextSequentialQuestLevel(aLn));
                for (var fLv = 2; fLv <= aMax; fLv++) {
                    var aId = aLn + '_lv' + fLv;
                    if (typeof isItemCompletedMaxTimes !== 'function' || !isItemCompletedMaxTimes(aId)) {
                        fallbackCand = { line: aLn, level: fLv, id: aId };
                        break;
                    }
                }
            }
        }
        if (!fallbackCand) {
            var defaultLine = candidateLines[0] || 'ghe';
            var egLv = Math.min(8, getNextSequentialQuestLevel(defaultLine), Math.max(2, targetSlotLv));
            fallbackCand = { line: defaultLine, level: egLv, id: defaultLine + '_lv' + egLv };
        }
        chosenCand = fallbackCand;
    }

    var chosenItemId = chosenCand.id;
    if (typeof recordHistoricalOrderedItem === 'function') {
        recordHistoricalOrderedItem(chosenItemId);
    }
    recordItemInRecentOrdersHistory(chosenItemId);
    return chosenItemId;
}

// =============================================================================
// HÀM SINH NHIỆM VỤ SLOT 3 (VAN XẢ / DỌN BÀN VẬT PHẨM DƯ THỪA TRÊN BÀN):
// - Quét trực tiếp bàn chơi tìm vật phẩm dư thừa nhiều nhất (trùng lặp) trên bàn cờ.
// - Khác hoàn toàn nhánh với Slot 1 và Slot 2, không lấy >= Lv.10.
// =============================================================================
function pickBoardExcessSlot3Item(board, slot1Id, slot2Id, activeLines, activeGens, boardStats, orderNum) {
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    var lines = (Array.isArray(activeLines) && activeLines.length > 0)
        ? activeLines.slice()
        : ['ban', 'ghe', 'trai'];
    var line0 = slot1Id ? ((typeof itemLine === 'function') ? itemLine(slot1Id) : slot1Id.split('_lv')[0]) : '';
    var line1 = slot2Id ? ((typeof itemLine === 'function') ? itemLine(slot2Id) : slot2Id.split('_lv')[0]) : '';
    var lv0 = slot1Id ? ((typeof itemLevel === 'function') ? itemLevel(slot1Id) : (parseInt((slot1Id.match(/_lv(\d+)$/) || [])[1], 10) || 0)) : 0;
    var oNum = Math.max(1, parseInt(orderNum, 10) || 1);
    var progCap = (typeof getSlot1OrderCap === 'function') ? getSlot1OrderCap(oNum) : 8;

    // Nhánh ứng viên cho Slot 3: loại trừ cả Slot 1 và Slot 2
    var candidateLines = lines.filter(function (ln) { return ln !== line0 && ln !== line1; });
    if (candidateLines.length === 0) {
        candidateLines = lines.filter(function (ln) { return ln !== line0; });
    }
    if (candidateLines.length === 0) {
        candidateLines = lines.slice();
    }

    var stats = boardStats || getBoardBranchStats(b, lines);
    var recentOrders = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.recentOrdersHistory))
        ? SAVE.recentOrdersHistory
        : [];
    var recentBranches = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.recentBranchHistory))
        ? SAVE.recentBranchHistory
        : [];

    var boardItemCounts = {};
    if (Array.isArray(b)) {
        b.forEach(function (cell) {
            if (!cell || !cell.id) return;
            if (cell.type === 'rock' || cell.isRock || cell.locked || cell.isLocked || cell.isBubble || cell.ice || cell.isGenerator || GENERATORS[cell.id]) return;
            var itId = cell.id;
            var ln = (typeof itemLine === 'function') ? itemLine(itId) : itId.split('_lv')[0];
            if (candidateLines.indexOf(ln) !== -1) {
                boardItemCounts[itId] = (boardItemCounts[itId] || 0) + 1;
            }
        });
    }

    // Slot 3 tuyệt đối giữ dưới Lv.10 (tránh cướp Main Quest và giữ van xả mượt mà)
    var maxSlot3Lv = (lv0 > 0)
        ? Math.min(8, Math.max(3, (lv0 <= 3 && oNum >= 10) ? (progCap - 1) : (lv0 - 1)))
        : Math.min(8, Math.max(3, progCap - 2));
    var targetSlot3Lv = Math.max(2, Math.min(maxSlot3Lv, Math.round(progCap * 0.58)));
    var excessCandidates = [];

    Object.keys(boardItemCounts).forEach(function (itId) {
        var count = boardItemCounts[itId];
        var ln = (typeof itemLine === 'function') ? itemLine(itId) : itId.split('_lv')[0];
        var lv = (typeof itemLevel === 'function') ? itemLevel(itId) : (parseInt((itId.match(/_lv(\d+)$/) || [])[1], 10) || 1);
        var maxLineCap = Math.min((typeof getItemMaxLevel === 'function') ? getItemMaxLevel(ln) : 12, getNextSequentialQuestLevel(ln));

        var targetId = itId;
        var targetLv = lv;

        if (lv === 1) {
            targetLv = 2;
            targetId = ln + '_lv2';
        } else if (targetLv > Math.min(maxLineCap, maxSlot3Lv)) {
            targetLv = Math.min(maxLineCap, maxSlot3Lv);
            targetId = ln + '_lv' + targetLv;
        }

        if (typeof isItemCompletedMaxTimes === 'function' && isItemCompletedMaxTimes(targetId)) {
            return;
        }

        excessCandidates.push({
            origId: itId,
            targetId: targetId,
            line: ln,
            count: count,
            level: targetLv
        });
    });

    var chosenItemId = null;

    if (excessCandidates.length > 0) {
        excessCandidates.sort(function (a, bEntry) {
            if (a.count !== bEntry.count) {
                return bEntry.count - a.count;
            }
            var diffA = Math.abs(a.level - targetSlot3Lv);
            var diffB = Math.abs(bEntry.level - targetSlot3Lv);
            if (diffA !== diffB) return diffA - diffB;
            return recentOrders.lastIndexOf(a.targetId) - recentOrders.lastIndexOf(bEntry.targetId);
        });

        chosenItemId = excessCandidates[0].targetId;
    }

    if (!chosenItemId) {
        var rankedLines = candidateLines.slice().sort(function (a, bLn) {
            return recentBranches.lastIndexOf(a) - recentBranches.lastIndexOf(bLn);
        });
        var pool = [];
        rankedLines.forEach(function (fbLine) {
            var fbMax = Math.min(8, (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(fbLine) : 12, getNextSequentialQuestLevel(fbLine));
            for (var fbLv = 2; fbLv <= Math.min(fbMax, maxSlot3Lv); fbLv++) {
                var candFbId = fbLine + '_lv' + fbLv;
                if (typeof isItemCompletedMaxTimes !== 'function' || !isItemCompletedMaxTimes(candFbId)) {
                    pool.push({ id: candFbId, line: fbLine, level: fbLv });
                }
            }
        });
        if (pool.length === 0) {
            // Mở rộng lên tới Lv.9 nếu Lv.2..8 của nhánh còn lại đã đủ 3 lần (vẫn giữ <= seqCap)
            rankedLines.forEach(function (fbLine) {
                var fbMax9 = Math.min(9, (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(fbLine) : 12, getNextSequentialQuestLevel(fbLine));
                for (var fbLv9 = 2; fbLv9 <= fbMax9; fbLv9++) {
                    var c9 = fbLine + '_lv' + fbLv9;
                    if (typeof isItemCompletedMaxTimes !== 'function' || !isItemCompletedMaxTimes(c9)) {
                        pool.push({ id: c9, line: fbLine, level: fbLv9 });
                    }
                }
            });
        }
        if (pool.length > 0) {
            pool.sort(function (a, bEntry) {
                var diffA = Math.abs(a.level - targetSlot3Lv);
                var diffB = Math.abs(bEntry.level - targetSlot3Lv);
                if (diffA !== diffB) return diffA - diffB;
                var idxA = recentOrders.lastIndexOf(a.id);
                var idxB = recentOrders.lastIndexOf(bEntry.id);
                if (idxA !== idxB) return idxA - idxB;
                return recentBranches.lastIndexOf(a.line) - recentBranches.lastIndexOf(bEntry.line);
            });
            chosenItemId = pool[0].id;
        } else {
            var fbLineDefault = rankedLines[0] || candidateLines[0] || 'trai';
            var egLv = Math.min(7, getNextSequentialQuestLevel(fbLineDefault), Math.max(2, targetSlot3Lv));
            chosenItemId = fbLineDefault + '_lv' + egLv;
        }
    }

    if (typeof recordHistoricalOrderedItem === 'function') {
        recordHistoricalOrderedItem(chosenItemId);
    }
    recordItemInRecentOrdersHistory(chosenItemId);
    return chosenItemId;
}

// Nhịp điệu Tension & Release chuẩn Sawtooth: 1 đơn xả hơi nhẹ sau mỗi cột mốc Lv.8+ (tối đa 1 lượt để không cạn quỹ 216 món < Lv.10)
function getSlot1RestOrdersForLevel(lv) {
    var l = parseInt(lv, 10) || 1;
    if (l <= 7) return 0;
    return 1; // Lv.8+: xen kẽ 1-1 đều đặn: Cột mốc -> Xả hơi -> Cột mốc
}
window.getSlot1RestOrdersForLevel = getSlot1RestOrdersForLevel;

// Ước tính EV rơi đồ của một máy phát cho chính nhóm đơn hàng candidateIds (CHỈ phụ thuộc cấp độ item yêu cầu)
function estimateOrderGenEVForSet(genId, playerLv, orderIds) {
    var genBranches = (typeof GENERATOR_BRANCH_MAP !== 'undefined' && GENERATOR_BRANCH_MAP && GENERATOR_BRANCH_MAP[genId])
        ? GENERATOR_BRANCH_MAP[genId]
        : [];
    var maxQLv = 0;
    if (Array.isArray(orderIds)) {
        for (var i = 0; i < orderIds.length; i++) {
            var oid = orderIds[i];
            if (!oid) continue;
            var ln = (typeof itemLine === 'function') ? itemLine(oid) : String(oid).split('_lv')[0];
            var lv = (typeof itemLevel === 'function') ? itemLevel(oid) : (parseInt(String(oid).split('_lv')[1], 10) || 1);
            if (genBranches.indexOf(ln) !== -1 && lv > maxQLv) {
                maxQLv = lv;
            }
        }
    }
    return getDropExpectedValueForQuestLevel(maxQLv);
}

function estimateSingleItemEnergy(itemId, playerLv, orderIds) {
    var lv = (typeof itemLevel === 'function') ? itemLevel(itemId) : (parseInt(String(itemId).split('_lv')[1], 10) || 1);
    var ev = getDropExpectedValueForQuestLevel(lv);
    return Math.max(1, Math.pow(2, lv - 1) / ev) * 1.35;
}

function estimateOrderEnergyTotal(itemsList, playerLv) {
    var sum = 0;
    for (var i = 0; i < itemsList.length; i++) {
        sum += estimateSingleItemEnergy(itemsList[i], playerLv, itemsList);
    }
    return sum;
}

// Khung ngân sách năng lượng S-Curve + Sóng răng cưa (Sawtooth) cho từng số thứ tự đơn hàng
function getOrderEnergyTargetWindow(orderNum, isRestOrder, itemsList) {
    var n = Math.max(1, parseInt(orderNum, 10) || 1);
    var baseE;
    if (n === 1) baseE = 10;
    else if (n <= 10) baseE = 12 + (n - 2) * 2.0;        // 12 -> 28⚡
    else if (n <= 35) baseE = 28 + (n - 10) * 1.25;      // 29 -> 59⚡
    else if (n <= 70) baseE = 59 + (n - 35) * 1.35;      // 60 -> 106⚡
    else if (n <= 115) baseE = 106 + (n - 70) * 1.25;    // 107 -> 162⚡
    else if (n <= 138) baseE = 162 + (n - 115) * 0.65;   // 163 -> 177⚡
    else {
        // Post-game evergreen: duy trì mức 85-130⚡ đều đặn, không sập về 7⚡
        var wavePhase = n % 3;
        baseE = (wavePhase === 0) ? 88 : ((wavePhase === 1) ? 128 : 108);
    }

    var slot1Lv = (itemsList && itemsList[0])
        ? ((typeof itemLevel === 'function') ? itemLevel(itemsList[0]) : (parseInt(String(itemsList[0]).split('_lv')[1], 10) || 1))
        : 0;

    if (isRestOrder) {
        var restTarget = Math.max(10, Math.round(baseE * 0.50));
        return {
            target: restTarget,
            minE: Math.max(8, Math.round(restTarget * 0.70)),
            maxE: Math.max(14, Math.round(restTarget * 1.35))
        };
    }
    if (slot1Lv >= 12) {
        // Solo Showcase cho Lv.12: chỉ 1 món trụ cột ~261⚡
        return { target: 261, minE: 220, maxE: 270 };
    }
    if (slot1Lv === 11) {
        // Solo Showcase cho Lv.11: gọn quanh ~165⚡
        return { target: 165, minE: 140, maxE: 185 };
    }
    if (slot1Lv === 10) {
        // Solo Showcase cho Lv.10: gọn quanh ~123⚡ (bảo tồn quỹ < Lv.10)
        return { target: 123, minE: 105, maxE: 145 };
    }

    var minE = Math.max(8, Math.round(baseE * 0.74));
    var maxE = Math.max(minE + 8, Math.round(baseE * 1.35));
    return { target: Math.round(baseE), minE: minE, maxE: maxE };
}

function findSideSlotCandidate(candidateLines, excludedLines, existingItems, minLv, maxLv, desiredEnergyPerItem, playerLv, allowExhausted) {
    var recentOrders = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.recentOrdersHistory)) ? SAVE.recentOrdersHistory : [];
    var cands = [];
    candidateLines.forEach(function (ln) {
        if (excludedLines.indexOf(ln) !== -1) return;
        var lineMax = Math.min(maxLv, (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(ln) : 12, getNextSequentialQuestLevel(ln));
        for (var lv = minLv; lv <= lineMax; lv++) {
            var id = ln + '_lv' + lv;
            if (existingItems.indexOf(id) !== -1) continue;
            if (!allowExhausted && typeof isItemCompletedMaxTimes === 'function' && isItemCompletedMaxTimes(id, existingItems)) continue;
            if (!allowExhausted && typeof isItemRecentlyOrCurrentlyOrdered === 'function' && isItemRecentlyOrCurrentlyOrdered(id, existingItems, 5)) continue;
            var est = estimateSingleItemEnergy(id, playerLv, existingItems.concat([id]));
            cands.push({ id: id, line: ln, level: lv, est: est });
        }
    });
    if (!cands.length) return null;
    cands.sort(function (a, b) {
        var diffA = Math.abs(a.est - desiredEnergyPerItem);
        var diffB = Math.abs(b.est - desiredEnergyPerItem);
        if (Math.abs(diffA - diffB) > 1.5) return diffA - diffB;
        var idxA = recentOrders.lastIndexOf(a.id);
        var idxB = recentOrders.lastIndexOf(b.id);
        if (idxA !== idxB) return idxA - idxB;
        return a.level - b.level;
    });
    return cands[0];
}

// Nhạc trưởng điều phối (Energy-Budget & Sawtooth Conductor):
// - Bảo đảm không trùng nhánh, không vượt trần kho đồ, không lọt >= Lv.10 vào Slot 2/3/Đơn nghỉ
// - Đẩy sàn các đơn đầu game & đơn mở khóa máy phát (tránh tụt về 2-4⚡)
// - Tiêu thụ sạch Lv.2..4 ở nửa đầu game (trước P12) để giữ trọn vẹn Lv.6..9 cho cuối game
// - Cắt gọt đỉnh các đơn ghép cặp quá nặng & bật Solo Showcase cho Lv.10-12
function enforceOrderEnergyBudgetAndRules(items, chosenLines, activeLines, isRestOrder, orderNum, playerLv) {
    // Khống chế trần Slot phụ mượt theo giai đoạn để tiêu thụ đều Lv.2..7 ở đầu/giữa game
    // và giữ quỹ Lv.8..9 cho các đơn nghỉ & hậu kỳ tới tận đơn 120+ (0 vi phạm trần 3 lần).
    var maxSideLv = (orderNum <= 14) ? 4 :
        ((orderNum <= 24) ? 5 :
        ((orderNum <= 34) ? 6 :
        ((orderNum <= 56) ? 7 :
        ((orderNum <= 74) ? 8 : 9))));
    var minSidePrefLv = (orderNum >= 75) ? 6 : ((orderNum >= 40) ? 4 : 2);

    // Bước 1: Chống trùng nhánh & sửa các item đã chạm trần kho đồ một cách an toàn (< Lv.10 cho Slot phụ/Nghỉ)
    var seenLines = [];
    for (var i = 0; i < items.length; i++) {
        var curId = items[i];
        var curLn = (typeof itemLine === 'function') ? itemLine(curId) : curId.split('_lv')[0];
        var isSlot0Main = (!isRestOrder && i === 0);
        var needReplace = (seenLines.indexOf(curLn) !== -1) ||
            (typeof isItemCompletedMaxTimes === 'function' && isItemCompletedMaxTimes(curId)) ||
            (!isSlot0Main && ((typeof itemLevel === 'function') ? itemLevel(curId) : 1) >= 10);

        if (needReplace) {
            var otherUsed = seenLines.slice();
            var winTmp = getOrderEnergyTargetWindow(orderNum, isRestOrder, items);
            var perSlotE = Math.max(3, winTmp.target / Math.max(1, items.length));
            var lvCap = isSlot0Main ? 12 : maxSideLv;
            var rep = findSideSlotCandidate(activeLines, otherUsed, items, minSidePrefLv, lvCap, perSlotE, playerLv, false) ||
                findSideSlotCandidate(activeLines, otherUsed, items, 2, 9, perSlotE, playerLv, false);
            if (!rep && !isSlot0Main) {
                rep = findSideSlotCandidate(activeLines, [], items, 2, 9, perSlotE, playerLv, false);
            }
            if (!rep) {
                rep = findSideSlotCandidate(activeLines, otherUsed, items, 6, 9, perSlotE, playerLv, true) ||
                    findSideSlotCandidate(activeLines, [], items, 6, 9, perSlotE, playerLv, true);
            }
            if (rep) {
                items[i] = rep.id;
                chosenLines[i] = rep.line;
                curLn = rep.line;
            }
        }
        if (seenLines.indexOf(curLn) === -1) {
            seenLines.push(curLn);
        }
    }

    var win = getOrderEnergyTargetWindow(orderNum, isRestOrder, items);
    var slot1Lv = (!isRestOrder && items[0])
        ? ((typeof itemLevel === 'function') ? itemLevel(items[0]) : (parseInt(String(items[0]).split('_lv')[1], 10) || 1))
        : 0;

    // Bước 1.5: Không để Slot 2/3 đốt sớm quỹ Lv.8-9 trước đơn 75 và tránh ghép đôi 2 món Lv.9 trước đơn 85
    if (!isRestOrder && slot1Lv < 10 && items.length >= 2 && (orderNum <= 74 || (orderNum <= 85 && slot1Lv >= 9))) {
        var step15Cap = (orderNum <= 74) ? maxSideLv : 8;
        for (var s = 1; s < items.length; s++) {
            var sideLv = (typeof itemLevel === 'function') ? itemLevel(items[s]) : (parseInt(String(items[s]).split('_lv')[1], 10) || 1);
            if (sideLv > step15Cap) {
                var exOther = chosenLines.filter(function (_, idx) { return idx !== s; });
                var otherItms = items.filter(function (_, idx) { return idx !== s; });
                var desiredSideE = Math.max(2, (win.target - estimateOrderEnergyTotal(otherItms, playerLv)) / Math.max(1, items.length - s));
                var sideRepl = findSideSlotCandidate(activeLines, exOther, otherItms, minSidePrefLv, step15Cap, desiredSideE, playerLv, false) ||
                    findSideSlotCandidate(activeLines, exOther, otherItms, 2, step15Cap, desiredSideE, playerLv, false);
                if (sideRepl) {
                    items[s] = sideRepl.id;
                    chosenLines[s] = sideRepl.line;
                }
            }
        }
    }

    // Bước 2: Solo Showcase cho các cột mốc đỉnh cao Lv.10 - Lv.12 (không gánh thêm Slot phụ)
    if (!isRestOrder && slot1Lv >= 10 && items.length > 1) {
        items.splice(1);
        chosenLines.splice(1);
    }

    // Đơn nghỉ chân từ đơn 75+ ưu tiên 1 món Lv.8-9 (~31-62⚡) để tiết kiệm quỹ; đơn 50..74 dùng 2 món <= Lv.7
    if (isRestOrder && orderNum >= 75 && items.length > 1 && estimateOrderEnergyTotal(items, playerLv) <= win.maxE) {
        var singleRestCand = findSideSlotCandidate(activeLines, [], [], 8, 9, win.target, playerLv, false);
        if (singleRestCand && singleRestCand.est >= win.minE * 0.7 && singleRestCand.est <= win.maxE * 1.15) {
            items.splice(0, items.length, singleRestCand.id);
            chosenLines.splice(0, chosenLines.length, singleRestCand.line);
        }
    }

    // Bước 3: Gọt bớt nếu tổng năng lượng vượt ngưỡng win.maxE
    var fixedCount = isRestOrder ? 0 : 1;
    var guardTrim = 0;
    while (items.length > Math.max(1, fixedCount) && estimateOrderEnergyTotal(items, playerLv) > win.maxE && guardTrim < 6) {
        guardTrim++;
        var excessE = estimateOrderEnergyTotal(items, playerLv) - win.target;
        var lastIdx = items.length - 1;
        var lastItem = items[lastIdx];
        var lastSingleE = estimateSingleItemEnergy(lastItem, playerLv, items);

        if (lastSingleE > excessE * 0.7 && items.length > 1) {
            var curOtherLines = chosenLines.filter(function (_, idx) { return idx !== lastIdx; });
            var curOtherItems = items.filter(function (_, idx) { return idx !== lastIdx; });
            var otherE = estimateOrderEnergyTotal(curOtherItems, playerLv);
            var roomE = win.target - otherE;
            if (roomE >= 4 && curOtherItems.length < 2) {
                var downCand = findSideSlotCandidate(activeLines, curOtherLines, curOtherItems, 2, maxSideLv, roomE, playerLv, false);
                if (downCand && otherE + downCand.est <= win.maxE) {
                    items[lastIdx] = downCand.id;
                    chosenLines[lastIdx] = downCand.line;
                    continue;
                }
            }
            items.pop();
            chosenLines.pop();
        } else {
            items.pop();
            chosenLines.pop();
        }
    }

    // Bước 4: Đẩy sàn nếu tổng năng lượng thấp hơn win.minE (không bị kẹt ở Lv.2 đã hết quỹ cao hơn)
    var maxSlotsAllowed = (!isRestOrder && slot1Lv >= 10) ? 1 : Math.min(isRestOrder ? 2 : 3, activeLines.length);
    var progCap = (typeof getSlot1OrderCap === 'function') ? getSlot1OrderCap(orderNum) : 8;
    var safeMaxBoostLv = (orderNum <= 74) ? Math.min(maxSideLv, Math.max(4, progCap)) : 9;

    function pickBoostCand(exLines, exItems, needE, minGainE) {
        var tiers = [
            [minSidePrefLv, safeMaxBoostLv],
            [2, safeMaxBoostLv],
            [minSidePrefLv, Math.min(9, safeMaxBoostLv + 1)],
            [2, 9]
        ];
        for (var t = 0; t < tiers.length; t++) {
            if (tiers[t][0] > tiers[t][1]) continue;
            var c = findSideSlotCandidate(activeLines, exLines, exItems, tiers[t][0], tiers[t][1], needE, playerLv, false);
            if (c && c.est > minGainE) return c;
        }
        var anyUnmaxedLeft = findSideSlotCandidate(activeLines, [], [], 2, 9, needE, playerLv, false);
        if (!anyUnmaxedLeft) {
            return findSideSlotCandidate(activeLines, exLines, exItems, 6, 9, needE, playerLv, true);
        }
        return null;
    }

    function tryAddExtraSlot() {
        while (items.length < maxSlotsAllowed && estimateOrderEnergyTotal(items, playerLv) < win.minE) {
            var needE = win.target - estimateOrderEnergyTotal(items, playerLv);
            var addCand = pickBoostCand(chosenLines, items, needE, 0);
            if (!addCand || estimateOrderEnergyTotal(items, playerLv) + addCand.est > win.maxE * 1.18) break;
            items.push(addCand.id);
            chosenLines.push(addCand.line);
        }
    }

    function tryUpgradeExistingSlots() {
        for (var uIdx = items.length - 1; uIdx >= fixedCount; uIdx--) {
            if (estimateOrderEnergyTotal(items, playerLv) >= win.minE) break;
            var curSlotE = estimateSingleItemEnergy(items[uIdx], playerLv, items);
            var remLines = chosenLines.filter(function (_, k) { return k !== uIdx; });
            var remItems = items.filter(function (_, k) { return k !== uIdx; });
            var remE = estimateOrderEnergyTotal(remItems, playerLv);
            var targetForSlot = Math.max(3, win.target - remE);
            var upCand = pickBoostCand(remLines, remItems, targetForSlot, curSlotE);
            if (upCand && (remE + upCand.est <= win.maxE * 1.18) && (remE + upCand.est > estimateOrderEnergyTotal(items, playerLv))) {
                items[uIdx] = upCand.id;
                chosenLines[uIdx] = upCand.line;
            }
        }
    }

    if (estimateOrderEnergyTotal(items, playerLv) < win.minE) {
        if (orderNum <= 38) {
            tryAddExtraSlot();
            if (estimateOrderEnergyTotal(items, playerLv) < win.minE) tryUpgradeExistingSlots();
        } else {
            tryUpgradeExistingSlots();
            if (estimateOrderEnergyTotal(items, playerLv) < win.minE) tryAddExtraSlot();
        }
    }

    // Dọn sạch các món Lv.2-5 còn sót ở giai đoạn 18..68 bằng cách gắn thêm slot nhẹ (<= maxE)
    // Bao gồm cả đơn nghỉ 1 món >= 30⚡ để tiêu thụ gọn Lv.2-3 trước đơn 75, tránh rơi về 3⚡ ở cuối game
    var canScrubNonRest = (!isRestOrder && orderNum >= 18 && orderNum <= 66 && items.length < 3 && activeLines.length >= 3 && slot1Lv < 10);
    var curEBonus = estimateOrderEnergyTotal(items, playerLv);
    var canScrubRest = (isRestOrder && orderNum >= 20 && orderNum <= 89 && items.length < 2 && activeLines.length >= 2 && curEBonus >= 28);
    if ((canScrubNonRest || canScrubRest) && curEBonus <= win.maxE * 0.95) {
        var scrubMaxLv = (orderNum <= 34) ? 3 : ((orderNum <= 52 || isRestOrder) ? 3 : 5);
        var scrubCand = findSideSlotCandidate(activeLines, chosenLines, items, 2, scrubMaxLv, Math.max(1, win.target - curEBonus), playerLv, false);
        if (scrubCand && curEBonus + scrubCand.est <= win.maxE * 1.15) {
            items.push(scrubCand.id);
            chosenLines.push(scrubCand.line);
        }
    }
}

// Sinh danh sách item theo kịch bản 3 Slot phân vai rõ ràng + S-Curve Energy Budget Conductor:
// - Slot 1: Kịch bản chính tiến lên đều đặn có stagger & Solo Showcase cho Lv.11-12.
// - Slot 2: Nhiệm vụ hồi cứu quét lại các item chưa từng làm nhiệm vụ (khác nhánh Slot 1, < Lv.10).
// - Slot 3: Van xả dọn bàn quét vật phẩm dư thừa nhiều nhất trên bàn cờ (< Lv.10).
// - Conductor tự động cân bằng năng lượng toàn đơn theo S-curve & Sawtooth để đầu game không quá hụt và cuối game không bị tắc nghẽn.
function generateDynamicOrderItems(board, orderNum, existingIds, activeGens) {
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    var gens = Array.isArray(activeGens) && activeGens.length ? activeGens : getActiveGeneratorsForOrders(b);
    var activeLines = [];
    gens.forEach(function (gId) {
        (GENERATOR_BRANCH_MAP[gId] || []).forEach(function (ln) {
            if (activeLines.indexOf(ln) === -1) activeLines.push(ln);
        });
    });
    if (!activeLines.length) activeLines = ['ban', 'ghe', 'trai'];

    var stats = getBoardBranchStats(b, activeLines);
    var numSlots = getOrderSlotCount(orderNum);

    var numGens = gens.length;
    var minGap = (numGens === 1) ? 1 : ((numGens === 2) ? 3 : 6);

    numSlots = Math.min(numSlots, activeLines.length);

    var chosenLines = [];
    var items = [];

    var isRestOrder = false;
    if (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.slot1RestCooldown === 'number' && SAVE.slot1RestCooldown > 0) {
        SAVE.slot1RestCooldown--;
        isRestOrder = true;
    }

    if (!isRestOrder) {
        var item0 = pickScriptedSlot1MainQuestItem(b, orderNum, activeLines, gens, chosenLines, stats, 0);
        var line0 = (typeof itemLine === 'function') ? itemLine(item0) : item0.split('_lv')[0];
        chosenLines.push(line0);
        items.push(item0);

        if (numSlots >= 2) {
            var item1 = pickBacklogSlot2Item(b, item0, activeLines, gens, stats, orderNum);
            var line1 = (typeof itemLine === 'function') ? itemLine(item1) : item1.split('_lv')[0];
            chosenLines.push(line1);
            items.push(item1);
        }

        if (numSlots >= 3) {
            var item2 = pickBoardExcessSlot3Item(b, item0, items[1], activeLines, gens, stats, orderNum);
            var line2 = (typeof itemLine === 'function') ? itemLine(item2) : item2.split('_lv')[0];
            chosenLines.push(line2);
            items.push(item2);
        }
    } else {
        var restItem1 = pickBacklogSlot2Item(b, null, activeLines, gens, stats, orderNum);
        var restLine1 = (typeof itemLine === 'function') ? itemLine(restItem1) : restItem1.split('_lv')[0];
        chosenLines.push(restLine1);
        items.push(restItem1);

        if (numSlots >= 2) {
            var restItem2 = pickBoardExcessSlot3Item(b, null, restItem1, activeLines, gens, stats, orderNum);
            var restLine2 = (typeof itemLine === 'function') ? itemLine(restItem2) : restItem2.split('_lv')[0];
            chosenLines.push(restLine2);
            items.push(restItem2);
        }
    }

    var curPLv = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : 1;
    enforceOrderEnergyBudgetAndRules(items, chosenLines, activeLines, isRestOrder, orderNum, curPLv);

    // Cập nhật lại SAVE.recentOrdersHistory (MRU) & lịch sử từng thấy
    if (typeof SAVE !== 'undefined' && SAVE) {
        items.forEach(function (itmId) {
            if (typeof recordHistoricalOrderedItem === 'function') {
                recordHistoricalOrderedItem(itmId);
            }
            recordItemInRecentOrdersHistory(itmId);
        });
    }

    return {
        lines: chosenLines,
        items: items,
        stats: stats,
        minGap: minGap,
        slotCount: items.length,
        isRestOrder: isRestOrder
    };
}

// Giữ alias cho tương thích ngược
function generateDynamic3SlotOrderItems(board, orderNum, existingIds, activeGens) {
    return generateDynamicOrderItems(board, orderNum, existingIds, activeGens);
}

// =============================================================================
// HÀM SINH NHIỆM VỤ SLOT 3 (VAN XẢ / DỌN BÀN THÔNG MINH):
// Quét toàn bộ bàn chơi xem nhánh nào đang chiếm nhiều ô nhất (CHỈ TÍNH ITEM KHÔNG BỊ MẠNG NHỆN):
// -> Tạo nhiệm vụ cho nhánh đó với level phù hợp, chống lặp nhánh & chống lặp item liên tục!
// =============================================================================
function pickCrowdedBranchSlot3Item(board, chosenLine1, chosenLine2, item0, item1, orderNum, stats, activeLines) {
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    var lines = Array.isArray(activeLines) && activeLines.length ? activeLines : ['ban', 'ghe', 'trai'];
    var branchStats = stats || getBoardBranchStats(b, lines);

    // Khi có từ 3 nhánh hoạt động trở lên: Slot 3 BẮT BUỘC phải là nhánh thứ 3 (khác hoàn toàn Slot 1 & Slot 2)
    var availableLines = lines.slice();
    if (lines.length >= 3) {
        var unchosen = lines.filter(function (ln) { return ln !== chosenLine1 && ln !== chosenLine2; });
        if (unchosen.length > 0) availableLines = unchosen;
    }

    var recentBranches = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.recentBranchHistory))
        ? SAVE.recentBranchHistory
        : [];
    var last6Branches = recentBranches.slice(-6);

    // Xếp hạng các nhánh kết hợp giữa số ô chiếm dụng trên bàn và tần suất xuất hiện gần đây (chống lặp nhánh)
    var ranked = availableLines.slice().sort(function (a, bLn) {
        var countA = branchStats.unlockedCountByLine ? (branchStats.unlockedCountByLine[a] || 0) : 0;
        var countB = branchStats.unlockedCountByLine ? (branchStats.unlockedCountByLine[bLn] || 0) : 0;
        var appA = last6Branches.filter(function (x) { return x === a; }).length;
        var appB = last6Branches.filter(function (x) { return x === bLn; }).length;

        var scoreA = Math.min(countA * 10, 35) - (appA * 35);
        var scoreB = Math.min(countB * 10, 35) - (appB * 35);
        if (scoreA !== scoreB) return scoreB - scoreA;

        var lastIdxA = recentBranches.lastIndexOf(a);
        var lastIdxB = recentBranches.lastIndexOf(bLn);
        if (lastIdxA !== lastIdxB) return lastIdxA - lastIdxB;

        var maxLvA = branchStats.maxUnlockedLvByLine ? (branchStats.maxUnlockedLvByLine[a] || 0) : 0;
        var maxLvB = branchStats.maxUnlockedLvByLine ? (branchStats.maxUnlockedLvByLine[bLn] || 0) : 0;
        return maxLvB - maxLvA;
    });

    var chosenLine = ranked[0] || 'trai';
    var targetItemId = computeDynamicOrderItemForBranch(chosenLine, branchStats, null, 2, orderNum, [item0, item1].filter(Boolean));
    var targetLv = (typeof itemLevel === 'function') ? itemLevel(targetItemId) : (parseInt((targetItemId.match(/_lv(\d+)$/) || [])[1], 10) || 2);

    return {
        line: chosenLine,
        item: targetItemId,
        level: targetLv
    };
}

// Sinh vật phẩm động cho Slot 1
function pickDynamicSlot1Item(board, orderNum, existingIds, activeGens) {
    var gen = generateDynamic3SlotOrderItems(board, orderNum, existingIds, activeGens);
    return gen.items[0];
}

// Sinh vật phẩm động cho Slot 2 (Bắt buộc khác nhánh với Slot 1, ưu tiên backlog item chưa từng làm nhiệm vụ)
function pickDynamicSlot2Item(board, slot1Id, orderNum, fallbackId, existingIds, activeGens) {
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    var gens = Array.isArray(activeGens) && activeGens.length ? activeGens : getActiveGeneratorsForOrders(b);
    var activeLines = [];
    gens.forEach(function (gId) {
        (GENERATOR_BRANCH_MAP[gId] || []).forEach(function (ln) {
            if (activeLines.indexOf(ln) === -1) activeLines.push(ln);
        });
    });
    if (!activeLines.length) activeLines = ['ban', 'ghe', 'trai'];
    var stats = getBoardBranchStats(b, activeLines);
    return pickBacklogSlot2Item(b, slot1Id, activeLines, gens, stats, orderNum);
}

// Sinh vật phẩm động cho Slot 3 (Quét bàn chơi tìm item dư thừa nhiều nhất để dọn bàn)
function pickDynamicSlot3Item(board, slot1Id, slot2Id, orderNum, fallbackId, existingIds, activeGens) {
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    var gens = Array.isArray(activeGens) && activeGens.length ? activeGens : getActiveGeneratorsForOrders(b);
    var activeLines = [];
    gens.forEach(function (gId) {
        (GENERATOR_BRANCH_MAP[gId] || []).forEach(function (ln) {
            if (activeLines.indexOf(ln) === -1) activeLines.push(ln);
        });
    });
    if (!activeLines.length) activeLines = ['ban', 'ghe', 'trai'];
    var stats = getBoardBranchStats(b, activeLines);
    return pickBoardExcessSlot3Item(b, slot1Id, slot2Id, activeLines, gens, stats, orderNum);
}

// Quét bàn cờ để tạo nhiệm vụ DỌN BÀN (2 nhiệm vụ liên tiếp quét sạch vật phẩm của túi đồ cũ khi vừa kéo túi đồ mới ra bàn)
// Đảm bảo Slot 1 tiếp tục chuỗi kịch bản không lặp lại, còn Slot 2 & 3 quét dọn đồ cũ trên bàn
function buildCleanupOrderGroupForOldGens(newGenId, cleanupStep, orderNum, petId, board, existingIds) {
    var pId = petId || 'character01';
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    var activeGens = getActiveGeneratorsForOrders(b);
    var oldGens = activeGens.filter(function (g) { return g !== newGenId; });
    if (!oldGens.length) oldGens = ['generator_cooler'];

    var oldLines = [];
    oldGens.forEach(function (gId) {
        (GENERATOR_BRANCH_MAP[gId] || []).forEach(function (ln) {
            if (oldLines.indexOf(ln) === -1) oldLines.push(ln);
        });
    });
    if (!oldLines.length) oldLines = ['ban', 'ghe', 'trai'];

    var stats = getBoardBranchStats(b, oldLines);

    // Slot 1 đi theo kịch bản không lặp lại trong nhóm nhánh cũ
    var slot1Item = pickScriptedSlot1MainQuestItem(b, orderNum, oldLines, oldGens);
    var chosenIds = [slot1Item];

    // Slot 2: Nhiệm vụ hồi cứu quét item chưa làm cấp thấp hơn Slot 1
    if (oldLines.length >= 2) {
        var s2 = pickBacklogSlot2Item(b, slot1Item, oldLines, oldGens, stats, orderNum);
        chosenIds.push(s2);
    }
    // Slot 3: Quét item dư thừa nhiều nhất trên bàn
    if (oldLines.length >= 3) {
        var s3 = pickBoardExcessSlot3Item(b, slot1Item, chosenIds[1], oldLines, oldGens, stats, orderNum);
        chosenIds.push(s3);
    }

    var genLabelMap = {
        'generator_backpack': 'Giỏ Picnic Dã Ngoại',
        'generator_crate': 'Ba Lô Sinh Tồn',
        'generator_wood': 'Gốc Cây Thảo Mộc',
        'generator_animal': 'Giỏ Đồ Chơi Thú Cưng'
    };
    var newGenLabel = genLabelMap[newGenId] || 'Máy Phát Mới';
    var cleanupDialogue = (cleanupStep === 1)
        ? ('Dọn gọn các món trên bàn trước khi khui ' + newGenLabel + ' mới toanh nhé!')
        : ('Thêm 1 nhịp dọn bàn nữa thôi là mình mở ' + newGenLabel + ' ngay!');

    var orders = chosenIds.map(function (itemId, sIdx) {
        var slotName = (sIdx === 0) ? 'hard' : ((sIdx === 1) ? 'medium' : 'easy');
        var goldRw = (typeof orderReward === 'function') ? orderReward(itemId) : 50;
        var expRw = (typeof orderExp === 'function')
            ? orderExp(itemId)
            : ((typeof window !== 'undefined' && typeof window.orderExp === 'function')
                ? window.orderExp(itemId)
                : ((typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.itemExpByLevel)
                    ? (GAME_CONFIG.itemExpByLevel[parseInt(String(itemId).split('_lv')[1]) || 1] || 25)
                    : 25));
        return {
            id: itemId,
            done: false,
            gold: goldRw,
            exp: expRw,
            petId: pId,
            stashed: false,
            slotType: slotName,
            isDynamic: true,
            isCleanupOrder: true
        };
    });

    return {
        petId: pId,
        orderNum: orderNum,
        isHybrid: true,
        isCleanupGroup: true,
        cleanupStep: cleanupStep,
        newGenId: newGenId,
        contextDialogue: cleanupDialogue,
        orders: orders
    };
}

// Chuỗi 4 Đơn Nhập Môn Cố Định (Intro Orders 4 bước chuẩn Travel Town) cho máy phát mới:
// Bước 1 (Lv.2, +10⚡) -> Bước 2 (Lv.3, +15⚡) -> Bước 3 (Lv.4, +20⚡) -> Bước 4 (Lv.5, +25⚡ + mở chuỗi phụ)
function buildNewGenIntroOrderGroup(newGenId, orderNum, petId, board, existingIds, introStep) {
    var pId = petId || 'character01';
    var step = Math.max(1, Math.min(4, parseInt(introStep, 10) || 1));
    var dropCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops)
        ? GAME_CONFIG.gameplay.generatorDrops
        : null;
    var rareMap = (dropCfg && dropCfg.rareSecondaryLines) ? dropCfg.rareSecondaryLines : { qua: true, hoa: true, tham: true, cauca: true };
    var allLines = GENERATOR_BRANCH_MAP[newGenId] ? GENERATOR_BRANCH_MAP[newGenId].slice() : ['an', 'cafe'];
    var primaryLines = allLines.filter(function (ln) { return !rareMap[ln]; });
    if (!primaryLines.length) primaryLines = allLines;

    var targetLv = step + 1; // Step 1 -> Lv.2, Step 2 -> Lv.3, Step 3 -> Lv.4, Step 4 -> Lv.5
    var chosenLine = primaryLines[(step - 1) % primaryLines.length];
    var seqFirst = getNextSequentialQuestLevel(chosenLine);
    var introItemId = chosenLine + '_lv' + Math.min(getItemMaxLevel(chosenLine), seqFirst, targetLv);
    var introIds = [introItemId];
    if (step >= 3 && primaryLines.length >= 2) {
        var secondLn = primaryLines[step % primaryLines.length];
        if (secondLn !== chosenLine) {
            var seqSecond = getNextSequentialQuestLevel(secondLn);
            introIds.push(secondLn + '_lv' + Math.min(getItemMaxLevel(secondLn), seqSecond, (step === 3 ? 2 : 3)));
        }
    }
    introIds.forEach(function (it) { recordItemInRecentOrdersHistory(it); });

    var bonusEnergyByStep = { 1: 10, 2: 15, 3: 20, 4: 25 };
    var introBonusEnergy = bonusEnergyByStep[step] || 15;

    var introDialogueMap = {
        'generator_backpack': '🧺 Nhập môn Giỏ Picnic (' + step + '/4): Làm quen chuỗi đồ ăn & nhận thưởng +' + introBonusEnergy + '⚡ nhé!',
        'generator_crate':    '🎒 Nhập môn Ba Lô Sinh Tồn (' + step + '/4): Khám phá đèn trại & nhận thưởng +' + introBonusEnergy + '⚡!',
        'generator_wood':     '🪵 Nhập môn Gốc Cây Thảo Mộc (' + step + '/4): Làm quen củi lửa bếp trại & nhận +' + introBonusEnergy + '⚡!',
        'generator_animal':   '🐾 Nhập môn Giỏ Thú Cưng (' + step + '/4): Ghép đồ chơi mới & nhận thưởng +' + introBonusEnergy + '⚡!'
    };
    var introDialogue = introDialogueMap[newGenId] || ('🎉 Nhập môn máy phát mới (' + step + '/4)! Hoàn thành nhận thêm +' + introBonusEnergy + '⚡!');

    var orders = introIds.map(function (itemId, sIdx) {
        var slotName = (sIdx === 0) ? 'easy' : 'medium';
        var goldRw = (typeof orderReward === 'function') ? orderReward(itemId) : 50;
        var expRw = (typeof orderExp === 'function')
            ? orderExp(itemId)
            : ((typeof window !== 'undefined' && typeof window.orderExp === 'function')
                ? window.orderExp(itemId)
                : ((typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.itemExpByLevel)
                    ? (GAME_CONFIG.itemExpByLevel[parseInt(String(itemId).split('_lv')[1], 10) || 1] || 25)
                    : 25));
        return {
            id: itemId,
            done: false,
            gold: goldRw,
            exp: expRw,
            petId: pId,
            stashed: false,
            slotType: slotName,
            isDynamic: true,
            isNewGenIntro: true
        };
    });

    return {
        petId: pId,
        orderNum: orderNum,
        questId: 'intro_' + newGenId + '_s' + step + '_' + orderNum,
        questTitle: 'Nhập Môn (' + step + '/4)',
        isHybrid: true,
        isNewGenIntroGroup: true,
        introStep: step,
        newGenId: newGenId,
        bonusEnergy: introBonusEnergy,
        isHappyOrder: true,
        contextDialogue: introDialogue,
        orders: orders
    };
}

// Tạo lời thoại ngữ cảnh khớp 100% với vật phẩm trụ cột ở Slot 1 & cá tính thú cưng đang chọn
var REST_ORDER_DIALOGUES = [
    'Đơn nghỉ chân nhẹ nhàng! Cùng thư giãn và dọn gọn góc trại nhé!',
    'Gió rừng mát rượi! Giao vài món nhỏ để lấy sức cho thử thách lớn nào!',
    'Nghỉ tay chút xíu! Hoàn thành đơn gọn nhẹ này để dọn trống bàn cờ nhé!',
    'Trời chiều êm ả quá, mình chuẩn bị vài món đơn giản chill cùng nhau nào!'
];

function getDynamicOrderContextDialogue(itemIds, orderNum, board, petId) {
    var profile = getNpcProfileConfig(petId);
    var npcName = (profile && profile.name) ? profile.name : 'Trại Viên';
    var zoneName = (profile && profile.campZone) ? profile.campZone : 'Khu Cắm Trại';
    return npcName + ' đang chuẩn bị vật dụng mới cho ' + zoneName + '!';
}

// =============================================================================
// HỆ THỐNG NHIỆM VỤ ĐA NPC & KỊCH BẢN CỐT TRUYỆN 6 CHƯƠNG (MULTI-NPC QUEST SYSTEM)
// - Mỗi NPC (Golden, Poodle, Bulldog, Ba Tư, Mèo Anh, Xiêm) có hồ sơ tính cách,
//   phong cách thoại và danh sách nhiệm vụ riêng (1 đến 3 item mỗi nhiệm vụ).
// - Các nhiệm vụ của các NPC xuất hiện cùng lúc và nối liền nhau trên bàn chơi.
// =============================================================================

var ALL_NPC_ORDER_ROSTER = ['character01', 'character04', 'character03', 'character10', 'character07', 'character06'];

function getNpcProfileConfig(petId) {
    var profiles = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.npcProfiles) ? GAME_CONFIG.npcProfiles : null;
    if (profiles && profiles[petId]) return profiles[petId];
    if (profiles && profiles['character01']) return profiles['character01'];
    return {
        id: petId || 'character01',
        name: 'Golden',
        chapter: 'Chương 1',
        title: 'Golden — Trưởng Trại Hướng Đạo Ấm Áp',
        campZone: 'Lều Chính & Bãi Cỏ Ven Suối',
        preferredLines: ['trai', 'ghe', 'ban'],
        questList: []
    };
}

// Xác định danh sách các NPC đủ điều kiện xuất hiện đặt nhiệm vụ trên bàn chơi
function getUnlockedNpcIdsForOrders(playerLevel, board) {
    var pLv = Math.max(1, parseInt(playerLevel, 10) || ((typeof SAVE !== 'undefined' && SAVE && SAVE.playerLevel) ? SAVE.playerLevel : 1));
    var delivered = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.totalOrdersDelivered === 'number') ? SAVE.totalOrdersDelivered : 0;
    var owned = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.ownedPets)) ? SAVE.ownedPets : ['character01'];
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    var activeGens = getActiveGeneratorsForOrders(b);

    var schedule = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.multiNpcOrders && GAME_CONFIG.multiNpcOrders.unlockScheduleByLevel)
        ? GAME_CONFIG.multiNpcOrders.unlockScheduleByLevel
        : {
            'character01': 1,
            'character04': 2,
            'character03': 4,
            'character10': 7,
            'character07': 10,
            'character06': 13
        };

    var unlocked = ['character01'];

    // Poodle (Chương 2) đồng hành cùng Golden ngay từ đầu (hoặc Level 1+) để luôn có 2 NPC nối liền nhau
    if (pLv >= 1 || owned.indexOf('character04') !== -1) {
        if (unlocked.indexOf('character04') === -1) unlocked.push('character04');
    }
    // Bulldog (Chương 3) xuất hiện từ Level 4+ (khi mở Giỏ Picnic) hoặc khi đã kéo Giỏ Picnic vào bàn / sở hữu Bulldog
    if (pLv >= (schedule['character03'] || 4) || activeGens.indexOf('generator_backpack') !== -1 || owned.indexOf('character03') !== -1) {
        if (unlocked.indexOf('character03') === -1) unlocked.push('character03');
    }
    // Ba Tư (Chương 4) xuất hiện từ Level 7+ (khi mở Ba Lô Sinh Tồn) hoặc khi đã kéo Ba Lô vào bàn / sở hữu Ba Tư
    if (pLv >= (schedule['character10'] || 7) || activeGens.indexOf('generator_crate') !== -1 || owned.indexOf('character10') !== -1) {
        if (unlocked.indexOf('character10') === -1) unlocked.push('character10');
    }
    // Mèo Anh (Chương 5) xuất hiện từ Level 10+ (khi mở Gốc Cây Thảo Mộc) hoặc khi đã kéo Gốc Cây vào bàn / sở hữu Mèo Anh
    if (pLv >= (schedule['character07'] || 10) || activeGens.indexOf('generator_wood') !== -1 || owned.indexOf('character07') !== -1) {
        if (unlocked.indexOf('character07') === -1) unlocked.push('character07');
    }
    // Xiêm (Chương 6) xuất hiện từ Level 13+ (khi mở Giỏ Thú Cưng & Câu Cá) hoặc khi đã kéo Giỏ Thú Cưng vào bàn / sở hữu Xiêm
    if (pLv >= (schedule['character06'] || 13) || activeGens.indexOf('generator_animal') !== -1 || owned.indexOf('character06') !== -1) {
        if (unlocked.indexOf('character06') === -1) unlocked.push('character06');
    }

    return unlocked;
}

// Chuyển đổi an toàn một mã vật phẩm trong kịch bản của NPC sang nhánh thuộc máy phát ĐANG ĐẶT TRÊN BÀN CHƠI
// đồng thời đảm bảo NGHIÊM NGẶT:
// 1. Mỗi item chỉ thực hiện tối đa 3 lần (<= getMaxAllowedCompletions, tính cả kho Đồ Cắm Trại + đang nằm trên thanh nhiệm vụ)
// 2. Không bao giờ trùng với item đang hiển thị trên thanh nhiệm vụ hoặc vừa xuất hiện trong 6 món gần nhất (không thực hiện cùng nhau hoặc gần nhau liên tục)
function adaptItemToActiveBranches(itemId, activeLines, preferredLines, usedLinesInQuest, progressCap, forbiddenIds) {
    var ln = (typeof itemLine === 'function') ? itemLine(itemId) : String(itemId).split('_lv')[0];
    var lv = (typeof itemLevel === 'function') ? itemLevel(itemId) : (parseInt(String(itemId).split('_lv')[1], 10) || 2);
    var validActive = (Array.isArray(activeLines) && activeLines.length > 0) ? activeLines : ['ban', 'ghe', 'trai'];
    var used = Array.isArray(usedLinesInQuest) ? usedLinesInQuest : [];
    var extraPending = Array.isArray(forbiddenIds) ? forbiddenIds : [];

    var targetLine = ln;
    if (validActive.indexOf(targetLine) === -1 || used.indexOf(targetLine) !== -1) {
        var prefActive = (Array.isArray(preferredLines) ? preferredLines : []).filter(function (pLn) {
            return validActive.indexOf(pLn) !== -1 && used.indexOf(pLn) === -1;
        });
        if (prefActive.length === 0) {
            prefActive = validActive.filter(function (aLn) { return used.indexOf(aLn) === -1; });
        }
        if (prefActive.length === 0) {
            prefActive = validActive;
        }
        targetLine = prefActive[lv % prefActive.length] || validActive[0];
    }

    var maxLineCap = (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(targetLine) : 12;
    var seqCapTarget = getNextSequentialQuestLevel(targetLine);
    var safeCap = (typeof progressCap === 'number' && progressCap >= 2) ? Math.min(maxLineCap, progressCap) : maxLineCap;
    // Khóa chặt cấp độ tối đa theo chuỗi tuần tự (không bao giờ nhảy cóc bỏ qua level chưa hoàn thành!)
    var finalLv = Math.max(2, Math.min(lv, safeCap, seqCapTarget));
    var directId = targetLine + '_lv' + finalLv;

    function checkMaxed(cid) {
        return (typeof isItemCompletedMaxTimes === 'function') && isItemCompletedMaxTimes(cid, extraPending);
    }
    function checkRecentOrActive(cid, winSize) {
        if (extraPending.indexOf(cid) !== -1) return true;
        return (typeof isItemRecentlyOrCurrentlyOrdered === 'function') && isItemRecentlyOrCurrentlyOrdered(cid, extraPending, winSize);
    }

    // Nếu item nằm đúng cấp tuần tự tiếp theo (hoặc thấp hơn) và không trùng đang chạy/gần đây -> dùng ngay!
    if (!checkMaxed(directId) && !checkRecentOrActive(directId, 6)) {
        return directId;
    }

    // Xây dựng danh sách ứng viên từ các nhánh đang hoạt động (ưu tiên nhánh chưa dùng trong đơn này & nhánh sở trường NPC)
    var candidateBranches = [];
    var prefUnused = (Array.isArray(preferredLines) ? preferredLines : []).filter(function (pLn) {
        return validActive.indexOf(pLn) !== -1 && used.indexOf(pLn) === -1;
    });
    var otherUnused = validActive.filter(function (aLn) {
        return used.indexOf(aLn) === -1 && prefUnused.indexOf(aLn) === -1;
    });
    if (validActive.indexOf(targetLine) !== -1 && used.indexOf(targetLine) === -1) {
        candidateBranches.push(targetLine);
    }
    prefUnused.forEach(function (bLn) { if (candidateBranches.indexOf(bLn) === -1) candidateBranches.push(bLn); });
    otherUnused.forEach(function (bLn) { if (candidateBranches.indexOf(bLn) === -1) candidateBranches.push(bLn); });
    validActive.forEach(function (bLn) { if (candidateBranches.indexOf(bLn) === -1) candidateBranches.push(bLn); });

    // Mở rộng trần tìm kiếm theo tiến trình nhưng TUYỆT ĐỐI không vượt quá getNextSequentialQuestLevel(bLn) của từng nhánh!
    var searchMaxCap = Math.min(12, Math.max(safeCap + 2, 6));
    var allCands = [];
    var recentHist = (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.recentOrdersHistory)) ? SAVE.recentOrdersHistory : [];

    candidateBranches.forEach(function (bLn, bRank) {
        var bSeqCap = getNextSequentialQuestLevel(bLn);
        var bMax = Math.min(searchMaxCap, (typeof getItemMaxLevel === 'function') ? getItemMaxLevel(bLn) : 12, bSeqCap);
        for (var cLv = 2; cLv <= bMax; cLv++) {
            var cid = bLn + '_lv' + cLv;
            if (extraPending.indexOf(cid) !== -1) continue;
            var totalCnt = (typeof getTotalItemOrderedAndActiveCount === 'function')
                ? getTotalItemOrderedAndActiveCount(cid, extraPending)
                : ((typeof getCampItemCompletedCount === 'function') ? getCampItemCompletedCount(cid) : 0);
            var maxAllow = (typeof getMaxAllowedCompletions === 'function') ? getMaxAllowedCompletions(cid) : 3;
            var isMax = totalCnt >= maxAllow;
            var isRec6 = checkRecentOrActive(cid, 6);
            var isRec3 = checkRecentOrActive(cid, 3);
            var lastPos = recentHist.lastIndexOf(cid);
            var isNextSeq = (cLv === bSeqCap && totalCnt === 0);
            var lvDiff = Math.abs(cLv - finalLv) + (cLv > safeCap ? (cLv - safeCap) * 0.6 : 0);
            allCands.push({
                id: cid,
                line: bLn,
                level: cLv,
                isNextSeq: isNextSeq,
                isMax: isMax,
                isRec6: isRec6,
                isRec3: isRec3,
                totalCnt: totalCnt,
                lastPos: lastPos,
                lvDiff: lvDiff,
                bRank: bRank
            });
        }
    });

    // Ưu tiên 1: Đúng cấp tuần tự tiếp theo (isNextSeq) hoặc chưa chạm trần (!isMax) VÀ không trùng gần đây (!isRec6)
    var tier1 = allCands.filter(function (c) { return !c.isMax && !c.isRec6; });
    var tier2 = allCands.filter(function (c) { return !c.isMax && !c.isRec3; });
    var tier3 = allCands.filter(function (c) { return !c.isMax; });
    var pool = tier1.length ? tier1 : (tier2.length ? tier2 : (tier3.length ? tier3 : allCands));

    if (pool.length > 0) {
        pool.sort(function (a, b) {
            // Ưu tiên hàng đầu: đúng cấp độ tuần tự kế tiếp chưa hoàn thành để người chơi leo cấp đều đặn
            if (a.isNextSeq !== b.isNextSeq) return a.isNextSeq ? -1 : 1;
            if (a.totalCnt !== b.totalCnt) return a.totalCnt - b.totalCnt;
            if (Math.abs(a.lvDiff - b.lvDiff) > 0.4) return a.lvDiff - b.lvDiff;
            if (a.lastPos !== b.lastPos) return a.lastPos - b.lastPos;
            return a.bRank - b.bRank;
        });
        return pool[0].id;
    }

    return directId;
}

// Lấy nhiệm vụ tiếp theo từ danh sách kịch bản riêng của NPC (hoặc sinh nhiệm vụ động đúng sở trường NPC sau khi hoàn thành chuỗi cốt truyện)
function getCuratedOrderGroup(orderNum, petId, board, existingIds) {
    var pId = petId || 'character01';
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    var activeGens = getActiveGeneratorsForOrders(b);
    var activeLines = [];
    activeGens.forEach(function (gId) {
        (GENERATOR_BRANCH_MAP[gId] || []).forEach(function (ln) {
            if (!isSecondaryBranchUnlockedForGen(gId, ln)) return;
            if (activeLines.indexOf(ln) === -1) activeLines.push(ln);
        });
    });
    if (!activeLines.length) activeLines = ['ban', 'ghe', 'trai'];

    // Kiểm tra tiến trình chuyển tiếp 4 đơn Nhập Môn cố định khi người chơi vừa kéo 1 máy phát mới ra bàn chơi:
    if (typeof SAVE !== 'undefined' && SAVE && SAVE.newGenTransition && SAVE.newGenTransition.newGenId) {
        var trans = SAVE.newGenTransition;
        var tGenId = trans.newGenId;
        var maxIntroSteps = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.multiNpcOrders && GAME_CONFIG.multiNpcOrders.orderTiering && GAME_CONFIG.multiNpcOrders.orderTiering.introStepsPerNewGen)
            ? GAME_CONFIG.multiNpcOrders.orderTiering.introStepsPerNewGen
            : 4;
        if (activeGens.indexOf(tGenId) !== -1) {
            var curIntroStep = (typeof trans.introStep === 'number' && trans.introStep >= 1) ? trans.introStep : 1;
            if (curIntroStep <= maxIntroSteps) {
                trans.introStep = curIntroStep + 1;
                if (curIntroStep >= maxIntroSteps) {
                    if (!SAVE.completedGenIntros || typeof SAVE.completedGenIntros !== 'object') SAVE.completedGenIntros = {};
                    SAVE.completedGenIntros[tGenId] = true;
                    SAVE.newGenTransition = null;
                }
                return buildNewGenIntroOrderGroup(tGenId, orderNum, pId, b, existingIds, curIntroStep);
            } else {
                SAVE.newGenTransition = null;
            }
        } else {
            SAVE.newGenTransition = null;
        }
    }

    var profile = getNpcProfileConfig(pId);
    var questList = Array.isArray(profile.questList) ? profile.questList : [];
    if (typeof SAVE !== 'undefined' && SAVE) {
        if (!SAVE.npcQuestCursor || typeof SAVE.npcQuestCursor !== 'object') {
            SAVE.npcQuestCursor = {};
        }
    }
    var cursor = (typeof SAVE !== 'undefined' && SAVE && SAVE.npcQuestCursor && typeof SAVE.npcQuestCursor[pId] === 'number')
        ? SAVE.npcQuestCursor[pId]
        : 0;

    var pLv = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : 1;
    var progCap = Math.max(4, getProgressCapForOrder(orderNum, pLv) + 1);

    // 1. Nếu NPC vẫn còn nhiệm vụ trong danh sách kịch bản riêng (questList)
    if (cursor < questList.length) {
        var qEntry = questList[cursor];
        if (typeof SAVE !== 'undefined' && SAVE && SAVE.npcQuestCursor) {
            SAVE.npcQuestCursor[pId] = cursor + 1;
        }

        var rawItems = (qEntry && Array.isArray(qEntry.items) && qEntry.items.length > 0)
            ? qEntry.items.slice(0, 3)
            : ['trai_lv2', 'ban_lv2'];
        var usedLines = [];
        var forbiddenInGroup = Array.isArray(existingIds) ? existingIds.slice() : [];
        var adaptedItems = rawItems.map(function (rawId) {
            var adapted = adaptItemToActiveBranches(rawId, activeLines, profile.preferredLines, usedLines, progCap, forbiddenInGroup);
            var aLn = (typeof itemLine === 'function') ? itemLine(adapted) : String(adapted).split('_lv')[0];
            if (usedLines.indexOf(aLn) === -1) usedLines.push(aLn);
            forbiddenInGroup.push(adapted);
            recordItemInRecentOrdersHistory(adapted);
            if (typeof recordHistoricalOrderedItem === 'function') {
                recordHistoricalOrderedItem(adapted);
            }
            return adapted;
        });

        var isHappy = !!(qEntry && qEntry.isHappyOrder) || !!(profile.isMerchantBonusNpc && (cursor % 2 === 0));
        var orders = adaptedItems.map(function (itemId, sIdx) {
            var slotName = (sIdx === 0) ? 'hard' : ((sIdx === 1) ? 'medium' : 'easy');
            var goldRw = (typeof orderReward === 'function') ? orderReward(itemId) : 50;
            var expRw = (typeof orderExp === 'function')
                ? orderExp(itemId)
                : ((typeof window !== 'undefined' && typeof window.orderExp === 'function')
                    ? window.orderExp(itemId)
                    : ((typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.itemExpByLevel)
                        ? (GAME_CONFIG.itemExpByLevel[parseInt(String(itemId).split('_lv')[1], 10) || 1] || 25)
                        : 25));
            if (isHappy) {
                goldRw = Math.round(goldRw * 1.25);
            }
            return {
                id: itemId,
                done: false,
                gold: goldRw,
                exp: expRw,
                petId: pId,
                stashed: false,
                slotType: slotName,
                isDynamic: true,
                isStoryQuest: true,
                isHappyOrder: isHappy
            };
        });

        return {
            petId: pId,
            orderNum: orderNum,
            questId: qEntry ? qEntry.id : (pId + '_q_' + (cursor + 1)),
            questTitle: (qEntry && qEntry.title) ? qEntry.title : (profile.chapter + ' · Nhiệm vụ ' + (cursor + 1)),
            questIndex: cursor + 1,
            questTotal: questList.length,
            isStoryQuest: true,
            isHappyOrder: isHappy,
            isHybrid: true,
            contextDialogue: (qEntry && qEntry.dialogue) ? qEntry.dialogue : getDynamicOrderContextDialogue(adaptedItems, orderNum, b, pId),
            orders: orders
        };
    }

    // 2. Sau khi hoàn thành toàn bộ 15 nhiệm vụ cốt truyện của NPC:
    // Sinh nhiệm vụ động từ 1 đến 3 item ưu tiên đúng nhánh sở trường của NPC đó!
    var npcPrefLines = (Array.isArray(profile.preferredLines) ? profile.preferredLines : []).filter(function (ln) {
        return activeLines.indexOf(ln) !== -1;
    });
    var genResult = generateDynamicOrderItems(b, orderNum, existingIds, activeGens);
    var finalIds = genResult.items.slice(0, 3);

    // Ưu tiên chuyển Slot 1 về đúng nhánh sở trường của NPC nếu có thể
    if (npcPrefLines.length > 0 && finalIds.length > 0) {
        var curSlot1Ln = (typeof itemLine === 'function') ? itemLine(finalIds[0]) : String(finalIds[0]).split('_lv')[0];
        if (npcPrefLines.indexOf(curSlot1Ln) === -1) {
            var slot1Lv = (typeof itemLevel === 'function') ? itemLevel(finalIds[0]) : (parseInt(String(finalIds[0]).split('_lv')[1], 10) || 3);
            var targetPrefLn = npcPrefLines[orderNum % npcPrefLines.length];
            var maxPrefLv = Math.min((typeof getItemMaxLevel === 'function') ? getItemMaxLevel(targetPrefLn) : 12, getNextSequentialQuestLevel(targetPrefLn));
            var newSlot1Id = targetPrefLn + '_lv' + Math.min(maxPrefLv, slot1Lv);
            var canUsePref = (!Array.isArray(existingIds) || existingIds.indexOf(newSlot1Id) === -1) &&
                (typeof isItemCompletedMaxTimes !== 'function' || !isItemCompletedMaxTimes(newSlot1Id, existingIds)) &&
                (typeof isItemRecentlyOrCurrentlyOrdered !== 'function' || !isItemRecentlyOrCurrentlyOrdered(newSlot1Id, existingIds, 6));
            if (canUsePref) {
                finalIds[0] = newSlot1Id;
            }
        }
    }

    var isRest = !!genResult.isRestOrder;
    var isDynamicHappy = !!(profile.isMerchantBonusNpc || ((orderNum + cursor) % 4 === 0));
    if (typeof SAVE !== 'undefined' && SAVE && SAVE.npcQuestCursor) {
        SAVE.npcQuestCursor[pId] = cursor + 1;
    }

    var contextDialogue = isRest
        ? REST_ORDER_DIALOGUES[orderNum % REST_ORDER_DIALOGUES.length]
        : getDynamicOrderContextDialogue(finalIds, orderNum, b, pId);

    var dynOrders = finalIds.map(function (itemId, sIdx) {
        var slotName = isRest
            ? ((sIdx === 0) ? 'medium' : 'easy')
            : ((sIdx === 0) ? 'hard' : ((sIdx === 1) ? 'medium' : 'easy'));
        var goldRw = (typeof orderReward === 'function') ? orderReward(itemId) : 50;
        var expRw = (typeof orderExp === 'function')
            ? orderExp(itemId)
            : ((typeof window !== 'undefined' && typeof window.orderExp === 'function')
                ? window.orderExp(itemId)
                : ((typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.itemExpByLevel)
                    ? (GAME_CONFIG.itemExpByLevel[parseInt(String(itemId).split('_lv')[1], 10) || 1] || 25)
                    : 25));
        if (isDynamicHappy) {
            goldRw = Math.round(goldRw * 1.25);
        }
        return {
            id: itemId,
            done: false,
            gold: goldRw,
            exp: expRw,
            petId: pId,
            stashed: false,
            slotType: slotName,
            isDynamic: true,
            isHappyOrder: isDynamicHappy
        };
    });

    return {
        petId: pId,
        orderNum: orderNum,
        questTitle: isDynamicHappy ? ('Đơn Hào Phóng · ' + profile.name) : (profile.campZone || ('Nhiệm vụ ' + profile.name)),
        questIndex: cursor + 1,
        questTotal: questList.length,
        isHybrid: true,
        isRestOrder: isRest,
        isHappyOrder: isDynamicHappy,
        contextDialogue: contextDialogue,
        orders: dynOrders
    };
}

// Kích hoạt chuỗi 4 Đơn Nhập Môn cố định (Lv.2 -> Lv.5 + thưởng năng lượng) ngay khi người chơi kéo máy phát mới vào bàn chơi
function startNewGeneratorTransitionOrders(newGenId, board) {
    if (typeof SAVE === 'undefined' || !SAVE || !newGenId) return null;
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    var currentOrderNum = (SAVE.totalOrdersDelivered || 0) + 1;
    var petId = (Array.isArray(SAVE.petOrderGroups) && SAVE.petOrderGroups[0] && SAVE.petOrderGroups[0].petId)
        ? SAVE.petOrderGroups[0].petId
        : 'character01';

    // Đơn hiện tại là Nhập môn 1/4, đơn kế tiếp là 2/4 -> 3/4 -> 4/4 (sau 4/4 mở khóa chuỗi phụ)
    SAVE.newGenTransition = {
        newGenId: newGenId,
        introStep: 2
    };

    var firstIntroGroup = buildNewGenIntroOrderGroup(newGenId, currentOrderNum, petId, b, [], 1);
    if (firstIntroGroup) {
        firstIntroGroup.hasHoneyTicket = ((SAVE.playerLevel || 1) >= 4);
    }
    if (!Array.isArray(SAVE.petOrderGroups) || SAVE.petOrderGroups.length === 0) {
        SAVE.petOrderGroups = [firstIntroGroup];
    } else {
        SAVE.petOrderGroups[0] = firstIntroGroup;
    }
    return firstIntroGroup;
}

// Đồng bộ các Đơn Hàng Tự Động (Auto-Orders):
// Khi người chơi gộp được vật phẩm Max-Level của Nguồn Tự Sinh (hoa_lv8, bep_lv6) hoặc dư món Max-Level Nhánh Phụ Hiếm (qua_lv9, tham_lv9, cauca_lv8)
// mà không nằm trong đơn NPC thường nào, hệ thống tự động ghim 1 khay Đơn Tự Động thưởng lớn lên đầu dải nhiệm vụ!
function syncMaxLevelAutoOrders(board) {
    if (typeof SAVE === 'undefined' || !SAVE || !Array.isArray(SAVE.petOrderGroups)) return false;
    var b = board || (typeof boardData !== 'undefined' ? boardData : null);
    if (!Array.isArray(b)) return false;

    var autoCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops && GAME_CONFIG.gameplay.generatorDrops.autoOrders)
        ? GAME_CONFIG.gameplay.generatorDrops.autoOrders
        : {
            hoa_lv8:   { coins: 24, energy: 16, tickets: 1, title: 'Đơn Tự Động · Hoa Thảo Nguyên' },
            qua_lv9:   { coins: 28, energy: 18, tickets: 1, title: 'Đơn Tự Động · Giỏ Trái Cây Quý' },
            tham_lv9:  { coins: 30, energy: 18, tickets: 1, title: 'Đơn Tự Động · Giường Chăn Bông' },
            cauca_lv8: { coins: 26, energy: 18, tickets: 1, title: 'Đơn Tự Động · Kayak Thám Hiểm' },
            bep_lv6:   { coins: 45, energy: 30, tickets: 1, title: 'Đơn Tự Động · Lửa Trại Rực Hồng' }
        };

    // Đếm số vật phẩm khả dụng trên bàn
    var boardCounts = {};
    b.forEach(function (c) {
        if (c && c.id && !c.isRock && !c.isLocked && !c.isBubble) {
            boardCounts[c.id] = (boardCounts[c.id] || 0) + 1;
        }
    });

    // Trừ đi số lượng đang bị các đơn NPC thường yêu cầu
    var normalGroups = SAVE.petOrderGroups.filter(function (g) { return g && !g.isAutoOrder; });
    normalGroups.forEach(function (g) {
        if (Array.isArray(g.orders)) {
            g.orders.forEach(function (o) {
                if (o && !o.done && o.id && boardCounts[o.id]) {
                    boardCounts[o.id] = Math.max(0, boardCounts[o.id] - 1);
                }
            });
        }
    });

    // Giữ lại các Auto-Order vẫn còn hàng trên bàn, gỡ Auto-Order nếu món đó đã bị bán
    var keptAuto = [];
    var coveredAutoIds = {};
    SAVE.petOrderGroups.forEach(function (g) {
        if (!g || !g.isAutoOrder || !Array.isArray(g.orders) || !g.orders[0]) return;
        var targetId = g.orders[0].id;
        if ((boardCounts[targetId] || 0) > 0 && !coveredAutoIds[targetId]) {
            coveredAutoIds[targetId] = true;
            keptAuto.push(g);
        }
    });

    // Kiểm tra xem có món Max-Level mới nào đủ điều kiện bật Auto-Order không (tối đa 1 Auto-Order hiển thị gọn gàng cùng lúc)
    var changed = (keptAuto.length !== SAVE.petOrderGroups.filter(function (g) { return g && g.isAutoOrder; }).length);
    if (keptAuto.length === 0) {
        var keys = Object.keys(autoCfg);
        for (var ki = 0; ki < keys.length; ki++) {
            var kId = keys[ki];
            var kLn = (typeof itemLine === 'function') ? itemLine(kId) : String(kId).split('_lv')[0];
            var kLv = (typeof itemLevel === 'function') ? itemLevel(kId) : (parseInt(String(kId).split('_lv')[1], 10) || 1);
            // Chỉ kích hoạt Đơn Tự Động cho món cấp cao khi người chơi đã hoàn thành lần lượt các cấp thấp hơn của chuỗi đó
            if (kLv > getNextSequentialQuestLevel(kLn)) continue;
            if ((boardCounts[kId] || 0) > 0) {
                var spec = autoCfg[kId];
                keptAuto.push({
                    petId: 'character07', // Thương nhân Mèo Anh đứng ra thu mua đặc sản giá cao!
                    questId: 'auto_' + kId + '_' + Date.now(),
                    questTitle: spec.title || 'Đơn Tự Động · Đặc Sản',
                    isAutoOrder: true,
                    isHappyOrder: true,
                    bonusEnergy: spec.energy || 15,
                    contextDialogue: 'Hàng cực phẩm vừa ra lò! Giao ngay cho Trạm Giao Thương nhận Vàng và Năng lượng thưởng nóng nhé!',
                    orders: [{
                        id: kId,
                        done: false,
                        gold: spec.coins || 260,
                        exp: 90,
                        petId: 'character07',
                        stashed: false,
                        slotType: 'hard',
                        isAutoOrder: true,
                        isHappyOrder: true
                    }]
                });
                changed = true;
                break;
            }
        }
    }

    if (changed) {
        SAVE.petOrderGroups = keptAuto.concat(normalGroups);
    }
    return changed;
}
if (typeof window !== 'undefined') {
    window.syncMaxLevelAutoOrders = syncMaxLevelAutoOrders;
}
function applyLiveHybridAdaptations(group, orderNum, board) {
    return group;
}

function generateStartingOrders(playerLevel) {
    var pLv = Math.max(1, parseInt(playerLevel, 10) || 1);
    var currentOrderNum = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.totalOrdersDelivered === 'number')
        ? (SAVE.totalOrdersDelivered + 1)
        : 1;
    var curated = (typeof getCuratedOrderGroup === 'function') ? getCuratedOrderGroup(currentOrderNum, 'character01') : null;
    if (curated && curated.orders) return curated.orders;

    var hist = (typeof SAVE !== 'undefined' && Array.isArray(SAVE.recentOrdersHistory)) ? SAVE.recentOrdersHistory.slice(-15) : [];
    var grp = generatePetOrderGroup('character01', pLv, [], hist, 3);
    return (grp && grp.orders) ? grp.orders : [];
}

// Điều phối NHIỀU NPC đặt nhiệm vụ cùng lúc và nối liền nhau trên bàn chơi:
// - Số lượng nhóm nhiệm vụ đồng thời: 2 đến 3 NPC tùy theo số NPC đã mở khóa (tối đa maxSimultaneousNpcs = 3).
// - Mỗi nhóm nhiệm vụ thuộc về 1 NPC riêng biệt (không trùng NPC trên cùng thanh nhiệm vụ) và chứa từ 1 đến 3 item.
function ensurePetOrderGroups(playerLevel, customBoard) {
    if (typeof SAVE === 'undefined' || !SAVE) return [];
    if (!Array.isArray(SAVE.petOrderGroups)) SAVE.petOrderGroups = [];
    if (!SAVE.npcQuestCursor || typeof SAVE.npcQuestCursor !== 'object') SAVE.npcQuestCursor = {};

    // Dọn dẹp các vật phẩm bị lặp quá 3 lần từ dữ liệu lưu cũ trong kho Đồ Cắm Trại (giữ nguyên các món đang trang bị)
    if (Array.isArray(SAVE.campItems) && SAVE.campItems.length > 0) {
        var equippedUids = {};
        if (SAVE.myCampEquipped && typeof SAVE.myCampEquipped === 'object') {
            Object.keys(SAVE.myCampEquipped).forEach(function (k) {
                var eqVal = SAVE.myCampEquipped[k];
                if (eqVal && typeof eqVal === 'object' && eqVal.uid) {
                    equippedUids[eqVal.uid] = true;
                }
            });
        }
        var seenCounts = {};
        // Ưu tiên giữ lại bản đang trang bị trước
        var sortedCamp = SAVE.campItems.slice().sort(function (a, bIt) {
            var eqA = (a && a.uid && equippedUids[a.uid]) ? 1 : 0;
            var eqB = (bIt && bIt.uid && equippedUids[bIt.uid]) ? 1 : 0;
            return eqB - eqA;
        });
        var allowedUids = {};
        sortedCamp.forEach(function (it) {
            if (!it || !it.id) return;
            var maxAllow = (typeof getMaxAllowedCompletions === 'function') ? getMaxAllowedCompletions(it.id) : 3;
            var curC = seenCounts[it.id] || 0;
            if (curC < maxAllow) {
                seenCounts[it.id] = curC + 1;
                if (it.uid) allowedUids[it.uid] = true;
                else it._keepCamp = true;
            }
        });
        var filteredCamp = SAVE.campItems.filter(function (it) {
            if (!it || !it.id) return false;
            return (it.uid && allowedUids[it.uid]) || it._keepCamp;
        });
        filteredCamp.forEach(function (it) { delete it._keepCamp; });
        if (filteredCamp.length !== SAVE.campItems.length) {
            SAVE.campItems = filteredCamp;
        }
        if (SAVE.itemCompletedCounts && typeof SAVE.itemCompletedCounts === 'object') {
            Object.keys(SAVE.itemCompletedCounts).forEach(function (cid) {
                var maxA = (typeof getMaxAllowedCompletions === 'function') ? getMaxAllowedCompletions(cid) : 3;
                if (SAVE.itemCompletedCounts[cid] > maxA) {
                    SAVE.itemCompletedCounts[cid] = maxA;
                }
            });
        }
    }

    var pLv = Math.max(1, parseInt(playerLevel, 10) || SAVE.playerLevel || 1);
    var b = (customBoard && customBoard.length) ? customBoard : ((typeof boardData !== 'undefined' && boardData && boardData.length) ? boardData : null);
    var activeGens = (typeof getActiveGeneratorsForOrders === 'function') ? getActiveGeneratorsForOrders(b) : ['generator_cooler'];
    var activeLines = [];
    activeGens.forEach(function (gId) {
        (GENERATOR_BRANCH_MAP[gId] || []).forEach(function (ln) {
            if (!isSecondaryBranchUnlockedForGen(gId, ln)) return;
            if (activeLines.indexOf(ln) === -1) activeLines.push(ln);
        });
    });
    if (!activeLines.length) activeLines = ['ban', 'ghe', 'trai'];

    // Phân tách nhánh chính để đảm bảo khe Rất Dễ xả ô nhanh luôn rơi nhanh, không bị kẹt bởi nhánh phụ hiếm
    var dropCfgTier = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.gameplay && GAME_CONFIG.gameplay.generatorDrops)
        ? GAME_CONFIG.gameplay.generatorDrops
        : null;
    var rareMapTier = (dropCfgTier && dropCfgTier.rareSecondaryLines) ? dropCfgTier.rareSecondaryLines : { qua: true, hoa: true, tham: true, cauca: true };
    var activePrimaryLines = activeLines.filter(function (ln) { return !rareMapTier[ln]; });
    if (!activePrimaryLines.length) activePrimaryLines = activeLines.slice();

    var tierCfg = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.multiNpcOrders && GAME_CONFIG.multiNpcOrders.orderTiering)
        ? GAME_CONFIG.multiNpcOrders.orderTiering
        : { enabled: true, easyFlushMaxLevel: 4, maxHardAnchors: 1 };

    function getGroupMaxItemLevel(grp) {
        if (!grp || !Array.isArray(grp.orders)) return 0;
        var mx = 0;
        grp.orders.forEach(function (o) {
            if (!o || !o.id) return;
            var lv = (typeof itemLevel === 'function') ? itemLevel(o.id) : (parseInt(String(o.id).split('_lv')[1], 10) || 1);
            if (lv > mx) mx = lv;
        });
        return mx;
    }

    function buildEasyFlushOrderGroup(chosenPet, nextOrderNum, forbiddenIds) {
        var profile = getNpcProfileConfig(chosenPet);
        var prefPrimary = (Array.isArray(profile.preferredLines) ? profile.preferredLines : []).filter(function (ln) {
            return activePrimaryLines.indexOf(ln) !== -1;
        });
        var pool = prefPrimary.length ? prefPrimary : activePrimaryLines;
        var easyMax = tierCfg.easyFlushMaxLevel || 4;
        var pickCount = (pool.length >= 2 && (nextOrderNum % 2 === 0)) ? 2 : 1;
        var easyItems = [];
        var usedLn = [];
        for (var k = 0; k < pickCount; k++) {
            var ln = pool[(nextOrderNum + k) % pool.length];
            if (usedLn.indexOf(ln) !== -1 && pool.length > 1) {
                ln = pool.find(function (cand) { return usedLn.indexOf(cand) === -1; }) || ln;
            }
            usedLn.push(ln);
            var lnSeqCap = getNextSequentialQuestLevel(ln);
            var maxEasyForLn = Math.min(getItemMaxLevel(ln), easyMax, lnSeqCap);
            var targetLv = Math.max(2, Math.min(maxEasyForLn, (lnSeqCap <= easyMax) ? lnSeqCap : (2 + ((nextOrderNum + k) % Math.max(1, maxEasyForLn - 1)))));
            var candId = ln + '_lv' + targetLv;
            if (Array.isArray(forbiddenIds) && forbiddenIds.indexOf(candId) !== -1) {
                // Chỉ lùi xuống cấp thấp hơn đã mở (tuyệt đối không nhảy vượt lnSeqCap)
                var foundAlt = null;
                for (var altLv = maxEasyForLn; altLv >= 2; altLv--) {
                    var tryId = ln + '_lv' + altLv;
                    if (forbiddenIds.indexOf(tryId) === -1 && easyItems.indexOf(tryId) === -1) {
                        foundAlt = tryId;
                        break;
                    }
                }
                if (!foundAlt) continue;
                candId = foundAlt;
            }
            easyItems.push(candId);
        }
        if (easyItems.length === 0) {
            var fbEasyLn = pool[0] || activePrimaryLines[0] || 'ban';
            easyItems.push(fbEasyLn + '_lv' + Math.min(getItemMaxLevel(fbEasyLn), easyMax, getNextSequentialQuestLevel(fbEasyLn)));
        }
        var easyOrders = easyItems.map(function (itemId) {
            return {
                id: itemId,
                done: false,
                gold: (typeof orderReward === 'function') ? orderReward(itemId) : 20,
                exp: (typeof orderExp === 'function') ? orderExp(itemId) : 15,
                petId: chosenPet,
                stashed: false,
                slotType: 'easy',
                isDynamic: true
            };
        });
        return {
            petId: chosenPet,
            orderNum: nextOrderNum,
            questId: 'easy_flush_' + chosenPet + '_' + nextOrderNum + '_' + Date.now(),
            questTitle: 'Đơn Nhanh · ' + profile.name,
            orderTier: 'easy_flush',
            isEasyFlushOrder: true,
            isHybrid: true,
            contextDialogue: REST_ORDER_DIALOGUES[nextOrderNum % REST_ORDER_DIALOGUES.length],
            orders: easyOrders
        };
    }

    var unlockedNpcs = getUnlockedNpcIdsForOrders(pLv, b);
    var cfgMaxSimultaneous = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.multiNpcOrders && typeof GAME_CONFIG.multiNpcOrders.maxSimultaneousNpcs === 'number')
        ? GAME_CONFIG.multiNpcOrders.maxSimultaneousNpcs
        : 4;
    var targetSimultaneous = Math.max(1, Math.min(cfgMaxSimultaneous, unlockedNpcs.length));

    if (!SAVE.activePet || ALL_NPC_ORDER_ROSTER.indexOf(SAVE.activePet) === -1) {
        SAVE.activePet = unlockedNpcs[0] || 'character01';
    }

    // Tách riêng các Đơn Tự Động (Auto-Order) để không chiếm suất của 2-3 NPC cốt truyện
    var activeAutoGroups = SAVE.petOrderGroups.filter(function (g) { return g && g.isAutoOrder; });
    SAVE.petOrderGroups = SAVE.petOrderGroups.filter(function (g) { return g && !g.isAutoOrder; });

    if (SAVE.petOrderGroups.length > targetSimultaneous) {
        SAVE.petOrderGroups = SAVE.petOrderGroups.slice(0, targetSimultaneous);
    }

    var existingIds = [];
    var usedNpcIds = [];
    var currentOrderNum = (SAVE.totalOrdersDelivered || 0) + 1;

    // 0. Tutorial cứng Level 1 (Bước 1..4): Chỉ hiện đúng 1 nhân vật giao đơn đầu tiên (Golden -> ban_lv3)
    if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.isLv1HardTutorialActive === 'function' && ONBOARDING.isLv1HardTutorialActive()) {
        var tutItem = 'ban_lv3';
        var existingTut = SAVE.petOrderGroups.find(function (g) { return g && g.isTutorialFirstOrder; });
        if (existingTut) {
            SAVE.petOrderGroups = [existingTut];
        } else {
            var tutGold = Math.max(25, (typeof orderReward === 'function') ? orderReward(tutItem) : 25);
            var tutExp = (typeof orderExp === 'function') ? orderExp(tutItem) : 60;
            SAVE.petOrderGroups = [{
                petId: 'character01',
                questId: 'ftue_lv1_first_order',
                questTitle: 'Khởi đầu khu trại',
                isTutorialFirstOrder: true,
                hasHoneyTicket: false,
                orderTier: 'easy_flush',
                isEasyFlushOrder: true,
                contextDialogue: 'Chào bạn! Ghép chiếc Bàn Trà Dã Ngoại đầu tiên để bắt đầu dựng trại nhé!',
                orders: [{
                    id: tutItem,
                    petId: 'character01',
                    slotType: 'easy_flush',
                    gold: tutGold,
                    exp: tutExp,
                    done: false,
                    stashed: false,
                    isDynamic: true
                }]
            }];
            if (typeof saveGame === 'function') saveGame();
        }
        return SAVE.petOrderGroups;
    }

    // 1. Giữ CỐ ĐỊNH 100% các nhóm đơn của từng NPC đang hiển thị trên khay (loại bỏ đơn cũ trước khi nâng cấp lên kịch bản 6 NPC)
    SAVE.petOrderGroups = SAVE.petOrderGroups.map(function (g, gIdx) {
        if (!g || !Array.isArray(g.orders) || g.orders.length === 0) return null;
        if (!g.questId && !g.isCleanupGroup && !g.isNewGenIntroGroup && !g.isTutorialFirstOrder) return null;

        // Giới hạn mỗi nhiệm vụ của NPC từ 1 đến 3 item
        if (g.orders.length > 3) {
            g.orders = g.orders.slice(0, 3);
        }

        var gPetId = (g.petId && ALL_NPC_ORDER_ROSTER.indexOf(g.petId) !== -1) ? g.petId : (unlockedNpcs[gIdx % unlockedNpcs.length] || 'character01');
        // Nếu bị trùng NPC với khay phía trước, chuyển sang NPC chưa có khay
        if (usedNpcIds.indexOf(gPetId) !== -1) {
            var altNpc = unlockedNpcs.find(function (id) { return usedNpcIds.indexOf(id) === -1; });
            if (altNpc) gPetId = altNpc;
        }
        usedNpcIds.push(gPetId);
        g.petId = gPetId;

        var profile = getNpcProfileConfig(gPetId);
        if (!g.questTitle) {
            g.questTitle = profile.campZone || (profile.chapter + ' · ' + profile.name);
        }

        var groupUsedLines = [];
        var groupProgCap = Math.max(4, getProgressCapForOrder(currentOrderNum + gIdx, pLv) + 1);
        g.orders.forEach(function (o) {
            if (o) {
                o.petId = gPetId;
                o.isDynamic = true;
                if (o.stashed && !o.stashedVerified) {
                    o.stashed = false;
                }
                // Nếu món đang trên khay thuộc nhánh cũ đã gỡ, không hợp lệ, bị trùng, đã chạm trần hoàn thành,
                // HOẶC đang nhảy cóc vượt quá cấp tuần tự kế tiếp (chưa hoàn thành cấp nhỏ hơn) -> tự động sửa về đúng cấp tuần tự!
                var rawLn = (typeof itemLine === 'function') ? itemLine(o.id) : String(o.id || '').split('_lv')[0];
                var rawLv = (typeof itemLevel === 'function') ? itemLevel(o.id) : (parseInt(String(o.id || '').split('_lv')[1], 10) || 2);
                var isInvalidItem = !o.id || (typeof ITEMS !== 'undefined' && ITEMS && !ITEMS[o.id]) || activeLines.indexOf(rawLn) === -1;
                var isOutOfSeq = !o.done && !g.isTutorialFirstOrder && !isInvalidItem && (rawLv > getNextSequentialQuestLevel(rawLn));
                var completedAlready = (typeof getCampItemCompletedCount === 'function') ? getCampItemCompletedCount(o.id) : 0;
                var maxAllowForItem = (typeof getMaxAllowedCompletions === 'function') ? getMaxAllowedCompletions(o.id) : 3;
                if (isInvalidItem || isOutOfSeq || existingIds.indexOf(o.id) !== -1 || completedAlready >= maxAllowForItem) {
                    var seedId = isInvalidItem ? ((profile.preferredLines && profile.preferredLines[0] ? profile.preferredLines[0] : 'qua') + '_lv' + (parseInt(String(o.id || '').split('_lv')[1], 10) || 2)) : o.id;
                    var replacedId = adaptItemToActiveBranches(seedId, activeLines, profile.preferredLines, groupUsedLines, groupProgCap, existingIds);
                    o.id = replacedId;
                    o.gold = (typeof orderReward === 'function') ? orderReward(replacedId) : o.gold;
                    o.exp = (typeof orderExp === 'function') ? orderExp(replacedId) : o.exp;
                }
                var oLn = (typeof itemLine === 'function') ? itemLine(o.id) : String(o.id).split('_lv')[0];
                if (groupUsedLines.indexOf(oLn) === -1) groupUsedLines.push(oLn);
                if (o.id) existingIds.push(o.id);
            }
        });

        var targetOrderNum = currentOrderNum + gIdx;
        var curIds = g.orders.map(function (o) { return o && o.id; }).filter(Boolean);
        if (curIds.length > 0 && !g.contextDialogue) {
            g.contextDialogue = getDynamicOrderContextDialogue(curIds, targetOrderNum, b, gPetId);
        }

        if (g.hasHoneyTicket === undefined) {
            g.hasHoneyTicket = (pLv >= 4 && !g.isAutoOrder);
        }

        return g;
    }).filter(Boolean);

    // 2. Bổ sung thêm các NPC còn thiếu để các nhiệm vụ của các NPC xuất hiện cùng lúc và nối liền nhau trên bàn chơi
    var hasNewGroupGenerated = false;
    while (SAVE.petOrderGroups.length < targetSimultaneous) {
        // Chọn NPC tiếp theo chưa có đơn trên bàn chơi (ưu tiên NPC có tiến trình nhiệm vụ cốt truyện thấp hơn hoặc theo thứ tự Chương)
        var availableNpcs = unlockedNpcs.filter(function (npcId) {
            return usedNpcIds.indexOf(npcId) === -1;
        });
        if (availableNpcs.length === 0) {
            availableNpcs = unlockedNpcs.slice();
        }

        availableNpcs.sort(function (npcA, npcB) {
            var curA = (SAVE.npcQuestCursor && typeof SAVE.npcQuestCursor[npcA] === 'number') ? SAVE.npcQuestCursor[npcA] : 0;
            var curB = (SAVE.npcQuestCursor && typeof SAVE.npcQuestCursor[npcB] === 'number') ? SAVE.npcQuestCursor[npcB] : 0;
            if (curA !== curB) return curA - curB;
            return unlockedNpcs.indexOf(npcA) - unlockedNpcs.indexOf(npcB);
        });

        var chosenPet = availableNpcs[0] || 'character01';
        usedNpcIds.push(chosenPet);

        var nextOrderNum = currentOrderNum + SAVE.petOrderGroups.length;
        var nextGroup = null;

        // PHÂN TẦNG ĐỘ KHÓ 4 KHE CHUẨN TRAVEL TOWN:
        // 1. Luôn đảm bảo có ít nhất 1 khe Rất Dễ xả ô nhanh (Lv.2-4) khi có >= 2 khe đang mở
        var easyMaxLv = (tierCfg && tierCfg.easyFlushMaxLevel) ? tierCfg.easyFlushMaxLevel : 4;
        var hasEasyFlush = SAVE.petOrderGroups.some(function (g) {
            return g && (g.isEasyFlushOrder || (getGroupMaxItemLevel(g) <= easyMaxLv && g.orders && g.orders.length <= 2));
        });
        var isLastSlotNeeded = (SAVE.petOrderGroups.length === targetSimultaneous - 1);
        var hasPendingNewGenIntro = !!(SAVE.newGenTransition && SAVE.newGenTransition.newGenId);

        if (tierCfg && tierCfg.enabled !== false && targetSimultaneous >= 2 && !hasEasyFlush && isLastSlotNeeded && !hasPendingNewGenIntro) {
            nextGroup = buildEasyFlushOrderGroup(chosenPet, nextOrderNum, existingIds);
        } else {
            nextGroup = getCuratedOrderGroup(nextOrderNum, chosenPet, b, existingIds);
        }

        // 2. Khóa trần tối đa 1 khe Khó (Lv.8+) cùng lúc chống đóng băng hàng đợi
        if (nextGroup && tierCfg && tierCfg.enabled !== false && !nextGroup.isNewGenIntroGroup && !nextGroup.isEasyFlushOrder) {
            var maxHardAllowed = (typeof tierCfg.maxHardAnchors === 'number') ? tierCfg.maxHardAnchors : 1;
            var currentHardCount = SAVE.petOrderGroups.filter(function (g) { return getGroupMaxItemLevel(g) >= 8; }).length;
            if (currentHardCount >= maxHardAllowed && getGroupMaxItemLevel(nextGroup) >= 8 && Array.isArray(nextGroup.orders)) {
                nextGroup.orders.forEach(function (o) {
                    if (!o || !o.id) return;
                    var oLv = (typeof itemLevel === 'function') ? itemLevel(o.id) : (parseInt(String(o.id).split('_lv')[1], 10) || 1);
                    if (oLv >= 8) {
                        var oLn = (typeof itemLine === 'function') ? itemLine(o.id) : String(o.id).split('_lv')[0];
                        var tonedLv = Math.min(getItemMaxLevel(oLn), getNextSequentialQuestLevel(oLn), 5 + (nextOrderNum % 2));
                        var tonedId = oLn + '_lv' + tonedLv;
                        if (existingIds.indexOf(tonedId) === -1) {
                            o.id = tonedId;
                            o.slotType = 'medium';
                            o.gold = (typeof orderReward === 'function') ? orderReward(tonedId) : o.gold;
                            o.exp = (typeof orderExp === 'function') ? orderExp(tonedId) : o.exp;
                        }
                    }
                });
                nextGroup.orderTier = 'medium';
            }
        }

        if (!nextGroup || !Array.isArray(nextGroup.orders) || nextGroup.orders.length === 0) {
            var fbProfile = getNpcProfileConfig(chosenPet);
            var fbLines = (activeLines && activeLines.length >= 2) ? activeLines.slice(0, 2) : ['ban', 'trai'];
            var fbOrders = fbLines.map(function (ln, sIdx) {
                var it = computeDynamicOrderItemForBranch(ln, null, null, sIdx, nextOrderNum);
                return {
                    id: it,
                    done: false,
                    gold: (typeof orderReward === 'function') ? orderReward(it) : 50,
                    exp: (typeof orderExp === 'function') ? orderExp(it) : 15,
                    petId: chosenPet,
                    stashed: false,
                    slotType: (sIdx === 0) ? 'hard' : 'medium',
                    isDynamic: true
                };
            });
            nextGroup = {
                petId: chosenPet,
                orderNum: nextOrderNum,
                questTitle: fbProfile.campZone || ('Nhiệm vụ ' + fbProfile.name),
                isHybrid: true,
                contextDialogue: getDynamicOrderContextDialogue(fbOrders.map(function (o) { return o.id; }), nextOrderNum, b, chosenPet),
                orders: fbOrders
            };
        }

        if (nextGroup && Array.isArray(nextGroup.orders) && nextGroup.orders.length > 0) {
            if (nextGroup.orders.length > 3) {
                nextGroup.orders = nextGroup.orders.slice(0, 3);
            }
            nextGroup.hasHoneyTicket = (pLv >= 4 && !nextGroup.isAutoOrder);
            SAVE.petOrderGroups.push(nextGroup);
            nextGroup.orders.forEach(function (o) { if (o && o.id) existingIds.push(o.id); });
            hasNewGroupGenerated = true;
        } else {
            break;
        }
    }

    if (activeAutoGroups.length > 0) {
        SAVE.petOrderGroups = activeAutoGroups.concat(SAVE.petOrderGroups);
    }
    syncMaxLevelAutoOrders(b);

    if (hasNewGroupGenerated && typeof saveGame === 'function') {
        saveGame(true);
    }

    return SAVE.petOrderGroups;
}

// Phá vỡ khối đá viền gần tâm nhất để mở rộng bàn cờ khi người chơi thăng cấp
function unlockNextOrganicRock(board) {
    if (!board || !board.length) return -1;
    var candidates = [];
    for (var i = 0; i < TOTAL_CELLS; i++) {
        var c = board[i];
        if (c && c.isRock) {
            // Kiểm tra có ít nhất 1 ô láng giềng đã mở (không phải đá)
            var r = Math.floor(i / COLS), col = i % COLS;
            var nbs = [];
            if (r > 0) nbs.push(i - COLS);
            if (r < ROWS - 1) nbs.push(i + COLS);
            if (col > 0) nbs.push(i - 1);
            if (col < COLS - 1) nbs.push(i + 1);
            
            var hasOpenNeighbor = nbs.some(function (nIdx) {
                return board[nIdx] && !board[nIdx].isRock;
            });
            if (hasOpenNeighbor) {
                var dist = Math.abs(r - 4) + Math.abs(col - 3);
                candidates.push({ idx: i, dist: dist });
            }
        }
    }
    if (!candidates.length) return -1;
    candidates.sort(function (a, b) { return a.dist - b.dist; });
    var minDist = candidates[0].dist;
    var bests = candidates.filter(function (cand) { return cand.dist === minDist; });
    var chosen = bests[Math.floor(Math.random() * bests.length)].idx;
    
    // Mở khóa ô đá thành ô trống
    board[chosen] = makeEmptyCell();
    return chosen;
}

// Sinh nguồn phát mới lên bàn cờ khi mở khóa ở các cột mốc Level (Lv.5 Ba Lô, Lv.10 Thùng Bếp)
function spawnNewGeneratorOnBoard(genId, board) {
    if (!board || !board.length) return -1;
    var empties = getEmptyIndexes(board);
    if (empties.length > 0) {
        empties.sort(function (a, b) {
            var ra = Math.floor(a / COLS), ca = a % COLS;
            var rb = Math.floor(b / COLS), cb = b % COLS;
            return (Math.abs(ra - 4) + Math.abs(ca - 3)) - (Math.abs(rb - 4) + Math.abs(cb - 3));
        });
        var targetCell = empties[0];
        board[targetCell] = { id: genId, isRock: false, isLocked: false };
        return targetCell;
    }
    return -1;
}

// ==========================================
// CƠ CHẾ KHÁM PHÁ LỚP ĐÁ & MẠNG NHỆN (ROCK LAYERS & DYNAMIC EXPANSION)
// - Vật phẩm ẩn dưới đá có cấp tăng dần theo từng tầng đá từ trong ra ngoài (cứ 1 lớp tăng 1 cấp).
// - Các vật phẩm tăng cấp bất ngờ (Surprise items) ẩn rải rác dưới đá mang lại cảm giác hứng khởi.
// - Người chơi ghép phá ô nhện thì các ô đá liền kề (4 hướng) sẽ tự động nứt vỡ thành ô nhện mới.
// ==========================================

// Tính khoảng cách tầng cố định (BFS Layer) từ vùng mở/nhện ban đầu ra các lớp đá phía ngoài:
// - Tầng 1: Vòng đá sát vùng nhện trung tâm
// - Tầng 2: Vòng đá trung gian
// - Tầng 3: Vòng đá rìa ngoài (Hàng 0, Hàng 7 và viền cột 0/6)
// - Tầng 4: Các góc xa nhất và toàn bộ Hàng 8 dưới đáy bàn cờ
function computeRockLayers(board) {
    var dist = new Array(TOTAL_CELLS).fill(-1);
    var queue = [];
    var cfgRocks = (typeof GAME_CONFIG !== 'undefined' && GAME_CONFIG.initialBoard && Array.isArray(GAME_CONFIG.initialBoard.rocks))
        ? new Set(GAME_CONFIG.initialBoard.rocks)
        : null;

    for (var i = 0; i < TOTAL_CELLS; i++) {
        var isInitialCenterOrWeb = cfgRocks ? !cfgRocks.has(i) : (!board || !board[i] || !board[i].isRock);
        if (isInitialCenterOrWeb) {
            dist[i] = 0;
            queue.push(i);
        }
    }
    while (queue.length > 0) {
        var u = queue.shift();
        getOrthogonalNeighbors(u).forEach(function (v) {
            if (dist[v] === -1) {
                dist[v] = dist[u] + 1;
                queue.push(v);
            }
        });
    }

    // Đảm bảo toàn bộ viền ngoài của bàn cờ 7x9 luôn thuộc Tầng 3 và Tầng 4 để người chơi không thể mở thông ra sát mép sớm
    for (var idx = 0; idx < TOTAL_CELLS; idx++) {
        if (dist[idx] <= 0) continue;
        var r = Math.floor(idx / COLS);
        var c = idx % COLS;
        if (r === 8 || ((r === 0 || r === 7) && (c === 0 || c === 6))) {
            dist[idx] = Math.max(dist[idx], 4);
        } else if (r === 0 || r === 7 || ((c === 0 || c === 6) && (r <= 2 || r >= 5))) {
            dist[idx] = Math.max(dist[idx], 3);
        }
    }
    return dist;
}

// Đảm bảo chỉ có Xe Kéo ('generator_cooler') luôn hiện diện trên bàn cờ từ đầu:
// - Ba Lô ('generator_backpack') và Thùng Đồ ('generator_crate') KHÔNG tự động đặt lên bàn cờ hay giấu dưới đá nữa.
// - Khi người chơi đạt Level 4 (Ba Lô) và Level 7 (Thùng Đồ), máy phát sẽ hiện ở icon bên trái chú chó để người chơi tự kéo vào bàn!
function ensureAllGeneratorsOnBoard(board, orders) {
    if (!board || !board.length) return;

    // 1. Dọn sạch mọi ô đá cũ từng giấu máy phát ở phiên bản trước (biến thành ô đá thường)
    //    Đồng thời giữ nguyên các máy phát mà người chơi đã tự kéo vào bàn cờ ở trạng thái mở khóa.
    var hasCooler = false;
    for (var i = 0; i < board.length; i++) {
        var c = board[i];
        if (!c || !c.id || !GENERATORS[c.id]) continue;
        if (c.isRock || c.isLocked) {
            if (c.id === 'generator_cooler') {
                c.isRock = false;
                c.isLocked = false;
                c.isGeneratorRock = false;
                hasCooler = true;
            } else {
                // Xóa máy phát ẩn dưới đá để không tự lộ trên bàn cờ
                board[i] = { id: null, isRock: true, isLocked: false };
            }
        } else {
            c.isGeneratorRock = false;
            if (c.id === 'generator_cooler') hasCooler = true;
        }
    }

    // 2. Nếu vì lý do nào đó Xe Kéo ('generator_cooler') bị thiếu trên bàn cờ, đặt lại vào ô 24 (hoặc ô trống gần nhất)
    if (!hasCooler) {
        var targetCell = 24;
        if (board[targetCell] && board[targetCell].id && GENERATORS[board[targetCell].id]) {
            var empties = getEmptyIndexes(board);
            targetCell = empties.length > 0 ? empties[0] : 24;
        } else if (board[targetCell] && board[targetCell].id && !board[targetCell].isRock && !board[targetCell].isLocked) {
            var empties2 = getEmptyIndexes(board);
            if (empties2.length > 0 && empties2[0] !== targetCell) {
                board[empties2[0]] = board[targetCell];
            }
        }
        board[targetCell] = {
            id: 'generator_cooler',
            isRock: false,
            isLocked: false,
            isGeneratorRock: false
        };
    }

    // 3. Đồng bộ lại các đơn hàng đang hiển thị: nếu có đơn hàng nào yêu cầu nhánh của máy phát CHƯA ĐẶT TRÊN BÀN,
    //    tự động chuyển món đó sang nhánh thuộc máy phát đang có trên bàn cờ để người chơi không bao giờ bị kẹt!
    var activeGens = getActiveGeneratorsForOrders(board);
    var activeLines = [];
    activeGens.forEach(function (gId) {
        (GENERATOR_BRANCH_MAP[gId] || []).forEach(function (ln) {
            if (activeLines.indexOf(ln) === -1) activeLines.push(ln);
        });
    });
    if (!activeLines.length) activeLines = ['ban', 'ghe', 'trai'];

    if (typeof SAVE !== 'undefined' && SAVE && Array.isArray(SAVE.petOrderGroups)) {
        SAVE.petOrderGroups.forEach(function (g) {
            if (g && Array.isArray(g.orders)) {
                g.orders.forEach(function (o, sIdx) {
                    if (o && o.id && !o.stashed) {
                        var reqGen = getGeneratorForLine(itemLine(o.id));
                        if (activeGens.indexOf(reqGen) === -1) {
                            var newLn = activeLines[sIdx % activeLines.length];
                            var newId = newLn + '_lv' + itemLv(o.id);
                            o.id = newId;
                            if (typeof orderReward === 'function') o.gold = orderReward(newId);
                            if (typeof orderExp === 'function') o.exp = orderExp(newId);
                        }
                    }
                });
            }
        });
    }
}

// Phân bổ vật phẩm ẩn dưới các lớp đá:
// - Tầng đá 1 & 2 (vòng trong): Chỉ sinh các nhánh thuộc máy phát ĐANG ĐẶT TRÊN BÀN CHƠI (chia đều 1/3 : 1/3 : 1/3), cấp Lv.2 -> Lv.4
//   để người chơi mở rộng vùng trung tâm vừa đủ.
// - Tầng đá 3 & 4 (vòng ngoài & rìa bàn cờ): Trộn đều TẤT CẢ 9 NHÁNH của cả 3 máy phát (Xe Kéo + Ba Lô + Thùng Đồ) theo tỷ lệ bằng nhau (1/9 mỗi nhánh),
//   kèm cấp độ cao (Lv.4 -> Lv.7) để chặn việc người chơi phá mở rộng toàn bộ bàn cờ quá sớm khi chưa mở khóa đủ máy phát!
function populateRockHiddenItems(board, forceReassign) {
    if (!board || !board.length) return;
    var activeGens = (typeof getActiveGeneratorsForOrders === 'function')
        ? getActiveGeneratorsForOrders(board)
        : ['generator_cooler'];

    var activeLines = [];
    activeGens.forEach(function (gId) {
        var branches = GENERATOR_BRANCH_MAP[gId] || [];
        branches.forEach(function (ln) {
            if (activeLines.indexOf(ln) === -1) activeLines.push(ln);
        });
    });
    if (!activeLines.length) activeLines = ['ban', 'ghe', 'trai'];

    // Danh sách đầy đủ 13 nhánh của cả 5 máy phát (dùng cho Tầng đá 3 và Tầng đá 4)
    var allNineLines = ['ban', 'ghe', 'trai', 'an', 'qua', 'cafe', 'congcu', 'antoan', 'tham', 'bep', 'hoa', 'thucung', 'cauca'];

    var dist = computeRockLayers(board);

    // Thu thập các ô đá chưa có vật phẩm ẩn (hoặc khi khởi tạo bàn cờ mới)
    var innerRocks = []; // Tầng 1 & 2
    var outerRocks = []; // Tầng 3 & 4+
    var innerLineCounts = {};
    var outerLineCounts = {};
    activeLines.forEach(function (l) { innerLineCounts[l] = 0; });
    allNineLines.forEach(function (l) { outerLineCounts[l] = 0; });

    for (var i = 0; i < TOTAL_CELLS; i++) {
        var c = board[i];
        if (!c || !c.isRock) continue;
        var layer = Math.max(1, dist[i] || 1);

        // Nếu ô đá đã được gán vật phẩm ẩn hợp lệ trước đó và không ép tạo lại -> giữ nguyên để không làm xáo trộn tầng đá!
        if (!forceReassign && c.id && !GENERATORS[c.id] && c.rockLayer) {
            var existingLn = itemLine(c.id);
            if (layer <= 2) {
                if (innerLineCounts[existingLn] != null) innerLineCounts[existingLn]++;
            } else {
                if (outerLineCounts[existingLn] != null) outerLineCounts[existingLn]++;
            }
            continue;
        }

        if (layer <= 2) {
            innerRocks.push({ idx: i, layer: layer });
        } else {
            outerRocks.push({ idx: i, layer: layer });
        }
    }

    innerRocks.sort(function (a, b) { return (a.layer - b.layer) || (a.idx - b.idx); });
    outerRocks.sort(function (a, b) { return (a.layer - b.layer) || (a.idx - b.idx); });

    // 1. Gán vật phẩm cho Tầng đá 1 & 2 (chia đều giữa các nhánh của máy phát đang có trên bàn)
    innerRocks.forEach(function (item, k) {
        var idx = item.idx;
        var d = item.layer;
        var minCount = Math.min.apply(null, activeLines.map(function (l) { return innerLineCounts[l]; }));
        var candidateLines = activeLines.filter(function (l) { return innerLineCounts[l] === minCount; });
        var chosenLine = candidateLines[(k * 3 + d) % candidateLines.length];
        innerLineCounts[chosenLine]++;

        var baseLv = (d === 1) ? (2 + (k % 2)) : (3 + (k % 2)); // Tầng 1: Lv.2-3 | Tầng 2: Lv.3-4
        var isSurprise = (d === 2) && (((idx * 37 + d * 13) % 100) < 15);
        var itemLevel = isSurprise ? Math.min(5, baseLv + 1) : baseLv;
        var reqUnlockLv = getRockUnlockLevel(idx, board[idx]);

        board[idx] = {
            id: chosenLine + '_lv' + itemLevel,
            isRock: true,
            isLocked: false,
            isSurprise: isSurprise,
            rockVariant: getRockCellVariant(idx),
            rockLayer: d,
            rockUnlockLevel: reqUnlockLv
        };
    });

    // 2. Gán vật phẩm cho Tầng đá 3 & 4 (trộn đều cả 9 nhánh của 3 máy phát theo tỷ lệ bằng nhau 1/9 mỗi nhánh)
    outerRocks.forEach(function (item, k) {
        var idx = item.idx;
        var d = item.layer;
        var minCount = Math.min.apply(null, allNineLines.map(function (l) { return outerLineCounts[l]; }));
        var candidateLines = allNineLines.filter(function (l) { return outerLineCounts[l] === minCount; });
        var chosenLine = candidateLines[(k * 5 + d) % candidateLines.length];
        outerLineCounts[chosenLine]++;

        // Tầng 3: Lv.4 - Lv.5 (Ô bất ngờ Lv.6) | Tầng 4+: Lv.6 - Lv.7
        var baseLv = (d === 3) ? (4 + (k % 2)) : (6 + (k % 2));
        var isSurprise = (((idx * 37 + d * 13) % 100) < 15);
        var itemLevel = isSurprise ? Math.min(7, baseLv + 1) : baseLv;
        var reqUnlockLv2 = getRockUnlockLevel(idx, board[idx]);

        board[idx] = {
            id: chosenLine + '_lv' + itemLevel,
            isRock: true,
            isLocked: false,
            isSurprise: isSurprise,
            rockVariant: getRockCellVariant(idx),
            rockLayer: d,
            rockUnlockLevel: reqUnlockLv2
        };
    });
}

// Khi người chơi ghép mở ô nhện, các ô đá liền kề (4 hướng) tự động nứt vỡ thành ô mạng nhện mới.
// Lưu ý: Các ô đá có biểu tượng khóa (board_cell_rock_lock.png) mà người chơi chưa đủ Level sẽ KHÔNG bị mạng nhện phá!
function revealAdjacentRocksAsWebs(board, brokenWebIndices) {
    if (!Array.isArray(brokenWebIndices) || !brokenWebIndices.length) return [];
    populateRockHiddenItems(board);
    var pLv = (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : 1;
    var revealed = [];

    brokenWebIndices.forEach(function (wIdx) {
        getOrthogonalNeighbors(wIdx).forEach(function (nIdx) {
            var c = board[nIdx];
            if (c && c.isRock) {
                // Nếu ô đá đang bị khóa theo Level và người chơi chưa đạt đủ Level -> mạng nhện không phá được!
                if (isRockCellLockedByLevel(nIdx, c, pLv)) {
                    return;
                }
                c.rockUnlockLevel = 0;
                c.isRock = false;
                c.isLocked = true;
                if (revealed.indexOf(nIdx) === -1) {
                    revealed.push(nIdx);
                }
            }
        });
    });
    return revealed;
}

// Kiểm tra và mở khóa các ô đá khóa (board_cell_rock_lock.png) khi người chơi thăng cấp đạt mốc (Lv.3, 5, 7, 11, 15, 18):
// - Gỡ bỏ ổ khóa trên các ô đá có rockUnlockLevel <= playerLv.
// - Nếu ô đá vừa mở khóa đang nằm sát cạnh một ô trống/mở sẵn (ví dụ ô 22, 26, 33 cạnh vùng tâm),
//   tự động nứt thành mạng nhện ngay để người chơi có thể ghép mở tiếp!
function checkAndUnlockRocksByPlayerLevel(board, playerLv) {
    if (!board || !board.length) return [];
    populateRockHiddenItems(board);
    var pLv = (typeof playerLv === 'number' && playerLv > 0)
        ? playerLv
        : ((typeof SAVE !== 'undefined' && SAVE && typeof SAVE.playerLevel === 'number') ? SAVE.playerLevel : 1);

    var unlockedIndices = [];
    for (var i = 0; i < TOTAL_CELLS; i++) {
        var c = board[i];
        if (!c || !c.isRock) continue;
        var reqLv = getRockUnlockLevel(i, c);
        if (reqLv > 0 && pLv >= reqLv) {
            c.rockUnlockLevel = 0;
            // Kiểm tra xem ô đá vừa mở khóa có nằm sát cạnh ô đã mở (không phải đá, không phải nhện) không
            var touchesOpenCell = getOrthogonalNeighbors(i).some(function (nIdx) {
                var nb = board[nIdx];
                return nb && !nb.isRock && !nb.isLocked;
            });
            if (touchesOpenCell) {
                c.isRock = false;
                c.isLocked = true;
            }
            unlockedIndices.push(i);
        }
    }
    return unlockedIndices;
}

if (typeof window !== 'undefined') {
    window.itemLine = itemLine;
    window.itemLv = itemLv;
    window.itemLevel = itemLevel;
    window.GENERATORS = GENERATORS;
    window.spawnItem = spawnItem;
    window.resetGeneratorPity = resetGeneratorPity;
    window.getProgressCap = getProgressCap;
    window.getProgressCapForOrder = getProgressCapForOrder;
    window.getMaxSensibleLevelForPlayer = getMaxSensibleLevelForPlayer;
    window.computeRockLayers = computeRockLayers;
    window.populateRockHiddenItems = populateRockHiddenItems;
    window.revealAdjacentRocksAsWebs = revealAdjacentRocksAsWebs;
    window.getRockUnlockLevel = getRockUnlockLevel;
    window.isRockCellLockedByLevel = isRockCellLockedByLevel;
    window.checkAndUnlockRocksByPlayerLevel = checkAndUnlockRocksByPlayerLevel;
    window.ensureAllGeneratorsOnBoard = ensureAllGeneratorsOnBoard;
    window.getActiveGeneratorsForOrders = getActiveGeneratorsForOrders;
    window.getPendingDockGenerators = getPendingDockGenerators;
    window.checkAndUnlockGeneratorsByMilestone = checkAndUnlockGeneratorsByMilestone;
    window.GENERATOR_BRANCH_MAP = GENERATOR_BRANCH_MAP;
    window.getGeneratorForLine = getGeneratorForLine;
    window.getMaxDiscoveredLevelForLine = getMaxDiscoveredLevelForLine;
    window.scanBoardForDynamicOrders = scanBoardForDynamicOrders;
    window.getBoardBranchStats = getBoardBranchStats;
    window.getLastOrderedLevelForLine = getLastOrderedLevelForLine;
    window.computeDynamicOrderItemForBranch = computeDynamicOrderItemForBranch;
    window.getOrderSlotCount = getOrderSlotCount;
    window.generateDynamicOrderItems = generateDynamicOrderItems;
    window.generateDynamic3SlotOrderItems = generateDynamic3SlotOrderItems;
    window.pickDynamicSlot1Item = pickDynamicSlot1Item;
    window.pickDynamicSlot2Item = pickDynamicSlot2Item;
    window.pickDynamicSlot3Item = pickDynamicSlot3Item;
    window.pickBacklogSlot2Item = pickBacklogSlot2Item;
    window.pickBoardExcessSlot3Item = pickBoardExcessSlot3Item;
    window.pickCrowdedBranchSlot3Item = pickCrowdedBranchSlot3Item;
    window.applyLiveHybridAdaptations = applyLiveHybridAdaptations;
    window.ROCK_CELL_VARIANTS_MAP = ROCK_CELL_VARIANTS_MAP;
    window.getRockCellVariant = getRockCellVariant;
    window.getCuratedOrderGroup = getCuratedOrderGroup;
    window.generatePetOrderGroup = generatePetOrderGroup;
    window.ensurePetOrderGroups = ensurePetOrderGroups;
    window.getNpcProfileConfig = getNpcProfileConfig;
    window.getUnlockedNpcIdsForOrders = getUnlockedNpcIdsForOrders;
}

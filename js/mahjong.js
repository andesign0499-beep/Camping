// =============================================================================
// CAMPING MAHJONG — CORE GAMEPLAY ENGINE (6 CHƯƠNG × CẮM TRẠI × DAILY CHALLENGE)
// Thay thế hoàn toàn Merge 2 bằng Mahjong Solitaire xếp tầng 2.5D đồ cắm trại:
// - 100% ảnh vẽ tay Nano Banana (tile_normal, tile_selected, tile_gold, icons)
// - Thuật toán xếp ngược 100% luôn có lời giải (Reverse-Peeling Solvable Gen)
// - Kết nối liền mạch với Trại Của Tôi, Cẩm Nang 132 món, Mật Ong, Điểm Danh 7 Ngày
// =============================================================================

(function () {
    'use strict';

    // -------------------------------------------------------------------------
    // 1. 32 ICON VẬT PHẨM CẮM TRẠI TƯƠNG PHẢN CAO (KHÔNG BAO GIỜ NHẦM LẪN)
    // -------------------------------------------------------------------------
    var TILE_POOL = [
        // Bộ Chương 1 (Lều, Bàn, Ghế, Bếp, Đồ ăn cơ bản)
        { id: 'trai_lv4',    name: 'Lều Vòm',      src: 'assets/images_webp/items/trai_lv4.webp' },
        { id: 'ban_lv4',     name: 'Bàn Thổ Cẩm',  src: 'assets/images_webp/items/ban_lv4.webp' },
        { id: 'ghe_lv5',     name: 'Ghế Thổ Cẩm',  src: 'assets/images_webp/items/ghe_lv5.webp' },
        { id: 'bep_lv6',     name: 'Lửa Trại',     src: 'assets/images_webp/items/bep_lv6.webp' },
        { id: 'qua_lv1',     name: 'Táo Đỏ',       src: 'assets/images_webp/items/qua_lv1.webp' },
        { id: 'cafe_lv5',    name: 'Cà Phê Đỏ',    src: 'assets/images_webp/items/cafe_lv5.webp' },
        { id: 'an_lv6',      name: 'Pizza',        src: 'assets/images_webp/items/an_lv6.webp' },
        { id: 'congcu_lv6',  name: 'Đèn Bão',      src: 'assets/images_webp/items/congcu_lv6.webp' },
        { id: 'tham_lv4',    name: 'Túi Ngủ',      src: 'assets/images_webp/items/tham_lv4.webp' },
        { id: 'hoa_lv3',     name: 'Hoa Vàng',     src: 'assets/images_webp/items/hoa_lv3.webp' },
        // Bộ Chương 2 (Tiệc trà Glamping, Trái cây, Đồ uống)
        { id: 'qua_lv6',     name: 'Dứa Vàng',     src: 'assets/images_webp/items/qua_lv6.webp' },
        { id: 'qua_lv7',     name: 'Dâu Tây',      src: 'assets/images_webp/items/qua_lv7.webp' },
        { id: 'cafe_lv9',    name: 'Trà Trái Cây', src: 'assets/images_webp/items/cafe_lv9.webp' },
        { id: 'hoa_lv6',     name: 'Oải Hương',    src: 'assets/images_webp/items/hoa_lv6.webp' },
        { id: 'trai_lv6',    name: 'Lều Chữ A',    src: 'assets/images_webp/items/trai_lv6.webp' },
        // Bộ Chương 3 (BBQ, An toàn, Thợ mộc)
        { id: 'an_lv11',     name: 'Đùi Heo BBQ',  src: 'assets/images_webp/items/an_lv11.webp' },
        { id: 'an_lv4',      name: 'Cơm Nắm',      src: 'assets/images_webp/items/an_lv4.webp' },
        { id: 'antoan_lv6',  name: 'Túi Y Tế',     src: 'assets/images_webp/items/antoan_lv6.webp' },
        { id: 'antoan_lv10', name: 'Loa Nhạc',     src: 'assets/images_webp/items/antoan_lv10.webp' },
        { id: 'bep_lv3',     name: 'Bó Củi',       src: 'assets/images_webp/items/bep_lv3.webp' },
        // Bộ Chương 4 (Rừng thông, Hoa quả, Thú cưng)
        { id: 'qua_lv8',     name: 'Việt Quất',    src: 'assets/images_webp/items/qua_lv8.webp' },
        { id: 'qua_lv5',     name: 'Chuối Chín',   src: 'assets/images_webp/items/qua_lv5.webp' },
        { id: 'thucung_lv4', name: 'Đĩa Bay',      src: 'assets/images_webp/items/thucung_lv4.webp' },
        { id: 'thucung_lv9', name: 'Bạch Tuộc',    src: 'assets/images_webp/items/thucung_lv9.webp' },
        { id: 'hoa_lv5',     name: 'Hoa Cúc',      src: 'assets/images_webp/items/hoa_lv5.webp' },
        // Bộ Chương 5–6 (Thám hiểm, Câu cá, Glamping cao cấp)
        { id: 'cauca_lv8',   name: 'Thuyền Kayak', src: 'assets/images_webp/items/cauca_lv8.webp' },
        { id: 'cauca_lv7',   name: 'Ống Nhòm',     src: 'assets/images_webp/items/cauca_lv7.webp' },
        { id: 'cauca_lv3',   name: 'Xô Cá Suối',   src: 'assets/images_webp/items/cauca_lv3.webp' },
        { id: 'an_lv10',     name: 'Mực Nướng',    src: 'assets/images_webp/items/an_lv10.webp' },
        { id: 'cafe_lv4',    name: 'Ấm Moka',      src: 'assets/images_webp/items/cafe_lv4.webp' },
        { id: 'trai_lv9',    name: 'Lều Chuông',   src: 'assets/images_webp/items/trai_lv9.webp' },
        { id: 'antoan_lv8',  name: 'Quạt Trại',    src: 'assets/images_webp/items/antoan_lv8.webp' }
    ];

    // -------------------------------------------------------------------------
    // 2. 6 CHƯƠNG CỐT TRUYỆN ĐỒNG BỘ 6 NPC
    // -------------------------------------------------------------------------
    var CHAPTERS = [
        { id: 1, minLv: 1,  maxLv: 10, name: 'Chương 1: Bãi Cỏ Ven Suối',  petId: 'character01', npcKey: 'golden1', npcName: 'Golden',   greeting: 'Cùng mình xếp đồ dựng góc trại đầu tiên nhé!' },
        { id: 2, minLv: 11, maxLv: 20, name: 'Chương 2: Góc Tiệc Trà',     petId: 'character04', npcKey: 'poodle',  npcName: 'Poodle',   greeting: 'Góc Glamping và thẻ Vàng ×3 đã mở rồi đó!' },
        { id: 3, minLv: 21, maxLv: 35, name: 'Chương 3: Bếp Đá & Cầu Gỗ',  petId: 'character03', npcKey: 'bulldog', npcName: 'Bulldog',  greeting: 'Nhanh tay gom đồ về nhóm lửa nướng BBQ nào!' },
        { id: 4, minLv: 36, maxLv: 50, name: 'Chương 4: Rừng Thông Nấm Đỏ',petId: 'character10', npcKey: 'batu',    npcName: 'Ba Tư',    greeting: 'Meo~ Hãy ghép thật khéo trong rừng thông nhé!' },
        { id: 5, minLv: 51, maxLv: 60, name: 'Chương 5: Làng Lều Hoàng Hôn',petId: 'character07',npcKey: 'meoanh',  npcName: 'Mèo Anh',  greeting: 'Hoàng hôn tuyệt đẹp! Cùng hoàn thiện khu trại nào!' },
        { id: 6, minLv: 61, maxLv: 9999,name: 'Chương 6: Đỉnh Sao Mây Trắng',petId: 'character06',npcKey: 'meoxiem', npcName: 'Mèo Xiêm', greeting: 'Chinh phục những bàn xếp tầng đỉnh cao cùng mình!' }
    ];

    function getChapterForLevel(lv) {
        for (var i = 0; i < CHAPTERS.length; i++) {
            if (lv >= CHAPTERS[i].minLv && lv <= CHAPTERS[i].maxLv) return CHAPTERS[i];
        }
        return CHAPTERS[CHAPTERS.length - 1];
    }

    // -------------------------------------------------------------------------
    // 3. LỘ TRÌNH MỞ KHÓA 41 MÓN NÂNG CẤP TRẠI THỰC TẾ THEO MÀN MAHJONG (LV.1 -> LV.60)
    // Khớp 100% với KHUTRAI_ITEMS (trai_lv4..12, ban_lv2..12, ghe_lv2..12, bep_lv4..6, congcu_lv6..12)
    // -------------------------------------------------------------------------
    var CAMP_UNLOCK_BY_LEVEL = {
        1:  ['ban_lv2', 'ghe_lv2'],
        2:  ['ban_lv3'],
        3:  ['trai_lv4'],
        4:  ['ghe_lv3'],
        5:  ['bep_lv4'],
        6:  ['trai_lv5'],
        8:  ['ban_lv4'],
        9:  ['ghe_lv4'],
        10: ['bep_lv5'],
        11: ['congcu_lv6'],
        12: ['ban_lv5'],
        13: ['ghe_lv5'],
        14: ['bep_lv6'],
        15: ['trai_lv6'],
        16: ['ban_lv6'],
        17: ['ghe_lv6'],
        19: ['congcu_lv7'],
        20: ['trai_lv7'],
        22: ['ban_lv7'],
        24: ['ghe_lv7'],
        26: ['congcu_lv8'],
        28: ['trai_lv8'],
        30: ['ban_lv8'],
        32: ['ghe_lv8'],
        34: ['congcu_lv9'],
        36: ['trai_lv9'],
        38: ['ban_lv9'],
        40: ['ghe_lv9'],
        42: ['congcu_lv10'],
        44: ['trai_lv10'],
        46: ['ban_lv10'],
        48: ['ghe_lv10'],
        50: ['congcu_lv11'],
        52: ['trai_lv11'],
        54: ['ban_lv11'],
        56: ['ghe_lv11'],
        57: ['congcu_lv12'],
        58: ['trai_lv12'],
        59: ['ban_lv12'],
        60: ['ghe_lv12']
    };

    var ITEM_TO_REQUIRED_LEVEL = {};
    Object.keys(CAMP_UNLOCK_BY_LEVEL).forEach(function (lvStr) {
        var lvNum = parseInt(lvStr, 10);
        CAMP_UNLOCK_BY_LEVEL[lvStr].forEach(function (id) {
            ITEM_TO_REQUIRED_LEVEL[id] = lvNum;
        });
    });

    function getRequiredMahjongLevelForCampItem(itemId) {
        return ITEM_TO_REQUIRED_LEVEL[itemId] || 1;
    }
    window.getRequiredMahjongLevelForCampItem = getRequiredMahjongLevelForCampItem;

    function unlockCampItemsForClearedLevel(lv) {
        if (typeof SAVE === 'undefined' || !SAVE) return [];
        if (!SAVE.itemCompletedCounts || typeof SAVE.itemCompletedCounts !== 'object') SAVE.itemCompletedCounts = {};
        if (!Array.isArray(SAVE.allHistoricalOrderedItems)) SAVE.allHistoricalOrderedItems = [];

        var newlyUnlocked = [];
        // Đảm bảo mở khóa tuần tự mọi mốc <= lv
        Object.keys(CAMP_UNLOCK_BY_LEVEL).forEach(function (k) {
            var reqLv = parseInt(k, 10);
            if (reqLv <= lv) {
                CAMP_UNLOCK_BY_LEVEL[k].forEach(function (itemId) {
                    var wasUnlocked = (SAVE.itemCompletedCounts[itemId] || 0) > 0;
                    if (!wasUnlocked) {
                        SAVE.itemCompletedCounts[itemId] = 1;
                        if (SAVE.allHistoricalOrderedItems.indexOf(itemId) === -1) {
                            SAVE.allHistoricalOrderedItems.push(itemId);
                        }
                        if (reqLv === lv) newlyUnlocked.push(itemId);
                    }
                });
            }
        });
        return newlyUnlocked;
    }

    // -------------------------------------------------------------------------
    // 4. 20 BỐ CỤC XẾP TẦNG CẮM TRẠI (24 -> 100 THẺ, BƯỚC +4 THẺ MƯỢT, 2 -> 6 TẦNG, CHẴN 100%)
    // Giãn đều độ sâu & số thẻ xuyên suốt 6 Chương (Màn 1 -> 60+) để đường cong độ khó lên từ tốn
    // -------------------------------------------------------------------------
    function buildLayoutBank() {
        var bank = [];

        // 0: Khung Lều Đầu Tiên (24 thẻ = 12 cặp, 2 tầng thoáng — siêu dễ làm quen Màn 1)
        var s0 = [
            [2, 0, 0], [4, 0, 0],
            [0, 2, 0], [6, 2, 0],
            [0, 4, 0], [2, 4, 0], [4, 4, 0], [6, 4, 0],
            [0, 6, 0], [6, 6, 0],
            [0, 8, 0], [2, 8, 0], [4, 8, 0], [6, 8, 0],
            [2, 0, 1], [4, 0, 1],
            [0, 2, 1], [6, 2, 1],
            [2, 4, 1], [4, 4, 1],
            [0, 6, 1], [6, 6, 1],
            [2, 8, 1], [4, 8, 1]
        ];
        bank.push({ name: 'Lều Trại Ven Suối', coords: s0 });

        // 1: Lối Mòn Suối Nhỏ (28 thẻ = 14 cặp, 2 tầng thoáng — Màn 2, hàng trên/dưới mở sẵn 12+ quân)
        var s1a = [];
        for (var y = 0; y <= 8; y += 2) for (var x = 0; x <= 6; x += 2) s1a.push([x, y, 0]); // 20
        [1, 3, 5].forEach(function (x) { s1a.push([x, 2, 1], [x, 6, 1]); });                 // 6
        s1a.push([2, 4, 1], [4, 4, 1]);                                                      // 2 => 28
        bank.push({ name: 'Lối Mòn Suối Nhỏ', coords: s1a });

        // 2: Bãi Cỏ Hướng Đạo (32 thẻ = 16 cặp, 3 tầng thoáng — Màn 3 lần đầu chạm 3 tầng, mở rộng cánh)
        var s1 = [];
        for (var y = 0; y <= 8; y += 2) for (var x = 0; x <= 6; x += 2) s1.push([x, y, 0]); // 20
        for (var y = 2; y <= 6; y += 2) for (var x = 2; x <= 4; x += 2) s1.push([x, y, 1]); // 6
        s1.push([0, 2, 1], [6, 2, 1], [0, 6, 1], [6, 6, 1]);                                // 4
        s1.push([2, 4, 2], [4, 4, 2]);                                                      // 2 => 32
        bank.push({ name: 'Bãi Cỏ Hướng Đạo', coords: s1 });

        // 3: Góc Bàn Trà Sáng (36 thẻ = 18 cặp, 3 tầng — thoáng hàng đầu/cuối, 2 đỉnh giữa dễ đọc)
        var s1b = [];
        for (var y = 0; y <= 10; y += 2) for (var x = 0; x <= 6; x += 2) {
            if ((y === 0 || y === 10) && (x === 0 || x === 6)) continue;
            s1b.push([x, y, 0]);
        } // 20
        for (var y = 2; y <= 8; y += 2) for (var x = 1; x <= 5; x += 2) s1b.push([x, y, 1]); // 12
        s1b.push([2, 4, 2], [4, 4, 2], [2, 6, 2], [4, 6, 2]);                                // 4 => 36
        bank.push({ name: 'Góc Bàn Trà Sáng', coords: s1b });

        // 4: Hàng Thông Non (40 thẻ = 20 cặp, 3 tầng — nhịp chuyển êm ái, 2 đầu mở rộng)
        var s1c = [];
        for (var y = 0; y <= 10; y += 2) for (var x = 0; x <= 6; x += 2) s1c.push([x, y, 0]); // 24
        for (var y = 2; y <= 8; y += 2) for (var x = 1; x <= 5; x += 2) s1c.push([x, y, 1]);  // 12
        s1c.push([2, 4, 2], [4, 4, 2], [2, 6, 2], [4, 6, 2]);                                 // 4 => 40
        bank.push({ name: 'Hàng Thông Non', coords: s1c });

        // 5: Bàn Trà Thổ Cẩm (44 thẻ = 22 cặp, 3 tầng — 5 cột thoáng 4 viền, Màn KHÓ đầu tiên vừa sức)
        var s2 = [];
        for (var y = 0; y <= 10; y += 2) for (var x = 0; x <= 8; x += 2) {
            if ((y === 0 || y === 10) && (x === 0 || x === 8)) continue;
            s2.push([x, y, 0]);
        } // 26
        for (var y = 2; y <= 8; y += 2) for (var x = 2; x <= 6; x += 2) s2.push([x, y, 1]); // 12
        s2.push([3, 2, 2], [5, 2, 2], [3, 5, 2], [5, 5, 2], [3, 8, 2], [5, 8, 2]);          // 6 => 44
        bank.push({ name: 'Bàn Trà Thổ Cẩm', coords: s2 });

        // 6: Sân Cỏ Đom Đóm (48 thẻ = 24 cặp, 3 tầng — trải rộng 5 cột cực dễ nhìn)
        var s2b = [];
        for (var y = 0; y <= 10; y += 2) for (var x = 0; x <= 8; x += 2) s2b.push([x, y, 0]); // 30
        for (var y = 2; y <= 8; y += 2) for (var x = 2; x <= 6; x += 2) s2b.push([x, y, 1]);  // 12
        s2b.push([3, 2, 2], [5, 2, 2], [3, 5, 2], [5, 5, 2], [3, 8, 2], [5, 8, 2]);           // 6 => 48
        bank.push({ name: 'Sân Cỏ Đom Đóm', coords: s2b });

        // 7: Tháp Đèn Lồng (52 thẻ = 26 cặp, 4 tầng — lần đầu giới thiệu 4 tầng ở cuối Chương 1)
        var s2c = [];
        for (var y = 0; y <= 10; y += 2) for (var x = 0; x <= 8; x += 2) {
            if ((y === 0 || y === 10) && (x === 0 || x === 8)) continue;
            s2c.push([x, y, 0]);
        } // 26
        for (var y = 2; y <= 8; y += 2) for (var x = 1; x <= 7; x += 2) s2c.push([x, y, 1]); // 16
        for (var y = 2; y <= 8; y += 2) for (var x = 3; x <= 5; x += 2) s2c.push([x, y, 2]); // 8
        s2c.push([4, 4, 3], [4, 6, 3]);                                                      // 2 => 52
        bank.push({ name: 'Tháp Đèn Lồng', coords: s2c });

        // 8: Lửa Trại Đêm Hè (56 thẻ = 28 cặp, 4 tầng — lõi tháp 4 tầng)
        var s3 = [];
        for (var y = 0; y <= 10; y += 2) for (var x = 0; x <= 8; x += 2) s3.push([x, y, 0]); // 30
        for (var y = 2; y <= 8; y += 2) for (var x = 1; x <= 7; x += 2) s3.push([x, y, 1]);  // 16
        for (var y = 2; y <= 8; y += 2) for (var x = 3; x <= 5; x += 2) s3.push([x, y, 2]);  // 8
        s3.push([4, 4, 3], [4, 6, 3]);                                                       // 2 => 56
        bank.push({ name: 'Lửa Trại Đêm Hè', coords: s3 });

        // 9: Cầu Gỗ Hai Bờ (60 thẻ = 30 cặp, 4 tầng — 2 cụm tháp Bắc-Nam nối cầu giữa)
        var s4 = [];
        for (var y = 0; y <= 10; y += 2) for (var x = 0; x <= 8; x += 2) s4.push([x, y, 0]); // 30
        [1, 3, 5, 7].forEach(function (x) {
            s4.push([x, 1, 1], [x, 3, 1], [x, 7, 1], [x, 9, 1]);
        }); // 16
        s4.push([3, 5, 1], [5, 5, 1]); // 2 => 18
        s4.push([2, 2, 2], [4, 2, 2], [6, 2, 2], [2, 8, 2], [4, 8, 2], [6, 8, 2], [3, 5, 2], [5, 5, 2]); // 8
        s4.push([3, 2, 3], [5, 2, 3], [3, 8, 3], [5, 8, 3]); // 4 => 60
        bank.push({ name: 'Cầu Gỗ Hai Bờ', coords: s4 });

        // 10: Đồi Thông Nắng Sớm (64 thẻ = 32 cặp, 4 tầng — 6 cột rộng kẹp lõi)
        var s5 = [];
        for (var y = 0; y <= 10; y += 2) for (var x = 0; x <= 10; x += 2) {
            if ((y === 0 || y === 10) && (x === 0 || x === 10)) continue;
            s5.push([x, y, 0]);
        } // 32
        for (var y = 2; y <= 8; y += 2) for (var x = 2; x <= 8; x += 2) s5.push([x, y, 1]); // 16
        for (var y = 2; y <= 8; y += 2) for (var x = 3; x <= 7; x += 2) s5.push([x, y, 2]); // 12
        s5.push([4, 4, 3], [6, 4, 3], [4, 6, 3], [6, 6, 3]);                                // 4 => 64
        bank.push({ name: 'Đồi Thông Nắng Sớm', coords: s5 });

        // 11: Cầu Tre Quanh Co (68 thẻ = 34 cặp, 4 tầng — nhịp chuyển êm trước khi lên 5 tầng)
        var s5b = [];
        for (var y = 0; y <= 10; y += 2) for (var x = 0; x <= 10; x += 2) {
            if ((y === 0 || y === 10) && (x === 0 || x === 10)) continue;
            s5b.push([x, y, 0]);
        } // 32
        for (var y = 1; y <= 9; y += 2) for (var x = 2; x <= 8; x += 2) s5b.push([x, y, 1]); // 20
        for (var y = 2; y <= 8; y += 2) for (var x = 3; x <= 7; x += 2) s5b.push([x, y, 2]); // 12
        s5b.push([4, 4, 3], [6, 4, 3], [4, 6, 3], [6, 6, 3]);                                // 4 => 68
        bank.push({ name: 'Cầu Tre Quanh Co', coords: s5b });

        // 12: Tháp Đôi Glamping (72 thẻ = 36 cặp, 5 tầng — lần đầu ra mắt 5 tầng ở Màn 30!)
        var s6 = [];
        for (var y = 0; y <= 10; y += 2) for (var x = 0; x <= 10; x += 2) {
            if ((y === 0 || y === 10) && (x === 0 || x === 10)) continue;
            s6.push([x, y, 0]);
        } // 32
        for (var y = 1; y <= 9; y += 2) for (var x = 2; x <= 8; x += 2) s6.push([x, y, 1]); // 20
        for (var y = 2; y <= 8; y += 2) for (var x = 3; x <= 7; x += 2) s6.push([x, y, 2]); // 12
        s6.push([4, 2, 3], [6, 2, 3], [4, 5, 3], [6, 5, 3], [4, 8, 3], [6, 8, 3]);          // 6
        s6.push([5, 2, 4], [5, 8, 4]);                                                      // 2 => 72
        bank.push({ name: 'Tháp Đôi Glamping', coords: s6 });

        // 7: Vườn Nấm Rừng Sâu (76 thẻ = 38 cặp, 5 tầng)
        var s7 = [];
        for (var y = 0; y <= 12; y += 2) for (var x = 0; x <= 10; x += 2) {
            if ((y === 0 || y === 12) && (x === 0 || x === 2 || x === 8 || x === 10)) continue;
            s7.push([x, y, 0]);
        } // 34
        for (var y = 2; y <= 10; y += 2) for (var x = 2; x <= 8; x += 2) s7.push([x, y, 1]); // 20
        for (var y = 3; y <= 9; y += 2) for (var x = 3; x <= 7; x += 2) s7.push([x, y, 2]);  // 12
        for (var y = 3; y <= 9; y += 2) for (var x = 4; x <= 6; x += 2) s7.push([x, y, 3]);  // 8
        s7.push([5, 5, 4], [5, 7, 4]);                                                       // 2 => 76
        bank.push({ name: 'Vườn Nấm Rừng Sâu', coords: s7 });

        // 8: Pháo Đài Đá Cuội (80 thẻ = 40 cặp, 5 tầng — tường 6 cột khóa chặt lõi giữa)
        var s8 = [];
        for (var y = 0; y <= 12; y += 2) for (var x = 0; x <= 10; x += 2) s8.push([x, y, 0]); // 42
        for (var y = 2; y <= 10; y += 2) for (var x = 2; x <= 8; x += 2) s8.push([x, y, 1]);  // 20
        for (var y = 3; y <= 9; y += 2) for (var x = 3; x <= 7; x += 2) s8.push([x, y, 2]);   // 12
        s8.push([4, 4, 3], [6, 4, 3], [4, 8, 3], [6, 8, 3]);                                  // 4
        s8.push([5, 4, 4], [5, 8, 4]);                                                        // 2 => 80
        bank.push({ name: 'Pháo Đài Đá Cuội', coords: s8 });

        // 9: Hẻm Suối Đá (84 thẻ = 42 cặp, 5 tầng — hành lang dày)
        var s9 = [];
        for (var y = 0; y <= 12; y += 2) for (var x = 0; x <= 10; x += 2) s9.push([x, y, 0]); // 42
        for (var y = 1; y <= 11; y += 2) for (var x = 2; x <= 8; x += 2) s9.push([x, y, 1]);  // 24
        for (var y = 3; y <= 9; y += 2) for (var x = 3; x <= 7; x += 2) s9.push([x, y, 2]);   // 12
        s9.push([4, 4, 3], [6, 4, 3], [4, 8, 3], [6, 8, 3]);                                  // 4
        s9.push([4, 6, 4], [6, 6, 4]);                                                        // 2 => 84
        bank.push({ name: 'Hẻm Suối Đá', coords: s9 });

        // 10: Kim Tự Tháp Thông (88 thẻ = 44 cặp, 5 tầng)
        var s10 = [];
        for (var y = 0; y <= 12; y += 2) for (var x = 0; x <= 10; x += 2) s10.push([x, y, 0]); // 42
        for (var y = 1; y <= 11; y += 2) for (var x = 2; x <= 8; x += 2) s10.push([x, y, 1]);  // 24
        for (var y = 2; y <= 10; y += 2) for (var x = 3; x <= 7; x += 2) {
            if (x === 5 && y === 6) continue;
            s10.push([x, y, 2]);
        } // 14
        s10.push([4, 3, 3], [6, 3, 3], [4, 6, 3], [6, 6, 3], [4, 9, 3], [6, 9, 3]);            // 6
        s10.push([5, 3, 4], [5, 9, 4]);                                                        // 2 => 88
        bank.push({ name: 'Kim Tự Tháp Thông', coords: s10 });

        // 11: Đài Ngắm Sao (92 thẻ = 46 cặp, 6 tầng — tháp cao 6 tầng cực cuốn!)
        var s11 = [];
        for (var y = 0; y <= 12; y += 2) for (var x = 0; x <= 10; x += 2) s11.push([x, y, 0]); // 42
        for (var y = 1; y <= 11; y += 2) for (var x = 2; x <= 8; x += 2) s11.push([x, y, 1]);  // 24
        for (var y = 3; y <= 9; y += 2) for (var x = 3; x <= 7; x += 2) s11.push([x, y, 2]);   // 12
        for (var y = 3; y <= 9; y += 2) for (var x = 4; x <= 6; x += 2) s11.push([x, y, 3]);   // 8
        s11.push([4, 5, 4], [6, 5, 4], [4, 7, 4], [6, 7, 4]);                                  // 4
        s11.push([5, 5, 5], [5, 7, 5]);                                                        // 2 => 92
        bank.push({ name: 'Đài Ngắm Sao', coords: s11 });

        // 12: Thung Lũng Mây Trắng (96 thẻ = 48 cặp, 6 tầng)
        var s12 = [];
        for (var y = 0; y <= 14; y += 2) for (var x = 0; x <= 10; x += 2) {
            if ((y === 0 || y === 14) && (x === 0 || x === 10)) continue;
            s12.push([x, y, 0]);
        } // 44
        for (var y = 2; y <= 12; y += 2) for (var x = 2; x <= 8; x += 2) s12.push([x, y, 1]);  // 24
        for (var y = 3; y <= 11; y += 2) for (var x = 3; x <= 7; x += 2) {
            if (x === 5 && y === 7) continue;
            s12.push([x, y, 2]);
        } // 14
        for (var y = 4; y <= 10; y += 2) for (var x = 4; x <= 6; x += 2) s12.push([x, y, 3]);  // 8
        s12.push([4, 5, 4], [6, 5, 4], [4, 9, 4], [6, 9, 4]);                                  // 4
        s12.push([5, 5, 5], [5, 9, 5]);                                                        // 2 => 96
        bank.push({ name: 'Thung Lũng Mây Trắng', coords: s12 });

        // 13: Đỉnh Rừng Huyền Thoại (100 thẻ = 50 cặp, 6 tầng — Boss Thử Thách!)
        var s13 = [];
        for (var y = 0; y <= 14; y += 2) for (var x = 0; x <= 10; x += 2) s13.push([x, y, 0]); // 48
        for (var y = 2; y <= 12; y += 2) for (var x = 2; x <= 8; x += 2) s13.push([x, y, 1]);  // 24
        for (var y = 4; y <= 10; y += 2) for (var x = 3; x <= 7; x += 2) s13.push([x, y, 2]);  // 12
        for (var y = 4; y <= 10; y += 2) for (var x = 4; x <= 6; x += 2) s13.push([x, y, 3]);  // 8
        s13.push([4, 5, 4], [6, 5, 4], [4, 7, 4], [6, 7, 4], [4, 9, 4], [6, 9, 4]);            // 6
        s13.push([5, 5, 5], [5, 9, 5]);                                                        // 2 => 100
        bank.push({ name: 'Đỉnh Rừng Huyền Thoại', coords: s13 });

        return bank;
    }

    var LAYOUT_BANK = buildLayoutBank();

    // -------------------------------------------------------------------------
    // 5. TRẠNG THÁI & LƯU TRỮ SAVE.mahjong
    // -------------------------------------------------------------------------
    function ensureMahjongSave() {
        if (typeof SAVE === 'undefined' || !SAVE) {
            return { level: 1, highestCleared: 0, boosters: { undo: 3, shuffle: 3, hint: 3 }, dailyDoneDate: '', dailyTrophies: 0, totalPairsMatched: 0 };
        }
        if (!SAVE.mahjong || typeof SAVE.mahjong !== 'object') {
            SAVE.mahjong = {
                level: 1,
                highestCleared: 0,
                boosters: { undo: 3, shuffle: 3, hint: 3 },
                dailyDoneDate: '',
                dailyTrophies: 0,
                totalPairsMatched: 0
            };
        }
        var m = SAVE.mahjong;
        if (typeof m.level !== 'number' || m.level < 1) m.level = 1;
        if (typeof m.highestCleared !== 'number' || m.highestCleared < 0) m.highestCleared = 0;
        if (!m.boosters || typeof m.boosters !== 'object') m.boosters = { undo: 3, shuffle: 3, hint: 3 };
        ['undo', 'shuffle', 'hint'].forEach(function (k) {
            if (typeof m.boosters[k] !== 'number' || m.boosters[k] < 0) m.boosters[k] = 3;
        });
        if (typeof m.dailyDoneDate !== 'string') m.dailyDoneDate = '';
        if (typeof m.dailyTrophies !== 'number') m.dailyTrophies = 0;
        if (typeof m.totalPairsMatched !== 'number') m.totalPairsMatched = 0;
        if (typeof m.winStreak !== 'number' || m.winStreak < 0) m.winStreak = 0;
        if (!Array.isArray(m.chapterCardsShown)) m.chapterCardsShown = [];
        if (!Array.isArray(m.claimedTrophyMilestones)) m.claimedTrophyMilestones = [];
        return m;
    }

    function getWinStreakBonusGoldPairs(streak) {
        var s = Math.max(0, Math.floor(streak || 0));
        if (s >= 5) return 3;
        if (s >= 3) return 2;
        if (s >= 2) return 1;
        return 0;
    }

    var CHAPTER_TRANSITION_STORIES = {
        2: {
            subtitle: 'Khách mời đầu tiên sau đêm bão',
            lines: [
                'Cơn bão đêm qua làm ngã hết dây đèn, nhưng nhìn bãi cỏ sạch sẽ thế này là công của cậu và Golden đúng không?',
                'Mình mang theo bộ ấm trà và thẻ Vàng ×3 đây — hãy cùng thắp sáng Góc Tiệc Trà nhé!'
            ]
        },
        3: {
            subtitle: 'Đầu bếp lửa trại xuất hiện',
            lines: [
                'Nghe tin khu trại ven suối đang dựng lại, mình vác ngay bộ bếp đá tới góp vui!',
                'Ghép thật nhanh tay lên nhé — xong màn là mình nổi lửa nướng BBQ chiêu đãi cả trại!'
            ]
        },
        4: {
            subtitle: 'Hương thảo mộc rừng thông',
            lines: [
                'Meo~ Sau cơn mưa rừng, nấm đỏ và hoa dại nở rộ khắp lối mòn thông xanh rồi.',
                'Cùng mình thu thập những thẻ bài thảo mộc quý và đón mật ong rừng ngọt lịm nhé!'
            ]
        },
        5: {
            subtitle: 'Hoàng hôn Làng Lều rực rỡ',
            lines: [
                'Chà, khu trại ngày xưa bị bão thổi bay giờ đã biến thành làng lều ấm áp thế này rồi sao?',
                'Mình mang tiếp tế đường xa tới rồi đây — hãy cùng hoàn thiện những món đồ đỉnh cao nhất!'
            ]
        },
        6: {
            subtitle: 'Chinh phục Đỉnh Sao Mây Trắng',
            lines: [
                'Trên đỉnh rừng thông đêm nay bầu trời quang đãng lạ thường, đầy sao lấp lánh!',
                'Những bàn xếp tầng 6 lớp đang chờ cậu — hãy cùng mình lập kỷ lục huyền thoại mới nhé!'
            ]
        }
    };

    function maybeShowChapterTransitionCard(chapter) {
        if (!chapter || chapter.id < 2 || typeof createModal !== 'function') return;
        var story = CHAPTER_TRANSITION_STORIES[chapter.id];
        if (!story) return;
        var mSave = ensureMahjongSave();
        if (mSave.chapterCardsShown.indexOf(chapter.id) !== -1) return;

        mSave.chapterCardsShown.push(chapter.id);
        if (typeof saveGame === 'function') saveGame(true);

        var shortTitle = String(chapter.name || '').replace(/^Chương\s*\d+\s*:\s*/i, '');
        var portraitPath = 'assets/images_webp/ui/' + chapter.petId + '.webp';
        var html =
            '<div class="mj-chapter-card-body">' +
                '<div class="mj-chapter-pill">MỞ KHÓA CHƯƠNG ' + chapter.id + '</div>' +
                '<div class="mj-chapter-title">' + shortTitle + '</div>' +
                '<div class="mj-chapter-npc-row">' +
                    '<img src="' + portraitPath + '" class="mj-chapter-npc-avatar" alt="' + chapter.npcName + '">' +
                    '<div class="mj-chapter-npc-meta">' +
                        '<div class="mj-chapter-npc-name">' + chapter.npcName + '</div>' +
                        '<div class="mj-chapter-npc-sub">' + story.subtitle + '</div>' +
                    '</div>' +
                '</div>' +
                '<div class="mj-chapter-dialogues">' +
                    '<div class="mj-chapter-bubble">“' + story.lines[0] + '”</div>' +
                    '<div class="mj-chapter-bubble is-second">“' + story.lines[1] + '”</div>' +
                '</div>' +
                '<button type="button" class="btn-3s btn-green size-44 mj-chapter-start-btn" id="btn-mj-chapter-start">Bắt đầu Chương ' + chapter.id + '</button>' +
            '</div>';

        var overlay = createModal(html, 'mj-chapter-card-modal kem-wood-modal', 'CHƯƠNG MỚI');
        if (typeof playSound === 'function') playSound('win');
        var startBtn = overlay ? overlay.querySelector('#btn-mj-chapter-start') : null;
        if (startBtn) {
            startBtn.onclick = function (e) {
                if (e) e.stopPropagation();
                if (typeof playSound === 'function') playSound('tap');
                closeModal();
            };
        }
    }

    // PRNG có hạt giống dùng cho Thử Thách Hôm Nay (mọi người chơi cùng 1 bàn mỗi ngày)
    function createSeededRng(seedVal) {
        var s = (seedVal >>> 0) || 1234567;
        return function () {
            s = (s * 1664525 + 1013904223) >>> 0;
            return s / 4294967296;
        };
    }

    function getTodayDateSeed() {
        var tk = (typeof todayKey === 'function') ? todayKey() : '2026-1-1';
        var h = 2166136261;
        for (var i = 0; i < tk.length; i++) {
            h ^= tk.charCodeAt(i);
            h = Math.imul(h, 16777619);
        }
        return h >>> 0;
    }

    // -------------------------------------------------------------------------
    // 6. CẤU HÌNH TỪNG MÀN CHƠI — ĐƯỜNG CONG RĂNG CƯA GIÃN ĐỀU 6 CHƯƠNG (LV.1 -> LV.70+)
    // -------------------------------------------------------------------------
    function getLevelSpec(lvNum, isDaily) {
        if (isDaily) {
            var rng = createSeededRng(getTodayDateSeed());
            var dailyIdx = 11 + Math.floor(rng() * 6); // 68-88 thẻ, 4-5 tầng thử thách vừa sức
            var dLayout = LAYOUT_BANK[dailyIdx % LAYOUT_BANK.length];
            var dKinds = Math.min(20, Math.min(TILE_POOL.length, Math.floor(dLayout.coords.length / 2) - 4));
            return {
                level: lvNum,
                isDaily: true,
                isChallenge: true,
                title: 'THỬ THÁCH HÔM NAY',
                subtitle: dLayout.name,
                chapter: getChapterForLevel(lvNum),
                coords: dLayout.coords,
                kindCount: dKinds,
                goldPairs: 3,
                difficulty: 0.78,
                targetOpenMin: 2,
                targetOpenMax: 4,
                rewardGold: 600,
                rewardGems: 5,
                rewardExp: 200,
                seed: getTodayDateSeed()
            };
        }

        var chapter = getChapterForLevel(lvNum);
        var isChallenge = (lvNum >= 5 && lvNum % 5 === 0);
        var isBreather  = (lvNum >= 6 && lvNum % 5 === 1);

        var layoutIdx, kindCount, difficulty, targetOpenMin, targetOpenMax;

        if (lvNum === 1) {
            layoutIdx = 0; kindCount = 6;  difficulty = 0.04; targetOpenMin = 5; targetOpenMax = 7;
        } else if (lvNum === 2) {
            layoutIdx = 1; kindCount = 7;  difficulty = 0.08; targetOpenMin = 5; targetOpenMax = 7;
        } else if (lvNum === 3) {
            layoutIdx = 2; kindCount = 8;  difficulty = 0.14; targetOpenMin = 4; targetOpenMax = 6;
        } else if (lvNum === 4) {
            layoutIdx = 3; kindCount = 10; difficulty = 0.20; targetOpenMin = 4; targetOpenMax = 6;
        } else if (isChallenge) {
            // Màn KHÓ (5, 10, 15, 20... -> 70+): giãn đều qua cả 6 Chương (44 -> 100 thẻ, 3 -> 6 tầng)
            // Màn 5: 44(3T) | Màn 10: 52(4T) | Màn 15: 60(4T) | Màn 20: 64(4T) | Màn 25: 68(4T) | Màn 30: 72(5T)
            // Màn 35: 76(5T) | Màn 40: 80(5T) | Màn 45: 84(5T) | Màn 50: 88(5T) | Màn 55: 92(6T) | Màn 60-65: 96(6T) | Màn 70+: 100(6T)
            var tier = Math.floor(lvNum / 5);
            var challengeLayouts = [5, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 18, 19];
            layoutIdx = challengeLayouts[Math.min(challengeLayouts.length - 1, Math.max(0, tier - 1))];
            kindCount = Math.min(22, 11 + Math.min(11, Math.round(tier * 0.92)));
            difficulty = Math.min(0.98, 0.28 + tier * 0.055);
            targetOpenMin = (tier <= 4) ? 3 : 2;
            targetOpenMax = (tier <= 2) ? 5 : ((tier <= 6) ? 4 : 3);
        } else if (isBreather) {
            // Màn xả hơi ngay sau Màn KHÓ (6, 11, 16, 21...): giảm rõ số thẻ & tăng cặp mở để lấy lại nhịp
            var bTier = Math.floor((lvNum - 1) / 5); // 1(Lv6), 2(Lv11), 3(Lv16)...
            layoutIdx = Math.min(14, 3 + bTier);     // 40, 44, 48, 52, 56, 60, ..., 80
            kindCount = Math.min(18, 9 + Math.min(9, Math.round(bTier * 0.8)));
            difficulty = Math.min(0.56, 0.14 + bTier * 0.038);
            targetOpenMin = (bTier <= 5) ? 4 : 3;
            targetOpenMax = (bTier <= 3) ? 6 : 5;
        } else {
            // Nhịp leo từ tốn giữa 2 mốc KHÓ (7-9, 12-14, 17-19...): luôn thấp hơn mốc KHÓ kế tiếp ít nhất 1 bậc
            var cycle = Math.floor((lvNum - 1) / 5); // 1(Lv7-9), 2(Lv12-14)...
            var stepInCycle = ((lvNum - 1) % 5);     // 1, 2, 3
            var nextChallengeTier = cycle + 1;
            var chLayoutsRef = [5, 7, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 18, 19];
            var nextChIdx = chLayoutsRef[Math.min(chLayoutsRef.length - 1, Math.max(0, nextChallengeTier - 1))];
            var prevBreatherIdx = Math.min(14, 3 + cycle);
            // Nội suy mượt từ (prevBreatherIdx + 1) lên tối đa (nextChIdx - 1)
            var rawIdx = prevBreatherIdx + Math.round((stepInCycle / 3) * Math.max(1, (nextChIdx - 1) - prevBreatherIdx));
            layoutIdx = Math.max(prevBreatherIdx + 1, Math.min(nextChIdx - 1, rawIdx));
            if (layoutIdx > 17) layoutIdx = 17;
            kindCount = Math.min(22, 10 + Math.min(12, Math.floor(cycle * 0.9) + Math.floor(stepInCycle * 0.6)));
            difficulty = Math.min(0.84, 0.18 + cycle * 0.05 + stepInCycle * 0.032);
            targetOpenMin = (cycle <= 4) ? 4 : ((cycle <= 9) ? 3 : 2);
            targetOpenMax = (cycle <= 4) ? 5 : 4;
        }

        var layout = LAYOUT_BANK[layoutIdx % LAYOUT_BANK.length];
        var maxPossibleKinds = Math.max(6, Math.floor(layout.coords.length / 2) - 2);
        // Giữ trần 22 loại icon trên mỗi bàn (xoay vòng trong kho 32 icon) để mật độ cặp luôn khỏe, tránh kẹt vô lý ở bàn 72-100 thẻ
        kindCount = Math.min(22, Math.min(TILE_POOL.length, Math.min(kindCount, maxPossibleKinds)));
        var baseGoldPairs = lvNum <= 1 ? 0 : (lvNum <= 4 ? 1 : (isChallenge ? 3 : (lvNum <= 15 ? 2 : 3)));
        var curStreak = ensureMahjongSave().winStreak || 0;
        var streakBonusGoldPairs = getWinStreakBonusGoldPairs(curStreak);
        var maxPairsCap = Math.max(1, Math.floor((layout.coords.length / 2) * 0.35));
        var goldPairs = Math.min(maxPairsCap, baseGoldPairs + streakBonusGoldPairs);
        // Tăng thưởng Vàng & Thẻ theo cấp số nhân cấp bàn chơi (1.072^(lv-1)) để bám sát thang ×2 kiểu Merge-2
        var lvScale = (typeof window.getCampEconomyScale === 'function')
            ? window.getCampEconomyScale(lvNum)
            : Math.pow(1.072, Math.min(79, Math.max(0, lvNum - 1)));
        var baseRewardGold = Math.round((260 * lvScale) / 10) * 10;
        var rewardGold = isChallenge ? Math.round((baseRewardGold * 1.35) / 10) * 10 : baseRewardGold;
        var rewardGems = (lvNum % 10 === 0) ? 10 : (isChallenge ? 3 : 0);
        var rewardExp = (130 + lvNum * 28) + (isChallenge ? 80 : 0);

        return {
            level: lvNum,
            isDaily: false,
            isChallenge: isChallenge,
            title: isChallenge ? ('THỬ THÁCH · MÀN ' + lvNum) : ('MÀN ' + lvNum),
            subtitle: layout.name,
            chapter: chapter,
            coords: layout.coords,
            kindCount: kindCount,
            goldPairs: goldPairs,
            streakBonusGoldPairs: streakBonusGoldPairs,
            lvScale: lvScale,
            difficulty: difficulty,
            targetOpenMin: targetOpenMin,
            targetOpenMax: targetOpenMax,
            rewardGold: rewardGold,
            rewardGems: rewardGems,
            rewardExp: rewardExp,
            seed: null
        };
    }

    // -------------------------------------------------------------------------
    // 7. BIẾN RUNTIME & HIỆU ỨNG NPC ĐỒNG HÀNH
    // -------------------------------------------------------------------------
    var TILE_W = 54, TILE_H = 66, LAYER_OX = -4, LAYER_OY = -6;
    var currentSpec = null;
    var tiles = [];
    var selectedTile = null;
    var historyStack = [];
    var hintPairIds = [];
    var idleHintPairIds = [];
    var idleHintTimer = null;
    var IDLE_GENTLE_HINT_MS = 12000;
    var deadlockDiagCache = null;
    var tacticalTipText = '';
    var tacticalTipTimer = null;
    var torchOn = false;
    var levelGoldEarned = 0;
    var levelCardsEarned = 0;
    var levelComboGemsEarned = 0;
    var comboCount = 0;
    var maxCombo = 1;
    var lastMatchTs = 0;
    var comboDeadlineTs = 0;
    var comboWindowMs = 5000;
    var comboTimerRaf = null;
    var comboGem6Claimed = false;
    var comboGem8Claimed = false;
    var startTs = 0;
    var timerHandle = null;
    var levelCompletedFlag = false;

    // Companion NPC Sprite Animator (tái dùng MYCAMP_CONFIG.pets)
    var npcAnimTimer = null;
    var npcImgCache = {};
    var npcState = {
        petId: 'character01',
        mode: 'anim1', // 'anim1' | 'jump'
        frame: 0,
        bubbleTimer: null
    };

    function getPetConfig(petId) {
        var raw = (typeof MYCAMP_CONFIG !== 'undefined' && MYCAMP_CONFIG && MYCAMP_CONFIG.pets && MYCAMP_CONFIG.pets[petId])
            ? MYCAMP_CONFIG.pets[petId]
            : null;
        if (raw && raw.state1Sheet) {
            return {
                anim1: {
                    sheet: raw.state1Sheet.image,
                    frames: raw.state1Sheet.totalFrames || 24,
                    cols: raw.state1Sheet.cols || 5,
                    frameWidth: raw.state1Sheet.frameWidth || 180,
                    frameHeight: raw.state1Sheet.frameHeight || 224
                },
                jump: raw.jumpSheet ? {
                    sheet: raw.jumpSheet.image,
                    frames: raw.jumpSheet.totalFrames || 16,
                    cols: raw.jumpSheet.cols || 4,
                    frameWidth: raw.jumpSheet.frameWidth || 180,
                    frameHeight: raw.jumpSheet.frameHeight || 252
                } : null
            };
        }
        return {
            anim1: { sheet: 'assets/images_webp/npc_sheets/golden1_anim1.webp', frames: 24, cols: 5, frameWidth: 180, frameHeight: 224 },
            jump:  { sheet: 'assets/images_webp/npc_sheets/golden1_jump.webp?v=12.89', frames: 16, cols: 4, frameWidth: 180, frameHeight: 252 }
        };
    }

    function loadNpcSheet(src) {
        if (npcImgCache[src]) return npcImgCache[src];
        var im = new Image();
        im.src = src;
        npcImgCache[src] = im;
        return im;
    }

    function setCompanionPet(petId) {
        npcState.petId = petId || (SAVE && SAVE.activePet) || 'character01';
        var pCfg = getPetConfig(npcState.petId);
        if (pCfg.anim1 && pCfg.anim1.sheet) loadNpcSheet(pCfg.anim1.sheet);
        if (pCfg.jump && pCfg.jump.sheet) loadNpcSheet(pCfg.jump.sheet);
    }

    function cheerCompanion(text, doJump) {
        var bubbleEl = document.getElementById('mj-npc-bubble');
        var textEl = document.getElementById('mj-npc-bubble-text');
        if (text && bubbleEl && textEl) {
            textEl.textContent = text;
            bubbleEl.classList.add('is-show');
            if (npcState.bubbleTimer) clearTimeout(npcState.bubbleTimer);
            npcState.bubbleTimer = setTimeout(function () {
                bubbleEl.classList.remove('is-show');
            }, 2200);
        }
        if (doJump) {
            npcState.mode = 'jump';
            npcState.frame = 0;
        }
    }

    function startCompanionLoop() {
        if (npcAnimTimer) return;
        npcAnimTimer = setInterval(function () {
            var campScreen = document.getElementById('my-camp-screen');
            if (campScreen && campScreen.style.display !== 'none') return; // Tiết kiệm CPU khi đang ở màn Trại
            var canvas = document.getElementById('mj-npc-canvas');
            if (!canvas) return;
            var pCfg = getPetConfig(npcState.petId);
            var sh = (npcState.mode === 'jump' && pCfg.jump) ? pCfg.jump : pCfg.anim1;
            if (!sh || !sh.sheet) return;
            var im = loadNpcSheet(sh.sheet);
            if (!im.complete || !im.naturalWidth) return;
            var fw = sh.frameWidth || 180;
            var fh = sh.frameHeight || 224;
            var cols = sh.cols || 5;
            var total = sh.frames || 24;
            if (canvas.width !== fw || canvas.height !== fh) {
                canvas.width = fw;
                canvas.height = fh;
            }
            var col = npcState.frame % cols;
            var row = Math.floor(npcState.frame / cols);
            var ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, fw, fh);
            ctx.drawImage(im, col * fw, row * fh, fw, fh, 0, 0, fw, fh);
            npcState.frame++;
            if (npcState.frame >= total) {
                npcState.frame = 0;
                if (npcState.mode === 'jump') npcState.mode = 'anim1';
            }
        }, 125);
    }

    // -------------------------------------------------------------------------
    // 8. LOGIC XẾP TẦNG 2.5D & THUẬT TOÁN SINH 100% CÓ LỜI GIẢI
    // -------------------------------------------------------------------------
    function isTileFreeInList(t, list) {
        var blockedLeft = false, blockedRight = false;
        for (var i = 0; i < list.length; i++) {
            var o = list[i];
            if (o === t || o.removed) continue;
            if (o.z > t.z && Math.abs(o.x - t.x) < 2 && Math.abs(o.y - t.y) < 2) {
                return false;
            }
            if (o.z === t.z && Math.abs(o.y - t.y) < 2) {
                if (o.x === t.x - 2) blockedLeft = true;
                if (o.x === t.x + 2) blockedRight = true;
            }
        }
        return !(blockedLeft && blockedRight);
    }

    function shuffleArr(arr, rng) {
        var r = rng || Math.random;
        for (var i = arr.length - 1; i > 0; i--) {
            var j = Math.floor(r() * (i + 1));
            var tmp = arr[i]; arr[i] = arr[j]; arr[j] = tmp;
        }
        return arr;
    }

    function countOpenPairsInList(list) {
        var free = list.filter(function (t) { return !t.removed && isTileFreeInList(t, list); });
        var byKey = {};
        free.forEach(function (t) {
            if (!t.kind) return;
            var key = t.kind.id + (t.isGold ? '_G' : '_N');
            byKey[key] = (byKey[key] || 0) + 1;
        });
        var total = 0;
        Object.keys(byKey).forEach(function (k) { total += Math.floor(byKey[k] / 2); });
        return total;
    }

    function tilesOverlapVertically(a, b) {
        return a.z !== b.z && Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2;
    }

    function countVerticalSameKindConflicts(targetTiles, assignArr) {
        var conflicts = 0;
        for (var i = 0; i < targetTiles.length; i++) {
            var ai = assignArr[i];
            if (!ai || !ai.kind) continue;
            for (var j = i + 1; j < targetTiles.length; j++) {
                var aj = assignArr[j];
                if (!aj || !aj.kind) continue;
                if (ai.kind.id === aj.kind.id && !!ai.isGold === !!aj.isGold && tilesOverlapVertically(targetTiles[i], targetTiles[j])) {
                    conflicts++;
                }
            }
        }
        return conflicts;
    }

    // Dàn phẳng các quân còn lại lên mặt z=0 (căn giữa bàn) khi hình học còn lại bị tự chồng thẳng đứng không thể bóc
    function flattenTilesToSolvableGrid(activeTiles) {
        var n = activeTiles.length;
        if (n < 2) return;
        var maxX = 0, maxY = 0;
        tiles.forEach(function (t) {
            if (t.x + 2 > maxX) maxX = t.x + 2;
            if (t.y + 2 > maxY) maxY = t.y + 2;
        });
        var cols = (n <= 2) ? 2 : (n <= 4 ? 2 : Math.min(4, Math.ceil(Math.sqrt(n))));
        if (cols % 2 !== 0 && n > 2) cols = Math.min(4, cols + 1);
        var rows = Math.ceil(n / cols);
        var startX = Math.max(0, Math.round(((maxX - cols * 2) / 2)));
        var startY = Math.max(0, Math.round(((maxY - rows * 2) / 2)));
        for (var i = 0; i < n; i++) {
            var col = i % cols;
            var row = Math.floor(i / cols);
            activeTiles[i].x = startX + col * 2;
            activeTiles[i].y = startY + row * 2;
            activeTiles[i].z = 0;
        }
    }

    // Dựng đồ thị quan hệ che phủ (trên/dưới/trái/phải + tổ tiên bắc cầu theo chiều dọc)
    function buildTileRelations(list) {
        var n = list.length;
        var covers = new Array(n), coveredBy = new Array(n), leftOf = new Array(n), rightOf = new Array(n);
        for (var i = 0; i < n; i++) {
            covers[i] = []; coveredBy[i] = []; leftOf[i] = []; rightOf[i] = [];
        }
        for (var i = 0; i < n; i++) {
            var a = list[i];
            for (var j = 0; j < n; j++) {
                if (i === j) continue;
                var b = list[j];
                if (a.z > b.z && Math.abs(a.x - b.x) < 2 && Math.abs(a.y - b.y) < 2) {
                    covers[i].push(j);
                    coveredBy[j].push(i);
                } else if (a.z === b.z && Math.abs(a.y - b.y) < 2) {
                    if (b.x === a.x - 2) leftOf[i].push(j);
                    else if (b.x === a.x + 2) rightOf[i].push(j);
                }
            }
        }
        var ancMap = new Array(n);
        for (var i = 0; i < n; i++) {
            var vis = {};
            var stack = covers[i].slice();
            while (stack.length) {
                var cur = stack.pop();
                if (vis[cur]) continue;
                vis[cur] = true;
                var ch = covers[cur];
                for (var c = 0; c < ch.length; c++) {
                    if (!vis[ch[c]]) stack.push(ch[c]);
                }
            }
            ancMap[i] = vis;
        }
        return { covers: covers, coveredBy: coveredBy, leftOf: leftOf, rightOf: rightOf, ancMap: ancMap };
    }

    function isFreeFast(idx, removed, rel) {
        if (removed[idx]) return false;
        var cb = rel.coveredBy[idx];
        for (var i = 0; i < cb.length; i++) if (!removed[cb[i]]) return false;
        var bL = false;
        var lo = rel.leftOf[idx];
        for (var i = 0; i < lo.length; i++) if (!removed[lo[i]]) { bL = true; break; }
        if (!bL) return true;
        var ro = rel.rightOf[idx];
        for (var i = 0; i < ro.length; i++) if (!removed[ro[i]]) return false;
        return true;
    }

    function getMatchPairsFast(keys, removed, rel) {
        var byK = {};
        var n = keys.length;
        for (var i = 0; i < n; i++) {
            if (!isFreeFast(i, removed, rel)) continue;
            var k = keys[i];
            if (!byK[k]) byK[k] = [i];
            else byK[k].push(i);
        }
        var pairs = [];
        for (var k in byK) {
            var g = byK[k];
            for (var a = 0; a < g.length; a++) {
                for (var b = a + 1; b < g.length; b++) {
                    pairs.push([g[a], g[b]]);
                }
            }
        }
        return pairs;
    }

    function countOpenPairsFast(keys, removed, rel) {
        var byK = {};
        var n = keys.length;
        for (var i = 0; i < n; i++) {
            if (!isFreeFast(i, removed, rel)) continue;
            var k = keys[i];
            byK[k] = (byK[k] || 0) + 1;
        }
        var total = 0;
        for (var k in byK) total += (byK[k] >> 1);
        return total;
    }

    // Chấm điểm nước đi chiến thuật theo tư duy Mahjong chuẩn (ưu tiên tầng trên, giải phóng thẻ bị đè & giữ nhiều cặp mở)
    function scoreStrategicMove(u, v, list, keys, removed, rel) {
        var sc = (list[u].z + list[v].z) * 4.5;
        var cu = rel.covers[u], cv = rel.covers[v];
        for (var i = 0; i < cu.length; i++) if (!removed[cu[i]]) sc += 2.6;
        for (var i = 0; i < cv.length; i++) if (!removed[cv[i]]) sc += 2.6;
        sc += (rel.leftOf[u].length + rel.rightOf[u].length + rel.leftOf[v].length + rel.rightOf[v].length) * 1.1;
        removed[u] = 1;
        removed[v] = 1;
        var nextOpen = countOpenPairsFast(keys, removed, rel);
        removed[u] = 0;
        removed[v] = 0;
        if (nextOpen === 0) {
            var anyLeft = false;
            for (var i = 0; i < removed.length; i++) {
                if (!removed[i] && i !== u && i !== v) { anyLeft = true; break; }
            }
            return anyLeft ? -9999 : 9999;
        }
        return sc + Math.min(8, nextOpen) * 2.2;
    }

    function runPlayoutFast(list, keys, rel, mode, rng, initRemoved) {
        var n = list.length;
        var removed = initRemoved ? new Uint8Array(initRemoved) : new Uint8Array(n);
        var left = 0;
        for (var i = 0; i < n; i++) if (!removed[i]) left++;
        var r = rng || Math.random;
        while (left > 0) {
            var pairs = getMatchPairsFast(keys, removed, rel);
            if (!pairs.length) return { won: false, rem: left };
            var pick;
            if (mode === 'random') {
                pick = pairs[Math.floor(r() * pairs.length)];
            } else {
                var best = pairs[0], bestSc = -1e9;
                for (var i = 0; i < pairs.length; i++) {
                    var sc = scoreStrategicMove(pairs[i][0], pairs[i][1], list, keys, removed, rel);
                    if (mode === 'smart_jitter') sc += (r() - 0.5) * 1.8;
                    if (sc > bestSc) { bestSc = sc; best = pairs[i]; }
                }
                pick = best;
            }
            removed[pick[0]] = 1;
            removed[pick[1]] = 1;
            left -= 2;
        }
        return { won: true, rem: 0 };
    }

    // Kiểm tra nhanh 1 trạng thái bàn cờ bất kỳ còn giải sạch 100% được không (< 2ms: greedy trước, fallback DFS giới hạn node)
    function canSolveStateFast(list, keys, rel, initRemoved, maxNodes) {
        if (runPlayoutFast(list, keys, rel, 'smart', Math.random, initRemoved).won) return true;
        var budget = maxNodes || 140;
        var visited = 0;
        var remArr = new Uint8Array(initRemoved);
        var leftCount = 0;
        for (var i = 0; i < remArr.length; i++) if (!remArr[i]) leftCount++;

        function dfs(remLeft) {
            if (remLeft <= 0) return true;
            if (++visited > budget) return false;
            var pairs = getMatchPairsFast(keys, remArr, rel);
            if (!pairs.length) return false;
            var scored = [];
            for (var i = 0; i < pairs.length; i++) {
                var sc = scoreStrategicMove(pairs[i][0], pairs[i][1], list, keys, remArr, rel);
                if (sc > -9000) scored.push({ p: pairs[i], sc: sc });
            }
            if (!scored.length) return false;
            scored.sort(function (a, b) { return b.sc - a.sc; });
            var lim = Math.min(3, scored.length);
            for (var k = 0; k < lim; k++) {
                var pr = scored[k].p;
                remArr[pr[0]] = 1;
                remArr[pr[1]] = 1;
                if (dfs(remLeft - 2)) {
                    remArr[pr[0]] = 0;
                    remArr[pr[1]] = 0;
                    return true;
                }
                remArr[pr[0]] = 0;
                remArr[pr[1]] = 0;
            }
            return false;
        }
        return dfs(leftCount);
    }

    function countAncestorConflicts(pairCount, chosenPairs, pairDeck, rel) {
        var conflicts = 0;
        for (var k1 = 0; k1 < pairCount; k1++) {
            var d1 = pairDeck[k1];
            var a1 = chosenPairs[k1][0], b1 = chosenPairs[k1][1];
            for (var k2 = k1 + 1; k2 < pairCount; k2++) {
                var d2 = pairDeck[k2];
                if (d1.kind.id !== d2.kind.id || d1.isGold !== d2.isGold) continue;
                var a2 = chosenPairs[k2][0], b2 = chosenPairs[k2][1];
                if (rel.ancMap[a1][a2] || rel.ancMap[a2][a1] ||
                    rel.ancMap[a1][b2] || rel.ancMap[b2][a1] ||
                    rel.ancMap[b1][a2] || rel.ancMap[a2][b1] ||
                    rel.ancMap[b1][b2] || rel.ancMap[b2][b1]) {
                    conflicts++;
                }
            }
        }
        return conflicts;
    }

    // Phân lớp cặp trùng loại sang các dải bóc tách biệt để hạn chế tối đa bẫy 3 quân giống nhau cùng mở
    function buildBandedPairDeck(basePairs, r) {
        var byKey = {};
        basePairs.forEach(function (p) {
            var k = p.kind.id + (p.isGold ? '_G' : '_N');
            if (!byKey[k]) byKey[k] = [];
            byKey[k].push(p);
        });
        var bands = [];
        Object.keys(byKey).forEach(function (k) {
            var arr = byKey[k];
            for (var i = 0; i < arr.length; i++) {
                if (!bands[i]) bands[i] = [];
                bands[i].push(arr[i]);
            }
        });
        var deck = [];
        for (var b = 0; b < bands.length; b++) {
            shuffleArr(bands[b], r);
            for (var j = 0; j < bands[b].length; j++) deck.push(bands[b][j]);
        }
        return deck;
    }

    // Thuật toán sinh bàn Forward-Verified (Kiểm chứng chạy thử thực tế ngay lúc sinh bàn):
    // - 100% có đường giải bằng lối chơi tự nhiên (ưu tiên tầng trên & mở khóa), KHÔNG bao giờ sinh bàn bẫy RNG.
    // - Khử hoàn toàn xung đột 2 quân cùng loại chồng trực tiếp HOẶC bắc cầu nhiều tầng theo chiều dọc.
    // - Kiểm soát tỷ lệ không kẹt khi chơi thoải mái theo độ khó màn (Màn 1-2 ~100%, Màn 3-4 ~90%, Thường ~80%, Thử Thách ~70%).
    function assignSolvableKinds(targetTiles, kindPool, goldPairCount, rng, diffOpts) {
        var n = targetTiles.length;
        if (n % 2 !== 0) return false;
        var r = rng || Math.random;
        var pairCount = n / 2;
        var opts = diffOpts || {};
        var diff = (typeof opts.difficulty === 'number') ? Math.max(0, Math.min(1, opts.difficulty)) : 0.5;
        var tMin = (typeof opts.targetOpenMin === 'number') ? opts.targetOpenMin : 2;
        var tMax = (typeof opts.targetOpenMax === 'number') ? opts.targetOpenMax : 5;
        var rel = buildTileRelations(targetTiles);

        var basePairs = [];
        if (opts.exactPairs && Array.isArray(opts.exactPairs) && opts.exactPairs.length === pairCount) {
            basePairs = opts.exactPairs.map(function (p) { return { kind: p.kind, isGold: !!p.isGold }; });
        } else {
            var uniquePool = kindPool.slice();
            shuffleArr(uniquePool, r);
            var kindsForPairs = [];
            for (var i = 0; i < pairCount; i++) {
                kindsForPairs.push(uniquePool[i % uniquePool.length]);
            }
            var goldPairIndices = {};
            var gCount = Math.min(goldPairCount || 0, Math.floor(pairCount / 3));
            var candIndices = [];
            for (var p = 0; p < pairCount; p++) candIndices.push(p);
            shuffleArr(candIndices, r);
            for (var gi = 0; gi < gCount; gi++) goldPairIndices[candIndices[gi]] = true;
            for (var pk = 0; pk < pairCount; pk++) {
                basePairs.push({ kind: kindsForPairs[pk], isGold: !!goldPairIndices[pk] });
            }
        }

        var targetRandomRate = diff <= 0.25 ? 1.0 : (diff <= 0.55 ? 0.90 : (diff <= 0.80 ? 0.80 : 0.70));
        var randomTrials = 4;
        var maxCandidates = (n >= 84) ? 16 : 20;
        var bestAssign = null;
        var bestScore = Infinity;
        var foundCandidates = 0;

        for (var attempt = 0; attempt < 80 && foundCandidates < maxCandidates; attempt++) {
            var removed = new Uint8Array(n);
            var chosenPairs = [];
            var ok = true;

            for (var step = 0; step < pairCount; step++) {
                var free = [];
                for (var fi = 0; fi < n; fi++) if (isFreeFast(fi, removed, rel)) free.push(fi);
                if (free.length < 2) { ok = false; break; }

                // Bóc cân bằng giữa tầng cao & rìa ngoài tự nhiên như tay người chơi thật
                free.sort(function (u, v) {
                    var su = targetTiles[u].z * 1.15 + rel.covers[u].length * 0.45 + r() * 2.6;
                    var sv = targetTiles[v].z * 1.15 + rel.covers[v].length * 0.45 + r() * 2.6;
                    return sv - su;
                });
                var a = free[0];
                var cands = free.slice(1);
                var scored = cands.map(function (c) {
                    var dist = Math.abs(targetTiles[c].x - targetTiles[a].x) + Math.abs(targetTiles[c].y - targetTiles[a].y);
                    var zDiff = Math.abs(targetTiles[c].z - targetTiles[a].z);
                    var sameLayerBonus = (zDiff === 0) ? (1.6 - diff * 0.5) : (-zDiff * 0.9);
                    var spreadBonus = dist * (0.14 + diff * 0.26);
                    var adjPen = (zDiff === 0 && dist <= 2.2) ? (-2.8 * diff) : 0;
                    return { idx: c, sc: sameLayerBonus + spreadBonus + adjPen + r() * 2.8 };
                });
                scored.sort(function (u, v) { return v.sc - u.sc; });
                var topK = Math.min(scored.length, Math.max(2, Math.round(5 - diff * 1.5)));
                var b = scored[Math.floor(r() * topK)].idx;

                removed[a] = 1;
                removed[b] = 1;
                chosenPairs.push([a, b]);
            }

            if (!ok) continue;
            foundCandidates++;

            var pairDeck = buildBandedPairDeck(basePairs, r);

            // Khử hoàn toàn xung đột 2 quân giống nhau chồng trực tiếp HOẶC bắc cầu nhiều tầng theo chiều dọc
            for (var fixPass = 0; fixPass < 3; fixPass++) {
                var curC = countAncestorConflicts(pairCount, chosenPairs, pairDeck, rel);
                if (curC === 0) break;
                for (var k1 = 0; k1 < pairCount; k1++) {
                    var a1 = chosenPairs[k1][0], b1 = chosenPairs[k1][1];
                    var hasConflict = false;
                    for (var k2 = 0; k2 < pairCount; k2++) {
                        if (k1 === k2) continue;
                        if (pairDeck[k1].kind.id !== pairDeck[k2].kind.id || pairDeck[k1].isGold !== pairDeck[k2].isGold) continue;
                        var a2 = chosenPairs[k2][0], b2 = chosenPairs[k2][1];
                        if (rel.ancMap[a1][a2] || rel.ancMap[a2][a1] ||
                            rel.ancMap[a1][b2] || rel.ancMap[b2][a1] ||
                            rel.ancMap[b1][a2] || rel.ancMap[a2][b1] ||
                            rel.ancMap[b1][b2] || rel.ancMap[b2][b1]) {
                            hasConflict = true;
                            break;
                        }
                    }
                    if (hasConflict) {
                        for (var alt = 0; alt < pairCount; alt++) {
                            if (alt === k1 || pairDeck[alt].kind.id === pairDeck[k1].kind.id) continue;
                            var tSwap = pairDeck[k1]; pairDeck[k1] = pairDeck[alt]; pairDeck[alt] = tSwap;
                            var afterC = countAncestorConflicts(pairCount, chosenPairs, pairDeck, rel);
                            if (afterC < curC) { curC = afterC; break; }
                            pairDeck[alt] = pairDeck[k1]; pairDeck[k1] = tSwap;
                        }
                    }
                }
            }

            var tempAssign = new Array(n);
            var keys = new Array(n);
            for (var k = 0; k < pairCount; k++) {
                var pObj = pairDeck[k];
                var keyStr = pObj.kind.id + (pObj.isGold ? '_G' : '_N');
                tempAssign[chosenPairs[k][0]] = pObj;
                tempAssign[chosenPairs[k][1]] = pObj;
                keys[chosenPairs[k][0]] = keyStr;
                keys[chosenPairs[k][1]] = keyStr;
            }

            var zeroRem = new Uint8Array(n);
            var initOpen = countOpenPairsFast(keys, zeroRem, rel);
            if (initOpen < 1) continue;

            // Kiểm chứng chạy thử thực tế (Forward Playability Check)
            var smart1 = runPlayoutFast(targetTiles, keys, rel, 'smart', r);
            var smart2 = runPlayoutFast(targetTiles, keys, rel, 'smart_jitter', r);
            var randWins = 0;
            for (var rt = 0; rt < randomTrials; rt++) {
                if (runPlayoutFast(targetTiles, keys, rel, 'random', r).won) randWins++;
            }
            var randRate = randWins / randomTrials;
            var ancConflicts = countAncestorConflicts(pairCount, chosenPairs, pairDeck, rel);

            var penalty = ancConflicts * 50;
            if (!smart1.won) penalty += 300;
            if (!smart2.won) penalty += 120;
            if (randRate < targetRandomRate) penalty += (targetRandomRate - randRate) * 120;
            if (initOpen < tMin) penalty += (tMin - initOpen) * 10;
            else if (initOpen > tMax + 2) penalty += (initOpen - tMax - 2) * 2.5;

            if (penalty < bestScore) {
                bestScore = penalty;
                bestAssign = tempAssign;
                if (ancConflicts === 0 && smart1.won && smart2.won && randRate >= targetRandomRate && initOpen >= tMin) {
                    break;
                }
            }
        }

        if (bestAssign) {
            targetTiles.forEach(function (t, i) {
                t.kind = bestAssign[i].kind;
                t.isGold = bestAssign[i].isGold;
            });
            return true;
        }

        // Hình học các quân hiện tại bị khóa chồng cứng (VD: chỉ còn 2 quân đè thẳng lên nhau) -> báo false để gọi gỡ chồng!
        return false;
    }

    // Chọn cặp Gợi Ý thông minh (ưu tiên tầng trên/mở khóa & ĐƯỢC KIỂM CHỨNG CÒN ĐƯỜNG THẮNG, không bao giờ chỉ vào nước bẫy!)
    function pickSmartHintPair() {
        var active = tiles.filter(function (t) { return !t.removed; });
        if (active.length < 2) return null;
        var rel = buildTileRelations(active);
        var keys = active.map(function (t) { return t.kind.id + (t.isGold ? '_G' : '_N'); });
        var rem = new Uint8Array(active.length);
        var pairs = getMatchPairsFast(keys, rem, rel);
        if (!pairs.length) return null;

        var scored = pairs.map(function (pr) {
            return { pr: pr, sc: scoreStrategicMove(pr[0], pr[1], active, keys, rem, rel) };
        });
        scored.sort(function (a, b) { return b.sc - a.sc; });

        var checkLim = Math.min(4, scored.length);
        for (var i = 0; i < checkLim; i++) {
            var p = scored[i].pr;
            rem[p[0]] = 1; rem[p[1]] = 1;
            var ok = canSolveStateFast(active, keys, rel, rem, 100);
            rem[p[0]] = 0; rem[p[1]] = 0;
            if (ok) return [active[p[0]], active[p[1]]];
        }
        return [active[scored[0].pr[0]], active[scored[0].pr[1]]];
    }

    // Chẩn đoán nguyên nhân hết cặp mở: quét ngược tối đa 8 bước gần nhất để tìm bước sai thứ tự & cặp chiến thuật thay thế
    function analyzeDeadlockCause() {
        var activeCount = tiles.filter(function (t) { return !t.removed; }).length;
        var cacheKey = activeCount + '_' + historyStack.length;
        if (deadlockDiagCache && deadlockDiagCache.key === cacheKey) {
            return deadlockDiagCache.result;
        }

        var result = { stepsBack: 0, reason: '', suggestedPairIds: null, suggestedIsUpper: false };
        if (activeCount > 0 && historyStack.length > 0) {
            var maxBack = Math.min(8, historyStack.length);
            var relAll = buildTileRelations(tiles);
            var keysAll = tiles.map(function (t) { return (t.kind ? t.kind.id : '') + (t.isGold ? '_G' : '_N'); });
            var idToIdx = {};
            for (var idx = 0; idx < tiles.length; idx++) idToIdx[tiles[idx].id] = idx;

            var remSim = new Uint8Array(tiles.length);
            for (var i = 0; i < tiles.length; i++) remSim[i] = tiles[i].removed ? 1 : 0;

            for (var back = 1; back <= maxBack; back++) {
                var entry = historyStack[historyStack.length - back];
                if (!entry || !entry.a || !entry.b) break;
                var idxA = idToIdx[entry.a.id];
                var idxB = idToIdx[entry.b.id];
                if (typeof idxA !== 'number' || typeof idxB !== 'number') break;

                remSim[idxA] = 0;
                remSim[idxB] = 0;

                var candPairs = getMatchPairsFast(keysAll, remSim, relAll);
                var scored = [];
                for (var c = 0; c < candPairs.length; c++) {
                    var u = candPairs[c][0], v = candPairs[c][1];
                    // Bỏ qua đúng cặp gây kẹt mà người chơi vừa chọn ở bước đó
                    if ((u === idxA && v === idxB) || (u === idxB && v === idxA)) continue;
                    var sc = scoreStrategicMove(u, v, tiles, keysAll, remSim, relAll);
                    if (sc > -9000) scored.push({ u: u, v: v, sc: sc });
                }
                scored.sort(function (x, y) { return y.sc - x.sc; });

                var tryLim = Math.min(5, scored.length);
                var foundBetter = null;
                for (var ti = 0; ti < tryLim; ti++) {
                    var cand = scored[ti];
                    remSim[cand.u] = 1;
                    remSim[cand.v] = 1;
                    var solvable = canSolveStateFast(tiles, keysAll, relAll, remSim, 140);
                    remSim[cand.u] = 0;
                    remSim[cand.v] = 0;
                    if (solvable) {
                        foundBetter = cand;
                        break;
                    }
                }

                if (foundBetter) {
                    var betterZ = tiles[foundBetter.u].z + tiles[foundBetter.v].z;
                    var mistakeZ = tiles[idxA].z + tiles[idxB].z;
                    var betterCov = 0, mistakeCov = 0;
                    relAll.covers[foundBetter.u].forEach(function (ci) { if (!remSim[ci]) betterCov++; });
                    relAll.covers[foundBetter.v].forEach(function (ci) { if (!remSim[ci]) betterCov++; });
                    relAll.covers[idxA].forEach(function (ci) { if (!remSim[ci]) mistakeCov++; });
                    relAll.covers[idxB].forEach(function (ci) { if (!remSim[ci]) mistakeCov++; });

                    var reasonText = 'Còn cặp khác mở khóa được toàn bàn';
                    var isUpper = false;
                    if (betterZ > mistakeZ || (betterZ > 0 && betterCov > mistakeCov)) {
                        reasonText = 'Ưu tiên ghép cặp tầng trên trước để mở khóa';
                        isUpper = true;
                    } else if (betterCov > mistakeCov) {
                        reasonText = 'Nên ghép cặp đang đè nhiều thẻ hơn trước';
                        isUpper = true;
                    } else if (tiles[foundBetter.u].kind.id === tiles[idxA].kind.id) {
                        reasonText = 'Cùng biểu tượng nhưng nên chọn cặp mở nhiều đường hơn';
                    }

                    result = {
                        stepsBack: back,
                        reason: reasonText,
                        suggestedPairIds: [tiles[foundBetter.u].id, tiles[foundBetter.v].id],
                        suggestedIsUpper: isUpper
                    };
                    break;
                }
            }
        }

        deadlockDiagCache = { key: cacheKey, result: result };
        return result;
    }

    function showTacticalBannerTip(text, durationMs) {
        if (tacticalTipTimer) {
            clearTimeout(tacticalTipTimer);
            tacticalTipTimer = null;
        }
        tacticalTipText = text || '';
        var tipEl = document.getElementById('mj-lv1-tip');
        if (tipEl) {
            if (tacticalTipText) {
                tipEl.textContent = tacticalTipText;
                tipEl.style.display = 'block';
            } else {
                tipEl.textContent = 'Chạm 2 thẻ giống nhau trống cạnh để ghép';
                tipEl.style.display = 'none';
            }
        }
        if (tacticalTipText && durationMs > 0) {
            tacticalTipTimer = setTimeout(function () {
                tacticalTipTimer = null;
                tacticalTipText = '';
                var el = document.getElementById('mj-lv1-tip');
                if (el) {
                    el.textContent = 'Chạm 2 thẻ giống nhau trống cạnh để ghép';
                    el.style.display = 'none';
                }
            }, durationMs);
        }
    }

    function setBtn3sLabel(btnEl, label) {
        if (!btnEl) return;
        var span = btnEl.querySelector('.btn-3s-text');
        if (span) span.textContent = label;
        else btnEl.textContent = label;
    }

    // Lùi miễn phí đúng X bước về trạng thái còn đường giải & bật sáng ngay cặp chiến thuật cần ghép!
    function doFreeRollbackToSafeTurn() {
        var diag = analyzeDeadlockCause();
        if (!diag || diag.stepsBack <= 0 || historyStack.length < diag.stepsBack) {
            doShuffleRemaining(true);
            return;
        }
        var steps = diag.stepsBack;
        var totalGoldSub = 0;
        var totalCardsSub = 0;
        for (var i = 0; i < steps; i++) {
            var last = historyStack.pop();
            if (!last) break;
            last.a.removed = false;
            last.b.removed = false;
            last.a.revealedLocked = false;
            last.b.revealedLocked = false;
            totalGoldSub += (last.gain || 0);
            totalCardsSub += (last.cardsGain || 1);
        }
        levelGoldEarned = Math.max(0, levelGoldEarned - totalGoldSub);
        levelCardsEarned = Math.max(0, levelCardsEarned - totalCardsSub);
        playerCoins = Math.max(0, (playerCoins || 0) - totalGoldSub);
        if (typeof SAVE !== 'undefined' && SAVE) SAVE.coins = playerCoins;
        if (totalCardsSub > 0 && typeof window.rollbackCampQuestCards === 'function') {
            window.rollbackCampQuestCards(totalCardsSub);
        }
        breakComboChain();
        selectedTile = null;
        deadlockDiagCache = null;
        hintPairIds = Array.isArray(diag.suggestedPairIds) ? diag.suggestedPairIds.slice() : [];
        saveActiveBoardState(true);
        if (typeof updateUIStats === 'function') updateUIStats();
        syncCenterGoldImmediate();
        if (typeof playSound === 'function') playSound('hint');
        renderMahjongBoard();
        var tipMsg = diag.suggestedIsUpper
            ? ('Đã lùi ' + steps + ' bước · Ghép cặp tầng trên đang sáng trước nhé!')
            : ('Đã lùi ' + steps + ' bước · Ghép cặp đang sáng để mở khóa bàn!');
        showTacticalBannerTip(tipMsg, 4400);
        cheerCompanion('Ghép cặp đang sáng này trước để mở khóa đường thắng nhé!', false);
    }

    function getMatchablePairs() {
        var free = tiles.filter(function (t) { return !t.removed && isTileFreeInList(t, tiles); });
        var byKey = {};
        free.forEach(function (t) {
            var key = t.kind.id + (t.isGold ? '_G' : '_N');
            if (!byKey[key]) byKey[key] = [];
            byKey[key].push(t);
        });
        var pairs = [];
        Object.keys(byKey).forEach(function (k) {
            var g = byKey[k];
            for (var i = 0; i + 1 < g.length; i += 2) {
                pairs.push([g[i], g[i + 1]]);
            }
        });
        return pairs;
    }

    function formatSec(sec) {
        var m = Math.floor(sec / 60);
        var s = sec % 60;
        return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
    }

    // -------------------------------------------------------------------------
    // 9. CẬP NHẬT HUD & RENDER BÀN THẺ 2.5D
    // -------------------------------------------------------------------------
    var goldDisplayValue = 0;
    var goldRollRaf = null;
    var goldRollPending = false;

    function syncCenterGoldImmediate() {
        if (goldRollRaf) {
            cancelAnimationFrame(goldRollRaf);
            goldRollRaf = null;
        }
        goldRollPending = false;
        var liveCards = (typeof window.getLivePlayerCards === 'function')
            ? window.getLivePlayerCards()
            : ((typeof SAVE !== 'undefined' && SAVE && typeof SAVE.cards === 'number') ? Math.max(0, Math.floor(SAVE.cards)) : 0);
        goldDisplayValue = liveCards;
        var coinEl = document.getElementById('coin-val');
        if (coinEl) coinEl.innerText = goldDisplayValue.toLocaleString('vi-VN');
        var goldEl = document.getElementById('mj-gold-val');
        if (goldEl) goldEl.textContent = goldDisplayValue.toLocaleString('vi-VN');
    }

    function animateCenterGoldTick(targetVal, isBigGold) {
        var coinEl = document.getElementById('coin-val');
        var goldEl = document.getElementById('mj-gold-val');
        var bannerEl = document.getElementById('btn-coin-shop');
        var statEl = document.getElementById('mj-gold-stat');
        var liveCards = (typeof window.getLivePlayerCards === 'function')
            ? window.getLivePlayerCards()
            : ((typeof SAVE !== 'undefined' && SAVE && typeof SAVE.cards === 'number') ? Math.max(0, Math.floor(SAVE.cards)) : 0);
        var endVal = (typeof targetVal === 'number') ? targetVal : liveCards;
        goldRollPending = false;

        [bannerEl, statEl].forEach(function (el) {
            if (!el) return;
            el.classList.remove('is-gold-flash', 'is-gold-big');
            void el.offsetWidth;
            el.classList.add('is-gold-flash');
            if (isBigGold) el.classList.add('is-gold-big');
        });

        var startVal = goldDisplayValue;
        if (goldRollRaf) {
            cancelAnimationFrame(goldRollRaf);
            goldRollRaf = null;
        }
        if (startVal === endVal) {
            var formatted = endVal.toLocaleString('vi-VN');
            if (coinEl) coinEl.innerText = formatted;
            if (goldEl) goldEl.textContent = formatted;
            return;
        }

        var dur = 240;
        var t0 = performance.now();
        function step(now) {
            var p = Math.min(1, (now - t0) / dur);
            var eased = 1 - Math.pow(1 - p, 3);
            var cur = Math.round(startVal + (endVal - startVal) * eased);
            goldDisplayValue = cur;
            var txt = cur.toLocaleString('vi-VN');
            if (coinEl) coinEl.innerText = txt;
            if (goldEl) goldEl.textContent = txt;
            if (p < 1) {
                goldRollRaf = requestAnimationFrame(step);
            } else {
                goldDisplayValue = endVal;
                var finalTxt = endVal.toLocaleString('vi-VN');
                if (coinEl) coinEl.innerText = finalTxt;
                if (goldEl) goldEl.textContent = finalTxt;
                goldRollRaf = null;
            }
        }
        goldRollRaf = requestAnimationFrame(step);
    }

    function updateMahjongHud() {
        if (!currentSpec) return;
        var mSave = ensureMahjongSave();
        var modeLbl = document.getElementById('mj-mode-lbl');
        var titleEl = document.getElementById('mj-level-title');
        var pairsEl = document.getElementById('mj-matchable-count');
        var coinEl = document.getElementById('coin-val');
        var goldEl = document.getElementById('mj-gold-val');

        if (modeLbl) modeLbl.textContent = currentSpec.isDaily ? 'Thử thách' : 'Màn';
        if (titleEl) titleEl.textContent = currentSpec.isDaily ? 'Hôm nay' : String(currentSpec.level);
        var challengeTag = document.getElementById('mj-challenge-tag');
        if (challengeTag) {
            challengeTag.style.display = (!currentSpec.isDaily && currentSpec.isChallenge) ? 'inline-flex' : 'none';
        }
        var streakTag = document.getElementById('mj-streak-tag');
        var streakValEl = document.getElementById('mj-streak-val');
        if (streakTag) {
            var curStreak = mSave.winStreak || 0;
            var sBonus = getWinStreakBonusGoldPairs(curStreak);
            if (curStreak >= 2) {
                streakTag.style.display = 'inline-flex';
                if (streakValEl) streakValEl.textContent = '×' + curStreak + (sBonus > 0 ? (' · +' + sBonus + ' Thẻ×3') : '');
            } else {
                streakTag.style.display = 'none';
            }
        }

        var active = tiles.filter(function (t) { return !t.removed; });
        var pairs = getMatchablePairs();
        if (pairsEl) pairsEl.textContent = String(pairs.length);
        if (!goldRollPending && !goldRollRaf) {
            var liveCardsHud = (typeof window.getLivePlayerCards === 'function')
                ? window.getLivePlayerCards()
                : ((typeof SAVE !== 'undefined' && SAVE && typeof SAVE.cards === 'number') ? Math.max(0, Math.floor(SAVE.cards)) : 0);
            goldDisplayValue = liveCardsHud;
            var gTxt = goldDisplayValue.toLocaleString('vi-VN');
            if (coinEl) coinEl.innerText = gTxt;
            if (goldEl) goldEl.textContent = gTxt;
        }

        // Hiện gợi ý chiến thuật tạm thời (sau khi Lùi gỡ kẹt / Gợi ý) hoặc gợi ý Màn 1
        var tipEl = document.getElementById('mj-lv1-tip');
        if (tipEl) {
            if (tacticalTipText) {
                tipEl.textContent = tacticalTipText;
                tipEl.style.display = 'block';
            } else if (!currentSpec.isDaily && currentSpec.level === 1 && historyStack.length === 0 && active.length > 0) {
                tipEl.textContent = 'Chạm 2 thẻ giống nhau trống cạnh để ghép';
                tipEl.style.display = 'block';
            } else {
                tipEl.style.display = 'none';
            }
        }

        ['undo', 'shuffle', 'hint'].forEach(function (k) {
            var bdg = document.getElementById('mj-badge-' + k);
            if (!bdg) return;
            var cnt = mSave.boosters[k] || 0;
            if (cnt > 0) {
                bdg.textContent = String(cnt);
                bdg.classList.remove('is-ad');
            } else {
                bdg.textContent = '+QC';
                bdg.classList.add('is-ad');
            }
        });

        // Cập nhật Thanh Tiến Trình vật phẩm góc trên-trái màn Gameplay
        if (typeof window.updateCampQuestProgressUI === 'function') {
            window.updateCampQuestProgressUI();
        }

        // Banner chẩn đoán hết cặp mở (phân biệt rõ kẹt do thứ tự ghép & cho Lùi miễn phí về đúng nước mở)
        var deadBanner = document.getElementById('mj-deadlock-banner');
        if (deadBanner) {
            var isDeadlock = (active.length > 0 && pairs.length === 0);
            deadBanner.classList.toggle('is-show', isDeadlock);
            if (isDeadlock) {
                var diag = analyzeDeadlockCause();
                var titleElD = document.getElementById('mj-deadlock-title');
                var reasonElD = document.getElementById('mj-deadlock-reason');
                var btnRollback = document.getElementById('btn-mj-free-rollback');
                if (diag && diag.stepsBack > 0) {
                    if (titleElD) titleElD.textContent = 'Kẹt do thứ tự ghép bài!';
                    if (reasonElD) {
                        reasonElD.textContent = 'Cách đây ' + diag.stepsBack + ' bước còn đường giải · ' + diag.reason;
                    }
                    if (btnRollback) {
                        btnRollback.style.display = 'inline-flex';
                        setBtn3sLabel(btnRollback, 'Lùi ' + diag.stepsBack + ' bước');
                    }
                } else {
                    if (titleElD) titleElD.textContent = 'Hết cặp mở rồi!';
                    if (reasonElD) reasonElD.textContent = 'Xáo lại các thẻ còn lại miễn phí để chơi tiếp nhé';
                    if (btnRollback) btnRollback.style.display = 'none';
                }
            } else {
                deadlockDiagCache = null;
            }
        }

        if (typeof updateMyCampNotifyBadge === 'function') updateMyCampNotifyBadge();
    }

    function renderMahjongBoard() {
        var stage = document.getElementById('mj-board-stage');
        var wrap = document.getElementById('mj-board-wrap');
        if (!stage || !wrap) return;
        stage.innerHTML = '';
        stage.classList.toggle('torch-on', torchOn);

        var maxX = 0, maxY = 0;
        tiles.forEach(function (t) {
            if (t.x + 2 > maxX) maxX = t.x + 2;
            if (t.y + 2 > maxY) maxY = t.y + 2;
        });

        var unitW = TILE_W / 2;
        var unitH = TILE_H / 2;
        var boardW = maxX * unitW + 16;
        var boardH = maxY * unitH + 22;
        stage.style.width = boardW + 'px';
        stage.style.height = boardH + 'px';

        var screenEl = document.getElementById('mahjong-play-screen');
        var screenW = (screenEl && screenEl.clientWidth) ? screenEl.clientWidth : (wrap.clientWidth || 390);
        var screenH = (screenEl && screenEl.clientHeight) ? screenEl.clientHeight : (window.innerHeight || 780);

        var availW = Math.max(260, screenW - 22);
        var availH = Math.max(260, screenH - 252);
        var scale = Math.min(1.50, availW / boardW, availH / boardH);
        stage.style.transform = 'scale(' + scale.toFixed(3) + ')';
        wrap.style.height = Math.round(boardH * scale) + 'px';

        var sorted = tiles.slice().sort(function (a, b) {
            return (a.z - b.z) || (a.y - b.y) || (a.x - b.x);
        });

        sorted.forEach(function (t) {
            if (t.removed) return;
            var free = isTileFreeInList(t, tiles);
            // Khi quân từng bị bấm nhầm (tối) trở nên hợp lệ -> tự động bật sáng lại ngay!
            if (free && t.revealedLocked) t.revealedLocked = false;
            var el = document.createElement('div');
            el.className = 'mj-tile ' + (free ? 'is-free' : 'is-locked');
            if (!free && t.revealedLocked) el.classList.add('is-revealed-locked');
            if (t.z > 0) el.classList.add('is-elevated');
            if (t.isGold) el.classList.add('is-gold-tile');
            if (selectedTile && selectedTile.id === t.id) el.classList.add('is-selected');
            if (hintPairIds.indexOf(t.id) !== -1) el.classList.add('is-hint');
            else if (idleHintPairIds.indexOf(t.id) !== -1) el.classList.add('is-idle-hint');

            var px = 8 + t.x * unitW + t.z * LAYER_OX;
            var py = 14 + t.y * unitH + t.z * LAYER_OY;
            el.style.left = px + 'px';
            el.style.top = py + 'px';
            el.style.width = TILE_W + 'px';
            el.style.height = TILE_H + 'px';
            el.style.zIndex = String(t.z * 100 + t.y * 5 + t.x);
            el.dataset.tid = t.id;
            el.dataset.z = String(t.z);

            el.innerHTML =
                '<div class="mj-tile-bg"></div>' +
                '<img src="' + t.kind.src + '" class="mj-tile-item" alt="' + t.kind.name + '">' +
                (t.isGold ? '<span class="mj-gold-tag">×3</span>' : '');

            el.addEventListener('pointerdown', function (e) {
                if (e.pointerType === 'mouse' && e.button !== 0) return;
                if (e.cancelable) e.preventDefault();
                el._lastPdTs = performance.now();
                onTileClick(t, el);
            });
            el.addEventListener('click', function () {
                if (el._lastPdTs && (performance.now() - el._lastPdTs) < 500) return;
                onTileClick(t, el);
            });
            stage.appendChild(el);
            t.el = el;
        });

        updateMahjongHud();
        scheduleIdleGentleHint();
    }

    function clearIdleGentleHint() {
        if (idleHintTimer) {
            clearTimeout(idleHintTimer);
            idleHintTimer = null;
        }
        if (idleHintPairIds.length > 0) {
            idleHintPairIds = [];
            var stg = document.getElementById('mj-board-stage');
            if (stg) {
                stg.querySelectorAll('.mj-tile.is-idle-hint').forEach(function (n) {
                    n.classList.remove('is-idle-hint');
                });
            }
        }
    }

    // Tự động nháy sáng dịu 1 cặp đang mở sau 12 giây đứng yên (chống mỏi mắt, KHÔNG trừ lượt Gợi ý)
    function scheduleIdleGentleHint() {
        clearIdleGentleHint();
        if (levelCompletedFlag) return;
        idleHintTimer = setTimeout(function () {
            idleHintTimer = null;
            if (levelCompletedFlag) return;
            if (!document.body.classList.contains('is-mahjong-active')) return;
            if (document.getElementById('modal-overlay')) return;
            if (hintPairIds.length > 0) return;
            var pick = pickSmartHintPair();
            if (!pick) return;
            idleHintPairIds = [pick[0].id, pick[1].id];
            if (pick[0].el) pick[0].el.classList.add('is-idle-hint');
            if (pick[1].el) pick[1].el.classList.add('is-idle-hint');
        }, IDLE_GENTLE_HINT_MS);
    }

    var comboAnimHandle = null;
    var comboRewardDelayTimer = null;
    var COMBO_IMG_PATHS = [
        'assets/images_webp/mahjong/combo_1.webp',
        'assets/images_webp/mahjong/combo_2.webp',
        'assets/images_webp/mahjong/combo_3.webp',
        'assets/images_webp/mahjong/combo_4.webp',
        'assets/images_webp/mahjong/combo_5.webp',
        'assets/images_webp/mahjong/combo_6.webp',
        'assets/images_webp/mahjong/combo_7.webp',
        'assets/images_webp/mahjong/combo_8.webp'
    ];

    function preloadComboImages() {
        COMBO_IMG_PATHS.forEach(function (src) {
            var im = new Image();
            im.src = src;
        });
    }

    function hideComboBanner() {
        var wrap = document.getElementById('mj-combo-banner');
        if (comboRewardDelayTimer) {
            clearTimeout(comboRewardDelayTimer);
            comboRewardDelayTimer = null;
        }
        if (comboAnimHandle) {
            try { comboAnimHandle.cancel(); } catch (e) {}
            comboAnimHandle = null;
        }
        if (wrap) wrap.classList.remove('is-show');
    }

    // Cửa sổ thời gian nối Combo giảm tuyến tính từ 5.0s (cặp 1->2) xuống 2.5s (Combo 8+)
    // Cân đối theo nhịp thực tế trên màn toàn bộ quân sáng (cần thêm nhịp soi cạnh trống)
    function getComboWindowMs(currentChain) {
        var c = Math.max(1, currentChain || 1);
        var ratio = Math.min(1, (c - 1) / 7);
        return Math.round(5000 - ratio * 2500);
    }

    // Tính thưởng trực tiếp tại khoảnh khắc nổ Combo 2..8+ (chỉ Thẻ + Kim Cương ở Combo 6 / 8)
    function computeComboImmediateBonus(comboLv, lvScale) {
        if (!comboLv || comboLv < 2) return { cards: 0, gems: 0 };
        var sc = lvScale || 1;
        var baseCardMap = { 2: 1, 3: 1, 4: 2, 5: 3, 6: 4, 7: 5 };
        var rawC = comboLv >= 8 ? 6 : (baseCardMap[comboLv] || 1);
        var bonusCards = Math.max(1, Math.round(rawC * sc));
        var bonusGems = 0;
        if (comboLv >= 8 && !comboGem8Claimed) {
            comboGem8Claimed = true;
            bonusGems = 1;
        } else if (comboLv >= 6 && !comboGem6Claimed) {
            comboGem6Claimed = true;
            bonusGems = 1;
        }
        return { cards: bonusCards, gems: bonusGems };
    }

    function breakComboChain() {
        comboCount = 0;
        comboDeadlineTs = 0;
        if (comboTimerRaf) {
            clearTimeout(comboTimerRaf);
            comboTimerRaf = null;
        }
    }

    function penalizeComboTime(ms) {
        if (!comboDeadlineTs || comboCount < 1) return;
        comboDeadlineTs -= (ms || 400);
        var rem = comboDeadlineTs - performance.now();
        if (rem <= 0) {
            breakComboChain();
        } else {
            if (comboTimerRaf) clearTimeout(comboTimerRaf);
            comboTimerRaf = setTimeout(function () {
                comboTimerRaf = null;
                breakComboChain();
            }, Math.ceil(rem));
        }
    }

    // Đếm ngầm thời hạn nối Combo (không hiện thanh đếm để giữ cảm giác thư giãn, không gây áp lực)
    function startComboCountdown(durationMs) {
        if (comboTimerRaf) {
            clearTimeout(comboTimerRaf);
            comboTimerRaf = null;
        }
        comboWindowMs = Math.max(800, durationMs || 5000);
        comboDeadlineTs = performance.now() + comboWindowMs;
        comboTimerRaf = setTimeout(function () {
            comboTimerRaf = null;
            breakComboChain();
        }, comboWindowMs + 10);
    }

    // Bắn phần thưởng Combo (Thẻ / Kim Cương) bay thẳng lên phía trên từ chính chữ Combo!
    function spawnComboRewardRiseFx(cx, cy, bonus) {
        if (!bonus || (!bonus.cards && !bonus.gems)) return;
        document.querySelectorAll('.mj-combo-reward-pop').forEach(function (oldPop) {
            if (oldPop.parentNode) oldPop.remove();
        });
        var pop = document.createElement('div');
        pop.className = 'mj-combo-reward-pop';
        pop.style.left = cx + 'px';
        pop.style.top = (cy - 10) + 'px';
        var inner = '';
        if (bonus.cards > 0) {
            inner += '<span class="mj-combo-rw-chip is-card"><img src="assets/images_webp/mahjong/icon_mj_pairs.webp" alt="Thẻ"><span>+' + bonus.cards.toLocaleString('vi-VN') + '</span></span>';
        }
        if (bonus.gems > 0) {
            inner += '<span class="mj-combo-rw-chip is-gem"><img src="assets/images_webp/ui/icon_ruby.webp" alt="Kim cương"><span>+' + bonus.gems + '</span></span>';
        }
        pop.innerHTML = inner;
        document.body.appendChild(pop);
        setTimeout(function () { if (pop.parentNode) pop.remove(); }, 1020);
    }

    // Hiển thị chữ Combo 2..8+ không nền + bắn trực tiếp phần thưởng bay lên từ chữ Combo!
    function showComboBanner(count, comboBonus) {
        var wrap = document.getElementById('mj-combo-banner');
        var img = document.getElementById('mj-combo-img');
        if (!wrap || !img || !count || count < 2) return;

        var idx = Math.max(1, Math.min(COMBO_IMG_PATHS.length - 1, count - 1));
        img.src = COMBO_IMG_PATHS[idx];
        img.alt = count >= 8 ? 'Combo 8+' : ('Combo ' + count);

        if (comboAnimHandle) {
            try { comboAnimHandle.cancel(); } catch (e) {}
            comboAnimHandle = null;
        }

        wrap.classList.add('is-show');

        if (comboRewardDelayTimer) {
            clearTimeout(comboRewardDelayTimer);
            comboRewardDelayTimer = null;
        }
        if (comboBonus && (comboBonus.cards > 0 || comboBonus.gems > 0)) {
            comboRewardDelayTimer = setTimeout(function () {
                comboRewardDelayTimer = null;
                var rect = wrap.getBoundingClientRect();
                var cx = rect && rect.width ? (rect.left + rect.width * 0.5) : ((window.innerWidth || 412) * 0.5);
                var cy = rect && rect.height ? (rect.top + rect.height * 0.45) : 112;
                spawnComboRewardRiseFx(cx, cy, comboBonus);
                if (comboBonus.cards > 0) {
                    spawnFlyingCardToProgressBar(cx, cy, comboBonus.cards, count >= 5);
                }
            }, 130);
        }

        if (typeof img.animate === 'function') {
            comboAnimHandle = img.animate([
                // Xuất hiện: từ nhỏ mờ -> tăng tốc bật to rõ ràng (ease-out overshoot)
                { transform: 'scale(0.28) translateY(10px)', opacity: 0, offset: 0, easing: 'cubic-bezier(0.16, 0.92, 0.30, 1.26)' },
                { transform: 'scale(1.13) translateY(-2px)', opacity: 1, offset: 0.22, easing: 'ease-out' },
                { transform: 'scale(1.00) translateY(0px)',  opacity: 1, offset: 0.32, easing: 'ease-in-out' },
                // Giữ nổi nhẹ ở giữa cho mắt đọc rõ
                { transform: 'scale(1.04) translateY(-2px)', opacity: 1, offset: 0.68, easing: 'cubic-bezier(0.62, 0.02, 0.92, 0.22)' },
                // Biến mất: nhỏ & mờ dần có gia tốc (ease-in dốc dần)
                { transform: 'scale(0.16) translateY(-10px)', opacity: 0, offset: 1 }
            ], {
                duration: 1380,
                fill: 'forwards'
            });
            comboAnimHandle.onfinish = function () {
                wrap.classList.remove('is-show');
                comboAnimHandle = null;
            };
        } else {
            clearTimeout(wrap._hideTimer);
            wrap._hideTimer = setTimeout(function () {
                wrap.classList.remove('is-show');
            }, 1350);
        }
    }

    function spawnFixedFloatGold(cx, cy, cardsGain, isGoldPair) {
        var fx = document.createElement('div');
        fx.className = 'mj-float-fx is-fixed' + (isGoldPair ? ' is-gold' : '');
        fx.style.left = cx + 'px';
        fx.style.top = (cy - 18) + 'px';
        fx.innerHTML = '<span>+' + (cardsGain || 1).toLocaleString('vi-VN') + '</span><img src="assets/images_webp/mahjong/icon_mj_pairs.webp" alt="Thẻ">';
        document.body.appendChild(fx);
        setTimeout(function () { if (fx.parentNode) fx.remove(); }, 820);
    }

    function spawnMatchStarburst(cx, cy, isGoldPair) {
        var burst = document.createElement('div');
        burst.className = 'mj-burst-layer' + (isGoldPair ? ' is-gold' : '');
        burst.style.left = cx + 'px';
        burst.style.top = cy + 'px';

        // Vòng sáng va chạm (shockwave + flash core)
        var ring = document.createElement('div');
        ring.className = 'mj-burst-ring';
        burst.appendChild(ring);

        var flash = document.createElement('div');
        flash.className = 'mj-burst-flash';
        burst.appendChild(flash);

        // 6-8 ngôi sao nhỏ (dùng icon_star.webp của game) + 10-14 hạt lấp lánh bung tỏa rực rỡ
        var starCount = isGoldPair ? 10 : 7;
        for (var i = 0; i < starCount; i++) {
            var ang = (Math.PI * 2 * i) / starCount + (Math.random() - 0.5) * 0.3;
            var dist = (isGoldPair ? 76 : 58) + Math.random() * 28;
            var star = document.createElement('img');
            star.src = 'assets/images_webp/ui/icon_star.webp';
            star.className = 'mj-burst-star';
            star.style.setProperty('--tx', (Math.cos(ang) * dist).toFixed(1) + 'px');
            star.style.setProperty('--ty', (Math.sin(ang) * dist).toFixed(1) + 'px');
            star.style.setProperty('--rot', ((Math.random() > 0.5 ? 1 : -1) * (100 + Math.random() * 140)).toFixed(0) + 'deg');
            star.style.setProperty('--sz', (20 + Math.random() * 12).toFixed(0) + 'px');
            burst.appendChild(star);
        }

        var sparkCount = isGoldPair ? 14 : 10;
        for (var j = 0; j < sparkCount; j++) {
            var sang = (Math.PI * 2 * j) / sparkCount + 0.22;
            var sdist = 42 + Math.random() * 44;
            var dot = document.createElement('span');
            dot.className = 'mj-burst-spark';
            dot.style.setProperty('--tx', (Math.cos(sang) * sdist).toFixed(1) + 'px');
            dot.style.setProperty('--ty', (Math.sin(sang) * sdist).toFixed(1) + 'px');
            dot.style.background = (j % 2 === 0) ? '#ffe875' : (isGoldPair ? '#fff9c4' : '#7ef9b8');
            burst.appendChild(dot);
        }

        document.body.appendChild(burst);
        setTimeout(function () { if (burst.parentNode) burst.remove(); }, 620);
    }

    function createFlyingTileClone(tile, rect) {
        var clone = document.createElement('div');
        clone.className = 'mj-fly-tile' + (tile.isGold ? ' is-gold-tile' : '');
        clone.style.width = rect.width + 'px';
        clone.style.height = rect.height + 'px';
        clone.style.left = rect.left + 'px';
        clone.style.top = rect.top + 'px';
        clone.innerHTML =
            '<div class="mj-tile-bg"></div>' +
            '<img src="' + tile.kind.src + '" class="mj-tile-item" alt="">' +
            (tile.isGold ? '<span class="mj-gold-tag">×3</span>' : '');
        document.body.appendChild(clone);
        return clone;
    }

    // Hiệu ứng thẻ mini bay từ cặp vừa nổ lên biểu tượng Thẻ cạnh thanh tiến trình góc trên-trái
    function spawnFlyingCardToProgressBar(startX, startY, cardsGain, isGoldPair) {
        var barEl = document.getElementById('mj-quest-progress-bar');
        var cardIco = barEl ? barEl.querySelector('.mj-qp-card-ico') : null;
        var targetEl = cardIco || barEl;
        if (!targetEl) return;
        var tRect = targetEl.getBoundingClientRect();
        if (!tRect || (tRect.width === 0 && tRect.height === 0)) return;

        var tx = tRect.left + tRect.width * 0.5;
        var ty = tRect.top + tRect.height * 0.5;
        var tokenCount = Math.min(3, Math.max(1, cardsGain || 1));
        var landedAny = false;

        for (var i = 0; i < tokenCount; i++) {
            (function (idx) {
                var launchDelay = idx * 55;
                setTimeout(function () {
                    var tok = document.createElement('div');
                    tok.className = 'mj-card-fly-token' + (isGoldPair ? ' is-gold' : '');
                    tok.innerHTML = '<img src="assets/images_webp/mahjong/icon_mj_pairs.webp" alt="">';
                    var spreadX = (idx - (tokenCount - 1) * 0.5) * 18;
                    var sx = startX + spreadX;
                    var sy = startY - 6;
                    var cx = sx + (tx - sx) * 0.32 - (idx % 2 === 0 ? 34 : -22);
                    var cy = Math.min(sy, ty) + (sy - ty) * 0.25 - 24;

                    tok.style.left = sx + 'px';
                    tok.style.top = sy + 'px';
                    document.body.appendChild(tok);

                    var dur = 360;
                    var tStart = performance.now();
                    function step(now) {
                        var t = Math.min(1, (now - tStart) / dur);
                        var e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
                        var u = 1 - e;
                        var x = u * u * sx + 2 * u * e * cx + e * e * tx;
                        var y = u * u * sy + 2 * u * e * cy + e * e * ty;
                        var sc = t < 0.25 ? (0.7 + (t / 0.25) * 0.55) : (1.25 - ((t - 0.25) / 0.75) * 0.52);
                        var rot = (1 - t) * (idx % 2 === 0 ? -18 : 18);

                        tok.style.left = x + 'px';
                        tok.style.top = y + 'px';
                        tok.style.transform = 'translate(-50%, -50%) scale(' + sc.toFixed(3) + ') rotate(' + rot.toFixed(1) + 'deg)';
                        tok.style.opacity = t > 0.85 ? String(Math.max(0, (1 - t) / 0.15)) : '1';

                        if (t < 1) {
                            requestAnimationFrame(step);
                        } else {
                            if (tok.parentNode) tok.parentNode.removeChild(tok);
                            if (cardIco) {
                                cardIco.classList.remove('is-card-catch');
                                void cardIco.offsetWidth;
                                cardIco.classList.add('is-card-catch');
                            }
                            if (!landedAny) {
                                landedAny = true;
                                if (typeof window.updateCampQuestProgressUI === 'function') {
                                    window.updateCampQuestProgressUI({ pulse: true });
                                }
                                var pop = document.createElement('div');
                                pop.className = 'mj-qp-card-gain-pop' + (isGoldPair ? ' is-gold' : '');
                                pop.textContent = '+' + (cardsGain || 1);
                                pop.style.left = (tx + 12) + 'px';
                                pop.style.top = (ty - 4) + 'px';
                                document.body.appendChild(pop);
                                setTimeout(function () { if (pop.parentNode) pop.parentNode.removeChild(pop); }, 560);
                            }
                        }
                    }
                    requestAnimationFrame(step);
                }, launchDelay);
            })(i);
        }
    }

    // Hiệu ứng "Bay gặp nhau ở giữa": 2 quân bay cong mềm vào trung điểm -> va chạm nổ tia sáng -> thu nhỏ biến mất
    function playFlyMeetMatchFx(first, second, r1, r2, gain, isGoldPair, comboStep, cardsGain, fxOpts) {
        if (!r1 || !r2 || !r1.width || !r2.width) return;
        fxOpts = fxOpts || {};
        var isLastPair = !!fxOpts.isLastPair;
        var hasGemDrop = !!fxOpts.hasGemDrop;

        var c1 = createFlyingTileClone(first, r1);
        var c2 = createFlyingTileClone(second, r2);

        var sx1 = r1.left + r1.width * 0.5, sy1 = r1.top + r1.height * 0.5;
        var sx2 = r2.left + r2.width * 0.5, sy2 = r2.top + r2.height * 0.5;
        var vw = window.innerWidth || 412;
        var vh = window.innerHeight || 844;

        // Trung điểm giữa 2 quân, kéo nhẹ vào vùng giữa màn hình để mắt luôn nhìn rõ
        var midX = ((sx1 + sx2) * 0.5) * 0.72 + (vw * 0.5) * 0.28;
        var midY = ((sy1 + sy2) * 0.5) * 0.72 + (vh * 0.46) * 0.28;

        // Quân bên trái đáp sang trái tâm 1 chút, quân bên phải sang phải tâm 1 chút rồi va "cạch" vào giữa
        var leftFirst = (sx1 <= sx2);
        var sideGap = Math.min(26, r1.width * 0.36);
        var meetX1 = midX + (leftFirst ? -sideGap : sideGap);
        var meetX2 = midX + (leftFirst ? sideGap : -sideGap);

        // Điểm uốn đường cong Bezier nhẹ hướng lên trên để quỹ đạo bay bồng bềnh đẹp mắt
        var arcLift = Math.min(58, Math.max(26, Math.hypot(sx2 - sx1, sy2 - sy1) * 0.18));
        var ctrlX1 = (sx1 + meetX1) * 0.5 + (leftFirst ? -18 : 18);
        var ctrlY1 = Math.min(sy1, midY) - arcLift;
        var ctrlX2 = (sx2 + meetX2) * 0.5 + (leftFirst ? 18 : -18);
        var ctrlY2 = Math.min(sy2, midY) - arcLift;

        var flyDur = 190;
        var popDur = 145;
        var t0 = performance.now();
        var collided = false;

        function quadBezier(p0, p1, p2, t) {
            var u = 1 - t;
            return u * u * p0 + 2 * u * t * p1 + t * t * p2;
        }

        function tick(now) {
            var elapsed = now - t0;
            if (elapsed < flyDur) {
                var rawT = elapsed / flyDur;
                // Ease-out-back nhẹ lúc xuất phát rồi tăng tốc nhẹ lúc sắp va nhau
                var t = rawT < 0.5
                    ? 2 * rawT * rawT
                    : 1 - Math.pow(-2 * rawT + 2, 2) / 2;

                var x1 = quadBezier(sx1, ctrlX1, meetX1, t);
                var y1 = quadBezier(sy1, ctrlY1, midY, t);
                var x2 = quadBezier(sx2, ctrlX2, meetX2, t);
                var y2 = quadBezier(sy2, ctrlY2, midY, t);

                var tilt = Math.sin(t * Math.PI) * 9;
                var sc = 1.06 + Math.sin(t * Math.PI) * 0.08;

                c1.style.transform = 'translate3d(' + (x1 - sx1).toFixed(1) + 'px,' + (y1 - sy1).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ') rotate(' + (leftFirst ? -tilt : tilt).toFixed(1) + 'deg)';
                c2.style.transform = 'translate3d(' + (x2 - sx2).toFixed(1) + 'px,' + (y2 - sy2).toFixed(1) + 'px,0) scale(' + sc.toFixed(3) + ') rotate(' + (leftFirst ? tilt : -tilt).toFixed(1) + 'deg)';
                requestAnimationFrame(tick);
                return;
            }

            if (!collided) {
                collided = true;
                if (typeof playSound === 'function') {
                    if (isLastPair) {
                        playSound('match_final');
                    } else if (isGoldPair && !hasGemDrop) {
                        playSound('gold_match', comboStep);
                    } else {
                        playSound('match', { comboStep: comboStep, hasGemDrop: hasGemDrop });
                    }
                }
                spawnMatchStarburst(midX, midY, isGoldPair);
                spawnFixedFloatGold(midX, midY, cardsGain || 1, isGoldPair);
                spawnFlyingCardToProgressBar(midX, midY, cardsGain || 1, isGoldPair);
                animateCenterGoldTick(undefined, isGoldPair);
            }

            var popElapsed = elapsed - flyDur;
            if (popElapsed < popDur) {
                var pt = popElapsed / popDur;
                // Khoảnh khắc va chạm hơi nảy to rồi thu nhỏ tan biến vào tâm
                var pull = Math.min(1, pt * 1.45);
                var fx1 = meetX1 + (midX - meetX1) * pull;
                var fx2 = meetX2 + (midX - meetX2) * pull;
                var scPop = pt < 0.28 ? (1.12 + pt * 0.25) : Math.max(0.12, 1.19 * (1 - (pt - 0.28) / 0.72));
                var alpha = pt < 0.35 ? 1 : Math.max(0, 1 - (pt - 0.35) / 0.65);

                c1.style.opacity = alpha.toFixed(3);
                c2.style.opacity = alpha.toFixed(3);
                c1.style.transform = 'translate3d(' + (fx1 - sx1).toFixed(1) + 'px,' + (midY - sy1).toFixed(1) + 'px,0) scale(' + scPop.toFixed(3) + ')';
                c2.style.transform = 'translate3d(' + (fx2 - sx2).toFixed(1) + 'px,' + (midY - sy2).toFixed(1) + 'px,0) scale(' + scPop.toFixed(3) + ')';
                requestAnimationFrame(tick);
                return;
            }

            if (c1.parentNode) c1.remove();
            if (c2.parentNode) c2.remove();
        }

        requestAnimationFrame(tick);
    }

    var selectedAtTs = 0;

    function applySelectionVisual(newSelectedTile) {
        var stage = document.getElementById('mj-board-stage');
        if (stage) {
            stage.querySelectorAll('.mj-tile.is-selected, .mj-tile.is-hint').forEach(function (node) {
                node.classList.remove('is-selected', 'is-hint');
            });
        }
        selectedTile = newSelectedTile || null;
        selectedAtTs = selectedTile ? performance.now() : 0;
        if (selectedTile && selectedTile.el) {
            selectedTile.el.classList.remove('is-selected');
            void selectedTile.el.offsetWidth;
            selectedTile.el.classList.add('is-selected');
        }
    }

    // -------------------------------------------------------------------------
    // 10. TƯƠNG TÁC GHÉP CẶP, COMBO, KHÁM PHÁ CẨM NANG & CHIẾN THẮNG
    // -------------------------------------------------------------------------
    function recordTileDiscovered(itemId) {
        if (!itemId || typeof SAVE === 'undefined' || !SAVE) return;
        if (!SAVE.discovered || typeof SAVE.discovered !== 'object') SAVE.discovered = {};
        if (!SAVE.discovered[itemId]) {
            SAVE.discovered[itemId] = true;
            if (typeof updateBookBadge === 'function') updateBookBadge();
        }
    }

    function onTileClick(tile, el) {
        if (tile.removed || levelCompletedFlag) return;
        hintPairIds = [];
        if (tacticalTipText) showTacticalBannerTip('', 0);

        // Bất kỳ lần chạm nào cũng xóa gợi ý dịu 12s & đặt lại đồng hồ chờ
        scheduleIdleGentleHint();

        if (!isTileFreeInList(tile, tiles)) {
            if (typeof playSound === 'function') playSound('locked');
            penalizeComboTime(400);
            tile.revealedLocked = true;
            el.classList.add('is-revealed-locked');
            el.classList.remove('is-shake');
            void el.offsetWidth;
            el.classList.add('is-shake');
            saveActiveBoardState(false);
            return;
        }

        // Chạm quân thứ 1 -> nảy nhẹ 1.08x + phát sáng viền vàng/xanh nổi bật
        if (!selectedTile) {
            if (typeof playSound === 'function') playSound('select');
            applySelectionVisual(tile);
            return;
        }

        // Chạm lại chính quân đang chọn -> bỏ chọn (chặn lỗi 2 ngón chạm nhầm cùng 1 quân trong < 130ms)
        if (selectedTile.id === tile.id) {
            if ((performance.now() - selectedAtTs) < 130) return;
            if (typeof playSound === 'function') playSound('tile_tap');
            applySelectionVisual(null);
            return;
        }

        // Chạm quân thứ 2 KHỚP CẶP -> giải phóng bàn ngay lập tức & cho 2 quân bay gặp nhau ở giữa!
        if (selectedTile.kind.id === tile.kind.id && !!selectedTile.isGold === !!tile.isGold) {
            var first = selectedTile;
            var second = tile;
            var r1 = first.el ? first.el.getBoundingClientRect() : null;
            var r2 = second.el ? second.el.getBoundingClientRect() : null;
            selectedTile = null;

            // Âm phản hồi nhẹ tức thì khi bấm quân thứ 2 (âm chính tile_clack sẽ vang lúc 2 quân chạm nhau!)
            if (typeof playSound === 'function') playSound('tile_tap');

            var nowPerf = performance.now();
            var inWindow = (comboCount >= 1 && comboDeadlineTs > 0 && nowPerf <= comboDeadlineTs);
            comboCount = inWindow ? (comboCount + 1) : 1;
            lastMatchTs = Date.now();
            if (comboCount > maxCombo) maxCombo = comboCount;

            // Thưởng ghép cặp cơ bản bằng Thẻ (Cặp Vàng đặc biệt thưởng ×3 Thẻ, nhân theo hệ số màn chơi lvScale = 1.072^(lv-1))
            var lvScaleNow = (currentSpec && currentSpec.lvScale) ? currentSpec.lvScale : 1;
            var isGoldPair = !!first.isGold;
            var baseCardsGain = Math.max(1, Math.round((isGoldPair ? 3 : 1) * lvScaleNow));

            // Thưởng Combo cộng trực tiếp ngay khi nổ Combo 2..8+ (chỉ Thẻ + Kim Cương ở Combo 6 / 8)
            var comboBonus = (comboCount >= 2) ? computeComboImmediateBonus(comboCount, lvScaleNow) : { cards: 0, gems: 0 };
            var totalMatchCards = baseCardsGain + comboBonus.cards;

            levelCardsEarned += totalMatchCards;

            // Cộng Thẻ và Kim Cương (mốc Combo 6 / 8) vào tài khoản ngay tức thì
            if (comboBonus.gems > 0) {
                levelComboGemsEarned += comboBonus.gems;
                playerGems = (playerGems || 0) + comboBonus.gems;
                if (typeof SAVE !== 'undefined' && SAVE) SAVE.gems = playerGems;
                if (typeof updateUIStats === 'function') updateUIStats();
            }
            var hasVisualFly = !!(r1 && r2 && r1.width && r2.width);
            if (typeof window.advanceCampQuestCards === 'function') {
                window.advanceCampQuestCards(totalMatchCards, hasVisualFly ? { deferPulse: true, delayFlyOutMs: 560 } : {});
            }
            if (typeof saveGame === 'function') saveGame();

            // Chỉ hiện chữ Combo từ cặp liên tiếp thứ 2 trở đi + bắn trực tiếp thưởng bay lên từ chữ Combo!
            if (comboCount >= 2) {
                showComboBanner(comboCount, comboBonus);
            }

            if (comboBonus.gems > 0) {
                cheerCompanion('Combo ×' + comboCount + '! Rơi ngay +' + comboBonus.gems + ' Kim Cương!', true);
            } else if (isGoldPair) {
                cheerCompanion('Cặp Đặc Biệt ×3! +' + baseCardsGain.toLocaleString('vi-VN') + ' Thẻ!', true);
            } else if (comboCount >= 4) {
                var cheers = ['Tuyệt đỉnh!', 'Combo ×' + comboCount + '!', 'Tay nhanh quá bạn ơi!'];
                cheerCompanion(cheers[comboCount % cheers.length], true);
            } else if (Math.random() < 0.25) {
                cheerCompanion('Giỏi lắm!', false);
            }

            // Ghi nhận Cẩm nang & Nhiệm vụ ngày
            recordTileDiscovered(first.kind.id);
            var mSave = ensureMahjongSave();
            mSave.totalPairsMatched = (mSave.totalPairsMatched || 0) + 1;
            if (typeof recordDailyTaskProgress === 'function') {
                recordDailyTaskProgress('merge', 1);
            }

            // GIẢI PHÓNG NGAY LẬP TỨC ô trống trên bàn cờ để bấm cặp tiếp theo không phải chờ!
            historyStack.push({ a: first, b: second, gain: 0, cardsGain: totalMatchCards });
            first.removed = true;
            second.removed = true;
            renderMahjongBoard();

            var rem = tiles.filter(function (t) { return !t.removed; }).length;
            var isLastPair = (rem === 0);

            // Chạy hiệu ứng 2 quân bay cong gặp nhau ở giữa & nổ tia sáng + thẻ cơ bản bay lên thanh tiến trình
            if (r1 && r2 && r1.width && r2.width) {
                playFlyMeetMatchFx(first, second, r1, r2, baseCardsGain, isGoldPair, comboCount, baseCardsGain, {
                    isLastPair: isLastPair,
                    hasGemDrop: (comboBonus.gems > 0)
                });
            } else {
                animateCenterGoldTick(undefined, isGoldPair);
            }

            if (isLastPair) {
                clearActiveBoardState();
                breakComboChain();
                setTimeout(function () { onLevelWin(); }, 480);
            } else {
                saveActiveBoardState(true);
                startComboCountdown(getComboWindowMs(comboCount));
            }
        } else {
            // Chọn quân thứ 2 không khớp cặp -> đứt chuỗi Combo ngay (buộc ngắm chuẩn để giữ Combo!)
            breakComboChain();
            if (typeof playSound === 'function') playSound('select');
            applySelectionVisual(tile);
        }
    }

    function onLevelWin() {
        if (levelCompletedFlag) return;
        levelCompletedFlag = true;
        clearInterval(timerHandle);
        clearIdleGentleHint();
        breakComboChain();

        var spec = currentSpec;
        clearActiveBoardState();
        var elapsedSec = Math.max(1, Math.floor((Date.now() - startTs) / 1000));
        var mSave = ensureMahjongSave();
        mSave.winStreak = (mSave.winStreak || 0) + 1;
        var newWinStreak = mSave.winStreak;
        var nextStreakBonusPairs = getWinStreakBonusGoldPairs(newWinStreak);
        var pairCount = Math.max(1, Math.round((spec.coords ? spec.coords.length : 24) / 2));

        // Đánh giá hiệu suất tốc độ qua màn (phần thưởng Combo đã cộng trực tiếp ngay trong ván khi nổ Combo!)
        var parSec = Math.round(pairCount * 2.8 + 12);
        var speedMult = 1.0;
        var speedLabel = '';
        if (elapsedSec <= Math.round(parSec * 0.75)) {
            speedMult = 1.25;
            speedLabel = 'Thần tốc';
        } else if (elapsedSec <= Math.round(parSec * 1.05)) {
            speedMult = 1.12;
            speedLabel = 'Nhanh';
        }

        // 1. Thẻ thưởng qua màn (Thẻ Combo đã cộng trực tiếp trong levelCardsEarned) + Độ Ấm Áp Trại (Cozy Buff +5..+20%)
        var winLvScale = (spec && spec.lvScale) ? spec.lvScale : 1;
        var baseClearCards = Math.max(10, Math.round((10 + pairCount * 0.26) * winLvScale * (spec.isChallenge ? 1.35 : 1)));
        var clearBonusCards = Math.round(baseClearCards * speedMult);
        var cozyInfo = (typeof window.getCampCozyBuffInfo === 'function') ? window.getCampCozyBuffInfo() : { totalPct: 0 };
        var cozyPct = (cozyInfo && cozyInfo.totalPct > 0) ? cozyInfo.totalPct : 0;
        var baseTotalCards = levelCardsEarned + clearBonusCards;
        var cozyBonusCards = cozyPct > 0 ? Math.max(1, Math.round(baseTotalCards * (cozyPct / 100))) : 0;
        var addEndCards = clearBonusCards + cozyBonusCards;
        var totalCards = baseTotalCards + cozyBonusCards;

        // 2. Kim Cương: phần thưởng mốc màn (spec.rewardGems) + Kim Cương đã rơi trực tiếp từ Combo 6 / 8 trong ván
        var clearGemsOnly = spec.rewardGems || 0;
        var totalGems = clearGemsOnly + levelComboGemsEarned;
        var unlockedTrophyMilestones = [];

        if (spec.level > mSave.highestCleared) {
            mSave.highestCleared = spec.level;
            if (typeof window.checkAndGrantDailyTrophyMilestones === 'function') {
                unlockedTrophyMilestones = window.checkAndGrantDailyTrophyMilestones();
                playerGems = SAVE.gems;
            }
        }
        mSave.level = Math.max(mSave.level, spec.level + 1);

        playerGems += clearGemsOnly;
        SAVE.gems = playerGems;
        if (typeof window.flushCampQuestAnimQueue === 'function') {
            window.flushCampQuestAnimQueue();
        }
        if (typeof window.advanceCampQuestCards === 'function') {
            window.advanceCampQuestCards(addEndCards, { silentFly: true });
        }
        syncCenterGoldImmediate();

        // Cộng EXP để mở Rương Thưởng Cấp Độ (silent vì ngay dưới sẽ phát âm thắng màn win duy nhất)
        if (typeof addPlayerExp === 'function') {
            addPlayerExp(spec.rewardExp || 120, function (newLv) {
                if (typeof triggerLevelUp === 'function') triggerLevelUp(newLv, { silent: true });
            });
        }

        if (typeof saveGame === 'function') saveGame(true);
        if (typeof updateUIStats === 'function') updateUIStats();
        if (typeof updateStarChestUI === 'function') updateStarChestUI();
        if (typeof updateMyCampNotifyBadge === 'function') updateMyCampNotifyBadge();
        updateMahjongHud();

        if (typeof playSound === 'function') playSound('level_win');
        cheerCompanion('Thắng rồi! Mang Thẻ về dựng Trại thôi!', true);

        showVictoryModal({
            spec: spec,
            totalCards: totalCards,
            totalGems: totalGems,
            rareGemBonus: levelComboGemsEarned,
            speedLabel: speedLabel,
            cozyPct: cozyPct,
            cozyBonusCards: cozyBonusCards,
            unlockedTrophyMilestones: unlockedTrophyMilestones,
            elapsedSec: elapsedSec,
            maxCombo: maxCombo,
            winStreak: newWinStreak,
            nextStreakBonusPairs: nextStreakBonusPairs
        });
    }

    function showVictoryModal(info) {
        if (typeof createModal !== 'function') return;
        var bEl = document.getElementById('mj-npc-bubble');
        if (bEl) bEl.classList.remove('is-show');

        var trophyMilestoneHtml = '';
        if (info.unlockedTrophyMilestones && info.unlockedTrophyMilestones.length > 0) {
            var ms = info.unlockedTrophyMilestones[info.unlockedTrophyMilestones.length - 1];
            trophyMilestoneHtml =
                '<div class="mj-win-trophy-milestone">' +
                    '<span>Đạt mốc ' + ms.label + ': +' + ms.gems + ' KC &amp; mở Avatar ' + ms.avatarTitle + '!</span>' +
                '</div>';
        }

        var titleStr = 'HOÀN THÀNH ' + info.spec.title + '!';
        var cardsVal = info.totalCards || 0;

        var html =
            '<div class="mj-win-body">' +
                '<div class="mj-win-stars">' +
                    '<img src="assets/images_webp/ui/icon_star.webp" class="mj-win-star-img" alt="">' +
                    '<img src="assets/images_webp/ui/icon_star.webp" class="mj-win-star-img is-big" alt="">' +
                    '<img src="assets/images_webp/ui/icon_star.webp" class="mj-win-star-img" alt="">' +
                '</div>' +
                '<div class="mj-win-rewards">' +
                    '<div class="mj-win-chip is-card-chip"><img src="assets/images_webp/mahjong/icon_mj_pairs.webp" alt="Thẻ"><span>+' + cardsVal.toLocaleString('vi-VN') + '</span></div>' +
                    (info.totalGems > 0 ? '<div class="mj-win-chip"><img src="assets/images_webp/ui/icon_ruby.webp" alt="Kim cương"><span>+' + info.totalGems + '</span></div>' : '') +
                '</div>' +
                '<div class="mj-win-meta">' +
                    '<span><img src="assets/images_webp/mahjong/icon_mj_clock.webp" alt=""> ' + formatSec(info.elapsedSec) + '</span>' +
                    '<span><img src="assets/images_webp/mahjong/icon_mj_flame.webp" alt=""> Combo ×' + info.maxCombo + '</span>' +
                    (info.winStreak >= 2 ? ('<span><img src="assets/images_webp/mahjong/icon_mj_flame.webp" alt=""> Chuỗi ×' + info.winStreak + '</span>') : '') +
                '</div>' +
                trophyMilestoneHtml +
                '<div class="mj-win-actions-stack">' +
                    '<button type="button" class="btn-3s btn-orange size-44 mj-win-wide-btn" id="btn-mj-win-x2">QC Nhân Đôi (+' + cardsVal.toLocaleString('vi-VN') + ' Thẻ)</button>' +
                    '<div class="mj-win-btn-row">' +
                        '<button type="button" class="btn-3s btn-blue size-44 mj-win-half-btn" id="btn-mj-win-camp">Về Trại</button>' +
                        '<button type="button" class="btn-3s btn-green size-44 mj-win-half-btn" id="btn-mj-win-next">Màn tiếp</button>' +
                    '</div>' +
                '</div>' +
            '</div>';

        var overlay = createModal(html, 'mj-win-modal kem-wood-modal no-close-modal', titleStr);
        var btnX2 = overlay.querySelector('#btn-mj-win-x2');
        var btnCamp = overlay.querySelector('#btn-mj-win-camp');
        var btnNext = overlay.querySelector('#btn-mj-win-next');

        if (btnX2) {
            btnX2.onclick = function (e) {
                if (e) e.stopPropagation();
                if (btnX2.disabled) return;
                if (typeof simulateWatchAd === 'function') {
                    simulateWatchAd('Nhân Đôi Thưởng (+' + cardsVal.toLocaleString('vi-VN') + ' Thẻ)', function () {
                        if (cardsVal > 0 && typeof window.advanceCampQuestCards === 'function') {
                            window.advanceCampQuestCards(cardsVal, { silentFly: true });
                        }
                        saveGame(true);
                        updateUIStats();
                        syncCenterGoldImmediate();
                        playSound('coin');
                        spawnFlyingCurrency(btnX2, 'cards', cardsVal);
                        btnX2.disabled = true;
                        btnX2.classList.remove('btn-orange');
                        btnX2.classList.add('btn-gray');
                        var txtSpan = btnX2.querySelector('.btn-3s-text');
                        if (txtSpan) txtSpan.textContent = 'Đã nhận ×2 Thẻ!';
                    });
                }
            };
        }

        if (btnCamp) {
            btnCamp.onclick = function (e) {
                if (e) e.stopPropagation();
                closeModal();
                if (typeof openMyCamp === 'function') {
                    openMyCamp({
                        onSwapped: function () {
                            startMahjongLevel(ensureMahjongSave().level, false);
                        }
                    });
                } else {
                    startMahjongLevel(ensureMahjongSave().level, false);
                }
            };
        }

        if (btnNext) {
            btnNext.onclick = function (e) {
                if (e) e.stopPropagation();
                closeModal();
                startMahjongLevel(ensureMahjongSave().level, false);
            };
        }
    }

    // -------------------------------------------------------------------------
    // 11. KHỞI TẠO MÀN CHƠI & 4 NÚT TRỢ GIÚP (LÙI, XÁO, GỢI Ý, SOI MỞ)
    // -------------------------------------------------------------------------
    // Lưu / Khôi phục bố cục & trạng thái bàn đang chơi để tải lại trang KHÔNG bị đảo quân (chỉ đổi khi nhấn Xáo thẻ)
    function findKindById(kindId) {
        if (!kindId) return null;
        for (var i = 0; i < TILE_POOL.length; i++) {
            if (TILE_POOL[i].id === kindId) return TILE_POOL[i];
        }
        return null;
    }

    function saveActiveBoardState(immediate) {
        if (!currentSpec || !Array.isArray(tiles) || !tiles.length || levelCompletedFlag) return;
        var activeLeft = 0;
        for (var i = 0; i < tiles.length; i++) {
            if (!tiles[i].removed) activeLeft++;
        }
        if (activeLeft <= 0) return;
        var mSave = ensureMahjongSave();
        mSave.savedBoard = {
            level: currentSpec.level,
            isDaily: !!currentSpec.isDaily,
            dailyKey: currentSpec.isDaily ? ((typeof todayKey === 'function') ? todayKey() : '') : '',
            layoutName: currentSpec.subtitle || '',
            tiles: tiles.map(function (t) {
                return {
                    id: t.id,
                    x: t.x,
                    y: t.y,
                    z: t.z,
                    kindId: t.kind ? t.kind.id : '',
                    isGold: !!t.isGold,
                    removed: !!t.removed,
                    revealedLocked: !!t.revealedLocked
                };
            }),
            history: historyStack.map(function (h) {
                return {
                    aId: h.a ? h.a.id : '',
                    bId: h.b ? h.b.id : '',
                    gain: h.gain || 0,
                    cardsGain: h.cardsGain || 1
                };
            }),
            levelGoldEarned: levelGoldEarned || 0,
            levelCardsEarned: levelCardsEarned || 0,
            levelComboGemsEarned: levelComboGemsEarned || 0,
            maxCombo: maxCombo || 1,
            comboGem6Claimed: !!comboGem6Claimed,
            comboGem8Claimed: !!comboGem8Claimed,
            elapsedSec: Math.max(0, Math.floor((Date.now() - (startTs || Date.now())) / 1000))
        };
        if (typeof saveGame === 'function') saveGame(!!immediate);
    }

    function clearActiveBoardState() {
        var mSave = ensureMahjongSave();
        if (mSave && mSave.savedBoard) {
            mSave.savedBoard = null;
        }
    }

    function tryRestoreSavedBoard(spec) {
        var mSave = ensureMahjongSave();
        var sb = mSave ? mSave.savedBoard : null;
        if (!sb || typeof sb !== 'object' || !Array.isArray(sb.tiles) || !sb.tiles.length) return false;
        if (sb.level !== spec.level || !!sb.isDaily !== !!spec.isDaily) return false;
        if (spec.isDaily) {
            var curDay = (typeof todayKey === 'function') ? todayKey() : '';
            if (sb.dailyKey !== curDay) return false;
        }
        if (sb.tiles.length !== spec.coords.length) return false;

        var restoredTiles = [];
        var byId = {};
        var activeCount = 0;
        for (var i = 0; i < sb.tiles.length; i++) {
            var st = sb.tiles[i];
            var kindObj = findKindById(st && st.kindId);
            if (!st || !kindObj) return false;
            var obj = {
                id: st.id || ('t_' + i),
                x: Number(st.x),
                y: Number(st.y),
                z: Number(st.z),
                kind: kindObj,
                isGold: !!st.isGold,
                removed: !!st.removed,
                revealedLocked: !!st.revealedLocked,
                el: null
            };
            if (!obj.removed) activeCount++;
            restoredTiles.push(obj);
            byId[obj.id] = obj;
        }
        if (activeCount < 2 || (activeCount % 2) !== 0) return false;

        tiles = restoredTiles;
        historyStack = [];
        if (Array.isArray(sb.history)) {
            sb.history.forEach(function (h) {
                if (h && byId[h.aId] && byId[h.bId]) {
                    historyStack.push({
                        a: byId[h.aId],
                        b: byId[h.bId],
                        gain: Number(h.gain) || 0,
                        cardsGain: Number(h.cardsGain) || 1
                    });
                }
            });
        }
        levelGoldEarned = Number(sb.levelGoldEarned) || 0;
        levelCardsEarned = Number(sb.levelCardsEarned) || 0;
        levelComboGemsEarned = Number(sb.levelComboGemsEarned) || 0;
        maxCombo = Math.max(1, Number(sb.maxCombo) || 1);
        comboGem6Claimed = !!sb.comboGem6Claimed;
        comboGem8Claimed = !!sb.comboGem8Claimed;
        var prevSec = Math.max(0, Number(sb.elapsedSec) || 0);
        startTs = Date.now() - prevSec * 1000;
        return true;
    }

    function startMahjongLevel(lvNum, isDaily, startOpts) {
        startOpts = startOpts || {};
        var mSave = ensureMahjongSave();
        var targetLv = Math.max(1, parseInt(lvNum, 10) || mSave.level || 1);
        currentSpec = getLevelSpec(targetLv, !!isDaily);

        levelCompletedFlag = false;
        selectedTile = null;
        historyStack = [];
        hintPairIds = [];
        deadlockDiagCache = null;
        showTacticalBannerTip('', 0);
        clearIdleGentleHint();
        breakComboChain();
        maxCombo = 1;
        lastMatchTs = 0;
        comboGem6Claimed = false;
        comboGem8Claimed = false;
        levelGoldEarned = 0;
        levelCardsEarned = 0;
        levelComboGemsEarned = 0;

        hideComboBanner();
        syncCenterGoldImmediate();

        // Đồng bộ NPC đồng hành (ưu tiên thú cưng người chơi chọn ở Shop, hoặc NPC của Chương)
        var petToShow = (SAVE && SAVE.activePet) ? SAVE.activePet : currentSpec.chapter.petId;
        setCompanionPet(petToShow);
        startCompanionLoop();

        var didRestore = !startOpts.forceNew && tryRestoreSavedBoard(currentSpec);
        if (!didRestore) {
            var rng = currentSpec.seed ? createSeededRng(currentSpec.seed) : Math.random;
            // Mở rộng dải icon mượt theo cấp màn để Màn 4+ có độ đa dạng cao, tránh lặp icon quá nhiều
            var maxPoolLen = Math.min(TILE_POOL.length, Math.max(currentSpec.kindCount + 2, 10 + currentSpec.chapter.id * 5));
            var poolSlice = TILE_POOL.slice(0, Math.min(TILE_POOL.length, maxPoolLen));
            var pickedKinds = shuffleArr(poolSlice.slice(), rng).slice(0, currentSpec.kindCount);

            tiles = currentSpec.coords.map(function (c, idx) {
                return {
                    id: 't_' + idx,
                    x: c[0],
                    y: c[1],
                    z: c[2],
                    kind: null,
                    isGold: false,
                    removed: false,
                    revealedLocked: false,
                    el: null
                };
            });
            var assignedOk = assignSolvableKinds(tiles, pickedKinds, currentSpec.goldPairs, rng, {
                difficulty: currentSpec.difficulty,
                targetOpenMin: currentSpec.targetOpenMin,
                targetOpenMax: currentSpec.targetOpenMax
            });
            if (!assignedOk) {
                assignedOk = assignSolvableKinds(tiles, pickedKinds, currentSpec.goldPairs, Math.random, {
                    difficulty: 0.1,
                    targetOpenMin: 1,
                    targetOpenMax: 6
                });
                if (!assignedOk) {
                    flattenTilesToSolvableGrid(tiles);
                    assignSolvableKinds(tiles, pickedKinds, currentSpec.goldPairs, Math.random, {
                        difficulty: 0.1,
                        targetOpenMin: 1,
                        targetOpenMax: 6
                    });
                }
            }
            startTs = Date.now();
            saveActiveBoardState(true);
        }

        clearInterval(timerHandle);
        var timeEl = document.getElementById('mj-timer-val');
        if (timeEl) timeEl.textContent = formatSec(Math.max(0, Math.floor((Date.now() - startTs) / 1000)));
        timerHandle = setInterval(function () {
            if (levelCompletedFlag) return;
            var campScreen = document.getElementById('my-camp-screen');
            if (campScreen && campScreen.style.display !== 'none') return;
            var tEl = document.getElementById('mj-timer-val');
            if (tEl) tEl.textContent = formatSec(Math.floor((Date.now() - startTs) / 1000));
        }, 1000);

        cheerCompanion(currentSpec.isDaily ? 'Thử thách hôm nay thưởng 5 Kim Cương!' : currentSpec.chapter.greeting, false);
        renderMahjongBoard();
        if (!currentSpec.isDaily && !didRestore) {
            maybeShowChapterTransitionCard(currentSpec.chapter);
        }
    }

    function useBoosterWithAdFallback(key, label, onExecute) {
        var mSave = ensureMahjongSave();
        if ((mSave.boosters[key] || 0) > 0) {
            mSave.boosters[key]--;
            saveGame();
            onExecute();
            updateMahjongHud();
            return;
        }
        if (typeof simulateWatchAd === 'function') {
            simulateWatchAd('Xem QC nhận +2 ' + label, function () {
                mSave.boosters[key] = (mSave.boosters[key] || 0) + 2;
                mSave.boosters[key]--;
                saveGame();
                onExecute();
                updateMahjongHud();
                if (typeof showToast === 'function') showToast('Đã nạp +2 ' + label + '!');
            });
        }
    }

    function doShuffleRemaining(isFree) {
        var active = tiles.filter(function (t) { return !t.removed; });
        if (active.length < 2) return;

        var runShuffle = function () {
            // Gom đúng các cặp còn lại để xáo bảo toàn số cặp vàng & icon
            var pairBuckets = {};
            active.forEach(function (t) {
                var k = t.kind.id + (t.isGold ? '_G' : '_N');
                if (!pairBuckets[k]) pairBuckets[k] = { kind: t.kind, isGold: t.isGold, count: 0 };
                pairBuckets[k].count++;
            });
            var exactPairs = [];
            Object.keys(pairBuckets).forEach(function (k) {
                var b = pairBuckets[k];
                var pc = Math.floor(b.count / 2);
                for (var i = 0; i < pc; i++) {
                    exactPairs.push({ kind: b.kind, isGold: b.isGold });
                }
            });
            var shDiff = currentSpec ? Math.max(0.2, (currentSpec.difficulty || 0.5) * 0.55) : 0.35;
            var ok = assignSolvableKinds(active, TILE_POOL.slice(0, 8), 0, Math.random, {
                difficulty: shDiff,
                targetOpenMin: 1,
                targetOpenMax: 5,
                exactPairs: exactPairs
            });
            // Nếu các quân còn lại đang tự chồng thẳng đứng lên nhau (VD: 2 quân đè lên nhau không thể bóc) -> dàn phẳng ra z=0!
            if (!ok || getMatchablePairs().length === 0) {
                flattenTilesToSolvableGrid(active);
                assignSolvableKinds(active, TILE_POOL.slice(0, 8), 0, Math.random, {
                    difficulty: 0.15,
                    targetOpenMin: 1,
                    targetOpenMax: 5,
                    exactPairs: exactPairs
                });
            }
            active.forEach(function (t) { t.revealedLocked = false; });
            selectedTile = null;
            hintPairIds = [];
            deadlockDiagCache = null;
            breakComboChain();
            showTacticalBannerTip('', 0);
            saveActiveBoardState(true);
            if (typeof playSound === 'function') playSound('shuffle');
            cheerCompanion('Xáo mới rồi, dễ nhìn hơn hẳn!', false);
            renderMahjongBoard();
        };

        if (isFree) runShuffle();
        else useBoosterWithAdFallback('shuffle', 'Xáo thẻ', runShuffle);
    }

    function doUndo() {
        if (!historyStack.length) {
            if (typeof playSound === 'function') playSound('mismatch');
            cheerCompanion('Chưa có bước nào để lùi!', false);
            return;
        }
        useBoosterWithAdFallback('undo', 'Lùi bước', function () {
            var last = historyStack.pop();
            last.a.removed = false;
            last.b.removed = false;
            last.a.revealedLocked = false;
            last.b.revealedLocked = false;
            levelGoldEarned = Math.max(0, levelGoldEarned - last.gain);
            levelCardsEarned = Math.max(0, levelCardsEarned - (last.cardsGain || 1));
            playerCoins = Math.max(0, (playerCoins || 0) - last.gain);
            if (typeof SAVE !== 'undefined' && SAVE) SAVE.coins = playerCoins;
            if (typeof window.rollbackCampQuestCards === 'function') window.rollbackCampQuestCards(last.cardsGain || 1);
            saveActiveBoardState(true);
            if (typeof updateUIStats === 'function') updateUIStats();
            syncCenterGoldImmediate();
            selectedTile = null;
            hintPairIds = [];
            deadlockDiagCache = null;
            breakComboChain();
            if (typeof playSound === 'function') playSound('click');
            renderMahjongBoard();
        });
    }

    function doHint() {
        var pick = pickSmartHintPair();
        if (!pick) {
            doShuffleRemaining(true);
            return;
        }
        useBoosterWithAdFallback('hint', 'Gợi ý', function () {
            hintPairIds = [pick[0].id, pick[1].id];
            selectedTile = null;
            if (typeof playSound === 'function') playSound('hint');
            if ((pick[0].z + pick[1].z) > 0) {
                showTacticalBannerTip('Mẹo: Ưu tiên ghép cặp tầng trên đang sáng để mở thêm thẻ dưới!', 3400);
                cheerCompanion('Ghép cặp tầng trên này trước sẽ mở nhiều đường đi!', false);
            } else {
                cheerCompanion('Cặp sáng này đang mở đường tốt nhất nè!', false);
            }
            renderMahjongBoard();
        });
    }

    function doToggleTorch(btnEl) {
        torchOn = !torchOn;
        if (btnEl) btnEl.classList.toggle('is-active', torchOn);
        if (typeof playSound === 'function') playSound('click');
        renderMahjongBoard();
    }

    // -------------------------------------------------------------------------
    // 12. KHỞI ĐỘNG TOÀN BỘ GAME & GẮN SỰ KIỆN GIAO DIỆN
    // -------------------------------------------------------------------------
    function bindAllGameEvents() {
        var btnUndo = document.getElementById('btn-mj-undo');
        var btnShuffle = document.getElementById('btn-mj-shuffle');
        var btnHint = document.getElementById('btn-mj-hint');
        var btnTorch = document.getElementById('btn-mj-torch');
        var btnFreeRollback = document.getElementById('btn-mj-free-rollback');
        var btnFreeShuffle = document.getElementById('btn-mj-free-shuffle');
        var btnMyCamp = document.getElementById('btn-my-camp');
        var btnDailyPass = document.getElementById('btn-daily-pass');
        var btnQuestBar = document.getElementById('mj-quest-progress-bar');

        if (btnUndo) btnUndo.onclick = doUndo;
        if (btnShuffle) btnShuffle.onclick = function () { doShuffleRemaining(false); };
        if (btnHint) btnHint.onclick = doHint;
        if (btnTorch) btnTorch.onclick = function () { doToggleTorch(btnTorch); };
        if (btnFreeRollback) btnFreeRollback.onclick = function () { doFreeRollbackToSafeTurn(); };
        if (btnFreeShuffle) btnFreeShuffle.onclick = function () { doShuffleRemaining(true); };

        if (btnQuestBar) {
            btnQuestBar.onclick = function (e) {
                if (e) e.stopPropagation();
                if (document.getElementById('modal-overlay')) return;
                if (typeof window.onClickCampQuestProgressBar === 'function') {
                    window.onClickCampQuestProgressBar();
                }
            };
        }

        if (btnMyCamp) {
            btnMyCamp.onclick = function () {
                breakComboChain();
                if (typeof openMyCamp === 'function') openMyCamp();
            };
        }

        if (btnDailyPass) {
            btnDailyPass.onclick = function (e) {
                if (e) e.stopPropagation();
                if (document.getElementById('modal-overlay')) return;
                if (typeof openDailyPassModal === 'function') openDailyPassModal();
            };
        }

        // Header HUD buttons
        var btnMap = document.getElementById('btn-world-map');
        if (btnMap) btnMap.onclick = function () {
            if (document.getElementById('modal-overlay')) return;
            if (typeof openCampJourneyModal === 'function') openCampJourneyModal();
        };

        var btnGemShop = document.getElementById('btn-gem-shop');
        if (btnGemShop) btnGemShop.onclick = function () {
            if (document.getElementById('modal-overlay')) return;
            if (typeof openGemShop === 'function') openGemShop();
        };

        var btnCoinShop = document.getElementById('btn-coin-shop');
        if (btnCoinShop) btnCoinShop.onclick = function () {
            if (document.getElementById('modal-overlay')) return;
            if (typeof openCoinShop === 'function') openCoinShop();
        };

        var btnSettings = document.getElementById('btn-settings');
        var btnMjSettings = document.getElementById('btn-mj-settings');
        var openSettingsHandler = function () {
            if (document.getElementById('modal-overlay')) return;
            if (typeof openSettingsModal === 'function') {
                openSettingsModal({
                    currentLevel: ensureMahjongSave().level,
                    onSelectLevel: function (lv) {
                        ensureMahjongSave().level = lv;
                        saveGame();
                        startMahjongLevel(lv, false);
                    },
                    onRestartLevel: function () {
                        startMahjongLevel(currentSpec ? currentSpec.level : 1, !!(currentSpec && currentSpec.isDaily), { forceNew: true });
                    },
                    onCloudRestore: function () {
                        playerCoins = SAVE.coins || 0;
                        playerGems = SAVE.gems || 0;
                        updateUIStats();
                        startMahjongLevel(ensureMahjongSave().level, false);
                    },
                    onResetAll: function () {
                        if (typeof resetSave === 'function') resetSave();
                        playerCoins = SAVE.coins || 0;
                        playerGems = SAVE.gems || 15;
                        updateUIStats();
                        updatePlayerAvatarHUD();
                        updateBookBadge();
                        updateDailyPassUI();
                        updateStarChestUI();
                        if (typeof window.updateCampQuestProgressUI === 'function') window.updateCampQuestProgressUI();
                        startMahjongLevel(1, false, { forceNew: true });
                        if (typeof openMyCamp === 'function') openMyCamp({ isInitialBoot: true, silent: true });
                        if (typeof renderMyCampScene === 'function') renderMyCampScene();
                        showToast('Đã đặt lại dữ liệu ban đầu!');
                    }
                });
            }
        };
        if (btnSettings) btnSettings.onclick = openSettingsHandler;
        if (btnMjSettings) btnMjSettings.onclick = openSettingsHandler;

        // My Camp Screen bottom buttons
        var btnCamp = document.getElementById('btn-camp');
        if (btnCamp) {
            btnCamp.onclick = function () {
                if (document.getElementById('modal-overlay')) return;
                if (typeof openCamp === 'function') openCamp(null, null);
            };
        }

        var btnBook = document.getElementById('btn-book');
        if (btnBook) {
            var secretCount = 0, secretReset = null, singleTimer = null;
            btnBook.onclick = function (e) {
                if (e) e.stopPropagation();
                secretCount++;
                if (singleTimer) { clearTimeout(singleTimer); singleTimer = null; }
                if (secretReset) clearTimeout(secretReset);
                secretReset = setTimeout(function () { secretCount = 0; }, 1500);

                if (secretCount >= 5) {
                    secretCount = 0;
                    if (typeof closeModal === 'function') closeModal();
                    var nextState = !(SAVE && SAVE.settings && SAVE.settings.showTestTool);
                    if (typeof setDevToolEnabled === 'function') setDevToolEnabled(nextState);
                    else if (SAVE && SAVE.settings) {
                        SAVE.settings.showTestTool = nextState;
                        saveGame();
                        if (typeof updateDevToolVisibility === 'function') updateDevToolVisibility();
                    }
                    playSound('win');
                    showToast(nextState ? 'Đã BẬT công cụ Test (+1.000 Kim Cương)!' : 'Đã TẮT công cụ Test!');
                    return;
                }
                singleTimer = setTimeout(function () {
                    secretCount = 0;
                    if (document.getElementById('modal-overlay')) return;
                    if (typeof openDiscoveryBook === 'function') openDiscoveryBook();
                }, 260);
            };
        }

        var btnChest = document.getElementById('btn-mycamp-level-chest');
        if (btnChest) {
            btnChest.onclick = function (e) {
                if (e) e.stopPropagation();
                if (typeof claimNextLevelChestFromHome === 'function') claimNextLevelChestFromHome(btnChest);
            };
        }

        var btnNpcCanvas = document.getElementById('mj-npc-canvas');
        if (btnNpcCanvas) {
            btnNpcCanvas.onclick = function () {
                playSound('tap');
                var pairs = getMatchablePairs();
                cheerCompanion('Đang có ' + pairs.length + ' cặp thẻ mở đó!', true);
            };
        }

        window.addEventListener('resize', function () {
            renderMahjongBoard();
        });

        function onFirstGesture() {
            if (typeof initAudio === 'function') initAudio();
            if (typeof updateBgmPlayback === 'function') updateBgmPlayback();
            document.removeEventListener('pointerdown', onFirstGesture, true);
        }
        document.addEventListener('pointerdown', onFirstGesture, true);
    }

    function initGame() {
        if (typeof I18N !== 'undefined') {
            if (typeof I18N.updateStaticHtml === 'function') I18N.updateStaticHtml();
            if (typeof I18N.syncItemChainsLanguage === 'function') I18N.syncItemChainsLanguage();
        }
        ensureMahjongSave();
        preloadComboImages();
        updatePlayerAvatarHUD();
        updateUIStats();
        updateStarChestUI();
        updateBookBadge();
        updateDailyPassUI();
        if (typeof window.updateCampQuestProgressUI === 'function') {
            window.updateCampQuestProgressUI();
        }

        bindAllGameEvents();
        startMahjongLevel(ensureMahjongSave().level, false);

        if (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.applyVisibility === 'function') {
            ONBOARDING.applyVisibility();
        }
        // Khôi phục đúng màn hình người chơi đang đứng trước khi tải lại (không ép quay về Trại Của Tôi)
        var savedScreen = (typeof getLastActiveScreen === 'function')
            ? getLastActiveScreen()
            : ((typeof SAVE !== 'undefined' && SAVE && SAVE.lastActiveScreen === 'mahjong') ? 'mahjong' : 'camp');
        var needIntroStory = (typeof ONBOARDING !== 'undefined' && typeof ONBOARDING.ensureState === 'function')
            ? !ONBOARDING.ensureState().introStorySeen
            : false;
        if (savedScreen === 'mahjong' && !needIntroStory) {
            if (typeof closeMyCamp === 'function') {
                closeMyCamp({ isInitialBoot: true, instant: true, silent: true });
            } else {
                var campElBoot = document.getElementById('my-camp-screen');
                if (campElBoot) campElBoot.style.display = 'none';
                document.body.classList.add('is-mahjong-active');
            }
        } else if (typeof openMyCamp === 'function') {
            openMyCamp({ isInitialBoot: true, silent: true });
        }
        if (typeof enhanceAll3sButtons === 'function') {
            enhanceAll3sButtons(document.body);
        }

        setInterval(function () {
            updateDailyPassUI();
            updateMyCampNotifyBadge();
        }, 30000);
    }

    // Export public API cho Test Tool & Camp integration
    window.MAHJONG = {
        startLevel: startMahjongLevel,
        refreshHud: updateMahjongHud,
        renderBoard: renderMahjongBoard,
        clearIdleHint: clearIdleGentleHint,
        triggerIdleHintNow: function () {
            clearIdleGentleHint();
            var pick = pickSmartHintPair();
            if (!pick) return 0;
            idleHintPairIds = [pick[0].id, pick[1].id];
            if (pick[0].el) pick[0].el.classList.add('is-idle-hint');
            if (pick[1].el) pick[1].el.classList.add('is-idle-hint');
            return 2;
        },
        pickSmartHintPair: pickSmartHintPair,
        analyzeDeadlock: analyzeDeadlockCause,
        doFreeRollback: doFreeRollbackToSafeTurn,
        doUndo: doUndo,
        doShuffle: doShuffleRemaining,
        doHint: doHint,
        getMatchablePairs: getMatchablePairs,
        getState: function () {
            var mSave = ensureMahjongSave();
            return {
                spec: currentSpec,
                tilesLeft: tiles.filter(function (t) { return !t.removed; }).length,
                matchable: getMatchablePairs().length,
                goldEarned: levelGoldEarned,
                combo: comboCount,
                winStreak: mSave.winStreak || 0,
                goldPairs: currentSpec ? currentSpec.goldPairs : 0,
                idleHintCount: idleHintPairIds.length
            };
        },
        // Cho phép nhảy màn nhanh hoặc thắng nhanh khi test
        instantWinCurrentLevel: function () {
            tiles.forEach(function (t) { t.removed = true; });
            renderMahjongBoard();
            onLevelWin();
        },
        syncCompanionPet: function (petId) {
            setCompanionPet(petId);
        }
    };
    window.initGame = initGame;
    window.updateCompanionAvatar = function () {
        setCompanionPet(SAVE && SAVE.activePet);
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initGame);
    } else {
        setTimeout(initGame, 0);
    }
})();

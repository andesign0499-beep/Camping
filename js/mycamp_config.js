/**
 * ==========================================================================
 * CẤU HÌNH MÀN HÌNH "TRẠI CỦA BẠN" (MY CAMP CONFIG)
 * ==========================================================================
 * File này giúp bạn chủ động tùy chỉnh:
 *  1. Kích thước ảnh nền (chiều rộng 400px), màu nền xung quanh (#566443).
 *  2. Thao tác Kéo (Pan) và Phóng to / Thu nhỏ (Zoom) lên/xuống tối đa 140%.
 *  3. Vị trí (left, top), kích thước (width, height), phân lớp (zIndex) của từng item.
 *  4. Thêm bất kỳ đối tượng trang trí cố định hoặc slot trang bị mới vào bãi trại.
 *  5. Bật / tắt lưới ô để kiểm tra căn chỉnh khi cần.
 * ==========================================================================
 */

// 1. DANH SÁCH VẬT PHẨM KHU TRẠI CÓ THỂ THU THẬP & TRANG BỊ
var KHUTRAI_ITEMS = {
    // --- LỀU TRẠI (TENT) ---
    'trai_lv4':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv4.webp',  name: 'Lều Vòm Mini' },
    'trai_lv5':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv5.webp',  name: 'Lều Vòm Xanh Rêu' },
    'trai_lv6':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv6.webp',  name: 'Lều Chữ A Vàng' },
    'trai_lv7':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv7.webp',  name: 'Lều Gia Đình Nâu' },
    'trai_lv8':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv8.webp',  name: 'Lều Đường Hầm' },
    'trai_lv9':  { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv9.webp',  name: 'Lều Chuông Bell' },
    'trai_lv10': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv10.webp', name: 'Lều Vòm Geodesic' },
    'trai_lv11': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv11.webp', name: 'Lều Vòm Đèn LED' },
    'trai_lv12': { type: 'tent',  path: 'assets/images_webp/items_khutrai/trai_lv112.webp', name: 'Biệt Thự Safari' },

    // --- BÀN DÃ NGOẠI (TABLE) ---
    'ban_lv1':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv1.webp',  name: 'Bàn Nhôm Mini' },
    'ban_lv2':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv2.webp',  name: 'Bàn Xếp Khay Lưới' },
    'ban_lv3':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv3.webp',  name: 'Bàn Vải Xanh Rêu' },
    'ban_lv4':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv4.webp',  name: 'Bàn Xếp Thổ Cẩm' },
    'ban_lv5':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv5.webp',  name: 'Bàn Gỗ Xanh Rêu' },
    'ban_lv6':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv6.webp',  name: 'Bàn Nan Hợp Kim' },
    'ban_lv7':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv7.webp',  name: 'Bàn Gỗ Chân X' },
    'ban_lv8':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv8.webp',  name: 'Bàn Gỗ Sồi' },
    'ban_lv9':  { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv9.webp',  name: 'Bàn Bếp IGT Đơn' },
    'ban_lv10': { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv10.webp', name: 'Trạm Bếp Chậu Rửa' },
    'ban_lv11': { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv11.webp', name: 'Trạm Bếp Treo Đồ' },
    'ban_lv12': { type: 'table', path: 'assets/images_webp/items_khutrai/ban_lv12.webp', name: 'Bếp Đảo Hoàng Gia' },

    // --- BẾP & LỬA TRẠI (STOVE: TỪ LV.4 HỐ ĐÁ XẾP CỦI TRỞ LÊN) ---
    'bep_lv4':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv4.webp',  name: 'Hố Đá Xếp Củi' },
    'bep_lv5':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv5.webp',  name: 'Đống Củi Vòng Đá' },
    'bep_lv6':  { type: 'stove', path: 'assets/images_webp/items_khutrai/bep_lv6.webp',  name: 'Lửa Trại Rực Hồng' },

    // --- GHẾ DÃ NGOẠI (CHAIR) ---
    'ghe_lv1':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv1.webp',  name: 'Ghế Đôn Cầu Vồng' },
    'ghe_lv2':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv2.webp',  name: 'Ghế Mini Xanh' },
    'ghe_lv3':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv3.webp',  name: 'Ghế Vải Màu Cát' },
    'ghe_lv4':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv4.webp',  name: 'Ghế Xanh Tay Vịn' },
    'ghe_lv5':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv5.webp',  name: 'Ghế Xếp Thổ Cẩm' },
    'ghe_lv6':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv6.webp',  name: 'Ghế Khung Cong' },
    'ghe_lv7':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv7.webp',  name: 'Ghế Xếp Xanh Navy' },
    'ghe_lv8':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv8.webp',  name: 'Ghế Gỗ Đệm Nâu' },
    'ghe_lv9':  { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv9.webp',  name: 'Ghế Gỗ Vải Kem' },
    'ghe_lv10': { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv10.webp', name: 'Ghế Đạo Diễn Đỏ' },
    'ghe_lv11': { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv11.webp', name: 'Ghế Tựa Cao Nâu' },
    'ghe_lv12': { type: 'chair', path: 'assets/images_webp/items_khutrai/ghe_lv12.webp', name: 'Ghế Glamping Đỏ' },

    // --- ĐÈN BÃO TREO CỘT ĐÈN TỪ LEVEL 6 (LAMP) ---
    'congcu_lv6':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv6.webp',  name: 'Đèn Bão Màu Cam' },
    'congcu_lv7':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv7.webp',  name: 'Đèn Bão Xanh Rêu' },
    'congcu_lv8':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv8.webp',  name: 'Đèn Bão Cổ Điển' },
    'congcu_lv9':  { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv9.webp',  name: 'Đèn Măng-Xông Rêu' },
    'congcu_lv10': { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv10.webp', name: 'Đèn Chụp Bạc' },
    'congcu_lv11': { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv11.webp', name: 'Đèn Đồng Vàng' },
    'congcu_lv12': { type: 'lamp', path: 'assets/images_webp/items_khutrai/congcu_lv12.webp', name: 'Đèn Hoàng Gia' },

    // --- ĐỒ UỐNG ĐẶT TRÊN BÀN (DRINK: 2 LY ĐỒNG BỘ) ---
    'cafe_lv5':    { type: 'drink',  path: 'assets/images_webp/items_khutrai/cafe_lv5.webp',  name: 'Cốc Cà Phê Đỏ' },
    'cafe_lv6':    { type: 'drink',  path: 'assets/images_webp/items_khutrai/cafe_lv6.webp',  name: 'Cà Phê Trứng Kem' },
    'cafe_lv7':    { type: 'drink',  path: 'assets/images_webp/items_khutrai/cafe_lv7.webp',  name: 'Cà Phê Đá' },
    'cafe_lv8':    { type: 'drink',  path: 'assets/images_webp/items_khutrai/cafe_lv8.webp',  name: 'Bạc Xỉu Đá' },
    'cafe_lv9':    { type: 'drink',  path: 'assets/images_webp/items_khutrai/cafe_lv9.webp',  name: 'Trà Trái Cây Nhiệt Đới' },

    // --- LỌ HOA ĐẶT TRÊN BÀN (FLOWER) ---
    'hoa_lv5':     { type: 'flower', path: 'assets/images_webp/items_khutrai/hoa_lv5.webp',   name: 'Lọ Hoa Cúc Trắng' },
    'hoa_lv6':     { type: 'flower', path: 'assets/images_webp/items_khutrai/hoa_lv6.webp',   name: 'Lọ Hoa Oải Hương' },
    'hoa_lv7':     { type: 'flower', path: 'assets/images_webp/items_khutrai/hoa_lv7.webp',   name: 'Lọ Hoa Mao Lương' },
    'hoa_lv8':     { type: 'flower', path: 'assets/images_webp/items_khutrai/hoa_lv8.webp',   name: 'Bình Hoa Dã Ngoại' }
};

// 2. CẤU HÌNH SÂN KHẤU, ẢNH NỀN, THAO TÁC KÉO/ZOOM & VỊ TRÍ ITEM
var MYCAMP_CONFIG = {
    // -------------------------------------------------------------------------
    // I. CẤU HÌNH ẢNH NỀN, MÀU GRADIENT & HIỆU ỨNG ÁNH SÁNG
    // -------------------------------------------------------------------------
    background: {
        src: 'assets/images_webp/background/bg_nuimatthan.webp', // File ảnh nền mặc định (nếu địa điểm chưa có ảnh _bg)
        width: 460,             // Chiều rộng ảnh nền cố định (mặc định 400px - bạn có thể sửa tại đây)
        height: 569,            // Chiều cao ảnh nền (tỷ lệ 800x989 tương ứng 569px)
        color: '#263622',       // Màu nền màn hình dự phòng
        fullScreenBg: 'assets/images_webp/ui/bg_game_all.webp', // Lớp 1 (đáy): Ảnh bầu trời kéo 100% full màn hình

        // ==========================================
        // 1. TÙY CHỈNH GRADIENT MÀU NỀN MÀN HÌNH (LỚP THỨ 3)
        // 👉 Đè nhẹ 20% chân hòn đảo để hiển thị rõ bãi trại và tạo độ tương phản cho nút đáy:
        // ==========================================
        gradient: {
            enabled: true,              // true: Bật dải màu gradient overlay đè 20% chân đảo
            angle: 180,                 // Góc dải màu (độ): 180 = từ trên xuống dưới
            color1: '#263622'           // Màu trầm đáy màn hình
        },

        // ==========================================
        // 2. TÙY CHỈNH HIỆU ỨNG ÁNH SÁNG NHẸ (LIGHTING EFFECT)
        // 💡 Tạo vệt nắng tự nhiên rọi xuống bãi trại giúp khung cảnh có chiều sâu
        // ==========================================
        lighting: {
            enabled: false,             // true: Bật hiệu ứng ánh sáng nhẹ | false: Tắt (Đã tắt vệt nắng nhẹ overlay)
            color: 'rgba(255, 255, 215, 0.26)', // Màu và độ sáng (màu vàng nắng nhẹ, độ mờ 26%)
            positionX: '50%',           // Vị trí ngang của tâm sáng (0% = trái, 50% = giữa, 100% = phải)
            positionY: '18%',           // Vị trí dọc của tâm sáng (18% = chiếu từ trên trời rọi xuống)
            size: '72%',                // Bán kính vùng phủ ánh sáng (VD: 60%, 70%, 80%)
            pulse: false,               // true: Ánh sáng thở nhẹ bồng bềnh tự nhiên | false: Tĩnh
            sunbeams: false,            // true: Bật tia nắng chiều chiếu xiên bay qua lại | false: Tắt (Đã tắt dải nắng bay)
            fireflies: true             // true: Bật đom đóm / hạt ánh sáng bay lơ lửng quanh đèn | false: Tắt
        }
    },

    // LIÊN KẾT ĐỊA ĐIỂM NGƯỜI DÙNG MUA VỚI ẢNH NỀN KHU TRẠI (TẤT CẢ ĐÃ NÉN WEBP CHUẨN ~40%)
    // Khi người chơi mua và trang bị Điểm Đến trong Cửa Hàng, bãi trại sẽ tự động đổi sang ảnh nền tương ứng.
    // Nếu địa điểm chưa có ảnh riêng thì hệ thống tự động sử dụng ảnh nền mặc định bg_nuimatthan.webp.
    locationBackgrounds: {
        'loc_dongdo': 'assets/images_webp/background/bg_hodongdo.webp',             // Cao nguyên Lâm Viên (Mặc định)
        'loc_matthan': 'assets/images_webp/background/bg_nuimatthan.webp',          // Núi Mắt Thần (WebP nén ~40.6%)
        'loc_bangioc': 'assets/images_webp/background/bg_thacbandoc.webp',          // Thác Bản Giốc (WebP nén ~42.4%)
        'loc_muine': 'assets/images_webp/background/bg_doichatmuine.webp',          // Đồi Cát Mũi Né (WebP nén ~47.2%)
        'loc_songnuocbinhba': 'assets/images_webp/background/bg_songnuocbinhba.webp' // Sóng nước Bình Ba (WebP nén ~44.9%)
    },

    // =========================================================================
    // HIỆU ỨNG NƯỚC CHẢY TRÊN ẢNH NỀN KHU TRẠI (WATER FLOW)
    // 💧 Vệt sáng lấp lánh trôi theo dòng sông / thác / sóng biển + hơi nước bốc lên chân thác.
    //    Toạ độ viết theo PIXEL ẢNH GỐC (refWidth = 800 px), game tự quy đổi theo bề rộng ảnh nền.
    //    - key của scenes: một phần tên file ảnh nền (VD 'bg_hodongdo')
    //    - streams[]: points (đường tâm dòng chảy theo chiều nước chảy), width (bề rộng dòng nước, px ảnh gốc),
    //                 count (số vệt sáng), speed (tốc độ, px màn hình/giây), size [min, max] (độ dài vệt, px màn hình),
    //                 alpha (độ sáng tối đa 0..1), twinkles (số điểm lấp lánh)
    //    - mists[]: { x, y, radius, count } hơi nước bốc lên (chân thác)
    //    - debug: true để vẽ đường dẫn màu đỏ kiểm tra vị trí khi chỉnh toạ độ
    // =========================================================================
    waterFlow: {
        enabled: true,
        debug: false,
        refWidth: 800,
        scenes: {
            // Cao nguyên Lâm Viên (mặc định): sông uốn lượn chảy sang phải rồi đổ thác xuống mép đảo
            'bg_hodongdo': {
                streams: [
                    { points: [[300, 430], [350, 443], [410, 452], [447, 465], [472, 488], [505, 508], [545, 519], [595, 521], [645, 519], [695, 514], [728, 517]], width: 26, count: 15, speed: 30, size: [8, 17], alpha: 0.75, twinkles: 7 },
                    { points: [[736, 520], [748, 545], [754, 585], [756, 625], [755, 668]], width: 14, count: 10, speed: 62, size: [10, 22], alpha: 0.8, twinkles: 0 }
                ],
                mists: [{ x: 755, y: 676, radius: 26, count: 5 }]
            },
            // Núi Mắt Thần: sông chảy sang phải rồi đổ xuống mép đảo
            'bg_nuimatthan': {
                streams: [
                    { points: [[285, 430], [340, 441], [410, 447], [455, 465], [480, 495], [525, 514], [580, 526], [640, 523], [700, 519], [738, 528]], width: 28, count: 15, speed: 30, size: [8, 17], alpha: 0.75, twinkles: 7 },
                    { points: [[742, 532], [756, 556], [763, 584], [766, 612]], width: 14, count: 7, speed: 58, size: [9, 18], alpha: 0.8, twinkles: 0 }
                ],
                mists: [{ x: 766, y: 618, radius: 22, count: 4 }]
            },
            // Thác Bản Giốc: nhiều tầng thác đổ + dòng chảy ra mép đảo
            'bg_thacbandoc': {
                streams: [
                    { points: [[333, 200], [342, 255]], width: 22, count: 6, speed: 58, size: [9, 20], alpha: 0.8, twinkles: 0 },
                    { points: [[383, 168], [386, 245]], width: 28, count: 8, speed: 62, size: [10, 22], alpha: 0.8, twinkles: 0 },
                    { points: [[420, 162], [422, 245]], width: 30, count: 8, speed: 62, size: [10, 22], alpha: 0.8, twinkles: 0 },
                    { points: [[492, 195], [502, 250]], width: 26, count: 6, speed: 58, size: [9, 20], alpha: 0.8, twinkles: 0 },
                    { points: [[283, 345], [290, 408]], width: 30, count: 7, speed: 60, size: [10, 22], alpha: 0.8, twinkles: 0 },
                    { points: [[388, 335], [394, 398]], width: 44, count: 10, speed: 60, size: [10, 22], alpha: 0.8, twinkles: 0 },
                    { points: [[475, 380], [485, 445]], width: 40, count: 8, speed: 60, size: [10, 22], alpha: 0.8, twinkles: 0 },
                    { points: [[530, 385], [546, 435]], width: 30, count: 6, speed: 58, size: [9, 20], alpha: 0.8, twinkles: 0 },
                    { points: [[300, 432], [380, 446], [450, 440], [485, 482], [540, 523], [620, 540], [700, 545], [745, 545]], width: 40, count: 16, speed: 28, size: [8, 17], alpha: 0.7, twinkles: 8 }
                ],
                mists: [
                    { x: 385, y: 248, radius: 28, count: 4 },
                    { x: 400, y: 404, radius: 34, count: 5 },
                    { x: 485, y: 448, radius: 26, count: 4 }
                ]
            },
            // Sóng nước Bình Ba: ánh sáng lấp lánh trôi nhẹ theo bờ biển
            'bg_songnuocbinhba': {
                streams: [
                    { points: [[470, 462], [560, 498], [640, 560], [695, 620], [715, 685], [695, 745], [640, 792], [560, 830], [470, 858]], width: 70, count: 16, speed: 20, size: [10, 22], alpha: 0.6, twinkles: 10 }
                ],
                mists: []
            }
        }
    },

    // =========================================================================
    // CẤU HÌNH HIỂN THỊ ẢNH NỀN NGOÀI MÀN CHƠI CHÍNH (TOP SCENE)
    // 💡 Căn giữa theo chiều ngang, padding top = 0 để không bị tràn mép trên,
    //    chiều ngang tối thiểu 375px để hình ảnh rõ nét và không bị bé
    // =========================================================================
    mainPlayScene: {
        position: 'center -40px',          // Căn ngang ở giữa, dọc sát mép trên (0px)
        size: 'max(375px, 75%) auto'     // Chiều ngang tối thiểu 375px
    },

    // -------------------------------------------------------------------------
    // II. CẤU HÌNH KÉO (PAN) & PHÓNG TO / THU NHỎ (ZOOM) TOÀN BỘ KHÔNG GIAN
    // -------------------------------------------------------------------------
    viewport: {
        enablePan: true,        // Bật thao tác giữ chuột / ngón tay để kéo không gian
        enableZoom: true,       // Bật thao tác cuộn chuột / chụm 2 ngón tay để zoom
        defaultZoom: 1.0,       // Tỷ lệ hiển thị mặc định ban đầu (1.0 = 100%)
        minZoom: 0.7,           // Mức thu nhỏ tối thiểu (70%)
        maxZoom: 1.4,           // Mức phóng to tối đa (140% theo yêu cầu)
        initialPanX: 0,         // Độ lệch ngang ban đầu (0px = chính giữa màn hình)
        initialPanY: 0          // Độ lệch dọc ban đầu (0px = chính giữa màn hình)
    },

    // -------------------------------------------------------------------------
    // III. CẤU HÌNH LƯỚI Ô CĂN CHỈNH (GRID)
    // -------------------------------------------------------------------------
    grid: {
        show: false,            // Đổi thành true nếu bạn muốn hiện đường kẻ lưới để căn chỉnh
        cellWidth: 120,         // Bề ngang mỗi ô lưới (px)
        cellHeight: 60,         // Chiều cao mỗi ô lưới (px)
        color: '#000000',       // Màu viền lưới
        opacity: 0.5            // Độ mờ đục của đường kẻ
    },

    // -------------------------------------------------------------------------
    // IV. CẤU HÌNH KÍCH THƯỚC & VỊ TRÍ TỪNG NPC TRÊN BÀN CHƠI VÀ TRONG TRẠI CỦA TÔI
    // -------------------------------------------------------------------------
    // 1. TRÊN BÀN CHƠI CHÍNH (boardNpcDisplay):
    //    Bạn có thể tự do chỉnh chiều cao (height), chiều rộng (width: 'auto' hoặc số px),
    //    độ lệch dọc (bottom), độ lệch ngang (offsetX), và kích thước/vị trí hòn đảo (islandWidth, islandBottom, islandOffsetX)
    //    của từng chú chó / chú mèo khi đứng cạnh khay nhiệm vụ trên bàn chơi:
    boardNpcDisplay: {
        showIsland: false,      // Ẩn hòn đảo cỏ cũ vì NPC nay đứng bán thân (half-body) ngay phía sau mép trên khay đơn hàng chuẩn Merge
        defaultIsland: {
            width: 56,
            bottom: -16,
            offsetX: 2
        },

        // Kích thước & vị trí từng NPC đứng sau khay đơn hàng (chỉnh trực tiếp tại đây):
        // - height: Độ to/cao tổng thể của nhân vật (px)
        // - bottom: Độ cao nhô lên trên khay (tăng lên như -18, -10, 0 để đẩy NPC cao lên; giảm xuống -35, -42 để hạ thấp xuống)
        // - offsetX: Dịch sang phải (+) hoặc sang trái (-) tính bằng px
        'character01': {        // 1. Chó Golden
            name: 'Golden',
            bustHeight: 74,
            height: 114,
            width: 'auto',
            bottom: -40,
            offsetX: 2,
            initialRestSec: 0,
            loopRestSec: 8
        },
        'character04': {        // 2. Chó Poodle
            name: 'Poodle',
            bustHeight: 70,
            height: 108,
            width: 'auto',
            bottom: -36,
            offsetX: 2,
            initialRestSec: 1,
            loopRestSec: 8
        },
        'character03': {        // 3. Chó Bulldog
            name: 'Bulldog',
            bustHeight: 68,
            height: 104,
            width: 'auto',
            bottom: -34,
            offsetX: 2,
            initialRestSec: 2,
            loopRestSec: 8
        },
        'character10': {        // 4. Mèo Ba Tư (chân ngắn nên nâng bottom lên -18 để lộ rõ tay & thân trên)
            name: 'Mèo Ba Tư',
            bustHeight: 70,
            height: 102,
            width: 'auto',
            bottom: -18,
            offsetX: 2,
            initialRestSec: 3,
            loopRestSec: 8
        },
        'character07': {        // 5. Mèo Anh
            name: 'Mèo Anh',
            bustHeight: 68,
            height: 98,
            width: 'auto',
            bottom: -20,
            offsetX: 2,
            initialRestSec: 4,
            loopRestSec: 8
        },
        'character06': {        // 6. Mèo Xiêm
            name: 'Mèo Xiêm',
            bustHeight: 72,
            height: 110,
            width: 'auto',
            bottom: -36,
            offsetX: 2,
            initialRestSec: 5,
            loopRestSec: 8
        }
    },

    // 2. VỊ TRÍ RƯƠNG SAO NHẬN QUÀ TRÊN MÀN CHƠI CHÍNH (starChestPosition):
    //    Đẩy cao lên gần nút Setting để không bị vướng các NPC đứng ở hàng nhiệm vụ bên dưới
    starChestPosition: {
        top: 64,                // Khoảng cách từ mép trên màn hình xuống (px) -> nằm ngay dưới nút Setting
        right: 12               // Khoảng cách từ mép phải màn hình vào (px)
    },

    // 3. TRONG MÀN HÌNH "TRẠI CỦA TÔI" (pets):
    //    Khu trại tự động hiển thị thú cưng theo con vật người chơi đang chọn (SAVE.activePet).
    //    Bạn có thể chủ động sửa tọa độ (left, top), kích thước khung (width, height) và độ rộng nhân vật (state1Width, state2Width, state3Width) cho từng chú chó / chú mèo dưới đây:
    pets: {
        // 1. CHÚ CHÓ GOLDEN (character01) - Mặc định sở hữu
        'character01': {
            id: 'character01',
            name: 'Chú chó Golden',
            left: 108,
            top: 320,
            width: 76,
            height: 90,
            zIndex: 18,
            fps: 8,

            state1Name: 'anim1',
            state1Duration: 10,
            state1Width: 60,
            state1Sheet: {
                image: 'assets/images_webp/npc_sheets/golden1_anim1.webp',
                frameWidth: 180,
                frameHeight: 224,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            state2Name: 'anim2',
            state2Duration: 3.125,
            state2Width: 60,
            state2Sheet: {
                image: 'assets/images_webp/npc_sheets/golden1_anim2.webp',
                frameWidth: 180,
                frameHeight: 224,
                cols: 5,
                rows: 5,
                totalFrames: 25
            },

            state3Name: 'anim3',
            state3Duration: 3.0,
            state3Width: 60,
            state3Chance: 0.35,
            state3Sheet: {
                image: 'assets/images_webp/npc_sheets/golden1_anim3.webp',
                frameWidth: 180,
                frameHeight: 224,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            petWidth: 60,
            petSheet: {
                image: 'assets/images_webp/npc_sheets/golden1_pet.webp?v=12.89',
                frameWidth: 180,
                frameHeight: 224,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            jumpWidth: 60,
            jumpSheet: {
                image: 'assets/images_webp/npc_sheets/golden1_jump.webp?v=12.89',
                frameWidth: 180,
                frameHeight: 252,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            sitWidth: 72,
            sitOffsetX: -5,
            sitOffsetY: 5,
            sitSheet: {
                image: 'assets/images_webp/npc_sheets/golden1_sit.webp?v=13.32',
                frameWidth: 192,
                frameHeight: 196,
                cols: 4,
                rows: 6,
                totalFrames: 24,
                fps: 8
            },

            walkWidth: 60,
            walkFps: 10,
            walkSpeed: 40,
            walkSheets: {
                down:  { image: 'assets/images_webp/npc_sheets/golden1_walk_down.webp?v=13.26',  frameWidth: 180, frameHeight: 224, cols: 4, rows: 2, totalFrames: 8 },
                up:    { image: 'assets/images_webp/npc_sheets/golden1_walk_up.webp?v=13.26',    frameWidth: 180, frameHeight: 224, cols: 4, rows: 2, totalFrames: 8 },
                right: { image: 'assets/images_webp/npc_sheets/golden1_walk_right.webp?v=13.26', frameWidth: 180, frameHeight: 224, cols: 3, rows: 2, totalFrames: 6 },
                left:  { image: 'assets/images_webp/npc_sheets/golden1_walk_left.webp?v=13.26',  frameWidth: 180, frameHeight: 224, cols: 3, rows: 2, totalFrames: 6 }
            }
        },

        // 2. CHÚ CHÓ POODLE (character04)
        'character04': {
            id: 'character04',
            name: 'Chú chó Poodle',
            left: 108,
            top: 320,
            width: 76,
            height: 90,
            zIndex: 18,
            fps: 8,

            state1Name: 'anim1',
            state1Duration: 10,
            state1Width: 54,
            state1Sheet: {
                image: 'assets/images_webp/npc_sheets/poodle_anim1.webp',
                frameWidth: 140,
                frameHeight: 200,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            state2Name: 'anim2',
            state2Duration: 3.125,
            state2Width: 54,
            state2Sheet: {
                image: 'assets/images_webp/npc_sheets/poodle_anim2.webp',
                frameWidth: 140,
                frameHeight: 200,
                cols: 5,
                rows: 5,
                totalFrames: 25
            },

            state3Name: 'anim3',
            state3Duration: 3.0,
            state3Width: 54,
            state3Chance: 0.35,
            state3Sheet: {
                image: 'assets/images_webp/npc_sheets/poodle_anim3.webp',
                frameWidth: 140,
                frameHeight: 200,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            petWidth: 60,
            petSheet: {
                image: 'assets/images_webp/npc_sheets/poodle_pet.webp?v=12.89',
                frameWidth: 140,
                frameHeight: 200,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            jumpWidth: 54,
            jumpSheet: {
                image: 'assets/images_webp/npc_sheets/poodle_jump.webp?v=12.89',
                frameWidth: 140,
                frameHeight: 228,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            sitWidth: 62,
            sitOffsetX: -3,
            sitOffsetY: 3,
            sitSheet: {
                image: 'assets/images_webp/npc_sheets/poodle_sit.webp?v=12.87',
                frameWidth: 192,
                frameHeight: 196,
                cols: 5,
                rows: 6,
                totalFrames: 28,
                fps: 9.3
            },

            walkWidth: 54,
            walkFps: 10,
            walkSpeed: 42,
            walkSheets: {
                down:  { image: 'assets/images_webp/npc_sheets/poodle_walk_down.webp?v=13.26',  frameWidth: 140, frameHeight: 200, cols: 3, rows: 2, totalFrames: 6 },
                up:    { image: 'assets/images_webp/npc_sheets/poodle_walk_up.webp?v=13.26',    frameWidth: 140, frameHeight: 200, cols: 3, rows: 2, totalFrames: 6 },
                right: { image: 'assets/images_webp/npc_sheets/poodle_walk_right.webp?v=13.26', frameWidth: 140, frameHeight: 200, cols: 3, rows: 2, totalFrames: 6 },
                left:  { image: 'assets/images_webp/npc_sheets/poodle_walk_left.webp?v=13.26',  frameWidth: 140, frameHeight: 200, cols: 3, rows: 2, totalFrames: 6 }
            }
        },

        // 3. CHÚ CHÓ BULLDOG (character03)
        'character03': {
            id: 'character03',
            name: 'Chú chó Bulldog',
            left: 108,
            top: 320,
            width: 76,
            height: 90,
            zIndex: 18,
            fps: 8,

            state1Name: 'anim1',
            state1Duration: 10,
            state1Width: 64,
            state1Sheet: {
                image: 'assets/images_webp/npc_sheets/bulldog_anim1.webp',
                frameWidth: 174,
                frameHeight: 205,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            state2Name: 'anim2',
            state2Duration: 3.125,
            state2Width: 64,
            state2Sheet: {
                image: 'assets/images_webp/npc_sheets/bulldog_anim2.webp',
                frameWidth: 174,
                frameHeight: 205,
                cols: 5,
                rows: 5,
                totalFrames: 25
            },

            state3Name: 'anim3',
            state3Duration: 3.0,
            state3Width: 64,
            state3Chance: 0.35,
            state3Sheet: {
                image: 'assets/images_webp/npc_sheets/bulldog_anim3.webp',
                frameWidth: 174,
                frameHeight: 205,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            petWidth: 64,
            petSheet: {
                image: 'assets/images_webp/npc_sheets/bulldog_pet.webp?v=12.89',
                frameWidth: 174,
                frameHeight: 205,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            jumpWidth: 68,
            jumpSheet: {
                image: 'assets/images_webp/npc_sheets/bulldog_jump.webp?v=12.89',
                frameWidth: 190,
                frameHeight: 233,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            sitWidth: 62,
            sitSheet: {
                image: 'assets/images_webp/npc_sheets/bulldog_sit.webp?v=12.84',
                frameWidth: 192,
                frameHeight: 196,
                cols: 5,
                rows: 6,
                totalFrames: 28,
                fps: 9.3
            },

            walkWidth: 64,
            walkFps: 9.5,
            walkSpeed: 37,
            walkSheets: {
                down:  { image: 'assets/images_webp/npc_sheets/bulldog_walk_down.webp?v=13.26',  frameWidth: 174, frameHeight: 205, cols: 3, rows: 2, totalFrames: 6 },
                up:    { image: 'assets/images_webp/npc_sheets/bulldog_walk_up.webp?v=13.26',    frameWidth: 174, frameHeight: 205, cols: 3, rows: 2, totalFrames: 6 },
                right: { image: 'assets/images_webp/npc_sheets/bulldog_walk_right.webp?v=13.26', frameWidth: 174, frameHeight: 205, cols: 3, rows: 2, totalFrames: 6 },
                left:  { image: 'assets/images_webp/npc_sheets/bulldog_walk_left.webp?v=13.26',  frameWidth: 174, frameHeight: 205, cols: 3, rows: 2, totalFrames: 6 }
            }
        },

        // 4. CHÚ MÈO BA TƯ (character10)
        'character10': {
            id: 'character10',
            name: 'Chú mèo Ba Tư',
            left: 108,
            top: 320,
            width: 76,
            height: 90,
            zIndex: 18,
            fps: 8,

            state1Name: 'anim1',
            state1Duration: 10,
            state1Width: 68,
            state1Sheet: {
                image: 'assets/images_webp/npc_sheets/batu_anim1.webp',
                frameWidth: 200,
                frameHeight: 209,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            state2Name: 'anim2',
            state2Duration: 3.125,
            state2Width: 68,
            state2Sheet: {
                image: 'assets/images_webp/npc_sheets/batu_anim2.webp',
                frameWidth: 200,
                frameHeight: 209,
                cols: 5,
                rows: 5,
                totalFrames: 25
            },

            state3Name: 'anim3',
            state3Duration: 3.0,
            state3Width: 68,
            state3Chance: 0.35,
            state3Sheet: {
                image: 'assets/images_webp/npc_sheets/batu_anim3.webp',
                frameWidth: 200,
                frameHeight: 209,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            petWidth: 68,
            petSheet: {
                image: 'assets/images_webp/npc_sheets/batu_pet.webp?v=12.89',
                frameWidth: 200,
                frameHeight: 209,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            jumpWidth: 68,
            jumpSheet: {
                image: 'assets/images_webp/npc_sheets/batu_jump.webp?v=12.89',
                frameWidth: 200,
                frameHeight: 237,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            sitWidth: 58,
            sitOffsetX: -5,
            sitOffsetY: 5,
            sitSheet: {
                image: 'assets/images_webp/npc_sheets/batu_sit.webp?v=12.85',
                frameWidth: 192,
                frameHeight: 196,
                cols: 6,
                rows: 6,
                totalFrames: 36,
                fps: 12
            },

            walkWidth: 68,
            walkFps: 9.5,
            walkSpeed: 36,
            walkSheets: {
                down:  { image: 'assets/images_webp/npc_sheets/batu_walk_down.webp?v=13.26',  frameWidth: 200, frameHeight: 209, cols: 3, rows: 2, totalFrames: 6 },
                up:    { image: 'assets/images_webp/npc_sheets/batu_walk_up.webp?v=13.26',    frameWidth: 200, frameHeight: 209, cols: 3, rows: 2, totalFrames: 6 },
                right: { image: 'assets/images_webp/npc_sheets/batu_walk_right.webp?v=13.26', frameWidth: 200, frameHeight: 209, cols: 3, rows: 2, totalFrames: 6 },
                left:  { image: 'assets/images_webp/npc_sheets/batu_walk_left.webp?v=13.26',  frameWidth: 200, frameHeight: 209, cols: 3, rows: 2, totalFrames: 6 }
            }
        },

        // 5. CHÚ MÈO ANH (character07)
        'character07': {
            id: 'character07',
            name: 'Chú mèo Anh',
            left: 108,
            top: 320,
            width: 76,
            height: 90,
            zIndex: 18,
            fps: 8,

            state1Name: 'anim1',
            state1Duration: 10,
            state1Width: 62,
            state1Sheet: {
                image: 'assets/images_webp/npc_sheets/meoanh_anim1.webp',
                frameWidth: 165,
                frameHeight: 189,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            state2Name: 'anim2',
            state2Duration: 3.125,
            state2Width: 62,
            state2Sheet: {
                image: 'assets/images_webp/npc_sheets/meoanh_anim2.webp',
                frameWidth: 165,
                frameHeight: 189,
                cols: 5,
                rows: 5,
                totalFrames: 25
            },

            state3Name: 'anim3',
            state3Duration: 3.0,
            state3Width: 62,
            state3Chance: 0.35,
            state3Sheet: {
                image: 'assets/images_webp/npc_sheets/meoanh_anim3.webp',
                frameWidth: 165,
                frameHeight: 189,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            petWidth: 62,
            petSheet: {
                image: 'assets/images_webp/npc_sheets/meoanh_pet.webp?v=12.89',
                frameWidth: 165,
                frameHeight: 189,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            jumpWidth: 64,
            jumpSheet: {
                image: 'assets/images_webp/npc_sheets/meoanh_jump.webp?v=12.89',
                frameWidth: 185,
                frameHeight: 217,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            sitWidth: 58,
            sitSheet: {
                image: 'assets/images_webp/npc_sheets/meoanh_sit.webp?v=12.83',
                frameWidth: 192,
                frameHeight: 196,
                cols: 6,
                rows: 6,
                totalFrames: 36,
                fps: 12
            },

            walkWidth: 60,
            walkFps: 9.5,
            walkSpeed: 36,
            walkSheets: {
                down:  { image: 'assets/images_webp/npc_sheets/meoanh_walk_down.webp?v=13.29',  frameWidth: 165, frameHeight: 189, cols: 3, rows: 2, totalFrames: 6 },
                up:    { image: 'assets/images_webp/npc_sheets/meoanh_walk_up.webp?v=13.29',    frameWidth: 165, frameHeight: 189, cols: 3, rows: 2, totalFrames: 6 },
                right: { image: 'assets/images_webp/npc_sheets/meoanh_walk_right.webp?v=13.29', frameWidth: 165, frameHeight: 189, cols: 3, rows: 2, totalFrames: 6 },
                left:  { image: 'assets/images_webp/npc_sheets/meoanh_walk_left.webp?v=13.29',  frameWidth: 165, frameHeight: 189, cols: 3, rows: 2, totalFrames: 6 }
            }
        },

        // 5. CHÚ MÈO XIÊM (character06)
        'character06': {
            id: 'character06',
            name: 'Chú mèo Xiêm',
            left: 108,
            top: 320,
            width: 76,
            height: 90,
            zIndex: 18,
            fps: 8,

            state1Name: 'anim1',
            state1Duration: 10,
            state1Width: 54,
            state1Sheet: {
                image: 'assets/images_webp/npc_sheets/meoxiem_anim1.webp',
                frameWidth: 143,
                frameHeight: 220,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            state2Name: 'anim2',
            state2Duration: 3.125,
            state2Width: 54,
            state2Sheet: {
                image: 'assets/images_webp/npc_sheets/meoxiem_anim2.webp',
                frameWidth: 143,
                frameHeight: 220,
                cols: 5,
                rows: 5,
                totalFrames: 25
            },

            state3Name: 'anim3',
            state3Duration: 3.0,
            state3Width: 54,
            state3Chance: 0.35,
            state3Sheet: {
                image: 'assets/images_webp/npc_sheets/meoxiem_anim3.webp',
                frameWidth: 143,
                frameHeight: 220,
                cols: 5,
                rows: 5,
                totalFrames: 24
            },

            petWidth: 54,
            petSheet: {
                image: 'assets/images_webp/npc_sheets/meoxiem_pet.webp?v=12.89',
                frameWidth: 143,
                frameHeight: 220,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            jumpWidth: 58,
            jumpSheet: {
                image: 'assets/images_webp/npc_sheets/meoxiem_jump.webp?v=12.89',
                frameWidth: 175,
                frameHeight: 248,
                cols: 4,
                rows: 4,
                totalFrames: 16
            },

            sitWidth: 64,
            sitOffsetX: -5,
            sitOffsetY: 5,
            sitSheet: {
                image: 'assets/images_webp/npc_sheets/meoxiem_sit.webp?v=12.83',
                frameWidth: 192,
                frameHeight: 196,
                cols: 6,
                rows: 6,
                totalFrames: 36,
                fps: 12
            },

            walkWidth: 60,
            walkFps: 10,
            walkSpeed: 40,
            walkSheets: {
                down:  { image: 'assets/images_webp/npc_sheets/meoxiem_walk_down.webp?v=13.30',  frameWidth: 190, frameHeight: 220, cols: 3, rows: 2, totalFrames: 6 },
                up:    { image: 'assets/images_webp/npc_sheets/meoxiem_walk_up.webp?v=13.30',    frameWidth: 190, frameHeight: 220, cols: 3, rows: 2, totalFrames: 6 },
                right: { image: 'assets/images_webp/npc_sheets/meoxiem_walk_right.webp?v=13.30', frameWidth: 190, frameHeight: 220, cols: 3, rows: 2, totalFrames: 6 },
                left:  { image: 'assets/images_webp/npc_sheets/meoxiem_walk_left.webp?v=13.30',  frameWidth: 190, frameHeight: 220, cols: 3, rows: 2, totalFrames: 6 }
            }
        }
    },

    // -------------------------------------------------------------------------
    // IV-B. CẤU HÌNH GHẾ 3 LỚP (GHẾ GỐC -> NPC NGỒI -> TAY CẦM PHÍA TRƯỚC)
    // Lớp tay cầm (*_hand.webp) CHỈ xuất hiện khi có NPC ngồi vào ghế đó!
    // -------------------------------------------------------------------------
    chairSeatConfig: {
        handLayers: {
            'ghe_lv4':  'assets/images_webp/items_khutrai/ghe_lv4_hand.webp',
            'ghe_lv7':  'assets/images_webp/items_khutrai/ghe_lv7_hand.webp',
            'ghe_lv8':  'assets/images_webp/items_khutrai/ghe_lv8_hand.webp',
            'ghe_lv9':  'assets/images_webp/items_khutrai/ghe_lv9_hand.webp',
            'ghe_lv10': 'assets/images_webp/items_khutrai/ghe_lv10_hand.webp',
            'ghe_lv11': 'assets/images_webp/items_khutrai/ghe_lv11_hand.webp',
            'ghe_lv12': 'assets/images_webp/items_khutrai/ghe_lv12_hand.webp'
        },
        offsetsByChair: {
            default:    { dx: 5,  dy: -10, scale: 1.0 },
            'ghe_lv2':  { dx: 5,  dy: -8,  scale: 0.96 },
            'ghe_lv3':  { dx: 5,  dy: -9,  scale: 0.96 },
            'ghe_lv4':  { dx: 6,  dy: -11, scale: 0.98 },
            'ghe_lv5':  { dx: 5,  dy: -9,  scale: 0.96 },
            'ghe_lv6':  { dx: 5,  dy: -10, scale: 0.98 },
            'ghe_lv7':  { dx: 6,  dy: -11, scale: 0.98 },
            'ghe_lv8':  { dx: 6,  dy: -12, scale: 1.0 },
            'ghe_lv9':  { dx: 6,  dy: -11, scale: 0.98 },
            'ghe_lv10': { dx: 6,  dy: -11, scale: 1.0 },
            'ghe_lv11': { dx: 6,  dy: -12, scale: 1.0 },
            'ghe_lv12': { dx: 6,  dy: -11, scale: 1.0 }
        }
    },

    // -------------------------------------------------------------------------
    // IV-C. CẤU HÌNH 3 BỮA TIỆC ĐẶT LÊN MẶT BÀN (MUA TRONG MỤC TRANG TRÍ)
    // -------------------------------------------------------------------------
    tableFeasts: {
        'decor_tiec_cafe': {
            name: 'Tiệc Cafe',
            src: 'assets/images_webp/items_khutrai/tiec_cafe.webp',
            width: 74,
            top: -10,
            offsetX: 0
        },
        'decor_tiec_trachieu': {
            name: 'Tiệc Trà Chiều',
            src: 'assets/images_webp/items_khutrai/tiec_trachieu.webp',
            width: 74,
            top: -14,
            offsetX: 0
        },
        'decor_tiec_bbq': {
            name: 'Tiệc BBQ',
            src: 'assets/images_webp/items_khutrai/tiec_bbq.webp',
            width: 76,
            top: -10,
            offsetX: 0
        }
    },

    // -------------------------------------------------------------------------
    // V. CẤU HÌNH THƯỞNG VUỐT VE THÚ CƯNG (PET REWARD CONFIG)
    // -------------------------------------------------------------------------
    // Chu kỳ 60 phút (1 giờ) hiện đồng xu trên đầu thú cưng.
    // Thưởng vàng 1 lần theo thời gian vuốt (1-3s), tự động tăng nhẹ theo cấp đảo trung bình.
    petReward: {
        cooldownMinutes: 60,     // Chu kỳ hồi chiêu (60 phút = 1 giờ)
        intervalSeconds: 1,      // Mỗi 1 giây vuốt ve tích thêm 1 bậc thưởng
        maxCoinsPerCycle: 3,     // Tối đa 3 bậc thưởng cho 1 lần vuốt
        coinValue: 10,           // Cơ sở 10 vàng/bậc ở đầu game, tăng dần lên 50 vàng/bậc khi đảo Lv.10+
        scaleByCampLevel: true
    },

    // -------------------------------------------------------------------------
    // VI. DANH SÁCH CÁC ĐỐI TƯỢNG TRÊN BÃI CẮM TRẠI (ĐÃ CĂN CHUẨN TRÊN NỀN 400PX)
    // -------------------------------------------------------------------------
    // Tọa độ left (ngang) và top (dọc) được tính trực tiếp từ góc trên-trái (0, 0)
    // của ảnh nền 400px, đảm bảo ảnh nền và các item LUÔN CỐ ĐỊNH KHÔNG BỊ LỆCH NHAU!
    // -------------------------------------------------------------------------
    items: [
        // ==========================================
        // 0. CÁC ĐÁM MÂY BAY KHUNG CẢNH (CLOUDS)
        // 💡 MẸO ẨN / HIỆN: visible: true (HIỆN) / false (ẨN)
        //    Có thể tùy chỉnh tọa độ (left, top), độ rộng (width), độ mờ (opacity)
        // ==========================================
        {
            id: 'cloud-top',
            name: 'Đám mây bay trên (đỉnh núi Mắt Thần)',
            type: 'cloud',
            visible: true,           // Đổi thành false để ẨN, true để HIỆN
            src: 'assets/images_webp/background/may2.webp',
            left: 75,
            top: 25,
            width: 310,
            height: 'auto',
            zIndex: 4,
            opacity: 0.92
        },
        {
            id: 'cloud-bottom',
            name: 'Đám mây bay dưới (sườn núi)',
            type: 'cloud',
            visible: true,           // Đổi thành false để ẨN, true để HIỆN
            src: 'assets/images_webp/background/may1.webp',
            left: 65,
            top: 145,
            width: 280,
            height: 'auto',
            zIndex: 5,
            opacity: 0.88
        },

        // ==========================================
        // 1. VẬT TRANG TRÍ MẶC ĐỊNH (CỐ ĐỊNH)
        // 💡 MẸO ẨN / HIỆN: Bạn có thể bật hoặc tắt bất kỳ món nào dưới đây:
        //    visible: true   -> HIỂN THỊ TRÊN BÃI TRẠI
        //    visible: false  -> ẨN KHỎI BÃI TRẠI
        // ==========================================
        {
            id: 'tree-1',
            name: 'Cây thông bên trái (mỏm đá trái)',
            type: 'decor',
            visible: false,           // Đổi thành false để ẨN, true để HIỆN - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            src: 'assets/images_webp/items_khutrai/tree.webp',
            left: 45,
            top: 235,
            width: 38,
            height: 'auto',
            zIndex: 9
        },
        {
            id: 'tree-2',
            name: 'Cây thông ở giữa (sau lưng lều)',
            type: 'decor',
            visible: false,           // Đổi thành false để ẨN, true để HIỆN - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            src: 'assets/images_webp/items_khutrai/tree.webp',
            left: 200,
            top: 205,
            width: 36,
            height: 'auto',
            zIndex: 9
        },
        {
            id: 'lamp',
            name: 'Cột đèn dã ngoại (bên bờ suối - tự động ẩn nếu chưa có đèn Lv.6+)',
            type: 'decor',
            visible: true,           // Đổi thành false để ẨN, true để HIỆN - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            src: 'assets/images_webp/items_khutrai/icon_den.webp',
            left: 230,               // Tọa độ ngang cột đèn (px) - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            top: 245,                // Tọa độ dọc cột đèn (px)   - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            width: 24,               // Chiều rộng cột đèn (px)   - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            height: 'auto',
            zIndex: 5
        },
        {
            id: 'slot-lamp',
            name: 'Đèn bão treo dưới cột đèn (Tự động gắn theo đèn từ Level 6 người chơi đang có)',
            type: 'slot',
            slotKey: 'lamp',
            left: 223,               // Tọa độ ngang đèn treo (px) - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            top: 254,                // Tọa độ dọc đèn treo (px)   - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            width: 26,               // Chiều rộng đèn treo (px)   - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            height: 'auto',
            zIndex: 6
        },
        {
            id: 'caugo',
            name: 'Cầu gỗ bắc suối (Mua trong mục Trang trí)',
            type: 'shop_decor',
            decorId: 'decor_caugo',
            src: 'assets/images_webp/items_khutrai/item_caugo.webp',
            left: 245,               // Tọa độ ngang cầu gỗ mặc định (px)
            top: 255,                // Tọa độ dọc cầu gỗ mặc định (px)
            width: 78,               // Chiều rộng cầu gỗ mặc định (px)
            height: 'auto',
            zIndex: 11,
            locationOverrides: {
                'loc_dongdo':         { left: 245, top: 255, width: 78 },
                'loc_matthan':        { left: 244, top: 253, width: 78 },
                'loc_bangioc':        { left: 270, top: 266, width: 84 },
                'loc_muine':          { left: 300, top: 252, width: 86 },
                'loc_songnuocbinhba': { left: 300, top: 250, width: 86 }
            }
        },
        {
            id: 'thuyensup',
            name: 'Thuyền SUP dã ngoại (Mua trong mục Trang trí)',
            type: 'shop_decor',
            decorId: 'decor_thuyensup',
            src: 'assets/images_webp/items_khutrai/item_thuyensub.webp',
            left: 315,               // Tọa độ ngang thuyền SUP (px) - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            top: 304,                // Tọa độ dọc thuyền SUP (px)   - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            width: 68,               // Chiều rộng thuyền SUP (px)   - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            height: 'auto',
            zIndex: 12
        },

        // ==========================================
        // 2. CÁC VẬT DỤNG TRANG BỊ LINH HOẠT (SLOTS)
        // ==========================================
        {
            id: 'slot-tent',
            name: 'Lều cắm trại (Bãi cỏ bên trái)',
            type: 'slot',
            slotKey: 'tent',
            defaultSrc: 'assets/images_webp/items_khutrai/trai_lv0.webp',
            defaultName: 'Vị trí dựng Lều cắm trại',
            placeholderZIndex: 8,
            left: 108,
            top: 250,
            width: 140,
            height: 'auto',
            zIndex: 12
        },
        {
            id: 'slot-chair2',
            name: 'Ghế 2 (Bên phải, phía sau bàn)',
            type: 'slot',
            slotKey: 'chair2',
            defaultSrc: 'assets/images_webp/items_khutrai/ghe_lv0_2.webp',
            defaultName: 'Vị trí đặt Ghế dã ngoại',
            placeholderZIndex: 9,
            left: 230,
            top: 315,
            width: 66,
            height: 'auto',
            zIndex: 14
        },
        {
            id: 'slot-chair1',
            name: 'Ghế 1 (Ghế trung tâm cạnh cửa lều)',
            type: 'slot',
            slotKey: 'chair1',
            defaultSrc: 'assets/images_webp/items_khutrai/ghe_lv0_1.webp',
            defaultName: 'Vị trí đặt Ghế dã ngoại',
            placeholderZIndex: 10,
            left: 178,
            top: 338,
            width: 66,
            height: 'auto',
            zIndex: 15
        },
        {
            id: 'slot-table',
            name: 'Bàn dã ngoại (Phía trước ghế 2)',
            type: 'slot',
            slotKey: 'table',
            defaultSrc: 'assets/images_webp/items_khutrai/ban_lv0.webp',
            defaultName: 'Vị trí đặt Bàn dã ngoại',
            placeholderZIndex: 11,
            left: 236,
            top: 364,
            width: 75,
            height: 75,
            zIndex: 16,
            fit: 'contain'
        },
        {
            id: 'slot-drink1',
            name: 'Đồ uống trên bàn (Ly trái)',
            type: 'slot',
            slotKey: 'drink1',
            left: 249,
            top: 380,
            width: 20,
            height: 'auto',
            zIndex: 17
        },
        {
            id: 'slot-drink2',
            name: 'Đồ uống trên bàn (Ly giữa)',
            type: 'slot',
            slotKey: 'drink2',
            left: 265,
            top: 372,
            width: 20,
            height: 'auto',
            zIndex: 17
        },
        {
            id: 'slot-flower',
            name: 'Lọ hoa đặt trên bàn (Bên phải)',
            type: 'slot',
            slotKey: 'flower',
            left: 281,
            top: 374,
            width: 24,
            height: 'auto',
            zIndex: 17
        },
        {
            id: 'slot-stove',
            name: 'Bếp nướng dã ngoại (Phía trước ghế 1)',
            type: 'slot',
            slotKey: 'stove',
            left: 202,
            top: 410,
            width: 40,
            height: 'auto',
            zIndex: 17
        },

        // ==========================================
        // 3. VỊ TRÍ THÚ CƯNG ĐỒNG HÀNH TRÊN BÃI CỎ (PET SLOT)
        // ==========================================
        // Thú cưng sẽ tự động hiển thị theo con vật người chơi chọn mua (SAVE.activePet).
        // NẾU CON VẬT NÀO CHƯA CÓ CHUYỂN ĐỘNG THÌ HỆ THỐNG SẼ TỰ ĐỘNG ĐỂ TRỐNG BÃI CỎ!
        // Toàn bộ hoạt ảnh, thời gian, frame chi tiết của từng con đã được gom riêng ở mục "IV. pets" ở trên.
        {
            id: 'slot-pet',
            name: 'Thú cưng đồng hành (Gán theo người mua)',
            type: 'pet',             // Tự động lấy hoạt ảnh theo con vật SAVE.activePet
            left: 108,               // Tọa độ ngang mặc định (px) - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            top: 320,                // Tọa độ dọc mặc định (px)   - BẠN CHỦ ĐỘNG SỬA TẠI ĐÂY
            width: 76,               // Chiều rộng khung bãi cỏ (px)
            height: 90,              // Chiều cao khung bãi cỏ (px)
            zIndex: 18               // Phân lớp hiển thị (nằm trên bãi cỏ, cạnh bếp/ghế)
        }

        // ==========================================
        // MẪU ĐỂ BẠN TỰ THÊM ĐỐI TƯỢNG MỚI:
        // (Chỉ cần copy mẫu dưới, bỏ // và điền thông số)
        // ==========================================
        /*
        ,{
            id: 'my-decor-item',
            name: 'Tên đồ trang trí mới',
            type: 'decor',
            src: 'assets/images_webp/items_khutrai/ten_anh.webp',
            left: 120,
            top: 200,
            width: 80,
            height: 'auto',
            zIndex: 10
        }
        */
    ]
};

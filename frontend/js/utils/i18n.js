/**
 * Dịch vụ đa ngôn ngữ i18n cho Rêve Café & Tea
 * Hỗ trợ chuyển đổi Tiếng Việt (vi) và Tiếng Anh (en)
 * Lưu trạng thái vào localStorage để duy trì giữa các trang
 */

var ReveI18n = (function() {
    'use strict';

    const STORAGE_KEY = 'reve_language';
    const DEFAULT_LANG = 'vi';

    // Cố định trạng thái ngôn ngữ tiếng Việt trong localStorage
    try {
        localStorage.setItem(STORAGE_KEY, 'vi');
    } catch (e) {}

    // Từ điển văn bản giao diện
    const TRANSLATIONS = {
        vi: {
            brand_name: "Rêve Café & Tea",
            brand_slogan: "CAFÉ & TEA",

            // Topbar
            topbar_loyalty: "Chương trình Khách Hàng Thân Thiết Rêve: Tích điểm đổi quà đến 20%",
            topbar_about: "Giới thiệu",
            topbar_contact: "Liên hệ",

            // Header
            search_placeholder: "Xin chào, hôm nay bạn muốn uống gì?",
            search_aria: "Tìm kiếm sản phẩm",
            header_delivery: "Giao tận nơi",
            header_greeting: "Xin chào,",
            header_account_title: "Tài khoản",
            header_login_status: "Đăng nhập",
            header_login: "Đăng nhập",
            header_account: "Tài khoản",
            header_cart: "Giỏ hàng",

            // Navigation
            nav_home: "Trang chủ",
            nav_menu: "Thực đơn",
            nav_about: "Giới thiệu",
            nav_contact: "Liên hệ",
            nav_fast_delivery: "Giao nhanh 30 phút • Giữ lạnh trọn vị",

            // Categories
            sidebar_title: "DANH MỤC",
            cat_all: "Tất cả sản phẩm",
            "cat_ca-phe": "Cà phê",
            "cat_tra": "Trà",
            "cat_banh-ngot": "Bánh ngọt",
            "cat_phu-kien-reve": "Phụ kiện Rêve",
            "cat_ca-phe-dong-goi": "Cà phê đóng gói",
            "cat_bot-matcha": "Bột Matcha",

            // Menu Sections
            sec_flash_sale: "Flash Sale",
            sec_flash_limit: "Giới hạn hôm nay",
            sec_ends_in: "Kết thúc sau:",
            sec_new_arrivals: "Món Mới",
            sec_new_arrivals_sub: "Vừa Lên Kệ Tuần Này",
            sec_new_arrivals_badge: "4 Món Mới Nhất",
            sec_winter_collection: "Bộ Sưu Tập Mùa Đông 2026",
            sec_winter_season_pill: "Winter 2026 Edition",
            sec_winter_desc: "Sắc màu ấm áp, phong cách tối giản thanh lịch. Giữ trọn hơi ấm đồ uống yêu thích trong những ngày đông cùng các phụ kiện chính thức Rêve.",
            winter_showcase_badge: "WINTER 2026 EDITION",
            winter_showcase_title: "Bộ Sưu Tập Mùa Đông 2026",
            winter_showcase_desc: "Sắc màu ấm áp, phong cách tối giản thanh lịch. Giữ trọn hơi ấm đồ uống yêu thích trong những ngày đông cùng các phụ kiện chính thức Rêve.",
            winter_showcase_cta: "Khám phá bộ sưu tập",
            winter_showcase_quickview: "Xem chi tiết",
            sec_bestsellers: "Món Được Yêu Thích",
            sec_bestsellers_sub: "Tuyển Chọn Đậm Vị",
            sec_view_all: "Xem toàn bộ",
            sec_combos: "Combo Rêve Tiết Kiệm",
            sec_combos_sub: "Tiết Kiệm Lên Đến 14.000đ",
            sec_catalog: "Danh Mục Sản Phẩm",

            // Sorting
            sort_label: "Sắp xếp:",
            sort_default: "Mặc định",
            sort_name_asc: "Tên A → Z",
            sort_name_desc: "Tên Z → A",
            sort_price_asc: "Giá tăng dần",
            sort_price_desc: "Giá giảm dần",
            sort_newest: "Hàng mới nhất",

            // Product & Quick View
            btn_add_to_cart: "Thêm vào giỏ hàng",
            btn_quickview: "Xem nhanh",
            btn_choose_options: "Chọn món",
            lbl_description: "MÔ TẢ SẢN PHẨM",
            lbl_size: "SIZE / QUY CÁCH",
            lbl_sugar: "ĐƯỜNG",
            lbl_ice: "ĐÁ",
            lbl_toppings: "TOPPING THÊM",
            lbl_note: "GHI CHÚ CHO QUÁN",
            placeholder_note: "Ví dụ: Ít đường, ít đá, đóng gói mang đi...",
            lbl_quantity: "Số lượng",
            lbl_total: "Tổng cộng:",
            badge_sale: "Flash Sale",
            badge_new: "Mới",
            badge_bestseller: "Bán chạy",

            // Cart & Mini Cart
            cart_title: "Giỏ Hàng",
            cart_empty: "Giỏ hàng đang trống",
            cart_subtotal: "Tạm tính:",
            cart_shipping: "Phí giao hàng:",
            cart_discount: "Giảm giá:",
            cart_total: "Tổng thanh toán:",
            btn_checkout: "Tiến hành thanh toán",
            btn_view_cart: "Xem giỏ hàng đầy đủ",

            // Contact
            contact_hotline_title: "Hotline Đặt Món & Hỗ Trợ",
            contact_hotline_hint: "Hỗ trợ 08:00 - 22:30 hàng ngày",
            contact_email_title: "Hòm Thư Điện Tử",
            contact_email_hint: "Phản hồi thư trong vòng 24 giờ",
            contact_hours_title: "Thời Gian Phục Vụ",
            contact_hours_text: "Thứ Hai - Chủ Nhật: 08:00 - 22:30",
            contact_hours_hint: "Giao hàng tận nơi qua website 30 phút",
            contact_form_subhead: "Gửi Tin Nhắn",
            contact_form_heading: "Để Lại Lời Nhắn Cho Rêve",
            contact_form_desc: "Dù là góp ý về hương vị món, phản ánh chất lượng phục vụ hay tìm hiểu cơ hội hợp tác, chúng mình đều rất trân trọng và phản hồi sớm nhất!",
            contact_fullname: "Họ và tên",
            contact_phone: "Số điện thoại",
            contact_email: "Địa chỉ email",
            contact_topic: "Chủ đề liên hệ",
            contact_message: "Nội dung tin nhắn",
            btn_send_message: "Gửi Tin Nhắn Đi",

            // Toast notifications
            toast_added: "Đã thêm vào giỏ hàng",
            toast_voucher_copied: "Đã sao chép mã ưu đãi",

            // 4 Poster quảng bá thương hiệu trang chủ
            poster_coffee_tag: "✨ CÀ PHÊ NGUYÊN BẢN",
            poster_coffee_title: "CÀ PHÊ RÊVE",
            poster_coffee_desc: "Chắt lọc từ những hạt cà phê Cầu Đất rang mộc thượng hạng, hòa quyện cùng lớp kem béo ngậy độc quyền cho hương vị đậm đà, khó quên.",
            poster_coffee_cta: "Khám phá cà phê",

            poster_tea_tag: "🍃 TRÀ TƯƠI & MATCHA UJI",
            poster_tea_title: "TRÀ & MATCHA",
            poster_tea_desc: "Búp trà cao nguyên ủ lạnh thanh tao hòa cùng bột Matcha Uji Nhật Bản nguyên chất, mang lại từng ngụm ngọt mát và thư thái trọn ngày dài.",
            poster_tea_cta: "Khám phá trà",

            poster_pastry_tag: "🥐 BÁNH TƯƠI MỖI NGÀY",
            poster_pastry_title: "BÁNH NGỌT RÊVE",
            poster_pastry_desc: "Bánh sừng bò ngàn lớp thơm lừng bơ Pháp giòn rụm cùng các món bánh tươi mềm xốp, kết hợp hoàn hảo cùng tách cà phê thơm nồng.",
            poster_pastry_cta: "Xem bánh ngọt",

            poster_winter_tag: "❄️ PHỤ KIỆN RÊVE",
            poster_winter_title: "BỘ SƯU TẬP WINTER 2026",
            poster_winter_desc: "Bình giữ nhiệt, ly và túi tote mang sắc màu mùa đông của Rêve. Một chút ấm áp dành cho những ngày se lạnh.",
            poster_winter_cta: "Khám phá bộ sưu tập",

            // Featured Signature Banner
            featured_banner_title: "Khám phá hương vị đại diện của Rêve — Xem thực đơn 47 món",
            featured_banner_aria: "Khám phá hương vị đại diện của Rêve — Tinh hoa cà phê, trà tươi, matcha và bánh ngọt. Nhấn để xem toàn bộ 47 món thực đơn.",
            featured_banner_alt: "Dấu ấn Rêve — Khám phá hương vị đại diện của Rêve: cà phê, trà tươi, matcha và bánh ngọt chuẩn vị"
        },
        en: {
            brand_name: "Rêve Café & Tea",
            brand_slogan: "CAFÉ & TEA",

            // Topbar
            topbar_loyalty: "Rêve Loyalty Program: Earn points & redeem gifts up to 20%",
            topbar_about: "About Us",
            topbar_contact: "Contact",

            // Header
            search_placeholder: "Hello, what would you like to drink today?",
            search_aria: "Search products",
            header_delivery: "Delivery",
            header_greeting: "Hello,",
            header_account_title: "Account",
            header_login_status: "Log in",
            header_login: "Log in",
            header_account: "Account",
            header_cart: "Cart",

            // Navigation
            nav_home: "Home",
            nav_menu: "Menu",
            nav_about: "About Us",
            nav_contact: "Contact",
            nav_fast_delivery: "Fast 30-min delivery • Fresh & Cold",

            // Categories
            sidebar_title: "CATEGORIES",
            cat_all: "All Products",
            "cat_ca-phe": "Coffee",
            "cat_tra": "Tea",
            "cat_banh-ngot": "Pastries",
            "cat_phu-kien-reve": "Rêve Accessories",
            "cat_ca-phe-dong-goi": "Packaged Coffee",
            "cat_bot-matcha": "Matcha Powder",

            // Menu Sections
            sec_flash_sale: "Flash Sale",
            sec_flash_limit: "Today Only",
            sec_ends_in: "Ends in:",
            sec_new_arrivals: "New Arrivals",
            sec_new_arrivals_sub: "Just Arrived This Week",
            sec_new_arrivals_badge: "4 Latest Items",
            sec_winter_collection: "Winter 2026 Collection",
            sec_winter_season_pill: "Winter 2026 Edition",
            sec_winter_desc: "Warm tones, elegant minimalist style. Keep your favorite drinks perfectly warm through winter days with official Rêve accessories.",
            winter_showcase_badge: "WINTER 2026 EDITION",
            winter_showcase_title: "Winter 2026 Collection",
            winter_showcase_desc: "Warm tones, elegant minimalist style. Keep your favorite drinks perfectly warm through winter days with official Rêve accessories.",
            winter_showcase_cta: "Explore Collection",
            winter_showcase_quickview: "Quick View",
            sec_bestsellers: "Bestsellers",
            sec_bestsellers_sub: "Signature Selection",
            sec_view_all: "View All",
            sec_combos: "Rêve Value Combos",
            sec_combos_sub: "Save Up To 14,000đ",
            sec_catalog: "Product Catalog",

            // Sorting
            sort_label: "Sort by:",
            sort_default: "Default",
            sort_name_asc: "Name A → Z",
            sort_name_desc: "Name Z → A",
            sort_price_asc: "Price: Low to High",
            sort_price_desc: "Price: High to Low",
            sort_newest: "Newest",

            // Product & Quick View
            btn_add_to_cart: "Add to Cart",
            btn_quickview: "Quick View",
            btn_choose_options: "Select Options",
            lbl_description: "PRODUCT DESCRIPTION",
            lbl_size: "SIZE / SPECIFICATION",
            lbl_sugar: "SUGAR LEVEL",
            lbl_ice: "ICE LEVEL",
            lbl_toppings: "EXTRA TOPPINGS",
            lbl_note: "ORDER NOTES",
            placeholder_note: "E.g., Less sugar, less ice, takeaway packaging...",
            lbl_quantity: "Quantity",
            lbl_total: "Total:",
            badge_sale: "Flash Sale",
            badge_new: "New",
            badge_bestseller: "Bestseller",

            // Cart & Mini Cart
            cart_title: "Shopping Cart",
            cart_empty: "Your cart is empty",
            cart_subtotal: "Subtotal:",
            cart_shipping: "Shipping fee:",
            cart_discount: "Discount:",
            cart_total: "Total payment:",
            btn_checkout: "Proceed to Checkout",
            btn_view_cart: "View Full Cart",

            // Contact
            contact_hotline_title: "Order & Support Hotline",
            contact_hotline_hint: "Available 08:00 - 22:30 daily",
            contact_email_title: "Official Email",
            contact_email_hint: "Responses within 24 hours",
            contact_hours_title: "Opening Hours",
            contact_hours_text: "Monday - Sunday: 08:00 - 22:30",
            contact_hours_hint: "Fast delivery via website in 30 minutes",
            contact_form_subhead: "Send A Message",
            contact_form_heading: "Leave A Message For Rêve",
            contact_form_desc: "Whether it's feedback on taste, service quality, or partnership inquiries, we truly appreciate and will respond promptly!",
            contact_fullname: "Full Name",
            contact_phone: "Phone Number",
            contact_email: "Email Address",
            contact_topic: "Inquiry Topic",
            contact_message: "Message Details",
            btn_send_message: "Send Message",

            // Toast notifications
            toast_added: "Added to cart successfully",
            toast_voucher_copied: "Voucher code copied",

            // 4 Brand Showcase Posters
            poster_coffee_tag: "✨ ORIGINAL COFFEE",
            poster_coffee_title: "RÊVE COFFEE",
            poster_coffee_desc: "Crafted from premium Cau Dat roasted beans and blended with signature smooth cream for a rich, unforgettable Vietnamese coffee taste.",
            poster_coffee_cta: "Discover Coffee",

            poster_tea_tag: "🍃 FRESH TEA & UJI MATCHA",
            poster_tea_title: "TEA & MATCHA",
            poster_tea_desc: "Cold-brewed highland whole tea leaves paired with authentic Japanese Uji matcha, delivering refreshing and soothing sips all day.",
            poster_tea_cta: "Discover Tea",

            poster_pastry_tag: "🥐 FRESHLY BAKED DAILY",
            poster_pastry_title: "RÊVE PASTRIES",
            poster_pastry_desc: "Crispy golden multi-layered French butter croissants and delicate artisan cakes, perfectly paired with your warm cup of coffee.",
            poster_pastry_cta: "Explore Pastries",

            poster_winter_tag: "❄️ RÊVE ACCESSORIES",
            poster_winter_title: "WINTER 2026 COLLECTION",
            poster_winter_desc: "Thermal tumblers, mugs, and canvas totes in signature Rêve winter colors. A touch of warmth for chilly days.",
            poster_winter_cta: "Explore Collection",

            // Featured Signature Banner
            featured_banner_title: "Discover The Signature Flavors Of Rêve — Explore 47 Menu Items",
            featured_banner_aria: "Discover The Signature Flavors Of Rêve — The finest coffee, fresh tea, matcha, and fine pastries. Click to explore our full menu.",
            featured_banner_alt: "Rêve Signature — Discover the signature flavors of Rêve: handcrafted coffee, fresh tea, matcha, and fine pastries"
        }
    };

    // Từ điển dịch tên sản phẩm mẫu sang Tiếng Anh (fallback về tiếng Việt)
    const PRODUCT_NAME_TRANSLATIONS = {
        // Cà phê
        "ca-phe-reve": "Rêve Signature Coffee",
        "phin-sua-da": "Vietnamese Traditional Iced Milk Coffee",
        "bac-xiu": "Saigon White Coffee (Bạc Xỉu)",
        "americano": "Americano",
        "latte-nong": "Hot Latte",
        "cappuccino": "Cappuccino",
        "espresso": "Espresso Single",
        "cold-brew-truyen-thong": "Traditional Cold Brew",
        "cold-brew-cam-sa": "Orange Lemongrass Cold Brew",
        "ca-phe-muoi": "Salted Cream Coffee",
        "caramel-macchiato": "Caramel Macchiato",

        // Trà
        "tra-sen-vang": "Golden Lotus Seed Tea",
        "tra-dao-cam-sa": "Peach Orange Lemongrass Tea",
        "tra-o-long-sua": "Oolong Milk Tea",
        "tra-vai-hoa-lai": "Lychee Jasmine Tea",
        "tra-nhai-kem-cheese": "Jasmine Tea with Cheese Foam",
        "matcha-latte": "Matcha Latte",
        "matcha-dau": "Fresh Strawberry Matcha",
        "tra-xoai-nhiet-doi": "Tropical Mango Tea",
        "tra-sua-tran-chau-duong-den": "Brown Sugar Pearl Milk Tea",
        "tra-hoa-cuc-mat-ong": "Honey Chamomile Tea",

        // Bánh ngọt
        "croissant-bo": "French Butter Croissant",
        "tiramisu": "Classic Tiramisu",
        "mousse-socola": "Belgian Chocolate Mousse",
        "reve-dau-kem-sua": "Rêve Strawberry Milk Cake",
        "cheesecake-viet-quat": "Blueberry Cheesecake",
        "banh-mi-hoa-cuc": "Brioche French Loaf",

        // Phụ kiện Rêve (đặc biệt Winter 2026)
        "binh-reve-original": "Rêve Original Insulated Bottle",
        "binh-reve-winter-2026-kem-nga": "Rêve Winter 2026 Bottle – Ivory Cream",
        "binh-reve-winter-2026-do-do": "Rêve Winter 2026 Bottle – Crimson Red",
        "ly-reve-cafe": "Rêve Café Tumbler",
        "ly-reve-winter-2026": "Rêve Winter 2026 Tumbler",
        "tui-tote-reve-winter-2026": "Rêve Winter 2026 Canvas Tote Bag"
    };

    /**
     * Lấy ngôn ngữ hiện tại từ localStorage
     */
    function getLanguage() {
        return 'vi';
    }

    /**
     * Đặt ngôn ngữ mới, lưu vào localStorage và cập nhật DOM
     */
    function setLanguage(lang) {
        try {
            localStorage.setItem(STORAGE_KEY, 'vi');
        } catch (e) {}

        document.documentElement.setAttribute('lang', 'vi');
        document.title = "Rêve Café & Tea";

        applyTranslations('vi');

        try {
            window.dispatchEvent(new CustomEvent('reve:languageChange', { detail: { language: 'vi' } }));
        } catch (e) {}

        return 'vi';
    }

    /**
     * Tra cứu từ khóa dịch
     */
    function t(key, fallback = '') {
        const lang = getLanguage();
        if (TRANSLATIONS[lang] && TRANSLATIONS[lang][key] !== undefined) {
            return TRANSLATIONS[lang][key];
        }
        if (TRANSLATIONS[DEFAULT_LANG] && TRANSLATIONS[DEFAULT_LANG][key] !== undefined) {
            return TRANSLATIONS[DEFAULT_LANG][key];
        }
        return fallback || key;
    }

    /**
     * Dịch tên sản phẩm (fallback về tên tiếng Việt gốc)
     */
    function tProductName(slug, originalName) {
        const lang = getLanguage();
        if (lang === 'en' && slug && PRODUCT_NAME_TRANSLATIONS[slug]) {
            return PRODUCT_NAME_TRANSLATIONS[slug];
        }
        return originalName;
    }

    // SVG chuẩn vector cho lá cờ Việt Nam và Vương Quốc Anh (Union Jack)
    const FLAG_VN_SVG = `<svg class="flag-icon-svg" viewBox="0 0 60 40" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"><rect width="60" height="40" fill="#DA251D"/><polygon points="30,7 33.8,18.5 45.8,18.5 36.1,25.5 39.8,37 30,30 20.2,37 23.9,25.5 14.2,18.5 26.2,18.5" fill="#FFFF00"/></svg>`;

    const FLAG_UK_SVG = `<svg class="flag-icon-svg" viewBox="0 0 60 40" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"><clipPath id="uk-clip"><rect width="60" height="40"/></clipPath><g clip-path="url(#uk-clip)"><rect width="60" height="40" fill="#012169"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#FFFFFF" stroke-width="8"/><path d="M0 0 L60 40 M60 0 L0 40" stroke="#C8102E" stroke-width="4"/><path d="M30 0 v40 M0 20 h60" stroke="#FFFFFF" stroke-width="12"/><path d="M30 0 v40 M0 20 h60" stroke="#C8102E" stroke-width="7"/></g></svg>`;

    /**
     * Cập nhật giao diện nút switcher trên Header bằng lá cờ SVG trực quan
     */
    function updateHeaderSwitcherUI(lang) {
        const wrap = document.getElementById("langCurrentFlagWrap");
        const optVi = document.getElementById("optFlagVi");
        const optEn = document.getElementById("optFlagEn");
        const btn = document.getElementById("langSwitcherBtn");

        if (wrap) {
            // Phong cách thương hiệu cà phê lớn:
            // Khi đang ở Tiếng Việt, hiển thị lá cờ Vương Quốc Anh 🇬🇧 để gợi ý người dùng bấm chuyển sang English
            // Khi đang ở English, hiển thị lá cờ Việt Nam 🇻🇳 để bấm chuyển về Tiếng Việt
            wrap.innerHTML = lang === 'en' ? FLAG_VN_SVG : FLAG_UK_SVG;
        }
        if (optVi) optVi.innerHTML = FLAG_VN_SVG;
        if (optEn) optEn.innerHTML = FLAG_UK_SVG;

        if (btn) {
            btn.setAttribute('aria-label', lang === 'en' ? 'Switch to Vietnamese (Tiếng Việt)' : 'Switch to English');
            btn.setAttribute('title', lang === 'en' ? 'Chuyển sang Tiếng Việt' : 'Switch to English');
        }

        // Cập nhật class active trong dropdown options
        document.querySelectorAll('.lang-option').forEach(opt => {
            const optLang = opt.getAttribute('data-lang');
            if (optLang === lang) {
                opt.classList.add('active');
                opt.setAttribute('aria-selected', 'true');
            } else {
                opt.classList.remove('active');
                opt.setAttribute('aria-selected', 'false');
            }
        });
    }

    /**
     * Quét và áp dụng bản dịch cho toàn bộ cây DOM
     */
    function applyTranslations(lang) {
        if (!lang) lang = getLanguage();
        const dict = TRANSLATIONS[lang] || TRANSLATIONS.vi;

        // Luôn đảm bảo tiêu đề tab đúng quy chuẩn thương hiệu duy nhất: "Rêve Café & Tea"
        document.title = "Rêve Café & Tea";

        // Cập nhật các phần tử có data-i18n
        document.querySelectorAll('[data-i18n]').forEach(el => {
            const key = el.getAttribute('data-i18n');
            if (dict[key] !== undefined) {
                el.textContent = dict[key];
            }
        });

        // Cập nhật placeholder
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
            const key = el.getAttribute('data-i18n-placeholder');
            if (dict[key] !== undefined) {
                el.setAttribute('placeholder', dict[key]);
            }
        });

        // Cập nhật aria-label, title, alt cho các phần tử đa ngôn ngữ
        document.querySelectorAll('[data-i18n-aria]').forEach(el => {
            const key = el.getAttribute('data-i18n-aria');
            if (dict[key] !== undefined) {
                el.setAttribute('aria-label', dict[key]);
            }
        });
        document.querySelectorAll('[data-i18n-title]').forEach(el => {
            const key = el.getAttribute('data-i18n-title');
            if (dict[key] !== undefined) {
                el.setAttribute('title', dict[key]);
            }
        });
        document.querySelectorAll('[data-i18n-alt]').forEach(el => {
            const key = el.getAttribute('data-i18n-alt');
            if (dict[key] !== undefined) {
                el.setAttribute('alt', dict[key]);
            }
        });

        // Cập nhật hiển thị phụ đề dịch tiếng Anh & hỗ trợ đổi ảnh khi có bản EN riêng
        const featuredCaption = document.getElementById("featuredPosterEnCaption");
        const featuredImg = document.getElementById("featuredPosterImg");
        if (lang === 'en') {
            if (featuredCaption) featuredCaption.style.display = "flex";
            if (featuredImg) {
                const enSrc = featuredImg.getAttribute('data-src-en');
                // Kiểm tra nếu file tiếng Anh tồn tại và có thể tải
                if (enSrc) {
                    const testImg = new Image();
                    testImg.onload = function() { featuredImg.src = enSrc; };
                    testImg.src = enSrc;
                }
            }
        } else {
            if (featuredCaption) featuredCaption.style.display = "none";
            if (featuredImg) {
                const viSrc = featuredImg.getAttribute('data-src-vi');
                if (viSrc) featuredImg.src = viSrc;
            }
        }

        // Cập nhật placeholder tìm kiếm header
        const searchInput = document.getElementById("headerSearchInput");
        if (searchInput) {
            searchInput.setAttribute('aria-label', dict.search_aria);
        }
        const animatedPlaceholder = document.querySelector(".placeholder-text-item");
        if (animatedPlaceholder) {
            animatedPlaceholder.textContent = dict.search_placeholder;
        }

        // Cập nhật nhãn Hotline giao tận nơi
        const deliveryLabel = document.querySelector(".header-hotline-action .account-label");
        if (deliveryLabel) {
            deliveryLabel.textContent = dict.header_delivery || "Giao tận nơi";
        }

        // Cập nhật nút tài khoản
        const accountVal = document.querySelector("#headerUserAccount .account-val");
        const accountLabel = document.querySelector("#headerUserAccount .account-label");
        if (accountLabel && (!window.currentUser || !window.currentUser.name)) {
            accountLabel.textContent = dict.header_account_title || "Tài khoản";
        }
        if (accountVal && (!window.currentUser || !window.currentUser.name)) {
            accountVal.textContent = dict.header_login_status || "Đăng nhập";
        }

        // Cập nhật nút giỏ hàng
        const cartLabel = document.querySelector(".cart-btn-label");
        if (cartLabel) {
            cartLabel.textContent = dict.header_cart;
        }

        // Cập nhật menu điều hướng chính
        const navLinks = document.querySelectorAll(".main-nav-bar .nav-link, .mobile-nav-list .mobile-nav-link");
        navLinks.forEach(link => {
            const span = link.querySelector("span");
            if (!span) return;
            const href = link.getAttribute("href");
            if (href === "/") span.textContent = dict.nav_home;
            else if (href === "/thuc-don/") span.textContent = dict.nav_menu;
            else if (href === "/gioi-thieu/") span.textContent = dict.nav_about;
            else if (href === "/lien-he/") span.textContent = dict.nav_contact;
        });

        const fastNotice = document.querySelector(".nav-right-notice span");
        if (fastNotice) fastNotice.textContent = dict.nav_fast_delivery;

        const sidebarHead = document.querySelector(".sidebar-header-title");
        if (sidebarHead) sidebarHead.textContent = dict.sidebar_title;

        // Cập nhật tiêu đề các section trên menu page
        const fsHeading = document.querySelector(".flash-heading");
        if (fsHeading) fsHeading.textContent = dict.sec_flash_sale;
        const fsLimitPill = document.querySelector(".flash-sale-badge-pill span");
        if (fsLimitPill) fsLimitPill.textContent = dict.sec_flash_limit;
        const fsCountdownLabel = document.querySelector(".countdown-label");
        if (fsCountdownLabel) fsCountdownLabel.textContent = dict.sec_ends_in;

        // Món mới (chỉ giữ tiêu đề, không có subtitle hay badge)
        const newSecTitle = document.querySelector("#newArrivals .section-heading");
        if (newSecTitle) newSecTitle.textContent = dict.sec_new_arrivals;

        // Winter 2026 Collection
        const winterTitle = document.querySelector(".winter-banner-title");
        if (winterTitle) winterTitle.textContent = dict.sec_winter_collection;
        const winterDesc = document.querySelector(".winter-banner-desc");
        if (winterDesc) winterDesc.textContent = dict.sec_winter_desc;

        const winterIntroBadge = document.querySelector(".winter-intro-badge span");
        if (winterIntroBadge) winterIntroBadge.textContent = dict.winter_showcase_badge;
        const winterIntroTitle = document.querySelector(".winter-intro-title");
        if (winterIntroTitle) {
            winterIntroTitle.innerHTML = dict.winter_showcase_title.includes("Mùa Đông")
                ? "Bộ Sưu Tập<br>Mùa Đông 2026"
                : "Winter 2026<br>Collection";
        }
        const winterIntroDesc = document.querySelector(".winter-intro-desc");
        if (winterIntroDesc) winterIntroDesc.textContent = dict.winter_showcase_desc;
        const winterIntroCta = document.querySelector(".btn-winter-cta span");
        if (winterIntroCta) winterIntroCta.textContent = dict.winter_showcase_cta;

        // Bestsellers
        const bestTitle = document.querySelector("#bestsellers .section-heading");
        if (bestTitle) bestTitle.textContent = dict.sec_bestsellers;
        const bestSub = document.querySelector("#bestsellers .section-subhead");
        if (bestSub) bestSub.textContent = dict.sec_bestsellers_sub;
        const bestViewAll = document.querySelector("#bestsellers .section-view-all span");
        if (bestViewAll) bestViewAll.textContent = dict.sec_view_all;

        // Combos
        const comboTitle = document.querySelector("#combosSection .section-heading");
        if (comboTitle) comboTitle.textContent = dict.sec_combos;
        const comboSub = document.querySelector("#combosSection .section-subhead");
        if (comboSub) comboSub.textContent = dict.sec_combos_sub;

        // Sắp xếp
        const sortLabelSpan = document.querySelector(".catalog-filter-sort .filter-label span");
        if (sortLabelSpan) sortLabelSpan.textContent = dict.sort_label;
        const sortSelect = document.getElementById("catalogSortSelect");
        if (sortSelect) {
            const optDefault = sortSelect.querySelector('option[value="default"]');
            if (optDefault) optDefault.textContent = dict.sort_default;
            const optNameAsc = sortSelect.querySelector('option[value="name-asc"]');
            if (optNameAsc) optNameAsc.textContent = dict.sort_name_asc;
            const optNameDesc = sortSelect.querySelector('option[value="name-desc"]');
            if (optNameDesc) optNameDesc.textContent = dict.sort_name_desc;
            const optPriceAsc = sortSelect.querySelector('option[value="price-asc"]');
            if (optPriceAsc) optPriceAsc.textContent = dict.sort_price_asc;
            const optPriceDesc = sortSelect.querySelector('option[value="price-desc"]');
            if (optPriceDesc) optPriceDesc.textContent = dict.sort_price_desc;
            const optNewest = sortSelect.querySelector('option[value="newest"]');
            if (optNewest) optNewest.textContent = dict.sort_newest;
        }

        // Mini Cart Drawer
        const miniCartTitleSpan = document.querySelector(".mini-cart-header-title span");
        if (miniCartTitleSpan) {
            const count = document.getElementById("miniCartItemsCount")?.textContent || "";
            miniCartTitleSpan.innerHTML = `${dict.cart_title} <strong id="miniCartItemsCount">${count}</strong>`;
        }
        const subtotalLabel = document.querySelector(".subtotal-label");
        if (subtotalLabel) subtotalLabel.textContent = dict.cart_total;
        const miniCartCheckoutBtn = document.getElementById("miniCartCheckoutBtn");
        if (miniCartCheckoutBtn) miniCartCheckoutBtn.textContent = dict.btn_checkout;
        const miniCartViewBtn = document.querySelector(".btn-drawer-cart");
        if (miniCartViewBtn) miniCartViewBtn.textContent = dict.btn_view_cart;

        // Contact Page info
        const contactCards = document.querySelectorAll(".contact-cards-grid .contact-card");
        if (contactCards && contactCards.length === 3) {
            const c1Title = contactCards[0].querySelector(".contact-card-title");
            if (c1Title) c1Title.textContent = dict.contact_hotline_title;
            const c1Hint = contactCards[0].querySelector(".contact-card-hint");
            if (c1Hint) c1Hint.textContent = dict.contact_hotline_hint;

            const c2Title = contactCards[1].querySelector(".contact-card-title");
            if (c2Title) c2Title.textContent = dict.contact_email_title;
            const c2Hint = contactCards[1].querySelector(".contact-card-hint");
            if (c2Hint) c2Hint.textContent = dict.contact_email_hint;

            const c3Title = contactCards[2].querySelector(".contact-card-title");
            if (c3Title) c3Title.textContent = dict.contact_hours_title;
            const c3Hint = contactCards[2].querySelector(".contact-card-hint");
            if (c3Hint) c3Hint.textContent = dict.contact_hours_hint;
        }
        const contactFormSub = document.querySelector(".contact-form-wrap .section-subhead");
        if (contactFormSub) contactFormSub.textContent = dict.contact_form_subhead;
        const contactFormHeading = document.querySelector(".contact-form-heading");
        if (contactFormHeading) contactFormHeading.textContent = dict.contact_form_heading;
        const contactFormDesc = document.querySelector(".contact-form-desc");
        if (contactFormDesc) contactFormDesc.textContent = dict.contact_form_desc;
        const btnContactSubmit = document.querySelector(".btn-submit-contact span");
        if (btnContactSubmit) btnContactSubmit.textContent = dict.btn_send_message;

        // Cập nhật Sidebar categories nếu đang ở trang Thực đơn
        if (typeof renderSidebarCategories === 'function') {
            renderSidebarCategories();
        }

        // Cập nhật tiêu đề catalog
        if (typeof updateCatalogTitleAndBadge === 'function') {
            updateCatalogTitleAndBadge();
        }

        // Cập nhật lại sản phẩm trên các lưới nếu ở trang Thực đơn để áp dụng tên dịch
        if (typeof renderBestsellers === 'function' && document.getElementById("bestsellerGrid")) {
            renderBestsellers();
        }
        if (typeof renderNewArrivals === 'function' && document.getElementById("newArrivalsGrid")) {
            renderNewArrivals();
        }
        if (typeof renderWinterCollection === 'function' && document.getElementById("winterCollectionGrid")) {
            renderWinterCollection();
        }
        if (typeof renderMainProducts === 'function' && document.getElementById("mainProductGrid")) {
            renderMainProducts(window.catalogFilterState ? window.catalogFilterState.category : null);
        }

        // Cập nhật lại danh sách Combo Rêve và bộ lọc nhóm
        if (typeof renderComboGroupTabs === 'function' && document.getElementById("comboGroupsFilter")) {
            renderComboGroupTabs();
        }
        if (typeof renderCombos === 'function' && document.getElementById("combosGrid")) {
            renderCombos(typeof currentActiveComboGroup !== 'undefined' ? currentActiveComboGroup : 'featured');
        }

        // Cập nhật modal Quick View nếu đang mở
        const modal = document.getElementById("quickViewModal");
        if (modal && modal.classList.contains("active")) {
            const descTitle = modal.querySelector(".modal-section-title-desc span") || modal.querySelector("#modalSectionDescription .modal-section-title span");
            if (descTitle) descTitle.textContent = dict.lbl_description;
            const sizeTitle = modal.querySelector(".modal-option-title-size span") || modal.querySelector("#modalSectionSize .option-group-title span");
            if (sizeTitle) sizeTitle.textContent = dict.lbl_size;
            const sugarTitle = modal.querySelector(".modal-option-title-sugar span") || modal.querySelector("#modalSectionSugar .option-group-title span");
            if (sugarTitle) sugarTitle.textContent = dict.lbl_sugar;
            const iceTitle = modal.querySelector(".modal-option-title-ice span") || modal.querySelector("#modalSectionIce .option-group-title span");
            if (iceTitle) iceTitle.textContent = dict.lbl_ice;
            const toppingTitle = modal.querySelector(".modal-option-title-topping span") || modal.querySelector("#modalSectionTopping .option-group-title span");
            if (toppingTitle) toppingTitle.textContent = dict.lbl_toppings;
            const noteTitle = document.getElementById("modalNoteTitle");
            if (noteTitle) noteTitle.textContent = dict.lbl_note;
            const addBtnText = document.getElementById("modalAddBtnText");
            if (addBtnText) addBtnText.textContent = dict.btn_add_to_cart;
        }
    }

    // Tự động khởi tạo ngay khi nạp script
    if (typeof document !== 'undefined') {
        const initialLang = getLanguage();
        document.documentElement.setAttribute('lang', initialLang);
        document.title = "Rêve Café & Tea";

        document.addEventListener('DOMContentLoaded', () => {
            // updateHeaderSwitcherUI(initialLang);
            applyTranslations(initialLang);
        });
    }

    return {
        getLanguage,
        setLanguage,
        t,
        tProductName,
        applyTranslations,
        updateHeaderSwitcherUI
    };
})();

// Gắn các hàm tiện ích lên window để sử dụng dễ dàng ở mọi file
if (typeof window !== 'undefined') {
    window.getLanguage = ReveI18n.getLanguage;
    window.setLanguage = ReveI18n.setLanguage;
    window.t = ReveI18n.t;
    window.tProductName = ReveI18n.tProductName;
    window.applyTranslations = ReveI18n.applyTranslations;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ReveI18n;
}

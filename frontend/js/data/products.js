/**
 * Dữ liệu sản phẩm Rêve Café & Tea
 * Đồng bộ từ Excel Rêve_SP.xlsx (47 món + 16 topping)
 * Sẵn sàng kết nối REST API với Spring Boot
 */

const PRODUCT_BRAND_LABEL = "RÊVE CAFÉ & TEA";

const CATEGORIES = [
    { id: "ca-phe", slug: "ca-phe", name: "Cà phê", count: 11, icon: "coffee" },
    { id: "tra", slug: "tra", name: "Trà", count: 14, icon: "leaf" },
    { id: "banh-ngot", slug: "banh-ngot", name: "Bánh ngọt", count: 8, icon: "cake-slice" },
    { id: "phu-kien-reve", slug: "phu-kien-reve", name: "Phụ kiện Rêve", count: 7, icon: "cylinder" },
    { id: "ca-phe-dong-goi", slug: "ca-phe-dong-goi", name: "Cà phê đóng gói", count: 4, icon: "package" },
    { id: "bot-matcha", slug: "bot-matcha", name: "Bột Matcha", count: 3, icon: "sparkles" }
];

const DEFAULT_SIZES = [
    { id: "S", name: "S" },
    { id: "M", name: "M" },
    { id: "L", name: "L" }
];

const COMMON_TOPPINGS = [
    {
        "id": "tran-chau-den",
        "name": "Trân châu đen",
        "price": 8000,
        "image": "assets/images/products/topping/tran-chau-den.png"
    },
    {
        "id": "tran-chau-trang",
        "name": "Trân châu trắng",
        "price": 8000,
        "image": "assets/images/products/topping/tran-chau-trang.png"
    },
    {
        "id": "pudding-trung",
        "name": "Pudding trứng",
        "price": 9000,
        "image": "assets/images/products/topping/pudding-trung.png"
    },
    {
        "id": "thach-dao",
        "name": "Thạch đào",
        "price": 8000,
        "image": "assets/images/products/topping/thach-dao.png"
    },
    {
        "id": "thach-vai",
        "name": "Thạch vải",
        "price": 8000,
        "image": "assets/images/products/topping/thach-vai.png"
    },
    {
        "id": "thach-dau",
        "name": "Thạch dâu",
        "price": 8000,
        "image": "assets/images/products/topping/thach-dau.png"
    },
    {
        "id": "thach-dua",
        "name": "Thạch dừa",
        "price": 8000,
        "image": "assets/images/products/topping/thach-dua.png"
    },
    {
        "id": "thach-matcha",
        "name": "Thạch Matcha",
        "price": 10000,
        "image": "assets/images/products/topping/thach-matcha.png"
    },
    {
        "id": "nha-dam",
        "name": "Nha đam",
        "price": 8000,
        "image": "assets/images/products/topping/nha-dam.png"
    },
    {
        "id": "hat-sen",
        "name": "Hạt sen",
        "price": 9000,
        "image": "assets/images/products/topping/hat-sen.png"
    },
    {
        "id": "dao-mieng",
        "name": "Đào miếng",
        "price": 10000,
        "image": "assets/images/products/topping/dao-mieng.png"
    },
    {
        "id": "vai-trai",
        "name": "Vải trái",
        "price": 10000,
        "image": "assets/images/products/topping/vai-trai.png"
    },
    {
        "id": "dau-tay-mieng",
        "name": "Dâu tây miếng",
        "price": 12000,
        "image": "assets/images/products/topping/dau-tay-mieng.png"
    },
    {
        "id": "dua-non",
        "name": "Dừa non",
        "price": 10000,
        "image": "assets/images/products/topping/dua-non.png"
    },
    {
        "id": "kem-cheese",
        "name": "Kem Cheese",
        "price": 12000,
        "image": "assets/images/products/topping/kem-cheese.png"
    },
    {
        "id": "kem-sua",
        "name": "Kem sữa",
        "price": 10000,
        "image": "assets/images/products/topping/kem-sua.png"
    }
];

const SWEETNESS_LEVELS = ["100%", "70%", "50%", "30%", "0%"];
const ICE_LEVELS = ["100%", "70%", "50%", "30%", "Không đá"];

var PROMO_VOUCHERS = [
    {
        code: "REVE30",
        name: "Giảm 30% cho đơn hàng đầu tiên",
        desc: "Giảm 30% tối đa 30.000đ cho đơn từ 80.000đ",
        type: "percent",
        value: 30,
        discountPercent: 30,
        maxDiscount: 30000,
        minOrder: 80000,
        expiry: "2026-12-31"
    },
    {
        code: "FREESHIP",
        name: "Miễn phí giao hàng",
        desc: "Miễn phí 100% phí giao hàng 15.000đ cho mọi đơn hàng",
        type: "fixed",
        value: 15000,
        discountAmount: 15000,
        minOrder: 0,
        expiry: "2026-12-31"
    },
    {
        code: "REVE50K",
        name: "Giảm 50.000đ cho đơn từ 150.000đ",
        desc: "Giảm ngay 50.000đ cho đơn hàng có giá trị từ 150.000đ",
        type: "fixed",
        value: 50000,
        discountAmount: 50000,
        minOrder: 150000,
        expiry: "2026-12-31"
    }
];

const PRODUCTS = [
    {
        "id": 1,
        "slug": "phin-sua-da",
        "name": "Phin Sữa Đá",
        "category": "ca-phe",
        "categoryName": "Cà phê",
        "price": 32000,
        "description": "Cà phê phin đậm đà hòa quyện cùng sữa đặc béo ngọt, mang đến hương vị truyền thống Việt Nam đầy cuốn hút.",
        "image": "assets/images/products/ca-phe/phin-sua-da.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": false,
        "isHot": false,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 32000
            },
            {
                "id": "L",
                "name": "L",
                "price": 38000
            }
        ],
        "allowedToppings": [],
        "createdAt": "2026-01-11T08:00:00Z"
    },
    {
        "id": 2,
        "slug": "phin-sua-nong",
        "name": "Phin Sữa Nóng",
        "category": "ca-phe",
        "categoryName": "Cà phê",
        "price": 32000,
        "description": "Cà phê phin nóng thơm nồng kết hợp sữa đặc béo mịn, tạo nên hương vị đậm đà, ấm áp trong từng ngụm.",
        "image": "assets/images/products/ca-phe/phin-sua-nong.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": false,
        "hasTopping": false,
        "isHot": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 32000
            },
            {
                "id": "L",
                "name": "L",
                "price": 38000
            }
        ],
        "allowedToppings": [],
        "createdAt": "2026-01-12T08:00:00Z"
    },
    {
        "id": 3,
        "slug": "phin-den-da",
        "name": "Phin Đen Đá",
        "category": "ca-phe",
        "categoryName": "Cà phê",
        "price": 29000,
        "description": "Cà phê phin nguyên bản với hương thơm đặc trưng, vị đắng đậm đà kết hợp cùng đá mát lạnh, đánh thức mọi giác quan.",
        "image": "assets/images/products/ca-phe/phin-den-da.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": false,
        "isHot": false,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 29000
            },
            {
                "id": "L",
                "name": "L",
                "price": 34000
            }
        ],
        "allowedToppings": [],
        "createdAt": "2026-01-13T08:00:00Z"
    },
    {
        "id": 4,
        "slug": "phin-den-nong",
        "name": "Phin Đen Nóng",
        "category": "ca-phe",
        "categoryName": "Cà phê",
        "price": 29000,
        "description": "Cà phê phin được pha nóng, giữ trọn hương thơm tự nhiên và vị đắng đậm đặc trưng dành cho người yêu cà phê nguyên bản.",
        "image": "assets/images/products/ca-phe/phin-den-nong.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": false,
        "hasTopping": false,
        "isHot": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 29000
            },
            {
                "id": "L",
                "name": "L",
                "price": 34000
            }
        ],
        "allowedToppings": [],
        "createdAt": "2026-01-14T08:00:00Z"
    },
    {
        "id": 5,
        "slug": "bac-xiu-da",
        "name": "Bạc Xỉu Đá",
        "category": "ca-phe",
        "categoryName": "Cà phê",
        "price": 35000,
        "description": "Sữa thơm béo hòa cùng một chút cà phê đậm vị, tạo nên thức uống ngọt dịu, mềm mại và mát lạnh.",
        "image": "assets/images/products/ca-phe/bacxiu-da.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": false,
        "isHot": false,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 35000
            },
            {
                "id": "L",
                "name": "L",
                "price": 41000
            }
        ],
        "allowedToppings": [],
        "createdAt": "2026-01-15T08:00:00Z"
    },
    {
        "id": 6,
        "slug": "bac-xiu-nong",
        "name": "Bạc Xỉu Nóng",
        "category": "ca-phe",
        "categoryName": "Cà phê",
        "price": 35000,
        "description": "Sự kết hợp hài hòa giữa sữa nóng béo mịn và cà phê thơm nhẹ, mang đến hương vị ngọt ngào, dễ thưởng thức.",
        "image": "assets/images/products/ca-phe/bacxiu-nong.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": false,
        "hasTopping": false,
        "isHot": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 35000
            },
            {
                "id": "L",
                "name": "L",
                "price": 41000
            }
        ],
        "allowedToppings": [],
        "createdAt": "2026-01-16T08:00:00Z"
    },
    {
        "id": 7,
        "slug": "americano-da",
        "name": "Americano Đá",
        "category": "ca-phe",
        "categoryName": "Cà phê",
        "price": 37000,
        "description": "Espresso kết hợp cùng nước và đá lạnh, mang đến hương vị cà phê thanh thoát, đậm hương và sảng khoái.",
        "image": "assets/images/products/ca-phe/americano-da.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": false,
        "isHot": false,
        "sizes": [
            {
                "id": "S",
                "name": "S",
                "price": 37000
            },
            {
                "id": "M",
                "name": "M",
                "price": 42000
            },
            {
                "id": "L",
                "name": "L",
                "price": 49000
            }
        ],
        "allowedToppings": [],
        "createdAt": "2026-01-17T08:00:00Z"
    },
    {
        "id": 8,
        "slug": "americano-nong",
        "name": "Americano Nóng",
        "category": "ca-phe",
        "categoryName": "Cà phê",
        "price": 37000,
        "description": "Espresso pha cùng nước nóng, giữ trọn hương thơm đặc trưng và vị cà phê nguyên bản, nhẹ nhàng nhưng đầy chiều sâu.",
        "image": "assets/images/products/ca-phe/americano-nong.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": false,
        "hasTopping": false,
        "isHot": true,
        "sizes": [
            {
                "id": "S",
                "name": "S",
                "price": 37000
            },
            {
                "id": "M",
                "name": "M",
                "price": 42000
            },
            {
                "id": "L",
                "name": "L",
                "price": 49000
            }
        ],
        "allowedToppings": [],
        "createdAt": "2026-01-18T08:00:00Z"
    },
    {
        "id": 9,
        "slug": "cappuccino-da",
        "name": "Cappuccino Đá",
        "category": "ca-phe",
        "categoryName": "Cà phê",
        "price": 43000,
        "description": "Espresso đậm hương kết hợp sữa tươi và lớp bọt sữa mềm mịn, tạo nên sự cân bằng giữa vị cà phê và độ béo ngậy.",
        "image": "assets/images/products/ca-phe/cappuccino-da.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": false,
        "isHot": false,
        "sizes": [
            {
                "id": "S",
                "name": "S",
                "price": 43000
            },
            {
                "id": "M",
                "name": "M",
                "price": 49000
            },
            {
                "id": "L",
                "name": "L",
                "price": 57000
            }
        ],
        "allowedToppings": [],
        "createdAt": "2026-01-19T08:00:00Z"
    },
    {
        "id": 10,
        "slug": "cappuccino-nong",
        "name": "Cappuccino Nóng",
        "category": "ca-phe",
        "categoryName": "Cà phê",
        "price": 43000,
        "description": "Espresso thơm nồng hòa quyện cùng sữa nóng và lớp bọt sữa bồng bềnh, mang đến hương vị cân bằng, êm dịu.",
        "image": "assets/images/products/ca-phe/cappuccino-nong.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": false,
        "hasTopping": false,
        "isHot": true,
        "sizes": [
            {
                "id": "S",
                "name": "S",
                "price": 43000
            },
            {
                "id": "M",
                "name": "M",
                "price": 49000
            },
            {
                "id": "L",
                "name": "L",
                "price": 57000
            }
        ],
        "allowedToppings": [],
        "createdAt": "2026-01-20T08:00:00Z"
    },
    {
        "id": 11,
        "slug": "ca-phe-reve",
        "name": "Cà phê Rêve",
        "category": "ca-phe",
        "categoryName": "Cà phê",
        "price": 35000,
        "description": "Cà phê phin đậm đà kết hợp cùng sữa tươi thanh béo và lớp kem muối mịn màng, tạo nên hương vị đặc trưng của Rêve.",
        "image": "assets/images/products/ca-phe/caphe-reve.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": false,
        "isHot": false,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 35000
            },
            {
                "id": "L",
                "name": "L",
                "price": 42000
            }
        ],
        "allowedToppings": [],
        "createdAt": "2026-01-21T08:00:00Z"
    },
    {
        "id": 12,
        "slug": "tra-sen-vang",
        "name": "Trà Sen Vàng",
        "category": "tra",
        "categoryName": "Trà",
        "price": 43000,
        "description": "Trà thơm thanh nhẹ hòa quyện cùng hương sen dịu dàng và hạt sen bùi mềm, mang đến cảm giác thanh mát, dễ chịu.",
        "image": "assets/images/products/tra/tra-sen-vang.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 43000
            },
            {
                "id": "L",
                "name": "L",
                "price": 49000
            }
        ],
        "allowedToppings": [
            "hat-sen",
            "tran-chau-trang",
            "nha-dam",
            "kem-cheese"
        ],
        "createdAt": "2026-02-01T08:00:00Z"
    },
    {
        "id": 13,
        "slug": "tra-thach-dao",
        "name": "Trà Thạch Đào",
        "category": "tra",
        "categoryName": "Trà",
        "price": 37000,
        "description": "Trà thanh mát kết hợp vị đào ngọt dịu và thạch đào giòn mềm, tạo nên hương vị trái cây tươi mới, dễ thưởng thức.",
        "image": "assets/images/products/tra/tra-thach-dao.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "S",
                "name": "S",
                "price": 37000
            },
            {
                "id": "M",
                "name": "M",
                "price": 42000
            },
            {
                "id": "L",
                "name": "L",
                "price": 49000
            }
        ],
        "allowedToppings": [
            "thach-dao",
            "dao-mieng",
            "nha-dam",
            "tran-chau-trang"
        ],
        "createdAt": "2026-02-02T08:00:00Z"
    },
    {
        "id": 14,
        "slug": "tra-o-long-dau",
        "name": "Trà Ô Long Dâu",
        "category": "tra",
        "categoryName": "Trà",
        "price": 45000,
        "description": "Trà Ô Long thơm dịu kết hợp cùng dâu tây chua ngọt, mang đến hương vị cân bằng, thanh mát và đầy cuốn hút.",
        "image": "assets/images/products/tra/tra-olong-dau.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 45000
            },
            {
                "id": "L",
                "name": "L",
                "price": 53000
            }
        ],
        "allowedToppings": [
            "dau-tay-mieng",
            "thach-dau",
            "nha-dam",
            "tran-chau-trang"
        ],
        "createdAt": "2026-02-03T08:00:00Z"
    },
    {
        "id": 15,
        "slug": "tra-vai-lai",
        "name": "Trà Vải Lài",
        "category": "tra",
        "categoryName": "Trà",
        "price": 37000,
        "description": "Trà lài thơm nhẹ hòa cùng vị vải ngọt thanh, tạo nên thức uống tươi mát với hương hoa dịu dàng và hậu vị dễ chịu.",
        "image": "assets/images/products/tra/tra-vai-lai.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "S",
                "name": "S",
                "price": 37000
            },
            {
                "id": "M",
                "name": "M",
                "price": 42000
            },
            {
                "id": "L",
                "name": "L",
                "price": 49000
            }
        ],
        "allowedToppings": [
            "vai-trai",
            "thach-vai",
            "nha-dam",
            "tran-chau-trang"
        ],
        "createdAt": "2026-02-04T08:00:00Z"
    },
    {
        "id": 16,
        "slug": "tra-sua-reve",
        "name": "Trà Sữa Rêve",
        "category": "tra",
        "categoryName": "Trà",
        "price": 42000,
        "description": "Sự kết hợp hài hòa giữa trà thơm đậm vị và sữa béo mịn, mang đến hương vị cân bằng, ngọt dịu đặc trưng của Rêve.",
        "image": "assets/images/products/tra/trasua-reve.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 42000
            },
            {
                "id": "L",
                "name": "L",
                "price": 49000
            }
        ],
        "allowedToppings": [
            "tran-chau-den",
            "tran-chau-trang",
            "pudding-trung",
            "kem-cheese",
            "kem-sua"
        ],
        "createdAt": "2026-02-05T08:00:00Z"
    },
    {
        "id": 17,
        "slug": "tra-sua-lai",
        "name": "Trà Sữa Lài",
        "category": "tra",
        "categoryName": "Trà",
        "price": 39000,
        "description": "Trà lài thanh thơm hòa quyện cùng sữa béo nhẹ, tạo nên hương vị dịu dàng, ngọt thanh và lưu lại hương hoa tinh tế.",
        "image": "assets/images/products/tra/trasua-lai.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 39000
            },
            {
                "id": "L",
                "name": "L",
                "price": 45000
            }
        ],
        "allowedToppings": [
            "tran-chau-den",
            "tran-chau-trang",
            "pudding-trung",
            "nha-dam",
            "kem-cheese"
        ],
        "createdAt": "2026-02-06T08:00:00Z"
    },
    {
        "id": 18,
        "slug": "tra-o-long-sua",
        "name": "Trà Ô Long Sữa",
        "category": "tra",
        "categoryName": "Trà",
        "price": 37000,
        "description": "Trà Ô Long đậm hương kết hợp cùng sữa thơm béo, mang đến vị trà rõ nét, hậu vị thanh nhẹ và cảm giác mềm mại.",
        "image": "assets/images/products/tra/tra-olongsua.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "S",
                "name": "S",
                "price": 37000
            },
            {
                "id": "M",
                "name": "M",
                "price": 42000
            },
            {
                "id": "L",
                "name": "L",
                "price": 49000
            }
        ],
        "allowedToppings": [
            "tran-chau-den",
            "tran-chau-trang",
            "pudding-trung",
            "kem-cheese"
        ],
        "createdAt": "2026-02-07T08:00:00Z"
    },
    {
        "id": 19,
        "slug": "tra-sua-socola",
        "name": "Trà Sữa Socola",
        "category": "tra",
        "categoryName": "Trà",
        "price": 45000,
        "description": "Vị socola đậm đà hòa cùng trà sữa béo mịn, tạo nên thức uống ngọt ngào, thơm hấp dẫn và dễ thưởng thức.",
        "image": "assets/images/products/tra/trasua-socola.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 45000
            },
            {
                "id": "L",
                "name": "L",
                "price": 52000
            }
        ],
        "allowedToppings": [
            "tran-chau-den",
            "pudding-trung",
            "kem-cheese",
            "kem-sua"
        ],
        "createdAt": "2026-02-08T08:00:00Z"
    },
    {
        "id": 20,
        "slug": "matcha-dau",
        "name": "Matcha Dâu",
        "category": "tra",
        "categoryName": "Trà",
        "price": 55000,
        "description": "Matcha thanh nhẹ kết hợp cùng sữa tươi và dâu tây chua ngọt, tạo nên sự hòa quyện giữa vị trà xanh và trái cây tươi mát.",
        "image": "assets/images/products/tra/matcha-dau.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 55000
            },
            {
                "id": "L",
                "name": "L",
                "price": 63000
            }
        ],
        "allowedToppings": [
            "dau-tay-mieng",
            "thach-dau",
            "tran-chau-trang",
            "kem-sua"
        ],
        "createdAt": "2026-02-09T08:00:00Z"
    },
    {
        "id": 21,
        "slug": "matcha-dua",
        "name": "Matcha Dừa",
        "category": "tra",
        "categoryName": "Trà",
        "price": 55000,
        "description": "Matcha đậm hương hòa cùng vị dừa thơm béo, mang đến thức uống thanh mát với sự cân bằng giữa vị trà và độ ngọt dịu.",
        "image": "assets/images/products/tra/matcha-dua.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 55000
            },
            {
                "id": "L",
                "name": "L",
                "price": 63000
            }
        ],
        "allowedToppings": [
            "thach-dua",
            "dua-non",
            "tran-chau-trang",
            "kem-sua"
        ],
        "createdAt": "2026-02-10T08:00:00Z"
    },
    {
        "id": 22,
        "slug": "matcha-reve",
        "name": "Matcha Rêve",
        "category": "tra",
        "categoryName": "Trà",
        "price": 59000,
        "description": "Matcha đậm vị kết hợp cùng sữa tươi thanh béo và lớp kem sữa mềm mịn, tạo nên hương vị đặc trưng tinh tế của Rêve.",
        "image": "assets/images/products/tra/matcha-reve.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 59000
            },
            {
                "id": "L",
                "name": "L",
                "price": 68000
            }
        ],
        "allowedToppings": [
            "thach-matcha",
            "tran-chau-trang",
            "kem-sua"
        ],
        "createdAt": "2026-02-11T08:00:00Z"
    },
    {
        "id": 23,
        "slug": "nishio-matcha-latte",
        "name": "Nishio Matcha Latte",
        "category": "tra",
        "categoryName": "Trà",
        "price": 59000,
        "description": "Matcha Nishio Nhật Bản kết hợp cùng sữa tươi, mang đến hương trà xanh rõ nét, vị béo hài hòa và hậu vị êm dịu.",
        "image": "assets/images/products/tra/nishio-matcha-latte.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 59000
            },
            {
                "id": "L",
                "name": "L",
                "price": 69000
            }
        ],
        "allowedToppings": [
            "thach-matcha",
            "tran-chau-trang",
            "kem-sua"
        ],
        "createdAt": "2026-02-12T08:00:00Z"
    },
    {
        "id": 24,
        "slug": "uji-matcha-latte",
        "name": "Uji Matcha Latte",
        "category": "tra",
        "categoryName": "Trà",
        "price": 65000,
        "description": "Matcha Uji Nhật Bản hòa quyện cùng sữa tươi, nổi bật với hương trà thanh tao, vị umami nhẹ và kết cấu mềm mượt.",
        "image": "assets/images/products/tra/uji-matcha-latte.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 65000
            },
            {
                "id": "L",
                "name": "L",
                "price": 76000
            }
        ],
        "allowedToppings": [
            "thach-matcha",
            "kem-sua"
        ],
        "createdAt": "2026-02-13T08:00:00Z"
    },
    {
        "id": 25,
        "slug": "yame-matcha-latte",
        "name": "Yame Matcha Latte",
        "category": "tra",
        "categoryName": "Trà",
        "price": 69000,
        "description": "Matcha Yame Nhật Bản kết hợp cùng sữa tươi béo mịn, mang đến hương trà sâu lắng, vị umami đậm đà và hậu vị ngọt dịu.",
        "image": "assets/images/products/tra/yame-matcha-latte.png",
        "isDrink": true,
        "hasSugar": true,
        "hasIce": true,
        "hasTopping": true,
        "sizes": [
            {
                "id": "M",
                "name": "M",
                "price": 69000
            },
            {
                "id": "L",
                "name": "L",
                "price": 81000
            }
        ],
        "allowedToppings": [
            "thach-matcha",
            "kem-sua"
        ],
        "createdAt": "2026-02-14T08:00:00Z"
    },
    {
        "id": 26,
        "slug": "croissant-bo",
        "name": "Croissant Bơ",
        "category": "banh-ngot",
        "categoryName": "Bánh ngọt",
        "price": 29000,
        "description": "Bánh sừng bò kiểu Pháp với lớp vỏ vàng giòn, nhiều tầng bột xốp nhẹ và hương bơ thơm đặc trưng.",
        "image": "assets/images/products/banh-ngot/croissant-bo.png",
        "isDrink": false,
        "isCake": true,
        "createdAt": "2026-03-01T08:00:00Z"
    },
    {
        "id": 27,
        "slug": "banh-su-kem-vani",
        "name": "Bánh Su Kem Vani",
        "category": "banh-ngot",
        "categoryName": "Bánh ngọt",
        "price": 29000,
        "description": "Lớp vỏ bánh mềm xốp kết hợp nhân kem vani béo mịn, ngọt dịu và thơm nhẹ.",
        "image": "assets/images/products/banh-ngot/su-kem-vani.png",
        "isDrink": false,
        "isCake": true,
        "createdAt": "2026-03-02T08:00:00Z"
    },
    {
        "id": 28,
        "slug": "banh-tiramisu",
        "name": "Bánh Tiramisu",
        "category": "banh-ngot",
        "categoryName": "Bánh ngọt",
        "price": 39000,
        "description": "Những lớp bánh mềm thấm cà phê hòa quyện cùng kem phô mai mịn và lớp cacao đắng nhẹ.",
        "image": "assets/images/products/banh-ngot/tiramisu.png",
        "isDrink": false,
        "isCake": true,
        "createdAt": "2026-03-03T08:00:00Z"
    },
    {
        "id": 29,
        "slug": "cheesecake-chanh-day",
        "name": "Cheesecake Chanh Dây",
        "category": "banh-ngot",
        "categoryName": "Bánh ngọt",
        "price": 39000,
        "description": "Bánh phô mai mềm mịn kết hợp sốt chanh dây chua ngọt, cân bằng vị béo và mang đến cảm giác tươi mát.",
        "image": "assets/images/products/banh-ngot/cheesecake-chanh-day.png",
        "isDrink": false,
        "isCake": true,
        "createdAt": "2026-03-04T08:00:00Z"
    },
    {
        "id": 30,
        "slug": "mousse-socola",
        "name": "Mousse Socola",
        "category": "banh-ngot",
        "categoryName": "Bánh ngọt",
        "price": 42000,
        "description": "Bánh mousse socola mềm mịn với hương cacao đậm đà, hòa quyện cùng vị béo ngọt dịu nhẹ, mang đến cảm giác tan mượt trong miệng và hương vị đầy cuốn hút.",
        "image": "assets/images/products/banh-ngot/mousse-socola.png",
        "isDrink": false,
        "isCake": true,
        "createdAt": "2026-03-05T08:00:00Z"
    },
    {
        "id": 31,
        "slug": "matcha-cheesecake",
        "name": "Matcha Cheesecake",
        "category": "banh-ngot",
        "categoryName": "Bánh ngọt",
        "price": 49000,
        "description": "Bánh phô mai béo mịn hòa cùng hương matcha Nhật Bản, tạo nên sự cân bằng giữa vị trà thanh nhẹ và độ béo.",
        "image": "assets/images/products/banh-ngot/matcha-cheesecake.png",
        "isDrink": false,
        "isCake": true,
        "createdAt": "2026-03-06T08:00:00Z"
    },
    {
        "id": 32,
        "slug": "banh-reve-dau-kem-sua",
        "name": "Bánh Rêve Dâu Kem Sữa",
        "category": "banh-ngot",
        "categoryName": "Bánh ngọt",
        "price": 39000,
        "description": "Bánh mousse dâu chua ngọt kết hợp kem sữa mềm mịn và lớp cốt bánh vani nhẹ, tạo nên món bánh đặc trưng của Rêve.",
        "image": "assets/images/products/banh-ngot/reve-dau-kem-sua.png",
        "isDrink": false,
        "isCake": true,
        "createdAt": "2026-03-07T08:00:00Z"
    },
    {
        "id": 33,
        "slug": "banh-chuoi",
        "name": "Bánh Chuối",
        "category": "banh-ngot",
        "categoryName": "Bánh ngọt",
        "price": 29000,
        "description": "Bánh chuối mềm ẩm với vị ngọt tự nhiên từ chuối chín, hòa quyện cùng hương bơ thơm béo, mang đến hương vị dịu ngọt, mộc mạc và dễ thưởng thức.",
        "image": "assets/images/products/banh-ngot/banh-chuoi.png",
        "isDrink": false,
        "isCake": true,
        "createdAt": "2026-03-08T08:00:00Z"
    },
    {
        "id": 34,
        "slug": "binh-reve-original",
        "name": "Bình Rêve Original",
        "category": "phu-kien-reve",
        "categoryName": "Phụ kiện Rêve",
        "subCategory": "binh-giu-nhiet",
        "price": 189000,
        "description": "Bình giữ nhiệt mang phong cách tối giản với kiểu dáng thanh lịch và màu sắc đặc trưng của Rêve. \nThiết kế tiện lợi, phù hợp mang theo cà phê, trà hoặc thức uống yêu thích mỗi ngày.",
        "image": "assets/images/products/phu-kien-reve/binh-reve-original.png",
        "isDrink": false,
        "isAccessory": true,
        "hasCapacity": true,
        "specification": null,
        "variants": [
            {
                "id": "500ml",
                "name": "500ml",
                "capacity": "500ml",
                "price": 189000,
                "sku": "REV-ACC-34-1",
                "stock": 35
            },
            {
                "id": "700ml",
                "name": "700ml",
                "capacity": "700ml",
                "price": 229000,
                "sku": "REV-ACC-34-2",
                "stock": 25
            }
        ],
        "createdAt": "2026-04-01T08:00:00Z"
    },
    {
        "id": 35,
        "slug": "binh-reve-original-slim",
        "name": "Bình Rêve Original Slim",
        "category": "phu-kien-reve",
        "categoryName": "Phụ kiện Rêve",
        "subCategory": "binh-giu-nhiet",
        "price": 199000,
        "description": "Thiết kế thân bình thanh mảnh, nhỏ gọn và tinh tế, dễ dàng mang theo khi đi học, làm việc hoặc di chuyển.\nLựa chọn phù hợp với những ai yêu thích sự đơn giản và tiện dụng.",
        "image": "assets/images/products/phu-kien-reve/binh-reve-original-slim.png",
        "isDrink": false,
        "isAccessory": true,
        "hasCapacity": true,
        "specification": "450ml",
        "variants": [
            {
                "id": "450ml",
                "name": "450ml",
                "capacity": "450ml",
                "price": 199000,
                "sku": "REV-ACC-35-1",
                "stock": 40
            }
        ],
        "createdAt": "2026-04-02T08:00:00Z"
    },
    {
        "id": 36,
        "slug": "binh-reve-winter-2026-kem-nga",
        "name": "Bình Rêve Winter 2026 – Kem Ngà",
        "category": "phu-kien-reve",
        "categoryName": "Phụ kiện Rêve",
        "subCategory": "binh-giu-nhiet",
        "price": 189000,
        "description": "Phiên bản thuộc bộ sưu tập Winter 2026 với sắc kem ngà nhẹ nhàng, gợi cảm giác ấm áp của mùa đông.\nKiểu dáng thanh lịch mang dấu ấn Rêve, phù hợp sử dụng hằng ngày hoặc làm quà tặng.",
        "image": "assets/images/products/phu-kien-reve/binh-reve-winter-2026-kem-nga.png",
        "isDrink": false,
        "isAccessory": true,
        "hasCapacity": true,
        "specification": "500ml",
        "variants": [
            {
                "id": "500ml",
                "name": "500ml",
                "capacity": "500ml",
                "price": 189000,
                "sku": "REV-ACC-36-1",
                "stock": 40
            }
        ],
        "createdAt": "2026-04-03T08:00:00Z"
    },
    {
        "id": 37,
        "slug": "binh-reve-winter-2026-do-do",
        "name": "Bình Rêve Winter 2026 – Đỏ Đô",
        "category": "phu-kien-reve",
        "categoryName": "Phụ kiện Rêve",
        "subCategory": "binh-giu-nhiet",
        "price": 189000,
        "description": "Sắc đỏ đô đặc trưng kết hợp thiết kế tinh tế tạo nên điểm nhấn nổi bật cho bộ sưu tập Winter 2026. \nMột phụ kiện mang hơi thở mùa đông, vừa tiện dụng vừa thể hiện phong cách riêng.",
        "image": "assets/images/products/phu-kien-reve/binh-reve-winter-2026-do-do.png",
        "isDrink": false,
        "isAccessory": true,
        "hasCapacity": true,
        "specification": null,
        "variants": [
            {
                "id": "500ml",
                "name": "500ml",
                "capacity": "500ml",
                "price": 189000,
                "sku": "REV-ACC-37-1",
                "stock": 35
            },
            {
                "id": "700ml",
                "name": "700ml",
                "capacity": "700ml",
                "price": 319000,
                "sku": "REV-ACC-37-2",
                "stock": 25
            }
        ],
        "createdAt": "2026-04-04T08:00:00Z"
    },
    {
        "id": 38,
        "slug": "ly-reve-cafe",
        "name": "Ly Rêve Café",
        "category": "phu-kien-reve",
        "categoryName": "Phụ kiện Rêve",
        "subCategory": "ly-giu-nhiet",
        "price": 169000,
        "description": "Ly giữ nhiệt với kiểu dáng gọn gàng, phù hợp thưởng thức cà phê và trà tại văn phòng, trường học hoặc khi di chuyển. \nThiết kế tối giản mang đến trải nghiệm sử dụng tiện lợi và thanh lịch.",
        "image": "assets/images/products/phu-kien-reve/ly-reve-cafe.png",
        "isDrink": false,
        "isAccessory": true,
        "hasCapacity": true,
        "specification": null,
        "variants": [
            {
                "id": "350ml",
                "name": "350ml",
                "capacity": "350ml",
                "price": 169000,
                "sku": "REV-ACC-38-1",
                "stock": 35
            },
            {
                "id": "500ml",
                "name": "500ml",
                "capacity": "500ml",
                "price": 199000,
                "sku": "REV-ACC-38-2",
                "stock": 25
            }
        ],
        "createdAt": "2026-04-05T08:00:00Z"
    },
    {
        "id": 39,
        "slug": "ly-reve-winter-2026",
        "name": "Ly Rêve Winter 2026",
        "category": "phu-kien-reve",
        "categoryName": "Phụ kiện Rêve",
        "subCategory": "ly-giu-nhiet",
        "price": 169000,
        "description": "Ly giữ nhiệt phiên bản đặc biệt thuộc bộ sưu tập Winter 2026, nổi bật với họa tiết mùa đông tinh tế và gam màu đặc trưng của Rêve. \nThiết kế hiện đại, tiện dụng, mang đến cảm giác ấm áp và thanh lịch trong từng khoảnh khắc thưởng thức đồ uống.",
        "image": "assets/images/products/phu-kien-reve/ly-reve-winter-2026.png",
        "isDrink": false,
        "isAccessory": true,
        "hasCapacity": true,
        "specification": "500ml",
        "variants": [
            {
                "id": "500ml",
                "name": "500ml",
                "capacity": "500ml",
                "price": 169000,
                "sku": "REV-ACC-39-1",
                "stock": 40
            }
        ],
        "createdAt": "2026-04-06T08:00:00Z"
    },
    {
        "id": 40,
        "slug": "tui-tote-reve-winter-2026",
        "name": "Túi Tote Rêve Winter 2026",
        "category": "phu-kien-reve",
        "categoryName": "Phụ kiện Rêve",
        "subCategory": "tui-tote",
        "price": 149000,
        "description": "Túi tote vải canvas thuộc bộ sưu tập Winter 2026, nổi bật với họa tiết mùa đông tinh tế và sắc màu đặc trưng của Rêve. \nThiết kế rộng rãi, quai đeo tiện lợi, phù hợp sử dụng hằng ngày hoặc làm quà tặng mùa lễ hội.",
        "image": "assets/images/products/phu-kien-reve/tui-tote-reve-winter-2026.png",
        "isDrink": false,
        "isAccessory": true,
        "hasCapacity": true,
        "specification": "Freesize",
        "variants": [
            {
                "id": "freesize",
                "name": "Freesize",
                "capacity": "Freesize",
                "price": 149000,
                "sku": "REV-ACC-40-1",
                "stock": 40
            }
        ],
        "createdAt": "2026-04-07T08:00:00Z"
    },
    {
        "id": 41,
        "slug": "ca-phe-rang-xay-reve-original",
        "name": "Cà Phê Rang Xay Rêve Original",
        "category": "ca-phe-dong-goi",
        "categoryName": "Cà phê đóng gói",
        "price": 89000,
        "description": "Rêve Original – Hương Vị Thân Quen, Trọn Vẹn Mỗi Ngày\n\nCó những hương vị giản dị nhưng luôn mang đến cảm giác thân thuộc, như tách cà phê phin mỗi sáng trước khi bắt đầu một ngày mới. Lấy cảm hứng từ văn hóa thưởng thức cà phê Việt Nam, Rêve Original được tạo nên để lưu giữ nét đậm đà truyền thống trong một trải nghiệm cân bằng và tinh tế.\n\nSự hòa quyện giữa 80% Robusta mạnh mẽ và 20% Arabica thơm dịu, kết hợp cùng phương pháp rang mộc trung bình đậm, mang đến tách cà phê tròn vị, đậm đà và dễ thưởng thức. Dù là cà phê đen nguyên bản hay cà phê sữa đá quen thuộc, Rêve Original luôn sẵn sàng đồng hành cùng những khoảnh khắc thường ngày.\n\nThông Tin Bao Bì\n\nKhối lượng: 200g hoặc 500g cà phê bột.\n\nThành phần: 80% Robusta, 20% Arabica.\n\nPhương pháp rang: Rang mộc, không tẩm bơ hoặc hương liệu.\n\nMức độ rang: Trung bình đậm.\n\nSơ chế: Khô (Robusta) và ướt (Arabica).\n\nHạn sử dụng: 12 tháng.\n\nXuất xứ: Việt Nam.\n\nDấu Ấn Sản Phẩm\n\nTỷ lệ phối trộn 80% Robusta và 20% Arabica tạo nên sự cân bằng giữa vị cà phê đậm đà và hương thơm dịu nhẹ, phù hợp với khẩu vị thưởng thức hằng ngày.\n\nPhương pháp rang mộc giúp giữ lại đặc trưng tự nhiên của hạt cà phê, mang đến hương vị nguyên bản và hậu vị hài hòa.\n\nĐặc biệt phù hợp pha phin, thưởng thức nóng hoặc lạnh, kết hợp cùng sữa đặc để tạo nên ly cà phê sữa đá đậm chất Việt.",
        "image": "assets/images/products/ca-phe-dong-goi/ca-phe-rang-xay-reve-original.png",
        "isDrink": false,
        "isPackaged": true,
        "hasCapacity": true,
        "specification": null,
        "variants": [
            {
                "id": "200g",
                "name": "200g",
                "capacity": "200g",
                "price": 89000,
                "sku": "REV-PKG-41-1",
                "stock": 50
            },
            {
                "id": "500g",
                "name": "500g",
                "capacity": "500g",
                "price": 199000,
                "sku": "REV-PKG-41-2",
                "stock": 35
            }
        ],
        "createdAt": "2026-05-01T08:00:00Z"
    },
    {
        "id": 42,
        "slug": "ca-phe-rang-xay-reve-culi",
        "name": "Cà Phê Rang Xay Rêve Culi",
        "category": "ca-phe-dong-goi",
        "categoryName": "Cà phê đóng gói",
        "price": 115000,
        "description": "Rêve Culi – Đậm Vị Nguyên Bản, Mạnh Mẽ Từng Giọt\n\nKhông phải ai cũng tìm kiếm sự nhẹ nhàng trong một tách cà phê. Với những người yêu thích hương vị đậm sâu và cá tính, một ly cà phê phin mạnh mẽ luôn mang đến trải nghiệm đầy khác biệt. Đó chính là nguồn cảm hứng tạo nên Rêve Culi.\n\nĐược làm từ 100% hạt Culi Robusta kết hợp cùng phương pháp rang mộc đậm, Rêve Culi sở hữu thể chất đầy đặn, vị đắng rõ nét và hương cà phê mạnh mẽ. Từng giọt cà phê là sự kết tinh của gu thưởng thức nguyên bản, dành cho những ai muốn cảm nhận trọn vẹn sự đậm đà trong mỗi khoảnh khắc.\n\nThông Tin Bao Bì\n\nKhối lượng: 200g hoặc 500g cà phê bột.\n\nThành phần: 100% Culi Robusta.\n\nPhương pháp rang: Rang mộc, không tẩm bơ hoặc hương liệu.\n\nMức độ rang: Đậm.\n\nSơ chế: Khô.\n\nHạn sử dụng: 12 tháng.\n\nXuất xứ: Việt Nam.\n\nDấu Ấn Sản Phẩm\n\nSử dụng 100% hạt Culi Robusta với đặc trưng hạt tròn, tạo nên phong cách cà phê có thể chất dày và hương vị đậm đà.\n\nMức rang đậm làm nổi bật vị đắng đặc trưng, mang đến trải nghiệm mạnh mẽ cho những người yêu thích cà phê nguyên bản.\n\nPhù hợp pha phin truyền thống, đặc biệt dành cho những ai yêu thích cà phê đen đá hoặc cà phê sữa có vị đậm rõ rệt.",
        "image": "assets/images/products/ca-phe-dong-goi/ca-phe-rang-xay-reve-culi.png",
        "isDrink": false,
        "isPackaged": true,
        "hasCapacity": true,
        "specification": null,
        "variants": [
            {
                "id": "200g",
                "name": "200g",
                "capacity": "200g",
                "price": 115000,
                "sku": "REV-PKG-42-1",
                "stock": 50
            },
            {
                "id": "500g",
                "name": "500g",
                "capacity": "500g",
                "price": 259000,
                "sku": "REV-PKG-42-2",
                "stock": 35
            }
        ],
        "createdAt": "2026-05-02T08:00:00Z"
    },
    {
        "id": 43,
        "slug": "ca-phe-hat-reve-espresso-blend",
        "name": "Cà Phê Hạt Rêve Espresso Blend",
        "category": "ca-phe-dong-goi",
        "categoryName": "Cà phê đóng gói",
        "price": 539000,
        "description": "Rêve Espresso Blend – Nghệ Thuật Cân Bằng Trong Từng Tách Cà Phê\n\nMột tách Espresso hoàn hảo không chỉ được tạo nên từ hương vị đậm đà, mà còn là sự hòa quyện tinh tế giữa hương thơm, thể chất và hậu vị. Lấy cảm hứng từ nghệ thuật pha chế cà phê hiện đại, Rêve Espresso Blend mang đến trải nghiệm thưởng thức phong cách quán ngay tại không gian riêng của bạn.\n\nVới sự kết hợp giữa 60% Arabica và 40% Robusta, cùng mức rang trung bình, Rêve Espresso Blend nổi bật bởi hương thơm dịu nhẹ, vị cà phê cân bằng và thể chất tròn đầy. Từ Espresso nguyên bản đến Cappuccino hay Latte béo mịn, mỗi cách pha chế đều mở ra một trải nghiệm hương vị riêng đầy cuốn hút.\n\nThông Tin Bao Bì\n\nKhối lượng: 1kg cà phê nguyên hạt.\n\nThành phần: 60% Arabica, 40% Robusta.\n\nPhương pháp rang: Rang mộc, không tẩm bơ hoặc hương liệu.\n\nMức độ rang: Trung bình.\n\nSơ chế: Ướt (Arabica) và khô (Robusta).\n\nHạn sử dụng: 12 tháng.\n\nXuất xứ: Việt Nam.\n\nDấu Ấn Sản Phẩm\n\nTỷ lệ phối trộn 60% Arabica và 40% Robusta tạo nên sự hài hòa giữa hương thơm tinh tế, vị đắng vừa phải và thể chất đầy đặn.\n\nPhương pháp rang mộc trung bình giúp giữ được những sắc thái hương vị tự nhiên, mang đến hậu vị êm dịu và cân bằng.\n\nSản phẩm dạng nguyên hạt thích hợp xay ngay trước khi pha, đặc biệt phù hợp với máy Espresso để tạo nên những thức uống như Americano, Cappuccino và Latte.",
        "image": "assets/images/products/ca-phe-dong-goi/ca-phe-hat-reve-espresso-blend.png",
        "isDrink": false,
        "isPackaged": true,
        "hasCapacity": true,
        "specification": "1kg",
        "variants": [
            {
                "id": "1kg",
                "name": "1kg",
                "capacity": "1kg",
                "price": 539000,
                "sku": "REV-PKG-43-1",
                "stock": 50
            }
        ],
        "createdAt": "2026-05-03T08:00:00Z"
    },
    {
        "id": 44,
        "slug": "reve-3in1",
        "name": "Rêve 3in1",
        "category": "ca-phe-dong-goi",
        "categoryName": "Cà phê đóng gói",
        "price": 69000,
        "description": "Rêve 3in1 – Trọn Vị Cà Phê, Tiện Lợi Mọi Khoảnh Khắc\n\nGiữa nhịp sống bận rộn, đôi khi chỉ cần một tách cà phê thơm ngon cũng đủ để bắt đầu ngày mới đầy hứng khởi. Thấu hiểu những khoảnh khắc ấy, Rêve mang đến dòng cà phê sữa hòa tan 3in1, kết hợp hương vị thân quen cùng sự tiện lợi trong từng gói nhỏ.\n\nVới sự hòa quyện giữa cà phê hòa tan, đường và bột kem, Rêve 3in1 mang đến vị cà phê đậm đà, điểm thêm nét béo ngọt hài hòa, dễ thưởng thức. Chỉ với vài thao tác đơn giản, bạn đã có ngay một tách cà phê nóng ấm hoặc mát lạnh để tận hưởng tại nhà, nơi làm việc hay trong những chuyến đi.\n\nThông Tin Bao Bì\n\nQuy cách : Hộp 20 gói × 17g (340g).\n\nThành phần: 45% đường, 40% bột kem, 15% cà phê hòa tan.\n\nHình thức: Cà phê sữa hòa tan 3 trong 1.\n\nHạn sử dụng: 18 tháng.\n\nXuất xứ: Việt Nam.\n\nDấu Ấn Sản Phẩm\n\nCông thức kết hợp 15% cà phê hòa tan cùng đường và bột kem, tạo nên hương vị cà phê rõ nét với độ béo ngọt hài hòa.\n\nThiết kế từng gói nhỏ tiện lợi, dễ bảo quản và mang theo, phù hợp sử dụng tại nhà, văn phòng hoặc trong những chuyến đi.\n\nCó thể pha nóng hoặc lạnh tùy theo sở thích, giúp bạn tận hưởng hương vị cà phê Rêve mọi lúc, mọi nơi.\n\nHướng Dẫn Sử Dụng\n\nUống nóng: Cho 1 gói Rêve 3in1 vào tách, thêm khoảng 75ml nước nóng, khuấy đều và thưởng thức.\n\nUống lạnh: Hòa tan 2 gói Rêve 3in1 với khoảng 100ml nước nóng, khuấy đều, thêm đá và thưởng thức.",
        "image": "assets/images/products/ca-phe-dong-goi/reve-3in1.png",
        "isDrink": false,
        "isPackaged": true,
        "hasCapacity": true,
        "specification": "20 gói × 17g",
        "variants": [
            {
                "id": "20-goi-17g",
                "name": "20 gói × 17g",
                "capacity": "20 gói × 17g",
                "price": 69000,
                "sku": "REV-PKG-44-1",
                "stock": 50
            }
        ],
        "createdAt": "2026-05-04T08:00:00Z"
    },
    {
        "id": 45,
        "slug": "bot-matcha-reve-nishio",
        "name": "Bột Matcha Rêve Nishio",
        "category": "bot-matcha",
        "categoryName": "Bột Matcha",
        "price": 799000,
        "description": "Rêve Nishio – Hương Trà Thanh Dịu, Trọn Vẹn Mỗi Ngày\n\nMột tách matcha thơm ngon không nhất thiết phải cầu kỳ. Lấy cảm hứng từ vùng trà Nishio nổi tiếng của Nhật Bản, Rêve Nishio mang đến hương vị trà xanh thanh dịu, cân bằng giữa nét đắng nhẹ và hậu vị êm ái.\n\nVới kết cấu bột mịn cùng sắc xanh tự nhiên, Rêve Nishio là lựa chọn lý tưởng cho những ai yêu thích matcha nhưng vẫn muốn tìm kiếm sự nhẹ nhàng, dễ thưởng thức. \nTừ Matcha Latte béo mịn đến những món đồ uống sáng tạo, mỗi tách trà đều mang đến một khoảnh khắc thư giãn đầy cảm hứng.\n\nThông Tin Bao Bì\n\nKhối lượng: 100g bột Matcha.\n\nThành phần: 100% bột trà xanh Matcha.\n\nVùng nguyên liệu: Nishio, Aichi, Nhật Bản.\n\nQuy cách đóng gói: Hộp thiếc 100g.\n\nHạn sử dụng: 12 tháng.\n\nXuất xứ: Nhật Bản.\n\nBảo quản: Đậy kín sau khi sử dụng, bảo quản nơi khô ráo, thoáng mát, tránh ánh sáng trực tiếp.\n\nDấu Ấn Sản Phẩm\n\nHương trà xanh dịu nhẹ, vị cân bằng và hậu vị êm ái, phù hợp với người mới bắt đầu thưởng thức matcha.\n\nBột matcha mịn, dễ kết hợp cùng sữa tươi để pha chế Matcha Latte, Matcha Dừa và nhiều thức uống sáng tạo khác.",
        "image": "assets/images/products/bot-matcha/bot-matcha-reve-nishio.png",
        "isDrink": false,
        "isPackaged": true,
        "hasCapacity": true,
        "specification": "100g",
        "variants": [
            {
                "id": "100g",
                "name": "100g",
                "capacity": "100g",
                "price": 799000,
                "sku": "REV-MTC-45",
                "stock": 40
            }
        ],
        "createdAt": "2026-06-01T08:00:00Z"
    },
    {
        "id": 46,
        "slug": "bot-matcha-reve-uji",
        "name": "Bột Matcha Rêve Uji",
        "category": "bot-matcha",
        "categoryName": "Bột Matcha",
        "price": 999000,
        "description": "Rêve Uji – Tinh Hoa Trà Nhật, Tinh Tế Trong Từng Ngụm\n\nCó những hương vị khiến người ta muốn thưởng thức thật chậm để cảm nhận trọn vẹn từng tầng hương. Được lấy cảm hứng từ nghệ thuật trà đạo và vùng trà Uji danh tiếng, Rêve Uji mang đến trải nghiệm matcha thanh nhã, đậm đà và đầy tinh tế.\n\nNổi bật với hương trà sâu lắng, vị umami đặc trưng cùng hậu vị êm dịu, Rêve Uji là sự lựa chọn dành cho những ai trân trọng hương vị matcha nguyên bản. \nDù thưởng thức theo cách truyền thống hay kết hợp cùng sữa, mỗi tách trà đều mở ra một khoảng lặng thư thái giữa nhịp sống thường ngày.\n\nThông Tin Bao Bì\n\nKhối lượng: 100g bột Matcha.\n\nThành phần: 100% bột trà xanh Matcha.\n\nVùng nguyên liệu: Uji, Kyoto, Nhật Bản.\n\nQuy cách đóng gói: Hộp thiếc 100g.\n\nHạn sử dụng: 12 tháng.\n\nXuất xứ: Nhật Bản.\n\nBảo quản: Đậy kín sau khi sử dụng, bảo quản nơi khô ráo, thoáng mát, tránh ánh sáng trực tiếp.\n\nDấu Ấn Sản Phẩm\n\nHương trà thanh nhã, vị umami rõ nét và hậu vị dịu nhẹ, mang đến trải nghiệm thưởng thức sâu sắc và cân bằng.\n\nPhù hợp pha matcha nguyên bản hoặc Matcha Latte, giúp làm nổi bật hương vị trà xanh đặc trưng của vùng Uji.",
        "image": "assets/images/products/bot-matcha/bot-matcha-reve-uji.png",
        "isDrink": false,
        "isPackaged": true,
        "hasCapacity": true,
        "specification": "100g",
        "variants": [
            {
                "id": "100g",
                "name": "100g",
                "capacity": "100g",
                "price": 999000,
                "sku": "REV-MTC-46",
                "stock": 40
            }
        ],
        "createdAt": "2026-06-02T08:00:00Z"
    },
    {
        "id": 47,
        "slug": "bot-matcha-reve-yame",
        "name": "Bột Matcha Rêve Yame",
        "category": "bot-matcha",
        "categoryName": "Bột Matcha",
        "price": 1299000,
        "description": "Rêve Yame – Êm Mượt Từng Ngụm, Tinh Tế Từng Khoảnh Khắc\n\nẨn sau sắc xanh đặc trưng của matcha là cả một thế giới hương vị đáng khám phá. Lấy cảm hứng từ vùng trà Yame thuộc tỉnh Fukuoka, Nhật Bản, Rêve Yame mang đến trải nghiệm thưởng thức thanh lịch với sự hòa quyện giữa vị umami sâu lắng và nét ngọt dịu tự nhiên.\n\nĐược phát triển dành cho những người yêu thích hương vị trà xanh tinh tế, Rêve Yame gây ấn tượng bởi kết cấu bột mịn, cảm giác êm mượt và hậu vị ngọt thanh kéo dài. \nMỗi tách matcha không chỉ là một thức uống mà còn là khoảng thời gian để tận hưởng sự thư thái và những điều giản dị trong cuộc sống.\n\nThông Tin Bao Bì\n\nKhối lượng: 100g bột Matcha.\n\nThành phần: 100% bột trà xanh Matcha.\n\nVùng nguyên liệu: Yame, Fukuoka, Nhật Bản.\n\nQuy cách đóng gói: Hộp thiếc 100g.\n\nHạn sử dụng: 12 tháng.\n\nXuất xứ: Nhật Bản.\n\nBảo quản: Đậy kín sau khi sử dụng, bảo quản nơi khô ráo, thoáng mát, tránh ánh sáng trực tiếp.\n\nDấu Ấn Sản Phẩm\n\nNổi bật với vị umami sâu, cảm giác êm mượt và hậu vị ngọt thanh, hướng đến trải nghiệm matcha cao cấp.\n\nThích hợp thưởng thức nguyên bản để cảm nhận trọn vẹn hương vị trà hoặc pha cùng sữa để tạo nên một tách Matcha Latte đậm chất riêng.",
        "image": "assets/images/products/bot-matcha/bot-matcha-reve-yame.png",
        "isDrink": false,
        "isPackaged": true,
        "hasCapacity": true,
        "specification": "100g",
        "variants": [
            {
                "id": "100g",
                "name": "100g",
                "capacity": "100g",
                "price": 1299000,
                "sku": "REV-MTC-47",
                "stock": 40
            }
        ],
        "createdAt": "2026-06-03T08:00:00Z"
    }
];

// Format tiền tệ VND
function formatCurrency(amount) {
    return new Intl.NumberFormat("vi-VN", {
        style: "currency",
        currency: "VND",
        maximumFractionDigits: 0
    }).format(amount).replace("₫", "đ");
}

function getProductById(id) {
    const numId = Number(id);
    if (typeof window !== 'undefined' && window.__REVE_LIVE_PRODUCTS_MAP && window.__REVE_LIVE_PRODUCTS_MAP.has(String(numId))) {
        return window.__REVE_LIVE_PRODUCTS_MAP.get(String(numId));
    }
    let prod = PRODUCTS.find(item => item.id === numId) || null;
    if (prod && typeof localStorage !== 'undefined') {
        try {
            const adminData = localStorage.getItem('reve_admin_products');
            if (adminData) {
                const list = JSON.parse(adminData);
                const found = list.find(p => Number(p.id) === numId);
                if (found) {
                    prod = {
                        ...prod,
                        name: found.name || prod.name,
                        price: found.basePrice || prod.price,
                        status: found.status || prod.status
                    };
                }
            }
        } catch (e) {}
    }
    return prod;
}

function getProductBySlug(slug) {
    if (!slug) return null;
    const clean = String(slug).toLowerCase().trim().replace(/^\/+|\/+$/g, '').split('/').pop();
    if (typeof window !== 'undefined' && window.__REVE_LIVE_PRODUCTS_MAP) {
        if (window.__REVE_LIVE_PRODUCTS_MAP.has('slug:' + clean)) return window.__REVE_LIVE_PRODUCTS_MAP.get('slug:' + clean);
        if (window.__REVE_LIVE_PRODUCTS_MAP.has(clean)) return window.__REVE_LIVE_PRODUCTS_MAP.get(clean);
    }
    return PRODUCTS.find(p => p.slug === clean || String(p.id) === clean) || null;
}

function getCategoryBySlug(slug) {
    if (!slug) return null;
    const clean = String(slug).toLowerCase().trim().replace(/^\/+|\/+$/g, '').split('/').pop();
    if (clean === "binh-giu-nhiet") {
        return CATEGORIES.find(c => c.id === "phu-kien-reve") || null;
    }
    return CATEGORIES.find(c => c.slug === clean || c.id === clean) || null;
}

// Lọc sản phẩm theo danh mục
function getProductsByCategory(filterKey) {
    if (!filterKey || filterKey === "all") return PRODUCTS;

    const key = filterKey === "binh-giu-nhiet" ? "phu-kien-reve" : filterKey;
    return PRODUCTS.filter(item => {
        if (item.category === key) return true;
        if (item.subcategory === key) return true;
        return false;
    });
}

function getBestsellers() {
    // 4 món bán chạy đại diện
    return PRODUCTS.filter(p => [1, 12, 18, 26].includes(p.id));
}

function getNewArrivals() {
    // 4 món mới đặc trưng
    return PRODUCTS.filter(p => [7, 20, 31, 41].includes(p.id));
}

function getWinterCollectionProducts() {
    // 4 sản phẩm chính thức thuộc Bộ Sưu Tập Mùa Đông 2026
    return PRODUCTS.filter(p => [36, 37, 39, 40].includes(p.id));
}

function searchProducts(keyword) {
    if (!keyword) return PRODUCTS;
    const cleanKey = keyword.trim().toLowerCase();
    const getPlainDesc = (d) => (d ? (typeof window !== 'undefined' && typeof window.stripHtml === 'function' ? window.stripHtml(d) : d.replace(/<[^>]*>/g, '')) : '');
    return PRODUCTS.filter(item =>
        item.name.toLowerCase().includes(cleanKey) ||
        getPlainDesc(item.description).toLowerCase().includes(cleanKey) ||
        (item.categoryName && item.categoryName.toLowerCase().includes(cleanKey)) ||
        (item.category && item.category.toLowerCase().includes(cleanKey))
    );
}

/**
 * Lọc và sắp xếp sản phẩm theo tiêu chí
 * Hỗ trợ danh mục, từ khóa tìm kiếm và 6 kiểu sort
 */
function filterAndSortProducts(criteria = {}) {
    let items = [...PRODUCTS];
    const getPlainDesc = (d) => (d ? (typeof window !== 'undefined' && typeof window.stripHtml === 'function' ? window.stripHtml(d) : d.replace(/<[^>]*>/g, '')) : '');

    // Lọc theo danh mục
    if (criteria.category && criteria.category !== "all") {
        const cat = criteria.category === "binh-giu-nhiet" ? "phu-kien-reve" : criteria.category;
        items = items.filter(item =>
            item.category === cat || item.subcategory === cat
        );
    }

    // Lọc theo từ khóa tìm kiếm (nếu có)
    if (criteria.keyword && criteria.keyword.trim() !== "") {
        const q = criteria.keyword.trim().toLowerCase();
        items = items.filter(p =>
            p.name.toLowerCase().includes(q) ||
            getPlainDesc(p.description).toLowerCase().includes(q) ||
            (p.categoryName && p.categoryName.toLowerCase().includes(q))
        );
    }

    // Sắp xếp
    const sortBy = criteria.sortBy || "default";
    if (sortBy === "name-asc") {
        items.sort((a, b) => a.name.localeCompare(b.name, "vi"));
    } else if (sortBy === "name-desc") {
        items.sort((a, b) => b.name.localeCompare(a.name, "vi"));
    } else if (sortBy === "price-asc") {
        items.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-desc") {
        items.sort((a, b) => b.price - a.price);
    } else if (sortBy === "newest") {
        items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
        // Mặc định giữ thứ tự ban đầu theo id
        items.sort((a, b) => a.id - b.id);
    }

    return items;
}

/**
 * Tạo query string chuẩn REST API cho Spring Boot
 * GET /api/v1/products?category=...&minPrice=...&maxPrice=...&keyword=...&sort=price,asc
 */
function buildSpringBootQueryParams(criteria = {}) {
    const params = new URLSearchParams();
    if (criteria.category && criteria.category !== "all") {
        params.set("category", criteria.category);
    }
    if (criteria.priceRange === "under-40") {
        params.set("maxPrice", "39999");
    } else if (criteria.priceRange === "40-60") {
        params.set("minPrice", "40000");
        params.set("maxPrice", "60000");
    } else if (criteria.priceRange === "above-60") {
        params.set("minPrice", "60001");
    }
    if (criteria.keyword && criteria.keyword.trim()) {
        params.set("keyword", criteria.keyword.trim());
    }
    if (criteria.sortBy === "name-asc") {
        params.set("sort", "name,asc");
    } else if (criteria.sortBy === "name-desc") {
        params.set("sort", "name,desc");
    } else if (criteria.sortBy === "price-asc") {
        params.set("sort", "price,asc");
    } else if (criteria.sortBy === "price-desc") {
        params.set("sort", "price,desc");
    } else if (criteria.sortBy === "newest") {
        params.set("sort", "createdAt,desc");
    }
    return params.toString();
}

// Xác định các tùy chọn áp dụng cho từng món (size, đường, đá, topping...)
function getProductOptionsConfig(product) {
    if (!product) {
        return { isDrink: false, hasSize: false, hasSugar: false, hasIce: false, hasTopping: false, isAccessory: false, isPackaged: false, isCake: false, hasCapacity: false, hasColor: false };
    }

    const isAccessory = product.category === 'phu-kien-reve' || Boolean(product.isAccessory);
    const isPackaged = product.category === 'ca-phe-dong-goi' || product.category === 'bot-matcha' || Boolean(product.isPackaged);
    const isCake = product.category === 'banh-ngot' || Boolean(product.isCake);
    const hasLiveDrinkData = Boolean(product.has_topping) || Boolean(product.hasTopping) || (Array.isArray(product.skus) && product.skus.length > 0) || (Array.isArray(product.sizes) && product.sizes.length > 0);
    const isDrink = !isAccessory && !isPackaged && !isCake && (product.isDrink !== undefined ? Boolean(product.isDrink) : hasLiveDrinkData);

    const hasSize = isDrink && ((Array.isArray(product.sizes) && product.sizes.length > 0) || (Array.isArray(product.skus) && product.skus.length > 0));
    const hasSugar = isDrink && (product.hasSugar !== undefined ? Boolean(product.hasSugar) : true);
    const hasIce = isDrink && (product.hasIce !== undefined ? Boolean(product.hasIce) : true);
    const hasTopping = isDrink && (Boolean(product.hasTopping) || Boolean(product.has_topping) || (Array.isArray(product.allowedToppings) && product.allowedToppings.length > 0));
    const hasCapacity = (isAccessory || isPackaged) && Boolean(product.hasCapacity);
    const hasColor = isAccessory && Boolean(product.hasColor);

    return { isDrink, hasSize, hasSugar, hasIce, hasTopping, isAccessory, isPackaged, isCake, hasCapacity, hasColor };
}

// Truy vấn thông tin tồn kho và trạng thái bán của sản phẩm
// Ưu tiên đọc từ reve_admin_products trong localStorage nếu có, fallback PRODUCTS
function getProductStockInfo(productOrId) {
    let id = (typeof productOrId === 'object' && productOrId !== null) ? productOrId.id : productOrId;
    if (id === undefined || id === null) {
        return { id: null, status: 'ACTIVE', stock: 20, isAvailable: true };
    }
    id = Number(id);

    // 1. Kiểm tra tồn kho Admin trong localStorage ('reve_admin_products')
    try {
        if (typeof localStorage !== 'undefined') {
            const adminData = localStorage.getItem('reve_admin_products');
            if (adminData) {
                const list = JSON.parse(adminData);
                if (Array.isArray(list)) {
                    const found = list.find(p => Number(p.id) === id);
                    if (found) {
                        const isInactive = found.status === 'INACTIVE' || found.status === 'DRAFT';
                        const isOutOfStock = found.status === 'OUT_OF_STOCK' || (typeof found.stockQuantity === 'number' && found.stockQuantity <= 0);
                        const stock = typeof found.stockQuantity === 'number' ? Math.max(0, found.stockQuantity) : (isOutOfStock ? 0 : 20);
                        return {
                            id: id,
                            status: isInactive ? 'INACTIVE' : (isOutOfStock ? 'OUT_OF_STOCK' : 'ACTIVE'),
                            stock: stock,
                            isAvailable: !isInactive && !isOutOfStock && stock > 0
                        };
                    }
                }
            }
        }
    } catch (e) {
        console.warn('Lỗi đọc tồn kho admin:', e);
    }

    // 2. Tra cứu trong PRODUCTS
    const prodList = (typeof PRODUCTS !== 'undefined' && Array.isArray(PRODUCTS)) ? PRODUCTS : [];
    const prod = prodList.find(p => Number(p.id) === id) || ((typeof productOrId === 'object' && productOrId !== null) ? productOrId : null);

    if (prod) {
        // Kiểm tra biến thể có tồn kho (phụ kiện...)
        if (prod.variants && Array.isArray(prod.variants) && prod.variants.length > 0) {
            const totalVariantStock = prod.variants.reduce((sum, v) => sum + (typeof v.stock === 'number' ? Math.max(0, v.stock) : 20), 0);
            const allOutOfStock = prod.variants.every(v => typeof v.stock === 'number' && v.stock <= 0);
            if (allOutOfStock || totalVariantStock <= 0) {
                return { id: id, status: 'OUT_OF_STOCK', stock: 0, isAvailable: false };
            }
            return { id: id, status: 'ACTIVE', stock: totalVariantStock, isAvailable: true };
        }

        if (prod.status === 'INACTIVE') {
            return { id: id, status: 'INACTIVE', stock: 0, isAvailable: false };
        }
        if (prod.status === 'OUT_OF_STOCK' || (typeof prod.stock === 'number' && prod.stock <= 0)) {
            return { id: id, status: 'OUT_OF_STOCK', stock: 0, isAvailable: false };
        }

        // Quy tắc seed mặc định của admin (idx % 11 === 0)
        const idx = prodList.findIndex(p => Number(p.id) === id);
        if (idx >= 0 && idx % 11 === 0) {
            return { id: id, status: 'OUT_OF_STOCK', stock: 0, isAvailable: false };
        }
        const defaultStock = idx >= 0 ? (20 + (idx * 7) % 60) : 20;
        return { id: id, status: 'ACTIVE', stock: defaultStock, isAvailable: true };
    }

    return { id: id, status: 'ACTIVE', stock: 20, isAvailable: true };
}

if (typeof window !== 'undefined') {
    window.getProductStockInfo = getProductStockInfo;
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        PRODUCT_BRAND_LABEL,
        CATEGORIES,
        DEFAULT_SIZES,
        COMMON_TOPPINGS,
        SWEETNESS_LEVELS,
        ICE_LEVELS,
        PROMO_VOUCHERS,
        PRODUCTS,
        formatCurrency,
        getProductById,
        getProductBySlug,
        getCategoryBySlug,
        getProductsByCategory,
        getBestsellers,
        getNewArrivals,
        getWinterCollectionProducts,
        searchProducts,
        filterAndSortProducts,
        buildSpringBootQueryParams,
        getProductOptionsConfig,
        getProductStockInfo
    };
}

(() => {
  "use strict";

  // Set this to your deployed Render backend URL (no trailing slash), e.g.:
  // "https://kova-backend.onrender.com"
  const RENDER_API_URL = "";
  const API_BASE_URL = RENDER_API_URL.replace(/\/+$/, "");

  const IS_STATIC_HOST = /\.(github\.io|netlify\.app)$/i.test(window.location.hostname);
  const API_ENABLED =
    Boolean(API_BASE_URL) ||
    (!IS_STATIC_HOST &&
      (window.location.protocol === "http:" || window.location.protocol === "https:"));

  const SESSION_STORAGE_KEY = "kova_session_id_v1";
  const AUTH_TOKEN_KEY = "kova_auth_token_v1";

  const DEFAULT_FREE_SHIPPING_THRESHOLD = 6000;
  const DEFAULT_SHIPPING_FEE = 499;
  const DEFAULT_TAX_RATE = 0.08;

  const FALLBACK_PROMO_CODES = {
    WELCOME10: { code: "WELCOME10", type: "percent", value: 0.1, label: "WELCOME10 (10% off)" },
    SAVE15: { code: "SAVE15", type: "percent", value: 0.15, label: "SAVE15 (15% off)" },
    FREESHIP: { code: "FREESHIP", type: "shipping", value: 0, label: "FREESHIP (Free shipping)" },
  };

  const FALLBACK_PRODUCTS = [
    {
      id: "lamp-01",
      name: "Brushed Steel Desk Lamp",
      category: "Workspace",
      price: 7499,
      compareAt: 9399,
      rating: 4.9,
      reviews: 128,
      badge: "Bestseller",
      badgeType: "default",
      featured: 1,
      stock: 24,
      description:
        "Architectural dome desk lamp with warm-dimming LED bulb, weighted base, and braided fabric cord for calm, glare-free focus.",
      specs: [
        "Powder-coated steel shade & stem",
        "2700K–4000K touch dimmer built in",
        "Height: 42 cm · Cord length: 1.8 m",
        "2-year craftsmanship warranty",
      ],
      colors: [
        { name: "Brushed Silver", hex: "#9ca3af", bg: "#e8e4dc" },
        { name: "Matte Charcoal", hex: "#262626", bg: "#e4e0d8" },
        { name: "Warm Terracotta", hex: "#c26238", bg: "#efe5dc" },
      ],
      artType: "lamp",
      image: "images/lamp-01.jpg",
    },
    {
      id: "mug-02",
      name: "Ceramic Pour-Over Mug",
      category: "Home",
      price: 2349,
      compareAt: null,
      rating: 4.8,
      reviews: 94,
      badge: "New",
      badgeType: "new",
      featured: 2,
      stock: 40,
      description:
        "Wheel-thrown stoneware mug finished in a speckled satin glaze with an ergonomic curved handle that stays cool to the touch.",
      specs: [
        "340 ml (11.5 oz) capacity",
        "Lead-free speckled stoneware",
        "Dishwasher & microwave safe",
        "Small-batch kiln fired",
      ],
      colors: [
        { name: "Oatmeal", hex: "#e5dfd3", bg: "#ece7de" },
        { name: "Clay", hex: "#b86b4b", bg: "#f0e5dc" },
        { name: "Slate", hex: "#4b5563", bg: "#e3e5e8" },
      ],
      artType: "mug",
      image: "images/mug-02.jpg",
    },
    {
      id: "bottle-03",
      name: "Insulated Steel Bottle",
      category: "Drinkware",
      price: 2999,
      compareAt: null,
      rating: 4.9,
      reviews: 215,
      badge: "Bestseller",
      badgeType: "default",
      featured: 3,
      stock: 55,
      description:
        "Triple-wall vacuum insulated bottle keeps drinks icy cold for 24 hours or hot for 12, topped with a leakproof stainless loop cap.",
      specs: [
        "600 ml (20 oz) food-grade 18/8 steel",
        "Zero-condensation matte powder coat",
        "BPA-free silicone seal",
        "Fits standard cup holders",
      ],
      colors: [
        { name: "Obsidian", hex: "#1f2022", bg: "#e3e3e1" },
        { name: "Sage", hex: "#4e6b58", bg: "#e4ebe6" },
        { name: "Sand", hex: "#cbbda8", bg: "#eee8de" },
      ],
      artType: "bottle",
      image: "images/bottle-03.jpg",
    },
    {
      id: "tote-04",
      name: "Heavyweight Canvas Tote",
      category: "Bags",
      price: 3999,
      compareAt: 5199,
      rating: 4.7,
      reviews: 82,
      badge: "Sale",
      badgeType: "sale",
      featured: 4,
      stock: 30,
      description:
        "Structured 18 oz organic cotton canvas carryall with a padded 16-inch laptop sleeve, water-resistant base, and magnetic snap closure.",
      specs: [
        "18 oz GOTS organic cotton canvas",
        "Padded laptop divider & key tether",
        "Reinforced webbing straps",
        "40 × 35 × 13 cm (18 L volume)",
      ],
      colors: [
        { name: "Natural Ecru", hex: "#e6decb", bg: "#eee9df" },
        { name: "Ink Black", hex: "#232325", bg: "#e5e3df" },
        { name: "Rust", hex: "#a85232", bg: "#efe4dc" },
      ],
      artType: "tote",
      image: "images/tote-04.jpg",
    },
    {
      id: "speaker-05",
      name: "Tactile Wireless Speaker",
      category: "Tech",
      price: 10799,
      compareAt: null,
      rating: 4.9,
      reviews: 67,
      badge: "New",
      badgeType: "new",
      featured: 5,
      stock: 18,
      description:
        "Rich 360° acoustic sound wrapped in woven acoustic fabric and anodized aluminum with a weighted rotary volume dial.",
      specs: [
        "18-hour battery life · USB-C fast charge",
        "Bluetooth 5.3 + 3.5 mm AUX input",
        "IPX4 splash resistant for patio use",
        "Stereo pairing with a second unit",
      ],
      colors: [
        { name: "Warm Stone", hex: "#c7c0b4", bg: "#eae6df" },
        { name: "Graphite", hex: "#2f3136", bg: "#e4e5e7" },
        { name: "Forest", hex: "#385947", bg: "#e3eae5" },
      ],
      artType: "speaker",
      image: "images/speaker-05.jpg",
    },
    {
      id: "beanie-06",
      name: "Merino Wool Knit Beanie",
      category: "Apparel",
      price: 2849,
      compareAt: null,
      rating: 4.8,
      reviews: 109,
      badge: null,
      badgeType: null,
      featured: 6,
      stock: 48,
      description:
        "Soft, breathable ribbed fisherman beanie spun from extra-fine non-itch merino wool for lightweight everyday warmth.",
      specs: [
        "100% RWS-certified extra-fine merino",
        "Naturally odor-resistant & breathable",
        "One size fits most (adjustable cuff)",
        "Cold hand wash, dry flat",
      ],
      colors: [
        { name: "Caramel", hex: "#b57442", bg: "#efe5db" },
        { name: "Charcoal", hex: "#3a3a3d", bg: "#e5e4e2" },
        { name: "Pine", hex: "#2e4d3b", bg: "#e3eae5" },
      ],
      artType: "beanie",
      image: "images/beanie-06.jpg",
    },
    {
      id: "kettle-07",
      name: "Gooseneck Stovetop Kettle",
      category: "Drinkware",
      price: 5699,
      compareAt: 6999,
      rating: 4.9,
      reviews: 73,
      badge: "Sale",
      badgeType: "sale",
      featured: 7,
      stock: 20,
      description:
        "Precision pour-over kettle engineered with a counterbalanced walnut handle and tapered spout for effortless bloom control.",
      specs: [
        "900 ml brushed stainless interior",
        "Works on induction, gas & electric",
        "Oiled walnut handle & lid knob",
        "Built-in steam vent lid",
      ],
      colors: [
        { name: "Matte Black", hex: "#1f1f21", bg: "#e5e3df" },
        { name: "Cream", hex: "#e8e2d5", bg: "#eeeae2" },
      ],
      artType: "kettle",
      image: "images/kettle-07.jpg",
    },
    {
      id: "tray-08",
      name: "Walnut Desk Organizer Tray",
      category: "Workspace",
      price: 3499,
      compareAt: null,
      rating: 4.8,
      reviews: 61,
      badge: null,
      badgeType: null,
      featured: 8,
      stock: 35,
      description:
        "CNC-milled solid American walnut catchall with cork-lined compartments sized for pens, earbuds, keys, and daily watches.",
      specs: [
        "Solid FSC American walnut wood",
        "Hand-rubbed plant-oil satin finish",
        "Natural cork base protects desks",
        "28 × 14 × 2.4 cm",
      ],
      colors: [
        { name: "Walnut", hex: "#6e4c36", bg: "#ede6df" },
        { name: "Natural Oak", hex: "#c3a378", bg: "#f0eae0" },
      ],
      artType: "tray",
      image: "images/tray-08.jpg",
    },
    {
      id: "throw-09",
      name: "Woven Linen Throw Blanket",
      category: "Home",
      price: 4999,
      compareAt: 6299,
      rating: 4.9,
      reviews: 88,
      badge: "Bestseller",
      badgeType: "default",
      featured: 9,
      stock: 22,
      description:
        "Stone-washed European flax linen throw with soft crinkled texture and delicate hand-knotted fringe for year-round comfort.",
      specs: [
        "100% OEKO-TEX certified European linen",
        "140 × 200 cm generous sofa drape",
        "Pre-washed for breathable softness",
        "Machine washable, gets softer with age",
      ],
      colors: [
        { name: "Oatmeal Sand", hex: "#d9cfc0", bg: "#ece7de" },
        { name: "Warm Clay", hex: "#b77c60", bg: "#efe5dc" },
        { name: "Pebble Gray", hex: "#8c8b86", bg: "#e6e5e2" },
      ],
      artType: "throw",
      image: "images/throw-09.jpg",
    },
    {
      id: "notebook-10",
      name: "Hardcover Dotted Notebook Set",
      category: "Workspace",
      price: 1499,
      compareAt: null,
      rating: 4.8,
      reviews: 114,
      badge: "New",
      badgeType: "new",
      featured: 10,
      stock: 60,
      description:
        "Pair of lay-flat linen-bound A5 dotted notebooks printed on fountain-pen friendly 120 gsm ivory paper with ribbon bookmarks.",
      specs: [
        "Set of 2 A5 hardcover notebooks (160 pages each)",
        "120 gsm acid-free bleed-resistant paper",
        "5 mm subtle dot grid & rear pocket",
        "Elastic closure & woven ribbon marker",
      ],
      colors: [
        { name: "Stone & Olive", hex: "#6c7258", bg: "#ede6df" },
        { name: "Charcoal & Sand", hex: "#3d3f42", bg: "#e6e4e0" },
      ],
      artType: "notebook",
      image: "images/notebook-10.jpg",
    },
    {
      id: "wallet-11",
      name: "Minimalist Leather Card Wallet",
      category: "Bags",
      price: 2499,
      compareAt: null,
      rating: 4.9,
      reviews: 97,
      badge: null,
      badgeType: null,
      featured: 11,
      stock: 42,
      description:
        "Slim full-grain vegetable-tanned bifold card wallet with RFID lining, tonal saddle stitching, and space for up to 8 cards plus folded notes.",
      specs: [
        "Full-grain vegetable-tanned leather",
        "Holds 6–8 cards & flat currency",
        "Integrated RFID protection",
        "10 × 7.5 × 0.8 cm pocket profile",
      ],
      colors: [
        { name: "Cognac", hex: "#9b5e35", bg: "#eee8de" },
        { name: "Espresso", hex: "#3d2920", bg: "#e8e3de" },
        { name: "Obsidian", hex: "#222224", bg: "#e4e4e2" },
      ],
      artType: "wallet",
      image: "images/wallet-11.jpg",
    },
    {
      id: "headphones-12",
      name: "Wireless Over-Ear Headphones",
      category: "Tech",
      price: 14999,
      compareAt: 17999,
      rating: 4.9,
      reviews: 143,
      badge: "Sale",
      badgeType: "sale",
      featured: 12,
      stock: 15,
      description:
        "Studio-tuned active noise-canceling headphones with anodized aluminum yokes, plush memory-foam ear cushions, and 40-hour battery life.",
      specs: [
        "Hybrid ANC + transparency mode",
        "40-hour playback · USB-C fast charge",
        "Bluetooth 5.4 multipoint pairing",
        "Includes hard travel case & AUX cable",
      ],
      colors: [
        { name: "Matte Charcoal", hex: "#2c2e33", bg: "#e4e5e7" },
        { name: "Warm Silver", hex: "#b7b5ae", bg: "#eceae6" },
      ],
      artType: "headphones",
      image: "images/headphones-12.jpg",
    },
  ];

  const STORAGE_KEY = "kova_store_state_v1";

  const state = {
    products: [],
    categories: ["All"],
    category: "All",
    search: "",
    sort: "featured",
    selectedColors: {},
    cart: [],
    cartSummary: {
      itemCount: 0,
      promoCode: null,
      promo: null,
      subtotal: 0,
      discount: 0,
      shipping: 0,
      tax: 0,
      total: 0,
      freeShippingThreshold: DEFAULT_FREE_SHIPPING_THRESHOLD,
    },
    wishlist: [],
    promoCode: null,
    activeQuickView: null,
    usingBackend: false,
    user: null,
    orders: [],
  };

  function getAuthToken() {
    try {
      return localStorage.getItem(AUTH_TOKEN_KEY) || "";
    } catch {
      return "";
    }
  }

  function setAuthToken(token) {
    try {
      if (token) {
        localStorage.setItem(AUTH_TOKEN_KEY, token);
      } else {
        localStorage.removeItem(AUTH_TOKEN_KEY);
      }
    } catch {
      // Ignore storage access errors
    }
  }

  function getSessionId() {
    try {
      let sid = localStorage.getItem(SESSION_STORAGE_KEY);
      if (!sid || !/^[A-Za-z0-9_-]{16,128}$/.test(sid)) {
        const bytes = new Uint8Array(18);
        crypto.getRandomValues(bytes);
        sid = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
        localStorage.setItem(SESSION_STORAGE_KEY, sid);
      }
      return sid;
    } catch {
      return null;
    }
  }

  async function apiRequest(path, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body !== undefined) {
      headers["Content-Type"] = "application/json";
    }
    const isCrossOrigin = Boolean(API_BASE_URL);
    if (isCrossOrigin) {
      const sid = getSessionId();
      if (sid) headers["X-Session-Id"] = sid;
    }
    const token = getAuthToken();
    if (token) {
      headers["Authorization"] = `Bearer ${token}`;
    }
    const res = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      credentials: isCrossOrigin ? "omit" : "same-origin",
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(data.error || `Request failed (${res.status})`);
      err.status = res.status;
      throw err;
    }
    return data;
  }

  function applyServerCart(payload) {
    state.cart = Array.isArray(payload.items) ? payload.items : [];
    state.promoCode = payload.promoCode || null;
    state.cartSummary = {
      itemCount: payload.itemCount ?? 0,
      promoCode: payload.promoCode || null,
      promo: payload.promo || null,
      subtotal: payload.subtotal ?? 0,
      discount: payload.discount ?? 0,
      shipping: payload.shipping ?? 0,
      tax: payload.tax ?? 0,
      total: payload.total ?? 0,
      freeShippingThreshold: payload.freeShippingThreshold ?? DEFAULT_FREE_SHIPPING_THRESHOLD,
    };
  }

  function ensureColorSelections() {
    state.products.forEach((p) => {
      if (state.selectedColors[p.id] == null) {
        state.selectedColors[p.id] = 0;
      }
    });
  }

  // Fallback localStorage state for file:// usage
  function loadLocalState() {
    state.products = FALLBACK_PRODUCTS.map((p) => ({ ...p }));
    state.categories = ["All", ...new Set(state.products.map((p) => p.category))];
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (saved) {
        if (Array.isArray(saved.cart)) state.cart = saved.cart;
        if (Array.isArray(saved.wishlist)) state.wishlist = saved.wishlist;
        if (typeof saved.promoCode === "string" && FALLBACK_PROMO_CODES[saved.promoCode]) {
          state.promoCode = saved.promoCode;
        }
      }
    } catch {
      // Ignore storage access errors
    }
    ensureColorSelections();
  }

  function saveLocalState() {
    if (state.usingBackend) return;
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          cart: state.cart,
          wishlist: state.wishlist,
          promoCode: state.promoCode,
        })
      );
    } catch {
      // Ignore storage access errors
    }
  }

  async function initData() {
    if (!API_ENABLED) {
      loadLocalState();
      return;
    }

    try {
      const [productsData, cartData, wishlistData] = await Promise.all([
        apiRequest("/api/products"),
        apiRequest("/api/cart"),
        apiRequest("/api/wishlist"),
      ]);
      state.usingBackend = true;
      state.products = Array.isArray(productsData.products) ? productsData.products : [];
      state.categories = Array.isArray(productsData.categories)
        ? productsData.categories
        : ["All", ...new Set(state.products.map((p) => p.category))];
      state.wishlist = Array.isArray(wishlistData.productIds) ? wishlistData.productIds : [];
      applyServerCart(cartData);
      ensureColorSelections();
      if (getAuthToken()) {
        try {
          const meData = await apiRequest("/api/auth/me");
          state.user = meData.user || null;
        } catch {
          setAuthToken("");
          state.user = null;
        }
      }
    } catch (err) {
      console.warn("Backend unavailable, falling back to local mode:", err);
      state.usingBackend = false;
      loadLocalState();
      showToast("Running in offline mode (start server.py for database sync).", true);
    }
  }

  async function refreshProducts() {
    if (!state.usingBackend) return;
    const data = await apiRequest("/api/products");
    state.products = Array.isArray(data.products) ? data.products : state.products;
    ensureColorSelections();
  }

  const formatMoney = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  function getProduct(id) {
    return state.products.find((p) => p.id === id);
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function renderProductMedia(imageSrc, name, artType, hex, bg = "#ece7de", isHero = false) {
    if (imageSrc) {
      const loading = isHero ? "eager" : "lazy";
      return `<img src="${escapeHtml(imageSrc)}" alt="${escapeHtml(name)}" loading="${loading}" decoding="async" />`;
    }
    return renderProductArt(artType, hex, bg, isHero);
  }

  // Fallback studio-lit vector product art
  function renderProductArt(type, hex, bg = "#ece7de", isHero = false) {
    const shade = adjustColor(hex, -28);
    const tint = adjustColor(hex, 26);
    const uid = `${type}-${hex.replace("#", "")}-${isHero ? "h" : "c"}`;

    const backdrop = `
      <defs>
        <radialGradient id="glow-${uid}" cx="50%" cy="32%" r="65%">
          <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72" />
          <stop offset="100%" stop-color="${bg}" stop-opacity="1" />
        </radialGradient>
        <linearGradient id="body-${uid}" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${shade}" />
          <stop offset="35%" stop-color="${tint}" />
          <stop offset="70%" stop-color="${hex}" />
          <stop offset="100%" stop-color="${shade}" />
        </linearGradient>
        <linearGradient id="top-${uid}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${tint}" />
          <stop offset="100%" stop-color="${hex}" />
        </linearGradient>
      </defs>
      <rect width="400" height="420" fill="url(#glow-${uid})" />
      <ellipse cx="200" cy="340" rx="108" ry="18" fill="#171717" fill-opacity="0.09" />
    `;

    let shape = "";
    switch (type) {
      case "lamp":
        shape = `
          <rect x="192" y="160" width="16" height="162" rx="8" fill="url(#body-${uid})" />
          <ellipse cx="200" cy="324" rx="68" ry="16" fill="url(#body-${uid})" />
          <ellipse cx="200" cy="320" rx="64" ry="11" fill="${tint}" fill-opacity="0.55" />
          <path d="M108 178 C108 98, 292 98, 292 178 Z" fill="url(#body-${uid})" />
          <ellipse cx="200" cy="178" rx="92" ry="18" fill="#fff7e2" />
          <ellipse cx="200" cy="178" rx="34" ry="9" fill="#ffe6a7" />
          <path d="M130 194 L270 194 L320 335 L80 335 Z" fill="#fff4d1" fill-opacity="0.26" />
        `;
        break;
      case "mug":
        shape = `
          <path d="M262 176 C318 176, 318 268, 260 268" fill="none" stroke="url(#body-${uid})" stroke-width="24" stroke-linecap="round" />
          <rect x="120" y="148" width="146" height="172" rx="28" fill="url(#body-${uid})" />
          <ellipse cx="193" cy="152" rx="73" ry="19" fill="${shade}" />
          <ellipse cx="193" cy="152" rx="62" ry="13" fill="#4f3322" />
          <path d="M134 294 C155 316, 231 316, 252 294" fill="none" stroke="${bg}" stroke-width="6" stroke-opacity="0.45" />
        `;
        break;
      case "bottle":
        shape = `
          <rect x="171" y="76" width="58" height="28" rx="9" fill="#2c2a28" />
          <path d="M180 78 C180 56, 220 56, 220 78" fill="none" stroke="#2c2a28" stroke-width="8" />
          <rect x="173" y="102" width="54" height="22" rx="4" fill="#d4cfc5" />
          <path d="M150 158 C150 128, 173 118, 173 118 L227 118 C227 118, 250 128, 250 158 L250 318 C250 330, 238 336, 200 336 C162 336, 150 330, 150 318 Z" fill="url(#body-${uid})" />
          <rect x="150" y="294" width="100" height="4" fill="#ffffff" fill-opacity="0.16" />
        `;
        break;
      case "tote":
        shape = `
          <path d="M150 156 C150 82, 250 82, 250 156" fill="none" stroke="${shade}" stroke-width="14" stroke-linecap="round" />
          <path d="M112 152 L288 152 L274 330 C273 336, 267 338, 200 338 C133 338, 127 336, 126 330 Z" fill="url(#top-${uid})" />
          <path d="M112 152 L288 152 L286 178 L114 178 Z" fill="${shade}" fill-opacity="0.24" />
          <path d="M124 278 L276 278 L274 330 C273 336, 267 338, 200 338 C133 338, 127 336, 126 330 Z" fill="${shade}" fill-opacity="0.28" />
          <rect x="188" y="196" width="24" height="6" rx="3" fill="${shade}" fill-opacity="0.55" />
          <circle cx="200" cy="176" r="5" fill="#d9a441" />
        `;
        break;
      case "speaker":
        shape = `
          <rect x="92" y="128" width="216" height="194" rx="36" fill="url(#top-${uid})" />
          <rect x="108" y="144" width="184" height="162" rx="26" fill="${shade}" fill-opacity="0.28" />
          <circle cx="200" cy="225" r="52" fill="#171717" fill-opacity="0.16" />
          <circle cx="200" cy="225" r="34" fill="url(#body-${uid})" stroke="#ffffff" stroke-opacity="0.3" stroke-width="2" />
          <circle cx="200" cy="225" r="10" fill="#171717" fill-opacity="0.25" />
          <rect x="166" y="114" width="68" height="16" rx="8" fill="#d4cfc5" />
          <circle cx="268" cy="166" r="4" fill="#4ade80" />
        `;
        break;
      case "beanie":
        shape = `
          <path d="M108 260 C108 136, 292 136, 292 260 Z" fill="url(#body-${uid})" />
          <rect x="100" y="238" width="200" height="72" rx="24" fill="url(#top-${uid})" />
          <g stroke="${shade}" stroke-width="3" stroke-opacity="0.38">
            <line x1="128" y1="242" x2="128" y2="306" />
            <line x1="152" y1="240" x2="152" y2="308" />
            <line x1="176" y1="240" x2="176" y2="308" />
            <line x1="200" y1="240" x2="200" y2="308" />
            <line x1="224" y1="240" x2="224" y2="308" />
            <line x1="248" y1="240" x2="248" y2="308" />
            <line x1="272" y1="242" x2="272" y2="306" />
          </g>
          <rect x="236" y="268" width="28" height="18" rx="4" fill="#faf9f6" fill-opacity="0.88" />
        `;
        break;
      case "kettle":
        shape = `
          <path d="M148 294 C112 294, 108 206, 92 162 C88 150, 74 146, 68 148" fill="none" stroke="url(#body-${uid})" stroke-width="14" stroke-linecap="round" />
          <path d="M266 196 C318 190, 322 288, 268 298" fill="none" stroke="#6e4c36" stroke-width="18" stroke-linecap="round" />
          <path d="M138 188 L262 188 L274 318 C274 328, 250 334, 200 334 C150 334, 126 328, 126 318 Z" fill="url(#body-${uid})" />
          <ellipse cx="200" cy="188" rx="62" ry="16" fill="${tint}" />
          <circle cx="200" cy="164" r="14" fill="#6e4c36" />
          <rect x="195" y="174" width="10" height="12" fill="#6e4c36" />
        `;
        break;
      case "tray":
      default:
        shape = `
          <polygon points="74,230 200,174 326,230 200,286" fill="${tint}" />
          <polygon points="74,230 200,286 200,320 74,264" fill="${shade}" />
          <polygon points="326,230 200,286 200,320 326,264" fill="${hex}" />
          <polygon points="104,228 200,186 296,228 200,270" fill="#171717" fill-opacity="0.16" />
          <polygon points="116,230 200,194 248,215 164,251" fill="#cbbda8" fill-opacity="0.65" />
          <rect x="172" y="182" width="100" height="10" rx="5" transform="rotate(22 200 220)" fill="#262626" fill-opacity="0.8" />
          <circle cx="242" cy="236" r="16" fill="#d6d0c4" />
        `;
        break;
    }

    return `<svg viewBox="0 0 400 420" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" role="img" aria-hidden="true">${backdrop}${shape}</svg>`;
  }

  function adjustColor(hex, amount) {
    const clean = hex.replace("#", "");
    const num = parseInt(clean, 16);
    const r = Math.min(255, Math.max(0, ((num >> 16) & 255) + amount));
    const g = Math.min(255, Math.max(0, ((num >> 8) & 255) + amount));
    const b = Math.min(255, Math.max(0, (num & 255) + amount));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  function showToast(message, isError = false) {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast${isError ? " error" : ""}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = "0";
      toast.style.transition = "opacity 0.25s ease";
      setTimeout(() => toast.remove(), 260);
    }, 2600);
  }

  function getFilteredProducts() {
    const query = state.search.trim().toLowerCase();
    const list = state.products.filter((p) => {
      const matchesCat = state.category === "All" || p.category === state.category;
      const matchesSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.category.toLowerCase().includes(query) ||
        p.description.toLowerCase().includes(query);
      return matchesCat && matchesSearch;
    });

    switch (state.sort) {
      case "price-asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list.sort((a, b) => b.price - a.price);
        break;
      case "rating-desc":
        list.sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
        break;
      case "name-asc":
        list.sort((a, b) => a.name.localeCompare(b.name));
        break;
      case "featured":
      default:
        list.sort((a, b) => a.featured - b.featured);
        break;
    }

    return list;
  }

  function renderCategoryPills() {
    const container = document.getElementById("categoryPills");
    container.innerHTML = state.categories
      .map(
        (cat) => `
        <button
          type="button"
          class="pill-btn${state.category === cat ? " active" : ""}"
          data-category="${escapeHtml(cat)}"
          role="tab"
          aria-selected="${state.category === cat}"
        >
          ${escapeHtml(cat)}
        </button>`
      )
      .join("");
  }

  function renderProducts() {
    const grid = document.getElementById("productGrid");
    const empty = document.getElementById("emptyState");
    const count = document.getElementById("resultCount");
    const list = getFilteredProducts();

    count.textContent = `Showing ${list.length} ${list.length === 1 ? "product" : "products"}`;

    if (list.length === 0) {
      grid.innerHTML = "";
      empty.hidden = false;
      return;
    }

    empty.hidden = true;
    grid.innerHTML = list
      .map((product) => {
        const colorIdx = state.selectedColors[product.id] ?? 0;
        const activeColor = product.colors[colorIdx] || product.colors[0];
        const saved = state.wishlist.includes(product.id);
        const tagClass =
          product.badgeType === "sale"
            ? "tag tag-sale"
            : product.badgeType === "new"
              ? "tag tag-new"
              : "tag";
        const outOfStock = typeof product.stock === "number" && product.stock <= 0;

        return `
          <article class="product-card" data-product-id="${escapeHtml(product.id)}">
            <div class="product-media" data-quick-view="${escapeHtml(product.id)}">
              ${renderProductMedia(product.image || `images/${product.id}.jpg`, `${product.name} — ${activeColor.name}`, product.artType, activeColor.hex, activeColor.bg)}
              ${
                outOfStock
                  ? `<div class="product-tags"><span class="tag tag-sale">Sold Out</span></div>`
                  : product.badge
                    ? `<div class="product-tags"><span class="${tagClass}">${escapeHtml(product.badge)}</span></div>`
                    : ""
              }
              <button
                type="button"
                class="wishlist-btn${saved ? " saved" : ""}"
                data-toggle-wishlist="${escapeHtml(product.id)}"
                aria-label="${saved ? "Remove from wishlist" : "Save to wishlist"}"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
              </button>
              <div class="quick-actions">
                <button type="button" class="qa-btn qa-add" data-quick-add="${escapeHtml(product.id)}" ${outOfStock ? "disabled" : ""}>${outOfStock ? "Out of Stock" : "+ Add to Bag"}</button>
                <button type="button" class="qa-btn qa-view" data-quick-view="${escapeHtml(product.id)}">Quick View</button>
              </div>
            </div>

            <div class="product-body">
              <div class="product-meta">
                <span>${escapeHtml(product.category)}</span>
                <span class="rating"><span class="rating-star">★</span>${product.rating.toFixed(1)} <span>(${product.reviews})</span></span>
              </div>
              <h3 class="product-title" data-quick-view="${escapeHtml(product.id)}">${escapeHtml(product.name)}</h3>
              <div class="product-footer">
                <div class="price-group">
                  <span class="price">${formatMoney(product.price)}</span>
                  ${product.compareAt ? `<span class="compare-price">${formatMoney(product.compareAt)}</span>` : ""}
                </div>
                <div class="swatches" aria-label="Color options">
                  ${product.colors
                    .map(
                      (c, idx) => `
                      <button
                        type="button"
                        class="swatch${idx === colorIdx ? " active" : ""}"
                        style="background:${c.hex}"
                        data-select-color="${escapeHtml(product.id)}:${idx}"
                        title="${escapeHtml(c.name)}"
                        aria-label="Select ${escapeHtml(c.name)}"
                      ></button>`
                    )
                    .join("")}
                </div>
              </div>
            </div>
          </article>`;
      })
      .join("");
  }

  function calculateTotals() {
    if (state.usingBackend) {
      return state.cartSummary;
    }

    const subtotal = state.cart.reduce((sum, item) => {
      const p = getProduct(item.productId);
      return p ? sum + p.price * item.qty : sum;
    }, 0);

    const promo = state.promoCode ? FALLBACK_PROMO_CODES[state.promoCode] : null;
    const discount = promo && promo.type === "percent" ? subtotal * promo.value : 0;
    const afterDiscount = Math.max(0, subtotal - discount);

    let shipping = 0;
    if (subtotal > 0) {
      if (subtotal >= DEFAULT_FREE_SHIPPING_THRESHOLD || (promo && promo.type === "shipping")) {
        shipping = 0;
      } else {
        shipping = DEFAULT_SHIPPING_FEE;
      }
    }

    const tax = afterDiscount * DEFAULT_TAX_RATE;
    const total = afterDiscount + shipping + tax;
    return {
      subtotal,
      discount,
      shipping,
      tax,
      total,
      promo,
      promoCode: state.promoCode,
      freeShippingThreshold: DEFAULT_FREE_SHIPPING_THRESHOLD,
    };
  }

  function getCartItemCount() {
    if (state.usingBackend) return state.cartSummary.itemCount;
    return state.cart.reduce((sum, item) => sum + item.qty, 0);
  }

  async function addToCart(productId, colorIndex = null, qty = 1) {
    const product = getProduct(productId);
    if (!product) return;
    const idx = colorIndex ?? state.selectedColors[productId] ?? 0;
    const color = product.colors[idx] || product.colors[0];

    if (state.usingBackend) {
      try {
        const data = await apiRequest("/api/cart/items", {
          method: "POST",
          body: { productId, colorName: color.name, qty },
        });
        applyServerCart(data);
        renderCart();
        showToast(`Added ${product.name} (${color.name}) to bag`);
      } catch (err) {
        showToast(err.message, true);
      }
      return;
    }

    const existing = state.cart.find(
      (item) => item.productId === productId && item.colorName === color.name
    );
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({
        productId,
        colorName: color.name,
        colorHex: color.hex,
        colorBg: color.bg,
        qty,
      });
    }
    saveLocalState();
    renderCart();
    showToast(`Added ${product.name} (${color.name}) to bag`);
  }

  async function updateCartQty(index, delta) {
    const item = state.cart[index];
    if (!item) return;
    const newQty = item.qty + delta;

    if (state.usingBackend && item.id != null) {
      try {
        const data = await apiRequest(`/api/cart/items/${item.id}`, {
          method: "PATCH",
          body: { qty: newQty },
        });
        applyServerCart(data);
        renderCart();
      } catch (err) {
        showToast(err.message, true);
      }
      return;
    }

    item.qty = newQty;
    if (item.qty <= 0) {
      state.cart.splice(index, 1);
    }
    saveLocalState();
    renderCart();
  }

  async function removeCartItem(index) {
    const item = state.cart[index];
    if (!item) return;

    if (state.usingBackend && item.id != null) {
      try {
        const data = await apiRequest(`/api/cart/items/${item.id}`, {
          method: "DELETE",
        });
        applyServerCart(data);
        renderCart();
      } catch (err) {
        showToast(err.message, true);
      }
      return;
    }

    state.cart.splice(index, 1);
    saveLocalState();
    renderCart();
  }

  async function toggleWishlist(productId) {
    const product = getProduct(productId);
    if (!product) return;

    if (state.usingBackend) {
      try {
        const data = await apiRequest("/api/wishlist/toggle", {
          method: "POST",
          body: { productId },
        });
        state.wishlist = Array.isArray(data.productIds) ? data.productIds : [];
        showToast(
          data.saved
            ? `Saved ${product.name} to wishlist`
            : `Removed ${product.name} from saved items`
        );
        renderProducts();
        renderWishlist();
      } catch (err) {
        showToast(err.message, true);
      }
      return;
    }

    const exists = state.wishlist.indexOf(productId);
    if (exists >= 0) {
      state.wishlist.splice(exists, 1);
      showToast(`Removed ${product.name} from saved items`);
    } else {
      state.wishlist.push(productId);
      showToast(`Saved ${product.name} to wishlist`);
    }
    saveLocalState();
    renderProducts();
    renderWishlist();
  }

  function renderCart() {
    const count = getCartItemCount();
    document.getElementById("cartBadge").textContent = String(count);
    document.getElementById("drawerCartCount").textContent = `(${count})`;

    const itemsEl = document.getElementById("cartItems");
    const footerEl = document.getElementById("cartFooter");
    const { subtotal, discount, shipping, tax, total, promo } = calculateTotals();
    const threshold = calculateTotals().freeShippingThreshold || DEFAULT_FREE_SHIPPING_THRESHOLD;

    const meterText = document.getElementById("shippingText");
    const meterFill = document.getElementById("shippingProgress");
    const pct = Math.min(100, (subtotal / threshold) * 100);
    meterFill.style.width = `${pct}%`;

    if (subtotal === 0) {
      meterText.innerHTML = `Add <strong>${formatMoney(threshold)}</strong> more for free standard shipping`;
    } else if (subtotal >= threshold || (promo && promo.type === "shipping")) {
      meterText.innerHTML = `<strong>You've unlocked free standard shipping!</strong>`;
    } else {
      const remaining = threshold - subtotal;
      meterText.innerHTML = `Add <strong>${formatMoney(remaining)}</strong> more for free standard shipping`;
    }

    if (state.cart.length === 0) {
      itemsEl.innerHTML = `
        <div class="drawer-empty">
          <h3>Your bag is empty</h3>
          <p>Explore our everyday essentials and add your favorites here.</p>
          <button type="button" class="btn btn-secondary btn-sm" id="emptyShopBtn">Start Shopping</button>
        </div>`;
      footerEl.hidden = true;
      const emptyBtn = document.getElementById("emptyShopBtn");
      if (emptyBtn) {
        emptyBtn.addEventListener("click", () => {
          closeAllOverlays();
          document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
        });
      }
      return;
    }

    footerEl.hidden = false;
    itemsEl.innerHTML = state.cart
      .map((item, idx) => {
        const p = getProduct(item.productId);
        const name = item.name || (p ? p.name : item.productId);
        const price = item.price ?? (p ? p.price : 0);
        const artType = item.artType || (p ? p.artType : "tray");
        return `
          <div class="drawer-item">
            <div class="drawer-thumb">
              ${renderProductMedia(item.image || (p && p.image) || `images/${item.productId}.jpg`, name, artType, item.colorHex, item.colorBg)}
            </div>
            <div class="drawer-item-info">
              <div class="drawer-item-top">
                <h4 class="drawer-item-title">${escapeHtml(name)}</h4>
                <span class="drawer-item-price">${formatMoney(price * item.qty)}</span>
              </div>
              <span class="drawer-item-meta">${escapeHtml(item.colorName)} · ${formatMoney(price)} each</span>
              <div class="drawer-item-controls">
                <div class="qty-stepper">
                  <button type="button" data-cart-dec="${idx}" aria-label="Decrease quantity">−</button>
                  <span>${item.qty}</span>
                  <button type="button" data-cart-inc="${idx}" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="text-link-danger" data-cart-remove="${idx}">Remove</button>
              </div>
            </div>
          </div>`;
      })
      .join("");

    const appliedPromoEl = document.getElementById("appliedPromo");
    if (promo) {
      appliedPromoEl.hidden = false;
      document.getElementById("appliedPromoText").textContent = `Applied: ${promo.label}`;
    } else {
      appliedPromoEl.hidden = true;
    }

    document.getElementById("subtotalVal").textContent = formatMoney(subtotal);
    const discountRow = document.getElementById("discountRow");
    if (discount > 0) {
      discountRow.hidden = false;
      document.getElementById("discountVal").textContent = `-${formatMoney(discount)}`;
    } else {
      discountRow.hidden = true;
    }
    document.getElementById("shippingVal").textContent = shipping === 0 ? "Free" : formatMoney(shipping);
    document.getElementById("taxVal").textContent = formatMoney(tax);
    document.getElementById("totalVal").textContent = formatMoney(total);
  }

  function renderWishlist() {
    const badge = document.getElementById("wishlistBadge");
    const count = state.wishlist.length;
    badge.textContent = String(count);
    badge.hidden = count === 0;
    document.getElementById("drawerWishlistCount").textContent = `(${count})`;

    const body = document.getElementById("wishlistItems");
    if (count === 0) {
      body.innerHTML = `
        <div class="drawer-empty">
          <h3>No saved items yet</h3>
          <p>Tap the heart icon on any product to save it for later.</p>
        </div>`;
      return;
    }

    body.innerHTML = state.wishlist
      .map((id) => {
        const p = getProduct(id);
        if (!p) return "";
        const c = p.colors[state.selectedColors[id] ?? 0] || p.colors[0];
        return `
          <div class="drawer-item">
            <div class="drawer-thumb">
              ${renderProductMedia(p.image || `images/${p.id}.jpg`, p.name, p.artType, c.hex, c.bg)}
            </div>
            <div class="drawer-item-info">
              <div class="drawer-item-top">
                <h4 class="drawer-item-title">${escapeHtml(p.name)}</h4>
                <span class="drawer-item-price">${formatMoney(p.price)}</span>
              </div>
              <span class="drawer-item-meta">${escapeHtml(p.category)} · ${escapeHtml(c.name)}</span>
              <div class="drawer-item-controls">
                <button type="button" class="btn btn-primary btn-sm" data-move-to-cart="${escapeHtml(p.id)}">Add to Bag</button>
                <button type="button" class="text-link-danger" data-toggle-wishlist="${escapeHtml(p.id)}">Remove</button>
              </div>
            </div>
          </div>`;
      })
      .join("");
  }

  function openQuickView(productId) {
    const product = getProduct(productId);
    if (!product) return;
    state.activeQuickView = {
      productId,
      colorIndex: state.selectedColors[productId] ?? 0,
      qty: 1,
    };
    renderQuickView();
    closeAllOverlays(false);
    document.getElementById("overlay").hidden = false;
    document.getElementById("quickViewModal").hidden = false;
  }

  function renderQuickView() {
    if (!state.activeQuickView) return;
    const { productId, colorIndex, qty } = state.activeQuickView;
    const product = getProduct(productId);
    if (!product) return;
    const activeColor = product.colors[colorIndex] || product.colors[0];
    const saved = state.wishlist.includes(productId);
    const hasStock = typeof product.stock === "number";
    const outOfStock = hasStock && product.stock <= 0;

    document.getElementById("quickViewContent").innerHTML = `
      <div class="qv-media">
        ${renderProductMedia(product.image || `images/${product.id}.jpg`, `${product.name} — ${activeColor.name}`, product.artType, activeColor.hex, activeColor.bg)}
      </div>
      <div class="qv-details">
        <span class="eyebrow">${escapeHtml(product.category)}</span>
        <h2 id="qvTitle">${escapeHtml(product.name)}</h2>
        <div class="rating"><span class="rating-star">★</span>${product.rating.toFixed(1)} <span>(${product.reviews} reviews)</span></div>
        <div class="qv-price-row">
          <span class="price">${formatMoney(product.price)}</span>
          ${product.compareAt ? `<span class="compare-price">${formatMoney(product.compareAt)}</span>` : ""}
        </div>
        <p class="qv-desc">${escapeHtml(product.description)}</p>

        <span class="qv-option-label">Finish: ${escapeHtml(activeColor.name)}${hasStock ? ` · ${outOfStock ? "Out of stock" : `${product.stock} in stock`}` : ""}</span>
        <div class="qv-swatches">
          ${product.colors
            .map(
              (c, idx) => `
              <button
                type="button"
                class="swatch${idx === colorIndex ? " active" : ""}"
                style="background:${c.hex}"
                data-qv-color="${idx}"
                title="${escapeHtml(c.name)}"
                aria-label="Choose ${escapeHtml(c.name)}"
              ></button>`
            )
            .join("")}
        </div>

        <div class="qv-actions">
          <div class="qty-stepper">
            <button type="button" data-qv-dec aria-label="Decrease quantity">−</button>
            <span>${qty}</span>
            <button type="button" data-qv-inc aria-label="Increase quantity">+</button>
          </div>
          <button type="button" class="btn btn-primary" style="flex:1" data-qv-add ${outOfStock ? "disabled" : ""}>
            ${outOfStock ? "Out of Stock" : `Add to Bag · ${formatMoney(product.price * qty)}`}
          </button>
          <button type="button" class="icon-btn" style="border-color:var(--border)" data-qv-wish aria-label="Save to wishlist">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="${saved ? "var(--accent)" : "none"}" stroke="${saved ? "var(--accent)" : "currentColor"}" stroke-width="1.9">
              <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
            </svg>
          </button>
        </div>

        <ul class="qv-specs">
          ${product.specs.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}
        </ul>
      </div>
    `;
  }

  function openCheckout() {
    if (state.cart.length === 0) return;
    const { subtotal, discount, shipping, tax, total } = calculateTotals();

    document.getElementById("checkoutFormView").hidden = false;
    document.getElementById("orderSuccessView").hidden = true;

    document.getElementById("checkoutSummaryItems").innerHTML = state.cart
      .map((item) => {
        const p = getProduct(item.productId);
        const name = item.name || (p ? p.name : item.productId);
        const price = item.price ?? (p ? p.price : 0);
        return `
          <div class="summary-item">
            <div>
              <strong>${escapeHtml(name)}</strong>
              <small>${escapeHtml(item.colorName)} × ${item.qty}</small>
            </div>
            <span>${formatMoney(price * item.qty)}</span>
          </div>`;
      })
      .join("");

    document.getElementById("checkoutSummaryTotals").innerHTML = `
      <div><dt>Subtotal</dt><dd>${formatMoney(subtotal)}</dd></div>
      ${discount > 0 ? `<div><dt>Discount</dt><dd class="discount-val">-${formatMoney(discount)}</dd></div>` : ""}
      <div><dt>Shipping</dt><dd>${shipping === 0 ? "Free" : formatMoney(shipping)}</dd></div>
      <div><dt>Tax (8%)</dt><dd>${formatMoney(tax)}</dd></div>
      <div class="total-row"><dt>Total</dt><dd>${formatMoney(total)}</dd></div>
    `;

    document.getElementById("placeOrderBtn").textContent = `Place Demo Order · ${formatMoney(total)}`;
    if (state.user) {
      const form = document.getElementById("checkoutForm");
      if (form.elements.fullName && !form.elements.fullName.value) {
        form.elements.fullName.value = state.user.name || "";
      }
      if (form.elements.email && !form.elements.email.value) {
        form.elements.email.value = state.user.email || "";
      }
    }

    closeAllOverlays(false);
    document.getElementById("overlay").hidden = false;
    document.getElementById("checkoutModal").hidden = false;
  }

  function openDrawer(id) {
    closeAllOverlays(false);
    document.getElementById("overlay").hidden = false;
    const drawer = document.getElementById(id);
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
  }

  function updateAccountIcon() {
    const btn = document.getElementById("accountToggle");
    if (!btn) return;
    btn.classList.toggle("signed-in", Boolean(state.user));
    btn.title = state.user ? `Signed in as ${state.user.name}` : "Account";
  }

  function setAuthTab(mode) {
    const isLogin = mode === "login";
    document.getElementById("authTabLogin").classList.toggle("active", isLogin);
    document.getElementById("authTabLogin").setAttribute("aria-selected", String(isLogin));
    document.getElementById("authTabRegister").classList.toggle("active", !isLogin);
    document.getElementById("authTabRegister").setAttribute("aria-selected", String(!isLogin));
    document.getElementById("loginForm").hidden = !isLogin;
    document.getElementById("registerForm").hidden = isLogin;
    document.getElementById("accountTitle").textContent = isLogin ? "Sign in" : "Create account";
  }

  async function renderAccountModal() {
    const authView = document.getElementById("accountAuthView");
    const profileView = document.getElementById("accountProfileView");
    updateAccountIcon();

    if (!state.user) {
      authView.hidden = false;
      profileView.hidden = true;
      return;
    }

    authView.hidden = true;
    profileView.hidden = false;
    document.getElementById("accountRoleBadge").textContent =
      state.user.role === "admin" ? "Admin" : "Customer";
    document.getElementById("accountUserName").textContent = state.user.name;
    document.getElementById("accountUserEmail").textContent = state.user.email;

    const listEl = document.getElementById("accountOrdersList");
    if (!state.usingBackend) {
      listEl.innerHTML = `<p class="account-email">Start server.py or connect Render to view saved order history.</p>`;
      return;
    }
    listEl.innerHTML = `<p class="account-email">Loading orders...</p>`;
    try {
      const data = await apiRequest("/api/orders");
      const orders = Array.isArray(data.orders) ? data.orders : [];
      if (orders.length === 0) {
        listEl.innerHTML = `<p class="account-email">No orders placed yet.</p>`;
        return;
      }
      listEl.innerHTML = orders
        .map(
          (o) => `
          <div class="account-order-row">
            <div>
              <strong>#${escapeHtml(o.orderNumber)}</strong>
              <small>${o.itemCount} ${o.itemCount === 1 ? "item" : "items"} · ${escapeHtml(o.status)}</small>
            </div>
            <strong>${formatMoney(o.total)}</strong>
          </div>`
        )
        .join("");
    } catch (err) {
      listEl.innerHTML = `<p class="account-email">${escapeHtml(err.message)}</p>`;
    }
  }

  function openAccount() {
    closeAllOverlays(false);
    document.getElementById("overlay").hidden = false;
    document.getElementById("accountModal").hidden = false;
    renderAccountModal();
  }

  function closeAllOverlays(hideOverlay = true) {
    document.getElementById("cartDrawer").classList.remove("open");
    document.getElementById("cartDrawer").setAttribute("aria-hidden", "true");
    document.getElementById("wishlistDrawer").classList.remove("open");
    document.getElementById("wishlistDrawer").setAttribute("aria-hidden", "true");
    document.getElementById("quickViewModal").hidden = true;
    document.getElementById("checkoutModal").hidden = true;
    document.getElementById("accountModal").hidden = true;
    if (hideOverlay) {
      document.getElementById("overlay").hidden = true;
    }
  }

  function bindEvents() {
    document.getElementById("accountToggle").addEventListener("click", openAccount);
    document.getElementById("closeAccountBtn").addEventListener("click", () => closeAllOverlays());
    document.getElementById("authTabLogin").addEventListener("click", () => setAuthTab("login"));
    document.getElementById("authTabRegister").addEventListener("click", () => setAuthTab("register"));

    document.getElementById("loginForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!state.usingBackend) {
        showToast("Accounts require the backend server (run server.py or connect Render).", true);
        return;
      }
      const data = new FormData(e.target);
      try {
        const res = await apiRequest("/api/auth/login", {
          method: "POST",
          body: {
            email: String(data.get("email") || ""),
            password: String(data.get("password") || ""),
          },
        });
        setAuthToken(res.token);
        state.user = res.user;
        e.target.reset();
        renderAccountModal();
        showToast(`Welcome back, ${res.user.name}!`);
      } catch (err) {
        showToast(err.message, true);
      }
    });

    document.getElementById("registerForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      if (!state.usingBackend) {
        showToast("Accounts require the backend server (run server.py or connect Render).", true);
        return;
      }
      const data = new FormData(e.target);
      try {
        const res = await apiRequest("/api/auth/register", {
          method: "POST",
          body: {
            name: String(data.get("name") || ""),
            email: String(data.get("email") || ""),
            password: String(data.get("password") || ""),
          },
        });
        setAuthToken(res.token);
        state.user = res.user;
        e.target.reset();
        renderAccountModal();
        showToast(`Account created — welcome, ${res.user.name}!`);
      } catch (err) {
        showToast(err.message, true);
      }
    });

    document.getElementById("logoutBtn").addEventListener("click", async () => {
      if (state.usingBackend) {
        await apiRequest("/api/auth/logout", { method: "POST" }).catch(() => {});
      }
      setAuthToken("");
      state.user = null;
      renderAccountModal();
      showToast("Signed out.");
    });

    document.getElementById("cartToggle").addEventListener("click", () => openDrawer("cartDrawer"));
    document.getElementById("wishlistToggle").addEventListener("click", () => openDrawer("wishlistDrawer"));
    document.getElementById("closeCartBtn").addEventListener("click", () => closeAllOverlays());
    document.getElementById("closeWishlistBtn").addEventListener("click", () => closeAllOverlays());
    document.getElementById("closeQuickViewBtn").addEventListener("click", () => closeAllOverlays());
    document.getElementById("closeCheckoutBtn").addEventListener("click", () => closeAllOverlays());
    document.getElementById("overlay").addEventListener("click", () => closeAllOverlays());

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeAllOverlays();
    });

    document.getElementById("searchInput").addEventListener("input", (e) => {
      state.search = e.target.value;
      renderProducts();
    });

    document.getElementById("sortSelect").addEventListener("change", (e) => {
      state.sort = e.target.value;
      renderProducts();
    });

    document.getElementById("resetFiltersBtn").addEventListener("click", () => {
      state.category = "All";
      state.search = "";
      state.sort = "featured";
      document.getElementById("searchInput").value = "";
      document.getElementById("sortSelect").value = "featured";
      renderCategoryPills();
      renderProducts();
    });

    document.getElementById("heroBestsellersBtn").addEventListener("click", () => {
      state.category = "All";
      state.sort = "rating-desc";
      document.getElementById("sortSelect").value = "rating-desc";
      renderCategoryPills();
      renderProducts();
      document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
    });

    document.getElementById("categoryPills").addEventListener("click", (e) => {
      const btn = e.target.closest("[data-category]");
      if (!btn) return;
      state.category = btn.dataset.category;
      renderCategoryPills();
      renderProducts();
    });

    document.querySelectorAll("[data-category-jump]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.category = btn.dataset.categoryJump;
        renderCategoryPills();
        renderProducts();
        document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
      });
    });

    document.querySelectorAll("[data-footer-cat]").forEach((link) => {
      link.addEventListener("click", () => {
        state.category = link.dataset.footerCat;
        renderCategoryPills();
        renderProducts();
      });
    });

    document.addEventListener("click", (e) => {
      const quickAdd = e.target.closest("[data-quick-add]");
      if (quickAdd && !quickAdd.disabled) {
        addToCart(quickAdd.dataset.quickAdd);
        return;
      }

      const wishlistBtn = e.target.closest("[data-toggle-wishlist]");
      if (wishlistBtn) {
        toggleWishlist(wishlistBtn.dataset.toggleWishlist);
        return;
      }

      const swatchBtn = e.target.closest("[data-select-color]");
      if (swatchBtn) {
        const [productId, idxStr] = swatchBtn.dataset.selectColor.split(":");
        state.selectedColors[productId] = Number(idxStr);
        renderProducts();
        return;
      }

      const qvTrigger = e.target.closest("[data-quick-view]");
      if (qvTrigger) {
        openQuickView(qvTrigger.dataset.quickView);
        return;
      }

      const moveBtn = e.target.closest("[data-move-to-cart]");
      if (moveBtn) {
        addToCart(moveBtn.dataset.moveToCart).then(() => openDrawer("cartDrawer"));
        return;
      }

      const decCart = e.target.closest("[data-cart-dec]");
      if (decCart) {
        updateCartQty(Number(decCart.dataset.cartDec), -1);
        return;
      }

      const incCart = e.target.closest("[data-cart-inc]");
      if (incCart) {
        updateCartQty(Number(incCart.dataset.cartInc), 1);
        return;
      }

      const remCart = e.target.closest("[data-cart-remove]");
      if (remCart) {
        removeCartItem(Number(remCart.dataset.cartRemove));
        return;
      }

      if (state.activeQuickView) {
        const qvColor = e.target.closest("[data-qv-color]");
        if (qvColor) {
          state.activeQuickView.colorIndex = Number(qvColor.dataset.qvColor);
          renderQuickView();
          return;
        }
        if (e.target.closest("[data-qv-dec]")) {
          state.activeQuickView.qty = Math.max(1, state.activeQuickView.qty - 1);
          renderQuickView();
          return;
        }
        if (e.target.closest("[data-qv-inc]")) {
          const p = getProduct(state.activeQuickView.productId);
          const maxQty = p && typeof p.stock === "number" ? Math.max(1, p.stock) : 99;
          state.activeQuickView.qty = Math.min(maxQty, state.activeQuickView.qty + 1);
          renderQuickView();
          return;
        }
        if (e.target.closest("[data-qv-add]")) {
          const addBtn = e.target.closest("[data-qv-add]");
          if (addBtn.disabled) return;
          const { productId, colorIndex, qty } = state.activeQuickView;
          state.selectedColors[productId] = colorIndex;
          addToCart(productId, colorIndex, qty).then(() => {
            renderProducts();
            openDrawer("cartDrawer");
          });
          return;
        }
        if (e.target.closest("[data-qv-wish]")) {
          toggleWishlist(state.activeQuickView.productId).then(() => renderQuickView());
          return;
        }
      }
    });

    // Promo codes
    document.getElementById("promoForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("promoInput");
      const code = input.value.trim().toUpperCase();
      if (!code) return;

      if (state.usingBackend) {
        try {
          const data = await apiRequest("/api/cart/promo", {
            method: "POST",
            body: { code },
          });
          applyServerCart(data);
          input.value = "";
          renderCart();
          showToast(`Promo code ${code} applied!`);
        } catch (err) {
          showToast(err.message, true);
        }
        return;
      }

      if (!FALLBACK_PROMO_CODES[code]) {
        showToast("Invalid promo code. Try WELCOME10 or FREESHIP.", true);
        return;
      }
      state.promoCode = code;
      input.value = "";
      saveLocalState();
      renderCart();
      showToast(`Promo code ${code} applied!`);
    });

    document.getElementById("removePromoBtn").addEventListener("click", async () => {
      if (state.usingBackend) {
        try {
          const data = await apiRequest("/api/cart/promo", { method: "DELETE" });
          applyServerCart(data);
          renderCart();
          showToast("Promo code removed");
        } catch (err) {
          showToast(err.message, true);
        }
        return;
      }
      state.promoCode = null;
      saveLocalState();
      renderCart();
      showToast("Promo code removed");
    });

    // Checkout
    document.getElementById("checkoutBtn").addEventListener("click", openCheckout);

    document.querySelectorAll('input[name="payment"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        document.getElementById("cardFields").hidden = radio.value !== "card" || !radio.checked;
      });
    });

    document.getElementById("checkoutForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const form = e.target;
      const data = new FormData(form);
      const submitBtn = document.getElementById("placeOrderBtn");
      submitBtn.disabled = true;

      if (state.usingBackend) {
        try {
          const payload = {
            fullName: String(data.get("fullName") || ""),
            email: String(data.get("email") || ""),
            address: String(data.get("address") || ""),
            city: String(data.get("city") || ""),
            state: String(data.get("state") || ""),
            zip: String(data.get("zip") || ""),
            payment: String(data.get("payment") || "card"),
            cardNumber: String(data.get("cardNumber") || ""),
          };
          const { order } = await apiRequest("/api/orders", {
            method: "POST",
            body: payload,
          });
          document.getElementById("confirmedOrderId").textContent = `#${order.orderNumber}`;
          document.getElementById("confirmedEmail").textContent = order.email;
          document.getElementById("confirmedDetails").innerHTML = `
            <div><strong>Recipient:</strong> ${escapeHtml(order.fullName)}</div>
            <div><strong>Ship to:</strong> ${escapeHtml(order.address)}, ${escapeHtml(order.city)}, ${escapeHtml(order.state)} ${escapeHtml(order.zip)}</div>
            <div><strong>Payment:</strong> ${escapeHtml(order.paymentMethod.toUpperCase())}${order.cardLast4 ? ` (•••• ${escapeHtml(order.cardLast4)})` : ""}</div>
            <div><strong>Items:</strong> ${order.itemCount} ${order.itemCount === 1 ? "item" : "items"}</div>
            <div><strong>Total:</strong> ${formatMoney(order.total)}</div>
          `;

          const freshCart = await apiRequest("/api/cart");
          applyServerCart(freshCart);
          await refreshProducts();
          renderProducts();
          renderCart();
          form.reset();
          document.getElementById("cardFields").hidden = false;
          document.getElementById("checkoutFormView").hidden = true;
          document.getElementById("orderSuccessView").hidden = false;
        } catch (err) {
          showToast(err.message, true);
        } finally {
          submitBtn.disabled = false;
        }
        return;
      }

      const totals = calculateTotals();
      const orderNum = `KVA-${Math.floor(10000 + Math.random() * 89999)}`;
      const itemCount = getCartItemCount();

      document.getElementById("confirmedOrderId").textContent = `#${orderNum}`;
      document.getElementById("confirmedEmail").textContent = String(data.get("email") || "");
      document.getElementById("confirmedDetails").innerHTML = `
        <div><strong>Recipient:</strong> ${escapeHtml(String(data.get("fullName") || ""))}</div>
        <div><strong>Ship to:</strong> ${escapeHtml(String(data.get("address") || ""))}, ${escapeHtml(String(data.get("city") || ""))}, ${escapeHtml(String(data.get("state") || ""))} ${escapeHtml(String(data.get("zip") || ""))}</div>
        <div><strong>Items:</strong> ${itemCount} ${itemCount === 1 ? "item" : "items"}</div>
        <div><strong>Total (demo):</strong> ${formatMoney(totals.total)}</div>
      `;

      state.cart = [];
      state.promoCode = null;
      saveLocalState();
      renderCart();
      form.reset();
      document.getElementById("cardFields").hidden = false;
      document.getElementById("checkoutFormView").hidden = true;
      document.getElementById("orderSuccessView").hidden = false;
      submitBtn.disabled = false;
    });

    document.getElementById("continueShoppingBtn").addEventListener("click", () => {
      closeAllOverlays();
      document.getElementById("shop").scrollIntoView({ behavior: "smooth" });
    });

    // Newsletter
    document.getElementById("newsletterForm").addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = document.getElementById("newsletterEmail");
      const email = input.value.trim();
      if (!email) return;

      if (state.usingBackend) {
        try {
          const data = await apiRequest("/api/newsletter", {
            method: "POST",
            body: { email },
          });
          input.value = "";
          if (data.cart) {
            applyServerCart(data.cart);
            renderCart();
          }
          showToast(
            data.alreadySubscribed
              ? "You're already subscribed! WELCOME10 is ready for your bag."
              : "Subscribed! Code WELCOME10 (10% off) is ready in your bag."
          );
        } catch (err) {
          showToast(err.message, true);
        }
        return;
      }

      input.value = "";
      if (!state.promoCode) {
        state.promoCode = "WELCOME10";
        saveLocalState();
        renderCart();
      }
      showToast("Subscribed! Code WELCOME10 (10% off) is ready in your bag.");
    });
  }

  async function init() {
    document.getElementById("heroArtwork").innerHTML = renderProductMedia(
      "images/lamp-01.jpg",
      "Brushed Steel Desk Lamp",
      "lamp",
      "#262626",
      "#e6dfd4",
      true
    );
    await initData();
    renderCategoryPills();
    renderProducts();
    renderCart();
    renderWishlist();
    updateAccountIcon();
    bindEvents();
  }

  init();
})();

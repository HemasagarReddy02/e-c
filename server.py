#!/usr/bin/env python3
"""
KOVA E-Commerce Backend Server
Zero-dependency Python 3.12 HTTP API + SQLite persistence + static file server.

Run:
    python server.py
Open:
    http://127.0.0.1:8000
"""

from __future__ import annotations

import hashlib
import hmac
import json
import mimetypes
import os
import re
import secrets
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timedelta, timezone
from http import cookies
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any, Iterator
from urllib.parse import parse_qs, unquote, urlparse

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
DB_PATH = Path(os.environ.get("DB_PATH", str(DATA_DIR / "kova.db"))).expanduser()

DEFAULT_CORS_ORIGINS = (
    "https://hemasagarreddy02.github.io,"
    "https://kova-everyday-essentials.netlify.app,"
    "http://127.0.0.1:8000,"
    "http://localhost:8000"
)
CORS_ORIGINS = [
    origin.strip().rstrip("/")
    for origin in os.environ.get("CORS_ORIGINS", DEFAULT_CORS_ORIGINS).split(",")
    if origin.strip()
]

FREE_SHIPPING_THRESHOLD = 6000.0
STANDARD_SHIPPING_FEE = 499.0
TAX_RATE = 0.08
SESSION_COOKIE_NAME = "kova_sid"
AUTH_COOKIE_NAME = "kova_auth"
TOKEN_TTL_DAYS = 7
PBKDF2_ITERATIONS = 120_000

# Explicit allowlist of static files served from BASE_DIR
STATIC_ALLOWLIST = {
    "/": "index.html",
    "/index.html": "index.html",
    "/styles.css": "styles.css",
    "/app.js": "app.js",
}
SAFE_IMAGE_RE = re.compile(r"^/images/([a-z0-9-]+\.jpg)$")

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
SAFE_SESSION_RE = re.compile(r"^[A-Za-z0-9_-]{16,128}$")

SEED_PROMOS = [
    ("WELCOME10", "percent", 0.10, "WELCOME10 (10% off)", 1),
    ("SAVE15", "percent", 0.15, "SAVE15 (15% off)", 1),
    ("FREESHIP", "shipping", 0.0, "FREESHIP (Free shipping)", 1),
]

SEED_PRODUCTS = [
    {
        "id": "lamp-01",
        "name": "Brushed Steel Desk Lamp",
        "category": "Workspace",
        "price": 7499.0,
        "compare_at": 9399.0,
        "rating": 4.9,
        "reviews": 128,
        "badge": "Bestseller",
        "badge_type": "default",
        "featured": 1,
        "stock": 24,
        "description": (
            "Architectural dome desk lamp with warm-dimming LED bulb, weighted base, "
            "and braided fabric cord for calm, glare-free focus."
        ),
        "specs": [
            "Powder-coated steel shade & stem",
            "2700K–4000K touch dimmer built in",
            "Height: 42 cm · Cord length: 1.8 m",
            "2-year craftsmanship warranty",
        ],
        "colors": [
            {"name": "Brushed Silver", "hex": "#9ca3af", "bg": "#e8e4dc"},
            {"name": "Matte Charcoal", "hex": "#262626", "bg": "#e4e0d8"},
            {"name": "Warm Terracotta", "hex": "#c26238", "bg": "#efe5dc"},
        ],
        "art_type": "lamp",
    },
    {
        "id": "mug-02",
        "name": "Ceramic Pour-Over Mug",
        "category": "Home",
        "price": 2349.0,
        "compare_at": None,
        "rating": 4.8,
        "reviews": 94,
        "badge": "New",
        "badge_type": "new",
        "featured": 2,
        "stock": 40,
        "description": (
            "Wheel-thrown stoneware mug finished in a speckled satin glaze with an "
            "ergonomic curved handle that stays cool to the touch."
        ),
        "specs": [
            "340 ml (11.5 oz) capacity",
            "Lead-free speckled stoneware",
            "Dishwasher & microwave safe",
            "Small-batch kiln fired",
        ],
        "colors": [
            {"name": "Oatmeal", "hex": "#e5dfd3", "bg": "#ece7de"},
            {"name": "Clay", "hex": "#b86b4b", "bg": "#f0e5dc"},
            {"name": "Slate", "hex": "#4b5563", "bg": "#e3e5e8"},
        ],
        "art_type": "mug",
    },
    {
        "id": "bottle-03",
        "name": "Insulated Steel Bottle",
        "category": "Drinkware",
        "price": 2999.0,
        "compare_at": None,
        "rating": 4.9,
        "reviews": 215,
        "badge": "Bestseller",
        "badge_type": "default",
        "featured": 3,
        "stock": 55,
        "description": (
            "Triple-wall vacuum insulated bottle keeps drinks icy cold for 24 hours "
            "or hot for 12, topped with a leakproof stainless loop cap."
        ),
        "specs": [
            "600 ml (20 oz) food-grade 18/8 steel",
            "Zero-condensation matte powder coat",
            "BPA-free silicone seal",
            "Fits standard cup holders",
        ],
        "colors": [
            {"name": "Obsidian", "hex": "#1f2022", "bg": "#e3e3e1"},
            {"name": "Sage", "hex": "#4e6b58", "bg": "#e4ebe6"},
            {"name": "Sand", "hex": "#cbbda8", "bg": "#eee8de"},
        ],
        "art_type": "bottle",
    },
    {
        "id": "tote-04",
        "name": "Heavyweight Canvas Tote",
        "category": "Bags",
        "price": 3999.0,
        "compare_at": 5199.0,
        "rating": 4.7,
        "reviews": 82,
        "badge": "Sale",
        "badge_type": "sale",
        "featured": 4,
        "stock": 30,
        "description": (
            "Structured 18 oz organic cotton canvas carryall with a padded 16-inch "
            "laptop sleeve, water-resistant base, and magnetic snap closure."
        ),
        "specs": [
            "18 oz GOTS organic cotton canvas",
            "Padded laptop divider & key tether",
            "Reinforced webbing straps",
            "40 × 35 × 13 cm (18 L volume)",
        ],
        "colors": [
            {"name": "Natural Ecru", "hex": "#e6decb", "bg": "#eee9df"},
            {"name": "Ink Black", "hex": "#232325", "bg": "#e5e3df"},
            {"name": "Rust", "hex": "#a85232", "bg": "#efe4dc"},
        ],
        "art_type": "tote",
    },
    {
        "id": "speaker-05",
        "name": "Tactile Wireless Speaker",
        "category": "Tech",
        "price": 10799.0,
        "compare_at": None,
        "rating": 4.9,
        "reviews": 67,
        "badge": "New",
        "badge_type": "new",
        "featured": 5,
        "stock": 18,
        "description": (
            "Rich 360° acoustic sound wrapped in woven acoustic fabric and anodized "
            "aluminum with a weighted rotary volume dial."
        ),
        "specs": [
            "18-hour battery life · USB-C fast charge",
            "Bluetooth 5.3 + 3.5 mm AUX input",
            "IPX4 splash resistant for patio use",
            "Stereo pairing with a second unit",
        ],
        "colors": [
            {"name": "Warm Stone", "hex": "#c7c0b4", "bg": "#eae6df"},
            {"name": "Graphite", "hex": "#2f3136", "bg": "#e4e5e7"},
            {"name": "Forest", "hex": "#385947", "bg": "#e3eae5"},
        ],
        "art_type": "speaker",
    },
    {
        "id": "beanie-06",
        "name": "Merino Wool Knit Beanie",
        "category": "Apparel",
        "price": 2849.0,
        "compare_at": None,
        "rating": 4.8,
        "reviews": 109,
        "badge": None,
        "badge_type": None,
        "featured": 6,
        "stock": 48,
        "description": (
            "Soft, breathable ribbed fisherman beanie spun from extra-fine non-itch "
            "merino wool for lightweight everyday warmth."
        ),
        "specs": [
            "100% RWS-certified extra-fine merino",
            "Naturally odor-resistant & breathable",
            "One size fits most (adjustable cuff)",
            "Cold hand wash, dry flat",
        ],
        "colors": [
            {"name": "Caramel", "hex": "#b57442", "bg": "#efe5db"},
            {"name": "Charcoal", "hex": "#3a3a3d", "bg": "#e5e4e2"},
            {"name": "Pine", "hex": "#2e4d3b", "bg": "#e3eae5"},
        ],
        "art_type": "beanie",
    },
    {
        "id": "kettle-07",
        "name": "Gooseneck Stovetop Kettle",
        "category": "Drinkware",
        "price": 5699.0,
        "compare_at": 6999.0,
        "rating": 4.9,
        "reviews": 73,
        "badge": "Sale",
        "badge_type": "sale",
        "featured": 7,
        "stock": 20,
        "description": (
            "Precision pour-over kettle engineered with a counterbalanced walnut "
            "handle and tapered spout for effortless bloom control."
        ),
        "specs": [
            "900 ml brushed stainless interior",
            "Works on induction, gas & electric",
            "Oiled walnut handle & lid knob",
            "Built-in steam vent lid",
        ],
        "colors": [
            {"name": "Matte Black", "hex": "#1f1f21", "bg": "#e5e3df"},
            {"name": "Cream", "hex": "#e8e2d5", "bg": "#eeeae2"},
        ],
        "art_type": "kettle",
    },
    {
        "id": "tray-08",
        "name": "Walnut Desk Organizer Tray",
        "category": "Workspace",
        "price": 3499.0,
        "compare_at": None,
        "rating": 4.8,
        "reviews": 61,
        "badge": None,
        "badge_type": None,
        "featured": 8,
        "stock": 35,
        "description": (
            "CNC-milled solid American walnut catchall with cork-lined compartments "
            "sized for pens, earbuds, keys, and daily watches."
        ),
        "specs": [
            "Solid FSC American walnut wood",
            "Hand-rubbed plant-oil satin finish",
            "Natural cork base protects desks",
            "28 × 14 × 2.4 cm",
        ],
        "colors": [
            {"name": "Walnut", "hex": "#6e4c36", "bg": "#ede6df"},
            {"name": "Natural Oak", "hex": "#c3a378", "bg": "#f0eae0"},
        ],
        "art_type": "tray",
    },
    {
        "id": "throw-09",
        "name": "Woven Linen Throw Blanket",
        "category": "Home",
        "price": 4999.0,
        "compare_at": 6299.0,
        "rating": 4.9,
        "reviews": 88,
        "badge": "Bestseller",
        "badge_type": "default",
        "featured": 9,
        "stock": 22,
        "description": (
            "Stone-washed European flax linen throw with soft crinkled texture and "
            "delicate hand-knotted fringe for year-round comfort."
        ),
        "specs": [
            "100% OEKO-TEX certified European linen",
            "140 × 200 cm generous sofa drape",
            "Pre-washed for breathable softness",
            "Machine washable, gets softer with age",
        ],
        "colors": [
            {"name": "Oatmeal Sand", "hex": "#d9cfc0", "bg": "#ece7de"},
            {"name": "Warm Clay", "hex": "#b77c60", "bg": "#efe5dc"},
            {"name": "Pebble Gray", "hex": "#8c8b86", "bg": "#e6e5e2"},
        ],
        "art_type": "throw",
    },
    {
        "id": "notebook-10",
        "name": "Hardcover Dotted Notebook Set",
        "category": "Workspace",
        "price": 1499.0,
        "compare_at": None,
        "rating": 4.8,
        "reviews": 114,
        "badge": "New",
        "badge_type": "new",
        "featured": 10,
        "stock": 60,
        "description": (
            "Pair of lay-flat linen-bound A5 dotted notebooks printed on fountain-pen "
            "friendly 120 gsm ivory paper with ribbon bookmarks."
        ),
        "specs": [
            "Set of 2 A5 hardcover notebooks (160 pages each)",
            "120 gsm acid-free bleed-resistant paper",
            "5 mm subtle dot grid & rear pocket",
            "Elastic closure & woven ribbon marker",
        ],
        "colors": [
            {"name": "Stone & Olive", "hex": "#6c7258", "bg": "#ede6df"},
            {"name": "Charcoal & Sand", "hex": "#3d3f42", "bg": "#e6e4e0"},
        ],
        "art_type": "notebook",
    },
    {
        "id": "wallet-11",
        "name": "Minimalist Leather Card Wallet",
        "category": "Bags",
        "price": 2499.0,
        "compare_at": None,
        "rating": 4.9,
        "reviews": 97,
        "badge": None,
        "badge_type": None,
        "featured": 11,
        "stock": 42,
        "description": (
            "Slim full-grain vegetable-tanned bifold card wallet with RFID lining, "
            "tonal saddle stitching, and space for up to 8 cards plus folded notes."
        ),
        "specs": [
            "Full-grain vegetable-tanned leather",
            "Holds 6–8 cards & flat currency",
            "Integrated RFID protection",
            "10 × 7.5 × 0.8 cm pocket profile",
        ],
        "colors": [
            {"name": "Cognac", "hex": "#9b5e35", "bg": "#eee8de"},
            {"name": "Espresso", "hex": "#3d2920", "bg": "#e8e3de"},
            {"name": "Obsidian", "hex": "#222224", "bg": "#e4e4e2"},
        ],
        "art_type": "wallet",
    },
    {
        "id": "headphones-12",
        "name": "Wireless Over-Ear Headphones",
        "category": "Tech",
        "price": 14999.0,
        "compare_at": 17999.0,
        "rating": 4.9,
        "reviews": 143,
        "badge": "Sale",
        "badge_type": "sale",
        "featured": 12,
        "stock": 15,
        "description": (
            "Studio-tuned active noise-canceling headphones with anodized aluminum "
            "yokes, plush memory-foam ear cushions, and 40-hour battery life."
        ),
        "specs": [
            "Hybrid ANC + transparency mode",
            "40-hour playback · USB-C fast charge",
            "Bluetooth 5.4 multipoint pairing",
            "Includes hard travel case & AUX cable",
        ],
        "colors": [
            {"name": "Matte Charcoal", "hex": "#2c2e33", "bg": "#e4e5e7"},
            {"name": "Warm Silver", "hex": "#b7b5ae", "bg": "#eceae6"},
        ],
        "art_type": "headphones",
    },
]


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${digest.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algo, iter_str, salt_hex, hash_hex = stored.split("$", 3)
        if algo != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(hash_hex)
    except ValueError:
        return False
    actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    return hmac.compare_digest(actual, expected)


def hash_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


@contextmanager
def get_db() -> Iterator[sqlite3.Connection]:
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=10.0)
    conn.row_factory = sqlite3.Row
    try:
        conn.execute("PRAGMA foreign_keys = ON")
        conn.execute("PRAGMA busy_timeout = 5000")
        conn.execute("PRAGMA journal_mode = WAL")
        yield conn
    finally:
        conn.close()


def init_db() -> None:
    with get_db() as conn:
        conn.executescript(
            """
            CREATE TABLE IF NOT EXISTS products (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                price REAL NOT NULL,
                compare_at REAL,
                rating REAL NOT NULL,
                reviews INTEGER NOT NULL,
                badge TEXT,
                badge_type TEXT,
                featured INTEGER NOT NULL DEFAULT 99,
                stock INTEGER NOT NULL DEFAULT 0,
                description TEXT NOT NULL,
                specs_json TEXT NOT NULL,
                colors_json TEXT NOT NULL,
                art_type TEXT NOT NULL,
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS promo_codes (
                code TEXT PRIMARY KEY,
                type TEXT NOT NULL CHECK (type IN ('percent', 'shipping')),
                value REAL NOT NULL,
                label TEXT NOT NULL,
                active INTEGER NOT NULL DEFAULT 1,
                usage_count INTEGER NOT NULL DEFAULT 0
            );

            CREATE TABLE IF NOT EXISTS carts (
                session_id TEXT PRIMARY KEY,
                promo_code TEXT REFERENCES promo_codes(code) ON DELETE SET NULL,
                updated_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS cart_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                session_id TEXT NOT NULL REFERENCES carts(session_id) ON DELETE CASCADE,
                product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
                color_name TEXT NOT NULL,
                color_hex TEXT NOT NULL,
                color_bg TEXT NOT NULL,
                qty INTEGER NOT NULL CHECK (qty > 0),
                UNIQUE(session_id, product_id, color_name)
            );

            CREATE TABLE IF NOT EXISTS wishlists (
                session_id TEXT NOT NULL,
                product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
                created_at TEXT NOT NULL,
                PRIMARY KEY (session_id, product_id)
            );

            CREATE TABLE IF NOT EXISTS orders (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_number TEXT UNIQUE NOT NULL,
                session_id TEXT NOT NULL,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL,
                address TEXT NOT NULL,
                city TEXT NOT NULL,
                state TEXT NOT NULL,
                zip TEXT NOT NULL,
                payment_method TEXT NOT NULL CHECK (payment_method IN ('card', 'upi', 'cod')),
                card_last4 TEXT,
                promo_code TEXT,
                subtotal REAL NOT NULL,
                discount REAL NOT NULL,
                shipping REAL NOT NULL,
                tax REAL NOT NULL,
                total REAL NOT NULL,
                item_count INTEGER NOT NULL,
                status TEXT NOT NULL DEFAULT 'confirmed',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS order_items (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
                product_id TEXT NOT NULL,
                product_name TEXT NOT NULL,
                color_name TEXT NOT NULL,
                unit_price REAL NOT NULL,
                qty INTEGER NOT NULL,
                line_total REAL NOT NULL
            );

            CREATE TABLE IF NOT EXISTS newsletter_subscribers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                email TEXT UNIQUE NOT NULL,
                promo_code TEXT NOT NULL DEFAULT 'WELCOME10',
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                email TEXT UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                role TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer', 'admin')),
                created_at TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS auth_tokens (
                token_hash TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
                created_at TEXT NOT NULL,
                expires_at TEXT NOT NULL
            );
            """
        )

        # Lightweight migration for existing databases missing orders.user_id
        order_cols = {
            row["name"] for row in conn.execute("PRAGMA table_info(orders)").fetchall()
        }
        if "user_id" not in order_cols:
            conn.execute("ALTER TABLE orders ADD COLUMN user_id INTEGER REFERENCES users(id)")

        # Optional admin account seed via environment variables (no hardcoded passwords)
        admin_email = (os.environ.get("ADMIN_EMAIL") or "").strip().lower()
        admin_password = os.environ.get("ADMIN_PASSWORD") or ""
        if admin_email and EMAIL_RE.match(admin_email) and len(admin_password) >= 8:
            conn.execute(
                """
                INSERT OR IGNORE INTO users (name, email, password_hash, role, created_at)
                VALUES (?, ?, ?, 'admin', ?)
                """,
                ("KOVA Admin", admin_email, hash_password(admin_password), utc_now_iso()),
            )

        # Seed promo codes idempotently
        conn.executemany(
            """
            INSERT OR IGNORE INTO promo_codes (code, type, value, label, active)
            VALUES (?, ?, ?, ?, ?)
            """,
            SEED_PROMOS,
        )

        # Seed products idempotently (preserves stock edits after initial seed)
        now = utc_now_iso()
        for p in SEED_PRODUCTS:
            conn.execute(
                """
                INSERT OR IGNORE INTO products (
                    id, name, category, price, compare_at, rating, reviews,
                    badge, badge_type, featured, stock, description,
                    specs_json, colors_json, art_type, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    p["id"],
                    p["name"],
                    p["category"],
                    p["price"],
                    p["compare_at"],
                    p["rating"],
                    p["reviews"],
                    p["badge"],
                    p["badge_type"],
                    p["featured"],
                    p["stock"],
                    p["description"],
                    json.dumps(p["specs"]),
                    json.dumps(p["colors"]),
                    p["art_type"],
                    now,
                ),
            )
        conn.commit()


def serialize_product(row: sqlite3.Row) -> dict[str, Any]:
    return {
        "id": row["id"],
        "name": row["name"],
        "category": row["category"],
        "price": round(float(row["price"]), 2),
        "compareAt": round(float(row["compare_at"]), 2) if row["compare_at"] is not None else None,
        "rating": float(row["rating"]),
        "reviews": int(row["reviews"]),
        "badge": row["badge"],
        "badgeType": row["badge_type"],
        "featured": int(row["featured"]),
        "stock": int(row["stock"]),
        "description": row["description"],
        "specs": json.loads(row["specs_json"]),
        "colors": json.loads(row["colors_json"]),
        "artType": row["art_type"],
        "image": f"images/{row['id']}.jpg",
    }


def ensure_cart(conn: sqlite3.Connection, session_id: str) -> None:
    conn.execute(
        """
        INSERT OR IGNORE INTO carts (session_id, promo_code, updated_at)
        VALUES (?, NULL, ?)
        """,
        (session_id, utc_now_iso()),
    )


def build_cart_payload(conn: sqlite3.Connection, session_id: str) -> dict[str, Any]:
    ensure_cart(conn, session_id)
    cart_row = conn.execute(
        "SELECT promo_code FROM carts WHERE session_id = ?", (session_id,)
    ).fetchone()
    promo_code = cart_row["promo_code"] if cart_row else None

    rows = conn.execute(
        """
        SELECT
            ci.id,
            ci.product_id,
            ci.color_name,
            ci.color_hex,
            ci.color_bg,
            ci.qty,
            p.name,
            p.price,
            p.art_type,
            p.stock
        FROM cart_items ci
        JOIN products p ON p.id = ci.product_id
        WHERE ci.session_id = ?
        ORDER BY ci.id ASC
        """,
        (session_id,),
    ).fetchall()

    items = []
    subtotal = 0.0
    item_count = 0
    for r in rows:
        unit_price = float(r["price"])
        qty = int(r["qty"])
        line_total = round(unit_price * qty, 2)
        subtotal += line_total
        item_count += qty
        items.append(
            {
                "id": int(r["id"]),
                "productId": r["product_id"],
                "name": r["name"],
                "price": round(unit_price, 2),
                "artType": r["art_type"],
                "image": f"images/{r['product_id']}.jpg",
                "stock": int(r["stock"]),
                "colorName": r["color_name"],
                "colorHex": r["color_hex"],
                "colorBg": r["color_bg"],
                "qty": qty,
                "lineTotal": line_total,
            }
        )

    subtotal = round(subtotal, 2)
    promo_obj = None
    discount = 0.0

    if promo_code:
        prow = conn.execute(
            "SELECT code, type, value, label FROM promo_codes WHERE code = ? AND active = 1",
            (promo_code,),
        ).fetchone()
        if prow:
            promo_obj = {
                "code": prow["code"],
                "type": prow["type"],
                "value": float(prow["value"]),
                "label": prow["label"],
            }
            if prow["type"] == "percent":
                discount = round(subtotal * float(prow["value"]), 2)
        else:
            promo_code = None

    after_discount = max(0.0, round(subtotal - discount, 2))
    if subtotal == 0:
        shipping = 0.0
    elif subtotal >= FREE_SHIPPING_THRESHOLD or (promo_obj and promo_obj["type"] == "shipping"):
        shipping = 0.0
    else:
        shipping = STANDARD_SHIPPING_FEE

    tax = round(after_discount * TAX_RATE, 2)
    total = round(after_discount + shipping + tax, 2)

    return {
        "items": items,
        "itemCount": item_count,
        "promoCode": promo_code,
        "promo": promo_obj,
        "subtotal": subtotal,
        "discount": discount,
        "shipping": round(shipping, 2),
        "tax": tax,
        "total": total,
        "freeShippingThreshold": FREE_SHIPPING_THRESHOLD,
        "taxRate": TAX_RATE,
    }


def serialize_order(conn: sqlite3.Connection, row: sqlite3.Row) -> dict[str, Any]:
    items = conn.execute(
        """
        SELECT product_id, product_name, color_name, unit_price, qty, line_total
        FROM order_items
        WHERE order_id = ?
        ORDER BY id ASC
        """,
        (row["id"],),
    ).fetchall()
    return {
        "orderNumber": row["order_number"],
        "fullName": row["full_name"],
        "email": row["email"],
        "address": row["address"],
        "city": row["city"],
        "state": row["state"],
        "zip": row["zip"],
        "paymentMethod": row["payment_method"],
        "cardLast4": row["card_last4"],
        "promoCode": row["promo_code"],
        "subtotal": round(float(row["subtotal"]), 2),
        "discount": round(float(row["discount"]), 2),
        "shipping": round(float(row["shipping"]), 2),
        "tax": round(float(row["tax"]), 2),
        "total": round(float(row["total"]), 2),
        "itemCount": int(row["item_count"]),
        "status": row["status"],
        "createdAt": row["created_at"],
        "items": [
            {
                "productId": it["product_id"],
                "name": it["product_name"],
                "colorName": it["color_name"],
                "unitPrice": round(float(it["unit_price"]), 2),
                "qty": int(it["qty"]),
                "lineTotal": round(float(it["line_total"]), 2),
            }
            for it in items
        ],
    }


class APIError(Exception):
    def __init__(self, status: int, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.message = message


class KovaHandler(BaseHTTPRequestHandler):
    server_version = "KOVA-API/1.0"

    def log_message(self, format: str, *args: Any) -> None:
        # Concise request logging
        print(f"[{self.log_date_time_string()}] {format % args}")

    def _resolve_session(self) -> tuple[str, bool]:
        # Support header override for CLI/API clients, otherwise cookie
        hdr_sid = (self.headers.get("X-Session-Id") or "").strip()
        if hdr_sid and SAFE_SESSION_RE.match(hdr_sid):
            return hdr_sid, False

        raw_cookie = self.headers.get("Cookie")
        if raw_cookie:
            jar = cookies.SimpleCookie()
            try:
                jar.load(raw_cookie)
                morsel = jar.get(SESSION_COOKIE_NAME)
                if morsel and SAFE_SESSION_RE.match(morsel.value):
                    return morsel.value, False
            except cookies.CookieError:
                pass

        return secrets.token_urlsafe(24), True

    def _cors_origin(self) -> str | None:
        origin = (self.headers.get("Origin") or "").strip().rstrip("/")
        if not origin:
            return None
        if "*" in CORS_ORIGINS:
            return origin
        if origin in CORS_ORIGINS:
            return origin
        return None

    def _send_cors_headers(self) -> None:
        allowed_origin = self._cors_origin()
        if allowed_origin:
            self.send_header("Access-Control-Allow-Origin", allowed_origin)
            self.send_header("Vary", "Origin")
            self.send_header(
                "Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS"
            )
            self.send_header(
                "Access-Control-Allow-Headers", "Content-Type, X-Session-Id, Authorization"
            )
            self.send_header("Access-Control-Max-Age", "86400")

    def _send_json(
        self,
        status: int,
        payload: Any,
        *,
        set_cookie_sid: str | None = None,
        set_cookie_auth: str | None = None,
        clear_auth_cookie: bool = False,
    ) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self._send_cors_headers()
        if set_cookie_sid:
            self.send_header(
                "Set-Cookie",
                f"{SESSION_COOKIE_NAME}={set_cookie_sid}; Path=/; HttpOnly; SameSite=Lax; Max-Age=2592000",
            )
        if set_cookie_auth:
            self.send_header(
                "Set-Cookie",
                f"{AUTH_COOKIE_NAME}={set_cookie_auth}; Path=/; HttpOnly; SameSite=Lax; Max-Age={TOKEN_TTL_DAYS * 86400}",
            )
        elif clear_auth_cookie:
            self.send_header(
                "Set-Cookie",
                f"{AUTH_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
            )
        self.end_headers()
        self.wfile.write(body)

    def _extract_raw_token(self) -> str | None:
        auth_header = (self.headers.get("Authorization") or "").strip()
        if auth_header.lower().startswith("bearer "):
            tok = auth_header[7:].strip()
            if tok:
                return tok
        raw_cookie = self.headers.get("Cookie")
        if raw_cookie:
            jar = cookies.SimpleCookie()
            try:
                jar.load(raw_cookie)
                morsel = jar.get(AUTH_COOKIE_NAME)
                if morsel and morsel.value:
                    return morsel.value
            except cookies.CookieError:
                pass
        return None

    def _get_current_user(self, conn: sqlite3.Connection) -> dict[str, Any] | None:
        raw_token = self._extract_raw_token()
        if not raw_token:
            return None
        row = conn.execute(
            """
            SELECT u.id, u.name, u.email, u.role, u.created_at, t.expires_at
            FROM auth_tokens t
            JOIN users u ON u.id = t.user_id
            WHERE t.token_hash = ?
            """,
            (hash_token(raw_token),),
        ).fetchone()
        if not row:
            return None
        try:
            expires_at = datetime.fromisoformat(row["expires_at"])
            if expires_at <= datetime.now(timezone.utc):
                conn.execute("DELETE FROM auth_tokens WHERE token_hash = ?", (hash_token(raw_token),))
                conn.commit()
                return None
        except ValueError:
            return None
        return {
            "id": int(row["id"]),
            "name": row["name"],
            "email": row["email"],
            "role": row["role"],
            "createdAt": row["created_at"],
        }

    def _require_user(self, conn: sqlite3.Connection) -> dict[str, Any]:
        user = self._get_current_user(conn)
        if not user:
            raise APIError(401, "Authentication required. Please sign in.")
        return user

    def _require_admin(self, conn: sqlite3.Connection) -> dict[str, Any]:
        user = self._require_user(conn)
        if user["role"] != "admin":
            raise APIError(403, "Admin privileges required.")
        return user

    def _issue_auth_token(self, conn: sqlite3.Connection, user_id: int) -> str:
        raw_token = secrets.token_urlsafe(32)
        now = datetime.now(timezone.utc)
        expires = now + timedelta(days=TOKEN_TTL_DAYS)
        conn.execute(
            """
            INSERT INTO auth_tokens (token_hash, user_id, created_at, expires_at)
            VALUES (?, ?, ?, ?)
            """,
            (
                hash_token(raw_token),
                user_id,
                now.isoformat(timespec="seconds"),
                expires.isoformat(timespec="seconds"),
            ),
        )
        return raw_token

    def _read_json(self) -> dict[str, Any]:
        length_str = self.headers.get("Content-Length") or "0"
        try:
            length = int(length_str)
        except ValueError as exc:
            raise APIError(400, "Invalid Content-Length header.") from exc
        if length < 0 or length > 1_048_576:
            raise APIError(413, "Request payload too large.")
        if length == 0:
            return {}
        raw = self.rfile.read(length)
        try:
            data = json.loads(raw.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            raise APIError(400, "Invalid JSON payload.") from exc
        if not isinstance(data, dict):
            raise APIError(400, "JSON body must be an object.")
        return data

    def _dispatch_api(self, method: str, path: str, query: dict[str, list[str]]) -> None:
        session_id, is_new_session = self._resolve_session()
        cookie_out = session_id if is_new_session else None

        try:
            with get_db() as conn:
                if method == "GET" and path == "/api/health":
                    products_count = conn.execute("SELECT COUNT(*) FROM products").fetchone()[0]
                    orders_count = conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
                    users_count = conn.execute("SELECT COUNT(*) FROM users").fetchone()[0]
                    subscribers_count = conn.execute(
                        "SELECT COUNT(*) FROM newsletter_subscribers"
                    ).fetchone()[0]
                    self._send_json(
                        200,
                        {
                            "status": "ok",
                            "database": str(DB_PATH.name),
                            "products": int(products_count),
                            "orders": int(orders_count),
                            "users": int(users_count),
                            "subscribers": int(subscribers_count),
                        },
                        set_cookie_sid=cookie_out,
                    )
                    return

                # --- Auth endpoints ---
                if method == "POST" and path == "/api/auth/register":
                    self._handle_register(conn, self._read_json(), cookie_out)
                    return

                if method == "POST" and path == "/api/auth/login":
                    self._handle_login(conn, self._read_json(), cookie_out)
                    return

                if method == "POST" and path == "/api/auth/logout":
                    raw_token = self._extract_raw_token()
                    if raw_token:
                        conn.execute(
                            "DELETE FROM auth_tokens WHERE token_hash = ?",
                            (hash_token(raw_token),),
                        )
                        conn.commit()
                    self._send_json(
                        200,
                        {"loggedOut": True},
                        set_cookie_sid=cookie_out,
                        clear_auth_cookie=True,
                    )
                    return

                if method == "GET" and path == "/api/auth/me":
                    user = self._require_user(conn)
                    self._send_json(200, {"user": user}, set_cookie_sid=cookie_out)
                    return

                # --- Admin-only RBAC endpoints ---
                if method == "GET" and path == "/api/admin/orders":
                    self._require_admin(conn)
                    rows = conn.execute(
                        "SELECT * FROM orders ORDER BY id DESC LIMIT 200"
                    ).fetchall()
                    self._send_json(
                        200,
                        {"orders": [serialize_order(conn, r) for r in rows]},
                        set_cookie_sid=cookie_out,
                    )
                    return

                if method == "POST" and path == "/api/admin/products":
                    self._require_admin(conn)
                    self._handle_admin_create_product(conn, self._read_json(), cookie_out)
                    return

                if path.startswith("/api/admin/products/"):
                    self._require_admin(conn)
                    product_id = unquote(path.removeprefix("/api/admin/products/")).strip()
                    if method == "PATCH":
                        self._handle_admin_update_product(
                            conn, product_id, self._read_json(), cookie_out
                        )
                        return
                    if method == "DELETE":
                        cur = conn.execute("DELETE FROM products WHERE id = ?", (product_id,))
                        conn.commit()
                        if cur.rowcount == 0:
                            raise APIError(404, "Product not found.")
                        self._send_json(
                            200,
                            {"deleted": True, "id": product_id},
                            set_cookie_sid=cookie_out,
                        )
                        return

                if method == "GET" and path == "/api/products":
                    self._handle_list_products(conn, query, cookie_out)
                    return

                if method == "GET" and path.startswith("/api/products/"):
                    product_id = unquote(path.removeprefix("/api/products/")).strip()
                    row = conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
                    if not row:
                        raise APIError(404, "Product not found.")
                    self._send_json(200, serialize_product(row), set_cookie_sid=cookie_out)
                    return

                if method == "GET" and path == "/api/cart":
                    self._send_json(200, build_cart_payload(conn, session_id), set_cookie_sid=cookie_out)
                    return

                if method == "POST" and path == "/api/cart/items":
                    self._handle_add_cart_item(conn, session_id, self._read_json(), cookie_out)
                    return

                if path.startswith("/api/cart/items/"):
                    item_id_str = path.removeprefix("/api/cart/items/").strip()
                    try:
                        item_id = int(item_id_str)
                    except ValueError as exc:
                        raise APIError(400, "Invalid cart item id.") from exc
                    if method == "PATCH":
                        self._handle_update_cart_item(
                            conn, session_id, item_id, self._read_json(), cookie_out
                        )
                        return
                    if method == "DELETE":
                        ensure_cart(conn, session_id)
                        conn.execute(
                            "DELETE FROM cart_items WHERE id = ? AND session_id = ?",
                            (item_id, session_id),
                        )
                        conn.execute(
                            "UPDATE carts SET updated_at = ? WHERE session_id = ?",
                            (utc_now_iso(), session_id),
                        )
                        conn.commit()
                        self._send_json(200, build_cart_payload(conn, session_id), set_cookie_sid=cookie_out)
                        return

                if method == "POST" and path == "/api/cart/promo":
                    self._handle_apply_promo(conn, session_id, self._read_json(), cookie_out)
                    return

                if method == "DELETE" and path == "/api/cart/promo":
                    ensure_cart(conn, session_id)
                    conn.execute(
                        "UPDATE carts SET promo_code = NULL, updated_at = ? WHERE session_id = ?",
                        (utc_now_iso(), session_id),
                    )
                    conn.commit()
                    self._send_json(200, build_cart_payload(conn, session_id), set_cookie_sid=cookie_out)
                    return

                if method == "GET" and path == "/api/wishlist":
                    rows = conn.execute(
                        "SELECT product_id FROM wishlists WHERE session_id = ? ORDER BY created_at ASC",
                        (session_id,),
                    ).fetchall()
                    self._send_json(
                        200,
                        {"productIds": [r["product_id"] for r in rows]},
                        set_cookie_sid=cookie_out,
                    )
                    return

                if method == "POST" and path == "/api/wishlist/toggle":
                    self._handle_toggle_wishlist(conn, session_id, self._read_json(), cookie_out)
                    return

                if method == "GET" and path == "/api/orders":
                    user = self._get_current_user(conn)
                    if user:
                        rows = conn.execute(
                            "SELECT * FROM orders WHERE user_id = ? ORDER BY id DESC LIMIT 50",
                            (user["id"],),
                        ).fetchall()
                    else:
                        rows = conn.execute(
                            "SELECT * FROM orders WHERE session_id = ? ORDER BY id DESC LIMIT 50",
                            (session_id,),
                        ).fetchall()
                    self._send_json(
                        200,
                        {"orders": [serialize_order(conn, r) for r in rows]},
                        set_cookie_sid=cookie_out,
                    )
                    return

                if method == "GET" and path.startswith("/api/orders/"):
                    order_number = unquote(path.removeprefix("/api/orders/")).strip().upper()
                    user = self._get_current_user(conn)
                    if user:
                        row = conn.execute(
                            "SELECT * FROM orders WHERE order_number = ? AND (user_id = ? OR session_id = ?)",
                            (order_number, user["id"], session_id),
                        ).fetchone()
                    else:
                        row = conn.execute(
                            "SELECT * FROM orders WHERE order_number = ? AND session_id = ?",
                            (order_number, session_id),
                        ).fetchone()
                    if not row:
                        raise APIError(404, "Order not found.")
                    self._send_json(200, serialize_order(conn, row), set_cookie_sid=cookie_out)
                    return

                if method == "POST" and path == "/api/orders":
                    self._handle_create_order(conn, session_id, self._read_json(), cookie_out)
                    return

                if method == "POST" and path == "/api/newsletter":
                    self._handle_newsletter(conn, session_id, self._read_json(), cookie_out)
                    return

                raise APIError(404, f"Unknown API endpoint: {method} {path}")
        except APIError as err:
            self._send_json(err.status, {"error": err.message}, set_cookie_sid=cookie_out)
        except sqlite3.Error as err:
            print(f"SQLite error: {err}")
            self._send_json(500, {"error": "Database error occurred."}, set_cookie_sid=cookie_out)

    def _handle_register(
        self,
        conn: sqlite3.Connection,
        body: dict[str, Any],
        cookie_out: str | None,
    ) -> None:
        name = str(body.get("name") or "").strip()
        email = str(body.get("email") or "").strip().lower()
        password = str(body.get("password") or "")

        if len(name) < 2:
            raise APIError(400, "Name must be at least 2 characters.")
        if not EMAIL_RE.match(email):
            raise APIError(400, "Please enter a valid email address.")
        if len(password) < 6:
            raise APIError(400, "Password must be at least 6 characters.")

        existing = conn.execute("SELECT id FROM users WHERE email = ?", (email,)).fetchone()
        if existing:
            raise APIError(409, "An account with this email already exists.")

        now = utc_now_iso()
        cur = conn.execute(
            """
            INSERT INTO users (name, email, password_hash, role, created_at)
            VALUES (?, ?, ?, 'customer', ?)
            """,
            (name[:100], email[:160], hash_password(password), now),
        )
        user_id = int(cur.lastrowid)
        raw_token = self._issue_auth_token(conn, user_id)
        conn.commit()

        user = {
            "id": user_id,
            "name": name[:100],
            "email": email[:160],
            "role": "customer",
            "createdAt": now,
        }
        self._send_json(
            201,
            {"token": raw_token, "user": user},
            set_cookie_sid=cookie_out,
            set_cookie_auth=raw_token,
        )

    def _handle_login(
        self,
        conn: sqlite3.Connection,
        body: dict[str, Any],
        cookie_out: str | None,
    ) -> None:
        email = str(body.get("email") or "").strip().lower()
        password = str(body.get("password") or "")
        if not email or not password:
            raise APIError(400, "Email and password are required.")

        row = conn.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchone()
        if not row or not verify_password(password, row["password_hash"]):
            raise APIError(401, "Invalid email or password.")

        raw_token = self._issue_auth_token(conn, int(row["id"]))
        conn.commit()
        user = {
            "id": int(row["id"]),
            "name": row["name"],
            "email": row["email"],
            "role": row["role"],
            "createdAt": row["created_at"],
        }
        self._send_json(
            200,
            {"token": raw_token, "user": user},
            set_cookie_sid=cookie_out,
            set_cookie_auth=raw_token,
        )

    def _handle_admin_create_product(
        self,
        conn: sqlite3.Connection,
        body: dict[str, Any],
        cookie_out: str | None,
    ) -> None:
        pid = str(body.get("id") or "").strip().lower()
        name = str(body.get("name") or "").strip()
        category = str(body.get("category") or "").strip()
        description = str(body.get("description") or "").strip()
        if not pid or not re.match(r"^[a-z0-9-]+$", pid):
            raise APIError(400, "Valid lowercase product id (letters, numbers, hyphens) is required.")
        if not name or not category or not description:
            raise APIError(400, "name, category, and description are required.")
        try:
            price = float(body.get("price"))
            stock = int(body.get("stock", 0))
        except (TypeError, ValueError) as exc:
            raise APIError(400, "price must be a number and stock must be an integer.") from exc
        if price < 0 or stock < 0:
            raise APIError(400, "price and stock must be non-negative.")

        compare_at = body.get("compareAt")
        compare_at_val = float(compare_at) if compare_at is not None else None
        specs = body.get("specs") if isinstance(body.get("specs"), list) else []
        colors = (
            body.get("colors")
            if isinstance(body.get("colors"), list) and body.get("colors")
            else [{"name": "Default", "hex": "#262626", "bg": "#ece7de"}]
        )
        if conn.execute("SELECT 1 FROM products WHERE id = ?", (pid,)).fetchone():
            raise APIError(409, f"Product '{pid}' already exists.")

        conn.execute(
            """
            INSERT INTO products (
                id, name, category, price, compare_at, rating, reviews,
                badge, badge_type, featured, stock, description,
                specs_json, colors_json, art_type, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                pid,
                name[:120],
                category[:60],
                price,
                compare_at_val,
                float(body.get("rating", 5.0)),
                int(body.get("reviews", 0)),
                body.get("badge"),
                body.get("badgeType"),
                int(body.get("featured", 99)),
                stock,
                description[:600],
                json.dumps(specs),
                json.dumps(colors),
                str(body.get("artType") or "tray"),
                utc_now_iso(),
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone()
        self._send_json(201, {"product": serialize_product(row)}, set_cookie_sid=cookie_out)

    def _handle_admin_update_product(
        self,
        conn: sqlite3.Connection,
        product_id: str,
        body: dict[str, Any],
        cookie_out: str | None,
    ) -> None:
        existing = conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
        if not existing:
            raise APIError(404, "Product not found.")
        updates = []
        params: list[Any] = []
        if "name" in body:
            updates.append("name = ?")
            params.append(str(body["name"]).strip()[:120])
        if "category" in body:
            updates.append("category = ?")
            params.append(str(body["category"]).strip()[:60])
        if "price" in body:
            price = float(body["price"])
            if price < 0:
                raise APIError(400, "price must be non-negative.")
            updates.append("price = ?")
            params.append(price)
        if "stock" in body:
            stock = int(body["stock"])
            if stock < 0:
                raise APIError(400, "stock must be non-negative.")
            updates.append("stock = ?")
            params.append(stock)
        if "description" in body:
            updates.append("description = ?")
            params.append(str(body["description"]).strip()[:600])
        if not updates:
            raise APIError(400, "No updatable fields provided.")
        params.append(product_id)
        conn.execute(f"UPDATE products SET {', '.join(updates)} WHERE id = ?", params)
        conn.commit()
        row = conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
        self._send_json(200, {"product": serialize_product(row)}, set_cookie_sid=cookie_out)

    def _handle_list_products(
        self,
        conn: sqlite3.Connection,
        query: dict[str, list[str]],
        cookie_out: str | None,
    ) -> None:
        category = (query.get("category", ["All"])[0] or "All").strip()
        search = (query.get("q", [""])[0] or "").strip().lower()
        sort_key = (query.get("sort", ["featured"])[0] or "featured").strip()

        clauses = []
        params: list[Any] = []
        if category and category != "All":
            clauses.append("category = ?")
            params.append(category)
        if search:
            like = f"%{search}%"
            clauses.append("(LOWER(name) LIKE ? OR LOWER(category) LIKE ? OR LOWER(description) LIKE ?)")
            params.extend([like, like, like])

        where_sql = f"WHERE {' AND '.join(clauses)}" if clauses else ""
        order_map = {
            "featured": "featured ASC, id ASC",
            "price-asc": "price ASC, featured ASC",
            "price-desc": "price DESC, featured ASC",
            "rating-desc": "rating DESC, reviews DESC",
            "name-asc": "name ASC",
        }
        order_sql = order_map.get(sort_key, order_map["featured"])

        rows = conn.execute(
            f"SELECT * FROM products {where_sql} ORDER BY {order_sql}",
            params,
        ).fetchall()
        cat_rows = conn.execute(
            "SELECT DISTINCT category FROM products ORDER BY category ASC"
        ).fetchall()

        self._send_json(
            200,
            {
                "products": [serialize_product(r) for r in rows],
                "categories": ["All", *[r["category"] for r in cat_rows]],
                "total": len(rows),
            },
            set_cookie_sid=cookie_out,
        )

    def _handle_add_cart_item(
        self,
        conn: sqlite3.Connection,
        session_id: str,
        body: dict[str, Any],
        cookie_out: str | None,
    ) -> None:
        product_id = str(body.get("productId") or "").strip()
        requested_color = str(body.get("colorName") or "").strip()
        try:
            qty = int(body.get("qty", 1))
        except (TypeError, ValueError) as exc:
            raise APIError(400, "Quantity must be an integer.") from exc

        if not product_id or qty < 1 or qty > 99:
            raise APIError(400, "Valid productId and qty (1-99) are required.")

        product = conn.execute("SELECT * FROM products WHERE id = ?", (product_id,)).fetchone()
        if not product:
            raise APIError(404, "Product not found.")

        colors = json.loads(product["colors_json"])
        chosen = next((c for c in colors if c["name"] == requested_color), colors[0])

        ensure_cart(conn, session_id)
        existing = conn.execute(
            """
            SELECT id, qty FROM cart_items
            WHERE session_id = ? AND product_id = ? AND color_name = ?
            """,
            (session_id, product_id, chosen["name"]),
        ).fetchone()

        new_qty = qty + (int(existing["qty"]) if existing else 0)
        stock = int(product["stock"])
        if stock <= 0:
            raise APIError(409, f"{product['name']} is currently out of stock.")
        if new_qty > stock:
            raise APIError(409, f"Only {stock} left in stock for {product['name']}.")

        if existing:
            conn.execute(
                "UPDATE cart_items SET qty = ? WHERE id = ?",
                (new_qty, existing["id"]),
            )
        else:
            conn.execute(
                """
                INSERT INTO cart_items (session_id, product_id, color_name, color_hex, color_bg, qty)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (session_id, product_id, chosen["name"], chosen["hex"], chosen["bg"], new_qty),
            )
        conn.execute(
            "UPDATE carts SET updated_at = ? WHERE session_id = ?",
            (utc_now_iso(), session_id),
        )
        conn.commit()
        self._send_json(200, build_cart_payload(conn, session_id), set_cookie_sid=cookie_out)

    def _handle_update_cart_item(
        self,
        conn: sqlite3.Connection,
        session_id: str,
        item_id: int,
        body: dict[str, Any],
        cookie_out: str | None,
    ) -> None:
        try:
            qty = int(body.get("qty"))
        except (TypeError, ValueError) as exc:
            raise APIError(400, "Quantity must be an integer.") from exc

        ensure_cart(conn, session_id)
        row = conn.execute(
            """
            SELECT ci.id, p.name, p.stock
            FROM cart_items ci
            JOIN products p ON p.id = ci.product_id
            WHERE ci.id = ? AND ci.session_id = ?
            """,
            (item_id, session_id),
        ).fetchone()
        if not row:
            raise APIError(404, "Cart item not found.")

        if qty <= 0:
            conn.execute("DELETE FROM cart_items WHERE id = ?", (item_id,))
        else:
            stock = int(row["stock"])
            if qty > stock:
                raise APIError(409, f"Only {stock} left in stock for {row['name']}.")
            conn.execute("UPDATE cart_items SET qty = ? WHERE id = ?", (qty, item_id))

        conn.execute(
            "UPDATE carts SET updated_at = ? WHERE session_id = ?",
            (utc_now_iso(), session_id),
        )
        conn.commit()
        self._send_json(200, build_cart_payload(conn, session_id), set_cookie_sid=cookie_out)

    def _handle_apply_promo(
        self,
        conn: sqlite3.Connection,
        session_id: str,
        body: dict[str, Any],
        cookie_out: str | None,
    ) -> None:
        code = str(body.get("code") or "").strip().upper()
        if not code:
            raise APIError(400, "Promo code is required.")

        prow = conn.execute(
            "SELECT code, label FROM promo_codes WHERE code = ? AND active = 1",
            (code,),
        ).fetchone()
        if not prow:
            raise APIError(404, "Invalid promo code. Try WELCOME10, SAVE15, or FREESHIP.")

        ensure_cart(conn, session_id)
        conn.execute(
            "UPDATE carts SET promo_code = ?, updated_at = ? WHERE session_id = ?",
            (prow["code"], utc_now_iso(), session_id),
        )
        conn.commit()
        self._send_json(200, build_cart_payload(conn, session_id), set_cookie_sid=cookie_out)

    def _handle_toggle_wishlist(
        self,
        conn: sqlite3.Connection,
        session_id: str,
        body: dict[str, Any],
        cookie_out: str | None,
    ) -> None:
        product_id = str(body.get("productId") or "").strip()
        if not product_id:
            raise APIError(400, "productId is required.")
        product = conn.execute("SELECT id FROM products WHERE id = ?", (product_id,)).fetchone()
        if not product:
            raise APIError(404, "Product not found.")

        existing = conn.execute(
            "SELECT 1 FROM wishlists WHERE session_id = ? AND product_id = ?",
            (session_id, product_id),
        ).fetchone()
        if existing:
            conn.execute(
                "DELETE FROM wishlists WHERE session_id = ? AND product_id = ?",
                (session_id, product_id),
            )
            saved = False
        else:
            conn.execute(
                "INSERT INTO wishlists (session_id, product_id, created_at) VALUES (?, ?, ?)",
                (session_id, product_id, utc_now_iso()),
            )
            saved = True
        conn.commit()

        rows = conn.execute(
            "SELECT product_id FROM wishlists WHERE session_id = ? ORDER BY created_at ASC",
            (session_id,),
        ).fetchall()
        self._send_json(
            200,
            {"saved": saved, "productIds": [r["product_id"] for r in rows]},
            set_cookie_sid=cookie_out,
        )

    def _handle_create_order(
        self,
        conn: sqlite3.Connection,
        session_id: str,
        body: dict[str, Any],
        cookie_out: str | None,
    ) -> None:
        full_name = str(body.get("fullName") or "").strip()
        email = str(body.get("email") or "").strip()
        address = str(body.get("address") or "").strip()
        city = str(body.get("city") or "").strip()
        state = str(body.get("state") or "").strip()
        zip_code = str(body.get("zip") or "").strip()
        payment_method = str(body.get("payment") or "card").strip().lower()

        if not all([full_name, email, address, city, state, zip_code]):
            raise APIError(400, "All contact and shipping fields are required.")
        if not EMAIL_RE.match(email):
            raise APIError(400, "Please enter a valid email address.")
        if payment_method not in ("card", "upi", "cod"):
            raise APIError(400, "Invalid payment method.")

        # Never persist raw card numbers or CVC; keep only last 4 digits for receipt display
        card_last4 = None
        if payment_method == "card":
            digits = re.sub(r"\D", "", str(body.get("cardNumber") or ""))
            if len(digits) >= 4:
                card_last4 = digits[-4:]

        conn.execute("BEGIN IMMEDIATE")
        try:
            cart = build_cart_payload(conn, session_id)
            if not cart["items"]:
                raise APIError(400, "Your bag is empty.")

            # Validate stock before deducting
            for item in cart["items"]:
                prow = conn.execute(
                    "SELECT stock, name FROM products WHERE id = ?",
                    (item["productId"],),
                ).fetchone()
                if not prow or int(prow["stock"]) < int(item["qty"]):
                    avail = int(prow["stock"]) if prow else 0
                    raise APIError(
                        409,
                        f"Insufficient stock for {item['name']} ({avail} available).",
                    )

            order_number = self._generate_order_number(conn)
            user = self._get_current_user(conn)
            now = utc_now_iso()
            cur = conn.execute(
                """
                INSERT INTO orders (
                    order_number, session_id, user_id, full_name, email, address, city, state, zip,
                    payment_method, card_last4, promo_code, subtotal, discount, shipping,
                    tax, total, item_count, status, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'confirmed', ?)
                """,
                (
                    order_number,
                    session_id,
                    user["id"] if user else None,
                    full_name[:120],
                    email[:160],
                    address[:240],
                    city[:100],
                    state[:60],
                    zip_code[:24],
                    payment_method,
                    card_last4,
                    cart["promoCode"],
                    cart["subtotal"],
                    cart["discount"],
                    cart["shipping"],
                    cart["tax"],
                    cart["total"],
                    cart["itemCount"],
                    now,
                ),
            )
            order_id = cur.lastrowid

            for item in cart["items"]:
                conn.execute(
                    """
                    INSERT INTO order_items (
                        order_id, product_id, product_name, color_name, unit_price, qty, line_total
                    ) VALUES (?, ?, ?, ?, ?, ?, ?)
                    """,
                    (
                        order_id,
                        item["productId"],
                        item["name"],
                        item["colorName"],
                        item["price"],
                        item["qty"],
                        item["lineTotal"],
                    ),
                )
                conn.execute(
                    "UPDATE products SET stock = stock - ? WHERE id = ?",
                    (item["qty"], item["productId"]),
                )

            if cart["promoCode"]:
                conn.execute(
                    "UPDATE promo_codes SET usage_count = usage_count + 1 WHERE code = ?",
                    (cart["promoCode"],),
                )

            conn.execute("DELETE FROM cart_items WHERE session_id = ?", (session_id,))
            conn.execute(
                "UPDATE carts SET promo_code = NULL, updated_at = ? WHERE session_id = ?",
                (now, session_id),
            )
            conn.commit()
        except Exception:
            conn.rollback()
            raise

        order_row = conn.execute("SELECT * FROM orders WHERE id = ?", (order_id,)).fetchone()
        self._send_json(
            201,
            {"order": serialize_order(conn, order_row)},
            set_cookie_sid=cookie_out,
        )

    def _generate_order_number(self, conn: sqlite3.Connection) -> str:
        for _ in range(20):
            num = f"KVA-{10000 + secrets.randbelow(90000)}"
            exists = conn.execute(
                "SELECT 1 FROM orders WHERE order_number = ?", (num,)
            ).fetchone()
            if not exists:
                return num
        return f"KVA-{secrets.token_hex(4).upper()}"

    def _handle_newsletter(
        self,
        conn: sqlite3.Connection,
        session_id: str,
        body: dict[str, Any],
        cookie_out: str | None,
    ) -> None:
        email = str(body.get("email") or "").strip().lower()
        if not EMAIL_RE.match(email):
            raise APIError(400, "Please enter a valid email address.")

        existing = conn.execute(
            "SELECT id FROM newsletter_subscribers WHERE email = ?", (email,)
        ).fetchone()
        already = existing is not None
        if not already:
            conn.execute(
                "INSERT INTO newsletter_subscribers (email, promo_code, created_at) VALUES (?, 'WELCOME10', ?)",
                (email, utc_now_iso()),
            )

        ensure_cart(conn, session_id)
        cart_row = conn.execute(
            "SELECT promo_code FROM carts WHERE session_id = ?", (session_id,)
        ).fetchone()
        auto_applied = False
        if cart_row and not cart_row["promo_code"]:
            conn.execute(
                "UPDATE carts SET promo_code = 'WELCOME10', updated_at = ? WHERE session_id = ?",
                (utc_now_iso(), session_id),
            )
            auto_applied = True
        conn.commit()

        self._send_json(
            200 if already else 201,
            {
                "subscribed": True,
                "alreadySubscribed": already,
                "promoCode": "WELCOME10",
                "promoApplied": auto_applied,
                "cart": build_cart_payload(conn, session_id),
            },
            set_cookie_sid=cookie_out,
        )

    def _serve_static(self, path: str) -> None:
        rel_name = STATIC_ALLOWLIST.get(path)
        if rel_name:
            file_path = (BASE_DIR / rel_name).resolve()
            if not file_path.is_file() or file_path.parent != BASE_DIR:
                self._send_json(404, {"error": "File not found."})
                return
        else:
            img_match = SAFE_IMAGE_RE.match(path)
            if not img_match:
                self._send_json(404, {"error": "Not found."})
                return
            images_dir = (BASE_DIR / "images").resolve()
            file_path = (images_dir / img_match.group(1)).resolve()
            if not file_path.is_file() or file_path.parent != images_dir:
                self._send_json(404, {"error": "File not found."})
                return

        data = file_path.read_bytes()
        content_type, _ = mimetypes.guess_type(str(file_path))
        if not content_type:
            content_type = "application/octet-stream"
        if content_type.startswith("text/") or content_type in ("application/javascript",):
            content_type = f"{content_type}; charset=utf-8"

        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        if path.startswith("/images/"):
            self.send_header("Cache-Control", "public, max-age=86400")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self._send_cors_headers()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/"):
            self._dispatch_api("GET", parsed.path, parse_qs(parsed.query))
        else:
            self._serve_static(parsed.path)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/"):
            self._dispatch_api("POST", parsed.path, parse_qs(parsed.query))
        else:
            self._send_json(405, {"error": "Method not allowed."})

    def do_PATCH(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/"):
            self._dispatch_api("PATCH", parsed.path, parse_qs(parsed.query))
        else:
            self._send_json(405, {"error": "Method not allowed."})

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        if parsed.path.startswith("/api/"):
            self._dispatch_api("DELETE", parsed.path, parse_qs(parsed.query))
        else:
            self._send_json(405, {"error": "Method not allowed."})


def main() -> None:
    init_db()
    default_host = "0.0.0.0" if os.environ.get("RENDER") else "127.0.0.1"
    host = os.environ.get("HOST", default_host)
    port = int(os.environ.get("PORT", "8000"))
    server = ThreadingHTTPServer((host, port), KovaHandler)
    print(f"KOVA backend running at http://{host}:{port}")
    print(f"SQLite database: {DB_PATH}")
    print(f"Allowed CORS origins: {', '.join(CORS_ORIGINS)}")
    print("Press Ctrl+C to stop.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down...")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()

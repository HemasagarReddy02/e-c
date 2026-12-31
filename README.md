# KOVA — Modern Everyday Essentials (Full-Stack E-Commerce)

Minimalist home, workspace, and everyday carry storefront backed by a zero-dependency **Python 3.12** HTTP server and **SQLite** database (`data/kova.db`).

## Quick Start

```bash
python server.py
```

Open **http://127.0.0.1:8000** in your browser.

On first launch, `server.py` automatically creates `data/kova.db`, initializes the schema, and seeds:
- **12 products** with real studio product photos (`images/*.jpg`) and live inventory counts
- **3 promo codes:** `WELCOME10` (10% off), `SAVE15` (15% off), `FREESHIP` (free shipping)

Configure host/port with environment variables if needed:
- `HOST` (default: `127.0.0.1`)
- `PORT` (default: `8000`)

## API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server health & table counts |
| `GET` | `/api/products` | List products (`?category=&q=&sort=`) |
| `GET` | `/api/products/:id` | Get a single product |
| `GET` | `/api/cart` | Get current session cart & server-calculated totals |
| `POST` | `/api/cart/items` | Add item (`{ productId, colorName, qty }`) |
| `PATCH` | `/api/cart/items/:id` | Update item quantity (`{ qty }`) |
| `DELETE` | `/api/cart/items/:id` | Remove item from cart |
| `POST` | `/api/cart/promo` | Apply promo code (`{ code }`) |
| `DELETE` | `/api/cart/promo` | Remove applied promo code |
| `GET` | `/api/wishlist` | Get saved product IDs |
| `POST` | `/api/wishlist/toggle` | Toggle product in wishlist (`{ productId }`) |
| `POST` | `/api/orders` | Place order (server-side totals, stock decrement) |
| `GET` | `/api/orders` | List orders for the current session |
| `GET` | `/api/orders/:orderNumber` | Get a specific order |
| `POST` | `/api/newsletter` | Subscribe email & apply `WELCOME10` |

## Security Notes

- All SQL queries are parameterized.
- Totals (subtotal, discount, shipping, tax) are computed authoritatively on the server.
- Raw card numbers and CVCs are never stored (only payment method and optional last 4 digits).
- Only allowlisted frontend assets (`index.html`, `styles.css`, `app.js`, and `images/*.jpg`) are served statically; `server.py` and `data/` are blocked.
- Opening `index.html` directly via `file://` gracefully falls back to client-side `localStorage` mode.

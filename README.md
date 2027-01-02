# KOVA — Modern Everyday Essentials (Full-Stack E-Commerce)

Minimalist home, workspace, and everyday carry storefront backed by a zero-dependency **Python 3.12** HTTP server and **SQLite** database (`data/kova.db`), priced in **INR (`₹`)**.

## Quick Start

```bash
python server.py
```

Open **http://127.0.0.1:8000** in your browser.

On first launch, `server.py` automatically creates `data/kova.db`, initializes all tables, and seeds:
- **12 products** with real studio product photos (`images/*.jpg`) and live inventory counts
- **3 promo codes:** `WELCOME10` (10% off), `SAVE15` (15% off), `FREESHIP` (free shipping)

### Environment Variables (optional)
| Variable | Default | Purpose |
| :--- | :--- | :--- |
| `HOST` | `127.0.0.1` (`0.0.0.0` on Render) | Bind address |
| `PORT` | `8000` | HTTP port |
| `DB_PATH` | `data/kova.db` | SQLite database file path |
| `CORS_ORIGINS` | GitHub Pages, Netlify, localhost | Comma-separated allowed browser origins |
| `ADMIN_EMAIL` | *(unset)* | Optional email to seed an `admin` account |
| `ADMIN_PASSWORD` | *(unset)* | Optional password (min 8 chars) for `ADMIN_EMAIL` |

## Why SQLite?

KOVA uses **relational data with strict consistency needs**: users, products, carts, orders, and order line items all connect via foreign keys, and placing an order must validate inventory, insert `orders` + `order_items`, and decrement stock **atomically in a single transaction**. SQLite provides ACID transactions, foreign-key integrity, and zero-setup portability (single file `data/kova.db`), making it ideal for local development, demos, and single-instance deployments. For high-traffic multi-instance production, migrate the same relational schema to **PostgreSQL**.

### Database Tables
`products`, `promo_codes`, `carts`, `cart_items`, `wishlists`, `orders`, `order_items`, `newsletter_subscribers`, `users`, `auth_tokens`.

## API Endpoints

| Method | Path | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Server health & table counts |
| `POST` | `/api/auth/register` | Public | Create customer account (`{ name, email, password }`) |
| `POST` | `/api/auth/login` | Public | Sign in and receive bearer token + HttpOnly cookie |
| `POST` | `/api/auth/logout` | Optional | Revoke current token & clear cookie |
| `GET` | `/api/auth/me` | User | Get authenticated user profile |
| `GET` | `/api/products` | Public | List products (`?category=&q=&sort=`) |
| `GET` | `/api/products/:id` | Public | Get a single product |
| `GET` | `/api/cart` | Session | Get current cart & server-calculated totals |
| `POST` | `/api/cart/items` | Session | Add item (`{ productId, colorName, qty }`) |
| `PATCH` | `/api/cart/items/:id` | Session | Update item quantity (`{ qty }`) |
| `DELETE` | `/api/cart/items/:id` | Session | Remove item from cart |
| `POST` | `/api/cart/promo` | Session | Apply promo code (`{ code }`) |
| `DELETE` | `/api/cart/promo` | Session | Remove applied promo code |
| `GET` | `/api/wishlist` | Session | Get saved product IDs |
| `POST` | `/api/wishlist/toggle` | Session | Toggle product in wishlist (`{ productId }`) |
| `POST` | `/api/orders` | Session / User | Place order (server-side totals, stock decrement) |
| `GET` | `/api/orders` | Session / User | List orders (user-scoped when signed in) |
| `GET` | `/api/orders/:orderNumber` | Session / User | Get a specific order |
| `POST` | `/api/newsletter` | Session | Subscribe email & apply `WELCOME10` |
| `GET` | `/api/admin/orders` | Admin | List all orders across all users |
| `POST` | `/api/admin/products` | Admin | Create a new product |
| `PATCH` | `/api/admin/products/:id` | Admin | Update product price, stock, or details |
| `DELETE` | `/api/admin/products/:id` | Admin | Delete a product |

## Testing with Postman

Import **`kova_postman_collection.json`** into Postman. It pre-configures `{{baseUrl}}`, `{{sessionId}}`, `{{token}}`, `{{cartItemId}}`, and `{{orderNumber}}` and automatically saves the bearer token after **Register** / **Login**.

## Security Notes

- Passwords are hashed with **PBKDF2-HMAC-SHA256** (120,000 iterations + per-user random salt) and verified in constant time.
- Auth tokens are stored hashed (SHA-256) in SQLite and support expiration & logout revocation.
- All SQL queries are parameterized; totals are computed authoritatively on the server.
- Raw card numbers and CVCs are never stored (only payment method and optional last 4 digits).
- Only allowlisted frontend assets (`index.html`, `styles.css`, `app.js`, and `images/*.jpg`) are served statically; `server.py` and `data/` are blocked.
- Opening `index.html` directly via `file://` or on static hosting without `RENDER_API_URL` gracefully falls back to client-side `localStorage` mode.

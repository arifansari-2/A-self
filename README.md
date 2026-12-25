# Aself-Craft — Custom Printed T-Shirt E-Commerce Platform

**Slogan:** *Create Your Style. Wear Your Identity.*

Aself-Craft is a full-stack custom T-shirt printing and fashion e-commerce platform built with HTML, Tailwind CSS, vanilla JavaScript, Node.js, Express.js, and SQLite (with automatic PostgreSQL support for Vercel production).

---

## Features

- **Editorial Fashion Storefront**: Black, white, and warm beige aesthetic with responsive navigation, featured drops, bestsellers, customer reviews, and newsletter signup.
- **Shop & Catalog**: 6 curated categories (Oversized, Classic, Graphic, Anime, Minimalist, Couple T-Shirts), live search, category filters, price sorting, wishlist, and product reviews.
- **Interactive T-Shirt Customization Studio**: HTML5 Canvas editor with front & back views, garment color & size selection, PNG/JPG/JPEG artwork upload, custom typography (font & color), drag-to-reposition, resize slider, layer removal, and live pricing.
- **Cart & Checkout**: Persistent cart for guests and signed-in users, custom design front/back previews, Cash on Delivery (COD) checkout, and payment-gateway-ready order schema.
- **Authentication**: Email & password registration/login with `bcryptjs` hashing and JWT authentication.
- **Protected Admin Dashboard**: Sales & inventory statistics, product CRUD, category management, order status updates, and customer directory.

---

## Local Installation

1. **Prerequisites**: Node.js `>= 22.5.0` (uses built-in `node:sqlite` for zero-config local SQLite).
2. **Install dependencies**:
   ```bash
   npm install
   ```
3. **Configure environment** (optional for local dev):
   ```bash
   cp .env.example .env
   ```
   Leave `DATABASE_URL` empty to use local SQLite (`./data/aself_craft.sqlite`).
4. **Seed & start the server**:
   ```bash
   npm start
   ```
   The server automatically creates all tables and seeds sample categories, products, a demo customer, and an admin account on first boot.
5. **Open in browser**: `http://localhost:3000`

### Default Credentials
- **Demo Customer**: `alex@example.com` / `Customer@123`
- **Admin Dashboard** (`/admin`): `admin@aselfcraft.com` / `Admin@123456`

---

## Testing

Run the automated end-to-end API test suite:
```bash
npm test
```

---

## Production Deployment (Vercel)

Because Vercel serverless functions have an ephemeral filesystem, do **not** rely on local SQLite or local disk uploads in production:

1. **Database**: Provision a managed PostgreSQL database on **Neon** or **Supabase**, and set `DATABASE_URL` in Vercel Environment Variables. The app automatically switches from SQLite to PostgreSQL when `DATABASE_URL` is present.
2. **Image Storage**: Create a **Cloudinary** account and set `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` in Vercel Environment Variables.
3. **Security**: Set a strong `JWT_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD` in Vercel Environment Variables.
4. **Deploy**:
   ```bash
   npx vercel --prod
   ```
   `vercel.json` routes all `/api/*` requests and clean page URLs through `/api/index.js`.

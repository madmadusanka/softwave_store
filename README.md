# Softwave Online Shop (Medusa v2 + Next.js + WhatsApp Checkout)

Full-stack e-commerce store for **Softwave** built on **Medusa v2** (`server/`) and **Next.js App Router** (`storefront/`), featuring LKR pricing, custom-quote workflows, product configuration, and a WhatsApp Bot checkout + staff takeover system.

## Features Implemented

### Storefront (`storefront/`)
- **Browse, Search & Filter**: Covers all 6 required Softwave categories (`Business Cards & Stationery`, `Marketing Materials`, `Books`, `Packaging`, `Signage`, `Personalised Gifts`), keyword search, and Standard LKR vs Custom Quote filters.
- **Product Configurator**: Product photos, Medusa variant options (`Print Sides`, `Finish`, `Binding`, `Material`, `Size`, `Colour`), quantity tiers with enforced minimum quantities, personalisation text, and Artwork vs Design Support selection.
- **Editable Cart & Order Review**: Multi-item cart with **Edit Selections** and **Remove**, LKR totals, `"Quote required"` badges for custom jobs, and explicit breakdown of what is included in the displayed total.
- **Continue on WhatsApp**: Saves the cart in Medusa (`POST /store/whatsapp-orders`), generates a unique order reference (`SW-YYYY-XXXX`), and opens WhatsApp (`wa.me`) with a prefilled message containing the reference.
- **WhatsApp Bot Checkout & Simulator (`/whatsapp-bot`)**: Retrieves the saved order by reference, summarises exact items/quantities/options without re-entry, collects only missing details (artwork link, required date, delivery vs pickup, delivery address), calculates LKR total + delivery fee, guides payment (`Order confirmed`), or routes custom jobs to the responsible team (`Quote requested`).

### Medusa Backend & Admin (`server/`)
- **Custom Module (`src/modules/whatsapp-order`)**: Persists `WhatsAppOrder` records, order references, bot state machine (`bot-engine.ts`), conversation history, responsible brand, and staff takeover state.
- **Store & Webhook APIs**:
  - `POST /store/whatsapp-orders` — Save cart & generate order reference + `wa.me` link.
  - `GET /store/whatsapp-orders/:reference` — Retrieve order status & conversation.
  - `GET / POST /whatsapp-webhook` — Meta WhatsApp Cloud API verification & incoming message handler (also powers the built-in Bot Simulator).
- **Admin APIs & Medusa Admin UI Extensions**:
  - **WhatsApp Orders Route (`src/admin/routes/whatsapp-orders/page.tsx`)**: Inspect customer selections, WhatsApp reference, responsible brand, status, and **Take Over Conversation** with live staff replies.
  - **Product Print Settings Widget (`src/admin/widgets/product-print-config.tsx`)**: Manage minimum quantities, `"Quote required"` mode, quantity tiers, responsible brand, and availability directly on each Medusa product.

## Local Setup

1. **Start PostgreSQL** (via Docker or local Postgres):
   ```bash
   docker compose up -d
   ```

2. **Configure environment variables**:
   ```bash
   cp server/.env.example server/.env
   cp storefront/.env.example storefront/.env.local
   ```

3. **Run Medusa database migrations & seed Softwave catalog**:
   ```bash
   cd server
   npx medusa db:migrate
   npm run seed
   ```
   Copy the logged **Publishable API Key** into `storefront/.env.local` as `NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY`.

4. **Create a Medusa Admin user**:
   ```bash
   cd server
   npx medusa user -e admin@softwave.local -p supersecret123
   ```

5. **Run both Server & Storefront**:
   ```bash
   npm run dev
   ```
   - Storefront: http://localhost:3000
   - Medusa Admin: http://localhost:9000/app

## Verification Tests
Run the WhatsApp bot state-machine tests (including the 500 double-sided matte-laminated business cards acceptance example):
```bash
npx ts-node -O '{"module":"CommonJS","moduleResolution":"Node"}' server/tests/bot-engine.test.ts
```

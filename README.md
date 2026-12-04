# DESHI MAP — Bhai, Ashepashe kothao ache naki?

Hybrid (বাংলা + English) map site for Bangladesh.

## Landing page layout

1. **Logo, name & tagline** — DESHI MAP / Bhai, Ashepashe kothao ache naki?  (top-right: *Login* — placeholder only, shows "coming soon").
2. **Map** with two filter rows floating over it:
   - **Row 1 (large)** — our own street-shop map on **Mapbox**: স্ট্রিট ফুড (Street Food), থ্রিফটিং শপ (Thrifting Shops), অন্যান্য (Others). Tap one to filter pins, tap again to see all.
   - **Row 2 (small)** — traditional places on the free **Google Maps** embed: Restaurants, Hotels, Hospitals, Pharmacy, Cafes, Grocery, Mobile shops, ATM & Bank, Mosques. Tap again to return to the Mapbox map.
3. **Search box** below the map — **Tavily** web search, then **Gemini** filters and ranks the results into a list (answers in Bangla when you search in Bangla). Results appear right under the search box.

`/search?q=…` links still work: they redirect to `/?q=…#search`.

> Category ids in the database/JSON are still `food-court`, `thrifting`, `others`; only the labels changed (Street Food / Thrifting Shops / Others), so existing Supabase data keeps working.

---

A Next.js app for discovering and comparing public product, restaurant, shop and service listings using web evidence and AI-assisted analysis.

## Stack

- Next.js 15 (App Router), React 19 and TypeScript
- Tavily Search API for public web discovery
- Gemini API for evidence extraction and value ranking
- Vercel for hosting the website and server-side search endpoint

## Run locally

```bash
npm install
cp .env.example .env.local
```

Add your private API keys to `.env.local`, then run:

```bash
npm run dev
```

Open http://localhost:3000.

## Required environment variables

Set these in Vercel Project Settings → Environment Variables (and in `.env.local` for local development):

- `TAVILY_API_KEY`: Tavily Search API key
- `GEMINI_API_KEY`: Google Gemini API key
- `GEMINI_MODEL`: model ID available to your Gemini API key; defaults to `gemini-flash-latest` (falls back to `gemini-2.5-flash` and `gemini-2.0-flash`)

These are server-only variables. Never expose them through `NEXT_PUBLIC_*` variables or commit them to Git.

After adding or changing Vercel environment variables, redeploy the project.

## Search flow

The browser calls `POST /api/search`. The Next.js server route:

1. Sends one basic-depth Tavily search (keeps the first version economical).
2. Passes up to eight search snippets and source URLs to Gemini.
3. Asks Gemini to extract matching options and score value, reliability and evidence confidence.
4. Maps AI-selected source indexes back to the original URLs, so the model cannot invent source links.
5. Returns ranked results to the existing result cards.

The response includes `results` with `name`, `price`, `currency`, `seller`, `location`, scores, advantages, disadvantages, explanation and sources.

## Important limitations

- Search results depend on what the search provider can access publicly. This does not scrape private Facebook groups or bypass platform restrictions.
- A displayed price is only as current as its cited public evidence. Confirm price and availability with the seller.
- Scores are AI estimates based on available evidence, not independently verified ratings.
- The initial version uses one web search and one Gemini analysis per user search. Usage limits and provider charges/free-tier quotas apply.

## Seller maps (`/map`)

Full-page seller maps (Street Food, Thrifting Shops, Others). They use **Mapbox** maps (needs `NEXT_PUBLIC_MAPBOX_TOKEN`, see below). Choosing a category shows **only** that category's pins and list. "Use my location" shows the visitor on the map, sorts the list nearest-first and enables a 1 / 3 / 5 km filter.

### Adding sellers

Edit `data/sellers.json` (in GitHub: open the file → pencil icon → commit). Vercel redeploys automatically. Each entry:

```json
{
  "id": "unique-id",
  "name": "Shop or place name",
  "category": "food-court",
  "lat": 23.7808,
  "lng": 90.4167,
  "area": "Banani",
  "address": "optional",
  "description": "optional",
  "hours": "optional",
  "phone": "optional",
  "tags": ["optional", "tags"]
}
```

- `category` must be one of `food-court` (shown as Street Food), `thrifting`, `others`.
- `id` must be unique. Entries with an invalid category or coordinates are skipped.
- Get `lat`/`lng`: in Google Maps or on mapbox.com right-click the spot and click the coordinates to copy (first number = lat, second = lng).
- Delete the `SAMPLE` entries once you add real ones.

## Seller accounts, applications and admin (Supabase)

1. Create a project at supabase.com and run `supabase/schema.sql` in the SQL Editor.
2. In Vercel add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (Supabase → Project Settings → API), then redeploy.
3. Keep Authentication → Providers → Email → **Confirm email ON**.
4. Admin: open `/seller`, sign up as `mail.sranik@gmail.com` with your chosen password and confirm the email. Then use `/admin`. Admins are the emails in the `admins` table.

Sellers sign up at `/seller` and submit shops (status `pending`). The admin approves or rejects them at `/admin`; approved shops show on `/map`. Security is enforced by Row Level Security in the database, not by the pages.

## Mapbox setup

1. Create a free account at mapbox.com and copy your **public** access token (starts with `pk.`) from the Tokens page.
2. In the token's settings add **URL restrictions** (your Vercel domain and `http://localhost:3000`) so nobody else can use your quota. Never use a secret `sk.` token in this project.
3. In Vercel → Project → Settings → Environment Variables add `NEXT_PUBLIC_MAPBOX_TOKEN` (Production, Preview and Development), then redeploy. Optional: `NEXT_PUBLIC_MAPBOX_STYLE`, for example `mapbox://styles/mapbox/light-v11`.
4. Run `npm install` locally once (adds `mapbox-gl`).

Sellers drop their shop pin on the Mapbox map at `/seller` (tap the map or drag the pin). On the home page, the Google filter row (Restaurants, Hotels, Hospitals…) uses the free Google Maps embed and needs no key.

## If the admin cannot approve shops

Run `supabase/fix-admin-approval.sql` once in the Supabase SQL Editor. The admin page also shows the real database error if an approval fails.

## Directions and Google Maps (optional key)

- Directions run inside the site on our Mapbox map (route line, steps, live follow). The panel also has a **Google** tab that embeds Google's route, and a small "Open in Google Maps" link.
- The Google tab and the Google filter row work without a key. For Google's official embed, create a key in Google Cloud with only the **Maps Embed API** enabled, restrict it to your site's URL, and add `NEXT_PUBLIC_GOOGLE_EMBED_KEY` in Vercel. The Maps Embed API is free.
- Google's embed cannot show a live blue dot, so the Google view draws a "You" dot at the centre of the map. It hides after the visitor drags the map, and "Back to my location" brings it back.

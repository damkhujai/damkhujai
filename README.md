# Deshi Maps — ভাই, আশেপাশে কোথাও আছে নাকি?

A Bangla + English map of street food, thrifting shops and everyday places in Bangladesh.

This build is a **contest-safe, fully fake-data version**: no database, no external APIs for data, no search or generation services. Every shop, review, rating, member and leaderboard entry is plain data that you control from the admin portal.

## Run it

```bash
npm install
cp .env.example .env.local   # add NEXT_PUBLIC_MAPBOX_TOKEN
npm run dev
```

Open http://localhost:3000. The admin portal is at `/admin` (default password `deshimaps`; set `NEXT_PUBLIC_ADMIN_PASSWORD` to change it).

## Environment variables (all optional except the Mapbox token)

| Variable | What it does |
| --- | --- |
| `NEXT_PUBLIC_MAPBOX_TOKEN` | Public Mapbox token for the map and in-app directions |
| `NEXT_PUBLIC_MAPBOX_STYLE` | Optional Mapbox style URL |
| `NEXT_PUBLIC_GOOGLE_EMBED_KEY` | Optional Google Maps Embed key (works without one) |
| `NEXT_PUBLIC_ADMIN_PASSWORD` | Password for `/admin` (default `deshimaps`) |

## What the admin portal does (`/admin`)

- **Fake data** — add 5 / 10 / any number of fake shops, fake member contributions (members add shops, write reviews, give ratings and move the leaderboard) and fake reviews, in one click. "Remove all fake data" clears them.
- **Shops** — add, edit, hide or delete shops. Set the star rating and review count shown for each shop, or leave them empty to use the average of its reviews.
- **Reviews** — write reviews by hand or generate a batch for one shop (pick the typical star rating).
- **Leaderboard** — insert a person with any number of points, shops, reviews and ratings; give custom titles; delete entries.
- **Bidding** — weekly advertising bids in taka. Add bidding windows (Saturday to Friday), add fake bids (count + top amount, e.g. 10 bids with a top of ৳2,000), add a bid by hand, delete bids. Starter windows: 05.12.26–11.12.26 (10 fake bids, top ৳2,000) and 12.12.26–18.12.26 (5 fake bids, top ৳1,500).
- **Advertisement** — the look of the banner under the map and on the leaderboard (button, link, emoji, colour). The banner always shows the shop with the highest bid of the current week.
- **Pages** — create extra pages (`/p/your-address`), show them in the menu, publish or keep as draft.
- **Filters & text** — choose which vendor types and Google place filters appear in the map's Filter drawer, turn "See more" on or off, edit the tagline.
- **Publish / backup** — export, import, reset.

## Business idea: weekly ad bidding

- Both sellers and general people can list shops on the map (each shop has a *Listed by* tag in the admin).
- Shop owners bid money, in taka, each week (Saturday to Friday) for the advertisement banner. The page is `/bidding`.
- The highest bid of the week gets the banner. Its money is split **75% profit** and **25% prizes**: the week's top 3 contributors on the leaderboard each get a voucher for free products from that shop.
- Only the winning bid is counted for the split. Change `SHARE` in `lib/bidding.ts` to change the 75 / 25.

## How the data works (no database)

The starting data is generated in code (`lib/fake.ts`) unless `data/site.json` contains a snapshot. Admin edits are saved in the **admin's browser** (localStorage). To show your edits to every visitor:

1. `/admin` → **Publish / backup** → **Download site.json**
2. Replace `data/site.json` in the project with that file and commit it
3. Vercel redeploys and everyone sees the new data

## Using one domain

`next.config.ts` redirects old deployment addresses (`damkhujai-….vercel.app`) to `https://deshimaps.vercel.app` in production, and `lib/site.ts` holds the canonical URL.

## Starter data

- 1,700 shops: 1,000 centred on about 25 cities (Dhaka, Chattogram, Sylhet, Rajshahi, Khulna, Barishal, Rangpur, Mymensingh, Cox's Bazar and more), plus 2,200 more at random coordinates across all 64 districts, some sharing a name with another shop ("… ভাইয়ের চানাচুর ২"). Every shop has a vendor type, and the type gives it its map icon. Shops without a type are removed automatically, and the admin must pick a type for every shop.
- A leaderboard of 50 people. Sakib Al Hasan is number 1. Titles follow the ladder: এলাকায় নতুন → এলাকার ছোট ভাই → এলাকার বড় ভাই → নাম তো শুনা হি হোগা. Only the top 4 hold the last title; everyone else is বড় ভাই or ছোট ভাই. Faces are drawn in code (lib/profiles.ts, components/Avatar.tsx), handed out at random, and the first ten places always have male faces.
- The map draws the 150 nearest shops at a time. Use Filter → শহর to jump to another city.
- Visitor **Log in** is in the menu but intentionally does not work (no accounts, no database).

# DAMKHUJ AI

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

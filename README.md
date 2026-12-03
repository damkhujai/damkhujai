# DAMKHUJ AI — Frontend

A responsive Next.js frontend for DAMKHUJ AI, a value-discovery platform that compares public listings and evidence to help people make better buying decisions.

## Stack

- Next.js 15 (App Router)
- React 19 + TypeScript
- Lucide icons

## Run locally

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Set `NEXT_PUBLIC_API_BASE_URL` in `.env.local` to the URL of your backend (default: `http://localhost:8000`).

## Backend contract

The search form sends:

```json
{
  "query": "best pizza under 500 taka",
  "location": "Dhaka, Bangladesh",
  "currency": "BDT"
}
```

to `POST /api/search`.

Expected response:

```json
{
  "search_id": "search_123",
  "status": "completed",
  "results": [
    {
      "id": "item_1",
      "name": "Example option",
      "price": 450,
      "currency": "BDT",
      "seller": "Example seller",
      "location": "Dhaka",
      "value_score": 88,
      "reliability_score": 82,
      "evidence_confidence": 76,
      "advantages": ["Good value"],
      "disadvantages": ["Confirm current price"],
      "explanation": "Why this option is worth considering.",
      "sources": [{ "name": "Source", "url": "https://example.com" }]
    }
  ]
}
```

The frontend currently expects the endpoint to return completed results in one response. If your backend uses a queued/polling workflow or different field names, update `lib/api.ts` and the result mapping accordingly.

## Security

- Never put Gemini, Tavily, or other private API keys in frontend code or any `NEXT_PUBLIC_*` variable.
- Keep provider keys in the backend environment only.
- Do not commit `.env.local`.

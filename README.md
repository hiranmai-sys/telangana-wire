# Telangana Wire

A small Express app: static frontend in `public/index.html`, one backend
route (`POST /api/report`) that calls the Gemini API (`gemini-2.5-flash`)
with Google Search grounding and returns a Telangana-only
political/governance/breaking digest from Sakshi, Eenadu, TV9 Telugu,
Nava Telangana, and Andhra Jyothy.

The API key lives only on the server — never in the browser.

## Run locally

```bash
npm install
cp .env.example .env   # then paste your real key into .env
export $(cat .env | xargs)   # or use a tool like `dotenv`
npm start
```

Visit http://localhost:3000

## Deploy on Render

1. Push this folder to a GitHub repo.
2. On [render.com](https://render.com) → **New +** → **Web Service** → connect the repo.
3. Settings:
   - **Build Command:** `npm install`
   - **Start Command:** `node server.js`
   - **Instance Type:** Free is fine for light use.
4. Under **Environment**, add:
   - `GEMINI_API_KEY` = your key from [aistudio.google.com](https://aistudio.google.com/apikey)
5. Deploy. Render gives you a public URL like `https://telangana-wire.onrender.com`.

## Deploy on Vercel / Railway / Fly.io instead

Any of these work the same way — they just need:
- Node 18+
- `GEMINI_API_KEY` set as an environment variable
- `npm start` as the run command

On Vercel specifically, convert `server.js`'s route into a serverless
function at `api/report.js` instead of an Express server, since Vercel
doesn't run a long-lived process.

## Notes

- Get a free key at [Google AI Studio](https://aistudio.google.com/apikey) — no credit card
  required. The free tier (as of mid-2026) covers Gemini 2.5 Flash with
  Google Search grounding included in the same free daily quota — fine for
  occasional/personal use, but Google may use free-tier prompts to improve
  its products, unlike the paid tier.
- Eenadu's site blocks automated scraping (robots.txt), so its stories will
  surface indirectly through search rather than direct site access — same
  constraint any external tool would hit.
- To make it *update itself* rather than only on click, add a scheduled job
  (e.g. Render's Cron Jobs, or `node-cron` inside `server.js`) that calls
  the same logic every N hours and caches the result, so visitors get an
  instant cached page instead of waiting ~10-20s for a fresh model+search call.

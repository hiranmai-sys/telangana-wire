import express from "express";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
app.use(express.json());

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
app.use(express.static(path.join(__dirname, "public")));

const ALL_SOURCES = ["Sakshi", "Eenadu", "TV9 Telugu", "Nava Telangana", "Andhra Jyothy"];

app.post("/api/report", async (req, res) => {
  const sources = Array.isArray(req.body.sources) && req.body.sources.length
    ? req.body.sources
    : ALL_SOURCES;
  const sourceList = sources.join(", ");
  const todayStr = req.body.todayStr || new Date().toLocaleDateString("en-IN", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
  });

  const prompt = `You are a news desk assistant. Use web search to find TODAY'S (${todayStr}, India) news about Telangana state, drawing specifically from these Telugu outlets: ${sourceList}. Search each outlet by name plus "Telangana news today" and similar queries.

Return ONLY valid JSON (no markdown fences, no commentary before or after) matching exactly this shape:
{
  "generated_at": "human readable IST timestamp",
  "political": [ { "headline": "short English headline", "source": "one of: ${sourceList}", "summary": "one plain-English sentence, neutral tone, no quoted text from the article", "time": "e.g. 2h ago or a time" } ],
  "governance": [ { "headline": "...", "source": "...", "summary": "...", "time": "..." } ],
  "breaking": [ { "headline": "...", "source": "...", "summary": "...", "time": "..." } ]
}

Rules:
- "political" = party politics, elections, statements by politicians, BRS/Congress/BJP/AIMIM activity, legislature.
- "governance" = government schemes, administration, policy, GOs, welfare programs, bureaucracy, court/regulatory action involving the state government.
- "breaking" = urgent/just-in items: accidents, crime, weather alerts, sudden developments.
- 3 to 5 items per category, Telangana-specific only, dated today where possible.
- Never copy verbatim sentences from any article; paraphrase everything in your own words.
- If you cannot find enough items for a category, return fewer items rather than inventing news.
- Do not wrap the JSON in backticks.`;

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: "missing_api_key", detail: "GEMINI_API_KEY is not set on the server." });
  }

  const MODEL = "gemini-3.5-flash";

  try {
    const upstream = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": process.env.GEMINI_API_KEY
        },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          tools: [{ google_search: {} }]
        })
      }
    );

    if (!upstream.ok) {
      const errText = await upstream.text();
      return res.status(upstream.status).json({ error: "gemini_error", detail: errText });
    }

    const data = await upstream.json();

    // Gemini returns candidates[0].content.parts[].text — pull out the text parts
    // and try to parse the JSON the prompt asked for. Fall back to raw text
    // (stripping ```json fences if the model added them anyway) so the frontend
    // always gets something usable.
    const parts = data?.candidates?.[0]?.content?.parts || [];
    const rawText = parts.map(p => p.text || "").join("\n").trim();
    const cleaned = rawText.replace(/^```json\s*/i, "").replace(/```\s*$/i, "").trim();

    try {
      const parsed = JSON.parse(cleaned);
      res.json(parsed);
    } catch {
      res.status(502).json({ error: "unparseable_response", detail: cleaned });
    }
  } catch (err) {
    res.status(500).json({ error: "upstream_failed", detail: String(err) });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Telangana Wire listening on port ${PORT}`));

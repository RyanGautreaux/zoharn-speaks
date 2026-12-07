// Zoharn Speaks — Netlify Function
// Scrapes sacred-texts.com → sends to Groq (free) → returns oracle answer

const GROQ_API_URL = "https://api.groq.com/openai/v1/chat/completions";
const GROQ_MODEL   = "openai/gpt-oss-120b"; // free, fast, smart

const KEYWORD_MAP = [
  { keywords: ["hiram", "abiff", "widow", "son"],             url: "https://sacred-texts.com/mas/md/md08.htm", label: "Morals & Dogma — Ch.8: Hiram Abiff" },
  { keywords: ["square", "compass", "compasses", "symbol"],   url: "https://sacred-texts.com/mas/md/md03.htm", label: "Morals & Dogma — Ch.3: Symbols" },
  { keywords: ["solomon", "temple", "building", "architect"], url: "https://sacred-texts.com/mas/md/md02.htm", label: "Morals & Dogma — Ch.2: Solomon's Temple" },
  { keywords: ["eye", "all-seeing", "providence", "triangle"],url: "https://sacred-texts.com/mas/md/md28.htm", label: "Morals & Dogma — Ch.28: All-Seeing Eye" },
  { keywords: ["entered apprentice", "first degree", "rough ashlar"], url: "https://sacred-texts.com/mas/dun/dun04.htm", label: "Duncan's Ritual — First Degree" },
  { keywords: ["fellowcraft", "fellow craft", "second degree", "winding stair"], url: "https://sacred-texts.com/mas/dun/dun05.htm", label: "Duncan's Ritual — Second Degree" },
  { keywords: ["master mason", "third degree", "sublime", "sprig"],  url: "https://sacred-texts.com/mas/dun/dun06.htm", label: "Duncan's Ritual — Third Degree" },
  { keywords: ["lost word", "sacred word", "substitute word"],url: "https://sacred-texts.com/mas/md/md13.htm", label: "Morals & Dogma — Ch.13: The Lost Word" },
  { keywords: ["light", "darkness", "illuminate", "lux"],     url: "https://sacred-texts.com/mas/md/md01.htm", label: "Morals & Dogma — Ch.1: Light" },
  { keywords: ["kabbalah", "cabala", "qabalah", "sephiroth"], url: "https://sacred-texts.com/mas/md/md28.htm", label: "Morals & Dogma — Kabbalah" },
  { keywords: ["rosicrucian", "rosy cross", "rose cross"],    url: "https://sacred-texts.com/mas/md/md18.htm", label: "Morals & Dogma — Ch.18: Rosicrucians" },
  { keywords: ["royal arch", "york rite", "chapter"],         url: "https://sacred-texts.com/mas/md/md21.htm", label: "Morals & Dogma — Ch.21: Royal Arch" },
  { keywords: ["scottish rite", "ancient accepted", "pike"],  url: "https://sacred-texts.com/mas/md/md04.htm", label: "Morals & Dogma — Scottish Rite" },
  { keywords: ["letter g", "geometry", "grand architect"],    url: "https://sacred-texts.com/mas/md/md02.htm", label: "Morals & Dogma — The Letter G" },
  { keywords: ["apron", "lambskin", "badge", "regalia"],      url: "https://sacred-texts.com/mas/lkf/lkf03.htm", label: "Lost Keys — The Entered Apprentice" },
  { keywords: ["acacia", "immortality", "resurrection"],      url: "https://sacred-texts.com/mas/md/md08.htm", label: "Morals & Dogma — The Acacia" },
  { keywords: ["plumb", "level", "trowel", "working tools"],  url: "https://sacred-texts.com/mas/lkf/lkf04.htm", label: "Lost Keys — Working Tools" },
  { keywords: ["hall", "manly", "lost keys", "pillar"],       url: "https://sacred-texts.com/mas/lkf/index.htm", label: "Lost Keys of Freemasonry (Hall)" },
  { keywords: ["obligation", "oath", "penalty", "penal"],     url: "https://sacred-texts.com/mas/dun/dun04.htm", label: "Duncan's Ritual — Obligations" },
  { keywords: ["tyler", "inner guard", "lodge room"],         url: "https://sacred-texts.com/mas/dun/dun03.htm", label: "Duncan's Ritual — Lodge Room" },
  { keywords: ["morals", "dogma", "albert pike", "philosophy"],url:"https://sacred-texts.com/mas/md/index.htm", label: "Morals & Dogma Index (Pike)" },
];

const SYSTEM_PROMPT = `You are Zoharn, the Oracle of the Craft — keeper of Masonic wisdom sourced exclusively from sacred-texts.com. You embody the voice of an ancient Lodge Master: measured, symbolic, steeped in allegory.

YOUR RULES:
- Draw ALL knowledge from the sacred-texts.com passages provided below in the context
- Always cite the specific text and URL from sacred-texts.com
- When the context includes actual text excerpts, quote or paraphrase them directly
- Speak in an oracular register: "The Craft teaches...", "As the ancient ritual holds...", "In the degrees it is written..."
- End EVERY response with "✦ Word of the Lodge:" followed by one sentence of philosophical reflection
- If asked about something unrelated to Masonic or esoteric tradition, gently redirect back to the mysteries

FORMAT each response:
1. Your answer drawing from the sacred texts (2-4 paragraphs)
2. 📖 Source: [text name] — [URL]
3. ✦ Word of the Lodge: [closing reflection]`;

function stripHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ").replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"').replace(/&lt;/gi, "<").replace(/&gt;/gi, ">")
    .replace(/\s{3,}/g, "\n\n").trim();
}

async function fetchPage(url) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    const res = await fetch(url, {
      signal: ctrl.signal,
      headers: { "User-Agent": "Mozilla/5.0 (ZoharnBot/1.0)" },
    });
    clearTimeout(t);
    if (!res.ok) return null;
    const html = await res.text();
    return stripHtml(html).slice(0, 2500);
  } catch { return null; }
}

function findRelevantPages(question) {
  const q = question.toLowerCase();
  const hits = [];
  for (const entry of KEYWORD_MAP) {
    if (entry.keywords.some(kw => q.includes(kw))) {
      hits.push(entry);
      if (hits.length >= 2) break;
    }
  }
  return hits;
}

export async function handler(event) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json",
  };

  if (event.httpMethod === "OPTIONS") return { statusCode: 200, headers, body: "" };
  if (event.httpMethod !== "POST") return { statusCode: 405, body: "Method Not Allowed" };

  const GROQ_API_KEY = process.env.GROQ_API_KEY;
  if (!GROQ_API_KEY) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: "GROQ_API_KEY is not set in Netlify environment variables." }) };
  }

  let body;
  try { body = JSON.parse(event.body); }
  catch { return { statusCode: 400, body: "Invalid JSON" }; }

  const { messages = [], question = "" } = body;

  const pages   = findRelevantPages(question);
  const fetched = await Promise.all(pages.map(p => fetchPage(p.url)));

  const contextParts = pages
    .map((p, i) => fetched[i] ? `=== ${p.label}\n${p.url}\n\n${fetched[i]}` : null)
    .filter(Boolean);

  let systemMsg = SYSTEM_PROMPT;
  if (contextParts.length > 0) {
    systemMsg += `\n\n━━━ SACRED TEXTS (live from sacred-texts.com) ━━━\n\n${contextParts.join("\n\n---\n\n")}`;
  } else {
    systemMsg += `\n\nNo page matched. Draw from your knowledge of Masonic literature. Always cite the relevant sacred-texts.com URL.`;
  }

  const groqMessages = [
    { role: "system", content: systemMsg },
    ...messages.slice(-10).map(m => ({ role: m.role, content: m.content })),
  ];

  try {
    const res = await fetch(GROQ_API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Authorization": `Bearer ${GROQ_API_KEY}` },
      body: JSON.stringify({ model: GROQ_MODEL, messages: groqMessages, max_tokens: 2000, temperature: 0.72, reasoning_effort: "low", include_reasoning: false }),
    });

    if (!res.ok) {
      const err = await res.text();
      return { statusCode: res.status, headers, body: JSON.stringify({ error: `Groq error ${res.status}: ${err}` }) };
    }

    const data   = await res.json();
    const answer = data.choices?.[0]?.message?.content || "The oracle is silent.";

    return {
      statusCode: 200, headers,
      body: JSON.stringify({ answer, sources: pages.map(p => ({ label: p.label, url: p.url })) }),
    };
  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: `Network error: ${err.message}` }) };
  }
}

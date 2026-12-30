const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, app: "TECH APP", aiConfigured: Boolean(process.env.OPENAI_API_KEY) });
});

app.post("/api/design", async (req, res) => {
  const { brief } = req.body || {};
  if (typeof brief !== "string" || brief.trim().length < 10) {
    return res.status(400).json({ error: "Please describe the building in at least 10 characters." });
  }
  if (!process.env.OPENAI_API_KEY) {
    return res.status(503).json({ error: "AI is not connected yet. The app is online, but its private AI key still needs to be configured." });
  }
  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        instructions: "You are TECH APP, an architectural concept assistant. Give practical conceptual guidance, identify assumptions, and clearly state that outputs are not construction documents and require review by licensed local professionals.",
        input: brief.trim()
      })
    });
    const data = await response.json();
    if (!response.ok) {
      return res.status(response.status).json({ error: data.error?.message || "The AI service could not complete this request." });
    }
    const answer = data.output_text || (data.output || []).flatMap(x => x.content || []).map(x => x.text || "").join("\n");
    res.json({ answer: answer || "No design response was returned. Please try again." });
  } catch (_error) {
    res.status(500).json({ error: "The AI service is temporarily unavailable. Please try again." });
  }
});

app.get("*", (_req, res) => res.sendFile(path.join(__dirname, "public", "index.html")));

app.listen(PORT, "0.0.0.0", () => console.log(`TECH APP listening on ${PORT}`));

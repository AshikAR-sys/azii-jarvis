// Azii Jarvis — free NVIDIA proxy (Vercel serverless, Hobby free tier)
// Browser direct-a NVIDIA call panna CORS block aagum; indha proxy server-side forward pannum.
// User key request-la mattum varum, log/store panna maatom. Paid model allow panna maatom.
const ALLOWED_MODELS = new Set([
  "nvidia/nemotron-3-ultra-550b-a55b",
  "nvidia/nemotron-3.5-lightning-30b-a3b",
  "nvidia/nemotron-3.5-super-vl-120b-a12b"
]);

module.exports = async (req, res) => {
  if (req.method !== "POST") {
    res.status(405).json({ error: "POST mattum dhaan Ashik" });
    return;
  }
  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch (e) { body = null; }
  }
  if (!body || body.provider !== "nvidia") {
    res.status(400).json({ error: "provider nvidia mattum dhaan" });
    return;
  }
  const key = typeof body.key === "string" ? body.key.trim() : "";
  const model = typeof body.model === "string" ? body.model : "";
  const messages = Array.isArray(body.messages) ? body.messages : null;
  if (!key) { res.status(401).json({ error: "key illa" }); return; }
  if (!ALLOWED_MODELS.has(model)) {
    res.status(400).json({ error: "indha model free allowlist-la illa" });
    return;
  }
  if (!messages || !messages.length || messages.length > 30) {
    res.status(400).json({ error: "messages sari illa" });
    return;
  }
  const maxTokens = Math.min(Math.max(parseInt(body.max_tokens, 10) || 800, 1), 4000);
  const temperature = typeof body.temperature === "number" ? body.temperature : 0.5;
  try {
    const upstream = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": "Bearer " + key
      },
      body: JSON.stringify({ model, messages, max_tokens: maxTokens, temperature, chat_template_kwargs: { enable_thinking: false } })
    });
    const text = await upstream.text();
    res.status(upstream.status);
    res.setHeader("Content-Type", "application/json");
    res.send(text);
  } catch (e) {
    res.status(502).json({ error: "NVIDIA reach panna mudiyala" });
  }
};

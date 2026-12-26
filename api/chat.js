// Azii Jarvis — free NVIDIA proxy (Vercel serverless, Hobby free tier)
// Browser direct-a NVIDIA call panna CORS block aagum; indha proxy server-side forward pannum.
// User key request-la mattum varum, log/store panna maatom. Paid model allow panna maatom.
const FALLBACK_MODEL = "nvidia/nemotron-3-nano-30b-a3b";
const ALLOWED_MODELS = new Set([
  FALLBACK_MODEL,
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
  if (!/^nvapi-[A-Za-z0-9_-]{20,250}$/.test(key)) { res.status(401).json({ error: "key illa" }); return; }
  if (!ALLOWED_MODELS.has(model)) {
    res.status(400).json({ error: "indha model free allowlist-la illa" });
    return;
  }
  if (!messages || !messages.length || messages.length > 30 || messages.some(m => !m || !["system","user","assistant"].includes(m.role) || typeof m.content !== "string" || m.content.length > 16000) || JSON.stringify(messages).length > 80000) {
    res.status(400).json({ error: "messages sari illa" });
    return;
  }
  const maxTokens = Math.min(Math.max(parseInt(body.max_tokens, 10) || 800, 1), 1200);
  const temperature = typeof body.temperature === "number" && Number.isFinite(body.temperature) ? Math.max(0, Math.min(body.temperature, 1)) : 0.5;
  res.setHeader("Cache-Control", "no-store");
  async function infer(selectedModel, timeoutMs) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
        method: "POST", headers: {"Content-Type":"application/json","Authorization":"Bearer "+key},
        body: JSON.stringify({model:selectedModel,messages,max_tokens:maxTokens,temperature,chat_template_kwargs:{enable_thinking:false}}),
        signal: controller.signal
      });
      if (!response.ok) return {status: response.status};
      const data = await response.json();
      const content = data?.choices?.[0]?.message?.content;
      if (typeof content !== "string" || !content.trim()) return {status: 502};
      return {status: 200, data: {choices:[{message:{content}}],usage:data.usage}};
    } catch {
      return {status: controller.signal.aborted ? 504 : 502};
    } finally {
      clearTimeout(timeout);
    }
  }

  let result = await infer(model, model === FALLBACK_MODEL ? 15000 : 10000);
  if (model !== FALLBACK_MODEL && [400,403,404,422,500,502,503,504].includes(result.status)) {
    const primaryStatus = result.status;
    result = await infer(FALLBACK_MODEL, 9000);
    if (result.status !== 200 && primaryStatus === 403 && [500,502,503,504].includes(result.status)) result.status = 403;
  }
  if (result.status === 200) return res.status(200).json(result.data);
  console.warn("NVIDIA chat request returned status", result.status);
  const errors={401:"Saved NVIDIA key rejected",403:"NVIDIA access denied for available models",429:"NVIDIA rate limit or quota reached",504:"NVIDIA response timed out",502:"NVIDIA did not return a usable reply"};
  return res.status(result.status).json({error:errors[result.status]||"NVIDIA request failed",status:result.status});
};

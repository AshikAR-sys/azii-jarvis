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

  // Optional SSE path for normal conversation. No paid routes or model changes.
  async function streamInfer(selectedModel, timeoutMs) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), timeoutMs);
    let started = false, total = "", completed = false;
    const onClose = () => { if (!res.writableEnded) ctl.abort(); };
    res.on("close", onClose);
    const emit = obj => res.write("data: " + JSON.stringify(obj) + "\n\n");
    try {
      const upstream = await fetch("https://integrate.api.nvidia.com/v1/chat/completions", {
        method:"POST", headers:{"Content-Type":"application/json","Authorization":"Bearer "+key},
        body:JSON.stringify({model:selectedModel,messages,max_tokens:maxTokens,temperature,stream:true,chat_template_kwargs:{enable_thinking:false}}),
        signal:ctl.signal
      });
      if (!upstream.ok) return {status:upstream.status};
      if (!upstream.body || !String(upstream.headers.get("content-type")).includes("text/event-stream")) {
        const data=await upstream.json();const content=data?.choices?.[0]?.message?.content;
        if(typeof content!=="string"||!content.trim())return {status:502};
        res.status(200).json({choices:[{message:{content}}],usage:data.usage});return {status:200,sent:true};
      }
      const reader=upstream.body.getReader(),decoder=new TextDecoder();let carry="";
      outer: while(true){
        const part=await reader.read();carry+=decoder.decode(part.value||new Uint8Array(),{stream:!part.done});
        const lines=carry.split("\n");carry=lines.pop()||"";if(part.done&&carry){lines.push(carry);carry="";}
        for(const line of lines){
          if(!line.startsWith("data:"))continue;const raw=line.slice(5).trim();
          if(raw==="[DONE]"){completed=true;break outer;}
          let obj;try{obj=JSON.parse(raw)}catch{continue}
          if(obj.error)throw Error("Provider stream error");
          const d=obj.choices?.[0]?.delta?.content;
          if(typeof d==="string"&&d){
            total+=d;
            if(total.length>40000)throw Error("Reply too large");
            if(!started){res.status(200);res.setHeader("Content-Type","text/event-stream; charset=utf-8");res.setHeader("Cache-Control","no-store");started=true;}
            emit({choices:[{delta:{content:d}}]});
          }
          if(obj.choices?.[0]?.finish_reason==="stop"||obj.choices?.[0]?.finish_reason==="length")completed=true;
        }
        if(part.done)break;
      }
      if(!started)return {status:502};
      if(!completed)throw Error("Incomplete stream");
      res.write("data: [DONE]\n\n");res.end();return {status:200,sent:true};
    }catch{
      if(started){if(!res.destroyed){emit({error:"Stream interrupted"});res.end()}return {status:502,sent:true};}
      return {status:ctl.signal.aborted?504:502};
    }finally{clearTimeout(timer);res.off("close",onClose)}
  }
  if(body.stream===true){
    let outcome=await streamInfer(model,model===FALLBACK_MODEL?16000:12000);
    if(outcome.sent||res.destroyed)return;
    if(model!==FALLBACK_MODEL&&[400,403,404,422,500,502,503,504].includes(outcome.status)){
      outcome=await streamInfer(FALLBACK_MODEL,10000);
      if(outcome.sent||res.destroyed)return;
    }
    return res.status(outcome.status).json({error:"NVIDIA stream unavailable",status:outcome.status});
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

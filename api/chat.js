// NVIDIA developer endpoint proxy. No global credentials or provider substitution.
const MODELS=new Set(["nvidia/nemotron-3.5-lightning-30b-a3b"]);
module.exports=async(req,res)=>{
 res.setHeader("Cache-Control","no-store");
 if(req.method!=="POST")return res.status(405).json({error:"POST only"});
 const origin=req.headers.origin;
 if(origin){try{if(new URL(origin).host!==req.headers.host)return res.status(403).json({error:"Invalid origin"})}catch{return res.status(403).json({error:"Invalid origin"})}}
 let b=req.body;if(typeof b==="string"){try{b=JSON.parse(b)}catch{b=null}}
 if(!b||b.provider!=="nvidia"||!MODELS.has(b.model))return res.status(400).json({error:"Free developer text endpoint only"});
 if(typeof b.key!=="string"||!/^nvapi-[A-Za-z0-9_-]{20,250}$/.test(b.key.trim()))return res.status(401).json({error:"Invalid developer key format"});
 if(!Array.isArray(b.messages)||!b.messages.length||b.messages.length>30||JSON.stringify(b.messages).length>32000||b.messages.some(m=>!m||!["system","user","assistant"].includes(m.role)||typeof m.content!=="string"))return res.status(400).json({error:"Invalid or oversized messages"});
 const body={model:b.model,messages:b.messages,max_tokens:Math.min(Math.max(parseInt(b.max_tokens,10)||800,1),1500),temperature:.2,chat_template_kwargs:{enable_thinking:false}};
 try{const r=await fetch("https://integrate.api.nvidia.com/v1/chat/completions",{method:"POST",redirect:"error",headers:{"Content-Type":"application/json",Authorization:"Bearer "+b.key.trim()},body:JSON.stringify(body),signal:AbortSignal.timeout(16000)});
 if(!r.ok)return res.status(r.status===429?429:r.status===401||r.status===403?401:502).json({error:r.status===429?"Free quota reached":"Developer endpoint unavailable"});
 const data=await r.json();const content=data?.choices?.[0]?.message?.content;if(typeof content!=="string"||!content.trim())return res.status(502).json({error:"No final reply"});return res.status(200).json({choices:[{message:{content}}]});
 }catch{return res.status(504).json({error:"NVIDIA timed out or unavailable"})}
}

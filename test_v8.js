const assert=require("node:assert/strict"), vm=require("node:vm"), fs=require("node:fs"), path=require("node:path");
const html=fs.readFileSync(path.join(__dirname,"index.html"),"utf8");
const src=html.match(/<script>\/\* zoha68 budgeted agent team \*\/([\s\S]*?)<\/script>/)[1];
function harness(f, mode="full"){
 const els=new Map(), db=new Map();
 const el=id=>{if(!els.has(id))els.set(id,{value:id==="z68Mode"?mode:"",replaceChildren(){},appendChild(){},append(){},classList:{toggle(){},add(){}},dataset:{}});return els.get(id)};
 const win={__zohaFreeProviders:()=>["nvidia","openrouter"],__zohaRequestFree:f};
 vm.runInNewContext(src,{document:{getElementById:el,createElement:()=>el("new"),querySelectorAll:()=>[],addEventListener(){}},localStorage:{getItem:k=>db.get(k),setItem:(k,v)=>db.set(k,v)},window:win,AbortController,Intl,Date});
 return win.__zohaTeamTest;
}
(async()=>{
 let n=0;let t=harness(async p=>{n++;if(p==="nvidia") throw Error("429");return "ok"});
 await t.run("test");assert.equal(n,3);assert.equal(t.usage().calls,3);assert.match(t.board()[0].status,/Stopped/);
 n=0;t=harness(async()=>{n++;return "ok"});await t.run("test");assert.equal(n,3);assert.match(t.board()[0].status,/Done/);
 n=0;t=harness(async()=>{n++;return "ok"},"quick");await t.run("test");assert.equal(n,1);
 n=0;t=harness((p,m,s)=>new Promise((resolve,reject)=>{n++;s.addEventListener("abort",()=>reject(Error("cancelled")))}));let job=t.run("test");t.cancel();await job;assert.equal(n,1);assert.equal(t.board()[0].status,"Cancelled");
 const handler=require("./api/chat.js");let network=0;
 global.fetch=async(url,o)=>{network++;assert.equal(url,"https://integrate.api.nvidia.com/v1/chat/completions");return {ok:true,json:async()=>({choices:[{message:{content:"test"}}]})}};
 let status;const res={setHeader(){},status(s){status=s;return this},json(x){return x}};
 const body={provider:"nvidia",key:"nvapi-"+"x".repeat(32),model:"not-allowed",messages:[{role:"user",content:"test"}]};
 await handler({method:"POST",headers:{host:"example.test"},body},res);assert.equal(status,400);assert.equal(network,0);
 body.model="nvidia/nemotron-3.5-lightning-30b-a3b";await handler({method:"POST",headers:{host:"example.test"},body},res);assert.equal(status,200);assert.equal(network,1);
 console.log("PASS: team actual-call cap, success, quick, cancellation; proxy allowlist and mocked success");
})().catch(e=>{console.error(e);process.exitCode=1});

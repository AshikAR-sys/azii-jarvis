(function(){
'use strict';
const canvas=document.getElementById('scene'),status=document.getElementById('status'),mic=document.getElementById('mic'),quality=document.getElementById('quality');
const renderer=ZohaCosmos.createRenderer(canvas,(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c});
let theme='aurora',low=true,stream=null,context=null,analyser=null,samples=null,pending=false,raf=0,last=0,ema=20;
const accents={orbit:'#f5d7aa',bloom:'#ffc6ca',aurora:'#b4e4ff'};
let resizeTimer;function resize(){const max=low?1280:1920;const w=Math.max(640,Math.min(max,Math.round(canvas.clientWidth*Math.min(devicePixelRatio||1,1.5))));canvas.width=w;canvas.height=Math.round(w*9/16);draw(performance.now(),true)}
function draw(t,force){if(document.hidden)return;const interval=Math.max(low?45:17,Math.min(150,ema*1.4));if(!force&&t-last<interval)return;last=t;let level=0;if(analyser&&samples){analyser.getFloatTimeDomainData(samples);for(const x of samples)level+=x*x;level=Math.min(1,Math.sqrt(level/samples.length)*5)}
const started=performance.now();renderer.draw(theme,{state:stream?'listening':'ready',level,samples:stream?samples:null,low,time:t/1000,network:navigator.onLine?'Browser online':'Offline',mic:!!stream});ema=.85*ema+.15*(performance.now()-started)}
function loop(t){raf=0;draw(t,false);if(!document.hidden)raf=requestAnimationFrame(loop)}
function resume(){if(!raf&&!document.hidden)raf=requestAnimationFrame(loop)}
function stop(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;if(context)context.close().catch(()=>{});context=null;analyser=null;samples=null;mic.setAttribute('aria-pressed','false');mic.setAttribute('aria-label','Enable microphone visualization');}
mic.onclick=async()=>{if(pending)return;if(stream){stop();status.textContent='Microphone off.';return}if(!navigator.mediaDevices?.getUserMedia){status.textContent='Microphone unavailable in this browser.';return}
pending=true;mic.disabled=true;try{stream=await navigator.mediaDevices.getUserMedia({audio:true});context=new (window.AudioContext||window.webkitAudioContext)();await context.resume();analyser=context.createAnalyser();analyser.fftSize=1024;context.createMediaStreamSource(stream).connect(analyser);samples=new Float32Array(analyser.fftSize);mic.setAttribute('aria-pressed','true');mic.setAttribute('aria-label','Turn microphone off');status.textContent='Microphone active · audio stays in your browser';}catch(e){stop();status.textContent='Microphone access unavailable. Check browser permissions.'}finally{pending=false;mic.disabled=false}};
document.querySelectorAll('[data-theme]').forEach(b=>b.onclick=()=>{theme=b.dataset.theme;document.documentElement.style.setProperty('--accent',accents[theme]);document.querySelectorAll('[data-theme]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));draw(performance.now(),true)});
quality.onclick=()=>{low=!low;quality.textContent=low?'Light mode':'Full quality';quality.setAttribute('aria-pressed',String(low));resize()};
document.getElementById('fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){status.textContent='Fullscreen unavailable in this browser.'}};
window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(resize,150)});document.addEventListener('visibilitychange',()=>{if(document.hidden){if(raf)cancelAnimationFrame(raf);raf=0;stop();status.textContent='Microphone off while preview is hidden.'}else resume()});window.addEventListener('pagehide',stop);
resize();resume();
})();

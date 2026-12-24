/* AZII ZOHA Cosmos: deterministic procedural particles. No image or remote assets.
   Pure rendering core is also used by the offline preview tests. */
(function(root,factory){
  const api=factory(); if(typeof module==='object'&&module.exports)module.exports=api;
  else root.ZohaCosmos=api;
})(typeof window==='undefined'?globalThis:window,function(){
"use strict";
const TAU=Math.PI*2;
const THEMES={
 orbit:{name:"Champagne Gold",rgb:[255,216,165],hot:[255,250,232],cool:[151,172,194],screen:[224,218,207],angle:-.38,ratio:.32},
 bloom:{name:"Rose Cosmos",rgb:[255,138,140],hot:[255,220,205],cool:[198,77,103],screen:[232,205,199],angle:-.28,ratio:.34},
 aurora:{name:"Electric Blue",rgb:[29,162,255],hot:[159,239,255],cool:[100,73,255],screen:[165,218,246],angle:-.48,ratio:.36}
};
function rng(n){return()=>{n=(Math.imul(1664525,n)+1013904223)|0;return(n>>>0)/4294967296}}
function rgba(c,a=1){return 'rgba('+c.join(',')+','+Math.max(0,Math.min(1,a))+')'}
function ellipse(ctx,x,y,a,b,angle,color,width=.8,start=0,end=TAU){
 ctx.beginPath();ctx.ellipse(x,y,a,b,angle,start,end);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function spot(ctx,x,y,r,c,a){const g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(c,a));g.addColorStop(.18,rgba(c,a*.65));g.addColorStop(1,rgba(c,0));ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2)}
function dot(ctx,x,y,r,c,a){ctx.fillStyle=rgba(c,a);ctx.fillRect(x-r/2,y-r/2,r,r)}
function point(t,a,b,rot){return [Math.cos(t)*a*Math.cos(rot)-Math.sin(t)*b*Math.sin(rot),Math.cos(t)*a*Math.sin(rot)+Math.sin(t)*b*Math.cos(rot)]}
function star(ctx,x,y,s,c,a){dot(ctx,x,y,s,c,a);if(s>1.6){spot(ctx,x,y,s*4,c,a*.45);ctx.strokeStyle=rgba(c,a*.53);ctx.lineWidth=.5;ctx.beginPath();ctx.moveTo(x-s*3,y);ctx.lineTo(x+s*3,y);ctx.moveTo(x,y-s*3);ctx.lineTo(x,y+s*3);ctx.stroke()}}
function background(ctx,w,h,p,id){
 ctx.fillStyle='#010205';ctx.fillRect(0,0,w,h);const rnd=rng(71);
 for(let i=0;i<24;i++){const x=rnd()*w,y=rnd()*h;spot(ctx,x,y,h*(.09+rnd()*.23),i%3?p.rgb:p.cool,.021+rnd()*.027)}
 for(let i=0;i<1600;i++){let x=rnd()*w,y=rnd()*h;const s=.35+rnd()**5*1.55;star(ctx,x,y,s*w/1440,i%4===0?p.hot:p.cool,.1+rnd()**2*.6)}
}
function makeGlobe(ctx,size,p,id,low=false){
 const r=size*.405,c=size/2,rnd=rng(159),q=low?.48:1;
 ctx.clearRect(0,0,size,size);
 spot(ctx,c,c,r*1.26,p.rgb,.1);
 const g=ctx.createRadialGradient(c-r*.15,c-r*.12,r*.05,c,c,r);
 g.addColorStop(0,rgba(p.rgb,.008));g.addColorStop(.5,rgba(p.rgb,.026));g.addColorStop(.82,rgba(p.rgb,.09));g.addColorStop(.955,rgba(p.rgb,.12));g.addColorStop(1,rgba(p.hot,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(c,c,r,0,TAU);ctx.fill();
 ctx.globalCompositeOperation='source-over';
 for(let i=0;i<Math.round(52000*q);i++){
  const z=rnd()*2-1,a=rnd()*TAU,lat=Math.sqrt(1-z*z),rr=.95+rnd()*.055;
  const x=lat*Math.cos(a),y=z,dep=lat*Math.sin(a),limb=1-Math.abs(dep);
  const tilt=-.38,px=c+r*rr*(x*Math.cos(tilt)-y*Math.sin(tilt)),py=c+r*rr*(x*Math.sin(tilt)+y*Math.cos(tilt));
  const band=Math.pow(Math.max(0,Math.cos(a*2.4+z*8)),9);
  const shade=.08+.5*limb**2+.15*band+.12*Math.max(0,-x);
  dot(ctx,px,py,.8+rnd()**3*2.65,i%7===0?p.cool:i%3===0?p.hot:p.rgb,Math.min(1,shade*(.65+rnd()*.8)));
 }
 /* Luminous nebular highlights: a few broad soft curves, cached once. */
 ctx.save();ctx.globalCompositeOperation='screen';
 for(let k=0;k<3;k++){
  ctx.shadowColor=rgba(p.rgb,.7);ctx.shadowBlur=r*.035;
  ellipse(ctx,c,c,r*(.965-k*.022),r*(.965-k*.022),0,rgba(p.hot,.23-k*.044),r*(.005+k*.005),-2.6,-.10);
  ellipse(ctx,c,c,r*(.965-k*.022),r*(.965-k*.022),0,rgba(p.rgb,.19-k*.035),r*(.006+k*.008),.5,2.45);
  ellipse(ctx,c,c,r*.91,r*(.51+k*.04),-.60,rgba(p.hot,.16-k*.025),r*.008,.05,2.55);
 }
 ctx.restore();
 /* Bright rim and diagonal twisting streams, sampled into the cached particle texture. */
 for(let i=0;i<Math.round(19500*q);i++){
  const t=rnd()*TAU,arc=Math.pow(Math.max(0,Math.cos(t+1.65)),2)+.65*Math.pow(Math.max(0,Math.cos(t-1.75)),4);
  const rad=r*(.98+(rnd()-.5)*.075),x=c+Math.cos(t)*rad,y=c+Math.sin(t)*rad;
  dot(ctx,x,y,.65+rnd()**3*2.6,i%3?p.hot:p.rgb,(.25+arc*.75)*rnd());
 }
 for(let k=0;k<4;k++)for(let i=0;i<Math.round(6100*q);i++){
  const t=rnd()*TAU,a=t+.06*k,v=point(a,r*(.94+k*.015),r*(.69+k*.025),-.64+k*.11);
  const f=Math.pow(Math.max(0,Math.sin(t-.1)),2)*.95+Math.pow(Math.max(0,-Math.cos(t)),3)*.8;
  const jitter=(rnd()-.5)*r*.075;
  dot(ctx,c+v[0]+jitter,c+v[1]+(rnd()-.5)*r*.062,.8+rnd()**3*2.6,i%3?p.hot:p.rgb,Math.min(1,(.27+f*.85)*rnd()));
 }
 /* Fine winding luminous streams on the sphere (not flat concentric circles). */
 for(let k=0;k<9;k++){
  for(let i=0;i<Math.round(2700*q);i++){
   const t=rnd()*TAU,tilt=-.62+k*.116,rx=r*(.91+.08*rnd()),ry=r*(.30+.07*k),v=point(t,rx,ry,tilt);
   const f=.38+.62*Math.max(0,Math.sin(t*1.1+k*.6));
   dot(ctx,c+v[0]+(rnd()-.5)*r*.045,c+v[1]+(rnd()-.5)*r*.045,.65+rnd()**3*2.0,k%3?p.hot:p.rgb,f*(.25+rnd()*.45));
  }
 }
 for(let i=0;i<Math.round(4300*q);i++){
  const t=rnd()*TAU,bias=(rnd()-.5),rad=r*(.97+Math.abs(bias)**2*.35),x=Math.cos(t)*rad,y=Math.sin(t)*rad;
  dot(ctx,c+x,c+y,.45+rnd()**4*1.2,i%4?p.rgb:p.hot,(1-Math.abs(bias)*1.8)*.36);
 }
 ctx.globalCompositeOperation='source-over';
}
function drawZ(ctx,x,y,R,p,id){
 ctx.save();ctx.translate(x,y);ctx.shadowColor=rgba(p.rgb,.8);ctx.shadowBlur=R*.017;
 const g=ctx.createLinearGradient(-R*.45,-R*.45,R*.45,R*.45);
 g.addColorStop(0,rgba(p.hot,.98));g.addColorStop(.47,rgba(p.rgb,.65));g.addColorStop(.75,rgba(p.hot,.95));g.addColorStop(1,rgba(p.cool,.8));
 if(id==='aurora'){
  const z=[[-.27,-.41],[.42,-.41],[.34,-.27],[-.17,.30],[.43,.30],[.28,.43],[-.44,.43],[-.36,.30],[.15,-.27],[-.44,-.27]];
  ctx.beginPath();z.forEach(([a,b],i)=>i?ctx.lineTo(a*R,b*R):ctx.moveTo(a*R,b*R));ctx.closePath();ctx.strokeStyle=g;ctx.lineWidth=R*.004;ctx.fillStyle=rgba(p.rgb,.02);ctx.fill();ctx.stroke();
  ctx.shadowBlur=0;ctx.strokeStyle=rgba(p.hot,.35);ctx.lineWidth=.7;for(let i=0;i<8;i++){ctx.beginPath();ctx.moveTo((-.26+i*.05)*R,-.4*R);ctx.lineTo((-.43+i*.055)*R,.42*R);ctx.stroke()}
 }else{
  ctx.font='italic '+Math.round(R*(id==='bloom'?.80:.66))+'px "Times New Roman",serif';
  ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeStyle=g;ctx.lineWidth=R*.005;ctx.strokeText('Z',0,R*.025);ctx.fillStyle=rgba(p.hot,.018);ctx.fillText('Z',0,R*.025);
 }
 ctx.restore();
}
function rings(ctx,x,y,R,p,id,time,low,staticOnly=false){
 if(id==='aurora'){
  for(let k=0;k<2;k++)ellipse(ctx,x,y,R*(1.38+k*.075),R*(1.38+k*.075),0,rgba(p.hot,.22+k*.14),.85);
  for(let i=0;i<150;i++){const a=i/150*TAU,rad=R*1.43,l=i%15===0?R*.035:R*.012;ctx.strokeStyle=rgba(p.rgb,i%15===0?.58:.25);ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*rad,y+Math.sin(a)*rad);ctx.lineTo(x+Math.cos(a)*(rad+l),y+Math.sin(a)*(rad+l));ctx.stroke()}
  [0,Math.PI/2,Math.PI,Math.PI*1.5].forEach(a=>{const sx=x+Math.cos(a)*R*1.46,sy=y+Math.sin(a)*R*1.46;star(ctx,sx,sy,2,p.hot,.87)})
 }
 const rand=rng(812);
 for(let j=0;j<(id==='bloom'?5:3);j++){
  const a=R*(1.45+j*.085),b=R*(p.ratio+j*.035);ellipse(ctx,x,y,a,b,p.angle,rgba(p.hot,j===0?.45:.17),j===0?1:.65);
  if(j===0||id==='bloom')for(let i=0;i<(low?350:1000);i++){
   const t=rand()*TAU+time*.035,v=point(t,a*(.97+rand()*.07),b*(.86+rand()*.25),p.angle);
   dot(ctx,x+v[0],y+v[1],.45+rand()**5*1.9,i%4?p.rgb:p.hot,.08+rand()**2*.45);
  }
 }
}
function moving(ctx,x,y,R,p,id,time,low){
 const rand=rng(557);
 for(let i=0;i<3;i++){const a=i*2.14+time*.075,v=point(a,R*1.53,R*.38,p.angle);spot(ctx,x+v[0],y+v[1],R*.05,p.hot,.9);star(ctx,x+v[0],y+v[1],R*.015,p.hot,1)}
 if(id==='bloom'){
  for(let i=0;i<(low?12:23);i++){
   const a=rand()*TAU+time*(.025+rand()*.025),v=point(a,R*(1+rand()*.95),R*(.36+rand()*.55),p.angle),s=R*(.014+rand()**2*.067);
   ctx.save();ctx.translate(x+v[0],y+v[1]);ctx.rotate(a+time*.08);const pg=ctx.createLinearGradient(-s,0,s,s);pg.addColorStop(0,rgba(p.hot,.66));pg.addColorStop(.5,rgba(p.rgb,.82));pg.addColorStop(1,rgba(p.cool,.2));ctx.fillStyle=pg;ctx.beginPath();ctx.moveTo(-s,0);ctx.bezierCurveTo(-s*.2,-s*1.2,s*.9,-s*.55,s*1.35,0);ctx.bezierCurveTo(s*.45,s*.7,-s*.2,s*.45,-s,0);ctx.fill();ctx.restore()
  }
 }
}
function label(ctx,t,x,y,size,color,align='left',font='Segoe UI, Arial, sans-serif'){ctx.font=(size>36&&font.includes('Segoe')?'200 ':'')+size+'px '+font;ctx.textAlign=align;ctx.textBaseline='alphabetic';ctx.fillStyle=color;ctx.fillText(String(t),x,y)}
function line(ctx,x,y,x2,y2,p,a=.34){ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x2,y2);ctx.strokeStyle=rgba(p.screen,a);ctx.lineWidth=.7;ctx.stroke()}
function hud(ctx,w,h,p,id,data){
 const u=h/900,x=w*.034,rx=w*.845,edge=w*.965,c=rgba(p.screen,.9),dim=rgba(p.screen,.54),now=data.date||new Date(),blue=id==='aurora',rose=id==='bloom';
 const time=now.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}),day=now.toLocaleDateString('en-GB',{weekday:'long'}).toUpperCase(),date=now.toLocaleDateString('en-GB',{day:'2-digit',month:'long'}).toUpperCase();
 if(blue||rose){const gap=20*u,len=33*u;for(let i=0;i<4;i++){const xx=i%2?w-gap:gap,yy=i>1?h-gap:gap,dx=i%2?-1:1,dy=i>1?-1:1;line(ctx,xx,yy,xx+dx*len,yy,p,.55);line(ctx,xx,yy,xx,yy+dy*len,p,.55);}}
 const ty=(blue?130:rose?143:103)*u;
 if(blue){label(ctx,'Z O H A',x,46*u,16*u,c);label(ctx,'I N T E L L I G E N C E  S Y S T E M',x,62*u,8*u,dim);label(ctx,'A Z I I  Z O H A   /   6.1',w/2,37*u,10*u,dim,'center');line(ctx,w*.29,33*u,w*.43,33*u,p,.28);line(ctx,w*.57,33*u,w*.71,33*u,p,.28)}
 if(rose){label(ctx,'Z',x,69*u,26*u,c,'left','italic Times New Roman');line(ctx,x,81*u,x+w*.10,81*u,p,.35)}
 label(ctx,time,x,ty,(blue?44:rose?64:70)*u,c,'left',rose?'Times New Roman':'Segoe UI, Arial, sans-serif');
 if(!blue)line(ctx,x,ty+23*u,x+w*.12,ty+23*u,p);
 label(ctx,day,x,ty+(blue?25:49)*u,14*u,c);label(ctx,date,x,ty+(blue?44:70)*u,10*u,dim);
 if(rose){label(ctx,now.getHours()<12?'Good morning.':now.getHours()<18?'Good afternoon.':'Good evening.',x,257*u,17*u,c,'left','Times New Roman');label(ctx,'Personal assistant',x,278*u,11*u,dim)}
 const titleY=(blue?251:67)*u,start=titleY+54*u;
 label(ctx,'S Y S T E M  C H E C K',rx,titleY,11*u,c);line(ctx,rx,titleY+14*u,edge,titleY+14*u,p,.46);
 const m=data.metrics||{},pct=v=>typeof v==='number'?Math.round(v)+'%':'—';
 const rows=blue?[['Core / CPU',pct(m.cpu_percent)],['Memory',pct(m.ram&&m.ram.percent)],['Network',data.network||'—'],['Storage free',m.disk?m.disk.free_gb+' GB':'—'],['Battery',pct(m.battery&&m.battery.percent)],['Voice',data.mic?'ON':'OFF']]:
 rose?[['Core / CPU',pct(m.cpu_percent)],['Network',data.network||'—'],['Battery',pct(m.battery&&m.battery.percent)],['Storage free',m.disk?m.disk.free_gb+' GB':'—']]:
 [['Core / CPU',pct(m.cpu_percent)],['Memory',pct(m.ram&&m.ram.percent)],['Network',data.network||'—'],['Power',pct(m.battery&&m.battery.percent)]];
 rows.forEach(([k,v],i)=>{const yy=start+i*(blue?51:35)*u;label(ctx,k,rx,yy,12*u,c);label(ctx,v,edge,yy,11*u,dim,'right');if(blue||rose)line(ctx,rx,yy+15*u,edge,yy+15*u,p,.18)});
 const micY=h*.86,micR=h*.039;ellipse(ctx,w/2,micY,micR,micR,0,rgba(p.hot,.72),1.05);if(blue){ellipse(ctx,w/2,micY,micR*1.14,micR*1.14,0,rgba(p.rgb,.42),1);spot(ctx,w/2,micY,micR*1.65,p.rgb,.18)}
 ctx.save();ctx.translate(w/2,micY);ctx.strokeStyle=c;ctx.lineWidth=1.6*u;ctx.beginPath();ctx.roundRect(-5*u,-15*u,10*u,22*u,5*u);ctx.stroke();ctx.beginPath();ctx.arc(0,0,10*u,0,Math.PI);ctx.moveTo(0,10*u);ctx.lineTo(0,18*u);ctx.moveTo(-6*u,18*u);ctx.lineTo(6*u,18*u);ctx.stroke();ctx.restore();
 const waveY=h*.925, samples=data.samples;
 for(let i=0;i<55;i++){const a=samples&&samples.length?Math.abs(samples[Math.floor(i*samples.length/55)]):0,xx=w/2+(i-27)*4*u;line(ctx,xx,waveY-(1+a*25)*u,xx,waveY+(1+a*25)*u,p,.16+Math.min(.75,a*2))}
 label(ctx,(data.state||'READY').toUpperCase().split('').join(' '),w/2,h*.958,11*u,c,'center');
 label(ctx,'Z  ·  P E R S O N A L  A I',x,h*.948,10*u,dim);label(ctx,'A Z I I  Z O H A',x,h*.972,9*u,dim);
}
function createRenderer(canvas,makeCanvas){
 const ctx=canvas.getContext('2d');let key='',bg,globe,ringLayer;let smooth=0;
 function draw(id,data={}){
  id=THEMES[id]?id:'aurora';const p=THEMES[id],w=canvas.width,h=canvas.height,low=!!data.low,k=id+'|'+w+'|'+h+'|'+low;
  if(k!==key){key=k;bg=makeCanvas(w,h);background(bg.getContext('2d'),w,h,p,id);const size=low?720:1100;globe=makeCanvas(size,size);makeGlobe(globe.getContext('2d'),size,p,id,low);const rs=low?720:1100;ringLayer=makeCanvas(rs,rs);rings(ringLayer.getContext('2d'),rs/2,rs/2,rs/3.7,p,id,0,low,true)}
  const t=data.time||0,s=data.state||'ready',amp=Math.max(0,Math.min(1,data.level||0));smooth+=(amp-smooth)*.22;
  const x=w*.5,y=h*(id==='aurora'?.48:.45),base=Math.min(h*.286,w*.226),R=base*(1+(s==='listening'||s==='speaking'?smooth*.18:s==='thinking'?-0.035:0)),assemble=data.entrance==null?1:data.entrance;
  ctx.drawImage(bg,0,0);ctx.save();ctx.globalAlpha=s==='sleep'?.28:Math.min(1,.35+assemble*.65);
  const rd=R*3.7;ctx.drawImage(ringLayer,x-rd/2,y-rd/2,rd,rd);moving(ctx,x,y,R,p,id,t,low);ctx.save();ctx.translate(x,y);if(!low)ctx.rotate((id==='bloom'?1:-1)*t*.009);const d=R/.405;ctx.drawImage(globe,-d/2,-d/2,d,d);ctx.restore();
  const random=rng(333);ctx.globalCompositeOperation='source-over';for(let i=0;i<(low?100:260);i++){const a=random()*TAU+t*.16,b=random()*2-1,r=Math.sqrt(1-b*b),v=R*(.94+random()*.09),xx=x+Math.cos(a)*r*v,yy=y+b*v;dot(ctx,xx,yy,(.4+random()**4*1.5)*h/900,i%4?p.rgb:p.hot,.15+random()*.65)}
  ctx.globalCompositeOperation='source-over';drawZ(ctx,x,y,base,p,id);ctx.restore();hud(ctx,w,h,p,id,data);
 }
 return{draw};
}
return{createRenderer,THEMES};
});

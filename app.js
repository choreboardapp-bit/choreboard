/* ChoreBoard Wheel app.js — self-contained: sound engine (SFX) + celebration effects (FX) + app logic. */
/* ChoreBoard sound engine: modelled claps, formant voices, brass, bells and a soft room reverb. */
(()=>{
const R=Math.random;let B=null;
function bus(c){
 if(B&&B.c===c)return B;
 const out=c.createDynamicsCompressor();out.threshold.value=-14;out.knee.value=18;out.ratio.value=3;out.attack.value=.004;out.release.value=.2;out.connect(c.destination);
 /* warm room: decaying noise that is also low-passed, so the tail is soft instead of hissy */
 const sr=c.sampleRate,n=Math.floor(sr*1.3),ir=c.createBuffer(2,n,sr);
 for(let k=0;k<2;k++){const d=ir.getChannelData(k);let lp=0;for(let i=0;i<n;i++){lp+=((R()*2-1)-lp)*.32;d[i]=lp*Math.pow(1-i/n,3.2)*1.6;}}
 const cv=c.createConvolver();cv.buffer=ir;const w=c.createGain();w.gain.value=.34;cv.connect(w);w.connect(out);
 const wet=c.createGain();wet.connect(out);wet.connect(cv);
 const dry=c.createGain();dry.connect(out);
 return B={c,dry,wet,out};
}
const E=(g,t,a,dur,v)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+dur);};
function osc(c,d,t,type,f,dur,v,a=.008,f2){const o=c.createOscillator(),g=c.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+dur);E(g,t,a,dur,v);o.connect(g);g.connect(d);o.start(t);o.stop(t+dur+.05);}
const bell=(c,d,t,f,v,dur=1.2)=>[[1,1,1],[2.76,.45,.6],[5.4,.22,.35],[8.93,.1,.2]].forEach(([r,g,k])=>osc(c,d,t,'sine',f*r,dur*k,v*g,.003));
function nz(c,d,t,dur,v,type,f,q=1,a=.004){const n=Math.max(1,Math.floor(c.sampleRate*dur)),b=c.createBuffer(1,n,c.sampleRate),x=b.getChannelData(0);for(let i=0;i<n;i++)x[i]=R()*2-1;const s=c.createBufferSource(),fl=c.createBiquadFilter(),g=c.createGain();s.buffer=b;fl.type=type;fl.frequency.value=f;fl.Q.value=q;E(g,t,Math.min(a,dur*.5),dur,v);s.connect(fl);fl.connect(g);g.connect(d);s.start(t);}
function brass(c,d,t,f,v,dur,att=.035,cut=6){const fl=c.createBiquadFilter(),g=c.createGain();fl.type='lowpass';fl.Q.value=2;fl.frequency.setValueAtTime(f*2,t);fl.frequency.linearRampToValueAtTime(f*cut,t+att+.05);fl.frequency.exponentialRampToValueAtTime(f*2.5,t+dur);E(g,t,att,dur,v);fl.connect(g);g.connect(d);[-7,0,7].forEach(dt=>{const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=dt;o.connect(fl);o.start(t);o.stop(t+dur+.05);});}
function pluck(c,d,t,f,v,dur=.5){const fl=c.createBiquadFilter(),g=c.createGain();fl.type='lowpass';fl.frequency.setValueAtTime(f*9,t);fl.frequency.exponentialRampToValueAtTime(f*1.4,t+dur);E(g,t,.004,dur,v);fl.connect(g);g.connect(d);['triangle','sine'].forEach((ty,i)=>{const o=c.createOscillator();o.type=ty;o.frequency.value=f*(i?2:1);o.connect(fl);o.start(t);o.stop(t+dur+.05);});}
const kick=(c,d,t,v)=>{osc(c,d,t,'sine',150,.28,v,.002,45);nz(c,d,t,.03,v*.4,'lowpass',900);};
const snap=(c,d,t,v)=>{osc(c,d,t,'triangle',420,.07,v,.001,180);osc(c,d,t,'sine',1100,.03,v*.4,.001);};

const LV={arcadeLevel:0.8299999833106995,bigTaDa:0.5000000238418579,coinShower:1.090000033378601,confettiPop:0.9100000262260437,fireworks:0.9399999976158142,funkyWin:0.6899999976158142,grandFinale:0.6899999976158142,levelUp:0.7300000190734863,magicHarp:0.5400000214576721,partyHorn:1.0,sparkleRush:0.7400000095367432,stadiumRoar:0.6399999856948853,tadaChime:0.500000262260437,victoryFanfare:0.6700000166893005,whistlePop:0.9300000071525574};
const CEL={
 victoryFanfare:(c,d,w,t,v)=>{[523.25,659.25,783.99,1046.5,783.99,1046.5,1318.5].forEach((f,i)=>brass(c,d,t+i*.17,f,v*.5,i>5?1.2:.3));[523.25,659.25,783.99].forEach(f=>brass(c,d,t+1.2,f,v*.35,1.4));kick(c,d,t+1.2,v*.5);bell(c,w,t+1.2,1046.5,v*.25,1.6);bell(c,w,t+1.3,1568,v*.15,1.6);bell(c,w,t+1.45,2093,v*.12,1.6);},
 sparkleRush:(c,d,w,t,v)=>{[784,880,988,1175,1319,1568,1760,1976,2349,2637,3136].forEach((f,i)=>{pluck(c,d,t+i*.065,f,v*.32,.5);bell(c,w,t+i*.065,f*2,v*.1,.8);});bell(c,w,t+.8,3136,v*.25,1.6);},
 stadiumRoar:(c,d,w,t,v)=>{for(let i=0;i<8;i++){const x=t+i*.21;if(i%2===0)kick(c,d,x,v*.7);else snap(c,d,x,v*.5);}[392,494,587].forEach((f,i)=>brass(c,d,t+1.7+i*.03,f,v*.4,1));[196,247,294].forEach(f=>brass(c,d,t+1.7,f,v*.25,1));bell(c,w,t+1.75,1175,v*.2,1.2);},
 arcadeLevel:(c,d,w,t,v)=>{[392,494,587,784,988,1175,1568].forEach((f,i)=>pluck(c,d,t+i*.11,f,v*.45,.3));bell(c,w,t+.9,1568,v*.3,1.2);},
 confettiPop:(c,d,w,t,v)=>{[0,.2,.4].forEach((o,i)=>{osc(c,d,t+o,'sine',420+i*60,.12,v*.6,.002,120);osc(c,d,t+o,'triangle',900+i*120,.05,v*.3,.001,300);});[2093,1568,2349,1760,2637].forEach((f,i)=>bell(c,w,t+.62+i*.08,f,v*.25,.9));},
 funkyWin:(c,d,w,t,v)=>{[110,110,147,131,165,147,110,131].forEach((f,i)=>pluck(c,d,t+i*.16,f,v*.7,.22));[0,.32,.64,.96].forEach((o,i)=>{snap(c,d,t+o+.16,v*.4);brass(c,d,t+o,[440,554,659][i%3],v*.22,.18);});bell(c,w,t+1.3,1318.5,v*.25,1);},
 grandFinale:(c,d,w,t,v)=>{[[261.63,329.63,392],[293.66,369.99,440],[329.63,415.3,493.88],[261.63,329.63,392,523.25]].forEach((ch,i)=>ch.forEach(f=>brass(c,w,t+i*.42,f,v*.22,.9,.18,2.5)));[0,.08,.16,.24].forEach(o=>kick(c,d,t+1.4+o,v*.5));kick(c,d,t+1.68,v*.9);[523.25,659.25,783.99,1046.5].forEach((f,i)=>bell(c,w,t+1.7+i*.1,f,v*.3,1.6));[523.25,659.25,783.99,1046.5].forEach(f=>brass(c,d,t+1.7,f,v*.3,1.6));},
 tadaChime:(c,d,w,t,v)=>{[783.99,987.77,1174.66,1567.98].forEach((f,i)=>bell(c,w,t+i*.12,f,v*.32,1.4));[1046.5,1318.5,1567.98,2093].forEach(f=>bell(c,w,t+.62,f,v*.2,1.8));[523.25,659.25,783.99].forEach(f=>pluck(c,d,t+.62,f,v*.35,.8));},
 coinShower:(c,d,w,t,v)=>{for(let i=0;i<10;i++)bell(c,w,t+i*.085+(i%3)*.02,1568+((i*7)%5)*180,v*.22,.5);bell(c,w,t+1,2093,v*.3,1);},
 fireworks:(c,d,w,t,v)=>{[0,.7].forEach((o,s)=>{osc(c,d,t+o,'sine',500,.5,v*.12,.05,2400);kick(c,d,t+o+.55,v*.8);nz(c,w,t+o+.55,.45,v*.3,'lowpass',1500);[2637,2349,2093,1760,1568].forEach((f,i)=>bell(c,w,t+o+.66+i*.09,f+s*200,v*.14,.8));bell(c,w,t+o+.6,1760+s*300,v*.25,1.2);});},
 magicHarp:(c,d,w,t,v)=>{[523.25,587.33,659.25,783.99,880,1046.5,1174.66,1318.5,1568,1760,2093].forEach((f,i)=>{pluck(c,d,t+i*.07,f,v*.42,.7);});[1046.5,1318.5,1568,2093].forEach((f,i)=>bell(c,w,t+.85+i*.05,f,v*.22,1.8));},
 partyHorn:(c,d,w,t,v)=>{[0,.2,.4].forEach((o,i)=>{brass(c,d,t+o,[587,587,784][i],v*.35,i<2?.16:.5,.012,5);});[1568,2093,2637].forEach((f,i)=>bell(c,w,t+.6+i*.07,f,v*.2,1));},
 whistlePop:(c,d,w,t,v)=>{osc(c,d,t,'sine',500,.45,v*.5,.02,2200);osc(c,d,t,'sine',1000,.45,v*.15,.02,4400);osc(c,d,t+.47,'sine',320,.14,v*.9,.002,90);[1319,1568,2093].forEach((f,i)=>bell(c,w,t+.5+i*.06,f,v*.25,1.2));},
 bigTaDa:(c,d,w,t,v)=>{[[392,0],[523.25,.2]].forEach(([f,o])=>brass(c,d,t+o,f,v*.5,.18));[261.63,329.63,392,523.25].forEach(f=>brass(c,d,t+.42,f,v*.4,1.3));kick(c,d,t+.42,v*.5);[1046.5,1318.5,1568,2093].forEach((f,i)=>bell(c,w,t+.5+i*.06,f,v*.22,1.6));},
 levelUp:(c,d,w,t,v)=>{[523,659,784,1047,1319,1568].forEach((f,i)=>pluck(c,d,t+i*.09,f,v*.5,.35));osc(c,w,t,'sine',400,.6,v*.1,.02,2000);bell(c,w,t+.6,2093,v*.3,1.4);}
};
const SAM={};
async function sample(c,id,vol){const s=SAM[id];if(!s)return;if(!s.buf){try{s.buf=await c.decodeAudioData(s.raw.slice(0));}catch(e){return;}}const src=c.createBufferSource(),g=c.createGain();src.buffer=s.buf;g.gain.value=Math.min(1,vol);src.connect(g);g.connect(c.destination);src.start();}
const TK={
 classic:(c,d,t,f,v)=>pluck(c,d,t,f,v,.14),
 pops:(c,d,t,f,v)=>{osc(c,d,t,'sine',f*.8,.07,v,.002,f*.3);nz(c,d,t,.02,v*.5,'lowpass',2000);},
 bells:(c,d,t,f,v)=>bell(c,d,t,f*1.25,v*.6,.6),
 wood:(c,d,t,f,v)=>{osc(c,d,t,'sine',f*.9,.05,v,.001);nz(c,d,t,.025,v,'bandpass',1800,6);},
 wheelClick:(c,d,t,f,v)=>{nz(c,d,t,.03,v*1.3,'bandpass',2400,3);osc(c,d,t,'sine',160,.05,v*.6,.002,90);},
 ratchet:(c,d,t,f,v)=>nz(c,d,t,.028,v*1.4,'bandpass',1500+R()*900,4),
 mechanical:(c,d,t,f,v)=>{nz(c,d,t,.02,v,'highpass',3000);osc(c,d,t,'triangle',300,.05,v*.7,.001,120);},
 casino:(c,d,t,f,v)=>bell(c,d,t,900+R()*500,v*.5,.35),
 boing:(c,d,t,f,v)=>osc(c,d,t,'sine',240,.28,v,.01,760),
 laser:(c,d,t,f,v)=>osc(c,d,t,'sawtooth',1500,.22,v*.4,.003,140),
 robot:(c,d,t,f,v)=>{osc(c,d,t,'square',f*.8,.09,v*.3,.004,f*1.3);osc(c,d,t,'sine',f*2,.09,v*.3);},
 duck:(c,d,t,f,v)=>{osc(c,d,t,'sawtooth',420,.17,v*.45,.01,220);nz(c,d,t,.1,v*.3,'bandpass',900,3);},
 bubble:(c,d,t,f,v)=>osc(c,d,t,'sine',260,.12,v,.005,780),
 spring:(c,d,t,f,v)=>{osc(c,d,t,'triangle',190,.25,v,.01,540);osc(c,d,t+.1,'sine',520,.2,v*.5,.01,260);},
 vineBoom:(c,d,t,f,v)=>{osc(c,d,t,'sine',95,.5,v*1.6,.003,35);nz(c,d,t,.12,v*.6,'lowpass',400);},
 bruh:(c,d,t,f,v)=>{brass(c,d,t,150,v*.9,.3,.02,2);osc(c,d,t+.08,'sine',80,.25,v*.8,.01,55);},
 airHorn:(c,d,t,f,v)=>[440,554,659].forEach(x=>brass(c,d,t,x,v*.35,.4,.02,5)),
 sadTrombone:(c,d,t,f,v)=>[[392,0],[370,.2],[349,.4],[196,.62]].forEach(([x,o])=>brass(c,d,t+o,x,v*.6,.3,.04,2.5)),
 dramatic:(c,d,t,f,v)=>{brass(c,d,t,110,v*.8,.5,.03,3);kick(c,d,t,v);bell(c,d,t+.12,660,v*.4,.6);},
 gameShow:(c,d,t,f,v)=>bell(c,d,t,f*2,v*.55,.5),
 marimba:(c,d,t,f,v)=>{osc(c,d,t,'sine',f*.9,.28,v,.002);osc(c,d,t,'sine',f*3.6,.09,v*.4,.001);},
 drumRoll:(c,d,t,f,v)=>{nz(c,d,t,.05,v,'highpass',2500);osc(c,d,t,'sine',130,.06,v*.5,.002,80);},
 synthwave:(c,d,t,f,v)=>brass(c,d,t,f*.5,v*.35,.14,.01,3)
};
window.SFX={
 ids:{celebrate:Object.keys(CEL),tick:Object.keys(TK)},
 addSample(id,raw){SAM[id]={raw};},
 celebrate(c,id,vol){if(SAM[id]){sample(c,id,vol*1.1);return;}const b=bus(c);(CEL[id]||CEL.victoryFanfare)(c,b.dry,b.wet,c.currentTime+.03,Math.min(1,vol)*.9*(LV[id]||1));},
 tick(c,id,f,dur,vol){if(id==='silent')return;const b=bus(c);(TK[id]||TK.classic)(c,b.dry,c.currentTime,f,Math.min(1,vol*9));}
};
})();
/* ChoreBoard celebration effects: confetti, fireworks, coins, dollar bills, balloons, party poppers. */
(()=>{
const R=(a,b)=>a+Math.random()*(b-a),pk=a=>a[Math.floor(Math.random()*a.length)];
const C=['#ff7197','#ffd166','#65d9b5','#70baff','#a45ce8','#ff9f68','#ffffff'],BC=['#ff7197','#ffd166','#65d9b5','#70baff','#a45ce8','#ff9f68'];
let cv,cx,W,H,P=[],raf=0,last=0;
function setup(){if(!cv){cv=document.createElement('canvas');cv.className='fx-canvas';document.body.append(cv);cx=cv.getContext('2d');}const d=Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;cx.setTransform(d,0,0,d,0,0);cv.style.display='block';}
const add=p=>P.push(Object.assign({t:0,d:0,max:6,vx:0,vy:0,g:0,r:0,vr:0,dr:1,k:'c'},p));
const N=(n,k)=>Math.round(n*k);
const twinkles=(n,cols)=>{for(let i=0;i<n;i++)add({k:'tw',x:R(0,W),y:R(0,H*.85),s:R(7,16),c:pk(cols),d:R(0,2.2),max:R(.5,1.1)});};
const S={
 confetti(k){for(let i=0;i<N(190,k);i++)add({k:'c',sh:pk([0,0,1,2]),x:R(0,W),y:R(-H*.8,-10),vx:R(-60,60),vy:R(90,300),g:70,r:R(0,6),vr:R(-9,9),w:R(7,14),h:R(11,20),c:pk(C),d:R(0,1.2*Math.sqrt(k)),max:8});twinkles(N(24,k),['#ffffff','#ffe9a8']);},
 coins(k){for(let i=0;i<N(60,k);i++)add({k:'coin',x:R(0,W),y:R(-H*.8,-20),vy:R(220,420),g:300,r:R(0,6),vr:R(6,12),s:R(11,18),d:R(0,1.6*Math.sqrt(k)),max:8});twinkles(N(18,k),['#ffe28a','#ffffff']);},
 bills(k){for(let i=0;i<N(34,k);i++){const x=R(0,W);add({k:'bill',x,x0:x,y:R(-H*.7,-30),vy:R(90,200),g:25,sw:R(30,90),sf:R(1.5,3),ph:R(0,6),d:R(0,1.6*Math.sqrt(k)),max:10});}twinkles(N(10,k),['#c8f5cf','#ffffff']);},
 balloons(k){for(let i=0;i<N(22,k);i++){const x=R(.03*W,.97*W);add({k:'bal',x,x0:x,y:H+R(30,H*.9),vy:-R(90,180),sw:R(10,26),sf:R(1,2),ph:R(0,6),c:pk(BC),s:R(22,42),d:R(0,1.4*Math.sqrt(k)),max:14});}},
 fireworks(k){const n=N(6,k);for(let i=0;i<n;i++)add({k:'rocket',x:R(.1*W,.9*W),y:H,vy:-R(520,720),g:380,c:pk(C),d:i*Math.max(.16,.55/Math.sqrt(k))+R(0,.25),max:3});},
 poppers(k){const v=Math.max(1,Math.round(k*.9));for(let j=0;j<v;j++)[[0,1],[W,-1]].forEach(([px,dir])=>{const d=j*.45;add({k:'emo',x:px+dir*40,y:H-40,d,dir,max:.9});for(let i=0;i<80;i++){const a=-Math.PI/2+dir*R(.12,.75),s=R(500,980);add({k:'c',sh:pk([0,0,1,2]),x:px,y:H,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:420,dr:.97,r:R(0,6),vr:R(-12,12),w:R(5,10),h:R(10,22),c:pk(C),d,max:R(2.5,4)});}for(let i=0;i<12;i++){const a=-Math.PI/2+dir*R(.15,.7),s=R(450,900);add({k:'str',x:px,y:H,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:380,dr:.975,c:pk(C),d,max:R(2.5,4)});}});}
};
function burst(p){
 add({k:'fl',x:p.x,y:p.y,c:p.c,max:.4});
 for(let i=0;i<70;i++){const a=R(0,6.283),s=R(60,300);add({k:'sp',x:p.x,y:p.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:160,dr:.96,c:Math.random()<.3?'#ffffff':p.c,max:R(.9,1.6)});}
 for(let i=0;i<24;i++){const a=R(0,6.283),s=R(300,380);add({k:'sp',x:p.x,y:p.y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,g:200,dr:.94,c:'#ffd166',max:R(1,1.5)});}
}
function draw(p){
 cx.save();
 if(p.k==='c'){cx.translate(p.x,p.y);cx.rotate(p.r);const f=Math.cos(p.t*6+p.r);cx.globalAlpha=.7+.3*Math.abs(f);cx.fillStyle=p.c;
  if(p.sh===1){cx.beginPath();cx.ellipse(0,0,p.w*.5,Math.max(.5,Math.abs(f))*p.h*.4,0,0,6.283);cx.fill();}
  else if(p.sh===2){cx.scale(1,f);cx.fillRect(-p.w*.2,-p.h*.9,p.w*.4,p.h*1.8);}
  else{cx.scale(1,f);cx.fillRect(-p.w/2,-p.h/2,p.w,p.h);}}
 else if(p.k==='coin'){cx.translate(p.x,p.y);cx.scale(Math.cos(p.r),1);const g=cx.createLinearGradient(-p.s,-p.s,p.s,p.s);g.addColorStop(0,'#fff2a8');g.addColorStop(.5,'#ffd24a');g.addColorStop(1,'#d9a21b');cx.fillStyle=g;cx.strokeStyle='#b8860b';cx.lineWidth=2;cx.beginPath();cx.arc(0,0,p.s,0,6.283);cx.fill();cx.stroke();cx.beginPath();cx.arc(0,0,p.s*.72,0,6.283);cx.strokeStyle='#c99a1a';cx.lineWidth=1.2;cx.stroke();cx.fillStyle='#a9770a';cx.font=`bold ${p.s*1.1}px system-ui`;cx.textAlign='center';cx.textBaseline='middle';cx.fillText('$',0,1);}
 else if(p.k==='bill'){cx.translate(p.x,p.y);cx.rotate(Math.sin(p.ph+p.t*p.sf)*.5);const fl=Math.cos(p.t*2.2+p.ph),front=fl>=0;cx.scale(Math.max(.14,Math.abs(fl)),1);const bw=64,bh=30,rr=(x,y,w,h,r)=>{cx.beginPath();if(cx.roundRect)cx.roundRect(x,y,w,h,r);else cx.rect(x,y,w,h);};
  cx.shadowColor='#0003';cx.shadowBlur=6;const gr=cx.createLinearGradient(-bw/2,-bh/2,bw/2,bh/2);if(front){gr.addColorStop(0,'#a9e3a7');gr.addColorStop(.5,'#8fd694');gr.addColorStop(1,'#78c783');}else{gr.addColorStop(0,'#6fbf7b');gr.addColorStop(1,'#5aa968');}
  cx.fillStyle=gr;rr(-bw/2,-bh/2,bw,bh,4);cx.fill();cx.shadowBlur=0;cx.strokeStyle='#2f7d3b';cx.lineWidth=2;cx.stroke();
  cx.strokeStyle='#2f7d3b99';cx.lineWidth=1;rr(-bw/2+4,-bh/2+4,bw-8,bh-8,2);cx.stroke();
  if(front){cx.fillStyle='#dff6dc';cx.strokeStyle='#2f7d3b';cx.lineWidth=1.4;cx.beginPath();cx.ellipse(0,0,11,9.5,0,0,Math.PI*2);cx.fill();cx.stroke();
   cx.fillStyle='#2f7d3b';cx.textAlign='center';cx.textBaseline='middle';cx.font='bold 14px Arial,Helvetica,sans-serif';cx.fillText('$',0,.5);cx.font='bold 10px Arial,Helvetica,sans-serif';cx.fillText('5',-24,.5);cx.fillText('5',24,.5);}
  else{cx.strokeStyle='#2f7d3b77';cx.lineWidth=1;for(let x=-24;x<=24;x+=6){cx.beginPath();cx.moveTo(x,-bh/2+6);cx.lineTo(x,bh/2-6);cx.stroke();}cx.fillStyle='#3d8f4d';cx.beginPath();cx.ellipse(0,0,9,8,0,0,Math.PI*2);cx.fill();}}
 else if(p.k==='bal'){cx.translate(p.x,p.y);cx.strokeStyle='#ffffffaa';cx.lineWidth=1.5;cx.beginPath();cx.moveTo(0,p.s*1.05);cx.quadraticCurveTo(7,p.s*1.05+22,0,p.s*1.05+46);cx.stroke();cx.shadowColor='#0002';cx.shadowBlur=8;cx.fillStyle=p.c;cx.beginPath();cx.ellipse(0,0,p.s*.78,p.s,0,0,6.283);cx.fill();cx.shadowBlur=0;cx.beginPath();cx.moveTo(0,p.s);cx.lineTo(-4,p.s+7);cx.lineTo(4,p.s+7);cx.closePath();cx.fill();cx.fillStyle='#ffffff66';cx.beginPath();cx.ellipse(-p.s*.28,-p.s*.35,p.s*.18,p.s*.3,.5,0,6.283);cx.fill();}
 else if(p.k==='rocket'){cx.fillStyle=p.c;cx.shadowColor=p.c;cx.shadowBlur=14;cx.beginPath();cx.arc(p.x,p.y,3.5,0,6.283);cx.fill();}
 else if(p.k==='sp'){cx.globalCompositeOperation='lighter';cx.globalAlpha=Math.max(0,1-p.t/p.max);cx.strokeStyle=p.c;cx.lineWidth=2.8;cx.lineCap='round';cx.beginPath();cx.moveTo(p.x-p.vx*.06,p.y-p.vy*.06);cx.lineTo(p.x,p.y);cx.stroke();}
 else if(p.k==='fl'){cx.globalCompositeOperation='lighter';cx.globalAlpha=Math.max(0,1-p.t/p.max);const g=cx.createRadialGradient(p.x,p.y,0,p.x,p.y,130);g.addColorStop(0,p.c+'cc');g.addColorStop(1,p.c+'00');cx.fillStyle=g;cx.beginPath();cx.arc(p.x,p.y,130,0,6.283);cx.fill();}
 else if(p.k==='tw'){cx.translate(p.x,p.y);cx.globalAlpha=Math.sin(Math.PI*Math.min(1,p.t/p.max));cx.fillStyle=p.c;cx.rotate(.785*p.t);cx.beginPath();for(let i=0;i<8;i++){const rr=i%2?p.s*.25:p.s;cx.lineTo(Math.cos(i*.785)*rr,Math.sin(i*.785)*rr);}cx.closePath();cx.fill();}
 else if(p.k==='str'){const tr=p.trail||[];if(tr.length>1){cx.globalAlpha=Math.max(0,Math.min(1,(p.max-p.t)*1.2));cx.strokeStyle=p.c;cx.lineWidth=5;cx.lineCap='round';cx.lineJoin='round';cx.beginPath();tr.forEach(([x,y],i)=>i?cx.lineTo(x+Math.sin(i*1.3+p.t*14)*4,y):cx.moveTo(x,y));cx.stroke();}}
 else if(p.k==='emo'){cx.globalAlpha=Math.max(0,1-p.t/p.max);cx.translate(p.x,p.y);cx.scale(p.dir,1);cx.rotate(-.85);cx.fillStyle='#ffb347';cx.beginPath();cx.moveTo(0,0);cx.lineTo(74,-27);cx.lineTo(74,27);cx.closePath();cx.fill();cx.fillStyle='#ff7197';cx.beginPath();cx.moveTo(22,-8);cx.lineTo(34,-12);cx.lineTo(34,12);cx.lineTo(22,8);cx.closePath();cx.fill();cx.fillStyle='#65d9b5';cx.beginPath();cx.moveTo(48,-17);cx.lineTo(58,-21);cx.lineTo(58,21);cx.lineTo(48,17);cx.closePath();cx.fill();cx.fillStyle='#ffd166';cx.beginPath();cx.ellipse(74,0,7,27,0,0,6.283);cx.fill();}
 cx.restore();
}
function frame(ts){
 const dt=Math.min(.05,(ts-last)/1000||.016);last=ts;cx.clearRect(0,0,W,H);
 for(const p of P){
  if(p.d>0){p.d-=dt;continue;}
  p.t+=dt;p.vy+=p.g*dt;const k=Math.pow(p.dr,dt*60);p.vx*=k;p.vy*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;
  if(p.sw)p.x=p.x0+Math.sin(p.ph+p.t*p.sf)*p.sw;
  if(p.k==='str'){(p.trail=p.trail||[]).push([p.x,p.y]);if(p.trail.length>16)p.trail.shift();}
  if(p.k==='rocket'&&(p.vy>-50||p.t>1.6)){burst(p);p.t=p.max;continue;}
  draw(p);
 }
 P=P.filter(p=>p.t<p.max&&(p.k==='bal'?p.y>-160:p.y<H+80));
 if(!P.length){cv.style.display='none';raf=0;return;}
 raf=requestAnimationFrame(frame);
}
window.FX={
 names:['confetti','fireworks','coins','bills','balloons','poppers','everything','surprise','none'],
 play(name){
  if(!name||name==='none')return;
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  if(name==='surprise')name=pk(['confetti','fireworks','coins','bills','balloons','poppers','everything']);
  setup();
  if(name==='everything')['confetti','fireworks','coins','balloons','poppers'].forEach(n=>S[n](1));
  else if(S[name])S[name](3.4);   /* every single effect is as dense as "Everything!" */
  if(!raf){last=performance.now();raf=requestAnimationFrame(frame);}
 }
};
})();

(()=>{
/* ===================== STORAGE BOUNDARY =====================
   Every read/write of saved data goes through StorageAdapter. v1 is 100% local: the backend is the
   browser/WebView's localStorage and the keys below are unchanged, so existing saved data stays intact.
   Optional parent sign-in (cloud-sync.js) listens with onChange() and uses toHousehold()/fromHousehold().
   Without a signed-in parent nothing leaves the device. See SUPABASE-SETUP.md. */
const StorageAdapter=(()=>{
 const local={getItem:k=>window.localStorage.getItem(k),setItem:(k,v)=>window.localStorage.setItem(k,v),removeItem:k=>window.localStorage.removeItem(k)};
 let backend=local; // reads/writes stay synchronous and local; cloud-sync.js mirrors changes to the parent's account.
 // Keys that belong to the whole household and are synced when a parent is signed in.
 // Device-only keys (volume, mute, intro seen, sync bookkeeping) are never synced.
 const EXTRA_KEYS=['choreBoard.approval.v1','choreBoard.approvals.v1','choreBoard.timers.v1','choreBoard.activeTimers.v1','choreQuest.theme.perProfile.v1','choreQuest.completionModes.v1','choreQuest.sharedCompleted.v1','choreBoard.repeat.v1','choreBoard.lastDone.v1','choreBoard.autoReset.v1','choreBoard.lastReset.v1'];
 const listeners=[];let applying=false;
 const SYNCED=new Set(['choreQuest.family.v2','choreQuest.parentPin.v1','choreQuest.premiumStatus.v1',...EXTRA_KEYS]);
 const changed=k=>{if(!applying&&SYNCED.has(k))listeners.forEach(f=>{try{f(k);}catch(e){}});};
 const KEYS={family:'choreQuest.family.v2',parentPin:'choreQuest.parentPin.v1',premium:'choreQuest.premiumStatus.v1',householdId:'choreBoard.householdId.v1'};
 const readJSON=k=>{try{return JSON.parse(backend.getItem(k));}catch(e){return null;}};
 function householdId(){let id=null;try{id=backend.getItem(KEYS.householdId);}catch(e){}if(!id){id='hh_'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);try{backend.setItem(KEYS.householdId,id);}catch(e){}}return id;}
 return {
  getItem:k=>backend.getItem(k),
  // Only real changes count (re-saving the same value is not a change, so it never triggers a sync).
  setItem:(k,v)=>{let prev=null;try{prev=backend.getItem(k);}catch(e){}backend.setItem(k,v);if(prev!==String(v))changed(k);},
  removeItem:k=>{let prev=null;try{prev=backend.getItem(k);}catch(e){}backend.removeItem(k);if(prev!==null)changed(k);},
  onChange:f=>{listeners.push(f);},
  KEYS,
  householdId,
  // Snapshot of everything a v2 sync would store for one family. Not sent anywhere in v1.
  toHousehold(){const fam=readJSON(KEYS.family)||{};let pin='',prem=false;try{pin=backend.getItem(KEYS.parentPin)||'';prem=backend.getItem(KEYS.premium)==='true';}catch(e){}
   const extras={};EXTRA_KEYS.forEach(k=>{let v=null;try{v=backend.getItem(k);}catch(e){}if(v!==null&&v!==undefined)extras[k]=v;});
   return {household_id:householdId(),is_premium:prem,parent_pin:pin,kids:fam.kids||[],chores:fam.chores||[],prizes:fam.prizes||[],history:fam.history||[],default_points:fam.defaultPoints||10,extras};},
  // Writes a household record back into local storage (for v2 restore/sync). Reload the app afterwards.
  fromHousehold(h){if(!h||typeof h!=='object')return false;applying=true;try{const fam=readJSON(KEYS.family)||{};
   backend.setItem(KEYS.family,JSON.stringify({...fam,kids:h.kids||[],chores:h.chores||[],prizes:h.prizes||[],history:h.history||[],defaultPoints:h.default_points||fam.defaultPoints||10}));
   if(h.parent_pin)backend.setItem(KEYS.parentPin,String(h.parent_pin));else backend.removeItem(KEYS.parentPin);
   backend.setItem(KEYS.premium,h.is_premium?'true':'false');if(h.household_id)backend.setItem(KEYS.householdId,String(h.household_id));
   const ex=h.extras||{};EXTRA_KEYS.forEach(k=>{if(ex[k]!==undefined&&ex[k]!==null)backend.setItem(k,String(ex[k]));});
   }finally{applying=false;}return true;},
  _setBackend(b){backend=b||local;} // reserved
 };
})();
const KEY='choreQuest.family.v2', OLD='choreQuest.list.v1';
const defaults=[
 {name:'Free Point',points:1},{name:'Free Points',points:10},
 {name:'Make your bed',points:5},{name:'Put toys away',points:5},{name:'Set the table',points:5},{name:'Clear the table',points:5,on:false},{name:'Feed the pets',points:5},
 {name:'Wipe the kitchen counters',points:6,on:false},
 {name:'Vacuum floors',points:8,repeat:3},{name:'Load the dishwasher',points:8},{name:'Empty the dishwasher',points:8,on:false},{name:'Take out the trash',points:8},{name:'Wipe the bathroom sink',points:8,on:false,repeat:3},
 {name:'Sweep floors',points:10,repeat:2},{name:'Do laundry',points:10,repeat:3},{name:'Clean your room',points:10,repeat:7},
 {name:'Wash the dishes',points:12},{name:'Walk the dog',points:12,on:false},{name:'Help cook dinner',points:12,on:false},
 {name:'Mop the floors',points:15,on:false,repeat:7},{name:'Pull weeds',points:15,on:false,repeat:7},
 {name:'Clean the bathroom',points:20,repeat:7},{name:'Rake the leaves',points:20,on:false,repeat:7},{name:'Wash the car',points:25,on:false,repeat:14}
];
const defaultPrizes=[
 {id:'p4',name:'Extra story at bedtime',cost:15,icon:'📚'},{id:'p1',name:'Choose the family movie',cost:20,icon:'🍿'},{id:'p2',name:'Pick dessert',cost:25,icon:'🍦'},{id:'p3',name:'Choose game night game',cost:30,icon:'🎲'},
 {id:'p5',name:'Stay up 30 minutes late',cost:30,icon:'🌙'},{id:'p7',name:'2 hours of gaming',cost:40,icon:'🎮'},{id:'p6',name:'Squishy',cost:50,icon:'🧸'},
 {id:'p9',name:'$5',cost:50,icon:'💵'},{id:'p10',name:'In-game currency pack',cost:50,icon:'🪙'},
 {id:'p8',name:'Ice cream outing',cost:100,icon:'🍨'},{id:'p11',name:'New book or small toy',cost:100,icon:'🎁'},{id:'p12',name:'$10',cost:100,icon:'💰'}
];
const PREMIUM_STATUS_KEY='choreQuest.premiumStatus.v1', PARENT_PIN_KEY='choreQuest.parentPin.v1';
const SOUND_IDS=['victoryFanfare','sparkleRush','stadiumRoar','arcadeLevel','confettiPop','funkyWin','grandFinale','tadaChime','coinShower','fireworks','magicHarp','partyHorn','whistlePop','bigTaDa','levelUp'];
const FREE_THEMES=new Set(['original','sunset','ocean','forest','midnight']);
const FREE_CELEBRATION_SOUNDS=['victoryFanfare','sparkleRush','stadiumRoar','tadaChime','levelUp'];
const DEFAULT_PARENT_PIN='';
function checkPremiumStatus(){try{return StorageAdapter.getItem(PREMIUM_STATUS_KEY)==='true';}catch(e){return false;}}
// Billing adapter boundary: replace this local test entitlement lookup with Google Play Billing later.
function setPremiumStatus(enabled){
 const value=!!enabled;
 try{StorageAdapter.setItem(PREMIUM_STATUS_KEY,value?'true':'false');}catch(e){}
 return value;
}
/* ---------------- Billing: Google Play purchases through RevenueCat ----------------
   1) Create a free RevenueCat account, add your app, and copy its Google (Android) public SDK key (it starts with "goog_").
   2) Paste it below. 3) In RevenueCat create an entitlement with the same id as entitlementId.
   Purchases only run inside the installed Android app. In a browser nothing is charged. */
/* FREE MODE: ChoreBoard is currently 100% free (no limits, no purchases).
   To bring Premium back later: set PREMIUM_ENABLED to true, run "npm install @revenuecat/purchases-capacitor",
   create a new RevenueCat app for your new package name, and paste its new goog_ key below. */
const PREMIUM_ENABLED=false;
const BILLING={revenueCatApiKey:'',entitlementId:'choreboard_premium'};
const Billing=(()=>{
 const isNative=()=>{try{return !!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());}catch(e){return false;}};
 const plugin=()=>(isNative()&&window.Capacitor.Plugins)?window.Capacitor.Plugins.Purchases:null;
 let ready=false;
 const isActive=info=>!!(info&&info.entitlements&&info.entitlements.active&&info.entitlements.active[BILLING.entitlementId]);
 function apply(info){const before=checkPremiumStatus(),now=isActive(info);setPremiumStatus(now);if(before!==now){renderAll();applyFeatureLocks();renderParentSettings();}return now;}
 return {
  isNative,
  available:()=>!!(plugin()&&BILLING.revenueCatApiKey&&ready),
  dev:()=>(!isNative()&&['localhost','127.0.0.1',''].includes(location.hostname)),
  async init(){if(!PREMIUM_ENABLED)return false;const p=plugin();if(!p||!BILLING.revenueCatApiKey)return false;try{await p.configure({apiKey:BILLING.revenueCatApiKey});ready=true;if(p.addCustomerInfoUpdateListener)await p.addCustomerInfoUpdateListener(info=>apply(info));const r=await p.getCustomerInfo();apply(r.customerInfo||r);return true;}catch(e){console.error('Billing init failed',e);return false;}},
  async packages(){const r=await plugin().getOfferings(),cur=r&&(r.current||(r.all&&Object.values(r.all)[0]));return((cur&&cur.availablePackages)||[]).map(pkg=>{const pr=pkg.product||{};return{pkg,label:String(pr.title||'Premium').replace(/\s*\(.*\)\s*$/,'')+' - '+(pr.priceString||'')};});},
  async buy(pkg){const r=await plugin().purchasePackage({aPackage:pkg});return apply(r.customerInfo||r);},
  async restore(){const r=await plugin().restorePurchases();return apply(r.customerInfo||r);}
 };
})();
function isPremiumTheme(theme){return !FREE_THEMES.has(theme);}
/* What Free includes. Everything else is shown with a lock so people can see what Premium adds. */
const FREE_OPTS={spinAnimation:['slow','smooth','quick'],spinSound:['classic','pops','bells','wood','wheelClick','ratchet','mechanical','marimba','gameShow','bubble','silent'],celebrationEffect:['confetti','coins','balloons','none'],wheelEmoji:['star','spin','heart','bolt']};
const SAFE_DEF={background:'original',spinAnimation:'slow',spinSound:'classic',celebrationEffect:'confetti',wheelEmoji:'star',celebrationSound:'victoryFanfare'};
const LOCK_NAMES={background:'Background',panelColor:'Panel Color',cardColor:'Inner Card Color',spinAnimation:'Spin Animation',spinSound:'Spin Sound',celebrationEffect:'Celebration Animation',wheelEmoji:'Spin Button Icon',celebrationSound:'Celebration Sound'};
const WICONS=[['star','Star'],['spin','Spin'],['heart','Heart'],['bolt','Lightning'],['crown','Crown'],['rocket','Rocket'],['gem','Gem'],['paw','Paw'],['flower','Flower'],['sun','Sun'],['smile','Smile'],['trophy','Trophy']];
const LEGACY_ICON={'⭐':'star','🎡':'spin','🎯':'bolt','🎲':'gem','🎉':'crown','🌀':'spin','🐾':'paw','🚀':'rocket','💎':'gem','🌈':'sun','🦄':'crown','❤️':'heart'};
function iconId(v){return WICONS.some(x=>x[0]===v)?v:(LEGACY_ICON[v]||'star');}

const defaultEntitlements={free:{maxKids:1,maxChores:7,maxPrizes:4,advancedCustomization:false,celebrationSounds:true,defaultCelebrationSound:'victoryFanfare',enabledSounds:FREE_CELEBRATION_SOUNDS.slice()},pro:{maxKids:999999,maxChores:999999,maxPrizes:999999,advancedCustomization:true,celebrationSounds:true,defaultCelebrationSound:'victoryFanfare',enabledSounds:SOUND_IDS.slice()}};
const entitlementConfig=defaultEntitlements;
function currentTier(){return(!PREMIUM_ENABLED||checkPremiumStatus())?'pro':'free';}
function tierRules(){return entitlementConfig[currentTier()]||defaultEntitlements.free;}
function hasPro(){return currentTier()==='pro';}
let selectedPlan=null,gateAnswer=0;
function showUpgrade(reason='This feature is part of ChoreBoard Wheel Premium.'){
 $('upgradeReason').textContent=reason;
 renderPlans();open('upgradeBackdrop');
}
async function renderPlans(){
 const box=$('upgradePlans'),st=$('restorePurchaseStatus');box.innerHTML='';
 if(Billing.available()){
  st.textContent='Loading prices...';
  let plans=[];try{plans=await Billing.packages();}catch(e){console.error(e);}
  if(!plans.length){st.textContent='Prices are not available right now. Check your internet connection and try again.';return;}
  st.textContent='Payment is handled securely by Google Play. A parent must approve the purchase.';
  plans.forEach(pl=>{const b=document.createElement('button');b.type='button';b.className='save-config plan-btn';b.textContent=pl.label;b.addEventListener('click',()=>{selectedPlan=pl;beginPremiumUpgrade();});box.append(b);});
 }else if(Billing.dev()){
  st.textContent='Browser test: no payment is taken.';
  const b=document.createElement('button');b.type='button';b.className='save-config plan-btn';b.textContent='Unlock Premium (browser test)';b.addEventListener('click',()=>{selectedPlan={dev:true};beginPremiumUpgrade();});box.append(b);
 }else{
  st.textContent=Billing.isNative()?'Purchases are not set up in this build yet. Prices will appear here once billing is connected.':'Premium can be purchased in the ChoreBoard Wheel app from Google Play.';
 }
}
function withinLimit(kind){
 const key={kids:'maxKids',chores:'maxChores',prizes:'maxPrizes'}[kind];
 const counts={kids:state.kids.length,chores:state.chores.length,prizes:state.prizes.length};
 return !key||counts[kind]<Number(tierRules()[key]);
}
function gateLimit(kind){if(withinLimit(kind))return true;showUpgrade(`Free tier limit reached for ${kind}. Upgrade to Premium to add more.`);return false;}
/* Accent colors: pick readable text for buttons filled with the accent, and a darker "ink" version for text/icons on light panels. */
function hexRgb(h){h=String(h||'').replace('#','');if(h.length===3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h,16)||0;return[(n>>16)&255,(n>>8)&255,n&255];}
function relLum(c){const f=v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4);};return .2126*f(c[0])+.7152*f(c[1])+.0722*f(c[2]);}
function contrastOf(l1,l2){const a=Math.max(l1,l2),b=Math.min(l1,l2);return(a+.05)/(b+.05);}
function accentTones(hex){const rgb=hexRgb(hex),L=relLum(rgb),dark=relLum([31,26,56]);const on=contrastOf(L,1)>=contrastOf(L,dark)?'#ffffff':'#1f1a38';let ink=rgb,k=0;while(contrastOf(relLum(ink),1)<4.5&&k<20){k++;ink=rgb.map(v=>Math.round(v*(1-k*.05)));}return{on,ink:'#'+ink.map(v=>v.toString(16).padStart(2,'0')).join('')};}
function lockedValue(key,val){
 if(hasPro())return false;
 switch(key){
  case 'background':return isPremiumTheme(val);
  case 'wheelEmoji':return !FREE_OPTS.wheelEmoji.includes(iconId(val));
  case 'celebrationSound':return !tierRules().enabledSounds.includes(val);
  default:return !(FREE_OPTS[key]||[]).includes(val);
 }
}
/* The look that is actually applied: Pro shows everything; Free falls back to free options without erasing saved Premium picks. */
function safeTheme(s){const o={...s};if(hasPro()){o.wheelEmoji=iconId(o.wheelEmoji);return o;}Object.keys(SAFE_DEF).forEach(k=>{if(lockedValue(k,o[k]))o[k]=SAFE_DEF[k];});o.wheelEmoji=iconId(o.wheelEmoji);return o;}
function T(){return previewSettings||safeTheme(themeSettings);}

const $=id=>document.getElementById(id), makeId=()=>Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
let state=loadState(), currentKidId=state.kids[0]?.id||null, selectedId=null, spinning=false, rotation=0, audioCtx=null, toastTimer;
let parentAuthenticated=false, pendingParentAction=null, pendingUpgradeReason='';
 let historyPeriod='daily',previewSettings=null,muted=false;
const THEME_KEY='choreQuest.theme.perProfile.v1';
// Shared chores are tracked separately so the saved chore data/profile format stays unchanged.
const SHARED_DONE_KEY='choreQuest.sharedCompleted.v1';
const CHORE_MODE_KEY='choreQuest.completionModes.v1';
let choreModes={};
// Chore frequency: how often a chore comes back, counted from the last time it was done (saved separately so the main chore data format stays the same).
const REPEAT_KEY='choreBoard.repeat.v1',LASTDONE_KEY='choreBoard.lastDone.v1';
let choreRepeat={},lastDone={};
try{const r=JSON.parse(StorageAdapter.getItem(REPEAT_KEY));if(r&&typeof r==='object'&&!Array.isArray(r))choreRepeat=r;}catch(e){}
try{const r=JSON.parse(StorageAdapter.getItem(LASTDONE_KEY));if(r&&typeof r==='object'&&!Array.isArray(r))lastDone=r;}catch(e){}
if(window.__freshRepeat){Object.assign(choreRepeat,window.__freshRepeat);try{StorageAdapter.setItem(REPEAT_KEY,JSON.stringify(choreRepeat));}catch(e){}}
function saveRepeat(){try{StorageAdapter.setItem(REPEAT_KEY,JSON.stringify(choreRepeat));}catch(e){}}
function saveLastDone(){try{StorageAdapter.setItem(LASTDONE_KEY,JSON.stringify(lastDone));}catch(e){}}
function dayNum(d){return Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000);}
function repeatDays(c){const n=Number(choreRepeat[c.id]);return n>=1?Math.floor(n):1;}
function lastKey(c,k){return c.id+'|'+(choreMode(c)==='individual'?k.id:'*');}
function daysUntilDue(c,k){const n=repeatDays(c);if(n<=1||!k)return 0;const last=lastDone[lastKey(c,k)];if(last===undefined)return 0;return Math.max(0,n-(dayNum(new Date())-last));}
function isDue(c,k){return daysUntilDue(c,k)===0;}
const REPEAT_CHOICES=[[1,'Every day'],[2,'Every 2 days'],[3,'Every 3 days'],[4,'Every 4 days'],[5,'Every 5 days'],[7,'Every week'],[14,'Every 2 weeks'],[30,'Every month']];
/* ---------- Parent approval & chore time limits (settings sync with the parent account) ---------- */
const APPROVAL_KEY='choreBoard.approval.v1',APPROVALS_KEY='choreBoard.approvals.v1',TIMERS_KEY='choreBoard.timers.v1',ACTIVE_TIMERS_KEY='choreBoard.activeTimers.v1';
const readMap=k=>{try{const r=JSON.parse(StorageAdapter.getItem(k));return r&&typeof r==='object'&&!Array.isArray(r)?r:{};}catch(e){return {};}};
const saveMap=(k,v)=>{try{StorageAdapter.setItem(k,JSON.stringify(v));}catch(e){}};
let approvals=readMap(APPROVALS_KEY),choreTimers=readMap(TIMERS_KEY),activeTimers=readMap(ACTIVE_TIMERS_KEY);
const LOCAL_DEVICE=(()=>{let d=null;try{d=localStorage.getItem('choreBoard.deviceId.v1');if(!d){d='dev_'+Date.now().toString(36)+Math.random().toString(36).slice(2,8);localStorage.setItem('choreBoard.deviceId.v1',d);}}catch(e){d='dev_local';}return d;})();
function approvalOn(){try{return StorageAdapter.getItem(APPROVAL_KEY)==='1';}catch(e){return false;}}
function timerFor(c){const t=c&&choreTimers[c.id];if(!t)return null;const m=Number(t.value)*(t.unit==='hr'?60:1);return m>0?{...t,mins:m}:null;}
function fmtLeft(ms){const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}`:`${m}:${String(x).padStart(2,'0')}`;}
try{const savedModes=JSON.parse(StorageAdapter.getItem(CHORE_MODE_KEY));if(savedModes&&typeof savedModes==='object'&&!Array.isArray(savedModes))choreModes=savedModes;}catch(e){}
function choreMode(chore){return choreModes[chore.id]||(/\blaundry\b/i.test(chore.name||'')?'individual':'shared');}
function saveChoreModes(){try{StorageAdapter.setItem(CHORE_MODE_KEY,JSON.stringify(choreModes));}catch(e){toast('Could not save chore modes.');}}
let sharedDone=new Map();
try{
 const raw=JSON.parse(StorageAdapter.getItem(SHARED_DONE_KEY));
 if(Array.isArray(raw)){raw.map(String).forEach(id=>{const h=[...(state.history||[])].reverse().find(x=>x.type==='chore'&&String(x.choreId)===id);sharedDone.set(id,h?h.kidId:(state.kids[0]?.id||''));});}
 else if(raw&&typeof raw==='object')Object.entries(raw).forEach(([id,kidId])=>sharedDone.set(String(id),String(kidId)));
}catch(e){}
/* A shared chore stays done only if the player who finished it is currently available. In Free mode, completions by players hidden behind the 1-kid limit no longer empty the wheel. */
function isSharedDone(id){const owner=sharedDone.get(id);if(owner===undefined)return false;return state.kids.slice(0,Number(tierRules().maxKids)).some(k=>k.id===owner);}
function saveSharedCompleted(){try{StorageAdapter.setItem(SHARED_DONE_KEY,JSON.stringify(Object.fromEntries(sharedDone)));}catch(e){toast('Could not save shared chore progress.');}}
const themeDefaults={background:'original',customBackground:'#f8f5ff',wheelEmoji:'star',spinSound:'classic',spinAnimation:'slow',uiAccent:'#7357e8',rimColor:'#7357e8',panelColor:'#ffffff',cardColor:'#f6f3ff',borderColor:'#e8e1fa',wheelAccent:'#ffffff',textMode:'auto',celebrationEnabled:true,celebrationSound:'victoryFanfare',celebrationEffect:'confetti'};
let themesByKid={};
try{
 const savedThemes=JSON.parse(StorageAdapter.getItem(THEME_KEY));
 if(savedThemes&&typeof savedThemes==='object'&&!Array.isArray(savedThemes))themesByKid=savedThemes;
 // Migrate the earlier single-theme preference into the first profile without touching family data.
 const prior=JSON.parse(StorageAdapter.getItem('choreQuest.theme.v1'));
 if(prior&&typeof prior==='object'&&!Array.isArray(prior)){
  const firstProfile=state.kids[0]?.id;
  if(firstProfile&&!themesByKid[firstProfile])themesByKid[firstProfile]={...themeDefaults,...prior};
 }
}catch(e){}
let themeSettings={...themeDefaults,...(themesByKid[currentKidId]||{})};
const THEME_PACKS={
 /* ---- Bold & bright ---- */
 neon:{bg:'linear-gradient(135deg,#00e5e8 0%,#e800b2 100%)',dark:false,uiAccent:'#e800b2',rimColor:'#e800b2',panelColor:'#ffffff',cardColor:'#ffe6f8',borderColor:'#ffb0e6',wheelAccent:'#ffffff',wheel:['#00e5e8','#e800b2','#ffe600','#7c4dff','#ff6d00','#00e676','#ff1744','#2979ff','#f50057','#1de9b6']},
 electric:{bg:'linear-gradient(135deg,#1a3cff 0%,#00c2ff 100%)',dark:true,uiAccent:'#2252ff',rimColor:'#ffd000',panelColor:'#f4f8ff',cardColor:'#dde9ff',borderColor:'#b5ceff',wheelAccent:'#ffffff',wheel:['#00e5e8','#2979ff','#ffd000','#00e676','#7c4dff','#ff4081','#18ffff','#ff9100','#448aff','#69f0ae']},
 lava:{bg:'linear-gradient(135deg,#ff3d00 0%,#e800b2 100%)',dark:true,uiAccent:'#e8002a',rimColor:'#ffd000',panelColor:'#fff6f3',cardColor:'#ffe1d6',borderColor:'#ffb8a0',wheelAccent:'#ffffff',wheel:['#ff3d00','#ffd000','#ff1744','#ff9100','#ff4081','#ffea00','#e800b2','#ff6d00','#f50057','#ffab00']},
 lime:{bg:'linear-gradient(135deg,#c6ff00 0%,#00e676 100%)',dark:false,uiAccent:'#007a3d',rimColor:'#00b248',panelColor:'#fbfff2',cardColor:'#e8ffc4',borderColor:'#c0ec74',wheelAccent:'#ffffff',wheel:['#c6ff00','#00e676','#00e5e8','#ffea00','#76ff03','#1de9b6','#aeea00','#69f0ae','#64dd17','#18ffff']},
 grape:{bg:'linear-gradient(135deg,#5b00e8 0%,#d500f9 100%)',dark:true,uiAccent:'#8a1fff',rimColor:'#ff4fd8',panelColor:'#faf5ff',cardColor:'#efdcff',borderColor:'#d6b3ff',wheelAccent:'#ffffff',wheel:['#d500f9','#7c4dff','#ff4fd8','#ffd000','#00e5e8','#b388ff','#ff80ab','#651fff','#ea80fc','#69f0ae']},
 sunburst:{bg:'linear-gradient(135deg,#ffd000 0%,#ff7a00 100%)',dark:false,uiAccent:'#d84a00',rimColor:'#ff6d00',panelColor:'#fffcf0',cardColor:'#fff0b8',borderColor:'#ffd35c',wheelAccent:'#ffffff',wheel:['#ff3d00','#ffd000','#ff9100','#e800b2','#00e5e8','#ffea00','#ff6d00','#2979ff','#ffab00','#00e676']},
 tangerine:{bg:'linear-gradient(135deg,#ff7a00 0%,#00b8a9 100%)',dark:false,uiAccent:'#c24e00',rimColor:'#ff7a00',panelColor:'#fff8f0',cardColor:'#ffe6cc',borderColor:'#ffc58f',wheelAccent:'#ffffff',wheel:['#ff7a00','#00b8a9','#ffc400','#2962ff','#ff3d00','#00c853','#ffab00','#00e5ff','#ff6d00','#76ff03']},
 storm:{bg:'linear-gradient(135deg,#0a1230 0%,#1b3a9e 100%)',dark:true,uiAccent:'#ffd000',rimColor:'#ffd000',panelColor:'#10204a',cardColor:'#17306b',borderColor:'#2b4d9e',wheelAccent:'#0a1230',wheel:['#ffd000','#2979ff','#ff3d00','#00e5ff','#ff9100','#7c4dff','#00e676','#ffea00','#448aff','#ff1744']},
 jungle:{bg:'linear-gradient(135deg,#052e16 0%,#00c853 100%)',dark:true,uiAccent:'#76ff03',rimColor:'#76ff03',panelColor:'#0d3b22',cardColor:'#145230',borderColor:'#1f7a48',wheelAccent:'#052e16',wheel:['#76ff03','#00c853','#ffd000','#00e5ff','#ff6d00','#b2ff59','#1de9b6','#ffea00','#64dd17','#ff3d00']},
 cyber:{bg:'radial-gradient(circle at 15% 10%,#00e5e855,transparent 32%),radial-gradient(circle at 88% 15%,#e800b277,transparent 38%),linear-gradient(135deg,#0b0820,#241056)',dark:true,uiAccent:'#e800b2',rimColor:'#00e5e8',panelColor:'#1a1240',cardColor:'#2a1c63',borderColor:'#4a36a8',wheelAccent:'#0b0820',wheel:['#00e5e8','#e800b2','#ffe600','#7c4dff','#00e676','#ff6d00','#2979ff','#ff1744','#1de9b6','#d500f9']},
 deepsea:{bg:'linear-gradient(135deg,#031a3d 0%,#006d8f 55%,#00e5e8 100%)',dark:true,uiAccent:'#00e5e8',rimColor:'#00e5e8',panelColor:'#0d2f52',cardColor:'#154470',borderColor:'#1f6aa8',wheelAccent:'#031a3d',wheel:['#00e5e8','#2979ff','#1de9b6','#ffd000','#7c4dff','#00b0ff','#64ffda','#ff6d00','#448aff','#a7ffeb']},
 /* ---- Soft & pastel ---- */
 original:{uiAccent:'#7357e8',rimColor:'#7357e8',panelColor:'#ffffff',cardColor:'#f6f3ff',borderColor:'#e8e1fa',wheelAccent:'#ffffff'},
 sunset:{uiAccent:'#d9482b',rimColor:'#e8643c',panelColor:'#fffaf4',cardColor:'#ffeede',borderColor:'#f6d3b8',wheelAccent:'#ffffff',wheel:['#ff7b5c','#ffb347','#ffd166','#ff8fa3','#f4a261','#e76f51','#ffc09f','#f78fb3','#ffa94d','#ff9770']},
 ocean:{uiAccent:'#1c78c4',rimColor:'#1486b0',panelColor:'#f7fcff',cardColor:'#e6f4fb',borderColor:'#c5e3f2',wheelAccent:'#ffffff',wheel:['#4fc3f7','#26c6da','#66d8b5','#72b9ff','#5c9ded','#80deea','#4db6ac','#90caf9','#29b6f6','#7fd6c2']},
 forest:{uiAccent:'#2a7d43',rimColor:'#2f8a4a',panelColor:'#fbfff7',cardColor:'#eaf5df',borderColor:'#cfe5bd',wheelAccent:'#ffffff',wheel:['#8bc34a','#66bb6a','#c5e063','#4db6ac','#a5d6a7','#f2c94c','#81c784','#d4e157','#74c69d','#e9c46a']},
 candy:{uiAccent:'#c92a6e',rimColor:'#e64980',panelColor:'#fff8fc',cardColor:'#ffe8f3',borderColor:'#f7cbe0',wheelAccent:'#ffffff',wheel:['#ff6fa5','#ffb3d1','#8ec5ff','#c4a3ff','#ffd166','#ff8fb8','#7fdcc4','#ffa6c9','#a5c8ff','#e29bff']},
 peach:{uiAccent:'#c8553d',rimColor:'#e07a5f',panelColor:'#fffaf6',cardColor:'#ffeadb',borderColor:'#f6d5c2',wheelAccent:'#ffffff',wheel:['#ff9f80','#ffcb9a','#ffb3a7','#f7a6b8','#ffd8a8','#f4978e','#ffc4a3','#e8a598','#ffbe98','#f6bd60']},
 mint:{uiAccent:'#1f8a70',rimColor:'#2aa58a',panelColor:'#f8fffc',cardColor:'#e1f7ee',borderColor:'#bfe8d8',wheelAccent:'#ffffff',wheel:['#5ad1ac','#7bd9f0','#a3e4c9','#6cc3ff','#b6e3a1','#4fd1c5','#9fe0d0','#79c0ff','#8be0b0','#69d2e7']},
 dots:{uiAccent:'#c4552e',rimColor:'#e8913a',panelColor:'#fffdf7',cardColor:'#fff0d6',borderColor:'#f3dbb2',wheelAccent:'#ffffff',wheel:['#ff7998','#ffc857','#66d8b5','#72b9ff','#ad91ff','#ff9f68','#72d5d2','#e88bd2','#a7d875','#ffb3a7']},
 /* ---- Dark ---- */
 midnight:{dark:true,uiAccent:'#6d4fe0',rimColor:'#4a3b8f',panelColor:'#ece6fb',cardColor:'#ddd3f6',borderColor:'#c3b6ec',wheelAccent:'#ffffff',wheel:['#9b7bff','#ff7aa8','#5fd3e0','#ffc857','#7aa2ff','#c58bff','#6ee7b7','#ff9f7a','#a78bfa','#f0abfc']},
 aurora:{dark:true,uiAccent:'#12806c',rimColor:'#1c9e86',panelColor:'#e7f6f3',cardColor:'#cdeee7',borderColor:'#a7ddd2',wheelAccent:'#ffffff',wheel:['#2fd3b5','#8e6bf0','#5ec4ff','#7ee0a0','#b79bff','#37c8d8','#a6e56f','#6f8cff','#52e0c4','#c18bff']},
 galaxy:{dark:true,uiAccent:'#8a3fd0',rimColor:'#5b2fa8',panelColor:'#efe6fb',cardColor:'#e0d1f6',borderColor:'#c9b3ec',wheelAccent:'#ffffff',wheel:['#b266ff','#ff5fa8','#6a7bff','#ffb84d','#4fc3f7','#e86bd0','#8a7dff','#ff8a8a','#5ee0c8','#d28bff']}
};
const DEFAULT_WHEEL=['#ff7998','#ffc857','#66d8b5','#72b9ff','#ad91ff','#ff9f68','#72d5d2','#e88bd2','#a7d875','#ffb3a7'];
function wheelPalette(){const bg=(T()||{}).background;const p=THEME_PACKS[bg];return(p&&p.wheel)||DEFAULT_WHEEL;}
const canvas=$('wheel'),ctx=canvas.getContext('2d'),colors=['#ff7998','#ffc857','#66d8b5','#72b9ff','#ad91ff','#ff9f68','#72d5d2','#e88bd2','#a7d875','#ffb3a7'];

function textTones(s){
 const mode=s.textMode||'auto',DK={ink:'#292443',muted:'#625c7d',dark:false},LT={ink:'#f7f4ff',muted:'#d8d1f2',dark:true};
 const pick=hex=>{if(mode==='dark')return DK;if(mode==='light')return LT;const L=relLum(hexRgb(hex));return contrastOf(L,relLum(hexRgb(DK.ink)))>=contrastOf(L,relLum(hexRgb(LT.ink)))?DK:LT;};
 return{panel:pick(s.panelColor||'#ffffff'),card:pick(s.cardColor||'#f6f3ff')};
}
function applyTheme(s=T(),force=false){
 const presets={
  original:'radial-gradient(circle at 12% 10%,#fff0c8,transparent 27%),radial-gradient(circle at 90% 8%,#e9ddff,transparent 29%),linear-gradient(135deg,#f8f5ff,#eaf8ff)',
  sunset:'radial-gradient(circle at 12% 10%,#ffe0b2,transparent 30%),radial-gradient(circle at 90% 8%,#ffc4d6,transparent 32%),linear-gradient(135deg,#fff0dc,#ffe4ef)',
  ocean:'radial-gradient(circle at 12% 10%,#c7f5f2,transparent 30%),radial-gradient(circle at 90% 8%,#c9e5ff,transparent 32%),linear-gradient(135deg,#e8fbff,#e8efff)',
  forest:'radial-gradient(circle at 12% 10%,#d8f3c8,transparent 30%),radial-gradient(circle at 90% 8%,#c8eadc,transparent 32%),linear-gradient(135deg,#f1f9e9,#e5f5ed)',
  candy:'radial-gradient(circle at 12% 10%,#ffd1e8,transparent 32%),radial-gradient(circle at 90% 8%,#d4e4ff,transparent 34%),linear-gradient(135deg,#fff0f8,#eef3ff)',
  peach:'radial-gradient(circle at 12% 10%,#ffe5d0,transparent 32%),radial-gradient(circle at 90% 8%,#ffd9d9,transparent 32%),linear-gradient(135deg,#fff6ee,#ffeef2)',
  mint:'radial-gradient(circle at 12% 10%,#d2f7e6,transparent 32%),radial-gradient(circle at 90% 8%,#d6ecff,transparent 32%),linear-gradient(135deg,#f0fff8,#eaf6ff)',
  dots:'radial-gradient(#ffffffcc 2.5px,transparent 3px) 0 0/24px 24px,linear-gradient(135deg,#fff4d8,#ffe3f0)',
  aurora:'radial-gradient(circle at 15% 10%,#2fd3b5aa,transparent 35%),radial-gradient(circle at 88% 12%,#8e6bf0aa,transparent 38%),linear-gradient(135deg,#14203d,#251f4f)',
  galaxy:'radial-gradient(circle at 20% 15%,#6a3fd8aa,transparent 36%),radial-gradient(circle at 85% 20%,#e0509caa,transparent 34%),linear-gradient(135deg,#120d2b,#241548)',
  midnight:'radial-gradient(circle at 12% 10%,#514477,transparent 30%),radial-gradient(circle at 90% 8%,#392c65,transparent 32%),linear-gradient(135deg,#211c39,#30264f)'
 };
 const visibleBackground=!force&&!hasPro()&&isPremiumTheme(s.background)?'original':s.background;
 const pk=THEME_PACKS[visibleBackground],tmode=s.textMode||'auto',cb=s.customBackground||'#f8f5ff';
 const autoDark=visibleBackground==='custom'?relLum(hexRgb(cb))<0.3:!!(pk&&pk.dark);
 const pageDark=tmode==='light'?true:tmode==='dark'?false:autoDark;
 document.body.classList.toggle('theme-dark',pageDark);document.body.classList.toggle('theme-bold',!pageDark&&!!(pk&&pk.bg));
 document.body.style.background=visibleBackground==='custom'
  ? `radial-gradient(circle at 12% 10%,${mixHex(cb,.35)},transparent 40%),linear-gradient(135deg,${cb},${mixHex(cb,-.3)})`
  : ((pk&&pk.bg)||presets[visibleBackground]||presets.original);
 {const tn=textTones(s),rt=document.documentElement.style;rt.setProperty('--p-ink',tn.panel.ink);rt.setProperty('--p-muted',tn.panel.muted);rt.setProperty('--c-ink',tn.card.ink);rt.setProperty('--c-muted',tn.card.muted);document.body.classList.toggle('card-dark',tn.card.dark);document.body.classList.toggle('panel-dark',tn.panel.dark);}
 {const tone=accentTones(s.uiAccent||themeDefaults.uiAccent),rs=document.documentElement.style;rs.setProperty('--purple',s.uiAccent||themeDefaults.uiAccent);rs.setProperty('--on-purple',tone.on);rs.setProperty('--purple-ink',tone.ink);}
 document.documentElement.style.setProperty('--panel-bg',(s.panelColor||'#ffffff')+'ee');
 document.documentElement.style.setProperty('--card-bg',s.cardColor||themeDefaults.cardColor);
 document.documentElement.style.setProperty('--ui-border',s.borderColor||themeDefaults.borderColor);
 $('wheelCenter').innerHTML='<svg class="wi"><use href="#w-'+iconId(s.wheelEmoji)+'"/></svg>';
}
function saveActiveProfileTheme(){
 if(!currentKidId)return;
 themesByKid[currentKidId]={...themeDefaults,...themeSettings};
 try{StorageAdapter.setItem(THEME_KEY,JSON.stringify(themesByKid));}catch(e){}
}
function loadProfileTheme(){
 themeSettings={...themeDefaults,...(themesByKid[currentKidId]||{})};
 if(!SOUND_IDS.includes(themeSettings.celebrationSound))themeSettings.celebrationSound='victoryFanfare';
 applyTheme();
}
function lockedFlag(){return '<svg class="lock-ico" aria-hidden="true"><use href="#c-lock"/></svg>';}
function renderIconGrid(){
 const g=$('wheelIconGrid');g.innerHTML='';const cur=iconId($('wheelEmoji').value);
 WICONS.forEach(([id,name])=>{const b=document.createElement('button');b.type='button';b.className='icon-tile'+(id===cur?' on':'');b.title=name;b.setAttribute('aria-label',name);b.setAttribute('aria-pressed',String(id===cur));const locked=!hasPro()&&!FREE_OPTS.wheelEmoji.includes(id);b.innerHTML='<svg class="wi"><use href="#w-'+id+'"/></svg>'+(locked?'<span class="tile-lock">'+lockedFlag()+'</span>':'');b.addEventListener('click',()=>{$('wheelEmoji').value=id;renderIconGrid();updateHints();});g.append(b);});
}
function ensureHint(id,anchor){let h=document.getElementById('hint_'+id);if(!h){h=document.createElement('div');h.id='hint_'+id;h.className='lock-hint';h.hidden=true;h.innerHTML=lockedFlag()+'<span>Premium option. Preview it, then upgrade to keep it.</span><button type="button" class="mini-btn">Upgrade</button>';h.querySelector('button').addEventListener('click',()=>showUpgrade('Unlock every '+LOCK_NAMES[id==='themeBackground'?'background':id]+' option with Premium.'));anchor.after(h);}return h;}
function isLockedOpt(id,val){return lockedValue(id==='themeBackground'?'background':id,val);}
function buildPicker(id){
 const sel=$(id);if(!sel)return;const row=sel.closest('.config-row');let box=document.getElementById('pick_'+id);
 if(!box){box=document.createElement('div');box.id='pick_'+id;box.className='pick-list';box.setAttribute('role','listbox');box.setAttribute('aria-label',(row.querySelector('label')||{textContent:id}).textContent);row.after(box);row.hidden=true;}
 const keep=box.scrollTop;box.innerHTML='';const cur=sel.value;
 const addOpt=o=>{const lk=isLockedOpt(id,o.value),b=document.createElement('button');b.type='button';b.className='pick-item'+(o.value===cur?' on':'');b.setAttribute('role','option');b.setAttribute('aria-selected',String(o.value===cur));
  const dot=document.createElement('span');dot.className='pick-dot';const lab=document.createElement('span');lab.className='pick-label';lab.textContent=(o.dataset.baseLabel||o.textContent).replace(/\s*🔒 Premium$/,'');b.append(dot,lab);
  if(lk){const l=document.createElement('span');l.className='pick-lock';l.innerHTML=lockedFlag();b.append(l);}
  b.addEventListener('click',()=>{sel.value=o.value;sel.dispatchEvent(new Event('change',{bubbles:true}));buildPicker(id);});box.append(b);};
 Array.from(sel.children).forEach(ch=>{if(ch.tagName==='OPTGROUP'){const g=document.createElement('div');g.className='pick-group';g.textContent=ch.label;box.append(g);Array.from(ch.children).forEach(addOpt);}else addOpt(ch);});
 box.scrollTop=keep;
}
const PICK_IDS=['themeBackground','spinSound','spinAnimation','celebrationEffect','celebrationSound'];
const HINT_AFTER={spinSound:'previewSound',celebrationSound:'previewCelebration',celebrationEffect:'previewEffect'};
function updateHints(){
 PICK_IDS.forEach(buildPicker);
 PICK_IDS.forEach(id=>{const sel=$(id);if(!sel)return;const anchor=HINT_AFTER[id]?$(HINT_AFTER[id]).closest('.config-row'):document.getElementById('pick_'+id);ensureHint(id,anchor).hidden=!isLockedOpt(id,sel.value);});
 const wi=$('wheelEmoji');if(wi)ensureHint('wheelEmoji',$('wheelIconGrid')).hidden=!lockedValue('wheelEmoji',wi.value);
}
function refreshLockLabels(){
 ['themeBackground','spinSound','spinAnimation','celebrationEffect','celebrationSound'].forEach(id=>{const sel=$(id);if(!sel)return;Array.from(sel.options).forEach(o=>{if(!o.dataset.baseLabel)o.dataset.baseLabel=o.textContent.replace(/\s*🔒 Premium$/,'');o.textContent=o.dataset.baseLabel+(isLockedOpt(id,o.value)?' 🔒 Premium':'');});});
 const bg=$('themeBackground');if(bg){const o=bg.querySelector('option[value="custom"]');if(o)o.disabled=false;}
}
function openThemeSettings(){
 const s=safeTheme(themeSettings);
 $('themeBackground').value=s.background;
 $('customBackground').value=themeSettings.customBackground||'#f8f5ff';
 $('customColorRow').style.display=s.background==='custom'?'flex':'none';
 $('wheelEmoji').value=iconId(s.wheelEmoji);renderIconGrid();
 $('spinSound').value=s.spinSound;
 $('spinAnimation').value=s.spinAnimation;
 $('uiAccent').value=s.uiAccent;
 $('panelColor').value=s.panelColor;
 $('cardColor').value=s.cardColor;
 $('rimColor').value=s.rimColor||'#7357e8';$('borderColor').value=s.borderColor||'#e8e1fa';$('wheelAccent').value=s.wheelAccent||'#ffffff';$('textMode').value=s.textMode||'auto';renderTextSeg();
 $('celebrationEnabled').checked=s.celebrationEnabled!==false;
 $('celebrationEffect').value=s.celebrationEffect;
 $('celebrationSound').value=s.celebrationSound;
 applyFeatureLocks();refreshSwatches();open('themeBackdrop');
}
function saveThemeSettings(){
 const form={background:$('themeBackground').value,customBackground:$('customBackground').value,wheelEmoji:iconId($('wheelEmoji').value),spinSound:$('spinSound').value,spinAnimation:$('spinAnimation').value,uiAccent:$('uiAccent').value,panelColor:$('panelColor').value,cardColor:$('cardColor').value,rimColor:$('rimColor').value,borderColor:$('borderColor').value,wheelAccent:$('wheelAccent').value,textMode:$('textMode').value,celebrationEffect:$('celebrationEffect').value,celebrationSound:$('celebrationSound').value};
 const safe=safeTheme(themeSettings),next={},blocked=[];
 Object.keys(form).forEach(k=>{
  if(!hasPro()&&k in SAFE_DEF){
   if(form[k]===safe[k]){next[k]=themeSettings[k]===undefined?form[k]:themeSettings[k];return;}   /* unchanged: keep whatever was saved, even a Premium pick from earlier */
   if(lockedValue(k,form[k])){blocked.push(LOCK_NAMES[k]);next[k]=themeSettings[k]===undefined?SAFE_DEF[k]:themeSettings[k];return;}
  }
  next[k]=form[k];
 });
 Object.assign(themeSettings,next,{celebrationEnabled:$('celebrationEnabled').checked});
 saveActiveProfileTheme();applyTheme();drawWheel();close('themeBackdrop');
 if(blocked.length)showUpgrade('Saved your free choices. These need Premium: '+blocked.join(', ')+'.');
 else toast('Theme and wheel settings saved!');
}

function playCelebrationSound(which,force){
 if(muted&&!force)return;
 if(!force&&(!themeSettings.celebrationEnabled||!(tierRules().enabledSounds.includes(which)||(hasPro()&&String(which).startsWith('smp')))))return;
 ensureAudio();if(!audioCtx||!window.SFX)return;
 try{SFX.celebrate(audioCtx,which,Math.max(0,Math.min(1,Number($('volume').value)/100)));}catch(e){console.error('ChoreBoard sound error',e);}
}
function previewCelebration(){playCelebrationSound($('celebrationSound').value,true);}
function applyFeatureLocks(){
 const free=!hasPro(),addChore=$('addForm')?.querySelector('button');
 /* Limit-locked controls stay clickable so they can open the Premium explanation. */
 [$('addKidBtn'),$('addPrizeBtn'),$('newKidName'),$('newPrizeName'),$('newChore'),addChore].forEach(el=>{if(el)el.disabled=false;});
 refreshLockLabels();updateHints();renderParentSettings();
 const tag=(btn,txt,locked)=>{if(!btn)return;btn.innerHTML='＋ '+txt+(locked?' '+lockedFlag()+' Premium':'');};
 tag($('addKidBtn'),'Add Kid',free&&!withinLimit('kids'));tag($('addPrizeBtn'),'Add Prize',free&&!withinLimit('prizes'));tag(addChore,'Add Chore',free&&!withinLimit('chores'));
}

function getParentPin(){
 try{return StorageAdapter.getItem(PARENT_PIN_KEY)||DEFAULT_PARENT_PIN;}catch(e){return DEFAULT_PARENT_PIN;}
}
let pinSetupOpen=false;
const PRIZE_EMOJIS=[
 ['Treats','🍿 🍦 🍕 🍩 🍪 🧁 🍫 🍭 🍰 🥞 🍔 🌮 🍓 🍉 🥤 🍨 🍟 🥪 🍹 🍎'],
 ['Games and Fun','🎲 🎮 🧩 🎨 🎬 📚 🎧 🎤 🎸 🎯 🧸 🎏 🎪 🎠 🎡 🎢 🎳 🎷 🎹 🥁'],
 ['Outings and Sports','🏊 ⚽ 🏀 🏈 ⚾ 🛹 🚲 🎣 🏖️ 🏕️ 🌳 🐶 🦁 🚣 🚗 ✈️ 🏰 🎿 🏒 🐴'],
 ['Rewards','💵 💰 🏅 🎁 🏆 🥇 🎖️ 👑 💎 ⭐ 🌟 🎉 🎈 🌈 🦄 🛍️ 🎀 🎆 🎊 💝'],
 ['Time and Privileges','🛏️ 🌙 ⏰ 📱 💻 📺 🛋️ 🧦 🎟️ 🍽️ 🎂 🕹️ 🚿 🧼 🏠 🌅 🤝 🙌 🥳 😎']
];
let emojiCb=null;
function pickEmoji(current,cb){
 emojiCb=cb;const body=$('emojiBody');body.innerHTML='';
 PRIZE_EMOJIS.forEach(([title,list])=>{
  const h=document.createElement('h3');h.className='emoji-title';h.textContent=title;body.append(h);
  const g=document.createElement('div');g.className='emoji-grid';
  list.split(' ').forEach(em=>{const b=document.createElement('button');b.type='button';b.textContent=em;b.setAttribute('aria-label','Icon '+em);if(em===current)b.className='on';b.addEventListener('click',()=>{const f=emojiCb;emojiCb=null;close('emojiBackdrop');if(f)f(em);});g.append(b);});
  body.append(g);
 });
 open('emojiBackdrop');
}
function renderParentSettings(){
 const ps=$('premiumState');if(ps)ps.textContent=hasPro()?'Premium is active':'Free version';
 $('premiumStateRow').hidden=!PREMIUM_ENABLED;$('unlockRow').hidden=!PREMIUM_ENABLED||hasPro();$('restoreRow').hidden=!PREMIUM_ENABLED;const dev=PREMIUM_ENABLED&&Billing.dev();$('devPremiumRow').hidden=!dev;$('devPremiumNote').hidden=!dev;
 const toggle=$('testPremiumToggle');if(toggle)toggle.checked=checkPremiumStatus();
 const pt=$('pinToggle');if(!pt)return;
 const has=!!getParentPin();pt.checked=has||pinSetupOpen;$('pinSetRow').style.display=pt.checked?'flex':'none';
 $('saveParentPinBtn').textContent=has?'Change PIN':'Save PIN';
 $('pinStatus').textContent=has?'A PIN is required to open Configure (including chore resets) and the parent account. Forgot it? On a device signed in to your parent account, tap Forgot PIN? on the PIN screen. Without a parent account, a forgotten PIN can only be cleared by erasing all app data, so write it down.':pinSetupOpen?'Choose a 4-digit PIN, then press Save PIN. Write it down. If this device is signed in to a parent account, you can reset a forgotten PIN with your account password.':'No PIN is set. Anyone can open Configure.';
}
function requestParentAccess(action){
 if(parentAuthenticated||!getParentPin()){parentAuthenticated=true;if(typeof action==='function')action();return;}
 pendingParentAction=typeof action==='function'?action:null;
 const input=$('parentPinInput');if(input)input.value='';
 const message=$('parentAuthMessage');if(message)message.textContent='Enter the 4-digit Parent PIN to continue.';
 $('pinRecover').hidden=true;$('forgotPinBtn').hidden=false;$('pinRecoverMsg').textContent='';$('pinRecoverPass').value='';
 open('parentAuthBackdrop');
 input?.focus();
}
function authenticateParent(){
 const entered=String($('parentPinInput')?.value||'').trim();
 if(entered!==getParentPin()){
  $('parentAuthMessage').textContent='Incorrect PIN. Please try again.';
  $('parentPinInput').select();
  return;
 }
 const action=pendingParentAction;pendingParentAction=null;
 parentAuthenticated=true;
 close('parentAuthBackdrop');
 if(action)action();
}
function saveParentPin(){
 const next=String($('newParentPin')?.value||'').trim();
 if(!/^\d{4}$/.test(next)){toast('Choose a PIN with exactly 4 digits.');return;}
 try{StorageAdapter.setItem(PARENT_PIN_KEY,next);}catch(e){toast('Could not save the Parent PIN.');return;}
 $('newParentPin').value='';pinSetupOpen=false;renderParentSettings();
 toast('PIN saved. Configure now asks for it.');
}
// Parental gate (math question). Used for purchases and, when no PIN is set, for the privacy policy.
let gateAction=null;
function showMathGate(message,action){
 const x=3+Math.floor(Math.random()*7),y=3+Math.floor(Math.random()*7);gateAnswer=x*y;gateAction=action;
 $('parentalQuestion').textContent=x+' \u00d7 '+y+' = ?';
 $('parentalMathAnswer').value='';
 $('parentalGateMessage').textContent=message;
 open('parentalGateBackdrop');
 $('parentalMathAnswer').focus();
}
function submitMathGate(){
 if(String($('parentalMathAnswer').value).trim()!==String(gateAnswer)){
  $('parentalGateMessage').textContent='That answer is not correct. Try again.';
  $('parentalMathAnswer').select();
  return;
 }
 close('parentalGateBackdrop');const act=gateAction;gateAction=null;if(act)act();
}
// Parent-only views: use the Parent PIN when one is set, otherwise the math question.
function requireParent(message,action){if(getParentPin())requestParentAccess(action);else showMathGate(message,action);}
function beginPremiumUpgrade(){
 close('upgradeBackdrop');
 showMathGate('Solve this to confirm a parent is approving the purchase.',confirmPremiumUpgrade);
}
async function confirmPremiumUpgrade(){
 if(!selectedPlan)return;
 if(selectedPlan.dev){setPremiumStatus(true);renderAll();applyFeatureLocks();renderParentSettings();toast('Premium is on (browser test).');return;}
 try{
  toast('Opening Google Play...');
  const ok=await Billing.buy(selectedPlan.pkg);
  if(ok){close('upgradeBackdrop');toast('Thank you! Premium is unlocked.');}
  else toast('The purchase has not completed yet.');
 }catch(e){
  if(!(e&&(e.userCancelled||/cancel/i.test(String(e.message||e.code||''))))){console.error(e);toast('The purchase did not go through. You were not charged.');}
 }
}
async function restorePurchases(){
 const st=$('restorePurchaseStatus');
 if(!Billing.available()){const msg='Purchases can be restored in the ChoreBoard Wheel app from Google Play.';if(st)st.textContent=msg;toast(msg);return;}
 try{const ok=await Billing.restore();toast(ok?'Premium restored. Thank you!':'No earlier purchase was found for this Google account.');if(ok)close('upgradeBackdrop');}
 catch(e){console.error(e);toast('Could not restore purchases right now.');}
}
async function openPrivacy(){
 const body=$('privacyBody');body.textContent='Loading...';open('privacyBackdrop');
 try{
  const r=await fetch('privacy.html');if(!r.ok)throw new Error('http '+r.status);
  const doc=new DOMParser().parseFromString(await r.text(),'text/html');
  const main=doc.querySelector('main');if(!main)throw new Error('no main');
  const nm=(doc.querySelector('meta[name=developer-name]')||{}).content||'',em=(doc.querySelector('meta[name=developer-email]')||{}).content||'';
  const c=main.querySelector('#contact');if(c)c.textContent=em?('Developer: '+(nm||'ChoreBoard Wheel')+' - email '+em):'Contact: use the developer email address shown on the ChoreBoard Wheel page in Google Play.';
  const t=main.querySelector('h1');if(t)t.remove();body.innerHTML=main.innerHTML;
 }catch(e){body.textContent=location.protocol==='file:'?'The privacy policy opens inside the installed app (or when the app is served from a web address). It cannot load when index.html is opened straight from a folder.':'The privacy policy could not be loaded. Please try again.';}
}

function loadState(){
 try{const s=JSON.parse(StorageAdapter.getItem(KEY));if(s&&Array.isArray(s.chores)&&Array.isArray(s.kids))return normalizeState(s);}catch(e){}
 let old=[];try{old=JSON.parse(StorageAdapter.getItem(OLD))||[]}catch(e){}
 const chores=(Array.isArray(old)&&old.length?old:defaults.map(d=>({name:d.name,points:d.points,enabled:d.on!==false,done:false}))).map(c=>({id:String(c.id||makeId()),name:cleanName(c.name)||'Chore',enabled:c.enabled!==false,points:Number(c.points)||10}));
 if(!(Array.isArray(old)&&old.length)){window.__freshRepeat={};chores.forEach(c=>{const d=defaults.find(x=>x.name===c.name);if(d&&d.repeat>1)window.__freshRepeat[c.id]=d.repeat;});}
 return {kids:[{id:makeId(),name:'Kid 1',points:0,completed:0,completedChores:[],pendingChoreId:null}],chores:chores,defaultPoints:10,prizes:defaultPrizes.map(p=>({...p})),history:[]};
}
function normalizeState(s){
 return {kids:s.kids.map(k=>({id:String(k.id||makeId()),name:String(k.name||'Kid'),points:Math.max(0,Number(k.points)||0),completed:Math.max(0,Number(k.completed)||0),completedChores:Array.isArray(k.completedChores)?k.completedChores.map(String):[],pendingChoreId:k.pendingChoreId?String(k.pendingChoreId):null,emoji:typeof k.emoji==='string'?k.emoji.slice(0,8):'',...(k.goalPrizeId?{goalPrizeId:String(k.goalPrizeId)}:{})})),
 chores:s.chores.map(c=>({id:String(c.id||makeId()),name:cleanName(c.name)||'Chore',enabled:c.enabled!==false,points:Math.max(0,Number(c.points??s.defaultPoints??10)||0)})),
 defaultPoints:Math.max(0,Number(s.defaultPoints??10)||0),
 prizes:Array.isArray(s.prizes)?s.prizes.map(p=>({id:String(p.id||makeId()),name:String(p.name||'Prize'),cost:Math.max(0,Number(p.cost)||0),icon:p.icon||'🎁'})):defaultPrizes.map(p=>({...p})),
 history:Array.isArray(s.history)?s.history:[]};
}
function save(){try{StorageAdapter.setItem(KEY,JSON.stringify(state));}catch(e){toast('Could not save to this browser.');}}
function kid(){return state.kids.find(k=>k.id===currentKidId)||state.kids[0]||null;}
function activeForKid(k){
 const personalDone=new Set(k?.completedChores||[]);
 const allowed=state.chores.filter((c,i)=>c.enabled&&i<Number(tierRules().maxChores));
 return allowed.filter(c=>!personalDone.has(c.id)&&(choreMode(c)==='individual'||!isSharedDone(c.id))&&isDue(c,k));
}
 function active(){return activeForKid(kid());}
function toast(msg){$('toast').textContent=msg;$('toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').classList.remove('show'),2300);}
function escapeHtml(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
const KID_EMOJIS=['🦁','🐯','🐼','🦊','🐸','🐵','🦄','🐶','🐱','🐰','🐻','🐨','🐙','🦖','🐧','🦋','🐢','🦉','🚀','⚽','🎨','🎸','👑','🌈','🍕','🌟','🏀','🎮'];
function kidEmoji(k){if(k.emoji&&KID_EMOJIS.includes(k.emoji))return k.emoji;let h=0;for(const ch of String(k.id))h=(h*31+ch.charCodeAt(0))>>>0;return KID_EMOJIS[h%KID_EMOJIS.length];}
function renderKids(){
 const strip=$('kidStrip');strip.innerHTML='';
 const visibleKids=state.kids.slice(0,Number(tierRules().maxKids));
 if(!visibleKids.some(k=>k.id===currentKidId)){
  currentKidId=visibleKids[0]?.id||null;
  if(currentKidId)loadProfileTheme();
 }
 visibleKids.forEach(k=>{const b=document.createElement('button');b.className='kid-tab'+(k.id===currentKidId?' active':'');{b.innerHTML=`<span class="kid-avatar emo" aria-hidden="true">${kidEmoji(k)}</span><span>${escapeHtml(k.name)}</span><span class="kid-points"><svg class="ico" style="--ic:#d68a00"><use href="#i-star"/></svg> <b class="kp-num">${k.points}</b></span>`;}b.dataset.tabKid=k.id;b.addEventListener('click',()=>{const previous=kid();if(previous)previous.pendingChoreId=selectedId;save();saveActiveProfileTheme();currentKidId=k.id;selectedId=activeForKid(k).some(c=>c.id===k.pendingChoreId)?k.pendingChoreId:null;resetResult();if(selectedId){const chosen=state.chores.find(c=>c.id===selectedId);$('resultKicker').textContent='Your Saved Task';$('resultText').textContent=chosen.name;$('resultHint').textContent=`Complete it to earn ${chosen.points} points!`;}loadProfileTheme();renderAll();});strip.append(b);});
 if(!state.kids.length){strip.insertAdjacentHTML('beforeend','<span class="config-note">Add a player in Configure to get started.</span>');}
}
function dayKey(d){return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate();}
function timeAgo(iso){const m=Math.round((Date.now()-new Date(iso))/60000);if(m<1)return 'just now';if(m<60)return m+' min ago';const h=Math.round(m/60);if(h<24)return h+(h===1?' hour ago':' hours ago');const d=Math.round(h/24);return d===1?'yesterday':d+' days ago';}
function renderStats(){
 const k=kid(),left=active().length;
 $('scoreKidName').textContent=k?k.name+"'s Scoreboard":'Scoreboard';
 $('kidPoints').textContent=k?k.points:0;$('kidDone').textContent=k?k.completed:0;$('remainingCount').textContent=left;
 $('familyPoints').textContent=state.kids.reduce((n,x)=>n+x.points,0);
 let today=0,streak=0;const mine=k?(state.history||[]).filter(h=>h.kidId===k.id&&h.date&&!isNaN(new Date(h.date))):[];
 if(k){const days=new Set(mine.filter(h=>h.type==='chore').map(h=>dayKey(new Date(h.date)))),now=new Date();today=mine.filter(h=>h.type==='chore'&&dayKey(new Date(h.date))===dayKey(now)).length;const d=new Date(now);if(!days.has(dayKey(d)))d.setDate(d.getDate()-1);while(days.has(dayKey(d))){streak++;d.setDate(d.getDate()-1);}}
 $('todayDone').textContent=today;$('streakDays').textContent=streak;
 const pts=k?k.points:0,prizes=state.prizes.slice(0,Number(tierRules().maxPrizes)).filter(p=>p.cost>0).sort((x,y)=>x.cost-y.cost),nxt=prizes.find(p=>p.cost>pts);
 $('nextPrize').style.display=prizes.length?'block':'none';
 const famGoal=k&&String(k.goalPrizeId||'').startsWith('fam:')?familyPrizes().find(f=>'fam:'+f.fpId===k.goalPrizeId):null;
 const goal=k&&k.goalPrizeId&&!famGoal?prizes.find(p=>p.id===k.goalPrizeId):null;
 if(famGoal){$('nextPrize').style.display='block';const pot=familyPot(famGoal.fpId),mine=familyShares(famGoal.fpId)[k.id]||0,left=famGoal.cost-pot;$('nextPrizeIcon').textContent=famGoal.icon||'🎁';$('nextPrizeLabel').textContent='👨‍👩‍👧 Family prize goal';$('nextPrizeName').textContent=famGoal.name;$('nextPrizeNote').textContent=left>0?left+' to go':'Ready! 🎉';setBar($('nextPrizeBar'),Math.min(100,Math.round(pot/famGoal.cost*100)));$('nextPrizeHint').textContent=left>0?'Together: '+pot+' of '+famGoal.cost+' · you put in '+mine+' · add points in the Prize Shop':'Ready! A grown-up can hand it out in the Prize Shop.';$('nextPrize').classList.toggle('ready',left<=0);}
 else if(prizes.length&&goal){$('nextPrizeIcon').textContent=goal.icon||'🎁';$('nextPrizeLabel').textContent='🎯 My prize goal';$('nextPrizeName').textContent=goal.name;const left=goal.cost-pts;$('nextPrizeNote').textContent=left>0?left+' to go':'Ready! 🎉';setBar($('nextPrizeBar'),Math.min(100,Math.round(pts/goal.cost*100)));$('nextPrizeHint').textContent=left>0?pts+' of '+goal.cost+' points · tap to change':'Open the Prize Shop to get it!';$('nextPrize').classList.toggle('ready',left<=0);}
 else if(prizes.length){$('nextPrize').classList.remove('ready');if(nxt){$('nextPrizeIcon').textContent=nxt.icon||'🎁';$('nextPrizeLabel').textContent='Next prize';$('nextPrizeName').textContent=nxt.name;$('nextPrizeNote').textContent=(nxt.cost-pts)+' to go';setBar($('nextPrizeBar'),Math.min(100,Math.round(pts/nxt.cost*100)));$('nextPrizeHint').textContent='Tap to pick the prize you want most';}else{$('nextPrizeIcon').textContent='🎉';$('nextPrizeLabel').textContent='Great job';$('nextPrizeName').textContent='You can redeem any prize!';$('nextPrizeNote').textContent='';setBar($('nextPrizeBar'),100);$('nextPrizeHint').textContent='Tap to pick a goal';$('nextPrize').classList.add('ready');}}

 const ul=$('recentList');ul.innerHTML='';
 mine.filter(h=>h.type==='chore'||h.prizeId).sort((x,y)=>new Date(y.date)-new Date(x.date)).slice(0,4).forEach(h=>{const li=document.createElement('li'),ic=document.createElement('span'),t=document.createElement('span'),p=document.createElement('span'),s=document.createElement('small');const prize=!!h.prizeId;ic.className='ra-ic'+(prize?' prize':'');ic.innerHTML=prize?'<svg class="ico" style="--ic:#ec659e"><use href="#i-gift"/></svg>':'<svg class="ico" style="--ic:#1f9e6e"><use href="#i-check"/></svg>';t.textContent=prize?h.prizeName:h.choreName;p.className='ra-p'+(prize?' minus':'');p.textContent=prize?'−'+h.cost:'+'+h.points;s.textContent=timeAgo(h.date);li.append(ic,t,p,s);ul.append(li);});
 if(!ul.children.length){const li=document.createElement('li');li.className='ra-empty';li.textContent='Complete a chore to see activity here.';ul.append(li);}
 const sel=state.chores.find(c=>c.id===selectedId),meta=$('resultMeta');meta.innerHTML='';
 if(sel&&!spinning){const a=document.createElement('span');a.className='chip pts';a.textContent='⭐ +'+sel.points+' points';const b=document.createElement('span');b.className='chip';b.textContent=choreMode(sel)==='individual'?'Individual':'Shared';meta.append(a,b);}
 renderApprovalBadge();{const lbl=approvalOn()?' Done! Send to a parent':' Complete Chore & Earn Points';[$('completeBtn'),$('popComplete')].forEach(b=>{if(b&&b.lastChild&&b.lastChild.nodeType===3)b.lastChild.textContent=lbl;});}
 $('shopBalance').textContent=k?k.points:0;$('completeBtn').disabled=!selectedId||spinning||!k;const center=$('wheelCenter');center.classList.toggle('disabled',spinning||!left||!k);center.setAttribute('aria-disabled',String(spinning||!left||!k));
}
let popTimer=null;
function hidePopNow(){clearTimeout(popTimer);const p=$('resultPop');if(p){p.hidden=true;p.classList.remove('leaving');}}
function showResultPop(){
 const pop=$('resultPop'),c=state.chores.find(x=>x.id===selectedId);if(!pop||!c||spinning)return;
 $('popKicker').textContent=(kid()?kid().name+', your':'Your')+' chore is…';$('popText').textContent=c.name;$('popMeta').textContent='⭐ +'+c.points+' points · '+(choreMode(c)==='individual'?'Individual':'Shared');
 const t=pop.querySelector('.pop-timer i');t.style.animation='none';void t.offsetWidth;t.style.animation='popTimer 3s linear forwards';
 pop.classList.remove('leaving');pop.hidden=false;clearTimeout(popTimer);popTimer=setTimeout(minimizePop,3000);
}
function minimizePop(){
 const pop=$('resultPop');if(!pop||pop.hidden)return;clearTimeout(popTimer);
 const card=pop.querySelector('.pop-card'),dock=document.querySelector('.chore-dock');
 if(matchMedia('(prefers-reduced-motion:reduce)').matches||!card.animate||!dock){pop.hidden=true;return;}
 const a=card.getBoundingClientRect(),b=dock.getBoundingClientRect(),dx=(b.left+b.width/2)-(a.left+a.width/2),dy=(b.top+b.height/2)-(a.top+a.height/2),sc=Math.max(.3,Math.min(1,b.width/a.width))*.85;
 pop.classList.add('leaving');
 const an=card.animate([{transform:'none',opacity:1},{transform:`translate(${dx}px,${dy}px) scale(${sc})`,opacity:.2}],{duration:600,easing:'cubic-bezier(.55,0,.75,.35)',fill:'forwards'});
 an.onfinish=()=>{pop.hidden=true;pop.classList.remove('leaving');an.cancel();dock.classList.remove('dock-flash');void dock.offsetWidth;dock.classList.add('dock-flash');};
}
$('popLater').addEventListener('click',minimizePop);
$('resultPop').addEventListener('click',e=>{if(e.target.id==='resultPop')minimizePop();});
$('popComplete').addEventListener('click',()=>{hidePopNow();$('completeBtn').click();});
function kickPointer(){const p=document.querySelector('.pointer');if(!p)return;p.classList.remove('hit');void p.offsetWidth;p.classList.add('hit');}
function renderKidsAndStats(){renderKids();renderStats();}
function renderManager(){
 const list=$('choreList');list.innerHTML='';$('managerCount').textContent=`${state.chores.length} chores · checked chores appear on the wheel`;
 state.chores.forEach((c,idx)=>{const locked=idx>=Number(tierRules().maxChores);
  const row=document.createElement('div');row.className='chore-item'+(!c.enabled?' off':'');
  const check=document.createElement('input');check.type='checkbox';check.checked=c.enabled;check.title='Include on wheel';check.addEventListener('change',()=>{c.enabled=check.checked;if(selectedId===c.id)selectedId=null;save();renderAll();});
  const name=document.createElement('div');name.className='chore-name';name.textContent=c.name;const ptsTag=document.createElement('span');ptsTag.className='chore-pts';{const n=Number(c.points)||0;ptsTag.textContent=n+(n===1?' pt':' pts');}name.append(ptsTag);
  const edit=document.createElement('button');edit.className='mini-btn';edit.textContent='Edit';edit.addEventListener('click',()=>{const inp=document.createElement('input');inp.className='config-input';inp.value=c.name;inp.maxLength=70;inp.setAttribute('aria-label','Chore name');const ptsWrap=document.createElement('label');ptsWrap.className='pts-field';const ptsIn=document.createElement('input');ptsIn.className='config-input short';ptsIn.type='number';ptsIn.min='0';ptsIn.max='10000';ptsIn.inputMode='numeric';ptsIn.value=Number(c.points)||0;ptsIn.setAttribute('aria-label','Points for '+c.name);const ptsLbl=document.createElement('span');ptsLbl.textContent='pts';ptsWrap.append(ptsIn,ptsLbl);const box=document.createElement('div');box.className='chore-edit';box.append(inp,ptsWrap);const saveB=document.createElement('button');saveB.className='mini-btn';saveB.textContent='Save';const cancel=document.createElement('button');cancel.className='mini-btn';cancel.textContent='Cancel';const doSave=()=>{if(!cleanName(inp.value)){toast('Enter a chore name.');return;}const p=Math.round(Number(ptsIn.value));if(!Number.isFinite(p)||p<0||p>10000){toast('Points must be a number from 0 to 10000.');ptsIn.focus();return;}c.name=cleanName(inp.value);c.points=p;save();renderAll();};saveB.onclick=doSave;[inp,ptsIn].forEach(el=>el.addEventListener('keydown',ev=>{if(ev.key==='Enter'){ev.preventDefault();doSave();}}));cancel.onclick=renderManager;row.replaceChild(box,name);actions.replaceChildren(saveB,cancel);inp.focus();inp.select();});
  const modeWrap=document.createElement('div');modeWrap.className='mode-toggle';modeWrap.title='Individual: each player completes separately. Shared: first to finish removes it for everyone.';
  const individual=document.createElement('button');individual.type='button';individual.className='mode-btn'+(choreMode(c)==='individual'?' active':'');individual.textContent='Individual';individual.setAttribute('aria-pressed',String(choreMode(c)==='individual'));
  const shared=document.createElement('button');shared.type='button';shared.className='mode-btn'+(choreMode(c)==='shared'?' active':'');shared.textContent='Shared';shared.setAttribute('aria-pressed',String(choreMode(c)==='shared'));
  individual.addEventListener('click',()=>{choreModes[c.id]='individual';saveChoreModes();renderAll();toast('Individual mode: each player can complete this chore.');});
  shared.addEventListener('click',()=>{choreModes[c.id]='shared';saveChoreModes();renderAll();toast('Shared mode: first player to complete it removes it for everyone.');});
  modeWrap.append(individual,shared);
  const del=document.createElement('button');del.className='mini-btn delete-btn';del.textContent='Delete';del.addEventListener('click',()=>{state.chores=state.chores.filter(x=>x.id!==c.id);delete choreModes[c.id];delete choreRepeat[c.id];saveRepeat();if(choreTimers[c.id]){delete choreTimers[c.id];saveMap(TIMERS_KEY,choreTimers);}Object.keys(lastDone).filter(key=>key.startsWith(c.id+'|')).forEach(key=>delete lastDone[key]);saveLastDone();saveChoreModes();if(selectedId===c.id)selectedId=null;save();renderAll();toast('Chore deleted.');});
  const actions=document.createElement('div');actions.style.display='flex';actions.style.gap='5px';actions.append(edit,del);const controls=document.createElement('div');controls.className='chore-controls';controls.append(modeWrap,actions);
  const rep=document.createElement('label');rep.className='chore-repeat';rep.append(document.createTextNode('Frequency '));
  const sel=document.createElement('select');sel.setAttribute('aria-label','Frequency for '+c.name);
  REPEAT_CHOICES.forEach(([v,t])=>{const o=document.createElement('option');o.value=String(v);o.textContent=t;sel.append(o);});
  if(!REPEAT_CHOICES.some(([v])=>v===repeatDays(c))){const o=document.createElement('option');o.value=String(repeatDays(c));o.textContent='Every '+repeatDays(c)+' days';sel.append(o);}
  sel.value=String(repeatDays(c));
  sel.addEventListener('change',()=>{const n=Number(sel.value);if(n>1)choreRepeat[c.id]=n;else delete choreRepeat[c.id];saveRepeat();if(selectedId===c.id)selectedId=null;renderAll();toast(n>1?'Frequency: '+sel.options[sel.selectedIndex].text.toLowerCase()+', counted from the last time it is done.':'Frequency: every day.');});
  rep.append(sel);const kd=kid(),wait=kd?daysUntilDue(c,kd):0;if(wait>0){const nx=document.createElement('span');nx.className='chore-next';nx.textContent='Back in '+wait+(wait===1?' day':' days');rep.append(nx);}
  const tl=document.createElement('div');tl.className='chore-timer';const tcfg=choreTimers[c.id]||{};
  const tlab=document.createElement('span');
  const tval=document.createElement('input');tval.type='number';tval.min='0';tval.max='999';tval.inputMode='numeric';tval.className='config-input short';tval.value=Number(tcfg.value)||0;tval.setAttribute('aria-label','Time limit for '+c.name+' (0 means no time limit)');
  const tunit=document.createElement('select');tunit.setAttribute('aria-label','Time limit unit for '+c.name);[['min','min'],['hr','hours']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;tunit.append(o);});tunit.value=tcfg.unit==='hr'?'hr':'min';
  const tmode=document.createElement('select');tmode.setAttribute('aria-label','When time runs out for '+c.name);[['back','then back on the wheel'],['penalty','then lose points']].forEach(([v,t])=>{const o=document.createElement('option');o.value=v;o.textContent=t;tmode.append(o);});tmode.value=tcfg.mode==='penalty'?'penalty':'back';
  const tpen=document.createElement('input');tpen.type='number';tpen.min='1';tpen.max='10000';tpen.inputMode='numeric';tpen.className='config-input short';tpen.value=Number(tcfg.penalty)||Math.max(1,Number(c.points)||1);tpen.setAttribute('aria-label','Points lost for '+c.name);
  const tpenl=document.createElement('span');tpenl.textContent='pts';
  const showT=()=>{const on=Number(tval.value)>0;tunit.hidden=!on;tmode.hidden=!on;const pen=on&&tmode.value==='penalty';tpen.hidden=!pen;tpenl.hidden=!pen;tlab.textContent=on?'Time limit':'Time limit (0 = off)';};
  const saveT=()=>{const v=Math.max(0,Math.round(Number(tval.value)||0));tval.value=v;if(v>0)choreTimers[c.id]={value:v,unit:tunit.value,mode:tmode.value,penalty:Math.max(1,Math.round(Number(tpen.value)||1))};else delete choreTimers[c.id];saveMap(TIMERS_KEY,choreTimers);showT();};
  [tval,tunit,tmode,tpen].forEach(el=>el.addEventListener('change',saveT));tval.addEventListener('input',showT);tmode.addEventListener('input',showT);
  tl.append(tlab,tval,tunit,tmode,tpen,tpenl);showT();
  row.append(check,name,controls,rep,tl);list.append(row);

  if(locked){row.classList.add('locked');row.querySelectorAll('input,button').forEach(el=>el.disabled=true);const dl=row.querySelector('.delete-btn');if(dl)dl.disabled=false;const tag=document.createElement('button');tag.type='button';tag.className='mini-btn lock-tag';tag.innerHTML='<svg class="ico"><use href="#i-lock"/></svg> Premium';tag.onclick=()=>showUpgrade('Free includes your first '+tierRules().maxChores+' chores. Upgrade to use more.');row.append(tag);}
 });
}
const mixHex=(h,p)=>{const n=parseInt(h.slice(1),16),r=(n>>16)&255,g=(n>>8)&255,b=n&255,t=p<0?0:255,q=Math.abs(p);return 'rgb('+Math.round(r+(t-r)*q)+','+Math.round(g+(t-g)*q)+','+Math.round(b+(t-b)*q)+')';};
function drawRim(cx,cy){
 const R=446,inner=388,rim=T().rimColor||'#7357e8';ctx.save();
 const rg=ctx.createRadialGradient(cx,cy,inner,cx,cy,R);rg.addColorStop(0,mixHex(rim,-.35));rg.addColorStop(.45,rim);rg.addColorStop(1,mixHex(rim,.3));
 ctx.beginPath();ctx.arc(cx,cy,R,0,Math.PI*2);ctx.arc(cx,cy,inner,0,Math.PI*2,true);ctx.fillStyle=rg;ctx.fill();
 ctx.lineWidth=3;ctx.strokeStyle='#ffffff88';ctx.beginPath();ctx.arc(cx,cy,R-1.5,0,Math.PI*2);ctx.stroke();
 ctx.strokeStyle='#00000030';ctx.beginPath();ctx.arc(cx,cy,inner+2,0,Math.PI*2);ctx.stroke();
 const n=24,flick=Math.floor(rotation*3);
 for(let i=0;i<n;i++){const ang=rotation+i*Math.PI*2/n,x=cx+Math.cos(ang)*417,y=cy+Math.sin(ang)*417,lit=(i+flick)%2===0;ctx.beginPath();ctx.arc(x,y,9.5,0,Math.PI*2);ctx.shadowColor=lit?'#fff7c2':'transparent';ctx.shadowBlur=lit?16:0;ctx.fillStyle=lit?'#fffbe0':'#ffe9a88c';ctx.fill();}
 ctx.restore();
}
function labelTone(base){const L=relLum(hexRgb(base)),dk='#2d2447';return contrastOf(L,relLum(hexRgb(dk)))>=contrastOf(L,1)?{fill:dk,stroke:'#ffffffb0'}:{fill:'#ffffff',stroke:'#1a1433b3'};}
// Chore names: remove hidden control / text-direction characters and extra spaces (keeps emoji joiners).
function cleanName(s){return String(s==null?'':s).replace(/[\u0000-\u001F\u007F\u200B\u200E\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/g,' ').replace(/\s+/g,' ').trim();}
const GSEG=(window.Intl&&Intl.Segmenter)?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
function graphemes(s){return GSEG?Array.from(GSEG.segment(s),x=>x.segment):Array.from(s);}
// Fit a label between the center hub and the rim: shrink the font a little first, then shorten whole characters (never half an emoji).
function fitLabel(name,maxW,base){let size=base;const min=Math.max(16,Math.round(base*.74));const setF=()=>{ctx.font=`900 ${size}px system-ui`;};setF();
 while(ctx.measureText(name).width>maxW&&size>min){size--;setF();}
 if(ctx.measureText(name).width<=maxW)return name;
 const g=graphemes(name);while(g.length>1&&ctx.measureText(g.join('').trimEnd()+'…').width>maxW)g.pop();return g.join('').trimEnd()+'…';}
function hubRadius(){try{const h=$('wheelCenter'),cw=canvas.clientWidth;if(h&&cw)return h.offsetWidth/cw*canvas.width/2;}catch(e){}return 108;}
function drawWheel(){
 const list=active(),w=canvas.width,cx=w/2,cy=w/2,r=394,acc=T().wheelAccent||'#ffffff';ctx.clearRect(0,0,w,w);drawRim(cx,cy);
 if(!list.length){ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle='#eee9fa';ctx.fill();ctx.fillStyle='#706987';ctx.textAlign='center';const any=state.chores.some(c=>c.enabled);ctx.font='bold 40px system-ui';ctx.fillText(any?'All done! 🎉':'No chores yet',cx,cy-70);ctx.font='600 26px system-ui';ctx.fillText(any?(state.chores.some(c=>c.enabled&&repeatDays(c)>1&&!isDue(c,kid()))?'Other chores come back on their schedule':'Reset completed chores to spin again'):'Add some in Configure',cx,cy+90);return;}
 const step=Math.PI*2/list.length,hubR=hubRadius();
 list.forEach((c,i)=>{const start=-Math.PI/2+i*step+rotation,end=start+step;ctx.beginPath();ctx.moveTo(cx,cy);ctx.arc(cx,cy,r,start,end);ctx.closePath();const pal=wheelPalette(),base=pal[i%pal.length],lt=labelTone(base),g=ctx.createRadialGradient(cx,cy,r*.12,cx,cy,r);g.addColorStop(0,'#ffffffaa');g.addColorStop(.38,base);g.addColorStop(.92,base);g.addColorStop(1,'#00000030');ctx.fillStyle=g;ctx.fill();ctx.strokeStyle=acc;ctx.lineWidth=5;ctx.stroke();ctx.save();ctx.translate(cx,cy);ctx.rotate(start+step/2);ctx.direction='ltr';ctx.textAlign='right';ctx.textBaseline='middle';const label=fitLabel(cleanName(c.name)||'Chore',(r-34)-(hubR+14),list.length>12?22:list.length>8?25:29);ctx.lineJoin='round';ctx.lineWidth=6;ctx.strokeStyle=lt.stroke;ctx.strokeText(label,r-34,0);ctx.fillStyle=lt.fill;ctx.fillText(label,r-34,0);ctx.restore();});
 const gl=ctx.createRadialGradient(cx-r*.38,cy-r*.45,r*.04,cx,cy,r);gl.addColorStop(0,'#ffffff59');gl.addColorStop(.45,'#ffffff12');gl.addColorStop(1,'#ffffff00');ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fillStyle=gl;ctx.fill();
 ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.strokeStyle=acc;ctx.lineWidth=12;ctx.stroke();
 for(let i=0;i<list.length;i++){const ang=-Math.PI/2+i*step+rotation,x=cx+Math.cos(ang)*r,y=cy+Math.sin(ang)*r;ctx.save();ctx.shadowColor='#0005';ctx.shadowBlur=8;ctx.beginPath();ctx.arc(x,y,11,0,Math.PI*2);const pg=ctx.createRadialGradient(x-3,y-3,1,x,y,11);pg.addColorStop(0,mixHex(acc,.55));pg.addColorStop(1,mixHex(acc,-.12));ctx.fillStyle=pg;ctx.fill();ctx.restore();}
 ctx.save();ctx.shadowColor='#2b1a5a55';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(cx,cy,98,0,Math.PI*2);ctx.fillStyle='#ffffff';ctx.fill();ctx.restore();ctx.beginPath();ctx.arc(cx,cy,98,0,Math.PI*2);ctx.lineWidth=6;ctx.strokeStyle=T().rimColor||'#7357e8';ctx.stroke();
}
function popResult(){const rc=document.querySelector('.result-card');if(!rc)return;rc.classList.remove('pop');void rc.offsetWidth;rc.classList.add('pop');}
function celebrateBurst(){popResult();if(!window.FX)return;let ef=T().celebrationEffect||'confetti';try{FX.play(ef);}catch(e){console.error('ChoreBoard effect error',e);}}
function resetResult(){$('resultKicker').textContent='Ready When You Are';$('resultText').textContent='Tap the middle of the wheel to spin!';$('resultHint').textContent='No peeking — let the wheel decide!';}
function ensureAudio(){if(!audioCtx){const AC=window.AudioContext||window.webkitAudioContext;if(AC)audioCtx=new AC();}if(audioCtx?.state==='suspended')audioCtx.resume();}
function tone(freq=650,dur=.07,vol=.12){
 if(muted||!audioCtx||!window.SFX||T().spinSound==='silent')return;
 try{SFX.tick(audioCtx,T().spinSound,freq,dur,vol*Number($('volume').value)/100);}catch(e){console.error('ChoreBoard sound error',e);}
}
function previewSelectedSound(){
 if(muted){toast('Sound is off. Turn it on with the speaker button.');return;}
 ensureAudio();if(!audioCtx)return;
 const chosen=$('spinSound').value;if(chosen==='silent'){toast('Spin sound is set to silent.');return;}
 const v=Number($('volume').value)/100,play=(f,d,vol)=>{try{SFX.tick(audioCtx,chosen,f,d,vol*v);}catch(e){console.error('ChoreBoard sound error',e);}};
 play(620,.22,.18);
 if(['wheelClick','ratchet','mechanical','casino','robot'].includes(chosen))setTimeout(()=>play(820,.09,.14),130);
}
function norm(a){return((a%(Math.PI*2))+Math.PI*2)%(Math.PI*2);}
function spin(){
 const list=active();if(spinning||!list.length||!kid())return;ensureAudio();markSpun();hidePopNow();spinning=true;if(kid()){kid().pendingChoreId=null;stopTimer(kid().id);}selectedId=null;save();$('wheel').closest('.wheel-panel').classList.add('is-spinning');renderStats();$('resultKicker').textContent='The Wheel Is Choosing…';$('resultText').textContent='Good luck!';$('resultHint').textContent='The arrow decides!';
 const SA=T().spinAnimation;
 const startR=rotation,target=startR+(SA==='quick'?4:SA==='steady'?5:6+Math.random()*3)*Math.PI*2+Math.random()*Math.PI*2,
 duration=SA==='quick'?3000:SA==='steady'?4200:SA==='bounce'?5600:SA==='slow'?7500:SA==='windup'?5400:5000,start=performance.now();let last=Math.floor(startR/(Math.PI*2/list.length));
 function frame(now){const t=Math.min(1,(now-start)/duration);
 let ease=1-Math.pow(1-t,SA==='steady'?2.5:SA==='slow'?5:4);
 if(SA==='bounce'){const tot=target-startR,os=.22;if(t<.8){ease=(1-Math.pow(1-t/.8,3))*(tot+os)/tot;}else{const v=(t-.8)/.2;ease=1+os*Math.pow(1-v,2)*Math.cos(v*Math.PI*2.5)/tot;}}
 if(SA==='windup'){ease=t<.14?-.012*Math.sin(Math.PI*t/.14):1-Math.pow(1-(t-.14)/.86,4);}
 rotation=startR+(target-startR)*ease;drawWheel();const mark=Math.floor(rotation/(Math.PI*2/list.length));if(mark!==last){tone(520+Math.random()*95,.055,.045);kickPointer();last=mark;}if(t<1){requestAnimationFrame(frame);return;}
 rotation=norm(rotation);const step=Math.PI*2/list.length,relative=norm((-Math.PI/2-rotation)+Math.PI/2),idx=Math.floor((relative+1e-9)/step)%list.length,winner=list[idx];selectedId=winner.id;if(kid()){kid().pendingChoreId=winner.id;startTimer(kid(),winner);}save();spinning=false;$('wheel').closest('.wheel-panel').classList.remove('is-spinning');$('resultKicker').textContent='✨ Your Chore Is…';$('resultText').textContent=winner.name;$('resultHint').textContent=`Complete it to earn ${winner.points} points!`;[523,659,784,1047].forEach((f,i)=>setTimeout(()=>tone(f,.17,.12),i*90));popResult();renderStats();showResultPop();}
 requestAnimationFrame(frame);
}
function startTimer(k,c){const t=timerFor(c);if(!k||!t)return;const cur=activeTimers[k.id];if(cur&&cur.choreId===c.id)return;activeTimers[k.id]={choreId:c.id,end:Date.now()+t.mins*60000,device:LOCAL_DEVICE};saveMap(ACTIVE_TIMERS_KEY,activeTimers);}
function stopTimer(kidId){if(activeTimers[kidId]){delete activeTimers[kidId];saveMap(ACTIVE_TIMERS_KEY,activeTimers);}}
function expireTimer(kidId){
 const t=activeTimers[kidId],k=state.kids.find(x=>x.id===kidId);
 if(!t||!k){stopTimer(kidId);return;}
 const c=state.chores.find(x=>x.id===t.choreId),cfg=choreTimers[t.choreId]||{};
 const still=k.pendingChoreId===t.choreId||(kid()&&kid().id===kidId&&selectedId===t.choreId);
 delete activeTimers[kidId];saveMap(ACTIVE_TIMERS_KEY,activeTimers);
 if(!still)return;
 k.pendingChoreId=null;if(kid()&&kid().id===kidId&&selectedId===t.choreId){selectedId=null;resetResult();hidePopNow();}
 const name=c?c.name:'the chore';
 if(cfg.mode==='penalty'&&Number(cfg.penalty)>0){const p=Math.min(Number(cfg.penalty),Math.max(0,k.points));k.points-=p;state.history.push({type:'penalty',kidId:k.id,choreId:t.choreId,choreName:name,points:-p,date:new Date(t.end).toISOString()});save();toast(`⏰ Time's up! ${k.name} lost ${p} ${p===1?'point':'points'} for "${name}".`);}
 else{save();toast(`⏰ Time's up! "${name}" went back on the wheel.`);}
 renderAll();
}
function tickTimers(){
 const now=Date.now();
 Object.keys(activeTimers).forEach(id=>{const t=activeTimers[id];if(t&&t.end<=now&&(t.device===LOCAL_DEVICE||!t.device))expireTimer(id);});
 const k=kid(),t=k&&activeTimers[k.id],show=!!(t&&t.choreId===selectedId&&!spinning);
 const txt=show?'⏱ '+fmtLeft(t.end-now)+' left':'';
 let chip=$('timerChip');if(show&&!chip&&$('resultMeta')){chip=document.createElement('span');chip.id='timerChip';chip.className='chip timer-chip';$('resultMeta').append(chip);}
 if(chip){if(show){chip.textContent=txt;chip.classList.toggle('urgent',t.end-now<60000);}else chip.remove();}
 const pm=$('popTimerText');if(pm){pm.textContent=txt;pm.hidden=!show;}
}
setInterval(tickTimers,1000);
function pendingApprovals(){return Object.values(approvals).filter(x=>x&&state.kids.some(k=>k.id===x.kidId)).sort((x,y)=>String(x.date).localeCompare(String(y.date)));}
function renderApprovalBadge(){const n=pendingApprovals().length,b=$('approvalBadge');if(!b)return;b.hidden=!n;$('approvalCount').textContent=n+' '+(n===1?'chore':'chores')+' waiting for approval';}
function decideApproval(id,ok){
 const a=approvals[id];if(!a)return;const k=state.kids.find(x=>x.id===a.kidId),c=state.chores.find(x=>x.id===a.choreId);
 delete approvals[id];saveMap(APPROVALS_KEY,approvals);
 if(k&&ok){k.points+=Number(a.points)||0;k.completed++;state.history.push({type:'chore',kidId:k.id,choreId:a.choreId,choreName:a.choreName,points:Number(a.points)||0,date:a.date});}
 if(k&&!ok){k.completedChores=(k.completedChores||[]).filter(x=>x!==a.choreId);if(sharedDone.get(a.choreId)===k.id){sharedDone.delete(a.choreId);saveSharedCompleted();}if(c&&repeatDays(c)>1){delete lastDone[lastKey(c,k)];saveLastDone();}}
 save();renderAll();renderApprovalList();
}
function renderApprovalList(){
 const list=$('approvalList');if(!list)return;list.innerHTML='';const items=pendingApprovals();
 $('approveAll').hidden=items.length<2;
 if(!items.length){const p=document.createElement('p');p.className='config-note';p.textContent='Nothing waiting. Nice work, everyone! 🎉';list.append(p);return;}
 items.forEach(a=>{const k=state.kids.find(x=>x.id===a.kidId);const row=document.createElement('div');row.className='approval-row';
  const who=document.createElement('div');who.className='approval-who';const em=document.createElement('span');em.className='approval-emo';em.textContent=kidEmoji(k);
  const txt=document.createElement('div');const t1=document.createElement('strong');t1.textContent=a.choreName;const t2=document.createElement('small');const d=new Date(a.date);t2.textContent=`${k.name} · +${a.points} pts · ${isNaN(d)?'':d.toLocaleString([],{weekday:'short',hour:'numeric',minute:'2-digit'})}`;txt.append(t1,t2);who.append(em,txt);
  const yes=document.createElement('button');yes.type='button';yes.className='mini-btn approve-yes';yes.textContent='✓ Approve';yes.onclick=()=>decideApproval(a.id,true);
  const no=document.createElement('button');no.type='button';no.className='mini-btn approve-no';no.textContent='✗ Not done';no.setAttribute('aria-label','Not done: put '+a.choreName+' back on the wheel');no.onclick=()=>decideApproval(a.id,false);
  const btns=document.createElement('div');btns.className='approval-btns';btns.append(yes,no);row.append(who,btns);list.append(row);});
}
function openApprovals(){renderApprovalList();open('approvalsBackdrop');}
function completeChore(){
 const k=kid(),c=state.chores.find(x=>x.id===selectedId);if(!k||!c||spinning)return;hidePopNow();stopTimer(k.id);
 if(approvalOn()){
  const id=makeId();approvals[id]={id,kidId:k.id,choreId:c.id,choreName:c.name,points:c.points,date:new Date().toISOString()};saveMap(APPROVALS_KEY,approvals);
  if(repeatDays(c)>1){lastDone[lastKey(c,k)]=dayNum(new Date());saveLastDone();}
  if(choreMode(c)==='individual'){k.completedChores=[...new Set([...(k.completedChores||[]),c.id])];}else{sharedDone.set(c.id,k.id);saveSharedCompleted();}
  k.pendingChoreId=null;selectedId=null;save();popResult();tone(880,.12,.14);
  $('resultKicker').textContent='Sent for approval ⏳';$('resultText').textContent=`+${c.points} points soon!`;$('resultHint').textContent=`${k.name}, a parent will check "${c.name}" and approve your points.`;
  renderAll();return;
 }
 const ptsBefore=k.points;k.points+=c.points;k.completed++;if(repeatDays(c)>1){lastDone[lastKey(c,k)]=dayNum(new Date());saveLastDone();}state.history.push({type:'chore',kidId:k.id,choreId:c.id,choreName:c.name,points:c.points,date:new Date().toISOString()});if(choreMode(c)==='individual'){k.completedChores=[...new Set([...(k.completedChores||[]),c.id])];}else{sharedDone.set(c.id,k.id);saveSharedCompleted();}k.pendingChoreId=null;
 const celebration=T().celebrationSound||'victoryFanfare';selectedId=null;save();playCelebrationSound(celebration);if(themeSettings.celebrationEnabled!==false)celebrateBurst();else popResult();$('resultKicker').textContent='Quest Completed! 🎉';$('resultText').textContent=`+${c.points} points!`;$('resultHint').textContent=`${k.name}, great work on "${c.name}"!`;tone(880,.12,.14);setTimeout(()=>tone(1175,.16,.13),100);barHold=true;renderAll();flyPoints(c.points,$('completeBtn'),ptsBefore,k.points,k.id);
}
function openManualSelect(){
 const k=kid(),list=active(),select=$('manualChoreSelect');select.innerHTML='';
 if(!k||!list.length){toast('No available chores for this player.');return;}
 list.forEach(c=>{const option=document.createElement('option');option.value=c.id;option.textContent=`${c.name} — ${c.points} points`;select.append(option);});
 if(selectedId&&list.some(c=>c.id===selectedId))select.value=selectedId;
 open('manualBackdrop');
}
function confirmManualSelect(){
 const c=active().find(x=>x.id===$('manualChoreSelect').value),k=kid();
 if(!c||!k){toast('Choose an available chore.');return;}
 selectedId=c.id;k.pendingChoreId=c.id;startTimer(k,c);save();$('resultKicker').textContent='Your Chosen Task';$('resultText').textContent=c.name;$('resultHint').textContent=`Complete it to earn ${c.points} points!`;close('manualBackdrop');renderStats();showResultPop();
}

function localDayStart(date){return new Date(date.getFullYear(),date.getMonth(),date.getDate());}
function historyRange(period,now=new Date()){
 const start=localDayStart(now),end=new Date(start);
 if(period==='weekly'){const daysSinceMonday=(start.getDay()+6)%7;start.setDate(start.getDate()-daysSinceMonday);end.setDate(start.getDate()+7);}
 else if(period==='monthly'){start.setDate(1);end.setMonth(start.getMonth()+1);}
 else end.setDate(start.getDate()+1);
 return {start,end};
}
function renderChoreHistory(){
 const k=kid(),list=$('historyList'),now=new Date(),range=historyRange(historyPeriod,now);
 $('historySubtitle').textContent=k?`Chores completed and prizes redeemed by ${k.name}.`:'No player selected.';
 document.querySelectorAll('[data-history-period]').forEach(btn=>{const active=btn.dataset.historyPeriod===historyPeriod;btn.classList.toggle('active',active);btn.setAttribute('aria-selected',String(active));});
 const entries=(state.history||[]).filter(item=>(item.type==='chore'||item.type==='prize'||item.type==='penalty')&&item.kidId===k?.id&&item.date).filter(item=>{const d=new Date(item.date);return !Number.isNaN(d.getTime())&&d>=range.start&&d<range.end;}).sort((a,b)=>new Date(b.date)-new Date(a.date));
 const label=historyPeriod==='daily'?'today':historyPeriod==='weekly'?'this week':'this month';
 const nChores=entries.filter(e=>e.type==='chore').length,nPrizes=entries.filter(e=>e.type==='prize').length;$('historySummary').textContent=`${nChores} ${nChores===1?'chore':'chores'} completed · ${nPrizes} ${nPrizes===1?'prize':'prizes'} redeemed ${label}`;
 list.innerHTML='';
 if(!entries.length){list.innerHTML=`<div class="history-empty">Nothing ${label} yet. Finish a chore or redeem a prize and it will appear here.</div>`;return;}
 entries.forEach(item=>{
  const row=document.createElement('div');row.className='history-entry';
  const main=document.createElement('div');main.className='history-entry-main';
  const name=document.createElement('div');name.className='history-entry-name';name.textContent=item.type==='prize'?'🎁 '+(item.prizeName||'Prize'):item.type==='penalty'?'⏰ Time ran out: '+(item.choreName||'chore'):(item.choreName||'Completed chore');
  const date=document.createElement('div');date.className='history-entry-date';date.textContent=new Date(item.date).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
  const points=document.createElement('div');points.className='history-entry-points';if(item.type==='prize'){points.textContent=`−${Number(item.cost)||0} pts`;points.classList.add('spent');}else if(item.type==='penalty'){points.textContent=`−${Math.abs(Number(item.points)||0)} pts`;points.classList.add('spent');}else points.textContent=`+${Number(item.points)||0} pts`;
  main.append(name,date);row.append(main,points);list.append(row);
 });
}
function openChoreHistory(){historyPeriod='daily';renderChoreHistory();open('historyBackdrop');}

function renderShop(){
 const grid=$('prizeGrid'),k=kid();$('shopBalance').textContent=k?k.points:0;grid.innerHTML='';
 renderFamilyShop();
 if(!state.prizes.length&&familyPrizes().length){return;}
 if(!state.prizes.length){grid.innerHTML='<div class="empty">No prizes yet. Add some in Configure!</div>';return;}
 state.prizes.slice(0,Number(tierRules().maxPrizes)).forEach(p=>{const card=document.createElement('div');card.className='prize';const icon=document.createElement('div');icon.className='prize-icon';icon.textContent=p.icon||'🎁';const name=document.createElement('div');name.className='prize-name';name.textContent=p.name;const desc=document.createElement('div');desc.className='prize-desc';desc.textContent='A special reward for your hard work!';const foot=document.createElement('div');foot.className='prize-foot';const cost=document.createElement('span');cost.className='cost';cost.innerHTML='<svg class="ico" style="--ic:#d68a00"><use href="#i-star"/></svg> '+p.cost+' points';const btn=document.createElement('button');btn.className='redeem';btn.textContent='Redeem';btn.disabled=!k||k.points<p.cost;btn.addEventListener('click',()=>{if(!k||k.points<p.cost)return;if(!confirm('Redeem "'+p.name+'" for '+p.cost+' points?'))return;k.points-=p.cost;state.history.push({type:'prize',kidId:k.id,prizeId:p.id,prizeName:p.name,cost:p.cost,date:new Date().toISOString()});save();renderAll();toast(`${p.name} redeemed! Ask a grown-up to approve your prize.`);});foot.append(cost,btn);card.append(icon,name,desc,foot);grid.append(card);});
}
function renderAll(){renderKidsAndStats();renderManager();drawWheel();renderShop();applyFeatureLocks();}
const modalStack=[];let navArmed=0,navIgnore=0;
const CapApp=(window.Capacitor&&Capacitor.Plugins&&Capacitor.Plugins.App)||null,NATIVE_BACK=!!(CapApp&&CapApp.addListener);
function navPush(){if(NATIVE_BACK)return;try{history.pushState({cb:1},'');navArmed++;}catch(e){}}
function navRelease(){setTimeout(()=>{if(modalStack.length||navArmed<1)return;navArmed--;navIgnore++;try{history.back();}catch(e){navIgnore--;}},60);}
function handleBackPress(){
 const cp=document.querySelector('.color-pop-backdrop');
 if(cp&&getComputedStyle(cp).display!=='none'){closeColorPop();return;}
 if(modalStack.length){closeModal(modalStack[modalStack.length-1],false);return;}
 const rp=$('resultPop');if(rp&&!rp.hidden){minimizePop();return;}
 try{CapApp.exitApp();}catch(e){}
}
if(NATIVE_BACK){try{CapApp.addListener('backButton',handleBackPress);}catch(e){console.error('ChoreBoard back button',e);}}
window.addEventListener('popstate',()=>{
 if(navIgnore>0){navIgnore--;return;}
 navArmed=Math.max(0,navArmed-1);
 if(modalStack.length){const top=modalStack[modalStack.length-1];closeModal(top,true);if(modalStack.length)navPush();}
 else if(!$('resultPop').hidden){$('popLater').click();}
});
function open(id){const el=$(id);el.style.display='flex';if(modalStack.indexOf(id)<0)modalStack.push(id);if(navArmed<1)navPush();}
function close(id){closeModal(id,false);}
function closeModal(id,fromBack){
 const at=modalStack.indexOf(id);if(at>=0)modalStack.splice(at,1);
 if(!fromBack&&!modalStack.length)navRelease();
 $(id).style.display='none';
 if(id==='introBackdrop')markIntroSeen();
 if(id==='configBackdrop')clearConfigDrafts();
 if(id==='accountBackdrop'){['acctPass','acctNewPass','acctDeleteConfirm'].forEach(x=>{const el=$(x);if(el)el.value='';});}
 if(['configBackdrop','themeBackdrop','managerBackdrop'].includes(id))parentAuthenticated=false;
 if(id==='parentAuthBackdrop')pendingParentAction=null;
}
function configure(){
 $('kidsConfig').innerHTML='';
 state.kids.slice(0,Number(tierRules().maxKids)).forEach(k=>{
  const row=document.createElement('div');row.className='config-kid';
  const head=document.createElement('div');head.className='config-kid-head';
  const inp=document.createElement('input');inp.className='config-input';inp.value=k.name;inp.maxLength=24;inp.dataset.kid=k.id;
  const del=document.createElement('button');del.className='mini-btn delete-btn';del.textContent='Remove';del.disabled=state.kids.length<=1;del.onclick=()=>{if(!confirm(`Remove ${k.name}? Their saved scoreboard will be removed.`))return;state.kids=state.kids.filter(x=>x.id!==k.id);if(currentKidId===k.id)currentKidId=state.kids[0]?.id||null;loadProfileTheme();configure();renderAll();};
  head.append(inp,del);
  const bonus=document.createElement('div');bonus.className='kid-bonus-row';
  const pointsLabel=document.createElement('label');pointsLabel.className='kid-points-label';pointsLabel.textContent='⭐ Current points';
  const points=document.createElement('input');points.className='config-input kid-points-input';points.type='number';points.min='0';points.max='1000000';points.step='1';points.value=k.points;points.dataset.kidPoints=k.id;points.setAttribute('aria-label',`Current points for ${k.name}`);
  bonus.append(pointsLabel,points);
  const emLabel=document.createElement('div');emLabel.className='kid-points-label emoji-label';emLabel.textContent='Emoji beside the name';
  const emRow=document.createElement('div');emRow.className='emoji-pick';emRow.setAttribute('role','group');emRow.setAttribute('aria-label','Choose an emoji for '+k.name);
  const curEm=kidEmoji(k),firstFew=KID_EMOJIS.slice(0,6);const shown=firstFew.includes(curEm)?firstFew:[...firstFew.slice(0,5),curEm];
  KID_EMOJIS.forEach(em=>{const eb=document.createElement('button');if(!shown.includes(em)){eb.hidden=true;eb.dataset.extra='1';}eb.type='button';eb.textContent=em;eb.setAttribute('aria-label','Emoji '+em);eb.setAttribute('aria-pressed',String(kidEmoji(k)===em));if(kidEmoji(k)===em)eb.className='on';eb.onclick=()=>{k.emoji=em;save();emRow.querySelectorAll('button').forEach(x=>{x.classList.toggle('on',x===eb);x.setAttribute('aria-pressed',String(x===eb));});renderKids();};emRow.append(eb);});
  const more=document.createElement('button');more.type='button';more.className='emoji-more';more.textContent='More ▾';more.setAttribute('aria-expanded','false');more.onclick=()=>{const open=more.getAttribute('aria-expanded')!=='true';emRow.querySelectorAll('[data-extra]').forEach(x=>{x.hidden=!open;});more.setAttribute('aria-expanded',String(open));more.textContent=open?'Fewer ▴':'More ▾';emRow.append(more);};emRow.append(more);
  row.append(head,emLabel,emRow,bonus);$('kidsConfig').append(row);
 });
 $('newChorePoints').value=0;
 $('prizesConfig').innerHTML='';
 state.prizes.slice(0,Number(tierRules().maxPrizes)).forEach(p=>{const row=document.createElement('div');row.className='config-prize';const icon=document.createElement('button');icon.type='button';icon.className='prize-icon-btn';icon.value=p.icon||'🎁';icon.textContent=icon.value;icon.dataset.icon=p.id;icon.setAttribute('aria-label','Choose an icon for '+p.name);icon.addEventListener('click',()=>pickEmoji(icon.value,em=>{icon.value=em;icon.textContent=em;}));const name=document.createElement('input');name.className='config-input';name.value=p.name;name.maxLength=50;name.dataset.prize=p.id;const cost=document.createElement('input');cost.className='config-input';cost.type='number';cost.min='0';cost.max='100000';cost.value=p.cost;cost.dataset.cost=p.id;const del=document.createElement('button');del.className='mini-btn delete-btn remove-prize';del.textContent='×';del.title='Remove prize';del.onclick=()=>{state.prizes=state.prizes.filter(x=>x.id!==p.id);configure();};row.append(icon,name,cost,del);$('prizesConfig').append(row);});
 renderFamilyPrizesConfig();
}
function setConfigTab(name){document.querySelectorAll('[data-config-tab]').forEach(b=>{const on=b.dataset.configTab===name;b.classList.toggle('active',on);b.setAttribute('aria-selected',String(on));});document.querySelectorAll('[data-config-pane]').forEach(p=>p.classList.toggle('active',p.dataset.configPane===name));}
document.querySelectorAll('[data-config-tab]').forEach(b=>b.addEventListener('click',()=>setConfigTab(b.dataset.configTab)));
$('addForm').addEventListener('submit',e=>{e.preventDefault();if(!gateLimit('chores'))return;const inp=$('newChore'),name=cleanName(inp.value);if(!name)return;const pv=$('newChorePoints').value.trim();let pts=pv===''?0:Math.round(Number(pv));if(!Number.isFinite(pts)||pts<0||pts>10000){toast('Points must be a number from 0 to 10000.');$('newChorePoints').focus();return;}const chore={id:makeId(),name,enabled:true,points:pts};$('newChorePoints').value=0;state.chores.push(chore);choreModes[chore.id]='shared';saveChoreModes();inp.value='';save();renderAll();inp.focus();});
$('addKidBtn').addEventListener('click',()=>{if(!gateLimit('kids'))return;const name=$('newKidName').value.trim();if(!name){toast('Enter a kid name first.');return;}const k={id:makeId(),name,points:0,completed:0,completedChores:[],pendingChoreId:null};saveActiveProfileTheme();state.kids.push(k);currentKidId=k.id;themeSettings={...themeDefaults};loadProfileTheme();$('newKidName').value='';configure();renderAll();});
$('newPrizeIcon').addEventListener('click',()=>pickEmoji($('newPrizeIcon').value,em=>{$('newPrizeIcon').value=em;$('newPrizeIcon').textContent=em;}));
$('addPrizeBtn').addEventListener('click',()=>{if(!gateLimit('prizes'))return;const name=$('newPrizeName').value.trim(),cost=Math.max(0,Number($('newPrizeCost').value)||0);if(!name){toast('Enter a prize name first.');return;}if($('newPrizeFamily').checked){if(!(cost>=1)){toast('Give the family prize a cost of at least 1 point.');return;}addFamilyPrize(name,cost,$('newPrizeIcon').value||'🎁');$('newPrizeFamily').checked=false;}else state.prizes.push({id:makeId(),name,cost,icon:$('newPrizeIcon').value||'🎁'});$('newPrizeIcon').value='🎁';$('newPrizeIcon').textContent='🎁';$('newPrizeName').value='';$('newPrizeCost').value='';configure();});
$('saveConfig').addEventListener('click',()=>{
 if(!parentAuthenticated){requestParentAccess(()=>{});return;}
 document.querySelectorAll('[data-kid]').forEach(inp=>{const k=state.kids.find(x=>x.id===inp.dataset.kid);if(k&&inp.value.trim())k.name=inp.value.trim();});
 document.querySelectorAll('[data-kid-points]').forEach(inp=>{const k=state.kids.find(x=>x.id===inp.dataset.kidPoints);if(k)k.points=Math.max(0,Math.min(1000000,Math.floor(Number(inp.value)||0)));});

 document.querySelectorAll('[data-chore]').forEach(inp=>{const c=state.chores.find(x=>x.id===inp.dataset.chore);if(c)c.points=Math.max(0,Number(inp.value)||0);});
 state.prizes.forEach(p=>{const n=document.querySelector(`[data-prize="${p.id}"]`),c=document.querySelector(`[data-cost="${p.id}"]`),i=document.querySelector(`[data-icon="${p.id}"]`);if(n&&n.value.trim())p.name=n.value.trim();if(c)p.cost=Math.max(0,Number(c.value)||0);if(i&&i.value.trim())p.icon=i.value.trim();});
 save();close('configBackdrop');renderAll();toast('Settings saved!');
});
/* ---------- Prize goal (each player picks the prize they are saving for) ---------- */
function openGoalPicker(){
 const k=kid();if(!k)return;
 const prizes=state.prizes.slice(0,Number(tierRules().maxPrizes)).filter(p=>p.cost>0).sort((x,y)=>x.cost-y.cost);
 const fams=familyPrizes();
 if(!prizes.length&&!fams.length){toast('Add prizes in Configure first.');return;}
 $('goalSub').textContent=k.name+', choose the prize you are saving up for.';
 const list=$('goalList');list.innerHTML='';
 const opt=(icon,label,costText,id,ready)=>{const b=document.createElement('button');b.type='button';b.className='goal-opt'+(ready?' ready':'');b.setAttribute('aria-pressed',String((k.goalPrizeId||null)===id));
  const i=document.createElement('span');i.className='goal-ic';i.textContent=icon;const n=document.createElement('span');n.className='goal-name';n.textContent=label;const c=document.createElement('span');c.className='goal-cost';c.textContent=costText;
  b.append(i,n,c);b.onclick=()=>{if(id)k.goalPrizeId=id;else delete k.goalPrizeId;save();renderAll();close('goalBackdrop');toast(id?'New goal set!':'Goal set to the next prize automatically.');};list.append(b);};
 opt('✨','Next prize automatically','',null,false);
 prizes.forEach(p=>opt(p.icon||'🎁',p.name,p.cost<=k.points?'Ready!':p.cost+' pts',p.id,p.cost<=k.points));
 if(fams.length){const h=document.createElement('h3');h.className='goal-group';h.textContent='👨‍👩‍👧 Family prizes (everyone puts in points)';list.append(h);
  fams.forEach(f=>{const pot=familyPot(f.fpId);opt(f.icon||'🎁',f.name,pot>=f.cost?'Ready!':pot+' / '+f.cost+' together','fam:'+f.fpId,pot>=f.cost);});}
 open('goalBackdrop');
}
$('nextPrize').addEventListener('click',openGoalPicker);
['nextPrize'].forEach(id=>$(id).addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openGoalPicker();}}));
/* ---------- Family prizes: the kids put their own points together toward one prize ----------
   Saved as entries in the history list ('familyPrize' and 'familyGive'). Older versions of the app keep
   history entries they don't know and ignore them, so family prizes survive syncing with a device that
   hasn't updated yet. Points a kid puts in come off their own total, which every version syncs. */
function familyPrizes(){
 const out=new Map();
 (state.history||[]).filter(h=>h&&h.type==='familyPrize'&&h.fpId).sort((a,b)=>String(a.date).localeCompare(String(b.date))).forEach(e=>{
  if(e.action==='add')out.set(String(e.fpId),{fpId:String(e.fpId),name:String(e.name||'Family prize'),icon:e.icon||'🎁',cost:Math.max(1,Number(e.cost)||1),date:e.date});
  else if(e.action==='remove')out.delete(String(e.fpId));
 });
 return [...out.values()];
}
function familyRoundStart(fpId){let last='';(state.history||[]).forEach(e=>{if(e&&e.type==='familyPrize'&&e.action==='redeem'&&String(e.fpId)===String(fpId)&&String(e.date)>last)last=String(e.date);});return last;}
function familyGives(fpId){const start=familyRoundStart(fpId);return (state.history||[]).filter(e=>e&&e.type==='familyGive'&&String(e.fpId)===String(fpId)&&String(e.date)>start);}
function familyPot(fpId){return familyGives(fpId).reduce((n,e)=>n+Math.max(0,Number(e.points)||0),0);}
function familyShares(fpId){const m={};familyGives(fpId).forEach(e=>{m[e.kidId]=(m[e.kidId]||0)+Math.max(0,Number(e.points)||0);});return m;}
function addFamilyPrize(name,cost,icon){state.history.push({type:'familyPrize',action:'add',fpId:makeId(),name:String(name).slice(0,50),icon,cost:Math.max(1,Math.round(cost)),date:new Date().toISOString()});save();renderAll();toast('Family prize added: '+icon+' '+name);}
function removeFamilyPrize(f){
 const pot=familyPot(f.fpId);
 if(!confirm(pot>0?'Remove "'+f.name+'"? The '+pot+' points the kids put in go back to them.':'Remove "'+f.name+'"?'))return;
 const now=new Date().toISOString(),shares=familyShares(f.fpId);
 Object.entries(shares).forEach(([kidId,pts])=>{const k=state.kids.find(x=>x.id===kidId);if(k)k.points+=pts;});
 state.history.push({type:'familyPrize',action:'remove',fpId:f.fpId,date:now});
 state.kids.forEach(k=>{if(k.goalPrizeId==='fam:'+f.fpId)delete k.goalPrizeId;});
 save();configure();renderAll();toast('Family prize removed.');
}
function giveToFamily(f,amount){
 const k=kid();if(!k)return;const pot=familyPot(f.fpId),room=f.cost-pot,amt=Math.min(Math.floor(amount),k.points,room);
 if(room<=0){toast('This prize already has enough points!');return;}
 if(amt<=0){toast(k.name+' needs more points first. Spin the wheel!');return;}
 if(!confirm('Put '+amt+' of '+k.name+'\'s points toward "'+f.name+'"?'))return;
 const before=k.points;k.points-=amt;
 state.history.push({type:'familyGive',fpId:f.fpId,kidId:k.id,points:amt,date:new Date().toISOString()});
 save();renderAll();
 const n=document.querySelector('#kidStrip .kid-tab.active .kp-num');if(n){countUp(n,before,k.points,500);}
 if(pot+amt>=f.cost){toast('🎉 '+(f.icon||'')+' '+f.name+' is ready! Ask a grown-up to hand it out.');try{if(window.FX)FX.play('fireworks');}catch(e){}}
 else toast(k.name+' put in '+amt+' points. '+(f.cost-pot-amt)+' more to go!');
}
function handOutFamilyPrize(f){
 requireParent('Parents only: solve this to hand out the family prize.',()=>{
  if(familyPot(f.fpId)<f.cost)return;
  const shares=familyShares(f.fpId),who=Object.entries(shares).map(([id,p])=>{const k=state.kids.find(x=>x.id===id);return (k?k.name:'Player')+' '+p;}).join(', ');
  state.history.push({type:'familyPrize',action:'redeem',fpId:f.fpId,name:f.name,cost:f.cost,shares,date:new Date().toISOString()});
  save();renderAll();toast('🎉 Enjoy '+f.name+'! Thanks to '+who+'.');
 });
}
function renderFamilyShop(){
 const wrap=$('familyShop'),grid=$('familyPrizeGrid');if(!wrap||!grid)return;const fams=familyPrizes(),k=kid();
 wrap.hidden=!fams.length;grid.innerHTML='';
 fams.forEach(f=>{
  const pot=familyPot(f.fpId),shares=familyShares(f.fpId),full=pot>=f.cost,room=f.cost-pot;
  const card=document.createElement('div');card.className='prize family-prize'+(full?' ready':'');
  const top=document.createElement('div');top.className='fp-top';
  const icon=document.createElement('div');icon.className='prize-icon';icon.textContent=f.icon||'🎁';
  const nm=document.createElement('div');nm.className='prize-name';nm.textContent=f.name;
  top.append(icon,nm);
  const prog=document.createElement('div');prog.className='fp-progress';
  const lbl=document.createElement('div');lbl.className='fp-label';lbl.textContent=full?'Ready! 🎉':pot+' of '+f.cost+' points · '+room+' to go';
  const bar=document.createElement('div');bar.className='np-bar fp-bar';const fill=document.createElement('i');fill.style.width=Math.min(100,Math.round(pot/f.cost*100))+'%';bar.append(fill);
  prog.append(lbl,bar);
  const who=document.createElement('div');who.className='fp-who';
  const list=state.kids.filter(x=>shares[x.id]).map(x=>kidEmoji(x)+' '+x.name+' '+shares[x.id]);
  who.textContent=list.length?'Put in so far: '+list.join(' · '):'Nobody has put in points yet. Be the first!';
  card.append(top,prog,who);
  const foot=document.createElement('div');foot.className='fp-actions';
  if(full){const b=document.createElement('button');b.className='redeem';b.type='button';b.textContent='Hand out prize (grown-up)';b.addEventListener('click',()=>handOutFamilyPrize(f));foot.append(b);}
  else{
   const can=k?Math.min(k.points,room):0;
   const note=document.createElement('div');note.className='fp-you';note.textContent=k?(k.name+', put in some of your '+k.points+' points:'):'';foot.append(note);
   const row=document.createElement('div');row.className='fp-chips';
   [5,10,25].filter(v=>v<room).forEach(v=>{const b=document.createElement('button');b.type='button';b.className='mini-btn fp-chip';b.textContent='+'+v;b.disabled=!k||k.points<v;b.addEventListener('click',()=>giveToFamily(f,v));row.append(b);});
   const all=document.createElement('button');all.type='button';all.className='redeem fp-chip';all.textContent=can>0?'+'+can+' (all I can)':'+0';all.disabled=can<=0;all.addEventListener('click',()=>giveToFamily(f,can));row.append(all);
   foot.append(row);
  }
  card.append(foot);grid.append(card);
 });
}
function renderFamilyPrizesConfig(){
 const wrap=$('familyPrizesConfigWrap'),box=$('familyPrizesConfig');if(!wrap||!box)return;const fams=familyPrizes();
 wrap.hidden=!fams.length;box.innerHTML='';
 fams.forEach(f=>{const row=document.createElement('div');row.className='fp-config-row';
  const t=document.createElement('span');t.className='fp-config-name';t.textContent=(f.icon||'🎁')+' '+f.name;
  const p=document.createElement('span');p.className='fp-config-pts';p.textContent=familyPot(f.fpId)+' / '+f.cost+' pts';
  const del=document.createElement('button');del.type='button';del.className='mini-btn delete-btn';del.textContent='×';del.title='Remove family prize';del.setAttribute('aria-label','Remove '+f.name);del.addEventListener('click',()=>removeFamilyPrize(f));
  row.append(t,p,del);box.append(row);});
}


/* ---------- Points fly to the scoreboard ---------- */
var barHold=false,heldBars=new Set();
function setBar(el,pct){if(!el)return;el.dataset.w=pct+'%';if(barHold)heldBars.add(el);else el.style.width=pct+'%';}
function releaseBars(){barHold=false;heldBars.forEach(el=>{el.style.width=el.dataset.w||el.style.width;});heldBars.clear();}
function inView(el){if(!el||!el.offsetParent)return false;const r=el.getBoundingClientRect();return r.width>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth;}
function countUp(el,from,to,ms){if(!el)return;const t0=performance.now();const step=t=>{const p=Math.min(1,(t-t0)/ms),e=1-Math.pow(1-p,3);el.textContent=Math.round(from+(to-from)*e);if(p<1)requestAnimationFrame(step);else el.textContent=to;};requestAnimationFrame(step);}
function bump(el){if(!el)return;el.classList.remove('pts-bump');void el.offsetWidth;el.classList.add('pts-bump');}
function kidTab(id){return [...document.querySelectorAll('#kidStrip .kid-tab')].find(b=>b.dataset.tabKid===String(id))||null;}
function flyPoints(points,from,oldPts,newPts,kidId){
 const tab=kidTab(kidId),tabNum=tab&&tab.querySelector('.kp-num'),nums=[tabNum,$('kidPoints')];
 const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(reduce||!tab||!document.body.animate){releaseBars();nums.forEach(el=>{if(el)el.textContent=newPts;});return;}
 nums.forEach(el=>{if(el)el.textContent=oldPts;});
 // The player's name is at the top: bring it into view first if the page is scrolled down.
 if(!inView(tab)){try{tab.scrollIntoView({behavior:'smooth',block:'nearest',inline:'nearest'});}catch(e){}setTimeout(()=>flyNow(points,from,oldPts,newPts,tab,tabNum,nums),450);}
 else flyNow(points,from,oldPts,newPts,tab,tabNum,nums);
}
function flyNow(points,from,oldPts,newPts,tab,tabNum,nums){
 const target=tabNum||tab;
 const src=[from,document.querySelector('.result-card')].find(inView),a=src?src.getBoundingClientRect():{left:innerWidth/2,top:innerHeight/2,width:0,height:0},b=target.getBoundingClientRect();
 const x0=a.left+a.width/2,y0=a.top+a.height/2,x1=b.left+b.width/2,y1=b.top+b.height/2;
 const chip=document.createElement('div');chip.className='fly-pts';chip.textContent='+'+points+' ⭐';chip.setAttribute('aria-hidden','true');
 chip.style.left=x0+'px';chip.style.top=y0+'px';document.body.append(chip);
 const dx=x1-x0,dy=y1-y0,lift=Math.min(140,Math.abs(dx)*.25+70);
 const an=chip.animate([
  {transform:'translate(-50%,-50%) scale(.6)',opacity:0},
  {transform:'translate(-50%,-50%) scale(1.35)',opacity:1,offset:.18},
  {transform:`translate(calc(-50% + ${dx*.5}px),calc(-50% + ${dy*.5-lift}px)) scale(1.1)`,opacity:1,offset:.6},
  {transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.55)`,opacity:.9}
 ],{duration:950,easing:'cubic-bezier(.45,0,.35,1)',fill:'forwards'});
 const land=()=>{chip.remove();releaseBars();nums.forEach(el=>{if(el)countUp(el,oldPts,newPts,650);});bump(tab);bump($('kidPoints'));bump($('nextPrize'));};
 an.onfinish=land;an.oncancel=land;
}

$('approvalToggle').checked=approvalOn();
$('approvalToggle').addEventListener('change',()=>{try{StorageAdapter.setItem(APPROVAL_KEY,$('approvalToggle').checked?'1':'0');}catch(e){}renderAll();toast($('approvalToggle').checked?'Finished chores now wait for a parent to approve.':'Finished chores earn points right away.');});
$('approvalBadge').addEventListener('click',()=>requireParent('Parents only: solve this to approve chores.',openApprovals));
$('approveAll').addEventListener('click',()=>{pendingApprovals().forEach(a=>decideApproval(a.id,true));toast('All approved! ⭐');});

$('nextPrize').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openGoalPicker();}});
// Typed-but-not-added text is cleared whenever Configure closes (X, Save Settings or Back).
/* ---------- Website only: "Get the app" (never shown inside the Android app) ---------- */
// Set to true once ChoreBoard Wheel is public on Google Play, so the website shows the Play button.
const PLAY_STORE_LIVE=false;
(function(){
 const native=!!(window.Capacitor&&Capacitor.isNativePlatform&&Capacitor.isNativePlatform());
 if(native)return;
 const standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
 const ua=navigator.userAgent||'',isIOS=/iPhone|iPad|iPod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1),isAndroid=/Android/i.test(ua);
 $('getAppPlay').hidden=!PLAY_STORE_LIVE;$('getAppPlaySoon').hidden=PLAY_STORE_LIVE;if(PLAY_STORE_LIVE)$('getAppAndroidLead').hidden=true;
 // Put the card for this device first.
 const box=$('getAppBackdrop').querySelector('.getapp-cards'),first=isIOS?$('getAppIOS'):isAndroid?$('getAppAndroid'):$('getAppPC');
 box.insertBefore(first,box.firstElementChild);
 const openGetApp=()=>open('getAppBackdrop');
 $('getAppBtn').addEventListener('click',openGetApp);
 $('introGetAppBtn').addEventListener('click',()=>{close('introBackdrop');openGetApp();});
 $('introGetApp').hidden=false;
 let hidden=false;try{hidden=localStorage.getItem('choreBoard.getAppHidden.v1')==='1';}catch(e){}
 if(!standalone&&!hidden)$('webGetApp').hidden=false;
 $('getAppHide').addEventListener('click',()=>{$('webGetApp').hidden=true;try{localStorage.setItem('choreBoard.getAppHidden.v1','1');}catch(e){}toast('Hidden. You can still find it under the ? button.');});
})();
function clearConfigDrafts(){
 ['newKidName','newChore','newPrizeName','newPrizeCost','newParentPin'].forEach(id=>{const el=$(id);if(el)el.value='';});
 const cp=$('newChorePoints');if(cp)cp.value=0;
 const ic=$('newPrizeIcon');if(ic){ic.value='🎁';ic.textContent='🎁';}
}
$('completeBtn').addEventListener('click',completeChore);
 $('choreHistoryBtn').addEventListener('click',openChoreHistory);
 document.querySelectorAll('[data-history-period]').forEach(btn=>btn.addEventListener('click',()=>{historyPeriod=btn.dataset.historyPeriod;renderChoreHistory();}));
 $('manualSelectBtn').addEventListener('click',openManualSelect);
 $('confirmManualSelect').addEventListener('click',confirmManualSelect);
$('wheelCenter').addEventListener('click',spin);
$('wheelCenter').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();spin();}});
$('familyScoreboardBtn').addEventListener('click',()=>requestParentAccess(()=>{configure();setConfigTab('players');open('configBackdrop');}));
$('configureBtn').addEventListener('click',openThemeSettings);
$('themeBackground').addEventListener('change',()=>{const pk=THEME_PACKS[$('themeBackground').value];if(pk){['uiAccent','rimColor','panelColor','cardColor','borderColor'].forEach(k=>{$(k).value=pk[k];});$('wheelAccent').value=pk.wheelAccent||'#ffffff';$('textMode').value='auto';renderTextSeg();if(typeof refreshSwatches==='function')refreshSwatches();}$('customColorRow').style.display=$('themeBackground').value==='custom'?'flex':'none';updateHints();});
['spinSound','spinAnimation','celebrationEffect','celebrationSound'].forEach(id=>$(id).addEventListener('change',updateHints));
const PALETTE=['#00e5e8','#e800b2','#2962ff','#6a00f4','#d500f9','#ff1744','#ff6d00','#ffd000','#00c853','#1de9b6','#00b0ff','#7357e8','#ff7197','#ff9f68','#a7d875','#65d9b5','#70baff','#a45ce8','#0b0820','#1a1240','#0f2d4d','#292443','#ffffff','#f6f3ff','#fff0c8','#ffe4ef','#e8fbff','#d8f3c8','#9b9bb0','#000000'];
const clamp01=v=>Math.max(0,Math.min(1,v));
function rgbToHsv(r,g,b){r/=255;g/=255;b/=255;const mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){if(mx===r)h=((g-b)/d)%6;else if(mx===g)h=(b-r)/d+2;else h=(r-g)/d+4;h*=60;if(h<0)h+=360;}return[h,mx?d/mx:0,mx];}
function hsvToHex(h,s,v){const c=v*s,x=c*(1-Math.abs((h/60)%2-1)),m=v-c;let r=0,g=0,b=0;if(h<60){r=c;g=x;}else if(h<120){r=x;g=c;}else if(h<180){g=c;b=x;}else if(h<240){g=x;b=c;}else if(h<300){r=x;b=c;}else{r=c;b=x;}return '#'+[r,g,b].map(t=>Math.round((t+m)*255).toString(16).padStart(2,'0')).join('');}
let colorTarget=null,cpH=270,cpS=.7,cpV=.9,colorWorking='#7357e8',cpDrag=false;
const colorPop=document.createElement('div');colorPop.className='color-pop-backdrop';
colorPop.innerHTML='<div class="color-pop" role="dialog" aria-modal="true" aria-label="Choose a color"><div class="color-pop-preview" id="colorPreview"><span id="colorSample">Sample text</span></div><div class="cp-sv" id="cpSV" role="slider" aria-label="Shade and brightness. Use the arrow keys." tabindex="0"><span class="cp-knob" id="cpKnob"></span></div><input type="range" id="cpHue" class="cp-hue" min="0" max="360" value="270" aria-label="Color"><div class="color-grid" id="colorGrid"></div><div class="color-hex-row"><input id="colorHex" class="config-input" maxlength="7" placeholder="#7357e8" aria-label="Hex color"><button class="color-ok" id="colorOk" type="button" aria-label="Use this color">✓</button><button class="color-cancel" id="colorCancel" type="button" aria-label="Cancel">✕</button></div></div>';
document.body.append(colorPop);
function paintPicker(forceHex){
 const hex=forceHex||hsvToHex(cpH,cpS,cpV);colorWorking=hex;
 $('colorPreview').style.background=hex;
 {const L=relLum(hexRgb(hex));$('colorSample').style.color=contrastOf(L,1)>=contrastOf(L,relLum([31,26,56]))?'#ffffff':'#1f1a38';}
 $('cpSV').style.setProperty('--cp-hue',hsvToHex(cpH,1,1));
 $('cpKnob').style.left=(cpS*100)+'%';$('cpKnob').style.top=((1-cpV)*100)+'%';
 $('cpHue').value=Math.round(cpH);
 if(document.activeElement!==$('colorHex'))$('colorHex').value=hex;
 $('colorGrid').querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.c===hex));
}
function setWorking(c){const rgb=hexRgb(c),hsv=rgbToHsv(rgb[0],rgb[1],rgb[2]);if(hsv[1]>.02&&hsv[2]>.02)cpH=hsv[0];cpS=hsv[1];cpV=hsv[2];paintPicker('#'+rgb.map(t=>t.toString(16).padStart(2,'0')).join(''));}
function svMove(e){const r=$('cpSV').getBoundingClientRect();cpS=clamp01((e.clientX-r.left)/r.width);cpV=1-clamp01((e.clientY-r.top)/r.height);paintPicker();}
$('cpSV').addEventListener('pointerdown',e=>{cpDrag=true;try{$('cpSV').setPointerCapture(e.pointerId);}catch(_){}svMove(e);e.preventDefault();});
$('cpSV').addEventListener('pointermove',e=>{if(cpDrag)svMove(e);});
['pointerup','pointercancel'].forEach(t=>$('cpSV').addEventListener(t,()=>{cpDrag=false;}));
$('cpSV').addEventListener('keydown',e=>{const k=e.key,st=e.shiftKey?.1:.02;if(k==='ArrowLeft')cpS=clamp01(cpS-st);else if(k==='ArrowRight')cpS=clamp01(cpS+st);else if(k==='ArrowUp')cpV=clamp01(cpV+st);else if(k==='ArrowDown')cpV=clamp01(cpV-st);else return;e.preventDefault();paintPicker();});
$('cpHue').addEventListener('input',()=>{cpH=Number($('cpHue').value);paintPicker();});
PALETTE.forEach(c=>{const b=document.createElement('button');b.type='button';b.dataset.c=c;b.style.background=c;b.setAttribute('aria-label',c);b.addEventListener('click',()=>setWorking(c));$('colorGrid').append(b);});
$('colorHex').addEventListener('input',()=>{let v=$('colorHex').value.trim();if(v&&v[0]!=='#')v='#'+v;if(/^#[0-9a-fA-F]{6}$/.test(v))setWorking(v.toLowerCase());});
function closeColorPop(){colorPop.style.display='none';colorTarget=null;}
$('colorOk').addEventListener('click',()=>{if(colorTarget){colorTarget.value=colorWorking;refreshSwatches();}closeColorPop();});
$('colorCancel').addEventListener('click',closeColorPop);
colorPop.addEventListener('click',e=>{if(e.target===colorPop)closeColorPop();});
function refreshSwatches(){document.querySelectorAll('.swatch-btn').forEach(b=>{const i=$(b.dataset.colorFor);if(i)b.style.background=i.value;});}
document.querySelectorAll('#themeBackdrop input[type=color]').forEach(inp=>{
 const b=document.createElement('button');b.type='button';b.className='swatch-btn';b.dataset.colorFor=inp.id;b.setAttribute('aria-label','Choose color');inp.type='hidden';inp.after(b);
 b.addEventListener('click',()=>{colorTarget=inp;setWorking(inp.value||'#7357e8');colorPop.style.display='flex';});
});
refreshSwatches();
function renderTextSeg(){const v=$('textMode').value||'auto';document.querySelectorAll('#textModeSeg button').forEach(b=>{const on=b.dataset.v===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});}
document.querySelectorAll('#textModeSeg button').forEach(b=>b.addEventListener('click',()=>{$('textMode').value=b.dataset.v;renderTextSeg();}));
const previewBar=document.createElement('div');previewBar.className='preview-bar';
previewBar.innerHTML='<span>Previewing your look</span><button class="mini-btn" id="previewBack" type="button"><svg class="ico" style="--ic:#f07a2e"><use href="#i-edit"/></svg> Keep Editing</button><button class="save-config" id="previewSave" type="button">Save Theme</button>';
document.body.append(previewBar);
function formTheme(){return {...themeSettings,background:$('themeBackground').value,customBackground:$('customBackground').value,wheelEmoji:iconId($('wheelEmoji').value),uiAccent:$('uiAccent').value,rimColor:$('rimColor').value,panelColor:$('panelColor').value,cardColor:$('cardColor').value,borderColor:$('borderColor').value,wheelAccent:$('wheelAccent').value,textMode:$('textMode').value};}
function startPreview(){previewSettings=formTheme();applyTheme(previewSettings,true);drawWheel();$('themeBackdrop').style.display='none';previewBar.style.display='flex';document.body.classList.add('previewing');}
function endPreview(){previewSettings=null;previewBar.style.display='none';document.body.classList.remove('previewing');applyTheme();drawWheel();}
$('previewThemeBtn').addEventListener('click',startPreview);
$('previewBack').addEventListener('click',()=>{endPreview();open('themeBackdrop');});
$('previewSave').addEventListener('click',()=>{endPreview();open('themeBackdrop');saveThemeSettings();});
function syncScrollLock(){document.body.classList.toggle('modal-open',[...document.querySelectorAll('.modal-backdrop')].some(m=>m.style.display==='flex'));}
const lockObs=new MutationObserver(syncScrollLock);document.querySelectorAll('.modal-backdrop').forEach(m=>lockObs.observe(m,{attributes:true,attributeFilter:['style']}));
['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,()=>{try{ensureAudio();}catch(e){}},{passive:true}));
$('saveTheme').addEventListener('click',saveThemeSettings);
 $('previewSound').addEventListener('click',previewSelectedSound);
 $('previewEffect').addEventListener('click',()=>{if(window.FX)FX.play($('celebrationEffect').value);});
$('previewCelebration').addEventListener('click',()=>{if(muted){toast('Sound is off. Turn it on with the speaker button.');return;}previewCelebration();});
$('restorePurchasesBtn').addEventListener('click',restorePurchases);
$('parentalGateSubmit').addEventListener('click',submitMathGate);
$('parentalMathAnswer').addEventListener('keydown',e=>{if(e.key==='Enter')submitMathGate();});
$('parentAuthSubmit').addEventListener('click',authenticateParent);
$('parentPinInput').addEventListener('keydown',e=>{if(e.key==='Enter')authenticateParent();});
$('saveParentPinBtn').addEventListener('click',saveParentPin);
$('pinToggle').addEventListener('change',()=>{if($('pinToggle').checked){pinSetupOpen=true;}else{pinSetupOpen=false;try{StorageAdapter.removeItem(PARENT_PIN_KEY);}catch(e){}toast('PIN removed. Configure no longer asks for a PIN.');}renderParentSettings();if(pinSetupOpen)$('newParentPin').focus();});
$('testPremiumToggle').addEventListener('change',()=>{
 if(!Billing.dev())return;
 setPremiumStatus($('testPremiumToggle').checked);renderAll();applyFeatureLocks();renderParentSettings();
 toast($('testPremiumToggle').checked?'Premium is on (browser test).':'Premium is off. Free limits are active.');
});
$('parentRestoreBtn').addEventListener('click',restorePurchases);
$('parentUnlockBtn').addEventListener('click',()=>showUpgrade('Unlock every Premium option and remove all limits.'));
$('privacyBtn').addEventListener('click',()=>requireParent('Parents only: solve this to open the privacy policy.',openPrivacy));
 // Reset chores (Configure → Parent). 'daily' = what midnight does; 'all' also brings back chores waiting on their frequency.
 function resetChores(mode){
  const hasDone=state.kids.some(p=>(p.completedChores||[]).length||p.pendingChoreId)||sharedDone.size;
  if(!hasDone&&!(mode==='all'&&Object.keys(lastDone).length)){toast('There are no finished chores to reset.');return;}
  state.kids.forEach(p=>{p.completedChores=[];p.pendingChoreId=null;});sharedDone.clear();saveSharedCompleted();
  activeTimers={};saveMap(ACTIVE_TIMERS_KEY,activeTimers);
  if(mode==='all'){lastDone={};saveLastDone();}
  selectedId=null;save();resetResult();renderAll();
  toast(mode==='all'?'All chores are back on the wheel for every player.':'Daily chores are back on the wheel for every player.');
 }
 let resetMode='daily';
 function askReset(mode){resetMode=mode;$('confirmTitle').textContent=mode==='all'?'Reset all chores?':'Reset daily chores?';
  $('confirmText').textContent=mode==='all'?'Every finished chore goes back on the wheel for every player, including chores waiting on their frequency. Points and history are kept.':'Finished chores go back on the wheel for every player. Chores with a longer frequency keep waiting. Points and history are kept.';
  open('confirmBackdrop');}
const AUTORESET_KEY='choreBoard.autoReset.v1',LASTRESET_KEY='choreBoard.lastReset.v1';
function autoResetOn(){try{return StorageAdapter.getItem(AUTORESET_KEY)!=='0';}catch(e){return true;}}
function checkMidnightReset(){
 let today=dayKey(new Date()),last=null;try{last=StorageAdapter.getItem(LASTRESET_KEY);}catch(e){}
 if(last===today)return;
 try{StorageAdapter.setItem(LASTRESET_KEY,today);}catch(e){}
 if(!last)return;
 if(Object.keys(lastDone).length)renderAll();
 if(!autoResetOn())return;
 const any=state.kids.some(k=>(k.completedChores||[]).length||k.pendingChoreId)||sharedDone.size;if(!any)return;
 state.kids.forEach(k=>{k.completedChores=[];k.pendingChoreId=null;});sharedDone.clear();saveSharedCompleted();selectedId=null;save();resetResult();renderAll();toast('New day! Chores are back on the wheel.');
}
(window.CloudSync?CloudSync.whenReady():Promise.resolve()).then(()=>{checkMidnightReset();setInterval(checkMidnightReset,30000);});document.addEventListener('visibilitychange',()=>{if(!document.hidden)checkMidnightReset();});
$('autoResetToggle').checked=autoResetOn();
$('autoResetToggle').addEventListener('change',()=>{try{StorageAdapter.setItem(AUTORESET_KEY,$('autoResetToggle').checked?'1':'0');}catch(e){}toast($('autoResetToggle').checked?'Daily chores will reset every midnight.':'Automatic midnight reset is off.');});
$('resetDailyBtn').addEventListener('click',()=>askReset('daily'));$('resetAllBtn').addEventListener('click',()=>askReset('all'));
$('confirmCancel').addEventListener('click',()=>close('confirmBackdrop'));
$('confirmReset').addEventListener('click',()=>{close('confirmBackdrop');requestParentAccess(()=>resetChores(resetMode));});
$('wheelTab').addEventListener('click',()=>{['shopBackdrop','configBackdrop','themeBackdrop'].forEach(i=>{if($(i).style.display==='flex')close(i);});});
$('shopTab').addEventListener('click',()=>{renderShop();open('shopBackdrop');});
document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>close(b.dataset.close)));
/* ---------- Cloud sync hooks (optional parent account; see cloud-sync.js) ---------- */
function reloadFromStorage(){
 const obj=k=>{try{const r=JSON.parse(StorageAdapter.getItem(k));return r&&typeof r==='object'&&!Array.isArray(r)?r:{};}catch(e){return {};}};
 state=loadState();
 choreRepeat=obj(REPEAT_KEY);lastDone=obj(LASTDONE_KEY);approvals=obj(APPROVALS_KEY);choreTimers=obj(TIMERS_KEY);activeTimers=obj(ACTIVE_TIMERS_KEY);choreModes=obj(CHORE_MODE_KEY);themesByKid=obj(THEME_KEY);
 sharedDone=new Map(Object.entries(obj(SHARED_DONE_KEY)).map(([id,k])=>[String(id),String(k)]));
 if(!state.kids.some(k=>k.id===currentKidId))currentKidId=state.kids[0]?.id||null;
 const k=kid();if(selectedId&&!activeForKid(k).some(c=>c.id===selectedId))selectedId=null;
 try{$('autoResetToggle').checked=autoResetOn();$('approvalToggle').checked=approvalOn();}catch(e){}
 loadProfileTheme();renderAll();try{renderParentSettings();}catch(e){}
 // Signing in happens with Configure open behind it: refill its boxes, or Save Settings would write the old names and points back.
 if($('configBackdrop').style.display==='flex')configure();
 checkMidnightReset();
}
function syncCanApply(){const cfg=$('configBackdrop');return !spinning&&!(cfg&&cfg.style.display==='flex');}
$('accountBtn').addEventListener('click',()=>requireParent('Parents only: solve this to manage the parent account.',()=>CloudSync.openAccount()));

/* ---------- Forgot PIN: verified through the parent account ---------- */
function pinResetVerified(){
 StorageAdapter.removeItem(PARENT_PIN_KEY);
 parentAuthenticated=true;const action=pendingParentAction;pendingParentAction=null;
 close('parentAuthBackdrop');try{renderParentSettings();}catch(e){}
 toast('PIN removed on all your devices. You can set a new one in Configure → Parent.');
 if(action)action();
}
$('forgotPinBtn').addEventListener('click',()=>{
 const cs=window.CloudSync,signed=!!(cs&&cs.isLinkedSignedIn&&cs.isLinkedSignedIn());
 $('forgotPinBtn').hidden=true;$('pinRecover').hidden=false;
 $('pinRecoverAccount').hidden=!signed;$('pinRecoverNoAccount').hidden=signed;
 if(signed){$('pinRecoverEmail').textContent=cs.currentEmail()||'your parent account';$('pinRecoverGoogle').hidden=!cs.usesGoogle();$('pinRecoverPassBtn').hidden=!cs.usesPassword();$('pinRecoverPass').hidden=!cs.usesPassword();}
});
$('pinRecoverPassBtn').addEventListener('click',async()=>{
 const pw=$('pinRecoverPass').value;if(!pw){$('pinRecoverMsg').textContent='Enter your parent account password.';return;}
 $('pinRecoverMsg').textContent='Checking…';
 const err=await CloudSync.confirmPassword(pw);
 if(err){$('pinRecoverMsg').textContent='That password is not correct. Try again.';return;}
 $('pinRecoverPass').value='';$('pinRecoverMsg').textContent='';pinResetVerified();
});
$('pinRecoverGoogle').addEventListener('click',async()=>{
 $('pinRecoverMsg').textContent='Finish signing in with Google, then come back here.';
 const err=await CloudSync.confirmWithGoogle();if(err)$('pinRecoverMsg').textContent=err;
});
if(window.CloudSync)CloudSync.init({adapter:StorageAdapter,toast,open,close,reload:reloadFromStorage,canApply:syncCanApply,pinResetVerified});

document.querySelectorAll('.modal-backdrop').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)close(m.id);}));
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeColorPop();if(previewSettings)endPreview();document.querySelectorAll('.modal-backdrop').forEach(m=>close(m.id));}});
$('volume').addEventListener('input',()=>{$('volumeValue').textContent=$('volume').value+'%';try{StorageAdapter.setItem('choreBoard.volume',$('volume').value);}catch(e){}});
function renderMute(){const b=$('muteBtn');b.setAttribute('aria-pressed',String(muted));b.title=muted?'Sound is off — tap to turn on':'Sound is on — tap to mute';b.classList.toggle('off',muted);b.innerHTML='<svg class="ico"><use href="#i-'+(muted?'mute':'volume')+'"/></svg>';$('soundOn').checked=!muted;}
function setMuted(m){muted=m;try{StorageAdapter.setItem('choreBoard.muted',m?'1':'0');}catch(e){}renderMute();if(!m)ensureAudio();toast(m?'Sound off':'Sound on');}
$('muteBtn').addEventListener('click',()=>setMuted(!muted));$('soundOn').addEventListener('change',()=>setMuted(!$('soundOn').checked));
try{muted=StorageAdapter.getItem('choreBoard.muted')==='1';const sv=StorageAdapter.getItem('choreBoard.volume');if(sv!==null&&sv!=='')$('volume').value=Math.max(0,Math.min(100,Number(sv)||0));}catch(e){}
$('volumeValue').textContent=$('volume').value+'%';renderMute();
/* Real recordings (Premium): list clips you are licensed to use in sounds/manifest.json and they appear under "Real Recordings". */
if(typeof fetch==='function'&&location.protocol.indexOf('http')===0)fetch('sounds/manifest.json').then(r=>r.ok?r.json():[]).catch(()=>[]).then(list=>{
 if(!Array.isArray(list))return;
 list.forEach(item=>{
  if(!item||!item.file||!item.name)return;
  const id='smp_'+String(item.file).replace(/[^a-z0-9]/gi,'');
  fetch('sounds/'+item.file).then(r=>r.ok?r.arrayBuffer():Promise.reject()).then(raw=>{
   SFX.addSample(id,raw);let g=document.getElementById('sampleGroup');
   if(!g){g=document.createElement('optgroup');g.id='sampleGroup';g.label='Real Recordings';$('celebrationSound').append(g);}
   const o=document.createElement('option');o.value=id;o.textContent=item.name;g.append(o);applyFeatureLocks();
  }).catch(()=>{});
 });
});
hidePopNow();selectedId=activeForKid(kid()).some(c=>c.id===kid()?.pendingChoreId)?kid().pendingChoreId:null;loadProfileTheme();renderAll();if(selectedId){const c=state.chores.find(x=>x.id===selectedId);$('resultKicker').textContent='Your Saved Task';$('resultText').textContent=c.name;$('resultHint').textContent=`Complete it to earn ${c.points} points!`;}
/* ---- First-time instructions ---- */
const INTRO_KEY='choreBoard.seenIntro.v1',SPUN_KEY='choreBoard.spun.v1';
function markIntroSeen(){try{StorageAdapter.setItem(INTRO_KEY,'1');}catch(e){}}
function markSpun(){try{StorageAdapter.setItem(SPUN_KEY,'1');}catch(e){}const c=$('wheelCenter');if(c)c.classList.remove('nudge');}
$('introGo').addEventListener('click',()=>close('introBackdrop'));
function showIntro(){const f=$('introPinForgot');if(f)f.hidden=!getParentPin();open('introBackdrop');}
$('helpBtn').addEventListener('click',showIntro);
try{
 if(StorageAdapter.getItem(SPUN_KEY)!=='1')$('wheelCenter').classList.add('nudge');
 if(StorageAdapter.getItem(INTRO_KEY)!=='1')setTimeout(()=>{if(StorageAdapter.getItem(INTRO_KEY)!=='1')showIntro();},1700);
}catch(e){}
Billing.init().then(ok=>{if(ok){renderAll();applyFeatureLocks();}});
})();

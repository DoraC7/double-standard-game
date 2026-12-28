(()=>{
'use strict';
const E=RestlessAdventure,$=id=>document.getElementById(id),canvas=$('field'),ctx=canvas.getContext('2d'),keys=new Set(),held=new Map();
let s=null,raf=0,last=0,jumpQueued=false,mode='normal';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const decorative=()=>!reduced.matches&&!document.body.classList.contains('arcade-still');
function clearInput(){keys.clear();held.clear();jumpQueued=false;document.querySelectorAll('.controls button').forEach(b=>b.classList.remove('held'));}
function rect(x,y,w,h,color,r=0){ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();}
function text(t,x,y,size=14,color='#28343d',align='left'){ctx.font=`800 ${size}px system-ui`;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(t,x,y);}
function star(x,y){ctx.save();ctx.translate(x,y);ctx.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?6:13;i?ctx.lineTo(Math.cos(a)*r,Math.sin(a)*r):ctx.moveTo(Math.cos(a)*r,Math.sin(a)*r);}ctx.closePath();ctx.fillStyle='#f4c34f';ctx.fill();ctx.strokeStyle='#aa7d34';ctx.lineWidth=2;ctx.stroke();ctx.restore();}
function draw(){if(!s)return;const l=E.levels[s.level],p=s.player,camera=Math.max(0,Math.min(l.width-E.W,p.x-E.W*.38));
 const sky=ctx.createLinearGradient(0,0,0,420);sky.addColorStop(0,['#d5e9ed','#e4def2','#fae0c3'][s.level]);sky.addColorStop(1,'#fff4dc');ctx.fillStyle=sky;ctx.fillRect(0,0,720,420);
 ctx.fillStyle='#fff5c7';ctx.beginPath();ctx.arc(610-camera*.03,64,32,0,Math.PI*2);ctx.fill();
 for(let i=-1;i<9;i++){const x=i*155-camera*.23;ctx.fillStyle=['#b4cdb6','#c8b9d8','#d4bca3'][s.level];ctx.beginPath();ctx.moveTo(x,360);ctx.lineTo(x+100,150+(i%2)*45);ctx.lineTo(x+230,360);ctx.fill();rect(x+25,110+(i%3)*25,80,16,'#ffffff8a',8);}
 text('主線進度',18,25,12,'#5a6771');rect(18,34,135,5,'#ffffffb0',3);rect(18,34,135*Math.min(1,(p.x+p.w)/l.goal),5,l.color,3);
 ctx.save();ctx.translate(-camera,0);
 for(let x=0;x<l.width;x+=100){ctx.strokeStyle='#c0abc85c';ctx.beginPath();ctx.moveTo(x,405);ctx.lineTo(x+25,385);ctx.stroke();}
 for(const f of l.platforms){rect(f.x,f.y,f.w,f.h,f.h>50?'#b98e6c':'#987654',f.h>50?0:6);rect(f.x,f.y,f.w,8,l.color,3);if(f.h>50){ctx.fillStyle='#8a6b5625';for(let x=f.x+12;x<f.x+f.w-10;x+=30)ctx.fillRect(x,f.y+25,12,6);}else{ctx.strokeStyle='#faf4e888';ctx.setLineDash([5,5]);ctx.beginPath();ctx.moveTo(f.x+5,f.y+f.h);ctx.lineTo(f.x+f.w-5,f.y+f.h);ctx.stroke();ctx.setLineDash([]);}}
 for(const x of l.springs){rect(x,353,34,7,'#f5c953',3);ctx.strokeStyle='#8b713b';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x+8,352);ctx.lineTo(x+13,347);ctx.lineTo(x+19,352);ctx.lineTo(x+25,347);ctx.stroke();}
 const flag=l.checkpoint;rect(flag,282,4,78,'#5c6a68');ctx.fillStyle=s.checkpoint!==48?'#efb845':'#94a698';ctx.beginPath();ctx.moveTo(flag+4,283);ctx.lineTo(flag+48,297);ctx.lineTo(flag+4,312);ctx.fill();text(s.checkpoint!==48?'已記住':'檢查點',flag+2,273,11,'#425b4b','center');
 const unlocked=s.items.every(i=>i.taken);rect(l.goal,272,54,88,unlocked?'#668e79':'#7a7788',10);rect(l.goal+9,281,36,79,'#f9f3df',6);text(unlocked?'GO!':s.items.filter(i=>i.taken).length+' / 3',l.goal+27,315,12,unlocked?'#49735a':'#7a7788','center');text('終點',l.goal+27,257,14,'#394f43','center');
 for(const i of s.items){if(i.taken)continue;const bob=decorative()?Math.sin(s.time*3+i.x)*3:0;rect(i.x-12,i.y-14+bob,24,28,'#fff8e2',3);rect(i.x-7,i.y-7+bob,14,3,l.color,1);rect(i.x-7,i.y+bob,10,3,'#a2b39b',1);text(i.label,i.x,i.y-23+bob,11,'#46505c','center');}
 for(const i of s.stars)if(!i.taken)star(i.x,i.y+(decorative()?Math.sin(s.time*3+i.x)*3:0));
 for(const e of s.enemies){if(!e.awake)continue;rect(e.x,e.y,e.w,e.h,'#b77992',8);rect(e.x+5,e.y+7,5,5,'#28343d',2);rect(e.x+20,e.y+7,5,5,'#28343d',2);rect(e.x+10,e.y+19,10,2,'#28343d');text('叮！',e.x+15,e.y-8,11,'#80536b','center');}
 ctx.save();if(s.invulnerable>0)ctx.globalAlpha=.55;ctx.translate(p.x,p.y);if(s.facing<0){ctx.translate(p.w,0);ctx.scale(-1,1);}
 const walk=decorative()&&p.grounded&&p.vx?Math.sin(s.time*20)*3:0;
 const lift=p.grounded?0:3;
 rect(-6,10,13,20,'#645887',4);rect(-6,14,7,7,'#b9a7dc',2);rect(-5,16,4,2,'#fff0bf');
 rect(2,17,23,15,'#d86335',5);rect(15,21,2,11,'#ffe59f');
 rect(20,20-lift,8,6,'#ffbd8a',3);
 rect(3,0,24,22,'#533238',8);rect(8,9,20,14,'#ffcd95',6);
 rect(1,0,25,10,'#ef8950',6);rect(0,6,29,4,'#ffeab6',2);rect(7,2,5,3,'#ffeab6',1);
 const eyeH=decorative()&&s.time%3.3<.12?1:4;
 for(const x of [15,22]){rect(x,13,3,eyeH,'#28343d',1);if(eyeH>1)rect(x+1,13,1,1,'#fff');}
 rect(11,17,4,2,'#ee9176',1);rect(18,19,4,lift?3:1.5,'#8f4350',1);
 rect(4+walk,20-lift,7,9,'#ed884b',3);rect(5+walk,26-lift,6,5,'#ffbc89',2);
 for(const side of [-1,1]){
  const x=side<0?4:17,y=31+walk*side-(side<0?lift:0);
  rect(x,30-lift,7,5+lift+walk*side,'#313449',2);rect(x,y,9,5,'#35404b',2);rect(x,y+3,9,2,'#fff0c2',1);
 }
 ctx.restore();ctx.restore();
}
function hud(){if(!s)return;const l=E.levels[s.level];$('stage-count').textContent=`第 ${s.level+1} / 3 站 · ${s.mode==='calm'?'悠哉模式':'限時冒險'}`;$('stage-title').textContent=l.name;$('hearts').textContent='♥'.repeat(s.hearts)||'—';$('items').textContent=s.items.filter(i=>i.taken).length+' / 3';$('stars').textContent=s.totalStars+s.stars.filter(i=>i.taken).length;$('time').textContent=s.remaining===null?'∞':Math.ceil(s.remaining);const message=s.messageTime>0?s.message:'收齊三件主線物品，再走到右邊終點。星星可自由選擇。';if($('notice').textContent!==message)$('notice').textContent=message;}
function input(){let x=0;if(keys.has('arrowleft')||keys.has('a'))x--;if(keys.has('arrowright')||keys.has('d'))x++;for(const d of held.values()){if(d==='left')x--;if(d==='right')x++;}const jump=jumpQueued;jumpQueued=false;return {x:Math.max(-1,Math.min(1,x)),jump};}
function schedule(){last=0;raf=requestAnimationFrame(frame);}
function frame(now){raf=0;if(!s||s.paused||s.state!=='playing')return;const dt=last?Math.min((now-last)/1000,.05):0;last=now;E.step(s,dt,input());draw();hud();if(s.state!=='playing')showResult();else raf=requestAnimationFrame(frame);}
function showPlay(){clearInput();$('intro').hidden=true;$('result').hidden=true;$('play').hidden=false;$('pause-cover').hidden=true;$('pause').textContent='暫停 ⏸';document.body.classList.add('playing');draw();hud();$('play').scrollIntoView({block:'start',behavior:'instant'});canvas.focus({preventScroll:true});schedule();}
function start(chosen){if(raf)cancelAnimationFrame(raf);mode=chosen;s=E.create(chosen);showPlay();}
function menu(){if(raf)cancelAnimationFrame(raf);raf=0;clearInput();s=null;$('play').hidden=true;$('result').hidden=true;$('intro').hidden=false;document.body.classList.remove('playing');$('start').focus();}
function setPause(value){if(!s||!E.pause(s,value))return;clearInput();if(raf)cancelAnimationFrame(raf);raf=0;$('pause-cover').hidden=!value;$('pause').textContent=value?'已暫停':'暫停 ⏸';if(value)$('resume').focus();else{canvas.focus({preventScroll:true});schedule();}}
function showResult(){clearInput();$('play').hidden=true;$('result').hidden=false;document.body.classList.remove('playing');const won=s.state==='won',clear=s.state==='clear',lastStage=s.level===2;$('next').hidden=!clear;$('next').textContent=lastStage?'打包完成，回主線！→':'下一站 →';$('retry').hidden=s.state!=='failed';$('again').hidden=!won;$('result-label').textContent=won?'ALL THREE DELIVERED':clear?'主線順利送達':'這關可以再來';$('result-title').textContent=won?'支線逛完，主線也交付了！':clear?E.levels[s.level].name+' ✓':s.hearts===0?'背包還在，再試一次。':'時間先到，冒險還能重來。';$('result-text').textContent=won?`三站、九件主線物品全部送達！收集 ${s.totalStars} / 9 顆支線星星，途中碰撞／掉落 ${s.totalHits} 次。`:clear?`三件物品都帶到了，這關收集 ${s.stars.filter(i=>i.taken).length} / 3 顆支線星星。${lastStage?'最後一站完成，打包交付！':'前往下一站時生命與倒數重新補滿。'}`:'重試只重開這一站，前面完成的關卡保留。';$('result-items').replaceChildren(...s.items.map(i=>{const b=document.createElement('span');b.textContent=(i.taken?'✓ ':'○ ')+i.label;return b;}));$('result-title').focus();}
$('start').addEventListener('click',()=>start('normal'));$('calm').addEventListener('click',()=>start('calm'));$('menu').addEventListener('click',menu);$('quit').addEventListener('click',menu);$('again').addEventListener('click',()=>start(mode));$('next').addEventListener('click',()=>{if(!s||!E.next(s))return;if(s.state==='won')showResult();else showPlay();});$('retry').addEventListener('click',()=>{if(s&&E.retry(s))showPlay();});$('pause').addEventListener('click',()=>setPause(true));$('resume').addEventListener('click',()=>setPause(false));
window.addEventListener('keydown',e=>{if(!s||s.state!=='playing')return;const k=e.key.toLowerCase();if(['p','escape'].includes(k)){if(!e.repeat){e.preventDefault();setPause(!s.paused);}return;}if(s.paused)return;if(['arrowleft','arrowright','a','d'].includes(k)){e.preventDefault();keys.add(k);}if([' ','arrowup','w'].includes(k)&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)jumpQueued=true;}});window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
for(const area of [canvas,document.querySelector('.controls')])for(const type of ['selectstart','contextmenu'])area.addEventListener(type,e=>e.preventDefault());
for(const b of document.querySelectorAll('[data-dir]')){const release=e=>{held.delete(e.pointerId);if(![...held.values()].includes(b.dataset.dir))b.classList.remove('held');};b.addEventListener('pointerdown',e=>{if(!s||s.paused||s.state!=='playing')return;e.preventDefault();b.setPointerCapture(e.pointerId);held.set(e.pointerId,b.dataset.dir);b.classList.add('held');});for(const type of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(type,release);b.addEventListener('keydown',e=>{if(!s||s.paused||s.state!=='playing')return;if(e.key===' '||e.key==='Enter'){e.preventDefault();held.set('keyboard-'+b.dataset.dir,b.dataset.dir);b.classList.add('held');}});const up=()=>{held.delete('keyboard-'+b.dataset.dir);b.classList.remove('held');};b.addEventListener('keyup',up);b.addEventListener('blur',up);}
$('jump').addEventListener('pointerdown',e=>{if(!s||s.paused||s.state!=='playing')return;e.preventDefault();$('jump').setPointerCapture(e.pointerId);jumpQueued=true;$('jump').classList.add('held');});for(const type of ['pointerup','pointercancel','lostpointercapture'])$('jump').addEventListener(type,()=>$('jump').classList.remove('held'));$('jump').addEventListener('click',e=>{if(e.detail===0&&s&&!s.paused&&s.state==='playing')jumpQueued=true;});
window.addEventListener('blur',()=>setPause(true));document.addEventListener('visibilitychange',()=>{if(document.hidden)setPause(true);});window.RestlessRun={snapshot:()=>s?JSON.parse(JSON.stringify(s)):null};
})();

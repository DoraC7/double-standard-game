export const sky='#354378',floor='#112a34',accent='#ffda89',pad=2;
const {sin,cos,PI}=Math;
// A station between two wooded cuttings, not a train circling the viewer.
// hold is the working stop (passenger exchange or a service halt). The
// dispatcher keeps the consist at rest for clearance before the whistle.
const roster=[
  {number:28,kind:'客車',alight:0,hold:11,clear:5,cruise:54,away:78},
  {number:31,kind:'客車',alight:1,hold:7,clear:7,cruise:49,away:129},
  {number:36,kind:'工務',hold:16,clear:0,cruise:56,away:97},
  {number:26,kind:'客車',alight:2,hold:15,clear:6,cruise:51,away:148},
  {number:33,kind:'回送',hold:0,clear:0,cruise:59,away:113},
  {number:30,kind:'補給',hold:19,clear:0,cruise:47,away:89}
];
const origin=606,track=2560,west=2380,east=1190;
// Only compress distance once the rear coupler and even the next headlight
// are occluded. All visible wheels run at actual track speed.
const out=east+730-origin,returnMark=west-160-origin;
let period=0;
const services=roster.map((job,i)=>{
  const {hold,clear,cruise,away}=job,dwell=hold+clear,start=period;
  const next=roster[(i+1)%roster.length],exit=next.hold?0:48;
  const legs=[];
  let time=dwell,x=0,v=hold?0:48;
  function leg(dt,speed=v){
    const a=(speed-v)/dt;
    legs.push({time,x,v,a});
    time+=dt;x+=dt*(speed+v)/2;v=speed;
  }
  const until=mark=>leg((mark-x)/v);
  leg(7,cruise);
  until(out);
  // Two four-second velocity ramps and the intervening hidden run.
  const slow=(returnMark-out-4*cruise)/(away-4);
  leg(4,slow);leg(away-8);leg(4,cruise);
  until(track-3.5*(cruise+exit));leg(7,exit);
  period+=time;
  return {...job,i,start,dwell,legs,duration:time};
});
export function trainAt(t){
  const cycle=Math.floor(t/period),clock=t-cycle*period;
  const job=services.findLast(s=>s.start<=clock)??services[0];
  const {start,dwell,i,hold,legs,kind,duration}=job,elapsed=clock-start;
  const leg=legs.findLast(l=>l.time<=elapsed);
  const dt=leg?elapsed-leg.time:0;
  const distance=leg?leg.x+dt*(leg.v+.5*leg.a*dt):0;
  const speed=leg?leg.v+leg.a*dt:0;
  const incoming=distance>=(out+returnMark)/2;
  const unit=roster[(i+Number(incoming))%roster.length];
  const x=origin+track*(cycle*services.length+i)+distance;
  return {x,speed,i,elapsed,hold,dwell,kind,unit,incoming,remaining:duration-elapsed,
    visible:distance<out||distance>returnMark,level:smooth((out-distance)/365)+smooth((distance-returnMark)/420)};
}
// The passenger car is 202 units behind the engine. Its vestibule, the
// fold-out steps and the passenger path share one doorway at the stop.
const vestibule=origin-202-77;
const smooth=v=>{const f=Math.max(0,Math.min(1,v));return f*f*(3-2*f)};
const closeBefore=2.65;
function threshold(n){
  if(n<=7)return [213+16*n,409-17*smooth(n/7)];
  if(n<=10)return [325+(n-7)*2/3,392-15*(n-7)];
  return [vestibule+15*(n-10),347];
}
export function platformAt({hold,elapsed,i,kind}){
  if(kind!=='客車'||hold<7||elapsed>=hold)return {open:0};
  const close=hold-closeBefore;
  const open=smooth((elapsed-.29)/.78)-smooth((elapsed-close)/.78);
  // Passengers leaving the train have priority. On a short halt the
  // arrival may still be walking across the platform as the door closes.
  const exit=hold!==11&&elapsed<6.72;
  const start=exit?1.14:hold===11?1.45:6.85;
  const duration=hold===11?6.14:5.44;
  const u=(elapsed-start)/duration;
  if(u<0||u>=1||(!exit&&hold===7))return {open};
  const ramp=.1;
  const travel=(u<ramp?u*u/(2*ramp):u>1-ramp?1-ramp-(1-u)**2/(2*ramp):u-ramp/2)/(1-ramp);
  return {open,guest:traveller(12*(exit?1-travel:travel),exit,i)};
}
function traveller(n,exit,i){
  const step=Math.round(n);
  const phase=step===0?n*2:step===12?1+2*(n-12):n-step+.5;
  const [x,y]=threshold(n),k=.44+.22*(y-347)/62;
  const dir=exit?-1:1;
  const feet=[-1,1].map(side=>{
    const swing=(step%2===0)===(side>0);
    const from=Math.max(0,step-1),to=Math.min(12,step+1);
    const mark=swing?from+(to-from)*smooth(phase):step;
    const [px,py]=threshold(mark);
    const lift=swing?Math.sin(PI*phase)**2:0;
    return {x:px+side*3,y:py-6*lift,swing,lift};
  });
  const turn=smooth((n-6.1)/1.22)-smooth((n-10)/1.1);
  return {x,y,k,n,feet,dir,turn,exit,id:exit?roster[i].alight:0,
    swing:-sin(PI*n),bob:sin(PI*phase)**2};
}
// The seat beside the entrance belongs to the actual person crossing
// the threshold, not a second passenger painted into the car texture.
const seated=[traveller(12,false,0),traveller(12,true,1),traveller(12,true,3)];
export function windowSeat(train,stop){
  if(train.unit.kind!=='客車'||stop.guest)return null;
  const id=train.unit.alight;
  if(train.incoming||train.elapsed<1.14)return id?seated[id]:null;
  if((!id&&train.elapsed>=1.45)||(id===2&&train.elapsed>=6.85))return seated[0];
  return null;
}
function passenger(a,g,t){
  const {at,box,path,oval,ctx}=a;
  const {x,y,k,n,feet,swing,bob,turn,exit,id}=g;
  const shirt=['#4c899c','#c97143','#9a5368'][id],skin=['#f5bd85','#d79162','#e4a879'][id];
  const c=ctx();
  c.save();
  if(n>10){
    c.beginPath();
    if(n<12)c.rect(vestibule-15,276,30,82);
    c.rect(vestibule+18,284,23,34);c.clip();
  }
  const facing=g.dir*(1-turn);
  if(n<7.5)oval('#2814226b',x,y,25*k,4*k);
  at(x,y+12*smooth((n-11)/.98),k,()=>{
    const hip=-60-2*bob;
    for(let j=0;j<2;j++){
      const f=feet[j],sx=(j?1:-1)*6,dx=(f.x-x)/k,dy=(f.y-y)/k;
      const knee=(sx+dx)/2+(f.lift*13+3)*facing;
      path(j?'#373148':'#24283b',[sx,hip,knee,(hip+dy-6)/2,dx,dy-5],11);
      path('#e6cfac',[dx-5,dy-3,dx+5+3*facing,dy-3],6);
    }
    at(0,hip+60,1,()=>{
      function pack(){
        const px=-16*facing;
        box('#433449',px-12,-97,24,39,7);
        box('#b8733f',px-11,-93,22,31,5);box('#f0ce93',px-7,-83,14,3);
      }
      const shoulder=s=>s*(14-10*Math.abs(facing));
      const arm=s=>a.forward(shoulder(s),-98,shoulder(s)+facing*6+s*17*swing,-59-5*swing*swing,24,shirt,skin);
      if(exit)pack();
      arm(-1);
      path(shirt,[-17,-54,-19,-100,-7,-109,9,-109,18,-99,17,-54]);
      path('#35203855',[-15,-96,-3,-58,17,-54,-17,-54]);
      box(skin,-6,-117,12,12,3);
      if(exit)path('#e9bc82',[-12,-102,12,-64],4);
      else pack();
      arm(1);
      if(exit||turn<1)at(0,-126,1,()=>a.face(id,skin,'#332336',false,t,{look:facing,down:turn},false,0,.92*facing));
      if(!exit&&turn>0)oval('#302434',-8*facing,-126,18*turn,20);
      if(!id){oval('#eab34b',0,-139,18,8);box('#b87535',-17+6*facing,-137,34,4,2)}
    });
  });
  c.restore();
}
function doorway(a,x,open){
  const {box,path,at,ctx}=a;
  at(x,347,1,()=>{
    box('#522437',-17,-73,34,75,3);
    box('#302138',-15,-70,30,70);
    box('#b06945',-10,-66,20,62);
    box('#502a33',-10,-23,20,19);
    // The two leaves disappear behind the jamb, not over a passenger.
    const c=ctx();c.save();c.beginPath();c.rect(-15,-71,30,71);c.clip();
    for(const side of [-1,1]){
      const left=(side<0?-15:0)+side*16*open;
      box('#c03629',left,-71,15,71);box('#411f2d',left+1,-61,13,34,1);
      box('#ffdb8a',left+2,-60,11,32,1);
      path('#ffe0ac',[left+7,-21,left+7,-12],2);
    }
    c.restore();
    box('#ffda87',-16,-1,32,3);
    if(open>0)for(const side of [-1,1]){
      path('#25222b',[side*14,1,side*(14+4*open),44*open],3.4);
      path('#908379',[side*14,1,side*(14+4*open),44*open],1.2);
    }
    if(open>0)for(let j=1;j<=3;j++){
      const w=14+1.5*j,py=15*open*j;
      box('#393141',-w,py-6,2*w,6);
      box('#e8b751',-w,py-2,2*w,2);
    }
  });
}
const head=t=>trainAt(t).x;
export const cues=[];
for(const {start,dwell,hold,kind,legs} of services){
  if(dwell)cues.push([period,start+dwell-1.65,'whistle']);
  if(kind==='客車')for(const at of [.29,hold-closeBefore])cues.push([period,start+at,'car-door']);
  for(let x=20;x<track;x+=40){
    // Invert each constant-acceleration leg at the joint, not on a timer.
    const leg=legs.findLast(l=>l.x<=x);
    const dx=x-leg.x;
    const dt=2*dx/(leg.v+Math.sqrt(leg.v**2+2*leg.a*dx));
    cues.push([period,start+leg.time+dt,'rail']);
  }
}
// No ghost wheels during the offstage interval.
export const timeline=cues.filter(([,t,name])=>name!=='rail'||trainAt(t).visible);
export function source(name,t){
  if(name==='car-door')return {angle:(vestibule-320)*PI/1280};
  const angleAt=dt=>(head(t+dt)-320-(name==='rail'?298:0))*PI/1280;
  const {speed,level}=trainAt(t);
  return {angle:angleAt(0),angleAt,rate:speed*PI/1280,level};
}
function cedar(a,x,y,s){
  a.at(x,y,s,()=>{
    a.box('#443039',-4,-164,8,165);
    for(let i=0;i<9;i++){
      const h=-200+i*17,w=13+i*3;
      a.path(i%2?'#183938':'#204343',[-w,h+47,-4,h,4,h,w,h+47,1,h+35]);
      a.path('#f6964640',[-w,h+47,-3,h,-w*.5,h+39]);
    }
  });
}
function ridge(r,k){
  // Integer harmonics meet at the join; each range has its own saddles.
  const valley=sin(3*r+k*.8)*9+13*sin(5*r);
  const spine=sin((6+k)*r+k)*22+sin((17+2*k)*r+k*3)*10;
  return 191+29*k+valley+spine+cos((46+7*k)*r+sin(21*r))*3+sin(113*r+k)*1.7;
}
let horizon;
let vehicles;
// The platform ends in two timber-lined rock cuts. Across the back of
// the panorama the track runs inside the mountain, behind the lookout.
function cutting(a,q){
  const {at,box,path,oval,grad,rand}=a;
  const line=q===1?east-640:q===3?west-1920:0;
  const from=q===1?line:0,to=q===3?line:640;
  const w=to-from;
  box(grad(323,77,'#576157','#2c4244','#273234'),from,323,w,76);
  for(let i=0;i<w/9;i++){
    const x=from+rand()*w;
    cedar(a,x,363,.27+rand()*.52);
  }
  box('#613b37',from,377,w,7);
  box('#f0b67a',from,376,w,2);
  box('#543436',from,393,w,6);
  for(let x=from+8;x<to;x+=40){
    box('#402b31',x,363,7,45,1);
    box('#784938',x,365,5,42);
    box('#ffc17e',x-1,363,9,3,1);
  }
  box('#723f32',from,365,w,6);box('#ffbd80',from,364,w,2);
  if(q===2)return;
  at(line,0,1,()=>{
    path('#413d40',[-41,349,-45,232,-14,200,28,198,77,265,89,354,89,389,0,389,0,349]);
    path('#656058',[-25,242,-10,206,25,207,64,263,35,300,8,276]);
    for(let i=0;i<18;i++){
      const x=8+rand()*59,y=263+rand()*76;
      path(i%2?'#756957':'#484947',[x-7,y,x+1,y-13,x+11,y-6,x+9,y+7,x-5,y+11]);
    }
    for(let j=0;j<5;j++)cedar(a,12+j*13,236+j*16,.5+rand()*.3);
    box('#28212c',-53,222,55,128,4);
    box('#1c1a27',-29,232,33,122);
    for(let j=0;j<3;j++)box('#453332',-40+14*j,226,6,125);
    box('#674334',-62,209,78,16,3);box('#edab63',-62,209,78,3);
    path('#33232b',[-59,235,-33,209],9);
    box('#523530',0,218,21,169,2);box('#9f6646',0,221,5,159);
    for(let y=230;y<372;y+=38){
      box('#261f2a',0,y,22,9,1);
      oval('#d3a576',6,y+4,1.6);oval('#d3a576',16,y+4,1.6);
    }
    for(let j=0;j<5;j++)path('#d99a52',[4,352+7*j,17,345+7*j],3);
    box('#332c31',-1,383,25,9,1);
  },q===3);
}
export function back(a,q){
  if(!q)horizon=new Path2D();
  const {box,grad,oval,rand,path,glow}=a;
  box(grad(0,332,sky,'#b67d94','#fc9c7b','#ffdb8d','#f4bb97'),0,0,640,332);
  box('#3c5360',0,332,640,348);
  for(let i=0;i<72;i++)oval('#fff0df40',54+rand()*532,80+rand()*112,rand()*54,rand()*3);
  for(let i=0;i<50;i++)oval('#fffcd4b0',rand()*640,rand()*106,rand()*1.4);
  if(!q){
    // Keep the lit cab and cars on small tiles; only the wheel pins rotate.
    vehicles=[0,1,2,3,4].map(car=>a.layer(256,140,()=>{
      a.ctx().translate(106,122);
      trainBody(a,car);
    }));
    // Warm only the sky around the sun, fading before both panel edges.
    const warm=a.ctx().createRadialGradient(340,248,0,340,248,244);
    warm.addColorStop(0,'#ffaa548f');
    warm.addColorStop(.55,'#ffe7be52');
    warm.addColorStop(1,'#ffe4ce00');
    box(warm,0,0,640,332);
    glow('#ffdc7e95',365,204,179);
    horizon.moveTo(0,0);horizon.lineTo(640,0);
    for(let j=160;j>=0;j--){
      const x=j*4,r=x*PI/1280;
      let top=342;
      for(let k=0;k<5;k++)top=Math.min(top,ridge(r,k));
      horizon.lineTo(x,top);
    }
    horizon.closePath();
  }
  for(let k=0;k<5;k++){
    const points=[0,342];
    for(let j=0;j<=160;j++){
      const x=j*4,r=(x+640*q)*PI/1280;
      points.push(x,ridge(r,k));
    }
    const face=['#99586d','#865570','#795773','#594e67','#35435e'][k];
    const y=185+29*k;
    path(grad(y-20,95,face,face,'#f4b295'),[...points,640,342]);
    // Break the broad folds into smaller spurs, lit from the actual sunrise.
    for(let j=0;j<160;j++){
      const x=j*4,a0=points[j*2+3],a1=points[j*2+5],r=(x+640*q)*PI/1280;
      const light=(a1-a0)*sin(.90-r);
      const fall=24+14*sin(17*r+k)+8*cos(43*r);
      const dx=11*sin(9*r-k)+3*cos(31*r);
      path(light>0?'#ffcb8325':'#341e471a',[x,a0,x+4,a1,x+4+dx,fall+a1+6,x+dx,fall+a0]);
    }
  }
  for(let i=0;i<95;i++)oval('#fff1dc44',rand()*640,285+rand()*46,23+rand()*64,3+rand()*7);
  for(let i=0;i<42;i++)cedar(a,rand()*640,359,.19+rand()*.25);
  if(q===1||q===3)for(let i=0;i<8;i++)cedar(a,60+i*73,356,.64+rand()*.6);
  box(grad(350,330,'#51464b','#764d48','#483a3d',floor),0,350,640,330);
  for(let i=0;i<32;i++)path('#251f2e',[i*20,349,i*20-10,390],8);
  for(let i of [355,376]){box('#291c29',0,i,640,6);box('#d9aca0',0,i,640,2)}
  for(let j=0;j<80;j++)box('#ffcb6d',j*8,393,5,5,1);
  for(let j=0;j<32;j++){
    box('#2516287a',j*20,373,3,4);
    box('#efc6a94a',j*20,384,14,2);
    path('#1b172544',[j*20,399,j*20-24,615],1);
  }
  if(q)cutting(a,q);
  for(let j=0;j<18;j++)box('#31232e77',0,406+j*j*.9,640,2);
}
const wheelRadius=9,railY=376,axles=[-78,-57,57,78];
function trainBody(a,car){
  const {box,oval,text,grad,path,glow}=a;
  box('#201f31',-103,-15,207,9);
  for(const k of axles){
    oval('#1f1c2b',k,4,wheelRadius);
    oval('#75646a',k,4,6.7);oval('#332c37',k,4,5.4);
    oval('#d3af8e',k,4,1.8);
  }
  for(const x of [-68,68]){
    box('#302938',x-20,-9,40,9,2);
    box('#827066',x-16,-6,32,2);
    for(let i=-2;i<=2;i++)box('#514854',x+i*3,-8,1.5,8);
  }
  box(grad(-89,76,'#a63231','#f0482d','#9b2929'),-97,-89,194,76,6);
  box('#ffe1a1',-97,-33,194,5);
  for(let x=-92;x<96;x+=13)oval('#ffdfa593',x,-22,1.1);
  box('#521c28',-96,-15,193,4);
  if(!car){
    box('#33313c',-100,-94,146,45);
    for(let i=0;i<13;i++)box('#171928',-93+i*10,-86,5,31);
    box('#df3924',41,-115,56,89,3);box('#382939',36,-120,67,8,3);
    box('#17354b',50,-105,37,37,2);
    path('#ffeec567',[50,-105,83,-105,50,-75]);box('#ffda8a',68,-105,2,37);
    oval('#302733',76,-89,5);box('#335162',69,-83,14,14,4);
    path('#f4d3a4',[76,-79,82,-74,87,-77],2.5);
    box('#dfe8cf',47,-60,2,39);box('#ffac40',90,-59,2,42);
    for(let i=0;i<4;i++)box('#4e3438',-93,-82+i*9,124,1);
    box('#d4c694',-95,-47,126,1.3);
    for(let j=0;j<7;j++){
      const x=-88+j*17;
      box('#333441',x,-60,1.3,15);
      box('#adcee0',x,-60,1.2,9);
    }
    path('#dad2b6',[-99,-60,36,-60,36,-43],1.7);
    box('#ff4326',-57,-109,18,19);box('#2b2630',-62,-112,28,7);
    oval('#fff4c0',95,-56,6);glow('#ffdd79b0',99,-56,44);
  }else if(car===4){
    box('#47383a',-98,-87,196,74,3);
    box('#ae703e',-96,-85,192,68);
    for(let x=-92;x<96;x+=9)box('#8f5335',x,-84,3,65);
    for(let x=-95;x<96;x+=47)box('#5b4136',x,-86,6,72);
    box('#372c32',-100,-93,200,9,2);
    box('#654132',-37,-80,74,62);
    for(let y=-78;y<-19;y+=8)box('#8e5834',-34,y,68,6);
    path('#513634',[-32,-77,32,-23],5);
    box('#ecd896',-97,-22,194,4);
  }else{
    box('#3a2831',-100,-97,200,11,5);
    for(let i=0;i<6;i++){
      const u=-89+i*30;
      if(car===1&&i===0)continue;
      const n=i+6*car;
      box('#451d2a',u-1,-80,25,36,3);
      box(grad(-79,34,'#db8958','#ffe899','#f2a964'),u,-79,23,34,3);
      if(n%4&&n!==7){
        const x=u+11+3*(n%3-1),y=-61+3*(n%2);
        oval('#67414b',x,y,6);
        oval('#edac7b',x+(n%2?3:-3),y+1,3.8,4.3);
        box(['#375861','#813d36','#573452'][n%3],x-7,y+6,14,-51-y,3);
        if(n%5===1)box('#894431',x-6,y-6,15,3);
      }
      path('#fff3dd6b',[u,-79,u+18,-79,u,-49]);box('#693736',u,-72,23,1.6);
      box('#ffc780',u,-44,23,1.6);
    }
    text('#ffefd0','0'+car,0,-22,9);
    for(const x of [-95,94])box('#ffdcb2',x,-76,1.7,45);
    if(car===3)oval('#ff926f',-96,-41,3);

  }
}
// When the train is away, display the next movement, not the number of
// the unit already in the forest. The clock is the same one used by draw().
export function notice(train){
  const {i,elapsed,dwell,unit,visible,incoming,remaining}=train;
  if(!visible||incoming){
    const next=roster[(i+1)%roster.length];
    const sec=Math.ceil(remaining),fmt=n=>('0'+n).slice(-2);
    return {color:'#ffdd93',label:'DL'+next.number+' '+(!next.hold?'距通過':incoming?'進站':'距停靠')+' '+fmt(Math.floor(sec/60))+':'+fmt(sec%60)};
  }
  const dispatched=elapsed>=dwell;
  const open=platformAt(train).open;
  const status=!unit.hold?'通過':dispatched?'出站':
    open?(i===0?'上車':i===1?'下車':'上下車'):elapsed>=dwell-4?'待發':'停靠';
  return {color:dispatched||!unit.hold?'#7dffa2':'#ff7652',label:'DL'+unit.number+'  '+unit.kind+'  '+status};
}
// Leave the steps unobstructed for the next arrival. Walking the same
// footholds in reverse keeps the shoes anchored in platform coordinates.
export function mapWalk({elapsed,dwell,remaining,i},companion){
  const start=[24,35,29,21,39,27][i]+(companion?6:0);
  const backAt=[47,34,42,58,46,41][i]+(companion?7:0);
  const count=companion?8:9,duration=companion?4.9:5.4;
  const goal=companion?362:305,home=companion?543:491;
  const go=(elapsed-dwell-start)/duration,back=(backAt-remaining)/duration;
  if(go<=0||back>=1||(companion&&(i===1||i===4)))return;
  // A brief push-off and braking step, with a steady stride in between.
  const path=p=>(p<.12?p*p/.24:p>.88?.88-(1-p)**2/.24:p-.06)/.88;
  const n=count*(path(Math.max(0,Math.min(1,go)))-path(Math.max(0,Math.min(1,back))));
  const mark=Math.round(n),phase=mark===0?2*n:mark===count?1+2*(n-count):n-mark+.5;
  const x=home+(goal-home)*n/count;
  const facing=(-smooth(go*6)+2*smooth(1+(back-.02)*4))*(1-smooth((back-.87)/.13));
  const pace=smooth(n)*smooth(count-n);
  const feet=[-1,1].map((side,j)=>{
    const move=j===mark%2;
    const a=Math.max(mark-1,0),b=Math.min(count,mark+1);
    const pos=move?a+(b-a)*smooth(phase):mark;
    return {x:home+(goal-home)*pos/count+side*8,lift:move?8*sin(PI*phase)**2:0};
  });
  const read=smooth((go-1)/.3)*(1-smooth((back+.6)/.43));
  return {x,feet,pace,facing,read,swing:-pace*sin(PI*n)};
}
// The track is behind the platform. Paint the camera and the far
// arm first, then occlude them with the spectator's back and daypack.
function onPlatform(a,x,y,k,shirt,pack,skin,turn,lean,arm,ponytail=false,lookDown=0,walk=null){
  const {at,path,box,oval,ctx}=a;
  at(x,y,k,()=>{
    oval('#20162363',0,0,27,5);
    for(const side of [-1,1]){
      const foot=walk?.feet[side===1?1:0];
      const shoe=foot?(foot.x-x)/k:side*8/k,up=foot?.lift??0;
      const knee=(side*8+shoe)/2+(walk?walk.facing*up:-2);
      path('#28263a',[side*8,-61,knee,-28-up*.6,shoe,-6-up],13);
      path('#524552',[side*8-3,-52,knee-3,-26-up*.6,shoe-3,-8-up],2);
      path('#e4d8be',[shoe-5,-4-up,shoe+6,-4-up],7);
    }
    at(0,-54-(walk?1.7*walk.swing**2:0),1,()=>{
      ctx().transform(1-.18*(walk?.pace??0),0,-lean/46,1,0,0);
      ctx().translate(0,54);
      arm(skin);
      path(shirt,[-20,-99,-8,-108,9,-108,20,-99,17,-74,20,-50,-20,-50,-16,-75]);
      path('#2a192c44',[-18,-95,4,-55,19,-57,17,-50,-20,-50]);
      path('#ffe5c572',[-17,-96,-7,-104,6,-103],2);
      box(skin,-6,-118,12,14,3);
      box('#67312628',-6,-115,12,6,2);
      for(const side of [-1,1])path('#342839',[side*12,-102,side*17,-87,side*15,-62],4);
      box('#2a2234',-15,-97,30,40,8);box(pack,-14,-95,28,36,7);
      box('#1a172946',-14,-77,28,14,5);path('#e6bf8b',[-10,-76,10,-76],1.3);
      box('#ede2ba',-4,-89,8,5,1);
      at(3*turn,-123+lookDown*5,1,()=>{
        ctx().rotate(.052*turn+.14*lookDown);
        const hair=ponytail?'#322035':'#332632';
        oval(skin,turn*4,0,15,17);
        oval(hair,-3*turn,-4,18,19);
        oval(hair,-3*turn,7,15,10);
        if(ponytail){
          oval(hair,-7*turn,23,7,14,.21*turn);
          path('#eb8667',[-7*turn-5,11,-7*turn+5,11],3);
        }else{
          oval(shirt,-2*turn,-12,19,11);oval(shirt,turn*14,-8,12,3);
          path('#382940',[-7-3*turn,-5,6-3*turn,-5],3);
        }
        path('#ffdbb951',[-15-3*turn,-9,-10-3*turn,-17,-3-3*turn,-19],1.5);
      });
    });
  });
}
export function flock(path,q,t,left,right){
  // A single flock in world space. Both neighbours paint the same wing at a join.
  for(let k=0;k<8;k++){
    const x=(1280+k*41+t*10-45-q*640+2572)%2560-12;
    if(x<left-11||x>right+11)continue;
    const y=139+sin(k*7)*18+8*sin(t*.35+k)+12*sin(t*.12);
    const glide=.5+.5*cos(t*.83+k*1.4);
    const h=-2+glide*(2+6*sin(t*(4+k*.08)+k));
    path('#3c3144',[x-9,y+h,x,y,x+9,y+h],2);
  }
}
// One drifting bank around the whole valley. Repeat the same ellipse
// across the panel cut, including the 270° to 0° join.
export function mist(oval,q,t,left,right){
  for(let i=0;i<40;i++){
    const x=(i*577+t*(3+i%3)+2656-q*640)%2560-96;
    if(x+87<left||x-87>right)continue;
    oval('#fff2e24d',x,274+sin(i*8)*21+2*sin(.19*t+i),87,4+i%7);
  }
}
export function live(a,q,t,left=0,right=640){
  const {box,oval,path,glow,text,person,at}=a;
  if(!q){
    const c=a.ctx(),dawn=.5-.5*cos(PI*Math.min(1,t/16));
    const y=217-100*dawn;
    c.save();c.clip(horizon);
    glow('#ffb14c80',365,y,115);oval('#ffea98',365,y,29);oval('#fff7ce',365,y,25);
    for(let j=0;j<6;j++){
      const x=((j*99+t*1.8+305)%800)-80;
      oval('#ffcc9740',x,135+j*10,51+j*4,1.8+j*.4);
    }
    c.restore();
    c.save();c.globalAlpha=.25+dawn*.67;
    glow('#ffb05683',365,y+19,153);
    for(let j=0;j<4;j++)path('#ffdc8628',[351+j*7,y,223+j*62,339,244+j*61,339]);
    c.restore();
  }
  flock(path,q,t,left,right);
  mist(oval,q,t,left,right);
  const train=trainAt(t),{x:position,i:service,elapsed,dwell,unit,visible}=train;
  const stop=platformAt(train);
  const lead=position%track,show=visible&&q!==2;
  if(show&&q){
    const c=a.ctx();c.save();c.beginPath();
    if(q===1)c.rect(0,0,east-640,680);
    else c.rect(west-1920,0,640,680);
    c.clip();
  }
  if(show)for(let j=3;j>=0;j--){
    const x=lead-j*202-q*640;
    for(const v of [x,x+2560,x-2560])if(v>=Math.max(0,left)-148&&v<=Math.min(640,right)+(j?106:232)){
      // Keep trailing steam until even the oldest puff clears this panel:
      // 48 behind the cab + 1/.65 s at <97 units/s + 12 drift + 20 radius.
      const axleY=railY-wheelRadius;
      const freight=unit.kind!=='客車';
      vehicles[j&&freight?4:j](v-106,axleY-4-122);
      if(!j)text('#fff2da','DL  '+unit.number,v-30,axleY-45,12);
      if(j&&freight){
        box('#352e32',v-27,302,54,21,2);
        text('#f4e6b8',unit.kind,v,313,13);
        if(j===3)oval('#ff926f',v-96,322,3);
      }
      if(j===1&&!freight){
        doorway(a,v-77,stop.open);
        const seat=windowSeat(train,stop);
        if(seat)at(v-(origin-202),0,1,()=>passenger(a,seat,t));
        // A passenger in the fifth window spots the platform wave, then
        // returns it after the train starts, not on a through service.
        const age=elapsed-dwell;
        if(service!==1&&age>.42&&age<2.96){
          const up=smooth((age-.42)/.52)-smooth((age-2.39)/.57);
          const c=a.ctx();c.save();c.beginPath();c.rect(v+31,284,23,34);c.clip();
          const px=v+51+1.5*up*sin(age*9);
          path('#813d36',[v+44,314,v+49,316-7*up],4);
          path('#efab75',[v+49,316-7*up,px,323-26*up],2.7);
          oval('#ffd79e',px,323-26*up,2.6,3.7);
          c.restore();
        }
      }
      // Use unwrapped distance so the pins keep turning across the panorama seam.
      const roll=(position-origin)/wheelRadius;
      for(const k of axles)oval('#c7bbac',v+k+4*cos(roll+k),axleY+4*sin(roll+k),1.35);
      if(!j)for(let k=0;k<7;k++){
        const p=(t*.65+k/7)%1;
        oval('rgba(246,225,208,'+(.32*(1-p))+')',v-48-(position-head(t-p/.65))-12*p,251-p*55,5+15*p,5+10*p);
      }
    }
  }
  if(show&&q)a.ctx().restore();
  if(q===0||q===1){
    for(const x of [87,218])box('#42303a',x,210,6,215);
    box('#24433c',55,193,202,70,4);box('#f1e4c9',59,197,194,52);
    text('#213532',q?'往 祝 山  →':'阿 里 山',156,213,21);
    text('#844638',q?'TO ZHUSHAN':'ALISHAN',156,237,13);
    const distance=((lead-q*640-300+1280)%2560+2560)%2560-1280;
    const ramp=(lo,width)=>{
      const v=Math.max(0,Math.min(1,(distance-lo)/width));
      return v*v*(3-2*v);
    };
    const follow=ramp(-280,260)-ramp(828,226);
    if(!q){
      if(stop.guest)passenger(a,stop.guest,t);
      // A solid trail map screens the entrance to the waiting area.
      box('#412c32',174,285,79,138,4);box('#733d32',178,289,71,130,3);
      box('#324a42',181,293,65,110,2);
      text('#ffdc9a','林鐵路線',213,308,13);
      for(let j=0;j<3;j++){
        const y=329+25*j;
        if(j<2)path('#dfa562',[193,y,193,y+25],2);
        oval(j?'#ffcc98':'#f68b63',193,y,3.8);
        text('#ffeecc',['阿里山','對高岳','祝　山'][j],220,y,11);
      }
      box('#362938',170,419,87,8,3);
      // One brief greeting to a passing carriage, not a metronome.
      const smooth=x=>x<0?0:x>1?1:x*x*(3-2*x);
      const sendOff=elapsed-dwell;
      // Show the approach and dispatch state even when the cab is outside
      // the portrait viewport. The signal only clears after the doors shut.
      const {color,label}=notice(train);
      box('#392432',61,261,192,25,3);
      box('#151f27',65,264,184,19,2);
      oval(color,76,274,4);text('#ffde8a',label,166,274,13,154);
      const wave=unit.kind==='客車'&&service!==1?smooth(sendOff/.55)-smooth((sendOff-1.82)/.56):0;
      const angle=.17+wave*(2.45+.14*sin(t*5.6));
      // A glance and a delayed response only during the gap between trains.
      const wait=sendOff-[15,18,17,22,15,19][service];
      const glance=dt=>wait<dt||wait>dt+3.8?0:sin(PI*(wait-dt)/3.8)**2;
      const man=mapWalk(train,true),woman=mapWalk(train,false);
      const gaze=man?man.facing+.54*man.read*(glance(22)+glance(37)):follow*Math.tanh((distance-348)/214)-.94*glance(0);
      onPlatform(a,man?.x??543,433,.89,'#eda63c','#76463b','#bd734d',gaze,gaze*3+wave*1.5+.82*sin(t*1.43),skin=>{
        const wx=16+37*sin(angle)+11*(man?.swing??0),wy=-100+37*cos(angle)-4*(man?.pace??0);
        a.reach(16,-100,wx,wy,20,'#eda63c',skin,1);
        at(wx,wy,1,()=>{
          a.ctx().rotate(-angle+wave*.34*sin(t*5.6-.44));
          for(const k of [-1,0,1])path(skin,[k*3,2,k*3.8,9-Math.abs(k)],2.7);
          path(skin,[3,0,8,5],3.6);
        });
        a.forward(-16,-100,-22-11*(man?.swing??0),-64-4*(man?.pace??0),20,'#eda63c',skin);
      },false,.48*(man?.read??0),man);
      const glanceBack=man?man.read*(glance(20)+glance(39)):0;
      const peer=woman?woman.facing+1.9*glanceBack:follow*Math.tanh((distance-273)/150)+.92*glance(.68);
      onPlatform(a,woman?.x??491,435,.79,'#2f8c9e','#b67135','#edaa7d',peer,peer*4-2+.84*sin(t*1.65+.4),skin=>{
        for(const side of [-1,1]){
          const point=side===-1&&woman?woman.read*(glance(17)+glance(36)):0;
          const x=side*(20+13*(woman?.swing??0)+27*point),y=-63-5*(woman?.pace??0)-43*point;
          a.forward(side*16,-100,x,y,20,'#2f8c9e',skin);
          if(point)path(skin,[x,y,x-9*point,y-3*point],3);
        }
      },true,.66*(woman?.read??0),woman);
    }else{
      const taking=visible&&[true,false,true,true,false,true][service];
      // Landscape shots and inspections are separate from train exposures.
      const still=elapsed-dwell-[39,53,46,65,49,42][service];
      const frame=(at,len)=>smooth((still-at)/1.15)-smooth((still-at-len)/1.6);
      const scenic=frame(0,4.6),checkPhoto=frame(6.7,4.1);
      const focus=taking?ramp(-94,118)-ramp(444,105):scenic;
      const review=taking?ramp(468,112)-ramp(784,117):checkPhoto;
      const pan=focus*(scenic?sin(.57*still):Math.tanh((distance-154)/215));
      const shutter=taking?Math.max(0,1-Math.abs(distance-130)/11):0;
      const hx=441+10*focus+1.5*pan+9*review,hy=354-43*focus-18*review;
      onPlatform(a,428,435,1.04,'#aa4960','#435969','#f9bc93',.55+follow*Math.tanh((distance-154)/215)*.36,1.6*pan+.7*sin(t*1.39),skin=>{
        const cx=(hx-428)/1.04,cy=(hy-435)/1.04;
        for(const side of [-1,1]){
          a.forward(side*16,-100,cx+side*10,cy+2,23,'#aa4960',skin);
        }
        box('#231e32',cx-13,cy-10,27,17,3);
        if(scenic||checkPhoto){
          box('#e9987a',cx-11,cy-7,20,11,1);
          path('#654252',[cx-11,cy+3,cx-3,cy-4,cx+2,cy,cx+6,cy-2,cx+9,cy+4,cx-11,cy+4]);
          oval('#ffe59b',cx+3,cy-4,2);
        }else if(taking){
          box('#6d92a1',cx-11,cy-7,20,11,1);
          // Keep the exposure on the LCD until the photographer finishes reviewing it.
          const car=distance>=130&&distance<901?2:distance-128;
          box('#454341',cx-11,cy+4,20,1);
          for(let j=0;j<4;j++){
            const left=(car-j*202-100)/24,right=left+8;
            if(left>=9||right<=-11)continue;
            const x=cx+Math.max(-11,left),w=Math.min(9,right)-Math.max(-11,left);
            box('#ae4632',x,cy-4,w,6);
            box('#ffcb81',x,cy-3,w,2);
            if(shutter>.55)box('#fff5df',x,cy-4,w,6);
          }
        }
        oval(shutter?'#ff653f':'#897c61',cx+11,cy-5,1.3);
        for(const side of [-1,1])a.fingers(cx+side*11,cy+1,0,skin,side);
        path(skin,[cx+12,cy-1,cx+10,cy-10+2*shutter,cx+7,cy-11+2*shutter],3);
      },true,review);
      box('#214b4e',466,393,33,39,5);
      for(const x of [472,491]){box('#b7b2a5',x,368,2,27);oval('#342031',x,434,3)}
      box('#3b2531',471,366,23,4);
    }
  }else{
    at(310,407,1,()=>{
      for(const x of [-72,72])box('#231d2d',x,0,8,33);
      for(let i=0;i<4;i++)box('#b76344',-96,-48+i*14,194,11,2);
    });
  }
}

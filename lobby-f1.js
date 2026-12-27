export const sky='#11263a',floor='#151c29',accent='#ffb09c',pad=0;
// Each box is one quarter-turn wide. Offset service windows keep the
// three cars separated both on the straight and at the merge.
export const teams=[
  {q:0,delay:0,num:'07',name:'APEX',color:'#fa422e'},
  {q:1,delay:6,num:'42',name:'NOVA',color:'#418ef0'},
  {q:3,delay:10,num:'81',name:'DUSK',color:'#0ec29c'}
];
export const cues=teams.flatMap(({q,delay})=>
  [[.15,'brake'],[1.1,'air'],[1.91,'air'],[2.8,'launch'],[9.36,'pass']]
    .map(([at,sound])=>[16,(delay+at)%16,sound,320+640*q]));
const clamp=u=>Math.max(0,Math.min(1,u));
const ease=u=>clamp(u)**2*(3-2*clamp(u));
export function route(t){
  const run=(t+13.2)%16, v=5120/12.4;
  const coast=seconds=>v*seconds**2/3.2;
  const dist=run<1.6?coast(run):run<12.4?v*(run-.8):run<14?5120-coast(14-run):5120;
  const merge=ease((dist-150)/300)*ease((5120-dist-150)/300);
  const speed=clamp(Math.min(run,14-run)/1.6);
  return {dist, merge, speed};
}
const red='#fa422e',lime='#bafd55';
export function back({box,grad,oval,path,rand,text,glow},q){
  const team=teams.find(v=>v.q===q);
  box(grad(0,680,sky,'#497bb1','#ffc39b','#66748a','#2f3646',floor),0,0,640,680);
  for(let i=0;i<28;i++)oval('#ffdec92b',rand()*640,100+rand()*110,30+rand()*68,6);
  box('#1b2a40',0,194,640,112);
  for(let i=0;i<6;i++){
    box('#576273',0,203+13*i,640,3);
    for(let j=0;j<76;j++){
      const x=j*8.4,y=195+i*13+rand()*5;
      box([red,'#e8c235','#bdd7e0','#368bc4','#788992'][Math.floor(rand()*5)],x,y,5,7);
      oval('#f7d3b2',x+2,y-2,2);
    }
  }
  if(q===2){
    path('#253448',[8,139,630,139,602,168,39,168]);
    text('#f6eded','GRAND PRIX    /    FINISH',320,153,19);
    for(let i=0;i<6;i++)box('#eee',48+100*i,167,4,106);
  }
  for(let i=0;i<640;i+=80){
    path('#151c2eba',[i,195,i+28,281,i+44,281,i+15,195]);
    box('#e4edfa77',i,255,2,28);
  }
  box('#363f4d',0,264,640,109);
  for(let j=0;j<270;j++)box('#11172940',rand()*640,273+rand()*34,rand()*24,1);
  box('#dfe8f2',0,267,640,3);
  for(let i=0;i<16;i++)box(i%2?red:'#fff',40*i,304,40,8);
  box('#152230',0,312,640,24);
  text('#c5e1fb',team?'PIT   '+team.num:'START    FINISH',320,325,15);
  box('#4a505d',0,336,640,112);
  for(let i=0;i<580;i++)box('#151e2f57',rand()*640,336+rand()*112,1+rand()*13,.7);
  // No solid barrier across the pit entry/exit tapers.
  for(const dir of [-1,1]){
    const dx=dir<0?0:512;
    box('#414b57',dx,300,128,136);
    for(let x=0;x<128;x+=25){
      const h=308+(dir<0?x:128-x)*.5;
      path('#d7e3ee',[dx+x,h,dx+x+14,h-dir*7],3);
    }
  }
  if(q===2){
    for(let x=0;x<640;x+=24)box('#7b8b97',x,361,22,65);
    for(let y=0;y<5;y++)for(let j=0;j<3;j++)box((y+j)%2?'#fff':'#222',305+j*9,260+y*9,9,9);
  }
  box('#f9d861',0,438,640,4);
  box(grad(442,238,'#3f4c5b','#1d2936',floor),0,442,640,238);
  for(let j=0;j<14;j++){
    const x=j*48;
    path('#a0b3c215',[x,442,x+21,442,x+40,511,x-15,511]);
  }
  for(let i=0;i<12;i++)path('#98b3d829',[i*54,449,i*87-180,678],2);
  if(team){
    box('#101c30',0,0,640,175);
    for(let i=0;i<8;i++){
      path('#354555',[i*80,40,i*80+80,112,i*80,112,i*80+80,40],5);
      box('#edefff',i*80+4,105,72,4);glow('#87deff66',i*80+38,106,47);
    }
    box(team.color,0,122,640,6);box('#304357',0,167,640,6);
    text('#f4faff',team.num+'   /   '+team.name+'   RACING',320,149,25);
    for(const x of [36,564]){
      box('#282b38',x,175,39,85);
      for(let i=0;i<4;i++)path('#fce04b',[x,235+i*8,x+37,223+i*8],4);
    }
    for(let i=0;i<13;i++){
      const y=399+rand()*25;
      path('#0a102430',[0,y-10,253,y,414,y,640,y-9],2+rand()*4);
    }
    for(let x of [36,586])path('#151b2e61',[x,336,x+22,336,x+72,432,x+14,432]);
    path('#fff',[214,443,214,361,427,361,427,443],3);
    box('#102531',249,179,142,52,7);
  }
}
const tyres=new Map();
function wheel(a,x,y,r,roll=0,side='#f3d56c'){
  const key=r+side,half=r+1;
  if(!tyres.has(key)){
    tyres.set(key,a.layer(2*half,2*half,()=>paintTyre(a,half,half,r,side)));
  }
  const c=a.ctx();
  c.save();c.translate(x,y);c.rotate(roll);tyres.get(key)(-half,-half);c.restore();
}
function paintTyre({oval,path},x,y,r,side){
  oval('#10131b',x,y,r);oval(side,x,y,r*.87);oval('#202530',x,y,r*.8);
  oval('#0d1220',x,y,r*.61);
  for(let i=0;i<3;i++){
    const dx=Math.sin(i*Math.PI/3)*r*.55,dy=Math.cos(i*Math.PI/3)*r*.55;
    path('#718092',[x-dx,y+dy,x+dx,y-dy],r*.09);
  }
  oval('#bdc5d5',x,y,r*.19);oval('#2d374e',x,y,r*.1);
}
// Orthographic, slightly above the pit: the far axle projects up and right.
// Transfer both sets along the same paths used by the mechanics' gloves.
export function tyrePose(k,side,off,on){
  const x=k*66+(side<0?22:0),y=side<0?-56:-16;
  // Withdraw perpendicular to the car before sliding the wheel aside.
  // The spare never passes through the old tyre or the opposite axle.
  const parked=ease((off-.53)/.47),pickup=ease(on/.47);
  return {x,y,oldX:x+k*44*parked,oldY:y+side*36*ease(off/.53),
    newX:x-k*40*(1-pickup),newY:y+side*36*(1-ease((on-.47)/.53))};
}
function car(a,x,y,s,color,num,roll,velocity,service=null){
  const {at,oval,box,path,text,grad}=a;
  const {u,rim,fresh}=service;
  at(x,y,s,()=>{
    function axle(side){
      for(const k of [-1,1]){
        const {off,on}=exchange(u,k,side);
        const hub=tyrePose(k,side,off,on);
        const r=k===1?16:18;
        path('#0a101a',[11+k*29,-38,hub.x,hub.y,11+k*27,-29],4);
        oval('#b6bdc9',hub.x,hub.y,7);
        if(off<1)wheel(a,hub.oldX,hub.oldY,r,roll+k*off,rim);
        if(on>0)wheel(a,hub.newX,hub.newY,r,roll+k*(1-on),fresh);
      }
    }
    if(velocity>.6)for(let i=0;i<3;i++)box('#d0e9ff40',-95-velocity*(30+14*i),-18-i*11,velocity*(30+14*i),1.5);
    oval('#08102189',9,-16,109,19);oval('#081022ae',8,-17,90,12);
    axle(-1);
    path('#171d24',[-99,-17,-77,-56,-57,-57,113,-36,95,-9,-85,-9]);
    path('#0c1426',[-100,-51,-80,-84,-78,-53,-99,-18]);
    path(color,[-107,-51,-87,-84,-64,-84,-83,-51]);
    box('#ff5e47',-97,-28,6,8);
    path(grad(-63,52,'#fff8ce',color,color,'#311a2d'),[-86,-31,-48,-44,-26,-65,-6,-64,7,-51,47,-46,111,-29,100,-17,39,-22,21,-14,-51,-14]);
    path('#151a27',[-40,-22,-26,-36,38,-34,20,-20]);
    path('#ffefda',[-43,-39,-25,-43,98,-28],2);
    oval('#1a1c29',21,-45,19,9);
    oval('#ffcf2b',21,-51,9);box('#0e253e',20,-54,11,6);
    path('#191b2b',[1,-40,8,-58,36,-58,30,-38],4);
    text('#fff',num,-17,-51,13);
    path(color,[93,-11,114,-51,129,-51,108,-11]);
    path('#e9f5ff',[98,-13,118,-49],2);
    axle(1);
  });
}
export function exchange(u,k,side){
  // Four independent crews, working in parallel, with a small stagger.
  const lag=(k+1)*.025+(side+1)*.017;
  return {off:clamp((u-1.03-lag)/.43),on:clamp((u-1.59-lag)/.47)};
}
function mechanics(a,side,{crew,u,rim,fresh,lift,color}){
  const {at,path,oval,box}=a;
  for(const k of [-1,1]){
    const {off,on}=exchange(u,k,side);
    const {x,y,newX,newY}=tyrePose(k,side,off,on);
    const cx=320+x+k*(36+32*(1-crew)),cy=442+y+side*(43+(side===1?14:10)*(1-crew))-6*lift;
    at(cx,cy,.8,()=>{
      oval('#0b15298a',0,17,31,7);
      path('#151e2f',[-21,14,-14,0,9,0,19,14],13);
      box(color,-17,-36,35,37,8);box('#ffede4',-15,-23,31,5);
      oval('#222b3b',6,-43,18);box('#8ed3ea',2,-47,20,9,4);
      path('#101927',[14,-6,4,12,-23,14,-55,17],3);
    },k===1);
    // The wheel gun is clear before the jack comes down.
    const toolX=cx-k*(14+22*crew),toolY=cy-side*crew*43;
    path(color,[cx-k*9,cy-21,cx-k*16,cy-6,toolX+k*10,toolY],9);
    path('#94aaba',[toolX+k*12,toolY,toolX,toolY],6);
    oval('#151d2e',toolX+k*12,toolY,5);
    const heldX=cx-k*76*crew,heldY=cy-side*7*crew;
    // A second crew member guides the replacement to this hub, then
    // pulls back. Hands and tyre use the same pose at the hand-off.
    const carrierX=320+x+k*(38-78*crew),carrierY=cy+side*15;
    // In the next approach the parked set is the spare, not the car's hub.
    const atRack=on===0||u>=3;
    const gripX=atRack?heldX:320+newX;
    const gripY=atRack?heldY:442+newY-6*lift;
    const release=ease((u-2.15)/.15)-ease((u-14.9)/.72);
    const gx=gripX+(carrierX-gripX)*release,gy=gripY+(cy-gripY)*release;
    oval('#10152077',carrierX,carrierY+9,18,5);
    path('#131c2c',[carrierX-10,carrierY+7,carrierX,carrierY,carrierX+10,carrierY+7],7);
    box(color,carrierX-11,carrierY-17,22,26,6);
    oval('#162336',carrierX,carrierY-21,12);
    box('#9addec',carrierX-9,carrierY-23,18,6,3);
    path(color,[carrierX,carrierY-8,(carrierX+gx)/2,gy-17,gx,gy-9],8);
    oval('#182130',gx,gy-9,6);
    const radius=k===1?16:18;
    if(on===0)wheel(a,heldX,heldY,radius,k*crew,fresh);
    if(off===1)wheel(a,cx+k*8*crew,heldY,radius,k*crew,rim);
  }
}
export function field(t,team){
  const localTime=t+32-team.delay,u=localTime%16;
  const {dist,merge,speed}=route(localTime);
  const set=Math.floor(localTime/16)%2, compounds=['#ffdb5d','#f24242'];
  return {...team,u,dist,speed,merge,x:(320+team.q*640+dist)%2560,
    crew:ease((u-.8)/.23)-ease((u-2.23)/.44),
    lift:ease((u-.8)/.2)-ease((u-2.43)/.23),
    rim:compounds[set],fresh:compounds[1-set]};
}
export function live(a,q,t,left,right){
  const {text,oval,glow}=a;
  const drivers=teams.map(team=>field(t,team));
  function draw(d){
    const local=d.x-q*640;
    for(const px of [local,local-2560,local+2560]){
      if(px<Math.max(0,left)-175||px>Math.min(640,right)+175)continue;
      car(a,px,442-141*d.merge-6*d.lift,1-.41*d.merge,d.color,d.num,
        d.dist*(Math.PI*78/5120),d.speed,d);
    }
  }
  for(const d of drivers)if(d.merge===1)draw(d);
  const home=drivers.find(d=>d.q===q);
  const visible=home&&right>70&&left<570;
  if(visible){
    const {u}=home,ready=u>=2.72&&u<4.8,stop=u>=.8&&u<2.8;
    text(ready?lime:stop?'#ffce79':'#fff',ready?'GO   ››':stop?((u-.8).toFixed(2)+' SEC'):u<.8||u>=15?'BOX  BOX':'ON TRACK',320,205,19);
    for(let i=0;i<5;i++){
      const x=270+i*25,light=ready?lime:stop||u<.8||u>=15?red:'#465263';
      if(ready||stop)glow(light+'90',x,242,14);
      oval(light,x,242,6);
    }
    mechanics(a,-1,home);
  }
  for(const d of drivers)if(d.merge<1)draw(d);
  if(visible)mechanics(a,1,home);
}

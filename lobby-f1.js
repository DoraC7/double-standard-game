export const sky='#11263a',floor='#151c29',accent='#ffb09c',pad=0;
// Each box is one quarter-turn wide. Offset service windows keep the
// three cars separated both on the straight and at the merge.
export const teams=[
  {q:0,delay:0,num:'07',name:'APEX',color:'#fa422e'},
  {q:1,delay:4.8,num:'42',name:'NOVA',color:'#418ef0'},
  {q:3,delay:11.2,num:'81',name:'DUSK',color:'#0ec29c'}
];
export const cues=teams.flatMap(({q,delay})=>
  [[.15,'brake'],[1.1,'air'],[1.91,'air'],[2.8,'launch'],[9.18,'pass']]
    .map(([at,sound])=>[16,(delay+at)%16,sound,320+640*q]));
const clamp=u=>Math.max(0,Math.min(1,u));
const ease=u=>clamp(u)**2*(3-2*clamp(u));
// Ground coordinates are longitudinal distance, lateral distance and height.
// The rear axle follows the lane. The front axle is one rigid wheelbase ahead.
const H=.56,V=Math.sqrt(1-H*H),half=68,track=32,pit=414,lap=2560,total=lap*2;
const rise=n=>{const f=clamp(n);return f*f*f*(10+f*(-15+6*f))};
const speedAt=x=>Math.sqrt(clamp(Math.min(x,total-x)/122))*(.42+.58*rise((Math.min(x,total-x)-260)/460));
function lane(p){
  const merge=rise((Math.abs(p)-82)/516);
  return {merge,y:pit-128*merge,s:1-.25*merge};
}
function frame(d){
  const p=d-half,rel=p>lap?p-total:p;
  const {merge,y,s}=lane(rel);
  const yaw=Math.atan2(lane(rel+.5).y-lane(rel-.5).y,H);
  return {merge,yaw,s,x:p+half*s*Math.cos(yaw),y:y+H*half*s*Math.sin(yaw)};
}
// Integrate distance along each contact patch, not clock time. Each tyre
// follows its own arc, even at full lock. Smoothly ramp out of the pit limit.
const corners=[[-1,-1],[1,-1],[-1,1],[1,1]];
const radius=14.5;
function contact(f,k,side){
  const c=Math.cos(f.yaw),b=Math.sin(f.yaw);
  return [f.x+f.s*(k*half*c-side*track*b),f.y+H*f.s*(k*half*b+side*track*c)];
}
function buildRoute(){
  const samples=[],roll=[0,0,0,0];
  let time=0;
  for(let d=0;d<=total;d+=4){
    const f=frame(d),lo=frame(d-1),hi=frame(d+1);
    const angles=[];
    for(const [i,[k,side]] of corners.entries()){
      const from=contact(lo,k,side),to=contact(hi,k,side);
      const dx=to[0]-from[0],dz=(to[1]-from[1])/H;
      angles.push(k>0?Math.atan2(dz,dx):f.yaw);
      if(d){
        const a=contact(samples.at(-1),k,side),b=contact(f,k,side);
        roll[i]+=Math.hypot(b[0]-a[0],(b[1]-a[1])/H)/(radius*f.s);
      }
    }
    if(d){
      const prev=samples.at(-1);
      time+=Math.hypot(f.x-prev.x,(f.y-prev.y)/H)*2/(speedAt(d)+prev.speed);
    }
    samples.push({...f,d,time,speed:speedAt(d),angles,spin:roll.slice()});
  }
  // Fit complete revolutions to a loop so the spokes never jump at t=0.
  const turn=2*Math.PI;
  for(const f of samples){
    f.time*=14/time;
    for(let i=0;i<4;i++)f.spin[i]*=Math.round(roll[i]/turn)*turn/roll[i];
  }
  return samples;
}
const routeTable=buildRoute();
export function route(t){
  const run=Math.min(14,(t+13.2)%16);
  let i=0,j=routeTable.length-1;
  while(j>i+1){
    const mid=(i+j)>>1;
    if(routeTable[mid].time<run)i=mid;else j=mid;
  }
  const a=routeTable[i],b=routeTable[j],r=clamp((run-a.time)/(b.time-a.time));
  const progress=i===0?r*r:j===routeTable.length-1?r*(2-r):r;
  const mix=(x,y)=>x+(y-x)*progress;
  return {dist:mix(a.d,b.d),along:mix(a.x,b.x),y:mix(a.y,b.y),s:mix(a.s,b.s),
    yaw:mix(a.yaw,b.yaw),speed:mix(a.speed,b.speed),merge:mix(a.merge,b.merge),
    angles:a.angles.map((v,n)=>mix(v,b.angles[n])),spin:a.spin.map((v,n)=>mix(v,b.spin[n])%(2*Math.PI))};
}
// Leave room for the title over the bottom of the recommendation card.
const framing=76;
const red='#fa422e',lime='#bafd55';
export function back({box,grad,oval,path,rand,text,glow,ctx},q){
  ctx().translate(0,-framing);
  const team=teams.find(v=>v.q===q);
  box(grad(0,680,sky,'#497bb1','#ffc39b','#66748a','#2f3646',floor),0,0,640,680);
  for(let i=0;i<28;i++)oval('#ffdec92b',rand()*640,100+rand()*110,30+rand()*68,6);
  box('#1b2a40',0,194,640,112);
  for(let i=0;i<5;i++){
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
  box('#363f4d',0,254,640,119);
  for(let j=0;j<270;j++)box('#11172940',rand()*640,273+rand()*34,rand()*24,1);
  box('#dfe8f2',0,255,640,2);
  for(let i=0;i<16;i++)box(i%2?red:'#fff',40*i,307,40,5);
  box('#152230',0,312,640,24);
  text('#c5e1fb',team?'PIT   '+team.num:'START    FINISH',320,325,14);
  box('#4a505d',0,336,640,112);
  for(let i=0;i<580;i++)box('#151e2f57',rand()*640,336+rand()*112,1+rand()*13,.7);
  // Paint the longitudinal joins in both adjacent panels, using the
  // actual projected path instead of a V across the seam.
  for(const dir of [-1,1]){
    const before=dir<0;
    const center=before?0:640;
    box('#454e5b',before?0:470,303,170,133);
    for(const turn of [-1,1]){
      const teamQ=(q+(dir-turn)/2+4)%4;
      if(!teams.some(v=>v.q===teamQ))continue;
      const arc=[];
      for(let j=0;j<=85;j++){
        const f=frame(turn>0?j*8:total-j*8);
        const x=center+f.x-(turn>0?320:total-320);
        arc.push(x,f.y);
      }
      const c=ctx();
      c.save();c.beginPath();c.rect(before?0:320,260,320,180);c.clip();
      path('#34405061',arc,13);c.setLineDash([11,17]);
      path('#f1dca970',arc,1.6);c.restore();
    }
  }
  if(q===2){
    for(let x=200;x<440;x+=24)box('#7b8b97',x,361,22,65);
    for(let y=0;y<5;y++)for(let j=0;j<3;j++)box((y+j)%2?'#fff':'#222',305+j*9,260+y*9,9,9);
  }
  box('#f9d861',0,438,640,4);
  box(grad(442,238,'#3f4c5b','#1d2936',floor),0,442,640,238+framing);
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
      const y=395+(i%2)*36+rand()*5;
      path('#0a102430',[154,y-1,253,y,414,y,493,y-1],1+rand()*2);
    }
    for(let x of [36,586])path('#151b2e61',[x,336,x+22,336,x+72,432,x+14,432]);
    path('#fff',[206,446,206,381,432,381,432,446],2);
    for(const k of [-1,1])for(const z of [-1,1]){
      const x=320+half*k,y=pit+track*H*z;
      path('#ffd773',[x-14,y+z*9,x+14,y+z*9,x+14,y-z*7],2);
    }
    box('#102531',249,179,142,52,7);
  }
}
// The tyre is a cylinder. Project its two end faces separately; rotate only
// the hub artwork, keeping the tread highlight fixed under the garage lamps.
const faces=new Map(),barrels=new Map(),bodies=new Map();
function wheel(a,x,y,angle,roll,width,stripe){
  const {oval,path,layer,ctx}=a;
  if(!faces.has(stripe))faces.set(stripe,layer(40,40,()=>{
    oval('#11141c',20,20,radius);oval(stripe,20,20,12.6);
    oval('#252933',20,20,11.3);oval('#0a1018',20,20,9);
    for(let i=0;i<6;i++){
      const r=i*Math.PI/3;
      path('#647183',[20,20,20+Math.cos(r)*8,20+Math.sin(r)*8],1.4);
    }
    oval('#ced5de',20,20,3);oval('#282f40',20,20,1.5);
    path(stripe,[30,21,29,24],1.6);
  }));
  const c=ctx(),cos=Math.cos(angle),sin=Math.sin(angle);
  const dx=-sin*width/2,dy=H*cos*width/2;
  function barrel(x,y){
    const c=ctx();
    const disc=(k,size,tint)=>{
      c.save();c.transform(cos,H*sin,0,V,x+k*dx,y+k*dy);
      oval(tint,0,0,radius*size);c.restore();
    };
    disc(-1,1,'#11151c');
    // Tangency points of the sidewall ellipse in the axle direction.
    const r=Math.hypot(H,V*sin);
    const u=radius*H/r,v=radius*V*sin/r;
    const ax=u*cos,ay=H*sin*u+V*v;
    path('#191f2a',[x-ax-dx,y-ay-dy,x+ax-dx,y+ay-dy,x+ax+dx,y+ay+dy,x-ax+dx,y-ay+dy]);
    disc(-.58,.98,'#303847');disc(.1,1,'#202633');
  }
  if(angle===0){
    if(!barrels.has(width))barrels.set(width,layer(34,40,()=>barrel(17,20)));
    barrels.get(width)(x-17,y-20);
  }else barrel(x,y);
  c.save();c.transform(cos,H*sin,0,V,x+dx,y+dy);
  c.rotate(roll);faces.get(stripe)(-20,-20);c.restore();
}
export function tyrePose(k,side,off,on){
  const x=k*half,y=H*side*track-radius*V;
  const parked=ease((off-.53)/.47),pickup=ease(on/.47);
  return {x,y,oldX:x+k*44*parked,oldY:y+side*40*ease(off/.53),
    newX:x-k*40*(1-pickup),newY:y+side*40*(1-ease((on-.47)/.53))};
}
const widthFor=k=>k>0?14:19;
function car(a,px,d){
  const {at,oval,path,text,grad}=a;
  const {yaw,u,rim,fresh,color,num,lift}=d;
  const co=Math.cos(yaw),si=Math.sin(yaw);
  at(px,d.y,d.s,()=>{
    // x along chassis, z across axles, h above ground. All panels, hubs
    // and wishbones use the same rigid basis, including during steering.
    const P=(x,z,h)=>[co*x-si*z,H*(si*x+co*z)-V*h];
    const face=(tint,...vertices)=>path(tint,vertices.flat());
    const line=(tint,w,...vertices)=>path(tint,vertices.flat(),w);
    const rect=(tint,x1,x2,z1,z2,h)=>face(tint,P(x1,z1,h),P(x2,z1,h),P(x2,z2,h),P(x1,z2,h));
    rect('#0a12224d',-92,95,-27,27,0);
    rect('#08101d88',-79,83,-17,17,0);
    for(const [k,side] of corners){
      const [x,y]=P(k*half,side*track,0);
      const {off,on}=exchange(u,k,side);
      const contactShade=1-ease(off/.48)+ease((on-.52)/.48);
      if(contactShade)oval('#070d1e85',x,y,16*contactShade,6*contactShade,Math.atan2(si*H,co));
    }
    a.ctx().translate(0,-6*lift);
    function axle(side){
      for(const k of [-1,1]){
        const i=(side>0?2:0)+(k>0?1:0);
        const [x,y]=P(k*half,side*track,radius);
        const {off,on}=exchange(u,k,side);
        const h=tyrePose(k,side,off,on);
        for(const dz of [8,17]){
          line('#101625',3,P(k*44,side*6,dz),[x,y],P(k*78,side*5,dz));
          line('#7e8b98',.9,P(k*44,side*6,dz+1),[x,y-1]);
        }
        oval('#1b1d27',x,y,7,6);oval('#c5af96',x,y,4,3);
        const draw=(tx,ty,r,c)=>wheel(a,x+tx-h.x,y+ty-h.y,d.angles[i],d.spin[i]+r,widthFor(k),c);
        if(off<1)draw(h.oldX,h.oldY,k*off,rim);
        if(on>0)draw(h.newX,h.newY,k*(1-on),fresh);
      }
    }
    axle(-1);
    function body(){
      // Flat floor, diffuser, stepped sidepods and engine cover.
      face('#101927',P(-88,-17,4),P(-34,-29,4),P(39,-26,4),P(93,-5,5),
        P(93,5,5),P(39,26,4),P(-34,29,4),P(-88,17,4));
      const paint=grad(-38,49,'#ffe9ca',color,color,'#411f32');
      for(const side of [-1,1]){
        face(paint,P(-68,side*7,9),P(-34,side*23,13),P(24,side*24,16),
          P(34,side*12,21),P(-16,side*8,24));
        face('#161c27',P(19,side*23,16),P(33,side*14,21),P(31,side*11,10));
        line('#f8f5e9',1.7,P(-52,side*14,11),P(4,side*23,17),P(23,side*23,17));
        for(let i=0;i<4;i++)line('#091321a8',1.4,P(-26+5*i,side*12,21),P(-23+5*i,side*20,17));
      }
      face(paint,P(-77,0,16),P(-24,-12,29),P(-12,-5,41),P(7,0,31),P(-9,12,19),P(-62,7,12));
      line('#f9ffffa0',2,P(-68,0,18),P(-13,0,41),P(-5,0,39));
      face('#1a2331',P(-12,-5,40),P(-5,0,42),P(-7,5,32));
      // Front wing elements and tapering nose.
      for(let i=0;i<3;i++)rect(i===1?color:'#101927',88+i*7,95+i*7,-38,38,10-i*3);
      for(const k of [-1,1]){
        face(color,P(87,k*38,3),P(90,k*38,16),P(108,k*38,8),P(109,k*38,3));
        line('#f1eee8',1.6,P(91,k*38,14),P(104,k*38,9));
      }
      face(paint,P(5,-12,25),P(33,-10,24),P(103,-4,10),P(103,4,10),P(29,10,20),P(5,12,21));
      line('#fff4df',2,P(37,0,25),P(98,0,11));
      // Cockpit, visor and halo.
      const [hx,hy]=P(12,0,28);
      oval('#10141f',hx,hy+3,18,9,Math.atan2(si*H,co));
      oval('#ffca38',hx,hy-3,8,8);
      oval('#fff5bb',hx-1,hy-7,5,2);
      line('#18263b',4,[hx-1,hy-3],[hx+7,hy-3]);
      line('#191e28',3,P(-3,12,24),P(4,10,39),P(24,7,38),P(29,0,36),P(30,0,21));
      line('#a8b6c9',1,P(4,10,40),P(24,7,39));
      for(const k of [-1,1])line(color,4,P(27,k*10,24),P(24,k*19,30),P(29,k*19,30));
      at(...P(-25,6,23),1,()=>{a.ctx().rotate(Math.atan2(si*H,co));text('#fff',num,0,0,12)});
      // Rear wing, vertical endplates and rain light.
      rect('#101925',-97,-79,-25,25,35);
      rect(color,-97,-82,-25,25,40);
      for(const k of [-1,1]){
        face('#141b29',P(-97,k*25,12),P(-97,k*25,43),P(-78,k*25,43),P(-81,k*25,15));
        line(color,3,P(-96,k*25,42),P(-80,k*25,42));
      }
      line('#ff534d',4,P(-91,0,9),P(-91,0,15));
    }
    if(yaw===0){
      if(!bodies.has(num))bodies.set(num,a.layer(222,102,()=>{
        a.ctx().translate(106,70);body();
      }));
      bodies.get(num)(-106,-70);
    }else body();
    axle(1);
  });
}
export function exchange(u,k,side){
  // Four independent crews, working in parallel, with a small stagger.
  const lag=(k+1)*.025+(side+1)*.017;
  return {off:clamp((u-1.03-lag)/.43),on:clamp((u-1.59-lag)/.47)};
}
// Solve a bent elbow from a shoulder and glove. The two rigid links are
// in projected drawing units. The worker steps in rather than stretching.
export function arm(sx,sy,wx,wy,bend){
  const dx=wx-sx,dy=wy-sy,d=Math.hypot(dx,dy);
  const upper=13,lower=12;
  const along=(d*d+upper*upper-lower*lower)/(2*d);
  const across=bend*Math.sqrt(Math.max(0,upper*upper-along*along));
  return [sx,sy,sx+(dx*along-dy*across)/d,sy+(dy*along+dx*across)/d,wx,wy];
}
export function crewPose(d,k,side){
  const {u,crew,lift}=d,{off,on}=exchange(u,k,side);
  const {x,y,newX,newY}=tyrePose(k,side,off,on);
  const hx=320+x,hy=pit+y-6*lift;
  // Stage the spare before the stop. The removed set rolls back to the
  // outer rack; the next approach starts at exactly that same spot.
  const spare=on===0,stage=spare?1:ease((u-14.35)/1.18);
  const idle=side>0?84:49;
  const rackX=hx+k*(44-84*stage),oldRackX=spare?hx+k*44:rackX,rackY=hy+side*(idle+(40-idle)*crew);
  const clear=ease((u-1.04)/.26)-ease((u-1.82)/.28);
  const working=crew*(1-clear);
  const gunX=hx+k*(72*(1-crew)+19*crew+53*clear);
  const gunY=hy+side*(idle*(1-crew)+19*crew+14*clear);
  const driving=on>0&&u<2.5;
  const release=ease((u-2.15)/.23);
  const handsX=driving?320+newX:rackX,handsY=driving?pit+newY-6*lift:rackY;
  const withdraw=u<3?release:1;
  const restX=hx-k*40,restY=rackY;
  const tyreX=handsX+(restX-handsX)*withdraw,tyreY=handsY+(restY-handsY)*withdraw;
  return {hx,hy,rackX,oldRackX,rackY,off,on,working,gunX,gunY,tyreX,tyreY};
}
function worker(a,side,color,x,y,lean,spread,crouch){
  const {oval,box,path}=a;
  const cx=x+lean,cy=y+side*(19-5*crouch);
  oval('#07152572',cx+3,cy+9,21,8);
  for(const sign of [-1,1]){
    const knee=cx+sign*(14+crouch*2);
    path('#151e2f',[cx+sign*7,cy+5,knee,cy+8,cx+sign*10,cy+14],8);
    oval('#070e1b',cx+sign*10,cy+14,5,3);
  }
  box(color,cx-13,cy-9,26,20,6);
  box('#ece1c5',cx-11,cy+side*5,22,2);
  for(const sign of [-1,1]){
    const points=arm(cx+sign*9,cy,x+sign*spread,y,side*sign);
    path('#131f32',points,8);
    path(color,points,6);
    oval('#cbd4d7',points[2],points[3],3.4,2.6);
    oval('#0a1222',points[4],points[5],4.4,4);
  }
  const head=cy-10+2*crouch;
  oval('#131c2e',cx,head,11,10);
  oval('#384256',cx,head-2,9,7);
  box('#80cee8',cx-8,head-side*4-2,16,4,2);
  box('#cfe9f5',cx-5,head-side*4-2,7,1);
}
// Cache only completely stationary poses. Keep the two rows separate
// so the car can occlude the far crew.
const waiting=new Map();
function mechanics(a,side,d){
  if(d.u<3||d.u>14.35)return paintCrew(a,side,d);
  const y=side<0?264:446,key=d.num+side+d.rim;
  if(!waiting.has(key)){
    waiting.set(key,a.layer(360,108,()=>{
      a.ctx().translate(-140,-y);
      paintCrew(a,side,d);
    }));
  }
  waiting.get(key)(140,y);
}
function paintCrew(a,side,d){
  const {path,oval}=a;
  for(const k of [-1,1]){
    const p=crewPose(d,k,side);
    const {gunX,gunY,working,rackX,rackY,tyreX,tyreY}=p;
    worker(a,side,d.color,gunX,gunY,k*6,5,working);
    // A fixed-length angled driver puts its socket on the wheel nut.
    const angle=Math.PI/4+(1-working)*.86;
    const tipX=gunX-k*19*Math.SQRT2*Math.cos(angle),tipY=gunY-side*19*Math.SQRT2*Math.sin(angle);
    path('#111827',[gunX,gunY,tipX,tipY],6);
    path('#b3c1d3',[gunX,gunY,tipX,tipY],3);
    oval('#172134',tipX,tipY,4);
    worker(a,side,d.color,tyreX-k*5,tyreY+side*10,-k*3,10,d.crew);
    if(p.on===0)wheel(a,rackX,rackY,0,k*d.crew,widthFor(k),d.fresh);
    if(p.off===1)wheel(a,p.oldRackX,rackY,0,k*d.crew,widthFor(k),d.rim);
  }
}
export function field(t,team){
  const localTime=t+32-team.delay,u=localTime%16;
  const pose=route(localTime);
  const set=Math.floor(localTime/16)%2, compounds=['#ffdb5d','#f24242'];
  return {...team,...pose,u,x:(320+team.q*640+pose.along)%lap,
    crew:ease((u-.8)/.23)-ease((u-2.23)/.44),
    jack:ease((u-.8)/.10)-ease((u-2.64)/.13),
    lift:ease((u-.9)/.13)-ease((u-2.41)/.23),
    rim:compounds[set],fresh:compounds[1-set]};
}
let frameTime=-1,drivers;
export function live(a,q,t,left,right){
  a.ctx().translate(0,-framing);
  const {text,oval,glow}=a;
  if(frameTime!==t){
    drivers=teams.map(team=>field(t,team)).sort((a,b)=>a.y-b.y);
    frameTime=t;
  }
  function draw(d){
    const local=d.x-q*640;
    for(const px of [local,local-2560,local+2560]){
      if(px<Math.max(0,left)-126||px>Math.min(640,right)+126)continue;
      car(a,px,d);
    }
  }
  for(const d of drivers)if(d.y<325)draw(d);
  const home=drivers.find(d=>d.q===q);
  const visible=home&&right>70&&left<570;
  if(visible){
    const {u}=home,ready=u>=2.78&&u<4.8,stop=u>=.8&&u<2.8;
    text(ready?lime:stop?'#ffce79':'#fff',ready?'GO   ››':stop?((u-.8).toFixed(2)+' SEC'):u<.8||u>=15?'BOX  BOX':'ON TRACK',320,205,19);
    for(let i=0;i<5;i++){
      const x=270+i*25,light=ready?lime:stop||u<.8||u>=15?red:'#465263';
      if(ready||stop)glow(light+'90',x,242,14);
      oval(light,x,242,6);
    }
    mechanics(a,-1,home);
  }
  // A low trolley jack rolls beneath each end only after the car stops.
  if(visible&&home.jack){
    for(const k of [-1,1]){
      const tx=320+k*(92+48*(1-home.jack));
      oval('#151b2580',tx,pit,22*home.jack,6*home.jack);
      a.at(tx,pit,home.jack,()=>{
        a.path('#272d36',[-9,0,25*k,0,35*k,-19],6);
        a.path('#eeb23c',[0,0,18*k,0,31*k,-20+home.lift*7],3);
        oval('#b6c4c7',0,-home.lift*6,10,4);
      });
    }
  }
  for(const d of drivers)if(d.y>=325)draw(d);
  if(visible)mechanics(a,1,home);
}

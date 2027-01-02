export const sky='#11263a',floor='#151c29',accent='#ffb09c',pad=0;
// Each box is one quarter-turn wide. Offset service windows keep the
// three cars separated both on the straight and at the merge.
export const teams=[
  {q:0,delay:0,num:'07',name:'APEX',color:'#fa422e'},
  {q:1,delay:4.8,num:'42',name:'NOVA',color:'#418ef0'},
  {q:3,delay:11.2,num:'81',name:'DUSK',color:'#0ec29c'}
];
// Start the 1.1 s pass-by envelope half a sweep before each car
// crosses the centre of a visible straight. Arrival times follow route().
export const cues=teams.flatMap(({q,delay})=>{
  const events=[[.15,'brake'],[1,'air'],[2.15,'air'],[2.8,'launch']];
  for(let i=2;i<=7;i++)events.push([7.262+(i-2)*1.2366-.55,'pass',i]);
  return events.map(([at,sound,sector=0])=>
    [16,(delay+at)%16,sound,320+640*((q+sector)%4)]);
});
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
export function back({floorJoints,box,grad,oval,path,rand,text,glow,ctx},q){
  ctx().translate(0,-framing);
  const team=teams.find(v=>v.q===q);
  // The camera offset moves the old sky top above the panorama.
  // Start the dusk gradient at the visible edge, even above the garages.
  box(grad(framing,159,sky,'#355981','#7192af','#ffc39b'),0,framing,640,178);
  for(let i=0;i<28;i++)oval('#ffdec92b',100+rand()*440,106+rand()*100,30+rand()*68,6);
  box('#1b2a40',0,194,640,112);
  for(let i=0;i<5;i++){
    box('#576273',0,203+13*i,640,3);
    for(let j=0;j<76;j++){
      const x=j*8.4,y=195+i*13+rand()*5;
      const hue=[red,'#e8c235','#bdd7e0','#368bc4','#788992'][Math.floor(rand()*5)];
      if((j*11+i*7+q)%19===0)continue;
      const lean=1.7*Math.sin(j*47+i*23);
      path(hue,[x,y+7,x+lean,y,x+lean+4,y,x+6,y+7]);
      oval((j+i)%3?'#f7d3b2':'#be8363',x+2+lean,y-2,2.4);
      oval((i+j)%4?'#272130':hue,x+2+lean,y-3.6,2.7,1.4);
      if((j+i*5)%8===0)path('#ffc887',[x,y+2,x-2,y-4,x+1,y-7],1.3);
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
  floorJoints('#98b3d829',2,12,449,680+framing);
  if(team){
    const left=team.q===3?18:0,right=team.q===1?622:640;
    box('#101c30',left,87,right-left,35);
    box('#101c30',0,122,640,53);
    box('#647c90',left,86,right-left,3);
    for(let i=0;i<8;i++){
      const x=left+i*(right-left)/8;
      path('#354555',[x,114,x+36,91,x+72,114],4);
      box('#edefff',x+4,105,68,4);glow('#87deff66',x+38,106,29);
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
    // Cabinets and reels stay in the garage, outside the fast lane.
    for(const x of [39,536]){
      oval('#0a10246e',x+32,495,47,8);
      for(const k of [6,57])oval('#0c131f',x+k,492,5);
      box('#111c2c',x,450,66,41,3);box(team.color,x+2,453,62,5);
      for(let j=0;j<3;j++){
        box('#405469',x+4,461+9*j,57,7,1);
        box('#a7b4bf',x+14,462+9*j,36,1.6);
      }
      box('#0e1321',x+11,425,43,26,2);
      for(let j=0;j<4;j++)box(j===2?team.color:'#8ce8db',x+15,429+5*j,10+((x+j*17)%24),2);
      for(let j=0;j<4;j++)oval('#798da1',x+58,427+j*6,1.4);
    }
    for(const x of [118,511]){
      box('#222839',x,177,4,43);oval('#171f30',x,221,12);
      oval(team.color,x,221,8);oval('#111728',x,221,4);
      path('#0c1727',[x+8,223,x+15,242,x+11,251,x,254,x-7,245,x-7,229],2);
    }
    box('#102531',239,179,162,52,7);
    for(const k of [-1,1]){
      for(let j=0;j<4;j++)path('#fffffe25',[320+k*(112+j*6),462,320+k*(128+j*6),493],3);
      for(const side of [-1,1]){
        const x=320+k*112,y=side<0?336:504;
        oval('#09112452',x,y+5,22,8);
        path('#a0c2db7a',[x-17,y-4,x-17,y+7,x+17,y+7,x+17,y-4],2);
      }
    }
  }
}
// The tyre is a cylinder. Project its two end faces separately; rotate only
// the hub artwork, keeping the tread highlight fixed under the garage lamps.
const faces=new Map(),barrels=new Map();
// Body layers are local to the car and independent of camera placement.
const turns=new Map();
function wheel(a,x,y,angle,roll,width,stripe,fast=false){
  const {oval,path,layer,ctx}=a;
  const faceKey=fast?stripe+'speed':stripe;
  if(!faces.has(faceKey))faces.set(faceKey,layer(40,40,()=>{
    oval('#11141c',20,20,radius);oval(stripe,20,20,12.6);
    oval('#252933',20,20,11.3);oval('#0a1018',20,20,9);
    if(fast){
      oval('#434e60',20,20,8);
      oval('#252933',20,20,6);
    }else for(let i=0;i<6;i++){
      const r=i*Math.PI/3;
      path('#647183',[20,20,20+Math.cos(r)*8,20+Math.sin(r)*8],1.4);
    }
    oval('#ced5de',20,20,3);oval('#282f40',20,20,1.5);
    if(!fast)path(stripe,[30,21,29,24],1.6);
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
  c.rotate(roll);faces.get(faceKey)(-20,-20);c.restore();
}
export function tyrePose(k,side,off,on){
  const x=k*half,y=H*side*track-radius*V;
  const parked=ease((off-.53)/.47),pickup=ease(on/.47);
  return {x,y,oldX:x+k*44*parked,oldY:y+side*40*ease(off/.53),
    newX:x-k*40*(1-pickup),newY:y+side*40*(1-ease((on-.47)/.53))};
}
const widthFor=k=>k>0?14:19;
// At full speed spokes alias backwards. Use a radial blur for the
// straight only; keep individual contact-patch spins in bends and pits.
const straight=new Map();
function car(a,px,d){
  if(d.merge===1&&d.angles.every(v=>v===0)&&d.speed===1){
    const key=d.num+d.fresh;
    if(!straight.has(key))straight.set(key,a.layer(176,88,()=>{
      a.ctx().translate(0,58-d.y);paintCar(a,86,d,true);
    }));
    straight.get(key)(px-86,d.y-58);
  }else paintCar(a,px,d,false);
}
function paintCar(a,px,d,fast){
  const {at,oval,path,text,grad}=a;
  const {yaw,u,rim,fresh,color,num,lift}=d;
  let co=Math.cos(yaw),si=Math.sin(yaw);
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
        if(off>0&&on<1){
          oval('#252633',x,y,10,8);
          oval('#b17c5e',x,y,8,6.5);
          oval('#58473d',x,y,6,5);
          for(let j=0;j<6;j++){
            const r=j*Math.PI/3;
            oval('#303746',x+6*Math.cos(r),y+5*Math.sin(r),.9);
          }
          line('#fa9b37',3,[x-6*k,y-4],[x-7*k,y+2]);
        }
        oval('#1b1d27',x,y,5,4);oval('#c5af96',x,y,3,2.5);
        const draw=(tx,ty,r,c)=>wheel(a,x+tx-h.x,y+ty-h.y,d.angles[i],d.spin[i]+r,widthFor(k),c,fast);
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
      for(const k of [-1,1]){
        line('#070f1d',2,P(42,k*7,20),P(52,k*8,11),P(72,k*6,9));
        line('#cbe7fc',1,P(48,k*6,23),P(68,k*4,18));
      }
      // Cockpit, visor and halo.
      const [hx,hy]=P(12,0,28);
      oval('#10141f',hx,hy+3,18,9,Math.atan2(si*H,co));
      oval(num==='07'?'#ffca38':num==='42'?'#ecfcff':'#ff885a',hx,hy-3,8,8);
      oval('#fff5bb',hx-1,hy-7,5,2);
      line('#18263b',4,[hx-1,hy-3],[hx+7,hy-3]);
      line('#87e3fd',1.4,[hx+2,hy-4],[hx+6,hy-4]);
      line(color,1.8,[hx-6,hy-7],[hx-4,hy-1],[hx+1,hy+2]);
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
    // Project each shell at 4-degree intervals, then rotate the ground
    // plane by the exact remainder around mid-height. Even on the wing
    // the height residual is under 1.2 units. Axles are never quantised.
    const step=Math.PI/45,bucket=Math.round(yaw/step),base=bucket*step;
    const key=num+':'+bucket;
    if(!turns.has(key)){
      co=Math.cos(base);si=Math.sin(base);
      turns.set(key,a.layer(232,164,()=>{
        a.ctx().translate(116,96);body();
      }));
      co=Math.cos(yaw);si=Math.sin(yaw);
    }
    const cos=Math.cos(yaw-base),sin=Math.sin(yaw-base);
    const c=a.ctx();
    c.save();c.translate(0,-20*V);
    c.transform(cos,H*sin,-sin/H,cos,0,0);
    turns.get(key)(-116,-96+20*V);
    c.restore();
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
  // Forearm depth increases when resting; keep the elbows inside
  // the worker's station rather than poking into the next technician.
  const depth=.41+.34*ease((d-9)/13);
  const across=bend*depth*Math.sqrt(Math.max(0,upper*upper-along*along));
  return [sx,sy,sx+(dx*along-dy*across)/d,sy+(dy*along+dx*across)/d,wx,wy];
}
export function crewPose(d,k,side){
  const {u,crew,lift}=d,{off,on}=exchange(u,k,side);
  const {x,y,newX,newY,oldX,oldY}=tyrePose(k,side,off,on);
  const hx=320+x,hy=pit+y-6*lift;
  // Stage the spare before the stop. The removed set rolls back to the
  // outer rack; the next approach starts at exactly that same spot.
  const spare=on===0,stage=spare?1:ease((u-14.35)/1.18);
  const idle=side>0?84:49;
  const rackX=hx+k*(44-84*stage),oldRackX=spare?hx+k*44:rackX,rackY=hy+side*(idle+(40-idle)*crew);
  const clear=ease((u-1.04)/.26)-ease((u-1.82)/.28);
  // The removal handler follows the OLD wheel, not the replacement.
  // Hand it over to the inside carrier before the next car arrives.
  const take=ease((u-.8)/.23)-ease((u-2.37)/.39);
  const stageGrip=ease((u-13.93)/.42)-ease((u-15.53)/.45);
  const follow=take+stageGrip;
  const away=hx+k*9;
  const removedX=off<1?320+oldX:oldRackX;
  const removedY=off<1?pit+oldY-6*lift:rackY;
  // Roll from the outside. Stop short of the receiver and let them
  // take the last part of the travel without crossing helmets.
  const pass=stageGrip*ease((stage-.33)/.56);
  const collectX=away+follow*(removedX+k*(25*pass-5)-away);
  const collectY=rackY+follow*(removedY-rackY);
  const working=crew*(1-clear);
  const gunX=hx+k*(72*(1-crew)+19*crew+69*clear);
  const gunY=hy+side*(idle*(1-crew)+19*crew+14*clear);
  const driving=on>0&&u<2.5;
  const release=ease((u-2.15)/.23);
  const handsX=driving?320+newX:rackX,handsY=driving?pit+newY-6*lift:rackY;
  const withdraw=u<3?release:1;
  const restX=hx-k*40,restY=rackY;
  const receive=stageGrip*ease((stage-.66)/.29);
  const tyreX=handsX+(restX-handsX)*withdraw+k*84*(1-stage)*receive;
  const tyreY=handsY+(restY-handsY)*withdraw;
  // Empty gloves move back beside the knees. Reach for the shared
  // wheel before the other handler releases it, including at lap wrap.
  const fitGrip=1-ease((u-2.15)/.29)+ease((u-15.04)/.48);
  return {fitGrip,hx,hy,rackX,oldRackX,rackY,off,on,working,gunX,gunY,tyreX,tyreY,collectX,collectY,follow};
}
const poses=new Map();
function worker(a,side,color,x,y,lean,spread,crouch,grip=1){
  // Cache stationary poses only. Quantising a crouch stepping into a
  // wheel made the shoulders jump while the gloves stayed put.
  if((grip>0&&grip<1)||(crouch>0&&crouch<1))
    return uniform(a,side,color,x,y,lean,spread,crouch,grip);
  const key=[color,side,lean,spread,crouch,grip].join(':');
  if(!poses.has(key))poses.set(key,a.layer(64,88,()=>{
    uniform(a,side,color,32,44,lean,spread,crouch,grip);
  }));
  poses.get(key)(x-32,y-44);
}
function uniform(a,side,color,x,y,lean,spread,crouch,grip=1){
  const {oval,box,path}=a;
  const cx=x+lean,cy=y+side*(19-5*crouch);
  const lift=Math.sin(Math.PI*grip);
  oval('#07152572',cx+3,cy+9,21,8);
  for(const sign of [-1,1]){
    const knee=cx+sign*(14+crouch*2);
    path('#151e2f',[cx+sign*7,cy+5,knee,cy+8,cx+sign*10,cy+14],8);
    oval('#070e1b',cx+sign*10,cy+14,5,3);
  }
  box(color,cx-13,cy-9,26,20,6);
  box(spread===9?'#ffbc4a':'#ece1c5',cx-11,cy+side*5,22,2);
  path('#e6ecff7a',[cx-5,cy,cx-5,cy+6],1.5);
  for(const sign of [-1,1]){
    // Fold empty hands down onto the thighs, not up against the visor.
    const restX=cx+sign*11,restY=cy+12;
    const clear=side>0?lift*(sign*(3.6+(11-spread)*grip+.85*ease((grip-.52)/.18))+lean*grip):0;
    const wx=restX+(x+sign*spread-restX)*grip+clear;
    const wy=restY+(y-restY)*grip;
    // A wrist passing through shoulder height must go AROUND the
    // elbow. Keep the arm lengths, and fold into depth as it retracts.
    const points=arm(cx+sign*9,cy,wx,wy,side*sign);
    if(grip<1){
      const dx=wx-points[0],dy=wy-cy;
      const span=19-(side>0?10*lift:0);
      const z=Math.sqrt(Math.max(0,span*span-dx*dx-dy*dy));
      const d2=dx*dx+dy*dy+z*z;
      const along=.5+(13*13-12*12)/(2*d2);
      const h=Math.sqrt(Math.max(0,13*13-along*along*d2));
      // Outward elbow pole perpendicular to the shoulder–glove ray.
      const q=sign*dx/d2;
      const s=h/Math.hypot(sign-q*dx,q*dy,q*z);
      const ex=points[0]+along*dx+s*(sign-q*dx);
      const ey=cy+along*dy-s*q*dy;
      const blend=ease((grip-.78)/.22);
      points[2]=ex+(points[2]-ex)*blend;
      points[3]=ey+(points[3]-ey)*blend;
    }
    path('#131f32',points,8);
    path(color,points,6);
    const [, ,ex,ey]=points;
    path(color,[points[0],cy,ex,ey],6.9);
    path('#bac6d0',[ex-sign,ey-side,ex+sign,ey-side],1.15);
    const gx=points[4],gy=points[5];
    path('#e7eaef',[gx+.38*(ex-gx),gy+.38*(ey-gy),gx+.26*(ex-gx),gy+.26*(ey-gy)],6);
    oval('#0a1222',gx,gy,4.4,4);
    path('#97b2c3',[gx-2.7,gy+side*2,gx+2.7,gy+side*2],1.35);
    oval('#324555',gx-sign*3,gy-side,1.9,2.2);
  }
  const head=cy-(side>0?5-6*lift:10)+2*crouch;
  oval('#131c2e',cx,head,11,10);
  oval('#384256',cx,head-2,9,7);
  box(spread===9?'#ffbc4a':color,cx-2,head-9,4,15,1);
  const visor=head-side*4;
  for(const sign of [-1,1]){
    oval('#11192a',cx+sign*9,head,2.8,4.4);
    oval('#7992a8',cx+sign*9,head,1.5,2.2);
  }
  path('#dce9ec8a',[cx-6,head-5,cx-4,head-7,cx+1,head-8],1.25);
  box('#0a1524',cx-8.5,visor-3,17,6,2.8);
  box('#4383ae',cx-7.5,visor-2,15,3.7,1.8);
  path('#b3f1ff',[cx-6,visor+1,cx-4,visor-1,cx,visor-1],1.35);
  box('#bdeaff',cx+4,visor-1,1.6,2);
  path('#172638',[cx+9,head,cx+10,head+5,cx+5,head+7],1.4);
  oval('#0d1728',cx+5,head+7,2,1.5);
}
// Cache only completely stationary poses. Keep the two rows separate
// so the car can occlude the far crew.
const waiting=new Map(),signals=new Map();
function mechanics(a,side,d,left,right){
  if((d.u>.79&&d.u<2.8)||d.u>13.93)return paintCrew(a,side,d,left,right);
  const y=side<0?260:440,key=d.num+side+d.rim+(d.u<.8?":ready":":away");
  if(!waiting.has(key)){
    waiting.set(key,a.layer(360,120,()=>{
      a.ctx().translate(-140,-y);
      paintCrew(a,side,d);
    }));
  }
  waiting.get(key)(140,y);
}
function paintCrew(a,side,d,left=0,right=640){
  const {path,oval}=a;
  for(const k of [-1,1]){
    if((k<0&&left>332)||(k>0&&right<308))continue;
    const p=crewPose(d,k,side);
    const {gunX,gunY,working,rackX,rackY,tyreX,tyreY}=p;
    worker(a,side,d.color,gunX,gunY,k*6,5,working);
    // A fixed-length angled driver puts its socket on the wheel nut.
    const angle=Math.PI/4+(1-working)*.86;
    const tipX=gunX-k*19*Math.SQRT2*Math.cos(angle),tipY=gunY-side*19*Math.SQRT2*Math.sin(angle);
    path('#111827',[gunX,gunY,tipX,tipY],6);
    path('#b3c1d3',[gunX,gunY,tipX,tipY],3);
    oval('#172134',tipX,tipY,4);
    worker(a,side,d.color,p.collectX,p.collectY+side*11,-k*2,9,p.follow,p.follow);
    worker(a,side,d.color,tyreX-k*5,tyreY+side*10,-k*3,10,d.crew,p.fitGrip);
    if(p.on===0)wheel(a,rackX,rackY,0,k*d.crew,widthFor(k),d.fresh);
    if(p.off===1){
      // Fit one complete roll to the 84-unit trip to the inner rack.
      const roll=k*d.crew+2*Math.PI*(p.oldRackX-p.hx-k*44)/84;
      wheel(a,p.oldRackX,rackY,0,roll,widthFor(k),d.rim);
    }
    // Keep both gloves on the outside shoulder of the tyre.
    for(const sign of [-1,1]){
      if(p.follow===1)oval('#0b1424',p.collectX+9*sign,p.collectY+side*11,4.6,4);
      if(p.on<1)oval('#0b1424',tyreX-k*5+sign*10,tyreY+side*10,4.4,4);
    }
  }
}
// Insert whole flying laps on the constant-speed straight. Retain the
// measured entry, service and merge curves, including all wheel contacts.
const lapTime=lap/(route(8).along-route(7).along);
let raceLength=0;
const stints=[3,7,4,6,8,5].map(extra=>{
  const start=raceLength;
  raceLength+=16+extra*lapTime;
  return {start,extra};
});
export const timeline=[];
for(const {start,extra} of stints){
  for(const [i,[period,at,event,x]] of cues.entries()){
    const team=teams[Math.floor(i/10)];
    const local=(at-team.delay+period)%period;
    const add=(dt,where)=>timeline.push([raceLength,(start+team.delay+dt)%raceLength,event,where,team]);
    add(local,x);
    if(i%10>=6)for(let j=1;j<=extra;j++)add(local+j*lapTime,x);
  }
}
export function field(t,team){
  const time=((t-team.delay)%raceLength+raceLength)%raceLength;
  const index=stints.findLastIndex(s=>s.start<=time);
  const {start,extra}=stints[index],age=time-start;
  const loops=Math.min(extra,Math.max(0,Math.ceil((age-11.5)/lapTime)));
  const u=age-loops*lapTime;
  const pose=route(u);
  const set=index%2, compounds=['#ffdb5d','#f24242'];
  return {...team,...pose,u,x:(320+team.q*640+pose.along)%lap,
    crew:ease((u-.8)/.19)-ease((u-2.35)/.39),
    jack:ease((u-.8)/.10)-ease((u-2.64)/.13),
    lift:ease((u-.9)/.13)-ease((u-2.41)/.23),
    rim:compounds[set],fresh:compounds[1-set]};
}
// Follow the actual car, including its braking and acceleration curves.
export function source(name,time,sourceX,owner){
  // Identify the scheduled event, not whichever car happens to be nearest.
  const index=cues.findIndex(([period,at,event,x])=>
    x===sourceX&&event===name&&((time-at)%period+period)%period<.121);
  if(!owner&&index<0)return;
  const team=owner??teams[Math.floor(index/(cues.length/teams.length))];
  const angleAt=dt=>(field(time+dt,team).x-320)*2*Math.PI/lap;
  return {angle:angleAt(0),angleAt};
}
let frameTime=-1,drivers;
export function live(a,q,t,left,right){
  a.ctx().translate(0,-framing);
  const {text,oval,glow}=a;
  // Supporters on either side leave the pit board and signal lights clear.
  for(const x of [110,182,436,518]){
    if(x<left-32||x>right+32)continue;
    const phase=t*(3.6+x%7*.14)+x;
    const y=241-x%11,tip=x+6*Math.sin(phase);
    a.path('#d4dee5',[x,y,tip,y-33],1.4);
    const team=teams[(x+q)%3];
    const edge=y-33+3*Math.sin(phase+1);
    a.path(team.color,[tip,y-33,tip+11,y-35,tip+24,edge,tip+22,edge+13,tip+8,y-22,tip,y-20]);
    a.path('#ffffff91',[tip,y-30,tip+11,y-32,tip+23,edge+3],1.6);
  }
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
  const visible=home&&right>126&&left<514;
  if(visible&&right>234&&left<406){
    const {u}=home,ready=u>=2.78&&u<4.8,stop=u>=.8&&u<2.8;
    const label=ready?'GO   ››':stop?(u-.8).toFixed(2)+' SEC':u<.8||u>=15?'BOX  BOX':'ON TRACK';
    text(ready?lime:stop?'#ffce79':'#fff',label,320,205,19);
    for(let i=0;i<4;i++){
      const [k,side]=corners[i],x=266+i*36;
      const locked=u>=2.19+(k+1)*.025+(side+1)*.017;
      const light=ready?lime:stop?(locked?lime:'#ffb543'):u<.8||u>=15?red:'#465263';
      if(!signals.has(light))signals.set(light,a.layer(30,30,()=>{
        oval('#111b2c',15,15,9);
        if(light===lime||light==='#ffb543')glow(light+'90',15,15,14);
        oval(light,15,15,6);
        if(light===lime)a.path('#15332a',[12,15,14,17,18,13],1.6);
      }));
      signals.get(light)(x-15,227);
    }
  }
  if(visible)mechanics(a,-1,home,left,right);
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
  if(visible)mechanics(a,1,home,left,right);
}

export const sky='#11263a',floor='#151c29',accent='#ffb09c',pad=0;
// Each box is one quarter-turn wide. Offset service windows keep the
// three cars separated both on the straight and at the merge.
export const teams=[
  {q:0,delay:0,num:'07',name:'APEX',color:'#fa422e'},
  {q:1,delay:14.8,num:'42',name:'NOVA',color:'#418ef0'},
  {q:3,delay:19.5,num:'81',name:'DUSK',color:'#0ec29c'}
];
const clamp=u=>Math.max(0,Math.min(1,u));
const ease=u=>clamp(u)**2*(3-2*clamp(u));
// Ground coordinates are longitudinal distance, lateral distance and height.
// The rear axle follows the lane. The front axle is one rigid wheelbase ahead.
const H=.56,V=Math.sqrt(1-H*H),half=68,track=32,pit=414,lap=2560,total=lap*2;
const rise=n=>{const f=clamp(n);return f*f*f*(10+f*(-15+6*f))};
const speedAt=x=>Math.sqrt(clamp(Math.min(x,total-x)/122))*(.42+.58*rise((Math.min(x,total-x)-260)/460));
function lane(p){
  const merge=rise((Math.abs(p+half)-213)/285);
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
export function tyrePose(k,side,off,on,bay=1){
  const x=k*half,y=H*side*track-radius*V;
  // Clear the axle first, then sweep the wheel sideways. Lower it
  // to the ground as it reaches the handler, not while still on the hub.
  const centre=(dir,f)=>{
    const across=ease((f-.2)/.8);
    return [x+dir*32*across,y+side*22*ease(f/.78)+6*across];
  };
  const [oldX,oldY]=centre(k*bay,off),[newX,newY]=centre(-k*bay,1-on);
  return {x,y,oldX,oldY,newX,newY};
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
        const h=tyrePose(k,side,off,on,d.bay);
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
        if(off<1)draw(h.oldX,h.oldY,d.bay*k*off,rim);
        if(on>0)draw(h.newX,h.newY,-d.bay*k*(1-on),fresh);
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
const stagger=(k,side)=>(k+1)*.025+(side+1)*.017;
export function exchange(u,k,side){
  // Four independent crews, working in parallel, with a small stagger.
  const lag=stagger(k,side);
  return {off:clamp((u-1.12-lag)/.45),on:clamp((u-1.59-lag)/.47)};
}
// Work in hub-local coordinates: x along the car, y out from the axle,
// z above the floor. Mirror the complete rig, not individual screen offsets.
const add=(p,v,s=1)=>p.map((x,i)=>x+s*v[i]);
const mix=(p,q,t)=>add(p,add(q,p,-1),t);
const unit=v=>v.map(x=>x/Math.hypot(...v));
function joint(a,b,upper,lower,pole){
  const v=add(b,a,-1),d=Math.hypot(...v),axis=unit(v);
  const along=(d*d+upper*upper-lower*lower)/(2*d);
  const dot=axis.reduce((n,x,i)=>n+x*pole[i],0);
  const bend=unit(add(pole,axis,-dot));
  return add(add(a,axis,along),bend,Math.sqrt(Math.max(0,upper**2-along**2)));
}
export function crewPose(d,k,side){
  const {u,lift,bay}=d,{off,on}=exchange(u,k,side);
  const hx=320+k*half,ground=pit+side*H*track,hy=ground-radius*V;
  const at=u-stagger(k,side);
  // Stand down only after release. Use elapsed stint time, NOT the
  // wrapping lap clock: passing traffic must not trigger another crouch.
  function stand(dir){
    const since=d.age-4.4,prior=d.remaining;
    const role=dir*k*side,delay=.6+.24*role+.1*k+.16*side;
    const relax=ease((since-delay)/1.3)*ease((prior-1.35+delay)/1.52);
    const shift=.5+.5*Math.cos(since*(.61+.06*role)+k*2+side+role*4);
    return relax*(.78+.22*shift);
  }
  function worker(dir,hip,angle,tilt,grip,lean){
    const gun=!dir,cos=Math.cos(angle),sin=Math.sin(angle);
    const project=([x,y,z])=>[hx+(dir||1)*x,ground+side*H*y-V*z];
    const across=gun?[1,0,0]:[sin,cos,0],forward=[-cos,sin,0];
    const spine=add([0,0,Math.cos(tilt)],forward,Math.sin(tilt));
    const chest=add(hip,spine,22);
    const head=add(chest,add([0,0,Math.cos(.67*tilt)],forward,Math.sin(.67*tilt)),9);
    const limbs=[-1,1].map(s=>{
      const socket=add(hip,gun?[1,0,0]:[0,1,0],s*5);
      const ankle=gun?[s*11,76+s*14,3]:[46+s*11,23+s*9,3];
      const knee=joint(socket,ankle,18,17,gun?[s*.46,-1,-.55]:s>0?[0,1,0]:[-1,-.6,0]);
      const shoulder=add(chest,across,8*s);
      const hand=add(grip,gun?[1,0,0]:[0,1,0],s*(gun?4:6));
      const elbow=joint(shoulder,hand,13,13.5,add([0,0,-1],across,s*.85));
      return {socket,knee,ankle,shoulder,elbow,hand};
    });
    const [x,y]=project(gun?[0,75,0]:[46,23,0]),[wx,wy]=project(grip);
    return {x,y,wx,wy,gun,lean,hip,chest,head,limbs,project,dir,forward};
  }
  const gun=ease((at-.763)/.227)-ease((at-1.02)/.24)
    +ease((at-1.91)/.24)-ease((at-2.27)/.27);
  const rest=stand(0);
  const tip=mix([0,49-6*rest,29+6*rest],[0,0,radius+6*lift/V],gun);
  const people=[worker(0,[0,75-8*gun,24-5*gun+6*rest],-Math.PI/2,.39+.59*gun-.23*rest,
    add(tip,[0,33,0]),gun)];
  for(const remove of [true,false]){
    const dir=(remove?1:-1)*k*bay;
    const active=remove?ease((at-.5)/.58)-ease((at-1.63)/.42):
      ease((at-1.08)/.45)-ease((at-2.09)/.48);
    const f=remove?off:1-on;
    const sweep=ease((f-.2)/.8),out=ease(f/.78);
    const tyre=[32*sweep,22*out/H,radius+6*lift*(1-sweep)/V];
    const relax=stand(dir);
    const grip=mix([30+7*relax,19+3*relax,33+5*relax],add(tyre,[10,0,10]),active);
    const hip=mix([48-2*relax,23,33+relax],[39+13*sweep,23,23+2*sweep],active);
    const angle=-.24+active*(-.17+1.05*out)+relax*.27*dir;
    people.push(worker(dir,hip,angle,.32+active*(.8-.29*sweep)-.23*relax,grip,active));
  }
  const tipY=gun===1?hy-6*lift:people[0].project(tip)[1];
  return {hx,hy,tipY,people,off,on};
}
export function shoulder(p){
  const [cx,cy]=p.project(p.chest);
  return {cx,cy};
}
function technician(a,side,color,p){
  const {oval,path}=a,{project:P,limbs,hip,chest,head,gun,dir,forward}=p;
  const line=(ink,w,a,b,c)=>{
    const [x,y]=P(a),[u,v]=P(b);
    path(ink,c?[x,y,u,v,...P(c)]:[x,y,u,v],w);
  };
  const stripe=(ink,w,a,b,t,u)=>line(ink,w,mix(a,b,t),mix(a,b,u));
  const order=side>0?limbs:[limbs[1],limbs[0]];
  for(const {ankle} of limbs)oval('#0a122766',...P([ankle[0],ankle[1],0]),9,3);
  for(const {socket,knee,ankle} of order){
    const toe=add(ankle,gun?[0,-5,-1]:[-5,0,-1]);
    line('#101626',8.8,socket,knee,ankle);
    line('#363f54',7,knee,ankle);
    line(color,7.5,socket,knee);
    oval('#1b2333',...P(knee),4.5,4);
    stripe(color,6.8,knee,ankle,.34,.66);
    line('#090f1b',6,ankle,toe);
    stripe('#788498',1.6,ankle,toe,.38,.57);
  }
  const arm=({shoulder,elbow,hand})=>{
    line('#111929',7.5,shoulder,elbow,hand);
    line(color,5.8,shoulder,elbow,hand);
    stripe('#fff2df',5.9,elbow,hand,.5,.64);
    line('#141d2c',6.4,mix(elbow,hand,.79),hand);
    oval('#354056',...P(hand),2.8,2.5);
  };
  if(!gun||side>0)arm(order[0]);
  if(gun&&side>0)arm(order[1]);
  const belt=mix(hip,chest,.22);
  line('#151d30',16,hip,chest);
  line(color,14,belt,chest);
  line(color,8,limbs[0].shoulder,limbs[1].shoulder);
  const [bx,by]=P(belt),[cx,cy]=P(chest),angle=Math.atan2(cy-by,cx-bx);
  const dxB=6*Math.sin(angle),dyB=6*Math.cos(angle);
  path('#fff0dc',[bx-dxB,by+dyB,bx+dxB,by-dyB],1.8);
  line('#0b1a313d',6,belt,chest);
  oval('#fff6ee',...P(mix(hip,chest,.68)),2.8,1.3);
  if(gun&&side<0)arm(order[0]);
  if(!gun||side<0)arm(order[1]);
  const [x,y]=P(head);
  oval('#0d1422',x,y,7.4,7.6);
  oval('#344158',x,y-1,6.5,6.4);
  const dx=(dir||1)*forward[0],dy=side*forward[1];
  path(gun?'#ffc24a':color,[x-4*dx,y-5-dy*2,x,y-6,x+5*dx,y-3+dy*3],2.6);
  if(dy>-.8){
    const vx=x+dx*3,vy=y+dy*3;
    oval('#071322',vx,vy,4+2*dy,3);
    path('#89c5e2',[vx-2,vy-1,vx+2,vy-1.5],1.2);
  }
}
const signals=new Map();
const waiting=new Map();
function mechanics(a,side,d,left=0,right=640){
  // During the long stand-down the fastest glove shifts under one
  // drawing unit per second. Refresh the two rows out of phase. Keep
  // both transitions, all service work and passing cars at full cadence.
  if(d.age<7||d.remaining<3.5)return paintCrew(a,side,d,left,right);
  const key=d.num+':'+side;
  const tick=Math.floor(d.age*6+(side>0?.5:0));
  let row=waiting.get(key);
  const y=side<0?252:356;
  if(!row||row.tick!==tick||row.rim!==d.rim){
    const tile=row?.tile??document.createElement('canvas');
    const draw=a.layer(320,150,()=>{
      a.ctx().translate(-160,-y);
      paintCrew(a,side,d,0,640);
    },2,tile);
    row={draw,tick,tile,rim:d.rim};
    waiting.set(key,row);
  }
  row.draw(160,y);
}
function paintCrew(a,side,d,left,right){
  const {path,oval}=a;
  for(const k of [-1,1]){
    if((k<0&&left>332)||(k>0&&right<308))continue;
    const {hx,hy,tipY,people,off,on}=crewPose(d,k,side);
    const rack=(dir,rim)=>{
      const x=hx+dir*32,y=hy+side*22;
      oval('#101c3066',x,y+12,15,4);
      wheel(a,x,y,0,dir,widthFor(k),rim);
    };
    const racks=()=>{
      if(!on)rack(-k*d.bay,d.fresh);
      if(off===1)rack(k*d.bay,d.rim);
    };
    if(side<0)racks();
    const gun=people[0];
    path('#121a2e',[hx,gun.wy,hx,tipY],6);
    path('#9baec2',[hx,gun.wy,hx,tipY],3);
    oval('#152031',hx,tipY,4);
    if(side<0)technician(a,side,d.color,gun);
    for(const p of people.slice(1))technician(a,side,d.color,p);
    if(side>0){
      racks();
      technician(a,side,d.color,gun);
    }
  }
}
// Insert whole flying laps on the constant-speed straight. Retain the
// measured entry, service and merge curves, including all wheel contacts.
const lapTime=lap/(route(9).along-route(8).along);
const serviceScale=1.8,extraTime=2*(serviceScale-1),period=16+extraTime;
const realTime=u=>u+extraTime*clamp((u-.8)/2);
// Resolve the centre crossing on the revised pit entry and exit curves.
function crossing(sector){
  let lo=2.8,hi=16;
  for(let i=0;i<24;i++){
    const mid=(lo+hi)/2;
    if(route(mid).along<sector*640)lo=mid;else hi=mid;
  }
  return hi;
}
export const cues=teams.flatMap(({q,delay})=>{
  const events=[[.15,'brake'],[1,'air'],[2.15,'air'],[2.8,'launch']];
  for(let i=2;i<=7;i++)events.push([crossing(i)-.55,'pass',i]);
  return events.map(([at,sound,sector=0])=>
    [period,(delay+realTime(at))%period,sound,320+640*((q+sector)%4)]);
});
let raceLength=0,raceLaps=0;
const stints=[3,7,4,6,8,5].map(extra=>{
  const start=raceLength,completed=raceLaps;
  raceLength+=period+extra*lapTime;
  raceLaps+=extra+2;
  return {start,extra,completed};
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
// The timing line is the centre of sector 2, not the pit stall.
// Undo both the flying-lap wrap and the distance reset during service.
function finishIndex(t,team,index,loops,pose,u){
  const round=Math.floor((t-team.delay)/raceLength);
  const along=pose.along-(u<2.8?total:0);
  return round*raceLaps+stints[index].completed+loops+
    Math.floor((along+(team.q-2)*640)/lap);
}
const grid=[];
export function field(t,team){
  const time=((t-team.delay)%raceLength+raceLength)%raceLength;
  const index=stints.findLastIndex(s=>s.start<=time);
  const {start,extra}=stints[index],age=time-start;
  const trackTime=age-extraTime*clamp((age-.8)/(2*serviceScale));
  const loops=Math.min(extra,Math.max(0,Math.ceil((trackTime-11.8)/lapTime)));
  const u=trackTime-loops*lapTime;
  const pose=route(u);
  const set=index%2, compounds=['#ffdb5d','#f24242'];
  const crossing=finishIndex(t,team,index,loops,pose,u);
  const laps=crossing-(grid[team.q]??0);
  return {...team,...pose,u,age,laps,remaining:period+extra*lapTime-age,bay:index%2?-1:1,x:(320+team.q*640+pose.along)%lap,
    lift:ease((u-.99)/.12)-ease((u-2.36)/.15),
    rim:compounds[set],fresh:compounds[1-set]};
}
for(const team of teams)grid[team.q]=field(0,team).laps;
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
  if(frameTime!==t){
    drivers=teams.map(team=>field(t,team)).sort((a,b)=>a.y-b.y);
    frameTime=t;
  }
  // Supporters on either side leave the pit board and signal lights clear.
  for(const x of [110,182,436,518]){
    if(x<left-32||x>right+32)continue;
    const team=teams[(x+q)%3];
    const car=drivers.find(d=>d.num===team.num);
    const offset=car.x-q*640-x;
    const distance=Math.abs(offset-lap*Math.round(offset/lap));
    // A small flutter in the breeze; lift and wave as their own car passes.
    const cheer=ease((490-distance)/375);
    const phase=t*(3.6+x%7*.14)+x;
    const y=249-x%11-8*cheer,tip=x+6*cheer*Math.sin(phase);
    a.path('#d4dee5',[x,y,tip,y-33],1.4);
    const edge=y-33+(1+2*cheer)*Math.sin(phase+1);
    a.path(team.color,[tip,y-33,tip+11,y-35,tip+24,edge,tip+22,edge+13,tip+8,y-22,tip,y-20]);
    a.path('#ffffff91',[tip,y-30,tip+11,y-32,tip+23,edge+3],1.6);
  }
  function draw(d){
    const local=d.x-q*640;
    for(const px of [local,local-2560,local+2560]){
      if(px<Math.max(0,left)-126||px>Math.min(640,right)+126)continue;
      car(a,px,d);
    }
  }
  for(const d of drivers)if(d.y<325)draw(d);
  if(q===2&&left<572&&right>121){
    // Telemetry from the same wrapped positions used for the race and
    // pass-by sound. Each row follows one car; centre mark = finish line.
    a.box('#0c1a29',124,455,445,94,8);
    text('#b5cadd','TRACK POSITION     /     LIVE',301,469,12);
    text('#ffe3a1','圈數',536,469,12);
    for(let i=0;i<teams.length;i++){
      const team=teams[i],car=drivers.find(d=>d.num===team.num),y=489+21*i;
      const x=191+302*((car.x-320+lap)%lap)/lap;
      text('#f2fbff',String(car.laps),536,y,14);
      text(team.color,team.num,156,y,14);
      a.box('#3b5366',191,y-1,302,2);
      for(let k=0;k<=4;k++)a.box(k===2?'#ffe3a1':'#758597',190+75.5*k,y-5,2,10);
      oval('#0c1a29',x,y,7);oval(team.color,x,y,5);
      if(Math.abs(x-342)<12)glow(team.color+'94',342,y,18);
    }
  }
  const home=drivers.find(d=>d.q===q);
  const visible=home&&right>126&&left<514;
  if(visible&&right>234&&left<406){
    const {u}=home,ready=u>=2.8&&u<4.8,stop=u>=.8&&u<2.8;
    const label=ready?'GO   ››':stop?(realTime(u)-.8).toFixed(2)+' SEC':u<.8||u>=15?'BOX  BOX':home.remaining<6?'IN LAP':'LAP  '+(home.laps+1);
    text(ready?lime:stop?'#ffce79':'#fff',label,320,205,19);
    for(let i=0;i<4;i++){
      const [k,side]=corners[i],x=266+i*36;
      const locked=u>=2.27+stagger(k,side);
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
  // Recessed lift pads stay in the floor; only the piston moves.
  if(visible){
    for(const k of [-1,1]){
      const x=320+k*92;
      a.box('#1c2936',x-10,pit-6,20,12,2);
      a.box('#73869b',x-6,pit-4-6*home.lift,12,8+6*home.lift,2);
      a.box('#ffbc42',x-7,pit-4-6*home.lift,14,3);
    }
  }
  for(const d of drivers)if(d.y>=325)draw(d);
  if(visible)mechanics(a,1,home,left,right);
}

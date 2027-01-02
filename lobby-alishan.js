export const sky='#354378',floor='#112a34',accent='#ffda89',pad=2;
// One timetable for the engine, wheels, vapour, passengers and sound.
// A through service keeps its entry speed across the station boundary.
const stops=[11,0,7,3,0,15],runs=[33,38,36,30,34,39],rampTime=6;
let period=0;
const services=stops.map((hold,i)=>{
  const start=period,run=runs[i];
  const entry=hold?0:76,exit=stops[(i+1)%stops.length]?0:76;
  const cruise=(2560-rampTime*(entry+exit)/2)/(run-rampTime);
  period+=hold+run;
  return {start,hold,run,entry,exit,cruise};
});
export function trainAt(t){
  const cycle=Math.floor(t/period),clock=t-cycle*period;
  const i=Math.max(0,services.findLastIndex(s=>s.start<=clock));
  const {start,hold,run,entry,exit,cruise}=services[i],elapsed=clock-start;
  const dt=Math.max(0,elapsed-hold),a=Math.max(0,rampTime-dt),b=Math.max(0,rampTime+dt-run);
  const distance=cruise*dt+(entry-cruise)*(rampTime*rampTime-a*a)/(2*rampTime)
    +(exit-cruise)*b*b/(2*rampTime);
  const speed=cruise+(entry-cruise)*a/rampTime+(exit-cruise)*b/rampTime;
  return {x:606+2560*(cycle*services.length+i)+distance,speed,i,elapsed,hold};
}
// The passenger car is 202 units behind the engine. Its vestibule, the
// fold-out steps and the passenger path share one doorway at the stop.
const vestibule=606-202-77;
const smooth=v=>{const f=Math.max(0,Math.min(1,v));return f*f*(3-2*f)};
const closeBefore=2.65;
function threshold(n){
  if(n<=7)return [213+16*n,409-17*smooth(n/7)];
  if(n<=10)return [325+(n-7)*2/3,392-15*(n-7)];
  return [327-19*(n-10),347];
}
export function platformAt({hold,elapsed,i}){
  if(hold<7||elapsed>=hold)return {open:0};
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
  const n=12*(exit?1-travel:travel),step=Math.round(n);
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
  return {open,guest:{x,y,k,n,feet,dir,turn,exit,id:exit?i===2?1:2:0,
    swing:-sin(PI*n),bob:sin(PI*phase)**2}};
}
function passenger(a,g,t){
  const {at,box,path,oval,ctx}=a;
  const {x,y,k,n,feet,swing,bob,turn,exit,id}=g;
  const shirt=['#4c899c','#c97143','#9a5368'][id],skin=['#f5bd85','#d79162','#e4a879'][id];
  const c=ctx();
  c.save();
  if(n>10){c.beginPath();c.rect(vestibule-15,276,30,82);c.clip()}
  const facing=g.dir*(1-turn)*(n>10?-1:1);
  if(n<7.5)oval('#2814226b',x,y,25*k,4*k);
  at(x,y,k,()=>{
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
for(const {start,hold,run,entry,exit,cruise} of services){
  if(hold)cues.push([period,start+hold-1.65,'whistle']);
  if(hold>=7)for(const at of [.29,hold-closeBefore])cues.push([period,start+at,'car-door']);
  // Invert the two constant-acceleration ramps from their nearest ends.
  const ramp=(v,x)=>2*x/(v+Math.sqrt(v*v+2*(cruise-v)*x/rampTime));
  const first=rampTime*(entry+cruise)/2,last=rampTime*(exit+cruise)/2;
  for(let x=20;x<2560;x+=40){
    const dt=x<first?ramp(entry,x):x>2560-last?run-ramp(exit,2560-x):
      rampTime+(x-first)/cruise;
    cues.push([period,start+hold+dt,'rail']);
  }
}
export function source(name,t){
  if(name==='car-door')return {angle:(vestibule-320)*PI/1280};
  const angleAt=dt=>(head(t+dt)-320-(name==='rail'?298:0))*PI/1280;
  return {angle:angleAt(0),angleAt,rate:trainAt(t).speed*PI/1280};
}
const {sin,cos,PI}=Math;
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
export function back(a,q){
  if(!q)horizon=new Path2D();
  const {box,grad,oval,rand,path,glow}=a;
  box(grad(0,332,sky,'#b67d94','#fc9c7b','#ffdb8d','#f4bb97'),0,0,640,332);
  box('#3c5360',0,332,640,348);
  for(let i=0;i<72;i++)oval('#fff0df40',54+rand()*532,80+rand()*112,rand()*54,rand()*3);
  for(let i=0;i<50;i++)oval('#fffcd4b0',rand()*640,rand()*106,rand()*1.4);
  if(!q){
    // Keep the lit cab and cars on small tiles; only the wheel pins rotate.
    vehicles=[0,1,2,3].map(car=>a.layer(256,140,()=>{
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
    text('#fff2da','DL  28',-30,-41,12);
    oval('#fff4c0',95,-56,6);glow('#ffdd79b0',99,-56,44);
  }else{
    box('#3a2831',-100,-97,200,11,5);
    for(let i=0;i<6;i++){
      const u=-89+i*30;
      if(car===1&&i===0)continue;
      const n=i+6*car;
      box('#451d2a',u-1,-80,25,36,3);
      box(grad(-79,34,'#db8958','#ffe899','#f2a964'),u,-79,23,34,3);
      if(n%4){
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
// The track is behind the platform. Paint the camera and the far
// arm first, then occlude them with the spectator's back and daypack.
function onPlatform(a,x,y,k,shirt,pack,skin,turn,lean,arm,ponytail=false,lookDown=0){
  const {at,path,box,oval,ctx}=a;
  at(x,y,k,()=>{
    oval('#20162363',0,0,27,5);
    for(const side of [-1,1]){
      const shoe=side*11+3;
      path('#28263a',[side*8,-61,shoe-3,-28,shoe,-6],13);
      path('#524552',[side*8-3,-52,shoe-6,-26,shoe-3,-8],2);
      path('#e4d8be',[shoe-5,-4,shoe+6,-4],7);
    }
    at(0,-54,1,()=>{
      ctx().transform(1,0,-lean/46,1,0,0);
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
  const train=trainAt(t),{x:position,i:service,elapsed,hold}=train;
  const stop=platformAt(train);
  // A closed line through the forest. Slow near the platform, accelerate out.
  const lead=position%2560;
  for(let j=3;j>=0;j--){
    const x=lead-j*202-q*640;
    for(const v of [x,x+2560,x-2560])if(v>=Math.max(0,left)-148&&v<=Math.min(640,right)+(j?106:232)){
      // Keep trailing steam until even the oldest puff clears this panel:
      // 48 behind the cab + 1/.65 s at <97 units/s + 12 drift + 20 radius.
      const axleY=railY-wheelRadius;
      vehicles[j](v-106,axleY-4-122);
      if(j===1){
        doorway(a,v-77,stop.open);
        // A passenger in the fifth window spots the platform wave, then
        // returns it after the train starts, not on a through service.
        const age=elapsed-hold;
        if(hold&&service!==2&&age>.42&&age<2.96){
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
      const roll=(position-606)/wheelRadius;
      for(const k of axles)oval('#c7bbac',v+k+4*cos(roll+k),axleY+4*sin(roll+k),1.35);
      if(!j)for(let k=0;k<7;k++){
        const p=(t*.65+k/7)%1;
        oval('rgba(246,225,208,'+(.32*(1-p))+')',v-48-(position-head(t-p/.65))-12*p,251-p*55,5+15*p,5+10*p);
      }
    }
  }
  if(q===0||q===2){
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
      const sendOff=elapsed-hold;
      const wave=hold&&service!==2?smooth(sendOff/.55)-smooth((sendOff-1.82)/.56):0;
      const angle=.17+wave*(2.45+.14*sin(t*5.6));
      // A glance and a delayed response only during the gap between trains.
      const wait=sendOff-[15,18,17,22,15,19][service];
      const glance=dt=>wait<dt||wait>dt+3.8?0:sin(PI*(wait-dt)/3.8)**2;
      const gaze=follow*Math.tanh((distance-348)/214)-.94*glance(0);
      onPlatform(a,543,433,.89,'#eda63c','#76463b','#bd734d',gaze,gaze*3+wave*1.5+.82*sin(t*1.43),skin=>{
        const wx=16+37*sin(angle),wy=-100+37*cos(angle);
        a.reach(16,-100,wx,wy,20,'#eda63c',skin,1);
        at(wx,wy,1,()=>{
          a.ctx().rotate(-angle+wave*.34*sin(t*5.6-.44));
          for(const k of [-1,0,1])path(skin,[k*3,2,k*3.8,9-Math.abs(k)],2.7);
          path(skin,[3,0,8,5],3.6);
        });
        a.forward(-16,-100,-22,-64,20,'#eda63c',skin);
      });
      const peer=follow*Math.tanh((distance-273)/150)+.92*glance(.68);
      onPlatform(a,491,435,.79,'#2f8c9e','#b67135','#edaa7d',peer,peer*4-2+.84*sin(t*1.65+.4),skin=>{
        for(const side of [-1,1])a.forward(side*16,-100,side*20,-62,20,'#2f8c9e',skin);
      },true);
    }else{
      const taking=[true,false,true,false,false,true][service];
      const focus=taking?ramp(-94,118)-ramp(444,105):0;
      const review=taking?ramp(468,112)-ramp(784,117):0;
      const pan=focus*Math.tanh((distance-154)/215);
      const shutter=taking?Math.max(0,1-Math.abs(distance-130)/11):0;
      const hx=441+10*focus+1.5*pan+9*review,hy=354-43*focus-18*review;
      onPlatform(a,428,435,1.04,'#aa4960','#435969','#f9bc93',.55+follow*Math.tanh((distance-154)/215)*.36,1.6*pan+.7*sin(t*1.39),skin=>{
        const cx=(hx-428)/1.04,cy=(hy-435)/1.04;
        for(const side of [-1,1]){
          a.forward(side*16,-100,cx+side*10,cy+2,23,'#aa4960',skin);
        }
        box('#231e32',cx-13,cy-10,27,17,3);
        if(taking){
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

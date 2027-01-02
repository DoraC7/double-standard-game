// Signal Zero — a rooftop relay in a city compiled from light.
export const sky='#010907',floor='#020b0b',accent='#61ffb1',pad=0;
const trains=[0,21,56,72,110,139], probes=[0,17,43,81,104,132,149];
const pulses=[3,16,23,45,67,80,101,115];
const transfers=[.18,5.1,10,16,20.3,31,43,47,54,60,75,89];
export const cues=[...transfers.map(at=>[97,at,'data',1600]),
  ...pulses.map(at=>[131,at,'rift',2240]),
  ...probes.flatMap(at=>[[173,at+1.18,'probe',320],[173,at+4,'rift',320]]),
  ...trains.map(at=>[179,at+1,'metro',960])];
const {cos,sin,PI}=Math, tau=PI*2;
// The four cars occupy x=-31..691 on the strip. Pan the midpoint
// of the visible section instead of sending a drone across the window.
const probeX=age=>-133+(age-1.18)/2.85*906;
const trainX=age=>(age-1)*398-725;
// A burst travels across the seven racks, then the room goes quiet.
export function packet(t){
  const clock=t%97,i=transfers.findLastIndex(at=>at<=clock);
  if(i<0)return null;
  const age=clock-transfers[i];
  return age<3.6?{age,reverse:i%2===1}:null;
}
// Each rack checks the data after its scan. Send the receipt back to
// the originating rack only after the far end has the full message.
export function receipt(burst,i){
  const hop=burst.reverse?6-i:i;
  const done=burst.age>=.66+.115*hop;
  const echo=burst.age-(1.45+.15*(6-hop));
  return {done,lit:done?smooth(echo/.12)*smooth((3.45-burst.age)/.61):0};
}
export function source(name,t){
  if(name==='data'){
    const burst=packet(t);
    if(!burst)return;
    const direction=burst.reverse?-1:1;
    // Delay of one rack per 115 ms, with the centre rack straight behind.
    const rackAngle=i=>PI+direction*(i-3)*PI/16;
    return {angle:PI,rackAngle};
  }
  if(name==='probe'){
    const age=t%173-probes.findLast(at=>t%173>=at);
    const angleAt=dt=>(probeX(age+dt)-320)*PI/1280;
    return {angle:angleAt(0),angleAt};
  }
  if(name!=='metro')return;
  const age=t%179-trains.findLast(at=>t%179>=at);
  const angleAt=dt=>{
    const x=trainX(age+dt);
    const clip=v=>Math.max(0,Math.min(640,v));
    return (320+(clip(x-31)+clip(x+691))/2)*PI/1280;
  };
  return {angle:angleAt(0),angleAt};
}
const smooth=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
let dial,carriages,halo;
const pane=[], streams=[[],[]];
const symbols='0123456789アイカキケサシタテナヌネハヒフホムメヨリワヲ月日人雨光電零';
function makeRain({rand}){
  const rain=[];
  for(let n=0;n<24;n++){
    const h=140+Math.floor(rand()*14)*14;
    const strip=document.createElement('canvas');
    strip.width=24;strip.height=h+14;
    rain.push(strip);
    {

      const c=strip.getContext('2d');
      c.font='bold 14px monospace';c.textAlign='center';
      c.fillStyle='#43ff9333';c.fillRect(5,h-14,14,14);
      for(let i=0;i<h;i+=14){
        c.fillStyle=i===0?'#f3fff7':i<42?'#83ffc2':'#24fb77';
        c.globalAlpha=(1-i/h)**1.6*(i<42?1:.45+rand()*.55);
        c.fillText(symbols[Math.floor(rand()*symbols.length)],12,h-i-2);
      }
      c.globalAlpha=1;
    }
  }
  // Pre-scale the narrow sprites once. Avoid resampling full-screen layers.
  for(const strip of rain){
    for(const scale of [.38,.66,1.12]){
      const tile=document.createElement('canvas');
      tile.width=Math.round(24*scale);tile.height=Math.round(strip.height*scale);
      tile.getContext('2d').drawImage(strip,0,0,tile.width,tile.height);
      streams[+(scale>1)].push({tile,x:Math.floor(rand()*(640-tile.width)),
        start:rand()*980,speed:scale*(80+rand()*94)});
    }
  }
}
function skyline({box,path,oval,glow,rand,grad}){
  box(grad(0,390,sky,'#042922','#438d76','#081e20'),0,0,640,390);
  glow('#56ffbb47',320,260,230);
  for(let row=0;row<3;row++){
    for(let x=0;x<640;){
      const w=16+Math.floor(rand()*44)+row*9;
      const y=75+row*52+rand()*130-65*Math.abs(x-320)/320;
      box(['#133d38','#082625','#041414'][row],x,y,w,394-y);
      box('#04151899',x,y,w*.28,394-y);
      box('#0b2221',x+6,y-7,w*.46,7);
      if(rand()<.42){
        box('#021611',x+9,y-39,1,39);
        oval('#ff764c',x+9,y-39,1.2);
        glow('#ff512473',x+9,y-39,7);
      }
      if(rand()<.3)box('#59efb4aa',x+w-4,y+2,1.6,rand()*116);
      for(let j=y+4;j<381;j+=6)
        for(let k=x+4;k<x+w-4;k+=6)
          if(rand()<.36)box(rand()<.06?'#ffdca9ab':rand()<.35?'#90ffce91':'#64ddad42',k,j,3,2);
      x+=w+rand()*6;
    }
  }
  for(let y=345;y<375;y+=17)box('#01120f',0,y,640,4);
  for(let i=0;i<14;i++)box('#051717',i*48,345,4,40);
  box(grad(376,304,'#143530','#082020',floor,floor),0,376,640,304);
  for(let i=-12;i<=12;i++)path('#478f795c',[320+i*18,376,320+i*147,665],1);
  for(let i=1;i<11;i++)box('#000c0ccc',0,376+2.9*i*i,640,2);
  for(let i=0;i<830;i++){
    const x=rand()*640,y=377+rand()**2*216;
    box(rand()<.5?'#489f862e':'#000b0d63',x,y,rand()*16,rand()*1.4);
  }
  for(const k of [-1,1]){
    const x=320+k*162;
    path('#57f6b19e',[x,382,320+k*317,480],2);
    for(let i=0;i<9;i++)box('#b3ffdf',x+k*16*i,382+10*i,4,2);
  }
}
function relay({box,path,glow,text,grad,at}){
  for(const k of [-1,1])at(320,0,1,()=>{
    path('#020908',[69,387,80,320,80,206,54,180,54,154,75,154,105,190,105,387]);
    path('#50967f',[74,385,84,320,84,202,57,177],2);
    path('#3cff9c',[74,162,96,193,96,293],2.5);
    for(let i=0;i<13;i++)box('#286955',89,313+i*5,11,2);
    glow('#28ff9770',94,206,37);
    box('#050c0b',60,378,59,12);
    box('#7efbbf',66,382,34,2);
  },k<0);
  box('#031411',260,154,120,22);
  text('#a5ffd5','S I G N A L  /  0 0',320,165,10);
  box(grad(378,154,'#4fffa23f','#04ffb200'),255,378,130,154);
}
function server({box,rand,text,glow,grad}){
  for(let i=0;i<7;i++){
    const x=44+i*80;
    box('#010808',x,145,77,237);
    box('#286958',x,145,77,2);
    for(let j=0;j<14;j++){
      const y=174+j*14;
      box(grad(y,11,'#16493e','#061813'),x+4,y,69,11);
      for(let k=0;k<9;k++)box('#000a08',x+8+k*5,y+2,3,7);
      box(rand()<.1?'#ff915c':'#74ffa4',x+60,y+4,6,2);
    }
    text('#7abfa4','N / 0'+i,x+38,159,11);
    glow('#36ffa32b',x+58,332,65);
  }
}
function antenna({box,oval,path,glow,text,at}){
  for(let i=-2;i<=2;i++)at(320+126*i,380,1-Math.abs(i)*.26,()=>{
    for(let k of [-1,1]){
      path('#042121',[k*38,0,k*7,-228],8);
      for(let h=0;h<7;h++)path('#0b302c',[k*(38-4*h),-32*h,-k*(34-4*h),-32*h-32],4);
      box('#82cfb1',k*17,-241,3,64);
    }
    box('#091313',-2,-308,4,290);
    oval('#ff9473',0,-308,3);glow('#ff69329a',0,-308,18);
    oval('#061514',0,-159,48,22,-.55);
    oval('#418c76',0,-164,47,18,-.55);
    oval('#143c31',0,-166,39,12,-.55);
    path('#7ad2ab',[0,-166,-26,-202],3);
    box('#010f0c',-51,-36,102,36);
    text('#85ffc3','RX  /  0'+(i+3),0,-20,13);
  });
}
export function back(a,q){
  const {ctx,box,path,text,glow,layer,rand}=a,c=ctx();
  c.save();c.beginPath();c.rect(0,0,640,680);c.clip();
  if(!q){
    makeRain(a);
    halo=layer(232,232,()=>glow('#2bff9b64',116,116,115));
    dial=layer(164,164,()=>{
      for(let i=0;i<56;i++){
        const b=i*tau/56, r=i%7?74:80;
        path(i%7?'#4be494':'#fffedd',[82+71*cos(b),82+71*sin(b),82+r*cos(b),82+r*sin(b)],2);
      }
    });
    carriages=layer(800,118,()=>train(a));
  }
  skyline(a);
  pane[q]=layer(640,400,()=>{
    if(!q)relay(a);
    if(q===1){
      for(const y of [183,188,318,328])box('#051110',0,y,640,5);
      for(const k of [-1,1])a.at(k<0?640:0,0,1,()=>{
        box('#020c0a',0,175,59,160);
        path('#0f342d',[0,161,55,161,85,195,85,340,54,355,0,355]);
        box('#051615',0,199,75,128);
        box('#49edab',73,201,2,121);
        for(let y=216;y<310;y+=9)box('#225046',0,y,51,3);
        box('#ffa85a',66,189,8,4);
      },k<0);
      for(const x of [58,566]){
        box('#061817',x,121,14,257);box('#47bd91',x,122,2,248);
        path('#071917',[x,284,x+58,321],6);
      }
      box('#041511',209,141,222,39);text('#71ffbc','環 線    /    LOOP   01',320,160,17);
    }
    if(q===2)server(a);
    if(q===3)antenna(a);
  });
  // Reflections break along the roof seams rather than repeating the skyline.
  if(!q)for(let j=0;j<60;j++){
    const y=393+j*1.7,drift=8*sin(1.9*j);
    for(const sign of [-1,1]){
      const x=320+sign*(91+j*.68)+drift;
      box(j%4?'#00ee974d':'#9affd559',x,y,4+9*cos(j*.91)**2,1);
    }
    if(j%3)box('#98ffd543',301+drift,y,19+12*cos(j),1);
  }
  // Horizontal broken highlights on the wet roof.
  for(let i=0;i<260;i++){
    const x=320+(rand()-rand())*150;
    box('#72ffbf39',x,384+rand()**2*128,rand()*20,1);
  }
  c.restore();
}
function gate({at,ctx,path,box,glow,oval},t,power){
  const c=ctx();
  at(320,274,1,()=>{
    halo(-116,-116);
    for(const k of [-1,1]){
      c.save();c.translate(k*power*19,0);
      c.strokeStyle='#7dffc8';c.lineWidth=2;
      c.beginPath();c.arc(0,0,64,k<0?1.66:-1.48,k<0?4.62:1.48);c.stroke();c.restore();
    }
    at(0,0,1+power*.2,()=>{c.rotate(t*.29);dial(-82,-82)});
    // Nested wire cubes, projected with depth-dependent scale.
    const points=[];
    c.beginPath();
    for(let i=0;i<16;i++){
      const r=i<8?24+12*power:11;
      const u=(i&1?r:-r),v=(i&2?r:-r),w=(i&4?r:-r);
      const b=(i<8?1:-1)*t*.84, x=u*cos(b)-w*sin(b), z=w*cos(b)+u*sin(b);
      const f=158/(158+z*.84-v*.54);
      points.push([x*f,(v*.84+z*.54)*f]);
      for(const mask of [1,2,4])if(i&mask){
        c.moveTo(...points[i]);c.lineTo(...points[i-mask]);
      }
    }
    c.strokeStyle='#ceffe6';c.lineWidth=1.35;c.stroke();
    c.beginPath();
    for(let i=0;i<8;i++){
      c.moveTo(...points[i]);c.lineTo(...points[i+8]);
    }
    c.strokeStyle='#85ffc792';c.stroke();
    oval('#effff4',0,0,2+power*3);glow('#79ffbcdd',0,0,21+power*17);
    oval('#57ffa358',0,112,52+power*21,6);
    oval('#d8fff4',0,112,23,1.4);
  });
  if(power){
    c.globalAlpha=power;
    for(let i=0;i<46;i++){
      const b=i*2.4+t*.65, r=power*(58+(i*17)%111);
      const x=320+r*cos(b),y=274+r*.72*sin(b);
      box(i%3?'#81ffa9':'#ffffff',x,y,1.6,3+(i%5));
    }
    for(let i=0;i<17;i++){
      const w=8+5*sin(i*7+t*6)+i;
      box('#6effbd80',320-w/2+sin(t*4+i)*6,393+i*3,w,1.3);
    }
    box('#aaffce3b',318,122,4,260);
    glow('#63ffad73',320,383,80*power);c.globalAlpha=1;
  }
}
function train({at,box,grad,glow,oval}){
  const x=600;
  for(let i=0;i<4;i++)at(x-i*181,96,1,()=>{
    box(grad(-68,66,'#65b49d','#0d4238','#091514'),-88,-68,179,64,10);
    for(let j=0;j<7;j++){
      box('#061712',-80+j*23,-61,20,32,3);
      box('#a0ffc6',-79+j*23,-60,18,6);
      oval('#367464',-70+j*23,-42,5,7);
      box('#367464',-76+j*23,-37,12,8,4);
    }
    box('#afffd6',-88,-20,178,3);
    if(i===0){oval('#fffada',86,-16,5);glow('#fff6b89e',86,-16,37)}
    if(i===3)box('#ff4642',-88,-21,6,6);
    for(const j of [-59,59])oval('#030908',j,-1,10);
  });
}
function drone({at,glow,path,box,oval,grad},p){
  if(p<0||p>1)return;
  const x=-133+p*906,y=213-29*sin(p*tau)+1.3*sin(p*31);
  at(x,y,.82,()=>{
    const aim=87*sin(p*10),h=(397-y)/.82;
    path(grad(0,h,'#ff63425a','#ff5e3811'),[0,4,aim-50,h,aim+50,h]);
    oval('#ff714456',aim,h,49,6);
    for(const k of [-1,1]){
      path('#030b0c',[k*10,1,k*45,-12,k*58,-12],7);
      oval('#0a1d18',k*52,-13,25,7);
      oval('#59b79a',k*52,-16,24,4);
      oval('#000',k*52,-16,18,3);
      const blade=17*cos(p*87+k*.51);
      box('#87ffda',k*52-blade,-17,2*blade,1);
      oval('#91ffd766',k*52,-16,19,1.65);
    }
    oval('#030a09',0,0,27,17);
    path('#5c9e88',[-25,-5,-15,-15,14,-15,26,-5],2);
    oval('#801e16',0,4,11);oval('#fff5de',0,4,5);
    glow('#ff3e20fd',0,4,27);
  });
}
export function live(a,q,t,left,right){
  const {ctx,at,box,oval,glow}=a,c=ctx();
  const age=t%173,index=probes.findLastIndex(at=>age>=at),u=age-probes[index];
  const train=t%179-trains.findLast(at=>t%179>=at);
  const power=smooth((u-3.7)/.66)*smooth((7.4-u)/1.2);
  // Integrate a slow interval instead of multiplying time by speed (no jump).
  // Equal integrated delay with quarter-second ramps on entry and exit.
  const ramp=x=>x<=0?0:x<.25?2*x*x:x-.125;
  const clock=t-1.8*(Math.floor(t/173)*probes.length+index)-.9*(ramp(u-3.875)-ramp(u-5.875));
  for(const near of [false,true]){
    for(const s of streams[+near]){
      if(s.x+s.tile.width<left||s.x>right)continue;
      const y=(s.start+clock*s.speed+q*241)%980-429,head=y+s.tile.height;
      if(head<0||head>497)continue;
      c.globalAlpha=(near?.76:.66)*smooth((497-head)/117);
      c.drawImage(s.tile,s.x,y);
    }
    c.globalAlpha=1;
    if(!near){
      if(q===1&&train<5.56)carriages(trainX(train),213);
      pane[q](0,0);
      if(!q&&left<500&&right>140)gate(a,t,power);
      if(q===2&&left<600&&right>40){
        const burst=packet(t);
        if(burst){
          for(let i=0;i<7;i++){
            const local=burst.age-(burst.reverse?6-i:i)*.115;
            const x=48+i*80;
            const {done,lit}=receipt(burst,i);
            if(done){
              c.globalAlpha=smooth((3.45-burst.age)/.61);
              box('#16282a',x+12,296,42,25);
              box('#ffd172',x+18,307,30,3);
              if(lit){
                c.globalAlpha=lit;
                box('#074135',x+12,296,42,25);
                // A stepped LED check, drawn with the same pixels as the scan.
                for(let k=-3;k<=6;k++)box('#92ffd4',x+30+2*k,314-2*Math.abs(k),3,3);
              }
              c.globalAlpha=1;
              continue;
            }
            if(local<0)continue;
            const y=175+local*280;
            c.globalAlpha=smooth(local/.095)*smooth((.66-local)/.16);
            box('#6aff9e',x,y,67,2);
            glow('#51ff9b88',x+47,y,35);
            for(let j=0;j<3;j++)box('#d3ffe2',x+51,178+14*((i+3*j+Math.floor(local*10))%14),6,2);
          }
          // The reflected light on the floor outlasts the passing pulse.
          c.globalAlpha=smooth(burst.age/.3)*Math.exp(-3.8*Math.max(0,burst.age-1.32));
          glow('#51ff9b5c',320,386,114);
          c.globalAlpha=1;
        }
      }
      if(q===3){
        const age=t%131;
        const r=(age-(pulses.findLast(at=>at<=age)??-16))*43;
        if(r>=387)continue;
        c.globalAlpha=1-r/387;
        for(let k=0;k<3;k++){
          c.beginPath();c.arc(320,72,r+k*7,0,tau);c.strokeStyle='#8dffcc';c.stroke();
        }
        c.globalAlpha=1;
      }
    }
  }
  if(!q){
    // The ripple races away from the opening gate, along the roof plane.
    const ripple=(u-3.7)/1.92;
    if(ripple>0&&ripple<1){
      c.save();c.globalAlpha=sin(ripple*PI)*(1-ripple);
      for(let j=0;j<2;j++){
        const r=33+220*ripple+j*12;
        c.beginPath();c.ellipse(320,392,r,r*.187,0,0,tau);
        c.strokeStyle=j?'#60ffb0':'#e0fff0';c.lineWidth=j?2.4:1.2;c.stroke();
      }
      c.restore();
    }
    const progress=(u-1.18)/2.85, dx=probeX(u);
    if(dx+120>left&&dx-120<right)drone(a,progress);
  }
  for(let i=0;i<10;i++){
    const phase=(t*.89+i*.347)%1;

    const x=(i*213+q*43)%640,y=397+i*12;
    if(x+19<left||x-19>right)continue;
    c.globalAlpha=smooth(phase/.09)*(1-phase)*.55;
    c.beginPath();c.ellipse(x,y,2+phase*16,phase*3,0,0,tau);
    c.strokeStyle='#68ffbb';c.lineWidth=.85;c.stroke();
  }
  c.globalAlpha=1;
}

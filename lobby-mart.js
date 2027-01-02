export const sky='#142538',floor='#294452',accent='#b7ffcd',pad=156;
// Let the whole order cross into the next sector, behind its endcap.
export const rightOverlap=[0,pad,pad,0];
// Schedule once per page, never during drawing: both sides of a panel join,
// the sound cues and a paused camera all see the same visit.
const pick=n=>Math.floor(Math.random()*n);
const mix=(a,b,p)=>a+(b-a)*p;
const guests=['#df916b','#758bda','#b4749e','#4ca4a3'];
const coats=['#9467ac','#d9735b','#3e94ac','#8d9858'];
const jackets=['#548faf','#aa596c','#b58950','#528077'];
const skins=['#edaa7d','#ffca92','#bd734d','#f9bc93'];
function schedule(count,make){
  let period=0;
  const slots=Array.from({length:count},(_,i)=>{
    const slot={...make(i),index:i,start:period};
    period+=slot.duration;
    return slot;
  });
  return {period,slots};
}
// One pickup and one browser among every four or five customers.
// Deliberately keep the opening trip legible from the default camera.
const firstGuest=pick(4);
const visits=schedule(18,i=>{
  const rider=[2,6,11,15].includes(i),browse=[1,5,8,13,17].includes(i);
  const wait=.55+Math.random()*(browse?5:2.4),pace=.93+Math.random()*.19;
  const depart=browse?16.3:20.4;
  const extra=rider?1.9:1.6;
  const tender=rider||browse?0:2.58+.12*(i%4);
  const end=rider?17.7:depart+4.85+wait+extra+tender;
  return {rider,browse,id:(i+firstGuest)%4,slot:pick(3),wait,pace,depart,extra,tender,
    entry:rider?3.55:3.7,exitDoor:extra+(rider?10.05:depart-1.5+wait+tender),
    duration:end*pace+1.5+Math.random()*5};
});
const traffic=schedule(9,()=>({color:pick(4),speed:135+pick(85),duration:7+Math.random()*6}));
const choices=schedule(9,i=>{
  const share=i%3!==1,pace=.97+Math.random()*.16;
  return {slot:i%2,share,buy:![2,5,7].includes(i),pace,id:[1,2,0,3,1,2,0,2,3][i],pal:[3,0,2,1,3,0,1,0,2][i],
    duration:(share?21:16)*pace+6+Math.random()*14};
});
const orders=schedule(11,i=>({id:(i+2)%4,hurry:pick(3)===0,pace:.92+Math.random()*.17,duration:16+Math.random()*13+([1,4,9].includes(i)?18:0)}));
const meals=schedule(13,i=>({id:(i+3)%4,second:pick(2),pace:.93+Math.random()*.2,duration:16+Math.random()*14+([2,7,10].includes(i)?21:0)}));
function current(plan,t){
  const time=t%plan.period;
  const slot=plan.slots.findLast(s=>s.start<=time);
  return {...slot,u:(time-slot.start)/(slot.pace||1)};
}
// Scan the can first. Pause the walking clock while that hand is free to
// fetch a card, tap the reader, stow the card and re-grip the purchase.
const setDown=17.16,tapAt=.51;
export const cues=[[2,.05,'rain']];
for(const v of visits.slots){
  const cue=(at,name)=>cues.push([visits.period,v.start+at*v.pace,name]);
  cue(v.entry,'door');
  cue(v.exitDoor,'door');
  if(!v.browse)cue(v.extra+(v.rider?5.05:16.8+v.wait),'scan');
  if(v.tender)cue(v.extra+v.wait+setDown+tapAt*v.tender,'tap');
}
for(const o of orders.slots)cues.push([orders.period,o.start+6.5*o.pace,'ding']);

const {sin,cos,PI}=Math;
// The coffee counter is one panel to the right of the till.
export function source(name){
  const x={scan:581,tap:467,ding:640+383,door:320}[name];
  if(x!==undefined)return {angle:(x-320)*PI/1280};
}
const goods=['#ff7433','#a3da63','#fad757','#f54e5a','#69c8da','#894f86'];
// Front cans in the third row of the last cooler. The shelf, the
// customer's hand and the till all resolve the same slot.
const drinks=[{color:goods[5],price:35},{color:goods[2],price:25},{color:goods[5],price:35}];
export function back(a,q){
  const {box,grad,glow,oval,path,text,rand}=a;
  box(grad(0,680,sky,'#9faeb3','#d5decb','#648486',floor),0,0,640,680);
  box('#435662',0,26,640,5);
  box('#96aab4',0,30,640,1);
  for(let i=0;i<4;i++){
    path('#b0cfcd',[i*160+80,31,i*160+80,92],2);
    box('#fffde8',i*160+12,92,136,9,3);glow('#fcffbd4d',i*160+80,90,82);
  }
  a.floorJoints('#314a6044',2,12,369,680);
  for(let i=0;i<10;i++)box('#18324942',0,380+i*i*3,640,2);
  if(!q){
    box(grad(165,212,'#101a36','#294765','#49758e'),0,160,640,217);
    for(let i=0;i<14;i++){
      const x=i*47,h=rand()*63+56;
      box('#152540',x,304-h,46,h);
      for(let j=0;j<12;j++)if(rand()>.33)box(rand()>.5?'#e69766':'#84b7c9',x+j%3*13,311-h+Math.floor(j/3)*12,7,6);
    }
    for(let i=0;i<5;i++){
      const x=48+129*i;
      box(goods[i],x,267,90,16);box('#162032',x,284,89,25);
      box('#102939',x,190,4,121);oval('#ffdd9c',x,193,9,4);glow('#ffb84d90',x,193,46);
      for(let j=0;j<32;j++)box('#ffcc6e66',x-20+rand()*28,314+rand()*57,rand()*19,1);
    }
    text('#fff','熱　炒',225,275,13);text('#fff','租　車',480,275,13);
    box('#13253c',0,319,640,4);
  }else{
    box('#253854',0,170,640,197);
    for(let i=0;i<5;i++){
      if(q>=2&&i===0)continue;
      if(q===3&&i===2){
        // The back aisle bends behind the solid right-hand cooler.
        box(grad(172,171,'#2f534c','#b4bc9d','#87928c'),255,170,133,181);
        box('#f6e6b4',267,210,108,99);
        for(let row=0;row<3;row++){
          for(let k=0;k<9;k++)box(goods[(k+row)%6],270+11*k,214+29*row,9,23,2);
          box('#ece3cc',266,237+29*row,108,4);
        }
        box('#126355',267,181,109,24,3);text('#fff5db','生活用品  →',321,193,13);
        path('#a6b2a5',[257,309,388,309,388,370,257,370]);
        for(const x of [262,301,343,380])path('#566e6b88',[x,309,x+6,370],1);
        box('#dde7da',382,171,5,160);
        continue;
      }
      // Coffee and hot-food aisles are open dry shelves; the last bay
      // keeps the glass and the three cans the shopper actually lifts.
      const pantry=q===2,beans=q===1;
      box(beans?'#be956e':pantry?'#dec9a9':'#bbdfe3',13+i*125,173,116,185,4);
      box(beans?'#453238':pantry?'#694a37':'#27475b',18+i*125,178,106,174);
      for(let j=0;j<4;j++){
        const y=214+j*43;
        if(beans||pantry){
          for(let k=0;k<4;k++){
            const x=21+i*125+k*25,col=goods[(2*i+j+(k>>1))%6];
            if(beans){
              const paper=['#f2ce91','#b87346','#86513f','#eedab5'][(j+i+(k>>1))%4];
              path(paper,[x,y,x+2,y-23,x,y-32,x+21,y-32,x+19,y-22,x+22,y]);
              box('#60392d',x,y-30,21,2);box(col,x+2,y-23,17,16,2);
              oval('#472c25',x+10,y-15,4,6,.52);
              path('#e9cb8e',[x+12,y-19,x+9,y-17,x+10,y-13,x+8,y-11],1);
            }else{
              path(col,[x,y-27,x+22,y-27,x+19,y,x+4,y]);
              oval('#f5e7c2',x+11,y-27,12,3);
              box('#ffdc7b',x+4,y-19,14,11,2);
              for(let j=0;j<3;j++)path('#8a4836',[x+6,y-17+j*3,x+10,y-16+j*3,x+15,y-17+j*3],1);
            }
          }
        }else for(let k=0;k<6;k++){
          const x=22+i*125+k*17,col=goods[(i+j+k*3)%6];
          const kind=(j+i+q)%3,h=[25,34,20][kind];
          box('#15334c',x+2,y-h,14,h,3);
          // The front row of selectable cans belongs to the live layer.
          if(q===3&&j===2&&((i===3&&k>=2&&k<=4)||(i===1&&k>=1&&k<=2))){
            box('#1a3645',x,y-h,14,h,3);
            continue;
          }
          box(col,x,y-h,14,h,kind===1?1:4);
          if(kind===0)box('#e4e9dc',x+4,y-h-5,7,6,1);
          else if(kind===1)path('#fff0ce',[x,y-h,x+4,y-h-5,x+12,y-h-5,x+14,y-h]);
          else oval('#e5edeb',x+7,y-h,7,2);
          box('#fffdd6',x+1,y-h+6,12,8);box(col,x+4,y-h+8,6,3);
          box('#ffffff56',x+2,y-h+2,2,h-4);
        }
        box('#efeed6',16+i*125,y,110,5);
        if(q===3&&j===2&&i===3){
          for(let k=0;k<6;k++){
            const x=29+i*125+k*17;
            const price=drinks[k-2]?.price??25+5*((i+j+(k>>1))%4);
            box('#ffd678',x-7,y,14,7);
            text('#341834',String(price),x,y+4,6);
          }
        }else for(let k=0;k<3;k++){
          box('#ffd678',20+i*125+k*34,y,18,7);
          text('#341834',String(25+5*((i+j+k)%4)),29+i*125+k*34,y+4,6);
        }
      }
      if(!beans&&!pantry)path('#e3ffff2a',[20+i*125,180,76+i*125,180,21+i*125,341]);
    }
  }
  if(q>=2){
    // Recessed seating aisle. Its floor continues through the gap, not
    // behind a transparent cut in the refrigerator doors.
    box(grad(172,162,'#533f37','#efc789','#ad7d57'),0,173,82,162);
    for(let x=0;x<74;x+=8)box('#5c38263d',x,205,1,107);
    box('#ffe5ac',12,212,40,4,2);glow('#ffdb8a77',32,216,42);
    box('#365a53',0,177,65,24,2);
    text('#fff2ca','座位區',32,190,13);
    box('#975b35',1,273,57,7);
    for(const x of [6,46])box('#71432e',x,280,5,36);
    for(const x of [15,34]){
      box('#325458',x,286,15,5,2);box('#34494b',x+6,290,3,26);
    }
    path('#c6bbaa',[0,316,83,316,80,370,0,370]);
    for(let i=0;i<4;i++)box('#513e3638',0,319+i*i*4,76,1);
    path('#64574855',[6,316,3,369],1);
    path('#64574855',[41,316,62,369],1);
  }
  box('#137f72',0,114,640,12);box('#f5eed8',0,126,640,36);box('#ff813b',0,162,640,7);
  text('#154c52',['日夜便利店    24 H','現 煮 咖 啡','關 東 煮','冷 藏 飲 品'][q],320,144,23);
}
const smooth=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
// Both directions use the same bend into the passage. By the time the
// order changes, even the trailing heel and the leading bowl are behind stock.
export function counterWalk(origin,progress){
  const x=mix(origin,742,progress);
  const depth=smooth((x-557)/165);
  return {x,floor:422-75*depth,size:1-.22*depth};
}
// Plant each shoe in aisle coordinates. Walk the same path backwards
// on approach; scaling the body must not drag the planted shoe uphill.
export function counterFoot(walk,stride,k){
  const distance=stride+Math.max(0,walk.x-545);
  const phase=(distance/56+(k<0?.5:0)+.25)%1;
  // The first half-step starts (and ends on arrival) with both soles down.
  // A periodic gait alone would freeze the trailing foot at peak lift.
  const swing=k<0&&distance<14?distance/14:Math.max(0,2*phase-1);
  const mark=walk.x-stride+(k<0&&distance<14?28*smooth(swing):
    distance+14-56*phase+56*smooth(swing));
  const station=mark-.5*Math.max(0,mark-545);
  const step=counterWalk(station,0);
  return {x:(walk.x-station+k*9*step.size)/walk.size,
    y:(step.floor-walk.floor)/walk.size-8*Math.sin(Math.PI*swing)**2};
}
function onRoute(a,walk,paint){
  const c=a.ctx();
  c.save();
  c.translate(walk.x,walk.floor);c.scale(walk.size,walk.size);c.translate(-walk.x,-422);
  paint();c.restore();
}
function endcap(a,q){
  const {box,oval,path,text}=a;
  oval('#0e26354f',102,371,48,4);
  box('#193345',60,173,81,198,2);
  box('#b2c8c6',60,173,6,192);
  box('#e6eadc',66,174,73,184);
  box('#186958',68,177,69,20);
  text('#fff5de',q===2?'人氣零食':'冰涼飲品',103,187,12);
  for(let row=0;row<4;row++){
    const y=199+row*39;
    box('#2b4654',68,y,69,33);
    for(let j=0;j<4;j++){
      const x=71+16*j,col=goods[(row*2+(j>>1)+q)%6];
      if(q===3){
        box('#f2ddad',x+4,y+4,6,6,1);box(col,x,y+9,13,23,3);
      }else{
        path(col,[x,y+6,x+13,y+6,x+12,y+24,x+13,y+32,x,y+32,x+1,y+15]);
        box('#ffffff73',x,y+7,13,2);
      }
      box('#fff2ce',x+1,y+15,11,9,2);box(col,x+3,y+18,7,3);
    }
    box('#ffb948',73,y+33,17,5);box('#ffb948',105,y+33,17,5);
  }
}
// Fit whole jobs between orders. Finish and put everything back before the
// next sale, even on a short shift. No timers or mutations while drawing.
const jobs={
  till:[['till',553],['wipe',521],['list',562]],
  coffee:[['wipe',345],['list',354],['rinse',299]],
  oden:[['stir',162],['list',247],['stir',239]]
};
function duty(place,slot,start,end=slot.duration/slot.pace){
  const span=end-start;
  if(span<5.8||slot.u<=start||slot.u>=end)return null;
  const count=Math.max(1,Math.floor(span/7.6)),length=span/count;
  const i=Math.floor((slot.u-start)/length);
  const duration=Math.min(length-.32,8.3);
  const phase=(slot.u-start-i*length-(length-duration)/2)/duration;
  if(phase<=0||phase>=1)return null;
  const [kind,target]=jobs[place][(slot.index+i)%3];
  const ramp=(s,d)=>smooth((phase-s)/d);
  const walk=travel(phase/.25)-travel((phase-.75)/.25);
  const use=ramp(.218,.14)-ramp(.634,.14),u=ramp(.35,.29);
  const pulse=sin(PI*u)**2;
  return {place,kind,target,phase,walk,use,u,pulse};
}
export function workAt(t,q){
  if(q===1){
    const order=current(orders,t);
    return {order,job:duty('coffee',order,9.65)};
  }
  if(q===2){
    const order=current(meals,t+3.1);
    return {order,job:duty('oden',order,13.4)};
  }
  const till=visit(t);
  const scan=till.extra+till.wait+16.8;
  const register=till.rider?duty('till',till,12.35):till.browse?duty('till',till,0):
    till.u<scan?duty('till',till,0,scan-2):duty('till',till,scan+4.3);
  return {order:till,job:register};
}
// The arm and its tool follow the same socket. The back of the counter
// hides the hand fetching and stowing the cloth, checklist or ladle.
function workingHand(a,job,clerk,sy,side,shirt,skin){
  const {place,kind,target,use,u,pulse}=job;
  const {box,oval,path,at,ctx,fingers}=a;
  const sx=clerk+side*16;
  let x=target+side*22,y=sy+13;
  if(kind==='wipe'){
    x=target-16+(place==='till'?10:21)*sin(3*PI*u-.5*PI);
    y=(place==='till'?350:310)+.85*sin(PI*u*3);
  }else if(kind==='rinse'){
    x=263;y=273+2*pulse;
  }else if(kind==='till'){
    x=564+5*u;y=336-6*pulse;
  }else if(kind==='stir'){
    x=target+17+8*sin(3*PI*u);y=298+6*sin(PI*u);
  }else{
    x+=6*pulse;y=sy+4-8*pulse;
  }
  const ledge=place==='oden'?309:place==='till'?358:317;
  const lower=place==='till'?3*(smooth(job.phase/.17)-smooth((job.phase-.82)/.18)):0;
  const restX=place==='coffee'?5:place==='till'?-4:0;
  const restY=place==='coffee'?39:43;
  const wx=mix(sx+restX,x,use),wy=mix(sy+restY+lower,y,use);
  const c=ctx();
  c.save();
  c.beginPath();c.rect(clerk-78,214,156,ledge-214);c.clip();
  // Rest the elbow on the ledge as the wrist comes forward. Never clip
  // out the elbow while leaving a disembodied hand on the worktop.
  const [ex,ey]=a.elbow(sx,sy,wx,wy,24,side*.32);
  const support=place==='till'?0:use;
  a.sleeveTo(sx,sy,ex,mix(ey,Math.min(ey,ledge-5),support),wx,wy,shirt,skin);
  oval(skin,wx,wy,4.6,5);
  c.restore();
  if(!use&&place!=='till')return;
  if(kind==='stir'){
    const tx=target+23+13*sin(3*PI*u),ty=324+4*cos(3*PI*u);
    // Lower the ladle from behind the well; the tip stays in this pan.
    const depth=smooth((use-.65)/.35);
    if(depth>0){
      const py=309+(ty-309)*depth;
      oval('#e7ae62',tx,py,10,3);
      oval('#713d2a',tx,py,7,2);
      path('#c5cfd1',[wx,wy,tx,py],3);
      oval('#dde9e6',tx,py,6,2);
      for(let j=0;j<3;j++)oval('#ffdda7',tx-9+j*8,py-4-4*sin(5*PI*u+j)**2,1.4);
    }
  }
  c.save();c.beginPath();c.rect(clerk-78,214,156,ledge-211);c.clip();
  if(kind==='list'&&use)at(wx,wy,1,()=>{
    c.scale(side,1);c.rotate(.14-.3*pulse);
    if(use<.45)c.translate(0,30*(1-smooth(use/.45)));
    box('#193d50',-3,-24,25,33,2);box('#fff4d9',-1,-22,21,28,1);
    box('#8a7363',4,-25,12,5,1);
    for(let j=0;j<4;j++){
      box('#71a099',3,-16+j*5,3,3);box('#c69b79',8,-16+j*5,9-j,2);
    }
  });
  if(kind==='wipe'&&use){
    box('#d6e9fa',wx-13,wy+1,26,6,3);box('#76b5d0',wx-11,wy+4,21,2);
  }
  if(kind==='till'||kind==='rinse')path(skin,[wx,wy,wx-2,wy-5],3.8);
  fingers(wx,wy,0,skin,side);
  c.restore();
}
function coffee(a,t,{u,id,hurry},job){
  const {box,path,oval,text,person,forward,fingers,at,grad,ctx}=a;
  const step=(start,d)=>smooth((u-start)/d);
  const nod=(start,d)=>Math.sin(Math.PI*step(start,d));
  const fill=step(1.16,2.65),pour=step(1.12,.16)-step(3.72,.16);
  const push=step(4.55,1.8),accept=step(6.55,.63),lift=step(7.23,.65);
  const shirt=coats[id],skin=skins[id];
  const sip=hurry?0:step(8.22,.66)-step(9.36,.6),exit=travel((u-10.56)/3.48);
  const arrive=travel((u-.91)/3.48);
  const walk=counterWalk(435,1-arrive+exit),stride=walk.x-435;
  const guest=435+stride,bob=2.2*Math.sin(stride/28*Math.PI)**2;
  const clerk=job?mix(273,job.target,job.walk):273+83*(push-step(7.49,2.03));
  const fetch=step(.12,.78),release=step(6.38,.49);
  // The cup is below the counter at the cycle boundary. It rests on
  // the shelf throughout the change of grip, then follows the guest.
  const turn=step(hurry?9.61:10.04,hurry?.98:.7);
  const x=244+139*push+26*lift+4*sip+54*turn+stride*lift;
  const y=335-29*fetch-5*Math.sin(Math.PI*push)+21*lift-19*sip-bob*lift+12*turn;
  const tilt=.39*sip;
  const barX=x-10,barY=y+1;
  const ax=mix(262,(1-release)*barX+release*(clerk-11),step(0,.44));
  const ay=mix(343,(1-release)*barY+release*343+5*Math.sin(Math.PI*release),step(0,.44));
  const gx=guest-16+32*turn,gy=322-bob;
  const handX=(guest-21)*(1-accept)+(x+10*Math.cos(tilt)-18*turn)*accept;
  const handY=(364-bob)*(1-accept)+(y+10*Math.sin(tilt))*accept-6*Math.sin(Math.PI*accept);
  const task=job?.walk??0,rinse=job?.kind==='rinse'&&job.pulse>.03;
  person(clerk,404,1,'#178775',2,t,{clerk:true,free:-1,look:1.7*push-.7-1.7*step(7.13,.59)+task*.47,
    down:1.75*(1-push+step(7.1,.67))-.76*task,lean:0,nod:job?.pulse??0});
  box(grad(316,96,'#d8c7a7','#927456','#493735'),75,316,325,96,4);
  for(let i=0;i<19;i++)box('#422b293d',86+17*i,328,3,80);
  box('#2c3839',66,317,342,9,3);box('#eee5ce',66,317,342,3);
  box('#13695a',132,344,214,42,5);text('#fff4c1','現磨拿鐵   $ 45',239,365,18);
  box('#273946',110,211,149,106,5);box('#0e1d28',193,254,67,60);
  box('#b5c5c8',111,242,157,14,3);box('#0c2230',133,219,107,19,3);
  text('#9affdb',rinse?'RINSE':u<1?'READY':u<4?'BREW':u<7.25?'PICK UP':'READY',185,229,12);
  for(let i=0;i<9;i++)box('#647681',122+i*6,269,3,26,1);
  for(const x of [149,172,195])oval(x===172&&pour?'#f8b739':'#a7d7cb',x,248,4,4);
  box('#6b777a',236,255,16,12,2);box('#bbcacf',220,314,48,3);
  if(pour>0)path('#ae693e',[244,267,244+Math.sin(t*22)*.5,267+31*pour],3);
  box('#405264',258,263,10,13,2);oval(rinse?'#9affce':'#a6bcba',263,269,3);
  if(rinse){
    const water=smooth((job.pulse-.03)/.17);
    path('#bcefff',[244,267,244+sin(36*t),267+45*water],2.8);
    if(water===1)for(let i=0;i<4;i++)oval('#d4f6ff',234+6*i,312-5*sin(t*16+i)**2,1.4);
  }
  const c=ctx();
  if(job)workingHand(a,job,clerk,304,-1,'#178775','#bd734d');
  else{
    c.save();c.beginPath();c.rect(105,170,460,147);c.clip();
    const shoulder=304+.63*Math.sin(t*1.58+5.2+.3*Math.sin(t*.57));
    const [ex,ey]=a.elbow(clerk-16,shoulder,ax,ay,23,-.45);
    a.sleeveTo(clerk-16,shoulder,ex,Math.min(ey,312),ax,ay,'#178775','#bd734d');
    oval('#bd734d',ax,ay,4.6,5);
    c.restore();
  }
  // The customer's near hand meets the opposite side of the sleeve.
  onRoute(a,walk,()=>{
    person(guest,422-bob,1,shirt,id,t,{free:1,look:.91-.32*sip,yaw:.88,lean:0,down:1.52*(arrive-lift)+.56*sip,nod:hurry?.52*nod(7.42,.44):0,
      walk:stride+Math.max(0,walk.x-545),foot:k=>counterFoot(walk,stride,k),bob,pace:smooth(stride/14)*smooth((307-stride)/14),direction:-1,turn,squint:.72*sip+.95*Math.sin(Math.PI*turn)},true);
    forward(gx,gy+.63*Math.sin(t*(1.32+.13*id)+2.6*id+.3*Math.sin(t*.57)),handX,handY,23,shirt,skin,1.5);
    if(accept<1)at(handX,handY,1,()=>{
      c.rotate(1.32*accept);
      for(let i=-1;i<=1;i++)path(skin,[i*2.5,1,i*2.5-1,(8-Math.abs(i))*(1-accept)],2.6);
      path(skin,[3,-1,6,3],2.6);
    });
  });
  // The cup stays at the machine while the customer approaches.
  const cup=()=>{
    c.save();
    if(u<4){c.beginPath();c.rect(145,188,154,129);c.clip()}
    at(x,y,1,()=>{
      c.rotate(tilt);
      path('#fff7df',[-12,-11,12,-11,9,11,-9,11]);
      box('#147962',-11,-5,22,12,1);oval('#ffd381',0,0,3.6,4.5,.45);
      oval('#fdf8dd',0,-11,13,3.7);
      oval(fill>.03?'#a25b32':'#bfb4a1',0,-11,10.5,2.5);
      if(fill>.8)oval('#f8d9a1',0,-11,8,1.6);
    });
    if(ay<322){
      c.save();c.beginPath();c.rect(105,170,460,147);c.clip();
      fingers(ax,ay,.12,'#bd734d');c.restore();
    }
    c.restore();
    if(accept>.82)fingers(handX,handY,tilt,skin,-1);
    if(fill>.2&&sip<.2)for(let i=0;i<3;i++){
      const f=(t*.88+i/3)%1;
      c.save();c.globalAlpha=(1-f)*fill*(1-Math.min(1,sip*5));
      path('#fff8ed99',[x-6+6*i,y-14-f*20,x-4+6*i,y-20-f*20,x-6+6*i,y-25-f*20],1.4);
      c.restore();
    }
  };
  if(lift)onRoute(a,walk,cup);else cup();
}
// Linear walking speed with short acceleration and braking ramps.
function travel(v){
  const p=Math.max(0,Math.min(1,v)),a=.12;
  if(p<a)return p*p/(2*a*(1-a));
  if(p>1-a)return 1-(1-p)**2/(2*a*(1-a));
  return (p-a/2)/(1-a);
}
// Street, threshold and aisle are a single walk. Ease only at the stops;
// keep some forward velocity at the door while changing depth.
function through(p,entering,street=false){
  const t=Math.min(1,Math.max(0,p));
  const r=entering?t:1-t;
  // No stop offscreen. Indoors, brake over the last step only.
  const ramp=r<.18?r*r/.36:r-.09;
  const d=street?r+.4*r**4*(1-r):ramp/.91+.5*r**6*(1-r);
  return entering?d:1-d;
}
function route(v,p){
  const {rider,browse,depart,shelf}=v;
  const stop=shelf+49;
  let x,y;
  if(rider){
    const street=through(p/2.8,true,true),inward=through((p-2.8)/1.65,false);
    const leave=through((p-9.45)/1.65,true),out=through((p-11.1)/2.8,false,true);
    x=-60+380*street+105.6*(inward-leave)-380*out;
    y=329+47*(street-out)+44*(inward-leave);
  }else{
    const street=through(p/3.25,true,true),inward=through((p-3.25)/4.85,false);
    const out=through((p-depart)/3.6,false,true);
    const back=browse?through((p-10.9)/5.4,true):travel((p-10.9)/5.45);
    const leave=browse?0:through((p-18.3)/2.1,true);
    x=710-390*street+(stop-320)*inward+((browse?320:438)-stop)*back-118*leave+(browse?390:-394)*out;
    y=337+39*(street-out)+42*(smooth((p-3.25)/1.6)-smooth((p-depart+1.65)/1.65));
  }
  return {x,y,scale:rider?.58+.48*(y-329)/91:.65+.35*(y-337)/81};
}
export function visit(t){
  const info=current(visits,t),{u,wait,rider,slot,browse,depart,extra}=info;
  const entry=rider?2.8:3.25,exit=rider?11.1:depart;
  // Extra pavement time accounts for the shorter projected stride outside.
  const atDoor=entry+extra,atExit=exit+extra+(rider?0:wait+info.tender);
  const normal=u<atDoor?u*entry/atDoor:u-extra;
  const shopping=normal-Math.min(wait,Math.max(0,normal-10));
  const register=shopping-setDown;
  const phase=u>atExit?exit+(u-atExit)*(rider?2.8/4.7:3.6/4.85):
    rider?normal:shopping-Math.min(info.tender,Math.max(0,register));
  const since=at=>(t%visits.period-(info.start+at*info.pace))/info.pace;
  const gate=(at,until)=>smooth(since(at)/.64)-smooth(since(until)/.73);
  const open=gate(info.entry,atDoor+1.02)+gate(info.exitDoor,atExit+1.32);
  const scan=rider?phase-5.05:browse?-100:shopping-16.8;
  const shelf=438+17*slot-640;
  const pos=route({...info,shelf},phase);
  return {...info,phase,open,scan,register,shelf,...pos,outside:phase<entry||phase>exit};
}

// Sample each sole at its stance point in world coordinates, not relative
// to the moving hips. On the return trip the swing still runs heel to toe.
export function gait(v){
  const {rider,browse,phase:p,x,y,scale:s}=v;
  // [start, door, end, steps to door, remaining steps]
  const [start,door,end,before,after]=rider?
    (p<8?[0,2.8,4.45,12,4]:[9.45,11.1,13.9,4,12]):
    p<10.7?[0,3.25,8.1,12,12]:
    browse?[10.9,16.3,19.9,13,12]:
    p<18?[10.9,16.35,16.35,14,0]:[18.3,20.4,24,5,12];
  const count=before+after;
  const n=Math.max(0,Math.min(count,p<=door||!after?
    (p-start)*before/(door-start):before+(p-door)*after/(end-door)));
  const i=Math.min(count-1,Math.floor(n)),f=n-i;
  const anchor=j=>{
    let at=j+.5;
    if(j<=0)at=start===0?.5:0;
    if(j>=count-1)at=start===0||!after?count:count-.5;
    const pos=route(v,at<=before?mix(start,door,at/before):mix(door,end,(at-before)/after));
    const standing=at===0||at===count;
    return {...pos,width:standing?9:2};
  };
  const pace=smooth(n/1.55)*smooth((count-n)/1.55);
  const feet=[-1,1].map(k=>{
    const free=(i%2?-1:1)===k;
    const a=anchor(free?i-1:i),b=free?anchor(i+1):a;
    // Lift before advancing; settle vertically after reaching the mark.
    const step=free?smooth((f-.02)/.96):0;
    const lift=free?sin(PI*f):0;
    const size=mix(a.scale,b.scale,step);
    const offset=point=>k*point.scale*point.width;
    const wx=mix(a.x+offset(a),b.x+offset(b),step);
    const wy=mix(a.y,b.y,step)+k*size*1.7;
    return {k,wx,wy,lift,step,dx:(wx-x)/s,dy:(wy-y)/s-lift*10,size:size/s};
  });
  const swing=cos(PI*n)*pace;
  // Transfer weight onto the lead leg; sink slightly on the step down.
  const drop=Math.max(0,...feet.map(f=>f.dy-3))* .46;
  return {feet,swing,pace,bob:pace*(1.6*cos(2*PI*n)+.8+drop)};
}
function legs(a,m,side,coat){
  const {oval,path,ctx,at}=a;
  oval('#18223449',0,0,30,4.6);
  for(const {k,dx,dy,lift,step,size} of m.feet){
    const hip=k*(9-6*m.pace),top=-57+m.bob;
    const roll=side*lift*(.9-1.32*step);
    const ankle=dy-7*size;
    const knee=(hip+dx)*.5+side*(2.5+lift*11+Math.max(0,m.bob));
    const ky=(top+ankle)*.5-2*lift;
    const shade=k<0?'#222738':'#333b54';
    if(lift<.8)oval('rgba(21,29,46,'+(.27*(1-lift))+')',dx,dy+10*lift,11,2.1);
    path(shade,[hip,top,knee,ky],14);
    path(shade,[knee,ky,dx,ankle],11.5);
    path('#66769665',[hip+3,top,knee+3,ky-2],1.8);
    at(dx,dy,size,()=>{
      ctx().rotate(roll);
      const toe=side*5,sole=coat?'#8796a6':'#fffbee';
      path(coat?'#20293d':'#d8c4ae',[-6,-7,6,-7,toe+8,-3,toe-8,-3],5);
      path(sole,[toe-8,-1,toe+8,-1],2.1);
      path(sole,[toe-1,-6,toe+3,-5],1.4);
    });
  }
}
function can(a,x,y,color,angle=0){
  a.at(x,y,1,()=>{
    a.ctx().rotate(angle);
    a.box(color,-7,-10,14,20,3);a.oval('#e3e6dd',0,-10,7,2);
    a.box('#fff8ce',-6,-4,12,8);a.box(color,-3,-2,6,3);
    a.box('#ffffff67',-5,-8,1.6,16);
  });
}
// Project the collar, zip and shoulders into a three-quarter view. The
// shoulder above the advancing foot falls behind the other shoulder.
function posture(m,side){
  const width=19-5*m.pace;
  const lean=side*(1+4*m.pace);
  const shoulder=side*(13-18*m.pace+3*m.swing)+9*(1-side*side);
  return {width,lean,shoulder};
}
function checkout(v){
  if(!v.tender||v.register<-.36||v.phase>=17.67)return null;
  const u=v.register/v.tender;
  const go=(start,end)=>smooth((u-start)/(end-start));
  const place=smooth((v.register+.36)/.36)-smooth((v.phase-setDown)/.51);
  const free=go(.02,.24)-go(.76,.98),tap=go(.28,.48)-go(.56,.75);
  // Local to the stopped customer at (438,418): the can rests at (486,348),
  // and the card touches the separate pad at (467,352).
  return {place,free,tap,card:go(.21,.27)-go(.75,.81),paid:u>=tapAt};
}
function shopper(a,q,t,v){
  const {id,phase:p,x,y,slot,scale}=v;
  const dx=x+(q?640:0);
  if(v.rider||dx< -75||dx>715)return;
  const step=(at,d)=>smooth((p-at)/d);
  const turn=v.browse?step(10.5,.5):step(10.03,.79)-step(17.67,.68);
  const side=2*turn-1,m=gait(v);
  const {width:w,lean,shoulder}=posture(m,side);
  const put=v.browse?step(10,.46):0;
  const take=step(8.27,.72)-(v.browse?step(10.46,.44):0);
  const read=step(9.02,.6)-put,pay=v.browse?0:step(16.26,.52)-step(17.35,.45);
  const hold=read-(v.browse?0:step(10.13,.68)),carry=read-hold;
  const reach=take-read,down=1.3*hold+1.7*pay-.8*reach;
  // The route pauses at the cooler, not the act of reading the label.
  const age=v.u-v.extra-10;
  const inspect=smooth(age/.42)*smooth((v.wait-age)/.45);
  const rotate=inspect*sin(PI*age/v.wait*(v.browse?2:1));
  const glance=inspect*smooth((age-1.24)/.48)*smooth((2.65-age)/.57);
  const tilt=lean+3*(pay-reach)+1.7*rotate,bob=m.bob+.45*sin(1.7*t+id)*(1-take);
  const shirt=guests[id],skin=skins[id],hair=['#291b31','#191a26','#553039'][id%3];
  const {path,box,at,ctx,oval}=a;
  at(dx,y,scale,()=>{
    legs(a,m,side,false);
    at(0,bob,1,()=>{
      const swing=m.swing*side;
      const farX=tilt-shoulder;
      a.forward(farX,-100,farX-18*swing+side*(16*m.pace-12)-10*(1-side*side),-59-6*swing*swing,24,shirt,skin,-2*side);
      const seam=side*(1+9*m.pace)+swing*2;
      path(shirt,[-w,-53,-w+tilt,-101,tilt-7,-109,tilt+7,-109,w+tilt,-101,w,-53]);
      path('#221c3b36',[-side*w,-54,tilt-side*w,-100,tilt-side*6,-105,seam-3*side,-57]);
      path('#ffffff3c',[-w+3,-59,w-2,-58],2);
      path('#30274577',[tilt+seam,-101,seam,-55],1.7);
      box(skin,tilt-6,-117,13,13,4);
      path('#f7efe4',[tilt-8,-107,tilt+seam,-100,tilt+9,-107],2);
      const nod=sin(PI*step(17.5,.5));
      at(tilt+side*2.8,-128+nod*2,.94,()=>{
        ctx().rotate(side*(.074*down+.12*nod+.025*m.pace));
        a.face(id,skin,hair,false,t,{look:side+.54*glance,down:down+1.24*rotate-1.8*glance},false,0,side*(.73+.24*m.pace));
      });
      const nearX=tilt+shoulder;
      const wrist=nearX+17*swing+side*(8-3*m.pace);
      const grip=side*(26+11*pay)+3*swing+17*(1-side*side);
      const sale=checkout(v);
      let hx=mix(mix(mix(wrist,-49,reach),-27,hold),grip,carry)-5*rotate;
      let hy=-59-6*swing*swing*(1-take)-33*hold-69*reach-14*carry-9*pay+5*rotate+8*glance;
      if(sale){
        hx=mix(hx,48,sale.place);hy=mix(hy,-70,sale.place);
        can(a,hx,hy,drinks[slot].color,0);
        hx=mix(hx,14,sale.free)+10*sale.tap;
        hy=mix(hy,-58,sale.free)-12*sale.tap;
      }
      a.forward(nearX,-100,hx,hy,24,shirt,skin,-2.2*side);
      if(take<1){
        const curl=1-take;
        path(skin,[hx,hy,hx+side*2*curl,hy+5*curl],6);
        path('#78362b4d',[hx+2*side,hy,hx+3*side,hy+2*curl],1.2);
      }
      if(sale){
        if(sale.card)at(hx,hy,1,()=>{
          const c=ctx();
          c.rotate(.8*(1-sale.tap));
          if(sale.card<1){c.beginPath();c.rect(-2,-7,16*sale.card,11);c.clip()}
          box('#253655',-2,-7,16,11,2);box('#59d8df',-1,-6,14,9,1);
          box('#fde399',7,-4,4,3);box('#228292',1,1,10,1);
        });
        a.fingers(hx,hy,0,skin);
      }else if(holding(v)){
        can(a,hx,hy,drinks[slot].color,-.28*hold+.075*swing*carry+.47*rotate);
        a.fingers(hx,hy,0,skin);
      }
    });
  });
}
function holding(v){
  return !v.rider&&v.phase>=8.99&&(!v.browse||v.phase<10.46);
}
// The drinks aisle opens behind the right cooler. The shoppers follow one
// route in both directions. They are fully behind the cabinet at either end.
const crossAisle=386;
function aislePose(x0,n,count,side){
  const here=s=>{
    const x=mix(x0,430,s/count);
    const depth=smooth((x-(x0<200?236:267))/(x0<200?91:85));
    return {x,floor:416-77*depth,size:1-.22*depth};
  };
  const {x,floor,size}=here(n);
  const step=Math.round(n);
  const phase=step===0?2*n:step===count?1-2*(count-n):n-step+.5;
  const pace=smooth(n)*smooth(count-n);
  function foot(k){
    const moving=(k===1)===(step%2===0);
    const mark=moving?mix(Math.max(0,step-1),Math.min(count,step+1),smooth(phase)):step;
    const p=here(mark),up=moving?8*sin(PI*phase)**2:0;
    return {x:(p.x-x+k*8*p.size)/size,y:(p.floor-floor)/size-up};
  }
  return {x,floor,size,foot,side,pace,n,bob:pace*2.1*sin(PI*n)**2};
}
export function aisleAt(t){
  const trip=current(choices,t),{u,slot,share,buy}=trip;
  const step=(at,d)=>smooth((u-at)/d);
  const done=share?12.9:9.24,leave=done+1.48;
  const outbound=travel((u-leave-(share?1.67:0))/4.46);
  const lead=aislePose(150,11*(1-travel(u/4.46)+outbound),11,2*step(4.28,.75)-1);
  const friend=share?aislePose(266,7*(1-travel((u-1.68)/3.05)+travel((u-leave)/3.05)),7,2*step(leave-.86,.81)-1):null;
  const take=step(5.12,.63),put=step(done+.02,.64);
  const lift=step(5.81,.68),lower=step(done-.85,.85);
  const offer=share?step(7.11,.71)-step(11.07,.8):0;
  const accept=share?step(7.22,.65)-step(10.98,.72):0;
  const release=share?step(7.96,.59)-step(10.25,.63):0;
  const read=share?step(8.58,.59)-step(9.54,.69):0;
  const shelf=171+slot*17;
  const x=mix(shelf,184,lift)+23*offer+27*read+(buy?4:shelf-184)*lower;
  const y=290+19*lift-12*read+(buy?50:-19)*lower;
  const tilt=-.29*(lift-lower-offer)+.32*read;
  const held=u>=5.78&&u<done;
  return {trip,lead,friend,shelf,take,put,offer,release,accept,read,done,
    item:{x,y,tilt,held,inCart:buy&&u>=done,refill:buy?step(done+.45,.56):0}};
}
function compare(a,t){
  const {trip,lead,friend,shelf,take,put,offer,release,accept,read,done,item}=aisleAt(t);
  const {u,id,pal,slot,buy}=trip;
  const {box,oval,path,person,forward,fingers,at,ctx}=a;
  const step=(at,d)=>smooth((u-at)/d);
  const color=i=>goods[(3+(i+1)*3)%6];
  for(let i=0;i<2;i++){
    if(i===slot&&(item.held||item.inCart)){
      if(!item.refill)continue;
      const c=ctx();c.save();c.beginPath();c.rect(shelf-8,277,16,25);c.clip();
      can(a,shelf,290-25*(1-item.refill),color(i));c.restore();
    }else can(a,171+17*i,290,color(i));
  }
  if(lead.x-40>=crossAisle)return;
  const c=ctx();c.save();c.beginPath();c.rect(0,0,crossAisle,680);c.clip();
  const shirts=['#549db9','#ffc551','#d87958','#ac719e'];
  const grip=take-put;
  const glance=offer-read;
  const wrist=(p,side)=>[p.x+side*21*p.size,p.floor-(58+3*p.pace)*p.size];
  function actor(p,who,flip,lean,down,nod,hand,turnHead){
    const {x,floor,size,pace,n,bob,side}=p;
    const dir=flip?-1:1;
    const turn=(1-dir*side)/2;
    const shirt=shirts[who],skin=skins[who];
    person(x,floor-size*bob,size,shirt,who,t,{free:1,look:.83-turnHead,yaw:.77,lean,down,nod,
      walk:28*n,foot:k=>{const f=p.foot(k*dir);return {x:dir*f.x,y:f.y}},
      pace,direction:dir,bob,turn},flip);
    at(x,floor,size,()=>{
      const wx=(hand[0]-x)/size,wy=(hand[1]-floor)/size;
      const breath=.63*sin(t*(1.32+.13*who)+2.6*who+.3*sin(t*.57));
      forward(16*side+dir*lean,-100-bob+breath,wx,wy,24,shirt,skin,-1.2*dir);
    });
  }
  const ax=mix(lead.x+12*lead.size,mix(item.x-6,166,release),grip);
  const ay=mix(lead.floor-66*lead.size,mix(item.y,350,release),grip)-5*sin(PI*grip);
  actor(lead,id,false,3*offer,1.3*grip-1.4*glance-.78*sin(PI*take),
    .7*sin(PI*step(done-.78,.56)),[ax,ay],.53*read);
  if(friend){
    const [rx,ry]=wrist(friend,friend.side);
    const bx=mix(rx+12*cos(PI*friend.n)*friend.pace,item.x+6,accept),by=mix(ry,item.y,accept);
    actor(friend,pal,true,3*accept,1.15*accept,sin(PI*step(9.9,.64)),[bx,by],.67*read);
    if(item.held)can(a,item.x,item.y,color(slot),item.tilt);
    at(bx,by,friend.size,()=>fingers(0,0,item.tilt*accept,skins[pal],-1));
  }else if(item.held)can(a,item.x,item.y,color(slot),item.tilt);
  // The slim two-wheeled basket trails the shopper on arrival. The
  // same handle is pushed on departure, with the chosen can still inside.
  at(lead.x,lead.floor,lead.size,()=>{
    if(item.inCart)can(a,38,-57,color(slot));
    path('#2a434f',[12,-66,19,-66,24,-56],3);
    for(const k of [25,51])path('#425464',[k,-35,k,-7],4);
    box('#768794',21,-8,34,4,1);
    for(const k of [25,51]){
      oval('#262936',k,-4,4,4);
      oval('#d5cebc',k+2*cos(lead.x/4),-4+2*sin(lead.x/4),1);
    }
    path('#ba4538',[15,-57,61,-57,56,-32,20,-32]);
    box('#fd9a66',14,-60,48,5,2);
    for(let i=0;i<5;i++)box('#8b342f',22+7*i,-49,4,14,1);
  });
  at(ax,ay,lead.size,()=>fingers(0,0,item.tilt,skins[id]));
  c.restore();
}
// Serve the actual pieces in the front pan; leave the bowl on the ledge
// during the grip change, then let it follow the customer's hand.
function oden(a,t,{u,id,second},job){
  const {box,grad,text,path,oval,person,forward,fingers,at,ctx}=a;
  const step=(s,d)=>smooth((u-s)/d);
  const arrive=travel(u/3.2),leave=travel((u-10.5)/3.2);
  const walk=counterWalk(445,1-arrive+leave),stride=walk.x-445;
  const bob=2*sin(stride*PI/28)**2;
  const turn=step(9.75,.85),accept=step(7.7,.68),lift=step(8.52,.78);
  const x=445+stride,shirt=jackets[id],skin=skins[id];
  const reset=step(9.85,.72)-step(12.25,.87);
  const clerk=job?mix(314,job.target,job.walk):314+27*(step(3.6,1.4)-step(7.45,1.2))+20*reset;
  const watch=step(6.5,.67)-step(9.46,.8);
  person(clerk,399,1,'#258471',0,t,{free:1,look:.76-.5*(job?.walk??0),down:1.75-watch,clerk:true,lean:0,
    nod:sin(PI*step(3.28,.65))+(job?.pulse??0)});
  // The tongs have a rest, rather than hanging mid-air between orders.
  box('#4b525b',334,292,30,19,3);box('#263f49',337,295,24,14,2);
  box(grad(309,108,'#fff2c6','#c8c5a2','#277c72'),61,309,346,107,7);
  const take=step(4.3,.55),drop=step(5.04,.65),pull=step(6.2,.5);
  const foodX=342+16*second;
  const serve=step(6.84,.72),withdraw=step(7.64,.83);
  for(let i=0;i<8;i++){
    const px=73+i%4*75,py=311+Math.floor(i/4)*28;
    box('#57575b',px,py,73,27);box('#9f5024',px+2,py+2,69,22);
    for(let j=0;j<4;j++)if(i!==3||j!==2+second)oval(j%2?'#f4c064':'#fff3cb',px+12+j*16,py+13,8,7);
  }
  text('#fffadc','熱呼呼 ‧ 每串 $15',226,390,19);
  for(let i=0;i<9;i++)oval('#fffefa31',185+sin(i*5+t)*55,311-((i*.37+t*.5)%1)*82,8,13);
  const dip=step(3.45,.85),raised=take-drop;
  const tx=mix(339,foodX,dip)+(378-foodX)*drop-39*pull;
  const ty=311+13*dip-23*raised-3*drop-10*pull;
  const bx=378+12*serve+lift*(19+stride+70*turn);
  const by=326-6*sin(PI*serve)+lift*(6-bob+6*turn);
  const store=step(6.56,.27);
  const rack=step(5.92,.8);
  const gripX=mix(tx+19,tx-5,dip-rack),gripY=ty-15;
  const prepare=step(10.12,.84)-step(11.93,.73);
  const nextBowl=step(11,.89);
  const busy=step(2.36,.91)-withdraw;
  // Approach the rim from above and return the same way. Keep the
  // wrist visible over the trays until it has cleared their back edge.
  const raisedHand=step(2.29,.54)-step(8.39,.52)+step(9.78,.49)-step(12.68,.53);
  const baseY=342-46*raisedHand;
  const wx=mix(mix(clerk+16,mix(gripX,bx-13,store),busy),365,prepare);
  const wy=mix(mix(baseY,mix(gripY,by,store),busy),336-10*nextBowl,prepare);
  const over=step(2.71,.35)-step(8.32,.32)+step(10,.34)-step(12.48,.32);
  const edge=309+42*over;
  if(job)workingHand(a,job,clerk,299,1,'#258471',skins[0]);
  else{
    const c=ctx();
    c.save();c.beginPath();c.rect(268,230,154,edge-230);c.clip();
    const [ex,ey]=a.elbow(clerk+16,299,wx,wy,24,.34);
    a.sleeveTo(clerk+16,299,ex,Math.min(ey,edge-5),wx,wy,'#258471',skins[0]);
    oval(skins[0],wx,wy,4.6,5);c.restore();
  }
  const gap=7-4*(step(4.08,.22)-step(5.66,.25));
  for(const k of [-1,1])path('#d7e1e5',[gripX,gripY-4,gripX+4*k,gripY+5,tx+gap*k,ty],2.6);
  if(!job&&wy<edge-4&&!prepare)fingers(wx,wy,.3,skins[0]);
  // Indicate the chosen piece, then clear the rim before the tongs lift it.
  const point=step(2.85,.47)-step(3.66,.52);
  const hx=mix(x-23-32*point,bx+12*(1-2*turn),accept);
  const hy=mix(364-bob-62*point,by,accept);
  onRoute(a,walk,()=>{
    person(x,422-bob,1,shirt,id,t,{walk:stride+Math.max(0,walk.x-545),foot:k=>counterFoot(walk,stride,k),pace:smooth(stride/13)*smooth((297-stride)/13),direction:-1,turn,bob,look:.92,down:1.5*(arrive-lift),free:1,lean:0,
      nod:sin(PI*step(3.22,.72))+.75*sin(PI*step(9.1,.58))},true);
    forward(x-16+32*turn,322-bob+.63*sin(t*(1.32+.13*id)+2.6*id+.3*sin(t*.57)),hx,hy,23,shirt,skin);
  });
  for(let i=0;i<3;i++)box('#faf0da',362,339+i*4,32,3,1);
  const drawBowl=(px,py,filled=false)=>{
    at(px,py,1,()=>{
      path('#ffdfa0',[-17,-4,17,-4,11,13,-11,13]);
      oval('#fffeea',0,-4,18,6);oval(filled?'#b8652a':'#ead6b2',0,-4,15,4);
      box('#b7382a',-12,4,24,4);
    });
  };
  // Broth rolls the next piece to the surface. Lift a clean bowl from
  // the stack only after the customer's bowl has cleared the tray.
  if(lift){
    const rise=step(8.84,1.28);
    if(rise)oval(second?'#edac53':'#fff6cd',foodX,326-2*rise,7*rise,6*rise);
    const stack=step(10.75,.28);
    if(stack){
      const c=ctx();c.save();c.beginPath();c.rect(356,300,44,41);c.clip();
      drawBowl(378,326+10*(1-nextBowl)+12*(1-stack));c.restore();
    }
    if(prepare&&wy<edge-4)fingers(wx,wy,.3,skins[0]);
  }
  const bowl=()=>{
    drawBowl(bx,by,u>=5.7);
    if(u<5.7)oval(second?'#edac53':'#fff6cd',mix(foodX,tx,dip),mix(324,ty,take>0?1:0),7,6);
    else oval(second?'#edac53':'#fff6cd',bx,by-5,7,5);
  };
  if(lift)onRoute(a,walk,bowl);else bowl();
  onRoute(a,walk,()=>{
    fingers(hx,hy,0,skin,-1);
    if(point)path(skin,[hx,hy,hx-11*point,hy+(second?7:5)*point],3.2);
  });
}
function passingCar({box,oval,glow,path},t,left,right){
  const car=current(traffic,t),x=770-car.u*car.speed;
  // Include the headlight halo and the last streak on the wet road.
  if(x-49>right||x+118<left)return;
  const paint=['#243655','#824750','#838484','#477277'][car.color];
  oval('#0c162568',x+51,333,53,3);
  box(paint,x+17,288,63,20,6);
  box('#15283c',x+22,291,23,12,3);box('#23364a',x+48,291,27,12,3);
  box(paint,x,300,100,24,6);
  box('#b4cad541',x+7,302,84,2);
  // The axles sit nine units above the road; leftward travel rolls CCW.
  const roll=(x-770)/9,dx=3.5*cos(roll),dy=3.5*sin(roll);
  for(const axle of [x+19,x+80]){
    oval('#111929',axle,324,9);
    oval('#546379',axle,324,5);
    path('#b6c3ce',[axle-dx,324-dy,axle+dx,324+dy],1.4);
  }
  box('#ffefbb',x,307,12,5);glow('#ffe6a38c',x,310,48);
  box('#ff3256',x+93,305,7,6);box('#ffb57266',x-33,333,46,3);
  for(let i=0;i<7;i++){
    const r=x-3+sin(i*13+t*9)*8;
    box('#ffe6a143',r,329+i*5,15+(i%3)*6,2);
    box('#ff655744',r+89,331+i*5,10+i*2,1.6);
  }
}
export function live(a,q,t,left=0,right=640){
  const {box,grad,text,path,oval,glow,person,ctx,at}=a;
  if(q>=2&&left<152)endcap(a,q);
  if(!q){
    const {order:v,job}=workAt(t,0),{open,scan}=v;
    const u=v.rider?Math.min(14,v.phase):0;
    const drift=t*174+32*sin(t*1.35),wind=174+32*1.35*cos(t*1.35);
    const c=ctx();c.save();c.beginPath();c.rect(0,169,640,206);c.clip();
    passingCar(a,t,left,right);
    c.beginPath();
    for(let i=0;i<163;i++){
      const px=(i*111+drift)%684-34;
      if(px>right+1||px+21<left)continue;
      const fall=244+i%5*32,h=10+(i%7)*2,py=136+(i*79+t*fall)%245;
      c.moveTo(px,py);c.lineTo(px+h*wind/fall,py+h);
    }
    c.lineWidth=1;c.strokeStyle='#c9ecff74';c.stroke();c.restore();
    for(let i=0;i<12;i++){
      const r=(i*.13+t*1.8)%1;
      oval('rgba(181,225,242,'+(.37*(1-r))+')',i*51+20,344+sin(i*5)*18,r*12,r*1.6);
    }
    const {x:rx,y:ry,scale}=v,inside=!v.outside;
    const ease=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
    // Two distinct grip points on one rigid handle. Neither hand changes
    // sides during the turn: the free arm swings opposite the walking leg.
    const turn=ease((u-7.75)/1.25),load=ease((u-2.7)/1.3);
    const offer=ease((u-5.1)/1.03),reach=ease((u-5.54)/.66);
    const close=ease((u-6.2)/.17),release=ease((u-6.4)/.16);
    const withdraw=ease((u-6.56)/.82),lower=ease((u-6.66)/.86);
    const motion=v.rider?gait(v):null;
    const side=1-2*turn;
    const bob=motion?motion.bob+.36*sin(t*1.66):0;
    const swing=motion?motion.swing*side:0;
    const {width,lean,shoulder}=motion?posture(motion,side):{};
    const restX=motion?lean+shoulder+side*7+15*swing:0;
    const loadedX=side*23+4*swing+12*(1-side*side);
    const handX=mix(rx+scale*mix(restX,loadedX,lower),465,reach*(1-lower))+2*sin(PI*reach);
    const handY=mix(ry+scale*(-57+bob-4*lower-4*swing*swing-5*sin(PI*turn)),331,reach*(1-lower))-5*sin(PI*reach);
    const present=510-31*offer-14*sin(PI*load);
    const bx=u<6.2?present-7:handX+7*scale/1.06;
    const pickup=ease((u-1.9)/.8);
    const parcelY=324+23*(1-load)+7*offer-13*sin(PI*offer)+13*(1-pickup);
    const by=u<6.2?parcelY:handY;
    const rest=withdraw*(1-ease((u-9.29)/1.04));
    const hx=mix(present,510,withdraw)-9*rest;
    const grasp=mix(347,parcelY-4*(1-pickup),ease((u-1.38)/.52));
    const hy=mix(grasp,347,withdraw)-6*sin(PI*withdraw)+2*rest;
    // Bend down and out; forearm foreshortening lets the wrist pass
    // beneath a shoulder without flipping the elbow across the chest.
    function arm(x,y,wx,wy,length,coat){
      const [ex,ey]=a.elbow(x,y,wx,wy,length,coat?-1.45*side:.68);
      if(!coat)return a.sleeveTo(x,y,ex,ey,wx,wy,'#1c9182','#f9bc93');
      const sleeve='#ffca22';
      path('#ca811c',[x,y,ex,ey],13);
      path(sleeve,[x,y,ex,ey],11);
      path('#ffed8b',[x-2,y,ex-2,ey-2],2);
      const angle=Math.atan2(wy-ey,wx-ex);
      at(ex,ey,1,()=>{
        c.rotate(angle);
        const len=Math.hypot(wx-ex,wy-ey);
        path('#d58f16',[0,0,Math.max(0,len-3),0],11);
        path('#ffd239',[0,-.6,Math.max(0,len-3),-.6],9);
        box('#fff1ae',Math.max(0,len-11),-5,3,9);
        box('#976429',len-7,-4,4,8,1);
      });
    }
    function palm(x,y,side,curl,skin,tilt=0){
      at(x,y,1,()=>{
        c.rotate(tilt);c.scale(side,1);
        oval('#a65335',0,.4,5,4.7);
        oval(skin,0,0,4.9,4.4);
        for(let j=0;j<3;j++){
          const k=j*2.3-2;
          path('#b46445',[k,1,k+(1-curl)*3,4+(1-curl)*(2-j*.6)],2.5);
          path(skin,[k,.4,k+(1-curl)*3,3.3+(1-curl)*(2-j*.6)],1.9);
        }
        path('#ffcf9e',[-2,-2,2,-3,4,-1+curl*2],3.1);
      });
    }
    function rider(){
      if(!v.rider||rx+72<left||rx-56>right)return;
      at(rx,ry,scale,()=>{
        legs(a,motion,side,true);
        at(0,bob,1,()=>{
          const far=lean-shoulder,wx=far-17*swing+side*(14*motion.pace-10)-9*(1-side*side),wy=-58-4*swing*swing;
          arm(far,-99,wx,wy,24,true);
          palm(wx,wy,-1,0,'#f6ad74');
          const hem=width+6,zip=side*motion.pace*11+2*swing;
          path('#ffbc18',[lean-width,-104,lean-7,-113,lean+7,-113,lean+width,-104,hem,-43,-hem,-43]);
          path('#e49427',[lean-side*width,-103,zip-6*side,-44,-side*hem,-44]);
          path('#fff8ba',[-hem+2,-52,hem-2,-52],5);
          path('#986023',[lean+zip,-106,zip,-52],2);
          c.translate(lean,0);
          c.save();c.translate(4-8*turn,2.3*sin(PI*ease((u-6.96)/.51)));
          oval('#264154',0,-135,22,19);
          oval('#f6ad74',side*2,-125,16,17);
          path('#264154',[-21,-136,-14,-147,15,-147,21,-136,13,-133,-14,-133]);
          path('#72adbd',[-17,-143,-7,-149,4,-150,15,-146],2.5);
          // Two ear pads: the far one recedes instead of sliding across the eyes.
          for(const side of [-1,1]){
            const radius=3.8-side*(1-2*turn)*1.4;
            oval('#102133',side*17,-129,radius,6);
            oval('#578599',side*17,-129,radius*.55,3.6);
          }
          box('#77bcc5aa',-13-turn*10,-134,36,12,5);
          const look=ease((u-5)/.55)-ease((u-6.8)/.45);
          const blink=Math.min(1,Math.abs(u-7.76)*10,Math.abs(u-4.65)*11);
          for(const eye of [-5,6])oval('#302837',eye+6-12*turn,-127+look*2,1.7,.45+1.65*blink);
          for(let j=0;j<3;j++){
            const fall=(t*.48+j*.31)%1;
            oval('#d4faffb8',-8+j*10-turn*10,-133+fall*9,.8,1.4);
          }
          path('#994632',[1-6*turn,-118,6-9*turn,-117,10-10*turn,-119],1.6);
          c.restore();
          path('#e58f16',[-width,-105,zip,-98,width,-105],4);
          box('#fff6c5',zip-6,-87,10,3);
          for(let i=0;i<5;i++)oval('#ecfbffb3',-15+7*i,-141+i%3*5,1,2);
          path('#aa600a77',[-24,-53,-6,-60,19,-56],2);
          path('#d4f6ff',[-7-turn*10,-132,-2-turn*10,-126],2);
        });
        arm(lean+shoulder,-99+bob,(handX-rx)/scale,(handY-ry)/scale,23,true);
        if(u>=6.2)parcel((bx-rx)/scale,(by-ry)/scale,1/1.06);
        palm((handX-rx)/scale,(handY-ry)/scale,1,close,'#f6ad74',-.23*(1-close));
      });
    }
    // Broken specular streaks pool just inside the glass.
    for(let i=0;i<23;i++){
      const dx=155+((i*71)%302);
      oval('#d8faff45',dx,376+i%5*4,2+i%7,.75);
    }
    box('#647a83',0,375,640,6);box('#233848',192,384,256,56,5);
    for(let i=0;i<11;i++)box('#354b53',200,388+i*4,240,2);
    if(!inside)rider();
    if(v.outside)shopper(a,q,t,v);
    for(const k of [-1,1]){
      const left=k===-1?0:449;
      box('#7accdd30',left,169,191,208);
      box('#ecf9ec',left,169,6,208);
      const dx=320+(k<0?-128:0)+k*open*128;
      box('#83cfe540',dx,169,128,206);
      for(let j of [0,123])box('#bbd7d6',dx+j,169,5,208);
      path('#e6fffa27',[dx+6,173,dx+68,173,dx+6,347]);
      box('#def3ed',dx,271,128,11);box('#1f887e',dx,277,128,4);
      for(let j=0;j<14;j++){
        const width=dx+11+(j*43)%107,height=178+(j*137+t*(11+j%5*6))%187;
        path('#c5eafa56',[width-2,height-5-j%7,width,height],1);
        oval('#e1ffff9c',width,height,1.2,1.8);
      }
      for(let j=0;j<6;j++)box('#dcf2ff30',dx+6+sin(j+t)*4,381+j*7,113,2);
      text('#fff',k<0?'◀':'▶',dx+64,258,21);
    }

    // The next parcel is lifted from below the shelf, behind the fascia.
    const confirm=v.tender?ease((v.register-tapAt*v.tender)/.23)-ease((v.register-tapAt*v.tender-.24)/.42):0;
    const clerk=job?mix(530,job.target,job.walk):530;
    const look=v.rider?-1+1.9*ease((u-7.2)/.6)-1.9*ease((u-12.86)/.95):-.76+.29*sin(t*.92);
    const watch=v.rider?1.6*(1-release+withdraw):1.5*ease(1-Math.abs(scan))+2*confirm;
    const greet=ease((v.phase-3.15)/.48)-ease((v.phase-3.7)/.52);
    person(clerk,404,1,'#1c9182',3,t,{free:-1,look:mix(look,job?.kind==='till'?.63:-.36,job?.walk??0),
      lean:0,down:mix(watch,1.58,job?.use??0),nod:greet+.64*confirm,clerk:true});
    box('#e2e9ec',485,364,120,65,4);box('#167665',485,374,120,38);
    text('#fff9e2','結帳・取貨',545,393,16);
    box('#243448',477,358,135,9,3);
    box('#344057',561,320,40,38,4);
    const scanned=scan>=0&&(v.rider?scan<2.9:v.phase<18.18);
    const settled=scanned&&(v.rider||checkout(v)?.paid||v.phase>=17.67);
    const price='$'+drinks[v.slot].price;
    box(settled?'#8efad0':scanned?'#ffe589':'#263747',565,325,32,19);
    text(scanned?'#184355':'#e3f9f5',settled?'OK':scanned?price:'···',581,335,10);
    box('#243448',455,358,40,8,2);
    box('#354c5a',456,350,21,10,3);
    box(settled&&!v.rider?'#6dffba':'#98d0ed',459,351,15,4,1);
    if(v.rider&&Math.abs(scan)<.13)path('#ff3838',[563,332,501,339],1.5);
    function parcel(x,y,size){
      at(x,y,size,()=>{
        c.translate(-7,0);c.rotate(.09*swing*lower);c.translate(7,0);
        path('#875122',[-12,11,-9,0,9,0,13,12],4);
        path('#fff2cd',[-12,11,-9,0,9,0,13,12],2.5);
        box('#fff2cd',-14,10,28,24,3);box('#e9cd9c',8,10,5,23);
        text('#187867','日夜',-2,22,9);
      });
    }
    const check=v.rider?0:ease((scan+1)/.68)-ease((scan-.34)/.62);
    const handle=ease((scan+1.69)/.56)-ease((scan-1.11)/.56);
    const sx=529-42*check,sy=344-17*check;
    box('#435263',520,351,19,7,3);
    box('#30465b',sx-6,sy-7,13,13,3);
    box(check?'#99ffaa':'#ff9c7a',sx-6,sy-6,3,9);
    if(job){
      if(job.kind==='till'&&job.use>.95){
        box('#87eac4',565,325,32,19);
        for(let j=0;j<3;j++)box('#196757',573,328+j*5,9+5*j+2*job.pulse,2);
      }
      workingHand(a,job,clerk,304,-1,'#1c9182','#f9bc93');
    }else if(!v.rider){
      const x=mix(510,sx,handle),y=mix(347,sy,handle);
      if(Math.abs(scan)<.13)path('#ff3838',[sx-6,sy,475,336],1.5);
      a.forward(514,304,x,y,23,'#1c9182','#f9bc93');
      a.fingers(x,y,.1,'#f9bc93');
    }else if(right>446){
      c.save();c.beginPath();c.rect(435,258,160,100+10*offer);c.clip();
      arm(514,304+.63*sin(t*1.71+7.8+.3*sin(t*.57)),hx,hy,26,false);
      if(u<6.2)parcel(bx,by,1);
      if(u<6.2)palm(hx,hy,-1,1-release+withdraw-rest,'#f9bc93',.72*(release-withdraw));
      c.restore();
    }
    if(inside)rider();
    if(u>=6.2&&!job)palm(hx,hy,-1,1-release+withdraw-rest,'#f9bc93',.72*(release-withdraw));
    for(let i=0;i<3;i++){
      const x=63+27*i;
      path('#d9bf88',[x,387,x,253,x+8,248,x+11,256],4);
      path(goods[i],[x,391,x-14,277,x+17,283]);
      path('#14243e47',[x,391,x-2,280,x+16,283]);
      path('#fff7dd73',[x-11,284,x,383],1.4);
      box('#944337',x-8,326,17,5,1);oval('#f5e1be',x+4,328,1.7);
      box('#302843',x-1,387,3,9);
    }
    box('#354557',35,352,124,58,5);text('#eddcbd','雨傘架',97,378,17);
    // A folded raincoat and the front baskets frame the doorway.
    box('#1e3742',589,341,17,19,2);box('#d9e8d9',591,343,13,12);
    for(let i=0;i<12;i++)box('#223548',592+(i*7)%10,344+(i*5)%9,2,2);
    box('#cf4243',591,379,48,47,6);
    for(let i=0;i<6;i++)box('#fa8b57',590,379+i*7,50,4,2);
    const minutes=(1428+Math.floor(t/60))%1440;
    const clock=n=>String(n).padStart(2,'0');
    box('#20273b',276,169,88,24,3);
    text('#ffcc68',clock(Math.floor(minutes/60))+' : '+clock(minutes%60),320,181,16);
    if(!v.outside)shopper(a,q,t,v);
  }else if(q===1){
    const {order,job}=workAt(t,q);
    coffee(a,t,order,job);
  }else if(q===2){
    const {order,job}=workAt(t,q);
    oden(a,t,order,job);
  }else{
    const v=visit(t);
    for(let j=0;j<4;j++)glow('#80fffa30',137*j+94,242,68);
    compare(a,t);
    for(let k=0;k<3;k++){
      const feed=k===v.slot&&holding(v)?smooth((v.phase-10.96)/.64):1;
      if(feed){
        // A gravity-fed row advances only after the customer walks away.
        const x=438+17*k;
        if(feed<1){
          ctx().save();ctx().beginPath();ctx().rect(x-8,277,16,25);ctx().clip();
        }
        can(a,x,290-25*(1-feed),drinks[k].color);
        if(feed<1)ctx().restore();
      }
    }
    if(!v.outside)shopper(a,q,t,v);
  }
}

export const sky='#29182a',floor='#332335',accent='#ffdc91',pad=12;
// Center the complete counter-to-table path in a narrow portrait view.
const inset=52;
const cycle=18,offset=[0,4,9.7,14];
const arrivals=[3.05,4.36,5.67],refills=[10.56,12.11,13.66];
const handoff=arrivals[2],setDown=8.95;
// Times are local to each table. The final mark is when the utensil rests.
const bites=[[10.14,11.96,13.39,14.98],[10.32,11.76,13.47,14.94],
  [10.07,11.58,13.52,15.01],[10.23,11.88,13.27,14.97]];
// Pause with the utensil down, never mid-stride or mid-bite. The chef
// keeps breathing and the fire keeps moving on the unmodified room clock.
export const cues=[];
const mealClocks=offset.map((dt,q)=>{
  let period=0;
  const rounds=Array.from({length:9},(_,i)=>{
    const start=period;
    // A lighter helping leaves the third piece on the counter. Both
    // transfer trips, the pauses and the plate sounds use this order.
    const portions=i>0&&(i*4+q*3)%9>=4?2:3;
    const pauses=bites[q].slice(0,portions+1).map((at,j)=>
      [at,1.2+((i*7+j*3+q*5+i*j)%11)*.51+(j===portions&&i%3===1?5:0)]);
    const wall=at=>start+at+pauses.reduce((s,[mark,wait])=>s+(at>mark?wait:0),0);
    // After picking up the empty plate the diner goes to the return
    // passage. Allow a real vacancy before the next guest approaches.
    const depart=wall(cycle),gap=2.4+((i*5+q*2)%9)*1.3;
    period=depart+8+gap;
    const diner=[0,2,1,3,2,0,3,1,2][i];
    return {start,depart,enter:period-4,diner:(q+diner)%4,pauses,wall,portions,serve:arrivals.slice(0,portions),refill:refills.slice(0,portions)};
  });
  for(const {wall,serve,portions} of rounds){
    const cue=(at,name,x)=>cues.push([period,(wall(at)+period-dt)%period,name,x-inset]);
    if(!q)cue(1.35,'flame',259);
    for(const at of [...serve,setDown,...bites[q].slice(1,portions),16.12])
      cue(at,'plate',q*640+(at<=handoff?353:577));
  }
  return t=>{
    const time=(t+dt)%period;
    const i=rounds.findLastIndex(r=>r.start<=time);
    const order=rounds[i];
    // The same seven footprints in reverse. Switch identities only when
    // both the outgoing empty dish and incoming clean dish are offstage.
    const outgoing=time>=order.depart,entering=time>=order.enter;
    const walk=entering?1-(time-order.enter)/4:outgoing?Math.min(1,(time-order.depart)/4):0;
    const aisle=7*(walk<.13?walk*walk/.26:walk>.87?.87-(1-walk)**2/.26:walk-.065)/.87;
    const rest=time-order.start-16,until=order.enter+4-time;
    if(outgoing)return {rest,until,u:entering?0:cycle,kitchen:entering?0:cycle,pause:0,look:0,aisle,
      order:entering?rounds[(i+1)%rounds.length]:order};
    const {start,pauses,wall}=order;
    let age=time-start;
    for(const [at,wait] of pauses)if(age>at)age=Math.max(at,age-wait);
    // Wall time since the utensil returned to the plate. The diner can
    // finish chewing without starting another bite or moving the dish.
    const mark=pauses.findLast(([at])=>at===age);
    const pause=mark?time-wall(age):0;
    // Take a look around only during a long rest. Eyes return before
    // the hand moves, so neither the food nor the wrist chases the head.
    const look=mark&&mark[1]>3.8?ease((pause-1.33)/.67)*ease((mark[1]-pause-.27)/.75):0;
    return {rest,until,u:age,kitchen:Math.min(cycle,time-start),pause,look,order};
  };
});
// What leaves on the utensil is no longer on the plate.
function portion({oval,path,box},q,i){
  if(q===0){
    path('#60271c',[-10,-12,-4,-21,9,-17,8,1,-9,3]);
    path('#efaf87',[-9,-8,8,-8,7,-1,-8,1]);
    path('#d07565',[-7,-7,7,-7,6,-3,-7,-1]);
    path('#a95531',[-9,-9,-3,-20,9,-17,8,-7]);
    for(let j=0;j<3;j++)path('#632f20',[-7+j*5,-10,-2+j*5,-17],1.8);
    if(!i)oval('#ffdb85',-2,-13,4,2);
  }else if(q===1){
    // A curled prawn with a split tail, on the chilled pass.
    path('#a33121',[1,-9,-8,-20,-10,-9,-5,-6,-11,0,1,0,6,-7]);
    oval('#f58042',1,-10,10,14,.35);oval('#ffc78c',0,-9,7,11,.45);
    for(const h of [-16,-10,-4])path('#fa7b42',[-6,h-2,0,h+1,7,h],2);
    oval('#ffb267',6,-21,5,6);oval('#35252c',7,-23,1.4);
  }else if(q===2){
    box('#fff4b2',-10,-21,20,22,3);box('#7f4536',-10,-16,20,5);
    box('#ffd4ce',-10,-23,20,6,3);oval('#ff3245',0,-27,5,6);
    oval('#ffe6bf',-2,-30,2,1);
  }else{
    box('#fff7df',-10,-10,20,12,5);
    box(['#ff7c47','#b73441','#ecaa84'][i],-11,-17,22,11,4);
    for(let j=0;j<3;j++)path('#ffd49c',[-5+j*5,-16,-9+j*5,-10],1);
  }
  if(q!==2)oval('#79a84c',-8,0,5,2,-.44);
}
function food(q,x,y,taken=0,count=3){
  for(let i=taken;i<count;i++)servings[q][i](x+20*(i-1)-14,y-36);
}
const counters=[],plates=[],servings=[],tables=[];
export function back(a,q){
  const {box,path,oval,text,glow,grad,rand}=a;
  plates[q]=a.layer(100,32,()=>{
    oval('#513a3a77',50,17,46,14);oval('#ffeed8',50,13,45,13);oval('#dbc7af',50,13,37,9);
  });
  servings[q]=[0,1,2].map(i=>a.layer(28,44,()=>{
    const c=a.ctx(),size=[.91,.78,.73,.91][q];
    c.translate(14,36);c.scale(size,size);
    portion(a,q,i);
  }));
  tables[q]=a.layer(124,110,()=>{
    oval('#1a112678',65,90,58,7);
    box('#46313b',59,30,12,58);
    oval('#bd905b',65,86,33,5);
    box('#885636',9,21,112,15,6);
    oval('#66432e',65,32,56,13);
    oval('#fff0cf',65,21,56,16);
    oval('#c18350',65,21,48,13);
    for(let i=0;i<5;i++)path('#ffdd9855',[33,15+3*i,76,16+3*i,96,15+3*i],.8);
    oval('#39213166',109,18,10,3);
    box('#b4dfec99',100,1,12,16,3);oval('#ffe9bb',106,2,6,1.7);
    box('#fff4d8af',101,3,2,10);box('#53b0c575',104,9,7,7);
    oval('#ffcc49',110,5,3.4);
  });
  counters[q]=a.layer(398,132,()=>{
    a.ctx().translate(0,-300);
    // The stone top, end panel and feet all end behind the aisle.
    path('#3b2d31',[52,358,370,358,370,425,52,425]);
    for(let i=0;i<25;i++)box('#925940',54+i*13,369,8,47);
    path('#49313a',[370,358,393,336,393,403,370,425]);
    path('#ac7d57',[52,311,393,311,370,360,52,360]);
    path(grad(310,52,'#69463a','#493339','#855743'),[52,311,391,311,368,357,52,357]);
    path('#ffe3a0',[52,359,369,359,393,311],3);
    for(let i=0;i<25;i++){
      const x=54+i*13;
      box('#ffcf865a',x,369,1.5,46);
      path('#5126256a',[x+4,373,x+3,391+i%4*4,x+5,415],1);
    }
    for(let j=0;j<5;j++){
      const x=100+j*63;
      path('#ffe9d02a',[x,312,x-14,335,x+4,340,x-9,355],1.4);
    }
    box('#241d28',52,362,317,6);
    box('#f1ab61',52,367,317,2);
    box('#211924',52,417,318,8);
    box('#343041',52,315,137,27,5);box('#766e67',52,324,133,13,2);
    for(let i=0;i<4;i++)oval(i%2?'#b4a8a5':'#f9eddd',76,349-i*2.4,21,5);
    if(!q){
      box('#181a27',198,309,128,34,6);
      for(let i=0;i<10;i++)path('#685658',[202+i*11,340,214+i*11,311],2);
    }else{
      box(['','#729ca7','#d29c73','#d9b689'][q],195,311,130,36,6);
      for(let i=0;i<7;i++)box('#ffedcc55',201+i*17,315,10,26,3);
    }

  });
  box(grad(0,680,sky,'#7b4938','#e0965b','#7b4836',floor),0,0,640,680);
  for(let i=0;i<16;i++)box('#402737',i*40,70,37,259);
  for(const y of [98,116,213,286,307]){
    box('#2d2130',0,y,640,8);box('#ffc977',0,y+7,640,2);
  }
  for(let i=0;i<22;i++){
    const x=i*29+5,col=['#587b56','#aa5738','#d29544'][i%3];
    if(q===2){
      const h=30+12*(i%2);
      box('#d8edec',x,285-h,21,h,5);
      box(['#7e4935','#fff0ce','#e4ae6e'][i%3],x+2,295-h,17,h-12,2);
      box('#b27548',x-1,282-h,23,6,2);
      box('#fbfbff88',x+4,292-h,3,h-13);
    }else if(q===1){
      const n=2+(i*7)%4;
      for(let j=0;j<n;j++){
        path('#68a6b1',[x,273-j*8,x+23,273-j*8,x+17,285-j*8,x+6,285-j*8]);
        oval('#f2f3e9',x+11.5,273-j*8,12,3);
        oval('#405669',x+11.5,273-j*8,9,1.7);
      }
    }else if(q===3&&i%4!==0){
      for(let j=-2;j<=2;j++)path('#eac690',[x+10+j,258,x+10+j*4,233+(i+j)%4],2);
      box('#192e33',x+1,253,19,32,3);box('#daa75e',x+1,261,19,2);
    }else{
      const h=i%5?0:6;
      box(col,x,250+h,16,35-h,4);box(col,x+4,237+h,8,19);box('#ffe6b3',x,259+h,16,15-h);
    }
    for(let j=0;j<3+(i+q)%4;j++)oval('#ffe9ca',x,205-j*4,13,2.5);
  }
  box('#1c2632',176,131,288,68,8);
  text('#ffdaa1',['炙燒牛排','現流海鮮','甜點工房','握壽司'][q],320,155,26);
  text('#edaf6d',['FIRE   &   SALT','ON   ICE','PÂTISSERIE','SUSHI   BAR'][q],320,183,13);
  box('#23152b',0,35,640,6);
  for(const x of [80,560]){
    box('#6c4938',x-10,40,20,5);
    box('#28172d',x-2,45,4,110);path('#ca8150',[x-13,125,x+13,125,x+40,166,x-40,166]);
    for(let i=-2;i<=2;i++)path('#ffe5aa80',[x+5*i,127,x+12*i,164],1.5);
    path('#ffc86621',[x-34,165,x+34,165,x+78,308,x-75,308]);
    oval('#fff4ca',x,165,40,6);glow('#ffb94999',x,176,94);
  }
  box('#342131',0,311,640,66);
  // Continuous tiled floor, visible between the kitchen and the banquette.
  box(grad(377,303,'#876450','#be9470','#573947',floor),0,377,640,303);
  for(const y of [379,400,430,470,525,602])path('#ffe2b64a',[0,y,640,y],1.5);
  a.floorJoints('#3e27394f',1.4,10,377,680);
  path('#24162264',[0,420,318,420,345,435,0,435]);
  a.ctx().translate(-inset,0);
  box('#4b3031',52,206,145,106);box('#1c1a2a',62,214,125,98);
  box('#f3ab64',62,213,125,4);box('#ac7957',53,310,138,4);
  for(let x=70;x<185;x+=28)box('#42333c',x,221,22,83);
  // Recessed window bay. Keep an open passage between x=393 and 485.
  box('#251b29',465,181,175+inset,196);
  box('#79503a',393,211,72,165);
  for(let j=0;j<6;j++)box('#593837',394+j*12,211,5,165);
  box('#382435',393,369,72,8);
  box('#ffdc99',421,251,14,30,6);glow('#ffd7936b',428,265,44);
  box(grad(188,140,'#343664','#dc8864','#f6cc89'),475,188,155+inset,140);
  for(let i=0;i<16;i++){
    const h=26+rand()*62;
    box('#35304d',475+13*i,328-h,13,h);
    for(let j=10;j<h;j+=11)box(rand()>.5?'#fed998':'#65567c',479+13*i,327-h+j,5,4);
  }
  for(const x of [489,563,608]){
    path('#ffebbf29',[x,192,x+19,192,x-7,267,x-12,267]);
  }
  for(const x of [475,549,627,679])box('#4f3434',x,181,4,149);
  box('#985539',465,330,175+inset,6);
  // Upholstered wall bench, not a freestanding chair in the walking path.
  path('#382e3988',[472,435,689,435,689,494,462,494]);
  path('#30494a',[490,380,677,380,691,490,465,490]);
  for(const y of [403,430,460,486])path('#e4c78955',[488-(y-380)*.2,y,675+(y-380)*.1,y],2);
  box('#271b26',483,416,190,34,5);
  box('#224044',483,342,190,83,9);
  for(let i=0;i<7;i++)box(grad(348,69,'#477779','#234449'),487+i*26,347,24,70,6);
  box('#3e6b69',479,412,199,20,7);box('#7da29a',483,414,190,3,2);
  box('#af7342',481,432,194,5,2);
  oval('#172a2a88',584,474,91,10);
  box('#e5b967',649,306,3,29);oval('#cc9c63',650,334,9,2);
  path('#ffdf9c',[641,296,659,296,666,316,634,316]);glow('#ffdf9050',650,315,38);
}

const ramp=n=>Math.min(1,Math.max(0,n));
const ease=n=>ramp(n)**2*(3-2*ramp(n));
const mix=(a,b,u)=>a+(b-a)*u;
// At both stations the tips stay on each portion until it touches down.
// Wait for the jaws to open before lifting the empty tongs away.
function transfer(u,times,from,to,home,end){
  const count=times.filter(at=>u>=at).length;
  const index=Math.min(times.length-1,count),drop=times[index],pickup=drop-.74;
  const back=count===times.length;
  const start=back?drop+.09:index?times[index-1]+.09:home;
  const span=(back?end:pickup-.08)-start;
  const prev=back?to+(index-1)*20:index?to+(index-2)*20:259;
  const next=back?259:from+(index-1)*20;
  const returning=ease((u-start)/span);
  const reach=back?0:ease((u-pickup)/.74);
  const loaded=u>=pickup&&u<drop;
  const lift=(to===353&&(index||back)?29:17)*Math.sin(Math.PI*returning)
    +(to===353?33:19)*Math.sin(Math.PI*reach);
  const toolX=mix(prev,next,riseAcross(returning))+(to-from)*riseAcross(reach);
  const toolY=329+(to===353?37*((back||index?1-returning:0)+reach):0)-lift;
  let jaws=1;
  for(const at of times)jaws-=ease((u-at+.82)/.08)-ease((u-at)/.09);
  return {count,carrying:loaded?index:-1,toolX,toolY,jaws};
}
// One pose drives the guest's hands, the dish and the cook's serving tool.
// The plate leaves through the side passage, not back over the food.
export function service(q,t){
  const {u,kitchen,pause,look,order,aisle=0,rest,until}=mealClocks[q](t);
  const {portions}=order;
  const travel=ease(u/2.25),turn=ease((u-6.06)/.87),leave=ease((u-6.99)/1.69);
  const x=416+105*(1-travel+leave)+35*aisle;
  const distance=105*(travel+leave),stride=(distance/35+aisle)*Math.PI;
  const sit=ease((u-setDown)/.85)-ease((u-15.25)/.86);
  const table=ease((u-8.68)/.27)-ease((u-16.12)/.55);
  // The diner walks diagonally from the rear counter to the nearer table.
  const depth=20*(1-travel+leave);
  const bob=depth-3*Math.sin(stride)**2+sit*16;
  const times=bites[q],index=Number(u>=times[1])+Number(portions===3&&u>=times[2]);
  const age=ramp((u-times[index])/(times[index+1]-times[index]));
  const eat=ease(age/.36)-ease((age-.52)/.45);
  const taken=index+Number(age>0);
  const px=x-63+119*turn,py=366+bob-16*sit-15*Math.sin(Math.PI*turn)+19*table;
  // Load one piece per trip. A piece belongs to the board, the tongs
  // or the guest, never two of those at once.
  const stocking=u>=7;
  const transferPose=stocking?transfer(kitchen,order.refill,138,259,8.72,order.refill.at(-1)+.83)
    :transfer(u,order.serve,259,353,1.65,order.serve.at(-1)+.91);
  const {count,carrying}=transferPose;
  // Put the tips on the clear side of the counter between orders.
  // Lift them over the food on both the outward and the return arc.
  const park=stocking?ease((kitchen-14.6)/1.1):1-ease((u-.1)/1.17);
  const toolX=transferPose.toolX+48*park;
  const toolY=transferPose.toolY+5*park-18*Math.sin(Math.PI*park);
  const jaws=transferPose.jaws*(1-park);
  const delivered=stocking?portions:count,restocked=stocking?count:0;
  const trayX=-5+143*(ease((u-6.25)/1.65)-ease((kitchen-14.97)/1.65));
  const open=ease((u-8.18)/.88)-ease((kitchen-13.74)/.99);
  // Follow the work with the torso; the wrist rotates a rigid pair of tongs.
  // Take a stance for each tray instead of skating with every return.
  const serve=ease((u-1.76)/.95)-ease((u-5.75)/1.12);
  const cross=ease((u-2.78)/2.9)-ease((u-5.75)/1.12);
  const prep=ease((u-7.7)/1.6)-ease((kitchen-13.56)/1.35);
  // Rest the tongs on the side rack first. Wipe the empty pass,
  // not the food. Walk back and re-grip before the next order starts.
  const stow=ease(rest/.77)*ease((until-1.34)/.85);
  const away=ease((rest-.89)/1.54)*ease((until-2.32)/1.47);
  const clean=ease((rest-2.57)/.59)*ease((until-4)/.62);
  const wipe=ease((rest-3.2)/3.73)+ease((until-5)/3.1);
  const station=218+40*serve+21*cross-27*prep+.17*(toolX-259);
  const chef=station-62*away+7*clean*Math.sin(wipe*Math.PI*4);
  // Pivot the tongs about the food, not a fixed spot on the grill.
  // Reach left with the tool rather than crossing the free arm.
  const sx=chef+15;
  const lateral=38*Math.tanh((toolX-station-20)/41);
  const gripX=toolX-lateral;
  const gripY=mix(Math.max(287,toolY-9-Math.sqrt(46*46-lateral*lateral)),316,stow);
  const handX=mix(gripX,sx-2-15*clean*Math.cos(wipe*Math.PI*4),away);
  const handY=mix(gripY,309+16*clean,away)-11*Math.sin(Math.PI*away);
  const sy=280+.5*Math.sin(t*1.5+q+1);
  const depthReach=Math.sqrt(Math.max(0,53*53-(handX-sx)**2-(handY-sy)**2));
  const server=joint(sx,sy,handX,handY,-.35,Math.min(33,depthReach),27);
  // Leave the utensil on the near rim until seated. Between bites return to
  // the NEXT piece, not the previous one. The last return parks the utensil.
  const hold=ease((u-9.27)/.36)-ease((u-15.04)/.45);
  const ready=ease((u-9.63)/(times[0]-9.63));
  const nod=ease((age-.15)/.21)-ease((age-.51)/.29);
  const chew=ease((age-.31)/.06)-ease((age-.45)/.07);
  const settle=u>times[0]?ease(pause/.22)*(1-ease((pause-.8)/.38)):0;
  const jaw=settle*(.8-.8*Math.cos(pause*(11+.7*q)))+(ease((age-.49)/.1)-ease((age-.85)/.14))*(1-Math.cos((age-.49)*Math.PI*9));
  const glance=sit*(1-ease((age-.21)/.14)+ease((age-.63)/.23));
  const mouthX=x+18+7*nod,mouthY=318+bob+5*nod;
  const restX=573,restY=415;
  const current=px+(index-1)*20;
  const returning=ease((age-.52)/.45);
  const last=index===portions-1;
  const destX=last?restX:current+20,destY=last?restY:py-8;
  const baseX=mix(mix(restX,current,ready),destX,returning);
  const baseY=mix(mix(restY,py-8,ready),destY,returning);
  const arc=Math.sin(Math.PI*eat);
  const tipX=mix(baseX,mouthX,eat)+arc*(age<.52?2:-3);
  const tipY=mix(baseY,mouthY,eat)-(10+index)*arc-9*Math.sin(Math.PI*ready);
  // Rotate through depth: the projected handle shortens as it turns
  // toward the viewer. The food never pivots around the wrist.
  const length=[24,24,22,29][q];
  const forkX=tipX+length*mix(-.98,.78,eat);
  const forkY=tipY+length*mix(-.18,.52,eat)+12*arc;
  const pinch=(ease((u-9.63)/(times[0]-9.63))*(1-ease((u-times[0]+.16)/.16)))
    +(ease((age-.45)/.15)-ease((age-.87)/.13));
  const face=turn*2-1;
  const hands=[-1,1].map(k=>{
    // Grip the underside, not the food. The far arm is foreshortened.
    const carryX=px-24*face+k*(27-15*face*face);
    const wx=mix(carryX,k<0?forkX:552,k<0?hold:sit);
    const wy=mix(py+7-3*k*face,k<0?forkY:393,k<0?hold:sit);
    const sx=x+k*(17-10*face*face)+nod*4+3*glance;
    // Turn the tray out into the aisle; the forearms point forwards
    // through the head-on pose, then tuck back in as the body turns.
    const front=1-face*face;
    const z=mix(17+6*k*face,30,front);
    // Tuck the far elbow behind the plate rather than aiming along
    // the shoulder-to-wrist ray and losing the projected forearm.
    const pole=k*(mix(1.3,2,front)-1.4*(1+k*face))*(k<0?1-eat:1);
    return joint(sx,341+bob,wx,wy,pole,z);
  });
  return {u,kitchen,clock:t,diner:order.diner,aisle,x,depth,bob,px,py,turn,stride,sit,table,eat,taken,age,toolX,toolY,
    chef,stow,away,clean,gripX,gripY,trayX,open,stocking,restocked,delivered,portions,carrying,park,jaws,server,hands,
    index,hold,look,tipX,tipY,forkX,forkY,nod,chew,jaw,glance,pinch,length};
}
// Two fixed segments scaled to each character. Bend down and out in 3D, then project;
// the near and far elbows keep their sides through the diner's turn.
function joint(sx,sy,wx,wy,bx,z,len=33){
  const dx=wx-sx,dy=wy-sy,d2=dx*dx+dy*dy+z*z;
  const by=1,bz=-(bx*dx+dy)/z;
  const h=Math.sqrt(Math.max(0,len*len-d2/4)/(bx*bx+by*by+bz*bz));
  return {sx,sy,ex:sx+dx/2+h*bx,ey:sy+dy/2+h*by,ez:z/2+h*bz,wx,wy,z};
}
function sleeve(a,j,color,skin){
  const {oval}=a,{sx,sy,ex,ey,wx,wy}=j;
  const w=color==='#fff5df'?11:14;
  a.sleeveTo(sx,sy,ex,ey,wx,wy,color,skin,w);
  oval(skin,wx,wy,w*.44,w*.4);
}
function riseAcross(t){return t*.75+.25*ease((t-.09)/.82)}
// The arm aims in table coordinates. When the dish is lifted, the
// parked utensil inherits the same translation as the rim, in both aisles.
export function cutlery(g){
  if(g.table===1)return g;
  const dx=g.px-577,dy=g.py-405;
  return {tipX:g.tipX+dx,tipY:g.tipY+dy,forkX:g.forkX+dx,forkY:g.forkY+dy};
}
function guest(a,q,g){
  const {at,box,oval,path,grad}=a;
  const {x,depth,bob,stride,turn,px,py,sit,taken,age}=g;
  const id=g.diner;
  const shirt=['#328888','#cc5e49','#5575bb','#a35276'][id];
  const skin=['#f8bd90','#d4926b','#edac75','#ffcea7'][id];
  const facing=2*turn-1;
  oval('#120c1f69',x,459+depth,41,7);
  for(const k of [-1,1]){
    // At each half-stride one shoe stays planted. Swing only the opposite shoe.
    const step=g.aisle||stride/Math.PI,last=g.aisle?6:5;
    const n=Math.min(last,Math.floor(step)),phase=step-n;
    const moving=(n%2===0?1:-1)===k;
    const station=i=>416+35*Math.abs(Math.min(6,Math.max(0,i))-3);
    const anchor=i=>g.aisle?(i===0?521:i===last?766:521+35*(i+.5)):
      i===0||i===last?521:i===2||i===3?416:(station(i)+station(i+1))/2;
    const toe=10*k+(moving
      ?mix(n===0?521:anchor(n-1),n===last?anchor(last):anchor(n+1),ease(phase))
      :anchor(n));
    const foot=455-(moving?9*Math.sin(Math.PI*phase):0);
    const ground=g.aisle?20:20*(toe-10*k-416)/105;
    path('#222038',[x+9*k,391+bob,mix(x+9*k,toe,.52)+facing*(4+(455-foot)*.56)+sit*17,423+depth,toe,foot+ground],15);
    const center=toe+3.5*facing,half=4.5+3*facing*facing;
    path('#e5dad2',[center-half,foot+ground,center+half,foot+ground],7);
  }
  // A seated glance turns the head, not the planted shoes.
  const face=facing-.84*g.look;
  const near=turn>.5?0:1;
  const far=g.hands[1-near],j=g.hands[near];
  at(x,0,1,()=>{
    const hair=['#342233','#251f29','#48303c','#271e24'][id];
    const headX=7*g.nod+2*g.glance-3*g.look,headY=5*g.nod+g.glance-2*g.look;
    if(id%2===0)oval(hair,headX-face*14,313+bob+headY,16,30);
    // Lead the bite with the upper chest, pivoting about the seated hips.
    a.ctx().save();
    a.ctx().transform(1,0,-4*g.nod/60,1,4*g.nod*(389+bob)/60,0);
    box(grad(330,66,shirt,shirt,'#23364b'),-24,329+bob,48,68,12);
    path('#ffffff45',[-15,337+bob,-3,345+bob,15,333+bob],2);
    box(skin,-8,316+bob,16,18,4);
    path('#ffefdbaf',[-13,332+bob,0,343+bob,13,332+bob],2.4);
    path('#171d3745',[-18,379+bob,-6,374+bob,14,379+bob,-8,377+bob]);
    if(id%2){
      path('#efe6e790',[0,344+bob,0,379+bob],1.6);
      for(let j=0;j<3;j++)oval('#ebe5d7',4,348+bob+j*11,1.35);
    }else{
      path('#efcc84',[-12,333+bob,0,352+bob,13,333+bob],1.2);
      oval('#ffe7a4',0,352+bob,2.6,3.2);
    }
    a.ctx().restore();
    at(headX,headY,1,()=>{
      const blink=1-Math.pow(Math.max(0,Math.cos(g.clock*Math.PI*10/cycle+q)),160);
      oval(skin,face*4,305+bob,20,24);
      oval(hair,-face*2,291+bob,22,15);
      path('#ffffff35',[-14,288+bob,-6,283+bob,3,282+bob],2.4);
      const ctx=a.ctx();
      for(const side of [-1,1]){
        const ear=face*4+side*(19-6*face*face);
        ctx.save();ctx.globalAlpha*=1-ease(side*face/.55);
        // Fade the far temple out. A single lock interpolated from
        // left to right would pass through both eyes during a turn.
        oval(hair,side*(19-4*face*face),304+bob,4+4*Math.abs(face),16);
        oval(skin,ear,310+bob,4,5);
        oval('#ac434552',ear,310+bob,2.1,2.8);
        if(id%2===0)oval('#fff3af',ear,315+bob,1.6,2.1);
        ctx.restore();
      }
      for(const side of [-1,1]){
        ctx.save();ctx.globalAlpha*=ease((face*side+.75)/.4);
        const ex=face*9+6*side,ey=307+bob+2*g.glance;
        path(hair,[ex-3.7,ey-5,ex,ey-6-g.chew,ex+3,ey-5],1.5);
        oval('#cc554b48',ex-1,ey+5,4,1.9);
        oval('#272337',ex,ey,2,.6+2.4*blink);
        if(blink>.6)oval('#fffbdf',ex+.5,ey-1,.7);
        if(q===1){
          box('#4fa9c43a',ex-5,ey-3,10,7,2);
          path('#423042',[ex-5,ey-3,ex+5,ey-3,ex+4,ey+4,ex-4,ey+4,ex-5,ey-3],1.2);
        }
        ctx.restore();
      }
      oval(skin,face*22,312+bob,4,3);
      const lip=318+bob+g.jaw;
      path('#963b39',[face*15-4,lip,face*15,lip+.6+g.chew,face*15+4,lip],1.6);
      if(g.chew)oval('#742b32',16,318+bob,4,3*g.chew);
    });
  });
  // Both hands support the same dish from beneath. The dish itself
  // masks the arms, including the instant the nearer shoulder changes.
  sleeve(a,far,shirt,skin);
  tables[q](512,384);
  if(!g.table)sleeve(a,j,shirt,skin);
  const {index,hold}=g;
  const {tipX,tipY,forkX,forkY}=cutlery(g);
  if(g.table)oval('#49261455',px+1,py+5,45*g.table,12*g.table);
  plates[q](px-50,py-13);
  for(let i=taken;i<g.delivered;i++)oval('#66311766',px+20*(i-1),py+1,10,3);
  if(age>0&&age<.16)oval('#66311766',px+20*(index-1),py+1,10*(1-ease(age/.16)),3);
  food(q,px,py,taken,g.delivered);
  // Draw the utensil through the grip. The chopsticks meet at the
  // fingers and open only after letting go of the sushi.
  const dx=(forkX-tipX)/g.length,dy=(forkY-tipY)/g.length;
  if(q===3){
    for(const k of [-1,1]){
      const gap=k*(3+5*g.pinch);
      const gx=forkX-dy*k*1.8,gy=forkY+dx*k*1.8;
      path('#562914',[tipX-gap*dy,tipY+gap*dx,gx,gy,
        forkX+dx*12-dy*k*2,forkY+dy*12+dx*k*2],3);
      path('#ffcc82',[tipX-gap*dy,tipY+gap*dx,gx,gy],1.4);
    }
  }else{
    const metal=q===2?'#ffe2a3':'#edf2f2';
    path('#535b69',[tipX+dx*6,tipY+dy*6,forkX+dx*6,forkY+dy*6],4);
    path(metal,[tipX+dx*6,tipY+dy*6,forkX+dx*6,forkY+dy*6],2);
    for(const k of [-2,0,2])path(metal,[tipX-k*dy,tipY+k*dx,tipX+7*dx,tipY+7*dy],1.6);
  }
  if(age>0&&age<.48){
    const size=1-.32*ease(age/.36)-.68*ease((age-.36)/.12);
    if(size>0)at(tipX,tipY+8*size,size,()=>servings[q][index](-14,-36));
  }
  if(g.table)sleeve(a,j,shirt,skin);
  // Curl the thumbs over the near edge, following its ellipse. Release
  // when the plate comes to rest, not halfway through the seated pose.
  if(g.table<1)for(const hand of g.hands){
    const dx=hand.wx-px;
    const rim=py+13*Math.sqrt(Math.max(0,1-(dx/45)**2));
    const tuck=1-g.table;
    path(skin,[hand.wx,hand.wy,hand.wx,rim+2],7*tuck);
    oval(skin,hand.wx,rim+2,5.4*tuck,3.7*tuck);
    for(const finger of [-1,1]){
      const fx=hand.wx+finger*1.65*tuck;
      path('#75382766',[fx,rim+2*tuck,fx-.5,rim+4.5*tuck],.8*tuck);
    }
    oval(skin,hand.wx-dx*.08,rim-1,4.6*tuck,2.4*tuck,-dx*.012);
  }
  if(hold){
    path('#69412d',[j.wx-4*dx,j.wy-4*dy,j.wx+4*dx,j.wy+4*dy],2*hold);
    a.fingers(j.wx,j.wy,Math.atan2(-dx,dy),skin);
  }
}
// The hatch wall masks the kitchen end of the rail. A hinged arm lifts
// the cover; the server and portion follow the same point during transfer.
function hatch(a,q,g){
  const {oval,path,box}=a,c=a.ctx(),{trayX:x,open}=g;
  if(x<10)return;
  c.save();c.beginPath();c.rect(62,200,153,150);c.clip();
  oval('#291c2a9c',x,336,50,10);oval('#69727f',x,331,49,9);
  oval('#e3e9e5',x,328,48,8);oval('#747f80',x,328,43,5);
  if(open>0)food(q,x,329,g.restocked+Number(g.carrying>=0),g.portions);
  const lx=x-19*open,ly=334-59*open;
  path('#676f78',[x-43,330,x-43,285,lx,ly-50],5);
  oval('#bec7c7',x-43,285,5,5);
  oval('#34394777',lx,ly,48,7);
  const metal=c.createLinearGradient(lx-46,0,lx+46,0);
  ['#5c6272','#fffce9','#adbdc5','#5a6882','#eedebf'].forEach((v,i)=>metal.addColorStop(i/4,v));
  c.beginPath();c.ellipse(lx,ly,46,43,0,Math.PI,2*Math.PI);c.fillStyle=metal;c.fill();
  oval('#e3eaec',lx,ly,47,4);oval('#81939e',lx,ly+2,47,2);
  box('#443744',lx-3,ly-49,6,9);oval('#b8894e',lx,ly-49,8,4);

  c.restore();
}
export function live(a,q,t,left,right){
  a.ctx().translate(-inset,0);left+=inset;right+=inset;
  const {oval,path,glow,person}=a;
  const g=service(q,t),{u,x,chef,toolX,toolY}=g;
  if(right>100&&left<390){
    const check=ease((u-5.5)/.33)-ease((u-6.4)/.52);
    const aim=mix(Math.tanh((toolX-chef)/42),.24+.64*Math.sin(.51*t+q*2.3),g.park);
    person(chef,380,1,'#fff5de',q+1,t,{chef:true,look:mix(aim+(1-aim)*check,(g.server.wx-chef)/35,g.away),
      down:mix((1-.74*g.park)*(1-check)*Math.min(2,(toolY-245)/40),1.68,g.clean),lean:0,smile:check*.52});
  }
  counters[q](0,300);
  if(left<215)hatch(a,q,g);
  if(right>190&&left<340&&!q){
    const heat=Math.max(0,1-Math.abs(u-1.82)*1.55);
    if(heat){
      glow('#ff9e00aa',259,314,91*heat);
      const c=a.ctx();
      c.save();c.globalAlpha=.88*heat;
      oval('#ff7f2999',260,338,62,8);
      for(let i=0;i<10;i++){
        const phase=t*(11+i%4)+i*2.35;
        const sx=214+i*10,h=heat*(34+17*Math.sin(phase)+20*Math.sin(i*.35));
        const bend=10*Math.sin(phase*.75)+4;
        c.beginPath();c.moveTo(sx-7,331);
        c.bezierCurveTo(sx-14,315,sx+bend,329-h*.55,sx+bend,327-h);
        c.bezierCurveTo(sx+bend-2,332-h*.45,sx+18,317,sx+6,331);
        c.fillStyle=i%3?'#ff7022bb':'#ff9b16cd';c.fill();
        oval('#fff394cc',sx,327-h*.15,4,3+h*.21,.13);
        const ember=(t*2+i*.37)%1;
        oval('#ffe89a',sx+ember*bend,320-ember*78,1-ember,2*(1-ember));
      }
      c.restore();
    }
    for(let i=0;i<6;i++){
      const age=(t*.56+i*.27)%1;
      const strength=1-ease((u-3.8)/1.2)+ease((g.kitchen-refills[0])/1.5);
      if(strength)oval('rgba(255,243,218,'+(.18*strength*(1-age))+')',256+24*Math.sin(i*3+age*2),311-age*59,4+age*9,6+age*7);
    }
  }
  // Keep the table even when its diner is behind the partition.
  if(right>Math.min(510,x-120))guest(a,q,g);
  if(right>644){
    a.box('#3a2628',644,198,48,293);
    for(let k=0;k<4;k++)a.box('#825038',648+k*11,202,5,285);
    a.box('#253e3d',647,245,42,71,4);
    a.text('#ffeab7','餐盤',668,262,14);a.text('#ffeab7','回收',668,280,14);
    path('#ffeab7',[656,299,679,299,673,294],2);
    a.box('#412323',641,487,51,8,2);
  }
  if(right>90&&left<410){
    if(g.stocking){
      food(q,259,329,0,g.restocked);
      food(q,259,329,g.portions);
    }else food(q,259,329,g.delivered+Number(g.carrying>=0));
    if(g.carrying>=0)servings[q][g.carrying](toolX-14,toolY-36);
    const {gripX:hx,gripY:hy}=g;
    a.box('#27242a',266,312,57,5,2);
    a.box('#d8c4a2',267,313,54,2,1);
    if(g.clean){
      const {wx,wy}=g.server;
      a.box('#669d9c',wx-15*g.clean,wy+1,30*g.clean,6,2);
      a.box('#cbfcf0',wx-13*g.clean,wy+1,26*g.clean,2);
    }
    const skin=['#edaa7d','#ffca92','#bd734d','#f9bc93'][(q+1)%4];
    sleeve(a,g.server,'#fff5df',skin);
    for(const k of [-1,1]){
      const tx=toolX+k*(9+6*g.jaws);
      path('#303747',[hx,hy,tx,toolY-15,tx,toolY-7],4);
      path('#d8e4ea',[hx,hy-1,tx,toolY-16,tx,toolY-8],1.8);
    }
    path('#412839',[hx-3,hy-2,hx+6,hy+4],8);
    a.fingers(g.server.wx,g.server.wy,(1-g.away)*Math.atan2(hx-toolX,toolY-hy),skin,-1);
  }
}

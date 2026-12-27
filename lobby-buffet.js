export const sky='#29182a',floor='#332335',accent='#ffdc91',pad=12;
// Center the complete counter-to-table path in a narrow portrait view.
const inset=52;
const cycle=18,offset=[0,4,9.7,14];
const arrivals=[3.05,4.36,5.67],refills=[10.56,12.11,13.66];
const handoff=arrivals[2],setDown=8.95,firstBite=10.2,biteTime=1.6;
export const cues=[[cycle,1.35,'flame',259-inset],...offset.flatMap((dt,q)=>
  [...arrivals,setDown,firstBite+biteTime,firstBite+2*biteTime,16.12].map(at=>
    [cycle,(at+cycle-dt)%cycle,'plate',q*640+(at<=handoff?353:577)-inset]))];
// Three separate portions: what leaves on the fork is no longer on the plate.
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
  servings[q]=[0,1,2].map(i=>a.layer(28,44,()=>{a.ctx().translate(14,36);portion(a,q,i)}));
  tables[q]=a.layer(124,110,()=>{
    oval('#1a112678',65,90,58,7);
    box('#46313b',59,30,12,58);
    oval('#bd905b',65,86,33,5);
    box('#885636',9,21,112,15,6);
    oval('#66432e',65,32,56,13);
    oval('#fff0cf',65,21,56,16);
    oval('#c18350',65,21,48,13);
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
    box(col,x,250,16,35,4);box(col,x+4,237,8,19);box('#ffe6b3',x,259,16,15);
    for(let j=0;j<5;j++)oval('#ffe9ca',x,205-j*4,13,2.5);
  }
  box('#1c2632',176,131,288,68,8);
  text('#ffdaa1',['炙燒牛排','現流海鮮','甜點工房','握壽司'][q],320,155,26);
  text('#edaf6d',['FIRE   &   SALT','ON   ICE','PÂTISSERIE','SUSHI   BAR'][q],320,183,13);
  for(const x of [80,560]){
    box('#28172d',x-2,0,4,155);path('#ca8150',[x-13,125,x+13,125,x+40,166,x-40,166]);
    oval('#fff4ca',x,165,40,6);glow('#ffb94999',x,176,94);
  }
  box('#342131',0,311,640,66);
  // Continuous tiled floor, visible between the kitchen and the banquette.
  box(grad(377,303,'#876450','#be9470','#573947',floor),0,377,640,303);
  for(const y of [379,400,430,470,525,602])path('#ffe2b64a',[0,y,640,y],1.5);
  for(let i=0;i<=10;i++)path('#3e27394f',[i*64,377,i*100-180,680],1.4);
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
  const index=Math.min(2,count),drop=times[index],pickup=drop-.74;
  const back=count===3;
  const start=back?drop+.09:index?times[index-1]+.09:home;
  const span=(back?end:pickup-.08)-start;
  const prev=back?to+20:index?to+(index-2)*20:259;
  const next=back?259:from+(index-1)*20;
  const returning=ease((u-start)/span);
  const reach=back?0:ease((u-pickup)/.74);
  const loaded=u>=pickup&&u<drop;
  const lift=(index||back?34:18)*Math.sin(Math.PI*returning)+39*Math.sin(Math.PI*reach);
  const toolX=mix(prev,next,riseAcross(returning))+(to-from)*riseAcross(reach);
  const toolY=329+(to===353?37*((back||index?1-returning:0)+reach):0)-lift;
  let jaws=1;
  for(const at of times)jaws-=ease((u-at+.82)/.08)-ease((u-at)/.09);
  return {count,carrying:loaded?index:-1,toolX,toolY,jaws};
}
// One pose drives the guest's hands, the dish and the cook's serving tool.
// Both endpoints are the same standing pose with an empty plate.
export function service(q,t){
  const u=(t+offset[q])%cycle;
  const travel=ease(u/2.25),turn=ease((u-6.06)/.87)-ease((u-16.8)/1.12),leave=ease((u-6.99)/1.69);
  const x=416+105*(1-travel+leave);
  const distance=105*(travel+leave),stride=distance*Math.PI/35;
  const sit=ease((u-setDown)/.85)-ease((u-15.25)/.86);
  const table=ease((u-8.68)/.27)-ease((u-16.12)/.55);
  // The diner walks diagonally from the rear counter to the nearer table.
  const depth=20*(1-travel+leave);
  const bob=depth-3*Math.sin(stride)**2+sit*16;
  const bite=ramp((u-firstBite)/(3*biteTime))*3,age=bite%1;
  const eat=ease(age/.36)-ease((age-.50)/.35);
  const taken=Math.ceil(bite);
  const px=x-63+119*turn,py=366+bob-16*sit-9*Math.sin(Math.PI*turn)+19*table;
  // Load one piece per trip. A piece belongs to the board, the tongs
  // or the guest, never two of those at once.
  const stocking=u>=7;
  const transferPose=stocking?transfer(u,refills,138,259,8.72,14.49)
    :transfer(u,arrivals,259,353,1.65,6.58);
  const {count,carrying,toolX,toolY,jaws}=transferPose;
  const delivered=stocking?3:count,restocked=stocking?count:0;
  const trayX=-5+143*(ease((u-6.25)/1.65)-ease((u-14.97)/1.65));
  const open=ease((u-8.18)/.88)-ease((u-13.74)/.99);
  const chef=220+55*(ease((u-2.12)/3.1)-ease((u-5.7)/1.23))
    +.18*(toolX-259)-41*(ease((u-7.65)/1.65)-ease((u-13.5)/1.45));
  return {u,x,depth,bob,px,py,turn,stride,sit,table,eat,taken,age,toolX,toolY,
    chef,trayX,open,stocking,restocked,delivered,carrying,jaws};
}
function riseAcross(t){return ease((t-.13)/.73)}
function guest(a,q,g){
  const {at,box,oval,path,grad}=a;
  const {x,depth,bob,stride,turn,px,py,sit,eat,taken,age}=g;
  const shirt=['#328888','#cc5e49','#5575bb','#a35276'][q];
  const skin=['#f8bd90','#d4926b','#edac75','#ffcea7'][q];
  const face=2*turn-1;
  oval('#120c1f69',x,459+depth,41,7);
  for(const k of [-1,1]){
    // At each half-stride one shoe stays planted. Swing only the opposite shoe.
    const step=stride/Math.PI, n=Math.min(5,Math.floor(step)), phase=step-n;
    const moving=(n%2===0?1:-1)===k;
    const station=i=>416+35*Math.abs(Math.min(6,Math.max(0,i))-3);
    const anchor=i=>i===0||i===5?521:i===2||i===3?416:(station(i)+station(i+1))/2;
    const toe=10*k+(moving
      ?mix(n===0?521:anchor(n-1),n===5?521:anchor(n+1),ease(phase))
      :anchor(n));
    const foot=455-(moving?9*Math.sin(Math.PI*phase):0);
    const ground=20*(toe-10*k-416)/105;
    path('#222038',[x+9*k,391+bob,mix(x+9*k,toe,.52)+face*(4+(455-foot)*.56)+sit*17,423+depth,toe,foot+ground],15);
    path('#e5dad2',[toe-4*face,foot+ground,toe+11*face,foot+ground],7);
  }
  at(x,0,1,()=>{
    const hair=['#342233','#251f29','#48303c','#271e24'][q];
    if(q%2===0)oval(hair,-face*14,313+bob,16,30);
    box(grad(330,66,shirt,shirt,'#23364b'),-24,329+bob,48,68,12);
    path('#ffffff45',[-15,337+bob,-3,345+bob,15,333+bob],2);
    box(skin,-8,316+bob,16,18,4);
    oval(skin,face*4,305+bob,20,24);
    oval(hair,-face*2,291+bob,22,15);
    oval(hair,-face*15,304+bob,8,16);
    for(const side of [-1,1])if(face*side>-.55)oval('#272337',face*9+6*side,307+bob,2,3);
    oval(skin,face*22,312+bob,4,3);
    path('#963b39',[face*11,318+bob,face*15,320+bob,face*18,318+bob],1.6);
  });
  // Table rim in front of the lap, behind the arms and plate.
  tables[q](512,384);
  // Set the plate down before sitting. The fork lifts one portion at a time.
  const piece=px-20+20*(Math.max(0,taken-1)+(taken<3?ease((age-.85)/.15):0));
  const tipX=mix(piece,x+17,eat),tipY=mix(py-8,318+bob,eat);
  for(const k of [-1,1]){
    const reach=k===-1?sit:0;
    const palm=mix(px+19*k,tipX+10,reach)-sit*(k===1?32:0);
    const handY=mix(py+7,tipY+12,reach)+sit*(k===1?7:0);
    const elbow=x+k*16+face*28-sit*(k===1?17:0);
    path(skin,[elbow,374+bob,palm,handY],12);
    path(shirt,[x+16*k,341+bob,elbow,373+bob],17);
    oval(skin,palm,handY,10,7);
  }
  plates[q](px-50,py-13);
  food(q,px,py,taken,g.delivered);
  if(sit){
    const c=a.ctx();c.save();c.globalAlpha*=sit;
    path('#dcddec',[tipX,tipY,tipX+16,tipY+19],3);
    if(age>0&&age<.39){
      const size=(1-.58*eat)*(1-ease((age-.32)/.07));
      if(size>0)at(tipX,tipY+8*size,size,()=>servings[q][taken-1](-14,-36));
    }
    c.restore();
  }
}
// The hatch wall masks the kitchen end of the rail. A second cook lifts
// the cover; the server and portion follow the same point during transfer.
function hatch(a,q,g){
  const {oval,path,box}=a,c=a.ctx(),{trayX:x,open}=g;
  if(x<10)return;
  c.save();c.beginPath();c.rect(62,200,153,150);c.clip();
  oval('#291c2a9c',x,336,50,10);oval('#69727f',x,331,49,9);
  oval('#e3e9e5',x,328,48,8);oval('#747f80',x,328,43,5);
  if(open>0)food(q,x,329,g.restocked+Number(g.carrying>=0));
  const lx=x-19*open,ly=334-59*open;
  path('#e7e5d8',[54,265,78,285-36*open,lx,ly-50],13);
  path('#b4bdbe',[54,271,78,291-36*open,lx,ly-45],2);
  oval('#34394777',lx,ly,48,7);
  const metal=c.createLinearGradient(lx-46,0,lx+46,0);
  ['#5c6272','#fffce9','#adbdc5','#5a6882','#eedebf'].forEach((v,i)=>metal.addColorStop(i/4,v));
  c.beginPath();c.ellipse(lx,ly,46,43,0,Math.PI,2*Math.PI);c.fillStyle=metal;c.fill();
  oval('#e3eaec',lx,ly,47,4);oval('#81939e',lx,ly+2,47,2);
  box('#443744',lx-3,ly-49,6,9);oval('#b8894e',lx,ly-49,8,4);
  oval('#f4d7ae',lx-3,ly-52,9,6);
  c.restore();
}
export function live(a,q,t,left,right){
  a.ctx().translate(-inset,0);left+=inset;right+=inset;
  const {oval,path,glow,person}=a;
  const g=service(q,t),{u,x,chef,toolX,toolY}=g;
  if(right>100&&left<390)person(chef,380,1,'#fff5de',q+1,t,'chef');
  counters[q](0,300);
  if(left<215)hatch(a,q,g);
  if(right>190&&left<340&&!q){
    const heat=Math.max(0,1-Math.abs(u-1.82)*1.55);
    if(heat){
      glow('#ff9e00aa',259,314,91*heat);
      for(let i=0;i<11;i++){
        const sx=219+i*8,h=heat*(51+24*Math.sin(t*15+i*1.36));
        path(i%2?'#ff6618ee':'#ffd040ef',[sx-7,333,sx-2,315,sx+Math.sin(i+t*10)*12,320-h,sx+8,333]);
      }
    }
    for(let i=0;i<6;i++){
      const age=(u*.56+i*.27)%1;
      const strength=1-ease((u-3.8)/1.2)+ease((u-refills[0])/1.5);
      if(strength)oval('rgba(255,243,218,'+(.18*strength*(1-age))+')',256+24*Math.sin(i*3+age*2),311-age*59,4+age*9,6+age*7);
    }
  }
  if(right>x-120)guest(a,q,g);
  if(right>90&&left<410){
    if(g.stocking)food(q,259,329,0,g.restocked);
    else food(q,259,329,g.delivered+Number(g.carrying>=0));
    if(g.carrying>=0)servings[q][g.carrying](toolX-14,toolY-36);
    // Keep the wrist near the shoulder, bending the elbow on the return.
    const hx=toolX-34+64*ease((235-toolX)/95),hy=toolY-31;
    const ex=mix(chef+15,hx,.4)+9,ey=Math.max(293,hy+6);
    path('#fff5df',[chef+14,281,ex,ey,hx,hy],14);
    path('#b7b1a5',[ex,ey+5,hx,hy+5],3);
    for(const k of [-1,1]){
      const tx=toolX+k*(9+6*g.jaws);
      path('#303747',[hx,hy,tx,toolY-15,tx,toolY-7],4);
      path('#d8e4ea',[hx,hy-1,tx,toolY-16,tx,toolY-8],1.8);
    }
    path('#412839',[hx-3,hy-2,hx+6,hy+4],8);
    oval('#ecad7f',hx,hy,9,8);
  }
}

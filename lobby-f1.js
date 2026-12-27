export const sky='#11263a',floor='#151c29',accent='#ffb09c',pad=0;
// The 07 covers two laps per service cycle; both straights are continuous.
const lap=16/3;
export const cues=[[16,.15,'brake'],[16,1.1,'air'],[16,1.91,'air'],[16,2.8,'launch'],
  [16,9.36,'pass'],[lap,2.41,'pass'],[lap,.17,'pass']];
const clamp=u=>Math.max(0,Math.min(1,u));
const ease=u=>clamp(u)**2*(3-2*clamp(u));
export function route(t){
  const run=(t+13.2)%16, v=5120/12.4;
  const coast=seconds=>v*seconds**2/3.2;
  const dist=run<1.6?coast(run):run<12.4?v*(run-.8):run<14?5120-coast(14-run):5120;
  const merge=ease((dist-187)/392)*ease((5120-dist-187)/392);
  const speed=clamp(Math.min(run,14-run)/1.6);
  return {dist, merge, speed};
}
const red='#fa422e',lime='#bafd55';
export function back({box,grad,oval,path,rand,text,glow},q){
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
  box('#363f4d',0,281,640,92);
  for(let j=0;j<270;j++)box('#11172940',rand()*640,294+rand()*32,rand()*24,1);
  box('#dfe8f2',0,289,640,3);
  for(let i=0;i<16;i++)box(i%2?red:'#fff',40*i,326,40,8);
  box('#152230',0,334,640,24);
  text('#c5e1fb',['PIT   LANE','TIMING    •    SECTOR  2','START    FINISH','TYRE   SERVICE'][q],320,346,15);
  box('#4a505d',0,358,640,90);
  for(let i=0;i<580;i++)box('#151e2f57',rand()*640,358+rand()*91,1+rand()*13,.7);
  if(q===1||q===3){
    const g=a=>q===1?a:640-a;
    // Open the wall between track and pits only along the slip roads.
    box('#414b57',0,292,640,126);
    for(let i=0;i<15;i++){
      const x=i*45;
      path('#f5f1dc',[g(x),399-95*ease((x+92)/401),g(x+24),399-95*ease((x+116)/401)],3);
    }
    for(let i=0;i<11;i++)box(i%2?'#e33d21':'#eee',g(116+i*25),407,15,4);
    text('#fce9a1',q===1?'PIT EXIT    ↗':'↘    PIT ENTRY',320,389,19);
  }
  if(q===2){
    for(let x=0;x<640;x+=24)box('#7b8b97',x,361,22,65);
    for(let y=0;y<5;y++)for(let j=0;j<3;j++)box((y+j)%2?'#fff':'#222',305+j*9,283+y*9,9,9);
  }
  box('#f9d861',0,438,640,4);
  box(grad(442,238,'#3f4c5b','#1d2936',floor),0,442,640,238);
  for(let j=0;j<14;j++){
    const x=j*48;
    path('#a0b3c215',[x,442,x+21,442,x+40,511,x-15,511]);
  }
  for(let i=0;i<12;i++)path('#98b3d829',[i*54,449,i*87-180,678],2);
  if(q!==2){
    box('#101c30',0,0,640,175);
    for(let i=0;i<8;i++){
      path('#354555',[i*80,40,i*80+80,112,i*80,112,i*80+80,40],5);
      box('#edefff',i*80+4,105,72,4);glow('#87deff66',i*80+38,106,47);
    }
    box(red,0,122,640,6);box('#304357',0,167,640,6);
    text('#f4faff',['07    /    APEX   RACING','LIVE    TELEMETRY','','GARAGE    07'][q],320,149,25);
    for(const x of [35,566]){
      box('#282b38',x,175,39,183);
      for(let i=0;i<6;i++)path('#fce04b',[x,310+i*8,x+37,298+i*8],4);
    }
  }
  if(q===1){
    box('#0a1727',128,179,384,103);
    ['07   APEX     1:28.309','42   NOVA    +0.183','81   DUSK    +1.512'].forEach((s,i)=>text(i?'#fff':lime,s,310,200+30*i,18));
  }
  if(q===3)for(let x=107;x<=520;x+=95)for(let i=0;i<4;i++){
    box('#151928',x,270-i*25,81,24,8);box(i%2?red:'#ffe35e',x,274-i*25,81,4);
  }
  if(!q){
    for(let i=0;i<13;i++){
      const y=399+rand()*25;
      path('#0a102430',[0,y-10,253,y,414,y,640,y-9],2+rand()*4);
    }
    for(let x of [36,586])path('#151b2e61',[x,358,x+22,358,x+72,432,x+14,432]);
    path('#fff',[214,429,214,380,427,380,427,429],3);
    box('#102531',249,179,142,52,7);
  }
}
function wheel({oval,path},x,y,r,roll=0,side='#f3d56c'){
  oval('#10131b',x,y,r);oval(side,x,y,r*.87);oval('#202530',x,y,r*.8);
  oval('#0d1220',x,y,r*.61);
  for(let i=0;i<3;i++){
    const dx=Math.sin(roll+i*Math.PI/3)*r*.55,dy=Math.cos(roll+i*Math.PI/3)*r*.55;
    path('#718092',[x-dx,y+dy,x+dx,y-dy],r*.09);
  }
  oval('#bdc5d5',x,y,r*.19);oval('#2d374e',x,y,r*.1);
}
function car(a,x,y,s,color,num,roll,velocity,service=null){
  const {at,oval,box,path,text,grad}=a;
  at(x,y,s,()=>{
    if(velocity>.6){
      for(let i=0;i<3;i++)box('#d0e9ff40',-95-velocity*(30+14*i),-11-i*11,velocity*(30+14*i),1.5);
    }
    oval('#08102189',0,2,107,6);oval('#081022ae',0,0,90,3);
    box('#131524',-101,-51,9,41);box(color,-107,-52,26,9);
    box('#ff635a',-102,-18,5,5);
    path('#101627',[-94,-10,101,-11,106,-5,-95,-4]);
    path(grad(-51,44,'#fff8ce',color,color,'#201a2d'),[-93,-22,-45,-41,-33,-55,-15,-55,-4,-34,30,-28,98,-16,98,-10,-88,-11]);
    path('#141c27',[-39,-20,-22,-27,61,-19,28,-11,-45,-12]);
    path('#ffefda',[-39,-32,-21,-35,86,-18],2);
    oval('#ffcf2b',11,-40,9);box('#0e253e',10,-44,11,6);
    path('#191b2b',[-6,-32,-3,-48,22,-48,29,-31],4);
    text('#fff',num,-23,-41,13);box(color,86,-15,20,10);
    for(const k of [-1,1]){
      path('#070d17',[k*31,-10,k*65,-21,k*28,-24],3);
      oval('#9b9da4',65*k,-21,9);
      if(!service)wheel(a,65*k,-21,21,roll);
      else{
        const {off,on,rim,fresh}=service;
        // Transfer the old tyre outboard before bringing the new one to the hub.
        if(off<1)wheel(a,k*(65+58*off),-21+35*off,21,roll+k*off,rim);
        if(on>0)wheel(a,k*(72-7*on),14-35*on,21,roll+k*(1-on),fresh);
      }
    }
  });
}
export function live(a,q,t,left,right){
  const {box,text,at,path,oval,person,glow}=a;
  const u=t%16, {dist,merge,speed}=route(t);
  const stop=u>=.8&&u<2.8, crew=ease((u-.31)/.55)-ease((u-2.25)/.48);
  const lift=ease((u-.8)/.2)-ease((u-2.43)/.23);
  const off=ease((u-1.07)/.34),on=ease((u-1.52)/.34);
  const set=Math.floor(t/16)%2, compounds=['#ffdb5d','#f24242'];
  const rim=compounds[set],fresh=compounds[1-set];
  function crossing(x,paint){
    const local=x%2560-q*640;
    for(const px of [local,local-2560,local+2560])if(px>left-175&&px<right+175&&px>-175&&px<815)paint(px);
  }
  for(const [start,col,num] of [[1516,'#4ea2ff','42'],[36,'#14e1c0','81']]){
    const x=start+t*480;
    crossing(x,px=>car(a,px,319,.59,col,num,x*(Math.PI*62/2560),1));
  }
  const visible=right>54&&left<586;
  if(!q&&visible){
    const ready=u>=2.72&&u<4.8;
    text(ready?lime:stop?'#ffcf6a':'#edf6ff',ready?'GO   ››':stop?((u-.8).toFixed(2)+' SEC'):u<.8||u>=15?'BOX  BOX':'ON TRACK',320,205,19);
    for(let i=0;i<5;i++){
      const x=270+i*25,light=ready?lime:stop||u<.8||u>=15?red:'#465263';
      if(ready||stop)glow(light+'90',x,242,14);
      oval(light,x,242,6);
    }
    for(const k of [-1,1]){
      const px=320+k*(195-130*crew),py=382+crew*13;
      oval('#0d1525a8',px+k*14,py+3,39,6,k*.12);
      person(px,py,.79,red,k+2,t,'',k===1);
      box('#fff0d4',px-12,py-65,24,6,1);
      path('#151b29',[px-12,py-84,px-7,py-49,px+9,py-49,px+12,py-84],3);
      oval('#25324a',px,py-106,18,20);box('#80d0df',px-13,py-108,26,7,3);
    }
  }
  crossing(320+dist,px=>car(a,px,420-101*merge-6*lift,1-.41*merge,red,'07',dist*(Math.PI*78/5120),speed,{off,on,rim,fresh}));
  if(q===2||!visible)return;
  if(q){
    person(130,543,1.05,red,2,t,'point');person(243,552,1.08,'#4b6584',1,t,'',true);
    for(let i=0;i<3;i++)wheel(a,412+i*49,493,25);
    return;
  }
  for(const k of [-1,1]){
    const px=320+k*(191-95*crew),py=474-40*crew;
    const gun=34*crew;
    at(px,py,.88,()=>{
      oval('#10172980',0,18,34,6);
      path('#162037',[-25,16,-19,3,1,-8,22,16],13);
      path(red,[-12,1,5,-35,25,-14-gun*.77],19);
      oval('#302939',5,-46,19);box('#83f0ff',6,-48,18,8,3);
      path('#c6d7dc',[25,-14-gun*.77,36,-14-gun*.77],7);
      path('#1b2129',[24,-12-gun*.77,14,7,-15,32,-78,43],3);
      // The spare moves to the hub as the removed wheel rolls out.
      const wheelX=25-34*crew;
      if(off===1)wheel(a,wheelX-22*crew*(1-on),8-15*crew,20,crew*4,rim);
      if(on===0)wheel(a,wheelX+36*crew,8-15*crew,20,crew*4,fresh);
    },k===1);
  }
}

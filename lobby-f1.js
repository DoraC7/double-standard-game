export const sky='#11263a',floor='#151c29',accent='#ffb09c',pad=110;
export const cues=[[12,1.35,'air'],[12,2.15,'air'],[12,3.2,'launch'],[6,5.05,'pass'],[6,2.35,'pass']];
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
  box('#363f4d',0,281,640,92);
  box('#dfe8f2',0,289,640,3);
  for(let i=0;i<16;i++)box(i%2?red:'#fff',40*i,326,40,8);
  box('#152230',0,334,640,24);
  text('#c5e1fb',['PIT   LANE','TIMING    •    SECTOR  2','START    FINISH','TYRE   SERVICE'][q],320,346,15);
  box('#4a505d',0,358,640,90);
  for(let i=0;i<580;i++)box('#151e2f57',rand()*640,358+rand()*91,1+rand()*13,.7);
  box('#f9d861',0,438,640,4);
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
    path('#fff',[214,429,214,380,427,380,427,429],3);
    box('#102531',249,179,142,52,7);
  }
}
function wheel({oval,text},x,y,r){
  oval('#111625',x,y,r);oval('#eb4744',x,y,r*.85);oval('#191e2b',x,y,r*.77);
  oval('#46516a',x,y,r*.53);oval('#171e31',x,y,r*.34);oval('#cddeef',x,y,r*.14);
}
function car(a,x,y,s,color){
  const {at,oval,box,path,text}=a;
  at(x,y,s,()=>{
    oval('#0b10229c',0,1,108,6);
    box('#131524',-101,-51,9,41);box(color,-107,-52,26,9);
    path('#161923',[-94,-10,100,-11,106,-5,-95,-4]);
    path(color,[-93,-22,-45,-41,-32,-52,-16,-52,-4,-34,30,-28,98,-16,98,-10,-88,-11]);
    path('#991839',[-32,-25,61,-20,47,-11,-52,-11]);
    oval('#ffcf2b',11,-40,9);box('#0e253e',10,-44,11,6);
    path('#191b2b',[-6,-32,-3,-48,22,-48,29,-31],4);
    text('#fff','07',-23,-29,15);box(color,86,-15,20,10);
    for(const k of [-1,1])wheel(a,65*k,-21,21);
  });
}
export function live(a,q,t){
  const {box,text,at,path,oval,person}=a;
  // Continuous circuit on the far straight, passing every spectator.
  for(const [start,col] of [[440,red],[1605,'#14e1c0']]){
    const x=(start+t*2560/6)%2560-q*640;
    for(const u of [x-2560,x,x+2560])if(u>-90&&u<730)car(a,u,321,.6,col);
  }
  const u=(t+2)%12,stop=u>=2.8&&u<5.2;
  const lap=(u+6.8)%12;
  const position=320+1280*(1-Math.cos(Math.PI*Math.min(1,lap/9.6)))-640*q;
  function pit(){
    for(const x of [position,position-2560,position+2560])
      if(x>-110&&x<750)car(a,x,419-(stop?4:0),1,red);
  }
  if(q===2){pit();return}
  if(q===1||q===3){
    person(160,422,1.1,red,2,t,'point');person(301,432,1.04,'#4b6584',1,t,'',true);
    for(let i=0;i<3;i++)wheel(a,412+i*49,410,25);
    pit();return;
  }
  const enter=Math.min(1,Math.max(0,(u-2.15)*1.6)),leave=Math.min(1,Math.max(0,(u-4.7)*2));
  const crew=enter-leave;
  text(stop?lime:'#ffce99',stop?((u-2.8).toFixed(2)+'  SEC'):u<2.8?'BOX   BOX':'GO  ››',320,205,20);
  for(let i=0;i<5;i++)oval(i<Math.floor((u-2.8)*2.1)?lime:red,270+i*25,242,6);
  for(const k of [-1,1]){
    const px=320+k*(200-136*crew);
    person(px,382,.79,red,k+2,t,'',k===1);
    oval('#25324a',px,276,18,20);box('#80d0df',px-13,274,26,7,3);
  }
  pit();
  for(const k of [-1,1]){
    const px=320+k*(190-102*crew),py=421-19*crew;
    at(px,py,.86,()=>{
      path('#162037',[-25,20,-19,3,1,-8,22,20],13);
      path(red,[-12,1,5,-35,32,-4],19);
      oval('#302939',11,-42,19);box('#83f0ff',10,-45,21,8,3);
      path('#c6d7dc',[32,-4,44,-4],8);
      wheel(a,42+13*Math.sin(Math.max(0,Math.min(1,(u-3.1)/1.35))*Math.PI),-3,25);
    },k===1);
  }
}

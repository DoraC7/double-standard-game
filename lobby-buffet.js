export const sky='#29182a',floor='#332335',accent='#ffdc91',pad=12;
const cycle=10,offset=[0,2.4,6.1,8.2];
export const cues=[[cycle,1.35,'flame'],...offset.map((dt,q)=>[cycle,(4.15+cycle-dt)%cycle,'plate',q*640+353])];
function dish(a,type,x,y,s,food=true,plate=true){
  const {at,oval,box,path}=a;
  at(x,y,s,()=>{
    if(plate){oval('#513a3a77',0,4,49,15);oval('#ffeed8',0,0,48,14);oval('#dbc7af',0,0,39,10)}
    if(!food)return;
    if(type===0){
      oval('#6b3020',0,-5,32,11,-.05);oval('#bd5831',0,-9,30,10);
      for(let j=-2;j<=2;j++)path('#713324',[j*9-5,-15,j*9+4,-3],3);
      oval('#ffe082',-7,-13,7,4);
    }else if(type===1){
      for(const k of [-1,1]){
        for(let i=0;i<4;i++)path('#d94920',[k*10,-6,k*(21+i*4),-10+i*4,k*(24+i*4),1+i*2],3);
        path('#f16823',[k*13,-11,k*29,-23],6);oval('#fb5522',k*31,-24,9,6);
        path('#812e1b',[k*36,-29,k*31,-25],2);
      }
      oval('#fd612d',0,-10,18,12);oval('#ffb049',0,-13,14,6);
      for(let i of [-6,6])oval('#422b30',i,-20,2);
    }else if(type===2){
      for(let i=-1;i<=1;i++){
        box('#fff4b2',i*22-10,-21,20,22,3);box('#5d2827',i*22-10,-16,20,6);
        box('#733032',i*22-10,-23,20,6,3);oval('#ff3245',i*22,-27,5,6);
      }
    }else{
      for(let i=-1;i<=1;i++){
        box('#fff7df',i*22-10,-10,20,12,5);
        box(i?'#ff7c47':'#b73441',i*22-12,-17,24,11,4);
        for(let j=0;j<3;j++)path('#ffd49c',[i*22-5+j*5,-16,i*22-9+j*5,-10],1);
      }
    }
    for(let i=0;i<5;i++)oval('#70a637',-33+i*3,-6+4*Math.sin(i),6,3,i);
  });
}
const counters=[],plates=[],servings=[],screens=[];
export function back(a,q){
  const {box,path,oval,text,glow,grad,rand}=a;
  plates[q]=a.layer(100,32,()=>dish(a,q,50,13,.94,false));
  servings[q]=a.layer(92,50,()=>dish(a,q,46,36,.88,true,false));
  screens[q]=a.layer(132,680,()=>{
    box(grad(0,680,'#241a26','#764730','#322332','#181523'),0,0,132,680);
    for(let i=0;i<11;i++)box('#180d1d55',i*12,0,3,680);
    box('#ecbd79',0,100,2,399);
    box('#181523',14,232,109,144,7);
    text('#efc178','—  0'+(q+1)+'  —',68,253,16);
    dish(a,q,68,305,.84);
    text('#fff5dc',['現切','海鮮','甜品','鮨'][q],68,347,17);
  });
  counters[q]=a.layer(640,108,()=>{
    a.ctx().translate(0,-300);
    box(grad(312,90,'#bd8455','#58362b','#30212b'),0,312,640,96);
    box('#ffca85',0,314,640,3);
    for(const x of [70,152])dish(a,q,x,370,.78);
    if(!q){
      box('#181a27',198,309,128,34,6);
      for(let i=0;i<10;i++)path('#685658',[202+i*11,340,214+i*11,311],2);
    }else{
      box(['','#729ca7','#d29c73','#d9b689'][q],195,311,130,36,6);
      for(let i=0;i<7;i++)box('#ffedcc55',201+i*17,315,10,26,3);
    }
    for(let i=0;i<7;i++)oval(i%2?'#b4a8a5':'#f9eddd',461,351-4*i,41,8);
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
  box('#2e2430',0,311,640,145);box('#cd945f',0,413,640,4);
  for(let i=0;i<53;i++)box('#754b36',i*12,421,4,34);
  for(let i=0;i<8;i++)path('#ffdfab40',[i*80,456,i*130-180,680],2);
}

const ramp=n=>Math.min(1,Math.max(0,n));
const ease=n=>ramp(n)**2*(3-2*ramp(n));
const mix=(a,b,u)=>a+(b-a)*u;
// One pose drives the guest's hands, the dish and the cook's serving tool.
// The guest enters and exits behind the menu partition, not mid-counter.
export function service(q,t){
  const u=(t+offset[q])%cycle;
  const travel=ease(u/2.25),turn=ease((u-4.9)/1.15),leave=ease((u-6.1)/2.55);
  const x=416+210*(1-travel+leave);
  const distance=210*(travel+leave),stride=distance*Math.PI/35;
  const bob=-3*Math.sin(stride)**2;
  const px=x-63+119*turn,py=366+bob-9*Math.sin(Math.PI*turn);
  const lift=ease((u-2.95)/1.2),retreat=ease((u-4.25)/1.14);
  const reach=lift-retreat;
  const toolX=mix(259,353,reach),toolY=mix(329,366,reach)-47*Math.sin(Math.PI*reach);
  const served=u>=4.15;
  // The next portion slides out of the preparation area behind the counter.
  const refill=ease((u-7.2)/1.34);
  const fx=served?px:toolX,fy=served?py:toolY;
  return {u,x,bob,px,py,turn,stride,toolX,toolY,served,fx,fy,refill,reach};
}
function guest(a,q,g){
  const {at,box,oval,path,grad}=a;
  const {x,bob,stride,turn,px,py}=g;
  const shirt=['#328888','#cc5e49','#5575bb','#a35276'][q];
  const skin=['#f8bd90','#d4926b','#edac75','#ffcea7'][q];
  const face=2*turn-1;
  oval('#120c1f69',x,459,41,7);
  for(const k of [-1,1]){
    // At each half-stride one shoe stays planted. Swing only the opposite shoe.
    const step=stride/Math.PI, n=Math.min(11,Math.floor(step)), phase=step-n;
    const moving=(n%2===0?1:-1)===k;
    const station=i=>416+35*Math.abs(Math.min(12,Math.max(0,i))-6);
    const anchor=i=>i===0||i===11?626:i===5||i===6?416:(station(i)+station(i+1))/2;
    const toe=10*k+(moving
      ?mix(n===0?626:anchor(n-1),n===11?626:anchor(n+1),ease(phase))
      :anchor(n));
    const foot=455-(moving?9*Math.sin(Math.PI*phase):0);
    path('#222038',[x+9*k,391+bob,mix(x+9*k,toe,.52)+face*(4+(455-foot)*.56),423,toe,foot],15);
    path('#e5dad2',[toe-4*face,foot,toe+11*face,foot],7);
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
  // Both palms travel under the rim. No separate hand/plate reset.
  for(const k of [-1,1]){
    const palm=px+19*k,elbow=x+k*16+face*28;
    path(skin,[elbow,374+bob,palm,py+7],12);
    path(shirt,[x+16*k,341+bob,elbow,373+bob],17);
    oval(skin,palm,py+7,10,7);
  }
  plates[q](px-50,py-13);
}
export function live(a,q,t,left,right){
  const {box,oval,path,glow,at,person,grad}=a;
  if(left>510){screens[q](508,0);return}
  if(right<168){counters[q](0,300);return}
  const g=service(q,t),{u,x,px,py,toolX,toolY,reach}=g;
  const chef=233+reach*50;
  if(right>168&&left<390){
    person(chef,380,1,'#fff5de',q+1,t,'chef');
  }
  counters[q](0,300);
  if(right>175&&left<509){
    const heat=q?0:Math.max(0,1-Math.abs(u-1.82)*1.55);
    if(heat){
      glow('#ff9e00aa',259,314,91*heat);
      for(let i=0;i<11;i++){
        const sx=219+i*8,h=heat*(51+24*Math.sin(t*15+i*1.36));
        path(i%2?'#ff6618ee':'#ffd040ef',[sx-7,333,sx-2,315,sx+Math.sin(i+t*10)*12,320-h,sx+8,333]);
      }
    }
    if(!q||q===1)for(let i=0;i<6;i++){
      const age=(u*.56+i*.27)%1;
      if(u<3||u>8)oval('rgba(255,243,218,'+(.18*(1-age))+')',256+24*Math.sin(i*3+age*2),311-age*59,4+age*9,6+age*7);
    }
    if(g.served&&g.refill>0){
      const c=a.ctx();c.save();c.beginPath();c.rect(199,309,130,45);c.clip();
      servings[q](213,293-46*(1-g.refill));c.restore();
    }
  }
  if(x<625&&right>x-120&&left<x+115)guest(a,q,g);
  if(right>176&&left<510){
    // Reach across the worktop with a single continuous forearm and spatula.
    const hx=toolX-31,hy=toolY-25;
    path('#fff5df',[chef+14,281,chef+21,308,hx,hy],14);
    path('#b7b1a5',[chef+20,309,hx,hy+5],3);
    path('#402b2b',[hx-6,hy-4,toolX-11,toolY-4],6);
    oval('#ecad7f',hx,hy,9,8);
    oval('#9faebc',toolX,toolY,22,5);
    oval('#eff4ef',toolX,toolY-1,18,3);
    if(!g.served)servings[q](g.fx-46,g.fy-36);
  }
  if(g.served&&x<625)servings[q](px-46,py-36);
  if(right>508)screens[q](508,0);
}

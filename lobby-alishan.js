export const sky='#354378',floor='#112a34',accent='#ffda89',pad=2;
export const cues=[[32,.55,'whistle'],...Array.from({length:32},(_,i)=>[32,i+.08,'rail'])];
function head(t){return t*80+277-85*sin(t*PI/16)}
export function source(name,t){
  // The steam whistle travels with the cab; bogies follow behind it.
  return {angle:(head(t)-320-(name==='rail'?298:0))*PI/1280,
    rate:(80-85*PI/16*cos(t*PI/16))*PI/1280};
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
  return 194+29*k+sin(8*r+k)*26+sin(23*r+k*3)*10+cos(75*r)*3+13*sin(5*r);
}
const horizon=new Path2D();
let vehicles;
export function back(a,q){
  const {box,grad,oval,rand,path,glow}=a;
  box(grad(0,332,sky,'#b67d94','#fc9c7b','#ffdb8d','#f4bb97'),0,0,640,332);
  box('#3c5360',0,332,640,348);
  for(let i=0;i<72;i++)oval('#fff0df40',rand()*640,80+rand()*112,rand()*54,rand()*3);
  for(let i=0;i<50;i++)oval('#fffcd4b0',rand()*640,rand()*106,rand()*1.4);
  if(!q){
    // Keep the lit cab and cars on small tiles; only the wheel pins rotate.
    vehicles=[0,1,2,3].map(car=>a.layer(256,132,()=>{
      a.ctx().translate(106,122);
      trainBody(a,car);
    }));
    const warm=grad(0,295,'#ffe4ce00','#ffe7be66','#ffaa547e');
    box(warm,0,0,640,295);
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
    path(['#99586d','#865570','#795773','#594e67','#35435e'][k],[...points,640,342]);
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
function trainBody(a,car){
  const {box,oval,text,grad,path,glow}=a;
  box('#201f31',-103,-15,207,9);
  for(let k of [-76,-58,58,76]){oval('#1f1c2b',k,-3,11);oval('#75646a',k,-3,5);}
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
export function live(a,q,t,left=0,right=640){
  const {box,oval,path,glow,text,person,at}=a;
  if(!q){
    const c=a.ctx(),dawn=.5-.5*cos(PI*Math.min(1,t/16));
    const y=217-100*dawn;
    c.save();c.clip(horizon);
    glow('#ffb14c80',365,y,115);oval('#ffea98',365,y,29);oval('#fff7ce',365,y,25);
    for(let j=0;j<6;j++){
      const x=305+((j*99+t*1.8)%255);
      oval('#ffcc9740',x,135+j*10,51+j*4,1.8+j*.4);
    }
    c.restore();
    c.save();c.globalAlpha=.25+dawn*.67;
    glow('#ffb05683',365,y+19,153);
    for(let j=0;j<4;j++)path('#ffdc8628',[351+j*7,y,223+j*62,339,244+j*61,339]);
    c.restore();
  }
  if(q===2){
    for(let k=0;k<8;k++){
      const x=(k*41+t*10)%720-45,y=139+sin(k*7)*18,h=6*sin(t*3+k);
      path('#3c3144',[x-9,y+h,x,y,x+9,y+h],2);
    }
  }
  for(let i=0;i<13;i++){
    const x=(i*127+t*(3+i%3))%840-100;
    oval('#fff2e24d',x,274+sin(i*8)*21,87,4+i%7);
  }
  const u=t%32;
  // A closed line through the forest. Slow near the platform, accelerate out.
  const lead=head(u)%2560;
  for(let j=3;j>=0;j--){
    const x=lead-j*202-q*640;
    for(const v of [x,x+2560,x-2560])if(v>=Math.max(0,left)-148&&v<=Math.min(640,right)+126){
      vehicles[j](v-106,241);
      const roll=(head(t)-277)/11;
      for(const k of [-76,-58,58,76])oval('#c7bbac',v+k+4*cos(roll+k),360+4*sin(roll+k),1.7);
      if(!j)for(let k=0;k<7;k++){
        const p=(t*.65+k/7)%1;
        oval('rgba(246,225,208,'+(.32*(1-p))+')',v-49-55*p,249-p*55,5+15*p,5+10*p);
      }
    }
  }
  if(q===0||q===2){
    for(const x of [87,218])box('#42303a',x,210,6,215);
    box('#24433c',55,193,202,70,4);box('#f1e4c9',59,197,194,52);
    text('#213532',q?'祝 山':'阿 里 山',156,213,21);
    text('#844638',q?'ZHUSHAN':'ALISHAN',156,237,13);
    const distance=((lead-q*640-300+1280)%2560+2560)%2560-1280;
    const wave=Math.max(0,Math.min(1,(distance+300)/192,(984-distance)/183));
    if(!q){
      person(543,433,.89,'#eda63c',2,t,{free:1,look:wave*Math.tanh((distance-243)/190),down:-.4});
      const angle=.2+wave*(2.34+.22*sin(t*4.8));
      const wristRoll=wave*.37*sin(t*4.8-.8);
      const sx=557,sy=344+sin(t*3.3+2);
      a.reach(sx,sy,sx+35*sin(angle),sy+35*cos(angle),19,'#eda63c','#bd734d',1);
      at(sx+35*sin(angle),sy+35*cos(angle),1,()=>{
        a.ctx().rotate(-angle+wristRoll);
        for(const k of [-1,0,1])path('#bd734d',[k*3,2,k*3.8,9-Math.abs(k)],2.7);
        path('#bd734d',[3,0,8,5],3.6);
      });
      const gaze=Math.tanh((distance-190)/190);
      person(491,435,.79,'#2f8c9e',0,t,{look:-gaze*wave,down:-1.4*wave,nod:.55*wave*Math.sin(t*1.4)},true);
    }else{
      // Train-relative exposure, then lower the camera to review.
      const ramp=(lo,width)=>{
        const v=Math.max(0,Math.min(1,(distance-lo)/width));
        return v*v*(3-2*v);
      };
      const focus=ramp(-102,139)-ramp(524,139);
      const review=ramp(537,137)-ramp(872,107);
      const pan=focus*Math.tanh((distance-210)/196);
      const shutter=Math.max(0,1-Math.abs(distance-130)/12);
      const hx=410+14*focus+5*pan+14*review,hy=361-56*focus-24*review;
      person(428,435,1.04,'#aa4960',3,t+.6,{free:'both',look:pan-.58*review,
        down:2*review,squint:.7*shutter,nod:review});
      path('#493642',[425,323,hx-7,hy,hx+6,hy,434,324],1.8);
      for(const side of [-1,1]){
        a.forward(428+side*16.64,331+1.56*sin((t+.6)*3.3+3),hx+side*10,hy+2,23,'#aa4960','#f9bc93');
      }
      box('#231e32',hx-13,hy-10,26,16,3);oval('#75b0d3',hx-3,hy-3,6);
      oval('#2b4261',hx-3,hy-3,4);oval('#d4faff',hx-4,hy-5,1.6);
      box('#576672',hx-5,hy-13,9,4,1);
      oval(shutter?'#ff653f':'#562f30',hx+7,hy-7,1.6);
      for(const side of [-1,1])a.fingers(hx+side*11,hy+1,0,'#f9bc93',side);
      path('#f9bc93',[hx+12,hy-1,hx+10,hy-10+2*shutter,hx+7,hy-11+2*shutter],3);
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

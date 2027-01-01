export const sky='#142538',floor='#294452',accent='#b7ffcd',pad=0;
export const cues=[[2,.05,'rain'],[14,1.2,'door'],[14,8.2,'door'],[14,6.5,'ding'],[14,5.05,'scan']];
const {sin,cos,PI}=Math;
// The coffee counter is one panel to the right of the till.
export function source(name){
  const x={scan:581,ding:640+383,door:320}[name];
  if(x!==undefined)return {angle:(x-320)*PI/1280};
}
const goods=['#ff7433','#a3da63','#fad757','#f54e5a','#69c8da','#894f86'];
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
      box('#bbdfe3',13+i*125,173,116,185,4);
      box('#27475b',18+i*125,178,106,174);
      for(let j=0;j<4;j++){
        const y=214+j*43;
        for(let k=0;k<6;k++){
          const x=22+i*125+k*17,col=goods[(i+j+k*3)%6];
          const kind=(j+i+q)%3,h=[25,34,20][kind];
          box('#15334c',x+2,y-h,14,h,3);
          box(col,x,y-h,14,h,kind===1?1:4);
          if(kind===0)box('#e4e9dc',x+4,y-h-5,7,6,1);
          else if(kind===1)path('#fff0ce',[x,y-h,x+4,y-h-5,x+12,y-h-5,x+14,y-h]);
          else oval('#e5edeb',x+7,y-h,7,2);
          box('#fffdd6',x+1,y-h+6,12,8);box(col,x+4,y-h+8,6,3);
          box('#ffffff56',x+2,y-h+2,2,h-4);
        }
        box('#efeed6',16+i*125,y,110,5);
        for(let k=0;k<3;k++){
          box('#ffd678',20+i*125+k*34,y,18,7);
          text('#341834',String(25+5*((i+j+k)%4)),29+i*125+k*34,y+4,6);
        }
      }
      path('#e3ffff2a',[20+i*125,180,76+i*125,180,21+i*125,341]);
    }
  }
  box('#137f72',0,114,640,12);box('#f5eed8',0,126,640,36);box('#ff813b',0,162,640,7);
  text('#154c52',['日夜便利店    24 H','現 煮 咖 啡','關 東 煮','冷 藏 飲 品'][q],320,144,23);
}
const smooth=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
function coffee(a,t,u){
  const {box,path,oval,text,person,forward,fingers,at,grad,ctx}=a;
  const step=(start,d)=>smooth((u-start)/d);
  const nod=(start,d)=>Math.sin(Math.PI*step(start,d));
  const fill=step(1.16,2.65),pour=step(1.12,.16)-step(3.72,.16);
  const push=step(4.55,1.8),accept=step(6.55,.63),lift=step(7.23,.65);
  const hurry=Math.floor(t/14)%3===1;
  const sip=hurry?0:step(8.22,.66)-step(9.36,.6),exit=step(10.56,2.85);
  const arrive=step(1.25,3.14),stride=280*(1-arrive+exit);
  const guest=435+stride,bob=2.2*Math.sin(stride/28*Math.PI)**2;
  const clerk=273+83*(push-step(7.49,2.03));
  const fetch=step(.12,.78),release=step(6.38,.49);
  // The cup is below the counter at the cycle boundary. It rests on
  // the shelf throughout the change of grip, then follows the guest.
  const turn=step(hurry?9.61:10.04,hurry?.98:.7);
  const x=244+139*push+26*lift+4*sip+40*turn+stride*lift;
  const y=335-29*fetch-5*Math.sin(Math.PI*push)+21*lift-19*sip-bob*lift;
  const tilt=.39*sip;
  const barX=x-10,barY=y+1;
  const ax=(1-release)*barX+release*(clerk-11);
  const ay=(1-release)*barY+release*343+5*Math.sin(Math.PI*release);
  const gx=guest-16,gy=322-bob;
  const handX=(guest-21)*(1-accept)+(x+10*Math.cos(tilt))*accept;
  const handY=(364-bob)*(1-accept)+(y+10*Math.sin(tilt))*accept-6*Math.sin(Math.PI*accept);
  person(clerk,404,1,'#178775',2,t,{clerk:true,free:-1,look:1.7*push-.7-1.7*step(7.13,.59),down:1.75*(1-push+step(7.1,.67)),lean:0});
  box(grad(316,96,'#d8c7a7','#927456','#493735'),75,316,325,96,4);
  for(let i=0;i<19;i++)box('#422b293d',86+17*i,328,3,80);
  box('#2c3839',66,317,342,9,3);box('#eee5ce',66,317,342,3);
  box('#13695a',132,344,214,42,5);text('#fff4c1','現磨拿鐵   $ 45',239,365,18);
  box('#273946',110,211,149,106,5);box('#0e1d28',193,254,67,60);
  box('#b5c5c8',111,242,157,14,3);box('#0c2230',133,219,107,19,3);
  text('#9affdb',u<1?'READY':u<4?'BREW':u<7.25?'PICK UP':'READY',185,229,12);
  for(let i=0;i<9;i++)box('#647681',122+i*6,269,3,26,1);
  for(const x of [149,172,195])oval(x===172&&pour?'#f8b739':'#a7d7cb',x,248,4,4);
  box('#6b777a',236,255,16,12,2);box('#bbcacf',220,314,48,3);
  if(pour>0)path('#ae693e',[244,267,244+Math.sin(t*22)*.5,267+31*pour],3);
  const c=ctx();c.save();c.beginPath();c.rect(105,170,460,147);c.clip();
  forward(clerk-16,304+.63*Math.sin(t*1.58+5.2+.3*Math.sin(t*.57)),ax,ay,23,'#178775','#bd734d',-1.4);
  c.restore();
  // The customer's near hand meets the opposite side of the sleeve.
  person(guest,422-bob,1,'#e5af53',0,t,{free:1,look:.91-.32*sip,yaw:.88,lean:0,down:1.52*(arrive-lift)+.56*sip,nod:hurry?.52*nod(7.42,.44):0,
    walk:stride,bob,pace:smooth(stride/14)*smooth((280-stride)/14),direction:-1,turn,squint:.72*sip+.95*Math.sin(Math.PI*turn)},true);
  forward(gx,gy+.63*Math.sin(t*1.32+.3*Math.sin(t*.57)),handX,handY,23,'#e5af53','#edaa7d',1.5);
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
  if(accept<1)at(handX,handY,1,()=>{
    c.rotate(1.32*accept);
    for(let i=-1;i<=1;i++)path('#edaa7d',[i*2.5,1,i*2.5-1,(8-Math.abs(i))*(1-accept)],2.6);
    path('#edaa7d',[3,-1,6,3],2.6);
  });
  if(accept>.82)fingers(handX,handY,tilt,'#edaa7d',-1);
  if(fill>.2&&sip<.2)for(let i=0;i<3;i++){
    const f=(t*.88+i/3)%1;
    c.save();c.globalAlpha=(1-f)*fill*(1-Math.min(1,sip*5));
    path('#fff8ed99',[x-6+6*i,y-14-f*20,x-4+6*i,y-20-f*20,x-6+6*i,y-25-f*20],1.4);
    c.restore();
  }
}
// Path stations are shared by both feet, the hips and the door threshold.
// More, shorter steps in the distance; the final two close up at the till.
function station(step){
  const n=Math.min(19,Math.max(0,step));
  const f=Math.min(n/14,1),outside=f*(.76+.24*f),inside=Math.max(0,(n-14)/5);
  const depth=.52*outside+.48*inside;
  return {atTill:n===19,x:-60+380*outside+105.6*inside,
    y:329+91*depth,scale:.58+.48*depth};
}
function boot(step,side){
  const n=Math.min(18,Math.floor(step)),phase=step-n;
  const swings=(n%2===0?1:-1)===side;
  const anchor=i=>station(i<=0?0:i>=18?19:i+.5);
  const from=anchor(swings?n-1:n),to=anchor(n+1);
  const u=swings?smooth((phase-.06)/.88):0;
  const lift=4*u*(1-u);
  const scale=from.scale+(to.scale-from.scale)*u;
  const x=from.x+(to.x-from.x)*u;
  const y=from.y+(to.y-from.y)*u;
  const offset=p=>side*p.scale*(p.atTill?10:3);
  return {x:x+offset(from)+(offset(to)-offset(from))*u,y:y+scale*(side*2-lift*9),scale,lift};
}
export function live(a,q,t,left=0,right=640){
  const {box,grad,text,path,oval,glow,person,ctx,at}=a;
  const u=t%14,v=u%7,open=Math.min(1,Math.max(0,(v-1.2)*1.7),Math.max(0,(5.3-v)*1.75));
  if(!q){
    const gust=sin(t*1.35);
    const c=ctx();c.save();c.beginPath();c.rect(0,169,640,206);c.clip();
    const x=770-(t*160)%920;
    box('#243655',x,300,100,24,6);box('#3a526f',x+17,288,63,20,6);
    box('#ffefbb',x,307,12,5);glow('#ffe6a38c',x,310,48);
    box('#ff3256',x+93,305,7,6);box('#ffb57266',x-33,333,46,3);
    for(let i=0;i<7;i++){
      const r=x-3+Math.sin(i*13+t*9)*8;
      box('#ffe6a143',r,329+i*5,15+(i%3)*6,2);
      box('#ff655744',r+89,331+i*5,10+i*2,1.6);
    }
    c.beginPath();
    for(let i=0;i<163;i++){
      const h=10+(i%7)*2,px=(i*111+t*174+32*gust)%684-34,py=136+(i*79+t*(244+i%5*32))%245;
      if(px>right+1||px+27<left)continue;
      c.moveTo(px,py);c.lineTo(px+h*(.61+.24*gust),py+h);
    }
    c.lineWidth=1;c.strokeStyle='#c9ecff74';c.stroke();c.restore();
    for(let i=0;i<12;i++){
      const r=(i*.13+t*1.8)%1;
      oval('rgba(181,225,242,'+(.37*(1-r))+')',i*51+20,344+sin(i*5)*18,r*12,r*1.6);
    }
    // Arrive from the pavement, shelter inside, then retrace the route.
    const travel=Math.min(u,13.9-u);
    const step=Math.max(0,Math.min(19,travel<2.8?travel*14/2.8:14+(travel-2.8)*5/1.65));
    const {x:rx,y:ry,scale}=station(step);
    const stride=step*PI,inside=step>14;
    const ease=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
    // Two distinct grip points on one rigid handle. Neither hand changes
    // sides during the turn: the free arm swings opposite the walking leg.
    const turn=ease((u-7.55)/.85),load=ease((u-2.7)/1.3);
    const offer=ease((u-5.1)/1.03),reach=ease((u-5.54)/.66);
    const close=ease((u-6.2)/.17),release=ease((u-6.4)/.16);
    const withdraw=ease((u-6.56)/.82),lower=ease((u-6.66)/.86);
    const bob=1.85*cos(stride*2)+.36*sin(t*1.66);
    const swing=sin(stride),mix=(a,b,k)=>a+(b-a)*k;
    const handX=mix(rx+scale*(29-5*turn+3*swing),465,reach*(1-lower))+2*sin(PI*reach);
    const handY=mix(ry+scale*(-57+bob-2*swing*swing),331,reach*(1-lower))-5*sin(PI*reach);
    const present=510-31*offer-14*sin(PI*load);
    const bx=u<6.2?present-7:handX+7*scale/1.06;
    const by=u<6.2?324+29*(1-load)+7*offer-13*sin(PI*offer):handY;
    const rest=withdraw*(1-ease((u-11)/1.5));
    const hx=mix(present,510,withdraw)-9*rest;
    const hy=mix(324+29*(1-load)+7*offer-13*sin(PI*offer),349,withdraw)-6*sin(PI*withdraw)+4*(withdraw-rest);
    // Bend down and out; forearm foreshortening lets the wrist pass
    // beneath a shoulder without flipping the elbow across the chest.
    function arm(x,y,wx,wy,length,coat){
      const [ex,ey]=a.elbow(x,y,wx,wy,length,coat?Math.sign(x)*.26:.68);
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
      if(rx+72<left||rx-56>right)return;
      at(rx,ry,scale,()=>{
        oval('#152b4166',0,0,38,6);
        for(const k of [-1,1]){
          const shoe=boot(step,k);
          const dx=(shoe.x-rx)/scale,dy=(shoe.y-ry)/scale;
          const facing=1-2*turn, size=shoe.scale/scale;
          path('#29334d',[8*k,-50,(dx+8*k)*.5+facing*(3+shoe.lift*6),dy*.5-27,dx,dy-6],12);
          oval('#182938',dx,dy-4*size,11*size,5*size);
          path('#455266',[dx-7*size,dy,dx+7*size,dy],1.6*size);
        }
        at(0,bob,1,()=>{
          path('#ffbc18',[-20,-114,17,-114,36,-32,-30,-33]);
          path('#ffc92f',[-16,-99,3-6*turn,-106,16,-99],12);
          path('#e49427',[-16,-109,-2,-36,-29,-33]);
          path('#fff8ba',[-29,-46,31,-46],5);
          arm(-16,-99,-25-5*swing,-58-3*swing*swing,22,true);
          palm(-25-5*swing,-58-3*swing*swing,-1,0,'#f6ad74');
          path('#986023',[0,-106,1,-52],2);
          c.save();c.translate(4-8*turn,2.3*sin(PI*ease((u-6.96)/.51)));
          oval('#f6ad74',0,-125,16,19);
          oval('#264154',0,-134,22,18);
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
          path('#e58f16',[-18,-112,1,-97,18,-112],4);
          box('#fff6c5',7,-87,12,3);
          for(let i=0;i<5;i++)oval('#ecfbffb3',-15+7*i,-141+i%3*5,1,2);
          path('#aa600a77',[-24,-53,-6,-60,19,-56],2);
          path('#d4f6ff',[-7-turn*10,-132,-2-turn*10,-126],2);
        });
        arm(16,-99+bob,(handX-rx)/scale,(handY-ry)/scale,23,true);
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
    person(530,404,1,'#1c9182',3,t,{free:-1,look:-1+1.9*ease((u-7.2)/.6)-1.9*ease((u-12.86)/.95),lean:0,down:1.6*(1-release+withdraw),clerk:true});
    box('#e2e9ec',485,364,120,65,4);box('#167665',485,374,120,38);
    text('#fff9e2','取 貨',545,393,18);
    box('#243448',477,358,135,9,3);
    box('#344057',561,320,40,38,4);
    const scanned=u>=5.05&&u<7.95;
    box(scanned?'#8efad0':'#263747',565,325,32,19);
    text(scanned?'#184355':'#e3f9f5',scanned?'OK':'···',581,335,10);
    if(Math.abs(u-5.05)<.13)path('#ff3838',[563,332,501,339,522,341],1.5);
    function parcel(x,y,size){
      at(x,y,size,()=>{
        c.translate(-7,0);c.rotate(.09*swing*lower);c.translate(7,0);
        path('#875122',[-12,11,-9,0,9,0,12,11],4);
        path('#fff2cd',[-12,11,-9,0,9,0,12,11],2.5);
        box('#fff2cd',-14,10,28,24,3);box('#e9cd9c',8,10,5,23);
        text('#187867','日夜',-2,22,9);
      });
    }
    if(right>446){
      c.save();c.beginPath();c.rect(435,258,160,100+10*offer);c.clip();
      arm(514,304+.63*sin(t*1.71+7.8+.3*sin(t*.57)),hx,hy,26,false);
      if(u<6.2)parcel(bx,by,1);
      if(u<6.2)palm(hx,hy,-1,1-release+withdraw-rest,'#f9bc93',.72*(release-withdraw));
      c.restore();
    }
    if(inside)rider();
    if(u>=6.2)palm(hx,hy,-1,1-release+withdraw-rest,'#f9bc93',.72*(release-withdraw));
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
    box('#20273b',276,169,88,24,3);text('#ffcc68','23 : 48',320,181,16);
  }else if(q===1){
    coffee(a,t,u);
  }else if(q===2){
    const explain=smooth((u-2)/.7)-smooth((u-4.15)/.67);
    person(275,392,.98,'#42a589',2,t,{point:explain,look:1,down:1.6*explain,clerk:true});
    person(510,437,1.12,'#e5af53',0,t,{look:.94,down:1.7*explain,nod:sin(PI*smooth((u-4)/.75))},true);
    box(grad(309,108,'#fff2c6','#c8c5a2','#277c72'),61,309,385,107,7);
    for(let i=0;i<8;i++){
      const x=110+i%4*75,y=312+Math.floor(i/4)*28;
      box('#57575b',x,y,73,27);box('#9f5024',x+2,y+2,69,22);
      for(let j=0;j<4;j++)oval(j%2?'#f4c064':'#fff3cb',x+12+j*16,y+13,8,7);
    }
    for(let i=0;i<9;i++)oval('#fffefa31',185+sin(i*5+t)*55,311-((i*.37+t*.5)%1)*82,8,13);
    text('#fffadc','熱呼呼 ‧ 每串 $15',241,389,20);
  }else{
    for(let j=0;j<4;j++)glow('#80fffa30',137*j+94,242,68);
    const choose=smooth((u-6.12)/.62)-smooth((u-8.67)/.78);
    person(180,416,1.1,'#ffc551',1,t,{point:choose,look:1,down:.7-choose});
    person(427,414,1.17,'#ac719e',3,t,{look:1,down:1.3-2.1*choose,nod:sin(PI*smooth((u-8.1)/.82))},true);
  }
}

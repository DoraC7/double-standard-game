export const sky='#142538',floor='#294452',accent='#b7ffcd',pad=0;
export const cues=[[2,.05,'rain'],[14,1.2,'door'],[14,8.2,'door'],[14,6.5,'ding'],[14,5.05,'scan']];
const {sin,cos,PI}=Math;
const goods=['#ff7433','#a3da63','#fad757','#f54e5a','#69c8da','#894f86'];
export function back(a,q){
  const {box,grad,glow,oval,path,text,rand}=a;
  box(grad(0,680,sky,'#9faeb3','#d5decb','#648486',floor),0,0,640,680);
  for(let i=0;i<4;i++){
    path('#b0cfcd',[i*160,0,i*160,110],2);
    box('#fffde8',i*160+12,92,136,9,3);glow('#fcffbd4d',i*160+80,90,82);
  }
  for(let i=0;i<12;i++)path('#314a6044',[i*54,369,i*93-195,680],2);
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
          box(col,x,y-24,14,24,3);box('#e4e9dc',x+4,y-30,7,7,1);
          box('#fffdd6',x+1,y-17,12,8);box(col,x+4,y-15,6,3);
        }
        box('#efeed6',16+i*125,y,110,5);
      }
      path('#e3ffff2a',[20+i*125,180,76+i*125,180,21+i*125,341]);
    }
  }
  box('#137f72',0,114,640,12);box('#f5eed8',0,126,640,36);box('#ff813b',0,162,640,7);
  text('#154c52',['日夜便利店    24 H','現 煮 咖 啡','關 東 煮','冷 藏 飲 品'][q],320,144,23);
}
export function live(a,q,t,left=0,right=640){
  const {box,grad,text,path,oval,glow,person,ctx,at,reach,fingers}=a;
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
    const walk=Math.min(1,Math.max(0, (u<7?u-1:12.9-u)/3.45));
    const sidewalk=u<1?u-1:u>12.9?12.9-u:0;
    const stride=(walk+sidewalk*.56)*Math.PI*10,inside=walk>.52;
    const ease=v=>v<=0?0:v>=1?1:v*v*(3-2*v);
    const turn=ease((u-7.55)/.85),share=ease((u-5.1)/1.18);
    const take=ease((u-6.4)/.87);
    const rx=walk<.52?158+walk*311+sidewalk*202:320+(walk-.52)*220;
    const ry=329+walk*91,scale=.58+walk*.48;
    // The counter, clerk and rider use one handle in world coordinates.
    const gripX=rx+scale*(22+19*ease((u-5.58)/.7)-13*take-49*turn);
    const gripY=ry+scale*(-63-10*ease((u-5.58)/.7)+13*take);
    const bx=u<6.28?514-44.94*share:gripX;
    const by=u<6.28?324+18.62*share-13*sin(PI*share):gripY;
    function rider(){
      if(rx+56<left||rx-56>right)return;
      at(rx,ry,scale,()=>{
        oval('#152b4166',0,0,38,6);
        for(const k of [-1,1]){
          const dx=k*(9+6*sin(stride)),lift=Math.max(0,k*sin(stride))*6;
          path('#29334d',[9*k,-50,dx,-5-lift],13);
          oval('#182938',dx,-4-lift,11,5);
        }
        at(0,2*cos(stride*2)+1.3*sin(t*3),1,()=>{
          path('#ffbc18',[-20,-114,17,-114,36,-32,-30,-33]);
          path('#e49427',[-16,-109,-2,-36,-29,-33]);
          path('#fff8ba',[-29,-46,31,-46],5);
          path('#fed83d',[-14+28*turn,-103,-31+62*turn,-72,-9+18*turn,-64],15);

          path('#986023',[0,-106,1,-52],2);
          oval('#f6ad74',0,-125,16,19);
          oval('#264154',0,-134,22,18);
          path('#72adbd',[-17,-143,-7,-149,4,-150,15,-146],2.5);
          oval('#132235',-15+30*turn,-130,5,6);
          box('#77bcc5aa',-13-turn*10,-134,36,12,5);
          for(const eye of [-5,6])oval('#302837',eye+6-12*turn,-127,1.7,2.1);
          path('#994632',[1-6*turn,-118,6-9*turn,-117,10-10*turn,-119],1.6);
          path('#e58f16',[-18,-112,1,-97,18,-112],4);
          box('#fff6c5',7,-87,12,3);
          for(let i=0;i<5;i++)oval('#ecfbffb3',-15+7*i,-141+i%3*5,1,2);
          path('#aa600a77',[-24,-53,-6,-60,19,-56],2);
          path('#d4f6ff',[-7-turn*10,-132,-2-turn*10,-126],2);
        });
        const sx=16-32*turn;
        reach(sx,-99,(gripX-rx)/scale,(gripY-ry)/scale,23,'#ffcd32','#f6ad74',-1);
      });
    }
    box('#647a83',0,375,640,6);box('#233848',192,384,256,56,5);
    for(let i=0;i<11;i++)box('#354b53',200,388+i*4,240,2);
    if(!inside){rider();if(u>=6.28){parcel();fingers(gripX,gripY,1.57,'#f6ad74')}}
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
    const load=ease((u-2.7)/1.3);
    const release=ease((u-6.38)/.85);
    person(530,404,1,'#1c9182',3,t,{free:-1,look:-1,down:1.6*(1-release),clerk:true});
    box('#e2e9ec',485,364,120,65,4);box('#167665',485,374,120,38);
    text('#fff9e2','取 貨',545,393,18);
    box('#243448',477,358,135,9,3);
    box('#344057',561,320,40,38,4);
    box('#8efad0',565,325,32,19);text('#184355','OK',581,335,10);
    const hx=514-44.94*share*(1-release),hy=324+18.62*share*(1-release)-13*sin(PI*share);
    const lift=36*(1-load+ease((u-11.4)/1.4));
    function parcel(){
      const y=by+(u<6.28?lift:0);
      at(bx,y,u<6.28?1.06:scale,()=>{
        c.rotate(.09*sin(stride)*take);
        path('#fff2cd',[-9,9,-4,0,4,0,9,9],2.7);
        box('#fff2cd',-14,8,28,24,3);box('#e9cd9c',8,9,5,22);
        text('#187867','日夜',-2,21,9);
      });
    }
    if(right>446){
      if(lift>0){c.save();c.beginPath();c.rect(435,258,160,100);c.clip()}
      if(u<6.28)parcel();
      reach(514,305,hx,hy+lift,30,'#1c9182','#f9bc93',-1);
      if(release<.05)fingers(hx,hy+lift,1.57,'#f9bc93',-1);
      if(lift>0)c.restore();
    }
    if(inside){rider();if(u>=6.28){parcel();fingers(gripX,gripY,1.57,'#f6ad74')}}
    for(let i=0;i<3;i++){
      const x=63+27*i;
      path('#d9bf88',[x,387,x,253,x+8,248,x+11,256],4);
      path(goods[i],[x,391,x-14,277,x+17,283]);
    }
    box('#354557',35,352,124,58,5);text('#eddcbd','雨傘架',97,378,17);
    // A folded raincoat and the front baskets frame the doorway.
    box('#cf4243',591,379,48,47,6);
    for(let i=0;i<6;i++)box('#fa8b57',590,379+i*7,50,4,2);
    box('#20273b',276,169,88,24,3);text('#ffcc68','23 : 48',320,181,16);
  }else if(q!==3){
    person(275,392,.98,'#42a589',2,t,'point');
    person(510,437,1.12,'#e5af53',0,t,'',true);
    box(grad(309,108,'#fff2c6','#c8c5a2','#277c72'),61,309,385,107,7);
    if(q===2){
      for(let i=0;i<8;i++){
        const x=110+i%4*75,y=312+Math.floor(i/4)*28;
        box('#57575b',x,y,73,27);box('#9f5024',x+2,y+2,69,22);
        for(let j=0;j<4;j++)oval(j%2?'#f4c064':'#fff3cb',x+12+j*16,y+13,8,7);
      }
      for(let i=0;i<9;i++)oval('#fffefa31',185+sin(i*5+t)*55,311-((i*.37+t*.5)%1)*82,8,13);
    }else{
      box('#243a4b',99,237,119,96,5);box('#121d2d',108,248,101,63);
      box('#ffdb91',143,286,31,25,3);box('#9f5e31',155,261,4,25*((t*.6)%1));
      box('#11192f',328,276,90,53,8);text('#65f6ba',u<11?'$ 45':'$ 85',373,301,19);
    }
    text('#fffadc',q===1?'現磨拿鐵':'熱呼呼 ‧ 每串 $15',241,389,20);
  }else{
    for(let j=0;j<4;j++)glow('#80fffa30',137*j+94,242,68);
    person(180,416,1.1,'#ffc551',1,t,'point');
    person(427,414,1.17,'#ac719e',3,t,'',true);
  }
}

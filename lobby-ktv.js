export const accent='#ffaddd',sky='#180f32',floor='#130e25',pad=10;
export const cues=[[.5,.04,'beat'],[2,1.04,'bell'],[16,15.48,'clap']];
const colors=['#ff569c','#39ebff','#ffce62','#bd86fa'];
let table,guests;
export function back({box,grad,oval,glow,text,path,rand,layer,ctx,at,person},q){
  if(!q){
    // Three sections share the same table and seated gestures.
    table=layer(336,92,()=>{
      ctx().translate(-152,-378);
      oval('#160f29',320,435,166,32);oval('#513659',320,426,166,32);
      oval('#9e80cd42',320,417,150,17);
      for(let j=0;j<3;j++)oval('#2d203c80',215+j*106,427,19,3);
      for(let i=0;i<5;i++){
        const x=200+i*59;
        box('#bceaff66',x,401,18,29,4);box(colors[i%4],x+2,410,14,18,3);
        path('#ffe7ec',[x+10,415,x+16,392],2);
      }
      at(315,446,.8,()=>{path('#181731',[-42,0,8,0],10);oval('#a3b5d9',12,0,10)});
    });
    guests=[[],[]];
  }
  box(grad(0,680,sky,'#3a194a','#582957','#261531',floor),0,0,640,680);
  for(let i=0;i<16;i++){
    const x=i*40;
    box('#140e2b88',x,90,36,280,5);
    box('#ff93cd2e',x+2,92,2,274);
    path('#eb68ff26',[x,424,x*2-320,680],2);
  }
  for(const y of [62,88,347,432]){
    box('#0d1233',0,y-5,640,12);box(y===88?'#ff5fbc':'#6268ff',0,y,640,3);
  }
  for(let i=0;i<8;i++){
    glow(i%2?'#de51fc70':'#4769ffaa',40+i*80,87,88);
    oval('#fff2ea',40+i*80,87,9,3);
  }
  if(!q){
    box('#120d29',112,126,416,180,12);
    box(grad(134,160,'#23234c','#9e478c','#ff9365','#411852'),120,134,400,164,7);
    oval('#ffdb98',389,206,40);
    for(let i=0;i<48;i++){
      const x=120+i*8,h=rand()*42+9;
      box('#35204a',x,252-h,10,h);
      for(let j=0;j<h-3;j+=6)if(rand()>.42)box('#ffc668',x+2,252-h+j,3,2);
    }
    box('#160f36ce',120,244,400,54);
    text('#fff2de','MIDNIGHT   •   原創練唱',320,159,14);
  }else if(q===1){
    box('#100e27',121,119,398,207,14);box('#37235c',131,128,378,190,8);
    text(accent,'點歌台    /    NEXT UP',320,154,22);
    ['01   城市的星光','02   橘子汽水','03   夜車往南'].forEach((v,i)=>{
      box(i?'#221738':'#72368f',148,176+i*44,344,38,7);text('#fff',v,170,194+i*44,18,275,'left');
    });
  }else if(q===2){
    for(let i=0;i<5;i++){
      box('#162045',100+i*90,148,77,146,10);
      for(let j=0;j<20;j++)box(colors[i%4],105+i*90+rand()*65,152+rand()*135,2,2);
    }
    glow('#ff338baa',320,203,120);text('#fff1fa','午夜俱樂部',320,209,42);
    text('#9ae6ff','ROOM   •   08',320,254,17);
  }else{
    box('#291930',229,118,182,294);box('#62364a',240,130,160,273);
    box('#180e26',270,161,98,134,12);text('#ffdb94','08',320,224,44);
    box('#ffce89',364,306,8,43,4);
  }
  if(q!==3){
    for(let i=0;i<8;i++){
      box(grad(308,105,'#af427a','#5e2357','#241132'),i*80,308,79,106,10);
      box('#9a3f69',i*80,366,79,19,7);
      box('#ff9aab77',i*80+4,369,70,2);
    }
  }
  for(const x of [133,513]){
    glow(x<300?'#ff278444':'#34beff4c',x,362,155);
    path('#16112866',[x-18,399,x+14,399,x+76,493,x-8,493]);
  }
  for(const x of [60,580]){
    box('#0c1022',x-37,148,74,162,6);
    for(const y of [181,252]){
      oval('#59386b',x,y,28);oval('#16142a',x,y,24);oval('#9a719b',x,y,12);
    }
  }
}
export function live({ctx,box,oval,glow,text,path,person,at,layer},q,t,left,right){
  const c=ctx();
  const pulse=.5+.5*Math.cos(t*Math.PI*4);
  for(const x of [60,580]){
    if(x+26<left||x-26>right)continue;
    oval('#120e20',x,252,21+3*pulse);
    oval('#655179',x,252,11+3*pulse);
    oval('#e1c4ff',x-4,249,3,2);
  }
  for(let j=0;j<16;j++){
    const x=320+283*Math.sin(t*.54+j*2.4),y=334+104*Math.cos(j*1.61+t*.94);
    if(x+6<left||x-6>right)continue;
    oval(j%2?'#75eaff45':'#ff6ab849',x,y,3+2*pulse,1.9);
  }
  for(const k of [-1,1]){
    const x=320+k*182,a=x+Math.sin(t*1.6+k)*151;
    path(k<0?'#fd5ce51f':'#66eaff1d',[x-6,86,x+6,86,a+72,443,a-72,443]);
    oval('#ffe9ff24',a,443,72,14);
  }
  if(right<80||left>560)return;
  const near=x=>left<x+76&&right>x-76;
  if(!q){
    const next=['借我一點勇氣','把今天唱給你聽','讓夜風送我們回去','星光沿著街角亮起'];
    text('#ffe9cb',next[Math.floor(t/4)%4],320,286,11);
    const words=['星光沿著街角亮起','借我一點勇氣','把今天唱給你聽','讓夜風送我們回去'];
    const line=words[Math.floor(t/4)%4],u=t%4/4;
    text('#fff',line,320,260,24);
    c.save();c.beginPath();c.rect(320-line.length*12,245,line.length*24*u,42);c.clip();
    text('#42fafa',line,320,260,24);c.restore();
    for(let i=0;i<33;i++)box(colors[i%4],159+i*10,302,6,-3-(4+4*pulse)*Math.sin(t*6+i)**2);
  }
  if(q===1)text('#ffe079','▶',456,195,17);
  if(q===3)glow('#ff5aa660',320,165,98);
  if(q!==3){
    const frame=Math.floor(t*3.3/(2*Math.PI)*24)%24;
    const sample=(frame+.5)*2*Math.PI/(24*3.3);
    if(near(216)){
      guests[0][frame]??=layer(84,146,()=>person(42,140,.98,'#68bcdc',3,sample,'sit'));
      guests[0][frame](174,263);
    }
    if(near(430)){
      if(t%16>14)person(430,405,.98,'#f38f52',1,t,'clap',true);
      else{
        guests[1][frame]??=layer(84,146,()=>person(42,140,.98,'#f38f52',1,sample,'sit',true));
        guests[1][frame](388,265);
      }
    }
    if(!q){
      if(near(145))person(145+4*Math.sin(3*t),399,1.05,colors[0],0,t,'mic');
      if(near(486))person(486,392,.94,colors[1],2,t,'bell');
    }else if(q===1){if(near(335))person(335,409,1,'#7f82de',1,t,'point')}
    else if(near(320))person(320,399,.98,'#fed265',2,t,'wave');
    if(right<150||left>490)return;
    glow('#9f3fff35',320,362,112+15*pulse);
    table(152,378);
  }
}

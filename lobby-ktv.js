export const accent='#ffaddd',sky='#180f32',floor='#130e25',pad=10;
export const cues=[[.5,.04,'beat'],[2,1.04,'bell'],[16,14,'clap']];
const colors=['#ff569c','#39ebff','#ffce62','#bd86fa'];
let table;
export function back({box,grad,oval,glow,text,path,rand,layer,ctx,at,person},q){
  if(!q){
    // One low table faces the main screen.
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
  if(q===0||q===2){
    for(let i=0;i<8;i++){
      box(grad(308,105,q?'#374793':'#af427a','#5e2357','#241132'),i*80,308,79,106,10);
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
export function live({ctx,box,oval,glow,text,path,person,at,reach,fingers},q,t,left,right){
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
  const fade=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  const u=t%16;
  if(!q){
    // One microphone for two singers. The next hand arrives before release.
    const exchange=fade((u-6.92)/.82)-fade((u-14.92)/.82);
    const hold=fade((u-7.93)/.79)-fade((u-13.99)/.83);
    const amount=exchange-hold;
    const mx=178+23*amount+46*hold,my=332+18*amount;
    const a=exchange;
    const b=fade((u-6.75)/.83)-fade((u-14.92)/.82);
    person(153,433,1,colors[0],0,t,{free:1,singing:a<.15,look:.98,down:1.7*amount});
    person(249,433,1,colors[3],1,t+.37,{free:1,singing:hold>.85,look:.98,down:1.7*amount},true);
    const release=fade((u-7.94)/.7)-fade((u-14.12)/.64);
    reach(169,333,178+23*a-22*release,332+18*a+22*release,23,colors[0],'#edaa7d',1);
    reach(233,333,215-14*b+23*hold,372-22*b-18*hold,23,colors[3],'#ffca92',-1);
    at(mx,my,1,()=>{
      c.rotate(-.84+1.68*hold+.84*amount);
      box('#261b36',-4,-15,8,28,3);
      oval('#7293b4',0,-17,8);oval('#cbe4ec',-1,-18,6.5,6);
      for(let i=-1;i<=1;i++)path('#52657d9e',[-5,-18+i*3,5,-18+i*3],1);
      box('#ff4494',-4,-9,8,3);
      if(a<1||release<.2)fingers(0,-3*amount,0,'#edaa7d');
      if(b>.94)fingers(0,5*amount,0,'#ffca92',-1);
    });
    person(407,405,.98,'#f38f52',1,t,u>=13.75&&u<15.75?'clap':'sit',true);
    person(493,420,.96,colors[1],2,t,'bell');
    table(152,378);
  }else if(q===1){
    const select=fade((u-10)/.44)-fade((u-15.48)/.52);
    const row=195+44*select;
    box('#5bffe2',148,row-17,5,34,2);
    text('#ffe079','▶',456,row,17);
    box('#231933',178,331,282,12,4);box('#55deb2',202,331,104,3);
    const press=fade((u-9.64)/.46)-fade((u-10.26)/.39);
    person(399,414,1.05,'#7f82de',3,t,{free:1,look:.95,down:-.7},true);
    box('#192237',332,305,31,19,4);
    box(press>.92?'#fcffb0':'#5bffe2',335,308,25,13,2);
    reach(382,309,362-15*press,345-31*press,23,'#7f82de','#f9bc93',1);
    text('#ffedc0',select>.8?'已加入待唱':'選擇下一首',245,316,14);
  }else if(q===2){
    person(199,405,.96,'#68bcdc',3,t+.3,'sit');
    person(367,406,.92,'#fed265',2,t+.8,'sit',true);
    person(489,413,1.05,'#4b94db',0,t+.4,'wave',true);
    oval('#322843',282,410,55,11);box('#302144',277,407,10,37);
    box('#db5b84',260,389,42,18,4);
    for(let j=0;j<8;j++)oval('#ffebae',265+j*4.5,389+3*Math.sin(j),5);
  }else glow('#ff5aa660',320,165,98);
}

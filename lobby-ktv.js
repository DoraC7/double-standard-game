export const accent='#ffaddd',sky='#180f32',floor='#130e25',pad=10;
export const cues=[[.5,.25,'beat'],[2,1,'bell'],[16,15.4,'clap']];
const colors=['#ff569c','#39ebff','#ffce62','#bd86fa'];
export function back({box,grad,oval,glow,text,path,rand},q){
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
  for(const x of [60,580]){
    box('#0c1022',x-37,148,74,162,6);
    for(const y of [181,252]){
      oval('#59386b',x,y,28);oval('#16142a',x,y,24);oval('#9a719b',x,y,12);
    }
  }
}
export function live({ctx,box,oval,glow,text,path,person,at},q,t){
  const c=ctx();
  for(const k of [-1,1]){
    const x=320+k*182,a=x+Math.sin(t*1.6+k)*151;
    path(k<0?'#fd5ce51f':'#66eaff1d',[x-6,86,x+6,86,a+72,443,a-72,443]);
    oval('#ffe9ff24',a,443,72,14);
  }
  if(!q){
    const words=['星光沿著街角亮起','借我一點勇氣','把今天唱給你聽','讓夜風送我們回去'];
    const line=words[Math.floor(t/4)%4],u=t%4/4;
    text('#fff',line,320,267,24);
    c.save();c.beginPath();c.rect(320-line.length*12,245,line.length*24*u,42);c.clip();
    text('#42fafa',line,320,267,24);c.restore();
    for(let i=0;i<33;i++)box(colors[i%4],159+i*10,294,6,-4-7*Math.sin(t*6+i)**2);
  }
  if(q===1)text('#ffe079','▶',456,195,17);
  if(q===3)glow('#ff5aa660',320,165,98);
  if(q!==3){
    person(216,403,.98,'#68bcdc',3,t,'sit');
    person(430,405,.98,'#f38f52',1,t+.7,'sit',true);
    if(!q){
      person(145+4*Math.sin(3*t),399,1.05,colors[0],0,t,'mic');
      person(486,392,.94,colors[1],2,t*1.7,'bell');
    }else if(q===1)person(335,409,1,'#7f82de',1,t,'point');
    else person(320,399,.98,'#fed265',2,t,'wave');
    oval('#160f29',320,435,166,32);oval('#513659',320,426,166,32);
    for(let i=0;i<5;i++){
      const x=200+i*59;
      box('#bceaff66',x,401,18,29,4);box(colors[i%4],x+2,410,14,18,3);
      path('#ffe7ec',[x+10,415,x+16,392],2);
    }
    at(315,446,.8,()=>{path('#181731',[-42,0,8,0],10);oval('#a3b5d9',12,0,10)});
  }
}

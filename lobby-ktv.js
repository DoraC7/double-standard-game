export const accent='#ffaddd',sky='#180f32',floor='#130e25',pad=10;
const shakes=[0,2,10,18,20,34,42,50,52,54,70,78,94,106];
export const cues=[[.5,.04,'beat'],...shakes.map(at=>[112,at+1.04,'bell']),[112,14,'clap'],[112,54,'clap'],[112,94,'clap']];
// A selection changes the queue first. The next title and first line
// only take over when the previous singer finishes the current verse.
const songs=[
  ['城市的星光','星光沿著街角亮起','借我一點勇氣','把今天唱給你聽','讓夜風送我們回去',
    '你把外套掛在椅背','我把雨聲關在門外','螢幕上兩行小字','等我們一起唱完'],
  ['橘子汽水','橘子汽水冒著泡','杯緣留著一圈夏天','桌上的冰已經融化','笑聲還在打著拍子',
    '你接住最後一句','我替你輕輕和聲'],
  ['夜車往南','窗外還有一班車','別急著看時間','再留一首給明天','把副歌交給你',
    '走廊透進一點光','雨停在下一個路口','夜車沿著海岸往南','夜色還捨不得散','我們慢慢走回家']
];
const order=[0,1,2,0,2,1];
let program=0;
const sets=order.map((track,i)=>{
  const start=program;
  program+=(songs[track].length-1)*4;
  return {start,track,next:order[(i+1)%order.length],request:[10,14,22,17,8,11][i]};
});
export function programAt(t){
  const clock=t%program,i=sets.findLastIndex(s=>s.start<=clock);
  const {start,track,next,request}=sets[i],age=clock-start;
  const row=1+Math.floor(age/4),song=songs[track];
  return {picker:i%2,track,next,title:song[0],line:song[row],following:song[row+1]??songs[next][1],
    requestAge:age-request,phoneAge:age-[3,99,13,19,99,4][i],share:i===0||i===3};
}
// The song kiosk and the near end of the banquette meet at x=640.
// Use one path across both panels; the far guest goes around the tea table.
export function kioskTrip(set,id){
  const age=set.requestAge,far=id===1,active=set.picker===id;
  const home=far?1129:727,steps=far?28:12,length=far?6.3:4.15;
  const ramp=n=>{const v=Math.max(0,Math.min(1,n));return v*v*(3-2*v)};
  const travel=x=>x<0?0:x>1?1:(x<.10?5*x*x:x>.9?.9-5*(1-x)**2:x-.05)/.9;
  const inAt=-length-1.3,backAt=1.55;
  const seat=active?1-ramp((age-inAt+.73)/.7)+ramp((age-backAt-length-.12)/.72):1;
  const n=active?steps*(1-travel((age-inAt)/length)+travel((age-backAt)/length)):steps;
  const xAt=i=>399+(home-399)*(i/steps);
  const floorAt=x=>414+(far?57:15)*ramp((x-489)/234)*ramp((home-x)/(far?116:100));
  const x=xAt(n),floor=floorAt(x);
  const m=Math.round(n),phase=m===0?n*2:m===steps?1-2*(steps-n):n-m+.5;
  const pace=ramp(n)*ramp(steps-n),bob=2.2*Math.sin(Math.PI*n)**2-27*seat;
  const turn=active?ramp((age-.68)/.81)-ramp((age-backAt-length)/.82):0;
  const press=active?ramp((age+.36)/.46)-ramp((age-.26)/.39):0;
  const foot=k=>{
    const swing=(m%2===0)===(k>0);
    const a=Math.max(0,m-1),b=Math.min(steps,m+1);
    const target=xAt(swing?a+(b-a)*ramp(phase):m);
    const lift=swing?8*Math.sin(Math.PI*phase)**2:0;
    // Give the last two planted shoes a wider stance by the cushion.
    const width=8+6*ramp((target-home+48)/48);
    return {x:(x-target)/1.05+width*k,y:(floorAt(target)-floor)/1.05-lift};
  };
  return {x,floor,pace,n,foot,bob,turn,seat,press,active};
}
function kioskGuests(a,set,t,q){
  // Paint seated friends first, then the one crossing in front of them.
  for(const id of [1-set.picker,set.picker]){
    const p=kioskTrip(set,id),{seat,turn,press,bob,pace,n}=p;
    const x=p.x-(q-1)*640,y=p.floor-1.05*bob;
    if(x< -70||x>710)continue;
    const shirt=id?'#7f82de':'#4b94db',skin=id?'#f9bc93':'#edaa7d';
    const look=1-seat*(id?.17:1.8);
    a.person(x,y,1.05,shirt,id?3:0,t,{free:1,look,lean:0,yaw:.86*look,walk:n*28,
      direction:-1,foot:p.foot,turn,bob,pace,settle:seat,down:-.7+2.45*press+.53*seat,nod:.55*press},true);
    const side=1-2*turn;
    const wrist=x-(22-5*seat)*side-10*pace*Math.cos(n*Math.PI);
    const hy=y-63-3*pace+4*seat;
    a.reach(x-16.8*side,y-105,wrist+(347-wrist)*press,hy+(314-hy)*press,23,shirt,skin,-1);
  }
}
// A handoff is a breath, not a missing section of the line. Keep the
// four-second row clock, but only advance the highlight over sung time.
const exchanges=[[0,0,0],[28,12,0],[64,4,12]];
const passes=exchanges.flatMap(([start,first,second])=>[start+first+7,start+first+second+14]);
const breath=1.75;
export function vocalAt(t){
  const age=t%112,start=age-age%4;
  const i=passes.findLastIndex(at=>age>=at);
  const singer=i<0?0:age<passes[i]+breath?-1:(i+1)%2;
  const sung=at=>{
    let length=at-start;
    for(const p of passes)length-=Math.max(0,Math.min(at,p+breath)-Math.max(start,p));
    return length;
  };
  return {singer,progress:sung(age)/sung(start+4)};
}
// A friend sometimes joins for the penultimate line. Skip it if the two
// leads will trade the mic or the friend would still be applauding.
const refrains=sets.map(({start,track})=>start+(songs[track].length-3)*4);
export function harmonyAt(t){
  const age=t%program;
  const mark=refrains.find(at=>age>=at-1.46&&age<at+5.46);
  if(mark===undefined)return;
  const u=age-mark,line=(t-u)%112;
  if(passes.some(at=>at>line-3.5&&at<line+5.5))return;
  const ease=(at,d)=>{const f=Math.max(0,Math.min(1,(u-at)/d));return f*f*(3-2*f)};
  const grip=ease(-1.46,.59)-ease(4.87,.59);
  const lift=ease(-.74,.68)-ease(4.08,.67);
  return {grip,lift,singing:u>=0&&u<4};
}
const colors=['#ff569c','#39ebff','#ffce62','#bd86fa'];
let table;
export function back({floorJoints,box,grad,oval,glow,text,path,rand,layer,ctx,at,person},q){
  if(!q){
    // One low table faces the main screen.
    table=layer(336,92,()=>{
      ctx().translate(-152,-378);
      oval('#160f29',320,435,166,32);oval('#513659',320,426,166,32);
      oval('#9e80cd42',320,417,150,17);
      for(let i=0;i<5;i++){
        const x=[205,253,332,392,436][i],y=[428,437,421,435,426][i];
        const h=[33,21,29,36,24][i],r=[9,12,10,9,11][i];
        oval('#1a10399e',x+3,y+2,r+8,5);
        oval('#bd8caa',x,y,r+4,4);
        box('#9fe8ff55',x-r,y-h,r*2,h,4);
        box(['#e33865','#ef9b29','#489acf','#932c60','#76ba3d'][i],x-r+2,y-h+7,2*r-4,h-8,3);
        oval('#fffcebbf',x,y-h,r,2.5);
        path('#fefffdba',[x-r+2,y-h+2,x-r+2,y-6],2);
        if(i%2===0)path('#ffd6a3',[x,y-h+10,x+6,y-h-9,x+12,y-h-12],2.4);
        else {oval('#fff0a0',x+6,y-h,6);oval('#ffa82d',x+6,y-h,4)}
        for(let j=0;j<3;j++)box('#ffffff6b',x-6+j*4,y-h+5+j%2*4,5,5,1);
      }
      oval('#342139',371,447,33,8);oval('#e3b589',370,444,33,7);
      for(let i=0;i<20;i++)oval(i%2?'#ffbd43':'#ffeb9d',370+24*Math.sin(i*8),441+4*Math.cos(i*7),4,3);
    });
  }
  box(grad(0,680,sky,'#3a194a','#582957','#261531',floor),0,0,640,680);
  for(let i=0;i<16;i++){
    const x=i*40;
    box('#140e2b88',x,90,36,280,5);
    box('#ff93cd2e',x+2,92,2,274);
  }
  floorJoints('#eb68ff26',2,16,424,680);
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
    // Window lights reflected in the river on the karaoke screen.
    box(grad(223,21,'#702e62','#ec746e'),120,223,400,21);
    for(let i=0;i<84;i++){
      const x=124+(i*37)%382;
      box(i%3?'#ffb85d91':'#ffdcd4aa',x,224+i*13%19,4+i%9,1);
    }
    path('#241632',[121,218,199,221,290,219,389,217,520,218],3);
    for(const x of [225,423]){
      path('#1a1834',[x,223,x,181,x+7,181,x+7,223],3);
      for(const k of [-1,1])path('#261737',[x+4,181,x+35*k,210,x+93*k,218],2);
      for(let j=-4;j<=4;j++)box('#ffe496',x+4+j*9,185+Math.abs(j)*7,2,2);
    }
    box('#160f36ce',120,244,400,54);
  }else if(q===1){
    box('#100e27',121,119,398,207,14);box('#37235c',131,128,378,190,8);
    text(accent,'點歌台    /    NEXT UP',320,154,22);
    for(let i=0;i<3;i++)box('#221738',148,176+i*44,344,38,7);
  }else if(q===2){
    for(let i=0;i<5;i++){
      box('#162045',100+i*90,148,77,146,10);
      for(let j=0;j<20;j++)box(colors[i%4],105+i*90+rand()*65,152+rand()*135,2,2);
    }
    glow('#ff338baa',320,203,120);text('#fff1fa','午夜俱樂部',320,209,42);
    text('#9ae6ff','ROOM   •   08',320,254,17);
  }else{
    box('#291930',229,118,182,294);box('#62364a',240,130,160,273);
    box('#180e26',270,161,98,134,12);
    box(grad(167,122,'#a884b8','#f5997d','#805079'),276,167,86,122,8);
    path('#fbd9cb45',[242,404,398,404,467,451,261,451]);
    box('#ffdbac',241,402,157,2);
    box('#ffce89',364,306,8,43,4);
  }
  if(q===0||q===2){
    for(let i=0;i<8;i++){
      box(grad(308,105,q?'#374793':'#af427a','#5e2357','#241132'),i*80,308,79,106,10);
      for(let j=0;j<2;j++){
        const x=i*80+20+39*j;
        path('#ffb6d62e',[x-16,311,x,331,x+17,311],1.6);
        path('#240e304a',[x-14,351,x,331,x+16,352],2);
        oval('#35163199',x,332,3.5);oval('#ffe4a077',x,331,2);
      }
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
export function live({ctx,box,oval,glow,text,path,person,at,reach,forward,fingers},q,t,left,right){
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

  const set=programAt(t),voice=!q&&vocalAt(t);
  if(!q){
    const {title,line,following}=set,u=voice.progress;
    box('#271b41',200,145,240,22,5);
    text('#fff2de','原創練唱    /    '+title,320,159,14);
    text('#ffe9cb',following,320,286,11);
    text('#fff',line,320,260,24);
    c.save();c.beginPath();c.rect(320-line.length*12,245,line.length*24*u,42);c.clip();
    text('#42fafa',line,320,260,24);c.restore();
    for(let i=0;i<33;i++)box(colors[i%4],159+i*10,302,6,-3-(4+4*pulse)*Math.sin(t*6+i)**2);
  }
  const fade=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
  // Leave the mic with its current singer for whole extra lines.
  const age=t%112,[start,first,second]=exchanges.findLast(([at])=>age>=at);
  const local=age-start;
  const u=q===1?set.requestAge+10:q===2?set.phoneAge+3.18:
    local<first?0:local<first+10?local-first:Math.min(16,Math.max(10,local-first-second));
  if(!q){
    // One microphone for two singers. The next hand arrives before release.
    // Both wrists follow sockets on the rotating handle. Hold the mic
    // upright until the new grip closes, including on the return pass.
    const ramp=(start,duration)=>fade((u-start)/duration);
    const out=ramp(6.86,.82)-ramp(15.04,.82);
    const across=ramp(8.15,.75)-ramp(13.94,.75);
    const middle=out-across,angle=-.84+.84*(out+across);
    const mx=178+23*(out+across),my=332+17*middle;
    const glance=ramp(6.43,.52)-ramp(8.7,.71)+ramp(13.61,.44)-ramp(15.38,.6);
    const leftGrip=1-ramp(7.88,.27)+ramp(14.4,.27);
    const rightGrip=ramp(7.32,.36)-ramp(14.74,.3);
    person(153,433,1,colors[0],0,t,{free:1,singing:voice.singer===0,look:.6+.4*glance,yaw:.46+.42*glance,lean:1.6*middle,down:1.6*middle-.65*(1-glance),smile:.34*across});
    person(249,433,1,colors[3],1,t+.37,{free:1,singing:voice.singer===1,look:.61+.39*glance,yaw:.49+.39*glance,lean:1.4*middle,down:1.55*middle-.73*(1-glance),smile:.25*(1-out)},true);
    for(const side of [-1,1]){
      const grip=side<0?leftGrip:rightGrip,dy=side*6*middle;
      const x=mx-dy*Math.sin(angle),y=my+dy*Math.cos(angle);
      // Hang just outside the hip. Lead with the wrist before closing
      // the fingers, then retrace the same arc after the handoff.
      const hx=x+(201+side*25-x)*(1-grip)-side*2*Math.sin(Math.PI*grip);
      const hy=y+(376-y)*(1-grip)-4*Math.sin(Math.PI*grip);
      const skin=side<0?'#edaa7d':'#ffca92';
      // Attach the passing arm to the same leaning, breathing body.
      const clock=side<0?t:t+.37;
      const breath=Math.sin(clock*(side<0?1.32:1.45)+(side<0?0:2.6)+.3*Math.sin(clock*.57));
      reach(201+side*(32-(side<0?1.6:1.4)*middle),333+.63*breath,hx,hy,23,side<0?colors[0]:colors[3],skin,-side*(1-2.1*grip*(1-middle)));
      if(grip<1)at(hx,hy,1,()=>{
        c.rotate(side*grip*.72);
        for(let j=-1;j<=1;j++)path(skin,[j*2.6,2,j*3,8-4*grip-Math.abs(j)],2.6);
        path(skin,[-side*3,-1,-side*6,3],3);
      });
    }
    at(mx,my,1,()=>{
      c.rotate(angle);
      box('#261b36',-4,-15,8,28,3);
      oval('#7293b4',0,-17,8);oval('#cbe4ec',-1,-18,6.5,6);
      for(let i=-1;i<=1;i++)path('#52657d9e',[-5,-18+i*3,5,-18+i*3],1);
      box('#ff4494',-4,-9,8,3);
      if(leftGrip>.97)fingers(0,-6*middle,0,'#edaa7d');
      if(rightGrip>.97)fingers(0,6*middle,0,'#ffca92',-1);
    });
    // The spare mic lives on the armrest, not across the drinks table.
    const join=harmonyAt(t),lift=join?.lift??0;
    const lean=join?1.26+4.7*join.grip-3.9*lift:1.26;
    const seat=join?{seated:true,free:1,lean,down:2*join.grip-2.5*lift,singing:join.singing}:
      u>=13.75&&u<15.75?{seated:true,applause:u}:'sit';
    person(407,405,.98,'#f38f52',1,t,seat,true);
    box('#442840',345,368,32,26,7);oval('#734063',361,370,16,5);
    oval('#1c1934',361,370,8,3);
    const x=361+18*lift,y=358-23*lift-6*Math.sin(Math.PI*lift);
    if(join){
      const breath=.63*Math.sin(t*1.45+2.6+.3*Math.sin(t*.57));
      const hx=387+(x-387)*join.grip,hy=377+(y-377)*join.grip;
      reach(407-.98*(16+lean),405+.98*(breath-73),hx,hy,23,'#f38f52','#ffca92',-1);
      if(join.grip<.97)at(hx,hy,1,()=>{
        c.rotate(.92*join.grip);
        for(let j=-1;j<=1;j++)path('#ffca92',[j*2.4,2,j*3,10-6*join.grip-Math.abs(j)],2.5);
      });
    }
    at(x,y,1,()=>{
      c.rotate(.82*lift);
      box('#19172b',-4,-15,8,28,2);
      oval('#8aa9d2',0,-17,8);oval('#d9e7fc',-1,-18,6,5);
      for(let i=-1;i<=1;i++)path('#454568b8',[-5,-18+i*3,5,-18+i*3],1);
      box('#64efff',-4,-9,8,3);
      if(join?.grip>.97)fingers(0,0,0,'#ffca92',-1);
    });
    box('#502b50',352,370,18,4,2);box(lift?'#824e76':'#80ffbd',359,371,4,2,1);
    person(493,420,.96,colors[1],2,t,{shake:age-shakes.findLast(at=>age>=at)});
    table(152,378);
  }else if(q===1){
    // Move the highlight and pointer together. A confirmed request stays
    // selected until the next visit to the controls.
    const select=fade((u-10)/.44);
    const row=195+44*(set.track+(set.next-set.track)*select);
    box('#72368f',148,row-19,344,38,7);
    songs.forEach(([title],i)=>{
      text('#fff','0'+(i+1)+'   '+title,170,194+i*44,18,275,'left');
    });
    box('#5bffe2',148,row-17,5,34,2);
    text('#ffe079','▶',456,row,17);
    box('#231933',178,331,282,12,4);box('#55deb2',202,331,104,3);
    const press=kioskTrip(set,set.picker).press;
    box('#192237',332,305,31,19,4);
    box(press>.92?'#fcffb0':'#5bffe2',335,308,25,13,2);
    text('#ffedc0',select===1?'待唱：'+songs[set.next][0]:'選擇下一首',245,316,14);
  }else if(q===2){
    // People at the back do not all perform the same reaction.
    // One checks a phone while a friend glances over at the screen.
    const check=fade((u-3.18)/1.04)-fade((u-(set.share?10.83:6.88))/1.24);
    const glance=set.share?fade((u-6.46)/.62)-fade((u-8.03)/.85):0;
    const glanceAcross=set.share?fade((u-11.7)/.67)-fade((u-13.8)/.74):0;
    person(199,405,.96,'#68bcdc',3,t+.3,{seated:true,look:.85,yaw:.86-.55*check,down:2.75*check-.42,lean:4*check,free:1});
    person(367,406,.92,'#fed265',2,t+.8,{seated:true,look:.85-1.6*glanceAcross,yaw:.45+.47*glance-.98*glanceAcross,down:.7*glance-.38,lean:2+3*glance},true);
    const px=221+9*check,py=374-42*check;
    forward(214+4*check,335,px,py,22,'#68bcdc','#f9bc93');
    at(px,py,1,()=>{
      c.rotate(-.2-.18*check);
      box('#171a2a',-6,-17,13,23,2);
      box('#506179',-5,-16,11,21,1);
      oval('#121824',-2,-13,1.7);
      oval('#121824',-2,-9,1.7);
      oval('#e3dbb6',1,-13,1.1);
      fingers(-4,1,.12,'#f9bc93');
    });
    oval('#322843',282,410,55,11);box('#302144',277,407,10,37);
    box('#db5b84',260,389,42,18,4);
    for(let j=0;j<8;j++)oval('#ffebae',265+j*4.5,389+3*Math.sin(j),5);
  }else{
    // Frosted transom: a passing shadow is visible only inside the
    // window. Irregular corridor traffic leaves the room at rest between visits.
    const clock=t%149,pass=[2,19,54,62,104,137];
    const i=pass.findLastIndex(at=>clock>=at),age=clock-pass[i];
    const f=age/(1.45+.29*(i%3));
    if(f>=0&&f<=1){
      const x=230+178*(i%2?1-f:f),y=197+6*(i%3)+2*Math.sin(13*f);
      c.save();c.beginPath();c.rect(276,167,86,122);c.clip();
      oval('#3119317a',x,y,15,19);
      oval('#3119317a',x,y+56,33,45);
      c.restore();
    }
    box('#240e3373',276,200,86,48);
    text('#ffe5ab','08',319,224,37);
    glow('#ff5aa660',320,165,98);
  }
  if(q===1||q===2)kioskGuests({person,reach},set,t,q);
}

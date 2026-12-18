// Two illustrated street-level views. Stage coordinates follow the lobby poster.
export function startTaiwan(canvas, motion, market, camera) {
  const poster=document.querySelector('.feature-poster');
  const layer=document.createElement('canvas');
  const live=canvas.getContext('2d',{alpha:false});
  const background=layer.getContext('2d',{alpha:false});
  const {sin,cos,PI,floor}=Math, tau=2*PI;
  let c,seed,t=0,frame=0,last=0,due=0,key='',bounce=-1;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  function box(x,y,w,h,color) { c.fillStyle=color;c.fillRect(x,y,w,h); }
  function oval(x,y,w,h,color,a=0) {
    c.beginPath();c.ellipse(x,y,w,h,a,0,tau);c.fillStyle=color;c.fill();
  }
  function path(color,width,...points) {
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke();}
    else {c.fillStyle=color;c.fill();}
  }
  function ramp(a,b,...colors) {
    const g=c.createLinearGradient(0,a,0,b);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function glow(x,y,r,color) {
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,'transparent');
    box(x-r,y-r,2*r,2*r,g);
  }
  function text(s,x,y,size,color) {
    c.font='900 '+size+'px system-ui,sans-serif';c.textAlign='center';
    c.fillStyle=color;c.fillText(s,x,y);
  }
  const shirts=['#f9e8bb','#cd4c40','#397a9c','#efae38','#348782','#73518a','#e38378'];
  function person(x,y,k,i,pace,action='walk',dir=1,strideLength=72) {
    const child=!market, run=action==='run', skip=action==='skip', dribble=action==='ball';
    const step=skip||dribble?0:sin(pace);
    const lift=Math.max(0,sin(pace));
    const jump=market?(action==='vendor'?0:1.1*(1-cos(2*pace))):skip?lift*(9+i)-2*Math.max(0,-cos(pace))**6:
      run?2.6-3*cos(2*pace-2.25):dribble?-2+2*sin(pace):Math.abs(step);
    const skin=market?'#cc8061':'#e7a36d',hair=i%3?'#292237':'#49312c';
    const cloth=child&&i%2===0?'#fff8db':shirts[i%7];
    c.save();c.translate(x,y);c.scale(dir*k,k);
    oval(0,0,market?16:21,3,market?'#130e22aa':'#45374755');
    c.translate(0,-jump);
    const waist=child?-24:-31, shoulder=waist-(child?16:21);
    for(const s of [-1,1]) {
      let stride=s*step, knee=stride*5+3, foot=stride*8+s*3;
      let fy=jump-5*Math.max(0,-cos(pace)*s);
      if(market && action!=='vendor'){
        const phase=(pace/tau+(s<0?.5:0))%1;
        const u=Math.max(0,(phase-.56)/.44);
        foot=strideLength*(.28-phase+u*u*(3-2*u));
        fy=jump-5*sin(PI*u)**2;
        knee=foot*.52+2+4*sin(PI*u)**2;
      }else if(run){
        // Plant for 36% of a stride, then fold the heel and drive the knee.
        const phase=(pace/tau+(s<0?.5:0))%1;
        const u=Math.max(0,(phase-.36)/.64);
        foot=strideLength*(.18-phase+u*u*(3-2*u));
        fy=jump-18*sin(PI*u)*(1.25-u);
        knee=foot*.48+3+9*sin(PI*u);
      }else if(skip){
        foot=s*4;fy=Math.min(0,jump)-lift*2;knee=foot+3+lift*3-Math.min(0,jump);
      }else if(dribble){
        foot=s*9;knee=foot*.6+5-jump;
      }
      path(child?skin:'#21233c',5,s*3,waist,knee,waist*.48,foot,fy-3);
      path(child?'#233f6a':'#342a42',7,s*3,waist,knee,waist*.56);
      path(i%3?'#fff2ce':'#30334b',3.8,foot-1,fy-2,foot+3,fy-2);
    }
    const lean=run?4+i%3+sin(2*pace):dribble?5-2*sin(pace):skip?cos(pace):0;
    path(cloth,0,-8,waist+1,lean-7,shoulder,lean+5,shoulder-2,9,waist+1);
    path('#29183145',0,-8,waist+1,lean-7,shoulder,lean-2,shoulder+2,-2,waist);
    if(child)box(lean-1,shoulder+4,5,2,'#22619a');
    if(market&&i%3===0){box(-10,shoulder+4,12,16,'#321e31');box(-8,shoulder+6,8,5,'#9c5a45');}
    for(const s of [-1,1]) {
      const pump=s*cos(pace+.32);
      const grip=action==='umbrella'&&s===1;
      const ex=grip?8:market?4*s-pump*5:skip?11*s:run?lean+3*s-10*pump:lean+4*s-step*s*5;
      const hx=grip?12:market?ex+3-pump*4:skip?15*s+2*cos(pace):dribble&&s===1?20:ex+(run?8-3*pump:2);
      const hy=grip?-39:market?waist+1-3*pump*pump:skip?waist+1+2*sin(pace):dribble&&s===1?waist-5-10*sin(pace):waist+(run?-9+6*pump:1);
      path(s<0?skin:'#b46d56',3.7,lean+s*5,shoulder+2,ex,shoulder+11,hx,hy);
      path(cloth,6,lean+s*5,shoulder+2,ex,shoulder+7);
    }
    const cy=shoulder-8;
    oval(lean,cy,8,9,skin);
    oval(lean-2,cy-3,8.7,7.3,hair);
    oval(lean-6,cy+1,3,5,hair);
    if(i%4===1)oval(lean-10,cy+1,4,7,hair,.45*sin(pace));
    if(child&&i%3===0){oval(lean,cy-6,9,5,'#d94135');box(lean,cy-5,13,2,'#ff6433');}
    oval(lean+5,cy+1,1,1.4,'#302030');
    if(market)path('#ffba6588',1.4,lean+6,cy-7,lean+8,cy-3,lean+8,cy);
    if(skip){
      const wrist=waist+1+2*sin(pace);
      c.beginPath();c.moveTo(-15+2*cos(pace),wrist);
      c.bezierCurveTo(-38,waist+58*sin(pace)-8,38,waist+58*sin(pace)-8,15+2*cos(pace),wrist);
      c.strokeStyle='#fef3a0';c.lineWidth=1.8;c.stroke();
    }
    c.restore();
  }

  function school() {
    box(-2400,-1600,4800,4200,ramp(-170,280,'#3184bc','#8bd4ed','#ffe6aa'));
    glow(460,28,158,'#fffebcb0');
    for(let i=0;i<65;i++){
      const x=rand()*2400-1200,y=rand()*170-48;
      for(let j=0;j<6;j++)oval(x+j*15,y,12+rand()*26,5+rand()*15,'#fffefa66');
    }
    for(let j=0;j<2;j++)for(let i=-1200;i<1500;i+=2){
      const y=145+j*15+18*sin(i*.017+j)+8*sin(i*.035)+rand()*3;
      box(i,y,3,110,j?'#558f80':'#6798a4');
    }
    // Tile-faced classrooms, open corridors, rails and the clock tower.
    box(-800,140,2200,106,'#b96044');
    for(let f=0;f<3;f++){
      const y=143+32*f;
      for(let i=-760;i<1400;i+=46){
        box(i,y,44,24,'#683d39');box(i+3,y+2,34,18,'#386778');
        for(let a=0;a<4;a++){box(i+4+a*8,y+3,6,14,rand()<.35?'#82b3b1':'#345262');}
        box(i+39,y,5,28,'#f7d099');box(i,y+19,46,8,'#f7be81');
        for(let a=0;a<7;a++)box(i+a*6,y+14,1,6,'#eed9b7');
      }
      box(-800,y-5,2200,5,'#ffe7ae');box(-800,y,2200,4,'#542c305e');
      box(-800,y+13,2200,1.5,'#ffeece');
    }
    for(const x of [237,-405,920]) {
      box(x-43,112,86,128,'#d5784d');box(x-32,120,64,117,'#ffdb9c');
      path('#834638',0,x-56,114,x,85,x+56,114);
      path('#ffca80',4,x-54,112,x,84,x+54,112);
      oval(x,138,17,17,'#764636');oval(x,138,14,14,'#fff8d6');
      path('#29374d',2,x-8,134,x,138,x+4,129);
      text('陽光國小',x,179,16,'#783d2a');
      box(x-21,192,42,47,'#435963');oval(x,194,21,11,'#435963');box(x-1,190,2,50,'#d59b6b');
    }
    box(-2400,236,4800,2400,ramp(236,500,'#a8cd56','#4f934d','#31604a'));
    for(let x=-1100;x<1400;x+=35+rand()*34){
      if(x>172&&x<300)continue;
      const h=45+rand()*54;
      box(x,244-h,6,h,'#6c5030');
      for(let j=0;j<65;j++){
        const a=rand()*tau,r=rand()*33;
        oval(x+cos(a)*r,253-h+sin(a)*r,5+rand()*9,5+rand()*6,
          ['#205d49','#347747','#589338','#8ab940','#c3d657'][Math.min(4,floor((1-sin(a))*1.6+rand()*1.5))]);
      }
    }
    box(-1900,251,3800,66,'#599e84');
    for(const y of [255,311])box(-1800,y,3600,2,'#fff5c8');
    for(const x of [427,-230,950]){
      oval(x,286,78,20,'#ea9560');
      box(x,176,5,116,'#264b5c');box(x-33,170,66,43,'#e8f3d8');
      box(x-30,173,60,37,'#87b3ae');box(x-14,187,28,22,'#fff9db');box(x-11,190,22,17,'#79a0a9');
      for(let i=-3;i<=3;i++)path('#fff7ce',1,x+i*4,208,x+i*2,227,x-i*4,208);
      oval(x,208,16,3,'#e54a2e');
    }
    box(-2300,321,4600,122,ramp(321,443,'#cf6340','#eb8751','#ae463b'));
    for(let i=0;i<5;i++)box(-2300,322+7*i*i,4600,2,'#fff3ce');
    for(let x=-1200;x<1800;x+=155)path('#fff3ce',2,x,322,x+(x-300)*.27,435);
    for(let i=0;i<3600;i++){
      const x=rand()*2400-1000,y=rand()*540+235;
      box(x,y,rand()*5,1,rand()>.5?'#ffec9e4a':'#431e2624');
    }
    for(let i=0;i<380;i++){
      const x=rand()*1800-640,y=rand()*350+450;
      path('#bbdb673d',2,x,y,x+6,y-6-rand()*10);
    }
  }
  function race(count,gap,speed,y,size,offset){
    for(let i=0;i<count;i++){
      const id=i+offset, seed=id*2.4+y;
      // Bounded surges keep runners in their lane without overtaking through one another.
      const distance=t*speed+gap*(.13*sin(t*(.64+.08*(id%4))+seed)+.09*cos(seed));
      const x=((i*gap+offset*93+distance+count*gap)%(count*gap))-390;
      const k=size*(1+.065*sin(seed)), stride=68+9*cos(seed*1.7);
      person(x,y+2*sin(seed),k,id,((distance/(k*stride)+id*.618)%1+1)*tau,'run',1,stride);
    }
  }
  function recess(){
    for(let i=0;i<17;i++){
      const d=t*24+23*sin(t*.74+i*3);
      const x=((i*139+d+1330)%1330)-370;
      person(x,251+i%3*4,.45,i,d/(4.3+i%4)+i);
    }
    for(let i=0;i<3;i++){
      const turns=[6,9,5][i], rate=[1.38,1.84,1.12][i];
      const beat=((t+i*2.7)*rate)%(turns+1.3+i*.54);
      const angle=tau*Math.min(turns,beat);
      person(98+i*45,295+i%2*8,.94,i+1,angle+.17*sin(angle),'skip');
    }
    const cycle=t*1.42+.21*sin(t*2.1);
    const f=cycle%1;
    person(373,299,1.15,6,cycle*tau-PI/2,'ball');
    const by=290-4*f*(1-f)*(30+4*cos(t*2.1));
    oval(396,299,10,2,'#49213b77');oval(396,by,9,9,'#ec702d');
    path('#773619',1.4,387,by,405,by);path('#773619',1.4,396,by-9,396,by+9);
    if(bounce!==floor(cycle)){
      if(bounce>=0) document.dispatchEvent(new Event('court-bounce'));
      bounce=floor(cycle);
    }
    race(8,172,113,347,1.05,2);
    race(9,229,156,405,1.38,3);
  }

  function lantern(x,y,r){
    glow(x,y,r*2.4,'#ffb32966');
    box(x-r*.4,y-r*1.32,r*.8,r*2.61,'#932d22');
    oval(x,y,r,r*1.19,ramp(y-r,y+r,'#ee821c','#fff598','#ffd633','#f09818'));
    for(let i=-3;i<=3;i++){
      const k=i*.27;
      path('#b465183d',.9,x-r*Math.sqrt(1-k*k),y+k*r,x+r*Math.sqrt(1-k*k),y+k*r);
    }
    if(r>9)text('基隆',x,y+r*.24,r*.76,'#a44323');
  }
  // Project each depth plane around the street centre. Near planes move
  // further during the camera arc; the far skyline remains in the distance.
  let yaw=0,pitch=0;
  function plane(depth){
    const pan=-(114+depth*55)*Math.tan(yaw*.72);
    const rise=(76+depth*12)*pitch;
    c.setTransform(scale,0,0,scale,ox,oy);
    c.translate(280+pan,228+rise);
    c.scale(1+.08*yaw*yaw,1+.035*pitch*pitch);
    c.translate(-280,-228);
  }
  function night(){
    plane(0);
    box(-2400,-1700,4800,4400,ramp(-210,280,'#131333','#503358','#ef765e'));
    for(let x=-1500;x<1800;x+=59){
      const y=rand()*148-32+155*Math.exp(-Math.abs(x-271)/108);
      box(x,y,59,330,'#1d203b');box(x+8,y-18,28,18,'#191b33');
      for(let j=y+7;j<240;j+=21)for(let k=0;k<4;k++)
        box(x+4+k*14,j,10,14,rand()>.65?'#ffbf6988':'#44507a88');
    }
    // Waterfront shops recede towards the port.
    box(190,194,180,66,ramp(194,260,'#302449','#ed8260'));
    for(let j=0;j<7;j++){
      const x=189+j*27,y=104+(j*31)%59;
      box(x,y,26,250-y,j%2?'#253350':'#352748');
      box(x+5,y-6,14,6,'#1b223f');
      for(let h=y+6;h<208;h+=14)for(let k=0;k<3;k++)
        box(x+3+k*7,h,5,8,(h+k+j)%3?'#556684':'#ffb97b');
      box(x,209,26,50,'#391e33');
      box(x+2,222,22,23,'#ffa356');
      box(x,209,26,10,j%2?'#ee6554':'#43b5ad');
      box(x+4,229,13,16,'#733442');
    }
    for(const x of [213,343])box(x,145,4,115,'#281731');
    box(209,143,142,39,'#ffaf65');box(212,146,136,33,'#182840');
    text('基隆夜市',280,171,24,'#ffdfa2');
    for(let j=0;j<9;j++)lantern(216+j*16,188+10*sin(j*PI/8),5);
    plane(.45);
    box(-2400,260,4800,2000,ramp(260,640,'#773e55','#352839','#111932'));
    for(let i=0;i<3600;i++){
      const y=260+rand()**2*580,x=280+(rand()-.5)*(680+2*(y-260));
      box(x,y,rand()*(4+(y-260)*.09),1+rand()*2,Math.abs(x-280)<50?'#ffab5738':rand()<.4?'#ff79794a':'#91b8fa39');
    }
    for(let j=0;j<11;j++)box(-1900,264+5*j*j,3800,2,'#120f294d');
    for(const side of [-1,1]){
      for(let j=0;j<10;j++){
        const x=280+side*(28+j*23);
        path('#1d162747',1,x,260,x+side*(x-280)*side*6,1050);
      }
      for(let i=0;i<8;i++){
        const x=280+side*(66+36*i),y=255+i*11;
        box(x-18,y-73,38,75,'#361f38');
        box(x-18,y-73,38,15,i%2?'#ff7531':'#ffdc86');
        box(x-16,y-52,32,23,'#ffb555');box(x-12,y-48,24,18,'#984234');
        text(String(15+i),x,y-61,12,'#821e29');
      }
      plane(1);
      const x=side<0?88:472;
      c.save();
      c.translate(x,260);
      c.transform(1+.12*side*yaw,-.07*yaw,0,1+.07*side*yaw,0,0);
      c.translate(-x,-260);
      const edge=x-89*side, w=-34*yaw;
      if(side*w<0){
        path('#602333',0,edge,122,edge+w,149,edge+w,319,edge,347);
        path('#e6a454',0,edge,171,edge+w,189,edge+w,254,edge,270);
        for(let j=1;j<5;j++){
          const q=j/5;
          path('#783a36',2,edge+w*q,171+18*q,edge+w*q,270-16*q);
        }
        path('#ffd68c',3,edge,122,edge+w,149,edge+w,167,edge,150);
      }
      box(x-87,137,174,204,'#471d29');box(x-84,146,168,135,ramp(150,270,'#722d2e','#ffc470','#fff0b4'));
      for(let j=0;j<12;j++)box(x-78+13*j,167,8,77,'#57223932');
      box(x-93,120,186,47,'#952732');box(x-90,123,180,40,'#ffe7aa');
      text(side<0?'鼎邊趖':'營養三明治',x-side*14,154,side<0?31:25,'#b62723');
      for(let j=0;j<14;j++){
        const px=x-98+j*14;
        box(px,167,14,18,j%2?'#c53d36':'#ffb650');
        oval(px+7,185,7,5,j%2?'#a32932':'#ffd595');
      }
      for(let j=-1;j<=1;j++){
        glow(x+59*j,196,45,'#ffda6288');oval(x+59*j,196,5,7,'#fff8d7');
      }
      person(x+19,290,1.12,4,0,'vendor');
      box(x-89,276,178,71,'#912e2b');box(x-90,270,180,10,'#ffe5a1');
      for(let j=0;j<13;j++)box(x-83+j*13,283,9,59,'#3f18338c');
      text(side<0?'手工現做':'現點現炸',x,320,21,'#ffd991');
      for(let j=-1;j<=1;j++){
        const px=x+j*51;
        box(px-23,253,46,16,'#787685');oval(px,253,23,6,'#e3e2cf');
        oval(px,253,20,4,side<0?'#ac5223':'#ce742e');
        for(let k=0;k<7;k++)oval(px+rand()*29-14,252-rand()*4,5,3,k%2?'#ffdf7e':'#f9a23a');
      }
      for(const j of [-1,1])box(x+j*83,183,4,91,'#5b3041');
      box(x+side*75-19,94,38,127,'#ffcb53');box(x+side*75-16,97,32,121,'#a6282c');
      [...(side<0?'泡泡冰':'天婦羅')].forEach((ch,j)=>text(ch,x+side*75,129+j*37,26,'#fff3ac'));
      c.restore();
      plane(.45);
      for(let i=0;i<7;i++){
        const px=280+side*(63+i*19+i*i*3.1),py=109-i*3-i*i*.84;
        path('#302334',1.6,px,-600,px,py);lantern(px,py,6+i*1.7);
      }
    }
    plane(1.55);
    for(let row=0;row<2;row++){
      const y=18+row*38;
      for(let i=-38;i<=38;i++){
        const x=280+i*43,py=y+20*cos(i*.34);
        path('#261933',2,x,py-17,x+43,y+20*cos((i+1)*.34)-17);
        lantern(x,py,15-row*3);
      }
    }
  }
  function marketLife(){
    plane(1);
    for(const side of [-1,1]){
      const center=side<0?88:472;
      c.save();
      c.translate(center,260);
      c.transform(1+.12*side*yaw,-.07*yaw,0,1+.07*side*yaw,0,0);
      c.translate(-center,-260);
      for(const x of [center-51,center+51])for(let j=0;j<6;j++){
      const a=(t*.52+j*.161+x)%1;
      oval(x+9*sin(6*a+x),249-51*a,3+7*a,8+6*a,'rgba(255,244,202,'+(.19*(1-a))+')',sin(a*7)*.44);
    }
      c.restore();
    }
    plane(1);
    // Enumerate only visible walkers on an unbounded street. Their identity
    // and step phase never wrap at a viewport edge.
    function lane(left,right,gap,speed,y,size,dir,offset){
      const scroll=t*speed;
      const start=Math.floor((left-dir*scroll-100)/gap);
      for(let n=start;n*gap+dir*scroll<right+100;n++){
        const i=((n+offset)%101+101)%101;
        const k=size*(1+.064*sin(i*7));
        const d=scroll+gap*.16*sin(i*13+t*(.46+.04*(i%5)))+gap*.12*cos(i*3);
        const x=n*gap+dir*d, ground=y+size*5*sin(i*71);
        const stride=33+5*cos(i*5);
        const pace=((d/(stride*k)+i*.37)%1+1)*tau;
        const umbrella=size>1.5&&i%2===0;
        person(x,ground,k,i,pace,umbrella?'umbrella':'walk',dir,stride);
        if(umbrella){
          c.save();
          c.translate(x+dir*12*k,ground-(39+1.1*(1-cos(2*pace)))*k);
          c.rotate(.04*sin(pace)+.09);
          path('#edbf94',2,0,4,0,-67);
          oval(0,-67,57,17,i%4?'#903359':'#2e6c87');
          for(let j=-2;j<=2;j++)oval(j*21,-59,11,6,i%4?'#bf5472':'#5099ad');
          path('#fff4dcaa',2,-49,-74,-20,-82,7,-83);
          c.restore();
        }
      }
    }
    c.save();c.beginPath();c.rect(177-11*yaw+34*Math.max(0,-yaw),174,206-34*Math.abs(yaw),165);c.clip();
    plane(.52);
    lane(181,379,42,17,268,.55,-1,7);
    lane(181,379,53,21,295,.76,1,18);
    c.restore();
    const left=-ox/scale-300,right=(canvas.width-ox)/scale+300;
    plane(1.18);
    lane(left,right,107,38,359,1.28,1,11);
    plane(2.12);
    lane(left,right,176,54,426,1.64,-1,5);
  }

  let scale,ox,oy;
  function paint(){
    c=live;c.setTransform(1,0,0,1,0,0);c.drawImage(layer,0,0);
    c.setTransform(scale,0,0,scale,ox,oy);
    if(market)marketLife();else recess();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight,b=poster.getBoundingClientRect();
    const d=Math.min(devicePixelRatio,1.7,Math.sqrt(2200000/(w*h)));
    const next=[w,h,b.left,b.top+scrollY,b.width,b.height,d].join();
    if(key===next||!w||!h)return;
    key=next;
    layer.width=canvas.width=Math.round(w*d);layer.height=canvas.height=Math.round(h*d);
    scale=Math.min(b.width/560,b.height/475)*d;
    ox=(b.left+b.width/2)*d-280*scale;oy=(b.top+scrollY+b.height*.47)*d-228*scale;
    c=background;c.lineCap=c.lineJoin=live.lineCap=live.lineJoin='round';
    c.setTransform(scale,0,0,scale,ox,oy);seed=517;
    if(market){[yaw,pitch]=camera();night();}else school();
    paint();
  }
  if(market)document.addEventListener('market-camera',()=>{
    [yaw,pitch]=camera();
    c=background;seed=517;
    night();
    paint();
  });
  function tick(now){
    if(!last)last=due=now;
    if(now>=due-1){
      t+=Math.min(90,now-last)/1000;last=now;due=Math.max(now,due+1000/24);
      paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);last=due=0;
    if(!document.hidden&&!motion.matches&&!document.body.classList.contains('arcade-still'))
      frame=requestAnimationFrame(tick);
  }
  document.body.classList.add('world-rendered');
  resize();sync();
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(poster);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  motion.addEventListener('change',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
}

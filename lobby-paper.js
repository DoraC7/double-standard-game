// Rice-paper valley. Each cutout is printed once, then hinged along its baseline.
// A paper train brakes at the station opposite the farmhouse. Distances
// include both ramps, so it rolls through the pano seam without snapping.
export function trainPosition(seconds){
  const waits=[7,13,4,18,9],run=29,ramp=4;
  const period=waits.reduce((t,w)=>t+run+w,0);
  let t=(seconds+11.75)%period;
  for(const wait of waits){
    if(t<run){
      const speed=2400/(run-ramp),remaining=run-t;
      const distance=t<ramp?speed*t*t/(2*ramp):remaining<ramp?
        2400-speed*remaining*remaining/(2*ramp):speed*(t-ramp/2);
      return distance-1200;
    }
    if(t<run+wait)return 1200;
    t-=run+wait;
  }
  return -1200;
}
// The window belongs to the house, not the bridge. The resident only
// appears after delivery; the lamp stays on when the return walk ends.
export function replyAt(age){
  const rise=(at,len)=>{const n=Math.max(0,Math.min(1,(age-at)/len));return n*n*(3-2*n)};
  const light=rise(.13,.38);
  const open=rise(.54,.57)-rise(4.33,.72);
  const wave=rise(1.22,.43)-rise(3.52,.52);
  return {light,open,wave};
}
export function startPaper(canvas,motion,poster,row,view){
  const g=canvas.getContext('2d',{alpha:false});
  const {sin,cos,PI}=Math;
  let seed=1746;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const clamp=x=>Math.max(0,Math.min(1,x));
  const ease=x=>x*x*(3-2*x);
  let c;
  function rect(fill,x,y,w,h){c.fillStyle=fill;c.fillRect(x,y,w,h);}
  function oval(fill,x,y,w,h=w){
    c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);c.fillStyle=fill;c.fill();
  }
  function cut(fill,...pts){
    c.beginPath();c.moveTo(pts[0],pts[1]);
    for(let i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);
    c.closePath();c.fillStyle=fill;c.fill();
  }
  function line(ink,x,y,X,Y,w=1){
    c.strokeStyle=ink;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke();
  }
  const cream='#fff0c7',ink='#273f43',brick='#bf4632',gold='#ffca54';
  // Prepare the two paper stocks once, not nearly a million individual
  // translucent rectangles each time a visitor opens the valley.
  const paper=new Map();
  function grain(w,h,d){
    const side=200;
    if(!paper.has(d)){
      const tile=document.createElement('canvas'),dest=c;
      tile.width=tile.height=side*d;
      c=tile.getContext('2d');c.scale(d,d);
      const saved=seed;
      for(let i=0;i<side*side*.16;i++){
        rect(i%2?'#fff4cb36':'#44272121',rand()*side,rand()*side,rand()*2+.3,.55);
      }
      seed=saved;c=dest;
      paper.set(d,c.createPattern(tile,'repeat'));
    }
    // Jump over the original grain samples in the seeded generator so
    // the clouds, hills, fields and cutouts still use the same coordinates.
    let jump=16807n,state=BigInt(seed);
    for(let n=3*Math.ceil(w*h*.16);n;n>>=1){
      if(n&1)state=state*jump%2147483647n;
      jump=jump*jump%2147483647n;
    }
    seed=Number(state);
    c.setTransform(1,0,0,1,0,0);
    c.globalCompositeOperation='source-atop';
    rect(paper.get(d),0,0,w*d,h*d);
  }
  function print(w,h,paint,d=2){
    const sheet=document.createElement('canvas');
    sheet.width=w*d;sheet.height=h*d;
    c=sheet.getContext('2d');c.scale(d,d);c.translate(w/2,h);
    paint();
    grain(w,h,d);
    return {sheet,w,h};
  }
  // One periodic valley, not two independently tilted screens. Keep the
  // terrain seamless at the rear by wrapping motifs that cross the edges.
  const quarter=600,loop=quarter*4;
  const sky=print(loop,680,()=>{
    rect('#86bec2',-loop/2,-680,loop,680);
    oval('#ffcd72',98,-154,42);
    oval('#ffe0a1',96,-156,39);
    for(let i=0;i<18;i++){
      const x=rand()*2200-1100,y=-130-rand()*235;
      for(let j=0;j<5;j++)oval('#fff1cc',x+j*14,y-6*sin(j*.8),19,5+rand()*6);
    }
  },1);
  const hills=['#689598','#39777a','#235859'].map((color,j)=>print(loop,190,()=>{
    for(let n=0;n<40;n++){
      const h=66+rand()*44+18*cos(n*PI*(3+j)/20+j)+15*sin(n*PI/10-2*j);
      for(const x of [n*60-1200,n*60-1200+(n<2?loop:-loop)]){
        cut(color,x-120,0,x-44,-h+18,x,-h,x+25,-h+7,x+120,0);
        cut('#183d4536',x,-h,x+25,-h+7,x+120,0,x+38,-h*.4);
        cut('#ffe2a124',x,-h,x-18,-h*.63,x-48,-h*.34,x-44,-h+18);
        line('#f7d69d9c',x-44,-h+18,x,-h,1.8);
      }
    }
  },1));
  const fields=print(loop,1060,()=>{
    rect('#5e793f',-loop/2,-1060,loop,1060);
    for(let y=-1060;y<0;y+=55){
      const start=-loop/2+rand()*160;
      for(let col=0;col<15;col++){
        const color=['#b4b83e','#e5b13c','#8ea83d','#d38c32'][Math.floor(rand()*4)];
        const x=start+col*160;
        const plot=a=>{
          cut(color,a,y,a+155,y,a+106,y+50,a-49,y+50);
          line('#ffdc84',a-49,y+50,a+106,y+50,2);
        };
        plot(x);
        if(x-49<-loop/2)plot(x+loop);
        if(x+155>loop/2)plot(x-loop);
        for(let k=0;k<70;k++){
          const b=rand()*42,a=x+rand()*148-b;
          const u=a-loop*Math.round(a/loop);
          line('#ffe59b85',u,y+b+4,u+4,y+b,1.6);
        }
      }
    }
  },1);
  const train=print(368,38,()=>{
    for(let i=0;i<4;i++){
      const x=-182+i*91;
      rect(ink,x,-22,90,21);rect(cream,x,-27,88,22);rect('#e85627',x,-13,88,9);
      rect('#8ca7a2',x+5,-30,75,3);
      for(let j=0;j<7;j++)rect('#225060',x+4+j*12,-23,8,8);
      rect(gold,x+85,-12,3,4);
    }
  });
  const rail=print(loop,14,()=>{
    rect('#473e34',-loop/2,-13,loop,13);rect('#e6ca96',-loop/2,-13,loop,2);
    for(let x=-loop/2;x<loop/2;x+=10)rect('#927050',x,-10,6,7);
  },1);
  function house(w,main){
    return print(w+38,99,()=>{
      const x=-w/2;
      rect('#763932',x,-53,w,53);
      rect('#db8050',x,-45,w-7,41);
      for(let y=-42;y<0;y+=6)for(let a=x+2;a<w/2-12;a+=12)rect('#b95738',a+(y%12?0:5),y,10,4);
      for(const a of [-w*.32,w*.32]){
        rect(cream,a-10,-34,20,22);rect('#24515a',a-8,-32,16,18);
        for(let k=-5;k<=5;k+=5)rect('#d7b572',a+k,-32,1,18);
        rect('#e4ba84',a-8,-24,16,1);
        cut('#fff7d23d',a-8,-32,a+3,-32,a-8,-22);
        rect('#6e392a',a-12,-12,24,3);
      }
      rect(ink,-12,-34,24,34);rect('#a03722',-8,-31,16,31);
      cut(gold,0,-25,6,-19,0,-13,-6,-19);
      for(const a of [-14,14]){
        rect('#f54a22',a-2,-34,4,34);
        if(main){oval('#912823',a*1.6,-38,6,8);oval('#ff6132',a*1.6-1,-39,5,7);rect(gold,a*1.6,-32,1,6);}
      }
      cut('#542e32',x-15,-52,x,-74,-x,-74,-x+15,-52,-x+6,-43,x-7,-43);
      cut(brick,x-14,-54,x,-75,-x,-75,-x+12,-54);
      for(let a=x;a<=-x;a+=5)line('#ed8860',a,-74,a*1.12,-55,2);
      cut('#592e34',x-12,-87,x+4,-76,-x-4,-76,-x+12,-87,-x+5,-71,x-5,-71);
      line('#ffdc92',x,-76,-x,-76,2);
      line('#ffc278',x-13,-54,-x+12,-54,2);
      for(let i=x-5;i<-x+8;i+=6)oval('#ffbb74',i,-51,2,1.5);
      for(const k of [-1,1]){
        oval('#ffc672',k*3,-11,1.6);
        rect('#441e28',k*13-3,-6,6,6);
      }
      if(main){
        rect('#194142',-18,-55,36,14);c.fillStyle=cream;c.font='bold 10px sans-serif';c.fillText('稻香居',-15,-44);
      }
    });
  }
  const hall=house(146,true),wing=house(92,false);
  const trees=[0,1,2].map(type=>print(95,140,()=>{
    cut('#593e32',-6,0,-2,-92,7,-65,4,0);
    for(let i=0;i<12;i++){
      const x=sin(i*4+type)* (25-type*4),y=-55-i*(5+type*.45);
      const radius=14+4*sin(i*3+type);
      cut('#153d35',x-18,y,x-11,y-radius,x+7,y-16,x+18,y-5,x+15,y+8,x+2,y+17,x-15,y+12);
      for(let j=-1;j<=1;j++){
        const a=x+j*10,b=y-7+5*sin(i+j*3);
        cut(['#619440','#36744c','#85a538'][(i+j+4)%3],a-10,b,a-5,b-10,a+7,b-9,a+10,b+1,a+2,b+9,a-8,b+6);
        cut('#c9d46985',a-10,b,a-5,b-10,a+7,b-9,a-2,b-6);
        line('#294d3a99',a+1,b+8,a-1,b-5,1);
      }
      if(type!==1)oval(type?'#ffe1a3':'#ed8936',x+5,y-4,3);
    }
  }));
  const canal=print(loop,60,()=>{
    rect('#644a30',-loop/2,-60,loop,60);rect('#298b91',-loop/2,-53,loop,46);
    rect('#75c6c0',-loop/2,-47,loop,35);
    for(let i=0;i<280;i++)rect(i%2?'#e8edbb':'#479b9c',rand()*loop-loop/2,-48+rand()*38,5+rand()*27,1.5);
    rect('#ffdb81',-loop/2,-60,loop,3);rect('#a8ab47',-loop/2,-8,loop,8);
  },1);
  const rice=print(loop,80,()=>{
    for(let i=0;i<800;i++){
      const x=rand()*(loop-20)-loop/2+10,h=10+rand()*54;
      // At y=201 the road runs from -28 to 57. Keep roots off the verge.
      if(x>-32&&x<61)continue;
      cut('#526b2b',x-2,0,x+6,-h,x+2,0,x-10,-h*.68);
      line('#faaf30',x+6,-h,x+12,-h+8,3);
      line('#ffdf75',x+6,-h,x+10,-h+3,2);
    }
  },1);
  const pole=print(175,190,()=>{
    rect('#604d40',-4,-168,8,168);rect('#ba9563',-4,-168,2,168);
    for(const y of [-159,-139]){
      rect(ink,-19,y,38,4);
      for(const x of [-14,14])rect('#557a78',x-2,y-7,4,7);
    }
    for(let y=-42;y<0;y+=10)cut(gold,-4,y,4,y+4,4,y+9,-4,y+5);
  });
  const mail=print(44,60,()=>{
    // The courier walks away from us, towards the house.
    rect('#155e51',-10,-26,20,19);
    rect('#e3d593',-10,-24,20,2);
    oval(ink,0,-35,13);oval('#49322c',0,-33,11,10);
    for(const side of [-1,1])oval('#ffd198',side*11,-32,2,3);
    rect('#195848',-12,-50,24,13);rect('#23816a',-13,-43,26,5);
    rect('#4ca47d',-10,-45,20,1);rect(ink,-4,-42,8,3);
    line('#9e4128',-9,-24,9,-12,3);
    rect('#843e2d',1,-18,15,12);rect('#c36c41',1,-17,15,6);
    rect(gold,7,-12,3,3);
  });
  const station=print(282,123,()=>{
    rect('#805334',-133,-14,266,14);
    rect(cream,-115,-74,230,60);
    for(let x=-106;x<=106;x+=26){
      rect(ink,x,-54,16,27);rect('#709b98',x+2,-51,12,21);
      rect('#ac482d',x-5,-66,3,52);
    }
    rect(ink,-20,-58,40,44);rect('#965535',-2,-58,4,44);
    cut('#9f3528',-136,-63,-106,-97,106,-97,136,-63);
    for(let x=-105;x<106;x+=7)line('#dc7350',x,-96,x*1.22,-65,2);
    rect(gold,-135,-65,270,3);
    rect(ink,-46,-84,92,24);c.fillStyle=cream;c.textAlign='center';
    c.font='bold 16px sans-serif';c.fillText('稻香車站',0,-66);
  });
  const silo=print(82,120,()=>{
    rect('#98643b',-30,-76,60,76);rect('#eac383',-30,-76,44,76);
    for(let j=-73;j<0;j+=11)rect('#b58951',-30,j,60,2);
    cut(ink,-37,-76,0,-106,37,-76);
    cut('#587170',-37,-76,0,-106,9,-76);
    rect('#624531',-17,-25,19,25);
  });
  const footbridge=print(95,72,()=>{
    cut('#633d26',-36,0,-19,-62,19,-62,36,0);
    for(let j=0;j<10;j++){
      const w=18+j*1.65;
      rect('#cd9257',-w,-62+6.2*j,2*w,5.3);
    }
    for(const side of [-1,1]){
      for(let j=0;j<4;j++)rect(ink,side*(18+j*6)-2,-72+20*j,4,13);
      line(brick,side*18,-70,side*36,-10,3);
    }
  });
  const button=document.createElement('button');
  button.type='button';
  button.style.cssText='color:#fff2bf;background:#193e37;border:1px solid #ffd17b;border-radius:24px;padding:9px 15px;font:bold 14px system-ui;cursor:pointer';
  row.append(button);
  document.querySelector('#lobby-world-name').textContent='台灣郊區 · 紙雕';
  document.querySelector('#world-dial').textContent='稻香郵路';
  // Seconds, not a fraction of the paper fold: give each footfall its own beat.
  const bridge=1.1, stepTime=.46, arrival=bridge+13*stepTime;
  const delivery=arrival+1.35,returnStart=delivery+1.02;
  const finish=returnStart+13*stepTime;
  let t=0,progress=0,started=false,frame,last=0,cx,cy,s;
  const still=()=>motion.matches||document.body.classList.contains('arcade-still');
  function title(){
    button.textContent=!started?'摺橋送信':progress>=1?'已送達 · 再玩一次':progress*finish>=delivery?'已送達 · 回程中':'送信中…';
    button.disabled=started&&progress<1;
  }
  // The penumbra belongs to the cutout. Fold it with the paper instead
  // of filtering each transformed tree and building every frame.
  function shaded(card){
    if(card.shadow)return card.shadow;
    const {sheet,w,h}=card,d=sheet.width/w,pad=14*d;
    const tile=document.createElement('canvas');
    tile.width=sheet.width+pad*2;tile.height=sheet.height+pad*2;
    const ctx=tile.getContext('2d');
    ctx.shadowColor='#48243770';ctx.shadowOffsetX=4*d;ctx.shadowOffsetY=3*d;ctx.shadowBlur=5*d;
    ctx.drawImage(sheet,pad,pad);
    return card.shadow=tile;
  }
  let dirty=false;
  function render(){
    dirty=false;
    c=g;
    const [yaw,tilt,zoom]=view();
    const pan=.36*sin(yaw*PI/2),viewScale=s*zoom;
    const center=yaw*quarter;
    const half=Math.max(cx,canvas.width-cx)/viewScale;
    const wrap=x=>x-loop*Math.round(x/loop);
    g.setTransform(1,0,0,1,0,0);
    rect('#86bec2',0,0,canvas.width,canvas.height);
    g.setTransform(viewScale,0,0,viewScale,cx,cy+tilt*canvas.height*.16*zoom);
    const rise=delay=>{
      const f=clamp((t-delay)/.85);
      return .035+.965*ease(f)+.105*sin(PI*f)**2*sin(PI*f*1.5-1);
    };
    function draw(card,x,y,depth,scale=1,fold=1,shade=false){
      const {sheet,w,h}=card;
      const offset=wrap(x-center-pan*depth);
      const extent=w*scale/2+42;
      // Wrap whole cutouts. Only the wide scenery can span both edges.
      for(let dx=offset-(offset>0&&w===loop?loop:0);dx<=half+extent;dx+=loop){
        if(dx+extent < -half)continue;
        g.save();g.translate(dx,y);
        if(shade)oval('#442c2957',w*.06,1,w*.48*scale,5*scale*fold);
        g.scale(scale,scale);const sway=card===rice?.055*sin(t*1.8+x*.015)*(.68+.32*sin(t*.57+x*.009))*fold:0;
        g.transform(1,0,.32*(1-fold)+sway,fold,0,0);
        if(shade)g.drawImage(shaded(card),-w/2-14,-h-14,w+28,h+28);
        else g.drawImage(sheet,-w/2,-h,w===loop?w+1:w,h);
        g.restore();
      }
    }
    draw(sky,0,0,3);
    hills.forEach((h,i)=>draw(h,0,-42+i*21,8+i*6,1,rise(i*.16)));
    // The flock belongs to the sky, including when looking past a quarter turn.
    for(let q=1;q<4;q++)for(let i=0;i<4;i++){
      const phase=t*(.31+i*.014)+q*2+i*.23+.28*sin(t*.21+q);
      const x=wrap(q*quarter+98*sin(phase)+i*17-24-center-pan*7);
      if(Math.abs(x)>half+13)continue;
      const y=-158+12*cos(phase*2)+i*5,flap=2+(6+2*cos(phase))*(.5+.5*sin(t*.93+i+q))*sin(4.5*t+i*.92);
      cut(ink,x-11,y-flap,x,y,x+10,y-flap*.9,x,y+4);
      cut(cream,x-11,y-flap,x,y,x,y+2);
    }
    // All ground anchors share the hinge. Before the fields have fully
    // unfolded, show the paper underneath, not sky under a floating path.
    const unfold=rise(.18);
    rect('#ddbb7f',-half-1,-29,2*half+2,1080);
    g.save();
    g.translate(0,-29);g.scale(1,unfold);g.translate(0,29);
    draw(fields,0,1031,20);
    for(const x of [552,-646,1210]){
      const dx=wrap(x-center-pan*40);
      if(Math.abs(dx)>half+290)continue;
      g.save();g.translate(dx,0);
      const bend=x===552?124:x<0?-68:0;
      cut('#cfac67',-16,102,16,102,bend+34,207,bend+164,412,bend+152,1031,
        bend-105,1031,bend+29,412,bend-31,211);
      line('#f6d490',-14,106,bend-30,210,2);
      const village=x===1210?-10+pan*18:pan*9;
      const end=x===1210?-28:16;
      cut('#ddb974',-14,44,14,44,village+10,end,village-10,end);
      g.restore();
    }
    const crossing=wrap(-center-pan*40);
    if(Math.abs(crossing)<=half+220){
      g.save();g.translate(crossing,0);
      cut('#ebc07d',-12,16,12,16,21,44,-21,44);
      cut('#e8b875',-22,101,22,101,147,460,5,1031,-218,1031,-42,460);
      g.restore();
    }
    draw(rail,0,-20,22);
    draw(station,1200,-28,22,1,rise(.32));
    draw(train,trainPosition(t),-29,22,1,rise(.38));
    draw(wing,491,18,31,1.08,rise(.86),true);
    draw(wing,705,28,31,1.27,rise(.92),true);
    draw(wing,-708,27,31,1.22,rise(.99),true);
    draw(silo,-523,23,31,1,rise(.69),true);
    draw(silo,-449,23,31,.88,rise(.8),true);
    for(const x of [-1120,-1010,-932,-818,-618,-392,413,592,627,793,857,921,1038,1104]){
      draw(trees[Math.abs(x)%3],x,14+12*sin(x),26,.75+.28*cos(x),rise(.85),true);
    }
    for(const [x,y,k] of [[-322,2,1.17],[-207,12,.84],[162,5,1],[207,9,.68],[350,6,1.2],[-161,17,1.1]])
      draw(trees[Math.abs(x)%3],x,y,26,k,rise(.57+Math.abs(x)*.001),true);
    draw(hall,0,16,31,1,rise(.83),true);
    const homeX=wrap(-center-pan*31)+146*.32;
    if(started&&Math.abs(homeX)<half+15){
      const age=progress*finish-delivery,{light,open,wave}=replyAt(age);
      if(light){
        g.save();g.translate(homeX,16-32);
        g.globalAlpha=light;
        rect('#ffda7c',-8,0,16,18);
        if(open){
          g.save();g.beginPath();g.rect(-8*open,0,16*open,18);g.clip();
          rect('#844132',-8,0,16,18);
          const y=8+.64*sin(PI*wave);
          oval('#376378',-2,18,6,6);oval(ink,-2,y-1,5,5.6);
          oval('#ffd198',-2,y+1,4.2,4.4);
          for(const k of [-1,1])oval(ink,-2+k*1.8,y+.8,.58);
          line('#a44236',-3,y+2.5,-2,y+3,1);line('#a44236',-2,y+3,-1,y+2.5,1);
          const hand=5+1.3*wave*sin(6*(age-1.22));
          line('#376378',1,15,4,14-wave*2,2.4);
          line('#ffd198',4,14-wave*2,hand,16-wave*10,1.8);
          oval('#ffd198',hand,16-wave*10,1.6);
          g.restore();
        }
        for(const k of [-1,1]){
          const edge=8*open;
          rect('#ab5b33',k*edge-.7,0,1.4,18);
          rect('#bf7145',k>0?edge:-8,8,8-edge,1);
        }
        g.restore();
      }
    }
    draw(wing,-133,38,36,.94,rise(1.03),true);
    draw(wing,133,38,36,.94,rise(1.18),true);
    draw(canal,0,103,40,1,rise(.65));
    for(const x of [552,-646,1210])draw(footbridge,x,104,40,1,rise(.95));
    // The flag reaches x=41. Only skip the artwork, never the delivery clock.
    if(Math.abs(crossing)<=half+46)drawDelivery(crossing);
    for(const x of [-967,-222,267,941]){
      draw(pole,x,132,58,1,rise(1.37),true);
    }
    draw(rice,0,201,40,1,rise(1.47));
    g.restore();
  }
  function drawDelivery(crossing){
    g.save();g.translate(crossing,0);
    const elapsed=progress*finish;
    const f=ease(clamp(elapsed/bridge));
    for(const sign of [-1,1]){
      g.save();g.translate(0,73+sign*30);
      g.scale(1,-sign);
      const length=30*f-14*(1-f);
      for(let j=0;j<6;j++){
        const w=23-j*.5;
        rect('#65422b',-w,j*length/6,w*2,length/6+1);
        rect('#d99045',-w+1,j*length/6,w*2-2,length/6-.7);
      }
      g.restore();
    }
    for(const a of [-24,24]){
      for(const b of [43,103])rect(ink,a-2,b-13,4,16);
      line('#9c422c',a,30,a,30+60*f,3);
    }
    // A postbox on the near side of the doorway.
    rect(ink,17,-3,4,20);rect('#a42f24',10,-12,18,14);
    rect('#f07642',9,-13,20,3);rect(ink,12,-7,14,3);
    // One planted shoe per step; start and finish with feet together.
    const turn=ease(clamp((elapsed-delivery-.15)/.77));
    const returning=elapsed>=returnStart;
    const walk=clamp((elapsed-(returning?returnStart:bridge))/(13*stepTime))*13;
    const step=Math.min(12,Math.floor(walk)),u=walk-step;
    const ground=n=>123-106*(returning?12-n:n)/12;
    const y=ground(clamp((walk-.5)/12)*12);
    // The letter stays in the box on the return walk.
    const raised=ease(clamp((elapsed-arrival-.78)/.36));
    line(ink,26,-4,26+10*(1-raised),-4-12*raised,1.7);
    rect(gold,25+10*(1-raised),-7-12*raised,6,4);
    const bob=1.2*sin(PI*u)**2,shift=1.25*sin(PI*walk);
    oval('#482a3155',0,y,14,3);
    for(const side of [-1,1]){
      const swing=(step%2===0)===(side>0);
      const from=Math.max(0,step-1),to=Math.min(12,step+1);
      const planted=swing?from+(to-from)*ease(u):step;
      const lift=swing?3*sin(PI*u)**2:0;
      const footY=ground(planted)-lift,x=side*4;
      const kneeX=x+shift*.5+side*lift*.38,kneeY=(y-11-bob+footY)*.5-lift*.5;
      line(ink,x+shift,y-10-bob,kneeX,kneeY,4.6);
      line(ink,kneeX,kneeY,x,footY-1,4);
      oval(ink,x,footY-1,3,1.8);rect('#ebcc91',x-2.5,footY,5,1);
    }
    const atDoor=elapsed-arrival;
    const reach=ease(clamp(atDoor/.48))*(1-ease(clamp((atDoor-.90)/.45)));
    const post=ease(clamp((atDoor-.48)/.42));
    // Show a profile halfway through the pivot, never reverse the
    // sprite in one frame. Match the arm swing to the new direction.
    g.save();g.translate(2*sin(PI*turn),0);g.scale(1-.32*sin(PI*turn),1);
    const sway=shift*1.7*(1-2*turn),shoulderY=y-bob-18;
    const handX=shift+10+reach*8,handY=y-bob-10-reach*13-sway;
    const leftY=y-bob-9+sway;
    line('#195848',shift-7,shoulderY,shift-11,shoulderY+4,5);
    line('#195848',shift-11,shoulderY+4,shift-10,leftY,4);
    oval('#ffd198',shift-10,leftY,2.5);
    g.save();g.translate(shift,y-bob-8);
    g.rotate(.028*shift+.062*reach);
    g.drawImage(mail.sheet,-mail.w*.83/2,8-mail.h*.83,mail.w*.83,mail.h*.83);
    if(turn>0){
      const face=ease(clamp((turn-.24)/.65));
      const mid=7*(1-face);
      g.save();g.globalAlpha=face;
      oval('#ffd198',mid,-26,9,7);
      for(const k of [-1,1])oval(ink,mid+k*3.8,-27,1,1.3);
      line(ink,mid-2,-23,mid+2,-23,1);
      rect('#155e51',mid-11,-35,22,4);
      cut('#258568',mid-12,-31,mid+12,-31,mid+8,-29,mid-9,-29);
      g.restore();
    }
    g.restore();
    const ex=shift+11+4*reach,ey=shoulderY+4-3*reach-.45*sway;
    line('#23735a',shift+7,shoulderY,ex,ey,5);
    line('#23735a',ex,ey,handX,handY,4);
    if(post<1){
      const h=7*(1-post);
      rect(cream,handX-6,handY,12,h);
      cut('#e4ab60',handX-6,handY,handX+6,handY,handX,handY+h*.62);
    }
    oval('#ffd198',handX+1,handY+2,2.2);
    g.restore();
    g.restore();
  }
  function resize(){
    const r=poster.getBoundingClientRect(),w=canvas.clientWidth,h=canvas.clientHeight;
    const d=Math.min(devicePixelRatio,1.6,Math.sqrt(2400000/(w*h)));
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    cx=(r.left+r.width/2)*d;cy=(r.top+scrollY+r.height*.44)*d;
    s=Math.max(Math.min(r.width/480,r.height/310)*d,cx/690,(canvas.width-cx)/690,cy/480,(canvas.height-cy)/755);
    // Preserve the bridge and the starting shoes on short landscape screens.
    cy=Math.min(cy,canvas.height-136*s);
    render();
  }
  function tick(now){
    if(!last||now-last>=32){
      const dt=last?Math.min(.1,(now-last)/1000):0;
      last=now;t+=dt;
      if(started&&progress<1){
        const before=progress*finish;
        progress=Math.min(1,progress+dt/finish);
        const after=progress*finish;
        for(const start of [bridge,returnStart]){
          const steps=v=>Math.max(0,Math.min(13,Math.floor((v-start+1e-6)/stepTime)));
          if(steps(after)>steps(before))
            document.dispatchEvent(new CustomEvent('paper-contact',{detail:steps(after)}));
        }
        if(before<delivery&&after>=delivery)title();
        if(before<arrival+.89&&after>=arrival+.89)
          document.dispatchEvent(new CustomEvent('paper-contact',{detail:'post'}));
        if(progress===1)title();
      }
      dirty=true;
    }
    if(dirty&&!canvas.outOfView)render();
    frame=requestAnimationFrame(tick);
  }
  let paused=still();
  function sync(){
    paused=still();
    if(paused||document.hidden)document.dispatchEvent(new Event('paper-rest'));
    cancelAnimationFrame(frame);last=0;
    if(motion.matches){
      t=Math.max(t,2.5);
      if(started)progress=1;
      title();render();
    }else if(!still()&&!document.hidden)frame=requestAnimationFrame(tick);
  }
  button.onclick=()=>{
    if(progress===1){started=false;progress=0;}
    else {
      document.dispatchEvent(new Event('paper-fold'));
      started=true;t=Math.max(t,2.5);if(still())progress=1;
    }
    title();render();
  };
  if(still())t=2.5;
  title();document.body.classList.add('world-rendered');
  resize();sync();
  new ResizeObserver(resize).observe(poster);
  addEventListener('resize',resize);
  document.addEventListener('lobby-view',()=>{if(still())render();else dirty=true});
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  new MutationObserver(()=>{if(paused!==still()){paused=still();sync();}})
    .observe(document.body,{attributes:true,attributeFilter:['class']});
}

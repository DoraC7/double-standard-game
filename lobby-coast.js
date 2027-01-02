// A continuous painted shoreline. Coordinates on the belt are 512 per quarter turn.
// Same painter on both paths: hand over all layers together, never expose a half-built turn.
if (typeof document === 'undefined') {
  self.onmessage = ({data:d}) => {
    if (d.art) {
      const paint = renderCoast(1,null,null,null,null,d.art);
      self.onmessage = ({data}) => {
        const tiles = paint(data);
        self.postMessage({...data,tiles},tiles);
      };
      return;
    }
    const art = renderCoast(d);
    self.postMessage(art, [art.sea,art.land,art.caps]);
  };
}

export function startCoast(canvas,motion,camera,marketSphere,art){
  const d=innerWidth>=940?2:1;
  if(art && art.sea.width!==2048*d){
    for(const bitmap of [art.sea,art.land,art.caps])bitmap.close();
    art=null;
  }
  return renderCoast(d,canvas,motion,camera,marketSphere,art);
}

// A gull banks behind the stern, skims the freshly disturbed water and
// climbs clear. Keep the wake clock independent of camera / worker lifetime.
export function skimAt(t){
  const distance=390+t*8,leg=Math.floor(distance/880);
  const ship=-80+distance%880;
  const age=(ship-310)/8-[5.8,11.4,7.3,15.5][leg%4];
  if(age< -5.4||age>6.3||leg%5===3)return null;
  const contact=ship-8*age-33;
  const x=contact+age*(17-.44*age);
  const rise=age<0?5.9:4.4;
  return {x,age,contact,ship,height:Math.min(170,rise*age*age)};
}
function renderCoast(d,canvas,motion,camera,marketSphere,art){
  const {sin,cos,PI,min,max,abs,floor,round}=Math;
  const W=2048, H=640, horizon=304, top=190, bottom=482;
  const sheet=(w,h)=>{
    if(!canvas)return new OffscreenCanvas(w,h);
    const el=document.createElement('canvas');
    el.width=w;el.height=h;return el;
  };
  const {sea,land,caps,rocks=[]}=art||{sea:sheet(W*d,H*d),land:sheet(W*d,H*d),caps:sheet(1024,512)};

  // A single contiguous upload for most headings; split only at the seam.
  const strips=[sheet(1,(bottom-top)*d),sheet(1,(bottom-top)*d)];
  let seed=153,c,framing=0,time=0,raf=0,last=0,due=0,lost=false,dirty=false;
  const rand=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=a=>a[floor(rand(0,a.length))];
  function view(){
    const [a,b,z]=camera();
    const wide=innerWidth>940;
    return [a-(wide?.34:0)*(1-abs(b)),b,z*(wide?.78:1),framing];
  }
  if(!canvas&&!art){
    build();
    return {rocks,sea:sea.transferToImageBitmap(),land:land.transferToImageBitmap(),caps:caps.transferToImageBitmap()};
  }
  const sphere=canvas&&marketSphere(canvas,view);
  const flat=sphere?null:canvas?.getContext('2d');
  const fallback=flat&&sheet(W*d,H*d);
  function rect(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function dot(color,x,y,w,h=w){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fill();
  }
  function path(color,p,width=0){
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    if(width){c.strokeStyle=color;c.lineWidth=width;c.stroke()}
    else{c.fillStyle=color;c.fill()}
  }
  function fade(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,h);
    colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));
    return g;
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    rect(g,x-r,y-r,2*r,2*r);
  }
  function place(x,y,size,paint){
    c.save();c.translate(x,y);c.scale(size,size);paint();c.restore();
  }
  // Draw across the 0/360 cut without re-rolling the random geometry.
  function across(paint){
    const initial=seed;
    paint();seed=initial;place(W,0,1,paint);
  }
  // Skip the original grain samples in logarithmic time so seeded landmarks
  // and clouds after each texture keep their positions.
  function advance(count){
    let a=1664525,b=1013904223;
    for(;count;count>>=1){
      if(count&1)seed=(Math.imul(seed,a)+b)>>>0;
      b=Math.imul(b,a+1)>>>0;a=Math.imul(a,a)>>>0;
    }
  }
  // Reuse a 256-unit grain tile around the panorama.
  function grain(x,y,w,h,count,colors,water=false){
    const target=c,tile=sheet(256*d,h*d);
    c=tile.getContext('2d');c.scale(d,d);
    for(let i=0;i<count;i++){
      const r=rand(),px=rand(0,256),py=h*(water?r*r:r);
      const rw=rand(.4,water?3+12*r:2.5),rh=rand(.15,water?.45+r*.65:1);
      const color=pick(colors);
      dot(color,px,py,rw,rh);
      if(px<rw||px+rw>256)dot(color,px<rw?px+256:px-256,py,rw,rh);
    }
    c=target;
    for(let j=0;j<w;j+=256)c.drawImage(tile,x+j,y,256,h);
  }
  function sky(){
    rect(fade(0,310,'#0b558c','#419fcc','#97d6df','#ffdda5'),0,0,W,310);
    glow(358,260,255,'#ff9e58cd');
    for(let i=0;i<68;i++){
      const x=rand(86,W-86),y=rand(66,301),w=rand(25,82);
      const h=rand(.04,.42)*w*(330-y)/180;
      const cloud=fade(y-h-2,y+4,'#fff9da','#ffe3b7','#e9ae91','#927f95');
      c.globalAlpha=rand(.28,.83);
      for(let j=0;j<48;j++){
        const u=rand(-.85,.85),v=h*(1-u*u)*(.61+.35*cos(7*u+i));
        dot(cloud,x+u*w,y-rand(0,v),rand(.04,.17)*w,rand(.5,v*.55+1));
      }
      c.globalAlpha=1;
    }
    glow(358,260,85,'#ffcc65fb');glow(358,260,40,'#fff6abe8');
    dot('#ffffdf',358,260,16);
    for(let i=0;i<95;i++)rect('#fff3c668',rand(196,480),rand(266,302),rand(4,70),rand(.25,1.2));
    // Distant offshore islet with a saddle and a low tail.
    path('#747690',[436,305,451,299,458,291,464,290,472,280,480,278,489,284,495,294,510,296,517,301,532,304]);
    path('#a98b91',[451,299,472,280,480,278,471,286,464,298]);
    rect(fade(304,455,'#507e9e','#207a9b','#129da9','#53cfbc','#d2e6b6'),0,304,W,226);
    const beforeWater=seed;
    grain(0,horizon,W,155,2500,['#08477d40','#00486c45','#dbfff967','#fefff24a'],true);
    seed=beforeWater;advance(20000*6);
    for(let i=0;i<1100;i++){
      const y=rand(304,435), x=358+rand(-1,1)*rand(5,39+(y-304)*.55);
      dot(pick(['#ffe1a08a','#ffc78564','#fffacb94']),x,y,rand(.5,6),rand(.1,.85));
    }
  }
  function rock(x,y,w,h){
    if(x<W && y>=380 && y<=444)rocks.push({x,y,w,h});
    const p=[x-w,y,x-w*.78,y-h*.7,x-w*.32,y-h,x+w*.68,y-h*.85,x+w,y-h*.12,x+w*.64,y];
    dot('#0b39445c',x,y,w*1.1,h*.19);
    path('#253547',p);
    // Old tide bands, a wet toe and small barnacle colonies. No new
    // random samples: the rock silhouette still matches the wave solver.
    if(w>7&&h>4){
      path('#132738',[x-w,y,x-w*.63,y-h*.19,x+w*.89,y-h*.24,x+w*.64,y]);
      for(let k=0;k<8;k++){
        const a=x+w*(.33+.32*Math.sin(x+2.7*k)),b=y-h*(.12+.15*Math.cos(k)**2);
        dot('#101f30',a,b+.5,w*.043,h*.054);
        dot('#c6b19a',a,b,w*.03,h*.032);
      }
    }
    path('#534c4c',[...p.slice(0,8),x+w*.32,y-h*.55,x-w*.33,y-h*.46]);
    path('#93735b',[...p.slice(2,8),x+w*.26,y-h*.72,x-w*.23,y-h*.78]);
    path('#ffbe77',[...p.slice(4,8),x+w*.76,y-h*.57,x+w*.41,y-h*.78]);
    for(let i=0;i<4;i++){
      const u=x+rand(-.48,.5)*w;
      path('#101e2e96',[u,y-h*.82,u-w*.17,y-h*.52,u-w*.1,y-h*.39,u-w*.34,y],w*.023);
    }
  }
  function lighthouse(){
    rect('#fff0ca',-25,-12,35,13);rect('#847773',-25,-12,10,13);
    path('#a34b35',[-28,-12,-21,-17,7,-17,13,-12]);
    for(let i=0;i<3;i++)rect('#29485a',-23+i*7,-9,3,6);
    path('#fff5d3',[-11,0,-6,-49,6,-49,11,0]);
    path('#a0a5ad',[-11,0,-6,-49,-1,-49,-4,0]);
    for(let i=0;i<3;i++)rect('#25354b',1,-40+i*10,2,4);
    for(let j=0;j<5;j++)path('#72564750',[-7,-9-j*7,6,-8-j*7],.55);
    rect('#323548',-2,-9,6,9);
    for(const y of [-48,-57]){
      rect('#263044',-10,y,20,2);
      for(let i=-9;i<=9;i+=3)rect('#263044',i,y-4,.6,5);
      rect('#263044',-10,y-4,20,.6);
    }
    rect('#324259',-6,-67,12,10);
    for(let i=-5;i<=4;i+=4)rect('#ffd177',i,-66,3,7);
    path('#28364d',[-8,-67,0,-74,8,-67]);
    rect('#2f3440',-.5,-81,1,8);
  }
  function cape(){
    const ridge=x=>256+max(0,-218-x)*.86+sin(x*.043)*7+sin(x*.21)*1.6+max(0,x-163)*.66;
    for(let x=-300;x<223;x++){
      const y=ridge(x)+rand(-1,1);
      if(y>=338)continue;
      rect(fade(y,338,'#526642','#465038','#55433a','#243244'),x,y,1.2,338-y);
    }
    place(126,256,.83,lighthouse);
    // Trail below the lantern room continues down the headland.
    for(let x=45;x<202;x+=6){
      const y=ridge(x),next=ridge(x+6);
      rect('#363c38',x,y-6,1,8);
      path('#fce9bf',[x,y-5,x+6,next-5],.9);
      path('#473a36',[x,y-2,x+6,next-2],.7);
    }
    for(let i=0;i<520;i++){
      const x=rand(-290,214),y=ridge(x);
      dot(pick(['#a8ab52','#798a45','#485b39','#354f3a']),x,y+rand(0,10),rand(1,6),rand(1,4));
    }
    for(let x=-282;x<216;x+=rand(3,10)){
      const y=ridge(x)+rand(10,23),w=rand(6,20);
      if(y>334)continue;
      path(pick(['#5f514b','#3c3e43','#484140']),[x,y,x+w,y-5,x+w+7,337,x-12,338]);
      path('#dd965b85',[x+w,y-4,x+w+7,332,x+w-4,318]);
      for(let j=0;j<6;j++)path('#191e2b70',[x,y+j*7,x+w,y+j*7-4],.9);
    }
    for(let i=0;i<50;i++){
      const x=rand(-247,190), y=ridge(x)+rand(12,36);
      path('#e4b17359',[x,y,x+rand(3,12),y-rand(1,4)],.7);
    }
    for(let i=0;i<84;i++)rock(rand(-264,236),rand(336,346),rand(4,19),rand(4,23));
    for(let i=0;i<13;i++)rock(rand(225,288),rand(326,339),rand(2,10),rand(2,8));
  }
  function house(x,y,s){
    place(x,y,s,()=>{
      const h=pick([18,26,33,42]);
      const color=pick(['#fff3c8','#9fc8c6','#c9d4c5','#eb996c','#ffcf89']);
      rect(color,0,-h,28,h);
      rect('#455567',20,-h,9,h);
      for(let j=7;j<h;j+=9){
        for(let i=2;i<18;i+=6)rect(pick(['#365465','#ffdb80','#26394c']),i,-j,4,5);
        rect('#435b69',-1,-j-2,22,1.2);
        rect('#88a2a1',23,-j,3,5);
      }
      rect(pick(['#c35836','#338a94','#405076']),-2,-h-3,33,4);
      rect('#596a7c',16,-h-11,7,8);
      rect('#e7c599',20,-h-11,2,8);
      dot('#d1cfae',19.5,-h-11,3.5,1);
    });
  }
  function village(){
    for(let j=0;j<4;j++){
      const color=['#8793a1','#527892','#396275','#214858'][j];
      for(let x=540;x<1880;x++){
        const depth=min(1,(x-540)/310,(1880-x)/250);
        const fold=x*(.012+.0021*j)+j*7;
        const hill=depth*(154-j*22+27*sin(fold)+14*cos(x*.043+j)+5*sin(x*.141+j)+14*cos(x*.006-j));
        const y=307-hill+rand(-2,1);
        rect(color,x,y,1.3,hill+5);
        const flank=.5+.5*sin(fold*2+.8*cos(x*.071));
        const spur=hill*(.25+.22*flank+.08*sin(x*.13));
        rect(cos(fold)>.08?'#ffe3a81e':'#122f451d',x,y,1.3,spur);
        rect('#c3dad51b',x,y+spur,1.3,hill-spur+1);
        if(rand()<.45)rect('#a7d6ae24',x,y,1.3,rand(1,12));
      }
    }
    for(let i=0;i<85;i++){
      const x=rand(670,1710),y=rand(275,305);
      rect('#314556',x,y-1,19,306-y);
      house(x,y,rand(.4,.88));
    }
    for(let i=0;i<430;i++)dot(pick(['#364f44','#45634c','#2d4240']),rand(655,1740),rand(289,305),rand(1,6),rand(1,5));
    rect('#3e5760',690,304,1020,11);
    for(let i=0;i<1200;i++){
      const x=rand(684,1710),y=rand(315,372);
      rect(pick(['#fff3a252','#13293760','#cc67484d']),x,y,rand(2,10),rand(.5,3));
    }
    // Pier with a red port light and a ladder.
    rect('#344359',568,328,278,10);rect('#e0bb8c',565,327,281,2);
    rect('#bc3528',583,301,9,26);rect('#ff7643',588,301,4,26);
    rect('#b42626',581,300,13,3);rect('#404358',584,293,7,7);
    dot('#fff5b2',587,296,2);
    for(let i=0;i<13;i++)rect('#282d36',610+18*i,324,6,4);
    for(let x=925;x<1570;x+=25)house(x,340,1.7);
    for(let i=0;i<46;i++)rock(898+i*16,359,rand(14,28),rand(22,35));
    rect('#736d65',928,346,676,40);
    rect('#ffdd94',928,360,676,2);
    for(let i=0;i<22;i++){
      const x=925+i*32;
      rect('#334756',x,370,5,36);rect('#eaa654',x,371,5,5);
      rect('#dee1c8',x,381,32,5);
    }
    for(let j=0;j<3;j++){
      const x=1010+j*238;
      rect('#374452',x,198,5,159);rect('#262e3a',x-18,216,41,4);
      for(let k=0;k<3;k++){
        c.beginPath();c.moveTo(x-14+k*14,213);c.quadraticCurveTo(x+103+k*14,243+12*k,x+224+k*14,213);
        c.lineWidth=.9;c.strokeStyle='#172f41';c.stroke();
      }
      for(let k=0;k<5;k++)rect('#ffc23e',x,319+k*6,5,3);
    }
    rect('#344651',1263,264,5,90);rect('#f9f2d9',1211,263,107,39);
    rect('#007568',1213,265,103,35);
    c.fillStyle='white';c.font='bold 15px sans-serif';c.fillText('← 東北角',1227,282);
    c.font='10px sans-serif';c.fillText('Northeast Coast',1227,295);
    for(let i=0;i<120;i++)rock(rand(925,1616),rand(395,426),rand(8,34),rand(12,38));
  }
  function boat(x,y,size,phase){
    place(x,y+sin(time*1.8+phase)*1.3,size,()=>{
      for(let i=0;i<9;i++)rect('#feefb689',-17+8*sin(i*6+phase+time*2),2+i*1.7,24-i*2,1);
      c.rotate(.04*sin(time*2+phase));
      path('#0c3851',[-30,-10,8,-10,34,-15,24,0,-27,0]);
      path('#f16430',[-28,-4,26,-5,24,0,-27,0]);
      path('#f3ecd4',[-30,-11,8,-11,34,-16,32,-13,8,-8,-30,-8]);
      rect('#efebce',-14,-23,24,12);rect('#008692',-16,-25,28,3);
      for(let i=0;i<4;i++)rect('#23344a',-12+i*5.7,-21,4,5);
      path('#19334a',[-23,-11,-6,-38,23,-13],.7);
      rect('#3c3b40',-7,-41,1.4,17);
      path('#f14e27',[-6,-40,-18,-39+sin(time*5),-6,-35]);
      for(let i=0;i<4;i++){
        dot('#192739',-20+i*11,-8,3);dot('#9c644e',-20+i*11,-8,1.35);
      }
    });
  }
  function build(){
    c=sea.getContext('2d');c.scale(d,d);sky();
    // Keep the sand under the moving wash, not a horizontal edge above it.
    rect(fade(374,392,'#e8ce9400','#e8ce94'),0,374,W,18);
    rect('#e8ce94',0,392,W,13);
    rect(fade(405,620,'#e8ce94','#e5ae6e','#a77962'),0,405,W,236);
    const beforeSand=seed;
    grain(0,405,W,235,2400,['#693d274a','#ffe5ae8a','#654c4240']);
    seed=beforeSand;advance(19000*5);
    c=land.getContext('2d');c.scale(d,d);
    village();across(cape);
    for(let i=0;i<62;i++)rock(rand(654,912),rand(403,443),rand(3,18),rand(5,16));
    for(let i=0;i<35;i++)rock(rand(1595,1890),rand(380,426),rand(6,36),rand(12,35));
    across(()=>rock(38,402,43,45));
    for(const p of [[96,399,29,26],[145,414,19,17],[119,421,10,9],
      [186,411,9,8],[444,392,14,11],[482,387,22,18],[520,390,18,25],[561,409,38,33]])rock(...p);
    // A small tide pool between the exposed rock shelves.
    dot('#8a6049',169,450,54,7);dot('#5e9892',171,449,51,6);
    for(let i=0;i<22;i++)rect('#ffc888ad',rand(145,198),rand(445,452),rand(2,10),.7);
    for(let i=0;i<14;i++)rock(rand(115,152),rand(445,455),rand(3,9),rand(2,6));
    for(let i=0;i<180;i++){
      const x=rand(0,W),y=rand(453,553);
      dot('#78483480',x-1,y+1,4,1.5);dot(pick(['#b88664','#796361','#ffe1b2']),x,y,2.2,1.5);
      dot('#ffdbac',x+.8,y-.7,1,.6);
    }
    c=caps.getContext('2d');
    rect('#1c73a7',0,0,512,512);rect('#b78366',512,0,512,512);
    for(let i=0;i<1200;i++)dot(pick(['#71473957','#ffe1a550']),rand(512,1024),rand(0,512),rand(.4,2));
    advance(3900*4);
    // Shells on the strand, visible when looking down.
    for(let i=0;i<28;i++)place(rand(595,950),rand(80,435),rand(.32,1.4),()=>{
      c.rotate(rand(0,6));dot('#80553d',0,2,7,6);dot('#f4cda0',0,0,7,6);
      for(let j=-2;j<=2;j++)path('#bf7052',[0,5,j*3,-5+abs(j)],.8);
    });
  }
  function upload(){
    const backdrop=fallback||sheet(W*d,H*d);
    const base=backdrop.getContext('2d');
    base.drawImage(sea,0,0);base.drawImage(land,0,0);
    sphere?.upload(0,backdrop);sphere?.upload(1,caps);

  }
  // A swell takes several seconds to break and recede; the mean water
  // level changes much more slowly. All functions wrap over 512 units.
  // The swell repeats; the shore does not. Bake the actual rock feet into
  // a run-up limit once, including the headland across the panorama seam.
  const samples=d===1?128:256,step=512/samples,columns=[];
  const limit=new Float32Array(4*samples).fill(460);
  const shelter=new Float32Array(limit.length);
  const active=[],wash=[],wet=[],crest=[],strengths=[],froth=[];
  const front=[],trail=[],tide=[];
  const clamp=x=>max(0,min(1,x));
  const ease=x=>x*x*(3-2*x);
  function mapRocks(){
    for(const {x,y,w,h} of rocks){
      const lip=y-min(h*.32,5),reach=w+(460-lip)*1.25+6;
      for(let j=Math.floor((x-reach)/step);j<=Math.ceil((x+reach)/step);j++){
        const k=(j+limit.length)%limit.length;
        const edge=abs(j*step-x);
        // Stop inside the opaque base. Let the water advance farther in
        // the gaps, rounding off the two shoulders instead of a square cut.
        const gap=max(0,edge-.72*w);
        const depth=lip+1.08*gap*gap/(gap+9);
        if(depth<limit[k]){
          limit[k]=depth;
          shelter[k]=min(1,gap/13);
        }
      }
    }
  }
  const phaseClock=t=>t/5.7+.084*sin(.47*t)+.09*sin(.26*t+1);
  for(let i=0;i<=samples;i++){
    const x=i*step,a=x*PI/256;
    columns.push({
      x,
      beach:394+4*sin(a*2)+2.5*cos(a*5),
      delay:.17*sin(a-.4)+.048*cos(a*4)+.021*sin(a*9),
      bay:sin(3*a)*3+cos(7*a)*1.4,
      rough:sin(a*27)+.46*sin(a*51)+.32*cos(a*93)
    });
  }
  function height(n,col){
    return 28+4.8*sin(n*2.04)+3.1*cos(n*1.32+col.x*PI/128)+col.bay;
  }
  function localClock(col){
    return clock-col.delay+.04*sin(.75*time+col.x*PI/128);
  }
  const heights=[];
  let clock=0,level=0,foamTime=-1;
  function ribbon(edge,back,color,first,end){
    c.beginPath();c.moveTo(first*step,edge[first]);
    for(let i=first+1;i<=end;i++)c.lineTo(i*step,edge[i]);
    if(typeof back==='number'){
      c.lineTo(end*step,back);c.lineTo(first*step,back);
    }else for(let i=end;i>=first;i--)c.lineTo(i*step,back[i]);
    c.fillStyle=color;c.fill();
  }
  function surf(){
    if(time===foamTime)return;
    foamTime=time;clock=phaseClock(time);
    level=2.8*sin(time*.033);
    for(let i=0;i<=samples;i++){
      const col=columns[i],u=localClock(col),n=floor(u),p=u-n;
      const a=col.x*PI/256;
      const base=col.beach+level;
      const ripple=1.6*sin(14*a+time*1.7)+.86*sin(31*a-time*2.2)+col.rough;
      const strength=height(n,col);
      heights[i]=strength;
      const last=height(n-1,col);
      // Incoming sheet slows uphill, then drains for much longer. Before
      // takeover, the tail of the last wave is still running down the sand.
      const rise=clamp(p/.31),drain=clamp((p-.31)/.84);
      const y=base+strength*(rise*(2-rise)-ease(drain));
      const back=base+last*(1-ease(clamp((p+.69)/.84)));
      active[i]=max(y,back)+ripple*.65;
      wash[i]=active[i]-2.8-2.3*sin(a*9+time)-1.6*cos(a*19-time*1.4);
      // A fading high-water mark outlasts the breaker, including when the
      // following wave is weaker. At p=0 these terms exchange roles.
      const prev=height(n-2,col);
      wet[i]=max(active[i],base+prev*(1-p)*.67,base+last*(1-.33*p),
        base+strength*rise*(2-rise))+1.3+col.rough*.45;
      // The next visible crest arrives exactly where run-up starts.
      const bend=col.bay*sin(PI*p)+ripple*.5;
      crest[i]=base-40*(1-p)+bend;
      strengths[i]=sin(PI*p);
      froth[i]=sin(a*17+time*2)+.51*cos(a*37-time*3)+col.rough*.48;
    }
  }
  function runup(lo,hi){
    // Pad for droplets whose origin is just outside the visible strip.
    const first=lo/step,end=hi/step,pad=Math.ceil(22/step);
    for(let j=max(0,first-pad);j<=min(limit.length,end+pad);j++){
      const i=j%samples,k=j%limit.length;
      const cap=limit[k]+shelter[k]*(froth[i]*1.25+columns[i].rough*1.7);
      // Compress the last stretch of run-up instead of freezing the wave
      // against a rigid wall. It can never travel beyond the rock foot.
      const gap=max(0,active[i]-cap+11);
      const blocked=gap*gap/(gap+11);
      front[j]=active[i]-blocked;
      // At contact the wash thickens on the seaward side. The damp
      // footprint stays behind as the water drains, never past the rock.
      trail[j]=front[j]-max(.4,active[i]-wash[i])-min(2,blocked*.26);
      tide[j]=min(wet[i],cap+7);
    }
    ribbon(tide,front,fade(393,438,'#704439c4','#985d3999','#c4895260'),first,end);
    ribbon(front,368,fade(368,434,'#24a8a900','#42bbae','#94d6be','#ffdf97'),first,end);
    // Individual breaking patches fade at both ends of their travel:
    // never join the last column of one wave to the start of the next.
    c.fillStyle='#d7fff496';
    for(let j=first;j<end;j++){
      const i=j%samples,h=strengths[i]*(1.8+froth[i]);
      if(h>.2&&crest[i]<front[j]-2)c.fillRect(j*step,crest[i]-h,step+.25,h);
    }
    ribbon(front,trail,'#fcfff8a8',first,end);
    // Disconnected flecks and porous trailing lace, not a solid white stroke.
    c.fillStyle='#fbfff3ce';
    for(let j=first;j<end;j++){
      const i=j%samples,x=j*step,noise=froth[i];
      if(noise>-.55)c.fillRect(x,front[j]-1.3+noise,step+.3,1.5+noise*.55);
      if(noise>-.4)c.fillRect(x,trail[j]-abs(noise)*2,1.3,1.1);
      if(noise>.6)c.fillRect(x,front[j]-5-4*noise,1.1,.86);
      if(noise>.12&&crest[i]<front[j]-3)c.fillRect(x,crest[i]+noise,2.2,strengths[i]*1.3);
    }
  }
  function splash(x,y,side,lo,hi){
    if(x+22<lo||x-22>hi)return;
    const j=round(x/step),i=j%samples,u=localClock(columns[i]),age=u-floor(u);
    // Locate the impact on this wave's rising limb instead of replaying
    // a spray timer while a rock is dry.
    const rise=(y-columns[i].beach-level)/heights[i];
    if(rise>=1)return;
    const impact=.31*(1-Math.sqrt(1-clamp(rise)));
    const p=(age-impact)/.145;
    if(p<0||p>=1||active[i]<y)return;
    const strength=1+.22*sin(floor(u)*2.04+x);
    const origin=front[j]-1.5;
    c.globalAlpha=(1-p)*min(1,p*12);
    for(let i=0;i<17;i++){
      const dx=side*p*(11+9*sin(i*117)),dy=p*(1-p)*(36+30*sin(i*56))*strength;
      dot('#ffffffde',x+dx,origin-dy,1.14-p*.75);
    }
    c.globalAlpha=1;
  }
  function ocean(left,lo,hi){
    c.fillStyle='#d4fdf099';
    for(let i=0;i<280;i++){
      const x=left+(i*137%512),y=306+(i*57%79);
      if(x<lo-14||x>hi)continue;
      const h=sin(time*2.6+cos(i*8)*4+i);
      if(h>0&&y<front[round(x/step)]-3)c.fillRect(x,y+sin(i+time)*2,1+h*(y-300)*.116,h*.97);
    }
    if(left===0&&lo<420&&hi>305){
      c.fillStyle="#fffac5";
      for(let i=0;i<150;i++){
        const y=i*.67+305,x=358+sin(i*73)*(y-280)*.39;
        const h=cos(4*time+i);
        if(y<front[round(x/step)]-2)c.fillRect(x,y,3+h*3,.8+h*.56);
      }
    }
  }
  // The hull and its wake share the same perspective as the boat heads
  // into port. Emission times are fixed, so old patches stay on the water.
  function course(x){
    const away=clamp((x-370)/400);
    return {y:336-28*away,scale:1-.5/.62*away,alpha:clamp((790-x)/80)*clamp((x+80)/48)};
  }
  function wake(x){
    const tick=floor(time*4);
    for(let i=tick-36;i<=tick;i++){
      const age=time-i/4,at=x-8*age;
      const {y,scale,alpha}=course(at);
      if(!alpha)continue;
      const life=alpha*(1-age/9.25)**1.65*(i%2?clamp(7-age):1);
      const sx=at-16*scale;
      const drift=sin(2*time+i*.61)*.55;
      // Turbulent prop wash dissipates sooner than the two divergent arms.
      if(age<4){
        c.globalAlpha=life*clamp((4-age)*1.5);
        rect('#a2f1e599',sx-2,y+drift-1.6*scale,3.5,3.2*scale);
        rect('#fffbe5d9',sx+sin(i*7)*2,y+drift+sin(i*4.1)*scale,2.8,scale);
      }
      for(const side of [-1,1]){
        const spread=(1.2+age*1.68+sin(i*.77+side)*.65)*scale;
        const h=y+drift+side*spread;
        const ripple=sin(i*5.7+side*2+time);
        const foam=sin(i*.82+side*2.4+age*.69);
        c.globalAlpha=life*clamp(.58+.29*ripple+.38*foam);
        if(age<3){
          c.save();c.globalAlpha*=clamp((3-age)*2);
          rect('#13677d',sx-1,h+scale,3,scale);c.restore();
        }
        rect('#fcffed',sx-1.4+ripple,h-.6*scale,3.4+foam,scale*(1.45+.7*ripple));
        if(ripple>.35){
          c.globalAlpha*=clamp((ripple-.35)*3);
          rect('#effffb',sx+1,h+side*(1.7+ripple)*scale,1.4,.85*scale);
        }
      }
    }
  }
  function trawler(lo,hi){
    const x=-80+(390+time*8)%880;
    // Keep the previous pass's last foam alive while the ship re-enters.
    for(const pos of [x,x+880]){
      if(pos>884)continue;
      for(const shift of [0,W]){
        if(pos+shift<lo-26||pos+shift>hi+96)continue;
        const {scale,y,alpha}=course(pos);
        c.save();c.translate(shift,0);
        wake(pos);
        c.globalAlpha=alpha;
        place(pos,y,scale,()=>{
          for(let i=0;i<6;i++){
            const p=(time*1.6+i/6)%1;
            c.globalAlpha=alpha*(1-p);
            dot('#f7ffe9',16-p*9,sin(p*PI)*(1+i%3)+.5,1.3-p,.72);
          }
          c.globalAlpha=alpha;
          boat(0,0,.62,1);
        });
        c.restore();
      }
    }
  }
  function skim(lo,hi){
    const g=skimAt(time);
    if(!g)return;
    const {x,age,contact,height}=g;
    if(age>=0&&age<1.6&&lo<contact+21&&hi>contact-21){
      c.save();c.globalAlpha=1-age/1.6;
      const y=course(contact).y;
      for(let i=0;i<5;i++){
        const lag=age*(1.5+.16*i);
        if(lag<1)dot('#fffeea',contact+(i-2)*6*lag,y-19*lag*(1-lag),1.2-lag);
      }
      c.beginPath();c.ellipse(contact,y,2+11*age,.8+1.5*age,0,0,PI*2);
      c.lineWidth=1;c.strokeStyle='#fffde4';c.stroke();c.restore();
    }
    if(x<lo-22||x>hi+22)return;
    const y=course(contact).y-3-height;
    // Emerge from the haze as a speck, not a clipped wing along the
    // dynamic strip boundary. Full scale at the water.
    const size=ease(clamp((y-209)/83));
    if(!size)return;
    c.save();c.globalAlpha=size;c.translate(x,y);c.scale(.22+.78*size,.22+.78*size);c.translate(-x,-y);
    const flap=-4+sin(age*6.3)*7*ease(clamp((age+.12)/1.5));
    const tilt=clamp(-age)*3;
    path('#233d50',[x-12,y-1,x,y-2,x+5,y-4+tilt,x+7,y+tilt,x+2,y+2,x-5,y+2]);
    path('#f5eed9',[x-10,y-2,x,y-3,x+4,y-5+tilt,x+6,y-1+tilt,x+1,y+1]);
    path('#f3ae4b',[x+5,y-3+tilt,x+10,y-1+tilt,x+5,y+tilt]);
    path('#233d50',[x,y-1,x-7,y+flap-3,x-19,y+1.6*flap,x-6,y+flap+1,x+1,y+1]);
    path('#fffbe5',[x,y-1,x-7,y+flap-3,x-14,y+1.53*flap,x-7,y+flap,x,y+1]);
    c.restore();
  }
  function birds(lo,hi){
    for(let i=0;i<13;i++){
      const x=(252+i*21+time*(17+i%4)+floor(i/4)*526)%W;
      const y=222+sin(i*47)*16+sin(time*.7+i)*6;
      for(const a of [x,x-W,x+W]){
        if(a<lo-15||a>hi+15)continue;
        const w=5+i%5,flap=time*(5.2+i%4*.28)+i;
        const glide=.5+.5*cos(time*.96+i*2.5);
        const h=-2+(1-glide*glide)*sin(flap)*w*.57;
        const elbow=-2.7+.31*h+sin(flap+.6)*(1-glide);
        c.beginPath();c.moveTo(a-w,y+h);c.quadraticCurveTo(a-w*.4,y+elbow,a,y);
        c.quadraticCurveTo(a+w*.4,y+elbow,a+w,y+h);c.lineWidth=1.45;c.strokeStyle='#293448';c.stroke();
      }
    }
  }
  // Eight strides per crossing. The outer toes press a paired trail into
  // the sand. Reconstruct it from the clock, even after a turn or a pause.
  const scurries=[0,4.4,15,21,38,42,51,64,69,82],dash=2.45;
  function sandY(y,x){return y+1.4*sin(x*.105+y)+.55*cos(x*.23)}
  function toe(cx,y,dir,k,side,i){
    const x=cx+dir*(64*clamp((k+.25)/8)-32)+side*(i===0||i===3?6.5:8.6);
    return [x,sandY(y,x)+i*1.55-1.8];
  }
  const prints=Array.from({length:16},(_,j)=>{
    const k=j*.5;
    // Inverse smoothstep: the stationary toe lifts half a stride after planting.
    const lift=dash*(.5-sin(Math.asin(1-2*(k+1)/9)/3));
    return {k,lift};
  });
  function tracks(cx,y,n,elapsed){
    const dir=n%2?-1:1;
    for(const {k,lift} of prints){
      const age=elapsed-lift;
      if(age<0||age>5.8)continue;
      const i=(k%1===0)===(dir===1)?0:3; // Alternate rear and front toes on the trailing side.
      const [x,h]=toe(cx,y,dir,k,-dir,i);
      c.globalAlpha=clamp(age*10)*clamp((5.8-age)/3.9);
      const tilt=(i===0?-1:1)*(.55+.2*sin(k*9));
      path('#ffdfa6c2',[x-dir,h+.7,x+.55*dir,h+tilt+.7],1);
      path('#653824d9',[x-dir,h,x+.55*dir,h+tilt],1.25);
      rect('#8050369c',x-dir*1.5,h+tilt*1.9,.9,.8);
    }
    c.globalAlpha=1;
  }
  function crab(cx,y,phase){
    const t=time+phase+1.15,age=t%97,n=scurries.findLastIndex(at=>age>=at);
    const elapsed=age-scurries[n],previous=n?scurries[n-1]:scurries.at(-1)-97;
    const dir=n%2?-1:1,p=9*ease(clamp(elapsed/dash))-.5;
    const x=cx+dir*(8*max(0,min(8,p))-32),h=sandY(y,x);
    tracks(cx,y,n-1,age-previous);
    tracks(cx,y,n,elapsed);
    place(x,h,1,()=>{
      dot('#65382375',-1,1,9,1.4);
      for(const side of [-1,1]){
        for(let i=0;i<4;i++){
          const offset=((i+(side>0?1:0))%2)*.5;
          const k=floor(p+offset)-offset;
          const swing=clamp((p-k-.5)*2),u=ease(swing);
          const [ax,ay]=toe(cx,y,dir,k,side,i);
          const [bx,by]=toe(cx,y,dir,k+1,side,i);
          const fx=ax+(bx-ax)*u-x,fy=ay+(by-ay)*u-h-1.7*sin(PI*swing);
          path('#913923',[side*3,-2,side*5+fx*.25,fy-2.9,fx,fy],.95);
        }
        const lift=side>0?sin(t*2.3):0;
        path('#a63820',[side*3,-2,side*6,-5-lift],1.6);
        dot('#ea5022',side*6,-5-lift,1.9,1.4);
        dot('#351f27',side*2,-4.5,.85);
      }
      dot('#cb361c',0,-2,4.5,2.4);dot('#ff8836',1,-2.8,3.4,1.35);
    });
  }
  // Anchor the fleet in local coordinates to keep subpixel coverage stable
  // as the visible span moves. The harbour itself is not in the opening view.
  const fleet=sheet(320*d,96*d);
  function harbour(){
    const target=c;
    c=fleet.getContext('2d');
    c.setTransform(d,0,0,d,-576*d,-304*d);
    c.clearRect(576,304,320,96);
    for(const [x,y,s] of [[608,349,.38],[662,356,.52],[744,371,.92],[794,347,.46],[856,366,.75]])
      boat(x,y,s,x);
    c=target;
    c.drawImage(fleet,576,304,320,96);
  }
  function drawSpan(lo,hi,strip=strips[0]){
    const width=(hi-lo)*d;
    if(strip.width!==width)strip.width=width;
    c=strip.getContext('2d');c.setTransform(d,0,0,d,-lo*d,-top*d);
    c.drawImage(sea,0,0,W,H);
    runup(lo,hi);
    for(let left=floor(lo/512)*512;left<hi;left+=512)ocean(left,lo,hi);
    // Foam kicks outward at exposed shoulders, behind the solid rock faces.
    if(lo<640){
      splash(122,394,1,lo,hi);splash(129,409,-1,lo,hi);splash(162,409,1,lo,hi);
      splash(461,382,-1,lo,hi);splash(595,402,1,lo,hi);
    }
    trawler(lo,hi);
    if(lo<610)skim(lo,hi);
    c.drawImage(land,0,0,W,H);
    if(lo<896&&hi>576)harbour();
    if(lo<512){
      crab(329,450,0);crab(268,469,5.1);
      const lamp=max(0,cos(time*1.24))**24;
      if(lamp>.02){c.globalAlpha=lamp;glow(126,205,14,'#fff2adff');c.globalAlpha=1}
    }
    birds(lo,hi);
    if(!canvas)return strip.transferToImageBitmap();
    if(sphere)sphere.update(strip,lo*d,top*d);
    else fallback.getContext('2d').drawImage(strip,lo*d,top*d);
  }
  if(!canvas){
    mapRocks();
    return ({at,lo,hi})=>{
      time=at;surf();
      const tiles=[drawSpan(lo,min(hi,W))];
      if(hi>W)tiles.push(drawSpan(0,hi-W,strips[1]));
      return tiles;
    };
  }

  // One in flight, no queue. Fast pans can outrun the padded strip; use
  // the original synchronous painter in that case and on legacy browsers.
  let coverage=null,worker,ready,busy=false,deadline,origin;
  function discard(frame){
    frame?.tiles.forEach(tile=>tile.close());
  }
  function stopWorker(){
    clearTimeout(deadline);
    worker?.terminate();worker=null;
    discard(ready);ready=null;busy=false;
  }
  function startWorker(){
    if(!sphere || d!==1 || !art || !window.Worker)return;
    try{
      worker=new Worker(import.meta.url,{type:'module'});
      worker.onerror=worker.onmessageerror=stopWorker;
      worker.onmessage=({data})=>{
        clearTimeout(deadline);
        busy=false;
        if(!raf||lost||data.at<=time)discard(data);
        else ready=data;
      };
      worker.postMessage({art:{sea,land,rocks}});
    }catch{stopWorker()}
  }
  function region(pad){
    const [a,b,z]=view(),x=256+a*512;
    const half=sphere?sphere.halfSpan(canvas.width,canvas.height,b,z,top,bottom):1024;
    // On a slow tilted sweep, snap the half-turn buffer to 128px steps.
    // This avoids resizing both seam tiles every frame. Even at the furthest
    // snap the current lens fits, with 64px left for the next worker reply.
    if(compact&&b&&half<=384){
      const lo=(round(x/128)*128-512+W)%W;
      return {b,z,x,half,lo,hi:lo+1024};
    }
    const {lo,hi}=sphere?sphere.stripBounds(x,half,pad):{lo:0,hi:W};
    return {b,z,x,half,lo,hi};
  }
  function ahead(at){
    const {lo,hi}=region(compact?96:0);
    busy=true;
    worker.postMessage({at,lo,hi});
    deadline=setTimeout(stopWorker,650);
  }
  function paint(animated=false,frame=null){
    if(lost)return;
    const {b,z,x,half,lo,hi}=region(compact?32:0);
    // Use the same breaking front as the column under the view centre.
    const index=((round(x/step)%samples)+samples)%samples;
    if(canvas.swash?.index!==index||time-canvas.swash.at>=.08){
      clock=phaseClock(time);
      const mid=columns[index],u=localClock(mid);
      canvas.swash={at:time,index,phase:u-floor(u),strength:height(floor(u),mid)/28};
      document.dispatchEvent(new Event('coast-wash'));
    }
    // A camera refresh between swells can reuse the uploaded belt. Keep
    // the unwrapped bounds so a turn across zero is not a cache miss.
    if(sphere&&coverage&&coverage.time===time&&sphere.covers(coverage,x,half)){
      sphere.draw(false,[top,bottom]);
      return;
    }
    if(frame&&sphere.covers(frame,x,half)){
      const {lo,hi,tiles}=frame;
      sphere.update(tiles[0],lo,top);
      if(tiles.length>1)sphere.update(tiles[1],0,top);
      coverage={time,lo,hi};
      sphere.draw(animated,[top,bottom]);
      return;
    }
    surf();
    coverage={time,lo,hi};
    drawSpan(lo,min(hi,W));
    if(hi>W)drawSpan(0,hi-W,strips[1]);
    if(sphere)sphere.draw(animated,[top,bottom]);
    else{
      const w=canvas.width,h=canvas.height,scale=max(w/576*z,h/H);
      flat.setTransform(scale,0,0,scale,w/2-x*scale,h/2-320*scale+(320*scale-h/2)*b);
      for(let j=-1;j<=1;j++)flat.drawImage(fallback,j*W,0,W,H);
    }
  }
  // If a moving phone misses two refresh budgets in a row, prioritize
  // steering. Keep the source artwork and the DOM at full resolution.
  let lastFraming,fullWidth,fullHeight,small,compact=false,lastTurn=0,late=0,settle;
  function resolution(reduced){
    compact=reduced;
    const scale=reduced ? .64 : 1;
    canvas.width=round(fullWidth*scale);
    canvas.height=round(fullHeight*scale);
    coverage=null;
  }
  function sharpen(){
    clearTimeout(settle);
    lastTurn=late=0;
    if(!compact)return;
    resolution(false);
    dirty=false;
    paint();
  }
  function steer(){
    if(raf && sphere && small && !motion.matches){
      const now=performance.now(),gap=now-lastTurn;
      late=lastTurn&&gap>36&&gap<180 ? late+1:0;
      lastTurn=now;
      if(compact || late>=2){
        clearTimeout(settle);
        settle=setTimeout(sharpen,165);
      }
    }
    if(raf)dirty=true;else paint();
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const density=min(devicePixelRatio,w<950?1.25:1.4,Math.sqrt(2000000/(w*h)));
    const p=document.querySelector('.feature-poster').getBoundingClientRect();
    framing=w<=660&&h>w?max(-.58,min(.28,(h/2-p.top-scrollY-p.height*.51)/w-.26)):0;
    const width=round(w*density),height=round(h*density);
    if(fullWidth===width&&fullHeight===height&&lastFraming===framing)return;
    lastFraming=framing;
    fullWidth=width;fullHeight=height;small=w<940;
    clearTimeout(settle);
    lastTurn=late=0;
    resolution(false);paint();
  }
  function tick(now){
    // Resizing clears WebGL. Switch only in the same callback as its redraw.
    if(dirty && late>=2 && !compact)resolution(true);
    if(!last){last=now;due=now+1000/30;origin=now-time*1000;}
    if(worker){
      const next=(now-origin)/1000+1/30;
      if(ready && now>=due-1){
        time=ready.at;
        last=now;due=max(now,due+1000/30);
        // Dispatch before uploading this frame, so painting overlaps projection.
        const frame=ready;ready=null;
        ahead(next);
        paint(true,frame);dirty=false;
        discard(frame);
      }else if(dirty){dirty=false;paint()}
      if(!busy&&!ready)ahead(next);
      raf=requestAnimationFrame(tick);
      return;
    }
    // Reproject once between swells, but never reuse a stale or off-axis belt.
    if(compact && dirty && coverage && coverage.time===time && now-last<96 && !coverage.reused){
      dirty=false;paint();coverage.reused=true;
    }else if(now>=due-1){
      time+=min(120,now-last)/1000;
      last=now;due=max(now,due+1000/30);
      dirty=false;paint(true);
    }else if(dirty){dirty=false;paint()}
    raf=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(raf);raf=last=due=0;
    discard(ready);ready=null;
    sharpen();
    if(dirty){dirty=false;paint()}
    if(!lost&&!document.hidden&&!motion.matches&&!document.body.classList.contains('arcade-still'))raf=requestAnimationFrame(tick);
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;sync()});
  canvas.addEventListener('webglcontextrestored',()=>{
    coverage=null;sphere.init();upload();lost=false;lastFraming=undefined;resize();sync();
  });
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(document.querySelector('.feature-poster'));
  document.addEventListener('lobby-view',steer);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  motion.addEventListener('change',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  if(!art)build();
  mapRocks();
  upload();
  document.body.classList.add('world-rendered');
  resize();sync();
  if(raf)requestAnimationFrame(()=>{if(raf)startWorker()});
  if(!motion.matches&&!document.body.classList.contains('arcade-still')){
    canvas.animate?.([{opacity:.55},{opacity:1}],{duration:150,easing:'ease-out'});
  }
  return true;
}

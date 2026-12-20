// One continuous exhibition hall. Keep the architecture on a static atlas;
// only the visible work bays are repainted as the sprint advances.
import {marketSphere} from './lobby-taiwan.js?v=11';

export function startHackathon(canvas,motion,camera){
  const {sin,cos,PI,floor,abs,min,max}=Math;
  const cyan='#54fcff', pink='#ff5aa9', lime='#baff51', amber='#ffc463';
  const ink='#090c20', ice='#e7fcff';
  const colors=[cyan,pink,lime,amber];
  const zones=['HACKATHON','ROBOTICS','DATA LAB','DESIGN JAM'];
  const squads=['ORBIT','NOVA','PULSE','PIXEL','ECHO','ATLAS','FLUX','QUARK'];
  const finish=[10,28,17,32,23,6,34,14];
  const ratio=innerWidth>=950?2:1;
  function sheet(w,h){
    const el=document.createElement('canvas');el.width=w;el.height=h;return el;
  }
  const wall=sheet(2048*ratio,640*ratio),bay=sheet(512*ratio,344*ratio);
  const roof=sheet(1024,512);
  let c,t=0,raf=0,previous=0,due=0,keysAt=.32,lost=false;
  let framing=0;
  function view(){
    const [a,b,z]=camera();
    // Place the countdown inside the desktop viewfinder, away from the title.
    const offset=innerWidth>940?.305*min(1,1150/innerWidth):0;
    return [a-offset*(1-abs(b)),b,z*(innerWidth>940?.83:1),framing];
  }
  const sphere=marketSphere(canvas,view);
  const flat=sphere?null:canvas.getContext('2d');
  const fallback=flat&&sheet(wall.width,wall.height);
  const rnd=i=>{const n=sin(i*68.23+81)*3567.71;return n-floor(n)};
  function box(x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function line(color,width,...xy){
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1]);
    c.lineWidth=width;c.strokeStyle=color;c.stroke();
  }
  function poly(color,...xy){
    c.beginPath();c.moveTo(xy[0],xy[1]);
    for(let j=2;j<xy.length;j+=2)c.lineTo(xy[j],xy[j+1]);
    c.fillStyle=color;c.fill();
  }
  function dot(x,y,r,h,color,a=0){
    c.beginPath();c.ellipse(x,y,r,h,a,0,PI*2);c.fillStyle=color;c.fill();
  }
  function grad(y,h,a,b){
    const g=c.createLinearGradient(0,y,0,y+h);g.addColorStop(0,a);g.addColorStop(1,b);return g;
  }
  function glow(x,y,r,color){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
    box(x-r,y-r,2*r,2*r,g);
  }
  function label(str,x,y,size,color=ice,align='center'){
    c.font='900 '+size+'px monospace';c.fillStyle=color;c.textAlign=align;c.fillText(str,x,y);
  }
  function architecture(q){
    const hue=colors[q];
    box(0,0,512,640,grad(40,340,'#06091b','#313477'));
    for(let j=0;j<=16;j++){
      const x=j*32;
      line('#252c54',2,x,175,x,325);
      line('#111732',5,x,175,256+(x-256)*2.3,0);
      if(j%2)line('#656dac',1,x,175,256+(x-256)*2.3,0);
    }
    for(let y of [67,125,176,291]){
      box(0,y,512,12,'#0b0f28');
      for(let x=0;x<512;x+=16)line('#41436a',1,x,y+11,x+8,y,x+16,y+11);
      box(0,y,512,1,'#7273af');box(0,y+11,512,1,hue+'80');
    }
    for(let i=0;i<24;i++){
      const x=i*21.3;
      box(x,197,19,91,grad(197,91,'#101639','#272860'));
      for(let j=0;j<6;j++){
        box(x+1,202+j*14,16,10,'#0b102b');
        box(x+2,203+j*14,13,1.6,colors[(i+j+q)%4]+(rnd(i+j*32)>.5?'cc':'3c'));
      }
    }
    for(const x of [16,85,427,496]){
      box(x-5,113,10,208,'#101128');
      for(let j=118;j<304;j+=16)line('#51517b',1,x-4,j,x+4,j+8,x-4,j+16);
      box(x+3,146,1,150,hue);
    }
    for(let i=0;i<8;i++){
      const x=32+i*64,color=i%2?hue:'#ac7bff';
      box(x-6,134,12,12,ink);dot(x,146,6,2,color);
      poly(grad(146,166,color+'40',color+'00'),x-4,147,x+4,147,x+(i%2?104:-40),318,x+(i%2?40:-104),318);
      glow(x,146,22,color+'80');
    }
    glow(256,257,230,hue+'40');
    for(let x of [28,385]){
      box(x,212,99,69,'#0a1230');box(x,212,99,2,hue);
      label(x===28?'TEAM FEED':'BUILD LOG',x+7,225,8,hue,'left');
      for(let i=0;i<4;i++){
        label(squads[(x===28?0:4)+i],x+7,238+i*11,7,ice,'left');
        box(x+45,234+i*11,46,3,'#323759');
      }
    }
    box(136,185,240,107,'#090b26');box(138,187,236,103,hue);
    box(139,188,234,101,grad(189,97,'#181743','#090d24'));
    for(let i=0;i<30;i++)box(141+i*8,189,.6,98,'#8bbafa14');
    for(let i=0;i<12;i++)box(139,190+i*8,234,.6,'#8bbafa14');
    label(zones[q],256,210,19,hue);
    for(let x of [147,339])for(let j=0;j<4;j++)line(hue,2,x+5*j,206,x+5*j+5,196);
    for(let j=0;j<3;j++){
      box(89-j*9,295+j*5,334+18*j,6,ink);
      box(89-j*9,295+j*5,334+18*j,1,hue);
    }
    box(0,310,512,330,grad(310,215,'#313467','#080d20'));
    for(let j=-6;j<=6;j++)line('#757cff43',1,256+32*j,311,256+185*j,640);
    for(let i=0;i<10;i++)box(0,313+i*i*4,512,1,'#818fff33');
    for(const x of [36,156,355,478]){
      poly(grad(315,245,hue+'40',hue+'00'),x-5,311,x+5,311,x+(x-256)*.7+27,560,x+(x-256)*.7-27,560);
    }
    // Distant banks of monitors, with figures silhouetted against the LEDs.
    for(let j=0;j<22;j++){
      const x=10+j*23.3,y=315+rnd(j+q*32)*8;
      const color=colors[(q+j)%4];
      box(x-8,y-13,17,11,ink);box(x-7,y-12,15,8,color+'99');
      dot(x+6,y-13,4,5,'#10142d');dot(x+6,y-4,7,7,'#141630');
    }
    box(0,324,512,5,ink);box(0,324,512,1,hue);
  }
  function build(){
    c=roof.getContext('2d');box(0,0,1024,512,'#0b1024');
    for(let j=0;j<=16;j++){
      const i=j*32;
      line('#353b65',1,i,0,i,512);line('#353b65',1,0,i,512,i);
      line('#242d52',2,i+512,0,i+512,512);line('#242d52',2,512,i,1024,i);
      if(j%4===2)for(let y=18;y<512;y+=97)box(i-2,y,4,69,cyan);
    }
    for(let j=0;j<3;j++){c.strokeStyle=[cyan,'#434e92',pink][j];c.lineWidth=4;c.beginPath();c.arc(256,256,62+j*13,0,PI*2);c.stroke()}
    label('</>',256,271,44);
    for(let i=0;i<9;i++)line(amber,5,735,99+i*43,768,82+i*43,801,99+i*43);
    c=wall.getContext('2d');
    for(let q=0;q<4;q++){
      c.save();c.setTransform(ratio,0,0,ratio,q*512*ratio,0);c.beginPath();c.rect(0,0,512,640);c.clip();
      architecture(q);c.restore();
    }
    if(flat)fallback.getContext('2d').drawImage(wall,0,0);
    sphere?.upload(0,wall);sphere?.upload(1,roof);
  }
  function board(q,s){
    const left=max(0,36-floor(s)),done=!left;
    const hue=done?lime:left<=10?pink:colors[q];
    if(q===0){
      label(done?'8 / 8':'00:'+String(left).padStart(2,'0'),256,259,52,hue);
      if(!done){
        const f=left<=10?.5+.5*cos(t*PI*2):.8;
        for(let j=0;j<36;j++)box(151+5.87*j,284,4.3,2,j<left?hue:'#292d54');
        dot(171,241,3+f,3+f,left<=10?pink:cyan);dot(341,241,3+f,3+f,left<=10?pink:cyan);
      }
      label(done?'SUBMISSIONS LOCKED':left<=10?'FINAL SECONDS':'TIME REMAINING',256,279,10);
    }else{
      label(['','MOTION TRACK','LIVE SIGNAL','UI PROTOTYPE'][q],256,281,9);
      if(q===1){
        for(let i=0;i<5;i++){
          const x=172+42*i,y=241+16*sin(t*1.2+i*1.4);
          line(hue,2,x,y,x+42,241+16*sin(t*1.2+(i+1)*1.4));
          dot(x,y,4,4,ice);
        }
      }else if(q===2){
        for(let j=0;j<45;j++){
          const h=4+36*(.5+.5*sin(.33*j+2*t))*(.65+.35*sin(t*5+j));
          box(156+j*4.5,266-h,3,h,j%5?cyan:lime);
        }
      }else for(let j=0;j<3;j++){
        const x=191+j*65;
        box(x-24,217,48,52,'#455894');box(x-22,219,44,48,'#0b1639');
        dot(x,234,9,9,colors[j]);box(x-14,250,28,2,ice);box(x-11,258,22,4,colors[(j+1)%4]);
      }
    }
    for(let i=0;i<8;i++){
      const w=min(1,.5+.5*s/finish[i]),x=i<4?73:430,y=234+(i%4)*11;
      box(x,y,46*w,3,w===1?lime:colors[i%4]);
      if(w===1)label('✓',x+52,y+4,7,lime);
    }
    for(let j=0;j<8;j++){
      const x=j*64+32;
      dot(x,181,4,2.3,hue);
      if(sin(t*2-j)>.43)glow(x,181,15,hue+'85');
    }
  }
  // Local origin is the seat at desk height. Positive x points at the screen.
  function coder(x,y,k,id,dir,submitted){
    c.save();c.translate(x,y);c.scale(dir*k,k);
    const color=colors[id%4],shirt=['#16476b','#643870','#235869','#723654','#303456'][id%5];
    const skin=['#e9a47c','#bb705b','#905446','#ffd1a2'][id%4];
    const hair=['#131127','#342032','#171832','#512b39'][id%4];
    const phase=id*3.72+t*(1.7+rnd(id)*.85);
    const lean=3.4*sin(phase*.6),beat=sin(phase*6);
    const cheer=max(0,1-abs(submitted-.6)/.65);
    const point=max(0,sin(phase*.58)-.72)*3.5;
    const reach=max(cheer,point);
    // Chair shell and hoodie.
    box(-11,3,5,26,ink);box(-22,27,32,3,ink);
    poly(ink,-27,-28,-9,-29,1,12,-20,14);
    line(color,1,-25,-24,-19,9,-10,11);
    poly(shirt,-17,4,-15,-26,-6+lean,-36,6+lean,-32,14,4);
    poly('#151c3e',-17,4,-13,-24,-4,-18,2,4);
    line(color,1.6,-16,-17,-14,-28,-6+lean,-34);
    box(-4+lean,-39,8,12,skin);
    // Head, fringe and reflected light from the monitor.
    c.save();c.translate(lean+2,-43+sin(phase)*1.3);
    c.rotate(.13+.08*sin(phase*.8)-.23*point-.32*cheer);
    if(id%5===0)dot(-8,-11,6,6,hair);
    if(id%3===1)dot(-11,3,7,13,hair,.38);
    dot(0,0,11,12,skin);
    poly(skin,8,-4,13,2,9,3,7,8);
    poly(hair,-11,4,-13,-6,-6,-14,3,-14,12,-10,13,-6,5,-7,0,1,-4,-1,-4,7);
    line(color,1.3,-12,-7,-6,-13,4,-13,11,-9);
    dot(7,0,1.15,1.35,ink);dot(-3,1,2.6,3.3,skin);
    if(id%2===0){
      line('#0b1122',2.6,-5,1,-6,-9,-1,-14,6,-12);
      dot(-5,1,5,6,ink);dot(-5,1,3,4,color);dot(-5,1,1.8,2.7,'#26324a');
    }else{
      line(ink,1.4,-3,-2,11,-3,10,2,5,2,4,-2);
      line(cyan,.8,5,-2,10,-2);
    }
    if(id%5===3){
      poly('#ec475e',-12,-6,-6,-15,5,-15,12,-7,18,-6,18,-4);
      line(amber,1,-9,-8,15,-6);
    }
    line('#ffe6b4',.9,10,4,8,8,4,10);
    c.restore();
    // Two arms type out of phase; one hand occasionally leaves the keys.
    for(let j=0;j<2;j++){
      const hx=28+5*j+2*sin(phase*3+j*2)-(j?11:27)*cheer;
      const hy=-4-(j?point*19*(1-cheer):0)-cheer*(j?56:65)+beat*(j?1.8:-1.8)*(1-reach);
      const ex=9+lean+cheer*6,ey=-6-8*point-cheer*29;
      line(j?shirt:'#242546',9,-4+lean,-24,ex,ey);
      line(skin,5,ex,ey,hx,hy);
      line('#ffe5b8',1,ex,ey-2,hx,hy-2);
      dot(hx,hy,4,2.8,skin);
    }
    c.restore();
  }
  function display(x,y,k,id,submitted){
    c.save();c.translate(x,y);c.scale(k,k);
    const hue=colors[id%4];
    box(-2,-9,4,9,'#525a81');box(-12,-2,24,2,ink);
    box(-27,-41,54,34,ink);box(-25,-39,50,30,'#0b1a35');
    box(-25,-39,50,3,'#365582');
    for(let j=0;j<3;j++)dot(-22+j*3,-37.5,.8,.8,colors[j]);
    if(submitted>=0){
      line(lime,3,-7,-24,-2,-19,8,-30);box(-12,-14,24,1,lime);
    }else if(id%3===1){
      for(let i=0;i<12;i++){
        const h=3+17*(.5+.5*cos(i*.68+t*2.4));
        box(-21+i*3.6,-12-h,2,h,i%3?hue:pink);
      }
    }else{
      for(let j=0;j<8;j++){
        const len=7+20*rnd(j+id*28),x=-22+(j%3)*3;
        box(x,-34+j*3,len,1.3,colors[(id+j)%4]);
        if(j%2)box(x+len+2,-34+j*3,7,1.3,'#c8dbff');
      }
      box(-16,-13,5+16*(t*1.4%1),1.3,ice);
    }
    box(-27,-41,54,.95,hue);box(-26,-7,51,1,hue+'99');
    c.restore();
  }
  function desk(x,y,k,id,dir,s){
    const hue=colors[id%4],submitted=s-finish[id%8];
    coder(x-50*k*dir,y,k,id,dir,submitted);
    display(x+8*k*dir,y,k,id,submitted);
    c.save();c.translate(x,y);c.scale(k,k);
    // Backlit keycaps, cup and the reflected edge of the tabletop.
    box(dir>0?-37:9,-2,28,2,'#8cbced');
    const mug=dir*40;
    box(mug-4,-13,8,13,'#e5d9c8');box(mug-5,-14,10,2,ink);box(mug-4,-8,8,4,hue);
    box(-59,0,118,4,'#434871');box(-59,0,118,1,hue);
    box(-57,4,114,18,ink);box(-57,22,5,31,ink);box(52,22,5,31,ink);
    box(-52,7,18,12,hue);label(String(id+1).padStart(2,'0'),-43,16,9,ink);
    label(squads[id%8],-29,16,8,ice,'left');
    for(let j=0;j<5;j++)box(29+j*4,10,2,5,sin(j+t*4+id)>0?hue:'#253254');
    c.restore();
  }
  // Standing teammates lean over a console and point at a design together.
  function reviewer(x,y,dir,id){
    const p=t*(1.29+rnd(id))+id*3.79;
    const nod=2*sin(p),lift=max(0,sin(p*.81))**3;
    const hue=colors[(id+1)%4],skin=id%2?'#b96d54':'#efac7e';
    c.save();c.translate(x,y);c.scale(dir,1);
    line(ink,11,-8,0,-12,46);line(ink,10,4,0,10,46);
    poly('#1b2446',-18,1,-14,-36,1+nod,-48,14+nod,-41,16,2);
    line(hue,1.8,-17,-1,-13,-36,1+nod,-48,10+nod,-45);
    box(1+nod,-52,8,10,skin);
    dot(8+nod,-57+nod,10,12,skin,.17);
    poly('#151026',-3+nod,-52+nod,-5+nod,-64+nod,4+nod,-71+nod,15+nod,-68+nod,20+nod,-61+nod,9+nod,-63+nod,3+nod,-54+nod);
    line(hue,1.5,-3+nod,-65+nod,4+nod,-70+nod,14+nod,-67+nod);
    dot(14+nod,-56+nod,1,1.4,ink);
    line(ice,1,1+nod,-43,8,-26,11,-40);
    box(4,-26,8,10,hue);box(5,-24,6,2,ink);
    line('#344374',10,-7,-33,8,-12,21,-10-5*lift);
    line(skin,5,21,-10-5*lift,37,-4-14*lift);
    line(skin,2,36,-5-14*lift,43,-6-17*lift);
    c.restore();
  }
  function drawBay(q){
    c=bay.getContext('2d');c.setTransform(1,0,0,1,0,0);
    c.drawImage(wall,q*bay.width,168*ratio,bay.width,bay.height,0,0,bay.width,bay.height);
    c.setTransform(ratio,0,0,ratio,0,-168*ratio);
    c.lineJoin=c.lineCap='round';
    const s=t%42;
    board(q,s);
    for(let j=0;j<6;j++)desk(45+84*j,345+(j%2)*4,.59,q*6+j,j%2?-1:1,s);
    reviewer(148,367,-1,q*2);reviewer(362,370,1,q*2+1);
    for(let j=0;j<4;j++)desk(66+126*j,389+(j%2)*4,.88,24+q*4+j,j%2?-1:1,s);
    // Leave a centre aisle between the two nearest work pods.
    desk(136,446,1.32,40+q*2,1,s);
    desk(376,446,1.32,41+q*2,-1,s);
    if(s>=36){
      for(let j=0;j<58;j++){
        const u=(s-36)*.26+rnd(j);
        const x=24+460*rnd(j+63)+12*sin(t*3+j);
        const y=193+270*(u%1);
        c.save();c.translate(x,y);c.rotate(j+u*8);
        box(-1.4,-3,2.8,6,colors[j%4]);c.restore();
      }
    }
    if(sphere)sphere.update(bay,q*bay.width,168*ratio);
    else fallback.getContext('2d').drawImage(bay,q*bay.width,168*ratio);
  }
  function paint(){
    const [a,b,z]=view();
    const x=256+a*512;
    // Include both edges of the widest zoom and the cap at steep pitch.
    for(let q=0;q<4;q++){
      const dx=q*512+256-x;
      if(abs(b)>.05||abs(dx-2048*Math.round(dx/2048))<260+332/z)drawBay(q);
    }
    if(sphere)sphere.draw();
    else{
      const w=canvas.width,h=canvas.height;
      const scale=max(w/576*z,h/640);
      const shift=min((640*scale-h)/2,h*.28)*b;
      flat.setTransform(scale,0,0,scale,w/2-x*scale,h/2-320*scale+shift);
      for(let j=-1;j<=1;j++)flat.drawImage(fallback,j*2048,0,2048,640);
    }
  }
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const d=min(devicePixelRatio,1.35,Math.sqrt(1800000/(w*h)));
    const poster=document.querySelector('.feature-poster').getBoundingClientRect();
    const centre=poster.top+scrollY+poster.height*.52;
    framing=w<=660&&h>w?max(-.54,min(.28,(h/2-centre)/w-.26)):0;
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);paint();
  }
  function cue(detail){document.dispatchEvent(new CustomEvent('sprint-cue',{detail}))}
  function tick(now){
    if(!previous)previous=due=now;
    if(now>=due-1){
      const before=t%42;
      t+=min(120,now-previous)/1000;
      previous=now;due=max(now,due+1000/24);
      const s=t%42;
      paint();
      if(s<36&&t>=keysAt){cue('keys');keysAt=t+.36+.8*rnd(floor(t*8))}
      if(finish.some(v=>before<v&&s>=v))cue('submit');
      if(floor(s)!==floor(before)&&s>=26&&s<36)cue('tick');
      if(before<36&&s>=36)cue('done');
    }
    raf=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(raf);previous=due=0;
    if(!lost&&!document.hidden&&!motion.matches&&!document.body.classList.contains('arcade-still'))raf=requestAnimationFrame(tick);
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;sync()});
  canvas.addEventListener('webglcontextrestored',()=>{sphere.init();build();lost=false;resize();sync()});
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(document.querySelector('.feature-poster'));
  document.addEventListener('lobby-view',paint);
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  motion.addEventListener('change',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.body.classList.add('world-rendered');
  build();resize();sync();
  return !!sphere;
}

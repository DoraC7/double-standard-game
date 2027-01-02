// One continuous exhibition hall. Keep the architecture on a static atlas;
// only the visible work bays are repainted as the sprint advances.
import {marketSphere} from './lobby-taiwan.js?v=40';

export function startHackathon(canvas,motion,camera){
  const {sin,cos,PI,floor,abs,min,max}=Math;
  const cyan='#54fcff', pink='#ff5aa9', lime='#baff51', amber='#ffc463';
  const ink='#090c20', ice='#e7fcff';
  const colors=[cyan,pink,lime,amber];
  const zones=['HACKATHON','ROBOTICS','DATA LAB','DESIGN JAM'];
  const squads=['ORBIT','NOVA','PULSE','PIXEL','ECHO','ATLAS','FLUX','QUARK'];
  // Rotate the order, not the desk assignments, on each 42-second round.
  const slots=[10,35.25,17,32,23,6,28,14];
  const finish=slots.slice();
  let round=0,urgent=1;
  function standings(){
    const next=floor(t/42);
    if(next===round)return;
    round=next;urgent=(1+round*3)%8;
    for(let i=0;i<8;i++)finish[i]=slots[(i+8-(round*3)%8)%8];
  }
  // Some builds pass cleanly; don't report a patch for a failure that never happened.
  const incident=s=>[3,1,0,2,1,2,0][round%7]&(s<15?1:2);
  const failed=s=>incident(s)&&(s>=2&&s<4.5||s>=26&&s<29);
  const ratio=innerWidth>=950?2:1;
  function sheet(w,h){
    const el=document.createElement('canvas');el.width=w;el.height=h;return el;
  }
  const wall=sheet(2048*ratio,640*ratio);
  const strips=new Map();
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
    areas.length=0;
    const roof=sheet(1024,512);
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
  // Scan lamps below the truss. Use soft beams instead of flashing the page.
  function lights(s){
    const rush=s>=26&&s<36;
    for(let j=0;j<4;j++){
      const x=56+j*134,dx=87*sin(j*2.5+t*1.7+(rush?(s-26)*1.5:0));
      if(x+140<visibleLeft||x-140>visibleRight)continue;
      const tone=rush?(j%2?pink:amber):(j%2?cyan:'#b788ff');
      poly(tone+'30',x-3,181,x+3,181,x+dx+45,307,x+dx-45,307);
      line(tone+'70',1.5,x,181,x+dx,307);
      dot(x,181,6,2.7,ice);
    }
  }
  function board(q,s){
    const left=max(0,36-floor(s)),done=!left;
    const hue=done?lime:left<=10?pink:colors[q];
    lights(s);
    if(visibleRight>135&&visibleLeft<377){
      const last=finish.findIndex(v=>s>=v&&s<v+1.56);
      const alert=failed(s),fixed=incident(s)&&(s>=4.5&&s<6||s>=29&&s<31);
      const notice=alert?squads[urgent]+' / TEST FAILED':fixed?squads[urgent]+' / PATCH OK':
        last>=0?squads[last]+' / SENT':s>=33.6&&!done?squads[urgent]+' / UPLOAD':null;
      if(notice){
        const tone=alert?pink:fixed||last>=0?lime:amber;
        box(141,190,230,23,ink);box(146,192,5,19,tone);box(361,192,5,19,tone);
        label(notice,256,208,17,tone);
      }
      if(q===0){
        if(left>0&&left<=10){
          const time=(Math.ceil((36-s)*10)/10).toFixed(1).padStart(4,'0');
          label(time,256,261,56+3*(1-s%1),pink);
          for(const side of [-1,1])for(let j=0;j<3;j++){
            const x=256+side*(107-7*j-6*(s%1));
            line(j===floor(3*(s%1))?ice:pink,3,x,230,x-side*6,242,x,254);
          }
        }else label(done?'8 / 8':'00:'+String(left).padStart(2,'0'),256,259,52,hue);
        if(!done){
          for(let j=0;j<36;j++)box(151+5.87*j,284,4.3,2,j<left?hue:'#292d54');
          if(left>10){dot(171,241,3.8,3.8,cyan);dot(341,241,3.8,3.8,cyan)}
        }
        label(done?'SUBMISSIONS LOCKED':left<=10?'FINAL SECONDS':finish.filter(v=>s>=v).length+' / 8  SUBMITTED',256,278,11);
      }else{
        label(['','MOTION TRACK','LIVE SIGNAL','UI PROTOTYPE'][q],256,281,9);
        if(q===1){
          for(let i=0;i<5;i++){
            const x=172+42*i,y=241+16*sin(t*1.2+i*1.4);
            if(i<4)line(hue,2,x,y,x+42,241+16*sin(t*1.2+(i+1)*1.4));
            dot(x,y,4,4,ice);
          }
        }else if(q===2){
          for(let j=0;j<45;j++){
            const h=4+36*(.5+.5*sin(.33*j+2*t))*(.65+.35*sin(t*5+j));
            box(156+j*4.5,266-h,3,h,j%5?cyan:lime);
          }
        }else for(let j=0;j<3;j++){
          const x=191+j*65;
          const count=finish.filter(v=>s>=v).length;
          const active=!done&&j===count%3;
          box(x-24,217,48,52,done?lime:active?alert?pink:cyan:'#455894');
          box(x-22,219,44,48,'#0b1639');
          if(!j)dot(x,234,9,9,colors[j]);
          else if(j===1)for(let k=0;k<3;k++)box(x-14,226+k*7,28-4*k,4,colors[k]);
          else line(done?lime:amber,3,x-10,233,x-3,241,x+11,225);
          box(x-14,250,28,2,ice);box(x-11,258,22,4,'#455894');
          box(x-11,258,22*count/8,4,done?lime:colors[(j+1)%4]);
        }
      }
    }
    for(let i=0;i<8;i++){
      const w=min(1,.5+.5*s/finish[i]),x=i<4?73:430,y=234+(i%4)*11;
      if(visibleRight<x||visibleLeft>x+60)continue;
      if(i===urgent&&failed(s)){box(x,y-2,46,7,pink);continue}
      box(x,y,46*w,3,w===1?lime:colors[i%4]);
      if(w===1)label('✓',x+52,y+4,7,lime);
    }
    for(let j=0;j<8;j++){
      const x=j*64+32;
      if(x<visibleLeft-16||x>visibleRight+16)continue;
      dot(x,181,4,2.3,hue);
      if(sin(t*2-j)>.43){
        c.save();c.translate(x,181);
        stamp('lamp'+hue,-16,-16,32,32,()=>glow(0,0,15,hue+'85'));
        c.restore();
      }
    }
  }
  // Cache the expensive costume, hair, keycaps and lettering. Only the
  // articulated arms, head angle and live screen contents change each tick.
  const art=new Map();
  function stamp(key,x,y,w,h,draw){
    let part=art.get(key);
    const res=ratio===2?3:1.5;
    if(!part){
      part=sheet(w*res,h*res);
      const output=c;
      c=part.getContext('2d');
      c.setTransform(res,0,0,res,-x*res,-y*res);
      c.lineJoin=c.lineCap='round';
      draw();
      c=output;
      art.set(key,part);
    }
    c.drawImage(part,x,y,w,h);
  }
  // Local origin is the seat at desk height. Positive x points at the screen.
  function coder(x,y,k,id,dir,submitted){
    c.save();c.translate(x,y);c.scale(dir*k,k);
    const color=colors[id%4],shirt=['#16476b','#643870','#235869','#723654','#303456'][id%5];
    const skin=['#e9a47c','#bb705b','#905446','#ffd1a2'][id%4];
    const hair=['#131127','#342032','#171832','#512b39'][id%4];
    const phase=id*3.72+t*(1.7+rnd(id)*.85);
    const s=t%42,delay=.08+.32*rnd(id+17);
    const rise=v=>{v=min(1,max(0,v));return v*v*(3-2*v)};
    const windowAt=(v,d)=>rise(v/.32)-rise((v-d)/.46);
    // The error is shared, but teammates notice and react in succession.
    const timeToReact=(s<15?s-2:s-26)-delay;
    const stress=incident(s)&&id%8===urgent?windowAt(timeToReact,s<15?1.4:1.84):0;
    const worry=stress>.38;
    const response=(id+round)%5;
    const relief=windowAt(submitted-delay,.62);
    const cheer=response===0?relief:response===2?windowAt(s-36.4-delay*2,.7):0;
    const rest=rise(submitted/.49)*(1-rise((s-41.28)/.72));
    const point=response===3?stress*.86:0;
    const lean=.82*sin(phase*.6)-3*rest+2*stress-(response===1?1.7*relief:0);
    const typing=(1-rest)*(1-cheer);
    const beat=typing*sin(phase*6)*rise(1.5*sin(phase*.87)+.85);
    stamp('body'+id,-29,-42,73,98,()=>{
      // Chair shell and hoodie.
      box(-11,3,5,47,ink);box(-22,49,32,4,ink);
      // The desk fascia conceals the thighs, not the shins or shoes.
      for(const k of [-1,1]){
        const knee=22+k*4,ankle=knee-3+k*3;
        line(k<0?'#151932':'#2c3255',10,-6,9,knee,15,ankle,47);
        line('#11152a',7,ankle,49,ankle+9,49);
        line('#8191ad',1.4,ankle-2,52,ankle+11,52);
      }
      poly(ink,-27,-28,-9,-29,1,12,-20,14);
      line(color,1,-25,-24,-19,9,-10,11);
    });
    // Leave the chair on the floor; hinge the hoodie at the seat.
    c.save();c.transform(1,0,-lean/32,1,0,0);
    stamp('hoodie'+id,-26,-42,46,50,()=>{
      poly(shirt,-17,4,-15,-26,-6,-36,6,-32,14,4);
      poly('#151c3e',-17,4,-13,-24,-4,-18,2,4);
      line(color,1.6,-16,-17,-14,-28,-6,-34);
      if(id%3===0){
        poly(color,-17,-34,-5,-33,-1,-26,-12,-20,-21,-23);
        line('#c9efec99',1,-17,-30,-11,-25,-4,-28);
      }
      box(-4,-39,8,12,skin);
      line('#fbecd792',1,-7,-30,3,-18,7,-29);
      box(-1,-19,8,9,color);box(0,-16,6,2,ink);
      line('#ffffff48',1,-10,-6,-5,-10,3,-5);
    });
    c.restore();
    // Head, fringe and reflected light from the monitor.
    c.save();c.translate(lean+2,-43+sin(phase)*1.3);
    c.rotate(.13+.08*sin(phase*.8)-.23*point-.32*cheer+stress*.35-.19*rest);
    stamp('head'+id,-22,-20,44,40,()=>{
      if(id%5===0)dot(-8,-11,6,6,hair);
      if(id%3===1)dot(-11,3,7,13,hair,.38);
      dot(0,0,11,12,skin);
      poly(skin,8,-4,13,2,9,3,7,8);
      poly(hair,-11,4,-13,-6,-6,-14,3,-14,12,-10,13,-6,5,-7,0,1,-4,-1,-4,7);
      line(color,1.3,-12,-7,-6,-13,4,-13,11,-9);
      if(id%4===3){
        for(let j=-2;j<=2;j++)dot(j*4,-12+j*j*.72,4,4,hair);
      }else if(id%4===2){
        poly('#27385d',-12,-7,-10,-14,-3,-17,7,-16,12,-9,17,-7);
        line(color,1.5,-9,-9,10,-9,17,-7);
      }else if(id%4===0){
        line('#f2b06f',1.6,-11,-10,-5,-12);
      }
      line(ink,1.1,4,-3,8,-4);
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
    });
    if(worry||cheer>.25){
      line(ink,1.2,4,worry?-4:-2,9,worry?-2:-4);
      dot(8,6,2.3,worry?.85:2.3,'#6d2b42');
    }else line('#873f47',1.1,6,6,9,6);
    c.restore();
    // Two arms type out of phase; one hand occasionally leaves the keys.
    for(let j=0;j<2;j++){
      const raised=j&&response===1?stress:0;
      const hx=26+2*j+1.45*sin(phase*3+j*2)*typing-12*rest;
      const hy=-4-j*point*19+beat*(j?1.8:-1.8)*(1-point)-rest*2;
      const wx=hx+(13+lean-hx)*raised+((j?21:10)-hx)*cheer;
      const wy=hy+(-45-hy)*raised+((j?-46:-8)-hy)*cheer;
      // Reserve depth towards the keyboard; the projected elbow stays low.
      const sx=(j?-5:3)+.75*lean,sy=-24-2.5*(raised+cheer*j);
      const dx=wx-sx,dy=wy-sy,d2=dx*dx+dy*dy;
      const depth=min(256,max(0,44*44-d2));
      const bend=Math.sqrt(max(0,484-(d2+depth)*.25)/((d2+depth)*(dx*dx+depth)||1));
      const ex=wx-dx*.5-bend*dx*dy,ey=wy-dy*.5+bend*(dx*dx+depth);
      line(shirt,10,sx,sy,ex,ey);
      line('#ffffff23',1.7,sx,sy-2,ex,ey-2);
      line(skin,5,ex,ey,wx,wy);
      line(skin,6,ex,ey,ex+.39*(wx-ex),ey+.39*(wy-ey));
      line('#ffe5b86b',1,ex,ey-2,wx,wy-2);
      dot(wx,wy,4,2.8,skin);
      if(j)line(skin,2,wx+1,wy-1,wx+3+6*point,wy+1-point*4);
    }
    c.restore();
  }
  function display(x,y,k,id,submitted){
    c.save();c.translate(x,y);c.scale(k,k);
    const hue=colors[id%4];
    stamp('monitor'+hue,-28,-42,56,44,()=>{
      box(-2,-9,4,9,'#525a81');box(-12,-2,24,2,ink);
      box(-27,-41,54,34,ink);box(-25,-39,50,30,'#0b1a35');
      box(-25,-39,50,3,'#365582');
      for(let j=0;j<3;j++)dot(-22+j*3,-37.5,.8,.8,colors[j]);
      box(-27,-41,54,.95,hue);box(-26,-7,51,1,hue+'99');
    });
    if(id%8===urgent&&failed(t%42)){
      box(-25,-36,50,27,'#89173d');label('!',0,-15,21,ice);
    }else if(submitted>=0){
      line(lime,3,-7,-24,-2,-19,8,-30);box(-12,-14,24,1,lime);
    }else if(id%3===1){
      for(let i=0;i<12;i++){
        const h=3+17*(.5+.5*cos(i*.68+t*2.4));
        box(-21+i*3.6,-12-h,2,h,i%3?hue:pink);
      }
    }else{
      stamp('code'+id,-25,-36,50,24,()=>{
        for(let j=0;j<8;j++){
          const len=7+20*rnd(j+id*28),x=-22+(j%3)*3;
          box(x,-34+j*3,len,1.3,colors[(id+j)%4]);
          if(j%2)box(x+len+2,-34+j*3,7,1.3,'#c8dbff');
        }
      });
      box(-16,-13,5+16*(t*1.4%1),1.3,ice);
    }
    c.restore();
  }
  let visibleLeft,visibleRight;
  function desk(x,y,k,id,dir,s){
    if(x+82*k<visibleLeft||x-82*k>visibleRight)return;
    const hue=colors[id%4],submitted=s-finish[id%8];
    coder(x-50*k*dir,y,k,id,dir,submitted);
    display(x+8*k*dir,y,k,id,submitted);
    c.save();c.translate(x,y);c.scale(k,k);
    stamp('desk'+id,-60,-15,120,69,()=>{
      // Backlit keycaps, cup and the reflected edge of the tabletop.
      box(dir>0?-37:9,-2,28,2,'#8cbced');
      for(let j=0;j<9;j++)box((dir>0?-36:10)+j*3,-3,2,1.6,j%3?hue:ice);
      line('#8494c9',1,dir*9,3,dir*13,14,dir*24,19,dir*28,9);
      const mug=dir*40;
      box(mug-4,-13,8,13,'#e5d9c8');box(mug-5,-14,10,2,ink);box(mug-4,-8,8,4,hue);
      box(-59,0,118,4,'#434871');box(-59,0,118,1,hue);
      box(-57,4,114,18,ink);box(-57,22,5,31,ink);box(52,22,5,31,ink);
      for(let j=0;j<4;j++)box(-46+j*5,25,3,3,j===id%4?hue:'#465179');
      box(21,7,31,11,'#142141');
      box(-52,7,18,12,hue);label(String(id+1).padStart(2,'0'),-43,16,9,ink);
      label(squads[id%8],-29,16,8,ice,'left');
    });
    for(let j=0;j<5;j++)box(29+j*4,10,2,5,sin(j+t*4+id)>0?hue:'#253254');
    c.restore();
  }
  // Standing teammates lean over a console and point at a design together.
  // The middle row has two desks per squad. Keep the badge, owner's
  // monitor, review and submission on the same squad in every bay.
  const seats=[0,8,9,1];
  const bench=(q,j)=>24+2*q+seats[j];
  function reviewer(x,y,dir,owner){
    const id=owner%8;
    const p=t*(1.29+rnd(id))+id*3.79;
    const s=t%42;
    const ease=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};
    const point=at=>ease((s-at)/.46)-ease((s-at-1.18)/.69);
    // Point out a failed test to its owner, or review a teammate's work
    // just before submission. Do not keep pointing at a finished screen.
    const issue=id===urgent&&incident(s)?point(s<15?2.35:26.42):0;
    const review=(round+id)%3===1?0:point(finish[id]-2.32-.48*rnd(id+round));
    const lift=max(issue,review);
    const ack=point(finish[id]+.15);
    const nod=.42*sin(p)+1.2*lift+ack*sin(7*(s-finish[id]));
    const hue=colors[id%4],skin=id%2?'#b96d54':'#efac7e';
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
    const sx=-6+nod+7*lift,sy=-34-2*lift,wx=15+19*lift,wy=8-13*lift;
    const dx=wx-sx,dy=wy-sy,bend=Math.sqrt(max(0,25**2/(dx*dx+dy*dy)-.25));
    const ex=sx+dx/2-dy*bend,ey=sy+dy/2+dx*bend;
    line('#344374',11,sx,sy,ex,ey);
    line(skin,5,ex,ey,wx,wy);
    line('#344374',9,ex,ey,ex+.4*(wx-ex),ey+.4*(wy-ey));
    dot(wx,wy,3.6,2.9,skin,-.35*lift);
    line(skin,2,wx-1,wy-1,wx+2+5*lift,wy+3-5*lift);
    c.restore();
  }
  // One continuous route through the four aisles, also across the 0° seam.
  // Pause in an aisle, on a complete double-support step. Integrate
  // velocity ramps instead of freezing a walking pose halfway through.
  const steps=16,stepLength=512/steps;
  let tour=0;
  const visits=[4,2,8,3,1,6,2,7,3,5,2,4].map((wait,i)=>{
    const start=tour,travel=[5.4,4.9,6.1,5.2,5.7][i%5];
    tour+=travel+wait;
    return {start,travel};
  });
  function courier(q){
    const age=(t+2.55)%tour,n=visits.findLastIndex(v=>age>=v.start);
    const {start,travel}=visits[n],dt=age-start;
    const ramp=.65,remaining=max(0,travel-dt);
    const progress=dt<ramp?dt*dt/(2*ramp):
      remaining<ramp?travel-ramp-remaining*remaining/(2*ramp):dt-ramp/2;
    const distance=512*(n+progress/(travel-ramp))-256;
    const read=min(1,max(0,(dt-travel)*3),max(0,((visits[n+1]?.start??tour)-age)*3));
    const x=(distance+2304-512*q)%2048-256;
    if(x+48<visibleLeft||x-48>visibleRight)return;
    const stride=steps*progress/(travel-ramp);
    const step=Math.round(stride);
    const u=step===0?2*stride:step===steps?1+2*(stride-steps):stride-step+.5;
    // Shorten the first and last step. Both shoes meet at a stop, while
    // the supporting foot remains stationary even during acceleration.
    const mark=i=>max(0,min(steps,i));
    c.save();c.translate(x,442);
    dot(0,0,28,4,'#04071a88');
    const bounce=2.3*sin(PI*u)**2;
    for(const side of [-1,1]){
      const swing=(step%2===0)===(side>0);
      const position=swing?mark(step-1)+(mark(step+1)-mark(step-1))*u*u*(3-2*u):mark(step);
      const foot=(position-stride)*stepLength+side*3-2;
      const lift=swing?10*sin(PI*u)**2:0;
      const hip=side*3-2,dx=foot-hip,dy=36+bounce-lift;
      const bend=.7*Math.sqrt(max(0,23**2/(dx*dx+dy*dy)-.25));
      line(side>0?'#293864':'#131837',9,hip,-40-bounce,
        hip+dx/2+dy*bend,-40-bounce+dy/2-dx*bend,foot,-4-lift);
      line(ice,4,foot-2,-3-lift,foot+7,-3-lift);
    }
    c.translate(0,-bounce);
    poly('#12233e',-19,-46,-13,-78,1,-72,-5,-41);
    line(amber,2,-17,-57,-15,-69);
    poly('#ce4e25',-14,-40,-4,-79,13,-74,8,-39);
    line(amber,3,-9,-57,8,-54);
    c.save();c.translate(2,-75);c.rotate(read*.32);c.translate(-2,75);
    dot(8,-84,10,12,'#efaa78');
    poly(ink,-4,-82,-4,-94,8,-100,20,-94,21,-90,9,-91,2,-80);
    line(amber,2,-3,-94,7,-99,17,-95);
    dot(14,-85,1.4,1.8,ink);line(ink,1,11,-88,16,-87);
    line('#773332',1.4,12,-80,16,-80);
    dot(4,-84,3,3,ink);line(cyan,1,3,-84,3,-77,7,-74);
    c.restore();
    line('#fff1c9',1.2,-4,-77,5,-66,11,-75);
    box(0,-68,8,7,ice);box(2,-66,4,2,ink);
    c.save();c.translate(-3*read,-6*read);
    line('#ff8448',9,-3+3*read,-69+6*read,-4,-52+3*read,16,-57);
    poly(ink,11,-66,36,-72,31,-55,9,-51);
    line(cyan,2,12,-65,35,-71,31,-56);
    // The floor lead checks the same live build state as the wall.
    const sec=t%42,alert=failed(sec),sent=finish.filter(at=>sec>=at).length;
    for(let j=0;j<8;j++){
      const x=14+2.2*j,y=-63-.5*j;
      line(alert?pink:j<sent?lime:'#476180',1.3,x,y,x-1,y+5);
    }
    dot(14,-55,4,3,'#ffce95');
    c.restore();
    c.restore();
  }
  function uploadTrails(q,s){
    for(const id of [q*6,q*6+1,q*6+2,q*6+3,q*6+4,q*6+5,40+q*2,41+q*2]){
      const phase=1+(s-finish[id%8])/1.45;
      if(phase<0||phase>1)continue;
      const from=id>=40?(id%2?365:147):45+84*(id%6);
      const to=from<256?143:369;
      if(max(from,to)+25<visibleLeft||min(from,to)-25>visibleRight)continue;
      for(let i=0;i<9;i++){
        const f=max(0,phase-.018*i),r=(9-i)*.55;
        const px=from+(to-from)*f+18*sin(f*PI)*(from<256?-1:1);
        const py=277+(id>=40?140:48)*(1-f);
        dot(px,py,r,r,i===0?ice:colors[id%4]);
      }
    }
  }
  function drawBay(q){
    // The phone view often clips just 30 pixels of an adjacent zone.
    // Reuse power-of-two strips rather than uploading two almost hidden bays.
    const width=visibleRight-visibleLeft;
    const size=width<=64?64:width<=128?128:width<=256?256:512;
    const start=min(512-size,floor(visibleLeft));
    if(!strips.has(size))strips.set(size,sheet(size*ratio,344*ratio));
    const bay=strips.get(size),offset=(q*512+start)*ratio;
    c=bay.getContext('2d');c.setTransform(1,0,0,1,0,0);
    c.drawImage(wall,offset,168*ratio,bay.width,bay.height,0,0,bay.width,bay.height);
    c.setTransform(ratio,0,0,ratio,-start*ratio,-168*ratio);
    c.lineJoin=c.lineCap='round';
    const s=t%42;
    board(q,s);
    for(let j=0;j<6;j++)desk(45+84*j,345+(j%2)*4,.59,q*6+j,j%2?-1:1,s);
    // Point across the outer monitors. The inner desks still hide the
    // standing teammates' lower legs at the aisle edge.
    const station=j=>desk(66+126*j,389+(j%2)*4,.88,bench(q,j),j%2?-1:1,s);
    station(0);station(3);
    if(visibleLeft<159&&visibleRight>83)reviewer(135,367,-1,bench(q,0));
    if(visibleLeft<427&&visibleRight>351)reviewer(375,371,1,bench(q,3));
    station(1);station(2);
    courier(q);
    // Leave a centre aisle between the two nearest work pods.
    desk(136,446,1.32,40+q*2,1,s);
    desk(376,446,1.32,41+q*2,-1,s);
    uploadTrails(q,s);
    if(s>=36){
      for(let j=0;j<58;j++){
        const u=(s-36-rnd(j)*1.65)/(3.2+.95*rnd(j+32));
        if(u<=0||u>=1)continue;
        const x=24+460*rnd(j+63)+12*sin(t*3+j);
        const y=186+266*u;
        c.save();c.globalAlpha=min(1,12*u,6*(1-u));
        c.translate(x,y);c.rotate(j+u*8);
        box(-1.4,-3,2.8,6,colors[j%4]);c.restore();
      }
    }
    if(sphere)sphere.update(bay,offset,168*ratio);
    else fallback.getContext('2d').drawImage(bay,offset,168*ratio);
  }
  const areas=[],band=[168,512];
  function paint(animated=false){
    standings();
    const [a,b,z]=view();
    const x=256+a*512;
    // A very wide view may see both ends of the same 512px bay.
    const radius=sphere?sphere.halfSpan(canvas.width,canvas.height,b,z,...band):1024;
    const half=radius>=768?Infinity:radius;
    for(let q=0;q<4;q++){
      const delta=x-q*512-256;
      const centre=256+delta-2048*Math.round(delta/2048);
      visibleLeft=max(0,centre-half);visibleRight=min(512,centre+half);
      if(visibleLeft>=visibleRight)continue;
      const prev=areas[q];
      if(prev&&prev.t===t&&prev.left<=visibleLeft&&prev.right>=visibleRight)continue;
      visibleLeft=max(0,visibleLeft-6);visibleRight=min(512,visibleRight+6);
      drawBay(q);
      areas[q]={t,left:visibleLeft,right:visibleRight};
    }
    if(sphere)sphere.draw(animated===true,band);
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
    const d=min(devicePixelRatio,w<950?1.1:1.35,Math.sqrt(1800000/(w*h)));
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
      previous=now;due=max(now,due+1000/30);
      const s=t%42;
      dirty=false;paint(true);
      if(s<35.25&&t>=keysAt){cue('keys');keysAt=t+.36+.8*rnd(floor(t*8))}
      if(finish.some(v=>before<v&&s>=v))cue('submit');
      if(floor(s)!==floor(before)&&s>=26&&s<36)cue('tick');
      if(before<36&&s>=36)cue('done');
    }
    if(dirty){dirty=false;paint()}
    raf=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(raf);raf=previous=due=0;
    if(dirty&&!lost){dirty=false;paint()}
    if(!lost&&!document.hidden&&!motion.matches&&!document.body.classList.contains('arcade-still'))raf=requestAnimationFrame(tick);
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();lost=true;sync()});
  canvas.addEventListener('webglcontextrestored',()=>{sphere.init();build();lost=false;resize();sync()});
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(document.querySelector('.feature-poster'));
  // A drag and a timer tick may arrive in the same animation frame.
  let dirty=false;
  document.addEventListener('lobby-view',()=>{
    if(raf)dirty=true;
    else if(!lost)paint();
  });
  document.addEventListener('visibilitychange',sync);
  window.addEventListener('pageshow',sync);
  motion.addEventListener('change',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.body.classList.add('world-rendered');
  build();resize();sync();
  return !!sphere;
}

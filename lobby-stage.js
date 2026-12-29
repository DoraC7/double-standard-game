// Four adjoining 640-unit views. Paint architecture once; during playback
// copy the visible slice and draw only nearby actors. No extra render loop on drag.
export function startStage(canvas,motion,poster,camera,scene){
  const front=canvas.getContext('2d',{alpha:false});
  const map=document.createElement('canvas');
  const d=innerWidth<900?1:1.5;
  map.width=2560*d;map.height=680*d;
  let c=map.getContext('2d',{alpha:false});
  let seed=811;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  function box(f,x,y,w,h,r=0){
    c.fillStyle=f;
    if(!r)c.fillRect(x,y,w,h);
    else {c.beginPath();c.roundRect(x,y,w,h,r);c.fill()}
  }
  function oval(f,x,y,w,h=w,a=0){
    c.beginPath();c.ellipse(x,y,w,h,a,0,Math.PI*2);c.fillStyle=f;c.fill();
  }
  function path(f,points,width=0){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let i=2;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
    if(width){c.lineWidth=width;c.strokeStyle=f;c.lineJoin=c.lineCap='round';c.stroke()}
    else {c.fillStyle=f;c.fill()}
  }
  function grad(y,h,...colors){
    const g=c.createLinearGradient(0,y,0,y+h);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function glow(f,x,y,r){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,f);g.addColorStop(1,f.slice(0,7)+'00');box(g,x-r,y-r,r*2,r*2);
  }
  function text(f,str,x,y,size,max=600,align='center'){
    c.font='bold '+size+'px sans-serif';c.textAlign=align;
    c.textBaseline='middle';c.fillStyle=f;c.fillText(str,x,y,max);
  }
  function at(x,y,s,fn,flip=false){
    c.save();c.translate(x,y);c.scale(flip?-s:s,s);fn();c.restore();
  }
  // Two rigid segments. The elbow stays on the same side throughout a handoff.
  function reach(x,y,hx,hy,len,sleeve,skin,bend){
    const dx=hx-x,dy=hy-y,d=Math.max(.001,Math.hypot(dx,dy));
    const offset=bend*Math.sqrt(Math.max(0,len*len-d*d/4))/d;
    const ex=x+dx*.5-dy*offset,ey=y+dy*.5+dx*offset;
    path(sleeve,[x,y,ex,ey],12);
    path(skin,[ex,ey,hx,hy],9);oval(skin,hx,hy,5.6);
  }
  // A bent arm reaching out of the screen plane. Reserve some depth
  // between wrist and shoulder so the elbow never flips across the face.
  function forward(x,y,hx,hy,len,sleeve,skin){
    const dx=hx-x,dy=hy-y,d2=dx*dx+dy*dy;
    const z2=Math.min(len*len*.78,Math.max(0,4*len*len-d2));
    const r=Math.sqrt(Math.max(0,len*len-(d2+z2)*.25));
    const d=Math.sqrt((d2+z2)*(dx*dx+z2))||1;
    const ex=(x+hx)*.5-r*dx*dy/d,ey=(y+hy)*.5+r*(dx*dx+z2)/d;
    path(sleeve,[x,y,ex,ey],12);
    path(skin,[ex,ey,hx,hy],8.5);oval(skin,hx,hy,5.3);
  }
  // Grip coordinates stay on the item. Draw only the curled fingers over it.
  function fingers(x,y,angle,skin,side=1){
    at(x,y,1,()=>{
      c.rotate(angle);
      c.scale(side,1);
      oval('#6a322967',0,.6,5.7,5.3);
      for(let i=0;i<3;i++){
        const v=i*2.7-2;
        path(skin,[-4+i*.5,v,1.5-i*.45,v-.45],2.45);
      }
      path(skin,[4,1,3,-3,-1,-4],3.8);
      path('#fff4d382',[3,-3,.1,-3.8],1.05);
    });
  }
  const portraits=new Map(),jackets=new Map();
  function costume(key,w,h,x,y,paint){
    if(!jackets.has(key))jackets.set(key,layer(w,h,()=>{
      c.translate(-x,-y);paint();
    },2));
    jackets.get(key)(x,y);
  }
  function face(id,skin,hair,chef,t,pose,clap,pulse,x){
    const style=id%4,turn=pose.turn??0,rotating=pose.turn!==undefined;
    const key=style+':'+!!chef+':'+rotating;
    if(rotating){
      const bun=-18+36*turn;
      oval(hair,bun,-16-7*Math.sin(Math.PI*turn),9,11);
    }
    if(!portraits.has(key))portraits.set(key,layer(60,68,()=>{
      c.translate(30,42);
      if(style===0&&!chef&&!rotating){
        oval(hair,-18,-16,9,11);box('#ffa557',-19,-19,5,9,2);
      }
      oval(hair,-1,-4,19.2,20);
      oval(skin,1,0,17,20);oval(skin,-15,2,4,5);
      if(rotating)oval(skin,16,2,4,5);
      oval('#a7464252',-15,2,2,2.7);
      path('#96343030',[-16,-8,-10,9,3,19,-10,16,-16,6]);
      for(const k of [-1,1])oval('#e3464535',4+8*k,5,3.7,2.1);
      if(!rotating)path('#8a392d88',[5,2,7,5,5,5.6],1.1);
      if(style===2){
        for(let j=0;j<7;j++)oval(hair,j*4.8-15,-12-Math.sin(j*.5)*6,6,6+(j%2));
      }else{
        oval(hair,-2,-14,19,11);
        if(style===1)path(hair,[-17,-12,-11,1,-5,-6,0,-3,7,-10,18,-5,13,-18]);
        else path(hair,[-17,-12,-10,0,3,-12,16,-5,15,-14]);
        path('#fff1c829',[-13,-15,-7,-19,0,-20],2);
      }
      oval(hair,-13,-5,5,10);
      for(let j=0;j<4;j++){
        const x=j*5-12;
        path('#ffe0c32e',[x-3,-13,x,-18-j%2,x+5,-20+j%3],1.3);
      }
      path('#92412444',[-8,11,-2,16,6,17,12,14],1.4);
      if(style===0||style===3)oval('#ffe38f',-15,7,1.7,2);
      if(chef){
        box('#ddd9cf',-19,-36,38,26,5);box('#fff5de',-18,-29,36,16,4);
        for(let i=-1;i<=1;i++)oval('#fffaf1',i*13,-33,11,8);
        for(const x of [-10,0,10])path('#d6d0c8',[x,-26,x,-18],1.2);
      }
    },2));
    portraits.get(key)(-30,-42);
    if(rotating){
      c.translate(-8*turn,0);
      path('#8a392d88',[5,2,7-6*turn,5,5,5.6],1.1);
    }
    const sing=pose==='mic'||pose.singing;
    const phase=(t+.013*x+id*.72)%(3.37+.24*id);
    const open=Math.min(1,Math.abs(phase-.105)*10)*(1-(pose.squint||0));
    const gaze=(pose.look??(chef?.55:Math.sin(t*.89+id)*.35))*(1-2*turn);
    const down=pose.down??(chef?1.55:0);
    for(const k of [-1,1]){
      const ex=4+k*7;
      path(hair,[ex-3,-5+(sing?k:0),ex,-6-(clap?2:0),ex+2.5,-5],1.4);
      oval('#332337',ex+gaze*1.65,down,2,.46+open*2.3);
      if(open>.6)oval('#fff5df',ex+gaze*1.65+.5,down-.95,.7,.7);
    }
    if(sing){
      const vowel=1.5+2.7*pulse+Math.sin(8*t)*.8;
      oval('#652334',6,10,4+Math.sin(t*4),vowel);
      oval('#ff9388',6,10+vowel*.6,2.35,vowel*.31);
    }else if(clap)oval('#783338',5,10,4,3);
    else path('#913e3e',[1,9,6,11,10,8],1.6);
  }
  // Coordinates are relative to the soles; arms can reach a prop or a counter.
  let visibleLeft,visibleRight;
  function person(x,y,s,shirt,id,t,pose='',flip=false){
    if(c===front&&(x+82*s<visibleLeft||x-82*s>visibleRight))return;
    at(x,y,s,()=>{
      const skin=['#edaa7d','#ffca92','#bd734d','#f9bc93'][id%4],hair=['#291b31','#191a26','#553039'][id%3];
      const beat=Math.sin(t*3.3+id),sing=pose==='mic',chef=pose==='chef'||pose.chef,sit=pose==='sit'||pose==='clap'||pose.seated;
      const h=sit?27:0, clap=pose==='clap';
      const lift=clap?Math.min(1,Math.max(0,Math.min(t%16-13.75,15.75-t%16)*4)):0;
      const applause=lift*lift*(3-2*lift);
      const pulse=.5+.5*Math.cos(4*Math.PI*t);
      if(pose.walk!==undefined){
        // One stride per 56 local units; a planted shoe stays still.
        oval('#110f245e',0,0,32,5);
        for(const k of [-1,1]){
          const phase=(pose.walk/56+(k<0?.5:0)+.25)%1;
          const flight=pose.pace*Math.max(0,Math.sin(2*Math.PI*(phase-.5)));
          const foot=k*10+pose.pace*pose.direction*(phase<.5?14-56*phase:14*Math.cos(2*Math.PI*(phase-1)));
          path('#242337',[k*8,-62,foot*.52+flight*8,-31-flight*5,foot,-5-8*flight],14);
          path('#fff0dd',[foot-5,-4-8*flight,foot+7,-4-8*flight],7);
        }
      }else costume(sit?'seated':'standing',72,82,-36,-74,()=>{
        oval('#110f245e',0,0,32,5);
        for(const k of [-1,1]){
          const foot=k*(sit?23:13);
          path('#242337',[k*9,-64+h,foot,-32,foot,-5],15);
          path('#fff0dd',[foot-4,-4,foot+8,-4],7);
        }
        for(const side of [-1,1]){
          const x=side*(sit?23:13);
          path('#8a94aa',[x-4,-2,x+8,-2],1.3);
        }
      });
      at(0,h+beat*1.5+(sing?pulse*3:applause*pulse*3),1,()=>{
        costume(shirt+':'+id+':'+chef+':'+!!pose.clerk,52,110,-26,-154,()=>{
          if(id%4===0)box(hair,-22,-150,41,62,18);
          box(shirt,-21,-109,43,57,12);
          path('#ffffff40',[-17,-96,-15,-103,-7,-106],2.6);
          path('#14133139',[-21,-99,-9,-66,21,-61,21,-53,-21,-53]);
          path('#2d143133',[18,-86,9,-74,14,-69,-2,-64,19,-67]);
          path('#fff6e342',[-18,-60,14,-56],1.6);
          path('#f8ffef50',[-18,-101,-19,-85,-17,-75],1.6);
          path('#250e3436',[-11,-80,-1,-74,10,-75,-7,-72]);
          path('#3a18452e',[19,-97,12,-85,18,-64,21,-67]);
          path('#f9e8d442',[-10,-69,-3,-66,8,-67],1.4);
          if(!chef&&!pose.clerk&&id===1){
            box('#24193333',5,-88,11,11,2);path('#fff7db9a',[5,-87,16,-87],1);
            box('#ffe4c2',11,-86,3,3);
          }
          box(skin,-7,-119,15,15,5);
          path('#ffffff9c',[-12,-107,0,-99,11,-107],2);
          if(chef){
            box('#324357',-15,-91,30,37,3);path('#324357',[-13,-106,-10,-91,10,-91,13,-106],3);
            path('#b64636',[-10,-108,11,-108,3,-101,7,-92,0,-94,-1,-102]);
            for(const k of [-9,9])oval('#f8c578',k,-87,1.7);
          }else if(pose.clerk){
            path('#fbf3d5',[-17,-105,-5,-94,0,-100,5,-94,17,-105],3);
            box('#fcf5dc',-16,-91,14,8,1);box('#ed773b',-15,-90,12,2);box('#23555c',-15,-86,7,1);
          }else if(id%2){
            path('#281e3c77',[0,-99,0,-55],1.8);
            path('#ffeac999',[2,-99,2,-55],1);
            box('#30244252',7,-92,10,12,2);box('#f1d6a0',7,-92,10,2);
          }else{
            path('#ffe69c',[-10,-103,1,-90,10,-103],1.2);
            oval('#ffe398',1,-89,2.5);
          }
        });
        at(beat*2+2*(pose.look||0),-129+3*(pose.nod||0),1,()=>{
          c.rotate(beat*.045+(pose.down||0)*.044+.12*(pose.nod||0));
          if(pose.turn)c.translate(-6*pose.turn,0);
          face(id,skin,hair,chef,t,pose,clap,pulse,x);
        });
        for(const k of [-1,1]){
          if(pose.free===k||pose.free==='both')continue;
          if(chef&&k===1)continue; // The buffet draws the serving arm over the counter.
          let a=k*25,b=-63+beat*4;
          if(k===1&&pose.point!==undefined){
            const f=pose.point;
            const wx=25+30*f,wy=-63+beat*3-36*f;
            forward(16,-100,wx,wy,22,shirt,skin);
            path(skin,[wx,wy,wx+10*f,wy+7-11*f],3.1);
            continue;
          }
          if(k===1&&pose.signal!==undefined){
            const f=pose.signal, angle=.18+f*(2.28+.24*Math.sin(t*5));
            const wx=16+39*Math.sin(angle),wy=-100+39*Math.cos(angle);
            reach(16,-100,wx,wy,21,shirt,skin,1);
            at(wx,wy,1,()=>{
              c.rotate(-angle+.25*f*Math.sin(t*5-.5));
              for(let j=-1;j<=1;j++)path(skin,[j*2.7,2,j*(3+f),9-Math.abs(j)],2.8);
              path(skin,[3,0,7,4],3);
            });
            continue;
          }
          if(sit){
            // Palms face each other, edge-on at contact. Keep the same
            // thumb and fingers as the wrists turn back towards the lap.
            const meet=applause*pulse;
            a+=(k*(3.5+(1-pulse)*21)-a)*applause;
            b+=(-87-4*pulse-b)*applause;
            const elbowX=k*(27-5*meet),elbowY=-80-4*meet;
            path(shirt,[k*16,-100,elbowX,elbowY],13);
            path(skin,[elbowX,elbowY,a,b],8);
            at(a,b,1,()=>{
              // Project the fingers towards the viewer halfway up instead
              // of rotating a flat hand through the outside of the wrist.
              const curl=Math.cos((1-applause)*Math.PI);
              c.rotate(k*(.17*(applause-meet)-.12*(1-applause)));
              const width=5.1-1.6*applause;
              oval(skin,0,0,width,6);
              for(let j=-1;j<=1;j++){
                const dx=j*(width-1.4);
                const end=(-10+Math.abs(j)*1.4)*curl;
                path(skin,[dx,0,dx,end],2.7);
                if(j<1)path('#893c344d',[dx+1.15,-4*curl,dx+1.15,-8*curl],.7);
              }
              path(skin,[k*2,1,k*(5.5-meet),-4*curl],3.5);
              path('#88413282',[k*1.7,1,k*3.1,-2*curl],1);
              path('#a455454d',[-k*(width-.4),1,-k*(width-.6),-4],.8);
            });
            continue;
          }
          else if(k===1&&sing){a=10+beat*2;b=-98+beat*2}
          else if(k===1&&pose==='bell'){a=41+13*Math.sin(Math.PI*4*t);b=-126-14*pulse}
          else if(k===1&&(pose==='wave'||pose==='cheer')){a=42+beat*10;b=-138+beat*6}
          else if(k===-1&&sing){a=-41;b=-105+beat*16}
          const elbow=b<-120?-109:-79;
          path(skin,[k*27,elbow,a,b],10);
          path(shirt,[k*16,-100,k*29,elbow],14);
          oval(skin,a,b,5.5,6);
          oval(skin,a-k*4,b-2,2.6,3.6);
          if(k===1&&(pose==='wave'||pose==='cheer')){
            at(a,b,1,()=>{
              c.rotate((a-41)*.052);
              for(let j=-1;j<=1;j++)path(skin,[3*j,-2,4*j,-10+Math.abs(j)*2],2.7);
              path(skin,[-3,-1,-8,-4],3);
            });
          }
          if(k===1&&sing){
            path('#302d52',[a+3,b+13,a-4,b-13],7);oval('#b5d9ed',a-4,b-13,7);
            path('#ff478d',[a-6,b-5,a+1,b-7],2);
          }
          if(k===1&&pose==='bell'){
            c.beginPath();c.arc(a,b-14,15,0,6.29);c.strokeStyle='#ffe15b';c.lineWidth=5;c.stroke();
            fingers(a,b,1.57,skin);
            for(let j=0;j<6;j++)oval('#fff4df',a+15*Math.sin(j*1.047),b-14+15*Math.cos(j*1.047),3);
          }
        }
      });
    },flip);
  }
  // Small transparent foreground layers can occlude moving actors.
  function layer(w,h,paint,resolution=d){
    const dest=c,tile=document.createElement('canvas');
    tile.width=w*resolution;tile.height=h*resolution;
    c=tile.getContext('2d');c.scale(resolution,resolution);paint();c=dest;
    return (x,y)=>c.drawImage(tile,x,y,w,h);
  }
  const art={box,oval,path,glow,text,grad,at,rand,person,reach,forward,fingers,layer,ctx:()=>c};
  c.scale(d,d);
  for(let i=0;i<4;i++)at(i*640,0,1,()=>scene.back(art,i));
  c=front;
  document.body.style.setProperty('--world-accent',scene.accent);
  document.body.classList.add('world-rendered');
  let w,h,cx,cy,scale,raf=0,last=0,due=0,time=0,dirty=false;
  function draw(){
    const [yaw,pitch,z]=camera(),k=scale*z,x=320+yaw*640;
    const y=cy-300*k+pitch*295*k;
    c.setTransform(1,0,0,1,0,0);
    box(scene.sky,0,0,w,h);box(scene.floor,0,Math.max(0,y+665*k),w,h);
    const start=Math.floor((x-cx/k)/640),end=Math.floor((x+(w-cx)/k)/640);
    c.setTransform(k,0,0,k,cx-x*k,y);
    // A single blit across adjacent panels avoids hairline cracks.
    for(let j=Math.floor(start/4);j<=Math.floor(end/4);j++){
      const left=Math.round(cx+(j*2560-x)*k),right=Math.round(cx+((j+1)*2560-x)*k);
      c.save();c.setTransform(1,0,0,1,0,0);
      c.drawImage(map,left,y,right-left,680*k);c.restore();
    }
    for(let i=start-1;i<=end+1;i++){
      if(i*640>x+(w-cx)/k+scene.pad||(i+1)*640<x-cx/k-scene.pad)continue;
      at(i*640,0,1,()=>{
        c.beginPath();c.rect(0,0,640,680);c.clip();
        visibleLeft=x-cx/k-i*640;
        visibleRight=x+(w-cx)/k-i*640;
        scene.live(art,(i%4+4)%4,time,visibleLeft,visibleRight);
      });
    }
    dirty=false;
  }
  function resize(){
    const r=poster.getBoundingClientRect(),ratio=Math.min(devicePixelRatio,innerWidth<900?1.3:1.5,Math.sqrt(1800000/(innerWidth*innerHeight)));
    w=Math.round(innerWidth*ratio);h=Math.round(innerHeight*ratio);
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    cx=(r.left+r.width*.5)*ratio;cy=(r.top+scrollY+r.height*.46)*ratio;
    scale=Math.max(w/1750,Math.min(r.width/545,r.height/338)*ratio);
    draw();
  }
  function tick(now){
    if(!last)last=now;
    if(now>=due-1){
      const prev=time;
      time+=Math.min(120,now-last)/1000;last=now;due=Math.max(now,due+1000/30);
      draw();
      for(const [period,when,name,sourceX] of scene.cues){
        if(Math.floor((time-when)/period)===Math.floor((prev-when)/period))continue;
        if(sourceX!==undefined){
          const [yaw,,zoom]=camera();
          const delta=sourceX-(320+yaw*640);
          const px=cx+(delta-2560*Math.round(delta/2560))*scale*zoom;
          if(px<0||px>w)continue;
        }
        document.dispatchEvent(new CustomEvent('stage-cue',{detail:{name,time,source:scene.source?.(name,time)}}));
      }
    }else if(dirty)draw();
    raf=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(raf);raf=last=due=0;
    if(dirty)draw();
    if(!motion.matches&&!document.hidden&&!document.body.classList.contains('arcade-still'))raf=requestAnimationFrame(tick);
  }
  document.addEventListener('lobby-view',()=>{if(raf)dirty=true;else draw()});
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  window.addEventListener('resize',resize);
  new ResizeObserver(resize).observe(poster);
  resize();sync();
}

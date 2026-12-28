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
  // Coordinates are relative to the soles; arms can reach a prop or a counter.
  function person(x,y,s,shirt,id,t,pose='',flip=false){
    at(x,y,s,()=>{
      const skin=['#edaa7d','#ffca92','#bd734d','#f9bc93'][id%4],hair=['#291b31','#191a26','#553039'][id%3];
      const beat=Math.sin(t*3.3+id),sing=pose==='mic',chef=pose==='chef',sit=pose==='sit'||pose==='clap';
      const h=sit?27:0, clap=pose==='clap';
      const pulse=.5+.5*Math.cos(4*Math.PI*t);
      oval('#110f245e',0,0,32,5);
      for(const k of [-1,1]){
        const foot=k*(sit?23:13);
        path('#242337',[k*9,-64+h,foot,-32,foot,-5],15);
        path('#fff0dd',[foot-4,-4,foot+8,-4],7);
      }
      at(0,h+beat*1.5+(sing||clap?pulse*3:0),1,()=>{
        if(id%3===0)box(hair,-22,-150,41,62,18);
        box(shirt,-21,-109,43,57,12);
        path('#ffffff36',[-19,-99,-14,-106,13,-106,5,-102,-13,-100,-17,-87]);
        path('#14133139',[-21,-99,-9,-66,21,-61,21,-53,-21,-53]);
        path('#ffffff44',[-14,-104,0,-96,13,-105],2);
        if(chef){box('#324357',-15,-91,30,37,3);path('#324357',[-13,-106,-10,-91,10,-91,13,-106],3)}
        box(skin,-7,-119,15,15,5);
        at(beat*2,-129,1,()=>{
          c.rotate(beat*.09);
          oval(skin,1,0,17,20);oval(skin,-15,2,4,5);
          path('#a14a3c29',[-16,-9,-10,9,3,19,-10,16,-16,6]);
          oval(hair,-2,-13,19,12);oval(hair,-13,-4,6,11);
          path(hair,[-16,-9,-12,0,3,-12,15,-5,15,-14]);
          if(chef){
            box('#fff5de',-19,-37,38,26,6);
            for(let i=-1;i<=1;i++)oval('#fffaf1',i*13,-35,11);
          }
          for(const k of [-1,1])oval('#2b2333',4+7*k,0,1.7,2.3);
          if(sing||pose.singing)oval('#852d3e',6,10,4,1+4*pulse);
          else if(clap)oval('#783338',5,10,4,3);
          else path('#913e3e',[1,9,6,11,10,8],1.6);
        });
        for(const k of [-1,1]){
          if(pose.free===k)continue;
          if(chef&&k===1)continue; // The buffet draws the serving arm over the counter.
          let a=k*25,b=-63+beat*4;
          if(clap){a=k*(5+(1-pulse)*21);b=-93-3*pulse}
          else if(k===1&&sing){a=10+beat*2;b=-98+beat*2}
          else if(k===1&&pose==='bell'){a=41+13*Math.sin(Math.PI*4*t);b=-126-14*pulse}
          else if(k===1&&(pose==='wave'||pose==='cheer')){a=42+beat*10;b=-138+beat*6}
          else if(k===1&&pose==='point'){a=61;b=-99+beat*3}
          else if(k===-1&&sing){a=-41;b=-105+beat*16}
          const elbow=b<-120?-109:-79;
          path(skin,[k*27,elbow,a,b],10);
          path(shirt,[k*16,-100,k*29,elbow],14);
          oval(skin,a,b,6,7);
          if(k===1&&sing){
            path('#302d52',[a+3,b+13,a-4,b-13],7);oval('#b5d9ed',a-4,b-13,7);
            path('#ff478d',[a-6,b-5,a+1,b-7],2);
          }
          if(k===1&&pose==='bell'){
            c.beginPath();c.arc(a,b-14,15,0,6.29);c.strokeStyle='#ffe15b';c.lineWidth=5;c.stroke();
            for(let j=0;j<6;j++)oval('#fff4df',a+15*Math.sin(j*1.047),b-14+15*Math.cos(j*1.047),3);
          }
        }
      });
    },flip);
  }
  // Small transparent foreground layers can occlude moving actors.
  function layer(w,h,paint){
    const dest=c,tile=document.createElement('canvas');
    tile.width=w*d;tile.height=h*d;
    c=tile.getContext('2d');c.scale(d,d);paint();c=dest;
    return (x,y)=>c.drawImage(tile,x,y,w,h);
  }
  const art={box,oval,path,glow,text,grad,at,rand,person,reach,layer,ctx:()=>c};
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
        scene.live(art,(i%4+4)%4,time,x-cx/k-i*640,x+(w-cx)/k-i*640);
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

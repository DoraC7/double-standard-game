// Draw side landmarks in the same world coordinates as the moving actors.
// There is no screen-space crossfade or second camera at a quarter turn.
export function landmarks(c,school){
  let time=0;
  const {sin,cos,PI}=Math;
  const ink=school?'#214557':'#502934';
  const paper='#ffebbb',red='#b64432';
  function box(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function oval(color,x,y,w,h=w){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fill();
  }
  function poly(color,...v){
    c.beginPath();c.moveTo(v[0],v[1]);
    for(let j=2;j<v.length;j+=2)c.lineTo(v[j],v[j+1]);
    c.fillStyle=color;c.fill();
  }
  function sign(name,y){
    box(ink,-47,y,94,26);box('#ffc869',-47,y+24,94,2);
    c.fillStyle=paper;c.font='bold 14px system-ui';c.textAlign='center';c.fillText(name,0,y+18);
  }
  function tree(x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    // Contact, trunk and broken crown shadow share the local baseline.
    const cast='#183c4736';
    oval(cast,0,0,12,2.8);
    poly(cast,-4,0,4,0,41,9,35,10);
    for(let i=-1;i<=1;i++)oval(cast,42+i*16,9+i*1.5,18,4.5+cos(i+x));
    poly(ink,-5,0,-3,-80,4,-80,7,0);
    for(let j=-2;j<=2;j++){
      const a=j*13+3*sin(x+j*7);
      const b=-93+Math.abs(j)*9+5*cos(x*3+j*9)+1.5*sin(time*1.6+x+j*.44);
      poly(ink,0,-32,a-4,b,a+4,b,2,-46);
      const leaf='#428654';
      oval(ink,a,b,23,26);
      oval(leaf,a-2,b-5,23,26);
      oval('#83b847',a-7,b-13,13,6);
    }
    c.restore();
  }
  function building(x,y,w,n){
    c.save();c.translate(x,y);
    poly('#32343845',-w/2,0,w/2,-1,w/2+22,8,-w/2+15,8);
    box(ink,-w/2,-n*35,w,35*n);
    for(let j=0;j<n;j++){
      const h=-35*(j+1);
      box(j%2?'#edac72':'#e08751',-w/2,h,w-5,32);
      box(paper,-w/2,h,w,4);
      for(let a=-w/2+8;a<w/2-14;a+=24){
        const light=sin(a*3.21+x+j*9);
        box(ink,a,h+8,17,19);
        box(light>.65?'#ffcf82':'#5e9496',a+2,h+9,13,15);
        poly('#fff6d548',a+2,h+18,a+10,h+9,a+15,h+9,a+2,h+23);
        box('#25333569',a+2,h+9,13,3+light*2);
        box(paper,a+7,h+8,2,18);
        box('#733c35',a-1,h+27,19,2);
      }
    }
    const h=-n*35;
    poly('#753331',-w*.57,h+4,-w*.42,h-20,w*.42,h-20,w*.57,h+4);
    for(let a=-w*.42;a<w*.42;a+=6)poly(red,a,h-19,a+4,h-19,a*1.2+4,h,a*1.2,h);
    box('#ffbd74',-w*.56,h,w*1.12,2);
    c.restore();
  }
  function flag(q){
    const pole=q===1?-146:q===2?132:-117;
    box(ink,pole,-166,2,176);
    oval(paper,pole+1,-166,3);
    for(let j=0;j<10;j++){
      const flutter=u=>sin(time*3.6-u*.54+q)*u*.59;
      const x=pole+2+4*j,y=flutter(j)-162,next=flutter(j+1)-162;
      poly(j<3?'#ffd252':'#df4b36',x,y,x+4.3,next,x+4.3,next+18-j*.7,x,y+18-j*.7);
    }
  }
  function campus(q){
    if(q===1){
      building(-78,0,140,3);building(80,0,170,2);
      for(let j=-1;j<=1;j++)tree(j*110,24,.78);
      box('#dc962b',-48,-33,7,99);box('#dc962b',46,-33,7,99);
      for(let j=-3;j<=3;j++){
        const x=j*14;
        poly('#224d58',x-1,-29,x+1,-29,x+15,47,x+13,47);
        box('#ffcf39',x+8,46,14,6);
      }
    }else if(q===2){
      building(0,-9,290,2);
      for(let j=-3;j<=3;j++)box('#376878',j*45,-69,6,100);
      for(let j=0;j<5;j++){
        box('#d1b595',-169,j*13-24,338,13);
        for(let k=-7;k<=7;k++)box((k+j)%3?'#29728e':'#efa742',k*22-8,j*13-25,16,9);
      }
      box(ink,-178,-75,356,12);box('#5fb6ac',-177,-76,354,5);sign('陽光國小',-84);
    }else{
      building(-44,10,199,3);tree(124,24,.92);
      box('#783c32',-92,15,176,14);
      for(const x of [-80,70])box('#f09932',x,20,7,45);
      poly('#ffbe4b',-103,-20,-60,-65,-21,-20);
      box('#df553b',-70,-22,18,47);
      poly('#d7513b',-14,14,6,14,89,61,72,65);
    }
  }
  const waterline=new Path2D('M-152 49Q-148 35 -68 37L-39 33Q10 30 52 35Q141 31 148 47L125 54Q132 60 89 64L36 62Q23 70 -64 66L-95 60Q-164 59 -152 49Z');
  function bush(q){
    if(q===1){
      c.save();
      c.strokeStyle='#985b36';c.lineWidth=9;c.stroke(waterline);
      c.strokeStyle='#d89752';c.lineWidth=5;c.stroke(waterline);
      c.clip(waterline);
      const sunset=c.createLinearGradient(0,34,0,66);
      sunset.addColorStop(0,'#825448');sunset.addColorStop(.46,'#f6be78');sunset.addColorStop(1,'#746764');
      c.fillStyle=sunset;c.fill(waterline);
      for(let j=0;j<54;j++)box(j%3?'#ffdf9699':'#513b445d',sin(j*13)*130+2*sin(time+j),34+(j*13.6)%33,7+12*cos(j)**2,1);
      c.restore();
      for(let j=0;j<32;j++){
        const x=(j%2?1:-1)*(74+65*sin(j*32)**2),y=64+4*cos(j)-.1*(Math.abs(x)-74);
        poly('#864727',x-3,y,x-5,y-7,x,y-2,x+4,y-10,x+2,y);
      }
    }else if(q===2){
      // Sandstone shelves pick up the last light from the left.
      for(let i=0;i<8;i++){
        const x=-95+i*27,y=35-i%3*5,w=37+13*sin(i*5),h=46+46*sin(i*.51);
        oval('#71372b',x,y-h*.42,w,h*.59);
        oval('#a8512d',x-4,y-h*.51,w*.9,h*.49);
        oval('#f3ad54',x-w*.35,y-h*.84,w*.49,h*.115);
        for(let k=1;k<=4;k++)poly('#64312892',x-w*.79,y-k*h*.17,x+w*.7,y-k*h*.18-4,x+w*.32,y-k*h*.16);
      }
      for(let j=0;j<66;j++){
        const x=sin(23*j)*143,y=33+12*cos(j*5);
        poly('#eeb553',x,y,x-5,y-9,x+1,y-4,x+4,y-12,x+3,y);
      }
    }
    const group=q===2?[[-71,38,.96],[-14,56,1.32],[46,55,.71],[94,29,.88]]:q===1?[[0,23,.8],[56,33,1]]:[[-37,38,1.1]];
    for(const [j,[x,y,k]] of group.entries()){
      c.save();c.translate(x,y);c.scale(j%2?-k:k,k);
      const phase=time*(.66+j*.13)+2.2*j+q;
      oval('#71372e70',5,21,25,2.5);
      for(const a of [-12,-7,7,11]){
        const knee=a+(a<0?2:-1),foot=a+(a%2?3:-1);
        poly(ink,a-2,0,a+2,0,knee+1,10,foot+1,21,foot-1,21,knee-1,10);
        if(q===1){
          oval('#875137',foot,20,4,1);
          oval('#ffdf9d',foot+.8*sin(3*time+a),19.5,3.7,.55);
        }else box('#301b22',foot-1,20,3,2);
      }
      oval(ink,0,0,16,8);oval('#b05a2b',0,-1,15,6);
      oval('#ffd07a',0,3,13,2.7);oval('#ffe2a0',-12,-1,3.5,5);
      poly(ink,-14,-4,-19,3+3*cos(phase*5),-16,-5);
      // Lower the muzzle, dwell, then lift. Rings start at the actual
      // contact, not at arbitrary points on a perpetually rippling pool.
      // Brief dips, longer drinks and missed turns. One animal can
      // keep watch while its neighbour drinks.
      const at=(time+5.4*j+q*1.1+17*j)%113;
      const drinks=[0,9.4,31,47.1,56,81.2,103];
      const visit=drinks.findLastIndex(x=>at>=x),age=at-drinks[visit];
      const hold=[4.1,3.2,6.1,3.8,2.8,5.3,4.8][(visit+2*j+q)%7];
      const ease=v=>.5-.5*cos(PI*Math.max(0,Math.min(1,v)));
      const bend=ease(age/1.6)-ease((age-hold)/1.37);
      if(q===1&&age>1.6&&age<hold+1.63){
        for(const start of [1.6,2.73,3.92,5.28]){
          if(start>hold)break;
          const t=(age-start)/1.63;
          if(t<=0||t>=1)continue;
          c.beginPath();c.ellipse(19,20,2+17*t,1+3*t,0,0,2*PI);
          c.strokeStyle='#fff3c7';c.lineWidth=.84;c.globalAlpha=.67*(1-t);c.stroke();
        }
        c.globalAlpha=1;
      }
      c.save();c.translate(10,-1);c.rotate(2.08*bend+.05*sin(phase)*(1-bend));
      poly('#743828',-4,2,6,-19,10,-18,4,4);
      poly('#efa552',2,1,7,-18,9,-17,4,2);
      oval('#80371e',10,-19,6,4);oval('#2a1e22',15,-18,2,1.6);
      oval('#fff5b8',11,-20,1,1);
      poly('#54212a',6,-20,0,-25,7,-23);
      if(k>.8)for(const h of [6,9])poly(ink,h,-21,h-4,-29,h-3,-37,h-2,-30,h+2,-21);
      c.restore();c.restore();
    }
  }
  // Windows, roofs and seats never move. Paint once per direction;
  // the waving flag stays independent of the scenery.
  const buildings=new Map();
  function campusLayer(q){
    if(!buildings.has(q)){
      const tile=document.createElement('canvas'),target=c;
      tile.width=800;tile.height=490;
      c=tile.getContext('2d',{willReadFrequently:true});
      c.setTransform(2,0,0,2,400,320);
      time=0;campus(q);
      c=target;buildings.set(q,tile);
    }
    return buildings.get(q);
  }
  const fitted=new Map();
  return (q,x,y,scale,seconds,fit=false)=>{
    time=seconds;
    c.save();c.translate(x,y);c.scale(scale,scale);
    if(school){
      flag(q);
      const source=campusLayer(q);
      if(fit){
        const {a,e,f}=c.getTransform();
        const width=Math.round(400*a),height=Math.round(245*a);
        let tile=fitted.get(q);
        if(!tile||tile.width!==width){
          tile=document.createElement('canvas');
          tile.width=width;tile.height=height;
          tile.getContext('2d',{willReadFrequently:true}).drawImage(source,0,0,width,height);
          fitted.set(q,tile);
        }
        c.resetTransform();
        c.drawImage(tile,Math.round(e-200*a),Math.round(f-160*a));
      }else c.drawImage(source,-200,-160,400,245);
    }else bush(q);
    c.restore();
  };
}

// Only repeat complete panoramas. Their shared edge is behind the viewer
// at rest. Clip neither moving subjects nor landmarks at that edge.
export function ringView(c,view,span,focusX,focusY,screenX,screenY,scale,paint){
  const [yaw,tilt,zoom]=view;
  const k=scale*zoom, w=c.canvas.width;
  const left=screenX-(focusX+yaw*span/4)*k;
  const top=screenY-focusY*k+tilt*c.canvas.height*.16*zoom;
  const first=Math.floor(-left/(span*k)),last=Math.floor((w-left)/(span*k));
  for(let j=first;j<=last;j++){
    const x=left+j*span*k;
    c.setTransform(k,0,0,k,x,top);
    paint(-x/k,(w-x)/k);
  }
}

// A one-to-one panorama for the default zoom. Resample once on resize,
// not on every camera step. Rounded endpoints share a pixel at the wrap.
export function panorama(source,width,height){
  const w=Math.round(width),h=Math.round(height);
  if(w===source.width&&h===source.height)return source;
  if(w*h>4800000||w>8192)return null;
  const tile=document.createElement('canvas');
  tile.width=w;tile.height=h;
  tile.getContext('2d',{alpha:false,willReadFrequently:true}).drawImage(source,0,0,w,h);
  return tile;
}
export function copyPanorama(c,tile,dx,dy){
  c.resetTransform();
  const w=tile.width;
  let left=dx%w;
  if(left>0)left-=w;
  // Snap only the shared clip, not the background behind moving actors.
  for(;left<c.canvas.width;left+=w){
    c.save();c.beginPath();c.rect(Math.round(left),0,w,c.canvas.height);c.clip();
    c.drawImage(tile,left,dy);c.restore();
  }
}

// One transparent strip in flight. Keep the camera and all input on the
// main thread; never stretch a stale strip to cover an uncovered edge.
export function actorStrip(scene,render){
  let worker, pending=false, latest, shown=-1, failed=false;
  let lastRequest=-1, spare, previousCenter=0,previousTime=0,directUntil=0;
  function stop(){
    worker?.terminate();worker=null;
    latest?.image.close?.();latest=null;
    pending=false;failed=true;
  }
  return (c,active,time,center,half,top,bottom,scale,layout)=>{
    if(!active||failed||!globalThis.OffscreenCanvas||!globalThis.Worker){
      shown=time;
      return;
    }
    try{
      if(!worker){
        worker=new Worker(import.meta.url,{type:'module'});
        worker.onerror=stop;
        worker.onmessage=({data})=>{
          pending=false;
          if(data.time<shown){data.image.close();return}
          latest?.image.close?.();
          latest=data;
        };
      }
      const span=layout.w;
      const radius=Math.ceil(half+Math.min(half*.4,130));
      // Give the worker a small lead in the direction of a sweep.
      const shift=center-previousCenter;
      previousCenter=center;
      // If even the camera takes over 50ms per refresh, waiting for a
      // round trip can hold one pose for several frames. Draw the current
      // pose directly during that sweep. Retry the worker after it settles.
      if(Math.abs(shift)>.01&&time-previousTime>.05&&previousTime)directUntil=time+.5;
      previousTime=time;
      if(time<directUntil){shown=time;return}
      const margin=Math.min(48,(radius-half)*.55);
      const lead=scene==='school'&&Math.abs(shift)<span/2?Math.max(-margin,Math.min(margin,shift*1.5)):0;
      const x=Math.floor(center-radius+lead),y=Math.floor(top);
      const w=Math.ceil(2*radius*scale)+2,h=Math.ceil((bottom-y)*scale)+2;
      if(w*h>1800000){shown=time;return}
      let offset=latest?span*Math.round((center-latest.x-latest.w/(2*scale))/span):0;
      const covered=latest&&latest.layout.key===layout.key&&latest.scale===scale&&
        latest.x+offset<=center-half&&latest.x+offset+latest.w/scale>=center+half;
      if(!pending&&(time!==lastRequest||!covered)){
        lastRequest=time;pending=true;
        worker.postMessage({scene,time,x,y,w,h,scale,layout});
      }
      // Bootstrap once rather than racing a slow worker on every repaint.
      // Keep the camera live and the actor clock monotonic across the wrap.
      if(!covered||latest.time<shown||time-latest.time>(scene==='school'?.125:.105)){
        spare??=new OffscreenCanvas(w,h);
        const pose=Math.max(shown,time-lastRequest<.05?lastRequest:time);
        const contacts=paintStrip(spare,render,{w,h,scale,x,y,time:pose,layout});
        latest?.image.close?.();
        latest={image:spare,contacts,x,y,w,h,scale,time:pose,layout};
        offset=0;
      }
      // The strip is already at display density. Avoid a second filtering
      // pass across the entire transparent layer while panning.
      const {e,f}=c.getTransform();
      c.save();c.resetTransform();
      c.drawImage(latest.image,Math.round(e+(latest.x+offset)*scale),Math.round(f+latest.y*scale));
      c.restore();
      shown=latest.time;
      if(!offset)return latest;
      return {contacts:latest.contacts.map(([id,phase,px,r])=>[id,phase,px+offset,r])};
    }catch{stop()}
    shown=time;
  };
}

function paintStrip(canvas,render,{w,h,scale,x,y,time,layout}){
  if(canvas.width!==w)canvas.width=w;
  if(canvas.height!==h)canvas.height=h;
  const c=canvas.getContext('2d',{willReadFrequently:true});
  c.resetTransform();c.clearRect(0,0,w,h);
  c.lineCap=c.lineJoin='round';
  c.setTransform(scale,0,0,scale,-x*scale,-y*scale);
  return render(c,time,x+w/scale/2,w/scale/2,layout);
}

if(typeof document==='undefined'){
  let render,canvas;
  self.onmessage=async({data})=>{
    const {scene,w,h}=data;
    if(!render){
      canvas=new OffscreenCanvas(w,h);
      if(scene==='school'){
        const {startTaiwan}=await import('./lobby-taiwan.js?v=40');
        render=startTaiwan(null);
      }else{
        await import('./lobby-savanna-fauna.js?v=10');
        await import('./lobby-savanna.js?v=15');
        render=self.paintHerd;
      }
    }
    const contacts=paintStrip(canvas,render,data);
    const image=canvas.transferToImageBitmap();
    self.postMessage({...data,contacts,image},[image]);
  };
}

// Four adjoining 640-unit views. Paint architecture once; during playback
// copy the visible slice and draw only nearby actors. No extra render loop on drag.
export function startStage(canvas,motion,poster,camera,scene){
  const front=canvas.getContext('2d',{alpha:false});
  const map=document.createElement('canvas');
  const d=innerWidth<900?1:1.5;
  // Allow scenery above the stage without shifting the actors or camera.
  const headroom=scene.headroom??0;
  map.width=2560*d;map.height=(680+headroom)*d;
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
  // Aim the elbow down and slightly away from the ribs. Project that
  // preference onto the plane perpendicular to the shoulder-to-grip ray.
  // A raised hand comes towards the camera, not back through the chest.
  function elbow(x,y,hx,hy,len,out){
    const dx=hx-x,dy=hy-y,d2=dx*dx+dy*dy;
    const z=Math.sqrt(Math.max(0,Math.min(1.42*len*len,3.94*len*len-d2)));
    // Bias the pole back towards the shoulder on a horizontal reach;
    // otherwise the sleeve can hide the whole foreshortened forearm.
    const raise=Math.max(0,Math.min(1,(1.68*len-dy)/len));
    out=out*(1-.68*raise)-.66*raise*Math.tanh(dx/len);
    const span=d2+z*z,along=(dx*out+dy)/span;
    const bx=out-dx*along,by=1-dy*along,bz=-z*along;
    const r=Math.sqrt(Math.max(0,len*len-span/4))/(Math.hypot(bx,by,bz)||1);
    return [(x+hx)/2+r*bx,(y+hy)/2+r*by];
  }
  // Both sides of the elbow share a continuous contour. The cuff
  // follows the upper arm; the wrist narrows on its way to the grip.
  function sleeveTo(x,y,ex,ey,hx,hy,sleeve,skin,w=12){
    const dx=hx-ex,dy=hy-ey,n=Math.hypot(dx,dy)||1;
    const u=dy*w/n,v=-dx*w/n;
    path('#32152d48',[x,y+1,ex,ey+1],w+1);
    path('#52223655',[ex,ey+.7,hx,hy+.7],w*.69);
    path(skin,[ex+.37*u,ey+.37*v,hx+.265*u,hy+.265*v,
      hx-.265*u,hy-.265*v,ex-.37*u,ey-.37*v]);
    oval(skin,ex,ey,w*.37);
    path(sleeve,[x,y,ex,ey],w);
    oval(sleeve,x,y,w*.56,w*.57);
    path('#ffffff28',[x-1,y-2,.35*x+.65*ex-1,.35*y+.65*ey-2],w*.16);
  }
  function reach(x,y,hx,hy,len,sleeve,skin,bend=0){
    const [ex,ey]=elbow(x,y,hx,hy,len,bend*.32);
    sleeveTo(x,y,ex,ey,hx,hy,sleeve,skin);
    oval(skin,hx,hy,5.1,5.3);
  }
  function forward(x,y,hx,hy,len,sleeve,skin,out=0){
    reach(x,y,hx,hy,len,sleeve,skin,out);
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
  // Continuous three-quarter turn. The far eye disappears behind the
  // bridge of the nose; the ear and tied hair travel in the other direction.
  function face(id,skin,hair,chef,t,pose,clap,pulse,yaw){
    const style=id%4,side=Math.sign(yaw),depth=Math.abs(yaw);
    const down=pose.down??0,smile=pose.smile??(clap?.76:.08);
    const phase=(t+id*.73)%(3.19+.38*id);
    const open=Math.min(1,Math.abs(phase-.084)*12)*(1-(pose.squint||0));
    const dx=yaw*12;
    if(!style&&!chef){
      oval(hair,-19*yaw,-19,9,9.5);
      oval('#ffffff20',-19*yaw-2,-22,5,2,-.5);
    }
    // Hair colour varies independently of the cut, including on a ponytail.
    const key=style+':'+!!chef+':'+hair;
    if(!portraits.has(key))portraits.set(key,layer(60,72,()=>{
      c.translate(30,46);
      oval(hair,0,-5,18.7,20.2);
      if(style===2){
        for(let j=0;j<7;j++)oval(hair,j*4.8-14,-13-Math.sin(j*.5)*6,6,6+(j%2));
      }
      if(chef){
        box('#d6d7db',-19,-34,38,24,4);box('#fff5de',-17,-29,33,18,3);
        for(let i=-1;i<=1;i++)oval('#fffaf1',i*12,-33,11,9);
        for(const x of [-10,0,10])path('#d6d0c8',[x,-26,x,-17],1.2);
      }
    },2));
    portraits.get(key)(-30,-46);
    const chin=style===2?20:18;
    c.fillStyle=skin;c.beginPath();c.moveTo(-16,-7);
    c.quadraticCurveTo(0,-22,16,-7);
    c.bezierCurveTo(19,8,dx+5,chin,dx*.72,chin);
    c.bezierCurveTo(dx-5,chin,-19,9,-16,-7);c.fill();
    path('#72312532',[-15,-6,-11,6,dx*.7,chin-.4,-12,11,-16,4]);
    if(depth>.02){
      const e=-side*(15-5*depth);
      c.save();c.globalAlpha*=Math.min(1,depth*4);
      oval(skin,e,2,3.5,4.5);oval('#9c45334f',e,2,1.8,2.4);
      if(!chef&&(style===0||style===3))oval('#f5d180',e,6,1.4);
      oval(hair,e-side*2,-6,3+2*depth,6.5);c.restore();
    }
    if(!chef){
      const part=5*yaw+(style%2?3:-4);
      path(hair,[-17,-7,-14,-15,13,-16,17,-7,part+4,-12,part-3,-7,part-2,-11,-12,-4]);
      path('#ffffff21',[-13,-15,-6,-20,1,-21],1.5);
    }
    const gaze=(pose.look??.1)*(1-2*(pose.turn||0));
    for(const k of [-1,1]){
      const visible=k===side?Math.min(1,(1-depth)*3.1):1;
      if(visible<.12)continue;
      const ex=dx*.88+k*(7-2.4*depth),ey=down*.78;
      const wide=visible*3.5;
      path(hair,[ex-wide,ey-4.3,ex,ey-5.5-smile,ex+wide,ey-4.7],1.35);
      if(open>.25){
        oval('#ffecd9',ex,ey,wide,1.95*open);
        oval('#29202b',ex+gaze*visible*1.37,ey,1.65*visible,2.01*open);
        if(open>.75)oval('#fff9dd',ex+gaze*visible*1.37+.45,ey-.68,.47,.44);
      }
      path('#382433',[ex-wide,ey+.14,ex,ey+.4-2.13*open,ex+wide,ey-.1],1.02);
      oval('#e052461b',ex,ey+4,wide,1.8);
    }
    const nose=dx+6.7*yaw;
    path(skin,[dx-2,0,nose,5,dx,6,dx+2,1]);
    path('#854731a8',[nose,5,dx,6,dx-yaw*1.7,5.5],1);
    const mx=dx*.91,my=10+.5*down;
    if(pose.singing||pose==='mic'){
      const vowel=.7+(1.2+1.6*pulse)*(.66+.34*Math.sin(8*t));
      oval('#60222d',mx,my,3.5+Math.sin(t*4),vowel);
      oval('#e98479',mx,my+vowel*.57,2.2,vowel*.28);
    }else{
      const w=4.1-1.1*depth;
      path('#833e35',[mx-w,my-1.8*smile,mx,my+.48*smile,mx+w,my-1.55*smile],1.2);
    }
  }
  // Coordinates are relative to the soles; arms can reach a prop or a counter.
  let visibleLeft,visibleRight;
  function person(x,y,s,shirt,id,t,pose='',flip=false){
    if(c===front&&(x+82*s<visibleLeft||x-82*s>visibleRight))return;
    at(x,y,s,()=>{
      const skin=['#edaa7d','#ffca92','#bd734d','#f9bc93'][id%4],hair=['#291b31','#191a26','#553039'][id%3];
      const sing=pose==='mic',chef=pose==='chef'||pose.chef,sit=pose==='sit'||pose==='clap'||pose.seated;
      const yaw=Math.max(-1,Math.min(1,pose.yaw??(.63*(pose.look??.8))))*(1-2*(pose.turn||0));
      const breath=Math.sin(t*(1.32+.13*id)+2.6*id+.3*Math.sin(t*.57));
      const beat=.42*breath;
      const shift=pose.lean??(sit?2.5*yaw:1.9*Math.sin(.49*t+id*2.14));
      const h=sit?27:0, clap=pose==='clap'||pose.applause!==undefined;
      const clapTime=pose.applause??t%16;
      const lift=clap?Math.min(1,Math.max(0,Math.min(clapTime-13.75,15.75-clapTime)*4)):0;
      const applause=lift*lift*(3-2*lift);
      const pulse=.5+.5*Math.cos(4*Math.PI*t);
      if(pose.walk!==undefined){
        const ground=pose.bob||0;
        oval('#110f245e',0,ground,32,5);
        for(const k of [-1,1]){
          const {x,y}=pose.foot(k),ankle=ground+y-5;
          const dx=x-k*8,dy=ankle+62;
          // Project the knee towards the facing direction as the guest
          // turns from the counter. Keep the ankle on the aisle surface.
          const bend=Math.sqrt(Math.max(0,33**2/(dx*dx+dy*dy)-.25));
          const facing=1-2*pose.turn;
          // Most of the knee bend points into depth. In double support
          // straighten the legs instead of holding a deep squat.
          const flex=bend*(.18+.49*pose.pace)*facing;
          // As a walker sits, the thighs project towards the viewer
          // while the shins stay above the last planted footprints.
          const rest=pose.settle||0;
          const knee=((x+k*8)/2+dy*flex)*(1-rest)+(x+4*yaw)*rest;
          const kneeY=((ankle-62)/2-dx*flex)*(1-rest)+(ankle-29)*rest;
          path('#242337',[k*8,-62,knee,kneeY,x,ankle],14);
          if(rest)path('#525169',[knee-3,kneeY-2,knee+2,kneeY-1],2*rest);
          path('#fff0dd',[x-6+facing,ankle+1,x+6+facing,ankle+1],7);
        }
      }else costume((sit?'seated':'standing')+id,72,82,-36,-74,()=>{
        oval('#110f245e',0,0,32,5);
        for(const k of [-1,1]){
          const foot=sit?k*(id%2?13:18)+7: k*(id%2?10:13)+3;
          if(sit){
            const knee=foot+5;
            path('#18192c',[k*8,-39,knee,-34],17);
            path('#303049',[k*8,-42,knee,-37],11);
            path('#242337',[knee,-34,foot,-5],14);
            path('#525169',[knee-3,-37,knee+2,-36],2);
          }else path('#242337',[k*9,-64,foot,-32,foot,-5],15);
          path('#fff0dd',[foot-4,-4,foot+8,-4],7);
        }
        for(const side of [-1,1]){
          const x=sit?side*(id%2?13:18)+7:side*(id%2?10:13)+3;
          path('#8a94aa',[x-4,-2,x+8,-2],1.3);
        }
      });
      at(0,h+beat*1.5+applause*pulse*.58,1,()=>{
        // The hips remain over the planted feet as weight moves.
        c.transform(1,0,-shift/46,1,-54*shift/46,0);
        costume(shirt+':'+id+':'+chef+':'+!!pose.clerk,52,110,-26,-154,()=>{

          path(shirt,[-20,-101,-8,-109,8,-109,20,-101,17,-77,20,-54,10,-51,-18,-54,-16,-78]);
          path('#25163232',[-14,-104,-3,-98,3,-76,3,-54,-16,-54,-15,-79]);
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
        at(2.9*yaw,-128+2.2*(pose.nod||0),.94,()=>{
          c.rotate(yaw*(.073*(pose.down||0)+.1*(pose.nod||0))+.009*breath);
          face(id,skin,hair,chef,t,pose,clap,pulse,yaw);
        });
        for(const k of [-1,1]){
          if(pose.free===k||pose.free==='both')continue;
          if(chef&&k===1)continue; // The buffet draws the serving arm over the counter.
          let a=k*23,b=-62+beat;
          if(sit){
            a=k*(id%2?13:18)+7;b=-56+(k===1?1:-2);
          }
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
            const elbowX=k*(23-3*meet+applause*Math.sin(4*Math.PI*t)),
              elbowY=-78-6*meet-2.5*applause;
            sleeveTo(k*(16-meet),-100-2*applause,elbowX,elbowY,a,b,shirt,skin,13);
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
          else if(k===1&&(pose==='bell'||pose.shake!==undefined)){
            // One short wrist shake per jingle, then rest at hip height.
            const u=(pose.shake??t%2)-1.04,r=Math.max(0,1-Math.abs(u)/.64);
            const lift=r*r*(3-2*r);
            a=35+lift*(6+4*Math.sin(u*25));b=-69-32*lift;
          }
          else if(k===1&&(pose==='wave'||pose==='cheer')){a=42+beat*10;b=-138+beat*6}
          else if(k===-1&&sing){a=-41;b=-105+beat*16}
          if(k===1&&(pose==='bell'||pose.shake!==undefined)){
            forward(16,-100,a,b,21,shirt,skin);
          }else if(!sing&&pose!=='wave'&&pose!=='cheer'){
            // Relaxed upper arm close to the ribs, thumb against the hip.
            // Counter-swing the free arm, not the hand carrying the cup.
            const walk=pose.walk===undefined?0:pose.pace*Math.cos(pose.walk*Math.PI/28);
            const lag=Math.sin(t*(1.32+.13*id)+2.6*id-.46+k*.28);
            // The carrying hand is drawn over the item. Rotate the free
            // shoulder with it, keeping the elbow on the other side.
            const side=k*(1-2*(pose.turn||0));
            const ex=side*22+.55*lag-4*walk,ey=-79-.8*lag*lag;
            const wx=side*(23-6*(pose.settle||0))+lag-9*walk,wy=-58+beat-3*walk*walk;
            sleeveTo(side*16,-100,ex,ey,wx,wy,shirt,skin);
            oval(skin,wx,wy+1,4.5,5.6);
            path(skin,[wx-side*2,wy-2,wx-side*5,wy+2],3);
            for(let n=-1;n<=1;n++)path(skin,[wx+n*2.3,wy+1,wx+n*2.2-side,wy+7-Math.abs(n)],2.3);
          }else{
            const sy=-100-Math.max(0,-95-b)*.11;
            const [ex,ey]=elbow(k*16,sy,a,b,23,k*.67);
            sleeveTo(k*16,sy,ex,ey,a,b,shirt,skin,14);
            oval(skin,a,b,5.5,6);
            oval(skin,a-k*4,b-2,2.6,3.6);
          }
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
          if(k===1&&(pose==='bell'||pose.shake!==undefined)){
            c.beginPath();c.arc(a,b-14,15,0,6.29);c.strokeStyle='#ffe15b';c.lineWidth=5;c.stroke();
            fingers(a,b,1.57,skin);
            for(let j=0;j<6;j++)oval('#fff4df',a+15*Math.sin(j*1.047),b-14+15*Math.cos(j*1.047),3);
          }
        }
      });
    },flip);
  }
  // Small transparent foreground layers can occlude moving actors.
  function layer(w,h,paint,resolution=d,tile=document.createElement('canvas')){
    const dest=c;
    if(tile.width!==w*resolution)tile.width=w*resolution;
    if(tile.height!==h*resolution)tile.height=h*resolution;
    c=tile.getContext('2d');
    c.save();c.scale(resolution,resolution);
    c.clearRect(0,0,w,h);paint();
    c.restore();c=dest;
    return (x,y)=>c.drawImage(tile,x,y,w,h);
  }
  // Each 90° sector shares a tangent with the next. The near edge
  // spreads by less than 640/(2π), so neighbouring joints stay ordered.
  function floorJoints(color,width,count,far,near){
    const ink=grad(far,near-far,color,color,color,color.slice(0,7)+'00');
    for(let i=0;i<count;i++){
      const u=(i+.5)/count,x=u*640;
      path(ink,[x,far,x-55*Math.sin(2*Math.PI*u),near],width);
    }
  }
  const art={box,oval,path,glow,floorJoints,text,grad,at,rand,person,face,reach,forward,sleeveTo,elbow,fingers,layer,ctx:()=>c};
  c.scale(d,d);c.translate(0,headroom);
  for(let i=0;i<4;i++)at(i*640,0,1,()=>scene.back(art,i));
  scene.finish?.(art);
  c=front;
  document.body.style.setProperty('--world-accent',scene.accent);
  document.body.classList.add('world-rendered');
  let w,h,cx,cy,scale,raf=0,last=0,due=0,time=0,dirty=false;
  function draw(){
    const [yaw,pitch,z]=camera(),k=scale*z,x=320+yaw*640;
    // Keep the lens on the illustration, not a screenful of flat padding.
    // Taller viewports still get a small tilt; zooming in unlocks more travel.
    const up=300+headroom-cy/k;
    const down=380-(h-cy)/k;
    const travel=Math.min(295,Math.max(54,(pitch>0?up:down)+42));
    const y=cy-300*k+pitch*travel*k;
    c.setTransform(1,0,0,1,0,0);
    box(scene.sky,0,0,w,h);box(scene.floor,0,Math.max(0,y+665*k),w,h);
    const start=Math.floor((x-cx/k)/640),end=Math.floor((x+(w-cx)/k)/640);
    c.setTransform(k,0,0,k,cx-x*k,y);
    // A single blit across adjacent panels avoids hairline cracks.
    for(let j=Math.floor(start/4);j<=Math.floor(end/4);j++){
      // Keep the background registered to the actors at fractional yaw.
      // Only the shared clip edge snaps to a physical pixel.
      const left=cx+(j*2560-x)*k,right=cx+((j+1)*2560-x)*k;
      c.save();c.setTransform(1,0,0,1,0,0);
      c.beginPath();c.rect(Math.round(left),0,Math.round(right)-Math.round(left),h);c.clip();
      c.drawImage(map,left,y-headroom*k,right-left,(680+headroom)*k);c.restore();
    }
    for(let i=start-1;i<=end;i++){
      const sector=(i%4+4)%4;
      const width=640+(scene.rightOverlap?.[sector]??0);
      // Only an actual right-hand overlap can survive the panel clip.
      if(i*640+width<x-cx/k)continue;
      at(i*640,0,1,()=>{
        // An actor may continue behind the next sector's foreground.
        c.beginPath();c.rect(0,0,width,680);c.clip();
        visibleLeft=x-cx/k-i*640;
        visibleRight=x+(w-cx)/k-i*640;
        scene.live(art,sector,time,visibleLeft,visibleRight);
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
      for(const [period,when,name,sourceX,owner] of scene.timeline??scene.cues){
        if(Math.floor((time-when)/period)===Math.floor((prev-when)/period))continue;
        if(sourceX!==undefined){
          const [yaw,,zoom]=camera();
          const delta=sourceX-(320+yaw*640);
          const px=cx+(delta-2560*Math.round(delta/2560))*scale*zoom;
          if(px<0||px>w)continue;
        }
        const source=scene.source?.(name,time,sourceX,owner) ??
          (sourceX===undefined ? undefined : {angle:(sourceX-320)*Math.PI/1280});
        document.dispatchEvent(new CustomEvent('stage-cue',{detail:{name,time,source}}));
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

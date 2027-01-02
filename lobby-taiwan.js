// Derive each possession from the scene clock. The worker and the main
// thread receive the same seed, even after a pause, resize or camera cut.
const possessions=[0,10,20,35,47,65,76,89,106,118,133,144];
function resultAt(seed,group,n){
  const v=Math.sin(seed+group*173.31+n)*43758.5453;
  return v-Math.floor(v);
}
function basketball(cycle,seed){
  // Add whole bounces between possessions. Never stretch flight or change
  // the ball velocity when the next possession starts.
  const starts=possessions;
  const clock=cycle%160,index=starts.findLastIndex(at=>at<=clock);
  const group=Math.floor(cycle/160)*starts.length+index;
  const roll=n=>resultAt(seed,group,n);
  const start=Math.floor(cycle/160)*160+starts[index]+2.5+Math.floor(4*roll(1));
  const made=roll(2)<.66;
  const u=(cycle-start)/1.42, end=(made?3:4)/1.42;
  const f=cycle%1, home=402.9;
  const normal={group,start,x:home,y:290-120*f*(1-f),hit:Math.floor(cycle),rim:group+(u>end?1:0),
    prepare:u<0?u:-1,pose:0,reach:0,look:0,net:0,made,spin:cycle*1.1};
  if(u<0||u>end)return normal;
  const ease=x=>{const a=Math.max(0,Math.min(1,x));return a*a*(3-2*a)};
  const release=.73, rim=made?1.38:1.45, floorTime=made?end-.5/1.42:2.45;
  const reach=ease((u-.24)/.49)*(1-ease((u-.92)/.6));
  const pose=ease(u/.25)*(1-ease((u-1.14)/.55));
  const look=ease(u/.5)*(1-ease((u-floorTime+.36)/.36));
  const target=made?433:411, floorX=made?410.5:395.8;
  // Bring the ball back toward the forehead so it clears the front rim.
  const releaseX=home-8;
  // Finish the push with the same velocity as the free-flight parabola.
  // A short cubic correction leaves the start of the lift unchanged.
  const flight=rim-release;
  const push=Math.max(0,1+(u-release)/.16);
  const lead=u<release?(u-release)*push*push:0;
  const pushX=lead*(target-releaseX)/flight;
  const pushY=lead*(-21/flight-250*flight);
  const catchTime=floorTime+Math.sqrt(30/250);
  let x,y;
  if(u<release){
    x=home-5*pose-3*reach+pushX;
    y=260-10*pose-30*reach+pushY;
  }else if(u<rim){
    const a=(u-release)/(rim-release);
    x=releaseX+(target-releaseX)*a;
    y=220-21*a-250*(rim-release)**2*a*(1-a);
  }else if(u<floorTime){
    // Back iron redirects a make down through the net; front rim kicks it up.
    const a=(u-rim)/(floorTime-rim);
    x=target+(floorX-target)*a;
    y=199+91*a-250*(floorTime-rim)**2*a*(1-a);
  }else{
    // Both returns rise to the palm at the same gravity. A shorter
    // rebound leaves a brief hold, not a second fall before the catch.
    const a=Math.min(1,(u-floorTime)/(catchTime-floorTime));
    x=floorX+(home-floorX)*a*(2-a);
    y=260+30*(1-a)**2;
  }
  const netTime=(u-rim-.04)/.28;
  const net=made&&netTime>0&&netTime<1?Math.sin(Math.PI*netTime)**2:0;
  return {group,start,x,y,hit:Math.floor(start)+(u>=floorTime?Math.round(end*1.42):0),rim:group+(u>=rim?1:0),
    u,end,floorTime,catchTime,pushX,pushY,made,pose,reach,look,net,spin:cycle*1.1-Math.PI*2*ease((u-.42)/(catchTime-.42))};
}

// Six attempts per card. Reconstruct the marks from the same seed on
// both renderers. A miss must visibly kick away (a make clear the net)
// before the scorer reacts; the pencil arrives later still.
function practiceAt(cycle,seed,shot){
  const slot=shot.group%6,base=shot.group-slot;
  const age=(cycle-shot.start)/1.42-(shot.made?1.53:1.62);
  const ramp=(at,len)=>{const v=Math.min(1,Math.max(0,(age-at)/len));return v*v*(3-2*v)};
  const mark=ramp(.73,.27),write=ramp(.38,.35)-ramp(1.05,.41);
  const until=(shot.group%12===5?possessions[6]:160)-cycle%160;
  const turn=slot===5?Math.max(0,Math.min(1,1-until/1.38)):0;
  let marks=0;
  const count=slot+Number(mark>0);
  for(let j=0;j<count;j++)if(resultAt(seed,base+j,2)<.66)marks|=1<<j;
  return {slot,count,marks,turn,mark,write,react:ramp(.09,.23)-ramp(.42,.38)};
}

// Midpoint of two equal links. Knees and elbows bend in opposite directions.
function joint(x,y,tx,ty,length,side){
  const dx=tx-x,dy=ty-y;
  const bend=side*Math.sqrt(Math.max(0,length*length/(dx*dx+dy*dy)-.25));
  return [x+dx*.5-dy*bend,y+dy*.5+dx*bend];
}

function shootingPose(cycle,shot){
  const {u=-1,pose,reach,look,floorTime=0}=shot;
  const ease=v=>{const f=Math.max(0,Math.min(1,v));return f*f*(3-2*f)};
  const release=ease((u-.70)/.14);
  const follow=release*(1-ease((u-1.02)/.45));
  const drive=ease((u-.35)/.37)*(1-ease((u-.90)/.52));
  const gather=pose*(1-drive)*(1-release);
  const low=(1+Math.cos(2*Math.PI*cycle))*.5;
  const returning=u>1&&u<shot.end;
  const tracking=returning?ease((u-floorTime)/(shot.catchTime-floorTime)):0;
  const dip=returning?ease((u-1.20)/.49)*(1-tracking):low*(1-pose);
  const x=-3-2*dip-3*gather+4*drive,y=-28+3*dip+4*gather-3*drive;
  const clear=returning&&!shot.made?ease((u-1.63)/.38)*(1-tracking):0;
  const sx=x+7+3*dip-9*drive-9*clear,sy=y-19+2*dip;
  function armAt(a,b,hx,hy){
    // Keep a slight bend even at full extension. The wrist follows the
    // shoulder back down rather than stretching past the reach of the arm.
    const k=Math.min(1,29.85/Math.hypot(hx-a,hy-b));
    const x=a+k*(hx-a),y=b+k*(hy-b);
    return [a,b,...joint(a,b,x,y,15,1),x,y];
  }
  // During the gather the wrist travels around the ball, from the
  // dribbling side to the underside. Do not chase it after it leaves.
  const lift=pose*(1-ease((u-1.02)/.44));
  const cradle=pose*(1-ease((u-.84)/.55));
  const angle=-2.08-1.65*cradle-.28*reach;
  // Let the ball roll toward the fingertips during the final push.
  const cx=29.9-5*pose-3*reach+.48*(shot.pushX??0);
  const cy=-39-10*pose-30*reach+.48*(shot.pushY??0);
  // Lead the rebound instead of copying the abrupt floor collision.
  const drop=returning?15*ease((u-floorTime+.34)/.34)*(1-tracking):15*dip;
  const wx=cx-19*clear+11*Math.cos(angle)+1.2*follow+(shot.x-402.9)*(returning?tracking:0);
  const wy=cy+11*Math.sin(angle)+drop-3*follow;
  // While touching the ball the hands lead. In free motion, interpolate
  // shoulder and elbow angles instead: a falling shoulder must not pull
  // the arm backwards across the face to reach a fixed point in the air.
  function swing([a,b,ex,ey,hx,hy],amount,upper,lower,forearm=amount){
    const first=Math.atan2(ey-b,ex-a),second=Math.atan2(hy-ey,hx-ex);
    const t=first+(upper-first)*amount,r=second+(lower-second)*forearm;
    const x=a+15*Math.cos(t),y=b+15*Math.sin(t);
    return [a,b,x,y,x+15*Math.cos(r),y+15*Math.sin(r)];
  }
  const hold=ease((u-.73)/.10)*(1-ease((u-1.37)/.32));
  const lower=ease((u-1.02)/.55);
  const arm=swing(armAt(sx-2+1.25*drive,sy+1-1.45*drive,wx,wy),hold,-.52+1.02*lower,-.92+.47*lower);
  // The guide hand opens away from the ball first. Never tuck the elbow
  // behind the torso: both upper arms have to read in profile.
  const gatherTime=shot.prepare??u;
  const help=ease((gatherTime+.10)/.36)*(1-ease((u-.72)/.52));
  const elbowRest=1-ease((u-.05)/.21)*(1-ease((u-.70)/.38));
  const handRest=1-ease((gatherTime+.1)/.35)*(1-ease((u-.74)/.54));
  // Open the chest to shield the dribble, then bring the far shoulder
  // forward with the catch. The idle hand stays around hip height.
  const guard=sx-2.5+7.5*help-.5*drive;
  const guide=swing(armAt(guard,sy+1-.85*help,cx-.5,cy+9),
    elbowRest,1.558,.54-.06*dip,handRest);
  function wrist([,,ex,ey,hx,hy],angle){
    const forearm=Math.atan2(hy-ey,hx-ex);
    return forearm+Math.max(-.7,Math.min(.7,angle-forearm));
  }
  return {hip:[x,y],shoulder:[sx,sy],heel:3*drive,arm,guide,
    eyes:(.12+.16*dip)*(1-look)-.25*look,
    palm:wrist(arm,.16-.66*lift+.49*follow),curl:.8+1.15*follow,
    farPalm:wrist(guide,1.32-2.5*help)};
}

// Keep the heel behind the hip during recovery. Raising it straight
// up while passing under the pelvis folds the knee almost completely.
function runStep(phase,stride){
  const u=Math.max(0,(phase-.36)/.64),wave=Math.sin(Math.PI*u);
  const heel=wave*wave;
  return {x:stride*(.18-phase+u*u*(3-2*u))-5.6*heel*(1.5-u),
    lift:6.25*heel*(1.65-1.3*u)+(2.4+1.4*(1-u)**3)*wave,tilt:.84*heel*(1.5-1.5*u)};
}

// Two illustrated street-level views. Stage coordinates follow the lobby poster.
// A counter's customers follow the same clock whether or not the stall is
// visible. One visit includes the walk out from behind the stall and back.
function marketShifts(zone){
  const rnd=n=>{const a=Math.sin(384*zone+n*17.91+7)*15437.82;return a-Math.floor(a)};
  const visits=[[],[]],period=[];
  // Separate clocks prevent neighbouring stalls from resetting together.
  for(let side=0;side<2;side++){
    let at=0;
    for(let n=0;n<12;n++){
      const index=n*2+side,stand=at+6.12+1.06*rnd(index+94);
      const browse=n>0&&(index+zone*3)%7===4;
      const wait=rnd(index+175);
      const delay=wait>.56?.84:0;
      const leave=stand+(browse?3.6:7.8)+wait*(browse?2.2:3.9);
      const end=leave+6.05+1.23*rnd(index+126);
      visits[side].push({at,stand,leave,end,id:(index*5+zone*7+16)%31,browse,wait,delay});
      at=end+1.6+5.16*rnd(index+218);
    }
    period.push(at);
  }
  const offset=[12.65,8.9,0,18.3][zone];
  return {visits,period,offset:[offset,offset-6.6-1.6*rnd(9)]};
}
function marketTime(schedule,side,t){
  const length=schedule.period[side];
  return (t+schedule.offset[side]+length)%length;
}
const marketClamp=v=>Math.min(1,Math.max(0,v));
function marketEase(v){const f=marketClamp(v);return f*f*(3-2*f)}
// The mouth of each side street is behind the stall upright (local x=89).
// Turn in the open, then stay in front of the counter (its base is y=347).
function marketRoute(n){
  if(n<6)return [63.6+9.9*n,353-10*marketEase(n/6)];
  if(n>=10)return [123-10.8*(n-10),309-4*marketEase((n-10)/6)];
  const a=(n-6)*Math.PI/4;
  return [123+17*Math.sin(a),326+17*Math.cos(a)];
}
const cashContact=3.35, mealContact=7.1;
function serviceAt(shifts,side,t){
  const time=marketTime(shifts,side,t);
  const v=shifts.visits[side].findLast(v=>time>=v.at);
  if(!v||time>=v.end)return null;
  const before=time<v.stand,after=time>=v.leave;
  const s=10*marketClamp((time-v.stand)/(v.leave-v.stand));
  // Integrated acceleration and braking. Stops use double support, not
  // a frozen mid-stride sprite. Distance, not time, drives the feet.
  const u=before?(v.stand-time)/(v.stand-v.at):after?(time-v.leave)/(v.end-v.leave):0;
  const ramp=.17;
  const d=(u<ramp?u*u/(2*ramp):u>1-ramp?1-ramp-(1-u)**2/(2*ramp):u-ramp/2)/(1-ramp);
  const stride=16*d,steps=12*d,step=Math.round(steps);
  const phase=step===0?steps*2:step===12?1+2*(steps-12):steps-step+.5;
  const [x,y]=marketRoute(stride),scale=.83+.55*(y-285)/68;
  const turn=marketEase((s-8.94)/1.06);
  const facing=(2*turn-1)*(1-2*marketEase((stride-6)/4));
  const walk=Math.sin(Math.PI*phase)**2;
  function foot(side){
    const swing=(step%2===0)===(side>0);
    const a=Math.max(0,step-1),b=Math.min(12,step+1);
    const mark=swing?a+(b-a)*marketEase(phase):step;
    const [fx,fy]=marketRoute(mark*4/3);
    return {x:fx+side*3,y:fy-(swing?5*walk*scale:0),swing};
  }
  const rise=(at,end)=>marketEase((s-at)/(end-at));
  const beat=(a,b,c,d)=>rise(a,b)-rise(c,d);
  const point=v.browse?beat(.7+v.wait,2.5,3.55,5.9):beat(.46+v.wait*.45,1.28+v.wait*.45,1.86,2.42);
  const nod=v.browse?beat(2.51,3.72,4.15,5.44):beat(1.42+v.wait*.45,1.91+v.wait*.45,2.4,2.87);
  // Some customers fish for change while the first portion is prepared.
  const delay=v.delay;
  const pay=v.browse?0:beat(2.46+delay,cashContact+delay,3.48+delay,4.21+delay);
  const take=v.browse?0:beat(2.73+delay,cashContact+delay,3.48+delay,4.23+delay);
  const cook=v.browse?0:delay?beat(2.46,3.13,3.9,4.6):beat(4.12,4.68,5.6,6.15);
  const give=v.browse?0:beat(5.68,mealContact,7.38,8.21);
  const reach=v.browse?0:rise(7.14,7.91);
  const carry=v.browse?0:rise(8,8.94);
  const swing=Math.sin(steps*Math.PI)*Math.min(1,steps,12-steps);
  const lean=1.7*facing-1.3*point-2*(reach-carry);
  const hip=y-(33.3-.9*walk)*scale;
  const shoulder=hip-20*scale;
  const cx=x+(lean+2*facing)*scale;
  const pocket=[x+facing*5*scale,hip-2*scale];
  const mix=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f];
  const rest=[x+(5*facing-7*swing)*scale,hip-2*scale];
  const chef=[27,265];
  // The coin and food each have one position, even during the transfer.
  // Leave the meal supported on the ledge until the customer's hand arrives.
  const change=s<cashContact+delay?mix(pocket,[35,273],pay):mix(chef,[35,273],take);
  const serve=rise(5.68,mealContact);
  let meal=mix([16,278],[34,279],serve);
  meal[1]-=23*Math.sin(serve*Math.PI);
  const held=[x+facing*14*scale,hip-6*scale];
  meal=mix(meal,held,carry);
  meal[1]-=5*Math.sin(carry*Math.PI);
  const handoff=[meal[0]+5*(1-carry)-3*facing*carry,meal[1]-2];
  const buying=mix(mix(rest,[40,256],point),[37,274],pay);
  const hand=mix(buying,handoff,reach);
  const vendor=mix(chef,[33,272],take);
  const grip=mix([meal[0]-5,meal[1]-3],chef,rise(7.38,8.21));
  return {v,s,x,y,scale,stride,step,facing,walk,swing,foot,lean,hip,shoulder,cx,
    point,nod,cook,give,take,reach,carry,hand,change,meal,
    vendor:s<4.3+delay||v.browse?vendor:mix(chef,grip,rise(4.3+delay,5.68)),
    coin:!v.browse&&s>2.46+delay&&s<4.23+delay,food:!v.browse&&s>=5.68};
}
function marketContacts(shifts,t,dt,emit){
  for(const zone of [0,1,3]){
    const schedule=shifts[zone];
    for(let side=0;side<2;side++){
      const time=marketTime(schedule,side,t);
      const v=schedule.visits[side].findLast(v=>time>=v.at);
      if(!v||v.browse||time<v.stand||time>=v.leave)continue;
      for(const beat of [cashContact+v.delay,mealContact]){
        const at=v.stand+(v.leave-v.stand)*beat/10;
        if(time>=at-1e-9&&time-dt<at-1e-9)emit({kind:beat===mealContact?'serve':'cash',
          angle:(zone*512+(side?158:-158))*Math.PI/1024});
      }
    }
  }
}

export function startTaiwan(canvas, motion, market, camera, ready, ring) {
  // A worker only needs the actor painter, not the page or camera.
  const surface=()=>canvas?document.createElement('canvas'):new OffscreenCanvas(1,1);
  const poster=canvas&&document.querySelector('.feature-poster');
  const layer=canvas&&surface();
  const shifts=market?[marketShifts(0),marketShifts(1),null,marketShifts(3)]:null;
  const projection=market&&surface();
  const sphere=market&&marketSphere(projection,camera);
  const screen=sphere&&canvas.getContext('2d',{alpha:false});
  if(sphere)ready();
  let sector=0, tileWidth;
  const behind=(x,margin)=>x+margin<0||x-margin>tileWidth;
  const live=sphere?null:canvas?.getContext('2d',{alpha:false,willReadFrequently:!market});
  const campus=ring?.landmarks(live,true);
  const circuit=2208, origin=circuit/2-280;
  const background=layer?.getContext('2d',{alpha:false,willReadFrequently:!market});
  const {sin,cos,PI,floor}=Math, tau=2*PI;
  let c,seed,t=0,frame=0,last=0,due=0,key='';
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
  const complexions=['#e7a36d','#b97655','#efba87','#d78e62'];
  const gripX=15.4,gripY=-39;
  const marketBob=pace=>1.1*(1-cos(2*pace));
  const playerSkin='#edac75';

  // The two sides of a joint overlap under one continuous contour.
  // Only the outside edge is shaded; the wrist and palm share a base.
  function taper(color,x,y,u,v,r,q){
    const dx=u-x,dy=v-y,d=Math.hypot(dx,dy)||1;
    const a=dy/d,b=-dx/d;
    path(color,0,x+a*r,y+b*r,u+a*q,v+b*q,u-a*q,v-b*q,x-a*r,y-b*r);
    oval(x,y,r,r,color);
    oval(u,v,q,q,color);
  }
  function forearm(skin,ex,ey,hx,hy,w=1){
    taper(skin,ex,ey,hx,hy,2*w,1.38*w);
    oval(hx,hy,2.48*w,1.98*w,skin,Math.atan2(hy-ey,hx-ex));
  }
  function person(x,y,k,i,pace,action='walk',dir=1,strideLength=72,jumpHeight=0,rest=0,load=0,pose=null) {
    const child=!market, run=action==='run', skip=action==='skip';
    const step=skip?0:sin(pace);
    const lift=Math.max(0,sin(pace));
    const jump=market?(action==='vendor'?0:marketBob(pace)):skip?lift*jumpHeight-load:
      run?-1.2-1.55*cos(2*pace-2.26):.65-.85*cos(2*pace-.5);
    const skin=complexions[i%4],hair=['#432c26','#201c29','#543233','#292233','#211522'][(i*3+Math.floor(i/4))%5];
    const cloth=child&&i%2===0?'#fff8db':shirts[i%7];
    const waist=child?-24:-31, shoulder=waist-(child?16:21);
    if(pose){
      // Only the rigid art is cached. Arms, planted shoes, gaze and the
      // lean toward the ledge are solved at this exact instant.
      const key=action+i;
      const upper=sprite(key+'body',48,56,()=>{
        c.scale(2,2);c.translate(12,56);shirt(0);
      });
      const front=Math.abs(dir)<.58;
      const face=sprite(key+(pose.back?'back':front?'front':'profile'),64,64,()=>{
        c.scale(2,2);
        if(pose.back){
          oval(16,16,9,10,hair);oval(16,20,7,6,hair);
          if(i%4===1)oval(16,24,4,7,hair);
        }else head(16,24,front);
      });
      const dx=pose.lean;
      c.save();c.translate(x,y);c.scale(k,k);
      path(skin,5,dx,shoulder+3,dx,shoulder-6);
      c.save();c.translate(0,waist);c.transform(1,0,-dx/21,1,0,0);
      c.drawImage(upper,-12,-25,24,28);c.restore();
      c.translate(dx,shoulder);c.scale(dir<0?-1:1,1);c.rotate(pose.tilt);
      c.drawImage(face,-16,-24,32,32);c.restore();return;
    }
    c.save();c.translate(x,y);c.scale(dir*k,k);
    // Keep the shadow on the court. The airborne shoes lose contact,
    // while the shadow spreads and softens beneath them.
    if(skip){c.save();c.globalAlpha*=1-.56*lift}
    oval(0,0,market?16:skip?13+4*lift:21,3,market?'#130e22aa':'#45374755');
    if(skip)c.restore();
    c.translate(0,-jump);
    function rope(){
      const wrist=waist+1+2*sin(pace);
      // Solve the cubic midpoint relative to the shoes, not the rising waist.
      // At the bottom of a turn, the rope just clears the soles and skims the court.
      const sweep=sin(pace),bottom=jump-1;
      const mid=wrist+(sweep>0?sweep*(bottom-wrist):48*sweep);
      const control=(4*(mid+rest*(bottom-mid))-wrist)/3;
      c.beginPath();c.moveTo(-15+2*cos(pace),wrist);
      c.bezierCurveTo(-38,control,38,control,15+2*cos(pace),wrist);
      c.strokeStyle='#fef3a0';c.lineWidth=1.8;c.stroke();
    }
    if(skip&&cos(pace)<0)rope();
    for(const s of [-1,1]) {
      let tilt=0;
      let stride=s*step, knee=stride*5+3, foot=stride*8+s*3;
      let fy=jump-5*Math.max(0,-cos(pace)*s);
      if(action==='walk'||(market && action!=='vendor')){
        const phase=(pace/tau+(s<0?.5:0))%1;
        const u=Math.max(0,(phase-.56)/.44);
        foot=strideLength*(.28-phase+u*u*(3-2*u));
        fy=jump-5*sin(PI*u)**2;
        if(market){
          // The sole stays down through stance. Solve the trouser leg from
          // the moving hip and ankle; the heel clears before the toes.
          const hip=s*1.35,dx=foot-hip,dy=fy-3-waist;
          const bend=Math.sqrt(Math.max(0,15.6**2/(dx*dx+dy*dy)-.25));
          const kx=hip+dx*.5+dy*bend,ky=waist+dy*.5-dx*bend;
          const trouser=s<0?'#201c31':i%2?'#323047':'#33364d';
          path(trouser,5.2,hip,waist,kx,ky,foot,fy-3);
          path(trouser,6.6,hip,waist,hip+.8*(kx-hip),waist+.8*(ky-waist));
          const toe=sin(PI*u)**2*cos(PI*u)*3;
          const leather=['#493445','#ab7756','#806366','#43475a'][i%4];
          path(leather,3.5,foot-1,fy-2,foot+3.8,fy-2+toe);
          path(s<0?'#7f6666':'#d4a686',1.1,foot-2,fy-.6,foot+4.6,fy-.6+toe);
          continue;
        }
      }else if(run){
        // Plant for 36% of a stride, then fold the heel and drive the knee.
        const phase=(pace/tau+(s<0?.5:0))%1;
        const leg=runStep(phase,strideLength);
        foot=leg.x;fy=jump-leg.lift;tilt=leg.tilt;
      }else if(skip){
        foot=s*4;fy=Math.min(0,jump)-lift*2;knee=s*(4+lift+load*.65);
      }
      if(child&&(run||action==='walk')){
        // Solve two equal leg segments from planted ankle to hip.
        const hip=s*1.8,dx=foot-hip,dy=fy-3-waist;
        const bend=Math.sqrt(Math.max(0,(run?13:12.5)**2/(dx*dx+dy*dy)-.25));
        const kx=hip+dx*.5+dy*bend,ky=waist+dy*.5-dx*bend;
        path('#61342daa',5.6,hip,waist,kx,ky,foot,fy-3);
        path(skin,5.1,hip,waist,kx,ky);
        taper(skin,kx,ky,foot,fy-3,2.55,1.88);
        path('#233f6a',7,hip,waist,hip+.74*(kx-hip),waist+.74*(ky-waist));
        path(i%3?'#fff2ce':'#30334b',3.8,foot-1,fy-2,foot+4*cos(tilt),fy-2+4*sin(tilt));
        continue;
      }
      if(skip){
        const mid=(waist+fy-3)*.5;
        path('#61342daa',5.65,knee,mid,foot,fy-3);
        taper(skin,knee,mid,foot,fy-3,2.65,2);
        path('#233f6a',7,s*3,waist,knee,mid-1);
        path(i%3?'#fff2ce':'#30334b',3.8,foot-1,fy-2,foot+3,fy-2);
        continue;
      }
      path(child?skin:'#21233c',5,s*3,waist,knee,waist*.48,foot,fy-3);
      path(child?'#233f6a':'#342a42',7,s*3,waist,knee,waist*.56);
      path(i%3?'#fff2ce':'#30334b',3.8,foot-1,fy-2,foot+3,fy-2);
    }
    const walking=action==='walk'||action==='umbrella';
    const lean=run?4+i%3+.75*sin(2*pace-.32):skip?.55*cos(pace)+.38*load:
      walking?.75+.48*sin(2*pace-.45):0;
    // Lead each arm with the same shoulder; the opposite hip comes forward.
    const roll=run?1.46:walking?.95:0;
    const twist=-roll*cos(pace+.12);
    function sleeve(sx,sy,ex,ey,hx,hy){
      if(child)path('#61342daa',4.75,sx,sy,ex,ey,hx,hy);
      path(skin,4.15,sx,sy,ex,ey);
      forearm(skin,ex,ey,hx,hy);
      taper(cloth,sx,sy,sx+.56*(ex-sx),sy+.56*(ey-sy),3.65,2.84);
    }
    function swingArm(s){
      // Swing from the shoulder, with the forearm trailing the upper arm.
      const sx=lean+s*(2+twist),sy=shoulder+2-.5*s*twist;
      const swing=-s*cos(pace-.18);
      const upper=(run?.83:.51)*swing-(run?.46:.12);
      const lower=upper+(run?1.45:.38)+.16*s*sin(pace);
      const ex=sx+10*sin(upper),ey=sy+10*cos(upper);
      const hx=ex+10*sin(lower),hy=ey+10*cos(lower);
      sleeve(sx,sy,ex,ey,hx,hy);
    }
    path(skin,5,lean,shoulder+2,lean-.35*twist,shoulder-5);
    if(run||walking)swingArm(-1);
    if(child&&run){
      const jersey=sprite('jersey'+i,72,72,()=>{
        c.scale(3,3);c.translate(12,44);shirt(0);
      });
      c.save();c.translate(0,waist);c.transform(1,0,-lean/16,1,0,0);
      c.drawImage(jersey,-12,-20,24,24);c.restore();
    }else shirt(lean);
    for(const s of [-1,1]) {
      if(action==='vendor'&&s===-1)continue;
      if(run||walking){
        if(s===1){
          if(action==='umbrella'){
            // Fixed grip, bent elbow below it. Draw the sleeve only to mid-arm.
            sleeve(lean+2+.4*twist,shoulder+2,5+.55*twist,-38,gripX,gripY);
          }else swingArm(s);
        }
        continue;
      }
      const pump=s*cos(pace+.32);
      const ex=market?4*s-pump*5:skip?11*s:run?lean+3*s-10*pump:lean+4*s-step*s*5;
      const hx=market?ex+3-pump*4:skip?15*s+2*cos(pace):ex+(run?8-3*pump:2);
      const hy=market?waist+1-3*pump*pump:skip?waist+1+2*sin(pace):waist+(run?-9+6*pump:1);
      const ax=lean+s*5,ay=shoulder+2;
      const elbow=skip?ex+.85*s*sin(pace-.4):ex;
      sleeve(ax,ay,elbow,shoulder+11+(skip?sin(pace-.4):0),hx,hy);
      if(skip)path('#fff3cb69',1.3,hx-1.3,hy-.5,hx+1.5,hy-.9);
    }
    // Cache only rigid features. The ponytail, limbs, rope and ball retain
    // their continuous phase, including at full zoom.
    if(child){
      if(i%4===1)oval(lean-10,shoulder-7,4,7,hair,.45*sin(pace));
      const face=sprite('head'+i+action,96,96,()=>{
        c.scale(3,3);head(16,24);
      });
      c.save();c.translate(lean,shoulder);
      c.rotate(run?.046*sin(2*pace-.8):skip?.028*sin(pace-.65):0);
      c.drawImage(face,-16,-24,32,32);c.restore();
    }else if(sphere&&k>1.5&&i%4!==1){
      // Share rigid profiles with the queue. Ponytails still swing freely.
      const face=sprite('guest'+i+'profile',64,64,()=>{
        c.scale(2,2);head(16,24);
      });
      c.drawImage(face,lean-16,shoulder-24,32,32);
    }else head(lean,shoulder);
    if(skip&&cos(pace)>=0)rope();
    c.restore();

    function shirt(lean){
      path(cloth,0,-8,waist+1,lean-7,shoulder,lean+5,shoulder-2,9,waist+1);
      path('#29183145',0,-8,waist+1,lean-7,shoulder,lean-2,shoulder+2,-2,waist);
      path('#fff6d6aa',1.15,lean-4,shoulder+1,lean,shoulder+4,lean+4,shoulder);
      path('#191e443d',1.3,-6,waist-3,0,waist-5,6,waist-3);
      if(child){
        box(lean,shoulder+6,5,2,'#22619a');
        box(-7,waist-1,15,2,'#274769');
      }else if(action==='vendor'){
        path('#f3dbac',1.6,-5,shoulder,0,shoulder+7,5,shoulder);
        box(-5,shoulder+7,11,14,'#28344b');box(-3,shoulder+13,7,4,'#ae6e43');
      }else if(i%3===2)path('#412e3c',2,-6,shoulder,6,waist);
      if(child&&run){
        const a=lean-5;
        box(a,shoulder+4,10,8,'#f8ecd7');
        // Small racing bibs move with the torso, not the runner's feet.
        box(a,shoulder+4,10,2,i%2?'#209197':'#eb5335');
        for(let j=0;j<3;j++)box(a+1+j*3,shoulder+7,1+(i+j)%2,4,'#243853');
      }else if(market&&action!=='vendor'){
        if(i%5===1){
          path('#65283d',4,-6,shoulder+1,2,shoulder+4,7,shoulder+1);
          path('#e78545',3,-4,shoulder+2,-8,shoulder+10,-6,shoulder+15);
        }else if(i%5===2){
          path('#fffedd8a',1.5,-4,shoulder+7,6,shoulder+7);
          path('#fffedd8a',1.5,-5,shoulder+11,6,shoulder+11);
        }
      }
      if(market&&action!=='vendor'&&i%3===0){box(-10,shoulder+4,12,16,'#321e31');box(-8,shoulder+6,8,5,'#9c5a45');}
    }
    function head(lean,shoulder,front=false){
      const cy=shoulder-8;
      if(skip||front){
        // Both handles face the camera, so keep the face over the chest.
        oval(lean,cy-2,9,9,hair);
        for(const s of [-1,1])oval(lean+s*7.1,cy+2,1.7,2,skin);
        oval(lean,cy+1,7.3,8,skin);
        oval(lean-3,cy-5,5.4,3.3,hair,-.42);
        oval(lean+4,cy-5,4.6,3,hair,.48);
        if(i===3)for(let j=-2;j<=2;j++)oval(lean+j*3.4,cy-8+j*j*.6,3,3.4,hair);
        for(const s of [-1,1])oval(lean+s*3,cy+1.6,.95,1.35,'#302030');
        path('#8e433d',1,lean-2,cy+5,lean,cy+5.7,lean+2,cy+5);
        return;
      }
      oval(lean,cy,8,9,skin);
      oval(lean-2,cy-5,8.7,5.6,hair,-.18);
      oval(lean-6,cy+1,3,5,hair);
      if(market&&i%4===1)oval(lean-10,cy+1,4,7,hair,.45*sin(pace));
      if(child&&i%3===0){
        const cap=['#d94135','#1d75b4','#f99829'][Math.floor(i/3)%3];
        oval(lean,cy-6,9,5,cap);box(lean,cy-5,13,2,cap);
        path('#ffefd8aa',1,lean-3,cy-10,lean+1,cy-8,lean+1,cy-5);
        oval(lean+5,cy-7,1.7,1.7,'#fff1dc');
      }else if(i%5===3){
        for(let j=-2;j<=2;j++)oval(lean+j*3.4,cy-9+j*j*.6,3,3.4,hair);
      }else if(i%5===4){
        oval(lean-7,cy-10,4.8,4,hair);
        path('#f8a267',1.6,lean-10,cy-7,lean-5,cy-9);
      }else path('#edc1a440',1.4,lean-7,cy-6,lean-2,cy-9,lean+4,cy-8);

      oval(lean-2,cy+2,1.9,2.2,skin);
      oval(lean+7,cy+3,1.65,1.3,skin);
      path(hair,1.2,lean+3,cy-.8,lean+6,cy-1.2);
      oval(lean+5,cy+1,1,1.35,'#302030');
      path('#8e433d',1,lean+3,cy+5,lean+5,cy+5.6,lean+6,cy+5);
      if(market&&i%4===2)path('#153046',1.15,lean-2,cy,lean+8,cy,lean+7,cy+3,lean+3,cy+3,lean+3,cy);
      if(action==='vendor'){oval(lean,cy-5,9,4,'#fae2ba');box(lean-8,cy-6,16,2,'#d84a35');}
      if(market)path('#ffba6588',1.4,lean+6,cy-7,lean+8,cy-3,lean+8,cy);
    }
  }

  function school() {
    box(-2400,-1600,4800,4200,ramp(-170,280,'#3184bc','#8bd4ed','#ffe6aa'));
    glow(460,28,158,'#fffebcb0');
    for(let i=0;i<65;i++){
      const x=rand()*(circuit-170)-origin+55,y=rand()*170-48;
      const size=.32+.58*cos(i*4.12)**2,wide=1.6-.62*size;
      for(let j=0;j<6;j++){
        const bulge=sin(j*.63);
        oval(x+j*13*wide,y-size*bulge*11,10+rand()*22,3+size*(5+rand()*14),
          j===0||j===5?'#d3e8f36b':'#fffefa8c');
      }
    }
    // Windows are lit from different sides under the corridor roof.
    for(let j=0;j<2;j++)for(let i=-1200;i<1500;i+=2){
      const r=tau*(i+origin)/circuit;
      const y=126+j*18+17*sin((5+j)*r+j)+8*sin(11*r+j)+3*cos(29*r)+rand()*2;
      box(i,y,3,110,j?'#558f80':'#6798a4');
      box(i,y,3,9+5*cos(17*r+j),sin(6*r+j)>.1?'#ffedc042':'#15426231');
    }
    // Tile-faced classrooms, open corridors, rails and the clock tower.
    box(-800,140,2200,106,'#b96044');
    for(let f=0;f<3;f++){
      const y=143+32*f;
      for(let i=-760;i<1400;i+=46){
        box(i,y,44,24,'#683d39');box(i+3,y+2,34,18,'#386778');
        for(let a=0;a<4;a++){box(i+4+a*8,y+3,6,14,rand()<.35?'#82b3b1':'#345262');}
        if((i+760)%138===0){
          path('#ffe5b755',0,i+3,y+2,i+20,y+2,i+7,y+16,i+3,y+16);
          box(i+26,y+5,9,10,'#fff2bd');box(i+27,y+7,6,2,'#e8824f');
        }
        box(i+39,y,5,28,'#f7d099');box(i,y+19,46,8,'#f7be81');
        for(let a=0;a<7;a++)box(i+a*6,y+14,1,6,'#eed9b7');
      }
      box(-800,y-5,2200,5,'#ffe7ae');box(-800,y,2200,4,'#542c305e');
      box(-800,y+13,2200,1.5,'#ffeece');
    }
    for(let x=-630;x<1240;x+=184){
      const y=147+(Math.abs(x)%3)*32;
      box(x,y,33,16,'#492e39');box(x+1,y+1,30,13,'#235d60');
      for(let j=0;j<5;j++)box(x+3+j*5,y+3,3,6,j%2?'#ffd772':'#ef9364');
      box(x,y+12,33,3,'#a6593a');
    }
    for(const x of [237]) {
      box(x-43,112,86,128,'#d5784d');box(x-32,120,64,117,'#ffdb9c');
      path('#834638',0,x-56,114,x,85,x+56,114);
      path('#ffca80',4,x-54,112,x,84,x+54,112);
      oval(x,138,17,17,'#764636');oval(x,138,14,14,'#fff8d6');
      for(let j=0;j<12;j++)oval(x+12*sin(j*tau/12),138-12*cos(j*tau/12),1,1,'#78452a');
      for(let j=-4;j<=4;j++)box(x+j*10,114,7,3,'#512c31');
      path('#29374d',2,x-8,134,x,138,x+4,129);
      text('陽光國小',x,179,16,'#783d2a');
      box(x-21,192,42,47,'#435963');oval(x,194,21,11,'#435963');box(x-1,190,2,50,'#d59b6b');
    }
    box(-2400,236,4800,2400,ramp(236,500,'#a8cd56','#4f934d','#31604a'));
    for(let x=50-origin;x<circuit-origin-50;x+=35+rand()*34){
      if(x>172&&x<300)continue;
      const h=45+rand()*54;
      box(x,244-h,6,h,'#6c5030');
      for(let j=0;j<65;j++){
        const a=rand()*tau,r=rand()*33;
        oval(x+cos(a)*r,253-h+sin(a)*r,5+rand()*9,5+rand()*6,
          ['#205d49','#347747','#589338','#8ab940','#c3d657'][Math.min(4,floor((1-sin(a))*1.6+rand()*1.5))]);
      }
    }
    // One tree straddles the atlas edge, hiding the ends of the corridors.
    for(const x of [-origin,circuit-origin]){
      box(x-4,151,8,95,'#6c5030');
      for(let i=0;i<32;i++)oval(x+33*cos(i*3),145+32*sin(i*4),20,18,['#205d49','#427847','#88ae46'][i%3]);
    }
    box(-1900,251,3800,66,'#599e84');
    for(const y of [255,311])box(-1800,y,3600,2,'#fff5c8');
    for(const x of [427]){
      oval(x,286,78,20,'#ea9560');
      box(x,176,5,116,'#264b5c');box(x-33,170,66,43,'#e8f3d8');
      box(x-30,173,60,37,'#87b3ae');box(x-14,187,28,22,'#fff9db');box(x-11,190,22,17,'#79a0a9');
      // The near rim and mesh are drawn with the actors, in front of a make.
      oval(x,208,16,3,'#b74025');
    }
    box(-2300,321,4600,122,ramp(321,443,'#cf6340','#eb8751','#ae463b'));
    for(let i=0;i<5;i++)box(-2300,322+7*i*i,4600,2,'#fff3ce');
    for(let i=-7;i<=7;i++){
      const x=280+i*circuit/15;
      path('#fff3ce',2,x,322,x+27*sin(i*tau/15),435);
    }
    for(let i=0;i<3600;i++){
      const x=rand()*2400-1000,y=rand()*540+235;
      box(x,y,rand()*5,1,rand()>.5?'#ffec9e4a':'#431e2624');
    }
    for(let i=0;i<380;i++){
      const x=rand()*1800-640,y=rand()*350+450;
      path('#bbdb673d',2,x,y,x+6,y-6-rand()*10);
    }
  }
  // Index people by their place on an endless track, never by their
  // current screen slot. Keep the same identities across a resize.
  function track(count,speed,y,size,offset,run,center,half){
    const gap=circuit/count;
    const scroll=t*speed, bias=run?offset*93-390:-370;
    // An integral number of runners around the ring keeps runner identities
    // and planted feet continuous when the camera passes the rear meridian.
    for(let i=0;i<count;i++){
      const id=i+offset,seed=id*2.4+y;
      // Stretch out on a straight, ease back into the group. Bounded
      // offsets leave room for the next runner even at maximum stride.
      const surge=run?gap*(.10*sin(t*(.57+.04*(id%4))+seed)+.14*cos(seed)
        +.105*sin(t*(.18+.015*(id%7))+id*2)):18*sin(t*.5+i*3)+9*cos(t*.17+i);
      const distance=scroll+surge,raw=i*gap+bias+distance;
      const x=raw-circuit*Math.round((raw-center)/circuit);
      if(Math.abs(x-center)>half+size*32)continue;
      const k=size*(1+.065*sin(seed)),stride=run?62+5*cos(seed*1.7):36+4*cos(seed);
      const pace=((distance/(k*stride)+id*.618)%1+1)*tau;
      if(run&&y===405)contacts.push([id,floor(2*pace/tau),x]);
      if(run)person(x,y+2*sin(seed),k,id,pace,'run',1,stride);
      else walker(x,y+i%3*4,k,id,pace,false,1,stride);
    }
  }
  let shotSeed=canvas&&!market?Math.random()*1000:0;
  const stripActors=ring?.actorStrip('school',actors);
  let panorama;
  let dirty=false,contacts=[],previousContacts=new Map();
  function sounds(marks){
    const next=new Map();
    for(const [id,phase,x] of marks){
      next.set(id,phase);
      if(previousContacts.has(id)&&phase!==previousContacts.get(id)){
        const angle=(x-280)*tau/circuit;
        document.dispatchEvent(new CustomEvent(id==='ball'?'court-bounce':id==='rim'?'court-rim':'court-step',
          {detail:{angle,rope:id==='rope'}}));
      }
    }
    previousContacts=next;
  }
  function playground(animated){
    const partial=animated&&!dirty;
    dirty=false;
    c=live;
    const view=camera(),k=scale*view[2];
    const center=280+view[0]*circuit/4,half=Math.max(ox,canvas.width-ox)/k;
    // Paint under fractional image edges before compositing, so a row
    // of the previous frame cannot bleed into a tilted view.
    const top=oy-228*k+view[1]*canvas.height*.16*view[2];
    c.resetTransform();
    // On a fixed camera only the flags, court and track can change.
    // Clip at whole device pixels to avoid fractional stale edges.
    if(partial){
      c.save();c.beginPath();
      c.rect(0,Math.floor(top+60*k),canvas.width,Math.ceil(362*k)+2);c.clip();
    }
    if(view[2]===1&&panorama){
      const y=Math.round(top-220*k),end=y+panorama.height;
      if(!partial){
        if(y>0)box(0,0,canvas.width,y,'#3184bc');
        if(end<canvas.height)box(0,end,canvas.width,canvas.height-end,'#31604a');
      }
      ring.copyPanorama(c,panorama,ox-(center+origin)*k,y);
    }else{
      box(0,0,canvas.width,canvas.height,'#31604a');
      box(0,0,canvas.width,Math.max(0,top),'#3184bc');
      ring.ringView(c,view,circuit,circuit/2,228,ox,oy,scale,()=>{
        c.drawImage(layer,0,-220,circuit+1,1060);
      });
    }
    c.setTransform(k,0,0,k,ox-center*k,top);
    const near=x=>x-circuit*Math.round((x-center)/circuit);
    for(let q=1;q<=3;q++){
      const x=near(280+q*circuit/4);
      if(Math.abs(x-center)<half+220)campus(q,x,229,.9,t,view[2]===1&&k<1.8);
    }
    const strip=stripActors(c,frame,t,center,half,148,420,k,{key,w:circuit,shotSeed});
    const marks=strip?strip.contacts:actors(c,t,center,half);
    if(partial)c.restore();
    sounds(marks.filter(([,phase,x])=>Math.abs(x-center)<half));
  }
  function actors(target,seconds,center,half,layout){
    if(layout)shotSeed=layout.shotSeed;
    const prev=c,clock=t;
    c=target;t=seconds;contacts=[];
    track(26,24,251,.45,0,false,center,half);
    const front=280-circuit*Math.round((280-center)/circuit);
    if(Math.abs(front-center)<half+245){
      c.save();c.translate(front-280,0);court();c.restore();
    }
    track(13,113,347,1.05,2,true,center,half);
    track(10,156,405,1.38,3,true,center,half);
    c=prev;t=clock;
    return contacts;
  }
  function shooter(cycle,shot){
    const pose=shootingPose(cycle,shot);
    const {hip,shoulder,heel,eyes,arm,guide,farPalm}=pose;
    const [x,y]=hip,[sx,sy]=shoulder;
    const skin=playerSkin,navy='#233c66',cream='#fff5d8';
    c.save();c.translate(373,299);
    oval(1,0,21,3,'#45374755');
    // Both toes remain planted; the rear heel rolls off the court.
    for(const back of [false,true]){
      const ax=back?-11+heel:11,ay=back?-3-heel:-3;
      const hx=x+(back?-2:2);
      const [kx,ky]=joint(hx,y,ax,ay,15.5,-1);
      path('#793b2caf',6.6,kx,ky,ax,ay);
      taper(skin,hx,y,kx,ky,3.86,2.96);
      taper(skin,kx,ky,ax,ay,2.96,2.16);
      path('#ffe2b666',1,kx+1,ky,kx+1+.32*(ax-kx),ky+.32*(ay-ky));
      path(back?navy:'#182d50',9,hx,y,hx+.77*(kx-hx),y+.77*(ky-y));
      path(cream,5.6,ax,ay,ax+.37*(kx-ax),ay+.37*(ky-ay));
      path(navy,1,ax-2+.3*(kx-ax),ay+.3*(ky-ay),ax+2+.3*(kx-ax),ay+.3*(ky-ay));
      const toe=back?-6:16;
      path('#142946',4.4,ax-1,ay+.5,toe,-2.4);
      path('#ffe2a4',1.2,ax-2,ay+2.2,toe+1,-.65);
    }
    // Join the shorts over the hip sockets, even in a deep crouch.
    oval(x,y+1,7.65,4.65,navy);
    function limb([a,b,ex,ey,hx,hy]){
      const edge='#80412e';
      taper(edge,a,b,ex,ey,3.98,3.17);
      taper(edge,ex,ey,hx,hy,3.17,1.98);
      taper(skin,a,b,ex,ey,3.62,2.78);
      taper(skin,ex,ey,hx,hy,2.78,1.62);
      path('#fff0bc52',1.1,a,b-1.85,a+.51*(ex-a),b+.51*(ey-b)-1.35);
    }
    limb(guide);
    palm(guide,skin,farPalm,.65);
    // Tailor the jersey in chest space. The hem follows the pelvis,
    // the armhole opens as the upper arm rises, without a circular pivot.
    c.save();c.translate(x,y);
    c.transform(1,0,(x-sx)/(y-sy),1,0,0);
    const top=sy-y;
    c.fillStyle='#1c608c';c.beginPath();c.moveTo(-8,2);
    c.quadraticCurveTo(-6,top+8,-7,top+3);
    c.quadraticCurveTo(-6,top-3,3,top-2);
    c.bezierCurveTo(9,top+4,5,-7,7,2);
    c.quadraticCurveTo(1,4,-8,2);c.fill();
    path('#16466b',3,-6,0,-5,top+4);
    path('#ffc147',1.35,-7,0,-6,top+4);
    path(cream,1.4,-7,1,0,1.7,6,1);
    path('#0c355466',1,-3,-4,1,-6,5,-5);
    path(cream,1.25,0,top+9,4,top+9,1,top+14);
    c.restore();
    c.save();c.translate(sx+1,sy);c.rotate(eyes);
    path(skin,6,0,1,0,-6);
    oval(1,-11,8.5,9.3,skin);oval(-2,-14,8,6,'#34212a');oval(-5,-10,3,5,'#34212a');
    oval(-2,-9,2,2.4,skin);oval(9,-9,1.3,1.1,skin);
    oval(6,-10,1,1.4,'#302030');path('#994a3b',1,5,-6,7,-6.4);
    oval(0,-17,10,5.5,'#f79221');path('#ffb137',2.5,-7,-15,14,-15);
    path(cream,1,-3,-22,1,-19,1,-16);
    c.restore();
    const [a,b,ex,ey]=arm;
    const raise=Math.max(0,(b-ey)/15);
    path(cream,1.25,sx-4,sy-1,a-3.5,b+1,a-2,b+4+raise,a+1,b+5);
    limb(arm);
    // Blend deltoid into trapezius, not a disc pasted on the vest.
    taper(skin,a,b,sx+.5,sy-1,3.45,2.16);
    c.restore();
    return pose;
  }

  function palm(points,color,angle,curl){
    const [,,,,hx,hy]=points;
    c.save();c.translate(hx,hy);c.rotate(angle);
    // Rounded heel, thumb and two overlapping groups of fingers.
    path('#7034209c',3.65,1,0,3.7,.1,5.95,curl);
    oval(1.45,0,2.85,1.88,color);
    path(color,1.55,1.4,-.4,3.3,-1.95,4.4,-1.85);
    for(const d of [1,-1]){
      c.beginPath();c.moveTo(2,d*.62);
      c.quadraticCurveTo(4.9,d*.68,6.3-d*.42,curl+d*.57);
      c.strokeStyle=color;c.lineWidth=1.7;c.stroke();
    }
    c.restore();
  }

  function scorer(cycle,shot){
    const {slot,count,marks,turn,mark,write,react}=practiceAt(cycle,shotSeed,shot);
    // A student seated at the sideline, clear of the return and the track.
    const rise=react*(shot.made?3:-1.4),breath=.62*sin(t*2.3);
    const shoulderY=244+breath-rise;
    const sx=281+write*2;
    const face=shoulderY-14+4*write-3*shot.look;
    oval(275,297,43,4,'#47344065');
    path('#3a4557',3,246,295,246,272,304,272,304,295);
    box(240,268,71,6,'#b56c3b');
    for(const k of [-1,1]){
      const x=272+k*9;
      path('#20304e',8,x,263,x+5,271,x+3+k*3,291);
      path('#f5efce',6,x+k*3,294,x+k*3+10,294);
    }
    path('#294e72',3,274,265,277,246);
    path('#215167',0,255,267,258,shoulderY+1,268,shoulderY-5,sx+5,shoulderY-1,289,266);
    path('#ec9f39',0,257,265,260,shoulderY+1,268,shoulderY-4,sx+3,shoulderY,287,265);
    path('#ffdeb0',4,271,shoulderY-2,273,face+6);
    oval(272,face-1,12,12,'#292039');oval(262,face-5,5,6,'#292039');
    oval(275,face+1,9.2,9.9,'#f3af77');
    path('#32243a',0,264,face+1,264,face-9,278,face-12,285,face-4,272,face-6,269,face);
    const eyeY=face+1+1.7*write-.9*shot.look;
    oval(280-3*write,eyeY,1.4,1.65,'#372135');
    path('#913d38',1.3,277,face+6,280,face+6+.55*rise,282,face+5.5);
    // The near hand steadies the board, the other writes the next cell.
    path('#ffd982',7,260,shoulderY,250,256);
    path('#f3af77',5,250,256,247,265-6*sin(turn*PI));
    box(245,261,56,18,'#30364a');box(247,263,52,14,'#fff0c6');
    for(let i=0;i<6;i++){
      const cx=252+i*8.4;
      if(i)box(cx-4.5,263,1,14,'#b8aa83');
      if(i>=count)continue;
      const amount=i===slot?mark:1;
      if(marks&(1<<i)){
        c.beginPath();c.arc(cx,270,2.8,-1.57,-1.57+amount*tau);c.lineWidth=1.7;c.strokeStyle='#087c65';c.stroke();
      }else path('#be4536',2,cx-2.5,273,cx-2.5+5*amount,273-6*amount);
    }
    // Peel the completed card up to expose a clean grid.
    const page=sin(turn*PI);
    if(turn>0){
      const top=277-14*turn;
      box(247,top,52,277-top,'#fff0c6');
      for(let i=1;i<6;i++)box(247.5+8.4*i,top,1,277-top,'#b8aa83');
      path('#fffbdf',0,247,top,299,top,298,top-page*6,251,top-9*page);
      path('#a38965',.75,247,top,299,top);
    }
    oval(247,266-6*page,3,4,'#f3af77');
    const hx=299+(255+slot*8.4-299)*write,hy=254+9*write-6*Math.max(0,rise)/3;
    const [ex,ey]=joint(sx,shoulderY,hx,hy,19,1);
    path('#ffce63',7,sx,shoulderY,ex,ey);
    path('#f3af77',5,ex,ey,hx,hy);
    path('#31405c',2,hx+3,hy-6,hx-3+2*sin(PI*mark*2),hy+7);
    oval(hx,hy,3.5,3.2,'#f3af77');
  }
  function court(){
    for(let i=0;i<3;i++){
      const rate=[1.38,1.84,1.12][i],base=[6,9,5][i];
      const sets=[[base,1.3],[base,1.3],[base+3,5],[4,2],[base+5,10],[base-1,4.8],[7,3.4]];
      let beat=((t+i*2.7)*rate)%sets.reduce((total,[n,pause])=>total+n+pause+i*.54,0);
      let turns,period;
      for(const [n,pause] of sets){
        turns=n;period=n+pause+i*.54;
        if(beat<period)break;
        beat-=period;
      }
      const angle=tau*Math.min(turns,beat);
      const pace=angle+.17*sin(angle);
      if(i===0&&beat<turns)contacts.push(['rope',floor(pace/tau+.75),98]);
      // Absorb the landing, then bend again just before each takeoff.
      // At the end of a set, prepare only once the rest has nearly ended.
      const until=beat<turns-1?1-beat%1:period-beat;
      const prep=until<.27?2.5*sin(PI*until/.27)**2:0;
      const load=prep+3.5*Math.max(0,-cos(pace-.32))**6;
      const wait=Math.min(beat-turns,period-beat);
      const rest=Math.max(0,Math.min(1,wait*2.8));
      person(98+i*45,295+i%2*8,.94,i+1,pace,'skip',1,72,10+i,rest*rest*(3-2*rest),load);
    }
    const cycle=t*1.42;
    const shot=basketball(cycle,shotSeed);
    const {x:ballX,y:by,hit,net}=shot;
    scorer(cycle,shot);
    const player=shooter(cycle,shot);
    const lift=Math.min(1,(290-by)/34), squash=.15*Math.max(0,1-(290-by)/6);
    c.save();c.globalAlpha=1-.76*lift;
    oval(ballX+4*lift,299,10+4*lift,2+lift,'#49213b99');c.restore();
    c.save();c.translate(ballX,by+9*squash);c.scale(1+squash,1-squash);
    oval(0,0,9,9,'#ee742b');oval(-2,-2,6,6,'#ff9a48');
    c.rotate(shot.spin);
    path('#773619',1.15,-9,0,9,0);path('#773619',1.15,0,-9,0,9);
    for(const side of [-1,1]){
      c.beginPath();c.moveTo(side*4,-8);c.quadraticCurveTo(side*9,0,side*4,8);
      c.strokeStyle='#773619';c.lineWidth=1;c.stroke();
    }
    c.restore();
    // The shooting palm is on the near side of the ball.
    c.save();c.translate(373,299);
    palm(player.arm,playerSkin,player.palm,player.curl);
    c.restore();
    // One net deforms and settles instead of drawing a second one over it.
    const bottom=227+4*net,center=427-3*net;
    for(let i=-3;i<3;i++){
      path('#fff7ce',1,427+i*4.5,209,center+(i+.5)*(3+net),bottom,427+(i+1)*4.5,209);
    }
    path('#fff7ce',.85,center-7.5-2.5*net,bottom,center+7.5+2.5*net,bottom);
    oval(427,209,16,1.7,'#e54a2e');
    contacts.push(['ball',hit,ballX],['rim',shot.rim,427]);
  }

  function lantern(x,y,r){
    glow(x,y,r*2.4,'#ffb32966');
    box(x-r*.4,y-r*1.32,r*.8,r*2.61,'#932d22');
    oval(x,y,r,r*1.19,ramp(y-r,y+r,'#ee821c','#fff598','#ffd633','#f09818'));
    for(let i=-3;i<=3;i++){
      const k=i*.27;
      path('#b465183d',.9,x-r*Math.sqrt(1-k*k),y+k*r,x+r*Math.sqrt(1-k*k),y+k*r);
    }
    if(r>9){
      oval(x,y,r,r*1.19,'rgba(202,73,9,'+(.08+.075*sin(x*12.7+y*5.1))+')');
      oval(x-r*.21,y-r*.16,r*.45,r*.76,'#fff4bd38');
      box(x-r*.37,y+r*1.14,r*.74,r*.16,'#6f3524');
    }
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
  function quay(){
    plane(1);
    box(25,50,510,272,ramp(50,235,'#211e46','#70547e','#ff9265'));
    for(let i=0;i<40;i++){
      const x=26+13*i,y=173+23*sin(i*.3)-rand()*21;
      box(x,y,14,224-y,'#282947');
      for(let j=y+6;j<212;j+=6)box(x+4,j,rand()*6,2,rand()>.5?'#ffb870':'#737cb2');
    }
    for(const x of [112,344,413]){
      path('#212341',6,x,222,x,130,x+63,130,x+90,163);
      path('#212341',2,x-27,221,x,130,x+28,221,x,155,x+51,132,x+51,188);
      oval(x,127,3,3,'#ff5544');glow(x,127,12,'#fd554488');
    }
    box(25,220,510,86,ramp(220,306,'#345785','#172d53'));
    for(let i=0;i<350;i++){
      const x=42+Math.floor(rand()*16)*29,y=223+rand()*69;
      box(x+rand()*11,y,rand()*20,1,i%3?'#ffcd7859':'#81f1ff77');
    }
    for(let i=0;i<6;i++){
      const x=42+i*92;
      box(x,258,7,55,'#181c30');box(x,258,7,6,'#ffc578');
      path('#171733',3,x,264,x+47,277,x+92,264);
    }
    for(const x of [24,487]){
      box(x,52,49,299,'#392239');box(x+5,126,39,172,'#8a3831');
      for(let i=0;i<4;i++)text((x===24?'港邊小吃':'漁港碼頭')[i],x+24,162+i*38,25,'#ffe9a7');
    }
    box(74,90,412,12,'#3d2032');
    for(let i=0;i<10;i++)lantern(91+i*42,117+6*sin(i),9);
    box(190,93,180,45,'#ffd98a');box(193,96,174,39,'#182d4d');
    text('基 隆 港',280,125,26,'#ffe7ae');
  }
  function fishingBoat(){
    plane(1);
    const hull=267+16*sin(t*.35),water=249+2*sin(t*1.7),roll=.017*sin(t*1.21);
    // Anchor both the reflected cabin light and its broken waterline.
    const lamp=hull-17*cos(roll)+29*sin(roll);
    for(let j=0;j<13;j++){
      const x=lamp+sin(j*3+t)*(.9*j+1),w=(15+7*cos(j+t*3))*(1-j*.039);
      box(x-w/2,water+12+j*1.84,w,1.2,j<5?'#ffce68aa':'#ffd57c72');
    }
    c.save();c.translate(hull,water);c.rotate(roll);
    path('#121b38',0,-93,-9,97,-13,73,11,-76,11);
    path('#d74a36',4,-85,1,80,-1);
    box(-51,-38,96,28,'#e3ddc3');box(-57,-42,103,5,'#129197');
    for(let i=0;i<6;i++)box(-45+i*15,-34,11,12,i===2?'#ffdb75':'#284461');
    path('#142436',3,-7,-42,-7,-68,56,-15);
    box(-6,-69,21,10,'#e76533');
    for(let i=0;i<5;i++)oval(7+i*13,-60+i*12,2,3,'#ffe4a1');
    glow(-17,-29,26,'#ffcd6466');c.restore();
    for(let j=0;j<9;j++){
      const x=-67+j*17;
      box(hull+x,water+10+.8*sin(x*.6+t*2.7)+x*roll,7+3*sin(t+j),1.2,'#c9f7ee85');
    }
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
    if(sector===2){
      box(-20,258,600,700,ramp(258,640,'#735050','#362342','#141931'));
      for(let j=0;j<16;j++)box(0,306+4*j*j,560,2,'#100f2259');
      quay();return;
    }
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
    text(['基隆夜市','海味小巷','基隆港','甜品街'][sector],280,171,24,'#ffdfa2');
    for(let j=0;j<9;j++)lantern(216+j*16,188+10*sin(j*PI/8),5);
    plane(.45);
    box(-2400,260,4800,2000,ramp(260,640,'#773e55','#352839','#111932'));
    for(let i=0;i<(sphere?1400:3600);i++){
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
      const dish=[['鼎邊趖','營養三明治'],['烤小卷','螃蟹羹'],['魚丸湯','炭烤玉米'],['花生冰','芋圓豆花']][sector][side<0?0:1];
      text(dish,x-side*18,154,dish.length<=3?30:22,['#b62723','#17626b','#5c3973','#a43152'][sector]);
      for(let j=0;j<14;j++){
        const px=x-98+j*14;
        box(px,167,14,18,j%2?'#c53d36':'#ffb650');
        oval(px+7,185,7,5,j%2?'#a32932':'#ffd595');
      }
      for(let j=-1;j<=1;j++){
        glow(x+59*j,196,45,'#ffda6288');oval(x+59*j,196,5,7,'#fff8d7');
      }

      box(x-89,286,178,61,'#912e2b');box(x-90,280,180,10,'#ffe5a1');
      // Order slips, bowl stacks and separate condiment bottles.
      const rack=x+side*38;
      for(let i=0;i<4;i++){
        const px=rack+i*10;
        box(px,190,9,15+i%2*4,i%2?'#ffebbd':'#fff8e0');
        box(px+2,193,5,2,'#be4942');box(px+3,198,2,5,'#44313a');
      }
      box(x+side*27-12,251,24,10,'#865039');
      for(let j=0;j<5;j++){
        const px=x+side*27;
        oval(px,250-j*3,12,4,'#a7593c');oval(px,248-j*3,12,3,'#ffeac6');
      }
      for(let j=0;j<13;j++)box(x-83+j*13,293,9,49,'#3f18338c');
      text([['手工現做','現點現炸'],['炭火直烤','鮮蟹熬煮'],[],['古早味','手作芋圓']][sector][side<0?0:1],x,320,21,'#ffd991');
      c.save();c.translate(0,10);
      for(let j=-1;j<=1;j++){
        if(j===-side)continue;
        const px=x+j*51;
        box(px-23,253,46,16,'#787685');oval(px,253,23,6,'#e3e2cf');
        const cold=sector===3,soup=sector===0?side<0:side>0;
        oval(px,253,20,4,cold?'#f6ebca':soup?'#99522f':'#3a2637');
        for(let k=0;k<7;k++){
          const xx=px+rand()*29-14,yy=252-rand()*4;
          if(cold)oval(xx,yy,5,4,['#bd7998','#ffba65','#823b43'][k%3]);
          else if(soup)oval(xx,yy,5,2,k%3?'#ffedbb':'#659139');
        }
        if(cold){if(j)path('#e2f1f3',3,px+9,252,px+16,235);}
        else if(soup){if(j)path('#c2d6da',2,px-13,253,px-20,234);}
        else if(sector===0){
          for(let n=-1;n<=1;n++){
            if(!j&&!n)continue;
            const a=px+n*13;
            oval(a,249,6,10,'#ee9a36',.23);
            path('#fff0ba',3,a-2,254,a+1,244);
            oval(a,248,2,2,'#af3f2c');oval(a-1,252,2,2,'#639649');
          }
        }else for(let n=-1;n<=1;n++){
          path('#e5bf81',2,px+n*12,255,px+n*12+6,235);
          oval(px+n*12+2,248,4,7,'#dd8858',.23);
        }
        box(px-19,258,38,2,'#dfece8');box(px-16,261,6,7,'#ffffff56');
      }
      c.restore();
      const pick=x-side*34,menu=x-side*51;
      box(pick-13,279,26,7,'#794035');box(pick-13,278,26,3,'#ffe7ab');
      box(menu-19,205,38,34,'#943536');box(menu-17,207,34,30,'#fff2bd');
      text(sector===1&&side>0?'鮮煮':['招牌','現烤','','手作'][sector],menu,219,10,'#702638');
      text('$'+[[60,70],[100,80],[],[50,55]][sector][side<0?0:1],menu,233,13,'#b43837');
      for(const j of [-1,1])box(x+j*83,183,4,101,'#5b3041');
      box(x+side*75-19,94,38,127,'#ffcb53');box(x+side*75-16,97,32,121,'#a6282c');
      [...['泡泡冰','天婦羅','海鮮粥','炸花枝','黑輪攤','鹽酥雞','粉圓冰','紅豆湯'][sector*2+(side>0?1:0)]].forEach((ch,j)=>text(ch,x+side*75,129+j*37,26,'#fff3ac'));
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
  // Keep nearby walkers hot, not every identity to have crossed the street.
  // Limit the RGBA area of the two far lanes and middle crowd to 12 MiB.
  const poses=new Map(),poseCount=24,poseWidth=40,poseHeight=82;
  const poseLimit=Math.floor(12*1024*1024/(4*poseWidth*poseHeight*poseCount));
  function poseStrip(id){
    let sheet=poses.get(id);
    if(sheet)poses.delete(id);
    else if(poses.size>=poseLimit){
      const oldest=poses.keys().next().value;
      sheet=poses.get(oldest);poses.delete(oldest);
      sheet.done.clear();
      sheet.getContext('2d').clearRect(0,0,sheet.width,sheet.height);
    }else{
      sheet=surface();
      sheet.width=poseWidth*poseCount;sheet.height=poseHeight;
      sheet.done=new Set();
    }
    poses.set(id,sheet);
    return sheet;
  }
  function walker(x,y,k,i,pace,umbrella,dir,stride){
    const action=umbrella?'umbrella':'walk';
    // Nearest pedestrians need the exact stance phase: quantising it slides
    // the planted shoe and separates the hand from the moving umbrella shaft.
    if(!market||!sphere||k>1.5)return person(x,y,k,i,pace,action,dir,stride);
    const sheet=poseStrip(i+(umbrella?101:0));
    const n=poseCount,w=poseWidth,h=poseHeight;
    const j=Math.round(pace/tau*n)%n;
    if(!sheet.done.has(j)){
      const dest=c;
      c=sheet.getContext('2d',{willReadFrequently:!market});c.lineCap=c.lineJoin='round';
      person(j*w+w/2,76,1,i,tau*j/n,action,1,stride);
      c=dest;sheet.done.add(j);
    }
    c.save();c.translate(x,y);c.scale(dir*k,k);
    c.drawImage(sheet,j*w,0,w,h,-w/2,-76,w,h);
    c.restore();
  }
  const sprites=new Map();
  function sprite(id,w,h,paintSprite){
    if(!sprites.has(id)){
      const img=surface();
      img.width=w;img.height=h;
      const dest=c;c=img.getContext('2d',{willReadFrequently:!market});c.lineCap='round';
      paintSprite();c=dest;sprites.set(id,img);
    }
    return sprites.get(id);
  }
  function rainshade(i,x,y,k,dir,pace){
    // Canvas coordinates follow the same shoulder bob and wrist as person().
    const kind=i%3,skin=complexions[i%4];
    const canopy=sprite('shade'+kind,300,132,()=>{
      c.scale(3,3);c.translate(50,71);
      const [dark,shade,light,trim]=[
        ['#16233d','#206074','#69c5bd','#b8efe2'],
        ['#451c3c','#a73750','#ef7971','#ffcca1'],
        ['#352a50','#574879','#a097db','#ffd688']
      ][kind];
      // Underside, ferrule and the struts sit behind the scalloped front.
      c.beginPath();c.moveTo(-45,-39);
      c.bezierCurveTo(-30,-47,30,-47,45,-39);
      c.bezierCurveTo(23,-42,-23,-42,-45,-39);c.fillStyle=dark;c.fill();
      const panels=[[-45,-39],[-35,-36],[-13,-34],[12,-34],[35,-36],[45,-39]];
      for(let j=0;j<5;j++){
        const [a,b]=panels[j],[u,v]=panels[j+1];
        const g=ramp(-60,-33,j%2?light:trim,j%2?shade:light,j%2?dark:shade);
        c.beginPath();c.moveTo(0,-60);
        c.bezierCurveTo(a*.56,-59,a*.91,-50,a,b);
        c.quadraticCurveTo((a+u)*.5,(b+v)*.5-5,u,v);
        c.bezierCurveTo(u*.91,-50,u*.56,-59,0,-60);
        c.fillStyle=g;c.fill();
        c.strokeStyle=dark;c.lineWidth=.58;c.stroke();
        c.beginPath();c.moveTo(a,b);
        c.quadraticCurveTo((a+u)*.5,(b+v)*.5-5,u,v);
        c.strokeStyle=trim;c.lineWidth=.69;c.stroke();
      }
      path(dark,1.7,0,-59,0,-63);oval(0,-60,3,1.5,shade);
      path(trim,1,-29,-51,-21,-55,-11,-57);
      for(let j=0;j<19;j++){
        const x=35*sin(j*77),y=-52+6*cos(j*8)+.006*x*x;
        oval(x,y,.75,.38,'#fff9e0a8',x*.016);
      }
    });
    c.save();c.translate(x+dir*gripX*k,y+(gripY-marketBob(pace))*k);
    c.scale(dir*k,k);
    c.rotate(-.087+.016*sin(pace-.4)+.027*sin(t*.87+i));
    path('#211d30',2.2,0,5,0,-51);
    path('#c0b3a1',.88,.32,1,.32,-47);
    for(const side of [-1,1])path('#302c3d',1,0,-32,side*18,-46);
    box(-1.6,-34,3.2,3,'#e2b77e');
    c.drawImage(canopy,-50,-77,100,44);
    // Occasional runoff from the outside tips after the shower. Keep
    // drops well outside the face, even at the steepest tilt.
    for(const end of [-1,1]){
      const drip=(t*(.42+.021*i)+end*.31+i*.71)%1;
      if(drip>0&&drip<.21){
        const y=drip*drip*435;
        oval(end*45-y*.12,-45+y,.73,.7+drip*6,'#c3eaf5bb',.12);
      }
    }
    c.beginPath();c.moveTo(0,-4);c.lineTo(0,5);c.bezierCurveTo(0,11,7,11,7,5);
    c.lineWidth=2.4;c.strokeStyle='#462e34';c.stroke();
    path('#edac62',.95,0,4,.2,6,1,8,3,8.6);
    oval(-.5,0,2.65,2.4,skin);
    path('#fff0d37a',.78,-1.9,-1,1.2,-1);
    path('#702e2866',.7,-1,.65,1.5,.65);
    c.restore();
  }
  // The two hands solve towards one shared point instead of playing two
  // independent reach animations. Bend the elbow down, including in profile.
  function counterArm(id,sx,sy,[hx,hy],k){
    const dx=hx-sx,dy=hy-sy,depth=5*k;
    const r=dx*dx+depth*depth,z=r+dy*dy;
    const bend=Math.sqrt(Math.max(0,((12.6*k)**2-.25*z)/(z*r)));
    const ex=sx+dx*.5-dx*dy*bend,ey=sy+dy*.5+r*bend;
    const skin=complexions[id%4];
    path(skin,4.2*k,sx,sy,ex,ey,hx,hy);
    oval(hx,hy,2.56*k,2.03*k,skin,Math.atan2(hy-ey,hx-ex));
    path(shirts[id%7],7*k,sx,sy,sx+.59*(ex-sx),sy+.59*(ey-sy));
  }
  function portion(side,[x,y],k){
    const dish=sprite('portion'+sector+':'+side,84,72,()=>{
      c.scale(3,3);c.translate(14,19);
      if(sector===0&&side>0){
        oval(0,-6,10,5,'#b24d2c',-.15);oval(-.5,-7,9,4,'#ffa743',-.15);
        path('#fbeca7',2.8,-7,-6,0,-7,6,-9);
        for(let j=-1;j<=1;j++)oval(4*j,-7-j,1.8,1.6,j?'#577c35':'#bb4433');
        path('#ffe7bf',0,-10,-5,9,-5,7,0,-7,0);
      }else if(sector===1&&side<0){
        for(const a of [-1,1]){
          path('#f3d290',1.3,a*3,-1,a*5,-16);
          for(let j=0;j<4;j++)oval(a*(3+j*.4),-5-2.8*j,3.6-j*.43,1.72,j%2?'#ffc285':'#d76043',-.17*a);
        }
        path('#f9deb0',0,-8,-7,8,-7,5,0,-5,0);
      }else{
        path('#fff7d7',0,-9,-8,9,-8,6,0,-6,0);
        oval(0,-8,9,2.9,'#ffe8ae');oval(0,-8,7.8,2,sector===3?'#f8d188':'#a15834');
        path('#c94b3e',1.4,-7,-4,0,-3,7,-4);
        path('#efeee1',1.5,4,-8,8,-15);
        for(let j=-1;j<=1;j++)oval(4*j,-9-j%2,2.6,sector===3?2.7:1.3,
          sector===3?(side<0?'#edbe79':['#985079','#fff9c3','#dd883c'][j+1]):j?'#ffdc91':'#65944c');
      }
      path('#42203455',1.4,-5,0,5,0);
    });
    c.drawImage(dish,x-14*k,y-19*k,28*k,24*k);
  }
  function customer(a,side){
    const {x,y,foot,hip,shoulder,scale:k,facing,lean,swing,hand,cx,s}=a;
    const id=a.v.id;
    c.save();
    if(a.stride>=8){
      // They enter from the side street behind the stall, round the end
      // post in the clear and only then cross in front of the counter.
      c.beginPath();c.rect(89,176,106,200);c.clip();
    }
    oval(x,y,16*k,3.1*k,'#1b10269c');
    for(const j of [-1,1]){
      const p=foot(j),sx=x+2*j*k,dx=p.x-sx,dy=p.y-3*k-hip;
      const bend=Math.sqrt(Math.max(0,(15.27*k)**2/(dx*dx+dy*dy)-.25))*facing;
      const kx=sx+dx*.5+dy*bend,ky=hip+dy*.5-dx*bend;
      const leg=j<0?'#201b30':id%2?'#45405a':'#344260';
      path(leg,5.3*k,sx,hip,kx,ky,p.x,p.y-3*k);
      path(leg,6.6*k,sx,hip,sx+.8*(kx-sx),hip+.8*(ky-hip));
      path(id%3?'#713f3a':'#d39875',3.6*k,p.x-1.5*k*facing-2*k*(1-Math.abs(facing)),p.y-2*k,p.x+3.8*k*facing+2*k*(1-Math.abs(facing)),p.y-2*k);
      path('#f1cca4',1.15*k,p.x-2*k*facing,p.y-.6*k,p.x+4.8*k*facing,p.y-.6*k);
    }
    const bowl=sector===0?side<0:sector===1?side>0:true;
    const supportMeal=bowl?a.carry:0;
    const other=[(x+(7*swing+3*facing)*k)*(1-supportMeal)+(a.meal[0]+4*k*facing)*supportMeal,
      (hip-k)*(1-supportMeal)+(a.meal[1]-.5*k)*supportMeal];
    counterArm(id,x+(lean-2*facing)*k,shoulder,other,k);
    // Look up at the menu, then down as the portion comes off the shelf.
    const tilt=-.26*(1-marketEase((s-6.3)/2))*marketEase((5-a.stride)/4)
      +.14*a.point+.17*a.carry+.055*sin(2*s)+.16*marketEase((s-8.05)/.41)*(1-marketEase((s-8.46)/.42));
    const back=a.s===10&&a.stride>6&&a.stride<10;
    function carryMeal(){
      if(a.food&&a.reach>.99){
        portion(side,a.meal,1+(k/1.38-1)*a.carry);
        if(supportMeal>.95)oval(other[0],other[1],2.45*k,1.58*k,complexions[id%4]);
      }
      counterArm(id,cx,shoulder,hand,k);
    }
    if(back)carryMeal();
    person(x,hip+31*k,k,id,0,'guest',facing,72,0,0,0,{lean,tilt,back:a.s===10&&a.stride>7.18&&a.stride<8.82});
    if(!back)carryMeal();
    if(a.point>0)path(complexions[id%4],2.4,hand[0],hand[1],hand[0]+a.point,hand[1]-4.5*a.point);
    c.restore();
  }
  function counter(center,side,a){
    const id=4+sector*2+(side>0?1:0),hot=sector!==3;
    const grill=sector===0?side>0:sector===1&&side<0;
    const nod=a?.nod||0,cook=a?.cook||0,give=a?.give||0;
    const busy=nod+give+cook+(a?.take||0);
    const phase=t*(.68+.023*id)+id*1.61;
    const check=marketEase((sin(phase)-.28)/.72);
    const lean=1+2.4*give-1.7*cook+.58*sin(phase);
    const dip=nod*2.6+give*5+cook;
    c.save();c.beginPath();c.rect(-16,195,56,84);c.clip();
    box(12,268,17,11,'#29263b');
    person(19,311+dip,1.25,id,0,'vendor',1,72,0,0,0,{lean,tilt:.24*nod+.17*cook+.12*give+.095*check});
    c.restore();
    // The work hand dips the utensil into the correct pan. A real order
    // triggers a bigger movement than the occasional check between sales.
    const stir=cook*sin((a?.s||0)*5.2)+check*sin(phase*4.2)*(1-marketClamp(busy));
    const lift=cook*sin((a?.s||0)*3.4)**2+check*.45*(1-marketClamp(busy));
    const tx=-4+6.1*stir,ty=262-10*lift;
    const hx=tx+6,hy=ty-11;
    counterArm(id,13+lean,247+dip,[hx,hy],1.25);
    if(grill){
      for(const j of [-1,1])path('#e1ebdd',1.6,hx,hy,tx+4*j,ty-2);
      oval(tx,ty-2,4.4,5.8,sector?'#e07539':'#f6a73c',.27);
      path('#f7d599',1.4,tx-2,ty,tx+2,ty-4);
    }else{
      path('#e9e1d7',2.1,hx+3,hy-4,tx,ty);
      oval(tx,ty,5.2,2.8,'#afb8c2');oval(tx,ty-1,4,1.6,hot?'#b46736':'#efd5a2');
    }
    oval(hx,hy,3,2.6,complexions[id%4]);
    if(a?.food&&a.reach<=.99){
      c.save();c.beginPath();
      c.moveTo(-12,194);c.lineTo(53,194);c.lineTo(53,285);
      c.lineTo(23,285);c.lineTo(23,261);c.lineTo(-12,256);c.clip();
      portion(side,a.meal,1);c.restore();
    }
    c.save();c.beginPath();c.rect(-15,194,69,66);c.rect(23,260,31,23);c.clip();
    counterArm(id,23+lean,247+dip,a?.vendor||[27,265],1.25);
    c.restore();
    if(a&&(!sphere||!behind(ox+center-side*a.x,36)))customer(a,side);
    if(a?.coin){
      const [u,v]=a.change;
      oval(u,v,3.35,3.45,'#9b4f26');oval(u,v-.35,2.96,3.1,'#ffd451');
      path('#fff9cc',1.27,u-1.7,v,u-1.2,v-1.5,u+.4,v-2);
    }
  }
  function marketLife(start=0){
    if(sector===2){fishingBoat();return}
    plane(1);
    // Enumerate only visible walkers on an unbounded street. Their identity
    // and step phase never wrap at a viewport edge.
    function lane(left,right,gap,speed,y,size,dir,offset){
      const scroll=t*speed;
      const spread=size>1.5?.55:size>1?.82:1;
      const margin=size>1.5?185:100; // include the tilted canopy and stride variation
      const start=Math.floor((left-dir*scroll-margin)/gap);
      for(let n=start;n*gap+dir*scroll<right+margin;n++){
        const count=sphere&&size>1?Math.round(2048/gap):101;
        const i=((n+offset)%count+count)%count;
        const k=size*(1+.064*sin(i*7));
        const umbrella=size>1.5&&(i%11===1||i%11===5||i%11===9);
        // People bunch into pairs and leave bigger gaps after them.
        // Both the gait and position use this same unwrapped distance.
        const d=scroll+gap*spread*(.14*sin(i*13+t*(.41+.04*(i%5)))
          +.16*cos(i*3)+.076*sin(t*.19-i*1.7));
        const x=n*gap+dir*d, ground=y+size*5*sin(i*71);
        if(sphere){
          // Cached people cannot extend beyond their half-cell. The two
          // distant lanes are also masked by the fixed alley opening.
          const reach=(umbrella?65:poseWidth/2)*k+2;
          if(behind(ox+x,reach)||size<1&&(x+reach<177||x-reach>383))continue;
        }
        const stride=33+5*cos(i*5);
        const pace=((d/(stride*k)+i*.37)%1+1)*tau;
        walker(x,ground,k,i,pace,umbrella,dir,stride);
        if(umbrella)rainshade(i,x,ground,k,dir,pace);
      }
    }
    c.save();c.beginPath();c.rect(177-11*yaw+34*Math.max(0,-yaw),174,206-34*Math.abs(yaw),165);c.clip();
    plane(.52);
    lane(181,379,42,17,268,.55,-1,7);
    lane(181,379,53,21,295,.76,1,18);
    c.restore();
    plane(1);
    for(const side of [-1,1]){
      const center=side<0?88:472;
      if(sphere&&behind(ox+center-50*side,135))continue;
      c.save();
      c.translate(center,260);
      c.transform(1+.12*side*yaw,-.07*yaw,0,1+.07*side*yaw,0,0);
      c.translate(-center,-260);
      c.save();c.translate(center,0);c.scale(-side,1);
      counter(center,side,serviceAt(shifts[sector],side>0?1:0,t));
      c.restore();
      if(sector!==3)for(const x of [center,center+51*side]){
        if(sphere&&behind(ox+x,24))continue;
        const j=Math.floor((t*.52%1)*32);
        const puff=sprite('steam'+x+':'+j,48,90,()=>{
          for(let n=0;n<6;n++){
            const a=(j/32+n*.161)%1;
            oval(24+9*sin(6*a+x),70-51*a,3+7*a,8+6*a,'rgba(255,244,202,'+(.19*(1-a))+')',sin(a*7)*.44);
          }
        });
        c.drawImage(puff,x-24,189);
      }
      c.restore();
    }
    plane(1);
    if(sphere){
      if(sector===3){
        ox=-start;plane(1);
        lane(0,2048,2048/13,38,386,1.3,1,11);
        lane(0,2048,2048/11,54,440,1.64,-1,5);
      }
      return;
    }
    const left=-ox/scale-300,right=(canvas.width-ox)/scale+300;
    plane(1.18);
    lane(left,right,158,38,386,1.3,1,11);
    plane(2.12);
    lane(left,right,186,54,440,1.64,-1,5);
  }

  function buildSphere(){
    const caps=document.createElement('canvas');
    caps.width=1024;caps.height=512;c=caps.getContext('2d');
    seed=713;
    box(0,0,512,512,ramp(0,512,'#332244','#121634','#352341'));
    for(let j=0;j<110;j++)oval(rand()*512,rand()*512,1,1,'#eee5ff66');
    for(let i=-2;i<=2;i++){
      const y=252+i*101;
      path('#0c1320',4,0,y-44,512,y+44);
      for(let j=0;j<5;j++){
        const x=46+j*105+(i%2)*25,h=y+(x-256)*.172;
        glow(x,h,73,'#ffa323aa');
        oval(x,h,34,32,'#f77b26');oval(x,h,30,28,'#ffcc4d');
        for(let k=0;k<10;k++)path('#c04d2988',1.6,x,h,x+32*cos(k*tau/10),h+30*sin(k*tau/10));
        oval(x,h,13,12,'#a8412d');oval(x,h,9,8,'#fff5b6');
      }
    }
    c.save();c.translate(512,0);c.beginPath();c.rect(0,0,512,512);c.clip();
    box(0,0,512,512,'#201d33');
    for(let j=0;j<11;j++)for(let i=-1;i<6;i++)
      box(i*98+j%2*49,j*49,96,47,rand()<.4?'#413347':'#342b42');
    for(let i=0;i<95;i++){
      const x=rand()*512,y=rand()*512;
      oval(x,y,18+rand()*55,rand()*11,'#101d3444');
    }
    for(let i=0;i<6;i++){
      const x=64+i*75,y=141+sin(i)*50;
      glow(x,y,70,'#ff93586b');
      for(let j=0;j<50;j++)box(x+rand()*24-18,y+rand()*90-45,rand()*18,1.7,'#ffd08d88');
    }
    for(let i=0;i<6;i++){
      const x=rand()*480,y=rand()*480;
      for(let r=5;r<39;r+=11){c.beginPath();c.arc(x,y,r,0,5);c.strokeStyle='#acdfff55';c.stroke();}
    }
    oval(310,321,56,56,'#121a2b');oval(310,321,51,51,'#534050');
    for(let i=-3;i<=3;i++){const h=Math.sqrt(43*43-i*i*100);path('#1d1b30',5,310+i*10,321-h,310+i*10,321+h);}
    c.restore();sphere.upload(1,caps);
    layer.width=2048;layer.height=640;
    scale=1;oy=74;c=background;seed=517;
    c.lineCap=c.lineJoin='round';
    for(sector=0;sector<4;sector++){
      ox=sector*512-24;
      c.save();c.setTransform(1,0,0,1,0,0);c.beginPath();c.rect(sector*512,0,512,640);c.clip();
      night();c.restore();
    }
    sphere.upload(0,layer);
    bakeStreet();
  }
  // At zero pitch this lens is linear in longitude. Bake the two caps
  // once, then reuse the same row mapping for every frame and horizontal pan.
  // Extra columns on the right give the sampler a continuous view across 0°.
  const atlas=sphere&&surface();
  const belt=atlas&&atlas.getContext('2d',{alpha:false});
  let lens, lastYaw;
  function bakeStreet(){
    atlas.width=2048+816;atlas.height=1024;
    projection.width=2048;projection.height=1024;
    sphere.draw(false,null,true);
    belt.drawImage(projection,0,0);
    belt.drawImage(projection,2048,0);
    // Only the level atlas needs the unrolled 2048x1024 image. A tilt
    // allocates a viewport-sized buffer and redraws it from the GL textures.
    projection.width=projection.height=1;
    lens=coverage=null;
  }
  function streetLens(w,h,z){
    const u=Math.min(1,Math.max(0,(w/h-.62)/.7));
    const portrait=1-u*u*(3-2*u),mid=h/2-.26*portrait*w;
    const focal=w*z/(1.85-.12*portrait);
    const row=y=>512+332.8*Math.atan((y-mid)/focal);
    const rows=[];
    // Piecewise-linear latitude; share exact integer scanline boundaries.
    const step=Math.max(2,Math.floor(focal/45));
    for(let y=0;y<h;y+=step){
      const end=Math.min(h,y+step);
      rows.push([y,end-y,row(y),row(end)-row(y)]);
    }
    return {w,h,z,rows,span:2048*w/(tau*focal)};
  }
  function present(changed){
    const [a,b,z]=camera(),{width:w,height:h}=canvas;
    if(b!==0){
      if(projection.width!==w||projection.height!==h){
        projection.width=w;projection.height=h;
      }
      sphere.draw(changed,[240,528]);
      screen.drawImage(projection,0,0);
      lastYaw=null;
      return;
    }
    if(!lens||lens.w!==w||lens.h!==h||lens.z!==z){
      lens=streetLens(w,h,z);lastYaw=null;
    }
    const {span,rows}=lens;
    const x=(256+512*a-span/2+2048)%2048;
    for(const [y,dy,v,dv] of rows){
      if(a===lastYaw&&(v+dv<431||v>721))continue;
      screen.drawImage(atlas,x,v,span,dv,0,y,w,dy);
    }
    lastYaw=a;
  }
  let scale,ox,oy,coverage;
  const tiles=sphere&&[surface(),surface()];
  function marketTile(start,end,strip,tilted){
    tileWidth=end-start;
    if(strip.width!==tileWidth)strip.width=tileWidth;
    if(strip.height!==288)strip.height=288;
    c=strip.getContext('2d',{alpha:false});
    c.setTransform(1,0,0,1,0,0);
    c.lineCap=c.lineJoin='round';
    c.drawImage(layer,start,240,tileWidth,288,0,0,tileWidth,288);
    oy=74-240;
    for(sector=0;sector<4;sector++){
      ox=sector*512-24-start;
      // Sector 3 also owns the two continuous foreground lanes.
      if(sector===3||!behind(ox+280,256))marketLife(start);
    }
    if(tilted)sphere.update(strip,start);
    else{
      belt.drawImage(strip,start,432);
      if(start<816)belt.drawImage(strip,2048+start,432);
    }
  }
  function paint(animated=false){
    if(!market)return playground(animated);
    if(!sphere){
      c=live;c.setTransform(1,0,0,1,0,0);c.drawImage(layer,0,0);
      marketLife();return;
    }
    dirty=false;
    const [a,b,z]=camera(),x=256+512*a,tilted=b!==0;
    const half=sphere.halfSpan(canvas.width,canvas.height,b,z,240,528);
    // The level atlas and tilted texture are separate destinations.
    // Reproject only if the same instant covers the entire new lens.
    const changed=!coverage||coverage.t!==t||coverage.tilted!==tilted||
      !sphere.covers(coverage,x,half);
    if(changed){
      const {lo,hi}=sphere.stripBounds(x,half,32);
      marketTile(lo,Math.min(hi,2048),tiles[0],tilted);
      if(hi>2048)marketTile(0,hi-2048,tiles[1],tilted);
      coverage={t,tilted,lo,hi};
    }
    present(changed);
  }
  // The panorama texture stays at full detail. Lower projection cost only
  // when measured animation frames miss the 30 Hz target repeatedly.
  let slowFrames=0, reduced=false;
  const lockDetail=sphere&&new URLSearchParams(location.search).get('quality')==='high';
  function resize(){
    const w=canvas.clientWidth,h=canvas.clientHeight,b=poster.getBoundingClientRect();
    const d=Math.min(devicePixelRatio,sphere?1.15:1.7,Math.sqrt((sphere&&reduced&&frame?420000:2200000)/(w*h)));
    const next=[w,h,b.left,b.top+scrollY,b.width,b.height,d].join();
    if(key===next||!w||!h)return;
    key=next;
    if(sphere){
      canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
      lastYaw=null;
      if(layer.width!==2048)buildSphere();
      paint();return;
    }
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
    layer.width=market?canvas.width:circuit;layer.height=market?canvas.height:1060;
    scale=Math.min(b.width/560,b.height/475)*d;
    // The ring camera subtracts its own focus. Only the flat market
    // fallback needs a top-left origin instead of the poster centre.
    ox=(b.left+b.width/2)*d;oy=(b.top+scrollY+b.height*.47)*d;
    if(market){ox-=280*scale;oy-=228*scale}
    c=background;c.lineCap=c.lineJoin=live.lineCap=live.lineJoin='round';
    c.setTransform(scale,0,0,scale,ox,oy);seed=517;
    if(market){[yaw,pitch]=camera();night();}else{
      scale=Math.max(scale,Math.max(ox,canvas.width-ox)/970,canvas.height/2000);
      // Keep the front track on screen even when the poster extends below the fold.
      oy=Math.min(oy,canvas.height-196*scale);
      c.setTransform(1,0,0,1,origin,220);school();
      panorama=ring.panorama(layer,circuit*scale,1060*scale);
    }
    paint();
  }
  if(!canvas)return actors;
  if(sphere){
    projection.addEventListener('webglcontextlost',e=>e.preventDefault());
    projection.addEventListener('webglcontextrestored',()=>{sphere.init();buildSphere();paint();});
  }
  if(market)document.addEventListener('market-camera',()=>{
    if(sphere){
      if(frame)dirty=true;else paint();
      return;
    }
    [yaw,pitch]=camera();
    c=background;seed=517;
    night();
    paint();
  });
  if(!market)document.addEventListener('lobby-view',()=>{if(frame)dirty=true;else paint()});
  function tick(now){
    if(!last)last=due=now;
    if(now>=due-1){
      const dt=now-last;
      const hz=sphere&&camera()[1]===0?60:!market||sphere?30:24;
      t+=Math.min(90,dt)/1000;last=now;due=Math.max(now,due+1000/hz);
      if(sphere&&!lockDetail&&!reduced&&!canvas.outOfView){
        slowFrames=Math.max(0,slowFrames+(dt>42?1:-1));
        if(slowFrames>=9){reduced=true;resize()}
      }
      if(!canvas.outOfView){
        paint(true);
        if(market&&dt>0)marketContacts(shifts,t,Math.min(90,dt)/1000,
          detail=>document.dispatchEvent(new CustomEvent('market-contact',{detail})));
      }
    }else if(dirty)paint();
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    cancelAnimationFrame(frame);frame=last=due=0;previousContacts.clear();
    if(!market)document.dispatchEvent(new Event('court-rest'));
    if(dirty)paint();
    if(!document.hidden&&!motion.matches&&!document.body.classList.contains('arcade-still'))
      frame=requestAnimationFrame(tick);
    if(reduced)resize();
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

// The street belt wraps once around the viewer. Planar caps keep the
// zenith and nadir detailed instead of stretching the last row of pixels.
export function marketSphere(canvas,camera){
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,preserveDrawingBuffer:true});
  if(!gl)return null;
  let program,view,size,framing,previous,beltOnly,unroll;
  function init(){
    previous=null;program=gl.createProgram();
    function attach(type,src){
      const shader=gl.createShader(type);
      gl.shaderSource(shader,src);gl.compileShader(shader);
      if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}');
    attach(gl.FRAGMENT_SHADER,`
      precision highp float;
      uniform vec2 size;
      uniform vec3 view;
      uniform float framing;
      uniform bool beltOnly,unroll;
      uniform sampler2D belt,caps;
      void main(){
        // Cylindrical lens: keep the horizontal field independent of phone height.
        float portrait=1.-smoothstep(.62,1.32,size.x/size.y);
        vec2 q=(gl_FragCoord.xy-size*.5)/size.x;
        q.y-=(portrait*.26+framing)*(1.-abs(view.y)/1.5707963);
        q*=mix(1.85,1.73,portrait)/view.z;
        float a=view.x,b=view.y;
        if(unroll){
          a=0.; b=0.;
          q=vec2((gl_FragCoord.x/size.x-.125)*6.2831853,tan((gl_FragCoord.y-512.)/332.8));
        }
        // With a level camera the moving strip lies wholly below the cap blend.
        if(beltOnly && abs(q.y)<.8){
          vec2 uv=vec2(fract(.125+(a+q.x)/6.2831853),.5-atan(q.y)*.52);
          gl_FragColor=vec4(texture2D(belt,uv).rgb,1.);
          return;
        }
        vec3 f=vec3(sin(a)*cos(b),sin(b),cos(a)*cos(b));
        vec3 r=vec3(cos(a),0.,-sin(a));
        vec3 dir=normalize(f*cos(q.x)+r*sin(q.x)+q.y*cross(f,r));
        float latitude=asin(clamp(dir.y,-1.,1.));
        float u=.125+atan(dir.x,dir.z)/6.2831853;
        vec3 street=texture2D(belt,vec2(fract(u),.5-latitude*.52)).rgb;
        vec2 flatUV=dir.xz/max(.5,abs(dir.y))*.37;
        vec2 tile=vec2(dir.y>0.?.25:.75,.5)+flatUV*vec2(.5,1.);
        vec3 cap=texture2D(caps,tile).rgb;
        gl_FragColor=vec4(mix(street,cap,smoothstep(.70,.93,abs(latitude))),1.);
      }`);
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    const pos=gl.getAttribLocation(program,'p');
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(pos);gl.vertexAttribPointer(pos,2,gl.FLOAT,false,0,0);
    unroll=gl.getUniformLocation(program,'unroll');
    beltOnly=gl.getUniformLocation(program,'beltOnly');
    framing=gl.getUniformLocation(program,'framing');
    view=gl.getUniformLocation(program,'view');size=gl.getUniformLocation(program,'size');
    for(const [i,name] of ['belt','caps'].entries()){
      gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(program,name),i);
    }
  }
  init();
  function upload(i,img){
    gl.activeTexture(gl.TEXTURE0+i);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
  }
  function draw(animated=false,band=null,bake=false){
    const [a,b,z,shift=0]=camera();
    const w=canvas.width,h=canvas.height;
    const key=[a,b,z,w,h,shift].join();
    // The preserved framebuffer already holds the static roof/sky and ground.
    // Reproject completely on the first draw, a camera change or a resize.
    const partial=animated&&band&&previous===key;
    previous=bake?null:key;
    if(partial){
      const [lo,hi]=bandRows(w,h,b,z,shift,band);
      gl.enable(gl.SCISSOR_TEST);gl.scissor(0,lo,w,hi-lo);
    }
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform1i(unroll,bake?1:0);
    gl.uniform1i(beltOnly,b===0&&band?1:0);
    gl.uniform1f(framing,shift);
    gl.uniform2f(size,canvas.width,canvas.height);
    gl.uniform3f(view,(a%4)*Math.PI/2,b*Math.PI/2,z);
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(partial)gl.disable(gl.SCISSOR_TEST);
  }
  function update(img,x=0,y=240){
    gl.activeTexture(gl.TEXTURE0);
    gl.texSubImage2D(gl.TEXTURE_2D,0,x,y,gl.RGBA,gl.UNSIGNED_BYTE,img);
  }
  return {init,upload,update,draw,halfSpan,stripBounds,covers};
}

// Conservative longitude bounds for the moving belt, in 2048px atlas units.
// Invert the cylindrical lens above. For latitude L and relative longitude D,
// |sin D| <= tan(h) * (cos D cos pitch + tan L sin pitch). Solve at the
// outermost latitude on the side of the tilt. Near a pole, keep all bearings.
function halfSpan(w,h,b,z,top,bottom){
  const lens=(w/h<=.62?.865:.925)/z;
  const pitch=Math.abs(b)*Math.PI/2;
  const latitude=((b>0?320-top:bottom-320)+2)/332.8;
  if(pitch+latitude>=Math.PI/2||lens>=Math.PI/2)return 1024;
  const slope=Math.tan(lens);
  const angle=Math.atan(slope*Math.cos(pitch));
  const extra=Math.asin(Math.tan(latitude)*slope*Math.sin(pitch)*Math.cos(angle));
  // Include the bilinear footprint and a rounding guard at both edges.
  return Math.ceil((angle+extra)*1024/Math.PI)+3;
}

// Aligned slices stay the same width during a pan. Split only across zero.
function stripBounds(x,half,pad){
  const width=Math.ceil(half/16)*32+32+2*pad;
  if(width>=2048)return {lo:0,hi:2048};
  const lo=(Math.floor((x-half)/32)*32-pad+2048)%2048;
  return {lo,hi:lo+width};
}

function covers({lo,hi},x,half){
  const delta=x-(lo+hi)/2;
  return hi-lo===2048||Math.abs(delta-2048*Math.round(delta/2048))+half<=(hi-lo)/2;
}

// WebGL rows touched by this strip. At elevation g=atan(q.y) in the lens,
// sin(latitude) = sin(pitch)*cos(q.x)*cos(g) + cos(pitch)*sin(g).
// The last row touching the band is at the centre or at the horizontal edge.
// Reflect the lens for the lower edge. Do not crop through a pole.
function bandRows(w,h,b,z,shift,[top,bottom]){
  const u=Math.max(0,Math.min(1,(w/h-.62)/.7));
  const portrait=1-u*u*(3-2*u),span=(1.85-.12*portrait)/z;
  const mid=h/2+(.26*portrait+shift)*w*(1-Math.abs(b));
  const pitch=b*Math.PI/2;
  function extent(p,latitude){
    if(Math.abs(p)+latitude>=Math.PI/2)return Infinity;
    const y=Math.sin(p)*(p>0?Math.cos(span/2):1),x=Math.cos(p);
    const angle=Math.asin(Math.sin(latitude)/Math.hypot(x,y))-Math.atan2(y,x);
    return w/span*Math.tan(angle);
  }
  const lo=Math.floor(mid-extent(-pitch,(bottom-320+2)/332.8));
  const hi=Math.ceil(mid+extent(pitch,(320-top+2)/332.8));
  return [Math.min(h,Math.max(0,lo)),Math.max(0,Math.min(h,hi))];
}

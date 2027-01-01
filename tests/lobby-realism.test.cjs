const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const source=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');

test('草原四腳的接觸陰影留在地上，離地時變淡',()=>{
  const env=vm.createContext({});
  vm.runInContext(source('lobby-savanna-fauna.js'),env);
  vm.runInContext(source('lobby-savanna.js'),env);
  let x,dir,size,current,seen={},previous={};
  const c={globalAlpha:1,save(){},restore(){this.globalAlpha=1},beginPath(){},fill(){},
    translate(v){x=v;current=[]},scale(v){if(Math.abs(v)===1)dir=v;else size=v},
    ellipse(u,y){if(this.fillStyle==='#2d151a')current.push([x+dir*size*u,this.globalAlpha])}};
  env.drawSavannaAnimal=(_,species,t,pose)=>{
    assert.equal(current.length,4);
    pose.feet.forEach(({up},i)=>{
      const key=species+i,[pos,alpha]=current[i];
      if(up>.01){assert.ok(alpha<.78);seen[key]=true}
      if(up<1e-8&&previous[key]!=null)assert.ok(Math.abs(pos-previous[key])<1e-6,key);
      previous[key]=up<1e-8?pos:null;
    });
  };
  for(let n=0;n<15*60;n++)
    env.paintHerd(c,n/60,500,500,{width:1000,height:600,left:0,top:0,w:4000});
  assert.equal(Object.keys(seen).length,20);
});

test('台北與 Vegas：聲源沿實際車道前進，靜止時不觸發',()=>{
  const src=source('lobby-world.js');
  const section=(start,end)=>src.slice(src.indexOf(start),src.indexOf(end,src.indexOf(start)));
  for(const world of [3,8]){
    const heard=new Set();
    const env=vm.createContext({world,traffic:world===8?{positions:new Float32Array(24),braking:new Float32Array(24)}:null,
      CustomEvent:class{constructor(name,{detail}){this.detail=detail}},
      document:{dispatchEvent({detail:{path,hz,duration}}){
        assert.ok(!env.still);
        heard.add(hz);
        for(const dt of [0,duration*.36,duration*.75]){
          const t=env.t+dt;
          let expected;
          if(world===3){
            const bus=hz===86,period=bus?32:16;
            const eye=12+1.35*Math.sin(.19*t);
            const z=(bus?2.5:-4.1)*t-13;
            const dz=eye-z-period*Math.round((eye-z)/period);
            expected=Math.atan2((bus?-1.46:1.43)-2.2,dz)-Math.atan2(-3,51);
          }else{
            const i=Math.round((hz-88)/1.4),xs=1.5+.44*Math.sin(t*.22);
            const z=new Float32Array(24);
            env.stripTraffic(t,z,new Float32Array(24));
            expected=Math.atan2((i%4?-3.71:-1.31)-xs,12-z[i])-Math.atan2(-1-xs,47);
          }
          assert.ok(Math.abs(Math.sin((path.angleAt(dt)-expected)/2))<.00001);
        }
      }}});
    vm.runInContext(section('const stripReaction','// Only the Strip')+section('let lastPass = -10','function draw()'),env);
    for(let i=0;i<60*60;i++){
      env.t=i/60;
      if(env.traffic)env.stripTraffic(env.t,env.traffic.positions,env.traffic.braking);
      for(const still of [true,false]){env.still=still;env.roadSound(env.t,still)}
    }
    assert.ok(heard.size>=2);
  }
});

test('工地：挖土、裝車和六處落水各自對準畫面，停下不重播',()=>{
  const src=source('lobby-world.js');
  const events=[];
  const env=vm.createContext({resumeAt:0,leap:1,gl:{uniform4f(){}},
    CustomEvent:class{constructor(name,{detail}){this.name=name;this.detail=detail}},
    document:{dispatchEvent(e){if(e.detail)events.push({...e,t:env.elapsed})}}});
  vm.runInContext(src.slice(src.indexOf('const landings ='),src.indexOf('const traffic = world === 8')),env);
  for(let i=0;i<43*30;i++){
    const t=env.elapsed=i/30;
    env.drawLeap(t,false);
    env.soundContact(env.loaderClock(t));
  }
  const hits=events.filter(e=>e.name==='pond-contact');
  assert.deepEqual(hits.map(e=>e.detail.action),['dig','dump','dig','dump','dig','dump']);
  const drops=events.filter(e=>e.name==='pond-leap');
  assert.equal(drops.length,6);
  const landings=vm.runInContext('landings',env);
  for(const {detail,t} of events){
    const eye=5.6+.52*Math.sin(t*.19);
    const bearing=Math.atan2(3.9-eye,21.2);
    const [x,z]=detail.action?[.4+3.44*Math.cos(.58),-10.8+3.44*Math.sin(detail.action==='dig'?-.58:.58)]
      :landings.find(p=>Math.abs(p[2]-t)<.05);
    assert.ok(Math.abs(Math.atan2(x-eye,6.2-z)-bearing-detail.angle)<1e-8);
  }
  env.drawLeap(45.81,true);env.drawLeap(45.82,false);
  assert.equal(events.length,12);
});

test('操場：繩聲跟隨實際轉角，每組六次，休息與預蹲不多響',()=>{
  const src=source('lobby-taiwan.js');
  const env=vm.createContext({PI:Math.PI,tau:Math.PI*2,sin:Math.sin,cos:Math.cos,floor:Math.floor,
    person(x,y,k,i,pace,action,dir,stride,ball,rest,load){
      if(i===1)Object.assign(env,{pace,rest,load});
    }});
  vm.runInContext(src.slice(src.indexOf('function court(){'),src.indexOf('const cycle=t*1.42'))+'}',env);
  let prev,hits=0,prepared=false;
  for(let n=0;n<14600;n++){
    env.contacts=[];
    env.t=n/1000/1.38;
    env.court();
    const mark=env.contacts[0]?.[1];
    if(mark!=null&&prev!=null&&mark!==prev){
      assert.ok(Math.abs(Math.cos(env.pace))<.008&&Math.sin(env.pace)>0);
      hits++;
    }
    if(env.rest===1)assert.equal(mark,undefined);
    if(n===7170)prepared=env.load>2;
    prev=mark;
  }
  assert.equal(hits,12);
  assert.ok(prepared);
});

test('全景：單次卡頓不降畫質，持續緩慢才降，穩定後回升，高畫質鎖定',()=>{
  const src=source('lobby-world.js');
  const env=vm.createContext({canvas:{clientWidth:390,clientHeight:760},high:false,tiers:[960,1280,1600,1920]});
  vm.runInContext(src.slice(src.indexOf('let tier ='),src.indexOf('const active = () => !lost'))+
    'this.level=()=>[tier,compactTier]',env);
  let now=1;
  env.tune(now);
  const run=(count,ms)=>{for(let i=0;i<count;i++)env.tune(now+=ms)};
  run(1,2400);run(3,33);
  assert.equal(env.level()[1],0);
  run(4,500);
  assert.equal(env.level()[1],-2);
  run(330,33);
  assert.equal(env.level()[1],0);
  env.high=true;
  run(8,500);
  assert.equal(env.level()[1],0);
  assert.equal(env.level()[0],1);
});

test('操場投籃：隨機收球，主畫面與背景繪製共用球路，碰框和落地各自計時',()=>{
  const src=source('lobby-taiwan.js');
  const env=vm.createContext({});
  vm.runInContext(src.slice(0,src.indexOf('export function startTaiwan')),env);
  const starts=new Set(),outcomes=new Set();
  for(let seed=0;seed<12;seed++){
    const at=t=>env.basketball(t,seed);
    let prev=at(0),rims=0;
    for(let i=1;i<=2000;i++){
      const t=i/100,p=at(t);
      assert.ok(p.y<=290&&p.y>160);
      assert.ok(Math.hypot(p.x-prev.x,p.y-prev.y)<2.6);
      if(p.pose>0&&!prev.pose)starts.add(Math.floor(t%10));
      if(p.rim!==prev.rim){
        rims++;outcomes.add(p.made);
        assert.equal(p.rim,prev.rim+1);
        assert.ok(Math.abs(p.y-199)<2);
        assert.ok(Math.abs(p.x-(p.made?433:411))<1);
        assert.deepEqual(at(t),p);
      }
      if(p.hit!==prev.hit)assert.ok(p.y>287);
      if(p.net>0)assert.ok(p.made);
      prev=p;
    }
    assert.equal(rims,2);
  }
  assert.equal(outcomes.size,2);
  assert.equal(starts.size,4);
});

test('夜市平視：每行連續覆蓋，最寬視角跨接縫仍在圖集內',()=>{
  const src=source('lobby-taiwan.js');
  const env=vm.createContext({tau:2*Math.PI});
  vm.runInContext(src.slice(src.indexOf('function streetLens('),src.indexOf('function present(changed)')),env);
  for(const [w,h] of [[390,844],[844,390],[1265,720],[1920,1080]]){
    for(const z of [.75,1,1.5,2]){
      const {span,rows}=env.streetLens(w,h,z);
      assert.ok(span<816);
      let next=0,vEnd=rows[0][2];
      for(const [y,dy,v,dv] of rows){
        assert.equal(y,next);
        assert.ok(Math.abs(v-vEnd)<1e-8);
        assert.ok(v>=0&&v+dv<=1024&&dv>0);
        next=y+dy;vEnd=v+dv;
      }
      assert.equal(next,h);
    }
  }
});

test('操場球員：收球、出手和接球時手臂等長，膝蓋不反折',()=>{
  const src=source('lobby-taiwan.js');
  const env=vm.createContext({});
  vm.runInContext(src.slice(0,src.indexOf('export function startTaiwan')),env);
  let prev;
  for(let i=0;i<=6000;i++){
    const t=i/200,shot=env.basketball(t,0),p=env.shootingPose(t,shot);
    for(const key of ['arm','guide']){
      const [x,y,ex,ey,hx,hy]=p[key];
      assert.ok(Math.abs(Math.hypot(ex-x,ey-y)-15)<1e-6);
      assert.ok(Math.abs(Math.hypot(hx-ex,hy-ey)-15)<1e-6);
      if(prev)assert.ok(p[key].every((v,j)=>Math.abs(v-prev[key][j])<1.5));
    }
    for(const back of [true,false]){
      const [x,y]=p.hip,ax=back?-11+p.heel:11,ay=back?-3-p.heel:-3;
      const hx=x+(back?-2:2);
      const [kx,ky]=env.joint(hx,y,ax,ay,15.5,-1);
      assert.ok(kx>(hx+ax)/2&&ky>y&&ky<ay);
      assert.ok(Math.abs(Math.hypot(kx-ax,ky-ay)-15.5)<1e-6);
    }
    prev=p;
  }
});

test('操場球員：壓腕不折返，雙手扶球後分開，運球時副手避開球路',()=>{
  const src=source('lobby-taiwan.js'),env=vm.createContext({});
  vm.runInContext(src.slice(0,src.indexOf('export function startTaiwan')),env);
  for(let i=0;i<6000;i++){
    const t=i/200,s=env.basketball(t,0),p=env.shootingPose(t,s);
    for(const [points,tilt] of [[p.arm,p.palm],[p.guide,p.farPalm]]){
      const [,,ex,ey,x,y]=points;
      assert.ok(Math.abs(tilt-Math.atan2(y-ey,x-ex))<=.701);
      const distance=Math.hypot(373+x+6*Math.cos(tilt)-s.x,299+y+6*Math.sin(tilt)-s.y);
      if(s.u>=.27&&s.u<=.73)assert.ok(distance<9);
      if(!s.pose&&points===p.guide)assert.ok(distance>10.5);
    }
    if(s.u>.88&&s.u<1.02)assert.ok(p.guide[5]-p.arm[5]>9);
  }
});

test('操場投籃：出手後前臂留在臉前，雙肘朝前且不反折',()=>{
  const src=source('lobby-taiwan.js'),env=vm.createContext({});
  vm.runInContext(src.slice(0,src.indexOf('export function startTaiwan')),env);
  const prev={};
  for(let i=0;i<2400;i++){
    const t=i*1.42/60,s=env.basketball(t,0),p=env.shootingPose(t,s);
    for(const k of ['arm','guide']){
      const [x,y,ex,ey,hx,hy]=p[k];
      const upper=Math.atan2(ey-y,ex-x),lower=Math.atan2(hy-ey,hx-ex);
      assert.ok(ex>x&&upper>lower);
      if(prev[k])assert.ok(Math.abs(lower-prev[k])<.22&&Math.abs(upper-prev[k+'Upper'])<.22);
      prev[k]=lower;prev[k+'Upper']=upper;
    }
    if(s.u>.85&&s.u<1.27)assert.ok(p.arm[4]-p.shoulder[0]>18);
  }
});

test('操場：球速連續離手，避開帽沿與框前緣，反彈頂點接回',()=>{
  const src=source('lobby-taiwan.js'),env=vm.createContext({});
  vm.runInContext(src.slice(0,src.indexOf('export function startTaiwan')),env);
  const outcomes=new Set();
  for(let n=0;n<12;n++){
    let start=2.5;
    while(start<6&&!env.basketball(start+.1,n).pose)start++;
    const at=u=>env.basketball(start+1.42*u,n);
    const shot=at(1),dt=.0001;
    outcomes.add(shot.made);
    for(const t of [.73,shot.catchTime,shot.end]){
      const a=at(t-dt),b=at(t),c=at(t+dt);
      for(const axis of ['x','y'])assert.ok(Math.abs(a[axis]+c[axis]-2*b[axis])/dt<1);
    }
    for(let i=0;i<shot.end*500;i++){
      const u=i/500,s=at(u),p=env.shootingPose(start+1.42*u,s);
      const capX=374+p.shoulder[0]+14*Math.cos(p.eyes)+15*Math.sin(p.eyes);
      const capY=299+p.shoulder[1]+14*Math.sin(p.eyes)-15*Math.cos(p.eyes);
      assert.ok(Math.hypot(capX-s.x,capY-s.y)>10.25);
      if(u<1||(!shot.made&&u>1.6))assert.ok(Math.hypot(411-s.x,208-s.y)>10);
      if(u>1.5&&u<shot.floorTime){
        for(const [arm,angle] of [[p.arm,p.palm],[p.guide,p.farPalm]]){
          const dx=373+arm[4]-s.x,dy=299+arm[5]-s.y;
          for(const k of [0,3,6])assert.ok(Math.hypot(dx+k*Math.cos(angle),dy+k*Math.sin(angle))>10.5);
        }
      }
      if(u>=shot.catchTime){
        assert.equal(s.y,260);
        assert.ok(Math.hypot(373+p.arm[4]-s.x,299+p.arm[5]-s.y)<12);
      }
    }
  }
  assert.equal(outcomes.size,2);
});

test('操場球員：左右肩、肘、腕和膝踝的底色沿用臉部膚色',()=>{
  const paint=[],env=vm.createContext({});
  const src=source('lobby-taiwan.js').split('export function marketSphere')[0]
    .replace('export function startTaiwan','function startTaiwan')
    .replace('if(!canvas)return actors;', 'if(!canvas)return (ctx,t,s)=>{c=ctx;return shooter(t,s)};');
  vm.runInContext(src,env);
  const ctx={save(){},restore(){},translate(){},rotate(){},transform(){},
    beginPath(){this.oval=null},moveTo(){},lineTo(){},bezierCurveTo(){},quadraticCurveTo(){},stroke(){},
    ellipse(x,y,w,h){this.oval={x,y,w,h}},
    fill(){if(this.oval)paint.push({...this.oval,color:this.fillStyle})}};
  const draw=env.startTaiwan(null,null,false);
  for(let i=0;i<400;i++){
    paint.length=0;
    const t=i/20,p=draw(ctx,t,env.basketball(t,0));
    const face=paint.find(o=>o.w===8.5&&o.h===9.3);
    const matches=(x,y)=>paint.some(o=>o.x===x&&o.y===y&&o.color===face.color);
    for(const arm of [p.arm,p.guide]){
      for(const j of [0,2,4])assert.ok(matches(arm[j],arm[j+1]),'arm '+j+' at '+t);
    }
    for(const back of [true,false]){
      const ax=back?-11+p.heel:11,ay=back?-3-p.heel:-3;
      const knee=env.joint(p.hip[0]+(back?-2:2),p.hip[1],ax,ay,15.5,-1);
      assert.ok(matches(...knee)&&matches(ax,ay),'leg at '+t);
    }
  }
});

test('草原：五種動物每隻腳離地和著地時垂直速度接近零',()=>{
  const env=vm.createContext({});
  vm.runInContext(source('lobby-savanna-fauna.js'),env);
  for(const animal of ['elephant','rhino','buffalo','lion','leopard']){
    let previous=env.savannaPose(animal,0).feet;
    const touched=new Set();
    for(let j=1;j<=12000;j++){
      const feet=env.savannaPose(animal,j/1000).feet;
      feet.forEach(({up},k)=>{
        const before=previous[k].up;
        if((before<1e-6)!==(up<1e-6)){
          assert.ok(Math.abs(up-before)*1000<1,animal+' foot '+k);
          touched.add(k);
        }
      });
      previous=feet;
    }
    assert.equal(touched.size,4);
  }
});

test('矩陣雨夜：機櫃掃描光束回到起點時消隱，且不影響下一層',async()=>{
  const {live}=await import('../lobby-matrix.js');
  // Load only the live painter with an empty background cache.
  const env=vm.createContext({});
  vm.runInContext(source('lobby-matrix.js').replaceAll('export ','')+';pane[2]=()=>{};',env);
  const c={beginPath(){},ellipse(){},stroke(){}};
  function scan(t){
    let alpha;
    env.live({ctx:()=>c,box(){},glow(){alpha=c.globalAlpha}},2,t,0,640);
    assert.equal(c.globalAlpha,1);
    return alpha;
  }
  assert.equal(typeof live,'function');
  assert.ok(scan(195/59-.001)<.01&&scan(195/59+.001)<.01);
  assert.equal(scan(1),1);
});

test('司馬庫斯：每段鳥鳴只抬頭一次，喙連續開合三次',()=>{
  const env=vm.createContext({});
  vm.runInContext(source('lobby-smangus.js').replaceAll('export ',''),env);
  for(const start of [4.45,7.2]){
    let prev,open=0;
    for(let i=-25;i<=90;i++){
      const angles=[];
      let tip;
      env.bulbul({at:(x,y,s,f)=>f(),ctx:()=>({rotate:a=>angles.push(a)}),
        oval(){},path(color,xy){if(color==='#dd4128')tip=xy[3]}},start+i*.01);
      const tilt=angles.at(-1);
      if(prev){
        assert.ok(Math.abs(tilt-prev.tilt)<.06);
        assert.ok(Math.abs(tip-prev.tip)<2);
        if(tip>4&&prev.tip<=4)open++;
      }
      prev={tilt,tip};
    }
    assert.equal(open,3);
  }
});

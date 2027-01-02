const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const read=name=>fs.readFileSync(require.resolve('../lobby-'+name+'.js'),'utf8');
const near=(a,b,eps=1e-6)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));

test('咖啡與關東煮：站定時兩腳都在地上，第一步從靜止的鞋底起步',async()=>{
  const {counterWalk,counterFoot}=await import('../lobby-mart.js');
  for(const origin of [435,445])for(const k of [-1,1]){
    const foot=s=>{
      const w=counterWalk(origin,s/(742-origin)),f=counterFoot(w,s,k);
      return [w.x-w.size*f.x,w.floor+w.size*f.y];
    };
    const planted=foot(0);
    near(planted[1],422);near(planted[0],origin-9*k);
    assert.ok(dist(planted,foot(.001))<.00001);
    near(foot(14)[1],422);
    for(let i=0;i<140;i++){
      const p=foot(i/10);
      assert.ok(p[1]<=422);
      if(k===1)near(p[0],planted[0]);
      assert.ok(dist(p,foot((i+1)/10))<.32);
    }
  }
});

test('操場：跑者雙腳從蹬地到擺回時，膝蓋不折疊到髖部，支撐腳不滑動',()=>{
  const src=read('taiwan'),env={};
  vm.runInNewContext(src.slice(src.indexOf('function runStep('),src.indexOf('export function startTaiwan')),env);
  for(const stride of [57,62,67])for(const side of [-1,1]){
    let prev;
    for(let i=0;i<=1000;i++){
      const phase=i/1000;
      const {x,lift}=env.runStep(phase,stride);
      const bob=-1.2-1.55*Math.cos(4*Math.PI*phase-2.26);
      const length=Math.hypot(x-side*1.8,21+bob-lift);
      const knee=2*Math.asin(length/26)*180/Math.PI;
      assert.ok(knee>=42&&knee<180,'knee='+knee);
      if(phase<=.36){near(x+phase*stride,.18*stride);near(lift,0)}
      if(prev)assert.ok(dist([x,lift],prev)<.16);
      prev=[x,lift];
    }
    near(prev[0],.18*stride);
  }
});

test('自助餐：手肘和手腕的剪影分開，久候能張望但不能帶動餐具',async()=>{
  const {service}=await import('../lobby-buffet.js');
  for(let q=0;q<4;q++){
    let looks=0;
    for(let n=0;n<=4500;n++){
      const t=n/50,pose=service(q,t);
      if(pose.look>.5){
        looks++;
        assert.equal(pose.sit,1);
        const next=service(q,t+.02);
        near(pose.tipX,next.tipX);near(pose.tipY,next.tipY);
      }
      for(const {sx,sy,ex,ey,ez,wx,wy,z} of pose.hands){
        near(Math.hypot(ex-sx,ey-sy,ez),33);
        near(Math.hypot(ex-wx,ey-wy,ez-z),33);
        assert.ok(Math.hypot(ex-sx,ey-sy)>12);
        assert.ok(Math.hypot(ex-wx,ey-wy)>10);
      }
    }
    assert.ok(looks>0);
  }
});

test('吃到飽：小份不夾第三塊，夾取、聲音、吃完、補回的份數一致',async()=>{
  const {service,cues}=await import('../lobby-buffet.js');
  for(let q=0;q<4;q++){
    const drops=cues.filter(([, ,name,x])=>name==='plate'&&x===q*640+353-52);
    const period=drops[0][0],orders=new Set();
    for(const [,at] of drops){
      const order=service(q,at);
      if(Math.abs(order.u-3.05)>1e-6)continue;
      orders.add(order.portions);
      const served=new Set(),replaced=new Set();
      let chimes=0;
      for(const [,mark] of drops)if((mark-at+period)%period<3)chimes++;
      assert.equal(chimes,order.portions);
      let last=0;
      for(let i=-40;i<1200;i++){
        const p=service(q,at+i*.04);
        if(p.u<last)break;
        last=p.u;
        if(p.carrying>=0)(p.stocking?replaced:served).add(p.carrying);
        assert.ok(p.taken<=p.delivered&&p.delivered<=p.portions);
        if(p.u>=16){
          assert.equal(p.restocked,p.portions);
          assert.equal(p.taken,p.portions);
          near(p.tipX,573);near(p.tipY,415);
        }
      }
      assert.ok(last>17.9);
      assert.equal(served.size,order.portions);
      assert.deepEqual(replaced,served);
    }
    assert.deepEqual(orders,new Set([2,3]));
  }
});

test('F1：離站後鬆開備戰姿勢，飛馳圈不假進站，回站前才就位',async()=>{
  const {field,teams,crewPose,timeline}=await import('../lobby-f1.js');
  const team=teams[0],stops=timeline.filter(e=>e[2]==='launch'&&e[4]===team);
  for(const [,launch] of stops)for(const k of [-1,1])for(const side of [-1,1]){
    const pose=t=>crewPose(field(t,team),k,side).people;
    const ready=pose(launch),rest=pose(launch+5);
    const next=launch+field(launch,team).remaining;
    assert.ok(rest[0].hip[2]>ready[0].hip[2]+4);
    for(let j=0;j<3;j++){
      assert.ok(dist(rest[j].head,ready[j].head)>3);
      for(let arm=0;arm<2;arm++)near(dist(ready[j].limbs[arm].ankle,rest[j].limbs[arm].ankle),0);
    }
    for(let t=launch+4;t<next-3;t+=.33){
      const people=pose(t);
      for(const p of people){
        assert.equal(p.lean,0);
        for(const l of p.limbs){
          near(dist(l.socket,l.knee),18);near(dist(l.knee,l.ankle),17);
          near(dist(l.shoulder,l.elbow),13);near(dist(l.elbow,l.hand),13.5);
        }
      }
      assert.ok(people[0].hip[2]>28);
    }
    near(dist(ready[0].hip,pose(next-.1)[0].hip),0);
  }
});

test('阿里山：停靠與通過都有，停站不響輪軌聲，聲源跟著同一車頭',async()=>{
  const {trainAt,cues,source}=await import('../lobby-alishan.js');
  const period=cues[0][0];
  let previous=trainAt(0),rests=0;
  const times=new Set();
  for(let n=1;n<=period*100+1;n++){
    const t=n/100,p=trainAt(t);
    if(p.hold)times.add(p.hold);
    if(previous.speed>.01&&p.speed<.01)rests++;
    assert.ok(p.x>=previous.x-1e-7&&p.x-previous.x<1.13);
    assert.ok(Math.abs(p.speed-previous.speed)<.21);
    previous=p;
  }
  assert.ok(times.size>2&&rests>1&&rests<6);
  const joints=cues.filter(c=>c[2]==='rail');
  assert.equal(joints.length,6*64);
  for(const [i,[,at]] of joints.entries()){
    assert.ok(trainAt(at).speed>0);
    near(trainAt(at).x-trainAt(0).x,20+40*i,.005);
    const path=source('rail',at);
    near(path.angleAt(.24),(trainAt(at+.24).x-618)*Math.PI/1280);
  }
  near(trainAt(period).x-trainAt(0).x,6*2560);
});

test('KTV：點歌在本段結束後才換，預告文字銜接，朋友有時看手機有時不看',async()=>{
  const {programAt}=await import('../lobby-ktv.js');
  let prev=programAt(0),confirmed,changes=0,shared=false,quiet=false;
  for(let i=1;i<=4200;i++){
    const p=programAt(i/10);
    if(p.track!==prev.track){
      assert.equal(p.track,confirmed);
      assert.equal(p.line,prev.following);
      changes++;confirmed=undefined;
    }
    if(p.requestAge>.44)confirmed=p.next;
    if(p.phoneAge>0&&p.share)shared=true;
    if(p.requestAge>2&&p.phoneAge< -25)quiet=true;
    prev=p;
  }
  assert.ok(changes>=12&&shared&&quiet);
});

test('紙雕：火車有長短不同的停靠，折返接縫方向不變',async()=>{
  const {trainPosition}=await import('../lobby-paper.js');
  let stops=[],wait=0;
  for(let i=1;i<=2250;i++){
    const x=trainPosition(i/10),last=trainPosition((i-1)/10);
    const dx=x-last+2400*Math.round((last-x)/2400);
    assert.ok(dx>=-1e-6&&dx<9.61);
    if(dx===0)wait++;
    else if(wait){stops.push(wait);wait=0}
  }
  assert.equal(new Set(stops).size,5);
});

test('台北：穿過觀眾的每台車只響一次，空車位不響，路上有不同長短的空檔',()=>{
  const src=read('world'),start=src.indexOf('let lastPass = -10');
  const heard=[[],[]],seen=[new Set(),new Set()];
  let time;
  const env={world:3,CustomEvent:class{constructor(name,{detail}){this.detail=detail}},
    document:{dispatchEvent({detail:{hz,path}}){
      assert.ok(Number.isFinite(path.angleAt(0)));
      heard[hz===86?0:1].push(time);
    }}};
  vm.runInNewContext(src.slice(start,src.indexOf('function draw()',start)),env);
  for(let i=0;i<=9000;i++){
    time=i/30;
    env.roadSound(time,false);
    // Locate lots from the camera's shader-space z, including negative indices.
    const eye=12+1.35*Math.sin(.19*time);
    const b=Math.floor((eye-time*2.5+29)/32),c=Math.floor((eye+time*4.1+21)/16);
    if(((3*b+1)%11+11)%11<7&&Math.abs(2.5*time-13+32*b-eye)<.1)seen[0].add(b);
    if((7*c+3)%19<12&&Math.abs(-4.1*time-13+16*c-eye)<.1)seen[1].add(c);
  }
  for(const [i,events] of heard.entries()){
    const ids=events.map(t=>{
      const eye=12+1.35*Math.sin(.19*t);
      return i?Math.floor((eye+t*4.1+21)/16):Math.floor((eye-t*2.5+29)/32);
    });
    assert.equal(ids.length,new Set(ids).size);
    assert.deepEqual(new Set(ids),seen[i]);
    const gaps=events.slice(1).map((t,j)=>t-events[j]);
    assert.ok(Math.max(...gaps)>1.6*Math.min(...gaps));
  }
});

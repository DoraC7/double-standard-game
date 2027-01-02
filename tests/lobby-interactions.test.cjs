const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const source=name=>fs.readFileSync(path.join(__dirname,'../lobby-'+name+'.js'),'utf8');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' != '+b);

test('阿里山：車停穩才開門，旅客踩穩每一階，離開門區才收梯並鳴笛',async()=>{
  const {trainAt,platformAt,cues,source}=await import('../lobby-alishan.js');
  const doors=cues.filter(c=>c[2]==='car-door');
  assert.equal(doors.length,6);
  for(const [,t] of doors){
    const train=trainAt(t);
    near(train.speed,0);
    near(source('car-door',t).angle,(train.x%2560-202-77-320)*Math.PI/1280);
    const a=platformAt(train),b=platformAt(trainAt(t+.39));
    near(Math.abs(a.open-b.open),.5);
  }
  for(const [,t] of cues.filter(c=>c[2]==='whistle'))near(platformAt(trainAt(t)).open,0);
  const trips=[],landings=new Set();
  let prev;
  for(let i=0;i<doors[0][0]*60;i++){
    const t=i/60,train=trainAt(t),{open,guest:g}=platformAt(train);
    if(open>0){near(train.speed,0);assert.ok(train.hold>=7)}
    if(g){
      if(!prev)trips.push([train.hold,g.exit]);
      if(g.n>6)near(open,1);
      if(prev)assert.ok(Math.hypot(g.x-prev.x,g.y-prev.y)<1);
      for(const [j,foot] of g.feet.entries()){
        if(foot.swing)continue;
        if(prev&&!prev.feet[j].swing){
          near(foot.x,prev.feet[j].x);near(foot.y,prev.feet[j].y);
        }
        if(foot.x>320&&g.n<10.5){
          assert.ok([392,377,362,347].includes(foot.y));
          landings.add(foot.y);
        }
      }
    }
    prev=g;
  }
  assert.deepEqual(trips,[[11,false],[7,true],[15,true],[15,false]]);
  assert.equal(landings.size,4);
});

test('便利商店：架上取走的罐子先掃碼，放上檯面，卡片接觸讀卡機才顯示 OK',()=>{
  const src=source('mart').replaceAll('export ','');
  const {visit,cues,gait,checkout,live,back,holding}=vm.runInNewContext(src+';({visit,cues,gait,checkout,live,back,holding})');
  const noop=()=>{},stub=new Proxy({},{get:()=>noop});
  const labels=new Map();
  const art=new Proxy({
    ctx:()=>stub,at:(x,y,k,paint)=>paint(),rand:()=>.5,
    text:(color,value,x,y)=>labels.set(x+','+y,value)
  },{get:(a,k)=>a[k]||noop});
  back(art,3);
  const tags=[438,455,472].map(x=>labels.get(x+',304'));
  const pos=t=>{labels.clear();live(art,0,t);return labels.get('581,335')};
  const taps=cues.filter(c=>c[2]==='tap');
  assert.equal(taps.length,9);
  const seen=new Set();
  for(const [,when] of cues.filter(c=>c[2]==='door')){
    const v=visit(when);
    if(seen.has(v.start))continue;
    seen.add(v.start);
    const payment=taps.filter(([,at])=>visit(at).start===v.start);
    assert.equal(payment.length,v.rider||v.browse?0:1);
    if(!payment.length)continue;
    const at=payment[0][1],sale=visit(at),paid=checkout(sale);
    assert.ok(holding(sale)&&sale.scan>0);
    near(sale.x,438);near(sale.y,418);
    assert.ok(gait(sale).feet.every(f=>f.lift<1e-7));
    near(paid.free,1);near(paid.tap,1);near(paid.card,1);near(paid.place,1);
    assert.ok(tags[sale.slot]);
    assert.equal(pos(at-.01),'$'+tags[sale.slot]);
    assert.equal(pos(at+.01),'OK');
    const pickup=visit(at+sale.tender*.49*sale.pace);
    near(checkout(pickup).free,0);near(checkout(pickup).card,0);
    assert.ok(holding(visit(at+(sale.tender*.49+1)*sale.pace)));
  }
  assert.equal(seen.size,18);
});

test('KTV：交麥空檔兩人都不唱、字幕不上色，接手後仍能唱完整行',async()=>{
  const {vocalAt}=await import('../lobby-ktv.js');
  for(let start=0;start<224;start+=4){
    let last=vocalAt(start);
    near(last.progress,0);
    for(let i=1;i<400;i++){
      const next=vocalAt(start+i/100);
      if(last.singer===-1&&next.singer===-1)near(next.progress,last.progress);
      assert.ok(next.progress>=last.progress&&next.progress-last.progress<.005);
      last=next;
    }
    assert.ok(last.progress>.995);
  }
  for(const [i,t] of [7,14,47,54,75,94].entries()){
    assert.equal(vocalAt(t-.1).singer,i%2);
    assert.equal(vocalAt(t+.8).singer,-1);
    assert.equal(vocalAt(t+1.8).singer,1-i%2);
  }
});

test('黑客松：56 輪四區輪調，手指落在出錯隊員的螢幕內，沒有誤指相鄰隊',()=>{
  const s=source('hackathon');
  const part=(a,b)=>s.slice(s.indexOf(a),s.indexOf(b,s.indexOf(a)));
  const run=vm.runInNewContext(`
    const {min,max,sin,floor}=Math,noop=()=>{},c={save:noop,restore:noop,translate:noop,scale:noop};
    const colors=[],ink='',ice='',dot=noop,poly=noop,box=noop;
    let tip,t;
    const line=(color,width,...xy)=>{if(width===2)tip=xy.slice(-2)};
    ${part('const slots=','const ratio=')}
    ${part('const rnd=','function box(')}
    ${part('const seats=','function courier(')}
    (time,q,j)=>{
      t=time;standings();
      const owner=bench(q,j);
      reviewer(0,0,1,owner);
      return {owner,tip,urgent,alarm:!!failed(time%42)};
    }
  `);
  const seats=new Set(),alerts=new Set();
  for(let q=0;q<4;q++)for(let j=0;j<4;j++)seats.add(run(0,q,j).owner);
  assert.equal(seats.size,16);
  for(let round=0;round<56;round++)for(const t of [3,27.1]){
    for(let q=0;q<4;q++)for(const j of [0,3]){
      const {owner,tip,urgent,alarm}=run(42*round+t,q,j);
      assert.equal(owner%8,q*2+Number(j===3));
      if(!alarm)continue;
      const gap=(j===0?135-66:444-375)-tip[0]-8*.88;
      const height=22-tip[1];
      const inside=Math.abs(gap)<25*.88&&height>=9*.88&&height<=39*.88;
      if(urgent===owner%8){assert.ok(inside);alerts.add(urgent)}
    }
  }
  assert.equal(alerts.size,8);
});

test('草原：大象鼻尖接到草才捲回嘴邊，水牛每次新水紋都從水面接觸開始',()=>{
  const s=source('savanna-fauna').replace('  globalThis.savannaPose =',
    '  Object.assign(globalThis,{trunkAngle,watering});globalThis.savannaPose =');
  const env={};vm.runInNewContext(s,env);
  let grips=0,bites=0,ripples=0,carrying=false,last;
  for(let i=0;i<16500;i++){
    const t=i/100,e=env.savannaPose('elephant',t),b=env.savannaPose('buffalo',t);
    const {grass,curl,lower}=e.bite;
    if(grass>0){
      near(e.reach,1);near(lower,1);
      if(!carrying||curl===1){
        let x=69,y=-94;
        for(let j=0;j<26;j++){
          const angle=env.trunkAngle((j+.5)/26,curl);
          x+=3.45*Math.sin(angle);y+=3.45*Math.cos(angle);
        }
        if(!carrying){assert.ok(Math.abs(x-85)<2&&y<0&&y>-12);grips++}
        if(curl===1){assert.ok(Math.hypot(x-55,y+77)<2);if(bites<grips)bites++}
      }
    }
    carrying=grass>0;
    if(b.sip&&(!last||b.sip.age<last.age)){
      const {angle,drop}=env.watering(b.feed,0,0);
      near(-62+drop+48*Math.sin(angle)+30.5*Math.cos(angle),0);
      near(b.reach,1);ripples++;
    }
    last=b.sip;
  }
  assert.ok(grips>7&&ripples>14);assert.equal(grips,bites);
});

test('KTV：兩個時鐘重合一輪，合唱拿穩再抬麥、放穩再鬆手，不和交麥或鼓掌衝突',async()=>{
  const {harmonyAt,vocalAt,cues}=await import('../lobby-ktv.js');
  const applause=cues.filter(c=>c[2]==='clap');
  let joins=0,singing=false;
  for(let i=0;i<2576*20;i++){
    const t=i/20,h=harmonyAt(t);
    if(!h){singing=false;continue}
    if(h.lift>0)near(h.grip,1);
    assert.ok(applause.every(([period,at])=>t%period<at-.25||t%period>=at+1.75));
    if(h.singing){
      near(h.lift,1);
      assert.notEqual(vocalAt(t).singer,-1);
      if(!singing){near(t%4,0);joins++}
    }
    singing=h.singing;
  }
  assert.ok(joins>14&&joins<84);
});

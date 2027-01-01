const test=require('node:test');
const assert=require('node:assert/strict');

test('便利商店的開門、取件和結帳跟著實際來客，沒買東西不掃碼',async()=>{
  const {visit,cues}=await import('../lobby-mart.js');
  const doors=cues.filter(c=>c[2]==='door'),period=doors[0][0];
  const scans=cues.filter(c=>c[2]==='scan');
  const kinds=new Set(),starts=new Set();
  assert.ok(period>240);
  for(const [,when] of doors){
    const v=visit(when);
    assert.equal(v.open,0);
    assert.ok(visit(when+.7*v.pace).open>.98);
    kinds.add(v.rider?'pickup':v.browse?'browse':'shop');
    starts.add(v.start);
    assert.equal(scans.filter(([,t])=>visit(t).start===v.start).length,v.browse?0:1);
  }
  assert.equal(kinds.size,3);
  assert.equal(starts.size*2,doors.length);
  for(const [,when] of scans){
    const v=visit(when);
    assert.ok(Math.abs(v.scan)<1e-9);
    if(!v.rider)assert.ok(Math.abs(v.x-438)<1e-8);
  }
});

test('便利商店跨景購物：逐幀檢查抵達冷藏櫃、穿過開門處與動線連續性',async()=>{
  const {visit,cues}=await import('../lobby-mart.js');
  const [period]=cues.find(c=>c[2]==='door');
  let prev=visit(0);
  for(let i=0;i<period*30;i++){
    const t=i/30,v=visit(t);
    if(v.rider)continue;
    assert.ok(v.open>=0&&v.open<=1);
    if(prev.start===v.start)assert.ok(Math.hypot(v.x-prev.x,v.y-prev.y)<6);
    if(Math.abs(v.y-376)<2)assert.ok(v.open>.99);
    if(v.phase===10)assert.ok(Math.abs(v.x-v.shelf-49)<1e-8);
    if(i%60===0)assert.deepEqual(visit(t),v);
    prev=v;
  }
  assert.deepEqual(visit(period),visit(0));
});

test('進出店的顧客和外送員：支撐腳不滑動、步幅有上限，停下時雙腳落地',async()=>{
  const {visit,gait,cues}=await import('../lobby-mart.js');
  const [period]=cues.find(c=>c[2]==='door');
  const crossing=new Set();
  let prev;
  for(let i=0;i<period*60;i++){
    const v=visit(i/60),{feet}=gait(v);
    assert.ok(feet.some(f=>f.lift<1e-8));
    assert.ok(Math.abs(feet[0].dx-feet[1].dx)<59);
    if(Math.abs(v.y-376)<1){
      assert.ok(v.open>.99);
      crossing.add(v.start+':'+(v.phase<6?'in':'out'));
    }
    if(prev&&prev.v.start===v.start){
      feet.forEach((f,j)=>{
        const last=prev.feet[j];
        const delta=Math.hypot(f.wx-last.wx,f.wy-last.wy);
        if(f.lift<1e-8&&last.lift<1e-8)assert.ok(delta<1e-7);
        assert.ok(delta<7);
      });
      if(v.x===prev.v.x&&v.y===prev.v.y)assert.ok(feet.every(f=>f.lift<1e-8));
    }
    prev={v,feet};
  }
  assert.equal(crossing.size,cues.filter(c=>c[2]==='door').length);
});

test('端碗和拿咖啡的顧客穿過 640 分區線，連餐點都在轉角貨架後才換人',async()=>{
  const {counterWalk,rightOverlap,pad}=await import('../lobby-mart.js');
  for(const [q,origin] of [[1,435],[2,445]]){
    const cross=counterWalk(origin,(640-origin)/(742-origin));
    assert.equal(cross.x,640);
    assert.ok(cross.size<1&&cross.floor<422);
    const end=counterWalk(origin,1);
    // The solid part of the endcap spans x=60..141 and y=173..371.
    assert.ok(end.x-33*end.size>640+60);
    assert.ok(end.x+46*end.size<640+141);
    assert.ok(end.floor-158*end.size>173&&end.floor+6*end.size<371);
    assert.ok(640+rightOverlap[q]>=end.x+46*end.size);
    assert.ok(pad>=rightOverlap[q]);
  }
});

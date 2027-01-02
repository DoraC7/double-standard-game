const {test}=require('node:test');
const assert=require('node:assert/strict');

test('F1：兩次進站交換分工時，技師腳位不動，身體不跟著輪胎飛移',async()=>{
  const {field,teams,crewPose,shoulder,timeline}=await import('../lobby-f1.js');
  const stops=timeline.filter(([, ,name,,team])=>name==='launch'&&team===teams[0]);
  const bases=new Map();
  for(const [,launch] of stops.slice(0,2)){
    const previous=new Map();
    for(let i=-500;i<=50;i++){
      const d=field(launch+i/100,teams[0]);
      for(const side of [-1,1])for(const k of [-1,1]){
        const {off,on,people,hx,hy,tipY}=crewPose(d,k,side);
        if(off>0&&on<1){
          assert.equal(d.lift,1);
          assert.equal(d.x,320);
          assert.ok(off===1||on===0);
        }
        if(i>=0)assert.equal(d.lift,0);
        if(people[0].lean===1)assert.equal(tipY,hy-6*d.lift);
        for(const p of people){
          const key=[k,side,Math.sign(p.x-hx)].join('/');
          if(!bases.has(key))bases.set(key,[p.x,p.y]);
          assert.deepEqual([p.x,p.y],bases.get(key));
          const {cx,cy}=shoulder(p,side),prev=previous.get(key);
          if(prev){
            assert.ok(Math.hypot(cx-prev.cx,cy-prev.cy)<.85);
            assert.ok(Math.hypot(p.wx-prev.wx,p.wy-prev.wy)<1.9);
          }
          previous.set(key,{cx,cy,wx:p.wx,wy:p.wy});
        }
      }
    }
  }
  assert.equal(bases.size,12);
});

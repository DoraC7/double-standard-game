const test=require('node:test');
const assert=require('node:assert/strict');
const near=(x,y)=>assert.ok(Math.abs(x-y)<1e-6,x+' != '+y);

test('林鐵：列車完全進山後才換車號，山裡不響輪軌聲，下一班先煞停再發車',async()=>{
  const {trainAt,cues,timeline,notice,source}=await import('../lobby-alishan.js');
  const period=cues[0][0],seen=new Map(),gaps=[];
  let previous=trainAt(0),left;
  for(let n=0;n<period*20;n++){
    const t=n/20,p=trainAt(t),{unit}=p;
    const label=notice(p).label;
    assert.ok(p.speed>=-1e-6&&p.speed<=60);
    if(p.visible){
      assert.ok(label.includes('DL'+unit.number));
      if(!previous.visible)gaps.push(t-left);
      if(!seen.has(unit.number))seen.set(unit.number,p);
      if(unit.kind==='客車'&&!p.incoming&&p.elapsed<p.dwell){
        near(p.speed,0);
        near(p.x%2560,606);
      }
    }else{
      if(previous.visible)left=t;
      const x=p.x%2560;
      assert.ok(x-709>1190&&x+143<2380);
      const clock=label.match(/(\d+):(\d+)$/);
      assert.ok(clock);
      assert.equal(+clock[1]*60+Number(clock[2]),Math.ceil(p.remaining));
      assert.ok(label.includes('DL'+trainAt(t+p.remaining+.01).unit.number));
    }
    if(unit.number!==previous.unit.number)assert.ok(!previous.visible&&!p.visible);
    previous=p;
  }
  assert.equal(seen.size,6);
  assert.equal(gaps.length,6);
  assert.ok(Math.min(...gaps)>70&&new Set(gaps).size>3);
  const jobs=[...seen.values()].map(p=>p.unit);
  assert.equal(jobs[1].kind,'客車');
  assert.equal(jobs.filter(j=>j.hold).length,5);
  for(const job of jobs)if(job.kind==='客車')assert.ok(job.hold+job.clear>=14);
  for(const [,t,name] of timeline){
    const p=trainAt(t);
    assert.ok(p.visible);
    if(name==='rail'){
      const {level}=source(name,t);
      assert.ok(level>0&&level<=1&&p.speed>0);
    }else near(p.speed,0);
  }
  near(trainAt(period).speed,0);
  assert.equal(trainAt(period).unit.number,trainAt(0).unit.number);
});

test('阿里山：同一位乘客從座位走到月台或反向入座，候車者讓出階梯和出口',async()=>{
  const {cues,trainAt,platformAt,windowSeat,mapWalk}=await import('../lobby-alishan.js');
  const trips=[],visits=new Set();
  let last=null;
  for(let i=0;i<cues[0][0]*30;i++){
    const train=trainAt(i/30),stop=platformAt(train),seat=windowSeat(train,stop);
    const guest=stop.guest;
    assert.ok(!seat||(!guest&&train.unit.kind==='客車'));
    if(guest){
      if(!last?.guest){
        if(guest.exit)assert.equal(last.seat.id,guest.id);
        trips.push(guest.exit);
      }
    }else if(last?.guest&&!last.guest.exit)assert.equal(seat.id,last.guest.id);
    const walkers=[false,true].map(k=>mapWalk(train,k));
    if(guest||train.incoming&&train.visible)assert.ok(walkers.every(w=>!w));
    if(walkers[0]&&walkers[1])assert.ok(walkers[1].x-walkers[0].x>49);
    walkers.forEach((w,j)=>{
      if(!w)return;
      if(w.read>0)visits.add(train.i);
      w.feet.forEach((f,k)=>{
        const prev=last?.walkers[j]?.feet[k];
        if(prev&&prev.lift<1e-9&&f.lift<1e-9)near(f.x,prev.x);
      });
    });
    last={guest,seat,walkers};
  }
  assert.deepEqual(trips,[false,true,true,false]);
  assert.equal(visits.size,6);
});

test('冷藏區：同伴分開進出，推車與腳不重疊，買走和放回都有完整起訖',async()=>{
  const {aisleAt}=await import('../lobby-mart.js');
  let start=0;
  const outcomes=new Set();
  for(let i=0;i<9;i++){
    const trip=aisleAt(start+.0001).trip;
    let last,exposed=false;
    const sample=u=>aisleAt(start+u*trip.pace);
    for(let j=0;j<trip.duration/trip.pace*50;j++){
      const p=sample(j/50),{lead,friend,item}=p;
      if(lead.x<380)exposed=true;
      if(friend&&friend.x<401)assert.ok(friend.x-lead.x>62*lead.size+22*friend.size);
      if(item.held){
        near(lead.x,150);
        if(friend)near(friend.x,266);
        assert.ok(p.take-p.put>.99);
        if(p.release>.1)assert.ok(p.accept>.97);
      }
      if(last)for(const who of ['lead','friend']){
        const a=p[who],b=last[who];
        if(!a)continue;
        assert.ok(Math.hypot(a.x-b.x,a.floor-b.floor)<2.5);
        for(const k of [-1,1]){
          const wx=h=>h.x+h.foot(k).x*h.size;
          assert.ok(Math.abs(wx(a)-wx(b))<6);
        }
      }
      last=p;
    }
    assert.ok(exposed&&last.lead.x-40>=386);
    assert.ok(!last.friend||last.friend.x-40>=386);
    assert.equal(last.item.inCart,trip.buy);
    assert.equal(last.item.refill,Number(trip.buy));
    if(!trip.buy){near(last.item.x,last.shelf);near(last.item.y,290)}
    outcomes.add(trip.share+'-'+trip.buy);
    start=trip.start+trip.duration;
  }
  assert.equal(outcomes.size,4);
});

test('便利商店：收銀、咖啡、關東煮都會移位整理，但交易時不去做別的事',async()=>{
  const {workAt}=await import('../lobby-mart.js');
  for(let q=0;q<=2;q++){
    const jobs=new Set(),visits=new Set();
    let prev,home=[530,273,314][q];
    for(let i=0;i<780*12;i++){
      const {job,order}=workAt(i/12,q);
      const x=job?home+(job.target-home)*job.walk:home;
      if(prev!==undefined)assert.ok(Math.abs(x-prev)<12);
      prev=x;
      visits.add(order.start);
      if(!job)continue;
      if(q===0){
        if(order.rider)assert.ok(order.phase>9.45);
        else if(!order.browse)assert.ok(order.scan< -1.99||order.scan>4.29);
      }else assert.ok(order.u>(q===1?9.65:13.4));
      if(job.use>.99)jobs.add(job.kind);
    }
    assert.ok(jobs.size>=2);
    assert.equal(visits.size,[18,11,13][q]);
  }
});

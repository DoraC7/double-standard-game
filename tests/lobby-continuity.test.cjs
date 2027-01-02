const {test}=require('node:test');
const assert=require('node:assert/strict');

test('阿里山：兩個分區共同畫出跨界的整隻鳥',async()=>{
  const {flock}=await import('../lobby-alishan.js');
  for(const t of [39.3,39.8,40.3]){
    const wings=[];
    for(const q of [2,3]){
      flock((color,points)=>{
        if(color==='#3c3144'&&Math.abs(points[2]+640*q-1920)<9)
          wings.push(points.map((n,i)=>i%2?n:n+640*q));
      },q,t,590-640*(q-2),690-640*(q-2));
    }
    assert.equal(wings.length,2);
    assert.deepEqual(wings[0],wings[1]);
  }
});

test('F1：長短不同的進站間隔，圈中車距和每次經過的聲源保持一致',async()=>{
  const {teams,timeline,field,source}=await import('../lobby-f1.js');
  const period=timeline[0][0];
  const stops=timeline.filter(([, ,sound,,team])=>sound==='brake'&&team===teams[0]).map(x=>x[1]);
  assert.ok(new Set(stops.slice(1).map((t,i)=>Math.round(t-stops[i]))).size>=4);
  const wrap=d=>d-2560*Math.round(d/2560);
  for(const [,t,name,x,team] of timeline){
    if(name!=='pass')continue;
    const audio=source(name,t,x,team);
    assert.ok(Math.abs(wrap(field(t+.55,team).x-x))<2);
    for(const dt of [0,.56,1.1])
      assert.ok(Math.abs(wrap(audio.angleAt(dt)*1280/Math.PI+320-field(t+dt,team).x))<.001);
  }
  let prev;
  for(let t=0;t<period+1;t+=1/60){
    const cars=teams.map(team=>field(t,team));
    cars.forEach(({x,y},i)=>{
      const other=cars[(i+1)%cars.length];
      assert.ok(Math.abs(y-other.y)>56||Math.abs(wrap(x-other.x))>180);
      if(prev)assert.ok(Math.abs(wrap(x-prev[i].x))<10);
    });
    prev=cars;
  }
});

test('吃到飽：停箸不會卡住備餐，取餐與放盤事件仍跟著各桌',async()=>{
  const {service,cues}=await import('../lobby-buffet.js');
  for(let q=0;q<4;q++){
    let independent=false;
    for(let t=0;t<55;t+=.1){
      const p=service(q,t),next=service(q,t+.1);
      if(p.sit===1&&p.u===next.u&&Math.abs(p.toolX-next.toolX)>1)independent=true;
    }
    assert.ok(independent);
    const plates=cues.filter(([, ,name,x])=>name==='plate'&&Math.floor(x/640)===q);
    for(const [,at] of plates){
      const {u}=service(q,at);
      assert.ok([3.05,4.36,5.67,8.95,16.12].some(t=>Math.abs(t-u)<1e-6)||u>11&&u<14);
    }
  }
});

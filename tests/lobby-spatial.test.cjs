const {test}=require('node:test');
const assert=require('node:assert/strict');

test('三車的音效沿實際路線移動，跨圈時不換車',async()=>{
  const {teams,cues,field,source}=await import('../lobby-f1.js');
  assert.equal(cues.length,30);
  for(const [i,[period,at,name,x]] of cues.entries()){
    const team=teams[Math.floor(i/10)];
    for(const delay of [0,.07,.119]){
      const t=period+at+delay;
      const sound=source(name,t,x);
      const duration={brake:.74,air:.27,pass:1.1,launch:2.25}[name];
      for(let n=0;n<=12;n++){
        const dt=n*duration/12;
        const expected=(field(t+dt,team).x-320)*Math.PI/1280;
        assert.ok(Math.abs(Math.sin((sound.angleAt(dt)-expected)/2))<1e-6,team.name+':'+name);
      }
    }
  }
});

test('便利商店門口、掃碼機和咖啡取餐區位於不同方向',async()=>{
  const {source}=await import('../lobby-mart.js');
  assert.equal(source('door').angle,0);
  assert.equal(source('scan').angle,261*Math.PI/1280);
  assert.equal(source('ding').angle,703*Math.PI/1280);
  assert.equal(source('rain'),undefined);
});

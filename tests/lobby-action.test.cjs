const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

test('阿里山：山霧跨過四條接縫時，中心、高度和大小一致',async()=>{
  const {mist}=await import('../lobby-alishan.js');
  for(let q=0;q<4;q++)for(const t of [0,11.8,25.7,183,762]){
    function edge(panel,line){
      const parts=[];
      mist((color,x,y,w,h)=>{
        if(Math.abs(x-line)<w)parts.push([Math.round((x-line)*1e6),y,w,h]);
      },panel,t,0,640);
      return parts;
    }
    const a=edge(q,640),b=edge((q+1)%4,0);
    assert.deepEqual(a,b);
  }
});

test('草原：四腳站穩才低頭，長時間停留時會抬頭再吃',()=>{
  const env=vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../lobby-savanna-fauna.js'),'utf8'),env);
  for(const animal of ['rhino','buffalo','elephant']){
    let last=0,down=0,look=false;
    for(let i=0;i<16500;i++){
      const {feet,feed,reach}=env.savannaPose(animal,i/100);
      assert.ok(Math.abs(feed-last)<.022);
      if(feed>.001){
        assert.ok(feet.every(f=>f.up<1e-7));
        assert.equal(reach,1);
      }
      if(feed>=.9&&last<.9)down++;
      if(last>.001&&feed<=.001&&reach===1)look=true;
      last=feed;
    }
    assert.ok(down>7&&look);
  }
});

test('吃到飽：叉子或筷子放穩後可繼續咀嚼，未舉起下一口',async()=>{
  const {service}=await import('../lobby-buffet.js');
  for(let q=0;q<4;q++){
    let moving=false;
    for(let i=0;i<600;i++){
      const g=service(q,i/10),next=service(q,i/10+.1);
      if(g.sit!==1||g.u!==next.u||Math.abs(next.jaw-g.jaw)<.15)continue;
      assert.deepEqual([g.tipX,g.tipY,g.taken],[next.tipX,next.tipY,next.taken]);
      moving=true;
    }
    assert.ok(moving);
  }
});

test('矩陣雨夜：探測器聲源跟機身同步穿越屋頂中心，不使用列車軌跡',async()=>{
  const {source,cues}=await import('../lobby-matrix.js');
  const probes=cues.filter(c=>c[2]==='probe');
  assert.equal(probes.length,7);
  for(const [period,when] of probes)for(const lag of [0,.08]){
    const {angleAt}=source('probe',period+when+lag);
    for(const dt of [0,1.425-lag,2.7]){
      const x=320+angleAt(dt)*1280/Math.PI;
      assert.ok(Math.abs(x-(-133+906*(dt+lag)/2.85))<1e-6);
    }
  }
});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');

test('每座遠山有獨立峰谷、明暗和景深，且不覆蓋近景',()=>{
  const src=fs.readFileSync(path.join(__dirname,'../lobby-world.js'),'utf8');
  const start=src.indexOf('  function reliefMap(');
  const end=src.indexOf('  function uploadRelief(',start);
  const bake=vm.runInThisContext('('+src.slice(start,end)+')');
  const n=256;
  for(const scene of [2,4,6]){
    const map=bake(scene,n);
    // Decode the same high and low channels as the fragment shader.
    function height(x,z){
      const i=Math.floor(n*(.5+x/240)),j=Math.floor(n*(.5+z/240));
      const k=4*(i+n*j);
      return (map[k]*256+map[k+1])/1024;
    }
    const profiles=[];
    let sun=0,shade=0;
    for(let i=0;i<map.length;i+=4){
      if(map[i]<12)continue;
      if(map[i+2]>230)sun++;
      if(map[i+2]<25)shade++;
    }
    assert.ok(sun>500&&shade>500,'sunlight must vary across slopes');
    for(let sector=0;sector<12;sector++){
      const peaks=[],ranges=[];
      for(let d=sector*30;d<(sector+1)*30;d++){
        const a=d*Math.PI/180;
        let max=0,range=0;
        for(let r=0;r<=119;r+=.5){
          const h=height(r*Math.cos(a),r*Math.sin(a));
          if(r<23)assert.equal(h,0);
          if(h>max){max=h;range=r}
        }
        assert.ok(max>2&&max<44,'missing ridge or clipped summit at '+d);
        peaks.push(max);ranges.push(range);
      }
      assert.ok(Math.max(...peaks)-Math.min(...peaks)>1);
      assert.ok(Math.max(...ranges)-Math.min(...ranges)>5);
      profiles.push(peaks.map(Math.round).join(','));
    }
    assert.equal(new Set(profiles).size,12);
    assert.deepEqual(map,bake(scene,n),'context restoration should not move a ridge');
  }
});

test('矩陣雨夜：每次傳送依序亮七櫃，聲源對齊，空檔不重播',async()=>{
  const {packet,cues,source}=await import('../lobby-matrix.js');
  const transfers=cues.filter(row=>row[2]==='data');
  const directions=new Set();
  for(const [period,at,,x] of transfers){
    assert.equal(x,1600);
    for(const t of [at,at+period]){
      assert.equal(packet(t-.04),null);
      const first=packet(t+.01);
      const {rackAngle}=source('data',t+.01);
      directions.add(first.reverse);
      for(let j=0;j<7;j++){
        const burst=packet(t+.115*j+.01);
        const rack=burst.reverse?6-j:j;
        const expected=(1280+81+80*rack-320)*Math.PI/1280;
        assert.ok(Math.abs(rackAngle(j)-expected)<.003);
      }
      assert.equal(packet(t+3.8),null);
    }
  }
  assert.equal(directions.size,2);
});

test('F1：終點顯示的三個光點跟著實車，越線時通過中線',async()=>{
  const {field,teams,live}=await import('../lobby-f1.js');
  const dots=new Map();
  const art={ctx:()=>({translate(){}}),text(){},path(){},box(){},glow(){},at(){},layer:()=>()=>{},
    oval(color,x,y,r){if(r===5)dots.set(color,[x,y])}};
  // Observe the board independently of the cached chassis artwork.
  for(const t of [.5,4.1,12,18,39,94,187]){
    dots.clear();
    live(art,2,t,0,640);
    for(const [i,team] of teams.entries()){
      const [x,y]=dots.get(team.color);
      const world=field(t,team).x;
      assert.equal(y,489+21*i);
      const dx=((world-1600+3840)%2560)-1280;
      assert.ok(Math.abs((x-342)/302-dx/2560)<1e-6);
    }
  }
});

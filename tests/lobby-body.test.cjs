const {test}=require('node:test');
const assert=require('node:assert/strict');
const distance=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,a+' != '+b);

test('換胎期間關節不跳位，前後兩組技師骨段等長、腳不滑、手貼胎肩',async()=>{
  const {field,teams,crewPose,tyrePose}=await import('../lobby-f1.js');
  for(const bay of [-1,1])for(const side of [-1,1])for(const k of [-1,1]){
    let prev;
    for(let i=0;i<=450;i++){
      const d={...field(i/100,teams[0]),bay};
      const {people,off,on}=crewPose(d,k,side);
      const tyre=tyrePose(k,side,off,on,bay);
      people.forEach((p,j)=>{
        close(distance(p.hip,p.chest),22);
        close(distance(p.chest,p.head),9);
        p.limbs.forEach((l,index)=>{
          close(distance(l.socket,l.knee),18);
          close(distance(l.knee,l.ankle),17);
          close(distance(l.shoulder,l.elbow),13);
          close(distance(l.elbow,l.hand),13.5);
          if(prev){
            const old=prev[j].limbs[index];
            close(distance(old.ankle,l.ankle),0);
            for(const key of ['knee','hand','elbow','shoulder'])
              assert.ok(distance(old[key],l[key])<2.1,key);
          }
          if(j&&p.lean===1){
            const x=j===1?tyre.oldX:tyre.newX;
            const y=j===1?tyre.oldY:tyre.newY;
            const [gx,gy]=p.project(l.hand);
            close(gx,320+x+p.dir*10);
            close(gy,414+y-6*d.lift+side*.56*(index?6:-6)-10*Math.sqrt(1-.56**2));
          }
        });
      });
      prev=people;
    }
  }
});

test('顧客走過轉角時支撐腳維持同一地面位置，髖到踝不超過兩段腿長',async()=>{
  const {counterWalk,counterFoot}=await import('../lobby-mart.js');
  for(const origin of [435,445])for(const k of [-1,1]){
    let previous;
    for(let i=0;i<=(742-origin)*10;i++){
      const stride=i/10,w=counterWalk(origin,stride/(742-origin)),{x,y}=counterFoot(w,stride,k);
      const bob=2.2*Math.sin(stride/28*Math.PI)**2;
      assert.ok(Math.hypot(x-k*8,y+57+bob)<66);
      const phase=((stride+Math.max(0,w.x-545))/56+(k<0?.5:0)+.25)%1;
      const foot=[w.x-w.size*x,w.floor+w.size*y];
      if(previous&&phase<.5)close(distance(previous,foot),0);
      previous=phase<.5?foot:null;
    }
  }
});

test('矩陣雨夜六次列車通過時，聲源由左到右跟著車廂，和探測器分開',async()=>{
  const {source,cues}=await import('../lobby-matrix.js');
  const trains=cues.filter(c=>c[2]==='metro');
  assert.equal(trains.length,6);
  for(const [,at] of trains){
    const {angleAt}=source('metro',at);
    close(angleAt(0),Math.PI/4);
    close(angleAt(715/398),Math.PI/2);
    close(angleAt(3.55),3*Math.PI/4);
  }
});

const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

test('3D：降載只壓縮觀景窗周邊，反向取樣還原原座標，標準畫質保持整張圖',()=>{
  const src=read('lobby-world.js');
  const env=vm.createContext({});
  vm.runInContext(src.slice(src.indexOf('function traceRegion('),src.indexOf('function initialize(')),env);
  for(const [w,h,width,height,box] of [
    [215,464,390,844,{left:15,right:375,top:157,height:310}],
    [704,396,1280,720,{left:645,right:1198,top:101,height:436}],
    [648,300,844,390,{left:27,right:817,top:113,height:300}]
  ])for(const level of [0,-1,-2]){
    const {x,y,stride,edges}=env.traceRegion(w,h,level,box,width,height);
    assert.equal(stride,1-level);
    assert.ok(level<0?x*y<w*h:x===w&&y===h);
    for(const [axis,full,compressed,lo,hi] of [
      [0,w,x,box.left/width,box.right/width],
      [1,h,y,1-(box.top+box.height*.78)/height,1-(box.top+box.height*.14)/height]
    ]){
      const a=edges[axis],b=edges[axis+2];
      let previous=-1;
      for(let p=0;p<=full;p+=.5){
        const upper=b+a*(stride-1);
        const margin=Math.min(p/stride,a)+Math.max(p-upper,0)/stride;
        const sample=p-(stride-1)*margin;
        const back=sample+(stride-1)*(Math.min(sample,a)+Math.max(0,sample-b));
        assert.ok(Math.abs(back-p)<1e-6&&sample>previous);
        if(p>=lo*full&&p<=hi*full)assert.equal(sample,p-(stride-1)*a);
        previous=sample;
      }
      assert.ok(Math.abs(previous-compressed)<1e-6);
    }
  }
});

test('F1：只重用待命畫面，兩排分開更新，操作與就位前後逐幀繪製',()=>{
  const src=read('lobby-f1.js'),calls=[];
  const env=vm.createContext({document:{createElement:()=>({})},paintCrew(a,side,d){calls.push([side,d.age])}});
  vm.runInContext(src.slice(src.indexOf('const waiting='),src.indexOf('function paintCrew(')),env);
  const a={layer(w,h,paint){paint();return ()=>{}},ctx:()=>({translate(){}})};
  const show=(age,remaining=15)=>{for(const side of [-1,1])env.mechanics(a,side,{age,remaining,num:'07',rim:'a'})};
  show(1);show(1.01);show(5);show(5.01);
  assert.equal(calls.length,8);
  show(8);show(8.01);assert.equal(calls.length,10);
  show(8.10);assert.equal(calls.length,11);
  show(8.18);assert.equal(calls.length,12);
  show(30,2);show(30.01,1.99);assert.equal(calls.length,16);
});

test('操場和草原：慢速轉向直接畫最新動作，晚到的舊圖不倒退，停穩後恢復背景繪製',async()=>{
  const src=read('lobby-ring.js');
  for(const scene of ['school','savanna']){
    let worker,closed=0;
    const env=vm.createContext({OffscreenCanvas:class{},Worker:class{
      constructor(){worker=this}
      postMessage(msg){this.frame=msg}
    }});
    vm.runInContext(src.slice(src.indexOf('export function actorStrip'),src.indexOf('function paintStrip')).replace('export ','').replace('import.meta.url',"'ring'")+';function paintStrip(){return []}',env);
    const render=env.actorStrip(scene,()=>{});
    const ctx={getTransform:()=>({e:0,f:0}),save(){},resetTransform(){},drawImage(){},restore(){}};
    const draw=(t,x)=>render(ctx,true,t,x,20,0,40,1,{key:1,w:800});
    const flush=()=>worker.onmessage({data:{...worker.frame,image:{close(){closed++}}}});
    assert.equal(draw(1,60).time,1);
    assert.equal(draw(1.08,80),undefined);
    flush();assert.equal(closed,1);
    assert.equal(draw(1.4,95),undefined);
    assert.equal(draw(2.02,95).time,2.02);
    flush();assert.equal(draw(2.05,95).time,2.02);
  }
});

test('全景：暫停點按只重畫一次，拖曳後取消或切到背景都會結束預覽',()=>{
  const src=read('lobby-world.js');
  let paused=true,views=0,settles=0;
  const frames=[],poster=new EventTarget(),win=new EventTarget(),doc=new EventTarget();
  Object.assign(poster,{clientWidth:360,clientHeight:590,setPointerCapture(){}});
  doc.addEventListener('lobby-view',()=>views++);
  doc.addEventListener('lobby-settle',()=>settles++);
  const env=vm.createContext({
    poster,canvas:{style:{}},window:win,document:doc,Event,world:1,spherical:false,
    motion:{matches:false},body:{classList:{contains:()=>paused}},
    controls:{children:Array.from({length:7},()=>({}))},
    requestAnimationFrame(cb){frames.push(cb);return frames.length}
  });
  const section=(from,to)=>src.slice(src.indexOf(from),src.indexOf(to));
  vm.runInContext(section('const settleView=', 'keys.forEach(')+
    section('let angle = 0,','// Bake the two roadside signs')+
    ';function compass(){};this.state=()=>[angle,!!(drag&&dragged)]',env);
  function pointer(type,x){
    const target=type==='pointercancel'?win:poster;
    target.dispatchEvent(Object.assign(new Event(type),{pointerId:7,isPrimary:true,button:0,pointerType:'touch',clientX:x,clientY:80}));
  }
  const flush=()=>frames.splice(0).forEach(fn=>fn(100));
  env.move('ArrowRight');flush();
  assert.equal(env.state()[0],1/12);
  assert.equal(views,1);assert.equal(frames.length,0);
  for(const end of ['pointercancel','lostpointercapture','blur','visibilitychange']){
    pointer('pointerdown',130);pointer('pointermove',85);flush();
    assert.ok(env.state()[1]);
    if(end==='blur')win.dispatchEvent(new Event(end));
    else if(end==='visibilitychange'){doc.hidden=true;doc.dispatchEvent(new Event(end));doc.hidden=false}
    else pointer(end,85);
    pointer('lostpointercapture',85);
    assert.ok(!env.state()[1]);flush();
  }
  assert.equal(settles,4);
  paused=false;env.move('ArrowLeft');flush();
  assert.equal(frames.length,1);
  env.motion.matches=true;flush();
  assert.equal(frames.length,0);
});

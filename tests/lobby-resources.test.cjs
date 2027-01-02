const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');

function section(scene,from,to){
  const src=readFileSync(join(__dirname,'..','lobby-'+scene+'.js'),'utf8');
  const start=src.indexOf(from),end=src.indexOf(to,start);
  assert.ok(start>=0&&end>start,scene+': '+from);
  return src.slice(start,end);
}

test('夜市：多輪行人共用固定容量，剛用過的動作不丟，換人時清掉舊圖',()=>{
  let made=0;
  function surface(){
    made++;
    return {getContext(){return {clearRect:(x,y,w,h)=>{
      assert.deepEqual([x,y,w,h],[0,0,this.width,this.height]);
      this.cleared=true;
    }}}};
  }
  const {poseStrip,poses}=vm.runInNewContext(
    section('taiwan','const poses=new Map()','function walker(')+';({poseStrip,poses})',{surface});
  const hot=poseStrip(1);
  hot.done.add(2);
  for(let i=0;i<505;i++){
    assert.equal(poseStrip(1),hot);
    assert.ok(hot.done.has(2));
    const id=i%101;
    if(id===1)continue;
    const sheet=poseStrip(id);
    if(sheet.owner!==undefined&&sheet.owner!==id){
      assert.ok(sheet.cleared);
      assert.equal(sheet.done.size,0);
    }
    sheet.owner=id;sheet.cleared=false;sheet.done.add(12);
  }
  assert.equal(made,poses.size);
  assert.ok(made>1&&made*hot.width*hot.height*4<=12*1024*1024);
});

test('人物：同髮型不同髮色，換方向或重新入鏡不能沿用前一人的髮色',()=>{
  let paint=null,used=null,prints=0;
  const c=new Proxy({},{get:()=>()=>{}});
  const {face}=vm.runInNewContext(
    section('stage','const portraits=new Map()','let visibleLeft,visibleRight;')+';({face})',{
      c,path(){},oval(color,x,y,r){if(r===18.7)paint=color},
      layer(w,h,draw){draw();prints++;const cached=paint;return ()=>{used=cached}}
    });
  for(const id of [0,4,8,4,0,8]){
    const hair=['#291b31','#191a26','#553039'][id%3];
    face(id,'#edaa7d',hair,false,3,{},false,0,.3);
    assert.equal(used,hair);
  }
  assert.equal(prints,3);
});

test('便利商店：窗外九趟車的輪胎接地、滾動距離等於車身位移，燈光離開後才換車',()=>{
  const {traffic,passingCar}=vm.runInNewContext(
    section('mart','const pick=','export const cues=')+'\nconst {cos,sin}=Math;\n'+
    section('mart','function passingCar(','export function live(')+';({traffic,passingCar})');
  function sample(t){
    const wheels=[],angles=[];
    passingCar({box(){},glow(){},oval(color,x,y,r){
      if(r===9){wheels.push(x);assert.equal(y+r,333)}
    },path(color,[x,y,u,v]){angles.push(Math.atan2(v-y,u-x))}},t,0,640);
    return {wheels,angles};
  }
  for(const {start,duration,speed} of traffic.slots){
    assert.equal(sample(start).wheels.length,0);
    assert.equal(sample(start+duration-.001).wheels.length,0);
    const t=start+465/speed,a=sample(t),b=sample(t+1/60);
    assert.equal(a.wheels.length,2);
    assert.equal(a.wheels[1]-a.wheels[0],61);
    for(let j=0;j<2;j++){
      const dx=b.wheels[j]-a.wheels[j],angle=b.angles[j]-a.angles[j];
      assert.ok(dx<0&&Math.abs(dx-9*Math.atan2(Math.sin(angle),Math.cos(angle)))<1e-8);
    }
  }
});

test('黑客松：56 輪輪調中，出錯隊伍未提前送件，倒數結束前八隊均已交件',()=>{
  const state=vm.runInNewContext(
    'const floor=Math.floor;let t;'+section('hackathon','const slots=','const ratio=')+
    ';at=>{t=at;standings();return {urgent,finish,failed}}');
  const people=new Set();
  for(let n=0;n<56;n++){
    const {urgent,finish,failed}=state(n*42);
    people.add(urgent);
    assert.equal(new Set(finish).size,8);
    assert.ok(Math.min(...finish)>0&&Math.max(...finish)<36);
    for(let j=0;j<360;j++){
      const s=j/10;
      if(failed(s))assert.ok(s<finish[urgent]);
    }
    assert.equal(finish[urgent],Math.max(...finish));
  }
  assert.equal(people.size,8);
});

test('Vegas：四車道 24 台車跨完整號誌循環不重疊、不倒車，接縫也保持車距',()=>{
  const {stripTraffic}=vm.runInNewContext(
    section('world','const stripReaction','// Only the Strip')+';({stripTraffic})');
  const current=[],brakes=[],previous=[];
  const wrap=x=>x-136*Math.round(x/136);
  for(let tick=0;tick<=54*60;tick++){
    stripTraffic(tick/60,current,brakes);
    assert.equal(current.length,24);
    for(let i=0;i<24;i++){
      if(tick){
        const delta=wrap(current[i]-previous[i])*(i%2?-1:1);
        assert.ok(delta>=-1e-7&&delta<.06);
      }
      for(let j=i+4;j<24;j+=4)assert.ok(Math.abs(wrap(current[i]-current[j]))>2*1.46);
      previous[i]=current[i];
    }
  }
});

test('台北：旋轉後的 101 基座和街道兩側的排水溝、車道分開',()=>{
  const src=readFileSync(join(__dirname,'..','lobby-world.frag'),'utf8');
  const vector=re=>src.match(re)[1].split(',').map(Number);
  const [x,,z]=vector(/const vec3 Taipei101 = vec3\(([^)]+)\)/);
  const [a,b,c,d]=vector(/p\.xz=mat2\(([^)]+)\)\*p\.xz/);
  const [w,,h]=vector(/float podium=box\(p-vec3\([^)]+\),vec3\(([^)]+)\)/);
  const det=a*d-b*c;
  const corners=[];
  for(const i of [-w,w])for(const j of [-h,h]){
    corners.push([x+(d*i-c*j)/det,z+(a*j-b*i)/det]);
  }
  // All corners must be on the SAME side of the road, not just outside it.
  const side=Math.sign(x);
  for(const [px,pz] of corners){
    assert.ok(side*px>3.1);
    assert.ok(Number.isFinite(pz));
  }
});

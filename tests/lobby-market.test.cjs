const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const src=readFileSync(join(__dirname,'..','lobby-taiwan.js'),'utf8');
function section(start,end){
  const a=src.indexOf(start),b=src.indexOf(end,a);
  assert.ok(a>=0&&b>a,start);
  return src.slice(a,b);
}
const {marketShifts,serviceAt,marketContacts,cashContact,mealContact}=vm.runInNewContext(
  section('function marketShifts','export function startTaiwan')+
  ';({marketShifts,serviceAt,marketContacts,cashContact,mealContact})');
const shifts=[marketShifts(0),marketShifts(1),null,marketShifts(3)];
const dist=([x,y],[u,v])=>Math.hypot(x-u,y-v);
function visits(check){
  for(const zone of [0,1,3])for(const side of [0,1]){
    const plan=shifts[zone],offset=plan.period[side]-plan.offset[side];
    let end=0;
    for(const v of plan.visits[side]){
      assert.ok(v.at>=end&&v.at<v.stand&&v.stand<v.leave&&v.leave<v.end);
      end=v.end;
      check({v,zone,side,at:t=>serviceAt(plan,side,offset+t),
        time:s=>offset+v.stand+(v.leave-v.stand)*s/10});
    }
    assert.ok(end<plan.period[side]);
  }
}

test('六攤：每趟從巷口走出再繞回，不穿櫃、不滑步，轉頭不重設訪客',()=>{
  visits(({v,at})=>{
    assert.equal(at(v.at-.05),null);
    assert.equal(at(v.end+.05),null);
    for(const t of [v.at+.01,v.end-.01])assert.ok(at(t).x+26<89);
    let last;
    for(let t=v.at+.001;t<v.end;t+=1/30){
      const a=at(t);
      assert.equal(a.v,v);
      if(last)assert.ok(Math.hypot(a.x-last.x,a.y-last.y)<2);
      if(a.stride>=6&&a.stride<=10)assert.ok(a.x-29>89);
      for(const side of [-1,1]){
        const p=a.foot(side),prev=last?.foot(side);
        if(p.swing)continue;
        if(p.x<89&&a.stride<8)assert.ok(p.y>=347);
        if(prev&&!prev.swing)assert.deepEqual(p,prev);
      }
      last=a;
    }
    const t=v.leave-.4,first=at(t);
    at(v.end+4);
    const again=at(t);
    assert.deepEqual(again.meal,first.meal);
    assert.deepEqual(again.hand,first.hand);
    assert.equal(again.v,first.v);
  });
});

test('點餐、拿錢、落檯、端走有接觸；只看菜單的人不交易',()=>{
  const types=new Set();
  visits(({v,at})=>{
    let last,point=false,nod=false,paid=false,placed=false,collected=false;
    for(let t=v.stand;t<v.end;t+=1/60){
      const a=at(t);
      point||=a.point>.97;nod||=a.nod>.97;
      if(v.browse)assert.ok(!a.coin&&!a.food&&!a.carry&&!a.take&&!a.give);
      if(a.coin){
        assert.ok(point&&nod&&!placed);
        const buyer=dist(a.change,a.hand),seller=dist(a.change,a.vendor);
        assert.ok(Math.min(buyer,seller)<3);
        paid||=Math.max(buyer,seller)<3;
      }
      if(a.food){
        assert.ok(paid&&!a.coin);
        if(a.s<mealContact)assert.ok(dist(a.meal,a.vendor)<6);
        else if(a.s<8){
          assert.ok(dist(a.meal,[34,279])<1e-6);
          placed=true;
        }else{
          assert.ok(placed&&dist(a.meal,a.hand)<5.5);
          collected||=a.carry===1;
        }
        if(last?.food)assert.ok(dist(a.meal,last.meal)<1.5);
      }
      if(last){
        assert.ok(dist(a.hand,last.hand)<3.1);
        assert.ok(dist(a.vendor,last.vendor)<1.5);
      }
      last=a;
    }
    assert.ok(point&&nod);
    assert.equal(collected,!v.browse);
    types.add(v.browse?'browse':v.delay?'late':'early');
  });
  assert.equal(types.size,3);
});

test('現金與出餐各響一次，定位跟著攤位；看菜單、停格不響',()=>{
  const expected=[];
  visits(({v,zone,side,time})=>{
    if(v.browse)return;
    for(const [kind,beat] of [['cash',cashContact+v.delay],['serve',mealContact]]){
      expected.push({time:time(beat),kind,angle:(zone*512+(side?158:-158))*Math.PI/1024});
    }
  });
  // Sample each event across the actual animation clock's maximum step.
  for(const e of expected){
    const heard=[];
    for(const delta of [-.05,.04,.13]){
      marketContacts(shifts,e.time+delta,.09,cue=>{
        if(cue.angle===e.angle)heard.push(cue.kind);
      });
      marketContacts(shifts,e.time+delta,0,()=>assert.fail('paused'));
    }
    assert.deepEqual(heard,[e.kind]);
  }
  visits(({v,time,zone,side})=>{
    if(!v.browse)return;
    for(let t=time(0);t<time(10);t+=.055)marketContacts(shifts,t,.055,cue=>{
      assert.notEqual(cue.angle,(zone*512+(side?158:-158))*Math.PI/1024);
    });
  });
});

test('撐傘：實際手腕和傘柄共用落點，前後擺動時傘桿不切過臉',()=>{
  let tx,ty,kx,ky,hand,grip,angle;
  const noop=()=>{};
  const c=new Proxy({
    translate(x,y){tx+=kx*x;ty+=ky*y},
    scale(x,y){kx*=x;ky*=y},
    rotate(a){angle=a;grip=[tx,ty]}
  },{get:(o,k)=>o[k]??noop});
  const draw=vm.runInNewContext(`
    const {sin,cos,PI}=Math,tau=2*PI,market=true,sphere=false;
    ${section('  const shirts=','  // The two sides of a joint')}
    ${section('  function person(', '  function school()')}
    ${section('  function rainshade(', '  // The two hands')}
    (i,p,k,d,at)=>{
      t=at;
      reset();person(130,420,k,i,p,'umbrella',d);
      reset();rainshade(i,130,420,k,d,p);
    }`,{c,reset(){tx=ty=0;kx=ky=1},t:0,sprite:noop,oval:noop,path:noop,box:noop,taper:noop,
      forearm(_,ex,ey,x,y){hand=[tx+x*kx,ty+y*ky]}});
  for(const i of [1,5,9])for(const d of [-1,1])for(let n=0;n<180;n++){
    draw(i,n*.092,1.64*(1+.064*Math.sin(i*7)),d,n*.091);
    assert.ok(dist(hand,grip)<1e-7);
    assert.ok((hand[0]-130)/kx+Math.tan(angle)*26>11);
  }
});

test('夜市：撐傘者和同排路人保持間隔，包括接縫和下次繞回',()=>{
  const lane=vm.runInNewContext(`
    const {sin,cos}=Math,tau=2*Math.PI,poseWidth=40;
    const sphere=true,ox=0,behind=()=>false,rainshade=()=>{};
    (t,walker)=>{
      ${section('    function lane(left,right,gap','    c.save();c.beginPath();c.rect(177-')}
      ${src.match(/lane\(0,2048,[^;]+,-1,5\);/)[0]}
    }`);
  for(let t=0;t<600;t+=.2){
    const row=[];
    lane(t,(x,y,k,i,pace,shade,dir)=>{
      if(x>=0&&x<2048)row.push({x,k,shade,dir});
    });
    assert.equal(row.filter(p=>p.shade).length,3);
    for(let i=0;i<row.length;i++){
      const p=row[i],q=row[(i+1)%row.length];
      if(!p.shade&&!q.shade)continue;
      const margin=(a,d)=>a.k*(a.shade?(a.dir===d?61:38):12);
      assert.ok((q.x-p.x+2048)%2048>margin(p,1)+margin(q,-1));
    }
  }
});

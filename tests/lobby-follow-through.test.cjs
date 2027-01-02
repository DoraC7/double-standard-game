const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {join}=require('node:path');
const vm=require('node:vm');
const read=name=>readFileSync(join(__dirname,'..','lobby-'+name+'.js'),'utf8');
function fragment(name,from,to){
  const source=read(name),a=source.indexOf(from),b=source.indexOf(to,a);
  assert.ok(a>=0&&b>a);
  const scope=vm.createContext({});
  vm.runInContext(source.slice(a,b),scope);
  return scope;
}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,[a,b].join(' vs '));

test('吃到飽：空盤往回收區走，桌位清空後才換客，夾子留在架上不跟著抹布動',async()=>{
  const {service,cues,cutlery}=await import('../lobby-buffet.js');
  for(let q=0;q<4;q++){
    const period=cues.find(([, ,name,x])=>name==='plate'&&Math.floor(x/640)===q)[0];
    let prev=service(q,0),empty=0,swaps=0,clean=0;
    for(let i=1;i<=Math.ceil(period*20);i++){
      const p=service(q,i/20);
      assert.ok(Math.abs(p.x-prev.x)<5);
      const tool=cutlery(p);
      if(p.table<1){
        near(p.hold,0);
        near(tool.tipX,p.px-4);near(tool.tipY,p.py+10);
        assert.ok(Math.abs(tool.forkX-p.px)<35);
      }
      if(p.aisle>0){
        assert.equal(p.taken,p.delivered);
        if(p.x>762)empty+=.05;
        if(p.x>prev.x)near(p.turn,1);
        if(p.x<prev.x)near(p.turn,0);
      }
      if(prev.diner!==p.diner){
        assert.ok(empty>=2);
        assert.ok(p.px-50>644&&prev.px-50>644);
        swaps++;empty=0;
      }
      if(p.clean>.9){
        near(p.stow,1);
        near(p.toolX,prev.toolX);near(p.gripY,prev.gripY);
        assert.ok(p.server.wx<207&&p.carrying<0);
        clean++;
      }
      if(p.carrying>=0){
        near(p.server.wx,p.gripX);near(p.server.wy,p.gripY);
      }
      prev=p;
    }
    assert.equal(swaps,9);assert.ok(clean>0);
  }
});

test('KTV：每次一人從隔壁沙發走到點歌台；兩人交替，按完再回座',async()=>{
  const {programAt,kioskTrip}=await import('../lobby-ktv.js');
  let prev,presses=0;
  for(let i=0;i<=184*40;i++){
    const set=programAt(i/40);
    const guests=[0,1].map(id=>kioskTrip(set,id));
    near(guests[1-set.picker].seat,1);
    for(const [id,p] of guests.entries()){
      if(p.press){
        near(p.x,399);near(p.seat,0);near(p.turn,0);
        if(!prev[id].press){assert.equal(id,presses%2);presses++}
      }
      if(p.seat>0){
        near(p.pace,0);
        near(p.bob,-27*p.seat);
        for(const k of [-1,1]){near(p.foot(k).x,14*k);near(p.foot(k).y,0)}
      }
      if(!prev)continue;
      const last=prev[id];
      assert.ok(Math.hypot(p.x-last.x,p.floor-last.floor)<5);
      for(const k of [-1,1]){
        const a=p.foot(k),b=last.foot(k);
        if(Math.abs(a.y)<1e-7&&Math.abs(b.y)<1e-7)near(p.x-1.05*a.x,last.x-1.05*b.x);
      }
    }
    if(guests[1].x>839&&guests[1].x<1020)assert.ok(guests[1].floor>447);
    prev=guests;
  }
  assert.equal(presses,6);
});

test('操場：球離框後才落筆，記分卡跟著同一顆球，六次出手換一張',()=>{
  const {basketball,practiceAt}=fragment('taiwan','const possessions=','// Midpoint');
  for(let seed=0;seed<8;seed++){
    let marks=0,count=0,flips=0,lastSlot=0;
    for(let i=0;i<320*20;i++){
      const t=i/20,ball=basketball(t,seed);
      const p=practiceAt(t,seed,ball);
      if(lastSlot>p.slot){marks=count=0;flips++}
      if(p.mark&&count===p.slot){
        if(ball.made)marks|=1<<count;
        count++;
      }
      if(ball.u<1.5)assert.equal(p.count,p.slot);
      if(p.turn>0)assert.equal(p.count,6);
      assert.equal(p.count,count);assert.equal(p.marks,marks);
      lastSlot=p.slot;
    }
    assert.equal(flips,3);assert.equal(count,6);
  }
});

test('F1：三車以終點線而非維修區計圈，進站和完整賽程重接不跳號',async()=>{
  const {teams,field,timeline}=await import('../lobby-f1.js');
  for(const team of teams){
    let previous=field(0,team),crossed=0;
    for(let i=1;i<=Math.ceil(timeline[0][0]*2*30);i++){
      const p=field(i/30,team);
      if(previous.x<1600&&p.x>=1600)crossed++;
      assert.equal(p.laps,crossed);
      previous=p;
    }
    assert.ok(crossed>80);
  }
});

test('工地：兩批各三斗，清運路徑在遠端才換車，回來時先停穩，收工不再反覆挖',()=>{
  const {haulAt,loaderClock}=fragment('world','function haulAt','let contact =');
  let prev=0,trips=0;
  for(let i=0;i<=360*30;i++){
    const t=i/30,j=haulAt(t),pass=loaderClock(t);
    if(pass>0&&pass<3){
      near(j.drive,0);near(j.park,0);
      near(j.yaw,j.second?1.48:.58);
    }
    if(pass<3&&Math.floor(pass)>Math.floor(prev)||pass>=3&&prev<3)trips++;
    prev=pass;
  }
  assert.equal(trips,6);
  for(const t of [98.99,99]){
    const {drive}=haulAt(t);
    const d=Math.abs(drive);
    assert.ok((drive<0?1.9:2.8)*(d-1+Math.exp(-d))>125);
  }
  assert.ok(haulAt(170).drive<0);near(haulAt(240).park,1);
});

test('Vegas：每側旅客分開出入，通過門檻前感應門已開，門外不換人',()=>{
  const {hotelAt}=fragment('world','function hotelAt','const traffic = world === 8');
  const guests=[],doors=[],crossings=[0,0,0,0];
  let prev;
  for(let i=0;i<=139*25;i++){
    hotelAt(i/25,guests,doors);
    for(let k=0;k<4;k++){
      const n=Math.abs(guests[4*k]);
      if(n>1.34&&n<2.04)near(doors[k>>1],1);
      if(!prev)continue;
      const old=Math.abs(prev[4*k]);
      if(old<2&&n>=2)crossings[k]++;
      assert.ok(Math.abs(n-old)<.11);
      if(n>0&&old>0)near(guests[4*k+1],prev[4*k+1]);
    }
    prev=guests.slice();
  }
  assert.deepEqual(crossings,[4,4,4,4]);
});

test('送信：投遞後才亮燈，開窗招手，回程結束仍留燈',async()=>{
  const {replyAt}=await import('../lobby-paper.js');
  assert.equal(replyAt(0).light,0);
  for(let i=0;i<800;i++){
    const {light,open,wave}=replyAt(i/100);
    if(open)near(light,1);
    if(wave)near(open,1);
  }
  near(replyAt(2).wave,1);
  near(replyAt(7).open,0);near(replyAt(7).light,1);
});

test('東北角與司馬庫斯：海鳥接觸的是船後尾流，白頭翁停棲時蝶群已讓開',async()=>{
  const {scatterAt}=await import('../lobby-smangus.js');
  const {skimAt}=fragment('coast','function skimAt','function renderCoast');
  let touches=0;
  for(let i=0;i<=550*20;i++){
    const p=skimAt(i/20);
    if(!p||p.height>1e-5)continue;
    near(p.ship-p.x,33);near(p.x,p.contact);touches++;
  }
  assert.equal(touches,4);
  for(let i=0;i<3;i++){
    near(scatterAt(1,i),0);near(scatterAt(4,i),1);
    near(scatterAt(9,i),1);near(scatterAt(14,i),0);
  }
});

test('矩陣：每次七櫃收到完整資料後才反向確認，空檔熄燈',async()=>{
  const {packet,cues,receipt}=await import('../lobby-matrix.js');
  for(const [,t] of cues.filter(c=>c[2]==='data')){
    const seen=new Set();
    for(let j=1;j<350;j++){
      const burst=packet(t+j/100);
      for(let k=0;k<7;k++){
        const p=receipt(burst,k);
        if(p.lit>0){
          assert.ok(p.done&&burst.age>1.35);
          seen.add(k);
        }
        if(j>345)near(p.lit,0);
      }
    }
    assert.deepEqual([...seen],packet(t+.01).reverse?[0,1,2,3,4,5,6]:[6,5,4,3,2,1,0]);
  }
});

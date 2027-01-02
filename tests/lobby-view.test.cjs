const {test}=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const vm=require('node:vm');
const src=readFileSync(require('node:path').join(__dirname,'..','lobby-taiwan.js'),'utf8');
const lens=vm.createContext({});
vm.runInContext(src.slice(src.indexOf('function halfSpan(')),lens);
const {halfSpan,stripBounds,bandRows,covers}=lens;
const bands=[[240,528],[168,512],[190,482]];

test('全景：從鏡頭射線反算，動態圖層的可見像素與濾鏡邊緣不可被裁掉',()=>{
  const {sin,cos,atan2,asin,PI,hypot,abs}=Math;
  for(const [w,h,shift] of [[448,971,0],[429,928,-.54],[488,1055,.28],[640,660,.04],[1280,720,0],[921,316,0]]){
    const u=Math.min(1,Math.max(0,(w/h-.62)/.7)),portrait=1-u*u*(3-2*u);
    for(const z of [.585,.75,1,1.25,2])for(let j=-40;j<=40;j++){
      const b=j/40,p=b*PI/2,span=(1.85-.12*portrait)/z;
      const cp=cos(p),sp=sin(p);
      const limits=bands.map(([top,bottom])=>{
        const half=halfSpan(w,h,b,z,top,bottom);
        const [lo,hi]=bandRows(w,h,b,z,shift,[top,bottom]);
        assert.ok(half>0&&half<=1024&&lo>=0&&lo<=hi&&hi<=h);
        return {half,lo,hi,top,bottom};
      });
      // Same cylindrical rays as marketSphere(), not the inverse used for culling.
      for(let i=0;i<=12;i++){
        const x=span*.5*i/12,side=sin(x),forward=cos(x);
        for(let row=0;row<=48;row++){
          const y=h*row/48;
          const q=((y-h/2)/w-(.26*portrait+shift)*(1-abs(b)))*span;
          const dy=(sp*forward+q*cp)/hypot(1,q);
          const v=320-332.8*asin(Math.max(-1,Math.min(1,dy)));
          const offset=abs(atan2(side,cp*forward-sp*q))*1024/PI;
          for(const {half,lo,hi,top,bottom} of limits){
            if(v<top-1||v>bottom+1)continue;
            assert.ok(half===1024||offset+1<=half);
            assert.ok(lo<=y&&y<=hi);
          }
        }
      }
    }
  }
});

test('全景：跨零度和快速反轉，舊圖塊只可在完全蓋住新視野時重用',()=>{
  for(const band of bands){
    assert.ok(halfSpan(390,844,1/12,1,...band)<340);
    assert.ok(halfSpan(390,844,-.2,2,...band)<220);
    assert.equal(halfSpan(390,844,1,1,...band),1024);
    for(const center of [-768,-.3,0,20,256,502,1280])for(const half of [154,307,610,864,1024]){
      for(const pad of [0,32,96]){
        const {lo,hi}=stripBounds(center,half,pad);
        assert.ok(lo>=0&&lo<2048&&hi>lo&&hi-lo<=2048);
        assert.equal(lo%32,0);assert.equal(hi%32,0);
        assert.ok(covers({lo,hi},center,half));
        assert.ok(covers({lo,hi},center-2048,half));
        if(hi-lo===2048)continue;
        assert.ok(!covers({lo,hi},center+1024,half));
        assert.ok(!covers({lo,hi},center,1024));
        const x=center+2048*Math.round(((hi+lo)/2-center)/2048);
        assert.ok(lo<=x-half-pad&&hi>=x+half+pad);
      }
    }
  }
});

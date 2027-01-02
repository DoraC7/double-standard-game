(() => {
  'use strict';
  const {sin, cos, PI, min, max} = Math;
  function oval(c, x, y, w, h, color, angle = 0) {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, w, h, angle, 0, PI * 2);
    c.fill();
  }
  function ramp(gradient, ...colors) {
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    return gradient;
  }

  const herd = [
    ['buffalo', .533, .425, .245, -1],
    ['elephant', .189, .57, .345, 1],
    ['rhino', .815, .57, .31, -1],
    ['leopard', .721, .738, .28, -1],
    ['lion', .256, .767, .305, 1]
  ];

  // Sole centres in the four articulated outlines: near rear/front, then far.
  const soles={
    elephant:[-66,32,-41,18], rhino:[-66,36,-44,14], buffalo:[-66,36,-44,14],
    lion:[-43,42,-23,18], leopard:[-43,42,-23,18]
  };
  globalThis.paintHerd=function(c,time,center,half,{width,height,left,top,w,compact}){
    const x=u=>left+u*width, y=v=>top+v*height;
    const near=px=>px-w*Math.round((px-center)/w);
    const visible=(px,r)=>Math.abs(px-center)<half+r;
    const contacts=[];
    for(const [species,u,v,span,direction] of herd) {
      const scale=min(width,height*1.37)*span/200;
      const px=near(x(u)),inFrame=visible(px,scale*170);
      if(!inFrame)continue;
      c.save();
      const pose=globalThis.savannaPose(species,time);
      if(species==='elephant'||species==='rhino'){
        const air=pose.feet.reduce((mask,foot,i)=>foot.up>.001?mask|(1<<i):mask,0);
        contacts.push([species,air,px,scale*170]);
      }
      c.translate(px+direction*scale*(pose.offset-16),y(v));
      c.scale(scale,scale);
      oval(c,(u-.53)*132,15,99,14,'#4e222769',(u-.53)*.4);
      const radius=pose.root*.14;
      oval(c,0,2,42+pose.root*.5,8,'#40192265');
      c.scale(direction,1);
      for(let i=0;i<4;i++){
        const {dx,up}=pose.feet[i];
        c.save();
        c.globalAlpha*=.78/(1+up*.53);
        oval(c,soles[species][i]+dx,i<2?0:-3,radius+up*.38,2+up*.16,'#2d151a');
        c.restore();
      }
      globalThis.drawSavannaAnimal(c,species,time,pose,compact);
      c.restore();
    }
    return contacts;
  };

  globalThis.startSavanna = function(canvas, motion, camera, ring) {
    const ctx = canvas.getContext('2d', {alpha:false,willReadFrequently:true});
    const cache = document.createElement('canvas');
    const land = cache.getContext('2d', {alpha:false,willReadFrequently:true});
    const poster = document.querySelector('.feature-poster');
    let w, h, left, top, width, height, sun, horizon, unit, seed;
    const bush=ring.landmarks(ctx,false);
    let screenX,screenY,ratio;
    let time = 0, previous = null, frame, layout;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const x = u => left + u * width;
    const y = v => top + v * height;
    const grass = [];
    const stripActors=ring.actorStrip('savanna',globalThis.paintHerd);
    function acacia(px, py, size, distant, preview) {
      const c = land;
      c.save();
      c.translate(px, py);
      c.scale(size / 100, size / 100);
      const dark = distant ? '#855440' : '#39251f';
      c.fillStyle = dark;
      c.fill(new Path2D('M-11 0 Q-1 -3 -5 -31 L-3 -46 -13 -60 -4 -55 2 -45 9 -54 3 -33 Q1 -6 12 0Z'));
      if(!distant){
        c.strokeStyle='#dd933d99';c.lineWidth=1.5;
        for(let i=0;i<3;i++){
          c.beginPath();c.moveTo(8-i*4,0);c.quadraticCurveTo(-4+i,-12,2-i,-37);c.stroke();
        }
      }
      for (let i = 0; i < 10; i++) {
        const end = i * 18 - 80 + random() * 9;
        const dy = -95 + end * end * .004 + random() * 12;
        const bend = end * .55;
        c.fillStyle = dark;
        c.beginPath();
        c.moveTo(0,-36);
        c.lineTo(bend,dy + 19);
        c.lineTo(end,dy);
        c.lineTo(bend,dy + 15);
        c.lineTo(0,-47);
        c.fill();
        for (let j = 0; j < 6; j++) {
          if (preview) {
            random();
            continue;
          }
          c.strokeStyle = dark;
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(bend,dy + 17);
          c.quadraticCurveTo(end,dy + 12,end + random()*38-19,dy-2);
          c.stroke();
        }
        for (let j = 0; j < (distant ? 8 : 95); j++) {
          const dx = random()*46-23, rise = random()*13;
          const color = distant ? dark : rise > 11 ? '#977034' : rise > 7 ? '#625427' : '#393822';
          const rx=random()*7+2, ry=2+random()*3;
          if (!preview || j%12===0) oval(c,end+dx,dy-rise+dx*dx*.009,rx,ry,color);
        }
      }
      c.restore();
    }

    function* landscape(preview) {
      seed = 463;
      grass.length = 0;
      const c = land;
      const vertical = (a,b,...colors) => ramp(c.createLinearGradient(0,a,0,b),...colors);
      const sy = y(.204);
      c.fillStyle = vertical(0,horizon,'#243451','#88627a','#ed8962','#ffce70');
      c.fillRect(0,0,w,h);
      const glow = ramp(c.createRadialGradient(sun,sy,0,sun,sy,unit*.55),
        '#fffdd8','#ffd968c0','#ff972d49','#ff912000');
      c.fillStyle = glow;
      c.fillRect(0,0,w,h);
      oval(c,sun,sy,unit*.072,unit*.072,'#ffffd9');
      // Thin backlit cloud bands with identical positions on both passes.
      for(let i=0;i<32;i++){
        const x=sun+unit*(.32*sin(i*4.18)+.17*cos(i*2.37));
        const cy=sy+unit*(.027+.053*sin(i*7.1));
        oval(c,x,cy,unit*(.033+.06*cos(i)**2),unit*.0026,'#fbc69665');
      }

      ['#c3765e','#95535a','#67404a'].forEach((color,i) => {
        c.fillStyle = vertical(y(.16),horizon,color,'#e59b61');
        c.beginPath();
        c.moveTo(0,horizon);
        // Each escarpment has its own skyline. Only the full turn
        // repeats; broad shoulders break into narrower sunlit spurs.
        const edge=[];
        for(let p=0;p<=w+2;p+=2) {
          const a=min(w,p)/w*2*PI;
          const spine=.68*sin((5+i)*a+2*i)+.63*sin((13+3*i)*a+i);
          const shoulder=sin((23+i)*a+1.8*sin(7*a+i));
          const notch=.18*cos(63*a+i)+.12*sin(103*a-3*i);
          const grain=(random()-.5)*.1*min(1,p/8,max(0,(w-p)/8));
          const py=y(.265+i*.043+(spine+.37*shoulder+notch+grain)*(.043-i*.014));
          c.lineTo(p,py);edge.push(py);
        }
        c.lineTo(w,horizon);
        c.fill();
        c.save();c.clip();
        for(let j=0;j<edge.length-4;j+=4){
          const a=4*j/w*PI,px=j*2;
          const py=edge[j],next=edge[j+4];
          const dx=unit*.057*sin(7*a+i);
          c.fillStyle=(next-py)*sin((sun-px)*2*PI/w)>0?'#ffcf7829':'#6b313517';
          c.beginPath();c.moveTo(px,py);c.lineTo(px+8,next);
          c.lineTo(px+8+dx,next+unit*.052);c.lineTo(px+dx,py+unit*.036);
          c.fill();
        }
        c.restore();
      });
      for(let i=0;i<42;i++) {
        if (!preview && i%7===0) yield;
        const tx=random()*w, size=unit*(.012+random()*.055);
        if(preview){
          // Advance the seeded stream as if the ten branches were complete.
          for(let j=0;j<400;j++)random();
          oval(c,tx,horizon-size*.63,size,size*.32,'#855440');
          c.fillRect(tx-size*.06,horizon-size*.65,size*.12,size*.65);
        }else acacia(tx,horizon,size,true,false);
      }
      c.fillStyle = vertical(horizon,y(1.18),'#ffc855','#db8a36','#b9612d','#623222','#312129','#171622');
      c.fillRect(0,horizon-1,w,h);
      for(let i=0;i<3100;i++) {
        if (!preview && i%400===0) yield;
        // Sample the same sequence for both passes so the details line up.
        const d=random(), px=random()*w, radius=unit*random()*.09;
        const tint=random()>.48?'#ffda742e':'#52211a24';
        if (!preview || i%8===0) oval(c,px,horizon+d*d*height,radius,.4+d*2,tint);
      }
      // A shallow inlet, with broken reflections of the western sky.
      c.save();
      c.translate(sun,y(.409));
      c.scale(width/600,height/500);
      const pool = new Path2D('M-315 -22 Q-160 -40 141 -31 L280 -20 175 -11 243 -7 Q270 3 107 9 L158 20 Q164 32 -34 39 L-149 32 -94 23 Q-330 16 -191 -3Z');
      c.strokeStyle='#ffe496';
      c.lineWidth=4;
      c.stroke(pool);
      c.clip(pool);
      c.fillStyle=vertical(-34,38,'#935044','#ffbf62','#ffdf98','#8b8273','#405762');
      c.fillRect(-350,-45,700,95);
      for(let i=0;i<800;i++) {
        const p = random()*560-280;
        c.fillStyle = Math.abs(p)<random()*55 ? '#fffaca' : random()<.5?'#fff2ae60':'#7e424132';
        c.fillRect(p,random()*76-35,random()*26,random()*2);
      }
      c.restore();
      if (!preview) yield;
      // Cache the trees beside the pond, rocks and grove with the same
      // branch structure and light as the three trees around the main herd.
      for(const [q,dx,dy,size] of [[1,-134,21,75],[2,-158,12,94],[3,-98,11,55],[3,-39,4,34],[3,76,29,83]]){
        const px=(x(.5)+q*w/4+w+dx*unit/335)%w;
        acacia(px,horizon+height*.09+dy*unit/335,size*unit/335,false,preview);
        if(!preview)yield;
      }
      if (!preview) yield;
      acacia(x(.95),y(.45),unit*.343,false,preview);
      if (!preview) yield;
      acacia(x(.024),y(.42),unit*.213,false,preview);
      c.fillStyle=glow;
      c.fillRect(0,0,w,y(.81));
      oval(c,sun,sy,unit*.068,unit*.068,'#ffffef');
      // Tufts grow larger and more closely spaced towards the viewer.
      for(let i=0;i<2200;i++) {
        if (!preview && i%160===0) yield;
        const px=random()*w, d=random(), py=y(.525)+d*(h-y(.525));
        const near = py>y(.79);
        const size=unit*(near?.024:.006)*(random()+.35)*(1+d*3);
        const tint=random()>.6 ? (near?'#c88938':'#ffdd74') : (near?'#3e261d':'#8d481f');
        if (near && i%11===0) grass.push([px,py,size,tint]);
        else {
          const wind=random()*.4;
          if (!preview || i%8===0) tuft(c,px,py,size,tint,wind);
        }
      }
      c.fillStyle = vertical(y(.76),y(1.35),'#190e1d00','#21122199','#151323e6');
      c.fillRect(0,y(.76),w,h);
    }

    function tuft(c,px,py,size,color,wind) {
      c.fillStyle=color;
      c.beginPath();
      for(let i=-3;i<=3;i++) {
        const dx=(i*.23+wind)*size, dy=size*(.72+.28*sin(px+i*5));
        c.moveTo(px+i*.45,py);
        c.quadraticCurveTo(px+dx*.3,py-dy*.7,px+dx,py-dy);
        c.lineTo(px+i*.45+size*.075,py);
      }
      c.fill();
    }

    // Cache foreground grass by depth after first paint. Group by root,
    // not by clipping rectangle: blades can sway across a band boundary.
    const bands=[];
    let nextBand=0, compact=false;
    // On phones keep off-stage grass in the landscape. Only a few tufts
    // near the animals need to move; nothing below the stage changes.
    function settleGrass() {
      if (!compact) return;
      const moving=[];
      for (const item of grass) {
        const [px,py,size,color]=item;
        if (py<y(1.02) && moving.length<18) moving.push(item);
        else tuft(land,px,py,size,color,.24+.22*sin(px*.021));
      }
      grass.length=0;
      grass.push(...moving);
    }
    function prepareGrass() {
      const sy=cache.height/h;
      // Larger blades cost more to rasterize. Balance the work while
      // preserving the original paint order inside each group.
      const ordered=grass.slice().sort((a,b)=>a[1]-b[1]);
      const budget=ordered.reduce((sum,item)=>sum+item[2],0)/3;
      let cost=0, lower=-Infinity;
      for(let i=0;i<3;i++) {
        while(ordered.length && cost<budget*(i+1)) cost+=ordered.shift()[2];
        const upper=i===2 || !ordered.length ? Infinity : ordered[0][1];
        const items=grass.filter(([,py])=>py>=lower && py<upper);
        lower=upper;
        if(!items.length) continue;
        const top=Math.floor(min(...items.map(([,py,size])=>py-size))*sy)-1;
        const bottom=Math.ceil(max(...items.map(([,py])=>py))*sy)+1;
        const layer=document.createElement('canvas');
        layer.width=cache.width;
        layer.height=bottom-top;
        const brush=layer.getContext('2d');
        brush.setTransform(cache.width/w,0,0,sy,0,-top);
        bands.push({layer,brush,items,top:top/sy,height:layer.height/sy});
      }
    }

    function drawGrass(c,items) {
      for(const [px,py,size,color] of items) {
        tuft(c,px,py,size,color,.24+.22*sin(2*time+px*.021));
      }
    }

    let panorama,lifted = new Map(), dirty=false;
    function draw(full=false,animated=false) {
      const partial=compact&&animated&&!dirty;
      dirty=false;
      const c=ctx;
      const view=camera(),scale=ratio*view[2];
      const center=x(.5)+view[0]*w/4,half=max(screenX,canvas.width/ratio-screenX)/view[2];
      const near=px=>px-w*Math.round((px-center)/w);
      const visible=(px,r)=>Math.abs(px-center)<half+r;
      const paint=callback=>ring.ringView(c,view,w,x(.5),y(.5),screenX*ratio,screenY*ratio,ratio,callback);
      if(partial){
        c.save();c.resetTransform();c.beginPath();
        const bandY=screenY*ratio+view[1]*canvas.height*.16*view[2];
        c.rect(0,Math.floor(bandY-height*.56*scale),canvas.width,Math.ceil(1.12*height*scale)+2);
        c.clip();
      }
      if(view[2]===1&&panorama){
        ring.copyPanorama(c,panorama,screenX*ratio-center*scale,
          screenY*ratio-y(.5)*scale+view[1]*canvas.height*.16);
      }else paint(()=>c.drawImage(cache,0,0,w+1,h));
      c.setTransform(scale,0,0,scale,screenX*ratio-center*scale,
        screenY*ratio-y(.5)*scale+view[1]*canvas.height*.16*view[2]);
      for(let q=1;q<4;q++){
        const px=near(x(.5)+w*q/4);
        if(visible(px,unit*.56))bush(q,px,horizon+height*.09,unit/335,time);
      }
      for(let i=0;i<12;i++) {
        const px=near(i*.381*w+time*(2+i%4));
        if(!visible(px,unit*.32))continue;
        const py=y(.12+.119*sin(8*i));
        for(let j=0;j<8;j++) {
          oval(c,px+unit*.031*j,py-unit*.008*sin(j+i),unit*.082,unit*(.007+.006*cos(j)),'#ffe3ba31');
        }
      }
      for(let i=0;i<7;i++) {
        const px=near(x(.31)+time*unit*.047+i*unit*.046-25);
        if(!visible(px,unit*.012))continue;
        const gust=time*.51+i*.41;
        const py=y(.087+.025*sin(i*7+time*.8)+.014*i+.016*cos(gust));
        const wing=unit*.011;
        const stroke=sin(4*time+i)*max(0,min(1,.62+1.35*sin(gust+.53*sin(time*.19))));
        c.beginPath();
        c.moveTo(px-wing,py-wing*stroke);
        c.quadraticCurveTo(px-wing*.4,py-wing*.5,px,py);
        c.quadraticCurveTo(px+wing*.4,py-wing*.5,px+wing,py-wing*stroke);
        c.strokeStyle='#54323c';
        c.lineWidth=max(.9,unit*.0025);
        c.stroke();
      }
      c.fillStyle='#fffbd8';
      if(visible(near(sun),unit*.11))for(let j=0;j<22;j++) {
        c.fillRect(near(sun)+sin(j*51)*unit*.04,y(.37+.004*j),unit*.028*(1+sin(time*3+j)),1);
      }
      const config={key:layout,width,height,left,top,w,compact};
      // When the herd is behind us there is no bitmap to produce.
      const nearby=visible(near(x(.5)),width*.8);
      const strip=nearby&&stripActors(c,frame,time,center,half,y(.04),y(.88),scale,config);
      const marks=strip?strip.contacts:globalThis.paintHerd(c,time,center,half,config);
      const next=new Map();
      for(const [species,air,px,r] of marks){
        if(!visible(px,r))continue;
        if(lifted.get(species)&~air){
          const angle=(px-x(.5))*2*PI/w;
          document.dispatchEvent(new CustomEvent('savanna-step',{detail:{species,angle}}));
        }
        next.set(species,air);
      }
      if(lifted.size&&!next.size)document.dispatchEvent(new Event('savanna-rest'));
      lifted=next;
      if(!bands.length){
        for(const [px,py,size,color] of grass){
          const gx=near(px);
          if(visible(gx,size*2))tuft(c,gx,py,size,color,.24+.22*sin(2*time+px*.021));
        }
        if(partial)c.restore();
        return;
      }
      for(const band of bands) {
        if(full || band===bands[nextBand]) {
          band.brush.clearRect(0,band.top,w,band.height);
          drawGrass(band.brush,band.items);
        }
        paint(()=>c.drawImage(band.layer,0,band.top,w,band.height));
      }
      nextBand=(nextBand+1)%bands.length;
    }

    // Paint all five animals immediately. Refine the offscreen cache between
    // frames, never copying a partially rebuilt landscape to the visible canvas.
    let refining=false, revision=0;
    function refine(key, steps) {
      if (revision!==key) return;
      const deadline=performance.now()+6;
      do {
        if (steps.next().done) {
          refining=false;
          settleGrass();
          if (!compact) prepareGrass();
          panorama=ring.panorama(cache,w*ratio,h*ratio);
          draw(true);
          playback();
          return;
        }
      } while (performance.now()<deadline);
      requestAnimationFrame(()=>refine(key,steps));
    }

    function resize() {
      const sw=canvas.clientWidth||innerWidth,sh=canvas.clientHeight||innerHeight;
      const box=poster.getBoundingClientRect();
      width=box.width;height=max(100,min(box.height,sh-box.top-scrollY));
      screenX=box.left+width/2;
      screenY=box.top+scrollY+height/2;
      compact=min(sw,sh)<=540;
      ratio=min(devicePixelRatio,compact?1.5:2,Math.sqrt(2400000/(sw*sh)));
      const key=[sw,sh,screenX,screenY,width,height,ratio].join();
      if(layout===key)return;
      layout=key;
      // Centre the herd on the recommendation, not the browser window.
      // Leave pitch overscan above and below even on a rotated phone.
      w=4*max(width*1.22,sw*.7);h=sh*1.36;
      left=w*.375-width/2;top=box.top+scrollY+sh*.18;
      unit=min(width,height);
      horizon=y(.37);sun=x(.55);
      canvas.width=Math.round(sw*ratio);canvas.height=Math.round(sh*ratio);
      const density=min(ratio,Math.sqrt(4800000/(w*h)),8192/w);
      cache.width=Math.round(w*density);cache.height=Math.round(h*density);
      land.setTransform(cache.width/w,0,0,cache.height/h,0,0);
      cancelAnimationFrame(frame);
      bands.length=0;
      nextBand=0;
      panorama=null;refining=true;
      landscape(true).next();
      settleGrass();
      draw();
      const steps=landscape(false), id=++revision;
      requestAnimationFrame(()=>requestAnimationFrame(()=>refine(id,steps)));
    }
    let due=0;
    function tick(now) {
      if(previous===null) { previous=now; due=now+1000/30; }
      if(now+1>=due) {
        time+=min(now-previous,100)/1000;
        previous=now;
        due+=1000/30;
        if(due<now) due=now+1000/30;
        if(!canvas.outOfView)draw(false,true);
      }else if(dirty)draw();
      frame=requestAnimationFrame(tick);
    }
    document.addEventListener('lobby-view',()=>{if(refining)return;if(frame)dirty=true;else draw(true)});
    function playback() {
      document.dispatchEvent(new Event('savanna-rest'));
      cancelAnimationFrame(frame);
      frame=0;previous=null;lifted.clear();
      if(dirty&&!refining)draw(true);
      if(!refining && !motion.matches && !document.hidden && !document.body.classList.contains('arcade-still')) frame=requestAnimationFrame(tick);
    }
    document.body.classList.add('world-rendered');
    // Keep the automatic opening above the herd; replay still uses the full poster.
    const cast=poster?.querySelector('svg');
    if (cast) {
      cast.style.transformOrigin='top center';
      cast.style.transform='scale(.32)';
      document.querySelector('#opening-replay')?.addEventListener('click',()=>{
        cast.style.transform='';
        cast.style.transformOrigin='';
      },{once:true});
    }
    resize();
    window.addEventListener('resize',resize);
    if(poster && window.ResizeObserver) new ResizeObserver(resize).observe(poster);
    motion.addEventListener('change',playback);
    new MutationObserver(playback).observe(document.body,{attributes:true,attributeFilter:['class']});
    document.addEventListener('visibilitychange',playback);
    window.addEventListener('pageshow',playback);
    playback();
  };
})();

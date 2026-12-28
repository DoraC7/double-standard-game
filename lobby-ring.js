// A four-quarter strip behind the animated front panel. All coordinates are
// periodic, so crossing the rear meridian never resets an illustration.
export function panorama(front,world,poster,motion){
  const back=document.createElement('canvas');
  back.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:-2';
  back.setAttribute('aria-hidden','true');
  front.before(back);
  const c=back.getContext('2d');
  const school=world===10,rice=world===4;
  const {sin,cos,PI}=Math;
  const ink=school?'#214557':rice?'#2c534a':'#502934';
  const paper='#ffebbb',red='#b64432';
  function box(color,x,y,w,h){c.fillStyle=color;c.fillRect(x,y,w,h)}
  function oval(color,x,y,w,h=w){
    c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*PI);c.fill();
  }
  function poly(color,...v){
    c.beginPath();c.moveTo(v[0],v[1]);
    for(let j=2;j<v.length;j+=2)c.lineTo(v[j],v[j+1]);
    c.fillStyle=color;c.fill();
  }
  function sign(name,y){
    box(ink,-47,y,94,26);box('#ffc869',-47,y+24,94,2);
    c.fillStyle=paper;c.font='bold 14px system-ui';c.textAlign='center';c.fillText(name,0,y+18);
  }
  function tree(x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    // Contact, trunk and broken crown shadow share the local baseline.
    const cast=school?'#183c4736':rice?'#61512f42':'#6b302654';
    oval(cast,0,0,12,2.8);
    poly(cast,-4,0,4,0,41,9,35,10);
    for(let i=-1;i<=1;i++)oval(cast,42+i*16,9+i*1.5,18,4.5+cos(i+x));
    poly(ink,-5,0,-3,-80,4,-80,7,0);
    for(let j=-2;j<=2;j++){
      const a=j*(rice||school?13:28)+3*sin(x+j*7);
      const b=-93+Math.abs(j)*9+5*cos(x*3+j*9)+1.5*sin(time*1.6+x+j*.44);
      poly(ink,0,-32,a-4,b,a+4,b,2,-46);
      const leaf=school?'#428654':rice?'#467440':'#603829';
      oval(ink,a,b,23,rice||school?26:11);
      oval(leaf,a-2,b-5,23,rice||school?26:11);
      oval(school?'#83b847':rice?'#a7b646':'#955633',a-7,b-13,13,6);
    }
    c.restore();
  }
  function building(x,y,w,n){
    c.save();c.translate(x,y);
    poly('#32343845',-w/2,0,w/2,-1,w/2+22,8,-w/2+15,8);
    box(ink,-w/2,-n*35,w,35*n);
    for(let j=0;j<n;j++){
      const h=-35*(j+1);
      box(j%2?'#edac72':'#e08751',-w/2,h,w-5,32);
      box(paper,-w/2,h,w,4);
      for(let a=-w/2+8;a<w/2-14;a+=24){
        const light=sin(a*3.21+x+j*9);
        box(ink,a,h+8,17,19);
        box(light>.65?'#ffcf82':'#5e9496',a+2,h+9,13,15);
        poly('#fff6d548',a+2,h+18,a+10,h+9,a+15,h+9,a+2,h+23);
        box('#25333569',a+2,h+9,13,3+light*2);
        box(paper,a+7,h+8,2,18);
        box('#733c35',a-1,h+27,19,2);
      }
    }
    const h=-n*35;
    poly('#753331',-w*.57,h+4,-w*.42,h-20,w*.42,h-20,w*.57,h+4);
    for(let a=-w*.42;a<w*.42;a+=6)poly(red,a,h-19,a+4,h-19,a*1.2+4,h,a*1.2,h);
    box('#ffbd74',-w*.56,h,w*1.12,2);
    c.restore();
  }
  function village(q){
    // A folded flock glides above the roofs; no reset at the rear seam.
    for(let i=0;i<4;i++){
      const phase=time*(.31+i*.014)+q*2+i*.23;
      const x=98*sin(phase)+i*9-14,y=-138+12*cos(phase*2)+i*5;
      const flap=8*sin(4.5*time+i*.92);
      poly(ink,x-11,y-flap,x,y,x+10,y-flap*.9,x,y+4);
      poly(paper,x-11,y-flap,x,y,x,y+2);
    }
    if(q===1){
      building(-118,18,94,1);building(95,10,120,2);
      for(let j=-1;j<=1;j++)tree(j*38,32,1-j*.13);
      for(let j=-4;j<=4;j++)box('#8d5634',j*33,41,5,26);
      box('#d6a466',-137,49,279,6);
    }else if(q===2){
      building(0,12,235,2);
      box(ink,-23,-32,46,46);sign('稻香車站',-62);
      box('#8b5c40',-148,12,296,15);
      for(let j=-5;j<=5;j++)box('#573e38',j*29,31,13,38);
      for(const y of [37,57]){box(ink,-211,y,422,6);box(paper,-211,y,422,2)}
      tree(143,24,.83);
    }else{
      building(-102,29,110,1);
      for(let i=0;i<2;i++){
        const x=30+i*65;
        box('#a27a58',x,-57,54,93);box('#eaca8e',x,-57,38,93);
        poly('#605554',x-7,-56,x+27,-84,x+60,-56);
        for(let y=-50;y<37;y+=12)box('#8b674a',x,y,54,2);
      }
      tree(-22,55,.75);
    }
  }
  function campus(q){
    const pole=q===1?-146:q===2?132:-117;
    box(ink,pole,-166,2,176);
    oval(paper,pole+1,-166,3);
    for(let j=0;j<10;j++){
      const flutter=u=>sin(time*3.6-u*.54+q)*u*.59;
      const x=pole+2+4*j,y=flutter(j)-162,next=flutter(j+1)-162;
      poly(j<3?'#ffd252':'#df4b36',x,y,x+4.3,next,x+4.3,next+18-j*.7,x,y+18-j*.7);
    }
    if(q===1){
      building(-78,0,140,3);building(80,0,170,2);
      for(let j=-1;j<=1;j++)tree(j*110,24,.78);
      box('#dc962b',-48,-33,7,99);box('#dc962b',46,-33,7,99);
      for(let j=-3;j<=3;j++){
        const x=j*14;
        poly('#224d58',x-1,-29,x+1,-29,x+15,47,x+13,47);
        box('#ffcf39',x+8,46,14,6);
      }
    }else if(q===2){
      building(0,-9,290,2);
      for(let j=-3;j<=3;j++)box('#376878',j*45,-69,6,100);
      for(let j=0;j<5;j++){
        box('#d1b595',-169,j*13-24,338,13);
        for(let k=-7;k<=7;k++)box((k+j)%3?'#29728e':'#efa742',k*22-8,j*13-25,16,9);
      }
      box(ink,-178,-75,356,12);box('#5fb6ac',-177,-76,354,5);sign('陽光國小',-84);
    }else{
      building(-44,10,199,3);tree(124,24,.92);
      box('#783c32',-92,15,176,14);
      for(const x of [-80,70])box('#f09932',x,20,7,45);
      poly('#ffbe4b',-103,-20,-60,-65,-21,-20);
      box('#df553b',-70,-22,18,47);
      poly('#d7513b',-14,14,6,14,89,61,72,65);
    }
  }
  function bush(q){
    if(q===1){
      oval('#9e643b',0,52,170,29);oval('#fcca7a',0,48,160,23);
      oval('#b9794a',10,52,143,16);
      for(let j=0;j<8;j++)box('#ffd689',sin(j*25)*94-20+8*sin(time+j),40+j*2.4,39+10*cos(time*2+j),1);
      // Ripple rings stretch across the shallow pool in perspective.
      for(let i=0;i<3;i++){
        const p=(time*.38+i*.39)%1;
        c.strokeStyle='#fff2b0';c.globalAlpha=.65*(1-p);c.lineWidth=1.1;
        c.beginPath();c.ellipse(52-i*13,54,3+p*39,1+p*6,0,0,2*PI);c.stroke();
      }
      c.globalAlpha=1;
      tree(-122,26,.93);
    }else if(q===2){
      // Sandstone shelves pick up the last light from the left.
      for(let i=0;i<8;i++){
        const x=-95+i*27,y=35-i%3*5,w=37+13*sin(i*5),h=46+46*sin(i*.51);
        oval('#71372b',x,y-h*.42,w,h*.59);
        oval('#a8512d',x-4,y-h*.51,w*.9,h*.49);
        oval('#f3ad54',x-w*.35,y-h*.84,w*.49,h*.115);
        for(let k=1;k<=4;k++)poly('#64312892',x-w*.79,y-k*h*.17,x+w*.7,y-k*h*.18-4,x+w*.32,y-k*h*.16);
      }
      for(let j=0;j<66;j++){
        const x=sin(23*j)*143,y=33+12*cos(j*5);
        poly('#eeb553',x,y,x-5,y-9,x+1,y-4,x+4,y-12,x+3,y);
      }
      tree(-138,62,1.18);
    }else{
      for(let j=0;j<6;j++)tree(j*42-102,22,.48+.27*sin(j*2));
      tree(98,67,1.14);
    }
    const group=q===2?[[-71,38,.96],[-14,56,1.32],[46,55,.71],[94,29,.88]]:q===1?[[0,23,.8],[56,33,1]]:[[-37,38,1.1]];
    for(const [j,[x,y,k]] of group.entries()){
      c.save();c.translate(x,y);c.scale(j%2?-k:k,k);
      const phase=time*(.66+j*.13)+2.2*j+q;
      oval('#71372e70',5,21,25,2.5);
      for(const a of [-12,-7,7,11]){
        const knee=a+(a<0?2:-1),foot=a+(a%2?3:-1);
        poly(ink,a-2,0,a+2,0,knee+1,10,foot+1,21,foot-1,21,knee-1,10);
        box('#301b22',foot-1,20,3,2);
      }
      oval(ink,0,0,16,8);oval('#b05a2b',0,-1,15,6);
      oval('#ffd07a',0,3,13,2.7);oval('#ffe2a0',-12,-1,3.5,5);
      poly(ink,-14,-4,-19,3+3*cos(phase*5),-16,-5);
      c.save();c.translate(10,-1);c.rotate(1.97*Math.max(0,sin(phase))**2);
      poly('#743828',-4,2,6,-19,10,-18,4,4);
      poly('#efa552',2,1,7,-18,9,-17,4,2);
      oval('#80371e',10,-19,6,4);oval('#2a1e22',15,-18,2,1.6);
      oval('#fff5b8',11,-20,1,1);
      poly('#54212a',6,-20,0,-25,7,-23);
      if(k>.8)for(const h of [6,9])poly(ink,h,-21,h-4,-29,h-3,-37,h-2,-30,h+2,-21);
      c.restore();c.restore();
    }
  }
  let last,time=0,frame=0,previous=0;
  function tick(now){
    if(now-previous>=80){
      time+=previous?Math.min(150,now-previous)/1000:0;
      previous=now;
      redraw(...last,true);
    }
    frame=requestAnimationFrame(tick);
  }
  function sync(){
    const play=last?.[0]&&!document.hidden&&!motion.matches&&!document.body.classList.contains('arcade-still');
    if(play&&!frame)frame=requestAnimationFrame(tick);
    if(!play&&frame){cancelAnimationFrame(frame);frame=previous=0}
  }
  document.addEventListener('visibilitychange',sync);
  motion.addEventListener('change',sync);
  new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['class']});
  function redraw(a,b,z,animated=false){
    if(!animated){last=[a,b,z];sync()}
    const w=innerWidth,h=innerHeight;
    const d=Math.min(1.5,devicePixelRatio,Math.sqrt(2100000/(w*h)));
    const W=Math.round(w*d),H=Math.round(h*d);
    if(back.width!==W||back.height!==H){back.width=W;back.height=H}
    const r=poster.getBoundingClientRect();
    const s=Math.min(w/410,Math.max(1,h/480));
    const center=(r.top+scrollY+r.height*.42);
    const delta=a*w;
    const shift=rice?0:b*.12;
    const zoom=Math.max(z,1+2*Math.abs(shift));
    if(!animated){
      front.style.transform='translate('+(-a*100*z)+'%,'+shift*100+'%) scale('+zoom+')';
      const hidden=Math.abs(a)>=1;
      if(hidden!==Boolean(front.outOfView)){
        front.outOfView=hidden;
        front.dispatchEvent(new Event(hidden?'front-away':'front-return'));
      }
      front.style.opacity=String(Math.min(1,Math.max(0,(1-Math.abs(a))*2)));
      const edge=Math.min(25,Math.abs(a)*110);
      front.style.maskImage=a===0?'':a>0?'linear-gradient(to left,transparent,black '+edge+'%)':'linear-gradient(to right,transparent,black '+edge+'%)';
    }
    if(!a){back.style.visibility='hidden';return}
    back.style.visibility='visible';
    c.setTransform(d*z,0,0,d*z,W/2,H/2+(center-h/2+b*h*.14)*d*z);
    const sky=c.createLinearGradient(0,-h*.5,0,0);
    sky.addColorStop(0,school?'#479cca':rice?'#82b9bd':'#92404a');
    sky.addColorStop(1,school?'#fff4cd':rice?'#efdfa1':'#ffca70');
    box(sky,-w,-h*2,2*w,h*4);
    for(let i=-3;i<=3;i++){
      const q=(i+4)%4,x=i*w-delta;
      if(Math.abs(x)>w*1.2)continue;
      c.save();c.translate(x,0);
      for(let j=0;j<2;j++){
        c.beginPath();c.moveTo(-w*.61,0);
        for(let k=-61;k<=61;k++){
          const u=(i+k/100)*PI/2;
          c.lineTo(w*k/100,-s*(77-j*38+20*sin(7*u+j)+12*cos(18*u)+6*sin(43*u+j)));
        }
        c.lineTo(w*.61,0);c.fillStyle=(school||rice)?['#678f95','#346a60'][j]:['#b86742','#8a452c'][j];c.fill();
      }
      c.restore();
    }
    box(school?'#589c64':rice?'#aeb448':'#d28b41',-w,-2,2*w,h*2);
    for(let i=-3;i<=3;i++){
      const x=i*w-delta,q=(i+4)%4;
      if(Math.abs(x)>w*1.05)continue;
      c.save();c.translate(x,0);
      if(school){
        box('#b55e41',-w/2-1,86*s,w+2,86*s);
        for(let j=0;j<=4;j++)box('#ffddb6',-w/2-1,(86+j*21)*s,w+2,1.5);
      }
      for(let j=0;j<180;j++){
        const u=(sin(34*j+q)+1)*.5*w-w/2,y=5+((j*127)%311)*s;
        if(rice)box(j%2?'#e7c346':'#758d3b',u,y,14,2);
        else if(!school)poly('#aa602b',u,y,u+5,y-9,u+2,y,u-5,y-5);
      }
      c.scale(s,s);
      if(q){if(school)campus(q);else if(rice)village(q);else bush(q)}
      tree(-w/(2*s),75,.97);
      if(w/s>570)tree(214,57,1.23);
      c.restore();
    }
  }
  addEventListener('resize',()=>{if(last)redraw(...last)});
  return redraw;
}

// Side elevations in local units. Ground is y=0, facing right.
(() => {
  const paths = new Map();
  function shape(d) {
    if (!paths.has(d)) paths.set(d, new Path2D(d));
    return paths.get(d);
  }

  // Distance, duration of one four-beat step sequence, first approach,
  // time spent investigating, recovery pause, leg root, foot clearance.
  const gait = {
    elephant: [31,2.65,.6,2.4,1.6,83,12],
    rhino: [37,2.1,1.55,2.6,1.3,58,11],
    buffalo: [31,1.86,.22,1.6,2.1,55,10],
    lion: [47,1.95,0,1.7,1.2,47,12],
    leopard: [48,1.47,.85,1.3,1.7,45,10]
  };
  const clamp = n => Math.min(1,Math.max(0,n));
  function ease(n) {
    const t=clamp(n);
    return t*t*(3-2*t);
  }

  // One gather per grazing bout. Uncurl before reaching, pinch the tuft,
  // then bring it to the jaw before letting the trunk swing freely again.
  function gather(age,stay,scan){
    const again=stay>7&&age>scan+1.4;
    const start=again?scan+1.76:0;
    const end=stay>7&&!again?scan+1:stay;
    const u=clamp((age-start)/Math.min(4,end-start));
    return {lower:ease(u/.28)*(1-ease((u-.82)/.18)),curl:ease((u-.36)/.39),
      grass:ease((u-.35)/.035)*(1-ease((u-.75)/.07)),
      press:ease((u-.26)/.07)*(1-ease((u-.52)/.15))};
  }
  function trunkAngle(s,curl){
    const reach=.13+.53*s**9;
    const fold=.67-3.594*ease((s-.172)/.766);
    return reach+(fold-reach)*curl+.29*Math.sin(Math.PI*curl);
  }
  const rippleInterval=.67;
  function watering(feed,beat,wave){
    const contact=ease((feed-.72)/.22);
    const angle=.66*feed+(.02*feed*Math.sin(beat)+.037*wave-.14*(1-feed))*(1-contact);
    // The muzzle is offset from the neck pivot (31,-62) by (48,30.5).
    const x=31+48*Math.cos(angle)-30.5*Math.sin(angle);
    const gap=62-48*Math.sin(angle)-30.5*Math.cos(angle);
    return {angle,x,drop:gap*contact};
  }

  globalThis.savannaPose = function(species,time) {
    const [distance,duration,start,hold,rest,root,lift]=gait[species];
    // Linger at the water or scan from the bank. Never rescale a planted step.
    const stops=[[0,rest],[3,8],[1,4],[11,6],[4,15],[7,3],[2,13]];
    const order=(root+Math.floor(distance))%6;
    // Keep the opening approach, but don't send the whole herd through
    // the same sequence of long and short visits.
    stops.push(...stops.splice(1,order));
    const cycle=stops.reduce((sum,[drink,wait])=>sum+duration*2.2+hold+drink+wait,0);
    let t=(time+cycle-start)%cycle,stay;
    for(const [drink,wait] of stops){
      stay=hold+drink;
      const length=duration*2.2+stay+wait;
      if(t<length)break;
      t-=length;
    }
    const retreat=t>=duration+stay;
    const phase=retreat?(t-duration-stay)/(duration*1.2):t/duration;
    const travel=n=>distance*(retreat?1-n:n);
    const offset=travel(ease(phase));
    const feet=[0,.23,.46,.69].map(delay=>{
      const swing=clamp((phase-delay)/.31);
      // World contact point stays fixed outside the swing interval.
      return {dx:travel(ease(swing))-offset, up:lift*Math.sin(Math.PI*swing)**2};
    });
    // Finish the fourth footfall before lowering the head. Lift it again
    // before backing out. Long visits allow a second bite after a lookout.
    const age=t-duration;
    // Even the shortest drink needs some time at the surface.
    const feed=species==='buffalo'?ease(age/.71)*ease((stay-age)/.71):ease(age/.82)*ease((stay-age)/.78);
    const scan=2.3+.21*(root%7);
    const look=stay>7?ease((age-scan)/.94)*ease((scan+2.7-age)/.83):0;
    let sip;
    if(species==='buffalo'){
      const second=stay>7&&age>scan+1.5;
      const start=second?scan+2.7:.71,end=stay>7&&!second?scan:stay-.71;
      // Only launch a ripple while drinking. Let it travel after he lifts
      // his head, even if the view was turned away at the instant of contact.
      const span=rippleInterval,elapsed=age-start;
      if(elapsed>=0&&age<end+2*span){
        const last=Math.floor((Math.min(age,end)-start)/span);
        sip={age:elapsed-last*span,second:last>0};
      }
    }
    return {offset,feet,root,reach:offset/distance,feed:feed*(1-look),sip,
      bite:species==='elephant'?gather(age,stay,scan):null};
  };

  // Parse only the absolute M/L/Q/C/Z leg outlines, once. Bend each
  // control point according to its distance from hip/shoulder and sole.
  const outlines=new Map();
  const commands={M:'moveTo',L:'lineTo',Q:'quadraticCurveTo',C:'bezierCurveTo',Z:'closePath'};
  // The upper coat is static in local coordinates. Rasterize once at 4x
  // rather than constructing and stroking every rosette on every frame.
  let coat;
  function leopardCoat() {
    if (coat) return coat;
    coat=typeof document==='undefined'?new OffscreenCanvas(480,160):document.createElement('canvas');
    coat.width=120*4;
    coat.height=40*4;
    const g=coat.getContext('2d');
    g.scale(4,4);
    g.translate(60,68);
    g.lineCap='round';
    g.lineWidth=1.32;
    g.strokeStyle='#381a16';
    g.fillStyle='#241619';
    for(let i=0;i<5;i++) for(let j=0;j<17;j++){
      const x=-56+j*7+(i%2)*3+Math.cos(j*4+i), y=-61+i*6.5+Math.sin(j*7+i);
      const a=j+i;
      g.beginPath();
      if(j>14) g.ellipse(x,y,1.6,1,i,0,Math.PI*2);
      else {
        g.ellipse(x,y,2.1+.4*Math.sin(a),1.7+.3*Math.cos(i*j),a,0,4.6);
        g.stroke();
        g.beginPath();
        g.arc(x+2*Math.cos(a),y+2*Math.sin(a),1,0,Math.PI*2);
      }
      g.fill();
    }
    return coat;
  }

  globalThis.drawSavannaAnimal = function (c, species, time = 0, pose=globalThis.savannaPose(species,time), compact=false) {
    const ink = '#241619', light = '#ffd692', shade = '#27141b66', glint = '#ffcd885e';
    const {feet,root,reach,feed}=pose;
    const beat=time*(1.12+root*.009)+root;
    const wave=Math.sin(beat+.42*Math.sin(time*.87)), flick=Math.sin(beat*1.67)**9;
    function joint(x,y,far=false) {
      const front=x>0;
      const {dx,up}=feet[(far?2:0)+(front?1:0)];
      const weight=clamp((root+y)/(root-10));
      const bend=Math.sin(Math.PI*weight)*up*(front ? .72 : -.62);
      return [x+weight*dx+bend,y-weight*up];
    }
    function legs(d,far=false) {
      if(!outlines.has(d)) outlines.set(d,d.match(/[MLQCZ][^MLQCZ]*/g).map(s=>
        [commands[s[0]],s.slice(1).trim().split(/ +/).map(Number)]));
      const path=new Path2D();
      for(const [cmd,coords] of outlines.get(d)){
        const args=[];
        for(let i=0;i+1<coords.length;i+=2) args.push(...joint(coords[i],coords[i+1],far));
        path[cmd](...args);
      }
      return path;
    }
    const fill = (d, color) => { c.fillStyle = color; c.fill(typeof d==='string'?shape(d):d); };
    function line(d, color, width = 1) {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.stroke(typeof d === 'string' ? shape(d) : d);
    }
    function spot(x, y, w, h, color, angle = 0) {
      const p = new Path2D();
      p.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
      c.fillStyle = color;
      c.fill(p);
    }
    function wash(top, bottom, ...colors) {
      const g = c.createLinearGradient(0, top, 0, bottom);
      colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
      return g;
    }
    function pivot(x, y, a) {
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.translate(-x, -y);
    }
    function eye(x, y) {
      spot(x, y - 1, 3, 1.6, shade, -.28);
      const period=4.1+root*.027;
      const age=(time+root*.37)%period;
      const open=1-ease(age/.074)*ease((.20-age)/.126);
      spot(x, y, 1.8, .27+.98*open, ink);
      if(open>.01)spot(x + .55, y - .4*open, .55*open, .45*open, light);
    }
    function switchTail(x, y, length) {
      c.save();
      c.translate(x, y);
      c.rotate(.31 * wave + .27 * flick);
      c.scale(1, length / 50);
      const drag=5*Math.cos(beat)+3*Math.sin(beat*.61);
      const tail=new Path2D();
      tail.moveTo(0,0);tail.quadraticCurveTo(-10,11,-9+drag,43);
      line(tail,'#50302a',2.2);
      c.translate(drag,0);
      fill('M-9 36 Q-9 47 -16 54 L-13 53 L-16 58 Q-4 52 -9 36', ink);
      c.restore();
    }
    // Clip in the same transform as each fill, never the head's pivot
    // for the torso. Separate clips also avoid winding cancellation.
    function fur(path, paws=false) {
      c.save();
      c.clip(path);
      c.imageSmoothingQuality=compact?'low':'high';
      c.drawImage(leopardCoat(),-60,-68,120,40);
      if(paws && !compact) {
        for(let i=5;i<9;i++) for(const j of [0,1,2,3,4,11,12,13,14,15]){
          const [x,y]=joint(-56+j*7+(i%2)*3+Math.cos(j*4+i),-61+i*6.5+Math.sin(j*7+i));
          spot(x,y,1.6,1,ink,i);
        }
      }
      c.restore();
    }
    function ribs(d, color) {
      c.save();
      c.scale(1, 1 + .006 * wave);
      fill(d, color);
      if(species==='leopard') fur(shape(d));
      c.restore();
    }

    function blades(x,y,length,color,count){
      const tuft=new Path2D();
      for(let j=0;j<count;j++){
        const a=j/(count-1)-.5;
        tuft.moveTo(x+6*a,y);
        tuft.quadraticCurveTo(x+7*a,y-length*.65,x+22*a,y-length*(1+.29*Math.sin(j*7)));
      }
      line(tuft,color,1.55);
    }
    function elephant() {
      const {lower,curl:fold,grass,press}=pose.bite;
      const patch=85+31-pose.offset;
      blades(patch,0,8,'#6a5327',8);
      blades(patch,0,13-4*press,'#bf9737',6);
      const skin = wash(-138,-44,'#e7a565','#986653','#694948','#39272e');
      switchTail(-69,-108,62);
      fill(legs('M-57 -80 L-49 -36 L-52 -5 Q-49 -2 -31 -4 L-33 -46 L-27 -79 M3 -77 L11 -39 L8 -4 L29 -4 L25 -34 L26 -72',true), '#39252a');
      ribs('M-69 -62 C-84 -99 -68 -135 -42 -131 C-18 -128 -11 -122 18 -132 Q44 -129 42 -89 L32 -59 Q5 -39 -36 -49 Z',skin);
      const limb = wash(-109,0,'#a4755b','#704d49','#47333a','#604238');
      fill(legs('M-74 -91 Q-70 -121 -46 -110 C-20 -99 -36 -73 -49 -54 L-58 -28 L-60 -10 Q-54 -7 -55 0 L-77 0 Q-79 -6 -75 -15 L-72 -39 Q-76 -73 -74 -91 M11 -89 Q30 -105 40 -86 L38 -58 Q34 -40 38 -29 L39 -12 Q46 -7 44 0 L21 0 L20 -32 Q22 -45 14 -62Z'),limb);
      for (const x of [-66,31]) {
        const [px,py]=joint(x,0);
        for(let i=0;i<3;i++) spot(px+i*5-2,py-2.5,2.2,2.4,'#aa8063');
        c.save();
        c.translate(...joint(x,-30));
        c.translate(0,30);
        line('M-6 -32 Q-1 -29 6 -32 M-7 -28 Q-2 -25 4 -28 M-5 -12 L5 -11',shade);
        c.restore();
      }
      line('M-72 -91 Q-69 -116 -49 -114 M-69 -80 Q-65 -55 -57 -53 M-35 -129 Q-10 -120 13 -130',glint,2);
      line('M-35 -90 Q-33 -73 -46 -60 M-27 -93 Q-28 -69 -34 -62 M-23 -77 L-26 -65 M-12 -81 Q-9 -57 -2 -54 M-6 -83 Q-4 -64 2 -61',shade,1.3);
      pivot(27,-96,(.075*wave-.04)*(1-lower));
      fill('M53 -86 Q74 -60 98 -92 Q83 -58 54 -75','#bf926b');
      fill('M12 -111 Q18 -141 46 -139 Q65 -138 68 -117 L76 -104 L79 -78 L66 -75 L58 -80 Q40 -74 27 -85Z',skin);
      // Curl from the base out, tapering towards a prehensile tip.
      const curl=.59+.12*wave+.09*Math.sin(time*.56);
      let x=69,y=-94;
      for(let i=0;i<26;i++) {
        const s=i/25,free=.27*wave+curl*(.53+3.3*s*s)+(1.68-curl)*s**10;
        const angle=lower?free+(trunkAngle((i+.5)/26,fold)-free)*lower:free;
        const dx=3.45*Math.sin(angle), dy=3.45*Math.cos(angle);
        const part=new Path2D();
        part.moveTo(x,y);
        x+=dx; y+=dy;
        part.lineTo(x,y);
        line(part,'#754e47',17-11*s);
        if (!compact || i%3===0) spot(x+dy*(1.66-s),y-dx*(1.66-s),1.4,2.2,glint,-angle);
        if(!compact && i%3===1) spot(x,y,4-2*s,.75,shade,-angle);
      }
      if(grass){
        c.save();c.translate(x,y);c.rotate(-.96*fold);c.scale(grass,grass);
        blades(0,3,14,'#d7ab40',6);blades(-1,2,11,'#83652c',4);
        spot(0,0,3.6,2.9,'#754e47');c.restore();
      }
      fill('M48 -92 Q66 -62 96 -78 Q74 -53 47 -81Z',wash(-91,-67,'#a57758','#ffefbf','#dcaa70'));
      eye(58,-106);
      line('M52 -111 Q57 -115 64 -110 M64 -103 L72 -100 M66 -99 L74 -96',glint,1.5);
      pivot(33,-117,.23*flick+.13*wave);
      fill('M38 -121 C17 -155 -23 -139 -21 -113 L-16 -101 L-18 -97 L-8 -86 Q-1 -60 13 -63 L20 -72 Q37 -74 38 -121',wash(-140,-64,'#eba86a','#895747','#5d3938','#34222a'));
      fill('M33 -119 Q3 -141 -15 -116 Q3 -124 17 -101 L8 -106 Q21 -89 8 -71 Q31 -89 33 -119',shade);
      line('M-15 -109 Q-14 -132 9 -132 M-12 -98 Q-3 -89 0 -77 M23 -116 Q12 -124 2 -122',glint,1.6);
      c.restore();
      c.restore();
    }

    function ungulate(rhino) {
      const coat = rhino ? wash(-97,-25,'#efb16e','#97634c','#604047','#30212a') :
        wash(-96,-26,'#b47442','#583129','#352229','#1b151a');
      switchTail(-71,-77,48);
      if(!rhino) fill('M-38 -87 Q-12 -89 -2 -98 L-3 -96 L4 -100 L3 -98 Q23 -100 39 -81 L-26 -58Z',coat);
      fill(legs('M-61 -54 L-51 -26 L-51 -3 L-37 -3 L-42 -10 L-37 -29 L-31 -55 M12 -53 L9 -13 L6 -4 L21 -4 L21 -32 L30 -53',true),ink);
      ribs('M-76 -55 C-83 -81 -66 -95 -43 -90 Q-19 -84 3 -95 C24 -101 30 -84 51 -81 L48 -46 L35 -34 Q-6 -22 -41 -38Z',coat);
      line('M-71 -81 Q-61 -94 -40 -89 Q-18 -85 3 -94',glint,2);
      const muscle = wash(-84,0,rhino?'#ae7758':'#74432f',rhino?'#755052':'#412629','#281d24','#50352d');
      fill(legs('M-77 -62 Q-72 -91 -53 -81 Q-33 -76 -39 -47 L-54 -34 L-65 -20 L-63 -8 L-71 -5 L-74 -22 L-71 -31 Q-82 -49 -77 -62 M12 -71 Q24 -94 39 -73 L43 -46 L36 -27 L39 -9 L29 -5 L25 -25 L26 -33 Q12 -46 12 -71'),muscle);
      fill(legs('M-71 -76 Q-42 -85 -49 -57 L-55 -42 Q-49 -76 -71 -76 M20 -76 Q34 -77 36 -48 L32 -38 Q32 -67 20 -76'),glint);
      line(legs('M-68 -39 Q-62 -34 -55 -36 M-72 -25 L-64 -23 M27 -28 L35 -28 M28 -24 L35 -25'),shade,1.6);
      for(const x of [-68,34]){
        c.save();
        c.translate(...joint(x,0));
        fill(rhino?'M-5 -12 L5 -12 Q12 -8 11 0 L-7 0Z':'M-5 -11 L4 -11 L10 0 L-6 0Z',ink);
        line('M2 -6 L4 -1 M7 -4 L8 -1',glint);
        c.restore();
      }
      if(rhino){
        line('M-38 -85 Q-30 -64 -42 -39 M-33 -82 Q-26 -57 -36 -44 M8 -91 Q-4 -71 10 -36 M14 -87 Q4 -66 14 -48 M39 -78 Q32 -61 44 -45',shade,2);
        blades(61+37-pose.offset,0,13-4*feed,'#9c772c',8);
        const graze=feed*(.96+.04*Math.sin(time*2.3));
        pivot(31,-62,graze*.58+.037*wave-.14*(1-graze));
      }else{
        const {angle,drop}=watering(feed,time*2.9,wave);
        if(pose.sip)for(let j=0;j<(pose.sip.second?2:1);j++){
          const u=pose.sip.age/(2*rippleInterval)+j*.5;
          if(u>=1)break;
          const ring=new Path2D();
          const x=watering(1,0,0).x+31-pose.offset;
          ring.ellipse(x,0,6+25*u,1+4.6*u,0,.08,Math.PI*1.95);
          line(ring,'rgba(255,244,185,'+.8*Math.sin(Math.PI*u)+')',1.7);
        }
        pivot(31,-62+drop,angle);
        c.translate(0,drop);
      }
      if(rhino){
        pivot(46,-79,.36*flick);
        fill('M42 -77 Q27 -91 37 -101 Q46 -99 47 -83 L57 -96 Q63 -85 52 -76',muscle);
        c.restore();
        fill('M35 -83 Q47 -87 61 -69 L78 -61 L93 -48 L94 -33 Q87 -28 77 -31 L57 -39 Q37 -37 35 -83',wash(-84,-30,'#d7965c','#805450','#402c34'));
        fill('M58 -69 Q65 -74 66 -86 L74 -62 M71 -62 Q92 -64 97 -91 Q99 -69 88 -51Z',wash(-91,-53,'#47302b','#cf9b65','#946445'));
        line('M74 -62 Q92 -65 96 -84',light,1.2);
        eye(54,-62);
        spot(87,-44,3.4,2,ink,-.35);
        line('M70 -39 Q82 -35 93 -38 M40 -71 Q38 -53 54 -45 M49 -56 L56 -52',ink,1.3);
      } else {
        fill('M22 -79 L55 -86 L73 -72 L74 -55 L84 -41 Q83 -29 66 -30 L48 -41 L45 -34 L42 -38 L38 -32 L32 -40Z',coat);
        pivot(53,-72,.23*flick);
        fill('M48 -68 Q29 -67 25 -78 Q36 -83 52 -75 M68 -71 Q78 -80 88 -74 L83 -69 L72 -66', '#3c2120');
        c.restore();
        fill('M69 -79 Q91 -62 95 -94 Q99 -61 73 -68Z',ink);
        fill('M70 -72 Q58 -94 45 -82 C29 -66 21 -83 22 -99 C12 -78 27 -55 47 -71 Q55 -79 66 -68Z',wash(-99,-67,'#211519','#946245','#ddae76','#50372e'));
        line('M29 -76 Q36 -69 47 -80 Q56 -88 65 -76',light);
        fill('M25 -77 Q41 -61 46 -63 L42 -58 L53 -53 L47 -53 L49 -44 L40 -49 L37 -41 L32 -54Z',shade);
        line('M39 -75 L34 -76 M48 -73 L55 -77 M52 -71 L57 -75 M52 -52 L56 -46',glint);
        eye(60,-59);
        line('M56 -63 L64 -66 L72 -48 M47 -58 Q48 -47 57 -44',glint,2);
        fill('M66 -45 Q80 -51 85 -41 Q85 -33 70 -34 L64 -38Z','#76524a');
        spot(73,-41,3,2,ink,.35);
        spot(82,-42,1.6,2,ink);
        line('M68 -35 L81 -36',ink);
      }
      c.restore();
    }

    function cat(lion) {
      const gold = wash(-65,-28,'#ffdd86','#d98937','#a75124','#f0bd73');
      const leg = wash(-60,0,'#e69844','#a65527','#7d3a23','#d8843d');
      const body = 'M-57 -49 C-52 -73 -26 -58 -7 -60 Q16 -60 29 -65 L51 -60 L44 -33 C26 -19 -6 -34 -22 -37 L-49 -33Z';
      const limbs = 'M-57 -51 Q-50 -69 -34 -56 Q-20 -48 -30 -32 L-45 -17 L-46 -6 Q-37 -6 -37 0 L-54 0 L-53 -15 L-56 -22 L-49 -34 Q-60 -42 -57 -51 M19 -55 Q28 -70 44 -55 L42 -36 L38 -24 L40 -6 Q49 -5 49 0 L32 0 L31 -23 Q19 -35 19 -55';
      const tail = new Path2D();
      tail.moveTo(-52,-56);
      tail.bezierCurveTo(-80,-47,-63,-6,-84,-12+wave*10);
      tail.quadraticCurveTo(-93,-15,-91+wave*11,-28+wave*17);
      line(tail,'#8f4727',lion?3:6);
      if(lion) spot(-91+wave*11,-28+wave*17,3.3,7,ink,.18);
      else {
        c.save();
        c.lineCap = "butt";
        c.setLineDash([4,4]);
        line(tail,ink,6.2);
        c.restore();
      }
      fill(legs('M-43 -41 L-34 -19 L-30 -3 L-16 -3 Q-16 -8 -23 -8 L-24 -22 L-17 -37 M15 -40 L11 -8 L10 -3 L26 -3 Q25 -8 20 -8 L27 -39',true),'#613022');
      ribs(body,gold);
      const walking=legs(limbs);
      fill(walking,leg);
      fill(legs('M-52 -51 Q-42 -63 -33 -50 Q-44 -54 -43 -38 L-47 -31 Q-45 -44 -52 -51 M23 -52 Q34 -58 38 -44 L32 -24 Q35 -46 23 -52'),glint);
      line(legs('M-46 -1 L-47 -4 M-41 -1 L-43 -4 M41 -1 L40 -4 M46 -1 L44 -4 M-51 -22 L-40 -31'),shade);
      if(!lion) fur(walking,true);
      const scan=lion?-.28*reach+.18*wave:.36*reach+.16*wave;
      pivot(32,-49,scan);
      if(lion) {
        c.translate(6,-16);
        fill('M-1 -52 L11 -64 L3 -62 Q23 -81 41 -75 L37 -78 Q63 -76 66 -56 L61 -29 L51 -14 L52 -21 L37 2 L38 -6 L25 6 L22 -10 L20 -4 L9 -24 L8 -16 L3 -43 L-5 -36Z',wash(-78,4,'#de7d31','#83351c','#462021','#25151a'));
        fill('M3 -53 Q26 -78 48 -70 L31 -62 L38 -62 Q16 -48 15 -23 L12 -44 L8 -37 L12 -55 M28 -10 Q32 -32 44 -37 L36 -25 L42 -29Z',shade);
        line('M13 -60 Q22 -69 33 -70 M17 -45 Q20 -54 28 -58 M25 -22 Q26 -39 35 -46 M40 -13 L47 -24',glint,1.5);
      } else {
        const neck=shape('M28 -57 Q44 -65 57 -64 L57 -41 L38 -31Z');
        fill(neck,gold);
        fur(neck);
      }
      pivot(50,-52,.095*wave);
      pivot(51,-60,.2*flick);
      fill('M46 -55 Q36 -70 46 -70 Q52 -70 54 -59Z',ink);
      spot(46,-64,3,3,'#d89e68');
      c.restore();
      fill('M42 -50 Q48 -71 66 -63 L73 -57 L73 -54 L81 -48 L78 -39 L62 -37 L49 -40Z',wash(-65,-36,'#ffcc68','#be6225','#784021'));
      fill('M53 -45 Q62 -47 68 -49 L79 -47 Q84 -40 74 -37 L64 -36Z','#f5c991');
      fill('M74 -49 L82 -49 L80 -44Z M61 -55 L70 -56 L69 -52Z',ink);
      line('M79 -43 Q76 -39 68 -41 M67 -53 L71 -48',ink);
      line('M61 -57 L68 -58',light,1.6);
      line('M57 -47 L62 -51 M52 -46 L60 -55 M69 -43 L56 -41 M69 -42 L59 -38', glint,.7);
      eye(67,-54);
      for(let i=0;i<4;i++){
        spot(68+i*2,-44+i%2,.55,.55,ink);
        if(!lion) {
          spot(51+i*3,-52+i,1.2,1.5,ink);
          spot(53+i*3,-60+i%2,1.4,1,ink);
        }
      }
      c.restore();
      c.restore();
    }

    c.save();
    c.lineCap = 'round';
    if(species === 'elephant') elephant();
    if(species === 'rhino' || species === 'buffalo') ungulate(species === 'rhino');
    if(species === 'lion' || species === 'leopard') cat(species === 'lion');
    c.restore();
  };
})();

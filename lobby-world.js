(() => {
  'use strict';

  const worlds = ['深海', '太空漫遊', '火山熔岩', '台北市區', '台灣郊區', '亞馬遜叢林', '高山草原', '魚塭旁的工地', '拉斯維加斯大道', '非洲大草原', '國小操場', '基隆夜市', '黑客松', '台灣東北角', 'KTV 包廂', 'F1 維修區', '飯店吃到飽', '阿里山日出', '颱風夜便利商店', '矩陣雨夜', '司馬庫斯'];
  const canvas = document.querySelector('#lobby-world');
  const label = document.querySelector('#lobby-world-name');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const body = document.body;
  const scriptURL = new URL(document.currentScript.src);

  const instruments = ['深潛觀景窗', '軌道瞭望台', '熔岩觀測站', '台北街景台', '田野風景台', '林冠觀測台', '稜線瞭望台', '魚塭工地觀景窗', '霓虹大道觀景台', '五大動物觀察站', '下課十分鐘', '夜市食光', '極限開發賽', '潮汐觀景台', '今晚不散場', '極速進站', '開放式廚房', '清晨第一班車', '深夜避雨站', '零號訊號門', '山林晨霧'];
  const world = lobbyLaunch.world;
  body.dataset.world = String(world);
  label.textContent = worlds[world];
  document.querySelector("#world-dial").textContent = instruments[world];

  // Keep the poster link usable: only capture a deliberate horizontal drag.
  const poster = document.querySelector('.feature-poster');
  const controls = document.createElement('div');
  controls.className = 'view-tools';
  // Keep the rounded edge on one layer while the panorama changes underneath.
  controls.style.transform = 'translateZ(0)';
  controls.setAttribute('role','group');
  controls.setAttribute('aria-label','場景視角');
  const keys=['ArrowLeft','Home','ArrowRight','ArrowUp','ArrowDown','-','+'];
  const names=['向左看','視角回正','向右看','向上看','向下看','縮小','放大'];
  let turningButton=null;
  // Let the last pending pointer move render first: it may already have
  // restored full detail. A hidden tab will run this on its next paint.
  const settleView=()=>requestAnimationFrame(()=>document.dispatchEvent(new Event('lobby-settle')));
  function onInterrupt(stop){
    window.addEventListener('blur',stop);
    window.addEventListener('pagehide',stop);
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  }
  keys.forEach((key,i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.textContent=['‹','回正','›','↑','↓','−','+'][i];
    button.title=names[i]+' ('+key+')';
    button.setAttribute('aria-label',names[i]);
    let held=false,repeatFrame=0;
    if(i<5 && i!==1){
      button.style.touchAction='none';
      button.style.userSelect='none';
      button.addEventListener('contextmenu',e=>e.preventDefault());
      button.addEventListener('pointerdown',e=>{
        if(!e.isPrimary||e.button!==0)return;
        held=false;
        button.setPointerCapture(e.pointerId);
        const start=performance.now();
        let last=start+240;
        function repeat(now){
          if(now>last){
            held=true;turningButton=button;
            const speed=Math.min(1.15,.26+(now-start-240)/750);
            move(key,speed*Math.min(60,now-last)/1000);
            last=now;
          }
          repeatFrame=requestAnimationFrame(repeat);
        }
        repeatFrame=requestAnimationFrame(repeat);
      });
      const release=()=>{
        if(!repeatFrame)return;
        cancelAnimationFrame(repeatFrame);
        repeatFrame=0;
        if(held){
          targetAngle=angle;targetTilt=tilt;
          if(turningButton===button){turningButton=null;settleView()}
        }
      };
      button.addEventListener('lostpointercapture',release);
      button.addEventListener('pointercancel',release);
      onInterrupt(release);
    }
    button.addEventListener('click',e=>{if(!held||!e.detail)move(key);held=false;});
    controls.append(button);
  });
  controls.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.metaKey||e.altKey)return;
    const key=e.key==='='?'+':e.key==='0'?'Home':e.key;
    if(keys.includes(key)){e.preventDefault();move(key);}
  });
  const row = document.createElement('div');
  row.className = 'view-row';
  label.before(row);
  row.append(label,controls);
  const paper=world===4&&new URLSearchParams(location.search).get('style')!=='classic';
  const flat=world===9||world===10;
  let spherical=false;
  const wrap=a=>a-4*Math.round(a/4);
  const bearing=()=>Math.round(wrap(angle)*1e8)/1e8||0;
  const heading=document.createElement('span');
  heading.style.cssText='font:600 12px monospace;color:white;min-width:6ch;text-align:center';
  row.insertBefore(heading,controls);
  function compass(){
    const value=(Math.round(angle*900)%3600+3600)%3600;
    const text=(value/10)+'°';
    if(heading.textContent!==text)heading.textContent=text;
    canvas.viewRadians=bearing()*Math.PI/2;
  }
  let angle = 0, targetAngle = 0, viewFrame = 0, drag = null, dragged = false;
  let tilt=0, zoom=1, targetTilt=0, targetZoom=1;
  compass();
  const limit=v=>Math.max(-1,Math.min(1,v));
  // Same damping per second on fast displays and slow software renderers.
  let viewStamp=null;
  function approach(v,end,blend){
    return motion.matches || body.classList.contains('arcade-still') || drag || Math.abs(end-v)<.005 ? end : v+(end-v)*blend;
  }
  function shiftView(now) {
    const dt=viewStamp===null?1000/60:Math.max(0,now-viewStamp);
    const blend=1-Math.pow(.76,dt*60/1000);
    viewStamp=now;
    viewFrame=0;
    const previous=angle, previousTilt=tilt, previousZoom=zoom;
    angle=approach(angle,targetAngle,blend);
    tilt=approach(tilt,targetTilt,blend);
    zoom=approach(zoom,targetZoom,blend);
    // Keep enough overscan for both axes, including the flat illustrated scenes.
    compass();
    canvas.style.transform=world!==11||spherical||zoom===1?'':'scale('+zoom+')';
    if(world===11 && (previousZoom!==zoom || previous!==angle || previousTilt!==tilt)) document.dispatchEvent(new Event('market-camera'));
    if(world!==11 && (previous!==angle || previousTilt!==tilt || previousZoom!==zoom))document.dispatchEvent(new Event('lobby-view'));
    if(angle!==targetAngle||tilt!==targetTilt||zoom!==targetZoom)viewFrame=requestAnimationFrame(shiftView);
  }
  function aim(x,y,z=targetZoom) {
    targetAngle=x;
    targetTilt=limit(y);
    targetZoom=Math.max(spherical?.75:1,Math.min(2,z));
    controls.children[1].textContent=targetZoom===1?'回正':'回正 '+Math.round(targetZoom*100)+'%';
    controls.children[5].disabled=targetZoom===(spherical?.75:1);
    controls.children[6].disabled=targetZoom===2;
    if(!viewFrame){viewStamp=null;viewFrame=requestAnimationFrame(shiftView);}
  }
  controls.children[5].disabled=true;
  function move(key,step=1/12){
    if(key==='Home'){
      angle=wrap(angle);
      return aim(0,0,1);
    }
    aim(targetAngle+(key==='ArrowRight'?step:key==='ArrowLeft'?-step:0),
        targetTilt+(key==='ArrowUp'?step:key==='ArrowDown'?-step:0),
        targetZoom+(key==='+'?.25:key==='-'?-.25:0));
  }
  poster.addEventListener('dragstart',e=>e.preventDefault());
  poster.addEventListener('pointerdown',e=>{
    if (!e.isPrimary || e.button!==0) return;
    dragged=false;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:angle,tilt,free:e.pointerType!=="touch"};
  });
  poster.addEventListener('pointermove',e=>{
    if (drag?.id!==e.pointerId) return;
    const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
    if (!dragged) {
      if (drag.free ? Math.hypot(dx,dy)<9 : Math.abs(dx)<9 || Math.abs(dx)<Math.abs(dy)) return;
      poster.setPointerCapture(e.pointerId);
      dragged=true;
    }
    aim(drag.start-dx*1.2/poster.clientWidth,drag.tilt+(drag.free?dy*1.2/poster.clientHeight:0));
  });
  function endDrag(e) {
    if(!drag || (e?.pointerId!==undefined&&drag.id!==e.pointerId))return;
    drag=null;
    if(dragged)settleView();
  }
  onInterrupt(endDrag);
  poster.addEventListener('lostpointercapture',endDrag);
  window.addEventListener('pointerup',endDrag);
  window.addEventListener('pointercancel',endDrag);
  poster.addEventListener('click',e=>{
    if (dragged && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); }
    dragged=false;
  },true);

  // Bake the two roadside signs once, not on every animation frame. The two
  // halves of this power-of-two atlas share a mip chain for distant lettering.
  function stripSigns(gl, program) {
    const sheet = document.createElement('canvas');
    sheet.width = 512;
    sheet.height = 1024;
    const ctx = sheet.getContext('2d');
    if (!ctx) return;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    function neon(path, color, width) {
      ctx.strokeStyle = ctx.shadowColor = color;
      ctx.shadowBlur = 18;
      ctx.lineWidth = width;
      ctx.stroke(path);
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#fff7dd';
      ctx.lineWidth = width * .33;
      ctx.stroke(path);
    }
    function label(text, font, y, color) {
      ctx.font = font;
      ctx.shadowColor = color;
      ctx.shadowBlur = 16;
      ctx.fillStyle = color;
      ctx.fillText(text, 128, y, 207);
      ctx.shadowBlur = 4;
      ctx.fillStyle = '#fff8cf';
      ctx.fillText(text, 128, y, 207);
    }
    // A 1950s enamel shield with a starburst and a double row of bulbs.
    const shield = new Path2D('M12 155 L128 80 L244 155 V366 L128 460 L12 366 Z');
    ctx.fillStyle = '#450e23';
    ctx.fill(shield);
    neon(shield, '#ff5727', 10);
    neon(new Path2D('M23 164 L128 98 L233 164 V357 L128 438 L23 357 Z'), '#ffad21', 4);
    neon(new Path2D('M128 16 L139 85 L201 105 L140 119 L128 190 L116 119 L55 105 L117 85 Z'), '#ff4259', 9);
    label('Lucky', 'italic bold 82px serif', 219, '#ff3176');
    label('CASINO', '900 70px sans-serif', 306, '#ffa319');
    for (const y of [260, 349]) {
      ctx.fillStyle = '#ffffb4';
      ctx.shadowColor = '#ffab23';
      ctx.shadowBlur = 7;
      for (let x = 32; x <= 224; x += 16) ctx.fillRect(x - 4, y, 8, 8);
    }
    neon(new Path2D('M100 375 L128 398 L156 375'), '#ff5061', 9);

    // A slimmer, fluted art-deco blade on the other side of the boulevard.
    ctx.translate(256, 0);
    const blade = new Path2D('M47 79 L128 30 L209 79 V439 L128 479 L47 439 Z');
    ctx.fillStyle = '#091935';
    ctx.fill(blade);
    neon(blade, '#11dbe6', 9);
    neon(new Path2D('M29 108 V407 M227 108 V407 M128 10 V72 M97 29 V72 M159 29 V72'), '#ff3195', 7);
    [...'OASIS'].forEach((ch, i) => label(ch, 'bold 82px sans-serif', 124 + i * 69, '#23eaff'));
    // The lower half of the same atlas holds both forward-facing marquees.
    ctx.resetTransform();
    ctx.shadowBlur = 0;
    for (let i = 0; i < 2; i++) {
      const y = 640 + i*256;
      ctx.fillStyle = i ? '#051a30' : '#3b0a21';
      ctx.fillRect(0, y-120, 512, 240);
      ctx.font = i ? 'bold 130px sans-serif' : 'bold 135px serif';
      ctx.shadowColor = i ? '#23eaff' : '#ff4174';
      ctx.shadowBlur = 16;
      ctx.fillStyle = i ? '#aafaff' : '#ffe2a1';
      ctx.fillText(i ? 'OASIS' : 'LUCKY', 256, y+4, 450);
      ctx.shadowBlur = 0;
    }
    stripMap(gl, program, sheet, 'uSigns', 0);
  }

  // Distant city on a plane beyond the last 3D block. A fixed seed keeps the
  // same rooms lit after context restoration. Mipmaps filter the tiny lights.
  function stripSkyline(gl, program) {
    const sheet = document.createElement('canvas');
    sheet.width = 1024;
    sheet.height = 512;
    const ctx = sheet.getContext('2d');
    if (!ctx) return;
    let state = 1387;
    const random = () => (state = state * 16807 % 2147483647) / 2147483647;
    function rect(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    }
    function halo(x, y, radius, color) {
      const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
      light.addColorStop(0, color + '90');
      light.addColorStop(.25, color + '27');
      light.addColorStop(1, color + '00');
      rect(x-radius, y-radius, radius*2, radius*2, light);
    }
    // Broken ridgelines above the valley. The more distant range catches
    // the glow of the city; the nearer one retains a darker silhouette.
    for (let layer = 0; layer < 2; layer++) {
      const rock = ctx.createLinearGradient(0, 344, 0, 429);
      rock.addColorStop(0, layer ? '#151127' : '#312039');
      rock.addColorStop(1, layer ? '#452138' : '#693541');
      ctx.beginPath();
      ctx.moveTo(0, 460);
      for (let x = 0; x <= 1024; x++) {
        const u = x + layer*87;
        const ridge = 371 + layer*24 + 9*Math.sin(u*.033) + 5*Math.sin(u*.092)
          + 2.3*Math.cos(u*.25) + 1.3*Math.sin(u*.61) + .6*Math.cos(u*1.47);
        ctx.lineTo(x, ridge);
      }
      ctx.lineTo(1024, 460);
      ctx.closePath();
      ctx.fillStyle = rock;
      ctx.fill();
    }
    // Sodium-lit valley and low buildings, leaving a sightline to the hills.
    const haze = ctx.createLinearGradient(0, 359, 0, 465);
    haze.addColorStop(0, '#ff684000');
    haze.addColorStop(.72, '#ff7e483b');
    haze.addColorStop(1, '#301e36');
    rect(0, 359, 1024, 153, haze);
    for (let x = 0; x < 1024; x += 4) {
      const roof = 440 - random() ** 3 * 32;
      rect(x, roof, 5, 472-roof, random() < .5 ? '#382437' : '#261c35');
      for (let y = roof+2; y < 468; y += 3) {
        if (random() < .58) rect(x+random()*2, y, 1.6, 1.1, random()<.8 ? '#ffad57' : '#99b4ff');
      }
    }

    // A separate seed keeps the existing hotels and distant traffic stable.
    // Two receding rows of low-rise buildings frame the valley sightline.
    const savedSeed = state;
    for (let layer = 0; layer < 2; layer++) {
      const base = 440 + layer*6;
      for (let x = 207; x < 819;) {
        const width = 6 + Math.floor(random()*14);
        const rise = Math.min(1, Math.abs(x-512)/58);
        const top = base - 9 - Math.floor((9+rise*36)*random()) - 7*layer;
        const wall = layer ? '#291e35' : '#493047';
        rect(x, top, width, base-top, wall);
        rect(x+width*.73, top, width*.27, base-top, layer ? '#151329' : '#39273e');
        rect(x+width*.18, top-3, width*.38, 3, wall);
        if (width > 12) rect(x, top, width, 1, layer ? '#ffad77ad' : '#ac99db88');
        for (let y = top+3; y < base; y += 4) {
          for (let col = x+1; col < x+width-1; col += 3) {
            if (random() < .4) rect(col, y, 1.4, 1, layer ? '#ffb377bd' : '#ffd6a978');
          }
        }
        x += width + 1;
      }
    }
    state = savedSeed;

    // Stepped casino wings: shaded end walls, lit cornices and vertical fins.
    function hotel(x, y, width, trim, step) {
      halo(x+width*.5, y+5, width*1.5, trim);
      const wall = ctx.createLinearGradient(x, 0, x+width, 0);
      wall.addColorStop(0, '#39233e');
      wall.addColorStop(.76, '#151328');
      wall.addColorStop(.77, '#090d1a');
      wall.addColorStop(1, '#221a30');
      rect(x, y, width, 475-y, wall);
      for (let row = y+6; row < 463; row += step) {
        const strip = random() < .16;
        rect(x, row, width, .8, trim + (strip ? 'a8' : '32'));
        for (let col = x+2; col < x+width-2; col += 3.8) {
          if (random() < .54) continue;
          rect(col, row+1, 2, step*.43, random()<.8 ? '#ffd58e' : '#8fbaff');
        }
      }
      for (const edge of [x, x+width*.76, x+width-1]) {
        rect(edge-2, y, 5, 469-y, trim+'38');
        rect(edge, y, 1, 469-y, trim);
      }
      rect(x, y, width, 4, trim+'8c');
      rect(x, y, width, 1.5, '#fff1bc');
      rect(x, y+4, width, 1, trim);
    }
    hotel(216, 256, 102, '#ed8374', 6);
    hotel(283, 300, 67, '#dbaa49', 5);
    hotel(342, 368, 71, '#9f64ff', 6);
    hotel(444, 330, 29, '#ffac42', 5);
    hotel(415, 346, 31, '#ffac42', 5);
    hotel(465, 361, 16, '#ffac42', 5);
    hotel(570, 298, 57, '#619aff', 5);
    hotel(548, 319, 34, '#918cff', 5);
    hotel(535, 392, 27, '#ed5b73', 6);
    hotel(660, 327, 55, '#ff9432', 5);
    hotel(707, 225, 72, '#49c6ff', 7);
    // Converging chains of lamps continue the lanes beyond the geometry.
    for (const side of [-1, 1]) {
      for (let i = 0; i < 16; i++) {
        const z = (i + random()) / 16;
        const x = 512 + side*z*(8+random()*14);
        const y = 448 + z*23;
        const color = side < 0 ? '#ffdd9d' : '#ff3427';
        halo(x, y, 2+z*2, color);
        rect(x, y, .8+z, 1.3, color);
      }
    }
    stripMap(gl, program, sheet, 'uSkyline', 1);
  }

  // Draw one feathered fan at startup. Keeping the gaps between the leaflets
  // in a mipmapped alpha mask avoids tracing hundreds of blades per pixel.
  function stripPalm(gl, program) {
    const sheet = document.createElement('canvas');
    sheet.width = sheet.height = 512;
    const ctx = sheet.getContext('2d');
    if (!ctx) return;
    ctx.translate(256, 256);
    ctx.scale(.92, .92);
    ctx.lineCap = 'round';
    // Older fronds hang behind the green canopy, close to the trunk.
    for (let i = -4; i < 22; i++) {
      const older = i < 0;
      const angle = 2.4*i, side = Math.sign(Math.cos(angle));
      const span = Math.cos(angle)*(older ? 88 : 185+42*Math.sin(i*7));
      const drop = older ? 156+43*Math.sin(angle) : Math.sin(angle)*134+24;
      const arch = older ? 21 : 48+36*Math.cos(i*3.7);
      const x = t => t*span;
      const y = t => drop*t-4*arch*t*(1-t);
      const lit = Math.sin(i*5.7)*.5+.5;
      const hue = older ? 34+lit*22 : 73+lit*44;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(span*.5, drop*.5-2*arch, span, drop);
      ctx.strokeStyle = `hsl(${hue},39%,${21+lit*19}%)`;
      ctx.lineWidth = 2.4;
      ctx.stroke();
      for (let j = 0; j < 44; j++) {
        if (older && j%3 !== 0) continue;
        const t = .09+j*.0205;
        const length = (older ? .64 : 1)*(18+28*Math.sin(t*Math.PI))*(1-.55*t)*(.94+.21*Math.sin(j*13+i));
        const fold = older ? .94 : j%2 ? 1 : -.52;
        const tipX = x(t)+side*length*(.6+fold*.27);
        const tipY = y(t)+length*(fold+.22*Math.sin(j*31+i));
        ctx.beginPath();
        ctx.moveTo(x(t), y(t));
        ctx.quadraticCurveTo(tipX, y(t)+fold*6, tipX, tipY);
        ctx.quadraticCurveTo(tipX-side*5, y(t)+fold*6, x(t+.031), y(t+.031));
        const shade = older ? 10+lit*6+4*Math.sin(j) : 12+lit*18+fold*5+7*Math.sin(j*17)+t*12;
        ctx.fillStyle = `hsl(${hue},42%,${shade}%)`;
        ctx.fill();
      }
    }
    stripMap(gl, program, sheet, 'uPalm', 5);
  }

  function stripMap(gl, program, sheet, uniform, unit) {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.uniform1i(gl.getUniformLocation(program, uniform), unit);
  }

  // Three 18 s waves per 136-unit lap. At the main zebra (z=-27),
  // one driver stops per wave; the next arrives during the open interval.
  // Other zebras are uncontrolled; vegasWalker stays on the pavement.
  const stripReaction = [.12, .35, .78, .59];
  function stripTraffic(seconds, positions, braking) {
    for (let lane = 0; lane < 4; lane++) {
      const direction = lane % 2 ? -1 : 1;
      for (let car = 0; car < 6; car++) {
        const index = 4*car + lane;
        const wave = Math.floor(car/2);
        const t = (seconds + 10 + 18*wave) % 54;
        let distance;
        braking[index] = 0;
        if (car % 2) {
          const arrival = 6.2 + .55*((wave + 2*lane) % 5);
          distance = (t - arrival)*136/54;
        } else {
          // Integrate linear speed ramps analytically so a redraw or a
          // resumed frame needs no prior state. Both ends meet at rest.
          const delay = stripReaction[lane] + .09*wave;
          const launch = 3.6 + .24*lane;
          const stop = 50 - .16*((wave + lane) % 3);
          const speed = 136/(stop - delay - (launch + 3)/2);
          const dt = Math.max(0, t - delay);
          const remaining = Math.max(0, stop - t);
          if (dt < launch) distance = speed*dt*dt/(2*launch);
          else if (remaining < 3) distance = 136 - speed*remaining*remaining/6;
          else distance = speed*(dt - launch/2);
          braking[index] = Math.max(1 - dt*8, Math.min(1, Math.max(0, (3 - remaining)*6)));
          distance -= 3.05 + .08*((lane + wave) % 3);
        }
        const z = -27 + direction*distance;
        positions[index] = z - 136*Math.floor((z + 118)/136);
      }
    }
  }

  // Only the Strip has bright moving light sources against a dark street.
  // Extract them at quarter resolution, then diffuse in two separable passes.
  // The original scene stays sharp for the edge filter and final composite.
  function stripGlow(gl, compile, vertex, position) {
    const shader = compile(gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform sampler2D image;
      uniform vec2 delta;
      uniform bool extract;
      varying vec2 uv;
      vec3 lights(vec2 at) {
        vec3 c=texture2D(image,at).rgb;
        float peak=max(c.r,max(c.g,c.b));
        return c*c*smoothstep(.40,.87,peak);
      }
      void main() {
        vec3 sum;
        if(extract){
          vec2 flip=vec2(delta.x,-delta.y);
          sum=.25*(lights(uv+delta)+lights(uv-delta)+lights(uv+flip)+lights(uv-flip));
        }else{
          // A nine-tap Gaussian folded into five bilinear reads.
          vec2 nearTap=delta*1.384615, farTap=delta*3.230769;
          sum=.227027*texture2D(image,uv).rgb;
          sum+=.316216*(texture2D(image,uv+nearTap).rgb+texture2D(image,uv-nearTap).rgb);
          sum+=.070270*(texture2D(image,uv+farTap).rgb+texture2D(image,uv-farTap).rgb);
        }
        gl_FragColor=vec4(sum,1.);
      }`);
    const program = gl.createProgram();
    gl.attachShader(program,vertex);
    gl.attachShader(program,shader);
    gl.bindAttribLocation(program,position,'P');
    gl.linkProgram(program);
    gl.deleteShader(shader);
    if (!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
    const delta=gl.getUniformLocation(program,'delta');
    const extract=gl.getUniformLocation(program,'extract');
    gl.useProgram(program);
    gl.uniform1i(gl.getUniformLocation(program,'image'),2);
    const targets = [0,1].map(() => ({frame:gl.createFramebuffer(),map:gl.createTexture()}));
    if (targets.some(t => !t.frame || !t.map)) return null;
    let w,h;
    function resize(width,height) {
      w=Math.ceil(width/4);
      h=Math.ceil(height/4);
      gl.activeTexture(gl.TEXTURE2);
      for (const {frame,map} of targets) {
        gl.bindTexture(gl.TEXTURE_2D,map);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER,frame);
        gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,map,0);
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE) return false;
      }
      return true;
    }
    function pass(from,to,x,y) {
      gl.bindFramebuffer(gl.FRAMEBUFFER,to.frame);
      gl.bindTexture(gl.TEXTURE_2D,from);
      gl.uniform2f(delta,x,y);
      gl.drawArrays(gl.TRIANGLES,0,3);
    }
    function render(image,width,height) {
      gl.viewport(0,0,w,h);
      gl.useProgram(program);
      gl.activeTexture(gl.TEXTURE2);
      gl.uniform1i(extract,1);
      pass(image,targets[0],.25/w,.25/h);
      gl.uniform1i(extract,0);
      pass(targets[0].map,targets[1],1/w,0);
      pass(targets[1].map,targets[0],0,1/h);
      gl.viewport(0,0,width,height);
      gl.activeTexture(gl.TEXTURE6);
      gl.bindTexture(gl.TEXTURE_2D,targets[0].map);
    }
    return {resize,render};
  }

  // A Cartesian height field, not a strip of skyline. Bake rock folds and
  // directional shadow once per context; the moving camera traces real slopes.
  function reliefMap(scene, size) {
    const data = new Uint8Array(size*size*4);
    const step = 240/size, shade = new Float32Array(size);
    const alpine = scene === 6, lava = scene === 2;
    const clamp = x => Math.max(0,Math.min(1,x));
    function smooth(x) { x=clamp(x); return x*x*(3-2*x); }
    const lattice = new Float32Array(256*256);
    let seed = 1877+scene;
    for (let i=0;i<lattice.length;i++) {
      seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
      lattice[i] = seed/2147483648-1;
    }
    function field(x,y) {
      const i=Math.floor(x), j=Math.floor(y);
      const u=smooth(x-i), v=smooth(y-j);
      const a=i&255, b=(i+1)&255, c=(j&255)*256, d=((j+1)&255)*256;
      return (lattice[a+c]*(1-u)+lattice[b+c]*u)*(1-v)
            +(lattice[a+d]*(1-u)+lattice[b+d]*u)*v;
    }
    // Off-centre massifs with saddles and a lower pass to the southwest.
    const peaks = [[-36,-76,28],[-16,-62,20],[6,-86,25],[32,-66,31],[51,-40,19],
      [78,-25,27],[93,10,34],[66,25,18],[50,72,25],[22,66,29],[-4,92,35],
      [-38,74,21],[-72,60,28],[-58,16,17],[-89,-8,34],[-69,-47,23]];
    for (let j=0;j<size;j++) {
      const z=(j+.5)*step-120;
      let prev=0;
      for (let i=0;i<size;i++) {
        const x=(i+.5)*step-120, r=Math.sqrt(x*x+z*z);
        if (r>119 || r<24) { prev=shade[i]; shade[i]=0; continue; }
        // Warp drainage lines before adding progressively finer ridged detail.
        let a=x+8*field(x*.045,z*.045)+2*field(z*.13,x*.13);
        let b=z+9*field(z*.036+8,x*.036)+2*field(x*.15,z*.15);
        if (!alpine) { const t=a; a=lava?-b:b; b=t; }
        let summit=0;
        for (const peak of peaks) {
          const dx=a-peak[0], dz=b-peak[1];
          summit=Math.max(summit,peak[2]-.71*Math.sqrt(dx*dx+dz*dz));
        }
        let rib=0, weight=1, scale=1;
        a*=.072; b*=.072;
        for (let k=0;k<5;k++) {
          const crest=1-Math.abs(field(a,b));
          rib+=scale*(crest*crest-.54)*weight;
          weight=clamp(.24+1.12*crest);
          scale*=.51;
          const u=a; a=1.67*a-1.19*b+9; b=1.19*u+1.67*b-2;
        }
        const base=6+3.8*field(x*.045+4,z*.045);
        let h=Math.max(1,base+Math.max(0,summit-base)*.95+rib*(3+summit*.16));
        if (alpine) h*=smooth((r-25)/30);
        else if (lava) h*=.76*smooth((r-36)/29)*(.24+.76*smooth((z+83)/52));
        else h*=.72*smooth((r-50)/32);
        h*=1-smooth((r-108)/11);
        // Sweep downsun along (-.45,.62,-.64). Save direct visibility and
        // both height bytes; interpolation of packed bytes remains linear.
        const horizon=.703125*prev+.296875*shade[i]-.96875*step;
        prev=shade[i]; shade[i]=Math.max(horizon,h);
        const p=(j*size+i)*4, level=Math.round(h*1024);
        data[p]=level>>8;
        data[p+1]=level&255;
        data[p+2]=Math.round(255*smooth((h-horizon+.58)/.78));
        data[p+3]=255;
      }
    }
    return data;
  }

  function uploadRelief(gl, program) {
    const size=window.innerWidth<640?512:768;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,reliefMap(world,size));
    gl.uniform1i(gl.getUniformLocation(program,'uRelief'),1);
  }

  // Trace every pixel through the clear part of the poster. On sustained
  // overload group only the dim margins behind the header and game copy.
  // Both passes share whole texel boundaries, including off-centre zooms.
  function traceRegion(w,h,level,box,width,height){
    const stride=level===-2?3:level===-1?2:1;
    const margin=(a,n)=>Math.floor(Math.max(0,Math.min(1,a))*n/stride);
    const left=margin(box.left/width,w),right=margin(1-box.right/width,w);
    const top=margin((box.top+.14*box.height)/height,h);
    const bottom=margin(1-(box.top+.78*box.height)/height,h);
    const x=w-(left+right)*(stride-1),y=h-(top+bottom)*(stride-1);
    return {x,y,stride,edges:[left,bottom,x-right,y-top]};
  }

  function initialize(source, resumeAt = 0) {
    const gl = canvas.getContext('webgl', {alpha:false, antialias:false, depth:false, powerPreference:'low-power', failIfMajorPerformanceCaveat:false});
    if (!gl) return;
    function compile(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      return shader;
    }
    const program = gl.createProgram();
    const vertex = compile(gl.VERTEX_SHADER, 'attribute vec2 P;void main(){gl_Position=vec4(P,0.,1.);}');
    const fragment = compile(gl.FRAGMENT_SHADER, source.replace(/mode\(([0-8])\.\)/g, (_, index) => String(Number(index) === world)));
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    gl.useProgram(program);
    const data = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, data);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'P');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    const size = gl.getUniformLocation(program, 'uSize');
    const pitch = gl.getUniformLocation(program, 'uPitch');
    const lens = gl.getUniformLocation(program, 'uLens');
    const traceStep=gl.getUniformLocation(program,'uTraceStep');
    const traceEdges=gl.getUniformLocation(program,'uTraceEdges');
    const view = gl.getUniformLocation(program, 'uView');
    const time = gl.getUniformLocation(program, 'uTime');
    const vent = world===2 && gl.getUniformLocation(program,'uVent');
    const surges=[1.8,15,23.4,48,65.7,92,104,130.6,169];
    let ventTime=resumeAt;
    function eruption(t,still){
      const age=t%191;
      const i=surges.findLastIndex(at=>age>=at);
      const dt=age-(surges[i]??-22),strength=.55+.45*Math.cos(i*2.3)**2;
      gl.uniform2f(vent,dt,strength);
      if(!still&&dt>=0&&dt<.4&&t-ventTime>dt)
        document.dispatchEvent(new CustomEvent('vent-burst',{detail:strength}));
      ventTime=t;
    }
    const workPass = world === 7 && gl.getUniformLocation(program, 'uWorkPass');
    const haul=workPass&&gl.getUniformLocation(program,'uHaul');
    // X, Z, and landing time. Keep all splash rings clear of the bund.
    const leap = workPass && gl.getUniformLocation(program, 'uLeap');
    const landings = [[9.7,-14.6,2.8],[14.5,-19,8.9],[11.8,-28,16.2],
      [10.6,-17.6,20.4],[16,-25,29.8],[9.3,-15.2,36.1],
      [14.5,-19,55.6],[10.6,-17.6,60.3],[9.7,-14.6,82.1],[16,-25,94.3],
      [11.8,-28,117.2],[9.3,-15.2,126.8],[10.6,-17.6,132.9],[14.5,-19,162.2]];
    let lastPondTime = resumeAt;
    // Position each short impact in the unturned worksite camera frame.
    function pondAngle(x,z,t) {
      const eye=5.6+.52*Math.sin(t*.19);
      return Math.atan2(x-eye,6.2-z)-Math.atan2(3.90-eye,6.2+15);
    }
    function drawLeap(t, still) {
      // Follow the same landing in the shader and the splash listener.
      const clock = t % 181;
      const [x,z,at] = landings.find(point => clock < point[2]+2.5) || landings[landings.length-1];
      const age = clock-at;
      gl.uniform4f(leap, x, z, age, x < 12 ? 1 : -1);
      if (!still && age >= 0 && age < .14 && t-lastPondTime > age) {
        const side = {angle:pondAngle(x,z,t)};
        document.dispatchEvent(new CustomEvent('pond-leap',{detail:side}));
      }
      lastPondTime = t;
    }
    // The first load leaves by the causeway. The truck is beyond even
    // the far clip before returning empty, backing onto the same marks.
    // The second bank has been in view all along; neither pile resets.
    function haulAt(t) {
      const second=t>=99;
      const ramp=(at,len)=>{const v=Math.max(0,Math.min(1,(t-at)/len));return v*v*(3-2*v)};
      const yaw=.58+.90*ramp(44,5);
      const drive=second?(t<173?t-173:Math.max(0,t-225.4)):Math.max(0,t-41.9);
      const park=ramp(49,3)-ramp(169,3)+ramp(227,4);
      const d=Math.abs(drive);
      const travel=(drive<0?1.9:2.8)*(d-1+Math.exp(-d));
      return {second,yaw,drive,travel,park};
    }
    function loaderClock(t) {
      if(t>=99){
        if(t<177)return 0;
        if(t<195)return Math.min(1,(t-177)/10);
        if(t<217)return 1+Math.min(1,(t-195)/8.5);
        return 2+(t-217)/8;
      }
      if (t < 14) return Math.min(1, t / 8);
      if (t < 34) return 1 + Math.min(1, (t - 14) / 9.5);
      if (t < 41.5) return 2 + (t - 34) / 7.5;
      return 3 + t - 41.5;
    }
    let contact = '';
    function soundContact(pass) {
      const f = pass < 3 ? pass % 1 : 0;
      const next = f >= .145 && f < .285 ? 'dig' : f >= .655 && f < .79 ? 'dump' : '';
      if (next === contact) return;
      contact = next;
      // Mirror workPile(WorkYaws.x/y) in the shader.
      const yaw=next==='dig'?haulAt(elapsed).yaw:-.58;
      const angle=pondAngle(.4+3.44*Math.cos(yaw),-10.8-3.44*Math.sin(yaw),elapsed);
      document.dispatchEvent(new CustomEvent('pond-contact', {detail:next?{action:next,angle}:null}));
    }
    // Opposite hotel forecourts: one guest comes out to meet a friend,
    // the second follows, and they head back through separate glass panels.
    // Derive the four steps and the door sensor once, not for every pixel.
    function hotelAt(t,guests,doors) {
      const smooth=x=>{const v=Math.max(0,Math.min(1,x));return v*v*(3-2*v)};
      for(let side=0;side<2;side++){
        const clock=(t+(side?2.6:11))%139;
        const round=clock<28?0:clock<74?1:clock<110?2:3;
        const at=clock-[0,28,74,110][round];
        doors[side]=0;
        for(let i=0;i<2;i++){
          const start=i*[4,6,3,5][round],exit=[15,27,18,13][round]+(1-i)*2.4;
          const u=at-start;
          const advance=smooth(u/2.4),back=smooth((at-exit)/2.4);
          const n=4*(advance-back),base=side*8+4*i;
          guests[base]=back>0?-n:n;
          guests[base+1]=((round*7+side*11+i*4)%17+.5)/17;
          const wave=at-start-((round+side)%2===i?3:5.8);
          guests[base+2]=smooth(wave/.55)*smooth((2.1-wave)/.56)*(.88+.12*Math.sin(7*wave));
          guests[base+3]=smooth((at-exit+.84)/.78);
          const sensor=d=>smooth((d+.12)/.62)*smooth((2.68-d)/.65);
          doors[side]=Math.max(doors[side],sensor(u),sensor(at-exit));
        }
      }
    }
    const traffic = world === 8 ? {
      guests:new Float32Array(16), doors:new Float32Array(2),
      people:gl.getUniformLocation(program,'uHotel[0]'), lobby:gl.getUniformLocation(program,'uLobby'),
      positions: new Float32Array(24), braking: new Float32Array(24),
      cars: gl.getUniformLocation(program, 'uCars[0]'),
      brakes: gl.getUniformLocation(program, 'uBrakes[0]')
    } : null;

    // The scene is a full-screen ray march: MSAA on the WebGL context would
    // only smooth the outer triangle, not the buildings or trees it shades.
    // Resolve contrast edges from a single scene sample per pixel.
    const edgeBuffer = gl.createFramebuffer();
    const edgeTexture = gl.createTexture();
    const edgeProgram = gl.createProgram();
    const edgeVertex = compile(gl.VERTEX_SHADER,
      'attribute vec2 P; varying vec2 uv; void main(){uv=P*.5+.5;gl_Position=vec4(P,0.,1.);}');
    let glow=null;
    if(world===8){
      try { glow=stripGlow(gl,compile,edgeVertex,position); }
      catch { /* Optional lighting; keep the original edge pass. */ }
    }
    const edgeFragment = compile(gl.FRAGMENT_SHADER, `
      precision highp float;
      uniform sampler2D image;
      uniform vec2 pixel;
      uniform float stepSize;
      uniform vec4 bounds;
      vec2 uv;
      ${glow ? `
      uniform sampler2D halo;
      uniform bool enabled;
      vec3 finish(vec3 c){
        if(!enabled)return c;
        vec3 radiance=texture2D(halo,uv).rgb;
        vec3 graded=max(vec3(0.),(c-.093)*1.067+.084);
        // Preserve cloud detail and white paint where broad areas, rather
        // than pin lights, crossed the extraction threshold.
        float exposure=.98-.57*smoothstep(.11,.49,max(radiance.r,max(radiance.g,radiance.b)));
        return graded+(1.-graded)*radiance*exposure;
      }` : 'vec3 finish(vec3 c){return c;}'}
      float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
      void main(){
        // Undo the piecewise-linear spacing before sampling the colour
        // and bloom buffers. In the centre this is an integer translation.
        vec2 p=gl_FragCoord.xy;
        vec2 upper=bounds.zw+bounds.xy*(stepSize-1.);
        vec2 margin=min(p/stepSize,bounds.xy)+max(p-upper,0.)/stepSize;
        uv=(p-(stepSize-1.)*margin)*pixel;
        vec3 center=texture2D(image,uv).rgb;
        float m=luma(center);
        float a=luma(texture2D(image,uv+pixel*vec2(-1., 1.)).rgb);
        float b=luma(texture2D(image,uv+pixel*vec2( 1., 1.)).rgb);
        float c=luma(texture2D(image,uv+pixel*vec2(-1.,-1.)).rgb);
        float d=luma(texture2D(image,uv+pixel*vec2( 1.,-1.)).rgb);
        float lo=min(m,min(min(a,b),min(c,d)));
        float hi=max(m,max(max(a,b),max(c,d)));
        if(hi-lo<max(.025,hi*.12)){gl_FragColor=vec4(finish(center),1.);return;}
        vec2 edge=vec2(c+d-a-b,a+c-b-d);
        // Restrict the filter to the direction of the edge. Broad blur
        // would hide the stairs at the cost of roof tiles and windows.
        float pad=max(.012,(a+b+c+d)*.029);
        vec2 stepUV=clamp(edge/(min(abs(edge.x),abs(edge.y))+pad),-4.,4.)*pixel;
        vec3 inner=.5*(texture2D(image,uv-stepUV/6.).rgb+texture2D(image,uv+stepUV/6.).rgb);
        vec3 outer=.5*inner+.25*(texture2D(image,uv-stepUV*.5).rgb+texture2D(image,uv+stepUV*.5).rgb);
        float value=luma(outer);
        gl_FragColor=vec4(finish(mix(center,value<lo||value>hi?inner:outer,.82)),1.);
      }`);
    gl.attachShader(edgeProgram,edgeVertex);
    gl.attachShader(edgeProgram,edgeFragment);
    gl.bindAttribLocation(edgeProgram,position,'P');
    gl.linkProgram(edgeProgram);
    gl.deleteShader(edgeVertex);
    gl.deleteShader(edgeFragment);
    const edgeLinked=gl.getProgramParameter(edgeProgram,gl.LINK_STATUS);
    const edgePixel=edgeLinked?gl.getUniformLocation(edgeProgram,'pixel'):null;
    const resolveStep=edgeLinked?gl.getUniformLocation(edgeProgram,'stepSize'):null;
    const resolveEdges=edgeLinked?gl.getUniformLocation(edgeProgram,'bounds'):null;
    const edgeUnit=gl.TEXTURE0+2;
    const glowEnabled=edgeLinked&&glow?gl.getUniformLocation(edgeProgram,'enabled'):null;
    let glowReady=false;
    if(edgeLinked){
      gl.useProgram(edgeProgram);
      gl.uniform1i(gl.getUniformLocation(edgeProgram,'image'),2);
      if(glow)gl.uniform1i(gl.getUniformLocation(edgeProgram,'halo'),6);
    }
    // Keep the scene (2) and glow (6) separate from the material maps.
    let edgeReady=false;
    let renderWidth=0,renderHeight=0;
    let region;
    function resize(w,h,level,width,height){
      if(renderWidth!==w||renderHeight!==h){
        canvas.width=w;
        canvas.height=h;
        renderWidth=w;
        renderHeight=h;
      }
      const r=poster.getBoundingClientRect();
      region=traceRegion(w,h,level,{left:r.left,right:r.right,top:r.top+scrollY,height:r.height},width,height);
      if(!edgeLinked||!edgeBuffer||!edgeTexture)return;
      gl.activeTexture(edgeUnit);
      gl.bindTexture(gl.TEXTURE_2D,edgeTexture);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,region.x,region.y,0,gl.RGBA,gl.UNSIGNED_BYTE,null);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER,edgeBuffer);
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,edgeTexture,0);
      edgeReady=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE;
      glowReady=edgeReady&&glow&&glow.resize(region.x,region.y);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);
      gl.bindTexture(gl.TEXTURE_2D,null);
    }

    let request = 0;
    let anchor = null;
    let frame = -1;
    let sampledAt = null;
    let elapsed = resumeAt;
    let lost = false;
    const detailWorld = [3, 4, 5, 6].includes(world);
    const frameInterval = 1000 / 30;
    // Evaluate delivered frame cadence, never force a GPU readback in production.
    const tiers = [960, 1280, 1600, 1920];
    const high = new URLSearchParams(location.search).get('quality') === 'high';
    let tier = 1, compactTier = 0, sampleStart = 0, samples = 0, stable = 0;
    let previousSample = 0, slowest = 0;
    const desktop = () => canvas.clientWidth >= 960 && canvas.clientHeight >= 540;
    function tune(now) {
      if (high) return;
      if (!sampleStart) {
        sampleStart = previousSample = now;
        slowest = 0;
        return;
      }
      slowest = Math.max(slowest, now - previousSample);
      previousSample = now;
      samples++;
      const span = now - sampleStart;
      // Ignore isolated shader compilation and texture upload stalls.
      if (span < 1800 || samples < 4) return;
      const ms = (span - slowest) / (samples - 1);
      stable = ms < 36 ? stable + 1 : 0;
      // Only trade detail below the normal floor for sustained missed frames.
      // Keep separate levels so rotating a phone never changes desktop quality.
      const wide = desktop();
      let level = wide ? tier : compactTier;
      if (ms > 180) level = -2;
      else if (ms > 54 && level > -2) level--;
      else if (ms > 45 && level > 0) level--;
      else if (stable >= 3 && level < (wide ? tiers.length - 1 : 0)) {
        level++;
        stable = 0;
      }
      if (wide) tier = level;
      else compactTier = level;
      sampleStart = now;
      slowest = samples = 0;
    }
    const active = () => !lost && !document.hidden && !motion.matches && !body.classList.contains('arcade-still');

    // Measure passes on the same clock as the rendered road, never a wall timer.
    let lastPass = -10;
    const passed=new Map();
    // Leave empty slots between groups. Same signed street-lot index
    // as taipeiVehicle() in the shader, including negative bus indices.
    function taipeiVehicle(index,bus){
      const mod=(n,p)=>(n%p+p)%p;
      return bus?mod(3*index+1,11)<7:mod(7*index+3,19)<12;
    }
    function roadSound(t,still){
      if(still)return;
      function pass(id,z,dx,dz,speed,duration,hz){
        // Trigger once as the car enters the approach band. The speed is
        // signed: a Taipei taxi heads away while the bus heads towards us.
        const distance=(dz-z)/speed;
        if(distance<duration*.36-.16||distance>duration*.36||t-(passed.get(id)??-10)<duration)return;
        if(world===8&&t-lastPass<2.4)return;
        passed.set(id,t);lastPass=t;
        const path={angleAt:dt=>{
          const at=t+dt;
          const eyeX=world===8?1.5+.44*Math.sin(at*.22):2.2;
          const eyeZ=world===8?12:12+1.35*Math.sin(at*.19);
          const heading=world===8?Math.atan2(-1-eyeX,eyeZ+35):Math.atan2(-3,51);
          return Math.atan2(dx-eyeX,eyeZ-z-speed*dt)-heading;
        }};
        document.dispatchEvent(new CustomEvent('strip-pass',{detail:{path,duration,hz}}));
      }
      if(world===3){
        const eye=12+1.35*Math.sin(t*.19);
        const near=(z,period,bus)=>{
          const index=Math.floor((eye-z)/period+.5);
          if(taipeiVehicle(index,bus))
            pass(bus?'bus':'taxi',z+period*index,bus?-1.46:1.43,eye,bus?2.5:-4.1,bus?3.6:2.2,bus?86:154);
        };
        near(2.5*t-13,32,true);
        near(-4.1*t-13,16,false);
      }else if(traffic){
        for(let i=0;i<24;i+=2){
          // The inbound lanes have finished accelerating before reaching us.
          const lane=i%4,wave=Math.floor(i/8);
          const duration=50-.16*((wave+lane)%3)-stripReaction[lane]-.09*wave-(6.6+.24*lane)/2;
          pass(i,traffic.positions[i],lane?-3.71:-1.31,12,136/(i%8<4?duration:54),3.2,88+i*1.4);
        }
      }
    }
    let preview=false;
    function draw() {
      if (lost) return;
      if (document.hidden) {region=null;return;}
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      // A portrait height cap alone shrinks a phone's entire scene below its CSS width.
      const portrait = height > width;
      const still = !active();
      // A paused scene still responds to a drag or long press. Keep the
      // simulation and audio frozen; pay for the full still once on release.
      preview=still&&!high&&Boolean(turningButton||(drag&&dragged));
      const full=still&&!preview;
      const maxWidth = full ? 1120 : detailWorld ? 960 : 800;
      const maxHeight = portrait ? (full ? 1100 : 900) : full ? 660 : detailWorld ? 580 : 480;
      const limit = full ? 2560 : high ? 1920 : tiers[Math.max(0,tier)];
      const current = desktop() ? tier : compactTier;
      const level = full || high ? 0 : preview ? Math.min(-1,current) : current;
      const density = level === -2 ? .55 : level === -1 ? .78 : 1;
      const scale = density * (desktop()
        ? Math.min(window.devicePixelRatio || 1, limit / width, limit * .625 / height)
        : Math.min(1, maxWidth / width, maxHeight / height));
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      if(!region||renderWidth!==w||renderHeight!==h)resize(w,h,level,width,height);
      gl.useProgram(program);
      gl.bindFramebuffer(gl.FRAMEBUFFER,edgeReady?edgeBuffer:null);
      gl.viewport(0,0,edgeReady?region.x:w,edgeReady?region.y:h);
      gl.uniform1f(traceStep,edgeReady?region.stride:1);
      gl.uniform4fv(traceEdges,region.edges);
      // Trace a smaller field of view at the same framebuffer resolution.
      // The point inside the poster stays fixed even on an off-centre layout.
      let fx=0,fy=0;
      if (zoom!==1) {
        const r=poster.getBoundingClientRect();
        fx=Math.min(1,Math.max(0,(r.left+r.width*.5)/width));
        fy=1-Math.min(1,Math.max(0,(r.top+scrollY+r.height*.46)/height));
      }
      gl.uniform3f(lens,fx*w*(zoom-1),fy*h*(zoom-1),zoom);
      gl.uniform2f(size, w*zoom, h*zoom);
      gl.uniform1f(view, bearing());
      gl.uniform1f(pitch, tilt);
      gl.uniform1f(time, elapsed);
      if(vent)eruption(elapsed,still);
      const pass = workPass && loaderClock(elapsed);
      if (workPass) {
        const {second,yaw,travel,park}=haulAt(elapsed);
        gl.uniform4f(haul,+second,travel,yaw,park);
        gl.uniform1f(workPass, pass);
        drawLeap(elapsed, still);
      }
      if (traffic) {
        stripTraffic(elapsed, traffic.positions, traffic.braking);
        hotelAt(elapsed,traffic.guests,traffic.doors);
        gl.uniform4fv(traffic.people,traffic.guests);
        gl.uniform2fv(traffic.lobby,traffic.doors);
        gl.uniform4fv(traffic.cars, traffic.positions);
        gl.uniform4fv(traffic.brakes, traffic.braking);
      }
      if(world===3||traffic)roadSound(elapsed,still);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if(edgeReady){
        if(glowReady)glow.render(edgeTexture,region.x,region.y);
        gl.viewport(0,0,w,h);
        gl.bindFramebuffer(gl.FRAMEBUFFER,null);
        gl.useProgram(edgeProgram);
        gl.activeTexture(edgeUnit);
        gl.bindTexture(gl.TEXTURE_2D,edgeTexture);
        if(glow)gl.uniform1i(glowEnabled,glowReady?1:0);
        gl.uniform1f(resolveStep,region.stride);
        gl.uniform4fv(resolveEdges,region.edges);
        gl.uniform2f(edgePixel,1/region.x,1/region.y);
        gl.drawArrays(gl.TRIANGLES,0,3);
        gl.bindTexture(gl.TEXTURE_2D,null);
        if(glowReady){
          gl.activeTexture(gl.TEXTURE6);
          gl.bindTexture(gl.TEXTURE_2D,null);
        }
      }
      if (workPass) soundContact(still ? 0 : pass);
      body.classList.add('world-rendered');
    }
    // Only load maps used by this world. Procedural materials are the fallback
    // both during loading and when an image request fails.
    const textures = {
      0: [[0, 'Terrain', 'coast_sand_01.webp']],
      1: [[0, 'Earth', 'earth.webp', 'earth.jpg'], [1, 'Moon', 'moon.webp', 'moon.jpg']],
      2: [[0, 'Terrain', 'rock_boulder_dry.webp', 'rock_boulder_dry.jpg']],
      3: [[0, 'Terrain', 'asphalt_02.webp']],
      4: [[0, 'Terrain', 'roof_tiles_14.webp']],
      5: [[0, 'Terrain', 'forest_floor.webp'], [1, 'Bark', 'bark_brown_02.webp']],
      6: [[0, 'Terrain', 'aerial_grass_rock.webp', 'aerial_grass_rock.jpg']],
      8: [[3, 'Terrain', 'asphalt_02.webp'], [4, 'Earth', 'earth.webp', 'earth.jpg']]
    }[world] || [];
    gl.useProgram(program);
    if (world===2 || world===4 || world===6) uploadRelief(gl, program);
    if (world === 8) {
      stripSigns(gl, program);
      stripSkyline(gl, program);
      stripPalm(gl, program);
    }
    if (textures.length) {
      for (const [unit, key, file, fallback] of textures) {
        const texture = gl.createTexture();
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.uniform1i(gl.getUniformLocation(program, 'u' + key), unit);
        const ready = gl.getUniformLocation(program, 'u' + key + 'Ready');
        const image = new Image();
        image.onload = () => {
          if (lost) return;
          gl.activeTexture(gl.TEXTURE0 + unit);
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
          gl.generateMipmap(gl.TEXTURE_2D);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
          gl.useProgram(program);
          gl.uniform1i(ready, 1);
          canvas.dataset[key.toLowerCase() + 'Texture'] = 'ready';
          if (key === 'Earth' || key === 'Moon') {
            const credit = document.querySelector('#world-attribution');
            if (world === 8) credit.textContent = '球幕地球貼圖：Solar System Scope';
            credit.hidden = false;
          }
          if(!active())draw();
        };
        if (fallback) {
          image.onerror = () => {
            image.onerror = null;
            if (!lost) image.src = new URL('assets/lobby-world/' + fallback, scriptURL).href;
          };
        }
        image.src = new URL('assets/lobby-world/' + file, scriptURL).href;
      }
    }
    function tick(now) {
      request = 0;
      if (!active()) return;
      // Anchor to refresh timestamps, not to the previous draw. At 60 Hz this
      // avoids turning a nominal 40 ms delay into three refreshes (20 fps).
      if (anchor === null) anchor = now - elapsed * 1000;
      const next = Math.floor((now - anchor + 1) / frameInterval);
      if (next > frame) {
        tune(now);
        // A 12–20 Hz display should not play traffic in slow motion.
        // Bound long stalls below the shortest sound contact window (140ms).
        elapsed += sampledAt === null ? 0 : Math.min(now - sampledAt, 120) / 1000;
        sampledAt = now;
        frame = next;
        draw();
      }
      request = requestAnimationFrame(tick);
    }
    function sync() {
      cancelAnimationFrame(request);
      request = 0;
      anchor = null;
      frame = -1;
      sampledAt = null;
      sampleStart = samples = stable = 0;
      if (!active()) {
        soundContact(0);
        if(vent)document.dispatchEvent(new Event('vent-rest'));
        if (workPass) document.dispatchEvent(new Event('pond-rest'));
        if (world===3||traffic) document.dispatchEvent(new Event('strip-rest'));
      }
      if (active()) {
        // A frozen frame is already on screen. Resume one animation step
        // ahead instead of paying for that exact frame twice on a slow GPU.
        if (body.classList.contains('world-rendered')) elapsed += frameInterval / 1000;
        request = requestAnimationFrame(tick);
      } else draw();
    }
    const listeners = new AbortController();
    const options = {signal:listeners.signal};
    const syncMotion = () => {
      if (lost) return;
      if (Boolean(request) !== active()) sync();
      else if (!request && !document.hidden && !region) draw();
    };
    const observer = new MutationObserver(syncMotion);
    observer.observe(body,{attributes:true,attributeFilter:['class']});
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      lost = true;
      soundContact(0);
      cancelAnimationFrame(request);
      observer.disconnect();
      listeners.abort();
      body.classList.remove('world-rendered');
      for (const [,key] of textures) delete canvas.dataset[key.toLowerCase() + 'Texture'];
      canvas.addEventListener('webglcontextrestored', () => {
        try { initialize(source, elapsed); }
        catch (error) { console.warn('Lobby world:', error.message); }
      }, {once:true});
    },options);
    motion.addEventListener?.('change',syncMotion,options);
    document.addEventListener('visibilitychange',syncMotion,options);
    document.addEventListener('lobby-view',()=>{ if (!active()) draw(); },options);
    document.addEventListener('lobby-settle',()=>{if(preview&&!active())draw()},options);
    window.addEventListener('resize',()=>{region=null;if(!active())draw();},options);
    window.addEventListener('pagehide', () => {cancelAnimationFrame(request);request=0;},options);
    window.addEventListener('pageshow',syncMotion,options);
    // sync draws the still frame itself; playing scenes start on the next refresh.
    sync();
  }

  if (paper) {
    document.addEventListener('paper-fold',()=>move('Home'));
    import('./lobby-paper.js?v=18')
      .then(({startPaper}) => startPaper(canvas,motion,poster,row,()=>[bearing(),tilt,zoom]))
      .catch(error => console.warn('Paper valley:',error.message));
    return;
  }
  if (world >= 14) {
    Promise.all(lobbyLaunch.modules.map(url => import(url)))
      .then(([{startStage}, scene]) => {
        spherical=true;
        controls.children[5].disabled=false;
        startStage(canvas, motion, poster, ()=>[bearing(),tilt,zoom], scene);
      }).catch(error=>console.warn('Lobby stage:',error.message))
      .finally(()=>delete document.documentElement.dataset.stagePending);
    return;
  }
  if (world === 13) {
    Promise.all([import('./lobby-coast.js?v=16'), import('./lobby-taiwan.js?v=41')])
    .then(async ([{startCoast},{marketSphere}])=>{
      const art = await lobbyLaunch.coast;
      spherical=startCoast(canvas,motion,()=>[bearing(),tilt,zoom],marketSphere,art);
      controls.children[5].disabled=!spherical;
    }).catch(error=>console.warn('Coast:',error.message))
      .finally(()=>delete document.documentElement.dataset.coastPending);
    return;
  }
  if (world === 12) {
    import('./lobby-hackathon.js?v=23').then(({startHackathon})=>{
      spherical=startHackathon(canvas,motion,()=>[bearing(),tilt,zoom]);
      controls.children[5].disabled=!spherical;
    }).catch(error=>console.warn('Hackathon:',error.message));
    return;
  }
  if (world >= 10) {
    Promise.all([import('./lobby-taiwan.js?v=41'),flat?import('./lobby-ring.js?v=29'):null])
      .then(([{startTaiwan},ring]) => startTaiwan(canvas, motion, world === 11,()=>[bearing(),tilt,zoom],()=>{spherical=true;controls.children[5].disabled=false;label.textContent="基隆夜市 · 360°";},ring))
      .catch(error => console.warn('Taiwan scene:', error.message));
    return;
  }
  if (world === 9) {
    Promise.all([import('./lobby-savanna-fauna.js?v=10'), import('./lobby-savanna.js?v=15'),import('./lobby-ring.js?v=29')])
      .then(([, ,ring]) => window.startSavanna(canvas,motion,()=>[bearing(),tilt,zoom],ring))
      .catch(error => console.warn('Savanna:', error.message));
    return;
  }

  fetch(new URL('lobby-world.frag?v=146', scriptURL))
    .then(response => {
      if (!response.ok) throw Error('3D scene unavailable');
      return response.text();
    })
    .then(initialize)
    .catch(error => console.warn('Lobby world:', error.message));
})();

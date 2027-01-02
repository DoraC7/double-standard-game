(() => {
  'use strict';
  const button = document.querySelector('#world-sound');
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!button || !Audio) return;
  const preferenceKey = 'dora-lobby-ambient-muted';
  let muted = false;
  try { muted = sessionStorage.getItem(preferenceKey) === '1'; } catch {}
  let sprintCue, paperFold, courtHit, ctx, master, timer, releaseTraffic, pondListener, releaseSteps, enabled = false, interacted = false;
  function setMuted(value) {
    muted = value;
    try { sessionStorage.setItem(preferenceKey, value ? '1' : '0'); } catch {}
  }
  const sceneCanvas=document.querySelector('#lobby-world');
  let releaseScene;
  function build() {
    const world=Number(document.body.dataset.world);
    master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(world===14?.21:.29, ctx.currentTime + .38);
    master.connect(ctx.destination);
    const random = (min, max) => min + Math.random() * (max - min);

    // One filtered early reflection per room, never a delay per voice.
    // The dry transients stay distinct and there is no feedback loop.
    const room = new Map([[1,.021],[10,.064],[11,.039],[12,.028],[14,.017],
      [15,.051],[16,.032],[17,.087],[18,.019],[19,.073]]).get(world);
    const foreground=ctx.createGain();
    foreground.connect(master);
    if(room){
      const delay=ctx.createDelay(.1),wall=ctx.createBiquadFilter(),wet=ctx.createGain();
      delay.delayTime.value=room;
      wall.frequency.value=room>.04?1800:3500;
      wet.gain.value=room>.04?.105:.155;
      foreground.connect(delay).connect(wall).connect(wet).connect(master);
    }

    // Anchor short, stationary sounds to the panorama. Moving engines
    // keep their own pass-by envelope. Only live emitters follow a turn.
    const emitters=new Map();
    const bearing=()=>sceneCanvas?.viewRadians||0;
    function position(node,{azimuth,level},initial){
      const angle=azimuth-bearing();
      // Keep some signal in both ears. A source directly behind the
      // viewer should not sound as close as one directly in front.
      const pan=.88*Math.sin(angle), gain=.73+.27*Math.cos(angle);
      if(initial){node.pan.value=pan;level.gain.value=gain}
      else{
        node.pan.setTargetAtTime(pan,ctx.currentTime,.032);
        level.gain.setTargetAtTime(gain,ctx.currentTime,.055);
      }
    }
    // Recompute only the remaining pass when the listener turns.
    const vehicles=new Map();
    function steer(node,{side,at,duration}){
      const now=ctx.currentTime, end=at+duration;
      if(now>=end)return;
      const start=Math.max(at,now);
      const pan=node.pan;
      const path=typeof side==='number'
        ? dt=>Math.asin(side)*(1-2*dt/duration)
        : side.angleAt;
      const value=t=>Math.sin(path(t-at)-bearing());
      pan.cancelScheduledValues(now);
      pan.setValueAtTime(value(start),start);
      for(let i=1;i<=6;i++){
        const t=start+(end-start)*i/6;
        pan.linearRampToValueAtTime(value(t),t);
      }
    }
    function orient(){
      for(const [node,path] of vehicles)steer(node,path);
      for(const [node,info] of emitters)position(node,info,false);
    }
    function place(node,side,source){
      const azimuth=typeof side==="object"?side.angle:Math.asin(side);
      const info={azimuth,level:ctx.createGain()};
      position(node,info,true);
      emitters.set(node,info);
      source.addEventListener('ended',()=>emitters.delete(node),{once:true});
      node.connect(info.level);
      return info.level;
    }
    document.addEventListener('lobby-view',orient);
    document.addEventListener('market-camera',orient);
    releaseScene=()=>{
      document.removeEventListener('lobby-view',orient);
      document.removeEventListener('market-camera',orient);
      emitters.clear();vehicles.clear();
    };

    // Share one noise buffer across resonators.
    let noiseBuffer;
    function band(hz, q) {
      if (!noiseBuffer) {
        noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
        const data = noiseBuffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = noiseBuffer;
      noise.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = hz;
      filter.Q.value = q;
      noise.connect(filter);
      return { filter, noise };
    }

    function wave(hz, type = 'sine') {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = hz;
      return osc;
    }

    function modulate(param, rate, amount, until) {
      const lfo = wave(rate);
      const depth = ctx.createGain();
      depth.gain.value = amount;
      lfo.connect(depth).connect(param);
      lfo.start();
      if (until) lfo.stop(until);
    }

    function layer(source, level, rate, depth = .45) {
      const gain = ctx.createGain();
      // Reserve headroom for foreground details, especially on phone speakers.
      level *= .32;
      gain.gain.value = level;
      (source.filter || source).connect(gain).connect(master);
      modulate(gain.gain, rate, level * depth);
      if(source.noise)source.noise.start(0,random(0,3));
      else source.start();
    }

    // Schedule entire phrases on the audio clock; all transient sources stop.
    function event(source, at, duration, peak, attack, endHz, pan = 0, passing = false) {
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, ctx.currentTime);
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(peak, at + attack);
      gain.gain.exponentialRampToValueAtTime(peak * .01, at + duration);
      gain.gain.linearRampToValueAtTime(0, at + duration + .01);
      const output = source.filter || source;
      output.frequency.setValueAtTime(output.frequency.value, at);
      output.frequency.exponentialRampToValueAtTime(endHz, at + duration);
      output.connect(gain);
      if (pan && ctx.createStereoPanner) {
        const position = ctx.createStereoPanner();
        if(passing){
          const path={side:pan,at,duration};
          vehicles.set(position,path);
          steer(position,path);
          (source.noise||source).addEventListener('ended',()=>vehicles.delete(position),{once:true});
        }
        gain.connect(position);
        const out=passing?position:place(position,pan,source.noise||source);
        out.connect(foreground);
      } else gain.connect(foreground);
      const generator = source.noise || source;
      generator.start(at, source.noise ? random(0, 3) : 0);
      generator.stop(at + duration + .02);
      return generator;
    }

    function repeat(min, max, phrase) {
      function next() {
        if (!enabled || document.hidden) return;
        phrase(ctx.currentTime + .08);
        timer = setTimeout(next, random(min, max) * 1000);
      }
      timer = setTimeout(next, random(.6, min) * 1000);
    }

    // A second, quieter voice at a distance; vary the gaps independently.
    function birds(t, pitch, side) {
      for (const [delay, ratio, length] of [[0,1,.22],[.24,1.25,.31],[random(.84,1.4),.77,.43]]) {
        const note = wave(pitch * ratio);
        modulate(note.frequency, 21, pitch * .035, t + delay + length);
        event(note, t + delay, length, delay > .6 ? .021 : .042, .038,
          pitch * ratio * (delay ? .72 : 1.46), delay > .6 ? -side : side);
      }
    }

    // Two independent, slow-moving textures. Low air/room pressure and
    // a lighter directional detail; no downloaded loops or per-frame DSP.
    function atmosphere(low,detail,level,rate,angle,focus=1.6){
      for(const upper of [false,true]){
        const hz=upper?detail:low;
        const {noise,filter}=band(hz,upper?focus:.88);
        const g=ctx.createGain();
        // Equalise filter bandwidth so high bands don't bury the action.
        const base=level*Math.sqrt(480*filter.Q.value/hz)*(upper?.56:1);
        g.gain.value=base;
        const pace=rate*random(.75,1.25)*(upper?1.54:1);
        modulate(g.gain,pace,base*.38);
        modulate(filter.frequency,pace*.41,hz*(upper?.22:.12));
        noise.playbackRate.value=random(.83,1.18);
        filter.connect(g);
        if(ctx.createStereoPanner){
          const pan=ctx.createStereoPanner();
          g.connect(pan);
          place(pan,{angle:angle+(upper?0:2.24)},noise).connect(master);
        }else g.connect(master);
        noise.start(0,random(0,3));
      }
    }

    function ocean() {
      atmosphere(225,950,.048,.073,-1.3); // deep current and suspended bubbles
      layer(band(135, .65), .72, .13);
      layer(band(490, 2), .25, .27);
      let nextSong = 0;
      repeat(3, 9, t => {
        if (t >= nextSong) {
          nextSong = t + random(12, 21);
          const f = random(235, 285);
          for (const k of [1, 2.02]) {
            const voice = wave(f*k);
            modulate(voice.frequency, 3, 4*k, t+3.6);
            event(voice, t, 3.5, .093/(k*k), .84, f*.58*k, -.48);
            voice.frequency.exponentialRampToValueAtTime(f*1.43*k, t+.92);
          }
        }
        event(band(260, 2), t, 1.6, .23, .34, 640);
        for (let i = 0, count = Math.floor(random(2,9)); i < count; i++) {
          const f = random(240, 480) + i * 65;
          event(wave(f), t + i * .14 + random(0, .09), .145, random(.023, .064), .008, f * 1.7);
        }
      });
    }

    function space() {
      atmosphere(145,720,.055,.059,2.6,3); // cabin circulation
      // Interior of the orbital observatory: slowly beating machinery and glass.
      layer(wave(82.4), .038, .074);
      layer(wave(82.7), .023, .11);
      layer(wave(123.47), .027, .051, .8);
      repeat(12, 34, t => {
        // A navigation pulse and its fading return inside the cabin.
        const ping = random(680, 890);
        for (let i=0,n=Math.floor(random(1,4)); i<n; i++)
          event(wave(ping), t+i*.42, .55, .052/(1+i*2), .015, ping*.99, i%2 ? -.55 : .55);
        if(Math.random()<.6)return;
        const root = Math.random() < .5 ? 164.81 : 220;
        [1, 1.5, 2.01, 2.5].forEach((ratio, i) =>
          event(wave(root * ratio), t + i * .48, 6, .033 / (1 + i * .45), 1.8, root * ratio * 1.008, .6));
      });
    }

    function volcano() {
      atmosphere(196,2450,.062,.31,.65); // vent hiss above the rumble
      layer(band(88, .76), 1.1, .21, .65);
      layer(band(330, 1), .25, .39);
      const fragments=new Set();
      function hush(){for(const node of fragments)node.stop();fragments.clear()}
      function erupt({detail:strength}){
        const t=ctx.currentTime;
        function burst(src,dt,duration,gain,attack,hz){
          const node=event(src,t+dt,duration,gain*strength,attack,hz,{angle:0});
          fragments.add(node);
          node.addEventListener('ended',()=>fragments.delete(node),{once:true});
        }
        burst(band(180,.65),0,1.7,.64,.18,58);
        burst(wave(124,'triangle'),.04,.8,.072,.052,39);
        const rock=random(245,410);
        for(const [i,delay] of [.48,.79,.98,1.09].entries()){
          burst(wave(rock+i*22,'triangle'),delay,.16,.09/(1+i),.004,rock*.42);
          burst(band(random(950,2900),1),delay,.13,.14,.004,450);
        }
      }
      document.addEventListener('vent-burst',erupt);
      document.addEventListener('vent-rest',hush);
      const release=releaseScene;
      releaseScene=()=>{
        hush();release();
        document.removeEventListener('vent-burst',erupt);
        document.removeEventListener('vent-rest',hush);
      };
    }

    // Harmonics fall together as a vehicle passes, without a broadband wash.
    function motor(t, hz, side, duration) {
      return [1, 2, 3, 5].map((k,i) => {
        const engine = wave(hz*k, i ? 'sine' : 'triangle');
        const node = event(engine,t,duration,[.091,.056,.032,.011][i],duration*.36,hz*k*.68,side,true);
        engine.frequency.exponentialRampToValueAtTime(hz*k*1.14,t+duration*.38);
        engine.frequency.exponentialRampToValueAtTime(hz*k*.79,t+duration*.57);
        return node;
      });
    }

    function taipei() {
      atmosphere(215,1060,.125,.14,-.73); // traffic and tyres on asphalt
      roadTraffic();
    }

    function roadTraffic(){
      const cars=new Set();
      function rest(){
        for(const node of cars)node.stop();
        cars.clear();
      }
      function pass({detail:{path,hz,duration}}){
        if(document.hidden||ctx.state!=='running')return;
        for(const node of motor(ctx.currentTime,hz*random(.9,1.12),path,duration)){
          cars.add(node);
          node.addEventListener('ended',()=>cars.delete(node),{once:true});
        }
      }
      document.addEventListener('strip-pass',pass);
      document.addEventListener('strip-rest',rest);
      releaseTraffic=()=>{
        rest();
        document.removeEventListener('strip-pass',pass);
        document.removeEventListener('strip-rest',rest);
      };
    }

    function countryside() {
      atmosphere(330,1790,.06,.13,.92); // reeds along the canal
      const actions=new Set();
      function contact(...args){
        const node=event(...args);
        actions.add(node);
        node.addEventListener('ended',()=>actions.delete(node),{once:true});
      }
      function hush(){for(const node of actions)node.stop();actions.clear()}
      function land({detail}){
        if(document.hidden||ctx.state!=='running')return;
        const at=ctx.currentTime;
        if(detail==='post'){
          contact(band(1830,1.3),at,.16,.092,.017,710,{angle:.065});
          contact(band(530,2),at+.07,.09,.078,.004,230,{angle:.065});
        }else{
          const wood=detail>=3&&detail<=10;
          contact(band(wood?640:1190,wood?2:.8),at,.09,wood?.105:.071,.004,wood?270:480,{angle:0});
        }
      }
      document.addEventListener('paper-contact',land);
      document.addEventListener('paper-rest',hush);
      const release=releaseScene;
      releaseScene=()=>{
        hush();release();
        document.removeEventListener('paper-contact',land);
        document.removeEventListener('paper-rest',hush);
      };
      paperFold=()=>{
        const at=ctx.currentTime;
        contact(band(1450,.9),at,.32,.12,.08,560);
        contact(band(2400,1.4),at+.24,.18,.08,.03,820);
      };
      document.addEventListener('paper-fold',paperFold);
      layer(band(650, .8), .21, .19);
      const cicadas = band(3360, 14);
      modulate(cicadas.filter.frequency, 4, 85);
      layer(cicadas, .21, .34, .93);
      repeat(3.2, 6, t => {
        if (Math.random() < .55) return birds(t, random(1420,1910), .57);
        const f = random(1260, 1610);
        [0, .21, .62].forEach((offset, i) =>
          event(wave(f), t + offset, i === 2 ? .38 : .18, .024, .05, f * (i === 2 ? .66 : 1.48)));
        event(band(345, .75), t + .8, 3, .17, 1.35, 180, -.5);
      });
    }

    function amazon() {
      atmosphere(340,3220,.064,.18,2.5,5); // insects above the undergrowth
      layer(band(1520, .72), .16, .25);
      layer(band(430, 1.1), .29, .11);
      repeat(2.6, 8.7, t => {
        if (Math.random() < .4) {
          for (let i=0; i<5; i++) {
            const drop = random(440,1100);
            event(wave(drop),t+random(0,1.3),.14,.046,.006,drop*1.85,.5);
          }
          return;
        }
        const frog = random(390, 550);
        for (let i = 0,n = Math.floor(random(2,6)); i < n; i++)
          event(wave(frog, 'triangle'), t + i * .107, .12, .048, .028, frog * .62, -.38);
        if(Math.random()<.63)return;
        const call = wave(random(820, 1020));
        modulate(call.frequency, 16, 68, t + 1.55);
        event(call, t + .71, .79, .034, .16, 1680, .62);
        event(band(2800, 3), t + random(1, 1.9), .27, .22, .009, 900);
      });
    }

    function alpine() {
      atmosphere(380,1410,.12,.107,-1.7); // wind across the ridge
      repeat(5.8, 15, t => {
        if (Math.random()<.4) return birds(t, random(880,1150), -.7);
        const bell = random(510, 640);
        for (const delay of Math.random()<.5?[0]:[0, random(.35, .92)])
          [1, 1.47, 2.73].forEach((ratio, i) =>
            event(wave(bell * ratio), t + delay, 1.7 / (i + 1), .054 / (1 + i), .009, bell * ratio));
      });
    }

    function worksite() {
      atmosphere(315,3360,.068,.23,-1.2,10); // reeds and crickets
      // Isolated plops and reeds; no surf-like continuous water.
      const dropsInFlight=new Set();
      function drop(...args){
        const node=event(...args);
        dropsInFlight.add(node);
        node.addEventListener('ended',()=>dropsInFlight.delete(node),{once:true});
      }
      function settle(){
        for(const node of dropsInFlight)node.stop();
        dropsInFlight.clear();
      }
      const splash = ({detail:side}) => {
        if (document.hidden || ctx.state !== 'running') return;
        const t = ctx.currentTime;
        drop(wave(365), t, .21, .13, .006, 760, side);
        drop(band(1450, .8), t+.018, .24, .19, .012, 380, side);
        for (const delay of [.13,.26])
          drop(wave(random(560,850)), t+delay, .1, .04, .004, 1150, side);
      };
      document.addEventListener('pond-leap',splash);
      document.addEventListener('pond-rest',settle);
      const release = releaseScene;
      releaseScene = () => {
        settle();
        release();
        document.removeEventListener('pond-leap',splash);
        document.removeEventListener('pond-rest',settle);
      };
      let nextCall = 0;
      repeat(2.1, 6.8, t => {
        const shore = random(.18, .53);
        const drops = Math.floor(random(2, 8));
        for (let i = 0; i < drops; i++) {
          const hz = random(440, 1220);
          const at = t + random(.08, 1.25);
          event(band(hz, 3), at, .16, random(.04, .12), .014, hz * 1.4, shore);
          event(wave(hz), at, random(.035, .09), random(.026, .047), .004, hz * 1.35, shore);
        }
        if (Math.random() < .48) {
          const croak = random(290,385);
          for (const offset of [0,.12,.24])
            event(wave(croak, 'triangle'),t+.7+offset,.13,.047,.027,croak*.67,-.5);
        }
        if (t < nextCall) return;
        nextCall = t + random(6, 17);
        const bird = Math.random() < .62;
        const pitch = bird ? random(1750, 2650) : random(3900, 4750);
        const side = random(-.65, .65);
        const notes = Math.floor(bird ? random(2, 5) : random(4, 10));
        let at = t + random(.6, 2);
        for (let i = 0; i < notes; i++) {
          if (bird) {
            event(wave(pitch * random(.86, 1.16)), at, random(.11, .24), random(.005, .012), .03, pitch * random(.7, 1.4), side);
          } else {
            event(band(pitch, 24), at, .065, .048, .009, pitch * 1.04, side);
          }
          at += bird ? random(.16, .37) : random(.07, .105);
        }
      });

      // No machinery timer. Cut even queued grains on pause or contact exit.
      let grains = [];
      pondListener = ({detail}) => {
        for (const grain of grains) grain.stop();
        grains = [];
        if (!detail || document.hidden || ctx.state !== 'running') return;
        const dig = detail.action === 'dig';
        const t = ctx.currentTime;
        const count = Math.floor(random(3, 7));
        grains.push(event(band(random(190, 330), 1), t, .79, .26, dig ? .24 : .07, 120, detail));
        for (let i = 0; i < count; i++) {
          const delay = random(.02, .62);
          grains.push(event(band(random(280, 860), 1.4), t + delay, random(.1, .26),
            random(.05, .16), dig ? .05 : .012, random(120, 270), detail));
        }
      };
      document.addEventListener('pond-contact', pondListener);
    }

    function vegas() {
      atmosphere(182,720,.127,.135,1.08); // distant boulevard
      roadTraffic();
      repeat(6, 17, t => {
        t+=random(.3,1.6);
        if (Math.random() < .78) {
          // Metallic tokens at the entrance, with inharmonic overtones.
          for (const delay of [0,random(.09,.19),.37,.44].slice(0,Math.floor(random(1,5)))) {
            const ring = random(900,1340);
            for (const ratio of [1,2.38])
              event(wave(ring*ratio),t+delay,.38,.041/ratio,.004,ring*ratio*.996,.4);
          }
          return;
        }
        const root = Math.random() < .5 ? 110 : 146.83;
        [0, .5, 1.25, 2].forEach((delay, i) => {
          event(wave(i === 2 ? root * 1.5 : root), t + delay, .54, .058, .025, root * .94);
          event(wave(root * 2), t + delay + .24, .16, .031, .012, root * 1.5);
        });
        [4, 5, 6, 9].forEach((ratio, i) =>
          event(wave(root * ratio, 'triangle'), t + .76 + i * .12, .73, .021, .012, root * ratio));
      });
    }

    function savanna() {
      atmosphere(310,1750,.074,.115,1.52); // grass and waterhole
      layer(band(810, .94), .22, .168);
      layer(band(3700, 19), .14, 6.1, .74);
      const steps = new Set();
      function rest() {
        for(const node of steps)node.stop();
        steps.clear();
      }
      function step({detail}) {
        if (document.hidden || ctx.state !== 'running') return;
        const t=ctx.currentTime, heavy=detail.species==='elephant';
        for(const node of [
          event(wave(heavy?130:173,'triangle'),t,.19,heavy?.089:.06,.012,heavy?48:74,detail),
          event(band(heavy?640:1080,1),t,.18,.119,.013,300,detail),
          event(band(2140,1.4),t+.035,.15,.038,.025,930,detail)
        ]){
          steps.add(node);node.addEventListener('ended',()=>steps.delete(node),{once:true});
        }
      }
      document.addEventListener('savanna-step', step);
      document.addEventListener('savanna-rest', rest);
      releaseSteps = () => {
        rest();
        document.removeEventListener('savanna-step', step);
        document.removeEventListener('savanna-rest', rest);
      };
      let lastHerd = -30;
      repeat(5, 10, t => {
        if (t-lastHerd<18||Math.random()<.48) return birds(t, random(720,980), .62);
        lastHerd=t;
        const base = random(170,210);
        for (const k of [1,2,3]) {
          const voice = wave(base*k, 'triangle');
          modulate(voice.frequency, 10, 8*k, t+2.2);
          event(voice,t,2.1,.076/k,.42,base*.69*k,-.25);
          voice.frequency.exponentialRampToValueAtTime(base*1.52*k,t+.52);
        }
      });
    }

    function school() {
      atmosphere(470,1260,.087,.18,2.98); // activity under the stands
      const soles=new Set();
      function impact(...args){
        const node=event(...args);
        soles.add(node);
        node.addEventListener('ended',()=>soles.delete(node),{once:true});
      }
      function rest(){
        for(const node of soles)node.stop();
        soles.clear();
      }
      courtHit = ({type,detail}) => {
        if (document.hidden || ctx.state!=='running') return;
        const t=ctx.currentTime;
        if(type==='court-rim'){
          impact(wave(492),t,.22,.053,.003,434,detail);
          impact(band(2400,1.6),t,.07,.085,.003,930,detail);
        }else if(type==='court-bounce'){
          impact(wave(random(167,182),'triangle'),t,.18,.099,.006,78,detail);
          impact(band(890,1.3),t,.053,.136,.003,290,detail);
          impact(wave(337),t+.006,.09,.028,.009,263,detail);
        }else if(detail.rope){
          impact(band(3100,1.1),t,.077,.057,.003,1180,detail);
        }else{
          impact(band(random(440,620),.8),t,.091,.105,.005,173,detail);
          impact(band(2150,1.5),t+.013,.068,.043,.006,715,detail);
        }
      };
      document.addEventListener('court-bounce',courtHit);
      document.addEventListener('court-rim',courtHit);
      document.addEventListener('court-step',courtHit);
      document.addEventListener('court-rest',rest);
      const release=releaseScene;
      releaseScene=()=>{
        release();rest();
        document.removeEventListener('court-step',courtHit);
        document.removeEventListener('court-rest',rest);
      };
      repeat(3.4,6.8,t=>{
        if(Math.random()<.6) birds(t+1.4,1560,.6);
      });
    }
    function keelung() {
      atmosphere(430,2690,.12,.22,-.61); // crowd and hot oil
      // Locate a sale at its actual stall. Menu browsers and an empty
      // counter make no change or serving sounds.
      const contact=({detail})=>{
        if(document.hidden||ctx.state!=='running')return;
        const t=ctx.currentTime;
        if(detail.kind==='cash'){
          event(band(2840,2.3),t,.06,.16,.002,1910,detail);
          event(wave(2190),t,.079,.04,.002,2120,detail);
        }else{
          event(band(970,1.1),t,.09,.31,.002,520,detail);
          event(wave(1120),t,.15,.063,.003,1090,detail);
        }
      };
      document.addEventListener('market-contact',contact);
      const release=releaseScene;
      releaseScene=()=>{release();document.removeEventListener('market-contact',contact)};
      repeat(3.6,9.7,t=>{
        const side=Math.random()<.5 ? .55 : -.55;
        if(Math.random()<.33)return;
        const oil=t+random(.05,1.75);
        for(let i=0,n=Math.floor(random(5,21));i<n;i++)
          event(band(random(1600,3800),1.2),oil+random(.36,1.55),random(.035,.14),random(.16,.35),.005,910,-side);
      });
    }
    function hackathon() {
      atmosphere(154,845,.078,.092,2.36,3.2); // fans and air vents
      // Audio follows the same clock as the room. No looping crowd noise.
      sprintCue=({detail})=>{
        if(document.hidden||ctx.state!=='running')return;
        const t=ctx.currentTime;
        if(detail==='keys'){
          const pan=random(-.72,.72);
          for(let i=0;i<4;i++){
            const at=t+i*.064+random(0,.025);
            event(band(random(1200,2300),1.3),at,.042,random(.10,.24),.002,680,pan);
            event(wave(random(260,410),'triangle'),at,.034,.047,.003,105,pan);
          }
        }else if(detail==='tick'){
          event(wave(740),t,.11,.084,.005,660);
        }else{
          const chord=detail==='done'?[392,494,587,784]:[587,880];
          chord.forEach((f,i)=>event(wave(f),t+i*.09,.36,.082,.009,f));
        }
      };
      document.addEventListener('sprint-cue',sprintCue);
    }
    function coast() {
      atmosphere(347,1740,.057,.09,-1.5); // offshore wind, separate from surf
      // The same local phase as the middle of the beach. Smooth between
      // animation samples instead of scheduling an unrelated repeating surge.
      function wash(hz,q,offset){
        const source=band(hz,q), level=ctx.createGain();
        level.gain.value=0;
        source.filter.connect(level).connect(master);
        source.noise.start(0,offset);
        return level.gain;
      }
      const rumble=wash(175,.59,0),foam=wash(1030,.56,.83),shingle=wash(2450,.82,1.67);
      const reduced=matchMedia('(prefers-reduced-motion: reduce)');
      function tide(){
        if(reduced.matches||document.body.classList.contains('arcade-still')){
          for(const gain of [rumble,foam,shingle])gain.setTargetAtTime(0,ctx.currentTime,.09);
          return;
        }
        const {phase:p=.16,strength:s=1}=sceneCanvas?.swash||{};
        const run=Math.sin(Math.PI*Math.min(1,p/.62))**2;
        const drain=Math.sin(Math.PI*Math.max(0,(p-.31)/.69))**2;
        const now=ctx.currentTime;
        rumble.setTargetAtTime(.05+.37*s*run,now,.12);
        foam.setTargetAtTime(.018+.15*s*run+.079*drain,now,.09);
        shingle.setTargetAtTime(.058*s*drain,now,.14);
      }
      const observer=new MutationObserver(tide);
      observer.observe(document.body,{attributes:true,attributeFilter:['class']});
      reduced.addEventListener('change',tide);
      tide();
      document.addEventListener('coast-wash',tide);
      const release=releaseScene;
      releaseScene=()=>{
        release();observer.disconnect();
        reduced.removeEventListener('change',tide);
        document.removeEventListener('coast-wash',tide);
      };
      repeat(10,19,t=>{
        const side=random(-.72,.65);
        for(const delay of [0,.41]){
          const call=wave(random(920,1080));
          modulate(call.frequency,9,32,t+delay+1);
          event(call,t+delay,.68,.033,.085,575,side);
        }
      });
    }
    // Match short sounds to the animation clock. Stop scheduled tails when
    // the participant pauses, and never replay cues skipped while muted.
    function stage(){
      switch(world){
        case 14:atmosphere(126,685,.053,.086,2.5);break; // booth air return
        case 15:atmosphere(166,790,.129,.24,Math.PI);break; // distant track
        case 16:atmosphere(395,1820,.102,.155,-.25);break; // dining room
        case 17:atmosphere(305,1610,.083,.117,-1.46);break; // mountain wind
        case 18:atmosphere(152,1310,.109,.194,0);break; // coolers and rain
        case 19:atmosphere(181,2380,.096,.146,Math.PI);break; // server exhaust
        case 20:atmosphere(462,2170,.093,.168,Math.PI);break; // distant falls
      }
      const live=new Set();
      const send=(...args)=>{
        const src=event(...args);
        live.add(src);src.addEventListener('ended',()=>live.delete(src),{once:true});
      };
      // Phase comes from the stage, not the moment sound was switched on.
      const chords=[[146.83,220,329.63],[174.61,261.63,392],[130.81,196,293.66],[164.81,246.94,369.99]];
      const notes=[1,2,1,0,2,1,0,2];
      function cue({detail:{name,time,source}}){
        const t=ctx.currentTime+.01;
        const local=offset=>({angle:(source?.angle??0)+offset});
        const sweep=side=>source?.angleAt?source:{
          angleAt:dt=>(source?.angle??0)+Math.asin(side)*(1-2*dt/2.85)
        };
        switch(name){
          case 'beat': {
            const beat=Math.floor(time*2), n=beat%8, bar=Math.floor(beat/8);
            const chord=chords[bar%4];
            // Leave space for the handoff; vary the texture without losing the beat.
            const quiet=[3,9,16,23].includes(bar%28);
            if(quiet&&n%2)break;
            const hz=chord[notes[n]]*(n===4?2:1);
            // Electric piano with a quick hammer transient, stereo sustain and bass.
            send(wave(hz),t,.94,.25,.016,hz);
            send(wave(hz*2.005),t,.34,.066,.006,hz*2,-.18);
            if(!quiet&&bar%3!==1)send(wave(hz),t+.24,.55,.047,.02,hz,.38);
            if(n%2===0){
              send(wave(chord[0]*.5,'triangle'),t,1.15,.25,.017,chord[0]*.5);
              send(wave(156),t,.25,.31,.008,44);
              for(const i of [1,2]){
                const f=chord[i]*(i===1?1.001:.999);
                send(wave(f,'triangle'),t,1.73,.099,.1,f,i===1?-.53:.53);
              }
            }else{
              send(band(1780,.76),t,.23,.25,.004,980);
              send(wave(209,'triangle'),t,.15,.107,.004,135);
              if(n===7)send(wave(chord[0]),t+.25,.31,.18,.01,chord[0]);
            }
            if(!quiet)send(band(7400,1.7),t+.25,.134,.11,.004,5200,.44);
            break;
          }
          case 'bell':
            for(let i=0;i<3;i++)send(band(5300,2.2),t+.06*i,.09,.065,.004,6400,.65);
            break;
          case 'clap':
            for(let i=0;i<4;i++)send(band(1540,1.1),t+i*.5,.1,.14,.003,900,random(-.7,.7));
            break;
          case 'grove':
            for(let j=0;j<3;j++){
              const call=wave(1960+j*135);
              send(call,t+j*.18,.163,.037,.034,j===1?2670:1410,-.65);
            }
            break;
          case 'bulbul':
            for(let j=0;j<3;j++){
              const call=wave(1480+j*140,'triangle');
              send(call,t+j*.2,.155,.078,.026,1290,local(0));
              call.frequency.exponentialRampToValueAtTime(2370-j*120,t+j*.2+.073);
            }
            break;
          case 'canopy':
            for(let i=0;i<12;i++)send(band(random(2700,4300),1.9),t+i*.13,.28,.057,.038,1650,.49);
            break;
          case 'cascade':
            send(band(970,.55),t,4.2,.12,.74,720,local(0));
            for(let i=0;i<12;i++)send(band(random(1600,3000),1.4),t+i*.24,.35,.093,.065,711,local(random(-.22,.22)));
            break;
          case 'data':
            send(wave(93,'triangle'),t,2.5,.085,.31,57,local(0));
            for(let j=0;j<7;j++){
              const side=source?.rackAngle?{angle:source.rackAngle(j)}:local(0);
              send(band(3100+j*216,6),t+j*.115,.052,.052,.003,1430,side);
            }
            break;
          case 'rift':
            send(band(156,.8),t,1.9,.29,.28,1900,local(0));
            send(wave(62),t+.24,1.72,.19,.08,34);
            send(wave(1440),t+.26,.72,.047,.012,383,local(0));
            break;
          case 'metro': {
            send(band(245,.72),t,3.48,.17,.86,153,source,true);
            send(band(1350,1.3),t,3.42,.063,.97,720,source,true);
            // Axles cross the same joint at the centre of the window.
            for(let i=0;i<4;i++)for(const axle of [-59,59]){
              const dt=(445+181*i-axle)/398;
              send(band(392,1.2),t+dt,.13,.084,.005,180,{angle:Math.PI/2});
            }
            break;
          }
          case 'probe':
            send(wave(178,'triangle'),t,2.88,.08,.74,92,sweep(-.89),true);
            send(band(710,2),t,2.8,.16,.86,235,sweep(-.89),true);
            break;
          case 'brake':
            for(const h of [230,460,690])send(wave(h,'triangle'),t,.74,.095,.09,h*.45,sweep(-.68),true);
            break;
          case 'air':
            for(let i=0;i<7;i++)send(band(2100,2),t+i*.037,.058,.22,.004,640,local(i%2?.27:-.27));
            break;
          case 'launch':
            for(const k of [1,2,4]){
              const rpm=wave(124*k,'triangle');
              send(rpm,t,2.25,.124,.58,302*k,sweep(-.81),true);
              rpm.frequency.exponentialRampToValueAtTime(387*k,t+.85);
              rpm.frequency.exponentialRampToValueAtTime(279*k,t+.92);
              rpm.frequency.exponentialRampToValueAtTime(466*k,t+1.53);
            }
            break;
          case 'pass':
            for(const src of motor(t,402,sweep(-.92),1.1)){
              live.add(src);src.addEventListener('ended',()=>live.delete(src),{once:true});
            }
            break;
          case 'flame':
            send(band(463,.72),t,1.35,.24,.19,1370,local(0));
            for(let i=0;i<8;i++)send(band(3900,1),t+random(.1,1),.05,.07,.004,2300,local(.03));
            break;
          case 'plate': case 'lid': case 'ding':
            for(const h of [1200,1943,2711])send(wave(h),t,.44,.03,.002,h*.99,source||.63);
            break;
          case 'car-door':
            send(band(1260,1.2),t,.68,.077,.095,420,source);
            send(band(370,1.3),t+.75,.096,.145,.004,150,source);break;
          case 'whistle':
            for(const h of [510,641]){
              send(wave(h),t,1.24,.045,.16,h*.94,source);
              send(wave(h),t+1.46,.54,.031,.09,h*.97,{angle:source.angleAt(1.46)});
            }
            break;
          case 'rail':
            // Each event now marks one rail joint; the two axles pass
            // it farther apart during braking than at cruising speed.
            for(const delay of [0,Math.min(.24,9/(source.rate*1280/Math.PI))]){
              const angle=source.angleAt(delay);
              const loud=source.level*(.06+.15*(.5+.5*Math.cos(angle-bearing())));
              send(band(425,1),t+delay,.14,loud,.004,185,{angle});
              send(wave(159,'triangle'),t+delay,.094,loud*.29,.008,87,{angle});
            }
            break;
          case 'rain':
            // A muffled bed behind glass, separate from the louder open door.
            send(band(1370,.53),t,3.9,.033,.8,1100);
            for(let j=0,n=Math.floor(7+4*Math.sin(time*.21)+random(-2,3));j<n;j++)send(band(random(2150,4600),1.2),t+random(0,1.97),.06,.047,.003,1430,random(-.64,.64));
            break;
          case 'door':
            send(band(812,.71),t,3.97,.101,.51,293,local(.12));
            send(band(286,2),t,.52,.083,.054,445,local(0));
            send(wave(990),t,.34,.049,.01,990,local(0));
            send(wave(742),t+.23,.57,.044,.01,742,local(0));
            break;
          case 'tap':
            send(band(870,1.1),t,.046,.13,.002,560,source);
            send(wave(1240),t+.032,.095,.031,.003,1240,source);break;
          case 'scan':send(wave(1720),t,.101,.035,.003,1720,source||.85);break;
        }
      }
      function hush(){for(const src of live)src.stop();live.clear()}
      const reduced=matchMedia('(prefers-reduced-motion: reduce)');
      reduced.addEventListener('change',hush);
      const observer=new MutationObserver(()=>{if(document.body.classList.contains('arcade-still'))hush()});
      observer.observe(document.body,{attributes:true,attributeFilter:['class']});
      document.addEventListener('stage-cue',cue);
      const release=releaseScene;
      releaseScene=()=>{hush();release();reduced.removeEventListener('change',hush);observer.disconnect();document.removeEventListener('stage-cue',cue)};
    }
    const scenes = [ocean, space, volcano, taipei, countryside, amazon, alpine, worksite, vegas, savanna, school, keelung, hackathon, coast, stage, stage, stage, stage, stage, stage, stage];
    (scenes[Number(document.body.dataset.world)] || ocean)();
  }
  function stop() {
    enabled = false;
    clearTimeout(timer);
    releaseScene?.();releaseScene=null;
    if(sprintCue) document.removeEventListener('sprint-cue',sprintCue);
    sprintCue=null;
    if(paperFold) document.removeEventListener('paper-fold',paperFold);
    paperFold=null;
    if(courtHit) document.removeEventListener('court-bounce',courtHit);
    if(courtHit) document.removeEventListener('court-rim',courtHit);
    courtHit=null;
    releaseTraffic?.();
    releaseTraffic = null;
    releaseSteps?.();
    releaseSteps = null;
    if (pondListener) document.removeEventListener('pond-contact', pondListener);
    pondListener = null;
    if (master) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(0, ctx.currentTime);
    }
    if (ctx) ctx.close().catch(() => {});
    ctx = master = null;
    button.setAttribute('aria-pressed', 'false');
  }

  function play() {
    if (!interacted || muted || enabled || document.hidden) return;
    try {
      const audio = ctx ||= new Audio();
      audio.resume().then(() => {
        if (audio !== ctx || enabled || muted || document.hidden || audio.state !== 'running') return;
        enabled = true;
        updateCue();
        build();
        button.setAttribute('aria-pressed', 'true');
      }).catch(() => { if (ctx === audio) stop(); });
    } catch { stop(); }
  }

  button.hidden = false;
  const cue = document.querySelector('#world-sound-cue');
  const updateCue = () => { if (cue) cue.hidden = muted || enabled || interacted; };
  updateCue();
  function toggle() {
    interacted = true;
    updateCue();
    if (ctx) {
      setMuted(true);
      stop();
    } else {
      setMuted(false);
      play();
    }
  }
  // Chrome can suppress the next synthetic click after a panorama fling.
  // Only accept an actual tap ending on this button, not a scroll or drag.
  let tap, lastTap = -Infinity;
  button.addEventListener('pointerdown', e => {
    if (e.isTrusted && e.isPrimary && e.pointerType === 'touch')
      tap = {id:e.pointerId, x:e.clientX, y:e.clientY};
  });
  button.addEventListener('pointercancel', () => { tap = null; });
  button.addEventListener('pointerup', e => {
    if (!e.isTrusted || tap?.id !== e.pointerId) return;
    const start = tap;
    tap = null;
    if (Math.hypot(start.x-e.clientX, start.y-e.clientY) > 10 ||
        !button.contains(document.elementFromPoint(e.clientX, e.clientY))) return;
    lastTap = e.timeStamp;
    toggle();
  });
  button.addEventListener('click', e => {
    if (!e.isTrusted || (e.detail && e.pointerType !== 'mouse' && e.timeStamp-lastTap < 500)) return;
    toggle();
  });
  // Match browser activation events: mouse press, touch/pen release,
  // keyboard input and assistive-technology click.
  function unlock(event) {
    if (!event.isTrusted || button.contains(event.target)) return;
    interacted = true;
    updateCue();
    play();
  }
  document.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.pointerType === 'mouse' && event.button === 0) unlock(event);
  }, true);
  document.addEventListener('pointerup', event => {
    if (event.isPrimary && event.pointerType !== 'mouse' && event.button === 0) unlock(event);
  }, true);
  document.addEventListener('click', unlock, true);
  document.addEventListener('keydown', event => {
    if (!event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey &&
        (event.key.length === 1 || ['Tab', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'PageUp', 'PageDown', 'Home', 'End'].includes(event.key))) unlock(event);
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else play();
  });
  window.addEventListener('pagehide', stop);
  window.addEventListener('pageshow', play);
})();

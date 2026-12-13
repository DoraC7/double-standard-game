(() => {
  'use strict';
  const button = document.querySelector('#world-sound');
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!button || !Audio) return;
  const preferenceKey = 'dora-lobby-ambient-muted';
  let muted = false;
  try { muted = sessionStorage.getItem(preferenceKey) === '1'; } catch {}
  let ctx, master, timer, enabled = false, interacted = false;
  function setMuted(value) {
    muted = value;
    try { sessionStorage.setItem(preferenceKey, value ? '1' : '0'); } catch {}
  }
  function build() {
    master = ctx.createGain();
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(.2, ctx.currentTime + .48);
    master.connect(ctx.destination);
    const random = (min, max) => min + Math.random() * (max - min);

    // Share one noise buffer across resonators. Space uses only oscillators.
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
      gain.gain.value = level;
      (source.filter || source).connect(gain).connect(master);
      modulate(gain.gain, rate, level * depth);
      (source.noise || source).start();
    }

    // Schedule entire phrases on the audio clock; all transient sources stop.
    function event(source, at, duration, peak, attack, endHz, pan = 0) {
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
        position.pan.setValueAtTime(pan, at);
        position.pan.linearRampToValueAtTime(-pan, at + duration);
        gain.connect(position).connect(master);
      } else gain.connect(master);
      const generator = source.noise || source;
      generator.start(at, source.noise ? random(0, 3) : 0);
      generator.stop(at + duration + .02);
    }

    function repeat(min, max, phrase) {
      function next() {
        if (!enabled || document.hidden) return;
        phrase(ctx.currentTime + .08);
        timer = setTimeout(next, random(min, max) * 1000);
      }
      timer = setTimeout(next, 350);
    }

    function ocean() {
      layer(band(135, .65), .72, .13);
      layer(band(490, 2), .25, .27);
      repeat(2.3, 4.6, t => {
        event(band(260, 2), t, 1.6, .53, .34, 640);
        for (let i = 0; i < 6; i++) {
          const f = random(240, 480) + i * 65;
          event(wave(f), t + i * .14 + random(0, .09), .145, random(.023, .064), .008, f * 1.7);
        }
      });
    }

    function space() {
      // Interior of the orbital observatory: slowly beating machinery and glass.
      layer(wave(82.4), .038, .074);
      layer(wave(82.7), .023, .11);
      layer(wave(123.47), .027, .051, .8);
      repeat(6, 10, t => {
        const root = Math.random() < .5 ? 164.81 : 220;
        [1, 1.5, 2.01, 2.5].forEach((ratio, i) =>
          event(wave(root * ratio), t + i * .48, 6, .033 / (1 + i * .45), 1.8, root * ratio * 1.008, .6));
      });
    }

    function volcano() {
      layer(band(88, .76), 1.1, .21, .65);
      layer(band(330, 1), .25, .39);
      repeat(1.4, 3.7, t => {
        event(band(180, .65), t, 1.7, 1.25, .18, 58);
        event(wave(124, 'triangle'), t, .8, .072, .052, 39);
        for (let i = 0; i < 5; i++)
          event(band(random(950, 2900), 1), t + random(.12, 1), random(.07, .19), .19, .004, 450);
      });
    }

    function taipei() {
      layer(band(235, .85), .48, .17);
      layer(wave(96, 'triangle'), .024, .42);
      repeat(3.4, 5.5, t => {
        const side = Math.random() < .5 ? .82 : -.82;
        const engine = random(138, 205);
        event(wave(engine, 'triangle'), t, 3.4, .078, 1.32, engine * .67, side);
        event(band(1050, .7), t, 3.5, .39, 1.53, 420, side);
        if (Math.random() < .45) event(band(2400, 1), t + 2.4, .72, .14, .08, 850);
      });
    }

    function countryside() {
      layer(band(650, .8), .21, .19);
      const cicadas = band(3360, 14);
      modulate(cicadas.filter.frequency, 4, 85);
      layer(cicadas, .21, .34, .93);
      repeat(3.2, 6, t => {
        const f = random(1260, 1610);
        [0, .21, .62].forEach((offset, i) =>
          event(wave(f), t + offset, i === 2 ? .38 : .18, .024, .05, f * (i === 2 ? .66 : 1.48)));
        event(band(345, .75), t + .8, 3, .38, 1.35, 180, -.5);
      });
    }

    function amazon() {
      layer(band(1520, .72), .16, .25);
      layer(band(430, 1.1), .29, .11);
      repeat(2, 3.6, t => {
        const frog = random(390, 550);
        for (let i = 0; i < 4; i++)
          event(wave(frog, 'triangle'), t + i * .107, .12, .048, .028, frog * .62, -.38);
        const call = wave(random(820, 1020));
        modulate(call.frequency, 16, 68, t + 1.55);
        event(call, t + .71, .79, .034, .16, 1680, .62);
        event(band(2800, 3), t + random(1, 1.9), .27, .22, .009, 900);
      });
    }

    function alpine() {
      const ridge = band(430, 5);
      modulate(ridge.filter.frequency, .086, 135);
      layer(ridge, .61, .093, .88);
      layer(band(174, .67), .43, .21);
      repeat(4.8, 8, t => {
        event(band(680, .75), t, 5, .32, 1.95, 1480, -.78);
        const bell = random(510, 640);
        for (const delay of [0, random(.35, .92)])
          [1, 1.47, 2.73].forEach((ratio, i) =>
            event(wave(bell * ratio), t + delay, 1.7 / (i + 1), .025 / (1 + i), .009, bell * ratio));
      });
    }

    function worksite() {
      const diesel = wave(73, 'triangle');
      modulate(diesel.frequency, 3.8, 2);
      layer(diesel, .057, 12, .42);
      layer(band(151, 2), .66, .38);
      repeat(5, 7, t => {
        event(band(480, 6), t, 2.7, .79, .91, 1300);
        event(wave(109, 'triangle'), t, 2.8, .05, 1.1, 175);
        event(band(720, .63), t + 1.95, 1.54, .45, .18, 150);
        for (const delay of [2, 2.21, 2.59]) {
          event(band(290, 1), t + delay, .31, .65, .008, 100);
          event(wave(318), t + delay, .4, .037, .006, 297);
        }
      });
    }

    function vegas() {
      layer(band(350, 1.2), .39, .29);
      layer(band(890, 2), .17, .44);
      repeat(3.9, 5.2, t => {
        const root = Math.random() < .5 ? 110 : 146.83;
        [0, .5, 1.25, 2].forEach((delay, i) => {
          event(wave(i === 2 ? root * 1.5 : root), t + delay, .54, .058, .025, root * .94);
          event(band(3100, 1), t + delay + .24, .136, .096, .005, 1660);
        });
        [4, 5, 6, 9].forEach((ratio, i) =>
          event(wave(root * ratio, 'triangle'), t + .76 + i * .12, .73, .021, .012, root * ratio));
      });
    }

    function savanna() {
      layer(band(810, .94), .22, .168);
      layer(band(3700, 19), .14, 6.1, .74);
      repeat(4.1, 7.6, t => {
        // Distant herd rumble with a rough, falling harmonic and dry footfalls.
        const call = wave(random(158, 190), 'triangle');
        modulate(call.frequency, 8, 6, t + 2.65);
        event(call, t, 2.6, .055, .54, 86);
        event(band(124, 2), t, 2.8, .99, .48, 76);
        for (const delay of [1.2, 1.53, 2.23, 2.62]) {
          event(band(165, .8), t + delay, .38, .74, .023, 85);
          event(band(1400, .9), t + delay, .23, .11, .04, 680);
        }
      });
    }

    const scenes = [ocean, space, volcano, taipei, countryside, amazon, alpine, worksite, vegas, savanna];
    (scenes[Number(document.body.dataset.world)] || ocean)();
  }
  function stop() {
    enabled = false;
    clearTimeout(timer);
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
  button.addEventListener('click', event => {
    if (!event.isTrusted) return;
    interacted = true;
    updateCue();
    if (ctx) {
      setMuted(true);
      stop();
    } else {
      setMuted(false);
      play();
    }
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

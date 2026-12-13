(() => {
  'use strict';
  const button = document.querySelector('#world-sound');
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!button || !Audio) return;
  // Low/high cut, bed volume, tone, accent interval and pitch.
  const profiles = [
    [68,690,.42,61,5,365], [35,240,.16,55,8,360],
    [40,780,.32,34,3,82], [140,920,.23,58,4,220],
    [350,2300,.12,0,4,1550], [640,3600,.14,0,2,2300],
    [120,1100,.22,0,6,630], [65,1150,.22,48,5,255], [95,1280,.13,55,6,360],
    [210,1650,.15,0,6,1170],
  ];
  const preferenceKey = 'dora-lobby-ambient-muted';
  let muted = false;
  try { muted = sessionStorage.getItem(preferenceKey) === '1'; } catch {}
  let ctx, master, timer, enabled = false, interacted = false;
  function setMuted(value) {
    muted = value;
    try { sessionStorage.setItem(preferenceKey, value ? '1' : '0'); } catch {}
  }
  function voice(type, frequency, end, gain, duration, output) {
    const now = ctx.currentTime;
    const oscillator = ctx.createOscillator();
    const volume = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    oscillator.frequency.exponentialRampToValueAtTime(end, now + duration);
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(gain, now + duration * .2);
    volume.gain.linearRampToValueAtTime(0, now + duration);
    oscillator.connect(volume).connect(output);
    oscillator.start(now);
    oscillator.stop(now + duration);
  }
  function build() {
    const [low, high, amount, tone, interval, pitch] = profiles[Number(document.body.dataset.world)] || profiles[0];
    master = ctx.createGain();
    const world = Number(document.body.dataset.world);
    const underwater = world === 0;
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(underwater ? .31 : .19, ctx.currentTime + .48);
    master.connect(ctx.destination);
    const noise = ctx.createBufferSource();
    const data = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate);
    const samples = data.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    noise.buffer = data;
    noise.loop = true;
    const cutoff = ctx.createBiquadFilter();
    cutoff.type = 'highpass';
    cutoff.frequency.value = low;
    const rolloff = ctx.createBiquadFilter();
    rolloff.type = 'lowpass';
    rolloff.frequency.value = high;
    const swell = ctx.createGain();
    swell.gain.value = amount;
    const lfo = ctx.createOscillator();
    const depth = ctx.createGain();
    lfo.frequency.value = 1 / (interval + 2);
    depth.gain.value = amount * .48;
    lfo.connect(depth).connect(swell.gain);
    noise.connect(cutoff).connect(rolloff).connect(swell).connect(master);
    noise.start();
    lfo.start();
    if (tone) {
      const hum = ctx.createOscillator();
      const level = ctx.createGain();
      hum.frequency.value = tone;
      level.gain.value = underwater ? .023 : .045;
      hum.connect(level).connect(master);
      hum.start();
    }
    function accent() {
      if (!enabled || document.hidden) return;
      const base = pitch * (.83 + Math.random() * .34);
      const birds = world === 4 || world === 5 || world === 9;
      if (underwater) {
        // Soft ascending bubbles over the continuous filtered water bed.
        voice('sine', base * .76, base * 1.19, .052, .23, master);
        voice('sine', base * 1.21, base * 1.56, .025, .36, master);
      } else if (world === 7) {
        voice('triangle', base*.42, base*.65, .038, 1.25, master);
        voice('sine', base*.81, base*.51, .026, .87, master);
      } else {
        voice(birds ? 'sine' : 'triangle', base, base * (birds ? 1.38 : .61),
          birds ? .023 : .044, birds ? .18 : .8, master);
      }
      timer = setTimeout(accent, interval * (720 + Math.random() * 680));
    }
    timer = setTimeout(accent, 500);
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

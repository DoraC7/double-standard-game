(() => {
  'use strict';
  const button = document.querySelector('#world-sound');
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!button || !Audio) return;
  // Low/high cut, bed volume, tone, accent interval and pitch.
  const profiles = [
    [55,340,.27,45,7,120], [35,240,.16,55,8,360],
    [40,780,.32,34,3,82], [140,920,.23,58,4,220],
    [350,2300,.12,0,4,1550], [640,3600,.14,0,2,2300],
    [120,1100,.22,0,6,630],
  ];
  let ctx, master, timer, enabled = false, run = 0;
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
    master.gain.value = .19;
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
      level.gain.value = .045;
      hum.connect(level).connect(master);
      hum.start();
    }
    const world = Number(document.body.dataset.world);
    function accent() {
      if (!enabled || document.hidden) return;
      const base = pitch * (.83 + Math.random() * .34);
      const birds = world === 4 || world === 5;
      voice(birds ? 'sine' : 'triangle', base, base * (birds ? 1.38 : .61),
        birds ? .023 : .044, birds ? .18 : world === 0 ? 1.8 : .8, master);
      timer = setTimeout(accent, interval * (720 + Math.random() * 680));
    }
    timer = setTimeout(accent, 500);
  }
  function stop() {
    run++;
    enabled = false;
    clearTimeout(timer);
    if (master) master.gain.value = 0;
    if (ctx) ctx.close().catch(() => {});
    ctx = master = null;
    button.setAttribute('aria-pressed', 'false');
  }
  button.hidden = false;
  button.addEventListener('click', async () => {
    if (enabled || ctx) return stop();
    const token = ++run;
    try {
      ctx = new Audio();
      await ctx.resume();
      if (token !== run || document.hidden) return;
      enabled = true;
      build();
      button.setAttribute('aria-pressed', 'true');
    } catch {
      if (token === run) stop();
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  window.addEventListener('pagehide', stop);
})();

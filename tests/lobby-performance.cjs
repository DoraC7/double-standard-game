// Browser QA only; never loaded by the lobby. Use a QA host with playwright-core
// and Chrome already available. From a checkout served by python3 -m http.server:
// CHROME=/path/to/chrome node tests/lobby-performance.cjs coast http://127.0.0.1:8000/
// RUNS=5 (default); STRICT=1 exits non-zero for a missed budget. Test serially.
// These are first readable scene pixels and render intervals, not device FPS.
'use strict';
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const [scene = 'coast', base = 'http://127.0.0.1:8000/'] = process.argv.slice(2);
const runs = Number(process.env.RUNS || 5);
const html = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const scenes = [...html.match(/const scenes = \[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g)].map(m => m[1]);
const world = scenes.indexOf(scene);
assert(world >= 0 && Number.isInteger(runs) && runs > 0, 'Check scene name and RUNS');
const percentile = (a, p) => [...a].sort((x, y) => x - y)[Math.ceil(p * a.length) - 1];

// Observe the real canvas rather than requestAnimationFrame callbacks that
// might not draw anything. Count multipass draws and layers once per refresh.
function observe({world, bag}) {
  if (bag) sessionStorage.setItem('dora-lobby-world-cycle', JSON.stringify({remaining:[world]}));
  const stats = window.lobbyPerf = {first:0, frames:[], moves:0};
  document.addEventListener('lobby-view', () => stats.moves++);
  let queued = false, front;
  function frame(ctx, webgl) {
    const canvas = ctx.canvas;
    if (!front) front = document.querySelector('#lobby-world');
    if (!front || (canvas !== front && !(canvas === front.previousElementSibling && front.outOfView))) return;
    if (queued) return;
    // Some scenes render several intermediate passes, then discard the
    // drawing buffer after compositing. Sample only the final framebuffer.
    if (!stats.first && webgl) {
      if (ctx.getParameter(ctx.FRAMEBUFFER_BINDING)) return;
      const pixel = new Uint8Array(16);
      ctx.readPixels(canvas.width>>1, canvas.height>>1, 2, 2, ctx.RGBA, ctx.UNSIGNED_BYTE, pixel);
      if (!pixel.some((v,i) => i%4 !== 3 && v)) return;
    }
    queued = true;
    const stamp = performance.now();
    requestAnimationFrame(() => {
      queued = false;
      if (!stats.first) {
        if (!document.body.classList.contains('world-rendered')) return;
        // One synchronous readback at startup, none in the sustained samples.
        const x = canvas.width >> 1, y = canvas.height >> 1;
        const pixels = new Uint8Array(16);
        if (!webgl) pixels.set(ctx.getImageData(x, y, 2, 2).data);
        if (webgl || pixels.some((v, i) => i % 4 !== 3 && v)) stats.first = performance.now();
      } else stats.frames.push(stamp);
    });
  }
  // The reverse side of a flat illustration is a second canvas drawn
  // with paths and rectangles, not images. Instrument only that canvas.
  const context = HTMLCanvasElement.prototype.getContext;
  const watched = new WeakSet();
  HTMLCanvasElement.prototype.getContext = function(...args) {
    const ctx = context.apply(this, args);
    if (args[0] === '2d' && ctx && this.nextElementSibling?.id === 'lobby-world' && !watched.has(ctx)) {
      watched.add(ctx);
      const fill = ctx.fillRect.bind(ctx);
      ctx.fillRect = (...rect) => { fill(...rect); if (!queued) frame(ctx, false); };
    }
    return ctx;
  };
  for (const [type, method] of [[WebGLRenderingContext,'drawArrays'], [CanvasRenderingContext2D,'drawImage']]) {
    const draw = type.prototype[method];
    type.prototype[method] = function(...args) {
      const result = draw.apply(this, args);
      frame(this, method === 'drawArrays');
      return result;
    };
  }
}

async function measure(page, turn) {
  const sample = await page.evaluate(async turn => {
    const s = window.lobbyPerf;
    const button = document.querySelectorAll('.view-tools button')[2];
    const timer = turn && setInterval(() => button.click(), 135);
    await new Promise(resolve => setTimeout(resolve, 800));
    s.frames = []; s.moves = 0;
    const start = performance.now();
    await new Promise(resolve => setTimeout(resolve, 10000));
    clearInterval(timer);
    return {times:s.frames, start, end:performance.now(), moves:s.moves};
  }, turn);
  const {times, start, end, moves} = sample;
  assert(times.length > 2 && (!turn || moves > 5), 'Missing draws or camera motion');
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  const worst = Math.max(times[0] - start, end - times.at(-1), ...gaps);
  return {draws:times.length, moves, median:percentile(gaps,.5), p95:percentile(gaps,.95),
    worst, over50:gaps.filter(n => n > 50).length};
}

async function main() {
  const browser = await chromium.launch({executablePath:process.env.CHROME, args:['--enable-unsafe-swiftshader']});
  const loads = {cold:[], warm:[], bag:[]};
  const report = {scene, base, chrome:browser.version(), runs, loads};
  try {
    for (let i=0; i<runs; i++) for (const bag of [false,true]) {
      const page = await browser.newPage({viewport:{width:390,height:844}, deviceScaleFactor:3,
        isMobile:true, hasTouch:true, reducedMotion:'no-preference'});
      const cdp = await page.context().newCDPSession(page);
      await cdp.send('Emulation.setCPUThrottlingRate', {rate:4});
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(observe, {world,bag});
      const url = new URL(base);
      if (bag) url.searchParams.delete('scene'); else url.searchParams.set('scene', scene);
      for (const mode of bag ? ['bag'] : ['cold','warm']) {
        await page.goto(url.href, {waitUntil:'domcontentloaded'});
        await page.waitForFunction(() => window.lobbyPerf.first > 0);
        assert.equal(await page.evaluate(() => document.body.dataset.world), String(world));
        loads[mode].push(Math.round(await page.evaluate(() => window.lobbyPerf.first)));
      }
      if (!bag && i === runs-1) {
        report.still = await measure(page, false);
        report.turn = await measure(page, true);
      }
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally { await browser.close(); }
  report.medians = Object.fromEntries(Object.entries(loads).map(([k,v]) => [k,percentile(v,.5)]));
  const {cold, warm, bag} = report.medians;
  report.pass = cold <= 2000 && bag <= 2000 && warm <= 1500 &&
    [report.still,report.turn].every(r => r.p95 <= 50 && r.worst < 250);
  console.log(JSON.stringify(report, (_, v) => typeof v === 'number' ? +v.toFixed(1) : v, 2));
  if (!report.pass && process.env.STRICT === '1') process.exitCode = 1;
}
main().catch(e => { console.error(e); process.exitCode = 1; });

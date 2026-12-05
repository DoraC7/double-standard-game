(() => {
  'use strict';

  const worlds = ['深海', '太空漫遊', '火山熔岩', '台北市區', '台灣郊區', '亞馬遜叢林', '高山草原'];
  const canvas = document.querySelector('#lobby-world');
  const label = document.querySelector('#lobby-world-name');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const storageKey = 'dora-lobby-world-cycle';
  const body = document.body;
  const scriptURL = new URL(document.currentScript.src);

  function chooseWorld() {
    let previous = -1;
    let remaining = [];
    try {
      const saved = JSON.parse(sessionStorage.getItem(storageKey));
      if (Number.isInteger(saved?.previous)) previous = saved.previous;
      if (Array.isArray(saved?.remaining)) {
        remaining = [...new Set(saved.remaining.filter(n => Number.isInteger(n) && n >= 0 && n < worlds.length && n !== previous))];
      }
    } catch {}
    const refill = !remaining.length;
    if (refill) remaining = worlds.map((_, i) => i).filter(i => i !== previous);
    const [next] = remaining.splice(Math.floor(Math.random() * remaining.length), 1);
    // After a cycle the previous world remains eligible, just not as the first pick.
    if (refill && previous >= 0 && previous < worlds.length) remaining.push(previous);
    try { sessionStorage.setItem(storageKey, JSON.stringify({previous:next, remaining})); } catch {}
    return next;
  }

  const instruments = ['深潛觀景窗', '軌道瞭望台', '熔岩觀測站', '台北街景台', '田野風景台', '林冠觀測台', '稜線瞭望台'];
  const world = chooseWorld();
  body.dataset.world = String(world);
  label.textContent = worlds[world];
  document.querySelector("#world-dial").textContent = instruments[world];

  function initialize(source) {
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
    const fragment = compile(gl.FRAGMENT_SHADER, source.replace(/mode\(([0-6])\.\)/g, (_, index) => String(Number(index) === world)));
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
    const time = gl.getUniformLocation(program, 'uTime');

    let request = 0;
    let anchor = null;
    let frame = -1;
    let sampledAt = null;
    let elapsed = 0;
    let lost = false;
    const detailWorld = [3, 4, 5, 6].includes(world);
    const frameInterval = 1000 / 30;
    const active = () => !lost && !document.hidden && !motion.matches && !body.classList.contains('arcade-still');

    function draw() {
      if (lost || document.hidden) return;
      const width = canvas.clientWidth;
      const height = canvas.clientHeight;
      if (!width || !height) return;
      // A portrait height cap alone shrinks a phone's entire scene below its CSS width.
      const portrait = height > width;
      const still = !active();
      const maxWidth = still ? 1120 : detailWorld ? 960 : 800;
      const maxHeight = portrait ? (still ? 1100 : 900) : still ? 660 : detailWorld ? 580 : 480;
      const scale = Math.min(1, maxWidth / width, maxHeight / height);
      const w = Math.max(1, Math.round(width * scale));
      const h = Math.max(1, Math.round(height * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.uniform2f(size, w, h);
      gl.uniform1f(time, elapsed);
      // Keep the decorative light in sync with the scene; controls never move.
      body.style.setProperty('--world-light-x', (Math.sin(elapsed * .85) * 29).toFixed(2) + 'px');
      body.style.setProperty('--world-light-y', (Math.cos(elapsed * .63) * 13).toFixed(2) + 'px');
      gl.drawArrays(gl.TRIANGLES, 0, 3);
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
      6: [[0, 'Terrain', 'aerial_grass_rock.webp', 'aerial_grass_rock.jpg']]
    }[world] || [];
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
          gl.uniform1i(ready, 1);
          canvas.dataset[key.toLowerCase() + 'Texture'] = 'ready';
          if (world === 1) document.querySelector('#world-attribution').hidden = false;
          draw();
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
        elapsed += sampledAt === null ? 0 : Math.min(now - sampledAt, 50) / 1000;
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
      if (active()) request = requestAnimationFrame(tick);
      else draw();
    }
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      lost = true;
      cancelAnimationFrame(request);
      body.classList.remove('world-rendered');
    });
    const syncMotion = () => {
      if (!lost && Boolean(request) !== active()) sync();
    };
    new MutationObserver(syncMotion).observe(body,{attributes:true,attributeFilter:['class']});
    motion.addEventListener?.('change',syncMotion);
    document.addEventListener('visibilitychange',syncMotion);
    window.addEventListener('resize',draw);
    window.addEventListener('pagehide', () => {cancelAnimationFrame(request);request=0;});
    window.addEventListener('pageshow', syncMotion);
    draw();
    sync();
  }

  fetch(new URL('lobby-world.frag?v=24', scriptURL))
    .then(response => {
      if (!response.ok) throw Error('3D scene unavailable');
      return response.text();
    })
    .then(initialize)
    .catch(error => console.warn('Lobby world:', error.message));
})();

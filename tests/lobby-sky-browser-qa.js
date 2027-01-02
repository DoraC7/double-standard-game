// Run on a disposable lobby tab. Probe the actual shader, not a JS noise model.
async function lobbySkyQA() {
  const loader = document.querySelector('script[src*="lobby-world.js"]');
  const source = await (await fetch(loader.src)).text();
  const url = new URL(source.match(/lobby-world\.frag\?v=\d+/)[0], loader.src);
  const shader = await (await fetch(url)).text();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const gl = canvas.getContext('webgl');
  const program = gl.createProgram();
  function attach(type, body) {
    const part = gl.createShader(type);
    gl.shaderSource(part, body);
    gl.compileShader(part);
    if (!gl.getShaderParameter(part, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(part));
    gl.attachShader(program, part);
  }
  attach(gl.VERTEX_SHADER, 'attribute vec2 pos; void main(){gl_Position=vec4(pos,0.,1.);}');
  attach(gl.FRAGMENT_SHADER, 'precision highp float;\n' +
    shader.slice(shader.indexOf('float hash('), shader.indexOf('float fbm(')) + `
    void main(){
      vec2 cell=floor(gl_FragCoord.xy)-128.;
      vec2 dx=vec2(.0001,0.),dy=dx.yx;
      vec2 a=cell+vec2(0.,.37),b=cell+vec2(.63,0.);
      float x=abs(noise(a-dx)-noise(a+dx));
      float y=abs(noise(b-dy)-noise(b+dy));
      gl_FragColor=vec4(x,y,noise(cell),1.);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1,3,-1,-1,3]), gl.STATIC_DRAW);
  const pos = gl.getAttribLocation(program, 'pos');
  gl.enableVertexAttribArray(pos);
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.DITHER);
  gl.drawArrays(gl.TRIANGLES, 0, 3);
  const pixels = new Uint8Array(256 * 256 * 4);
  gl.readPixels(0, 0, 256, 256, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
  let jumps = 0, peak = 0;
  const shades = new Set();
  for (let i = 0; i < pixels.length; i += 4) {
    for (const delta of [pixels[i], pixels[i+1]]) {
      if (delta > 1) jumps++;
      peak = Math.max(peak, delta);
    }
    shades.add(pixels[i+2]);
  }
  if (gl.getError() || shades.size < 128) throw Error('Invalid or flat noise field');
  if (jumps) throw Error(jumps + ' discontinuities, peak ' + peak + '/255');
  return {edges: pixels.length / 2, jumps, peak, shades: shades.size};
}

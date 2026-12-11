// Run on a disposable lobby tab after the WebGL background has loaded.
async function lobbyWorldRecoveryQA() {
  const canvas = document.querySelector('#lobby-world');
  const body = document.body;
  if (!canvas || !body.classList.contains('world-rendered')) throw Error('Wait for the background to render first');
  const gl = canvas.getContext('webgl');
  const extension = gl?.getExtension('WEBGL_lose_context');
  if (!extension) throw Error('Browser does not expose WEBGL_lose_context');

  const scene = body.dataset.world;
  const keys = Object.keys(canvas.dataset).filter(key => key.endsWith('Texture') && canvas.dataset[key] === 'ready');
  async function waitFor(condition, description) {
    const deadline = performance.now() + 30000;
    while (!condition()) {
      if (performance.now() >= deadline) throw Error(description);
      await new Promise(resolve => setTimeout(resolve, 50));
    }
  }

  for (let round = 0; round < 2; round++) {
    extension.loseContext();
    try {
      await waitFor(() => gl.isContextLost() && !body.classList.contains('world-rendered'), 'Fallback did not appear');
      if (keys.some(key => canvas.dataset[key] === 'ready')) throw Error('Old texture markers survived context loss');
    } finally {
      extension.restoreContext();
    }
    await waitFor(() => !gl.isContextLost() && body.classList.contains('world-rendered') &&
      keys.every(key => canvas.dataset[key] === 'ready'), 'Background or textures did not recover');
    if (body.dataset.world !== scene) throw Error('Recovery changed the scene');
  }
  return {scene, restoredTextures:keys, recoveryCycles:2};
}

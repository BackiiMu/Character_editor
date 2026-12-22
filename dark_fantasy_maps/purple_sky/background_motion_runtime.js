'use strict';
(() => {
  const canvas = document.getElementById('scene'), ctx = canvas.getContext('2d');
  const sky = PurpleSky.renderLayers();
  const architecture = CathedralArchitecture.render();
  function makeCanvas(width, height, colors, alphas) {
    const c = document.createElement('canvas'); c.width = width; c.height = height;
    const x = c.getContext('2d'), image = x.createImageData(width, height);
    for (let i = 0; i < colors.length; i++) {
      const col = colors[i], j = i * 4;
      image.data[j] = (col >>> 16) & 255;
      image.data[j + 1] = (col >>> 8) & 255;
      image.data[j + 2] = col & 255;
      image.data[j + 3] = alphas ? alphas[i] : 255;
    }
    x.putImageData(image, 0, 0);
    return c;
  }
  const base = makeCanvas(sky.width, sky.height, sky.base);
  const moon = makeCanvas(sky.width, sky.height, sky.moon.pixels, sky.moon.alpha);
  const clouds = makeCanvas(sky.width, sky.height, sky.clouds.pixels, sky.clouds.alpha);
  const ruins = makeCanvas(architecture.width, architecture.height, architecture.color, architecture.alpha);
  let pan = 0, pointer = 0;
  canvas.addEventListener('pointermove', e => {
    const box = canvas.getBoundingClientRect();
    pointer = ((e.clientX - box.left) / box.width - .5) * 2;
  });
  canvas.addEventListener('pointerleave', () => { pointer = 0 });
  function tick(now) {
    const seconds = now / 1000;
    pan += (pointer - pan) * .035;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(base, -20 + Math.sin(seconds * .07) * 2, 0, 1000, 480);
    ctx.drawImage(moon, -20 - pan * 3 + Math.sin(seconds * .13) * 3, 0, 1000, 480);
    ctx.drawImage(clouds, -20 - pan * 6 + Math.sin(seconds * .21) * 12, 0, 1000, 480);
    ctx.drawImage(ruins, -20 - pan * 13 + Math.sin(seconds * .11) * 5, 0, 1000, 480);
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();

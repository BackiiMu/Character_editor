'use strict';
(() => {
  const world = CathedralPlatforms;
  const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
  const status = document.getElementById('status');
  const keys = new Set();
  const sky = PurpleSky.renderLayers();
  const architecture = CathedralArchitecture.render();
  const foreground = world.render();
  function makeCanvas(width, height, colors, alphas, littleEndian = false) {
    const c = document.createElement('canvas'); c.width = width; c.height = height;
    const x = c.getContext('2d'), image = x.createImageData(width, height);
    for (let i = 0; i < colors.length; i++) {
      const col = colors[i], j = i * 4;
      image.data[j] = littleEndian ? col & 255 : (col >>> 16) & 255;
      image.data[j + 1] = (col >>> 8) & 255;
      image.data[j + 2] = littleEndian ? (col >>> 16) & 255 : col & 255;
      image.data[j + 3] = alphas ? alphas[i] : 255;
    }
    x.putImageData(image, 0, 0);
    return c;
  }
  const skyCanvas = makeCanvas(sky.width, sky.height, sky.base);
  const moonCanvas = makeCanvas(sky.width, sky.height, sky.moon.pixels, sky.moon.alpha);
  const cloudCanvas = makeCanvas(sky.width, sky.height, sky.clouds.pixels, sky.clouds.alpha);
  const architectureCanvas = makeCanvas(architecture.width, architecture.height, architecture.color, architecture.alpha);
  const fgCanvas = makeCanvas(foreground.width, foreground.height, foreground.pixels, foreground.alpha);
  const sprites = RUN_FRAMES.map(frame => {
    const r = PFX.posed({ ...PFX.STAND, ...frame });
    const colors = new Uint32Array(64 * 64), alphas = new Uint8Array(64 * 64);
    for (let i = 0; i < r.n; i++) {
      const x = 32 + r.xs[i], y = 56 + r.ys[i];
      if (x < 0 || x >= 64 || y < 0 || y >= 64) continue;
      const at = y * 64 + x;
      colors[at] = r.color[i]; alphas[at] = 255;
    }
    return makeCanvas(64, 64, colors, alphas, true);
  });
  let automatic = true, autoTime = 0, animationTime = 0, camera = 0;
  const player = { x: 40, y: 282, vy: 0, grounded: true, jumping: false };
  function updateStatus() {
    status.textContent = automatic ? '자동 달리기 재생 중' : '직접 조작 중';
    document.getElementById('mode').textContent = automatic ? '직접 조작' : '자동 재생';
  }
  function manualMode() {
    if (!automatic) return;
    automatic = false;
    player.vy = 0; player.grounded = !player.jumping;
    updateStatus();
  }
  function reset() {
    automatic = true; autoTime = 0; animationTime = 0; camera = 0;
    Object.assign(player, { x: 40, y: 282, vy: 0, grounded: true, jumping: false });
    keys.clear(); updateStatus(); draw();
  }
  function jump() {
    manualMode();
    if (player.grounded) { player.vy = -337; player.grounded = false; player.jumping = true; }
  }
  function stepManual(dt) {
    const axis = Number(keys.has('right')) - Number(keys.has('left'));
    player.x = Math.max(8, Math.min(world.WIDTH - 8, player.x + axis * 150 * dt));
    const oldY = player.y;
    player.vy = Math.min(600, player.vy + 760 * dt);
    player.y += player.vy * dt;
    player.grounded = false;
    if (player.vy >= 0) for (const s of world.solids) {
      if (player.x < s.x + 4 || player.x > s.x + s.w - 4) continue;
      if (oldY <= s.y + 4 && player.y >= s.y && player.y < s.y + 40) {
        player.y = s.y; player.vy = 0; player.grounded = true;
      }
    }
    player.jumping = !player.grounded;
    if (player.y > world.HEIGHT + 42) {
      Object.assign(player, { x: 40, y: 282, vy: 0, grounded: true, jumping: false });
      camera = 0;
    }
  }
  function draw() {
    const viewX = Math.round(camera);
    ctx.imageSmoothingEnabled = false;
    const skyX = Math.round(viewX * .04);
    const moonX = Math.round(viewX * .07);
    const cloudX = Math.max(0, Math.min(240, Math.round(viewX * .105 + 11 + Math.sin(animationTime * .22) * 11)));
    const architectureX = Math.round(viewX * 240 / (world.WIDTH - world.VIEW_W));
    ctx.drawImage(skyCanvas, skyX, 0, 720, 480, 0, 0, 480, 320);
    ctx.drawImage(moonCanvas, moonX, 0, 720, 480, 0, 0, 480, 320);
    ctx.drawImage(cloudCanvas, cloudX, 0, 720, 480, 0, 0, 480, 320);
    ctx.drawImage(architectureCanvas, architectureX, 0, 720, 480, 0, 0, 480, 320);
    ctx.drawImage(fgCanvas, viewX, 0, 480, 320, 0, 0, 480, 320);
    const x = Math.round(player.x - viewX), y = Math.round(player.y);
    if (!player.jumping) {
      ctx.fillStyle = 'rgba(10,8,15,.35)';
      ctx.fillRect(x - 10, y + 2, 20, 2);
      if (Math.floor(animationTime * 16) % 3 === 0) {
        ctx.fillStyle = '#9a899f';ctx.fillRect(x - 14, y - 4, 3, 2);
        ctx.fillStyle = '#64596f';ctx.fillRect(x - 19, y - 7, 2, 2);
      }
    }
    const moving = automatic || keys.has('left') || keys.has('right');
    const frame = player.jumping ? 1 : moving ? Math.floor(animationTime * 8) % sprites.length : 0;
    ctx.drawImage(sprites[frame], x - 32, y - 56);
  }
  function tick(now) {
    const dt = Math.min(.035, (now - (tick.last || now)) / 1000);
    tick.last = now; animationTime += dt;
    if (automatic) {
      autoTime += dt;
      if (autoTime >= world.duration) { autoTime %= world.duration; camera = 0; }
      Object.assign(player, world.autoPose(autoTime));
      player.grounded = !player.jumping;
    } else stepManual(dt);
    const desired = Math.max(0, Math.min(world.WIDTH - world.VIEW_W, player.x - 180));
    camera += (desired - camera) * Math.min(1, dt * 5);
    draw(); requestAnimationFrame(tick);
  }
  document.getElementById('mode').onclick = () => {
    if (automatic) manualMode(); else reset();
  };
  document.getElementById('restart').onclick = reset;
  const directions = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  document.addEventListener('keydown', e => {
    if (directions[e.code]) { e.preventDefault(); manualMode(); keys.add(directions[e.code]); }
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); if (!e.repeat) jump(); }
  });
  document.addEventListener('keyup', e => { if (directions[e.code]) keys.delete(directions[e.code]); });
  for (const [id, dir] of [['left', 'left'], ['right', 'right']]) {
    const button = document.getElementById(id);
    button.addEventListener('pointerdown', e => { e.preventDefault(); manualMode(); keys.add(dir); button.setPointerCapture(e.pointerId); });
    button.addEventListener('pointerup', () => keys.delete(dir));
    button.addEventListener('pointercancel', () => keys.delete(dir));
  }
  document.getElementById('jump').addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
  updateStatus(); draw(); requestAnimationFrame(tick);
})();

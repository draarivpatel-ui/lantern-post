import {
  WORLD,
  MEMORY_DEFS,
  LANTERN_DEFS,
  DOOR,
  clamp,
  nearestInteractable,
  seededUnit,
  isReadyForDoor
} from './engine.js';

const VIEW_WIDTH = 960;
const VIEW_HEIGHT = 540;
const HORIZON_Y = 330;

const HOUSE_SLOTS = Object.freeze([
  210, 680, 1190, 1710, 2240
]);

const TREE_SLOTS = Object.freeze([
  90, 520, 760, 1080, 1320, 1810, 2150, 2410, 2740
]);

export function createRenderer(canvas, options = {}) {
  const ctx = canvas.getContext('2d', { alpha: false });
  let reducedMotion = Boolean(options.reducedMotion);

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(320, Math.round((rect.width || VIEW_WIDTH) * ratio));
    const height = Math.max(180, Math.round((rect.height || VIEW_HEIGHT) * ratio));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
  }

  function setReducedMotion(value) {
    reducedMotion = Boolean(value);
  }

  function render(state, alpha = 1) {
    if (!ctx) {
      return;
    }
    resize();
    ctx.setTransform(canvas.width / VIEW_WIDTH, 0, 0, canvas.height / VIEW_HEIGHT, 0, 0);
    ctx.imageSmoothingEnabled = true;

    const playerX = state.player.prevX + (state.player.x - state.player.prevX) * alpha;
    const playerY = state.player.prevY + (state.player.y - state.player.prevY) * alpha;
    const cameraX = clamp(playerX - 410, 0, WORLD.width - VIEW_WIDTH);

    drawSky(ctx, state, cameraX);
    drawDistantHills(ctx, state, cameraX);
    drawDistantHouses(ctx, state, cameraX);

    ctx.save();
    ctx.translate(-cameraX, 0);
    drawGround(ctx, state, cameraX);
    drawFence(ctx, state);
    drawHouses(ctx, state);
    drawFinalHouse(ctx, state, reducedMotion);
    drawTrees(ctx, state);
    drawLanternGlowPools(ctx, state, reducedMotion);
    drawLanterns(ctx, state, reducedMotion);
    drawMemories(ctx, state, reducedMotion);
    drawInteractionRing(ctx, state, reducedMotion);
    drawPlayer(ctx, state, playerX, playerY, reducedMotion);
    ctx.restore();

    drawVignette(ctx);
    drawSnow(ctx, state, reducedMotion);
  }

  resize();
  return {
    render,
    resize,
    setReducedMotion,
    width: VIEW_WIDTH,
    height: VIEW_HEIGHT
  };
}

function drawSky(ctx, state, cameraX) {
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, '#111a38');
  gradient.addColorStop(0.42, '#263158');
  gradient.addColorStop(0.72, '#5a4360');
  gradient.addColorStop(1, '#9a684f');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  ctx.save();
  ctx.globalAlpha = 0.82;
  const moonX = 750 - cameraX * 0.035;
  const moonY = 76;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 8, moonX, moonY, 82);
  moonGlow.addColorStop(0, 'rgba(255,244,207,0.72)');
  moonGlow.addColorStop(0.32, 'rgba(255,223,165,0.18)');
  moonGlow.addColorStop(1, 'rgba(255,223,165,0)');
  ctx.fillStyle = moonGlow;
  ctx.fillRect(moonX - 90, moonY - 90, 180, 180);
  ctx.fillStyle = '#fff0c7';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 23, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(31,42,78,0.28)';
  ctx.beginPath();
  ctx.arc(moonX - 9, moonY - 5, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  for (let i = 0; i < 44; i += 1) {
    const base = seededUnit(state.seed, i + 200);
    const x = positiveModulo(i * 173 + base * 90 - cameraX * 0.08, VIEW_WIDTH + 80) - 40;
    const y = 18 + seededUnit(state.seed, i + 300) * 148;
    const twinkle = 0.28 + 0.34 * Math.sin(state.time * 0.9 + i);
    ctx.globalAlpha = clamp(twinkle, 0.1, 0.58);
    ctx.fillStyle = '#fff7dc';
    ctx.fillRect(x, y, 1.6, 1.6);
  }
  ctx.restore();
}

function drawDistantHills(ctx, state, cameraX) {
  ctx.save();
  ctx.translate(-cameraX * 0.14, 0);
  ctx.fillStyle = '#1b274a';
  ctx.beginPath();
  ctx.moveTo(-80, HORIZON_Y + 18);
  for (let x = -80; x <= WORLD.width + 300; x += 120) {
    const crest = HORIZON_Y - 32 - seededUnit(state.seed, Math.floor(x / 120) + 40) * 48;
    ctx.quadraticCurveTo(x + 55, crest, x + 120, HORIZON_Y + 16);
  }
  ctx.lineTo(WORLD.width + 300, VIEW_HEIGHT);
  ctx.lineTo(-80, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#263358';
  ctx.beginPath();
  ctx.moveTo(-120, HORIZON_Y + 42);
  for (let x = -120; x <= WORLD.width + 340; x += 160) {
    const crest = HORIZON_Y - 10 - seededUnit(state.seed, Math.floor(x / 160) + 80) * 36;
    ctx.quadraticCurveTo(x + 80, crest, x + 160, HORIZON_Y + 42);
  }
  ctx.lineTo(WORLD.width + 340, VIEW_HEIGHT);
  ctx.lineTo(-120, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawDistantHouses(ctx, state, cameraX) {
  ctx.save();
  ctx.translate(-cameraX * 0.34, 0);
  for (let i = 0; i < 24; i += 1) {
    const x = i * 178 + seededUnit(state.seed, i + 500) * 54 - 80;
    if (x < cameraX * 0.34 - 170 || x > cameraX * 0.34 + VIEW_WIDTH + 170) {
      continue;
    }
    const width = 76 + seededUnit(state.seed, i + 520) * 42;
    const height = 52 + seededUnit(state.seed, i + 540) * 34;
    const baseY = HORIZON_Y + 34 + seededUnit(state.seed, i + 560) * 16;
    ctx.fillStyle = i % 2 === 0 ? '#1a2340' : '#202a4b';
    ctx.fillRect(x, baseY - height, width, height);
    ctx.fillStyle = '#151d36';
    ctx.beginPath();
    ctx.moveTo(x - 8, baseY - height + 2);
    ctx.lineTo(x + width / 2, baseY - height - 30);
    ctx.lineTo(x + width + 8, baseY - height + 2);
    ctx.closePath();
    ctx.fill();
    for (let w = 0; w < 3; w += 1) {
      if (seededUnit(state.seed, i * 7 + w + 580) > 0.34) {
        ctx.fillStyle = 'rgba(255,190,95,0.68)';
        ctx.fillRect(x + 12 + w * 22, baseY - height + 18, 9, 13);
      }
    }
  }
  ctx.restore();
}

function drawGround(ctx, state, cameraX) {
  const snowGradient = ctx.createLinearGradient(0, HORIZON_Y, 0, WORLD.height);
  snowGradient.addColorStop(0, '#cbd5ef');
  snowGradient.addColorStop(0.45, '#eef2fb');
  snowGradient.addColorStop(1, '#b9c5df');
  ctx.fillStyle = snowGradient;
  ctx.fillRect(cameraX - 30, HORIZON_Y, VIEW_WIDTH + 60, WORLD.height - HORIZON_Y);

  ctx.save();
  ctx.fillStyle = 'rgba(164,177,207,0.46)';
  ctx.beginPath();
  ctx.moveTo(cameraX - 40, 500);
  for (let x = cameraX - 40; x < cameraX + VIEW_WIDTH + 80; x += 120) {
    ctx.quadraticCurveTo(x + 62, 472 + Math.sin(x * 0.013) * 10, x + 120, 500);
  }
  ctx.lineTo(cameraX + VIEW_WIDTH + 80, WORLD.height);
  ctx.lineTo(cameraX - 40, WORLD.height);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.42)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 70; i += 1) {
    const x = cameraX - 20 + positiveModulo(i * 131 + seededUnit(state.seed, i + 700) * 75, VIEW_WIDTH + 80);
    const y = 360 + seededUnit(state.seed, i + 730) * 210;
    ctx.globalAlpha = 0.14 + seededUnit(state.seed, i + 760) * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 8 + seededUnit(state.seed, i + 790) * 18, y - 1);
    ctx.stroke();
  }
  ctx.restore();
}

function drawFence(ctx, state) {
  ctx.save();
  ctx.strokeStyle = '#596076';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let x = 30; x < WORLD.width; x += 86) {
    if (Math.abs(x - DOOR.x) < 130) {
      continue;
    }
    const lean = (seededUnit(state.seed, Math.floor(x) + 810) - 0.5) * 5;
    ctx.beginPath();
    ctx.moveTo(x + lean, 365);
    ctx.lineTo(x - lean, 404);
    ctx.stroke();
  }
  ctx.strokeStyle = '#6c7287';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 377);
  ctx.lineTo(WORLD.width, 377);
  ctx.moveTo(0, 392);
  ctx.lineTo(WORLD.width, 392);
  ctx.stroke();
  ctx.restore();
}

function drawHouses(ctx, state) {
  for (let i = 0; i < HOUSE_SLOTS.length; i += 1) {
    const x = HOUSE_SLOTS[i];
    const width = 168 + seededUnit(state.seed, i + 900) * 34;
    const height = 112 + seededUnit(state.seed, i + 920) * 28;
    const baseY = 382;
    const bodyColors = ['#57445d', '#4c536f', '#634b52', '#485a67', '#5c536e'];
    const roofColors = ['#2c2944', '#332f4c', '#3a2d43', '#29354b', '#332b48'];
    drawHouse(ctx, {
      x,
      baseY,
      width,
      height,
      body: bodyColors[i % bodyColors.length],
      roof: roofColors[i % roofColors.length],
      seed: state.seed + i * 31,
      finalHouse: false
    });
  }
}

function drawFinalHouse(ctx, state, reducedMotion = false) {
  drawHouse(ctx, {
    x: DOOR.x,
    baseY: 388,
    width: 238,
    height: 152,
    body: '#674c58',
    roof: '#362a47',
    seed: state.seed + 991,
    finalHouse: true,
    ready: isReadyForDoor(state)
  });

  ctx.save();
  if (isReadyForDoor(state)) {
    const pulse = reducedMotion ? 0.55 : 0.55 + Math.sin(state.time * 2.4) * 0.15;
    const glow = ctx.createRadialGradient(DOOR.x, DOOR.y - 28, 12, DOOR.x, DOOR.y - 28, 128);
    glow.addColorStop(0, `rgba(255,211,126,${pulse})`);
    glow.addColorStop(1, 'rgba(255,211,126,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(DOOR.x - 130, DOOR.y - 150, 260, 220);
  }
  ctx.fillStyle = '#3d2435';
  roundRect(ctx, DOOR.x - 29, DOOR.y - 82, 58, 86, 7);
  ctx.fill();
  ctx.fillStyle = isReadyForDoor(state) ? '#ffd27d' : '#7d5f58';
  roundRect(ctx, DOOR.x - 21, DOOR.y - 73, 42, 70, 5);
  ctx.fill();
  ctx.fillStyle = '#2b1930';
  ctx.beginPath();
  ctx.arc(DOOR.x + 12, DOOR.y - 37, 3.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f3eef4';
  ctx.fillRect(DOOR.x - 39, DOOR.y + 2, 78, 7);
  ctx.restore();
}

function drawHouse(ctx, config) {
  const left = config.x - config.width / 2;
  const top = config.baseY - config.height;
  ctx.save();

  ctx.fillStyle = 'rgba(20,25,45,0.22)';
  ctx.beginPath();
  ctx.ellipse(config.x, config.baseY + 7, config.width * 0.56, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = config.body;
  roundRect(ctx, left, top, config.width, config.height, 4);
  ctx.fill();

  ctx.fillStyle = config.roof;
  ctx.beginPath();
  ctx.moveTo(left - 18, top + 8);
  ctx.lineTo(config.x, top - 48);
  ctx.lineTo(left + config.width + 18, top + 8);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#e6ecfa';
  ctx.beginPath();
  ctx.moveTo(left - 12, top + 4);
  ctx.lineTo(config.x, top - 43);
  ctx.lineTo(left + config.width + 12, top + 4);
  ctx.lineTo(left + config.width + 4, top + 9);
  ctx.lineTo(config.x, top - 34);
  ctx.lineTo(left - 4, top + 9);
  ctx.closePath();
  ctx.fill();

  const chimneyX = left + config.width * 0.72;
  ctx.fillStyle = '#3a2e45';
  ctx.fillRect(chimneyX, top - 48, 22, 46);
  ctx.fillStyle = '#eef2fb';
  ctx.fillRect(chimneyX - 3, top - 51, 28, 7);

  const rows = config.finalHouse ? 2 : 1;
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      if ((!config.finalHouse && col === 1) || (config.finalHouse && row === 1 && col === 1)) {
        continue;
      }
      const wx = left + 24 + col * ((config.width - 52) / 2);
      const wy = top + 28 + row * 50;
      const lit = seededUnit(config.seed, row * 9 + col + 10) > 0.22;
      drawWindow(ctx, wx, wy, lit, config.finalHouse);
    }
  }

  if (!config.finalHouse) {
    ctx.fillStyle = '#342539';
    roundRect(ctx, config.x - 18, config.baseY - 58, 36, 58, 5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,190,95,0.42)';
    ctx.fillRect(config.x - 11, config.baseY - 47, 22, 8);
  }

  ctx.restore();
}

function drawWindow(ctx, x, y, lit, large) {
  const width = large ? 24 : 20;
  const height = large ? 28 : 24;
  ctx.save();
  ctx.fillStyle = lit ? '#f5b85f' : '#25304d';
  roundRect(ctx, x, y, width, height, 3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30,31,53,0.72)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + width / 2 - 0.5, y + 1, 1, height - 2);
  ctx.strokeRect(x + 1, y + height / 2 - 0.5, width - 2, 1);
  if (lit) {
    const glow = ctx.createRadialGradient(x + width / 2, y + height / 2, 2, x + width / 2, y + height / 2, 34);
    glow.addColorStop(0, 'rgba(255,193,98,0.32)');
    glow.addColorStop(1, 'rgba(255,193,98,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 24, y - 24, width + 48, height + 48);
  }
  ctx.restore();
}

function drawTrees(ctx, state) {
  for (let i = 0; i < TREE_SLOTS.length; i += 1) {
    const x = TREE_SLOTS[i];
    const scale = 0.78 + seededUnit(state.seed, i + 1000) * 0.46;
    const baseY = 398 + seededUnit(state.seed, i + 1020) * 18;
    ctx.save();
    ctx.translate(x, baseY);
    ctx.scale(scale, scale);
    ctx.fillStyle = '#3d3042';
    ctx.fillRect(-5, -50, 10, 55);
    const layers = [
      { y: -44, width: 64, height: 46 },
      { y: -72, width: 52, height: 42 },
      { y: -97, width: 39, height: 36 }
    ];
    for (const layer of layers) {
      ctx.fillStyle = '#1f4b4d';
      ctx.beginPath();
      ctx.moveTo(-layer.width / 2, layer.y + layer.height);
      ctx.lineTo(0, layer.y);
      ctx.lineTo(layer.width / 2, layer.y + layer.height);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = 'rgba(239,244,252,0.78)';
      ctx.beginPath();
      ctx.moveTo(-layer.width * 0.32, layer.y + layer.height * 0.42);
      ctx.lineTo(0, layer.y + 4);
      ctx.lineTo(layer.width * 0.3, layer.y + layer.height * 0.43);
      ctx.lineTo(layer.width * 0.18, layer.y + layer.height * 0.51);
      ctx.lineTo(0, layer.y + layer.height * 0.24);
      ctx.lineTo(-layer.width * 0.2, layer.y + layer.height * 0.5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawLanternGlowPools(ctx, state, reducedMotion = false) {
  for (let i = 0; i < LANTERN_DEFS.length; i += 1) {
    const lantern = LANTERN_DEFS[i];
    const lit = state.lanterns[lantern.id]?.lit;
    const active = state.activeLantern === lantern.id;
    if (!lit && !active) {
      continue;
    }
    const intensity = lit ? 0.44 : 0.22;
    const pulse = reducedMotion ? 1 : 1 + Math.sin(state.time * 2.2 + i) * 0.04;
    const glow = ctx.createRadialGradient(lantern.x, lantern.y + 22, 8, lantern.x, lantern.y + 22, 128 * pulse);
    glow.addColorStop(0, `rgba(255,190,94,${intensity})`);
    glow.addColorStop(0.42, `rgba(255,165,79,${intensity * 0.42})`);
    glow.addColorStop(1, 'rgba(255,165,79,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(lantern.x, lantern.y + 28, 132 * pulse, 38 * pulse, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLanterns(ctx, state, reducedMotion = false) {
  for (let i = 0; i < LANTERN_DEFS.length; i += 1) {
    const lantern = LANTERN_DEFS[i];
    const lit = state.lanterns[lantern.id]?.lit;
    ctx.save();
    ctx.translate(lantern.x, lantern.y);

    ctx.strokeStyle = '#332d3e';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 28);
    ctx.lineTo(0, -82);
    ctx.quadraticCurveTo(4, -101, 28, -98);
    ctx.stroke();

    ctx.fillStyle = '#2a2638';
    ctx.beginPath();
    ctx.arc(0, 28, 8, 0, Math.PI * 2);
    ctx.fill();

    const sway = reducedMotion ? 0 : Math.sin(state.time * 1.4 + i * 1.7) * (lit ? 2.2 : 1.1);
    ctx.translate(28 + sway, -78);
    ctx.strokeStyle = '#241f31';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, -4);
    ctx.stroke();

    if (lit) {
      const halo = ctx.createRadialGradient(0, 14, 3, 0, 14, 54);
      halo.addColorStop(0, 'rgba(255,213,132,0.72)');
      halo.addColorStop(0.55, 'rgba(255,174,84,0.2)');
      halo.addColorStop(1, 'rgba(255,174,84,0)');
      ctx.fillStyle = halo;
      ctx.fillRect(-55, -38, 110, 110);
    }

    ctx.fillStyle = lit ? '#ffd899' : '#64576a';
    roundRect(ctx, -16, -4, 32, 42, 9);
    ctx.fill();
    ctx.strokeStyle = lit ? '#9f6747' : '#3c3548';
    ctx.lineWidth = 2;
    roundRect(ctx, -16, -4, 32, 42, 9);
    ctx.stroke();
    ctx.strokeStyle = lit ? 'rgba(142,83,48,0.62)' : 'rgba(38,33,49,0.72)';
    ctx.beginPath();
    ctx.moveTo(-8, -1);
    ctx.lineTo(-8, 35);
    ctx.moveTo(0, -2);
    ctx.lineTo(0, 37);
    ctx.moveTo(8, -1);
    ctx.lineTo(8, 35);
    ctx.stroke();
    ctx.fillStyle = lit ? '#fff0bd' : '#322d40';
    ctx.beginPath();
    ctx.ellipse(0, 17, 5, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

function drawMemories(ctx, state, reducedMotion = false) {
  for (let i = 0; i < MEMORY_DEFS.length; i += 1) {
    const memory = MEMORY_DEFS[i];
    if (state.memories[memory.id]?.collected) {
      continue;
    }
    const bob = reducedMotion ? 0 : Math.sin(state.time * 2 + i * 1.4) * 3;
    const x = memory.x;
    const y = memory.y + bob;

    ctx.save();
    const glow = ctx.createRadialGradient(x, y, 3, x, y, 48);
    glow.addColorStop(0, hexToRgba(memory.color, 0.52));
    glow.addColorStop(1, hexToRgba(memory.color, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(x - 50, y - 50, 100, 100);
    ctx.translate(x, y);

    if (memory.id === 'recipe') {
      drawRecipeCard(ctx, memory.color);
    } else if (memory.id === 'seeds') {
      drawSeedPacket(ctx, memory.color);
    } else if (memory.id === 'radio') {
      drawRadioTune(ctx, memory.color, state.time);
    } else {
      drawPorchKey(ctx, memory.color);
    }
    ctx.restore();
  }
}

function drawRecipeCard(ctx, color) {
  ctx.fillStyle = '#fff1cf';
  roundRect(ctx, -17, -13, 34, 26, 3);
  ctx.fill();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  roundRect(ctx, -17, -13, 34, 26, 3);
  ctx.stroke();
  ctx.strokeStyle = '#6f83a7';
  ctx.lineWidth = 1;
  for (let y = -5; y <= 7; y += 6) {
    ctx.beginPath();
    ctx.moveTo(-10, y);
    ctx.lineTo(11, y);
    ctx.stroke();
  }
  ctx.fillStyle = '#b65455';
  ctx.beginPath();
  ctx.arc(9, -7, 3, 0, Math.PI * 2);
  ctx.fill();
}

function drawSeedPacket(ctx, color) {
  ctx.fillStyle = '#e9d39a';
  roundRect(ctx, -14, -17, 28, 34, 3);
  ctx.fill();
  ctx.strokeStyle = '#876d4d';
  ctx.lineWidth = 2;
  roundRect(ctx, -14, -17, 28, 34, 3);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, -3, 6, 9, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#4f7b4a';
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.quadraticCurveTo(2, 0, 0, -8);
  ctx.stroke();
}

function drawRadioTune(ctx, color, time) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i += 1) {
    const radius = 8 + positiveModulo(time * 13 + i * 9, 27);
    ctx.globalAlpha = 1 - radius / 38;
    ctx.beginPath();
    ctx.arc(0, 0, radius, -0.9, 0.9);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#5e536b';
  roundRect(ctx, -16, -10, 28, 20, 4);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(-5, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d7e2ff';
  ctx.beginPath();
  ctx.moveTo(5, -4);
  ctx.lineTo(10, -4);
  ctx.moveTo(5, 1);
  ctx.lineTo(10, 1);
  ctx.moveTo(5, 6);
  ctx.lineTo(10, 6);
  ctx.stroke();
}

function drawPorchKey(ctx, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(-8, -2, 8, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -2);
  ctx.lineTo(19, -2);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(12, -2);
  ctx.lineTo(12, 6);
  ctx.moveTo(18, -2);
  ctx.lineTo(18, 5);
  ctx.stroke();
}

function drawInteractionRing(ctx, state, reducedMotion = false) {
  const target = nearestInteractable(state);
  if (!target) {
    return;
  }
  const pulse = reducedMotion ? 1 : 1 + Math.sin(state.time * 4) * 0.06;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,238,177,0.88)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 6]);
  ctx.beginPath();
  ctx.ellipse(target.x, target.y + 15, 36 * pulse, 14 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,238,177,0.92)';
  ctx.beginPath();
  ctx.arc(target.x, target.y - 34 - (reducedMotion ? 0 : Math.sin(state.time * 3) * 3), 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPlayer(ctx, state, x, y, reducedMotion = false) {
  const player = state.player;
  const walkCycle = player.moving && !reducedMotion ? Math.sin(state.time * 10) : 0;
  const bob = reducedMotion ? 0 : player.moving ? Math.abs(walkCycle) * -2 : Math.sin(state.time * 1.8) * 0.7;

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.scale(player.facing, 1);

  ctx.fillStyle = 'rgba(30,35,55,0.28)';
  ctx.beginPath();
  ctx.ellipse(0, 25 - bob, 23, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  if (player.moving) {
    ctx.fillStyle = 'rgba(112,124,158,0.32)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.ellipse(-player.facing * (18 + i * 15), 24 - bob + (i % 2) * 3, 6, 2.6, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  ctx.strokeStyle = '#2c2639';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-6, 10);
  ctx.lineTo(-8 + walkCycle * 4, 25);
  ctx.moveTo(7, 10);
  ctx.lineTo(9 - walkCycle * 4, 25);
  ctx.stroke();

  ctx.fillStyle = '#6e314b';
  ctx.beginPath();
  ctx.moveTo(-17, -14);
  ctx.quadraticCurveTo(-15, 12, -9, 16);
  ctx.lineTo(10, 16);
  ctx.quadraticCurveTo(17, 10, 15, -14);
  ctx.quadraticCurveTo(0, -24, -17, -14);
  ctx.fill();

  ctx.fillStyle = '#e7b982';
  ctx.beginPath();
  ctx.arc(0, -27, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#463047';
  ctx.beginPath();
  ctx.arc(0, -31, 13, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-13, -33, 26, 7);

  ctx.fillStyle = '#f4c04f';
  ctx.fillRect(-14, -18, 28, 6);
  ctx.fillRect(7, -14, 6, 20);

  ctx.strokeStyle = '#6e314b';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(-13, -9);
  ctx.lineTo(-23, 4 + walkCycle * 2);
  ctx.moveTo(13, -9);
  ctx.lineTo(22, 2 - walkCycle * 2);
  ctx.stroke();

  ctx.fillStyle = '#2d2638';
  ctx.beginPath();
  ctx.arc(4, -28, 1.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(95,55,64,0.75)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(4, -23, 4, 0.15, Math.PI - 0.35);
  ctx.stroke();

  ctx.restore();
}

function drawSnow(ctx, state, reducedMotion) {
  const count = reducedMotion ? 44 : 132;
  ctx.save();
  for (let i = 0; i < count; i += 1) {
    const depth = seededUnit(state.seed, i + 1200);
    const speed = reducedMotion ? 4 + depth * 5 : 15 + depth * 28;
    const drift = reducedMotion ? 0 : Math.sin(state.time * (0.7 + depth) + i) * (8 + depth * 18);
    const size = 0.8 + depth * 2.4;
    const x = positiveModulo(i * 83 + depth * 260 + drift, VIEW_WIDTH + 30) - 15;
    const y = positiveModulo(i * 47 + state.time * speed + depth * 180, VIEW_HEIGHT + 30) - 15;
    ctx.globalAlpha = 0.3 + depth * 0.58;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawVignette(ctx) {
  const gradient = ctx.createRadialGradient(
    VIEW_WIDTH / 2,
    VIEW_HEIGHT / 2,
    VIEW_HEIGHT * 0.34,
    VIEW_WIDTH / 2,
    VIEW_HEIGHT / 2,
    VIEW_WIDTH * 0.72
  );
  gradient.addColorStop(0, 'rgba(9,12,26,0)');
  gradient.addColorStop(1, 'rgba(9,12,26,0.32)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
}

function roundRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function positiveModulo(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function hexToRgba(hex, alpha) {
  const value = hex.replace('#', '');
  const r = parseInt(value.slice(0, 2), 16);
  const g = parseInt(value.slice(2, 4), 16);
  const b = parseInt(value.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

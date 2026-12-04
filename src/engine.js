export const WORLD = Object.freeze({
  width: 2840,
  height: 620,
  minX: 72,
  maxX: 2768,
  minY: 386,
  maxY: 522,
  playerSpeed: 105,
  interactRadius: 78,
  doorRadius: 92,
  fixedStep: 1 / 60,
  targetMinutes: 4
});

export const MEMORY_DEFS = Object.freeze([
  Object.freeze({
    id: 'recipe',
    name: 'Recipe card',
    x: 330,
    y: 444,
    lanternId: 'lantern-recipe',
    color: '#ffd28a',
    title: 'The recipe card',
    text: 'A small card rests beneath the snow, its corners softened by years of use. The handwriting is careful and blue: cinnamon first, patience always, and enough sweet dough to share with whoever comes in from the cold.',
    giftLine: 'A recipe written in careful blue ink'
  }),
  Object.freeze({
    id: 'seeds',
    name: 'Garden seed packet',
    x: 860,
    y: 424,
    lanternId: 'lantern-seeds',
    color: '#bde39a',
    title: 'The seed packet',
    text: 'Inside the little paper packet, tomorrow is sleeping quietly. You remember spring hands in the soil, a row of green shoots, and the promise that even the coldest season is only waiting to bloom.',
    giftLine: 'A packet of seeds saved for spring'
  }),
  Object.freeze({
    id: 'radio',
    name: 'Old radio tune',
    x: 1390,
    y: 452,
    lanternId: 'lantern-radio',
    color: '#9fc7ff',
    title: 'The old radio tune',
    text: 'Somewhere behind a frosted window, a radio hums a tune you almost know. It is the song that filled the kitchen while snow tapped the glass and everyone pretended not to watch the rising bread.',
    giftLine: 'A tune carried through a frosted window'
  }),
  Object.freeze({
    id: 'key',
    name: 'Porch light key',
    x: 1920,
    y: 430,
    lanternId: 'lantern-key',
    color: '#f7a8b8',
    title: 'The porch light key',
    text: 'The brass key is warm in your mitten, as if someone kept it close for years. It fits every door that ever mattered: the one you ran through as a child, and the one still glowing at the end of the lane.',
    giftLine: 'A brass key that remembers every door'
  })
]);

export const LANTERN_DEFS = Object.freeze([
  Object.freeze({
    id: 'lantern-recipe',
    memoryId: 'recipe',
    name: 'First paper lantern',
    x: 460,
    y: 424,
    text: 'The paper lantern opens like a small sunrise. Cinnamon and ink drift into the amber light, and the first stretch of path glows beneath your boots.'
  }),
  Object.freeze({
    id: 'lantern-seeds',
    memoryId: 'seeds',
    name: 'Second paper lantern',
    x: 990,
    y: 414,
    text: 'The second lantern lifts with a rustle of paper. Inside its glow you can almost see green stems leaning toward spring, patient and unafraid.'
  }),
  Object.freeze({
    id: 'lantern-radio',
    memoryId: 'radio',
    name: 'Third paper lantern',
    x: 1520,
    y: 432,
    text: 'The third lantern trembles at a familiar note. For one bright moment the whole neighborhood seems to hum along, every window keeping time.'
  }),
  Object.freeze({
    id: 'lantern-key',
    memoryId: 'key',
    name: 'Fourth paper lantern',
    x: 2050,
    y: 418,
    text: 'The final path lantern blooms gold. The brass key answers with a tiny shine, pointing the way to the last warm doorstep.'
  })
]);

export const DOOR = Object.freeze({
  x: 2570,
  y: 420,
  name: 'Final doorstep'
});

export const FINALE_STEPS = Object.freeze([
  Object.freeze({
    title: 'The last doorstep',
    text: 'Snow settles softly around the porch. Four lanterns behind you hold their amber light, and the door ahead seems to be listening.'
  }),
  Object.freeze({
    title: 'Folding the paper frame',
    text: 'You fold the keepsake lantern with careful hands. Each crease remembers the walk, the cold air, and the warmth waiting inside.'
  }),
  Object.freeze({
    title: 'Placing the memories',
    text: 'The recipe, the seeds, the tune, and the key slide into four glowing windows. Nothing is locked away. Everything is ready to be shared.'
  }),
  Object.freeze({
    title: 'Writing the dedication',
    text: 'You write the name of the person this gift was always meant for. The ink shines for a moment, steady as a porch light.'
  }),
  Object.freeze({
    title: 'Lighting the keepsake',
    text: 'The little lantern card wakes in your hands. It does not need a flame. It is lit by every memory you carried through the snow.'
  })
]);

const HTML_ENTITIES = Object.freeze({
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;'
});

export function sanitizeText(value, maxLength = 120) {
  const raw = value == null ? '' : String(value);
  const withoutControls = raw
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .replace(/\r\n?/g, '\n');
  const normalized = withoutControls
    .split('\n')
    .map((line) => line.replace(/[\t ]+/g, ' ').trimEnd())
    .join('\n')
    .trim();
  return Array.from(normalized).slice(0, maxLength).join('');
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ENTITIES[character]);
}

export function normalizeSeed(seed) {
  const numeric = Number(seed);
  if (!Number.isFinite(numeric)) {
    return 20261218;
  }
  return (Math.abs(Math.floor(numeric)) >>> 0) || 20261218;
}

export function seededUnit(seed, index) {
  let value = (normalizeSeed(seed) + Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  value ^= value >>> 16;
  value = Math.imul(value, 0x7feb352d);
  value ^= value >>> 15;
  value = Math.imul(value, 0x846ca68b);
  value ^= value >>> 16;
  return (value >>> 0) / 4294967296;
}

export function createGame(options = {}) {
  const recipient = sanitizeText(options.recipient ?? 'Grandma', 48) || 'Grandma';
  const dedication = sanitizeText(
    options.dedication ?? 'For all the winters you made warm, this little light is for you.',
    220
  ) || 'For all the winters you made warm, this little light is for you.';
  const sender = sanitizeText(options.sender ?? 'With love', 48) || 'With love';
  const memories = {};
  const lanterns = {};

  for (const memory of MEMORY_DEFS) {
    memories[memory.id] = {
      collected: false,
      collectedAt: null
    };
  }

  for (const lantern of LANTERN_DEFS) {
    lanterns[lantern.id] = {
      lit: false,
      litAt: null
    };
  }

  return {
    version: 1,
    seed: normalizeSeed(options.seed),
    time: 0,
    tick: 0,
    phase: 'title',
    player: {
      x: 124,
      y: 456,
      prevX: 124,
      prevY: 456,
      vx: 0,
      vy: 0,
      facing: 1,
      moving: false
    },
    inputWasDown: false,
    memories,
    lanterns,
    activeMemory: null,
    activeLantern: null,
    finaleIndex: 0,
    recipient,
    dedication,
    sender,
    messages: [],
    completedAt: null,
    stats: {
      interactions: 0,
      distance: 0
    }
  };
}

export function personalizeGame(state, personalization = {}) {
  state.recipient = sanitizeText(personalization.recipient ?? state.recipient, 48) || state.recipient || 'Grandma';
  state.dedication = sanitizeText(personalization.dedication ?? state.dedication, 220) || state.dedication;
  state.sender = sanitizeText(personalization.sender ?? state.sender, 48) || state.sender || 'With love';
  return state;
}

export function startGame(state) {
  if (state.phase !== 'title') {
    return state;
  }
  state.phase = 'playing';
  state.time = 0;
  state.messages = [];
  addMessage(state, 'Follow the snowy lane and look for the first warm glimmer.', 5.5);
  return state;
}

export function normalizeInput(input = {}) {
  return {
    left: Boolean(input.left),
    right: Boolean(input.right),
    up: Boolean(input.up),
    down: Boolean(input.down),
    interact: Boolean(input.interact)
  };
}

export function stepGame(state, rawInput = {}, dt = WORLD.fixedStep) {
  const input = normalizeInput(rawInput);
  const interactPressed = input.interact && !state.inputWasDown;
  state.inputWasDown = input.interact;

  const step = Math.min(Math.max(Number(dt) || 0, 0), 0.1);
  state.time += step;
  state.tick += 1;

  expireMessages(state);

  if (interactPressed) {
    state.stats.interactions += 1;
    handleInteraction(state);
  }

  if (state.phase === 'playing') {
    updatePlayer(state, input, step);
  } else {
    state.player.vx = 0;
    state.player.vy = 0;
    state.player.moving = false;
  }

  return state;
}

function updatePlayer(state, input, dt) {
  const player = state.player;
  player.prevX = player.x;
  player.prevY = player.y;

  let dx = 0;
  let dy = 0;
  if (input.left) dx -= 1;
  if (input.right) dx += 1;
  if (input.up) dy -= 1;
  if (input.down) dy += 1;

  if (dx !== 0 || dy !== 0) {
    const length = Math.hypot(dx, dy);
    dx /= length;
    dy /= length;
    player.vx = dx * WORLD.playerSpeed;
    player.vy = dy * WORLD.playerSpeed * 0.78;
    player.x = clamp(player.x + player.vx * dt, WORLD.minX, WORLD.maxX);
    player.y = clamp(player.y + player.vy * dt, WORLD.minY, WORLD.maxY);
    player.facing = dx < 0 ? -1 : dx > 0 ? 1 : player.facing;
    player.moving = true;
    state.stats.distance += Math.hypot(player.x - player.prevX, player.y - player.prevY);
  } else {
    player.vx = 0;
    player.vy = 0;
    player.moving = false;
  }
}

function handleInteraction(state) {
  if (state.phase === 'title') {
    startGame(state);
    return;
  }

  if (state.phase === 'memory') {
    closeMemory(state);
    return;
  }

  if (state.phase === 'lantern') {
    closeLantern(state);
    return;
  }

  if (state.phase === 'finale') {
    advanceFinale(state);
    return;
  }

  if (state.phase === 'complete') {
    addMessage(state, 'The keepsake is glowing. You can replay the walk whenever you like.', 4);
    return;
  }

  const target = nearestInteractable(state);
  if (!target) {
    addMessage(state, 'Walk close to a glimmer, lantern, or doorway, then interact.', 3.2);
    return;
  }

  if (target.type === 'memory') {
    openMemory(state, target.id);
    return;
  }

  if (target.type === 'lantern') {
    openLantern(state, target.id);
    return;
  }

  if (target.type === 'door') {
    tryDoor(state);
  }
}

function openMemory(state, memoryId) {
  const memory = getMemoryDef(memoryId);
  state.activeMemory = memoryId;
  state.activeLantern = null;
  state.phase = 'memory';
  if (!state.memories[memoryId].collected) {
    state.memories[memoryId].collected = true;
    state.memories[memoryId].collectedAt = state.time;
  }
  addMessage(state, `${memory.name} added to your satchel.`, 3.6);
}

function closeMemory(state) {
  const memoryId = state.activeMemory;
  state.activeMemory = null;
  state.phase = 'playing';
  if (memoryId) {
    const memory = getMemoryDef(memoryId);
    const lantern = getLanternDef(memory.lanternId);
    addMessage(state, `Carry it to the ${lantern.name.toLowerCase()}.`, 4.2);
  }
}

function openLantern(state, lanternId) {
  const lantern = getLanternDef(lanternId);
  const memoryState = state.memories[lantern.memoryId];
  if (!memoryState || !memoryState.collected) {
    const memory = getMemoryDef(lantern.memoryId);
    addMessage(state, `This lantern is waiting for the ${memory.name.toLowerCase()} first.`, 4);
    return;
  }
  if (state.lanterns[lanternId].lit) {
    addMessage(state, 'This lantern is already glowing brightly.', 3);
    return;
  }
  state.activeLantern = lanternId;
  state.activeMemory = null;
  state.phase = 'lantern';
}

function closeLantern(state) {
  const lanternId = state.activeLantern;
  state.activeLantern = null;
  state.phase = 'playing';
  if (!lanternId) {
    return;
  }
  if (!state.lanterns[lanternId].lit) {
    state.lanterns[lanternId].lit = true;
    state.lanterns[lanternId].litAt = state.time;
  }
  const litCount = getProgress(state).litCount;
  if (litCount === LANTERN_DEFS.length) {
    addMessage(state, 'All four lanterns are lit. The final doorstep is glowing ahead.', 5);
  } else {
    addMessage(state, `${litCount} of ${LANTERN_DEFS.length} lanterns now light the lane.`, 3.8);
  }
}

function tryDoor(state) {
  if (!isReadyForDoor(state)) {
    const progress = getProgress(state);
    const remainingMemories = MEMORY_DEFS.length - progress.collectedCount;
    const remainingLanterns = LANTERN_DEFS.length - progress.litCount;
    addMessage(
      state,
      `The door stays quiet. ${remainingMemories} memories and ${remainingLanterns} lanterns still need care.`,
      4.5
    );
    return;
  }
  state.phase = 'finale';
  state.finaleIndex = 0;
  state.activeMemory = null;
  state.activeLantern = null;
}

function advanceFinale(state) {
  if (state.finaleIndex < FINALE_STEPS.length - 1) {
    state.finaleIndex += 1;
    return;
  }
  state.phase = 'complete';
  state.completedAt = state.time;
  addMessage(state, 'LanternPost complete. The gift is ready.', 6);
}

function addMessage(state, text, duration = 3.5) {
  state.messages.push({
    text: sanitizeText(text, 180),
    until: state.time + duration
  });
  if (state.messages.length > 4) {
    state.messages.splice(0, state.messages.length - 4);
  }
}

function expireMessages(state) {
  state.messages = state.messages.filter((message) => message.until > state.time);
}

export function getMemoryDef(memoryId) {
  return MEMORY_DEFS.find((memory) => memory.id === memoryId) || null;
}

export function getLanternDef(lanternId) {
  return LANTERN_DEFS.find((lantern) => lantern.id === lanternId) || null;
}

export function getProgress(state) {
  const collectedCount = MEMORY_DEFS.filter((memory) => state.memories[memory.id]?.collected).length;
  const litCount = LANTERN_DEFS.filter((lantern) => state.lanterns[lantern.id]?.lit).length;
  const totalTasks = MEMORY_DEFS.length + LANTERN_DEFS.length + 1;
  const completeTasks = collectedCount + litCount + (state.phase === 'complete' ? 1 : 0);
  return {
    collectedCount,
    litCount,
    totalMemories: MEMORY_DEFS.length,
    totalLanterns: LANTERN_DEFS.length,
    percent: Math.round((completeTasks / totalTasks) * 100)
  };
}

export function isReadyForDoor(state) {
  const progress = getProgress(state);
  return progress.collectedCount === MEMORY_DEFS.length && progress.litCount === LANTERN_DEFS.length;
}

export function nearestInteractable(state) {
  if (state.phase !== 'playing') {
    return null;
  }
  const candidates = [];

  for (const memory of MEMORY_DEFS) {
    if (!state.memories[memory.id].collected) {
      candidates.push({
        type: 'memory',
        id: memory.id,
        x: memory.x,
        y: memory.y,
        label: memory.name,
        priority: 1,
        radius: WORLD.interactRadius
      });
    }
  }

  for (const lantern of LANTERN_DEFS) {
    if (!state.lanterns[lantern.id].lit) {
      const memoryReady = state.memories[lantern.memoryId]?.collected;
      candidates.push({
        type: 'lantern',
        id: lantern.id,
        x: lantern.x,
        y: lantern.y,
        label: lantern.name,
        priority: memoryReady ? 2 : 3,
        radius: WORLD.interactRadius
      });
    }
  }

  candidates.push({
    type: 'door',
    id: 'door',
    x: DOOR.x,
    y: DOOR.y,
    label: DOOR.name,
    priority: 4,
    radius: WORLD.doorRadius
  });

  const px = state.player.x;
  const py = state.player.y;
  return candidates
    .map((candidate) => ({
      ...candidate,
      distance: Math.hypot(candidate.x - px, candidate.y - py)
    }))
    .filter((candidate) => candidate.distance <= candidate.radius)
    .sort((a, b) => a.priority - b.priority || a.distance - b.distance)[0] || null;
}

export function getInteractionHint(state) {
  const target = nearestInteractable(state);
  if (!target) {
    return 'WASD or arrows to walk. Space or Enter to interact.';
  }
  if (target.type === 'memory') {
    return `Interact to pick up the ${target.label.toLowerCase()}.`;
  }
  if (target.type === 'lantern') {
    return `Interact to tend the ${target.label.toLowerCase()}.`;
  }
  return 'Interact at the final doorstep.';
}

export function getObjective(state) {
  if (state.phase === 'title') {
    return 'Personalize the gift, then begin the lantern walk.';
  }
  if (state.phase === 'memory') {
    return 'Read the memory, then tuck it safely away.';
  }
  if (state.phase === 'lantern') {
    return 'Let the memory become lantern light.';
  }
  if (state.phase === 'finale') {
    return 'Assemble the keepsake lantern card.';
  }
  if (state.phase === 'complete') {
    return 'The gift is complete. Replay it or share it with someone dear.';
  }

  for (const memory of MEMORY_DEFS) {
    if (!state.memories[memory.id].collected) {
      return `Find the ${memory.name.toLowerCase()} along the snowy lane.`;
    }
    const lantern = getLanternDef(memory.lanternId);
    if (!state.lanterns[lantern.id].lit) {
      return `Carry the ${memory.name.toLowerCase()} to the ${lantern.name.toLowerCase()}.`;
    }
  }
  return 'Follow the lantern path to the final doorstep.';
}

export function getActiveMemory(state) {
  return state.activeMemory ? getMemoryDef(state.activeMemory) : null;
}

export function getActiveLantern(state) {
  return state.activeLantern ? getLanternDef(state.activeLantern) : null;
}

export function getFinaleStep(state) {
  const index = clamp(Math.floor(state.finaleIndex), 0, FINALE_STEPS.length - 1);
  const step = FINALE_STEPS[index];
  return {
    index,
    total: FINALE_STEPS.length,
    title: step.title,
    text: personalizeFinaleText(step.text, state)
  };
}

function personalizeFinaleText(text, state) {
  if (text.includes('the name of the person')) {
    return `You write ${state.recipient}'s name in the dedication. The ink shines for a moment, steady as a porch light.`;
  }
  return text;
}

export function buildKeepsake(state) {
  return {
    title: `For ${state.recipient}`,
    recipient: state.recipient,
    dedication: state.dedication,
    sender: state.sender,
    memories: MEMORY_DEFS.map((memory) => memory.giftLine),
    litLanterns: LANTERN_DEFS.filter((lantern) => state.lanterns[lantern.id]?.lit).length,
    completedAt: state.completedAt,
    completedInSeconds: state.completedAt == null ? null : Math.round(state.completedAt)
  };
}

export function serializeKeepsake(state) {
  const keepsake = buildKeepsake(state);
  const memoryItems = keepsake.memories
    .map((line) => `<li>${escapeHtml(line)}</li>`)
    .join('');
  return [
    `<h2>${escapeHtml(keepsake.title)}</h2>`,
    `<ul>${memoryItems}</ul>`,
    `<p>${escapeHtml(keepsake.dedication).replace(/\n/g, '<br>')}</p>`,
    `<strong>${escapeHtml(keepsake.sender)}</strong>`
  ].join('');
}

export function getCompletionSummary(state) {
  const progress = getProgress(state);
  const seconds = state.completedAt == null ? null : Math.round(state.completedAt);
  return {
    complete: state.phase === 'complete',
    recipient: state.recipient,
    collectedCount: progress.collectedCount,
    litCount: progress.litCount,
    percent: progress.percent,
    completedInSeconds: seconds,
    underFiveMinutes: seconds != null && seconds < 300,
    distanceWalked: Math.round(state.stats.distance),
    message: state.phase === 'complete'
      ? `${state.recipient} receives a lantern filled with four warm memories.`
      : 'The lantern is still being assembled.'
  };
}

export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

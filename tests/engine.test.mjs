import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WORLD,
  MEMORY_DEFS,
  LANTERN_DEFS,
  DOOR,
  FINALE_STEPS,
  createGame,
  personalizeGame,
  startGame,
  stepGame,
  getProgress,
  isReadyForDoor,
  nearestInteractable,
  getInteractionHint,
  getObjective,
  getActiveMemory,
  getActiveLantern,
  getFinaleStep,
  buildKeepsake,
  serializeKeepsake,
  getCompletionSummary,
  sanitizeText,
  escapeHtml,
  seededUnit
} from '../src/engine.js';

function step(state, input = {}, count = 1) {
  for (let i = 0; i < count; i += 1) {
    stepGame(state, input, WORLD.fixedStep);
  }
}

function press(state) {
  step(state, { interact: true });
  step(state, {});
}

function placePlayer(state, x, y) {
  state.player.x = x;
  state.player.y = y;
  state.player.prevX = x;
  state.player.prevY = y;
}

function walkTo(state, x, y) {
  let guard = 0;
  while ((Math.abs(state.player.x - x) > 4 || Math.abs(state.player.y - y) > 4) && guard < 12000) {
    const dx = x - state.player.x;
    const dy = y - state.player.y;
    step(state, {
      right: dx > 2,
      left: dx < -2,
      down: dy > 2,
      up: dy < -2
    });
    guard += 1;
  }
  step(state, {});
  assert.ok(guard < 12000, `walk did not reach ${x},${y}`);
}

function completePlaythrough(state) {
  startGame(state);
  for (const memory of MEMORY_DEFS) {
    const lantern = LANTERN_DEFS.find((item) => item.id === memory.lanternId);
    walkTo(state, memory.x, memory.y);
    press(state);
    assert.equal(state.phase, 'memory');
    press(state);
    assert.equal(state.phase, 'playing');
    assert.equal(state.memories[memory.id].collected, true);

    walkTo(state, lantern.x, lantern.y);
    press(state);
    assert.equal(state.phase, 'lantern');
    press(state);
    assert.equal(state.phase, 'playing');
    assert.equal(state.lanterns[lantern.id].lit, true);
  }

  walkTo(state, DOOR.x, DOOR.y);
  press(state);
  assert.equal(state.phase, 'finale');
  for (let i = 0; i < FINALE_STEPS.length; i += 1) {
    press(state);
  }
  assert.equal(state.phase, 'complete');
  return state;
}

test('createGame starts on the title phase', () => {
  const state = createGame();
  assert.equal(state.phase, 'title');
  assert.equal(state.time, 0);
  assert.equal(state.tick, 0);
});

test('createGame uses a warm default recipient', () => {
  const state = createGame();
  assert.equal(state.recipient, 'Grandma');
  assert.equal(state.sender, 'With love');
  assert.match(state.dedication, /winters/);
});

test('createGame sanitizes initial personalization', () => {
  const state = createGame({ recipient: '  Ada\u0000  ', sender: '  Sam  ' });
  assert.equal(state.recipient, 'Ada');
  assert.equal(state.sender, 'Sam');
});

test('blank recipient falls back to Grandma', () => {
  const state = createGame({ recipient: '   ' });
  assert.equal(state.recipient, 'Grandma');
});

test('there are exactly four memories', () => {
  assert.equal(MEMORY_DEFS.length, 4);
  assert.deepEqual(MEMORY_DEFS.map((memory) => memory.id), ['recipe', 'seeds', 'radio', 'key']);
});

test('there are exactly four lanterns linked to unique memories', () => {
  assert.equal(LANTERN_DEFS.length, 4);
  assert.deepEqual(LANTERN_DEFS.map((lantern) => lantern.memoryId), ['recipe', 'seeds', 'radio', 'key']);
});

test('startGame enters the playing phase', () => {
  const state = createGame();
  startGame(state);
  assert.equal(state.phase, 'playing');
  assert.equal(state.messages.length, 1);
});

test('startGame is idempotent after play begins', () => {
  const state = createGame();
  startGame(state);
  const phase = state.phase;
  startGame(state);
  assert.equal(state.phase, phase);
});

test('startGame resets elapsed play time after title personalization', () => {
  const state = createGame();
  step(state, {}, 120);
  assert.ok(state.time > 1);
  startGame(state);
  assert.equal(state.time, 0);
});

test('holding right moves the player right', () => {
  const state = createGame();
  startGame(state);
  const startX = state.player.x;
  step(state, { right: true }, 30);
  assert.ok(state.player.x > startX);
  assert.ok(state.player.vx > 0);
});

test('horizontal movement applies the tuned speed exactly once per fixed step', () => {
  const state = createGame();
  startGame(state);
  const startX = state.player.x;
  step(state, { right: true }, 60);
  const expectedX = startX + WORLD.playerSpeed * WORLD.fixedStep * 60;
  assert.ok(Math.abs(state.player.x - expectedX) < 0.000001, `expected ${expectedX}, got ${state.player.x}`);
});

test('holding left moves the player left and changes facing', () => {
  const state = createGame();
  startGame(state);
  step(state, { left: true }, 30);
  assert.equal(state.player.facing, -1);
  assert.ok(state.player.vx < 0);
});

test('vertical movement is clamped to the snowy lane', () => {
  const state = createGame();
  startGame(state);
  step(state, { up: true }, 600);
  assert.equal(state.player.y, WORLD.minY);
  step(state, { down: true }, 1200);
  assert.equal(state.player.y, WORLD.maxY);
});

test('horizontal movement is clamped to the world bounds', () => {
  const state = createGame();
  startGame(state);
  step(state, { left: true }, 600);
  assert.equal(state.player.x, WORLD.minX);
  step(state, { right: true }, 30000);
  assert.equal(state.player.x, WORLD.maxX);
});

test('diagonal movement is normalized rather than faster', () => {
  const state = createGame();
  startGame(state);
  step(state, { right: true, down: true }, 1);
  const speed = Math.hypot(state.player.vx, state.player.vy);
  assert.ok(speed < WORLD.playerSpeed * 1.01);
  assert.ok(speed > WORLD.playerSpeed * 0.85);
});

test('stationary input leaves position unchanged', () => {
  const state = createGame();
  startGame(state);
  const x = state.player.x;
  const y = state.player.y;
  step(state, {}, 60);
  assert.equal(state.player.x, x);
  assert.equal(state.player.y, y);
  assert.equal(state.player.moving, false);
});

test('walking records positive distance', () => {
  const state = createGame();
  startGame(state);
  step(state, { right: true }, 60);
  assert.ok(state.stats.distance > 80);
});

test('a held interact press produces only one edge', () => {
  const state = createGame();
  startGame(state);
  const memory = MEMORY_DEFS[0];
  placePlayer(state, memory.x, memory.y);
  step(state, { interact: true }, 12);
  assert.equal(state.phase, 'memory');
  assert.equal(state.stats.interactions, 1);
});

test('interacting with a memory opens its story panel', () => {
  const state = createGame();
  startGame(state);
  const memory = MEMORY_DEFS[0];
  placePlayer(state, memory.x, memory.y);
  press(state);
  assert.equal(state.phase, 'memory');
  assert.equal(getActiveMemory(state).id, memory.id);
});

test('memory collection happens when the memory is opened', () => {
  const state = createGame();
  startGame(state);
  const memory = MEMORY_DEFS[0];
  placePlayer(state, memory.x, memory.y);
  press(state);
  assert.equal(state.memories[memory.id].collected, true);
  assert.equal(typeof state.memories[memory.id].collectedAt, 'number');
});

test('closing a memory returns to play', () => {
  const state = createGame();
  startGame(state);
  const memory = MEMORY_DEFS[0];
  placePlayer(state, memory.x, memory.y);
  press(state);
  press(state);
  assert.equal(state.phase, 'playing');
  assert.equal(state.activeMemory, null);
});

test('a lantern cannot be lit before its memory is collected', () => {
  const state = createGame();
  startGame(state);
  const lantern = LANTERN_DEFS[0];
  placePlayer(state, lantern.x, lantern.y);
  press(state);
  assert.equal(state.phase, 'playing');
  assert.equal(state.lanterns[lantern.id].lit, false);
});

test('a lantern opens after its memory is collected', () => {
  const state = createGame();
  startGame(state);
  const memory = MEMORY_DEFS[0];
  const lantern = LANTERN_DEFS[0];
  state.memories[memory.id].collected = true;
  placePlayer(state, lantern.x, lantern.y);
  press(state);
  assert.equal(state.phase, 'lantern');
  assert.equal(getActiveLantern(state).id, lantern.id);
});

test('closing a lantern marks it lit', () => {
  const state = createGame();
  startGame(state);
  const memory = MEMORY_DEFS[0];
  const lantern = LANTERN_DEFS[0];
  state.memories[memory.id].collected = true;
  placePlayer(state, lantern.x, lantern.y);
  press(state);
  press(state);
  assert.equal(state.lanterns[lantern.id].lit, true);
  assert.equal(typeof state.lanterns[lantern.id].litAt, 'number');
});

test('nearestInteractable is null when nothing is close', () => {
  const state = createGame();
  startGame(state);
  placePlayer(state, 120, 520);
  assert.equal(nearestInteractable(state), null);
});

test('nearestInteractable prioritizes an uncollected memory over a nearby lantern', () => {
  const state = createGame();
  startGame(state);
  placePlayer(state, 395, 434);
  const target = nearestInteractable(state);
  assert.equal(target.type, 'memory');
  assert.equal(target.id, 'recipe');
});

test('interaction hint names a close memory', () => {
  const state = createGame();
  startGame(state);
  const memory = MEMORY_DEFS[0];
  placePlayer(state, memory.x, memory.y);
  assert.match(getInteractionHint(state), /recipe card/);
});

test('objective begins by asking for the recipe card', () => {
  const state = createGame();
  startGame(state);
  assert.match(getObjective(state), /recipe card/);
});

test('objective directs the player to the door after all lanterns', () => {
  const state = createGame();
  startGame(state);
  for (const memory of MEMORY_DEFS) {
    state.memories[memory.id].collected = true;
  }
  for (const lantern of LANTERN_DEFS) {
    state.lanterns[lantern.id].lit = true;
  }
  assert.match(getObjective(state), /final doorstep/);
});

test('door remains quiet while tasks are incomplete', () => {
  const state = createGame();
  startGame(state);
  placePlayer(state, DOOR.x, DOOR.y);
  press(state);
  assert.equal(state.phase, 'playing');
  assert.match(state.messages[state.messages.length - 1].text, /still need care/);
});

test('isReadyForDoor requires four memories and four lanterns', () => {
  const state = createGame();
  assert.equal(isReadyForDoor(state), false);
  for (const memory of MEMORY_DEFS) {
    state.memories[memory.id].collected = true;
  }
  assert.equal(isReadyForDoor(state), false);
  for (const lantern of LANTERN_DEFS) {
    state.lanterns[lantern.id].lit = true;
  }
  assert.equal(isReadyForDoor(state), true);
});

test('door begins the finale when all tasks are complete', () => {
  const state = createGame();
  startGame(state);
  for (const memory of MEMORY_DEFS) {
    state.memories[memory.id].collected = true;
  }
  for (const lantern of LANTERN_DEFS) {
    state.lanterns[lantern.id].lit = true;
  }
  placePlayer(state, DOOR.x, DOOR.y);
  press(state);
  assert.equal(state.phase, 'finale');
  assert.equal(state.finaleIndex, 0);
});

test('finale steps advance one at a time', () => {
  const state = createGame();
  startGame(state);
  state.phase = 'finale';
  const first = getFinaleStep(state);
  assert.equal(first.index, 0);
  press(state);
  const second = getFinaleStep(state);
  assert.equal(second.index, 1);
  assert.notEqual(first.title, second.title);
});

test('finale dedication step includes the recipient name', () => {
  const state = createGame({ recipient: 'Nana Rose' });
  state.phase = 'finale';
  state.finaleIndex = 3;
  assert.match(getFinaleStep(state).text, /Nana Rose/);
});

test('full playthrough reaches completion', () => {
  const state = completePlaythrough(createGame({ seed: 77 }));
  assert.equal(state.phase, 'complete');
  assert.equal(typeof state.completedAt, 'number');
});

test('full playthrough collects every memory', () => {
  const state = completePlaythrough(createGame({ seed: 78 }));
  for (const memory of MEMORY_DEFS) {
    assert.equal(state.memories[memory.id].collected, true);
  }
});

test('full playthrough lights every lantern', () => {
  const state = completePlaythrough(createGame({ seed: 79 }));
  for (const lantern of LANTERN_DEFS) {
    assert.equal(state.lanterns[lantern.id].lit, true);
  }
});

test('full playthrough remains under five minutes', () => {
  const state = completePlaythrough(createGame({ seed: 80 }));
  const summary = getCompletionSummary(state);
  assert.equal(summary.complete, true);
  assert.equal(summary.underFiveMinutes, true);
  assert.ok(summary.completedInSeconds < 300);
});

test('completion progress reaches one hundred percent', () => {
  const state = completePlaythrough(createGame({ seed: 81 }));
  assert.equal(getProgress(state).percent, 100);
});

test('completion summary names the personalized recipient', () => {
  const state = createGame({ recipient: 'Grandpa Joe' });
  completePlaythrough(state);
  const summary = getCompletionSummary(state);
  assert.equal(summary.recipient, 'Grandpa Joe');
  assert.match(summary.message, /Grandpa Joe/);
});

test('two identical scripted playthroughs are deterministic', () => {
  const first = completePlaythrough(createGame({ seed: 1234, recipient: 'Ada' }));
  const second = completePlaythrough(createGame({ seed: 1234, recipient: 'Ada' }));
  assert.deepEqual(first, second);
});

test('seededUnit is deterministic for the same seed and index', () => {
  assert.equal(seededUnit(42, 9), seededUnit(42, 9));
});

test('seededUnit stays within the unit interval', () => {
  for (let i = 0; i < 100; i += 1) {
    const value = seededUnit(123, i);
    assert.ok(value >= 0);
    assert.ok(value < 1);
  }
});

test('seededUnit varies across different seeds', () => {
  const first = Array.from({ length: 12 }, (_, i) => seededUnit(1, i));
  const second = Array.from({ length: 12 }, (_, i) => seededUnit(2, i));
  assert.notDeepEqual(first, second);
});

test('personalizeGame updates recipient sender and dedication', () => {
  const state = createGame();
  personalizeGame(state, {
    recipient: 'Abuela',
    sender: 'Mina',
    dedication: 'Thank you for every warm kitchen.'
  });
  assert.equal(state.recipient, 'Abuela');
  assert.equal(state.sender, 'Mina');
  assert.equal(state.dedication, 'Thank you for every warm kitchen.');
});

test('sanitizeText preserves meaningful multiline dedication text', () => {
  const value = sanitizeText('First line\nSecond line', 100);
  assert.equal(value, 'First line\nSecond line');
});

test('sanitizeText strips control characters', () => {
  const value = sanitizeText('A\u0000B\u0007C\u007fD', 100);
  assert.equal(value, 'ABCD');
});

test('sanitizeText enforces character length without splitting unicode pairs', () => {
  const value = sanitizeText('1234567890abcdef', 10);
  assert.equal(value, '1234567890');
  const emojiValue = sanitizeText('ab\uD83D\uDE42cd', 3);
  assert.equal(Array.from(emojiValue).length, 3);
});

test('escapeHtml escapes all dangerous markup characters', () => {
  assert.equal(escapeHtml(`<>&"'`), '&lt;&gt;&amp;&quot;&#39;');
});

test('serializeKeepsake escapes recipient markup', () => {
  const state = createGame({ recipient: '<script>alert(1)</script>' });
  const serialized = serializeKeepsake(state);
  assert.ok(!serialized.includes('<script>alert(1)</script>'));
  assert.ok(serialized.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
});

test('buildKeepsake contains all four memory gift lines', () => {
  const state = completePlaythrough(createGame({ seed: 91 }));
  const keepsake = buildKeepsake(state);
  assert.equal(keepsake.memories.length, 4);
  assert.ok(keepsake.memories.every((line) => typeof line === 'string' && line.length > 8));
});

test('messages expire deterministically', () => {
  const state = createGame();
  startGame(state);
  assert.equal(state.messages.length, 1);
  step(state, {}, 400);
  assert.equal(state.messages.length, 0);
});

test('interacting in complete phase does not reopen the finale', () => {
  const state = completePlaythrough(createGame({ seed: 92 }));
  press(state);
  assert.equal(state.phase, 'complete');
  assert.match(state.messages[state.messages.length - 1].text, /keepsake/);
});

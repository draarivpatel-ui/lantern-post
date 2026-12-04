import {
  WORLD,
  MEMORY_DEFS,
  LANTERN_DEFS,
  createGame,
  personalizeGame,
  startGame,
  stepGame,
  getObjective,
  getProgress,
  getInteractionHint,
  getActiveMemory,
  getActiveLantern,
  getFinaleStep,
  buildKeepsake,
  getCompletionSummary,
  nearestInteractable,
  clamp
} from './engine.js';
import { createRenderer } from './renderer.js';
import { createLanternAudio } from './audio.js';

const elements = {
  canvas: document.getElementById('gameCanvas'),
  muteButton: document.getElementById('muteButton'),
  restartButton: document.getElementById('restartButton'),
  objectiveText: document.getElementById('objectiveText'),
  progressText: document.getElementById('progressText'),
  hintText: document.getElementById('hintText'),
  toastText: document.getElementById('toastText'),
  titlePanel: document.getElementById('titlePanel'),
  recipientInput: document.getElementById('recipientInput'),
  senderInput: document.getElementById('senderInput'),
  dedicationInput: document.getElementById('dedicationInput'),
  startButton: document.getElementById('startButton'),
  storyPanel: document.getElementById('storyPanel'),
  storyKicker: document.getElementById('storyKicker'),
  storyTitle: document.getElementById('storyTitle'),
  storyText: document.getElementById('storyText'),
  storyProgress: document.getElementById('storyProgress'),
  storyContinueButton: document.getElementById('storyContinueButton'),
  keepsakePanel: document.getElementById('keepsakePanel'),
  keepsakeTitle: document.getElementById('keepsakeTitle'),
  keepsakeMemories: document.getElementById('keepsakeMemories'),
  keepsakeDedication: document.getElementById('keepsakeDedication'),
  keepsakeSender: document.getElementById('keepsakeSender'),
  completionStats: document.getElementById('completionStats'),
  replayButton: document.getElementById('replayButton'),
  closeKeepsakeButton: document.getElementById('closeKeepsakeButton'),
  touchInteractButton: document.getElementById('touchInteractButton')
};

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
const renderer = createRenderer(elements.canvas, { reducedMotion: reducedMotionQuery.matches });
const audio = createLanternAudio({ muted: readStoredMute() });
const input = {
  left: false,
  right: false,
  up: false,
  down: false,
  interact: false
};

let state = createGame(readPersonalization());
let bufferedInteract = false;
let accumulator = 0;
let lastFrameTime = performance.now();
let lastPhase = state.phase;
let lastNarrativeKey = '';
let keepsakeDismissed = false;
let touchInteractTimer = 0;
let lastHudKey = '';
let lastToastText = '';
let lastKeepsakeKey = '';

function readPersonalization() {
  return {
    recipient: elements.recipientInput.value,
    sender: elements.senderInput.value,
    dedication: elements.dedicationInput.value
  };
}

function beginJourney() {
  personalizeGame(state, readPersonalization());
  audio.unlock();
  startGame(state);
  elements.titlePanel.hidden = true;
  elements.canvas.focus?.();
}

function resetGame(autostart) {
  state = createGame(readPersonalization());
  bufferedInteract = false;
  accumulator = 0;
  lastPhase = state.phase;
  lastNarrativeKey = '';
  keepsakeDismissed = false;
  lastHudKey = '';
  lastToastText = '';
  lastKeepsakeKey = '';
  clearMovementInput();
  if (autostart) {
    personalizeGame(state, readPersonalization());
    startGame(state);
    elements.titlePanel.hidden = true;
  } else {
    elements.titlePanel.hidden = false;
    elements.startButton.focus();
  }
}

function pressInteract() {
  bufferedInteract = true;
  input.interact = true;
  window.clearTimeout(touchInteractTimer);
  touchInteractTimer = window.setTimeout(() => {
    input.interact = false;
  }, 110);
}

function clearMovementInput() {
  input.left = false;
  input.right = false;
  input.up = false;
  input.down = false;
  input.interact = false;
  bufferedInteract = false;
  document.querySelectorAll('.pad-button.active').forEach((button) => button.classList.remove('active'));
}

function isEditableTarget(target) {
  return target instanceof HTMLElement && Boolean(target.closest('input, textarea, select, [contenteditable="true"]'));
}

function isButtonTarget(target) {
  return target instanceof HTMLElement && Boolean(target.closest('button'));
}

const keyBindings = new Map([
  ['arrowleft', 'left'],
  ['a', 'left'],
  ['arrowright', 'right'],
  ['d', 'right'],
  ['arrowup', 'up'],
  ['w', 'up'],
  ['arrowdown', 'down'],
  ['s', 'down']
]);

window.addEventListener('keydown', (event) => {
  if (isEditableTarget(event.target)) {
    return;
  }
  const key = event.key.toLowerCase();
  const direction = keyBindings.get(key);
  if (direction) {
    input[direction] = true;
    audio.unlock();
    event.preventDefault();
    return;
  }
  if ((key === ' ' || key === 'enter') && isButtonTarget(event.target)) {
    return;
  }
  if (key === ' ' || key === 'enter') {
    event.preventDefault();
    audio.unlock();
    if (state.phase === 'title') {
      beginJourney();
      return;
    }
    if (!event.repeat) {
      pressInteract();
    }
  }
});

window.addEventListener('keyup', (event) => {
  const direction = keyBindings.get(event.key.toLowerCase());
  if (direction) {
    input[direction] = false;
    event.preventDefault();
  }
  if (event.key === ' ' || event.key === 'Enter') {
    input.interact = false;
  }
});

window.addEventListener('blur', clearMovementInput);

document.querySelectorAll('[data-direction]').forEach((button) => {
  const direction = button.getAttribute('data-direction');
  const release = () => {
    input[direction] = false;
    button.classList.remove('active');
  };
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.setPointerCapture(event.pointerId);
    input[direction] = true;
    button.classList.add('active');
    audio.unlock();
  });
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('lostpointercapture', release);
});

elements.touchInteractButton.addEventListener('click', (event) => {
  event.preventDefault();
  audio.unlock();
  pressInteract();
});

elements.canvas.addEventListener('pointerdown', (event) => {
  audio.unlock();
  if (state.phase === 'memory' || state.phase === 'lantern' || state.phase === 'finale') {
    pressInteract();
    return;
  }
  if (state.phase !== 'playing') {
    return;
  }
  const target = nearestInteractable(state);
  if (!target) {
    return;
  }
  const tap = canvasPointToWorld(event);
  const tapDistance = Math.hypot(target.x - tap.x, target.y - tap.y);
  if (tapDistance < 118 || event.pointerType === 'mouse') {
    pressInteract();
  }
});

function canvasPointToWorld(event) {
  const rect = elements.canvas.getBoundingClientRect();
  const logicalX = ((event.clientX - rect.left) / Math.max(rect.width, 1)) * 960;
  const logicalY = ((event.clientY - rect.top) / Math.max(rect.height, 1)) * 540;
  const cameraX = clamp(state.player.x - 410, 0, WORLD.width - 960);
  return {
    x: logicalX + cameraX,
    y: logicalY
  };
}

elements.startButton.addEventListener('click', beginJourney);

elements.storyContinueButton.addEventListener('click', () => {
  audio.unlock();
  pressInteract();
});

elements.replayButton.addEventListener('click', () => {
  audio.unlock();
  resetGame(true);
});

elements.closeKeepsakeButton.addEventListener('click', () => {
  keepsakeDismissed = true;
  elements.keepsakePanel.hidden = true;
  elements.canvas.focus?.();
});

elements.restartButton.addEventListener('click', () => {
  resetGame(false);
});

elements.muteButton.addEventListener('click', () => {
  const muted = audio.toggleMute();
  if (!muted) {
    audio.unlock();
  }
  writeStoredMute(muted);
  updateMuteButton();
});

for (const field of [elements.recipientInput, elements.senderInput, elements.dedicationInput]) {
  field.addEventListener('input', () => {
    personalizeGame(state, readPersonalization());
  });
}

function handleReducedMotionChange(event) {
  renderer.setReducedMotion(event.matches);
}

if (typeof reducedMotionQuery.addEventListener === 'function') {
  reducedMotionQuery.addEventListener('change', handleReducedMotionChange);
} else if (typeof reducedMotionQuery.addListener === 'function') {
  reducedMotionQuery.addListener(handleReducedMotionChange);
}

function readStoredMute() {
  try {
    return window.localStorage.getItem('lanternpost-muted') === 'true';
  } catch {
    return false;
  }
}

function writeStoredMute(muted) {
  try {
    window.localStorage.setItem('lanternpost-muted', String(muted));
  } catch {
    return undefined;
  }
  return undefined;
}

function updateMuteButton() {
  elements.muteButton.textContent = audio.muted ? 'Sound off' : 'Sound on';
  elements.muteButton.setAttribute('aria-pressed', String(audio.muted));
}

function observePhaseEffects() {
  if (state.phase === lastPhase) {
    return;
  }
  if (state.phase === 'memory') {
    audio.playEffect('collect');
  } else if (state.phase === 'lantern') {
    audio.playEffect('lantern');
  } else if (state.phase === 'finale') {
    audio.playEffect('door');
  } else if (state.phase === 'complete') {
    audio.playEffect('complete');
    keepsakeDismissed = false;
  } else if (state.phase === 'playing') {
    audio.playEffect('soft');
  }
  lastPhase = state.phase;
}

function updateHud() {
  const progress = getProgress(state);
  const objective = getObjective(state);
  const progressText = `${progress.collectedCount} of ${progress.totalMemories} memories, ${progress.litCount} of ${progress.totalLanterns} lanterns`;
  const hint = state.phase === 'playing'
    ? getInteractionHint(state)
    : 'Space, Enter, tap, or Continue to move the story forward.';
  const hudKey = `${objective}|${progressText}|${hint}`;
  if (hudKey !== lastHudKey) {
    elements.objectiveText.textContent = objective;
    elements.progressText.textContent = progressText;
    elements.hintText.textContent = hint;
    lastHudKey = hudKey;
  }

  const latestMessage = state.messages.length > 0 ? state.messages[state.messages.length - 1].text : '';
  if (latestMessage !== lastToastText) {
    elements.toastText.textContent = latestMessage;
    elements.toastText.classList.toggle('visible', Boolean(latestMessage));
    lastToastText = latestMessage;
  }
}

function updateStoryPanel() {
  let key = 'hidden';
  let kicker = '';
  let title = '';
  let text = '';
  let progress = '';
  let show = true;

  if (state.phase === 'memory') {
    const memory = getActiveMemory(state);
    if (!memory) {
      show = false;
    } else {
      const index = MEMORY_DEFS.findIndex((item) => item.id === memory.id) + 1;
      key = `memory:${memory.id}`;
      kicker = `Memory ${index} of ${MEMORY_DEFS.length}`;
      title = memory.title;
      text = memory.text;
      progress = 'Press Space, Enter, tap, or Continue to tuck this memory away.';
    }
  } else if (state.phase === 'lantern') {
    const lantern = getActiveLantern(state);
    if (!lantern) {
      show = false;
    } else {
      const index = LANTERN_DEFS.findIndex((item) => item.id === lantern.id) + 1;
      key = `lantern:${lantern.id}`;
      kicker = `Lantern ${index} of ${LANTERN_DEFS.length}`;
      title = lantern.name;
      text = lantern.text;
      progress = 'Press Space, Enter, tap, or Continue to let the light rise.';
    }
  } else if (state.phase === 'finale') {
    const step = getFinaleStep(state);
    key = `finale:${step.index}`;
    kicker = `Keepsake step ${step.index + 1} of ${step.total}`;
    title = step.title;
    text = step.text;
    progress = 'Press Space, Enter, tap, or Continue to fold the next part of the gift.';
  } else {
    show = false;
  }

  elements.storyPanel.hidden = !show;
  if (!show) {
    lastNarrativeKey = 'hidden';
    return;
  }

  if (key !== lastNarrativeKey) {
    elements.storyKicker.textContent = kicker;
    elements.storyTitle.textContent = title;
    elements.storyText.textContent = text;
    elements.storyProgress.textContent = progress;
    lastNarrativeKey = key;
    window.setTimeout(() => elements.storyContinueButton.focus(), 0);
  }
}

function updateKeepsakePanel() {
  const shouldShow = state.phase === 'complete' && !keepsakeDismissed;
  elements.keepsakePanel.hidden = !shouldShow;
  if (!shouldShow) {
    return;
  }

  const keepsake = buildKeepsake(state);
  const summary = getCompletionSummary(state);
  const keepsakeKey = JSON.stringify([keepsake.title, keepsake.dedication, keepsake.sender, keepsake.completedAt]);
  if (keepsakeKey === lastKeepsakeKey) {
    return;
  }
  lastKeepsakeKey = keepsakeKey;
  elements.keepsakeTitle.textContent = keepsake.title;
  elements.keepsakeMemories.replaceChildren();
  for (const line of keepsake.memories) {
    const item = document.createElement('li');
    item.textContent = line;
    elements.keepsakeMemories.append(item);
  }
  elements.keepsakeDedication.textContent = keepsake.dedication;
  elements.keepsakeSender.textContent = keepsake.sender;
  const paces = Math.max(1, Math.round(summary.distanceWalked / 42));
  elements.completionStats.textContent = `${summary.message} Finished in ${formatTime(summary.completedInSeconds || 0)} after about ${paces} careful paces through the snow.`;
  window.setTimeout(() => elements.replayButton.focus(), 0);
}

function formatTime(seconds) {
  const safeSeconds = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(safeSeconds / 60);
  const remainder = safeSeconds % 60;
  return `${minutes}:${String(remainder).padStart(2, '0')}`;
}

function updateInterface() {
  updateHud();
  updateStoryPanel();
  updateKeepsakePanel();
  updateMuteButton();
}

function frame(now) {
  const elapsed = Math.min((now - lastFrameTime) / 1000, 0.25);
  lastFrameTime = now;
  accumulator += elapsed;

  while (accumulator >= WORLD.fixedStep) {
    const frameInput = {
      left: input.left,
      right: input.right,
      up: input.up,
      down: input.down,
      interact: input.interact || bufferedInteract
    };
    stepGame(state, frameInput, WORLD.fixedStep);
    bufferedInteract = false;
    accumulator -= WORLD.fixedStep;
  }

  observePhaseEffects();
  updateInterface();
  renderer.render(state, clamp(accumulator / WORLD.fixedStep, 0, 1));
  window.requestAnimationFrame(frame);
}

updateMuteButton();
updateInterface();
window.requestAnimationFrame(frame);

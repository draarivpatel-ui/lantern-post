import test from 'node:test';
import assert from 'node:assert/strict';
import { LanternPostAudio } from '../src/audio.js';

function makeAudioParam(value = 0) {
  return {
    value,
    setValueAtTime() {},
    exponentialRampToValueAtTime() {},
    cancelScheduledValues() {},
    setTargetAtTime() {}
  };
}

function makeNode() {
  return {
    gain: makeAudioParam(),
    pan: makeAudioParam(),
    delayTime: makeAudioParam(),
    connect() {},
    start() {},
    stop() {}
  };
}

function makeFakeAudioHarness() {
  const oscillators = [];
  class FakeAudioContext {
    constructor() {
      this.currentTime = 0;
      this.state = 'running';
      this.destination = {};
    }

    createGain() {
      return makeNode();
    }

    createDelay() {
      return makeNode();
    }

    createStereoPanner() {
      return makeNode();
    }

    createOscillator() {
      const oscillator = {
        type: '',
        frequency: makeAudioParam(),
        connect() {},
        start() {},
        stop() {}
      };
      oscillators.push(oscillator);
      return oscillator;
    }

    resume() {
      this.state = 'running';
      return Promise.resolve();
    }

    close() {
      this.state = 'closed';
      return Promise.resolve();
    }
  }

  const callbacks = new Map();
  let nextTimerId = 1;
  const fakeWindow = {
    AudioContext: FakeAudioContext,
    setInterval(callback) {
      const id = nextTimerId;
      nextTimerId += 1;
      callbacks.set(id, callback);
      return id;
    },
    clearInterval(id) {
      callbacks.delete(id);
    },
    setTimeout,
    clearTimeout
  };

  return { oscillators, callbacks, fakeWindow, FakeAudioContext };
}

test('audio scheduler bounds catch-up work after a long hidden-tab stall', () => {
  const originalWindow = globalThis.window;
  const harness = makeFakeAudioHarness();
  globalThis.window = harness.fakeWindow;
  try {
    const audio = new LanternPostAudio({ muted: true });
    assert.equal(audio.unlock(), true);
    assert.equal(harness.callbacks.size, 1);
    const scheduler = [...harness.callbacks.values()][0];

    audio.context.currentTime = 0.1;
    scheduler();
    const normalOscillatorCount = harness.oscillators.length;
    assert.ok(normalOscillatorCount > 0);
    assert.ok(normalOscillatorCount <= 12);

    harness.oscillators.length = 0;
    audio.context.currentTime = 70;
    scheduler();
    assert.ok(
      harness.oscillators.length <= 16,
      `hidden-tab catch-up created ${harness.oscillators.length} oscillators in one scheduler pass`
    );
    assert.ok(audio.nextNoteTime >= audio.context.currentTime);
    audio.dispose();
  } finally {
    if (originalWindow === undefined) {
      delete globalThis.window;
    } else {
      globalThis.window = originalWindow;
    }
  }
});

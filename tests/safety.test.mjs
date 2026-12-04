import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MEMORY_DEFS,
  LANTERN_DEFS,
  FINALE_STEPS,
  createGame,
  personalizeGame,
  buildKeepsake,
  serializeKeepsake,
  sanitizeText,
  escapeHtml
} from '../src/engine.js';

test('recipient markup is stored as plain text data', () => {
  const payload = '<b>bold</b>';
  const state = createGame({ recipient: payload });
  assert.equal(state.recipient, payload);
});

test('recipient markup is escaped in serialized output', () => {
  const state = createGame({ recipient: '<b>bold</b>' });
  const serialized = serializeKeepsake(state);
  assert.ok(!serialized.includes('<b>bold</b>'));
  assert.ok(serialized.includes('&lt;b&gt;bold&lt;/b&gt;'));
});

test('script payload is escaped in serialized output', () => {
  const state = createGame({ recipient: '<script>alert("x")</script>' });
  const serialized = serializeKeepsake(state);
  assert.ok(!serialized.includes('<script>alert'));
  assert.ok(serialized.includes('&lt;script&gt;'));
  assert.ok(serialized.includes('&lt;/script&gt;'));
});

test('image event handler payload cannot survive serialization as html', () => {
  const state = createGame({ recipient: '<img src=x onerror=alert(1)>' });
  const serialized = serializeKeepsake(state);
  assert.ok(!serialized.includes('<img src=x'));
  assert.ok(serialized.includes('&lt;img src=x onerror=alert(1)&gt;'));
});

test('sender markup is escaped in serialized output', () => {
  const state = createGame({ sender: '<svg onload=alert(1)>' });
  const serialized = serializeKeepsake(state);
  assert.ok(serialized.includes('&lt;svg onload=alert(1)&gt;'));
  assert.ok(!serialized.includes('<svg onload'));
});

test('dedication markup is escaped in serialized output', () => {
  const state = createGame({ dedication: '<iframe src=x></iframe>' });
  const serialized = serializeKeepsake(state);
  assert.ok(serialized.includes('&lt;iframe src=x&gt;&lt;/iframe&gt;'));
  assert.ok(!serialized.includes('<iframe'));
});

test('multiline dedication becomes safe line breaks in serialized output', () => {
  const state = createGame({ dedication: 'First line\nSecond line' });
  const serialized = serializeKeepsake(state);
  assert.ok(serialized.includes('First line<br>Second line'));
});

test('attribute quote payloads are escaped', () => {
  assert.equal(escapeHtml(`"'`), '&quot;&#39;');
});

test('ampersands are escaped before other entities', () => {
  assert.equal(escapeHtml('&lt;'), '&amp;lt;');
});

test('sanitizeText replaces tabs with spaces', () => {
  assert.equal(sanitizeText('a\t\tb', 20), 'a b');
});

test('sanitizeText normalizes carriage returns', () => {
  assert.equal(sanitizeText('a\r\nb\rc', 20), 'a\nb\nc');
});

test('sanitizeText removes null and deletion control characters', () => {
  assert.equal(sanitizeText('a\u0000b\u007fc', 20), 'abc');
});

test('recipient is capped at forty eight characters', () => {
  const state = createGame({ recipient: 'x'.repeat(100) });
  assert.equal(Array.from(state.recipient).length, 48);
});

test('sender is capped at forty eight characters', () => {
  const state = createGame({ sender: 'x'.repeat(100) });
  assert.equal(Array.from(state.sender).length, 48);
});

test('dedication is capped at two hundred twenty characters', () => {
  const state = createGame({ dedication: 'x'.repeat(300) });
  assert.equal(Array.from(state.dedication).length, 220);
});

test('blank personalization fields keep safe fallbacks', () => {
  const state = createGame({ recipient: 'Nana', sender: 'Ari', dedication: 'Original' });
  personalizeGame(state, { recipient: '   ', sender: '', dedication: '   ' });
  assert.equal(state.recipient, 'Nana');
  assert.equal(state.sender, 'Ari');
  assert.equal(state.dedication, 'Original');
});

test('keepsake object exposes personalization as data rather than markup', () => {
  const state = createGame({
    recipient: '<b>Nana</b>',
    sender: '<i>Ari</i>',
    dedication: '<u>Warmly</u>'
  });
  const keepsake = buildKeepsake(state);
  assert.equal(keepsake.recipient, '<b>Nana</b>');
  assert.equal(keepsake.sender, '<i>Ari</i>');
  assert.equal(keepsake.dedication, '<u>Warmly</u>');
});

test('built in story text contains no script or iframe markup', () => {
  const allText = [
    ...MEMORY_DEFS.flatMap((memory) => [memory.title, memory.text, memory.giftLine]),
    ...LANTERN_DEFS.flatMap((lantern) => [lantern.name, lantern.text]),
    ...FINALE_STEPS.flatMap((step) => [step.title, step.text])
  ].join(' ');
  assert.ok(!/<script|<iframe|javascript:/i.test(allText));
});

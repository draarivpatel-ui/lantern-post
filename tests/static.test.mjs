import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

function projectFile(path) {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

const runtimeFiles = [
  'index.html',
  'styles.css',
  'src/engine.js',
  'src/audio.js',
  'src/renderer.js',
  'src/app.js'
];

const projectFiles = [
  ...runtimeFiles,
  'README.md',
  'SUBMISSION_NOTES.md',
  'LICENSE',
  'package.json'
];

test('all required project files exist', () => {
  for (const path of [
    'index.html',
    'styles.css',
    'src/engine.js',
    'src/audio.js',
    'src/renderer.js',
    'src/app.js',
    'README.md',
    'SUBMISSION_NOTES.md',
    'LICENSE',
    'package.json'
  ]) {
    assert.equal(existsSync(new URL(`../${path}`, import.meta.url)), true, `${path} is missing`);
  }
});

test('package uses the exact requested Node test command', () => {
  const pkg = JSON.parse(projectFile('package.json'));
  assert.equal(pkg.scripts.test, 'node --test tests/*.test.mjs');
});

test('package has zero dependencies and zero dev dependencies', () => {
  const pkg = JSON.parse(projectFile('package.json'));
  assert.equal(pkg.dependencies, undefined);
  assert.equal(pkg.devDependencies, undefined);
});

test('package is configured for JavaScript modules', () => {
  const pkg = JSON.parse(projectFile('package.json'));
  assert.equal(pkg.type, 'module');
});

test('license is the MIT license', () => {
  const license = projectFile('LICENSE');
  assert.match(license, /MIT License/);
  assert.match(license, /Permission is hereby granted/);
});

test('html has document language type and charset', () => {
  const html = projectFile('index.html');
  assert.match(html, /^<!doctype html>/i);
  assert.match(html, /<html lang="en">/);
  assert.match(html, /<meta charset="utf-8">/);
});

test('html has a responsive viewport', () => {
  const html = projectFile('index.html');
  assert.match(html, /name="viewport"/);
  assert.match(html, /width=device-width/);
});

test('html includes a Content Security Policy meta tag', () => {
  const html = projectFile('index.html');
  assert.match(html, /http-equiv="Content-Security-Policy"/);
});

test('csp uses a strict default and self contained scripts and styles', () => {
  const html = projectFile('index.html');
  assert.match(html, /default-src 'none'/);
  assert.match(html, /script-src 'self'/);
  assert.match(html, /style-src 'self'/);
});

test('csp blocks network object base form frame and worker capabilities', () => {
  const html = projectFile('index.html');
  assert.match(html, /connect-src 'none'/);
  assert.match(html, /media-src 'none'/);
  assert.match(html, /font-src 'none'/);
  assert.match(html, /object-src 'none'/);
  assert.match(html, /base-uri 'none'/);
  assert.match(html, /form-action 'none'/);
  assert.match(html, /frame-src 'none'/);
  assert.match(html, /worker-src 'none'/);
});

test('csp does not allow unsafe inline execution or evaluation', () => {
  const html = projectFile('index.html');
  assert.ok(!html.includes('unsafe-inline'));
  assert.ok(!html.includes('unsafe-eval'));
});

// The only absolute URLs allowed in the page shell are the first-party canonical, Open Graph and Twitter social metadata tags.
const socialImageTags = /<meta (?:property="og:image"|name="twitter:image") content="https:\/\/aariv\.xyz\/lantern-post\/docs\/preview-desktop\.png">/g;
const firstPartyCanonicalTags = /<link rel="canonical" href="https:\/\/aariv\.xyz\/lantern-post\/" \/>/g;
const firstPartySocialUrlTags = /<meta (?:property="og:(?:image|url)"|name="twitter:image") content="https:\/\/aariv\.xyz\/lantern-post(?:\/[^"]*)?">/g;

test('runtime files contain no external network urls', () => {
  const sources = new Map(runtimeFiles.map((path) => [path, projectFile(path)]));
  assert.equal((sources.get('index.html').match(socialImageTags) || []).length, 2, 'social image tags must use the first-party preview PNG');
  assert.equal((sources.get('index.html').match(firstPartyCanonicalTags) || []).length, 1, 'canonical link must use the first-party page URL');
  sources.set('index.html', sources.get('index.html').replace(firstPartyCanonicalTags, '').replace(firstPartySocialUrlTags, ''));
  for (const [path, source] of sources) {
    assert.ok(!/https?:\/\//.test(source), `${path} contains a network url`);
  }
});

test('html contains no inline event handler attributes', () => {
  const html = projectFile('index.html');
  assert.ok(!/\s+on[a-z]+\s*=/i.test(html));
});

test('html uses a local module script and local stylesheet', () => {
  const html = projectFile('index.html');
  assert.match(html, /<script type="module" src="src\/app\.js"><\/script>/);
  assert.match(html, /<link rel="stylesheet" href="styles\.css">/);
});

test('html has no iframe object embed or external asset tags', () => {
  const html = projectFile('index.html');
  assert.ok(!/<iframe|<object|<embed|<img|<video|<audio/i.test(html));
});

test('canvas has an accessible role label and description', () => {
  const html = projectFile('index.html');
  assert.match(html, /<canvas[^>]*role="img"/);
  assert.match(html, /aria-label="A snowy neighborhood lane at dusk/);
  assert.match(html, /aria-describedby="controlHelp"/);
});

test('live regions are present for objectives and story feedback', () => {
  const html = projectFile('index.html');
  const matches = html.match(/aria-live="polite"/g) || [];
  assert.ok(matches.length >= 3);
});

test('all html buttons declare type button', () => {
  const html = projectFile('index.html');
  const buttons = [...html.matchAll(/<button\b[^>]*>/g)];
  assert.ok(buttons.length >= 10);
  for (const [tag] of buttons) {
    assert.match(tag, /type="button"/);
  }
});

test('personalization inputs are associated with labels', () => {
  const html = projectFile('index.html');
  assert.match(html, /<label for="recipientInput">/);
  assert.match(html, /<label for="senderInput">/);
  assert.match(html, /<label class="wide" for="dedicationInput">/);
});

test('touch controls include all four directions', () => {
  const html = projectFile('index.html');
  for (const direction of ['up', 'down', 'left', 'right']) {
    assert.match(html, new RegExp(`data-direction="${direction}"`));
    assert.match(html, new RegExp(`aria-label="Move ${direction}"`));
  }
});

test('touch interact control has an accessible name', () => {
  const html = projectFile('index.html');
  assert.match(html, /id="touchInteractButton"[^>]*aria-label="Interact"/);
});

test('keyboard instructions are exposed to users', () => {
  const html = projectFile('index.html');
  assert.match(html, /WASD or arrows to walk/);
  assert.match(html, /Space or Enter to interact/);
});

test('css includes visible focus styling', () => {
  const css = projectFile('styles.css');
  assert.match(css, /:focus-visible/);
  assert.match(css, /outline: 3px solid/);
});

test('css includes reduced motion handling', () => {
  const css = projectFile('styles.css');
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
});

test('css exposes touch controls on coarse pointers and small screens', () => {
  const css = projectFile('styles.css');
  assert.match(css, /@media \(pointer: coarse\)/);
  assert.match(css, /\.touch-controls/);
});

test('touch targets meet a minimum forty four pixel size', () => {
  const css = projectFile('styles.css');
  assert.match(css, /min-height: 44px/);
  assert.match(css, /min-width: 48px/);
  assert.match(css, /min-width: 78px/);
});

test('game frame permits touch scrolling into overlay panels on small screens', () => {
  const css = projectFile('styles.css');
  assert.doesNotMatch(css, /touch-action:\s*none/);
  assert.match(css, /\.game-frame\s*\{[^}]*touch-action:\s*manipulation/s);
  assert.match(css, /canvas\s*\{[^}]*touch-action:\s*manipulation/s);
  assert.match(css, /\.overlay-panel\s*\{[^}]*overflow:\s*auto/s);
});

test('source files do not use runtime randomness or wall clock time', () => {
  for (const path of ['src/engine.js', 'src/renderer.js', 'src/audio.js', 'src/app.js']) {
    const source = projectFile(path);
    assert.ok(!source.includes('Math.random'), `${path} uses Math.random`);
    assert.ok(!source.includes('Date.now'), `${path} uses Date.now`);
    assert.ok(!source.includes('new Date'), `${path} uses new Date`);
  }
});

test('source files do not use network APIs', () => {
  for (const path of runtimeFiles) {
    const source = projectFile(path);
    assert.ok(!source.includes('fetch('), `${path} uses fetch`);
    assert.ok(!source.includes('XMLHttpRequest'), `${path} uses XMLHttpRequest`);
    assert.ok(!source.includes('WebSocket'), `${path} uses WebSocket`);
    assert.ok(!source.includes('sendBeacon'), `${path} uses sendBeacon`);
  }
});

test('source files do not inject html strings', () => {
  for (const path of ['src/app.js', 'src/renderer.js', 'src/engine.js']) {
    const source = projectFile(path);
    assert.ok(!source.includes('innerHTML'), `${path} uses innerHTML`);
    assert.ok(!source.includes('outerHTML'), `${path} uses outerHTML`);
    assert.ok(!source.includes('insertAdjacentHTML'), `${path} uses insertAdjacentHTML`);
    assert.ok(!source.includes('document.write'), `${path} uses document.write`);
  }
});

test('source files do not use eval or dynamic module execution', () => {
  for (const path of runtimeFiles) {
    const source = projectFile(path);
    assert.ok(!/\beval\s*\(/.test(source), `${path} uses eval`);
    assert.ok(!/new Function/.test(source), `${path} uses new Function`);
    assert.ok(!/import\s*\(/.test(source), `${path} uses dynamic import`);
  }
});

test('app writes user visible strings through safe text content APIs', () => {
  const app = projectFile('src/app.js');
  assert.match(app, /\.textContent\s*=/);
  assert.match(app, /replaceChildren\(\)/);
  assert.ok(!app.includes('innerHTML'));
});

test('app implements a fixed timestep accumulator', () => {
  const app = projectFile('src/app.js');
  assert.match(app, /while \(accumulator >= WORLD\.fixedStep\)/);
  assert.match(app, /stepGame\(state, frameInput, WORLD\.fixedStep\)/);
  assert.match(app, /accumulator -= WORLD\.fixedStep/);
});

test('renderer is procedural canvas and does not load image assets', () => {
  const renderer = projectFile('src/renderer.js');
  assert.match(renderer, /createRadialGradient/);
  assert.match(renderer, /drawSnow/);
  assert.match(renderer, /drawLanterns/);
  assert.ok(!renderer.includes('new Image'));
  assert.ok(!renderer.includes('drawImage'));
});

test('audio is procedural WebAudio and does not load media assets', () => {
  const audio = projectFile('src/audio.js');
  assert.match(audio, /AudioContext/);
  assert.match(audio, /createOscillator/);
  assert.match(audio, /createGain/);
  assert.ok(!audio.includes('<audio'));
  assert.ok(!audio.includes('new Audio('));
});

test('audio unlock is only wired from user gesture handlers', () => {
  const app = projectFile('src/app.js');
  assert.match(app, /addEventListener\('keydown'[\s\S]*audio\.unlock\(\)/);
  assert.match(app, /addEventListener\('pointerdown'[\s\S]*audio\.unlock\(\)/);
  assert.match(app, /startButton\.addEventListener\('click', beginJourney\)/);
});

test('renderer receives reduced motion preference changes', () => {
  const app = projectFile('src/app.js');
  assert.match(app, /prefers-reduced-motion: reduce/);
  assert.match(app, /setReducedMotion/);
});

test('production and documentation files are ascii only', () => {
  for (const path of projectFiles) {
    const source = projectFile(path);
    assert.ok(!/[^\x00-\x7f]/.test(source), `${path} contains non ascii text`);
  }
});

test('production and documentation files contain no en dashes or em dashes', () => {
  for (const path of projectFiles) {
    const source = projectFile(path);
    assert.ok(!/[\u2013\u2014]/.test(source), `${path} contains a unicode dash`);
  }
});

test('production and documentation files contain no emoji', () => {
  for (const path of projectFiles) {
    const source = projectFile(path);
    assert.ok(!/\p{Extended_Pictographic}/u.test(source), `${path} contains emoji`);
  }
});

test('submission notes record the exact Bash build rule', () => {
  const notes = projectFile('SUBMISSION_NOTES.md');
  assert.match(notes, /Build your game using Bash\.tv, solo or with a team/);
});

test('submission notes record the exact html5 upload rule', () => {
  const notes = projectFile('SUBMISSION_NOTES.md');
  assert.match(notes, /public playable Bash link or an HTML5 upload/);
  assert.match(notes, /HTML5 upload accepted, Bash project link still required/);
});

test('submission notes record deadline prize and joined count verification', () => {
  const notes = projectFile('SUBMISSION_NOTES.md');
  assert.match(notes, /Dec 18 at 11:59 PM PT/);
  assert.match(notes, /first place `\$1,000`/);
  assert.match(notes, /Joined count shown: `46`/);
});

test('submission notes include upload steps and AI disclosure', () => {
  const notes = projectFile('SUBMISSION_NOTES.md');
  assert.match(notes, /Recommended itch\.io upload steps/);
  assert.match(notes, /Honest AI assistance disclosure/);
  assert.match(notes, /AI programming assistance/);
});

test('README documents controls personalization tests and architecture', () => {
  const readme = projectFile('README.md');
  assert.match(readme, /WASD or arrow keys/);
  assert.match(readme, /Personalization/);
  assert.match(readme, /npm test/);
  assert.match(readme, /Fixed timestep deterministic simulation/);
});

test('game screens do not use eyebrow or kicker labels above headings', () => {
  for (const path of ['index.html', 'styles.css', 'src/app.js']) {
    const source = projectFile(path);
    assert.ok(!/eyebrow|kicker/i.test(source), `${path} contains an eyebrow or kicker label`);
  }
});

test('sound toggle pressed state means sound is enabled', () => {
  const html = projectFile('index.html');
  const app = projectFile('src/app.js');
  assert.match(html, /id="muteButton" type="button" aria-pressed="true">Sound on/);
  assert.match(app, /aria-pressed', String\(!audio\.muted\)/);
});

test('title screen heading is not followed by a tagline or helper line', () => {
  const html = projectFile('index.html');
  assert.ok(!/<h2 id="titleHeading">[^<]+<\/h2>\s*<p class="panel-copy">/.test(html));
});

test('story panel returns keyboard focus to the canvas when it closes', () => {
  const app = projectFile('src/app.js');
  assert.match(app, /elements\.storyPanel\.contains\(activeElement\)/);
  assert.match(app, /elements\.canvas\.focus\(\)/);
});

test('mobile overlay panels can use viewport height instead of clipping inside the game frame', () => {
  const css = projectFile('styles.css');
  const mobileBlock = css.slice(css.indexOf('@media (max-width: 760px)'));
  assert.match(mobileBlock, /\.overlay-panel\s*\{[^}]*position:\s*fixed/s);
  assert.match(mobileBlock, /\.overlay-panel\s*\{[^}]*max-height:\s*calc\(100dvh - 24px\)/s);
});

test('gallery screenshots are crisp PNG files at the committed dimensions', () => {
  for (const [path, width, height] of [
    ['docs/preview-desktop.png', 1600, 1000],
    ['docs/preview-mobile.png', 780, 1688]
  ]) {
    const image = readFileSync(new URL(`../${path}`, import.meta.url));
    assert.equal(image[0], 0x89, `${path} is not a PNG`);
    assert.equal(image.subarray(1, 4).toString('ascii'), 'PNG');
    assert.equal(image.readUInt32BE(16), width, `${path} width`);
    assert.equal(image.readUInt32BE(20), height, `${path} height`);
  }
});

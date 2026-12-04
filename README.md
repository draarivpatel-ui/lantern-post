# LanternPost

LanternPost is a complete, zero dependency HTML5 micro-game built as a playable holiday gift. You walk through a quiet snowy neighborhood at dusk, gather four warm memories, light four paper lanterns, and assemble a personalized keepsake lantern card at the final doorstep.

The intended play time is about three to four minutes at a reading pace. A focused player can finish in less time, and the ending can be replayed with a different recipient, sender, and dedication.

## Story

The game is a gift for a grandparent or family member who kept the porch light on. Each object along the lane holds a piece of shared history:

1. A recipe card written in careful blue ink
2. A garden seed packet saved for spring
3. An old radio tune from a warm kitchen
4. A porch light key that remembers every door

When all four memories have been carried to their lanterns, the final doorstep opens into a short keepsake assembly sequence and a personalized ending card.

## Controls

Keyboard:

- WASD or arrow keys: walk
- Space or Enter: interact and advance story panels

Touch:

- On screen D pad: walk
- Interact button: interact and advance story panels
- Tap near a glowing object while close to it: interact

Other controls:

- Sound on or Sound off toggles the procedural music
- Restart returns to the personalization screen

## Personalization

The opening panel allows the player to set:

- Recipient, up to 48 characters
- Sender, up to 48 characters
- Dedication, up to 220 characters

User provided text is sanitized for control characters, length capped, and inserted with safe DOM text APIs. It is never interpreted as HTML.

## Running locally

No install step and no build step are required. Because the game uses JavaScript modules, serve the folder with any static file server. One simple option is:

```sh
python3 -m http.server 8080
```

Then open `http://localhost:8080/` from the project directory.

## Tests

The test suite uses the built in Node test runner and has no package dependencies:

```sh
npm test
```

The tests cover deterministic simulation, full playthrough completion, memory and lantern state, recipient text safety, and static HTML, CSP, accessibility, and offline constraints.

## Technical design

- HTML5 Canvas 2D procedural winter dusk renderer
- Fixed timestep deterministic simulation at 60 ticks per second
- Pure WebAudio music box chime synthesizer
- Audio context creation happens only inside user gesture handlers
- Keyboard and touch input
- Reduced motion support
- WCAG conscious contrast and visible focus states
- No external images, fonts, scripts, CDNs, network calls, or runtime dependencies
- Strict offline Content Security Policy

## Project layout

```text
index.html          Semantic game shell and strict CSP
styles.css          Responsive accessible presentation
src/engine.js       Pure deterministic simulation and story state machine
src/audio.js        Procedural WebAudio music box synthesizer
src/renderer.js     Procedural Canvas 2D winter renderer
src/app.js          Browser input, UI, fixed timestep loop, audio wiring
tests/              Node test suite
LICENSE             MIT license
SUBMISSION_NOTES.md Jam rule verification and upload checklist
```

# LanternPost submission notes

Verification date: 2026-12-03

## Exact jam rule verification

Source checked: `https://itch.io/jam/2026-holiday-bash`

Observed page facts at verification time:

- Page title: `Gift Game Jam ($2,000 in prizes + more)`
- Host: `Bash.tv`
- Joined count shown: `46`
- Header submission window: `2026-12-01 08:00:00` to `2026-12-19 07:59:59`
- Dates section: `Dec 18 at 11:59 PM PT` submissions close
- These close times are the same instant when PT is UTC minus eight hours
- Prizes: first place `$1,000`, second `$600`, third `$400`, totaling `$2,000`

The exact material rule text in the How to enter section says:

1. `Hit Join jam on this page.`
2. `Build your game using Bash.tv, solo or with a team. You can use other tools and assets you have permission to use.`
3. `Publish an itch.io page with a public playable Bash link or an HTML5 upload. Submit it here with your Bash project link and tell us who you made it for.`

The design text also says:

- `Pick someone in your life (or not), make them a game using Bash.tv, and keep it mini.`
- `A player should be able to finish your game in under five minutes.`
- The game `needs to have a story about why this is a gift for someone.`

## Bottom line on HTML5 versus Bash.tv

A standalone HTML5 itch.io upload is explicitly named as an acceptable publish format. However, the rules still say to build the game using Bash.tv and to submit the entry with a Bash project link. Therefore, this pure HTML5 implementation should not be treated as fully compliant by itself. The safest submission path is to recreate or import the game in Bash.tv, publish the resulting Bash project link, and use the HTML5 upload as the playable itch.io build or as a mirror of the Bash export.

In short: HTML5 upload accepted, Bash project link still required by the written rules.

## Fit against the jam constraints

LanternPost was designed around the written constraints:

- It is a mini game intended to take about three to four minutes
- Even a slow reading playthrough should remain under five minutes
- It is explicitly a gift for a recipient chosen by the player
- The opening screen explains the recipient and dedication
- The story is about carrying family memories through snow to a final porch light
- The ending is personalized and replayable

## Recommended itch.io upload steps

1. Create or open the Bash.tv project that corresponds to this game.
2. Confirm the Bash project is public enough for jam judges to inspect or play as required.
3. Zip the contents of `lantern-post/` so `index.html` is at the zip root, not inside a nested folder.
4. Create a new itch.io project page.
5. Choose the HTML5 project kind.
6. Upload the zip file and mark it as playable in the browser.
7. Set the viewport to 960 by 540 or use a responsive embed option if available.
8. Enable mobile friendly orientation if desired, since touch controls are included.
9. Add a clear description naming who the gift is for and why.
10. Add the Bash.tv project link prominently in the jam submission fields and page description.
11. Submit the itch.io page to the 2026 Gift Game Jam before Dec 18 at 11:59 PM PT.
12. Play the uploaded browser version once after upload, including audio unlock, keyboard input, touch input, and completion.

## Honest AI assistance disclosure

Suggested disclosure for the itch.io page:

`LanternPost was created with AI programming assistance from Devin, using original procedural code, Canvas 2D graphics, and WebAudio synthesis. No external art, audio, fonts, libraries, or copied assets are included. The concept, recipient dedication, testing, and final submission responsibility remain with the human entrant.`

This disclosure should be adjusted if the human entrant later recreates the game in Bash.tv or substantially edits the implementation.

## Asset and licensing notes

- All visuals are generated procedurally at runtime with Canvas 2D
- All music and sound effects are generated procedurally at runtime with WebAudio
- No external assets are downloaded or embedded
- The implementation is MIT licensed
- The recipient text is local to the player browser session and is not transmitted anywhere by this project

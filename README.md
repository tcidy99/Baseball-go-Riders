# Baseball, Go Riders!

Game is live at https://tcidy99.github.io/Baseball-go-Riders/

A 10U baseball web game for the Rough Riders, in a single HTML file. For internal sharing only.

## How to play

- Open `index.html` in a browser. Nothing to install and no server needed.
- To play online, turn on GitHub Pages under Settings → Pages → Deploy from a branch → `main` / root, then open the link it gives you.

The game starts in English. Use the 中文 button at the top to switch to Chinese; the choice is remembered in that browser.

## Base running

Offense has two modes, switched with the Running button at the top. In **coach** mode (default) runners run on their own and you can step in at any time: tap a runner or press 1 / 2 / 3 / B, then G to go or F to go back. With no runner selected, G and F move everyone. (G also calls a steal while the pitch is coming.) **Auto** mode leaves it all to the computer.

Runners accelerate from a standstill and have to brake before turning around. A runner caught between bases is in a rundown: the fielders have to chase him down and tag him.

Click or tap the game title to read the release notes (the `RELEASES` list in `index.html`).

## Modes

- **Quick game**: a random 10U opponent and a full 3-inning game. Pick pitcher or catcher: pitch or catch and field in the top half, bat in the bottom half.
- **Tournament**: USSSA style. Pool games, then seeded Gold / Silver / Bronze single-elimination brackets.
- **Practice**: fielding, catcher, pitcher and batter on their own.

Settings and progress are saved in each player's own browser, so one player's changes don't affect anyone else.

The page loads a font from Google Fonts. Offline, it falls back to a system font and the game still works.

## Clutch challenges and season play

Eight scenarios use the regular controls. Retry to improve your stars. In standard fielding practice, press R or tap Retry play before the next batter to repeat the hit with the previous score, outs and runners.

Riders season includes six regular games and a championship for the two highest ranked teams. Other fixtures are simulated. The browser saves completed games and individual totals locally. Season XP increases the batting sweet spot by 1% per five XP, capped at 5%. Switching browsers or clearing site data can remove progress.

New Riders rosters use the same default skin as Hudson. Player cards still support individual appearance edits.

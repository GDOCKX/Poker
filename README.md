# Back room hold'em

A no-limit Texas Hold'em game in 3D, played in the browser against computer opponents. It has a career with five tables and bosses, free games (tournament, turbo or cash), and five art styles.

## Play

Open `index.html` in a browser. There is nothing to install or build. An internet connection is needed, because three.js and the fonts load from the web.

To play online with GitHub Pages: open the repository's Settings, choose Pages, pick "Deploy from a branch", then the `main` branch and the `/ (root)` folder.

Progress is saved in the browser, separately on each device.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page, its styling and the menus |
| `game.js` | Runs the game: turns, buttons, saving, the career map |
| `engine.js` | Poker rules, shuffling and how the opponents decide |
| `career.js` | Career tables, prizes, and what rivals remember |
| `club.js` | Statistics, trophies and hints |
| `lines.js` | What everyone says at each table |
| `sound.js` | All sounds, made in code |
| `scene.js` | The 3D table, people and camera |
| `looks.js` | The art styles |
| `style-*.jpg` | Pictures for the style menu |

Uses [three.js](https://threejs.org) 0.159 (MIT licence).

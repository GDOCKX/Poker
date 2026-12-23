# Back room hold'em

A no-limit Texas Hold'em game in 3D, played in the browser against computer opponents. It has a career with five tables and bosses, free games (tournament, turbo or cash), and five art styles.

## Play

Open `index.html` in a browser. There is nothing to install or build, and no internet connection is needed. When the game runs on a website, Settings also has a button that downloads it as one file for offline use.

To play online with GitHub Pages: open the repository's Settings, choose Pages, pick "Deploy from a branch", then the `main` branch and the `/ (root)` folder.

## Install on an Android phone

Once the game is online with GitHub Pages, open its link in Chrome on the phone and wait for the table to appear. Then open Settings in the game and tap Install, or use Chrome's menu and "Add to Home screen". After that it also works without internet, and it picks up new versions when there is internet.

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
| `offline.js` | Packs the game into one file for offline use |
| `sw.js` | Keeps a copy on the device, so the installed game works offline |
| `manifest.webmanifest`, `icon-*.png` | Name and icon of the installed app |
| `three.min.js` | The three.js 3D library |
| `*.woff2` | The fonts Rokkitt and Figtree |
| `style-*.jpg` | Pictures for the style menu |

Uses [three.js](https://threejs.org) 0.159 (MIT licence) and the fonts Rokkitt and Figtree (SIL Open Font License 1.1).

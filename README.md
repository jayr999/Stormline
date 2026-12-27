# Stormline

A first-person city game: swing between towers on a grapple hook, drive and fly almost anything, fight gangs, knock buildings down, build your own maps, and play with friends.

## Play

**[Download Stormline.exe](https://github.com/jayr999/Stormline/releases/latest/download/Stormline.exe)** (Windows, nothing to install)

Windows may say it doesn't recognise the app, because it isn't signed. If you're happy to run it, click **More info**, then **Run anyway**.

## Play with friends

Everyone needs the same version. Open **Play with friends**, then either **Host a game** and share the six-character code, or type in a friend's code. On the same Wi-Fi, games also show up in a list.

## What's here

| Folder | What it is |
| --- | --- |
| `src` | The game: page, code, shaders, sound and scanned textures |
| `app` | The Windows program, with the whole game in `app/Stormline.html` |

Run it from source with `npm install` and `npm start`. Raising the version in `package.json` on `main` builds the exe and adds it to Releases.

## Credits

Built with [three.js](https://threejs.org) (MIT) and [Electron](https://www.electronjs.org) (MIT). Fonts: Barlow and Big Shoulders Display (SIL Open Font License). Scanned rocks, bark and cobbles from [Poly Haven](https://polyhaven.com) (CC0).

# FrontierLords
Turn-based fantasy settlement strategy with RPG and exploration elements

Progress is saved automatically in the current browser and restored after reloading. Save now retries or replaces a blocked local save with confirmation. Restarting a scenario asks before replacing progress. Saves are local, versioned, and validated; they are not cloud backups or tamper-proof.

A new game uses a random map seed from 0 to 4294967295. Choose the scenario mode, then confirm Start new game to get a new map. The read-only map identifier is shown in the resource bar. The seed and progress, including a newly started game before its first move, are restored from local saves. Existing version 1–3 saves are supported.

### Scenario modes

Classic keeps the original rules and v1 save format. Rival Frontier adds a deterministic opponent that claims one adjacent unexplored land tile per turn (up to two starting with turn 8), preferring forest or hills. The first claim starts at the edge of the map; if surrounded, the rival can start from a new edge tile. Exploration blocks expansion; entering and clearing a rival tile removes its claim. The rival wins at 24 claims unless the player achieves victory on that turn. Rival saves use v3. Existing v2 saves load without progress loss and use the stronger rival rules on subsequent turns; classic v1 saves are unchanged. Both modes support random map selection, English/Russian, keyboard movement when the map is focused, and a text alternative to the terrain map.

### Play and verify

[Open the game](https://stanleyll0yd.github.io/FrontierLords/). On a touch screen, tap an adjacent accessible tile or use the direction buttons. With a keyboard, focus the visual map and use arrow keys, or navigate to the direction buttons. Open Text map for terrain and markers in coordinate rows and columns; it opens automatically if Canvas is unavailable.

Run `node --test` with Node.js 24, Bash, jq and GNU tar. `node scripts/qualify-browser.mjs` also requires installed Google Chrome (or `CHROME_BIN` pointing to Chromium). Browser qualification runs on an isolated local copy of the exact Pages archive and does not replace physical device or assistive technology testing.

The game is served from the Pages archive, not directly from the source public directory. For local use, run `bash scripts/package-pages.sh /tmp/frontier-pages.tar`, extract the archive to a new directory and serve that directory over HTTP. Cache revisions are generated during packaging. The scenario profile in `src/rules.mjs` is fixed for save versions 1–3; future rule changes require explicit compatibility qualification.

### License

FrontierLords is free software licensed under the [GNU Affero General Public License, version 3 only](LICENSE) (SPDX: `AGPL-3.0-only`). You may use, study, modify and share it, including commercially, subject to the license. Modified versions offered over a network must offer their corresponding source to users as required by section 13. Third-party tooling remains subject to its own licenses. The game is provided without warranty.

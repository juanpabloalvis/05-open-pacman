# AGENTS.md

## What this is

Vanilla JS/HTML/CSS Pac-Man MVP. Learning project for spec-driven development. There is **no** `package.json`, build step, dev server, linter, or test suite — do not invent tooling; verify changes by opening the page in a browser.

## Run

Open `src/index.html` directly in a browser. Plain `file://` works (no ES modules, no fetch).

## Architecture

- Scripts are classic `<script>` tags, **not** modules. Files communicate through `window.*` globals assigned at the bottom of each file (`window.MAZE`, `window.PACMAN_START`, `window.createGame`, `window.update`, `window.DIRS`, `window.draw`).
- Load order in `src/index.html` matters: `maze.js` → `game.js` → `render.js` → `main.js`. `main.js` calls `createGame()` at top level, so reordering or adding scripts can break startup.
- Layer responsibilities (keep them separated):
  - `maze.js` — static level data and spawn constants (`MAZE`, `TUNNEL_ROW`, `PACMAN_START`, `GHOST_STARTS`).
  - `game.js` — state and rules: `createGame()`, `update()`. No DOM/canvas access.
  - `render.js` — canvas drawing only: `draw( ctx, game, frame )`.
  - `main.js` — keyboard input, overlay screens, `requestAnimationFrame` loop.

## Game model gotchas

- Maze is authored as 31 strings of 28 chars in `maze.js`: `#`=wall(1), `.`=dot(2), space=empty(0), `-`=ghost-pen door(3). Edit the strings, not the parsed matrix.
- `MAZE` must stay pristine; `createGame()` copies it into `game.grid`. Rendering reads `game.grid` so eaten dots disappear — never render from `MAZE`.
- Coordinates are tile-based (cell x,y, origin top-left). Pixels = cell × `TILE` (20) in `render.js`.
- Movement is fractional (Pac-Man 1/8 cell/frame, ghosts 1/10). Turns are only applied when the actor is aligned to a cell center (`aligned()`). Keep speeds as exact `1/N` fractions or the alignment snapping breaks.
- Tunnel wrap-around applies only on `TUNNEL_ROW` (14). Ghosts pass the pen door (3); Pac-Man cannot.
- Game states: `'start' | 'playing' | 'won' | 'lost'`.

## Conventions

- Code comments, UI strings, and docs are in **Spanish** — match that when editing.
- JS style: spaces inside parentheses `foo( a, b )` and inside brackets `grid[ y ][ x ]`, semicolons, and a `// file.js` header comment stating the file's responsibility and its global dependencies at the top of each JS file.

## Spec workflow

New features are expected to start from a spec, not from code. Use the repo-local `spec` skill (`.agents/skills/spec/`): specs are written to `specs/NN-slug.md` (two-digit sequential numbering; the folder does not exist yet, so the first spec is `01-`).

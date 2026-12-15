# Gremlin FPS

A browser-based multiplayer first-person shooter. Three.js client, authoritative
Node.js/WebSocket game server, client-side prediction with server reconciliation.

## Project layout

```
shared/   Types, arena layout, and movement/collision math shared by client & server
server/   Authoritative Node.js WebSocket game server (game loop, hit detection, respawns)
client/   Three.js browser client (rendering, input, HUD, networking)
```

Both `server` and `client` import directly from `shared/` via relative paths, so
gameplay math (movement, arena geometry) can never drift between prediction and
the authoritative simulation.

## Requirements

- Node.js 20+

## Running locally

```bash
npm install
npm run dev
```

This starts the game server on `ws://localhost:8080/ws` and the client dev
server (Vite) on `http://localhost:5173`. Open the client URL in two browser
tabs/windows to play against yourself, or share your machine's address on a
LAN to play with others.

Controls: `WASD` to move, mouse to look (click the canvas to lock the
pointer), `Shift` to sprint, `Space` to jump, left click to shoot.

## Scripts

Run from the repo root (applies to both workspaces where relevant):

- `npm run dev` — server + client in watch mode
- `npm run typecheck` — type-check server and client
- `npm test` — run the server's test suite (movement, hit detection, game room)
- `npm run build` — production client build (output in `client/dist`)
- `npm run start` — run the game server (`server/src/index.ts` via `tsx`)

## How the netcode works

- The server runs an authoritative tick loop (30 Hz, `shared/protocol.ts:TICK_RATE`)
  that applies queued player inputs, resolves collisions against the arena, and
  broadcasts world snapshots to every connected client.
- The client predicts its own movement locally the instant a key is pressed
  (`client/src/game/LocalPlayer.ts`), using the exact same `stepMovement`
  function the server uses. When a snapshot arrives, the client snaps to the
  authoritative position and replays any inputs the server hasn't processed
  yet (reconciliation), so movement feels instant without desyncing from the
  server.
- Remote players are smoothed toward their latest known position each frame
  rather than rendered at raw network tick rate.
- Shooting is hitscan and always resolved on the server: the client sends the
  camera's origin/direction, the server raycasts against other players'
  hitboxes, applies damage, and broadcasts `hit`/`kill` events. The client
  only uses its own raycast for the tracer visual, never for damage.

## Deploying the server

The server is a single Node process with no build step (it runs its
TypeScript directly via `tsx`). A `Dockerfile` is included:

```bash
# from the repo root
docker build -f server/Dockerfile -t gremlin-server .
docker run -p 8080:8080 gremlin-server
```

Any host that runs a long-lived Node/Docker process and allows WebSocket
connections works (Fly.io, Railway, Render, a VPS, etc.). Set `PORT` if the
platform requires a specific port.

## Deploying the client

`npm run build -w client` produces a static site in `client/dist` that can be
hosted anywhere (Netlify, Vercel, GitHub Pages, a CDN bucket). Point it at
your deployed server with the `VITE_WS_URL` build-time env var, e.g.:

```bash
VITE_WS_URL=wss://your-server-host/ws npm run build -w client
```

If unset, the client defaults to `ws(s)://<the page's own host>/ws`, which
works out of the box if you reverse-proxy `/ws` on the same origin as the
client.

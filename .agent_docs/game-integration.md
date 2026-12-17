# Unity game integration (optional postMessage layer)

The website works fully without any game messages. Compatible Unity
WebGL games (embedded or self-hosted) may optionally notify the portal
via `window.postMessage`. Unity Play is NOT assumed to expose these
events; external games simply open in a new tab.

## Events

`GAME_READY`, `GAME_STARTED`, `GAME_PAUSED`, `GAME_RESUMED`,
`GAME_OVER`, `SCORE_UPDATED`, `HIGH_SCORE_UPDATED`, `GAME_EXITED`

## Message shape (game -> portal)

```js
window.parent.postMessage(
  { type: "GAME_OVER", gameId: "mango-catcher", score: 120 },
  "https://portal-origin.example" // exact portal origin, never "*"
);
```

In Unity WebGL this is sent from a `.jslib` plugin or
`Application.ExternalCall`-style bridge in the game's own repo
(not modified from here).

## Validation (js/player.js `handleGameMessage`)

A message is accepted only when ALL hold:

- `event.source` is the exact game iframe's `contentWindow`.
- `event.origin` equals the origin of the configured `gameUrl`.
- `data` is an object, `data.gameId` equals the current game id.
- `data.type` is one of the supported events above.
- `data.score`, when present, is a finite non-negative number.

Accepted events are re-dispatched as a `zori:game-event` CustomEvent
on `document` for future features (achievements, verified share
scores). Scores are never trusted for anything competitive without a
backend.

## Embedded origin allow-list

Embedded games load only when the `gameUrl` origin is the portal's own
origin or is listed in the catalog entry's optional `allowedOrigins`
array. Otherwise the player shows an "Open Game" fallback link and
does not iframe the game. Platform embedding restrictions are never
bypassed.

## Self-hosted builds

Place Unity WebGL output under `games/<game-id>/` (`index.html`,
`Build/`, `TemplateData/`), set `"launchMode": "self-hosted"` and
`"gameUrl": "games/<game-id>/index.html"`. Verify Brotli/Gzip
`Content-Encoding` + MIME headers on the host first (see
deployment.md). Do not commit large builds unless the deployment
strategy explicitly requires it.

Routing note: only Mini Games use play.html + postMessage integration.
Zori Originals use original.html detail pages; download/play links come
from the catalog `downloadLinks` array when real links exist.

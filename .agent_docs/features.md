# Features

Implemented:
- Home page with hero, search, category filter chips
- Featured Game, New Games, All Games sections from `data/games.json`
- Search across title / Myanmar title / description / category
- Favorites (♥) persisted in LocalStorage, shown on home
- Recently Played persisted in LocalStorage (recorded on launch)
- Category preference persisted in LocalStorage
- Game details/player page `play.html?game=<id>`:
  9:16 portrait stage, preview art, Play / Coming Soon / Maintenance states,
  fullscreen, favorite, share (Web Share API with clipboard fallback),
  how-to-play, controls, back link
- Loading, empty, and error states on home and player pages
- Invalid/missing game id handling; catalog validation; safe-URL checks
- Responsive mobile-first layout, Myanmar font fallback stack
- 404 page; original SVG logo, favicon, and Mango Catcher thumbnail

Not implemented (by design): accounts, backend, leaderboards,
fake player counts/reviews/ratings.

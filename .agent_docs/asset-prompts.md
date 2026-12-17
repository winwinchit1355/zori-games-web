# Asset prompts — Zori Games portal

Consistency: original cute chibi mango mascot (golden mango, mint leaf,
rosy cheeks), purple #6C5CE7 / mango #FFBE0B / coral #FF6B81 / mint
#39C6A3 palette, soft flat illustration, clean silhouettes, no text in
artwork (text is added in HTML), no copyrighted characters.

| Asset | File | Size | Usage |
|---|---|---|---|
| Logo | assets/branding/zori-logo.svg | SVG | Header brand |
| App icon | assets/branding/zori-icon.svg | 1024×1024 | Future app/store |
| Favicon | favicon.svg | SVG | Browser tab |
| Game thumbnail | assets/thumbnails/<id>.svg | 600×600 | Cards (1:1) |
| Featured banner | assets/banners/<id>.svg | 1600×700 | Featured + player preview |
| Mobile banner | (crop of banner) | 900×900 | Future use |
| Social share | assets/images/og-zori-games.svg | 1200×630 | Open Graph |
| Empty favorites | assets/images/empty-favorites.svg | 400×300 | Favorites empty state |
| Empty history | assets/images/empty-history.svg | 400×300 | Recent empty state |
| No results | assets/images/no-results.svg | 400×300 | Search empty / 404 |
| Unavailable | assets/images/game-unavailable.svg | 400×300 | Errors + image fallback |
| Loading | assets/images/loading.svg | 120×120 | Loading indicator |

## AI generation prompts (replace SVG placeholders with final art)

- Thumbnail (600×600, square): "Cute chibi Myanmar village boy with
  bamboo khamauk hat and thanaka holding a woven basket under a big
  mango tree, ripe mangoes falling, soft hand-painted 2D game art,
  purple/mango-yellow/mint palette, bright sky, no text, square
  composition, character centered lower third."
- Banner (1600×700, wide): same scene, wide composition, tree canopy
  across the top, clear sky space on the sides, no text.
- Logo/icon: "Minimal cute mango mascot face with mint leaf on rounded
  purple square, flat vector style, bold silhouette readable at 32px,
  no text."
- Empty states: "Single cute mango mascot with [heart outline / clock /
  magnifying glass], soft lavender background, flat illustration, lots
  of empty space, no text."
- Social share (1200×630): "Mango mascot centered on purple background
  with confetti dots, space below for title text added later."

Keep generated text out of illustrations; add titles in HTML/CSS.
Prefer WebP/AVIF exports for raster art; keep SVG for icons/logo.

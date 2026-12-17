# Testing

Static checks (run after changes):
- ES module syntax: parse every js/*.js with Node vm.SourceTextModule
  (`node --experimental-vm-modules`), since plain `node --check`
  treats files as CommonJS.
- Parse data/games.json, data/categories.json, data/settings.json.
- Grep HTML/JS/CSS for absolute paths (`href="/`, `src="/`) — none.
- Grep for fake stats (ratings/player counts) — none.
- Serve locally (`python -m http.server`) and curl every page, CSS,
  JS, JSON and SVG asset expecting HTTP 200.
- Measure initial page weight (HTML+CSS+JS+JSON+first images, excl.
  Google Fonts) against the <1MB aim.

Manual checks still needed (browser/device, not run here):
- Viewports 320x568, 375x667, 390x844, 430x932, 768x1024,
  1366x768, 1920x1080; bottom nav safe area; grid columns.
- Search EN/MM + category, favorites/recent persistence + migration,
  clear-history dialog, share/clipboard/fullscreen on mobile,
  popup-blocked external launch, invalid id, offline banner.

Record results honestly: passed / failed / not run.

Restructure checks 2026-12-17: node --check both bundles OK; JSON parse
OK; curl sweep 19 paths HTTP 200; simulated file:// (fetch rejected,
embedded fallback) render: home featured+spotlight, mini mango-only +
Casual chip only, originals Thaton-only, original detail + invalid id,
feedback unavailable note — all passed. Responsive viewport/browser
tests (320-1920, modal keyboard, hamburger, share) NOT run here.

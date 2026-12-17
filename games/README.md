# Self-hosted game builds

Future Unity WebGL builds live here, one folder per game:

```
games/mango-catcher/
├── index.html
├── Build/
└── TemplateData/
```

Then set the catalog entry in `data/games.json` to
`"launchMode": "self-hosted"` and `"gameUrl": "games/mango-catcher/index.html"`.

Do not commit large generated builds unless the deployment strategy
explicitly requires it. Before self-hosting, verify the host serves the
correct compression headers for the Unity build (Brotli `.br` /
Gzip `.gz` files need `Content-Encoding` and the right MIME types),
otherwise the game will not load in the browser. See
`.agent_docs/deployment.md` and `.agent_docs/game-integration.md`.

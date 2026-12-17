import json, re, pathlib
games=pathlib.Path('data/games.json').read_text().strip()
cats=pathlib.Path('data/categories.json').read_text().strip()
j=pathlib.Path('js/games.js'); src=j.read_text()
src=re.sub(r'export const FALLBACK_GAMES = \[.*?\n\];','export const FALLBACK_GAMES = '+games+';',src,flags=re.S)
src=re.sub(r'export const FALLBACK_CATEGORIES = \[.*?\n\];','export const FALLBACK_CATEGORIES = '+cats+';',src,flags=re.S)
j.write_text(src); print('fallback synced')

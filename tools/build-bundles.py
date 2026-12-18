import re, pathlib
base=['utils','storage','analytics','guest','favorites','history','progress','games','search','share','components']
def bundle(entry,out):
    parts=['/* Generated classic bundle for file:// + static hosting. Source modules in js/. Regenerate: python tools/build-bundles.py */','(() => {']
    for name in base+[entry]:
        src=pathlib.Path(f'js/{name}.js').read_text()
        src=re.sub(r'^import [\s\S]*?;\n','',src,flags=re.M)
        src=re.sub(r'^export (?=(const|function|async function|let|var|class))','',src,flags=re.M)
        src=src.replace('const KEY =', f'const KEY_{name} =').replace('(KEY,', f'(KEY_{name},').replace('=== KEY)', f'=== KEY_{name})')
        parts.append(f'/* --- {name}.js --- */\n'+src)
    parts.append('})();')
    pathlib.Path(out).write_text('\n'.join(parts))
bundle('app','js/app.bundle.js')
bundle('player','js/player.bundle.js')
print('bundles built')

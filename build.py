from pathlib import Path
import shutil
root=Path(__file__).resolve().parent
dist=root/'dist';dist.mkdir(exist_ok=True)
ui=(root/'ui.js').read_text(encoding='utf-8').replace('/*PAIR_CODE*/',(root/'pair-ui.js').read_text(encoding='utf-8'))
js='\n'.join((root/name).read_text(encoding='utf-8') for name in ['data.js','core.js','share.js','pair-codec.js'])+'\n'+ui
assert '</script' not in js.lower()
html=(root/'shell.html').read_text(encoding='utf-8').replace('/*STYLE*/',(root/'style.css').read_text(encoding='utf-8')).replace('/*SCRIPT*/',js)
(dist/'index.html').write_text(html,encoding='utf-8')
for name in ['share-cover.png','favicon.svg']:
    if (root/'assets'/name).exists(): shutil.copy2(root/'assets'/name,dist/name)
print('Static build OK: dist/index.html')

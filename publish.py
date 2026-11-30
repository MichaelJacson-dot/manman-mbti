from pathlib import Path
import shutil
root=Path(__file__).resolve().parent
docs=root/'docs'
docs.mkdir(exist_ok=True)
for name in ['index.html','favicon.svg','share-cover.png']:
    shutil.copy2(root/'dist'/name,docs/name)
(docs/'.nojekyll').write_text('',encoding='utf-8')
print('GitHub Pages files ready: docs/')

from pathlib import Path
from PIL import Image, ImageOps
import json, hashlib, re
root=Path(__file__).resolve().parent
mapping={}
original_bytes=preview_bytes=0
for source in sorted((root/'images').rglob('*.jpg')):
    rel=source.relative_to(root).as_posix()
    dest=root/'previews'/source.relative_to(root/'images').with_suffix('.webp')
    dest.parent.mkdir(parents=True,exist_ok=True)
    version=hashlib.sha256(source.read_bytes()).hexdigest()[:12]
    with Image.open(source) as image:
        image=ImageOps.exif_transpose(image).convert('RGB')
        image.thumbnail((1400,1400),Image.Resampling.LANCZOS)
        image.save(dest,'WEBP',quality=86,method=4)
    mapping[rel]=dest.relative_to(root).as_posix()+'?v='+version
    original_bytes+=source.stat().st_size
    preview_bytes+=dest.stat().st_size
(root/'preview-map.js').write_text('window.galleryPreviewMap = '+json.dumps(mapping,separators=(',',':'))+';\n',encoding='utf-8')
index=root/'index.html'
html=index.read_text(encoding='utf-8')
for rel,preview in mapping.items():
    display=preview.split('?')[0]
    html=re.sub(r'src="(?:'+re.escape(rel)+'|'+re.escape(display)+r')(?:\?[^"]*)?"',lambda m:'src="'+preview+'"',html)
map_version=hashlib.sha256((root/'preview-map.js').read_bytes()).hexdigest()[:12]
html=re.sub(r'preview-map\.js(?:\?[^"]*)?', 'preview-map.js?v='+map_version,html)
index.write_text(html,encoding='utf-8')
print(f'{len(mapping)} display previews; originals {original_bytes/1048576:.2f} MiB, previews {preview_bytes/1048576:.2f} MiB; reduction {100*(1-preview_bytes/original_bytes):.1f}%')
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit, unquote
import xml.etree.ElementTree as ET
root = Path(__file__).resolve().parents[1]
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = []
    def handle_starttag(self, tag, attrs):
        for key, value in attrs:
            if key in ('href', 'src') and value:
                self.links.append(value)
errors = []
for file in [root/'index.html', *root.glob('produtos/*.html'), *root.glob('comercial/*.html')]:
    parser = Page()
    parser.feed(file.read_text(encoding='utf-8'))
    for link in parser.links:
        u = urlsplit(link)
        if u.scheme or u.netloc or not u.path or u.path.startswith('/'):
            continue
        target = file.parent / unquote(u.path)
        if not target.exists():
            errors.append(f'{file.relative_to(root)}: {link}')
for node in ET.parse(root/'sitemap.xml').getroot():
    url = node[0].text
    prefix = 'https://japaprp.github.io/portifolio/'
    if not url.startswith(prefix) or not (root / url[len(prefix):]).exists():
        errors.append(f'sitemap: {url}')
if errors:
    raise SystemExit('\n'.join(errors))
print('Static local links and sitemap: OK')

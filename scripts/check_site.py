"""Verify public routes, links, fragments, media references and sitemap."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
import posixpath
import re
from urllib.parse import urlsplit, unquote
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'japaprp.github.io'
BASE = '/portifolio/'
UNSAFE_PATH = re.compile(r'(^|/)(backups?|tmp|tmp_restore[^/]*|restore-temp[^/]*|noop[^/]*|preview-premium\.html|\.env(?:\.[^/]+)?|AUDITORIA[^/]*)($|/)', re.IGNORECASE)
MEDIA = re.compile(r"""(["'])(\./assets/[^"'\s]+\.(?:jpe?g|png|gif|webp|svg|mp4))\1""", re.IGNORECASE)
REQUIRED = {
    'index.html',
    'produtos/hort-fruit.html', 'produtos/lanchonete.html',
    'produtos/leitor-codigo.html', 'produtos/perifa-pro.html',
    'produtos/portal-rh.html', 'produtos/salao-da-lu.html',
    'demos/lanchonete/index.html', 'demos/lanchonete/painel-operacao.html',
    'demos/leitor-codigo/index.html', 'demos/rh/index.html',
    'comercial/estudos-caso.html', 'comercial/visao-geral.html',
}


class Page(HTMLParser):
    def __init__(self, source):
        super().__init__()
        self.ids = []
        self.links = []
        self.navigation_links = []
        self.in_head = False
        self.in_title = False
        self.lang = ''
        self.titles = []
        self.descriptions = []
        self.canonicals = []
        self.robots = set()
        self.feed(source)
        self.links.extend(url for _, url in MEDIA.findall(source))

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag == 'html':
            self.lang = (data.get('lang') or '').strip()
        if tag == 'head':
            self.in_head = True
        if self.in_head:
            if tag == 'title':
                self.in_title = True
                self.titles.append('')
            elif tag == 'link' and 'canonical' in (data.get('rel') or '').lower().split():
                self.canonicals.append((data.get('href') or '').strip())
            elif tag == 'meta':
                name = (data.get('name') or '').lower().strip()
                content = (data.get('content') or '').strip()
                if name == 'description':
                    self.descriptions.append(content)
                elif name in ('robots', 'googlebot', 'bingbot'):
                    self.robots.update(re.split(r'[,;\s]+', content.lower()))
        if data.get('id'):
            self.ids.append(data['id'])
        if tag == 'a' and data.get('name'):
            self.ids.append(data['name'])
        if tag in ('a', 'area') and data.get('href'):
            self.navigation_links.append(data['href'])
        for key in ('href', 'src', 'poster'):
            if data.get(key):
                self.links.append(data[key])

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        elif tag == 'head':
            self.in_title = self.in_head = False

    def handle_data(self, data):
        if self.in_title:
            self.titles[-1] += data


def metadata_errors(page, url):
    """Check explicitly indexable pages against their sitemap entry."""
    errors = []
    if page.canonicals != [url]:
        errors.append(f'canonical ausente, duplicada ou diferente de {url}')
    if len(page.titles) != 1 or not page.titles[0].strip():
        errors.append('esperado um título não vazio no head')
    if len(page.descriptions) != 1 or not page.descriptions[0]:
        errors.append('esperada uma descrição não vazia no head')
    if not page.lang:
        errors.append('idioma do documento não informado')
    if page.robots.intersection(('noindex', 'none')):
        errors.append('diretiva de não indexação conflita com o sitemap')
    return errors


def relative_destination(source, value, files):
    u = urlsplit(value)
    if u.netloc:
        if u.netloc.lower() != ORIGIN or not u.path.startswith(BASE):
            return None
        path = unquote(u.path[len(BASE):])
    elif u.scheme:
        return None
    else:
        path = unquote(u.path)
        if path.startswith('/'):
            if not path.startswith(BASE):
                raise ValueError('rota absoluta fora da base')
            path = path[len(BASE):]
        elif path:
            path = posixpath.join(posixpath.dirname(source), path)
        else:
            path = source
    path = posixpath.normpath(path)
    if path in ('.', ''):
        path = 'index.html'
    if path == '..' or path.startswith('../'):
        raise ValueError('rota escapando da base')
    index = path.rstrip('/') + '/index.html'
    if path not in files and index in files:
        path = index
    return path, unquote(u.fragment)


def validate(files):
    errors = []
    for p in sorted(files):
        if UNSAFE_PATH.search(p) or p in ('x.txt', 'assets/branding/section5-marker.txt'):
            errors.append(f'artefato interno/temporário: {p}')
    for missing in sorted(REQUIRED - files.keys()):
        errors.append(f'rota essencial ausente: {missing}')
    pages = {p: Page(source or '') for p, source in files.items() if p.endswith('.html')}
    for path, page in pages.items():
        for alias, count in Counter(page.ids).items():
            if count > 1:
                errors.append(f'{path}: ID duplicado {alias}')
        for href in sorted(set(page.navigation_links)):
            target = urlsplit(href)
            if (target.netloc.lower() == ORIGIN and target.path.startswith(BASE)) or (
                    not target.netloc and not target.scheme and target.path.startswith(BASE)):
                errors.append(f'{path}: link de navegação exige rota relativa para manter a prévia: {href}')
        for match in set(page.links):
            try:
                url = relative_destination(path, match, files)
            except ValueError as exc:
                errors.append(f'{path}: {match} ({exc})')
                continue
            if url is None:
                continue
            dest, fragment = url
            if dest not in files:
                errors.append(f'{path}: destino inexistente {match}')
            elif fragment and dest in pages and fragment not in pages[dest].ids:
                errors.append(f'{path}: âncora inexistente {match}')
    sitemap_count = 0
    if files.get('sitemap.xml'):
        try:
            urls = ET.fromstring(files['sitemap.xml'])
            seen = set()
            for loc in urls.findall('{*}url/{*}loc'):
                value = loc.text or ''
                u = urlsplit(value)
                if (u.scheme != 'https' or u.netloc != ORIGIN
                        or not u.path.startswith(BASE) or u.query or u.fragment):
                    errors.append(f'sitemap: URL não canônica {value}')
                    continue
                dest = relative_destination('index.html', value, files)[0]
                if dest not in pages or dest == '404.html':
                    errors.append(f'sitemap: não é uma página pública válida: {value}')
                else:
                    errors.extend(f'{dest}: {message}' for message in metadata_errors(pages[dest], value))
                if dest in seen:
                    errors.append(f'sitemap: rota duplicada {value}')
                seen.add(dest)
                sitemap_count += 1
            missing = REQUIRED - seen
            if missing:
                errors.append('sitemap: ausentes ' + ', '.join(sorted(missing)))
        except (ET.ParseError, ValueError) as exc:
            errors.append(f'sitemap inválido: {exc}')
    else:
        errors.append('sitemap.xml ausente')
    return errors, len(pages), sitemap_count


def main():
    files = {}
    for p in ROOT.rglob('*'):
        if not p.is_file():
            continue
        key = p.relative_to(ROOT).as_posix()
        if any(part in ('.git', 'node_modules', '__pycache__', 'test-results') for part in key.split('/')):
            continue
        files[key] = p.read_text(encoding='utf-8-sig') if p.suffix in ('.html', '.xml') else None
    errors, total, sitemap = validate(files)
    if errors:
        raise SystemExit('\n'.join(errors))
    print(f'OK: {total} páginas, {sitemap} rotas no sitemap, links/âncoras/mídia local e metadados do sitemap.')


if __name__ == '__main__':
    main()

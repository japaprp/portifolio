import unittest
from check_site import Page, metadata_errors, relative_destination, validate
from discover_public_repos import public_names


class TestLinks(unittest.TestCase):
    def test_project_root_and_fragments(self):
        paths = {'demos/rh/index.html': '', 'index.html': ''}
        self.assertEqual(
            relative_destination('index.html', '/portifolio/demos/rh/#modulos', paths),
            ('demos/rh/index.html', 'modulos'),
        )
        with self.assertRaises(ValueError):
            relative_destination('index.html', '../privado.html', paths)

    def test_internal_navigation_keeps_preview_host_and_prefix(self):
        source = '<html><head><link rel="canonical" href="https://japaprp.github.io/portifolio/"></head><body>'
        files = {
            'index.html': source + '<a href="produtos/portal-rh.html">RH</a></body></html>',
            'produtos/portal-rh.html': '<a href="../demos/rh/">Ver demo</a>',
            'demos/rh/index.html': '',
        }
        self.assertFalse(any('exige rota relativa' in item for item in validate(files)[0]))
        for href in ('https://japaprp.github.io/portifolio/demos/rh/', '/portifolio/demos/rh/'):
            with self.subTest(href=href):
                files['produtos/portal-rh.html'] = f'<a href="{href}">Ver demo</a>'
                messages = [item for item in validate(files)[0] if 'exige rota relativa' in item]
                self.assertEqual(len(messages), 1)

    def test_broken_fragment_and_temp_rejected(self):
        files = {
            'index.html': '<a href="#sem-id">x</a>',
            'backups/index.html': '<html></html>',
        }
        errors, _, _ = validate(files)
        self.assertTrue(any('âncora inexistente #sem-id' in item for item in errors))
        self.assertTrue(any('artefato interno/temporário: backups/index.html' in item for item in errors))


class TestDiscovery(unittest.TestCase):
    def test_only_public_owned_repositories(self):
        response = [
            {'name': 'Visible', 'private': False, 'owner': {'login': 'JAPAPRP'}},
            {'name': 'Hidden', 'private': True, 'owner': {'login': 'japaprp'}},
            {'name': 'Elsewhere', 'private': False, 'owner': {'login': 'someone-else'}},
            {'name': 'Internal', 'visibility': 'internal', 'private': False, 'owner': {'login': 'japaprp'}},
            {'name': 'Unsafe\nInput', 'private': False, 'owner': {'login': 'japaprp'}},
            {'name': 'Unknown', 'owner': {'login': 'japaprp'}},
        ]
        self.assertEqual(public_names(response), {'visible': 'Visible'})


class TestSitemapMetadata(unittest.TestCase):
    home = 'https://japaprp.github.io/portifolio/'
    base = '<html lang="pt-BR"><head><title>Página &amp; teste</title><meta name="description" content="Descrição da página">'

    def page(self, markup, start=None, body=''):
        return Page((self.base if start is None else start) + markup + '</head><body>' + body + '</body></html>')

    def test_metadata_matches_sitemap(self):
        page = self.page(f'<link href="{self.home}" rel="Canonical">')
        self.assertEqual(page.titles, ['Página & teste'])
        self.assertEqual(metadata_errors(page, self.home), [])

    def test_mismatch_duplicate_and_body_canonical(self):
        link = f'<link rel="canonical" href="{self.home}">'
        for page in (
            self.page(f'<link rel="canonical" href="{self.home}index.html">'),
            self.page(link * 2),
            self.page('', body=link),
        ):
            with self.subTest(canonicals=page.canonicals):
                self.assertTrue(any('canonical' in message for message in metadata_errors(page, self.home)))

    def test_noindex_conflicts_with_sitemap(self):
        for crawler, value in (('robots', 'nofollow, NOINDEX'), ('googlebot', 'none'), ('bingbot', 'noindex')):
            with self.subTest(crawler=crawler):
                page = self.page(f'<link rel="canonical" href="{self.home}"><meta name="{crawler}" content="{value}">')
                self.assertEqual(metadata_errors(page, self.home), ['diretiva de não indexação conflita com o sitemap'])

    def test_missing_title_description_and_lang(self):
        page = self.page(f'<link rel="canonical" href="{self.home}">', start='<html><head>')
        errors = metadata_errors(page, self.home)
        self.assertEqual(len(errors), 3)
        self.assertTrue(all(any(word in err for err in errors) for word in ('título', 'descrição', 'idioma')))

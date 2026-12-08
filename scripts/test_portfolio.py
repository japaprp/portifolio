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

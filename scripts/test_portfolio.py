import unittest
from check_site import relative_destination, validate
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

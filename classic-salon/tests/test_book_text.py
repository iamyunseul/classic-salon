import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

spec = importlib.util.spec_from_file_location('text_server', Path(__file__).resolve().parents[1] / 'server.py')
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)


class Response:
    class headers:
        @staticmethod
        def get_content_type(): return 'text/plain'
    def __enter__(self): return self
    def __exit__(self, *args): pass
    def read(self, size): return b'Project Gutenberg\n\n' + b'Original book paragraph.\n\n' * 100


class BookTextTests(unittest.TestCase):
    def test_default_books_available_without_network(self):
        ids = [1342, 84, 2701, 11, 1661, 1513, 64317, 100, 43, 145, 67979, 2554]
        with patch.object(server.OPENER, 'open') as fetch:
            for book_id in ids:
                data, kind, source = server.load_book_text(f'https://www.gutenberg.org/ebooks/{book_id}.txt.utf-8')
                self.assertGreater(len(data), 10000)
                self.assertEqual((kind, source), ('text', 'saved'))
        fetch.assert_not_called()

    def test_failed_primary_uses_archive_and_persists(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            manifest = root / 'sources.json'
            manifest.write_text(json.dumps({'84': {'url': 'https://raw.githubusercontent.com/GITenberg/Frankenstein_84/master/84-0.txt'}}))
            with patch.object(server, 'ROOT', root), patch.object(server, 'TEXT_CACHE', root / 'cache'), patch.object(server, 'SOURCES_FILE', manifest):
                with patch.object(server.OPENER, 'open', side_effect=OSError('503')) as primary, patch.object(server.urllib.request, 'urlopen', return_value=Response()) as archive:
                    first = server.load_book_text('http://www.gutenberg.org/ebooks/84.txt.utf-8')
                    second = server.load_book_text('https://www.gutenberg.org/ebooks/84.txt.utf-8')
                self.assertEqual(first[2], 'archive')
                self.assertEqual(second, (first[0], 'text', 'cached'))
                self.assertEqual(primary.call_count, 1)
                self.assertEqual(archive.call_count, 1)
                self.assertTrue(primary.call_args.args[0].full_url.startswith('https://'))

    def test_error_page_is_rejected(self):
        with self.assertRaises(ValueError):
            server.checked_book_bytes(b'<html>Service unavailable</html>' * 100, 'text/html')
        with self.assertRaises(ValueError):
            server.load_book_text('https://example.com/book.txt')

    def test_standard_edition_keeps_chapters_and_paragraphs(self):
        html = '<section id="preface"><p>Not a chapter</p></section><section id="chapter-1"><h2>I</h2><p>' + 'Original prose. ' * 100 + '</p><p>Next paragraph.</p></section>'
        text = server.standard_ebook_text(html).decode()
        self.assertTrue(text.startswith('Chapter I\n\nOriginal prose.'))
        self.assertTrue(text.endswith('\n\nNext paragraph.'))
        self.assertNotIn('Not a chapter', text)


if __name__ == '__main__': unittest.main()

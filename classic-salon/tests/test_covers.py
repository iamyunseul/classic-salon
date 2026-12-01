import importlib.util
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import xml.etree.ElementTree as ET

spec = importlib.util.spec_from_file_location('salon_server', Path(__file__).resolve().parents[1] / 'server.py')
server = importlib.util.module_from_spec(spec)
spec.loader.exec_module(server)

class CoverTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.cache = patch.object(server, 'COVER_CACHE', Path(self.temp.name))
        self.cache.start()
        server.COVER_FAILURES.clear()

    def tearDown(self):
        self.cache.stop()
        self.temp.cleanup()

    def test_bundled_cover_does_not_need_network(self):
        with patch.object(server.urllib.request, 'urlopen') as fetch:
            body, mime, source = server.book_cover('1342')
        self.assertEqual((mime, source), ('image/jpeg', 'bundled'))
        self.assertTrue(body.startswith(b'\xff\xd8\xff'))
        fetch.assert_not_called()

    def test_remote_cover_persists_for_later_requests(self):
        data = b'\xff\xd8\xfftest-cover'
        class Response:
            class headers:
                @staticmethod
                def get_content_type(): return 'image/jpeg'
            def __enter__(self): return self
            def __exit__(self, *args): pass
            def read(self, size): return data
        with patch.object(server.urllib.request, 'urlopen', return_value=Response()) as fetch:
            self.assertEqual(server.book_cover('84')[2], 'remote')
            self.assertEqual(server.book_cover('84'), (data, 'image/jpeg', 'cached'))
            self.assertEqual(fetch.call_count, 1)

    def test_failed_upstream_produces_escaped_cover_and_throttles_retry(self):
        with patch.object(server.urllib.request, 'urlopen', side_effect=OSError('503')) as fetch:
            body, mime, source = server.book_cover('84', '<script>& Frankenstein', 'A & B')
            server.book_cover('84', 'Frankenstein')
        self.assertEqual((mime, source), ('image/svg+xml', 'fallback'))
        ET.fromstring(body)
        self.assertIn(b'&lt;script&gt;&amp;', body)
        self.assertEqual(fetch.call_count, 1)
        self.assertFalse((server.COVER_CACHE / '84.jpg').exists())

    def test_non_image_response_is_not_saved_as_cover(self):
        class Response:
            class headers:
                @staticmethod
                def get_content_type(): return 'text/html'
            def __enter__(self): return self
            def __exit__(self, *args): pass
            def read(self, size): return b'<html>Service unavailable</html>'
        with patch.object(server.urllib.request, 'urlopen', return_value=Response()):
            self.assertEqual(server.book_cover('84', 'Frankenstein')[2], 'fallback')
        self.assertFalse((server.COVER_CACHE / '84.jpg').exists())

if __name__ == '__main__': unittest.main()

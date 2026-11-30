"""Deterministic tests of source-check semantics, without network access."""
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch
from urllib.error import HTTPError, URLError

from check_sources import classify, external_urls, probe


class SourceCheckTests(TestCase):
    def test_extract_markdown_links_not_code_or_internal_anchors(self):
        with TemporaryDirectory() as directory:
            path = Path(directory) / 'sources.md'
            path.write_text(
                '[first](https://example.com/doc#one)\n'
                '[same](https://example.com/doc#one)\n'
                '[other](https://example.com/doc#two)\n'
                '[internal](#local)\n'
                '\x60\x60\x60md\n[code](https://ignored.example/)\n\x60\x60\x60\n',
                encoding='utf-8')
            self.assertEqual(external_urls(path), [
                'https://example.com/doc#one', 'https://example.com/doc#two',
            ])

    def test_http_statuses_have_distinct_meaning(self):
        for status in (200, 204, 206):
            self.assertEqual(classify(status), 'reachable')
        for status in (404, 410):
            self.assertEqual(classify(status), 'missing')
        for status in (301, 401, 403, 429, 500, 503):
            self.assertEqual(classify(status), 'inconclusive')

    @patch('check_sources.urlopen')
    def test_success_reports_resolved_url_and_ignores_fragment(self, open_url):
        response = open_url.return_value.__enter__.return_value
        response.status = 200
        response.geturl.return_value = 'https://example.com/new'
        result = probe('https://example.com/old#heading')
        self.assertEqual(result.state, 'reachable')
        self.assertEqual(result.url, 'https://example.com/old#heading')
        self.assertIn('https://example.com/new', result.detail)
        request = open_url.call_args.args[0]
        self.assertEqual(request.full_url, 'https://example.com/old')
        self.assertEqual(request.get_method(), 'GET')

    @patch('check_sources.urlopen')
    def test_access_denial_is_not_a_missing_source(self, open_url):
        open_url.side_effect = HTTPError('https://example.com/', 403, 'Forbidden', {}, None)
        self.assertEqual(probe('https://example.com/').state, 'inconclusive')

    @patch('check_sources.urlopen')
    def test_not_found_is_reported_as_missing(self, open_url):
        open_url.side_effect = HTTPError('https://example.com/', 404, 'Not found', {}, None)
        self.assertEqual(probe('https://example.com/').state, 'missing')

    @patch('check_sources.urlopen')
    def test_network_failure_is_inconclusive(self, open_url):
        open_url.side_effect = URLError('DNS failure')
        result = probe('https://example.com/')
        self.assertEqual(result.state, 'inconclusive')
        self.assertIn('DNS failure', result.detail)

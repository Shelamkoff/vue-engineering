#!/usr/bin/env python3
"""Check the maintained source index over HTTP; not a semantic or anchor audit."""
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass
from urllib.error import HTTPError, URLError
from urllib.parse import urldefrag, urlsplit
from urllib.request import Request, urlopen

from check_skill import SKILL, tokens


@dataclass(frozen=True)
class Result:
    state: str
    url: str
    detail: str


def external_urls(path):
    urls = set()
    for token in tokens(path):
        for child in token.children or ():
            if child.type == 'link_open':
                href = child.attrGet('href') or ''
                if urlsplit(href).scheme in ('http', 'https'):
                    urls.add(href)
    return sorted(urls)


def classify(status):
    if 200 <= status < 300:
        return 'reachable'
    if status in (404, 410):
        return 'missing'
    return 'inconclusive'


def probe(url):
    # A fragment is client-side. GET, not HEAD: several documentation
    # hosts reject HEAD even when the document is accessible.
    request = Request(urldefrag(url).url, headers={
        'User-Agent': 'vue-engineering-source-audit/1.0',
        'Accept': 'text/html, text/plain, application/pdf, */*;q=0.1',
    })
    try:
        with urlopen(request, timeout=12) as response:
            status = response.status
            final_url = response.geturl()
    except HTTPError as exc:
        with exc:
            status = exc.code
            final_url = exc.geturl()
    except (URLError, OSError, ValueError) as exc:
        return Result('inconclusive', url, str(exc))
    return Result(classify(status), url, f'HTTP {status} -> {final_url}')


def main():
    urls = external_urls(SKILL / 'references' / 'sources.md')
    if not urls:
        raise SystemExit('No source links found.')
    with ThreadPoolExecutor(max_workers=4) as executor:
        results = list(executor.map(probe, urls))
    for result in results:
        print(f'{result.state.upper():12} {result.url} | {result.detail}')
    counts = Counter(result.state for result in results)
    print(f'CHECKED {len(results)} links: reachable={counts["reachable"]}, '
          f'missing={counts["missing"]}, inconclusive={counts["inconclusive"]}.')
    print('Network reachability only; external anchors and contents are not validated.')
    return int(bool(counts['missing']))


if __name__ == '__main__':
    raise SystemExit(main())

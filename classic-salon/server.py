#!/usr/bin/env python3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlencode, urlparse
import re
import time
import urllib.error
import urllib.request

MAX_BYTES = 5_000_000


def normalize_book_url(raw):
    parsed = urlparse(raw)
    host = (parsed.hostname or "").lower()
    gutenberg = host == "gutenberg.org" or host.endswith(".gutenberg.org")
    if parsed.scheme == "http" and gutenberg:
        return "https://" + raw[len("http://"):]
    return raw


def allowed_book_url(raw):
    parsed = urlparse(normalize_book_url(raw))
    host = (parsed.hostname or "").lower()
    path = parsed.path.lower()
    gutenberg = host == "gutenberg.org" or host.endswith(".gutenberg.org")
    text = (
        path.endswith(".txt")
        or ".txt." in path
        or path.endswith(".htm")
        or path.endswith(".html")
        or path.endswith(".html.images")
        or path.endswith(".htm.images")
    )
    return parsed.scheme == "https" and gutenberg and text and ".." not in path


class GutenbergRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        upgraded = normalize_book_url(newurl)
        if not allowed_book_url(upgraded):
            return None
        return super().redirect_request(req, fp, code, msg, headers, upgraded)


OPENER = urllib.request.build_opener(GutenbergRedirect)
CATALOG_CACHE = {}
CATALOG_TTL = 300


def catalog_target(query):
    values = parse_qs(query)
    language = (values.get("languages") or ["en"])[0].strip().lower()
    search = (values.get("search") or [""])[0].strip()[:80]
    if not re.fullmatch(r"[a-z]{2,8}", language):
        return ""
    params = {"languages": language}
    if search:
        params["search"] = search
    return "https://gutendex.com/books/?" + urlencode(params)


class Handler(SimpleHTTPRequestHandler):
    def end_headers(self):
        path = urlparse(self.path).path
        if path in ("", "/") or path.endswith((".html", ".js", ".css")):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/gutendex":
            return self.proxy_catalog(parsed.query)
        if parsed.path != "/api/book-text":
            return super().do_GET()
        target = parse_qs(parsed.query).get("url", [""])[0]
        if not allowed_book_url(target):
            self.send_error(403)
            return
        request = urllib.request.Request(target, headers={"User-Agent": "classic-salon"})
        try:
            with OPENER.open(request, timeout=40) as response:
                body = response.read(MAX_BYTES + 1)
        except Exception:
            self.send_error(502)
            return
        if len(body) > MAX_BYTES:
            self.send_error(413)
            return
        data = body
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def proxy_catalog(self, query):
        target = catalog_target(query)
        if not target:
            self.send_error(400)
            return
        cached = CATALOG_CACHE.get(target)
        now = time.time()
        if cached and now - cached[0] < CATALOG_TTL:
            body = cached[1]
        else:
            request = urllib.request.Request(target, headers={"User-Agent": "classic-salon"})
            try:
                with urllib.request.urlopen(request, timeout=25) as response:
                    body = response.read(2_000_000 + 1)
            except Exception:
                self.send_error(502)
                return
            if len(body) > 2_000_000:
                self.send_error(413)
                return
            CATALOG_CACHE[target] = (now, body)
        self.send_response(200)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-cache")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8765), Handler).serve_forever()

#!/usr/bin/env python3
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlencode, urlparse
import re
import time
import urllib.error
import urllib.request
from pathlib import Path
from html import escape
import textwrap
import threading
import hashlib
import json
from html.parser import HTMLParser

MAX_BYTES = 10_000_000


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
ROOT = Path(__file__).resolve().parent
COVER_CACHE = ROOT / ".cache" / "covers"
LOCAL_COVERS = {"1342": "pride.jpg", "11": "alice.jpg", "64317": "gatsby.jpg", "1260": "jane.jpg", "98": "cities.jpg"}
COVER_FAILURES = {}
COVER_LOCK = threading.Lock()


def fallback_cover(title, author):
    lines = textwrap.wrap(title[:160] or "Classic Literature", width=19)[:6]
    text = "".join(f'<tspan x="32" dy="34">{escape(line)}</tspan>' for line in lines)
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="300" height="440" viewBox="0 0 300 440">'
            f'<rect width="300" height="440" fill="#243056"/><rect x="14" y="14" width="272" height="412" rx="3" fill="none" stroke="#d9bd7a"/>'
            f'<text x="32" y="53" fill="#d9bd7a" font-size="12" font-family="sans-serif" letter-spacing="2">CLASSIC SALON</text>'
            f'<path d="M32 83h64" stroke="#d9bd7a" stroke-width="2"/>'
            f'<text x="32" y="112" fill="#fffaf0" font-size="26" font-family="sans-serif" font-weight="600">{text}</text>'
            f'<text x="32" y="385" fill="#d9bd7a" font-size="13" font-family="sans-serif">{escape(author[:30])}</text></svg>').encode("utf-8")


def book_cover(book_id, title="", author=""):
    local = LOCAL_COVERS.get(book_id)
    if local and (ROOT / "img" / local).is_file():
        return (ROOT / "img" / local).read_bytes(), "image/jpeg", "bundled"
    cached = COVER_CACHE / f"{book_id}.jpg"
    if cached.is_file():
        return cached.read_bytes(), "image/jpeg", "cached"
    # Serialize each ID's request, and suppress repeated failures while browsing.
    with COVER_LOCK:
        retry = time.time() - COVER_FAILURES.get(book_id, 0) > 60
        if retry:
            COVER_FAILURES[book_id] = time.time()
    if retry:
        url = f"https://www.gutenberg.org/cache/epub/{book_id}/pg{book_id}.cover.medium.jpg"
        request = urllib.request.Request(url, headers={"User-Agent": "classic-salon"})
        try:
            with urllib.request.urlopen(request, timeout=6) as response:
                data = response.read(2_000_001)
                valid = response.headers.get_content_type() == "image/jpeg" and data.startswith(b"\xff\xd8\xff") and len(data) <= 2_000_000
            if valid:
                try:
                    COVER_CACHE.mkdir(parents=True, exist_ok=True)
                    cached.write_bytes(data)
                except OSError:
                    pass
                return data, "image/jpeg", "remote"
        except Exception:
            pass
    return fallback_cover(title, author), "image/svg+xml", "fallback"


TEXT_CACHE = ROOT / ".cache" / "texts"
SOURCES_FILE = ROOT / "data" / "book_sources.json"


def book_id_from_url(raw):
    path = urlparse(normalize_book_url(raw)).path
    for pattern in (r"^/ebooks/(\d+)(?:[./]|$)", r"^/cache/epub/(\d+)/", r"^/files/(\d+)/"):
        match = re.search(pattern, path)
        if match:
            return match.group(1)
    return ""


def checked_book_bytes(body, content_type):
    if len(body) > MAX_BYTES:
        raise ValueError("too_large")
    encoding = "utf-8-sig"
    try:
        text = body.decode(encoding)
    except UnicodeDecodeError:
        text = body.decode("cp1252")
    if len(text.strip()) < 1000:
        raise ValueError("invalid_text")
    is_html = "html" in content_type.lower() or bool(re.search(r"<!doctype html|<html[\s>]", text[:1000], re.I))
    if not is_html and "gutenberg" not in text[:15000].lower():
        raise ValueError("invalid_text")
    if is_html and not re.search(r"gutenberg|<section[^>]+epub:type", text, re.I):
        raise ValueError("invalid_text")
    return text.encode("utf-8"), "html" if is_html else "text"


class StandardBookParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.depth = 0
        self.active = 0
        self.heading = False
        self.parts = []
        self.chapters = 0

    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        if tag == "section":
            self.depth += 1
            if not self.active and re.fullmatch(r"chapter-[0-9]+", values.get("id", "")):
                self.active = self.depth
                self.chapters += 1
                self.parts.append("\n\n")
        if not self.active:
            return
        if tag == "h2":
            self.heading = True
            self.parts.append("\n\nChapter ")
        if tag == "br":
            self.parts.append("\n")

    def handle_endtag(self, tag):
        if self.active and tag in ("p", "h2", "blockquote"):
            self.parts.append("\n\n")
        if tag == "h2":
            self.heading = False
        if tag == "section":
            if self.depth == self.active:
                self.active = 0
            self.depth -= 1

    def handle_data(self, text):
        if self.active:
            self.parts.append(text)


def standard_ebook_text(html):
    parser = StandardBookParser()
    parser.feed(html)
    if not parser.chapters:
        raise ValueError("missing_chapters")
    paragraphs = [re.sub(r"\s+", " ", part).strip() for part in "".join(parser.parts).split("\n\n")]
    text = "\n\n".join(part for part in paragraphs if part)
    if len(text) < 1000:
        raise ValueError("invalid_text")
    return text.encode("utf-8")


def load_book_text(target):
    target = normalize_book_url(target)
    if not allowed_book_url(target):
        raise ValueError("forbidden")
    book_id = book_id_from_url(target)
    if book_id:
        bundled = ROOT / "texts" / f"{book_id}.txt"
        if bundled.is_file():
            return bundled.read_bytes(), "text", "saved"
    key = hashlib.sha256(target.encode()).hexdigest()
    cached = TEXT_CACHE / f"{key}.json"
    if cached.is_file():
        try:
            saved = json.loads(cached.read_text())
            return saved["text"].encode("utf-8"), saved["format"], "cached"
        except (OSError, ValueError, KeyError):
            pass
    candidates = [(target, "gutenberg")]
    if book_id and SOURCES_FILE.is_file():
        sources = json.loads(SOURCES_FILE.read_text())
        fallback = sources.get(book_id, {}).get("url", "")
        # Only repository URLs explicitly reviewed in our local manifest are used.
        if fallback.startswith("https://raw.githubusercontent.com/GITenberg/"):
            candidates.append((fallback, "archive"))
        elif fallback.startswith("https://standardebooks.org/ebooks/") and fallback.endswith("/text/single-page"):
            candidates.append((fallback, "standardebooks"))
    for url, source in candidates:
        try:
            request = urllib.request.Request(url, headers={"User-Agent": "classic-salon"})
            open_request = OPENER.open if source == "gutenberg" else urllib.request.urlopen
            with open_request(request, timeout=8) as response:
                data, kind = checked_book_bytes(response.read(MAX_BYTES + 1), response.headers.get_content_type())
            if source == "standardebooks":
                data = standard_ebook_text(data.decode("utf-8"))
                kind = "text"
            try:
                TEXT_CACHE.mkdir(parents=True, exist_ok=True)
                # Replace atomically so simultaneous requests never see partial text.
                import tempfile
                with tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=TEXT_CACHE, delete=False) as tmp:
                    json.dump({"text": data.decode("utf-8"), "format": kind, "source": url}, tmp, ensure_ascii=False)
                    temporary = Path(tmp.name)
                temporary.replace(cached)
            except OSError:
                pass
            return data, kind, source
        except Exception as error:
            print(f"Book text unavailable ({source}, {book_id}): {type(error).__name__}", flush=True)
    raise OSError("upstream_unavailable")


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
        if parsed.path == "/api/book-cover":
            values = parse_qs(parsed.query)
            book_id = values.get("id", [""])[0]
            if not re.fullmatch(r"[1-9][0-9]{0,8}", book_id):
                return self.send_error(400)
            body, content_type, source = book_cover(book_id, values.get("title", [""])[0], values.get("author", [""])[0])
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "public, max-age=" + ("60" if source == "fallback" else "2592000"))
            self.send_header("X-Cover-Source", source)
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            self.wfile.write(body)
            return
        if parsed.path == "/api/gutendex":
            return self.proxy_catalog(parsed.query)
        if parsed.path != "/api/book-text":
            return super().do_GET()
        target = parse_qs(parsed.query).get("url", [""])[0]
        if not allowed_book_url(target):
            self.send_error(403)
            return
        try:
            data, kind, source = load_book_text(target)
        except Exception:
            body = json.dumps({"error": "upstream_unavailable", "message": "원문 제공 서버에 연결할 수 없습니다."}, ensure_ascii=False).encode("utf-8")
            self.send_response(502)
            self.send_header("Content-Type", "application/json; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        self.send_response(200)
        self.send_header("Content-Type", "text/plain; charset=utf-8")
        self.send_header("X-Book-Format", kind)
        self.send_header("X-Book-Source", source)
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

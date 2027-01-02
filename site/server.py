#!/usr/bin/env python3
"""Independent personal site server. No Cursor login required."""

from __future__ import annotations

import json
import os
import sqlite3
import time
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent
PUBLIC = ROOT / "public"
DATA = ROOT / "data"
DB = DATA / "messages.sqlite"
HOST = "0.0.0.0"
PORT = 8080
MAX_NAME = 30
MAX_BODY = 500
RATE_WINDOW = 60
RATE_LIMIT = 8
_hits: dict[str, list[float]] = {}


def connect() -> sqlite3.Connection:
    DATA.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(DB)
    conn.row_factory = sqlite3.Row
    conn.execute(
        """
        CREATE TABLE IF NOT EXISTS messages (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            body TEXT NOT NULL,
            created_at TEXT NOT NULL
        )
        """
    )
    conn.commit()
    return conn


def allow(ip: str) -> bool:
    now = time.time()
    recent = [t for t in _hits.get(ip, []) if now - t < RATE_WINDOW]
    if len(recent) >= RATE_LIMIT:
        _hits[ip] = recent
        return False
    recent.append(now)
    _hits[ip] = recent
    return True


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PUBLIC), **kwargs)

    def log_message(self, fmt: str, *args) -> None:
        print("[%s] %s" % (self.log_date_time_string(), fmt % args))

    def _json(self, code: int, payload: dict) -> None:
        raw = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(raw)

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/messages":
            with connect() as conn:
                rows = conn.execute(
                    "SELECT id, name, body, created_at FROM messages ORDER BY id DESC LIMIT 100"
                ).fetchall()
            self._json(200, {"messages": [dict(r) for r in rows]})
            return
        if path == "/":
            self.path = "/index.html"
        if self.headers.get("Range"):
            self._serve_range()
            return
        super().do_GET()

    def _serve_range(self) -> None:
        fs_path = self.translate_path(self.path)
        if not os.path.isfile(fs_path):
            super().do_GET()
            return
        size = os.path.getsize(fs_path)
        unit, _, spec = self.headers.get("Range", "").partition("=")
        if unit.strip() != "bytes" or "-" not in spec:
            self.send_error(400, "无效的分段请求")
            return
        start_text, _, end_text = spec.partition("-")
        try:
            start = int(start_text) if start_text else 0
            end = int(end_text) if end_text else size - 1
        except ValueError:
            self.send_error(400, "无效的分段请求")
            return
        if start_text == "" and end_text:
            start = max(size - int(end_text), 0)
            end = size - 1
        end = min(end, size - 1)
        if start < 0 or start > end or start >= size:
            self.send_response(416)
            self.send_header("Content-Range", f"bytes */{size}")
            self.end_headers()
            return
        length = end - start + 1
        content_type = self.guess_type(fs_path)
        self.send_response(206)
        self.send_header("Content-Type", content_type)
        self.send_header("Accept-Ranges", "bytes")
        self.send_header("Content-Range", f"bytes {start}-{end}/{size}")
        self.send_header("Content-Length", str(length))
        self.end_headers()
        with open(fs_path, "rb") as handle:
            handle.seek(start)
            remaining = length
            while remaining > 0:
                chunk = handle.read(min(64 * 1024, remaining))
                if not chunk:
                    break
                self.wfile.write(chunk)
                remaining -= len(chunk)

    def end_headers(self) -> None:
        if not self.headers.get("Range"):
            self.send_header("Accept-Ranges", "bytes")
        super().end_headers()

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        if path != "/api/messages":
            self._json(404, {"error": "没有这个接口"})
            return
        ip = self.client_address[0]
        if not allow(ip):
            self._json(429, {"error": "留言太频繁，请稍后再试"})
            return
        length = int(self.headers.get("Content-Length") or "0")
        if length <= 0 or length > 4000:
            self._json(400, {"error": "留言内容无效"})
            return
        try:
            payload = json.loads(self.rfile.read(length).decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            self._json(400, {"error": "留言格式无效"})
            return
        name = str(payload.get("name") or "").strip()
        body = str(payload.get("body") or "").strip()
        if not name or not body:
            self._json(400, {"error": "请填写称呼和留言"})
            return
        if len(name) > MAX_NAME or len(body) > MAX_BODY:
            self._json(400, {"error": "称呼或留言太长"})
            return
        created = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")
        with connect() as conn:
            cur = conn.execute(
                "INSERT INTO messages (name, body, created_at) VALUES (?, ?, ?)",
                (name, body, created),
            )
            conn.commit()
            row_id = cur.lastrowid
        self._json(201, {"id": row_id, "name": name, "body": body, "created_at": created})


def main() -> None:
    connect()
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    print(f"个人网站已启动: http://127.0.0.1:{PORT}")
    server.serve_forever()


if __name__ == "__main__":
    main()

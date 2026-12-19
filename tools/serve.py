#!/usr/bin/env python3
"""ローカル確認用サーバー。GitHub Pages と同じく /joei で joei.html を返す。"""
import functools
import http.server
import os
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


class Handler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-cache')  # 古いJSが残って、前の挙動のままにならないように
        super().end_headers()

    def translate_path(self, path):
        file = super().translate_path(path)
        if not os.path.exists(file) and os.path.isfile(file + '.html'):
            return file + '.html'
        return file


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8002
handler = functools.partial(Handler, directory=ROOT)
with http.server.ThreadingHTTPServer(('127.0.0.1', port), handler) as server:
    print(f'http://localhost:{port}/')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass

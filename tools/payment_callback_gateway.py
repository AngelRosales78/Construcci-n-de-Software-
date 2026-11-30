"""Loopback-only gateway for a temporary Mercado Pago test tunnel.

Expose this process, never the Django development server. No credentials,
cookies or authorization headers are forwarded or logged.
"""
import http.client
import json
import socket
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlencode, urlsplit
from uuid import UUID

WEBHOOK = '/api/v1/payments/mercadopago/webhook/'
RETURN = '/api/v1/payments/mercadopago/return/'
MAX_BODY = 65536


class CallbackGateway(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.0'

    def setup(self):
        super().setup()
        self.connection.settimeout(8)

    def log_message(self, *_):
        pass  # Queries contain identifiers; do not persist request logs.

    def reply(self, status, body=b'', location=None):
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(body)))
        self.send_header('Cache-Control', 'no-store')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Referrer-Policy', 'no-referrer')
        if location:
            self.send_header('Location', location)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlsplit(self.path)
        if parsed.scheme or parsed.netloc or parsed.path != RETURN:
            return self.reply(404)
        destination = 'http://127.0.0.1:55193/profile/subscription'
        try:
            checkout = str(UUID(parse_qs(parsed.query).get('checkout', [''])[0]))
            destination += '?' + urlencode({'checkout': checkout})
        except (ValueError, TypeError, AttributeError):
            pass
        self.reply(302, location=destination)

    def do_POST(self):
        parsed = urlsplit(self.path)
        if parsed.scheme or parsed.netloc or parsed.path != WEBHOOK:
            return self.reply(404)
        lengths = self.headers.get_all('Content-Length', [])
        if self.headers.get('Transfer-Encoding') or len(lengths) != 1:
            return self.reply(400)
        try:
            length = int(lengths[0])
        except ValueError:
            return self.reply(400)
        if length < 0 or length > MAX_BODY:
            return self.reply(413)
        if self.headers.get_content_type() != 'application/json':
            return self.reply(415)
        try:
            body = self.rfile.read(length)
        except (OSError, socket.timeout):
            return self.reply(408)
        if len(body) != length:
            return self.reply(400)
        headers = {'Host': '127.0.0.1:58020', 'Content-Type': 'application/json'}
        for name in ('x-signature', 'x-request-id'):
            value = self.headers.get(name)
            if value:
                headers[name] = value
        upstream = http.client.HTTPConnection('127.0.0.1', 58020, timeout=6)
        try:
            upstream.request('POST', self.path, body=body, headers=headers)
            response = upstream.getresponse()
            status = response.status
            # Never relay debug pages, redirects, headers or private API content.
            if 200 <= status < 300:
                self.reply(200, json.dumps({'received': True}).encode())
            elif status in (400, 401, 403, 429):
                self.reply(status)
            else:
                self.reply(502)
        except (OSError, http.client.HTTPException):
            self.reply(502)
        finally:
            upstream.close()


if __name__ == '__main__':
    print('Gateway de pagos de prueba: 127.0.0.1:58021. Sin acceso publico por si solo.', flush=True)
    ThreadingHTTPServer(('127.0.0.1', 58021), CallbackGateway).serve_forever()

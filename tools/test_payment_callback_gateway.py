"""Isolation checks. No Mercado Pago requests, credentials or real payments."""
import http.client
import threading
import unittest
from unittest.mock import patch, MagicMock
from http.server import ThreadingHTTPServer
from payment_callback_gateway import CallbackGateway, WEBHOOK, RETURN


class GatewayTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), CallbackGateway)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()

    def call(self, method, path, body=None, headers=None):
        connection = http.client.HTTPConnection(*self.server.server_address, timeout=3)
        connection.request(method, path, body, headers or {})
        response = connection.getresponse()
        result = response.status, dict(response.getheaders()), response.read()
        connection.close()
        return result

    def test_private_routes_and_path_bypasses_are_blocked(self):
        for path in ('/admin/', '/api/v1/user/', '/', WEBHOOK+'../admin/',
                     '/api/v1/payments/mercadopago/%77ebhook/',
                     'http://example.com'+WEBHOOK):
            for method in ('GET', 'POST'):
                self.assertEqual(self.call(method, path)[0], 404)

    def test_return_cannot_redirect_to_an_attacker(self):
        status, headers, _ = self.call('GET', RETURN+'?checkout=bad&next=https://evil.example')
        self.assertEqual(status, 302)
        self.assertEqual(headers['Location'], 'http://127.0.0.1:55193/profile/subscription')
        self.assertEqual(headers['Cache-Control'], 'no-store')

    def test_return_keeps_only_valid_checkout(self):
        operation = 'ccb86415-47eb-4d3f-a87f-b79e5bb28b90'
        _, headers, _ = self.call('GET', RETURN+'?checkout='+operation+'&token=private')
        self.assertEqual(headers['Location'], 'http://127.0.0.1:55193/profile/subscription?checkout='+operation)

    def test_oversized_and_wrong_content_are_rejected(self):
        self.assertEqual(self.call('POST', WEBHOOK, b'x'*65537, {'Content-Type':'application/json'})[0], 413)
        self.assertEqual(self.call('POST', WEBHOOK, b'hello')[0], 415)

    def test_forwarding_is_fixed_and_drops_credentials_and_debug(self):
        # Patch only upstream creation; keep our client connection real.
        real_connection = http.client.HTTPConnection
        for upstream_status, expected in ((200, 200), (401, 401), (500, 502), (302, 502)):
            upstream = MagicMock()
            upstream.getresponse.return_value.status = upstream_status
            def factory(host, port=None, **kwargs):
                return upstream if port == 58020 else real_connection(host, port, **kwargs)
            with patch('payment_callback_gateway.http.client.HTTPConnection', side_effect=factory):
                status, headers, body = self.call('POST', WEBHOOK+'?data.id=ORDTST123', b'{}', {
                    'Content-Type':'application/json', 'x-signature':'signed', 'x-request-id':'request',
                    'Authorization':'Bearer private', 'Cookie':'session=private', 'X-Forwarded-Host':'evil.example'})
            self.assertEqual(status, expected)
            args, kwargs = upstream.request.call_args
            self.assertEqual(args[:2], ('POST', WEBHOOK+'?data.id=ORDTST123'))
            self.assertEqual(set(kwargs['headers']), {'Host','Content-Type','x-signature','x-request-id'})
            self.assertNotIn('private', str(headers)+str(body))
            upstream.close.assert_called_once()


if __name__ == '__main__':
    unittest.main()

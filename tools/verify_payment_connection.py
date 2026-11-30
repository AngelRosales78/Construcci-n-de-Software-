"""Validate the real test connection; never charge real money or call the AI.

--create-checkout creates a dedicated local Free account and an ORDTST order.
Credentials and the current order stay in the private runtime, outside Git.
"""
import argparse
import json
import os
import re
import secrets
import sys
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
from uuid import uuid4

REPO = Path(__file__).resolve().parents[1]
RUNTIME = REPO.parent / 'presentation_runtime_sprint3'
sys.path.insert(0, str(REPO / 'backend'))
sys.path.insert(0, str(RUNTIME))
os.environ['DJANGO_SETTINGS_MODULE'] = os.environ.get('DJANGO_SETTINGS_MODULE') or 'sprint3_settings'
import django
django.setup()
from api.payments import setup_status, verify_seller
from api.models import User


def call(path, data=None, access=None):
    headers = {'Content-Type': 'application/json'}
    if access:
        headers['Authorization'] = 'Bearer ' + access
    request = Request('http://127.0.0.1:58020/api/v1/' + path,
                      data=json.dumps(data).encode() if data is not None else None,
                      headers=headers)
    try:
        with urlopen(request, timeout=20) as response:
            return json.load(response)
    except HTTPError as error:
        # Provider responses and authentication data must not be printed.
        raise RuntimeError('La API local rechazo la comprobacion: HTTP '+str(error.code)) from None


if __name__ == '__main__':
    parser = argparse.ArgumentParser()
    parser.add_argument('--create-checkout', action='store_true')
    parser.add_argument('--refresh-order', action='store_true')
    parser.add_argument('--scenario', default='')
    args = parser.parse_args()
    assert re.fullmatch(r'[a-z0-9_-]{0,24}',args.scenario), 'Nombre de escenario no valido'
    suffix='-'+args.scenario if args.scenario else ''
    assert setup_status()['ready'], 'Configuracion de prueba incompleta'
    verify_seller()
    report = {'test_mode': True, 'seller_verified': True}
    if args.create_checkout or args.refresh_order:
        credentials_file = RUNTIME / ('payment-review-account'+suffix+'.json')
        if credentials_file.exists():
            credentials = json.loads(credentials_file.read_text(encoding='utf-8'))
        else:
            assert args.create_checkout, 'Primero debe existir una cuenta de recorrido'
            username = 'findscore_recorrido_' + uuid4().hex[:8]
            password = secrets.token_urlsafe(26) + 'aA1!'
            # No personal email: the test cannot send a receipt to a real person.
            User.objects.create_user(username=username, password=password, email='', first_name='Recorrido')
            credentials = {'username': username, 'password': password}
            credentials_file.write_text(json.dumps(credentials), encoding='utf-8')
        access = call('auth/token/', credentials)['access']
        plans = call('plans/', access=access)
        assert plans['payment']['ready'] and plans['payment']['test_mode']
        subscription = call('user/subscription/', access=access)
        state_file = RUNTIME / ('payment-review-order'+suffix+'.json')
        if state_file.exists():
            state = json.loads(state_file.read_text(encoding='utf-8'))
        else:
            assert args.create_checkout, 'Primero debe existir una orden de prueba'
            state = {'request_id': str(uuid4())}
            state_file.write_text(json.dumps(state), encoding='utf-8')
        if 'payment' not in state:
            assert args.create_checkout, 'No hay una orden previa que consultar'
            assert subscription['effective_plan'] == 'free', 'Se conserva el plan de esta cuenta'
            state.update(call('user/subscription/payment-orders/', {'request_id': state['request_id']}, access))
            state_file.write_text(json.dumps(state), encoding='utf-8')
        if args.refresh_order:
            state.update(call('user/subscription/payment-orders/'+state['payment']['id']+'/', {}, access))
            state_file.write_text(json.dumps(state), encoding='utf-8')
            subscription = call('user/subscription/', access=access)
        report.update(ready=True, order_status=state['payment']['status'],
                      current_plan=subscription['effective_plan'], amount=state['payment']['amount'])
    print(json.dumps(report))

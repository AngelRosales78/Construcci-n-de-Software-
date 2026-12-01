"""Exercise real Spring + Django against an isolated PostgreSQL database.

Run with the project's Python environment after `mvn test package` in backend-spring.
No payment, model or email calls; no existing user data is changed.
"""
import json
import os
from pathlib import Path
import secrets
import socket
import subprocess
import sys
import time
import urllib.error
import urllib.request

ROOT = Path(__file__).resolve().parents[1]


def free_port():
    with socket.socket() as sock:
        sock.bind(('127.0.0.1', 0))
        return sock.getsockname()[1]


def request(base, path, token=None, body=None, method='GET'):
    headers = {'Content-Type': 'application/json'}
    if token:
        headers['Authorization'] = 'Bearer ' + token
    req = urllib.request.Request(base + path, headers=headers, method=method,
        data=json.dumps(body).encode() if body is not None else None)
    try:
        response = urllib.request.urlopen(req, timeout=10)
    except urllib.error.HTTPError as error:
        response = error
    with response:
        raw = response.read()
        return response.status, json.loads(raw) if raw else None


def wait_for(base, path, child):
    for _ in range(120):
        if child.poll() is not None:
            raise RuntimeError('Un servidor terminó antes de estar listo. Revise los registros de verificación.')
        try:
            code, _ = request(base, path)
            if code in (200, 401):
                return
        except (OSError, TimeoutError):
            pass
        time.sleep(.5)
    raise RuntimeError('El servidor no respondió durante el arranque.')


def main():
    import psycopg2
    from psycopg2 import sql
    # A fresh database per execution prevents cleanup from touching another run.
    name = 'test_findscore_spring_' + secrets.token_hex(5)
    os.environ['SPRING_TEST_DATABASE'] = name
    os.environ['SPRING_TEST_SECRET'] = secrets.token_urlsafe(64)
    os.environ['DJANGO_SETTINGS_MODULE'] = 'config.spring_validation'
    sys.path.insert(0, str(ROOT / 'backend'))
    import django
    django.setup()
    from django.conf import settings
    from django.core.management import call_command
    from django.db import connections
    from api.models import Company, User, Favorite, FavoriteTag, PersonalState
    db = settings.DATABASES['default']
    admin = psycopg2.connect(host=db['HOST'], port=db['PORT'], user=db['USER'], password=db['PASSWORD'], dbname='postgres')
    admin.autocommit = True
    with admin.cursor() as cursor:
        cursor.execute(sql.SQL('CREATE DATABASE {}').format(sql.Identifier(name)))
    django_process = spring_process = None
    runtime = ROOT / 'backend-spring' / 'target' / 'cross-backend-verification'
    runtime.mkdir(parents=True, exist_ok=True)
    log_streams = []
    checks = []

    def check(label, condition):
        if not condition:
            raise AssertionError(label)
        checks.append(label)

    try:
        call_command('migrate', interactive=False, verbosity=0)
        password = secrets.token_urlsafe(20) + 'A!1'
        owner = User.objects.create_user(username='spring_owner', password=password, email='')
        other = User.objects.create_user(username='spring_other', password=password, email='')
        for index in range(23):
            Company.objects.create(ticker=f'ST{index:02}', name=f'Spring Company {index:02}', sector='technology',
                market_cap=None if index == 22 else index * 100)
        Company.objects.create(ticker='INACTIVE', name='Inactive', sector='technology', is_active=False)
        django_port, spring_port = free_port(), free_port()
        django_base = f'http://127.0.0.1:{django_port}'
        spring_base = f'http://127.0.0.1:{spring_port}'
        java_home = os.environ.get('JAVA_HOME', 'C:/Program Files/Java/jdk-17')
        java = Path(java_home) / 'bin' / ('java.exe' if os.name == 'nt' else 'java')
        jar = ROOT / 'backend-spring' / 'target' / 'user-api-0.1.0.jar'
        if not jar.exists():
            raise RuntimeError('Compile backend-spring con mvn test package antes de verificar.')
        for label in ('django', 'spring'):
            log_streams.append((runtime / (label + '.log')).open('w', encoding='utf-8'))
        kwargs = {'creationflags': subprocess.CREATE_NO_WINDOW} if os.name == 'nt' else {}
        django_process = subprocess.Popen([sys.executable, '-B', '-m', 'waitress',
            f'--listen=127.0.0.1:{django_port}', 'config.wsgi:application'], cwd=ROOT / 'backend',
            stdout=log_streams[0], stderr=subprocess.STDOUT, **kwargs)
        env = os.environ.copy()
        env.update(SPRING_DATABASE_URL=f"jdbc:postgresql://{db['HOST']}:{db['PORT']}/{name}",
            SPRING_DATABASE_USER=db['USER'], SPRING_DATABASE_PASSWORD=db['PASSWORD'], SERVER_PORT=str(spring_port),
            FINDSCORE_AUTH_BASE_URL=django_base + '/api/v1/')
        spring_process = subprocess.Popen([str(java), '-jar', str(jar)], cwd=ROOT / 'backend-spring', env=env,
            stdout=log_streams[1], stderr=subprocess.STDOUT, **kwargs)
        wait_for(django_base, '/api/v1/auth/profile/', django_process)
        wait_for(spring_base, '/health', spring_process)
        code, login = request(django_base, '/api/v1/auth/token/', body={'username': owner.username, 'password': password}, method='POST')
        check('Acceso real con Django', code == 200)
        token = login['access']
        code, _ = request(spring_base, '/api/v1/companies/search/')
        check('Catálogo protegido sin sesión', code == 401)
        code, page = request(spring_base, '/api/v1/companies/search/?sector=technology', token)
        check('Búsqueda nativa y empresas inactivas excluidas', code == 200 and page['count'] == 23 and len(page['results']) == 20)
        code, page2 = request(spring_base, page['next'].removeprefix(spring_base), token)
        check('Paginación real', code == 200 and len(page2['results']) == 3)
        code, ordered = request(spring_base, '/api/v1/companies/search/?ordering=-market_cap&page=last', token)
        check('Dato faltante permanece null al final', code == 200 and ordered['results'][-1]['market_cap'] is None)
        code, empty = request(spring_base, '/api/v1/companies/search/?with_data=true', token)
        check('Cero financiero no se convierte en dato faltante', code == 200 and empty['count'] == 22)
        code, prefix = request(spring_base, '/api/v1/companies/autocomplete/?q=ST0', token)
        check('Autocompletado nativo', code == 200 and len(prefix['suggestions']) == 10)
        code, injection = request(spring_base, '/api/v1/companies/search/?ordering=DROP', token)
        check('Orden arbitrario rechazado', code == 400)
        code, _ = request(spring_base, '/api/v1/companies/search/?sector=unknown', token)
        check('Sector inválido rechazado', code == 400)
        code, native = request(spring_base, '/api/v1/companies/search/?q=ST00', token)
        code2, original = request(django_base, '/api/v1/companies/search/?q=ST00', token)
        check('Contrato del catálogo coincide con Django', code == code2 == 200 and native['results'] == original['results'])
        code, added = request(spring_base, '/api/v1/favorites/', token, {'ticker': 'st00', 'user_id': other.pk}, 'POST')
        favorite_id = added['favorite']['id']
        check('Alta nativa asignada al usuario autenticado', code == 201 and added['owner_id'] == str(owner.pk)
            and Favorite.objects.filter(pk=favorite_id, user=owner).exists() and not Favorite.objects.filter(user=other).exists())
        code, _ = request(spring_base, '/api/v1/favorites/', token, {'ticker': 'ST00'}, 'POST')
        check('Reintento idempotente sin duplicados', code == 200 and Favorite.objects.filter(user=owner).count() == 1)
        code, shared = request(django_base, '/api/v1/favorites/', token)
        check('Django ve el favorito escrito por Spring', code == 200 and shared['results'][0]['id'] == favorite_id)
        code, created = request(django_base, '/api/v1/favorites/', token, {'ticker': 'ST01'}, 'POST')
        code2, shared2 = request(spring_base, '/api/v1/favorites/', token)
        check('Spring ve el favorito escrito por Django', code == 201 and code2 == 200 and len(shared2['results']) == 2)
        private = Favorite.objects.create(user=other, company=Company.objects.get(ticker='ST02'))
        code, _ = request(spring_base, f'/api/v1/favorites/{private.pk}/', token, method='DELETE')
        check('No permite borrar favoritos ajenos', code == 404 and Favorite.objects.filter(pk=private.pk).exists())
        tag = FavoriteTag.objects.create(user=owner, name='Company', normalized_name='company')
        tag.favorites.add(Favorite.objects.get(pk=favorite_id))
        version = PersonalState.objects.get(user=owner).version
        code, _ = request(spring_base, f'/api/v1/favorites/{favorite_id}/', token, method='DELETE')
        check('Baja elimina asignación de etiqueta y conserva versión compartida', code == 204 and not tag.favorites.exists()
            and PersonalState.objects.get(user=owner).version == version + 1)
        owner.session_version += 1
        owner.save(update_fields=['session_version'])
        code, _ = request(spring_base, '/api/v1/favorites/', token)
        check('Revocación administrativa de Django bloquea Spring', code == 401)
        other_login = request(django_base, '/api/v1/auth/token/', body={'username': other.username, 'password': password}, method='POST')[1]
        other.is_active = False
        other.save(update_fields=['is_active'])
        code, _ = request(spring_base, '/api/v1/favorites/', other_login['access'])
        check('Cuenta desactivada no accede a Spring', code == 401)
        django_process.terminate()
        django_process.wait(timeout=15)
        code, _ = request(spring_base, '/api/v1/favorites/', token)
        check('Caída de autenticación cierra acceso con 503', code == 503)
        report = {'passed': len(checks), 'checks': checks, 'database': name, 'external_ai_payments_email': False}
        (runtime / 'result.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
        print(json.dumps(report, ensure_ascii=False, indent=2))
    finally:
        for child in (spring_process, django_process):
            if child and child.poll() is None:
                child.terminate()
                try:
                    child.wait(timeout=15)
                except subprocess.TimeoutExpired:
                    child.kill()
                    child.wait(timeout=10)
        for stream in log_streams:
            stream.close()
        connections.close_all()
        # The random test name is the only deletion target; no runtime database is accepted.
        if not name.startswith('test_findscore_spring_'):
            raise RuntimeError('Nombre de base de pruebas no permitido.')
        with admin.cursor() as cursor:
            cursor.execute(sql.SQL('DROP DATABASE {}').format(sql.Identifier(name)))
        admin.close()


if __name__ == '__main__':
    main()

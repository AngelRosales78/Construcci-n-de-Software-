"""Servidor compartido para la app Android: API, trabajos de PDF y avisos sobre PostgreSQL y Redis.

Uso: python tools/run_android_backend.py [--port 8000] [--grant-admin USUARIO | --revoke-admin USUARIO | --init-env]
La configuración local (clave secreta y conexión) vive en `.env` en la raíz, fuera de Git; se crea sola
la primera vez. Requiere PostgreSQL y Redis de docker-compose y los datos cargados con
tools/Prepare-AndroidServer.ps1.
"""
import argparse
import os
import secrets
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BACKEND = ROOT / 'backend'
ENV_FILE = ROOT / '.env'
DEFAULTS = {
    'USE_POSTGRES': 'True', 'DB_HOST': '127.0.0.1', 'DB_PORT': '5432',
    'REDIS_URL': 'redis://127.0.0.1:6379/0', 'DEBUG': 'False',
    'ALLOWED_HOSTS': 'localhost,127.0.0.1,10.0.2.2',
    # Pagos simulados sin pasarela: el plan Pro se activa con un comprobante de demostración.
    'PAYMENT_PROVIDER': 'legacy_demo',
    # IA local opcional con Ollama para el informe de Android; vacío = informe por reglas.
    'LOCAL_AI_MODEL': 'qwen2.5:1.5b', 'LOCAL_AI_URL': 'http://127.0.0.1:11434/api/chat',
}


def ensure_env_file():
    """Crea .env con una clave secreta estable; las sesiones sobreviven a los reinicios."""
    if not ENV_FILE.exists():
        lines = [f'SECRET_KEY={secrets.token_urlsafe(64)}'] + [f'{key}={value}' for key, value in DEFAULTS.items()]
        ENV_FILE.write_text('\n'.join(lines) + '\n', encoding='utf-8')
        print('Se creó .env (fuera de Git) con la configuración local del servidor.', flush=True)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--port', type=int, default=8000)
    parser.add_argument('--grant-admin', metavar='USUARIO')
    parser.add_argument('--revoke-admin', metavar='USUARIO')
    parser.add_argument('--init-env', action='store_true', help='Solo crear .env y salir')
    args = parser.parse_args()
    ensure_env_file()
    if args.init_env:
        return
    extra = ROOT / '.server-packages'
    if extra.is_dir():
        sys.path.insert(0, str(extra))
        os.environ['PYTHONPATH'] = os.pathsep.join(filter(None, [str(extra), os.environ.get('PYTHONPATH')]))
    sys.path.insert(0, str(BACKEND))
    os.chdir(BACKEND)
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'config.settings')
    import django
    django.setup()
    from django.core.management import call_command
    from django.db import transaction
    if args.grant_admin or args.revoke_admin:
        from api.models import User
        name, grant = (args.grant_admin, True) if args.grant_admin else (args.revoke_admin, False)
        with transaction.atomic():
            user = User.objects.select_for_update().get(username=name)
            admins = User.objects.filter(is_active=True, is_staff=True, is_superuser=True).exclude(pk=user.pk)
            if not grant and not admins.exists():
                raise SystemExit('Debe quedar al menos un administrador activo.')
            user.is_staff = user.is_superuser = grant
            user.session_version += 1
            user.save(update_fields=['is_staff', 'is_superuser', 'session_version'])
        print(f"{name}: {'administrador' if grant else 'usuario'}. Inicia sesión otra vez en la app.")
        return
    call_command('migrate', interactive=False, verbosity=1)
    workers = [subprocess.Popen([sys.executable, '-B', 'manage.py', command], cwd=BACKEND)
               for command in ('report_worker', 'notification_worker')]
    try:
        from waitress import serve
        from config.wsgi import application
        print(f'API disponible en http://127.0.0.1:{args.port}/api/v1/', flush=True)
        serve(application, host='127.0.0.1', port=args.port, threads=6)
    finally:
        for worker in workers:
            worker.terminate()


if __name__ == '__main__':
    main()

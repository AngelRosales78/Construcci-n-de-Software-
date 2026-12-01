import time
from datetime import timedelta
from django.core.management.base import BaseCommand
from django.db import close_old_connections, connections, OperationalError, InterfaceError
from django.utils import timezone
from api.models import ReportJob
from api.report_views import process_report


class Command(BaseCommand):
    help = 'Procesar la cola persistente de reportes; no requiere otro broker.'

    def add_arguments(self, parser):
        parser.add_argument('--once', action='store_true')

    def handle(self, *args, **options):
        # Recupera trabajos abandonados, no los que aún procesa otro worker.
        if options['once']:
            self.recover_stale()
            process_report()
            return
        self.stdout.write('Procesador de reportes iniciado.')
        next_recovery = 0
        disconnected = False
        try:
            while True:
                try:
                    close_old_connections()
                    if time.monotonic() >= next_recovery:
                        self.recover_stale()
                        next_recovery = time.monotonic() + 30
                    processed = process_report()
                    if disconnected:
                        self.stdout.write('Conexión local restablecida; continúa la cola de reportes.')
                        disconnected = False
                    if not processed:
                        time.sleep(.25)
                except (OperationalError, InterfaceError):
                    connections.close_all()
                    next_recovery = 0
                    if not disconnected:
                        self.stderr.write('Base local no disponible; se reintentará la conexión sin perder la cola.')
                    disconnected = True
                    time.sleep(2)
        except KeyboardInterrupt:
            self.stdout.write('Procesador detenido; la cola permanece en PostgreSQL.')

    def recover_stale(self):
        ReportJob.objects.filter(status='running', updated_at__lt=timezone.now() - timedelta(minutes=5)).update(status='queued', progress=0)

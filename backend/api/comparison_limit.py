"""Comparaciones diarias del plan Free: un número fijo por día de Lima; Pro no tiene límite.

Cada par de empresas y ejercicio cuenta una sola vez por día (A/B en cualquier orden), así que
volver a abrir la misma comparación, cambiar de vista o pedir su conclusión no gasta otra.
"""
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo

from django.conf import settings
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import APIException

from .access_views import subscription
from .models import ComparisonUsage, User

ZONE = ZoneInfo('America/Lima')


def daily_limit():
    return max(0, int(getattr(settings, 'FREE_DAILY_COMPARISONS', 3)))


def pair_key(a, b, year):
    first, second = sorted([str(a).upper(), str(b).upper()])
    return f'{first}|{second}|{int(year)}'


def usage(user):
    """Estado del día para la cuenta; `limit` y `remaining` son None con Pro (sin límite)."""
    now = timezone.now()
    day = now.astimezone(ZONE).date()
    plan = subscription(user)['effective_plan']
    reset = datetime.combine(day + timedelta(days=1), time.min, ZONE)
    if plan == 'pro':
        return {'plan': plan, 'limit': None, 'used': None, 'remaining': None,
                'resets_at': reset.isoformat(), 'timezone': str(ZONE)}
    limit = daily_limit()
    used = ComparisonUsage.objects.filter(user=user, date=day).count()
    return {'plan': plan, 'limit': limit, 'used': used, 'remaining': max(0, limit - used),
            'resets_at': reset.isoformat(), 'timezone': str(ZONE)}


class ComparisonLimitExceeded(APIException):
    status_code = 429
    default_code = 'free_comparison_limit'

    def __init__(self, state):
        self.detail = {'code': self.default_code,
                       'message': f"Usaste tus {state['limit']} comparaciones gratuitas de hoy. "
                                  'Se renuevan a medianoche, hora de Lima, o pásate a Pro para comparar sin límite.',
                       'comparison_usage': state}


def consume(user, a, b, year):
    """Registra el par si es nuevo hoy; con el cupo agotado lanza ComparisonLimitExceeded."""
    if subscription(user)['effective_plan'] == 'pro':
        return usage(user)
    key = pair_key(a, b, year)
    with transaction.atomic():
        # Serializa las comparaciones de una misma cuenta entre procesos del servidor.
        User.objects.select_for_update().get(pk=user.pk)
        day = timezone.now().astimezone(ZONE).date()
        if not ComparisonUsage.objects.filter(user=user, date=day, pair=key).exists():
            state = usage(user)
            if state['remaining'] <= 0:
                raise ComparisonLimitExceeded(state)
            try:
                with transaction.atomic():
                    ComparisonUsage.objects.create(user=user, date=day, pair=key)
            except IntegrityError:
                pass  # otra petición del mismo par ya lo registró
    return usage(user)

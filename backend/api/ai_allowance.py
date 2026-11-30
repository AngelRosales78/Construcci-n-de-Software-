"""Persisted per-account allowance, reserved atomically before the first model call."""
from contextlib import contextmanager
from contextvars import ContextVar
from datetime import datetime, time, timedelta
from zoneinfo import ZoneInfo
from functools import wraps
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import APIException
from .access_views import subscription
from .models import AIPlanPolicy, AIInteraction, User

ZONE = ZoneInfo('America/Lima')
active_interaction = ContextVar('ai_account_interaction', default=None)


def limits():
    policy, _ = AIPlanPolicy.objects.get_or_create(pk=1)
    return {'free': policy.free_daily, 'pro': policy.pro_daily, 'version': policy.version,
        'timezone': str(ZONE), 'unit': 'generated_answers'}


def allowance(user):
    now = timezone.now()
    day = now.astimezone(ZONE).date()
    policy = limits()
    plan = subscription(user)['effective_plan']
    rows = AIInteraction.objects.filter(user=user, date=day)
    used = rows.filter(state='completed').count()
    pending = rows.filter(state='reserved', expires_at__gt=now).count()
    reset = datetime.combine(day + timedelta(days=1), time.min, ZONE)
    return {'plan': plan, 'limit': policy[plan], 'used': used, 'pending': pending,
        'remaining': max(0, policy[plan]-used-pending), 'resets_at': reset.isoformat(),
        'timezone': str(ZONE), 'unit': 'generated_answers', 'limits': policy}


class AllowanceExceeded(APIException):
    status_code = 429
    default_code = 'ai_daily_limit'

    def __init__(self, usage):
        self.detail = {'code': self.default_code,
            'message': 'Has usado tus consultas de IA de hoy. Se renuevan a medianoche, hora de Lima.',
            'ai_usage': usage}


class Interaction:
    def __init__(self, user):
        self.user, self.reservation, self.success = user, None, False

    def reserve(self):
        if self.reservation is not None:
            return
        with transaction.atomic():
            # Serializes all new reservations for this account across server workers.
            current = User.objects.select_for_update().get(pk=self.user.pk)
            usage = allowance(current)
            if not usage['remaining']:
                raise AllowanceExceeded(usage)
            now = timezone.now()
            self.reservation = AIInteraction.objects.create(user=current,
                date=now.astimezone(ZONE).date(), expires_at=now+timedelta(minutes=10))

    def complete(self):
        self.success = True

    def close(self):
        if self.reservation:
            with transaction.atomic():
                User.objects.select_for_update().filter(pk=self.user.pk).first()
                AIInteraction.objects.filter(pk=self.reservation.pk, state='reserved').update(
                    state='completed' if self.success else 'released')


@contextmanager
def interaction(user):
    existing = active_interaction.get()
    if existing is not None:
        yield existing
        return
    session = Interaction(user)
    token = active_interaction.set(session)
    try:
        yield session
    finally:
        session.close()
        active_interaction.reset(token)


def before_model_call():
    session = active_interaction.get()
    if session is not None:
        session.reserve()


def metered(attach=False):
    """Count a successful generated result once; failures and cache hits use no credit."""
    def decorate(view):
        @wraps(view)
        def wrapped(self, *args, **kwargs):
            user = getattr(getattr(self, 'request', None), 'user', None)
            if not user or not user.is_authenticated:
                return view(self, *args, **kwargs)
            from .monitoring_services import usage_owner
            owner = usage_owner.set(user.pk)
            try:
                with interaction(user) as meter:
                    result = view(self, *args, **kwargs)
                    if result.status_code < 400 and result.data.get('status') != 'unavailable' and result.data.get('generation_mode') != 'rules':
                        meter.complete()
                if attach and isinstance(result.data, dict):
                    result.data['ai_usage'] = allowance(user)
                return result
            finally:
                usage_owner.reset(owner)
        return wrapped
    return decorate

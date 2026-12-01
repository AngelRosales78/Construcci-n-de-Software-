from datetime import timedelta
from django.core.cache import cache
from django.test import override_settings
from django.utils import timezone
import pytest
from rest_framework.test import APIClient
from .test_pillars_liquidity import case
from .models import AccountPlan, AIInteraction, AIPlanPolicy, User
from .ai_allowance import allowance, interaction, before_model_call, AllowanceExceeded
from .monitoring_services import reserve_call

pytestmark=pytest.mark.django_db
URL='/api/v1/companies/MSFT/assistant/'


@pytest.fixture(autouse=True)
def configured(monkeypatch):
    with override_settings(ASSISTANT_API_BASE_URL='http://provider.test/api',ASSISTANT_MODEL='test-model',ASSISTANT_API_KEY=''):
        cache.clear()
        monkeypatch.setattr('api.assistant_views.AssistantAIThrottle.allow_request',lambda *args:True)
        def plan(*args,**kwargs):
            reserve_call('local_ai')
            return {'topics':['liquidity'],'context':'current'}
        def prose(*args,**kwargs):
            reserve_call('local_ai')
            return {'paragraphs':['Su liquidez corriente es [[current_ratio:value]].'],'evidence_ids':['current_ratio']}
        monkeypatch.setattr('api.assistant_provider.complete_json',plan)
        monkeypatch.setattr('api.assistant_chat.complete_json',prose)
        yield
        cache.clear()


def ask(client,question):
    return client.post(URL,{'action':'question','fiscal_year':2024,'question':question},format='json')


def test_free_gets_five_answers_not_five_underlying_calls(case):
    for number in range(5):
        result=ask(case[0],f'Explica su liquidez, consulta {number}')
        assert result.status_code==200
        assert result.data['ai_usage']['used']==number+1
    assert AIInteraction.objects.filter(state='completed').count()==5
    blocked=ask(case[0],'Otra consulta nueva sobre liquidez')
    assert blocked.status_code==429 and blocked.data['code']=='ai_daily_limit'
    assert blocked.data['ai_usage']['remaining']==0
    assert len(blocked.data['ai_usage']['resets_at'])>10
    # Cached answers and small talk still work after using the allowance.
    cached=ask(case[0],'Explica su liquidez, consulta 0')
    assert cached.status_code==200 and cached.data['cache_hit']
    assert ask(case[0],'Hola').status_code==200
    assert AIInteraction.objects.filter(state='completed').count()==5


def test_active_pro_gets_fifty_and_expiry_reverts_to_free(case):
    user=User.objects.get(username='pillars')
    plan=AccountPlan.objects.create(user=user,plan='pro',expires_at=timezone.now()+timedelta(days=1))
    for number in range(50):
        assert ask(case[0],f'Liquidez, consulta {number}').status_code==200
    assert ask(case[0],'Explica otra cosa de liquidez').status_code==429
    assert allowance(user)['limit']==50
    plan.expires_at=timezone.now()-timedelta(seconds=1);plan.save()
    assert allowance(user)['limit']==5 and allowance(user)['remaining']==0


def test_guarded_requests_and_failed_generation_do_not_consume_credit(case,monkeypatch):
    for question in ['Hola','Quiero liquidez de 2099','¿Cuál es el promedio del sector?']:
        assert ask(case[0],question).status_code==200
    assert AIInteraction.objects.count()==0
    def failed_model_call(*args,**kwargs):
        reserve_call('local_ai')
        raise TimeoutError()
    monkeypatch.setattr('api.assistant_chat.complete_json',failed_model_call)
    assert ask(case[0],'Explica su liquidez').status_code==503
    assert AIInteraction.objects.get().state=='released'
    assert allowance(User.objects.get(username='pillars'))['used']==0


def test_account_boundaries_daily_reset_and_stale_reservations(case):
    user=User.objects.get(username='pillars')
    other=User.objects.create_user(username='separate')
    now=timezone.now()
    day=now.astimezone(__import__('zoneinfo').ZoneInfo('America/Lima')).date()
    AIInteraction.objects.create(user=user,date=day-timedelta(days=1),state='completed',expires_at=now)
    AIInteraction.objects.create(user=user,date=day,state='reserved',expires_at=now-timedelta(seconds=1))
    assert allowance(user)['remaining']==5
    with interaction(user) as meter:
        before_model_call()
        assert allowance(user)['remaining']==4
        assert allowance(other)['remaining']==5
        before_model_call()
        meter.complete()
    assert allowance(user)['used']==1 and allowance(other)['used']==0


def test_quota_is_private_and_limits_require_admin(case):
    assert APIClient().get('/api/v1/user/ai-usage/').status_code==401
    assert case[0].get('/api/v1/admin/monitoring/ai-limits/').status_code==403
    user=User.objects.create_user(username='admin-policy',is_staff=True,is_superuser=True)
    admin=APIClient();admin.force_authenticate(user)
    url='/api/v1/admin/monitoring/ai-limits/'
    assert admin.get(url).data['free']==5
    assert admin.patch(url,{'version':0,'free':7,'pro':70},format='json').status_code==200
    assert admin.patch(url,{'version':0,'free':8,'pro':80},format='json').status_code==409
    assert admin.patch(url,{'version':1,'free':7,'pro':7},format='json').status_code==400
    assert case[0].get('/api/v1/user/ai-usage/').data['limit']==7
    assert admin.get(url)['Cache-Control']=='private, no-store'


@pytest.mark.django_db(transaction=True)
def test_parallel_requests_cannot_spend_the_same_last_credit():
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    from django.db import close_old_connections
    policy,_=AIPlanPolicy.objects.get_or_create(pk=1)
    policy.free_daily=1;policy.save()
    user=User.objects.create_user(username='parallel-credit')
    barrier=Barrier(4)
    def attempt(_):
        close_old_connections()
        try:
            account=User.objects.get(pk=user.pk)
            barrier.wait(timeout=10)
            try:
                with interaction(account) as meter:
                    before_model_call();meter.complete()
                return 'accepted'
            except AllowanceExceeded:
                return 'blocked'
        finally:
            close_old_connections()
    with ThreadPoolExecutor(max_workers=4) as pool:
        results=list(pool.map(attempt,range(4)))
    assert results.count('accepted')==1 and results.count('blocked')==3
    assert allowance(user)['used']==1

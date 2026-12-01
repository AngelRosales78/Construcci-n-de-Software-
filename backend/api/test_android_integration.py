"""Rutas que consume la app Android en el servidor unificado: informe analysis-v1 y comparables sugeridas."""
import io
import json
from datetime import date

import pytest
from django.core.cache import cache

from .models import AccountPlan, AnnualFinancialStatement, Company
from .test_pillars_profitability import annual  # noqa: F401 - fixture
from .test_pillars_liquidity import case  # noqa: F401 - fixture

pytestmark = pytest.mark.django_db
ANALYSIS = '/api/v1/companies/MSFT/analysis/'
CANDIDATES = '/api/v1/compare/candidates/'


@pytest.fixture(autouse=True)
def clean_cache():
    cache.clear()
    yield
    cache.clear()


def pro(client):
    AccountPlan.objects.create(user=client.handler._force_user, plan='pro', active=True)


def test_android_report_by_rules_has_five_pillars_with_server_scores(annual, monkeypatch):
    monkeypatch.setenv('LOCAL_AI_MODEL', '')  # sin IA, aunque exista un .env local
    client = annual[0]
    response = client.post(ANALYSIS, {'fiscal_year': 2024, 'level': 'technical'}, format='json')
    assert response.status_code == 200
    data = response.json()
    assert data['schema_version'] == 'analysis-v1' and data['generation_mode'] == 'rules' and data['provider'] is None
    assert [p['pillar_id'] for p in data['pillars']] == ['liquidity', 'profitability', 'solvency', 'efficiency', 'growth']
    pillars = {p['pillar_id']: p for p in data['pillars']}
    expected = client.get('/api/v1/companies/MSFT/pillars/?fiscal_year=2024').json()
    for pillar in expected['pillars']:
        assert pillars[pillar['id']]['score']['display_value'] == pillar['score']['display_value']
    assert 'Fórmula:' in pillars['liquidity']['text']
    assert data['validation']['status'] == 'passed' and data['period']['end'] == '2024-06-30'


def test_android_report_rejects_years_without_statement_and_extra_fields(annual):
    client = annual[0]
    response = client.post(ANALYSIS, {'fiscal_year': 2019, 'level': 'simple'}, format='json')
    assert response.status_code == 400 and 'available_years' in response.json()
    assert client.post(ANALYSIS, {'fiscal_year': 2024, 'level': 'simple', 'prompt': 'x'}, format='json').status_code == 400


def _fake_ollama(calls):
    def answer(request, timeout):
        prompt = json.loads(request.data)['messages'][1]['content']
        topic = prompt.split('Tema: ')[1].split('.')[0]
        calls.append(topic)
        text = f'El pilar de {topic} explica una parte de la salud financiera de la empresa en palabras sencillas.'
        body = {'done': True, 'done_reason': 'stop', 'prompt_eval_count': 40, 'eval_count': 20,
                'message': {'content': json.dumps({'explanation': text})}}
        return io.BytesIO(json.dumps(body).encode())
    return answer


def test_android_report_with_local_ai_adds_explanations_and_counts_calls(annual, monkeypatch):
    from . import android_report
    from .models import AIUsage
    client = annual[0]
    pro(client)
    monkeypatch.setenv('LOCAL_AI_MODEL', 'qwen2.5:1.5b')
    calls = []
    monkeypatch.setattr(android_report, 'urlopen', _fake_ollama(calls))
    data = client.post(ANALYSIS, {'fiscal_year': 2024, 'level': 'simple'}, format='json').json()
    assert data['generation_mode'] == 'ai' and data['provider'] == 'ollama-local:qwen2.5:1.5b'
    assert all(p['explanation'].startswith('El pilar de') for p in data['pillars'])
    assert len(calls) == 5 and AIUsage.objects.count() == 5
    client.post(ANALYSIS, {'fiscal_year': 2024, 'level': 'simple'}, format='json')
    assert len(calls) == 5, 'la segunda consulta usa la caché y no llama al modelo'


def test_android_report_falls_back_to_rules_when_ai_adds_numbers(annual, monkeypatch):
    from . import android_report
    client = annual[0]
    pro(client)
    monkeypatch.setenv('LOCAL_AI_MODEL', 'qwen2.5:1.5b')

    def numbers(request, timeout):
        body = {'done': True, 'message': {'content': json.dumps({'explanation': 'La liquidez es de 2,5 veces.'})}}
        return io.BytesIO(json.dumps(body).encode())
    monkeypatch.setattr(android_report, 'urlopen', numbers)
    data = client.post(ANALYSIS, {'fiscal_year': 2024, 'level': 'simple'}, format='json').json()
    assert data['generation_mode'] == 'rules' and 'sin IA' in data['generation_notice']


def _peer(ticker, start, end, sector='technology'):
    company = Company.objects.create(ticker=ticker, name=ticker, sector=sector)
    AnnualFinancialStatement.objects.create(
        company=company, fiscal_year=2024, period_start=start, period_end=end, currency='USD',
        source_url='https://data.sec.gov/x.json', accession='1', filed=date(2024, 8, 1), snapshot_sha256='c' * 64,
        components={k: {'value': str(v), 'tag': k} for k, v in {
            'current_assets': 300, 'current_liabilities': 100, 'cash': 50, 'short_term_investments': 20,
            'receivables': 40}.items()})


def test_candidates_are_free_and_list_only_identical_periods(case):
    client = case[0]
    # Las sugerencias no gastan cupo y Free también las ve.
    assert client.get(CANDIDATES, {'a': 'MSFT', 'fiscal_year': 2024}).status_code == 200
    pro(client)
    _peer('ORCL', date(2023, 7, 1), date(2024, 6, 30))
    _peer('AAPL', date(2023, 10, 1), date(2024, 9, 28))
    data = client.get(CANDIDATES, {'a': 'MSFT', 'fiscal_year': 2024}).json()
    assert data['schema_version'] == 'compare-candidates-v1'
    assert data['period'] == {'start': '2023-07-01', 'end': '2024-06-30'}
    assert [r['ticker'] for r in data['results']] == ['ORCL']
    assert data['results'][0]['pillars'] == ['liquidity'] and data['results'][0]['same_sector'] is True


def test_candidates_explain_missing_start_date_and_bad_year(case):
    client, statement = case
    pro(client)
    statement.period_start = None
    statement.save()
    data = client.get(CANDIDATES, {'a': 'MSFT', 'fiscal_year': 2024}).json()
    assert data['results'] == [] and 'fecha de inicio' in data['reason']
    assert client.get(CANDIDATES, {'a': 'MSFT', 'fiscal_year': '24'}).status_code == 400

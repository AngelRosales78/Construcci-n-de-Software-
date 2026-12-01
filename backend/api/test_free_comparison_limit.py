"""Plan Free: comparaciones diarias limitadas; Pro sin límite."""
from datetime import date, timedelta
from unittest.mock import patch

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from .models import AccountPlan, AnnualFinancialStatement, Company, ComparisonUsage

pytestmark = pytest.mark.django_db
URL = '/api/v1/compare/'
TICKERS = ['AAA', 'BBB', 'CCC', 'DDD', 'EEE']


@pytest.fixture
def free():
    user = get_user_model().objects.create_user(username='free-comparer')
    client = APIClient(); client.force_authenticate(user)
    for ticker in TICKERS:
        company = Company.objects.create(ticker=ticker, name=ticker, sector='technology')
        AnnualFinancialStatement.objects.create(company=company, fiscal_year=2024,
            period_start=date(2024, 1, 1), period_end=date(2024, 12, 31), filed=date(2025, 2, 1),
            source_url='https://data.sec.gov/example', accession='fixture', snapshot_sha256='a' * 64,
            components={'current_assets': {'value': '200', 'tag': 'x'}, 'current_liabilities': {'value': '100', 'tag': 'x'}})
    return client, user


def compare(client, a, b, year='2024'):
    return client.get(URL, {'a': a, 'b': b, 'fiscal_year': year})


def test_free_gets_three_different_comparisons_per_day_then_429(free, settings):
    settings.FREE_DAILY_COMPARISONS = 3
    client, _ = free
    remaining = [compare(client, 'AAA', b).json()['comparison_usage']['remaining'] for b in ('BBB', 'CCC', 'DDD')]
    assert remaining == [2, 1, 0]
    blocked = compare(client, 'AAA', 'EEE')
    assert blocked.status_code == 429
    body = blocked.json()
    assert body['code'] == 'free_comparison_limit' and 'Pro' in body['message']
    assert body['comparison_usage'] == body['comparison_usage'] | {'plan': 'free', 'limit': 3, 'used': 3, 'remaining': 0}


def test_repeating_a_pair_in_any_order_or_its_conclusion_does_not_spend_more(free, settings):
    settings.FREE_DAILY_COMPARISONS = 1
    client, user = free
    assert compare(client, 'AAA', 'BBB').status_code == 200
    assert compare(client, 'BBB', 'AAA').status_code == 200
    assert client.get('/api/v1/compare/history/', {'a': 'AAA', 'b': 'BBB', 'fiscal_year': '2024'}).status_code != 429
    assert ComparisonUsage.objects.filter(user=user).count() == 1
    assert compare(client, 'AAA', 'CCC').status_code == 429


def test_invalid_or_missing_companies_do_not_spend_the_allowance(free, settings):
    settings.FREE_DAILY_COMPARISONS = 1
    client, user = free
    assert compare(client, 'AAA', 'AAA').status_code == 400
    assert compare(client, 'AAA', 'ZZZ').status_code == 404
    assert not ComparisonUsage.objects.filter(user=user).exists()


def test_allowance_resets_at_lima_midnight(free, settings):
    settings.FREE_DAILY_COMPARISONS = 1
    client, _ = free
    assert compare(client, 'AAA', 'BBB').status_code == 200
    assert compare(client, 'AAA', 'CCC').status_code == 429
    tomorrow = timezone.now() + timedelta(days=1)
    with patch('api.comparison_limit.timezone.now', return_value=tomorrow):
        assert compare(client, 'AAA', 'CCC').status_code == 200


def test_pro_compares_without_limit_and_subscription_reports_usage(free, settings):
    settings.FREE_DAILY_COMPARISONS = 0
    client, user = free
    usage = client.get('/api/v1/user/subscription/').json()['comparison_usage']
    assert usage['plan'] == 'free' and usage['limit'] == 0 and usage['remaining'] == 0
    AccountPlan.objects.create(user=user, plan='pro')
    for b in ('BBB', 'CCC', 'DDD', 'EEE'):
        response = compare(client, 'AAA', b)
        assert response.status_code == 200 and response.json()['comparison_usage']['limit'] is None
    assert not ComparisonUsage.objects.filter(user=user).exists()

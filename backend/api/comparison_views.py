"""Contrato comparison-v1 compartido con el cliente Android de Rosales."""
import re
from decimal import Decimal, InvalidOperation, ROUND_HALF_UP
from django.utils import timezone
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from .access_views import subscription
from .pillar_views import CompanyPillarsView

PILLARS = ('liquidity', 'profitability', 'solvency', 'efficiency', 'growth')


def comparison_rows(a, b):
    periods_match = (a['period'].get('start') is not None and a['period'].get('end') is not None
                     and a['period'] == b['period'])
    methods_match = (a['methodology_version'] == b['methodology_version']
                     and a['scoring_policy']['version'] == b['scoring_policy']['version'])
    rows = []
    for ident in PILLARS:
        left = next(p for p in a['pillars'] if p['id'] == ident)['score']
        right = next(p for p in b['pillars'] if p['id'] == ident)['score']
        reason = None
        if not periods_match:
            reason = ('Las fechas normalizadas del proveedor no acreditan períodos contables completos e idénticos.'
                      if 'provider_normalized' in (a.get('period_basis'), b.get('period_basis')) else
                      'Los períodos completos deben coincidir; el mismo año fiscal no garantiza las mismas fechas.')
        elif not methods_match or left.get('version') != right.get('version'):
            reason = 'Las metodologías y versiones de puntuación deben coincidir.'
        elif (left.get('period') != a['period'] or right.get('period') != b['period']):
            reason = 'Las notas deben corresponder al período declarado.'
        elif left.get('status') != 'available' or right.get('status') != 'available':
            reason = 'Faltan indicadores requeridos para una de las dos notas.'
        values = []
        if reason is None:
            try:
                values = [Decimal(str(note['value'])) for note in (left, right)]
                if any(not v.is_finite() or not 0 <= v <= 100 for v in values):
                    raise ValueError('Nota fuera de rango')
            except (InvalidOperation, TypeError, ValueError, KeyError):
                reason = 'Una de las notas no es válida.'
        row = {'id': ident, 'unit': 'points'}
        if reason:
            row.update(status='not_comparable', result='not_comparable', delta=None, reason=reason)
        else:
            # La decisión usa la misma precisión de dos decimales que ve el usuario.
            left_value, right_value = [v.quantize(Decimal('.01'), rounding=ROUND_HALF_UP) for v in values]
            delta = left_value - right_value
            row.update(status='available', result='a' if delta > 0 else 'b' if delta < 0 else 'tie',
                       delta=format(delta, '.2f'), reason=None)
        rows.append(row)
    return rows


class ComparisonView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        # Pro compara sin límite; Free tiene un cupo diario (comparison_limit) que se gasta una vez por par.
        symbols = []
        for key in ('a', 'b'):
            ticker = request.query_params.get(key, '').strip().upper()
            if not re.fullmatch(r'[A-Z0-9.\-]{1,10}', ticker):
                raise ValidationError({key: 'Seleccione una empresa válida del catálogo.'})
            symbols.append(ticker)
        if symbols[0] == symbols[1]:
            raise ValidationError({'b': 'Seleccione dos empresas distintas.'})
        year = request.query_params.get('fiscal_year', '')
        if not re.fullmatch(r'[0-9]{4}', year) or not 1900 <= int(year) <= timezone.localdate().year:
            raise ValidationError({'fiscal_year': 'Indique un año de cierre válido, sin fechas futuras.'})
        a, b = [CompanyPillarsView().for_year(ticker, year).data for ticker in symbols]
        from .comparison_limit import consume
        usage_state = consume(request.user, symbols[0], symbols[1], year)
        rows = comparison_rows(a, b)
        available = sum(row['status'] == 'available' for row in rows)
        response = Response({'schema_version': 'comparison-v1', 'fiscal_year': int(year),
                             'a': a, 'b': b, 'comparisons': rows,
                             'comparison_policy': {'version': 'matching-periods-v1',
                                 'rounding': 'Notas HALF_UP a dos decimales; diferencia A menos B.',
                                 'meaning': 'Mayor nota según reglas académicas; no es una recomendación de inversión.'},
                             'status': 'available' if available == 5 else 'partial' if available else 'not_comparable',
                             'reason': None if available == 5 else 'Revise las fechas y los indicadores disponibles de cada pilar.',
                             'comparison_usage': usage_state})
        response['Cache-Control'] = 'private, no-store'
        return response


# ─── Empresas comparables sugeridas (cliente Android) ─────────────────

def _period_scores(year, start, end):
    """Pilares con nota de cada empresa activa cuyo ejercicio tiene exactamente estas fechas (en caché)."""
    from django.core.cache import cache
    from django.db.models import Count, Max
    from .models import AnnualFinancialStatement, Company
    stamp = AnnualFinancialStatement.objects.aggregate(n=Count('id'), last=Max('id'))
    key = f'compare-candidates-v1:{year}:{start}:{end}:{stamp["n"]}:{stamp["last"]}'
    cached = cache.get(key)
    if cached is not None:
        return cached
    tickers = AnnualFinancialStatement.objects.filter(fiscal_year=year, period_start=start, period_end=end,
                                                      company__is_active=True).values_list('company__ticker', flat=True)
    result = {}
    for company in Company.objects.filter(ticker__in=list(tickers)).only('ticker', 'name', 'sector', 'market_cap'):
        data = CompanyPillarsView().for_year(company.ticker, year).data
        result[company.ticker] = {
            'name': company.name, 'sector': company.sector, 'sector_display': company.get_sector_display(),
            'market_cap': str(company.market_cap) if company.market_cap is not None else None,
            'period': data['period'], 'methodology': data['methodology_version'],
            'scoring_policy': data['scoring_policy']['version'],
            'scores': {p['id']: p['score'].get('version') for p in data['pillars'] if p['score'].get('status') == 'available'}}
    cache.set(key, result, 600)
    return result


def candidates_data(ticker, year, limit=500):
    """Empresas comparables con `ticker` en `year` según matching-periods-v1: mismas fechas completas
    y metodología. Orden: más pilares comparables, mismo sector y mayor capitalización."""
    from django.shortcuts import get_object_or_404
    from .models import AnnualFinancialStatement, Company
    company = get_object_or_404(Company, ticker=str(ticker or '').strip().upper())
    statement = AnnualFinancialStatement.objects.filter(company=company, fiscal_year=year).first()
    base = {'schema_version': 'compare-candidates-v1', 'a': company.ticker, 'fiscal_year': year,
            'period': None, 'a_pillars': [], 'total_same_period': 0, 'results': []}
    if statement is None:
        available = sorted(AnnualFinancialStatement.objects.filter(company=company).values_list('fiscal_year', flat=True), reverse=True)
        return base | {'reason': f'{company.ticker} no tiene balance anual para FY{year}.', 'available_years': available[:6]}
    if not statement.period_start:
        return base | {'reason': f'El ejercicio FY{year} de {company.ticker} no tiene fecha de inicio verificada; '
                                 'solo se comparan períodos contables completos e idénticos.'}
    scores = _period_scores(year, statement.period_start, statement.period_end)
    own = scores.get(company.ticker, {})
    results = []
    for other, info in scores.items():
        if other == company.ticker or info['methodology'] != own.get('methodology') or info['scoring_policy'] != own.get('scoring_policy'):
            continue
        shared = [p for p, version in own.get('scores', {}).items() if info['scores'].get(p) == version]
        if shared:
            results.append({'ticker': other, 'name': info['name'], 'sector': info['sector'], 'sector_display': info['sector_display'],
                            'market_cap': info['market_cap'], 'comparable_pillars': len(shared), 'pillars': shared,
                            'same_sector': info['sector'] == company.sector})
    results.sort(key=lambda r: (-r['comparable_pillars'], not r['same_sector'], -Decimal(r['market_cap'] or 0), r['ticker']))
    reason = None
    if not own.get('scores'):
        reason = f'{company.ticker} no tiene notas de pilares para FY{year}; no se puede comparar ese ejercicio.'
    elif not results:
        reason = f'Ninguna otra empresa cierra su ejercicio en las mismas fechas que {company.ticker} con pilares disponibles.'
    return base | {'period': {'start': statement.period_start.isoformat(), 'end': statement.period_end.isoformat()},
                   'a_pillars': list(own.get('scores', {})), 'total_same_period': len(scores) - 1,
                   'results': results[:limit], 'reason': reason}


class CompareCandidatesView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request):
        # Las sugerencias no gastan cupo: Free también las ve para elegir qué comparar.
        year = request.query_params.get('fiscal_year', '')
        if not re.fullmatch(r'[0-9]{4}', year) or not 1900 <= int(year) <= timezone.localdate().year:
            raise ValidationError({'fiscal_year': 'Indique un año de cierre válido, sin fechas futuras.'})
        response = Response(candidates_data(request.query_params.get('a'), int(year)))
        response['Cache-Control'] = 'private, no-store'
        return response

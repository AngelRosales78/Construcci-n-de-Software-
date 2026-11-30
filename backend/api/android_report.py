"""Informe analysis-v1 que consume la app Android.

Las cifras salen de los pilares del servidor (CompanyPillarsView). La IA local con Ollama es opcional
y solo redacta qué mide cada pilar: no recibe datos del usuario ni puede aportar cifras. Si no está
configurada, falla o no supera la validación, se entrega el informe por reglas indicado como tal.
"""
import hashlib
import json
import logging
import re
import time
from urllib.request import Request, urlopen

from decouple import config
from django.core.cache import cache
from django.utils import timezone

from .monitoring_services import BudgetExceeded, record_ai, reserve_call

logger = logging.getLogger(__name__)

LABELS = {'liquidity': 'liquidez', 'profitability': 'rentabilidad', 'solvency': 'solvencia',
          'efficiency': 'eficiencia', 'growth': 'crecimiento'}
DEFINITIONS = {
    'liquidity': 'capacidad de atender obligaciones a corto plazo con activos corrientes y activos líquidos',
    'profitability': 'beneficios respecto al patrimonio, los activos y los ingresos',
    'solvency': 'pasivos respecto al patrimonio y capacidad de cubrir gastos por intereses',
    'efficiency': 'ventas generadas con los activos y tiempo de permanencia del inventario',
    'growth': 'cambio de los ingresos anuales y su evolución compuesta entre ejercicios comparables',
}


def _signal(score):
    value = score.get('value')
    if score.get('status') != 'available' or value is None:
        return 'sin nota'
    value = float(value)
    return 'alta' if value >= 75 else 'baja' if value < 50 else 'intermedia'


def _metric_line(metric, level):
    if metric['status'] == 'available':
        unit = ' %' if metric.get('unit') == 'percent' else ' días' if metric.get('unit') == 'days' else ''
        line = f"{metric['label']}: {metric['display_value']}{unit}."
        if level == 'technical' and metric.get('formula_display'):
            line += f" Fórmula: {metric['formula_display']}."
        return line
    return f"{metric['label']}: {metric.get('explanation') or 'No disponible.'}"


def company_report(company, data, level):
    """Informe determinista a partir de la respuesta de pilares de un ejercicio."""
    sections, strengths, risks = [], [], []
    for pillar in data['pillars']:
        metrics = pillar['metrics']
        refs = [m['id'] for m in metrics]
        score = pillar['score']
        sections.append({
            'pillar_id': pillar['id'], 'text': ' '.join(_metric_line(m, level) for m in metrics), 'metric_ids': refs,
            'score': {key: score.get(key) for key in ('status', 'value', 'display_value')},
            'metrics': [{key: m.get(key) for key in ('id', 'label', 'status', 'value', 'display_value', 'unit',
                                                     'formula_display', 'explanation')} for m in metrics],
            'availability': {m['id']: m['status'] for m in metrics},
            'academic_signal': _signal(score)})
        if score.get('status') == 'available' and score.get('value') is not None and refs:
            item = {'text': f"{pillar['label']}: nota académica {score['display_value']} / 100 según la política del proyecto.",
                    'metric_ids': refs}
            if float(score['value']) >= 75:
                strengths.append(item)
            elif float(score['value']) < 50:
                risks.append(item)
        if any(m['status'] != 'available' for m in metrics):
            risks.append({'text': f"{pillar['label']}: hay indicadores sin datos suficientes; la evaluación es parcial.",
                          'metric_ids': refs})
    now = timezone.now().isoformat()
    period = data.get('period') or {}
    note = data.get('period_note') or data.get('reporting_note')
    sources = sorted({c['source']['url'] for p in data['pillars'] for m in p['metrics']
                      for c in m.get('components', []) if (c.get('source') or {}).get('url')})
    return {
        'schema_version': 'analysis-v1', 'generation_mode': 'rules', 'provider': None,
        'generation_notice': 'Informe automático basado en reglas y métricas del servidor. No fue generado por IA.',
        'ticker': company.ticker, 'fiscal_year': data['fiscal_year'], 'level': level,
        'metrics_version': data['methodology_version'], 'data_as_of': period.get('end'),
        'generated_at': now, 'period': period, 'validation': {'status': 'passed', 'checked_at': now},
        'summary': [f"{company.name} ({company.ticker}), ejercicio fiscal {data['fiscal_year']}, en {data.get('currency') or 'USD'}. "
                    'El análisis usa los componentes del informe anual indicado en las fuentes.',
                    'Las notas son una escala académica del proyecto. No representan una clasificación sectorial ni una recomendación de inversión.']
                   + ([note] if note else []),
        'pillars': sections, 'strengths': strengths[:5], 'risks': risks[:5],
        'overall_score': {key: data['overall_score'].get(key) for key in ('status', 'value', 'display_value')},
        'sources': [{'label': f"Informe anual {data['fiscal_year']}", 'url': url} for url in sources[:5]]}


def _observed_call(url, body, model):
    """Cada llamada real consume presupuesto y queda en el monitoreo; la caché no."""
    reserve_call('local_ai')
    started, clock, result = timezone.now(), time.monotonic(), None
    try:
        with urlopen(Request(url, data=body, headers={'Content-Type': 'application/json'}), timeout=120) as response:
            result = json.loads(response.read(100_000))
        return result
    finally:
        done = isinstance(result, dict) and result.get('done') is True and result.get('done_reason') != 'length'
        usage = {'tokens_evaluated': result.get('prompt_eval_count'), 'tokens_predicted': result.get('eval_count')} if isinstance(result, dict) else None
        record_ai(started, time.monotonic() - clock, 'success' if done else 'error', usage, model=model)


def optional_local_ai(report):
    model = config('LOCAL_AI_MODEL', default='').strip()
    if not model:
        return report
    context = [{'pilar': s['pillar_id'], 'nota': s['academic_signal']} for s in report['pillars']]
    key = 'android-ai-v1:' + hashlib.sha256(json.dumps([model, report['ticker'], report['fiscal_year'], report['level'],
                                                        report['metrics_version'], context], sort_keys=True).encode()).hexdigest()
    url = config('LOCAL_AI_URL', default='http://127.0.0.1:11434/api/chat')
    schema = {'type': 'object', 'properties': {'explanation': {'type': 'string'}}, 'required': ['explanation'], 'additionalProperties': False}
    try:
        explanations = cache.get(key)
        if explanations is None:
            explanations = {}
            for section in report['pillars']:
                ident = section['pillar_id']
                canonical = (f"El pilar de {LABELS[ident]} examina {DEFINITIONS[ident]}. "
                             'Se interpreta con los indicadores disponibles del ejercicio seleccionado.')
                prompt = (f"Tema: {LABELS[ident]}. Reescribe el texto siguiente en español claro en una o dos oraciones completas. "
                          f"Conserva literalmente la palabra {LABELS[ident]}. No añadas conceptos, notas, resultados ni conclusiones sobre la empresa. "
                          'No uses cifras ni menciones otros pilares. No confundas ausencia de nota con un resultado negativo. '
                          'Devuelve JSON con una sola clave explanation. Texto: ' + canonical)
                body = json.dumps({'model': model, 'stream': False, 'format': schema, 'keep_alive': '30m',
                                   'options': {'temperature': 0, 'num_predict': 180, 'num_ctx': 2048},
                                   'messages': [{'role': 'system', 'content': 'Eres un editor en español. Parafrasea fielmente sin agregar información.'},
                                                {'role': 'user', 'content': prompt}]}).encode()
                result = _observed_call(url, body, model)
                if result.get('done') is not True or result.get('done_reason') == 'length':
                    raise ValueError('Incomplete response')
                value = json.loads(result['message']['content'])['explanation']
                if not isinstance(value, str) or LABELS[ident] not in value.lower() or not value.rstrip().endswith(('.', '!', '?')):
                    raise ValueError('Topic changed')
                if any(other in value.lower() for k, other in LABELS.items() if k != ident):
                    raise ValueError('Mixed pillars')
                explanations[ident] = value
        if set(explanations) != set(LABELS):
            raise ValueError('Missing pillar')
        for value in explanations.values():
            if not isinstance(value, str) or not 40 <= len(value) <= 900 or re.search(r'\d|https?://', value):
                raise ValueError('Unverified number or invalid format')
        cache.set(key, explanations, timeout=1800)
        report['pillars'] = [s | {'explanation': explanations[s['pillar_id']],
                                  'text': explanations[s['pillar_id']] + '\n\nIndicadores verificados: ' + s['text']}
                             for s in report['pillars']]
        report['generation_mode'] = 'ai'
        report['provider'] = 'ollama-local:' + model
        report['generation_notice'] = ('Explicaciones conceptuales generadas con IA local. Los indicadores numéricos se adjuntan desde el servidor. '
                                       'La comprobación automática de estructura y cifras no certifica la interpretación; requiere revisión humana.')
        report['validation']['scope'] = 'estructura, referencias y cifras del bloque de indicadores; no interpretación semántica'
    except BudgetExceeded:
        report['generation_notice'] = 'Se alcanzó el límite de llamadas a la IA de hoy. Se muestra el informe basado en reglas, sin IA.'
    except Exception as exc:  # noqa: BLE001 - any provider failure keeps the rules report
        if exc.__class__.__name__ == 'AllowanceExceeded':
            raise
        logger.warning('IA local no disponible o respuesta rechazada: %s', type(exc).__name__)
        report['generation_notice'] = 'No se obtuvo una respuesta de IA local compatible. Se muestra el informe basado en reglas, sin IA.'
    return report

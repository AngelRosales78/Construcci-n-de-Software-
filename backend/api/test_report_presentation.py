from io import BytesIO
from pypdf import PdfReader
from .reporting import display_number, display_date, generation_date, render_report


def test_pdf_numbers_preserve_zero_missing_precision_and_small_nonzero_values():
    assert display_number(None) == 'No disponible'
    assert display_number(0) == '0,00'
    assert display_number('0.000012') == '0,000012'
    assert display_number('133749000000.0', decimals=None) == '133.749.000.000'
    assert display_number('1234.125', decimals=None) == '1.234,125'


def test_pdf_dates_keep_reporting_day_and_label_generation_in_lima():
    assert display_date('2024-06-30') == '30 jun 2024'
    assert display_date('2026-02-30') == 'Fecha sin informar'
    assert generation_date('2026-12-01T01:22:51+00:00') == '30 nov 2026, 20:22 (hora de Lima)'


def test_missing_pillar_pdf_explains_absence_without_a_unit_or_empty_radar():
    pillars = {'period': {'start': '2025-01-01', 'end': '2025-12-31'}, 'pillars': [
        {'label': 'Crecimiento', 'score': {'status': 'unavailable'}, 'metrics': [
            {'label': 'Crecimiento compuesto', 'unit': 'percent', 'status': 'unavailable',
             'reason': 'insufficient_history', 'explanation': 'Faltan ejercicios consecutivos.', 'components': []}]}]}
    snapshot = {'generated_at': '2026-12-01T01:22:51+00:00', 'companies': [
        {'ticker': 'ABC', 'name': 'Empresa', 'summary': {'per': 0, 'roe': None},
         'pillars': pillars, 'history': []}], 'sources': []}
    content, metadata = render_report(snapshot, {'kind': 'company', 'a': 'ABC', 'fiscal_year': 2025,
        'include_charts': True, 'range': '1Y', 'include_analysis': False})
    text = '\n'.join(page.extract_text() for page in PdfReader(BytesIO(content)).pages)
    assert 'Crecimiento compuesto: No disponible' in text
    assert 'No disponible %' not in text
    assert 'Faltan ejercicios consecutivos.' in text and 'insufficient_history' not in text
    assert 'Radar no disponible: faltan notas válidas' in text
    assert 'hora de Lima' in text and '0,00' in text
    assert metadata['page_count'] == 1

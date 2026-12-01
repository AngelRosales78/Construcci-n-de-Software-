"""PDF vectorial desde un snapshot inmutable; nunca consulta ni genera IA al dibujar."""
from io import BytesIO
from html import escape
import math
from datetime import date, datetime
from decimal import Decimal, InvalidOperation
from zoneinfo import ZoneInfo
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, Flowable, PageBreak
from pypdf import PdfReader

GREEN = colors.HexColor('#158569')
BLUE = colors.HexColor('#2967b3')
LABELS = {'liquidity': 'Liquidez', 'profitability': 'Rentabilidad', 'solvency': 'Solvencia', 'efficiency': 'Eficiencia', 'growth': 'Crecimiento'}


def display_number(value, decimals=2):
    """Format the snapshot only; keep zero and a missing value distinct."""
    try:
        number = Decimal(str(value))
        if not number.is_finite():
            return 'No disponible'
    except (InvalidOperation, ValueError):
        return 'No disponible'
    if decimals is None:
        text = format(number, ',f')
        if '.' in text:
            text = text.rstrip('0').rstrip('.')
    elif number and abs(number) < Decimal(10) ** -decimals:
        text = format(number, '.2g')
    else:
        text = format(number, f',.{decimals}f')
    return text.translate(str.maketrans({',': '.', '.': ','}))


def display_date(value):
    try:
        day = date.fromisoformat(str(value))
    except ValueError:
        return 'Fecha sin informar'
    month = ('ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic')[day.month - 1]
    return f'{day.day} {month} {day.year}'


def generation_date(value):
    try:
        stamp = datetime.fromisoformat(value)
        if stamp.tzinfo is None:
            return 'Fecha de generación sin zona horaria'
        local = stamp.astimezone(ZoneInfo('America/Lima'))
        return f'{display_date(local.date())}, {local:%H:%M} (hora de Lima)'
    except (TypeError, ValueError):
        return 'Fecha de generación sin informar'


class VectorChart(Flowable):
    def __init__(self, series, width=470, height=175, unit='%', radar=False):
        Flowable.__init__(self)
        self.series, self.width, self.height, self.unit, self.radar = series, width, height, unit, radar

    def draw(self):
        c = self.canv
        c.setFont('Helvetica', 8)
        if not self.series or not any(points for _, points in self.series):
            c.drawString(12, self.height / 2, 'Sin datos suficientes para este gráfico.')
            return
        palette = [GREEN, BLUE]
        if self.radar:
            cx, cy, radius = self.width / 2, self.height / 2 + 14, min(self.height / 2 - 42, 80)
            xy = lambda i, value: (cx + radius * value / 100 * math.sin(i * 2 * math.pi / 5), cy + radius * value / 100 * math.cos(i * 2 * math.pi / 5))
            c.setStrokeColor(colors.lightgrey)
            for tick in (25, 50, 75, 100):
                path = c.beginPath()
                for i in range(6):
                    point = xy(i % 5, tick)
                    path.moveTo(*point) if i == 0 else path.lineTo(*point)
                c.drawPath(path)
            for i, label in enumerate(LABELS.values()):
                x, y = xy(i, 122)
                c.setFillColor(colors.black)
                c.drawCentredString(x, y, label)
            for index, (label, values) in enumerate(self.series):
                if len(values) != 5 or any(v is None for v in values):
                    c.drawString(8, 8 + index * 12, label + ': radar no disponible; faltan notas.')
                    continue
                c.setStrokeColor(palette[index % 2]); c.setDash([] if index == 0 else [5, 3])
                path = c.beginPath()
                for i in range(6):
                    point = xy(i % 5, float(values[i % 5]))
                    path.moveTo(*point) if i == 0 else path.lineTo(*point)
                c.drawPath(path)
            c.setDash([])
            return
        values = [float(v) for _, points in self.series for _, v in points]
        if not values:
            return
        low, high = min(values), max(values)
        span = high - low or max(1, abs(high) * .05)
        dates = sorted({d for _, points in self.series for d, _ in points})
        positions = {d: date.fromisoformat(d).toordinal() - date.fromisoformat(dates[0]).toordinal() for d in dates}
        left, bottom = 52, 28
        width, height = self.width - 70, self.height - 60
        c.setStrokeColor(colors.lightgrey); c.line(left, bottom, left + width, bottom)
        for tick in range(5):
            value = low + span * tick / 4
            y = bottom + height * tick / 4
            c.line(left, y, left + width, y); c.setFillColor(colors.black)
            c.drawRightString(left - 5, y - 3, f'{display_number(value)} {self.unit}')
        for index, (label, points) in enumerate(self.series):
            c.setStrokeColor(palette[index % 2]); c.setFillColor(palette[index % 2]); c.setDash([] if index == 0 else [5, 3])
            c.setLineWidth(1.2); path = c.beginPath()
            for i, (d, value) in enumerate(points):
                x = left + positions[d] / max(1, positions[dates[-1]]) * width
                y = bottom + (float(value) - low) / span * height
                path.moveTo(x, y) if i == 0 else path.lineTo(x, y)
            c.drawPath(path); c.drawString(left + index * 220, self.height - 12, label)
        c.setDash([]); c.setFillColor(colors.black)
        c.drawString(left, 12, display_date(dates[0])); c.drawRightString(left + width, 12, display_date(dates[-1]))


def render_report(snapshot, request):
    output = BytesIO()
    comparison = request['kind'] == 'comparison'
    page_size = landscape(A4) if comparison else A4
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name='Small', fontSize=8, leading=11, spaceAfter=5))
    styles['BodyText'].fontSize = 9; styles['BodyText'].leading = 12
    styles['Heading2'].keepWithNext = True
    def p(text, style='BodyText'):
        return Paragraph(escape(str(text if text is not None else 'No disponible')), styles[style])
    def table(rows, widths):
        t = Table([[p(cell, 'Small') for cell in row] for row in rows], colWidths=widths, repeatRows=1, hAlign='LEFT')
        t.setStyle(TableStyle([('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#e9f4ee')),
                               ('VALIGN', (0, 0), (-1, -1), 'TOP'), ('LINEBELOW', (0, 0), (-1, 0), .6, GREEN),
                               ('BOTTOMPADDING', (0, 0), (-1, -1), 5)]))
        return t
    companies = snapshot['companies']
    width = page_size[0] - 72
    story = [p('FINDSCORE - Informe histórico', 'Title'), Spacer(1, 8)]
    story += [p(' / '.join(f"{row['ticker']} - {row['name']}" for row in companies), 'Heading2'),
              p(f"Ejercicio solicitado: {request['fiscal_year']} | Generado: {generation_date(snapshot['generated_at'])}"),
              p('Datos históricos importados. Notas académicas; no constituyen una recomendación de inversión.', 'Small')]
    for row in companies:
        period = row['pillars']['period']
        if row['pillars'].get('period_basis') == 'provider_normalized':
            story.append(p(f"{row['ticker']}: referencia anual del proveedor {display_date(period.get('end'))}; {row['pillars'].get('currency', 'USD')}"))
            story.append(p(row['pillars']['period_note'], 'Small'))
        else:
            story.append(p(f"{row['ticker']}: {display_date(period.get('start'))} a {display_date(period.get('end'))}; {row['pillars'].get('currency', 'USD')}"))
    if comparison:
        pair = snapshot['comparison']
        rows = [['Pilar', companies[0]['ticker'], companies[1]['ticker'], 'Resultado de la comparación']]
        for item in pair['comparisons']:
            scores = [next(pillar for pillar in c['pillars']['pillars'] if pillar['id'] == item['id'])['score'] for c in companies]
            label = item['reason'] if item['status'] != 'available' else ('Empate' if item['result'] == 'tie' else f"Mayor nota: {companies[0 if item['result'] == 'a' else 1]['ticker']}; A - B: {item['delta']} puntos")
            rows.append([LABELS[item['id']], *[s.get('display_value') or 'No disponible' for s in scores], label])
        story += [Spacer(1, 10), table(rows, [120, 85, 85, width - 290])]
    else:
        row = companies[0]
        summary = row['summary']
        story += [p('Ficha técnica', 'Heading2'), table([['Indicador', 'Valor de referencia'],
            *[[label, display_number(summary.get(key))] for key, label in [('per', 'PER'), ('roe', 'ROE (%)'), ('market_cap', 'Capitalización (USD)'),
               ('beta', 'Beta'), ('dividend_yield', 'Dividendo (%)')]],
            ['Altman-Z', display_number((summary.get('altman_z') or {}).get('score'))],
            ['Perfil Altman-Z', (summary.get('profile') or {}).get('label')],
            ['Sector', summary.get('sector_display')], ['Referencia del resumen', display_date(summary.get('as_of'))]], [180, width - 180])]
        quote = summary.get('quote')
        for key, availability in summary.get('indicator_availability', {}).items():
            if availability['status'] == 'unavailable':
                story.append(p(f"{key}: {availability['label']}. {availability['explanation']}", 'Small'))
        altman_availability = (summary.get('altman_z') or {}).get('availability', {})
        if altman_availability.get('status') == 'unavailable':
            story.append(p('Altman-Z: ' + altman_availability['explanation'], 'Small'))
        altman_reference = (summary.get('altman_z') or {}).get('reference')
        if altman_reference:
            story.append(p(f"Altman-Z: período contable {altman_reference['period_start']} a {altman_reference['period_end']}; precio sin ajustar de {altman_reference['price_date']}: {altman_reference['unadjusted_close']} USD. Acciones al cierre: {altman_reference['shares_outstanding']}.", 'Small'))
            story.append(p(altman_reference['method'] + ' Fuente: ' + altman_reference['report_url'], 'Small'))
        if quote:
            story.append(p(f"Último cierre ajustado importado: {display_number(quote['adjusted_close'])} {quote['currency']} - {display_date(quote['date'])}", 'Small'))
        story.append(p('Fuente del resumen: ' + str(summary.get('source') or 'Sin fuente disponible'), 'Small'))
        for name, evidence in summary.get('field_sources', {}).items():
            story.append(p(f"{name}: referencia {evidence['as_of']}. {evidence['method']} Fuente: {evidence['source']}", 'Small'))
        for pillar in row['pillars']['pillars']:
            story.append(p(pillar['label'] + ' - Nota: ' + (pillar['score'].get('display_value') or 'No disponible'), 'Heading2'))
            for metric in pillar['metrics']:
                unit = {'percent': '%', 'times': 'veces', 'days': 'días'}.get(metric.get('unit'), metric.get('unit', ''))
                available = metric.get('status') == 'available'
                value = metric.get('display_value') if available else ('No aplica' if metric.get('status') == 'not_applicable' else 'No disponible')
                story.append(p(f"{metric['label']}: {value}{' ' + unit if available and unit else ''}"))
                formula = metric.get('formula_display') or metric.get('formula')
                if formula:
                    story.append(p(formula, 'Small'))
                if not available:
                    story.append(p(metric.get('explanation') or 'No hay componentes suficientes para calcular este indicador.', 'Small'))
                for component in metric.get('components', []):
                    component_period = component['period']
                    period_text = (f"referencia anual del proveedor {display_date(component_period['end'])}" if component['source'].get('period_basis') == 'provider_normalized'
                                   else f"{display_date(component_period['start'])} a {display_date(component_period['end'])}")
                    story.append(p(f"{component['label']}: {display_number(component['value'], decimals=None)} {component.get('unit', '')}; {period_text}", 'Small'))
    if request['include_charts']:
        if comparison:
            story.append(PageBreak())
        range_label = {'1M': '1 mes', '6M': '6 meses', '1Y': '1 año', '5Y': '5 años'}[request['range']]
        story.append(p(('Gráficos comparativos - ' if comparison else 'Historial de precios - ') + range_label, 'Heading2'))
        if comparison:
            hist = snapshot['history']
            series = [(c['ticker'], [(v['date'], v[side]) for v in hist['points']]) for c, side in zip(companies, ('a', 'b'))]
            scores = [(row['ticker'], [p['score'].get('value') if p['score']['status'] == 'available' else None for p in row['pillars']['pillars']]) for row in companies]
            story.append(Table([[VectorChart(series, width=width * .60, height=165),
                                 VectorChart(scores, width=width * .38, height=165, radar=True)]],
                               colWidths=[width * .61, width * .39]))
            if hist['status'] != 'available': story.append(p(hist['reason'], 'Small'))
        else:
            history = companies[0]['history']
            story.append(VectorChart([(companies[0]['ticker'], [(v['date'], v['price']) for v in history])], width=width, unit='USD'))
        has_radar = comparison
        if not comparison:
            scores = [(row['ticker'], [p['score'].get('value') if p['score']['status'] == 'available' else None for p in row['pillars']['pillars']]) for row in companies]
            has_radar = any(len(values) == 5 and all(value is not None for value in values) for _, values in scores)
            if has_radar:
                story.append(VectorChart(scores, width=width, height=200, radar=True))
            else:
                story.append(p('Radar no disponible: faltan notas válidas para los cinco pilares. Las cifras disponibles se conservan en el detalle.', 'Small'))
        if has_radar:
            story.append(p('Radar de 0 a 100. Una línea continua y otra discontinua distinguen las empresas; no se sustituyen notas ausentes por cero.', 'Small'))
    if request['include_analysis']:
        analysis = snapshot['analysis']
        story.append(p('Análisis - ' + {'ai': 'IA local', 'mixed': 'Origen mixto', 'rules': 'Reglas'}[analysis['origin']], 'Heading2'))
        story.append(p('Versión: ' + analysis['version'], 'Small'))
        for paragraph in analysis['paragraphs']:
            story.append(p(paragraph))
    story.append(p('Fuentes y metodología', 'Heading2'))
    story.append(p('annual-ratios-v2 / academic-pillar-scores-v1. Cinco pilares con pesos de 20 %. Altman-Z es un indicador diferente.', 'Small'))
    for url in snapshot['sources']:
        story.append(Paragraph(f'<link href="{escape(url, quote=True)}" color="#158569">{escape(url)}</link>', styles['Small']))
    def footer(canvas, document):
        canvas.saveState(); canvas.setFont('Helvetica', 8)
        canvas.drawString(36, 19, 'FINDSCORE | Datos históricos y cobertura declarada')
        canvas.drawRightString(page_size[0] - 36, 19, f'Página {document.page}')
        canvas.restoreState()
    doc = SimpleDocTemplate(output, pagesize=page_size, rightMargin=36, leftMargin=36, topMargin=30, bottomMargin=35,
                            title='Informe financiero ' + request['a'], author='FINDSCORE', pageCompression=1)
    doc.build(story, onFirstPage=footer, onLaterPages=footer)
    content = output.getvalue()
    pages = len(PdfReader(BytesIO(content)).pages)
    if comparison and pages > 2:
        raise ValueError('El contenido supera dos páginas. Quite opciones o reduzca el análisis antes de exportar.')
    return content, {'page_count': pages, 'orientation': 'landscape' if comparison else 'portrait'}

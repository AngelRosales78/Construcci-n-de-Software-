import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useRemoteResource } from '../../viewmodels/useRemoteResource'
import { useReportViewModel } from '../../viewmodels/useReportViewModel'
import Icon from '../shared/Icon'
import './report-panel.css'

const ranges = {'1M':'1 mes','6M':'6 meses','1Y':'1 año','5Y':'5 años'}

export default function ReportPanel({ a, b, year }) {
  const [params] = useSearchParams()
  const [open, setOpen] = useState(false)
  const [level, setLevel] = useState('simple')
  const [charts, setCharts] = useState(true)
  const [includeAnalysis, setIncludeAnalysis] = useState(false)
  const [requestedPath, setRequestedPath] = useState(null)
  const chosenYear = params.get('fiscal_year')
  const period = useRemoteResource(`/companies/${encodeURIComponent(a)}/pillars/${chosenYear ? '?fiscal_year=' + encodeURIComponent(chosenYear) : ''}`, open && !year)
  const fiscalYear = year || period.data?.fiscal_year
  const range = params.get('range') || (b ? '1Y' : '1M')
  const query = new URLSearchParams({ fiscal_year: fiscalYear || '', level })
  const analysisPath = b ? `/compare/conclusion/?${new URLSearchParams({ a, b, fiscal_year: fiscalYear || '', level })}`
    : `/companies/${encodeURIComponent(a)}/analysis/?${query}`
  const analysis = useRemoteResource(analysisPath, open && requestedPath === analysisPath && Boolean(fiscalYear))
  const data = analysis.data
  const matches = data && data.fiscal_year === Number(fiscalYear) && data.level === level &&
    (b ? data.a === a && data.b === b : data.ticker === a && data.validated)
  const origin = matches ? (data.generation_mode || 'ai') : null
  const version = matches ? b ? `${data.data_version}/${data.generated_at}` : `${data.metrics_version}/${data.period.end}/${data.generated_at}` : null
  const paragraphs = matches ? b ? data.paragraphs : [data.analysis.summary.text] : []
  const reports = useReportViewModel({ a, b, fiscal_year: fiscalYear || 0 })
  const options = { range, include_charts: charts, include_analysis: includeAnalysis,
    analysis_level: level, analysis_origin: includeAnalysis ? origin : null, analysis_version: includeAnalysis ? version : null }
  const pending = ['queued', 'running'].includes(reports.job?.status)
  return <details className="sprint3-panel report-panel" onToggle={e => {setOpen(e.currentTarget.open); if (!e.currentTarget.open) setRequestedPath(null)}}>
    <summary>{b ? 'Conclusión comparativa y reporte PDF' : 'Exportar reporte PDF de esta empresa'}</summary>
    {open && <div className="report-panel-body">
      <div className="report-context"><Icon name="document"/><p><strong>{a}{b ? ` y ${b}` : ''}</strong><span>{fiscalYear ? `Ejercicio ${fiscalYear}` : 'Sin ejercicio disponible'} · Precios: {ranges[range] || range}</span></p></div>
      {!year && period.error && <p role="alert">{period.error}</p>}
      <fieldset className="report-options"><legend>Qué incluir</legend>
        <label><input type="checkbox" checked={charts} onChange={e => setCharts(e.target.checked)} /><span>Gráficos de precios<small>Del rango de {ranges[range] || range} seleccionado en la página.</small></span></label>
        <label><input type="checkbox" checked={includeAnalysis} onChange={e => {setIncludeAnalysis(e.target.checked); if (!e.target.checked) setRequestedPath(null)}} /><span>{b ? 'Añadir una conclusión comparativa' : 'Añadir una explicación'}<small>Opcional. Las cifras y fuentes ya están incluidas.</small></span></label>
      </fieldset>
      {includeAnalysis && <div className="report-analysis-options">
        <label>Estilo de explicación<select value={level} onChange={e => setLevel(e.target.value)}><option value="simple">Sencillo</option><option value="technical">Técnico</option></select></label>
        <button type="button" className="report-secondary" disabled={!fiscalYear || analysis.loading} onClick={() => { setRequestedPath(analysisPath); analysis.reload() }}>{analysis.loading ? 'Preparando explicación…' : matches ? 'Actualizar explicación' : 'Preparar explicación'}</button>
        {!matches && <p>Prepara la explicación antes de incluirla. También puedes desmarcar esta opción y generar el PDF sin ella.</p>}
        {analysis.error && <p role="alert">{analysis.error}</p>}
        {data?.status === 'unavailable' && <p role="status">No hay datos suficientes para preparar la explicación.</p>}
      </div>}
      <p className="report-help">El informe conserva las cifras, sus fechas y fuentes. Puedes descargarlo sin consultar a la IA.</p>
      <div className="report-actions"><button type="button" className={reports.job?.status === 'ready' ? 'report-secondary' : 'report-primary'} disabled={!fiscalYear || reports.busy || (includeAnalysis && !matches) || pending} onClick={() => reports.submit(options)}><Icon name="document"/>{pending ? 'Generando PDF…' : reports.job?.status === 'ready' ? 'Generar otro PDF' : 'Generar PDF'}</button>
        {reports.record?.request && !reports.record.id && <button type="button" className="report-secondary" disabled={reports.busy} onClick={() => reports.submit(options, true)}>Reintentar misma solicitud</button>}</div>
      {reports.error && <p className="report-error" role="alert">{reports.error}</p>}
      {reports.message && <p className="report-message" role="status">{reports.message}</p>}
      {reports.job && <section className={`report-job report-job-${reports.job.status}`} aria-label="Estado del reporte">
        <p className="report-job-heading" role="status"><Icon name={reports.job.status === 'ready' ? 'check' : 'document'}/>{({ queued: 'En cola', running: 'Generando tu informe', ready: 'Tu PDF está listo', error: 'No se pudo generar', cancelled: 'Generación cancelada' })[reports.job.status]}</p>
        {pending && <progress aria-label="Progreso del PDF" value={reports.job.progress || 0} max="100"/>}
        <p>Informe: {reports.job.request.a}{reports.job.request.b ? ` y ${reports.job.request.b}` : ''} · Ejercicio {reports.job.request.fiscal_year} · {ranges[reports.job.request.range] || reports.job.request.range}{reports.job.request.include_charts ? ' · Con gráficos' : ' · Sin gráficos'}</p>
        {reports.job.message && <p>{reports.job.message}</p>}
        {pending && <button type="button" className="report-secondary" disabled={reports.busy} onClick={reports.cancel}>Cancelar generación</button>}
        {reports.job.status === 'ready' && <><p>{reports.job.page_count} {reports.job.page_count === 1 ? 'página' : 'páginas'} · {(reports.job.size_bytes / 1024).toLocaleString('es-ES',{maximumFractionDigits:1})} KB</p>
          <button type="button" className="report-primary" disabled={reports.busy} onClick={reports.download}><Icon name="document"/>Descargar PDF</button>
          <details className="report-file-details"><summary>Detalles del archivo</summary><p>Integridad verificada antes de descargar. Generación: {reports.job.generation_ms} ms{reports.job.cache_hit ? ' · Archivo recuperado de caché.' : ''}</p></details></>}
      </section>}
      {includeAnalysis && matches && <section className="report-analysis-preview" aria-label="Análisis exportable">
        <h3>Explicación preparada</h3>
        <p>Origen: {origin === 'ai' ? 'IA local con texto validado' : origin === 'mixed' ? 'Mixto: IA y reglas' : 'Reglas, sin generación de IA'}</p>
        <p className="pillar-muted">Generado: {new Date(data.generated_at).toLocaleString('es-PE')} · {level === 'simple' ? 'Sencillo' : 'Técnico'}</p>
        {paragraphs.map((text, i) => <p key={i}>{text}</p>)}
        {b && <><h3>Fortalezas relativas de {a}</h3>{!data.strengths_a.length && <p>Sin ventaja relativa en los pilares comparables.</p>}<ul>{data.strengths_a.map((text, i) => <li key={i}>{text}</li>)}</ul>
          <h3>Fortalezas relativas de {b}</h3>{!data.strengths_b.length && <p>Sin ventaja relativa en los pilares comparables.</p>}<ul>{data.strengths_b.map((text, i) => <li key={i}>{text}</li>)}</ul></>}
        <details><summary>Fuentes del análisis</summary><ul>{data.sources.map((source, i) => {
          const url = typeof source === 'string' ? source : source.url
          return /^https?:\/\//.test(url) ? <li key={i}><a href={url} target="_blank" rel="noreferrer">{typeof source === 'string' ? source : source.label || url}</a></li> : null
        })}</ul></details>
      </section>}
    </div>}
  </details>
}

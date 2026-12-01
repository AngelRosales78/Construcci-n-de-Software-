import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Highcharts from 'highcharts/highstock'
import HighchartsReact from 'highcharts-react-official'
import { useRemoteResource } from '../../viewmodels/useRemoteResource'
import { formatFinancialDate, formatFinancialNumber } from '../../utils/financialPresentation'

export default function ComparisonHistory({ a, b, year }) {
  const [params, setParams] = useSearchParams()
  const range = params.get('range') || '1Y'
  const [requested, setRequested] = useState(false)
  const [cursor, setCursor] = useState(0)
  const resource = useRemoteResource(`/compare/history/?${new URLSearchParams({ a, b, fiscal_year: year, range })}`, requested)
  const data = resource.data?.a === a && resource.data?.b === b ? resource.data : null
  const options = useMemo(() => ({ chart: { height: 320, backgroundColor: 'transparent', animation: false, style:{fontFamily:'var(--body-font)'} },
    title: { text: 'Cambio desde la fecha inicial (%)', style:{color:'#203d32',fontSize:'15px'} },
    xAxis: { type: 'datetime', labels:{style:{color:'#56685d'}}, lineColor:'#cfd3c6', tickColor:'#cfd3c6' },
    yAxis: { title: { text: 'Rendimiento (%)', style:{color:'#56685d'} }, labels:{style:{color:'#56685d'}}, gridLineColor:'#cfd3c6' },
    legend: { itemStyle:{color:'#203d32'}, itemHoverStyle:{color:'#97442f'}, itemHiddenStyle:{color:'#617065'} },
    tooltip: { shared: true, valueSuffix: ' %', valueDecimals: 2, backgroundColor:'#203d32', borderColor:'#91a28b', style:{color:'#fffef9'} },
    series: [['a', a], ['b', b]].map(([side, name], i) => ({ name, color:i ? '#97442f' : '#203d32', dashStyle: i ? 'ShortDash' : 'Solid',
      data: (data?.points || []).map(p => [Date.parse(p.date + 'T00:00:00Z'), p[side]]), animation: false })),
    credits: { enabled: false }, accessibility: { enabled: false },
  }), [data, a, b])
  const point = data?.points?.[Math.min(cursor, data.points.length - 1)]
  return <section className="sprint3-panel" aria-label="Rendimiento comparativo">
    <h2>Rendimiento histórico</h2>
    <p>Fechas comunes, sin rellenar huecos. Ambas series comienzan en 0 %.</p>
    <label>Rango del comparador<select value={range} onChange={e => setParams(previous => {
      const next = new URLSearchParams(previous); next.set('range', e.target.value); return next
    })}>{Object.entries({'1M':'1 mes','6M':'6 meses','1Y':'1 año','5Y':'5 años'}).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
    <button onClick={() => { setRequested(true); resource.reload() }}>Consultar rendimiento</button>
    {resource.loading && <p role="status">Consultando precios…</p>}
    {resource.error && <p role="alert">{resource.error}</p>}
    {data?.status === 'unavailable' && <p role="status">{data.reason}</p>}
    {data?.status === 'available' && <>
      <p>Fecha inicial: <time dateTime={data.base_date}>{formatFinancialDate(data.base_date)}</time> · {data.points.length} fechas comunes · {data.is_demo ? 'Serie de prueba' : 'Precios históricos importados'}</p>
      <div className="chart-presentation" key={`${a}:${b}:${range}:${data.base_date}`}><HighchartsReact highcharts={Highcharts} options={options} /></div>
      <label>Consultar fecha del histórico<input aria-label="Consultar fecha del histórico" aria-valuetext={point ? `${formatFinancialDate(point.date)}: ${a} ${formatFinancialNumber(point.a)} %; ${b} ${formatFinancialNumber(point.b)} %` : undefined} type="range" min="0" max={data.points.length - 1} value={Math.min(cursor, data.points.length - 1)} onChange={e => setCursor(Number(e.target.value))} /></label>
      {point && <p aria-live="polite"><time dateTime={point.date}>{formatFinancialDate(point.date)}</time>: {a} {formatFinancialNumber(point.a)} % · {b} {formatFinancialNumber(point.b)} %</p>}
      <div className="assistant-sources" aria-label="Fuentes de precios comparados">{data.sources.filter(url=>/^https?:\/\//.test(url)).map((url,index)=><a key={url} href={url} target="_blank" rel="noreferrer">{[a,b].find(ticker=>url.includes(`/chart/${encodeURIComponent(ticker)}?`)) || `Fuente ${index+1}`} · Datos de precios</a>)}</div>
      <p>El rendimiento pasado no garantiza resultados futuros.</p>
    </>}
  </section>
}

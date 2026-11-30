import { Link } from 'react-router-dom'
import { useRemoteResource } from '../viewmodels/useRemoteResource'
import CompanyMark from './shared/CompanyMark'
import Icon from './shared/Icon'

function visitLabel(value) {
  const date=new Date(value),now=new Date()
  if(!value || Number.isNaN(date.getTime()))return 'Fecha no disponible'
  const day=number=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).format(number)
  const days=Math.round((Date.parse(day(now))-Date.parse(day(date)))/86400000)
  if(days===0)return 'Hoy'
  if(days===1)return 'Ayer'
  return date.toLocaleDateString('es-PE',{day:'numeric',month:'short',year:'numeric',timeZone:'America/Lima'})
}

export default function RecentCompanies() {
  const resource = useRemoteResource('/companies/recent/')
  const rows = resource.data?.schema_version === 'recent-companies-v1' ? resource.data.results : []
  return <section className="sprint3-panel recent-companies" aria-label="Empresas recientes">
    <div className="recent-heading"><div><p className="section-eyebrow">RETOMA TU LECTURA</p><h2>Vistos recientemente</h2></div><p>Vuelve a las empresas que ya exploraste.</p></div>
    {resource.loading && <p role="status">Consultando visitas…</p>}
    {resource.error && <p role="alert">{resource.error} <button onClick={resource.reload}>Reintentar recientes</button></p>}
    {!resource.loading && !resource.error && !rows.length && <p>Aún no consultaste una ficha.</p>}
    <ol>{rows.map(row => <li key={row.ticker}><Link to={`/company/${encodeURIComponent(row.ticker)}`}><CompanyMark company={row}/><span className="recent-company-copy"><strong>{row.name}</strong><span>{row.ticker} <span aria-hidden="true">·</span> <time dateTime={row.visited_at} title={new Date(row.visited_at).toLocaleString('es-PE',{timeZone:'America/Lima'})}>{visitLabel(row.visited_at)}</time></span></span><Icon name="arrow" size={18}/></Link></li>)}</ol>
  </section>
}

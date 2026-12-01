import { Link } from 'react-router-dom'
import { readingCompanies, readingCompanyUrl } from '../../data/readingCompanies'
import CompanyMark from '../shared/CompanyMark'
import './reading-companies.css'

export default function ReadingCompanies({ sector = '' }) {
  const companies = readingCompanies.filter(company => !sector || company.sector === sector).slice(0, 3)
  if (!companies.length) return null
  return <section className="reading-companies" aria-labelledby="reading-companies-title">
    <div className="reading-companies-heading"><h2 id="reading-companies-title">Fichas para empezar</h2><p>Explora balances con cinco pilares calculables, Altman-Z e historial de precios. Cada dato conserva su fecha y fuente.</p></div>
    <div className="reading-companies-grid">{companies.map(company => <Link key={company.ticker} className="reading-company" to={readingCompanyUrl(company)}>
      <CompanyMark company={company}/><span className="reading-company-name"><strong>{company.name}</strong><span>{company.ticker} · Balance {company.year}</span></span>
      <span className="reading-company-action">Ver ficha <span aria-hidden="true">↗</span></span>
    </Link>)}</div>
  </section>
}

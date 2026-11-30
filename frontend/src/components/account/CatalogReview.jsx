import './catalog-review.css'

export const reviewTypes=[['all','Todas en esta página'],['description','Reseña pendiente'],['summary','Resumen incompleto'],['annual','Balances pendientes'],['prices','Precios sin referencia'],['failed','Actualización fallida']]

export function catalogIssues(company) {
 const coverage=company.coverage || {},issues=[]
 if(typeof company.description==='string'&&!company.description.trim())issues.push('description')
 if(Number.isFinite(coverage.summary_fields)&&Number.isFinite(coverage.summary_total)&&coverage.summary_total>0&&coverage.summary_fields<coverage.summary_total)issues.push('summary')
 if(Array.isArray(coverage.fiscal_years)&&!coverage.fiscal_years.length)issues.push('annual')
 if(Object.hasOwn(coverage,'price_as_of')&&!coverage.price_as_of)issues.push('prices')
 if(company.last_update?.status==='failed')issues.push('failed')
 return issues
}

export default function CatalogReview({companies,selected,onSelect}) {
 const pending=companies.filter(company=>catalogIssues(company).length).length
 return <section className="catalog-review" aria-label="Revisión de esta página">
  <div className="catalog-review-heading"><div><p className="section-eyebrow">QUÉ REVISAR A CONTINUACIÓN</p><h2>El catálogo, con contexto.</h2></div><p><strong>{pending} de {companies.length}</strong> empresas de esta página tienen información por revisar.</p></div>
  <p className="catalog-review-help">Estos filtros revisan las filas cargadas en esta página. No son totales de todo el catálogo ni implican que los datos sean incorrectos.</p>
  <div className="catalog-review-filters">{reviewTypes.map(([key,label])=>{const count=key==='all' ? companies.length : companies.filter(company=>catalogIssues(company).includes(key)).length;return <button key={key} type="button" data-review={key} aria-pressed={selected===key} disabled={key!=='all'&&!count} onClick={()=>onSelect(key)}><span>{label}</span><strong>{count}</strong></button>})}</div>
 </section>
}

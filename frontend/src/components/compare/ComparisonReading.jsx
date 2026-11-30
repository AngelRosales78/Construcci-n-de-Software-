import ScoreComparison from './ScoreComparison'
import './comparison-reading.css'

const areas={
 liquidity:['Liquidez','Capacidad de cubrir pagos de corto plazo.'],
 profitability:['Rentabilidad','Beneficios que genera con sus recursos.'],
 solvency:['Solvencia','Relación entre deuda y recursos propios.'],
 efficiency:['Eficiencia','Cómo utiliza los recursos del negocio.'],
 growth:['Crecimiento','Cómo evolucionan sus cifras entre ejercicios.'],
}

export function comparisonReading(row,a,b) {
 if(row.status!=='available')return 'No comparable con estos datos'
 if(row.result==='tie')return 'Misma puntuación'
 if(!['a','b'].includes(row.result))return 'Sin diferencia confirmada'
 const value=row.delta
 const valid=(typeof value==='number'||(typeof value==='string'&&value.trim()!==''))&&Number.isFinite(Number(value))
 const difference=valid&&Math.abs(Number(value))>0 ? ` · ${Math.abs(Number(value)).toLocaleString('es-PE',{maximumFractionDigits:2,minimumFractionDigits:2})} puntos de diferencia` : ''
 return `${row.result==='a' ? a : b}: mayor puntuación${difference}`
}

export default function ComparisonReading({data}) {
 const rows=data.comparisons || [],available=rows.filter(row=>row.status==='available').length
 const reasons=[...new Set(rows.filter(row=>row.status!=='available'&&row.reason).map(row=>row.reason))]
 return <section className="comparison-reading" aria-labelledby="comparison-reading-title">
  <div className="comparison-reading-heading"><p className="section-eyebrow">CÓMO LEER ESTA SELECCIÓN</p><h3 id="comparison-reading-title">{available ? 'Las diferencias, por área' : 'No podemos comparar estas notas'}</h3><p>{available ? `Puedes contrastar ${available} de ${rows.length} áreas con los datos compatibles de este ejercicio.` : 'Puedes consultar cada empresa por separado. Las fechas o los datos de esta selección no permiten contrastar sus notas.'}</p></div>
  <p className="comparison-reading-rule">Una puntuación más alta describe el resultado del modelo en esa área; no es una recomendación de compra.</p>
  <ol>{rows.map(row=><li key={row.id} className={`comparison-reading-item ${row.status==='available' ? 'is-comparable' : 'is-incompatible'}`}>
    <div><h4>{areas[row.id]?.[0] || row.id}</h4><p>{areas[row.id]?.[1]}</p></div>
    <div><span className="comparison-reading-state">{row.status==='available' ? 'Datos compatibles' : 'Sin comparación compatible'}</span>{row.status==='available'&&<><div className="comparison-reading-values">{['a','b'].map(side=><div key={side}><small>{data[side].ticker}</small><ScoreComparison score={data[side].pillars.find(pillar=>pillar.id===row.id)?.score} side={side} comparable/></div>)}</div><strong>{comparisonReading(row,data.a.ticker,data.b.ticker)}</strong></>}</div>
  </li>)}</ol>
  {!!reasons.length && <div className="comparison-reading-reasons"><h4>Qué impide comparar</h4><ul>{reasons.map(reason=><li key={reason}>{reason}</li>)}</ul><p>Elegir otro ejercicio puede cambiar la disponibilidad; no garantiza que las fechas sean compatibles.</p></div>}
 </section>
}

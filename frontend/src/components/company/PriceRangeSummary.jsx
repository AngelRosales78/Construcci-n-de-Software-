import {formatFinancialNumber,hasIndicatorValue,formatFinancialDate} from '../../utils/financialPresentation'
import './price-reading.css'

export function priceRangeChange(history,currencies) {
 const first=history?.[0],last=history?.at(-1)
 if(!first||!last||first.date===last.date||currencies?.length!==1||!hasIndicatorValue(first.price)||!hasIndicatorValue(last.price)||Number(first.price)<=0)return null
 const change=(Number(last.price)-Number(first.price))/Number(first.price)*100
 return Number.isFinite(change) ? change : null
}

export default function PriceRangeSummary({history,currencies=[]}) {
 const first=history[0],last=history.at(-1),change=priceRangeChange(history,currencies),currency=currencies.length===1 ? currencies[0] : 'Moneda sin verificar'
 if(!first||!last)return null
 return <section className="price-range-summary" aria-label="Resumen del rango consultado">
  <p>Resumen del rango consultado</p><dl>
   <div><dt>Primer cierre</dt><dd>{formatFinancialNumber(first.price)} <span>{currency}</span><time dateTime={first.date} title={first.date}>{formatFinancialDate(first.date)}</time></dd></div>
   <div><dt>Último cierre</dt><dd>{formatFinancialNumber(last.price)} <span>{currency}</span><time dateTime={last.date} title={last.date}>{formatFinancialDate(last.date)}</time></dd></div>
   <div><dt>Variación entre esas fechas</dt><dd>{change===null ? 'No calculable' : `${change>0 ? '+' : ''}${formatFinancialNumber(change)} %`}<small>{change===null ? 'Requiere dos fechas y precios compatibles, con un valor inicial mayor que cero.' : 'Cambio del cierre ajustado; no es una proyección.'}</small></dd></div>
  </dl><small>El zoom solo acerca el gráfico. Este resumen conserva todo el rango consultado.</small>
 </section>
}

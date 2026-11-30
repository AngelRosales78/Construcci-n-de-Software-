import { Link } from 'react-router-dom'
import { useComparisonViewModel } from '../../viewmodels/useComparisonViewModel'
import WorkspaceLayout from '../layout/WorkspaceLayout'
import CompanyPicker from './CompanyPicker'
import ComparisonHistory from './ComparisonHistory'
import ReportPanel from '../reports/ReportPanel'
import CompanyMark from '../shared/CompanyMark'
import ScoreComparison from './ScoreComparison'
import FinancialAssistant from '../company/FinancialAssistant'
import AskAI from '../shared/AskAI'
import PageHeading from '../shared/PageHeading'
import ComparisonReading,{comparisonReading} from './ComparisonReading'

const labels = { liquidity: 'Liquidez', profitability: 'Rentabilidad', solvency: 'Solvencia', efficiency: 'Eficiencia', growth: 'Crecimiento' }

export default function ComparisonPage() {
  const vm = useComparisonViewModel()
  return <WorkspaceLayout><div className="comparison-page">
    <PageHeading eyebrow="DOS PERSPECTIVAS, UNA LECTURA" title="Compara dos empresas" icon="simulation" description="Selecciona dos empresas distintas. Las fechas y los datos disponibles determinan qué se puede comparar."/>
    <ol className="comparison-journey" aria-label="Cómo usar el comparador"><li><span>1</span>Elige dos empresas</li><li><span>2</span>Indica el año del balance</li><li><span>3</span>Revisa qué se puede comparar</li></ol>
    {vm.accessLoading && <p role="status">Verificando acceso…</p>}
    {vm.accessError && <div role="alert"><p>{vm.accessError}</p><button onClick={vm.refreshAccess}>Reintentar acceso</button></div>}
    {!vm.accessLoading && !vm.accessError && !vm.pro && <section className="comparison-access"><h2>Vista previa · Plan Free</h2>
      <p>Puedes preparar la selección. Consultar las dos empresas juntas requiere un plan Pro activo.</p>
      <Link to="/profile/subscription">Conocer Pro</Link><button onClick={vm.refreshAccess}>Verificar mi plan</button></section>}
    {!vm.pro && <details className="sprint3-panel"><summary>Ver plan Pro</summary><p>Free permite consultar fichas y favoritos. Pro añade el comparador y su reporte PDF. Puedes activar el acceso desde Mi suscripción; la activación de esta versión no realiza un cargo monetario.</p>
      <div aria-label="Ejemplo de estructura del comparador"><p>Vista previa ilustrativa, sin cifras de otras empresas:</p><p>Empresa A | Empresa B | Cinco pilares | Rendimiento histórico</p></div>
    </details>}
    {vm.pro && <p className="comparison-access">Plan Pro activo · Comparación disponible</p>}
    <div className="comparison-selectors">
      <CompanyPicker side="A" selected={vm.a} onSelect={ticker => vm.select('a', ticker)} onRemove={() => vm.remove('a')} />
      <CompanyPicker side="B" selected={vm.b} onSelect={ticker => vm.select('b', ticker)} onRemove={() => vm.remove('b')} />
    </div>
    <div className="comparison-controls"><label>Año del balance<input type="number" min="1900" max={new Date().getFullYear()} value={vm.year} onChange={event => vm.setYear(event.target.value)} /></label>
      <button type="button" onClick={vm.swap} disabled={!vm.a || !vm.b}>Intercambiar A y B</button></div>
    <p className="comparison-year-help">Es el año del balance, no una predicción. Con dos empresas y un año válido, la selección se consulta automáticamente.</p>
    {!vm.validYear && <p role="alert">Indica un año de cuatro cifras sin fechas futuras.</p>}
    {vm.selectionError && <p role="alert">{vm.selectionError}</p>}
    {(!vm.a || !vm.b) && <p>Selecciona las dos empresas para continuar. La selección se conserva en la dirección de esta página.</p>}
    {vm.loading && <p role="status">Consultando las dos empresas…</p>}
    {vm.error && <div role="alert"><p>{vm.error}</p><button onClick={vm.retry}>Reintentar consulta</button><button onClick={vm.refreshAccess}>Verificar mi plan</button></div>}
    {vm.data && <section aria-label="Resultado de la selección" className="comparison-result">
      <h2>{vm.data.a.ticker} y {vm.data.b.ticker} · Balance de {vm.data.fiscal_year}</h2>
      <p className="comparison-coverage"><strong>{vm.data.comparisons.filter(row => row.status === 'available').length} de {vm.data.comparisons.length} pilares comparables</strong><span>Las notas son sobre 100; no indican cuánto ganarás.</span></p>
      <ComparisonReading data={vm.data}/>
      <AskAI question="¿Qué diferencias hay entre las dos empresas?">Explícame las diferencias</AskAI>
      {vm.data.reason && <p className="data-notice" role="status">{vm.data.reason}</p>}
      <div className="comparison-periods">{['a', 'b'].map(side => <div key={side} className={`comparison-identity comparison-identity-${side}`}><CompanyMark company={{ticker:vm.data[side].ticker,name:vm.data[side].ticker}} large /><h3>{side.toUpperCase()} · {vm.data[side].ticker}</h3>
        <p>{vm.data[side].period_basis === 'provider_normalized' ? `Referencia anual del proveedor: ${vm.data[side].period.end}` : vm.data[side].period?.start && vm.data[side].period?.end ? `${vm.data[side].period.start} → ${vm.data[side].period.end}` : 'Sin balance para este ejercicio'}</p>
        {vm.data[side].period_note && <p>{vm.data[side].period_note}</p>}
        <Link to={`/company/${vm.data[side].ticker}`}>Ver ficha de {vm.data[side].ticker}</Link>
        <p>Años disponibles: {vm.data[side].available_years.join(', ') || 'ninguno'}</p>
      </div>)}</div>
      <details className="comparison-precision"><summary>Ver las notas y el detalle de cada pilar</summary>
      <p className="comparison-table-hint">Desliza la tabla hacia los lados para ver las dos notas y el resultado.</p>
      <div className="scenario-table" tabIndex="0" role="region" aria-label="Tabla de notas, desplazable horizontalmente"><table><caption>Puntuaciones por pilar · Solo se comparan períodos y versiones compatibles</caption>
        <thead><tr><th scope="col">Pilar</th><th scope="col">{vm.data.a.ticker}</th><th scope="col">{vm.data.b.ticker}</th><th scope="col">Resultado</th></tr></thead>
        <tbody>{vm.data.comparisons.map(row => <tr key={row.id}><th scope="row">{labels[row.id] || row.id}</th>
          <td><ScoreComparison score={vm.data.a.pillars.find(p => p.id === row.id)?.score} side="a" comparable={row.status === 'available'} /></td>
          <td><ScoreComparison score={vm.data.b.pillars.find(p => p.id === row.id)?.score} side="b" comparable={row.status === 'available'} /></td>
          <td>{row.status === 'available' ? comparisonReading(row,vm.data.a.ticker,vm.data.b.ticker)
            : <>No comparable<small>{row.reason}</small></>}</td>
        </tr>)}</tbody>
      </table></div>
      </details>
      <p>Las puntuaciones siguen la metodología documentada y no son una recomendación de inversión.</p>
      <FinancialAssistant key={`${vm.a}:${vm.b}:${vm.year}`} a={vm.a} b={vm.b} year={Number(vm.year)} deferred />
      <ComparisonHistory a={vm.a} b={vm.b} year={vm.year} />
      <ReportPanel a={vm.a} b={vm.b} year={Number(vm.year)} />
    </section>}
  </div></WorkspaceLayout>
}

import { formatFinancialDate } from '../../utils/financialPresentation'

const PRIMARY = { liquidity:'current_ratio', solvency:'liabilities_to_equity', profitability:'net_margin' }
const BANDS = { high:'Tramo favorable', middle:'Tramo intermedio', low:'Tramo de atención' }
const UNITS = { times:'veces', percent:'%', days:'días' }

export default function PillarPreview({ data, pillarId }) {
  if (!data) return <p className="pillar-preview-pending">El detalle muestra las cifras disponibles.</p>
  const pillar = data.pillars?.find(item => item.id === pillarId)
  const primary = pillar?.metrics?.find(item => item.id === PRIMARY[pillarId])
  const metric = primary?.status === 'available' ? primary : pillar?.metrics?.find(item => item.status === 'available') || primary
  if (!metric || metric.status !== 'available') return <div className="pillar-preview">
    <span className="pillar-preview-state">{metric?.status === 'not_applicable' ? 'No aplica' : 'Sin cifra disponible'}</span>
    <small>{metric?.explanation || 'Consulta los componentes y su disponibilidad en el detalle.'}</small>
  </div>
  const band = metric.thresholds?.band
  return <div className="pillar-preview">
    <span className={`pillar-preview-state${BANDS[band] ? ` is-${band}` : ''}`}>{BANDS[band] || 'Sin clasificación'}</span>
    <span className="pillar-preview-value"><strong>{metric.display_value}</strong> {UNITS[metric.unit] || metric.unit}</span>
    <small>{metric.label}</small>
    <small>{metric.period_basis === 'provider_normalized' ? 'Referencia anual' : 'Referencia'} · <time dateTime={metric.period?.end}>{formatFinancialDate(metric.period?.end)}</time></small>
  </div>
}

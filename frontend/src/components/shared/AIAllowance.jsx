import { Link } from 'react-router-dom'

export default function AIAllowance({ usage, compact=false }) {
  if(!usage)return null
  const reset=new Date(usage.resets_at)
  return <div className={`ai-allowance${compact ? ' is-compact' : ''}`} aria-label="Consultas de inteligencia artificial disponibles">
    <div><span className="ai-plan-label">{usage.plan==='pro' ? 'Pro' : 'Free'}</span><strong>{usage.remaining} de {usage.limit} consultas disponibles hoy</strong></div>
    <span className="ai-allowance-track" aria-hidden="true"><span style={{'--allowance-ratio':Math.max(0,Math.min(1,Number(usage.remaining)/Number(usage.limit)||0))}}/></span>
    {!compact && <p>Una respuesta nueva de IA usa una consulta. Los saludos, respuestas guardadas y fallos no descuentan. Se renuevan a medianoche, hora de Lima{Number.isNaN(reset.getTime()) ? '.' : ` (${reset.toLocaleDateString('es-PE',{timeZone:'America/Lima'})}).`}</p>}
    {usage.plan!=='pro' && <Link to="/profile/subscription">Conocer Pro →</Link>}
  </div>
}

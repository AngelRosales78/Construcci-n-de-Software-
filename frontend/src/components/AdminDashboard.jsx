import { Link } from 'react-router-dom'
import WorkspaceLayout from './layout/WorkspaceLayout'
import { useAdminSummaryViewModel } from '../viewmodels/useAdminSummaryViewModel'
import Icon from './shared/Icon'

export default function AdminDashboard() {
  const { summary, error, retry } = useAdminSummaryViewModel()
  return <WorkspaceLayout>
    <section className="admin-dashboard">
      <header className="admin-cover">
      <div className="admin-cover-copy">
      <p className="section-eyebrow">ADMINISTRACIÓN</p>
      <h1>Tu centro de control</h1>
      <p>Gestiona cuentas, datos y el uso de la IA.</p>
      </div>
      <div className="admin-summary" aria-label="Resumen de la plataforma">{error ? <div><p role="alert">{error}</p><button type="button" onClick={retry}>Reintentar resumen</button></div> : summary
        ? <><div><Icon name="users" size={22}/><strong>{Number(summary.users).toLocaleString('es-PE')}</strong><span>Usuarios registrados</span></div><div><Icon name="financials" size={22}/><strong>{Number(summary.companies).toLocaleString('es-PE')}</strong><span>Empresas en el catálogo</span></div></>
        : <p role="status">Consultando el resumen…</p>}</div>
      </header>
      <div className="admin-section-title"><h2>¿Qué quieres gestionar?</h2><span>Accesos directos</span></div>
      <div className="admin-destinations">
        <Link to="/admin-panel/users"><span className="admin-destination-icon"><Icon name="users" size={25}/></span><div><strong>Usuarios y planes</strong><small>Buscar cuentas, gestionar accesos y cambiar Free o Pro.</small></div><b aria-hidden="true">↗</b></Link>
        <Link to="/admin-panel/companies"><span className="admin-destination-icon"><Icon name="financials" size={25}/></span><div><strong>Empresas y datos</strong><small>Editar el catálogo, revisar fuentes y actualizar precios.</small></div><b aria-hidden="true">↗</b></Link>
        <Link to="/admin-panel/monitoring?section=ai-limits"><span className="admin-destination-icon"><Icon name="chat" size={25}/></span><div><strong>Límites de IA por plan</strong><small>Decidir cuántas consultas diarias incluye Free y Pro.</small></div><b aria-hidden="true">↗</b></Link>
        <Link to="/admin-panel/monitoring"><span className="admin-destination-icon"><Icon name="settings" size={25}/></span><div><strong>Actividad y servicios</strong><small>Consultar uso de IA, presupuesto general y suscripciones.</small></div><b aria-hidden="true">↗</b></Link>
      </div>
    </section>
  </WorkspaceLayout>
}

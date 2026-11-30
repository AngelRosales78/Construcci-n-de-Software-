import { Link } from 'react-router-dom'
import WorkspaceLayout from './layout/WorkspaceLayout'
import { useAdminSummaryViewModel } from '../viewmodels/useAdminSummaryViewModel'

export default function AdminDashboard() {
  const { summary, error } = useAdminSummaryViewModel()
  return <WorkspaceLayout>
    <section className="welcome-dashboard admin-cover">
      <p className="section-eyebrow">ADMINISTRACIÓN</p>
      <h1>Tu centro de control</h1>
      <p>Elige qué necesitas gestionar. Los cambios de cuentas, catálogo y límites se realizan desde estas secciones.</p>
      {error ? <p role="alert">{error}</p> : summary
        ? <p>{summary.users} usuarios registrados · {summary.companies} empresas en el catálogo.</p>
        : <p role="status">Consultando el resumen…</p>}
      <div className="admin-destinations">
        <Link to="/admin-panel/users"><span>01</span><div><strong>Usuarios y planes</strong><small>Buscar cuentas, gestionar accesos y cambiar Free o Pro.</small></div><b aria-hidden="true">↗</b></Link>
        <Link to="/admin-panel/companies"><span>02</span><div><strong>Empresas y datos</strong><small>Editar el catálogo, revisar fuentes y actualizar precios.</small></div><b aria-hidden="true">↗</b></Link>
        <Link to="/admin-panel/monitoring?section=ai-limits"><span>03</span><div><strong>Límites de IA por plan</strong><small>Decidir cuántas consultas diarias incluye Free y Pro.</small></div><b aria-hidden="true">↗</b></Link>
        <Link to="/admin-panel/monitoring"><span>04</span><div><strong>Actividad y servicios</strong><small>Consultar uso de IA, presupuesto general y suscripciones.</small></div><b aria-hidden="true">↗</b></Link>
      </div>
    </section>
  </WorkspaceLayout>
}

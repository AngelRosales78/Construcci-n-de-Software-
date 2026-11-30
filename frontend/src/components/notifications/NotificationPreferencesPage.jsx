import { Link } from 'react-router-dom'
import WorkspaceLayout from '../layout/WorkspaceLayout'
import { useNotificationPreferencesViewModel } from '../../viewmodels/useNotificationPreferencesViewModel'
import './notifications.css'
import ActionNotice from '../shared/ActionNotice'
import PendingState from '../shared/PendingState'
import PageHeading from '../shared/PageHeading'

export default function NotificationPreferencesPage() {
  const vm=useNotificationPreferencesViewModel()
  return <WorkspaceLayout><section className="notification-page">
    <PageHeading eyebrow="A TU MANERA" title="Preferencias de avisos" icon="settings" description="Los cambios se guardan automáticamente. Desactivarlos no borra avisos anteriores."/><Link to="/notifications">Ver mis avisos</Link>
    {vm.resource.loading&&<p role="status">Consultando preferencias…</p>}
    {(vm.error||vm.resource.error)&&<p role="alert">{vm.error||vm.resource.error}</p>}
    {vm.busy&&<PendingState>Guardando…</PendingState>}<ActionNotice message={vm.message}/>
    {vm.form&&<div className="notification-preferences">
      <h2>Tipo de aviso</h2><label><input type="checkbox" checked={vm.form.rating_changes} disabled={vm.busy} onChange={event=>vm.change('rating_changes',event.target.checked)}/> Cambios del perfil Altman-Z</label>
      <h2>Canales</h2>{[['web','En la web'],['email','Correo de alertas'],['push','Push en Android']].map(([channel,label])=><div key={channel}>
        <label><input type="checkbox" checked={vm.form.channels[channel]} disabled={vm.busy||!vm.form.available_channels[channel]} onChange={event=>vm.change(channel,event.target.checked)}/> {label}</label>
        {!vm.form.available_channels[channel]&&<p>{vm.form.channel_messages[channel]}</p>}
      </div>)}
    </div>}
    {vm.devices.data && <section className="sprint3-panel"><h2>Avisos en el teléfono</h2>
      <p>{vm.devices.data.configured ? 'Canal móvil disponible.' : 'El canal móvil todavía no está disponible.'}</p>
      {(vm.devices.data.installations || []).length ? <ul>{vm.devices.data.installations.map(device => <li key={device.installation_id}>{device.permission_granted ? 'Notificaciones permitidas' : 'Permiso pendiente en el teléfono'} · Última conexión: {new Date(device.updated_at).toLocaleString('es-PE')}</li>)}</ul> : <p>No hay teléfonos vinculados a esta cuenta. Vincula tu aplicación Android para recibir avisos en el dispositivo.</p>}
    </section>}
    {vm.error&&<button disabled={vm.busy} onClick={vm.retry}>Reintentar guardado</button>}
    <button disabled={vm.busy} onClick={vm.reload}>Recargar preferencias</button>
  </section></WorkspaceLayout>
}

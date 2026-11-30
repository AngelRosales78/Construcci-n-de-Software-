import { Link } from 'react-router-dom'
import WorkspaceLayout from '../layout/WorkspaceLayout'
import { useSubscriptionViewModel } from '../../viewmodels/useSubscriptionViewModel'
import './subscription.css'
import AIAllowance from '../shared/AIAllowance'
import {useEffect,useRef} from 'react'
import PlanOffer,{planPrice} from './PlanOffer'
import {isMotionReduced} from '../../utils/motionPreference'
import PageHeading from '../shared/PageHeading'

const date = value => value ? new Date(value).toLocaleString('es-PE') : 'Sin vencimiento asignado'
const emailStatus = { sent: 'Copia enviada por correo', local: 'Copia preparada en la salida local del servidor',
  pending: 'Copia por correo pendiente de envío', not_required: 'Sin comprobante de activación' }

export default function SubscriptionPage() {
  const vm = useSubscriptionViewModel()
  const state = vm.data?.subscription
  const plans = vm.data?.plans
  const checkoutHeading=useRef(null)
  useEffect(()=>{if(vm.checkoutOpen){checkoutHeading.current?.focus({preventScroll:true});checkoutHeading.current?.scrollIntoView?.({behavior:isMotionReduced() ? 'auto' : 'smooth',block:'start'})}},[vm.checkoutOpen])
  return <WorkspaceLayout><div className="subscription-page">
    <PageHeading eyebrow="AMPLÍA TU LECTURA" title="Mi suscripción" icon="document" description="Más espacio para preguntar, entender y comparar empresas. Sin cargos automáticos."/>
    <AIAllowance usage={state?.ai_usage} compact/>
    {plans && <p className="payment-test-badge">Entorno de pruebas · Sin cobros reales</p>}
    {vm.loading && <p role="status">Consultando suscripción…</p>}
    {vm.error && <div role="alert"><p>{vm.error}</p><button disabled={vm.busy} onClick={vm.refresh}>Actualizar estado</button></div>}
    {vm.notice && <p role="status">{vm.notice}</p>}
    {state && <section className="sprint3-panel subscription-current-plan"><h2>Plan {vm.pro ? 'Pro' : 'Free'}</h2>
      <p>{vm.pro ? state.cancelled_at ? 'Renovación cancelada · Pro vigente' : 'Activo' : 'Acceso Free'}</p>
      {vm.pro && <><p>Fin de vigencia · {date(state.expires_at)}</p>
        {state.auto_renew && <p>Fin de la vigencia actual · {date(state.expires_at)}</p>}
        <p>La renovación requiere tu confirmación al finalizar el período.</p>
        {!state.cancelled_at && <button disabled={vm.busy || vm.loading} onClick={() => vm.setCancelOpen(true)}>Cancelar renovación</button>}</>}
      {vm.pro && <Link to="/compare">Ir al comparador →</Link>}
    </section>}
    {plans && <PlanOffer plans={plans} pro={vm.pro} busy={vm.busy || vm.loading} onChoose={()=>vm.setCheckoutOpen(true)}/>}
    {vm.checkoutOpen && <section className="checkout-review" aria-label="Activar acceso Pro"><h2 ref={checkoutHeading} tabIndex={-1}>Revisa tu acceso Pro</h2>
      <ol className="checkout-steps" aria-label="Pasos de activación"><li aria-current="step"><span>1</span>Revisar plan</li><li><span>2</span>{vm.external ? 'Mercado Pago' : 'Confirmar'}</li><li><span>3</span>Acceso Pro</li></ol>
      <div className="checkout-summary"><div><h3>FINDSCORE Pro</h3><p>{plans.duration_days} días de acceso{plans.ai_limits ? ` · ${plans.ai_limits.pro} consultas de IA al día` : ''}</p><p>Comparador e informes de dos empresas incluidos.</p></div><div className="checkout-total"><span>Total</span><strong>{planPrice(plans.amount,plans.currency)}</strong></div></div>
      <p>{vm.external ? plans.payment?.local_checkout ? 'El pago se abre en otra pestaña. Al terminar, vuelve aquí: FINDSCORE consultará la confirmación directamente con Mercado Pago.' : 'Continúa en Mercado Pago con los medios de pago de prueba. El acceso se activa después de verificar la aprobación.' : `Pro durante ${plans.duration_days} días. La activación de esta versión no realiza un cargo monetario.`}</p>
      {vm.external && !plans.payment?.ready && <p className="payment-availability" role="status">El pago de prueba aún no está disponible. Puedes revisar el plan; tu acceso actual se conserva.</p>}
      {vm.retryOutcome ? <button disabled={vm.busy || vm.loading} onClick={() => vm.checkout(vm.retryOutcome)}>Reintentar la misma operación</button> : <>
        <button className="primary-action" disabled={vm.busy || vm.loading || (vm.external && !plans.payment?.ready)} onClick={() => vm.checkout(vm.external ? 'mercadopago' : 'approved')}>{vm.busy ? 'Preparando…' : vm.external ? 'Continuar al pago' : 'Confirmar activación'}</button>
</>}
      <button disabled={vm.busy} onClick={() => vm.setCheckoutOpen(false)}>Volver</button>
    </section>}
    {vm.external && vm.currentPayment && <section className="sprint3-panel payment-current" aria-label="Estado del pago de prueba">
      <p className="section-eyebrow">TU OPERACIÓN</p><h2>{vm.currentPayment.status_label}</h2>
      <p>{planPrice(vm.currentPayment.amount,vm.currentPayment.currency)} · Pro por {vm.currentPayment.duration_days} días</p>
      {vm.currentPayment.checkout_url && <a className="primary-action" href={vm.currentPayment.checkout_url} target="_blank" rel="noopener noreferrer">Continuar en Mercado Pago ↗</a>}
      {vm.currentPayment.status === 'new' && <button disabled={vm.busy} onClick={() => vm.checkout('mercadopago')}>Reintentar preparación</button>}
      <button disabled={vm.busy || vm.loading} onClick={vm.checkPayment}>{vm.busy ? 'Verificando…' : 'Verificar estado del pago'}</button>
      <p>{plans?.payment?.local_checkout ? 'Después de pagar, vuelve a esta pestaña. Si Pro aún no aparece, pulsa «Verificar estado del pago». Solo se activa cuando nuestro servidor confirma el pago con Mercado Pago.' : 'Volver a esta página no confirma el pago. El acceso se activa al verificar la operación y recibir la notificación de Mercado Pago.'}</p>
    </section>}
    {vm.cancelOpen && <section className="sprint3-panel" aria-label="Confirmar cancelación"><h2>¿Cancelar la renovación?</h2>
      <p>{state.expires_at ? `Conservarás Pro hasta ${date(state.expires_at)}.`
        : `Tu acceso asignado sin vencimiento finalizará ${plans.duration_days} días después de confirmar.`}</p>
      <button disabled={vm.busy || vm.loading} onClick={vm.cancel}>Confirmar cancelación</button>
      <button disabled={vm.busy} onClick={() => vm.setCancelOpen(false)}>Conservar suscripción</button>
    </section>}
    {vm.data && <section className="sprint3-panel"><h2>Historial de suscripciones</h2>
      {!vm.data.receipts.length && <p>Aún no tienes operaciones.</p>}
      <ul className="subscription-history">{vm.data.receipts.map(row => <li key={row.id}>
        <span>{date(row.created_at)} · {row.currency} {row.amount} · {row.outcome === 'approved' ? 'Aprobada' : 'Rechazada'}</span>
        <button onClick={() => vm.setReceipt(row)}>Ver operación</button>
      </li>)}</ul>
    </section>}
    {vm.receipt && <section className="sprint3-panel subscription-receipt" aria-label="Comprobante de suscripción">
      <h2>Comprobante de suscripción</h2><p>{vm.receipt.provider === 'mercadopago_test' ? 'Operación de prueba verificada con Mercado Pago.' : 'Registro de activación sin cargo monetario'}</p>
      <dl><dt>Identificador</dt><dd>{vm.receipt.id}</dd><dt>Plan solicitado</dt><dd>Pro</dd>
        <dt>Resultado</dt><dd>{vm.receipt.outcome === 'approved' ? 'Aprobada' : 'Rechazada'}</dd>
        <dt>Valor de referencia</dt><dd>{vm.receipt.currency} {vm.receipt.amount}</dd>
        <dt>Fecha</dt><dd>{date(vm.receipt.created_at)}</dd>
        {vm.receipt.outcome === 'approved' && <><dt>Vigencia</dt><dd>{date(vm.receipt.starts_at)} hasta {date(vm.receipt.ends_at)}</dd></>}
      </dl><p>{emailStatus[vm.receipt.email_status]}</p>
      <button onClick={() => window.print()}>Imprimir o guardar como PDF</button>
      <button onClick={() => vm.setReceipt(null)}>Cerrar comprobante</button>
    </section>}
  </div></WorkspaceLayout>
}

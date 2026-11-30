import React from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import SubscriptionPage from '../components/subscription/SubscriptionPage'
import { subscriptionRepository } from '../models/subscriptionRepository'

vi.mock('../models/subscriptionRepository', () => ({ subscriptionRepository: { load: vi.fn(), checkout: vi.fn(), cancel: vi.fn(), refreshPayment: vi.fn() } }))
vi.mock('../components/layout/WorkspaceLayout', () => ({ default: ({ children }) => <main>{children}</main> }))
const free = { effective_plan: 'free', active: true, features: [], expires_at: null }
const pro = { effective_plan: 'pro', active: true, features: ['compare'], expires_at: '2099-01-01T00:00:00Z', auto_renew: true }
const plans = { amount: '9.90', currency: 'PEN', duration_days: 30, features: [{ label: 'PDF comparativo', free: false, pro: true }] }
const receipt = { id: 'receipt-1', outcome: 'approved', currency: 'PEN', amount: '9.90', created_at: '2026-11-17T12:00:00Z', starts_at: '2026-11-17T12:00:00Z', ends_at: '2026-12-17T12:00:00Z', email_status: 'pending' }
beforeEach(() => { vi.resetAllMocks(); subscriptionRepository.load.mockResolvedValue({ plans, subscription: free, receipts: [] }) })
afterEach(cleanup)
function open() { render(<MemoryRouter><SubscriptionPage /></MemoryRouter>) }

it('muestra tarifa del servidor y abre checkout desde Elegir Pro', async () => {
  open()
  await screen.findByText('S/ 9,90')
  fireEvent.click(screen.getByText('Elegir Pro'))
  expect(screen.getByRole('button', { name: 'Confirmar activación' })).toBeTruthy()
  expect(screen.getByText('Pro durante 30 días. La activación de esta versión no realiza un cargo monetario.')).toBeTruthy()
})

it('destaca la cuota Pro y conserva el importe del servidor en el resumen de pago',async()=>{
  subscriptionRepository.load.mockResolvedValue({plans:{...plans,amount:'14.90',ai_limits:{free:5,pro:50}},subscription:free,receipts:[]})
  open()
  const card=await screen.findByRole('article',{name:'Plan Pro'})
  expect(card.textContent).toContain('S/ 14,90')
  expect(card.textContent).toContain('50 consultas de IA al día')
  expect(screen.getByRole('article',{name:'Plan Free'}).textContent).toContain('5 consultas de IA al día')
  fireEvent.click(screen.getByRole('button',{name:'Elegir Pro'}))
  expect(screen.getByRole('region',{name:'Activar acceso Pro'}).textContent).toContain('S/ 14,90')
  expect(screen.getAllByText('Entorno de pruebas · Sin cobros reales')).toHaveLength(1)
  expect(subscriptionRepository.checkout).not.toHaveBeenCalled()
})

it('reintenta el mismo identificador cuando se pierde una respuesta y muestra comprobante imprimible', async () => {
  subscriptionRepository.checkout.mockRejectedValueOnce(new Error('Red')).mockResolvedValueOnce({ receipt, subscription: pro })
  open()
  fireEvent.click(await screen.findByText('Elegir Pro'))
  fireEvent.click(screen.getByText('Confirmar activación'))
  await screen.findByText('Reintentar la misma operación')
  fireEvent.click(screen.getByText('Reintentar la misma operación'))
  await screen.findByText('Tu acceso Pro está activo.')
  expect(subscriptionRepository.checkout.mock.calls[0][0]).toEqual(subscriptionRepository.checkout.mock.calls[1][0])
  expect(screen.getByText('receipt-1')).toBeTruthy()
  const print = vi.spyOn(window, 'print').mockImplementation(() => {})
  fireEvent.click(screen.getByText('Imprimir o guardar como PDF'))
  expect(print).toHaveBeenCalledTimes(1)
  print.mockRestore()
})

it('confirma cancelación y conserva Pro vigente con fecha visible', async () => {
  subscriptionRepository.load.mockResolvedValue({ plans, subscription: pro, receipts: [] })
  subscriptionRepository.cancel.mockResolvedValue({ ...pro, auto_renew: false })
  open()
  fireEvent.click(await screen.findByText('Cancelar renovación'))
  expect(subscriptionRepository.cancel).not.toHaveBeenCalled()
  fireEvent.click(screen.getByText('Confirmar cancelación'))
  await waitFor(() => expect(subscriptionRepository.cancel).toHaveBeenCalledTimes(1))
  await screen.findByText('Renovación cancelada. Conservas Pro hasta el vencimiento indicado.')
})

it('cambia a la cuenta actual y oculta historial de la anterior', async () => {
  subscriptionRepository.load.mockResolvedValueOnce({ plans, subscription: pro, receipts: [receipt] })
  open()
  fireEvent.click(await screen.findByText('Ver operación'))
  expect(screen.getByText('receipt-1')).toBeTruthy()
  window.dispatchEvent(new Event('sp500-session-changed'))
  await waitFor(() => expect(screen.queryByText('receipt-1')).toBeNull())
  await screen.findByText('Plan Free')
})

it('conserva el intento tras un error 500 y recupera el mismo comprobante', async () => {
  subscriptionRepository.checkout.mockRejectedValueOnce({ response: { status: 500 } })
    .mockResolvedValueOnce({ receipt, subscription: pro })
  open()
  fireEvent.click(await screen.findByText('Elegir Pro'))
  fireEvent.click(screen.getByText('Confirmar activación'))
  fireEvent.click(await screen.findByText('Reintentar la misma operación'))
  await screen.findByText('receipt-1')
  expect(subscriptionRepository.checkout.mock.calls[0][0]).toEqual(subscriptionRepository.checkout.mock.calls[1][0])
})

it('volver al navegador mientras se procesa el pago conserva su confirmación', async () => {
  let finish
  subscriptionRepository.checkout.mockImplementation(() => new Promise(resolve => { finish = resolve }))
  open()
  fireEvent.click(await screen.findByText('Elegir Pro'))
  fireEvent.click(screen.getByText('Confirmar activación'))
  await act(async () => { window.dispatchEvent(new Event('focus')) })
  await act(async () => { finish({ receipt, subscription: pro }) })
  await screen.findByText('receipt-1')
  expect(screen.getByText('Tu acceso Pro está activo.')).toBeTruthy()
})

it('al volver de Mercado Pago verifica la orden local y muestra Pro solo con respuesta del servidor',async()=>{
  const payment={id:'local-payment',status:'ready',status_label:'Listo para pagar',amount:'9.90',currency:'PEN',duration_days:30,checkout_url:'https://www.mercadopago.com.pe/checkout/v1/redirect?order_id=ORDTSTEXAMPLE'}
  const localPlans={...plans,payment_provider:'mercadopago_test',payment:{ready:true,local_checkout:true}}
  subscriptionRepository.load.mockResolvedValue({plans:localPlans,subscription:free,receipts:[],payment_orders:[payment]})
  let resolveCheck
  subscriptionRepository.refreshPayment.mockImplementation(()=>new Promise(resolve=>{resolveCheck=resolve}))
  open()
  await screen.findByRole('heading',{name:'Listo para pagar'})
  expect(subscriptionRepository.refreshPayment).not.toHaveBeenCalled()
  expect(screen.getByRole('link',{name:'Continuar en Mercado Pago ↗'}).getAttribute('target')).toBe('_blank')
  await act(async()=>window.dispatchEvent(new Event('focus')))
  expect(subscriptionRepository.refreshPayment).toHaveBeenCalledWith('local-payment')
  expect(screen.getByRole('heading',{name:'Plan Free'})).toBeTruthy()
  await act(async()=>window.dispatchEvent(new Event('focus')))
  expect(subscriptionRepository.refreshPayment).toHaveBeenCalledTimes(1)
  subscriptionRepository.load.mockResolvedValue({plans:localPlans,subscription:pro,receipts:[receipt],payment_orders:[{...payment,status:'approved',status_label:'Pago de prueba aprobado',checkout_url:''}]})
  await act(async()=>resolveCheck({payment:{...payment,status:'approved'},subscription:pro}))
  await screen.findByRole('heading',{name:'Plan Pro'})
  expect(screen.getByText('Tu pago de prueba fue confirmado. Pro está activo.')).toBeTruthy()
})

it('una consulta de pago fallida conserva Free y permite verificación manual',async()=>{
  const payment={id:'local-pending',status:'pending',status_label:'Pendiente de confirmación',amount:'9.90',currency:'PEN',duration_days:30}
  subscriptionRepository.load.mockResolvedValue({plans:{...plans,payment_provider:'mercadopago_test',payment:{ready:true,local_checkout:true}},subscription:free,receipts:[],payment_orders:[payment]})
  subscriptionRepository.refreshPayment.mockRejectedValue(new Error('Sin conexión'))
  open()
  fireEvent.click(await screen.findByRole('button',{name:'Verificar estado del pago'}))
  await screen.findByRole('alert')
  expect(screen.getByRole('heading',{name:'Plan Free'})).toBeTruthy()
  expect(screen.getByRole('button',{name:'Verificar estado del pago'}).disabled).toBe(false)
})

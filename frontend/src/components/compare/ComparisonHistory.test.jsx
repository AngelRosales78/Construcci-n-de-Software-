import { afterEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ComparisonHistory from './ComparisonHistory'

vi.mock('highcharts-react-official',()=>({default:()=> <div>Gráfico comparativo</div>}))
vi.mock('../../viewmodels/useRemoteResource',()=>({useRemoteResource:()=>({loading:false,error:'',reload:vi.fn(),data:{
  a:'MSFT',b:'AAPL',status:'available',base_date:'2026-01-02',points:[
    {date:'2026-01-02',a:0,b:0},{date:'2026-01-05',a:10.5,b:-2.25}],
  sources:['https://query1.finance.yahoo.com/v8/finance/chart/MSFT?range=1y','https://query1.finance.yahoo.com/v8/finance/chart/AAPL?range=1y']}})}))
afterEach(cleanup)
test('el histórico mantiene valores y fuentes sin mostrar direcciones extensas',()=>{
  render(<MemoryRouter><ComparisonHistory a="MSFT" b="AAPL" year={2026}/></MemoryRouter>)
  const slider=screen.getByRole('slider',{name:'Consultar fecha del histórico'})
  expect(slider.getAttribute('aria-valuetext')).toContain('MSFT 0,00 %')
  fireEvent.change(slider,{target:{value:'1'}})
  expect(slider.getAttribute('aria-valuetext')).toBe('5 ene 2026: MSFT 10,50 %; AAPL -2,25 %')
  expect(screen.getByRole('link',{name:'MSFT · Datos de precios'}).href).toContain('/chart/MSFT?')
  expect(screen.queryByText(/^https:\/\//)).toBeNull()
})

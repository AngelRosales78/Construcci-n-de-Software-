import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ReportPanel from './ReportPanel'
import { useRemoteResource } from '../../viewmodels/useRemoteResource'
import { useReportViewModel } from '../../viewmodels/useReportViewModel'

vi.mock('../../viewmodels/useRemoteResource',()=>({useRemoteResource:vi.fn()}))
vi.mock('../../viewmodels/useReportViewModel',()=>({useReportViewModel:vi.fn()}))
let reports
beforeEach(()=>{
  vi.resetAllMocks()
  useRemoteResource.mockReturnValue({data:null,loading:false,error:'',reload:vi.fn()})
  reports={job:null,record:null,busy:false,error:'',message:'',submit:vi.fn(),download:vi.fn()}
  useReportViewModel.mockImplementation(()=>reports)
})
afterEach(cleanup)
async function open() {
  render(<MemoryRouter><ReportPanel a="MSFT" year={2026}/></MemoryRouter>)
  const details=screen.getByText('Exportar reporte PDF de esta empresa').closest('details')
  details.open=true
  fireEvent(details,new Event('toggle'))
  await screen.findByRole('group',{name:'Qué incluir'})
}
test('un PDF se puede generar sin preparar ni solicitar una explicación',async()=>{
  await open()
  expect(screen.queryByRole('button',{name:'Preparar explicación'})).toBeNull()
  expect(useRemoteResource.mock.calls.every(([,enabled])=>!enabled)).toBe(true)
  fireEvent.click(screen.getByRole('button',{name:'Generar PDF',exact:true}))
  expect(reports.submit).toHaveBeenCalledWith(expect.objectContaining({include_analysis:false,include_charts:true}))
})
test('una explicación sin preparar no bloquea la salida: se puede desmarcar',async()=>{
  await open()
  const option=screen.getByRole('checkbox',{name:/Añadir una explicación/})
  fireEvent.click(option)
  expect(screen.getByRole('button',{name:'Generar PDF',exact:true}).disabled).toBe(true)
  expect(screen.getByRole('button',{name:'Preparar explicación'}).disabled).toBe(false)
  expect(useRemoteResource.mock.calls.every(([,enabled])=>!enabled)).toBe(true)
  fireEvent.click(option)
  expect(screen.getByRole('button',{name:'Generar PDF',exact:true}).disabled).toBe(false)
})
test('cambiar el estilo requiere pedir explícitamente la nueva explicación',async()=>{
  await open()
  fireEvent.click(screen.getByRole('checkbox',{name:/Añadir una explicación/}))
  fireEvent.click(screen.getByRole('button',{name:'Preparar explicación'}))
  await waitFor(()=>expect(useRemoteResource.mock.calls.at(-1)[1]).toBe(true))
  fireEvent.change(screen.getByRole('combobox',{name:'Estilo de explicación'}),{target:{value:'technical'}})
  expect(useRemoteResource.mock.calls.at(-1)[1]).toBe(false)
  fireEvent.click(screen.getByRole('button',{name:'Preparar explicación'}))
  await waitFor(()=>expect(useRemoteResource.mock.calls.at(-1)[1]).toBe(true))
})
test('el informe listo ofrece descargar y conserva la selección que generó el archivo',async()=>{
  reports.job={status:'ready',progress:100,page_count:1,size_bytes:2048,generation_ms:44,
    request:{a:'MSFT',b:null,fiscal_year:2026,range:'1Y',include_charts:true}}
  await open()
  expect(screen.getByText('Tu PDF está listo')).toBeTruthy()
  expect(screen.getByText(/Informe: MSFT · Ejercicio 2026 · 1 año/)).toBeTruthy()
  fireEvent.click(screen.getByRole('button',{name:'Descargar PDF',exact:true}))
  expect(reports.download).toHaveBeenCalledOnce()
})

test('reabrir el panel no vuelve a solicitar una explicación automáticamente',async()=>{
  await open()
  fireEvent.click(screen.getByRole('checkbox',{name:/Añadir una explicación/}))
  fireEvent.click(screen.getByRole('button',{name:'Preparar explicación'}))
  await waitFor(()=>expect(useRemoteResource.mock.calls.at(-1)[1]).toBe(true))
  const panel=screen.getByText('Exportar reporte PDF de esta empresa').closest('details')
  panel.open=false; fireEvent(panel,new Event('toggle'))
  panel.open=true; fireEvent(panel,new Event('toggle'))
  await screen.findByRole('button',{name:'Preparar explicación'})
  expect(useRemoteResource.mock.calls.at(-1)[1]).toBe(false)
})

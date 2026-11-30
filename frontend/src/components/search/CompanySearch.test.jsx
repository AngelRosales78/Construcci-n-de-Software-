import React from 'react'
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import api from '../../services/api'
import CompanySearch from './CompanySearch'
import SearchBar from './SearchBar'

vi.mock('../../services/api', () => ({ default: { get: vi.fn(), post: vi.fn(), delete: vi.fn() } }))
const company = (ticker) => ({ ticker, name: `Empresa ${ticker}`, market_cap: 100, sector_display: 'Technology' })
const result = (rows = [], next = null, count = rows.length) => ({ data: { results: rows, next, count } })
let search
beforeEach(() => {
  vi.clearAllMocks()
  search = vi.fn().mockResolvedValue(result([company('AAA')]))
  api.get.mockImplementation(url => {
    if (url.startsWith('/notifications/')) return Promise.resolve({ data: { results: [], unread_count: 0, count: 0, read_through: 0 } })
    if (url === '/favorites/') return Promise.resolve({ data: { schema_version: 'favorites-v1', owner_id: '1', results: [] } })
    if (url.includes('/sectors/')) return Promise.resolve({ data: { sectors: [{ value: 'technology', label: 'Technology' }] } })
    if (url.includes('/autocomplete/')) return Promise.resolve({ data: { suggestions: [] } })
    if (url.includes('/history/')) return Promise.resolve(result([{ id: 1, query: 'MSFT' }]))
    return search(url)
  })
  api.post.mockResolvedValue({ data: {} })
})
afterEach(() => { cleanup(); vi.useRealTimers() })
const mount = () => render(<MemoryRouter><CompanySearch /></MemoryRouter>)

it('los accesos por sector conservan consulta, orden y disponibilidad, y sincronizan el selector', async () => {
 render(<MemoryRouter initialEntries={['/search?q=AAA&ordering=market_cap&with_data=true&page=2']}><CompanySearch /></MemoryRouter>)
 await screen.findByText('Empresa AAA')
 fireEvent.click(screen.getByRole('button',{name:'Tecnología',exact:true}))
 await screen.findByRole('heading',{name:'Empresas de tecnología',exact:true})
 await waitFor(()=>expect(search.mock.lastCall[0]).toContain('sector=technology'))
 const selected = new URLSearchParams(search.mock.lastCall[0].split('?')[1])
 expect(selected.get('q')).toBe('AAA')
 expect(selected.get('ordering')).toBe('market_cap')
 expect(selected.get('with_data')).toBe('true')
 expect(selected.get('page')).toBe('1')
 expect(screen.getByLabelText('Sector:').value).toBe('technology')
 fireEvent.click(screen.getByRole('button',{name:'Todos',exact:true}))
 await waitFor(()=>expect(search.mock.lastCall[0]).not.toContain('sector='))
 expect(screen.getByLabelText('Sector:').value).toBe('')
})

it('muestra resultados e historial paginados sin repetir búsquedas al montar', async () => {
  mount()
  await screen.findByText('Empresa AAA')
  expect(screen.getByRole('button', { name: 'MSFT' })).toBeTruthy()
  expect(search).toHaveBeenCalledTimes(1)
})
it('aplica sector sin texto de búsqueda y permite quitarlo', async () => {
  mount()
  await screen.findByText('Empresa AAA')
  fireEvent.change(screen.getByLabelText('Sector:'), { target: { value: 'technology' } })
  await waitFor(() => expect(search.mock.lastCall[0]).toContain('sector=technology'))
  fireEvent.change(screen.getByLabelText('Sector:'), { target: { value: '' } })
  await waitFor(() => expect(search.mock.lastCall[0]).not.toContain('sector='))
  expect(api.post).not.toHaveBeenCalled()
})
it('cambia orden y reinicia la página conservando el sector', async () => {
  search.mockResolvedValue(result([company('AAA')], 'next', 25))
  mount()
  await screen.findByText('Empresa AAA')
  fireEvent.change(screen.getByLabelText('Sector:'), { target: { value: 'technology' } })
  await waitFor(() => expect(search.mock.lastCall[0]).toContain('sector=technology'))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Siguiente' }).disabled).toBe(false))
  fireEvent.click(screen.getByRole('button', { name: 'Siguiente' }))
  await waitFor(() => expect(search.mock.lastCall[0]).toContain('page=2'))
  fireEvent.change(screen.getByLabelText('Ordenar por:'), { target: { value: 'market_cap' } })
  await waitFor(() => expect(search.mock.lastCall[0]).toContain('ordering=market_cap&page=1&sector=technology'))
})
it('consulta después de 250 ms sin una petición por cada tecla', async () => {
  vi.useFakeTimers()
  const onSearch = vi.fn()
  render(<SearchBar onSearch={onSearch} />)
  const input = screen.getByPlaceholderText('Buscar por ticker o nombre...')
  fireEvent.change(input, { target: { value: 'A' } })
  act(() => vi.advanceTimersByTime(200))
  fireEvent.change(input, { target: { value: 'AA' } })
  act(() => vi.advanceTimersByTime(249))
  expect(onSearch).not.toHaveBeenCalled()
  act(() => vi.advanceTimersByTime(1))
  expect(onSearch).toHaveBeenCalledTimes(1)
  expect(onSearch).toHaveBeenCalledWith('AA')
})
it('selecciona el historial y guarda solamente la búsqueda confirmada', async () => {
  mount()
  await screen.findByRole('button', { name: 'MSFT' })
  fireEvent.click(screen.getByRole('button', { name: 'MSFT' }))
  await waitFor(() => expect(search.mock.lastCall[0]).toContain('q=MSFT'))
  expect(screen.getByPlaceholderText('Buscar por ticker o nombre...').value).toBe('MSFT')
  expect(api.post).toHaveBeenCalledTimes(1)
  expect(api.post).toHaveBeenCalledWith('/companies/history/', { query: 'MSFT' })
})
it('ignora una respuesta antigua que llega después de cambiar el filtro', async () => {
  let resolveOld
  search.mockImplementationOnce(() => new Promise(resolve => { resolveOld = resolve }))
  mount()
  await screen.findByRole('option', { name: 'Tecnología' })
  fireEvent.change(screen.getByLabelText('Sector:'), { target: { value: 'technology' } })
  await screen.findByText('Empresa AAA')
  await act(async () => resolveOld(result([company('OLD')])))
  expect(screen.queryByText('Empresa OLD')).toBeNull()
  expect(screen.getByText('Empresa AAA')).toBeTruthy()
})
it('muestra un error al fallar la consulta', async () => {
  search.mockRejectedValue(new Error('sin conexión'))
  mount()
  expect((await screen.findByRole('alert')).textContent).toContain('No se pudieron cargar')
})
it('muestra un resultado vacío sin fallar', async () => {
  search.mockResolvedValue(result())
  mount()
  await screen.findByText('No se encontraron empresas')
  expect(screen.getByRole('button', { name: 'Siguiente' }).disabled).toBe(true)
})

it('reintenta un fallo sin confundirlo con una búsqueda vacía', async () => {
  search.mockRejectedValueOnce(new Error('sin conexión')).mockResolvedValue(result([company('AAA')]))
  mount()
  await screen.findByRole('alert')
  expect(screen.queryByText('No se encontraron empresas')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Reintentar', exact: true }))
  await screen.findByText('Empresa AAA')
  expect(search).toHaveBeenCalledTimes(2)
})

it('Buscar reintenta la misma consulta después de un fallo', async () => {
  search.mockRejectedValueOnce(new Error('sin conexión')).mockResolvedValue(result([company('AAA')]))
  mount()
  await screen.findByRole('alert')
  fireEvent.click(screen.getByRole('button', { name: 'Buscar', exact: true }))
  await screen.findByText('Empresa AAA')
  expect(search).toHaveBeenCalledTimes(2)
})

it('restaura consulta sector orden página y cobertura desde la URL', async () => {
  render(<MemoryRouter initialEntries={['/search?q=MSFT&sector=technology&ordering=market_cap&page=2&with_data=true']}><CompanySearch /></MemoryRouter>)
  await screen.findByText('Empresa AAA')
  expect(search.mock.lastCall[0]).toContain('ordering=market_cap&page=2&q=MSFT&sector=technology&with_data=true')
  expect(screen.getByRole('combobox', { name: 'Buscar empresas' }).value).toBe('MSFT')
  expect(screen.getByRole('checkbox', { name: 'Solo con indicadores o balances cargados' }).checked).toBe(true)
})

it('el filtro de cobertura se pide al servidor y reinicia la página', async () => {
  mount()
  await screen.findByText('Empresa AAA')
  fireEvent.click(screen.getByRole('checkbox', { name: 'Solo con indicadores o balances cargados' }))
  await waitFor(() => expect(search.mock.lastCall[0]).toContain('page=1&with_data=true'))
})

it('el catálogo abre en orden alfabético y permite invertirlo', async () => {
  mount()
  await screen.findByText('Empresa AAA')
  expect(search.mock.lastCall[0]).toContain('ordering=name&page=1')
  fireEvent.change(screen.getByLabelText('Ordenar por:'), { target: { value: '-name' } })
  await waitFor(() => expect(search.mock.lastCall[0]).toContain('ordering=-name&page=1'))
})

it('ordena sectores según su etiqueta visible en español', async () => {
  api.get.mockImplementation(url => url.includes('/sectors/')
    ? Promise.resolve({ data: { sectors: [{ value: 'technology', label: 'Technology' }, { value: 'energy', label: 'Energy' }, { value: 'real_estate', label: 'Real Estate' }] } })
    : url.includes('/autocomplete/') ? Promise.resolve({ data: { suggestions: [] } }) : Promise.resolve(result()))
  mount()
  await screen.findByRole('option', { name: 'Bienes raíces' })
  const sector = screen.getByLabelText('Sector:')
  expect([...sector.options].map(option => option.textContent)).toEqual(['Todos los sectores', 'Bienes raíces', 'Energía', 'Tecnología'])
})

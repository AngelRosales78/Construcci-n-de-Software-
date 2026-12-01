import { afterEach, expect, test } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import ReadingCompanies from './ReadingCompanies'

afterEach(cleanup)
test('el acceso inicial lleva al ejercicio revisado y conserva el catálogo independiente', () => {
  render(<MemoryRouter><ReadingCompanies/></MemoryRouter>)
  const links = screen.getAllByRole('link')
  expect(links).toHaveLength(3)
  expect(links.map(link => link.getAttribute('href'))).toEqual([
    '/company/KO?fiscal_year=2025', '/company/WMT?fiscal_year=2026', '/company/AVGO?fiscal_year=2025',
  ])
  expect(screen.getByText('KO · Balance 2025')).toBeTruthy()
})
test('el filtro de sector conserva únicamente accesos correspondientes a ese sector', () => {
  render(<MemoryRouter><ReadingCompanies sector="technology"/></MemoryRouter>)
  const links = screen.getAllByRole('link')
  expect(links.map(link => link.getAttribute('href'))).toEqual([
    '/company/AVGO?fiscal_year=2025', '/company/CSCO?fiscal_year=2026', '/company/IBM?fiscal_year=2025',
  ])
  expect(screen.queryByText('Coca-Cola')).toBeNull()
})

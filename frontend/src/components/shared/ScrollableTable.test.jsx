import { afterEach, expect, test, vi } from 'vitest'
import { act, cleanup, render, screen } from '@testing-library/react'
import ScrollableTable from './ScrollableTable'

afterEach(()=>{cleanup();vi.unstubAllGlobals()})
test('una tabla ancha anuncia el desplazamiento y se puede enfocar con teclado',()=>{
  let measure
  vi.stubGlobal('ResizeObserver',class{constructor(callback){measure=callback}observe(){}disconnect(){}})
  const {container}=render(<ScrollableTable label="Usuarios y planes"><table><thead><tr><th>Usuario</th></tr></thead><tbody><tr><td>Cuenta local</td></tr></tbody></table></ScrollableTable>)
  const viewport=container.querySelector('.account-table')
  Object.defineProperties(viewport,{clientWidth:{value:300,configurable:true},scrollWidth:{value:900,configurable:true}})
  act(()=>measure())
  const region=screen.getByRole('region',{name:'Usuarios y planes'})
  expect(region.tabIndex).toBe(0)
  expect(document.getElementById(region.getAttribute('aria-describedby')).textContent).toContain('flechas del teclado')
  expect(screen.getByRole('columnheader',{name:'Usuario'})).toBeTruthy()
  Object.defineProperty(viewport,'clientWidth',{value:1000})
  act(()=>measure())
  expect(screen.queryByRole('region')).toBeNull()
  expect(screen.queryByText(/Desliza para ver/)).toBeNull()
})

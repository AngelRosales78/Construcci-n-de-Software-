import React from 'react'
import { afterEach, expect, it } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import AIAllowance from './AIAllowance'
afterEach(cleanup)
const usage={plan:'free',limit:5,remaining:0,resets_at:'2026-11-30T00:00:00-05:00'}
it('muestra el saldo real y la ruta de mejora para una cuenta Free agotada',()=>{
 render(<MemoryRouter><AIAllowance usage={usage}/></MemoryRouter>)
 expect(screen.getByText('0 de 5 consultas disponibles hoy')).toBeTruthy()
 expect(screen.getByRole('link',{name:'Conocer Pro →'}).getAttribute('href')).toBe('/profile/subscription')
})
it('muestra la cuota Pro sin ofrecer otra compra',()=>{
 render(<MemoryRouter><AIAllowance usage={{...usage,plan:'pro',limit:50,remaining:49}} compact/></MemoryRouter>)
 expect(screen.getByText('49 de 50 consultas disponibles hoy')).toBeTruthy()
 expect(screen.queryByRole('link')).toBeNull()
})

import React from 'react'
import {afterEach,expect,it} from 'vitest'
import {cleanup,render,screen} from '@testing-library/react'
import PriceRangeSummary,{priceRangeChange} from './PriceRangeSummary'

afterEach(cleanup)
const history=(first,last)=>[{date:'2024-01-02',price:first},{date:'2024-01-03',price:last}]
it('calcula solo la variación de cierres compatibles y conserva una caída hasta cero',()=>{
 expect(priceRangeChange(history(100,125),['USD'])).toBe(25)
 expect(priceRangeChange(history(100,0),['USD'])).toBe(-100)
 for(const invalid of [null,undefined,'',false,NaN])expect(priceRangeChange(history(invalid,125),['USD'])).toBeNull()
 expect(priceRangeChange(history(0,125),['USD'])).toBeNull()
 expect(priceRangeChange(history(100,125),['USD','PEN'])).toBeNull()
 expect(priceRangeChange(history(100,125),[])).toBeNull()
 expect(priceRangeChange([history(100,125)[0]],['USD'])).toBeNull()
})
it('presenta el rango completo como contexto y no convierte una ausencia en variación cero',()=>{
 render(<PriceRangeSummary history={history(null,125)} currencies={['USD']}/>)
 expect(screen.getByText('No calculable')).toBeTruthy()
 expect(screen.getByText('Sin datos')).toBeTruthy()
 expect(screen.getByText(/El zoom solo acerca el gráfico/)).toBeTruthy()
 expect(screen.queryByText('0.00 %')).toBeNull()
})

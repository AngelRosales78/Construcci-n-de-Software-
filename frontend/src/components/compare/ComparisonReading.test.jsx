import React from 'react'
import {afterEach,expect,it} from 'vitest'
import {cleanup,render,screen} from '@testing-library/react'
import ComparisonReading,{comparisonReading} from './ComparisonReading'

afterEach(cleanup)
it('explica la dirección con una diferencia absoluta sin tratarla como rentabilidad',()=>{
 expect(comparisonReading({status:'available',result:'b',delta:'-12.5'},'AAA','BBB')).toBe('BBB: mayor puntuación · 12.50 puntos de diferencia')
 expect(comparisonReading({status:'available',result:'tie',delta:0},'AAA','BBB')).toBe('Misma puntuación')
 expect(comparisonReading({status:'available',result:'a',delta:null},'AAA','BBB')).toBe('AAA: mayor puntuación')
})
it('no enfrenta notas individuales cuando los periodos no son comparables y agrupa el motivo',()=>{
 const score={status:'available',value:80,display_value:'80,00'}
 const side=ticker=>({ticker,pillars:[{id:'liquidity',score}]})
 render(<ComparisonReading data={{a:side('AAA'),b:side('BBB'),comparisons:[{id:'liquidity',status:'unavailable',result:'a',delta:40,reason:'Cierres incompatibles.'},{id:'growth',status:'unavailable',reason:'Cierres incompatibles.'}]}}/>)
 expect(screen.getByRole('heading',{name:'No podemos comparar estas notas'})).toBeTruthy()
 expect(screen.getAllByText('Cierres incompatibles.')).toHaveLength(1)
 expect(screen.queryByText(/mayor puntuación/)).toBeNull()
 expect(document.querySelector('.comparison-score-track')).toBeNull()
})

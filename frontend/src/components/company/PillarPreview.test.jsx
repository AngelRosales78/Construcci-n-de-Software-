import {afterEach,expect,it} from 'vitest'
import {cleanup,render,screen} from '@testing-library/react'
import PillarPreview from './PillarPreview'
afterEach(cleanup)
const data=metrics=>({pillars:[{id:'liquidity',metrics}]})
const metric={id:'current_ratio',label:'Liquidez corriente',status:'available',display_value:'0,00',unit:'times',period:{end:'2026-06-30'},thresholds:{band:'low'}}
it('muestra un cero real y solo la clasificación entregada por el servidor',()=>{
 render(<PillarPreview pillarId="liquidity" data={data([metric])}/>)
 expect(screen.getByText('0,00')).toBeTruthy()
 expect(screen.getByText('Tramo de atención')).toBeTruthy()
 expect(screen.getByText('30 jun 2026').getAttribute('datetime')).toBe('2026-06-30')
})
it('no fabrica una clasificación aunque la cifra sea grande',()=>{
 render(<PillarPreview pillarId="liquidity" data={data([{...metric,display_value:'100,00',thresholds:null}])}/>)
 expect(screen.getByText('Sin clasificación')).toBeTruthy()
 expect(screen.queryByText('Tramo favorable')).toBeNull()
})
it('distingue un indicador que no aplica de un dato ausente',()=>{
 render(<PillarPreview pillarId="liquidity" data={data([{...metric,status:'not_applicable',explanation:'No aplica a esta actividad.'}])}/>)
 expect(screen.getByText('No aplica')).toBeTruthy()
 expect(screen.queryByText('0,00')).toBeNull()
 expect(screen.getByText('No aplica a esta actividad.')).toBeTruthy()
})
it('puede destacar otra cifra disponible sin atribuirle la etiqueta de la ausente',()=>{
 render(<PillarPreview pillarId="liquidity" data={data([{...metric,status:'unavailable'}, {...metric,id:'quick_ratio',label:'Prueba ácida',display_value:'0,93'}])}/>)
 expect(screen.getByText('Prueba ácida')).toBeTruthy()
 expect(screen.getByText('0,93')).toBeTruthy()
 expect(screen.queryByText('Liquidez corriente')).toBeNull()
})

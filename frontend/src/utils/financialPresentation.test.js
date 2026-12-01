import { expect,it } from 'vitest'
import { formatFinancialDate,formatFinancialNumber } from './financialPresentation'

it('conserva un día de referencia sin convertirlo a la zona horaria del navegador',()=>{
 expect(formatFinancialDate('2024-06-30')).toBe('30 jun 2024')
 expect(formatFinancialDate('2024-06-30T00:00:00Z')).toBe('30 jun 2024')
 expect(formatFinancialDate('2024-02-29')).toBe('29 feb 2024')
 for(const invalid of ['2023-02-29','2024-02-30','2024-99-01','2024-06-30Terror','',null,undefined])expect(formatFinancialDate(invalid)).toBe('Fecha sin informar')
})
it('usa decimales coherentes y distingue cero, ausencia y cantidades pequeñas',()=>{
 expect(formatFinancialNumber(9.93)).toBe('9,93')
 expect(formatFinancialNumber(0)).toBe('0,00')
 expect(formatFinancialNumber(0.0012)).toBe('0,0012')
 expect(formatFinancialNumber(-0.0004)).toBe('-0,0004')
 for(const invalid of [null,undefined,false,''])expect(formatFinancialNumber(invalid)).toBe('Sin datos')
})

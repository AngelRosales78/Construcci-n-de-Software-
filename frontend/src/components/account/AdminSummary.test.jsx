import {afterEach,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen} from '@testing-library/react'
import {MemoryRouter} from 'react-router-dom'
import AdminDashboard from '../AdminDashboard'
import {adminRepository} from '../../models/adminRepository'
vi.mock('../../models/adminRepository',()=>({adminRepository:{summary:vi.fn()}}))
vi.mock('../layout/WorkspaceLayout',()=>({default:({children})=><main>{children}</main>}))
afterEach(()=>{cleanup();vi.resetAllMocks()})
it('un fallo de conexión no se confunde con falta de permisos y permite reintentar',async()=>{
 adminRepository.summary.mockRejectedValueOnce(new Error('Offline')).mockResolvedValueOnce({users:23,companies:504})
 render(<MemoryRouter><AdminDashboard/></MemoryRouter>)
 expect((await screen.findByRole('alert')).textContent).toContain('No se pudo cargar el resumen')
 expect(screen.getByRole('link',{name:/Usuarios y planes/})).toBeTruthy()
 fireEvent.click(screen.getByRole('button',{name:'Reintentar resumen'}))
 await screen.findByText('504')
 expect(screen.queryByRole('alert')).toBeNull()
 expect(adminRepository.summary).toHaveBeenCalledTimes(2)
})

import React from 'react'
import {afterEach,beforeEach,expect,it,vi} from 'vitest'
import {cleanup,fireEvent,render,screen,act} from '@testing-library/react'
import MotionControl from './MotionControl'
import {initMotionPreference,motionStatus} from '../../utils/motionPreference'

let reduced,handlers,dispose
beforeEach(()=>{
 localStorage.clear();delete document.documentElement.dataset.motionPreference;delete document.documentElement.dataset.motionMode
 reduced=true;handlers=new Set()
 vi.stubGlobal('matchMedia',()=>({matches:reduced,addEventListener:(_,fn)=>handlers.add(fn),removeEventListener:(_,fn)=>handlers.delete(fn)}))
 dispose=initMotionPreference()
})
afterEach(()=>{cleanup();dispose();vi.restoreAllMocks();vi.unstubAllGlobals();delete document.documentElement.dataset.motionPreference;delete document.documentElement.dataset.motionMode})

it('respeta la reducción del sistema y permite activar explícitamente las animaciones',()=>{
 render(<MotionControl/>)
 expect(motionStatus().mode).toBe('reduced')
 expect(screen.getByText('Reducidas por el sistema')).toBeTruthy()
 fireEvent.change(screen.getByLabelText('Preferencia de animaciones'),{target:{value:'full'}})
 expect(document.documentElement.dataset.motionMode).toBe('full')
 expect(localStorage.getItem('findscore-motion-preference')).toBe('full')
 expect(screen.queryByText('Reducidas por el sistema')).toBeNull()
})
it('el modo automático sigue los cambios del sistema y la selección reducida se conserva',()=>{
 render(<MotionControl/>)
 act(()=>{reduced=false;handlers.forEach(fn=>fn())})
 expect(document.documentElement.dataset.motionMode).toBe('full')
 fireEvent.change(screen.getByLabelText('Preferencia de animaciones'),{target:{value:'reduced'}})
 act(()=>{reduced=false;handlers.forEach(fn=>fn())})
 expect(document.documentElement.dataset.motionMode).toBe('reduced')
})
it('permite cambiar el movimiento aunque el navegador bloquee guardar preferencias',()=>{
 vi.spyOn(Storage.prototype,'setItem').mockImplementation(()=>{throw new Error('blocked')})
 render(<MotionControl/>)
 fireEvent.change(screen.getByLabelText('Preferencia de animaciones'),{target:{value:'full'}})
 expect(motionStatus().mode).toBe('full')
})

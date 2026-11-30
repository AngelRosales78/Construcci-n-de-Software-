import {useEffect,useId,useRef,useState} from 'react'
import MotionControl from './MotionControl'
import Icon from './Icon'
import {MOTION_EVENT,motionStatus} from '../../utils/motionPreference'

export default function MotionSettings({placement='header'}) {
  const [status,setStatus]=useState(motionStatus),[open,setOpen]=useState(false),[preview,setPreview]=useState(0)
  const root=useRef(null),id=useId()
  useEffect(()=>{const update=event=>setStatus(event.detail || motionStatus());window.addEventListener(MOTION_EVENT,update);return()=>window.removeEventListener(MOTION_EVENT,update)},[])
  useEffect(()=>{
    if(!open)return
    const close=event=>{
      if(event.type==='keydown' && event.key==='Escape'){root.current.open=false;root.current.querySelector('summary').focus()}
      if(event.type==='pointerdown' && !root.current.contains(event.target))root.current.open=false
    }
    document.addEventListener('keydown',close);document.addEventListener('pointerdown',close)
    return()=>{document.removeEventListener('keydown',close);document.removeEventListener('pointerdown',close)}
  },[open])
  return <details ref={root} className={`motion-settings motion-settings--${placement}`} onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary aria-controls={id}><Icon name="motion" size={18}/><span>Movimiento<small>{status.mode==='reduced' ? 'Reducido' : 'Activado'}</small></span></summary>
    <div id={id} className="motion-settings-panel" role="group" aria-label="Ajustes de movimiento">
      <h2>El movimiento, a tu gusto.</h2>
      <p>{status.preference==='auto' && status.mode==='reduced' ? 'Tu navegador solicita menos movimiento. Puedes activar los efectos solo en FINDSCORE.' : 'Elige cómo se muestran las entradas y los efectos al pasar el cursor.'}</p>
      <MotionControl/>
      <div className="motion-preview" aria-hidden="true"><span className={preview>0 ? 'motion-preview-tile is-playing' : 'motion-preview-tile'} key={preview}><Icon name="financials" size={26}/><span>Una empresa</span><Icon name="arrow" size={18}/></span></div>
      <button type="button" disabled={status.mode==='reduced'} onClick={()=>setPreview(value=>value+1)}>Ver efecto</button>
      <small>{status.mode==='reduced' ? 'Selecciona Activadas para ver el movimiento.' : 'La vista previa no cambia tus datos ni tu configuración del sistema.'}</small>
    </div>
  </details>
}

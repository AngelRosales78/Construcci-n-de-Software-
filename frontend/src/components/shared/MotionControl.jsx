import { useEffect,useState } from 'react'
import { MOTION_EVENT,motionStatus,setMotionPreference } from '../../utils/motionPreference'

export default function MotionControl() {
 const [status,setStatus]=useState(motionStatus)
 useEffect(()=>{const update=event=>setStatus(event.detail || motionStatus());window.addEventListener(MOTION_EVENT,update);return()=>window.removeEventListener(MOTION_EVENT,update)},[])
 return <label className="motion-control">Animaciones<select aria-label="Preferencia de animaciones" value={status.preference} onChange={event=>setMotionPreference(event.target.value)}><option value="auto">Automáticas</option><option value="full">Activadas</option><option value="reduced">Reducidas</option></select>{status.preference==='auto' && status.mode==='reduced' && <small>Reducidas por el sistema</small>}</label>
}

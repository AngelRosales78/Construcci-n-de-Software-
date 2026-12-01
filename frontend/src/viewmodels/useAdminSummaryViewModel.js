import { useEffect, useState } from 'react'
import { adminRepository } from '../models/adminRepository'

export function useAdminSummaryViewModel() {
  const [summary, setSummary] = useState(null)
  const [error, setError] = useState('')
  const [attempt,setAttempt]=useState(0)
  useEffect(() => {
    let mounted = true
    setError('');setSummary(null)
    adminRepository.summary().then(data => mounted && setSummary(data))
      .catch(error => mounted && setError(error.response?.status===403 ? 'Se necesita una cuenta de administrador para acceder.' : 'No se pudo cargar el resumen. Puedes reintentar; los accesos de gestión siguen disponibles.'))
    return () => { mounted = false }
  }, [attempt])
  return { summary, error, retry:()=>setAttempt(value=>value+1) }
}

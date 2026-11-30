import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { adminRepository } from '../models/adminRepository'
import { currentOwner, errorMessage } from '../models/sprint3Repository'
import { useRemoteResource } from './useRemoteResource'

export function useMonitoringViewModel() {
  const today = new Date().toLocaleDateString('en-CA')
  const [params,setParams]=useSearchParams()
  const selected=params.get('section')
  const section=['ai','ai-limits','plans','budgets','subscriptions','errors'].includes(selected) ? selected : 'ai'
  const [start, setStart] = useState(today.slice(0, 7) + '-01')
  const [end, setEnd] = useState(today)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [level, setLevel] = useState('all')
  const [page, setPage] = useState(1)
  const [pending, setPending] = useState(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [logId, setLogId] = useState(null)
  const [policyDraft,setPolicyDraft]=useState(null)
  const log = useRemoteResource(logId ? `/admin/monitoring/errors/${logId}/` : null, Boolean(logId))
  const suffix = section === 'ai' ? `?${new URLSearchParams({ start, end })}`
    : section === 'subscriptions' ? `?${new URLSearchParams({ month })}`
      : section === 'errors' ? `?${new URLSearchParams({ level, page })}` : ''
  const resource = useRemoteResource(`/admin/monitoring/${section}/${suffix}`)
  useEffect(()=>{if(section==='ai-limits' && resource.data?.unit==='generated_answers')setPolicyDraft({free:resource.data.free,pro:resource.data.pro,version:resource.data.version})},[section,resource.data])
  const saveAILimits=async event=>{
    event.preventDefault()
    if(!policyDraft || busy)return
    const owner=currentOwner()
    setBusy(true);setError('');setMessage('')
    try {
      await adminRepository.updateAILimits({...policyDraft,free:Number(policyDraft.free),pro:Number(policyDraft.pro)})
      if(owner!==currentOwner())return
      setMessage('Límites guardados. El uso de hoy se conserva; no se reinician las consultas.');resource.reload()
    } catch(failure) {if(owner===currentOwner())setError(failure.response?.status===409 ? 'Otra persona cambió los límites. Actualiza esta sección antes de guardar.' : errorMessage(failure))}
    finally {if(owner===currentOwner())setBusy(false)}
  }
  const saveBudget = async event => {
    event.preventDefault()
    if (!pending || busy) return
    const owner = currentOwner()
    setBusy(true); setError(''); setMessage('')
    try {
      await adminRepository.updateBudget(pending.provider, { version: pending.version, daily_limit: Number(pending.limit), reset_timezone: pending.timezone })
      if (owner !== currentOwner()) return
      setPending(null); setMessage('Presupuesto actualizado.'); resource.reload()
    } catch (failure) { if (owner === currentOwner()) setError(errorMessage(failure)) }
    finally { if (owner === currentOwner()) setBusy(false) }
  }
  return { section, choose: id => { setParams({section:id}); setPage(1); setPending(null); setLogId(null); setError(''); setMessage('') },
    policyDraft,setPolicyDraft,saveAILimits,
    log, logId, setLogId,
    start, setStart, end, setEnd, month, setMonth, level, setLevel: value => { setLevel(value); setPage(1) },
    page, setPage, pending, setPending, busy, message, error, saveBudget, resource }
}

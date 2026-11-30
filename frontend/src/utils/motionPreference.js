export const MOTION_EVENT='findscore-motion-change'
const KEY='findscore-motion-preference'
const valid=value=>['auto','full','reduced'].includes(value) ? value : 'auto'

export function motionStatus() {
  let saved='auto'
  try {saved=localStorage.getItem(KEY) || 'auto'}catch { /* Optional device preference. */ }
  const preference=valid(document.documentElement.dataset.motionPreference || saved)
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false
  return {preference,mode:preference==='full' ? 'full' : preference==='reduced' || reduced ? 'reduced' : 'full'}
}
function apply(preference) {
  document.documentElement.dataset.motionPreference=valid(preference)
  const status=motionStatus()
  document.documentElement.dataset.motionMode=status.mode
  window.dispatchEvent(new CustomEvent(MOTION_EVENT,{detail:status}))
}
export function setMotionPreference(value) {
  const preference=valid(value)
  try {localStorage.setItem(KEY,preference)}catch { /* Motion still works for this page. */ }
  apply(preference)
}
export function initMotionPreference() {
  apply(motionStatus().preference)
  const media=window.matchMedia?.('(prefers-reduced-motion: reduce)')
  const refresh=()=>apply(motionStatus().preference)
  const storage=event=>{if(event.key===KEY)apply(valid(event.newValue))}
  media?.addEventListener?.('change',refresh)
  window.addEventListener('storage',storage)
  return ()=>{media?.removeEventListener?.('change',refresh);window.removeEventListener('storage',storage)}
}
export const isMotionReduced=()=>motionStatus().mode==='reduced'

import { useEffect, useRef } from 'react'

export function usePageMotion(pathname) {
  const root=useRef(null)
  useEffect(()=>{
    const element=root.current
    if(!element || !window.IntersectionObserver || !window.matchMedia)return
    const preference=window.matchMedia('(prefers-reduced-motion: reduce)'),seen=new WeakSet()
    let frame
    const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.dataset.motion='shown';reveal.unobserve(entry.target)}
    }),{threshold:0.08})
    const scan=()=>{
      if(preference.matches)return
      element.querySelectorAll('.sector-tile,.company-card-wrapper,.company-explore-grid article,.metric-card,.admin-destinations > a,.ai-policy-panel,.assistant-turn').forEach((target,index)=>{
        if(seen.has(target))return
        seen.add(target);target.style.setProperty('--reveal-delay',`${(index%4)*65}ms`)
        target.dataset.motion='pending';reveal.observe(target)
      })
    }
    const changes=new MutationObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(scan)})
    changes.observe(element,{childList:true,subtree:true})
    const reduce=()=>{if(preference.matches){element.querySelectorAll('[data-motion]').forEach(target=>{target.dataset.motion='shown'});reveal.disconnect()}else scan()}
    preference.addEventListener('change',reduce);scan()
    return()=>{cancelAnimationFrame(frame);changes.disconnect();reveal.disconnect();preference.removeEventListener('change',reduce);element.querySelectorAll('[data-motion]').forEach(target=>delete target.dataset.motion)}
  },[pathname])
  return root
}

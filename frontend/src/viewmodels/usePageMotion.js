import { useEffect, useRef } from 'react'
import {isMotionReduced,MOTION_EVENT} from '../utils/motionPreference'

export function usePageMotion(pathname) {
  const root=useRef(null)
  useEffect(()=>{
    const element=root.current
    if(!element || !window.IntersectionObserver || !window.matchMedia)return
    const seen=new WeakSet()
    let frame
    const reveal=new IntersectionObserver(entries=>entries.forEach(entry=>{
      if(entry.isIntersecting){entry.target.dataset.motion='shown';reveal.unobserve(entry.target)}
    }),{threshold:0.08})
    const scan=()=>{
      if(isMotionReduced())return
      element.querySelectorAll('.page-heading,.sector-tile,.company-card-wrapper,.company-explore-grid article,.metric-card,.admin-destinations > a,.admin-summary,.ai-policy-panel,.monitoring-stats > article,.assistant-turn,.plan-card,.checkout-review,.sprint3-panel,.home-purpose-strip > article,.alerts-explainer,.alerts-steps > li,.favorites-list > li,.comparison-selectors > div,.notification-preferences').forEach((target,index)=>{
        if(seen.has(target))return
        seen.add(target);target.style.setProperty('--reveal-delay',`${(index%4)*65}ms`)
        target.dataset.motion='pending';reveal.observe(target)
      })
    }
    const changes=new MutationObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(scan)})
    changes.observe(element,{childList:true,subtree:true})
    const reduce=()=>{if(isMotionReduced()){element.querySelectorAll('[data-motion]').forEach(target=>{target.dataset.motion='shown'});reveal.disconnect()}else scan()}
    window.addEventListener(MOTION_EVENT,reduce);scan()
    return()=>{cancelAnimationFrame(frame);changes.disconnect();reveal.disconnect();window.removeEventListener(MOTION_EVENT,reduce);element.querySelectorAll('[data-motion]').forEach(target=>delete target.dataset.motion)}
  },[pathname])
  return root
}

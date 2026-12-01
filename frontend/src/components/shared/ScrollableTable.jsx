import { useEffect, useId, useRef, useState } from 'react'
import './scrollable-table.css'

export default function ScrollableTable({ children, label, className = 'account-table' }) {
  const viewport = useRef(null)
  const hint = useId()
  const [overflow, setOverflow] = useState(false)
  useEffect(() => {
    const element = viewport.current
    const measure = () => setOverflow(element.scrollWidth > element.clientWidth + 1)
    measure()
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null
    observer?.observe(element)
    if (element.firstElementChild) observer?.observe(element.firstElementChild)
    window.addEventListener('resize', measure)
    return () => { observer?.disconnect(); window.removeEventListener('resize', measure) }
  }, [children])
  return <div className="table-viewport">
    {overflow && <p className="table-scroll-hint" id={hint}>Desliza para ver todas las columnas. También puedes usar las flechas del teclado.</p>}
    <div ref={viewport} className={className} role={overflow ? 'region' : undefined}
      aria-label={overflow ? label : undefined} aria-describedby={overflow ? hint : undefined}
      tabIndex={overflow ? 0 : undefined}>{children}</div>
  </div>
}

import { Link, useLocation } from 'react-router-dom'
import { useEffect, useRef, useState } from 'react'
import { useSessionViewModel } from '../../viewmodels/useSessionViewModel'
import NotificationBell from '../notifications/NotificationBell'
import BrandMark from './BrandMark'
import AssistantLauncher from '../company/AssistantLauncher'
import Icon from '../shared/Icon'
import {openAssistant} from '../../utils/assistantEvents'
import {usePageMotion} from '../../viewmodels/usePageMotion'
import MotionControl from '../shared/MotionControl'
import MotionSettings from '../shared/MotionSettings'

export default function WorkspaceLayout({ children }) {
  const { pathname } = useLocation()
  const motionRoot=usePageMotion(pathname)
  const pageLabel = pathname.startsWith('/admin-panel') ? 'Administración' : pathname.startsWith('/company/') ? 'Ficha de empresa' : ({'/dashboard':'Inicio','/search':'Explorar empresas','/favorites':'Favoritos','/compare':'Comparar','/notifications':'Alertas de empresas','/profile':'Mi perfil','/profile/subscription':'Mi suscripción','/profile/notifications':'Preferencias de alertas'}[pathname] || 'Tu espacio')
  const { name, role, avatarUrl, leaving, logout } = useSessionViewModel()
  const [menuOpen, setMenuOpen] = useState(false)
  const sidebar = useRef(null)
  useEffect(() => { setMenuOpen(false) }, [pathname])
  useEffect(() => { document.title = `${pageLabel} · FINDSCORE` }, [pageLabel])
  useEffect(() => {
    if (!menuOpen) return
    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    const links = () => [...sidebar.current.querySelectorAll('a[href],button:not(:disabled),summary,select:not(:disabled)')].filter(element=>element.getClientRects().length)
    document.body.style.overflow = 'hidden'
    links()[0]?.focus()
    const keyboard = event => {
      if (event.key === 'Escape') {
        event.preventDefault()
        const settings=sidebar.current.querySelector('.motion-settings[open]')
        if(settings){settings.open=false;settings.querySelector('summary')?.focus();return}
        setMenuOpen(false)
      }
      if (event.key !== 'Tab') return
      const items = links(), first = items[0], last = items.at(-1)
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus() }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus() }
    }
    const desktop = window.matchMedia('(min-width: 761px)')
    const resize = () => { if (desktop.matches) setMenuOpen(false) }
    document.addEventListener('keydown', keyboard)
    desktop.addEventListener('change', resize)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', keyboard)
      desktop.removeEventListener('change', resize)
      previousFocus?.focus()
    }
  }, [menuOpen])
  return <div className={`workspace-shell${pathname.startsWith('/admin-panel') ? ' workspace-admin' : ''}`}>
    <a className="skip-link" href="#workspace-content">Ir al contenido</a>
    {menuOpen && <button className="navigation-backdrop" aria-label="Cerrar navegación" onClick={() => setMenuOpen(false)} />}
    <aside ref={sidebar} className={`workspace-sidebar ${menuOpen ? 'is-open' : ''}`} id="primary-sidebar">
      <Link to="/search" className="workspace-brand" aria-label="FINDSCORE · Explorar empresas">
        <BrandMark />
        <span><strong>FINDSCORE</strong><small>EMPRESAS EN PALABRAS CLARAS</small></span>
      </Link>
      <nav aria-label="Navegación principal">
        <Link to="/dashboard" aria-label="Inicio" aria-current={pathname === '/dashboard' ? 'page' : undefined}><Icon name="overview"/>Inicio</Link>
        <Link to="/search" aria-label="Explorar empresas" aria-current={pathname === '/search' || pathname.startsWith('/company/') ? 'page' : undefined}><Icon name="search"/>Explorar empresas</Link>
        <Link to="/favorites" aria-label="Favoritos" aria-current={pathname === '/favorites' ? 'page' : undefined}><Icon name="bookmark"/>Favoritos</Link>
        <Link to="/compare" aria-label="Comparar" aria-current={pathname === '/compare' ? 'page' : undefined}><Icon name="simulation"/>Comparar</Link>
        <Link to="/notifications" aria-label="Alertas de tus empresas" aria-current={pathname === '/notifications' ? 'page' : undefined}><Icon name="bell"/>Alertas de empresas</Link>
        <button type="button" className="sidebar-assistant" aria-haspopup="dialog" onClick={()=>{setMenuOpen(false);openAssistant()}}><Icon name="chat"/>Asistente IA</button>
        {role === 'admin' && <><span className="navigation-caption">ADMINISTRACIÓN</span><Link className="admin-nav-entry" to="/admin-panel" aria-current={pathname==='/admin-panel' ? 'page' : undefined}><Icon name="overview"/>Panel de control</Link><Link to="/admin-panel/users" aria-current={pathname==='/admin-panel/users' ? 'page' : undefined}>Usuarios y planes</Link><Link to="/admin-panel/companies" aria-current={pathname==='/admin-panel/companies' ? 'page' : undefined}>Empresas y datos</Link><Link to="/admin-panel/monitoring?section=ai-limits" aria-current={pathname==='/admin-panel/monitoring' ? 'page' : undefined}>Consumo y límites IA</Link></>}
        <MotionSettings placement="sidebar"/>
        <span className="navigation-caption">TU CUENTA</span>
        <Link to="/profile/subscription" aria-label="Mi suscripción" aria-current={pathname === '/profile/subscription' ? 'page' : undefined}>Mi suscripción</Link>
        <Link to="/profile" aria-label="Mi perfil" aria-current={pathname === '/profile' ? 'page' : undefined}>Mi perfil</Link>
      </nav>
      <div className="sidebar-note"><Icon name="pillars"/><p>Entender viene primero.<small>Cada resultado conserva su fecha y su fuente.</small></p></div>
    </aside>
    <header className="workspace-header">
      <MotionSettings/>
      <div className="workspace-heading"><button className="navigation-toggle" aria-label="Abrir navegación" aria-expanded={menuOpen} aria-controls="primary-sidebar" onClick={() => setMenuOpen(!menuOpen)}>☰</button><span>FINDSCORE</span><small>{pageLabel}</small></div>
      <div className="workspace-account"><button type="button" className="mobile-ai-trigger" aria-label="Abrir asistente IA" aria-haspopup="dialog" onClick={()=>openAssistant()}><Icon name="chat" size={18}/><span className="assistant-trigger-label">Asistente <b>IA</b></span></button><Link className="account-identity" to="/profile"><span className="account-avatar" aria-hidden="true">{avatarUrl ? <img src={avatarUrl} alt="" style={{width:36,height:36,borderRadius:'50%',objectFit:'cover'}} /> : name.slice(0, 1).toUpperCase()}</span><span className="account-name">{name}</span></Link>
        {role==='admin' && <Link className="admin-header-link" to="/admin-panel" aria-label="Abrir administración">Administrar →</Link>}<NotificationBell />
        <button className="logout-button" aria-label={leaving ? 'Cerrando…' : 'Cerrar Sesión'} onClick={logout} disabled={leaving}>
          <span className="logout-label">{leaving ? 'Cerrando…' : 'Cerrar Sesión'}</span>
          <svg className="logout-icon" width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4H4v16h5m6-12 4 4-4 4m-6-4h10" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
      </div>
    </header>
    <main ref={motionRoot} id="workspace-content" className="workspace-content" tabIndex={-1}><div className="workspace-page" key={pathname}>{children}</div></main>
    <AssistantLauncher floating={false} />
    <footer className="workspace-footer"><span>FINDSCORE <b> / </b> EMPRESAS EN PALABRAS CLARAS</span><MotionControl/><span>Cada resultado conserva su fecha y su fuente.</span></footer>
  </div>
}

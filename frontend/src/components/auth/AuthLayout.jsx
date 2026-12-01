import BrandMark from '../layout/BrandMark'
import Icon from '../shared/Icon'
import MotionControl from '../shared/MotionControl'
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

export default function AuthLayout({ children, large = false }) {
  const { pathname } = useLocation()
  useEffect(() => {
    const title = {'/login':'Iniciar sesión','/register':'Crear cuenta','/forgot-password':'Recuperar acceso','/reset-password':'Restablecer contraseña'}[pathname] || 'Acceso'
    document.title = `${title} · FINDSCORE`
  }, [pathname])
  return <div className={`auth-container auth-layout${large ? ' auth-layout-register' : ''}`}>
    <aside className="auth-editorial" aria-label="FINDSCORE">
      <div className="auth-wordmark"><BrandMark /><span>FINDSCORE <small>EMPRESAS EN PALABRAS CLARAS</small></span></div>
      <div className="auth-editorial-story">
        <p className="editorial-kicker">TU PUNTO DE PARTIDA</p>
        <h2>Las empresas,<br /><em>en palabras claras.</em></h2>
        <p>Conoce sus finanzas y pregunta lo que no entiendas.</p>
        <ul className="auth-highlights"><li><Icon name="search"/><span>Explora empresas que conoces</span></li><li><Icon name="pillars"/><span>Entiende qué dicen sus cifras</span></li><li><Icon name="chat"/><span>Resuelve tus dudas con IA</span></li></ul>
      </div>
      <div className="auth-editorial-footer"><span>Entender viene primero.</span><span>Fuentes y fechas a la vista.</span></div>
    </aside>
    <div className="auth-form-region">
      <div className={`auth-card${large ? ' auth-card--large' : ''}`}>{children}</div>
      <div className="auth-footnote"><span>FINDSCORE · Información financiera con contexto.</span><MotionControl/></div>
    </div>
  </div>
}

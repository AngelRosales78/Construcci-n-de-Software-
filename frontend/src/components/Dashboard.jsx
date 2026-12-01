import {Link,useNavigate} from 'react-router-dom'
import {useRef,useState} from 'react'
import WorkspaceLayout from './layout/WorkspaceLayout'
import RecentCompanies from './RecentCompanies'
import SectorExplorer from './search/SectorExplorer'
import CompanyMark from './shared/CompanyMark'
import Icon from './shared/Icon'
import AskAI from './shared/AskAI'
import {readingCompanies,readingCompanyUrl} from '../data/readingCompanies'
import {isMotionReduced} from '../utils/motionPreference'

export default function Dashboard() {
  const navigate=useNavigate(),guide=useRef(null)
  const [query,setQuery]=useState('')
  const startGuide=()=>{guide.current?.focus({preventScroll:true});guide.current?.scrollIntoView({behavior:isMotionReduced() ? 'auto' : 'smooth',block:'center'})}
  return <WorkspaceLayout>
    <section className="clarity-hero">
      <div className="clarity-hero-copy"><p className="section-eyebrow">FINANZAS QUE PUEDES ENTENDER</p><h1>Detrás de cada cifra,<br/><span>hay una empresa.</span></h1><p>Busca una empresa, entiende su balance y pregunta a la IA qué significa cada resultado.</p>
        <form className="hero-search" onSubmit={event=>{event.preventDefault();navigate('/search'+(query.trim()?`?q=${encodeURIComponent(query.trim())}`:''))}}><label htmlFor="home-company-search">¿Qué empresa quieres conocer?</label><div><Icon name="search"/><input id="home-company-search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Por ejemplo: Coca-Cola o KO" maxLength={100}/><button className="primary-action" type="submit">Explorar empresas <span aria-hidden="true">→</span></button></div></form>
        <div className="hero-starters"><span>Empieza con una conocida</span>{readingCompanies.slice(0,3).map(company=><Link key={company.ticker} to={readingCompanyUrl(company)}><CompanyMark company={company}/>{company.name}</Link>)}</div>
        <div className="hero-guidance"><button type="button" aria-controls="home-start-guide" onClick={startGuide}>Soy nuevo, ¿cómo empiezo? <span aria-hidden="true">↓</span></button></div>
      </div>
      <figure className="hero-company-image"><img src="/editorial-images/architecture.jpg" alt="Edificios de oficinas vistos desde la calle" width="640" height="700" fetchPriority="high"/><figcaption><span>EL NEGOCIO ANTES QUE EL NÚMERO</span><strong>Conoce qué hay<br/>detrás de las empresas.</strong><p>Datos históricos · Fuentes consultables</p></figcaption><div className="hero-image-tag"><Icon name="pillars"/><span>Entiende el balance.<br/><strong>Forma tu propia lectura.</strong></span></div></figure>
    </section>
    <section ref={guide} tabIndex={-1} id="home-start-guide" className="first-reading" aria-labelledby="first-reading-title"><div className="first-reading-heading"><p className="section-eyebrow">TU PRIMERA LECTURA</p><h2 id="first-reading-title">De la empresa a las cifras.</h2><p>Puedes empezar por cualquiera de estos pasos.</p></div><ol><li><span className="reading-step-number">01</span><h3>Conoce el negocio</h3><p>Elige una empresa y descubre a qué se dedica.</p><Link to="/search">Elegir una empresa <Icon name="arrow" size={17}/></Link></li><li><span className="reading-step-number">02</span><h3>Entiende su balance</h3><p>Lee qué mide el puntaje y revisa sus fechas.</p><Link to="/company/KO?fiscal_year=2025">Ver un ejemplo: Coca-Cola <Icon name="arrow" size={17}/></Link></li><li><span className="reading-step-number">03</span><h3>Resuelve una duda</h3><p>Pregunta por una cifra usando los datos de esa empresa.</p><AskAI ticker="KO" year={2025}>Abrir conversación sobre KO</AskAI></li></ol></section>
    <SectorExplorer/>
    <section className="home-alert-invitation"><span className="home-alert-icon"><Icon name="bell" size={28}/></span><div><h2>Sigue las empresas que te interesan.</h2><p>Guárdalas en favoritos y recibe una alerta cuando cambie su clasificación Altman-Z tras actualizar un balance.</p></div><Link to="/notifications">Cómo funcionan las alertas →</Link></section>
    <RecentCompanies/>
  </WorkspaceLayout>
}

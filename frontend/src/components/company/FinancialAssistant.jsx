import { useLayoutEffect,useId,useRef } from 'react'
import { useFinancialAssistantViewModel } from '../../viewmodels/useFinancialAssistantViewModel'
import './financial-assistant.css'
import PendingState from '../shared/PendingState'
import Icon from '../shared/Icon'
import AIAllowance from '../shared/AIAllowance'
import { formatFinancialDate } from '../../utils/financialPresentation'

function Sources({ sources=[] }) {
  return sources.length>0 && <div className="assistant-sources" aria-label="Fuentes de esta explicación">{sources.map((source,index)=><a key={`${source.url}-${source.period}-${index}`} href={source.url} target="_blank" rel="noreferrer">{source.label}{source.period && ` · ${formatFinancialDate(source.period)}`}</a>)}</div>
}

function EvidenceCard({ fact }) {
  return <article className={`assistant-fact assistant-fact-${fact.kind}`}>
    <h4>{fact.title}</h4>{fact.comparison_values?.length ? <div className="assistant-comparison-values">{fact.comparison_values.map(item=><span key={item.ticker}><small>{item.ticker}</small><strong>{item.value}</strong></span>)}</div> : <strong className="assistant-value">{fact.value}</strong>}
    {fact.period?.end && <p className="assistant-date">{fact.period.start && `${formatFinancialDate(fact.period.start)} → `}<time dateTime={fact.period.end}>{formatFinancialDate(fact.period.end)}</time></p>}
    {fact.periods && !fact.period?.end && <p className="assistant-date">{Object.entries(fact.periods).map(([ticker,period])=>`${ticker}: ${formatFinancialDate(period.start,'Inicio sin verificar')} → ${formatFinancialDate(period.end,'Sin cierre')}`).join(' · ')}</p>}
    <p>{fact.meaning}</p><p className="assistant-limit"><strong>Ten en cuenta:</strong> {fact.limit}</p>
    <Sources sources={fact.sources}/>
  </article>
}

function Answer({ response,chat=false,answerRef }) {
  const periodNote=Object.hasOwn(response.answer,'period_note') ? response.answer.period_note : response.period_note
  const cards=response.answer.cards || []
  const cited=cards.filter(fact=>!response.answer.evidence_ids || response.answer.evidence_ids.includes(fact.id))
  const sources=cited.flatMap(fact=>fact.sources || []).filter((source,index,all)=>all.findIndex(other=>other.url===source.url && other.period===source.period)===index)
  const dateGroups=cited.flatMap(fact=>fact.period?.end ? [{date:fact.period.end,label:fact.title}] :
    Object.entries(fact.periods || {}).filter(([,period])=>period?.end).map(([ticker,period])=>({date:period.end,label:ticker})))
    .reduce((groups,item)=>{(groups[item.date] ||= new Set()).add(item.label);return groups},{})
  const dates=Object.entries(dateGroups)
  const messages=response.answer.messages?.length ? response.answer.messages : cards.slice(0,2).map(fact=>`${fact.title}: ${fact.value}. ${fact.meaning}`)
  return <div className="assistant-answer" ref={answerRef}>
    {!chat && <p className="assistant-answer-context">{response.tickers.join(' y ')} · Ejercicio {response.fiscal_year} · {response.generation_mode==='conversational_ai' ? 'Explicación de IA con evidencias' : response.generation_mode==='local_ai_evidence_routing' ? 'IA con datos de esta pantalla' : response.generation_mode==='context_guard' ? 'Límite del contexto abierto' : 'Lectura calculada'}</p>}
    {chat && <span className="assistant-speaker">FINDSCORE {response.generation_mode==='conversational_ai' ? '· IA' : ''}</span>}
    {chat && dates.length>0 && <p className="assistant-cited-dates">Referencias usadas · {dates.map(([date,labels],index)=><span key={date}>{index>0 && ' · '}{dates.length>1 && `${[...labels].join(', ')}: `}<time dateTime={date} title={date}>{formatFinancialDate(date)}</time></span>)}</p>}
    {chat && !dates.length && cited.some(fact=>fact.status==='available' || fact.value) && <p className="assistant-cited-dates">Fecha de referencia sin informar.</p>}
    {response.generation_mode==='rules' && <p className="assistant-cited-dates">Lectura de indicadores · Sin consumo de consultas de IA.</p>}
    {messages.map((message,index)=><p className={`assistant-message${index===0 ? ' assistant-message-lead' : ''}`} key={index}>{message}</p>)}
    {!!response.answer.examples?.length && <section className="assistant-illustrations" aria-label="Ejemplos ilustrativos"><h4>Un ejemplo para entenderlo</h4><p>Estas cifras son ficticias; no describen a {response.tickers.join(' ni a ')}.</p>{response.answer.examples.map((example,index)=><p className="assistant-example" key={index}>{example}</p>)}</section>}
    {chat && sources.length>0 && <Sources sources={sources}/>}
    {chat && cards.length>0 ? <details className="assistant-evidence"><summary>Ver cifras y fuentes disponibles ({cards.length})</summary><div className="assistant-answer-cards">{cards.map(fact=><EvidenceCard key={fact.id} fact={fact}/>)}</div></details>
      : !chat && <div className="assistant-answer-cards">{cards.map(fact=><EvidenceCard key={fact.id} fact={fact}/>)}</div>}
    {periodNote && <p className="assistant-period-note">{periodNote}</p>}
  </div>
}

export default function FinancialAssistant({ a, b, year, deferred=false,initialMode='question',initialQuestion='' }) {
  const vm=useFinancialAssistantViewModel({a,b,year,deferred,initialMode,initialQuestion})
  year=year || vm.meta?.fiscal_year
  const id=useId()
  const conversation=useRef(null),latestAnswer=useRef(null),seenTurns=useRef(0),stickToBottom=useRef(true)
  useLayoutEffect(()=>{
    const log=conversation.current
    if(!log)return
    if(!vm.turns.length && vm.busy!=='question'){seenTurns.current=0;log.scrollTop=0;return}
    if(vm.turns.length>seenTurns.current){
      seenTurns.current=vm.turns.length
      if(stickToBottom.current && latestAnswer.current){
        log.scrollTop=Math.max(0,log.scrollTop+latestAnswer.current.getBoundingClientRect().top-log.getBoundingClientRect().top-8)
      }
    } else if(vm.busy==='question' && stickToBottom.current)log.scrollTop=log.scrollHeight
  },[vm.turns,vm.busy])
  const ask=question=>{stickToBottom.current=true;vm.ask(question)}
  const modes=[['question','Preguntar','chat'],['summary','Lectura rápida','analysis'],...(!b ? [['changes','Cambios entre años','simulation'],['learn','Aprender','document']] : [])]
  return <section className={`financial-assistant${b ? ' financial-assistant-comparison' : ''}${vm.mode==='question' ? ' is-chat' : ''}`} aria-labelledby={`${id}-title`}>
    <div className="assistant-heading"><div><p className="section-eyebrow">ENTIENDE ANTES DE CONCLUIR</p><h2 id={`${id}-title`}>{b ? 'Entiende la comparación' : 'Tu asistente financiero'}</h2><p>{a}{b && ` y ${b}`} · {year || 'Último ejercicio disponible'}</p></div><span className="assistant-context-badge">{b ? 'Dos empresas' : 'Una empresa'} · Contexto acotado</span></div>
    {!vm.meta && !vm.busy && !vm.error && <button type="button" className="primary-action" onClick={vm.load}>Abrir asistente</button>}
    {vm.busy && vm.busy!=='question' && <PendingState className="assistant-loading">{vm.busy==='summary' ? 'Preparando una lectura de las cifras…' : 'Consultando los datos…'}</PendingState>}
    {vm.error && <div className="assistant-error" role="alert"><p>{vm.error}</p><button type="button" onClick={vm.retry} disabled={!!vm.busy}>Reintentar consulta</button></div>}
    {vm.meta && <>
      <nav className="assistant-primary-tabs assistant-tool-navigation" aria-label="Herramientas del asistente">{modes.map(([mode,label,icon])=><button type="button" key={mode} aria-pressed={vm.mode===mode} aria-controls={`${id}-${mode}`} onClick={()=>vm.setMode(mode)}><Icon name={icon} size={16}/>{label}</button>)}</nav>
      {vm.mode==='summary' && <div id={`${id}-summary`}>
        <p className="assistant-section-intro">Lectura automática de los datos disponibles. Las clasificaciones siguen las reglas académicas del proyecto.</p>
        <div className="assistant-overview">{vm.meta.overview.map(group=><section key={group.id} className={`assistant-overview-group assistant-overview-${group.id}`}><h3>{group.title}</h3>{group.message && <p>{group.message}</p>}{group.facts.map(fact=><EvidenceCard key={fact.id} fact={fact}/>)}</section>)}</div>
        <button type="button" className="primary-action" onClick={vm.summarize} disabled={!!vm.busy}>Pedir lectura de IA</button>
        {vm.summary && <Answer response={vm.summary}/>}
      </div>}
      {vm.mode==='question' && <div id={`${id}-question`} className="assistant-chat">
        <div className="assistant-question-heading"><h3>Hablemos de {b ? `${a} y ${b}` : a}</h3></div>
        <div ref={conversation} className="assistant-conversation" role="log" aria-label="Conversación financiera" aria-live="polite" aria-busy={vm.busy==='question'} onScroll={()=>{const el=conversation.current;stickToBottom.current=el.scrollHeight-el.scrollTop-el.clientHeight<60}}>
          {!vm.turns.length && vm.busy!=='question' && <div className="assistant-chat-welcome"><span className="assistant-welcome-mark"><Icon name="chat" size={29}/></span><p className="assistant-welcome-eyebrow">TU ESPACIO PARA PREGUNTAR</p><h3>Las cifras, en palabras claras.</h3><p>Pregunta por sus deudas, su liquidez o el significado de un puntaje.</p><div className="assistant-suggestions" aria-label="Preguntas sugeridas">{vm.meta.suggestions.slice(0,3).map((question,index)=><button type="button" key={question} onClick={()=>ask(question)} disabled={!!vm.busy}><span className="assistant-suggestion-label"><Icon name={['analysis','financials','pillars'][index]} size={20}/><span>{question}</span></span><span aria-hidden="true">→</span></button>)}</div></div>}
          {vm.turns.map((turn,index)=><article className="assistant-turn" key={index}><h4 className="assistant-user-question"><span>Tú</span>{turn.question}</h4><Answer response={turn.response} chat answerRef={index===vm.turns.length-1 ? latestAnswer : undefined}/>{index===vm.turns.length-1 && turn.response.answer.cards?.length>0 && <div className="assistant-followups" role="group" aria-label="Continuar la conversación">{turn.response.answer.cards.some(fact=>fact.status==='available') ? <><button type="button" disabled={!!vm.busy} onClick={()=>ask('No entiendo')}>Más sencillo</button><button type="button" disabled={!!vm.busy} onClick={()=>ask('Dame un ejemplo')}>Dame un ejemplo</button><button type="button" disabled={!!vm.busy} onClick={()=>ask('¿Qué información falta?')}>¿Qué información falta?</button></> : <button type="button" disabled={!!vm.busy} onClick={()=>vm.setMode('summary')}>Ver cifras disponibles</button>}</div>}</article>)}
          {vm.busy==='question' && <article className="assistant-turn assistant-pending-turn"><h4 className="assistant-user-question"><span>Tú</span>{vm.draft}</h4><PendingState className="assistant-loading">Preparando una respuesta con los datos de {b ? `${a} y ${b}` : a}…</PendingState></article>}
        </div>
        {vm.notice && <p className="assistant-stop-notice" role="status">{vm.notice}</p>}
        <form className="assistant-question-form" onSubmit={event=>{event.preventDefault();ask(vm.draft)}}>
          <AIAllowance usage={vm.meta.ai_usage} compact/>
          <label htmlFor={`${id}-question-input`}>Tu pregunta</label><textarea id={`${id}-question-input`} value={vm.draft} onChange={event=>vm.setDraft(event.target.value)} onKeyDown={event=>{if(event.key==='Enter' && !event.shiftKey && !event.nativeEvent.isComposing){event.preventDefault();ask(vm.draft)}}} maxLength={600} rows={1} placeholder="Escribe aquí lo que quieras entender…" disabled={!!vm.busy}/>
          <div><small>{vm.draft.length}/600<span className="assistant-keyboard-hint"> · Enter para enviar · Mayús+Enter para otra línea</span></small>{vm.turns.length>0 && <button type="button" className="assistant-reset" aria-label="Reiniciar conversación" onClick={vm.reset} disabled={!!vm.busy}>Reiniciar</button>}{vm.busy==='question' ? <button key="stop" type="button" onClick={()=>vm.stop()}>Detener espera</button> : <button key="send" className="primary-action" type="submit" disabled={!!vm.busy || !vm.draft.trim()}>Enviar pregunta <Icon name="arrow" size={18}/></button>}</div>
        </form>
      </div>}
      {vm.mode==='changes' && <div id={`${id}-changes`}>
        <h3>Qué cambió entre dos ejercicios</h3><p>Compara indicadores calculados con periodos compatibles. Un cambio no demuestra su causa.</p>
        <form className="assistant-years" onSubmit={event=>{event.preventDefault();vm.compareYears()}}><label>Ejercicio anterior<select aria-label="Ejercicio anterior" value={vm.fromYear} onChange={event=>vm.setFromYear(event.target.value)} disabled={!!vm.busy}><option value="">Selecciona un año</option>{vm.meta.available_years.filter(value=>value<Number(year)).map(value=><option key={value} value={value}>{value}</option>)}</select></label><div><small>Ejercicio posterior</small><strong>{year}</strong></div><button type="submit" className="primary-action" disabled={!!vm.busy || !vm.fromYear}>Ver cambios</button></form>
        {!vm.meta.available_years.some(value=>value<Number(year)) && <p>No hay otro ejercicio anterior cargado para esta selección.</p>}
        {vm.changes && <><p className="assistant-period-note">{vm.changes.period_note || `${vm.changes.from_year} → ${vm.changes.to_year} · Las diferencias se calculan fuera del modelo de IA.`}</p><div className="assistant-change-table" tabIndex="0" role="region" aria-label="Cambios entre ejercicios, desplazable horizontalmente"><table><caption>{a} · {vm.changes.from_year} frente a {vm.changes.to_year}</caption><thead><tr><th scope="col">Indicador</th><th scope="col">Antes → después</th><th scope="col">Lectura del cambio</th></tr></thead><tbody>{vm.changes.facts.map(fact=><tr key={fact.id}><th scope="row">{fact.title}</th><td>{fact.value}</td><td>{fact.meaning}<Sources sources={fact.sources}/></td></tr>)}</tbody></table></div><p className="assistant-limit">Los balances describen variaciones; no permiten afirmar qué decisiones o acontecimientos las causaron.</p></>}
      </div>}
      {vm.mode==='learn' && <div id={`${id}-learn`}>
        <h3>Aprende a interpretar las cifras</h3><p>Guías educativas revisadas. Los ejemplos son ficticios y no describen a {a}.</p>
        <div className="assistant-lessons" aria-label="Lecciones disponibles">{vm.meta.lessons.map(item=><button key={item.id} type="button" aria-pressed={vm.lesson?.id===item.id} disabled={!!vm.busy} onClick={()=>vm.learn(item.id)}>{item.title}</button>)}</div>
        {vm.lesson && <article className="assistant-lesson"><h4>{vm.lesson.title}</h4><p>{vm.lesson.explanation}</p><p className="assistant-example">{vm.lesson.example}</p><form onSubmit={event=>{event.preventDefault();vm.checkAnswer()}}><fieldset><legend>{vm.lesson.question}</legend>{vm.lesson.options.map((option,index)=><label key={option}><input type="radio" name={`${id}-quiz`} value={index} checked={String(vm.answer)===String(index)} onChange={()=>vm.setAnswer(index)} disabled={!!vm.busy}/>{option}</label>)}</fieldset><button type="submit" disabled={!!vm.busy || vm.answer===''}>Comprobar mi respuesta</button></form>{vm.lesson.assessment && <p role="status" className="assistant-feedback"><strong>{vm.lesson.assessment.correct ? 'Correcto.' : 'Revisemos la idea.'}</strong> {vm.lesson.assessment.feedback}</p>}</article>}
      </div>}
      <footer className="assistant-footer"><p>{vm.meta.disclaimer} <span>No incluyas información personal.</span></p></footer>
    </>}
  </section>
}

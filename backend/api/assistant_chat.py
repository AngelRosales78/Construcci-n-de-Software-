"""Small talk is immediate; financial prose is tied to server-supplied evidence."""
import hashlib
import json
import re
from django.conf import settings
from django.core.cache import cache
from .assistant_connection import complete_json
from .assistant_context import normalized
from .assistant_prompts import NARRATIVE_REVISION, narrative_instruction


class NarrativeRejected(ValueError):
    """Both bounded attempts failed content validation, not connectivity."""


def small_talk(pack, question):
    text=normalized(question)
    text=re.sub(r'\bh+o+l+a+\b','hola',text)
    if not text and '👋' in question:
        return quick_topic(pack,'greeting')
    if re.fullmatch(r'(hola|hoa|hol|buenas|buenos dias|buenas tardes|buenas noches|hey|hello)( (hola|que tal|como estas|buenas|me ayudas|puedes ayudarme|necesito ayuda))?',text):
        return quick_topic(pack,'greeting')
    if re.fullmatch(r'(muchas |mil )?gracias( por (la |tu )?ayuda)?|te agradezco',text):
        return quick_topic(pack,'thanks')
    if text in ('adios','hasta luego','nos vemos','chau','chao'):
        return quick_topic(pack,'goodbye')
    return None


def quick_topic(pack, topic):
    company=pack['company_name'].rstrip('. ')
    messages={
        'greeting':f'¡Hola! Estamos viendo {company}. Puedo ayudarte a entender sus cifras. ¿Qué te gustaría saber?',
        'thanks':'¡Con gusto! Si otra cifra no te queda clara, podemos verla paso a paso.',
        'goodbye':'¡Hasta luego! Puedes retomar esta conversación cuando lo necesites.',
        'business':pack.get('description') or 'Todavía no hay una descripción del negocio en esta ficha. Puedo ayudarte con las cifras disponibles.',
    }
    return {'messages':[messages[topic]],'cards':[],'topics':[topic],'examples':[],'period_note':None}


def followup_topics(question, history):
    text=normalized(question)
    if not re.fullmatch(r'(y )?(eso que significa|que significa eso|eso es bueno|es bueno o malo|eso es malo|explicalo mas|explicame mas|podrias explicarlo mas|mas sencillo|mas simple|en palabras simples|no entiendo|no entendi|dame un ejemplo|puedes darme un ejemplo|explicamelo con un ejemplo)( por favor)?',text):
        return None
    for turn in reversed(history):
        topics=[t for t in turn['topics'] if t not in ('greeting','thanks','goodbye','clarify','out_of_scope','advice')]
        if topics:
            return topics
    return None


def direct_topics(question):
    """Only complete, unambiguous questions skip the model classifier.

    Unknown qualifiers, negations and additional instructions fall through to it.
    Company/year/premise checks still run before this shortcut in the view.
    """
    text=normalized(question)
    fixed={
        'que destaca y que merece atencion':['overview'],
        'resume que destaca que merece atencion y que falta conocer':['overview'],
        'explica las diferencias entre las empresas y los datos faltantes':['comparison'],
        'que diferencias hay entre las dos empresas':['comparison'],
        'que datos impiden compararlas':['missing'],
        'que informacion falta':['missing'], 'que datos faltan':['missing'],
    }
    if text in fixed:
        return fixed[text]
    if re.fullmatch(r'(?:(?:tengo|quiero invertir) mis (?:ahorros|fondos) )?(?:debo|deberia|me conviene|me recomiendas) (?:comprar|vender|invertir)(?: acciones| mi dinero| mis ahorros)?(?: de (?:esta empresa|la empresa))?',text):
        return ['advice']
    if re.fullmatch(r'por que (?:aumentaron|bajaron|subieron|disminuyeron|cayeron|crecieron) (?:sus |los |las |el |su )?(?:beneficios|ventas|ingresos|deudas|pasivos|margen|costos)',text):
        return ['causes']
    subject=r'(?:su |sus |la |las |el |los |esta empresa |de esta empresa )?'
    topics={
        'liquidity':r'liquidez', 'solvency':r'deudas|solvencia',
        'profitability':r'rentabilidad|beneficios', 'growth':r'crecimiento|crecimiento de ingresos',
        'efficiency':r'uso de recursos|eficiencia', 'altman':r'altman z|puntaje altman z',
        'per':r'per', 'overview_roe':r'roe publicado en la ficha',
        'current_ratio':r'liquidez corriente', 'quick_ratio':r'prueba acida',
    }
    for topic,terms in topics.items():
        if re.fullmatch(r'(?:que significa |como esta |como estan |explicame |explica )'+subject+'(?:'+terms+r')(?: por favor)?',text):
            return [topic]
    return None


def narrate(pack, answer, question, history, owner, level):
    brief=level=='simple' and len(answer['cards'])==1 and not set(answer.get('topics',[])) & {'overview','comparison'}
    max_paragraphs,max_length=(1,650) if brief else (2,650)
    signature={'revision':NARRATIVE_REVISION,'model':settings.ASSISTANT_MODEL,'endpoint':settings.ASSISTANT_API_BASE_URL,
               'owner':owner,'context':{key:pack.get(key) for key in ('company_name','tickers','scope','fiscal_year')},
               'answer':answer,'question':question,'history':history,'level':level}
    key='assistant-prose:'+hashlib.sha256(json.dumps(signature,sort_keys=True,ensure_ascii=False,default=str).encode()).hexdigest()
    cached=cache.get(key)
    if cached:
        try:
            return validate_narrative(cached,answer['cards'],max_paragraphs=max_paragraphs,max_length=max_length),True
        except ValueError:
            cache.delete(key)
    evidence=[prompt_evidence(f)[0] for f in answer['cards']]
    system=narrative_instruction(level)
    # The UI already identifies the selected year. Supplying it as a second date
    # here encouraged the model to attach it to indicators with older own periods.
    content={'empresa':pack['company_name'],'pregunta':question,
             'historial_no_confiable':history,'EVIDENCIA':evidence,'MARCADORES':list(narrative_markers(answer['cards'])),
             'respuesta_maxima':{'parrafos':max_paragraphs,'caracteres_por_parrafo':max_length},
             'limites':answer.get('messages',[]),'nota_periodo':answer.get('period_note')}
    schema={'type':'object','additionalProperties':False,'required':['paragraphs','evidence_ids'],'properties':{
        # Validate text length after generation. Some guided decoders satisfy a
        # schema string limit by cutting a word and forcing the closing quote.
        'paragraphs':{'type':'array','minItems':1,'maxItems':max_paragraphs,'items':{'type':'string'}},
        'evidence_ids':{'type':'array','minItems':1,'maxItems':5,'items':{'type':'string','enum':[f['id'] for f in answer['cards']]}}}}
    messages=[{'role':'system','content':system},{'role':'user','content':json.dumps(content,ensure_ascii=False)}]
    raw=complete_json(messages,schema)
    try:
        result=validate_narrative(raw,answer['cards'],strict=True,max_paragraphs=max_paragraphs,max_length=max_length)
    except ValueError:
        # A single content repair is cheaper than unbounded retries. Transport and
        # account/global budget errors propagate instead of triggering extra calls.
        messages += [{'role':'assistant','content':json.dumps(raw,ensure_ascii=False)},
            {'role':'system','content':
                'La respuesta anterior no superó la revisión. Reescríbela, no la defiendas. '
                'Usa exclusivamente los MARCADORES para cifras y fechas; ningún dígito literal fuera de ellos. '
                'No inventes monedas. Altman-Z NO calcula una probabilidad ni acredita efectivo para pagar. '
                'En la prueba ácida, las cuentas por cobrar son derechos de cobro, nunca efectivo inmediato. '
                'No certifiques capacidad de pago ni ausencia de riesgo. Sin consejos de compra o venta. '
                'Un párrafo breve para una pregunta concreta: interpretación, significado y límite. '
                'Devuelve solo el JSON solicitado, con evidencias conocidas.'}]
        repaired=complete_json(messages,schema)
        try:
            result=validate_narrative(repaired,answer['cards'],strict=True,max_paragraphs=max_paragraphs,max_length=max_length)
        except ValueError as error:
            raise NarrativeRejected('invalid_repaired_narrative') from error
    cache.set(key,result,300)
    return result,False


def narrative_markers(facts):
    """Only server-selected, present fields can be interpolated into model prose."""
    markers={}
    for fact in facts:
        markers.update(prompt_evidence(fact)[1])
    return markers


def prompt_evidence(fact):
    """Give the narrator interpretations and named slots, not numbers to copy.

    Selection, classification and arithmetic remain on the server. The model can
    explain the meaning without retyping, rounding or converting these values.
    """
    evidence={k:fact.get(k) for k in ('id','title','value','meaning','limit','kind','status','period','periods','comparison_values')}
    markers={}
    def slot(name,value):
        if value is None:
            return None
        token='[['+fact['id']+':'+name+']]'
        markers[token]=str(value)
        return token
    evidence['value']=slot('value',fact.get('value'))
    for field in ('title','meaning','limit'):
        matches=iter(range(100))
        if isinstance(fact.get(field),str):
            evidence[field]=re.sub(r'\d+(?:[.,]\d+)*',lambda match:slot(field+str(next(matches)),match[0]),fact[field])
    if fact.get('period'):
        evidence['period']={key:slot('date' if key=='end' else 'start',value) for key,value in fact['period'].items() if key in ('start','end')}
    if fact.get('comparison_values'):
        evidence['comparison_values']=[{'ticker':item['ticker'],'value':slot(item['ticker']+'.value',item['value'])} for item in fact['comparison_values']]
    if fact.get('periods'):
        evidence['periods']={ticker:{key:slot(ticker+('.date' if key=='end' else '.start'),value)
            for key,value in period.items() if key in ('start','end')}
            for ticker,period in fact['periods'].items()}
    return evidence,markers


def validate_narrative(result, facts, strict=False,max_paragraphs=2,max_length=650):
    if not isinstance(result,dict) or set(result)!={'paragraphs','evidence_ids'}:
        raise ValueError('invalid_narrative')
    paragraphs,ids=result['paragraphs'],result['evidence_ids']
    known={f['id']:f for f in facts}
    if not isinstance(ids,list) or not 1<=len(ids)<=5 or any(not isinstance(i,str) or i not in known for i in ids) or len(ids)!=len(set(ids)):
        raise ValueError('unknown_evidence')
    if not isinstance(paragraphs,list) or not 1<=len(paragraphs)<=max_paragraphs or any(not isinstance(p,str) or not p.strip() or len(p)>2000 for p in paragraphs):
        raise ValueError('invalid_paragraphs')
    if strict and any(re.search(r'\d',re.sub(r'\[\[.*?\]\]','',p)) for p in paragraphs):
        raise ValueError('literal_number_in_template')
    markers=narrative_markers([known[i] for i in ids])
    def substitute(match):
        if match[0] not in markers:
            raise ValueError('unknown_evidence_marker')
        return markers[match[0]]
    paragraphs=[re.sub(r'\[\[.*?\]\]',substitute,p) for p in paragraphs]
    paragraphs=[re.sub(r'\b(veces|días|puntos)(?:\s+\1)+\b',r'\1',p,flags=re.I) for p in paragraphs]
    paragraphs=[re.sub(r'%\s+(?:%|por ciento)\b','%',p,flags=re.I) for p in paragraphs]
    if any(len(p)>max_length or '[[' in p or ']]' in p for p in paragraphs):
        raise ValueError('invalid_paragraphs')
    text=' '.join(paragraphs)
    if re.search(r'https?://|www\.|<[^>]+>|!\[|```',text,re.I):
        raise ValueError('unexpected_markup')
    if re.search(r'\b(te recomiendo (comprar|vender|invertir)|deber[ií]as (comprar|vender|invertir)|ganar[aá]s|rentabilidad garantizada|inversi[oó]n sin riesgo)\b',text,re.I):
        raise ValueError('unsupported_advice')
    if re.search(r'(?:^|[.!?]\s+)(?:compra|vende|invierte|apuesta)\b',text,re.I):
        raise ValueError('unsupported_advice')
    if re.search(r'\b(compra|vende|invierte)\s+(?:ahora|hoy|tu dinero|tus ahorros)|\b(?:debes|conviene|recomiendo)\s+(?:que\s+)?(?:compres|vendas|inviertas|comprar|vender|invertir)\b|\b(?:ganancias?|beneficios?|retornos?)\s+(?:garantizad[oa]s?|asegurad[oa]s?)\b',text,re.I):
        raise ValueError('unsupported_advice')
    # References and dates are supplied by the server. New numerical claims are rejected.
    evidence=json.dumps([{key:known[i].get(key) for key in ('title','value','meaning','limit','period','periods','comparison_values')} for i in ids],ensure_ascii=False,default=str)
    currencies=r'\b(?:euros?|dolar(?:es)?|sol(?:es)?|yen(?:es)?|libras?|usd|eur|pen)\b'
    if set(re.findall(currencies,normalized(text))) - set(re.findall(currencies,normalized(evidence))):
        raise ValueError('unsupported_currency')
    simple=normalized(text)
    if 'altman' in ids:
        probability_claims=re.sub(r'\bno (?:es|representa|mide|calcula|estima|indica|predice) (?:la |una |ninguna )?probabilidad\b','',simple)
        if re.search(r'\bprobabilidad\b',probability_claims):
            raise ValueError('unsupported_probability')
    if re.search(r'\b(?:tiene|dispone de|cuenta con) (?:recursos|efectivo|dinero) (?:[a-z]+ ){0,3}suficientes?\b|\bno (?:enfrenta|tiene) (?:presion|riesgo)\b',simple):
        raise ValueError('unsupported_payment_assurance')
    if 'altman' in ids:
        for sentence in re.split(r'[.!?;]',text):
            clause=normalized(sentence)
            if (re.search(r'\b(?:recursos|efectivo|dinero)(?: [a-z]+){0,5} suficientes?\b',clause)
                    and not re.search(r'\bno (?:demuestra|garantiza|indica|significa|prueba|asegura)\b',clause)):
                raise ValueError('unsupported_payment_assurance')
    if any(i=='quick_ratio' or known[i].get('topic')=='quick_ratio' for i in ids):
        validate_quick_ratio_language(text)
    numbers=lambda s:set(re.findall(r'\d+(?:[.,]\d+)*',s))
    if not numbers(text)<=numbers(evidence):
        raise ValueError('unsupported_number')
    return {'paragraphs':[p.strip() for p in paragraphs],'evidence_ids':ids}


def validate_quick_ratio_language(text):
    """Reject observed aggregate-cash claims, even with a later disclaimer.

    These finite checks complement the reviewed evidence and prompt; they are
    not a general semantic correctness guarantee.
    """
    for fragment in re.split(r'(?<=[.!?;])\s+|\b(?:pero|aunque|sin embargo|no obstante)\b',text,flags=re.I):
        clause=normalized(fragment)
        immediate=re.search(r'\b(?:recursos|activos|liquidez)(?: [a-z]+){0,3} (?:inmediat[oa]s?|instantane[oa]s?|inmediatamente disponibles?)\b',clause)
        receivables=re.search(r'\bcuentas por cobrar (?:son|equivalen a|representan|se consideran|como) (?:efectivo|dinero)\b',clause)
        denied=re.search(r'\b(?:no (?:es|son|equivale|equivalen|representa|representan|implica|significa|garantiza|garantizan|demuestra)|tampoco (?:son|equivalen|representan))\b',clause)
        if (immediate or receivables) and not denied:
            raise ValueError('unsupported_immediate_liquidity')


def evidence_fallback(answer):
    """Reviewed interpretations only; never label rejected model prose as AI."""
    cards=answer['cards']
    messages=[]
    for fact in cards[:3]:
        date=(fact.get('period') or {}).get('end')
        heading=f"{fact['title']}: {fact['value']}" + (f" · {date}." if date else '.')
        messages.append(f"{heading} {fact['meaning']} {fact['limit']}")
    return {'paragraphs':messages,'evidence_ids':[f['id'] for f in cards[:3]]}

import {confirmAction} from "./confirmAction";
import {useState} from 'react';
import {UNITS, uid, type QuoteDraft, type LineItem} from '@/lib/quote';
import {blankRoom, blankService, measure, inputNumber, newLine, servicePrice, statuses, type Profile, type Room, type Service} from '@/lib/workshop';

type DraftProps={d:QuoteDraft; change:(patch:Partial<QuoteDraft>)=>void};
export function Entry({label,value,onChange,decimal=false}:{label:string;value:string;onChange:(value:string)=>void;decimal?:boolean}){
  return <label className="ap-field">{label}<input inputMode={decimal?'decimal':'text'} value={value} onChange={e=>onChange(e.target.value)}/></label>;
}
function Choice({label,value,options,onChange}:{label:string;value:string;options:string[];onChange:(v:string)=>void}){
  return <label className="ap-field">{label}<select value={value} onChange={e=>onChange(e.target.value)}>{options.map(x=><option key={x}>{x}</option>)}</select></label>;
}
export function Archive({d,change,all,activate,create,remove}:{all:QuoteDraft[];activate:(d:QuoteDraft)=>void;create:(copy:boolean)=>void;remove:()=>void}&DraftProps){
  const [query,search]=useState('');
  return <details className="ap-panel"><summary>Meine Angebote <small>{all.length}</small></summary><div className="ap-stack">
    <div className="ap-grid"><Entry label="Entwurfsname" value={d.name} onChange={name=>change({name})}/><Choice label="Status" value={d.status} options={statuses} onChange={status=>change({status})}/></div>
    <div className="ap-actions"><button onClick={()=>create(false)}>Neues Angebot</button><button onClick={()=>create(true)}>Duplizieren</button><button onClick={remove}>Aktuelles löschen</button></div>
    <Entry label="Angebote suchen" value={query} onChange={search}/><div className="ap-list">{all.filter(q=>[q.name,q.jobTitle,q.quoteNumber,q.customer.name].join(' ').toLowerCase().includes(query.toLowerCase())).map(q=><button key={q.id} disabled={q.id===d.id} onClick={()=>activate(q)}>{q.name||q.jobTitle||'Unbenannter Entwurf'} · {q.quoteNumber||'ohne Nummer'} · {q.status}</button>)}</div>
  </div></details>;
}
export function Measurements({d,change}:DraftProps){
  const [msg,report]=useState('');
  const replace=(r:Room)=>{report('');change({rooms:d.rooms.map(x=>x.id===r.id?r:x)});};
  async function transfer(r:Room,k:'wall'|'ceiling'){
    const a=measure(r)[k]; if(a===null||!r.name.trim())return;
    const quantity=inputNumber(a), old=d.items.find(x=>x.roomId===r.id&&x.surface===k);
    if(old && old.quantity===quantity && old.unit==='m²'){report('Diese Fläche ist bereits übernommen.');return;}
    if(old&&!await confirmAction('Menge und Einheit dieser verknüpften Position auf '+quantity+' m² aktualisieren?'))return;
    const desc=k==='wall'?'Wandflächen bearbeiten':'Deckenfläche bearbeiten';
    const item={...(old||newLine()),description:old?.description||desc,roomId:r.id,surface:k,quantity,unit:'m²'};
    change({items:old?d.items.map(x=>x.id===old.id?item:x):[...d.items,item]});
    report(r.name+' · '+desc+' mit '+quantity+' m² übernommen. Leistung und EP in Schritt 3 festlegen.');
  }
  return <details className="ap-panel v-measure" open><summary>Aufmaß-Rechner <small>{d.rooms.length} Räume</small></summary><div className="ap-stack">
    <p className="ap-muted">Geometrisches Aufmaß. Abrechenbare Flächen nach Vertrag gesondert prüfen.</p>
    {d.rooms.map((r,i)=>{
      const x=measure(r), fmt=(v:number|null)=>v===null?'–':inputNumber(v)+' m²';
      const edit=(key:keyof Omit<Room,'id'|'cuts'>,v:string)=>replace({...r,[key]:v});
      return <section className="ap-box" key={r.id}><h3>Raum {i+1}</h3>
        <Entry label="Raumname" value={r.name} onChange={v=>edit('name',v)}/>
        <div className="ap-grid">{([['length','Länge (m)'],['width','Breite (m)'],['height','Höhe (m)']] as const).map(([k,l])=><Entry key={k} label={l} decimal value={r[k]} onChange={v=>edit(k,v)}/>)}</div>
        <details><summary>Direkt gemessene Flächen</summary><p className="ap-muted">Ein direkter Messwert ersetzt die jeweilige Rechteckberechnung.</p><div className="ap-grid">{([['wall','Wand brutto (m²)'],['ceiling','Decke direkt (m²)']] as const).map(([k,l])=><Entry key={k} label={l} decimal value={r[k]} onChange={v=>edit(k,v)}/>)}</div></details>
        {r.cuts.map((c,j)=>{
          const cut=(key:string,v:string)=>replace({...r,cuts:r.cuts.map(t=>t.id===c.id?{...c,[key]:v}:t)});
          return <div key={c.id} className="ap-inset"><Choice label={'Wandfläche '+(j+1)} value={c.kind} options={['Fenster','Tür','Abzug','Teilfläche (+)']} onChange={v=>cut('kind',v)}/><div className="ap-grid">{([['width','Öffnungsbreite (m)'],['height','Öffnungshöhe (m)'],['area','Alternativ direkt (m²)']] as const).map(([k,l])=><Entry key={k} label={l} value={c[k]} decimal onChange={v=>cut(k,v)}/>)}</div><p>{c.area?'Direktfläche':(c.width||'–')+' × '+(c.height||'–')+' m'} = {fmt(x.cutAreas[j]??null)}</p><button onClick={()=>replace({...r,cuts:r.cuts.filter(t=>t.id!==c.id)})}>Teilfläche entfernen</button></div>;
        })}
        <button onClick={()=>replace({...r,cuts:[...r.cuts,{id:uid(),kind:'Fenster',width:'',height:'',area:''}]})}>+ Öffnung oder Teilfläche</button>
        <div className="ap-result"><p>Wand brutto · {r.wall?'direkt gemessen':`2 × (${r.length||'–'} + ${r.width||'–'}) × ${r.height||'–'}`} = {fmt(x.gross)}</p><strong>Wand netto · {fmt(x.gross)} + {fmt(x.additions)} − {fmt(x.deductions)} = {fmt(x.wall)}</strong><p>Decke · {r.ceiling?'direkt gemessen':(r.length||'–')+' × '+(r.width||'–')} = {fmt(x.ceiling)}</p></div>
        {(!r.name.trim()||x.wall===null||x.ceiling===null)&&<p className="ap-muted">Raum benennen und Maße prüfen. Positive Maße in Metern, maximal 500 m Länge/Breite und 100 m Höhe. Wandabzüge müssen kleiner als die Wandfläche sein.</p>}
        <h4>Flächen in Angebotspositionen übernehmen</h4><div className="ap-actions">{(['wall','ceiling'] as const).map(k=><button key={k} disabled={!r.name.trim()||x[k]===null} onClick={()=>transfer(r,k)}>{k==='wall'?'Wände':'Decke'} übernehmen</button>)}</div>
        <button onClick={async()=>{if(await confirmAction('Raum entfernen? Übernommene Positionen bleiben mit ihrem Aufmaß erhalten.'))change({rooms:d.rooms.filter(t=>t.id!==r.id),items:d.items.map(it=>it.roomId===r.id?{...it,description:r.name+' · '+it.description,roomId:'',surface:''}:it)});}}>Raum entfernen</button>
      </section>;
    })}<button onClick={()=>change({rooms:[...d.rooms,blankRoom()]})}>+ Raum hinzufügen</button><p role="status">{msg}</p>
  </div></details>;
}
export function PriceBook({profile,setProfile,expanded=false}:{profile:Profile;setProfile:(p:Profile)=>void;expanded?:boolean}){
  const set=(s:Service)=>setProfile({...profile,services:profile.services.map(t=>t.id===s.id?s:t)});
  return <details className="ap-panel" open={expanded}><summary>Betriebliche Preisliste <small>{profile.services.length} Vorlagen</small></summary><div className="ap-stack">
    <Entry label="Stundenverrechnungssatz netto (€/h)" value={profile.rate} decimal onChange={rate=>setProfile({...profile,rate})}/>
    {profile.services.map((s,i)=>{
      const field=(k:keyof Service,l:string,decimal=true)=><Entry key={k} label={l} decimal={decimal} value={s[k]} onChange={v=>set({...s,[k]:v})}/>;
      const p=servicePrice(s,profile.rate);
      return <section key={s.id} className="ap-box"><h3>Leistungsvorlage {i+1}</h3>{field('name','Leistungstext',false)}
        <div className="ap-grid"><Choice label="Leistungseinheit" value={s.unit} options={UNITS} onChange={unit=>set({...s,unit})}/><Choice label="Preisermittlung" value={s.mode} options={['Festpreis','Kalkulation']} onChange={mode=>set({...s,mode,material:''})}/></div>
        {s.mode==='Festpreis'?<div className="ap-grid">{field('fixed','EP netto (€)')}{field('material','Enthaltener Materialanteil (€), optional')}</div>:<><div className="ap-grid"><Choice label="Materialeinheit" value={s.materialUnit||'l'} options={['l','kg','m²','m','Stk','Gebinde']} onChange={materialUnit=>set({...s,materialUnit})}/>{field('consumption','Materialverbrauch ('+(s.materialUnit||'l')+') je '+s.unit)}{field('material','Netto je Materialeinheit (€)')}{field('minutes','Lohnminuten je Leistungseinheit')}{field('markup','Einmaliger Zuschlag (%)')}</div><p className="ap-muted">Bereits im Stundensatz enthaltene Zuschläge hier mit 0 ansetzen.</p></>}
        <p className="ap-result">{p?<><b>{p.value} € / {s.unit}</b><br/>{p.note}</>:'Vorlage unvollständig. Leistung und gültige Preisbestandteile ergänzen.'}</p>
        <button onClick={async()=>{if(await confirmAction('Leistungsvorlage entfernen?'))setProfile({...profile,services:profile.services.filter(t=>t.id!==s.id)});}}>Vorlage entfernen</button></section>;
    })}<button onClick={()=>setProfile({...profile,services:[...profile.services,blankService()]})}>+ Eigene Leistungsvorlage</button>
  </div></details>;
}
export function PickService({profile,apply,unit}:{profile:Profile;apply:(i:Partial<LineItem>)=>void;unit?:string}){
  const entries=profile.services.filter(s=>(!unit||s.unit===unit)&&servicePrice(s,profile.rate));
  if(!entries.length)return null;
  return <label className="ap-field">Betriebsleistung übernehmen<select value="" onChange={e=>{const s=entries.find(x=>x.id===e.target.value);if(!s)return;const p=servicePrice(s,profile.rate)!;apply({description:s.name,unit:s.unit,unitPrice:p.value,priceNote:p.note,priceFromSample:false,priceKey:''});}}><option value="">Vorlage wählen …</option>{entries.map(s=><option value={s.id} key={s.id}>{s.name} · {servicePrice(s,profile.rate)!.value} €/{s.unit}</option>)}</select></label>;
}
export function Clarify({it,d,change}:DraftProps & {it:LineItem}){
  const text=(it.description+' '+it.evidence).toLowerCase();
  const questions=['Kundenvorgaben und Abdeckarbeiten geklärt?'];
  if(/wand|wände|deck|streich|anstrich|lackier|spachtel|tapezier/i.test(text)){
    if(!/putz|beton|holz|gips|metall|raufaser/i.test(text))questions.push('Welcher Untergrund liegt vor?');
    if(!/\b[123]\s*(×|x|anstrich)|einmal|zweimal|dreimal/i.test(text))questions.push('Wie viele Anstriche sind vereinbart?');
    questions.push('Welcher Spachtelumfang ist vereinbart?');
  }
  return <details className="ap-clarify"><summary>Noch zu klären · Positionsnotizen</summary>
    {!it.quantity&&<p>Menge vor Ort klären und oben in „Menge“ eintragen.</p>}
    {questions.map(q=>{const key=it.id+'|'+q;return <Entry key={q} label={q} value={d.answers[key]||''} onChange={v=>change({answers:{...d.answers,[key]:v}})}/>;})}
    <p className="ap-muted">Interne Notizen. Vereinbarten Umfang in den Leistungstext übernehmen.</p></details>;
}

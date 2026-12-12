import {useState,useEffect,createElement as el} from 'react';
import {computeTotals, formatEuro, itemIssues, type QuoteDraft} from '@/lib/quote';
import {statuses} from '@/lib/workshop';

export const tabs=['Übersicht','Meine Projekte','Aufmaß','Vorlagen','Preisliste','Einstellungen'] as const;
export type Page=typeof tabs[number]|'Projekt';
type IconName='home'|'gear'|'plus'|'folder'|'ruler'|'layers'|'price'|'doc'|'pin'|'person'|'pen'|'check'|'menu'|'roller'|'settings'|'grid'|'search'|'close';
const paths:Record<IconName,string>={
home:'m3 10 9-7 9 7 M5 9v12h5v-7h4v7h5V9',gear:'M10 3h4l.6 2.4 2 .9 2.1-.9 2 3.4-1.6 1.7.1 2.6 1.5 1.7-2 3.5-2.2-.8-2 1-.5 2.5h-4l-.6-2.5-2-1-2.1.8-2-3.5 1.6-1.7v-2.6L3.3 8.8l2-3.4 2.1.9 2-.9z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0', plus:'M12 5v14 M5 12h14',folder:'M3 7V5h7l2 3h9v12H3z',ruler:'m3 16 13-13 5 5L8 21z M13 6l3 3 M10 9l2 2 M7 12l3 3',layers:'m3 8 9-5 9 5-9 5z M3 12l9 5 9-5 M3 16l9 5 9-5',price:'M4 3h16v18H4z M7 7h10 M7 12h2 M13 12h4 M7 16h2 M13 16h4',doc:'M5 3h10l4 4v14H5z M14 3v5h5 M8 12h8 M8 16h6',pin:'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0z M14 10a2 2 0 1 1-4 0 2 2 0 0 1 4 0z',person:'M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M4 21c0-7 16-7 16 0',pen:'m4 16 12-12 4 4L8 20l-5 1z M13 7l4 4',check:'m4 12 5 5L20 6',menu:'M3 6h18 M3 12h18 M3 18h18',close:'m5 5 14 14 M19 5 5 19',roller:'M4 4h13v6H4z M17 7h3v6l-9 2v3 M9 18h4v4H9z',settings:'M4 7h5m5 0h6M4 17h9m5 0h2 M9 4h5v6H9z M13 14h5v6h-5z',grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0z M15 15l6 6'
};
export function Icon({name}:{name:IconName}){return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;}
export function Mark(){return <svg aria-hidden="true" className="brand-mark" viewBox="0 0 40 40"><rect width="40" height="40" rx="10" fill="currentColor"/><path d="M8 28 18 10h5l-10 18H8Zm10 0 6-11h4q6 0 4 5-1 4-7 4h-1l-1 2h-5Zm8-8-2 3h2q3 0 3-2 0-1-3-1Z" fill="#fff"/><path d="M23 10h8l-2.5 4.5h-8Z" fill="var(--brand-accent)"/></svg>;}
type Actions={navigate:(p:Page)=>void;create:()=>void};
export function Topbar({page,navigate,create}:{page:Page}&Actions){
  useEffect(()=>{
    const viewport=window.visualViewport;
    if(!viewport)return;
    const update=()=>{
      const editing=document.activeElement?.matches('input,textarea,[contenteditable=true]');
      const inset=editing && viewport.scale===1 ? Math.max(0,innerHeight-viewport.height-viewport.offsetTop):0;
      document.documentElement.style.setProperty('--ap-keyboard',inset+'px');
    };
    viewport.addEventListener('resize',update);
    viewport.addEventListener('scroll',update);
    document.addEventListener('focusin',update);
    document.addEventListener('focusout',update);
    return ()=>{
      viewport.removeEventListener('resize',update);
      viewport.removeEventListener('scroll',update);
      document.removeEventListener('focusin',update);
      document.removeEventListener('focusout',update);
      document.documentElement.style.removeProperty('--ap-keyboard');
    };
  },[]);
  const labels=['Startseite','Projekte','Aufmaß','Vorlagen','Preisliste','Einstellungen'];
  const icons=['home','folder','ruler','layers','price','gear'] as const;
  const active=page==='Projekt'?'Meine Projekte':page;
  const tools=page==='Einstellungen'||page==='Vorlagen'||page==='Preisliste';
  return el('header',{className:'ap-chrome'},
    el('div',{className:'ap-brandbar'},
      el('button',{className:'wordmark','aria-label':'AngebotPilot Startseite',onClick:()=>navigate('Übersicht')},el(Mark), 'Angebot',el('span',null,'Pilot')),
      page!=='Übersicht'&&page!=='Aufmaß'&&el('button',{className:'v-btn primary',onClick:create},el(Icon,{name:'plus'}),'Neues Projekt')),
    el('nav',{'aria-label':'Hauptnavigation',className:'ap-destinations'},tabs.map((tab,i)=>
      el('button',{key:tab,'aria-current':active===tab?'page':undefined,className:(i===3||i===4?'ap-extra':'')+(tools&&i===5?' ap-tool-parent':''),onClick:()=>navigate(tab)},el(Icon,{name:icons[i]!}),labels[i]))),
    tools&&el('nav',{'aria-label':'Betriebliche Werkzeuge',className:'ap-tools'},(['Einstellungen','Vorlagen','Preisliste'] as const).map(tab=>
      el('button',{key:tab,'aria-current':page===tab?'page':undefined,onClick:()=>navigate(tab)},tab)))
  );
}
function WorkshopPhoto(){
 return <figure className="atelier-photo"><picture><source media="(max-width: 700px)" srcSet="/atelier/aufnahme-small.webp"/><img src="/atelier/aufnahme.webp" width="1000" height="667" fetchPriority="high" alt="Ein Malermeister mit Klemmbrett und Stift blickt im hellen Renovierungsraum lächelnd in die Kamera."/></picture></figure>;
}
export function ProjectCard({q,open}:{q:QuoteDraft;open:()=>void}){
 const result=computeTotals(q.items,q.vatRate);
 const hasSum=q.items.length>0&&result.vatRate!==null&&q.items.every(i=>itemIssues(i).length===0);
 const updated=q.updatedAt?new Date(q.updatedAt):null;
 return <button className="v-project" onClick={open}><span className="project-top"><span className="v-icon"><Icon name="folder"/></span><span className="v-status">{q.status}</span></span><strong>{q.name||q.jobTitle||q.quoteNumber||'Unbenanntes Projekt'}</strong>
 <span className="project-meta"><Icon name="person"/>{q.customer.name||'Kunde noch offen'}</span>{q.site&&<span className="project-meta"><Icon name="pin"/>{q.site}</span>}
 <span className="project-base"><span>{updated&&Number.isFinite(+updated)?'Bearbeitet am '+updated.toLocaleDateString('de-DE'):'Bearbeitungsdatum offen'}</span>{hasSum&&<b>{formatEuro(result.grossCents)} brutto</b>}</span></button>;
}
type Props=Actions&{page:Page;quotes:QuoteDraft[];open:(q:QuoteDraft,measure?:boolean)=>void;example:()=>void;startMeasure:()=>void};
export function Dashboard({page,quotes,navigate,create,open,example,startMeasure}:Props){
 const [query,search]=useState(''),[status,filter]=useState('');
 const home=page==='Übersicht',measure=page==='Aufmaß';
 const sorted=[...quotes].sort((a,b)=>(b.updatedAt||'').localeCompare(a.updatedAt||''));
 const visible=home?sorted.slice(0,3):sorted.filter(q=>(!status||q.status===status)&&[q.name,q.jobTitle,q.customer.name,q.site,q.quoteNumber].join(' ').toLocaleLowerCase('de').includes(query.toLocaleLowerCase('de')));
 const quick:{name:string;icon:IconName;text:string;run:()=>void}[]=[{name:'Angebot erstellen',icon:'doc',text:'Einen neuen Auftrag aufnehmen.',run:create},{name:'Aufmaß berechnen',icon:'ruler',text:'Räume messen und Flächen übernehmen.',run:()=>navigate('Aufmaß')},{name:'Preisliste bearbeiten',icon:'price',text:'Material und Arbeitszeit kalkulieren.',run:()=>navigate('Preisliste')},{name:'Angebote verwalten',icon:'folder',text:'Entwürfe und Angebote öffnen.',run:()=>navigate('Meine Projekte')}];
 return <main className="v-wrap v-main v-enter">
 {home&&<section className="v-hero"><div><h1>Dein Auftrag.<br/>Dein <em>Angebot.</em></h1><p>Vom Aufmaß bis zum fertigen Angebot. Einfach erfassen, kalkulieren und den nächsten Auftrag gewinnen.</p><div className="v-actions"><button className="v-btn primary" onClick={create}><Icon name="plus"/>Neues Projekt erstellen</button><button className="v-btn secondary" onClick={()=>navigate('Meine Projekte')}>Meine Projekte ansehen</button></div></div><WorkshopPhoto/></section>}
 <section className="v-section"><div className="v-section-head"><div>{home?<h2>Meine Projekte</h2>:<h1>{measure?'Aufmaß erfassen':page}</h1>}<p>{measure?'Wähle einen Auftrag oder lege ein neues Projekt an und berechne die Wand- und Deckenflächen deiner Räume.':quotes.length?home?'Zuletzt bearbeitete Aufträge.':'Alle lokal gespeicherten Aufträge.':'Hier findest du deine angelegten Aufträge.'}</p></div>{home&&quotes.length>0&&<button className="v-btn secondary" onClick={()=>navigate('Meine Projekte')}>Alle Projekte ({quotes.length})</button>}</div>
 {!home&&quotes.length>0&&<div className="v-filters"><label><Icon name="search"/><input aria-label="Projekte suchen" placeholder="Projekt, Kunde oder Adresse suchen" value={query} onChange={e=>search(e.target.value)}/></label><select aria-label="Projektstatus filtern" value={status} onChange={e=>filter(e.target.value)}><option value="">Alle Status</option>{[...new Set([...statuses,...quotes.map(q=>q.status)])].map(s=><option key={s}>{s}</option>)}</select></div>}
 {!home&&!visible.length&&quotes.length>0&&<p className="v-muted">Keine passenden Projekte gefunden.</p>}
 <div className="v-cards">{visible.map(q=><ProjectCard key={q.id} q={q} open={()=>open(q,measure)}/>)}<button className="v-new" onClick={measure?startMeasure:create}><span className="new-icon"><Icon name="plus"/></span><strong>{measure?'Neues Projekt mit Aufmaß':'Neues Projekt anlegen'}</strong><span>Auftrag und Kundendaten erfassen</span></button>{home&&!quotes.length&&<div className="v-example"><div className="v-icon"><Icon name="roller"/></div><div><h3>Erst einmal ausprobieren?</h3><p>Öffne einen fiktiven Auftrag für Wohnzimmer und Flur.</p><button className="v-textbtn" onClick={example}>Beispielprojekt öffnen</button></div></div>}</div></section>
 {home&&<><section className="v-section"><h2>Schnellzugriff</h2><div className="v-quick">{quick.map(x=><button key={x.name} onClick={x.run}><span className="v-icon"><Icon name={x.icon}/></span><strong>{x.name}</strong><span>{x.text}</span></button>)}</div></section>
 <section className="v-flow"><h2>So funktioniert AngebotPilot</h2><ol>{[['pen','Auftrag beschreiben','Sprich die Arbeiten ein oder halte sie als Text fest.'],['ruler','Aufmaß und Kalkulation','Übernimm Raumflächen und setze deine eigenen Preise ein.'],['check','Angebot freigeben','Prüfe die Positionen und speichere das Angebot als PDF.']].map(([i,title,detail])=><li key={title}><Icon name={i as IconName}/><b>{title}</b><p>{detail}</p></li>)}</ol></section></>}
 </main>;
}

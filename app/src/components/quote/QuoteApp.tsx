import {confirmAction} from "./confirmAction";
import {Topbar,Dashboard, type Page} from "./Dashboard";
import {statuses,servicePrice} from "@/lib/workshop";
import { useEffect, useMemo, useRef, useState } from "react";


import {
  AlertTriangle, Camera, Check, ChevronLeft, ChevronRight, FileText, Info, Lightbulb, Loader2, Mic, MicOff,
  Plus, Printer, Sparkles, Trash2, Wand2, X,
} from "lucide-react";
import {propose} from "@/lib/proposals";
import { Archive, Measurements, Entry, PriceBook, PickService, Clarify } from "./Workshop";
import { newLine, measure, inputNumber, type Profile } from "@/lib/workshop";
import {
  applySamplePrices, computeTotals, draftIssues, emptyDraft, formatEuro, itemIssues, lineNetCents, ruleBasedDemo,
  sampleDraft, SAMPLE_PRICE_LIST, uid, UNITS, formatDecimal, type LineItem, type Party, type QuoteDraft,
} from "@/lib/quote";
import { PrintQuote, type Photo } from "./PrintQuote";

const STORAGE_KEY = "angebotpilot-demo-entwurf-v1";
const STEPS = ["Betrieb & Kunde", "Auftrag", "Positionen", "Prüfen & PDF"] as const;

const inputCls =
  "h-12 w-full rounded-lg border border-input bg-card px-3 text-base text-foreground outline-hidden focus:border-ring focus:ring-3 focus:ring-ring/30";
const btn = "inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 text-base font-semibold transition-colors disabled:opacity-50";
const btnPrimary = `${btn} bg-primary text-primary-foreground hover:bg-primary/90`;
const btnAccent = `${btn} bg-accent text-accent-foreground hover:bg-accent/90`;
const btnOutline = `${btn} border border-input bg-card text-foreground hover:bg-muted`;

function Field({ label, value, onChange, flag, type = "text", inputMode, placeholder }: {
  label: string; value: string; onChange: (v: string) => void; flag?: boolean; type?: string;
  inputMode?: "decimal" | "numeric" | "email" | "tel" | "text"; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 flex items-center gap-1 text-sm font-medium text-foreground">
        {label}
        {flag && <span className="rounded bg-warning px-1.5 text-xs font-semibold text-warning-foreground">fehlt</span>}
      </span>
      <input
        className={`${inputCls} ${flag ? "border-warning-foreground/60 bg-warning/40" : ""}`}
        value={value} type={type} inputMode={inputMode} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}

function PartyForm({ title, party, onChange, required }: { title: string; party: Party; onChange: (p: Party) => void; required: boolean }) {
  const set = (k: keyof Party) => (v: string) => onChange({ ...party, [k]: v });
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Name" value={party.name} onChange={set("name")} flag={required && !party.name.trim()} /></div>
        <div className="sm:col-span-2"><Field label="Straße, Nr." value={party.street} onChange={set("street")} flag={required && !party.street.trim()} /></div>
        <Field label="PLZ" value={party.zip} onChange={set("zip")} inputMode="numeric" />
        <Field label="Ort" value={party.city} onChange={set("city")} flag={required && !party.city.trim()} />
        <Field label="Telefon" value={party.phone} onChange={set("phone")} inputMode="tel" type="tel" />
        <Field label="E-Mail" value={party.email} onChange={set("email")} inputMode="email" type="email" />
      </div>
    </section>
  );
}

type SR = { lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null };

function getSpeechCtor(): (new () => SR) | null {
  const w = window as unknown as Record<string, unknown>;
  return (w["SpeechRecognition"] ?? w["webkitSpeechRecognition"] ?? null) as (new () => SR) | null;
}

const BOOK_KEY = "angebotpilot-werkstatt-v2";
const initialProfile = ():Profile => ({company:emptyDraft().company,logo:"",rate:"",services:[]});
import {Account,type Space} from "./Account";
type Options={structure?:(text:string,tenant:string,token:string)=>Promise<string[]|null>}
export function QuoteApp(props:Options={}) {
 return <Account storageKey={BOOK_KEY}>{(space,panel,session)=><Editor key={space?space.company+"-"+(space.instance??0):"local"} {...props} space={space} panel={panel} token={session?.access_token??""}/>}</Account>
}
function Editor({structure,space,panel,token}:Options & {space:Space|null,panel:React.ReactNode,token:string}) {
  const [page,setPage]=useState<Page>('Übersicht');
  const [palette,setPalette]=useState('A');
  const [others,setOthers]=useState<QuoteDraft[]>([]);
  const [profile,setProfile]=useState<Profile>(initialProfile);
  const [storageError,setStorageError]=useState("");
  const disk=useRef<string|null>(null);
  const [profileNotice,setProfileNotice]=useState('');
  const [busy,setBusy]=useState(false);
  const revision=useRef(0);
  const [draft, setDraft] = useState<QuoteDraft>(()=>({...emptyDraft(),placeholder:true}));
  const [loaded, setLoaded] = useState(false);
  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [aiError, setAiError] = useState<string | null>(null);
  const [reviewed, setReviewed] = useState(false);
  const [speechSupported, setSpeechSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);
  const recRef = useRef<SR | null>(null);
  const photoRef=useRef(photos)
  useEffect(()=>{photoRef.current=photos},[photos])
  useEffect(()=>()=>{
    photoRef.current.forEach(p=>URL.revokeObjectURL(p.url))
    if(recRef.current){recRef.current.onresult=null;recRef.current.stop()}
  },[])
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    try {
      const raw=space?.raw??localStorage.getItem(BOOK_KEY);
      disk.current=raw;
      if(raw){
        const data=JSON.parse(raw);
        if(!Array.isArray(data.quotes)||!data.quotes.length || !data.profile)throw Error();
        const quotes:QuoteDraft[]=data.quotes.map((q:QuoteDraft)=>({...emptyDraft(),...q}));
        const current=quotes.find(q=>q.id===data.active)||quotes[0]!;
        setDraft(current);setOthers(quotes.filter(q=>q.id!==current.id));setProfile(data.profile);setPalette(['A','B','C'].includes(data.palette)?data.palette:'A');
      }else{
        const old=localStorage.getItem(STORAGE_KEY);
        if(old){const q={...emptyDraft(),...JSON.parse(old)};setDraft(q);setProfile({...initialProfile(),company:q.company});}
      }
    } catch {setStorageError("Gespeicherte Daten konnten nicht geladen werden. Der Speicher bleibt geschützt.");return;}
    setSpeechSupported(getSpeechCtor() !== null);
    setLoaded(true);
  }, []);

  useEffect(() => {
    if(!loaded)return;
    try{
      if(!space&&localStorage.getItem(BOOK_KEY)!==disk.current){setStorageError("Ein anderer Tab hat diesen Bestand geändert. Bitte neu laden, bevor Sie weiterarbeiten.");return;}
      const next=JSON.stringify({active:draft.id,quotes:[draft,...others],profile,palette});
      if(space)space.raw=next;else localStorage.setItem(BOOK_KEY,next);disk.current=next;setStorageError("");
    }catch{setStorageError("Speichern fehlgeschlagen. Speicherplatz und Browser-Einstellungen prüfen. Dieser Stand ist nur im geöffneten Tab verfügbar.");}
  },[draft,others,profile,palette,loaded]);
  useEffect(() => { setReviewed(false); revision.current++; }, [draft,photos]);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [step,page]);

  function suggestTitle(text:string) {
    const clean=text.trim().replace(/\s+/gu,' ');
    if(clean.length<10)return 'Neues Projekt';
    const rooms=Array.from(new Set(Array.from(clean.matchAll(/\b(wohnzimmer|schlafzimmer|kinderzimmer|esszimmer|küche|flur|bad|badezimmer|treppenhaus|büro|keller|garage|diele|arbeitszimmer|gästezimmer|fassade|balkon|terrasse|dachgeschoss)(?:decke[n]?|wand|wände|boden)?\b/giu),m=>m[1]![0]!.toUpperCase()+m[1]!.slice(1).toLowerCase())));
    if(rooms.length>1 && /renovier/i.test(clean) && !/\b(nicht|kein\w*|ohne|nur)\b/i.test(clean))
      return 'Renovierung '+rooms.slice(0,3).join(' & ');
    const words=clean.replace(/^(bitte|wir möchten|ich möchte|es soll)\s+/i,'').split(' ');
    const title=words.slice(0,7).join(' ').replace(/[,.:;!?]+$/,'');
    return title.charAt(0).toUpperCase()+title.slice(1);
  }
  function applyEdit(d:QuoteDraft,edit:(d:QuoteDraft)=>QuoteDraft){
    const next=edit(d);
    if(next.jobText!==d.jobText && (d.autoName===true || (d.autoName===undefined && !d.name))){
      next.name=suggestTitle(next.jobText);
      next.autoName=true;
    }
    return next;
  }

  const pages:Page[]=['Übersicht','Meine Projekte','Aufmaß','Vorlagen','Preisliste','Einstellungen','Projekt'];
  const routes=['','projekte','aufmass','vorlagen','preisliste','einstellungen','projekt'];
  const readyRoute=useRef(false);
  const restoring=useRef(false);
  const measureTarget=useRef(false);
  const [previous,setPrevious]=useState<Page|null>(null);
  const projectId=page==='Projekt'?draft.id:'';
  const backLabel=previous || (page==='Projekt'?'Meine Projekte':'Übersicht');

  function restoreRoute(){
    const [slug,id]=location.hash.slice(1).split('/');
    let target=pages[routes.indexOf(slug||'')]||'Übersicht';
    const entry=history.state?.angebotPilot;
    if(target==='Projekt'){
      const match=[draft,...others].find(q=>!q.placeholder&&encodeURIComponent(q.id)===id);
      if(!match)target='Meine Projekte';
      else{
        if(match.id!==draft.id)switchDraft(match);
        setStep(entry?.step??0);
        measureTarget.current=!!entry?.measure;
      }
    }
    restoring.current=true;
    setPrevious(pages.includes(entry?.from)?entry.from:null);
    navigate(target);
  }

  useEffect(()=>{
    if(!loaded)return;
    if(!readyRoute.current){
      readyRoute.current=true;
      restoreRoute();
      if(location.hash && location.hash!=='#')return;
    }
    const before=history.state?.angebotPilot;
    const same=before?.page===page && before?.id===projectId;
    const replace=restoring.current || same || !before;
    const from=replace?(before?.from??null):before.page;
    const measure=page==='Projekt'&&step===1&&(measureTarget.current||(same&&before?.measure));
    const entry={page,id:projectId,step,from,measure};
    const hash=routes[pages.indexOf(page)]+(projectId?'/'+encodeURIComponent(projectId):'');
    const url=location.pathname+location.search+(hash?'#'+hash:'');
    const state={...history.state,angebotPilot:entry};
    if(replace)history.replaceState(state,'',url);
    else history.pushState(state,'',url);
    setPrevious(from);
    restoring.current=false;
    if(measureTarget.current && measure){
      requestAnimationFrame(()=>document.querySelector('.v-measure')?.scrollIntoView({block:'start'}));
    }
    measureTarget.current=false;
  },[loaded,page,projectId,step]);

  useEffect(()=>{
    if(!loaded)return;
    window.addEventListener('popstate',restoreRoute);
    return ()=>window.removeEventListener('popstate',restoreRoute);
  });
  function goBack(){
    if(previous)history.back();
    else{
      restoring.current=true;
      navigate(backLabel);
    }
  }

  function editDraft(edit:(d:QuoteDraft)=>QuoteDraft){
    setDraft(d=>({...applyEdit(d,edit),placeholder:false,updatedAt:new Date().toISOString()}));
  }
  const update=(patch:Partial<QuoteDraft>)=>editDraft(d=>({...d,...patch}));
  const clickedButton = useRef<HTMLButtonElement|null>(null);

  function revealProject(action:()=>void) {
    const button = clickedButton.current;
    clickedButton.current = null;
    if (!button || window.matchMedia('(prefers-reduced-motion: reduce)').matches || !button.animate) {
      action();
      return;
    }
    const start = button.getBoundingClientRect();
    const sheet = document.createElement('div');
    const ink = getComputedStyle(button.closest('.v-app')!).getPropertyValue('--ink');
    sheet.setAttribute('aria-hidden','true');
    Object.assign(sheet.style,{position:'fixed',inset:'0',pointerEvents:'none',zIndex:'40',background:ink});
    document.body.append(sheet);
    const origin = `inset(${start.top}px ${innerWidth-start.right}px ${innerHeight-start.bottom}px ${start.left}px round 8px)`;
    const frames = [
      {clipPath:origin,opacity:1,offset:0},
      {clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:.95,offset:.72},
      {clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:0,offset:1}
    ];
    const animation=sheet.animate(frames,{duration:405,easing:'cubic-bezier(.22,.75,.22,1)'});
    animation.id='angebotpilot-project-open';
    animation.onfinish=animation.oncancel=()=>sheet.remove();
    action();
    requestAnimationFrame(()=>{
      const editor=document.querySelector('.v-editor');
      if(!editor)return;
      const rect=editor.getBoundingClientRect();
      const cut=`inset(${start.top-rect.top}px ${rect.right-start.right}px ${rect.bottom-start.bottom}px ${start.left-rect.left}px round 8px)`;
      editor.animate([{clipPath:cut},{clipPath:'inset(0px 0px 0px 0px round 0px)'}],{duration:365,easing:'cubic-bezier(.22,.75,.22,1)'});
    });
  }
  function withMotion(action:()=>void){
    const reduce=typeof window!=="undefined"&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const doc=document as Document & {startViewTransition?:(cb:()=>void)=>void};
    if(!reduce&&typeof doc.startViewTransition==='function') doc.startViewTransition(action);
    else action();
  }
  function navigate(next:Page){
    revision.current++;
    if(recRef.current){recRef.current.onresult=null;recRef.current.stop();recRef.current=null;}
    setListening(false);setReviewed(false);
    setPage(next);
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function openProject(q:QuoteDraft,measure=false){
    revealProject(()=>{
      if(q.id!==draft.id)switchDraft(q);
      setPage('Projekt');
      measureTarget.current=measure;setStep(measure?1:0);
      setReviewed(false);
    });
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function newProject(measure=false){
    revealProject(()=>{
      switchDraft({...freshDraft(),updatedAt:new Date().toISOString()});
      setPage('Projekt');
      measureTarget.current=measure;setStep(measure?1:0);
      setReviewed(false);
    });
    window.scrollTo({top:0,behavior:'smooth'});
  }
  function exampleProject(){
    revealProject(()=>{
      switchDraft({...sampleDraft(),name:'Wohnzimmer und Flur (Beispiel)',updatedAt:new Date().toISOString()});
      setPage('Projekt');
      setStep(0);
      setReviewed(false);
    });
    window.scrollTo({top:0,behavior:'smooth'});
  }
  const totals = useMemo(() => computeTotals(draft.items, draft.vatRate), [draft.items, draft.vatRate]);
  const issues = useMemo(() => draftIssues(draft), [draft]);

  const [preview,setPreview]=useState<ReturnType<typeof propose>|null>(null)
  useEffect(()=>setPreview(null),[draft,profile])
  const online=!!(structure&&token&&space)
  async function runAI(){
    const version=revision.current
    if(online&&!await confirmAction("Nur fiktiven Leistungstext ohne Kontaktdaten ans KI-Gateway senden? Verbraucht eine Anfrage."))return
    if(version!==revision.current)return
    setBusy(true);setPreview(null);setAiError(null)
    try{
      const keys=online?await structure!(draft.jobText,space!.company,token):undefined
      if(keys===null)throw Error()
      if(version===revision.current)setPreview(propose(draft.jobText,profile,keys))
    }catch{if(version===revision.current)setAiError("Auftrag, Zugang und Kontingent prüfen. Maximal 30 Abschnitte.")}
    finally{setBusy(false)}
  }
  function appendCandidates(items:LineItem[],questions:string[],origin:'demo'|'ai',suggestions:{description:string;reason:string}[]=[]){
    const fresh=items.filter((it,i)=>!draft.items.some(x=>x.evidence===it.evidence&&x.priceKey===it.priceKey) && !items.slice(0,i).some(x=>x.evidence===it.evidence&&x.priceKey===it.priceKey));
    update({items:[...draft.items,...fresh],suggestions:[...draft.suggestions,...suggestions.filter(s=>!draft.suggestions.some(x=>x.description===s.description)).map(s=>({...s,id:uid()}))],openQuestions:questions,generatedBy:origin});
    setStep(2);
  }
  function runDemo() {
    const r=ruleBasedDemo(draft.jobText);
    appendCandidates(r.items,r.items.length?[]:['Welche Arbeiten sind in welchem Raum ausdrücklich beauftragt?'],'demo',r.suggestions);
  }
  function switchDraft(next:QuoteDraft, keep=true){
    revision.current++;
    if(recRef.current){recRef.current.onresult=null;recRef.current.stop();recRef.current=null;}
    setListening(false);setSpeechError(null);
    photos.forEach(p=>URL.revokeObjectURL(p.url));setPhotos([]);
    setProfileNotice("");setOthers([...others.filter(q=>q.id!==next.id),...(keep&&!draft.placeholder&&draft.id!==next.id?[draft]:[])]);
    setDraft(next);setReviewed(false);setAiError(null);setStep(0);
  }
  const freshDraft=()=>({...emptyDraft(),name:'Neues Projekt',autoName:true,company:{...profile.company},logo:profile.logo});
  function create(copy:boolean){
    switchDraft(copy?{...structuredClone(draft),autoName:false,id:uid(),quoteNumber:'',name:(draft.name||draft.jobTitle||'Angebot')+' (Kopie)',status:'Entwurf',updatedAt:new Date().toISOString()}:{...freshDraft(),updatedAt:new Date().toISOString()});
  }
  async function removeCurrent(){
    if(await confirmAction('Aktuelles Angebot und seine Sitzungsfotos löschen?')){switchDraft(others[0]||{...freshDraft(),placeholder:true},false);navigate('Meine Projekte');}
  }
  async function uploadLogo(file:File|undefined){
    if(!file)return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>2e6){alert('Bitte PNG, JPEG oder WebP bis 2 MB auswählen.');return;}
    const token=revision.current;
    try{
      const img=await createImageBitmap(file);
      const canvas=document.createElement('canvas'),scale=Math.min(1,480/img.width,200/img.height);
      canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
      canvas.getContext('2d')!.drawImage(img,0,0,canvas.width,canvas.height);img.close();
      if(token!==revision.current)return;
      update({logo:canvas.toDataURL('image/png')});
    }catch{alert('Dieses Logo konnte nicht gelesen werden.');}
  }
  async function toggleSpeech() {
    if (listening) { recRef.current?.stop(); return; }
    const Ctor = getSpeechCtor();
    if (!Ctor) { setSpeechSupported(false); return; }
    if(!await confirmAction("Der Browser kann Audio an seinen Sprachanbieter senden. Diktat mit fiktiven Angaben starten?"))return;
    const rec = new Ctor();
    rec.lang = "de-DE"; rec.continuous = true; rec.interimResults = false;
    rec.onresult = (e) => {
      let txt = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r?.isFinal) txt += r[0].transcript;
      }
      if (txt) editDraft((d) => ({ ...d, jobText: (d.jobText ? d.jobText.trimEnd() + " " : "") + txt.trim() }));
    };
    rec.onerror = (e) => setSpeechError(e.error === "not-allowed" ? "Mikrofonzugriff wurde verweigert. Bitte Text eintippen." : "Spracherkennung unterbrochen. Bitte erneut versuchen oder tippen.");
    rec.onend = () => setListening(false);
    setSpeechError(null);
    recRef.current = rec;
    try{rec.start();}catch{setSpeechError("Mikrofon konnte nicht gestartet werden.");return;}
    setListening(true);
  }

  function addPhotos(files: FileList | null) {
    if (!files) return;
    const valid=Array.from(files).filter(f=>f.type.startsWith("image/")&&f.type!=="image/svg+xml"&&f.size<=12_000_000).slice(0,Math.max(0,12-photos.length))
    if(valid.length!==files.length)alert("Maximal 12 Fotos bis je 12 MB. SVG wird nicht unterstützt.")
    const next = valid.map((f) => ({ id: uid(), url: URL.createObjectURL(f), name: f.name }));
    setPhotos((p) => [...p, ...next]);
  }
  function removePhoto(id: string) {
    setPhotos((p) => { const ph = p.find((x) => x.id === id); if (ph) URL.revokeObjectURL(ph.url); return p.filter((x) => x.id !== id); });
  }

  function setItem(id: string, patch: Partial<LineItem>) {
    editDraft((d) => ({ ...d, items: d.items.map((i) => (i.id === id ? { ...i, ...patch, ...(patch.unitPrice !== undefined ? { priceFromSample: false } : {}) } : i)) }));
  }
  function addItem(desc = "", origin: LineItem["origin"] = "manual") {
    editDraft((d) => ({ ...d, items: [...d.items, { id: uid(), description: desc, quantity: "", unit: "", unitPrice: "", priceFromSample: false, evidence: "", priceKey: "", origin }] }));
  }

  async function deleteAll() {
    if (!await confirmAction("Alle lokal gespeicherten Entwurfsdaten und Fotos löschen?")) return;
    localStorage.removeItem(STORAGE_KEY);localStorage.removeItem(BOOK_KEY);disk.current=null;setOthers([]);setProfile(initialProfile());setLoaded(true);
    if(recRef.current){recRef.current.onresult=null;recRef.current.stop();}setListening(false);
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]); setDraft({...emptyDraft(),placeholder:true});setPalette("A");setPage("Übersicht"); setAiError(null); setStep(0);
  }

  const canPrint = page==="Projekt" && issues.length === 0 && reviewed && step===3;
  const missingPriceKeys = draft.items.some((i) => !i.unitPrice.trim() && i.priceKey);

  return (
    <>
      <div onClickCapture={e=>{clickedButton.current=e.target instanceof Element?e.target.closest("button"):null;}} className={"no-print v-app theme-"+palette}>
        <Topbar page={page} navigate={navigate} create={()=>newProject(page==="Aufmaß")}/>
        {loaded&&page!=="Übersicht"&&page!=="Projekt"&&<div className="v-wrap"><button className="ap-back" onClick={goBack}>‹ {backLabel}</button></div>}
        {storageError&&<p className="ap-error" role="alert">{storageError}</p>}
        {!loaded?<div className="v-wrap v-section">{storageError?<button className="v-btn secondary" onClick={()=>location.reload()}>Erneut laden</button>:"Projektbestand wird geladen …"}</div>:
        page==="Projekt"?<div className="v-editor" key={draft.id}>
        <header className="v-editor-head"><div className="v-editor-title"><button onClick={goBack}>‹ {backLabel}</button><span> / </span>{draft.name||draft.jobTitle||"Neues Projekt"}</div>
          <nav className="mx-auto grid max-w-3xl grid-cols-4 gap-1 px-2 pb-2" aria-label="Schritte">
            {STEPS.map((s, i) => (
              <button key={s} aria-label={s} onClick={() => withMotion(() => setStep(i))} aria-current={step === i ? "step" : undefined}
                className={`min-h-11 rounded-md px-1 text-xs font-semibold sm:text-sm ${step === i ? "bg-accent text-accent-foreground" : "bg-primary-foreground/10 hover:bg-primary-foreground/20"}`}>
                <span className="block">{i + 1}</span><span className="block ap-step-label">{s}</span>
              </button>
            ))}
          </nav>
        </header>

        <main key={step} className="v-enter mx-auto max-w-3xl space-y-4 px-4 py-4">
          <div className="flex gap-2 rounded-lg border border-warning-foreground/30 bg-warning p-3 text-sm text-warning-foreground">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <p>Für den Praxistest nur fiktive Daten verwenden. {space?"Cloud-Bestand manuell speichern.":"Angebote bleiben in diesem Browser."} Fotos nur in der Sitzung.</p>
          </div>


          {step === 0 && (
            <>
              <section className="ap-panel ap-stack"><h2>Projekt</h2><div className="ap-grid"><Entry label="Projektname" value={draft.name} onChange={name=>update({name,autoName:false})}/><label className="ap-field">Bearbeitungsstatus<select value={draft.status} onChange={e=>update({status:e.target.value})}>{[...new Set([...statuses,draft.status])].map(x=><option key={x}>{x}</option>)}</select></label></div>
              <details><summary>Projekt verwalten</summary><div className="ap-actions"><button onClick={()=>create(true)}>Projekt duplizieren</button><button onClick={removeCurrent}>Projekt löschen</button><button onClick={exampleProject}>Fiktiven Beispielauftrag öffnen</button></div></details></section>
              <section className="rounded-xl border border-border bg-card p-4">
                <h2 className="mb-3 text-lg font-semibold">Angebot</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Field label="Angebotsnummer" value={draft.quoteNumber} onChange={(v) => update({ quoteNumber: v })} flag={!draft.quoteNumber.trim()} />
                  <Field label="Datum" type="date" value={draft.quoteDate} onChange={(v) => update({ quoteDate: v })} flag={!draft.quoteDate} />
                  <Field label="Gültig (Tage)" inputMode="numeric" value={draft.validDays} onChange={(v) => update({ validDays: v })} />
                </div>
              </section>
              <details className="ap-panel"><summary>Betriebsprofil · {draft.company.name||"einrichten"}</summary><div className="ap-stack"><PartyForm title="Ihr Betrieb" party={draft.company} required onChange={(p) => update({ company: { ...draft.company, ...p } })} />
              <section className="rounded-xl border border-border bg-card p-4">
                <Field label="USt-IdNr. / Steuernummer" value={draft.company.taxId} onChange={(v) => update({ company: { ...draft.company, taxId: v } })} />
              </section>
              <label className="ap-field">Betriebslogo (PNG, JPEG, WebP)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>void uploadLogo(e.target.files?.[0])}/></label>
              {draft.logo && <div><img src={draft.logo} alt="Betriebslogo" style={{maxHeight:65,maxWidth:160}}/><button onClick={()=>update({logo:''})}>Logo entfernen</button></div>}
              <button onClick={()=>{setProfile({...profile,company:{...draft.company},logo:draft.logo});setProfileNotice('Betriebsdaten für neue Angebote gespeichert.');}}>Als Betriebsprofil für neue Angebote speichern</button>
              <p role="status">{profileNotice}</p></div></details><PriceBook profile={profile} setProfile={setProfile}/>
              <PartyForm title="Kunde · Rechnungsadresse" party={draft.customer} required onChange={(p) => update({ customer: p })} />
            </>
          )}

          {step === 1 && (
            <>
              <Measurements d={draft} change={update}/>
              <section className="rounded-xl border border-border bg-card p-4">
                <Field label="Betreff" value={draft.jobTitle} onChange={(v) => update({ jobTitle: v })} placeholder="z. B. Renovierung Wohnzimmer" />
                <label className="mt-3 block">
                  <span className="mb-1 block text-sm font-medium">Auftragsbeschreibung</span>
                  <textarea value={draft.jobText} onChange={(e) => update({ jobText: e.target.value })} rows={8}
                    placeholder="Räume, Flächen mit m², Anzahl Türen/Heizkörper, Besonderheiten …"
                    className="w-full rounded-lg border border-input bg-card p-3 text-base outline-hidden focus:border-ring focus:ring-3 focus:ring-ring/30" />
                </label>
                <div className="mt-3">
                  {speechSupported === false ? (
                    <p className="flex gap-2 rounded-lg bg-muted p-3 text-sm text-muted-foreground"><MicOff className="size-4 shrink-0" />Spracheingabe wird von diesem Browser nicht unterstützt. Bitte tippen Sie die Beschreibung oder nutzen Sie die Diktierfunktion Ihrer Tastatur.</p>
                  ) : (
                    <button onClick={toggleSpeech} disabled={speechSupported === null} className={`${listening ? btnAccent : btnOutline} w-full`}>
                      {listening ? <><span className="size-2.5 animate-pulse rounded-full bg-destructive" /> Aufnahme stoppen</> : <><Mic className="size-5" /> Per Sprache diktieren</>}
                    </button>
                  )}
                  {speechError && <p className="mt-2 text-sm text-destructive">{speechError}</p>}
                  {listening && <p className="mt-2 text-xs text-muted-foreground">Spracherkennung läuft über den Browser-Anbieter und kann Audio an dessen Server senden.</p>}
                </div>
              </section>


              <section className="rounded-xl border border-border bg-card p-4">
                <h2 className="mb-1 text-lg font-semibold">Fotos</h2>
                <p className="mb-3 text-sm text-muted-foreground">Nur zur Ansicht und für den PDF-Ausdruck. Fotos bleiben bis zum Angebotswechsel oder Neuladen im Arbeitsspeicher. Eine Fotoanalyse ist nicht aktiviert.</p>
                <input ref={fileRef} type="file" accept="image/*" multiple capture="environment" className="hidden" data-testid="photo-input"
                  onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
                <button onClick={() => fileRef.current?.click()} className={`${btnOutline} w-full`}><Camera className="size-5" /> Foto aufnehmen / hochladen</button>
                {photos.length > 0 && (
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {photos.map((p) => (
                      <div key={p.id} className="relative overflow-hidden rounded-lg border border-border">
                        <img src={p.url} alt={p.name} className="aspect-square w-full object-cover" />
                        <button onClick={() => removePhoto(p.id)} aria-label={`Foto ${p.name} entfernen`}
                          className="absolute right-1 top-1 grid size-10 place-items-center rounded-full bg-foreground/80 text-background"><X className="size-5" /></button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="space-y-3 rounded-xl border border-border bg-card p-4">
                <h2 className="text-lg font-semibold">Positionen erzeugen</h2>
                <p className="text-sm text-muted-foreground">Leistungen durch Semikolon trennen, etwa „40 m² Wände streichen; Türen lackieren“. Preise nur bei eindeutiger Übereinstimmung mit der Preisliste.</p>
                <button onClick={runAI} disabled={draft.jobText.trim().length<10||draft.jobText.length>6000||busy} className={btnAccent+" w-full"}>
                  {busy?"Prüfung läuft …":online?"KI-Vorschau anfordern":"Vorschau simulieren · ohne KI"}
                </button>
                {preview&&<section aria-live="polite" className="space-y-3 break-words">
                  <h3>{preview.origin==="ai"?"KI-Vorschlag":"Lokale Simulation"}</h3>
                  {preview.items.map(it=><p key={it.id}>„{it.evidence}“ → {it.description} · {it.quantity||"offen"} {it.unit} · {it.unitPrice?it.unitPrice+" €/Einheit":"Preis offen"}</p>)}
                  {preview.questions.map((q,i)=><p key={i}>{q}</p>)}
                  <button className={btnOutline} onClick={()=>appendCandidates(preview.items,[...new Set([...draft.openQuestions,...preview.questions])],preview.origin)}>Geprüfte Vorschläge und Fragen übernehmen</button>
                </section>}
                {draft.jobText.trim().length < 10 && <p className="text-sm text-muted-foreground">Bitte zuerst mindestens 10 Zeichen Beschreibung eingeben.</p>}
                {draft.jobText.length>6000 && <p>Für die KI-Verarbeitung bitte auf 6.000 Zeichen kürzen.</p>}
                {aiError && (
                  <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm">
                    <p className="font-semibold text-destructive">KI nicht verfügbar: {aiError}</p>
                    <p className="mt-1">Alternativ steht eine <strong>regelbasierte Demo ohne KI</strong> zur Verfügung (einfacher Stichwortabgleich).</p>
                  </div>
                )}
                <button onClick={runDemo} disabled={draft.jobText.trim().length < 10} className={`${btnOutline} w-full`}>
                  <Wand2 className="size-5" /> Regelbasierte Demo (keine KI)
                </button>
              </section>
            </>
          )}

          {step === 2 && (
            <>
              <PickService profile={profile} apply={v=>update({items:[...draft.items,{...newLine(),...v}]})}/>
              {draft.generatedBy && (
                <div className="flex gap-2 rounded-lg bg-secondary p-3 text-sm">
                  <Info className="mt-0.5 size-4 shrink-0 text-primary" />
                  <p>{draft.generatedBy === "ai" ? "Entwurf durch KI erstellt." : "Entwurf durch regelbasierte Demo erstellt – keine KI."} Alle Werte prüfen. Leere, markierte Felder sind unbekannt und müssen ergänzt werden.</p>
                </div>
              )}
              {draft.items.length === 0 && <p className="rounded-xl border border-dashed border-border p-6 text-center text-muted-foreground">Noch keine Positionen. Erzeugen Sie Positionen im Schritt „Auftrag" oder fügen Sie sie manuell hinzu.</p>}
              {draft.items.map((it, idx) => {
                const iss = itemIssues(it);
                const line = lineNetCents(it.quantity, it.unitPrice);
                const room=draft.rooms.find(r=>r.id===it.roomId);
                const geometry=room && (it.surface==="wall"||it.surface==="ceiling") ? measure(room)[it.surface] : null;
                return (
                  <article key={it.id} data-testid="line-item" className={`rounded-xl border bg-card p-4 ${iss.length ? "border-warning-foreground/40" : "border-border"}`}>
                    <div className="mb-2 flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-primary">Pos. {idx + 1} {draft.rooms.find(r=>r.id===it.roomId)?.name} {it.surface==="wall"?"· Wände":it.surface==="ceiling"?"· Decke":""}</span>
                      <button onClick={() => update({ items: draft.items.filter((x) => x.id !== it.id) })} aria-label={`Position ${idx + 1} löschen`}
                        className="grid size-11 place-items-center rounded-lg text-destructive hover:bg-destructive/10"><Trash2 className="size-5" /></button>
                    </div>
                    <label className="block">
                      <span className="mb-1 flex items-center gap-1 text-sm font-medium">Leistung {iss.includes("description") && <span className="rounded bg-warning px-1.5 text-xs font-semibold text-warning-foreground">fehlt</span>}</span>
                      <textarea rows={2} value={it.description} onChange={(e) => setItem(it.id, { description: e.target.value })}
                        className="w-full rounded-lg border border-input bg-card p-3 text-base outline-hidden focus:border-ring focus:ring-3 focus:ring-ring/30" />
                    </label>
                    <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      <Field label="Menge" inputMode="decimal" value={it.quantity} onChange={(v) => setItem(it.id, { quantity: v })} flag={iss.includes("quantity")} />
                      <label className="block">
                        <span className="mb-1 flex items-center gap-1 text-sm font-medium">Einheit {iss.includes("unit") && <span className="rounded bg-warning px-1.5 text-xs font-semibold text-warning-foreground">fehlt</span>}</span>
                        <select value={it.unit} onChange={(e) => setItem(it.id, { unit: e.target.value })} className={`${inputCls} ${iss.includes("unit") ? "bg-warning/40" : ""}`}>
                          <option value="">– wählen –</option>
                          {[...new Set([...UNITS, ...(it.unit ? [it.unit] : [])])].map((u) => <option key={u} value={u}>{u}</option>)}
                        </select>
                      </label>
                      <div className="col-span-2 sm:col-span-1">
                        <Field label="EP netto (€)" inputMode="decimal" value={it.unitPrice} onChange={(v) => setItem(it.id, { unitPrice: v })} flag={iss.includes("unitPrice")} placeholder="0,00" />
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="text-muted-foreground">{it.priceFromSample && <span className="mr-2 rounded bg-secondary px-1.5 py-0.5 text-xs font-semibold text-primary">Musterpreis (illustrativ)</span>}
                        {it.origin === "suggestion" && <span className="rounded bg-secondary px-1.5 py-0.5 text-xs font-semibold text-primary">aus Vorschlag</span>}</span>
                      <span className="font-semibold">Gesamt: {line === null ? <span className="text-warning-foreground">unvollständig</span> : formatEuro(line)}</span>
                    </div>
                    {room&&<p className="ap-muted">Geometrisches Aufmaß: {geometry===null?"Maße prüfen":inputNumber(geometry)+" m²"}. Die Positionsmenge ist die für das Angebot angesetzte Menge.</p>}
                    <PickService profile={profile} unit={it.unit} apply={async v=>{if(await confirmAction("Leistungstext und EP dieser Position durch die Betriebsleistung ersetzen?"))setItem(it.id,v);}}/>
                    {it.priceNote&&<p className="ap-muted">Preisbasis bei Übernahme: {it.priceNote}</p>}
                    <Clarify d={draft} it={it} change={update}/>
                    {it.evidence && <p className="mt-2 border-l-2 border-accent pl-2 text-xs italic text-muted-foreground">Quelle: „{it.evidence}"</p>}
                  </article>
                );
              })}
              <div className="grid gap-2 sm:grid-cols-2">
                <button onClick={() => addItem()} className={btnOutline}><Plus className="size-5" /> Position hinzufügen</button>
                <button onClick={() => update({ items: applySamplePrices(draft.items) })} disabled={!missingPriceKeys} className={btnOutline}>
                  Leere Preise aus Musterpreisliste
                </button>
              </div>

              {draft.suggestions.length > 0 && (
                <section className="rounded-xl border border-dashed border-accent bg-card p-4">
                  <h2 className="mb-1 flex items-center gap-2 text-lg font-semibold"><Lightbulb className="size-5 text-accent" /> Vorgeschlagener Zusatzumfang</h2>
                  <p className="mb-3 text-sm text-muted-foreground">Nicht im Angebot enthalten. Nur übernehmen, wenn mit dem Kunden abgestimmt.</p>
                  <ul className="space-y-2">
                    {draft.suggestions.map((s) => (
                      <li key={s.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 rounded-lg bg-muted p-3">
                        <div className="min-w-0"><div className="font-medium">{s.description}</div><div className="text-sm text-muted-foreground">{s.reason}</div></div>
                        <button onClick={() => { addItem(s.description, "suggestion"); update({ suggestions: draft.suggestions.filter((x) => x.id !== s.id) }); }}
                          className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground"><Plus className="size-4" /> Übernehmen</button>
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              {draft.openQuestions.length > 0 && (
                <section className="rounded-xl border border-border bg-card p-4">
                  <h2 className="mb-2 text-lg font-semibold">Offene Fragen</h2>
                  <ul className="list-disc space-y-1 pl-5 text-sm">{draft.openQuestions.map((q, i) => <li key={i}><Entry label={q} value={draft.answers["job|"+q]||""} onChange={v=>update({answers:{...draft.answers,["job|"+q]:v}})}/></li>)}</ul>
                </section>
              )}
              <details className="rounded-xl border border-border bg-card p-4">
                <summary className="cursor-pointer text-base font-semibold">Musterpreisliste <span className="ml-1 rounded bg-warning px-1.5 text-xs font-semibold text-warning-foreground">illustrativ – keine echten Preise</span></summary>
                <table className="mt-3 w-full text-sm">
                  <tbody>
                    {SAMPLE_PRICE_LIST.map((e) => (
                      <tr key={e.key} className="border-b border-border"><td className="py-1.5 pr-2">{e.label}</td><td className="py-1.5 pr-2 text-muted-foreground">{e.unit}</td><td className="py-1.5 text-right">{formatEuro(e.priceCents)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </details>
            </>
          )}

          {step === 3 && (
            <>
              <section className="ap-panel ap-stack"><h2>Angebotsbedingungen</h2><div className="ap-grid">{([['site','Baustellenadresse (leer = Rechnungsadresse)'],['execution','Ausführungszeitraum'],['payment','Zahlungsbedingungen'],['requirements','Voraussetzungen'],['exclusions','Ausgeschlossene Leistungen']] as const).map(([k,l])=><Entry key={k} label={l} value={draft[k]} onChange={v=>update({[k]:v})}/>)}</div><label><input type="checkbox" checked={draft.grouped} onChange={e=>update({grouped:e.target.checked})}/> Positionen nach Räumen gruppieren</label></section>
              <section className="rounded-xl border border-border bg-card p-4">
                <h2 className="mb-3 text-lg font-semibold">Summen</h2>
                <div className="mb-3 max-w-40"><Field label="MwSt.-Satz (%)" inputMode="decimal" value={draft.vatRate} onChange={(v) => update({ vatRate: v })} flag={totals.vatRate === null} /></div>
                {totals.vatRate!==null && totals.vatRate!==19 && <Entry label="Begründung zur abweichenden Steuerbehandlung (für das Angebot)" value={draft.taxNote} onChange={taxNote=>update({taxNote})}/>}
                <dl className="space-y-1 text-base" data-testid="totals">
                  <div className="flex justify-between"><dt>Summe netto</dt><dd data-testid="net">{formatEuro(totals.netCents)}</dd></div>
                  <div className="flex justify-between"><dt>MwSt. {totals.vatRate === null ? "" : `${formatDecimal(totals.vatRate, 2)} %`}</dt><dd data-testid="vat">{formatEuro(totals.vatCents)}</dd></div>
                  <div className="flex justify-between border-t border-border pt-2 text-xl font-bold"><dt>Gesamt brutto</dt><dd data-testid="gross">{formatEuro(totals.grossCents)}</dd></div>
                </dl>
                {totals.incompleteCount > 0 && <p className="mt-2 text-sm text-warning-foreground">{totals.incompleteCount} Position(en) unvollständig – nicht in der Summe enthalten.</p>}
              </section>

              <section className="rounded-xl border border-border bg-card p-4">
                <h2 className="mb-3 text-lg font-semibold">Prüfung</h2>
                {issues.length > 0 ? (
                  <div data-testid="issues">
                    <p className="mb-2 font-semibold text-destructive">Vor dem Export bitte ergänzen ({issues.length}):</p>
                    <ul className="list-disc space-y-1 pl-5 text-sm">{issues.map((i) => <li key={i}>{i}</li>)}</ul>
                  </div>
                ) : (
                  <p className="flex items-center gap-2 font-semibold text-success"><Check className="size-5" /> Alle Pflichtangaben vorhanden.</p>
                )}
                <label className={`mt-4 flex min-h-12 items-center gap-3 rounded-lg border border-border p-3 ${issues.length ? "opacity-50" : ""}`}>
                  <input type="checkbox" className="size-6 accent-primary" checked={reviewed} disabled={issues.length > 0} onChange={(e) => setReviewed(e.target.checked)} />
                  <span className="text-sm">Ich habe alle Positionen, Mengen, Preise und Summen geprüft und bin für den Inhalt verantwortlich.</span>
                </label>
                <button onClick={async () => {
                  const version=revision.current
                  try{
                    await Promise.all(Array.from(document.querySelectorAll<HTMLImageElement>(".print-only img"),img=>img.decode()))
                    await document.fonts.ready
                    if(version===revision.current&&document.querySelector(".print-only"))window.print()
                  }catch{alert("Bild nicht druckbar. Bitte Foto oder Logo überprüfen.")}
                }} disabled={!canPrint} className={`${btnPrimary} mt-3 w-full`}>
                  <Printer className="size-5" /> PDF erstellen / drucken
                </button>
                <p className="mt-2 text-xs text-muted-foreground">Im Druckdialog „Als PDF speichern" wählen.</p>
              </section>
            </>
          )}
        </main>

        <footer className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-card/95 backdrop-blur-sm">
          <div className="mx-auto grid max-w-3xl grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 px-4 py-3">
            <button onClick={() => withMotion(() => setStep((s) => Math.max(0, s - 1)))} disabled={step === 0} className={btnOutline} aria-label="Zurück"><ChevronLeft className="size-5" /></button>
            <div className="min-w-0 text-center">
              <div className="text-xs text-muted-foreground">Brutto</div>
              <div className="truncate text-lg font-bold" data-testid="footer-gross">{formatEuro(totals.grossCents)}</div>
            </div>
            <button onClick={() => withMotion(() => setStep((s) => Math.min(3, s + 1)))} disabled={step === 3} className={btnPrimary}>Weiter <ChevronRight className="size-5" /></button>
          </div>
        </footer></div>:page==="Vorlagen"||page==="Preisliste"?<main key={page} className="v-wrap v-work v-enter"><h1>{page}</h1><p>{page==="Vorlagen"?"Wiederverwendbare Leistungstexte und Kalkulationen für neue Positionen.":"Deine Einheitspreise und dein Stundenverrechnungssatz."}</p>
        {page==="Preisliste"&&profile.services.length>0&&<div className="v-price-table"><table><thead><tr><th>Leistung</th><th>Einheit</th><th>EP netto</th></tr></thead><tbody>{profile.services.map(s=><tr key={s.id}><td>{s.name||"Unbenannte Leistung"}</td><td>{s.unit}</td><td>{servicePrice(s,profile.rate)?.value?servicePrice(s,profile.rate)!.value+" €":"Noch offen"}</td></tr>)}</tbody></table></div>}
        <PriceBook key={page} profile={profile} setProfile={setProfile} expanded/></main>:page==="Einstellungen"?<main key={page} className="v-wrap v-work v-enter"><h1>Einstellungen</h1><p>Betriebsdaten für neue Projekte und Darstellung des Arbeitsplatzes.</p>
        {panel}<PartyForm title="Betriebsprofil" party={profile.company} required={false} onChange={p=>setProfile({...profile,company:{...profile.company,...p}})}/>
        <div className="ap-panel"><Entry label="USt-IdNr. / Steuernummer" value={profile.company.taxId} onChange={taxId=>setProfile({...profile,company:{...profile.company,taxId}})}/></div>
        <section className="ap-panel"><h2>Farbpalette</h2><div className="v-palettes">{[['A','Werkstattblau'],['B','Anthrazit & Kupfer'],['C','Schieferblau & Salbei']].map(([key,title])=><button key={key} aria-pressed={palette===key} className={'palette-'+key} onClick={()=>setPalette(key!)}><i/>{title}</button>)}</div></section>
        {!space&&<details className="ap-panel"><summary>Lokale Daten verwalten</summary><p>Projekte und Betriebsprofil sind in diesem Browser gespeichert.</p><button onClick={deleteAll}>Alle lokalen Daten löschen</button></details>}</main>:
        <Dashboard key={page} page={page} quotes={[draft,...others].filter(q=>!q.placeholder)} navigate={navigate} create={()=>newProject()} open={openProject} example={exampleProject} startMeasure={()=>newProject(true)}/>}
        {page!=="Projekt"&&<footer className="v-foot"><div className="v-wrap"><b>AngebotPilot</b><span>{space?"Cloud · Manuell speichern":"Lokaler Arbeitsplatz"} · Nur fiktive Testdaten verwenden</span></div></footer>}
      </div>
      {canPrint && <PrintQuote draft={draft} photos={photos} />}
    </>
  );
}

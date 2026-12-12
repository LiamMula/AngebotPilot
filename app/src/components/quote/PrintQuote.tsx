import { computeTotals, formatEuro, priceToCents, lineNetCents, parseDecimal, formatDecimal, type QuoteDraft } from "@/lib/quote";

import {Fragment} from "react";

export type Photo = { id: string; url: string; name: string };

function addDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00");
  if (Number.isNaN(d.getTime())) return "";
  d.setDate(d.getDate() + days);
  return d.toLocaleDateString("de-DE");
}

function surfacePrefix(surface:string|undefined, description:string) {
  const label=surface==="wall"?"Wände":surface==="ceiling"?"Decke":"";
  return label && !description.trimStart().toLowerCase().startsWith(label.toLowerCase()) ? label+" · " : "";
}

export function PrintQuote({ draft, photos }: { draft: QuoteDraft; photos: Photo[] }) {
  const t = computeTotals(draft.items, draft.vatRate);
  const date = draft.quoteDate ? new Date(draft.quoteDate + "T00:00:00").toLocaleDateString("de-DE") : "";
  const valid = addDays(draft.quoteDate, parseDecimal(draft.validDays) ?? 30);
  const c = draft.company;
  const k = draft.customer;
  const anySample = draft.items.some((i) => i.priceFromSample);
  const groupName=(id?:string)=>draft.rooms.find(r=>r.id===id)?.name||"Weitere Leistungen";
  const order=[...new Set(draft.items.map(it=>it.roomId||""))];
  const rows=draft.grouped ? order.flatMap(id=>draft.items.filter(it=>(it.roomId||"")===id)) : draft.items;
  // Reserve space for the address block on page one. Each continuation owns its
  // table header, including in WebKit print engines that omit repeated theads.
  const pages:{it:typeof rows[number];index:number}[][]=[[]];
  let budget=24;
  rows.forEach((it,index)=>{
    const text=it.description+(!draft.grouped&&it.roomId?groupName(it.roomId):"");
    const cost=1+text.split("\n").reduce((n,line)=>n+Math.max(1,Math.ceil(line.length/43)),0)+(draft.grouped&&it.roomId!==rows[index-1]?.roomId?2:0);
    if(cost>budget && pages[pages.length-1]!.length){pages.push([]);budget=46;}
    pages[pages.length-1]!.push({it,index});budget-=cost;
  });
  return (
    <div className="print-only text-[11pt] leading-snug text-foreground" data-testid="print-quote">
      <div className="flex justify-between gap-6">
        <div>
          <div className="text-[9pt] text-muted-foreground">{[c.name, c.street, `${c.zip} ${c.city}`].join(" · ")}</div>
          <div className="mt-6">
            <div className="font-semibold">{k.name}</div>
            <div>{k.street}</div>
            <div>{k.zip} {k.city}</div>
          </div>
        </div>
        <div className="text-right">{draft.logo&&<img src={draft.logo} alt="Betriebslogo" style={{maxWidth:"42mm",maxHeight:"20mm",marginLeft:"auto"}}/>}
          <div className="text-lg font-bold text-primary">{c.name}</div>
          <div>{c.street}</div>
          <div>{c.zip} {c.city}</div>
          {c.phone && <div>Tel. {c.phone}</div>}
          {c.email && <div>{c.email}</div>}
          {c.taxId && <div>USt-IdNr./St.-Nr. {c.taxId}</div>}
        </div>
      </div>
      <h1 className="mt-10 text-2xl font-bold">Angebot {draft.quoteNumber}</h1>
      <div className="mt-1 text-[10pt]">Datum: {date} · Gültig bis: {valid}</div>
      {draft.jobTitle && <div className="mt-3 font-semibold">Betreff: {draft.jobTitle}</div>}
      <p className="mt-2">Baustelle: {draft.site || [k.street,k.zip+" "+k.city].join(", ")}</p>
      {pages.map((page,p)=><section key={p} className={p?'ap-continuation':''}>
      {p>0&&<div className="ap-report-head">{c.name} · Angebot {draft.quoteNumber} · Fortsetzung {p}</div>}
      <table className="mt-6 w-full border-collapse text-[10pt]">
        <thead>
          <tr className="border-b-2 border-primary text-left">
            <th className="py-1 pr-2">Pos.</th>
            <th className="py-1 pr-2">Leistung</th>
            <th className="py-1 pr-2 text-right">Menge</th>
            <th className="py-1 pr-2">Einh.</th>
            <th className="py-1 pr-2 text-right">EP netto</th>
            <th className="py-1 text-right">GP netto</th>
          </tr>
        </thead>
        <tbody>
          {page.map(({it,index:i},localIndex) => {
            const l = lineNetCents(it.quantity, it.unitPrice);
            const q = parseDecimal(it.quantity);
            return (
              <Fragment key={it.id}>{draft.grouped && draft.items.some(x=>x.roomId) && (localIndex===0||rows[i-1]?.roomId!==it.roomId)&&<tr className="ap-room-heading"><th colSpan={6}>{groupName(it.roomId)}</th></tr>}<tr className="print-avoid-break border-b border-border align-top">
                <td className="py-1.5 pr-2">{i + 1}</td>
                <td className="py-1.5 pr-2">{!draft.grouped&&it.roomId?groupName(it.roomId)+" · ":""}{surfacePrefix(it.surface,it.description)}{it.description}{it.priceFromSample ? " *" : ""}</td>
                <td className="py-1.5 pr-2 text-right">{q === null ? "" : formatDecimal(q)}</td>
                <td className="py-1.5 pr-2">{it.unit}</td>
                <td className="py-1.5 pr-2 text-right">{it.unitPrice ? formatEuro(priceToCents(it.unitPrice) ?? 0) : ""}</td>
                <td className="py-1.5 text-right">{l === null ? "" : formatEuro(l)}</td>
              </tr></Fragment>
            );
          })}
        </tbody>
      </table></section>)}
      <div className="print-avoid-break ml-auto mt-4 w-64 text-[10pt]">
        <div className="flex justify-between"><span>Summe netto</span><span>{formatEuro(t.netCents)}</span></div>
        <div className="flex justify-between"><span>zzgl. {formatDecimal(t.vatRate ?? 0, 2)} % MwSt.</span><span>{formatEuro(t.vatCents)}</span></div>
        <div className="mt-1 flex justify-between border-t-2 border-primary pt-1 font-bold"><span>Gesamt brutto</span><span>{formatEuro(t.grossCents)}</span></div>
      </div>
      <div className="ap-print-terms">{([["Ausführungszeitraum",draft.execution],["Zahlungsbedingungen",draft.payment],["Voraussetzungen",draft.requirements],["Ausgeschlossene Leistungen",draft.exclusions],["Steuerbehandlung",t.vatRate!==19?draft.taxNote:""]] as const).filter(([,v])=>v.trim()).map(([label,v])=><p key={label}><b>{label}</b><br/>{v}</p>)}</div>
      {anySample && <p className="mt-4 text-[9pt]">* Preis aus illustrativer Musterpreisliste – keine verbindliche Kalkulation.</p>}
      {photos.length > 0 && (
        <div className="print-avoid-break mt-8">
          <div className="font-semibold">Fotos zum Auftrag</div>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {photos.map((p) => <img key={p.id} src={p.url} alt={p.name} className="h-32 w-full object-cover" />)}
          </div>
        </div>
      )}
      <p className="mt-8 text-[9pt] text-muted-foreground">
        Erstellt mit AngebotPilot (Prototyp). Dieses Dokument ist ein Demo-Ausdruck und wurde vor der Ausgabe manuell geprüft.
      </p>
    </div>
  );
}

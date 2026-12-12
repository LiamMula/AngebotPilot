// Client-safe quote model, calculations, validation, sample data and rule-based demo.

import type { Room } from "./workshop";

export type LineItem = {
  roomId?: string; surface?: string; priceNote?: string;
  id: string;
  description: string;
  quantity: string; // German decimal text, "" = unknown
  unit: string;
  unitPrice: string; // net EUR, German decimal text, "" = unknown
  priceFromSample: boolean;
  evidence: string;
  priceKey: string; // sample price list key, "" = none
  origin: "ai" | "demo" | "manual" | "suggestion";
};

export type Suggestion = { id: string; description: string; reason: string };

export type Party = {
  name: string;
  street: string;
  zip: string;
  city: string;
  phone: string;
  email: string;
};

export type Company = Party & { taxId: string };

export type QuoteDraft = {
  updatedAt?:string; placeholder?:boolean;
  id:string; name:string; autoName?:boolean; status:string; rooms:Room[]; answers:Record<string,string>; logo:string; site:string; execution:string; payment:string; requirements:string; exclusions:string; grouped:boolean; taxNote:string;
  company: Company;
  customer: Party;
  quoteNumber: string;
  quoteDate: string;
  validDays: string;
  jobTitle: string;
  jobText: string;
  vatRate: string;
  items: LineItem[];
  suggestions: Suggestion[];
  openQuestions: string[];
  generatedBy: "ai" | "demo" | null;
};

export type PriceListEntry = {
  key: string;
  label: string;
  unit: string;
  priceCents: number;
  keywords: string[];
};

/** ILLUSTRATIVE ONLY – not real market prices. */
export const SAMPLE_PRICE_LIST: PriceListEntry[] = [
  { key: "abdecken", label: "Abdecken und Abkleben von Böden, Fenstern, Möbeln", unit: "m²", priceCents: 220, keywords: ["abdecken", "abkleben"] },
  { key: "wand_streichen", label: "Wandflächen streichen, 2× Dispersion weiß", unit: "m²", priceCents: 950, keywords: ["wand", "wände", "wandfläche"] },
  { key: "decke_streichen", label: "Deckenflächen streichen, 2× Dispersion weiß", unit: "m²", priceCents: 1100, keywords: ["decke", "decken"] },
  { key: "spachteln", label: "Spachtelarbeiten Q2, Risse und Löcher schließen", unit: "m²", priceCents: 850, keywords: ["spachtel", "risse", "löcher"] },
  { key: "tapete_entfernen", label: "Alte Tapete entfernen und entsorgen", unit: "m²", priceCents: 600, keywords: ["tapete entfernen", "alte tapete", "tapeten entfernen"] },
  { key: "raufaser", label: "Raufaser tapezieren", unit: "m²", priceCents: 1200, keywords: ["raufaser", "tapezieren"] },
  { key: "tuer_lackieren", label: "Innentür inkl. Zarge lackieren", unit: "Stk", priceCents: 8500, keywords: ["tür", "türen"] },
  { key: "heizkoerper", label: "Heizkörper lackieren", unit: "Stk", priceCents: 6500, keywords: ["heizkörper"] },
  { key: "fenster_lackieren", label: "Fensterrahmen lackieren", unit: "Stk", priceCents: 7000, keywords: ["fenster"] },
  { key: "fassade", label: "Fassade reinigen und streichen", unit: "m²", priceCents: 1800, keywords: ["fassade", "außenwand"] },
  { key: "stunde", label: "Arbeitsstunde Malergeselle", unit: "Std", priceCents: 5200, keywords: ["stunde", "stunden"] },
  { key: "anfahrt", label: "Anfahrtspauschale", unit: "pauschal", priceCents: 3500, keywords: ["anfahrt"] },
];

export const SAMPLE_JOB_TEXT =
  "Wohnzimmer und Flur renovieren. Im Wohnzimmer die Wände streichen, ca. 48 m². Die Decke im Wohnzimmer streichen, 22 m². " +
  "Im Flur die alte Tapete entfernen und neu mit Raufaser tapezieren. 2 Türen lackieren. " +
  "Heizkörper eventuell auch lackieren, Anzahl noch unklar. Möbel bleiben teilweise im Raum.";

export const UNITS = ["m²", "m", "Stk", "Std", "pauschal", "l"];

export function uid(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function emptyParty(): Party {
  return { name: "", street: "", zip: "", city: "", phone: "", email: "" };
}

export function emptyDraft(): QuoteDraft {
  return {
    id:uid(), name:"", status:"Entwurf",rooms:[], answers:{}, logo:"",site:"", execution:"",payment:"",requirements:"",exclusions:"",grouped:true,taxNote:"",
    company: { ...emptyParty(), taxId: "" },
    customer: emptyParty(),
    quoteNumber: "",
    quoteDate: new Date().toISOString().slice(0, 10),
    validDays: "30",
    jobTitle: "",
    jobText: "",
    vatRate: "19",
    items: [],
    suggestions: [],
    openQuestions: [],
    generatedBy: null,
  };
}

export function sampleDraft(): QuoteDraft {
  return {
    ...emptyDraft(),
    company: {
      name: "Malerbetrieb Beispiel GmbH (fiktiv)",
      street: "Musterweg 1",
      zip: "12345",
      city: "Beispielstadt",
      phone: "0000 000000",
      email: "info@beispiel.invalid",
      taxId: "DE000000000",
    },
    customer: {
      name: "Erika Mustermann (fiktiv)",
      street: "Beispielstraße 7",
      zip: "12345",
      city: "Beispielstadt",
      phone: "",
      email: "",
    },
    quoteNumber: "DEMO-2026-001",
    jobTitle: "Renovierung Wohnzimmer und Flur",
    jobText: SAMPLE_JOB_TEXT,
  };
}

/** Parse German decimal text ("1.234,5", "12,5", "12.5"). Returns null when empty/invalid/negative. */
export function parseDecimal(input: string): number | null {
  let s = input.trim().replace(/\s|€/g, "");
  if (!s) return null;
  if (s.includes(",")) {
    if(!/^(?:\d+|\d{1,3}(?:\.\d{3})+),\d+$/.test(s))return null;
    s=s.replace(/\./g,"").replace(",",".");
  }
  if (!/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) && n <= 100000000 ? n : null;
}

/** Price text to integer cents, rounded to the cent. */
export function priceToCents(input: string): number | null {
  if(parseDecimal(input)===null)return null;
  let text=input.trim().replace(/\s|€/g,"");
  if(text.includes(","))text=text.replace(/\./g,"").replace(",",".");
  const [whole="0",fraction=""]=text.split(".");
  return Number(whole)*100+Number(fraction.padEnd(2,"0").slice(0,2))+(Number(fraction[2]||0)>=5?1:0);
}

/** Line net in cents: quantity (up to 3 decimals) × unit price cents, rounded half-up to the cent. */
export function lineNetCents(quantity: string, unitPrice: string): number | null {
  const q = parseDecimal(quantity);
  const p = priceToCents(unitPrice);
  if (q === null || p === null) return null;
  const qMilli = Math.round(q * 1000);
  return Number.isSafeInteger(qMilli*p) ? Math.round((qMilli * p) / 1000) : null;
}

export type Totals = {
  netCents: number;
  vatCents: number;
  grossCents: number;
  vatRate: number | null;
  incompleteCount: number;
};

export function computeTotals(items: LineItem[], vatRateText: string): Totals {
  let net = 0;
  let incomplete = 0;
  for (const it of items) {
    const l = lineNetCents(it.quantity, it.unitPrice);
    if (l === null) incomplete++;
    else net += l;
  }
  const rate = parseDecimal(vatRateText);
  const validRate = rate !== null && rate <= 100 ? rate : null;
  const vat = validRate === null ? 0 : Math.round((net * Math.round(validRate * 100)) / 10000);
  return { netCents: net, vatCents: vat, grossCents: net + vat, vatRate: validRate, incompleteCount: incomplete };
}

export function formatEuro(cents: number): string {
  return new Intl.NumberFormat("de-DE", { style: "currency", currency: "EUR" }).format(cents / 100);
}

export function formatDecimal(n: number, max = 3): string {
  return new Intl.NumberFormat("de-DE", { maximumFractionDigits: max }).format(n);
}

export type ItemIssue = "description" | "quantity" | "unit" | "unitPrice";

export function itemIssues(it: LineItem): ItemIssue[] {
  const out: ItemIssue[] = [];
  if (!it.description.trim() || (it.surface && /^(Wandflächen|Deckenfläche) bearbeiten$/.test(it.description.trim()))) out.push("description");
  if (parseDecimal(it.quantity) === null || (parseDecimal(it.quantity) ?? 0)<0.001 || !/^\d+(?:[.,]\d{1,3})?$/.test(it.quantity.trim().replace(/\.(?=\d{3}(?:\.|,))/g,""))) out.push("quantity");
  if (!it.unit.trim()) out.push("unit");
  if (priceToCents(it.unitPrice) === null || (parseDecimal(it.unitPrice)??0)>1000000) out.push("unitPrice");
  if (!out.length && lineNetCents(it.quantity,it.unitPrice) === null) out.push("quantity");
  return out;
}

export function draftIssues(d: QuoteDraft): string[] {
  const out: string[] = [];
  if (!d.company.name.trim()) out.push("Firmenname fehlt");
  if (!d.company.street.trim() || !d.company.city.trim()) out.push("Firmenanschrift unvollständig");
  if (!d.customer.name.trim()) out.push("Kundenname fehlt");
  if (!d.customer.street.trim() || !d.customer.city.trim()) out.push("Kundenanschrift unvollständig");
  if (!d.quoteNumber.trim()) out.push("Angebotsnummer fehlt");
  if (!d.quoteDate) out.push("Angebotsdatum fehlt");
  if (!d.jobTitle.trim()) out.push("Betreff fehlt");
  if (!d.company.zip.trim() || !d.customer.zip.trim()) out.push("Postleitzahl der Anschrift fehlt");
  if (!/^\d{1,3}$/.test(d.validDays) || Number(d.validDays)<1) out.push("Gültigkeit muss 1 bis 999 Tage betragen");
  const rate = parseDecimal(d.vatRate);
  if (rate === null || rate > 100 || !/^\d+(?:[.,]\d{1,2})?$/.test(d.vatRate.trim())) out.push("MwSt.-Satz ungültig");
  if(rate!==null && rate!==19 && !d.taxNote.trim())out.push("Begründung zur abweichenden Steuerbehandlung ergänzen");
  if (d.items.length === 0) out.push("Keine Positionen vorhanden");
  d.items.forEach((it, i) => {
    const iss = itemIssues(it);
    if (iss.length) out.push(`Position ${i + 1}: ${iss.map(issueLabel).join(", ")} fehlt`);
  });
  return out;
}

export function issueLabel(i: ItemIssue): string {
  return { description: "Beschreibung", quantity: "Menge", unit: "Einheit", unitPrice: "Einzelpreis" }[i];
}

export function centsToInput(cents: number): string {
  return (cents / 100).toFixed(2).replace(".", ",");
}

/** Fill only blank prices from the illustrative sample list, matched by unit-compatible key. */
export function applySamplePrices(items: LineItem[]): LineItem[] {
  return items.map((it) => {
    if (it.unitPrice.trim()) return it;
    const entry = SAMPLE_PRICE_LIST.find((e) => e.key === it.priceKey);
    if (!entry || (it.unit && it.unit !== entry.unit)) return it;
    return { ...it, unitPrice: centsToInput(entry.priceCents), unit: it.unit || entry.unit, priceFromSample: true };
  });
}

const UNIT_PATTERNS: { re: RegExp; unit: string }[] = [
  { re: /(\d+(?:[.,]\d+)?)\s*(?:m²|m2|qm|quadratmeter)/gi, unit: "m²" },
  { re: /(\d+(?:[.,]\d+)?)\s*(?:lfm|laufmeter|meter)\b/gi, unit: "m" },
  { re: /(\d+(?:[.,]\d+)?)\s*(?:std\.?|stunden)\b/gi, unit: "Std" },
];

const COUNT_WORDS: Record<string, number> = { ein: 1, eine: 1, einen: 1, zwei: 2, drei: 3, vier: 4, fünf: 5, sechs: 6 };

/**
 * Rule-based DEMO (not AI): keyword-matches sentences against the sample price list.
 * Takes a quantity only when the same sentence states exactly one number in the entry's unit.
 */
export function ruleBasedDemo(text: string): { items: LineItem[]; questions: string[]; suggestions:Suggestion[] } {
  const sentences = text.split(/(?<=[.!?\n])\s+/).map((s) => s.trim()).filter(Boolean);
  const items: LineItem[] = [];
  const questions: string[] = [];
  const suggestions:Suggestion[]=[];
  for (const sentence of sentences) {
    const lower = sentence.toLowerCase();
    for (const entry of SAMPLE_PRICE_LIST) {
      if (!entry.keywords.some((k) => lower.includes(k))) continue;
      if (entry.key === "raufaser" && lower.includes("entfernen") && !lower.includes("raufaser")) continue;
      if (entry.key === "wand_streichen" && !/(streich|anstrich)/.test(lower)) continue;
      if (entry.key === "decke_streichen" && !/(streich|anstrich)/.test(lower)) continue;
      let qty = "";
      if (entry.unit === "Stk") {
        const m = lower.match(/\b(\d+|ein|eine|einen|zwei|drei|vier|fünf|sechs)\s+(?:\w+\s)?(?:türen|tür|heizkörper|fenster)/);
        if (m && m[1]) qty = String(COUNT_WORDS[m[1]] ?? m[1]);
      } else {
        const pat = UNIT_PATTERNS.find((p) => p.unit === entry.unit);
        if (pat) {
          const found = [...sentence.matchAll(pat.re)];
          if (found.length === 1 && found[0]?.[1]) qty = found[0][1].replace(".", ",");
        }
      }
      if (/\b(?:nicht|kein\w*|ohne)\b/i.test(sentence)) continue;
      if (/eventuell|vielleicht|optional|möglicherweise/i.test(sentence)) {
        if(!suggestions.some(s=>s.description===sentence))suggestions.push({id:uid(),description:sentence,reason:"Umfang laut Beschreibung noch offen."});
        continue;
      }
      const action:Record<string,RegExp> = {tuer_lackieren:/lackier/i, fenster_lackieren:/lackier/i, heizkoerper:/lackier/i,spachteln:/spachtel/i, tapete_entfernen:/entfern/i,raufaser:/tapezier/i};
      if(action[entry.key] && !action[entry.key]!.test(sentence))continue;
      if(SAMPLE_PRICE_LIST.filter(e=>e.keywords.some(k=>lower.includes(k))).length>1)qty="";
      if(items.some(it=>it.evidence===sentence))continue;
      const id = uid();
      items.push({ id, description: sentence, quantity: qty, unit: entry.unit, unitPrice: "", priceFromSample: false, evidence: sentence, priceKey: entry.key, origin: "demo" });
      if (!qty) questions.push(`Menge für „${entry.label}" klären.`);
    }
  }
  return { items, questions,suggestions };
}

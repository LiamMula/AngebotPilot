import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { z } from "zod";
import { SAMPLE_PRICE_LIST } from "./quote";

const aiSchema = z.object({
  items: z.array(
    z.object({
      description: z.string(),
      quantity: z.number().nullable(),
      unit: z.string().nullable(),
      priceListKey: z.string().nullable(),
      evidence: z.string(),
    }),
  ),
  suggestions: z.array(z.object({ description: z.string(), reason: z.string() })),
  openQuestions: z.array(z.string()),
});

export type AiQuoteResult =
  | { ok: true; data: z.infer<typeof aiSchema> }
  | { ok: false; reason: string };

const jsonSchema = {
  type: "object",
  additionalProperties: false,
  required: ["items", "suggestions", "openQuestions"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["description", "quantity", "unit", "priceListKey", "evidence"],
        properties: {
          description: { type: "string" },
          quantity: { type: ["number", "null"] },
          unit: { type: ["string", "null"] },
          priceListKey: { type: ["string", "null"] },
          evidence: { type: "string" },
        },
      },
    },
    suggestions: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["description", "reason"],
        properties: { description: { type: "string" }, reason: { type: "string" } },
      },
    },
    openQuestions: { type: "array", items: { type: "string" } },
  },
};

const INSTRUCTIONS = `Du strukturierst Auftragsbeschreibungen eines Malerbetriebs in Angebotspositionen (Deutsch).
Strenge Regeln:
- Erstelle "items" NUR für Arbeiten, die der Text ausdrücklich beauftragt. "evidence" ist das wörtliche Zitat aus dem Text.
- "quantity" NUR setzen, wenn die Zahl für genau diese Arbeit im Text steht. Sonst null. Niemals schätzen, umrechnen oder Flächen berechnen.
- "unit" nur setzen, wenn sie im Text steht oder eindeutig aus der Zählweise folgt (z. B. "2 Türen" -> "Stk"). Sonst null.
- Keine Preise erfinden. "priceListKey": Schlüssel der passenden Musterpreisliste-Position oder null.
- Arbeiten, die nur eventuell/vielleicht erwähnt werden oder fachlich naheliegen (z. B. Abdecken, Spachteln), gehören in "suggestions", nicht in "items".
- "openQuestions": fehlende Angaben, die der Betrieb klären muss.
Musterpreisliste-Schlüssel: ${SAMPLE_PRICE_LIST.map((e) => `${e.key} (${e.label}, ${e.unit})`).join("; ")}`;

export async function structureJobWithAi(jobText: string): Promise<AiQuoteResult> {
  if (!process.env["LOVABLE_API_KEY"]) return { ok: false, reason: "KI ist nicht konfiguriert." };
  try {
    const stream = await streamResponse({
      model: "openai/gpt-6-astra",
      instructions: INSTRUCTIONS,
      input: [{ role: "user", content: `Auftragsbeschreibung:\n"""${jobText}"""` }],
      text: { format: { type: "json_schema", name: "angebot", schema: jsonSchema, strict: true } },
    });
    let text = "";
    let done = "";
    for await (const ev of stream) {
      if (ev.type === "response.output_text.delta") text += ev.delta;
      else if (ev.type === "response.output_text.done") done = ev.text;
    }
    const raw = done || text;
    const parsed = aiSchema.safeParse(JSON.parse(raw));
    if (!parsed.success) {
      console.error("AI output schema mismatch", parsed.error.message);
      return { ok: false, reason: "Die KI-Antwort hatte ein unerwartetes Format." };
    }
    const keys = new Set(SAMPLE_PRICE_LIST.map((e) => e.key));
    // Guard: drop quantities whose number does not literally appear in the job text.

    const data = {
      ...parsed.data,
      items: parsed.data.items.filter(it=>it.evidence.trim().length>0 && jobText.includes(it.evidence) && !/\b(eventuell|vielleicht|optional|nicht|keine?)\b/i.test(it.evidence)).map((it) => {
        const normalized=it.evidence.replace(/\./g,",");
        const qStr = it.quantity === null ? null : String(it.quantity).replace(".", ",");
        const quantity = qStr !== null && new RegExp(`(^|[^\\d,])${qStr}([^\\d,]|$)`).test(normalized) ? it.quantity : null;
        return { ...it, quantity, priceListKey: it.priceListKey && keys.has(it.priceListKey) ? it.priceListKey : null };
      }),
    };
    return { ok: true, data };
  } catch (err) {
    if (err instanceof GatewayError) {
      console.error("AI gateway error", err.code, err.httpStatus, err.ids);
      if (err.httpStatus === 402) return { ok: false, reason: "KI-Guthaben aufgebraucht." };
      if (err.httpStatus === 429) return { ok: false, reason: "KI ist gerade ausgelastet. Bitte später erneut versuchen." };
      return { ok: false, reason: "Die KI ist momentan nicht erreichbar." };
    }
    console.error("AI structuring failed", err);
    return { ok: false, reason: "Die KI-Verarbeitung ist fehlgeschlagen." };
  }
}

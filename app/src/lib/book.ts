import { z } from "zod";
const text = z.string();
function fields(names: string) {
  return Object.fromEntries(names.split(" ").map((k) => [k, text]));
}
const party = fields("name street zip city phone email");
const company = z.strictObject({ ...party, taxId: text });
const logo = text.regex(/^(?:data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/=]+)?$/);
const room = z.strictObject({
  ...fields("id name length width height wall ceiling"),
  cuts: z.array(z.strictObject(fields("id kind width height area"))),
});
const item = z.strictObject({
  ...fields("id description quantity unit unitPrice evidence priceKey"),
  priceFromSample: z.boolean(),
  origin: z.enum(["manual", "demo", "ai", "suggestion"]),
  roomId: text.optional(),
  surface: text.optional(),
  priceNote: text.optional(),
});
const quote = z.strictObject({
  ...fields(
    "name status site execution payment requirements exclusions taxNote quoteNumber quoteDate validDays jobTitle jobText vatRate",
  ),
  id: text.trim().min(1),
  logo,
  company,
  customer: z.strictObject(party),
  grouped: z.boolean(),
  rooms: z.array(room),
  items: z.array(item),
  answers: z.record(text, text),
  suggestions: z.array(z.strictObject(fields("id description reason"))),
  openQuestions: z.array(text),
  generatedBy: z.enum(["demo", "ai"]).nullable(),
  placeholder: z.boolean().optional(),
  autoName: z.boolean().optional(),
  updatedAt: text.optional(),
});
const book = z.strictObject({
  active: text,
  palette: z.enum(["A", "B", "C"]),
  quotes: z.array(quote).min(1),
  profile: z.strictObject({
    company,
    logo,
    rate: text,
    services: z.array(
      z.strictObject(
        fields("id name unit mode fixed material materialUnit consumption minutes markup"),
      ),
    ),
  }),
});
export function snapshot(raw: string) {
  const parsed = book.parse(JSON.parse(raw));
  const ids = new Set(parsed.quotes.map((q) => q.id));
  if (
    ids.size !== parsed.quotes.length ||
    !ids.has(parsed.active) ||
    new TextEncoder().encode(raw).length > 4000000
  )
    throw Error("Bestand prüfen");
  return { version: 1, book: parsed };
}
export function restore(value: unknown) {
  const data = z.strictObject({ version: z.literal(1), book }).parse(value);
  return JSON.stringify(snapshot(JSON.stringify(data.book)).book);
}

// PostgreSQL jsonb can reorder keys in free-form answer maps.
export function equivalent(a: unknown, b: unknown) {
  function normalize(value: unknown): unknown {
    if (Array.isArray(value)) return value.map(normalize);
    if (value && typeof value === "object")
      return Object.fromEntries(
        Object.entries(value)
          .sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))
          .map(([k, v]) => [k, normalize(v)]),
      );
    return value;
  }
  return JSON.stringify(normalize(a)) === JSON.stringify(normalize(b));
}

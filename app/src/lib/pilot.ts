import { parseDecimal } from "./quote.ts";
export function clauses(text: string) {
  const parts = text
    .split(/[;\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  if (text.length > 6000 || !parts.length || parts.length > 30) throw Error("Umfang");
  return parts;
}
export const catalog: Record<string, [string, string]> = {
  wall: ["Wände streichen", "m²"],
  ceiling: ["Decke streichen", "m²"],
  door: ["Türen lackieren", "Stk"],
  paper: ["Tapete entfernen", "m²"],
};
export const keys = [...Object.keys(catalog), "unknown"];
export function verifyParts(parts: string[], choices: string[]) {
  if (
    !Array.isArray(choices) ||
    choices.length !== parts.length ||
    choices.some((key) => !keys.includes(key))
  )
    throw Error("Ungültige Modellantwort");
  return parts.map((evidence, index) => {
    const key = choices[index]!;
    const review = (question: string) => ({ evidence, question, quantity: null, key: null });
    if (parts.indexOf(evidence) !== index) return review("Doppelte Position prüfen");
    if (key === "unknown") return review("Welche Leistung ist beauftragt?");
    const [label, unit] = catalog[key]!;
    // Accept only a complete clause, with exactly one bound quantity and compatible unit.
    const normalized = evidence.replace(/\s+/gu, " ").trim();
    if (normalized === label)
      return { key, evidence, quantity: null, question: "Welche Menge in " + unit + "?" };
    const amount = unit === "Stk" ? "([1-9]\\d{0,4})" : "(\\d{1,5}(?:,\\d{1,3})?) m²";
    const match =
      new RegExp("^" + amount + " " + label + "$", "iu").exec(normalized) ??
      new RegExp("^" + label + " " + amount + "$", "iu").exec(normalized);
    if (!match || !((parseDecimal(match[1]!) ?? 0) > 0))
      return review("Umfang, Beauftragung und Menge bestätigen");
    return { key, evidence, quantity: match[1]!, question: null };
  });
}

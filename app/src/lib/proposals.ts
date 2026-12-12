import { catalog, clauses, normalizeClause, verifyParts } from "./pilot";
import { type Profile, newLine, servicePrice } from "./workshop";
import { parseDecimal, type LineItem } from "./quote";
export function propose(text: string, profile: Profile, choices?: string[]) {
  const parts = clauses(text);
  const local = parts.map(
    (part) =>
      Object.keys(catalog).find((k) =>
        normalizeClause(part).toLowerCase().includes(catalog[k]![0].toLowerCase()),
      ) ?? "unknown",
  );
  const rows = verifyParts(parts, choices ?? local);
  const items: LineItem[] = [],
    questions: string[] = [];
  const origin = choices ? "ai" : "demo";
  for (const row of rows) {
    if (row.question) questions.push(row.evidence + " – " + row.question);
    if (!row.key) continue;
    const [description, unit] = catalog[row.key]!;
    const matches = profile.services.filter((s) => s.name === description && s.unit === unit);
    const price = matches.length === 1 ? servicePrice(matches[0]!, profile.rate) : null;
    const unitPrice = price && (parseDecimal(price.value) ?? 0) > 0 ? price.value : "";
    if (!unitPrice) questions.push(description + " – Welcher Betriebspreis gilt je " + unit + "?");
    items.push({
      ...newLine(),
      description,
      unit,
      quantity: row.quantity ?? "",
      unitPrice,
      origin,
      evidence: row.evidence,
      ...(unitPrice ? { priceNote: price!.note } : {}),
    });
  }
  return { items, questions, origin } as const;
}

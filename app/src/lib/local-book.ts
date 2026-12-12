import { emptyDraft, type QuoteDraft } from "./quote";
import { blankRoom, blankService, newLine, type Profile } from "./workshop";

// Check fields used by the editor without stripping older or additional properties.
function shape(value: unknown, model: object) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("Objekt fehlt");
  const data = value as Record<string, unknown>;
  for (const [key, example] of Object.entries(model)) {
    const field = data[key];
    if (example === null) continue;
    if (Array.isArray(example)) {
      if (!Array.isArray(field)) throw Error("Liste fehlt");
    } else if (typeof example === "object") shape(field, example);
    else if (typeof field !== typeof example) throw Error("Feld ungültig");
  }
}
export function localDraft(value: unknown): QuoteDraft {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw Error("Entwurf fehlt");
  const defaults = emptyDraft();
  const q = { ...defaults, ...value };
  shape(q, defaults);
  if (!q.id.trim()) throw Error("Projektkennung fehlt");
  for (const item of q.items) shape(item, newLine());
  for (const room of q.rooms) {
    shape(room, blankRoom());
    for (const cut of room.cuts) shape(cut, { id: "", kind: "", width: "", height: "", area: "" });
  }
  for (const suggestion of q.suggestions)
    shape(suggestion, { id: "", description: "", reason: "" });
  if ([...q.openQuestions, ...Object.values(q.answers)].some((v) => typeof v !== "string"))
    throw Error("Rückfragen ungültig");
  return q;
}
export function readLocalBook(raw: string) {
  const data = JSON.parse(raw);
  if (!Array.isArray(data?.quotes) || !data.quotes.length) throw Error("Keine Entwürfe");
  shape(data.profile, { company: emptyDraft().company, services: [], logo: "", rate: "" });
  for (const service of data.profile.services) shape(service, blankService());
  const quotes: QuoteDraft[] = data.quotes.map(localDraft);
  if (new Set(quotes.map((q) => q.id)).size !== quotes.length)
    throw Error("Doppelte Projektkennung");
  return { quotes, active: data.active, profile: data.profile as Profile, palette: data.palette };
}

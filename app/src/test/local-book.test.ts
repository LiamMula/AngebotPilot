import { it, expect } from "vitest";
import { readLocalBook, localDraft } from "../lib/local-book";
import { emptyDraft } from "../lib/quote";
const q = emptyDraft();
const profile = { company: q.company, logo: "", rate: "", services: [] };
const load = (quotes: unknown[], p: unknown = profile) =>
  readLocalBook(JSON.stringify({ quotes, profile: p }));
it("sperrt unvollständige Profile und doppelte Projektkennungen", () => {
  expect(() => load([q], { ...profile, services: undefined })).toThrow();
  expect(() => load([q, q])).toThrow();
});
it("sperrt fehlerhafte Felder vor der Anzeige", () => {
  for (const data of [
    { items: [{}] },
    { rooms: [null] },
    { customer: null },
    { name: 2 },
    { answers: [] },
  ])
    expect(() => load([{ ...q, ...data }])).toThrow();
});
it("ergänzt ältere Entwürfe und erhält zusätzliche Felder", () => {
  expect(localDraft({ jobTitle: "Alt", custom: "Wert" })).toMatchObject({
    jobTitle: "Alt",
    custom: "Wert",
    rooms: [],
  });
  expect(load([q]).quotes[0]).toEqual(q);
});

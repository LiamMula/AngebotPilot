import { test, expect } from "vitest";
import { snapshot, restore } from "../lib/book";
import { emptyDraft } from "../lib/quote";
const q = emptyDraft();
const data = {
  active: q.id,
  quotes: [q],
  palette: "A",
  profile: { company: q.company, logo: "", services: [], rate: "" },
};
test("Rücklesen ohne Änderung", () =>
  expect(JSON.parse(restore(snapshot(JSON.stringify(data))))).toEqual(data));
test("Unklare oder fremde Formate sperren", () => {
  for (const quotes of [
    [q, q],
    [],
    [{ ...q, photos: [] }],
    [{ ...q, logo: "https://example.org" }],
    [{ ...q, items: [{}] }],
  ])
    expect(() => snapshot(JSON.stringify({ ...data, quotes }))).toThrow();
  expect(() => restore({ version: 2, book: data })).toThrow();
});

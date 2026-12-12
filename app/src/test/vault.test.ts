// @vitest-environment node
import { expect, test } from "vitest";
import { seal, unseal } from "../lib/vault";
import { emptyDraft } from "../lib/quote";
test("Sicherung ist an Betrieb und Passphrase gebunden, Änderungen werden erkannt", async () => {
  const q = emptyDraft();
  const book = {
    active: q.id,
    quotes: [q],
    palette: "A",
    profile: { company: q.company, logo: "", services: [], rate: "" },
  };
  const pass = "fiktiver Testfall";
  const buffer = await (await seal(JSON.stringify(book), "A", pass)).arrayBuffer();
  expect(JSON.parse(await unseal(buffer, "A", pass))).toEqual(book);
  await expect(unseal(buffer, "B", pass)).rejects.toThrow();
  await expect(unseal(buffer, "A", pass + "!")).rejects.toThrow();
  new Uint8Array(buffer).fill(0, 40);
  await expect(unseal(buffer, "A", pass)).rejects.toThrow();
});

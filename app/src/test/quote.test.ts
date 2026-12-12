import { describe, expect, it } from "vitest";
import { applySamplePrices, computeTotals, draftIssues, lineNetCents, parseDecimal, ruleBasedDemo, sampleDraft, type LineItem } from "@/lib/quote";

const item = (q: string, p: string, extra: Partial<LineItem> = {}): LineItem => ({
  id: Math.random().toString(), description: "X", quantity: q, unit: "m²", unitPrice: p, priceFromSample: false, evidence: "", priceKey: "", origin: "manual", ...extra,
});

describe("Berechnung", () => {
  it("parst deutsche Dezimalzahlen", () => {
    expect(parseDecimal("1.234,5")).toBe(1234.5);
    expect(parseDecimal("12,5")).toBe(12.5);
    expect(parseDecimal("")).toBeNull();
    expect(parseDecimal("abc")).toBeNull();
    expect(parseDecimal("-3")).toBeNull();
  });
  it("rechnet Zeilensumme exakt in Cent", () => {
    expect(lineNetCents("48", "9,50")).toBe(45600);
    expect(lineNetCents("0,1", "0,3")).toBe(3);
    expect(lineNetCents("3,333", "1,00")).toBe(333);
  });
  it("Summen mit 19 % MwSt.", () => {
    const t = computeTotals([item("48", "9,50"), item("22", "11,00")], "19");
    expect(t.netCents).toBe(69800);
    expect(t.vatCents).toBe(13262);
    expect(t.grossCents).toBe(83062);
  });
  it("MwSt. konfigurierbar (7 %) und rundet auf Cent", () => {
    const t = computeTotals([item("1", "10,01")], "7");
    expect(t.vatCents).toBe(70);
    expect(t.grossCents).toBe(1071);
  });
  it("unvollständige Positionen zählen nicht in die Summe", () => {
    const t = computeTotals([item("", "9,50"), item("2", "")], "19");
    expect(t.netCents).toBe(0);
    expect(t.incompleteCount).toBe(2);
  });
});

describe("Fehlende Werte", () => {
  it("meldet fehlende Menge und Preis", () => {
    const d = { ...sampleDraft(), items: [item("", "")] };
    const issues = draftIssues(d);
    expect(issues.some((i) => i.includes("Menge"))).toBe(true);
    expect(issues.some((i) => i.includes("Einzelpreis"))).toBe(true);
  });
  it("vollständiger Entwurf hat keine Probleme", () => {
    expect(draftIssues({ ...sampleDraft(), items: [item("2", "5")] })).toEqual([]);
  });
  it("Demo erfindet keine Mengen und keine Preise", () => {
    const r = ruleBasedDemo("Wände streichen, 48 m². Heizkörper lackieren, Anzahl unklar.");
    expect(r.items.find((i) => i.priceKey === "wand_streichen")?.quantity).toBe("48");
    expect(r.items.find((i) => i.priceKey === "heizkoerper")?.quantity).toBe("");
    expect(r.items.every((i) => i.unitPrice === "")).toBe(true);
  });
  it("Musterpreise füllen nur leere Preise", () => {
    const out = applySamplePrices([item("1", "", { priceKey: "wand_streichen" }), item("1", "12,00", { priceKey: "wand_streichen" })]);
    expect(out[0]?.unitPrice).toBe("9,50");
    expect(out[0]?.priceFromSample).toBe(true);
    expect(out[1]?.unitPrice).toBe("12,00");
  });
});

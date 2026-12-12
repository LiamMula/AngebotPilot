import { expect, test, vi, afterEach } from "vitest";
import { propose } from "../lib/proposals";
import { blankService } from "../lib/workshop";
import { emptyDraft } from "../lib/quote";
import { classify } from "../lib/quote-ai.server";
import { streamResponse } from "@lovable.dev/ai-gateway";
vi.mock("@lovable.dev/ai-gateway", () => ({ streamResponse: vi.fn() }));
const wall = { ...blankService(), name: "Wände streichen", fixed: "12,30" };
const profile = { company: emptyDraft().company, services: [wall], logo: "", rate: "" };
const job = "10 m² Wände streichen";
test("Nur belegte Mengen und eindeutige Betriebspreise", () => {
  expect(propose(job, profile).items[0]).toMatchObject({
    quantity: "10",
    unitPrice: "12,30",
    origin: "demo",
  });
  expect(propose(job, { ...profile, services: [wall, wall] }).items[0]?.unitPrice).toBe("");
  expect(propose("Wände streichen", profile).items[0]?.quantity).toBe("");
  expect(propose("optional " + job, profile).items).toHaveLength(0);
  expect(propose(job, profile, ["door"]).items).toHaveLength(0);
  expect(() => propose(job, profile, ["bad"])).toThrow();
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});
function setup() {
  vi.stubEnv("AP_ENABLE_AI", "yes");
  vi.stubEnv("LOVABLE_API_KEY", "simulated");
  vi.stubEnv("SUPABASE_URL", "https://fixture.supabase.co");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_simulated");
}
const auth = "Bearer " + "x".repeat(30);
test("Keine Anfrage bei fehlender Freigabe, ungültiger Sitzung oder Limit", async () => {
  const rpc = vi.fn().mockResolvedValue({ ok: false });
  vi.stubGlobal("fetch", rpc);
  vi.stubEnv("AP_ENABLE_AI", "no");
  await expect(classify(job, "a", auth)).rejects.toThrow();
  setup();
  await expect(classify(job, "a", "")).rejects.toThrow();
  expect(rpc).not.toHaveBeenCalled();
  await expect(classify(job, "a", auth)).rejects.toThrow();
  expect(streamResponse).not.toHaveBeenCalled();
});
test("Simuliertes Gateway akzeptiert nur Leistungsschlüssel", async () => {
  setup();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, json: async () => 1 }));
  for (const text of ['{"choices":["wall"]}', '{"choices":["wall"],"price":1}']) {
    vi.mocked(streamResponse).mockResolvedValueOnce(
      (async function* () {
        yield { type: "response.output_text.done", text };
      })() as never,
    );
    const result = classify(job, "a", auth);
    if (text.includes("price")) await expect(result).rejects.toThrow();
    else expect(await result).toEqual(["wall"]);
  }
  expect(JSON.stringify(vi.mocked(streamResponse).mock.calls)).not.toContain(auth);
});

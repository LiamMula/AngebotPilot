const touch = process.argv.includes("--webkit");
const { webkit, chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = touch
    ? await webkit.launch({ executablePath: process.env.WEBKIT || webkit.executablePath() })
    : await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
  try {
    const key = "angebotpilot-werkstatt-v2";
    const url = "https://app.invalid/AngebotPilot.html";
    const ctx = await b.newContext({
      viewport: { width: 820, height: 1180 },
      hasTouch: touch,
      isMobile: touch,
      reducedMotion: "reduce",
    });
    await ctx.route("**/*", (r) =>
      r.request().url() === url ? r.fulfill({ path: "AngebotPilot.html" }) : r.abort(),
    );
    const errors = [];
    async function open() {
      const page = await ctx.newPage();
      page.on("pageerror", (e) => {
        errors.push(e.message);
        console.log(e.message);
      });
      page.setDefaultTimeout(4000);
      await page.goto(url);
      await page.getByText("Neues Projekt erstellen", { exact: true }).first().waitFor();
      return page;
    }
    const p = await open();
    const second = await open();
    const stored = () => p.evaluate((k) => localStorage.getItem(k), key);
    await p.getByText("Neues Projekt erstellen", { exact: true }).first().click();
    await p.getByLabel("Projektname").fill("Erster Tab");
    await p.waitForFunction((k) => localStorage.getItem(k).includes("Erster Tab"), key);
    const first = await stored();
    await second.getByText("Neues Projekt erstellen", { exact: true }).first().click();
    await second.getByText(/Ein anderer Tab/).waitFor();
    assert.equal(await stored(), first);
    await second.close();
    console.log("Tabkonflikt OK");
    for (const [width, height] of [
      [820, 1180],
      [1180, 820],
      [390, 844],
      [1280, 900],
    ]) {
      await p.setViewportSize({ width, height });
      await p.screenshot({ path: "/tmp/editor-" + touch + "-" + width + ".png" });
      await p.getByRole("button", { name: "AngebotPilot Startseite" }).click();
      await p.locator(".v-project").first().waitFor();
      await p.screenshot({ path: "/tmp/start-" + touch + "-" + width + ".png" });
      await p.locator(".v-project").first().click();
      await p.getByLabel("Projektname").waitFor();
    }
    const broken = JSON.parse(first);
    delete broken.profile.services;
    const raw = JSON.stringify(broken);
    await p.evaluate(([k, r]) => localStorage.setItem(k, r), [key, raw]);
    await p.reload();
    await p.getByText(/Speicher bleibt geschützt/).waitFor();
    assert.equal(await stored(), raw);
    await p.evaluate((k) => {
      localStorage.removeItem(k);
      localStorage.setItem(
        "angebotpilot-demo-entwurf-v1",
        JSON.stringify({ name: "Alter Entwurf", jobTitle: "Fiktiver Altbestand" }),
      );
    }, key);
    await p.reload();
    await p.waitForFunction((k) => localStorage.getItem(k)?.includes("Fiktiver Altbestand"), key);
    const previous = await stored();
    await p.evaluate(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException("Test", "QuotaExceededError");
      };
    });
    await p.locator(".v-new").click();
    await p.getByText(/Speichern fehlgeschlagen/).waitFor();
    assert.equal(await stored(), previous);
    assert.deepEqual(errors, []);
    console.log("Defektes Profil geschützt");
  } finally {
    await b.close();
  }
})();

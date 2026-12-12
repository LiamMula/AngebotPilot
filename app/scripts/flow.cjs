const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
  try {
    for (const width of [1280, 820, 390, 320]) {
      const p = await b.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.setDefaultTimeout(8000);
      await p.route("**/*", (route) => {
        const url = new URL(route.request().url());
        if (url.hostname !== "app.invalid") return route.abort();
        if (url.pathname === "/AngebotPilot.html")
          return route.fulfill({ path: "AngebotPilot.html" });
        if (url.pathname === "/mock.html") return route.fulfill({ path: "beta/index.html" });
        if (/^\/atelier\/aufnahme(-small)?\.webp$/.test(url.pathname))
          return route.fulfill({ path: "beta" + url.pathname });
        return route.abort();
      });
      const click = (t) => p.getByText(t, { exact: true }).first().click();
      const check = async (label) => {
        const overflow = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.equal(overflow, 0, label + " at " + width);
      };
      await p.goto("https://app.invalid/AngebotPilot.html");
      await p.getByText("Beispielprojekt öffnen").waitFor();
      await check("home");
      await click("Beispielprojekt öffnen");
      await click("Weiter");
      await p.locator('textarea[rows="8"]').fill("40 m² Wände streichen");
      await click("Vorschau simulieren · ohne KI");
      await check("preview");
      await click("Geprüfte Vorschläge und Fragen übernehmen");
      await p.locator('input[placeholder="0,00"]').last().fill("10");
      await check("items");
      await click("Weiter");
      const print = p.getByRole("button", { name: /PDF erstellen/ });
      assert(await print.isDisabled());
      if (await p.getByTestId("issues").count())
        console.log(await p.getByTestId("issues").innerText());
      await p.getByRole("checkbox").last().check();
      assert(await print.isEnabled());
      await check("review");
      assert(
        await p
          .locator(".print-only")
          .textContent()
          .then((s) => s.includes("476,00")),
      );
      const pdf = await p.pdf({ path: "/tmp/test-" + width + ".pdf", preferCSSPageSize: true });
      assert(pdf.length > 10000);
      await p.evaluate(() => {
        window.print = () => (document.body.dataset.printed = "yes");
      });
      await print.click();
      await p.waitForFunction(() => document.body.dataset.printed === "yes");
      await p.goBack();
      await p.getByText("Neues Projekt erstellen", { exact: true }).first().waitFor();
      await p.goForward();
      await print.waitFor();
      await p.reload();
      await p.waitForTimeout(300);
      const data = await p.evaluate(() =>
        JSON.parse(localStorage.getItem("angebotpilot-werkstatt-v2")),
      );
      assert(
        data.quotes.some((q) => q.items.some((x) => x.quantity === "40" && x.unitPrice === "10")),
      );
      assert.deepEqual(errors, []);
      console.log(width, "OK", pdf.length);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();

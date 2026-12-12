const touch = process.argv.includes("--webkit");
const { webkit, chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = touch
    ? await webkit.launch({ executablePath: process.env.WEBKIT || webkit.executablePath() })
    : await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
  try {
    for (const width of [390, 820, 1280]) {
      const p = await b.newPage({
        viewport: { width, height: 900 },
        hasTouch: touch,
        isMobile: touch,
        reducedMotion: "no-preference",
      });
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
      const activate = (button) => (touch ? button.tap() : button.click());
      const click = (t) => activate(p.getByText(t, { exact: true }).first());
      const fill = (t, v) => p.getByLabel(t).first().fill(v);
      const check = async (label) => {
        const diff = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        assert.equal(diff, 0, label + " " + width);
      };
      await p.addInitScript(() => {
        window.opens = 0;
        const animate = Element.prototype.animate;
        Element.prototype.animate = function (frames, opts) {
          if (opts?.duration === 405) window.opens++;
          return animate.call(this, frames, opts);
        };
      });
      await p.goto("https://app.invalid/AngebotPilot.html");
      await click("Neues Projekt erstellen");
      await fill("Projektname", "Testzimmer");
      await fill("Angebotsnummer", "AP-54");
      await p.locator("summary").filter({ hasText: "Betriebsprofil" }).click();
      for (const [i, title] of ["Ihr Betrieb", "Kunde · Rechnungsadresse"].entries()) {
        const section = p.getByText(title, { exact: true }).locator("..");
        for (const [key, value] of [
          ["Name", i ? "Testkunde" : "Testbetrieb"],
          ["Straße", "Testweg 1"],
          ["PLZ", "12345"],
          ["Ort", "Teststadt"],
        ])
          await section.getByLabel(key).fill(value);
      }
      await p.locator("summary").filter({ hasText: "Betriebliche Preisliste" }).click();
      await click("+ Eigene Leistungsvorlage");
      await fill("Leistungstext", "Decke streichen");
      await fill("EP netto", "12");
      await check("editor");
      await click("Weiter");
      await click("+ Raum hinzufügen");
      for (const [k, v] of [
        ["Raumname", "Salon"],
        ["Länge (m)", "5"],
        ["Breite (m)", "4"],
        ["Höhe (m)", "2,5"],
      ])
        await fill(k, v);
      await click("+ Öffnung oder Teilfläche");
      await fill("Öffnungsbreite", "2");
      await fill("Öffnungshöhe", "25");
      assert(await p.getByText("Wände übernehmen", { exact: true }).isDisabled());
      await fill("Öffnungshöhe", "1");
      await click("Wände übernehmen");
      await click("Wände übernehmen");
      await p.getByText(/bereits übernommen/).waitFor();
      await fill("Betreff", "Renovierung");
      await p.locator('textarea[rows="8"]').fill("20 m² Decke streichen");
      await click("Vorschau simulieren · ohne KI");
      await check("preview");
      await click("Geprüfte Vorschläge und Fragen übernehmen");
      const items = p.getByTestId("line-item");
      await items.nth(1).waitFor();
      assert.equal(await items.count(), 2);
      assert.equal(await items.first().getByLabel("Menge").inputValue(), "43");
      assert.equal(await items.last().getByLabel("EP netto").inputValue(), "12,00");
      await items.first().locator("textarea").fill("Wände streichen");
      await check("items");
      await click("Weiter");
      const print = p.getByRole("button", { name: /PDF erstellen/ });
      await print.waitFor();
      assert(await print.isDisabled());
      await p.getByRole("button", { name: "Zurück", exact: true }).click();
      await items.first().getByLabel("EP netto").fill("10");
      await click("Weiter");
      await p.getByRole("checkbox").last().check();
      await check("review");
      assert((await p.locator(".print-only").textContent()).includes("797,30"));
      assert(!(await p.locator(".print-only").textContent()).includes("Wände · Wände"));
      if (!touch) await p.pdf({ path: "/tmp/praxis-" + width + ".pdf", preferCSSPageSize: true });
      await p.evaluate(() => (window.print = () => (window.printed = true)));
      await activate(print);
      await p.waitForFunction(() => window.printed);
      assert.equal(await p.evaluate(() => window.opens), 1);
      await p.goBack();
      await p.getByText("Neues Projekt erstellen", { exact: true }).first().waitFor();
      await p.goForward();
      await print.waitFor();
      await p.reload();
      await print.waitFor();
      assert(await print.isDisabled());
      assert.equal(
        await p.evaluate(
          () => JSON.parse(localStorage.getItem("angebotpilot-werkstatt-v2")).quotes[0].name,
        ),
        "Testzimmer",
      );
      const nav = async (name) =>
        activate(p.locator(".ap-destinations").getByText(name, { exact: true }));
      await nav("Projekte");
      await p.locator(".v-project").first().waitFor();
      await check("projects");
      await nav("Aufmaß");
      await p.getByText("Neues Projekt mit Aufmaß").waitFor();
      await p.emulateMedia({ reducedMotion: "reduce" });
      await p.locator(".v-project").first().click();
      await p.locator(".v-measure").waitFor();
      assert.equal(await p.getByLabel("Raumname").inputValue(), "Salon");
      assert.equal(await p.evaluate(() => window.opens), 0);
      await p.goBack();
      await p.getByText("Neues Projekt mit Aufmaß").waitFor();
      await nav("Einstellungen");
      for (const tab of ["Einstellungen", "Vorlagen", "Preisliste"]) {
        await p
          .locator(width <= 720 ? ".ap-tools" : ".ap-destinations")
          .getByText(tab, { exact: true })
          .click();
        await p.getByRole("heading", { name: tab, exact: true }).first().waitFor();
        await check(tab);
      }
      if (width === 820) {
        await p.setViewportSize({ width: 1180, height: 820 });
        await check("landscape");
      }
      const key = "angebotpilot-werkstatt-v2";
      await p.evaluate((k) => localStorage.setItem(k, "{broken"), key);
      await p.reload();
      await p.getByText(/Speicher bleibt geschützt/).waitFor();
      assert.equal(await p.evaluate((k) => localStorage.getItem(k), key), "{broken");
      assert.deepEqual(errors, []);
      console.log(touch ? "WebKit" : "Chromium", width, "OK");
      await p.close();
    }
  } finally {
    await b.close();
  }
})();

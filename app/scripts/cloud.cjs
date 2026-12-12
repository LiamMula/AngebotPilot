const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || "/usr/bin/chromium" });
  try {
    let row;
    let revoked = false;
    const id = "10000000-0000-4000-8000-000000000001";
    async function open(first) {
      const p = await b.newPage();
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
      p.on("dialog", (d) => d.accept());
      p.on("pageerror", (e) => console.log(e.message));
      await p.route("https://fixture.supabase.co/**", async (route) => {
        const req = route.request(),
          path = new URL(req.url()).pathname;
        const send = (json) =>
          route.fulfill({ json, headers: { "access-control-allow-origin": "*" } });
        if (path.endsWith("/signup"))
          return send({ id, email: "a@example.invalid", identities: [] });
        if (path.endsWith("/recover") || path.endsWith("/logout")) return send({});
        if (path.endsWith("/user")) return send({ id, email: "a@example.invalid" });
        if (path.endsWith("/token"))
          return send({
            access_token: "simulated",
            refresh_token: "simulated",
            expires_in: 3600,
            token_type: "bearer",
            user: { id, email: "a@example.invalid" },
          });
        if (path.endsWith("/ap_members"))
          return send(
            revoked ? [] : [{ company_id: id, role: "owner", ap_companies: { name: "Test A" } }],
          );
        if (path.endsWith("/ap_records")) {
          if (req.method() === "POST") {
            row = req.postDataJSON()[0];
            return send(null);
          }
          return send(req.headers().accept.includes("object") ? row : [row]);
        }
        if (path.endsWith("/ap_save")) {
          const data = req.postDataJSON();
          if (row.revision !== data.expected)
            return route.fulfill({ status: 400, json: { message: "revision_conflict" } });
          row.data = data.payload;
          return send(++row.revision);
        }
        await route.abort();
      });
      await p.goto("https://app.invalid/mock.html");
      const click = (t) => p.getByText(t, { exact: true }).first().click();
      await click("Einstellungen");
      await p.locator("input[type=email]").first().fill("a@example.invalid");
      await p.locator("input[type=password]").fill("simulated");
      if (first) {
        await click("Registrieren");
        await p.getByText(/Anfrage abgeschlossen/).waitFor();
        await click("Passwort vergessen");
        await p.getByText(/Anfrage abgeschlossen/).waitFor();
        await p.locator("input[type=password]").fill("simulated");
      }
      await click("Anmelden");
      await click(first ? "Lokalen Bestand einmalig kopieren" : "Abrufen");
      await p
        .getByText("Cloud speichern")
        .waitFor()
        .catch(async (e) => {
          console.log((await p.locator("body").innerText()).slice(0, 480));
          throw e;
        });
      return { p, click };
    }
    const a = await open(true),
      b2 = await open(false);
    for (const { p, click } of [a, b2]) {
      const before = await p.evaluate(() => JSON.stringify(localStorage));
      await click(p === a.p ? "Anthrazit & Kupfer" : "Schieferblau & Salbei");
      await click("Cloud speichern");
      await p.getByText(p === a.p ? /Gespeichert und rückgeprüft/ : /Versionskonflikt/).waitFor();
      assert.equal(await p.evaluate(() => JSON.stringify(localStorage)), before);
      if (p === b2.p) await p.getByText(/Versionskonflikt/).waitFor();
      console.log((await p.locator("aside").first().innerText()).slice(0, 220));
    }
    assert.equal(row.data.book.palette, "B");
    assert.equal(row.revision, 2);
    const c = await open(false);
    await c.p.locator(".palette-B[aria-pressed=true]").waitFor();
    await c.click("Verschlüsselte Kopie");
    const pass = c.p.locator("details.ap-account input[type=password]");
    await pass.fill("fiktiver Testfall");
    const pending = c.p.waitForEvent("download", { timeout: 8000 });
    await c.click("Kopie sichern");
    const file = await pending;
    await c.click("Schieferblau & Salbei");
    await pass.fill("fiktiver Testfall");
    await c.p.locator("details.ap-account input[type=file]").setInputFiles(await file.path());
    await c.p.getByText(/Kopie geladen/).waitFor();
    await c.p.locator(".palette-B[aria-pressed=true]").waitFor();
    await c.click("Cloud schließen");
    await c.p.locator(".palette-A[aria-pressed=true]").waitFor();
    await c.p.locator("input[type=password]").fill("simulated");
    await c.click("Passwort ändern");
    await c.click("Abmelden");
    await c.p.getByText("Anmelden", { exact: true }).waitFor();
    revoked = true;
    await a.p.evaluate(() => window.dispatchEvent(new Event("online")));
    await a.p.getByRole("alert").filter({ hasText: "Zugriff entzogen" }).waitFor();
    assert.equal(await a.p.getByText("Cloud speichern").count(), 0);
    console.log("Transfer, Wiederherstellung und Entzug OK");
  } finally {
    await b.close();
  }
})();

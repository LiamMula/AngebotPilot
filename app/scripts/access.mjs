import { chromium, webkit } from "playwright-core";
import { preview } from "./private-preview.mjs";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
const password = randomUUID();
const server = preview(await readFile(new URL("../AngebotPilot.html", import.meta.url)), password);
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + server.address().port;
try {
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch({
      executablePath:
        engine === webkit
          ? process.env.WEBKIT || webkit.executablePath()
          : process.env.CHROMIUM || "/usr/bin/chromium",
    });
    try {
      const page = await browser.newPage({
        httpCredentials: { username: "beta", password, origin },
        viewport: { width: 820, height: 1180 },
      });
      page.setDefaultTimeout(7000);
      const response = await page.goto(origin);
      assert.equal(response.status(), 200);
      await page.getByText("Neues Projekt erstellen", { exact: true }).first().click();
      await page.getByLabel("Projektname").fill("Testzugang");
      await page.reload();
      await page.waitForFunction(
        () =>
          JSON.parse(localStorage.getItem("angebotpilot-werkstatt-v2")).quotes[0].name ===
          "Testzugang",
      );
      assert.equal(await page.getByLabel("Projektname").inputValue(), "Testzugang");
      console.log(engine.name(), "Geschützter Abruf und Wiederöffnen OK");
    } finally {
      await browser.close();
    }
  }
} finally {
  server.close();
}

import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import worker from "../.output/server/index.mjs";
const server = createServer(async (req, res) => {
  const url = new URL(req.url, origin);
  if (/^\/(assets|atelier)\/[\w.-]+$/.test(url.pathname) || url.pathname === "/favicon.svg") {
    const ext = url.pathname.split(".").pop();
    res.setHeader(
      "content-type",
      { js: "text/javascript", css: "text/css", webp: "image/webp", svg: "image/svg+xml" }[ext] ||
        "application/octet-stream",
    );
    return res.end(await readFile(".output/public" + url.pathname));
  }
  const response = await worker.fetch(
    new Request(url, { method: req.method, headers: req.headers }),
    {},
    { waitUntil() {} },
  );
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
});
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + server.address().port;
try {
  const page = await browser.newPage();
  const errors = [];
  page.setDefaultTimeout(8000);
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text().slice(0, 200));
  });
  const response = await page.goto(origin);
  assert.equal(response.status(), 200);
  assert.match(response.headers()["cache-control"], /no-store/);
  assert.equal(response.headers()["referrer-policy"], "no-referrer");
  await page.getByText("Beispielprojekt öffnen").click();
  await page.getByText("Weiter", { exact: true }).click();
  await page.getByText("Vorschau simulieren · ohne KI").waitFor();
  assert.deepEqual(errors, []);
  console.log("SSR, Hydration, Navigation und lokale Simulation OK");
} finally {
  await browser.close();
  server.close();
}

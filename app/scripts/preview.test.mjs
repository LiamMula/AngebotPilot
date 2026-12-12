import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { preview } from "./private-preview.mjs";
test("Nur authentifizierter Testexport auf localhost", async () => {
  const password = randomUUID();
  const server = preview("Testdatei", password);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  try {
    const url = "http://127.0.0.1:" + server.address().port;
    const request = (path, secret, method = "GET") =>
      fetch(url + path, {
        method,
        headers: secret
          ? { authorization: "Basic " + Buffer.from("beta:" + secret).toString("base64") }
          : {},
      });
    assert.equal((await request("/")).status, 401);
    assert.equal((await request("/", randomUUID())).status, 401);
    assert.equal((await request("/.git/config", password)).status, 404);
    assert.equal((await request("/", password, "POST")).status, 405);
    const response = await request("/", password);
    assert.equal(response.status, 200);
    assert.match(response.headers.get("cache-control"), /no-store/);
    assert.equal(await response.text(), "Testdatei");
  } finally {
    server.close();
  }
});

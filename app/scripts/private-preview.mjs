// Local test only. Serve one standalone build and never the working tree.
import { createServer } from "node:http";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
export function preview(html, password) {
  const expected = Buffer.from("Basic " + Buffer.from("beta:" + password).toString("base64"));
  return createServer((request, response) => {
    response.setHeader("Cache-Control", "private, no-store");
    response.setHeader("Referrer-Policy", "no-referrer");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.setHeader("Content-Security-Policy", "frame-ancestors 'none'");
    response.setHeader("X-Robots-Tag", "noindex, nofollow");
    const supplied = Buffer.from(request.headers.authorization ?? "");
    if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) {
      response.writeHead(401, { "WWW-Authenticate": 'Basic realm="AngebotPilot Beta"' });
      return response.end();
    }
    if (request.url !== "/") {
      response.writeHead(404);
      return response.end();
    }
    if (!["GET", "HEAD"].includes(request.method)) {
      response.writeHead(405);
      return response.end();
    }
    response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
    response.end(html);
  });
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const html = await readFile(new URL("../AngebotPilot.html", import.meta.url));
  if (!process.stdout.isTTY) throw Error("Nur interaktiv in einem privaten Terminal starten");
  const password = randomBytes(24).toString("base64url");
  preview(html, password).listen(8754, "127.0.0.1", () => {
    console.log("http://127.0.0.1:8754/   Benutzer beta   Passwort bis zum Serverstopp", password);
  });
}

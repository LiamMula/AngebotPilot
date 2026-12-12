import { restore, snapshot } from "./book";
const encoder = new TextEncoder();
const header = encoder.encode("AP54");
async function derive(password: string, salt: Uint8Array<ArrayBuffer>) {
  if (password.length < 12) throw Error("Passphrase");
  const material = await crypto.subtle.importKey("raw", encoder.encode(password), "PBKDF2", false, [
    "deriveKey",
  ]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", hash: "SHA-256", salt, iterations: 600000 },
    material,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}
export async function seal(raw: string, company: string, password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const body = encoder.encode(JSON.stringify(snapshot(raw)));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: encoder.encode(company) },
    await derive(password, salt),
    body,
  );
  return new Blob([header, salt, iv, ciphertext]);
}
export async function unseal(bytes: ArrayBuffer, company: string, password: string) {
  const data = new Uint8Array(bytes);
  if (data.length > 4100000 || data.length < 48 || header.some((b, i) => data[i] !== b))
    throw Error("Format");
  const key = await derive(password, data.slice(4, 20));
  const body = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: data.slice(20, 32), additionalData: encoder.encode(company) },
    key,
    data.slice(32),
  );
  return restore(JSON.parse(new TextDecoder().decode(body)));
}

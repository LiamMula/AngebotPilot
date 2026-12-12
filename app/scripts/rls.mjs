import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
const db = new PGlite();
try {
  await db.exec(`create role anon;
 create role authenticated;
 create schema auth;
 create table auth.users(id uuid primary key);
 create function auth.uid() returns uuid language sql stable as $$
 select current_setting('request.jwt.claim.sub', true)::uuid $$;
 grant usage on schema auth to authenticated;`);
  for (const file of ["001_schema.sql", "002_quota.sql", "rls-test.sql"]) {
    await db.exec(await readFile(new URL("../../saas/" + file, import.meta.url), "utf8"));
    console.log(file, "OK");
  }
} finally {
  await db.close();
}

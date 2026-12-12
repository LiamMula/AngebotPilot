import { useEffect, useRef, useState, type ReactNode } from "react";
import { createClient, type Session } from "@supabase/supabase-js";
import { snapshot, restore, equivalent } from "../../lib/book";
// @ts-expect-error V5.1 JS adapter
import { account } from "../../../../saas/auth.mjs";
// @ts-expect-error V5.1 JS adapter
import { supabaseStore, save } from "../../../../saas/sync.mjs";
import { seal, unseal } from "../../lib/vault";
const url = import.meta.env["VITE_SUPABASE_URL"];
const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
const client =
  typeof window !== "undefined" &&
  /^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) &&
  key?.startsWith("sb_publishable_")
    ? createClient(url, key, { auth: { persistSession: false } })
    : null;
export type Space = {
  instance?: number;
  raw: string;
  saved: string;
  revision: number;
  company: string;
  name: string;
};
type Member = { company_id: string; role: string; ap_companies: { name: string } };
export function Account({
  storageKey,
  children,
}: {
  storageKey: string;
  children: (space: Space | null, panel: ReactNode, session: Session | null) => ReactNode;
}) {
  const [recovering, setRecovering] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [space, setSpace] = useState<Space | null>(null);
  const [status, message] = useState("");
  const [busy, lock] = useState(false);
  const epoch = useRef(0);
  const passphrase = useRef<HTMLInputElement>(null);
  const password = useRef<HTMLInputElement>(null);
  const email = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (!client) return;
    const { data } = client.auth.onAuthStateChange((event, next) => {
      if (event === "TOKEN_REFRESHED" && next) {
        setSession(next);
        return;
      }
      epoch.current++;
      message("");
      setSpace(null);
      setMembers([]);
      setSession(next);
      if (event === "PASSWORD_RECOVERY") setRecovering(true);
      if (!next || event === "USER_UPDATED") setRecovering(false);
    });
    return () => data.subscription.unsubscribe();
  }, []);
  const user = session?.user.id;
  const company = space?.company;
  useEffect(() => {
    if (!client || !user) return;
    const db = client;
    let valid = true;
    let running = false;
    async function refresh() {
      if (running || !valid) return;
      running = true;
      try {
        const { data, error } = await db
          .from("ap_members")
          .select("company_id,role,ap_companies(name)")
          .eq("user_id", user!);
        if (!valid) return;
        if (error) {
          message("Berechtigungen derzeit nicht abrufbar. Verbindung prüfen.");
          return;
        }
        const rows = (data ?? []) as unknown as Member[];
        setMembers(rows);
        if (company && !rows.some((m) => m.company_id === company)) {
          epoch.current++;
          setSpace(null);
          message("Zugriff entzogen. Cloud-Arbeitsbereich geschlossen.");
        } else if (!company)
          message((previous) =>
            previous.startsWith("Zugriff entzogen")
              ? previous
              : rows.length
                ? "Betrieb auswählen"
                : "Noch keinem Betrieb zugeordnet.",
          );
      } finally {
        running = false;
      }
    }
    void refresh();
    const timer = window.setInterval(refresh, 60000);
    window.addEventListener("focus", refresh);
    window.addEventListener("online", refresh);
    return () => {
      valid = false;
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [user, session, company]);
  useEffect(() => {
    if (!space) return;
    function warn(e: BeforeUnloadEvent) {
      if (space && space.raw !== space.saved) {
        e.preventDefault();
        e.returnValue = true;
      }
    }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [space]);
  async function run(task: (current: () => boolean) => Promise<string>) {
    if (busy) return;
    const generation = epoch.current;
    const current = () => generation === epoch.current;
    lock(true);
    message("Bitte warten …");
    try {
      const result = await task(current);
      if (current()) message(result);
    } catch (error) {
      if (current() && error instanceof Error && /konflikt/i.test(error.message)) {
        message(
          "Versionskonflikt. Kopie sichern, Cloud schließen und aktuellen Stand abrufen. Änderungen manuell abgleichen.",
        );
        return;
      }
      if (current())
        message(
          "Vorgang fehlgeschlagen. Zugang, Datenformat und Verbindung prüfen. Änderungen bleiben im Tab.",
        );
    } finally {
      lock(false);
    }
  }
  function auth(action: string) {
    void run(async () => {
      const secret = password.current?.value ?? "";
      if (password.current) password.current.value = "";
      await account(
        client,
        action,
        email.current?.value.trim(),
        secret,
        location.origin + location.pathname,
      );
      return "Anfrage abgeschlossen. Gegebenenfalls E-Mail prüfen.";
    });
  }
  function open(m: Member, migrate: boolean) {
    void run(async (current) => {
      const company = m.company_id;
      const row = { company_id: company, kind: "settings", local_id: "book-v1" };
      const store = supabaseStore(client);
      let imported: unknown;
      if (migrate) {
        const raw = localStorage.getItem(storageKey);
        if (!raw) throw Error();
        const data = snapshot(raw);
        if (
          !confirm(
            data.book.quotes.filter((q) => !q.placeholder).length +
              " Projekte, Profil, Logo und Preisliste nach " +
              m.ap_companies.name +
              " kopieren? Alle Mitglieder erhalten Lesezugriff. Nur Testdaten. Lokales Original bleibt erhalten.",
          )
        )
          return "Abgebrochen";
        if (localStorage.getItem(storageKey) !== raw || !current()) throw Error();
        imported = data;
        await store.insert([{ ...row, revision: 1, data }]);
      }
      const found = await store.read(row);
      if (!found) return "Kein Bestand. Inhaber kann eine lokale Kopie übertragen.";
      if (imported && !equivalent(found.data, imported)) throw Error();
      const raw = restore(found.data);
      if (
        current() &&
        confirm(
          "Betrieb " + m.ap_companies.name + " öffnen? Sitzungsfotos gehen beim Wechsel verloren.",
        )
      )
        setSpace({ company, name: m.ap_companies.name, raw, saved: raw, revision: found.revision });
      return "Stand abgerufen";
    });
  }
  function sync() {
    if (!space) return;
    void run(async (current) => {
      const raw = space.raw;
      const store = supabaseStore(client);
      const row = {
        company_id: space.company,
        kind: "settings",
        local_id: "book-v1",
        revision: space.revision,
      };
      const result = await save(store, row, snapshot(raw));
      const check = await store.read(row);
      if (check?.revision !== result.revision || !equivalent(check.data, snapshot(raw)))
        throw Error();
      if (current()) setSpace({ ...space, saved: raw, revision: check.revision });
      return space.raw === raw ? "Gespeichert und rückgeprüft" : "Neuere Änderungen noch offen";
    });
  }
  function backup(file?: File) {
    if (!space || !passphrase.current) return;
    const secret = passphrase.current.value;
    passphrase.current.value = "";
    if (secret.length < 12) {
      message("Mindestens 12 Zeichen als Sicherungspassphrase eingeben.");
      return;
    }
    void run(async (current) => {
      try {
        if (file) {
          if (file.size > 4100000) throw Error();
          const raw = await unseal(await file.arrayBuffer(), space.company, secret);
          if (
            !current() ||
            !confirm(
              "Geprüfte Kopie in diesem Tab öffnen? Der aktuelle Entwurf und Sitzungsfotos gehen verloren. Die Cloud bleibt bis zum manuellen Speichern unverändert.",
            )
          )
            return "Abgebrochen";
          setSpace({ ...space, raw, instance: (space.instance ?? 0) + 1 });
          return "Kopie geladen. Vor dem Speichern alle Projekte prüfen.";
        }
        const blob = await seal(space.raw, space.company, secret);
        if (!current()) return "";
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "AngebotPilot.ap54";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        return "Download gestartet. Passphrase getrennt aufbewahren.";
      } catch {
        return "Kopie fehlgeschlagen. Passphrase, Betrieb, Dateiformat und sichere Verbindung prüfen.";
      }
    });
  }
  const panel = (
    <section className="ap-panel ap-account">
      <h2>Konto · V5.4 Beta</h2>
      {!client ? (
        <p>Lokaler Betrieb. Supabase ist nicht eingerichtet.</p>
      ) : (
        <fieldset disabled={busy} className="flex flex-wrap gap-3">
          {!session && (
            <label>
              E-Mail <input ref={email} type="email" autoComplete="email" />
            </label>
          )}
          {!space && (
            <label>
              {session ? "Neues Passwort" : "Passwort"}{" "}
              <input
                ref={password}
                type="password"
                autoComplete={session ? "new-password" : "current-password"}
              />
            </label>
          )}
          {!session ? (
            <>
              <button onClick={() => auth("login")}>Anmelden</button>
              <button onClick={() => auth("register")}>Registrieren</button>
              <button onClick={() => auth("recover")}>Passwort vergessen</button>
            </>
          ) : (
            <>
              <span>{session.user.email}</span>
              {!space && (
                <>
                  <button onClick={() => auth("update")}>Passwort ändern</button>
                  <button onClick={() => auth("logout")}>Abmelden</button>
                  {members.map((m) => (
                    <div key={m.company_id}>
                      <p>
                        {m.ap_companies.name} · {m.role}
                      </p>
                      <button onClick={() => open(m, false)}>Abrufen</button>
                      {m.role === "owner" && (
                        <button onClick={() => open(m, true)}>
                          Lokalen Bestand einmalig kopieren
                        </button>
                      )}
                    </div>
                  ))}
                </>
              )}
            </>
          )}
        </fieldset>
      )}
      {!space && <p role="status">{status}</p>}
    </section>
  );
  return (
    <>
      {!space && status.startsWith("Zugriff entzogen") && (
        <p className="ap-error no-print" role="alert">
          {status}
        </p>
      )}
      {recovering && (
        <p role="status" className="ap-panel no-print">
          Passwort zurücksetzen – bitte unter Einstellungen ein neues Passwort eingeben und
          „Passwort ändern“ wählen.
        </p>
      )}
      {space && (
        <aside className="no-print ap-panel ap-cloud flex flex-wrap gap-3">
          <strong>
            {space.name} · Version {space.revision}
          </strong>
          {members.some((m) => m.company_id === space.company && m.role === "owner") ? (
            <button disabled={busy} onClick={sync}>
              Cloud speichern
            </button>
          ) : (
            <span>Änderungen nur im Tab</span>
          )}
          <details className="ap-account">
            <summary>Verschlüsselte Kopie</summary>
            <p>
              Nur für diesen Betrieb. Ohne Passphrase nicht wiederherstellbar. Sitzungsfotos sind
              ausgeschlossen.
            </p>
            <label>
              Separate Passphrase (mindestens 12 Zeichen)
              <input ref={passphrase} type="password" autoComplete="new-password" />
            </label>
            <button disabled={busy} onClick={() => backup()}>
              Kopie sichern
            </button>
            <label>
              Kopie öffnen
              <input
                type="file"
                accept=".ap54"
                disabled={busy}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) backup(file);
                }}
              />
            </label>
          </details>
          <button
            disabled={busy}
            onClick={() => {
              if (
                confirm(
                  "Zum lokalen Bestand wechseln? Ungespeicherte Änderungen und Sitzungsfotos verwerfen.",
                )
              ) {
                setSpace(null);
                message("");
              }
            }}
          >
            Cloud schließen
          </button>
          <span role="status">{status}</span>
        </aside>
      )}
      {children(space, panel, session)}
    </>
  );
}

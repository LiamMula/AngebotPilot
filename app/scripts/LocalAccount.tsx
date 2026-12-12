import type { ReactNode } from "react";

// Keep the standalone export independent of hosted credentials and the Supabase SDK.
export function Account({
  children,
}: {
  children: (space: null, panel: ReactNode, session: null) => ReactNode;
}) {
  return children(
    null,
    <section className="ap-panel">
      <h2>V5.4 Beta · Offline</h2>
      <p>
        Lokaler Betrieb mit simulierter Vorschau. Konten und Synchronisierung stehen nur in der
        eingerichteten Serverversion zur Verfügung.
      </p>
    </section>,
    null,
  );
}

import dashboardCss from "../dashboard.css?url";
import { createFileRoute } from "@tanstack/react-router";
import { QuoteApp } from "@/components/quote/QuoteApp";

import { useServerFn } from "@tanstack/react-start";
import { generateQuoteItems, aiAvailability } from "@/lib/quote.functions";
function ConnectedQuote() {
  const generate = useServerFn(generateQuoteItems);
  const enabled = Route.useLoaderData();
  return enabled ? (
    <QuoteApp
      structure={(jobText, tenant, token) =>
        generate({ data: { jobText, tenant }, headers: { authorization: "Bearer " + token } })
      }
    />
  ) : (
    <QuoteApp />
  );
}
export const Route = createFileRoute("/")({
  head: () => ({
    links: [{ rel: "stylesheet", href: dashboardCss }],
    meta: [
      { title: "AngebotPilot – Angebote für Malerbetriebe" },
      {
        name: "description",
        content: "Malerangebote mobil erfassen, Positionen prüfen und als PDF ausgeben (Prototyp).",
      },
      { property: "og:title", content: "AngebotPilot" },
      {
        property: "og:description",
        content: "Malerangebote mobil erfassen, Positionen prüfen und als PDF ausgeben (Prototyp).",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: () => aiAvailability(),
  component: ConnectedQuote,
});

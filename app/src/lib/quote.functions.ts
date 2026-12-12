import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { enabled, classify } from "./quote-ai.server";
export const aiAvailability = createServerFn({ method: "GET" }).handler(async () => enabled());
export const generateQuoteItems = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.strictObject({ jobText: z.string().min(10).max(6000), tenant: z.uuid() }).parse(d),
  )
  .handler(async ({ data }) => {
    try {
      return await classify(data.jobText, data.tenant, getRequestHeader("authorization") ?? "");
    } catch {
      return null;
    }
  });

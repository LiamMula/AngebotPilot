import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { structureJobWithAi } from "./quote-ai.server";

export const aiAvailability = createServerFn({method:"GET"})
  .handler(async()=>Boolean(process.env["LOVABLE_API_KEY"]));

export const generateQuoteItems = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ jobText: z.string().trim().min(10).max(6000) }).parse(d))
  .handler(async ({ data }) => structureJobWithAi(data.jobText));

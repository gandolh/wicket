import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { MAX_RECORDS, recordsQuerySchema, recordsResponseSchema } from "@wicket/shared";
import type { Records } from "./store.js";

export interface RecordsRoutesOptions {
  records: Pick<Records, "recent" | "countsSince">;
  now: () => number;
}

const DEFAULT_RECORDS = 50;

const DAY_MS = 24 * 60 * 60 * 1000;

export const recordRoutes: FastifyPluginAsyncZod<RecordsRoutesOptions> = async (app, { records, now }) => {
  const schema = { querystring: recordsQuerySchema, response: { 200: recordsResponseSchema } };
  app.get("/v1/records", { schema }, async (request) => {
    const at = now();
    return {
      records: records.recent(Math.min(request.query.limit ?? DEFAULT_RECORDS, MAX_RECORDS)),
      counts: { day: records.countsSince(at - DAY_MS), week: records.countsSince(at - 7 * DAY_MS) },
    };
  });
};

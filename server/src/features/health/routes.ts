import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { healthResponseSchema } from "@wicket/shared";

export const healthRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get("/v1/health", { schema: { response: { 200: healthResponseSchema } } }, async () => ({ ok: true as const }));
};

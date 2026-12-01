import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { errorBodySchema } from "@wicket/shared";
import type { FastifyRequest } from "fastify";
import { z } from "zod";
import { pathOf } from "../../lib/paths.js";
import { fail } from "../../plugins/errors.js";
import type { Queue } from "../queue/index.js";
import type { Metrics } from "./metrics.js";

export interface MetricsOptions {
  metrics: Metrics;
  queue: Pick<Queue, "snapshot">;
}

function forwarded(request: FastifyRequest): boolean {
  return request.headers["x-forwarded-for"] !== undefined || request.headers.forwarded !== undefined;
}

export const metricsRoutes: FastifyPluginAsyncZod<MetricsOptions> = async (app, { metrics, queue }) => {
  const schema = { response: { 200: z.string(), 404: errorBodySchema } };
  app.get("/metrics", { schema }, async (request, reply) => {
    if (forwarded(request))
      return fail(reply, 404, { code: "not_found", message: `no route GET ${pathOf(request.url)}` });
    return reply.type("text/plain; version=0.0.4; charset=utf-8").send(metrics.render(queue.snapshot()));
  });
};

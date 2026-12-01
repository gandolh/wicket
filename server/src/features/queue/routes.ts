import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import { clearResponseSchema, errorBodySchema, forceCloseResponseSchema, queueResponseSchema } from "@wicket/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import { fail } from "../../plugins/errors.js";
import type { Queue } from "./queue.js";

export interface QueueRoutesOptions {
  queue: Queue;
  now: () => number;
  publicOrigin: string;
}

function sameOrigin(request: FastifyRequest, publicOrigin: string): boolean {
  const fetchSite = request.headers["sec-fetch-site"];
  if (typeof fetchSite === "string" && fetchSite !== "" && fetchSite !== "same-origin") return false;
  const origin = request.headers.origin;
  if (typeof origin === "string" && origin !== "") {
    try {
      return new URL(origin).origin === publicOrigin;
    } catch {
      return false;
    }
  }
  return true;
}

export const queueRoutes: FastifyPluginAsyncZod<QueueRoutesOptions> = async (app, { queue, now, publicOrigin }) => {
  const crossSite = (request: FastifyRequest, reply: FastifyReply): boolean => {
    if (sameOrigin(request, publicOrigin)) return false;
    void fail(reply, 403, { code: "cross_site", message: "open Wicket's page from its own address" });
    return true;
  };

  app.get("/v1/queue", { schema: { response: { 200: queueResponseSchema } } }, async () => ({
    serverTime: now(),
    ...queue.snapshot(),
  }));

  const cancelSchema = { response: { 200: forceCloseResponseSchema, 403: errorBodySchema } };
  app.post("/v1/queue/running/cancel", { schema: cancelSchema }, async (request, reply) => {
    if (crossSite(request, reply)) return reply;
    const closed = queue.forceClose();
    if (closed) request.log.info("force closed the running job from the queue page");
    return { closed };
  });

  const clearSchema = { response: { 200: clearResponseSchema, 403: errorBodySchema } };
  app.post("/v1/queue/clear", { schema: clearSchema }, async (request, reply) => {
    if (crossSite(request, reply)) return reply;
    const cleared = queue.clear();
    if (cleared > 0) request.log.info(`cleared ${cleared} waiting job(s) from the queue page`);
    return { cleared };
  });
};

import type { FastifyPluginAsyncZod } from "@fastify/type-provider-zod";
import {
  clearResponseSchema,
  errorBodySchema,
  forceCloseRequestSchema,
  forceCloseResponseSchema,
  queueResponseSchema,
} from "@wicket/shared";
import type { FastifyReply, FastifyRequest } from "fastify";
import { sameOrigin } from "../../../vendor/ward/ward-auth.js";
import { fail } from "../../plugins/errors.js";
import type { Queue } from "./queue.js";

export interface QueueRoutesOptions {
  queue: Queue;
  now: () => number;
  publicOrigin: string;
}

export const queueRoutes: FastifyPluginAsyncZod<QueueRoutesOptions> = async (app, { queue, now, publicOrigin }) => {
  // Before the body is checked, so another site gets the same answer whatever it sends.
  const refuseCrossSite = async (request: FastifyRequest, reply: FastifyReply): Promise<void> => {
    if (sameOrigin(request, publicOrigin)) return;
    await fail(reply, 403, { code: "cross_site", message: "open Wicket's page from its own address" });
  };

  app.get("/v1/queue", { schema: { response: { 200: queueResponseSchema } } }, async () => ({
    serverTime: now(),
    ...queue.snapshot(),
  }));

  const cancelSchema = {
    body: forceCloseRequestSchema,
    response: { 200: forceCloseResponseSchema, 400: errorBodySchema, 403: errorBodySchema },
  };
  app.post("/v1/queue/running/cancel", { schema: cancelSchema, preValidation: refuseCrossSite }, async (request) => {
    const closed = queue.forceClose(request.body.id);
    if (closed) request.log.info("force closed the running job from the queue page");
    return { closed };
  });

  const clearSchema = { response: { 200: clearResponseSchema, 403: errorBodySchema } };
  app.post("/v1/queue/clear", { schema: clearSchema, preValidation: refuseCrossSite }, async (request) => {
    const cleared = queue.clear();
    if (cleared > 0) request.log.info(`cleared ${cleared} waiting job(s) from the queue page`);
    return { cleared };
  });
};

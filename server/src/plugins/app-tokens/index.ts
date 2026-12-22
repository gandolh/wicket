import type { FastifyPluginAsync, FastifyRequest } from "fastify";
import fp from "fastify-plugin";
import { guardedPath, isUnder } from "../../lib/paths.js";
import { fail } from "../errors.js";
import type { AppTokens } from "./tokens.js";

declare module "fastify" {
  interface FastifyRequest {
    wicketApp?: string;
  }
}

export interface AppTokensOptions {
  appTokens: AppTokens;
}

const UNAUTHORIZED_TOKEN = "send your app's token as Authorization: Bearer <token>";

const appTokensGuard: FastifyPluginAsync<AppTokensOptions> = async (app, { appTokens }) => {
  app.addHook("onRequest", async (request, reply) => {
    if (!isUnder(guardedPath(request.url, request.routeOptions.url), "/v1/jobs")) return;
    const name = appTokens.appFor(request.headers.authorization);
    if (name === undefined) return fail(reply, 401, { code: "unauthorized", message: UNAUTHORIZED_TOKEN });
    request.wicketApp = name;
  });
};

export const appTokensPlugin = fp(appTokensGuard, { name: "app-tokens" });

export function callerOf(request: FastifyRequest): string {
  if (request.wicketApp === undefined) throw new Error("a job route ran without an app token");
  return request.wicketApp;
}

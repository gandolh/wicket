import type { ErrorBody } from "@wicket/shared";
import type { FastifyPluginAsync } from "fastify";
import fp from "fastify-plugin";
import { createWardClient, wardAuth, type Accounts, type WardClientOptions } from "../../../vendor/ward/ward-auth.js";
import { AUTH_ROUTE_PREFIX, SESSION_COOKIE } from "../../config.js";
import { guardedPath, isUnder } from "../../lib/paths.js";
import { USER_ROLE } from "./accounts.js";

export interface AuthOptions {
  accounts: Accounts;
  ward: WardClientOptions | undefined;
  publicOrigin: string;
  apiPrefix: string;
  webBase: string;
  trustedProxies: readonly string[];
}

const UNAUTHORIZED_SESSION = "sign in to Wicket's page; app tokens don't open the admin routes";

const auth: FastifyPluginAsync<AuthOptions> = async (app, options) => {
  const ward = options.ward && (await createWardClient(options.ward));
  await app.register(wardAuth, {
    accounts: options.accounts,
    cookieName: SESSION_COOKIE,
    cookiePath: options.apiPrefix,
    publicOrigin: options.publicOrigin,
    routePrefix: AUTH_ROUTE_PREFIX,
    publicRoutes: ["GET /v1/health", "GET /metrics"],
    allowRename: false,
    isPublic: (request) => {
      const path = guardedPath(request.url, request.routeOptions.url);
      if (isUnder(path, "/v1/jobs")) return true;
      if (isUnder(path, "/v1") || isUnder(path, AUTH_ROUTE_PREFIX)) return false;
      return true;
    },
    trustedProxies: options.trustedProxies,
    ...(ward && {
      ward: {
        client: ward,
        loginPath: `${options.webBase}login`,
        settingsPath: `${options.webBase}account`,
        afterSignInPath: options.webBase,
        roleFor: () => USER_ROLE,
      },
    }),
  });

  app.addHook("onSend", async (request, reply, payload) => {
    if (
      reply.statusCode !== 401 ||
      typeof payload !== "string" ||
      !isUnder(guardedPath(request.url, request.routeOptions.url), "/v1")
    )
      return payload;
    let body: unknown;
    try {
      body = JSON.parse(payload);
    } catch {
      return payload;
    }
    if (typeof body !== "object" || body === null || !("error" in body) || "code" in body) return payload;
    const refused: ErrorBody = { code: "unauthorized", message: UNAUTHORIZED_SESSION };
    return JSON.stringify(refused);
  });
};

export const authPlugin = fp(auth, { name: "auth" });

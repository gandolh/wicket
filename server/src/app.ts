import { serializerCompiler, validatorCompiler } from "@fastify/type-provider-zod";
import Fastify, { type FastifyInstance, type FastifyServerOptions } from "fastify";
import type { Accounts } from "../vendor/ward/ward-auth.js";
import { BODY_LIMIT, resolveDbPath, type Config } from "./config.js";
import { openDatabase } from "./db/open.js";
import { healthRoutes } from "./features/health/index.js";
import { jobRoutes } from "./features/jobs/index.js";
import { Metrics, metricsRoutes } from "./features/metrics/index.js";
import { createRunner, Queue, queueRoutes, type Runner } from "./features/queue/index.js";
import { recordRoutes, Records } from "./features/records/index.js";
import { stripApiPrefix } from "./lib/paths.js";
import { appTokensPlugin } from "./plugins/app-tokens/index.js";
import { openAccounts } from "./plugins/auth/accounts.js";
import { authPlugin } from "./plugins/auth/index.js";
import { errors } from "./plugins/errors.js";
import { pagePlugin } from "./plugins/page.js";

type ServerOptions = Pick<
  FastifyServerOptions,
  "logger" | "trustProxy" | "connectionTimeout" | "requestTimeout" | "keepAliveTimeout"
>;

interface FeatureContext {
  queue: Queue;
  records: Records;
  metrics: Metrics;
  now: () => number;
  publicOrigin: string;
}

export interface BuildAppOptions {
  server?: ServerOptions;
  run?: Runner;
  webDist?: string;
  maxWaiting?: number;
  keepFinishedMs?: number;
  now?: () => number;
  records?: Records;
  accounts?: Accounts;
}

export async function buildApp(config: Config, options: BuildAppOptions = {}): Promise<FastifyInstance> {
  const db = openDatabase(resolveDbPath(config.dbPath));
  const records = options.records ?? new Records(db);
  const accounts = options.accounts ?? openAccounts(db);
  const metrics = new Metrics();
  const { apiPrefix, webBase, publicOrigin } = config;
  const now = options.now ?? Date.now;
  const app = Fastify({
    ...options.server,
    bodyLimit: BODY_LIMIT,
    rewriteUrl: (request) => stripApiPrefix(request.url ?? "/", apiPrefix),
  });
  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  const queue = new Queue({
    run:
      options.run ??
      createRunner({
        cloud: config.cloud,
        log: { error: (message) => app.log.error(message) },
      }),
    record: (record) => {
      metrics.observe(record);
      records.add(record);
    },
    firstTicket: records.maxTicket() + 1,
    keepTicket: (ticket) => records.keepTicket(ticket),
    maxWaiting: options.maxWaiting,
    keepFinishedMs: options.keepFinishedMs,
    now,
    onError: (message, error) => app.log.error({ err: error }, message),
  });
  app.addHook("preClose", async () => {
    queue.close();
  });
  app.addHook("onClose", async () => {
    db.close();
  });

  await app.register(errors);
  await app.register(authPlugin, {
    accounts,
    ward: config.ward,
    publicOrigin,
    apiPrefix,
    webBase,
    trustedProxies: config.trustedProxies,
  });
  await app.register(appTokensPlugin, { appTokens: config.appTokens });

  const context: FeatureContext = { queue, records, metrics, now, publicOrigin };
  await app.register(healthRoutes, context);
  await app.register(metricsRoutes, context);
  await app.register(jobRoutes, context);
  await app.register(queueRoutes, context);
  await app.register(recordRoutes, context);

  await app.register(pagePlugin, { webDist: options.webDist, webBase });

  return app;
}

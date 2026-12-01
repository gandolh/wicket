import closeWithGrace from "close-with-grace";
import { buildApp } from "./app.js";
import {
  CONNECTION_TIMEOUT_MS,
  ConfigError,
  KEEP_ALIVE_TIMEOUT_MS,
  loadConfig,
  loadEnvFile,
  REQUEST_TIMEOUT_MS,
  resolveDbPath,
  SHUTDOWN_DELAY_MS,
  WEB_DIST,
  type Config,
} from "./config.js";

const envFile = loadEnvFile();

let config: Config;
try {
  config = loadConfig();
} catch (err) {
  if (!(err instanceof ConfigError)) throw err;
  console.error(`Wicket cannot start:\n${err.message}`);
  process.exit(1);
}

const app = await buildApp(config, {
  webDist: WEB_DIST,
  server: {
    logger: true,
    trustProxy: ["loopback", ...config.trustedProxies],
    connectionTimeout: CONNECTION_TIMEOUT_MS,
    requestTimeout: REQUEST_TIMEOUT_MS,
    keepAliveTimeout: KEEP_ALIVE_TIMEOUT_MS,
  },
});
app.log.info(envFile === undefined ? "no .env: settings from the environment" : `settings from ${envFile}`);
app.log.info(`database: ${resolveDbPath(config.dbPath)}`);
const apps = config.appTokens.apps;
app.log.info(apps.length > 0 ? `apps: ${apps.join(", ")}` : "no WICKET_APP_TOKENS: every job call is refused");
app.log.info(
  config.cloud
    ? `cloud: ${config.cloud.model} at ${config.cloud.url}`
    : "no OLLAMA_API_KEY: every job fails until it is set",
);
app.log.info(
  config.ward ? "Sign in with Ward is on" : "WARD_OIDC_ISSUER is not set: local accounts only, no Sign in with Ward",
);

closeWithGrace({ delay: SHUTDOWN_DELAY_MS, logger: app.log }, async ({ signal, err }) => {
  if (err)
    app.log.error(
      { err: { name: err.name, code: (err as NodeJS.ErrnoException).code } },
      "closing on an uncaught error",
    );
  else app.log.info(`closing on ${signal ?? "exit"}`);
  await app.close();
});

try {
  await app.listen({ host: config.host, port: config.port });
} catch (err) {
  app.log.error({ err }, `Wicket cannot listen on ${config.host}:${config.port}`);
  process.exit(1);
}

import { houseStyle } from "./vendor/house-style/eslint.config.js";

export default [
  ...houseStyle({
    root: import.meta.dirname,
    web: "web/src",
    server: "server/src",
    playwright: ["web/e2e/**"],
    tailwind: { css: "web/src/styles/index.css", order: true },
    scripts: ["scripts", "docs/images"],
    console: ["server/src/server.ts", "server/src/seed.ts"],
    ignores: ["data/**", "docs-site/**"],
  }),
];

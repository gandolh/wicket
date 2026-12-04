import { createThemeStore } from "../../vendor/theme/theme.js";

export type { Theme } from "../../vendor/theme/theme.js";

export const { getTheme, setTheme, useTheme } = createThemeStore({ app: "wicket", carryOverBareKey: true });

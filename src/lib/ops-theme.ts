export type OpsTheme = "day" | "night";

export const OPS_THEME_COOKIE = "olivera-ops-theme";
export const OPS_THEME_DEFAULT: OpsTheme = "day";

export function parseOpsTheme(
  value: string | undefined | null,
): OpsTheme | null {
  return value === "day" || value === "night" ? value : null;
}

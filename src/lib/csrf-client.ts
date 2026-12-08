export function getCsrfToken(): string {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(/(?:^|; *)olivera_csrf=([^;]+)/);
  return match ? decodeURIComponent(match[1]) : "";
}

export function csrfHeaders(
  extra: Record<string, string> = {},
): Record<string, string> {
  return { "x-csrf-token": getCsrfToken(), ...extra };
}

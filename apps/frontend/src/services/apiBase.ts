export const DEFAULT_PRODUCTION_API_BASE_URL =
  "https://portfolio-y29l.onrender.com";

export function resolveApiBaseUrl(): string {
  const configured = (
    import.meta.env.VITE_API_BASE_URL as string | undefined
  )?.trim();
  if (configured) {
    return configured.replace(/\/+$/, "");
  }

  if (import.meta.env.PROD && typeof window !== "undefined") {
    const host = window.location.hostname.toLowerCase();
    const isLocalHost =
      host === "localhost" ||
      host === "127.0.0.1" ||
      host === "::1" ||
      host.endsWith(".local");
    if (!isLocalHost) {
      return DEFAULT_PRODUCTION_API_BASE_URL;
    }
  }

  return "";
}

export function buildApiUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const base = resolveApiBaseUrl();
  return base ? `${base}${normalizedPath}` : normalizedPath;
}

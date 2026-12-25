export function resolvePublicAssetUrl(
  supabaseUrl: string | null,
  bucket: string,
  pathOrUrl: string | null | undefined,
): string | null {
  if (!pathOrUrl) return null;
  if (
    pathOrUrl.startsWith("http://") ||
    pathOrUrl.startsWith("https://") ||
    pathOrUrl.startsWith("/")
  ) {
    return pathOrUrl;
  }
  if (!supabaseUrl) {
    return null;
  }
  const base = supabaseUrl.replace(/\/+$/, "");
  const normalizedPath = pathOrUrl.replace(/^\/+/, "");
  return `${base}/storage/v1/object/public/${bucket}/${normalizedPath}`;
}

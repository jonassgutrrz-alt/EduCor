const INTERNAL_ORIGIN = "https://aulalink.invalid";

export function getSafeInternalRedirect(
  value: string | null,
  fallback = "/dashboard"
): string {
  if (!value || !value.startsWith("/") || value.startsWith("//")) {
    return fallback;
  }

  try {
    const target = new URL(value, INTERNAL_ORIGIN);
    if (target.origin !== INTERNAL_ORIGIN) return fallback;
    return `${target.pathname}${target.search}${target.hash}`;
  } catch {
    return fallback;
  }
}

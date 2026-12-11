import { R2_PUBLIC_URL } from "../config/env.js";

const R2_DEV_HOSTNAME_PATTERN = /^pub-[a-z0-9]+\.r2\.dev$/i;

/**
 * Resolves a stored image URL or relative R2 object key into the active public URL.
 *
 * - Relative keys (e.g. `jersey/home-front.png`) are prefixed with `R2_PUBLIC_URL`.
 * - Legacy `https://pub-*.r2.dev/...` URLs are automatically rewritten to the configured
 *   `R2_PUBLIC_URL` (e.g. a Cloudflare Custom Domain in production) so switching from
 *   r2.dev to a custom domain does not require immediate DB migrations.
 */
export function resolveR2PublicUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";

  const base = R2_PUBLIC_URL;
  if (!base) return trimmed;

  if (!/^https?:\/\//i.test(trimmed)) {
    const cleanPath = trimmed.replace(/^\/+/, "");
    return `${base}/${cleanPath}`;
  }

  try {
    const parsed = new URL(trimmed);
    const targetBase = new URL(base);
    if (
      R2_DEV_HOSTNAME_PATTERN.test(parsed.hostname) &&
      parsed.origin !== targetBase.origin
    ) {
      const normalizedBasePath = targetBase.pathname.replace(/\/+$/, "");
      return `${targetBase.origin}${normalizedBasePath}${parsed.pathname}${parsed.search}`;
    }
  } catch {
    return trimmed;
  }

  return trimmed;
}

export function resolveR2PublicUrls(urls: string[]): string[] {
  return urls.map(resolveR2PublicUrl).filter(Boolean);
}

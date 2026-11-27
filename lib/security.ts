const SAFE_ORIGIN = "http://localhost";

/**
 * Validates an internal redirect target (`?next=...`) so attackers cannot trigger
 * open redirects via external URLs (`https://evil.com`), protocol-relative URLs
 * (`//evil.com`), backslash tricks (`/\evil.com`), or userinfo (`@evil.com`).
 */
export function sanitizeNextPath(raw: string | null | undefined, fallback = "/"): string {
  if (typeof raw !== "string") return fallback;

  const trimmed = raw.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    /[\u0000-\u001f\u007f\\]/.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, SAFE_ORIGIN);
    if (parsed.origin !== SAFE_ORIGIN) return fallback;
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return fallback;
  }
}

/**
 * Normalizes and validates an external HTTP(S) URL (e.g. subscription tool links).
 * Returns `""` when empty, a normalized `http(s)://` URL when valid, or `null` when
 * the input uses a dangerous/unsupported scheme (`javascript:`, `data:`, etc.) or is malformed.
 */
export function sanitizeExternalUrl(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return "";

  const trimmed = raw.trim();
  if (!trimmed) return "";

  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed);
  const candidate = hasExplicitScheme ? trimmed : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Produces a path-traversal-safe filename segment for Supabase Storage object keys.
 */
export function sanitizeStorageSegment(fileName: string): string {
  const base = fileName.split(/[/\\]/).pop() ?? "";
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 120);

  return cleaned || "attachment";
}

/**
 * Strips path prefixes and control characters from a user-supplied display filename.
 */
export function sanitizeDisplayFileName(fileName: string): string {
  const base = fileName.split(/[/\\]/).pop() ?? "";
  const cleaned = base.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 200);
  return cleaned || "attachment";
}

/**
 * Escapes a CSV cell per RFC 4180 while neutralizing spreadsheet formula injection
 * (`=`, `+`, `-`, `@`, tab, CR) when opened in Excel or Google Sheets.
 */
export function escapeCsvCell(value: string): string {
  let safe = value;
  if (/^[=+\-@\t\r]/.test(safe) && !/^-\d+(\.\d+)?$/.test(safe)) {
    safe = `'${safe}`;
  }

  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

/**
 * Shared date formatting utilities for consistent dd-mm-yyyy presentation
 * across Admission Scrutiny, Document Checklist, Merit Engine, and Detail Pages.
 */

const ISO_DATE_RE = /\b(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?)?\b/g;

/**
 * Formats an ISO date or timestamp string into `dd-mm-yyyy`.
 * Examples:
 *  - "2026-12-07" -> "07-12-2026"
 *  - "2026-12-07T09:15:00.000Z" -> "07-12-2026"
 *  - "07-12-2026" -> "07-12-2026"
 */
export function formatDateDDMMYYYY(input?: string | Date | null, fallback = '—'): string {
  if (!input) return fallback;
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return fallback;
    const dd = String(input.getDate()).padStart(2, '0');
    const mm = String(input.getMonth() + 1).padStart(2, '0');
    const yyyy = input.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }

  const trimmed = String(input).trim();
  if (!trimmed) return fallback;

  // Already dd-mm-yyyy
  if (/^\d{2}-\d{2}-\d{4}$/.test(trimmed)) return trimmed;

  // Starts with YYYY-MM-DD (with optional ISO time)
  const isoMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}-${isoMatch[2]}-${isoMatch[1]}`;
  }

  const parsed = new Date(trimmed);
  if (!Number.isNaN(parsed.getTime())) {
    const dd = String(parsed.getDate()).padStart(2, '0');
    const mm = String(parsed.getMonth() + 1).padStart(2, '0');
    const yyyy = parsed.getFullYear();
    return `${dd}-${mm}-${yyyy}`;
  }

  return trimmed;
}

/**
 * Formats an ISO timestamp into `dd-mm-yyyy, HH:mm` (or `dd-mm-yyyy` if no time part).
 */
export function formatDateTimeDDMMYYYY(input?: string | Date | null, fallback = '—'): string {
  if (!input) return fallback;
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return fallback;
    const datePart = formatDateDDMMYYYY(input, fallback);
    const hh = String(input.getHours()).padStart(2, '0');
    const min = String(input.getMinutes()).padStart(2, '0');
    return `${datePart}, ${hh}:${min}`;
  }

  const trimmed = String(input).trim();
  if (!trimmed) return fallback;

  const isoTimeMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})/);
  if (isoTimeMatch) {
    return `${isoTimeMatch[3]}-${isoTimeMatch[2]}-${isoTimeMatch[1]}, ${isoTimeMatch[4]}:${isoTimeMatch[5]}`;
  }

  return formatDateDDMMYYYY(trimmed, fallback);
}

/**
 * Converts any embedded YYYY-MM-DD or ISO timestamps inside a display label to dd-mm-yyyy.
 * Example: "Submitted: 2026-12-07" -> "Submitted: 07-12-2026"
 */
export function formatDatesInText(text?: string | null): string {
  if (!text) return '';
  return text.replace(ISO_DATE_RE, (_full, yyyy: string, mm: string, dd: string) => `${dd}-${mm}-${yyyy}`);
}

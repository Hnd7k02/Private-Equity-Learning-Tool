/**
 * Version of the offline file (Phase O, DECISIONS D-48). The number lives only here: the build
 * shows it while loading and on the About page and names the copy
 * release/dry-powder-v<number>.html; the tests read it from here.
 *
 * Adapted from Forward First, scripts/lib/version.ts (Hnd7k02/FX-and-ETD-Learning-File, D-41).
 */
export const OFFLINE_VERSION = { number: 1 } as const;

/** File name of the versioned copy. */
export const versionedFileName = (n: number = OFFLINE_VERSION.number) => `dry-powder-v${n}.html`;

/**
 * Build date as ISO date (yyyy-mm-dd) in Europe/Zurich. SOURCE_DATE_EPOCH (seconds since 1970,
 * the reproducible-builds convention) wins when set.
 */
export function buildDate(env: Record<string, string | undefined> = process.env): string {
  const epoch = env.SOURCE_DATE_EPOCH;
  const at = epoch && /^[0-9]+$/.test(epoch) ? new Date(Number(epoch) * 1000) : new Date();
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Zurich',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(at);
}

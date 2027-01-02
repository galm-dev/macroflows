export const STABLE_ORIGIN = 'https://macroflows-stable.vercel.app'

/**
 * Tells canary, rc and dev builds (`v0.16.0-rc.502`) from stable ones (`v0.15.0`).
 */
export function isPrereleaseVersion(version: string): boolean {
  return version.includes('-')
}

/**
 * Builds the address of the same page in the stable version of the app.
 * Leaves the hash out: after a Google login it carries the session tokens.
 */
export function toStableUrl(
  location: Pick<Location, 'pathname' | 'search'>,
): string {
  return `${STABLE_ORIGIN}${location.pathname}${location.search}`
}

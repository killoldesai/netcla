type Env = Record<string, string | undefined>;

/**
 * Whether this deployment is a staging or local copy that must stay out of search.
 *
 * STAGING=true  -> staging.   STAGING=false -> live.
 * Unset or empty -> live only when SITE_URL is a real https address, so a live deploy that forgets the
 * variable is not hidden from Google, while a local or unconfigured copy stays hidden.
 * Any other value (a typo such as "ture") is treated as staging: hiding the site is the safe mistake.
 */
export function isStaging(env: Env = process.env): boolean {
  const value = env.STAGING?.trim().toLowerCase();
  if (value === "true") return true;
  if (value === "false") return false;
  if (value) return true;
  const site = env.SITE_URL?.trim();
  if (!site) return true;
  try {
    const url = new URL(site);
    return url.protocol !== "https:" || /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(url.hostname) || url.hostname.endsWith(".localhost");
  } catch {
    return true;
  }
}

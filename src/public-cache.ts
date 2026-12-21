import { revalidatePath } from "next/cache";

// Public pages are cached (app/[[...slug]]/page.tsx). Any admin change can
// alter many pages at once (navigation, related links, facts, case studies),
// so the whole site is marked stale and each page rebuilds on its next visit.
export function purgePublicPages() {
  try {
    revalidatePath("/", "layout");
  } catch {
    // Outside a Next.js request (the worker, scripts) there is no cache to
    // purge; the page revalidate interval covers those changes.
  }
}

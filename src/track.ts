// Sends a Google Analytics event. Safe to call before gtag.js has loaded:
// calls queue in dataLayer and are sent once the script arrives. Never pass
// personal data (names, emails, message text) as parameters.
type GtagWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
};

export function gtag(...args: unknown[]) {
  if (typeof window === "undefined") return;
  const w = window as GtagWindow;
  w.dataLayer = w.dataLayer || [];
  // gtag.js reads the Arguments object, not an array, so this must stay a
  // classic function that pushes `arguments`.
  w.gtag =
    w.gtag ||
    function () {
      // eslint-disable-next-line prefer-rest-params
      w.dataLayer!.push(arguments);
    };
  w.gtag(...args);
}

export function track(event: string, params: Record<string, unknown> = {}) {
  gtag("event", event, params);
}

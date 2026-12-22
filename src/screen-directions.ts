/** Distinct visual directions for generated mobile app screens, taken from patterns seen in shipped apps, so sample apps do not all share one design. */
export const mobileDirections = [
  "Light and airy: white background, very large bold sans-serif headings, soft rounded cards with a light shadow, one saturated accent colour, a black pill-shaped primary button, round icon buttons.",
  "Dark mode: near-black background, warm off-white text, one orange or lime accent, thin outlined cards, a map or timeline with a bottom sheet, a status stepper with small icons.",
  "Brand header: a solid bright colour header bar with a white title, white content area below, list rows with a chevron on the right, a full-width coloured primary button, a flat bottom tab bar with line icons.",
  "Warm and soft: cream or sand background, a serif heading font with a clean sans-serif for body text, large organic rounded cards, a floating pill-shaped tab bar, calm muted colours.",
  "Playful: pastel tinted cards each with a bold icon tile, chunky black headings, thick rounded buttons, a bright accent block at the bottom of the home screen.",
  "Map first: a full-bleed map filling the top half with route lines and pins, a draggable bottom sheet with order or job details, a progress stepper, a prominent contact button.",
] as const;

/** How the screens sit in the picture. Always portrait phone screens, never a web layout. */
export const mobileCompositions = [
  "Three portrait phone screens side by side with equal spacing.",
  "One large portrait phone screen in the centre with two smaller portrait screens partly behind it on the left and right.",
  "Two portrait phone screens side by side, slightly overlapping, the left one a little lower than the right one.",
  "Three portrait phone screens in a gentle staggered row, the middle one raised.",
] as const;

/** The accent colour that goes with each direction, so apps differ in colour as well as layout. */
export const mobileAccents = ["#3a5bff", "#ff7a1a", "#d9261c", "#b5532f", "#c83fa8", "#0f9d8a"] as const;
export const mobileAccent = (n: number) => mobileAccents[Math.abs(n) % mobileAccents.length];
export const mobileDirection = (n: number) => mobileDirections[Math.abs(n) % mobileDirections.length];
export const mobileComposition = (n: number) => mobileCompositions[Math.abs(n) % mobileCompositions.length];

/** A stable small number from text, for choosing a direction per study. */
export const hashOf = (text: string) => {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
};

/** Public-site vocabulary for websites, shops and design work: the front end visitors see, never an admin panel. */
export const websiteStyleRules = [
  "Flat, front-on desktop browser view of a public website's front end, as visitors see it. No browser chrome.",
  "Show real page sections: a header with logo placeholder and navigation links, a large hero with headline, short text, a call to action button and a product, service or lifestyle image block, a grid of product, service or feature cards, trust badges, testimonials without names, and a footer.",
  "Do NOT draw an admin panel, dashboard, left sidebar, KPI cards, analytics charts or data tables. This is the customer-facing storefront or marketing site.",
].join(" ");

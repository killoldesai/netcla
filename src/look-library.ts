/**
 * Visual identities for generated screenshots, so no two case studies or portfolio samples look alike.
 * Web and app looks are distilled from real product sites (palette, type and layout character); mobile looks from shipped apps.
 * Each study or item gets the least used look of its kind, and keeps it.
 */
export type LookKind = "web" | "app" | "mobile";
export type Look = { id: string; kind: LookKind; name: string; accent: string; text: string; layout: string };

const web = (id: string, name: string, accent: string, text: string): Look => ({ id, kind: "web", name, accent, text, layout: "Header navigation across the top, no sidebar." });
const app = (id: string, name: string, accent: string, text: string, layout: string): Look => ({ id, kind: "app", name, accent, text, layout });
const mobile = (id: string, name: string, accent: string, text: string): Look => ({ id, kind: "mobile", name, accent, text, layout: "Bottom tab bar, no sidebar." });

export const looks: Look[] = [
  web("web-editorial-warm", "Warm editorial shop", "#595604", "Warm porcelain #fbf8f6 background, a cultivated serif for headlines with a plain grotesk for text, deep olive #595604 and aubergine #41252a accents, pale citron highlights, natural-light photography, compact product rails under broad photographic bands."),
  web("web-black-lime", "Black and acid lime", "#d0f224", "Black gallery sections alternating with warm cream, acid lime #d0f224 buttons, regular grotesk text, small monospace labels and an occasional extra-wide bold headline, portrait and still-life photography."),
  web("web-mint-minimal", "White and mint minimal", "#048060", "Pure white and black, tiny grotesk captions that jump to tightly set display words, mint #4fd7c8 headline accents, small green proof panels, image-led lifestyle photography, sparse layouts with dense useful lists."),
  web("web-gray-apricot", "Pale grey and apricot", "#ff7f36", "Pale grey #f7f7f7 and white, a literary serif for promises with small sans-serif explanations, apricot #ff9752 action buttons, softly rounded stages and floating interface fragments, black chapters for depth."),
  web("web-forest-sage", "Forest and sage", "#008d30", "Sage paper #f6f9f5 with forest ink #193022, light grotesk type in pairs of short phrases, mint #b3e2b7 fills, action green #008d30 buttons, dark forest hero stage opening onto airy white sections."),
  web("web-yellow-vermilion", "White with acid yellow", "#fe432a", "White and black, oversized grotesk lettering, acid yellow #bfff04 and vermilion #fe432a highlights, electric mint accents, playful glossy product objects, a gallery-like sparse grid."),
  web("web-gallery-serif", "Gallery white serif", "#111111", "Gallery white, fine serif titles and prose with tiny bold grotesk labels, black and grey interface furniture, large photographs doing most of the speaking, compact navigation like a publication's credits."),
  web("web-buttercream", "Buttercream pastel", "#625543", "Buttercream #fefbed, powder blue #c8d9f5, apricot #f9e2bd and lilac #ddc8e2 panels, warm brown ink #625543, light-weight neo-grotesk type, broad rounded shells and candid human photography."),
  web("web-ivory-ink", "Ivory and ink", "#1d1b19", "Ivory #fdfefa with warm near-black ink, regular grotesk, compact near-black pill buttons, delicate line art and engraved illustrations, cinematic workplace photography, restrained and trustworthy."),
  web("web-charcoal-chartreuse", "Charcoal and chartreuse", "#e4e24e", "Charcoal stage #171616 alternating with warm cream and white, chartreuse #e4e24e buttons, heavy tightly packed sans headlines with one italic serif word, pastel-backed product illustrations."),

  app("app-violet-mono", "White with signal violet", "#726aff", "White paper background, carbon ink text, signal violet #726aff and electric blue #3083ed accents, small monospace labels, heat-map style charts in blue and violet, thin hairline borders, light geometric grotesk.", "Wide labelled left sidebar with grouped sections."),
  app("app-olive-yellow", "Olive black and yellow", "#faff69", "Olive-black #131312 background, fluorescent yellow #faff69 highlights and active states, muted olive #4f5101 borders, white text, sturdy grotesk headings, dense compact tables with monospace numbers.", "Narrow icon-only left rail plus a top tab strip."),
  app("app-machine-orange", "Machine black and orange", "#da5c2b", "Machine black #090909, gray #757575 secondary text, burnt orange #da5c2b and amber #f97316 for active items and charts, small monospace markings, fine diagonal light accents, instrument-panel feel.", "Top horizontal navigation bar with a command search field, no sidebar."),
  app("app-carbon-violet", "Carbon and electric violet", "#5e4cff", "Carbon #0d0d12 and cold off-white panels in sharply ruled blocks, electric violet #5e4cff and soft violet #8b7fff actions, lavender #d1ccff chips, regular-weight grotesk, compact grids.", "Left sidebar that is collapsed into icons with a wide main area and a right-hand detail panel."),
  app("app-black-cyan", "Black and luminous cyan", "#6fe0ed", "Black canvas, luminous cyan #6fe0ed controls and chart lines, announcement teal #104b55 chips, bold geometric headings, drafting-style diagrams, practical grotesk text.", "Left sidebar with a project switcher at the top and nested items."),
  app("app-moss-dusk", "Moss green and dusk", "#24684f", "Green-black #0d100f canvas, forest #24684f actions, sage #77ab97 secondary, dusk blue #5b6eb8 and lilac #cb91cd chart colours, pale grotesk headlines, quiet orderly cards.", "Two-pane layout: a list on the left and the selected record on the right, with a slim top bar."),
  app("app-emerald-white", "White and editorial emerald", "#08a87a", "White and black with editorial emerald #08a87a for actions and positive trends, warm stone testimonial-like cards, spare metrics, sharply framed tables, business-report restraint.", "Top navigation tabs under a thin header, content in a centred column."),
  app("app-midnight-sky", "Midnight ink and sky blue", "#459af8", "White paper, midnight ink #20294c, sky blue #459af8 accents, deep blue #0a2d67 buttons, rounded geometric sans, friendly hand-drawn icons, rounded cards.", "Left sidebar with large rounded active pill and a floating help button."),
  app("app-ocean-mint", "Ocean blue and mint", "#0dadf2", "White pale canvas, near-black text, electric blue #0dadf2 and ocean blue #07578c, mint #42f0cd highlights, thin flowing line charts, rounded sans headings.", "Top bar with product switcher, a left sub-menu only inside sections."),
  app("app-lavender-soft", "Soft lavender", "#8578ff", "White with lavender wash #f5f4ff panels, charcoal ink #221d1d, lavender #978eff accents and pill buttons, oversized rounded panels, soft shadows, friendly consumer-grade polish.", "Floating rounded sidebar card detached from the page edge."),
  app("app-paper-plum", "Warm paper and plum", "#f785c9", "Warm paper #f7f5f2 background, plum ink #241e2b text, pastel highlighter chips in lime #d9eb68, pink #f785c9, peach #ffb28d and sky #8fc9ff, finely ruled windows, one grotesk family.", "Left sidebar of text-only items with small coloured dots, plus a top breadcrumb."),
  app("app-night-blue", "Night charcoal and action blue", "#5266eb", "Night charcoal #171721 with soft black #272735 cards, action blue #5266eb buttons and links, smoky blue #323645 borders, rounded contemporary sans, small pill actions.", "Wide dark sidebar with an account switcher, light content area."),
  app("app-copper-white", "White and copper", "#d67a3b", "White canvas, near-black ink #171717, copper #d67a3b accents with faint halftone texture, crisp interface demonstration cards, a serif for quotes and a small neutral navigation.", "Top header with a segmented control, no persistent sidebar."),
  app("app-graphite-violet", "Technical grey and graphite", "#454256", "Technical grey #efefef with blue charcoal #1e1f2b panels, graphite #1e2124 headers, muted violet grey #454256 accents, regular grotesk from huge statements to tiny equipment-like captions.", "Split view: a dark narrow rail, a map or list pane, and a detail inspector on the right."),

  app("app-chalk-lime", "Charcoal with acid lime", "#ddff46", "Charcoal canvas #191919 and chalk-white panels, acid lime #ddff46 actions, small bursts of orange #ff9d29, pink #ee5dac and electric blue #405bff in chips and charts, tightly packed grotesk headings, outlined icons.", "Left sidebar with large section headings and a feature-flag style toggle list in the main area."),
  app("app-petrol-glass", "Petrol and smoked glass", "#0d4052", "Charcoal #121212 with petrol #0d4052 panels, icy lavender #e8ecff text blocks, smoked-glass translucent cards, cool slate and green status lights, regular grotesk with one expressive serif heading.", "Floating top bar with a centred search field and tabs, content as a bento grid of cards."),
  app("app-pink-bento", "Near-black and electric pink", "#f66299", "Near-black #111111 canvas, charcoal bento panels, electric pink #f66299 and stage pink #e64286 accents, heavy grotesk headlines, oversized rounded numbers, youthful and punchy.", "Bottom-free bento layout: a slim left rail of icons and large rounded panels of different sizes."),
  app("app-buttercream-ops", "Buttercream and powder blue", "#625543", "Buttercream #fefbed background, powder blue #c8d9f5, apricot #f9e2bd and lilac #ddc8e2 panels, warm brown ink #625543, light-weight neo-grotesk, broad rounded shells and soft concentric chart shapes.", "Wide rounded left panel with an avatar block, content in large pastel rounded sections."),
  app("app-sage-forest", "Sage paper and forest ink", "#007b2a", "Sage paper #f6f9f5 with forest ink #193022, mint #b3e2b7 fills, action green #008d30 buttons, light grotesk type, diagram-like cards with quiet connector lines.", "Top tab navigation with a secondary row of filters, and a right-hand activity timeline."),
  app("app-ivory-charcoal", "Ivory and charcoal", "#1d1b19", "Ivory #fdfefa background, warm near-black ink #12100e, charcoal #1d1b19 pill buttons, delicate line icons, thin engraved-style dividers, unhurried editorial typography, restrained and trustworthy.", "Narrow text-only left menu, a wide document-like main column and a thin right notes column."),
  mobile("mob-light-airy", "Light and airy", "#3a5bff", "Light and airy: white background, very large bold sans-serif headings, soft rounded cards with a light shadow, one saturated blue accent, a black pill-shaped primary button, round icon buttons."),
  mobile("mob-dark-orange", "Dark mode", "#ff7a1a", "Dark mode: near-black background, warm off-white text, one orange accent, thin outlined cards, a map or timeline with a bottom sheet, a status stepper with small icons."),
  mobile("mob-brand-header", "Brand header", "#d9261c", "Brand header: a solid bright red header bar with a white title, white content area below, list rows with a chevron on the right, a full-width red primary button, a flat bottom tab bar with line icons."),
  mobile("mob-warm-soft", "Warm and soft", "#b5532f", "Warm and soft: cream or sand background, a serif heading font with a clean sans-serif for body text, large organic rounded cards, a floating pill-shaped tab bar, terracotta accents on calm muted colours."),
  mobile("mob-playful", "Playful pastel", "#c83fa8", "Playful: pastel tinted cards each with a bold icon tile, chunky black headings, thick rounded buttons, a magenta accent block at the bottom of the home screen."),
  mobile("mob-map-first", "Map first", "#0f9d8a", "Map first: a full-bleed map filling the top half with route lines and pins, a draggable bottom sheet with order or job details, a progress stepper, a prominent teal contact button."),
  mobile("mob-forest-bank", "Forest green banking", "#14594a", "Cream background, deep forest green #14594a rounded buttons, outlined rounded information cards, calm trustworthy spacing, large amounts in a bold sans, small grey helper text."),
  mobile("mob-mono-lime", "Monochrome and lime", "#c5f82a", "Black and white interface with a single lime #c5f82a accent for the active tab and primary action, tight grotesk type, large numbers, segmented controls and compact list rows."),
];

export const looksOfKind = (kind: LookKind) => looks.filter((l) => l.kind === kind);
export const lookById = (id: string | undefined) => looks.find((l) => l.id === id);

/** The least used look of this kind, so every study and sample gets a different one until the kind runs out. */
export function pickLook(kind: LookKind, usedIds: string[]): Look {
  const pool = looksOfKind(kind);
  const count = (l: Look) => usedIds.filter((u) => u === l.id).length;
  return pool.reduce((best, l) => (count(l) < count(best) ? l : best), pool[0]);
}

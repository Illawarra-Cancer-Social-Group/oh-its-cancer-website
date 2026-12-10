/*
  The colours Erin can pick in Pages CMS for a page's banner or a section's
  background. Each one is a colour in tokens.css that passes contrast with the
  text on it (AGENTS.md, section 6, "Section colours").
  The same list is in .pages.yml. Keep the two in sync.
*/
export const COLOURS = ['warm-white', 'mint', 'butter', 'pink', 'green', 'black', 'maroon', 'night'] as const;
export type Colour = (typeof COLOURS)[number];

const isDark = (colour: Colour) => ['black', 'maroon', 'night'].includes(colour);

/** The class that sets text, heading, link and focus colours to suit a background (global.css). */
export const surfaceClass = (colour: Colour) => (isDark(colour) ? 'surface-dark' : 'surface-light');

/** Cards always have black text, so a page with a dark colour gets butter cards. */
export const cardColour = (colour: Colour): Colour => (isDark(colour) ? 'butter' : colour);

/*
  The site's main sections, in menu order.

  The menu and the page headings both read from this list, so the plain
  labels and theatre names always match (AGENTS.md, sections 5 and 8).
  The menu shows plain labels only (as in the V2 mock-ups). The home page
  cards show the plain label large and the theatre name small underneath.
  There's no "Home" item: the "It's Cancer!" logo links home.

  To add a page to the menu, add it here and create the page in src/pages/.

  The blog's name is set here and nowhere else: change its label below and the
  menu, the blog page's heading and its browser tab all follow.
*/
import type { ImageMetadata } from 'astro';
import { getCollection } from 'astro:content';
import speakerBox from './assets/illustrations/speaker-box.png';
import monsterHand from './assets/illustrations/monster-hand.png';
import masks from './assets/illustrations/masks.png';
import notepad from './assets/illustrations/notepad.png';
import redCadillac from './assets/illustrations/red-cadillac.png';

export interface NavItem {
  /** Plain label, shown large, e.g. "Products" */
  label: string;
  /** Theatre name, shown small underneath, e.g. "Costuming". Optional. */
  theatreName?: string;
  /** Web address, with a slash at the end, e.g. "/products/" */
  href: string;
  /**
   * The page's background colour, from tokens.css (e.g. "butter").
   * Only pastels that pass with black text: mint, butter, green or pink.
   */
  colour?: 'mint' | 'butter' | 'green' | 'pink';
  /** Decorative picture for the page heading and the home page card */
  illustration?: ImageMetadata;
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'About us', theatreName: 'The Program', href: '/about/', colour: 'mint', illustration: speakerBox },
  { label: 'Products', theatreName: 'Costuming', href: '/products/', colour: 'butter', illustration: monsterHand },
  { label: 'People', theatreName: 'Props', href: '/people/', colour: 'pink', illustration: masks },
  { label: 'Connect', theatreName: 'Rehearsals', href: '/connect/', colour: 'green', illustration: notepad },
  { label: 'Blog', href: '/blog/', colour: 'pink', illustration: redCadillac },
];

// Until there's a post, the build log says the "blog" collection is empty. That's fine.
const posts = await getCollection('blog', ({ data }) => data.published);

/** The items to show in the menus. The blog is left out until it has a published post. */
export const MENU_ITEMS = NAV_ITEMS.filter((item) => item.href !== '/blog/' || posts.length > 0);

/** Finds a menu item by its web address, e.g. navItem('/products/') */
export function navItem(href: string): NavItem {
  const item = NAV_ITEMS.find((i) => i.href === href);
  if (!item) throw new Error(`No menu item for ${href}. Add it to src/navigation.ts.`);
  return item;
}

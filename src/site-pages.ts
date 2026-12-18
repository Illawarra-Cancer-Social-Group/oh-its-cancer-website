/*
  Reads the pages and the menu from the content files Erin edits in Pages CMS
  (src/content/pages/ and src/content/settings/navigation.yml).

  It also checks the rules that compare files with each other. If one is
  broken the build stops with a plain-English message naming the file, and
  Cloudflare keeps the last working version live (AGENTS.md, section 7).
*/
import { getCollection, getEntry, type CollectionEntry } from 'astro:content';

export type Page = CollectionEntry<'pages'>;

const allPages = await getCollection('pages');
const links = (await getEntry('settings', 'navigation'))?.data.links ?? [];
const findPage = (id: string) => allPages.find((page) => page.id === id);

// Until there's a post, the build log says the "blog" collection is empty. That's fine.
const hasPosts = (await getCollection('blog', ({ data }) => data.published)).length > 0;

// ---------- Checks ----------

const problems: string[] = [];
// Pages that can't be deleted, each with the web address it must keep.
// The blog page's file is still called blog.yml, but its address is /stories/
// (Abby, Dec 2026). Changing it means moving src/pages/stories/ to match.
const FIXED_PAGES: Record<string, { slug: string; name: string }> = {
  index: { slug: 'index', name: 'Home page' },
  blog: { slug: 'stories', name: 'Blog page' },
};

for (const page of allPages) {
  const { slug, sections } = page.data;
  const file = `src/content/pages/${page.id}.yml`;

  for (const [id, fixed] of Object.entries(FIXED_PAGES)) {
    if (page.id === id && slug !== fixed.slug) problems.push(`${file}: the ${fixed.name}'s web address must stay "${fixed.slug}".`);
    if (page.id !== id && slug === fixed.slug) problems.push(`${file}: the web address "${slug}" is taken by the ${fixed.name}. Pick a different one.`);
  }

  const twin = allPages.find((other) => other.id < page.id && other.data.slug === slug);
  if (twin && !Object.values(FIXED_PAGES).some((fixed) => fixed.slug === slug)) {
    problems.push(`${file}: the web address "${slug}" is already used by the page "${twin.data.title}". Pick a different one.`);
  }

  const directories = sections.filter((section) => section._block === 'Directory').map((section) => section.directory);
  if (new Set(directories).size < directories.length) {
    problems.push(`${file}: the same directory is on this page twice. Delete one of them.`);
  }

  for (const section of sections) {
    if (section._block !== 'SectionCards') continue;
    for (const id of section.cards.filter((id) => !findPage(id))) {
      problems.push(`${file}: a card points to a page that doesn't exist ("${id}"). Pick another page, or delete the card.`);
    }
  }
}

if (!findPage('index')?.data.published) {
  problems.push('src/content/pages/index.yml: the Home page is missing or not published. The site needs a Home page.');
}

for (const { label, page } of links) {
  if (!findPage(page)) {
    problems.push(
      `src/content/settings/navigation.yml: the menu link "${label}" points to a page that doesn't exist ("${page}"). ` +
        'Pick another page, or delete the link.',
    );
  }
}

if (problems.length > 0) throw new Error(`The site can't be built yet:\n- ${problems.join('\n- ')}`);

// ---------- What the rest of the site uses ----------

/** Every page that gets built. */
export const PAGES = allPages.filter((page) => page.data.published);

/** A page's web address, e.g. "/about/". */
export const pageHref = (page: Page) => (page.id === 'index' ? '/' : `/${page.data.slug}/`);

/** Can visitors be sent to this page yet? The blog waits until it has a post. */
const isOpen = (page: Page) => page.data.published && (page.id !== 'blog' || hasPosts);

/** The links in the header and footer menus. */
export const MENU = links.flatMap(({ label, page: id }) => {
  const page = findPage(id)!;
  if (!page.data.published) console.warn(`Menu: "${label}" is left out, because its page isn't published yet (src/content/pages/${id}.yml).`);
  return isOpen(page) ? [{ label, href: pageHref(page) }] : [];
});

/** The pages for a set of Home cards, each with the name it has in the menu. */
export const cardPages = (ids: string[]) =>
  ids
    .map((id) => findPage(id)!)
    .filter(isOpen)
    .map((page) => ({ ...page.data, href: pageHref(page), label: links.find((link) => link.page === page.id)?.label ?? page.data.title }));

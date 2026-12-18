/*
  Content rules: what each category, listing, blog post, page and the menu
  must contain.

  The build checks every file against these rules. If something is
  wrong (a missing field, a bad web address, a category that doesn't
  exist), the build stops with a plain-English message and Cloudflare keeps
  the last working version live.

  The same rules are in .pages.yml, so Pages CMS guides Erin while she
  types. Keep the two files in sync (AGENTS.md, section 7).
*/
import { defineCollection, reference, type SchemaContext } from 'astro:content';
import { glob, type Loader } from 'astro/loaders';
import { z } from 'astro/zod';
import { COLOURS } from './colours';

// ---------- Fixed options ----------
export const SECTIONS = ['products', 'people'] as const;

// ---------- Helpers ----------

/** Counts words, e.g. "Free wigs for women" is 4 words. */
const wordCount = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

/**
 * Pages CMS may save an empty optional field as "" or null.
 * This treats those as "not filled in", so they don't fail the checks.
 */
const emptyToUndefined = (value: unknown) =>
  value === '' || value === null ? undefined : value;

/**
 * Turns a category file name or path into the name Astro uses for it:
 * "src/content/categories/Wigs And Hats.yml" becomes "wigs-and-hats".
 * Astro lower-cases names and swaps spaces for dashes, so we do the same.
 */
const toId = (path: string) =>
  path.split('/').pop()!.replace(/\.(ya?ml)$/i, '').trim().toLowerCase().replace(/\s+/g, '-');

/**
 * Pages CMS may save a link to a category or page as a file name ("wigs.yml") or
 * a full path ("src/content/categories/wigs.yml"). The build needs just "wigs".
 */
const toEntryId = (value: unknown) => (typeof value === 'string' ? toId(value) : value);

/**
 * Pages CMS saves uploaded pictures as "/src/assets/blog/name.jpg".
 * Astro needs the path relative to the content file, so this turns it into
 * "../../assets/blog/name.jpg" (posts are in src/content/blog/, pages in src/content/pages/).
 */
const toImagePath = (value: unknown) =>
  typeof value === 'string' && value.startsWith('/src/assets/')
    ? '../../' + value.slice('/src/'.length)
    : value;

/** A picture chosen in Pages CMS, or nothing. */
const optionalPicture = (image: SchemaContext['image']) =>
  z.preprocess(emptyToUndefined, z.preprocess(toImagePath, image()).optional());

/**
 * The names of all category files, e.g. "wigs" for wigs.yml.
 * Astro only warns when a listing points to a category that doesn't exist,
 * so we check it ourselves and stop the build (AGENTS.md, section 7).
 */
const categoryFiles = import.meta.glob('./content/categories/*.{yml,yaml}', {
  query: '?raw',
  import: 'default',
});
const categoryIds = new Set(Object.keys(categoryFiles).map(toId));

// ---------- Categories ----------
const categories = defineCollection({
  loader: glob({ pattern: '**/*.{yml,yaml}', base: './src/content/categories' }),
  schema: z.object({
    name: z
      .string({ error: 'Every category needs a name.' })
      .trim()
      .min(1, { error: 'Every category needs a name.' }),
    section: z.enum(SECTIONS, {
      error: `Section must be one of: ${SECTIONS.join(', ')}.`,
    }),
    description: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .refine((text) => wordCount(text) <= 25, {
          error: 'Keep the category description to 25 words or fewer.',
        })
        .optional(),
    ),
    order: z.coerce
      .number({ error: 'Order must be a number, e.g. 1, 2 or 3.' })
      .int({ error: 'Order must be a whole number, e.g. 1, 2 or 3.' })
      .min(0, { error: 'Order can’t be negative.' }),
  }),
});

// ---------- Listings ----------
const listings = defineCollection({
  loader: glob({ pattern: '**/*.{yml,yaml}', base: './src/content/listings' }),
  schema: z.object({
    name: z
      .string({ error: 'Every listing needs a name.' })
      .trim()
      .min(1, { error: 'Every listing needs a name.' }),

    summary: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .refine((text) => wordCount(text) <= 40, {
          error: 'Keep the summary to 40 words or fewer.',
        })
        .optional(),
    ),

    // Optional, but a listing needs a web address or a phone number (checked below)
    url: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .startsWith('https://', { error: 'The web address must start with https://' })
        .refine((value) => URL.canParse(value), {
          error: 'The web address isn’t valid. Check it for typos or spaces.',
        })
        .optional(),
    ),

    category: z.preprocess(
      toEntryId,
      z
        .string({ error: 'Every listing needs a category.' })
        .refine((id) => categoryIds.has(id), {
          error: 'This category doesn’t exist. Pick one from the list, or add the category first.',
        })
        .pipe(reference('categories')),
    ),

    phone: z.preprocess(
      emptyToUndefined,
      z
        .string()
        .trim()
        .regex(/^[0-9+()\s-]{6,20}$/, {
          error: 'The phone number can only contain numbers, spaces, +, ( ) and -.',
        })
        .optional(),
    ),

    email: z.preprocess(
      emptyToUndefined,
      z.email({ error: 'The email address isn’t valid.' }).optional(),
    ),

    published: z.boolean({ error: 'Published must be ticked or unticked.' }),

    lastChecked: z.coerce.date({
      error: 'Add the date the details were last checked.',
    }),
  })
    // A listing with neither would have no way for anyone to reach the service.
    // The build message names the listing's file above this text.
    .refine((listing) => Boolean(listing.url || listing.phone), {
      error: 'This listing needs a web address or a phone number (or both). Fill in at least one.',
    }),
});

// ---------- Blog posts ----------
// One Markdown file per post in src/content/blog/. The text under the
// settings at the top is the post itself.
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: ({ image }) =>
    z
      .object({
        title: z
          .string({ error: 'Every post needs a title.' })
          .trim()
          .min(1, { error: 'Every post needs a title.' }),
        date: z.coerce.date({ error: 'Add the date the post goes up.' }),
        summary: z
          .string({ error: 'Every post needs a short summary for the blog page.' })
          .trim()
          .min(1, { error: 'Every post needs a short summary for the blog page.' })
          .refine((text) => wordCount(text) <= 40, { error: 'Keep the summary to 40 words or fewer.' }),
        // Every post needs a picture, and a description for people who can't see it
        image: optionalPicture(image).refine((picture) => picture !== undefined, {
          error: 'Every post needs a picture.',
        }),
        imageAlt: z
          .string({ error: 'Every post needs a picture description.' })
          .trim()
          .min(1, { error: 'Every post needs a picture description.' }),
        published: z.boolean({ error: 'Published must be ticked or unticked.' }),
      }),
});

// ---------- Pages ----------
// One file per page in src/content/pages/, built from sections Erin stacks in
// Pages CMS. Rules that compare files with each other (two pages with the same
// address, a menu link to a missing page) are in src/site-pages.ts.

const RESERVED_SLUGS = ['admin', 'fonts', '404'];

const requiredText = (message: string) => z.string({ error: message }).trim().min(1, { error: message });
const optionalText = (max: number, what: string) =>
  z.preprocess(
    emptyToUndefined,
    z.string().trim().max(max, { error: `Keep ${what} to ${max} characters or fewer.` }).optional(),
  );
const tick = z.preprocess(emptyToUndefined, z.boolean().default(false));
const side = z.preprocess(emptyToUndefined, z.enum(['left', 'right'], { error: 'Pick left or right.' }).default('right'));
const surface = (usual: (typeof COLOURS)[number]) =>
  z.preprocess(emptyToUndefined, z.enum(COLOURS, { error: `Pick a colour from the list: ${COLOURS.join(', ')}.` }).default(usual));

// Picture descriptions. Typing "decorative" means screen readers skip the picture.
// A blank one stops the build, so a description is never forgotten by accident.
const altText = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .trim()
    .transform((text) => (text.toLowerCase() === 'decorative' ? '' : text))
    .optional(),
);
const altMissing = (key: string) => ({
  error: 'This has a picture, so it needs a picture description. If the picture is only decoration, type: decorative',
  path: [key],
});

const pageSchema = ({ image }: SchemaContext) => {
  const picture = optionalPicture(image);

  const sections = z.discriminatedUnion(
    '_block',
    [
      z
        .object({
          _block: z.literal('IntroBanner'),
          word: optionalText(20, 'the big script word'),
          wordMeaning: optionalText(80, 'the explanation'),
          heading: requiredText('The welcome banner needs a heading.'),
          text: requiredText('The welcome banner needs some text.'),
          illustration: picture,
          illustrationAlt: altText,
          surface: surface('mint'),
          hidden: tick,
        })
        .refine((s) => !s.illustration || s.illustrationAlt !== undefined, altMissing('illustrationAlt')),
      z
        .object({
          _block: z.literal('TextBlock'),
          style: z.preprocess(emptyToUndefined, z.enum(['plain', 'theatre'], { error: 'Pick a look: plain or theatre.' }).default('plain')),
          heading: optionalText(60, 'the heading'),
          subheading: optionalText(60, 'the line under the heading'),
          text: requiredText('The text section needs some text.'),
          signOff: optionalText(20, 'the sign-off'),
          image: picture,
          imageAlt: altText,
          surface: surface('warm-white'),
          hidden: tick,
        })
        .refine((s) => !s.image || s.imageAlt !== undefined, altMissing('imageAlt')),
      z
        .object({
          _block: z.literal('SplitTextImage'),
          heading: optionalText(60, 'the heading'),
          text: requiredText('The text and picture section needs some text.'),
          image: picture,
          imageAlt: altText,
          imageSide: side,
          surface: surface('maroon'),
          hidden: tick,
        })
        .refine((s) => s.image, { error: 'The text and picture section needs a picture.', path: ['image'] })
        .refine((s) => !s.image || s.imageAlt !== undefined, altMissing('imageAlt')),
      z.object({
        _block: z.literal('SectionCards'),
        cards: z.array(z.preprocess(toEntryId, z.string()), { error: 'Pick at least one page for the cards.' }),
        hidden: tick,
      }),
      z.object({
        _block: z.literal('Directory'),
        directory: z.enum(SECTIONS, { error: `Pick which directory to show: ${SECTIONS.join(' or ')}.` }),
        hidden: tick,
      }),
      z.object({
        _block: z.literal('LinkCards'),
        cards: z.array(
          z.object({
            heading: requiredText('Every link card needs a heading.'),
            button: requiredText('Every link card needs words on its button.'),
            link: z
              .string({ error: 'Every link card needs a link.' })
              .trim()
              .regex(/^(https:\/\/\S+|mailto:[^@\s]+@[^@\s]+)$/, {
                error: 'A card link must start with https:// for a website, or mailto: for an email address, with no spaces.',
              }),
          }),
          { error: 'Add at least one card.' },
        ),
        hidden: tick,
      }),
    ],
    { error: 'Pick what kind of section this is.' },
  );

  return z
    .object({
      title: requiredText('Every page needs a title.').max(40, { error: 'Keep the title to 40 characters or fewer.' }),
      slug: z.preprocess(
        (value) => (typeof value === 'number' ? String(value) : value),
        requiredText('Every page needs a web address.')
          .regex(/^[a-z0-9-]+$/, {
            error: 'The web address can only have lowercase letters, numbers and hyphens, for example: my-new-page',
          })
          .refine((slug) => !RESERVED_SLUGS.includes(slug), {
            error: `This web address is reserved. Pick a different one (not ${RESERVED_SLUGS.join(', ')}).`,
          }),
      ),
      description: requiredText('Every page needs a description for search engines.').max(160, {
        error: 'Keep the description to 160 characters or fewer.',
      }),
      theatreName: optionalText(30, 'the theatre name'),
      bannerTitle: optionalText(40, 'the banner heading'),
      bannerEyebrow: optionalText(30, 'the small line in the banner'),
      intro: z.preprocess(
        emptyToUndefined,
        z
          .string()
          .trim()
          .refine((text) => wordCount(text) <= 60, { error: 'Keep the banner text to 60 words or fewer.' })
          .optional(),
      ),
      colour: z.enum(COLOURS, { error: `Pick a page colour from the list: ${COLOURS.join(', ')}.` }),
      illustration: picture,
      illustrationAlt: altText,
      bannerSide: side,
      panel: z.preprocess(
        emptyToUndefined,
        z.enum(['warm-white', 'butter', 'maroon'], { error: 'Pick a panel colour: warm-white, butter or maroon.' }).default('warm-white'),
      ),
      sections: z.preprocess((value) => value || [], z.array(sections)),
      published: z.boolean({ error: 'Published must be ticked or unticked.' }),
    })
    .refine((page) => !page.illustration || page.illustrationAlt !== undefined, altMissing('illustrationAlt'));
};

// Astro's own Markdown renderer turns each section's text into HTML as the page is
// loaded. (Blog posts don't need this: Astro already does it for a file's main text.)
const pageFiles = glob({ pattern: '*.{yml,yaml}', base: './src/content/pages', generateId: ({ entry }) => toId(entry) });
const pageLoader: Loader = {
  ...pageFiles,
  load: (context) =>
    pageFiles.load({
      ...context,
      parseData: async (props) => {
        const data = (await context.parseData(props)) as typeof props.data & { sections: { _block: string; text: string }[] };
        for (const section of data.sections) {
          if (!['TextBlock', 'SplitTextImage'].includes(section._block)) continue;
          section.text = (await context.renderMarkdown(section.text)).html;
          if (/<(h[1-6]|img)\b/.test(section.text)) {
            throw new Error(
              `src/content/pages/${props.id}.yml: a section's text has a heading or a picture inside it. ` +
                `Use the section's own heading and picture boxes instead, or split it into two sections.`,
            );
          }
        }
        return data;
      },
    }),
};

const pages = defineCollection({ loader: pageLoader, schema: pageSchema });

// ---------- Menu ----------
// src/content/settings/navigation.yml: the links in the header and footer menus.
const settings = defineCollection({
  loader: glob({ pattern: 'navigation.yml', base: './src/content/settings' }),
  schema: z.object({
    links: z
      .array(
        z.object({
          label: requiredText('Every menu link needs a label.').max(20, { error: 'Keep each menu label to 20 characters or fewer.' }),
          page: z.preprocess(toEntryId, requiredText('Every menu link needs a page.')),
        }),
        { error: 'The menu needs a list of links.' },
      )
      .max(7, { error: 'The menu can have seven links at most.' }),
  }),
});

export const collections = { categories, listings, blog, pages, settings };

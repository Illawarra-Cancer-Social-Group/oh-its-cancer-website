/*
  Content rules: what a category and a listing must contain.

  The build checks every file against these rules. If something is
  wrong (a missing field, a bad web address, a category that doesn't
  exist), the build stops with a plain-English message and Cloudflare keeps
  the last working version live.

  The same rules are in .pages.yml, so Pages CMS guides Erin while she
  types. Keep the two files in sync (AGENTS.md, section 7).

  Region options are fixed. Ask Abby before changing them.
*/
import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// ---------- Fixed options ----------
export const SECTIONS = ['products', 'people', 'connect'] as const;
export const REGIONS = ['Illawarra', 'NSW', 'national', 'online'] as const;

// How each region reads on the site (listing cards and the region filter)
export const REGION_LABELS: Record<(typeof REGIONS)[number], string> = {
  Illawarra: 'Illawarra',
  NSW: 'NSW',
  national: 'Australia-wide',
  online: 'Online',
};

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
 * Pages CMS may save a category link as a file name ("wigs.yml") or a
 * full path ("src/content/categories/wigs.yml"). The build needs just "wigs".
 */
const toCategoryId = (value: unknown) => (typeof value === 'string' ? toId(value) : value);

/**
 * Pages CMS saves uploaded logos and pictures as "/src/assets/logos/name.png".
 * Astro needs the path relative to the listing file, so this turns it into
 * "../../assets/logos/name.png" (listings live in src/content/listings/).
 */
const toLogoPath = (value: unknown) =>
  typeof value === 'string' && value.startsWith('/src/assets/')
    ? '../../' + value.slice('/src/'.length)
    : value;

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
  schema: ({ image }) =>
    z
      .object({
        name: z
          .string({ error: 'Every listing needs a name.' })
          .trim()
          .min(1, { error: 'Every listing needs a name.' }),

        summary: z
          .string({ error: 'Every listing needs a summary.' })
          .trim()
          .min(1, { error: 'Every listing needs a summary.' })
          .refine((text) => wordCount(text) <= 40, {
            error: 'Keep the summary to 40 words or fewer.',
          }),

        url: z
          .string({ error: 'Every listing needs a web address.' })
          .trim()
          .startsWith('https://', { error: 'The web address must start with https://' })
          .refine((value) => URL.canParse(value), {
            error: 'The web address isn’t valid. Check it for typos or spaces.',
          }),

        category: z.preprocess(
          toCategoryId,
          z
            .string({ error: 'Every listing needs a category.' })
            .refine((id) => categoryIds.has(id), {
              error: 'This category doesn’t exist. Pick one from the list, or add the category first.',
            })
            .pipe(reference('categories')),
        ),

        region: z.enum(REGIONS, {
          error: `Region must be one of: ${REGIONS.join(', ')}.`,
        }),

        // Ticked = free, shown as "Free" on the site. Unticked or left out
        // = not marked as free (paid, or we don't know).
        free: z.boolean({ error: 'Free must be ticked or unticked.' }).default(false),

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

        logo: z.preprocess(emptyToUndefined, z.preprocess(toLogoPath, image()).optional()),

        logoAlt: z.preprocess(emptyToUndefined, z.string().trim().optional()),

        published: z.boolean({ error: 'Published must be ticked or unticked.' }),

        lastChecked: z.coerce.date({
          error: 'Add the date the details were last checked.',
        }),
      })
      // A logo needs a text description for people who can't see it
      .refine((listing) => !listing.logo || !!listing.logoAlt, {
        error: 'This listing has a logo, so it needs logo alt text (usually the organisation’s name).',
        path: ['logoAlt'],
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
        excerpt: z
          .string({ error: 'Every post needs a short excerpt for the blog page.' })
          .trim()
          .min(1, { error: 'Every post needs a short excerpt for the blog page.' })
          .refine((text) => wordCount(text) <= 40, { error: 'Keep the excerpt to 40 words or fewer.' }),
        image: z.preprocess(emptyToUndefined, z.preprocess(toLogoPath, image()).optional()),
        imageAlt: z.preprocess(emptyToUndefined, z.string().trim().optional()),
        published: z.boolean({ error: 'Published must be ticked or unticked.' }),
      })
      // A picture needs a description for people who can't see it
      .refine((post) => !post.image || !!post.imageAlt, {
        error: 'This post has a picture, so it needs picture alt text.',
        path: ['imageAlt'],
      }),
});

// ---------- Page text ----------
// Longer passages of page text Erin can edit in Pages CMS,
// e.g. src/content/pages/about.md (the About us story).
const pages = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/pages' }),
  schema: z.object({ title: z.string().trim().min(1) }),
});

export const collections = { categories, listings, blog, pages };

# Content

Everything Erin edits in Pages CMS lives here, one file per item.

- `categories/`: one file per category. Each belongs to the Products or People page.
- `listings/`: one file per directory listing.
- `blog/`: one file per blog post.
- `pages/`: one file per page, including the home page (`index.yml`) and the blog page (`blog.yml`).
- `settings/navigation.yml`: the menu.

The rules each file must follow are in `src/content.config.ts` (checked by the build) and `.pages.yml` (shown in the CMS). Keep the two in sync. Rules that compare files with each other are in `src/site-pages.ts`.

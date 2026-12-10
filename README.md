# Oh It's Cancer

**"Oh Shit! It's Cancer. Now What?"**: a friendly directory of services, products, people and connection points for people living through and after cancer. Run by the Illawarra Cancer Social Group.

## For Erin

- **Changing content** (pages, menu, listings, blog posts, images): use Pages CMS. You don't need to touch the code.
  - **Sign in to Pages CMS with your email address, not the GitHub button.** The site's safety rules only let Pages CMS save changes when you sign in by email. If you sign in with GitHub, saving fails with an error about pull requests.
  - After any change to the Pages CMS form itself (a field added or removed), wait a few minutes, then close and reopen Pages CMS before editing. Until then it can still show the old form.
- **Changing code** (new sections, features, design): use an AI tool on a branch, check the preview link on your phone, then merge the pull request.
- **Something broke?** In Cloudflare, open your site, go to Deployments, pick the last version that worked and choose "Rollback".

The rules for how this site is built are in [AGENTS.md](AGENTS.md). Every AI tool reads that file first.

## For developers

You need Node.js 26.13.1 (see `.nvmrc`).

```bash
npm ci          # install exact versions from the lockfile
npm run dev     # local preview at http://localhost:4321
npm run check   # types, build, then accessibility and smoke tests
```

`npm run check` must pass before any pull request is merged.

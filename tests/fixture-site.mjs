/*
  Builds and serves a second copy of the site for the tests, with pretend
  content added: one blog post, and one listing with no summary. The real
  site may have no posts (and one day, no listings without a summary), so
  this is how the tests can still check both.

  Playwright starts this by itself (see playwright.config.ts). The pretend
  files are written, built and removed again straight away. They're also in
  .gitignore, so they can never be committed or published by mistake.
*/
import { execFileSync, spawn } from 'node:child_process';
import { readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const PORT = process.argv[2];
const OUT = 'node_modules/.cache/oic-fixture-site';

// Any category on the Products page will do
const CATEGORIES = 'src/content/categories';
const category = readdirSync(CATEGORIES)
  .find((file) => /^section:\s*products/m.test(readFileSync(`${CATEGORIES}/${file}`, 'utf8')))
  .replace(/\.ya?ml$/, '');

const files = {
  'src/content/blog/zz-test-post.md':
    '---\ntitle: "Test article title"\ndate: 2026-01-01\nsummary: "Short pretend summary used only while testing"\npublished: true\n---\n\nPretend words.\n',
  'src/content/listings/zz-test-no-summary.yml':
    `name: "ZZ Test Listing"\nurl: "https://example.com/"\ncategory: ${category}\npublished: true\nlastChecked: 2026-01-01\n`,
};

try {
  for (const [file, text] of Object.entries(files)) writeFileSync(file, text);
  execFileSync('npx', ['astro', 'build', '--outDir', OUT], { stdio: ['ignore', 'ignore', 'inherit'] });
} finally {
  for (const file of Object.keys(files)) rmSync(file, { force: true });
}

spawn('npx', ['astro', 'preview', '--port', PORT, '--ignore-lock', '--outDir', OUT], { stdio: 'inherit' });

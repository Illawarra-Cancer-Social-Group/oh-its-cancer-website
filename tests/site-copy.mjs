/*
  Makes a throwaway copy of the site in the computer's temporary folder, so
  tests can add, change and break content without touching the real files.
  Each copy has its own build cache, so several can build at the same time.
*/
import { spawnSync } from 'node:child_process';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';

/** Copies the site and returns the copy's folder. `files` is { 'path/in/the/site': 'what to write there' }. */
export function copySite(files = {}) {
  const dir = mkdtempSync(join(realpathSync(tmpdir()), 'oic-test-'));
  for (const item of ['src', 'public', 'package.json', 'tsconfig.json']) {
    // Other tests add zz-test files to the real content for a moment: leave those out
    cpSync(item, join(dir, item), { recursive: true, filter: (file) => !basename(file).startsWith('zz-test') });
  }
  symlinkSync(resolve('node_modules'), join(dir, 'node_modules'));
  writeFileSync(
    join(dir, 'astro.config.mjs'),
    readFileSync('astro.config.mjs', 'utf8').replace('defineConfig({', "defineConfig({ cacheDir: './.cache',"),
  );
  for (const [file, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, file)), { recursive: true });
    writeFileSync(join(dir, file), text);
  }
  return dir;
}

/** Builds a copy. Returns whether it worked and everything the build printed. */
export function buildSite(dir) {
  const { status, stdout, stderr } = spawnSync('npx', ['astro', 'build'], { cwd: dir, encoding: 'utf8' });
  return { ok: status === 0, output: `${stdout}${stderr}` };
}

/** The text of a page file, e.g. for src/content/pages/zz-test.yml. `sections` is YAML. */
export const pageFile = ({ title, slug, colour = 'mint', panel = 'warm-white', published = true, extra = '', sections = 'sections: []' }) =>
  `title: ${title}\nslug: ${slug}\ndescription: A pretend page used only while testing.\ncolour: ${colour}\npanel: ${panel}\npublished: ${published}\n${extra}\n${sections}\n`;

/** The text of the menu file. `links` is a list of [label, page]. */
export const menuFile = (links) =>
  `links:\n${links.map(([label, page]) => `  - label: ${label}\n    page: src/content/pages/${page}.yml`).join('\n')}\n`;

/** A Home page with cards for the pages named. */
export const homeFile = (cards) =>
  pageFile({
    title: 'Home',
    slug: 'index',
    sections: `sections:\n  - _block: SectionCards\n    cards:\n${cards.map((card) => `      - src/content/pages/${card}.yml`).join('\n')}`,
  });

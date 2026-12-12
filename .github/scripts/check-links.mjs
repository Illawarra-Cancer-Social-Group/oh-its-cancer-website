// Monthly broken link checker for the directory listings.
//
// What it does, in plain English:
// 1. Reads every published listing in src/content/listings/ and collects its web address.
// 2. Visits each address, the way a browser would.
// 3. If any are broken, opens ONE GitHub issue (or updates the one already open) and
//    assigns it to the people in LINK_CHECK_ASSIGNEES, so GitHub emails them.
// 4. If nothing is broken and an issue is still open, it closes it with a "all fixed" note.
//    If nothing is broken and no issue is open, it stays quiet.
//
// How it avoids false alarms:
// - Many sites block robots (codes 401, 403, 429, 999). Those are NOT reported: the page
//   is almost always fine for people.
// - "Definitely broken" (page not found, page gone, website address no longer exists)
//   is reported straight away.
// - "Might be broken" (site down, timed out, server error) is checked again 15 minutes
//   later, and only reported if it still fails.
//
// No packages needed: it runs on plain Node.js (version in .nvmrc).
// Run it yourself without touching GitHub: node .github/scripts/check-links.mjs --dry-run

import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';

const LISTINGS_DIR = 'src/content/listings';
const ISSUE_LABEL = 'broken-links';
const ISSUE_TITLE = 'Broken links on the website';
const TIMEOUT_MS = 20_000;
const CONCURRENT = 6;
const RECHECK_AFTER_MS = 15 * 60_000;
const DRY_RUN = process.argv.includes('--dry-run');

// A normal browser identity. Some sites refuse requests that don't look like a browser.
const HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36',
  Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'Accept-Language': 'en-AU,en;q=0.9',
};

// ---------- 1. Read the listings ----------

// Reads one simple YAML value: "double quoted", 'single quoted' or plain.
function yamlValue(raw) {
  const value = raw.trim();
  if (value.startsWith('"')) {
    try {
      return JSON.parse(value);
    } catch {
      return value.slice(1, -1);
    }
  }
  if (value.startsWith("'")) return value.slice(1, -1).replaceAll("''", "'");
  return value.replace(/\s+#.*$/, '');
}

// Listing files are flat "key: value" lines, so a full YAML library isn't needed.
function readFields(text) {
  const fields = {};
  for (const line of text.split(/\r?\n/)) {
    const match = line.match(/^([A-Za-z]+):\s*(.*)$/);
    if (match) fields[match[1]] = yamlValue(match[2]);
  }
  return fields;
}

async function readListings() {
  const files = (await readdir(LISTINGS_DIR)).filter((f) => /\.ya?ml$/.test(f)).sort();
  const listings = [];
  for (const file of files) {
    const fields = readFields(await readFile(path.join(LISTINGS_DIR, file), 'utf8'));
    if (fields.published === 'false' || !fields.url) continue;
    listings.push({ name: fields.name || file, url: fields.url, file });
  }
  return listings;
}

// ---------- 2. Check each address ----------

async function request(url, method) {
  const response = await fetch(url, {
    method,
    headers: HEADERS,
    redirect: 'follow',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  // Don't download the whole page.
  await response.body?.cancel().catch(() => {});
  return response.status;
}

// Returns { result: 'ok' | 'broken' | 'maybe', reason }
async function checkUrl(url) {
  let lastProblem;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      // Some servers don't answer HEAD properly, so fall back to GET.
      let status = await request(url, 'HEAD').catch(() => 0);
      if (status === 0 || status === 405 || status === 404 || status >= 500) {
        status = await request(url, 'GET');
      }
      if (status < 400) return { result: 'ok' };
      if ([401, 403, 429, 999].includes(status)) return { result: 'ok', note: `blocked robots (${status})` };
      if (status === 404 || status === 410) {
        return { result: 'broken', reason: 'The page can’t be found. It may have moved or been removed.' };
      }
      lastProblem = { result: 'maybe', reason: `The website had a problem (error ${status}).` };
    } catch (error) {
      const code = error?.cause?.code || error?.name || '';
      if (code === 'ENOTFOUND') {
        return { result: 'broken', reason: 'The website address no longer exists. The business may have closed or changed its address.' };
      }
      if (/CERT|SSL|TLS/i.test(code)) {
        lastProblem = { result: 'maybe', reason: 'The website’s security certificate has a problem, so browsers will show a warning.' };
      } else if (code === 'TimeoutError') {
        lastProblem = { result: 'maybe', reason: 'The website took too long to answer.' };
      } else {
        lastProblem = { result: 'maybe', reason: 'The website couldn’t be reached.' };
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 5_000));
  }
  return lastProblem;
}

async function checkAll(listings) {
  const results = [];
  let next = 0;
  async function worker() {
    while (next < listings.length) {
      const listing = listings[next++];
      results.push({ ...listing, ...(await checkUrl(listing.url)) });
    }
  }
  await Promise.all(Array.from({ length: CONCURRENT }, worker));
  return results.sort((a, b) => a.name.localeCompare(b.name));
}

// ---------- 3. Report on GitHub ----------

const { GITHUB_TOKEN, GITHUB_REPOSITORY, LINK_CHECK_ASSIGNEES = '' } = process.env;
const API = `${process.env.GITHUB_API_URL || 'https://api.github.com'}/repos/${GITHUB_REPOSITORY}`;

async function github(pathname, options = {}) {
  const response = await fetch(`${API}${pathname}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${GITHUB_TOKEN}`,
      Accept: 'application/vnd.github+json',
      'Content-Type': 'application/json',
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  if (!response.ok) throw new Error(`GitHub said ${response.status}: ${await response.text()}`);
  return response.status === 204 ? null : response.json();
}

function table(rows) {
  return [
    '| Listing | Web address | What’s wrong |',
    '|---|---|---|',
    ...rows.map((l) => `| **${l.name.replaceAll('|', '/')}** | ${l.url} | ${l.reason} |`),
  ];
}

function writeIssueBody(broken, maybe) {
  const today = new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Australia/Sydney' });
  const lines = [
    `The monthly link check on ${today} found ${broken.length + maybe.length} listing${broken.length + maybe.length === 1 ? '' : 's'} to look at.`,
    '',
    ...(broken.length ? ['### Broken', '', ...table(broken), ''] : []),
    ...(maybe.length
      ? ['### Couldn’t reach (check these yourself)', '', 'These failed twice, 15 minutes apart. They may just be down for a while.', '', ...table(maybe), '']
      : []),
    '### How to fix a listing',
    '',
    '1. Open the address yourself first. If it works for you, leave it: the website may just have been down for a bit.',
    '2. If it’s broken, search for the business to find its new web address.',
    '3. Log in to Pages CMS at https://app.pagescms.org and open **Listings**.',
    '4. Pick the listing by name. Paste the new address into **Web address**, set **Details last checked** to today, then press **Save**.',
    '5. If the business has closed, untick **Published** instead and press **Save**. That hides the listing without deleting it.',
    '',
    'You don’t need to do anything to this issue. Next month’s check closes it by itself once everything works.',
  ];
  return lines.join('\n');
}

async function main() {
  const listings = await readListings();
  console.log(`Checking ${listings.length} web addresses…`);
  const results = await checkAll(listings);

  for (const r of results) {
    if (r.result !== 'ok' || r.note) console.log(`${r.result.padEnd(6)} ${r.name} ${r.url} ${r.reason || r.note}`);
  }

  // Check the "might be broken" ones again later, in case a site was only down briefly.
  let maybe = results.filter((r) => r.result === 'maybe');
  if (maybe.length && !DRY_RUN) {
    console.log(`\n${maybe.length} had problems. Checking them again in 15 minutes…`);
    await new Promise((resolve) => setTimeout(resolve, RECHECK_AFTER_MS));
    const again = await checkAll(maybe);
    for (const r of again) console.log(`again  ${r.result.padEnd(6)} ${r.name} ${r.reason || ''}`);
    results.splice(0, results.length, ...results.filter((r) => r.result !== 'maybe'), ...again);
    maybe = again.filter((r) => r.result === 'maybe');
  }
  const broken = results.filter((r) => r.result === 'broken').sort((a, b) => a.name.localeCompare(b.name));
  const total = broken.length + maybe.length;

  if (DRY_RUN) {
    console.log(`\nDry run: ${broken.length} broken, ${maybe.length} might be broken. Nothing sent to GitHub.`);
    return;
  }

  const open = await github(`/issues?state=open&labels=${ISSUE_LABEL}&per_page=10`);
  const existing = open.find((issue) => !issue.pull_request);
  const assignees = LINK_CHECK_ASSIGNEES.split(',').map((a) => a.trim()).filter(Boolean);

  if (total === 0) {
    if (existing) {
      await github(`/issues/${existing.number}/comments`, { method: 'POST', body: { body: 'All the web addresses work now. Closing this. Thanks!' } });
      await github(`/issues/${existing.number}`, { method: 'PATCH', body: { state: 'closed', state_reason: 'completed' } });
      console.log(`Everything works. Closed issue #${existing.number}.`);
    } else {
      console.log('Everything works. Nothing to report.');
    }
    return;
  }

  const body = writeIssueBody(broken, maybe);
  if (existing) {
    // Also keeps the assignees up to date, e.g. after handover.
    await github(`/issues/${existing.number}`, { method: 'PATCH', body: { body, ...(assignees.length ? { assignees } : {}) } });
    // A comment sends the assignees an email. Editing the issue doesn't.
    await github(`/issues/${existing.number}/comments`, {
      method: 'POST',
      body: { body: `This month’s check found ${total} listing${total === 1 ? '' : 's'} to look at. The list at the top is up to date.` },
    });
    console.log(`Updated issue #${existing.number}.`);
  } else {
    // Make the label the first time. If it's already there, GitHub says so and we carry on.
    await github('/labels', { method: 'POST', body: { name: ISSUE_LABEL, color: 'cc2d30', description: 'Found by the monthly link check' } }).catch(() => {});
    const issue = await github('/issues', {
      method: 'POST',
      body: { title: ISSUE_TITLE, body, labels: [ISSUE_LABEL], assignees },
    });
    console.log(`Opened issue #${issue.number}.`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});

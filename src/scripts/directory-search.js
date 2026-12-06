/*
  Search box for the directory pages (Products, People) and the blog.
  It is the site's only JavaScript (AGENTS.md, section 7).

  What it does, in plain English:
  - Waits until the visitor stops typing (about 0.3 seconds), then hides
    every item that doesn't contain all the words typed.
  - Hides a category heading when none of its items are left.
  - Says how many were found, in a polite live region for screen readers.
  - Shows a "no results" message with a "Clear search" button.

  Privacy: it runs only in the visitor's browser. What people type is never
  sent, saved or added to the page address.

  Without JavaScript the search box stays hidden and the full list shows.

  It reads the items already on the page, so adding a listing or post in
  the CMS needs no change here. The markup it looks for (all set up in
  DirectorySearch.astro, DirectoryList.astro and the blog page):
    [data-search]        wraps the box and the list
    [data-search-box]    the search box (hidden until this script runs)
    [data-search-item]   one listing or post; its data-text holds the words
    [data-search-group]  a category (optional): hidden when it has no items left
    [data-search-count]  the live region
    [data-search-none]   the "no results" message
    [data-search-clear]  the "Clear search" button
*/

const PAUSE_MS = 300;

function setUpSearch(root) {
  const box = root.querySelector('[data-search-box]');
  const input = box.querySelector('input');
  const count = box.querySelector('[data-search-count]');
  const none = root.querySelector('[data-search-none]');
  const clear = root.querySelector('[data-search-clear]');
  const items = [...root.querySelectorAll('[data-search-item]')];
  const groups = [...root.querySelectorAll('[data-search-group]')];
  const { noun, plural } = box.dataset;

  function search() {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    let shown = 0;
    for (const item of items) {
      item.hidden = !words.every((word) => item.dataset.text.includes(word));
      if (!item.hidden) shown++;
    }
    for (const group of groups) {
      group.hidden = !group.querySelector('[data-search-item]:not([hidden])');
    }
    none.hidden = shown > 0;
    // Empty box = nothing to announce
    count.textContent = words.length ? `${shown} ${shown === 1 ? noun : plural} found` : '';
  }

  let timer;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(search, PAUSE_MS);
  });

  // Enter does nothing (there is no form to submit)
  input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') event.preventDefault();
  });

  clear.addEventListener('click', () => {
    clearTimeout(timer);
    input.value = '';
    search();
    input.focus();
  });

  box.hidden = false;
  search(); // in case the browser refilled the box when coming back to the page
}

document.querySelectorAll('[data-search]').forEach(setUpSearch);

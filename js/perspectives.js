// The glossary, including its language labels and links, lives in the HTML.
import { fold } from './search-text.js';

const glossary = document.getElementById('glossary');
const query = glossary.querySelector('#glossary-query');
const language = glossary.querySelector('#glossary-language');
const clear = glossary.querySelector('#glossary-clear');
const count = glossary.querySelector('#glossary-count');

const entries = [...glossary.querySelectorAll('dl > div')].map(row => ({
  row,
  words: fold(row.textContent),
  languages: row.dataset.language.split(' '),
}));
const groups = [...glossary.querySelectorAll('.pv-group')];
const languages = new Set(entries.flatMap(entry => entry.languages));
for (const name of [...languages].sort()) language.add(new Option(name, name));

function filter() {
  const words = fold(query.value).split(' ');
  let visible = 0;
  for (const entry of entries) {
    entry.row.hidden = (language.value && !entry.languages.includes(language.value))
      || !words.every(word => entry.words.includes(word));
    if (!entry.row.hidden) visible++;
  }
  for (const group of groups) group.hidden = !group.querySelector('dl > div:not([hidden])');
  count.textContent = visible
    ? `${visible} of ${entries.length} entries`
    : 'No matches. Try a shorter word or clear the filters.';
  clear.disabled = !query.value && !language.value;
}

function reset() {
  query.value = '';
  language.value = '';
  filter();
}

// Reveal cross-references before native fragment navigation, including a second
// visit to the current hash. History traversal can also restore a hidden term.
function reveal(hash) {
  const target = document.getElementById(hash.slice(1));
  if (!target || !glossary.contains(target) || !target.closest('[hidden]')) return;
  reset();
  return target;
}

glossary.closest('main').addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (link && !event.defaultPrevented && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    reveal(link.hash);
  }
});
window.addEventListener('hashchange', () => {
  const target = reveal(location.hash);
  if (target) {
    target.focus({ preventScroll: true });
    target.scrollIntoView();
  }
});
query.addEventListener('input', filter);
language.addEventListener('change', filter);
clear.addEventListener('click', () => {
  reset();
  query.focus();
});
glossary.querySelector('.pv-filters').hidden = false;
filter();
reveal(location.hash)?.scrollIntoView();

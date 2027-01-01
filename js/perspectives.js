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

// Show a glossary term in the notes column beside its paragraph on desktop, or inline immediately below it on smaller screens,
// preserving all language and direction attributes from the glossary entry.
function showTermNote(link) {
  const id = link.hash.slice(1);
  const dt = document.getElementById(id);
  const row = dt && glossary.contains(dt) ? dt.closest('dl > div') : null;
  const p = link.closest('p');
  const essay = link.closest('.pv-essay');
  if (!row || !p || !essay) return false;

  const existing = p.nextElementSibling?.classList.contains('pv-term-note') ? p.nextElementSibling : null;
  const same = existing && existing.dataset.term === id;
  for (const old of essay.querySelectorAll('.pv-term-note')) old.remove();
  if (same) return true;

  const note = document.createElement('aside');
  note.className = 'pv-term-note';
  note.setAttribute('role', 'note');
  note.dataset.term = id;

  const head = document.createElement('p');
  head.className = 'pv-term-head';
  if (dt.hasAttribute('lang')) head.setAttribute('lang', dt.getAttribute('lang'));
  if (dt.hasAttribute('dir')) head.setAttribute('dir', dt.getAttribute('dir'));
  const dtLink = dt.querySelector('a');
  for (const child of (dtLink || dt).childNodes) head.append(child.cloneNode(true));
  note.append(head);

  const dds = [...row.querySelectorAll(':scope > dd')];
  dds.forEach((dd, i) => {
    const out = document.createElement('p');
    out.className = i === 0 ? 'pv-term-lang' : 'pv-term-def';
    if (dd.hasAttribute('lang')) out.setAttribute('lang', dd.getAttribute('lang'));
    if (dd.hasAttribute('dir')) out.setAttribute('dir', dd.getAttribute('dir'));
    for (const child of dd.childNodes) out.append(child.cloneNode(true));
    note.append(out);
  });

  const actions = document.createElement('p');
  actions.className = 'pv-term-actions';
  const jump = document.createElement('a');
  jump.href = '#' + id;
  jump.dataset.glossaryJump = '';
  jump.textContent = 'See in glossary';
  const close = document.createElement('button');
  close.type = 'button';
  close.textContent = 'Close';
  close.addEventListener('click', () => {
    note.remove();
    link.focus({ preventScroll: true });
  });
  actions.append(jump, close);
  note.append(actions);

  p.after(note);
  return true;
}

glossary.closest('main').addEventListener('click', event => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (link.hash.startsWith('#term-') && link.closest('.pv-essay') && !link.hasAttribute('data-glossary-jump')) {
    if (showTermNote(link)) {
      event.preventDefault();
      return;
    }
  }
  reveal(link.hash);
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

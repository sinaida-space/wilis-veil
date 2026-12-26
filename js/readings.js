// The guide and full exports are ordinary static links. Load export data only on demand.
import { fold } from './search-text.js';

function setupReadings() {
  const search = document.querySelector('.reading-filter');
  const input = document.getElementById('reading-query');
  const count = document.getElementById('reading-count');
  const clear = document.getElementById('clear-query');
  const language = document.getElementById('reading-language');
  const author = document.getElementById('reading-author');
  const kind = document.getElementById('reading-kind');
  const subset = document.querySelector('.reading-subset');
  const types = {
    'article-newspaper': 'Newspapers', 'article-magazine': 'Magazines', report: 'Research reports',
    'article-journal': 'Journal articles', book: 'Books and scores', chapter: 'Chapters',
    'entry-encyclopedia': 'Encyclopedia entries', manuscript: 'Preprints', 'paper-conference': 'Conference papers',
    thesis: 'Theses', webpage: 'Web publications',
  };

  const topics = [...document.querySelectorAll('.reading-topics a')].map((link) => {
    const heading = document.getElementById(link.hash.slice(1));
    const intro = heading.nextElementSibling;
    const list = intro.nextElementSibling;
    const rows = [...list.children].map((item) => {
      const { language: lang, kind, by } = item.dataset;
      const publisher = item.querySelector('a');
      const words = fold([heading.textContent, item.textContent, item.id.slice('reading-'.length), by, lang, publisher.href].join(' '));
      const title = publisher.textContent.replace('↗', '').trim();
      const link = document.createElement('a');
      link.href = '#' + item.id;
      link.className = 'reading-ref';
      link.textContent = lang + ' · Permalink';
      link.setAttribute('aria-label', link.textContent + ' to ' + title);
      const topicsLink = document.createElement('a');
      topicsLink.href = '#reading-by-topic';
      topicsLink.className = 'reading-topics-link';
      topicsLink.textContent = '↑ Topics';
      item.append(' ', link, ' ', topicsLink);
      return { item, title, words, lang, kind, people: by.split('|') };
    });
    const number = document.createElement('small');
    link.append(number);
    const back = document.createElement('a');
    back.className = 'return-topics';
    back.href = '#reading-by-topic';
    back.textContent = '↑ Back to topics';
    list.after(back);
    return { rows, number, parts: [link.parentElement, heading, intro, list, back] };
  });
  const all = topics.flatMap(topic => topic.rows);
  function options(select, values, label = value => value) {
    const counts = new Map();
    for (const v of values) counts.set(v, (counts.get(v) || 0) + 1);
    const sorted = [...counts.keys()].sort((a, b) => label(a).localeCompare(label(b), 'en'));
    for (const value of sorted) select.add(new Option(label(value) + ' (' + counts.get(value) + ')', value));
  }
  options(language, all.map(row => row.lang));
  options(author, all.flatMap(row => row.people));
  options(kind, all.map(row => row.kind), value => types[value]);

  function filter() {
    const terms = fold(input.value).split(' ');
    let matches = 0;
    for (const { rows, number, parts } of topics) {
      let n = 0;
      for (const row of rows) {
        row.item.hidden = (!!language.value && row.lang !== language.value)
          || (!!kind.value && row.kind !== kind.value)
          || (!!author.value && !row.people.includes(author.value))
          || !terms.every(word => row.words.includes(word));
        if (!row.item.hidden) n++;
      }
      number.textContent = n;
      for (const part of parts) part.hidden = !n;
      matches += n;
    }
    count.textContent = matches ? matches + ' of ' + all.length + ' readings' : 'No matches. Try fewer filters or a shorter phrase.';
    clear.hidden = !input.value && !language.value && !author.value && !kind.value;
    subset.hidden = !matches || matches === all.length;
  }
  function reset() {
    input.value = language.value = author.value = kind.value = '';
    filter();
  }
  for (const select of [language, author, kind]) select.addEventListener('change', filter);
  input.addEventListener('input', filter);
  clear.addEventListener('click', () => { reset(); input.focus(); });

  // Slice the prebuilt downloads on record boundaries, so a subset and the full
  // bibliography always agree. Neither a server API nor a citation library is needed.
  async function selectedFile(url, format, ids) {
    const response = await fetch(url);
    if (!response.ok) throw new Error('Missing bibliography');
    if (format === 'json') {
      const entries = (await response.json()).filter(entry => ids.has(entry.id));
      if (entries.length !== ids.size) throw new Error('Incomplete bibliography');
      return JSON.stringify(entries, null, 2) + '\n';
    }
    const pattern = format === 'ris' ? /^ID  - ([\w-]+)$/m : /^@\w+\{([\w-]+),/;
    const entries = (await response.text()).trim().split(/\r?\n\r?\n/).filter(entry => ids.has(pattern.exec(entry)?.[1]));
    if (entries.length !== ids.size) throw new Error('Incomplete bibliography');
    return entries.join('\n\n') + '\n';
  }
  function addDownloads(container, selection) {
    const status = document.createElement('span');
    status.setAttribute('role', 'status');
    for (const source of document.querySelectorAll('#reading-exports a[download]')) {
      const format = source.href.split('.').at(-1);
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.format = format;
      button.textContent = source.textContent;
      button.addEventListener('click', async () => {
        button.disabled = true;
        status.textContent = '';
        const ids = new Set(selection());
        try {
          const content = await selectedFile(source.href, format, ids);
          const link = document.createElement('a');
          link.download = (ids.size === 1 ? [...ids][0] : 'giselle-selection') + '.' + format;
          link.href = URL.createObjectURL(new Blob([content], { type: 'application/octet-stream' }));
          link.click();
          setTimeout(() => URL.revokeObjectURL(link.href), 30000);
        } catch {
          status.textContent = 'Download unavailable. Try the full reading list above the topics.';
        } finally {
          button.disabled = false;
        }
      });
      container.append(button);
    }
    container.append(status);
  }
  addDownloads(subset, () => all.filter(row => !row.item.hidden).map(row => row.item.id));

  // Attach one set of controls to the work selected by its permanent link.
  const tools = document.createElement('div');
  tools.className = 'reading-tools';
  tools.setAttribute('role', 'group');
  tools.setAttribute('aria-label', 'Citation and related works');
  const cite = document.createElement('button');
  cite.type = 'button';
  cite.className = 'reading-copy';
  cite.setAttribute('aria-live', 'polite');
  const manual = document.createElement('textarea');
  manual.className = 'reading-manual';
  manual.setAttribute('aria-label', 'Select and copy this citation');
  manual.readOnly = true;
  manual.rows = 5;
  tools.append(cite);
  addDownloads(tools, () => [tools.parentElement.id]);
  const related = document.createElement('div');
  related.className = 'reading-more';
  tools.append(related);
  function showCitation() {
    tools.remove();
    manual.remove();
    const target = document.getElementById(location.hash.slice(1));
    // History and related works can point to a topic or paper hidden by a filter.
    if (target?.hidden && target.id.startsWith('reading-')) {
      reset();
      target.scrollIntoView();
    }
    const current = all.find(row => row.item === target);
    if (!current) return;
    cite.textContent = 'Copy citation';
    tools.querySelector('[role=status]').textContent = '';
    related.replaceChildren();
    for (const row of all) {
      if (row === current || !row.people.some(name => current.people.includes(name))) continue;
      if (!related.childElementCount) related.append('More by the same author or editor');
      const link = document.createElement('a');
      link.href = '#' + row.item.id;
      link.textContent = row.title;
      link.dir = 'auto';
      link.lang = row.item.querySelector('a').lang;
      related.append(link);
    }
    related.hidden = !related.childElementCount;
    target.append(tools);
  }
  cite.addEventListener('click', async () => {
    const row = tools.parentElement;
    const source = row.cloneNode(true);
    source.querySelectorAll('.lic, .reading-ref, .reading-topics-link, .reading-tools').forEach(el => el.remove());
    const citation = source.textContent.replace(/\s*↗/g, '').replace(/\s+/g, ' ').trim() + ' ' + source.querySelector('a').href;
    try {
      await navigator.clipboard.writeText(citation);
      if (row === tools.parentElement) cite.textContent = 'Citation copied';
    } catch {
      if (row !== tools.parentElement) return;
      manual.value = citation;
      tools.append(manual);
      manual.focus();
      manual.select();
    }
  });
  addEventListener('hashchange', showCitation);
  search.hidden = false;
  filter();
  showCitation();
}
setupReadings();

// The articles carry the evidence and name every incoming connection.
// The five views only set the running order and horizontal positions.
export const branches = {
  stages: [
    ['paris-1841', 52], ['london-1842', 12], ['titus-1842', 86],
    ['elssler-1843', 12], ['perrot-1850', 40], ['petipa-1884', 72], ['sergeev-1903', 42],
  ],
  coaches: [
    ['sokolova', 55], ['karsavina-1910', 36], ['fonteyn-1948', 12],
    ['stockholm-1953', 87], ['skeaping-1971', 53],
  ],
  cuba: [
    ['sergeev-1903', 58], ['vic-wells-1934', 28], ['dolin-1940', 58],
    ['alonso-1943', 77], ['havana-1945', 50], ['film-1963', 14], ['alonso-1972', 83],
  ],
  scores: [
    ['titus-1842', 23], ['score-1842', 11], ['justamant', 47],
    ['sergeev-1903', 88], ['seattle-2011', 24], ['moscow-2019', 76],
  ],
  remakes: [
    ['paris-1841', 39], ['skeaping-1971', 87], ['ek-1982', 46],
    ['harlem-1984', 12], ['khan-2016', 68],
  ],
};

const root = typeof document !== 'undefined' && document.querySelector('.ed-lineage');
if (root) mount(root);

function mount(page) {
  const tools = page.querySelector('.ln-tools');
  const controls = [...tools.querySelectorAll('[data-branch]')];
  const track = page.querySelector('.ln-track');
  const notes = page.querySelector('.ln-notes');
  const cards = new Map([...notes.querySelectorAll('article')].map(card => [card.id, card]));
  const compact = matchMedia('(max-width: 959px)');
  const svgNS = 'http://www.w3.org/2000/svg';
  const lines = document.createElementNS(svgNS, 'svg');
  lines.setAttribute('aria-hidden', 'true');
  const related = notes.querySelector('.ln-related');
  const status = document.createElement('span');
  status.className = 'ln-status';
  status.setAttribute('role', 'status');
  tools.append(status);

  const edges = [];
  for (const [to, card] of cards) {
    if (!card.dataset.from) continue;
    for (const link of card.dataset.from.split(' ')) {
      const [from, kind] = link.split(':');
      edges.push({ from, to, kind });
    }
  }
  const buttons = new Map();
  let branch, current, paths;

  function draw() {
    if (!paths?.length) return;
    // Measure the actual type. Narrow screens insert the open article between
    // the names, so equal-height rows cannot describe the connecting curves.
    const box = track.getBoundingClientRect();
    const points = new Map();
    for (const [id, button] of buttons) {
      const dot = button.querySelector('.ln-dot').getBoundingClientRect();
      points.set(id, { x: dot.x + dot.width / 2 - box.x, y: dot.y + dot.height / 2 - box.y });
    }
    for (const { from, to, path } of paths) {
      const a = points.get(from);
      const b = points.get(to);
      const mid = (a.y + b.y) / 2;
      path.setAttribute('d', `M${a.x},${a.y} C${a.x},${mid} ${b.x},${mid} ${b.x},${b.y}`);
    }
  }

  function build(name) {
    branch = name;
    for (const control of controls) {
      control.setAttribute('aria-pressed', String(control.dataset.branch === name));
      if (control.dataset.branch === name) {
        const bar = control.parentElement;
        bar.scrollLeft += control.getBoundingClientRect().left + control.offsetWidth / 2 - bar.getBoundingClientRect().left - bar.clientWidth / 2;
      }
    }
    // Keep the full set of articles in document order for print and search.
    track.after(notes);
    track.replaceChildren(lines);
    buttons.clear();
    for (const [id, x] of branches[name]) {
      const card = cards.get(id);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ln-node';
      button.setAttribute('aria-controls', id);
      const dot = document.createElement('span');
      dot.className = 'ln-dot';
      dot.style.left = x + '%';
      const stem = document.createElement('span');
      stem.className = 'ln-stem';
      stem.append(dot);
      const year = document.createElement('span');
      year.className = 'ln-year';
      const location = card.querySelector('.ln-place');
      const place = location.lastChild.textContent.split('·')[0].trim();
      year.textContent = location.querySelector('span').textContent + ' · ' + place;
      const label = document.createElement('span');
      label.className = 'ln-name';
      label.textContent = card.dataset.label;
      button.append(stem, year, label);
      button.addEventListener('click', () => select(name, compact.matches && current === id ? null : id));
      buttons.set(id, button);
      track.append(button);
    }
    // The end of a part leads on, so nobody has to climb back to the top.
    const follower = controls[controls.findIndex(c => c.dataset.branch === name) + 1];
    if (follower) {
      const next = document.createElement('button');
      next.type = 'button';
      next.className = 'ln-next';
      const hint = document.createElement('small');
      hint.textContent = 'Next part';
      next.append(hint, follower.textContent + ' →');
      next.addEventListener('click', () => { follower.click(); follower.focus({ preventScroll: true }); });
      track.append(next);
    }
    lines.replaceChildren();
    paths = edges.filter(e => buttons.has(e.from) && buttons.has(e.to)).map(edge => {
      const path = document.createElementNS(svgNS, 'path');
      path.setAttribute('class', 'ln-' + edge.kind);
      lines.append(path);
      return { ...edge, path };
    });
  }

  function position() {
    for (const [id, button] of buttons) {
      if (compact.matches) button.setAttribute('aria-expanded', String(id === current));
      else button.removeAttribute('aria-expanded');
    }
    notes.append(related);
    if (compact.matches && current) buttons.get(current).after(notes);
    else track.after(notes);
    draw();
  }

  function connections(id) {
    related.replaceChildren();
    const types = { stage: 'People and stagings', score: 'Written record', new: 'Reimagining', possible: 'Uncertain link' };
    for (const { from, to, kind } of edges) {
      if (id !== from && id !== to) continue;
      const other = id === from ? to : from;
      const card = cards.get(other);
      const target = buttons.has(other) ? branch : Object.keys(branches).find(name =>
        branches[name].some(([key]) => key === id) && branches[name].some(([key]) => key === other));
      const link = document.createElement('a');
      link.href = '#' + other;
      link.className = 'ln-' + kind;
      link.textContent = (id === from ? 'To ' : 'From ') + card.dataset.label + ' · ' + card.querySelector('.ln-place span').textContent;
      link.setAttribute('aria-label', link.textContent + '. ' + types[kind]);
      link.addEventListener('click', event => {
        if (event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        select(target, other);
        buttons.get(other).focus({ preventScroll: true });
      });
      related.append(link);
    }
  }

  function select(name, id, update = true) {
    if (branch !== name) build(name);
    current = id;
    for (const [key, card] of cards) card.hidden = key !== id;
    notes.hidden = !id;
    for (const [key, button] of buttons) {
      if (key === id) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    }
    for (const { from, to, path } of paths) path.classList.toggle('ln-active', id === from || id === to);
    if (id) connections(id);
    position();
    status.textContent = id ? cards.get(id).querySelector('h2').textContent : 'Branch open';
    if (update) {
      history.replaceState({ ...history.state, lineage: name }, '', '#' + (id || name));
      dispatchEvent(new Event('wv-address'));
      if (!id) return;
      const row = buttons.get(id);
      const box = row.getBoundingClientRect();
      const top = parseFloat(getComputedStyle(row).scrollMarginTop);   // below the site bar and the row of parts
      if (box.top < top - 24 || box.bottom > innerHeight - (compact.matches ? 192 : 0) || (!compact.matches && notes.getBoundingClientRect().top < 0)) {
        // On a wide screen the record travels with the list, so the chosen name only has to stay in view.
        row.scrollIntoView({ block: compact.matches ? 'start' : 'nearest' });
        if (!compact.matches) {   // near the end of the list, step back until the record's title shows, with the name still in view
          const step = Math.min(top - notes.getBoundingClientRect().top, innerHeight - row.getBoundingClientRect().bottom - 16);
          if (step > 0) scrollBy(0, -step);
        }
      }
    }
  }

  function follow(event) {
    const id = location.hash.slice(1);
    const matches = Object.keys(branches).filter(name => branches[name].some(([key]) => key === id));
    const name = Object.hasOwn(branches, id) ? id : matches.includes(history.state?.lineage) ? history.state.lineage : matches[0] || 'stages';
    select(name, matches.length ? id : branches[name][0][0], false);
    if (event && matches.length) (compact.matches ? buttons.get(id) : track).scrollIntoView({ block: 'start' });
  }

  for (const control of controls) {
    const name = control.dataset.branch;
    control.addEventListener('click', () => {
      if (branch !== name) select(name, branches[name][0][0]);
    });
  }
  compact.addEventListener('change', () => {
    if (!compact.matches && !current) select(branch, branches[branch][0][0], false);
    else position();
  });
  addEventListener('hashchange', follow);
  page.classList.remove('ln-initial');
  follow();
  if ('ResizeObserver' in window) new ResizeObserver(draw).observe(track);
  else addEventListener('resize', draw);
}

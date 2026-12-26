// My guide belongs to the shell. Only internal paths and public labels may be remembered.
// Nothing typed into the programme, the search field or the walk is read here.
import { CHAPTERS } from './nav-map.js';
import { editions } from './editions.js';
import { menuTarget } from './menu-history.js';
import { journeys } from './journeys.js';

const key = 'wv-places';
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const valid = h => typeof h === 'string' && /^[a-z0-9-]+\.html(#[\w/-]+)?$/.test(h);
const safe = h => /^evening\.html(?:#(?:before|programme|ev-preview|after))?$/.test(h);
const clean = s => s.replace(/\s+/g, ' ').trim().slice(0, 130);
const remembered = () => {
  try { return localStorage.getItem('wv-no-remember') !== '1'; } catch { return false; }
};
function restore() {
  let data;
  try { if (remembered()) data = JSON.parse(localStorage.getItem(key)); } catch { /* private window */ }
  const places = (list, limit) => Array.isArray(list) ? list.filter(i => valid(i?.href) && typeof i.t === 'string').slice(0, limit) : [];
  return {
    saved: places(data?.saved, 150), recent: places(data?.recent, 25),
    seen: new Set(Array.isArray(data?.seen) ? data.seen.filter(valid).slice(-600) : []),
    route: Number.isInteger(data?.route) && journeys[data.route] ? data.route : 0,
  };
}
const link = (href, title, note = '', side = '↗') => {
  const state = side === '✓' ? 'Visited' : side === '○' ? 'Unvisited' : '';
  return `<a class="mg-item" href="${esc(href)}"><span>${esc(title)}${note ? '<small>' + esc(note) + '</small>' : ''}${state ? '<span class="vh">' + state + '</span>' : ''}</span><i${state || side === '↗' ? ' aria-hidden="true"' : ''}>${esc(side)}</i></a>`;
};
const noTags = s => s.replaceAll('&nbsp;', ' ');
const minutes = j => j.steps.reduce((sum, step) => sum + step[3], 0);
const tools = '<p class="mg-end"><a href="downloads/giselle.html" download>Offline reader ↓</a> <a href="text.html">Text edition</a> <a href="privacy.html">Privacy</a></p>';
const empty = '<p class="mg-note">Nothing is saved yet. Open a page, then use My guide to keep a passage.</p>';

export function createGuide({ pageFrame, go, onPlan, menu }) {
  const box = document.getElementById('my-guide');
  const field = box.querySelector('input'), paper = box.querySelector('.mg-paper');
  const output = box.querySelector('.mg-content'), status = box.querySelector('[role=status]');
  const openers = document.querySelectorAll('.guide-open');
  let state = restore(), current = null, page = null, panel = 'visits', request = 0, protect = false, pending = '';
  let durable = remembered(), results = [], limit = 12;
  function persist() {
    durable = remembered();
    if (durable) try { localStorage.setItem(key, JSON.stringify({ ...state, seen:[...state.seen].slice(-600) })); }
    catch { durable = false; }
  }
  window.addEventListener('storage', e => {
    if (!e.key || e.key === key || e.key === 'wv-no-remember') {
      state = restore();
      durable = remembered();
      if (box.open) draw(panel);
    }
  });
  const seen = href => state.seen.has(href);
  const mark = h => {
    for (const path of [h, menuTarget(h)]) if (valid(path)) state.seen.add(path);
  };
  function visit(where, path) {
    if (!valid(path)) return;
    if (!safe(path)) setSafe(false);
    else if (!page && path === 'evening.html#before') setSafe(true);
    const label = where?.item?.t || where?.label || path.split('.')[0];
    const hash = path.split('#')[1];
    page = { href:path, t: label };
    const target = hash && pageFrame.contentDocument?.getElementById(hash);
    const heading = target && (target.matches('h1,h2,h3,h4,dt') ? target : target.querySelector('h2,h3,h4,cite'));
    const part = heading && clean(heading.textContent) || hash?.replace(/[-/]/g,' ');
    const recent = { href:path, t: part && part !== label ? label + ' · ' + part : label };
    state.recent = [recent, ...state.recent.filter(x => x.href !== path)].slice(0, 25);
    mark(path);
    persist();
    // The light of the stage carries through the header, from ochre to moonlight and daybreak.
    const n = Number(path.match(/^theatre\.html#scene-(\d+)/)?.[1]);
    const colour = n ? (n < 7 ? '#d9ac71' : n === 7 ? '#bb9080' : n === 11 ? '#ebd6b3' : '#9eb6df') : '';
    document.querySelector('.nv-bar').style.setProperty('--stage-light', colour);
  }
  function passage() {
    if (!page || onPlan()) return null;
    const base = page.href.split('#')[0], doc = pageFrame.contentDocument;
    if (doc && base === 'theatre.html') {
      const title = doc.querySelector(page.href.includes('/') ? '#note h2, #note h3' : '#title') || doc.querySelector('#title');
      return { href: page.href, t: page.t + ' · ' + clean(title?.textContent || page.href.split('#')[1] || 'Scenes') };
    }
    if (!doc || /^(walk|through-the-veil)\.html/.test(base) || /#(v-|compare-)/.test(page.href)) return page;
    const candidates = doc.querySelectorAll('main section[id], main article[id], main dt[id], main :is(h2,h3)[id], main li[id^=src-], main li[id^=reading-], .ev-step[id]');
    let pick, distance = Infinity;
    const target = Math.min(115, pageFrame.clientHeight * .2);
    for (const n of candidates) {
      if (!/^[\w-]+$/.test(n.id) || n.matches('h2,h3') && n.parentElement.closest('article[id],.edition section[id]')) continue;
      const r = n.getBoundingClientRect();
      if (!r.height || r.top > pageFrame.clientHeight * .65 || r.bottom < 0 && !n.matches('h2,h3')) continue;
      const delta = Math.abs(r.top - target);
      if (delta < distance) { distance = delta; pick = n; }
    }
    if (!pick || pageFrame.contentWindow.scrollY < 10 && !page.href.includes('#')) return page;
    const label = pick.querySelector('h2,h3,h4,cite,em') || pick;
    const title = clean(label.textContent);
    return { href:base + '#' + pick.id, t:title ? page.t + ' · ' + title : page.t };
  }

  function setSafe(value) {
    protect = value;
    openers.forEach(b => {
      b.classList.toggle('mg-safe', value);
      b.querySelector('span').textContent = value ? 'Before the show' : 'My guide';
    });
    field.placeholder = value ? 'Search before the show' : 'Search the guide';
  }
  function allow(href) {
    if (href === 'evening.html#before') setSafe(true);
    if (!protect || safe(href)) return true;
    pending = href;
    open('warning');
    return false;
  }
  function open(next) {
    if (box.open) return;
    current = passage();
    field.value = '';
    box.showModal();
    draw(next || (['saved','places','exhibitions'].includes(panel) ? panel : 'visits'));
    if (next === 'warning') box.querySelector('[data-stay]').focus();
    else if (next === 'exhibitions') output.querySelector('.mg-item')?.focus({ preventScroll:true });
    else if (next === 'search' || matchMedia('(pointer:fine)').matches) field.focus();
    else box.querySelector('[data-close]').focus();
  }
  function shortcut(e) {
    if (e.defaultPrevented || e.isComposing || e.altKey || box.open || !menu.hidden || document.querySelector('#gate:not(.gone):not([hidden])')) return;
    if (e.target.closest?.('input,textarea,select,[contenteditable=true],dialog[open],[aria-modal=true]:not(#ov):not([hidden])')) return;
    if (e.key === '/' && !e.metaKey && !e.ctrlKey || e.key.toLowerCase() === 'k' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault(); open('search');
    }
  }
  document.addEventListener('keydown', shortcut);
  pageFrame.addEventListener('load', () => pageFrame.contentDocument?.addEventListener('keydown', shortcut));
  openers.forEach(b => b.addEventListener('click', () => open()));
  document.querySelector('[data-exhibitions]').addEventListener('click', () => open('exhibitions'));
  box.addEventListener('close', () => { ++request; field.value = ''; output.replaceChildren(); results = []; });
  window.addEventListener('popstate', () => { if (box.open) box.close(); });

  function actions() {
    if (!current || protect && !safe(current.href)) return '';
    const saved = state.saved.some(x => x.href === current.href);
    return `<div class="mg-current"><b>${esc(current.t)}</b><div><button data-save aria-pressed="${saved}">${saved ? '✓ Saved' : 'Save passage'}</button>
      <button data-copy>Copy link</button><button data-cite aria-expanded="false" aria-controls="mg-citation">Cite</button><button data-quiet>Quiet reading</button></div>
      <div id="mg-citation" hidden><label>Citation for this guide<textarea readonly rows="4"></textarea></label>
        <small>For a work discussed here, cite the original from the reading guide.</small></div></div>`;
  }
  function visits() {
    const j = journeys[protect ? 0 : state.route];
    const opened = j.steps.filter(s => seen(s[0])).length;
    return `<div class="mg-durations" role="group" aria-label="Approximate length of visit">${journeys.map((r,i) =>
      `<button type="button" data-route="${i}" aria-pressed="${j === r}">${minutes(r)} <span>min</span></button>`).join('')}</div>
      <p class="mg-kicker">${j.audience}${opened ? ' · ' + opened + ' of ' + j.steps.length + ' stops visited' : ''}</p><h3>${j.title}</h3>
      ${j.steps.map(([h,t,s,n]) => link(h,t,s,seen(h) ? '✓' : n ? n + ' min' : 'Extra')).join('')}
      <p class="mg-note">${opened < j.steps.length ? 'Open My guide at each stop for the next one.' : 'You’ve opened every stop on this visit.'}</p>
      ${protect ? '' : '<h4>Three ways in</h4>' + link('gestures.html#daisy','Discover','Why count petals?') +
       link('versions.html#lenses','Explore','Compare the stagings') + link('table.html#excerpts','Investigate','The original words and translations')}`;
  }
  function places() {
    const exhibitions = panel === 'exhibitions';
    if (protect) return (exhibitions ? '<p class="mg-note">The exhibitions discuss the story. Turn off spoiler-free mode above to see them.</p>' : '') +
      journeys[0].steps.map(([h,t,s]) => link(h,t,s)).join('');
    const filter = `<button class="mg-toggle" data-filter aria-pressed="${exhibitions}">Exhibitions only <span>${exhibitions ? 'On' : 'Off'}</span></button>`;
    if (exhibitions) return filter + '<h3>Exhibitions</h3>' +
      editions.map(it => link(it.href,it.t,it.description,seen(it.href) ? '✓' : '↗')).join('');
    return filter + '<p class="mg-note">A hollow circle marks a place you haven’t visited yet.</p>' +
      CHAPTERS.map(c => '<h4>' + esc(c.title) + '</h4>' + c.items.map(it => link(it.href,it.t,noTags(it.s),seen(it.href) ? '✓' : '○')).join('')).join('');
  }
  function saved() {
    const show = item => !protect || safe(item.href);
    return '<h3>Saved passages</h3>' + (state.saved.filter(show).map(item =>
      `<div class="mg-row">${link(item.href,item.t)}<button data-remove="${esc(item.href)}" aria-label="Remove ${esc(item.t)}">×</button></div>`).join('') || empty) +
      '<h4>Recently opened</h4>' + (state.recent.filter(show).map(item => link(item.href,item.t)).join('') || '<p class="mg-note">No visits yet.</p>') +
      '<p class="mg-note">' + (durable ? 'Kept in this browser. You can erase your history in Privacy.' : 'Your places last until you leave this tab or reload.') + '</p>';
  }
  function draw(next) {
    ++request;
    panel = next === 'search' ? 'visits' : next;
    box.classList.toggle('mg-reading', panel === 'quiet' || panel === 'warning');
    const selected = panel === 'exhibitions' ? 'places' : panel;
    box.querySelectorAll('[data-panel]').forEach(b => b.setAttribute('aria-pressed', b.dataset.panel === selected));
    field.value = '';
    status.textContent = '';
    paper.scrollTop = 0;
    box.scrollTop = 0;
    if (panel === 'warning') {
      output.innerHTML = '<h3>Beyond the curtain</h3><p>This page may give away the story.</p><div class="mg-actions"><button data-stay>Stay spoiler-free</button><button data-continue>Continue to the full guide →</button></div>';
      return;
    }
    const toggle = `<button class="mg-toggle" data-safe aria-pressed="${protect}">Spoiler-free mode <span>${protect ? 'On' : 'Off'}</span></button>`;
    output.innerHTML = actions() + toggle + (protect ? '<p class="mg-note">This visit and its search stay with the pre-show guide. You’ll be asked before opening other chapters.</p>' : '') +
      (panel === 'saved' ? saved() : selected === 'places' ? places() : visits()) + (protect ? '' : tools);
  }

  async function loadRows(callback) {
    const id = ++request;
    output.innerHTML = '<p class="mg-note">Opening the index…</p>';
    try {
      const { library, find } = await import('./nav-search.js');
      const rows = await library();
      if (id === request && box.open) callback(protect ? rows.filter(row => safe(row.href)) : rows, find);
    } catch {
      if (id === request) output.innerHTML = '<p>The index is unavailable. Try again or browse Places.</p>' + (protect ? '' : tools);
    }
  }
  function showResults() {
    const q = field.value.trim();
    const label = results.length ? results.length + (results.length === 1 ? ' match' : ' matches') : 'No matches. Try a name, gesture or shorter phrase.';
    output.innerHTML = '<p class="mg-note">' + label + '</p>' + results.slice(0, limit).map(row =>
      `<a class="mg-item mg-result" href="${esc(row.href)}"><span><small>${esc(row.w)}${row.related ? ' · Related to ' + esc(row.related) : ''}</small>${esc(row.t)}<small>${esc(row.excerpt)}</small></span><i>↗</i></a>`).join('') +
      (results.length > limit ? '<button data-more>More results ↓</button>' : '');
    status.textContent = label + ' ' + q;
  }
  function query() {
    const q = field.value.trim();
    if (!q) { draw(panel); return; }
    box.querySelectorAll('[data-panel]').forEach(b => b.setAttribute('aria-pressed','false'));
    paper.scrollTop = 0;
    limit = 12;
    loadRows((rows, find) => { results = find(rows, q); showResults(); });
  }
  field.addEventListener('input', query);
  field.addEventListener('keydown', e => {
    if (e.isComposing) return;
    if (e.key === 'Escape' && field.value) { e.preventDefault(); draw(panel); }
    else if (e.key === 'Enter' && field.value.trim()) { e.preventDefault(); output.querySelector('.mg-result')?.click(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); output.querySelector('a,button')?.focus(); }
  });
  box.addEventListener('keydown', e => {
    if (!e.target.closest('.mg-result') || !['ArrowUp','ArrowDown'].includes(e.key)) return;
    const target = e.key === 'ArrowUp' ? e.target.previousElementSibling : e.target.nextElementSibling;
    e.preventDefault();
    (target?.matches('a,button') ? target : field).focus();
  });
  function quiet() {
    panel = 'quiet';
    box.classList.add('mg-reading');
    paper.scrollTop = 0;
    paper.focus();
    loadRows(rows => {
      const base = current.href.split('#')[0];
      const direct = rows.find(row => row.href === current.href);
      const group = rows.filter(row => row.href.startsWith(base + '#') && row.x.length > 58);
      let selection = direct && current.href.includes('#') ? [direct] : group;
      if (!selection.length && direct) selection = [direct];
      output.innerHTML = '<button data-back>← My guide</button><article><h3>' + esc(current.t) + '</h3>' +
        (selection.length ? selection.map(row => {
          const lines = row.x.split('\n').filter(line => clean(line) !== row.t);
          return '<section><h4>' + esc(row.t) + '</h4>' + lines.map(line => '<p>' + esc(line) + '</p>').join('') +
            '<a href="' + esc(row.href) + '">Open in context ↗</a></section>';
        }).join('') : '<p>Read this chapter in the <a href="text.html">text edition</a>.</p>') + '</article>';
    });
  }
  async function copy(button) {
    const url = new URL(current.href, location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      button.textContent = status.textContent = 'Link copied';
    } catch {
      const input = document.createElement('input');
      input.readOnly = true; input.value = url; input.setAttribute('aria-label','Link to this passage');
      button.replaceWith(input); input.select();
    }
  }
  box.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (a && !a.hasAttribute('download') && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) {
      e.preventDefault();
      const href = a.getAttribute('href');
      if (panel === 'visits' && !field.value && journeys[0].steps.some(s => s[0] === href)) setSafe(true);
      box.close();
      go(href);
      return;
    }
    const b = e.target.closest('button');
    if (!b) return;
    const d = b.dataset;
    if ('close' in d || 'stay' in d) box.close();
    else if ('continue' in d) { box.close(); setSafe(false); go(pending); }
    else if ('panel' in d) draw(d.panel);
    else if ('filter' in d) {
      draw(panel === 'exhibitions' ? 'places' : 'exhibitions');
      box.querySelector('[data-filter]').focus({ preventScroll:true });
    } else if ('route' in d) {
      state.route = +d.route;
      setSafe(state.route === 0);
      persist(); draw('visits'); box.querySelector('[data-route="' + state.route + '"]').focus({ preventScroll:true });
    } else if ('safe' in d) {
      setSafe(!protect);
      if (protect) state.route = 0;
      draw(panel); box.querySelector('[data-safe]').focus();
    } else if ('save' in d || 'remove' in d) {
      const href = d.remove || current.href;
      const remove = state.saved.some(x => x.href === href);
      state.saved = remove ? state.saved.filter(x => x.href !== href) : [current, ...state.saved].slice(0,150);
      persist(); draw(panel);
      status.textContent = remove ? 'Passage removed' : durable ? 'Saved on this device' : 'Saved until you reload or leave this tab';
      (box.querySelector('button[data-' + ('save' in d ? 'save' : 'remove') + ']') || paper).focus();
    } else if ('cite' in d) {
      const area = box.querySelector('#mg-citation'), citation = area.querySelector('textarea');
      area.hidden = !area.hidden;
      b.setAttribute('aria-expanded', String(!area.hidden));
      if (!area.hidden) {
        const url = new URL(current.href, document.querySelector('link[rel=canonical]').href);
        const date = new Date().toLocaleDateString('en-GB', { year:'numeric', month:'long', day:'numeric' });
        citation.value = 'Krivchenko, Sinaida. “' + current.t + '.” Wili’s Veil. ' + url.href + ' (accessed ' + date + ').';
        citation.focus(); citation.select();
      }
    } else if ('copy' in d) copy(b);
    else if ('quiet' in d) quiet();
    else if ('back' in d) { draw('visits'); box.querySelector('[data-quiet]')?.focus(); }
    else if ('more' in d) {
      const prev = limit;
      limit += 12;
      showResults(); output.querySelectorAll('.mg-result')[prev]?.focus();
    }
  });
  return { visit, allow };
}

// The diary: one evening is one folded sheet. Nothing is stored: the words live in this open page and go when it closes.
// Between two parts the sheet leaves the stage and Myrtha's veil flies through (js/veil.js).
import {W, H, box, panels, further, strips, folded, poster, two, svg, picture, nice} from './sheet.js'

const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)]
const el = (tag, text, cls) => { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e }
const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) }
const phone = matchMedia('(max-width: 759px)'), calm = matchMedia('(prefers-reduced-motion: reduce)')

const store = {evenings: []}   // the evenings of this visit, in memory only
try { localStorage.removeItem('wv-diary') } catch {}   // drafts of this page used to keep a copy here
const sound = e => e && typeof e === 'object' && typeof e.id === 'string' && e.id && typeof e.title === 'string' && typeof e.date === 'string'
const texts = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => v && typeof v.text === 'string' && typeof v.at === 'string').map(([k, v]) => [k, {text: v.text, at: v.at}]))
// Evenings written on the first version of this page keep their words as they were.
const tidy = e => ({id: e.id, title: e.title, date: e.date, place: typeof e.place === 'string' ? e.place : '', notes: texts(e.notes), ...(e.words ? {words: e.words} : {}), ...(e.first ? {first: e.first} : {})})
let uid = 0
const freshId = () => { let id = Date.now().toString(36); while (id === now?.id || store.evenings.some(e => e.id === id)) id = `${Date.now().toString(36)}-${++uid}`; return id }
const sameVal = (a, b) => a === b || Boolean(a && b && typeof a === 'object' && typeof b === 'object' && Array.isArray(a) === Array.isArray(b) && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(k => Object.hasOwn(b, k) && sameVal(a[k], b[k])))
const sameEvening = (a, b) => a.title === b.title && a.date === b.date && a.place === b.place && sameVal(a.notes, b.notes) && sameVal(a.words, b.words) && sameVal(a.first, b.first)
const empty = () => ({id: freshId(), title: '', date: today(), place: '', notes: {}})
const filled = e => Object.keys(e.notes).length || e.title || e.place || e.words || e.first
const hasWords = () => Boolean(filled(now) || store.evenings.some(filled))
let now = null, edits = 0, savedAt = 0
now = empty()
const save = () => { if (!store.evenings.includes(now) && filled(now)) store.evenings.push(now); }
const touch = () => { save(); edits++ }
const unsaved = () => edits > savedAt && hasWords()

// Words are set as large as their box allows; long answers become quiet text.
function set(node, top) {
  const v = node.value ?? node.textContent
  node.classList.remove('calm', 'over')
  if (node.value !== undefined) node.parentNode.style.height = ''
  if (!v) { node.style.fontSize = '24px'; return }
  const w = node.clientWidth, h = node.clientHeight, probe = set.probe ||= document.body.appendChild(el('div'))
  probe.style.cssText = `position:absolute;visibility:hidden;left:0;top:0;white-space:pre-wrap;overflow-wrap:normal;width:max-content;padding-bottom:.14em;font:835 100px/.98 Inter;letter-spacing:-.043em`
  probe.textContent = v.split(/\s+/).join('\n')
  const longest = probe.offsetWidth / 100
  probe.style.width = w + 'px'; probe.style.overflowWrap = 'anywhere'; probe.textContent = v + (v.endsWith('\n') ? ' ' : '')
  const good = s => { probe.style.fontSize = s + 'px'; return probe.offsetHeight <= h }
  let a = 26, b = Math.max(26, Math.min(top || h, (w - 4) * .985 / longest))
  if (good(b)) a = b
  else if (good(a)) for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (good(m)) a = m; else b = m }
  else {
    node.classList.add('calm'); probe.style.font = '450 18px/1.25 Inter'; probe.style.letterSpacing = '-.015em'; a = 18
    // On a phone the box grows with a long answer; on a wide page it scrolls.
    if (probe.offsetHeight > h) { if (phone.matches && node.value) node.parentNode.style.height = node.parentNode.offsetHeight + probe.offsetHeight - h + 8 + 'px'; else node.classList.add('over') }
  }
  node.style.fontSize = Math.floor(a) + 'px'
}

const strip = $('.strip'), tabs = $('.tabs')
const place = (node, c, r, s) => { node.style.setProperty('--gc', `${c} / span ${s}`); node.style.setProperty('--gr', r) }
function put(node, b) { for (const [k, v] of [['x', b.x], ['y', b.y], ['w', b.w], ['hh', b.h]]) node.style.setProperty('--' + k, v.toFixed(2)) }
function fieldNode(pid, f, b) {
  const key = `${pid}.${f.id}`, d = el('div', '', 'field' + (f.again ? ' again' : '') + (f.big ? ' big' : '')), l = el('label', f.q), t = el('textarea'), s = el('small', f.help)
  put(d, b); t.id = key; l.htmlFor = key; s.id = key + '.help'; t.setAttribute('aria-describedby', s.id); t.maxLength = 4000; t.autocomplete = 'off'; t.value = now.notes[key]?.text || ''
  t.oninput = () => {
    if (t.value.trim()) now.notes[key] = {text: t.value, at: new Date().toISOString()}; else delete now.notes[key]
    if (t.value.length === 1 && !calm.matches) { t.classList.remove('born'); void t.offsetWidth; t.classList.add('born') }
    set(t); touch()
  }
  d.onclick = ev => { if (ev.target === d || ev.target === s) t.focus() }
  d.append(l, t, s)
  return d
}
function cell(key, label, b, half) {
  const d = el('label', label, 'cell' + (half ? ' slim' : '')), i = el('input'); put(d, b)
  if (key === 'date') i.type = 'date'; else i.maxLength = 90
  i.value = now[key] || ''; i.autocomplete = 'off'
  i.oninput = () => { now[key] = i.value; if (key === 'date' && !i.value) now.date = today(); touch() }
  d.append(i); return d
}
function draw() {
  strip.textContent = ''; tabs.textContent = ''
  const add = (id, name, nodes) => {
    const s = el('section', '', 'panel ' + id), h = el('h2', name); h.id = 'p-' + id; s.setAttribute('aria-labelledby', h.id); s.dataset.id = id
    if (strip.children.length) { const gap = el('div', '', 'pass'); gap.setAttribute('aria-hidden', 'true'); strip.append(gap) }
    s.append(h, ...nodes); strip.append(s)
    const b = el('button', name); b.type = 'button'; b.onclick = () => open(id); b.dataset.id = id; tabs.append(b)
  }
  for (const p of panels) {
    const nodes = (strips[p.id] || []).filter(c => c[0] !== 'later').map(([k, l, c, cs]) => { const n = cell(k, l, box([c, 2, cs, .6]), cs === 1); place(n, c, 2, cs); return n })
    if (p.note) { const n = el('p', p.note, 'note'); put(n, box([1, 2, 4, .6])); place(n, 1, 2, 4); nodes.push(n) }
    add(p.id, p.name, [...nodes, ...p.fields.map(f => { const n = fieldNode(p.id, f, box(f.at)); place(n, f.at[0], f.at[1] < 4 ? 3 : 4, f.at[2]); return n })])
  }
  const n = el('p', 'For another day, or never. In any order.', 'note'); put(n, box([1, 2, 4, .6])); n.style.gridColumn = '1 / -1'
  add('further', 'Further', [n, ...further.map((f, i) => fieldNode('further', f, box([1 + i % 2 * 3, 2.6 + (i >> 1) * 4.4 / 3, 3, 4.4 / 3])))])
  mark('before'); resize()
}
const mark = id => { for (const b of $$('button', tabs)) b.dataset.id === id ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current') }
function open(id) {
  const k = $$('.panel').findIndex(p => p.dataset.id === id)
  if (side) scrollTo({top: stops[k].y, behavior: 'smooth'}); else $$('.panel')[k].scrollIntoView({behavior: calm.matches ? 'auto' : 'smooth'})
}

// Going down carries the sheet sideways. It rests at every part, so there is time to read and write.
const track = $('.track'), pane = $('.window'), roomy = matchMedia('(min-width: 760px) and (min-height: 660px)')
let side = false, stops = [], legs = [], passes = [], lag = null, last = 0, raf = 0
function lay() {
  side = roomy.matches && !calm.matches
  document.documentElement.classList.toggle('side', side)
  track.style.height = strip.style.transform = ''; stops = []; legs = []; lag = null; passes = side || calm.matches ? [] : $$('.pass'); fly()
  if (!side) return
  // How many parts make a spread: one on an upright tablet, two on a laptop, three on a wide screen.
  const list = $$('.panel'), wide = document.documentElement.clientWidth, edge = 56, room = wide - 2 * edge
  const n = Math.max(1, Math.min(3, Math.round(room / ((innerHeight - 58) * .72)))), pw = (room - 64 * (n - 1)) / n
  document.documentElement.classList.toggle('one', n === 1)
  strip.style.setProperty('--pw', pw + 'px'); strip.style.setProperty('--fw', (n === 3 ? pw * 2 + 64 : room) + 'px')
  list.forEach((p, i) => p.classList.toggle('first', i % n === 0))
  const max = Math.max(0, strip.offsetWidth - document.documentElement.clientWidth), first = list[0]?.offsetLeft || 0, rest = innerHeight * .3
  let y = rest, x = 0
  for (const p of list) {
    const to = p.classList.contains('first') ? Math.min(max, p.offsetLeft - first) : x
    if (to > x) { const end = y + (to - x) * .62 + 120; legs.push([y, end, x, to]); x = to; y = end + rest }
    stops.push({y: legs.length ? legs.at(-1)[1] + 2 : 0, x: to})
  }
  track.style.height = pane.offsetHeight + y + 'px'
  slide()
}
function slide(n) {
  raf = 0; if (!side || $('#write').hidden) return
  const y = Math.max(0, scrollY), leg = legs.findLast(l => y >= l[0]), k = leg ? Math.min(1, (y - leg[0]) / (leg[1] - leg[0])) : 0
  const to = leg ? leg[2] + (leg[3] - leg[2]) * k * k * (3 - 2 * k) : 0, dt = last && n ? Math.min(.05, (n - last) / 1000) : 1 / 60
  last = n || 0; lag ||= [to, to, to]
  let x = to; for (let i = 0; i < 3; i++) x = lag[i] += (x - lag[i]) * (1 - Math.exp(-dt / .05))
  const still = Math.abs(to - lag[0]) + Math.abs(to - x) < .3; if (still) { x = to; lag = [to, to, to]; last = 0 }
  strip.style.transform = `translate3d(${-x.toFixed(2)}px,0,0)`; at = x; fly()
  if (!still) raf = requestAnimationFrame(slide)
}
addEventListener('scroll', () => {
  if (side) raf ||= requestAnimationFrame(slide); else fly()
  if (side) return
  if (phone.matches && !$('#write').hidden) { const p = $$('.panel').findLast(p => p.getBoundingClientRect().top < innerHeight * .4); if (p) mark(p.dataset.id) }
}, {passive: true})
// The veil of the passages. It stands behind the sheet, shows only while the stage is empty, and carries one pose further
// in each passage: closed, open, taut, wrapped.
const sky = $('.sky'); let at = 0, veil = null, coming = null, beat = 0, shown = 0, lit = 0, seen = 0
const smooth = x => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }
function passage() {
  if ($('#write').hidden) return null
  if (side) { const i = legs.findIndex(l => at > l[2] + 1 && at < l[3] - 1); return i < 0 ? null : {i, n: legs.length, k: (at - legs[i][2]) / (legs[i][3] - legs[i][2])} }
  for (const [i, p] of passes.entries()) { const r = p.getBoundingClientRect(), k = (innerHeight - r.top) / (innerHeight + r.height); if (k > 0 && k < 1) return {i, n: passes.length, k} }
  return null
}
async function fly() {
  if (calm.matches || beat || !passage()) return
  if (!veil) {
    coming ||= import('../js/veil.js').then(m => { sky.hidden = false; veil = m.createVeil(sky, {seat: [0, 0, 1]}) }).catch(() => {})
    await coming; if (!veil || beat) return
  }
  sky.hidden = false; seen = 0; beat = requestAnimationFrame(wing)
}
function wing(t) {
  const p = passage(), dt = seen ? Math.min(.05, (t - seen) / 1000) : 1 / 60; seen = t
  shown = p ? smooth((p.k - (side ? .16 : .34)) / .24) * smooth(((side ? .88 : .82) - p.k) / .24) : 0; lit += (shown - lit) * (1 - Math.exp(-dt / .18))
  sky.style.opacity = lit.toFixed(3)
  if (p) {
    // It crosses against the sheet on a wide screen and rises through a phone.
    const u = p.k - .5, wide = innerWidth > innerHeight; veil.sit(wide ? -u * 1.5 : Math.sin(p.k * 6.283) * .25, wide ? Math.sin(p.k * 3.1416) * .14 - .42 : u * .9 - .3, .8 + .4 * Math.sin(p.k * 3.1416))
    veil.to((p.i + smooth(p.k)) * 3 / p.n)
  }
  if (p || lit > .004) { veil.frame(t); beat = requestAnimationFrame(wing) } else { beat = 0; sky.style.opacity = 0; sky.hidden = true }
}
sky.addEventListener('webglcontextlost', () => { cancelAnimationFrame(beat); beat = 1; sky.hidden = true })
addEventListener('pointermove', e => { if (veil && lit > .05) veil.touch(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 1) }, {passive: true})
// A sideways gesture moves along the same path.
addEventListener('wheel', e => { if (side && !e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) scrollBy(0, e.deltaX) }, {passive: true})
// The Tab key brings a hidden box into the window.
strip.addEventListener('focusin', e => {
  if (!side) return
  const r = e.target.getBoundingClientRect(), k = $$('.panel').indexOf(e.target.closest('.panel'))
  if (r.left >= 0 && r.right <= innerWidth) return
  scrollTo({top: stops[k].y, behavior: 'smooth'})
})
const resize = () => { lay(); for (const t of $$('.panel textarea')) if (t.offsetParent) set(t) }

function go(id) {
  for (const s of $$('main > section')) s.hidden = s.id !== id
  for (const b of $$('button[data-go]')) b.dataset.go === id ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')
  scrollTo(0, 0); ({write: resize, change: compare, paper})[id]?.(); last_()
}
for (const b of $$('button[data-go]')) b.onclick = () => go(b.dataset.go)

// The same question, answered at different times or on different evenings.
const label = e => [e.title || 'Untitled', nice(e.date)].join(', ')
function compare() {
  const sel = $('select'), rows = $('.rows'), others = store.evenings.filter(e => e !== now), was = sel.value
  sel.textContent = ''; sel.append(new Option('None', '')); for (const e of others) sel.append(new Option(label(e), e.id)); sel.value = others.some(e => e.id === was) ? was : ''
  $('.beside').hidden = !others.length; rows.textContent = ''
  const other = others.find(e => e.id === sel.value), cells = []
  const row = (q, list, pair) => {
    if (list.filter(x => x[1]).length < 2) return
    const r = el('div', '', 'row' + (pair ? ' pair' : '')); r.append(el('h2', q))
    for (const [when, text] of list) { const d = el('div'), p = el('p', text || ''); d.append(el('small', when), p); r.append(d); if (text) cells.push(p) }
    rows.append(r)
  }
  if (other) for (const p of panels) for (const f of p.fields) row(f.q, [now, other].map(e => [`${p.name}. ${label(e)}`, e.notes[`${p.id}.${f.id}`]?.text]), true)
  else for (const f of panels[0].fields.filter(f => f.again)) row(f.q, ['before', 'after', 'later'].map(id => [`${panels.find(p => p.id === id).name}${now.notes[`${id}.${f.id}`] ? ', ' + nice(now.notes[`${id}.${f.id}`].at) : ''}`, now.notes[`${id}.${f.id}`]?.text]))
  if (!rows.children.length) rows.append(el('p', other ? 'These two evenings have no answers to the same question yet.' : 'Two questions return before, after and later. Once you have answered them, your words will stand here side by side. A second evening can be laid next to this one from a copy you saved.', 'none'))
  cells.forEach(p => set(p))
}
$('select').onchange = compare

// The last thing on the page is the visitor's own: the first answer to a returning question beside the latest one.
function last_() {
  const box = $('#last'), rows = $('.rows', box), cells = []; rows.textContent = ''
  for (const f of panels[0].fields.filter(f => f.again)) {
    const said = ['before', 'after', 'later'].map(id => [panels.find(p => p.id === id).name, now.notes[`${id}.${f.id}`]]).filter(x => x[1])
    if (said.length < 2) continue
    const r = el('div', '', 'row pair'); r.append(el('h3', f.q))
    for (const [when, n] of [said[0], said.at(-1)]) { const d = el('div'), p = el('p', n.text); d.append(el('small', `${when}, ${nice(n.at)}`), p); r.append(d); cells.push(p) }
    rows.append(r)
  }
  box.hidden = !cells.length || $('#write').hidden
  $('#night-closing').hidden = $('#write').hidden   // the veil of the entrance closes at the end of the evening
  if (!box.hidden) cells.forEach(p => set(p))
}
let lastSoon = 0
strip.addEventListener('input', () => { clearTimeout(lastSoon); lastSoon = setTimeout(last_, 400) })

// Paper.
let turn = 0
function paper() {
  const list = folded($('.print-mine').hidden = !Object.keys(now.notes).length ? null : now)
  const part = {tl: [0, 0], tr: [W, 0], bl: [0, H], br: [W, H]}
  for (const [k, [x, y]] of Object.entries(part)) $('.' + k).innerHTML = `<i>${svg(list.filter(i => i.dx === x && i.dy === y), [x, y, W, H])}</i><i></i>`
  show()
}
async function show() {
  const mine = ++turn, items = $$('.how li'), sheet = $('.sheet3d'), top = $$('.tl, .tr'), left = $('.left')
  const parts = [sheet, ...top, left]; for (const n of parts) n.getAnimations().forEach(a => a.cancel())
  const on = i => items.forEach((x, n) => x.classList.toggle('on', n === i))
  if (calm.matches) return
  const step = (node, from, to, ms = 1500) => node.animate([{transform: from}, {transform: to}], {duration: ms, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards'}).finished
  const rest = ms => new Promise(r => setTimeout(r, ms)), gone = () => mine !== turn
  try {
    on(0); await step(sheet, 'rotateX(0) rotateY(0)', 'rotateX(12deg) rotateY(-18deg)', 1600); await rest(700); if (gone()) return
    on(1); await Promise.all(top.map(n => step(n, 'translateZ(0) rotateX(0)', 'translateZ(-1px) rotateX(180deg)', 1900))); await rest(300); if (gone()) return
    await step(sheet, 'rotateX(12deg) rotateY(-18deg)', 'translateY(-24%) rotateX(4deg) rotateY(-188deg)', 2000); await rest(1500); if (gone()) return
    await step(sheet, 'translateY(-24%) rotateX(4deg) rotateY(-188deg)', 'translateY(-24%) rotateX(6deg) rotateY(-20deg)', 1700); if (gone()) return
    on(2); await step(left, 'translateZ(0) rotateY(0)', 'translateZ(-3px) rotateY(-180deg)', 1900); if (gone()) return
    await step(sheet, 'translateY(-24%) rotateX(6deg) rotateY(-20deg)', 'translateX(-25%) translateY(-24%) rotateX(2deg) rotateY(-10deg)', 1300)
  } catch {}
}
$('.replay').onclick = show
async function print_(list) { await document.fonts.ready; $('.print').innerHTML = svg(list); print() }
$('.print-blank').onclick = () => print_(folded(null))
$('.print-mine').onclick = () => print_(folded(now))
$('.print-two').onclick = () => { const other = store.evenings.find(e => e.id === $('select').value); print_(two(other ? now : null, other)) }

// Copies to keep.
async function give(file) {
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({files: [file]})) { try { await navigator.share({files: [file]}); return true } catch (e) { if (e.name === 'AbortError') return false } }
  const a = el('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1e3); return true
}
const file = ext => `${(now.title || 'On watching').replace(/[\\/:*?"<>|]/g, ' ').trim()} ${now.date}.${ext}`
const plain = e => {
  const out = [e.title || 'Untitled', [nice(e.date), e.place].filter(Boolean).join(', '), '']
  for (const p of [...panels, {id: 'further', name: 'Further', fields: further}]) {
    const has = p.fields.filter(f => e.notes[`${p.id}.${f.id}`]); if (has.length) out.push(p.name.toUpperCase(), '')
    for (const f of has) { const n = e.notes[`${p.id}.${f.id}`]; out.push(f.q, n.text.trim(), nice(n.at), '') }
  }
  for (const [q, list] of Object.entries(e.words || {})) for (const x of Array.isArray(list) ? list : []) if (x?.text) out.push(q, x.text.trim(), nice(x.at), '')
  return out.join('\n')
}
$('.text').onclick = () => give(new File([plain(now)], file('txt'), {type: 'text/plain'}))
$('.poster').onclick = async () => { await document.fonts.ready; picture(poster(now)).toBlob(b => give(new File([b], file('png'), {type: 'image/png'})), 'image/png') }
// One A4 page with the poster as a picture: the smallest PDF that every reader opens.
async function pdf(canvas) {
  const jpg = new Uint8Array(await (await new Promise(r => canvas.toBlob(r, 'image/jpeg', .94))).arrayBuffer()), enc = new TextEncoder(), parts = [], at = []; let size = 0
  const add = x => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); size += b.length }
  const obj = (n, head, stream) => { at[n] = size; add(`${n} 0 obj\n${head}\n`); if (stream) { add('stream\n'); add(stream); add('\nendstream\n') } add('endobj\n') }
  const draw = 'q 595.28 0 0 841.89 0 0 cm /P Do Q'
  add('%PDF-1.4\n'); obj(1, '<< /Type /Catalog /Pages 2 0 R >>'); obj(2, '<< /Type /Pages /Kids [3 0 R] /Count 1 >>')
  obj(3, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /P 4 0 R >> >> /Contents 5 0 R >>')
  obj(4, `<< /Type /XObject /Subtype /Image /Width ${canvas.width} /Height ${canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>`, jpg)
  obj(5, `<< /Length ${draw.length} >>`, draw); const start = size
  add(`xref\n0 6\n0000000000 65535 f \n${at.slice(1).map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`)
  return new Blob(parts, {type: 'application/pdf'})
}
$('.pdf').onclick = async () => { await document.fonts.ready; give(new File([await pdf(picture(poster(now)))], file('pdf'), {type: 'application/pdf'})) }
const saveAll = async () => { save(); const rev = edits; if (await give(new File([JSON.stringify(store, null, 2)], `On watching ${today()}.json`, {type: 'application/json'}))) savedAt = Math.max(savedAt, rev) }
for (const b of $$('.save-all')) b.onclick = saveAll
// The old words thin out and are gone; the evening itself can still be compared until the page closes.
$('.fresh').onclick = async () => {
  save(); if (!calm.matches && filled(now)) { strip.classList.add('gone'); await new Promise(r => setTimeout(r, 1500)); strip.classList.remove('gone') }
  now = empty(); draw(); go('write')
}
// A page brought back by the Back button would still hold the words.
addEventListener('pageshow', e => { if (e.persisted) { store.evenings.length = 0; now = empty(); edits = savedAt = 0; $('.print').textContent = ''; draw(); route() } })
let stayTimer = 0
window.wvUnsaved = unsaved   // the site frame asks before it moves (js/nav-frame.js)
addEventListener('beforeunload', e => {
  if (!unsaved()) return
  e.preventDefault(); e.returnValue = ''
  clearTimeout(stayTimer)
  stayTimer = setTimeout(() => dispatchEvent(new Event('wv-address')), 1000)
})
addEventListener('pagehide', () => clearTimeout(stayTimer))
async function loadSaved(ev) {
  const f = ev.target.files?.[0]
  if (!f) return
  const onWrite = Boolean(ev.target.closest('#write'))
  try {
    if (f.size > 2 * 1024 * 1024) throw 0
    const data = JSON.parse(await f.text())
    if (!Array.isArray(data?.evenings)) throw 0
    const list = data.evenings.filter(sound).map(tidy)
    if (!list.length) throw 0
    if (!hasWords()) savedAt = edits
    save()
    let opened = null
    for (const e of list) {
      const own = store.evenings.find(x => x.id === e.id)
      if (!own) { store.evenings.push(e); opened = e }
      else if (sameEvening(own, e)) opened = own
      else { e.id = freshId(); store.evenings.push(e); opened = e }
    }
    if (onWrite) { now = opened; draw(); go('write') }   // up to the evening just opened
    else { if (!filled(now)) now = opened || now; draw(); compare() }
  } catch { alert('This file could not be read.') }
  ev.target.value = ''
}
for (const i of $$('.load input')) i.onchange = loadSaved
let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (!$('#write').hidden) { resize(); last_() } else if (!$('#change').hidden) compare() }, 120) })
const route = () => go(location.hash === '#print' ? 'paper' : 'write')
document.fonts.load('835 20px Inter').then(() => { draw(); route(); addEventListener('hashchange', route) })

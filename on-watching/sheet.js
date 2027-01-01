// One drawing for paper, poster and screen. Units are millimetres of an A6 panel, 105 by 148.5.
export const W = 105, H = 148.5
const M = 7.5, COL = 23.5, ROW = 22.417, GAP = 4
export const box = ([c, r, cs, rs]) => ({x: M + (c - 1) * COL, y: M + (r - 1) * ROW, w: cs * COL - GAP, h: rs * ROW - GAP})

const FEEL = {id: 'feel', q: 'How do you feel tonight?', again: true}
const MIND = {id: 'mind', q: 'What does this work bring to mind?', again: true, big: true}
// The two questions that return keep their words and their place.
export const panels = [
  {id: 'before', name: 'Before', weight: 835, fields: [
    {...FEEL, help: 'What pace would suit you?', at: [1, 2.6, 2, 1.9]},
    {id: 'drew', q: 'What first drew you to it?', help: 'What are you hoping for?', at: [3, 2.6, 2, 1.9]},
    {...MIND, help: 'Write as large as you like. Any box may stay empty.', at: [1, 4.5, 4, 2.5]}]},
  {id: 'interval', name: 'Interval', weight: 835, note: 'In the pause, or afterwards.', fields: [
    {id: 'mood', q: 'What mood runs through the work?', help: 'What gives it that air?', big: true, at: [1, 2.6, 4, 2]},
    {id: 'place', q: 'What does this place add?', help: 'From here, what stands out?', at: [1, 4.6, 2, 2.4]},
    {id: 'close', q: 'How close do you feel to the artists?', help: 'Which of their choices gives you that feeling?', at: [3, 4.6, 2, 2.4]}]},
  {id: 'after', name: 'After', weight: 835, note: 'A word is enough.', fields: [
    {...FEEL, help: 'How does that sit with the mood of the work?', at: [1, 2.6, 2, 1.9]},
    {id: 'ten', q: 'What could you return to ten more times?', help: 'What sort of pleasure is in it?', at: [3, 2.6, 2, 1.9]},
    {...MIND, help: 'What do the two have in common?', at: [1, 4.5, 4, 2.5]}]},
  {id: 'later', name: 'Later', weight: 835, note: 'Tomorrow, in a month, whenever you like.', fields: [
    {...FEEL, help: 'What kind of art would suit you now?', at: [1, 2.6, 2, 1.9]},
    {id: 'hint', q: 'Where else do you catch a hint of it?', help: 'In a phrase, a street, the pace of a day?', at: [3, 2.6, 2, 1.9]},
    {...MIND, help: 'What connects them this time?', at: [1, 4.5, 4, 2.5]}]}
]
export const further = [
  {id: 'about', q: 'What is this work about for you now?', help: 'What would you call it?'},
  {id: 'answers', q: 'What seems to answer what?', help: 'The music and a step, the light and a voice. Where do two things keep their own time?'},
  {id: 'here', q: 'What belongs especially to here and now?', help: 'How did the pace of the place enter the work?'},
  {id: 'admire', q: 'What did you admire?', help: 'And what drew you close?'},
  {id: 'artists', q: 'The same work, another artist. What stayed the same?', help: 'What did each of them make possible?'},
  {id: 'seek', q: 'What do you keep coming back for?', help: 'Where else have you found it?'}
]
export const strips = {before: [['title', 'Title', 1, 2], ['date', 'Date', 3, 1], ['place', 'Place', 4, 1]], later: [['later', 'Date', 1, 2]]}

const pen = document.createElement('canvas').getContext('2d')
const PT = .3528
// Inter has a cut for display and a cut for text; measure and print with the same one.
const DISPLAY = 5
function wide(s, size, weight, track) { const px = size > DISPLAY ? 100 : 14; pen.font = `${weight} ${px}px Inter`; return (pen.measureText(s).width / px + track * s.length) * size }
function wrap(text, size, weight, track, w) {
  const out = []
  for (const para of text.split('\n')) {
    let line = ''
    for (let word of para.split(/ +/)) {
      while (wide(word, size, weight, track) > w && word.length > 1) {
        let n = word.length - 1
        while (n > 1 && wide(word.slice(0, n), size, weight, track) > w) n--
        if (line) { out.push(line); line = '' }
        out.push(word.slice(0, n)); word = word.slice(n)
      }
      const next = line ? line + ' ' + word : word
      if (line && wide(next, size, weight, track) > w) { out.push(line); line = word } else line = next
    }
    out.push(line)
  }
  return out
}
// The largest setting that keeps whole words and fits the box.
export function fit(text, w, h, top, low) {
  const longest = Math.max(...text.split(/\s+/).map(x => wide(x, 10, 835, -.043) / 10), .01)
  const lead = s => s > 7 ? .98 : 1.2
  let a = low, b = Math.max(low, Math.min(top, w * .985 / longest))
  const good = s => wrap(text, s, 835, -.043, w).length * s * lead(s) <= h
  if (good(b)) a = b
  else for (let i = 0; i < 18; i++) { const m = (a + b) / 2; if (good(m)) a = m; else b = m }
  return {size: a, lead: lead(a), lines: wrap(text, a, 835, -.043, w), over: !good(a)}
}

const say = (list, text, x, y, size, weight, more = {}) => list.push({t: text, x, y, size, weight, track: size > DISPLAY ? -.043 : -.012, ...more})
function block(list, text, x, y, w, pt, weight, up = false) {
  const size = pt * PT, lead = size * 1.2, count = wrap(text, size, weight, -.012, w).length
  // Even lines, so that no single word is left alone on the last one.
  let narrow = w
  if (count > 1) while (narrow > w * .5 && wrap(text, size, weight, -.012, narrow - .5).length === count) narrow -= .5
  const lines = wrap(text, size, weight, -.012, narrow)
  const from = up ? y - (lines.length - 1) * lead : y
  lines.forEach((s, i) => say(list, s, x, from + i * lead, size, weight))
  return lines.length * lead
}
function field(list, f, b, text) {
  const line = f.again ? .7 : .25, pad = 2.6
  list.push({r: 1, ...b, line})
  const pt = f.big ? 11.5 : 9.5
  const head = block(list, f.q, b.x + pad, b.y + pad + pt * PT * .76, b.w - 2 * pad, pt, 680)
  const low = f.help ? wrap(f.help, 8.4 * PT, 420, -.012, b.w - 2 * pad).length * 8.4 * PT * 1.2 : 0
  if (f.help) block(list, f.help, b.x + pad, b.y + b.h - pad, b.w - 2 * pad, 8.4, 420, true)
  if (text) {
    const y = b.y + pad + head + 1.6, h = b.y + b.h - pad - low - 1.4 - y
    const set = fit(text, b.w - 2 * pad, h, f.big ? 34 : 15, 2.5), step = set.size * set.lead
    const room = Math.max(1, Math.floor(h / step + .01)), lines = set.lines.slice(0, room)
    if (set.lines.length > room) lines[room - 1] = lines[room - 1].replace(/.{0,2}$/, '…')
    lines.forEach((s, i) => list.push({t: s, x: b.x + pad, y: y + set.size * .78 + i * step, size: set.size, weight: set.size > 5 ? 835 : 480, track: set.size > 5 ? -.043 : -.012, mine: true}))
  }
}
export const nice = iso => iso ? new Date(iso.length === 10 ? iso + 'T12:00' : iso).toLocaleDateString('en-GB', {day: 'numeric', month: 'long', year: 'numeric'}) : ''
const short = iso => iso ? iso.slice(0, 10).split('-').reverse().join('.') : ''

export function panel(p, e) {
  const list = []
  say(list, p.name, M - .9, M + 16.2, 22.3, p.weight)
  const strip = box([1, 2, 4, .6]), cells = strips[p.id] || []
  for (const [key, label, c, cs] of cells) {
    const b = box([c, 2, cs, .6])
    list.push({l: 1, x: b.x, y: b.y + b.h, w: b.w, line: .25})
    say(list, label, b.x, b.y + 2.2, 7.8 * PT, 420)
    const v = e ? key === 'date' ? short(e.date) : key === 'later' ? short(e.notes['later.mind']?.at || e.notes['later.feel']?.at) : e[key] : ''
    if (v) { const s = fit(v, b.w, 5.4, 4.4, 1.8); say(list, s.lines[0], b.x, b.y + b.h - 1.5, s.size, 650, {mine: true}) }
  }
  if (p.note) {
    const x = p.id === 'later' ? box([3, 2, 2, .6]).x : strip.x
    block(list, p.note, x, strip.y + strip.h - 1.5, p.id === 'later' ? 43 : 90, 8.5, 420, true)
  }
  for (const f of p.fields) field(list, f, box(f.at), e?.notes[`${p.id}.${f.id}`]?.text)
  say(list, `On watching, ${panels.indexOf(p) + 1} of ${panels.length}. Sinaida Krivchenko, wilis-veil.sinaida.eu`, M, 143.2, 7.4 * PT, 420)
  return list
}
const place = (list, dx, dy, turn = false) => list.map(i => ({...i, dx, dy, turn}))
// Printed on one side: the inside pages stand on their heads until the sheet is folded.
export const folded = e => {
  const [b, i, a, l] = panels.map(p => panel(p, e))
  return [...place(a, 0, 0, true), ...place(i, W, 0, true), ...place(l, 0, H), ...place(b, W, H)]
}
export const poster = e => panels.flatMap((p, n) => place(panel(p, e), n % 2 * W, (n >> 1) * H))

export function two(a, b) {
  const list = [], X = c => 10 + (c - 1) * 48.5, w = 92.5
  say(list, 'Two', 8.7, 36, 34, 835); say(list, 'evenings', 200, 58, 34, 835, {right: true})
  const half = (e, c) => [['Title', e?.title, 0, 44], ['Date', short(e?.date), 48.5, 44]].forEach(([label, v, dx, cw]) => {
    list.push({l: 1, x: X(c) + dx, y: 78, w: cw, line: .25}); say(list, label, X(c) + dx, 69, 7.8 * PT, 420)
    if (v) { const s = fit(v, cw, 6, 5, 1.8); say(list, s.lines[0], X(c) + dx, 76.4, s.size, 650, {mine: true}) }
  })
  half(a, 1); half(b, 3)
  const rows = [[{...MIND, help: ''}, 82, 50, 'after.mind'], [{id: 'mood', q: 'What mood runs through the work?'}, 136, 34, 'interval.mood'], [{id: 'close', q: 'How close do you feel to the artists?'}, 174, 34, 'interval.close']]
  for (const [f, y, h, key] of rows) [[a, 1], [b, 3]].forEach(([e, c]) => field(list, f, {x: X(c), y, w, h}, e?.notes[key]?.text))
  field(list, {q: 'What stayed the same?', help: 'The work, the place, the hour, you.'}, {x: 10, y: 212, w, h: 68}, '')
  field(list, {q: 'What did each evening make possible?', help: 'With one, and with the other.', again: true}, {x: X(3), y: 212, w, h: 68}, '')
  say(list, 'On watching. Sinaida Krivchenko, Wili’s Veil, wilis-veil.sinaida.eu', 10, 288, 7.4 * PT, 420)
  return place(list, 0, 0)
}

const esc = s => s.replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'})[c])
export function svg(list, view = [0, 0, 2 * W, 2 * H]) {
  const n = v => +v.toFixed(3)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view.join(' ')}" font-family="Inter" fill="currentColor">` + list.map(i => {
    const move = `transform="translate(${n(i.dx + (i.turn ? W : 0))} ${n(i.dy + (i.turn ? H : 0))})${i.turn ? ' rotate(180)' : ''}"`
    if (i.r) return `<rect ${move} x="${n(i.x + i.line / 2)}" y="${n(i.y + i.line / 2)}" width="${n(i.w - i.line)}" height="${n(i.h - i.line)}" fill="none" stroke="currentColor" stroke-width="${i.line}"/>`
    if (i.l) return `<path ${move} d="M${n(i.x)} ${n(i.y)}h${n(i.w)}" stroke="currentColor" stroke-width="${i.line}"/>`
    return `<text ${move} x="${n(i.x)}" y="${n(i.y)}" font-size="${n(i.size)}" font-weight="${i.weight}" letter-spacing="${n(i.track * i.size)}" style="font-variation-settings:'opsz' ${i.size > DISPLAY ? 32 : 14}"${i.right ? ' text-anchor="end"' : ''}>${esc(i.t)}</text>`
  }).join('') + '</svg>'
}
export function picture(list, px = 10) {
  const c = document.createElement('canvas'); c.width = 2 * W * px; c.height = 2 * H * px
  const g = c.getContext('2d'); g.scale(px, px); g.fillStyle = '#000'; g.fillRect(0, 0, 2 * W, 2 * H)
  for (const i of list) {
    g.save(); g.translate(i.dx, i.dy); const k = 1 / px; g.fillStyle = g.strokeStyle = i.mine ? '#fff' : '#c3d0dd'; g.lineWidth = i.line || 0
    if (i.r) g.strokeRect(i.x + i.line / 2, i.y + i.line / 2, i.w - i.line, i.h - i.line)
    else if (i.l) g.fillRect(i.x, i.y - i.line / 2, i.w, i.line)
    else { g.translate(i.x, i.y); g.scale(k, k); g.font = `${i.weight} ${i.size * px}px Inter`; if ('letterSpacing' in g) g.letterSpacing = i.track * i.size * px + 'px'; g.fillText(i.t, 0, 0) }
    g.restore()
  }
  return c
}

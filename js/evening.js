import { PRODUCTIONS, byYear } from './productions.js';
const TIMELINE = PRODUCTIONS.slice().sort(byYear);

// Questions for each staging, grounded in the accounts and sources in Versions.
// The general production summaries sometimes give away the ending.
const productions = {
  coralli: [
    'Two cottages face the village. Keep an eye on the doors. Who goes in, who comes out and who is watching?',
    'In the printed libretto Giselle points Albrecht towards Bathilde at dawn. Who had the last word in the performance you saw?',
  ],
  petipa: [
    'Petipa enlarged the dances for the Wilis. Choose one dancer at the end of a line. Where does she go as the pattern changes?',
    'Did you see the Wilis as individual women or as one body? When did you first feel the pull of the group?',
  ],
  fokine: [
    'Alexandre Benois designed both scenery and costumes. Look for a colour that travels from the painted set onto a moving body.',
    'The Ballets Russes brought Giselle back to Paris from St Petersburg. Which image from the production would you take on tour?',
  ],
  lifar: [
    'Try watching Albrecht as the central figure. Which gesture would you choose for his portrait?',
    'Lifar wanted Albert to die for love. How does changing his fate shift the weight of the last scene away from Giselle?',
  ],
  alonso: [
    'In the Cuban film, look for a moment when you sympathise with Hilarion. What is he doing while others dance?',
    'Alonso and her collaborators reconsidered the gamekeeper’s jealousy. Did you find yourself taking his side? When?',
  ],
  skeaping: [
    'Listen for the fugue Skeaping restored. A musical idea sets off and another voice follows. Can you see that pursuit on stage?',
    'Think back to the fugue for the Wilis. Did the entrances of the different musical voices change how you saw the group?',
  ],
  ek: [
    'Watch how Giselle’s bare feet meet the ground. What do you learn about her before anyone approaches?',
    'In Ek’s second act a chief nurse stands in for a queen. When did an act of care look like an exercise of power?',
  ],
  dth: [
    'In Louisiana, watch the space around Giselle Lanaux and Albert Monet-Cloutier. Who is at ease on the veranda?',
    'In the filmed production Albert comes by boat to Giselle’s tomb. How does that journey prepare you for his solitude?',
  ],
  wright: [
    'Look into the distance in John Macfarlane’s sets. Where does the painted landscape give way to the space the dancers occupy?',
    'Recall one colour in the village and one in the moonlit graveyard. Where did the change of mood begin for you?',
  ],
  pob: [
    'This staging marked 150 years since Giselle opened in Paris. Look for the smallest gesture that carries a whole conversation.',
    'Which gesture from the village did you recognise in the forest? What had it come to mean by then?',
  ],
  eifman: [
    'Red Giselle follows the ballerina Olga Spessivtseva. Look for the instant when a dancer begins to inhabit a role.',
    'Where did the life of the ballerina seem to cross into the ballet she danced? What helped you tell them apart again?',
  ],
  dawson: [
    'How do you pick a figure out against Arne Walther’s white first act? Try watching the outline of an arm.',
    'What did the great black moon do to your sense of scale? Whose movement do you remember against it?',
  ],
  pnb: [
    'Peter Boal worked with two dance historians. Watch the hands for a gesture that tells you something the steps leave unsaid.',
    'The grave in Seattle has no cross. Where did you look for a place of safety? Did anyone reach it?',
  ],
  khan: [
    'Look at the handprints on Tim Yip’s wall. When the workers press against it, where do you see the strain in their bodies?',
    'Recall the factory workers as Wilis. Which movement from their working lives took on a different force after death?',
  ],
  masilo: [
    'Listen for the voices among the strings and percussion. Which part of a dancer’s body seems to answer them first?',
    'Masilo’s Giselle refuses to forgive Albrecht. Was there a moment when you knew what she would choose?',
  ],
  ratmansky: [
    'Ratmansky worked from early dance notations. Look for a touch of mischief in Giselle. Who is in on the joke?',
    'Which moment of play in the first act made the strongest impression when you thought back from the end?',
  ],
  inger: [
    'The Paris Opéra announcement pairs a free spirit with an observer. Watch Giselle and Bathilde. Who notices a change first?',
    'The announcement puts two women at the centre. If Bathilde told the story, which moment would she begin with?',
  ],
};

const interests = {
  gesture: [
    'Follow a hand held out between two people. How long does the other person take to answer?',
    'Try repeating one gesture. What happens to its meaning if you do it more slowly?',
  ],
  music: [
    'Catch a tune you could hum. When it returns, is the same person on stage?',
    'Was there a sound you recognised before you knew why? What came back with it?',
  ],
  ensemble: [
    'Choose a dancer at the edge of a group. Watch for the first sign that everyone is about to move.',
    'Remember one dancer breaking away from the others. What did it cost them to do it?',
  ],
  design: [
    'Look at the floor beneath a dancer. Which way does the shadow fall? Notice when the light shifts.',
    'Picture the empty stage. Which object or patch of light would tell you where you were?',
  ],
};

const page = document.querySelector('.ed-evening');
const form = page.querySelector('.ev-form');
const sheet = page.querySelector('.ev-bill');
const status = page.querySelector('.ev-status');
const record = page.querySelector('[data-ev-record]');
const reflect = page.querySelector('[data-ev-reflect]');
const fields = form.elements;
const part = name => sheet.querySelector(`[data-ev="${name}"]`);
const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

function productionName(v) {
  return `${v.name} · ${v.year}${v.status ? ' (announced)' : ''}`;
}

for (const v of TIMELINE) {
  fields.production.add(new Option(productionName(v), v.id));
}

function setDetails() {
  status.textContent = '';
  const day = fields.date.valueAsDate;
  const venue = fields.venue.value.trim();
  part('date').textContent = day ? date.format(day) : 'Performance date';
  part('date').classList.toggle('is-blank', !day);
  part('venue').textContent = venue || 'Venue';
  part('venue').classList.toggle('is-blank', !venue);
  part('cast').textContent = fields.cast.value.trim();
  part('notes').textContent = fields.notes.value.trim();
  // Keep the cast on separate lines unless line breaks would fill the sheet.
  const breaks = (fields.cast.value + fields.notes.value).split('\n').length - 1;
  sheet.classList.toggle('ev-compact', breaks > 6);
}

function compose() {
  const v = TIMELINE.find(item => item.id === fields.production.value);
  const after = fields.edition.value === 'after';
  const side = after ? 1 : 0;
  page.querySelector('.ev-selected').textContent = productionName(v);
  page.querySelector('.ev-location').textContent = [v.place, v.status].filter(Boolean).join(' · ');
  record.href = `text.html#v-${v.id}`;
  record.textContent = `${v.name} · Production and sources`;
  part('prefix').textContent = v.id === 'eifman' ? 'Red ' : v.id === 'dth' ? 'Creole ' : '';
  part('staging').textContent = productionName(v);
  part('company').textContent = v.place;
  part('edition').textContent = after ? 'After-show' : 'Spoiler-free';
  part('heading').textContent = after ? 'Looking back' : 'What to watch';
  part('cue').textContent = (productions[v.id] || productions.coralli)[side];
  const selection = part('interests');
  selection.replaceChildren();
  for (const box of fields.interest) {
    if (!box.checked) continue;
    const topic = document.createElement('dt');
    const question = document.createElement('dd');
    topic.textContent = box.labels[0].textContent;
    question.textContent = interests[box.value][side];
    selection.append(topic, question);
  }
  selection.hidden = !selection.childElementCount;
  setDetails();
}

form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', event => {
  if (event.target.matches('select, [type="radio"], [type="checkbox"]')) compose();
  else setDetails();
});
reflect.addEventListener('click', () => {
  fields.edition.value = 'after';
  compose();
  fields.notes.focus({ preventScroll: true });
  fields.notes.scrollIntoView({ block: 'center' });
});
page.querySelector('[data-ev-print]').addEventListener('click', () => window.print());

// Export only the rendered paper. No script, form, storage or remote dependencies.
async function asset(url) {
  const response = await fetch(url, { cache: 'force-cache' });
  if (!response.ok || response.headers.get('content-type')?.includes('text/html')) {
    throw new Error('Missing programme asset');
  }
  return response;
}

async function dataURL(url) {
  const blob = await (await asset(url)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

async function download() {
  const copy = document.implementation.createHTMLDocument();
  copy.documentElement.lang = 'en';
  copy.head.innerHTML = '<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">';
  copy.title = `${sheet.querySelector('.ev-name').textContent} · ${part('staging').textContent} · Wili’s Veil`;
  copy.body.className = 'ev-saved';
  const main = copy.createElement('main');
  const paper = copy.importNode(sheet, true);
  for (const heading of paper.querySelectorAll('h3')) {
    const level = copy.createElement(heading.classList.contains('ev-name') ? 'h1' : 'h2');
    level.className = heading.className;
    level.append(...heading.childNodes);
    heading.replaceWith(level);
  }
  const instructions = copy.createElement('p');
  instructions.textContent = 'Print one side in landscape. Fold the left third over the middle, then tuck both behind the cover.';
  main.append(paper, instructions);
  copy.body.append(main);

  const css = [...document.styleSheets].find(item => item.href && new URL(item.href).pathname.endsWith('/css/evening.css'));
  const style = copy.createElement('style');
  style.textContent = [...css.cssRules].map(rule => rule.cssText)
    .filter(rule => /\.ev-(bill|saved)|^@page/.test(rule)).join('\n');
  copy.head.append(style);

  const image = paper.querySelector('img');
  const [portrait, font, licence] = await Promise.all([
    dataURL(sheet.querySelector('img').src).catch(() => null),
    dataURL(new URL('../fonts/Inter-var.woff2', import.meta.url)).catch(() => null),
    asset(new URL('../fonts/OFL-inter.txt', import.meta.url)).then(r => r.text()).catch(() => null),
  ]);
  if (portrait) image.src = portrait;
  else paper.querySelector('.ev-portrait').remove();
  if (font && licence) {
    style.textContent += `\n@font-face { font-family: Inter; font-weight: 100 900; src: url("${font}") format("woff2"); }`;
    copy.head.append(copy.createComment(licence));
  }

  const html = '<!doctype html>\n' + copy.documentElement.outerHTML;
  const file = new Blob([html], { type: 'text/html;charset=utf-8' });
  const link = document.createElement('a');
  link.download = 'giselle-programme.html';
  link.href = URL.createObjectURL(file);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
  status.textContent = portrait ? 'Your HTML copy is ready to read offline.' : 'The cover image was unavailable. The text is saved in your HTML copy.';
}

page.querySelector('[data-ev-save]').addEventListener('click', async event => {
  const button = event.currentTarget;
  if (button.getAttribute('aria-disabled') === 'true') return;
  button.setAttribute('aria-disabled', 'true');
  status.textContent = 'Preparing your copy…';
  try {
    await download();
  } catch {
    status.textContent = 'Couldn’t save this copy. Try again or choose Print programme and save as PDF.';
  } finally {
    button.removeAttribute('aria-disabled');
  }
});

compose();
page.querySelector('.ev-fallback').hidden = true;
form.hidden = reflect.hidden = page.querySelector('.ev-actions').hidden = false;

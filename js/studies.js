// The text and illustrated editions share the same copy, headings and permalinks.
import { khanStudy } from './khan-study.js';
import { ingerStudy } from './inger-study.js';
import { contemporaryStudy } from './contemporary-study.js';
import { rareStages } from './rare-stages.js';
import { rehearsal } from './rehearsal.js';

const plain = (s) => s.replace(/<[^>]+>/g, '');
function study(id, markup, label, question, next, destination, owner = 'versions') {
  const match = markup.trim().match(/^<h2>(.+?)<\/h2>([\s\S]+)$/);
  if (!match) throw new Error('Missing study title for ' + id);
  const [, heading, body] = match;
  const [intro, ...parts] = body.split(/(?=<h3 )/);
  const kids = parts.map((part) => {
    const m = part.match(/^<h3 id="([a-z0-9-]+)">(.+?)<\/h3>/);
    if (!m) throw new Error('Unlinked heading in ' + id);
    return { id: m[1], title: plain(m[2]), html: part.trim() };
  });
  if (!kids.length) throw new Error('No sections in ' + id);
  return { id, title: plain(heading), heading, intro, body, kids, label, question, next, destination, owner };
}
export const studies = [
  study('khan', khanStudy, 'Akram Khan', 'The factory has closed. Bathilde still has her dress.', 'Open the 2016 production', '#v-khan'),
  study('inger', ingerStudy, 'Johan Inger', 'What can Bathilde see? Paris, announced for 2027', 'Open the 2027 announcement', '#v-inger'),
  study('modern', contemporaryStudy, 'Ek, Harlem and Masilo', 'Who has the power to make someone dance?', 'Compare the settings', '#compare-where'),
  study('retellings', rareStages, 'Seven retellings', 'In Tokyo, one woman takes both sides in the battle for Albrecht.', 'Find scholarship on retellings', 'sources.html#reading-versions'),
  study('rehearsal', rehearsal, 'Dancers in rehearsal', 'Interviews on mime, madness and weight', 'Return to the first Giselles', '#grisi-1841', 'giselles'),
];

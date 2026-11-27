// The word rules shared by the search index builder (tools/build-search.mjs) and the search itself, so a query is
// cut into words exactly as the texts were.
export const EN_STOP = new Set(('a an the of in on at to and or for about with from by as is are was were be been being it its this that these those he she his her him they them their we you your i not no but if so than then there here which who whom whose what when where why how all any each more most other some such only own same too very can could would should will shall may might must do does did done has have had into over under again once also just one two upon after before while between through during out up down off both few nor ever')
  .split(' '));
// A light English stemmer: plural, past and -ing forms fold onto one stem ("dancers", "danced", "dancing" → "danc").
export function stem(w) {
  if (w.length <= 3) return w;
  w = w.replace(/’s$|'s$/, '');
  if (/ies$/.test(w) && w.length > 4) return w.slice(0, -3) + 'y';
  if (/(ss|us|is)$/.test(w)) return w;
  w = w.replace(/(ing|edly|ed|es|s|ly)$/, '');
  return w.length >= 3 ? w.replace(/e$/, '') : w;
}
export function words(text) {
  return text.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’']/g, '’')
    .split(/[^a-z0-9’]+/).filter((w) => w.length > 2 && !EN_STOP.has(w)).map(stem).filter((w) => w.length > 2);
}
// Je suis le spectre d'une rose que tu portais hier au bal.

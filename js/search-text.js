// Fold Latin accents and apostrophes consistently in the guide, reading list and glossary.
export function fold(value) {
  return value.normalize('NFKD').toLowerCase()
    .replace(/(\p{Script=Latin})\p{M}+/gu, '$1').normalize('NFC')
    .replace(/[’‘']/g, '').replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim();
}

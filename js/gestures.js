// The text, links and both readings of each gesture remain available without script.
import { horizontalStrip } from './horizontal-strip.js';

const page = document.querySelector('.ed-gestures');

if (page) {
  const view = page.querySelector('.ge-print');
  const views = page.querySelectorAll('[data-view]');
  for (const button of views) {
    button.addEventListener('click', () => {
      view.dataset.view = button.dataset.view;
      for (const choice of views) choice.setAttribute('aria-pressed', String(choice === button));
    });
  }
  page.querySelector('.ge-plate .ge-switch').hidden = false;

  // A reader may still open just one note. A mixed set clears the preset.
  const groups = [...page.querySelectorAll('.ge-study')].map(section => section.querySelectorAll('details'));
  const presets = page.querySelectorAll('[data-depth]');
  const syncDepth = () => {
    for (const preset of presets) {
      const depth = Number(preset.dataset.depth);
      const matches = groups.every(notes => [...notes].every((note, i) => note.open === (i < depth)));
      preset.setAttribute('aria-pressed', String(matches));
    }
  };
  for (const preset of presets) {
    preset.addEventListener('click', () => {
      const depth = Number(preset.dataset.depth);
      for (const notes of groups) notes.forEach((note, i) => { note.open = i < depth; });
      syncDepth();
    });
  }
  for (const notes of groups) notes.forEach(note => note.addEventListener('toggle', syncDepth));
  syncDepth();
  page.querySelector('.ge-level').hidden = false;

  horizontalStrip(page.querySelector('.ge-track'), page.querySelector('.ge-arrows'));
}

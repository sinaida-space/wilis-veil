import { plates } from './plates.js';
import { relief } from './relief.js';

const windows = {
  vendanges: { edge: .78, isolate: [.015,.114] },
  duet: { edge: .82, isolate: [.738,.82] },
  grave: { edge: .69, isolate: [.18,.315] },
  willy: { edge: .49, tint: [.88,.93,1] },
  glade: { ratio: 1, detail: [.51,.5,.61], edge: 0, tint: [1,.73,.4] },
};
for (const host of document.querySelectorAll('[data-relief]')) {
  const name = host.dataset.relief;
  const settings = { ...plates[name], ...windows[name] };
  // The flying figure and the stage mechanism share Challamel’s cut line.
  // Leave the entire sheet available in the comparison viewer.
  const contour = host.querySelector('#pr-silhouette path');
  if (contour) settings.outline = new Path2D(contour.getAttribute('d'));
  const sleeve = name === 'glade';
  const picture = relief(host, { passive: sleeve });
  function focus() {
    if (sleeve && host.getAttribute('aria-hidden') === 'true') return picture.show(null);
    if (host.dataset.view === 'print') return picture.show(null);
    picture.show(host.dataset.view === 'hands' ?
      { ...settings, detail: [.556,.324,.195], edge: .51 } : settings);
  }
  new MutationObserver(focus).observe(host, { attributes: true, attributeFilter: ['data-view', 'aria-hidden'] });
  focus();
}

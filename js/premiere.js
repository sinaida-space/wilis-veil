// A night in 1841. All three exhibits start out as readable, stationary pages.
import { horizontalStrip } from './horizontal-strip.js';

const root = document.querySelector('.ed-premiere');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

function readout(range, description) {
  const percent = range.value + '%';
  range.labels[0].parentElement.querySelector('output').value = percent;
  range.setAttribute('aria-valuetext', description || percent);
}

// Coordinates in the SVG section are schematic. The carriage and trap can be
// inspected independently of the three compositional presets.
function machinery() {
  const stage = root.querySelector('.pr-theatre');
  const desk = stage.querySelector('.pr-desk');
  const find = name => stage.querySelector(name);
  const gas = find('#pr-gas');
  const fly = find('#pr-fly');
  const lift = find('#pr-lift');
  const cues = {
    village: [95, 0, 0, 'Act I · The village comes down. The figures wait out of sight of the audience.'],
    moon: [42, 36, 100, 'Act II · A moonlit glade. One figure rises from the cellar. Another crosses above her.'],
    dawn: [84, 100, 0, 'Act II · First light reaches the grave. The Wilis disappear.'],
  };
  function render() {
    const light = gas.valueAsNumber / 100;
    const crossing = fly.valueAsNumber / 100;
    const below = 1 - lift.valueAsNumber / 100;
    stage.style.setProperty('--pr-gas', light);
    stage.style.setProperty('--pr-level', .1 + .9 * light);
    const top = 260 - Math.sin(Math.PI * crossing) * 78;
    find('.pr-flight').setAttribute('transform', 'translate(' + (716 - crossing * 672) + ' 0)');
    find('.pr-air').setAttribute('transform', 'translate(-84 ' + top + ') scale(.165)');
    find('.pr-lines').setAttribute('transform', 'translate(0 222) scale(1 ' + ((top + 80 - 222) / 48) + ') translate(0 -222)');
    find('.pr-trap').setAttribute('transform', 'translate(0 ' + (92 * below) + ')');
    readout(gas, gas.value + '% brightness');
    readout(fly, crossing === 0 ? 'Offstage right of the picture' : crossing === 1 ? 'Offstage left of the picture' : fly.value + '% across, moving from right to left');
    readout(lift, below === 0 ? 'At stage level' : below === 1 ? 'In the cellar' : lift.value + '% raised');
  }
  function change(scene) {
    const [lamps, flight, height, note] = cues[scene];
    stage.classList.add('is-changing');
    stage.dataset.scene = scene;
    gas.value = lamps;
    fly.value = flight;
    lift.value = height;
    find('.pr-cue').textContent = note;
    render();
  }
  for (const scene of desk.querySelectorAll('input[type="radio"]')) {
    scene.addEventListener('change', () => change(scene.value));
  }
  for (const control of [gas, fly, lift]) {
    control.addEventListener('input', () => {
      stage.classList.remove('is-changing');
      find('.pr-cue').textContent = 'Your settings · Choose another scene to recall its lighting and movement.';
      render();
    });
  }
  find('.pr-still').hidden = true;
  desk.hidden = false;
  change(find('input:checked').value);
}

// Print only once, then move the four transparent impressions in CSS. The
// Marigold map stores inverse depth, with the brightest marks nearest us.
function impressions(source, map) {
  const width = Math.min(960, Math.max(640, Math.round(innerWidth * 1.4)));
  const height = Math.round(width * source.naturalHeight / source.naturalWidth);
  function plate() {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext('2d');
  }
  const master = plate();
  function sample(image) {
    master.drawImage(image, 0, 0, width, height);
    return master.getImageData(0, 0, width, height).data;
  }
  const tone = sample(source);
  const depth = sample(map);
  const sheets = Array.from({ length: 4 }, plate);
  const prints = sheets.map(context => context.createImageData(width, height));
  const ink = getComputedStyle(root).getPropertyValue('--paper').trim();
  const paperRGB = [1, 3, 5].map(i => parseInt(ink.slice(i, i + 2), 16));

  // A staggered screen gives the lithographer’s fine shading a tooth on black.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const d = depth[i];
      const out = prints[d < 54 ? 0 : d < 114 ? 1 : d < 168 ? 2 : 3].data;
      const light = tone[i] * .3 + tone[i + 1] * .6 + tone[i + 2] * .1;
      const dot = (x + (y % 4 < 2 ? 0 : 1)) % 3 === 0 && y % 2 === 0;
      const value = (light - 42) * 1.7 * (dot ? .35 : 1);
      out[i] = paperRGB[0];
      out[i + 1] = paperRGB[1];
      out[i + 2] = paperRGB[2];
      out[i + 3] = value;
    }
  }
  return sheets.map((sheet, i) => {
    sheet.putImageData(prints[i], 0, 0);
    return sheet.canvas;
  });
}

async function lithograph() {
  const frame = root.querySelector('.pr-art');
  const source = frame.querySelector('img');
  const depth = new Image();
  depth.src = 'assets/acts/act-waltz-1844-depth-hq.webp';
  source.loading = 'eager';
  await Promise.all([source.decode(), depth.decode()]);
  const layers = impressions(source, depth);
  const controls = root.querySelector('.pr-spread');
  const spread = controls.querySelector('input');
  const split = controls.querySelector('.pr-split');
  const colour = controls.querySelector('.pr-original');
  frame.querySelector('.pr-planes').append(...layers);

  function showOriginal(on) {
    frame.classList.toggle('is-colour', on);
    colour.setAttribute('aria-pressed', String(on));
  }
  function draw(animate = false) {
    const amount = spread.valueAsNumber / 100;
    frame.classList.toggle('is-opening', animate);
    showOriginal(false);
    layers.forEach((sheet, i) => {
      const z = (i - 1.5) / 1.5;
      const scale = 1 - amount * (.31 - z * .085);
      sheet.style.setProperty('--pr-z', z * amount);
      sheet.style.transform =
        'translate(' + (amount * z * 34) + '%, ' + (amount * z * 8) + '%) ' +
        'skewY(' + (-12 * amount) + 'deg) scale(' + (scale * (1 - .34 * amount)) + ', ' + scale + ')';
      sheet.style.outline = '1px solid rgb(227 237 247 / ' + (amount * .65) + ')';
    });
    readout(spread, !amount ? 'Flat print' : amount === 1 ? 'Fully open' : spread.value + '% open');
    split.textContent = amount > .5 ? 'Close layers' : 'Open fully';
  }
  spread.addEventListener('input', () => draw());
  split.addEventListener('click', () => {
    spread.value = spread.valueAsNumber > 50 ? 0 : 100;
    draw(true);
  });
  colour.addEventListener('click', () => showOriginal(!frame.classList.contains('is-colour')));

  let drag;
  frame.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    frame.setPointerCapture(event.pointerId);
    drag = { start: event.clientX, original: spread.valueAsNumber, id: event.pointerId };
  });
  frame.addEventListener('pointermove', event => {
    if (!drag && event.pointerType === 'mouse' && !reduced.matches) {
      const bounds = frame.getBoundingClientRect();
      frame.style.setProperty('--pr-look-x', (event.clientX - bounds.left - bounds.width / 2) * .045 + 'px');
      frame.style.setProperty('--pr-look-y', (event.clientY - bounds.top - bounds.height / 2) * .045 + 'px');
    }
    if (!drag || drag.id !== event.pointerId) return;
    spread.value = drag.original + (event.clientX - drag.start) * 160 / frame.clientWidth;
    draw();
  });
  frame.addEventListener('pointerleave', () => {
    frame.style.removeProperty('--pr-look-x');
    frame.style.removeProperty('--pr-look-y');
  });
  frame.addEventListener('lostpointercapture', () => { drag = null; });
  frame.classList.add('is-ready');
  controls.hidden = false;
  draw();
}

if (root) {
  horizontalStrip(root.querySelector('.pr-run'), root.querySelector('.pr-arrows'));
  machinery();
  const start = () => lithograph().catch(() => {
    // Keep the credited source image when canvas or the depth map is unavailable.
    root.querySelector('.pr-art').classList.remove('is-ready');
    root.querySelector('.pr-spread').hidden = true;
  });
  if ('IntersectionObserver' in window) {
    const whenNear = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      whenNear.disconnect();
      start();
    }, { rootMargin: '640px' });
    whenNear.observe(root.querySelector('#lithograph'));
  } else start();
}

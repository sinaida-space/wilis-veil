// A night in 1841. All exhibits remain readable without script.
const root = document.querySelector('.ed-premiere');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

function readout(range, description) {
  const percent = range.value + '%';
  range.labels[0].parentElement.querySelector('output').value = percent;
  range.setAttribute('aria-valuetext', description || percent);
}

// Coordinates in the SVG section are schematic. The carriage and trap can be
// inspected independently of the three compositional presets.
function machinery() {
  const stage = root.querySelector('.pr-theatre');
  if (!stage) return;
  const desk = stage.querySelector('.pr-desk');
  const find = (name) => stage.querySelector(name);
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
    stage.style.setProperty('--pr-level', 0.1 + 0.9 * light);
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
  desk.hidden = false;
  change(find('input:checked').value);
}

// Open any closed ancestor <details> when a hash or in-page link targets an id inside it.
function openForHash(hash) {
  if (!hash || hash.length < 2) return;
  let id;
  try { id = decodeURIComponent(hash.slice(1)); } catch (e) { return; }
  const target = document.getElementById(id);
  if (!target) return;
  let opened = false;
  for (let el = target; el; el = el.parentElement) {
    if (el.tagName === 'DETAILS' && !el.open) { el.open = true; opened = true; }
  }
  if (opened) requestAnimationFrame(() => target.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth', block: 'start' }));
}

if (root) {
  machinery();

  // Subtle arrival cue for Giselle after Rossini's Moïse passes in vertical flow.
  const giselleItems = [...root.querySelectorAll('[data-bill="giselle"]')];
  if (giselleItems.length && !reduce.matches && 'IntersectionObserver' in window) {
    for (const item of giselleItems) item.classList.add('is-waiting');
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          e.target.classList.remove('is-waiting');
          io.unobserve(e.target);
        }
      }
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.1 });
    for (const item of giselleItems) io.observe(item);
  }

  addEventListener('hashchange', () => openForHash(location.hash));
  root.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    openForHash(a.getAttribute('href'));
  });
  if (location.hash) openForHash(location.hash);
}

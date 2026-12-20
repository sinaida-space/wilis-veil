// The entry screen: before any page of the guide, the visitor reads the privacy line and chooses sound.
// Graphics quality (Full / Balanced / Light) is detected automatically by js/syscheck.js from device capability.
// Asked once per visit (sessionStorage 'wv-entered'); the sound choice stays on this device (localStorage 'wv-sound')
// and comes preselected next time. Loaded as a classic script in <head> so the page never flashes before the screen.
// The walk (walk.html) has its own gate in its markup, which also shows the loading scene;
// it reads window.WVGate to know whether this visit has already chosen.
(function () {
  const ENTERED = 'wv-entered';
  const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };
  const set = (s, k, v) => { try { s.setItem(k, v); } catch (e) { /* storage unavailable */ } };

  function autoGraphics() {
    const sys = window.WV_SYS;
    if (sys && typeof sys.getTier === 'function') {
      return sys.getTier() === 'light' ? 'light' : 'full';
    }
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (reduced) return 'light';
    const cores = navigator.hardwareConcurrency || 4;
    const mem = typeof navigator.deviceMemory === 'number' ? navigator.deviceMemory : null;
    if (cores < 4 || (mem !== null && mem < 4)) return 'light';
    return 'full';
  }

  const WVGate = {
    entered: () => get(localStorage, ENTERED) === '1' || get(sessionStorage, ENTERED) === '1' || !!get(localStorage, 'wv-sound'),
    remembered() {
      const s = get(localStorage, 'wv-sound');
      return { sound: s === 'on' || s === 'off' ? s : null, graphics: autoGraphics() };
    },
    remember(c) {
      const gfx = autoGraphics();
      set(localStorage, 'wv-sound', c.sound); set(localStorage, 'wv-nav-sound', c.sound);
      set(localStorage, 'wv-graphics', gfx); set(localStorage, ENTERED, '1'); set(sessionStorage, ENTERED, '1');
    },
  };
  window.WVGate = WVGate;

  // Trigger async hardware probe (<= 120 ms) so graphics tier adapts automatically to the device.
  if (window.WV_SYS && typeof window.WV_SYS.detect === 'function') {
    window.WV_SYS.detect().catch(() => {});
  }

  // Pages that stay open without the step: the privacy page the screen links to, the plain-text guide, 404.
  // The walk asks with its own gate (js/main.js).
  const page = location.pathname.split('/').pop();
  const rem = WVGate.remembered();
  document.documentElement.classList.toggle('gfx-light', rem.graphics === 'light');
  // The walk in a visit that has already chosen skips its own entry step: mark it now, before the first paint.
  if (page === 'walk.html' && WVGate.entered()) { if (rem.sound) document.documentElement.classList.add('wv-auto'); }
  if (WVGate.entered() || window.top !== window.self || /^(privacy|text|404|walk)\.html$/.test(page)) return;   // inside the site frame the index asks

  // Until the screen is up, the page underneath stays hidden.
  const root = document.documentElement;
  root.classList.add('wv-gating');
  const hide = document.createElement('style');
  hide.textContent = '.wv-gating body > :not(.gate) { visibility: hidden !important; } .gate.gate-veil { background: #000000; color: #cfccc5; }';
  document.head.appendChild(hide);

  const MARKUP = `
<div id="gate" class="gate gate-veil" role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-line">
  <div class="gate-in">
    <p id="gate-title" class="gate-title">Wili’s&nbsp;Veil</p>
    <div class="gate-welcome">
      <p id="gate-line" class="gate-line">An&nbsp;interactive guide to&nbsp;Giselle, drawn from published&nbsp;sources.</p>
      <p class="gate-about"><i>Wili’s&nbsp;Veil</i> is&nbsp;an&nbsp;independent art project, free for&nbsp;anyone to&nbsp;explore. Explore the&nbsp;ballet’s story, its&nbsp;1841 premiere and its&nbsp;modern versions, and notice what moves you&nbsp;before you&nbsp;take your&nbsp;seat.</p>
    </div>
    <fieldset class="choice">
      <legend>Mode</legend>
      <div class="seg">
        <input type="radio" name="sound" id="sound-on" value="on"><label for="sound-on"><b>Sound</b><span>Live 1841&nbsp;motifs &amp;&nbsp;hall. Mute anytime in&nbsp;header.</span></label>
        <input type="radio" name="sound" id="sound-off" value="off"><label for="sound-off"><b>Silence</b><span>Quiet reading. Turn sound on&nbsp;anytime in&nbsp;header.</span></label>
      </div>
      <a class="gate-skip" href="text.html">Skip the&nbsp;experience: read the&nbsp;text version&nbsp;→</a>
    </fieldset>
    <div class="gate-go">
      <button id="go" type="button" aria-disabled="true" aria-describedby="go-hint">Enter</button>
      <p id="go-hint" class="go-hint" aria-live="polite"></p>
    </div>
    <footer class="gate-foot">
      <p class="gate-privacy">No&nbsp;first-party cookies, no&nbsp;tracking. Your choice stays on&nbsp;this&nbsp;device. <a href="privacy.html">Privacy</a> · <a class="gate-text" href="text.html">Plain&nbsp;text</a></p>
      <p class="gate-contact">Created by&nbsp;<a href="https://sinaida.eu" target="_blank" rel="noopener">Sinaida Krivchenko&nbsp;↗</a>, a&nbsp;new media artist based in&nbsp;Prague who makes interactive experiences for&nbsp;stage and&nbsp;screen. <a href="https://sinaida.eu/#contact" target="_blank" rel="noopener">Contact on&nbsp;sinaida.eu&nbsp;↗</a> or&nbsp;<a href="https://github.com/sinaida-space/wilis-veil/issues" target="_blank" rel="noopener">open an&nbsp;issue on&nbsp;GitHub&nbsp;↗</a>.</p>
      <p class="gate-credit">3D&nbsp;depth points from <i>Giselle’s village</i>, vignette by&nbsp;Jules Collignon, <i>Les Beautés de&nbsp;l’Opéra</i>, 1845 (University of&nbsp;Toronto, Internet Archive, public&nbsp;domain). Drag to&nbsp;turn.</p>
    </footer>
  </div>
</div>`;

  const HINT = 'Choose sound or silence to enter.';

  function mount() {
    document.body.insertAdjacentHTML('afterbegin', MARKUP);
    const gate = document.getElementById('gate');
    gate.style.zIndex = '1000';   // above every page's own layers (the theatre's veil, the menu)
    const go = document.getElementById('go'), hint = document.getElementById('go-hint');
    // The site frame is never made inert (nor pointer-events: none): a browser that has done so goes on refusing the
    // frame the wheel after it is lifted. The screen covers it anyway; the frame only leaves the tab order.
    const rest = [...document.body.children].filter((el) => el !== gate && !el.inert && el.tagName !== 'IFRAME');
    const frames = [...document.body.children].filter((el) => el.tagName === 'IFRAME');
    rest.forEach((el) => { el.inert = true; });
    frames.forEach((f) => { f.dataset.tab = f.getAttribute('tabindex') ?? ''; f.tabIndex = -1; });
    root.classList.remove('wv-gating');

    const choice = WVGate.remembered();
    const r = choice.sound && gate.querySelector(`input[name="sound"][value="${choice.sound}"]`);
    if (r) r.checked = true;
    const refresh = () => {
      const missing = !choice.sound;
      go.setAttribute('aria-disabled', String(missing));
      hint.textContent = missing ? HINT : '';
    };

    // Mount meditative moonlight overture lazily (returning visitors never load this module).
    if (!document.querySelector('link[href$="css/veil-overture.css"]')) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = 'css/veil-overture.css';
      document.head.appendChild(link);
    }
    let veilCtrl = null;
    import('./veil-overture.js')
      .then((m) => { if (gate.isConnected && m && m.mountVeil) veilCtrl = m.mountVeil({ gate }); })
      .catch(() => {});

    let entered = false;
    const doEnter = () => {
      if (entered) return;
      if (!choice.sound) { gate.querySelector('input[name="sound"]').focus(); return; }
      entered = true;
      choice.graphics = autoGraphics();
      WVGate.remember(choice);
      root.classList.toggle('gfx-light', choice.graphics === 'light');
      // Dispatched inside the click, so a page may start its sound now: browsers allow audio only after a gesture.
      dispatchEvent(new CustomEvent('wv-enter', { detail: { ...choice } }));
      rest.forEach((el) => { el.inert = false; });
      frames.forEach((f) => { if (f.dataset.tab) f.setAttribute('tabindex', f.dataset.tab); else f.removeAttribute('tabindex'); delete f.dataset.tab; });
      const cleanup = () => {
        gate.remove();
        const ovTitle = document.getElementById('ov-title');
        if (ovTitle && ovTitle.offsetParent) ovTitle.focus({ preventScroll: true });
      };
      if (veilCtrl) {
        veilCtrl.enter({ sound: choice.sound, onDone: cleanup });
      } else {
        gate.classList.add('gone');
        setTimeout(cleanup, 1200);
      }
    };

    // Clicking "Sound" or "Silence" enters immediately in one calm gesture; keyboard arrows still work with Enter/#go.
    gate.addEventListener('change', (e) => {
      if (e.target.name === 'sound') {
        choice.sound = e.target.value;
        refresh();
      }
    });
    gate.querySelectorAll('.seg label').forEach((lbl) => {
      lbl.addEventListener('click', (e) => {
        const input = document.getElementById(lbl.getAttribute('for'));
        if (!input) return;
        e.preventDefault();
        input.checked = true;
        choice.sound = input.value;
        refresh();
        doEnter();
      });
    });
    go.addEventListener('click', doEnter);
    refresh();
    // Focus the screen itself, not a button: no focus ring until the visitor uses the keyboard.
    gate.tabIndex = -1; gate.style.outline = 'none'; gate.focus({ preventScroll: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();

// Je suis le spectre d'une rose que tu portais hier au bal.

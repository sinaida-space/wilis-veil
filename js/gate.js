// The entry screen: before any page of the guide, the visitor reads the privacy line and chooses sound and graphics.
// Asked once per visit (sessionStorage 'wv-entered'); the choices stay on this device (localStorage 'wv-sound',
// 'wv-graphics') and come preselected next time. Loaded as a classic script in <head> so the page never flashes
// before the screen. The walk (walk.html) has its own gate in its markup, which also shows the loading scene;
// it reads window.WVGate to know whether this visit has already chosen.
(function () {
  const ENTERED = 'wv-entered';
  const get = (s, k) => { try { return s.getItem(k); } catch (e) { return null; } };
  const set = (s, k, v) => { try { s.setItem(k, v); } catch (e) { /* storage unavailable */ } };

  const WVGate = {
    entered: () => get(localStorage, ENTERED) === '1' || get(sessionStorage, ENTERED) === '1' || !!(get(localStorage, 'wv-sound') && get(localStorage, 'wv-graphics')),
    remembered() {
      const s = get(localStorage, 'wv-sound'), g = get(localStorage, 'wv-graphics');
      return { sound: s === 'on' || s === 'off' ? s : null, graphics: g === 'full' || g === 'light' ? g : null };
    },
    remember(c) {
      set(localStorage, 'wv-sound', c.sound); set(localStorage, 'wv-nav-sound', c.sound);
      set(localStorage, 'wv-graphics', c.graphics); set(localStorage, ENTERED, '1'); set(sessionStorage, ENTERED, '1');
    },
  };
  window.WVGate = WVGate;

  // Pages that stay open without the step: the privacy page the screen links to, the plain-text guide, 404.
  // The walk asks with its own gate (js/main.js).
  const page = location.pathname.split('/').pop();
  const rem = WVGate.remembered();
  if (rem.graphics === 'light') document.documentElement.classList.add('gfx-light');
  // The walk in a visit that has already chosen skips its own entry step: mark it now, before the first paint.
  if (page === 'walk.html' && WVGate.entered()) { if (rem.sound && rem.graphics) document.documentElement.classList.add('wv-auto'); }
  if (WVGate.entered() || window.top !== window.self || /^(privacy|text|404|walk)\.html$/.test(page)) return;   // inside the site frame the index asks

  // Until the screen is up, the page underneath stays hidden.
  const root = document.documentElement;
  root.classList.add('wv-gating');
  const hide = document.createElement('style');
  hide.textContent = '.wv-gating body > :not(.gate) { visibility: hidden !important; }';
  document.head.appendChild(hide);

  const MARKUP = `
<div id="gate" class="gate" role="dialog" aria-modal="true" aria-labelledby="gate-title" aria-describedby="gate-line">
  <div class="gate-in">
    <p id="gate-title" class="gate-title">Wili’s Veil</p>
    <div class="gate-welcome">
      <p><i>Wili’s&nbsp;Veil</i> is&nbsp;an&nbsp;independent art project, free for&nbsp;anyone to&nbsp;explore: an&nbsp;interactive guide to&nbsp;Giselle drawn from published&nbsp;sources.</p>
      <p>Explore the&nbsp;ballet’s story, its&nbsp;1841 premiere and its&nbsp;modern versions, and notice what moves you&nbsp;before you&nbsp;take your&nbsp;seat.</p>
    </div>
    <p id="gate-line" class="gate-line">Choose how you want to&nbsp;enter.</p>
    <fieldset class="choice">
      <legend>Sound</legend>
      <div class="seg">
        <input type="radio" name="sound" id="sound-on" value="on" aria-describedby="sd-on"><label for="sound-on">With sound</label>
        <input type="radio" name="sound" id="sound-off" value="off" aria-describedby="sd-off"><label for="sound-off">Without sound</label>
      </div>
      <div class="seg-notes">
        <p id="sd-on">Procedural sound, made live in&nbsp;your browser for each place you&nbsp;visit.</p>
        <p id="sd-off">Silence. The&nbsp;Sound button at&nbsp;the&nbsp;top turns it&nbsp;on&nbsp;later.</p>
      </div>
    </fieldset>
    <fieldset class="choice" aria-describedby="graphics-note">
      <legend>Graphics</legend>
      <div class="seg">
        <input type="radio" name="graphics" id="gfx-full" value="full" aria-describedby="gd-full"><label for="gfx-full">Full</label>
        <input type="radio" name="graphics" id="gfx-light" value="light" aria-describedby="gd-light"><label for="gfx-light">Light</label>
      </div>
      <div class="seg-notes">
        <p id="gd-full">Walk into the&nbsp;stage pictures in&nbsp;sharp relief, with wind in&nbsp;the&nbsp;trees and&nbsp;scenes that change in&nbsp;drifting light. For recent laptops and&nbsp;phones.</p>
        <p id="gd-light">Walk into the&nbsp;stage pictures as&nbsp;one light relief with mist and drifting light. For older phones and built‑in&nbsp;graphics.</p>
      </div>
      <p id="graphics-note" class="choice-note">Light skips the heavier effects and keeps motion&nbsp;calm.</p>
    </fieldset>
    <p class="gate-privacy">No cookies, no tracking. Your choices stay on&nbsp;this&nbsp;device. <a href="privacy.html">Privacy</a></p>
    <div class="gate-go">
      <button id="go" type="button" aria-disabled="true" aria-describedby="go-hint">Enter</button>
      <p id="go-hint" class="go-hint" aria-live="polite"></p>
      <a class="gate-text" href="text.html">Older device, screen reader or&nbsp;just want to&nbsp;read? The same guide as&nbsp;plain&nbsp;text</a>
      <p class="gate-contact">Created by&nbsp;<a href="https://sinaida.eu" target="_blank" rel="noopener">Sinaida Krivchenko&nbsp;↗</a>, a&nbsp;new media artist based in&nbsp;Prague who makes interactive experiences for&nbsp;stage and&nbsp;screen.<br>Comments, corrections or&nbsp;a&nbsp;story of&nbsp;your own Giselle? <a href="https://sinaida.eu/#contact" target="_blank" rel="noopener">Contact on&nbsp;sinaida.eu&nbsp;↗</a></p>
    </div>
  </div>
</div>`;

  const HINTS = { both: 'Choose sound and graphics to enter.', sound: 'Choose sound to enter.', graphics: 'Choose graphics to enter.' };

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
    for (const k of ['sound', 'graphics']) {
      const r = choice[k] && gate.querySelector(`input[name="${k}"][value="${choice[k]}"]`);
      if (r) r.checked = true;
    }
    const missing = () => (!choice.sound && !choice.graphics ? 'both' : !choice.sound ? 'sound' : !choice.graphics ? 'graphics' : null);
    const refresh = () => { const m = missing(); go.setAttribute('aria-disabled', String(!!m)); hint.textContent = m ? HINTS[m] : ''; };
    gate.addEventListener('change', (e) => { if (e.target.name in choice) { choice[e.target.name] = e.target.value; refresh(); } });
    refresh();

    go.addEventListener('click', () => {
      const m = missing();
      if (m) { gate.querySelector(`input[name="${m === 'graphics' ? 'graphics' : 'sound'}"]`).focus(); return; }
      WVGate.remember(choice);
      root.classList.toggle('gfx-light', choice.graphics === 'light');
      // Dispatched inside the click, so a page may start its sound now: browsers allow audio only after a gesture.
      dispatchEvent(new CustomEvent('wv-enter', { detail: { ...choice } }));
      rest.forEach((el) => { el.inert = false; });
      frames.forEach((f) => { if (f.dataset.tab) f.setAttribute('tabindex', f.dataset.tab); else f.removeAttribute('tabindex'); delete f.dataset.tab; });
      gate.classList.add('gone');
      setTimeout(() => gate.remove(), 1400);
    });
    // Focus the screen itself, not a button: no focus ring until the visitor uses the keyboard.
    gate.tabIndex = -1; gate.style.outline = 'none'; gate.focus({ preventScroll: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();

// Je suis le spectre d'une rose que tu portais hier au bal.

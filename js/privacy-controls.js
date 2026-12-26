// Local data controls on privacy.html:
// 1) "Do not remember my answers and progress" toggle (wv-no-remember)
// 2) "Clear all local data" button removing every wv-* / wv_tier key from localStorage and sessionStorage.
const NO_REMEMBER_KEY = 'wv-no-remember';
const OPTIONAL_KEYS = ['wv-places', 'wv-programme', 'wv-dialogue', 'wv-found', 'wv-guide'];

function isWvKey(k) {
  return k && (k.startsWith('wv-') || k === 'wv_tier');
}

function clearOptional() {
  let removed = 0;
  try {
    for (const k of OPTIONAL_KEYS) {
      if (localStorage.getItem(k) !== null) {
        localStorage.removeItem(k);
        removed++;
      }
    }
  } catch (e) { /* storage unavailable */ }
  return removed;
}

function clearAllStorage() {
  let removed = 0;
  for (const name of ['localStorage', 'sessionStorage']) {
    try {
      const store = window[name];
      const keys = [];
      for (let i = 0; i < store.length; i++) {
        const k = store.key(i);
        if (isWvKey(k)) keys.push(k);
      }
      for (const k of keys) {
        store.removeItem(k);
        removed++;
      }
    } catch (e) { /* storage unavailable */ }
  }
  return removed;
}

function init() {
  const toggle = document.getElementById('wv-no-remember');
  const clearBtn = document.getElementById('wv-clear-all');
  const status = document.getElementById('wv-privacy-status');

  const announce = (msg) => {
    if (!status) return;
    status.textContent = '';
    setTimeout(() => { status.textContent = msg; }, 30);
  };

  if (toggle) {
    let active = false;
    try { active = localStorage.getItem(NO_REMEMBER_KEY) === '1'; } catch (e) { /* ignore */ }
    toggle.checked = active;
    toggle.addEventListener('change', () => {
      if (toggle.checked) {
        try { localStorage.setItem(NO_REMEMBER_KEY, '1'); } catch (e) { /* ignore */ }
        const n = clearOptional();
        announce(n
          ? `Do not remember mode is on. Cleared ${n} saved progress or answer item(s) on this device.`
          : 'Do not remember mode is on. Answers and progress will not be saved on this device.');
      } else {
        try { localStorage.removeItem(NO_REMEMBER_KEY); } catch (e) { /* ignore */ }
        announce('Do not remember mode is off. Optional progress and answers can be saved on this device again.');
      }
    });
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      const n = clearAllStorage();
      if (toggle) toggle.checked = false;
      announce(n
        ? `Cleared ${n} stored item(s) from this browser. The entry screen will ask for your choices again on your next visit.`
        : 'No Wili’s Veil data was stored in this browser.');
    });
  }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)

// The contents rail of a long reading page, as on From the other side: on a wide screen the sections stand in a
// column at the left edge, the one being read is marked, and a click goes there (one step in the browser history,
// so Back returns). Narrow screens use a native section picker.
// Text is taken from the page itself: the top level of an existing contents list, or the section headings.
(function () {
  const main = document.querySelector('.doc-main');
  if (!main) return;
  const fromToc = document.querySelectorAll('nav.toc > ol > li > a[href^="#"]');
  let items;
  if (fromToc.length) {
    items = [...fromToc].map((a) => ({ href: a.getAttribute('href'), html: a.innerHTML }));
  } else {
    const used = new Set();
    items = [...main.querySelectorAll(':scope > h2, :scope > section > h2')].map((h) => {
      if (!h.id) {
        let id = h.textContent.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'part';
        while (used.has(id) || document.getElementById(id)) id += '-';
        h.id = id;
      }
      used.add(h.id);
      const label = h.cloneNode(true);
      label.querySelectorAll('.src-tag').forEach((tag) => tag.remove());
      return { href: '#' + h.id, html: label.innerHTML.trim() };
    });
  }
  if (items.length < 3) return;
  const targets = items.map((it) => document.getElementById(decodeURIComponent(it.href.slice(1)))).filter(Boolean);

  const nav = document.createElement('nav');
  nav.className = 'doc-rail';
  nav.setAttribute('aria-label', 'Contents of the page');
  nav.innerHTML = '<ol>' + items.map((it) => `<li><a href="${it.href}">${it.html}</a></li>`).join('') + '</ol>';
  document.body.classList.add('has-rail');
  main.before(nav);
  const links = [...nav.querySelectorAll('a')];
  const foot = document.querySelector('footer.wv-foot');
  const picker = document.getElementById('section-picker');
  if (picker) {
    const label = document.createElement('label');
    const select = document.createElement('select');
    label.textContent = 'Jump to a section';
    select.id = label.htmlFor = 'source-section';
    select.add(new Option('Choose a section', ''));
    for (const a of links) select.add(new Option(a.textContent, a.hash));
    select.onchange = () => {
      const target = document.getElementById(select.value.slice(1));
      if (!target) return;
      location.hash = select.value;
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      select.value = '';
    };
    picker.append(label, select);
    picker.hidden = false;
  }

  let t = 0, current = -1;
  function frame() {
    t = 0;
    if (!nav.offsetWidth) return;
    const line = innerHeight * 0.35;
    let cur = -1;
    targets.forEach((el, i) => { if (el.getBoundingClientRect().top < line) cur = i; });
    if (cur !== current) {
      links.forEach((a, i) => { const on = i === cur; a.classList.toggle('on', on); if (on) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current'); });
      current = cur;
      const a = links[cur];
      if (a && !nav.matches(':hover, :focus-within')) {
        if (a.offsetTop < nav.scrollTop) nav.scrollTop = a.offsetTop;
        if (a.offsetTop + a.offsetHeight > nav.scrollTop + nav.clientHeight) nav.scrollTop = a.offsetTop + a.offsetHeight - nav.clientHeight;
      }
    }
    const railBottom = nav.getBoundingClientRect().bottom;
    nav.classList.toggle('off', !!foot && foot.getBoundingClientRect().top < railBottom + 24);
  }
  const later = () => { if (!t) t = requestAnimationFrame(frame); };
  addEventListener('scroll', later, { passive: true });
  addEventListener('resize', later);
  addEventListener('hashchange', later);
  frame();
})();

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)

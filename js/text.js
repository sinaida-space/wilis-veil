// Text version: the page arrives with its text already written in by tools/build-text.mjs from the same modules
// the walk uses (js/text-build.js). Only when that text is missing, as on a fresh checkout before the build, is it
// built here at runtime.
const box = document.getElementById('text');
if (!box.children.length) {
  const [{ buildText }, { CITATIONS }] = await Promise.all([import('./text-build.js'), import('./scene-citations.js')]);
  box.innerHTML = buildText({ citations: CITATIONS });
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
}

// Each chapter crosses the top of the reading area once. Keep the same place
// in the wide contents and in the narrow return strip without changing the URL.
if ('IntersectionObserver' in window) {
  const chapters = [...box.querySelectorAll('.txt-chapters > section')];
  const links = box.querySelectorAll('#toc > ol > li > a');
  const label = box.querySelector('.txt-return span');
  const mark = () => {
    const active = chapters.findIndex((section) => section.getBoundingClientRect().bottom > 110);
    links.forEach((link, i) => {
      if (i === active) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
    label.textContent = links[active]?.textContent || '';
  };
  const observer = new IntersectionObserver(mark, { rootMargin: '-110px 0px 0px' });
  chapters.forEach((chapter) => observer.observe(chapter));
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)

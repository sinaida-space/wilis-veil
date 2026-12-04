// Shared 3D Salle Le Peletier theatre closing section (.ev-house), mounted at the end of excursion pages.
// Lets visitors explore the 1841 house in points of light and jump straight to any room or chapter.

const PEL_HTML = '<div id="peletier" class="pel ev-pel" aria-hidden="true" hidden><canvas id="pel-canvas"></canvas><div class="pel-tags"></div><div class="pel-plan"></div><nav class="pel-rooms" hidden></nav><div class="pel-veil"></div></div>';

const HOUSE_HTML = `<section class="ev-house" id="site-house" aria-labelledby="ev-house-h"><div class="hz-veil" aria-hidden="true"></div><div class="hz-tags" role="group" aria-label="Rooms of&nbsp;the&nbsp;theatre"></div><div class="ev-house-in">
  <h2 id="ev-house-h">The Salle Le&nbsp;Peletier, where Giselle opened in&nbsp;1841</h2>
  <p class="ev-sub hz-hint">Touch a&nbsp;room of&nbsp;the&nbsp;theatre to&nbsp;explore its&nbsp;story across Wili’s&nbsp;Veil.</p>
  <div class="hz-p" id="hz-rue" role="region" aria-labelledby="hz-h-rue" hidden><h3 class="hz-h" id="hz-h-rue">Rue Le&nbsp;Peletier</h3><div><p class="hz-k">Explore</p><ul><li><a href="walk.html#rue">The&nbsp;lost opera&nbsp;house</a></li><li><a href="walk.html#hall">Salle Le&nbsp;Peletier</a></li></ul></div></div>
  <div class="hz-p" id="hz-auditorium" role="region" aria-labelledby="hz-h-auditorium" hidden><h3 class="hz-h" id="hz-h-auditorium">Auditorium</h3><div><p class="hz-k">Explore</p><ul><li><a href="auditorium.html">Auditorium &amp;&nbsp;Atlas</a></li><li><a href="giselles.html">The&nbsp;Giselles</a></li></ul></div></div>
  <div class="hz-p" id="hz-pit" role="region" aria-labelledby="hz-h-pit" hidden><h3 class="hz-h" id="hz-h-pit">Orchestra pit</h3><div><p class="hz-k">Explore</p><ul><li><a href="pit.html">How the&nbsp;music tells the&nbsp;story</a></li><li><a href="gramophone.html">The&nbsp;gramophone</a></li></ul></div></div>
  <div class="hz-p" id="hz-act1" role="region" aria-labelledby="hz-h-act1" hidden><h3 class="hz-h" id="hz-h-act1">Stage: Act&nbsp;I</h3><div><p class="hz-k">Explore</p><ul><li><a href="theatre.html#scene-1">Walk into Act&nbsp;I</a></li><li><a href="ballet-101.html">Ballet&nbsp;101</a></li></ul></div></div>
  <div class="hz-p" id="hz-act2" role="region" aria-labelledby="hz-h-act2" hidden><h3 class="hz-h" id="hz-h-act2">Stage: Act&nbsp;II</h3><div><p class="hz-k">Explore</p><ul><li><a href="theatre.html#scene-8">Walk into Act&nbsp;II</a></li><li><a href="through-the-veil.html">Through the&nbsp;Veil</a></li></ul></div></div>
  <div class="hz-p" id="hz-backstage" role="region" aria-labelledby="hz-h-backstage" hidden><h3 class="hz-h" id="hz-h-backstage">Backstage</h3><div><p class="hz-k">Explore</p><ul><li><a href="walk.html#backstage">Stage&nbsp;machinery</a></li><li><a href="ballet-101.html#b101-makers">Who&nbsp;makes a&nbsp;ballet</a></li></ul></div></div>
  <div class="hz-p" id="hz-foyer" role="region" aria-labelledby="hz-h-foyer" hidden><h3 class="hz-h" id="hz-h-foyer">Foyer de&nbsp;la&nbsp;danse</h3><div><p class="hz-k">Explore</p><ul><li><a href="versions.html">Versions</a></li><li><a href="another.html">From the&nbsp;other&nbsp;side</a></li></ul></div></div>
  <div class="hz-p" id="hz-archive" role="region" aria-labelledby="hz-h-archive" hidden><h3 class="hz-h" id="hz-h-archive">Archive</h3><div><p class="hz-k">Explore</p><ul><li><a href="walk.html#archive">Essays &amp;&nbsp;Primary&nbsp;sources</a></li><li><a href="walk.html#lifar">Lifar’s 1942&nbsp;book</a></li><li><a href="sources.html">Sources</a></li></ul></div></div>
</div></section>`;

if (!document.querySelector('.ev-house')) {
  let ev = document.querySelector('.ev');
  if (ev) {
    if (!ev.querySelector('.ev-pel')) ev.insertAdjacentHTML('afterbegin', PEL_HTML);
    ev.insertAdjacentHTML('beforeend', HOUSE_HTML);
  } else {
    const foot = document.querySelector('.wv-foot');
    if (foot) {
      if (!document.querySelector('link[href*="poster.css"]')) {
        const l = document.createElement('link');
        l.rel = 'stylesheet';
        l.href = 'css/poster.css';
        document.head.appendChild(l);
      }
      foot.insertAdjacentHTML('beforebegin', `<section class="ev ev-house-only" aria-label="The 1841 Salle Le Peletier in points">${PEL_HTML}${HOUSE_HTML}</section>`);
      import('./b101.js');
    }
  }
}

// Je suis le spectre d'une rose que tu portais hier au bal. (Gautier)

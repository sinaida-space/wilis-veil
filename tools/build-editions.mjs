// Publish the features as ordinary HTML pages. The menu and footer work without a script on every page.
import { exhibitionBody, exhibitionPages, publish, read, rootPages } from './site.mjs';
import { editions } from '../js/editions.js';
import { escape, navigation } from './page.mjs';

const pages = exhibitionPages();
if (pages.length !== editions.length) throw Error('Check data/exhibitions/ against js/editions.js');
for (const path of rootPages()) {
  if (pages.includes(path)) throw Error('Exhibition output is already tracked: ' + path);
  let html = read(path);
  if (html.includes('<main id="main" class="edition ')) throw Error('Register ' + path + ' in js/editions.js');
  if (path === 'index.html') {
    if (!html.includes('<!-- exhibitions -->') || !html.includes('<!-- end exhibitions -->')) throw Error('Missing exhibition links in index.html');
    const links = editions.map(e => '      <li><a href="' + e.href + '">' + escape(e.t) + '</a></li>').join('\n');
    html = html.replace(/<!-- exhibitions -->[\s\S]*?<!-- end exhibitions -->/, '<!-- exhibitions -->\n' + links + '\n      <!-- end exhibitions -->');
  }
  publish(path, navigation(html, path));
}

// The gramophone carries the standard document head, masthead and colophon. Retain its shared resources.
const template = read('gramophone.html');
const head = template.slice(0, template.indexOf('<main id="main"'));
const tail = template.slice(template.indexOf('</main>'));
const description = head.match(/<meta name="description" content="([^"]+)"/)[1];
for (const { href, slug, t, description: dek } of editions) {
  if (!pages.includes(href)) throw Error('Stage data/exhibitions/' + href + ' before building the exhibitions');
  const intro = head.replaceAll('The gramophone ·', escape(t) + ' ·').replaceAll(description, escape(dek))
    .replaceAll('eu/gramophone.html', 'eu/' + href).replace('css/gramophone.css', 'css/' + slug + '.css');
  const body = '<main id="main" class="edition ed-' + slug + '">\n' + exhibitionBody(href);
  const styles = '<link rel="stylesheet" href="css/relief.css">';
  const script = '<script type="module" src="js/print-covers.js"></script>';
  const enhanced = body.includes('data-relief=');
  publish(href, navigation((enhanced ? intro.replace('</head>', styles + '\n</head>') : intro) +
    body + (slug === 'evening' ? tail.replace(/\s*<script type="module" src="js\/gramophone\.js"><\/script>/, '') : tail.replace('js/gramophone.js', 'js/' + slug + '.js'))
      .replace('</body>', enhanced ? script + '\n</body>' : '</body>'), href));
}

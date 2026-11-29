// Search on every reading page: the bar's Search button and the "/" key open the same search by meaning as the
// contents page. A result opens its page.
import { initSearch } from './nav-search.js';

const openers = [...document.querySelectorAll('.wv-search')];
if (openers.length) initSearch({ go: (href) => { location.href = href; }, openers });
// Je suis le spectre d'une rose que tu portais hier au bal.

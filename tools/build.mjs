// Search and the portable reader use the finished pages and citation exports.
import './build-library.mjs';
import { publishText } from './build-text.mjs';

publishText();
await import('./build-editions.mjs');
await import('./build-search.mjs');
if (!process.exitCode) await import('./build-reader.mjs');
await import('./build-legacy.mjs');

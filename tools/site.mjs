// Shared by the static builders and QA. Only publish pages in the Git inventory.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

export const root = new URL('../', import.meta.url);
export const file = path => new URL(path, root);
export const read = path => readFileSync(file(path), 'utf8');
export const checking = process.argv.includes('--check');

export function tracked(...paths) {
  return execFileSync('git', ['ls-files', '-z', '--', ...paths], { cwd: root, encoding: 'utf8' })
    .split('\0').filter(Boolean);
}
const pagesIn = dir => tracked(':(top,glob)' + dir + '*.html').map(path => path.slice(dir.length));
export const exhibitionBody = path => read('data/exhibitions/' + path);
export const exhibitionPages = () => pagesIn('data/exhibitions/');
export const rootPages = () => pagesIn('');
export const sitePages = () => [...rootPages(), ...pagesIn('data/templates/'), ...exhibitionPages()].sort();

// Never touch a current file. In check mode report every stale output without writing.
export function publish(path, content) {
  const url = file(path);
  if (existsSync(url) && readFileSync(url).equals(Buffer.from(content))) return;
  if (checking) {
    console.error(path + ' is stale. Run node tools/build.mjs');
    process.exitCode = 1;
  } else {
    mkdirSync(new URL('.', url), { recursive: true });
    writeFileSync(url, content);
  }
}

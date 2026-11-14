// Kiểm tra mọi liên kết nội bộ (đường dẫn + anchor) và tài nguyên trong HTML đã build.
//   node _src/check-links.mjs
import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROUTES } from './routes.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = Object.values(ROUTES).flatMap((r) => [r.vi, r.en]).map((p) => p + 'index.html').concat(['/404.html', '/en/404.html']);
const ids = (html) => new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]));
const target = (p) => { const f = join(ROOT, p); return existsSync(f) && statSync(f).isDirectory() ? join(f, 'index.html') : f; };
let bad = 0, checked = 0;
for (const f of files) {
  const html = readFileSync(join(ROOT, f), 'utf8');
  for (const [, attr, url] of html.matchAll(/\s(href|src|srcset)="([^"]+)"/g)) {
    for (const u of attr === 'srcset' ? url.split(',').map((s) => s.trim().split(' ')[0]) : [url]) {
      if (/^(https?:|mailto:|tel:)/.test(u)) continue;
      checked++;
      const [pathq, hash] = u.split('#');
      const path = pathq.split('?')[0];
      const file = path ? target(path) : join(ROOT, f);
      if (!existsSync(file)) { console.log(`✗ ${f}: missing ${u}`); bad++; continue; }
      if (hash && !ids(readFileSync(file, 'utf8')).has(hash)) { console.log(`✗ ${f}: missing anchor ${u}`); bad++; }
    }
  }
}
console.log(`${checked} internal links checked in ${files.length} files, ${bad} problems`);
process.exit(bad ? 1 : 0);

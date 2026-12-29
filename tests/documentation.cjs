'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname,'..');
for (const file of ['README.md','docs/nmos.md','docs/pmos.md','docs/pn-junction.md']) {
  const guide = path.join(root, file);
  const markdown = fs.readFileSync(guide, 'utf8');
  for (const [,target] of markdown.matchAll(/\]\(([^)]+)\)/g)) {
    if (target.startsWith('https://')) continue;
    const absolute = path.resolve(path.dirname(guide),target.split('#')[0]);
    assert(absolute.startsWith(root+path.sep) && fs.existsSync(absolute),file+' → '+target);
  }
  if (file.startsWith('docs/')) {
    const slug = path.basename(file,'.md');
    const model = slug === 'pn-junction' ? slug : slug + '-switch';
    const controls = fs.readFileSync(path.join(root,'models',model,'controls.html'),'utf8');
    for (const [,label] of controls.matchAll(/<option [^>]*>([^<]+)<\/option>/g)) {
      assert(markdown.includes(label), 'Missing control: ' + label);
    }
  }
}
console.log('Verified guide links and probe choices.');

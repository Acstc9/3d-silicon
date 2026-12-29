'use strict';
// A build writes standalone files locally. Only the Pages job publishes them.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.join(__dirname, '..');
const out = path.join(__dirname, 'public');
const routes = { 'pn-junction': 'pn-junction', nmos: 'nmos-switch', pmos: 'pmos-switch' };
const check = process.argv[2] === '--check';
if (process.argv.length !== (check ? 3 : 2)) throw Error('Usage: node website/build.cjs [--check]');
function copy(relative, text) {
  const file = path.join(out, relative);
  if (!check) {
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, text);
  }
  if (fs.readFileSync(file, 'utf8') !== text) throw Error('Out of date: ' + relative);
  console.log('Verified website/' + relative);
}
const home = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
const project = 'https://github.com/Acstc9/silicon-3d';
if (!home.includes('href="' + project + '"')) throw Error('Missing repository link');
for (const model of ['nmos', ...Object.values(routes)]) {
  const args = [path.join(root,'engine','build.cjs'), model];
  if (check) args.push('--check');
  execFileSync(process.execPath,args,{stdio:'inherit'});
}
for (const [route, model] of Object.entries(routes)) {
  const html = fs.readFileSync(path.join(root, 'Exports', model + '.html'), 'utf8');
  if (!home.includes('href="./' + route + '/"')) throw Error('Missing home link for ' + route);
  for (const license of ['LICENSE','engine/vendor/three-r160/LICENSE.txt']) {
    if (!html.includes(fs.readFileSync(path.join(root, license), 'utf8').trim())) {
      throw Error('Missing ' + license + ' in ' + model);
    }
  }
  if (!html.includes('href="' + project + '/blob/main/docs/' + route + '.md"')) {
    throw Error('Missing guide in ' + model);
  }
  copy(route + '/index.html', html);
}
copy('index.html', home);

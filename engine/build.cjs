// Package a local project into one HTML file. Paths are relative to this script.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { Script } = require('node:vm');

const [name, option, ...extra] = process.argv.slice(2);
if (!name || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(name) ||
    (option !== undefined && option !== '--check') || extra.length) {
  console.error('Usage: node engine/build.cjs <project> [--check]');
  process.exit(2);
}

const root = path.dirname(__dirname);
const source = path.join(root, 'models', name);
const vendor = path.join(__dirname, 'vendor', 'three-r160');
const target = path.join(root, 'Exports', name + '.html');
const read = (base, file) => fs.readFileSync(path.join(base, file), 'utf8');

const shared = fs.existsSync(path.join(source, 'scene.js'));
// Animated projects share the particle integrator. Static exports stay offline
// and do not load the animation code.
const motion = fs.existsSync(path.join(source, 'motion.js'));
const optional = file => fs.existsSync(path.join(source,file)) ? read(source,file) : '';
const modules = JSON.parse(optional('modules.json') || '[]').map(name=>{
  if(!/^[a-z0-9-]+$/.test(name))throw Error('Invalid module: '+name);
  return read(__dirname,name+'.js');
});
const app = shared ? [read(__dirname, 'viewer.js'),
                      ...(motion ? [read(__dirname, 'thermal.js')] : []), ...modules,
                      ...(motion ? [read(source,'motion.js')] : []),
                      read(source, 'scene.js')].join('\n;\n')
                   : read(source, 'app.js');
const page = read(shared ? __dirname : source, 'page.html');
const license = read(root, 'LICENSE') + '\n' + read(vendor, 'LICENSE.txt');
// Match the original standalone r160 bundle, including its IIFE prefix.
const three = read(vendor, 'three.min.js').replace(/^console\.warn.*\n/, ';');
const library = '/*\n' + license + '\n*/\n!' + three.trim().replace(/^;/, '');
const slots = { '/*LIB*/': library, '/*APP*/': app };
for (const [placeholder, js] of Object.entries(slots)) {
  if (page.split(placeholder).length !== 2) throw Error('Expected exactly one ' + placeholder);
  if (/<\/script\b/i.test(js)) throw Error('Embedded script end tag in ' + placeholder);
  new Script(js, {filename: placeholder === '/*LIB*/' ? 'three.min.js' : 'app.js'});
}
const guides = {
  'pn-junction': ['PN Junction', 'pn-junction'],
  'nmos-switch': ['NMOS Switching', 'nmos'],
  'nmos': ['NMOS Layout', 'nmos']
};
const [title, guide] = Object.hasOwn(guides, name) ? guides[name] : ['Semiconductor 3D', null];
const repo = 'Acstc9/silicon-3d';
const link = guide ? 'docs/' + guide + '.md' : null;
const html = page
  .replace('<title>Semiconductor 3D</title>', '<title>' + title + ' · Silicon 3D</title>')
  .replace('<!--GUIDE-->', link ? '<link rel="help" type="text/markdown" href="https://raw.githubusercontent.com/'+repo+'/main/'+link+'">' : '')
  .replace('<!--DOCUMENTATION-->', link ? '<a class="guide" href="https://github.com/'+repo+'/blob/main/'+link+'" target="_blank" rel="noopener noreferrer">Documentation <span aria-hidden="true">↗</span></a>' : '')
  .replace('/*CONTROL_STYLE*/', () => [motion ? read(__dirname,'carriers.css') : '',optional('controls.css')].join('\n'))
  .replace('<!--CONTROLS-->', () => optional('controls.html'))
  .replace(/\/\*(?:LIB|APP)\*\//g, key => slots[key]);
if (option === '--check') {
  if (!fs.existsSync(target) || fs.readFileSync(target, 'utf8') !== html) {
    console.error('Missing or out of date: ' + target);
    process.exit(1);
  }
  console.log('Verified: ' + target);
} else {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const tmp = target + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, html, {flag: 'wx'});
  fs.renameSync(tmp, target);
  console.log('Built: ' + target);
}

'use strict';
// Build local exports, then copy only catalog entries into the Pages site.
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { models, sections, project, published, files, site } = require('./catalog.cjs');
const { directory, guideIndex, webGuide } = require('./library.cjs');
const root = path.join(__dirname, '..');
const out = path.join(__dirname, 'public');
const check = process.argv[2] === '--check';
if (process.argv.length !== (check ? 3 : 2)) throw Error('Usage: node website/build.cjs [--check]');
const pending = new Set(files);
const read = file => fs.readFileSync(path.join(root,file),'utf8');
function copy(relative, text) {
  if (!pending.delete(relative)) throw Error('Unexpected site file: '+relative);
  if (relative.endsWith('.html')) {
    const icon = relative==='index.html' ? './silicon.svg' : '../silicon.svg';
    if(!text.includes('<link rel="icon" href="'+icon+'?v=pn1" type="image/svg+xml">')) throw Error('Missing tab icon on '+relative);
  }
  const file = path.join(out, relative);
  if (!check) {
    fs.mkdirSync(path.dirname(file), {recursive: true});
    fs.writeFileSync(file, text);
  }
  if (fs.readFileSync(file, 'utf8') !== text) throw Error('Out of date: ' + relative);
  console.log('Verified website/' + relative);
}
for (const id of Object.keys(models)) {
  if (models[id].local) {
    if (published.includes(id)) throw Error('Local measurements cannot be published: '+id);
    continue;
  }
  const args = [path.join(root,'engine','build.cjs'), id];
  if (check) args.push('--check');
  execFileSync(process.execPath,args,{stdio:'inherit'});
}
const template = read('website/index.html');
const redirect=path.join(out,'_redirects');
if(!check){fs.mkdirSync(out,{recursive:true});fs.writeFileSync(redirect,read('website/_redirects'));}
if(fs.readFileSync(redirect,'utf8')!==read('website/_redirects'))throw Error('Stale redirects');
const home = directory(template);
if (!home.includes('href="'+project+'"')) throw Error('Missing repository link');
copy('index.html',home);
copy('silicon.svg',read('website/silicon.svg'));
copy('llms.txt',guideIndex());
copy('docs/mos-physics.md',webGuide(read('docs/mos-physics.md')));
for (const section of sections) {
  if (!home.includes('href="./'+section.route+'/"')) throw Error('Missing section '+section.route);
  const list = directory(template,section);
  for(const [id] of section.entries){
    if(!list.includes('href="../'+models[id].guide+'/"')) throw Error('Missing model '+id);
  }
  copy(section.route+'/index.html',list);
}
for (const id of published) {
  const {guide} = models[id], file = 'docs/'+guide+'.md';
  const html = read('Exports/'+id+'.html');
  for (const license of ['LICENSE','engine/vendor/three-r160/LICENSE.txt']) {
    if (!html.includes(read(license).trim())) throw Error('Missing '+license+' in '+id);
  }
  if (!html.includes('href="'+project+'/blob/main/'+file+'"') || !html.includes('id="study"'))
    throw Error('Missing guide in '+id);
  const online = html
    .replaceAll('https://raw.githubusercontent.com/Acstc9/3d-silicon/main/'+file,site+file)
    .replace(/href="data:image\/svg\+xml;base64,[^"]+"/, 'href="../silicon.svg?v=pn1"');
  if (!online.includes('rel="help" type="text/markdown" href="'+site+file+'"')) throw Error('Missing Markdown in '+id);
  copy(guide+'/index.html',online);
  copy(file,webGuide(read(file)));
}
if (pending.size) throw Error('Site files missing: '+[...pending].join(', '));

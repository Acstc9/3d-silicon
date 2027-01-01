'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict');
const {models,site,sections,published,files,libraries,redirects,owner}=require('../website/catalog.cjs');
const {guideIndex,webGuide,directory,iconURL}=require('../website/library.cjs');
const {guideMarkup,agentMarkup}=require('../engine/guide.cjs');
const root=path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');
const included=(s,t)=>assert(s.includes(t),'Missing '+t);
function checkLinks(file){
  const markdown=read(file);
  for(const [,target] of markdown.matchAll(/\]\(([^)]+)\)/g)){
    if(target.startsWith('https://'))continue;
    const absolute=path.resolve(root,path.dirname(file),target.split('#')[0]);
    assert(absolute.startsWith(root+path.sep)&&fs.existsSync(absolute),file+' → '+target);
  }
  return markdown;
}
checkLinks('README.md');
const template=read('website/index.html');
assert.deepEqual(libraries.silicon.sections.map(s=>s.route),['devices','characterization','layout']);
assert.deepEqual(libraries.electronics.sections.map(s=>s.route),[
  'electromagnetism','circuit-fundamentals','feedback-and-stability','rf-effects',
  'data-converters','clock-circuits','references','serdes']);
assert.deepEqual(libraries.mathematics.sections.map(s=>s.route),['signals-and-spectra']);
assert(!published.includes('nmos'),'Static layout is offline');
included(read('website/_redirects'),'/gds/ https://studio.linearili.com/gds/ 301');
const marks = new Set();
for(const [key,lib] of Object.entries(libraries)){
  const mark = read('website/'+lib.icon);
  assert(!marks.has(mark), 'Each project needs its own tab icon');
  if(key==='electronics') included(mark,'<title>3D Electronics · RLC circuit</title>');
  marks.add(mark);
  assert.match(iconURL(lib), /\?v=[a-f0-9]{12}$/);
  const home=directory(template,null,lib);
  included(home,'<h1>'+lib.title+'</h1>');
  included(home,'with interactive 3D models');
  included(home,'href="./'+iconURL(lib)+'" type="image/svg+xml"');
  included(home,'<meta name="theme-color" content="#0b0b0c">');
  included(lib.files,lib.icon);
  assert(mark.startsWith('<svg '));
  assert(!home.includes('undefined')&&!home.includes('{{'));
  assert(!home.includes('href="./gds/'));
  if(key==='electronics'){
    assert(home.indexOf('Electronics 3D Studio')<home.indexOf('Electromagnetism'));
    included(home,'href="https://studio.linearili.com/"');
  }
  if(key==='mathematics')included(home,'href="./power-spectral-density/"');
  if(key==='silicon')assert.equal((home.match(/class="entry"/g)||[]).length,3);
  for(const section of lib.sections){
    const page=directory(template,section);
    included(page,'<h1>'+section.title+'</h1>');
    included(page,lib.title);
    included(home,'href="./'+section.route+'/"');
    included(page,'href="../"');
    included(page,'href="../'+iconURL(lib)+'" type="image/svg+xml"');
    assert(!page.includes('{{'));
    assert.equal((page.match(/class="entry model"/g)||[]).length,section.entries.length);
    for(const [id] of section.entries){
      included(page,'href="../'+models[id].guide+'/"');
      assert.equal(owner(id),lib);
      included(read('README.md'),'Exports/'+id+'.html');
      if(key!=='silicon')included(read('docs/'+models[id].guide+'.md'),'['+section.title+']('+lib.site+section.route+'/)');
      assert.equal(Object.values(libraries).filter(c=>c.files.includes(models[id].guide+'/index.html')).length,1);
    }
  }
}
const old=redirects().trim().split('\n');
assert.equal(old.length,70);
for(const rule of old){
 const [src,to,status]=rule.split(' ');
 assert.equal(status,'301');
 assert.equal(to,libraries.electronics.site+src.slice(1).replace(/(\/index\.html|\/)?$/,m=>src.endsWith('.md')?m:'/'));
}
const index=guideIndex();
const article='docs/mos-physics.md';
included(index,site+article);
included(files,article);
const notes=webGuide(checkLinks(article));
for(const polarity of ['n','p']){
  const guide='docs/'+polarity+'mos.md';
  included(webGuide(read(guide)),site+article);
  included(notes,site+guide);
}
assert(!/\]\((?!https:\/\/)/.test(notes),'Relative URL in MOS notes');
const panel=read('engine/page.html');
included(panel,'color-scheme:dark');
included(panel,'<meta name="theme-color" content="#0b0b0c">');
included(panel,'<!--ICON-->');
included(read('engine/viewer.js'),'device.add(grid)');
assert.match(panel,/<header>.*id="title".*id="subtitle".*\s*<!--DOCUMENTATION-->\s*<button id="reset"/);
const modelFolders=fs.readdirSync(path.join(root,'models'),{withFileTypes:true}).filter(d=>d.isDirectory());
assert.deepEqual(modelFolders.map(d=>d.name).sort(),Object.keys(models).sort());
for(const [id,model] of Object.entries(models)){
  const slug=model.guide,file='docs/'+slug+'.md',md=checkLinks(file);
  const {link,dialog,help}=guideMarkup(model,md);
  included(link,'aria-label="Documentation"');included(link,'<svg');included(link,file);included(help,file);
  assert((dialog.match(/<li>/g)||[]).length>=3,id+' needs steps');
  assert(!dialog.includes('**')&&!dialog.includes('<!--'));
  if(published.includes(id)){
    const lib=owner(id),site=lib.site,index=guideIndex(lib),files=lib.files,address=site+slug+'/';
    const prompt=agentMarkup({...model,lessonLinks:{model:address,guide:site+file}},md);
    included(prompt,'<strong>'+model.title.replaceAll('&','&amp;')+'</strong>');
    included(prompt,address);included(prompt,site+file);included(prompt,'Copy prompt');
    included(md,address);included(index,address);included(index,site+file);
    included(files,file);included(files,slug+'/index.html');
    assert(!/\]\((?!https:\/\/)/.test(webGuide(md,lib)),'Relative URL in public guide '+id);
  }
  if(!fs.existsSync(path.join(root,'models',id,'controls.html')))continue;
  const controls=read('models/'+id+'/controls.html');
  for(const [,label] of controls.matchAll(/<option [^>]*>([^<]+)<\/option>/g))
    included(dialog,label);
}
// Reproduce the body-bias exercise in both polarities.
for(const polarity of ['n','p']){
  const dir='models/'+polarity+'mos-switch/';
  const modules=JSON.parse(read(dir+'modules.json')).map(n=>read('engine/'+n+'.js'));
  const device=vm.compileFunction([read('engine/thermal.js'),...modules,read(dir+'motion.js'),
    polarity==='p'?'return pmosTransport()':'return mosTransport(switchingDevice)'].join('\n;\n'))();
  device.setBias(0,0);device.setManual(.60);
  assert.equal(device.status(0),'Strong inversion');
  device.setBias(0,polarity==='p'?.60:-.60);
  assert.equal(device.status(0),'Weak inversion');
}
console.log('Verified the catalog, guide links, control names and MOS body-bias walkthroughs.');

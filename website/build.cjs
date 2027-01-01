'use strict';
// Build all standalone lessons once. Only the allowlist for a site may reach its Pages project.
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync}=require('node:child_process');
const {models,project,published,libraries,redirects}=require('./catalog.cjs');
const {directory,guideIndex,webGuide,iconURL}=require('./library.cjs');
const root=path.resolve(__dirname,'..');
const check=process.argv[2]==='--check';
if (process.argv.length !== (check ? 3 : 2)) throw Error('Usage: node website/build.cjs [--check]');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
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
for(const library of Object.values(libraries)){
  const {site,icon,sections,folder,files,key}=library;
  const pending=new Set(files);
  const out=path.join(__dirname,folder);
  const routes=key==='silicon'?read('website/_redirects')+redirects():'';
  if(routes)pending.add('_redirects');
  function copy(relative, text){
    if(!pending.delete(relative)) throw Error('Unexpected file '+key+'/'+relative);
    if(relative.endsWith('.html')) {
      const expected=(relative==='index.html'?'./':'../')+iconURL(library);
      if(!text.includes('<link rel="icon" href="'+expected+'" type="image/svg+xml">')) throw Error('Missing icon on '+relative);
    }
    const file=path.join(out,relative);
    if(!check){
      fs.mkdirSync(path.dirname(file),{recursive:true});
      fs.writeFileSync(file,text);
    }
    if(fs.readFileSync(file,'utf8')!==text) throw Error('Out of date: '+key+'/'+relative);
  }
  const home=directory(template,null,library);
  if(!home.includes('href="'+project+'"')) throw Error('Missing repository link');
  copy('index.html',home);
  copy(icon,read('website/'+icon));
  copy('llms.txt',guideIndex(library));
  if(routes)copy('_redirects',routes);
  if(key==='silicon')copy('docs/mos-physics.md',webGuide(read('docs/mos-physics.md')));
  for(const section of sections){
    if(!home.includes('href="./'+section.route+'/"'))throw Error('Missing section '+section.route);
    const list=directory(template,section);
    for(const [id] of section.entries){
      if(!list.includes('href="../'+models[id].guide+'/"'))throw Error('Missing model '+id);
    }
    copy(section.route+'/index.html',list);
  }
  for(const id of library.published){
    const {guide}=models[id],file='docs/'+guide+'.md';
    const html=read('Exports/'+id+'.html');
    for(const license of ['LICENSE','engine/vendor/three-r160/LICENSE.txt']){
      if(!html.includes(read(license).trim()))throw Error('Missing '+license+' in '+id);
    }
    if(!html.includes('href="'+project+'/blob/main/'+file+'"') || !html.includes('id="study"'))
      throw Error('Missing guide in '+id);
    const online=html
      .replaceAll('https://raw.githubusercontent.com/Acstc9/3d-silicon/main/'+file,site+file)
      .replace(/href="data:image\/svg\+xml;base64,[^"]+"/, 'href="../'+iconURL(library)+'"')
      .replace('</head>','<link rel="canonical" href="'+site+guide+'/">\n</head>');
    if(!online.includes('rel="help" type="text/markdown" href="'+site+file+'"'))throw Error('Missing Markdown in '+id);
    const prompt=online.match(/<div id="agent-prompt"[^>]*>([\s\S]*?)<\/div>/)?.[1];
    if((online.match(/id="connect-agent"/g)||[]).length!==1||
       !prompt?.includes('<span>'+site+guide+'/</span>')||!prompt.includes('<span>'+site+file+'</span>'))
      throw Error('Check the agent prompt and links for '+id);
    copy(guide+'/index.html',online);
    copy(file,webGuide(read(file),library));
  }
  if(pending.size)throw Error('Site files missing: '+[...pending].join(', '));
  console.log('Verified '+library.name+' · '+library.published.length+' lesson'+(library.published.length===1?'':'s')+' · '+files.length+' assets');
}

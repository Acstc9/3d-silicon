'use strict';
const {models, libraries, project, studio} = require('./catalog.cjs');
const symbols = {
  studio:'<path d="m3 11 17-8 17 8-17 8zM3 20l17 8 17-8"/><path class="accent" d="M3 29l17 8 17-8M11 11l9-4 9 4-9 4z"/>',
  electromagnetism:'<ellipse cx="20" cy="20" rx="18" ry="8" transform="rotate(-39 20 20)"/><ellipse class="accent" cx="20" cy="20" rx="18" ry="8" transform="rotate(39 20 20)"/><circle cx="20" cy="20" r="2"/>',
  'circuit-fundamentals':'<path d="M5 17V7h9m12 0h9v25H5V21M1 17h8M3 21h4"/><path class="accent" d="M14 7a3 4 0 0 1 6 0 3 4 0 0 1 6 0"/>',
  'signals-and-spectra':'<path d="M3 14Q7 0 12 14T21 14 30 14 38 14"/><path class="accent" d="M5 35v-7m7 7V21m7 14V25m7 10V14m7 21v-6"/>',
  devices:'<path d="M3 13 20 5l17 8v15l-17 8-17-8zM3 13l17 8 17-8m-17 8v15"/><path class="accent" d="m11.5 9 17 8v15M11 24h4m-2-2v4m12-1 3-1"/>',
  characterization:'<path d="M6 5v29h30M6 13h3m-3 10h3m7 8v3m10-3v3"/><path class="accent" d="M10 29c11 0 7-19 24-19"/><circle cx="21" cy="19" r="2.5" class="point"/>',
  'feedback-and-stability':'<path d="M9 5v30l23-15zM3 13h6m-6 14h6m23-7h5"/><path class="accent" d="M13 14h5m-5 12h5m-2.5-2.5v5"/>',
  'data-converters':'<path d="M4 32h8v-7h8v-8h8V9h8"/><path class="accent" d="M4 26c5 0 9-5 13-12s8-10 14-10"/>',
  'rf-effects':'<path d="M3 23h4c2 0 3-12 6-12s4 19 7 19 4-24 7-24 4 17 6 17h4"/><path class="accent" d="M4 33h32M8 29v4m24-4v4"/>',
  'clock-circuits':'<path d="M3 26h5V12h8v14h8V12h8v14h5"/><path class="accent" d="M8 6v2m16-2v2M8 31v3m16-3v3M8 33h16"/>',
  references:'<path d="M20 3v8m0 18v8M8 20a12 12 0 1 0 24 0 12 12 0 1 0-24 0"/><path class="accent" d="M17 16h6m-3-3v6m-3 5h6"/>',
  serdes:'<path d="M2 20h4m8 0h4m8 0h4M6 12l8 8-8 8zM30 12l8 8-8 8z"/><rect class="accent" x="18" y="13" width="8" height="14" rx="1.5"/>',
  layout:'<rect x="4" y="5" width="32" height="30" rx="2"/><rect class="accent" x="9" y="10" width="22" height="20" rx="1"/><path d="M15 15v10m5-10v10m5-10v10"/>',
};
const arrow='<i aria-hidden="true">→</i>';
const number=i=>String(i+1).padStart(2,'0');
// Give browsers a new URL when the project's artwork changes.
const iconURLs = new Map(Object.values(libraries).map(({icon}) => {
  const svg = require('node:fs').readFileSync(require('node:path').join(__dirname, icon));
  const version = require('node:crypto').createHash('sha256').update(svg).digest('hex').slice(0,12);
  return [icon, icon+'?v='+version];
}));
const iconURL = library => iconURLs.get(library.icon);
const subtitle='with interactive 3D models';
function directory(template, section, library=section?Object.values(libraries).find(c=>c.sections.includes(section)):libraries.silicon) {
  const {title,sections,site,key}=library;
  const home=!section, root=home?'./':'../';
  const items=home ? sections.map(({route,title,summary,entries})=>{
    const n=entries.length;
    return `<a class="entry" href="./${route}/"><svg aria-hidden="true" viewBox="0 0 40 40">${symbols[route]}</svg>
<div><h2>${title}</h2><p>${summary}</p></div>
<small${n?'':' class="idle"'}>${n+' model'+(n===1?'':'s')}</small>${arrow}</a>`;
  }) : section.entries.map(([name,summary],i)=>{
    const {title,guide}=models[name];
    return `<a class="entry model" href="../${guide}/"><small aria-hidden="true">${number(i)}</small>
<div><h2>${title}</h2><p>${summary}</p></div>${arrow}</a>`;
  });
  if(home && key==='electronics'){
    items.unshift('<a class="entry" href="'+studio+'"><svg aria-hidden="true" viewBox="0 0 40 40">'+symbols.studio+'</svg><div><h2>Electronics 3D Studio</h2><p>Create interactive models with AI or open a GDSII layout in 3D.</p></div><small>Toolkit</small><i aria-hidden="true">↗</i></a>');
  }
  // Mathematics opens directly onto its first experiment.
  const single=home&&key==='mathematics'&&sections.length===1;
  if(single){
    items.length=0;
    for(const [id,summary] of sections[0].entries)
      items.push('<a class="entry" href="./'+models[id].guide+'/"><svg aria-hidden="true" viewBox="0 0 40 40">'+symbols[sections[0].route]+'</svg><div><h2>'+models[id].title+'</h2><p>'+summary+'</p></div><small>Explore</small>'+arrow+'</a>');
  }
  const data = {
    brand:library.name, icon:iconURL(library), canonical:site+(home?'':section.route+'/'),
    root, page:home?'home':'sub', title:home?title:section.title,
    description:home?title+' '+subtitle+'.':section.summary,
    subtitle:home?'<p class="tagline">'+subtitle+'</p>':'',
    intro:home?'':'<a class="parent" href="../"><span aria-hidden="true">←</span> '+title+'</a>',
    directory:items.length?(single?'<p class="mathGroup"><a href="./signals-and-spectra/">Signals and Spectra</a></p>':'')+'<nav aria-label="'+(home?'Model categories':'Models')+'">\n'+items.join('\n')+'\n</nav>':
      '<div class="empty"><h2>No models yet</h2><p>'+section.summary+'</p></div>'
  };
  return template.replace(/\{\{(\w+)\}\}/g,(_,key)=>{
    if(!Object.hasOwn(data,key))throw Error('Unknown template field '+key);
    return data[key];
  });
}

function guideIndex(library=libraries.silicon){
  const {title,sections,site}=library;
  const lines=['# '+title+' '+subtitle,'',
    '> For a guided lesson, pick one question from the guide. Name the settings to hold fixed, change one control, then compare two readings with units. Explain the causal step that connects them. If a result surprises the reader, stay with that example and check the missing step before moving on.',
    '', '[Model library]('+site+') · [Source code]('+project+')'];
  for(const other of Object.values(libraries))if(other!==library)lines.push('- ['+other.name+']('+other.site+'llms.txt)');
  if(library===libraries.electronics)lines.push('- [Electronics 3D Studio]('+studio+')');
  for(const {route,title,entries} of sections){
    if(!entries.length)continue;
    lines.push('','## '+title,'');
    if(route==='devices')
      lines.push('- [Reading a MOS channel]('+site+'docs/mos-physics.md) — Forces, carrier density, pinch-off, threshold comparisons, temperature and noise.');
    for(const [id,summary] of entries){
      const model=models[id],slug=model.guide;
      lines.push('- ['+model.title+']('+site+'docs/'+slug+'.md) · [Interactive model]('+site+slug+'/) — '+summary);
    }
  }
  return lines.join('\n')+'\n';
}
// Resolve source references for readers who open the Markdown outside GitHub.
function webGuide(markdown,{site}=libraries.silicon){
  return markdown.replace(/\]\((\.\.\/[^)]+|[\w-]+\.md)\)/g,(_,href)=>{
    const dest=href.startsWith('../')?project+'/blob/main/'+href.slice(3):site+'docs/'+href;
    return ']('+dest+')';
  });
}
module.exports={directory,guideIndex,webGuide,iconURL};

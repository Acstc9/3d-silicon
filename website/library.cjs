'use strict';
const {models, site, project, sections} = require('./catalog.cjs');
const symbols = {
  devices:'<path d="M3 13 20 5l17 8v15l-17 8-17-8zM3 13l17 8 17-8m-17 8v15"/><path class="accent" d="m11.5 9 17 8v15M11 24h4m-2-2v4m12-1 3-1"/>',
  characterization:'<path d="M6 5v29h30M6 13h3m-3 10h3m7 8v3m10-3v3"/><path class="accent" d="M10 29c11 0 7-19 24-19"/><circle cx="21" cy="19" r="2.5" fill="#f6f9fc"/>',
  layout:'<rect x="4" y="5" width="32" height="30" rx="2"/><rect class="accent" x="9" y="10" width="22" height="20" rx="1"/><path d="M15 15v10m5-10v10m5-10v10"/>',
  gds:'<path d="M3 12 20 4l17 8-17 8zM3 28l17 8 17-8"/><path class="accent" d="m3 20 17 8 17-8m-27-5 17-8m-7 2 9 4"/>'
};
const arrow='<i aria-hidden="true">→</i>';
const number=i=>String(i+1).padStart(2,'0');
const title='Semiconductor Physics';
function directory(template, section) {
  const home=!section, root=home?'./':'../';
  const items=home ? sections.map(({route,title,summary,entries})=>{
    const n=entries.length;
    return `<a class="entry" href="./${route}/"><svg aria-hidden="true" viewBox="0 0 40 40">${symbols[route]}</svg>
<div><h2>${title}</h2><p>${summary}</p></div>
<small${n?'':' class="idle"'}>${n?n+' model'+(n===1?'':'s'):'No models yet'}</small>${arrow}</a>`;
  }) : section.entries.map(([name,summary],i)=>{
    const {title,guide}=models[name];
    return `<a class="entry model" href="../${guide}/"><small aria-hidden="true">${number(i)}</small>
<div><h2>${title}</h2><p>${summary}</p></div>${arrow}</a>`;
  });
  const data = {
    root, page:home?'home':'sub', title:home?title:section.title,
    description:home?'Interactive models of semiconductor devices, carrier transport and integrated circuit layout.':section.summary,
    intro:home?'<p>Interactive 3D models</p>':'<a class="parent" href="../"><span aria-hidden="true">←</span> '+title+'</a>',
    directory:items.length?'<nav aria-label="'+(home?'Model categories':'Models')+'">\n'+items.join('\n')+'\n</nav>':
      '<div class="empty"><h2>No models yet</h2><p>'+section.summary+'</p></div>'
  };
  return template.replace(/\{\{(\w+)\}\}/g,(_,key)=>{
    if(!Object.hasOwn(data,key))throw Error('Unknown template field '+key);
    return data[key];
  });
}

function guideIndex(){
  const lines=['# Silicon 3D','',
    '> Interactive semiconductor models. Each guide starts with named controls, settings and observations, followed by the physical model and implementation.',
    '', '[Model library]('+site+') · [Source code]('+project+')'];
  for(const {title,entries} of sections){
    if(!entries.length)continue;
    lines.push('','## '+title,'');
    for(const [id,summary] of entries){
      const model=models[id],slug=model.guide;
      lines.push('- ['+model.title+']('+site+'docs/'+slug+'.md) · [Interactive model]('+site+slug+'/) — '+summary);
    }
  }
  return lines.join('\n')+'\n';
}
// Resolve source references for readers who open the Markdown outside GitHub.
function webGuide(markdown){
  return markdown.replace(/\]\((\.\.\/[^)]+|[\w-]+\.md)\)/g,(_,href)=>{
    const dest=href.startsWith('../')?project+'/blob/main/'+href.slice(3):site+'docs/'+href;
    return ']('+dest+')';
  });
}
module.exports={directory,guideIndex,webGuide};

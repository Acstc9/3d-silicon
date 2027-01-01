'use strict';
const models = require('../engine/models.json');
const site = 'https://3d-silicon.linearili.com/';
const project = 'https://github.com/Acstc9/3d-silicon';

// Only models listed in a section get a public route. The static layout
// reference stays in the offline collection.
const silicon = [
  {route:'devices', title:'Basic Semiconductor Devices',
    summary:'Explore junctions, channels and the motion of charge carriers.',
    entries:[
      ['pn-junction','Watch the junction form and follow carriers under forward and reverse bias.'],
      ['nmos-switch','Vary W, L and bias. Compare drain currents and follow electrons through the channel.'],
      ['pmos-switch','Vary W, L and bias. Compare drain currents and follow holes through the channel.'],
      ['npn','Follow an electron through the base and see how bias changes the collector current.'],
      ['pnp','Follow holes from a P⁺ emitter through the N-well into the substrate collector.']
    ]},
  {route:'characterization', title:'Device Characterization',
    summary:'Relate device measurements to operating conditions.', entries:[
      ['transit-frequency','Find fT where the short-circuit current gain falls to one.']
    ]},
  {route:'layout', title:'Layout Techniques',
    summary:'See how layout choices affect the devices around them.',
    entries:[
      ['guard-ring','Compare guard rings and triple wells. Track an injected electron and measure the local substrate voltage change.'],
      ['latch-up','Drive OUT below GND or above VDD and compare how tap spacing affects latch-up.']
    ]},
];
const electronics = [
  {route:'electromagnetism', title:'Electromagnetism',
    summary:'Follow charges and fields from a single electron to a travelling wave.',
    entries:[
      ['uniform-fields','Launch a test charge and compare the electric and magnetic forces.'],
      ['electron-fields','Use a fixed probe to compare a passing electron with a pulse of radiation. Trace the same turn at two distances.'],
      ['electromagnetic-waves','Watch a wave travel in vacuum and compare it with a standing wave.'],
      ['interacting-charges','Compare the electric and magnetic forces on two moving charges.'],
    ]},
  {route:'circuit-fundamentals', title:'Circuit Fundamentals',
    summary:'See how voltage, current and resonance arise in circuits.',
    entries:[
      ['generating-voltage','Turn a copper coil in a magnetic field and compare its voltage with the output at the brushes.'],
      ['visualizing-voltage','Develop a visual intuition for voltage.'],
      ['visualizing-current','Compare DC drift and AC current density across a copper wire.'],
      ['lc-resonance','Watch energy move between the plates and coil. Add wire resistance to see it decay.'],
    ]},
  {route:'feedback-and-stability', title:'Feedback and Stability',
    summary:'Explore loop gain, phase margin and transient response.', entries:[
      ['buffer-stability','Load a voltage follower and compare phase margin with overshoot and ringing.']
    ]},
  {route:'rf-effects', title:'RF Effects',
    summary:'Explore self-resonance, transmission lines and impedance matching.',
    entries:[
      ['capacitor-self-resonance','Sweep frequency and see lead inductance take over above resonance.'],
      ['inductor-self-resonance','Compare the winding current with the current through stray capacitance.'],
      ['transmission-line','Send a pulse down a line. Change the load and follow the reflection back to the source.']
    ]},
  {route:'data-converters', title:'Data Converters',
    summary:'Follow sampling, quantization and signal reconstruction.', entries:[]},
  {route:'clock-circuits', title:'Clock Circuits',
    summary:'Explore oscillation, phase locking and jitter.', entries:[
      ['ring-oscillator','Follow an edge around an odd number of inverters and measure its period.']
    ]},
  {route:'references', title:'References',
    summary:'Trace how voltage and current references respond to temperature and supply changes.', entries:[]},
  {route:'serdes', title:'SERDES',
    summary:'Follow data through serialization, transmission and clock recovery.', entries:[]}
];
const mathematics = [
  {route:'signals-and-spectra', title:'Signals and Spectra',
    summary:'Move between a waveform and its spectrum.',entries:[
      ['power-spectral-density','Split a voltage or current waveform into bands and see how much power each delivers to a resistor.']
    ]}
];

function course(key, name, title, pages, sections) {
  const url = 'https://3d-'+key+'.linearili.com/';
  const published=sections.flatMap(s=>s.entries.map(([id])=>id));
  const icon=key+'.svg', folder=key==='silicon'?'public':'public-'+key;
  const files=['index.html','llms.txt',icon,
    ...(key==='silicon'?['docs/mos-physics.md']:[]),
    ...sections.map(s=>s.route+'/index.html'),
    ...published.flatMap(id=>[models[id].guide+'/index.html','docs/'+models[id].guide+'.md'])];
  if(new Set(files).size!==files.length)throw Error('Duplicate route in '+name);
  return {key,name,title,pages,site:url,folder,icon,sections,published,files};
}
const libraries={
  silicon:course('silicon','3D Silicon','Visualizing Semiconductors','silicon-3d',silicon),
  mathematics:course('mathematics','3D Mathematics','Visualizing Engineering Mathematics','linearili-mathematics',mathematics),
  electronics:course('electronics','3D Electronics','Visualizing Electronics','linearili-electronics',electronics)
};
const sections=Object.values(libraries).flatMap(c=>c.sections);
const published=Object.values(libraries).flatMap(c=>c.published);
if(new Set(published).size!==published.length)throw Error('A model has two homes.');
const files=Object.values(libraries).flatMap(c=>c.files);
const owner=id=>Object.values(libraries).find(c=>c.published.includes(id));
const studio='https://studio.linearili.com/';
// Preserve incoming links to the original six circuit sections, 13 lessons and Markdown.
const moved=['feedback-and-stability','rf-effects','data-converters','clock-circuits','references','serdes',
  'uniform-fields','electron-fields','electromagnetic-waves','interacting-charges','generating-voltage',
  'visualizing-voltage','visualizing-current','capacitor-self-resonance','inductor-self-resonance',
  'lc-resonance','transmission-line','buffer-stability','ring-oscillator'];
function redirects(){
  const target=libraries.electronics;
  return moved.flatMap(slug=>{
    if(!target.files.includes(slug+'/index.html'))throw Error('Missing redirect target '+slug);
    const rules=['','/','/index.html'].map(s=>'/'+slug+s+' '+target.site+slug+'/ 301');
    if(target.files.includes('docs/'+slug+'.md'))rules.push('/docs/'+slug+'.md '+target.site+'docs/'+slug+'.md 301');
    return rules;
  }).join('\n')+'\n';
}
module.exports={models,site,project,sections,published,files,libraries,owner,studio,redirects};

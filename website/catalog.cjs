'use strict';
const models = require('../engine/models.json');
const site = 'https://3d-silicon.linearili.com/';
const project = 'https://github.com/Acstc9/3d-silicon';

// Only models listed in a section get a public route. The static layout
// reference stays in the offline collection.
const sections = [
  {route:'devices', title:'Basic Semiconductor Devices',
    summary:'Explore junctions, channels and the motion of charge carriers.',
    entries:[
      ['pn-junction','Watch the junction form and follow carriers under forward and reverse bias.'],
      ['nmos-switch','Form an electron channel and compare drift with diffusion near the drain.'],
      ['pmos-switch','Lower the gate voltage and follow holes through the channel.'],
      ['npn','Follow an electron through the base and see how bias changes the collector current.'],
      ['pnp','Follow holes from a P⁺ emitter through the N-well into the substrate collector.']
    ]},
  {route:'characterization', title:'Device Characterization',
    summary:'Relate device measurements to operating conditions.', entries:[]},
  {route:'layout', title:'Layout Techniques',
    summary:'See how layout choices affect the devices around them.',
    entries:[
      ['guard-ring','Compare guard rings and triple wells. Track an injected electron and measure the local substrate voltage change.'],
      ['latch-up','Find the parasitic NPN and PNP in a CMOS inverter. Trigger latch-up, then compare tap placement.']
    ]},
  {route:'gds', title:'GDSII to 3D',
    summary:'Explore chip layouts reconstructed from GDSII files.', entries:[]},
  {route:'feedback-and-stability', title:'Feedback and Stability',
    summary:'Explore loop gain, phase margin and transient response.', entries:[]},
  {route:'rf-effects', title:'RF Effects',
    summary:'See how parasitics and coupling affect high-frequency signals.', entries:[]},
  {route:'data-converters', title:'Data Converters',
    summary:'Follow sampling, quantization and signal reconstruction.', entries:[]},
  {route:'clock-circuits', title:'Clock Circuits',
    summary:'Explore oscillation, phase locking and jitter.', entries:[]},
  {route:'references', title:'References',
    summary:'Trace how voltage and current references respond to temperature and supply changes.', entries:[]},
  {route:'serdes', title:'SERDES',
    summary:'Follow data through serialization, transmission and clock recovery.', entries:[]}
];
const published = sections.flatMap(s=>s.entries.map(([id])=>id));
const files = ['index.html', 'llms.txt',
  ...sections.map(s=>s.route+'/index.html'),
  ...published.flatMap(id=>[models[id].guide+'/index.html','docs/'+models[id].guide+'.md'])];
if (new Set(files).size !== files.length) throw Error('Duplicate entry in the public catalog');
module.exports = {models, site, project, sections, published, files};

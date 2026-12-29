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
      ['npn','Follow an electron through the base and see how bias changes the collector current.']
    ]},
  {route:'characterization', title:'Device Characterization',
    summary:'Relate device measurements to operating conditions.', entries:[]},
  {route:'operational-amplifiers', title:'Operational Amplifiers',
    summary:'Trace signal paths, gain and feedback in op-amp circuits.', entries:[]},
  {route:'data-converters', title:'Data Converters',
    summary:'Follow sampling, quantization and signal reconstruction.', entries:[]},
  {route:'layout', title:'Layout Techniques',
    summary:'See how layout choices affect the devices around them.',
    entries:[
      ['guard-ring','Compare guard rings and triple wells. Track an injected electron and measure the local substrate voltage change.']
    ]},
  {route:'gds', title:'GDS to 3D',
    summary:'Explore chip layouts reconstructed from GDS files.', entries:[]},
  {route:'rf-effects', title:'RF Effects',
    summary:'See how parasitics and coupling affect high-frequency signals.', entries:[]},
  {route:'signal-chains', title:'Signal Chains',
    summary:'Follow a signal from input to output, one stage at a time.', entries:[]}
];
const published = sections.flatMap(s=>s.entries.map(([id])=>id));
const files = ['index.html', 'llms.txt',
  ...sections.map(s=>s.route+'/index.html'),
  ...published.flatMap(id=>[models[id].guide+'/index.html','docs/'+models[id].guide+'.md'])];
if (new Set(files).size !== files.length) throw Error('Duplicate entry in the public catalog');
module.exports = {models, site, project, sections, published, files};

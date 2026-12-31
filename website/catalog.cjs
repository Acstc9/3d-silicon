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
  {route:'feedback-and-stability', title:'Feedback and Stability',
    summary:'Explore loop gain, phase margin and transient response.', entries:[
      ['buffer-stability','Load a voltage follower and compare phase margin with overshoot and ringing.']
    ]},
  {route:'rf-effects', title:'RF Effects',
    summary:'Explore charges, fields, voltage and current, then follow high-frequency signals.',
    entries:[
      ['uniform-fields','Launch a test charge and compare the electric and magnetic forces.'],
      ['electron-fields','Follow a moving electron or measure its fields at a fixed point.'],
      ['electromagnetic-waves','Watch a wave travel in vacuum and compare it with a standing wave.'],
      ['interacting-charges','Move one charge and follow the change in force at the other.'],
      ['electrons-in-copper','See how electrons move and redistribute in an isolated wire.'],
      ['generating-voltage','Move a copper rod through a magnetic field and measure the voltage across its ends.'],
      ['visualizing-voltage','Develop a visual intuition for voltage.'],
      ['visualizing-current','Compare DC drift and AC current density across a copper wire.'],
      ['capacitor-self-resonance','Sweep frequency and see lead inductance take over above resonance.'],
      ['inductor-self-resonance','Compare the winding current with the current through stray capacitance.'],
      ['lc-resonance','Watch energy move between the plates and coil. Add wire resistance to see it decay.'],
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
const published = sections.flatMap(s=>s.entries.map(([id])=>id));
const files = ['index.html', 'llms.txt', 'silicon.svg', 'docs/mos-physics.md',
  ...sections.map(s=>s.route+'/index.html'),
  ...published.flatMap(id=>[models[id].guide+'/index.html','docs/'+models[id].guide+'.md'])];
if (new Set(files).size !== files.length) throw Error('Duplicate entry in the public catalog');
module.exports = {models, site, project, sections, published, files};

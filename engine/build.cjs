'use strict';
const path=require('node:path');
const {pack}=require('./pack.cjs');
const {checkLock}=require('./review.cjs');
const [name,flag,...extra]=process.argv.slice(2);
const models=require('./models.json');
if(!Object.hasOwn(models,name)||extra.length||(flag&&flag!=='--check'))throw Error('Usage: node engine/build.cjs <model> [--check]');
const lock=checkLock(__dirname),root=path.dirname(__dirname),model=models[name];
pack({source:path.join(root,'models',name),target:path.join(root,'Exports',name+'.html'),
  iconFile:path.join(root,'website',require('../website/catalog.cjs').owner(name)?.icon||'silicon.svg'),guideFile:path.join(root,'docs',model.guide+'.md'),
  model,lock,check:flag==='--check'});

'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {review,checkLock}=require('../engine/review.cjs');
const engine=path.resolve(__dirname,'../engine');
test('All lessons declare existing dependencies and a component review with a pinned runtime',()=>{
  const lock=checkLock(engine);
  for(const name of Object.keys(require('../engine/models.json')))
    review(path.resolve(__dirname,'../models',name),engine,false,lock);
});

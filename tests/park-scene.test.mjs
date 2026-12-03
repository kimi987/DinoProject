import test from 'node:test';
import assert from 'node:assert/strict';
import {scene,exhibits} from '../dist/park-scene.mjs';
test('four selectable exhibits have independent world-space centers',()=>{
  assert.deepEqual(exhibits.map(z=>z.id),['triceratops','stegosaurus','hadrosaur','brachiosaur']);
  assert.equal(new Set(exhibits.map(z=>z.center.join(','))).size,4);
  assert.ok(exhibits.every(z=>z.center.length===3&&z.center.every(Number.isFinite)));
});
test('geometry commands are finite, nondegenerate and supported',()=>{
  assert.ok(scene.length>100&&scene.length<1000);
  for(const o of scene){
    assert.ok(['box','sphere','cone','cylinder'].includes(o.kind));
    assert.match(o.color,/^#[\da-f]{6}$/i);
    assert.ok(o.position.length===3&&o.position.every(Number.isFinite));
    assert.ok(o.scale.length===3&&o.scale.every(v=>Number.isFinite(v)&&v>0));
    if(o.rotation)assert.ok(o.rotation.length===3&&o.rotation.every(Number.isFinite));
  }
});

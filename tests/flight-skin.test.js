import test from 'node:test';
import assert from 'node:assert/strict';
import {syncFlightSkin} from '../src/entities/flightSkin.js';

test('apenas a pele visível é sincronizada uma vez por quadro mesmo com malhas compartilhadas',()=>{
  let calls=0,bones=0;
  const skeleton={update(){bones++;}};
  const mesh={skeleton,isSkinnedMesh:true,onBeforeRender(){assert.equal(this.skeleton,skeleton);calls++;}};
  const parts=[mesh,{...mesh},{}];
  syncFlightSkin({traverse:fn=>parts.forEach(fn)});
  assert.equal(parts[2].onBeforeRender,undefined);
  const renderer={shadowMap:{enabled:true},info:{render:{frame:52}}};
  parts[0].onBeforeRender(renderer);parts[1].onBeforeRender(renderer);
  assert.equal(bones,1);
  renderer.info.render.frame++;
  parts[0].onBeforeRender(renderer);
  assert.equal(bones,2);
  renderer.shadowMap.enabled=false;
  renderer.info.render.frame++;
  parts[0].onBeforeRender(renderer);
  assert.equal(bones,2);assert.equal(calls,4);
});

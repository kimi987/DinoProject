import test from 'node:test';
import assert from 'node:assert/strict';
import { createControls } from '../dist/park-controls.mjs';

function target() {
  const handlers = new Map();
  return {
    addEventListener(type, cb) {
      if (!handlers.has(type)) handlers.set(type, []);
      handlers.get(type).push(cb);
    },
    emit(type, values = {}) {
      const e = { target: this, prevented: false, preventDefault() { this.prevented = true; }, ...values };
      for (const cb of handlers.get(type) ?? []) cb(e);
      return e;
    }
  };
}
function fixture({ width = 1000, height = 600, reduce = false } = {}) {
  const win = { ...target(), matchMedia: () => ({ matches: reduce }) };
  const doc = { ...target(), defaultView: win, activeElement: null };
  const canvas = { ...target(), clientWidth: width, clientHeight: height, tabIndex: -1, style: {},
    ownerDocument: doc, focus() { doc.activeElement = this; }, setPointerCapture() {} };
  const modes = [];
  const controls = createControls(canvas, { onModeChange: mode => modes.push(mode) });
  return { canvas, controls, win, doc, modes };
}
const eps = (a, b) => assert.ok(Math.abs(a-b)<1e-7, String([a,b]));

test('starts near vertical, North-up and fits a portrait viewport', () => {
  const { controls, canvas } = fixture({ width: 350, height: 610 });
  const camera = controls.getCamera();
  assert.equal(controls.getMode(), 'overview');
  assert.deepEqual(camera.target, [0,0,0]);
  assert.ok(camera.eye[1] > 80);
  assert.ok(camera.up[2] < -0.99);
  eps(camera.orthoSize * 350/610, 80);
  assert.equal(canvas.tabIndex, 0);
  assert.equal(canvas.style.touchAction, 'none');
});
test('wheel zoom, drag rotates, and fly-to centers an exhibit', () => {
  const { controls, canvas } = fixture();
  const before = controls.getCamera();
  assert.equal(canvas.emit('wheel',{deltaY:-150,deltaMode:0}).prevented,true);
  assert.ok(controls.getCamera().orthoSize < before.orthoSize);
  canvas.emit('pointerdown', {button:0,pointerId:1,clientX:10,clientY:10});
  canvas.emit('pointermove', {pointerId:1,clientX:110,clientY:90});
  canvas.emit('pointerup', {pointerId:1});
  assert.ok(Math.abs(controls.getCamera().eye[0]) > 20);
  controls.focus([12,0,-11]);
  controls.step(0.2);
  assert.ok(controls.getCamera().target[0]>0 && controls.getCamera().target[0]<12);
  controls.step(0.4);
  assert.deepEqual(controls.getCamera().target,[12,0,-11]);
  controls.reset();
  assert.deepEqual(controls.getCamera(),before);
});
test('walk is perspective, starts toward the window, and cannot cross the boundaries', () => {
  const { controls, canvas, doc, modes } = fixture();
  controls.walk();
  const start = controls.getCamera();
  assert.equal(controls.getMode(),'walk');
  assert.equal(doc.activeElement,canvas);
  assert.equal(start.orthoSize,undefined);
  assert.ok(start.fov>1);
  assert.deepEqual(start.eye,[-13,1.65,-1]);
  assert.ok(start.target[2]<start.eye[2]);
  controls.nudge(0,100);
  eps(controls.getCamera().eye[2],-2.25);
  controls.rotate(Math.PI/2);
  controls.nudge(100,100);
  assert.equal(controls.getCamera().eye[0],-5);
  assert.equal(controls.getCamera().eye[2],2.5);
  controls.overview();
  assert.deepEqual(modes,['walk','overview']);
});
test('WASD gets consumed only in focused walking mode, blur/key release clear movement, Escape exits', () => {
  const { controls, win, doc } = fixture();
  assert.equal(win.emit('keydown',{key:'w'}).prevented,false);
  controls.walk();
  assert.equal(win.emit('keydown',{key:'w'}).prevented,true);
  controls.step(0.1);
  eps(controls.getCamera().eye[2],-1.38);
  win.emit('keyup',{key:'w'});
  controls.step(0.1);
  eps(controls.getCamera().eye[2],-1.38);
  win.emit('keydown',{key:'ArrowUp'});
  win.emit('blur');
  controls.step(0.1);
  eps(controls.getCamera().eye[2],-1.38);
  doc.activeElement = null;
  assert.equal(win.emit('keydown',{key:'w'}).prevented,false);
  controls.walk();
  assert.equal(win.emit('keydown',{key:'Escape'}).prevented,true);
  assert.equal(controls.getMode(),'overview');
});
test('reduced-motion preference focuses instantly and input array is copied', () => {
  const { controls } = fixture({reduce:true});
  const center=[-9,0,-13];
  controls.focus(center); center[0]=88;
  assert.deepEqual(controls.getCamera().target,[-9,0,-13]);
});

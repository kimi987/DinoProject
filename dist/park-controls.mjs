const R = Math.PI / 180;
const DEFAULT_VIEW = { azimuth: 0, altitude: 88 * R, zoom: 1, center: [0, 0, 0] };
const WALK_SPAWN = [-13, 1.65, -1.0];
const WALK_BOUNDS = { x: [-21, -5], z: [-2.25, 2.5] };
const KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright']);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = v => Math.atan2(Math.sin(v), Math.cos(v));

/**
 * Camera controller. step accepts seconds. Positive nudge Z moves forward.
 * The full-map view and selected exhibit view are orthographic.
 */
export function createControls(canvas, options = {}) {
  const doc = canvas.ownerDocument;
  const win = doc.defaultView;
  const keys = new Set();
  let mode = 'overview';
  let eye = [...WALK_SPAWN], heading = 0, pitch = 0.01;
  let map = { ...DEFAULT_VIEW, center: [...DEFAULT_VIEW.center] };
  let tween = null;
  let pointer = null;
  if (canvas.tabIndex < 0) canvas.tabIndex = 0;
  canvas.style.touchAction = 'none';
  function canvasFocus() { canvas.focus({ preventScroll: true }); }
  function setMode(next) {
    keys.clear();
    pointer = null;
    if (mode === next) return;
    mode = next;
    options.onModeChange?.(mode);
  }
  function resetMap() {
    tween = null;
    map = { ...DEFAULT_VIEW, center: [...DEFAULT_VIEW.center] };
  }
  function overview() {
    resetMap();
    setMode('overview');
  }
  function reset() {
    eye = [...WALK_SPAWN];
    heading = 0;
    pitch = 0.01;
    overview();
  }
  function walk() {
    if (mode === 'walk') { canvasFocus(); return; }
    eye = [...WALK_SPAWN];
    heading = 0;
    pitch = 0.01;
    setMode('walk');
    canvasFocus();
  }
  function focus(center) {
    if (!Array.isArray(center) || center.length !== 3 || !center.every(Number.isFinite)) return;
    setMode('overview');
    const from = { ...map, center: [...map.center] };
    const next = {
      ...map,
      altitude: clamp(map.altitude, 47 * R, 62 * R),
      zoom: 0.45,
      center: [...center]
    };
    if (win.matchMedia?.('(prefers-reduced-motion: reduce)').matches) { map = next; tween = null; return; }
    tween = { from, next, age: 0 };
  }
  function nudge(dx = 0, dz = 0) {
    if (mode !== 'walk' || !Number.isFinite(dx) || !Number.isFinite(dz)) return;
    const c = Math.cos(heading), s = Math.sin(heading);
    eye[0] = clamp(eye[0] + dx * c + dz * s, ...WALK_BOUNDS.x);
    eye[2] = clamp(eye[2] + dx * s - dz * c, ...WALK_BOUNDS.z);
  }
  function rotate(delta) {
    if (!Number.isFinite(delta)) return;
    if (mode === 'walk') heading = wrap(heading + delta);
    else { tween = null; map.azimuth = wrap(map.azimuth + delta); }
  }
  function step(dt) {
    if (!Number.isFinite(dt) || dt <= 0) return;
    if (tween && mode === 'overview') {
      tween.age += dt;
      const a = clamp(tween.age / 0.55, 0, 1), k = a*a*(3-2*a);
      const { from, next } = tween;
      map.center = from.center.map((n, i) => lerp(n, next.center[i], k));
      map.zoom = lerp(from.zoom, next.zoom, k);
      map.altitude = lerp(from.altitude, next.altitude, k);
      if (a === 1) tween = null;
    }
    if (mode !== 'walk') return;
    const has = (a, b) => Number(keys.has(a) || keys.has(b));
    const dx = has('d','arrowright') - has('a','arrowleft');
    const dz = has('w','arrowup') - has('s','arrowdown');
    if (dx || dz) {
      const speed = Math.min(dt, 0.1) * 3.8 / Math.hypot(dx, dz);
      nudge(dx * speed, dz * speed);
    }
  }
  function getCamera() {
    if (mode === 'walk') {
      const c = Math.cos(pitch);
      const dir = [Math.sin(heading) * c, Math.sin(pitch), -Math.cos(heading) * c];
      return { eye: [...eye], target: eye.map((v, i) => v + dir[i]), up: [0,1,0], fov: 64 * R };
    }
    const { altitude, azimuth, zoom, center } = map;
    const a = Math.sin(azimuth), b = Math.cos(azimuth);
    const c = Math.cos(altitude), s = Math.sin(altitude);
    const aspect = Math.max(0.2, (canvas.clientWidth || 1) / (canvas.clientHeight || 1));
    const framing = Math.max(59, 80/aspect);
    return { eye: [center[0] + a*c*85, center[1] + s*85, center[2] + b*c*85],
      target: [...center], up: [-a*s,c,-b*s], orthoSize: framing * zoom };
  }
  function inScope(el) {
    return el === canvas || Boolean(options.keyboardScope?.contains(el) || el?.closest?.('[data-park-controls]'));
  }
  function keydown(event) {
    if (mode !== 'walk' || !(inScope(event.target) || inScope(doc.activeElement))) return;
    const key = event.key.toLowerCase();
    if (KEYS.has(key)) { keys.add(key); event.preventDefault(); }
    else if (key === 'escape') { event.preventDefault(); overview(); }
  }
  function keyup(event) { keys.delete(event.key.toLowerCase()); }
  function clear() { keys.clear(); pointer = null; }
  function pointerDown(event) {
    if (event.button !== 0 || pointer !== null) return;
    canvasFocus();
    pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, total: 0 };
    try { canvas.setPointerCapture(event.pointerId); } catch {}
  }
  function pointerMove(event) {
    if (pointer?.id !== event.pointerId) return;
    const dx = event.clientX - pointer.x, dy = event.clientY - pointer.y;
    pointer.x = event.clientX; pointer.y = event.clientY;
    pointer.total += Math.hypot(dx, dy);
    if (pointer.total < 3) return;
    if (mode === 'walk') {
      rotate(dx * 0.006);
      pitch = clamp(pitch - dy * 0.005, -75 * R, 75 * R);
    } else {
      rotate(-dx * 0.008);
      map.altitude = clamp(map.altitude - dy * 0.006, 25 * R, 89.5 * R);
    }
  }
  function pointerUp(event) {
    if (pointer?.id === event.pointerId) pointer = null;
  }
  function wheel(event) {
    if (mode !== 'overview') return;
    event.preventDefault();
    tween = null;
    const unit = event.deltaMode === 1 ? 16 : (event.deltaMode === 2 ? 320 : 1);
    map.zoom = clamp(map.zoom * Math.exp(clamp(event.deltaY * unit * 0.0012, -0.6, 0.6)), 0.25, 1.65);
  }
  function focusOut(event) { if (!inScope(event.relatedTarget)) clear(); }
  win.addEventListener('keydown', keydown);
  win.addEventListener('keyup', keyup);
  win.addEventListener('blur', clear);
  doc.addEventListener('focusout', focusOut);
  canvas.addEventListener('pointerdown', pointerDown);
  canvas.addEventListener('pointermove', pointerMove);
  canvas.addEventListener('pointerup', pointerUp);
  canvas.addEventListener('pointercancel', pointerUp);
  canvas.addEventListener('lostpointercapture', pointerUp);
  canvas.addEventListener('wheel', wheel, { passive: false });
  return { getCamera, step, reset, focus, walk, overview, nudge, rotate, getMode: () => mode };
}

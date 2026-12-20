// 360° tour: equirectangular Cycles panoramas (image centre = east / +x), hotspots to linked viewpoints.
import * as THREE from 'three';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

const view = document.getElementById('view');
const fade = document.getElementById('fade');
const roomName = document.getElementById('roomName');
const roomsBar = document.getElementById('rooms');
const msg = document.getElementById('msg');
const msgText = document.getElementById('msgText');

const renderer = new THREE.WebGLRenderer({ antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
view.appendChild(renderer.domElement);
const labels = new CSS2DRenderer();
labels.domElement.style.position = 'absolute';
labels.domElement.style.inset = '0';
labels.domElement.style.pointerEvents = 'none';
view.appendChild(labels.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, 1, 0.01, 100);
const hotGroup = new THREE.Group();
scene.add(hotGroup);

let panos = [], byId = {}, current = null, lon = 0, lat = -5, dirty = true;
const loader = new THREE.TextureLoader();
const cache = new Map();

function loadTex(id) {
  if (!cache.has(id)) {
    cache.set(id, new Promise((res, rej) => loader.load(`pano/${id}.jpg?v=12`, t => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.mapping = THREE.EquirectangularReflectionMapping;
      res(t);
    }, undefined, e => { cache.delete(id); rej(e); })));
  }
  return cache.get(id);
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h); labels.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
}
addEventListener('resize', resize);

function buildHotspots(p) {
  for (const o of [...hotGroup.children]) { o.element.remove(); hotGroup.remove(o); }
  for (const id of p.links) {
    const q = byId[id];
    if (!q) continue;
    const el = document.createElement('div');
    el.className = 'hot';
    el.innerHTML = `<div class="ring"></div><div class="tag">${q.name}</div>`;
    el.addEventListener('pointerdown', e => e.stopPropagation());
    el.addEventListener('click', () => go(id, true));
    const o = new CSS2DObject(el);
    o.position.set(q.u - p.u, -p.h + 0.05, q.v - p.v);
    hotGroup.add(o);
  }
}

function buildRoomBar() {
  roomsBar.innerHTML = '';
  for (const p of panos) {
    const b = document.createElement('button');
    b.textContent = p.name; b.dataset.id = p.id;
    b.addEventListener('click', () => go(p.id, false));
    roomsBar.appendChild(b);
  }
}

async function go(id, faceTravel) {
  const p = byId[id];
  if (!p || p === current) return;
  const from = current;
  fade.classList.remove('off');
  try {
    const [tex] = await Promise.all([loadTex(id), new Promise(r => setTimeout(r, 300))]);
    scene.background = tex;
    if (faceTravel && from) lon = THREE.MathUtils.radToDeg(Math.atan2(p.v - from.v, p.u - from.u));
    current = p;
    roomName.textContent = p.name;
    for (const b of roomsBar.children) { b.classList.toggle('on', b.dataset.id === id); if (b.dataset.id === id) roomsBar.scrollTo({ left: b.offsetLeft - (roomsBar.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' }); }
    buildHotspots(p);
    history.replaceState(null, '', '#' + id);
    msg.style.display = 'none';
    dirty = true;
    fade.classList.add('off');
    p.links.forEach(l => loadTex(l).catch(() => {}));  // warm the next hops
  } catch (e) {
    showError(`"${p.name}" зургийг ачаалж чадсангүй.`, () => go(id, faceTravel));
  }
}

function showError(text, retry) {
  msgText.textContent = text;
  msg.style.display = 'grid';
  document.getElementById('retry').onclick = () => { msg.style.display = 'none'; retry(); };
}

// look controls: drag (mouse/touch), wheel / pinch zoom, arrow keys
const pts = new Map();
let pinch0 = 0, fov0 = 75;
view.addEventListener('pointerdown', e => {
  view.setPointerCapture(e.pointerId);
  pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
  view.classList.add('drag');
  if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); fov0 = camera.fov; }
});
view.addEventListener('pointermove', e => {
  const prev = pts.get(e.pointerId);
  if (!prev) return;
  const cur = { x: e.clientX, y: e.clientY };
  pts.set(e.pointerId, cur);
  if (pts.size === 2) {
    const [a, b] = [...pts.values()];
    setFov(fov0 * pinch0 / Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)));
    return;
  }
  const k = camera.fov / innerHeight;
  lon -= (cur.x - prev.x) * k;
  lat += (cur.y - prev.y) * k;
  dirty = true;
});
const end = e => { pts.delete(e.pointerId); if (!pts.size) view.classList.remove('drag'); };
view.addEventListener('pointerup', end);
view.addEventListener('pointercancel', end);
view.addEventListener('wheel', e => { e.preventDefault(); setFov(camera.fov + e.deltaY * 0.04); }, { passive: false });
addEventListener('keydown', e => {
  const d = { ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] }[e.key];
  if (d) { lon += d[0]; lat += d[1]; dirty = true; }
});
function setFov(f) { camera.fov = THREE.MathUtils.clamp(f, 30, 100); camera.updateProjectionMatrix(); dirty = true; }

function loop() {
  requestAnimationFrame(loop);
  if (!dirty) return;
  dirty = false;
  lat = THREE.MathUtils.clamp(lat, -85, 85);
  const phi = THREE.MathUtils.degToRad(lat), th = THREE.MathUtils.degToRad(lon);
  camera.lookAt(Math.cos(phi) * Math.cos(th), Math.sin(phi), Math.cos(phi) * Math.sin(th));
  renderer.render(scene, camera);
  labels.render(scene, camera);
}

async function start() {
  try {
    const r = await fetch('pano/panos.json?v=2');
    if (!r.ok) throw new Error(r.status);
    panos = await r.json();
  } catch (e) {
    showError('Аяллын өгөгдлийг ачаалж чадсангүй.', start);
    return;
  }
  byId = Object.fromEntries(panos.map(p => [p.id, p]));
  buildRoomBar();
  resize();
  loop();
  const first = byId[location.hash.slice(1)] ? location.hash.slice(1) : 'entrance';
  if (first === 'entrance') lon = -100;  // face into the flat from the front door
  go(first, false);
}
start();

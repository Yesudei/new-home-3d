// 3D model of "В-орон сууц" traced from the floor plan photo (IMG_7559.HEIC).
// Plan coordinates: u = along the Y-axis grid (Y3 = 0, Y4 = 6.1, Y5 = 11.6, Y6 = 12.6),
//                   v = along the X-axis grid (X1 = 0, X2 = 5.4, X3 = 9.4, X4 = 15.9, X5 = 19.4).
// World: x = u, z = v, y = up. Units: metres.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { PointerLockControls } from 'three/addons/controls/PointerLockControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const H = 2.8;            // ceiling height
const T_EXT = 0.25;       // exterior wall thickness
const T_INT = 0.12;       // interior wall thickness
const CUT = 0.42;         // cutaway wall scale (≈1.2 m)
const CX = 6.5, CZ = 8.8; // model centre

// ---------- renderer / scene ----------
const app = document.getElementById('app');
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.shadowMap.autoUpdate = false; // static scene: shadows are recomputed only when walls change
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
app.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(innerWidth, innerHeight);
Object.assign(labelRenderer.domElement.style, { position: 'fixed', top: '0', left: '0', pointerEvents: 'none' });
app.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xebe7e1);
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.55;

scene.add(new THREE.HemisphereLight(0xfffaf0, 0xb8ad9e, 0.55));
const sun = new THREE.DirectionalLight(0xfff1dc, 2.4);
sun.position.set(CX + 12, 26, CZ + 9);
sun.target.position.set(CX, 0, CZ);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -17, right: 17, top: 17, bottom: -17, near: 1, far: 80 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
scene.add(sun, sun.target);

const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, 0.05, 300);
const orbit = new OrbitControls(camera, renderer.domElement);
orbit.enableDamping = true;
orbit.maxPolarAngle = Math.PI * 0.495;
orbit.target.set(CX, 0, CZ);

const wallsG = new THREE.Group();      // scaled down in cutaway mode
const headersG = new THREE.Group();    // lintels above doors/windows — hidden in cutaway
const wallItemsG = new THREE.Group();  // wall cabinets, mirrors, art, pendants — hidden in cutaway
const furnG = new THREE.Group();
const labelsG = new THREE.Group();
scene.add(wallsG, headersG, wallItemsG, furnG, labelsG);

// ---------- helpers ----------
function rng(seed) { return () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const rand = rng(61);

function canvasTex(size, metres, draw) {
  const c = document.createElement('canvas'); c.width = c.height = size;
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  t.repeat.set(1 / metres, 1 / metres);
  return t;
}

const oakTex = canvasTex(1024, 2.4, (g, s) => {
  const rows = 12, rh = s / rows, r = rng(7);
  for (let i = 0; i < rows; i++) {
    let x = -r() * s * 0.5;
    while (x < s) {
      const len = s * (0.35 + r() * 0.3);
      const l = 60 + r() * 8;
      g.fillStyle = `hsl(${30 + r() * 6}, ${34 + r() * 10}%, ${l}%)`;
      g.fillRect(x, i * rh, len, rh);
      g.globalAlpha = 0.12;
      for (let k = 0; k < 9; k++) {
        g.strokeStyle = r() > 0.5 ? '#6b4a2b' : '#fff3e0';
        g.beginPath();
        const y = i * rh + r() * rh;
        g.moveTo(x, y); g.bezierCurveTo(x + len * 0.3, y + (r() - 0.5) * 6, x + len * 0.7, y + (r() - 0.5) * 6, x + len, y);
        g.stroke();
      }
      g.globalAlpha = 1;
      g.fillStyle = 'rgba(70,45,25,.55)'; g.fillRect(x, i * rh, 2, rh);
      x += len;
    }
    g.fillStyle = 'rgba(70,45,25,.5)'; g.fillRect(0, i * rh, s, 2);
  }
});
const tileTex = canvasTex(512, 1.2, (g, s) => {
  const r = rng(3), n = 2, ts = s / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    g.fillStyle = `hsl(36, 8%, ${84 + r() * 4}%)`; g.fillRect(i * ts, j * ts, ts, ts);
  }
  g.fillStyle = '#b7b1a8';
  for (let i = 0; i <= n; i++) { g.fillRect(i * ts - 2, 0, 4, s); g.fillRect(0, i * ts - 2, s, 4); }
});
const deckTex = canvasTex(1024, 2.0, (g, s) => {
  const r = rng(11), n = 14, bh = s / n;
  for (let i = 0; i < n; i++) {
    g.fillStyle = `hsl(28, ${28 + r() * 8}%, ${40 + r() * 7}%)`; g.fillRect(0, i * bh, s, bh);
    g.fillStyle = 'rgba(30,20,12,.7)'; g.fillRect(0, i * bh, s, 4);
  }
});

const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...o });
const M = {
  wall: std(0xf4f1ec, { roughness: 0.92 }),
  frame: std(0x3a3835, { roughness: 0.45, metalness: 0.4 }),
  glass: new THREE.MeshStandardMaterial({ color: 0xbcd6de, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }),
  wood: std(0xffffff, { map: oakTex, roughness: 0.55 }),
  tile: std(0xffffff, { map: tileTex, roughness: 0.35 }),
  deck: std(0xffffff, { map: deckTex, roughness: 0.8 }),
  slab: std(0xd6cfc4, { roughness: 0.95 }),
  ground: std(0xe2ddd5, { roughness: 1 }),
  oak: std(0xc39c6d, { roughness: 0.6 }),
  oakDark: std(0x7d5d40, { roughness: 0.6 }),
  white: std(0xf3f1ed, { roughness: 0.45 }),
  fabric: std(0xbdb6ab, { roughness: 0.95 }),
  fabricDark: std(0x6f6a64, { roughness: 0.95 }),
  linen: std(0xebe5dc, { roughness: 0.95 }),
  accent: std(0xc4734f, { roughness: 0.9 }),
  sage: std(0x8e9d86, { roughness: 0.9 }),
  blue: std(0x6b7f95, { roughness: 0.9 }),
  mustard: std(0xc9a045, { roughness: 0.9 }),
  black: std(0x242322, { roughness: 0.45 }),
  line: std(0x8f8a83),
  metal: std(0xb9bbbd, { metalness: 0.85, roughness: 0.3 }),
  stone: std(0xe6e3de, { roughness: 0.25 }),
  ceramic: std(0xfbfbfa, { roughness: 0.12 }),
  water: std(0xd7e6ea, { roughness: 0.05, metalness: 0.1 }),
  screen: std(0x0d0d0f, { roughness: 0.15, metalness: 0.2 }),
  mirror: std(0xdfe7ea, { roughness: 0.03, metalness: 1 }),
  leaf: std(0x5b7a4c, { roughness: 0.8, flatShading: true }),
  leaf2: std(0x6f8f5a, { roughness: 0.8, flatShading: true }),
  pot: std(0xd9cfc2, { roughness: 0.85 }),
  rugSand: std(0xd9ccb8, { roughness: 1 }),
  rugGrey: std(0xb9b3aa, { roughness: 1 }),
  rugBlue: std(0x93a0ad, { roughness: 1 }),
  shade: std(0xf3e6cf, { emissive: 0xffd9a0, emissiveIntensity: 0.4, roughness: 0.9 }),
};

function mk(geo, mat, x = 0, y = 0, z = 0, parent, shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = shadow; m.receiveShadow = true;
  if (parent) parent.add(m);
  return m;
}
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const rbox = (w, h, d, r = 0.04) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2) * 0.999);
const cyl = (rt, rb, h, n = 24) => new THREE.CylinderGeometry(rt, rb, h, n);
function put(obj, x, z, rot = 0, parent = furnG) { obj.position.x = x; obj.position.z = z; obj.rotation.y = rot; parent.add(obj); return obj; }
const putWall = (obj, x, z, rot) => put(obj, x, z, rot, wallItemsG);
// rotation: objects face local +z.  S = faces south(+v), N = north, E = east(+u), W = west
const S = 0, N = Math.PI, E = Math.PI / 2, W = -Math.PI / 2;

// ---------- floors ----------
function arcPts(cx, cz, r, a0, a1, n = 16) {
  const p = [];
  for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([cx + r * Math.cos(a), cz + r * Math.sin(a)]); }
  return p;
}
const shapeOf = pts => new THREE.Shape(pts.map(([u, v]) => new THREE.Vector2(u, -v)));
function floor(pts, mat, y = 0) {
  const g = new THREE.ShapeGeometry(shapeOf(pts)); g.rotateX(-Math.PI / 2);
  return mk(g, mat, 0, y, 0, scene, false);
}
const rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
const R = 2.2; // radius of the rounded glass corners
const outline = [[0, 5.3], ...arcPts(R, R, R, Math.PI, 1.5 * Math.PI), ...arcPts(9.5, R, R, -0.5 * Math.PI, 0),
  [11.7, 5.3], [12.7, 5.3], [12.7, 19.4], [6.05, 19.4], [6.05, 5.3]];
floor(outline, M.wood, 0);
for (const r of [rect(6.05, 0, 8.05, 3.85), rect(7.52, 6.6, 9.5, 9.5), rect(8.08, 15.8, 9.98, 19.4), rect(9.98, 15.8, 12.7, 19.4)])
  floor(r, M.tile, 0.004);

// terrace (B13) wraps the north and east sides
const ctrl = [[-1.4, 5.3], [-1.4, 3.2], [-1.25, 1.0], [-0.6, -0.5], [0.8, -1.3], [3, -1.75], [6.1, -1.95], [9.5, -1.75],
  [11.8, -1.2], [13.2, 0.2], [13.85, 2.5], [14.15, 6], [14.35, 10], [14.4, 14], [14.2, 17.4], [13.7, 19.0], [12.7, 19.4]];
const curve = new THREE.CatmullRomCurve3(ctrl.map(([u, v]) => new THREE.Vector3(u, 0, v)), false, 'centripetal');
const edge = curve.getSpacedPoints(140).map(p => [p.x, p.z]);
{
  const g = new THREE.ExtrudeGeometry(shapeOf([...edge, [6.05, 19.4], [6.05, 5.3]]), { depth: 0.3, bevelEnabled: false, curveSegments: 1 });
  g.rotateX(-Math.PI / 2);
  mk(g, [M.deck, M.slab], 0, -0.32, 0, scene, false);
  mk(new THREE.CircleGeometry(40, 64).rotateX(-Math.PI / 2), M.ground, CX, -0.6, CZ, scene, false);
}

// ---------- walls ----------
function seg(x1, z1, x2, z2, t, y0, y1, mat, group, ext = 0, shadow = true) {
  let dx = x2 - x1, dz = z2 - z1; const L = Math.hypot(dx, dz); if (L < 1e-3) return;
  dx /= L; dz /= L;
  const m = mk(box(L + 2 * ext, y1 - y0, t), mat, (x1 + x2) / 2, (y0 + y1) / 2, (z1 + z2) / 2, group, shadow);
  m.rotation.y = -Math.atan2(dz, dx);
  return m;
}
function run(x1, z1, x2, z2, t, kind) {
  if (kind === 'solid') { seg(x1, z1, x2, z2, t, 0, H, M.wall, wallsG, t / 2); return; }
  if (kind === 'door') { seg(x1, z1, x2, z2, t, 2.1, H, M.wall, headersG); return; }
  if (kind === 'window') {
    const L = Math.hypot(x2 - x1, z2 - z1);
    seg(x1, z1, x2, z2, t * 0.9, 0, 0.06, M.frame, wallsG);
    seg(x1, z1, x2, z2, 0.02, 0.06, 2.5, M.glass, wallsG, 0, false);
    seg(x1, z1, x2, z2, t * 0.9, 2.47, 2.53, M.frame, headersG);
    seg(x1, z1, x2, z2, t, 2.53, H, M.wall, headersG);
    const n = Math.max(1, Math.ceil(L / 1.3));
    for (let i = 0; i <= n; i++) {
      const f = i / n, x = x1 + (x2 - x1) * f, z = z1 + (z2 - z1) * f;
      const m = mk(box(0.05, 2.44, t * 0.6), M.frame, x, 1.28, z, wallsG);
      m.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
    }
  }
}
const vLine = (u, t, parts) => parts.forEach(([a, b, k]) => run(u, a, u, b, t, k)); // wall along v at u
const hLine = (v, t, parts) => parts.forEach(([a, b, k]) => run(a, v, b, v, t, k)); // wall along u at v
const arcWindow = (cx, cz, a0, a1) => { const p = arcPts(cx, cz, R, a0, a1, 6); for (let i = 0; i < p.length - 1; i++) run(...p[i], ...p[i + 1], T_EXT, 'window'); };

// exterior
vLine(0, T_EXT, [[2.2, 2.78, 'window'], [2.78, 5.3, 'solid']]);
arcWindow(R, R, Math.PI, 1.5 * Math.PI);
hLine(0, T_EXT, [[2.2, 2.85, 'window'], [2.85, 6.85, 'solid'], [6.85, 7.8, 'window'], [7.8, 8.8, 'solid'], [8.8, 9.5, 'window']]);
arcWindow(9.5, R, -0.5 * Math.PI, 0);
vLine(11.7, T_EXT, [[2.2, 2.77, 'window'], [2.77, 5.3, 'solid']]);
hLine(5.3, T_EXT, [[11.7, 12.7, 'solid']]);
vLine(12.7, T_EXT, [[5.3, 6.1, 'solid'], [6.1, 8.65, 'window'], [8.65, 10.1, 'solid'], [10.1, 10.9, 'window'],
  [10.9, 14.4, 'window'], [14.4, 15.1, 'window'], [15.1, 16.7, 'solid'], [16.7, 18.7, 'window'], [18.7, 19.4, 'solid']]);
hLine(19.4, T_EXT, [[6.05, 7.1, 'solid'], [7.1, 8.05, 'door'], [8.05, 12.7, 'solid']]);
vLine(6.05, T_EXT, [[5.3, 19.4, 'solid']]);
hLine(5.3, T_EXT, [[-1.4, 0, 'solid'], [0, 6.05, 'solid']]);

// interior
vLine(4.2, T_INT, [[0, 2.2, 'solid'], [2.2, 3.0, 'door'], [3.0, 3.25, 'solid']]);   // closet B10
hLine(3.25, T_INT, [[4.2, 6.05, 'solid']]);
vLine(6.05, T_INT, [[0, 1.0, 'solid'], [1.0, 1.8, 'door'], [1.8, 4.1, 'solid'], [4.1, 4.9, 'door'], [4.9, 5.3, 'solid']]);
vLine(8.05, T_INT, [[0, 3.85, 'solid']]);                                            // bath B9
hLine(3.85, T_INT, [[6.05, 8.05, 'solid']]);
vLine(7.52, T_INT, [[3.85, 4.15, 'solid'], [4.15, 4.95, 'door'], [4.95, 5.3, 'solid'],  // B8 door / B7 + B6 west
  [5.3, 5.5, 'solid'], [5.5, 6.35, 'door'], [6.35, 7.3, 'solid'], [7.3, 8.05, 'door'], [8.05, 9.5, 'solid']]);
hLine(5.3, T_INT, [[7.52, 11.7, 'solid']]);
hLine(6.6, T_INT, [[7.52, 9.5, 'solid']]);                                           // bath B6
vLine(9.5, T_INT, [[6.6, 9.5, 'solid']]);
hLine(9.5, T_INT, [[7.52, 12.7, 'solid']]);
hLine(15.8, T_INT, [[8.08, 9.98, 'solid']]);                                         // laundry B3 + WC B2
vLine(8.08, T_INT, [[15.8, 16.2, 'solid'], [16.2, 17.0, 'door'], [17.0, 17.6, 'solid'], [17.6, 18.4, 'door'], [18.4, 19.4, 'solid']]);
hLine(17.3, T_INT, [[8.08, 9.98, 'solid']]);
vLine(9.98, T_INT, [[15.8, 19.4, 'solid']]);

// terrace glass railing
for (let i = 0; i < edge.length - 1; i++) {
  seg(...edge[i], ...edge[i + 1], 0.02, -0.02, 1.0, M.glass, wallsG, 0, false);
  seg(...edge[i], ...edge[i + 1], 0.05, 1.0, 1.04, M.metal, wallsG, 0.01);
}

// ---------- furniture library (faces local +z) ----------
function bed(w = 1.6, l = 2.0, duvet = M.linen, throwMat = M.accent) {
  const g = new THREE.Group();
  mk(box(w, 0.28, l), M.oak, 0, 0.14, 0, g);
  mk(rbox(w - 0.04, 0.22, l - 0.06, 0.06), M.white, 0, 0.39, 0.01, g);
  mk(rbox(w + 0.02, 0.08, l * 0.7, 0.04), duvet, 0, 0.52, l * 0.15, g);
  const n = w > 1.2 ? 2 : 1, pw = n === 2 ? (w - 0.3) / 2 : w - 0.25;
  for (let i = 0; i < n; i++) mk(rbox(pw, 0.14, 0.42, 0.06), M.white, n === 1 ? 0 : (i ? 1 : -1) * (pw / 2 + 0.06), 0.56, -l / 2 + 0.3, g);
  mk(rbox(w + 0.12, 1.05, 0.1, 0.03), M.fabric, 0, 0.53, -l / 2 - 0.05, g);
  mk(box(w + 0.05, 0.025, 0.45), throwMat, 0, 0.57, l / 2 - 0.32, g);
  return g;
}
function lamp(g, x, y, z) {
  mk(cyl(0.06, 0.08, 0.22), M.ceramic, x, y + 0.11, z, g);
  mk(cyl(0.1, 0.15, 0.18, 24), M.shade, x, y + 0.3, z, g);
}
function nightstand() {
  const g = new THREE.Group();
  mk(rbox(0.45, 0.5, 0.4, 0.02), M.oak, 0, 0.25, 0, g);
  mk(box(0.4, 0.004, 0.003), M.oakDark, 0, 0.32, 0.201, g, false);
  lamp(g, 0.05, 0.5, -0.02);
  return g;
}
function wardrobe(w, h = 2.3, d = 0.6) {
  const g = new THREE.Group();
  mk(box(w, h, d), M.white, 0, h / 2, 0, g);
  const n = Math.max(2, Math.round(w / 0.5));
  for (let i = 1; i < n; i++) mk(box(0.006, h - 0.04, 0.004), M.line, -w / 2 + i * w / n, h / 2, d / 2 + 0.002, g, false);
  for (let i = 0; i < n; i++) mk(box(0.02, 0.35, 0.02), M.metal, -w / 2 + (i + (i % 2 ? 0.12 : 0.88)) * w / n, 1.05, d / 2 + 0.012, g);
  return g;
}
function dresser(w, d = 0.45, h = 0.8) {
  const g = new THREE.Group();
  mk(box(w, h - 0.1, d), M.oak, 0, h / 2 + 0.05, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(cyl(0.015, 0.015, 0.1, 8), M.black, sx * (w / 2 - 0.05), 0.05, sz * (d / 2 - 0.05), g);
  for (let r = 0; r < 3; r++) mk(box(w - 0.04, 0.004, 0.003), M.oakDark, 0, 0.1 + (r + 1) * (h - 0.1) / 3.02, d / 2 + 0.002, g, false);
  lamp(g, -w / 2 + 0.2, h, 0);
  mk(rbox(0.3, 0.04, 0.22, 0.01), M.sage, w / 2 - 0.3, h + 0.02, 0, g);
  return g;
}
function ottoman(mat = M.blue) { const g = new THREE.Group(); mk(rbox(0.55, 0.42, 0.55, 0.1), mat, 0, 0.21, 0, g); return g; }
function sofa(len = 2.6, d = 0.95, mat = M.fabric) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(cyl(0.02, 0.02, 0.08, 8), M.black, sx * (len / 2 - 0.08), 0.04, sz * (d / 2 - 0.08), g);
  mk(rbox(len, 0.34, d, 0.05), mat, 0, 0.25, 0, g);
  mk(rbox(len, 0.44, 0.2, 0.06), mat, 0, 0.6, -d / 2 + 0.1, g);
  for (const s of [-1, 1]) mk(rbox(0.18, 0.56, d, 0.06), mat, s * (len / 2 - 0.09), 0.36, 0, g);
  const n = 3, cw = (len - 0.36) / n;
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + 0.18 + cw * (i + 0.5);
    mk(rbox(cw - 0.02, 0.14, d - 0.26, 0.05), mat, x, 0.49, 0.08, g);
    const b = mk(rbox(cw - 0.03, 0.42, 0.16, 0.06), mat, x, 0.73, -d / 2 + 0.26, g); b.rotation.x = -0.12;
  }
  const p1 = mk(rbox(0.42, 0.38, 0.12, 0.05), M.accent, -len / 2 + 0.42, 0.75, -d / 2 + 0.4, g); p1.rotation.set(-0.2, 0.25, 0);
  const p2 = mk(rbox(0.42, 0.38, 0.12, 0.05), M.mustard, len / 2 - 0.42, 0.75, -d / 2 + 0.4, g); p2.rotation.set(-0.2, -0.25, 0);
  mk(box(0.5, 0.03, 0.9), M.linen, len / 2 - 0.55, 0.57, 0.05, g);
  return g;
}
function armchair(mat = M.sage) {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(cyl(0.02, 0.015, 0.12, 8), M.oakDark, sx * 0.33, 0.06, sz * 0.32, g);
  mk(rbox(0.8, 0.28, 0.78, 0.05), mat, 0, 0.26, 0, g);
  const b = mk(rbox(0.8, 0.5, 0.16, 0.06), mat, 0, 0.62, -0.31, g); b.rotation.x = -0.15;
  for (const s of [-1, 1]) mk(rbox(0.13, 0.26, 0.74, 0.05), mat, s * 0.335, 0.52, 0, g);
  mk(rbox(0.54, 0.12, 0.6, 0.05), mat, 0, 0.45, 0.06, g);
  return g;
}
function coffeeTable(w = 1.2, d = 0.65) {
  const g = new THREE.Group();
  mk(rbox(w, 0.05, d, 0.02), M.oak, 0, 0.4, 0, g);
  mk(rbox(w - 0.1, 0.03, d - 0.1, 0.01), M.oak, 0, 0.12, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(cyl(0.02, 0.02, 0.4, 8), M.black, sx * (w / 2 - 0.06), 0.2, sz * (d / 2 - 0.06), g);
  mk(cyl(0.07, 0.05, 0.12), M.ceramic, -0.25, 0.485, 0, g);
  mk(rbox(0.3, 0.05, 0.22, 0.01), M.blue, 0.25, 0.45, 0.05, g);
  return g;
}
function sideTable(withLamp = false) {
  const g = new THREE.Group();
  mk(cyl(0.22, 0.22, 0.03, 32), M.oak, 0, 0.55, 0, g);
  mk(cyl(0.03, 0.03, 0.55, 8), M.black, 0, 0.275, 0, g);
  mk(cyl(0.15, 0.15, 0.02, 24), M.black, 0, 0.01, 0, g);
  if (withLamp) lamp(g, 0, 0.565, 0);
  return g;
}
function rug(w, d, mat) { const g = new THREE.Group(); mk(box(w, 0.012, d), mat, 0, 0.006, 0, g, false); return g; }
function tvUnit(w = 2.2) {
  const g = new THREE.Group();
  mk(box(w, 0.42, 0.42), M.oak, 0, 0.29, 0, g);
  for (let i = 1; i < 3; i++) mk(box(0.006, 0.38, 0.004), M.oakDark, -w / 2 + i * w / 3, 0.29, 0.212, g, false);
  for (const s of [-1, 1]) mk(box(0.04, 0.08, 0.38), M.black, s * (w / 2 - 0.1), 0.04, 0, g);
  mk(box(0.3, 0.02, 0.2), M.black, 0, 0.51, -0.05, g);
  mk(box(0.05, 0.12, 0.04), M.black, 0, 0.57, -0.08, g);
  mk(box(1.45, 0.84, 0.045), M.screen, 0, 1.05, -0.06, g);
  mk(cyl(0.09, 0.07, 0.25), M.ceramic, w / 2 - 0.25, 0.625, 0, g);
  return g;
}
function bookshelf(w = 2.4, h = 2.0, d = 0.35) {
  const g = new THREE.Group(), cols = [M.accent, M.blue, M.mustard, M.sage, M.white, M.fabricDark, M.linen];
  for (const s of [-1, 1]) mk(box(0.03, h, d), M.oak, s * (w / 2 - 0.015), h / 2, 0, g);
  const shelves = 5;
  for (let i = 0; i <= shelves; i++) mk(box(w, 0.03, d), M.oak, 0, 0.05 + i * (h - 0.08) / shelves, 0, g);
  for (let i = 0; i < shelves; i++) {
    let x = -w / 2 + 0.05; const y0 = 0.065 + i * (h - 0.08) / shelves;
    while (x < w / 2 - 0.15) {
      if (rand() < 0.15) { x += 0.15 + rand() * 0.2; continue; }
      const bw = 0.03 + rand() * 0.04, bh = 0.2 + rand() * 0.1;
      mk(box(bw, bh, d * 0.75), cols[Math.floor(rand() * cols.length)], x + bw / 2, y0 + bh / 2, 0.01, g);
      x += bw + 0.004;
    }
  }
  return g;
}
function diningChair() {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(cyl(0.016, 0.014, 0.45, 8), M.oakDark, sx * 0.19, 0.225, sz * 0.19, g);
  mk(rbox(0.46, 0.05, 0.46, 0.02), M.linen, 0, 0.47, 0, g);
  for (const s of [-1, 1]) mk(cyl(0.014, 0.014, 0.4, 8), M.oakDark, s * 0.19, 0.69, -0.2, g);
  const b = mk(rbox(0.44, 0.16, 0.03, 0.012), M.oak, 0, 0.82, -0.21, g); b.rotation.x = -0.1;
  return g;
}
function diningTable(w = 2.0, d = 0.9) {
  const g = new THREE.Group();
  mk(rbox(w, 0.045, d, 0.015), M.oak, 0, 0.74, 0, g);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(box(0.06, 0.72, 0.06), M.oakDark, sx * (w / 2 - 0.12), 0.36, sz * (d / 2 - 0.1), g);
  mk(cyl(0.1, 0.07, 0.22), M.ceramic, 0, 0.87, 0, g);
  for (const s of [-1, 1]) mk(cyl(0.02, 0.02, 0.3, 8), M.leaf2, s * 0.03, 1.05, 0, g);
  return g;
}
function pendant(drop = 1.05) {
  const g = new THREE.Group();
  mk(cyl(0.004, 0.004, drop, 6), M.black, 0, H - drop / 2, 0, g, false);
  mk(new THREE.SphereGeometry(0.2, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), M.black, 0, H - drop, 0, g);
  mk(new THREE.SphereGeometry(0.06, 12, 8), M.shade, 0, H - drop - 0.03, 0, g, false);
  return g;
}
function desk(w = 1.3, d = 0.6) {
  const g = new THREE.Group();
  mk(rbox(w, 0.035, d, 0.01), M.oak, 0, 0.74, 0, g);
  for (const s of [-1, 1]) mk(box(0.04, 0.72, d - 0.06), M.black, s * (w / 2 - 0.05), 0.36, 0, g);
  mk(box(0.55, 0.32, 0.02), M.screen, 0.1, 1.03, -0.18, g);
  mk(box(0.06, 0.1, 0.06), M.black, 0.1, 0.81, -0.18, g);
  mk(box(0.4, 0.015, 0.13), M.white, 0.1, 0.765, 0.05, g);
  lamp(g, -w / 2 + 0.15, 0.757, -0.15);
  return g;
}
function deskChair() {
  const g = new THREE.Group();
  mk(cyl(0.28, 0.28, 0.02, 5), M.black, 0, 0.06, 0, g);
  mk(cyl(0.025, 0.025, 0.36, 8), M.metal, 0, 0.26, 0, g);
  mk(rbox(0.48, 0.08, 0.46, 0.03), M.fabricDark, 0, 0.48, 0, g);
  const b = mk(rbox(0.44, 0.5, 0.06, 0.03), M.fabricDark, 0, 0.82, -0.22, g); b.rotation.x = -0.1;
  return g;
}
function plant(h = 1.2, seed = 1) {
  const g = new THREE.Group(), r = rng(seed);
  mk(cyl(0.2, 0.16, 0.36), M.pot, 0, 0.18, 0, g);
  mk(cyl(0.012, 0.015, h * 0.6, 6), M.oakDark, 0, 0.36 + h * 0.3, 0, g);
  for (let i = 0; i < 9; i++) {
    const s = 0.14 + r() * 0.12;
    const m = mk(new THREE.IcosahedronGeometry(s, 0), r() > 0.5 ? M.leaf : M.leaf2,
      (r() - 0.5) * 0.42, 0.36 + h * (0.45 + r() * 0.5), (r() - 0.5) * 0.42, g);
    m.rotation.set(r() * 3, r() * 3, 0);
  }
  return g;
}
function floorLamp() {
  const g = new THREE.Group();
  mk(cyl(0.16, 0.16, 0.02), M.black, 0, 0.01, 0, g);
  mk(cyl(0.012, 0.012, 1.45, 8), M.black, 0, 0.73, 0, g);
  mk(cyl(0.16, 0.22, 0.28), M.shade, 0, 1.55, 0, g);
  return g;
}
function art(w, h, mat) {
  const g = new THREE.Group();
  mk(box(w, h, 0.03), M.black, 0, 1.6, 0.015, g, false);
  mk(box(w - 0.06, h - 0.06, 0.005), M.linen, 0, 1.6, 0.032, g, false);
  mk(new THREE.CircleGeometry(Math.min(w, h) * 0.28, 32), mat, -w * 0.1, 1.6 + h * 0.05, 0.036, g, false);
  mk(box(w * 0.5, h * 0.12, 0.002), M.fabricDark, w * 0.12, 1.6 - h * 0.22, 0.036, g, false);
  return g;
}
function mirror(w, h, y = 1.5) { const g = new THREE.Group(); mk(box(w, h, 0.02), M.mirror, 0, y, 0.01, g, false); return g; }
// kitchen
function baseRun(len, d = 0.6, opts = {}) {
  const g = new THREE.Group();
  mk(box(len, 0.1, d - 0.06), M.black, 0, 0.05, -0.03, g);
  mk(box(len, 0.76, d), M.white, 0, 0.48, 0, g);
  mk(box(len + 0.01, 0.04, d + 0.03), M.stone, 0, 0.88, 0.015, g);
  const n = Math.max(1, Math.round(len / 0.6));
  for (let i = 1; i < n; i++) mk(box(0.006, 0.74, 0.004), M.line, -len / 2 + i * len / n, 0.48, d / 2 + 0.002, g, false);
  for (let i = 0; i < n; i++) mk(box(0.3, 0.015, 0.02), M.metal, -len / 2 + (i + 0.5) * len / n, 0.8, d / 2 + 0.012, g);
  if (opts.sink !== undefined) {
    mk(box(0.55, 0.02, 0.42), M.metal, opts.sink, 0.895, 0.02, g);
    mk(cyl(0.015, 0.015, 0.32, 8), M.metal, opts.sink, 1.06, -0.2, g);
    mk(box(0.03, 0.03, 0.2), M.metal, opts.sink, 1.21, -0.11, g);
  }
  if (opts.hob !== undefined) {
    mk(box(0.6, 0.012, 0.52), M.screen, opts.hob, 0.906, 0.02, g);
    for (const [a, b] of [[-0.15, -0.12], [0.15, -0.12], [-0.15, 0.14], [0.15, 0.14]])
      mk(new THREE.RingGeometry(0.06, 0.075, 24).rotateX(-Math.PI / 2), M.line, opts.hob + a, 0.913, 0.02 + b, g, false);
  }
  return g;
}
function upperRun(len, d = 0.35) {
  const g = new THREE.Group();
  mk(box(len, 0.7, d), M.white, 0, 1.85, 0, g);
  const n = Math.max(1, Math.round(len / 0.6));
  for (let i = 1; i < n; i++) mk(box(0.006, 0.68, 0.004), M.line, -len / 2 + i * len / n, 1.85, d / 2 + 0.002, g, false);
  return g;
}
function fridge() {
  const g = new THREE.Group();
  mk(rbox(0.75, 2.0, 0.7, 0.02), M.metal, 0, 1.0, 0, g);
  mk(box(0.745, 0.006, 0.004), M.black, 0, 1.25, 0.352, g, false);
  for (const y of [0.75, 1.65]) mk(box(0.02, 0.35, 0.03), M.black, -0.3, y, 0.365, g);
  return g;
}
function barStool() {
  const g = new THREE.Group();
  mk(cyl(0.18, 0.18, 0.05, 24), M.oak, 0, 0.75, 0, g);
  mk(cyl(0.02, 0.02, 0.73, 8), M.black, 0, 0.37, 0, g);
  mk(new THREE.TorusGeometry(0.15, 0.01, 6, 24).rotateX(Math.PI / 2), M.black, 0, 0.3, 0, g);
  mk(cyl(0.17, 0.17, 0.02, 24), M.black, 0, 0.01, 0, g);
  return g;
}
function barCounter(len, d = 0.4) {
  const g = new THREE.Group();
  mk(rbox(len, 0.04, d, 0.01), M.oak, 0, 1.02, 0, g);
  for (const s of [-1, 1]) mk(box(0.04, 1.0, d - 0.06), M.black, s * (len / 2 - 0.05), 0.5, 0, g);
  return g;
}
// bathroom
function toilet() {
  const g = new THREE.Group();
  const b = mk(cyl(0.16, 0.13, 0.4), M.ceramic, 0, 0.2, 0.05, g); b.scale.z = 1.4;
  const s = mk(cyl(0.18, 0.18, 0.03), M.ceramic, 0, 0.415, 0.07, g); s.scale.z = 1.3;
  mk(rbox(0.38, 0.36, 0.17, 0.03), M.ceramic, 0, 0.6, -0.22, g);
  return g;
}
function vanity(w = 0.8) {
  const g = new THREE.Group();
  mk(box(w, 0.42, 0.46), M.oak, 0, 0.6, 0, g);
  mk(box(w, 0.04, 0.48), M.stone, 0, 0.83, 0.01, g);
  mk(rbox(0.46, 0.12, 0.36, 0.05), M.ceramic, 0, 0.91, 0.02, g);
  mk(cyl(0.012, 0.012, 0.22, 8), M.metal, 0, 0.96, -0.19, g);
  mk(box(0.025, 0.025, 0.14), M.metal, 0, 1.07, -0.13, g);
  return g;
}
function bathtub(l = 1.7, w = 0.75) {
  const g = new THREE.Group();
  mk(rbox(l, 0.56, w, 0.06), M.ceramic, 0, 0.28, 0, g);
  mk(box(l - 0.16, 0.02, w - 0.16), M.water, 0, 0.565, 0, g, false);
  mk(cyl(0.015, 0.015, 0.25, 8), M.metal, l / 2 - 0.12, 0.7, 0, g);
  return g;
}
function washer() {
  const g = new THREE.Group();
  mk(rbox(0.6, 0.85, 0.58, 0.03), M.white, 0, 0.425, 0, g);
  mk(cyl(0.2, 0.2, 0.02, 32).rotateX(Math.PI / 2), M.metal, 0, 0.42, 0.29, g);
  mk(cyl(0.16, 0.16, 0.022, 32).rotateX(Math.PI / 2), M.screen, 0, 0.42, 0.292, g);
  mk(box(0.5, 0.08, 0.005), M.line, 0, 0.77, 0.29, g, false);
  return g;
}
// terrace
function lounger() {
  const g = new THREE.Group();
  mk(box(0.68, 0.22, 1.8), M.oakDark, 0, 0.13, 0, g);
  mk(rbox(0.6, 0.08, 1.2, 0.03), M.linen, 0, 0.28, 0.27, g);
  const b = mk(rbox(0.6, 0.08, 0.62, 0.03), M.linen, 0, 0.45, -0.58, g); b.rotation.x = 0.6;
  return g;
}
function bistroChair() {
  const g = new THREE.Group();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) mk(cyl(0.012, 0.012, 0.45, 6), M.black, sx * 0.18, 0.225, sz * 0.18, g);
  mk(cyl(0.21, 0.21, 0.03, 24), M.black, 0, 0.46, 0, g);
  mk(box(0.4, 0.3, 0.02), M.black, 0, 0.72, -0.19, g);
  return g;
}
function roundTable(r = 0.32, h = 0.72, mat = M.black) {
  const g = new THREE.Group();
  mk(cyl(r, r, 0.03, 32), mat, 0, h, 0, g);
  mk(cyl(0.025, 0.025, h, 8), M.black, 0, h / 2, 0, g);
  mk(cyl(0.2, 0.2, 0.02, 24), M.black, 0, 0.01, 0, g);
  return g;
}

// ---------- furnish ----------
// B11 master bedroom
put(rug(2.8, 2.2, M.rugSand), 2.1, 3.65);
put(bed(1.8, 2.1, M.linen, M.sage), 2.1, 5.175 - 0.1 - 1.05, N);
put(nightstand(), 0.82, 4.97, N); put(nightstand(), 3.38, 4.97, N);
putWall(art(1.2, 0.6, M.accent), 2.1, 5.17, N);
put(armchair(M.linen), 1.2, 1.05, 0.73); put(armchair(M.linen), 2.95, 0.72, -0.22);
put(roundTable(0.25, 0.5, M.oak), 1.95, 0.75);
put(plant(1.3, 4), 0.5, 2.75);
put(dresser(1.4), 5.1, 3.25 + 0.06 + 0.23, S);
// B10 walk-in closet
put(wardrobe(1.6), 5.13, 0.125 + 0.3, S);
put(wardrobe(1.4), 4.26 + 0.3, 1.47, E);
put(ottoman(), 5.35, 2.15);
// B9 bathroom
put(vanity(0.9), 7.99 - 0.24, 0.62, W); putWall(mirror(0.8, 0.75), 7.98, 0.62, W);
put(toilet(), 7.99 - 0.31, 1.55, W);
put(bathtub(1.7, 0.75), 7.05, 3.79 - 0.38, S);
// B8 bedroom 2
put(rug(2.4, 1.8, M.rugBlue), 10.25, 3.95);
put(bed(1.6, 2.0, M.linen, M.blue), 11.575 - 0.1 - 1.0, 3.95, W);
put(nightstand(), 11.37, 2.9, W); put(nightstand(), 11.37, 5.0, W);
put(wardrobe(2.0), 8.11 + 0.3, 2.5, E);
put(desk(1.3, 0.6), 9.0, 0.45, S); put(deskChair(), 9.0, 1.05, N);
put(plant(1.0, 9), 9.0, 4.85);
// hallway art
putWall(art(0.9, 0.6, M.mustard), 6.175, 7.6, E);
// B7 bedroom 3
put(rug(2.3, 1.7, M.rugGrey), 11.0, 7.9);
put(bed(1.6, 2.0, M.white, M.mustard), 11.0, 9.44 - 0.1 - 1.0, N);
put(nightstand(), 9.95, 9.24, N); put(nightstand(), 12.05, 9.24, N);
put(wardrobe(2.2), 10.95, 5.36 + 0.3, S);
put(plant(1.4, 12), 12.2, 6.45);
putWall(art(1.1, 0.55, M.blue), 11.0, 9.43, N);
// B6 bathroom
put(bathtub(1.7, 0.75), 8.5, 9.44 - 0.38, S);
put(toilet(), 9.44 - 0.31, 7.2, W);
put(vanity(0.8), 9.44 - 0.24, 8.1, W); putWall(mirror(0.7, 0.75), 9.43, 8.1, W);
// B4 living
put(rug(3.6, 2.7, M.rugGrey), 9.75, 11.25);
put(tvUnit(2.2), 9.75, 9.56 + 0.21, S);
put(sofa(2.9, 0.95), 9.75, 12.55, N);
put(coffeeTable(), 9.75, 11.1);
put(armchair(M.sage), 8.05, 11.15, E);
put(armchair(M.accent), 11.6, 11.1, W);
put(sideTable(true), 7.95, 12.6); put(sideTable(), 11.55, 12.6);
put(floorLamp(), 12.15, 12.2);
put(bookshelf(2.4), 6.11 + 0.18, 12.3, E);
put(plant(1.6, 21), 12.25, 13.7); put(plant(1.2, 22), 6.5, 15.35);
// dining
put(rug(3.0, 2.2, M.rugSand), 9.6, 14.5);
put(diningTable(2.0, 0.9), 9.6, 14.5);
for (const u of [8.95, 9.6, 10.25]) { put(diningChair(), u, 13.8, S); put(diningChair(), u, 15.2, N); }
put(diningChair(), 8.33, 14.5, E); put(diningChair(), 10.87, 14.5, W);
putWall(pendant(), 9.1, 14.5, 0); putWall(pendant(), 10.1, 14.5, 0);
// B5 kitchen
put(fridge(), 10.04 + 0.36, 16.25, E);
put(baseRun(2.02, 0.6, { sink: -0.15 }), 10.04 + 0.3, 17.66, E);
put(baseRun(2.535, 0.6, { hob: -0.2 }), 11.31, 19.275 - 0.3, N);
putWall(upperRun(2.535), 11.31, 19.275 - 0.175, N);
putWall(upperRun(2.02), 10.04 + 0.175, 17.66, E);
put(barCounter(1.8, 0.4), 12.575 - 0.22, 17.2, W);
for (const v of [16.6, 17.2, 17.8]) put(barStool(), 11.93, v);
// B3 laundry
put(washer(), 9.92 - 0.3, 16.15, W); put(washer(), 9.92 - 0.3, 16.82, W);
// B2 WC
put(vanity(0.6), 9.92 - 0.24, 17.75, W); putWall(mirror(0.5, 0.7), 9.91, 17.75, W);
put(toilet(), 9.92 - 0.31, 18.55, W);
// B1 entrance
put(dresser(1.6, 0.35, 1.0), 6.11 + 0.18, 18.3, E);
putWall(mirror(0.6, 1.6, 1.1), 6.12, 16.7, E);
put(plant(0.9, 31), 6.45, 16.0);
put(rug(1.0, 0.6, M.fabricDark), 7.57, 18.95);
// B13 terrace
put(roundTable(0.32), 6.4, -1.0);
put(bistroChair(), 5.85, -1.0, E); put(bistroChair(), 6.95, -1.0, W);
put(lounger(), 13.55, 11.35, S); put(lounger(), 13.55, 13.6, S);
put(sideTable(), 13.55, 12.48);
put(plant(1.2, 41), 13.6, 7.0); put(plant(1.0, 42), 13.8, 17.6); put(plant(1.3, 43), -0.75, 3.9); put(plant(1.1, 44), 11.6, -0.9);

// ---------- merge static meshes (thousands of draw calls -> a few dozen) ----------
function mergeGroup(group) {
  group.updateMatrixWorld(true);
  const buckets = new Map();
  group.traverse(o => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    const key = o.material.uuid + (o.castShadow ? 's' : 'n');
    let b = buckets.get(key);
    if (!b) buckets.set(key, b = { mat: o.material, cast: o.castShadow, geos: [] });
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    for (const name of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(name)) g.deleteAttribute(name);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.clearGroups();
    b.geos.push(g);
  });
  group.clear();
  for (const b of buckets.values()) {
    const m = new THREE.Mesh(mergeGeometries(b.geos, false), b.mat);
    m.castShadow = b.cast; m.receiveShadow = true;
    group.add(m);
  }
}
[wallsG, headersG, wallItemsG, furnG].forEach(mergeGroup);

// ---------- labels ----------
const labels = [
  ['B11', 'Мастер унтлагын өрөө', 3.0, 2.2], ['B10', 'Хувцасны өрөө', 5.1, 1.7], ['B9', 'Угаалгын өрөө', 7.0, 2.0],
  ['B8', 'Унтлагын өрөө 2', 10.0, 2.4], ['B12', 'Коридор', 6.8, 7.6], ['B7', 'Унтлагын өрөө 3', 10.9, 6.9],
  ['B6', 'Угаалгын өрөө', 8.5, 7.9], ['B4', 'Зочны өрөө', 9.75, 10.3], ['', 'Хоолны хэсэг', 7.2, 14.4],
  ['B5', 'Гал тогоо', 11.3, 16.2], ['B3', 'Угаалгын машин', 8.95, 16.6], ['B2', 'Ариун цэврийн өрөө', 8.75, 18.3],
  ['B1', 'Үүд', 7.05, 17.3], ['B13', 'Тагт', 3.5, -1.15],
];
for (const [code, name, u, v] of labels) {
  const el = document.createElement('div');
  el.className = 'label';
  el.innerHTML = name;
  const o = new CSS2DObject(el); o.position.set(u, 1.5, v); labelsG.add(o);
}

// ---------- UI / views ----------
let cutaway = true, showLabels = innerWidth > 640, mode = 'orbit';
let dirty = true;
const invalidate = () => { dirty = true; };
orbit.addEventListener('change', invalidate);
function applyWalls() {
  wallsG.scale.y = cutaway ? CUT : 1;
  headersG.visible = !cutaway;
  wallItemsG.visible = !cutaway;
  document.getElementById('walls').classList.toggle('on', !cutaway);
  renderer.shadowMap.needsUpdate = true;
  invalidate();
}
function applyLabels() {
  labelRenderer.domElement.style.display = showLabels && cutaway && mode !== 'walk' ? '' : 'none';
  document.getElementById('labels').classList.toggle('on', showLabels);
  invalidate();
}

const walk = new PointerLockControls(camera, renderer.domElement);
const hint = document.getElementById('hint');
walk.addEventListener('change', invalidate);
walk.addEventListener('lock', () => { hint.style.display = 'none'; });
walk.addEventListener('unlock', () => { if (mode === 'walk') hint.style.display = 'block'; });
renderer.domElement.addEventListener('click', () => { if (mode === 'walk' && !walk.isLocked) walk.lock(); });

function setView(v) {
  mode = v;
  document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('on', b.dataset.view === v));
  if (v === 'walk') {
    orbit.enabled = false;
    cutaway = false;
    camera.position.set(7.57, 1.6, 18.7);
    camera.lookAt(7.57, 1.5, 10);
    hint.style.display = 'block';
  } else {
    if (walk.isLocked) walk.unlock();
    hint.style.display = 'none';
    orbit.enabled = true;
    cutaway = true;
    orbit.target.set(CX, 0, CZ);
    if (v === 'top') camera.position.set(CX, 35, CZ + 0.01);
    else camera.position.set(CX + 14, 21, CZ + 21);
    const far = Math.max(1, 0.86 / camera.aspect);  // step back on narrow screens
    camera.position.sub(orbit.target).multiplyScalar(far).add(orbit.target);
    orbit.update();
  }
  applyWalls(); applyLabels();
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => setView(b.dataset.view)));
document.getElementById('walls').addEventListener('click', () => { cutaway = !cutaway; applyWalls(); applyLabels(); });
document.getElementById('labels').addEventListener('click', () => { showLabels = !showLabels; applyLabels(); });
const keys = {};
addEventListener('keydown', e => { keys[e.code] = true; });
addEventListener('keyup', e => { keys[e.code] = false; });

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight); labelRenderer.setSize(innerWidth, innerHeight);
  invalidate();
});

const params = new URLSearchParams(location.search);
setView(params.get('view') || 'orbit');
if (params.get('walls') === 'full') { cutaway = false; applyWalls(); applyLabels(); }
if (params.get('cam')) { const [x, y, z, tx, ty, tz] = params.get('cam').split(',').map(Number); camera.position.set(x, y, z); orbit.target.set(tx, ty, tz); camera.lookAt(tx, ty, tz); }
renderer.shadowMap.needsUpdate = true;
window.__stats = () => renderer.info.render;

const clock = new THREE.Clock();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.1);
  if (mode === 'walk') {
    const sp = (keys.ShiftLeft || keys.ShiftRight ? 3.2 : 1.5) * dt;
    if (keys.KeyW || keys.ArrowUp) walk.moveForward(sp);
    if (keys.KeyS || keys.ArrowDown) walk.moveForward(-sp);
    if (keys.KeyA || keys.ArrowLeft) walk.moveRight(-sp);
    if (keys.KeyD || keys.ArrowRight) walk.moveRight(sp);
    camera.position.y = 1.6;
    if (keys.KeyW || keys.KeyS || keys.KeyA || keys.KeyD || keys.ArrowUp || keys.ArrowDown || keys.ArrowLeft || keys.ArrowRight) dirty = true;
  } else orbit.update();
  if (!dirty) return;          // nothing moved: don't redraw
  dirty = false;
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
});
if (params.get('stats')) setTimeout(() => { document.title = 'STATS ' + JSON.stringify(renderer.info.render); }, 3000);

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import gsap from 'gsap';

export const BRICK_H = 1.2;

export const C = {
  red: '#D7261E',
  yellow: '#FFC627',
  blue: '#1F5FBF',
  green: '#1E8E3E',
  white: '#F4F4F0',
  black: '#1E1E1E',
  orange: '#F57C20',
  dgray: '#5B6770',
  lgray: '#A9AEB2',
  tan: '#E4CD9E',
  brown: '#6B3F23',
  pink: '#F49AC1',
  lime: '#A5CA18',
  azure: '#4FB3E8',
  glass: 'glass',
};

/* ---------- voxel authoring helper ---------- */
export class Voxels {
  constructor() {
    this.map = new Map();
  }
  key(x, y, z) {
    return `${x},${y},${z}`;
  }
  set(x, y, z, c) {
    if (c == null) this.map.delete(this.key(x, y, z));
    else this.map.set(this.key(x, y, z), c);
    return this;
  }
  get(x, y, z) {
    return this.map.get(this.key(x, y, z));
  }
  box(x0, y0, z0, x1, y1, z1, c) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.set(x, y, z, c);
    return this;
  }
  /** hollow walls only (no top/bottom) */
  walls(x0, y0, z0, x1, y1, z1, c) {
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++)
        for (let z = z0; z <= z1; z++)
          if (x === x0 || x === x1 || z === z0 || z === z1) this.set(x, y, z, c);
    return this;
  }
  disc(cx, cz, y, r, c) {
    const R = Math.ceil(r);
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) if (x * x + z * z <= r * r) this.set(cx + x, y, cz + z, c);
    return this;
  }
  ring(cx, cz, y, r, c, inner = r - 1.2) {
    const R = Math.ceil(r);
    for (let x = -R; x <= R; x++)
      for (let z = -R; z <= R; z++) {
        const d = x * x + z * z;
        if (d <= r * r && d > inner * inner) this.set(cx + x, y, cz + z, c);
      }
    return this;
  }
  sphere(cx, cy, cz, r, fn) {
    const R = Math.ceil(r);
    for (let x = -R; x <= R; x++)
      for (let y = -R; y <= R; y++)
        for (let z = -R; z <= R; z++) {
          const d = Math.sqrt(x * x + y * y + z * z);
          if (d <= r) {
            const c = typeof fn === 'function' ? fn(x, y, z, d) : fn;
            if (c) this.set(cx + x, cy + y, cz + z, c);
          }
        }
    return this;
  }
}

/* ---------- voxels -> bricks (greedy packing) ---------- */
const SIZES_A = [[2, 4], [4, 2], [2, 3], [3, 2], [2, 2], [1, 4], [4, 1], [1, 3], [3, 1], [1, 2], [2, 1], [1, 1]];
const SIZES_B = SIZES_A.map(([w, d]) => [d, w]);

export function voxelsToBricks(vox) {
  const cells = [...vox.map.entries()].map(([k, c]) => {
    const [x, y, z] = k.split(',').map(Number);
    return { x, y, z, c };
  });
  cells.sort((a, b) => a.y - b.y || a.z - b.z || a.x - b.x);
  const used = new Set();
  const bricks = [];
  for (const cell of cells) {
    const k0 = vox.key(cell.x, cell.y, cell.z);
    if (used.has(k0)) continue;
    const sizes = cell.y % 2 ? SIZES_B : SIZES_A;
    for (const [w, d] of sizes) {
      let ok = true;
      for (let i = 0; i < w && ok; i++)
        for (let j = 0; j < d && ok; j++) {
          const k = vox.key(cell.x + i, cell.y, cell.z + j);
          if (used.has(k) || vox.map.get(k) !== cell.c) ok = false;
        }
      if (!ok) continue;
      for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) used.add(vox.key(cell.x + i, cell.y, cell.z + j));
      bricks.push({ x: cell.x, y: cell.y, z: cell.z, w, d, c: cell.c });
      break;
    }
  }
  return bricks;
}

/* ---------- geometry & materials (cached) ---------- */
const geoCache = new Map();
export function brickGeometry(w, d) {
  const key = `${w}x${d}`;
  if (geoCache.has(key)) return geoCache.get(key);
  const body = new RoundedBoxGeometry(w - 0.04, BRICK_H - 0.02, d - 0.04, 2, 0.07);
  const parts = [body];
  for (let i = 0; i < w; i++)
    for (let j = 0; j < d; j++) {
      const stud = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 20);
      stud.translate(i + 0.5 - w / 2, BRICK_H / 2 + 0.09, j + 0.5 - d / 2);
      parts.push(stud);
    }
  const geo = mergeGeometries(parts.map((g) => (g.index ? g.toNonIndexed() : g)), false);
  parts.forEach((p) => p.dispose());
  geo.computeBoundingSphere();
  geoCache.set(key, geo);
  return geo;
}

const matCache = new Map();
export function brickMaterial(c) {
  if (matCache.has(c)) return matCache.get(c);
  let m;
  if (c === 'glass') {
    m = new THREE.MeshPhysicalMaterial({
      color: '#bfe6ff',
      roughness: 0.05,
      transmission: 0,
      transparent: true,
      opacity: 0.55,
      clearcoat: 1,
    });
  } else {
    m = new THREE.MeshPhysicalMaterial({
      color: c,
      roughness: 0.38,
      metalness: 0,
      clearcoat: 0.55,
      clearcoatRoughness: 0.18,
    });
  }
  matCache.set(c, m);
  return m;
}

/* ---------- model ---------- */
export class BrickModel extends THREE.Group {
  constructor(def) {
    super();
    this.def = def;
    const vox = new Voxels();
    def.build(vox);
    const bricks = voxelsToBricks(vox);

    // bounds (in stud units)
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const b of bricks) {
      minX = Math.min(minX, b.x); maxX = Math.max(maxX, b.x + b.w);
      minZ = Math.min(minZ, b.z); maxZ = Math.max(maxZ, b.z + b.d);
      minY = Math.min(minY, b.y); maxY = Math.max(maxY, b.y + 1);
    }
    const cx = (minX + maxX) / 2, cz = (minZ + maxZ) / 2;
    this.size = new THREE.Vector3(maxX - minX, (maxY - minY) * BRICK_H, maxZ - minZ);
    this.radius = this.size.length() / 2;
    const center = new THREE.Vector3(0, this.size.y / 2, 0);

    this.pieces = [];
    bricks.forEach((b, i) => {
      const mesh = new THREE.Mesh(brickGeometry(b.w, b.d), brickMaterial(b.c));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      const home = new THREE.Vector3(b.x + b.w / 2 - cx, (b.y - minY) * BRICK_H + BRICK_H / 2, b.z + b.d / 2 - cz);
      mesh.position.copy(home);
      const dir = home.clone().sub(center);
      dir.y *= 1.4;
      dir.normalize().multiplyScalar(0.6 + Math.random() * 0.8);
      this.add(mesh);
      this.pieces.push({ mesh, home, dir, layer: b.y - minY, seed: Math.random(), idx: i });
    });
    // order = build order (bottom to top, then a bit of randomness in-layer)
    this.pieces.sort((a, b) => a.layer - b.layer || a.seed - b.seed);
    this.count = this.pieces.length;
    this.layerCount = maxY - minY;
    this._explode = 0;
  }

  /** brick-by-brick drop animation, returns a timeline */
  assemble({ duration = 1.6, height = 14, delay = 0 } = {}) {
    const tl = gsap.timeline({ delay });
    const each = Math.min(0.035, duration / this.count);
    this.pieces.forEach((p, i) => {
      const m = p.mesh;
      gsap.killTweensOf([m.position, m.rotation, m.scale]);
      m.visible = true;
      m.position.set(p.home.x + (Math.random() - 0.5) * 4, p.home.y + height + Math.random() * 6, p.home.z + (Math.random() - 0.5) * 4);
      m.rotation.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 3, (Math.random() - 0.5) * 2);
      m.scale.setScalar(0.001);
      const t = i * each;
      tl.to(m.scale, { x: 1, y: 1, z: 1, duration: 0.35, ease: 'back.out(2)' }, t);
      tl.to(m.position, { x: p.home.x, y: p.home.y, z: p.home.z, duration: 0.7, ease: 'power3.out' }, t);
      tl.to(m.rotation, { x: 0, y: 0, z: 0, duration: 0.7, ease: 'power3.out' }, t);
    });
    return tl;
  }

  /** bricks scatter away, returns a timeline */
  disassemble({ duration = 0.8 } = {}) {
    const tl = gsap.timeline();
    this.pieces.forEach((p, i) => {
      const m = p.mesh;
      gsap.killTweensOf([m.position, m.rotation, m.scale]);
      const t = (1 - i / this.count) * 0.25;
      tl.to(m.position, {
        x: p.home.x + p.dir.x * 18,
        y: p.home.y + p.dir.y * 18 + 4,
        z: p.home.z + p.dir.z * 18,
        duration,
        ease: 'power2.in',
      }, t);
      tl.to(m.rotation, { x: Math.random() * 4, y: Math.random() * 4, duration, ease: 'power1.in' }, t);
      tl.to(m.scale, { x: 0.001, y: 0.001, z: 0.001, duration: duration * 0.6, ease: 'power2.in' }, t + duration * 0.4);
    });
    return tl;
  }

  /** 0 = assembled, 1 = fully exploded */
  set explode(v) {
    this._explode = v;
    for (const p of this.pieces) {
      p.mesh.position.set(
        p.home.x + p.dir.x * v * 5,
        p.home.y + p.dir.y * v * 5 + v * 1.5,
        p.home.z + p.dir.z * v * 5,
      );
    }
  }
  get explode() {
    return this._explode;
  }

  /** show only the first n bricks (instruction steps) */
  showUpTo(n) {
    this.pieces.forEach((p, i) => (p.mesh.visible = i < n));
  }
}

/* ---------- shared scene helpers ---------- */
let envTex = null;
export async function getEnvironment(renderer) {
  if (envTex) return envTex;
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const pmrem = new THREE.PMREMGenerator(renderer);
  envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  return envTex;
}

export function addLights(scene) {
  const hemi = new THREE.HemisphereLight('#ffffff', '#886644', 0.6);
  scene.add(hemi);
  const key = new THREE.DirectionalLight('#ffffff', 2.2);
  key.position.set(12, 22, 14);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -20;
  key.shadow.camera.right = 20;
  key.shadow.camera.top = 20;
  key.shadow.camera.bottom = -20;
  key.shadow.radius = 6;
  key.shadow.bias = -0.0005;
  scene.add(key);
  const rim = new THREE.DirectionalLight('#ffe9c2', 0.8);
  rim.position.set(-14, 8, -12);
  scene.add(rim);
  return { hemi, key, rim };
}

export function shadowFloor(size = 80, opacity = 0.18) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.ShadowMaterial({ opacity }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  return floor;
}

export function makeRenderer(canvas, { alpha = true } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

/** fit a camera distance so the model's bounding sphere fits the view */
export function fitDistance(camera, radius, padding = 1.15) {
  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
  const fov = Math.min(vFov, hFov);
  return (radius * padding) / Math.sin(fov / 2);
}

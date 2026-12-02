import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import gsap from 'gsap';
import { BrickModel, makeRenderer, getEnvironment, addLights, shadowFloor, fitDistance } from '../bricks/builder.js';

/**
 * Full screen 3D viewer: orbit, explode, step-by-step instructions.
 */
export class Viewer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = makeRenderer(canvas);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(35, 1, 0.1, 400);
    addLights(this.scene);
    this.scene.add(shadowFloor(200, 0.25));
    getEnvironment(this.renderer).then((env) => {
      this.scene.environment = env;
      this.scene.environmentIntensity = 0.45;
    });

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.06;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 1.4;
    this.controls.maxPolarAngle = Math.PI * 0.49;
    this.controls.enablePan = false;

    this.cache = new Map();
    this.model = null;
    this.state = { explode: 0 };
    this.clock = new THREE.Clock();
    window.addEventListener('resize', () => this.resize());
  }

  load(def) {
    if (this.model) this.scene.remove(this.model);
    let m = this.cache.get(def.id);
    if (!m) {
      m = new BrickModel(def);
      this.cache.set(def.id, m);
    }
    this.model = m;
    m.explode = 0;
    m.showUpTo(m.count);
    this.state.explode = 0;
    this.scene.add(m);
    this.resize();
    const d = fitDistance(this.camera, m.radius, 1.25);
    this.controls.target.set(0, m.size.y * 0.45, 0);
    this.controls.minDistance = d * 0.45;
    this.controls.maxDistance = d * 2.2;
    // fly-in camera
    this.camera.position.set(d * 1.4, m.size.y * 2.2 + d * 0.6, d * 1.4);
    gsap.to(this.camera.position, {
      x: d * 0.62,
      y: m.size.y * 0.45 + d * 0.38,
      z: d * 0.72,
      duration: 1.8,
      ease: 'expo.out',
    });
    m.assemble({ duration: 1.6, delay: 0.25 });
    return m;
  }

  setExplode(v) {
    if (!this.model) return;
    gsap.to(this.state, {
      explode: v,
      duration: 0.6,
      ease: 'power3.out',
      overwrite: true,
      onUpdate: () => (this.model.explode = this.state.explode),
    });
  }

  setStep(n) {
    this.model?.showUpTo(n);
  }

  rebuild() {
    if (!this.model) return;
    this.state.explode = 0;
    this.model.explode = 0;
    this.model.showUpTo(this.model.count);
    return this.model.assemble({ duration: 1.6 });
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.running) return;
    this.running = true;
    const loop = () => {
      if (!this.running) return;
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }
}

/** Renders each model once into a PNG data URL (used by the index list). */
export async function renderThumbnails(defs, size = 640) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const renderer = makeRenderer(canvas);
  renderer.setPixelRatio(1);
  renderer.setSize(size, size, false);
  const scene = new THREE.Scene();
  addLights(scene);
  scene.add(shadowFloor(120, 0.2));
  scene.environment = await getEnvironment(renderer);
  scene.environmentIntensity = 0.45;
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 400);
  const out = {};
  for (const def of defs) {
    const m = new BrickModel(def);
    m.rotation.y = -0.7;
    scene.add(m);
    const d = fitDistance(cam, m.radius, 1.08);
    cam.position.set(0, m.size.y / 2 + d * 0.38, d * 0.92);
    cam.lookAt(0, m.size.y * 0.45, 0);
    renderer.render(scene, cam);
    out[def.id] = canvas.toDataURL('image/png');
    scene.remove(m);
  }
  renderer.dispose();
  renderer.forceContextLoss();
  return out;
}

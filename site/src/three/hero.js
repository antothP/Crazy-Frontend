import * as THREE from 'three';
import { brickGeometry, brickMaterial, makeRenderer, getEnvironment, addLights, C, BRICK_H } from '../bricks/builder.js';

/**
 * Hero scene: a stack of big bricks in the centre + a cloud of floating bricks
 * that react to the mouse and fly apart when scrolling.
 */
export class HeroScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = makeRenderer(canvas);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 200);
    this.camera.position.set(0, 1, 28);
    this.mouse = new THREE.Vector2();
    this.smoothMouse = new THREE.Vector2();
    this.scroll = 0;
    this.intro = 0; // 0 -> 1 when revealed
    this.running = false;

    addLights(this.scene);
    getEnvironment(this.renderer).then((env) => {
      this.scene.environment = env;
      this.scene.environmentIntensity = 0.45;
    });

    // central stack
    this.stack = new THREE.Group();
    const s = [
      { w: 4, d: 2, c: C.red, y: 0, x: 0, ry: 0 },
      { w: 2, d: 2, c: C.yellow, y: 1, x: -1, ry: 0 },
      { w: 4, d: 2, c: C.blue, y: 2, x: 0.5, ry: Math.PI / 2 },
      { w: 2, d: 2, c: C.green, y: 3, x: 0, ry: 0.3 },
    ];
    s.forEach((b) => {
      const m = new THREE.Mesh(brickGeometry(b.w, b.d), brickMaterial(b.c));
      m.position.set(b.x, b.y * BRICK_H - 1.8, 0);
      m.rotation.y = b.ry;
      m.castShadow = m.receiveShadow = true;
      m.userData.base = m.position.clone();
      m.userData.idx = b.y;
      this.stack.add(m);
    });
    this.stack.scale.setScalar(1.55);
    this.stack.rotation.set(0.35, -0.6, 0.12);
    this.scene.add(this.stack);

    // floating bricks
    this.floaters = [];
    const colors = [C.red, C.yellow, C.blue, C.green, C.white, C.orange, C.azure, C.pink];
    const sizes = [[1, 1], [1, 2], [2, 2], [2, 3], [1, 4], [2, 4]];
    for (let i = 0; i < 34; i++) {
      const [w, d] = sizes[i % sizes.length];
      const m = new THREE.Mesh(brickGeometry(w, d), brickMaterial(colors[i % colors.length]));
      const a = (i / 34) * Math.PI * 2 + Math.random();
      const r = 9 + Math.random() * 9;
      const base = new THREE.Vector3(Math.cos(a) * r * 1.4, Math.sin(a) * r * 0.7, -6 - Math.random() * 14);
      m.position.copy(base);
      m.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      const sc = 0.55 + Math.random() * 0.6;
      m.scale.setScalar(sc);
      m.userData = {
        base,
        sc,
        spin: new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.4),
        phase: Math.random() * Math.PI * 2,
        depth: 0.4 + Math.random(),
      };
      this.scene.add(m);
      this.floaters.push(m);
    }

    this.clock = new THREE.Clock();
    window.addEventListener('pointermove', (e) => {
      this.mouse.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
    });
    this.resize();
    window.addEventListener('resize', () => this.resize());
    new IntersectionObserver(([e]) => (e.isIntersecting ? this.start() : this.stop())).observe(canvas);
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.mobile = w < 700;
    this.camera.position.z = this.mobile ? 50 : 28;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.clock.getDelta();
    const loop = () => {
      if (!this.running) return;
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    loop();
  }
  stop() {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  render() {
    const t = this.clock.getElapsedTime();
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.smoothMouse.lerp(this.mouse, 0.06);
    const mx = this.smoothMouse.x, my = this.smoothMouse.y;
    const sc = this.scroll, intro = this.intro;

    // stack: follows mouse, spreads apart on scroll
    this.stack.rotation.y = -0.6 + mx * 0.5 + t * 0.15 + sc * 2.2;
    this.stack.rotation.x = 0.35 - my * 0.3 + sc * 0.4;
    this.stack.position.y = Math.sin(t * 1.2) * 0.25 - sc * 4 - (this.mobile ? 6 : 0);
    this.stack.scale.setScalar(Math.max(1.55 * intro * (1 - sc * 0.35), 0.001));
    this.stack.children.forEach((m) => {
      const k = m.userData.idx;
      m.position.y = m.userData.base.y + sc * k * 1.6 + (1 - intro) * k * 3;
      m.rotation.z = sc * (k % 2 ? 0.6 : -0.6);
    });

    for (const m of this.floaters) {
      const u = m.userData;
      m.rotation.x += u.spin.x * dt;
      m.rotation.y += u.spin.y * dt;
      m.rotation.z += u.spin.z * dt;
      const spread = 1 + sc * 1.8 + (1 - intro) * 1.5;
      m.position.x = u.base.x * spread + mx * u.depth * 2.2;
      m.position.y = u.base.y * spread + Math.sin(t * 0.8 + u.phase) * 0.6 + my * u.depth * 1.6;
      m.position.z = u.base.z + sc * 8;
      m.scale.setScalar(u.sc * Math.max(intro, 0.001));
    }

    this.camera.position.x += (mx * 1.5 - this.camera.position.x) * 0.05;
    this.camera.position.y += (1 + my * 1 - this.camera.position.y) * 0.05;
    this.camera.lookAt(0, 0, 0);
    this.renderer.render(this.scene, this.camera);
  }
}

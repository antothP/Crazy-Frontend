import * as THREE from 'three';
import { BrickModel, makeRenderer, getEnvironment, addLights, shadowFloor, fitDistance } from '../bricks/builder.js';
import { MODELS } from '../bricks/models.js';

/**
 * Collection stage: one sticky canvas, models swap with a
 * disassemble -> assemble animation as the user scrolls.
 */
export class StageScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = makeRenderer(canvas);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.1, 300);
    this.pivot = new THREE.Group();
    this.scene.add(this.pivot);
    addLights(this.scene);
    const floor = shadowFloor(120, 0.22);
    this.scene.add(floor);
    getEnvironment(this.renderer).then((env) => {
      this.scene.environment = env;
      this.scene.environmentIntensity = 0.45;
    });

    this.models = MODELS.map((def) => {
      const m = new BrickModel(def);
      m.visible = false;
      this.pivot.add(m);
      return m;
    });
    this.maxRadius = Math.max(...this.models.map((m) => m.radius));
    this.current = -1;
    this.mouse = new THREE.Vector2();
    this.smooth = new THREE.Vector2();
    this.spin = 0;
    this.clock = new THREE.Clock();

    canvas.addEventListener('pointermove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouse.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    });
    canvas.addEventListener('pointerleave', () => this.mouse.set(0, 0));

    this.resize();
    window.addEventListener('resize', () => this.resize());
    new IntersectionObserver(([e]) => (e.isIntersecting ? this.start() : this.stop())).observe(canvas);
  }

  show(i) {
    if (i === this.current) return;
    const prev = this.models[this.current];
    const next = this.models[i];
    if (prev) {
      const p = prev;
      p.disassemble({ duration: 0.7 }).eventCallback('onComplete', () => {
        if (this.models[this.current] !== p) p.visible = false;
      });
    }
    this.current = i;
    next.visible = true;
    next.assemble({ duration: 1.4, delay: prev ? 0.25 : 0 });
    this.spin = 0;
  }

  resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const d = fitDistance(this.camera, this.maxRadius, 1.05);
    this.camDist = d;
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
    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.spin += dt * 0.35;
    this.smooth.lerp(this.mouse, 0.07);
    this.pivot.rotation.y = -0.6 + this.spin + this.smooth.x * 0.6;
    const m = this.models[this.current];
    const cy = m ? m.size.y / 2 : 6;
    const d = this.camDist || 50;
    const el = 0.38 - this.smooth.y * 0.2;
    this.camera.position.set(0, cy + Math.sin(el) * d, Math.cos(el) * d);
    this.camera.lookAt(0, cy * 0.9, 0);
    this.renderer.render(this.scene, this.camera);
  }
}

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Planet } from './Planet.js';
import { TEXTURE_URLS, DEFAULT_PLANETS } from './data.js';

const textureLoader = new THREE.TextureLoader();

const SUN_RADIUS = 4.5;

export class SolarSystem {
  constructor() {
    this.planets        = [];
    this.hoverables     = [];   // meshes tested by Raycaster
    this.speedMultiplier = 1;
    this.paused         = false;
    this._hoveredBody   = null;
    this._onHoverCb     = null;
    this._clock         = new THREE.Clock();
    this._raycaster     = new THREE.Raycaster();
    this._mouse         = new THREE.Vector2(-9999, -9999);
    this._sunMesh       = null;
  }

  // ── Setup ──────────────────────────────────────────────────

  init(canvas) {
    this._canvas = canvas;

    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type    = THREE.PCFSoftShadowMap;

    // Scene
    this.scene = new THREE.Scene();

    // Camera
    this.camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 5000);
    this.camera.position.set(0, 90, 200);
    this.camera.lookAt(0, 0, 0);

    // Controls
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping  = true;
    this.controls.dampingFactor  = 0.07;
    this.controls.minDistance    = 10;
    this.controls.maxDistance    = 800;

    this._buildScene();
    this._setupEvents();
    this._animate();
  }

  _buildScene() {
    this._createStarField();
    this._createSun();
    this._createLights();

    DEFAULT_PLANETS.forEach((cfg) => this.addPlanet(cfg));
  }

  _createStarField() {
    const count = 6000;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi   = Math.acos(2 * Math.random() - 1);
      const r     = 600 + Math.random() * 600;
      positions[i * 3]     = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) sizes[i] = Math.random() * 1.2 + 0.3;
    geo.setAttribute('size', new THREE.BufferAttribute(sizes, 1));

    const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.5, sizeAttenuation: true });
    this.scene.add(new THREE.Points(geo, mat));
  }

  _createSun() {
    // Core sphere (unlit — always bright)
    const geo = new THREE.SphereGeometry(SUN_RADIUS, 32, 32);
    const mat = new THREE.MeshBasicMaterial({ color: 0xffee88 });

    textureLoader.load(TEXTURE_URLS.sun, (tex) => {
      mat.map = tex;
      mat.needsUpdate = true;
    });

    this._sunMesh = new THREE.Mesh(geo, mat);
    this._sunMesh.userData = {
      type: 'sun',
      info: {
        name:     'Sun',
        type:     'Star',
        diameter: (SUN_RADIUS * 2).toFixed(1),
        distance: '0',
      },
    };
    this.scene.add(this._sunMesh);
    this.hoverables.push(this._sunMesh);

    // Glow halo
    const glowGeo = new THREE.SphereGeometry(SUN_RADIUS * 1.35, 32, 32);
    const glowMat = new THREE.MeshBasicMaterial({
      color: 0xff9900,
      transparent: true,
      opacity: 0.12,
      side: THREE.BackSide,
    });
    this.scene.add(new THREE.Mesh(glowGeo, glowMat));
  }

  _createLights() {
    // Sun — no decay so outer planets receive the same light as inner ones
    const sunLight = new THREE.PointLight(0xfff4e0, 3.5, 0, 0);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width  = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near   = 0.5;
    sunLight.shadow.camera.far    = 2000;
    this.scene.add(sunLight);

    // Ambient — brighter so the shadowed half of every planet is clearly visible
    this.scene.add(new THREE.AmbientLight(0x445577, 2.2));

    // Hemisphere fill — warm ground / cool sky tones give depth without washing out colours
    this.scene.add(new THREE.HemisphereLight(0x88aacc, 0x553322, 0.8));
  }

  // ── Animation ──────────────────────────────────────────────

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = this._clock.getDelta();

    if (!this.paused) {
      this.planets.forEach((p) => p.update(dt, this.speedMultiplier));
      if (this._sunMesh) this._sunMesh.rotation.y += 0.02 * this.speedMultiplier * dt;
    }

    this._doRaycast();
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  // ── Raycasting / Hover ─────────────────────────────────────

  _doRaycast() {
    this._raycaster.setFromCamera(this._mouse, this.camera);
    const hits = this._raycaster.intersectObjects(this.hoverables);

    const hit = hits.length > 0 ? hits[0].object : null;
    const body = hit?.userData?.bodyRef ?? (hit?.userData?.type === 'sun' ? hit : null);

    if (body !== this._hoveredBody) {
      if (this._hoveredBody?.setHighlight) this._hoveredBody.setHighlight(false);
      this._hoveredBody = body;
      if (body?.setHighlight) body.setHighlight(true);
      const info = hit?.userData?.info ?? body?.info ?? (body === hit ? hit.userData.info : null);
      if (this._onHoverCb) this._onHoverCb(info ?? null);
    }
  }

  // ── Events ─────────────────────────────────────────────────

  _setupEvents() {
    const onMouseMove = (e) => {
      this._mouse.x =  (e.clientX / window.innerWidth)  * 2 - 1;
      this._mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    window.addEventListener('mousemove', onMouseMove);

    window.addEventListener('resize', () => {
      this.camera.aspect = window.innerWidth / window.innerHeight;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  // ── Public API ─────────────────────────────────────────────

  onHover(cb) { this._onHoverCb = cb; }

  setSpeed(mult)  { this.speedMultiplier = mult; }
  pause()         { this.paused = true; }
  resume()        { this.paused = false; this._clock.getDelta(); /* flush */ }
  togglePause()   { this.paused ? this.resume() : this.pause(); return this.paused; }

  resetCamera() {
    this.camera.position.set(0, 90, 200);
    this.camera.lookAt(0, 0, 0);
    this.controls.reset();
  }

  // Planets
  addPlanet(cfg) {
    const planet = new Planet(this.scene, cfg, this.hoverables);
    this.planets.push(planet);
    return planet;
  }

  getPlanet(id)  { return this.planets.find((p) => p.id === id) ?? null; }

  updatePlanet(id, cfg) {
    const p = this.getPlanet(id);
    if (p) p.updateConfig(cfg);
  }

  removePlanet(id) {
    const idx = this.planets.findIndex((p) => p.id === id);
    if (idx !== -1) {
      this.planets[idx].dispose();
      this.planets.splice(idx, 1);
    }
  }

  // Moons (delegated to the parent planet)
  addMoon(planetId, cfg) {
    return this.getPlanet(planetId)?.addMoon(cfg) ?? null;
  }

  getMoon(planetId, moonId) {
    return this.getPlanet(planetId)?.getMoon(moonId) ?? null;
  }

  updateMoon(planetId, moonId, cfg) {
    this.getPlanet(planetId)?.updateMoon(moonId, cfg);
  }

  removeMoon(planetId, moonId) {
    this.getPlanet(planetId)?.removeMoon(moonId);
  }
}

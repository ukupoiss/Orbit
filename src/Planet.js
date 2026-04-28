import * as THREE from 'three';
import { generateId, TEXTURE_URLS, YEAR_SECONDS } from './data.js';
import { Moon } from './Moon.js';

const textureLoader = new THREE.TextureLoader();

export class Planet {
  constructor(scene, config, hoverables) {
    this.scene     = scene;
    this.hoverables = hoverables;

    this.id          = config.id          ?? generateId();
    this.name        = config.name        ?? 'Planet';
    this.radius      = config.radius      ?? 1;
    this.distance    = config.distance    ?? 20;
    this.orbitPeriod = config.orbitPeriod ?? 1;   // Earth years
    this.color       = config.color       ?? '#ffffff';
    this.textureName = config.textureName ?? null;
    this.hasRings    = config.hasRings    ?? false;
    this.tilt        = config.tilt        ?? 0;   // degrees

    this.angle = Math.random() * Math.PI * 2;
    this.moons = [];
    this._computeOrbitSpeed();
    this._build();

    // Add default moons from config
    (config.moons ?? []).forEach((m) => this.addMoon(m));
  }

  _computeOrbitSpeed() {
    // period in Earth years → rad/s at 1×
    this.orbitAngularSpeed = (2 * Math.PI) / (this.orbitPeriod * YEAR_SECONDS);
  }

  _build() {
    // group: moves around the Sun (no tilt — keeps orbit in ecliptic plane)
    this.group = new THREE.Group();
    // tiltGroup: holds the body + rings, rotated by axial tilt
    this.tiltGroup = new THREE.Group();
    this.tiltGroup.rotation.z = (this.tilt * Math.PI) / 180;
    this.group.add(this.tiltGroup);

    this._createMesh();
    if (this.hasRings) this._createRings();
    this.tiltGroup.add(this.mesh);
    this.scene.add(this.group);

    this._createOrbitLine();
    this._createOrbitHit();
    this.scene.add(this.orbitLine);
    this.scene.add(this.orbitHit);

    this.hoverables.push(this.mesh);
    this.hoverables.push(this.orbitHit);

    this._updatePosition();
  }

  _loadTexture(name, onLoad) {
    const url = TEXTURE_URLS[name];
    if (!url) return;
    textureLoader.load(url, onLoad, undefined, () => { /* fallback to color */ });
  }

  _createMesh() {
    const geo = new THREE.SphereGeometry(this.radius, 32, 32);
    const mat = new THREE.MeshPhongMaterial({
      color: new THREE.Color(this.color),
      emissive: new THREE.Color(this.color).multiplyScalar(0.18),
      shininess: 60,
    });

    if (this.textureName) {
      this._loadTexture(this.textureName, (tex) => {
        mat.map = tex;
        mat.needsUpdate = true;
      });

      if (this.textureName === 'earth') {
        this._loadTexture('earthBump', (tex) => { mat.bumpMap = tex; mat.bumpScale = 0.05; mat.needsUpdate = true; });
        this._loadTexture('earthSpec', (tex) => { mat.specularMap = tex; mat.needsUpdate = true; });
        this._addCloudLayer();
      }
    }

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    this.mesh.userData = { bodyRef: this, type: 'planet' };
  }

  _addCloudLayer() {
    const geo = new THREE.SphereGeometry(this.radius * 1.018, 32, 32);
    const mat = new THREE.MeshPhongMaterial({ transparent: true, opacity: 0.6, depthWrite: false });
    this._loadTexture('earthClouds', (tex) => { mat.map = tex; mat.alphaMap = tex; mat.needsUpdate = true; });
    this.cloudMesh = new THREE.Mesh(geo, mat);
    this.cloudMesh.userData = { bodyRef: this, type: 'planet' };
    this.tiltGroup.add(this.cloudMesh);
  }

  _createRings() {
    const inner = this.radius * 1.25;
    const outer = this.radius * 2.3;
    const geo = new THREE.RingGeometry(inner, outer, 128);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xc8b86c,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.75,
    });
    this._loadTexture('saturnRing', (tex) => { mat.map = tex; mat.needsUpdate = true; });
    this.rings = new THREE.Mesh(geo, mat);
    this.rings.rotation.x = -Math.PI / 2;
    this.tiltGroup.add(this.rings);
  }

  _createOrbitLine() {
    const pts = [];
    for (let i = 0; i <= 256; i++) {
      const a = (i / 256) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * this.distance, 0, Math.sin(a) * this.distance));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color(this.color),
      transparent: true,
      opacity: 0.3,
    });
    this.orbitLine = new THREE.Line(geo, mat);
    this.orbitLine.userData = { bodyRef: this, type: 'orbit' };
  }

  _createOrbitHit() {
    const geo = new THREE.TorusGeometry(this.distance, 0.4, 8, 256);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.01, side: THREE.DoubleSide });
    this.orbitHit = new THREE.Mesh(geo, mat);
    this.orbitHit.rotation.x = Math.PI / 2;
    this.orbitHit.userData = { bodyRef: this, type: 'orbit' };
  }

  _rebuildOrbit() {
    const oIdx = this.hoverables.indexOf(this.orbitHit);
    if (oIdx !== -1) this.hoverables.splice(oIdx, 1);

    this.scene.remove(this.orbitLine);
    this.scene.remove(this.orbitHit);
    this.orbitLine.geometry.dispose(); this.orbitLine.material.dispose();
    this.orbitHit.geometry.dispose();  this.orbitHit.material.dispose();

    this._createOrbitLine();
    this._createOrbitHit();
    this.scene.add(this.orbitLine);
    this.scene.add(this.orbitHit);
    this.hoverables.push(this.orbitHit);
  }

  _updatePosition() {
    this.group.position.x = Math.cos(this.angle) * this.distance;
    this.group.position.z = Math.sin(this.angle) * this.distance;
  }

  update(dt, speedMult) {
    this.angle += this.orbitAngularSpeed * speedMult * dt;
    this._updatePosition();

    // Self-rotation
    this.mesh.rotation.y += 0.3 * speedMult * dt;
    if (this.cloudMesh) this.cloudMesh.rotation.y += 0.35 * speedMult * dt;

    this.moons.forEach((m) => m.update(dt, speedMult));
  }

  // ── CRUD ────────────────────────────────────────────────────

  updateConfig(cfg) {
    if (cfg.name !== undefined) this.name = cfg.name;

    if (cfg.color !== undefined) {
      this.color = cfg.color;
      this.mesh.material.color.set(this.color);
      this.mesh.material.emissive.copy(new THREE.Color(this.color).multiplyScalar(0.18));
      this.orbitLine.material.color.set(this.color);
    }

    if (cfg.radius !== undefined && cfg.radius !== this.radius) {
      this.radius = cfg.radius;
      this.mesh.geometry.dispose();
      this.mesh.geometry = new THREE.SphereGeometry(this.radius, 32, 32);
      if (this.rings) {
        this.rings.geometry.dispose();
        this.rings.geometry = new THREE.RingGeometry(this.radius * 1.25, this.radius * 2.3, 128);
      }
    }

    if (cfg.distance !== undefined && cfg.distance !== this.distance) {
      this.distance = cfg.distance;
      this._rebuildOrbit();
    }

    if (cfg.orbitPeriod !== undefined) {
      this.orbitPeriod = cfg.orbitPeriod;
      this._computeOrbitSpeed();
    }
  }

  addMoon(cfg) {
    const moon = new Moon(this, cfg, this.scene, this.hoverables);
    this.moons.push(moon);
    return moon;
  }

  getMoon(moonId) {
    return this.moons.find((m) => m.id === moonId) ?? null;
  }

  updateMoon(moonId, cfg) {
    const moon = this.getMoon(moonId);
    if (moon) moon.updateConfig(cfg);
  }

  removeMoon(moonId) {
    const idx = this.moons.findIndex((m) => m.id === moonId);
    if (idx !== -1) {
      this.moons[idx].dispose();
      this.moons.splice(idx, 1);
    }
  }

  setHighlight(on) {
    const base = new THREE.Color(this.color).multiplyScalar(0.18);
    this.mesh.material.emissive.copy(on ? base.addScalar(0.12) : base);
    if (this.orbitLine) this.orbitLine.material.opacity = on ? 0.75 : 0.3;
  }

  dispose() {
    // Remove from hoverables
    [this.mesh, this.orbitHit].forEach((obj) => {
      const idx = this.hoverables.indexOf(obj);
      if (idx !== -1) this.hoverables.splice(idx, 1);
    });

    this.moons.forEach((m) => m.dispose());
    this.moons = [];

    this.scene.remove(this.group);
    this.scene.remove(this.orbitLine);
    this.scene.remove(this.orbitHit);

    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    if (this.cloudMesh) { this.cloudMesh.geometry.dispose(); this.cloudMesh.material.dispose(); }
    if (this.rings) { this.rings.geometry.dispose(); this.rings.material.dispose(); }
    this.orbitLine.geometry.dispose(); this.orbitLine.material.dispose();
    this.orbitHit.geometry.dispose();  this.orbitHit.material.dispose();
  }

  get info() {
    return {
      name:     this.name,
      type:     'Planet',
      diameter: (this.radius * 2).toFixed(2),
      distance: this.distance.toFixed(1),
    };
  }
}

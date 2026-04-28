import * as THREE from 'three';
import { generateId, YEAR_SECONDS } from './data.js';

const textureLoader = new THREE.TextureLoader();

// Moon orbital period is supplied in Earth *days*.
// At 1× speed, Earth year = YEAR_SECONDS seconds → 1 day = YEAR_SECONDS/365.25 seconds.
const DAY_SECONDS = YEAR_SECONDS / 365.25;

export class Moon {
  constructor(planet, config, scene, hoverables) {
    this.planet    = planet;
    this.scene     = scene;
    this.hoverables = hoverables;

    this.id          = config.id || generateId();
    this.name        = config.name        ?? 'Moon';
    this.radius      = config.radius      ?? 0.2;
    this.distance    = config.distance    ?? 3;
    this.orbitPeriod = config.orbitPeriod ?? 30;   // days
    this.color       = config.color       ?? '#aaaaaa';
    this.textureName = config.textureName ?? null;

    this.angle = Math.random() * Math.PI * 2;
    this._computeOrbitSpeed();
    this._build();
  }

  _computeOrbitSpeed() {
    // orbitPeriod in days → angular speed in rad/s at 1×
    this.orbitAngularSpeed = (2 * Math.PI) / (this.orbitPeriod * DAY_SECONDS);
  }

  _build() {
    this._createMesh();
    this._createOrbitLine();
    this._createOrbitHit();

    // All children of planet.group → move automatically with planet
    this.planet.group.add(this.mesh);
    this.planet.group.add(this.orbitLine);
    this.planet.group.add(this.orbitHit);

    this.hoverables.push(this.mesh);
    this.hoverables.push(this.orbitHit);

    this._updatePosition();
  }

  _createMesh() {
    const geo = new THREE.SphereGeometry(this.radius, 20, 20);
    const mat = new THREE.MeshPhongMaterial({
      color: new THREE.Color(this.color),
      emissive: new THREE.Color(this.color).multiplyScalar(0.18),
      shininess: 40,
    });

    if (this.textureName) {
      textureLoader.load(
        this.textureName,
        (tex) => { mat.map = tex; mat.needsUpdate = true; },
      );
    }

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.castShadow = true;
    this.mesh.userData = { bodyRef: this, type: 'moon' };
  }

  _createOrbitLine() {
    const pts = [];
    for (let i = 0; i <= 128; i++) {
      const a = (i / 128) * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(a) * this.distance, 0, Math.sin(a) * this.distance));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: new THREE.Color(this.color),
      transparent: true,
      opacity: 0.25,
    });
    this.orbitLine = new THREE.Line(geo, mat);
    this.orbitLine.userData = { bodyRef: this, type: 'moonOrbit' };
  }

  _createOrbitHit() {
    const geo = new THREE.TorusGeometry(this.distance, 0.25, 8, 128);
    const mat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.01, side: THREE.DoubleSide });
    this.orbitHit = new THREE.Mesh(geo, mat);
    this.orbitHit.rotation.x = Math.PI / 2;
    this.orbitHit.userData = { bodyRef: this, type: 'moonOrbit' };
  }

  _updatePosition() {
    this.mesh.position.set(
      Math.cos(this.angle) * this.distance,
      0,
      Math.sin(this.angle) * this.distance,
    );
  }

  _removeFromHoverables() {
    [this.mesh, this.orbitHit].forEach((obj) => {
      const idx = this.hoverables.indexOf(obj);
      if (idx !== -1) this.hoverables.splice(idx, 1);
    });
  }

  _rebuildOrbit() {
    this.planet.group.remove(this.orbitLine);
    this.planet.group.remove(this.orbitHit);

    const oIdx = this.hoverables.indexOf(this.orbitHit);
    if (oIdx !== -1) this.hoverables.splice(oIdx, 1);

    this.orbitLine.geometry.dispose();
    this.orbitLine.material.dispose();
    this.orbitHit.geometry.dispose();
    this.orbitHit.material.dispose();

    this._createOrbitLine();
    this._createOrbitHit();
    this.planet.group.add(this.orbitLine);
    this.planet.group.add(this.orbitHit);
    this.hoverables.push(this.orbitHit);
  }

  update(dt, speedMult) {
    this.angle += this.orbitAngularSpeed * speedMult * dt;
    this._updatePosition();
    this.mesh.rotation.y += 0.4 * speedMult * dt;
  }

  updateConfig(cfg) {
    if (cfg.name      !== undefined) this.name = cfg.name;
    if (cfg.color     !== undefined) {
      this.color = cfg.color;
      this.mesh.material.color.set(this.color);
      this.mesh.material.emissive.copy(new THREE.Color(this.color).multiplyScalar(0.18));
      this.orbitLine.material.color.set(this.color);
    }
    if (cfg.radius    !== undefined) {
      this.radius = cfg.radius;
      this.mesh.geometry.dispose();
      this.mesh.geometry = new THREE.SphereGeometry(this.radius, 20, 20);
    }
    if (cfg.distance  !== undefined && cfg.distance !== this.distance) {
      this.distance = cfg.distance;
      this._rebuildOrbit();
    }
    if (cfg.orbitPeriod !== undefined) {
      this.orbitPeriod = cfg.orbitPeriod;
      this._computeOrbitSpeed();
    }
  }

  setHighlight(on) {
    const base = new THREE.Color(this.color).multiplyScalar(0.18);
    this.mesh.material.emissive.copy(on ? base.addScalar(0.12) : base);
    if (this.orbitLine) {
      this.orbitLine.material.opacity = on ? 0.7 : 0.25;
    }
  }

  dispose() {
    this._removeFromHoverables();
    this.planet.group.remove(this.mesh);
    this.planet.group.remove(this.orbitLine);
    this.planet.group.remove(this.orbitHit);
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
    this.orbitLine.geometry.dispose();
    this.orbitLine.material.dispose();
    this.orbitHit.geometry.dispose();
    this.orbitHit.material.dispose();
  }

  get info() {
    return {
      name:     this.name,
      type:     `Moon of ${this.planet.name}`,
      diameter: (this.radius * 2).toFixed(2),
      distance: this.distance.toFixed(1),
    };
  }
}

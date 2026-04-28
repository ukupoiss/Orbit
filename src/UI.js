import { SPEED_STEPS } from './data.js';

export class UI {
  constructor(solarSystem) {
    this.ss           = solarSystem;
    this._speedIdx    = SPEED_STEPS.indexOf(1);
    this._editType    = null;   // 'planet' | 'moon'
    this._editId      = null;
    this._editPlanetId = null;
    this._expanded    = new Set(); // planet ids whose moon section is open
  }

  init() {
    this._initSpeedControls();
    this._initSidebarButtons();
    this._initModal();
    this._initTooltip();
    this._initHoverCallback();
    this.renderPlanetList();
  }

  // ── Speed ──────────────────────────────────────────────────

  _initSpeedControls() {
    const display = document.getElementById('speed-value');
    const pauseBtn = document.getElementById('btn-pause');

    const refresh = () => {
      display.textContent = SPEED_STEPS[this._speedIdx] + 'x';
      this.ss.setSpeed(SPEED_STEPS[this._speedIdx]);
    };

    document.getElementById('btn-slow-down').addEventListener('click', () => {
      if (this._speedIdx > 0) { this._speedIdx--; refresh(); }
    });

    document.getElementById('btn-speed-up').addEventListener('click', () => {
      if (this._speedIdx < SPEED_STEPS.length - 1) { this._speedIdx++; refresh(); }
    });

    pauseBtn.addEventListener('click', () => {
      const nowPaused = this.ss.togglePause();
      pauseBtn.innerHTML = nowPaused ? '&#9654;' : '&#9646;&#9646;';
      pauseBtn.title     = nowPaused ? 'Resume' : 'Pause';
    });

    document.getElementById('btn-reset-camera').addEventListener('click', () => {
      this.ss.resetCamera();
    });
  }

  // ── Sidebar ────────────────────────────────────────────────

  _initSidebarButtons() {
    document.getElementById('btn-add-planet').addEventListener('click', () => {
      this._openPlanetForm(null);
    });
  }

  renderPlanetList() {
    const list = document.getElementById('planet-list');
    list.innerHTML = '';
    this.ss.planets.forEach((planet) => {
      list.appendChild(this._buildPlanetItem(planet));
    });
  }

  _buildPlanetItem(planet) {
    const wrap = document.createElement('div');
    wrap.className = 'planet-item';
    wrap.dataset.id = planet.id;

    const hasMoons = planet.moons.length > 0;

    // ── Planet row
    const row = document.createElement('div');
    row.className = 'planet-row';

    const dot = document.createElement('span');
    dot.className = 'planet-dot';
    dot.style.background = planet.color;

    const name = document.createElement('span');
    name.className = 'planet-name';
    name.textContent = planet.name;

    const moonBadge = document.createElement('span');
    moonBadge.className = 'badge';
    moonBadge.textContent = planet.moons.length + ' moon' + (planet.moons.length !== 1 ? 's' : '');
    moonBadge.style.display = planet.moons.length === 0 ? 'none' : '';

    const expandBtn = document.createElement('button');
    expandBtn.className = 'expand-btn';
    expandBtn.textContent = this._expanded.has(planet.id) ? '▲' : '▼';
    expandBtn.title = 'Show/hide moons';

    const actions = document.createElement('div');
    actions.className = 'row-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'btn-icon';
    editBtn.textContent = 'Edit';
    editBtn.title = 'Edit planet';

    const delBtn = document.createElement('button');
    delBtn.className = 'btn-icon danger';
    delBtn.textContent = 'Del';
    delBtn.title = 'Delete planet';

    actions.append(editBtn, delBtn);
    row.append(dot, name, moonBadge, expandBtn, actions);
    wrap.appendChild(row);

    // ── Moon section
    const moonSec = document.createElement('div');
    moonSec.className = 'moon-section' + (this._expanded.has(planet.id) ? '' : ' hidden');

    planet.moons.forEach((moon) => {
      moonSec.appendChild(this._buildMoonItem(planet, moon));
    });

    const addMoonBtn = document.createElement('button');
    addMoonBtn.className = 'btn-add-moon';
    addMoonBtn.textContent = '+ Add Moon';
    addMoonBtn.addEventListener('click', () => this._openMoonForm(planet.id, null));
    moonSec.appendChild(addMoonBtn);

    wrap.appendChild(moonSec);

    // ── Events
    expandBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (this._expanded.has(planet.id)) {
        this._expanded.delete(planet.id);
      } else {
        this._expanded.add(planet.id);
      }
      expandBtn.textContent = this._expanded.has(planet.id) ? '▲' : '▼';
      moonSec.classList.toggle('hidden', !this._expanded.has(planet.id));
    });

    editBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this._openPlanetForm(planet);
    });

    delBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      if (confirm(`Delete "${planet.name}"?`)) {
        this.ss.removePlanet(planet.id);
        this.renderPlanetList();
      }
    });

    return wrap;
  }

  _buildMoonItem(planet, moon) {
    const item = document.createElement('div');
    item.className = 'moon-item';

    const dot = document.createElement('span');
    dot.className = 'moon-dot';
    dot.style.background = moon.color;

    const name = document.createElement('span');
    name.className = 'moon-name';
    name.textContent = moon.name;

    const actions = document.createElement('div');
    actions.className = 'row-actions';

    const editBtn = document.createElement('button');
    editBtn.className = 'btn-icon';
    editBtn.textContent = 'Edit';

    const delBtn = document.createElement('button');
    delBtn.className = 'btn-icon danger';
    delBtn.textContent = 'Del';

    actions.append(editBtn, delBtn);
    item.append(dot, name, actions);

    editBtn.addEventListener('click', () => this._openMoonForm(planet.id, moon));
    delBtn.addEventListener('click', () => {
      if (confirm(`Delete "${moon.name}"?`)) {
        this.ss.removeMoon(planet.id, moon.id);
        this.renderPlanetList();
      }
    });

    return item;
  }

  // ── Modal ──────────────────────────────────────────────────

  _initModal() {
    document.getElementById('modal-close').addEventListener('click', () => this._closeModal());
    document.getElementById('btn-modal-cancel').addEventListener('click', () => this._closeModal());
    document.getElementById('btn-modal-save').addEventListener('click', () => this._saveForm());

    document.getElementById('modal-overlay').addEventListener('click', (e) => {
      if (e.target === document.getElementById('modal-overlay')) this._closeModal();
    });
  }

  _buildField(id, label, type, opts = {}) {
    const group = document.createElement('div');
    group.className = 'form-group';

    const labelEl = document.createElement('label');
    labelEl.setAttribute('for', id);

    if (type === 'range') {
      const labelText = document.createTextNode(label + ':');
      const val = document.createElement('span');
      val.id = id + '-val';
      val.textContent = opts.value ?? opts.min;
      labelEl.append(labelText, ' ', val);
    } else {
      labelEl.textContent = label + ':';
    }

    group.appendChild(labelEl);

    const input = document.createElement('input');
    input.type = type;
    input.id   = id;
    if (opts.min   !== undefined) input.min   = opts.min;
    if (opts.max   !== undefined) input.max   = opts.max;
    if (opts.step  !== undefined) input.step  = opts.step;
    if (opts.value !== undefined) input.value = opts.value;
    if (opts.placeholder) input.placeholder = opts.placeholder;

    if (type === 'range') {
      input.addEventListener('input', () => {
        document.getElementById(id + '-val').textContent = parseFloat(input.value).toFixed(
          (opts.step ?? 1) < 1 ? 2 : 0,
        );
      });
    }

    group.appendChild(input);
    return group;
  }

  _buildPlanetForm(planet) {
    const frag = document.createDocumentFragment();
    const p = planet ?? {};
    frag.append(
      this._buildField('f-name', 'Name', 'text', { value: p.name ?? 'New Planet', placeholder: 'Planet name' }),
      this._buildField('f-radius', 'Size (radius)', 'range', { min: 0.1, max: 8, step: 0.1, value: p.radius ?? 1 }),
      this._buildField('f-color', 'Colour', 'color', { value: p.color ?? '#88aaff' }),
      this._buildField('f-distance', 'Distance from Sun', 'range', { min: 6, max: 200, step: 1, value: p.distance ?? 30 }),
      this._buildField('f-period', 'Orbital Speed (yr/orbit, lower = faster)', 'range', { min: 0.05, max: 500, step: 0.05, value: p.orbitPeriod ?? 1 }),
    );
    return frag;
  }

  _buildMoonForm(moon) {
    const frag = document.createDocumentFragment();
    const m = moon ?? {};
    frag.append(
      this._buildField('f-name', 'Name', 'text', { value: m.name ?? 'New Moon', placeholder: 'Moon name' }),
      this._buildField('f-radius', 'Size (radius)', 'range', { min: 0.05, max: 2, step: 0.05, value: m.radius ?? 0.2 }),
      this._buildField('f-color', 'Colour', 'color', { value: m.color ?? '#aaaaaa' }),
      this._buildField('f-distance', 'Distance from planet', 'range', { min: 1.2, max: 30, step: 0.1, value: m.distance ?? 3 }),
      this._buildField('f-period', 'Orbital Speed (days/orbit, lower = faster)', 'range', { min: 0.5, max: 1000, step: 0.5, value: m.orbitPeriod ?? 27 }),
    );
    return frag;
  }

  _openPlanetForm(planet) {
    this._editType    = 'planet';
    this._editId      = planet?.id ?? null;
    this._editPlanetId = null;

    document.getElementById('modal-title').textContent = planet ? `Edit ${planet.name}` : 'Add Planet';
    const body = document.getElementById('modal-body');
    body.innerHTML = '';
    body.appendChild(this._buildPlanetForm(planet));

    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  _openMoonForm(planetId, moon) {
    this._editType    = 'moon';
    this._editId      = moon?.id ?? null;
    this._editPlanetId = planetId;

    const planet = this.ss.getPlanet(planetId);
    document.getElementById('modal-title').textContent =
      moon ? `Edit ${moon.name}` : `Add Moon to ${planet?.name ?? 'Planet'}`;
    const body = document.getElementById('modal-body');
    body.innerHTML = '';
    body.appendChild(this._buildMoonForm(moon));

    document.getElementById('modal-overlay').classList.remove('hidden');
  }

  _closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden');
    this._editType = null;
    this._editId   = null;
  }

  _readForm() {
    const name     = document.getElementById('f-name')?.value.trim();
    const radius   = parseFloat(document.getElementById('f-radius')?.value);
    const color    = document.getElementById('f-color')?.value;
    const distance = parseFloat(document.getElementById('f-distance')?.value);
    const period   = parseFloat(document.getElementById('f-period')?.value);
    if (!name) { alert('Please enter a name.'); return null; }
    return { name, radius, color, distance, orbitPeriod: period };
  }

  _saveForm() {
    const data = this._readForm();
    if (!data) return;

    if (this._editType === 'planet') {
      if (this._editId) {
        this.ss.updatePlanet(this._editId, data);
      } else {
        this.ss.addPlanet(data);
      }
    } else if (this._editType === 'moon') {
      if (this._editId) {
        this.ss.updateMoon(this._editPlanetId, this._editId, data);
      } else {
        this.ss.addMoon(this._editPlanetId, data);
        this._expanded.add(this._editPlanetId);
      }
    }

    this._closeModal();
    this.renderPlanetList();
  }

  // ── Tooltip ────────────────────────────────────────────────

  _initTooltip() {
    window.addEventListener('mousemove', (e) => {
      const el = document.getElementById('tooltip');
      el.style.left = (e.clientX) + 'px';
      el.style.top  = (e.clientY) + 'px';
    });
  }

  _initHoverCallback() {
    this.ss.onHover((info) => {
      const el       = document.getElementById('tooltip');
      const nameEl   = document.getElementById('tooltip-name');
      const typeEl   = document.getElementById('tooltip-type');
      const sizeEl   = document.getElementById('tooltip-size');
      const distEl   = document.getElementById('tooltip-distance');

      if (!info) {
        el.classList.remove('visible');
        return;
      }

      nameEl.textContent = info.name;
      typeEl.textContent = info.type ?? '';
      sizeEl.textContent = `Diameter: ${info.diameter} units`;
      distEl.textContent = `Distance: ${info.distance} units from ${
        info.type?.startsWith('Moon') ? info.type.replace('Moon of ', '') : 'Sun'
      }`;

      el.classList.add('visible');
    });
  }
}

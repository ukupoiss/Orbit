import { SolarSystem } from './src/SolarSystem.js';
import { UI } from './src/UI.js';

const canvas = document.getElementById('canvas');

const ss = new SolarSystem();
ss.init(canvas);

const ui = new UI(ss);
ui.init();

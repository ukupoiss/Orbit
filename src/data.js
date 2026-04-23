// Texture source: NASA / threex.planets (public domain / CC)
const TEX_BASE = 'https://raw.githubusercontent.com/jeromeetienne/threex.planets/master/images/';

export const TEXTURE_URLS = {
  sun:         TEX_BASE + 'sunmap.jpg',
  mercury:     TEX_BASE + 'mercurymap.jpg',
  venus:       TEX_BASE + 'venusmap.jpg',
  earth:       TEX_BASE + 'earthmap1k.jpg',
  earthBump:   TEX_BASE + 'earthbump1k.jpg',
  earthSpec:   TEX_BASE + 'earthspec1k.jpg',
  earthClouds: TEX_BASE + 'earthcloudmap.jpg',
  mars:        TEX_BASE + 'marsmap1k.jpg',
  jupiter:     TEX_BASE + 'jupitermap.jpg',
  saturn:      TEX_BASE + 'saturnmap.jpg',
  saturnRing:  TEX_BASE + 'saturnringcolor.jpg',
  uranus:      TEX_BASE + 'uranusmap.jpg',
  neptune:     TEX_BASE + 'neptunemap.jpg',
};

let _nextId = 1;
export function generateId() {
  return `body-${_nextId++}`;
}

// At 1× speed, one Earth year takes YEAR_SECONDS real-time seconds.
export const YEAR_SECONDS = 30;

// Default planets (distances and radii are Three.js units).
// orbitPeriod is in Earth years; rotationSpeed is visual rad/s at 1×.
export const DEFAULT_PLANETS = [
  {
    name: 'Mercury',
    radius: 0.45,
    distance: 8,
    orbitPeriod: 0.241,
    color: '#a8a8a8',
    textureName: 'mercury',
    tilt: 0.03,
    moons: [],
  },
  {
    name: 'Venus',
    radius: 0.95,
    distance: 13,
    orbitPeriod: 0.615,
    color: '#e8cda0',
    textureName: 'venus',
    tilt: 2.64,
    moons: [],
  },
  {
    name: 'Earth',
    radius: 1.0,
    distance: 19,
    orbitPeriod: 1.0,
    color: '#2b82c9',
    textureName: 'earth',
    tilt: 23.44,
    moons: [
      {
        name: 'Moon',
        radius: 0.27,
        distance: 2.8,
        orbitPeriod: 27.3, // days
        color: '#aaaaaa',
      },
    ],
  },
  {
    name: 'Mars',
    radius: 0.55,
    distance: 27,
    orbitPeriod: 1.881,
    color: '#c1440e',
    textureName: 'mars',
    tilt: 25.19,
    moons: [
      {
        name: 'Phobos',
        radius: 0.09,
        distance: 1.5,
        orbitPeriod: 0.32,
        color: '#888888',
      },
      {
        name: 'Deimos',
        radius: 0.07,
        distance: 2.1,
        orbitPeriod: 1.26,
        color: '#999999',
      },
    ],
  },
  {
    name: 'Jupiter',
    radius: 3.4,
    distance: 52,
    orbitPeriod: 11.862,
    color: '#c88b3a',
    textureName: 'jupiter',
    tilt: 3.13,
    moons: [
      {
        name: 'Io',
        radius: 0.29,
        distance: 5.0,
        orbitPeriod: 1.77,
        color: '#ffee88',
      },
      {
        name: 'Europa',
        radius: 0.25,
        distance: 6.5,
        orbitPeriod: 3.55,
        color: '#ccbbaa',
      },
      {
        name: 'Ganymede',
        radius: 0.41,
        distance: 8.5,
        orbitPeriod: 7.15,
        color: '#998877',
      },
      {
        name: 'Callisto',
        radius: 0.38,
        distance: 11.0,
        orbitPeriod: 16.69,
        color: '#665544',
      },
    ],
  },
  {
    name: 'Saturn',
    radius: 2.8,
    distance: 74,
    orbitPeriod: 29.457,
    color: '#e4d191',
    textureName: 'saturn',
    tilt: 26.73,
    hasRings: true,
    moons: [
      {
        name: 'Titan',
        radius: 0.4,
        distance: 7.0,
        orbitPeriod: 15.95,
        color: '#ddaa55',
      },
      {
        name: 'Enceladus',
        radius: 0.13,
        distance: 5.0,
        orbitPeriod: 1.37,
        color: '#eeeeff',
      },
    ],
  },
  {
    name: 'Uranus',
    radius: 1.9,
    distance: 100,
    orbitPeriod: 84.01,
    color: '#7de8e8',
    textureName: 'uranus',
    tilt: 97.77,
    moons: [
      {
        name: 'Titania',
        radius: 0.25,
        distance: 4.5,
        orbitPeriod: 8.71,
        color: '#aabbcc',
      },
    ],
  },
  {
    name: 'Neptune',
    radius: 1.8,
    distance: 130,
    orbitPeriod: 164.8,
    color: '#3f54ba',
    textureName: 'neptune',
    tilt: 28.32,
    moons: [
      {
        name: 'Triton',
        radius: 0.22,
        distance: 4.5,
        orbitPeriod: 5.88,
        color: '#bbccdd',
      },
    ],
  },
];

export const SPEED_STEPS = [0.1, 0.25, 0.5, 1, 2, 5, 10, 25, 50, 100];

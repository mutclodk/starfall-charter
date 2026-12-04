// STARFALL CHARTER — config.js
// All static data: the Veil Reach sector, its 12 named planets, 38 named
// survey sites, 6 ship classes and 24 contracts. No randomness here; the
// layout is generated from these tables by world.js with a fixed seed.

export const SEED = 20261204;
export const WORLD_W = 6400;
export const WORLD_H = 4200;
export const CANVAS_W = 1280;
export const CANVAS_H = 480;

// --- Planets: 12 named worlds of the Veil Reach ---------------------------
export const PLANETS = [
  { name: 'Meridian Prime', color: '#4fc3a1', radius: 92, orbitR: 420,  angle: 0.35, blurb: 'Charter homeworld. Green seas, old beacons.' },
  { name: 'Ashen Keth',     color: '#c96a4a', radius: 72, orbitR: 900,  angle: 1.15, blurb: 'A volcanic cinder world, rich in titanium.' },
  { name: 'Lumen Reef',     color: '#57d8e8', radius: 62, orbitR: 1250, angle: 2.05, blurb: 'Shallow crystal seas that glow at night.' },
  { name: 'Vostok-9',       color: '#dfe9f2', radius: 76, orbitR: 1600, angle: 2.85, blurb: 'Ice-locked research world, helium-3 vents.' },
  { name: 'Pale Choir',     color: '#b9a7e8', radius: 66, orbitR: 700,  angle: 3.65, blurb: 'Singing dunes. The wind here keeps time.' },
  { name: 'Ember Hollow',   color: '#e8803a', radius: 82, orbitR: 1900, angle: 4.35, blurb: 'A hollowed ember world, mines run deep.' },
  { name: 'Tidal Sanctum',  color: '#3fa8c9', radius: 70, orbitR: 1450, angle: 5.05, blurb: 'Ocean monasteries ride the great tides.' },
  { name: 'Glassmere',      color: '#8fd0ff', radius: 56, orbitR: 1050, angle: 5.65, blurb: 'A world of glass plains and mirror storms.' },
  { name: 'Rust Anchorage', color: '#a85f3c', radius: 86, orbitR: 2150, angle: 0.95, blurb: 'Derelict yards orbit a rust-red giant.' },
  { name: 'Nadir Gate',     color: '#7a5fd0', radius: 96, orbitR: 2400, angle: 1.75, blurb: 'The gate world. Nothing leaves unlogged.' },
  { name: 'Solace Drift',   color: '#e8c96a', radius: 60, orbitR: 1750, angle: 2.55, blurb: 'A drifting garden world, slow and golden.' },
  { name: 'Crown of Io',    color: '#f2d54a', radius: 72, orbitR: 2650, angle: 3.35, blurb: 'Sulfur crown, ion storms, brave miners.' },
];

// --- Survey sites: 38 named, in five kinds --------------------------------
// Each entry: [kind, name, resource it yields, base yield]
export const SITES = [
  ['anomaly', 'The Singing Wreck',        'DATA',        120],
  ['anomaly', 'Vesper Anomaly',           'DATA',        140],
  ['anomaly', 'The Hollow Signal',        'DATA',        110],
  ['anomaly', 'Whispering Rift',          'DATA',        150],
  ['anomaly', 'The Glass Echo',           'DATA',        100],
  ['anomaly', 'Choir of Static',          'DATA',        130],
  ['anomaly', 'The Pale Beacon',          'DATA',        125],
  ['anomaly', 'Meridian Ghost',           'DATA',        135],
  ['wreck',   'Keth Freighter Wreck',     'TITANIUM',    90],
  ['wreck',   'The Sunken Dreadnought',   'TITANIUM',    110],
  ['wreck',   'Vostok Salvage Field',     'TITANIUM',    80],
  ['wreck',   'The Broken Caravan',       'TITANIUM',    95],
  ['wreck',   'Hollow Corsair Hulk',      'XENOCRYSTAL', 60],
  ['wreck',   'The Drowned Ark',          'TITANIUM',    100],
  ['wreck',   'Relay Ship Perdita',       'DATA',        90],
  ['wreck',   'The Iron Litany',          'TITANIUM',    85],
  ['outpost', 'Keth Relay Station',       'FUEL',        0],
  ['outpost', 'Port Meridian',            'FUEL',        0],
  ['outpost', 'Vostok Fuel Depot',        'FUEL',        0],
  ['outpost', 'Glassmere Exchange',       'FUEL',        0],
  ['outpost', 'Rust Anchorage Docks',     'FUEL',        0],
  ['outpost', 'Solace Waystation',        'FUEL',        0],
  ['outpost', 'Nadir Customs',            'FUEL',        0],
  ['outpost', 'Ember Hollow Refinery',    'FUEL',        0],
  ['belt',    'The Shattered Belt',       'HELIUM-3',    70],
  ['belt',    'Io Sulfur Fields',         'HELIUM-3',    80],
  ['belt',    'Keth Ore Belt',            'TITANIUM',    75],
  ['belt',    'The Gravel Choir',         'HELIUM-3',    65],
  ['belt',    'Nadir Ice Belt',           'HELIUM-3',    85],
  ['belt',    'The Xenocrystal Vein',     'XENOCRYSTAL', 50],
  ['belt',    'Crown Debris Ring',        'TITANIUM',    70],
  ['station', 'Derelict Station Halcyon', 'DATA',        110],
  ['station', 'The Orphan Array',         'DATA',        120],
  ['station', 'Sanctum Observatory',      'DATA',        100],
  ['station', 'The Silent Seminary',      'DATA',        115],
  ['station', 'Old Charter Beacon',       'DATA',        105],
  ['station', 'The Drowned Chapel',       'XENOCRYSTAL', 55],
  ['station', 'Vesper Listening Post',    'DATA',        95],
];

// --- Ship classes: 6 hulls -------------------------------------------------
export const SHIP_CLASSES = [
  { name: 'Pathfinder',  thrust: 1.00, hull: 100, fuel: 100, cargo: 120, turn: 1.00, blurb: 'Balanced charter hull. The default.' },
  { name: 'Hauler',      thrust: 0.80, hull: 140, fuel: 130, cargo: 220, turn: 0.85, blurb: 'Slow, armoured, holds twice the ore.' },
  { name: 'Surveyor',    thrust: 0.95, hull: 80,  fuel: 110, cargo: 100, turn: 1.10, blurb: 'Fast scanner. Surveys 40% quicker.' },
  { name: 'Runner',      thrust: 1.35, hull: 70,  fuel: 90,  cargo: 80,  turn: 1.25, blurb: 'Outruns flares and corsairs. Fragile.' },
  { name: 'Bulwark',     thrust: 0.75, hull: 180, fuel: 120, cargo: 110, turn: 0.80, blurb: 'A flying wall. Shrugs off asteroids.' },
  { name: 'Prospector',  thrust: 0.90, hull: 90,  fuel: 100, cargo: 160, turn: 1.00, blurb: 'Mines 50% faster. Built for the belts.' },
];

// --- Tuning ----------------------------------------------------------------
export const TUNE = {
  thrustAccel: 150,      // px/s^2 at full thrust (class multiplier applies)
  turnRate: 3.4,         // rad/s
  drag: 0.35,            // velocity damping per second
  maxSpeed: 340,         // px/s soft cap
  fuelBurn: 2.2,         // fuel/s while thrusting
  fuelIdle: 0.05,        // fuel/s baseline drain
  scanRangePlanet: 170,  // px beyond planet radius to scan
  scanRangeSite: 130,    // px to scan a site
  scanTime: 2.0,         // seconds of holding E to survey (Surveyor: x0.6)
  mineRate: 9,           // units/s while mining (Prospector: x1.5)
  mineRange: 150,        // px to mine a belt/wreck
  asteroidDamage: 8,
  mineDamage: 20,
  flareDamage: 6,        // per second inside a flare
  pirateDamage: 10,
  pirateSteal: 40,       // credits stolen on pirate contact
  flareEveryTicks: 2400, // flare schedule (40 s at 60 fps)
  flareWarnTicks: 240,   // warning before the flare hits
  flareDurationTicks: 420,
  refuelRate: 25,        // fuel/s at an outpost
  repairRate: 4,         // hull/s at an outpost (costs credits)
  repairCostPerHull: 2,  // credits per hull point repaired
  startCredits: 150,
};

// --- Contract templates: 24 contracts --------------------------------------
// type: deliver (take resource to a planet), survey (survey N sites),
// mine (collect X units of a resource). Rewards scale with difficulty.
export const CONTRACT_DEFS = [
  { type: 'deliver', resource: 'HELIUM-3', amount: 40,  reward: 220 },
  { type: 'deliver', resource: 'TITANIUM', amount: 50,  reward: 200 },
  { type: 'deliver', resource: 'XENOCRYSTAL', amount: 15, reward: 320 },
  { type: 'deliver', resource: 'DATA', amount: 100, reward: 260 },
  { type: 'deliver', resource: 'HELIUM-3', amount: 80,  reward: 380 },
  { type: 'deliver', resource: 'TITANIUM', amount: 100, reward: 340 },
  { type: 'deliver', resource: 'DATA', amount: 200, reward: 420 },
  { type: 'deliver', resource: 'XENOCRYSTAL', amount: 30, reward: 480 },
  { type: 'survey', count: 3,  reward: 180 },
  { type: 'survey', count: 5,  reward: 280 },
  { type: 'survey', count: 8,  reward: 420 },
  { type: 'survey', count: 4,  reward: 230 },
  { type: 'survey', count: 6,  reward: 330 },
  { type: 'survey', count: 10, reward: 520 },
  { type: 'survey', count: 2,  reward: 140 },
  { type: 'survey', count: 7,  reward: 380 },
  { type: 'mine', resource: 'HELIUM-3', amount: 60,  reward: 260 },
  { type: 'mine', resource: 'TITANIUM', amount: 80,  reward: 240 },
  { type: 'mine', resource: 'XENOCRYSTAL', amount: 25, reward: 400 },
  { type: 'mine', resource: 'DATA', amount: 150, reward: 300 },
  { type: 'mine', resource: 'HELIUM-3', amount: 120, reward: 440 },
  { type: 'mine', resource: 'TITANIUM', amount: 150, reward: 380 },
  { type: 'mine', resource: 'XENOCRYSTAL', amount: 40, reward: 520 },
  { type: 'mine', resource: 'DATA', amount: 300, reward: 480 },
];

export const PIRATE_NAME = 'The Hollow Corsair';
export const HEADLINE = 'THE STARS ARE THE MAP';
export const WIN_PLANETS = 12;   // survey all 12 planets to complete the Charter
export const WIN_CONTRACTS = 8;  // ...or complete 8 contracts

// STARFALL CHARTER — static data for the Veil Reach sector.
// Every name, planet, site and contract is fixed data: the map layout is
// deterministic because world.js places them with the seeded RNG.
export const SEED = 20261204;
export const WORLD_W = 6400;
export const WORLD_H = 4200;
export const VIEW_W = 1280;
export const VIEW_H = 480;

export const SHIP_CLASSES = [
  { id: 'kestrel', name: 'KESTREL', blurb: 'Balanced survey hull', speed: 1.0, hull: 100, fuel: 100, cargo: 120 },
  { id: 'hauler', name: 'HAULER', blurb: '+cargo, slow burn', speed: 0.82, hull: 130, fuel: 120, cargo: 220 },
  { id: 'dart', name: 'DART', blurb: 'Fast, thin-skinned', speed: 1.28, hull: 70, fuel: 85, cargo: 80 },
  { id: 'bulwark', name: 'BULWARK', blurb: 'Armoured, steady', speed: 0.9, hull: 160, fuel: 100, cargo: 110 },
  { id: 'siphon', name: 'SIPHON', blurb: 'Fuel-sipping miner', speed: 0.95, hull: 90, fuel: 150, cargo: 140 },
  { id: 'lumen', name: 'LUMEN', blurb: 'Long-range scanner', speed: 1.05, hull: 85, fuel: 110, cargo: 100 },
];

export const PLANETS = [
  { name: 'Meridian Prime', color: '#4fc3f7', radius: 92, ring: true, blurb: 'Charter capital' },
  { name: 'Ashen Keth', color: '#b0a89a', radius: 78, ring: false, blurb: 'Volcanic ash world' },
  { name: 'Lumen Reef', color: '#7fe0a8', radius: 70, ring: false, blurb: 'Bioluminescent reefs' },
  { name: 'Vostok-9', color: '#9db8ff', radius: 84, ring: true, blurb: 'Ice-locked research post' },
  { name: 'Pale Choir', color: '#e8e4d8', radius: 66, ring: false, blurb: 'Silent signal world' },
  { name: 'Ember Hollow', color: '#ff8a5c', radius: 88, ring: false, blurb: 'Molten mining world' },
  { name: 'Tidal Sanctum', color: '#5cd6d6', radius: 74, ring: true, blurb: 'Tidal-locked shrine' },
  { name: 'Glassmere', color: '#c9a7ff', radius: 68, ring: false, blurb: 'Crystal desert world' },
  { name: 'Rust Anchorage', color: '#d97b4f', radius: 80, ring: false, blurb: 'Scrapyard anchorage' },
  { name: 'Nadir Gate', color: '#8d9bb5', radius: 90, ring: true, blurb: 'Jump-gate ruins' },
  { name: 'Solace Drift', color: '#ffd166', radius: 64, ring: false, blurb: 'Drifting garden world' },
  { name: 'Crown of Io', color: '#ff6b9d', radius: 76, ring: true, blurb: 'Sulphur-crowned giant' },
];

// 38 survey sites: 12 outposts (one per planet), 8 anomalies, 8 wrecks,
// 6 asteroid belts, 4 derelict stations. `near` ties an outpost to a planet.
export const SITES = [
  { name: 'Meridian Dock', kind: 'outpost', near: 0 },
  { name: 'Keth Furnace Port', kind: 'outpost', near: 1 },
  { name: 'Reef Lantern Station', kind: 'outpost', near: 2 },
  { name: 'Vostok Relay', kind: 'outpost', near: 3 },
  { name: 'Choir Listening Post', kind: 'outpost', near: 4 },
  { name: 'Ember Smelt Yards', kind: 'outpost', near: 5 },
  { name: 'Sanctum Ferry', kind: 'outpost', near: 6 },
  { name: 'Glassmere Exchange', kind: 'outpost', near: 7 },
  { name: 'Rust Market', kind: 'outpost', near: 8 },
  { name: 'Gate Customs', kind: 'outpost', near: 9 },
  { name: 'Solace Gardens', kind: 'outpost', near: 10 },
  { name: 'Io Crown Depot', kind: 'outpost', near: 11 },
  { name: 'The Whispering Anomaly', kind: 'anomaly' },
  { name: 'Pale Signal Anomaly', kind: 'anomaly' },
  { name: 'The Hollow Choir', kind: 'anomaly' },
  { name: 'Gravity Well X-9', kind: 'anomaly' },
  { name: 'The Cold Light', kind: 'anomaly' },
  { name: 'Ion Storm Eye', kind: 'anomaly' },
  { name: 'The Silent Frequency', kind: 'anomaly' },
  { name: 'Veil Tear', kind: 'anomaly' },
  { name: 'The Singing Wreck', kind: 'wreck' },
  { name: "Crown's Folly", kind: 'wreck' },
  { name: 'The Drowned Freighter', kind: 'wreck' },
  { name: 'Husk of the Meridian', kind: 'wreck' },
  { name: 'The Glass Coffin', kind: 'wreck' },
  { name: 'Burnt Offering', kind: 'wreck' },
  { name: 'The Long Sleep', kind: 'wreck' },
  { name: 'Anchor of Nadir', kind: 'wreck' },
  { name: 'Keth Belt', kind: 'belt' },
  { name: 'The Shattered Ring', kind: 'belt' },
  { name: 'Rust Shards', kind: 'belt' },
  { name: 'Glassmere Debris Field', kind: 'belt' },
  { name: 'The Widow Belt', kind: 'belt' },
  { name: 'Crown Shards', kind: 'belt' },
  { name: 'Derelict Halo Station', kind: 'station' },
  { name: 'The Empty Chapel', kind: 'station' },
  { name: 'Station K-77', kind: 'station' },
  { name: 'The Mothballed Ark', kind: 'station' },
];

export const RESOURCES = ['HELIUM-3', 'TITANIUM', 'XENOCRYSTAL', 'DATA'];

// 24 contracts: deliveries, surveys, mining runs and a flare-escort.
// `target` is a planet index, a site kind, or a resource name.
export const CONTRACTS = [
  { id: 1, kind: 'deliver', title: 'Deliver 40 HELIUM-3 to Meridian Prime', res: 'HELIUM-3', amount: 40, planet: 0, reward: 420 },
  { id: 2, kind: 'deliver', title: 'Deliver 30 TITANIUM to Rust Anchorage', res: 'TITANIUM', amount: 30, planet: 8, reward: 380 },
  { id: 3, kind: 'deliver', title: 'Deliver 25 XENOCRYSTAL to Glassmere', res: 'XENOCRYSTAL', amount: 25, planet: 7, reward: 460 },
  { id: 4, kind: 'deliver', title: 'Deliver 50 DATA to Vostok-9', res: 'DATA', amount: 50, planet: 3, reward: 400 },
  { id: 5, kind: 'deliver', title: 'Deliver 35 HELIUM-3 to Crown of Io', res: 'HELIUM-3', amount: 35, planet: 11, reward: 430 },
  { id: 6, kind: 'deliver', title: 'Deliver 45 TITANIUM to Nadir Gate', res: 'TITANIUM', amount: 45, planet: 9, reward: 410 },
  { id: 7, kind: 'survey', title: 'Survey 4 anomalies', siteKind: 'anomaly', amount: 4, reward: 350 },
  { id: 8, kind: 'survey', title: 'Survey 4 wrecks', siteKind: 'wreck', amount: 4, reward: 350 },
  { id: 9, kind: 'survey', title: 'Survey 3 derelict stations', siteKind: 'station', amount: 3, reward: 390 },
  { id: 10, kind: 'survey', title: 'Survey 6 sites of any kind', siteKind: 'any', amount: 6, reward: 380 },
  { id: 11, kind: 'survey', title: 'Survey all 12 planets', siteKind: 'planet', amount: 12, reward: 900 },
  { id: 12, kind: 'mine', title: 'Mine 60 TITANIUM', res: 'TITANIUM', amount: 60, reward: 360 },
  { id: 13, kind: 'mine', title: 'Mine 50 HELIUM-3', res: 'HELIUM-3', amount: 50, reward: 370 },
  { id: 14, kind: 'mine', title: 'Mine 30 XENOCRYSTAL', res: 'XENOCRYSTAL', amount: 30, reward: 420 },
  { id: 15, kind: 'deliver', title: 'Deliver 40 DATA to Pale Choir', res: 'DATA', amount: 40, planet: 4, reward: 400 },
  { id: 16, kind: 'deliver', title: 'Deliver 30 HELIUM-3 to Ember Hollow', res: 'HELIUM-3', amount: 30, planet: 5, reward: 390 },
  { id: 17, kind: 'survey', title: 'Survey 3 asteroid belts', siteKind: 'belt', amount: 3, reward: 340 },
  { id: 18, kind: 'mine', title: 'Mine 80 TITANIUM', res: 'TITANIUM', amount: 80, reward: 440 },
  { id: 19, kind: 'deliver', title: 'Deliver 25 XENOCRYSTAL to Lumen Reef', res: 'XENOCRYSTAL', amount: 25, planet: 2, reward: 450 },
  { id: 20, kind: 'survey', title: 'Survey 8 sites of any kind', siteKind: 'any', amount: 8, reward: 460 },
  { id: 21, kind: 'deliver', title: 'Deliver 60 HELIUM-3 to Tidal Sanctum', res: 'HELIUM-3', amount: 60, planet: 6, reward: 480 },
  { id: 22, kind: 'mine', title: 'Mine 40 XENOCRYSTAL', res: 'XENOCRYSTAL', amount: 40, reward: 470 },
  { id: 23, kind: 'survey', title: 'Survey 5 outposts', siteKind: 'outpost', amount: 5, reward: 360 },
  { id: 24, kind: 'deliver', title: 'Deliver 55 DATA to Solace Drift', res: 'DATA', amount: 55, planet: 10, reward: 430 },
];

export const RAIDER_NAME = 'Void Jackal';
export const FLARE_WARNING_SEC = 3;

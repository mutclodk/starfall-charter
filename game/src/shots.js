// STARFALL CHARTER — shots.js
// Deterministic staged screenshot states for ?shot=cover|orbit|scan|end.
// Fixed seed + fixed ship/site state, no randomness: the same URL always
// renders the same frame. Applied once at load; the game is then frozen.

import { TUNE } from './config.js';
import { nearestPlanet, nearestSite } from './world.js';

// Staged cargo must respect the Pathfinder's cargoMax (120): the old
// values summed to 292–602 and rendered as e.g. "CARGO 567/120", which
// real gameplay can never show (addCargo clamps). Lifetime `mined` totals
// stay big — those are the impressive numbers in the CARGO panel.

function seedLog(game) {
  game.log.add('Found: The Singing Wreck — +120 DATA', 120);
  game.log.add('Surveyed: Lumen Reef — +40 HELIUM-3', 480);
  game.log.add('Mined: The Shattered Belt — +70 HELIUM-3', 900);
  game.log.add('Contract complete: Deliver 40 HELIUM-3 to Meridian Prime — +220 CR', 1500);
  game.log.add('Surveyed: Meridian Prime — +60 DATA', 1800);
}

function markSurveyed(game, planetNames, siteNames) {
  for (const p of game.world.planets) {
    if (planetNames.includes(p.name)) p.surveyed = true;
  }
  for (const s of game.world.sites) {
    if (siteNames.includes(s.name)) { s.surveyed = true; }
  }
}

export function applyShot(game, name) {
  const ship = game.ship;
  const world = game.world;
  game.tick = 3600; // fixed frame counter for every staged shot
  game.frozen = true;

  if (name === 'cover') {
    // Title headline + ship near a ringed planet, full HUD visible.
    game.state = 'play';
    const home = world.planets[0]; // Meridian Prime — ringed
    ship.x = home.x + home.radius + 190;
    ship.y = home.y - 120;
    ship.angle = -Math.PI * 0.75;
    ship.vx = 40;
    ship.vy = -20;
    ship.thrusting = true;
    ship.fuel = 82;
    ship.hull = 94;
    ship.credits = 640;
    ship.cargo = { 'HELIUM-3': 48, TITANIUM: 34, XENOCRYSTAL: 9, DATA: 29 }; // 120/120
    ship.mined = { 'HELIUM-3': 120, TITANIUM: 85, XENOCRYSTAL: 22, DATA: 340 };
    markSurveyed(game, ['Meridian Prime', 'Lumen Reef', 'Ashen Keth'],
      ['The Singing Wreck', 'Vesper Anomaly', 'Keth Relay Station']);
    game.contracts[0].status = 'accepted';
    game.contracts[0].progress = 32;
    game.contractsDone = 3;
    game.contracts[8].status = 'done';
    game.contracts[9].status = 'done';
    game.contracts[16].status = 'done';
    seedLog(game);
    game.banner = { text: 'THE STARS ARE THE MAP', ticks: 999999, color: '#ffd94a' };
    // In-frame, right of the ship: the pirate's name + distance label shows.
    game.pirate.x = home.x + 550;
    game.pirate.y = home.y - 80;
    game.pirate.state = 'patrol';
    game.nearestPlanet = nearestPlanet(world, ship.x, ship.y);
    game.nearestSite = nearestSite(world, ship.x, ship.y);
    return;
  }

  if (name === 'orbit') {
    // Flying through an asteroid field near a planet, mining laser firing,
    // flare warning up.
    game.state = 'play';
    const planet = world.planets[5]; // Ember Hollow
    const belt = world.sites.find((s) => s.name === 'The Shattered Belt');
    // +60 (not +120) on x: keeps Meridian Prime's "SURVEYED ✓" clear of
    // the discovery-log panel's right edge.
    ship.x = belt.x + 60;
    ship.y = belt.y - 60;
    ship.angle = -0.4;
    ship.vx = 120;
    ship.vy = 30;
    ship.thrusting = true;
    ship.fuel = 58;
    ship.hull = 71;
    ship.credits = 480;
    ship.cargo = { 'HELIUM-3': 32, TITANIUM: 20, XENOCRYSTAL: 4, DATA: 24 }; // 80/120
    ship.mined = { 'HELIUM-3': 64, TITANIUM: 40, XENOCRYSTAL: 8, DATA: 180 };
    markSurveyed(game, ['Meridian Prime', 'Ember Hollow'], ['The Shattered Belt']);
    game.contracts[16].status = 'accepted';
    game.contracts[16].progress = 41;
    game.contractsDone = 2;
    seedLog(game);
    game.log.add('WARNING: asteroid field — hull at risk', 3500);
    game.mining = { tx: belt.x, ty: belt.y, label: 'The Shattered Belt', remaining: 29 };
    game.flare = { active: false, warnTicks: 180, planetName: planet.name, x: planet.x, y: planet.y, r: 700 };
    game.banner = { text: 'MINING LASER ACTIVE — HELIUM-3 FLOWING', ticks: 999999, color: '#ffd94a' };
    // In-frame, right of the ship, clear of the minimap.
    game.pirate.x = belt.x + 420;
    game.pirate.y = belt.y - 35;
    game.pirate.state = 'patrol';
    game.nearestPlanet = nearestPlanet(world, ship.x, ship.y);
    game.nearestSite = nearestSite(world, ship.x, ship.y);
    return;
  }

  if (name === 'scan') {
    // Scanning a named wreck, discovery log visible, active contract shown.
    game.state = 'play';
    const wreck = world.sites.find((s) => s.name === 'The Singing Wreck');
    ship.x = wreck.x + 90;
    ship.y = wreck.y + 40;
    ship.angle = Math.PI * 0.85;
    ship.vx = 0;
    ship.vy = 0;
    ship.fuel = 76;
    ship.hull = 88;
    ship.credits = 720;
    ship.cargo = { 'HELIUM-3': 36, TITANIUM: 24, XENOCRYSTAL: 6, DATA: 18 }; // 84/120
    ship.mined = { 'HELIUM-3': 90, TITANIUM: 60, XENOCRYSTAL: 14, DATA: 260 };
    markSurveyed(game, ['Meridian Prime', 'Lumen Reef'], ['Vesper Anomaly']);
    game.contracts[9].status = 'accepted';
    game.contracts[9].progress = 4;
    game.contractsDone = 4;
    seedLog(game);
    game.scanning = { tx: wreck.x, ty: wreck.y, label: 'The Singing Wreck' };
    ship.scanProgress = 0.62;
    ship.scanTarget = { kind: 'site', ref: wreck };
    game.banner = { text: 'SCANNING THE SINGING WRECK', ticks: 999999, color: '#7dffa8' };
    // In-frame, lower right, clear of the minimap and panels.
    game.pirate.x = wreck.x + 320;
    game.pirate.y = wreck.y + 60;
    game.pirate.state = 'chasing';
    // Frozen game never runs updateSurvey, so set these by hand: the
    // wreck's name label and the minimap NEAREST line depend on them.
    game.nearestPlanet = nearestPlanet(world, ship.x, ship.y);
    game.nearestSite = nearestSite(world, ship.x, ship.y);
    return;
  }

  if (name === 'end') {
    // CHARTER COMPLETE results screen with stats.
    game.state = 'end';
    const home = world.planets[0];
    ship.x = home.x + 300;
    ship.y = home.y;
    ship.fuel = 34;
    ship.hull = 62;
    ship.credits = 2840;
    ship.cargo = { 'HELIUM-3': 16, TITANIUM: 12, XENOCRYSTAL: 5, DATA: 21 }; // 54/120
    ship.mined = { 'HELIUM-3': 210, TITANIUM: 180, XENOCRYSTAL: 46, DATA: 640 };
    for (const p of world.planets) p.surveyed = true;
    for (const s of world.sites) s.surveyed = true;
    for (let i = 0; i < 8; i++) game.contracts[i].status = 'done';
    game.contractsDone = 8;
    seedLog(game);
    game.log.add('CHARTER COMPLETE — all 12 worlds surveyed', 3590);
    game.endState = { win: true, reason: 'ALL 12 WORLDS SURVEYED — CHARTER COMPLETE' };
    return;
  }

  // Unknown shot name: leave the game at the title menu.
  game.frozen = false;
  game.state = 'menu';
}

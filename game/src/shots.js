// Staged screenshot states (?shot=cover|orbit|scan|end). Each stage places
// the ship, camera, log and HUD into one deterministic, legible frame —
// fixed seed + fixed ship/site state, no randomness.
import { logAdd } from './log.js';

function seedLog(game, lines) {
  game.log.entries.length = 0;
  for (const line of lines) logAdd(game.log, line.text, line.tag);
}

function placeShipNear(game, x, y, angle) {
  game.ship.x = x;
  game.ship.y = y;
  game.ship.vx = 0;
  game.ship.vy = 0;
  game.ship.angle = angle;
  game.ship.thrusting = true;
  game.cam.x = Math.max(0, Math.min(game.worldW - 1280, x - 640));
  game.cam.y = Math.max(0, Math.min(game.worldH - 480, y - 240));
}

export function applyShot(game, shot) {
  const w = game.world;
  const p0 = w.planets[0]; // Meridian Prime (ringed)
  const wreck = w.sites.find((s) => s.name === 'The Singing Wreck');
  const belt = w.sites.find((s) => s.kind === 'belt');
  const anomaly = w.sites.find((s) => s.kind === 'anomaly');

  if (shot === 'cover') {
    game.state = 'play';
    placeShipNear(game, p0.x + p0.radius + 120, p0.y - 40, -0.5);
    game.ship.cargo['HELIUM-3'] = 42;
    game.ship.cargo.TITANIUM = 28;
    game.ship.cargo.XENOCRYSTAL = 12;
    game.ship.cargo.DATA = 38;
    game.ship.credits = 1840;
    game.missions.planetsSurveyed = 3;
    p0.surveyed = true;
    w.planets[1].surveyed = true;
    w.planets[2].surveyed = true;
    game.missions.completedCount = 2;
    game.headline = { text: 'THE STARS ARE THE MAP', sub: 'Veil Reach — 12 worlds charted in progress', color: '#ffc857', until: game.time + 999 };
    seedLog(game, [
      { text: 'Found: The Singing Wreck — +120 DATA', tag: 'FOUND' },
      { text: 'Surveyed: Lumen Reef — +40 HELIUM-3', tag: 'FOUND' },
      { text: 'Contract #4 complete — +400 CR', tag: 'INFO' },
      { text: 'Void Jackal spotted 812 m out', tag: 'WARN' },
    ]);
    game.raider.x = game.ship.x - 430;
    game.raider.y = game.ship.y - 150;
    game.raider.dist = Math.hypot(game.raider.x - game.ship.x, game.raider.y - game.ship.y);
    game.raider.angle = 0;
    return true;
  }

  if (shot === 'orbit') {
    game.state = 'play';
    const rock = w.asteroids[3];
    placeShipNear(game, rock.x - 90, rock.y + 30, 0.3);
    game.ship.cargo.TITANIUM = 73;
    game.ship.cargo['HELIUM-3'] = 41;
    game.ship.credits = 1260;
    game.missions.planetsSurveyed = 1;
    w.planets[1].surveyed = true;
    game.miningBeam = { x: rock.x, y: rock.y, until: game.time + 999 };
    game.ship.mining = true;
    game.flare.warning = 2;
    game.headline = { text: 'MINING RUN — KETH BELT', sub: 'Laser hot · Flare warning active', color: '#35e0ff', until: game.time + 999 };
    seedLog(game, [
      { text: 'Mining: +12 TITANIUM from Keth Belt', tag: 'FOUND' },
      { text: 'Flare warning — shelter near a planet', tag: 'WARN' },
      { text: 'Surveyed: Ashen Keth — +40 HELIUM-3', tag: 'FOUND' },
    ]);
    const near = w.planets[1];
    game.cam.x = Math.max(0, Math.min(game.worldW - 1280, rock.x - 640));
    game.cam.y = Math.max(0, Math.min(game.worldH - 480, rock.y - 240));
    void near;
    void belt;
    return true;
  }

  if (shot === 'scan') {
    game.state = 'play';
    placeShipNear(game, wreck.x - 120, wreck.y + 40, 0.15);
    game.ship.scanTarget = wreck;
    game.ship.scanProgress = 0.65;
    game.ship.cargo.DATA = 88;
    game.ship.cargo.XENOCRYSTAL = 22;
    game.ship.credits = 2310;
    game.missions.completedCount = 4;
    game.headline = { text: 'SCANNING THE SINGING WRECK', sub: 'Hold E — 65% · Wreck holds old Charter data', color: '#35e0ff', until: game.time + 999 };
    seedLog(game, [
      { text: 'Found: Veil Tear — +60 DATA', tag: 'FOUND' },
      { text: 'Found: The Cold Light — +25 XENOCRYSTAL', tag: 'FOUND' },
      { text: 'Contract #9 complete — +390 CR', tag: 'INFO' },
      { text: 'Scanning: The Singing Wreck…', tag: 'INFO' },
    ]);
    void anomaly;
    return true;
  }

  if (shot === 'end') {
    game.state = 'end';
    game.missions.planetsSurveyed = 12;
    game.missions.completedCount = 8;
    game.missions.sitesSurveyed = 31;
    game.ship.credits = 6840;
    game.ship.cargo['HELIUM-3'] = 120;
    game.ship.cargo.TITANIUM = 96;
    game.ship.cargo.XENOCRYSTAL = 58;
    game.ship.cargo.DATA = 340;
    game.minedTotal['HELIUM-3'] = 212;
    game.minedTotal.TITANIUM = 184;
    game.time = 1547;
    game.stats.distanceFlown = 48200;
    placeShipNear(game, p0.x + 200, p0.y, 0);
    return true;
  }

  return false;
}

// STARFALL CHARTER — game loop, states, interactions, hazards.
// Fixed 60 Hz simulation; rendering reads the same state every frame.
// Deterministic: map + flare schedule come from the seeded RNG (seed
// 20261204); gameplay never calls Date.now or Math.random.
import { SEED, WORLD_W, WORLD_H, VIEW_W, VIEW_H, SHIP_CLASSES, RAIDER_NAME, FLARE_WARNING_SEC } from './config.js';
import { makeRng } from './rng.js';
import { buildWorld, nearestSite, nearestPlanet } from './world.js';
import { makeShip, stepShip, damageHull, refuel, cargoFree } from './ship.js';
import { makeInput, bindInput, takePress } from './input.js';
import { makeLog, logAdd, logTick } from './log.js';
import { makeAudio, sfx, blip } from './audio.js';
import { makeMissions, acceptContract, tickMissions, tryDeliver, checkWinLose } from './missions.js';
import { render } from './render.js';
import { applyShot } from './shots.js';

const SCAN_RANGE = 190;
const MINE_RANGE = 180;
const SURVEY_RANGE = 60; // beyond planet surface

const SCAN_YIELD = {
  anomaly: { DATA: 60, XENOCRYSTAL: 10 },
  wreck: { TITANIUM: 40, DATA: 40 },
  belt: { 'HELIUM-3': 30 },
  station: { XENOCRYSTAL: 25, DATA: 30 },
  outpost: {},
};

function giveCargo(ship, res, amount) {
  const free = cargoFree(ship);
  const add = Math.min(amount, free);
  if (add > 0) ship.cargo[res] += add;
  return add;
}

export function createGame(canvas) {
  const rng = makeRng(SEED);
  const world = buildWorld(SEED);
  const input = makeInput();
  bindInput(input, window);

  // Precomputed flare schedule (deterministic, from the seeded stream).
  const flareTimes = [];
  let t = 45;
  for (let i = 0; i < 8; i++) {
    flareTimes.push(t);
    t += rng.range(55, 95);
  }

  const game = {
    world,
    worldW: WORLD_W,
    worldH: WORLD_H,
    ship: makeShip(SHIP_CLASSES[0], world.planets[0].x + 260, world.planets[0].y + 120),
    missions: makeMissions(),
    log: makeLog(),
    audio: makeAudio(),
    input,
    state: 'menu',
    cam: { x: 0, y: 0 },
    time: 0,
    flare: { active: false, warning: 0, nextIndex: 0, times: flareTimes, duration: 0 },
    raider: {
      x: world.planets[5].x + 400,
      y: world.planets[5].y - 300,
      vx: 0,
      vy: 0,
      angle: 0,
      dist: 9999,
      cooldown: 0,
    },
    minedTotal: { 'HELIUM-3': 0, TITANIUM: 0, XENOCRYSTAL: 0, DATA: 0 },
    delivered: {},
    surveyedByKind: {},
    headline: null,
    miningBeam: null,
    selectedClass: 0,
    stats: { distanceFlown: 0 },
    nearest: null,
    canvas,
  };
  game.cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, game.ship.x - VIEW_W / 2));
  game.cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, game.ship.y - VIEW_H / 2));
  logAdd(game.log, 'Charter opened — survey the Veil Reach.', 'INFO');
  logAdd(game.log, 'Meridian Prime is home. Find 11 more worlds.', 'INFO');
  return game;
}

function setHeadline(game, text, sub, color) {
  game.headline = { text, sub: sub || '', color: color || '#ffc857', until: game.time + 3 };
}

function completeScan(game, site) {
  const ship = game.ship;
  site.surveyed = true;
  game.missions.sitesSurveyed++;
  game.surveyedByKind[site.kind] = (game.surveyedByKind[site.kind] || 0) + 1;
  if (site.kind === 'outpost') {
    const cost = refuel(ship);
    logAdd(game.log, `Docked: ${site.name} — refuelled${cost ? ` for ${cost} CR` : ''}.`, 'FOUND');
    setHeadline(game, `DOCKED — ${site.name.toUpperCase()}`, 'Fuel topped up · Cargo holds open', '#7fe0a8');
  } else {
    const yields = SCAN_YIELD[site.kind] || {};
    const parts = [];
    for (const [res, amt] of Object.entries(yields)) {
      const got = giveCargo(ship, res, amt);
      if (got > 0) parts.push(`+${got} ${res}`);
    }
    logAdd(game.log, `Surveyed: ${site.name} — ${parts.join(' · ') || 'nothing left'}.`, 'FOUND');
    setHeadline(game, `SURVEYED — ${site.name.toUpperCase()}`, parts.join(' · '), '#7fe0a8');
  }
  sfx(game.audio, 'found');
  ship.scanTarget = null;
  ship.scanProgress = 0;
}

function surveyPlanet(game, planet) {
  planet.surveyed = true;
  game.missions.planetsSurveyed++;
  giveCargo(game.ship, 'HELIUM-3', 40);
  giveCargo(game.ship, 'DATA', 20);
  logAdd(game.log, `Surveyed: ${planet.name} — +40 HELIUM-3 · +20 DATA.`, 'FOUND');
  setHeadline(game, `WORLD CHARTED — ${planet.name.toUpperCase()}`, `${game.missions.planetsSurveyed}/12 planets surveyed`, '#7fe0a8');
  sfx(game.audio, 'found');
}

function mineTick(game, dt) {
  const ship = game.ship;
  // Nearest mineable rock or belt site.
  let target = null;
  let targetRes = 'TITANIUM';
  let best = MINE_RANGE;
  for (const a of game.world.asteroids) {
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < best) {
      best = d;
      target = a;
      targetRes = 'TITANIUM';
    }
  }
  for (const s of game.world.sites) {
    if (s.kind !== 'belt') continue;
    const d = Math.hypot(s.x - ship.x, s.y - ship.y);
    if (d < best) {
      best = d;
      target = s;
      targetRes = 'HELIUM-3';
    }
  }
  if (!target) {
    ship.mining = false;
    game.miningBeam = null;
    return;
  }
  ship.mining = true;
  game.miningBeam = { x: target.x, y: target.y, until: game.time + 0.12 };
  const rate = targetRes === 'TITANIUM' ? 14 : 10;
  const got = giveCargo(ship, targetRes, rate * dt);
  game.minedTotal[targetRes] += got;
  if (Math.floor(game.time * 4) !== Math.floor((game.time - dt) * 4)) {
    blip(game.audio, 200, 0.05, 'square', 0.02);
  }
}

function tickHazards(game, dt) {
  const ship = game.ship;
  // Asteroid impacts.
  for (const a of game.world.asteroids) {
    const d = Math.hypot(a.x - ship.x, a.y - ship.y);
    if (d < a.r + 14) {
      const hit = damageHull(ship, 8, 'asteroid');
      if (hit) {
        logAdd(game.log, `Hull hit — asteroid impact, -8 HULL.`, 'HIT');
        setHeadline(game, 'HULL HIT — ASTEROID', 'Steer clear of the rocks', '#ff5d5d');
        sfx(game.audio, 'hit');
        ship.vx = -ship.vx * 0.4;
        ship.vy = -ship.vy * 0.4;
      }
    }
    a.rot += a.spin;
  }
  // Mines.
  for (const m of game.world.mines) {
    if (!m.armed) continue;
    const d = Math.hypot(m.x - ship.x, m.y - ship.y);
    if (d < 30) {
      m.armed = false;
      const hit = damageHull(ship, 15, 'mine');
      if (hit) {
        logAdd(game.log, `Mine detonation — -15 HULL.`, 'HIT');
        setHeadline(game, 'MINE HIT', 'Drifting mines — watch the red spikes', '#ff5d5d');
        sfx(game.audio, 'hit');
      }
    }
  }
  // Solar flares on the precomputed schedule.
  const f = game.flare;
  if (!f.active && f.warning <= 0 && f.nextIndex < f.times.length && game.time >= f.times[f.nextIndex] - FLARE_WARNING_SEC) {
    f.warning = FLARE_WARNING_SEC;
    logAdd(game.log, `Solar flare inbound — shelter near a planet!`, 'WARN');
    sfx(game.audio, 'flare');
  }
  if (f.warning > 0) {
    f.warning -= dt;
    if (f.warning <= 0) {
      f.active = true;
      f.duration = 6;
      setHeadline(game, 'SOLAR FLARE', 'Hull taking damage — shelter near a planet', '#ff5d5d');
    }
  } else if (f.active) {
    f.duration -= dt;
    const near = nearestPlanet(game.world, ship.x, ship.y);
    if (near.dist > 320) {
      ship.hull = Math.max(0, ship.hull - 6 * dt);
    }
    if (f.duration <= 0) {
      f.active = false;
      f.nextIndex++;
      logAdd(game.log, 'Flare passed — the Reach is quiet again.', 'INFO');
    }
  }
  // Raider: prowls on a slow deterministic circuit, chases inside 700 m.
  const r = game.raider;
  const dx = ship.x - r.x;
  const dy = ship.y - r.y;
  const dist = Math.hypot(dx, dy);
  r.dist = dist;
  if (r.cooldown > 0) r.cooldown -= dt;
  if (dist < 700) {
    const sp = 250;
    r.vx += (dx / dist) * sp * dt * 2;
    r.vy += (dy / dist) * sp * dt * 2;
    r.angle = Math.atan2(dy, dx);
    if (dist < 34 && r.cooldown <= 0) {
      const hit = damageHull(ship, 12, 'raider');
      if (hit) {
        r.cooldown = 1.5;
        logAdd(game.log, `${RAIDER_NAME} rammed us — -12 HULL.`, 'HIT');
        setHeadline(game, `${RAIDER_NAME} ATTACKS`, 'Pirate raider on our tail', '#ff5d5d');
        sfx(game.audio, 'hit');
      }
    }
  } else {
    // Slow patrol loop around the sector centre.
    const cx = WORLD_W / 2;
    const cy = WORLD_H / 2;
    const pa = Math.atan2(r.y - cy, r.x - cx) + 0.12 * dt;
    const pr = Math.hypot(r.x - cx, r.y - cy);
    r.x = cx + Math.cos(pa) * pr;
    r.y = cy + Math.sin(pa) * pr;
    r.angle = pa + Math.PI / 2;
  }
  const rs = Math.hypot(r.vx, r.vy);
  if (rs > 260) {
    r.vx = (r.vx / rs) * 260;
    r.vy = (r.vy / rs) * 260;
  }
  r.x += r.vx * dt;
  r.y += r.vy * dt;
  r.vx *= 0.99;
  r.vy *= 0.99;
}

function tickPlay(game, dt) {
  const ship = game.ship;
  const input = game.input;
  const prevX = ship.x;
  const prevY = ship.y;
  const events = stepShip(ship, input, dt);
  game.stats.distanceFlown += Math.hypot(ship.x - prevX, ship.y - prevY);

  // Scan (E near a site) and mine (SPACE near rock/belt).
  const near = nearestSite(game.world, ship.x, ship.y);
  game.nearest = near;
  if (takePress(input, 'KeyE') && near.site && near.dist < SCAN_RANGE + 40) {
    if (near.site.kind === 'outpost') {
      completeScan(game, near.site);
    } else if (!near.site.surveyed) {
      ship.scanTarget = near.site;
      ship.scanProgress = 0;
      sfx(game.audio, 'scan');
    }
  }
  if (ship.scanTarget) {
    const d = Math.hypot(ship.scanTarget.x - ship.x, ship.scanTarget.y - ship.y);
    if (d > SCAN_RANGE + 60 || ship.scanTarget.surveyed) {
      ship.scanTarget = null;
      ship.scanProgress = 0;
    } else {
      ship.scanProgress += dt / 2.2;
      if (ship.scanProgress >= 1) completeScan(game, ship.scanTarget);
    }
  }
  if (input.thrust || input.up || input.down) {
    // Mining is SPACE, not thrust — handled below.
  }
  if (input.pressed.Space) {
    delete input.pressed.Space;
    if (ship.scanTarget) {
      // SPACE cancels a scan and mines instead.
      ship.scanTarget = null;
      ship.scanProgress = 0;
    }
    mineTick(game, dt);
  } else if (ship.mining) {
    mineTick(game, dt);
  }

  // Planet survey + delivery on proximity.
  const np = nearestPlanet(game.world, ship.x, ship.y);
  if (np.dist < SURVEY_RANGE && !np.planet.surveyed) surveyPlanet(game, np.planet);
  if (np.dist < 120) {
    const took = tryDeliver(game.missions, game, np.planet.index);
    for (const t of took) {
      logAdd(game.log, `Delivered ${t.amount} ${t.contract.res} to ${np.planet.name}.`, 'FOUND');
    }
  }

  tickHazards(game, dt);

  // Contract completions + win/lose.
  const done = tickMissions(game.missions, game);
  for (const c of done) {
    logAdd(game.log, `Contract #${c.id} complete — +${c.reward} CR.`, 'FOUND');
    setHeadline(game, 'CONTRACT COMPLETE', `${c.title} — +${c.reward} CR`, '#7fe0a8');
    sfx(game.audio, 'coin');
  }
  const outcome = checkWinLose(game.missions, game);
  if (outcome === 'win') {
    game.state = 'end';
    sfx(game.audio, 'win');
  } else if (outcome === 'lose') {
    game.state = 'over';
    sfx(game.audio, 'hit');
  }
  for (const e of events) {
    if (e === 'adrift') {
      logAdd(game.log, 'Fuel empty — adrift in the Reach.', 'WARN');
      setHeadline(game, 'OUT OF FUEL', 'Drifting — the Charter ends here', '#ff5d5d');
    }
  }

  // Camera follows the ship.
  const tx = Math.max(0, Math.min(WORLD_W - VIEW_W, ship.x - VIEW_W / 2));
  const ty = Math.max(0, Math.min(WORLD_H - VIEW_H, ship.y - VIEW_H / 2));
  game.cam.x += (tx - game.cam.x) * 0.12;
  game.cam.y += (ty - game.cam.y) * 0.12;

  if (takePress(input, 'Tab')) game.state = 'board';
  else if (takePress(input, 'KeyM')) game.state = 'chart';
  else if (takePress(input, 'KeyP')) game.state = 'pause';
  else if (takePress(input, 'KeyR')) restart(game);
}

function restart(game) {
  const fresh = createGame(game.canvas);
  fresh.selectedClass = game.selectedClass;
  fresh.ship = makeShip(SHIP_CLASSES[game.selectedClass], fresh.world.planets[0].x + 260, fresh.world.planets[0].y + 120);
  Object.assign(game, fresh);
  game.state = 'play';
}

export function startGame(canvas) {
  const ctx = canvas.getContext('2d');
  const game = createGame(canvas);
  window.__game = game;

  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  if (shot && applyShot(game, shot)) {
    // Deterministic staged frame: settle 30 fixed ticks, render once, stop.
    for (let i = 0; i < 30; i++) {
      game.time += 1 / 60;
      logTick(game.log, 1 / 60);
    }
    render(ctx, game);
    window.__STARFALL_SHOT_DONE__ = true;
    document.title = `STARFALL shot=${shot}`;
    return game;
  }

  let last = 0;
  let acc = 0;
  const STEP = 1 / 60;
  function frame(ts) {
    requestAnimationFrame(frame);
    if (!last) last = ts;
    let dt = (ts - last) / 1000;
    last = ts;
    if (dt > 0.25) dt = 0.25;

    if (game.state === 'menu') {
      // Attract mode: slow drift over the sector.
      game.time += dt;
      const cx = WORLD_W / 2 + Math.cos(game.time * 0.05) * 900;
      const cy = WORLD_H / 2 + Math.sin(game.time * 0.04) * 600;
      game.cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W, cx - VIEW_W / 2));
      game.cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H, cy - VIEW_H / 2));
      logTick(game.log, dt);
      if (takePress(game.input, 'Enter')) {
        game.state = 'play';
        setHeadline(game, 'THE STARS ARE THE MAP', 'Survey 12 worlds · Complete 8 contracts', '#ffc857');
      }
      for (let k = 1; k <= 6; k++) {
        if (takePress(game.input, `Digit${k}`)) {
          game.selectedClass = k - 1;
          game.ship = makeShip(SHIP_CLASSES[k - 1], game.world.planets[0].x + 260, game.world.planets[0].y + 120);
        }
      }
    } else if (game.state === 'play') {
      acc += dt;
      while (acc >= STEP) {
        acc -= STEP;
        game.time += STEP;
        logTick(game.log, STEP);
        if (game.headline && game.time > game.headline.until) game.headline = null;
        tickPlay(game, STEP);
        if (game.state !== 'play') break;
      }
    } else if (game.state === 'pause') {
      if (takePress(game.input, 'KeyP') || takePress(game.input, 'Enter')) game.state = 'play';
      else if (takePress(game.input, 'KeyR')) restart(game);
    } else if (game.state === 'board') {
      if (takePress(game.input, 'Tab') || takePress(game.input, 'KeyP')) game.state = 'play';
      for (let k = 1; k <= 9; k++) {
        if (takePress(game.input, `Digit${k}`)) acceptContract(game.missions, k);
      }
      if (takePress(game.input, 'Digit0')) acceptContract(game.missions, 10);
    } else if (game.state === 'chart') {
      if (takePress(game.input, 'KeyM') || takePress(game.input, 'Tab')) game.state = 'play';
    } else if (game.state === 'end' || game.state === 'over') {
      if (takePress(game.input, 'KeyR') || takePress(game.input, 'Enter')) restart(game);
    }
    render(ctx, game);
  }
  requestAnimationFrame(frame);
  return game;
}

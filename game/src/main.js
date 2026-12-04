// STARFALL CHARTER — main.js
// Game loop, state machine (menu / play / pause / board / end) and all
// per-tick rules: scanning, mining, refuel, collisions, solar flares, the
// pirate raider, contracts and win/fail. Fixed 1/60 s steps only — the
// simulation never reads the wall clock, so it is fully deterministic.

import { SEED, WORLD_W, WORLD_H, CANVAS_W, CANVAS_H, TUNE, SHIP_CLASSES } from './config.js';
import { RNG } from './rng.js';
import { generateWorld, nearestPlanet, nearestSite, dist } from './world.js';
import { createShip, updateShip, damageShip, addCargo, cargoFree } from './ship.js';
import { keys, pressed, mouse, initInput, moveInput, consumePressed } from './input.js';
import { render } from './render.js';
import { initAudio, sfx } from './audio.js';
import { Log } from './log.js';
import { generateContracts, updateContracts, acceptContract, checkEnd, createPirate, updatePirate, pirateContact } from './missions.js';
import { applyShot } from './shots.js';

const DT = 1 / 60;

function createGame(classIndex) {
  const rng = new RNG(SEED);
  const world = generateWorld(rng);
  const home = world.planets[0];
  const ship = createShip(classIndex, home.x + home.radius + 260, home.y - 60);
  const contracts = generateContracts(rng, world.planets);
  const game = {
    state: 'menu',
    tick: 0,
    world,
    ship,
    contracts,
    contractsDone: 0,
    pirate: createPirate(world),
    log: new Log(9),
    banner: null,
    flare: null,
    flareCount: 0,
    menuClass: classIndex || 0,
    nearestPlanet: null,
    nearestSite: null,
    scanning: null,
    mining: null,
    endState: null,
    frozen: false,
    chartBig: false,
  };
  game.log.add('Charter accepted. Survey all 12 worlds of the Veil Reach.', 0);
  game.log.add('Home: Meridian Prime. Fly close and hold E to survey.', 0);
  return game;
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = CANVAS_W;
canvas.height = CANVAS_H;

let game = createGame(0);
initInput(canvas);

// ?shot=cover|orbit|scan|end — deterministic staged screenshot state.
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot) applyShot(game, shot);

// --- Scanning / mining / refuel --------------------------------------------
function updateSurvey(game, dt) {
  const ship = game.ship;
  const input = moveInput();
  const np = nearestPlanet(game.world, ship.x, ship.y);
  const ns = nearestSite(game.world, ship.x, ship.y);
  game.nearestPlanet = np;
  game.nearestSite = ns;
  game.scanning = null;
  game.mining = null;

  // Outpost: hold E to refuel + repair.
  if (ns.site && ns.site.kind === 'outpost' && ns.gap < 150 && input.scan) {
    const before = ship.fuel;
    ship.fuel = Math.min(ship.fuelMax, ship.fuel + TUNE.refuelRate * dt);
    if (ship.hull < ship.hullMax && ship.credits >= TUNE.repairCostPerHull) {
      const want = Math.min(TUNE.repairRate * dt, ship.hullMax - ship.hull);
      const cost = want * TUNE.repairCostPerHull;
      if (ship.credits >= cost) {
        ship.hull += want;
        ship.credits -= cost;
      }
    }
    if (Math.floor(ship.fuel) !== Math.floor(before)) sfx.pickup();
    game.banner = { text: `REFUELING AT ${ns.site.name.toUpperCase()} — FUEL ${Math.round(ship.fuel)}`, ticks: 30, color: '#7dffa8' };
    return;
  }

  // Survey a planet or a site: hold E in range.
  let target = null;
  if (np.planet && !np.planet.surveyed && np.gap < TUNE.scanRangePlanet) {
    target = { kind: 'planet', ref: np.planet, label: np.planet.name };
  } else if (ns.site && !ns.site.surveyed && ns.gap < TUNE.scanRangeSite) {
    target = { kind: 'site', ref: ns.site, label: ns.site.name };
  }
  if (target && input.scan) {
    const scanRate = SHIP_CLASSES[ship.classIndex].name === 'Surveyor' ? 1.67 : 1;
    if (!ship.scanTarget || ship.scanTarget.ref !== target.ref) {
      ship.scanTarget = target;
      ship.scanProgress = 0;
    }
    ship.scanProgress += (dt / TUNE.scanTime) * scanRate;
    game.scanning = { tx: target.ref.x, ty: target.ref.y, label: target.label };
    if (Math.floor(game.tick / 20) !== Math.floor((game.tick - 1) / 20)) sfx.scanTick();
    if (ship.scanProgress >= 1) completeSurvey(game, target);
  } else {
    ship.scanTarget = null;
    ship.scanProgress = 0;
  }

  // Mine a belt / wreck / station / anomaly: hold SPACE in range.
  if (input.mine && ns.site && ns.site.kind !== 'outpost' && ns.site.remaining > 0 && ns.gap < TUNE.mineRange) {
    const rate = SHIP_CLASSES[ship.classIndex].name === 'Prospector' ? TUNE.mineRate * 1.5 : TUNE.mineRate;
    const want = rate * dt;
    const take = Math.min(want, ns.site.remaining, cargoFree(ship));
    if (take > 0) {
      addCargo(ship, ns.site.resource, take);
      ns.site.remaining -= take;
      game.mining = { tx: ns.site.x, ty: ns.site.y, label: ns.site.name, remaining: Math.round(ns.site.remaining) };
      if (Math.floor(game.tick / 15) !== Math.floor((game.tick - 1) / 15)) sfx.mine();
      if (ns.site.remaining <= 0) {
        game.log.add(`Depleted: ${ns.site.name} — ${ns.site.resource} exhausted`, game.tick);
        game.banner = { text: `${ns.site.name.toUpperCase()} DEPLETED`, ticks: 120, color: '#ffd94a' };
      }
    } else if (cargoFree(ship) <= 0) {
      game.banner = { text: 'CARGO FULL — SELL AT AN OUTPOST CONTRACT', ticks: 30, color: '#ff9a3a' };
    }
  }
}

function completeSurvey(game, target) {
  const ship = game.ship;
  ship.scanProgress = 0;
  ship.scanTarget = null;
  sfx.scanDone();
  if (target.kind === 'planet') {
    target.ref.surveyed = true;
    addCargo(ship, 'DATA', 60);
    ship.credits += 100;
    game.log.add(`Surveyed: ${target.ref.name} — +60 DATA, +100 CR`, game.tick);
    game.banner = { text: `WORLD SURVEYED: ${target.ref.name.toUpperCase()}`, ticks: 150, color: '#7dffa8' };
  } else {
    const s = target.ref;
    s.surveyed = true;
    if (s.kind === 'outpost') {
      ship.credits += 40;
      game.log.add(`Charted: ${s.name} — outpost logged, +40 CR`, game.tick);
    } else {
      const gained = addCargo(ship, s.resource, s.baseYield);
      game.log.add(`Found: ${s.name} — +${gained} ${s.resource}`, game.tick);
    }
    game.banner = { text: `SITE SURVEYED: ${s.name.toUpperCase()}`, ticks: 150, color: '#7dffa8' };
  }
}

// --- Hazards -----------------------------------------------------------------
function updateHazards(game, dt) {
  const ship = game.ship;
  const world = game.world;

  // Asteroid drift + collision.
  for (const a of world.asteroids) {
    a.x += a.vx * dt;
    a.y += a.vy * dt;
    a.rot += a.spin * dt;
    if (a.x < 40 || a.x > WORLD_W - 40) a.vx *= -1;
    if (a.y < 40 || a.y > WORLD_H - 40) a.vy *= -1;
    const d = dist(ship.x, ship.y, a.x, a.y);
    if (d < a.r + 14) {
      if (damageShip(ship, TUNE.asteroidDamage, game)) {
        sfx.hit();
        game.log.add(`Asteroid strike — -${TUNE.asteroidDamage} HULL`, game.tick);
        // Bounce the ship off the rock.
        const push = 160;
        const nx = (ship.x - a.x) / (d || 1);
        const ny = (ship.y - a.y) / (d || 1);
        ship.vx += nx * push;
        ship.vy += ny * push;
      }
    }
  }

  // Mines.
  for (const m of world.mines) {
    if (!m.armed) continue;
    const d = dist(ship.x, ship.y, m.x, m.y);
    if (d < m.r + 16) {
      m.armed = false;
      damageShip(ship, TUNE.mineDamage, game);
      sfx.hit();
      game.log.add(`Mine detonation — -${TUNE.mineDamage} HULL`, game.tick);
      game.banner = { text: `MINE HIT -${TUNE.mineDamage} HULL`, ticks: 120, color: '#ff5a4a' };
    }
  }

  // Solar flares: deterministic schedule, one per 2400 ticks.
  if (game.tick % TUNE.flareEveryTicks === 0 && game.tick > 0 && !game.flare) {
    const planet = world.planets[game.flareCount % world.planets.length];
    game.flareCount += 1;
    game.flare = { active: false, warnTicks: TUNE.flareWarnTicks, planetName: planet.name, x: planet.x, y: planet.y, r: 700 };
    sfx.alarm();
  }
  if (game.flare) {
    const f = game.flare;
    if (f.warnTicks > 0) {
      f.warnTicks -= 1;
      if (f.warnTicks === 0) {
        f.active = true;
        f.ticksLeft = TUNE.flareDurationTicks;
        game.log.add(`SOLAR FLARE at ${f.planetName} — get clear!`, game.tick);
      }
    } else if (f.active) {
      f.ticksLeft -= 1;
      if (dist(ship.x, ship.y, f.x, f.y) < f.r) {
        ship.hull = Math.max(0, ship.hull - (TUNE.flareDamage * dt));
        if (Math.floor(game.tick / 30) !== Math.floor((game.tick - 1) / 30)) sfx.hit();
      }
      if (f.ticksLeft <= 0) game.flare = null;
    }
  }

  // Pirate raider.
  const pd = updatePirate(game.pirate, ship, dt, game.tick);
  if (pd < 30) pirateContact(game);
}

// --- Tick ----------------------------------------------------------------------
function tick() {
  game.tick += 1;
  if (game.banner && game.banner.ticks > 0 && game.banner.ticks < 900000) game.banner.ticks -= 1;

  if (game.state === 'menu') {
    handleMenuKeys();
    return;
  }
  if (game.state === 'pause') {
    if (pressed.KeyP || pressed.Escape) game.state = 'play';
    if (pressed.KeyR) restart();
    return;
  }
  if (game.state === 'board') {
    handleBoardKeys();
    if (pressed.Tab || pressed.Escape) game.state = 'play';
    return;
  }
  if (game.state === 'end') {
    if (pressed.KeyR || pressed.Enter) restart();
    return;
  }

  // state === 'play'
  if (pressed.KeyP) { game.state = 'pause'; return; }
  if (pressed.Tab) { game.state = 'board'; return; }
  if (pressed.KeyM) { game.chartBig = !game.chartBig; }
  if (pressed.KeyR) { restart(); return; }

  const input = moveInput();
  updateShip(game.ship, input, DT, WORLD_W, WORLD_H);
  if (game.ship.thrusting && game.tick % 12 === 0) sfx.thrust();
  updateSurvey(game, DT);
  updateHazards(game, DT);
  const done = updateContracts(game);
  if (done.length > 0) sfx.contract();

  const end = checkEnd(game);
  if (end.end) {
    game.state = 'end';
    game.endState = { win: end.win, reason: end.reason };
    game.log.add(end.reason, game.tick);
    if (end.win) sfx.win();
    else sfx.lose();
  }
}

function handleMenuKeys() {
  for (let i = 0; i < 6; i++) {
    if (pressed['Digit' + (i + 1)] || pressed['Numpad' + (i + 1)]) game.menuClass = i;
  }
  if (pressed.Enter || pressed.Space || mouse.clicked) {
    initAudio();
    game = createGame(game.menuClass);
    game.state = 'play';
    game.log.add(`Launched in a ${SHIP_CLASSES[game.menuClass].name}. Good hunting, Charter.`, 0);
  }
}

function handleBoardKeys() {
  for (let i = 0; i < 9; i++) {
    if (pressed['Digit' + (i + 1)]) {
      if (acceptContract(game, i)) sfx.contract();
    }
  }
  if (mouse.clicked) {
    // Click a contract row to accept it (two columns, 12 rows).
    const mx = mouse.x;
    const my = mouse.y;
    for (let i = 0; i < game.contracts.length; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 160 + col * 500;
      const y = 108 + row * 26;
      if (mx >= x - 10 && mx <= x + 480 && my >= y - 13 && my <= y + 13) {
        if (acceptContract(game, i)) sfx.contract();
        break;
      }
    }
  }
}

function restart() {
  const cls = game.menuClass;
  game = createGame(cls);
  game.state = 'play';
}

// --- Loop ----------------------------------------------------------------------
let last = 0;
let acc = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!last) last = ts;
  let elapsed = (ts - last) / 1000;
  last = ts;
  if (elapsed > 0.25) elapsed = 0.25; // tab-switch clamp: simulation only ever steps fixed DT
  if (!game.frozen) {
    acc += elapsed;
    let steps = 0;
    while (acc >= DT && steps < 5) {
      tick();
      // One-shot presses (P pause, TAB board, M chart, R restart) must be
      // seen by exactly ONE tick. Consuming only after the whole frame let
      // a slow frame's 2+ fixed steps toggle pause/board/chart twice from
      // a single keypress (open then instantly close); and the trailing
      // consume ate presses that landed on a frame with no tick at all.
      // So consume right after the first tick of the frame, and only then.
      if (steps === 0) consumePressed();
      acc -= DT;
      steps += 1;
    }
    if (steps === 5) acc = 0;
  }
  render(ctx, game);
}
requestAnimationFrame(frame);

// Click anywhere on the title screen launches (handled in handleMenuKeys via mouse.clicked).
canvas.addEventListener('click', () => initAudio());
